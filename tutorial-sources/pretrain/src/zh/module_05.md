---
title: 数据并行
part: 2
minutes: 90
needs: 本系列模块 1 到 4；[AI 系统，模块 7](../ai-systems/module_07_ZH.html)
lead: 将每个批次分给多台设备，测量 DDP 交换梯度的通信量，并将分布式训练结果与单进程基准对照。
goals:
  - 用 `torch.distributed` 启动进程，使用它的集合通信，并按每个 rank 发送的字节数估算每种集合通信的代价；环形 all-reduce 从每个 rank 发出缓冲区的 $2(W-1)/W$，在 8 块 GPU 上，124M 模型的 float32 梯度每步每块 GPU 要发送 865 MB
  - 说明 DDP 做什么，并在 CPU 进程上测量：构造时的广播、在反向传播期间做 all-reduce 的梯度桶，以及梯度累积下的 `no_sync`
  - 让 $W$ 个进程合起来使用相同的全局批次 $B=b\,m\,W$，控制随机性，在 $B$ 改变时重新选择学习率，并用 `torchrun` 启动训练
---

模块 9 计划用 100 亿个词元（token）训练本系列的 124M 模型。按 40% 的 MFU 估算，一块 H100 每秒处理约 463,000 个词元，需要六小时。如果每块 GPU 都能保持这一速率，八块只需 45 分钟。采用**数据并行**（data parallelism）时，每台设备都保存完整的模型，用分到的那部分批次数据训练。$W$ 个进程从相同的权重出发，在更新本地副本前对梯度求平均。本课用 PyTorch 2.16 追踪这一过程，从 `torch.distributed` 的集合通信讲到能让通信与反向传播重叠的 `DistributedDataParallel`（DDP）。实验将四个 CPU 进程与全局批次相同的单进程作比较，用自定义的环形算法统计每个 rank 发送的梯度数据量。

```check
rate5_ = Rational(4, 10)*989*10**12/854654976
rounds(rate5_/1000, "463")
rounds(9999745024/rate5_/3600, "6.0")
rounds(9999745024/(8*rate5_)/60, "45")
```

## 进程、rank 与集合通信 {#collectives}

这里的实现为每台设备启动一个进程。协同工作的进程组成一个**进程组**（process group），每个进程有一个 **rank**（进程编号），从 0 到 $W-1$，其中 **world size**（进程总数）$W$ 是进程的个数。在集群上，每个进程还有一个**本地 rank**（local rank），即它在自己所在服务器的各进程中的序号，由它选定所用的 GPU。进程通过 `dist.init_process_group` 加入默认进程组。默认情况下（`init_method="env://"`），它读取四个环境变量：`RANK`、`WORLD_SIZE`，以及 `MASTER_ADDR` 和 `MASTER_PORT`，后两者给出键值存储的主机地址和端口。这个存储可以由 rank 0 或启动器提供，各进程通过它找到彼此。在 GPU 服务器上，这些变量由启动器设置，通常是 `torchrun`（见下文）。本项目的 `launch` 为本系列在 CPU 上的演练派生出各个进程，它自己设置地址和一个空闲端口，并把 rank 和 world size 传给每个进程。

