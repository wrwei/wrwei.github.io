---
title: GPU 如何运行一个内核
part: 2
minutes: 90
needs: 模块 1；屋顶线模型（AI 系列模块 10 或 AI 与大语言模型的数学基础模块 20）
lead: 跟随一个内核，走过 GPU 的流式多处理器、线程束和各级内存。
goals:
  - 描述流式多处理器、线程束、线程块、寄存器、共享内存和张量核心
  - 解释合并内存访问和分支发散，以及它们的代价
  - 由内核的寄存器用量计算占用率
---

## 线程、线程束和线程块 {#execution}

GPU 在极多的线程上同时运行同一个函数，即**内核**（kernel）。一次内核启动的线程被分成若干**线程块**（block），线程块又组成**网格**（grid）。硬件是一组**流式多处理器**（streaming multiprocessor，SM），每个都有自己的算术单元、寄存器和快速内存；H100 SXM 有 132 个。每个线程块从开始到结束都在同一个 SM 上运行，一个 SM 可以同时容纳几个线程块。

在 SM 内部，线程以 32 个为一组来处理，这样的一组称为**线程束**（warp）。线程束的 32 个线程，即它的**通道**（lane），一起发出同一条指令，各自处理自己的数据，这种方式称为单指令多线程（single instruction, multiple threads，SIMT）。SM 让许多线程束同时驻留，每个周期都在它们之间切换，而且没有代价。GPU 就是这样隐藏内存延迟的：从主存读取一次要几百个周期，一个线程束等待时，其他线程束在计算。因此，GPU 需要的线程远多于它的算术单元。这种设计与 CPU 相反：CPU 则靠大容量缓存和乱序执行来隐藏延迟。

