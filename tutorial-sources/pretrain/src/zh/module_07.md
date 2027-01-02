---
title: 张量、流水线与上下文并行
part: 2
minutes: 95
needs: 本系列模块 5 和 6；[基础模型与预训练，模块 12](../llm/module_12_ZH.html) 和 [19](../llm/module_19_ZH.html)；了解 [AI 系统，模块 7](../ai-systems/module_07_ZH.html) 和 [8](../ai-systems/module_08_ZH.html) 的内容会有帮助
lead: 把一层、层的堆叠和序列分到多个设备上，逐一对照未拆分的模型检查每种拆分，再把它们组合成适用于数千块 GPU 的并行布局。
goals:
  - 用 PyTorch 的 DTensor 计划按列和按行拆分一个块的矩阵，数出每个微批量的四次 all-reduce，并说明为什么张量并行留在节点内部
  - 用 GPipe、1F1B 和交错 1F1B 调度流水线，并推导出气泡占一步的 $(p-1)/(m+p-1)$：以 Llama 3 405B 的 16 个流水线 rank、假设每步 16 个微批量为例在不交错时为 48.4%，每块 GPU 八个分块时为 10.5%
  - 像 Llama 3、Megatron-LM 和 TorchTitan 所配置的那样，把张量并行、上下文并行、流水线并行和数据并行组合成适用于 16,384 块 GPU 的并行布局，并统计每个维度每步发送多少数据
---

