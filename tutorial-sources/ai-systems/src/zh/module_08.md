---
title: 剖析一个训练步
part: 3
minutes: 100
needs: 模块 4 到 7；内存核算与并行布局（AI 系列模块 8，“内存核算”和“张量、流水线与上下文并行”）
lead: 把计算、内存、通信、重叠和空闲时间放在一起，预测一种并行布局的每步时间。
goals:
  - 由一步的 FLOPs 和可以达到的速率估算这一步的计算时间
  - 检查一种布局能否放进内存，分别考虑使用和不使用激活检查点的情况
  - 加上每种并行方式所需的通信，并算出其中被重叠隐藏的部分
  - 按预测的每步时间和 MFU 比较各种布局，并对照 AI 系列模块 8 的建议
---

## 计算 {#compute}

一个训练步处理一个含 $T$ 个词元的全局批量。用简便公式 $6ND$，有 $N$ 个参数的模型每步约需 $6NT$ 次 FLOPs；如 AI 系列模块 6 所指出的，这个简便公式不包括注意力本身的代价，而这部分代价随序列长度增长。把计算分摊到 $G$ 个峰值为 $P_{\rm peak}$ 的 GPU 上，并设模型的大型矩阵乘积实际能达到峰值的比例为 $e$，计算需要
$$
t_{\rm compute}=\frac{6NT}{G\,P_{\rm peak}\,e}.
$$
如果没有任何其他开销，这一步就需要这么长时间。每种并行布局都把同样的工作分给同样的 GPU；区分各种布局的，是它们在此之上增加了什么，以及它们究竟能不能放进内存。本模块其余部分检查内存，并用模块 6 和模块 7 的方法估算这些额外开销，最后得到一个每步时间模型，与规划真实训练时所用的模型类似。

::: example 130 亿参数模型的一步
一个有 $13\times10^9$ 个参数的模型在 32 块 H100 上训练，每步 512 个序列，每个序列 4,096 个词元，$T\approx2.1\times10^6$。它每步需要 $6\times13\times10^9\times2{,}097{,}152\approx1.64\times10^{17}$ 次 FLOPs。每个 GPU 以 989 TFLOP/s 的 60% 运行时，计算需要 8.61 s。
```check
T_ = 512*4096
C = 6*13*10**9*T_
rounds(C, "1.64e17")
rounds(C/(32*989*10**12*Rational(6, 10)), "8.61")
```
:::

## 内存 {#memory}

