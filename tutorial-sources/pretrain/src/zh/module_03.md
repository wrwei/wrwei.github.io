---
title: 让单个设备跑得快
part: 1
minutes: 90
needs: 本系列模块 1 和 2；了解 AI 系统，模块 4 到 6 的内容会有帮助
lead: 测量一个训练步的时间和内存花在哪里，如实统计 MFU 背后的 FLOPs，并动用让单个设备变快的各种手段：从 bf16 和融合 kernel，到梯度累积和激活检查点。
goals:
  - 如实计算每秒词元数和 MFU：像 PaLM 那样统计 FLOPs，即 $6N$ 加上注意力的 $12LdT$，并区分模型 FLOPs 与硬件 FLOPs；同一个已发表的 GPT-2 训练步，按不同的统计方法，MFU 从 42.5% 到 49.0% 不等
  - 使用 bf16 自动混合精度、融合注意力、`torch.compile` 和融合 AdamW，并说明每一项改变了什么、什么仍保持 float32，以及如何检查其他东西没有改变
  - 用梯度累积达到每步 $B=b\,m\,W$ 个序列的全局 batch，并用激活检查点以运算换内存：它把默认模型 155.2 MiB 的保存张量减到 71.1 MiB，代价是多 13.8% 的运算
---

模块 9 的计划假定 GPU 能持续发挥其峰值运算能力的 40%，计划中的每个小时、每一美元都取决于这个比例。本课测量这个比例，并把它提高。一个训练步是一串 kernel：矩阵乘积、注意力、逐元素运算和优化器的更新。它的时间花在运算上，花在内存与运算单元之间搬运字节上，也花在等待上。它的内存用于权重、梯度和优化器状态，以及前向传播为反向传播保留的张量。每个手段作用于其中一项。bf16 让大多数张量的字节数减半，并让矩阵运算单元以全速运行；融合 kernel 和编译减少搬运的字节；梯度累积（gradient accumulation）用小块拼出大的 batch；激活检查点（activation checkpointing）用运算换内存。速度本身无法在本页检验，因为计时结果随每次运行、每台机器而变。所以本页检验的运行打印的是能够复现的东西：按公式和逐个 kernel 统计的每词元 FLOPs，每个手段下为反向传播保留的字节数，以及每个手段必须保持的等式。随附一个可在你自己的 GPU 上使用的基准测试工具，GPU 的吞吐量则引自已发表的运行。

## 时间花在哪里 {#measure}

