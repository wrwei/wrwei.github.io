---
title: 第一个 kernel
part: 1
minutes: 90
needs: Python 和 PyTorch；[AI 系统，模块 4](../ai-systems/module_04_ZH.html) 和 [5](../ai-systems/module_05_ZH.html) 会有帮助
lead: 编写 Triton kernel，在网格上启动多个程序，在 CPU 上对照 PyTorch 验证结果，再通过离线编译和字节计数预估 GPU 上的性能瓶颈。
goals:
  - 把 kernel 写成由程序组成的网格，每个程序根据偏移和掩码加载一块数据，块大小是 `tl.constexpr`；用 `triton.cdiv` 或启动参数的函数给出网格来启动它
  - 在 Triton 的解释器中对照 PyTorch 测试 kernel：算术允许时要求精确一致，不允许时使用由数值格式推导出的容差；并抓出解释器看不到的缺失掩码
  - 统计逐元素 kernel 搬运的字节数，并换算成屋顶线时间；对 Llama 3 8B 的 4,096 个词元，SwiGLU 的激活融合后搬运 336 MiB，作为三个 eager kernel 则搬运 896 MiB，按 H100 SXM 的峰值显存带宽估算，分别约需 105 µs 和 280 µs
---

GPU **kernel**（核函数）是由许多线程并行执行的函数（[AI 系统，模块 4](../ai-systems/module_04_ZH.html#execution)）。一个 PyTorch 运算可能启动多个 kernel。反过来，`torch.compile` 也能把多个运算融合为一个 kernel。本系列用 Triton 手写 kernel。我们描述一个*程序*（program）如何处理一*块*（block）张量元素，编译器再把这些工作分配给线程。本课从向量加法和 SwiGLU 层的激活函数 $\mathrm{silu}(a)\cdot b$ 开始。对于后者，一次遍历就能替代 eager 模式下的三个运算。我们在 CPU 上测试这两个 kernel，阅读为 H100 编译的代码，并通过统计字节数判断何时融合可能带来收益。实际速度还需在 GPU 上测量。

## 程序、块和掩码 {#grid}

自己写 kernel 应当放在最后，先试 `torch.compile`。它的代码生成器 TorchInductor 可以把一串逐元素运算，以及归约连同其前后的逐元素工作，融合成单个 kernel，在 GPU 上用 Triton 编写它们：`"triton"` 是 PyTorch 2.16 默认的 [`cuda_backend`](https://github.com/pytorch/pytorch/blob/v2.16.0/torch/_inductor/config.py)。[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels) 展示了它在一个训练步中融合了什么。在原实验的 CPU 上，`torch.compile` 把 `a * torch.sigmoid(a) * b` 这三个 eager kernel 变成一个生成的 kernel `cpp_fused_mul_sigmoid_0`，本课的融合 kernel 做的也不过如此。下面三种情况值得考虑手写 kernel。编译出的代码搬运的字节可能仍远多于计算所需，这一点性能剖析（profile）会显示出来（[AI 系统，模块 6](../ai-systems/module_06_ZH.html#mfu)）。更快的实现可能需要另一种算法，通用的融合优化未必能从 eager 代码中推导出来，例如 FlashAttention 在键的各个块上做的在线 softmax（本系列模块 7 和 8）：Inductor 能识别某些注意力计算模式，把它们交给 PyTorch 的融合注意力 kernel，而那些 kernel 是人手写的。或者，这个运算是新的，还没有哪个库提供它。每个 kernel 都是要测试、要移植到下一代 GPU、要维护的代码，所以写之前先测量，写之后再测量一次。

**程序**是 kernel 的一个执行实例。一次启动（launch）会创建一个由程序组成的**网格**（grid），有一到三个轴。`tl.program_id(axis)` 给出本程序沿指定轴的索引。本课的 NVIDIA 示例中，每个程序以一个线程块的形式在一个流式多处理器（SM）上运行，包含 `num_warps` 个线程束（warp），默认为 4 个。Triton 中的**块**是编译时就确定形状的张量。这里用到的普通块每个维度的长度必须是 2 的幂，元素总数至多 $2^{20}=1{,}048{,}576$ 个（见 [Triton 3.9.0 的 `validate_block_shape`](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/_utils.py)）。在 CUDA C++ 中通常描述单个线程的工作。在 Triton 中我们描述整块数据的处理方式，由编译器决定如何分配和存放各个值。下面的示例参照了 [Triton 的 `01-vector-add.py`](https://triton-lang.org/main/getting-started/tutorials/01-vector-add.html)。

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

传给 kernel 的张量以指向其第一个元素的**指针**到达，所以 `x_ptr + offs` 是由 1,024 个指针组成的块，`tl.load` 描述整块数据的加载，实际可能需要多条指令。程序 `pid` 负责的**偏移**是 `pid * BLOCK + tl.arange(0, BLOCK)`：程序 0 负责元素 0 到 1,023，程序 1 负责接下来的 1,024 个，依此类推。偏移索引的是张量的内存，所以 `add` 要求张量是连续的。当 $n$ 不是块大小的倍数时，最后一个程序的偏移会越过末尾。**掩码**（mask）`offs < n` 关掉这些**通道**（lane）：被掩码屏蔽的通道既不加载也不存储。被屏蔽的加载返回 `other=` 给出的值；若省略该参数，[返回值未定义](https://triton-lang.org/main/python-api/generated/triton.language.load.html)。这里它会参与加法，但对应的和不会写回。归约则可能把它混入最终结果（模块 2）。`BLOCK` 是一个 **`tl.constexpr`**，即编译 kernel 时就已知的值，`tl.arange` 的长度必须是这样的值。改变 `BLOCK` 会选用另一个编译版本。这里的通道指块中的元素位置，一个硬件线程可以处理多个这样的位置。

启动 kernel 的方法是用网格对它做索引，然后调用它。网格是由程序数组成的元组，这里是 `(triton.cdiv(n, block),)`，其中 `triton.cdiv(a, b)` 即 $\lceil a/b\rceil$；网格也可以是返回这样一个元组的函数。Triton 调用这个函数时，把启动的参数放在一个字典里传给它，这个字典按惯例命名为 `meta`，这样网格就能跟随在别处选定的块大小，自动调优（autotuning）时必须如此（模块 4）：

```python norun
grid = lambda meta: (triton.cdiv(n, meta["BLOCK"]),)
add_kernel[grid](x, y, out, n, BLOCK=256)   # 385 programs for n = 98,432
```

用关键字传递 `tl.constexpr` 参数便于阅读。这里要求输入是同一设备上形状和浮点类型相同、非空且连续的张量，块大小为合法的 2 的幂。教学示例假设计算偏移时不会超出 32 位有符号整数范围。处理更大的缓冲区时，应先扩宽索引类型再做乘法，并显式检查尺寸。Python 的断言可以被禁用。GPU 启动通常是异步的，计时方法见 [AI 系统，模块 6](../ai-systems/module_06_ZH.html#timers)。

::: widget name=grid
在 A 部分，保留默认的 7 × 40 张量和一维划分，BLOCK 为 64：网格为 (5,)，共 320 个通道，其中 40 个（12.5%）被关掉，全都在最后一个程序中，那个程序有 24 个活跃通道。试试 BLOCK 16，再试 512。为什么只有最后一个程序需要掩码？哪个块大小浪费的通道最多？然后切换到二维划分：默认的 32 × 64 块用一个程序覆盖整个张量，关掉了它 2,048 个通道中的 1,768 个；试试 8 × 8 的块。B 部分是矩阵乘积的程序编号与输出分块之间的映射，模块 4 会再回到它。
:::

::: example 覆盖长度不规整的向量
Triton 的教程把含 $n=98{,}432$ 个元素的向量相加。BLOCK 为 1,024 时，网格有 $\lceil98{,}432/1{,}024\rceil=97$ 个程序、$97\times1{,}024=99{,}328$ 个通道，其中 896 个（0.9%）被屏蔽，全都在最后一个程序中，那个程序有 128 个活跃通道。BLOCK 为 4,096 时，有 25 个程序和 3,968 个被屏蔽的通道，占 3.9%。对 $n=4{,}097$，即比四个 1,024 的块多一个元素，第五个程序有 1 个活跃通道和 1,023 个被屏蔽的通道：近五分之一的通道没有有效元素。有 4 个线程束、每个线程束 32 个线程时，BLOCK 为 1,024 的程序中每个线程处理 8 个元素。而 97 个程序最多只能占用 H100 SXM 的 132 个流式多处理器中的 97 个：这么小的向量会让 GPU 部分空闲，无论 kernel 写得多好。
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

本系列在 Linux 上使用 CPU 版 PyTorch 2.16.0 和 Triton 3.9.0 做两类检查。第一类使用 [Triton 的**解释器**](https://triton-lang.org/main/programming-guide/chapter-3/debugging.html)。设置环境变量 `TRITON_INTERPRET=1` 后，启动一个 `@triton.jit` kernel 会在 Python 中运行同一份源代码，而不是在 GPU 上运行：Triton 把每个张量参数的内存复制到主机，按网格顺序一次运行一个程序，由 NumPy 完成每个块的算术，再把内存复制回去。CPU 张量可以直接使用。这个变量必须在导入 `triton` 之前设置，因为 Triton 本身用 Triton 写成的库函数，例如 `tl.sum`、`tl.max` 和 `tl.sigmoid`，会在导入时为其中一种模式准备好；之后再切换模式，可能让这些辅助函数仍处于原来的模式。所以每一课检验的运行，第一个代码块都以这几行开头：

```python norun
import os
os.environ.setdefault("TRITON_INTERPRET", "1")          # before importing triton
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")  # keep 3.9's default; it changes in 3.10
```

第二次调用 `setdefault` 保留了 [Triton 3.9 的默认设置](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/knobs.py)，允许编译时融合乘加运算，并消除有关未来变更的警告。外部已设置的环境变量优先。CPU 检验使用 `TRITON_INTERPRET=1`。测试 GPU 时，另起一个进程，使用 `TRITON_INTERPRET=0`、支持 GPU 的 PyTorch 和目标设备上的张量。在这个进程中只运行相关定义和 GPU 测试代码。页面上带输出的示例会创建 CPU 张量。

解释器不做通用的边界检查，不能指望越界访问一定会报错。顺序执行无法重现并发竞争，也不能验证同步是否正确。`num_warps` 等 GPU 调优参数在此不起调度作用。即使省略 `other=` 时被屏蔽的加载恰好得到零，语言仍规定这个值未定义。舍入也可能有所不同。[Triton 3.9.0 的解释器](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/runtime/interpreter.py) 把 bf16 存为原始的 16 位整数。这里直接做加法，抽取的 64 对数全部算错。在运算前把 bf16 扩宽到 fp32 可以避开这个问题。低精度运算及类型转换还应在 GPU 上复测（模块 11）。

对本例的有限 fp16 和 fp32 样本，我们期望加法结果与 `x + y` 完全相等。[`torch.equal`](https://docs.pytorch.org/docs/stable/generated/torch.equal.html) 检查形状和元素值，无法区分正负零，也不要求数据类型相同。SwiGLU 则不同。kernel 在 fp32 下计算 $a/(1+e^{-a})\cdot b$。PyTorch 计算 $a\,\sigma(a)\,b$，运算顺序和指数函数实现有所不同。在这组 fp32 样本中，33% 的输出存在差异，最多相差 4 个可表示数的间距。评估各自误差时，用最大绝对误差除以相同输入下 float64 参照结果的最大绝对值。这个尺度针对整个张量。若关心接近零的输出，还应逐项检查。参照结果全为零时改用绝对误差。

::: example 多接近才算够接近
fp16 在二进制小数点后保留 10 位（[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html#formats)），所以在 $2^e\le |v|<2^{e+1}$ 的正规数范围内，若无溢出，相邻数值的间距为 $2^{e-10}$，舍入到最近的数会让值 $v$ 移动至多 $2^{e-11}$：
$$
\lvert\mathrm{fl}(v)-v\rvert\le2^{-11}\lvert v\rvert.
$$
对正规数，fp16 舍入一次的相对误差上限为 $2^{-11}\approx4.88\times10^{-4}$。kernel 用 fp32 计算，存储时才转回 fp16，实测的归一化误差为 $2.7\times10^{-4}$。eager 模式下的 PyTorch 分三次转回 fp16。三次舍入带来的相对误差一阶估计为 $3\times2^{-11}\approx1.46\times10^{-3}$，实测为 $7.7\times10^{-4}$。fp32 对应的单次舍入误差上限为 $2^{-24}\approx5.96\times10^{-8}$，两种实现在 fp32 下都测得 $8.7\times10^{-8}$。我们给 fp32 运算和函数近似预留 $10^{-6}$，若存为 fp16 则再加 $2^{-11}$。这些是针对本组输入的测试阈值。极端输入可能导致指数函数溢出或中间值下溢，这些情况和 GPU 实现都需要单独验证。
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

测试缺失掩码的情形时，务必显式分配足够大的缓冲区。动手计算中的 `padded` 把底层存储的长度向上补到整块，再返回一个较短的视图。输入的额外位置填入 NaN，输出的额外位置填入哨兵值 $-7$。取 $n=4{,}097$ 时，带掩码的 kernel 保留了全部 1,023 个哨兵值。去掉掩码后，所需的 4,097 个和仍全部正确，但哨兵值被 NaN 覆盖。哨兵值改变可以揭示多余的写入，保持不变却不能排除多余的读取。若未显式分配填充区，缺失掩码可能破坏无关内存或导致进程崩溃。在 NVIDIA 硬件上还应使用 [Compute Sanitizer](https://docs.nvidia.com/compute-sanitizer/ComputeSanitizer/index.html) 检查实际运行。

第二类检查是**离线编译**。给定 `GPUTarget`，`triton.compile` 可以为支持的 GPU 生成代码，无需实际运行 kernel。对于 NVIDIA，产物包括虚拟指令集 PTX 和由 `ptxas` 汇编出的 cubin。对于 AMD，则包括 AMDGCN 汇编和二进制文件。本系列使用 `sm_80`（A100）、`sm_90`（H100）、`sm_100`（B200）和 `gfx942`（MI300X）。辅助函数 `compile_for` 将可信的 kernel 源码写入临时文件，在未设置 `TRITON_INTERPRET` 的新 Python 进程中请求重新编译。`compiled_facts` 统计静态指令并读取元数据。在 NVIDIA 平台，`cuobjdump` 报告寄存器数和栈大小。标为 `spill_bytes` 的字段表示栈或暂存区大小，不能用作寄存器溢出流量的实测值。结果取决于编译器、目标硬件、选项以及参数特化方式。[Triton 3.9.0 的启动器](https://github.com/triton-lang/triton/blob/v3.9.0/python/src/specialize.cc) 可以标记按 16 字节对齐的指针和可被 16 整除的整数，并把整数 1 特化为常量。这里假设所有指针均已对齐，并用 `aligned=` 指定可被 16 整除的整数。即使视图连续，切片的起始地址仍可能未对齐。

## 字节、屋顶线模型和编译出的代码 {#roofline}

一次 fp32 加法读取两个各占 4 字节的输入，写入一个 4 字节的输出，**算术强度**为 $1/12\approx0.083$ FLOP/字节。[H100 SXM 的规格](https://www.nvidia.com/en-us/data-center/h100/)给出的普通 fp32 算力为 67 TFLOP/s，显存带宽为 3.35 TB/s。即使采用乐观的 fp32 峰值，屋顶线转折点也只有约 20 FLOP/字节。动手计算中的 295 FLOP/字节使用的是矩阵乘法的稠密 bf16 张量核心峰值 989 TFLOP/s。两种比较都把加法放在[屋顶线](../ai-maths/module_20_ZH.html#roofline)的带宽受限一侧。对于给定的存储层级，
$$
t\ \ge\ \frac{\text{搬运的字节数}}{\text{带宽}},
$$
式中的字节数和带宽必须对应同一层级。估算 HBM 时间时，假定全部逻辑读写都经过 HBM，带宽为 3.35 TB/s。缓存命中可能减少 HBM 流量，额外传输、启动开销和利用率不足则可能增加耗时。这些估计用于在给定模型下比较方案，模块 9 再测量实际运行时间。[融合](../ai-systems/module_05_ZH.html#fusion)可以省去中间结果的写回和再次读取。

SwiGLU 的激活 $\mathrm{silu}(a)\cdot b=a\,\sigma(a)\,b$ 位于每个 SwiGLU MLP 的矩阵乘积之间（[基础模型与预训练，模块 17](../llm/module_17_ZH.html#mlp-attention)）。写成 `a * torch.sigmoid(a) * b` 时，按三个 eager kernel 估算。`sigmoid` 读取 $a$、写出 $\sigma(a)$；第一次乘法读取 $a$ 和 $\sigma(a)$、写出它们的乘积；第二次乘法读取这个乘积和 $b$、写出结果：为 $n$ 个输出搬运了 $8n$ 个元素。动手计算通过观察 PyTorch 分派的运算来统计它们。`F.silu(a) * b` 运行两个 kernel，因为 PyTorch 有自己的 SiLU kernel，搬运 $5n$ 个元素。融合 kernel 读取 $a$ 和 $b$、写出输出，共 $3n$ 个，是三 kernel 运算链的八分之三；无需额外存放中间张量。它在加载后把 16 位输入加宽到 fp32（`.to(ACC)`），因为 `tl.exp` 只接受 fp32 和 fp64，并只在存储时转回输出类型。

::: example Llama 3 8B 中 SwiGLU 的激活
Llama 3 8B 的 MLP 宽 14,336，是模型宽度 4,096 的 3.5 倍，所以 4,096 个词元（token）给出 $n=4{,}096\times14{,}336=58{,}720{,}256$ 个激活值，在 bf16 下每个 2 字节。融合 kernel 搬运 $3n\times2=352{,}321{,}536$ 字节，即 336 MiB，按 H100 SXM 模型估算约需 105.2 µs。`F.silu(a) * b` 搬运 560 MiB，需要 175.3 µs；三 kernel 运算链搬运 896 MiB，需要 280.5 µs。对这些词元做前向传播时，在模型的 32 层上，模型预计融合比三个 kernel 节省 5.6 ms，比 `F.silu` 节省 2.2 ms。kernel 还对每个元素执行两次特殊函数运算：指数，以及除法在机器码中变成的倒数（`MUFU.EX2` 和 `MUFU.RCP`，模块 2 会读到它们）。按 H100 上这类特殊函数 3.9 TFLOP/s 的速率（[Shah 等](https://arxiv.org/pdf/2407.08608#page=5)），这 1.174 亿次运算需要 30.1 µs，不到字节所需时间的三分之一：模型预测融合之后的瓶颈仍是显存带宽。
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
same(Rational(67, 1)/Rational(335, 100), 20)
```
:::

GPU 会运行什么？动手计算为 H100 编译加法 kernel，与启动器为 $n=98{,}432$（16 的倍数）构建的版本相同。一个程序有 128 个线程，所以每个线程处理块中 1,024 个元素里的 8 个。编译器给每个线程两段、每段四个相邻的浮点数，每段用一条 16 字节的指令 `ld.global.v4.b32` 加载：每个线程为 $x$ 和 $y$ 共做 4 次这样的加载，再做 2 次同样宽度的存储，使用 26 个寄存器，不用共享内存。若基址适当对齐且线程束全部活跃，一次这样的加载读取 512 个连续字节，形成合并访存（coalesced access）（[AI 系统，模块 4](../ai-systems/module_04_ZH.html#coalescing)）。对 A100（`sm_80`），指令数和寄存器数都相同。掩码让每个线程付出两次比较，每段四个元素一次：因为 $n$ 是 16 的倍数，每段又都从 4 的倍数开始，所以一段要么完全在张量之内，要么完全越过了末尾，一个谓词就能守住一次向量加载。

缺少这一信息，代码就会改变。对 $n=4{,}097$，启动器无法标记 $n$，编译器也就无法证明一段中的四个通道共享同一个掩码值，于是把每个向量拆成单个的 32 位访问，每次访问前都有自己的比较：每个线程 16 次加载和 8 次存储，而不是 4 次和 2 次；8 次比较，而不是 2 次。字节数相同，搬运它们的指令却是原来的四倍，这是否耗费时间取决于 GPU，留给模块 9 去测量。完全不用掩码时，加载又变回向量加载，比较也消失了，但这样的 kernel 只在 BLOCK 整除 $n$ 时才正确。因为启动器为每种模式编译一个版本，同一个 `add` 在 98,432 个元素上运行向量代码，在 4,097 个元素上运行标量代码。在 MI300X 上，波前（wavefront）有 64 个线程，4 个线程束的程序中 256 个线程各负责 4 个元素，每个输入用一条 16 字节的 `global_load_dwordx4` 加载，使用 10 个向量寄存器；没有对齐提示时则是 8 次单个加载。融合的 SwiGLU 编译出同样的向量加载，外加每个线程 8 条 `ex2.approx.f32` 指令和 8 条 `div.full.f32`。对 fp32，Triton 在 NVIDIA GPU 上用那条近似的硬件指数指令，把 $e^x$ 算成 $2^{x\log_2e}$，[PTX 规范](https://docs.nvidia.com/cuda/parallel-thread-execution/index.html#floating-point-instructions-div)给出 `div.full.f32` 的误差上限为 2 个末位单位。这个上限只适用于除法，完整表达式还需在 GPU 上复测。

::: example 启动器告诉了编译器什么
$98{,}432=16\times6{,}152$，所以启动器标记 $n$；$4{,}097=16\times256+1$，所以无法标记。每个线程在一个输入中的 8 个元素共 32 字节，即两个 16 字节的向量，所以两个输入需要 4 次加载，输出需要 2 次存储；一条加载指令在一个线程束的 32 个线程上覆盖 $32\times16=512$ 字节。不做标记时，每个元素各是一次访问：16 次加载和 8 次存储，指令数是原来的四倍。有了标记，比较从每个元素一次降为每四个元素一次。对 98,432 个元素的启动，每个满的程序都搬运 $1{,}024\times12=12{,}288$ 字节，整个启动搬运 1,181,184 字节，按 H100 SXM 的峰值带宽估算为 0.35 µs：工作量太少，远不足以占满一块 GPU，正如第一个例题所发现的。在 MI300X 上，$1{,}024/(4\times64)=4$ 个 4 字节的元素构成每个输入的一次 16 字节加载。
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
第一个代码块是本项目 `kernels.py` 中属于本模块的部分：`add_kernel` 和 `swiglu_fwd_kernel`，连同它们的启动器、PyTorch 参照实现和字节计数，以及 `acc_type`。这里新增的有：`add_kernel_nomask`，即去掉掩码的加法；`padded`，用来构建投毒的缓冲区；`tensor_bytes` 和 `Traffic`，记录 eager 模式的 PyTorch 分派的运算及其读写的字节数；以及误差度量 `worst`。它打印：(1) 两个 kernel 在三种长度、fp32 和 fp16 下与 PyTorch 的对照，一次根据 `meta` 计算网格大小的单独启动，以及解释器的 bf16 缺陷；(2) 被投毒的缓冲区抓到的缺失掩码。第二个代码块加入库中的 `GPUS` 和 `roofline`，打印 (3) SwiGLU 激活三个版本的 kernel 和字节数，以及 (4) H100 上的屋顶线时间。第三个代码块加入 `TARGETS`、`compile_for`、`count_instructions` 和 `compiled_facts`，打印 (5) 为 `sm_90`、`sm_80` 和 `gfx942` 编译的加法和 SwiGLU 的各项事实。其中包括七次离线编译，没有测量 GPU 耗时。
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
    diff, scale = (out.double() - ref.double()).abs().max(), ref.double().abs().max()
    return (diff / scale if scale else diff).item() if torch.isfinite(diff) else float("inf")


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
    """Idealized roofline time for the supplied traffic and dense tensor-core work, where applicable.
    Pass zero FLOPs for the memory-only estimate used for elementwise kernels."""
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
    second in `aligned` to model the same launch. Pointers are assumed 16-byte aligned. Check offset
    views first. Returns .asm (each stage's text; the binary as bytes) and .metadata (shared memory, warps, ...).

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
    memory Triton allocates per program (metadata.shared), and registers and stack or scratch bytes per thread,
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
        facts["spill_bytes"] = int(re.search(r"STACK:(\d+)", usage).group(1))   # stack frame size, a spill indicator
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

对抽取的有限输入，加法与 PyTorch 的结果完全相等，包括从 `meta` 读取网格的那次启动。SwiGLU 满足所选阈值。带掩码的加法保留了全部哨兵值，去掉掩码后虽然仍通过常规比较，却覆盖了全部哨兵值。根据分派的操作计数，可以估算逻辑流量。在本例的带掩码加法中，针对长度可被 16 整除这一条件编译的版本使用了向量加载。

下面的基准测试工具测量本页检验的运行测不了的东西：GPU 上的有效带宽（估算的逻辑字节数除以实测时间），与 H100 的 3.35 TB/s 对比。它需要动手计算前两个代码块中的定义（kernel、启动器、字节计数和 `roofline`，但不包括它们的检查，那些检查使用 CPU 张量）、一块 GPU，并要在运行之前设置 `TRITON_INTERPRET=0`。本页没有运行它；模块 9 讲解 `triton.testing.do_bench`，以及为 kernel 计时时可能出什么错。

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

[AI 系统，模块 4](../ai-systems/module_04_ZH.html#execution) 跟随一个 kernel 走过 GPU 的多处理器、线程束和各级内存，解释[合并访存](../ai-systems/module_04_ZH.html#coalescing)，并计算[占用率](../ai-systems/module_04_ZH.html#occupancy)；[它的模块 5](../ai-systems/module_05_ZH.html#fusion) 统计融合节省了什么，并[对矩阵乘积分块](../ai-systems/module_05_ZH.html#tiling)；[它的模块 6](../ai-systems/module_06_ZH.html#timers) 介绍 GPU 代码的计时方法。[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels) 在训练步中打开 `torch.compile` 和融合 kernel。[基础模型与预训练，模块 17](../llm/module_17_ZH.html#mlp-attention) 介绍 SwiGLU 和 Llama 3 的各个宽度。[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html#formats) 讲解容差背后的数值格式，[它的模块 20](../ai-maths/module_20_ZH.html#roofline) 讲解屋顶线模型。在本系列中，模块 2 编写归约，那里被屏蔽的通道需要 `other=`；模块 3 详细阅读编译器的各个阶段和布局；模块 4 编写矩阵乘积，可以在输出阶段融合逐元素运算；模块 9 在 GPU 上测量 kernel；模块 11 回到解释器的 bf16 缺陷。

## 练习 {#exercises}

:::: exercise 覆盖一百万个元素 {#ex-1-1} ★
假设各指针按 16 字节对齐，编译设置与本课相同。一个含 $n=1{,}000{,}000$ 个元素的 fp32 向量以 BLOCK 1,024 经过 `add`。(a) 运行多少个程序？多少个通道被屏蔽？最后一个程序有多少个活跃通道？(b) 启动器选用的版本用 16 字节的向量加载，还是用单个的 32 位加载？(c) 这次启动搬运多少字节？它在 H100 上的屋顶线时间是多少？(d) 对 $n=1{,}000{,}001$ 再回答 (a) 和 (b)。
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
一位同事为了省掉比较，从 `add_kernel` 中删去了掩码。像动手计算中那样给输入和输出都分配填充区，视图逻辑上包含 $n=98{,}432$ 个 fp32 元素，BLOCK 为 1,024。在解释器中用 `torch.equal(out, x + y)` 检查前 `n` 个和，结果通过。(a) 这次启动在每个输入的末尾之后读取多少个元素？在 `out` 的末尾之后写入多少字节？(b) 测试为什么通过？若在 GPU 上没有显式分配填充区，可能发生什么？(c) 对哪些长度，不带掩码的 kernel 永远不会碰到末尾之后的内存？为什么只允许这些长度是个糟糕的修补？(d) 什么样的测试会失败？在这个长度下，掩码付出了什么代价？
::: solution
(a) 97 个程序覆盖 99,328 个偏移，所以这次启动在 $x$ 和 $y$ 的末尾之后各读取 $99{,}328-98{,}432=896$ 个元素，各 3,584 字节，并在 `out` 的末尾之后写入 3,584 字节。

(b) 前 $n$ 个和只依赖有效输入，比较时也没有检查填充区。`out` 占 $98{,}432\times4=393{,}728$ 字节，恰好是 512 的 769 倍。即使按 512 的倍数向上取整，也不会多出空间。若没有显式分配填充区，额外写入的 3,584 字节可能破坏无关数据或触发非法访问。

(c) BLOCK 的倍数，例如 $96\times1{,}024=98{,}304$。但那样的话，只有每个调用者都记得这条规则，kernel 才正确；自动调优时改变 BLOCK 可能在不知不觉中破坏这个条件。应保留掩码，或在每次启动候选配置前显式检查整除条件。

(d) 动手计算中的测试：输入后面跟着 NaN，输出后面跟着金丝雀值，并检查没有哪个金丝雀值被改变；不带掩码的 kernel 覆盖了其中 896 个。可以统计额外的 PTX 指令。在这个长度下，启动器标记 $n$，无论有没有掩码，编译出的代码都用同样的向量指令加载，掩码只给每个处理 8 个元素的线程增加 2 次比较。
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
[Liger Kernel 的作者](https://arxiv.org/pdf/2410.10989#page=9)在一块 A100 80 GB 上测得，他们的融合 SwiGLU 速度与 Hugging Face 的实现持平，而在序列长度 16,384 时峰值内存约为后者的 1/1.6，因为反向传播重新计算 SiLU，而不是保存它（Hsu 等，2024）。他们的基准测试脚本为整个 MLP 计时，矩阵乘积也包括在内。用屋顶线模型估算影响的量级：H100 上，bf16，4,096 个词元，Llama 3 8B 的 MLP（宽 4,096，隐藏宽度 14,336）。(a) MLP 的三个矩阵乘积的浮点运算次数（FLOPs）和屋顶线时间各是多少？它们受限于计算吗？(b) 激活写成 `F.silu(a) * b` 和写成融合 kernel 时，屋顶线时间各是多少？融合节省了 MLP 屋顶线时间的多大比例？(c) 假设改为由一个矩阵乘积同时计算 $a$ 和 $b$（把 $W_1$ 和 $W_3$ 堆叠起来），并在写出结果之前对它们施加 $\mathrm{silu}(a)\cdot b$。这能节省什么？
::: solution
(a) 每个乘积需要 $2\times4{,}096\times4{,}096\times14{,}336$ 次浮点运算，三个合计 $1{,}443{,}109{,}011{,}456\approx1.44\times10^{12}$ 次，在 989 TFLOP/s 下需 1.459 ms。共享输入只读一次时，读取 $x$ 以及堆叠的 $W_1$ 和 $W_3$，写出 $a$ 和 $b$；再读取激活的输出和 $W_2$，写出结果；共 771,751,936 字节，在 3.35 TB/s 下需 0.230 ms。若将输入读两次，会多搬运 33,554,432 字节。两种情况下模型都预测计算是瓶颈，两项时间相差约 6 倍。

(b) `F.silu(a) * b` 搬运 $5n$ 个元素，需 175.3 µs；融合 kernel 搬运 $3n$ 个，需 105.2 µs。用 `F.silu` 时，MLP 的屋顶线估计为 1,634.4 µs，融合节省其中的 70.1 µs，即 4.3%。这个估计说明了为何加速激活运算对端到端时间的影响可能很小。用 H100 的峰值无法预测那组 A100 实测结果。

(c) 激活 kernel 消失了。乘积写出 $n$ 个元素而不是 $2n$ 个，也没有谁再读回 $a$ 和 $b$；它为每个元素增加的几次浮点运算，与乘积的 1.44 万亿次相比微不足道。因为乘积受限于计算，少写字节不改变它的屋顶线时间，而激活的整整 175.3 µs 都省掉了：占 MLP 屋顶线时间的 10.7%，是单独的融合 kernel 所节省的 2.5 倍。训练时，反向传播还需要 $a$ 和 $b$，所以这样的乘积仍要写出它们（或者由反向传播重新计算它们）；额外工作和寄存器压力可能改变矩阵乘法的速度。上述节省的前提是同一个程序能拿到两部分结果，融合后也能保持原有吞吐量（模块 4）。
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

? 已为缓冲区分配填充区，输入均为有限数。要求的每个和都正确，所有输出元素都已写入。这项比较可能漏掉哪种缺陷？
- [ ] 需要计算的 fp32 和当中有一个算错了
- [x] 缺失的掩码，导致读写越过张量末尾
- [ ] 网格太小，所需的最后一个元素没有写入
> 写入可能改变逻辑视图以外的哨兵值，同时所有需要的和都正确。因此还要检查填充区。

? 为 H100 编译时，`add_kernel` 在 $n=98{,}432$ 时用 16 字节的 `ld.global.v4` 指令加载，在 $n=4{,}097$ 时却用单个的 32 位加载。为什么？
- [ ] 4,097 个元素填不满整数个线程束
- [x] 启动器会标记 16 的倍数的长度，这让编译器能证明一个向量的四个通道共享同一个掩码值
- [ ] fp32 向量加载需要偶数个程序
> Triton 为每种参数模式编译一个 kernel 版本；没有这个标记，每个元素都有自己的比较和自己的加载。
```