布局写作 DP × TP × PP：若干个数据并行副本，每个副本再分到张量并行和流水线并行的 GPU 上，如 [AI 系列模块 8](../ai/module_08_ZH.html#s10) 中那样。每个副本把它分到的那部分全局批量分成若干**微批量**（micro-batch），这里每个微批量是一个序列。副本让它们一个接一个地通过前向传播和反向传播，并在唯一的一次更新之前把它们的梯度相加，即**梯度累积**（gradient accumulation），所以全局批量 = 微批量 × 每个副本的微批量数 × DP。AI 系列模块 8 统计了每个 GPU 必须保存的四类内容：模型状态、激活、logits，以及围绕它们的各类缓冲区。在这里，决定能否放下的是前两类。

- **模型状态。** bf16 的权重和梯度、fp32 的主权重以及 Adam 的两个矩，每个参数共占 16 字节，TP 和 PP 把它们分给各自的 GPU。如果再把其中 12 字节的优化器状态分片到各个副本上（ZeRO-1），每个 GPU 剩下 $(4+12/\text{DP})\,N/(\text{TP}\cdot\text{PP})$ 字节。这里按 bf16 计算梯度。在许多微批量上累加时，梯度常常改用 fp32 保存，即 AI 系列模块 8 中每个参数 18 字节的变体，这会让每个 GPU 多出 $2N/(\text{TP}\cdot\text{PP})$ 字节。
- **激活。** 反向传播需要前向传播保存下来的张量。对于像 AI 系列模块 8 中那样使用 RMSNorm、SwiGLU MLP 且不用 dropout 的块，在 bf16 下使用 FlashAttention 时，一层每个词元保存 $12d+4h_{kv}+6d_{\rm ff}$ 字节，其中 $d$ 是宽度，$h_{kv}$ 是键值宽度，$d_{\rm ff}$ 是 MLP 宽度。张量并行把注意力和 MLP 的张量分给它的各个 GPU。它不分割组内每个 GPU 都需要的那 $8d$ 字节输入，即两个归一化层的输入，查询、键和值投影的输入，以及 MLP 的输入，除非采用**序列并行**（sequence parallelism，AI 系列模块 8 介绍的一种变体）沿序列把它们分开。不用序列并行时，一层每个词元保存 $8d+(4d+4h_{kv}+6d_{\rm ff})/\text{TP}$ 字节。

流水线并行把 $L$ 层分成 $p$ 个阶段，每个阶段 $L/p$ 层，但它不会减少激活。在通常的**一前一后**（one-forward-one-backward）调度中，流水线填满之后，每个阶段交替进行一个微批量的前向传播和一个更早的微批量的反向传播。于是第一个阶段同时有 $p$ 个微批量在途，每个经过 $L/p$ 层：相当于一个微批量经过全部 $L$ 层。

**激活检查点**（activation checkpointing）只保存每一层的输入，每个词元 $2d$ 字节，并在反向传播时重算这一层。内存降为保存下来的输入，加上任一时刻一层的激活；计算则增加一次前向传播，即三分之一。AI 系列模块 8 还为通信缓冲区和碎片留出 5% 到 10%，所以下面的模型只允许使用 H100 的 80 GB 中的 72 GB。这个模型没有计入 logits，词表为 32,000 时，logits 每个序列约增加 0.5 GB。

::: example 纯数据并行放得下吗？
这个 13B 模型有 40 层，$d=h_{kv}=5{,}120$，$d_{\rm ff}=13{,}824$。在 DP 32 下并对优化器状态分片时，每个 GPU 保存 $(4+12/32)\times13\times10^9$ 字节 $\approx56.9$ GB 的模型状态。一层每个词元保存 $12\times5{,}120+4\times5{,}120+6\times13{,}824=164{,}864$ 字节，所以一个 4,096 词元的序列经过 40 层，会增加 27.0 GB。总量为 83.9 GB，远远超过 72 GB 的预算。使用检查点时，保存的输入占 $2\times5{,}120\times4{,}096\times40$ 字节 $\approx1.68$ GB，一层占 0.68 GB。总量降到 59.2 GB，放得下；如果梯度用 fp32 保存，总量将是 85.2 GB，就放不下了。
```check
states = (4 + Rational(12, 32))*13
rounds(states, "56.9")
per_token = 12*5120 + 4*5120 + 6*13824
same(per_token, 164864)
rounds(Rational(per_token*4096*40, 10**9), "27.0")
rounds(states + Rational(per_token*4096*40, 10**9), "83.9")
rounds(Rational(2*5120*4096*40, 10**9), "1.68")
rounds(Rational(per_token*4096, 10**9), "0.68")
rounds(states + Rational(2*5120*4096*40 + per_token*4096, 10**9), "59.2")
rounds(states + Rational(2*5120*4096*40 + per_token*4096, 10**9) + 26, "85.2")
rounds((4 + Rational(12, 8))*Rational(13, 4), "17.9")
```
:::

## 通信与重叠 {#communication}

每种并行方式都会增加自己的开销。

- **数据并行**每步对梯度做一次 all-reduce。每个 GPU 保存 $2N/(\text{TP}\cdot\text{PP})$ 字节的 bf16 梯度。在一台服务器内部，all-reduce 以环的形式在 NVLink 上运行。副本跨越多台服务器时，它像模块 7 那样分阶段进行，使每块网卡都承担一份流量。优化器状态分片时，它分成两步完成：先对梯度做 reduce-scatter，使每个 GPU 能更新自己的分片，再对更新后的权重做 all-gather；如 AI 系列模块 8 所示，搬运的字节数与 all-reduce 相同。框架把梯度分成若干个桶，反向传播一产生某个桶，就对这个桶做归约，所以 reduce-scatter 可以与计算**重叠**（overlap）。重叠没有隐藏的部分是**暴露的**（exposed），会增加这一步的时间。All-gather 必须等待更新完成。当一步在几个微批量上累积梯度时，这些桶只在最后一个微批量的反向传播期间才就绪，这段时间约为该微批量计算的 $\tfrac23$，重叠能隐藏的不会超过这么多。下面的模型隐藏 reduce-scatter 的 80%（如果这个窗口容纳不下这么多，就只隐藏窗口能容纳的部分），并让 all-gather 全部暴露；有些框架则把 all-gather 与下一步的前向传播重叠。
- **张量并行**在每一层内部对激活做 all-reduce。按 AI 系列模块 8 的统计，每个微批量每层有四次残差大小的 all-reduce，前向传播两次，反向传播两次，每次为微批量词元数 × 宽度 × 2 字节。在基本实现中，下一个操作要等待每次的结果，所以这段时间位于**关键路径**（critical path）上，不会被隐藏；AI 系列模块 8 提到了能把其中一部分重叠起来的变体。这就是 TP 留在服务器内部、走 NVLink 的原因。
- **流水线并行**的代价是**气泡**（bubble）：有 $p$ 个阶段、每个副本 $m$ 个微批量时，填充和排空流水线会增加忙碌时间的 $(p-1)/m$。在阶段之间传递的激活是从一个阶段到下一个阶段的发送，与每个阶段的计算相比很小。在下面的 DP 8 × PP 4 中，各阶段位于不同的服务器上，每个微批量 41.9 MB 的激活在网络上需要 0.84 ms，而计算需要 135 ms。基本的调度会等待这些发送，每步累计可达 0.11 s；下面的模型不计入它们。

::: example 张量并行的账单
在这个 13B 模型中，宽度为 5,120，微批量为 4,096 个词元，一个残差张量为 $4096\times5120\times2\approx41.9$ MB。在 NVLink 上对 8 个 GPU 做一次环形 all-reduce 需要 $2\times\tfrac78\times41.9\ \text{MB}/450\ \text{GB/s}\approx0.163$ ms。在 DP 4 × TP 8 下，每个副本运行 $2{,}097{,}152/(4\times4096)=128$ 个微批量，所以每个 GPU 每步要参与 $4\times40\times128=20{,}480$ 次这样的 all-reduce：共 3.34 s，全都没有被隐藏。
```check
act = 4096*5120*2
rounds(act/10**6, "41.9")
one = 2*Rational(7, 8)*act/(450*10**9)
rounds(one*1000, "0.163")
same(512*4096//(4*4096), 128)
rounds(4*40*128*one, "3.34")
rounds(act/(50*10**9)*1000, "0.84")
rounds(2*64*act/(50*10**9), "0.11")
rounds(6*13*10**9*512*4096/(32*989*10**12*Rational(6, 10))/64*1000, "135")
rounds(4*40*128*14*Rational(2, 10**6), "0.57")
```
:::

## 选择布局 {#layouts}

::: compute 每步时间模型
用五种布局估算 13B 模型在 32 块 H100（4 台服务器，每台 8 块）上一步的时间，并对照 72 GB 的预算检查每种布局。一步的时间是四项之和：以峰值的 60% 进行的计算、流水线气泡、NVLink 上的张量并行 all-reduce，以及数据并行 all-reduce 暴露的部分。GPU 先按它在张量并行组内的序号编号，然后按数据并行序号，最后按流水线阶段，所以张量并行组永远不会跨出一台服务器。
```python
PEAK, ACHIEVED = 989e12, 0.6                 # H100 dense bf16 peak; fraction the model's kernels reach
NVLINK, NETWORK, SERVER = 450e9, 50e9, 8     # bytes/s per GPU, each direction; GPUs per server
BUDGET = 72e9                                # 80 GB less 10% headroom


def allreduce(nbytes, ranks, per_server):
    """Bandwidth term of an all-reduce: a ring inside a server, in stages across servers (Module 7)."""
    g = min(ranks, per_server)               # the group's ranks in each server
    s = ranks // g                           # servers the group spans
    return 2 * (g - 1) / g * nbytes / NVLINK + 2 * (s - 1) / s * (nbytes / g) / NETWORK


def memory(m, dp, tp, pp, checkpoint):
    """Bytes per GPU: model states with ZeRO-1, plus the activations of the first pipeline stage."""
    states = (4 + 12 / dp) * m["params"] / (tp * pp)
    d, kv, ff = m["width"], m["kv"], m["ff"]
    layer = m["micro"] * (8 * d + (4 * d + 4 * kv + 6 * ff) / tp)     # one micro-batch, one layer
    if checkpoint:
        return states + m["layers"] * m["micro"] * 2 * d + layer      # stored inputs, one layer at a time
    return states + m["layers"] * layer                               # p micro-batches of L/p layers


def step(m, gpus, dp, tp, pp, checkpoint=False, overlap=0.8):
    assert dp * tp * pp == gpus and tp <= SERVER
    compute = 6 * m["params"] * m["tokens"] / (gpus * PEAK * ACHIEVED)  # the 6ND shortcut
    mb = m["tokens"] // (dp * m["micro"])                               # micro-batches per replica
    tensor = 4 * (m["layers"] // pp) * mb * allreduce(m["micro"] * m["width"] * 2, tp, SERVER)
    if checkpoint:
        compute *= 4 / 3                                                # one extra forward pass,
        tensor *= 6 / 4                                                 # with its two all-reduces
    bubble = (compute + tensor) * (pp - 1) / mb                         # fill and drain of the pipeline
    grads = allreduce(2 * m["params"] / (tp * pp), dp, max(1, SERVER // tp))
    hidden = min(overlap * grads / 2, 2 / 3 * compute / mb)             # the reduce-scatter half only
    total = compute + bubble + tensor + grads - hidden
    mfu = 6 * m["params"] * m["tokens"] / total / (gpus * PEAK)
    return compute, bubble, tensor, grads - hidden, total, mfu


m13 = dict(params=13e9, layers=40, width=5120, kv=5120, ff=13824, tokens=512 * 4096, micro=4096)
print(f"{'layout':22s}{'compute':>8s}{'bubble':>8s}{'TP':>6s}{'DP':>6s}{'step':>7s}{'MFU':>7s}  memory")
for dp, tp, pp, ck in ((32, 1, 1, False), (32, 1, 1, True), (4, 8, 1, False), (8, 4, 1, False), (8, 1, 4, False)):
    c, b, t, g, total, mfu = step(m13, 32, dp, tp, pp, ck)
    gb = memory(m13, dp, tp, pp, ck) / 1e9
    label = f"DP {dp}" + (f" x TP {tp}" if tp > 1 else "") + (f" x PP {pp}" if pp > 1 else "")
    label += ", checkpointing" if ck else ""
    verdict = "fits" if gb <= BUDGET / 1e9 else "does not fit"
    print(f"{label:22s}{c:8.2f}{b:8.2f}{t:6.2f}{g:6.2f}{total:7.2f}{100 * mfu:6.1f}%  {gb:4.1f} GB, {verdict}")
```
```output
layout                 compute  bubble    TP    DP   step    MFU  memory
DP 32                     8.61    0.00  0.00  0.12   8.73  59.2%  83.9 GB, does not fit
DP 32, checkpointing     11.49    0.00  0.00  0.12  11.61  44.5%  59.2 GB, fits
DP 4 x TP 8               8.61    0.00  3.34  0.06  12.01  43.0%  20.6 GB, fits
DP 8 x TP 4               8.61    0.00  1.43  0.07  10.11  51.1%  29.7 GB, fits
DP 8 x PP 4               8.61    0.40  0.00  0.02   9.03  57.2%  44.9 GB, fits
```
:::

除非要重算，每种布局都有同样的 8.61 s 计算；它们的区别在于增加了什么，以及保存了什么。纯数据并行只增加 0.12 s 暴露的 all-reduce，MFU 本可以达到 59.2%，接近它的内核所允许的 60%，但它放不下。检查点让它放得下，同时让计算增加三分之一；MFU 只统计模型的 $6NT$ 次 FLOPs，所以降到 44.5%。TP 8 增加了 3.34 s，而且没有任何部分被隐藏，MFU 降到 43%。TP 4 的代价是 1.43 s：每次 all-reduce 便宜一些，而且在 DP 8 下，每个副本运行的微批量只有一半。四个流水线阶段把每个 GPU 分到的那部分模型除以四，但不会减少 27 GB 的激活。考虑到优化器状态现在只在 8 个而不是 32 个副本上分片，模型状态从 56.9 GB 降到 17.9 GB，总量降到 45 GB。有 64 个微批量时，这些阶段因气泡损失 0.40 s，给出放得下的四种布局中最快的一步：9.03 s，MFU 为 57.2%。

这些数字印证了 AI 系列模块 8 的建议。放得下时，数据并行是代价最低的布局。放不下时，问题在于哪种额外开销的代价最低。这里，有许多微批量的流水线比重算或张量并行的 all-reduce 代价更低，与对更多模型状态分片的代价相当；后者是 AI 系列模块 8 提出的第一种办法，下面的例题会估算它的代价。当一层的内存或计算必须拆分时，加入 TP，并把它留在一台服务器内部。当层堆栈必须拆分，并且有足够多的微批量让气泡保持很小时，加入 PP。

::: example 其他放得下的办法
在每台服务器内部对全部模型状态分片，并在服务器之间复制，这是 AI 系列模块 8 为它自己的案例研究制定的方案。它让 DP 32 放进约 53 GB：26 GB 的状态和 27 GB 的激活。这样，每个微批量都要在服务器内部两次聚集权重，并对自己的梯度做 reduce-scatter，在 NVLink 上约需 0.15 s，而计算需要 0.54 s。每步一次，每个 GPU 持有的那八分之一梯度与其他服务器上对应的 GPU 做 all-reduce。更新之后不需要 all-gather，因为权重在使用之前会再次被聚集。这些通信的 80% 被隐藏时，这一步约需 9.1 s。把梯度分片到全部 32 个副本上（ZeRO-2）也放得下，约需 59 GB，代价是它的 16 个微批量每个都要做一次 reduce-scatter；练习 8.4 估算了这一代价。只对一半的层做检查点同样放得下，需要 71.9 GB，但一步需要 10.2 s。
```check
comp = 6*13*10**9*512*4096/(32*989*10**12*Rational(6, 10))
rounds(Rational(16*13, 8), "26")
rounds(Rational(16*13, 8) + Rational(164864*4096*40, 10**9), "53.0")
fs = 3*Rational(7, 8)*26*10**9/(450*10**9)
rounds(fs, "0.15")
rounds(comp/16, "0.54")
inter = 2*Rational(3, 4)*Rational(26*10**9, 8)/(50*10**9)
rounds(comp + 16*Rational(2, 10)*fs + inter - min(Rational(8, 10)*inter, Rational(2, 3)*comp/16), "9.1")
rounds(2*13 + Rational(14*13, 32) + Rational(164864*4096*40, 10**9), "59")
rounds(4*13 + Rational(12*13, 32) + Rational(20*164864*4096 + 20*2*5120*4096 + 164864*4096, 10**9), "71.9")
ar32 = 2*Rational(7, 8)*26*10**9/(450*10**9) + 2*Rational(3, 4)*Rational(26*10**9, 8)/(50*10**9)
c76 = comp*Rational(7, 6)
rounds(c76 + ar32 - min(Rational(8, 10)*ar32/2, Rational(2, 3)*c76/16), "10.2")
```
:::

这个模型有意做得很简单，没有计入以下几项开销：

- 注意力的 FLOPs；
- 模块 7 中的延迟项：按练习 7.1 为 NVLink 假设的 $\alpha=2$ μs，TP 8 的 20,480 次 all-reduce 每次 14 步，会增加 0.57 s；
- 流水线的发送，如上所述；
- 不均衡的流水线阶段：词表为 32,000 时，DP 8 × PP 4 的最后一个阶段还要运行有 1.64 亿个参数的输出层，相当于半层的工作量，而流水线按最慢阶段的节奏运行，这里约多出 0.23 s；
- 内核启动之间的空隙和掉队者。

因此它给出的 MFU 都是上限：模块 6 指出，调优良好的训练报告的 MFU 为 35% 到 50%。真实的训练要用模块 6 的性能剖析来检查时间花在了哪里。

## 本站相关内容 {#elsewhere}

[AI 系列模块 8](../ai/module_08_ZH.html#s8) 推导了这里使用的内存核算，它关于[数据并行](../ai/module_08_ZH.html#s9)和[张量并行与流水线并行](../ai/module_08_ZH.html#s10)的两节推导了这里估算的通信模式。[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#flops) 解释了简便公式 $6ND$。在预训练实战中，[模块 6](../pretrain/module_06_ZH.html#fsdp) 统计 FSDP2 在每种设置下 all-gather 和 reduce-scatter 多少数据，[模块 7](../pretrain/module_07_ZH.html#parallel-layout) 把张量、上下文、流水线和数据并行组合成 Llama 3 405B 的布局，并统计每个维度每步发送多少数据，[模块 9](../pretrain/module_09_ZH.html#memory-layout) 为一次 124M 和一次 1B 的运行规划每块 GPU 的内存和并行布局。

## 练习 {#exercises}

:::: exercise 隐藏与暴露 {#ex-8-1} ★
一次梯度 all-reduce 需要 1.2 s，重叠本可以隐藏其中的 80%。这一步的计算需要 10 s，分布在每个副本的 16 个微批量上。All-reduce 增加了多少时间，占这一步的多大比例？如果副本把它的批量作为一个微批量运行，又会怎样？
::: solution
只有最后一个微批量的反向传播能隐藏它：$\tfrac23\times10/16\approx0.417$ s，少于 80% 对应的 0.96 s。暴露的部分为 $1.2-0.417=0.783$ s，所以这一步需要 10.78 s，其中暴露的通信占 7.3%。只有一个微批量时，窗口是整个反向传播，即 6.67 s，足以隐藏全部 80%：暴露的部分为 $0.2\times1.2=0.24$ s，占这一步的 2.3%。
```check
window = Rational(2, 3)*10/16
rounds(window, "0.417")
exposed = Rational(12, 10) - min(Rational(8, 10)*Rational(12, 10), window)
rounds(exposed, "0.783")
rounds(exposed/(10 + exposed), "0.073")
rounds(Rational(2, 3)*10, "6.67")
holds(Rational(8, 10)*Rational(12, 10) < Rational(2, 3)*10)
same(Rational(12, 10) - Rational(8, 10)*Rational(12, 10), Rational(24, 100))
rounds(Rational(24, 100)/(10 + Rational(24, 100)), "0.023")
```
:::
::::

:::: exercise 小气泡 {#ex-8-2} ★★
一条流水线有 4 个阶段。需要多少个微批量，才能使调度中的空闲比例 $(p-1)/(m+p-1)$ 低于 5%？
::: solution
$3/(m+3)<0.05$ 要求 $m+3>60$，所以 $m>57$：至少 58 个微批量。AI 系列模块 8 求得目标为 10% 时需要 28 个；把气泡减半，所需的微批量大约要翻一番。
```check
same(min(m_ for m_ in range(1, 200) if Rational(3, m_ + 3) < Rational(5, 100)), 58)
```
:::
::::

:::: exercise 选择布局 {#ex-8-3} ★★★
一个 700 亿参数的模型有 80 层，宽度为 8,192，键值宽度为 1,024，MLP 宽度为 28,672。它在 8 台服务器的 64 块 H100 上训练，每步 1,024 个序列，每个序列 4,096 个词元，每个微批量是一个序列。在对优化器状态分片（ZeRO-1）且不使用检查点的情况下，检查 DP 16 × TP 4、DP 8 × TP 8、DP 4 × TP 4 × PP 4 和 DP 4 × TP 8 × PP 2 中哪些能放进 72 GB。用每步时间模型估算放得下的布局（像它那样给 GPU 编号），然后做出选择。
::: solution
**内存。** 一层每个词元保存 $8\times8{,}192+(4\times8{,}192+4\times1{,}024+6\times28{,}672)/\text{TP}$ 字节：TP 4 时为 117,760，TP 8 时为 91,648。于是一个 4,096 词元的序列经过 80 层，分别占 38.6 GB 和 30.0 GB。
- DP 16 × TP 4 在保存任何激活之前，模型状态就有 $(4+\tfrac{12}{16})\times70/4\approx83.1$ GB，所以放不下。
- DP 8 × TP 8 保存 $(4+\tfrac{12}{8})\times70/8\approx48.1$ GB 的状态，加上 30.0 GB 的激活：78.2 GB，放不下。
- DP 4 × TP 4 × PP 4 保存 $(4+3)\times70/16\approx30.6$ GB 的状态，加上 38.6 GB 的激活：69.2 GB，放得下。
- DP 4 × TP 8 × PP 2 保存同样的 30.6 GB 状态，加上 30.0 GB 的激活：60.7 GB，放得下。

**时间。** 计算为 46.4 s，DP 4 的每个副本运行 256 个微批量。一个残差张量为 $4096\times8192\times2=67.1$ MB。
- TP 4 时，每次 all-reduce 需要 $2\times\tfrac34\times67.1\ \text{MB}/450\ \text{GB/s}=0.224$ ms。四个流水线阶段各有 20 层，所以一个 GPU 要参与 $4\times20\times256$ 次这样的 all-reduce：4.58 s。气泡是忙碌时间（计算加上 all-reduce）的 $3/256$：0.60 s。8.75 GB 的梯度跨 2 台服务器分阶段做 all-reduce 需要 0.107 s。只有 reduce-scatter 那一半能被隐藏，它的 80%，即 0.043 s，能放进 0.121 s 的窗口，剩下 0.06 s。这一步需要 51.6 s，MFU 为 53.9%。
- TP 8 时，每次 all-reduce 需要 0.261 ms，一个 GPU 要参与 $4\times40\times256$ 次：10.69 s。气泡为 0.22 s。梯度经过网络需要 0.26 s，reduce-scatter 那一半的 80%，即 0.105 s，能放进窗口，剩下 0.16 s。这一步需要 57.5 s，MFU 为 48.4%。

选择 DP 4 × TP 4 × PP 4。TP 4 的 all-reduce 的代价不到 TP 8 的一半，而且有 256 个微批量时，四个阶段的气泡很小。它与 DP 16 × TP 4 假如放得下时所需的 51.4 s 相差不到 1%。不过余量很小：如果梯度用 fp32 保存，DP 4 × TP 4 × PP 4 将需要 78.0 GB，只有 DP 4 × TP 8 × PP 2 放得下，需要 69.4 GB。
```check
act4 = 8*8192 + Rational(4*8192 + 4*1024 + 6*28672, 4)
act8 = 8*8192 + Rational(4*8192 + 4*1024 + 6*28672, 8)
same(act4, 117760)
same(act8, 91648)
rounds(act4*4096*80/10**9, "38.6")
rounds(act8*4096*80/10**9, "30.0")
rounds((4 + Rational(12, 16))*Rational(70, 4), "83.1")
rounds((4 + Rational(12, 8))*Rational(70, 8), "48.1")
rounds((4 + Rational(12, 8))*Rational(70, 8) + act8*4096*80/10**9, "78.2")
rounds((4 + 3)*Rational(70, 16), "30.6")
rounds((4 + 3)*Rational(70, 16) + act4*4096*80/10**9, "69.2")
rounds((4 + 3)*Rational(70, 16) + act8*4096*80/10**9, "60.7")
rounds((6 + 3)*Rational(70, 16) + act4*4096*80/10**9, "78.0")
rounds((6 + 3)*Rational(70, 16) + act8*4096*80/10**9, "69.4")
comp = 6*70*10**9*1024*4096/(64*989*10**12*Rational(6, 10))
rounds(comp, "46.4")
same(1024*4096//(4*4096), 256)
res = 4096*8192*2
t4 = 2*Rational(3, 4)*res/(450*10**9)
t8 = 2*Rational(7, 8)*res/(450*10**9)
rounds(res/10**6, "67.1")
rounds(t4*1000, "0.224")
rounds(t8*1000, "0.261")
rounds(4*20*256*t4, "4.58")
rounds(4*40*256*t8, "10.69")
holds(4*20*256*t4 < 4*40*256*t8/2)
grads = Rational(2*70*10**9, 16)
window = Rational(2, 3)*comp/256
rounds(window, "0.121")
ar4 = 2*Rational(1, 2)*grads/(450*10**9) + 2*Rational(1, 2)*(grads/2)/(50*10**9)
ar8 = 2*Rational(3, 4)*grads/(50*10**9)
rounds(ar4, "0.107")
rounds(Rational(8, 10)*ar4/2, "0.043")
rounds(ar8, "0.26")
rounds(Rational(8, 10)*ar8/2, "0.105")
holds(Rational(8, 10)*ar8/2 < window)
bub4 = (comp + 4*20*256*t4)*Rational(3, 256)
bub8 = (comp + 4*40*256*t8)/256
rounds(bub4, "0.60")
rounds(bub8, "0.22")
exp4 = ar4 - min(Rational(8, 10)*ar4/2, window)
exp8 = ar8 - min(Rational(8, 10)*ar8/2, window)
rounds(exp4, "0.06")
rounds(exp8, "0.16")
step4 = comp + bub4 + 4*20*256*t4 + exp4
step8 = comp + bub8 + 4*40*256*t8 + exp8
rounds(step4, "51.6")
rounds(step8, "57.5")
rounds(comp*Rational(6, 10)/step4, "0.539")
rounds(comp*Rational(6, 10)/step8, "0.484")
ar16 = 2*Rational(1, 2)*Rational(2*70*10**9, 4)/(450*10**9) + 2*Rational(7, 8)*(Rational(2*70*10**9, 4)/2)/(50*10**9)
step16 = comp + 4*80*64*t4 + ar16 - min(Rational(8, 10)*ar16/2, Rational(2, 3)*comp/64)
rounds(step16, "51.4")
holds(step4/step16 < Rational(101, 100))
```
:::
::::

:::: exercise 对梯度分片 {#ex-8-4} ★★★
使用 ZeRO-2 时，13B 模型的 DP 32 也对梯度分片，约需 59 GB，放得下。但现在它的 16 个微批量中的每一个，都必须在自己的反向传播期间对 26 GB 的 bf16 梯度做 reduce-scatter，而更新后的权重在更新之后做一次 all-gather。分阶段的 reduce-scatter 搬运的字节数是模块 7 中分层 all-reduce 的一半。像每步时间模型那样，假设重叠能隐藏每次 reduce-scatter 的 80%，而 all-gather 完全不能隐藏。估算每步时间和 MFU，并与 DP 8 × PP 4 的 9.03 s 和 57.2% 比较。
::: solution
一次 reduce-scatter 需要 $\tfrac78\times26\ \text{GB}/450\ \text{GB/s}+\tfrac34\times3.25\ \text{GB}/50\ \text{GB/s}=50.6+48.8\approx99.3$ ms。它所在微批量的反向传播为 $\tfrac23\times8.61/16\approx0.359$ s，足以隐藏其中的 80%，剩下 19.9 ms，16 个微批量合计 0.32 s。All-gather 搬运同样多的字节，需要 99.3 ms。这一步需要 $8.61+0.32+0.10\approx9.03$ s，MFU 为 57.2%：与 DP 8 × PP 4 相差不到 0.1%，这个差距已经小于模型能分辨的程度。模型没有计入 DP 8 × PP 4 的流水线发送（最多 0.11 s）和它不均衡的最后一个阶段（约 0.23 s），也无法判断 ZeRO-2 的 reduce-scatter 实际上能重叠得多好：如果完全没有被隐藏，ZeRO-2 的一步需要 10.3 s。这个模型无法在两者之间做出选择。正如 AI 系列模块 8 所建议的，应当实测这些候选方案。
```check
rounds(2*13 + Rational(14*13, 32) + Rational(164864*4096*40, 10**9), "59")
comp = 6*13*10**9*512*4096/(32*989*10**12*Rational(6, 10))
rs = Rational(7, 8)*26*10**9/(450*10**9) + Rational(3, 4)*Rational(26*10**9, 8)/(50*10**9)
rounds(Rational(7, 8)*26*10**9/(450*10**9)*1000, "50.6")
rounds(Rational(3, 4)*Rational(26*10**9, 8)/(50*10**9)*1000, "48.8")
rounds(rs*1000, "99.3")
rounds(Rational(2, 3)*comp/16, "0.359")
holds(Rational(8, 10)*rs < Rational(2, 3)*comp/16)
rounds(Rational(2, 10)*rs*1000, "19.9")
rounds(16*Rational(2, 10)*rs, "0.32")
step = comp + 16*Rational(2, 10)*rs + rs
rounds(step, "9.03")
rounds(comp*Rational(6, 10)/step, "0.572")
rounds(comp + 17*rs, "10.3")
ar_pp = 2*Rational(7, 8)*Rational(2*13*10**9, 4)/(450*10**9)
pp4 = comp + comp*Rational(3, 64) + ar_pp - min(Rational(8, 10)*ar_pp/2, Rational(2, 3)*comp/64)
rounds(pp4, "9.03")
rounds(comp*Rational(6, 10)/pp4, "0.572")
holds(abs(step - pp4)/pp4 < Rational(1, 1000))
layer_ = 4*5120**2 + 3*5120*13824
head_ = 32000*5120
rounds(head_/10**6, "164")
rounds(Rational(head_, layer_), "0.5")
rounds(comp*(4*(10*layer_ + head_)/Rational(13*10**9) - 1), "0.23")
rounds(2*64*Rational(4096*5120*2, 50*10**9), "0.11")
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么张量并行的通信比同样大小的数据并行通信代价更高？
- [x] 它位于关键路径上：下一个操作需要每次的结果，所以在基本实现中它不能与计算重叠
- [ ] 它总是使用服务器之间的网络
- [ ] 它每步只发生一次
> 数据并行 all-reduce 的一部分可以与最后一个微批量的反向传播重叠；而每一次张量并行 all-reduce 都必须在下一个操作开始之前完成，并且发生在每个微批量的每一层中。

? 为什么流水线并行不能减少第一个阶段的激活内存？
- [ ] 每个阶段都保存整个模型的权重
- [x] 在一前一后调度中，它同时有 $p$ 个微批量在途，每个经过 $L/p$ 层
- [ ] 气泡会保存额外的激活
> $p\times L/p=L$ 层的量：相当于一个微批量经过整个模型。

? 什么能缩小流水线气泡？
- [ ] 更多的流水线阶段
- [x] 每步更多的微批量
- [ ] 更快的网络
> 气泡增加忙碌时间的 $(p-1)/m$。

? 同一个模型在同样的 GPU 上的两种布局有相同的计算时间。由什么来决定选哪一种？
- [ ] 它们每步的 FLOPs
- [x] 先看各自能否放进内存，再看各自增加的通信和空闲时间，以及其中有多少被重叠隐藏
- [ ] 服务器的数量
> 每种布局分摊的都是同样的工作；不同的是额外增加的开销，而放不下的布局根本不在候选之列。
```
