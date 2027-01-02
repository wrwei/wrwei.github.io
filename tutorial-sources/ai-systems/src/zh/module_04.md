---
title: GPU 如何运行一个内核
part: 2
minutes: 90
needs: 模块 1 和屋顶线模型（[AI 系列模块 10](../ai/module_10_ZH.html) 或 [AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html)）
lead: 跟随一个内核，走过 GPU 的流式多处理器、线程束和各级内存。
goals:
  - 描述流式多处理器、线程束、线程块、寄存器、共享内存和张量核心
  - 解释合并内存访问和分支发散，以及它们的代价
  - 给定线程块大小和资源用量，估算理论占用率
---

## 线程、线程束和线程块 {#execution}

在 NVIDIA GPU 上启动一个函数，即**内核**（kernel），就会创建一个由**线程块**（thread block）组成的**网格**（grid）。各线程可以处理输入的不同部分。GPU 有许多**流式多处理器**（streaming multiprocessor，SM），每个 SM 都有自己的算术单元、寄存器和快速内存。每个线程块在一个 SM 上运行，一个 SM 可以同时容纳多个线程块。放不下的线程块要等资源释放。本课以拥有 132 个 SM 的 [H100 SXM](https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/) 为例。

每个线程块内的线程每 32 个组成一个**线程束**（warp），每个线程占一个**通道**（lane）。若线程块中的线程数不是 32 的整数倍，最后一个线程束就有部分通道闲置。线程束调度器向一个线程束中的活跃通道发出一条指令，各通道处理自己的数据。这就是[单指令多线程](https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html)（single instruction, multiple threads，SIMT）。多个线程束的寄存器状态可以同时驻留在 SM 上。如果一个线程束要等待加载结果，调度器可以给另一个就绪的线程束发出指令，无须保存和恢复寄存器。只有其他工作已经就绪时，这种调度才能隐藏延迟。

每个线程都有私有的**寄存器**（register）。同一线程块内的线程可以通过**共享内存**（shared memory）协作，这是由内核管理的片上暂存区。[Hopper 调优指南](https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html) 给出的上限是每个 SM 228 KB。本课和模块 5 计算这类存储时，1 KB 表示 1,024 字节。不同线程块都能访问**全局内存**（global memory）。H100 SXM 有 80 GB 高带宽内存（HBM），峰值带宽为 3.35 TB/s，另有 50 MB L2 缓存。读取全局内存时，若缓存命中，就可能无须读取 HBM。

