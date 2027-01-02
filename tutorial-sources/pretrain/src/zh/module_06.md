---
title: 分片：ZeRO 与 FSDP
part: 2
minutes: 90
needs: 本系列模块 5；[基础模型与预训练，模块 12](../llm/module_12_ZH.html)
lead: 用 FSDP2 把训练状态分片到各个数据并行的 rank 上，测量每个 rank 持有什么、发送什么，并保存一个分片检查点，在不同数目的 rank 上恢复它。
goals:
  - 按 ZeRO 的三个阶段分摊混合精度 AdamW 每个参数的 16 字节，并测量 DDP、ZeRO-1 和 FSDP2；在一个 8 GPU 的节点上，1B 模型的训练状态从每块 GPU 17.15 GB 降到 2.14 GB，而估算的 49.4 GB 激活值和 logits原封不动
  - 配置 FSDP2 的 `fully_shard`、它的预取、`reshard_after_forward`、混合精度和 CPU 卸载，并统计每种选择发送多少数据：ZeRO-3 的元素数是 DDP 的 1.5 倍，权重以 bf16 收集时，每个微批量的字节数与 fp32 DDP 的一步相同
  - 用 `torch.distributed.checkpoint` 异步保存分片检查点，并在不同数目的 rank 上恢复它，接着训练的结果与不间断的运行只相差 float32 舍入误差
---

