---
title: 让单个设备跑得快
part: 1
minutes: 90
needs: 本系列模块 1 和 2；了解 [AI 系统，模块 4](../ai-systems/module_04_ZH.html) 到 [6](../ai-systems/module_06_ZH.html) 的内容会有帮助
lead: 测量一个训练步的时间和内存花在哪里，如实统计 MFU 背后的 FLOPs，并动用让单个设备变快的各种手段：从 bf16 和融合 kernel，到梯度累积和激活检查点。
goals:
  - 在明确浮点运算统计口径后计算吞吐量和 MFU。本课采用 $6N_{\rm mm}+12LdT$。同一个已发表的 GPT-2 训练步，按不同口径计算的 MFU 从 42.5% 到 49.0% 不等
  - 使用 bf16 自动混合精度、融合注意力、`torch.compile` 和融合 AdamW，并说明每一项改变了什么、什么仍保持 float32，以及如何检查其他东西没有改变
  - 用梯度累积得到含 $B=b\,m\,W$ 条序列的全局批次。示例中激活检查点使保存的张量从 155.2 MiB 减到 71.1 MiB，计数器统计的浮点运算量比未使用检查点时高 12.5%
---

模块 9 假设模型浮点运算利用率为 40%。峰值吞吐量和任务量固定时，时间和成本与这一比例成反比。一个训练步的时间花在计算、数据搬运和等待上。参数、梯度、优化器状态以及为反向传播保存的张量都占用内存。各种取舍相互影响。例如在合适的硬件上，bf16 可以减少数据搬运并加快矩阵乘法。激活检查点则通过重复计算节省内存。本课的 CPU 实验核对运算次数、保存的张量和数值结果。另附的基准测试程序可用来测量自己设备上的速度和分配峰值。文中引用的 GPU 实测数据来自已发表的实验。

## 时间花在哪里 {#measure}