**张量核心**（tensor core）加速小矩阵的乘加运算，支持 bf16、fp8 等格式。[NVIDIA 规格表](https://www.nvidia.com/en-us/data-center/h100/) 列出的 fp32 峰值为 67 TFLOP/s，利用结构化稀疏性的 bf16 张量运算峰值为 1,979 TFLOP/s。稠密 bf16 的峰值约为后者的一半。本课沿用 [AI 系列模块 10](../ai/module_10_ZH.html#s4) 的估算值 989 TFLOP/s，一次乘加计为两次运算。

::: example 填满整台机器
H100 的每个 SM 最多驻留 2,048 个线程，整块 GPU 的上限为 $132\times2048=270{,}336$ 个线程。如果网格不足 132 个线程块，就无法用上全部 SM。给一百万个元素加偏置，每个线程处理一个元素，每个线程块有 256 个线程，共需 3,907 个线程块。最后一块只有 64 个有效元素，读写时要检查索引是否越界。只按线程数计算，每个 SM 最多容纳 8 个这样的块，整块 GPU 同时能容纳 1,056 个块。按此容量算，装满三批后还余 739 个块。实际调度时，先前的块一完成，SM 就有机会接手新块。
```check
same(132*2048, 270336)
same(ceiling(Rational(10**6, 256)), 3907)
same(10**6 - 3906*256, 64)
same(2048//256, 8)
same(132*8,1056)
same(divmod(3907,1056),(3,739))
```
:::

## 内存访问 {#coalescing}

在 H100 上，对线程束的一条全局内存加载指令，统计活跃通道触及的不同 **32 字节扇区**（sector）的数量。先假设 32 个通道各读一个按 4 字节对齐的 4 字节字，且读取地址互不相同。若起始地址是 32 字节的整数倍，且相邻通道读取相邻的字，128 字节就落在四个扇区内。这种高效的访问方式称为[合并访问](https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html#coalesced-access-to-global-memory)（coalesced access）。起点偏移一个字，同样的 128 字节就会触及五个扇区。

若步长为 32 个字，相邻通道的地址相距 128 字节。每个通道都触及不同的扇区，请求涉及的扇区共 1,024 字节，其中有用的只有 128 字节，利用率为 12.5%。扇区流量是对齐连续读取时的八倍。受缓存和其他瓶颈影响，HBM 流量和运行时间的变化倍数可能有所不同。

同一线程束的通道走上不同的执行路径，就发生了**分支发散**（branch divergence）。假设 `if` 的两个分支各有 16 个通道执行。在只属于某一分支的指令中，32 个通道槽位里只有 16 个做有效工作，另一分支还要执行自己的指令。[CUDA 编程指南](https://docs.nvidia.com/cuda/archive/12.9.1/cuda-c-programming-guide/index.html#simt-architecture) 解释了从 Volta 开始，两条路径的执行如何交错进行。这里的 50% 描述的是这些发散指令的通道利用率，不能据此断定整个内核的耗时会翻倍。若条件在线程束内部一致，就可以避免这种发散。

::: widget name=warp
把步长从 1 依次调到 2、4 和 8，再调回 1，把起点偏移一个字。哪个通道多用到了一个扇区？在“读取之后”选择“两条等长路径”。图的上半部仍然统计整个线程束共同执行的一次读取，下半部的两行则展示读取之后两条不同指令的活跃通道。
:::

## 占用率 {#occupancy}

**占用率**（occupancy）是每个 SM 上驻留的线程束数占其线程束容量的比例。H100 的一个 SM 最多容纳 64 个线程束、2,048 个线程、32 个线程块，有 65,536 个 32 位寄存器，共享内存上限为 228 KB。本课的线程块相互独立。计算理论占用率时，要看同时满足这些限制时能放下多少个完整的线程块。实际占用率通过运行时测量得到，例如只剩少量线程块时，它可能低于理论值。

以下取每块 256 个线程，即八个线程束。[分配寄存器](https://forums.developer.nvidia.com/t/optimisation-of-occupancy-summary-table/265684) 时，每个线程束的需求向上取整到 256 个寄存器的整数倍。因此每个线程使用 33 个寄存器，实际占用与使用 40 个相同。若每个线程用 32 个寄存器，且没有其他限制，2,048 个线程都能放下。

共享内存按最大配置计算。CUDA 给每个线程块预留 1 KB，因此申请 64 KB 要占用 65 KB，每个线程块最多能申请 227 KB。每块需要超过 48 KB 时，要使用动态共享内存并显式启用较大容量。对已编译的内核，可以将实际启动配置交给 [CUDA 占用率 API](https://docs.nvidia.com/cuda/cuda-runtime-api/group__CUDART__OCCUPANCY.html) 计算。

更多驻留线程束有助于隐藏内存延迟。对矩阵乘积而言，把较大的分块保存在寄存器和共享内存中，即使能驻留的线程束变少，也可能更划算。模块 5 会计算这种复用。

::: example 寄存器与占用率
设每个线程块有 256 个线程，额外限制只有寄存器用量。每个线程用 64 个寄存器时，可容纳四个线程块，共 $65{,}536/64=1{,}024$ 个线程，正好是 2,048 的一半。若每个线程用 40 个寄存器，每块需要 10,240 个寄存器，就能放下六个线程块，共 1,536 个线程，占用率为 75%。
```check
same(65536//64, 1024)
same(Rational(1024, 2048), Rational(1, 2))
same(65536//(40*256), 6)
same(Rational(6*256, 2048), Rational(3, 4))
same(256*ceiling(Rational(33*32,256)),40*32)
same(228//(57+1),3)
```
:::

::: compute 扇区与占用率
统计一条指令触及多少个扇区，其中实际用到多少个不同的字节。再按每块 256 个线程估算一个 H100 SM 的容量。在这个寄存器模型中，SM 的四个分区各有 16,384 个寄存器，每个线程块给每个分区分配两个线程束。共享内存申请量按整 KB 计。
```python
import random

SECTOR = 32                                  # bytes in one memory sector


def report(label, addresses):
    assert addresses and all(a % 4 == 0 for a in addresses)
    sectors = len({a // SECTOR for a in addresses})
    used = 4 * len(set(addresses))
    print(f"{label:24s} {sectors:3d} sectors, {sectors * SECTOR:5d} sector bytes, {100 * used / (sectors * SECTOR):5.1f}% used")


lanes = range(32)
for stride in (1, 2, 4, 8, 32):
    report(f"stride {stride}", [4 * stride * t for t in lanes])
report("stride 1, shifted 1 word", [4 * (t + 1) for t in lanes])
rng = random.Random(4)
report("random words in 1 MiB", [4 * rng.randrange(2 ** 18) for t in lanes])

REGISTERS, MAX_WARPS, MAX_BLOCKS = 65536, 64, 32            # one H100 SM
WARPS_PER_BLOCK = 8                                             # 256 threads


def resident_blocks(registers, shared_kb=0):
    assert 1 <= registers <= 255 and 0 <= shared_kb <= 227
    per_warp = 256 * ((registers + 7) // 8)
    per_partition = REGISTERS // 4 // per_warp
    return min(MAX_BLOCKS, MAX_WARPS // WARPS_PER_BLOCK,
               4 * per_partition // WARPS_PER_BLOCK, 228 // (shared_kb + 1))


assert resident_blocks(32, 57) == resident_blocks(32, 64) == 3
assert resident_blocks(33) == resident_blocks(40) == 6
for registers in (32, 33, 40, 64, 128, 255):
    warps = WARPS_PER_BLOCK * resident_blocks(registers)
    print(f"{registers:3d} registers per thread: {32 * warps:4d} threads resident, occupancy {100 * warps / MAX_WARPS:5.1f}%")
```
```output
stride 1                   4 sectors,   128 sector bytes, 100.0% used
stride 2                   8 sectors,   256 sector bytes,  50.0% used
stride 4                  16 sectors,   512 sector bytes,  25.0% used
stride 8                  32 sectors,  1024 sector bytes,  12.5% used
stride 32                 32 sectors,  1024 sector bytes,  12.5% used
stride 1, shifted 1 word   5 sectors,   160 sector bytes,  80.0% used
random words in 1 MiB     32 sectors,  1024 sector bytes,  12.5% used
 32 registers per thread: 2048 threads resident, occupancy 100.0%
 33 registers per thread: 1536 threads resident, occupancy  75.0%
 40 registers per thread: 1536 threads resident, occupancy  75.0%
 64 registers per thread: 1024 threads resident, occupancy  50.0%
128 registers per thread:  512 threads resident, occupancy  25.0%
255 registers per thread:  256 threads resident, occupancy  12.5%
```
:::

从步长 8 起，每个通道都触及不同的扇区。这次随机抽样也触及了 32 个扇区，换一次抽样则可能有通道共用扇区。偏移一个字会增加第五个扇区，因为编号为 31 的通道现在从第 128 字节偏移处开始读。占用率模型中，申请 57 KB 的块占用 58 KB，因此只能放下三个。忽略预留量会误判为四个。

## 本站相关内容 {#elsewhere}

[AI 系列模块 10](../ai/module_10_ZH.html#s4) 解读 GPU 的规格表，[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#roofline) 解释屋顶线模型，可用来估算内核的计算上限与带宽上限。[计算机科学基础，模块 9](../cs/module_09_ZH.html#s4) 解释 CPU 上的缓存与局部性，合并访问把同样的思想用在线程束上。[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels) 用 autocast 以 bf16 运行训练步中的矩阵乘积，张量核心可以加速这种格式的运算，并列出哪些运算仍保持 float32。[它的第一节](../pretrain/module_03_ZH.html#measure)对训练步做性能剖析，看时间花在哪里。[用 Triton 编写 GPU kernel，模块 1](../triton/module_01_ZH.html#grid) 把第一个内核写成由程序组成的网格，每个程序是一个线程块，在掩码下处理张量的一块。[分析 H100 运行的指令](../triton/module_01_ZH.html#roofline)可以看到，每个线程用一条 16 字节的指令加载四个相邻的 float，一个线程束一次读取 512 个连续字节。[该系列的模块 3](../triton/module_03_ZH.html#occupancy) 读出编译后内核的寄存器、溢出和共享内存，并按 NVIDIA `cuda_occupancy.h` 的规则把它们换算成 A100 和 H100 上的占用率。

## 练习 {#exercises}

:::: exercise 步长为 2 {#ex-4-1} ★
32 个通道从按 32 字节对齐的起点出发，以 2 个字为步长，各读一个 4 字节的字。要请求多少个扇区？其中多大比例的字节被用到？
::: solution
每个字的起始偏移从 0 到 $31\times8=248$，间隔为 8 字节。最后一个字节的偏移为 251。共触及编号 0 到 7 的扇区，在 $8\times32=256$ 字节中用到 128 字节，即 50%。
```check
same(31*8+3,251)
same(len({(8*t)//32 for t in range(32)}), 8)
same(Rational(128, 8*32), Rational(1, 2))
```
:::
::::

:::: exercise 受共享内存限制 {#ex-4-2} ★★
每个线程用 32 个寄存器，每块 256 个线程，已启用较大容量并申请每块 64 KB 共享内存。估算配置了 228 KB 共享内存的 H100 SM 的理论占用率。
::: solution
寄存器允许全部 2,048 个线程驻留。计入每块预留的 1 KB，共享内存把驻留数量限制在 $\lfloor228/65\rfloor=3$ 个块。即 768 个线程或 24 个线程束，占用率为 $24/64=37.5\%$。
```check
same(65536//(32*256)*256, 2048)
same(228//(64+1), 3)
same(Rational(3*256, 2048), Rational(3, 8))
```
:::
::::

:::: exercise 数组结构体 {#ex-4-3} ★★★
粒子以结构体数组（array of structures）的形式存储，每个结构体含四个 4 字节的数 $x$、$y$、$z$ 和 $w$。一个内核只读取 $x$，一个完整线程束中的相邻线程处理相邻粒子。统计该线程束请求的扇区数。如果粒子改为以数组结构体（structure of arrays）的形式存储，所有 $x$ 值放在一起，再统计一次。这一改变让每个线程束节省多少个扇区？假设两种布局中第一个 $x$ 的地址都按 32 字节对齐，每个结构体恰占 16 字节。
::: solution
在结构体数组中，各个 $x$ 的起始偏移依次为 0、16、…、496。线程束触及 16 个扇区，在 512 字节中用到 128 字节，即 25%。把所有 $x$ 连续存放，就能用满四个扇区的全部 128 字节。只读这个字段时，每个线程束节省 12 个扇区。若同时读取全部四个字段，比较结果就会不同。
```check
aos = len({(16*t)//32 for t in range(32)})
soa = len({(4*t)//32 for t in range(32)})
same([aos, soa], [16, 4])
same(aos - soa, 12)
```
:::
::::

## 自测 {#quiz}

```quiz
? GPU 如何隐藏从全局内存读取的延迟？
- [ ] 为每个线程配备一个很大的缓存
- [x] 在发出读取的线程束等待时，切换到其他驻留的线程束
- [ ] 提前预测地址
> SM 让许多线程束驻留，并从任何一个准备就绪的线程束发出指令。

? 32 个通道各读一个按 4 字节对齐的字，相邻地址间隔为 128 字节。请求的扇区中有多大比例的字节被用到？
- [ ] 100%
- [ ] 50%
- [x] 12.5%
> 每个通道的字落在不同的 32 字节扇区中。线程束在这 1,024 字节中只用到了 128 字节。

? 每块 256 个线程，每个线程用 64 个寄存器，没有其他限制时，H100 SM 的理论占用率是多少？
- [ ] 25%
- [x] 50%
- [ ] 100%
> $65{,}536/64=1{,}024$ 个线程，是 2,048 的一半。
```
