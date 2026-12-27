---
title: 第一个 kernel
part: 1
minutes: 90
needs: Python 和 PyTorch；AI 系统，模块 4 和 5 会有帮助
lead: 编写一个 Triton kernel，在网格上启动它，在没有 GPU 的计算机上对照 PyTorch 测试它，读懂 GPU 将运行的指令，并在租用 GPU 之前就知道一个逐元素 kernel 能有多快。
goals:
  - 把 kernel 写成由程序组成的网格，每个程序在掩码下加载一个偏移块，块大小是 `tl.constexpr`；用 `triton.cdiv` 或启动参数的函数给出网格来启动它
  - 在 Triton 的解释器中对照 PyTorch 测试 kernel：算术允许时要求精确一致，不允许时使用由数值格式推导出的容差；并抓出解释器看不到的缺失掩码
  - 统计逐元素 kernel 搬运的字节数，并换算成屋顶线时间；对 Llama 3 8B 的 4,096 个词元，SwiGLU 的激活融合后搬运 336 MiB，作为三个 eager kernel 则搬运 896 MiB，在 H100 上分别为 105 µs 和 280 µs
---

PyTorch 中每个在 GPU 上计算的运算都要运行一个 **kernel**，即 GPU 在成千上万个线程上同时执行的函数（[AI 系统，模块 4](../ai-systems/module_04_ZH.html#execution)）。PyTorch 为每个运算调用一个现成的 kernel，`torch.compile` 则生成新的 kernel，把一串运算融合起来。本系列用 Triton 手写 kernel，而 `torch.compile` 自己为 GPU 生成的正是 Triton 代码。一个 Triton kernel 描述一个*程序*（program）对张量的一个*块*（block）做什么，由编译器决定 GPU 的线程怎样执行它。本课编写两个 kernel：Triton 第一个教程中的向量加法，以及 SwiGLU 的激活 $\mathrm{silu}(a)\cdot b$，eager 模式的 PyTorch 要遍历三遍，它一遍完成。本课在没有 GPU 的计算机上运行它们，对照 PyTorch 测试它们，统计它们搬运的字节数（对这类 kernel，字节数决定速度），并读懂 H100 将运行的指令。编写、证明、计数和阅读贯穿本系列的每一课，本课为这四件事搭好工具。

## 程序、块和掩码 {#grid}

自己写 kernel 应当放在最后，先试 `torch.compile`。它的代码生成器 TorchInductor 会把一串逐元素运算，以及归约连同其前后的逐元素工作，融合成单个 kernel，在 GPU 上用 Triton 编写它们：`"triton"` 是 PyTorch 2.16 默认的 `cuda_backend`。[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels) 展示了它在一个训练步中融合了什么。在本机的 CPU 上，`torch.compile` 把 `a * torch.sigmoid(a) * b` 这三个 eager kernel 变成一个生成的 kernel `cpp_fused_mul_sigmoid_0`，本课的融合 kernel 做的也不过如此。自己写的 kernel 在三种情况下才值得。编译出的代码搬运的字节可能仍远多于计算所需，这一点性能剖析（profile）会显示出来（[AI 系统，模块 6](../ai-systems/module_06_ZH.html#mfu)）。快的版本可能是另一种算法，任何编译器都无法从 eager 代码推导出来，例如 FlashAttention 在键的各个块上做的在线 softmax（本系列模块 7 和 8）：Inductor 自己能识别完整写出的注意力，把它交给 PyTorch 的融合注意力 kernel，而那些 kernel 是人手写的。或者，这个运算是新的，还没有哪个库提供它。每个 kernel 都是要测试、要移植到下一代 GPU、要维护的代码，所以写之前先测量，写之后再测量一次。

Triton 的工作单位是**程序**，即 kernel 的一个运行实例。一次启动（launch）开始一个由程序组成的**网格**（grid），程序沿一个、两个或三个轴编号，`tl.program_id(axis)` 给出一个程序的编号。在 NVIDIA GPU 上，一个程序作为一个线程块在一个流式多处理器（SM）上运行，这个线程块有 `num_warps` 个线程束（warp），默认 4 个。程序在**块**上计算：块是保存在程序寄存器中的值组成的张量，它的形状在编译 kernel 时就已固定，每个轴的长度都是 2 的幂，元素至多 $2^{20}=1{,}048{,}576$ 个（Triton 3.9.0 的 `validate_block_shape`）。在 CUDA C++ 中，你写的是每个线程做什么。在 Triton 中，你写的是每个程序对它的块做什么，由编译器把每个块分摊到程序的各个线程上，挑选向量指令，并把值保存在寄存器中。下面是加法 kernel，与 Triton 的教程 `01-vector-add.py` 中的相同；动手计算运行的正是这段代码：

```python norun
@triton.jit
def add_kernel(x_ptr, y_ptr, out_ptr, n, BLOCK: tl.constexpr):
    # As Triton's tutorial 01-vector-add: program pid handles elements pid * BLOCK ... pid * BLOCK + BLOCK - 1.
    pid = tl.program_id(0)
    offs = pid * BLOCK + tl.arange(0, BLOCK)
    mask = offs < n                      # the last block may run past the end: those lanes neither load nor store
    x = tl.load(x_ptr + offs, mask=mask)
    y = tl.load(y_ptr + offs, mask=mask)
    tl.store(out_ptr + offs, x + y, mask=mask)


def add(x, y, block=1024):
    assert x.shape == y.shape and x.dtype == y.dtype and x.is_contiguous() and y.is_contiguous()
    out = torch.empty_like(x)
    n = x.numel()
    add_kernel[(triton.cdiv(n, block),)](x, y, out, n, BLOCK=block)
    return out
```

传给 kernel 的张量以指向其第一个元素的**指针**到达，所以 `x_ptr + offs` 是由 1,024 个指针组成的块，`tl.load` 一次读取全部这些地址。程序 `pid` 负责的**偏移**是 `pid * BLOCK + tl.arange(0, BLOCK)`：程序 0 负责元素 0 到 1,023，程序 1 负责接下来的 1,024 个，依此类推。偏移索引的是张量的内存，所以 `add` 要求张量是连续的。当 $n$ 不是块大小的倍数时，最后一个程序的偏移会越过末尾。**掩码**（mask）`offs < n` 关掉这些**通道**（lane）：被掩码屏蔽的通道既不加载也不存储。被屏蔽的加载返回 `other=` 给出的值；按 Triton 文档的说法，不给这个参数时，值是未定义的。这里没有什么会读它，但归约会读（模块 2）。`BLOCK` 是一个 **`tl.constexpr`**，即编译 kernel 时就已知的值，`tl.arange` 的长度必须是这样的值。`BLOCK` 的每个取值都编译出一个单独的 kernel，块的大小写死在它的指令里。

启动 kernel 的方法是用网格对它做索引，然后调用它。网格是由程序数组成的元组，这里是 `(triton.cdiv(n, block),)`，其中 `triton.cdiv(a, b)` 即 $\lceil a/b\rceil$；网格也可以是返回这样一个元组的函数。Triton 调用这个函数时，把启动的参数放在一个字典里传给它，这个字典按惯例命名为 `meta`，这样网格就能跟随在别处选定的块大小，自动调优（autotuning）时必须如此（模块 4）：

```python norun
grid = lambda meta: (triton.cdiv(n, meta["BLOCK"]),)
add_kernel[grid](x, y, out, n, BLOCK=256)   # 385 programs for n = 98,432
```

按教程的要求，用关键字传递 `tl.constexpr` 参数。在 GPU 上，这个调用在 kernel 进入队列后立即返回，那时 kernel 还没有运行，所以只能按 [AI 系统，模块 6](../ai-systems/module_06_ZH.html#timers) 讲的方法为它计时。

::: widget name=grid
在 A 部分，保留默认的 7 × 40 张量和一维划分，BLOCK 为 64：网格为 (5,)，共 320 个通道，其中 40 个（12.5%）被关掉，全都在最后一个程序中，那个程序有 24 个活跃通道。试试 BLOCK 16，再试 512。为什么只有最后一个程序需要掩码？哪个块大小浪费的通道最多？然后切换到二维划分：默认的 32 × 64 块用一个程序覆盖整个张量，关掉了它 2,048 个通道中的 1,768 个；试试 8 × 8 的块。B 部分是矩阵乘积的各个程序的运行顺序，模块 4 会再回到它。
:::

::: example 覆盖长度不规整的向量
Triton 的教程把含 $n=98{,}432$ 个元素的向量相加。BLOCK 为 1,024 时，网格有 $\lceil98{,}432/1{,}024\rceil=97$ 个程序、$97\times1{,}024=99{,}328$ 个通道，其中 896 个（0.9%）被屏蔽，全都在最后一个程序中，那个程序有 128 个活跃通道。BLOCK 为 4,096 时，有 25 个程序和 3,968 个被屏蔽的通道，占 3.9%。对 $n=4{,}097$，即比四个 1,024 的块多一个元素，第五个程序有 1 个活跃通道和 1,023 个被屏蔽的通道：全部通道中有五分之一什么也不做。有 4 个线程束、每个线程束 32 个线程时，BLOCK 为 1,024 的程序中每个线程处理 8 个元素。而 97 个程序最多只能占用 H100 的 132 个流式多处理器中的 97 个：这么小的向量会让 GPU 部分空闲，无论 kernel 写得多好。
```check
same(ceiling(Rational(98432, 1024)), 97)
same(97*1024, 99328)
same(99328 - 98432, 896)
rounds(Rational(896, 99328)*100, "0.9")
same(98432 - 96*1024, 128)
same(ceiling(Rational(98432, 4096)), 25)
same(25*4096 - 98432, 3968)
rounds(Rational(3968, 25*4096)*100, "3.9")
same(4097 - 4*1024, 1)
same(ceiling(Rational(4097, 1024)), 5)
same(5*1024 - 4097, 1023)
rounds(Rational(1023, 5*1024), "0.2")
same(Rational(1024, 4*32), 8)
holds(97 < 132)
same(2**20, 1048576)
same(ceiling(Rational(98432, 256)), 385)
same(ceiling(Rational(7*40, 64)), 5)
same(5*64 - 7*40, 40)
rounds(Rational(40, 320)*100, "12.5")
same(7*40 - 4*64, 24)
same(32*64, 2048)
same(32*64 - 7*40, 1768)
same(ceiling(Rational(7, 8))*ceiling(Rational(40, 8)), 5)
```
:::

## 没有 GPU 时的测试 {#testing}

本系列在普通计算机上检验每个 kernel，方法有两种，本节一次性为每一课搭好。第一种是 Triton 的**解释器**。设置环境变量 `TRITON_INTERPRET=1` 后，启动一个 `@triton.jit` kernel 会在 Python 中运行同一份源代码，而不是在 GPU 上运行：Triton 把每个张量参数的内存复制到主机，按网格顺序一次运行一个程序，由 NumPy 完成每个块的算术，再把内存复制回去。CPU 张量可以直接使用。这个变量必须在导入 `triton` 之前设置，因为 Triton 本身用 Triton 写成的库函数，例如 `tl.sum`、`tl.max` 和 `tl.sigmoid`，会在导入时为其中一种模式准备好；之后再打开解释器，任何调用它们的 kernel 都会失败。所以每一课检验的运行，第一个代码块都以这几行开头：

```python norun
import os
os.environ.setdefault("TRITON_INTERPRET", "1")          # before importing triton
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")  # keep 3.9's default; it changes in 3.10
```

第二行保留 Triton 3.9 的默认做法，即在编译出的代码中把一次乘法和一次加法融合成一条指令，并消除“这一默认做法将在 Triton 3.10 中改变”的警告。`setdefault` 不会改动在外部设置的值：设为 `TRITON_INTERPRET=0`，在有 GPU 的机器上、张量也在 GPU 上时，同样的 kernel 就在 GPU 上运行。解释器很慢，所以检验的运行让张量小、块大。

解释器运行你的 kernel，但它不是 GPU，会漏掉 GPU 会惩罚的错误。它不检查边界：加载或存储会去往程序算出的任何地址。程序之间从不重叠，所以数据竞争和缺失的同步都无法显现。`num_warps` 和其他启动选项被忽略；没有 `other=` 的被屏蔽加载返回零，而在 GPU 上这个值是未定义的；乘法和加法也从不融合。在 Triton 3.9.0 中，它还会算错 bfloat16 的算术，因为它把 bf16 值存成原始的 16 位整数，再对这些整数做加法或乘法：动手计算中 64 对 bf16 数相加，64 个和全错。bf16 转换为 fp32 是精确的，所以本系列中接受 bf16 的 kernel 在加载后立即把它加宽，测试在 fp32 和 fp16 下运行，模块 11 会展示这个缺陷，以及如何诚实地测试低精度。

测试把 kernel 与一个参照比较，这里的参照是 PyTorch 自己的结果；凡是算术允许的地方，比较都应当是精确的。加法允许：IEEE 加法把精确的和舍入到最近的可表示数，fp16 和 fp32 都是如此，所以 kernel 与 `x + y` 必须逐位一致，动手计算在两种类型、三种长度下检查 `torch.equal`。SwiGLU 的激活则不然。kernel 在 fp32 下计算 $a/(1+e^{-a})\cdot b$，而 PyTorch 用它自己的指数函数计算 $a\,\sigma(a)\,b$，所以在 fp32 下，三分之一的输出与 PyTorch 的结果在最后几位上不同，最多相差 4 个末位单位（ulp）。在 GPU 上，编译出的 kernel 又用另一种指数函数，即一条近似的硬件指令（第三节）。测试这样的 kernel 需要一个容差，还需要一个理由。把两个结果都与由同样输入算出的 float64 参照比较，就得到这个理由：各自相对于最大值的误差。

::: example 多接近才算够接近
fp16 在二进制小数点后保留 10 位（[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html#formats)），所以 $2^e$ 与 $2^{e+1}$ 之间的数彼此相距 $2^{e-10}$，舍入到最近的数会让值 $v$ 移动至多 $2^{e-11}$：
$$
\lvert\mathrm{fl}(v)-v\rvert\le2^{-11}\lvert v\rvert.
$$
$2^{-11}$ 等于 $4.88\times10^{-4}$。kernel 在 fp32 下计算，只在存储时舍入一次，所以它的误差不超过最大值的 $2^{-11}$ 再加上 fp32 自身的误差（约 $10^{-7}$）：动手计算测得 $2.7\times10^{-4}$。PyTorch 的 eager 运算链在它的三个 kernel 之后各舍入一次，所以误差可能接近这个界的三倍，即 $1.46\times10^{-3}$；实测为 $7.7\times10^{-4}$，几乎是 kernel 的三倍。在 fp32 下，一次舍入让值移动至多其自身的 $2^{-24}\approx5.96\times10^{-8}$，kernel 和 PyTorch 都测得 $8.7\times10^{-8}$。测试由这些界得出：在 fp16 下，误差在最大值的 $2^{-11}+10^{-6}$ 以内；在 fp32 下，在 $10^{-6}$ 以内。靠不断放宽、直到测试通过而找到的容差，也会放过下一个缺陷。
```check
rounds(Float(2)**-11, "4.88e-4")
rounds(3*Float(2)**-11, "1.46e-3")
rounds(Float(2)**-24, "5.96e-8")
holds(Rational(27, 10**5) < Rational(1, 2**11))
holds(Rational(77, 10**5) < 3*Rational(1, 2**11))
holds(Rational(5, 2) < Rational(77, 27) < 3)
holds(Rational(87, 10**9) < Rational(1, 10**6))
```
:::

掩码需要专门的测试，因为解释器抓不到缺失的掩码。让 kernel 的输入在末尾之后的内存中接着放毒值，让输出后面跟着金丝雀值（canary），然后检查结果和金丝雀值。动手计算中的 `padded` 把一个张量放在一个缓冲区的开头，缓冲区的长度向上取整到整块：每个输入后面跟着 NaN，输出后面跟着 $-7$。当 $n=4{,}097$ 时，kernel 没有碰全部 1,023 个金丝雀值中的任何一个。同一个 kernel 去掉掩码后，仍然正确地算出全部 4,097 个和，所以只比较 `out` 与 `x + y` 的测试会通过；但它在每个输入的末尾之后读取了 1,023 个毒值，并把 1,023 个 NaN 写到金丝雀值上。在 GPU 上，这些写入会落到张量后面的任何东西上。PyTorch 的 GPU 分配器把每次分配向上取整到 512 字节的倍数，并把不超过 1 MiB 的小分配打包进 2 MiB 的块中（PyTorch 2.16 的 `c10/core/AllocatorConfig.h` 中的 `kMinBlockSize`、`kSmallSize` 和 `kSmallBuffer`），所以短距离的越界通常留在分配器的内存之内，在那里悄无声息地破坏填充区或相邻的张量，而不会让程序停下来。

在没有 GPU 时检验 kernel 的第二种方法，是为某种 GPU 编译它。给定 kernel 的源代码和一个 `GPUTarget`，`triton.compile` 为一种受支持的 GPU 运行 Triton 的整条流水线：Triton IR、带有布局（layout）的 Triton GPU IR、LLVM IR，然后是 NVIDIA 的汇编语言 PTX，以及由 Triton 的 wheel 包中附带的 `ptxas` 汇编出的 cubin；对 AMD，则是 AMDGCN 汇编和一个二进制文件。本系列使用 `sm_80`（A100）、`sm_90`（H100）、`sm_100`（B200）和 `gfx942`（MI300X）。这里什么也不运行，所以它对时间毫无说明。它准确地说明 GPU 会得到哪些指令、多少寄存器和多少共享内存，每次编译都一样。一个进程不能既解释又编译调用 Triton 库函数的 kernel，所以本系列的辅助函数 `compile_for` 把 kernel 的源代码写到一个文件中，在一个不设 `TRITON_INTERPRET` 的新 Python 进程中编译它，并绕过 Triton 的磁盘缓存，否则缓存可能返回旧的结果，掩盖一次失败。然后 `compiled_facts` 统计指令，并用同样在 wheel 包中的 `cuobjdump` 读取寄存器和溢出（spill）。有一个细节决定了这是否真是 GPU 会运行的代码。真正启动时，Triton 的启动器会检查参数：对齐到 16 字节的指针，或是 16 的倍数的整数，被标记为可被 16 整除；等于 1 的整数变成常量（Triton 3.9.0 的 `python/src/specialize.cc`）。它为遇到的每种模式编译一个单独的 kernel 版本。`compile_for` 标记每个指针，因为 PyTorch 会对齐新张量，并标记 `aligned=` 中列出的整数；漏掉它们，编译出的代码就不是 GPU 会运行的代码。

## 字节、屋顶线模型和编译出的代码 {#roofline}

逐元素 kernel 对每个元素只做几次运算，却必须把每个输入至少读一次、每个输出至少写一次。加法对每个元素做 1 次浮点运算，在 fp32 下搬运 12 字节，**算术强度**（arithmetic intensity）为 $1/12\approx0.083$ FLOP/字节，比 295 FLOP/字节低约 3,500 倍；在 H100 上，算术强度达到 295 FLOP/字节时，成为限制的才是算术而不是内存（[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#roofline)）。它的时间由字节数决定：
$$
t\ \ge\ \frac{\text{搬运的字节数}}{\text{带宽}},
$$
其中带宽取 H100 的 3.35 TB/s 显存带宽（Shah 等，2024）。这个**屋顶线时间**（roofline time）是一个下界。真实的 kernel 只能达到带宽的一部分，很小的 kernel 则主要受公式没有计入的代价支配，例如启动它的代价；模块 9 测量 kernel 能接近到什么程度。屋顶线模型（roofline）还说明该优化什么。在这里，浮点运算几乎是免费的，字节却不是，而单个逐元素 kernel 必须搬运的字节由它的输入和输出决定。要少搬运字节，就得在每次遍历内存时多做些事：这就是**融合**（fusion），见 [AI 系统，模块 5](../ai-systems/module_05_ZH.html#fusion)。

SwiGLU 的激活 $\mathrm{silu}(a)\cdot b=a\,\sigma(a)\,b$ 位于每个 SwiGLU MLP 的矩阵乘积之间（[基础模型与预训练，模块 17](../llm/module_17_ZH.html#mlp-attention)）。写成 `a * torch.sigmoid(a) * b` 时，它作为三个 eager kernel 运行。`sigmoid` 读取 $a$、写出 $\sigma(a)$；第一次乘法读取 $a$ 和 $\sigma(a)$、写出它们的乘积；第二次乘法读取这个乘积和 $b$、写出结果：为 $n$ 个输出搬运了 $8n$ 个元素。动手计算通过观察 PyTorch 分派的运算来统计它们。`F.silu(a) * b` 运行两个 kernel，因为 PyTorch 有自己的 SiLU kernel，搬运 $5n$ 个元素。融合 kernel 读取 $a$ 和 $b$、写出输出，共 $3n$ 个，是三 kernel 运算链的八分之三；它的中间值从不离开寄存器。它在加载后把 16 位输入加宽到 fp32（`.to(ACC)`），因为 `tl.exp` 只接受 fp32 和 fp64，并只在存储时舍入一次。

::: example Llama 3 8B 中 SwiGLU 的激活
Llama 3 8B 的 MLP 宽 14,336，是模型宽度 4,096 的 3.5 倍，所以 4,096 个词元（token）给出 $n=4{,}096\times14{,}336=58{,}720{,}256$ 个激活值，在 bf16 下每个 2 字节。融合 kernel 搬运 $3n\times2=352{,}321{,}536$ 字节，即 336 MiB，在 H100 上至少需要 105.2 µs。`F.silu(a) * b` 搬运 560 MiB，需要 175.3 µs；三 kernel 运算链搬运 896 MiB，需要 280.5 µs。对这些词元做前向传播时，在模型的 32 层上，融合比三个 kernel 节省 5.6 ms，比 `F.silu` 节省 2.2 ms。kernel 还对每个元素执行两次特殊函数运算：指数，以及除法在机器码中变成的倒数（`MUFU.EX2` 和 `MUFU.RCP`，模块 2 会读到它们）。按 H100 上这类特殊函数 3.9 TFLOP/s 的速率（Shah 等，2024），这 1.174 亿次运算需要 30.1 µs，不到字节所需时间的三分之一：即使融合之后，这个激活仍受限于内存带宽。
```check
n_ = 4096*14336
same(Rational(14336, 4096), Rational(7, 2))
same(n_, 58720256)
same(3*n_*2, 352321536)
same(Rational(3*n_*2, 2**20), 336)
bw_ = Rational(335, 100)*10**12
rounds(3*n_*2/bw_*10**6, "105.2")
same(Rational(5*n_*2, 2**20), 560)
rounds(5*n_*2/bw_*10**6, "175.3")
same(Rational(8*n_*2, 2**20), 896)
rounds(8*n_*2/bw_*10**6, "280.5")
rounds(32*(8 - 3)*n_*2/bw_*1000, "5.6")
rounds(32*(5 - 3)*n_*2/bw_*1000, "2.2")
rounds(Float(2*n_)/10**6, "117.4")
rounds(2*n_/(Rational(39, 10)*10**12)*10**6, "30.1")
holds(2*n_/(Rational(39, 10)*10**12) < (3*n_*2/bw_)/3)
same(Rational(3, 8), Rational(375, 1000))
rounds(Rational(989, 335)*100, "295")
rounds(Rational(989, 335)*100*12, "3.5e3")
```
:::

GPU 会运行什么？动手计算为 H100 编译加法 kernel，与启动器为 $n=98{,}432$（16 的倍数）构建的版本相同。一个程序有 128 个线程，所以每个线程处理块中 1,024 个元素里的 8 个。编译器给每个线程两段、每段四个相邻的浮点数，每段用一条 16 字节的指令 `ld.global.v4.b32` 加载：每个线程为 $x$ 和 $y$ 共做 4 次这样的加载，再做 2 次同样宽度的存储，使用 26 个寄存器，不用共享内存。在一个线程束中，一次这样的加载读取 512 个连续字节，是完美的合并访存（coalesced access）（[AI 系统，模块 4](../ai-systems/module_04_ZH.html#coalescing)）。对 A100（`sm_80`），指令数和寄存器数都相同。掩码让每个线程付出两次比较，每段四个元素一次：因为 $n$ 是 16 的倍数，每段又都从 4 的倍数开始，所以一段要么完全在张量之内，要么完全越过了末尾，一个谓词就能守住一次向量加载。

缺少这一信息，代码就会改变。对 $n=4{,}097$，启动器无法标记 $n$，编译器也就无法证明一段中的四个通道共享同一个掩码值，于是把每个向量拆成单个的 32 位访问，每次访问前都有自己的比较：每个线程 16 次加载和 8 次存储，而不是 4 次和 2 次；8 次比较，而不是 2 次。字节数相同，搬运它们的指令却是原来的四倍，这是否耗费时间取决于 GPU，留给模块 9 去测量。完全不用掩码时，加载又变回向量加载，比较也消失了，但这样的 kernel 只在 BLOCK 整除 $n$ 时才正确。因为启动器为每种模式编译一个版本，同一个 `add` 在 98,432 个元素上运行向量代码，在 4,097 个元素上运行标量代码。在 MI300X 上，波前（wavefront）有 64 个线程，4 个线程束的程序中 256 个线程各负责 4 个元素，每个输入用一条 16 字节的 `global_load_dwordx4` 加载，使用 10 个向量寄存器；没有对齐提示时则是 8 次单个加载。融合的 SwiGLU 编译出同样的向量加载，外加每个线程 8 条 `ex2.approx.f32` 指令和 8 条 `div.full.f32`。对 fp32，Triton 在 NVIDIA GPU 上用那条近似的硬件指数指令，把 $e^x$ 算成 $2^{x\log_2e}$，它自己的测试要求 `div.full.f32` 的误差在 2 个末位单位以内。这就是第二节的容差在 GPU 上也必须成立的原因：在那里，同一个公式运行在不同的指令上。

::: example 启动器告诉了编译器什么
$98{,}432=16\times6{,}152$，所以启动器标记 $n$；$4{,}097=16\times256+1$，所以无法标记。每个线程在一个输入中的 8 个元素共 32 字节，即两个 16 字节的向量，所以两个输入需要 4 次加载，输出需要 2 次存储；一条加载指令在一个线程束的 32 个线程上覆盖 $32\times16=512$ 字节。不做标记时，每个元素各是一次访问：16 次加载和 8 次存储，指令数是原来的四倍。比较则从每个元素一次降为每四个元素一次。无论运行哪个版本，每个满的程序都搬运 $1{,}024\times12=12{,}288$ 字节，整个启动搬运 1,181,184 字节，H100 的内存 0.35 µs 就能搬完：工作量太少，远不足以占满一块 GPU，正如第一个例题所发现的。在 MI300X 上，$1{,}024/(4\times64)=4$ 个 4 字节的元素构成每个输入的一次 16 字节加载。
```check
same(16*6152, 98432)
same(16*256 + 1, 4097)
same(8*4, 32)
same(Rational(32, 16)*2, 4)
same(Rational(32, 16), 2)
same(32*16, 512)
same(2*8, 16)
same(Rational(16, 4), 4)
same(Rational(8, 2), 4)
same(1024*12, 12288)
same(98432*12, 1181184)
rounds(Rational(1181184, 1)/(Rational(335, 100)*10**12)*10**6, "0.35")
same(Rational(1024, 4*64), 4)
same(4*4, 16)
```
:::

::: compute 两个 kernel：测试、计数和编译
第一个代码块是本项目 `kernels.py` 中属于本模块的部分：`add_kernel` 和 `swiglu_fwd_kernel`，连同它们的启动器、PyTorch 参照实现和字节计数，以及 `acc_type`。这里新增的有：`add_kernel_nomask`，即去掉掩码的加法；`padded`，用来构建投毒的缓冲区；`tensor_bytes` 和 `Traffic`，记录 eager 模式的 PyTorch 分派的运算及其读写的字节数；以及误差度量 `worst`。它打印：(1) 两个 kernel 在三种长度、fp32 和 fp16 下与 PyTorch 的对照，一次从 `meta` 读取网格的启动，以及解释器的 bf16 缺陷；(2) 被投毒的缓冲区抓到的缺失掩码。第二个代码块加入库中的 `GPUS` 和 `roofline`，打印 (3) SwiGLU 激活三个版本的 kernel 和字节数，以及 (4) H100 上的屋顶线时间。第三个代码块加入 `TARGETS`、`compile_for`、`count_instructions` 和 `compiled_facts`，打印 (5) 为 `sm_90`、`sm_80` 和 `gfx942` 编译的加法和 SwiGLU 的各项事实。它不打印计时，运行约需 10 秒：在解释器中不到一秒，另有七次编译，每次约一秒。
```python
import os

# Read when triton is imported, so they come first. TRITON_INTERPRET=1 runs every kernel on CPU tensors, one program
# at a time, in NumPy; set it to 0 before importing triton to run the kernels on a GPU, with tensors on the GPU.
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")   # keep 3.9's default (multiply-adds fused), silence its warning
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")       # one NumPy thread: jobs running side by side share the cores

import base64
import inspect
import json
import re
import subprocess
import sys
import tempfile
import textwrap
from types import SimpleNamespace

import torch
import torch.nn.functional as F
import triton
import triton.language as tl
from torch.utils._python_dispatch import TorchDispatchMode


def acc_type(t):
    """The dtype a kernel computes in: float32, or float64 for float64 inputs, so that gradcheck can test it."""
    return tl.float64 if t.dtype == torch.float64 else tl.float32


# ------------------------------------------------------------------------- Lesson 1: elementwise kernels

@triton.jit
def add_kernel(x_ptr, y_ptr, out_ptr, n, BLOCK: tl.constexpr):
    # As Triton's tutorial 01-vector-add: program pid handles elements pid * BLOCK ... pid * BLOCK + BLOCK - 1.
    pid = tl.program_id(0)
    offs = pid * BLOCK + tl.arange(0, BLOCK)
    mask = offs < n                      # the last block may run past the end: those lanes neither load nor store
    x = tl.load(x_ptr + offs, mask=mask)
    y = tl.load(y_ptr + offs, mask=mask)
    tl.store(out_ptr + offs, x + y, mask=mask)


def add(x, y, block=1024):
    assert x.shape == y.shape and x.dtype == y.dtype and x.is_contiguous() and y.is_contiguous()
    out = torch.empty_like(x)
    n = x.numel()
    add_kernel[(triton.cdiv(n, block),)](x, y, out, n, BLOCK=block)
    return out


def add_ref(x, y):
    return x + y


def add_bytes(n, elem):
    return 3 * n * elem   # read x and y, write the sum


@triton.jit
def swiglu_fwd_kernel(a_ptr, b_ptr, out_ptr, n, BLOCK: tl.constexpr, ACC: tl.constexpr):
    # SwiGLU's activation silu(a) * b = a * sigmoid(a) * b in one pass: read a and b once, write once.
    pid = tl.program_id(0)
    offs = pid * BLOCK + tl.arange(0, BLOCK)
    mask = offs < n
    a = tl.load(a_ptr + offs, mask=mask).to(ACC)   # tl.exp takes fp32 or fp64 only; 16-bit inputs are widened
    b = tl.load(b_ptr + offs, mask=mask).to(ACC)
    out = a / (1 + tl.exp(-a)) * b
    tl.store(out_ptr + offs, out.to(out_ptr.dtype.element_ty), mask=mask)


def swiglu_forward(a, b, block=1024):
    assert a.shape == b.shape and a.dtype == b.dtype and a.is_contiguous() and b.is_contiguous()
    out = torch.empty_like(a)
    n = a.numel()
    swiglu_fwd_kernel[(triton.cdiv(n, block),)](a, b, out, n, BLOCK=block, ACC=acc_type(a))
    return out


def swiglu_ref(a, b):
    """Three eager kernels, each reading its inputs from memory and writing its result back."""
    return a * torch.sigmoid(a) * b


def swiglu_bytes(n, elem, fused=True):
    """Fused: read a, b, write out. Eager (swiglu_ref): sigmoid reads 1 writes 1, each product reads 2 writes 1."""
    return (3 if fused else 2 + 3 + 3) * n * elem


@triton.jit
def add_kernel_nomask(x_ptr, y_ptr, out_ptr, n, BLOCK: tl.constexpr):
    # New here: add_kernel with its mask left out, a bug that the interpreter does not catch.
    pid = tl.program_id(0)
    offs = pid * BLOCK + tl.arange(0, BLOCK)
    x = tl.load(x_ptr + offs)
    y = tl.load(y_ptr + offs)
    tl.store(out_ptr + offs, x + y)


def padded(t, block, fill):
    """New here: a copy of t at the start of a buffer padded to whole blocks, with `fill` in the padding.
    Returns (a view of the first t.numel() elements, the whole buffer). The interpreter checks no bounds, so a
    kernel that writes past the end of the view changes the padding, where a test can see it."""
    n = t.numel()
    buf = torch.full((triton.cdiv(n, block) * block,), fill, dtype=t.dtype)
    buf[:n] = t
    return buf[:n], buf


def tensor_bytes(tree):
    """Bytes of the tensors in a nested structure; a broadcast view (an expand, as autograd makes of a mean's
    gradient) counts at the size of its storage, not of its shape."""
    return sum(min(x.numel() * x.element_size(), x.untyped_storage().nbytes())
               for x in torch.utils._pytree.tree_leaves(tree) if isinstance(x, torch.Tensor))


class Traffic(TorchDispatchMode):
    """Inside `with Traffic() as t:`, records the operations PyTorch dispatches and the bytes they move, taking
    each operation as one kernel that reads every tensor argument and writes every result once; t.moves keeps
    each operation's bytes read and bytes written. Views (view, expand, transpose) move nothing and are left
    out."""

    def __init__(self):
        super().__init__()
        self.ops, self.bytes, self.moves = [], 0, []

    def __torch_dispatch__(self, func, types, args=(), kwargs=None):
        out = func(*args, **(kwargs or {}))
        if not func.is_view:
            read, written = tensor_bytes((args, kwargs)), tensor_bytes(out)
            self.ops.append(func.overloadpacket.__name__)
            self.bytes += read + written
            self.moves.append((read, written))
        return out


def worst(out, ref):
    """The largest error of out against a reference, relative to the reference's largest value, in float64."""
    return ((out.double() - ref).abs().max() / ref.abs().max()).item()


print("1. The kernels in Triton's interpreter against PyTorch, BLOCK 1,024")
g = torch.Generator().manual_seed(0)
for n in (1, 4097, 98432):
    programs = triton.cdiv(n, 1024)
    same = [torch.equal(add(x, y), add_ref(x, y))
            for dt in (torch.float32, torch.float16)
            for x, y in [(torch.randn(n, generator=g).to(dt), torch.randn(n, generator=g).to(dt))]]
    label = "program," if programs == 1 else "programs,"
    print(f"   n = {n:6,}: {programs:2d} {label:9s} {programs * 1024 - n:5,} lanes masked; "
          f"add equal to x + y in fp32 and fp16: {all(same)}")
x, y = torch.randn(98432, generator=g), torch.randn(98432, generator=g)
grid = lambda meta: (triton.cdiv(98432, meta["BLOCK"]),)
out = torch.empty_like(x)
add_kernel[grid](x, y, out, 98432, BLOCK=256)
print(f"   grid read from meta, BLOCK 256: {grid({'BLOCK': 256})[0]} programs; the same sums: {torch.equal(out, add(x, y))}")
a, b = torch.randn(98432, generator=g), torch.randn(98432, generator=g)
mine, theirs = swiglu_forward(a, b), swiglu_ref(a, b)
ulps = (mine.view(torch.int32) - theirs.view(torch.int32)).abs()   # same signs: the distance in units in the last place
print(f"   SwiGLU fp32 equal to PyTorch's bit for bit: {torch.equal(mine, theirs)}; "
      f"{(ulps > 0).float().mean().item():.0%} of outputs differ, by up to {ulps.max().item()} units in the last place")
errors = {}
for dt in (torch.float32, torch.float16):
    for n in (1, 4097, 98432):
        a, b = torch.randn(n, generator=g).to(dt), torch.randn(n, generator=g).to(dt)
        exact = swiglu_ref(a.double(), b.double())
        e = errors.setdefault(dt, [0.0, 0.0])
        e[0] = max(e[0], worst(swiglu_forward(a, b), exact))
        e[1] = max(e[1], worst(swiglu_ref(a, b), exact))
(k32, p32), (k16, p16) = errors[torch.float32], errors[torch.float16]
print("   SwiGLU, largest error against float64 on the same inputs, relative to the largest value:")
print(f"     fp32: kernel {k32:.1e}, eager PyTorch {p32:.1e}; kernel within 1e-6: {k32 < 1e-6}")
print(f"     fp16: kernel {k16:.1e}, eager PyTorch {p16:.1e}; kernel within 2^-11 + 1e-6: {k16 < 2**-11 + 1e-6}")
xb, yb = torch.randn(64, generator=g).bfloat16(), torch.randn(64, generator=g).bfloat16()
print(f"   bf16 add, wrong in Triton 3.9.0's interpreter: {(add(xb, yb) != xb + yb).sum().item()} of 64 sums differ from x + y")

print("2. A missing mask, against buffers padded to whole blocks (n = 4,097, BLOCK 1,024)")
x, y = torch.randn(4097, generator=g), torch.randn(4097, generator=g)
for kernel in (add_kernel, add_kernel_nomask):
    xv, _ = padded(x, 1024, float("nan"))              # poison: anything read past the end is NaN
    yv, _ = padded(y, 1024, float("nan"))
    out, buf = padded(torch.zeros(4097), 1024, -7.0)   # a canary value past the end of the output
    kernel[(triton.cdiv(4097, 1024),)](xv, yv, out, 4097, BLOCK=1024)
    tail = buf[4097:]
    print(f"   {kernel.fn.__name__:17s}  first n sums equal x + y: {torch.equal(out, x + y)}; of {tail.numel():,} "
          f"canaries past the end, {(tail != -7.0).sum().item():,} overwritten, {tail.isnan().sum().item():,} with NaN")
```
```output
1. The kernels in Triton's interpreter against PyTorch, BLOCK 1,024
   n =      1:  1 program,  1,023 lanes masked; add equal to x + y in fp32 and fp16: True
   n =  4,097:  5 programs, 1,023 lanes masked; add equal to x + y in fp32 and fp16: True
   n = 98,432: 97 programs,   896 lanes masked; add equal to x + y in fp32 and fp16: True
   grid read from meta, BLOCK 256: 385 programs; the same sums: True
   SwiGLU fp32 equal to PyTorch's bit for bit: False; 33% of outputs differ, by up to 4 units in the last place
   SwiGLU, largest error against float64 on the same inputs, relative to the largest value:
     fp32: kernel 8.7e-08, eager PyTorch 8.7e-08; kernel within 1e-6: True
     fp16: kernel 2.7e-04, eager PyTorch 7.7e-04; kernel within 2^-11 + 1e-6: True
   bf16 add, wrong in Triton 3.9.0's interpreter: 64 of 64 sums differ from x + y
2. A missing mask, against buffers padded to whole blocks (n = 4,097, BLOCK 1,024)
   add_kernel         first n sums equal x + y: True; of 1,023 canaries past the end, 0 overwritten, 0 with NaN
   add_kernel_nomask  first n sums equal x + y: True; of 1,023 canaries past the end, 1,023 overwritten, 1,023 with NaN
```
```python
GPUS = {   # H100 SXM: HBM3 bandwidth (bytes/s) and dense bf16 tensor-core FLOP/s, as in Pretraining in Practice
    "H100": {"bandwidth": 3.35e12, "flops": 989e12},
}


def roofline(nbytes, flops=0, gpu="H100"):
    """The least time a kernel can take: its bytes at full memory bandwidth or its FLOPs at the full tensor-core
    rate, whichever is longer. Elementwise FLOPs run on the ordinary cores, but such kernels are memory-bound."""
    g = GPUS[gpu]
    memory, compute = nbytes / g["bandwidth"], flops / g["flops"]
    return {"seconds": max(memory, compute), "memory_s": memory, "compute_s": compute,
            "bound": "memory" if memory >= compute else "compute", "intensity": flops / nbytes}


print("3. The kernels eager PyTorch runs for SwiGLU's activation, and the bytes they move (n = 1,000, fp32)")
a, b = torch.randn(1000), torch.randn(1000)
for label, fn in (("a * torch.sigmoid(a) * b", swiglu_ref), ("F.silu(a) * b", lambda a, b: F.silu(a) * b)):
    with Traffic() as t:
        fn(a, b)
    print(f"   {label:25s} {len(t.ops)} kernels ({', '.join(t.ops)}): {t.bytes:,} bytes, "
          f"{t.bytes // (1000 * 4)} elements per output")
print(f"   {'the fused kernel':25s} 1 kernel: {swiglu_bytes(1000, 4):,} bytes, 3 elements per output")

h100 = GPUS["H100"]
print(f"4. On an H100's roofline: 3.35 TB/s, and a ridge at {h100['flops'] / h100['bandwidth']:.0f} FLOP per byte")
r = roofline(add_bytes(98432, 4), 98432)
print(f"   add of 98,432 fp32: {add_bytes(98432, 4):,} bytes, {r['seconds'] * 1e6:.2f} us, "
      f"{r['intensity']:.3f} FLOP per byte, {r['bound']}-bound")
n = 4096 * 14336                         # SwiGLU's activation for 4,096 tokens of Llama 3 8B, in bf16
print("   SwiGLU's activation, 4,096 tokens x 14,336, bf16:")
for label, nbytes in (("fused kernel", swiglu_bytes(n, 2)), ("F.silu(a) * b", 5 * n * 2),
                      ("three eager kernels", swiglu_bytes(n, 2, fused=False))):
    print(f"     {label:20s} {nbytes / 2**20:4.0f} MiB, {roofline(nbytes)['seconds'] * 1e6:5.1f} us")
print(f"   fused against three kernels: {swiglu_bytes(n, 2) / swiglu_bytes(n, 2, fused=False):.3f} of the bytes; "
      f"{2 * n:,} special-function operations (exponential and reciprocal) at 3.9 TFLOP/s: {2 * n / 3.9e12 * 1e6:.1f} us")
```
```output
3. The kernels eager PyTorch runs for SwiGLU's activation, and the bytes they move (n = 1,000, fp32)
   a * torch.sigmoid(a) * b  3 kernels (sigmoid, mul, mul): 32,000 bytes, 8 elements per output
   F.silu(a) * b             2 kernels (silu, mul): 20,000 bytes, 5 elements per output
   the fused kernel          1 kernel: 12,000 bytes, 3 elements per output
4. On an H100's roofline: 3.35 TB/s, and a ridge at 295 FLOP per byte
   add of 98,432 fp32: 1,181,184 bytes, 0.35 us, 0.083 FLOP per byte, memory-bound
   SwiGLU's activation, 4,096 tokens x 14,336, bf16:
     fused kernel          336 MiB, 105.2 us
     F.silu(a) * b         560 MiB, 175.3 us
     three eager kernels   896 MiB, 280.5 us
   fused against three kernels: 0.375 of the bytes; 117,440,512 special-function operations (exponential and reciprocal) at 3.9 TFLOP/s: 30.1 us
```
```python
TARGETS = {   # name: (backend, architecture, threads per warp)
    "sm_80": ("cuda", 80, 32),        # A100
    "sm_90": ("cuda", 90, 32),        # H100
    "sm_100": ("cuda", 100, 32),      # B200
    "gfx942": ("hip", "gfx942", 64),  # MI300X
}

_COMPILE = r"""
import base64, importlib.util, json, sys
import triton, triton.language as tl
from triton.compiler import ASTSource
from triton.backends.compiler import GPUTarget
job = json.load(sys.stdin)
spec = importlib.util.spec_from_file_location("kernel_source", job["path"])
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
constexprs = {k: tl.dtype(v["dtype"]) if isinstance(v, dict) else v for k, v in job["constexprs"].items()}
attrs = {(i,): [["tt.divisibility", 16]] for i in job["divisible"]}
src = ASTSource(fn=getattr(module, job["name"]), signature=job["signature"], constexprs=constexprs, attrs=attrs)
kernel = triton.compile(src, target=GPUTarget(*job["target"]), options=job["options"])
asm = {k: v if isinstance(v, str) else base64.b64encode(v).decode() for k, v in kernel.asm.items()}
meta = {k: v for k, v in kernel.metadata._asdict().items() if isinstance(v, (bool, int, float, str))}
json.dump({"asm": asm, "metadata": meta}, sys.stdout)
"""


def compile_for(kernel, target, signature, constexprs=None, num_warps=4, num_stages=3, aligned=(), helpers=()):
    """Compile a @triton.jit kernel for a GPU this machine does not have. target is a key of TARGETS; signature
    maps each runtime argument to its type ("*fp16" for a pointer to fp16, "i32", "fp32"); constexprs gives the
    tl.constexpr arguments and any other argument to fix at compile time; helpers are the @triton.jit functions
    the kernel calls. Triton's launcher fixes an integer argument equal to 1 (a unit stride, say) at compile time
    and marks one that is a multiple of 16, which lets it vectorise: pass the first in constexprs and name the
    second in `aligned` to get the code a GPU would run. Pointers are taken to be 16-byte aligned, as PyTorch's
    tensors are. Returns .asm (each stage's text; the binary as bytes) and .metadata (shared memory, warps, ...).

    The compiler runs in a fresh Python process without TRITON_INTERPRET: Triton builds its own library functions
    (tl.sum, tl.max, tl.zeros) for the interpreter or for the compiler when it is imported, not both. That process
    compiles from scratch, ignoring Triton's on-disk cache (which would hide a failure), and leaves source line
    numbers out of the PTX, so the text does not depend on where the file is."""
    constexprs = dict(constexprs or {})
    params = inspect.signature(kernel.fn).parameters
    sig = {name: "constexpr" if p.annotation is tl.constexpr or name in constexprs else signature[name]
           for name, p in params.items()}
    divisible = [i for i, name in enumerate(params) if sig[name].startswith("*") or name in aligned]
    source = "\n\n\n".join(textwrap.dedent(inspect.getsource(k.fn)) for k in (*helpers, kernel))
    with tempfile.TemporaryDirectory() as work:
        path = os.path.join(work, "kernel_source.py")
        with open(path, "w") as f:
            f.write("import triton\nimport triton.language as tl\n\n\n" + source)
        job = {"path": path, "name": kernel.fn.__name__, "signature": sig, "divisible": divisible,
               "constexprs": {k: {"dtype": v.name} if isinstance(v, tl.dtype) else v for k, v in constexprs.items()},
               "target": TARGETS[target], "options": {"num_warps": num_warps, "num_stages": num_stages}}
        env = {k: v for k, v in os.environ.items() if k != "TRITON_INTERPRET"}
        env.update(TRITON_ALWAYS_COMPILE="1", TRITON_DISABLE_LINE_INFO="1")
        flags = ["-s"] if sys.flags.no_user_site else []
        run = subprocess.run([sys.executable, *flags, "-c", _COMPILE], input=json.dumps(job), env=env, cwd=work,
                             capture_output=True, text=True)
    if run.returncode != 0:
        raise RuntimeError(f"compiling {kernel.fn.__name__} for {target} failed:\n{run.stderr[-3000:]}")
    out = json.loads(run.stdout)
    asm = {k: base64.b64decode(v) if k in ("cubin", "hsaco") else v for k, v in out["asm"].items()}
    return SimpleNamespace(target=target, asm=asm, metadata=SimpleNamespace(**out["metadata"]))


def count_instructions(code, mnemonic):
    """Instructions in PTX or AMDGCN text whose opcode starts with `mnemonic` ("ld.global.v4" counts
    ld.global.v4.b32; "mma.sync" counts every mma.sync.aligned... form). A predicate (@%p1) is skipped."""
    n = 0
    for line in code.splitlines():
        words = line.split()
        if words and words[0].startswith("@"):
            words = words[1:]
        n += bool(words) and words[0].rstrip(";").startswith(mnemonic)
    return n


def compiled_facts(compiled, count=("ld.global.v4", "mma.sync", "wgmma.mma_async", "cp.async", "ldmatrix")):
    """Facts about compiled code that do not need a GPU to read: the stages, instruction counts, the shared
    memory Triton allocates per program (metadata.shared), and registers and spilled bytes per thread,
    from cuobjdump -res-usage on the cubin (NVIDIA) or the assembler's notes in the AMDGCN text (AMD)."""
    m = compiled.metadata
    facts = {"target": compiled.target, "stages": list(compiled.asm), "num_warps": m.num_warps,
             "num_stages": m.num_stages, "shared": m.shared}
    code = compiled.asm.get("ptx") or compiled.asm["amdgcn"]
    facts["count"] = {mnemonic: count_instructions(code, mnemonic) for mnemonic in count}
    if "cubin" in compiled.asm:
        tool = os.path.join(os.path.dirname(triton.__file__), "backends", "nvidia", "bin", "cuobjdump")
        with tempfile.NamedTemporaryFile(suffix=".cubin") as f:
            f.write(compiled.asm["cubin"])
            f.flush()
            usage = subprocess.run([tool, "-res-usage", f.name], capture_output=True, text=True, check=True).stdout
        facts["registers"] = int(re.search(r"REG:(\d+)", usage).group(1))
        facts["spill_bytes"] = int(re.search(r"STACK:(\d+)", usage).group(1))   # spilled registers live on the stack
    else:
        facts["registers"] = int(re.search(r"; NumVgprs: (\d+)", code).group(1))
        facts["spill_bytes"] = int(re.search(r"; ScratchSize: (\d+)", code).group(1))
        facts["occupancy"] = int(re.search(r"; Occupancy: (\d+)", code).group(1))   # waves per SIMD
    return facts


print("5. The add compiled for GPUs this machine does not have: fp32, BLOCK 1,024, 4 warps; counts per thread")
add_sig = {"x_ptr": "*fp32", "y_ptr": "*fp32", "out_ptr": "*fp32", "n": "i32"}
NVIDIA = ("ld.global.v4", "ld.global.b32", "st.global.v4", "st.global.b32", "setp")
for label, kernel, target, aligned in (("sm_90, n marked", add_kernel, "sm_90", ("n",)),
                                       ("sm_90, n not marked", add_kernel, "sm_90", ()),
                                       ("sm_90, no mask", add_kernel_nomask, "sm_90", ()),
                                       ("sm_80, n marked", add_kernel, "sm_80", ("n",))):
    f = compiled_facts(compile_for(kernel, target, add_sig, {"BLOCK": 1024}, aligned=aligned), count=NVIDIA)
    if target == "sm_90" and aligned:
        print(f"   stages: {', '.join(f['stages'])}")
    c = f["count"]
    print(f"   {label:20s} loads {c['ld.global.v4']} v4 + {c['ld.global.b32']:2d} b32, stores "
          f"{c['st.global.v4']} v4 + {c['st.global.b32']} b32, {c['setp']} compares; {f['registers']} registers, "
          f"{f['spill_bytes']} spilled, {f['shared']} bytes shared")
for label, aligned in (("gfx942, n marked", ("n",)), ("gfx942, n not marked", ())):
    f = compiled_facts(compile_for(add_kernel, "gfx942", add_sig, {"BLOCK": 1024}, aligned=aligned),
                       count=("global_load_dwordx4", "global_load_dword"))
    c = f["count"]
    print(f"   {label:20s} loads {c['global_load_dwordx4']} dwordx4 + "
          f"{c['global_load_dword'] - c['global_load_dwordx4']} dword; {f['registers']} vector registers")
swiglu_sig = {"a_ptr": "*fp32", "b_ptr": "*fp32", "out_ptr": "*fp32", "n": "i32"}
f = compiled_facts(compile_for(swiglu_fwd_kernel, "sm_90", swiglu_sig, {"BLOCK": 1024, "ACC": tl.float32},
                               aligned=("n",)), count=("ld.global.v4", "ex2.approx.f32", "div.full.f32"))
c = f["count"]
print(f"   SwiGLU fp32, sm_90  loads {c['ld.global.v4']} v4, {c['ex2.approx.f32']} ex2.approx.f32, "
      f"{c['div.full.f32']} div.full.f32; {f['registers']} registers")
```
```output
5. The add compiled for GPUs this machine does not have: fp32, BLOCK 1,024, 4 warps; counts per thread
   stages: source, ttir, ttgir, llir, ptx, cubin
   sm_90, n marked      loads 4 v4 +  0 b32, stores 2 v4 + 0 b32, 2 compares; 26 registers, 0 spilled, 0 bytes shared
   sm_90, n not marked  loads 0 v4 + 16 b32, stores 0 v4 + 8 b32, 8 compares; 26 registers, 0 spilled, 0 bytes shared
   sm_90, no mask       loads 4 v4 +  0 b32, stores 2 v4 + 0 b32, 0 compares; 26 registers, 0 spilled, 0 bytes shared
   sm_80, n marked      loads 4 v4 +  0 b32, stores 2 v4 + 0 b32, 2 compares; 26 registers, 0 spilled, 0 bytes shared
   gfx942, n marked     loads 2 dwordx4 + 0 dword; 10 vector registers
   gfx942, n not marked loads 0 dwordx4 + 8 dword; 12 vector registers
   SwiGLU fp32, sm_90  loads 4 v4, 8 ex2.approx.f32, 8 div.full.f32; 32 registers
```
:::

在应当精确一致的地方，kernel 与 PyTorch 精确一致：加法在 fp32 和 fp16 下逐位一致，在长度为一、长度使最后一个程序只剩一个通道以及教程的长度下都是如此，网格以元组给出或从 `meta` 读取都一样。SwiGLU 在为它推导出的界之内一致，而且在 fp16 下比 eager 模式的 PyTorch 更接近精确结果，因为它只舍入一次。投毒的缓冲区表明，带掩码的 kernel 没有碰末尾之后的任何东西，不带掩码的 kernel 通过了普通的比较，却覆盖了每一个金丝雀值。字节计数来自 PyTorch 实际分派的运算；编译出的事实则表明，只有当启动器能保证 16 的倍数时，向量加载才会出现。

下面的基准测试工具测量本页检验的运行测不了的东西：两个 kernel 和 eager 模式的 PyTorch 在 GPU 上达到的带宽，与 H100 的 3.35 TB/s 对比。它需要动手计算前两个代码块中的定义（kernel、启动器、字节计数和 `roofline`，但不包括它们的检查，那些检查使用 CPU 张量）、一块 GPU，并要在运行之前设置 `TRITON_INTERPRET=0`。本页没有运行它；模块 9 讲解 `triton.testing.do_bench`，以及为 kernel 计时时可能出什么错。

```python norun
# Run with TRITON_INTERPRET=0 on a machine with a GPU, after the definitions of the compute block's first two blocks.
import torch
import triton

torch.manual_seed(0)
n = 4096 * 14336                         # SwiGLU's activation for 4,096 tokens of Llama 3 8B
x, y = torch.randn(n, device="cuda"), torch.randn(n, device="cuda")
a, b = torch.randn(n, device="cuda", dtype=torch.bfloat16), torch.randn(n, device="cuda", dtype=torch.bfloat16)
for label, fn, nbytes in (("add, Triton, fp32", lambda: add(x, y), add_bytes(n, 4)),
                          ("add, PyTorch, fp32", lambda: x + y, add_bytes(n, 4)),
                          ("SwiGLU, Triton, bf16", lambda: swiglu_forward(a, b), swiglu_bytes(n, 2)),
                          ("SwiGLU, F.silu(a) * b", lambda: torch.nn.functional.silu(a) * b, 5 * n * 2),
                          ("SwiGLU, three kernels", lambda: swiglu_ref(a, b), swiglu_bytes(n, 2, fused=False))):
    ms = triton.testing.do_bench(fn, return_mode="median")   # milliseconds per call, after warm-up
    print(f"{label:22s} {ms * 1e3:7.1f} us, {nbytes / (ms * 1e-3) / 1e12:.2f} TB/s, "
          f"roofline {roofline(nbytes)['seconds'] * 1e6:6.1f} us")
```

## 本站相关内容 {#elsewhere}

[AI 系统，模块 4](../ai-systems/module_04_ZH.html#execution) 跟随一个 kernel 走过 GPU 的多处理器、线程束和各级内存，解释[合并访存](../ai-systems/module_04_ZH.html#coalescing)，并计算[占用率](../ai-systems/module_04_ZH.html#occupancy)；[它的模块 5](../ai-systems/module_05_ZH.html#fusion) 统计融合节省了什么，并[对矩阵乘积分块](../ai-systems/module_05_ZH.html#tiling)；[它的模块 6](../ai-systems/module_06_ZH.html#timers) 诚实地为 GPU 代码计时。[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels) 在训练步中打开 `torch.compile` 和融合 kernel。[基础模型与预训练，模块 17](../llm/module_17_ZH.html#mlp-attention) 介绍 SwiGLU 和 Llama 3 的各个宽度。[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html#formats) 讲解容差背后的数值格式，[它的模块 20](../ai-maths/module_20_ZH.html#roofline) 讲解屋顶线模型。在本系列中，模块 2 编写归约，那里被屏蔽的通道需要 `other=`；模块 3 详细阅读编译器的各个阶段和布局；模块 4 编写矩阵乘积，它的输出可以免费附带一个逐元素步骤；模块 9 在 GPU 上测量 kernel；模块 11 回到解释器的 bf16 缺陷。

## 练习 {#exercises}

:::: exercise 覆盖一百万个元素 {#ex-1-1} ★
一个含 $n=1{,}000{,}000$ 个元素的 fp32 向量以 BLOCK 1,024 经过 `add`。(a) 运行多少个程序？多少个通道被屏蔽？最后一个程序有多少个活跃通道？(b) 启动器选用的版本用 16 字节的向量加载，还是用单个的 32 位加载？(c) 这次启动搬运多少字节？它在 H100 上的屋顶线时间是多少？(d) 对 $n=1{,}000{,}001$ 再回答 (a) 和 (b)。
::: solution
(a) $\lceil1{,}000{,}000/1{,}024\rceil=977$ 个程序、$977\times1{,}024=1{,}000{,}448$ 个通道，所以 448 个被屏蔽，全都在最后一个程序中，它有 $1{,}000{,}000-976\times1{,}024=576$ 个活跃通道。

(b) $1{,}000{,}000=16\times62{,}500$，所以启动器标记 $n$，编译出的代码用 `ld.global.v4` 加载，每个线程 4 次。

(c) $12\times1{,}000{,}000=12{,}000{,}000$ 字节，在 3.35 TB/s 下需 3.58 µs。

(d) 仍是 977 个程序，现在有 447 个被屏蔽的通道，最后一个程序有 577 个活跃通道。$1{,}000{,}001$ 是奇数，所以不是 16 的倍数：启动器编译的是每个线程 16 次单个加载的版本。多一个元素，运行的代码就变了。
```check
same(ceiling(Rational(10**6, 1024)), 977)
same(977*1024, 1000448)
same(977*1024 - 10**6, 448)
same(10**6 - 976*1024, 576)
same(16*62500, 10**6)
same(12*10**6, 12000000)
rounds(12*10**6/(Rational(335, 100)*10**12)*10**6, "3.58")
same(ceiling(Rational(10**6 + 1, 1024)), 977)
same(977*1024 - (10**6 + 1), 447)
same(10**6 + 1 - 976*1024, 577)
holds((10**6 + 1) % 16 != 0)
```
:::
::::

:::: exercise 放过缺失掩码的测试 {#ex-1-2} ★★
一位同事为了省掉比较，从 `add_kernel` 中删去了掩码。同事的测试，即在解释器中对 $n=98{,}432$ 个 fp32 元素检查 `torch.equal(add(x, y), x + y)`，通过了。(a) 这次启动在每个输入的末尾之后读取多少个元素？在 `out` 的末尾之后写入多少字节？(b) 测试为什么通过？在 GPU 上，这些字节会落在哪里？(c) 对哪些长度，不带掩码的 kernel 永远不会碰到末尾之后的内存？为什么只允许这些长度是个糟糕的修补？(d) 什么样的测试会失败？在这个长度下，掩码付出了什么代价？
::: solution
(a) 97 个程序覆盖 99,328 个偏移，所以这次启动在 $x$ 和 $y$ 的末尾之后各读取 $99{,}328-98{,}432=896$ 个元素，各 3,584 字节，并在 `out` 的末尾之后写入 3,584 字节。

(b) 前 $n$ 个和只取决于前 $n$ 个输入，所以它们是对的；解释器不检查边界，测试也从不看 `out` 末尾之后的内容。在 GPU 上，`out` 占 $98{,}432\times4=393{,}728$ 字节，恰好是 512 的 769 倍，所以分配器不加填充：全部 3,584 字节都落在分配器的 2 MiB 块中紧随其后的东西上：空闲空间，或另一个张量。

(c) BLOCK 的倍数，例如 $96\times1{,}024=98{,}304$。但那样的话，只有每个调用者都记得这条规则，kernel 才正确；改变 BLOCK 的调用者（自动调优就会这样做）会悄无声息地打破它。如果确实需要这条规则，启动器必须用断言来强制执行。

(d) 动手计算中的测试：输入后面跟着 NaN，输出后面跟着金丝雀值，并检查没有哪个金丝雀值被改变；不带掩码的 kernel 覆盖了其中 896 个。掩码几乎是免费的：在这个长度下，启动器标记 $n$，无论有没有掩码，编译出的代码都用同样的向量指令加载，掩码只给每个处理 8 个元素的线程增加 2 次比较。
```check
same(97*1024, 99328)
same(99328 - 98432, 896)
same(896*4, 3584)
same(98432*4, 393728)
same(Rational(393728, 512), 769)
same(96*1024, 98304)
same(98432 % 16, 0)
same(Rational(1024, 128), 8)
```
:::
::::

:::: exercise 融合的 SwiGLU 值得写吗？ {#ex-1-3} ★★★
Liger Kernel 的作者在一块 A100 80 GB 上测得，他们的融合 SwiGLU 速度与 Hugging Face 的实现持平，而在序列长度 16,384 时峰值内存约为后者的 1/1.6，因为反向传播重新计算 SiLU，而不是保存它（Hsu 等，2024）。他们的基准测试脚本为整个 MLP 计时，矩阵乘积也包括在内。用屋顶线模型检验这一点：H100 上，bf16，4,096 个词元，Llama 3 8B 的 MLP（宽 4,096，隐藏宽度 14,336）。(a) MLP 的三个矩阵乘积的浮点运算次数（FLOPs）和屋顶线时间各是多少？它们受限于计算吗？(b) 激活写成 `F.silu(a) * b` 和写成融合 kernel 时，屋顶线时间各是多少？融合节省了 MLP 屋顶线时间的多大比例？(c) 假设改为由一个矩阵乘积同时计算 $a$ 和 $b$（把 $W_1$ 和 $W_3$ 堆叠起来），并在写出结果之前对它们施加 $\mathrm{silu}(a)\cdot b$。这能节省什么？
::: solution
(a) 每个乘积需要 $2\times4{,}096\times4{,}096\times14{,}336$ 次浮点运算，三个合计 $1{,}443{,}109{,}011{,}456\approx1.44\times10^{12}$ 次，在 989 TFLOP/s 下需 1.459 ms。它们至少要搬运的字节：读取 $x$ 以及堆叠的 $W_1$ 和 $W_3$，写出 $a$ 和 $b$；再读取激活的输出和 $W_2$，写出结果；共 771,751,936 字节，在 3.35 TB/s 下需 0.230 ms。所以它们受限于计算，相差约 6 倍。

(b) `F.silu(a) * b` 搬运 $5n$ 个元素，需 175.3 µs；融合 kernel 搬运 $3n$ 个，需 105.2 µs。用 `F.silu` 时，MLP 至少需要 1,634.4 µs，融合节省其中的 70.1 µs，即 4.3%。这么小的收益很容易淹没在达不到屋顶线的 kernel 和基准测试的噪声中，这与 Liger 测得的速度持平相符。Liger 的收益在内存。

(c) 激活 kernel 消失了。乘积写出 $n$ 个元素而不是 $2n$ 个，也没有谁再读回 $a$ 和 $b$；它为每个元素增加的几次浮点运算，与乘积的 1.44 万亿次相比微不足道。因为乘积受限于计算，少写字节不改变它的屋顶线时间，而激活的整整 175.3 µs 都省掉了：占 MLP 屋顶线时间的 10.7%，是单独的融合 kernel 所节省的 2.5 倍。训练时，反向传播还需要 $a$ 和 $b$，所以这样的乘积仍要写出它们（或者由反向传播重新计算它们）；激活的 kernel 和它的 175.3 µs 照样省掉。逐元素步骤的最佳位置，往往是在产生其输入的那个 kernel 内部，自己写的矩阵乘积就能做到这一点（模块 4）。
```check
nn_ = 4096*14336
f_ = 3*2*4096*4096*14336
same(f_, 1443109011456)
rounds(Float(f_)/10**12, "1.44")
tmm_ = f_/(989*Rational(10**12))
rounds(tmm_*1000, "1.459")
bmm_ = 4096*4096*2 + 2*4096*14336*2 + 2*nn_*2 + nn_*2 + 14336*4096*2 + 4096*4096*2
same(bmm_, 771751936)
bw_ = Rational(335, 100)*10**12
rounds(bmm_/bw_*1000, "0.230")
rounds(tmm_/(bmm_/bw_), "6")
rounds(5*nn_*2/bw_*10**6, "175.3")
rounds(3*nn_*2/bw_*10**6, "105.2")
tot_ = tmm_ + 5*nn_*2/bw_
rounds(tot_*10**6, "1634.4")
rounds(2*nn_*2/bw_*10**6, "70.1")
rounds(2*nn_*2/bw_/tot_*100, "4.3")
rounds(5*nn_*2/bw_/tot_*100, "10.7")
rounds(Rational(5, 2), "2.5")
rounds((5*nn_*2/bw_)/(2*nn_*2/bw_), "2.5")
```
:::
::::

## 自测 {#quiz}

```quiz
? `add_kernel` 以 BLOCK 1,024 在 $n=4{,}097$ 个元素上运行。掩码关掉哪些通道？
- [ ] 每个程序的最后 1,023 个通道
- [x] 第五个也是最后一个程序中的 1,023 个通道，它们的偏移为 4,097 或更大
- [ ] 没有：网格向下取整为四个程序
> $\lceil4{,}097/1{,}024\rceil=5$ 个程序；只有最后一个越过末尾。

? 一个 kernel 在 Triton 的解释器中通过了所有测试。它还可能有哪种缺陷？
- [ ] fp32 输入的和算错
- [x] 缺失的掩码，导致读写越过张量末尾
- [ ] 网格中的程序太少
> 解释器不检查边界。要用末尾之后放有毒值的内存来测试掩码；网格太小会让一些输出没有写出，普通的比较就能抓到。

? 为 H100 编译时，`add_kernel` 在 $n=98{,}432$ 时用 16 字节的 `ld.global.v4` 指令加载，在 $n=4{,}097$ 时却用单个的 32 位加载。为什么？
- [ ] 4,097 个元素填不满整数个线程束
- [x] 启动器会标记 16 的倍数的长度，这让编译器能证明一个向量的四个通道共享同一个掩码值
- [ ] fp32 向量加载需要偶数个程序
> Triton 为每种参数模式编译一个 kernel 版本；没有这个标记，每个元素都有自己的比较和自己的加载。
```