数据并行（data parallelism；模块 5）让每个 rank（进程编号）都持有一份完整的训练状态：权重、权重的梯度和优化器的矩，对混合精度 AdamW 而言是每个参数 16 字节（[基础模型与预训练，模块 12](../llm/module_12_ZH.html#memory)）。在一个 8 GPU 的节点上训练本系列的 1B 模型，每块 GPU 都持有同样的 17.15 GB；而 Llama 2 7B 的 108 GB，无论由多少块 GPU 分担工作，都放不进任何一块 80 GB 的 GPU。零冗余优化器（ZeRO；Rajbhandari 等，2020）去掉了这些副本：每个 rank 只保留状态的一个分片（shard），其余部分在需要时再取来。本课先算账，再讲工程：PyTorch 实现全分片数据并行（FSDP）的 FSDP2（`fully_shard`，2.16 版）收集什么、何时收集，它的预取（prefetching）、混合精度和卸载（offload）策略，以及分片状态所需的分布式检查点（distributed checkpoint）。动手计算最多用四个 CPU 进程测量张量大小，根据集合通信估算发送量。GPU 上的通信重叠与 CPU 卸载另作讨论。

## ZeRO：把 16 字节分摊开 {#zero}

沿用 [ZeRO 论文](https://arxiv.org/abs/1910.02054)的计法，把 fp16 换成 bf16。在 DDP 下，$W$ 个 rank 中的每一个都为每个参数存储一个 bf16 权重（2 字节）、它的 bf16 梯度（2 字节）以及优化器的 12 字节：一个 fp32 主权重（master weight）和 Adam 的两个 fp32 矩。只有梯度需要每个 rank 的贡献，DDP 可以每步只同步一次。Rajbhandari 等（2020）分三个逐级累加的阶段对模型状态分片，通常称为 ZeRO-1 到 ZeRO-3：**ZeRO-1** 对优化器状态分片，**ZeRO-2** 把梯度也分片，**ZeRO-3** 连权重也分片。[AI 系列模块 8](../ai/module_08_ZH.html#s9) 推导了这三个阶段。下面按每个 rank 每个参数的字节数列出它们：

| 阶段 | 新增分片的部分 | ZeRO 的 2 + 2 + 12 | PyTorch 的 4 + 4 + 8 |
|---|---|---|---|
| DDP | 无 | $16$ | $16$ |
| ZeRO-1 | 优化器状态 | $4+12/W$ | $8+8/W$ |
| ZeRO-2 | 梯度 | $2+14/W$ | $4+12/W$ |
| ZeRO-3（FSDP） | 权重 | $16/W$ | $16/W$ |

之所以有两列，是因为这 16 字节有两种凑法。ZeRO 的计法在 fp32 主权重之外保留 bf16 的权重和梯度。本项目的训练代码所用的 PyTorch 自动混合精度（autocast；模块 3）和本课配置下的 FSDP2 都把 fp32 权重作为唯一一份长期保存的副本，梯度也是 fp32，计算时才转换为 bf16：4 + 4 + 8。完全分片时，两者都是 $16/W$。部分分片的阶段则有差别，因为它们留着不分片的部分不同：按 PyTorch 的计法，ZeRO-1 在每个 rank 上保留每个参数 8 字节，而不是 4 字节。

通信量取决于每个 rank 拥有什么。把 DDP 的全归约（all-reduce）看作一次 reduce-scatter 加上随后的一次 all-gather，每一趟都按完整梯度的 $N$ 个元素来计；按环（ring）算法，每个 rank 每趟发出其中的 $(W-1)/W$（[AI 系统，模块 7](../ai-systems/module_07_ZH.html#collectives)）。在阶段 1 和 2 的理想调度中，一个 rank 只需要自己那个分片上的梯度之和，所以梯度做 reduce-scatter；它更新自己那个分片的权重，再由一次 all-gather 把新权重交给每个 rank：共 $2N$ 个元素，与 DDP 相同。在阶段 3 中，没有哪个 rank 保留完整的权重，所以每一层的权重在其前向传播之前做一次 all-gather，在其反向传播之前再做一次，每次用完就丢弃，梯度则像前面一样做 reduce-scatter：共 $3N$，是 DDP 的 1.5 倍。这种调度增加了通信量，把每个 rank 的常驻状态减到原来的 $1/W$。

::: example ZeRO 论文自己的数字
以论文中的例子，即 64 块 GPU 上一个 75 亿参数的模型为例，数据并行每块 GPU 需要 $16\times7.5=120$ GB 的模型状态。ZeRO-1 需要 $(4+12/64)\times7.5=31.4$ GB，ZeRO-2 需要 $(2+14/64)\times7.5=16.6$ GB，ZeRO-3 需要 $120/64=1.88$ GB。在四块 GPU 上，三个阶段分别为 52.5、41.3 和 30 GB。用 64 块 32 GB 的 V100，单算模型状态，三个阶段分别能容纳 75 亿、140 亿和 1,280 亿参数的模型：140 亿参数的模型在 ZeRO-2 下需要 31.1 GB，1,280 亿参数的模型在 ZeRO-3 下恰好需要 32 GB，按这个预算，后者没给激活值和临时缓冲区留任何空间。按每步的元素数计，阶段 1 和 2 搬运 $N+N=2N$，阶段 3 搬运 $N+N+N=3N$，是前者的 1.5 倍。
```check
psi_ = Rational(75, 10)
same(16*psi_, 120)
rounds((4 + Rational(12, 64))*psi_, "31.4")
rounds((2 + Rational(14, 64))*psi_, "16.6")
rounds(16*psi_/64, "1.88")
same((4 + Rational(12, 4))*psi_, Rational(525, 10))
rounds((2 + Rational(14, 4))*psi_, "41.3")
same(16*psi_/4, 30)
rounds((2 + Rational(14, 64))*14, "31.1")
holds((2 + Rational(14, 64))*14 < 32)
same(Rational(16*128, 64), 32)
same(Rational(3, 1)/2, Rational(3, 2))
```
:::

PyTorch 为 DDP 实现的阶段 1 是 [`torch.distributed.optim.ZeroRedundancyOptimizer`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/optim/zero_redundancy_optimizer.py)，它可以包装兼容的优化器：每个 rank 只更新分配给自己的参数，然后把它们广播（broadcast）给其他 rank。普通 DDP 之前已经对完整梯度做了全归约，所以这些广播会使通信量超过阶段 1 的理想值。llm.c 为 GPT-2 写的 PyTorch 脚本以 `--zero_stage 1` 提供它。这个优化器的文档点明了其中的问题：一个排序贪心算法把整个参数打包分配到各个 rank 上，任何参数都不拆分。最大的张量占主导的模型就很难均衡，在动手计算中，rank 0 持有的矩是它应得份额的 3.5 倍。阶段 3 就是 FSDP。FSDP2 没有单独的阶段 2（FSDP1 有 `ShardingStrategy.SHARD_GRAD_OP`），但设置了 `reshard_after_forward=False` 的 FSDP2 让每一层的权重从前向传播到反向传播一直保持收集后的状态，这种取舍类似于 ZeRO-2。反向传播后，这些参数重新分片。

分片分摊的是状态，而不是激活值。每个 rank 仍要让一整个含 $b$ 个序列的微批量（micro-batch）流过整个模型，它为反向传播保存的张量随 $b$ 和 $T$ 增长，与在 DDP 下一样。对模块 9 的 1B 计划，它们占了内存的大部分。激活检查点（activation checkpointing；模块 3）能缩小它们，张量并行和上下文并行（模块 7）能拆分它们。

::: example 单个节点上的 1B 模型
本系列的 1B 模型有 $N=1{,}071{,}998{,}976$ 个参数。在 $W=8$ 块 GPU 上，它的状态在 DDP 下每块 GPU 占 $16N=17.15$ GB；按 ZeRO 的计法，ZeRO-1 下为 5.90 GB，ZeRO-2 下为 4.02 GB，ZeRO-3 下为 2.14 GB。按 PyTorch 的计法，ZeRO-1 每个参数保留 $8+8/8=9$ 字节，即 9.65 GB；ZeRO-2 保留 $4+12/8=5.5$ 字节，即 ZeRO 计法下阶段 1 的 5.90 GB。模块 9 的微批量含 16 个长 2,048 个词元（token）的序列，按它的估计，其激活值和 logits 占 49.4 GB，与阶段无关，所以一块 GPU 在 DDP 下需要 66.6 GB，在 FSDP 下需要 51.6 GB：分片省下 15.0 GB，而剩下的内存中 96% 是激活值。最大的单个张量是绑定的嵌入，有 $50{,}304\times2{,}048=103{,}022{,}592$ 个参数，它的两个矩占 824 MB。在 8 个 rank 上使用 `ZeroRedundancyOptimizer` 时，这是一个 rank 应得的矩份额（$8N/8$ 字节）的 77%；在 64 个 rank 上，这个份额降到 134 MB，持有嵌入的 rank 承担的是它的 6.2 倍。对 8 个 rank 上本系列的 124M 模型，嵌入 $50{,}304\times768$ 的矩有 309 MB，是一个份额的 2.5 倍。
```check
N1_ = 1071998976
rounds(16*N1_/Float(10**9), "17.15")
rounds((4 + Rational(12, 8))*N1_/Float(10**9), "5.90")
rounds((2 + Rational(14, 8))*N1_/Float(10**9), "4.02")
rounds(Rational(16, 8)*N1_/Float(10**9), "2.14")
same(8 + Rational(8, 8), 9)
rounds(9*N1_/Float(10**9), "9.65")
same(4 + Rational(12, 8), Rational(11, 2))
act1_ = 16*2048*(22*(12*2048 + 4*256 + 6*5632) + 4*50304)
rounds(Rational(act1_, 10**9), "49.4")
rounds((16*N1_ + act1_)/Float(10**9), "66.6")
rounds((2*N1_ + act1_)/Float(10**9), "51.6")
rounds(14*N1_/Float(10**9), "15.0")
rounds(Rational(act1_, 2*N1_ + act1_)*100, "96")
emb_ = 50304*2048
same(emb_, 103022592)
rounds(8*emb_/Float(10**6), "824")
rounds(Rational(8*emb_, N1_)*100, "77")
rounds(Rational(8*N1_, 64)/10**6, "134")
rounds(Rational(8*emb_, Rational(8*N1_, 64)), "6.2")
rounds(8*50304*768/Float(10**6), "309")
rounds(Rational(8*50304*768, Rational(8*123587328, 8)), "2.5")
```
:::

## FSDP2：`fully_shard` {#fsdp}

FSDP2 是 PyTorch 对全分片数据并行的第二个实现，即 `torch.distributed.fsdp.fully_shard`。第一个实现 `FullyShardedDataParallel`（Zhao 等，2023）把每个被包装模块的参数展平成一个 `FlatParameter`。FSDP2 把每个参数表示为一个 **DTensor**，这种张量知道自己的全局形状，并持有其中属于本 rank 的那一份，所以优化器、梯度裁剪和检查点看到的仍是普通的具名参数。TorchTitan 是 PyTorch 官方用于预训练大语言模型的训练框架，它默认使用 FSDP2；其作者报告，对 Llama 2 7B，FSDP2 比 FSDP1 少用 7% 的内存（[Liang 等，2024](https://arxiv.org/abs/2410.06511)）。应用它只需要一个由 rank 组成的设备网格（device mesh）和一个循环：

```python norun
from torch.distributed.device_mesh import init_device_mesh
from torch.distributed.fsdp import fully_shard

mesh = init_device_mesh("cuda", (8,))        # the data-parallel ranks; ("cpu", (4,)) over gloo on a laptop
torch.manual_seed(0)
model = GPT(cfg)                             # every rank builds the same model: FSDP2 does not broadcast
for block in model.blocks:
    fully_shard(block, mesh=mesh)            # one group per block, gathered in one collective
fully_shard(model, mesh=mesh)                # the root: the rest (tied embedding and head, final norm)
opt = make_optimizer(model, tc)              # built after sharding, so Adam's moments are sharded too
```

每次调用把 `module.parameters()` 中尚未被先前调用取走的参数组成一个 **FSDP 组**（FSDP group），所以这些调用要从各个块往上，一直到**根模块**（root），即最外层的模块。每个参数沿第一维被分成 $W$ 份，分法与 `torch.chunk` 相同，因此最后几个 rank 持有的行可能更少，甚至为空：微型模型 8,192 行的嵌入在四个 rank 上各分得 2,048 行。FSDP2 改变模块的类，而不是把它包装起来，所以参数名保持原样，`make_optimizer` 的参数组和核心代码的 `clip_gradients` 都无需改动。

随后由钩子逐组完成工作。在一个组的前向传播之前，一个钩子用 all-gather 把它的参数收集成完整的张量；前向传播之后，如果该组的 `reshard_after_forward` 为真，另一个钩子再把它们释放。在该组的反向传播之前，如果参数已被释放，就再收集一次；它的梯度算出来之后，对梯度做 reduce-scatter，每个 rank 保留自己那几行的平均梯度（默认行为），收集来的权重随即释放。这就是逐块进行的 ZeRO-3 的 $3N$。默认值 `reshard_after_forward=None` 表示除根模块外的每个组都取真。根模块的参数，这里就是兼作输出层的嵌入，是反向传播最先需要的，所以 FSDP2 让它们保持收集状态。出于同样的原因，TorchTitan 的论文让最后一个块也保持收集状态（其代码清单中为 `reshard_after_forward=i < L - 1`）。对每个块都设为假，会让每个块的权重从前向到反向一直保持收集状态：每个微批量每个块少一次收集，代价是这一步中始终有一份未分片的完整权重，这正是 ZeRO-2 的取舍。

FSDP2 在单独的流（stream）上运行它的 all-gather，所以在 GPU 上，下一个组的收集可以与当前组的计算同时进行：这就是**预取**，在前向传播中是隐式的。在反向传播中，每个组的反向传播开始时，FSDP2 预取在前向传播中排在它前面的那个组。FSDP1 把这称为 `BACKWARD_PRE`，还提供了一个预取时机更晚的选项，TorchTitan 的说明指出，它在嵌套模块中可能预取错误的组；FSDP2 只保留了前者。`set_modules_to_forward_prefetch` 和 `set_modules_to_backward_prefetch` 可以显式指定要预取的组，列出两个或更多的组可能重叠（overlap）更多通信，代价是更多内存。在动手计算中，集合通信（collective）的顺序表明了这一点：第一个块反向传播的收集，在第二个块的梯度做 reduce-scatter 之前就已发出。暂不计通信缓冲区，1B 计划的主要内存开销包括 2.14 GB 的分片、根模块从前向传播到反向传播一直保持收集状态的权重（bf16 下 206 MB），以及每个块在被收集和使用期间的 88.1 MB。

在 [`MixedPrecisionPolicy`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/fsdp/_fully_shard/_fsdp_api.py) 中设置 `param_dtype=torch.bfloat16`，FSDP2 就会在收集每个参数时把它转换为 bf16。于是 all-gather 只搬运一半的字节，许多计算和为反向传播保存的激活值也采用 bf16，符合模块 9 的估算假设。算子内部仍可能升精度或保存 fp32 中间结果。autocast 则是逐算子选择精度。分片的 fp32 参数仍是优化器的主副本，所以不必为主副本额外花费内存。第二个字段 `reduce_dtype` 设定梯度 reduce-scatter 的 dtype（数据类型）。留作 `None` 时，它沿用参数的 dtype：自 PyTorch 2.15 起，这意味着 fp32 参数的梯度以 fp32 归约，无论 `param_dtype` 是什么。2.15 之前，梯度以 `param_dtype`，即 bf16，归约。`reduce_dtype=torch.bfloat16` 恢复旧的行为，让 reduce-scatter 减半，代价是用 bf16 的 7 位尾数对 $W$ 个梯度求和。TorchTitan 的默认设置是 bf16 参数和 fp32 归约（Liang 等，2024），动手计算对两者都做了测量。

本项目的代码里藏着一个陷阱。这个策略还会把一个组的前向传播的每个浮点输入转换为 `param_dtype`（`cast_forward_inputs=True`），而核心代码把 RoPE 表作为输入传给每个块。因此在 bf16 参数下，这些表到达时已被舍入为 bf16，每个值最多偏差 0.002；动手计算显示它们确实是这样到达的。本课末尾用于大规模训练的脚本以 fp32 计算旋转，再把结果转换回来，就像 Meta 的 Llama 代码那样，并为各个块关闭输入转换，因为块的另一个输入本来就是 bf16。

`CPUOffloadPolicy()` 把分片的参数、梯度和优化器状态放在主机内存中（默认是锁页内存）。每次 all-gather 之前，把一个分片拷贝到 GPU 上，反向传播期间再把梯度拷贝回来，优化器步在 CPU 上运行。它用主机与设备之间的拷贝（次数取决于收集和梯度同步次数），以及一个以 CPU 速度运行的优化器步，换来 GPU 上 $16/W$ 字节的内存。采用类似思路的 [ZeRO-Offload](https://arxiv.org/abs/2101.06840)（Ren 等，2021）在单块 GPU 上训练了超过 130 亿参数的模型。只有放不下的是状态时，它才有帮助；在 1B 计划中，状态只占 51.6 GB 中的 2.14 GB。

在梯度累积（gradient accumulation）下，FSDP2 默认在每个微批量之后都做 reduce-scatter，所以一个含 $m$ 个微批量的步要发送 $m$ 倍的数据，这正是 [AI 系列模块 8](../ai/module_08_ZH.html#s9) 提醒过的陷阱。除最后一次反向传播外都关闭梯度同步，梯度就保持未分片状态，在本例配置下以 fp32 累积，最后只做一次 reduce-scatter；未分片的梯度驻留时可能额外占用每个参数 4 字节。练习 6.2 为 1B 计划给这些选择算了账。

```python norun
for i in range(tc.accum):                    # m micro-batches of b sequences per optimiser step
    model.set_requires_gradient_sync(i == tc.accum - 1)   # reduce-scatter after the last one only
    x, y = loader.next_batch()
    (lm_loss(model(x), y)[0] / tc.accum).backward()
```

在两个或更多节点上，网格可以有两个维度，即 `init_device_mesh("cuda", (nodes, 8))`。这时 `fully_shard` 沿第二维分片，沿第一维复制：这就是**混合分片**（hybrid sharding，HSDP），它频繁的收集都留在每个节点内部的 NVLink 上，只有梯度分片跨越节点。模块 7 把 FSDP 与张量并行结合起来。

按字节计，混合精度改变了 ZeRO 的计数。假设采用环形算法，每个组做两次收集和一次 reduce-scatter。设每个收集的权重占 $p$ 字节，每个归约的梯度占 $g$ 字节，则每个 rank 每个微批量发送
$$
S_{\rm FSDP}=\tfrac{W-1}{W}\,(2p+g)\,N,
$$
而只同步一次的 DDP 每步发送 $S_{\rm DDP}=2\tfrac{W-1}{W}\,gN$。取 $p=2$、$g=4$，即 bf16 参数下 FSDP2 的默认设置，有 $2p+g=8=2g$：FSDP 的一个微批量的通信代价与 fp32 DDP 的一步相同。

::: example FSDP2 为 1B 计划搬运多少数据
在 8 块 GPU 上，每个 rank 每个微批量为两次收集发送 $2\times\tfrac78\times2N$ 字节的 bf16 权重，再发送 $\tfrac78\times4N$ 字节的 fp32 梯度，共 $7N$，即 7.50 GB：与 DDP 的 fp32 all-reduce 每步发送的 $2\times\tfrac78\times4N$ 一样多。模块 9 的计划每步取 $m=4$ 个微批量，所以 FSDP 每步发送 30.0 GB，是 DDP 的 7.50 GB 的四倍；保持根模块收集状态的 FSDP2 默认设置发送 29.3 GB（练习 6.3）。假设 NVLink 有效带宽为 450 GB/s，发送 30.0 GB 需要 66.7 ms，而按 40% 的模型浮点运算利用率（MFU）计算，一步需要 2.50 s，它只占其中的 2.7%，预取可以隐藏部分开销。按元素计，每个组收集两次，就是 ZeRO 每个微批量的 $3N$。
```check
same(2*Rational(7, 8)*2 + Rational(7, 8)*4, 7)
same(2*Rational(7, 8)*4, 7)
rounds(7*N1_/Float(10**9), "7.50")
rounds(28*N1_/Float(10**9), "30.0")
rounds((28*N1_ - 7*(emb_ + 2048))/Float(10**9), "29.3")
rounds(28*N1_/Float(450*10**9)*1000, "66.7")
f1_ = 6*(22*(2*2048**2 + 2*2048*256 + 3*2048*5632) + 50304*2048) + 12*22*2048*2048
step1_ = 2**20*f1_/(8*Rational(4, 10)*989*10**12)
rounds(step1_, "2.50")
rounds(28*N1_/Rational(450*10**9)/step1_*100, "2.7")
same(2*2 + 4, 2*4)
blk1_ = 2*2048**2 + 2*2048*256 + 3*2048*5632 + 2*2048
rounds(2*blk1_/Float(10**6), "88.1")
rounds(2*(emb_ + 2048)/Float(10**6), "206")
```
:::

::: widget name=layout
选择模型“约 10.7 亿”，8 块 GPU，DP 为 8，TP、PP 和 CP 为 1，混合精度选“fp32 加 bf16 autocast：4 + 4 + 8”（即 bf16 参数下 FSDP2 所持有的），微批量 16，每步 4 个微批量，序列长度 2,048。不分片（DDP）时，每块 GPU 需要 66.6 GB，每步发送 7.50 GB；分片（FSDP）时，分别为 51.6 GB 和 30.0 GB。把“每步微批数 m”设为 1：FSDP 发送 7.50 GB，与 DDP 相同。再选择 7B 模型（“约 67 亿”），其序列长度随之变为 4,096，微批量设为 1：不分片时每块 GPU 需要 126 GB，分片时需要 31.2 GB。
:::

## 分布式检查点 {#dcp}

在 FSDP2 下，`model.state_dict()` 返回每个参数的 DTensor 分片。让每个 rank 像模块 2 那样用 `torch.save` 分别保存到不同路径，会为每个 rank 写一个文件，每个文件只对以同样方式分片的运行有意义；而为了写成单个文件把一切收集到一个 rank 上，会在一处持有一份完整副本（对 1B 模型是 12.86 GB），并让写入串行进行。`torch.distributed.checkpoint`（**DCP**）并行写入，并在加载时重新分片。采用本例默认的文件系统写入器时，每个 rank 把自己的分片写进自己的文件（`__0_0.distcp`、`__1_0.distcp`……），rank 0 写 `.metadata`：每个张量的全局形状，以及每个保存的片段在该张量中的偏移量。加载时，每个 rank 算出它当前的分片覆盖哪些张量的哪些切片，请求相应的切片。底层读取器可能需要读出更大的数据块才能提取这些切片。所以加载的 rank 数不必与保存时相同，分片方式也不必相同（Liang 等，2024）：**重新分片**（resharding）是这种格式自带的功能，前提是键和张量的全局形状兼容。

动手计算中的 `save_sharded` 和 `load_sharded` 就是全部接口。[`get_state_dict(model, opt)`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/checkpoint/state_dict.py) 返回模型和优化器的 state dict（状态字典），使用规范的参数名。分片张量以本地 DTensor 的形式保留，字典中还有计数器等普通值。对还没走过一步的优化器，它先以零梯度、学习率 0 运行一步，好让矩存在，可以加载进去。`dcp.load` 就地填充给定的字典，`set_state_dict` 把它们放进模型和优化器。不是张量的值，例如步数和数据加载器的生成器状态，用 pickle 序列化。每个 rank 必须传入相同的键。只加载来源可信的检查点。

在本例的默认配置下，[`dcp.async_save`](https://github.com/pytorch/pytorch/blob/main/torch/distributed/checkpoint/state_dict_saver.py) 先把状态快照暂存到 CPU 内存，再返回一个 future，由后台线程写出。暂存期间训练仍要暂停。也可用单独的进程写出（`AsyncCheckpointerType.PROCESS`）。异步保存的进程组需要 CPU 后端。脚本用 `init_process_group("cpu:gloo,cuda:nccl")` 初始化训练，专为写入建一个组 `dist.new_group(backend="gloo")`，避免两边的集合通信混在一起。下一次保存前等待这个 future 完成，既能发现写入错误，又能限制暂存所占的内存。新检查点保存成功之前，保留上一个完整检查点。TorchTitan 的作者报告，异步保存把 Llama 3.1 8B 的检查点开销降到原来的五分之一到十五分之一（Liang 等，2024）。

有三个细节常让人出错。使用绑定的嵌入时，模型的 state dict 以两个名字列出共享矩阵，DCP 会把它写两次；在动手计算中，这占张量的 9,572,176 字节中的 2,097,152 字节。DCP 的文档不保证保存的检查点在不同 PyTorch 版本之间兼容，所以一次运行要固定版本，就像本系列固定使用 2.16 一样。还有，需要单个文件的工具也可以得到单个文件：`torch.distributed.checkpoint.format_utils.dcp_to_torch_save(directory, path)` 在单个进程上转换检查点（模块 11 把权重导出为 safetensors）。

::: example 1B 模型的检查点
可恢复的检查点包含 fp32 权重和 Adam 的两个矩，对 1B 模型是 $12N=12.86$ GB，由 8 块 GPU 并行写出，每块 1.61 GB。绑定矩阵再写一次，增加 $4\times103{,}022{,}592$ 字节，即 412 MB，占 3.2%。权重不计重复，按模块 9 假定的 2 GB/s 同步写出，检查点会让训练暂停 6.43 s。改在 16 块而不是 8 块 GPU 上恢复，每个新 rank 需要 0.80 GB。计入重复矩阵后，相应估计值为 13.28 GB、6.64 s 和每个新 rank 0.83 GB，均未计元数据和小计数器。嵌入的 50,304 行保存时每个 rank 6,288 行，加载时每个 rank 3,144 行：新的 rank 5 需要第 15,720 到 18,863 行，即旧 rank 2 写出的第 12,576 到 18,863 行的后一半。
```check
rounds(12*N1_/Float(10**9), "12.86")
rounds(12*N1_/Float(8*10**9), "1.61")
rounds(4*emb_/Float(10**6), "412")
rounds(Rational(4*emb_, 12*N1_)*100, "3.2")
rounds(12*N1_/Float(2*10**9), "6.43")
rounds(12*N1_/Float(16*10**9), "0.80")
duplicate6_ = 12*N1_ + 4*emb_
rounds(Rational(duplicate6_, 10**9), "13.28")
rounds(Rational(duplicate6_, 2*10**9), "6.64")
rounds(Rational(duplicate6_, 16*10**9), "0.83")
same(Rational(50304, 8), 6288)
same(Rational(50304, 16), 3144)
same(5*3144, 15720)
same(6*3144 - 1, 18863)
same(2*6288, 12576)
same(3*6288 - 1, 18863)
same(18863 - 15720 + 1, Rational(6288, 2))
```
:::

::: compute 在四个进程上分片
在 CPU 进程上训练微型模型（宽度 64，2 层，622,912 个参数，其中 84% 在它绑定的 8,192 × 64 嵌入中）。首先直接从张量统计一步之后每个 rank 持有的权重、梯度和 Adam 矩的字节数：单个进程、四个进程上的 DDP 和 ZeRO-1（`ZeroRedundancyOptimizer`）、两个和四个进程上的 FSDP2；以及 1B 模型的一个块在 bf16 权重下为反向传播保留的字节数。然后统计在五种策略下，一个微批量中进入 FSDP2 的 all-gather 和 reduce-scatter 的数据量，与 DDP 的 all-reduce 对照，以及第一个块接收 RoPE 表时的 dtype。在两个和四个进程上用 FSDP2 训练 20 步，与单个进程对照。最后在四个进程上训练 10 步，异步保存，在写文件的同时接着训练，再在两个进程上恢复，完成 20 步。这个代码块沿用 `core.py` 中的数据、模型和训练循环，配以跨平台的 `launch`，不含 `generate`、`evaluate` 以及单进程的 `save_checkpoint` 和 `load_checkpoint`。其余是本课的代码：`shard`（每个块一个组，然后是根模块）、字节统计、模块 3 的 `saved_bytes`、FSDP2 集合通信的计数器，以及 `save_sharded` 和 `load_sharded`。

下面是改编后的核心代码，含 CPU 工作进程启动器。

```python
# Adapted from core.py: data, model, training loop and portable launcher (generate, evaluate and the
# one-process save_checkpoint and load_checkpoint are left out; this lesson saves with torch.distributed.checkpoint).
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

每个 rank 持有什么：

```python
from torch.distributed.device_mesh import init_device_mesh
from torch.distributed.fsdp import MixedPrecisionPolicy, fully_shard
from torch.distributed.optim import ZeroRedundancyOptimizer
from torch.nn.parallel import DistributedDataParallel as DDP

if __name__ == "__main__":
    data = prepare_data()
cfg = GPTConfig(context=64, width=64, layers=2, heads=4, kv_heads=2)   # the tiny model
tc = TrainConfig(steps=20, batch_size=16, warmup=5)                    # 16 sequences of 64 tokens a step


def shard(model, mesh, root_reshard=None, **policy):
    """FSDP2 as TorchTitan applies it: a group for each block, then the root, which takes the rest (the tied
    embedding and the final norm). Bottom-up, in place. The policy (reshard_after_forward, mp_policy) goes to
    the blocks; root_reshard is the root's reshard_after_forward (None: FSDP2's default, False for the root)."""
    for block in model.blocks:
        fully_shard(block, mesh=mesh, **policy)
    policy.pop("reshard_after_forward", None)
    return fully_shard(model, mesh=mesh, reshard_after_forward=root_reshard, **policy)


def local(t):
    """This rank's part of a tensor: a DTensor's local shard, or a plain tensor itself."""
    return t.to_local() if hasattr(t, "to_local") else t


def nbytes(tensors):
    return sum(local(t).numel() * local(t).element_size() for t in tensors)


def held(params, opt):
    """Bytes of weights, gradients and Adam's two moments held by this rank, counted from its tensors
    (Adam's step counters, one number per tensor, are left out)."""
    moments = [v for s in opt.state.values() for k, v in s.items() if k != "step"]
    return nbytes(params), nbytes(p.grad for p in params if p.grad is not None), nbytes(moments)


def zero1_optimizer(model, tc):
    """make_optimizer's groups and settings, each tensor's state kept by one rank only: ZeRO-1."""
    decay, no_decay = [], []
    for name, p in model.named_parameters():
        (decay if p.dim() == 2 and "emb" not in name else no_decay).append(p)
    groups = [{"params": decay, "weight_decay": tc.weight_decay}, {"params": no_decay, "weight_decay": 0.0}]
    return ZeroRedundancyOptimizer(groups, optimizer_class=torch.optim.AdamW, lr=tc.lr,
                                   betas=(tc.beta1, tc.beta2), eps=1e-8)


def memory_worker(rank, world, train_file, layouts):
    """One optimiser step under each layout; what this rank then holds."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    out = {}
    for layout in layouts:
        torch.manual_seed(0)
        model = GPT(cfg)
        params = list(model.parameters())
        if layout == "FSDP2":
            model = shard(model, init_device_mesh("cpu", (world,)))
            params = list(model.parameters())   # now DTensors, each holding this rank's rows
            opt = make_optimizer(model, tc)
        else:
            model = DDP(model)
            opt = make_optimizer(model, tc) if layout == "DDP" else zero1_optimizer(model.module, tc)
        x, y = Loader(tokens, tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world).next_batch()
        lm_loss(model(x), y)[0].backward()
        opt.step()                                # creates Adam's moments; the gradients stay, to be counted
        out[layout] = held(params, opt.optim if layout == "ZeRO-1" else opt)
    return out


if __name__ == "__main__":
    torch.manual_seed(0)
    model = GPT(cfg)
    N = model.num_params()
    opt = make_optimizer(model, tc)
    x, y = Loader(data.train, tc.batch_size, cfg.context, seed=1).next_batch()
    lm_loss(model(x), y)[0].backward()
    opt.step()
    rows = [("one process", 1, 0, held(list(model.parameters()), opt))]
    for world, layouts in ((4, ["DDP", "ZeRO-1", "FSDP2"]), (2, ["FSDP2"])):
        out = launch(memory_worker, world, data.train.filename, layouts)
        for layout in layouts:
            same = all(o[layout] == out[0][layout] for o in out)
            rows += [(layout, world, "all" if same else r, out[r][layout]) for r in range(1 if same else world)]
    rows.sort(key=lambda row: (["one process", "DDP", "ZeRO-1", "FSDP2"].index(row[0]), row[1]))
    print(f"the tiny model, {N:,} parameters: bytes held by each rank after one step "
          f"(fp32 weights and gradients, Adam's two fp32 moments)")
    print("layout        ranks  rank   weights  gradients    moments      total  per parameter")
    for layout, world, rank, (w, g, o) in rows:
        print(f"{layout:12s} {world:5d}  {rank!s:>4s} {w:10,d} {g:10,d} {o:10,d} {w + g + o:10,d} {(w + g + o) / N:10.2f}")
    z1 = [sum(b) for layout, _, _, b in rows if layout == "ZeRO-1"]
    print(f"ZeRO's arithmetic for 4 + 4 + 8 bytes: DDP 16, ZeRO-1 8 + 8/4 = 10, FSDP2 16/2 = 8 and 16/4 = 4 bytes per "
          f"parameter; ZeRO-1 measured: {sum(z1) / len(z1) / N:.2f} on average, {max(z1) / N:.2f} on rank 0")


def saved_bytes(run, module, constants=()):
    """Bytes of the tensors autograd keeps from run() for the backward pass, each counted once (Module 3's
    measure); the module's parameters and the given constant tables are left out."""
    skip = {t.data_ptr() for t in (*module.parameters(), *constants)}
    seen, total = set(), [0]

    def pack(t):
        key = (t.data_ptr(), t.numel(), t.dtype)
        if t.data_ptr() not in skip and key not in seen:
            seen.add(key)
            total[0] += t.numel() * t.element_size()
        return t

    with torch.autograd.graph.saved_tensors_hooks(pack, lambda t: t):
        run()
    return total[0]


if __name__ == "__main__":
    big = GPTConfig(vocab=50304, context=64, width=2048, layers=1, heads=32, kv_heads=4, hidden=5632)   # a 1B block
    torch.manual_seed(0)
    block = Block(big).to(torch.bfloat16)                 # bf16 weights, as FSDP2 gathers them under bf16 parameters
    cos, sin = (t.bfloat16() for t in rope_tables(big))   # bf16 tables, as its input cast delivers them
    x = torch.randn(2, big.context, big.width, dtype=torch.bfloat16, requires_grad=True)
    per_token = saved_bytes(lambda: block(x, cos, sin), block, (cos, sin)) / (2 * big.context)
    estimate = 12 * 2048 + 4 * 256 + 6 * 5632
    print(f"one block of the 1B model with bf16 weights and inputs, as FSDP2's policy gives them: {per_token:,.0f} bytes "
          f"per token kept for the backward pass, {per_token / estimate:.2f} times Module 9's estimate of {estimate:,}")
```
```output
the tiny model, 622,912 parameters: bytes held by each rank after one step (fp32 weights and gradients, Adam's two fp32 moments)
layout        ranks  rank   weights  gradients    moments      total  per parameter
one process      1     0  2,491,648  2,491,648  4,983,296  9,966,592      16.00
DDP              4   all  2,491,648  2,491,648  4,983,296  9,966,592      16.00
ZeRO-1           4     0  2,491,648  2,491,648  4,390,912  9,374,208      15.05
ZeRO-1           4     1  2,491,648  2,491,648    197,632  5,180,928       8.32
ZeRO-1           4     2  2,491,648  2,491,648    197,632  5,180,928       8.32
ZeRO-1           4     3  2,491,648  2,491,648    197,120  5,180,416       8.32
FSDP2            2   all  1,245,824  1,245,824  2,491,648  4,983,296       8.00
FSDP2            4   all    622,912    622,912  1,245,824  2,491,648       4.00
ZeRO's arithmetic for 4 + 4 + 8 bytes: DDP 16, ZeRO-1 8 + 8/4 = 10, FSDP2 16/2 = 8 and 16/4 = 4 bytes per parameter; ZeRO-1 measured: 10.00 on average, 15.05 on rank 0
one block of the 1B model with bf16 weights and inputs, as FSDP2's policy gives them: 99,464 bytes per token kept for the backward pass, 1.67 times Module 9's estimate of 59,392
```

一个微批量中每个 rank 发送什么：

```python
def count_collectives(log):
    """Record what enters FSDP2's two collectives by wrapping the functions it calls in PyTorch 2.16: the
    gathered tensor of each all-gather and the input of each reduce-scatter (kind, elements, bytes each)."""
    gather, scatter = dist.all_gather_single, dist.reduce_scatter_single

    def all_gather_single(output, input, *args, **kwargs):
        log.append(("all-gather", output.numel(), output.element_size()))
        return gather(output, input, *args, **kwargs)

    def reduce_scatter_single(output, input, *args, **kwargs):
        log.append(("reduce-scatter", input.numel(), input.element_size()))
        return scatter(output, input, *args, **kwargs)

    dist.all_gather_single, dist.reduce_scatter_single = all_gather_single, reduce_scatter_single


def ddp_counting_hook(log):
    """A DDP communication hook that records each gradient bucket, then all-reduces it as DDP would."""
    from torch.distributed.algorithms.ddp_comm_hooks.default_hooks import allreduce_hook

    def hook(group, bucket):
        log.append(("all-reduce", bucket.buffer().numel(), bucket.buffer().element_size()))
        return allreduce_hook(group, bucket)
    return hook


POLICIES = {   # FSDP2's choices, as keyword arguments of shard()
    "every group resharded": dict(root_reshard=True),
    "default: root kept": dict(),
    "blocks kept (ZeRO-2)": dict(reshard_after_forward=False),
    "bf16 parameters": dict(mp_policy=MixedPrecisionPolicy(param_dtype=torch.bfloat16)),
    "bf16, bf16 reduction": dict(mp_policy=MixedPrecisionPolicy(param_dtype=torch.bfloat16,
                                                                reduce_dtype=torch.bfloat16)),
}


def comm_worker(rank, world, train_file):
    """One micro-batch's forward and backward passes under DDP and each FSDP2 policy: what entered the
    collectives, how many parameter values stayed unsharded between the two passes, and the dtype in which
    the first block received the RoPE tables (core passes them to every block as inputs)."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    log, rows = [], []
    count_collectives(log)
    x, y = Loader(tokens, tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world).next_batch()
    mesh = init_device_mesh("cpu", (world,))
    for name, policy in {"DDP": None, **POLICIES}.items():
        torch.manual_seed(0)
        model = GPT(cfg)
        seen = []                                 # FSDP2 puts its own hooks first: this one sees their casts
        model.blocks[0].register_forward_pre_hook(lambda module, args: seen.append(str(args[1].dtype)[6:]))
        if policy is None:
            model = DDP(model)
            model.register_comm_hook(None, ddp_counting_hook(log))
        else:
            model = shard(model, mesh, **policy)
        log.clear()
        logits = model(x)
        unsharded = sum(p.numel() for p in model.parameters() if not hasattr(p, "to_local"))
        lm_loss(logits, y)[0].backward()
        rows.append((name, unsharded, list(log), seen[0]))
    return rows


if __name__ == "__main__":
    W = 4
    rows = launch(comm_worker, W, data.train.filename)[0]
    print(f"one micro-batch on {W} ranks: what enters the collectives (bytes), and what each rank sends by ring algorithms")
    print("layout                 unsharded  gathered (dtype)     reduced (dtype)      sent per rank  vs DDP  RoPE tables")
    for name, unsharded, log, rope in rows:
        ag = sum(n * b for kind, n, b in log if kind == "all-gather")
        rs = sum(n * b for kind, n, b in log if kind != "all-gather")   # reduce-scatters, or DDP's all-reduces
        sizes = {kind: b for kind, n, b in log}
        if name == "DDP":
            ddp = sent = 2 * (W - 1) / W * rs                              # an all-reduce: reduce-scatter + all-gather
            gathered = ""
        else:
            sent = (W - 1) / W * (ag + rs)
            gathered = f"{ag:,} ({'bf16' if sizes['all-gather'] == 2 else 'fp32'})"
        reduced = f"{rs:,} ({'bf16' if sizes.get('reduce-scatter', 4) == 2 else 'fp32'})"
        print(f"{name:22s} {unsharded:9,d}  {gathered:20s} {reduced:20s} {sent:12,.0f}  {sent / ddp:6.3f}  {rope}")
    calls = [(kind, n) for kind, n, b in rows[2][2]]
    print("default policy, in order: " + ", ".join(f"{kind} {n:,}" for kind, n in calls))
```
```output
one micro-batch on 4 ranks: what enters the collectives (bytes), and what each rank sends by ring algorithms
layout                 unsharded  gathered (dtype)     reduced (dtype)      sent per rank  vs DDP  RoPE tables
DDP                      622,912                       2,491,648 (fp32)        3,737,472   1.000  float32
every group resharded          0  4,983,296 (fp32)     2,491,648 (fp32)        5,606,208   1.500  float32
default: root kept       524,352  2,885,888 (fp32)     2,491,648 (fp32)        4,033,152   1.079  float32
blocks kept (ZeRO-2)     622,912  2,491,648 (fp32)     2,491,648 (fp32)        3,737,472   1.000  float32
bf16 parameters          524,352  1,442,944 (bf16)     2,491,648 (fp32)        2,950,944   0.790  bfloat16
bf16, bf16 reduction     524,352  1,442,944 (bf16)     1,245,824 (bf16)        2,016,576   0.540  bfloat16
default policy, in order: all-gather 524,352, all-gather 49,280, all-gather 49,280, all-gather 49,280, all-gather 49,280, reduce-scatter 49,280, reduce-scatter 49,280, reduce-scatter 524,352
```

FSDP2 与单个进程对照：

```python
def flat(tensors):
    return np.concatenate([np.asarray(t, dtype=np.float64).ravel() for t in tensors])


def fsdp_worker(rank, world, train_file):
    """The 20-step run of one process, with FSDP2 on world ranks: each draws the global batch, keeps its slice."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    torch.manual_seed(0)                          # every rank builds the same model: FSDP2 does not broadcast
    model = shard(GPT(cfg), init_device_mesh("cpu", (world,)))
    loader = Loader(tokens, tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
    history = train(model, make_optimizer(model, tc), loader, tc)
    return np.array([s["loss"] for s in history]), [p.full_tensor() for p in model.parameters()]


if __name__ == "__main__":
    torch.manual_seed(0)
    reference = GPT(cfg)
    history = train(reference, make_optimizer(reference, tc), Loader(data.train, tc.batch_size, cfg.context, seed=1), tc)
    ref_loss, ref_weights = np.array([s["loss"] for s in history]), flat(p.detach() for p in reference.parameters())
    runs = {world: launch(fsdp_worker, world, data.train.filename) for world in (2, 4)}
    print("training loss at steps 5, 10, 15, 20")
    print(f"  {'one process':16s}" + "  ".join(f"{ref_loss[s - 1]:.2f}" for s in (5, 10, 15, 20)))
    for world, out in runs.items():
        loss, weights = out[0]
        agree = all(np.array_equal(o[0], loss) for o in out)
        print(f"  {f'FSDP2, {world} ranks':16s}" + "  ".join(f"{loss[s - 1]:.2f}" for s in (5, 10, 15, 20))
              + f"   every loss within {np.abs(loss - ref_loss).max():.0e} and every weight within "
              f"{np.abs(flat(weights) - ref_weights).max():.0e} of one process; ranks agree: {agree}")
```
```output
training loss at steps 5, 10, 15, 20
  one process     8.84  8.29  7.93  7.72
  FSDP2, 2 ranks  8.84  8.29  7.93  7.72   every loss within 1e-06 and every weight within 5e-06 of one process; ranks agree: True
  FSDP2, 4 ranks  8.84  8.29  7.93  7.72   every loss within 1e-06 and every weight within 6e-06 of one process; ranks agree: True
```

在四个进程上保存，在两个进程上恢复：

```python
import torch.distributed.checkpoint as dcp
from torch.distributed.checkpoint.state_dict import get_state_dict, set_state_dict


def save_sharded(path, model, opt, loader, step, group):
    """Start writing a checkpoint: each rank its own shards, rank 0 the metadata. Returns a future at once;
    the state is copied first, so training may go on and change the weights while the files are written."""
    model_state, optim_state = get_state_dict(model, opt)   # DTensors: this rank's shards, no communication
    state = {"model": model_state, "optim": optim_state, "loader": loader.state_dict(), "step": step}
    return dcp.async_save(state, checkpoint_id=path, process_group=group)


def load_sharded(path, model, opt, loader):
    """Load a checkpoint saved on any number of ranks into this sharding; return the step to resume at."""
    model_state, optim_state = get_state_dict(model, opt)   # the shapes to fill, in this run's sharding
    state = {"model": model_state, "optim": optim_state, "loader": loader.state_dict(), "step": 0}
    dcp.load(state, checkpoint_id=path)                     # each rank reads the slices its shards cover
    set_state_dict(model, opt, model_state_dict=state["model"], optim_state_dict=state["optim"])
    loader.load_state_dict(state["loader"])
    return state["step"]


def first_half(rank, world, train_file, path):
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    torch.manual_seed(0)
    model = shard(GPT(cfg), init_device_mesh("cpu", (world,)))
    opt = make_optimizer(model, tc)
    loader = Loader(tokens, tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
    history = train(model, opt, loader, tc, 0, 10)
    at_save = [p.full_tensor() for p in model.parameters()]
    saving = save_sharded(path, model, opt, loader, 10, dist.new_group(backend="gloo"))   # its own group
    train(model, opt, loader, tc, 10, 12)        # two more steps change the weights while the files are written
    saving.result()                               # wait for it before the next save, and before exiting
    return np.array([s["loss"] for s in history]), at_save


def second_half(rank, world, train_file, path):
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    torch.manual_seed(123)                        # different weights, loader seed and ranks: all overwritten
    model = shard(GPT(cfg), init_device_mesh("cpu", (world,)))
    opt = make_optimizer(model, tc)
    loader = Loader(tokens, tc.batch_size, cfg.context, seed=999, rank=rank, world_size=world)
    start = load_sharded(path, model, opt, loader)
    loaded = [p.full_tensor() for p in model.parameters()]
    history = train(model, opt, loader, tc, start)
    return start, np.array([s["loss"] for s in history]), loaded, [p.full_tensor() for p in model.parameters()]


if __name__ == "__main__":
    work = tempfile.mkdtemp()
    path = os.path.join(work, "step-10")
    saved = launch(first_half, 4, data.train.filename, path)
    resumed = launch(second_half, 2, data.train.filename, path)
    files = {name: os.path.getsize(os.path.join(path, name)) for name in sorted(os.listdir(path))}
    meta = dcp.FileSystemReader(path).read_metadata().state_dict_metadata
    tensor_bytes = sum(math.prod(m.size) * m.properties.dtype.itemsize for m in meta.values() if hasattr(m, "size"))
    shutil.rmtree(work)
    shards = [size for name, size in files.items() if name.endswith(".distcp")]
    print(f"written on 4 ranks: {', '.join(files)}; the {len(shards)} shard files hold "
          + ", ".join(f"{size:,}" for size in shards) + " bytes")
    print(f"tensors in it: {tensor_bytes:,} bytes = 12 x {N:,} (weights, two moments) + 4 x {cfg.vocab * cfg.width:,} "
          f"(the tied matrix, saved again as head.weight) + {tensor_bytes - 12 * N - 4 * cfg.vocab * cfg.width} (step counters)")
    start, loss2, loaded, weights2 = resumed[0]
    print(f"it holds step 10's weights, not those of step 12: "
          f"{all(np.array_equal(a, b) for a, b in zip(saved[0][1], loaded))}; resumed on 2 ranks at step {start}")
    loss = np.concatenate([saved[0][0], loss2])
    loss4, weights4 = runs[4][0]
    print("training loss at steps 5, 10, 15, 20")
    print(f"  {'4 ranks, then 2':16s}" + "  ".join(f"{loss[s - 1]:.2f}" for s in (5, 10, 15, 20)))
    print(f"  steps 11-20 within {np.abs(loss2 - loss4[10:]).max():.0e} of the uninterrupted 4-rank run and "
          f"{np.abs(loss2 - ref_loss[10:]).max():.0e} of one process; final weights within "
          f"{np.abs(flat(weights2) - flat(weights4)).max():.0e} and {np.abs(flat(weights2) - ref_weights).max():.0e}")
```
```output
written on 4 ranks: .metadata, __0_0.distcp, __1_0.distcp, __2_0.distcp, __3_0.distcp; the 4 shard files hold 2,489,221, 2,511,609, 2,512,121, 2,513,815 bytes
tensors in it: 9,572,176 bytes = 12 x 622,912 (weights, two moments) + 4 x 524,288 (the tied matrix, saved again as head.weight) + 80 (step counters)
it holds step 10's weights, not those of step 12: True; resumed on 2 ranks at step 10
training loss at steps 5, 10, 15, 20
  4 ranks, then 2 8.84  8.29  7.93  7.72
  steps 11-20 within 7e-07 of the uninterrupted 4-rank run and 1e-06 of one process; final weights within 1e-07 and 6e-06
```
:::

内存表就是按 PyTorch 的 4 + 4 + 8 计算的 ZeRO 算术。单个进程每个参数持有 16 字节，共 9,966,592 字节，DDP 在每个 rank 上持有同样多。`ZeroRedundancyOptimizer` 分摊了总共 4,983,296 字节的矩，平均每个参数 10 字节，与 $8+8/4$ 的预测相符，但 rank 0 持有 4,390,912 字节的矩，是四分之一份额的 3.5 倍。绑定的嵌入是一个张量，占模型的 84%，而这个优化器不拆分张量，所以 rank 0 每个参数持有 15.05 字节，只比 DDP 的 16 字节略少。FSDP2 按行拆分每个张量，每个 rank 恰好持有 $16/W$：两个 rank 时每个参数 8.00 字节，四个时 4.00 字节。最后一行检验模块 9 的计划所依赖的激活值估计。在 CPU 上输入两个长度为 64 的序列，本项目的一个 1B 块在得到 FSDP2 策略所给的 bf16 权重和输入时，为反向传播每个词元保留 99,464 字节，是估计值 59,392 的 1.67 倍；该估计按融合算子建模，而这里 PyTorch 的即时执行模式保留了额外的中间张量。下面用于大规模训练的脚本考虑了这一点。

通信表测量集合通信的数据量，再按环形模型估算 ZeRO 的 $2N$ 和 $3N$ 对应的发送字节数。DDP 的桶（bucket）装着 622,912 个 fp32 梯度，即 2,491,648 字节，每个 rank 从中发送 3,737,472 字节。每个组都重新分片时，FSDP2 收集的数据是它的两倍，reduce-scatter 的与它一样多：是 DDP 的 1.500 倍。默认情况下，根模块在两次传播之间保持收集状态，只收集一次，所以收集的值降到 $524{,}352+4\times49{,}280$ 个，通信量降到 DDP 的 1.079 倍；在这个模型中，根模块占了参数的大部分。让各个块保持收集状态（ZeRO-2），每个组只收集一次，发送的恰好与 DDP 相同，但在两次传播之间要持有全部 622,912 个未分片的值。bf16 参数让收集减半，而 reduce-scatter 仍是 fp32，这是 PyTorch 2.15 的默认设置在起作用；bf16 归约让它也减半，降到 DDP 的 0.540。RoPE 一列则显示了那个陷阱：在 bf16 参数下，第一个块以 bf16 接收它的表。默认策略下集合通信的顺序显示了反向预取。在根模块的收集和两次前向收集之后，是第二个块的反向收集，紧接着是第一个块的，然后第二个块的梯度才做 reduce-scatter。

两个和四个进程的 FSDP2 运行打印出的损失都与单进程结果一致（显示到小数点后两位）。最大绝对差取一位有效数字，损失约为 $10^{-6}$，最终权重最多约为 $6\times10^{-6}$。同一次运行中，各 rank 报告的归约后损失完全一致。启动异步保存之后又有两步改变了权重，但检查点里仍是第 10 步的权重，因为 `async_save` 在返回前就拷贝了状态。在两个进程上恢复后，与不间断的四进程运行相比，损失的最大绝对差约为 $7\times10^{-7}$，最终权重的最大绝对差约为 $10^{-7}$，与求和顺序不同引起的 float32 舍入误差相符。

::: example 四个进程测得了什么
微型模型的根模块持有它的嵌入，$8{,}192\times64=524{,}288$ 个值，以及最终归一化的 64 个：共 524,352 个，占 622,912 的 84.2%。一个块持有查询的 $64\times64$、键和值各 $32\times64$（两个键值头）、输出的 $64\times64$、SwiGLU 的 $3\times64\times192$，以及两个各含 64 个值的归一化，共 49,280 个。在 ZeRO-1 下，rank 0 的 4,390,912 字节的矩是 4,983,296 的四分之一的 3.52 倍。每个 rank 发送每一趟的 $\tfrac34$：DDP 为 $2\times\tfrac34\times2{,}491{,}648=3{,}737{,}472$ 字节，每个组都重新分片的 FSDP2 为 $\tfrac34\times(4{,}983{,}296+2{,}491{,}648)=5{,}606{,}208$ 字节，恰好是 1.5 倍。默认设置收集 $524{,}352+4\times49{,}280=721{,}472$ 个值。检查点的张量共 $12\times622{,}912+4\times524{,}288+80$ 字节，其中 80 是 20 个各 4 字节的步数计数器。bf16 有 8 个有效位，所以 0.5 到 1 之间的值的舍入误差至多为 $2^{-9}\approx0.002$。
```check
same(8192*64, 524288)
same(524288 + 64, 524352)
rounds(Rational(524352, 622912)*100, "84.2")
rounds(Rational(524288, 622912)*100, "84")
blk_ = 64*64 + 2*32*64 + 64*64 + 3*64*192 + 2*64
same(blk_, 49280)
same(524352 + 2*blk_, 622912)
same(16*622912, 9966592)
same(8*622912, 4983296)
rounds(Rational(4390912, Rational(4983296, 4)), "3.52")
rounds(Rational(4390912, Rational(4983296, 4)), "3.5")
same(Rational(4983296, 4), 1245824)
rounds(Rational(2*2491648 + 4390912, 622912), "15.05")
same(2*Rational(3, 4)*2491648, 3737472)
same(Rational(3, 4)*(4983296 + 2491648), 5606208)
same(Rational(5606208, 3737472), Rational(3, 2))
same(524352 + 4*blk_, 721472)
same(4*721472, 2885888)
rounds(Rational(3, 4)*(2885888 + 2491648)/3737472, "1.079")
same(12*622912 + 4*524288 + 80, 9572176)
same(4*524288, 2097152)
same(20*4, 80)
same(Rational(2885888, 2), 1442944)
rounds(Rational(3, 4)*(1442944 + 1245824)/3737472, "0.540")
rounds(Rational(1, 2**9), "0.002")
```
:::

下面的 GPU 模板把这套代码扩展到完整规模，在一个八块 H100 的节点上用 `torchrun` 启动模块 9 的 1B 计划。与 CPU 上的演练相比，有四处变化。模型先在 meta 设备上构建，meta 设备只记录形状，不分配任何内存；然后分片，用 `to_empty` 分配内存，再初始化，这是 TorchTitan 所用的流程。核心代码在模型构造函数中计算的 RoPE 表，要在 `to_empty` 之后重新计算，因为这一步不初始化缓冲区。上面的 RoPE 陷阱在 `rotate` 的一个副本中修复。还有，数据加载器像在模块 7 中那样把 batch 返回到 GPU 上：FSDP2 会把根模块的输入移到设备上，但目标不经过模型，直接与 logits 一起送进损失。有一个设置与计划不同，原因在于动手计算对一个 1B 块的测量。把这项 CPU 测量外推到 2,048 个词元、每块 GPU 16 个序列时，22 个块中每个块每词元 99,464 字节，共 71.7 GB，加上 6.6 GB 的 float32 对数概率和 2.14 GB 的状态，共 80.4 GB，超过了模块 9 的 72 GB 上限。因此脚本每块 GPU 运行 8 个序列、8 个微批量，每步仍是 512 个序列，估计占 41.3 GB，尚未计入峰值缓冲区；代价是 FSDP 的收集和 reduce-scatter 翻倍，按 ZeRO 的计法每步 60.0 GB，在 NVLink 上占一步的 5.3%。对每个块做激活检查点（`recompute=True`）可能放得下 16 个序列，代价是多约三分之一的运算。[TorchTitan 公布的基准测试](https://github.com/pytorch/torchtitan/blob/main/docs/benchmarks/llama3_h100_202412_torchtitan.md)给出了一个参照：在一个八块 H100 的节点上（每块 96 GB HBM2e，以 500 W 运行），Llama 3.1 8B 使用 FSDP、选择性激活检查点、本地 batch 2 和全局 batch 16，以每块 GPU 每秒 5,762 个词元的速度训练，用了 82.4 GiB，超过一块 80 GB GPU 的容量；使用 `torch.compile` 时为每秒 6,667 个词元，用了 77.0 GiB。对于 8 或 128 块这样的 GPU、不使用 Float8 的配置，该团队给出的 MFU 为 33% 到 39%，按其自己的说法这是低估，因为他们的 GPU 达不到计算时用作分母的 H100 SXM 峰值。

模板让根模块和最后一个块保持收集状态，所以按此调度估算每步发送 $56N-14(103{,}024{,}640+44{,}044{,}288)$ 字节，约 58.0 GB（练习 6.3）。能否放下要在目标 GPU 上实测峰值内存。使用前请补入上面的两个检查点辅助函数以及注释列出的本次运行所需的值和函数。所有 rank 要选择同一个已完整写出的检查点。

```check
eager1_ = 22*99464*16*2048
rounds(eager1_/Float(10**9), "71.7")
rounds(4*50304*16*2048/Float(10**9), "6.6")
rounds((eager1_ + 4*50304*16*2048 + 2*N1_)/Float(10**9), "80.4")
holds(eager1_ + 4*50304*16*2048 + 2*N1_ > 72*10**9)
same(8*8*8, 512)
rounds((22*99464*8*2048 + 4*50304*8*2048 + 2*N1_)/Float(10**9), "41.3")
rounds(8*7*N1_/Float(10**9), "60.0")
rounds(8*7*N1_/Rational(450*10**9)/step1_*100, "5.3")
rounds(Rational(56*N1_ - 14*(103024640 + 44044288), 10**9), "58.0")
holds(Rational(824, 10)*2**30 > 80*10**9)
```

```python norun
# fsdp_1b.py: Module 9's 1B plan with FSDP2 on one node, 8 sequences per micro-batch (see above), saving
# asynchronously every 1,000 steps.
#   torchrun --standalone --nproc_per_node=8 fsdp_1b.py
# save_sharded and load_sharded are the compute block's; PEAK_LR, CKPT, train_tokens and latest_checkpoint
# are the run's own. core's train_step waits for the GPU at every .item() and in clip_gradients; Module 3's
# fast_step shows a step without those waits.
import os

import torch
import torch.distributed as dist
from torch.distributed.device_mesh import init_device_mesh
from torch.distributed.fsdp import MixedPrecisionPolicy, fully_shard

import core
from core import GPT, GPTConfig, Loader, TrainConfig, make_optimizer, rope_tables, train_step


def rotate(x, cos, sin):
    """core.rotate, computed in fp32 and cast back to the input's dtype, as Meta's Llama code does."""
    c, s = cos[:x.size(-2)], sin[:x.size(-2)]
    x1, x2 = x[..., 0::2].float(), x[..., 1::2].float()
    return torch.stack((x1 * c - x2 * s, x1 * s + x2 * c), dim=-1).flatten(-2).type_as(x)


core.rotate = rotate                              # the blocks call core's rotate: replace it


class OnGPU(Loader):                              # the same batches, on this rank's GPU, targets included
    def next_batch(self):
        return tuple(t.cuda(non_blocking=True) for t in super().next_batch())


torch.cuda.set_device(int(os.environ["LOCAL_RANK"]))
dist.init_process_group("cpu:gloo,cuda:nccl")    # NCCL for training, gloo for the asynchronous saves
rank, world = dist.get_rank(), dist.get_world_size()
torch.manual_seed(0)
mesh = init_device_mesh("cuda", (world,))         # two nodes as HSDP: init_device_mesh("cuda", (2, 8))
cfg = GPTConfig(vocab=50304, context=2048, width=2048, layers=22, heads=32, kv_heads=4, hidden=5632)
tc = TrainConfig(steps=191_000, batch_size=64, accum=8, lr=PEAK_LR, warmup=2000, bf16=False)   # 8 x 8 x 8 = 512
with torch.device("meta"):                        # shapes only: nothing allocated, nothing initialised
    model = GPT(cfg)
blocks = MixedPrecisionPolicy(param_dtype=torch.bfloat16, cast_forward_inputs=False)   # fp32 RoPE tables
for i, block in enumerate(model.blocks):          # gradients reduced in fp32, PyTorch's default since 2.15
    fully_shard(block, mesh=mesh, mp_policy=blocks, reshard_after_forward=i < cfg.layers - 1)
fully_shard(model, mesh=mesh, mp_policy=MixedPrecisionPolicy(param_dtype=torch.bfloat16))
model.to_empty(device="cuda")                     # this rank's shards, allocated but empty
model.cos.copy_(rope_tables(cfg)[0])              # buffers made on the meta device hold nothing
model.sin.copy_(rope_tables(cfg)[1])
model.init_weights()                              # fills the shards
opt = make_optimizer(model, tc)                   # 16/8 = 2 bytes per parameter per GPU: 2.14 GB
loader = OnGPU(train_tokens, tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
start, saving, group = 0, None, dist.new_group(backend="gloo")
if latest_checkpoint(CKPT):                       # saved on any number of ranks
    start = load_sharded(latest_checkpoint(CKPT), model, opt, loader)
for step in range(start, tc.steps):
    stats = train_step(model, opt, loader, tc, step, measure=(step + 1) % 100 == 0)
    if (step + 1) % 1000 == 0:
        if saving is not None:
            saving.result()                       # one save in flight at a time
        saving = save_sharded(f"{CKPT}/step-{step + 1}", model, opt, loader, step + 1, group)
if saving is not None:
    saving.result()
dist.destroy_process_group()
```

## 本站相关内容 {#elsewhere}

[基础模型与预训练，模块 12](../llm/module_12_ZH.html#memory) 统计了本课所分摊的每个参数 16 字节，[它的模块 20](../llm/module_20_ZH.html#operations) 说明检查点必须包含什么，以及为什么异步保存能缩短暂停。[AI 系列模块 8](../ai/module_08_ZH.html#s9) 在[统计一步的内存](../ai/module_08_ZH.html#s8)之后推导了 ZeRO 的各个阶段、FSDP 和混合分片，并[运维一次长时间的运行](../ai/module_08_ZH.html#s11)。[AI 系统，模块 7](../ai-systems/module_07_ZH.html#collectives) 计算环上 all-gather、reduce-scatter 和 all-reduce 的代价，[它的模块 8](../ai-systems/module_08_ZH.html#memory) 把一个训练步拆解为内存和[通信](../ai-systems/module_08_ZH.html#communication)。在本系列中，模块 5 搭建本课要分片的 DDP，模块 3 的激活检查点缩小分片留下的部分，模块 7 在 FSDP 之上加入张量、流水线和上下文并行，模块 8 从这些检查点重启作业，模块 9 用 FSDP 规划 1B 的运行。

## 练习 {#exercises}

:::: exercise Llama 2 7B 的内存 {#ex-6-1} ★
Llama 2 7B 有 6,738,415,616 个参数。在一个 8 GPU 的节点上，按 ZeRO 的计法，每块 GPU 在 DDP 和 ZeRO 的三个阶段下各持有多少模型状态？按 PyTorch 的计法，ZeRO-1 下又是多少？按本系列的估计，一个 4,096 词元的序列会增加 17.8 GB 的激活值和 logits。哪些布局能放进 80 GB GPU 的 72 GB 之内？FSDP 最少需要几块 GPU 才放得下，DDP 又需要几块？
::: solution
在 DDP 下，每块 GPU 上的状态为 $16N=107.8$ GB。按 ZeRO 的计法，ZeRO-1 每个参数保留 $4+12/8=5.5$ 字节，即 37.1 GB；ZeRO-2 保留 $2+14/8=3.75$ 字节，即 25.3 GB；ZeRO-3 保留 2 字节，即 13.5 GB。按 PyTorch 的计法，ZeRO-1 保留 $8+8/8=9$ 字节，即 60.6 GB。加上序列的 17.8 GB，DDP 需要 125.6 GB，PyTorch 计法的 ZeRO-1 需要 78.4 GB，都放不下；ZeRO 计法的 ZeRO-1 需要 54.8 GB，ZeRO-2 需要 43.0 GB，FSDP 需要 31.2 GB。FSDP 需要 $16N/(W\times10^9)+17.8\le72$（以 GB 计），所以 $W\gtrsim1.99$：两块 GPU，此时为 71.7 GB。DDP 在多少块 GPU 上都放不下，因为它 107.8 GB 的状态不会随 GPU 的增加而缩小。这些总数用未舍入的估计值计算，未计临时缓冲区。两块 GPU 时，剩余空间很容易被这些缓冲区占满。
```check
N7_ = 6738415616
rounds(16*N7_/Float(10**9), "107.8")
rounds(16*N7_/Float(10**9), "108")
rounds(Rational(11, 2)*N7_/Float(10**9), "37.1")
rounds(Rational(15, 4)*N7_/Float(10**9), "25.3")
rounds(2*N7_/Float(10**9), "13.5")
rounds(9*N7_/Float(10**9), "60.6")
act7_ = 4096*(32*(12*4096 + 4*4096 + 6*11008) + 4*32000)
rounds(Rational(act7_, 10**9), "17.8")
rounds((16*N7_ + act7_)/Float(10**9), "125.6")
rounds((16*N7_ + act7_)/Float(10**9), "126")
rounds((9*N7_ + act7_)/Float(10**9), "78.4")
rounds((Rational(11, 2)*N7_ + act7_)/Float(10**9), "54.8")
rounds((Rational(15, 4)*N7_ + act7_)/Float(10**9), "43.0")
rounds((2*N7_ + act7_)/Float(10**9), "31.2")
rounds(16*N7_/(72*10**9 - Float(act7_)), "1.99")
rounds((8*N7_ + act7_)/Float(10**9), "71.7")
holds(8*N7_ + act7_ <= 72*10**9)
holds(16*N7_ + act7_ > 72*10**9)
```
:::
::::

:::: exercise 运行 1B 计划的微批量的四种方式 {#ex-6-2} ★★
模块 9 的 1B 计划在 8 块 GPU 上使用 bf16 参数的 FSDP，每步 $m=4$ 个微批量，一步 2.50 s，每块 GPU 51.6 GB。把默认情况算作每个组收集两次，对以下各种情况，求每块 GPU 每步发送的字节数、在 450 GB/s 的 NVLink 上所需的时间，以及每块 GPU 的内存：(a) 默认设置；(b) `reduce_dtype=torch.bfloat16`；(c) 对每个块设置 `reshard_after_forward=False`；(d) 前三个微批量关闭梯度同步。在节点之间 50 GB/s 的链路上，默认设置的代价是多少？
::: solution
每个微批量中，每次收集发送 $\tfrac78\times2N$ 字节，reduce-scatter 在 fp32 下发送 $\tfrac78\times4N$ 字节，在 bf16 下发送 $\tfrac78\times2N$ 字节。(a) $4\times7N=28N$，30.0 GB，66.7 ms；内存 51.6 GB。(b) $4\times(3.5N+1.75N)=21N$，22.5 GB，50.0 ms；内存不变，但 8 个 rank 的梯度以 bf16 求和。(c) 每个微批量收集一次：$4\times(1.75N+3.5N)=21N$，22.5 GB，50.0 ms；每块 GPU 为前向与反向之间保留的完整 bf16 权重预留空间，多出 $2N=2.14$ GB，共 53.7 GB。(d) 四个微批量各两次收集，总共只做一次 reduce-scatter：$14N+3.5N=17.5N$，18.8 GB，41.7 ms；未分片的 fp32 梯度增加 $4N=4.29$ GB，共 55.8 GB。全部都放得下，而且在 NVLink 上都只占 2.50 s 一步的百分之几。在 50 GB/s 的链路上，默认设置的 30.0 GB 需要 600 ms，占一步的 24%，(d) 需要 375 ms，占 15%：跨节点时，这些选择以及混合分片都很重要。
```check
same(4*(2*Rational(7, 8)*2 + Rational(7, 8)*4), 28)
rounds(28*N1_/Float(450*10**9)*1000, "66.7")
same(4*(2*Rational(7, 8)*2 + Rational(7, 8)*2), 21)
rounds(21*N1_/Float(10**9), "22.5")
rounds(21*N1_/Float(450*10**9)*1000, "50.0")
same(4*(Rational(7, 8)*2 + Rational(7, 8)*4), 21)
rounds((2*N1_ + act1_ + 2*N1_)/Float(10**9), "53.7")
same(4*2*Rational(7, 8)*2 + Rational(7, 8)*4, Rational(35, 2))
rounds(Rational(35, 2)*N1_/Float(10**9), "18.8")
rounds(Rational(35, 2)*N1_/Float(450*10**9)*1000, "41.7")
rounds(4*N1_/Float(10**9), "4.29")
rounds((2*N1_ + act1_ + 4*N1_)/Float(10**9), "55.8")
rounds(28*N1_/Float(50*10**9)*1000, "600")
rounds(28*N1_/Rational(50*10**9)/step1_*100, "24")
rounds(Rational(35, 2)*N1_/Float(50*10**9)*1000, "375")
rounds(Rational(35, 2)*N1_/Rational(50*10**9)/step1_*100, "15")
```
:::
::::

:::: exercise 根模块省下了什么 {#ex-6-3} ★★★
FSDP2 让根模块的参数从前向传播到反向传播一直保持收集状态。设 $\rho$ 为根模块在 $N$ 个参数中所占的比例。证明这时一个微批量有 $(3-\rho)N$ 个元素经过 FSDP 的集合通信，因而在每个元素大小相同时，FSDP 发送的是 DDP 的 $(3-\rho)/2$ 倍。用动手计算中的微型模型验证它，并对本系列的 124M 模型（其根模块是绑定的 $50{,}304\times768$ 嵌入和最终归一化）和 1B 模型求值。TorchTitan 还让最后一个块保持收集状态：这给 1B 模型带来怎样的比值？最后，在根模块只收集一次的情况下，重新计算模块 9 中 1B 计划每步的 30.0 GB。
::: solution
保持收集状态的组每个微批量只收集一次，而不是两次，而每个组的梯度仍做一次 reduce-scatter。于是收集搬运 $2(1-\rho)N+\rho N=(2-\rho)N$ 个元素，reduce-scatter 搬运 $N$ 个：共 $(3-\rho)N$。DDP 的 all-reduce 搬运 $2N$，而环形算法对每一趟都发送同样的 $(W-1)/W$，所以比值为 $(3-\rho)/2$。对微型模型，$\rho=524{,}352/622{,}912=0.842$，比值为 1.079，正是动手计算的测量值。对 124M 模型，根模块持有 123,587,328 个参数中的 $38{,}633{,}472+768=38{,}634{,}240$ 个，$\rho=0.313$，比值为 1.344。对 1B 模型，根模块持有 $103{,}022{,}592+2{,}048=103{,}024{,}640$ 个参数，$\rho=0.0961$，比值为 1.452；再加上最后一个块的 44,044,288 个，$\rho=0.137$，比值为 1.431。按字节计，以 bf16 收集、以 fp32 归约时，一个微批量发送 $\tfrac78\bigl(2(2-\rho)+4\bigr)N=\tfrac78(8-2\rho)N$，所以含四个微批量的一步发送 $(28-7\rho)N=28N-7\times103{,}024{,}640$ 字节：29.3 GB，而不是 30.0 GB，少 2.4%。在这几个例子中，模型越大，嵌入所占的比例越小，等精度下的比值就越接近 ZeRO 的 1.5。
```check
rho_ = symbols("rho_", positive=True)
same(expand(2*(1 - rho_) + rho_ + 1), 3 - rho_)
rt_ = Rational(524352, 622912)
rounds(rt_, "0.842")
rounds((3 - rt_)/2, "1.079")
r124_ = Rational(50304*768 + 768, 123587328)
same(50304*768 + 768, 38634240)
rounds(r124_, "0.313")
rounds((3 - r124_)/2, "1.344")
R1_ = emb_ + 2048
same(R1_, 103024640)
r1_ = Rational(R1_, N1_)
rounds(r1_, "0.0961")
rounds((3 - r1_)/2, "1.452")
same(blk1_, 44044288)
r1t_ = Rational(R1_ + blk1_, N1_)
rounds(r1t_, "0.137")
rounds((3 - r1t_)/2, "1.431")
same(expand(4*Rational(7, 8)*(2*(2 - rho_) + 4)), 28 - 7*rho_)
rounds((28*N1_ - 7*R1_)/Float(10**9), "29.3")
rounds(Rational(7*R1_, 28*N1_)*100, "2.4")
```
:::
::::

## 自测 {#quiz}

```quiz
? 在四个 rank 上，`ZeroRedundancyOptimizer` 让 rank 0 持有的 Adam 矩是它应得份额的 3.5 倍。为什么？
- [ ] 它在 rank 0 上多存了一份矩的备份
- [x] 它把整个参数分配给各个 rank，而绑定的嵌入是一个张量，占了参数的 84%
- [ ] ZeRO-1 对梯度的分片不均匀
> FSDP2 则沿第一维拆分每个张量，本例的行数都能被四整除，所以四个 rank 各自恰好持有四分之一：每个参数 4.00 字节。

? 在 PyTorch 2.16 的 FSDP2 下，参数为 fp32，`MixedPrecisionPolicy` 设为 `param_dtype=torch.bfloat16`，梯度以什么 dtype 做 reduce-scatter？
- [ ] bf16，即 `param_dtype`
- [x] fp32：`reduce_dtype=None` 时梯度沿用参数的 dtype，这是自 2.15 起的默认行为
- [ ] fp16
> 动手计算测得收集为 bf16，reduce-scatter 为 fp32；`reduce_dtype=torch.bfloat16` 恢复 2.15 之前的行为，并让 reduce-scatter 减半。

? 为什么由 `torch.distributed.checkpoint` 在四个 rank 上写出的检查点能在两个 rank 上加载？
- [ ] 保存时 rank 0 把整个状态收集到一个文件中
- [x] 元数据记录了每个张量的全局形状和每个保存片段的偏移量，所以每个加载的 rank 读取它自己的分片所覆盖的切片
- [ ] 每个 rank 都保存模型的一份完整副本
> 每个 rank 只写出自己的分片；加载时，新的 rank 从相应的文件中读取各自新分片所需的部分。
```