每个线程有自己的**寄存器**（register），这是最快的存储，为该线程私有。一个线程块中的线程共享**共享内存**（shared memory）：这是一块快速的片上暂存区，在 H100 上每个 SM 最多有 228 KB（NVIDIA 的 KB 是 1,024 字节，模块 5 中片上内存的 KB 也是这样），由内核自己管理。所有线程都能访问**全局内存**（global memory），即 80 GB 的高带宽内存（high-bandwidth memory，HBM）；它容量大，但慢得多，前面有一个 50 MB 的 L2 缓存。**张量核心**（tensor core）是每个 SM 中的单元，用一条指令完成小矩阵的乘法，支持 bf16 和 fp8 等格式；[AI 系列模块 10](../ai/module_10_ZH.html#s4) 解读的规格表上那 989 TFLOP/s 的稠密 bf16 运算，就是它们的速率；普通算术单元在 fp32 下能达到 67 TFLOP/s。这里的数字来自 NVIDIA 的 H100 架构白皮书和 CUDA 编程指南（计算能力 9.0）。

::: example 填满整台机器
每个 H100 SM 最多驻留 2,048 个线程，所以整块 GPU 能容纳 $132\times2048=270{,}336$ 个线程。启动时线程块少于 132 个的内核，会让一些 SM 完全空闲；线程少于这个数目的内核，会让各个 SM 可供切换的线程束变少。一个给含一百万个元素的向量加偏置的内核，每个元素一个线程，每个线程块 256 个线程，会启动 3,907 个线程块，每个 SM 约 30 个；它们分波运行，每个 SM 每次至多 8 个，使每个 SM 都保持忙碌。
```check
same(132*2048, 270336)
same(ceiling(Rational(10**6, 256)), 3907)
rounds(Rational(3907, 132), "30")
same(2048//256, 8)
```
:::

## 内存访问 {#coalescing}

全局内存以 32 字节的**扇区**（sector）为单位读取。当一个线程束的 32 个线程同时读取时，硬件收集它们的地址，取回其中任何一个地址触及的每一个扇区。如果相邻的线程读取相邻的 4 字节字，线程束的 128 字节就落在 4 个扇区中，取回的每个字节都被用到：这样的访问是**合并访问**（coalesced access）。如果改为每个线程每 32 个字读一个，32 个地址就彼此相距 128 字节，各在不同的扇区中：32 个扇区，取回 1,024 字节，只用到 128 字节，效率为 12.5%。于是，受内存带宽限制的内核在算术不变的情况下，最多会慢八倍。

同样的线程束结构也让分支代价高昂。如果一个 `if` 把线程束中一半的线程送往一条路径、另一半送往另一条，线程束就要依次执行这两条路径，绝不会同时执行（从 Volta 一代起，它可以交错执行两条路径），而另一条路径的线程则空闲：这就是**分支发散**（branch divergence）。把线程束分成两半的分支只有一半的效率，而 32 个线程走向一致的分支不会带来额外代价。只取决于线程块或整个线程束的条件可以避免发散。

::: widget name=warp
把步长从 1 依次调到 2、4 和 8，观察取回的扇区。把起点偏移一个字：为什么原本整齐的步长为 1 的访问现在需要五个扇区？然后打开分支，比较在工作的通道所占的比例。
:::

## 占用率 {#occupancy}

**占用率**（occupancy）是一个 SM 上驻留的线程束数占它最多能容纳的线程束数的比例。驻留的线程束越多，在其他线程束等待内存时，调度器能切换过去的工作就越多。限制占用率的，是最先用完的那种资源。在 H100 上，一个 SM 有 65,536 个寄存器，最多容纳 2,048 个线程和 32 个线程块，有 228 KB 共享内存。

限制往往来自寄存器。每个线程需要 64 个寄存器的内核，只能让 $65{,}536/64=1{,}024$ 个线程驻留，是最大值的一半：占用率为 50%。每个线程用 32 个寄存器时，2,048 个线程全都放得下。共享内存以同样的方式限制线程块：使用 64 KB 共享内存的线程块，每个 SM 只放得下三个。

高占用率本身不是目标。它对靠切换线程束来隐藏内存延迟的内核很重要。写得好的矩阵乘积有意以低占用率运行，把操作数的大块保存在寄存器和共享内存中，因为从快速内存中复用数据，胜过让更多线程束等待慢速内存。模块 5 会计算这种复用。

::: example 寄存器与占用率
每个线程 64 个寄存器时，放得下 $65{,}536/64=1{,}024$ 个线程，是 2,048 的一半。每个线程 40 个寄存器时，256 个线程的线程块每个需要 10,240 个寄存器，所以放得下 6 个线程块：1,536 个线程，占用率为 75%。
```check
same(65536//64, 1024)
same(Rational(1024, 2048), Rational(1, 2))
same(65536//(40*256), 6)
same(Rational(6*256, 2048), Rational(3, 4))
```
:::

::: compute 扇区与占用率
对几种读取 4 字节字的访问模式，统计一个线程束取回的 32 字节扇区数；再对几种寄存器用量，统计一个 H100 SM 能容纳的线程数，线程块为 256 个线程。
```python
import random

SECTOR = 32                                  # bytes in one memory sector


def report(label, addresses, size=4):
    sectors = len({a // SECTOR for a in addresses})
    used = size * len(addresses)
    print(f"{label:24s} {sectors:3d} sectors, {sectors * SECTOR:5d} bytes fetched, {100 * used / (sectors * SECTOR):5.1f}% used")


lanes = range(32)
for stride in (1, 2, 4, 8, 32):
    report(f"stride {stride}", [4 * stride * t for t in lanes])
report("stride 1, shifted 1 word", [4 * (t + 1) for t in lanes])
rng = random.Random(4)
report("random words in 1 MB", [4 * rng.randrange(2 ** 18) for t in lanes])

REGISTERS, MAX_THREADS, MAX_BLOCKS = 65536, 2048, 32       # per H100 multiprocessor


def resident_threads(registers, block=256):
    return block * min(MAX_BLOCKS, MAX_THREADS // block, REGISTERS // (registers * block))


for registers in (32, 40, 64, 128, 255):
    t = resident_threads(registers)
    print(f"{registers:3d} registers per thread: {t:4d} threads resident, occupancy {100 * t / MAX_THREADS:5.1f}%")
```
```output
stride 1                   4 sectors,   128 bytes fetched, 100.0% used
stride 2                   8 sectors,   256 bytes fetched,  50.0% used
stride 4                  16 sectors,   512 bytes fetched,  25.0% used
stride 8                  32 sectors,  1024 bytes fetched,  12.5% used
stride 32                 32 sectors,  1024 bytes fetched,  12.5% used
stride 1, shifted 1 word   5 sectors,   160 bytes fetched,  80.0% used
random words in 1 MB      32 sectors,  1024 bytes fetched,  12.5% used
 32 registers per thread: 2048 threads resident, occupancy 100.0%
 40 registers per thread: 1536 threads resident, occupancy  75.0%
 64 registers per thread: 1024 threads resident, occupancy  50.0%
128 registers per thread:  512 threads resident, occupancy  25.0%
255 registers per thread:  256 threads resident, occupancy  12.5%
```
:::

从步长 8 起，每个通道都落在自己的扇区中，效率不再下降：随机访问和步长 32 一样差。偏移一个字只让完美的访问稍差一点，多出一个扇区。寄存器那张表就是 NVIDIA 工具所做的占用率计算，只是没有考虑两条更细的规则：寄存器按线程束以 256 个为单位分配，所以 33 个寄存器按 40 个计；每个线程块还要预留 1 KB 共享内存，所以 57 KB 的线程块每个 SM 只放得下三个，而不是四个。这两条规则都不改变这里的任何数字。

## 本站相关内容 {#elsewhere}

[AI 系列模块 10](../ai/module_10_ZH.html#s4) 解读 GPU 的规格表，[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#roofline) 解释屋顶线模型，它决定一个内核受计算限制还是受内存限制。[计算机科学基础，模块 9](../cs/module_09_ZH.html#s4) 解释 CPU 上的缓存与局部性，合并访问把同样的思想用在线程束上。[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels) 用 autocast 以 bf16 运行训练步中的矩阵乘积，张量核心以全速处理这种格式，并列出哪些运算仍保持 float32；[它的第一节](../pretrain/module_03_ZH.html#measure)对训练步做性能剖析，看时间花在哪里。[用 Triton 编写 GPU kernel，模块 1](../triton/module_01_ZH.html#grid) 把第一个内核写成由程序组成的网格，每个程序是一个线程块，在掩码下处理张量的一块，并[读出 H100 会运行的指令](../triton/module_01_ZH.html#roofline)：每四个相邻的 float 用一条 16 字节的加载指令，一个线程束一次读取 512 个连续字节。[该系列的模块 3](../triton/module_03_ZH.html#occupancy) 读出编译后内核的寄存器、溢出和共享内存，并按 NVIDIA `cuda_occupancy.h` 的规则把它们换算成 A100 和 H100 上的占用率。

## 练习 {#exercises}

:::: exercise 步长为 2 {#ex-4-1} ★
32 个线程以 2 个字的步长读取 4 字节的字。要取回多少个扇区？取回的字节中有多大比例被用到？
::: solution
线程束跨越 $32\times8=256$ 字节，即 8 个扇区，其中用到 128 字节：50%。
```check
same(len({(8*t)//32 for t in range(32)}), 8)
same(Rational(128, 8*32), Rational(1, 2))
```
:::
::::

:::: exercise 受共享内存限制 {#ex-4-2} ★★
一个内核每个线程用 32 个寄存器，线程块为 256 个线程，每个线程块用 64 KB 共享内存。在有 228 KB 共享内存的 H100 SM 上，它的占用率是多少？
::: solution
寄存器允许全部 2,048 个线程，但共享内存只允许 $\lfloor228/64\rfloor=3$ 个线程块：768 个线程，占用率为 $768/2048=37.5\%$。限制来自共享内存，而不是寄存器。
```check
same(65536//(32*256)*256, 2048)
same(228//64, 3)
same(Rational(3*256, 2048), Rational(3, 8))
```
:::
::::

:::: exercise 数组结构体 {#ex-4-3} ★★★
粒子以结构体数组（array of structures）的形式存储，每个结构体含四个 4 字节的数 $x$、$y$、$z$ 和 $w$。一个内核只读取 $x$，每个线程处理一个粒子。统计一个线程束取回的扇区数；如果粒子改为以数组结构体（structure of arrays）的形式存储，所有 $x$ 值放在一起，再统计一次。这一改变让每个线程束节省多少个扇区？
::: solution
在结构体数组中，相邻的 $x$ 值相距 16 字节，即步长为 4 个字：线程束跨越 512 字节，16 个扇区，其中用到 128 字节，占 25%。在数组结构体中，$x$ 值彼此相邻：4 个扇区，100% 被用到。每个线程束的每次读取因此节省 16 个扇区中的 12 个，这就是 GPU 代码偏爱数组结构体的原因。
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

? 一个线程束的线程读取彼此相距 128 字节的 4 字节字。取回的字节中有多大比例被用到？
- [ ] 100%
- [ ] 50%
- [x] 12.5%
> 每个线程的字落在各自的 32 字节扇区中：取回 1,024 字节，只用到 128 字节。

? 一个内核每个线程用 64 个寄存器，所在的 SM 有 65,536 个寄存器，能容纳 2,048 个线程。它的占用率是多少？
- [ ] 25%
- [x] 50%
- [ ] 100%
> $65{,}536/64=1{,}024$ 个线程，是 2,048 的一半。
```