**吞吐量**（throughput）是每秒训练的词元（token）数。一步包含 $m$ 个微批量（micro-batch），每个微批量有 $b$ 个长为 $T$ 个词元的序列，这一步在每个设备上训练 $b\,m\,T$ 个词元。测量吞吐量时，要以完整的优化器步为单位，把数据、前向和反向传播、优化器以及所有通信都放在计时范围之内；先跑几个预热步；每次读取时钟之前与 GPU 同步；并取许多步的中位数（[AI 系统，模块 6](../ai-systems/module_06_ZH.html#timers)）。**模型浮点运算利用率**（model FLOPs utilisation，MFU）把吞吐量换算成设备峰值速率的一个比例：
$$
\mathrm{MFU}=\frac{R\times f}{F_{\rm peak}}.
$$
这里 $R$ 是单个设备每秒训练的词元数，$f$ 是每个词元对应的模型浮点运算量，$F_{\rm peak}$ 是该设备每秒浮点运算次数的峰值。分母应与设备和精度匹配。本课对[时钟频率为 1,830 MHz 的 H100 SXM](https://arxiv.org/pdf/2407.08608#page=21) 采用 989 TFLOP/s 的稠密 bf16 峰值。更高的稀疏峰值要求矩阵具有特定的稀疏结构，本例不具备这一条件。

按照 [PaLM 附录 B](https://arxiv.org/pdf/2204.02311#page=66) 的思路，令 $N_{\rm mm}$ 为参与矩阵乘法的权重数。每个词元在每个权重上约需 6 次浮点运算，其中前向 2 次，反向 4 次。绑定的输出矩阵计一次，输入查表不增加矩阵乘积。设有 $L$ 层，宽度为 $d$，上下文长度为 $T$。在每层的前向传播中，分数 $qk^\top$ 和对值的加权求和各需每词元 $2Td$ 次浮点运算。算上反向传播，计算量为前向的三倍，得到
$$
f=6N_{\rm mm}+12LdT.
$$
这就是 `core.py` 中 `GPT.flops_per_token()` 的计算方法。它统计完整的 $T\times T$ 矩阵，略去重计算。因果掩码仅用到 $T(T+1)/2$ 个元素，长上下文时约为一半。简化公式 $6N$ 略去计算注意力分数和加权求和的两组乘积。[FlashAttention-2](https://arxiv.org/pdf/2307.08691#page=12) 在报告训练吞吐量时使用 $6N+12LdT$，[llm.c 的估算](https://github.com/karpathy/llm.c/blob/master/train_gpt2.cu)用 $6N+6LdT$。报告结果时，应说明 $N$ 包括哪些参数以及注意力的统计口径。

**硬件浮点运算利用率**（hardware FLOPs utilisation，HFU）计入重新计算激活值等额外工作，MFU 的分子则不计这些工作。[PaLM 540B](https://arxiv.org/pdf/2204.02311#page=66) 报告的 MFU 为 46.2%，HFU 为 57.8%。PyTorch 的 `torch.utils.flop_counter.FlopCounterMode` 根据已注册的算子公式和张量形状估算 FLOPs，无法直接测量硬件执行的指令。在这个模型中，它统计矩阵乘积和注意力，略去许多逐元素运算。默认模型每词元得到 12,025,856 FLOPs，比公式的 11,894,784 高 1.1%，因为融合注意力的计数公式包括反向传播时重算分数的开销。显式注意力的计数则与模型公式一致。用 PyTorch 的 **meta 设备**（meta device）只跟踪 124M 模型的形状，也得到与公式相同的每词元 854,654,976 FLOPs。

::: example 统计注意力
对默认模型（$L=4$，$d=128$，$T=128$），注意力的矩阵乘积在前向传播中每词元花费 $4LdT=262{,}144$ FLOPs，算上反向传播为 $12LdT=786{,}432$，在权重的 11,108,352 之上再加 7.1%。融合 kernel 的反向传播重新计算 $qk^\top$，又是 $2LdT=131{,}072$，而 $11{,}894{,}784+131{,}072=12{,}025{,}856$，正是计数器的数字。FlashAttention-2 自己的 kernel 基准测试，对每个序列、每一层，在前向传播中计 $4T^2d$ FLOPs，反向传播计 2.5 倍，原因相同：前向是两个矩阵乘积，反向连同重计算共五个（Dao，2023）。前向加反向，每词元就是 $14LdT$，即计数器的 $12LdT+2LdT$；在因果掩码下，这些基准测试把它减半，为 $7LdT$。对 $T=1{,}024$ 的 124M 模型，注意力项占其每词元 854,654,976 FLOPs 中的 113,246,208，在权重项之上再加 15.3%；把它减半，会使 $f$ 以及用它算出的每个 MFU 降低 6.6%。
```check
same(4*4*128*128, 262144)
same(12*4*128*128, 786432)
same(11894784 - 786432, 11108352)
rounds(Rational(786432, 11108352)*100, "7.1")
same(2*4*128*128, 131072)
same(11894784 + 131072, 12025856)
rounds(Rational(12025856, 11894784)*100 - 100, "1.1")
same(Rational(4*128**2*128*4, 128), 262144)
same((2 + Rational(5, 2)*2)*2*4*128*128, 14*4*128*128)
same(14*4*128*128, 786432 + 131072)
same(Rational(14, 2), 7)
same(12*12*768*1024, 113246208)
rounds(Rational(113246208, 854654976 - 113246208)*100, "15.3")
rounds(Rational(113246208, 2*854654976)*100, "6.6")
```
:::

::: example 一个训练步，四种利用率
[Karpathy 的 llm.c 报告](https://github.com/karpathy/llm.c/discussions/481)给出在一块 A100 40GB PCIe 上训练 GPT-2 small 的日志。第 80 步用 2,950.68 ms 处理了 524,288 个词元，MFU 为 49.0%。批次大小除以该步耗时得到每秒 177,684 个词元，日志显示的每秒 177,968 个词元则是平滑后的速率。下表四种估算统一使用单步速率和 312 TFLOP/s 的峰值。

| 统计方法 | 每词元 FLOPs | MFU |
|---|---|---|
| $6N$ | 746,855,424 | 42.5% |
| $6N+6LdT$，llm.c 自 2024 年 6 月起 | 803,478,528 | 45.8% |
| $6N_{\rm mm}+12LdT$，本系列 | 854,654,976 | 48.7% |
| $6N+12LdT$，llm.c 2024 年 5 月 | 860,101,632 | 49.0% |

llm.c 的 $N=124{,}475{,}904$ 统计了每个参数：嵌入的 50,304 行、可学习的位置嵌入、偏置和增益。按本系列的统计方法，GPT-2 small 与本系列的 124M 模型结果相同，因为 GPT-2 的 MLP 每层有 $8d^2$ 个权重，而 SwiGLU 的三个 $768\times2{,}048$ 矩阵恰好也有这么多。据 llm.c 的脚本，报告中的主要运行在八块 A100 80GB SXM GPU 上每步约 300 ms：每块 GPU 每秒 218,453 个词元，按本系列的统计方法为 59.8%，即报告所说的“高达约 60% 的模型浮点运算利用率”。
```check
tps_ = Rational(524288*100000, 295068)
rounds(tps_, "177684")
layer_ = 2*768 + 768*2304 + 2304 + 768*768 + 768 + 2*768 + 768*3072 + 3072 + 3072*768 + 768
N_llmc_ = 50304*768 + 1024*768 + 12*layer_ + 2*768
same(N_llmc_, 124475904)
same(6*N_llmc_, 746855424)
same(6*N_llmc_ + 6*12*768*1024, 803478528)
same(6*N_llmc_ + 12*12*768*1024, 860101632)
same(6*(12*12*768**2 + 50304*768) + 12*12*768*1024, 854654976)
same(8*768**2, 3*768*2048)
rounds(tps_*746855424/(312*10**12)*100, "42.5")
rounds(tps_*803478528/(312*10**12)*100, "45.8")
rounds(tps_*854654976/(312*10**12)*100, "48.7")
rounds(tps_*860101632/(312*10**12)*100, "49.0")
rounds(Rational(524288, 8)/Rational(3, 10), "218453")
rounds(Rational(524288, 8)/Rational(3, 10)*854654976/(312*10**12)*100, "59.8")
```
:::

**性能剖析**（profile）有助于定位瓶颈。`torch.profiler` 记录 CPU 活动，加上 `ProfilerActivity.CUDA` 后还可记录 GPU 内核，并可将时间线导出到 Perfetto。在默认模型的一次 CPU 测量中，矩阵乘积约占 55%，在 8,192 个词元上计算 log-softmax 及其反向传播约占 16%，注意力约占 6%。在 GPU 上要留意内核之间的空隙和主机延迟（[AI 系统，模块 6](../ai-systems/module_06_ZH.html#mfu)）。`train_step` 中的 `ce.item()` 每个微批量读取一个标量，`clip_gradients` 中的 `float()` 又为每个梯度读取一个标量。模型有 110 个参数张量，因此除读取损失外每步还有 110 个可能的同步点。实际等待多久取决于队列中的工作。基准测试程序把损失留在设备上，用 `clip_grad_norm_` 在设备上计算范数。

## 精度与融合 kernel {#kernels}

**自动混合精度**（autocast）为符合条件的运算选择计算类型。在 `torch.autocast` 中选用 bf16 后，按 [PyTorch 2.16 的列表](https://docs.pytorch.org/docs/2.16/amp.html)，CPU 上的矩阵乘积（`mm`、`bmm`、`addmm`、`matmul`、`linear`）、卷积和 `scaled_dot_product_attention` 使用 bf16，`cross_entropy` 使用 float32。在 CUDA 上，符合条件的矩阵乘积和卷积也用较低精度。float32 列表包括 `softmax`、`log_softmax`、`layer_norm`、`sum`、`exp` 和 `pow` 等。其他运算可能提升输入类型。以下现象针对本课模型和实验设置。

- 权重保留为 float32。自动混合精度可以在该区域内缓存符合条件的权重的 bf16 副本。
- 残差流保持 float32，因为嵌入查找不在任何一个列表上，而把块的 bf16 输出加到 float32 的残差流上，会把和提升为 float32，所以归一化也以 float32 运行；
- 查询、键、值和注意力输出、SwiGLU 的激活值以及 logits 是 bf16；RoPE 的 float32 表把旋转后的查询和键提升为 float32，注意力再把它们转换回来；
- 损失是 float32：`lm_loss` 把 logits 转换为 float32，何况交叉熵本来就在 float32 列表上；
- 参数梯度和 AdamW 的矩保持 float32。权重、梯度和两个矩都采用 float32，每个参数共占 16 字节，另需计算临时副本。[基础模型与预训练，模块 12](../llm/module_12_ZH.html#memory) 使用不同的存储布局，总数相同。

bf16 与 float32 的指数位数相同，通常无须缩放损失。`train_step` 只在模型前向传播时开启自动混合精度，损失用 float32 计算，反向传播在该区域外进行。本次测试中，初始损失在小数点后第四位出现差异，梯度差的范数为 float32 梯度范数的 0.6%，20 步后留出损失相差约 0.001 奈特。速度取决于 GPU 张量核心（[AI 系统，模块 4](../ai-systems/module_04_ZH.html#execution)）或 CPU 的 AMX 单元等硬件。一次 CPU 测试中，默认宽度的吞吐量为原来的 1.0 至 1.2 倍，宽度为 384 时为 2.2 倍。换用其他 CPU，类型转换开销可能超过收益。

[PyTorch](https://docs.pytorch.org/docs/2.16/generated/torch.nn.functional.scaled_dot_product_attention.html) 按设备、数据类型和张量形状为 `F.scaled_dot_product_attention` 选择后端。采用因果掩码 $M$ 且关闭 dropout 时，结果为 $\mathrm{softmax}(qk^\top/\sqrt{d_h}+M)\,v$。可用 `torch.nn.attention.sdpa_kernel(SDPBackend.MATH)` 选择数学后端。FlashAttention 分块处理，反向传播时重算分数，因此无须存下完整的 $T\times T$ 概率矩阵（[AI 系统，模块 5](../ai-systems/module_05_ZH.html#flash)）。分组查询实验用两个键值头服务四个查询头（`enable_gqa=True`）。float64 和 float32 下与显式公式的误差分别小于 $10^{-12}$ 和 $10^{-5}$。仅凭调用方式无法确定实际内核。显式注意力每层每词元保留 $h\times T$ 个概率。对 $T=1{,}024$ 的 124M 模型，float32 下占 49,152 字节。[FlashAttention-2](https://arxiv.org/pdf/2307.08691#page=12) 报告，在上下文长度为 8,192 时训练 27 亿参数的解码器，每块 A100 达到 225 TFLOP/s（按 $6N+12LdT$ 计为 72% MFU），第一版达到 175，两者都不用时为 80。[FlashAttention-3](https://arxiv.org/pdf/2407.08608#page=9) 报告的 H100 FP16 最高成绩为 740 TFLOP/s，即峰值的 75%。这里仅测量注意力前向内核。

::: example GPT-2 small 的三种实现
[Dao 等（2022）](https://arxiv.org/pdf/2205.14135#page=26)在八块 A100 GPU 上以 1,024 个词元的上下文训练 GPT-2 small，用混合精度训练 400,000 步，每步 512 个序列，同一个模型用了三种实现。Hugging Face 的实现用了 9.5 天，Megatron-LM 的用了 4.7 天，他们自己用 FlashAttention 的实现用了 2.7 天，都达到相同的困惑度。2.7 天训练 2,097 亿个词元，相当于每块 GPU 每秒约 112,000 个词元。按本系列的每词元 854,654,976 FLOPs（误差在 0.03% 以内：Hugging Face 的词表有 50,257 行）和 312 TFLOP/s 计算，这约为 31% 的 MFU，Megatron-LM 约为 18%，Hugging Face 为 9%。两年后，llm.c 以约 60% 的 MFU 运行同一个模型。天数四舍五入到十分之一，所以这些利用率的精度约为其数值的 2%。
```check
toks_ = 400000*512*1024
rounds(Float(toks_)/10**9, "209.7")
same(Rational(27, 10)*86400, 27*8640)
rfa_ = Rational(toks_, 27*8640*8)
rounds(rfa_/1000, "112")
rounds(rfa_*854654976/(312*10**12)*100, "31")
rounds(Rational(toks_, 47*8640*8)*854654976/(312*10**12)*100, "18")
rounds(Rational(toks_, 95*8640*8)*854654976/(312*10**12)*100, "9")
rounds(Rational(6*(50304 - 50257)*768, 854654976)*100, "0.03")
rounds(Rational(5, 100)/Rational(27, 10)*100, "2")
```
:::

选择默认后端时，[`torch.compile(model)`](https://docs.pytorch.org/docs/2.16/generated/torch.compile.html) 从运行 `forward` 时捕获 PyTorch 运算开始。发生**图中断**（graph break）时，TorchDynamo 可能把控制权交还 Python。AOTAutograd 追踪并划分前向和反向计算图，决定保存或重算哪些中间结果。TorchInductor 随后可以把逐元素运算融合为内核，常在 GPU 上用 Triton，在 CPU 上用 C++。这样可以减少中间数据的搬运（[AI 系统，模块 5](../ai-systems/module_05_ZH.html#fusion)）。大型矩阵乘法仍可能调用厂商的库。`mode="max-autotune"` 会在支持的设备上测试更多候选实现。条件允许时，`mode="reduce-overhead"` 可以用 CUDA 图降低启动开销。

```python norun
model = torch.compile(GPT(cfg))   # returns at once: nothing is compiled yet
loss = lm_loss(model(x), y)[0]    # the first call captures the graph, then generates and compiles kernels
loss.backward()                   # the backward graph, traced ahead by AOTAutograd, compiles now
# TORCH_LOGS="graph_breaks,recompiles" python train.py   says where and why Dynamo fell back or recompiled
```

第一次调用要为编译付出代价。在本机的 CPU 上，编译默认模型的训练步，冷缓存时用了 26 到 39 s，热缓存时用了 1.6 s，之后的步快了 7% 到 10%。40 步之后，编译后模型的损失与 eager 模式的损失在打印出的每一位上都一致，但权重在最后几个比特上有差异，因为编译改变了运算的顺序。所以本页检验的运行不做编译。要拿编译后的模型与 eager 模式对照，并设定容差，就像动手计算检验它确实运行的那些手段一样。

[PyTorch 的 AdamW](https://docs.pytorch.org/docs/2.16/generated/torch.optim.AdamW.html) 有多种实现。下面估算访存量时，假设循环实现对每个做权重衰减的参数张量遍历八次，分别用于权重衰减、更新一阶矩、分两次更新二阶矩、开平方、除法、加上 $\epsilon$ 和更新参数。`foreach=True` 把不同张量上的同类运算分组，减少内核启动次数。`fused=True` 还会融合连续的运算。若未指定这两个选项，PyTorch 通常对支持的 CUDA 张量尝试 `foreach`。应在目标设备上实测。本实验用同一组固定梯度更新三次，检查融合 AdamW 与默认实现的误差是否在 $10^{-6}$ 以内。

::: example 融合 AdamW 能省下什么
这里只从带宽估算，假设所有读写都访问显存且达到峰值带宽。在 float32 下，for 循环实现的八个 kernel 每个参数读写 $8+12+8+12+8+8+8+16=80$ 字节，每个 kernel 都让自己的张量在内存中流过一遍；不做权重衰减时为 72 字节。一遍融合的更新读取权重、梯度和两个矩估计，写回其中三个：28 字节。124M 模型有 84,934,656 个做权重衰减的权重和 38,652,672 个不做衰减的权重（绑定的嵌入和增益），所以未融合的更新搬运 9.58 GB，融合的更新搬运 3.46 GB：按 H100 3.35 TB/s 的显存带宽（Shah 等，2024），分别需要 2.86 ms 和 1.03 ms。在八块 GPU 上、按计划的 40% MFU，模块 9 中 524,288 个词元的一步需要 0.142 s，所以更新在未融合时占一步的 2.0%，融合后占 0.7%。在一块 GPU 上用 $m=8$ 个微批量累积同样的 batch，一步需要 1.133 s，更新只占其中的 0.25% 或 0.09%。以上比例仅供估算，缓存、实际带宽和内核启动开销都会影响实测耗时。
```check
same(8 + 12 + 8 + 12 + 8 + 8 + 8 + 16, 80)
same(80 - 8, 72)
same(4*4 + 3*4, 28)
dec_, und_ = 12*7077888, 50304*768 + 25*768
same(dec_, 84934656)
same(und_, 38652672)
same(dec_ + und_, 123587328)
loop_, one_ = 80*dec_ + 72*und_, 28*(dec_ + und_)
rounds(Float(loop_)/10**9, "9.58")
rounds(Float(one_)/10**9, "3.46")
bw_ = Rational(335, 100)*10**12
rounds(loop_/bw_*1000, "2.86")
rounds(one_/bw_*1000, "1.03")
st8_ = Rational(524288*854654976, 8)/(Rational(4, 10)*989*10**12)
rounds(st8_, "0.142")
rounds(loop_/bw_/st8_*100, "2.0")
rounds(one_/bw_/st8_*100, "0.7")
rounds(8*st8_, "1.133")
rounds(loop_/bw_/(8*st8_)*100, "0.25")
rounds(one_/bw_/(8*st8_)*100, "0.09")
```
:::

## 内存：梯度累积与激活检查点 {#memory}

本模型的 float32 权重、梯度和 AdamW 的两个矩每个参数共占 16 字节。自动求导还为反向传播保留**保存的张量**（saved tensors）。`saved_bytes` 用 `torch.autograd.graph.saved_tensors_hooks` 累加前向传播时保存的张量大小。它排除参数指针，数据指针、元素数和数据类型三者都相同的张量只计一次。得到的是保存张量的逻辑字节数。重叠视图可能共享存储，临时缓冲区、分配器开销和其他仍存活的张量也会影响内存峰值。

::: example 一个块保留什么
统计一个块保存的东西，在 float32 下每个词元共有 $9d+2d_{kv}+4d_{\rm ff}+h+2$ 个数：块的输入；第一个归一化的归一化值（乘增益之前的值，为计算增益的梯度而保留）和它的输出，后者由三个投影保留；注意力 kernel 保留的查询、键、值和输出，以及它的 $h$ 个对数归一化项；改变形状后再次出现的输出，作为 wo 的输入；第二个归一化的输入、归一化值和输出；四个 SwiGLU 张量，即两个投影、SiLU 的输出和门控乘积；以及两个归一化各自的 RMS 倒数。对 124M 模型的块（$d=d_{kv}=768$，$d_{\rm ff}=2{,}048$，$h=12$），这就是 $36d+8d_{kv}+16d_{\rm ff}+4h+8=66{,}616$ 字节，与动手计算的数字相同。在自动混合精度下，两个归一化的输入和归一化值保持 float32，共 $16d$ 字节，另有 $h+2$ 个统计量保持 float32，其余保存的激活值为 bf16，其中注意力的输入被转换三次（wq、wk 和 wv 各一次，每份副本都保留），MLP 的输入被转换两次：$32d+4d_{kv}+8d_{\rm ff}+4h+8=44{,}088$ 字节。本系列做计划时所用的估计 $12d+4d_{kv}+6d_{\rm ff}=24{,}576$ 字节（[AI 系列模块 8](../ai/module_08_ZH.html#s8)），假设使用一种简化的融合实现，把每个张量以 bf16 只算一次；eager 模式下的自动混合精度保留的是它的 1.79 倍。换用显式注意力时，kernel 的输出和对数归一化项让位于每个词元 $h\times T$ 个概率，在 float32 下为 $4hT=49{,}152$ 字节，块每个词元保留 112,648 字节，这个数随 $T$ 增长。
```check
d_, kv_, ff_, h_, T_ = 768, 768, 2048, 12, 1024
same(4*(9*d_ + 2*kv_ + 4*ff_ + h_ + 2), 36*d_ + 8*kv_ + 16*ff_ + 4*h_ + 8)
same(36*d_ + 8*kv_ + 16*ff_ + 4*h_ + 8, 66616)
same(16*d_ + 2*(3*d_ + d_ + 2*kv_ + d_ + d_ + 2*d_) + 2*4*ff_ + 4*h_ + 8, 32*d_ + 4*kv_ + 8*ff_ + 4*h_ + 8)
same(32*d_ + 4*kv_ + 8*ff_ + 4*h_ + 8, 44088)
same(12*d_ + 4*kv_ + 6*ff_, 24576)
rounds(Rational(44088, 24576), "1.79")
same(4*h_*T_, 49152)
same(66616 - 4*d_ - 4*h_ + 4*h_*T_, 112648)
same(36*128 + 8*128 + 16*352 + 4*4 + 8, 11288)
same(32*128 + 4*128 + 8*352 + 4*4 + 8, 7448)
```
:::

所以要根据测量来规划内存：在 CPU 上用 `saved_bytes`，在 GPU 上则在最初几步之后用 `torch.cuda.max_memory_allocated()`，正如模块 9 的风险登记表所说。`torch.compile` 又会改变这个数，因为它的划分器会重新决定保留什么。

学习率和学习率调度是针对每个优化器步 $B$ 个序列的**全局 batch** 调好的（[基础模型与预训练，模块 11](../llm/module_11_ZH.html#batch)）；内存限制的是**微批量**，即一个设备一次送过前向和反向传播的 $b$ 个序列。**梯度累积**在每个优化器步之前运行 $m$ 个微批量，并把它们的梯度加起来，所以在 $W$ 个数据并行的设备上，一步处理
$$
B=b\,m\,W
$$
条序列。`train_step` 将每个微批量的平均损失除以 $m$。分四次、每次两条序列所得的梯度与一次处理八条序列相符，差异来自舍入。对每个参数张量，最大绝对误差除以参考梯度的最大绝对值，在 float64 下低于 $10^{-12}$，在 float32 下低于 $10^{-5}$。对均值再取平均，要求各进程的 $b\,m$ 条序列分成微批量后，每个微批量的计分词元数相同。练习 3.2 处理计数不等的情形。在 DDP 中，`no_sync()` 将同步推迟到最后一次反向传播。累积保持了主要矩阵运算量，但需要额外的梯度相加，小批量也可能降低吞吐量。当 $B=512$、$b=64$ 时，八块 GPU 取 $m=1$，一块 GPU 取 $m=8$。若单卡吞吐量相同，单卡运行的耗时为八卡运行的八倍。

**激活检查点**保存部分张量，在反向传播时重算其他张量。`GPTConfig(recompute=True)` 用 [`torch.utils.checkpoint.checkpoint(..., use_reentrant=False)`](https://docs.pytorch.org/docs/2.16/checkpoint.html) 包装每个块。`Recompute` 也可这样包装子模块。启用提前停止时，一旦所需的张量全部可用就可以停止重算。本例跳过了最后与 w2 的乘积。本次运行中，对所有块做检查点使保存张量从 155.2 MiB 降为 71.1 MiB，损失和梯度完全相同。计数器给出每词元 13,533,184 FLOPs，比模型公式的 11,894,784 高 13.8%，比不做检查点时计数器给出的 12,025,856 高 12.5%。若只对 MLP 做检查点，则保留 111.2 MiB，计数比模型公式高 7.2%。若实测的每秒计数保持不变，对块做检查点会使耗时增加 12.5%，因此 MFU 相对下降约九分之一。实际速度还受访存量影响。

::: example 155.2 MiB 的明细
默认模型的一个 batch 含 2,048 个词元。在 float32 下，每个词元保留四个块各 11,288 字节、最终归一化的输入、RMS 倒数和归一化值（1,028 字节）、输出层的输入（512）、损失在 8,192 个词元上的 float32 对数概率（32,768）以及两个词元 id（16）：共 79,476 字节。加上 RoPE 表（16,384 字节）和一个 4 字节的标量，这个 batch 保留 162,783,236 字节，即 155.2 MiB，其中对数概率占 64 MiB，即 41%。在自动混合精度下，一个块每词元保留 7,448 字节，输出层的输入为 256，全部 1,851,392 个权重的 bf16 副本再加 3,702,784 字节：共 128.3 MiB，只少了 17%。对每个块都做检查点时，一个词元保留四个块的 float32 输入（2,048 字节）、最终归一化的张量、输出层的输入、对数概率和 id：共 71.1 MiB，其中 90% 是对数概率。在自动混合精度下，做了检查点的块在重计算时会再次转换权重，但绑定矩阵的 bf16 副本（2 MiB）要为输出层的反向传播保留，而该层的输入减半：共 72.6 MiB，比 float32 下略多。
```check
per32_ = 4*11288 + (2*128 + 1)*4 + 128*4 + 4*8192 + 16
same(per32_, 79476)
same(2*128*16*4, 16384)
tot32_ = 2048*per32_ + 16384 + 4
same(tot32_, 162783236)
rounds(Rational(tot32_, 2**20), "155.2")
same(2048*8192*4, 64*2**20)
rounds(Rational(64*2**20, tot32_)*100, "41")
w_ = 4*(4*128**2 + 3*128*352) + 8192*128
same(w_, 1851392)
same(2*w_, 3702784)
tot16_ = 2048*(4*7448 + 1028 + 256 + 32768 + 16) + 2*w_ + 16388
rounds(Rational(tot16_, 2**20), "128.3")
rounds((1 - Rational(tot16_, tot32_))*100, "17")
same(4*128*4, 2048)
totck_ = 2048*(2048 + 1028 + 512 + 32768 + 16) + 16388
rounds(Rational(totck_, 2**20), "71.1")
rounds(Rational(64*2**20, totck_)*100, "90")
rounds(Rational(totck_ - 2048*256 + 2*8192*128, 2**20), "72.6")
```
:::

::: example 激活检查点的代价
重计算默认模型的一个块，要重复它与 wq、wk、wv、wo、w1 和 w3 的乘积（但不含 w2），每词元 $2(4d^2+2d\,d_{\rm ff})=311{,}296$ FLOPs，以及注意力的前向传播，$4dT=65{,}536$。四个块在不做检查点时统计到的 12,025,856 之上，每词元增加 1,507,328 FLOPs：共 13,533,184，正是计数器的数字。只对 MLP 做检查点，重复 w1 和 w3，即 $4d\,d_{\rm ff}L=720{,}896$ FLOPs，共 12,746,752。不重计算的输出层每词元花费 $6Vd=6{,}291{,}456$ FLOPs，超过模型 11,894,784 的一半。对 $T=1{,}024$ 的 124M 模型，对块做检查点每词元增加 169,869,312 FLOPs，占其 $f$ 的 19.9%：它的输出层占比更小，注意力占比更大。
```check
same(2*(4*128**2 + 2*128*352), 311296)
same(4*128*128, 65536)
same(4*(311296 + 65536), 1507328)
same(12025856 + 1507328, 13533184)
rounds(Rational(13533184, 11894784)*100 - 100, "13.8")
same(4*128*352*4, 720896)
same(12025856 + 720896, 12746752)
rounds(Rational(12746752, 11894784)*100 - 100, "7.2")
rounds(Rational(13533184, 12025856)*100 - 100, "12.5")
rounds(1 - Rational(12025856, 13533184), "0.111")
same(6*8192*128, 6291456)
holds(6291456 > Rational(11894784, 2))
ck124_ = 12*(2*(4*768**2 + 2*768*2048) + 4*768*1024)
same(ck124_, 169869312)
rounds(Rational(ck124_, 854654976)*100, "19.9")
```
:::

[Korthikanti 等（2022）](https://arxiv.org/pdf/2205.05198)结合了选择性重计算与序列并行。其 5,300 亿参数模型使用 2,240 块 A100 时达到 54.2% MFU，完全重计算时为 42.1%。PyTorch 的 `create_selective_checkpoint_contexts` 可以逐个算子指定策略。更粗粒度的方法是分段做检查点。对 $L$ 个大小相近的串联层，[Chen 等（2016）](https://arxiv.org/abs/1604.06174)讨论了每段约 $\sqrt L$ 层的做法，以约一次额外前向传播的运算量，把保存的激活值所占空间降至与 $\sqrt L$ 成正比。即使对所有块都做检查点，默认模型的 71.1 MiB 中仍有 64 MiB 来自对数概率。可考虑使用避免完整保留这些中间结果的融合损失或分块损失（[AI 系列模块 8](../ai/module_08_ZH.html#s8)）。

::: compute 单个设备上的六项测量
第一个代码块是模块 2 结束时本项目的数据代码，与 `core.py` 中的相同，另外为本课的测量多了两条导入语句。第二个是 `core.py` 中本项目的模型和训练代码，带有本课讨论的三个选项，即 `GPTConfig` 中的 `recompute` 以及 `TrainConfig` 中的 `bf16` 和 `accum`，外加两处新增：`TrainConfig` 中的 `fused`，由 `make_optimizer` 传给 AdamW；以及一个可对任意子模块做激活检查点的 `Recompute` 包装器。第三个代码块做测量。其中 `loss_of` 是 `train_step` 的前向传播，`counted_flops` 用 `FlopCounterMode` 计数，`saved_bytes` 用 `saved_tensors_hooks` 计数。它打印：(1) 按公式以及在每个手段下统计的每词元 FLOPs；(2) 为反向传播保留的字节数，包括默认模型的，以及 124M 模型一个块每词元的；(3) 融合注意力与公式的对照；(4) 累积、激活检查点、bf16 和融合 AdamW 是否改变梯度或权重；(5) 自动混合精度下的类型；(6) 在语料上以 float32 和 bf16 各训练 20 步。它不打印任何计时，运行约需 25 秒。
```python
import atexit
import contextlib
import gzip
import json
import math
import os
import shutil
import tempfile
import time
import zlib
from dataclasses import dataclass

import numpy as np
import torch
import torch.distributed as dist
import torch.nn as nn
import torch.nn.functional as F
import torch.utils.checkpoint
from torch.nn.attention import SDPBackend, sdpa_kernel
from torch.utils.flop_counter import FlopCounterMode

torch.set_num_threads(1)   # reduce thread-count variation; results can still depend on hardware and libraries

# ---------------------------------------------------------------------------------------------- data

EOT = "<|endoftext|>"   # the end-of-text token, appended to every document


def read_documents(path="fineweb-edu-sample.jsonl.gz"):
    """The documents of a JSON-lines file, each a dict with id, url, score and text."""
    with gzip.open(path, "rt", encoding="utf-8") as f:
        return [json.loads(line) for line in f]


def split_documents(docs, val_share=0.05):
    """Split by whole documents, by a hash of each id: stable whatever the order or size of the corpus."""
    is_val = [zlib.crc32(d["id"].encode()) / 2**32 < val_share for d in docs]
    return [d for d, v in zip(docs, is_val) if not v], [d for d, v in zip(docs, is_val) if v]


def train_tokenizer(texts, vocab_size=8192):
    """A byte-level BPE tokenizer (GPT-2's pre-tokenizer and byte alphabet) with an end-of-text token.
    Uses tokenizers 0.23.3. Versions 1.0.0 and 1.0.1 lack the Python trainer API."""
    from tokenizers import Tokenizer, decoders, models, pre_tokenizers, trainers
    tok = Tokenizer(models.BPE())
    tok.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
    tok.decoder = decoders.ByteLevel()
    trainer = trainers.BpeTrainer(vocab_size=vocab_size, special_tokens=[EOT], show_progress=False,
                                  initial_alphabet=pre_tokenizers.ByteLevel.alphabet())
    tok.train_from_iterator(texts, trainer)
    return tok


def token_bytes(tok):
    """How many bytes of text each token stands for (0 for end-of-text), to turn nats into bits per byte.
    The byte-level alphabet spells every byte with one character, so a token's length is its bytes."""
    n = np.zeros(tok.get_vocab_size(), dtype=np.int64)
    for token, i in tok.get_vocab().items():
        n[i] = len(token)
    n[tok.token_to_id(EOT)] = 0
    return n


def encode_to_file(tok, texts, path):
    """Encode documents, each followed by end-of-text, into a uint16 file; return it memory-mapped.
    "<|endoftext|>" inside a document is encoded as text, so only the appended id marks a document's end."""
    assert tok.get_vocab_size() <= 2**16, "uint16 holds token ids below 65,536"
    eot = tok.token_to_id(EOT)
    tok.encode_special_tokens = True    # despite its name: special tokens' text is encoded as ordinary text
    pieces = [np.array(e.ids + [eot], dtype=np.uint16) for e in tok.encode_batch(texts)]
    tok.encode_special_tokens = False
    out = np.memmap(path, dtype=np.uint16, mode="w+", shape=(sum(len(p) for p in pieces),))
    start = 0
    for p in pieces:
        out[start:start + len(p)] = p
        start += len(p)
    out.flush()
    return np.memmap(path, dtype=np.uint16, mode="r")


@dataclass
class Data:
    tokenizer: object
    train: np.ndarray        # uint16 token ids, memory-mapped
    val: np.ndarray
    token_bytes: np.ndarray  # bytes per token id
    val_bytes: int           # UTF-8 bytes of the validation documents


def prepare_data(path="fineweb-edu-sample.jsonl.gz", vocab_size=8192, val_share=0.05, out_dir=None):
    """Split the corpus by document, train the tokenizer on the training split, write both splits. The files
    go to a fresh temporary folder, removed at exit, unless out_dir is given: runs side by side never share."""
    train_docs, val_docs = split_documents(read_documents(path), val_share)
    tok = train_tokenizer([d["text"] for d in train_docs], vocab_size)
    if out_dir is None:
        out_dir = tempfile.mkdtemp(prefix="pretrain-")
        atexit.register(shutil.rmtree, out_dir, ignore_errors=True)
    train = encode_to_file(tok, [d["text"] for d in train_docs], os.path.join(out_dir, "train.bin"))
    val = encode_to_file(tok, [d["text"] for d in val_docs], os.path.join(out_dir, "val.bin"))
    val_bytes = sum(len(d["text"].encode("utf-8")) for d in val_docs)
    return Data(tok, train, val, token_bytes(tok), val_bytes)


class Loader:
    """Random windows of context + 1 tokens (they may cross document boundaries), drawn by the loader's own
    generator. Every rank draws the starts of the whole global batch and keeps its own slice, so ranks need
    no coordination and together see exactly the batch one process would. The generator's state is the
    loader's position: restored, a resumed run sees exactly the batches it would have."""

    def __init__(self, tokens, batch_size, context, seed=0, rank=0, world_size=1):
        assert batch_size % world_size == 0, "the global batch must split evenly over the ranks"
        self.tokens, self.batch_size, self.context = tokens, batch_size, context
        self.rank, self.world_size = rank, world_size
        self.rng = np.random.default_rng(seed)

    def next_batch(self):
        starts = self.rng.integers(0, len(self.tokens) - self.context, self.batch_size)
        local = self.batch_size // self.world_size
        starts = starts[self.rank * local:(self.rank + 1) * local]
        windows = np.stack([self.tokens[s:s + self.context + 1] for s in starts]).astype(np.int64)
        windows = torch.from_numpy(windows)
        return windows[:, :-1], windows[:, 1:]   # inputs, and targets shifted by one

    def state_dict(self):
        return {"rng": self.rng.bit_generator.state}

    def load_state_dict(self, state):
        self.rng.bit_generator.state = state["rng"]
```
```python
# --------------------------------------------------------------------------------------------- model

@dataclass
class GPTConfig:
    vocab: int = 8192
    context: int = 128
    width: int = 128
    layers: int = 4
    heads: int = 4
    kv_heads: int = 4           # fewer than heads: grouped-query attention
    hidden: int = 0             # MLP width; 0: 4 x width (relu), 8/3 x width rounded up to 32 (swiglu)
    norm: str = "rmsnorm-pre"   # "none", "layernorm-post" or "rmsnorm-pre"
    pos: str = "rope"           # "learned" or "rope"
    mlp: str = "swiglu"         # "relu" or "swiglu"
    tied: bool = True           # the output layer reuses the token embedding matrix
    bias: bool = False          # biases in the MLP, the LayerNorms and the output layer
    rope_base: float = 10000.0
    recompute: bool = False     # activation checkpointing: recompute each block in the backward pass


def make_norm(cfg):
    if cfg.norm == "none":
        return nn.Identity()
    if cfg.norm == "layernorm-post":
        return nn.LayerNorm(cfg.width, bias=cfg.bias)
    return nn.RMSNorm(cfg.width, eps=1e-5)


def rope_tables(cfg):
    """Cosines and sines of the angles t x theta_i, theta_i = base^(-2i/head width), for every position t."""
    head_dim = cfg.width // cfg.heads
    theta = cfg.rope_base ** (-torch.arange(0, head_dim, 2, dtype=torch.float64) / head_dim)
    angles = torch.arange(cfg.context, dtype=torch.float64)[:, None] * theta
    return angles.cos().float(), angles.sin().float()


def rotate(x, cos, sin):
    """RoPE: turn each pair (x[2i], x[2i+1]) of a head's vector at position t through the angle t x theta_i."""
    c, s = cos[:x.size(-2)], sin[:x.size(-2)]
    x1, x2 = x[..., 0::2], x[..., 1::2]
    return torch.stack((x1 * c - x2 * s, x1 * s + x2 * c), dim=-1).flatten(-2)


class Attention(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        assert cfg.width % cfg.heads == 0 and cfg.heads % cfg.kv_heads == 0
        self.head_dim, self.rope = cfg.width // cfg.heads, cfg.pos == "rope"
        self.wq = nn.Linear(cfg.width, cfg.heads * self.head_dim, bias=False)
        self.wk = nn.Linear(cfg.width, cfg.kv_heads * self.head_dim, bias=False)
        self.wv = nn.Linear(cfg.width, cfg.kv_heads * self.head_dim, bias=False)
        self.wo = nn.Linear(cfg.heads * self.head_dim, cfg.width, bias=False)

    def forward(self, x, cos, sin):
        B, T, _ = x.shape
        # (B, heads, T, head_dim); -1 lets tensor parallelism give each rank a share of the heads
        q = self.wq(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        k = self.wk(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        v = self.wv(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        if self.rope:
            q, k = rotate(q, cos, sin), rotate(k, cos, sin)   # queries and keys turn; values do not
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True, enable_gqa=k.size(1) < q.size(1))
        return self.wo(y.transpose(1, 2).reshape(B, T, -1))


class MLP(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        hidden = cfg.hidden or (4 * cfg.width if cfg.mlp == "relu" else 32 * math.ceil(8 * cfg.width / 3 / 32))
        self.w1 = nn.Linear(cfg.width, hidden, bias=cfg.bias)
        self.w2 = nn.Linear(hidden, cfg.width, bias=cfg.bias)
        self.w3 = nn.Linear(cfg.width, hidden, bias=cfg.bias) if cfg.mlp == "swiglu" else None

    def forward(self, x):
        if self.w3 is None:
            return self.w2(F.relu(self.w1(x)))
        return self.w2(F.silu(self.w1(x)) * self.w3(x))   # SwiGLU: a gated MLP


class Block(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        self.attn, self.mlp = Attention(cfg), MLP(cfg)
        self.norm1, self.norm2 = make_norm(cfg), make_norm(cfg)
        self.post = cfg.norm == "layernorm-post"

    def forward(self, x, cos, sin):
        if self.post:   # the original Transformer: normalise after each residual addition
            x = self.norm1(x + self.attn(x, cos, sin))
            return self.norm2(x + self.mlp(x))
        x = x + self.attn(self.norm1(x), cos, sin)   # pre-norm; with norm "none" the norms are identities
        return x + self.mlp(self.norm2(x))


class GPT(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        assert cfg.norm in ("none", "layernorm-post", "rmsnorm-pre") and cfg.pos in ("learned", "rope")
        assert cfg.mlp in ("relu", "swiglu")
        self.cfg = cfg
        self.tok_emb = nn.Embedding(cfg.vocab, cfg.width)
        self.pos_emb = nn.Embedding(cfg.context, cfg.width) if cfg.pos == "learned" else None
        self.blocks = nn.ModuleList(Block(cfg) for _ in range(cfg.layers))
        self.norm = make_norm(cfg) if cfg.norm == "rmsnorm-pre" else nn.Identity()   # final norm
        self.head = nn.Linear(cfg.width, cfg.vocab, bias=cfg.bias)
        if cfg.tied:
            self.head.weight = self.tok_emb.weight
        cos, sin = rope_tables(cfg)
        self.register_buffer("cos", cos, persistent=False)
        self.register_buffer("sin", sin, persistent=False)
        self.init_weights()

    def init_weights(self):
        """Gaussian (std 0.02) matrices and embeddings; the two projections per block that write into the
        residual stream get 0.02 / sqrt(2L) to limit variance growth with depth at initialisation.
        Biases start at 0 and norm gains at 1. Seed torch before building a model."""
        for name, p in self.named_parameters():
            if name.endswith("bias"):
                nn.init.zeros_(p)
            elif p.dim() == 1:
                nn.init.ones_(p)
            elif name.endswith(("attn.wo.weight", "mlp.w2.weight")):
                nn.init.normal_(p, 0.0, 0.02 / math.sqrt(2 * self.cfg.layers))
            else:
                nn.init.normal_(p, 0.0, 0.02)

    def num_params(self):
        return sum(p.numel() for p in self.parameters())   # a tied matrix is counted once

    def flops_per_token(self):
        """Training FLOPs per token: 6 per weight that multiplies (every matrix, the output layer included,
        but not the embedding lookups), plus 12 x L x width x T for the attention scores and the weighted
        sum of values (Kaplan et al., 2020; PaLM's MFU), counting the full T x T scores."""
        matmul = sum(p.numel() for n, p in self.named_parameters() if p.dim() == 2 and "emb" not in n)
        if self.cfg.tied:
            matmul += self.tok_emb.weight.numel()   # the shared matrix is also the output layer
        return 6 * matmul + 12 * self.cfg.layers * self.cfg.width * self.cfg.context

    def forward(self, idx):
        x = self.tok_emb(idx)
        if self.pos_emb is not None:
            x = x + self.pos_emb(torch.arange(idx.size(1), device=idx.device))
        for block in self.blocks:
            if self.cfg.recompute and self.training:   # keep only the block's input; recompute the rest
                x = torch.utils.checkpoint.checkpoint(block, x, self.cos, self.sin, use_reentrant=False)
            else:
                x = block(x, self.cos, self.sin)
        return self.head(self.norm(x))   # logits


def lm_loss(logits, targets, z_loss=0.0):
    """Mean next-token cross-entropy in nats, computed in float32, plus z_loss x mean(log Z^2) (PaLM),
    which encourages a softmax log-normaliser near 0. Returns (loss to minimise, cross-entropy)."""
    logits = logits.float()
    ce = F.cross_entropy(logits.flatten(0, 1), targets.flatten())
    if not z_loss:
        return ce, ce
    return ce + z_loss * torch.logsumexp(logits, dim=-1).pow(2).mean(), ce


class Recompute(nn.Module):
    """New in Module 3: activation checkpointing for any part of a model. The wrapped module keeps only
    its inputs for the backward pass and runs again inside it."""

    def __init__(self, inner):
        super().__init__()
        self.inner = inner

    def forward(self, *args):
        return torch.utils.checkpoint.checkpoint(self.inner, *args, use_reentrant=False)


@torch.no_grad()
def generate(model, idx, n_new, temperature=1.0, top_k=None, seed=0):
    """Append n_new tokens to idx (batch, length), each drawn from the model's distribution at the last
    position, with the logits divided by the temperature and, if top_k is set, scores at or above the kth largest."""
    gen = torch.Generator().manual_seed(seed)
    was_training = model.training
    model.eval()
    for _ in range(n_new):
        logits = model(idx[:, -model.cfg.context:])[:, -1].float() / temperature
        if top_k:
            logits = logits.masked_fill(logits < torch.topk(logits, top_k).values[:, -1:], float("-inf"))
        idx = torch.cat([idx, torch.multinomial(torch.softmax(logits, dim=-1), 1, generator=gen)], dim=1)
    model.train(was_training)
    return idx


# ------------------------------------------------------------------------------------------ training

@dataclass
class TrainConfig:
    steps: int = 300
    batch_size: int = 16        # sequences per micro-batch, over all ranks together
    accum: int = 1              # micro-batches per optimiser step
    lr: float = 3e-3
    schedule: str = "wsd"       # "wsd", "cosine" or "constant"
    warmup: int = 30
    decay_frac: float = 0.2     # WSD: the share of the steps spent decaying
    min_lr_ratio: float = 0.0   # target rate as a share of lr; WSD reaches it just beyond the last update
    weight_decay: float = 0.1
    beta1: float = 0.9
    beta2: float = 0.95
    clip: float = 1.0           # 0: no clipping (the gradient norm is still measured)
    z_loss: float = 0.0
    bf16: bool = False          # bfloat16 autocast for the forward pass
    fused: bool = False         # new in Module 3: request fused AdamW where supported


def wsd(step, total, warmup, decay_frac=0.2, min_ratio=0.0):
    """Warmup-stable-decay: rise linearly over warmup steps, hold, then fall linearly towards min_ratio
    over the last decay_frac of the steps. Returns the multiplier of the peak learning rate."""
    if step < warmup:
        return (step + 1) / warmup
    decay_start = total - round(decay_frac * total)
    if step < decay_start:
        return 1.0
    return min_ratio + (1 - min_ratio) * (total - step) / (total - decay_start)


def cosine(step, total, warmup, min_ratio=0.0):
    """Linear warmup, then half a cosine from 1 down to min_ratio at the last step."""
    if step < warmup:
        return (step + 1) / warmup
    progress = (step - warmup) / max(1, total - 1 - warmup)
    return min_ratio + (1 - min_ratio) * 0.5 * (1 + math.cos(math.pi * progress))


def learning_rate(step, tc):
    if tc.schedule == "wsd":
        return tc.lr * wsd(step, tc.steps, tc.warmup, tc.decay_frac, tc.min_lr_ratio)
    if tc.schedule == "cosine":
        return tc.lr * cosine(step, tc.steps, tc.warmup, tc.min_lr_ratio)
    return tc.lr


def make_optimizer(model, tc):
    """AdamW with weight decay on the matrices of the linear layers only. Gains and biases are not
    decayed (decay would pull a gain towards 0, not 1), nor are embedding tables: AdamW decays every row
    at every step. A tied output can give a row gradients even when its ID is absent from the inputs.
    With tied embeddings the shared matrix counts as an embedding."""
    decay, no_decay = [], []
    for name, p in model.named_parameters():
        (decay if p.dim() == 2 and "emb" not in name else no_decay).append(p)
    groups = [{"params": decay, "weight_decay": tc.weight_decay}, {"params": no_decay, "weight_decay": 0.0}]
    return torch.optim.AdamW(groups, lr=tc.lr, betas=(tc.beta1, tc.beta2), eps=1e-8,
                             fused=tc.fused or None)   # None: PyTorch's default, the for-loop on a CPU


def global_value(x):
    """A Python float from a tensor, a DTensor (gathered from its shards) or a number."""
    if hasattr(x, "full_tensor"):
        x = x.full_tensor()
    return float(x)


def clip_gradients(params, max_norm):
    """Scale all gradients down together if their global norm exceeds max_norm (0: never); return the norm
    before clipping. Unlike nn.utils.clip_grad_norm_, works with a mix of DTensors and plain tensors."""
    grads = [p.grad for p in params if p.grad is not None]
    norm = math.sqrt(sum(global_value(g.pow(2).sum()) for g in grads))
    if 0 < max_norm < norm:
        for g in grads:
            g.mul_(max_norm / (norm + 1e-6))
    return norm


def train_step(model, opt, loader, tc, step, measure=True):
    """One optimiser step: set the learning rate, accumulate gradients over tc.accum micro-batches, clip,
    update. Returns the step's statistics: mean cross-entropy, gradient norm before clipping, and the
    update-to-weight ratio of the matrices (|change| / |weights|), if measure is true."""
    lr = learning_rate(step, tc)
    for group in opt.param_groups:
        group["lr"] = lr
    loss = 0.0
    for i in range(tc.accum):
        x, y = loader.next_batch()
        last = i == tc.accum - 1
        # DDP all-reduces gradients in every backward pass; skip it but for the last micro-batch
        sync = contextlib.nullcontext() if last or not hasattr(model, "no_sync") else model.no_sync()
        with sync:
            with torch.autocast("cpu", dtype=torch.bfloat16, enabled=tc.bf16):
                logits = model(x)
            total, ce = lm_loss(logits, y, tc.z_loss)
            (total / tc.accum).backward()
        loss += ce.item() / tc.accum
    if dist.is_initialized():   # report the loss over all ranks' data
        t = torch.tensor(loss, dtype=torch.float64)
        dist.all_reduce(t)
        loss = t.item() / dist.get_world_size()
    grad_norm = clip_gradients(model.parameters(), tc.clip)
    matrices = [p for p in model.parameters() if p.dim() == 2]
    before = [p.detach().clone() for p in matrices] if measure else []
    opt.step()
    opt.zero_grad(set_to_none=True)
    stats = {"step": step + 1, "lr": lr, "loss": loss, "grad_norm": grad_norm}
    if measure:
        change = sum(global_value((p.detach() - b).pow(2).sum()) for p, b in zip(matrices, before))
        weight = sum(global_value(b.pow(2).sum()) for b in before)
        stats["update_ratio"] = math.sqrt(change / weight)
    return stats


def train(model, opt, loader, tc, start=0, stop=None, log_every=50, print_log=False):
    """Steps start to stop (default tc.steps) of a run. Returns one statistics dict per step, with the
    seconds since start; the update ratio is measured on logging steps only. Printed lines omit
    timings, which vary from run to run. Numerical results can also depend on the hardware and libraries."""
    history, t0 = [], time.perf_counter()
    for step in range(start, tc.steps if stop is None else stop):
        logging = (step + 1) % log_every == 0
        stats = train_step(model, opt, loader, tc, step, measure=logging)
        stats["seconds"] = time.perf_counter() - t0
        history.append(stats)
        if logging and print_log:
            print(f"step {stats['step']:4d}  loss {stats['loss']:.3f}  grad norm {stats['grad_norm']:.3f}  "
                  f"update/weight {stats['update_ratio']:.1e}  lr {stats['lr']:.1e}")
    return history


@torch.no_grad()
def evaluate(model, tokens, token_bytes, context, batch_size=16, max_windows=64):
    """Held-out loss over consecutive windows from the start of a split, the same every time: mean nats
    per token, and bits per byte (total bits divided by the bytes of the scored targets).
    max_windows=None scores all complete windows, omitting the first token and any incomplete tail."""
    n = (len(tokens) - 1) // context
    n = n if max_windows is None else min(n, max_windows)
    was_training = model.training
    model.eval()
    nats, nbytes = 0.0, 0
    for first in range(0, n, batch_size):
        rows = range(first, min(n, first + batch_size))
        w = np.stack([tokens[r * context:r * context + context + 1] for r in rows]).astype(np.int64)
        x, y = torch.from_numpy(w[:, :-1]), torch.from_numpy(w[:, 1:])
        logits = model(x).float()
        nats += F.cross_entropy(logits.flatten(0, 1), y.flatten(), reduction="sum").item()
        nbytes += int(token_bytes[w[:, 1:]].sum())
    model.train(was_training)
    return {"loss": nats / (n * context), "bpb": nats / math.log(2) / nbytes, "tokens": n * context, "bytes": nbytes}


def save_checkpoint(path, model, opt, loader, step):
    """Resume this CPU run in the same configuration: weights, optimiser moments, the step (which
    fixes the learning rate), the loader's position and torch's random state."""
    torch.save({"model": model.state_dict(), "optimizer": opt.state_dict(), "loader": loader.state_dict(),
                "step": step, "torch_rng": torch.get_rng_state()}, path)


def load_checkpoint(path, model, opt, loader):
    """Restore a checkpoint into a freshly built model, optimiser and loader; return the step to resume at."""
    ck = torch.load(path, weights_only=True)
    model.load_state_dict(ck["model"])
    opt.load_state_dict(ck["optimizer"])
    loader.load_state_dict(ck["loader"])
    torch.set_rng_state(ck["torch_rng"])
    return ck["step"]
```
```python
def loss_of(model, x, y, bf16=False):
    """The forward pass of train_step: autocast around the model only, the loss in float32."""
    with torch.autocast("cpu", dtype=torch.bfloat16, enabled=bf16):
        logits = model(x)
    return lm_loss(logits, y)[0]


def counted_flops(model, x, y, bf16=False):
    """FLOPs of one forward and backward pass as FlopCounterMode counts them: the matrix products and
    attention kernels that ran, from their shapes. Every other operation counts 0."""
    with FlopCounterMode(display=False) as counter:
        loss_of(model, x, y, bf16).backward()
    model.zero_grad(set_to_none=True)
    return counter.get_total_flops()


def saved_bytes(run, module):
    """Bytes of the tensors autograd keeps from run() for the backward pass, each counted once. The
    module's parameters are not counted; the bf16 copies that autocast makes of them are."""
    params = {p.data_ptr() for p in module.parameters()}
    seen, total = set(), [0]

    def pack(t):
        key = (t.data_ptr(), t.numel(), t.dtype)
        if t.data_ptr() not in params and key not in seen:
            seen.add(key)
            total[0] += t.numel() * t.element_size()
        return t

    with torch.autograd.graph.saved_tensors_hooks(pack, lambda t: t):
        run()
    return total[0]


def build(cfg, mlp_only=False):
    torch.manual_seed(0)
    model = GPT(cfg)
    if mlp_only:                                 # checkpoint each block's MLP, not the whole block
        for block in model.blocks:
            block.mlp = Recompute(block.mlp)
    return model


def name(dtype):
    return str(dtype).removeprefix("torch.")


cfg = GPTConfig()
tokens = torch.randint(0, cfg.vocab, (16, cfg.context + 1), generator=torch.Generator().manual_seed(0))
x, y = tokens[:, :-1], tokens[:, 1:]
EXPLICIT = SDPBackend.MATH                       # attention as matrix products and a softmax

print("1. FLOPs per token, default model (L 4, d 128, T 128, V 8,192)")
f = build(cfg).flops_per_token()
attn = 12 * cfg.layers * cfg.width * cfg.context
print(f"   {'formula, 6 N_mm + 12 L d T':29s} {f:11,}  (attention {attn:,}, {attn / (f - attn):.1%} of the weights' term)")
for label, change, backend, mlp_only in (
        ("counted, fused attention", {}, None, False),
        ("counted, explicit attention", {}, EXPLICIT, False),
        ("counted, checkpointed MLPs", {}, None, True),
        ("counted, checkpointed blocks", dict(recompute=True), None, False)):
    with sdpa_kernel(backend) if backend else contextlib.nullcontext():
        c = counted_flops(build(GPTConfig(**change), mlp_only), x[:2], y[:2]) // x[:2].numel()
    print(f"   {label:29s} {c:11,}  ({c / f - 1:+.1%})")
cfg124 = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)
with torch.device("meta"):                       # shapes only: nothing is computed or stored
    m = build(cfg124)
    xm = torch.zeros(1, 1024, dtype=torch.long)
    c = counted_flops(m, xm, xm) // 1024
print(f"   124M model: {m.num_params():,} parameters; formula {m.flops_per_token():,}; counted on the meta device {c:,}")

print("2. Bytes kept for the backward pass, default model, batch 16 x 128")
for label, change, bf16, backend, mlp_only in (
        ("float32", {}, False, None, False),
        ("float32, explicit attention", {}, False, EXPLICIT, False),
        ("bf16 autocast", {}, True, None, False),
        ("float32, checkpointed MLPs", {}, False, None, True),
        ("float32, checkpointed blocks", dict(recompute=True), False, None, False),
        ("bf16, checkpointed blocks", dict(recompute=True), True, None, False)):
    m = build(GPTConfig(**change), mlp_only)
    with sdpa_kernel(backend) if backend else contextlib.nullcontext():
        b = saved_bytes(lambda: loss_of(m, x, y, bf16), m)
    print(f"   {label:29s} {b / 2**20:6.1f} MiB")
torch.manual_seed(0)
block, (cos, sin) = Block(cfg124), rope_tables(cfg124)
h = torch.randn(1, 1024, 768, requires_grad=True)
copies = 2 * sum(p.numel() for p in block.parameters() if p.dim() == 2)   # bf16 copies of the weights
per_layer = []
for bf16, backend in ((False, None), (False, EXPLICIT), (True, None)):
    def run():
        with torch.autocast("cpu", dtype=torch.bfloat16, enabled=bf16):
            return block(h, cos, sin)
    with sdpa_kernel(backend) if backend else contextlib.nullcontext():
        b = saved_bytes(run, block) - cos.nbytes - sin.nbytes - (copies if bf16 else 0)
    per_layer.append(b // 1024)
print(f"   one block of the 124M model, per token: float32 {per_layer[0]:,} bytes, "
      f"explicit attention {per_layer[1]:,}, bf16 autocast {per_layer[2]:,}")

print("3. Fused attention against softmax(q k^T / sqrt(d_h) + causal mask) v, 4 query heads, 2 key-value heads")
for dtype in (torch.float64, torch.float32):
    g = torch.Generator().manual_seed(1)
    q = torch.randn(2, 4, 128, 32, generator=g, dtype=dtype)
    k = torch.randn(2, 2, 128, 32, generator=g, dtype=dtype)
    v = torch.randn(2, 2, 128, 32, generator=g, dtype=dtype)
    k4, v4 = k.repeat_interleave(2, dim=1), v.repeat_interleave(2, dim=1)   # each key-value head serves 2
    scores = q @ k4.transpose(-2, -1) / math.sqrt(32)
    causal = torch.ones(128, 128, dtype=torch.bool).tril()
    explicit = torch.softmax(scores.masked_fill(~causal, float("-inf")), dim=-1) @ v4
    fused = F.scaled_dot_product_attention(q, k, v, is_causal=True, enable_gqa=True)
    tol = 1e-12 if dtype == torch.float64 else 1e-5
    print(f"   {name(dtype)}: largest difference below {tol:.0e}: {(fused - explicit).abs().max().item() < tol}")
with torch.autocast("cpu", dtype=torch.bfloat16):
    low = F.scaled_dot_product_attention(q, k, v, is_causal=True, enable_gqa=True)
print(f"   under bf16 autocast: result in {name(low.dtype)}, largest difference from float32 below 0.02: "
      f"{(low.float() - explicit).abs().max().item() < 0.02}")

print("4. The same gradients? Default model, 8 sequences")
xs, ys = x[:8], y[:8]
for dtype in (torch.float64, torch.float32):
    m = build(cfg).to(dtype)
    loss_of(m, xs, ys).backward()
    whole = [p.grad.clone() for p in m.parameters()]
    m.zero_grad()
    for i in range(4):                           # m = 4 micro-batches of b = 2, each loss divided by 4
        (loss_of(m, xs[2 * i:2 * i + 2], ys[2 * i:2 * i + 2]) / 4).backward()
    worst = max(((p.grad - g).abs().max() / g.abs().max()).item() for p, g in zip(m.parameters(), whole))
    tol = 1e-12 if dtype == torch.float64 else 1e-5
    print(f"   accumulation, 4 x 2 against 8 at once, {name(dtype)}: every gradient within {tol:.0e} of its largest entry: {worst < tol}")
grads = {}
for label, change, bf16 in (("float32", {}, False), ("checkpointed", dict(recompute=True), False), ("bf16", {}, True)):
    m = build(GPTConfig(**change))
    loss = loss_of(m, xs, ys, bf16)
    loss.backward()
    grads[label] = (loss.item(), torch.cat([p.grad.flatten() for p in m.parameters()]))
(l32, g32), (lck, gck), (l16, g16) = grads.values()
print(f"   checkpointed blocks: loss and gradients identical, bit for bit: {l32 == lck and torch.equal(g32, gck)}")
print(f"   bf16 autocast: loss {l16:.4f} against {l32:.4f}; the gradient differs by "
      f"{((g16 - g32).norm() / g32.norm()).item():.1%} of its norm")
m = build(cfg)
loss_of(m, xs, ys).backward()
weights = []
for fused in (None, True):
    p0 = [p.detach().clone().requires_grad_() for p in m.parameters()]
    for p, src in zip(p0, m.parameters()):
        p.grad = src.grad.clone()
    opt = torch.optim.AdamW(p0, lr=3e-3, betas=(0.9, 0.95), eps=1e-8, weight_decay=0.1, fused=fused)
    for _ in range(3):
        opt.step()
    weights.append(torch.cat([p.detach().flatten() for p in p0]))
print(f"   AdamW, 3 steps, fused against PyTorch's default: weights within 1e-6: "
      f"{(weights[1] - weights[0]).abs().max().item() < 1e-6}")

print("5. Under bf16 autocast, default model")
m = build(cfg)
with torch.autocast("cpu", dtype=torch.bfloat16):
    stream = m.blocks[0](m.tok_emb(xs), m.cos, m.sin)
    logits = m(xs)
loss = lm_loss(logits, ys)[0]
loss.backward()
w = m.blocks[0].attn.wq.weight
print(f"   weights {name(w.dtype)}, residual stream {name(stream.dtype)}, logits {name(logits.dtype)}, "
      f"loss {name(loss.dtype)}, gradients {name(w.grad.dtype)}")

print("6. Twenty steps on the corpus, batch 8 x 128: float32 against bf16 autocast")
data = prepare_data()
held = {}
for bf16 in (False, True):
    tc = TrainConfig(steps=20, batch_size=8, warmup=5, bf16=bf16)
    m = build(cfg)
    opt = make_optimizer(m, tc)
    loader = Loader(data.train, tc.batch_size, cfg.context, seed=1)
    losses = [train_step(m, opt, loader, tc, s, measure=False)["loss"] for s in range(tc.steps)]
    held[bf16] = evaluate(m, data.val, data.token_bytes, cfg.context, max_windows=32)["loss"]
    print(f"   {'bf16   ' if bf16 else 'float32'}  training loss at steps 1, 10, 20: {losses[0]:.2f} {losses[9]:.2f} "
          f"{losses[19]:.2f}; held-out {held[bf16]:.3f} nats per token")
print(f"   held-out losses within 0.01 nats of each other: {abs(held[True] - held[False]) < 0.01}")
```
```output
1. FLOPs per token, default model (L 4, d 128, T 128, V 8,192)
   formula, 6 N_mm + 12 L d T     11,894,784  (attention 786,432, 7.1% of the weights' term)
   counted, fused attention       12,025,856  (+1.1%)
   counted, explicit attention    11,894,784  (+0.0%)
   counted, checkpointed MLPs     12,746,752  (+7.2%)
   counted, checkpointed blocks   13,533,184  (+13.8%)
   124M model: 123,587,328 parameters; formula 854,654,976; counted on the meta device 854,654,976
2. Bytes kept for the backward pass, default model, batch 16 x 128
   float32                        155.2 MiB
   float32, explicit attention    167.1 MiB
   bf16 autocast                  128.3 MiB
   float32, checkpointed MLPs     111.2 MiB
   float32, checkpointed blocks    71.1 MiB
   bf16, checkpointed blocks       72.6 MiB
   one block of the 124M model, per token: float32 66,616 bytes, explicit attention 112,648, bf16 autocast 44,088
3. Fused attention against softmax(q k^T / sqrt(d_h) + causal mask) v, 4 query heads, 2 key-value heads
   float64: largest difference below 1e-12: True
   float32: largest difference below 1e-05: True
   under bf16 autocast: result in bfloat16, largest difference from float32 below 0.02: True
4. The same gradients? Default model, 8 sequences
   accumulation, 4 x 2 against 8 at once, float64: every gradient within 1e-12 of its largest entry: True
   accumulation, 4 x 2 against 8 at once, float32: every gradient within 1e-05 of its largest entry: True
   checkpointed blocks: loss and gradients identical, bit for bit: True
   bf16 autocast: loss 9.0423 against 9.0424; the gradient differs by 0.6% of its norm
   AdamW, 3 steps, fused against PyTorch's default: weights within 1e-6: True
5. Under bf16 autocast, default model
   weights float32, residual stream float32, logits bfloat16, loss float32, gradients float32
6. Twenty steps on the corpus, batch 8 x 128: float32 against bf16 autocast
   float32  training loss at steps 1, 10, 20: 9.04 7.80 7.57; held-out 7.522 nats per token
   bf16     training loss at steps 1, 10, 20: 9.04 7.80 7.57; held-out 7.523 nats per token
   held-out losses within 0.01 nats of each other: True
```
:::

本次运行中，梯度累积的误差在设定的容差内，激活检查点使损失和梯度保持完全相同，融合 AdamW 与默认实现的差异小于 $10^{-6}$。使用 bf16 时，梯度差的范数为参考梯度范数的 0.6%。20 步后，float32 和 bf16 的留出损失分别为每词元 7.522 和 7.523 奈特。单次短实验无法判断哪种精度的验证表现更好。默认模型的各项张量保存测试中，占用空间最多的单项都是损失的 float32 对数概率，共 64 MiB。

单设备基准测试使用动手计算中的定义和准备好的数据。预热后测量完整优化器步，以耗时中位数换算每秒词元数和 MFU，并记录计时期间 CUDA 上 PyTorch 张量分配的峰值。该峰值不含分配器之外的内存。程序也可导出性能时间线。这个训练步避免了 `train_step` 中的标量读取。示例采用 124M 模型的尺寸，启用 bf16、梯度累积、编译和融合 AdamW，未启用激活检查点。样本的 8,192 个词元 ID 只用于测试较大输出层的速度。正式训练时应使用按该模型的词表编码的数据。先用小微批量测量峰值，再尝试 64。若使用 CPU，设 `device = torch.device("cpu")`，填入对应峰值速率，并减小工作量。

```python norun
import time
from statistics import median
import torch
from torch.profiler import ProfilerActivity, profile


def fast_step(model, opt, loader, tc, step, device):
    """Avoid scalar reads in the timed step. Return device tensors for occasional logging.
    This benchmark uses one device and a single learning rate across parameter groups."""
    for group in opt.param_groups:
        group["lr"] = learning_rate(step, tc)
    loss = torch.zeros((), device=device)
    for _ in range(tc.accum):                                    # m micro-batches of b sequences
        x, y = (t.to(device, non_blocking=True) for t in loader.next_batch())
        with torch.autocast(device.type, dtype=torch.bfloat16, enabled=tc.bf16):
            logits = model(x)
        total, ce = lm_loss(logits, y, tc.z_loss)
        (total / tc.accum).backward()
        loss += ce.detach() / tc.accum
    # clip 0 means no clipping, as in clip_gradients; clip_grad_norm_ with max_norm 0 would zero every gradient
    grad_norm = torch.nn.utils.clip_grad_norm_(model.parameters(), tc.clip or float("inf"))
    opt.step()
    opt.zero_grad(set_to_none=True)
    return loss, grad_norm                                       # tensors: read them when logging


def benchmark(model, opt, loader, tc, device, peak, steps=20, warmup=5, trace=None):
    """Median time of whole optimiser steps after warm-up, as tokens per second and MFU; peak is the
    device's dense FLOP/s at the precision used. With trace, profile three more steps."""
    sync = (lambda: torch.cuda.synchronize(device)) if device.type == "cuda" else (lambda: None)
    for step in range(warmup):                 # compilation, memory allocation, first-call costs
        fast_step(model, opt, loader, tc, step, device)
    sync()
    if device.type == "cuda":
        torch.cuda.reset_peak_memory_stats(device)
    times = []
    for step in range(warmup, warmup + steps):
        start = time.perf_counter()
        fast_step(model, opt, loader, tc, step, device)
        sync()                                 # wait for the GPU before reading the clock
        times.append(time.perf_counter() - start)
    seconds = median(times)
    tokens = tc.batch_size * tc.accum * model.cfg.context
    print(f"median step {seconds * 1e3:.1f} ms: {tokens / seconds:,.0f} tokens/s, "
          f"MFU {tokens * model.flops_per_token() / seconds / peak:.1%}")
    if device.type == "cuda":
        print(f"peak tensor allocation {torch.cuda.max_memory_allocated(device) / 2**30:.2f} GiB")
    if trace:
        activities = [ProfilerActivity.CPU] + ([ProfilerActivity.CUDA] if device.type == "cuda" else [])
        with profile(activities=activities) as prof:
            for step in range(warmup + steps, warmup + steps + 3):
                fast_step(model, opt, loader, tc, step, device)
            sync()
        key = "self_device_time_total" if device.type == "cuda" else "self_cpu_time_total"
        print(prof.key_averages().table(sort_by=key, row_limit=12))
        prof.export_chrome_trace(trace)        # the timeline: open it in Perfetto


# A timing example for the 124M dimensions on one H100 (989 TFLOP/s dense bf16). With b = 64 and m = 8 a
# step holds 512 sequences, the global batch of Module 9's plan, on one GPU instead of eight.
device = torch.device("cuda")
torch.manual_seed(0)
model = GPT(GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)).to(device)
tc = TrainConfig(steps=19_073, batch_size=64, accum=8, bf16=True, fused=True)
opt = make_optimizer(model, tc)               # before compiling: the optimiser holds the parameters
model = torch.compile(model)                  # Dynamo captures the graph, Inductor fuses the kernels
loader = Loader(data.train, tc.batch_size, model.cfg.context)
benchmark(model, opt, loader, tc, device, peak=989e12, trace="step.json")
```

## 本站相关内容 {#elsewhere}

[AI 系统，模块 4](../ai-systems/module_04_ZH.html#execution) 跟踪一个 kernel 穿过 GPU 的多处理器和张量核心的过程，[它的模块 5](../ai-systems/module_05_ZH.html#tiling) 对矩阵乘积分块，统计[融合](../ai-systems/module_05_ZH.html#fusion)能省下什么，并考察 [FlashAttention](../ai-systems/module_05_ZH.html#flash) 在硬件上的表现。[它的模块 6](../ai-systems/module_06_ZH.html#timers) 如实地给代码计时，概括[波动](../ai-systems/module_06_ZH.html#variation)，并[由每步时间计算 MFU](../ai-systems/module_06_ZH.html#mfu)。[基础模型与预训练，模块 12](../llm/module_12_ZH.html#memory) 解释混合精度和每个参数 16 字节的来由，并算出 MFU 所决定的[账单](../llm/module_12_ZH.html#bill)。[AI 系列模块 8](../ai/module_08_ZH.html#s1) 为预算定义 MFU 和 HFU，并[统计一个块的激活值以及激活检查点](../ai/module_08_ZH.html#s8)；[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html#formats) 介绍数值格式和[混合精度](../ai-maths/module_19_ZH.html#mixed)。[用 Triton 编写 GPU kernel，模块 1](../triton/module_01_ZH.html#grid) 用 Triton，也就是 `torch.compile` 为 GPU 生成代码所用的语言，亲手编写 GPU kernel，并在没有 GPU 的计算机上测试它们；[模块 2](../triton/module_02_ZH.html#softmax) 编写 softmax 和 RMSNorm，[模块 3](../triton/module_03_ZH.html#stages) 读出编译器把一个 kernel 变成了什么，[模块 4](../triton/module_04_ZH.html#tiles) 编写在张量核心上运行的矩阵乘积。[该系列的模块 10](../triton/module_10_ZH.html#custom-op) 把一个 kernel 注册为 `torch.compile` 能捕获进同一个图的算子，并计算这道边界的代价：Inductor 无法再把残差加法融合进归一化，124M 模型一个微批量的前向传播因此多搬运 4.84 GB，在 H100 的屋顶线模型上多花 1.44 ms。在本系列中，模块 4 训练现代解码器，模块 5 用 DDP 在各个 rank 之间累积梯度，模块 6 对自动混合精度不碰的 float32 状态做分片，模块 9 用这里测得的 MFU 做计划。

## 练习 {#exercises}

:::: exercise 同一表格行的三种利用率 {#ex-3-1} ★
FlashAttention-2 的表 1 报告，对一个 GPT-3 结构、27 亿参数（$L=32$，$d=2{,}560$）、上下文为 8,192 个词元的模型，每块 A100 达到 225 TFLOP/s，统计方法为 $6N+12LdT$，其中 $N=2.7\times10^9$。在 312 TFLOP/s 的 GPU 上，这是多少 MFU？每块 GPU 每秒处理多少词元？如果像 llm.c 现在这样按 $6N+6LdT$ 统计，以及只按 $6N$ 统计，同一次运行报告的 MFU 各是多少？
::: solution
每词元 $f=6\times2.7\times10^9+12\times32\times2{,}560\times8{,}192=1.62\times10^{10}+8.05\times10^9=2.43\times10^{10}$ FLOPs：在这个上下文长度下，注意力在权重之外又加了一半。225 TFLOP/s 是 312 的 72.1%，每块 GPU 每秒处理 $225\times10^{12}/f\approx9{,}277$ 个词元。按 $6N+6LdT$ 统计，$f=2.02\times10^{10}$，同样的速度是 60.1% 的 MFU；按 $6N$ 统计是 48.2%。同一个测得的速度，可以是 48%、60% 或 72% 的 MFU。上下文很长时，注意力项决定了这个数字，所以报告 MFU 时必须附上统计方法。
```check
f27_ = 6*27*10**8 + 12*32*2560*8192
rounds(Float(6*27*10**8)/10**10, "1.62")
rounds(Float(12*32*2560*8192)/10**9, "8.05")
rounds(Float(f27_)/10**10, "2.43")
rounds(Rational(12*32*2560*8192, 6*27*10**8), "0.50")
rounds(Rational(225, 312)*100, "72.1")
r27_ = Rational(225*10**12, f27_)
rounds(r27_, "9277")
f27b_ = 6*27*10**8 + 6*32*2560*8192
rounds(Float(f27b_)/10**10, "2.02")
rounds(r27_*f27b_/(312*10**12)*100, "60.1")
rounds(r27_*6*27*10**8/(312*10**12)*100, "48.2")
```
:::
::::

:::: exercise 累积不均匀的微批量 {#ex-3-2} ★★
一个 batch 对短文档做填充，并（用 `ignore_index`）掩码填充位置的目标，于是一步的两个微批量分别含 1,000 和 3,000 个目标词元，损失之和分别为 2,000 和 9,000 奈特。(a) `train_step` 的规则，即每个微批量的平均损失除以 $m$，给出的损失是多少？这一步所有词元上的平均损失又是多少？(b) 与按词元求平均相比，这个规则给每个词元的梯度乘上了怎样的权重系数？(c) 写出正确的累积方式。(d) 一位同事干脆去掉了除以 $m$ 这一步，其中 $m=8$，裁剪阈值为 1.0。真实梯度范数为 0.3 的一步会怎样？
::: solution
(a) 两个微批量的平均损失为 2.0 和 3.0，所以规则给出 $(2.0+3.0)/2=2.5$；4,000 个词元上的平均为 $11{,}000/4{,}000=2.75$。

(b) 在含 $n_i$ 个目标的微批量中，一个词元的损失以权重 $1/(m\,n_i)$ 计入：第一个微批量中为 $1/2{,}000$，第二个中为 $1/6{,}000$，而按词元求平均时为 $1/4{,}000$。第一个微批量的词元被计了应有分量的两倍，第二个的只有三分之二。

(c) 把词元损失相加，再除以这一步的有效目标总数。[标准 DDP](https://docs.pytorch.org/docs/2.16/generated/torch.nn.parallel.DistributedDataParallel.html) 对 $W$ 个进程的梯度取平均。应先在同一进程组内汇总计数得到 $N$，再将各进程本地的损失之和乘以 $W/N$，抵消梯度平均中的除法。假设每个进程至少有一个微批量，各进程的反向传播次数相同，调用前已清空梯度。
```python norun
def accumulate(model, batches):                  # m pairs (x, y), targets -100 where masked
    batches = list(batches)
    count = sum((y != -100).sum() for _, y in batches)
    world = 1
    if isinstance(model, torch.nn.parallel.DistributedDataParallel):
        group = model.process_group
        dist.all_reduce(count, op=dist.ReduceOp.SUM, group=group)
        world = dist.get_world_size(group)
    tokens = int(count.item())
    if tokens == 0:
        raise ValueError("no valid targets in the global batch")
    for x, y in batches:
        logits = model(x).float()
        loss = F.cross_entropy(logits.flatten(0, 1), y.flatten(), ignore_index=-100, reduction="sum")
        (loss * (world / tokens)).backward()
```
(d) 这个独立示例假设各微批量的目标词元数相同。累加的梯度是平均梯度的 $m$ 倍，范数为 2.4。裁剪会将它乘以约 $1/2.4$，而正确的范数 0.3 无须裁剪。此时平均梯度的实际裁剪阈值降至 $1/8$。若稳定项的影响可忽略，AdamW 可能掩盖梯度按固定倍数缩放的错误，但裁剪会使这个倍数随步数变化。
```check
same(Rational(2000, 1000), 2)
same(Rational(9000, 3000), 3)
same((2 + 3)/Rational(2), Rational(5, 2))
same(Rational(2000 + 9000, 1000 + 3000), Rational(11, 4))
same(Rational(1, 2*1000), Rational(1, 2000))
same(Rational(1, 2*3000), Rational(1, 6000))
same(Rational(1, 2000)/Rational(1, 4000), 2)
same(Rational(1, 6000)/Rational(1, 4000), Rational(2, 3))
same(8*Rational(3, 10), Rational(12, 5))
holds(8*Rational(3, 10) > 1)
holds(Rational(3, 10) > Rational(1, 8))
```
:::
::::

:::: exercise 124M 模型该做激活检查点吗？ {#ex-3-3} ★★★
在一块 80 GB 的 H100 上为 124M 模型（$L=12$，$d=768$，$d_{\rm ff}=2{,}048$，$h=12$，$V=50{,}304$，$T=1{,}024$，$N=123{,}587{,}328$）做计划，训练方式与本项目相同：eager 模式的 PyTorch，bf16 自动混合精度，float32 权重。使用动手计算中每词元每层 44,088 字节的数字、损失的 float32 对数概率（每词元 $4V$ 字节；忽略最终归一化和输出层的输入，它们在未做检查点的总预算中所占较小）、每个参数 16 字节的状态外加 2 字节的权重 bf16 副本，以及模块 9 的 72 GB 上限。(a) 在这套简化预算下，不做检查点时，最大的微批量是多少？对每个块都做检查点，保留每个块的 float32 输入，并在反向传播时一次只保留一个块的张量，这时又是多少？(b) 两种情况下，各取 2 的幂作为 $b$ 和 $m$，使 $B=512$。(c) 两种情况都计入融合注意力的重计算，激活检查点每词元多执行多少 FLOPs？如果 GPU 保持相同的硬件 FLOPs 速率，40% 的 MFU 会变成多少？(d) 124M 的运行该做激活检查点吗？
::: solution
(a) 不做检查点时，一个词元保留 $12\times44{,}088+4\times50{,}304=529{,}056+201{,}216=730{,}272$ 字节，每个序列 0.748 GB。状态和副本占 $18\times123{,}587{,}328$ 字节，即 2.22 GB，剩下 69.78 GB：可容纳 93 个序列。模块 9 按每层 $12d+4d_{kv}+6d_{\rm ff}$ 估计，允许 137 个。做检查点时，一个词元保留 $12\times4\times768=36{,}864$ 字节的块输入和 201,216 字节的对数概率，以及一个块在重计算时的 44,088 字节：共 282,168 字节，每个序列 0.289 GB，所以可容纳 241 个序列。

(b) 不做检查点时 $b=64$、$m=8$；做检查点时 $b=128$、$m=4$。

(c) 不做检查点时，一个词元执行 $854{,}654{,}976+2LdT=873{,}529{,}344$ FLOPs，第二项是融合 kernel 重新计算的分数。激活检查点再加 169,869,312：共 1,043,398,656，多 19.4%。在硬件 FLOPs 速率不变时，一步要多花 19.4% 的时间，MFU 从 40% 降到 33.5%。

(d) 若实测内存足够，先尝试不做激活检查点。简化预算建议试用 64 条序列，此时线性层的输入有 $64\times1{,}024=65{,}536$ 行。要先测分配峰值。该估算把生命周期可能不同的缓冲区相加，略去了部分临时张量，还把 CPU 上的测量结果用于 GPU。增大微批量带来的收益必须足以抵消重计算开销。对数概率在两种估算中分别占 28% 和 71%，每条序列约 206 MB。可以先测试无须完整保留这些对数概率的损失实现，再考虑对块做检查点。
```check
pt_ = 12*44088 + 4*50304
same(12*44088, 529056)
same(4*50304, 201216)
same(pt_, 730272)
rounds(Float(1024*pt_)/10**9, "0.748")
fixed_ = 18*123587328
rounds(Float(fixed_)/10**9, "2.22")
rounds(Float(72*10**9 - fixed_)/10**9, "69.78")
same(floor((72*10**9 - fixed_)/Rational(1024*pt_)), 93)
same(floor((72*10**9 - 16*123587328)/Rational(1024*(12*24576 + 4*50304))), 137)
same(12*4*768, 36864)
ptc_ = 36864 + 201216 + 44088
same(ptc_, 282168)
rounds(Float(1024*ptc_)/10**9, "0.289")
same(floor((72*10**9 - fixed_)/Rational(1024*ptc_)), 241)
same(64*8, 512)
same(128*4, 512)
holds(64 <= 93 < 128)
holds(128 <= 241 < 256)
hw0_ = 854654976 + 2*12*768*1024
same(hw0_, 873529344)
same(hw0_ + 169869312, 1043398656)
rounds(Rational(1043398656, hw0_)*100 - 100, "19.4")
rounds(40*Rational(hw0_, 1043398656), "33.5")
rounds(1 - Rational(hw0_, 1043398656), "0.16")
same(64*1024, 65536)
rounds(Rational(201216, pt_)*100, "28")
rounds(Rational(201216, ptc_)*100, "71")
rounds(Float(201216*1024)/10**6, "206")
```
:::
::::

## 自测 {#quiz}

```quiz
? 使用融合注意力 kernel 时，`FlopCounterMode` 对默认模型统计出每词元 12,025,856 FLOPs，而公式给出 11,894,784。为什么？
- [ ] 公式漏掉了输出层
- [x] 计数器的公式包含反向传播时重算注意力分数的开销
- [ ] 计数器还统计了逐元素运算
> 该算子计数包含每词元额外的 $2LdT=131{,}072$ 次浮点运算，MFU 的分子不含这部分。

? 在 bf16 自动混合精度下，本项目的模型中下列哪一项保持 float32？
- [ ] 查询、键和值
- [x] 残差流，因为把块的 bf16 输出加到它上面，会把和提升为 float32
- [ ] logits
> 权重、梯度、优化器状态、归一化和损失也保持 float32；logits 以 bf16 输出，由 `lm_loss` 转换为 float32。

? 激活检查点让每一步重新计算部分前向传播。哪一种利用率统计这部分运算？
- [ ] MFU
- [x] HFU
- [ ] 两者都统计
> MFU 只统计模型需要的 FLOPs，所以一旦一步耗时变长，重计算就会降低 MFU；HFU 统计执行的每一次浮点运算。
```