模块 5 的数据并行（data parallelism）让每块 GPU 持有整个模型和 batch 的一部分；模块 6 的全分片数据并行（FSDP）把模型的状态分片，但仍然在每块 GPU 上运行每一层，处理的是完整的序列。当一层的矩阵、一个微批量（micro-batch）的激活值或一个长序列放不进一块 GPU，或者全局 batch 无法随 GPU 数量一起增长时，两者的扩展都可能受限。这时必须拆分工作本身：把每个矩阵分到多块 GPU 上，即**张量并行**（tensor parallelism）；把层的堆叠分成若干阶段，即**流水线并行**（pipeline parallelism）；或者把每个序列切成几部分，即**上下文并行**（context parallelism）。每种拆分通信的内容不同，频率也不同，这决定了它可以在集群中的什么位置运行。Llama 3 405B 在 16,384 块 GPU 上把这三种拆分与 FSDP 结合使用（[基础模型与预训练，模块 12](../llm/module_12_ZH.html#bill) 介绍了这四种并行方式）。本课用 PyTorch 2.16 在 CPU 进程上对照未拆分的模型检验张量并行和流水线并行，统计集合通信与点对点消息的数据量，模拟流水线的空闲时间，再用公式分析上下文并行。

## 拆分一层 {#tensor}

一个线性层计算 $Y=XA$。把 $A$ 按列分到 $t$ 块 GPU 上，$A=[A_1,\dots,A_t]$，并把完整的输入交给每块 GPU：GPU $i$ 计算 $Y_i=XA_i$，即它那一份输出特征，无需与其他 GPU 通信。这是**列并行**（column-parallel）层。逐元素作用的函数，例如 SiLU 以及 SwiGLU 两个分支的乘积，只用每块 GPU 自己的列就能计算，前提是门控矩阵 $w_1$ 和上投影 $w_3$ 在相同的隐藏单元处拆分。下一层 $Z=YB$ 相应地按行拆分，$B=[B_1;\dots;B_t]$：GPU $i$ 计算部分和 $Y_iB_i$，而 $Z=\sum_iY_iB_i$ 需要一次**全归约**（all-reduce）。这是**行并行**（row-parallel）层。[Shoeybi 等（2019）](https://arxiv.org/abs/1909.08053)用这两种层搭建了 Megatron-LM 的 Transformer。在 MLP 中，$w_1$ 和 $w_3$ 是列并行的，$w_2$ 是行并行的。在注意力中，查询、键和值投影是列并行的，这让每块 GPU 得到完整的头，所以这种布局要求查询头数和键值头数都能被 $t$ 整除。这样，注意力本身在本地计算，输出投影 $w_o$ 是行并行的。

因此，一个块在前向传播中做两次 all-reduce，分别在 $w_o$ 和 $w_2$ 之后（Megatron 的算子 $g$）。在反向传播中，每个子层输入的梯度是各列分片对输入梯度贡献之和，所以它也要做 all-reduce（Megatron 的 $f$）：每个块每个微批量四次 all-reduce，每次针对一个含 $b\,T\,d$ 个值的张量。环形（ring）all-reduce 让每块 GPU 发送张量的 $2(t-1)/t$（[AI 系统，模块 7](../ai-systems/module_07_ZH.html#collectives)），所以每块 GPU 每个块每个微批量发送
$$
8\,b\,T\,d\,\tfrac{t-1}{t}
$$
个值（[Narayanan 等，2021](https://arxiv.org/abs/2104.04473)）。拆分后各矩阵的权重、梯度和优化器状态都除以 $t$；归一化层是复制的，嵌入和输出层也是，除非把它们也拆分（见下文）。通信量在并行度固定时随词元（token）数和宽度增长；在基本的实现中，下一个矩阵乘积要等待每次的结果，所以这些通信一点也没有被隐藏。这就是张量并行留在节点内部的原因：在 NVLink 上，每块 GPU 每个方向约 450 GB/s，而在节点之间的网络上，每块 GPU 约 50 GB/s（[AI 系统，模块 7](../ai-systems/module_07_ZH.html#links)）。Narayanan 等给出的规则是：张量并行的规模最多到一台服务器中的 GPU 数，再往上就跨服务器使用流水线并行。模块 9 估算，对于宽度为 2,048 的 1B 模型，若通信与计算不重叠，节点内的 4 路张量并行会让每个微批量在纯计算时间的基础上多花 25.2% 的时间。并行度固定时，这个比例随宽度增大而下降，因为一层的运算量随 $d^2$ 增长，而通信量随 $d$ 增长，正如下面的例题所示。Megatron-LM 的 `--tp-comm-overlap` 和 TorchTitan 论文中的异步张量并行（Liang 等，2024）把一部分通信与矩阵乘积重叠（overlap）起来。

::: example Llama 3 70B 一层的张量并行代价
TorchTitan 为 Llama 3 70B 给出的配方用 8 路张量并行拆分它。一层有 $d=8{,}192$，8 个宽度为 128 的键值头，所以 $d_{kv}=1{,}024$，以及 $d_{\rm ff}=28{,}672$：共 $2d^2+2d\,d_{kv}+3d\,d_{\rm ff}=855{,}638{,}016$ 个参与乘法的权重。在 $T=8{,}192$ 时，按完整方阵估算稠密注意力，一个词元在这一层的前向和反向传播共花费 $6\times855{,}638{,}016+12dT=5{,}939{,}134{,}464$ FLOPs，8 块 GPU 每块 742,391,808。以 H100 的 989 TFLOP/s 的 40% 计，一个 8,192 个词元的序列每层需要 15.37 ms。它的四次 all-reduce 让每块 GPU 发送 $8\times8{,}192\times8{,}192\times\tfrac78$ 个 2 字节的值，即 939,524,096 字节：在 NVLink 上需要 2.088 ms，是计算时间的 13.6%；而在 50 GB/s 的网络上需要 18.79 ms，是计算时间的 122%。吞吐量和带宽固定且忽略延迟时，这个比例与微批量大小无关：在节点内部，通信的代价约为计算的七分之一；跨节点时，则比计算本身还多。
```check
d70_, kv70_, ff70_, T70_, t70_ = 8192, 1024, 28672, 8192, 8
same(8192//64*8, kv70_)
P70_ = 2*d70_**2 + 2*d70_*kv70_ + 3*d70_*ff70_
same(P70_, 855638016)
f70_ = 6*P70_ + 12*d70_*T70_
same(f70_, 5939134464)
same(f70_/t70_, 742391808)
rate_ = Rational(4, 10)*989*10**12
comp70_ = T70_*Rational(f70_, t70_)/rate_
rounds(comp70_*1000, "15.37")
bytes70_ = 8*T70_*d70_*Rational(t70_ - 1, t70_)*2
same(bytes70_, 939524096)
rounds(bytes70_/(450*10**9)*1000, "2.088")
rounds(bytes70_/(450*10**9)/comp70_*100, "13.6")
rounds(bytes70_/(50*10**9)*1000, "18.79")
rounds(bytes70_/(50*10**9)/comp70_*100, "122")
rounds(comp70_/(bytes70_/(450*10**9)), "7.4")
f1b_ = 7538737152                                # Module 9: the 1B model's FLOPs per token
tp1b_ = 4*22*2*Rational(3, 4)*16*2048*2048*2      # a micro-batch of 16 sequences, 4-way, in bf16
rounds(tp1b_/(450*10**9)/(16*2048*f1b_/(4*rate_))*100, "25.2")
```
:::

PyTorch 在 **DTensor** 之上构建这些拆分。DTensor 是分布在由 rank（进程编号）组成的**设备网格**（device mesh）上的张量，网格的每个维度对应一种**放置方式**（placement）：`Shard(dim)`，沿某个维度拆分；`Replicate()`，每个 rank 上一份完整的副本；或者 `Partial()`，尚待相加的部分和。`parallelize_module(module, mesh, plan)` 接受一个计划，它把子模块的名字映射到并行风格。`ColwiseParallel()` 按输出特征对 `nn.Linear` 的权重分片，即对其 (out, in) 矩阵做 `Shard(0)`，它接受复制的输入，返回在最后一个维度上分片的输出；`RowwiseParallel()` 按输入特征对权重分片，并用一次 all-reduce 把它的部分输出变成复制的输出。本项目的 `Attention` 本来就允许这样做：查询、键和值投影是分开的，而 `view(B, T, -1, head_dim)` 会推断出每个 rank 的头数。动手计算中的 `tensor_parallel` 包含三种计划。第一种逐个标注每个矩阵，在四个块的一次前向和反向传播中数出 28 次 all-reduce，每个块七次而不是四次：在反向传播中，$w_q$、$w_k$ 和 $w_v$ 各自对共享输入的梯度做 all-reduce，$w_1$ 和 $w_3$ 也各做各的。第二种给每个子层加上 `PrepareModuleInput`，它在各个投影使用输入之前，先把输入变成一个复制的 DTensor；于是它们的部分梯度先相加，只做一次 all-reduce，次数降到 Megatron 的 16 次。也可以把查询、键、值三个投影融合成一个矩阵，把 MLP 的两个输入投影融合成另一个矩阵。只要各 rank 的分片彼此匹配，也能分别共享归约。

仅仅这样，组内每块 GPU 仍然持有每个归一化层的输入、残差相加和各子层输入的完整 $b\times T\times d$ 张量：在模块 9 估计的每层每词元保存 $12d+4d_{kv}+6d_{\rm ff}$ 字节中，这就是张量并行不拆分的 $8d$。**序列并行**（sequence parallelism，[Korthikanti 等，2022](https://arxiv.org/abs/2205.05198)）改为沿序列拆分这些区域。$w_o$ 和 $w_2$ 之后的每次 all-reduce 变成一次 **reduce-scatter**，它让每块 GPU 只得到自己那份词元上的和；每个子层之前的一次 **all-gather** 再把完整的序列拼回来：每个块在前向和反向传播中共四次 all-gather 和四次 reduce-scatter。由于环形 all-reduce 就是一次 reduce-scatter 加上随后的一次 all-gather，字节数不变，若用完就释放完整输入、需要时再收集，每层保存的激活值估计量就除以 $t$。即时执行可能会保留一部分完整输入。动手计算的第三种计划就是 TorchTitan 论文（Liang 等，2024）中的那一种：归一化层用 `SequenceParallel()`，用 `RowwiseParallel(output_layouts=Shard(1))` 做 reduce-scatter，用从 `Shard(1)` 到 `Replicate()` 的 `PrepareModuleInput` 做 all-gather，嵌入按行拆分、其输出按词元拆分，输出层按列拆分、其 logits 按词表拆分。然后交叉熵在 `loss_parallel()` 下直接作用于这些拆分的 logits。如果改为把 logits 聚集起来，就要搬运 $b\,T\,V$ 个值；Shoeybi 等正是出于这个原因把输出层与损失融合，这样本例每次归约只需传递 $b\times T$ 个数。PyTorch 的文档列出 `nn.LayerNorm`、`nn.Dropout` 和一个用 Python 写的 RMSNorm 可以用于 `SequenceParallel`；本项目的 `nn.RMSNorm` 也可以，动手计算的损失表明了这一点。归一化层的增益是复制的，它们得到 `Partial` 梯度，在计算全局范数平方或更新参数前，需要把它们加起来，每个增益 $d$ 个数。这些归约不在前向和反向传播的计数范围内。TorchTitan 默认在开启张量并行时同时开启序列并行（`enable_sequence_parallel=True`）。

::: example 数一数各计划的消息
动手计算的模型有 $L=4$ 个宽度为 $d=64$ 的块，两个 rank 共同处理同一个由 $b=16$ 个序列、每个 $T=64$ 个词元组成的 batch；一个 float32 的残差张量为 $16\times64\times64\times4=262{,}144$ 字节。Megatron 的计划对它做 $4L=16$ 次 all-reduce，共 4,194,304 字节；逐个标注每个矩阵则需要 $7L=28$ 次，共 7,340,032 字节。序列并行对它各做 $4L+2=18$ 次 all-gather 和 reduce-scatter：16 次在块中，一次在嵌入处，一次在输出层处，而 Megatron 的计划让这两层在每个 rank 上保持完整。损失又增加三次 all-reduce，每次 $b\,T=1{,}024$ 个数、4,096 字节：logits 的最大值、减去最大值后各项指数的和，以及目标词元的对数概率。环形 all-gather 或 reduce-scatter 让每个 rank 发送其张量的 $(t-1)/t$，all-reduce 则是 $2(t-1)/t$，所以在 $t=2$ 时，每个 rank 在 Megatron 的计划下发送 4,194,304 字节，在序列并行下发送 4,730,880 字节；差额来自嵌入、输出层和损失。把这些也拆分之后，rank 0 的参数量接近减半，为 1,245,760 个中的 623,168 个，而在 Megatron 的计划下是 1,147,456 个。
```check
x_ = 16*64*64*4
same(x_, 262144)
same(4*4*x_, 4194304)
same(7*4*x_, 7340032)
same((4*4 + 2)*x_, 4718592)
same(16*64*4, 4096)
same(3*4096, 12288)
same(2*Rational(1, 2)*4*4*x_, 4194304)
same(Rational(1, 2)*2*(4*4 + 2)*x_ + 2*Rational(1, 2)*3*4096, 4730880)
blocks_ = 4*(2*64**2 + 2*64*32 + 3*64*192)
same(32*ceiling(Rational(8*64, 3*32)), 192)
same(blocks_ + 2*8192*64 + 9*64, 1245760)
same(blocks_/2 + 2*8192*64 + 9*64, 1147456)
same(blocks_/2 + 8192*64 + 9*64, 623168)
same(4*4*64*64*4, 262144)
same(2*2 - 1, 3)
same(Rational(2 - 1, 4 + 2 - 1), Rational(1, 5))
same((1245760 - 9*64)/4 + 9*64/2, 311584)
```
:::

## 拆分层的堆叠和序列 {#pipeline}

流水线并行给 $p$ 块 GPU 中的每一块分配一个**阶段**（stage），即一串连续的层。一个微批量的激活值逐个阶段向前传递，它们的梯度再传回来，都是点对点的：每个微批量在每个边界上每个方向传递 $b\,T\,d$ 个值。与一个阶段的计算相比，这很少，所以各阶段可以位于不同的节点上。当每个阶段内部采用张量并行，且阶段输出有完整副本时，一个阶段的 $t$ 块 GPU 都持有相同的激活值，所以每块 GPU 可以通过自己的网卡发送其中的 $1/t$，接收方节点再通过 NVLink 做 all-gather：每块 GPU 发送 $b\,T\,d/t$，这就是 Narayanan 等的 scatter/gather 优化。流水线的代价是空闲时间。一个阶段要等待它的第一个输入，在一步结束时还要等待最后的梯度；一步以一次**排空**（flush）结束，使每个微批量的梯度都进入同一次优化器步。

**GPipe**（[Huang 等，2019](https://arxiv.org/abs/1811.06965)）先运行全部 $m$ 次前向传播，再运行全部 $m$ 次反向传播。忽略通信，设每个阶段做一次前向传播需要 $t_f$，做一次反向传播需要 $t_b$，那么最后一个阶段要等其他阶段完成 $p-1$ 次前向传播之后才开始，而第一个阶段要比最后一个阶段晚 $p-1$ 次反向传播才结束；在长为 $(m+p-1)(t_f+t_b)$ 的一步中，每个阶段忙碌 $m(t_f+t_b)$。空闲时间占一步时长的比例，即**气泡**（bubble），为
$$
\frac{p-1}{m+p-1},
$$
或者说忙碌时间的 $(p-1)/m$，这是 Narayanan 等、AI 系统和模块 9 所用的形式。它与反向传播需要多长时间无关。GPipe 作者报告，在他们的实验中当 $m\ge4p$ 时气泡可以忽略。每个阶段必须把全部 $m$ 个微批量的反向传播所需的内容一直保留到它们运行为止；GPipe 只保留每个阶段的输入，其余的重新计算。**1F1B**（Narayanan 等称之为 PipeDream-Flush）提早开始反向传播：阶段 $i$（从 0 开始计数）先运行 $\min(p-i-1,m)$ 次前向传播，然后交替进行一次前向传播和一次反向传播，最后完成剩下的反向传播。气泡不变，但阶段 $i$ 现在最多同时持有 $p-i$ 个微批量，从不超过 $p$ 个，所以 $m$ 可以增大，而激活值不随之增长。**交错 1F1B**（interleaved 1F1B）给每块 GPU 分配 $v$ 个较小的层分块（chunk），而不是一整串层，例如在 16 层中，GPU 1 持有第 1–2 层和第 9–10 层，这样一个微批量以更短的步子经过每块 GPU $v$ 次。理想均衡调度下，空闲时间缩短到原来的 $1/v$，占一步时长的比例为：
$$
\frac{p-1}{vm+p-1},
$$
代价是中间 rank 的点对点通信量变为原来的 $v$ 倍。整条流水线的边界数从 $p-1$ 变为 $pv-1$，因此在 $p>1$ 时，总通信量变为原来的 $(pv-1)/(p-1)$ 倍。Narayanan 等的调度要求 $m$ 是 $p$ 的倍数；PyTorch 的 `ScheduleInterleaved1F1B` 放宽了这一要求，Llama 3 则编写了自己的变体，以便自由选择微批量的个数。

::: example Llama 3 405B 的流水线气泡
在 16,384 块 GPU 上，Llama 3 405B 使用 16 个流水线 rank，每个数据并行副本每步处理 16 个 8,192 词元的序列（[Grattafiori 等，2024，表 4](https://arxiv.org/abs/2407.21783)）。如果每个微批量是一个序列（论文没有说明这一点），则 $m=16=p$，普通的 1F1B 会让每一步空闲 $15/31$，即 48.4%。Llama 3 在每块 GPU 上交错 $V$ 个分块，并把气泡写成忙碌时间的 $(p-1)/(V\,m)$；论文没有给出 $V$。论文的描述是：第一个分块只含嵌入，最后一个分块只含输出层和损失；如果嵌入和损失各算一层，这与每个分块一层的情形相符：$126+2=128$ 个分块，每块 GPU $V=8$ 个。若各分块耗时相同，气泡就是忙碌时间的 $15/128=11.7\%$，一步的 $15/143=10.5\%$。按 GPipe 的规则 $m\ge4p$，每条流水线需要 64 个微批量，全局 batch 将是 6,700 万个词元，而不是 1,680 万个。
```check
rounds(Rational(15, 31)*100, "48.4")
same(126 + 2, 16*8)
rounds(Rational(15, 8*16)*100, "11.7")
rounds(Rational(15, 8*16 + 15)*100, "10.5")
same(Rational(15, 8*16 + 15), Rational(15, 8*16)/(1 + Rational(15, 8*16)))
same(4*16, 64)
rounds(64*128*8192/Rational(10**6), "67")
rounds(16*128*8192/Rational(10**6), "16.8")
```
:::

::: widget name=pipeline
逐步查看一条最多 8 个阶段、32 个微批量的流水线，可选 GPipe 或 1F1B，反向传播的耗时可以与前向传播相同，也可以是它的两倍。演示打开时是 GPipe 下的 4 个阶段、8 个微批量：33 个时间单位，气泡为 27.3%，每个阶段在峰值时持有全部 8 个微批量。切换到 1F1B：一步的长度和气泡都不变，各阶段最多持有 4、3、2 和 1 个微批量。再把微批量增加到 32 个，看气泡降到 8.6%；或者把反向传播设为一个单位，可以看到气泡所占的份额不变。与公式一样，这个演示假定各阶段耗时相等、通信不花时间。
:::

PyTorch 的流水线工具接受一个阶段的模块，并在其上运行一个调度。`PipelineStage(module, stage_index, num_stages, device)` 包装每个阶段；`ScheduleGPipe(stage, n_microbatches, loss_fn)` 或 `Schedule1F1B` 在每个 rank 上驱动一个阶段，[`ScheduleInterleaved1F1B(stages, ...)`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/pipelining/schedules.py) 则驱动一组阶段。每个 rank 每步调用一次 `schedule.step()`：第一个阶段传入输入，最后一个阶段传入目标和一个接收每个微批量损失的列表。调度沿第一个维度把 batch 切成微批量，在每个微批量的输出上计算 `loss_fn`，默认把梯度除以 $m$。本例各微批量的词元数相同，且各自计算平均损失，因此得到的是整个 batch 平均损失的梯度。有两件事训练循环必须自己做。梯度裁剪需要所有阶段上的范数，所以动手计算中的 `clip_pipeline` 在缩放之前先对平方和这一个数做 all-reduce。而且提供输入和目标的阶段必须使用相互匹配的 batch，本项目的 `Loader` 在给定相同的随机种子时正是如此。多阶段调度把它的程序保存为 `pipeline_order`，即每个 rank 的一串动作，例如 `0F2`（阶段 0，前向，微批量 2）或 `2B0`；动手计算根据它模拟耗时。PyTorch 2.16 还有一些调度，把每次反向传播拆成计算输入梯度和计算权重梯度的两半，并用权重梯度那一半填充气泡（`ScheduleInterleavedZeroBubble`、`ScheduleZBVZeroBubble`），以及 DeepSeek 的 DualPipe 的一个版本（`ScheduleDualPipeV`）。

第一个阶段持有词元嵌入，最后一个阶段持有输出层。在绑定的嵌入（tied embeddings）下，它们是位于两块 GPU 上的同一个矩阵，每一步都必须在两者之间把它的两个梯度相加。Megatron-LM 就是这样做的：最后一个阶段保存一份嵌入的副本，用第一个阶段的嵌入初始化，每次更新之前，两份副本的梯度在由第一个和最后一个阶段组成的“嵌入组”内做 all-reduce。本例用的 PyTorch 流水线调度不会自动这样做，所以动手计算的模型不绑定嵌入。第一个和最后一个阶段的工作也比其他阶段多，而流水线以最慢阶段的速度运行，所以各框架把一些层从这两个阶段移走：Llama 3 从第一个和最后一个阶段各拿走一层，TorchTitan 的 `pipeline_parallel_first_stage_less_layers` 和 `..._last_stage_less_layers` 默认为 1，Megatron-LM 的 `--account-for-embedding-in-pipeline-split` 和 `--account-for-loss-in-pipeline-split` 把嵌入和损失各算作一层。

::: example 不绑定的代价
本系列的 124M 模型绑定一个 $50{,}304\times768$ 的矩阵，含 38,633,472 个参数。为流水线解除绑定后，它将有 162,220,800 个参数，多 31.3%，这会耗费内存和优化器的工作量，但不改变主要矩阵运算的每词元 FLOPs，因为无论绑定与否，输出层都要做这次乘法。1B 模型的矩阵为 $50{,}304\times2{,}048$，有 103,022,592 个参数，占其 1,071,998,976 个参数的 9.6%；不绑定时，它有 1,175,021,568 个参数。如果按 Megatron-LM 的做法保持绑定，代价是每步在两块 GPU 之间对这个矩阵的梯度做一次 all-reduce。模块 9 的计划不需要流水线，所以两个模型都保持绑定。
```check
same(50304*768, 38633472)
same(123587328 + 38633472, 162220800)
rounds(Rational(38633472, 123587328)*100, "31.3")
same(50304*2048, 103022592)
rounds(Rational(103022592, 1071998976)*100, "9.6")
same(1071998976 + 103022592, 1175021568)
rounds(Rational(59392*131072*22, 10**9), "171")
```
:::

第三种拆分沿着序列进行。一层的激活值随序列增长。在 131,072 个词元时，1B 模型的一个序列估计仅各块就要保存 171 GB 的激活值，尚未计输出层（模块 9）。这个模型只有 4 个键值头。若保留完整的头且不做复制，即使节点内有 8 块 GPU，张量并行与序列并行结合也最多只能把这一数值降到原来的四分之一。**上下文并行**则把每个序列分到 $c$ 块 GPU 上。块中除注意力以外的一切都逐个词元地计算，所以每块 GPU 可以独自让自己的词元通过归一化层、各个投影和 MLP。注意力则要为每个查询提供当前和所有更早词元的键和值，它们可能位于其他 GPU 上。有两种方式把它们取过来。**环形注意力**（ring attention，[Liu 等，2023](https://arxiv.org/abs/2310.01889)）让键值块沿着由 GPU 组成的环传递：一块 GPU 在计算其查询对一个键值块的注意力时，把这个键值块传给下一块 GPU，同时接收下一个键值块，并用 FlashAttention 在单块 GPU 内部使用的在线 softmax 合并部分结果（[AI 系统，模块 5](../ai-systems/module_05_ZH.html#flash)）。对于 $F$ FLOP/s 的 GPU 和 $B$ 字节/s 的链路，对大小相等的查询块和键值块，假设采用 bf16、稠密注意力且通信与计算理想重叠，当一个块至少包含 $F/B$ 个词元时，传输就能隐藏在计算之后；Liu 等按宽度为 $d$ 的键和值计算，而分组查询注意力发送宽度为 $d_{kv}$ 的键和值，把这个阈值降为原来的 $d_{kv}/d$。Llama 3 则对键和值做 **all-gather**，再为自己的查询计算注意力：all-gather 的时间是暴露的，但代码能处理任何掩码，例如在文档边界处截断注意力的掩码；而且 8 个键值头对 128 个查询头，键和值很小。无论哪种方式，每块 GPU 接收的字节数都相同，即序列的键和值的 $(c-1)/c$（练习 7.3）。

在因果掩码下，最后的词元要关注的键最多，所以按连续片段分配会让最后一块 GPU 的工作最多。Llama 3 把每个序列切成 $2c$ 段，让 GPU $i$ 处理第 $i$ 段和第 $2c-1-i$ 段，一段靠前、一段靠后（[基础模型与预训练，模块 19](../llm/module_19_ZH.html#extend)）；练习 7.3 证明对单个因果序列，这能使有效的查询与键的配对数完全均衡。假设用 all-gather 并保留收集后的张量。在前向传播中，每一层都要聚集键和值，每块 GPU 每个微批量 $(c-1)/c\times2\,b\,T\,d_{kv}$ 个值；反向传播对它们的梯度做 reduce-scatter，数量相同。

在 PyTorch 2.16 中，上下文并行还是一个原型功能：`torch.distributed.tensor.experimental.context_parallel(mesh, buffers=..., buffer_seq_dims=...)` 是一个上下文管理器，它沿序列拆分给定的张量（输入、目标、RoPE 表），并把 `scaled_dot_product_attention` 替换为一个分布式版本。默认情况下，它对键和值做 all-gather 后分块处理（`set_rotate_method("alltoall")` 则改为在 GPU 之间轮转传递它们），并在 $T$ 能被 $2c$ 整除时把序列重排为首尾配对的段。它支持 CUDA 上的 flash、内存高效和 cuDNN 注意力 kernel，不支持 CPU 上的，所以本课在 CPU 上的运行无法测试它。Megatron-LM 使用 `--context-parallel-size` 和 `--cp-comm-type`，后者默认为环形的 `p2p`，也可以选 `allgather`、`a2a` 和 `a2a+p2p`；TorchTitan 使用 `context_parallel_degree`。TorchTitan 的论文在 8 块 H100 上用 8 路上下文并行，以 262,144 个词元的序列训练了 Llama 3.1 8B。这个 [PyTorch 实现](https://github.com/pytorch/pytorch/blob/main/torch/distributed/tensor/experimental/_context_parallel/_attention.py)的分布式注意力反向传播还要交换键和值，并轮转传递相应的梯度，实际通信量可能超过上面按两次集合通信估算的值。

::: example 131,072 个词元下的 Llama 3 405B
在长上下文阶段，Llama 3 405B 保留了 8 路张量并行和 16 路流水线并行，并加入了并行度 $c=16$ 的上下文并行（表 4）。假设每个微批量只有一个序列。一个 131,072 个词元的序列被切成 32 段，每段 4,096 个词元，所以每块 GPU 持有 8,192 个词元，与 8K 阶段一样多，它每个微批量的张量并行通信量也不变：每层 $8\times8{,}192\times16{,}384\times\tfrac78$ 个 2 字节的值，即 1,879,048,192 字节。8 块张量并行 GPU 各持有 8 个键值头中的一个，宽度为 128，所以每块 GPU 每层聚集的键和值为 $\tfrac{15}{16}\times2\times131{,}072\times128$ 个值，加上对梯度的 reduce-scatter，均按 bf16 计算，两次集合通信共 125,829,120 字节：是张量并行通信量的 6.7%。对 H100 上的环形注意力，$F/B$ 在 NVLink 上约为 2,198 个词元，在 50 GB/s 的网络上约为 19,780 个；乘以 $d_{kv}/d=1{,}024/16{,}384$ 之后，阈值降到 137 和 1,236，远低于每块 GPU 的 8,192 个词元。
```check
same(131072//32, 4096)
same(131072//16, 8192)
tp405_ = 8*8192*16384*Rational(7, 8)*2
same(tp405_, 1879048192)
same(16384//128, 128)
cp405_ = 2*Rational(15, 16)*2*131072*128*2
same(cp405_, 125829120)
rounds(cp405_/tp405_*100, "6.7")
rounds(Rational(989*10**12, 450*10**9), "2198")
rounds(Rational(989*10**12, 50*10**9), "19780")
rounds(Rational(989*10**12, 450*10**9)*Rational(1024, 16384), "137")
rounds(Rational(989*10**12, 50*10**9)*Rational(1024, 16384), "1236")
same(16384//128*8, 1024)
```
:::

## 组合并行布局 {#parallel-layout}

并行布局（layout）是一个设备网格，从最内层的维度写起，记作 TP × CP × PP × DP，各维度的并行度相乘等于 GPU 数：Llama 3 405B 在 8,192 块 GPU 上运行 $8\times1\times16\times64$，在 16,384 块 GPU 上运行 $8\times1\times16\times128$，长上下文时运行 $8\times16\times16\times8$。最内层的维度把相邻的 rank 分在一组，而维度的顺序取决于每个维度发送什么。在下文的短上下文例子中，张量并行发送得最多，每个块都要发送，而且每次都要等待结果，所以它占用一个节点内的 GPU。对于长上下文，我们的模型每层另计两次与键值相关的集合通信（collective）。流水线并行发送得很少，而且是点对点的。数据并行在最外层，每步或每个微批量发送一次，而且 FSDP 在计算的同时预取权重、归约梯度，所以它能容忍最慢的多跳链路；Llama 3 正是出于这些原因选择了这个顺序。在 PyTorch 中，这个网格是 `init_device_mesh("cuda", (dp, pp, cp, tp), mesh_dim_names=("dp", "pp", "cp", "tp"))`，它的最后一个维度包含连续的 rank：动手计算的 $2\times2$ 网格把 rank 0 和 1 放进同一个张量并行组，把 rank 0 和 2 放进同一个数据并行组。当 `torchrun` 给各节点内的 GPU 连续编号，且 `tp` 能整除每个节点的 GPU 数时，把 `tp` 放在最后就能让每个张量并行组都位于一个节点内。每个维度的计划作用于它自己的子网格，先应用张量并行，在二维示例中再在 `mesh["dp"]` 上应用 FSDP，这正是 TorchTitan 组合它们的方式，也是动手计算在四个进程上所做的。

::: example 每个维度每步发送多少
以 16,384 块 GPU 上的 Llama 3 405B 为例：126 层，宽度 16,384，$d_{\rm ff}=53{,}248$，128 个查询头和 8 个键值头，[词表大小为 128,256](https://github.com/pytorch/torchtitan/blob/main/torchtitan/models/llama3/model.py)（含特殊词元），嵌入不绑定，共 405,853,388,800 个参数。中间的一个阶段有 8 层，每层 3,187,703,808 个参数，忽略复制的少量归一化增益，在数据并行分片之前，8 路张量并行让每块 GPU 分到该阶段的大约八分之一，相当于一层：31.9 亿个参数。每个微批量是一个 8,192 个词元的序列，每步 16 个微批量，每块 GPU 每步发送：

| 维度 | 每块 GPU 的字节数 | 经由 |
|---|---|---|
| TP | 240.5 GB | NVLink |
| PP | 1.07 GB | 网络 |
| DP | 19.0 GB | 网络 |

张量并行：$16\times8$ 次层传播，每次 $8\times8{,}192\times16{,}384\times\tfrac78$ 个 2 字节的值。流水线：共 16 个微批量的激活值向前传、梯度向回传，采用 scatter/gather 时为 $2\times16\times8{,}192\times16{,}384/8$ 个 2 字节的值；每块 GPU 八个分块时是它的 8 倍，即 8.6 GB。数据并行：每步在 128 个 rank 上对 bf16 权重做一次 all-gather，对 fp32 梯度做一次 reduce-scatter，每个参数 $\tfrac{127}{128}(2+4)$ 字节。“每步一次”是对论文的一种解读：论文说 Llama 3 以 fp32 累积各微批量的梯度，以 fp32 做 reduce-scatter，并且在前向传播之后不重新分片权重。在 PyTorch 中，实际收集次数取决于流水线调度和重新分片策略。如果像下面的演示所假定的那样，为 16 个微批量中的每一个在前向和反向传播中都重新聚集权重，并各做一次 reduce-scatter，发送的数据会超过 16 倍。一步有 1,680 万个词元，每词元 $6N$ FLOPs，按 Meta 报告的每块 GPU 400 TFLOP/s 计算，在 16,384 块 GPU 上需要 6.23 s。张量并行的字节在 NVLink 上需要 0.534 s，占一步的 8.6%；数据并行的字节在网络上需要 0.380 s，占 6.1%，与计算重叠时，部分开销有可能被隐藏；流水线的字节需要 0.021 s，交错时为 0.172 s。这些只计带宽的估算针对中间 rank，不能直接加到按实测吞吐量推算的耗时上。
```check
L405_, d405_, ff405_, h405_, kv405_, V405_ = 126, 16384, 53248, 128, 8, 128256
dkv405_ = d405_//h405_*kv405_
layer405_ = 2*d405_**2 + 2*d405_*dkv405_ + 3*d405_*ff405_ + 2*d405_
same(layer405_, 3187703808)
N405_ = L405_*layer405_ + 2*V405_*d405_ + d405_
same(N405_, 405853388800)
phi405_ = 8*layer405_/8
same(phi405_, 3187703808)
same(7 + 7 + 14*8, 126)
tp_step_ = 16*8*8*8192*d405_*Rational(7, 8)*2
rounds(tp_step_/10**9, "240.5")
pp_step_ = 2*16*8192*d405_/8*2
rounds(pp_step_/10**9, "1.07")
rounds(8*pp_step_/10**9, "8.6")
dp_step_ = Rational(127, 128)*(2 + 4)*phi405_
rounds(dp_step_/10**9, "19.0")
tokens405_ = 2048*8192
same(tokens405_, 16*128*8192)
rounds(tokens405_/Rational(10**6), "16.8")
step405_ = Rational(6*N405_*tokens405_, 16384*400*10**12)
rounds(step405_, "6.23")
rounds(tp_step_/(450*10**9), "0.534")
rounds(tp_step_/(450*10**9)/step405_*100, "8.6")
rounds(dp_step_/(50*10**9), "0.380")
rounds(dp_step_/(50*10**9)/step405_*100, "6.1")
rounds(pp_step_/(50*10**9), "0.021")
rounds(8*pp_step_/(50*10**9), "0.172")
same(8*1*16*64, 8192)
same(8*1*16*128, 16384)
same(8*16*16*8, 16384)
N8_ = 32*(2*4096**2 + 2*4096*1024 + 3*4096*14336 + 2*4096) + 2*8192*4096 + 4096
same(N8_, 7046696960)
rounds(N8_*4/Rational(10**9), "28.2")
rounds(phi405_/10**9, "3.19")
holds(16*(2 + 2 + 4) > 16*(2 + 4))
same(4096//32*8, 1024)
P7_ = 2*4096**2 + 2*4096*4096 + 3*4096*11008 + 2*4096       # the widget's Llama 2 7B, 64 GPUs
phi7_ = Rational(16*P7_ + 32000*4096, 8)
rounds(32*16*8*4096*4096*Rational(7, 8)*2/10**9, "120")
rounds(2*Rational(3, 4)*2*phi7_/10**9, "1.26")
rounds(Rational(1, 33)*100, "3.0")
same(4*8*2, 64)
same(16384//8, 2048)
same(2048//(1*128), 16)
same(16*1024*1024//131072, 128)
same(16384//(8*16*16), 8)
same(8192*16*128, 16777216)
```
:::

::: widget name=layout
选择一个模型、一种 GPU 和四个并行度，读出第一个流水线阶段上每块 GPU 的内存、按本课公式计算的每个维度每步发送的字节数，以及普通 1F1B 的气泡。演示打开时是 64 块 GPU 上的 Llama 2 7B，布局为 DP 4 × TP 8 × PP 2，32 个微批量，每个是一个 4,096 词元的序列：气泡为 3.0%，每块 GPU 每步的张量并行通信量为 120 GB，而数据并行为 1.26 GB。选择 70B 预设，为 512 块 GPU 找一个能放进 80 GB 的布局；然后对数据并行维度分片，观察它的通信量随微批量增长，因为演示中的 FSDP 为每个微批量都聚集两次权重。各并行度相乘必须等于 GPU 数，TP 必须能整除头数；公式及其依据的论文列在“所用公式”之下。
:::

框架用寥寥几项设置写出一个布局。下面是用 Megatron-LM 的参数写出的 Llama 3 405B 的 8K 阶段，[参数](https://github.com/NVIDIA/Megatron-LM/blob/main/megatron/training/arguments.py)以本课使用的版本 30968f9 为准。这是布局模板，启动前还要补入作业唯一的会合 ID、数据与训练配置。交错方式（每块 GPU 八个分块，每个分块一层）和每个微批量一个序列，是上文对论文的解读，而不是公布的设置。

```bash norun
# Llama 3 405B on 16,384 GPUs, 2,048 nodes of 8 (Grattafiori and others, 2024, Table 4), in Megatron-LM's
# arguments. Data-parallel size = 16,384 / (TP 8 x PP 16 x CP 1) = 128; micro-batches per step =
# global batch / (micro-batch x data-parallel size) = 2,048 / (1 x 128) = 16.
torchrun --nnodes 2048 --nproc_per_node 8 --rdzv-backend c10d --rdzv-endpoint "$HEAD:29500" pretrain_gpt.py \
    --num-layers 126 --hidden-size 16384 --ffn-hidden-size 53248 \
    --num-attention-heads 128 --group-query-attention --num-query-groups 8 \
    --swiglu --normalization RMSNorm --position-embedding-type rope --rotary-base 500000 \
    --disable-bias-linear --untie-embeddings-and-output-weights \
    --seq-length 8192 --max-position-embeddings 8192 \
    --micro-batch-size 1 --global-batch-size 2048 \
    --tensor-model-parallel-size 8 --sequence-parallel \
    --pipeline-model-parallel-size 16 \
    --account-for-embedding-in-pipeline-split --account-for-loss-in-pipeline-split \
    --num-layers-per-virtual-pipeline-stage 1 \
    --context-parallel-size 1 \
    --use-distributed-optimizer --overlap-grad-reduce --overlap-param-gather \
    --bf16
    # ... data, tokenizer, schedule, checkpoint and logging arguments as in examples/llama/
# The long-context stage: --seq-length 131072 --max-position-embeddings 131072
#   --context-parallel-size 16 --cp-comm-type allgather --global-batch-size 128   (data-parallel size 8)
# --use-distributed-optimizer shards the optimiser state over the data-parallel ranks; Llama 3 used FSDP.
```

[TorchTitan](https://github.com/pytorch/torchtitan/blob/main/torchtitan/config/parallelism.py)（本课使用的版本 716a70c）把配置写成 Python 函数；它的 Llama 3 模型有一个 405B 规格（flavour），同样的布局写作：下面的[训练配置](https://github.com/pytorch/torchtitan/blob/main/torchtitan/config/configs.py)给出 8K 情形的词元数。在 128K 情形下，若每个微批量仍含一个序列，除调整序列长度和上下文并行度外，还要把该词元数改为 131,072。

```python norun
from torchtitan.config import TrainingConfig
from torchtitan.config.parallelism import ParallelismConfig

parallelism = ParallelismConfig(
    tensor_parallel_degree=8,                  # with sequence parallelism, on by default
    pipeline_parallel_degree=16,
    pipeline_parallel_schedule="Interleaved1F1B",
    pipeline_parallel_layers_per_stage=1,      # (126 + 1 + 1) / 1 = 128 stages, 8 per rank: the defaults
                                               # pipeline_parallel_first/last_stage_less_layers = 1 count the
                                               # embedding and the output layer as one layer each
    num_pp_microbatches=16,
    context_parallel_degree=1,                 # 16 for the long-context stage
    data_parallel_shard_degree=-1,             # FSDP over the ranks left: 16,384 / (8 x 16) = 128
)
training = TrainingConfig(num_tokens_per_microbatch_per_dp_rank=8192)   # x 16 micro-batches x 128 = 16.8M tokens
```

请直接运行下载的脚本文件。依赖和本地网络设置见 [Linux 和 macOS 运行说明](#mac-launch)。

::: compute 一个模型的四种拆分，对照单个进程检查
第一个代码块是本项目的数据代码，第二个是它的模型、训练和启动代码，从 `core.py` 改编而来，支持两种进程启动方式。第三个是本课的代码。它构建一个四个块、不绑定嵌入的模型，在一个进程中用 AdamW 训练六步，作为参照。然后在使用 Gloo 后端的子进程中：(1) 在两个 rank 上按第一节的三种计划做张量并行，用 `CommBytes`（一个同时累加字节数的 `CommDebugMode`）统计一次前向和反向传播中的每一次集合通信，并用本项目的 `train` 在 Megatron 计划和序列并行计划下训练；(2) 在两个 rank 上用 `ScheduleGPipe`、`Schedule1F1B` 和 `ScheduleInterleaved1F1B` 做流水线并行，最后一种在每个 rank 上放两个各含一个块的阶段，统计每次发送的字节数，其中 `Stage`（`test_core.py` 中有一个两阶段的版本）和 `clip_pipeline` 是新加的；(3) 气泡：由 GPipe 和 1F1B 的模拟时间线以及 PyTorch 自己的交错动作列表得出，并与公式对照；(4) 在四个 rank 组成的 $2\times2$ 网格上同时使用 FSDP 和带序列并行的张量并行。对每种训练六步的配置，检查损失与参照的差是否小于 $10^{-4}$。在检查器中子进程无法打印，所以工作函数返回结果，由父进程打印。它不打印任何计时，在本机上约需 25 秒。
```python
import atexit
import contextlib
import datetime
import gzip
import json
import math
import os
import shutil
import socket
import tempfile
import time
import traceback
import zlib
from dataclasses import dataclass

os.environ.setdefault("TORCH_CPP_LOG_LEVEL", "ERROR")   # before torch: silences gloo's IPv6 warnings
import numpy as np
import torch
import torch.distributed as dist
import torch.multiprocessing as mp
import torch.nn as nn
import torch.nn.functional as F
import torch.utils.checkpoint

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
    return torch.optim.AdamW(groups, lr=tc.lr, betas=(tc.beta1, tc.beta2), eps=1e-8)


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


# ------------------------------------------------------------------------------------ many processes

def to_numpy(x):
    """Tensors (in lists, tuples and dicts) as NumPy arrays, which survive the trip from a child process."""
    if isinstance(x, torch.Tensor):
        return x.detach().numpy().copy()
    if isinstance(x, dict):
        return {k: to_numpy(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return type(x)(to_numpy(v) for v in x)
    return x


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


import sys


def run_rank(rank, world_size, fn, args, reports):
    """Module scope lets spawn look up this function in a fresh interpreter."""
    try:
        torch.set_num_threads(1)
        dist.init_process_group("gloo", rank=rank, world_size=world_size,
                                timeout=datetime.timedelta(seconds=60))
        try:
            result = to_numpy(fn(rank, world_size, *args))
        finally:
            dist.destroy_process_group()
        reports.put((rank, result, None))
    except Exception:
        reports.put((rank, None, traceback.format_exc()))


def launch(fn, world_size, *args, port=None):
    """Run one CPU process per rank on a single host and return results in rank order."""
    os.environ.update(MASTER_ADDR="127.0.0.1", MASTER_PORT=str(port or free_port()),
                      TOKENIZERS_PARALLELISM="false")
    if sys.platform == "darwin":
        os.environ["GLOO_SOCKET_IFNAME"] = "lo0"
    ctx = mp.get_context("fork" if sys.platform.startswith("linux") else "spawn")
    reports = ctx.Queue()
    workers, results = [], [None] * world_size
    try:
        for rank in range(world_size):
            p = ctx.Process(target=run_rank, args=(rank, world_size, fn, args, reports))
            p.start()
            workers.append(p)
        for _ in workers:
            rank, result, error = reports.get(timeout=180)
            if error:
                raise RuntimeError(f"rank {rank} failed:\n{error}")
            results[rank] = result
        for p in workers:
            p.join(timeout=30)
            if p.exitcode != 0:
                raise RuntimeError("worker did not exit cleanly")
        return results
    finally:
        for p in workers:
            if p.is_alive():
                p.terminate()
            p.join()
        reports.close()
```
```python
import logging
from fractions import Fraction

from torch.distributed.device_mesh import init_device_mesh
from torch.distributed.pipelining import PipelineStage, Schedule1F1B, ScheduleGPipe, ScheduleInterleaved1F1B
from torch.distributed.tensor import Replicate, Shard
from torch.distributed.tensor.debug import CommDebugMode
from torch.distributed.tensor.parallel import (ColwiseParallel, PrepareModuleInput, RowwiseParallel,
                                               SequenceParallel, loss_parallel, parallelize_module)


class CommBytes(CommDebugMode):
    """CommDebugMode, which counts DTensor's collectives, also adding up each one's full tensor in bytes:
    the input of an all-reduce or a reduce-scatter, the output of an all-gather."""

    def __init__(self):
        super().__init__()
        self.sizes = {}

    def __torch_dispatch__(self, func, types, args=(), kwargs=None):
        out = super().__torch_dispatch__(func, types, args, kwargs)
        if out is NotImplemented or isinstance(func, torch._ops.HigherOrderOperator):
            return out
        name = func._overloadpacket.__name__
        if name in ("all_reduce", "reduce_scatter_tensor", "all_gather_into_tensor"):
            full = out if name == "all_gather_into_tensor" else args[0]
            count, nbytes = self.sizes.get(name, (0, 0))
            self.sizes[name] = (count + 1, nbytes + full.numel() * full.element_size())
        return out


def tensor_parallel(model, mesh, plan):
    """Split each block's matrices over the mesh: queries, keys, values, w1 and w3 by columns (whole heads,
    matching hidden units), wo and w2 by rows. "per-module" annotates each matrix alone; "megatron" also
    marks each sublayer's input as replicated once, so its gradient is all-reduced once (Megatron's f);
    "sequence" adds sequence parallelism: the norms work on a share of the tokens, the embedding and the
    output layer are split too, and the loss is computed on logits split over the vocabulary."""
    seq = Shard(1) if plan == "sequence" else Replicate()    # the residual stream: split by tokens, or whole
    if plan == "sequence":
        parallelize_module(model, mesh, {
            "tok_emb": RowwiseParallel(input_layouts=Replicate(), output_layouts=Shard(1)),
            "norm": SequenceParallel(),
            "head": ColwiseParallel(input_layouts=Shard(1), output_layouts=Shard(-1), use_local_output=False)})
    for block in model.blocks:
        layer = {"attn.wq": ColwiseParallel(), "attn.wk": ColwiseParallel(), "attn.wv": ColwiseParallel(),
                 "attn.wo": RowwiseParallel(output_layouts=seq),
                 "mlp.w1": ColwiseParallel(), "mlp.w3": ColwiseParallel(), "mlp.w2": RowwiseParallel(output_layouts=seq)}
        if plan != "per-module":
            layer["attn"] = PrepareModuleInput(input_layouts=(seq, None, None), desired_input_layouts=(Replicate(), None, None))
            layer["mlp"] = PrepareModuleInput(input_layouts=(seq,), desired_input_layouts=(Replicate(),))
        if plan == "sequence":
            layer["norm1"], layer["norm2"] = SequenceParallel(), SequenceParallel()
        parallelize_module(block, mesh, layer)


def tp_worker(rank, world, train_file, cfg, tc):
    """Each plan: the collectives of one forward and backward pass, counted; then tc.steps of training with
    core's train(), every rank on the whole batch. Returns what rank 0 needs to print."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    mesh = init_device_mesh("cpu", (world,))
    x, y = Loader(tokens, tc.batch_size, cfg.context, seed=2).next_batch()
    out = {}
    for plan in ("per-module", "megatron", "sequence"):
        lossctx = loss_parallel if plan == "sequence" else contextlib.nullcontext
        torch.manual_seed(0)
        model = GPT(cfg)
        tensor_parallel(model, mesh, plan)
        counter = CommBytes()
        with counter, lossctx():
            lm_loss(model(x), y)[0].backward()
        held = sum(p.to_local().numel() if hasattr(p, "to_local") else p.numel() for p in model.parameters())
        out[plan] = {"comms": counter.sizes, "held": held}
        if plan != "per-module":            # "per-module" computes what "megatron" does, with more messages
            torch.manual_seed(0)
            model = GPT(cfg)
            tensor_parallel(model, mesh, plan)
            with lossctx():
                history = train(model, make_optimizer(model, tc), Loader(tokens, tc.batch_size, cfg.context, seed=1), tc)
            out[plan]["losses"] = np.array([s["loss"] for s in history])
    return out


class Stage(nn.Module):
    """One pipeline stage: some of the model's blocks, with the token embedding on the first stage and the
    final norm and output layer on the last. Untied embeddings: the two matrices live on different ranks."""

    def __init__(self, model, blocks, first, last):
        super().__init__()
        self.tok_emb = model.tok_emb if first else None
        self.blocks = nn.ModuleList(model.blocks[i] for i in blocks)
        self.norm, self.head = (model.norm, model.head) if last else (None, None)
        self.cos, self.sin = model.cos, model.sin

    def forward(self, x):
        if self.tok_emb is not None:
            x = self.tok_emb(x)
        for block in self.blocks:
            x = block(x, self.cos, self.sin)
        return x if self.head is None else self.head(self.norm(x))


def clip_pipeline(params, max_norm):
    """Gradient clipping when each rank holds some of the stages: sum the squared norms over the pipeline's
    ranks (one all-reduce of one number), then scale as clip_gradients does."""
    total = torch.tensor(sum(float(p.grad.pow(2).sum()) for p in params), dtype=torch.float64)
    dist.all_reduce(total)
    norm = math.sqrt(total.item())
    if 0 < max_norm < norm:
        for p in params:
            p.grad.mul_(max_norm / (norm + 1e-6))
    return norm


def compute_actions(schedule, rank):
    """The forward and backward passes of a rank, in order, from the schedule's own action list."""
    return [(a.computation_type.value, a.stage_index, a.microbatch_index) for a in schedule.pipeline_order[rank]
            if a is not None and a.computation_type.value in ("F", "B")]


def pp_worker(rank, world, train_file, cfg, tc, micro):
    """Train tc.steps with each schedule, `micro` micro-batches a step: GPipe and 1F1B with one stage of two
    blocks per rank, interleaved 1F1B with two stages of one block per rank (rank r holds stages r and
    r + 2). Count the bytes each rank sends; return the last stage's losses and the interleaved order."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    out = {}
    for name in ("GPipe", "1F1B", "Interleaved1F1B"):
        torch.manual_seed(0)
        model = GPT(cfg)
        per_rank = 2 if name == "Interleaved1F1B" else 1
        n_stages = world * per_rank
        size = cfg.layers // n_stages
        ids = [rank + k * world for k in range(per_rank)]
        modules = [Stage(model, range(s * size, (s + 1) * size), s == 0, s == n_stages - 1) for s in ids]
        stages = [PipelineStage(mod, s, n_stages, torch.device("cpu")) for mod, s in zip(modules, ids)]
        sent = []
        for stage in stages:                     # count the bytes of every send: activations and gradients
            for method in ("get_fwd_send_ops", "get_bwd_send_ops"):
                def counted(i, original=getattr(stage, method)):
                    ops = original(i)
                    sent.append(sum(op.tensor.numel() * op.tensor.element_size() for op in ops))
                    return ops
                setattr(stage, method, counted)
        loss_fn = lambda logits, targets: lm_loss(logits, targets)[0]   # one micro-batch's mean loss
        if name == "Interleaved1F1B":
            schedule = ScheduleInterleaved1F1B(stages, n_microbatches=micro, loss_fn=loss_fn)
        else:
            schedule = {"GPipe": ScheduleGPipe, "1F1B": Schedule1F1B}[name](stages[0], n_microbatches=micro, loss_fn=loss_fn)
        params = [p for mod in modules for p in mod.parameters()]
        opt = make_optimizer(nn.ModuleList(modules), tc)
        loader = Loader(tokens, tc.batch_size, cfg.context, seed=1)   # every rank draws the same batches
        losses = []
        for step in range(tc.steps):
            for group in opt.param_groups:
                group["lr"] = learning_rate(step, tc)
            x, y = loader.next_batch()
            if 0 in ids:                           # the first stage feeds the inputs ...
                schedule.step(x)
            else:                                  # ... the last receives the targets and the losses
                micro_losses = []
                schedule.step(target=y, losses=micro_losses)
                losses.append(float(torch.stack(micro_losses).mean()))
            clip_pipeline(params, tc.clip)
            opt.step()
            opt.zero_grad(set_to_none=True)
            if step == 0:
                first_step_bytes = sum(sent)
        out[name] = {"losses": np.array(losses), "bytes": first_step_bytes}
        if name == "Interleaved1F1B":            # the orders for 2, 4 and 8 micro-batches, as PyTorch builds them
            out["orders"] = {m: compute_actions(ScheduleInterleaved1F1B(stages, n_microbatches=m), rank) for m in (2, 4, 8)}
    return out


def fsdp_tp_worker(rank, world, train_file, cfg, tc):
    """Two dimensions, as TorchTitan composes them: tensor parallelism inside each 'tp' group, then FSDP's
    fully_shard over the 'dp' groups. Each data-parallel replica draws its half of the global batch."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    from torch.distributed.fsdp import fully_shard
    # clip_gradients adds up each gradient's squares over both mesh dimensions in two all-reduces of one
    # number where one would do; DTensor logs a warning about it, silenced here
    logging.getLogger("torch.distributed.tensor._redistribute").setLevel(logging.ERROR)
    mesh = init_device_mesh("cpu", (2, world // 2), mesh_dim_names=("dp", "tp"))
    torch.manual_seed(0)
    model = GPT(cfg)
    tensor_parallel(model, mesh["tp"], "sequence")
    for block in model.blocks:
        fully_shard(block, mesh=mesh["dp"])
    fully_shard(model, mesh=mesh["dp"])
    loader = Loader(tokens, tc.batch_size, cfg.context, seed=1, rank=mesh["dp"].get_local_rank(), world_size=2)
    with loss_parallel():
        history = train(model, make_optimizer(model, tc), loader, tc)
    return {"losses": np.array([s["loss"] for s in history]), "dp": mesh["dp"].mesh.tolist(), "tp": mesh["tp"].mesh.tolist(),
            "held": sum(p.to_local().numel() for p in model.parameters())}


def gpipe_order(p, m):
    """GPipe (Huang and others, 2019): every stage runs all m forward passes, then all m backward passes."""
    return [[("F", i, j) for j in range(m)] + [("B", i, j) for j in range(m)] for i in range(p)]


def one_f_one_b_order(p, m):
    """1F1B (Narayanan and others, 2021): stage i runs min(p - i - 1, m) forward passes, then alternates
    one forward and one backward pass, then runs the backward passes left."""
    orders = []
    for i in range(p):
        warmup = min(p - i - 1, m)
        order = [("F", i, j) for j in range(warmup)]
        for j in range(warmup, m):
            order += [("F", i, j), ("B", i, j - warmup)]
        orders.append(order + [("B", i, j) for j in range(m - warmup, m)])
    return orders


def simulate(orders, n_stages, backward=2):
    """Run each rank's passes in order, a forward pass in 1 unit and a backward pass in `backward` units.
    A pass starts when its rank is free and its input is ready: a forward pass needs the previous stage's
    forward pass of its micro-batch, a backward pass the next stage's backward pass (the last stage: its own
    forward pass). Returns the step's length, the idle units summed over ranks, and for each rank the most
    micro-batches whose activations it holds at once (forward begun, backward not finished)."""
    done, free, position, busy = {}, [0] * len(orders), [0] * len(orders), [0] * len(orders)
    events = [[] for _ in orders]
    remaining = sum(len(order) for order in orders)
    while remaining:
        before = remaining
        for k, order in enumerate(orders):
            while position[k] < len(order):
                kind, s, j = order[position[k]]
                need = (None if s == 0 else ("F", s - 1, j)) if kind == "F" else \
                       (("F", s, j) if s == n_stages - 1 else ("B", s + 1, j))
                if need is not None and need not in done:
                    break
                start = max(free[k], done[need] if need else 0)
                end = start + (1 if kind == "F" else backward)
                done[kind, s, j] = end
                events[k].append((start, 1) if kind == "F" else (end, -1))
                free[k], busy[k] = end, busy[k] + end - start
                position[k] += 1
                remaining -= 1
        assert remaining < before, "the orders deadlock"
    span = max(free)
    peaks = []
    for ev in events:                              # at equal times a backward pass ends before a forward begins
        held = peak = 0
        for _, change in sorted(ev):
            held += change
            peak = max(peak, held)
        peaks.append(peak)
    return span, sum(span - b for b in busy), peaks


# ---------------------------------------------------------------------------------------------- run
if __name__ == "__main__":
    data = prepare_data()
    cfg = GPTConfig(context=64, width=64, layers=4, heads=4, kv_heads=2, tied=False)   # untied, for the pipeline
    tc = TrainConfig(steps=6, batch_size=16, warmup=2)
    b, T, d, L, micro = tc.batch_size, cfg.context, cfg.width, cfg.layers, 4

    torch.manual_seed(0)
    reference = GPT(cfg)
    history = train(reference, make_optimizer(reference, tc), Loader(data.train, tc.batch_size, cfg.context, seed=1), tc)
    ref_losses = np.array([s["loss"] for s in history])
    print(f"model: L {L}, d {d}, h {cfg.heads}, h_kv {cfg.kv_heads}, T {T}, untied; {reference.num_params():,} parameters")
    print(f"one process, {tc.steps} AdamW steps of {b} x {T} tokens: loss {ref_losses[0]:.2f} -> {ref_losses[-1]:.2f}")

    tp = launch(tp_worker, 2, data.train.filename, cfg, tc)[0]
    x_bytes = b * T * d * 4                    # one residual-stream tensor of the batch, float32
    print(f"\n1. Tensor parallelism, 2 ranks; one residual tensor b T d = {b} x {T} x {d} x 4 bytes = {x_bytes:,}")
    expected = {"per-module": {"all_reduce": (7 * L, 7 * L * x_bytes)},
                "megatron": {"all_reduce": (4 * L, 4 * L * x_bytes)},
                "sequence": {"all_reduce": (3, 3 * b * T * 4), "all_gather_into_tensor": ((4 * L + 2), (4 * L + 2) * x_bytes),
                             "reduce_scatter_tensor": ((4 * L + 2), (4 * L + 2) * x_bytes)}}
    for plan, result in tp.items():
        comms = ", ".join(f"{count} {name} {nbytes:,} bytes" for name, (count, nbytes) in sorted(result["comms"].items()))
        print(f"   {plan:10s} forward + backward: {comms}")
        print(f"   {'':10s} as the formulas predict: {result['comms'] == expected[plan]}; parameters on rank 0: "
              f"{result['held']:,} of {reference.num_params():,}")
        if "losses" in result:
            diff = np.abs(result["losses"] - ref_losses).max()
            print(f"   {'':10s} {tc.steps} steps: loss {result['losses'][0]:.2f} -> {result['losses'][-1]:.2f}, "
                  f"every step within 1e-4 of one process: {diff < 1e-4}")

    pp = launch(pp_worker, 2, data.train.filename, cfg, tc, micro)
    activation = (b // micro) * T * d * 4      # one micro-batch's activations, or their gradient
    print(f"\n2. Pipeline parallelism, 2 ranks, {micro} micro-batches of {b // micro} sequences; one micro-batch's "
          f"activations {activation:,} bytes")
    for name in ("GPipe", "1F1B", "Interleaved1F1B"):
        losses = pp[1][name]["losses"]
        sends = [pp[r][name]["bytes"] for r in range(2)]
        boundaries = 3 if name == "Interleaved1F1B" else 1       # stage boundaries between the two ranks
        per_rank = micro * boundaries * activation              # 2 x boundaries x micro sends, half on each rank
        print(f"   {name:15s} loss {losses[0]:.2f} -> {losses[-1]:.2f}, every step within 1e-4 of one process: "
              f"{np.abs(losses - ref_losses).max() < 1e-4}; bytes sent per step by each rank {sends[0]:,} and "
              f"{sends[1]:,} (formula {per_rank:,})")
    orders = [pp[r]["orders"][micro] for r in range(2)]
    for r in range(2):
        print(f"   interleaved order on rank {r}: " + " ".join(f"{s}{k}{j}" for k, s, j in orders[r]))

    print("\n3. The bubble: idle share of the step, simulated with a backward pass of 2 units, against (p - 1)/(m + p - 1)")
    print("    p   m   GPipe    1F1B  formula   units   most micro-batches held by a stage: GPipe, 1F1B")
    for p, m in ((4, 1), (4, 4), (4, 8), (4, 32), (16, 16), (16, 32)):
        span, idle_g, held_g = simulate(gpipe_order(p, m), p)
        _, idle_1, held_1 = simulate(one_f_one_b_order(p, m), p)
        print(f"   {p:2d} {m:3d}  {idle_g / (p * span):6.1%}  {idle_1 / (p * span):6.1%}  {(p - 1) / (m + p - 1):6.1%}  {span:6d}"
              f"   {max(held_g)}, {max(held_1)}")
    print(f"   p 4, m 8, held by stages 1 to 4: GPipe {simulate(gpipe_order(4, 8), 4)[2]}, 1F1B {simulate(one_f_one_b_order(4, 8), 4)[2]}")
    def idle_share(orders, n_stages, backward):
        span, idle, _ = simulate(orders, n_stages, backward)
        return Fraction(idle, len(orders) * span)


    exact = all(idle_share(schedule(p, m), p, r) == Fraction(p - 1, m + p - 1) for schedule in (gpipe_order, one_f_one_b_order)
                for p in (2, 3, 4, 8, 16) for m in (1, 2, 3, 5, 8, 16, 32, 64) for r in (1, 2, 3))
    print(f"   GPipe and 1F1B, p in 2..16, m in 1..64, backward 1 to 3 units: idle share = (p - 1)/(m + p - 1) exactly: {exact}")
    for m in (2, 4, 8):
        interleaved = [pp[r]["orders"][m] for r in range(2)]
        shares = sorted({str(idle_share(interleaved, 4, r)) for r in (1, 2)})
        print(f"   PyTorch's interleaved order, p 2, v 2, m {m}: idle share {', '.join(shares)} for backward 1 and 2 units;"
              f" (p - 1)/(v m + p - 1) = {Fraction(1, 2 * m + 1)}")

    two_d = launch(fsdp_tp_worker, 4, data.train.filename, cfg, tc)
    print("\n4. FSDP over 'dp' and tensor parallelism (sequence plan) over 'tp' on a 2 x 2 mesh, 4 ranks")
    for r in (0, 3):
        print(f"   rank {r}: dp group {two_d[r]['dp']}, tp group {two_d[r]['tp']}, parameters held {two_d[r]['held']:,}")
    losses = two_d[0]["losses"]
    print(f"   loss {losses[0]:.2f} -> {losses[-1]:.2f}, every step within 1e-4 of one process: {np.abs(losses - ref_losses).max() < 1e-4}")
```
```output
model: L 4, d 64, h 4, h_kv 2, T 64, untied; 1,245,760 parameters
one process, 6 AdamW steps of 16 x 64 tokens: loss 9.02 -> 8.58

1. Tensor parallelism, 2 ranks; one residual tensor b T d = 16 x 64 x 64 x 4 bytes = 262,144
   per-module forward + backward: 28 all_reduce 7,340,032 bytes
              as the formulas predict: True; parameters on rank 0: 1,147,456 of 1,245,760
   megatron   forward + backward: 16 all_reduce 4,194,304 bytes
              as the formulas predict: True; parameters on rank 0: 1,147,456 of 1,245,760
              6 steps: loss 9.02 -> 8.58, every step within 1e-4 of one process: True
   sequence   forward + backward: 18 all_gather_into_tensor 4,718,592 bytes, 3 all_reduce 12,288 bytes, 18 reduce_scatter_tensor 4,718,592 bytes
              as the formulas predict: True; parameters on rank 0: 623,168 of 1,245,760
              6 steps: loss 9.02 -> 8.58, every step within 1e-4 of one process: True

2. Pipeline parallelism, 2 ranks, 4 micro-batches of 4 sequences; one micro-batch's activations 65,536 bytes
   GPipe           loss 9.02 -> 8.58, every step within 1e-4 of one process: True; bytes sent per step by each rank 262,144 and 262,144 (formula 262,144)
   1F1B            loss 9.02 -> 8.58, every step within 1e-4 of one process: True; bytes sent per step by each rank 262,144 and 262,144 (formula 262,144)
   Interleaved1F1B loss 9.02 -> 8.58, every step within 1e-4 of one process: True; bytes sent per step by each rank 786,432 and 786,432 (formula 786,432)
   interleaved order on rank 0: 0F0 0F1 2F0 2F1 0F2 2B0 0F3 2B1 2F2 0B0 2F3 0B1 2B2 2B3 0B2 0B3
   interleaved order on rank 1: 1F0 1F1 3F0 3B0 3F1 3B1 1F2 1B0 1F3 1B1 3F2 3B2 3F3 3B3 1B2 1B3

3. The bubble: idle share of the step, simulated with a backward pass of 2 units, against (p - 1)/(m + p - 1)
    p   m   GPipe    1F1B  formula   units   most micro-batches held by a stage: GPipe, 1F1B
    4   1   75.0%   75.0%   75.0%      12   1, 1
    4   4   42.9%   42.9%   42.9%      21   4, 4
    4   8   27.3%   27.3%   27.3%      33   8, 4
    4  32    8.6%    8.6%    8.6%     105   32, 4
   16  16   48.4%   48.4%   48.4%      93   16, 16
   16  32   31.9%   31.9%   31.9%     141   32, 16
   p 4, m 8, held by stages 1 to 4: GPipe [8, 8, 8, 8], 1F1B [4, 3, 2, 1]
   GPipe and 1F1B, p in 2..16, m in 1..64, backward 1 to 3 units: idle share = (p - 1)/(m + p - 1) exactly: True
   PyTorch's interleaved order, p 2, v 2, m 2: idle share 1/5 for backward 1 and 2 units; (p - 1)/(v m + p - 1) = 1/5
   PyTorch's interleaved order, p 2, v 2, m 4: idle share 1/9 for backward 1 and 2 units; (p - 1)/(v m + p - 1) = 1/9
   PyTorch's interleaved order, p 2, v 2, m 8: idle share 1/17 for backward 1 and 2 units; (p - 1)/(v m + p - 1) = 1/17

4. FSDP over 'dp' and tensor parallelism (sequence plan) over 'tp' on a 2 x 2 mesh, 4 ranks
   rank 0: dp group [0, 2], tp group [0, 1], parameters held 311,584
   rank 3: dp group [1, 3], tp group [2, 3], parameters held 311,584
   loss 9.02 -> 8.58, every step within 1e-4 of one process: True
```
:::

每种训练六步的配置都复现了参照的损失，六步中从 9.02 降到 8.58，每一步都相差不超过 $10^{-4}$；不同的是 float32 加法的顺序，而不是算术本身。三种张量并行计划计算的是同一个函数，区别在于张量放置和通信：28 次 all-reduce；16 次；或者 18 次 all-gather、18 次 reduce-scatter 和 3 次小的 all-reduce，每个次数都与例题的预测相符。第一种计划多做了 12 次归约，单看损失发现不了这项额外开销。实验只统计了该计划的通信，没有对它做六步损失比较。每个流水线 rank 每步发送 262,144 字节，即四个微批量、每个 $4\times64\times64$ 个 float32 值：第一个 rank 发送激活值，第二个 rank 发送梯度。交错使它变为三倍：两个 rank 上的四个阶段在 rank 之间形成三个边界，而不是一个。

在 GPipe 和 1F1B 下，模拟时间线的空闲时间恰好占一步的 $(p-1)/(m+p-1)$，所试的每个 $p$、$m$ 和反向传播时间都是如此；两种调度的激活值峰值不同，在 $p=4$、$m=32$ 时，分别持有 32 个和 4 个微批量。$p=4$、$m=8$ 这一行就是流水线演示打开时的状态：33 个单位，27.3%，峰值为 8、8、8、8，对 4、3、2、1。PyTorch 自己的交错顺序，用同样的方式计时，空闲时间恰好是 $(p-1)/(vm+p-1)$：在 $m=4$ 时占一步的 $1/9$，不交错时则为 $1/5$。在 $2\times2$ 网格上，张量并行组是 rank $\{0,1\}$ 和 $\{2,3\}$，正如组合布局一节所说是连续的；每个 rank 持有 311,584 个参数：四分之一的矩阵和一半的归一化增益，这些增益被张量并行复制、被 FSDP 分片。模拟不能测出 GPU 上的实际每步耗时。在 GPU 上，气泡意味着芯片闲置，张量并行的 all-reduce 意味着等待；上面那些已发表的布局以及 AI 系统的每步时间模型，才是统计这些代价的地方。

下面是四个节点、每个节点八块 GPU 的模板。保留动手计算中 “run” 一节之前的定义，用下面的代码替换 “run” 一节。每个 rank 都要能读到同一份语料。模板采用 Llama 3 8B 的块尺寸和本语料的 8,192 词元词表，共 7,046,696,960 个参数。网格中每个张量并行副本有八块 GPU。GPU 张量用 NCCL 通信，CPU 上的损失报告用 gloo。每个副本每个微批量处理两个序列，四个副本各运行八个微批量，每步共 64 个序列。这个 float32 示例开启了激活检查点。扩大规模前应在目标节点检查选用的内核和峰值内存。

```python norun
# After the compute block's definitions, started on every node with
#   torchrun --nnodes 4 --nproc_per_node 8 --rdzv-backend c10d --rdzv-endpoint "$HEAD:29500" mesh_train.py
from torch.distributed.fsdp import fully_shard

torch.cuda.set_device(int(os.environ["LOCAL_RANK"]))
dist.init_process_group("cpu:gloo,cuda:nccl")    # CPU tensors, such as train_step's loss, over gloo
mesh = init_device_mesh("cuda", (4, 8), mesh_dim_names=("dp", "tp"))   # tp last: each group is one node
data = prepare_data()
cfg = GPTConfig(vocab=data.tokenizer.get_vocab_size(), context=8192, width=4096, layers=32, heads=32,
                kv_heads=8, hidden=14336, tied=False, rope_base=500000, recompute=True)
tc = TrainConfig(steps=1000, batch_size=8, accum=8)       # 2 sequences per data-parallel replica, 8 micro-batches
torch.manual_seed(0)                              # every rank builds the same model ...
with torch.device("cuda"):                        # ... on its GPU: 28.2 GB of float32 weights before sharding
    model = GPT(cfg)
tensor_parallel(model, mesh["tp"], "sequence")
for block in model.blocks:
    fully_shard(block, mesh=mesh["dp"])           # in float32; Module 6's MixedPrecisionPolicy adds bf16
fully_shard(model, mesh=mesh["dp"])


class OnGPU(Loader):                              # the same batches, on this rank's GPU
    def next_batch(self):
        return tuple(t.cuda(non_blocking=True) for t in super().next_batch())


loader = OnGPU(data.train, tc.batch_size, cfg.context, seed=1, rank=mesh["dp"].get_local_rank(), world_size=4)
with loss_parallel():
    train(model, make_optimizer(model, tc), loader, tc, log_every=10, print_log=dist.get_rank() == 0)
dist.destroy_process_group()
```

## 在 Linux 和 macOS 上运行 CPU 脚本 {#mac-launch}

解压[完整下载包](pretrain-code.zip)，把数据文件和脚本放在同一目录。使用 Python 3.12 和含有 Gloo 的 CPU 版 PyTorch 2.16。在虚拟环境中进入解压后的 `pretrain-code` 目录，执行以下命令。

```sh
python -m pip install numpy torch==2.16.0 tokenizers==0.23.3
python module_07.py
```

请在终端中运行整个文件。模块 5、6、8 和 12 的运行方法相同。在 macOS 上，启动器使用 [`spawn`](https://docs.python.org/3/library/multiprocessing.html#contexts-and-start-methods)，为 Gloo 指定回环接口 `lo0`。每个子进程都会在新的解释器里导入文件。工作函数定义在模块顶层，子进程才能找到它们。`__main__` 条件可以防止子进程再次启动一组进程。父进程只需准备一次词元，工作进程可以重新打开文件。Linux 上的 CPU 脚本显式选择 `fork`。使用 CUDA 时请遵循单独的 GPU 启动说明。

如果已显示单进程结果，第一次集合通信却失败了，请检查本机进程能否通过回环接口通信，并确认 `torch.distributed.is_gloo_available()` 返回真。模块 8 中的崩溃和超时是刻意引入的，请查看最后的恢复报告。

## 本站相关内容 {#elsewhere}

[基础模型与预训练，模块 12](../llm/module_12_ZH.html#bill) 介绍四种并行方式，[模块 19](../llm/module_19_ZH.html#extend) 解释为什么长上下文放在一次运行的后期，以及 Llama 3 如何把它的 128K 序列切成 32 段。[AI 系列模块 8](../ai/module_08_ZH.html#s10) 用例题推导张量并行、流水线并行和上下文并行，并给出加入它们的顺序，接在[数据并行与分片](../ai/module_08_ZH.html#s9)之后。[AI 系统，模块 7](../ai-systems/module_07_ZH.html#collectives) 估算本课所统计的集合通信的代价，并[给出各种链路的带宽](../ai-systems/module_07_ZH.html#links)；[它的模块 8](../ai-systems/module_08_ZH.html#communication) 把它们换算成一步的时间，并[比较一个 130 亿参数模型的五种布局](../ai-systems/module_08_ZH.html#layouts)；[它的模块 5](../ai-systems/module_05_ZH.html#flash) 展示环形注意力跨 GPU 复用的在线 softmax。在本系列中，模块 5 构建数据并行，模块 6 构建 FSDP，即这里每种布局的最外层维度；模块 8 启动一个多节点作业；模块 9 规划 124M 和 1B 的运行，它们不需要本课的任何拆分。

## 练习 {#exercises}

:::: exercise 8,192 块 GPU 的微批量 {#ex-7-1} ★
在 8,192 块 GPU 上，Llama 3 405B 采用 8 路张量并行、16 路流水线并行和 64 路数据并行，每个数据并行副本每步处理 32 个 8,192 词元的序列。如果每个微批量一个序列，普通 1F1B 会让一步中多大比例的时间空闲？每块 GPU 八个分块的交错 1F1B 呢？普通 1F1B 需要多少个微批量，才能让空闲时间少于一步的 10%？那时一步包含多少个词元？
::: solution
$m=32$、$p=16$ 时，普通 1F1B 的空闲时间占一步的 $15/47=31.9\%$，交错八个分块时为 $15/(8\times32+15)=15/271=5.5\%$。当 $(p-1)/(m+p-1)<1/10$，即 $m>9(p-1)=135$ 时，普通 1F1B 的空闲时间少于十分之一：需要 136 个微批量，每步 $136\times64=8{,}704$ 个序列、71,303,168 个词元，是 Llama 3 的 16,777,216 个的 4.25 倍。更大的 batch 不是可以随意选择的（[基础模型与预训练，模块 11](../llm/module_11_ZH.html#batch) 确定了临界 batch 大小），所以改用交错来换取小的气泡，代价是中间 rank 的点对点通信量变为原来的八倍。在 1F1B 下，无论 $m$ 是多少，第一个阶段仍然最多只持有 16 个微批量。
```check
rounds(Rational(15, 47)*100, "31.9")
same(8*32 + 15, 271)
rounds(Rational(15, 271)*100, "5.5")
m71_ = symbols("m71_", positive=True)
same(solve(Eq(15/(m71_ + 15), Rational(1, 10)), m71_)[0], 135)
same(9*15, 135)
holds(Rational(15, 136 + 15) < Rational(1, 10))
holds(Rational(15, 135 + 15) >= Rational(1, 10))
same(136*64, 8704)
same(8704*8192, 71303168)
same(16*1024*1024, 16777216)
same(Rational(71303168, 16777216), Rational(425, 100))
```
:::
::::

:::: exercise 124M 模型要用张量并行吗？ {#ex-7-2} ★★
模块 9 在一个有 8 块 H100 的节点上用普通的数据并行训练 124M 模型（$L=12$，$d=768$，$h=12$，$N=123{,}587{,}328$），每步 512 个 1,024 词元的序列，每步 0.142 s。若要均匀拆分并用满节点内的全部 GPU，可以选哪些大于 1 的张量并行度？取 4 路张量并行和 2 路数据并行：在 bf16 下，每块 GPU 每步为张量并行发送多少字节？与计划中数据并行对 fp32 梯度的 all-reduce 相比如何？在 450 GB/s 的 NVLink 上，张量并行的字节需要多长时间？
::: solution
并行度必须整除 12 个头，这允许 2、3、4、6 和 12；它还必须整除节点的 8 块 GPU，使数据并行度 $8/t$ 为整数：于是只能是 2 或 4。3 和 6 会让 GPU 闲置，还会把 SwiGLU 的 2,048 个隐藏单元分得不均；8 不能整除头数。采用 4 路张量并行和 2 路数据并行时，每个张量并行组每步训练 512 个序列中的 256 个，即 262,144 个词元，每块 GPU 在 12 个块的每一个中发送 $8\times262{,}144\times768\times\tfrac34$ 个 2 字节的值：共 28,991,029,248 字节，即 29.0 GB。在全部 8 块 GPU 上的数据并行，每块 GPU 每步发送 $2\times\tfrac78\times4N=865{,}111{,}296$ 字节，即 0.865 GB，所以张量并行发送的数据是它的 33.5 倍。在 NVLink 上，这些字节需要 64.4 ms，占计划中 0.142 s 一步的 45%，这里假设通信与计算不重叠。模型的全部训练状态在模块 9 中为 1.98 GB，一块 GPU 就放得下，这个方案中拆分状态带来的收益有限。
```check
divisors12_ = [t0_ for t0_ in range(1, 13) if 12 % t0_ == 0]
holds(divisors12_ == [1, 2, 3, 4, 6, 12])
holds([t0_ for t0_ in divisors12_ if t0_ > 1 and 8 % t0_ == 0] == [2, 4])
holds(2048 % 3 != 0 and 12 % 8 != 0)
same(512//2*1024, 262144)
tp124_ = 8*262144*768*Rational(3, 4)*2*12
same(tp124_, 28991029248)
rounds(tp124_/10**9, "29.0")
dp124_ = 2*Rational(7, 8)*4*123587328
same(dp124_, 865111296)
rounds(dp124_/10**9, "0.865")
rounds(tp124_/dp124_, "33.5")
rounds(tp124_/Rational(450*10**9)*1000, "64.4")
rounds(tp124_/Rational(450*10**9)/Rational(142, 1000)*100, "45")
rounds(16*123587328/Rational(10**9), "1.98")
```
:::
::::

:::: exercise 均衡因果上下文并行 {#ex-7-3} ★★★
假设 $T$ 能被 $2c$ 整除。在因果掩码下，查询 $q$ 关注键 $1,\dots,q$。(a) 把 $T$ 个词元的序列切成 $c$ 个连续片段，每个片段 $n=T/c$ 个词元，把片段 $i$（从 0 开始计数）交给 GPU $i$。数出 GPU $i$ 计算的查询-键对，并证明在所有 GPU 上它们加起来是 $T(T+1)/2$。(b) 改为切成 $2c$ 段，每段 $k=n/2$ 个词元，像 Llama 3 和 PyTorch 的 `context_parallel` 那样，把第 $i$ 段和第 $2c-1-i$ 段交给 GPU $i$。证明这时每块 GPU 计算的查询与键的配对数完全相同。(c) 对 Llama 3 的长上下文阶段，$T=131{,}072$，$c=16$，如果每块 GPU 都要等待最忙的那一块，那么采用连续片段时，GPU 有多大比例的时间在工作？(d) 证明在环形方式下，每块 GPU 依次接收其他 GPU 的 $c-1$ 个键值块，它收到的值的个数与 all-gather 相同。
::: solution
(a) 片段 $i$ 的 $n$ 个查询关注之前各片段的全部 $in$ 个键，在片段内部则共关注 $1+2+\dots+n=n(n+1)/2$ 个键：共 $in^2+n(n+1)/2$ 对。对 $i=0,\dots,c-1$ 求和，得 $n^2c(c-1)/2+cn(n+1)/2=(cn)^2/2+cn/2=T(T+1)/2$。最忙的 GPU 是最后一块，它计算 $(c-1)n^2+n(n+1)/2$ 对，约为第一块 GPU 的 $n(n+1)/2$ 的 $2c-1$ 倍。
(b) 含 $k$ 个词元的第 $j$ 段计算 $jk^2+k(k+1)/2$ 对，所以 GPU $i$ 计算 $(i+2c-1-i)k^2+k(k+1)=2ck^2+k$ 对，对每个 $i$ 都相同，$c$ 块 GPU 加起来仍是 $(2ck)^2/2+2ck/2=T(T+1)/2$。
(c) $n=8{,}192$ 时，最后一块 GPU 计算 $15\times8{,}192^2+8{,}192\times8{,}193/2=1{,}040{,}191{,}488$ 对，而平均值为 $T(T+1)/(2c)=536{,}875{,}008$。假设耗时与有效配对数成正比，且每块 GPU 都要等待最忙的那一块，那么各 GPU 平均只有 51.6% 的时间在工作。采用首尾配对的段，$k=4{,}096$，每块 GPU 计算 $32\times4{,}096^2+4{,}096=536{,}875{,}008$ 对，恰好等于平均值。
(d) 每个键值块含 $T/c$ 个词元的键和值，每个序列 $2(T/c)\,d_{kv}$ 个值，所以 $c-1$ 个键值块共 $(c-1)/c\times2T\,d_{kv}$ 个值，恰好是 all-gather 让每块 GPU 需要接收的量。两种方法的区别在于值何时到达、一块 GPU 同时持有多少，而不在于传输了多少。
```check
i_, n_, c_, k_ = symbols("i_ n_ c_ k_", positive=True, integer=True)
contig_ = i_*n_**2 + n_*(n_ + 1)/2
same(simplify(summation(contig_, (i_, 0, c_ - 1)) - (c_*n_)*(c_*n_ + 1)/2), 0)
chunk_ = lambda j0_: j0_*k_**2 + k_*(k_ + 1)/2
same(simplify(chunk_(i_) + chunk_(2*c_ - 1 - i_) - (2*c_*k_**2 + k_)), 0)
same(simplify(c_*(2*c_*k_**2 + k_) - (2*c_*k_)*(2*c_*k_ + 1)/2), 0)
same(131072//16, 8192)
slow_ = 15*8192**2 + 8192*8193//2
same(slow_, 1040191488)
mean_ = Rational(131072*131073, 2*16)
same(mean_, 536875008)
rounds(mean_/slow_*100, "51.6")
same(32*4096**2 + 4096, 536875008)
dkv0_, T0_ = symbols("dkv0_ T0_", positive=True)
same(simplify((c_ - 1)*2*(T0_/c_)*dkv0_ - (c_ - 1)/c_*2*T0_*dkv0_), 0)
same(limit(((c_ - 1)*n_**2 + n_*(n_ + 1)/2)/(n_*(n_ + 1)/2), n_, oo), 2*c_ - 1)
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么常规张量并行通常留在节点内部？
- [ ] 它的集合通信只能在 NVLink 上运行
- [x] 它在每个块中都对激活值做 all-reduce，每次都要等待结果，而且其字节数随词元数增长
- [ ] 它对优化器状态分片，而优化器状态必须留在本地
> 对 Llama 3 70B 的一层，all-reduce 在 NVLink 上的代价是计算的 13.6%，在 50 GB/s 的网络上是 122%。

? 与 GPipe 相比，1F1B 改变了什么？
- [ ] 它消除了气泡
- [ ] 它把气泡减半
- [x] 气泡不变，但它最多只持有 $p$ 个而不是 $m$ 个微批量的激活值
> 两者都空闲一步的 $(p-1)/(m+p-1)$；在 $p=4$、$m=32$ 时，第一个阶段在 1F1B 下最多持有 4 个微批量，在 GPipe 下持有 32 个。缩小气泡的是交错。

? 为什么动手计算的流水线使用不绑定的嵌入？
- [ ] 绑定的嵌入无法以 float32 训练
- [x] 嵌入位于第一个阶段，输出层位于最后一个阶段，所以共享的矩阵需要在两者之间把它的两个梯度相加，而这里采用的 PyTorch 调度不会自动做这件事
- [ ] 不绑定的嵌入让模型更快
> Megatron-LM 通过在最后一个阶段保存一份副本、每步对两份副本的梯度做 all-reduce 来保持绑定。
```