**吞吐量**（throughput）是每秒训练的词元（token）数。一步包含 $m$ 个微批量（micro-batch），每个微批量有 $b$ 个长为 $T$ 个词元的序列，这一步在每个设备上训练 $b\,m\,T$ 个词元。测量吞吐量时，要以完整的优化器步为单位，把数据、前向和反向传播、优化器以及所有通信都放在计时范围之内；先跑几个预热步；每次读取时钟之前与 GPU 同步；并取许多步的中位数（[AI 系统，模块 6](../ai-systems/module_06_ZH.html#timers)）。**模型浮点运算利用率**（model FLOPs utilisation，MFU）把吞吐量换算成设备峰值速率的一个比例：
$$
\text{MFU}=\frac{\text{每秒词元数}\times f}{\text{峰值 FLOP/s}},
$$
其中 $f$ 是一个词元消耗的 FLOPs。峰值是矩阵所用精度下的稠密运算速率：H100 在 bf16 下为 989 TFLOP/s，这是 Shah 等（2024）按 1,830 MHz 的时钟频率给出的数字。数据手册为稀疏矩阵给出的更高速率不适用于训练。

一切都取决于 $f$。本项目按 PaLM 附录 B 的方法统计（Chowdhery 等，2022）：每个与词元激活值相乘的权重计 6 FLOPs，前向传播中 2 个，反向传播中 4 个，再加上注意力自身的矩阵乘积。绑定的输出矩阵算作这样的权重；嵌入查找不做任何乘法，不算。对每个词元、每一层，分数 $qk^\top$ 花费 $2Td$ FLOPs，对值的加权求和再花 $2Td$，算上反向传播是这个数的三倍，所以
$$
f=6N_{\rm mm}+12LdT.
$$
这就是 `core.py` 中的 `GPT.flops_per_token()`。它统计全部 $T\times T$ 个分数，尽管因果掩码只需要其中一半；它也不统计任何重计算。还有其他统计方法在用。简便的 $6N$（Kaplan 等，2020）不计注意力。FlashAttention-2 的端到端结果按 $6N+12LdT$ 统计，“沿用 Megatron-LM 的做法”，并指出在因果掩码下，有理由把第二项减半（Dao，2023）。Karpathy 的 llm.c 在 2024 年 6 月 5 日之前按 $6N+12LdT$ 统计，此后按 $6N+6LdT$。这些都没有错，但不注明统计方法的 MFU 毫无意义。

PaLM 还区分了两种利用率。**硬件浮点运算利用率**（hardware FLOPs utilisation，HFU）统计芯片执行的每一次浮点运算，包括为激活检查点而重复的前向传播（见第三节）。MFU 只统计模型需要的运算，所以额外的工作无法提高它。PaLM 540B 达到了 46.2% 的 MFU 和 57.8% 的 HFU。`torch.utils.flop_counter.FlopCounterMode` 统计的是硬件 FLOPs。作为上下文管理器使用时，它能看到运行的每个算子，并根据形状，用公式累加矩阵乘积和注意力 kernel 的 FLOPs；其他算子一律计为零。对本项目的默认模型，它统计出每词元 12,025,856 FLOPs，而公式给出 11,894,784，多 1.1%，因为融合注意力 kernel 在反向传播中重新计算分数，而不是把它们存下来。换用显式注意力，计数器与公式完全一致。对 124M 模型两者也一致：这个模型是在 PyTorch 的 **meta 设备**（meta device）上统计的，meta 设备只跟踪形状，不做任何计算，并走注意力的显式路径：每词元 854,654,976 FLOPs。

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
Karpathy 用 llm.c 复现 GPT-2 small 的报告（2024 年 5 月 28 日）展示了一块 A100 40GB PCIe GPU 上的训练日志：第 80 步处理一个 524,288 个词元的 batch，用时 2,950.68 ms，日志显示 MFU 为 49.0%。这相当于每秒 177,684 个词元，对照 A100 的 312 TFLOP/s，同一步在四种统计方法下为：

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

MFU 说明损失了多少；**性能剖析**（profile）说明损失在哪里。`torch.profiler` 记录一步在 CPU 上运行的每个算子，加上 `ProfilerActivity.CUDA` 时还记录每个 GPU kernel，并写出一条可用 Perfetto 查看的时间线。在本机的 CPU 上，对默认模型一步所做的一次性能剖析显示：约 55% 的时间花在矩阵乘积上，约 16% 花在 8,192 个词元的词表上的 log-softmax 及其反向传播上，6% 花在注意力上；其余大部分是逐元素运算。在 GPU 上，要找的是 [AI 系统，模块 6](../ai-systems/module_06_ZH.html#mfu) 列出的那些现象：kernel 之间的空隙、大量小的逐元素 kernel，以及 GPU 闲着等主机跟上。本项目的 `train_step` 让主机等待得比必要的多。每个微批量中的 `ce.item()` 和 `clip_gradients` 中对每个梯度调用的 `float()`，都要把一个数复制到主机，而主机必须先等 GPU 完成排在它前面的全部工作；对 124M 模型的 110 个参数张量，这就是每步 110 次等待，外加每个微批量一次。在 CPU 上，它们几乎不花时间；在 GPU 上，每一次都会排空 kernel 队列，GPU 随之空闲，直到主机把下一个 kernel 放入队列。动手计算之后的基准测试工具所用的训练步去掉了这些等待：它把损失留在设备上，并用 PyTorch 的 `clip_grad_norm_` 裁剪梯度，范数也在设备上计算。

## 精度与融合 kernel {#kernels}

**自动混合精度**（autocast）在 `torch.autocast` 区域内让选定的运算以 bf16 运行，其余运算不动。PyTorch 2.16 的文档按设备列出了这些运算。在 CPU 上，矩阵乘积（`mm`、`bmm`、`addmm`、`matmul`、`linear`）和卷积以 bf16 运行，`scaled_dot_product_attention` 也是；各种损失，包括 `cross_entropy`，以 float32 运行。在 CUDA 上，低精度列表包括矩阵乘积和卷积，float32 列表除损失之外，还有 `softmax`、`log_softmax`、`layer_norm`、`sum`、`exp` 和 `pow` 等。其他运算都按输入的类型运行。在本项目的模型中，正如动手计算的第五部分所打印的：

- 权重保持 float32；自动混合精度在每个区域内把每个权重转换为 bf16 一次，并缓存这份副本；
- 残差流保持 float32，因为嵌入查找不在任何一个列表上，而把块的 bf16 输出加到 float32 的残差流上，会把和提升为 float32，所以归一化也以 float32 运行；
- 查询、键、值和注意力输出、SwiGLU 的激活值以及 logits 是 bf16；RoPE 的 float32 表把旋转后的查询和键提升为 float32，注意力再把它们转换回来；
- 损失是 float32：`lm_loss` 把 logits 转换为 float32，何况交叉熵本来就在 float32 列表上；
- 权重的梯度是 float32，AdamW 的矩估计也保持 float32，所以[基础模型与预训练，模块 12](../llm/module_12_ZH.html#memory) 中每个参数 16 字节的开销依然存在。

bf16 保留了 float32 的指数范围，所以与 fp16 不同，它不需要损失缩放。文档要求自动混合精度包住前向传播和损失，而不包住反向传播；反向传播中的每个运算会沿用它在前向传播中的类型。`train_step` 只包住模型，在区域之外以 float32 计算损失。在默认模型上，自动混合精度使初始化时的损失在小数点后第四位上变化，使梯度变化其范数的 0.6%，20 步之后使留出（held-out）损失变化 0.001 奈特。它的速度来自 bf16 矩阵运算单元：GPU 的张量核心（tensor core；[AI 系统，模块 4](../ai-systems/module_04_ZH.html#execution)），或者本机 CPU 的 AMX 单元；借助后者，自动混合精度让默认模型一步的速度变为原来的 1.0 到 1.2 倍，让宽度为 384 的模型变为 2.2 倍。在没有 bf16 单元的 CPU 上，它通常比 float32 还慢。自动混合精度节省的内存比它的两个字节所暗示的要少，原因在第三节中统计。

`F.scaled_dot_product_attention` 计算 $\mathrm{softmax}(qk^\top/\sqrt{d_h}+M)\,v$，其中 $M$ 是因果掩码，并根据设备和输入选择一个 kernel：在 CUDA 上是 FlashAttention-2、内存高效注意力（memory-efficient attention）或 cuDNN 的注意力；在 CPU 上是它自己的 flash-attention kernel；这些都不可用时，退回 C++ 写的显式实现，`torch.nn.attention.sdpa_kernel(SDPBackend.MATH)` 可以强制使用它。融合 kernel 从不把 $T\times T$ 的概率写入内存。它借助在线 softmax，让键和值一块一块地流过快速的片上内存，为每个查询保留一个对数归一化项（log-normaliser），并在反向传播中重新计算分数（[AI 系统，模块 5](../ai-systems/module_05_ZH.html#flash)）。它计算的是同一个函数：动手计算把它与公式对照，在 float64 下误差在 $10^{-12}$ 以内，在 float32 下在 $10^{-5}$ 以内，其中两个键值头服务四个查询头（`enable_gqa=True`）。它节省的内存随上下文增长，因为显式版本在每一层为每个词元保留 $h\times T$ 个概率：对 $T=1{,}024$ 的 124M 模型，在 float32 下是 49,152 字节（见第三节）。在 GPU 上，收益很大。FlashAttention-2 训练一个 GPT-3 结构、27 亿参数、上下文为 8,192 个词元的模型，按 $6N+12LdT$ 统计，每块 A100 达到 225 TFLOP/s，即 72% 的 MFU；第一版 FlashAttention 为 175，不用 FlashAttention 为 80（Dao，2023）。在 H100 上，FlashAttention-2 在注意力中只达到峰值的 35%；为 H100 的新指令编写的 FlashAttention-3 在 FP16 下最高达到 740 TFLOP/s，即 75%（Shah 等，2024）。

::: example GPT-2 small 的三种实现
Dao 等（2022）在八块 A100 GPU 上以 1,024 个词元的上下文训练 GPT-2 small，用混合精度训练 400,000 步，每步 512 个序列，同一个模型用了三种实现。Hugging Face 的实现用了 9.5 天，Megatron-LM 的用了 4.7 天，他们自己用 FlashAttention 的实现用了 2.7 天，都达到相同的困惑度。2.7 天训练 2,097 亿个词元，相当于每块 GPU 每秒约 112,000 个词元。按本系列的每词元 854,654,976 FLOPs（误差在 0.03% 以内：Hugging Face 的词表有 50,257 行）和 312 TFLOP/s 计算，这约为 31% 的 MFU，Megatron-LM 约为 18%，Hugging Face 为 9%。两年后，llm.c 以约 60% 的 MFU 运行同一个模型。天数四舍五入到十分之一，所以这些利用率的精度约为其数值的 2%。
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

`torch.compile(model)` 分三个阶段把 eager 模式的 PyTorch 变成融合 kernel（Ansel 等，2024）。TorchDynamo 在 `forward` 运行时读取它的 Python 字节码，把张量运算捕获成一张图；遇到无法捕获的东西，即**图中断**（graph break），就把那一段交还给 Python，再开始一张新图。AOTAutograd 把反向传播和前向传播一起追踪，再拆分这张联合图；它为 Inductor 准备的默认划分器（partitioner）决定哪些前向值要保存、哪些要重计算，廉价的逐元素运算的结果会被重计算，用其源代码的话说，这“有助于在内存带宽与计算之间权衡”。随后 TorchInductor 生成代码，在 GPU 上是 Triton kernel，在 CPU 上是带 OpenMP 的 C++，并把一串串逐元素运算融合成单个 kernel，每个张量只读写一次：RMSNorm、RoPE、SiLU 及其乘积、残差相加（[AI 系统，模块 5](../ai-systems/module_05_ZH.html#fusion)）。这类工作的 FLOPs 很少，耗时却很多：A100 做 bf16 矩阵乘法能达到 312 TFLOP/s，做其他 float32 运算却只有 19.5（Dao，2023），而逐元素 kernel 要等内存。大型矩阵乘积仍交给厂商的库，除非用 `mode="max-autotune"` 为它们调优模板；`mode="reduce-overhead"` 把一步的 kernel 作为 CUDA graph 重放，以减少 Python 的开销，文档建议在 batch 较小时使用。

```python norun
model = torch.compile(GPT(cfg))   # returns at once: nothing is compiled yet
loss = lm_loss(model(x), y)[0]    # the first call captures the graph, then generates and compiles kernels
loss.backward()                   # the backward graph, traced ahead by AOTAutograd, compiles now
# TORCH_LOGS="graph_breaks,recompiles" python train.py   says where and why Dynamo fell back or recompiled
```

第一次调用要为编译付出代价。在本机的 CPU 上，编译默认模型的训练步，冷缓存时用了 26 到 39 s，热缓存时用了 1.6 s，之后的步快了 7% 到 10%。40 步之后，编译后模型的损失与 eager 模式的损失在打印出的每一位上都一致，但权重在最后几个比特上有差异，因为编译改变了运算的顺序。所以本页检验的运行不做编译。要拿编译后的模型与 eager 模式对照，并设定容差，就像动手计算检验它确实运行的那些手段一样。

优化器的一步是对每个参数的逐元素工作。PyTorch 的 AdamW 有三种实现。for 循环实现对每个参数张量执行八个逐元素运算，每个运算一个 kernel：权重衰减、一阶矩、分两次运算的二阶矩、开平方、除法、加上 $\epsilon$，以及更新。`foreach=True` 对所有张量组成的列表把每个运算各执行一次：搬运的字节相同，启动次数更少。`fused=True` 一遍完成整个更新，PyTorch 的文档称之为既是纵向融合也是横向融合，并预计它最快。PyTorch 2.16 在所有张量都在 CUDA 上时默认使用 `foreach`，否则（包括在 CPU 上）默认使用 for 循环实现；CUDA、CPU 和其他设备都有融合 kernel。动手计算检验了融合更新在三步之后与默认实现相差在 $10^{-6}$ 以内；它并非逐位一致。

::: example 融合 AdamW 能省下什么
在 float32 下，for 循环实现的八个 kernel 每个参数读写 $8+12+8+12+8+8+8+16=80$ 字节，每个 kernel 都让自己的张量在内存中流过一遍；不做权重衰减时为 72 字节。一遍融合的更新读取权重、梯度和两个矩估计，写回其中三个：28 字节。124M 模型有 84,934,656 个做权重衰减的权重和 38,652,672 个不做衰减的权重（绑定的嵌入和增益），所以未融合的更新搬运 9.58 GB，融合的更新搬运 3.46 GB：按 H100 3.35 TB/s 的显存带宽（Shah 等，2024），分别需要 2.86 ms 和 1.03 ms。在八块 GPU 上、按计划的 40% MFU，模块 9 中 524,288 个词元的一步需要 0.142 s，所以更新在未融合时占一步的 2.0%，融合后占 0.7%。在一块 GPU 上用 $m=8$ 个微批量累积同样的 batch，一步需要 1.133 s，更新只占其中的 0.25% 或 0.09%。步越短，融合优化器就越重要。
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

一个设备的训练内存装着状态（在混合精度下用 AdamW 时每个参数 16 字节），以及**保存的张量**（saved tensors）：前向传播为反向传播保留的东西，与一个微批量的词元数成正比。在 CPU 上，PyTorch 没有峰值内存计数器，但保存的张量可以精确统计。`torch.autograd.graph.saved_tensors_hooks` 会对自动求导（autograd）保存的每个张量调用一个函数，本课的 `saved_bytes` 把它们的大小加起来，每个张量只算一次。这样就排除了状态、临时缓冲区和分配器的碎片，保留了随 batch 增长的那一部分。

::: example 一个块保留什么
统计一个块保存的东西，在 float32 下每个词元共有 $9d+2d_{kv}+4d_{\rm ff}+h+2$ 个数：块的输入；第一个归一化的归一化值（乘增益之前的值，为计算增益的梯度而保留）和它的输出，后者由三个投影保留；注意力 kernel 保留的查询、键、值和输出，以及它的 $h$ 个对数归一化项；改变形状后再次出现的输出，作为 wo 的输入；第二个归一化的输入、归一化值和输出；四个 SwiGLU 张量，即两个投影、SiLU 的输出和门控乘积；以及两个归一化各自的 RMS 倒数。对 124M 模型的块（$d=d_{kv}=768$，$d_{\rm ff}=2{,}048$，$h=12$），这就是 $36d+8d_{kv}+16d_{\rm ff}+4h+8=66{,}616$ 字节，与动手计算的数字相同。在自动混合精度下，两个归一化的输入和归一化值保持 float32，共 $16d$ 字节，其余都是 bf16，其中注意力的输入被转换三次（wq、wk 和 wv 各一次，每份副本都保留），MLP 的输入被转换两次：$32d+4d_{kv}+8d_{\rm ff}+4h+8=44{,}088$ 字节。本系列做计划时所用的估计 $12d+4d_{kv}+6d_{\rm ff}=24{,}576$ 字节（[AI 系列模块 8](../ai/module_08_ZH.html#s8)），按融合实现的保存方式，把每个张量以 bf16 只算一次；eager 模式下的自动混合精度保留的是它的 1.79 倍。换用显式注意力时，kernel 的输出和对数归一化项让位于每个词元 $h\times T$ 个概率，在 float32 下为 $4hT=49{,}152$ 字节，块每个词元保留 112,648 字节，这个数随 $T$ 增长。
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
个序列，这里沿用本系列所用的 Narayanan 等（2021）的记号。`train_step` 把每个微批量的平均损失除以 $m$，所以累加的梯度就是全部 $b\,m$ 个序列上平均损失的梯度。动手计算对此做了检验：四个各含两个序列的微批量，与一次处理八个序列得到的梯度相比，在 float64 下误差在每个梯度最大元素的 $10^{-12}$ 以内，在 float32 下在 $10^{-5}$ 以内，后者的加法顺序不同。这个等式要求每个微批量含有相同数目的目标词元，本项目的固定窗口正是如此；如果有填充或被掩码的目标，就要改为用这一步的总目标数去除累加的词元损失（练习 3.2）。累积不增加运算，但小的微批量可能让 GPU 的矩阵运算单元不那么忙，所以 $b$ 要取放得下的最大值，$m$ 取达到 $B$ 的最小值。在 DDP 下，除最后一个之外的每个微批量都用 `no_sync()` 跳过梯度的全归约（all-reduce），`train_step` 已经这样做了（模块 5）。模块 9 的 124M 计划在八块 GPU 上取 $B=512$、$b=64$、$m=1$；一块 GPU 取 $b=64$、$m=8$ 也能达到同样的 batch，运算量和 GPU 小时数都相同，只是用时为八倍。

**激活检查点**只保留部分张量，通常是每个块的输入，其余的在反向传播时重新计算。`GPTConfig(recompute=True)` 把每个块包在 `torch.utils.checkpoint.checkpoint(..., use_reentrant=False)` 中，本课的 `Recompute` 以同样的方式包装任意子模块。PyTorch 文档推荐的非重入版本，一旦重建出反向传播所需的张量就停止重计算，所以块的最后一个乘积，即与 w2 的乘积，永远不会被重计算。动手计算测量了这笔交易的两边。对默认模型的每个块做激活检查点，保存的张量从 155.2 MiB 减到 71.1 MiB，损失和梯度逐位不变，统计到的 FLOPs 升到每词元 13,533,184，比模型的 11,894,784 高 13.8%；只对 MLP 做检查点，保留 111.2 MiB，多花 7.2%。与不做检查点时统计到的 12,025,856 相比，每词元多了 12.5% 的运算：在硬件 FLOPs 速率不变时，一步要多花 12.5% 的时间，MFU 下降九分之一，而 HFU 保持不变。常说的多花三分之一计算量、即多一次前向传播的经验法则，只对块本身成立；这里的输出层占了一半以上的运算，并不重计算。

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

更精细的选择代价更小。Korthikanti 等（2022）只重计算块中占内存多而运算少的部分，主要是注意力的分数和概率（如今的融合 kernel 根本不存储它们），并把张量并行没有拆分的张量，即归一化前后的那些张量，沿序列维度拆分到各个张量并行的 rank（进程编号）上（序列并行，模块 7）。每一项都使激活内存大约减半，合起来减为五分之一；重计算的开销下降了 90% 以上，一个 5,300 亿参数的模型在 2,240 块 A100 上以 54.2% 的 MFU 训练，而完全重计算时只有 42.1%。PyTorch 的 `create_selective_checkpoint_contexts` 接受一个策略，逐个运算决定保存什么、重计算什么；只对部分块做检查点是它的粗粒度版本。Chen 等（2016）证明，以大约 $\sqrt L$ 层为一段做检查点，所需内存与 $\sqrt L$ 成正比，代价是多一次前向传播。只在内存逼迫时才做检查点，并先看看剩下的是什么：对每个块都做检查点时，默认模型的 71.1 MiB 中有 64 MiB 是损失的对数概率，而分块或融合的交叉熵从不完整地保存它们（[AI 系列模块 8](../ai/module_08_ZH.html#s8)）。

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

torch.set_num_threads(1)   # float results can depend on the thread count; one thread reproduces anywhere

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
    Needs tokenizers 0.23: version 1.0 has no trainer."""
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
        """Normal(0, 0.02) matrices and embeddings; the two projections per block that write into the
        residual stream get 0.02 / sqrt(2L), so the stream's variance does not grow with depth (GPT-2).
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
    which keeps the softmax's log-normaliser near 0. Returns (loss to minimise, cross-entropy)."""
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
    position, with the logits divided by the temperature and, if top_k is set, only the top_k likeliest."""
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
    min_lr_ratio: float = 0.0   # the final learning rate as a share of lr
    weight_decay: float = 0.1
    beta1: float = 0.9
    beta2: float = 0.95
    clip: float = 1.0           # 0: no clipping (the gradient norm is still measured)
    z_loss: float = 0.0
    bf16: bool = False          # bfloat16 autocast for the forward pass
    fused: bool = False         # new in Module 3: AdamW's whole update in one fused kernel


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
    at every step, while a row learns only when its token appears, so decay would erode rare tokens.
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
    seconds since start; the update ratio is measured on logging steps only. Printed lines hold only
    reproducible numbers; timings vary from run to run and machine to machine."""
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
    per token, and bits per byte (total bits over the bytes of text the targets stand for), which
    does not depend on the tokenizer. max_windows=None scores the whole split."""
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
    """Everything a resumed run needs to continue exactly: weights, optimiser moments, the step (which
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

统计结果与各个示例完全吻合，精确到最后一次浮点运算和最后一个字节。本不该改变任何东西的手段，除舍入误差外确实什么也没改变：累积在舍入误差范围内一致，激活检查点逐位一致，融合 AdamW 在 $10^{-6}$ 以内一致，但并非逐位一致。bf16 确实改变了数值：梯度变化其范数的 0.6%，20 步之后留出损失变化 0.001 奈特，这是一条不同的轨迹，而不是更差的轨迹。运行得越久，两者偏离得越远，所以比较 bf16 与 float32 要看损失，而不是看权重。在每个手段下，为反向传播保留的最大单项都是输出层 64 MiB 的 float32 对数概率。

下面的基准测试工具测量本页检验的运行测不了的东西：每秒词元数、MFU，以及在 GPU 上的峰值内存，取预热之后完整训练步的中位数，还可以选择把性能剖析写成时间线。它的训练步是去掉了主机等待的 `train_step`。它需要动手计算中的代码。按原样，它在一块 H100 上运行带有本课全部手段的 124M 模型；改成 `device = torch.device("cpu")` 并填入你的 CPU 的峰值，它就能在 CPU 上运行，本页只在 CPU 上运行过它。在 GPU 上能期待什么，已发表的运行给出了答案：llm.c 的 GPT-2 small 在 A100 上约为 60% 的 MFU，而模块 9 按 H100 上的 40% 做计划。一次只打开一个手段，留下在你的设备上有帮助的那些。

```python norun
import time

import torch
from torch.profiler import ProfilerActivity, profile


def fast_step(model, opt, loader, tc, step, device):
    """train_step without the host's waits: the loss stays on the device until it is read, and PyTorch's
    clip_grad_norm_ replaces clip_gradients, whose float() for every tensor waits for the GPU."""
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
    sync = torch.cuda.synchronize if device.type == "cuda" else (lambda: None)
    for step in range(warmup):                 # compilation, memory allocation, first-call costs
        fast_step(model, opt, loader, tc, step, device)
    sync()
    times = []
    for step in range(warmup, warmup + steps):
        start = time.perf_counter()
        fast_step(model, opt, loader, tc, step, device)
        sync()                                 # wait for the GPU before reading the clock
        times.append(time.perf_counter() - start)
    seconds = sorted(times)[len(times) // 2]
    tokens = tc.batch_size * tc.accum * model.cfg.context
    print(f"median step {seconds * 1e3:.1f} ms: {tokens / seconds:,.0f} tokens/s, "
          f"MFU {tokens * model.flops_per_token() / seconds / peak:.1%}")
    if device.type == "cuda":
        print(f"peak memory {torch.cuda.max_memory_allocated() / 2**30:.2f} GiB")
    if trace:
        activities = [ProfilerActivity.CPU] + ([ProfilerActivity.CUDA] if device.type == "cuda" else [])
        with profile(activities=activities) as prof:
            for step in range(3):
                fast_step(model, opt, loader, tc, step, device)
            sync()
        key = "self_device_time_total" if device.type == "cuda" else "self_cpu_time_total"
        print(prof.key_averages().table(sort_by=key, row_limit=12))
        prof.export_chrome_trace(trace)        # the timeline: open it in Perfetto


# The 124M model with this lesson's levers on one H100 (989 TFLOP/s dense bf16). With b = 64 and m = 8 a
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

(c) 先统计所有微批量的目标数，把词元损失相加，再除以总数。在 DDP 下，要在反向传播之前对各 rank 的计数做 all-reduce，否则每个 rank 会按自己的计数给它的词元加权。
```python norun
def accumulate(model, batches):                  # m pairs (x, y), targets -100 where masked
    tokens = sum(int((y != -100).sum()) for _, y in batches)   # under DDP: all-reduce this count
    for x, y in batches:
        logits = model(x).float()
        loss = F.cross_entropy(logits.flatten(0, 1), y.flatten(), ignore_index=-100, reduction="sum")
        (loss / tokens).backward()
```
(d) 累加的梯度是平均梯度的 $m$ 倍，所以这一步记录的范数是 2.4，以 1.0 为阈值的裁剪把它乘以 $1/2.4$，而真实范数 0.3 本应保持原样。AdamW 要除以其二阶矩的平方根，所以几乎察觉不到一个常数因子，这正是这个错误可能不被发现的原因。但现在只要真实范数超过 $1/8$，裁剪就会起作用，在典型的运行中这是大多数步；而且记录下来的每个梯度范数都大了 8 倍。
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
在一块 80 GB 的 H100 上为 124M 模型（$L=12$，$d=768$，$d_{\rm ff}=2{,}048$，$h=12$，$V=50{,}304$，$T=1{,}024$，$N=123{,}587{,}328$）做计划，训练方式与本项目相同：eager 模式的 PyTorch，bf16 自动混合精度，float32 权重。使用动手计算中每词元每层 44,088 字节的数字、损失的 float32 对数概率（每词元 $4V$ 字节；忽略最终归一化和输出层的输入，它们不到 1%）、每个参数 16 字节的状态外加 2 字节的权重 bf16 副本，以及模块 9 的 72 GB 上限。(a) 不做检查点时，最大的微批量是多少？对每个块都做检查点，保留每个块的 float32 输入，并在反向传播时一次只保留一个块的张量，这时又是多少？(b) 两种情况下，各取 2 的幂作为 $b$ 和 $m$，使 $B=512$。(c) 两种情况都计入融合注意力的重计算，激活检查点每词元多执行多少 FLOPs？如果 GPU 保持相同的硬件 FLOPs 速率，40% 的 MFU 会变成多少？(d) 124M 的运行该做激活检查点吗？
::: solution
(a) 不做检查点时，一个词元保留 $12\times44{,}088+4\times50{,}304=529{,}056+201{,}216=730{,}272$ 字节，每个序列 0.748 GB。状态和副本占 $18\times123{,}587{,}328$ 字节，即 2.22 GB，剩下 69.78 GB：可容纳 93 个序列。模块 9 按每层 $12d+4d_{kv}+6d_{\rm ff}$ 估计，允许 137 个。做检查点时，一个词元保留 $12\times4\times768=36{,}864$ 字节的块输入和 201,216 字节的对数概率，以及一个块在重计算时的 44,088 字节：共 282,168 字节，每个序列 0.289 GB，所以可容纳 241 个序列。

(b) 不做检查点时 $b=64$、$m=8$；做检查点时 $b=128$、$m=4$。

(c) 不做检查点时，一个词元执行 $854{,}654{,}976+2LdT=873{,}529{,}344$ FLOPs，第二项是融合 kernel 重新计算的分数。激活检查点再加 169,869,312：共 1,043,398,656，多 19.4%。在硬件 FLOPs 速率不变时，一步要多花 19.4% 的时间，MFU 从 40% 降到 33.5%。

(d) 不该。64 的微批量已经让每个矩阵乘积有 $64\times1{,}024=65{,}536$ 行，llm.c 在 A100 上用这个微批量达到了约 60% 的 MFU，所以更大的微批量收益甚微，而激活检查点会让运行速度损失约六分之一。对数概率是更好的目标：不做检查点时它占一个序列保存字节数的 28%，做检查点时占 71%，每个序列 206 MB，而分块计算的损失从不完整地保存它们。只有在别的办法都放不下一个有用的微批量时，激活检查点才划算，比如长上下文下的更大模型。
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
- [x] 这个 kernel 在反向传播中重新计算注意力分数，而计数器统计的是实际运行的 FLOPs
- [ ] 计数器还统计了逐元素运算
> 差值为每词元 $2LdT=131{,}072$ FLOPs：这是硬件 FLOPs，MFU 不计入。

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