**后端**（backend）负责传输张量。[PyTorch 建议](https://docs.pytorch.org/docs/stable/distributed.html)在 NVIDIA GPU 上使用 **NCCL**，在 CPU 上使用 **Gloo**。使用 NCCL 时，每个进程都要独占自己使用的 GPU。进程组操作的默认超时时间为 NCCL 10 分钟、其他后端 30 分钟。超时可能使进程失败，所以启动器需要处理工作进程故障（模块 8）。模块 6 和 7 将用设备网格（device mesh）把 rank 划分到更多进程组中。

**集合通信**（collective）是一个进程组的所有 rank 一起调用的操作，每个 rank 各带一个形状约定好的张量。AI 系统，模块 7 定义了[六种标准的集合通信](../ai-systems/module_07_ZH.html#collectives)；数据并行和分片需要其中四种，`torch.distributed` 以函数的形式提供它们：

- `dist.all_reduce(t)` 把每个 rank 上的 `t` 替换为它在所有 rank 上的和（其他归约方式用 `op=` 指定）。
- `dist.all_gather_into_tensor(out, t)` 把每个 rank 的 `t` 按 rank 顺序填进 `out`，后者的长度是 `t` 的 $W$ 倍。
- `dist.reduce_scatter_tensor(out, t)` 在所有 rank 上对 `t` 求和，把和等分为 $W$ 份，给 rank $r$ 留下第 $r$ 份。
- `dist.broadcast(t, src)` 把 rank `src` 的 `t` 复制到每个 rank。

默认的同步调用在 CPU 张量上会等操作完成再返回。在 CUDA 上，调用返回时 GPU 可能仍在工作。同一条流上的后续操作会按顺序使用结果，换到另一条流则可能需要显式同步。设置 `async_op=True` 后，调用会返回一个工作句柄，应在使用结果前通过句柄等待。组内所有 rank 必须以相同的顺序发起相互匹配的集合通信，否则可能报错、挂起，甚至产生错误结果。

集合通信的代价主要在于每个 rank 必须发送的字节数。AI 系统，模块 7 把一次传输的代价记为[延迟加上字节数除以带宽](../ai-systems/module_07_ZH.html#alpha-beta)，即 $\alpha+n/\beta$，并推导了环形全归约（all-reduce）。对训练中的大张量，带宽项占主导，它的系数就是每个 rank 发送的字节数。在**环**（ring）中，每个 rank 向下一个 rank 发送，从上一个 rank 接收。环形 reduce-scatter 需要 $W-1$ 步；每一步中，每个 rank 传出缓冲区的 $W$ 分之一，并把收到的那一块加到自己的对应块上，这样在最后一步之后，每个 rank 都持有一块在所有 rank 上求和的结果。环形 all-gather 再用 $W-1$ 步把完成的各块传一圈，两者合起来就是环形 all-reduce。下表假设各分块等大，$n$ 是完整缓冲区的字节数，对 all-gather 指收集后的完整输出。广播一行给出多 rank 时根进程至少要发出的数据量。

| 集合通信 | 每个 rank 最终得到 | 每个 rank 或指定根进程发送的字节数 |
|---|---|---|
| All-reduce | 整个和 | $2(W-1)n/W$ |
| Reduce-scatter | 和的 $1/W$ | $(W-1)n/W$ |
| All-gather | 全部 $W$ 块 | $(W-1)n/W$ |
| 广播（broadcast） | 根进程的缓冲区 | $n$，由根进程发送 |

[NVIDIA 的 nccl-tests](https://github.com/NVIDIA/nccl-tests/blob/master/doc/PERFORMANCE.md) 用表中的系数把算法带宽换算成**总线带宽**（bus bandwidth）。先用完整缓冲区大小除以耗时，再乘以相应系数。all-reduce 的系数为 $2(W-1)/W$，reduce-scatter 和 all-gather 为 $(W-1)/W$，广播为 1。这个归一化速率便于与硬件上限比较，各条链路的实际流量还取决于拓扑和算法。在相同精度下，一次环形 all-reduce 的数据量是其中任一阶段的两倍。4 个 rank 时，每个 rank 发送 1.5 个缓冲区的数据，8 个时发送 1.75 个，随 $W$ 增大逐渐趋近 2。固定全局批次时，每台设备分担的计算量却在减少。NCCL 还可用树形算法降低延迟（[AI 系统，模块 7](../ai-systems/module_07_ZH.html#alpha-beta)）。

::: example 124M 模型的梯度要花多少
本系列的 124M 模型有 123,587,328 个参数。在本项目训练所用的自动混合精度（autocast）下，权重保持 float32，梯度也是：494,349,312 字节。在 8 块 GPU 上，环形 all-reduce 从每块 GPU 发出 $2\times\tfrac78\times494{,}349{,}312=865{,}111{,}296$ 字节，即每步 865 MB。忽略延迟，假设能用足 NVLink 的单向 450 GB/s 带宽，这需要 1.92 ms；按服务器之间网络的 50 GB/s 计（[AI 系统，模块 7](../ai-systems/module_07_ZH.html#links)），需要 17.3 ms。假设 8 块 H100 单算计算部分能达到稠密计算峰值的 40%，一个 524,288 词元的步的运算需要 141.6 ms，所以如果没有任何东西把它隐藏起来，all-reduce 在服务器内部会使每步增加 1.4%，跨服务器则增加 12.2%。改为对梯度的 bf16 副本做 all-reduce，两者都会减半。若使用完整分布式训练步实测的 MFU，就不能再重复计入这段通信时间。
```check
N5_ = 123587328
g5_ = 4*N5_
same(g5_, 494349312)
ring5_ = 2*Rational(7, 8)*g5_
same(ring5_, 865111296)
rounds(ring5_/Float(450e9)*1000, "1.92")
rounds(ring5_/Float(50e9)*1000, "17.3")
step5_ = 524288*854654976/(8*Rational(4, 10)*989*10**12)
rounds(step5_*1000, "141.6")
rounds(ring5_/Float(450e9)/step5_*100, "1.4")
rounds(ring5_/Float(50e9)/step5_*100, "12.2")
same(2*Rational(3, 4), Rational(3, 2))
same(2*Rational(7, 8), Rational(7, 4))
```
:::

::: widget name=layout
选择 8 块 GPU 上的 124M 模型，数据并行为 8，张量、流水线和上下文并行为 1，不分片，“fp32 加 bf16 autocast”，$b=64$，$m=1$，$T=1{,}024$：数据一行显示的就是例题中每块 GPU 每步的 865 MB。把 GPU 数和数据并行都加倍。每块 GPU 的通信量增长多少？它的内存和全局 batch 又会怎样？
:::

## DDP 做什么 {#ddp}

`torch.nn.parallel.DistributedDataParallel`，即 **DDP**，使模型成为数据并行的：在 `init_process_group` 之后写 `model = DDP(model)`，在 GPU 上再加 `device_ids=[local_rank]`。[Li 等（2020）](https://arxiv.org/abs/2006.15704)描述了它的设计。在 PyTorch 2.16 中，它做四件事。

1. 默认情况下，构造函数检查各 rank 的参数形状，并**广播** rank 0 的参数和缓冲区。各 rank 必须按相同顺序注册相同的模型。2.16 版实现以 250 MiB 为目标大小，将张量分组广播。单个张量可以超过这个目标。DDP 还会注册钩子来检测可训练参数的梯度何时就绪。
2. 在前向传播中，它在本地的微批量上运行本地模型。默认情况下（`forward_sync_buffers=True`），它可能先再次广播 rank 0 的缓冲区，这是为训练中会变化的缓冲区准备的，例如批归一化（batch norm）的滑动统计量。
3. 反向传播时，DDP 把梯度分组，装入扁平的缓冲区，称为**桶**（bucket）。一个桶的最后一个梯度就绪、排在它前面的桶都已发起通信后，就能对它发起异步 all-reduce。这样，通信可以和前面各层的计算重叠。默认的归约器对 $W$ 个 rank 求平均。`backward()` 返回后，优化器就可以在同一条流上使用 `.grad` 中的平均梯度。
4. 各 rank 在本地更新权重。只要优化器状态和平均梯度相同，各 rank 的更新就相同。常规 DDP 训练无需每步广播权重。每个 rank 都保存完整的训练状态，即混合精度 AdamW 的每个参数 16 字节（[基础模型与预训练，模块 12](../llm/module_12_ZH.html#memory)），模块 6 的分片要去掉的正是这部分。

本例中每个 rank 对 $b$ 个等长序列取平均，没有屏蔽任何目标词元。将 $W$ 个局部梯度取平均，得到的就是全局平均损失的梯度。若各 rank 的有效目标数不同，等权平均各 rank 就不对了。只考虑一个微批量时，可以在反向传播前把本地损失之和乘以 $W$，再除以全局有效目标数。这种比较还假设每个样本上的模型计算相同。随机掩码或局部批次统计量不同，也可能改变梯度。即使在本例的确定性计算中，并行布局也会改变浮点求和的顺序（模块 1）。

桶在延迟与重叠（overlap）之间做权衡。对 124M 模型，如果每个参数张量做一次 all-reduce，每步就要付出 110 次延迟 $\alpha$；如果把所有梯度一次做 all-reduce，又要等到反向传播结束才能开始。在本课测试的 [DDP 实现](https://github.com/pytorch/pytorch/blob/main/torch/nn/parallel/distributed.py)中，不指定桶大小时，重建后的桶默认以 `bucket_cap_mb=25` MiB 为目标，第一个桶则以 1 MiB 为目标，以便尽早发起通信。一达到目标，桶就关闭。单个大梯度不会被拆分，所以桶可能远大于目标值。每个 rank 必须以相同的顺序对相同的桶做 all-reduce，所以 DDP 只在桶 $i$ 之后才开始桶 $i+1$。顺序决定了重叠：一个桶要等它的最后一个梯度就绪才就绪，所以一个桶里应当装那些同时完成的梯度。在 PyTorch 2.16 中，除非被告知某些参数可能得不到梯度（`find_unused_parameters=True`），DDP 在第一步把这个模型中同一数据类型的稠密梯度放进一个桶，记下梯度到达的顺序，并在第二步之前按这个顺序重建各个桶。反向传播从输出层往回走到嵌入，所以最后几个块的梯度最先到达，它们的桶在更靠前的块的梯度还在计算时就做了 all-reduce。嵌入是第一层，所以它的梯度最后到达，装着它的那个桶与任何计算都不重叠。在本系列的模型中，嵌入矩阵同时也是输出层，它在输出层那一部分的梯度最先算出，但这个共享矩阵的梯度要等两部分都加上之后才算完成，那已是反向传播的最后时刻。[AI 系统，模块 8](../ai-systems/module_08_ZH.html#communication) 建模了重叠能隐藏多少通信；练习 5.3 把它用于这些桶。

::: example 124M 模型的桶
动手计算用默认上限把 124M 模型包装进 DDP，并记录它的桶。第一步在全部 110 个张量都完成之后，对一个装有全部 123,587,328 个梯度的桶做 all-reduce。从第二步起共有 13 个桶。第一个装最终归一化的增益和最后一个块的 `w2`，共 1,573,632 个梯度，6.00 MiB：加入 `w2` 的 6 MiB 后它超过了 1 MiB。接下来的 11 个桶各装 7,079,424 个梯度，27.01 MiB：正好一个块，从一个块的 `w3` 到下一个块的 `w2`，在超过 25 MiB 时关闭。最后一个桶装块 0 的其余部分和嵌入，共 44,140,032 个梯度，168.38 MiB，占全部梯度的 35.7%，要等全部梯度就绪才做 all-reduce。在 8 块 GPU 上，它的环从每块 GPU 发出 $1.75\times176{,}560{,}128$ 字节，经 NVLink 需要 0.687 ms，按 50 GB/s 需要 6.18 ms，这是只计带宽的理想估算。
```check
blk5_ = 4*768**2 + 3*768*2048 + 2*768
same(blk5_, 7079424)
same(768 + 768*2048, 1573632)
rounds(Rational(1573632*4, 2**20), "6.00")
rounds(Rational(768*2048*4, 2**20), "6.00")
rounds(Rational(7079424*4, 2**20), "27.01")
same(blk5_ - 768*2048 + 50304*768, 44140032)
same(1573632 + 11*7079424 + 44140032, 123587328)
same(12*blk5_ + 50304*768 + 768, 123587328)
rounds(Rational(44140032*4, 2**20), "168.38")
rounds(Rational(44140032, 123587328)*100, "35.7")
same(44140032*4, 176560128)
rounds(Rational(7, 4)*176560128/Float(450e9)*1000, "0.687")
rounds(Rational(7, 4)*176560128/Float(50e9)*1000, "6.18")
```
:::

另有三项设置对本系列的模型有影响。`forward_sync_buffers` 控制前向传播时的缓冲区广播。旧参数 `broadcast_buffers` 已弃用。关闭前向传播时的同步，仍允许 DDP 在构造时同步缓冲区。本系列的模型只有 RoPE 表这一种缓冲区，它们是每个 rank 都以同样方式算出的常量，124M 模型为 262,144 字节，所以 `forward_sync_buffers=False` 能省掉每步一次毫无作用的集合通信。**通信钩子**（communication hook）用 `model.register_comm_hook(state, hook)` 注册，它把每个桶的 all-reduce 替换为以桶为输入、返回一个装有结果的 future 的任意函数。PyTorch 自带 `bf16_compress_hook`，它对每个桶的 bf16 副本做 all-reduce，字节数减半，代价是以 bf16 对梯度求和；动手计算用一个自己写的钩子来统计字节数。最后，`gradient_as_bucket_view=True` 使参数的 `.grad` 成为桶的视图，第一次迭代后，最多可省下相当于一份梯度的内存。自定义通信钩子还要负责对梯度求平均。

模块 3 的梯度累积（gradient accumulation）还需注意同步时机。一个含 $m$ 个微批量（micro-batch）的步要做 $m$ 次反向传播，而 DDP 在每一次中都做 all-reduce，以 $m$ 倍的通信量得到同样的结果：求和式 all-reduce 是线性的，所以先对每个微批量的梯度求平均再相加，与先相加再求一次平均结果相同。`model.no_sync()` 关闭 all-reduce。在它里面，梯度在本地累积，在它外面的下一次反向传播对累积起来的和做 all-reduce。文档提醒，前向传播也必须放在这个上下文里，因为 DDP 在前向传播期间就决定了反向传播是否同步。本项目的 `train_step` 把除最后一个微批量之外所有微批量的前向和反向传播都包在其中；nanoGPT 和 llm.c 则直接设置 `model.require_backward_grad_sync`，也就是 `no_sync` 所切换的那个标志。

::: example 累积与 all-reduce
llm.c 的 PyTorch 脚本在 8 块 GPU 上训练 GPT-2 small，微批量为 32 个 1,024 词元的序列，每步 524,288 个词元，所以 $m=524{,}288/(32\times1{,}024\times8)=2$。只在第二个微批量上同步时，对本系列 124M 模型的 float32 梯度，每块 GPU 每步发送 865 MB；两个微批量都做 all-reduce 则要发送 1.73 GB。动手计算在它自己的模型上测得了同样的 2 倍：用 `no_sync` 时每个 rank 3,737,472 字节，不用时 7,474,944 字节，两种情况下的梯度相差在 $10^{-6}$ 以内。
```check
same(Rational(524288, 32*1024*8), 2)
same(2*865111296, 1730222592)
rounds(Float(1730222592)/10**9, "1.73")
same(2*3737472, 7474944)
```
:::

## W 个进程上的同一次运行 {#consistency}

一个数据并行的步有三个大小：每个 rank 上每个微批量 $b$ 个序列，每步 $m$ 个微批量，以及 $W$ 个 rank。优化器看到的**全局 batch**（global batch）由
$$
B=b\,m\,W
$$
个长为 $T$ 个词元的序列组成。学习率、学习率调度和词元预算都是针对某一个 $B$ 设定的，所以 GPU 数目改变时，稳妥的做法是保持 $B$ 不变，改变 $b$ 或 $m$。llm.c 的训练脚本根据每步的目标词元数算出 $m$，nanoGPT 的训练脚本则把累积步数除以 $W$：两者都在 $W$ 改变时保持 $B$。使用本项目的数据加载器时（后面几段会解释），保持 $B$ 就保持了完全相同的 batch，所以在任何能整除 $B$ 的 $W$ 上都能使用相同的数据，前提是每个全局微批量也能按 rank 均分。

::: example GPU 数量改变时保持全局批次不变
模块 9 为 124M 模型做的计划取 $B=512$ 个 1,024 词元的序列，每步 524,288 个词元，拆成 $W=8$ 上的 $b=64$、$m=1$。在两台服务器的 16 块 GPU 上，同样的 $B$ 是 $32\times1\times16$；在 4 块 GPU 上是 $64\times2\times4$；在一块 GPU 上，借助模块 3 的梯度累积，是 $64\times8\times1$。nanoGPT 的 GPT-2 配置取 $12\times5\times8=480$ 个序列，每步 491,520 个词元；llm.c 的 PyTorch 脚本取 $32\times2\times8=512$。动手计算在 4 个 rank 上运行 $4\times2\times4$，在 2 个 rank 上运行 $8\times2\times2$：与单个进程的 $16\times2\times1$ 一样，都是每步 32 个序列。
```check
same(64*1*8, 512)
same(512*1024, 524288)
same(32*1*16, 512)
same(64*2*4, 512)
same(64*8*1, 512)
same(12*5*8, 480)
same(480*1024, 491520)
same(32*2*8, 512)
same(4*2*4, 32)
same(8*2*2, 32)
same(16*2*1, 32)
```
:::

如果 $B$ 必须改变，例如 GPU 已经给定而 $b$ 已达到内存上限，就必须重新考虑学习率。对 SGD，[Goyal 等（2017）](https://arxiv.org/abs/1706.02677)提出了**线性缩放规则**（linear scaling rule）：“当 minibatch 大小乘以 k 时，把学习率也乘以 k”；配合预热，这条规则使他们能在 256 块 GPU 上以每个 batch 8,192 张图像、用一小时在 ImageNet 上训练完 ResNet-50。对 Adam，[Malladi 等（2022）](https://arxiv.org/abs/2205.10287)从一个近似该优化器的随机微分方程推导出一条**平方根规则**（square-root rule）：batch 增大到 $\kappa$ 倍时，把学习率乘以 $\sqrt\kappa$，把每个 $\beta$ 设为 $1-\kappa(1-\beta)$，并把 $\epsilon$ 除以 $\sqrt\kappa$。先检查两个新 β 值是否都落在 $[0,1)$ 内。两条规则都只在一定范围内成立。超过[基础模型与预训练，模块 11](../llm/module_11_ZH.html#batch) 的临界 batch 大小（critical batch size）之后，更大的 batch 用多得多的词元只省下很少的步数，而按规则放大的学习率可能导致发散。应当把规则给出的值当作在新 batch 下做一次短扫描的中心，就像模块 4 的扫描那样（练习 5.2）。已发表的配方把两者一起设定：GPT-3 最小的模型有 1.25 亿个参数，以每个 batch 50 万个词元、学习率 $6\times10^{-4}$ 训练；它的 13 亿参数模型则以 100 万个词元、$2\times10^{-4}$ 训练（Brown 等，2020）。

batch 也必须一致。本项目的 `Loader` 在每个 rank 上用同一个随机种子抽取整个全局 batch 的起点，每个微批量 $b\,W$ 个窗口，rank $r$ 保留其中第 $r$ 个长为 $b$ 的切片。这让每个 rank 每个微批量要抽 $b\,W$ 个随机整数而不是 $b$ 个，与一个训练步相比几乎不花什么，却换来三样好处。各 rank 在采样时无需通信：没有哪个 rank 要告诉另一个读什么，也没有文件中的共享位置需要加锁。它们合起来训练的恰好是单个进程会抽到的那个 batch（模块 2 检查过四个 rank 的切片能拼成单个进程的 batch），所以 $W$ 个进程上的运行可以拿单个进程上的运行来检验，动手计算正是这样做的。而且 batch 不依赖于 $W$：在 8 块 GPU 上保存、在 4 块 GPU 上以同样的 $B$ 恢复的运行，会接着看到它本来就会看到的那些 batch，而数据加载器的状态，即一个在每个 rank 上都相同的生成器状态，只需保存一次。

[llm.c 的 PyTorch 数据加载器](https://github.com/karpathy/llm.c/blob/master/train_gpt2.py) 在一个分片内按偏移量 $r\,bT$、$(r+W)\,bT$、$(r+2W)\,bT$ 等依次给 rank $r$ 分配窗口。改变 $W$ 会改变每个 rank 读取窗口的步幅。若全局批次大小不变，在远离分片边界时，各 rank 合起来读取的窗口仍可能相同。[nanoGPT](https://github.com/karpathy/nanoGPT/blob/master/train.py) 以 1337 加 rank 为 torch 设置种子，再用 `torch.randint` 抽取窗口。要精确重放，必须恢复每个 rank 的随机数生成器状态。尤其要避免给每个 rank 配置相同种子、却又不做切片的本地数据加载器。这样 $W$ 个 rank 抽到的窗口都相同。在本例的确定性模型上，它们产生的梯度也相同，花了处理 $B$ 个序列的代价，却只得到 $B/W$ 个序列的梯度。实验将复现这个错误。

模型内部的随机性遵循同样的逻辑。在 DDP 下，初始权重可以因 rank 而异，因为它的构造函数会广播 rank 0 的权重；动手计算在每个 rank 上构建不同的模型，之后发现四个 rank 持有的都是 rank 0 的权重。FSDP2（模块 6）不会自动广播 rank 0 的初始权重，所以本项目在构建模型之前，在每个 rank 上用相同的随机种子设置 torch，无论之后用哪种包装。本例的模型不用 dropout，但一个步内部任何随机的东西，例如 dropout 或随机掩码，都需要有意识地做出选择：每个 rank 抽取相同的随机数，还是抽取不同的随机数，就像单个进程对不同序列抽取的那样。像本项目的数据加载器使用 NumPy 的生成器那样，让数据的随机性使用自己的生成器，可以避免这类选择改变 batch。

有几项职责落在一个 rank 上，通常是 rank 0，而其他 rank 不能因此被绊住。每个 rank 计算自己的微批量的损失，所以本项目的 `train_step` 对记录的损失做 all-reduce，再由 rank 0 打印。权重和优化器状态在每个 rank 上都相同，所以由 rank 0 保存检查点，包括步数、优化器状态、来自 `model.module.state_dict()` 的模型状态（包装器会给每个名字加上 `module.` 前缀）和数据加载器的状态，其他 rank 则在一个屏障（barrier）处等待，直到文件写完。rank 0 可以单独做评估，但要通过 `model.module`，而不是通过包装器：DDP 的前向传播可能以缓冲区的广播开头，这是一次集合通信，rank 0 就会一直等那些没在做评估的 rank，直到超时。本机上一次两个 CPU 进程的运行正是这样。另一种做法是让每个 rank 给一部分留出（held-out）窗口打分，再对各自的和做 all-reduce。

在 GPU 服务器上，进程由 PyTorch 的启动器 **torchrun** 启动。它在每台服务器上启动 `--nproc-per-node` 份脚本，并为每一份设置环境。然后它监视这些进程：如果有一个失败，它就停止所有进程并重启整个进程组，最多 `--max-restarts` 次，所以脚本必须从最近的检查点恢复（模块 8）。下面的简化脚本只保存检查点，加入恢复逻辑前应禁用自动重试。用 `--standalone` 时，它在一台服务器上运行，自己找一个空闲端口；跨服务器时，每台服务器运行同一条命令，各进程在一个会合（rendezvous）端点处相会。[它的文档](https://docs.pytorch.org/docs/stable/elastic/run.html)列出了每个进程收到的内容，并提醒 `RANK` 在重启之间并不固定：重启后的进程可能得到另一个 rank。用本项目的数据加载器，这无关紧要，因为每个 rank 根据分给它的 rank 推出自己的切片，而每个 rank 抽取的都是同一个全局 batch。

```bash norun
# One server of 8 GPUs: the 124M plan
torchrun --standalone --nproc-per-node=8 train_ddp.py

# Two servers of 8 GPUs: the same command on both, meeting at host:port of one of them
torchrun --nnodes=2 --nproc-per-node=8 --max-restarts=0 \
    --rdzv-id=$JOB_ID --rdzv-backend=c10d --rdzv-endpoint=$HOST_NODE_ADDR train_ddp.py

# What each process finds in its environment, here the sixth process of the first command:
#   RANK=5  LOCAL_RANK=5  WORLD_SIZE=8  LOCAL_WORLD_SIZE=8  GROUP_RANK=0 (the server's index)
#   MASTER_ADDR, MASTER_PORT     where the process-group store listens; init_process_group reads them
#   TORCHELASTIC_RESTART_COUNT   how many times the group has been restarted
#   OMP_NUM_THREADS=1            set by torchrun for more than one process per server, unless already set
```

::: compute 四个进程，一次运行
用 DDP 在四个 CPU 进程上、以 gloo 训练本项目的小模型（宽度 64，2 个块，上下文 64，622,912 个参数）20 步，每步 32 个序列，$4\times2\times4$，并与同样全局 batch 下的单个进程比较。在每个 rank 上构建不同的模型，在广播前后各抽查四个嵌入元素；用 `isend` 和 `recv` 写一个环形 all-reduce 来平均梯度，并把它装成 DDP 的通信钩子，让每个 rank 统计自己发送的字节数；包装 DDP 做广播所用的函数，统计它广播了多少；再分别在用和不用 `no_sync` 的情况下运行一个累积步。然后在两个进程上（$8\times2\times2$）用 DDP 自己的 all-reduce 和 `forward_sync_buffers=False` 重复一遍，并在四个进程上用朴素的数据加载器再做一遍。在此之前，先在小张量上调用四种集合通信，并在一个与模型梯度一样大的缓冲区上运行这个环；在此之后，在两个进程上记录 124M 模型的广播和桶。前两个代码块是本项目的代码，改用跨平台启动器，去掉了本课用不到的 `generate`、`evaluate` 和检查点函数。启动器在 macOS 上选择 `spawn`，在 Linux 上选择 `fork`。核心代码的 `train_step` 已经调用 `no_sync` 并对记录的损失做 all-reduce。其余三个代码块是实验。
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
from torch.distributed.algorithms.ddp_comm_hooks.default_hooks import allreduce_hook
from torch.nn.parallel import DistributedDataParallel as DDP


# --- collectives, and a ring all-reduce written with send and recv
def ring_reduce_scatter(chunks):
    """Ring reduce-scatter of W chunks: afterwards this rank holds the sum of chunks[rank] over all ranks.
    In each of W - 1 steps every rank sends one chunk to the next rank and adds the one it receives."""
    rank, world = dist.get_rank(), dist.get_world_size()
    sent = 0
    for s in range(world - 1):
        out, into = chunks[(rank - s - 1) % world], chunks[(rank - s - 2) % world]
        incoming = torch.empty_like(into)
        request = dist.isend(out, (rank + 1) % world)    # send without waiting, so that no rank blocks
        dist.recv(incoming, (rank - 1) % world)
        request.wait()
        into += incoming
        sent += out.numel() * out.element_size()
    return sent


def ring_all_gather(chunks):
    """Ring all-gather: each rank starts with chunks[rank] complete and passes complete chunks along."""
    rank, world = dist.get_rank(), dist.get_world_size()
    sent = 0
    for s in range(world - 1):
        out, into = chunks[(rank - s) % world], chunks[(rank - s - 1) % world]
        request = dist.isend(out, (rank + 1) % world)
        dist.recv(into, (rank - 1) % world)
        request.wait()
        sent += out.numel() * out.element_size()
    return sent


def ring_all_reduce(flat):
    """Sum a 1-D tensor over all ranks, in place: a reduce-scatter, then an all-gather. Returns bytes sent."""
    chunks = list(torch.tensor_split(flat, dist.get_world_size()))   # views into flat
    return ring_reduce_scatter(chunks) + ring_all_gather(chunks)


def collectives(rank, world):
    x = torch.tensor([1.0, 2.0, 3.0, 4.0]) * (rank + 1)
    summed = x.clone()
    dist.all_reduce(summed)                                  # in place: the sum, on every rank
    gathered = torch.empty(world * x.numel())
    dist.all_gather_into_tensor(gathered, x)                 # every rank's x, in rank order
    piece = torch.empty(x.numel() // world)
    dist.reduce_scatter_tensor(piece, x)                     # rank r keeps piece r of the sum
    copied = x.clone()
    dist.broadcast(copied, src=0)                            # rank 0's x, on every rank
    g = torch.randn(622_912, generator=torch.Generator().manual_seed(rank))   # the DDP model's size below
    chunks = list(torch.tensor_split(g.clone(), world))
    rs_bytes = ring_reduce_scatter(chunks)
    ag_bytes = ring_all_gather(chunks)
    reference = g.clone()
    dist.all_reduce(reference)
    return summed, gathered, piece, copied, rs_bytes, ag_bytes, float((torch.cat(chunks) - reference).abs().max())


if __name__ == "__main__":
    out = launch(collectives, 4)
    print("4 gloo ranks; rank r starts with x = (r + 1) * [1, 2, 3, 4]")
    print(f"  all_reduce       every rank: {out[0][0]}  (ranks agree: {all(np.array_equal(o[0], out[0][0]) for o in out)})")
    print(f"  all_gather       every rank: {out[0][1]}")
    print("  reduce_scatter   " + ", ".join(f"rank {r}: {out[r][2]}" for r in range(4)))
    print(f"  broadcast        every rank: {out[3][3]}, rank 0's x")
    n_bytes = 4 * 622_912
    print(f"ring of sends and receives on {n_bytes:,} bytes (622,912 float32 numbers):")
    print(f"  reduce-scatter   each rank sent {[o[4] for o in out]} bytes, {out[0][4] / n_bytes} of the buffer")
    print(f"  all-gather       each rank sent {[o[5] for o in out]} bytes, {out[0][5] / n_bytes} of the buffer")
    print(f"  all-reduce       {out[0][4] + out[0][5]:,} bytes per rank = 2(W-1)/W = {(out[0][4] + out[0][5]) / n_bytes} buffers; "
          f"equal to dist.all_reduce within 1e-5: {max(o[6] for o in out) < 1e-5}")
```
```output
4 gloo ranks; rank r starts with x = (r + 1) * [1, 2, 3, 4]
  all_reduce       every rank: [10. 20. 30. 40.]  (ranks agree: True)
  all_gather       every rank: [ 1.  2.  3.  4.  2.  4.  6.  8.  3.  6.  9. 12.  4.  8. 12. 16.]
  reduce_scatter   rank 0: [10.], rank 1: [20.], rank 2: [30.], rank 3: [40.]
  broadcast        every rank: [1. 2. 3. 4.], rank 0's x
ring of sends and receives on 2,491,648 bytes (622,912 float32 numbers):
  reduce-scatter   each rank sent [1868736, 1868736, 1868736, 1868736] bytes, 0.75 of the buffer
  all-gather       each rank sent [1868736, 1868736, 1868736, 1868736] bytes, 0.75 of the buffer
  all-reduce       3,737,472 bytes per rank = 2(W-1)/W = 1.5 buffers; equal to dist.all_reduce within 1e-5: True
```
```python
if __name__ == "__main__":
    data = prepare_data()  # each worker opens the same read-only training file
ddp_cfg = GPTConfig(context=64, width=64, layers=2, heads=4, kv_heads=2)
ddp_tc = TrainConfig(steps=20, batch_size=16, accum=2, warmup=5, lr=3e-3)   # B = 16 x 2 = 32 sequences


def single(tc, cfg=ddp_cfg):
    """The reference: one process, the whole global batch."""
    torch.manual_seed(0)
    model = GPT(cfg)
    history = train(model, make_optimizer(model, tc), Loader(data.train, tc.batch_size, cfg.context, seed=1), tc, log_every=10)
    return np.array([s["loss"] for s in history]), [p.detach().numpy().copy() for p in model.parameters()]


def count_broadcasts():
    """Count the bytes DDP broadcasts from rank 0, by wrapping the function it broadcasts with (private to
    PyTorch: patched here only to count, in a child process)."""
    sizes, real = [], dist._broadcast_coalesced

    def counting(group, tensors, bucket_bytes, src):
        sizes.append(sum(t.numel() * t.element_size() for t in tensors))
        return real(group, tensors, bucket_bytes, src)

    dist._broadcast_coalesced = counting
    return sizes


def ring_hook(state, bucket):
    """A DDP communication hook: average a bucket of gradients with the ring above, counting the bytes this
    rank sends. It blocks until the ring is done: simple, but nothing overlaps with it."""
    flat = bucket.buffer().div_(dist.get_world_size())
    state["sent"] += ring_all_reduce(flat)
    state["buckets"].append([state["names"][id(p)] for p in bucket.parameters()])
    done = torch.futures.Future()
    done.set_result(flat)
    return done


def ddp_worker(rank, world, train_file, tc):
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    broadcasts = count_broadcasts()
    torch.manual_seed(rank)                       # a different model on every rank, on purpose
    model = GPT(ddp_cfg)
    before = model.tok_emb.weight[0, :4].clone()
    names = {id(p): n for n, p in model.named_parameters()}
    model = DDP(model)                            # checks the shapes, broadcasts rank 0's parameters and buffers
    after = model.module.tok_emb.weight[0, :4].clone()
    at_construction = sum(broadcasts)
    state = {"sent": 0, "buckets": [], "names": names}
    model.register_comm_hook(state, ring_hook)
    opt = make_optimizer(model, tc)
    loader = Loader(tokens, tc.batch_size, ddp_cfg.context, seed=1, rank=rank, world_size=world)
    history, per_step = [], []
    for step in range(tc.steps):
        state.update(sent=0, buckets=[])
        seen = len(broadcasts)
        history.append(train_step(model, opt, loader, tc, step, measure=False))   # no_sync on micro-batch 1
        per_step.append((state["sent"], state["buckets"], sum(broadcasts[seen:])))
    traffic, grads = [], []                       # one more accumulation, with and without no_sync
    for use_no_sync in (True, False):
        probe = Loader(tokens, tc.batch_size, ddp_cfg.context, seed=2, rank=rank, world_size=world)
        state.update(sent=0, buckets=[])
        opt.zero_grad(set_to_none=True)
        for i in range(tc.accum):
            x, y = probe.next_batch()
            skip = use_no_sync and i < tc.accum - 1
            with model.no_sync() if skip else contextlib.nullcontext():   # the forward pass inside it too
                (lm_loss(model(x), y)[0] / tc.accum).backward()
        traffic.append((len(state["buckets"]), state["sent"]))
        grads.append(torch.cat([p.grad.flatten() for p in model.parameters()]))
    return (np.array([s["loss"] for s in history]), [p.detach() for p in model.module.parameters()], before, after,
            at_construction, per_step, traffic, float((grads[0] - grads[1]).abs().max()))


def plain_worker(rank, world, train_file, tc, naive=False):
    """DDP with its default all-reduce and no buffer broadcasts before forward. naive=True gives every rank
    a loader of its own b sequences, all from seed 1: the classic bug."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    broadcasts = count_broadcasts()
    torch.manual_seed(0)
    model = DDP(GPT(ddp_cfg), forward_sync_buffers=False)
    seen = len(broadcasts)
    if naive:
        loader = Loader(tokens, tc.batch_size // world, ddp_cfg.context, seed=1)
    else:
        loader = Loader(tokens, tc.batch_size, ddp_cfg.context, seed=1, rank=rank, world_size=world)
    history = train(model, make_optimizer(model, tc), loader, tc, log_every=10)
    return np.array([s["loss"] for s in history]), [p.detach() for p in model.module.parameters()], sum(broadcasts[seen:])


def gap(a, b):
    return max(float(np.abs(np.asarray(x) - np.asarray(y)).max()) for x, y in zip(a, b))


if __name__ == "__main__":
    ref_loss, ref_w = single(ddp_tc)
    out = launch(ddp_worker, 4, data.train.filename, ddp_tc)
    loss, w, _, after0, init_bytes, per_step, traffic, grad_gap = out[0]
    n_params = sum(p.size for p in ref_w)
    grad_bytes = 4 * n_params
    ring_bytes = 2 * (4 - 1) * grad_bytes // 4
    print(f"DDP on 4 ranks: B = b x m x W = 4 x 2 x 4 = {ddp_tc.batch_size * ddp_tc.accum} sequences of {ddp_cfg.context} tokens, "
          f"{ddp_tc.steps} steps; {n_params:,} parameters, {grad_bytes:,} bytes of float32 gradients")
    print(f"  construction   ranks seeded 0-3 built different weights: {len({o[2].tobytes() for o in out}) == 4}; "
          f"after DDP(), every rank holds rank 0's: {all(np.array_equal(o[3], out[0][2]) for o in out)}")
    print(f"                 rank 0 broadcast {init_bytes:,} bytes = 4 x ({n_params:,} parameters + {init_bytes // 4 - n_params:,} buffer values)")
    first, rebuilt = per_step[0][1], per_step[1][1]
    print(f"  buckets        step 1: {len(first)} bucket of {len(first[0])} tensors, {first[0][0]} first, {first[0][-1]} last; "
          f"from step 2: {len(rebuilt)} bucket, rebuilt in arrival order, {rebuilt[0][0]} first, {rebuilt[0][-1]} last")
    print(f"  each step      {len(per_step[-1][1])} all-reduce; bytes sent by ranks 0-3 in step 20: {[o[5][-1][0] for o in out]}; "
          f"2(W-1)/W x {grad_bytes:,} = {ring_bytes:,} in every step: {all(s == ring_bytes for o in out for s, _, _ in o[5])}")
    print(f"                 buffers broadcast before forward: {sorted({b for _, _, b in per_step})} bytes per step (the RoPE tables)")
    print(f"  no_sync        2 micro-batches with it: {traffic[0][0]} all-reduce, {traffic[0][1]:,} bytes; without it: "
          f"{traffic[1][0]}, {traffic[1][1]:,} bytes; the gradients agree within 1e-6: {grad_gap < 1e-6}")
    print("  one process    losses at steps 1, 5, 10, 15, 20: " + " ".join(f"{x:.2f}" for x in ref_loss[[0, 4, 9, 14, 19]]))
    print("  4 ranks        losses at steps 1, 5, 10, 15, 20: " + " ".join(f"{x:.2f}" for x in loss[[0, 4, 9, 14, 19]]) +
          f"; largest differences: losses {np.abs(loss - ref_loss).max():.0e}, weights {gap(w, ref_w):.0e}")
    print(f"                 the 4 ranks' weights identical: {all(gap(o[1], w) == 0 for o in out)}")
    two = launch(plain_worker, 2, data.train.filename, ddp_tc)[0]
    print(f"  2 ranks        B = 8 x 2 x 2: losses within 1e-5 of one process: {np.abs(two[0] - ref_loss).max() < 1e-5}, "
          f"weights within 1e-5: {gap(two[1], ref_w) < 1e-5}; with forward_sync_buffers=False, {two[2]} bytes broadcast in 20 steps")
    naive_tc = TrainConfig(steps=5, batch_size=16, accum=2, warmup=5, lr=3e-3)
    naive = launch(plain_worker, 4, data.train.filename, naive_tc, True)[0]
    small_loss, small_w = single(TrainConfig(steps=5, batch_size=4, accum=2, warmup=5, lr=3e-3))
    print("  naive loader   losses at steps 1-5: " + " ".join(f"{x:.2f}" for x in naive[0]) + "; B = 32 above: " +
          " ".join(f"{x:.2f}" for x in ref_loss[:5]) + "; one process at B = 4 x 2 = 8: " + " ".join(f"{x:.2f}" for x in small_loss))
    print(f"                 naive run and B = 8 within 1e-5, losses and weights: "
          f"{np.abs(naive[0] - small_loss).max() < 1e-5 and gap(naive[1], small_w) < 1e-5}")
```
```output
DDP on 4 ranks: B = b x m x W = 4 x 2 x 4 = 32 sequences of 64 tokens, 20 steps; 622,912 parameters, 2,491,648 bytes of float32 gradients
  construction   ranks seeded 0-3 built different weights: True; after DDP(), every rank holds rank 0's: True
                 rank 0 broadcast 2,495,744 bytes = 4 x (622,912 parameters + 1,024 buffer values)
  buckets        step 1: 1 bucket of 20 tensors, tok_emb.weight first, norm.weight last; from step 2: 1 bucket, rebuilt in arrival order, norm.weight first, tok_emb.weight last
  each step      1 all-reduce; bytes sent by ranks 0-3 in step 20: [3737472, 3737472, 3737472, 3737472]; 2(W-1)/W x 2,491,648 = 3,737,472 in every step: True
                 buffers broadcast before forward: [4096] bytes per step (the RoPE tables)
  no_sync        2 micro-batches with it: 1 all-reduce, 3,737,472 bytes; without it: 2, 7,474,944 bytes; the gradients agree within 1e-6: True
  one process    losses at steps 1, 5, 10, 15, 20: 9.02 8.79 8.25 7.86 7.63
  4 ranks        losses at steps 1, 5, 10, 15, 20: 9.02 8.79 8.25 7.86 7.63; largest differences: losses 6e-07, weights 2e-06
                 the 4 ranks' weights identical: True
  2 ranks        B = 8 x 2 x 2: losses within 1e-5 of one process: True, weights within 1e-5: True; with forward_sync_buffers=False, 0 bytes broadcast in 20 steps
  naive loader   losses at steps 1-5: 9.02 9.03 9.01 8.96 8.92; B = 32 above: 9.02 9.01 8.99 8.94 8.79; one process at B = 4 x 2 = 8: 9.02 9.03 9.01 8.96 8.92
                 naive run and B = 8 within 1e-5, losses and weights: True
```
```python
big = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)   # the series' 124M model


def bucket_worker(rank, world, train_file):
    """The 124M model under DDP with its default buckets: what is broadcast, and which gradients each bucket
    holds and how many of them were complete when it was all-reduced. One sequence of 16 tokens per rank."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    broadcasts = count_broadcasts()
    torch.manual_seed(0)
    model = GPT(big)
    names = {id(p): n for n, p in model.named_parameters()}
    ready = []                                    # names of the parameters whose gradient is complete
    for name, p in model.named_parameters():
        p.register_post_accumulate_grad_hook(lambda p, name=name: ready.append(name))
    model = DDP(model, gradient_as_bucket_view=True)   # gradients kept in the buckets: one copy fewer
    at_construction = sum(broadcasts)
    state = {"log": []}

    def logging_hook(state, bucket):              # note the bucket, then DDP's default all-reduce
        tensors = [names[id(p)] for p in bucket.parameters()]
        state["log"].append((bucket.buffer().numel(), len(ready), tensors[0], tensors[-1]))
        return allreduce_hook(None, bucket)

    model.register_comm_hook(state, logging_hook)
    x, y = Loader(tokens, 2, 16, seed=1, rank=rank, world_size=world).next_batch()
    steps = []
    for step in range(2):
        state["log"], ready[:] = [], []
        seen = len(broadcasts)
        model.zero_grad(set_to_none=True)
        lm_loss(model(x), y)[0].backward()
        steps.append((list(state["log"]), sum(broadcasts[seen:])))
    return at_construction, steps, len(ready)


if __name__ == "__main__":
    at_construction, steps, n_tensors = launch(bucket_worker, 2, data.train.filename)[0]
    N = sum(n for n, *_ in steps[1][0])
    print(f"the 124M model under DDP on 2 ranks: {N:,} parameters in {n_tensors} tensors, {4 * N:,} bytes of float32 gradients")
    print(f"  construction   rank 0 broadcast {at_construction:,} bytes = 4 x ({N:,} parameters + {at_construction // 4 - N:,} buffer values)")
    print(f"  each forward   {steps[0][1]:,} and {steps[1][1]:,} bytes of buffers broadcast in steps 1 and 2")
    log1 = steps[0][0]
    print(f"  step 1         {len(log1)} bucket of {log1[0][0]:,} gradients, all-reduced when {log1[0][1]} of {n_tensors} were complete")
    print(f"  step 2         {len(steps[1][0])} buckets, rebuilt with a 25 MiB cap (1 MiB for the first), in the order they were all-reduced:")
    print("    bucket   gradients     MiB  complete  first tensor ... last tensor")
    for i, (n, done, first, last) in enumerate(steps[1][0]):
        print(f"    {i:4d} {n:12,d} {4 * n / 2**20:8.2f} {done:5d}     {first} ... {last}")
```
```output
the 124M model under DDP on 2 ranks: 123,587,328 parameters in 110 tensors, 494,349,312 bytes of float32 gradients
  construction   rank 0 broadcast 494,611,456 bytes = 4 x (123,587,328 parameters + 65,536 buffer values)
  each forward   262,144 and 262,144 bytes of buffers broadcast in steps 1 and 2
  step 1         1 bucket of 123,587,328 gradients, all-reduced when 110 of 110 were complete
  step 2         13 buckets, rebuilt with a 25 MiB cap (1 MiB for the first), in the order they were all-reduced:
    bucket   gradients     MiB  complete  first tensor ... last tensor
       0    1,573,632     6.00     2     norm.weight ... blocks.11.mlp.w2.weight
       1    7,079,424    27.01    11     blocks.11.mlp.w3.weight ... blocks.10.mlp.w2.weight
       2    7,079,424    27.01    20     blocks.10.mlp.w3.weight ... blocks.9.mlp.w2.weight
       3    7,079,424    27.01    29     blocks.9.mlp.w3.weight ... blocks.8.mlp.w2.weight
       4    7,079,424    27.01    38     blocks.8.mlp.w3.weight ... blocks.7.mlp.w2.weight
       5    7,079,424    27.01    47     blocks.7.mlp.w3.weight ... blocks.6.mlp.w2.weight
       6    7,079,424    27.01    56     blocks.6.mlp.w3.weight ... blocks.5.mlp.w2.weight
       7    7,079,424    27.01    65     blocks.5.mlp.w3.weight ... blocks.4.mlp.w2.weight
       8    7,079,424    27.01    74     blocks.4.mlp.w3.weight ... blocks.3.mlp.w2.weight
       9    7,079,424    27.01    83     blocks.3.mlp.w3.weight ... blocks.2.mlp.w2.weight
      10    7,079,424    27.01    92     blocks.2.mlp.w3.weight ... blocks.1.mlp.w2.weight
      11    7,079,424    27.01   101     blocks.1.mlp.w3.weight ... blocks.0.mlp.w2.weight
      12   44,140,032   168.38   110     blocks.0.mlp.w3.weight ... tok_emb.weight
```
:::

四种集合通信做的正是它们名字所说的事。all-reduce 在每个 rank 上留下 $[10,20,30,40]$，reduce-scatter 给 rank $r$ 留下这个和的第 $r$ 个数，all-gather 和广播则是复制。用发送和接收搭成的环与 `dist.all_reduce` 的结果之差小于 $10^{-5}$，它的字节数也与表中相符：在 reduce-scatter 中，每个 rank 发送了 2,491,648 字节缓冲区的 0.75，在 all-gather 中又发送了 0.75，共 1.5 个缓冲区，即 $W=4$ 时的 $2(W-1)/W$。

DDP 的构造函数广播了 rank 0 的 622,912 个参数和 RoPE 表的 1,024 个数，共 2,495,744 字节，四个不同的模型都变成了 rank 0 的模型。此后每一步对梯度做一次 all-reduce，每个 rank 发送的梯度数据量为 3,737,472 字节，即 $1.5\times2{,}491{,}648$，与环的公式一致。小模型的梯度即使在重建之后也只构成一个桶：第一个桶要超过 1 MiB 才关闭，而这要等到嵌入到达，它最后到达，占模型参数的 84%。保持 `forward_sync_buffers` 开启时，每一步还在第一个微批量之前广播一次 RoPE 表的 4,096 字节：如果前一次前向传播是在 `no_sync` 下进行的，DDP 就跳过下一次前向传播之前的广播。不用 `no_sync` 时，那个额外的累积步做了两次 all-reduce，共 7,474,944 字节，得到的梯度相差在 $10^{-6}$ 以内。

单进程和四个 rank 的损失在列出的各步都相同（保留两位小数）。20 步中的最大损失差和最终的最大权重差经舍入后分别为 $6\times10^{-7}$ 和 $2\times10^{-6}$。四个 rank 之间的权重数值相等。用两个 rank 和 DDP 自带的 all-reduce 时，与基准的差异也在 $10^{-5}$ 以内。这样的差异符合浮点归约顺序改变时的预期。把指令集限制为 AVX2（`ATEN_CPU_CAPABILITY=avx2 MKL_ENABLE_INSTRUCTIONS=AVX2`）后，四个 rank 与基准的两项差异分别为 $8\times10^{-7}$ 和 $10^{-6}$。使用朴素加载器时，损失和最终权重在测试容差内与 $B=8$ 的单进程相符。第 5 步的损失是 8.92，按预期的 $B=32$ 训练时则为 8.79。

124M 模型在完整规模上展示了同样的机制。它的构造广播了 494,611,456 字节，即它的 123,587,328 个参数和 RoPE 表的 65,536 个数各 4 字节，每次前向传播还要再广播 262,144 字节的表。在第一步中，它唯一的桶要等全部 110 个梯度张量都完成后才做 all-reduce，所以没有任何重叠。在第二步中，在全部梯度就绪之前，重建后的 13 个桶中已有 12 个发起了通信：第一个在 110 个张量中有 2 个完成后发出，第二个在 11 个完成后发出，这时反向传播还有将近十一个块要算，此后每个桶都比前一个晚 9 个张量，即一个块。只有最后一个装着嵌入的桶要等到最后。

```check
same(4*(622912 + 1024), 2495744)
same(2*64*(64 // 4 // 2), 1024)
same(Rational(3737472, 2491648), Rational(3, 2))
same(Rational(1868736, 2491648), Rational(3, 4))
rounds(Rational(8192*64, 622912)*100, "84")
same(4*(123587328 + 65536), 494611456)
same(2*1024*(768 // 12 // 2), 65536)
same(4*65536, 262144)
same([2 + 9*k_ for k_ in range(1, 12)], [11, 20, 29, 38, 47, 56, 65, 74, 83, 92, 101])
holds(Float("8.92") > Float("8.79"))
```

同样的代码路径在 GPU 上是一个简短的脚本。它需要动手计算的前两个代码块。有三处改变：每个进程根据 `LOCAL_RANK` 选取自己的 GPU，后端是 NCCL，训练步把微批量移到 GPU 上，在那里做自动混合精度，并让损失留在 GPU 上，与模块 3 中在一块 GPU 上一样。它用 PyTorch 的 `clip_grad_norm_` 做裁剪，其范数留在 GPU 上，而不用核心代码的 `clip_gradients`，后者要把每个梯度的范数读回主机。先用 GPT-2 分词器编码 FineWeb-Edu，按模块 2 的加载格式写成不带文件头的 uint16 文件，让所有进程都能访问；峰值学习率暂用 llm.c 为 GPT-2 small 设定的值，直到模块 4 的扫描给出另一个值。本页没有运行这个脚本。

```python norun
# train_ddp.py: Module 9's 124M plan on one server of 8 GPUs, started with
#   torchrun --standalone --nproc-per-node=8 train_ddp.py
# It needs the compute block's first two blocks: the project's data, model and training code.
import contextlib
import os

import numpy as np
import torch
import torch.distributed as dist
from torch.nn.parallel import DistributedDataParallel as DDP

rank, world, local_rank = (int(os.environ[k]) for k in ("RANK", "WORLD_SIZE", "LOCAL_RANK"))
device = torch.device("cuda", local_rank)
torch.cuda.set_device(device)
dist.init_process_group("nccl", device_id=device)    # env://: MASTER_ADDR, MASTER_PORT, RANK, WORLD_SIZE

cfg = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)
tc = TrainConfig(steps=19_073, batch_size=512, accum=1,     # B = 64 x 1 x 8 = 32 x 1 x 16 = 512
                 lr=6e-4, warmup=715, schedule="wsd", bf16=True)
tokens = np.memmap("fineweb_edu_gpt2_train.bin", dtype=np.uint16, mode="r")   # written once (Module 2)
loader = Loader(tokens, tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
torch.manual_seed(0)                                  # the same model on every rank, as FSDP2 will need
model = DDP(GPT(cfg).to(device), device_ids=[local_rank],
            forward_sync_buffers=False)               # the RoPE tables are constants
opt = make_optimizer(model, tc)


def ddp_step(model, opt, loader, tc, step):
    """Module 3's fast_step with no_sync on all but the last micro-batch and the loss averaged over the ranks."""
    for group in opt.param_groups:
        group["lr"] = learning_rate(step, tc)
    loss = torch.zeros((), device=device)
    for i in range(tc.accum):
        x, y = (t.to(device, non_blocking=True) for t in loader.next_batch())
        with model.no_sync() if i < tc.accum - 1 else contextlib.nullcontext():
            with torch.autocast(device.type, dtype=torch.bfloat16, enabled=tc.bf16):
                logits = model(x)
            total, ce = lm_loss(logits, y, tc.z_loss)
            (total / tc.accum).backward()
        loss += ce.detach() / tc.accum
    dist.all_reduce(loss, op=dist.ReduceOp.AVG)       # the loss over all ranks' sequences
    grad_norm = torch.nn.utils.clip_grad_norm_(model.parameters(), tc.clip or float("inf"))   # clip 0: none
    opt.step()
    opt.zero_grad(set_to_none=True)
    return loss, grad_norm


for step in range(tc.steps):
    loss, grad_norm = ddp_step(model, opt, loader, tc, step)
    if rank == 0 and (step + 1) % 100 == 0:          # .item() waits for the GPU: only when logging
        print(f"step {step + 1}  loss {loss.item():.3f}  grad norm {grad_norm.item():.3f}")
    if (step + 1) % 1000 == 0:
        if rank == 0:                                # identical on every rank: one copy is enough
            torch.save({"model": model.module.state_dict(), "optimizer": opt.state_dict(),
                        "loader": loader.state_dict(), "step": step + 1}, "checkpoint.pt")
        dist.barrier()                               # nobody reads the file before it is written
dist.destroy_process_group()
```

已发表的运行告诉我们可以期待什么。[llm.c 为 GPT-2 small 写的脚本](https://github.com/karpathy/llm.c/blob/master/scripts/run_gpt2_124M.sh)预计在八块 A100 80GB GPU 上每个 524,288 词元的步约需 300 ms：18,865 步共 94.3 分钟，按当时每节点每小时 14 美元计为 22.01 美元（脚本粗估约 20 美元），模块 9 算出这相当于约 60% 的 MFU。那个脚本运行的是 llm.c 自己的 CUDA 代码，用 `mpirun -np 8` 启动。它的 PyTorch 孪生版本用 `torchrun --standalone --nproc_per_node=8` 启动，微批量为 32 个序列，$m=2$，并用零冗余优化器（ZeRO）的第 1 阶段（模块 6）对优化器状态做分片；llm.c 的 README 称它自己的代码比 PyTorch 版快约 7%。nanoGPT 在八块 A100 40GB GPU 上用 `torchrun` 运行普通的 DDP，在 OpenWebText 上训练 GPT-2 small 600,000 步，每步 491,520 个词元，共约 2,950 亿个词元；[它的 README](https://github.com/karpathy/nanoGPT) 报告约四天达到约 2.85 的损失，而它的配置文件说约五天。在模块 9 计划的 H100 上以 40% MFU 运行，124M 运行的 19,073 步需要 45 分钟，未计入训练步之外的开销。可以在预热后测量完整的训练步耗时，检验这一假设。

```check
rounds(Rational(300, 1000)*18865/60, "94.3")
same(600000*491520, 294912000000)
rounds(Float(294912000000)/10**9, "295")
rounds(19073*step5_/60, "45")
```

## 本站相关内容 {#elsewhere}

[AI 系统，模块 7](../ai-systems/module_07_ZH.html#collectives) 定义集合通信，用[延迟和带宽](../ai-systems/module_07_ZH.html#alpha-beta)估算它们的代价，比较环和树，并给出服务器内部和服务器之间的[链路](../ai-systems/module_07_ZH.html#links)，以及避开慢速链路的分层 all-reduce；[它的模块 8](../ai-systems/module_08_ZH.html#communication) 建模重叠能隐藏多少通信。[AI 系列模块 8](../ai/module_08_ZH.html#s9) 推导数据并行、ZeRO 和全分片数据并行（FSDP）中环形 all-reduce 的通信量，[它的下一节](../ai/module_08_ZH.html#s10)讨论其他并行方式。[基础模型与预训练，模块 11](../llm/module_11_ZH.html#batch) 解释选择 $B$ 背后的临界 batch 大小，[模块 12](../llm/module_12_ZH.html#memory) 统计每个 DDP rank 持有的每个参数 16 字节。在本系列中，模块 2 构建数据加载器，各 rank 保留它的切片；模块 3 累积梯度以达到 $B$；模块 6 对 DDP 复制的状态做分片；模块 8 在集群上运行并重启 `torchrun`；模块 9 规划本课脚本所启动的运行。

## 练习 {#exercises}

:::: exercise 一个 batch，四种布局 {#ex-5-1} ★
模块 9 的 124M 计划把 $B=512$ 个序列拆成 $W=8$ 上的 $b=64$、$m=1$。保持 $B$ 不变且 $b\le64$，给出 16、4 和 1 块 GPU 时的 $b$ 和 $m$。对每种情况以及 8 块 GPU 的情况，在 DDP 对 float32 梯度的环形 all-reduce 中，每块 GPU 每步发送多少字节？用 `no_sync` 和不用时各是多少？
::: solution
16 块 GPU 时 $b=32$，$m=1$；4 块时 $b=64$，$m=2$；一块时 $b=64$，$m=8$。梯度为 $4\times123{,}587{,}328=494{,}349{,}312$ 字节，环每步从每块 GPU 发出其中的 $2(W-1)/W$：16 块 GPU 时为 926,904,960 字节，8 块时为 865,111,296 字节，4 块时为 741,523,968 字节。$m=1$ 时，`no_sync` 没有什么可跳过的。在 4 块 GPU 上，不用它时每块 GPU 要发送两倍的量，即 1,483,047,936 字节。在一块 GPU 上没有任何 all-reduce，`no_sync` 也就无从谈起。从 4 块到 16 块 GPU，每块 GPU 的通信量只从 742 MB 增长到 927 MB，而每块 GPU 分担的运算降为四分之一，所以随着 $W$ 增大，通信在一步中所占的比例越来越大：这正是重叠必须隐藏的那部分。
```check
same(32*1*16, 512)
same(64*2*4, 512)
same(64*8*1, 512)
g1_ = 4*123587328
same(g1_, 494349312)
same(2*Rational(15, 16)*g1_, 926904960)
same(2*Rational(7, 8)*g1_, 865111296)
same(2*Rational(3, 4)*g1_, 741523968)
same(2*741523968, 1483047936)
rounds(Float(741523968)/10**6, "742")
rounds(Float(926904960)/10**6, "927")
```
:::
::::

:::: exercise W 改变时的学习率 {#ex-5-2} ★★
一次运行在 8 块 GPU 上以 $B=512$ 个序列（$b=64$，$m=1$）调好，峰值学习率为 $6\times10^{-4}$，$\beta_1=0.9$，$\beta_2=0.95$。现在它要换到 32 块 GPU 上。(a) 什么样的 $b$ 和 $m$ 能保持 $B$？运行中有什么会改变？(b) 如果每块 GPU 改为保持 $b=64$ 和 $m=1$，$B$、每步词元数以及训练模块 9 的 9,999,745,024 个词元所需的步数各是多少？线性缩放规则给出的峰值学习率是多少？Malladi 等针对 Adam 的规则给出的学习率和两个 β 又是多少？(c) 你会怎么做？
::: solution
(a) $b=16$，$m=1$。用本项目的数据加载器，batch 不变，所以在舍入误差之内运行也不变。每块 GPU 每步的计算量只有原来的四分之一，但仍要发送梯度的 $2\times\tfrac{31}{32}$，即 957,801,792 字节，所以通信在变短的一步中所占的比例更大；而且 16 个序列的微批量对 GPU 的利用可能不如 64 个序列的。(b) $B=64\times1\times32=2{,}048$ 个序列，每步 2,097,152 个词元。同样的词元需要 4,768.25 步，所以取 4,768 步可不超出。batch 增大到 $\kappa=4$ 倍。线性规则给出 $2.4\times10^{-3}$。Malladi 等的规则给出 $\sqrt4\times6\times10^{-4}=1.2\times10^{-3}$，$\beta_1=1-4\times0.1=0.6$，$\beta_2=1-4\times0.05=0.8$，并把 $\epsilon$ 减半。(c) 保持 $B=512$，除非 16 个序列的微批量让 GPU 利用不足；这样学习率、预热和学习率调度都不必改。如果 $B$ 必须增大，就以平方根规则的 $1.2\times10^{-3}$ 为中心，在新的 batch 下做一次短扫描（模块 4），并检查每步 200 万个词元没有远远超出临界 batch 大小（[基础模型与预训练，模块 11](../llm/module_11_ZH.html#batch)），超出之后多出的词元省不了几步。GPT-3 训练它的 1.25 亿参数模型时，每个 batch 是 50 万个词元。
```check
same(Rational(512, 32), 16)
same(2*Rational(31, 32)*4*123587328, 957801792)
same(64*1*32, 2048)
same(2048*1024, 2097152)
same(Rational(9999745024, 2097152), Rational(476825, 100))
holds(4768*2097152 <= 9999745024)
holds(4769*2097152 > 9999745024)
kappa_ = Rational(2048, 512)
same(kappa_, 4)
same(kappa_*Rational(6, 10**4), Rational(24, 10**4))
same(sqrt(kappa_)*Rational(6, 10**4), Rational(12, 10**4))
same(1 - kappa_*(1 - Rational(9, 10)), Rational(6, 10))
same(1 - kappa_*(1 - Rational(95, 100)), Rational(8, 10))
same(1/sqrt(kappa_), Rational(1, 2))
```
:::
::::

:::: exercise 重叠能隐藏什么 {#ex-5-3} ★★★
假设 8 块 H100 在通信前的计算吞吐量是稠密峰值的 40%，124M 计划的一步需要 141.6 ms 的运算。取其中三分之二为反向传播，按各部分的 FLOPs 成比例地花费：先是输出层，然后是从最后一个到第一个的 12 个块。一个词元花费 854,654,976 FLOPs：每个参与乘法的权重 6 次，其中输出层有 38,633,472 个这样的权重，每个块有 7,077,888 个，此外每个块的注意力还有 $12\times768\times1{,}024$。采用动手计算中的 13 个桶：假设桶 0 在输出层反向传播结束时就绪。对 $k$ 从 1 到 11，桶 $k$ 在块 $12-k$ 的反向传播结束时就绪，最后一个桶在整个反向传播结束时就绪；并假设环的流量经过 50 GB/s 的链路。每个桶的 all-reduce 需要多长时间？反向传播隐藏了哪些？还剩多少暴露在外？与不重叠以及使用 `bf16_compress_hook` 的情况比较。
::: solution
一个块的反向传播需要 $\tfrac23\times(6\times7{,}077{,}888+12\times768\times1{,}024)/854{,}654{,}976\times141.6$ ms，即 5.73 ms，输出层需要 25.6 ms。环形 all-reduce 从每块 GPU 发出桶的字节数的 1.75 倍。桶 0 的 6,294,528 字节需要 0.220 ms，每个中间桶的 28,317,696 字节需要 0.991 ms，最后一个桶的 176,560,128 字节需要 6.18 ms。每个中间桶都在下一个块反向传播的 5.73 ms 之内、下一个桶就绪之前完成，所以桶 0 到 11 的 11.1 ms 全被隐藏。最后一个桶在反向传播结束时才开始，增加 6.18 ms，相当于纯计算时间的 4.4%。不重叠时，全部 17.3 ms 都会加上，相当于纯计算时间的 12.2%。以 bf16 对梯度做 all-reduce 时，每次传输都减半，暴露在外的是 3.09 ms，占 2.2%。这个下限由嵌入决定：作为第一层，它最后收到梯度，而 DDP 把一个参数的整个梯度放在同一个桶里。分片（模块 6）以及服务器之间的分层 all-reduce（AI 系统，模块 7）能把它进一步降低。
```check
same(6*(12*7077888 + 38633472) + 12*12*768*1024, 854654976)
stepx_ = 524288*854654976/(8*Rational(4, 10)*989*10**12)
blockx_ = Rational(2, 3)*(6*7077888 + 12*768*1024)/854654976*stepx_
rounds(blockx_*1000, "5.73")
headx_ = Rational(2, 3)*6*38633472/854654976*stepx_
rounds(headx_*1000, "25.6")
same(1573632*4, 6294528)
same(7079424*4, 28317696)
t0x_ = Rational(7, 4)*6294528/Float(50e9)
tkx_ = Rational(7, 4)*28317696/Float(50e9)
tlx_ = Rational(7, 4)*176560128/Float(50e9)
rounds(t0x_*1000, "0.220")
rounds(tkx_*1000, "0.991")
rounds(tlx_*1000, "6.18")
holds(tkx_ < blockx_)
holds(t0x_ < blockx_)
rounds((t0x_ + 11*tkx_)*1000, "11.1")
rounds(tlx_/stepx_*100, "4.4")
rounds(Rational(7, 4)*494349312/Float(50e9)*1000, "17.3")
rounds(Rational(7, 4)*494349312/Float(50e9)/stepx_*100, "12.2")
rounds(tlx_/2*1000, "3.09")
rounds(tlx_/2/stepx_*100, "2.2")
```
:::
::::

## 自测 {#quiz}

```quiz
? 8 块 GPU 每块都持有 494 MB 的 float32 梯度，用环做 all-reduce。每块 GPU 每步大约发送多少？
- [ ] 494 MB
- [x] 865 MB
- [ ] 3.95 GB
> 环形 all-reduce 从每个 rank 发出缓冲区的 $2(W-1)/W$，这里是 1.75 倍：一半在 reduce-scatter 中，一半在 all-gather 中。

? 为什么本项目的数据加载器在每个 rank 上抽取整个全局 batch，再保留自己的切片？
- [ ] DDP 需要每个 rank 上的输入相同
- [x] 各 rank 无需协调，而且合起来训练的恰好是单个进程会训练的那个 batch，前提是 $B$ 和全局微批量都能在 $W$ 个 rank 间均分
- [ ] 每个 rank 的反向传播需要其他 rank 的序列
> 这样，$W$ 个进程上的运行在舍入误差之内就是单个进程的运行，可以拿后者来检验，也可以在另一个 $W$ 上恢复。抽取 $b\,W$ 个随机起点而不是 $b$ 个，几乎不花什么。

? 一步在 2 个微批量上累积梯度。把第一个微批量的前向和反向传播包在 `no_sync` 中，改变了什么？
- [x] 每个梯度桶每步从两次 all-reduce 减至一次，所得梯度在舍入误差范围内相同
- [ ] 梯度：只有第二个微批量的梯度在各 rank 之间求平均
- [ ] 学习率，它必须减半
> all-reduce 是线性的，所以对每个微批量的梯度求平均再相加，等于先相加再求一次平均；动手计算测得用 `no_sync` 时每个 rank 发送 3,737,472 字节，不用时 7,474,944 字节。
```
