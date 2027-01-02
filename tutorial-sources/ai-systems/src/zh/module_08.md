---
title: 剖析一个训练步
part: 3
minutes: 100
needs: 模块 4 到 7；内存核算与并行布局（[AI 系列模块 8](../ai/module_08_ZH.html)，“内存核算”和“张量、流水线与上下文并行”）
lead: 把计算、内存、通信、重叠和空闲时间放在一起，预测一种并行布局的每步时间。
goals:
  - 由一步的 FLOPs 和可以达到的速率估算这一步的计算时间
  - 估算使用与不使用激活检查点时每块 GPU 所需的显存
  - 加上每种并行方式所需的通信，并算出其中被重叠隐藏的部分
  - 按预测的每步时间和 MFU 比较各种布局，并对照 AI 系列模块 8 的建议
---

## 计算 {#compute}

一个训练步处理的全局批次含有 $T$ 个词元。把简便公式 $6ND$ 用于这一批数据，有 $N$ 个参数的稠密模型每步约需 $6NT$ 次浮点运算。这里统计主要的参数矩阵乘法，略去计算注意力分数以及对值向量加权求和的开销，后两项中每个词元的运算量都随序列长度增长。假设把工作均分给 $G$ 块 GPU，每块 GPU 做这些矩阵乘法时的持续算力是峰值 $P_{\rm peak}$ 的 $e$ 倍，则计算所需的时间为
$$
t_{\rm compute}=\frac{6NT}{G\,P_{\rm peak}\,e}.
$$
这里固定 $e$，以便单独比较布局带来的开销。实际运行中，矩阵变小可能改变 $e$。加上重算、通信和空闲时间后，用 $\mathrm{MFU}=6NT/(G\,P_{\rm peak}\,t_{\rm step})$ 估算模型浮点运算利用率。即使某层再次执行，分子也只计一次模型所需的运算量。这里采用 [PaLM 论文讨论 MFU 时](https://arxiv.org/pdf/2204.02311)给出的简化运算量估计。

::: example 130 亿参数模型的一步
一个有 $13\times10^9$ 个参数的模型在 32 块 H100 SXM 上训练，每步 512 个序列，每个序列 4,096 个词元，$T\approx2.1\times10^6$。每步约需 $6\times13\times10^9\times2{,}097{,}152\approx1.64\times10^{17}$ 次浮点运算。采用 [NVIDIA NeMo 给出的稠密 bf16 峰值](https://docs.nvidia.com/nemo/automodel/nightly/performance/performance-summary)，每块 GPU 为 989 TFLOP/s。假设 $e=0.60$，则计算需要 8.61 s。
```check
T_ = 512*4096
C = 6*13*10**9*T_
rounds(C, "1.64e17")
rounds(C/(32*989*10**12*Rational(6, 10)), "8.61")
```
:::

## 内存 {#memory}

沿用 [AI 系列模块 8](../ai/module_08_ZH.html#s10) 的记法，把布局写成 DP × TP × PP。每个数据并行副本包含 PP 个流水线阶段，每个阶段有 TP 个进程做张量并行。每个副本把分到的数据再分成若干**微批量**（micro-batch），这里每个微批量是一个序列。把各微批量的梯度相加，再更新一次参数，这就是**梯度累积**（gradient accumulation）。若每个微批量含 $b$ 个词元，每个副本处理 $m$ 个微批量，则 $T=b\,m\,\text{DP}$。先分开估算模型状态和保存的激活占用的显存。

- **模型状态。** 假设权重和梯度均用 bf16，每个参数共占 4 字节。再加上 fp32 主权重和 Adam 的两个 fp32 矩，共增加 12 字节。近似认为 TP 和 PP 均分参数。用 [ZeRO 第一阶段](https://arxiv.org/pdf/1910.02054)把这 12 字节对应的状态分片到各副本上，每块 GPU 需保存 $(4+12/\text{DP})\,N/(\text{TP}\cdot\text{PP})$ 字节。如果改用 fp32 保存累积梯度，每块 GPU 就要多用 $2N/(\text{TP}\cdot\text{PP})$ 字节。
- **激活。** 沿用 AI 系列模块 8 的估算，设 bf16 的块使用 RMSNorm、SwiGLU MLP 和 [FlashAttention](https://arxiv.org/pdf/2205.14135)，不用 dropout。记模型宽度为 $d$，键的宽度为 $h_{kv}$（值的宽度也相同），MLP 宽度为 $d_{\rm ff}$。四份宽度为 $d$ 的共享输入每个词元占 $8d$ 字节，其中两个归一化层各一份，查询、键和值的投影共用一份，MLP 一份。查询和注意力输出再占 $4d$ 字节，键和值占 $4h_{kv}$ 字节，三个 MLP 中间张量占 $6d_{\rm ff}$ 字节。分片前每层每个词元合计 $12d+4h_{kv}+6d_{\rm ff}$ 字节。TP 对查询、注意力输出、键、值以及 MLP 中间张量做分片。这里不用[序列并行](https://arxiv.org/pdf/2205.05198)，每块 GPU 都保留前面四份共享输入，因此每层每个词元需要 $8d+(4d+4h_{kv}+6d_{\rm ff})/\text{TP}$ 字节。实际保存的张量取决于内核融合和重算策略。

流水线并行把 $L$ 层分成 $p$ 个阶段，每个阶段 $L/p$ 层。在[非交错式一前一后调度](https://arxiv.org/pdf/2104.04473)（1F1B）中，预热后各阶段交替进行前向传播和反向传播。第一个阶段最多同时保存 $\min(m,p)$ 个微批量的激活。若 $m\ge p$，峰值相当于 $p\times L/p=L$ 层的激活，与一个微批量经过整个模型一样多。后面的阶段可能占用更少。

若每层都设**激活检查点**（activation checkpointing），就只保存各层的输入（每个词元 $2d$ 字节），反向传播时再重算这一层。显存按保存的输入加上一层重算所需的激活来估算。假设一次前向传播的计算量为一份，反向传播为两份。多做一次前向传播，计算量就增加三分之一。

从 [H100 SXM 的 80 GB 显存](https://resources.nvidia.com/en-us-gpu-resources/h100-datasheet-24306?download=1)中预留 10% 给缓冲区、碎片和其他开销。下文的“放得下”指每块 GPU 的估算值在 72 GB 以内，GB 按十进制计算。实际显存峰值还需单独核实。例如，词表大小为 32,000 时，若在输出阶段完整生成未分片的 fp32 logits，每个序列还需 $4096\times32000\times4\approx0.52$ GB，这里没有计入。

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
rounds(Rational(4096*32000*4, 10**9), "0.52")
```
:::

## 通信与重叠 {#communication}

先用模块 7 的带宽项，暂时忽略启动延迟。假设机内通信和跨机通信分阶段依次进行，各 GPU 均能独立使用表中列出的带宽。

- **数据并行。** 本地累积梯度时，普通 DP 每步对梯度做一次 all-reduce。这里每块 GPU 有 $2N/(\text{TP}\cdot\text{PP})$ 字节的 bf16 梯度。单台服务器内用 NVLink 环，跨服务器用分层算法。这里的 ZeRO-1 调度先对梯度做 reduce-scatter，各自更新分片，再对更新后的权重做 all-gather。若梯度和权重大小相同，两次传输的总字节数与一次 all-reduce 相同。最后一个微批量每完成一组层的反向传播，相应的梯度桶就可以开始归约。假设通信与计算的**重叠**能隐藏 reduce-scatter 时间的 80%，最多隐藏最后一次反向传播那么长的时间。不用检查点时，这个窗口是一个微批量计算时间的 $\tfrac23$。每层都用检查点时，反向传播中还要做一次前向计算，窗口变为总计算时间的 $\tfrac34$（仍按一个微批量计）。更新后的 all-gather 全部计时。只有没被隐藏的**暴露时间**会延长这个训练步。
- **张量并行。** 用 [Megatron 式 TP](https://arxiv.org/pdf/2205.05198) 且不用序列并行时，每个微批量每层有四次与残差张量同样大小的 all-reduce，前向两次，反向两次。每次每个进程的输入缓冲区为 $2bd$ 字节。整层重算还要重复前向的两次通信。这里采用基本调度，下一项操作要等待每次的结果，所以这些调用位于**关键路径**上。TP 组放在一台服务器内，走 NVLink。
- **流水线并行。** 各阶段工作量相同时，填充和排空流水线产生的**气泡**等于忙碌时间（计算加 TP 通信）的 $(p-1)/m$，占两者合计时间的 $(p-1)/(m+p-1)$。下面的 DP 8 × PP 4 把各阶段放在不同服务器上。发送 41.9 MB 的激活需要 0.84 ms，每个阶段对一个微批量做前向和反向计算合计需要 135 ms。对**一个副本的一处阶段边界**，64 次前向发送和 64 次梯度回传若串行执行，合计需要 0.11 s。这样的边界有三处，各处传输可以彼此重叠，也可能与计算重叠。因此 0.11 s 估计的是一条链路的占用时间，不能当作整步额外耗时的上界。模型略去这些发送。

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
same((2+1)*Rational(1, 4), Rational(3, 4))
```
:::

## 选择布局 {#layouts}

::: widget name=training-layout
保持 13B 模型、全局批量和 32 台设备不变，比较数据并行度 × 张量并行度 × 流水线并行度的不同组合。AC 表示完整激活检查点。先用 72 GB 预算，再降至 40 GB、25 GB。每次哪种布局最快？再试试 16 GB。提高服务器间带宽会改变耗时，却无法降低显存估算值。预算高于 80 GB 时，假设设备容量更大而各项速率不变。图中采用与下方 Python 实验相同的理想化代价模型。
:::

::: compute 每步时间模型
用五种布局估算 13B 模型在 32 块 H100（4 台服务器，每台 8 块）上的每步时间。表中列出各项耗时（秒）、MFU 和每块 GPU 的显存估算值（GB）。编号按 TP、DP、PP 的次序从快到慢变化，每连续 8 个编号对应一台服务器。例如在 DP 8 × TP 4 中，每个 DP 组跨 4 台服务器，每台有 2 个进程属于该组。在 DP 8 × PP 4 中，每个 DP 组都在一台服务器内。假设每个注意力头宽 128，按完整的头均分。DP 列为重叠后仍暴露的通信时间。总时间用未取整的数据计算。
```python
PEAK, ACHIEVED = 989e12, 0.6                 # H100 SXM dense bf16 peak and assumed compute efficiency
NVLINK, NETWORK, SERVER = 450e9, 50e9, 8     # bytes/s per GPU, each direction; GPUs per server
BUDGET = 72e9                                # 80 GB less 10% headroom


def allreduce(nbytes, ranks, per_server):
    """Bandwidth term of an all-reduce: a ring inside a server, in stages across servers (Module 7)."""
    if min(ranks, per_server) < 1 or ranks % min(ranks, per_server):
        raise ValueError("all servers must hold equal shares of the group")
    g = min(ranks, per_server)               # the group's ranks in each server
    s = ranks // g                           # servers the group spans
    return 2 * (g - 1) / g * nbytes / NVLINK + 2 * (s - 1) / s * (nbytes / g) / NETWORK


def micro_batches(m, dp, tp, pp):
    """Check the even splits and server placement assumed by this model."""
    if any(type(x) is not int or x < 1 for x in (dp, tp, pp, m["tokens"], m["micro"], m["layers"])):
        raise ValueError("expected positive integer counts")
    if m["tokens"] % (dp * m["micro"]) or m["layers"] % pp:
        raise ValueError("uneven micro-batch or layer split")
    if m["width"] % (128 * tp) or m["kv"] % (128 * tp) or m["ff"] % tp:
        raise ValueError("split whole query heads, KV heads and MLP units evenly")
    group = dp * tp
    if SERVER % tp or (group % SERVER and SERVER % group):
        raise ValueError("TP must be local and each stage must fit evenly into servers")
    return m["tokens"] // (dp * m["micro"])


def memory(m, dp, tp, pp, checkpoint):
    """Bytes per GPU: model states with ZeRO-1, plus the activations of the first pipeline stage."""
    mb = micro_batches(m, dp, tp, pp)
    saved = min(mb, pp) * (m["layers"] // pp)                          # peak on stage 1
    states = (4 + 12 / dp) * m["params"] / (tp * pp)
    d, kv, ff = m["width"], m["kv"], m["ff"]
    layer = m["micro"] * (8 * d + (4 * d + 4 * kv + 6 * ff) / tp)     # one micro-batch, one layer
    if checkpoint:
        return states + saved * m["micro"] * 2 * d + layer            # stored inputs, one working layer
    return states + saved * layer


def step(m, gpus, dp, tp, pp, checkpoint=False, overlap=0.8):
    mb = micro_batches(m, dp, tp, pp)
    if dp * tp * pp != gpus or not 0 <= overlap <= 1 or not 0 < ACHIEVED <= 1:
        raise ValueError("check GPU count, overlap and compute efficiency")
    useful = 6 * m["params"] * m["tokens"]                              # 6NT per step
    compute = useful / (gpus * PEAK * ACHIEVED)
    forward = compute / 3                                               # original forward only
    tensor = 4 * (m["layers"] // pp) * mb * allreduce(m["micro"] * m["width"] * 2, tp, SERVER)
    if checkpoint:
        compute *= 4 / 3                                                # one extra forward pass,
        tensor *= 6 / 4                                                 # with its two all-reduces
    bubble = (compute + tensor) * (pp - 1) / mb                         # fill and drain of the pipeline
    grads = allreduce(2 * m["params"] / (tp * pp), dp, SERVER // tp)
    window = (compute - forward) / mb                                   # backward including recomputation
    hidden = min(overlap * grads / 2, window)                            # reduce-scatter half only
    total = compute + bubble + tensor + grads - hidden
    mfu = useful / (total * gpus * PEAK)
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

以 DP 32 这一行为例。每个进程起初有 26 GB 的梯度。机内两个阶段合计需要 $2\times\tfrac78\times26/450\approx0.101$ s，网络通信再用 $2\times\tfrac34\times(26/8)/50=0.0975$ s。两者之和的一半是 reduce-scatter 的时间。计划隐藏其中的 80%，约 0.079 s，最后一次反向传播的窗口（0.359 s）足够，因此暴露的通信时间约为 0.12 s。

不用重算时，各布局的计算时间都是 8.61 s。DP 32 的 MFU 本可以达到 59.2%，但显存超出预算。使用检查点后显存估算值降到 59.2 GB。由于多做了一次前向传播，MFU 降到 44.5%。TP 8 增加了 3.34 s 的 all-reduce 时间，全部暴露，MFU 降到 43%。TP 4 的代价为 1.43 s，因为每次 all-reduce 稍快一些，而且 DP 8 使每个副本的微批量数减半。

采用 PP 4 时，每块 GPU 保存四分之一的层，优化器状态现在分片到 8 个副本上。模型状态从 56.9 GB 降到 17.9 GB，而第一个阶段仍需 27 GB 的激活，合计每块 GPU 需要 44.9 GB。有 64 个微批量时，气泡耗时 0.40 s。在预算内的四种布局中，这种布局的预测时间最短，每步 9.03 s，MFU 为 57.2%。

这些数字说明了 AI 系列模块 8 的建议。若显存足够且通信代价低，先试 DP。若单层必须拆分，可以在本机链路上试 TP。若要拆开整个层堆栈，又有足够多的微批量，可以试 PP。还应比较把更多模型状态分片的方案。选择取决于批量大小、链路速度和各布局可用的内核。

::: example 收紧显存预算
其余设置保持默认值。预算降到 40 GB 时，刚才最快的 PP 4 方案超出了预算。两个可行方案中，TP 4 需要 29.7 GB，每步 10.11 秒，比 TP 8 的 12.01 秒更快。预算降到 25 GB 时，只剩下占用 20.6 GB 的 TP 8。预算降到 16 GB 时，五个候选方案都放不下。要进一步降低显存需求，可以改变分片方式，或减少保存的激活值。
```check
estimates = []
for dp_, tp_, pp_, ck_ in ((32,1,1,False), (32,1,1,True), (4,8,1,False), (8,4,1,False), (8,1,4,False)):
    states_ = (4 + Rational(12, dp_))*13/(tp_*pp_)
    layer_ = 4096 * (40960 + Rational(123904, tp_))
    saved_ = 40 * 4096 * 2 * 5120 + layer_ if ck_ else 40 * layer_
    estimates.append(states_ + saved_/10**9)
for size_, shown_ in zip(estimates, ["83.9", "59.2", "20.6", "29.7", "44.9"]):
    rounds(size_, shown_)
for budget_, count_ in ((72,4), (40,2), (25,1), (16,0)):
    same(len([v_ for v_ in estimates if v_ <= budget_]), count_)
```
:::

::: example 其他放得下的办法
按 AI 系列模块 8 案例中的方案，在每台服务器内部把全部模型状态分片，在服务器之间复制。DP 32 需要约 53 GB，其中模型状态占 26 GB，激活占 27 GB，尚未计入各层的临时缓冲区。假设各层前向计算完成后就释放聚集来的权重，那么每个微批量每层都需要在机内对权重做两次 all-gather，对梯度做一次 reduce-scatter。所有层合计，每个微批量的 NVLink 通信约需 0.15 s，计算约需 0.54 s。

在本地累积梯度分片，把跨服务器的 all-reduce 推迟到最后一个微批量。[PyTorch FSDP2](https://docs.pytorch.org/docs/2.9/distributed.fsdp.fully_shard.html) 支持这种混合分片调度。每个进程每步只需把自己那八分之一的梯度和另外三个对应进程做一次 all-reduce，用时 0.0975 s。下一次前向传播时才聚集权重，所以更新后无需另做一次 all-gather。乐观地假设两种通信都能隐藏 80%，则每步约需 9.1 s。

把梯度和优化器状态分片到全部 32 个副本上（ZeRO-2），按练习 8.4 的调度约需 59 GB。另一种办法是在 ZeRO-1 下只对 40 层中的 20 层做检查点。多做半次前向传播，计算量增加原来的六分之一。估算时要计入 20 层完整激活、20 层输入和一层重算所需的激活。预计每步 10.2 s，显存为 71.9 GB。如果在估算的峰值时刻再多存一份完整的 fp32 logits，就会超过 72 GB。要依靠这点余量，得先核实各张量何时分配、何时释放。
```check
comp = 6*13*10**9*512*4096/(32*989*10**12*Rational(6, 10))
rounds(Rational(16*13, 8), "26")
rounds(Rational(16*13, 8) + Rational(164864*4096*40, 10**9), "53.0")
fs = 3*Rational(7, 8)*26*10**9/(450*10**9)
rounds(fs, "0.15")
rounds(comp/16, "0.54")
inter = 2*Rational(3, 4)*Rational(26*10**9, 8)/(50*10**9)
same(inter, Rational(975, 10000))
rounds(comp + 16*Rational(2, 10)*fs + inter - min(Rational(8, 10)*inter, Rational(2, 3)*comp/16), "9.1")
rounds(2*13 + Rational(14*13, 32) + Rational(164864*4096*40, 10**9), "59")
partial = 4*13 + Rational(12*13, 32) + Rational(20*164864*4096 + 20*2*5120*4096 + 164864*4096, 10**9)
rounds(partial, "71.9")
holds(partial < 72)
holds(partial + Rational(4096*32000*4, 10**9) > 72)
ar32 = 2*Rational(7, 8)*26*10**9/(450*10**9) + 2*Rational(3, 4)*Rational(26*10**9, 8)/(50*10**9)
rounds(ar32 - inter, "0.101")
rounds(Rational(8, 10)*ar32/2, "0.079")
holds(Rational(8, 10)*ar32/2 < Rational(2, 3)*comp/16)
rounds(ar32 - Rational(8, 10)*ar32/2, "0.12")
c76 = comp*Rational(7, 6)
rounds(c76 + ar32 - min(Rational(8, 10)*ar32/2, (c76 - comp/3)/16), "10.2")
```
:::

以下几项都可能改变布局的排序。

- 简便公式略去了计算注意力分数和对值向量加权求和的开销。
- 时间模型没有计入延迟。按练习 7.1 假设的 $\alpha=2$ μs，TP 8 的 20,480 次 all-reduce 每次 14 轮，会增加 0.57 s。
- 流水线阶段间的发送、内核启动间的空隙和进度落后的进程都可能延长一步的时间。
- 流水线的速度取决于最慢的阶段。在 DP 8 × PP 4 中，一个块约有 $4d^2+3d\,d_{\rm ff}$ 个参数，即 3.17 亿个。最后一个阶段还要运行含 $32000d$ 个参数的输出层，即 1.64 亿个。把十个块加上输出层与假设的平均值（130 亿除以四）比较，估计计算时间多出约 0.23 s。这一粗略结果对参数总量的取整方式和嵌入层的位置很敏感。

这些 MFU 估算值取决于假设的计算速率和调度。更高效的内核或更充分的重叠都可能让实测值超过估算值。可用模块 6 的性能剖析方法实测候选布局。

## 本站相关内容 {#elsewhere}

[AI 系列模块 8](../ai/module_08_ZH.html#s8) 推导了这里使用的内存核算，它关于[数据并行](../ai/module_08_ZH.html#s9)和[张量并行与流水线并行](../ai/module_08_ZH.html#s10)的两节推导了这里估算的通信模式。[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#flops) 解释了简便公式 $6ND$。在预训练实战中，[模块 6](../pretrain/module_06_ZH.html#fsdp) 统计 FSDP2 在每种设置下 all-gather 和 reduce-scatter 多少数据，[模块 7](../pretrain/module_07_ZH.html#parallel-layout) 把张量、上下文、流水线和数据并行组合成 Llama 3 405B 的布局，并统计每个维度每步发送多少数据，[模块 9](../pretrain/module_09_ZH.html#memory-layout) 为一次 124M 和一次 1B 的运行规划每块 GPU 的内存和并行布局。

## 练习 {#exercises}

:::: exercise 隐藏与暴露 {#ex-8-1} ★
考虑普通 DP，各副本都保存完整的优化器状态，在本地累积梯度，不用检查点。一次梯度 all-reduce 需要 1.2 s，**整个** all-reduce 的时间最多有 80% 能与最后一次反向传播重叠。每步计算需要 10 s，分布在每个副本的 16 个微批量上。All-reduce 使这一步增加了多少时间？暴露的通信时间占整步的多大比例？如果每个副本把自己的数据作为一个微批量运行，又会怎样？
::: solution
只有最后一个微批量的反向传播能隐藏它：$\tfrac23\times10/16\approx0.417$ s，少于 80% 对应的 0.96 s。暴露的部分为 $1.2-0.417=0.783$ s，所以这一步需要 10.78 s，其中暴露的通信占 7.3%。只有一个微批量时，窗口是整个反向传播，即 6.67 s，足以隐藏全部 80%：暴露的部分为 $0.2\times1.2=0.24$ s，占这一步的 2.3%。
```check
window = Rational(2, 3)*10/16
rounds(window, "0.417")
exposed = Rational(12, 10) - min(Rational(8, 10)*Rational(12, 10), window)
rounds(exposed, "0.783")
rounds(10 + exposed, "10.78")
rounds(exposed/(10 + exposed), "0.073")
rounds(Rational(2, 3)*10, "6.67")
holds(Rational(8, 10)*Rational(12, 10) < Rational(2, 3)*10)
same(Rational(12, 10) - Rational(8, 10)*Rational(12, 10), Rational(24, 100))
rounds(Rational(24, 100)/(10 + Rational(24, 100)), "0.023")
```
:::
::::

:::: exercise 小气泡 {#ex-8-2} ★★
一条负载均衡的流水线有 4 个阶段。每个副本需要多少个微批量，才能使调度中的空闲比例 $(p-1)/(m+p-1)$ 低于 5%？
::: solution
$3/(m+3)<0.05$ 要求 $m+3>60$，所以 $m>57$：至少 58 个微批量。AI 系列模块 8 求得目标为 10% 时需要 28 个；把气泡减半，所需的微批量大约要翻一番。
```check
same(min(m_ for m_ in range(1, 200) if Rational(3, m_ + 3) < Rational(5, 100)), 58)
same(Rational(3, 57 + 3), Rational(5, 100))
same(min(m_ for m_ in range(1, 200) if Rational(3, m_ + 3) < Rational(10, 100)), 28)
```
:::
::::

:::: exercise 选择布局 {#ex-8-3} ★★★
一个 700 亿参数的模型有 80 层，宽度为 8,192，键值宽度为 1,024，MLP 宽度为 28,672。仍取每个头宽 128（64 个查询头、8 个键值头）。它在 8 台服务器的 64 块 H100 上训练，每步 1,024 个序列，每个序列 4,096 个词元，每个微批量是一个序列。在对优化器状态分片（ZeRO-1）且不使用检查点的情况下，检查 DP 16 × TP 4、DP 8 × TP 8、DP 4 × TP 4 × PP 4 和 DP 4 × TP 8 × PP 2 中哪些能放进 72 GB。用每步时间模型估算放得下的布局（像它那样给 GPU 编号），然后做出选择。
::: solution
**内存。** 一层每个词元保存 $8\times8{,}192+(4\times8{,}192+4\times1{,}024+6\times28{,}672)/\text{TP}$ 字节：TP 4 时为 117,760，TP 8 时为 91,648。于是一个 4,096 词元的序列经过 80 层，分别占 38.6 GB 和 30.0 GB。
- DP 16 × TP 4 在保存任何激活之前，模型状态就有 $(4+\tfrac{12}{16})\times70/4\approx83.1$ GB，所以放不下。
- DP 8 × TP 8 保存 $(4+\tfrac{12}{8})\times70/8\approx48.1$ GB 的状态，加上 30.0 GB 的激活：78.2 GB，放不下。
- DP 4 × TP 4 × PP 4 保存 $(4+3)\times70/16\approx30.6$ GB 的状态，加上 38.6 GB 的激活：69.2 GB，放得下。
- DP 4 × TP 8 × PP 2 保存同样的 30.6 GB 状态，加上 30.0 GB 的激活：60.7 GB，放得下。

**时间。** 计算为 46.4 s，DP 4 的每个副本运行 256 个微批量。一个残差张量为 $4096\times8192\times2\approx67.1$ MB。
- TP 4 时，每次 all-reduce 需要 $2\times\tfrac34\times67.1\ \text{MB}/450\ \text{GB/s}\approx0.224$ ms。四个流水线阶段各有 20 层，所以一个 GPU 要参与 $4\times20\times256$ 次这样的 all-reduce：4.58 s。气泡是忙碌时间（计算加上 all-reduce）的 $3/256$：0.60 s。DP 组跨两台服务器，每台两个进程。对 8.75 GB 的梯度做分层通信，每个进程在机内两个阶段共发送 8.75 GB，跨机再发送 4.375 GB，合计需要 0.107 s。只有 reduce-scatter 那一半能被隐藏，它的 80%，即 0.043 s，能放进 0.121 s 的窗口，剩下 0.06 s。这一步需要 51.6 s，MFU 为 53.9%。
- TP 8 时，每次 all-reduce 需要 0.261 ms，一个 GPU 要参与 $4\times40\times256$ 次：10.69 s。气泡为 0.22 s。此时 DP 组跨四台服务器，每台一个进程。梯度通信需要 0.26 s，reduce-scatter 那一半的 80%，即 0.105 s，能放进窗口，剩下 0.16 s。这一步需要 57.5 s，MFU 为 48.4%。

选择 DP 4 × TP 4 × PP 4。TP 4 的 all-reduce 总耗时不到 TP 8 的一半，而且有 256 个微批量时，四个阶段的气泡很小。它与 DP 16 × TP 4 假如放得下时所需的 51.4 s 相差不到 1%。不过余量很小：如果梯度用 fp32 保存，DP 4 × TP 4 × PP 4 将需要 78.0 GB，只有 DP 4 × TP 8 × PP 2 放得下，需要 69.4 GB。最后这项比较只改了存储精度。如果归约也改用 fp32，还要重新计算通信开销。
```check
act4 = 8*8192 + Rational(4*8192 + 4*1024 + 6*28672, 4)
act8 = 8*8192 + Rational(4*8192 + 4*1024 + 6*28672, 8)
same(act4, 117760)
same(act8, 91648)
same(8192//128, 64)
same(1024//128, 8)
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
same(grads/10**9, Rational(875, 100))
same(grads/(2*10**9), Rational(4375, 1000))
window = Rational(2, 3)*comp/256
rounds(window, "0.121")
ar4 = 2*Rational(1, 2)*grads/(450*10**9) + 2*Rational(1, 2)*(grads/2)/(50*10**9)
ar8 = 2*Rational(3, 4)*grads/(50*10**9)
rounds(ar4, "0.107")
rounds(Rational(8, 10)*ar4/2, "0.043")
rounds(ar8, "0.26")
rounds(Rational(8, 10)*ar8/2, "0.105")
holds(Rational(8, 10)*ar8/2 < window)
holds(Rational(8, 10)*ar4/2 < window)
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
使用 ZeRO-2 时，13B 模型的 DP 32 也对梯度分片。模型状态占 $(2+14/32)\times13\approx31.7$ GB，加上激活，估计约需 59 GB。为了避免存一整份累积梯度，在每个微批量的反向传播期间把 26 GB 的 bf16 梯度分桶做 reduce-scatter，只累积本地分片。处理完 16 个微批量并更新后，再对权重做一次 all-gather。这里的 reduce-scatter 依次在机内和跨机做归约，耗时为模块 7 中分层 all-reduce 带宽项的一半。假设每次 reduce-scatter 的 80% 都能与该微批量的反向传播重叠，而 all-gather 完全不能隐藏。估算每步时间和 MFU，并与 DP 8 × PP 4 的 9.03 s 和 57.2% 比较。
::: solution
一次 reduce-scatter 需要 $\tfrac78\times26\ \text{GB}/450\ \text{GB/s}+\tfrac34\times3.25\ \text{GB}/50\ \text{GB/s}\approx(50.56+48.75)\ \text{ms}\approx99.3\ \text{ms}$。它所在微批量的反向传播为 $\tfrac23\times8.61/16\approx0.359$ s，足以隐藏其中的 80%，剩下 19.9 ms，16 个微批量合计 0.32 s。All-gather 搬运同样多的字节，需要 99.3 ms。这一步需要 $8.61+0.32+0.10\approx9.03$ s，MFU 为 57.2%：与 DP 8 × PP 4 相差不到 0.1%，这个差距已经小于模型能分辨的程度。

模型没有计入 DP 8 × PP 4 的流水线发送（每个副本每处边界串行传输需 0.11 s）和最后一个阶段的负载不均（约 0.23 s）。实际重叠程度也不确定。若 reduce-scatter 的时间完全暴露，ZeRO-2 每步将需要 10.3 s。这两种方案都应实测。
```check
rounds(2*13 + Rational(14*13, 32) + Rational(164864*4096*40, 10**9), "59")
comp = 6*13*10**9*512*4096/(32*989*10**12*Rational(6, 10))
rounds(2*13 + Rational(14*13, 32), "31.7")
rs = Rational(7, 8)*26*10**9/(450*10**9) + Rational(3, 4)*Rational(26*10**9, 8)/(50*10**9)
rounds(Rational(7, 8)*26*10**9/(450*10**9)*1000, "50.56")
rounds(Rational(3, 4)*Rational(26*10**9, 8)/(50*10**9)*1000, "48.75")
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
rounds(layer_/10**6, "317")
rounds(Rational(head_, layer_), "0.5")
rounds(comp*(4*(10*layer_ + head_)/Rational(13*10**9) - 1), "0.23")
rounds(2*64*Rational(4096*5120*2, 50*10**9), "0.11")
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么本模型计入张量并行 all-reduce 的全部耗时？
- [x] 它位于关键路径上：下一个操作需要每次的结果，所以在基本实现中它不能与计算重叠
- [ ] 它总是使用服务器之间的网络
- [ ] 它每步只发生一次
> 这里的调度会等待每次 TP 的结果。DP 可以在最后一次反向传播期间开始归约就绪的桶。两者的实际代价还取决于链路和调用次数。

? 若 $m\ge p$、TP 和每个微批量的大小固定且不用检查点，为什么增加流水线阶段不改变第一阶段的激活显存峰值估算？
- [ ] 每个阶段都保存整个模型的权重
- [x] 在一前一后调度中，它同时有 $p$ 个微批量在途，每个经过 $L/p$ 层
- [ ] 气泡会保存额外的激活
> $p\times L/p=L$ 层的量：相当于一个微批量经过整个模型。

? 流水线阶段数固定且大于一时，什么能降低气泡占用的时间比例？
- [ ] 每个副本每步处理更少微批量
- [x] 每个副本每步处理更多微批量
- [ ] 更快的网络
> 空闲时间占比为 $(p-1)/(m+p-1)$。增大 $m$ 能降低这个比例，即使空闲的秒数保持不变。

? 同一个模型在同样的 GPU 上的两种布局有相同的计算时间。由什么来决定选哪一种？
- [ ] 它们每步的 FLOPs
- [x] 先看各自能否放进内存，再看各自增加的通信和空闲时间，以及其中有多少被重叠隐藏
- [ ] 服务器的数量
> 先排除超出预算的布局，再比较其余布局在相同基础计算时间之上增加了多少时间。
```
