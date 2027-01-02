---
title: 矩阵乘法
part: 1
minutes: 95
needs: 本系列模块 1 到 3。建议先读 [AI 系统模块 5](../ai-systems/module_05_ZH.html)
lead: 用 tl.dot 写出分块矩阵乘积，检验它怎样处理不完整的分块，并找出限制它的因素：从一个分块的算术强度和程序与分块的对应关系，到编译器在 A100、H100 和 B200 上为它生成的张量核心指令、寄存器和共享内存。
goals:
  - 用 `tl.dot` 和 fp32 累加器写出分块矩阵乘法，为不规整的形状加上掩码，并在 fp32 和 fp16 下与 PyTorch 对照测试，在边界外放上 NaN，检查掩码是否漏掉了某些越界访问
  - 计算一个分块能换来什么，即每字节 $2\,\text{BM}\,\text{BN}/((\text{BM}+\text{BN})\,e)$ 次浮点运算，fp16 的 128 × 128 分块为 64；并估算这里的编译结果中一个分块的代价，即累加器占用的寄存器，和共享内存中的流水线缓冲区（A100 上 $S-1$ 个，H100 上 $S$ 个），128 × 128 × 64 的分块分三级时在 H100 上为 98,304 字节（A100 上为 65,536 字节）
  - 在编译后的代码中读出张量核心指令（`mma.sync`、`wgmma`、`tcgen05.mma`）、溢出和 TMA 复制，为 L2 复用安排程序顺序，并用 `triton.autotune` 做自动调优，剪掉放不下的配置
---

[预训练实战模块 3](../pretrain/module_03_ZH.html#measure) 估计，124M 模型每个词元（token）需要 854,654,976 次浮点运算（FLOPs）。这个估算只计入了权重和注意力相关的矩阵乘法，省略了归一化等操作。矩阵乘法可以利用张量核心（tensor core），每个输入值也可以复用多次。[H100 SXM](https://www.nvidia.com/en-us/data-center/h100/) 上稠密 bf16 的张量核心峰值约为 989 TFLOP/s。怎样才能让数据供应跟上？我们沿用 [Triton 的矩阵乘法教程](https://triton-lang.org/main/getting-started/tutorials/03-matrix-multiplication.html) 的方法，让每个程序（program）负责一个输出分块，用 `tl.dot` 沿公共维度逐步累加。自己写 kernel 可以把激活或缩放操作融合到存储之前，也可以把矩阵乘法放进更大的 kernel，例如注意力（模块 7 和 8）。我们在解释器中用不规整的形状检验 fp32 和 fp16 的结果，建立 L2 复用模型，再为 A100、H100 和 B200 离线编译，查看指令、寄存器压力和共享内存用量。为在没有 GPU 的环境里演示自动调优（autotuning），这里用代价模型（cost model）代替计时器。

## 分块、K 循环与 `tl.dot` {#tiles}

设 $C=AB$，$A$ 为 $M\times K$，$B$ 为 $K\times N$。kernel 给每个程序分配 $C$ 的一个 BM × BN **分块**（tile），所以一次启动有 $\lceil M/\text{BM}\rceil\lceil N/\text{BN}\rceil$ 个程序。一个程序以 BK 为步长沿 $K$ 前进，这就是 **K 循环**（K loop）：每一步，它加载 $A$ 的一个 BM × BK 分块和 $B$ 的一个 BK × BN 分块，并把它们的乘积加进一个**累加器**（accumulator），目标是让累加器在整个循环期间都留在片上；最后，它把自己的 $C$ 分块写出一次。[AI 系统，模块 5](../ai-systems/module_05_ZH.html#tiling) 说明了这为什么能减少来自全局内存的流量：在完整的分块中，每个输入值都被使用 BN 或 BM 次。在 Triton 中，这个循环只需十来行（完整的 kernel 在动手计算中）：

```python norun
offs_am = (pid_m * BM + tl.arange(0, BM)) % M            # the rows of A this program needs
offs_bn = (pid_n * BN + tl.arange(0, BN)) % N            # the columns of B
offs_k = tl.arange(0, BK)
a_ptrs = a_ptr + offs_am[:, None] * stride_am + offs_k[None, :] * stride_ak   # BM x BK pointers
b_ptrs = b_ptr + offs_k[:, None] * stride_bk + offs_bn[None, :] * stride_bn   # BK x BN pointers
acc = tl.zeros((BM, BN), dtype=tl.float32)
for k in range(0, tl.cdiv(K, BK)):
    a = tl.load(a_ptrs, mask=offs_k[None, :] < K - k * BK, other=0.0)
    b = tl.load(b_ptrs, mask=offs_k[:, None] < K - k * BK, other=0.0)
    acc = tl.dot(a, b, acc)                              # acc + a @ b, on the tensor cores
    a_ptrs += BK * stride_ak
    b_ptrs += BK * stride_bk
tl.store(c_ptrs, acc.to(c_ptr.dtype.element_ty), mask=c_mask)
```

一块指针由广播得到：一列行偏移乘以行步长，加上一行列偏移乘以列步长。传入步长就能直接使用转置视图，无须复制，动手计算检验了这样的输入。这里假设维度都为正，两个二维输入在同一设备上，类型相同且形状相容。输出要有正确的形状和类型，使用独立的存储空间，各元素地址不能重叠。简短示例还假设索引和步长的乘积都在 32 位有符号整数范围内。对大型张量，要像模块 2 那样先拓宽索引，再相乘。程序 id 怎样变成一对 (`pid_m`, `pid_n`)，是第二节的内容。

`tl.dot(a, b, acc)` 返回 $ab+\text{acc}$，而带 `dtype=tl.float32` 的 `tl.zeros` 让累加器无论输入是什么类型都是 fp32。张量核心原生支持把 16 位的乘积加进 fp32：编译器在 A100 上选的指令是一条 `mma.sync`，它的类型后缀 `.f32.f16.f16.f32` 表示 fp16 输入，以及 fp32 的累加输入和输出。用 16 位保存累加结果可能丢掉小项。动手计算做 1,000 次点积，每次累加 4,096 对 fp16 数的乘积。每加一次就把累加结果舍入到 fp16，最大绝对误差占 fp64 参考值绝对值最大值的 1.6%。用 fp32 累加时，这个比值为 1.7e-6。分块只在存储时舍入到输出类型一次。教程也正是在这里施加激活函数，“while the accumulator is still in FP32”（趁累加器还是 FP32 的时候）；你自己的 kernel 也可以在这里加上偏置或缩放因子，不用另外遍历一遍输出。

::: example 16 位能容纳什么
fp16 显式存储 10 位小数，所以在 $2^{11}=2{,}048$ 和 4,096 之间，相邻的 fp16 数相距 $2^{11-10}=2$：给 2,048 加上一个小于 1 的正乘积再舍入到最近值，结果仍为 2,048。反过来，向下相邻的数是 2,047，所以减去 0.75 就会改变结果。在 64 处，向上的间距是 $2^{6-10}=1/16$。bf16 显式存储 7 位小数，所以它向上的间距在 $2^8=256$ 处就已经是 2。**TF32** 是下文要讲的格式，它保留 fp32 的指数和 23 位尾数中的 10 位：假设输入和转换结果都是有限的正规数，把一个 fp32 数截断为 TF32，改变量小于该数自身的 $2^{-10}\approx9.8\times10^{-4}$；舍入时，改变量至多是它的一半，$4.9\times10^{-4}$。这些是单个输入的相对误差；动手计算测量它们对矩阵乘积有什么影响。
```check
same(2**(11 - 10), 2)
same(2**(6 - 10), Rational(1, 16))
same(2**(8 - 7), 2)
same(2**8, 256)
same(23 - 10, 13)
rounds(Float(2)**-10, "9.8e-4")
rounds(Float(2)**-11, "4.9e-4")
same(6*(12*12*768**2 + 50304*768) + 12*12*768*1024, 854654976)   # the 124M model's FLOPs per token (Pretraining in Practice)
same(312/Rational(195, 10), 16)
rounds(Rational(156, 312), "0.50")
```
:::

形状很少能被分块整除，kernel 对每条边的处理各不相同。超出边界的 $A$ 的行和 $B$ 的列回绕（`% M` 和 `% N`）：这些加载仍落在矩阵内部，不需要掩码（mask），它们算出的 $C$ 的行和列也永远不会被存储。沿 $K$ 方向，回绕的加载会加进错误的乘积，所以这些加载用 `other=0.0` 加掩码，而零对点积没有任何贡献。存储用掩码限制在矩阵之内。这里用 `tl.arange` 从零开始生成索引，分块边长取 2 的幂；在 Triton 3.9.0 中，编译后的 `tl.dot` 要求 BK 对 16 位输入至少为 16，对 fp32 至少为 8（NVIDIA 后端中的 [`min_dot_size`](https://github.com/triton-lang/triton/blob/v3.9.0/third_party/nvidia/backend/compiler.py)）；BM 和 BN 的对应下限都是 1。解释器不一定执行后端的约束，尝试新形状时还要用 `compile_for` 编译验证。非法访问可能破坏内存或导致进程崩溃。动手计算先预留填满 NaN 的保护区，再故意把 $K$ 增大 8，**仍然在已分配的缓冲区内**。这时 $C$ 的所有元素都变成 NaN。这个测试能发现这种特定的越界读取。保护区保持原样也不能证明所有访问都合法。做实验时仍应保留掩码。

::: example 刚刚超出分块的形状
一个 4,100³ 的乘积用 128 × 128 × 64 的分块，需要 $\lceil4{,}100/128\rceil^2=33^2=1{,}089$ 个程序，每个程序沿 $K$ 走 $\lceil4{,}100/64\rceil=65$ 步。张量核心对整个分块做乘法，所以它们做了 $2\times4{,}224^2\times4{,}160\approx148.4\times10^9$ 次浮点运算，其中需要的是 $2\times4{,}100^3\approx137.8\times10^9$ 次浮点运算：7.1% 的工作是填充。一个 4,096³ 的乘积需要 137.4 GFLOP，用 1,024 个各走 64 步的程序，没有任何填充：有用的浮点运算少 0.3%，工作量却少 7.4%。若能选择维度，可以直接选分块大小的倍数以避免额外运算。把 4,100 向上补到整倍数并不能消除这些额外运算。
```check
same(ceiling(Rational(4100, 128)), 33)
same(33**2, 1089)
same(ceiling(Rational(4100, 64)), 65)
same(33*128, 4224)
same(65*64, 4160)
done_ = 2*4224**2*4160
want_ = 2*4100**3
rounds(Float(done_)/10**9, "148.4")
rounds(Float(want_)/10**9, "137.8")
rounds((1 - Rational(want_, done_))*100, "7.1")
rounds(Float(2*4096**3)/10**9, "137.4")
same(32**2, 1024)
same(Rational(4096, 64), 64)
rounds((1 - Rational(4096**3, 4100**3))*100, "0.3")
rounds((1 - Rational(2*4096**3, done_))*100, "7.4")
```
:::

fp32 输入会带来一个意外。在 A100 或 H100 上，除非另有指定，对 fp32 分块的 `tl.dot` 在张量核心上以 TF32 运行：它的 `input_precision` 参数在 NVIDIA GPU 上默认为 `"tf32"`（或取环境变量 `TRITON_F32_DEFAULT` 的值），也接受 `"tf32x3"`、`"ieee"`、`"bf16x3"` 和 `"bf16x6"`。本课的启动器显式传入 `PRECISION`，所以改环境变量的默认设置不会影响这里的编译结果。A100 上 64 × 64 × 32 分块的编译代码显示了三种主要选择（动手计算，第 7 部分）。`"tf32"` 给出每个线程 32 条 `mma.sync...tf32.tf32`，不对输入做任何转换；正如 [`tl.dot` 的文档](https://triton-lang.org/main/python-api/generated/triton.language.dot.html) 所提醒的，输入“may be truncated to TF32 format ... without rounding”（可能被截断为 TF32 格式……而不做舍入）：下文的模型丢弃低 13 位。`"tf32x3"` 把每个输入拆成一个舍入后的 TF32 部分和一个余项（80 条 `cvt.rna.tf32.f32`），并做三次乘积，共 96 条 `mma.sync`。`"ieee"` 放弃张量核心，每个线程改用 1,024 条普通的 `fma.rn.f32`。[NVIDIA 的 A100 规格表](https://www.nvidia.com/en-us/data-center/a100/) 给出的稠密运算峰值分别是 TF32 的 156 TFLOP/s、fp16 的 312 TFLOP/s 和不用张量核心的 fp32 的 19.5 TFLOP/s。这些是理论上限，fp32 的峰值是 fp16 的十六分之一。

[PyTorch 的 `set_float32_matmul_precision`](https://docs.pytorch.org/docs/2.16/generated/torch.set_float32_matmul_precision.html) 默认使用完整的 fp32 精度。[Triton 解释器](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/runtime/interpreter.py) 采用 NumPy 的矩阵乘法，忽略 `input_precision`。与 `torch.matmul` 比较时，这里能通过 $10^{-5}$ 容差的测试，在 GPU 上可能通不过。第 3 部分取 $K=4{,}096$，用最大绝对误差除以 fp64 参考值绝对值的最大值。为单独观察**输入**误差，乘法和累加都用 fp64。截断为 TF32 得 $7.8\times10^{-4}$，舍入则得 $3.0\times10^{-4}$。tf32x3 的三次乘积模型将余项截断到 TF32，展开乘积时省去两个余项相乘的一项，得到 $7.4\times10^{-8}$。单独测得的 fp32 基线为 $3.8\times10^{-7}$，其中包含累加误差。真正的 tf32x3 kernel 也会有累加误差。不能据此把 $10^{-3}$ 或任何单一容差用于所有输入。应测试有代表性的样例，还可以试用 `input_precision="ieee"` 来分辨精度设置的影响。解释器还把 bf16 保存为原始位模式，因此仅在解释器中，启动器用 `DOT` 在 `tl.dot` 前把这些分块拓宽为 fp32（模块 11）。

## 一个分块换来什么 {#reuse}

沿 $K$ 的每个完整步，一个程序加载 $\text{BM}\cdot\text{BK}+\text{BK}\cdot\text{BN}$ 个数，做 $2\,\text{BM}\,\text{BN}\,\text{BK}$ 次浮点运算。每个元素 $e$ 字节时，只计输入加载（忽略缓存和输出写回）时的**算术强度**（arithmetic intensity）为
$$
\begin{aligned}
I&=\frac{2\,\text{BM}\,\text{BN}\,\text{BK}}{(\text{BM}\,\text{BK}+\text{BK}\,\text{BN})\,e}\\
&=\frac{2\,\text{BM}\,\text{BN}}{(\text{BM}+\text{BN})\,e}.
\end{aligned}
$$
BK 被约掉了：它决定一步需要多少共享内存，而不决定强度。对边长为 $b$ 的正方形分块，强度是 $b/e$，对 2 字节的数就是 AI 系统中的 $b/2$；面积相同时，非正方形的长方形分块比正方形分块强度低。在 fp16 下，16 × 16 的分块为 8 FLOP/字节，64 × 64 为 32，128 × 128 为 64，128 × 256 为 85.3，256 × 256 为 128（动手计算，第 4 部分）。它们都低于 H100 SXM 稠密 fp16 的脊点（balance point）295 FLOP/字节（[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#roofline)），所以如果每次分块加载都要访问 HBM，那么在 H100 上，采用上述任何一种分块都达不到计算受限的区域。大部分加载必须由 L2 缓存接住。

增大分块可以提高复用率，但也会消耗更多资源。假设 fp32 累加器均匀分布在寄存器中，有 $w$ 个线程束（warp）时每个线程 $\text{BM}\,\text{BN}/(32\,w)$ 个：128 × 128 的分块用 4 个线程束时为 128 个，用 8 个时为 64 个；128 × 256 的分块用 4 个线程束时为 256 个，超过了编译器给一个线程的最多 255 个寄存器，所以会溢出（第三节）。每一级流水线的一对输入分块放在共享内存中，占 $(\text{BM}\,\text{BK}+\text{BK}\,\text{BN})\,e$ 字节：fp16 下 128 × 128 × 64 为 32,768 字节。更大的分块也意味着更少的程序，而程序数少于 GPU 的流式多处理器（SM）数的乘积会让一些 SM 空闲。

::: example 4,096³ 的乘积对 L2 有什么要求
fp16 下一个 4,096³ 的乘积做 $2\times4{,}096^3=137{,}438{,}953{,}472$ 次浮点运算：以 H100 的 989 TFLOP/s 计需 139.0 µs。读一次 $A$ 和 $B$、写一次 $C$ 要搬运 100,663,296 字节，以 3.35 TB/s 计需 30.0 µs：强度为 1,365 FLOP/字节，远高于脊点 295，所以这个乘积可以受限于计算。然而，用 128 × 128 × 64 的分块时，1,024 个程序每个加载 $64\times(128\times64+64\times128)\times2=2{,}097{,}152$ 字节，合起来加载 2,147,483,648 字节，$A$ 和 $B$ 的每个分块都被加载 32 次：如果全部来自 HBM，按分块的强度 64 计需 641 µs。在算术所需的 139.0 µs 内，HBM 能提供 465.5 MB，其中写 $C$ 占 33.6 MB，所以按这个模型，输入请求的字节数中至少要有 79.9% 来自缓存，才有可能达到峰值算力。这是必要条件，不能保证一定达到。
```check
fl_ = 2*4096**3
same(fl_, 137438953472)
rounds(fl_/(989*10**12)*10**6, "139.0")
by_ = 3*4096**2*2
same(by_, 100663296)
rounds(by_/(Rational(335, 100)*10**12)*10**6, "30.0")
rounds(Rational(fl_, by_), "1365")
rounds(Rational(989, 1)/Rational(335, 100), "295")
same(32*32, 1024)
same(64*(128*64 + 64*128)*2, 2097152)
same(1024*2097152, 2147483648)
same(Rational(2147483648, 2*4096**2*2), 32)
rounds(2147483648/(Rational(335, 100)*10**12)*10**6, "641")
same(Rational(fl_, 2147483648), 64)
hbm_ = Rational(fl_, 989*10**12)*Rational(335, 100)*10**12
rounds(hbm_/10**6, "465.5")
rounds(Float(4096**2*2)/10**6, "33.6")
rounds((1 - (hbm_ - 4096**2*2)/2147483648)*100, "79.9")
```
:::

哪些加载在 L2 中命中，取决于哪些程序一起运行。Triton 的教程和下面的模型一样，假定程序按 id 的顺序开始运行。GPU 调度器并不保证这个顺序。在**行优先顺序**（row-major order）中，程序 `pid` 负责分块 (`pid // grid_n`, `pid % grid_n`)，所以一起运行的程序沿 $C$ 的一行前进：它们共用 $A$ 的分块，但每个程序都需要 $B$ 中自己的一列。**分组程序顺序**（grouped ordering）先沿列向下走过 `GROUP_M` 行分块，再移到下一列，所以一起运行的程序覆盖 $C$ 中更接近正方形的一块，需要的不同分块更少。kernel 的前几行计算这种顺序，与教程 03 一样：

```python norun
num_pid_in_group = GROUP_M * num_pid_n                  # programs in one band of GROUP_M rows of tiles
group_id = pid // num_pid_in_group
first_pid_m = group_id * GROUP_M
group_size_m = min(num_pid_m - first_pid_m, GROUP_M)    # the last band may be shorter
pid_m = first_pid_m + ((pid % num_pid_in_group) % group_size_m)   # down the band ...
pid_n = (pid % num_pid_in_group) // group_size_m                    # ... then across
```

分组改变了每个程序 id 负责的输出分块，但各分块自身的计算不变；动手计算检验了两种顺序给出完全相同的结果。项目中的 `tile_loads` 模拟缓存：程序按 id 递增顺序分波运行，每波 $P$ 个，并一起沿 $K$ 前进，每个程序先加载它的 $A$ 分块，再加载 $B$ 分块，每次加载都在一个容量为固定分块数的最近最少使用（LRU）缓存中查找它的分块。缓存不限容量时，它复现了教程中的图：一个 9 × 9 分块、沿 $K$ 走九步的乘积，前九个程序在行优先顺序下需要 90 个分块，按 3 分组时需要 54 个。对一个 fp16 的 4,096³ 乘积，用 128 × 128 × 64 的分块，每次 132 个程序（H100 每个 SM 一个），L2 能放 3,200 个这样的分块（50 MiB），两种顺序都恰好把每个分块读一次。在 8,192³、128 × 128 × 128 的分块、L2 能放 1,600 个分块时，行优先顺序读 133,147 个分块，即 4.36 GB；`GROUP_M` = 8 的分组顺序读 44,221 个，即 1.45 GB；下限是 8,192 个。真实的 L2 以缓存行而不是分块为单位工作，程序也不会整整齐齐地分波运行，所以要用这个模型比较不同的顺序，而不是预测时间。在 GPU 上，教程报告说，分组让它的 kernel“在某些硬件架构上提升 10% 以上（例如在 A100 上从 220 TFLOPS 提升到 245 TFLOPS）”。

::: example 90 和 54 从何而来
覆盖 $C$ 中 $r$ 行、$c$ 列分块的一组程序，需要 $A$ 和 $B$ 中共 $r+c$ 行、列分块，每一行或每一列在沿 $K$ 的每一步各有一个分块：共 $(r+c)\lceil K/\text{BK}\rceil$ 个不同的分块。在 9 × 9 的网格中排成一行、走九步的九个程序需要 $(1+9)\times9=90$ 个；排成 3 × 3 的一块时，需要 $(3+3)\times9=54$ 个。对同时运行的 $P$ 个程序，若排成单行，每步需要 $(1+P)$ 个，若恰好排成正方形，则需要 $2\sqrt P$ 个。在模型中的 8,192³ 乘积上，行优先顺序的 133,147 个 32,768 字节的分块以 3.35 TB/s 计需 1.30 ms，分组顺序的 44,221 个需 0.43 ms，而算术需要 1.11 ms：在这个屋顶线模型中，即使计入输出写回，行优先顺序仍受内存带宽限制，分组顺序则受计算限制。教程中 A100 的数字分别是其 312 TFLOP/s 的 71% 和 79%。
```check
same((1 + 9)*9, 90)
same((3 + 3)*9, 54)
same(2*sqrt(9), 3 + 3)
same(128*128*2, 32768)
rounds(133147*32768/(Rational(335, 100)*10**12)*1000, "1.30")
rounds(44221*32768/(Rational(335, 100)*10**12)*1000, "0.43")
rounds(Float(133147*32768)/10**9, "4.36")
rounds(Float(44221*32768)/10**9, "1.45")
rounds(2*8192**3/(989*Float(10)**12)*1000, "1.11")
same((64 + 64)*64, 8192)
rounds(Rational(220, 312)*100, "71")
rounds(Rational(245, 312)*100, "79")
same(Rational(50*2**20, 128*64*2), 3200)
same(Rational(50*2**20, 128*128*2), 1600)
same(Rational(810, 324), Rational(5, 2))
same(2*81*9 - 810, 648)
same(2*81*9 - 324, 1134)
```
:::

::: widget name=grid
B 部分从教程的例子开始：$M=N=K=1{,}152$，分块大小 128，所以 $C$ 有 9 × 9 个分块，沿 $K$ 走九步；`GROUP_M` = 3，同时运行九个程序，L2 能放 64 个分块。行优先顺序从内存加载 810 个分块，分组顺序加载 324 个，两者之比为 2.5 比 1，下限是 162 个；前九个程序在一种顺序下需要 90 个不同的分块，在另一种顺序下需要 54 个。把 L2 增大到 200 个分块：两种顺序都达到下限。把它调回 64，并同时运行 27 个程序：两种顺序都读 324 个。顺序什么时候重要？为什么同时运行 27 个程序对行优先顺序的帮助和分组一样大？
:::

## 编译器构建了什么 {#compiled}

模块 3 一般性地讲解如何读编译后的代码；这里讲矩阵乘积特有的部分。带着启动时添加的提示为每种 GPU 编译（动手计算，第 7 部分），同一份源代码变成三套不同的代码。在 A100（`sm_80`）上，每个线程束发出 `mma.sync.aligned.m16n8k16`，即 16 × 8 × 16 的乘积：128 × 128 × 64 的分块用 8 个线程束时，每一步每个线程束集体执行 64 条。`cp.async.cg` 把分块从全局内存复制到共享内存，每次 16 字节，不经过寄存器；`ldmatrix` 再把它们从共享内存搬进 `mma.sync` 读取的寄存器。在 H100（`sm_90`）上，由四个线程束组成的**线程束组**（warpgroup）发出形状为 `m64n128k16` 的 `wgmma.mma_async`，即 64 × 128 × 16 的乘积，每步四条。它通过描述符从共享内存读取两个操作数，并且异步运行，所以两个输入无须和累加器一样占用通用寄存器。三级流水线时，每个线程总共用 124 个寄存器，A100 上为 185 个。在 B200（`sm_100`）上，`tcgen05.mma` 连累加器也不放在寄存器中，而是放在**张量内存**（tensor memory）里：CTA 的地址空间中有 [512 列、128 行，每个单元 32 位](https://docs.nvidia.com/cuda/parallel-thread-execution/index.html)，共 256 KiB；kernel 用一条 `tcgen05.alloc` 分配它，在循环结束后用一条 `tcgen05.ld` 读回分块，共用 98 个寄存器。

**软件流水线**（software pipelining）让后续步骤的加载与当前步骤的算术重叠进行。在这里编译出的代码中，流水线级数 `num_stages` $=S$ 时，每对分块在使用之前 $S-1$ 步就开始读取。A100 的代码显示了这一点：2、3、4 级时，每个线程分别有 16、24 和 32 条 `cp.async`，每对分块八条（32,768 字节分给 256 个线程，每个 16 字节），循环之前 $S-1$ 对，循环之内一对。正在传输的那几对分块需要共享内存：A100 上为 $(S-1)\times32{,}768$ 字节，即 32,768、65,536 和 98,304。H100 上为 $S\times32{,}768$：65,536、98,304 和 131,072。`wgmma` 在运行时从共享内存读取操作数，所以当前步骤的缓冲区要等它结束后才能重新填充，于是 Triton 的流水线 pass 多分配一个（`LowerLoops.cpp` 中写道：“Allocate additional buffer required by the wgmma pipelining”）。B200 的构建也保留 $S$ 个缓冲区，外加 16 字节。一个程序在 A100 上最多可用 166,912 字节共享内存，在 H100 或 [B200](https://docs.nvidia.com/cuda/blackwell-tuning-guide/index.html) 上最多 232,448 字节。即使申请量超限，离线编译也可能成功，动手计算中 H100 上 128 × 256 × 64 分块、五级流水线的构建就是例子，它申请 245,760 字节；随后启动时，Triton 把 kernel 的共享内存与设备的限制比较，抛出 `OutOfResources`。

这一切都依赖启动时添加的提示：Triton 标记 16 字节对齐的指针和是 16 的倍数的整数，并把等于 1 的整数固定下来（模块 3）。去掉整数提示和单位步长常量后（“none” 这一行仍假定指针对齐），A100 的代码用 64 条普通的 `ld.global` 加载分块，只保留一个 32,768 字节的缓冲区，用 255 个寄存器：没有 `cp.async`，也没有这里的多缓冲流水线。提示随形状而定。如果 $K$ 不是 16 的倍数，启动时既不标记 $K$，也不标记 $A$ 的行步长（对行优先存储的 $A$，它就是 $K$），于是 A100 的构建用 32 条 `ld.global` 加载 $A$，只有 $B$ 保留了 `cp.async`，共享内存为 49,152 字节。即使行步长对齐，也要考虑长度标记。$A$ 的掩码 `offs_k < K - k * BK` 沿 $A$ 的行变化，$K$ 没有标记时，编译器无法证明它在一次 16 字节复制的 8 个元素上保持不变；所以只填充 $A$ 的存储，对 $K=4{,}100$ 把行步长填充到 4,112，复制指令数仍然不变，但寄存器数从 218 降至 168（动手计算，第 7 部分）。$B$ 的掩码沿它的列向下变化，不会拆开它的行。把两个输入的 $K$ 维都用零补齐，可以恢复这项提示。测量时也要计入填充的代价。

另一个限制来自寄存器。128 × 256 × 64 的分块用 4 个线程束时，每个线程需要 256 个累加器寄存器，而编译器给一个线程最多 255 个：A100 的编译结果显示每个线程的栈帧占 1,584 字节，H100 上是 816 字节，而 B200 的构建把累加器放在张量内存中，只需 230 个寄存器，没有溢出。用 8 个线程束时，A100 的构建每个线程需要 128 个累加器寄存器，共用 239 个，没有溢出。这里的 “spill” 列表示栈大小。要定位循环内额外的访存指令，可按模块 3 的方法查看 SASS。

::: example 一个配置的共享内存和寄存器
教程 03 的第一个配置（config）是 128 × 256 × 64、3 级、8 个线程束。一级的一对 fp16 分块占 $(128\times64+64\times256)\times2=49{,}152$ 字节，所以这个 kernel 在 A100 上申请 $2\times49{,}152=98{,}304$ 字节，在 H100 上申请 $3\times49{,}152=147{,}456$ 字节。它的累加器每个线程占 $128\times256/(32\times8)=128$ 个寄存器。它的强度是 $2\times128\times256/(384\times2)\approx85.3$ FLOP/字节。两种 GPU 上最多都能放下四级：A100 上 $3\times49{,}152=147{,}456\le166{,}912$，五级则需要 196,608；H100 上 $4\times49{,}152=196{,}608\le232{,}448$，五级则需要 245,760。
```check
st_ = (128*64 + 64*256)*2
same(st_, 49152)
same(2*st_, 98304)
same(3*st_, 147456)
same(Rational(128*256, 32*8), 128)
rounds(Rational(2*128*256, 384*2), "85.3")
holds(3*st_ <= 166912)
same(4*st_, 196608)
holds(4*st_ > 166912)
holds(4*st_ <= 232448)
same(5*st_, 245760)
holds(5*st_ > 232448)
same(Rational(128*256, 32*4), 256)
same(Rational(32768, 256*16), 8)
same((128*64 + 64*128)*2, 32768)
same(Rational(256, 64)*Rational(256, 32), 32)
```
:::

Hopper 和 Blackwell 还有另一种搬运分块的方式。**张量描述符**（tensor descriptor）描述全局内存中的一个矩阵，包括它的基址、形状、步长和要读取的块形状；在这些 GPU 上，它的加载和存储变成**张量内存加速器**（tensor memory accelerator，TMA）复制：一条指令在全局内存和共享内存之间搬运整个分块，而且硬件知道矩阵的边界。本课的 `matmul_tma_kernel` 用 [`tl.make_tensor_descriptor`](https://triton-lang.org/main/python-api/generated/triton.language.make_tensor_descriptor.html) 构建三个描述符，对 $A$ 给出基址指针、`shape=[M, K]`、`strides=[K, 1]` 和 `block_shape=[BM, BK]`，并用 `a_desc.load` 在偏移 `[pid_m * BM, k * BK]` 处加载一个分块。它不需要掩码，也不需要回绕：越过边界的加载返回零，越过边界的存储被丢弃。在解释器中，对不规整的形状，它给出的结果与指针版 kernel 逐位相同。基址和以字节计的行跨度都须为 16 的倍数，最后一维的步长为一个元素。即使视图连续，起始位置也可能因偏移而没有对齐。启动器必须拒绝 $K=70$ 的 fp16 矩阵，`matmul_tma` 就是在任何代码运行之前用断言拒绝它的（解释器也会拒绝它）。为 H100 编译时，它用 7 条 `cp.async.bulk.tensor` 指令（六次分块加载和一次 $C$ 的存储）代替 `cp.async`，用 90 个寄存器而不是 124 个，每个程序还为三个 128 字节的描述符占用 384 字节的全局暂存内存（scratch），kernel 用 `tensormap.replace` 写入这些描述符；在 GPU 上，Triton 向传给 `triton.set_allocator` 的函数申请这块暂存内存，启动器正是这样设置的。在主机端用 `triton.tools.tensor_descriptor` 中的 `TensorDescriptor` 构建的描述符无须每个程序单独申请这块暂存内存。在 A100 上，同一份源代码退回到 `cp.async` 和 `mma.sync`。

所以最好的配置取决于 GPU、形状和数据类型，实际的办法是测量。[`triton.autotune`](https://triton-lang.org/main/python-api/generated/triton.autotune.html) 接受一个 `triton.Config` 列表（每个配置固定若干 constexpr 以及 `num_warps` 和 `num_stages`）和一个由参数名组成的 `key`。若没有命中缓存且有多个候选配置，它用 `do_bench` 测试筛选后留下的配置，保留最快的一个并缓存在内存中；键还包含张量参数的数据类型，所以 fp16 和 fp32 输入分别调优。在 GPU 上处理 fp16 输入时，可以这样写（与教程 03 相同；本页不运行）：

```python norun
@triton.autotune(
    configs=[triton.Config({"BM": 128, "BN": 256, "BK": 64, "GROUP_M": 8}, num_stages=3, num_warps=8),
             triton.Config({"BM": 64, "BN": 256, "BK": 32, "GROUP_M": 8}, num_stages=4, num_warps=4),
             triton.Config({"BM": 128, "BN": 128, "BK": 32, "GROUP_M": 8}, num_stages=4, num_warps=4)],
    key=["M", "N", "K"])                       # re-tune whenever these (or the dtypes) change
@triton.jit
def matmul_kernel(a_ptr, b_ptr, c_ptr, M, N, K, stride_am, stride_ak, stride_bk, stride_bn, stride_cm, stride_cn,
                  BM: tl.constexpr, BN: tl.constexpr, BK: tl.constexpr, GROUP_M: tl.constexpr, DOT: tl.constexpr,
                  PRECISION: tl.constexpr):
    ...                                        # the body of the compute block's matmul_kernel

grid = lambda meta: (triton.cdiv(M, meta["BM"]) * triton.cdiv(N, meta["BN"]),)
matmul_kernel[grid](a, b, c, M, N, K, a.stride(0), a.stride(1), b.stride(0), b.stride(1), c.stride(0), c.stride(1),
                    DOT=tl.float16, PRECISION="tf32")   # BM, BN, BK, GROUP_M come from the chosen config
# TRITON_PRINT_AUTOTUNING=1 prints the chosen config and the time tuning took
```

每个配置都意味着一次编译和一次基准测试（benchmark），所以长列表调优起来很慢。`prune_configs_by` 在运行任何东西之前就削减列表：`early_config_prune` 以配置列表和 kernel 的参数调用，剔除不可能工作的配置；`perf_model` 配合 `top_k`，保留代价模型排名最好的配置。仍然因 `OutOfResources` 而失败的配置得到无穷大的时间，时间相同时选列在前面的配置。由于调优会多次运行 kernel，一个往输出上累加的 kernel，例如 split-K 乘积（练习 4.3），必须在每次试跑前重置输出，例如在 `reset_to_zero` 中写明输出名（对就地修改的输出则用 `restore_value`）；你自己的 `pre_hook` 会取代执行重置的那个钩子。动手计算在解释器中运行自动调优器，用一个替身代替 `do_bench`：数据尚未缓存时的理想耗时估计，取以下两者中较长的一个：分块所做的浮点运算按网格能填满的那些 SM 的张量核心速率所需的时间，或最少流量所需的时间。它的提前剪枝把本节针对 H100 的缓冲区和寄存器用量估算用于教程 03 的十六个配置：其中五个，即教程注释“Good config for fp8 inputs”（适合 fp8 输入的配置）之后那些 BK = 128 的配置，在 fp16 下估计需要 262,144 到 327,680 字节共享内存，被剔除。模型保留三个，每个都在解释器中运行并算出正确的乘积；对 256³ 的乘积，它选择 64 × 32 × 32 的分块：132 个 SM 上只有 32 个程序，小分块有机会用上更多 SM。这里 64 × 32 与 32 × 64 并列，前者在列表中靠前。模型看不到流水线级数、线程束或延迟，这些要靠 GPU 的时钟。

::: compute 检验并编译一个矩阵乘积
第一段代码是本课所用的项目库：`kernels.py` 中的编译辅助函数和屋顶线（roofline）辅助函数，以及它为本模块写的部分，有三处改动。`matmul_kernel` 接受一个 constexpr `PRECISION`，并把它作为 `input_precision` 传给 `tl.dot`；`matmul` 接受 `precision=` 和 `out=`，使结果可以写进一个更大缓冲区的视图；`matmul_tma_kernel` 及其启动器 `matmul_tma` 是新增的。与 `kernels.py` 一样，`matmul` 的文档字符串给出 Triton 3.9.0 中 NVIDIA 后端的下限：BK 至少为 16（fp32 为 8），BM 和 BN 至少为 1。第二段代码打印 (1) 在不规整形状上，矩阵乘法在 fp32、fp16 和 bf16（经由 fp32）下与 PyTorch 的对照，以及 fp16 与 fp32 累加结果的对比；(2) 用每条边之外的 NaN 检验掩码；(3) TF32 输入的误差；(4) 一个分块的强度、共享内存和累加器寄存器；(5) H100 上 4,096³ 乘积的屋顶线；(6) L2 模型；(7) 为 A100、H100 和 B200 编译的矩阵乘法，涵盖不同的分块、级数和提示；(8) 描述符版 kernel 的运行和编译；以及 (9) 用代价模型做自动调优。这 23 次离线编译各自使用独立的进程，最多四个并行。第 7 部分统计静态 PTX 指令数，包括流水线的预备部分和一份循环体。集体指令需要线程束或线程束组协作，有些指令还受谓词控制。不能从表中直接读出每线程实际执行的指令数或 GPU 耗时。
```python
# GPU Kernels with Triton, Lesson 4: the project's library as this lesson uses it (kernels.py: the compiling and
# roofline helpers and the Lesson 4 section). Triton 3.9.0, PyTorch 2.16.
import os

# Read when triton and NumPy are imported, so they come first: TRITON_INTERPRET=1 runs every kernel on CPU tensors,
# one program at a time, in NumPy.
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")   # keep 3.9's default (multiply-adds fused), silence its warning
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")       # the interpreter's tl.dot is NumPy's matmul: one thread

import base64
import inspect
import json
import re
import subprocess
import sys
import tempfile
import textwrap
from collections import OrderedDict
from types import SimpleNamespace

import torch
import triton
import triton.language as tl

INTERPRET = triton.knobs.runtime.interpret   # read only: setting it would also write os.environ
torch.set_num_threads(1)                     # the references' float sums depend on the thread count


def dot_type(t):
    """The dtype tl.dot's operands are cast to: the tensor's own, except bfloat16 in the interpreter, where
    the interpreter stores bf16 as raw bits; widen to fp32 before passing the operands to NumPy."""
    if t.dtype == torch.bfloat16 and INTERPRET:
        return tl.float32
    return {torch.float16: tl.float16, torch.bfloat16: tl.bfloat16, torch.float32: tl.float32,
            torch.float64: tl.float64}[t.dtype]


# ------------------------------------------------------------------------- compiling for a GPU we do not have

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
    """Compile a @triton.jit kernel for a GPU this machine does not have, in a fresh Python process without
    TRITON_INTERPRET (Lesson 3). signature maps each runtime argument to its type ("*fp16", "i32"); constexprs
    fixes the tl.constexpr arguments and any integer equal to 1 (a unit stride), as Triton's launcher would;
    `aligned` names the integers that are multiples of 16. Pointers are taken to be 16-byte aligned. Check offset
    views first. Returns .asm (each stage's text; the binary as bytes) and .metadata."""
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
    """Instructions in PTX or AMDGCN text whose opcode starts with `mnemonic`. A predicate (@%p1) is skipped."""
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


# -------------------------------------------------------------------------------- speed by arithmetic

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


# ------------------------------------------------------------------------- Lesson 4: matrix multiplication

@triton.jit
def matmul_kernel(a_ptr, b_ptr, c_ptr, M, N, K, stride_am, stride_ak, stride_bk, stride_bn, stride_cm, stride_cn,
                  BM: tl.constexpr, BN: tl.constexpr, BK: tl.constexpr, GROUP_M: tl.constexpr, DOT: tl.constexpr,
                  PRECISION: tl.constexpr):
    # As tutorial 03-matrix-multiplication (without autotuning). C = A @ B, one BM x BN tile of C per program.
    # Grouped ordering: programs walk down GROUP_M rows of tiles before moving right, so tiles of A and B that
    # neighbouring programs share may still be in L2 when they are needed again.
    pid = tl.program_id(0)
    num_pid_m = tl.cdiv(M, BM)
    num_pid_n = tl.cdiv(N, BN)
    num_pid_in_group = GROUP_M * num_pid_n
    group_id = pid // num_pid_in_group
    first_pid_m = group_id * GROUP_M
    group_size_m = min(num_pid_m - first_pid_m, GROUP_M)   # the last group may be shorter
    pid_m = first_pid_m + ((pid % num_pid_in_group) % group_size_m)
    pid_n = (pid % num_pid_in_group) // group_size_m

    # Rows of A and columns of B past the edge wrap round (% M, % N): their loads stay in bounds and need no
    # mask, and the results they produce are never stored. Only K needs a mask, as zeros add nothing to a dot.
    offs_am = (pid_m * BM + tl.arange(0, BM)) % M
    offs_bn = (pid_n * BN + tl.arange(0, BN)) % N
    offs_k = tl.arange(0, BK)
    a_ptrs = a_ptr + offs_am[:, None] * stride_am + offs_k[None, :] * stride_ak
    b_ptrs = b_ptr + offs_k[:, None] * stride_bk + offs_bn[None, :] * stride_bn
    acc = tl.zeros((BM, BN), dtype=tl.float32)             # accumulate in fp32 whatever the inputs
    for k in range(0, tl.cdiv(K, BK)):
        a = tl.load(a_ptrs, mask=offs_k[None, :] < K - k * BK, other=0.0).to(DOT)
        b = tl.load(b_ptrs, mask=offs_k[:, None] < K - k * BK, other=0.0).to(DOT)
        acc = tl.dot(a, b, acc, input_precision=PRECISION)   # tensor cores on a GPU; fp32 inputs: TF32 by default
        a_ptrs += BK * stride_ak
        b_ptrs += BK * stride_bk

    offs_cm = pid_m * BM + tl.arange(0, BM)
    offs_cn = pid_n * BN + tl.arange(0, BN)
    c_ptrs = c_ptr + offs_cm[:, None] * stride_cm + offs_cn[None, :] * stride_cn
    tl.store(c_ptrs, acc.to(c_ptr.dtype.element_ty), mask=(offs_cm[:, None] < M) & (offs_cn[None, :] < N))


def matmul(a, b, BM=64, BN=64, BK=32, group_m=8, precision="tf32", out=None):
    """A @ B with fp32 accumulation. Supply separate non-overlapping output storage. Use power-of-two tiles;
    BK is at least 16 for 16-bit inputs and 8 for fp32 (tl.dot's smallest K in Triton 3.9.0)."""
    (M, K), (K2, N) = a.shape, b.shape
    assert K == K2 and a.dtype == b.dtype and a.device == b.device and min(M, N, K) > 0
    c = torch.empty(M, N, dtype=a.dtype, device=a.device) if out is None else out
    assert c.shape == (M, N) and c.dtype == a.dtype and c.device == a.device
    matmul_kernel[(triton.cdiv(M, BM) * triton.cdiv(N, BN),)](a, b, c, M, N, K, a.stride(0), a.stride(1),
        b.stride(0), b.stride(1), c.stride(0), c.stride(1), BM=BM, BN=BN, BK=BK, GROUP_M=group_m, DOT=dot_type(a), PRECISION=precision)
    return c


def matmul_ref(a, b):
    return (a.float() @ b.float()).to(a.dtype)


def matmul_flops(M, N, K):
    return 2 * M * N * K


def matmul_bytes(M, N, K, elem):
    """The least traffic: read A and B once, write C once."""
    return (M * K + K * N + M * N) * elem


def tile_intensity(BM, BN, elem):
    """FLOPs per byte loaded for one BM x BN tile of C: each step of K loads BM x BK of A and BK x BN of B and
    does 2 BM BN BK FLOPs, so BK cancels."""
    return 2 * BM * BN / ((BM + BN) * elem)


def program_order(num_pid_m, num_pid_n, group_m=1):
    """The (pid_m, pid_n) tile of C each program computes, in launch order, as matmul_kernel maps program ids.
    group_m=1 is row-major order."""
    order = []
    for pid in range(num_pid_m * num_pid_n):
        group_id = pid // (group_m * num_pid_n)
        first = group_id * group_m
        size = min(num_pid_m - first, group_m)
        order.append((first + (pid % (group_m * num_pid_n)) % size, (pid % (group_m * num_pid_n)) // size))
    return order


def tile_loads(num_pid_m, num_pid_n, num_k, group_m=1, cache_tiles=None, wave=None, programs=None):
    """Tiles of A and B read from memory in a simple model of L2. Programs run `wave` at a time in launch order
    (all at once if None) and step through K together; the cache holds the `cache_tiles` tiles used most
    recently (unlimited if None). `programs` stops after the first so many programs. With an unlimited cache
    and one wave it counts the distinct tiles the programs need: for 9 x 9 tiles of C and 9 of K, the first 9
    programs need 90 tiles in row-major order and 54 grouped by 3 (tutorial 03)."""
    order = program_order(num_pid_m, num_pid_n, group_m)[:programs]
    wave = wave or len(order)
    cache, loads = OrderedDict(), 0
    for first in range(0, len(order), wave):
        for k in range(num_k):
            for pid_m, pid_n in order[first:first + wave]:
                for tile in (("A", pid_m, k), ("B", k, pid_n)):
                    if tile in cache:
                        cache.move_to_end(tile)
                    else:
                        loads += 1
                        cache[tile] = True
                        if cache_tiles is not None and len(cache) > cache_tiles:
                            cache.popitem(last=False)   # evict the least recently used tile
    return loads


@triton.jit
def matmul_tma_kernel(a_ptr, b_ptr, c_ptr, M, N, K, BM: tl.constexpr, BN: tl.constexpr, BK: tl.constexpr,
                      GROUP_M: tl.constexpr):
    # The same product through tensor descriptors, as tutorial 09's descriptor kernel without its persistent loop.
    # A descriptor knows the matrix's shape: a load past the edge comes back as zeros and a store past it is
    # dropped, so no masks or wrap-round are needed. On Hopper and Blackwell its copies are TMA instructions.
    pid = tl.program_id(0)
    num_pid_m = tl.cdiv(M, BM)
    num_pid_n = tl.cdiv(N, BN)
    num_pid_in_group = GROUP_M * num_pid_n
    group_id = pid // num_pid_in_group
    first_pid_m = group_id * GROUP_M
    group_size_m = min(num_pid_m - first_pid_m, GROUP_M)
    pid_m = first_pid_m + ((pid % num_pid_in_group) % group_size_m)
    pid_n = (pid % num_pid_in_group) // group_size_m
    a_desc = tl.make_tensor_descriptor(a_ptr, shape=[M, K], strides=[K, 1], block_shape=[BM, BK])
    b_desc = tl.make_tensor_descriptor(b_ptr, shape=[K, N], strides=[N, 1], block_shape=[BK, BN])
    c_desc = tl.make_tensor_descriptor(c_ptr, shape=[M, N], strides=[N, 1], block_shape=[BM, BN])
    acc = tl.zeros((BM, BN), dtype=tl.float32)
    for k in range(0, tl.cdiv(K, BK)):
        a = a_desc.load([pid_m * BM, k * BK])
        b = b_desc.load([k * BK, pid_n * BN])
        acc = tl.dot(a, b, acc)
    c_desc.store([pid_m * BM, pid_n * BN], acc.to(c_ptr.dtype.element_ty))


def matmul_tma(a, b, BM=64, BN=64, BK=32, group_m=8):
    """A @ B through tensor descriptors, for fp16 or fp32 inputs. Rows must be 16-byte aligned (K and N multiples
    of 8 in fp16), and on a GPU the descriptors built in the kernel need global scratch memory, which Triton
    asks the allocator for."""
    (M, K), (K2, N) = a.shape, b.shape
    assert K == K2 and a.dtype == b.dtype and a.device == b.device and a.is_contiguous() and b.is_contiguous()
    assert all(x.data_ptr() % 16 == 0 and x.shape[1] * x.element_size() % 16 == 0 for x in (a, b)), "rows must be 16-byte aligned"
    c = torch.empty(M, N, dtype=a.dtype, device=a.device)
    triton.set_allocator(lambda size, alignment, stream: torch.empty(size, dtype=torch.int8, device=a.device))
    grid = (triton.cdiv(M, BM) * triton.cdiv(N, BN),)
    matmul_tma_kernel[grid](a, b, c, M, N, K, BM=BM, BN=BN, BK=BK, GROUP_M=group_m)
    return c
```
```python
from concurrent.futures import ThreadPoolExecutor

cdiv = triton.cdiv


def rel_err(out, ref):
    """max |out - ref| / max |ref|, or absolute error at zero scale. Reject NaNs."""
    diff, scale = (out.double() - ref.double()).abs().max(), ref.double().abs().max()
    return (diff / scale if scale else diff).item() if torch.isfinite(diff) else float("inf")


print("1. The matmul against PyTorch, tiles 64 x 64 x 32: max |error| / max |reference|")
torch.manual_seed(0)
SHAPES = [(150, 70, 90), (1, 33, 17), (300, 200, 250), (128, 16, 512)]   # (M, K, N); the last has a partial K tile
TOL = {torch.float32: 1e-5, torch.float16: 2 ** -10, torch.bfloat16: 2 ** -7}   # empirical thresholds for these tests
for dtype in (torch.float32, torch.float16, torch.bfloat16):
    errs, same = [], 0
    for M, K, N in SHAPES:
        a, b = torch.randn(M, K).to(dtype), torch.randn(K, N).to(dtype)
        out, ref = matmul(a, b), matmul_ref(a, b)
        errs.append(rel_err(out, ref))
        same += (out == ref).sum().item()
    total = sum(M * N for M, K, N in SHAPES)
    print(f"   {str(dtype)[6:]:9s} worst {max(errs):.1e}, within {TOL[dtype]:.1e}: {max(errs) <= TOL[dtype]}; "
          f"{same / total:.1%} of {total:,} outputs identical to the reference")
a, b = torch.randn(200, 300, dtype=torch.float16), torch.randn(300, 100, dtype=torch.float16)
print("   grouped and row-major order give identical results:", torch.equal(matmul(a, b, group_m=8), matmul(a, b, group_m=1)))
print("   a transposed (strided) input, within 2^-10:", rel_err(matmul(a.t().contiguous().t(), b), matmul_ref(a, b)) <= 2 ** -10)
g = torch.Generator().manual_seed(2)
x, y = torch.randn(1000, 4096, generator=g).half(), torch.randn(1000, 4096, generator=g).half()
p = x.float() * y.float()                      # exact: the product of two fp16 numbers fits in fp32
exact = p.double().sum(1)
s16, s32 = torch.zeros(1000, dtype=torch.float16), torch.zeros(1000)
for k in range(4096):                          # 1,000 dot products of length 4,096, one product at a time
    s16 = (s16.float() + p[:, k]).half()       # the running sum rounded to fp16 after every addition
    s32 = s32 + p[:, k]
print(f"   running sum of 4,096 products: in fp16 {rel_err(s16, exact):.1e}, in fp32 {rel_err(s32, exact):.1e}")

print("\n2. Masks, tested with NaN in the memory past every edge (M 150, K 70, N 90)")


def poisoned(rows, cols, dtype, pad=8):
    """A rows x cols view into a larger buffer whose extra rows and columns hold NaN."""
    big = torch.full((rows + pad, cols + pad), float("nan"), dtype=dtype)
    view = big[:rows, :cols]
    view.copy_(torch.randn(rows, cols))
    return big, view


for dtype in (torch.float32, torch.float16):
    (_, a), (_, b) = poisoned(150, 70, dtype), poisoned(70, 90, dtype)
    c_big = torch.full((158, 98), float("nan"), dtype=dtype)
    c = c_big[:150, :90]
    matmul(a, b, out=c)
    outside = torch.ones_like(c_big, dtype=torch.bool)
    outside[:150, :90] = False
    print(f"   {str(dtype)[6:]:8s} no NaN in C: {not c.isnan().any().item()}; equal to the unpadded result: "
          f"{torch.equal(c, matmul(a.contiguous(), b.contiguous()))}; every element outside C still NaN: "
          f"{c_big[outside].isnan().all().item()}")
(_, a), (_, b) = poisoned(150, 70, torch.float32), poisoned(70, 90, torch.float32)
c = torch.empty(150, 90)
matmul_kernel[(cdiv(150, 64) * cdiv(90, 64),)](a, b, c, 150, 90, 78, a.stride(0), a.stride(1), b.stride(0), b.stride(1),
                                                c.stride(0), c.stride(1), BM=64, BN=64, BK=32, GROUP_M=8,
                                                DOT=tl.float32, PRECISION="tf32")
print(f"   told K = 78, the kernel reads 8 poisoned columns and rows: {c.isnan().float().mean().item():.0%} of C is NaN")

print("\n3. fp32 inputs: the error that rounding them to TF32 alone causes (256 x 4,096 times 4,096 x 256)")


def tf32(x, nearest):
    """x with fp32's sign and exponent and the top 10 of its 23 mantissa bits: truncated, as the tensor cores
    read an fp32 operand, or rounded to nearest with ties away from zero, as cvt.rna.tf32.f32 does."""
    bits = x.contiguous().view(torch.int32)
    if nearest:
        bits = bits + 0x1000          # half of the 13 bits dropped
    return (bits & -0x2000).view(torch.float32)


g = torch.Generator().manual_seed(1)
a, b = torch.randn(256, 4096, generator=g), torch.randn(4096, 256, generator=g)
exact = a.double() @ b.double()
a_big, b_big = tf32(a, True), tf32(b, True)   # tf32x3: big parts rounded, remainders read as TF32 (truncated)
small = tf32(a - a_big, False).double() @ b_big.double() + a_big.double() @ tf32(b - b_big, False).double()
for label, c in (("fp32, as the interpreter and PyTorch compute", a @ b),
                 ("tf32, inputs truncated (the default)", tf32(a, False).double() @ tf32(b, False).double()),
                 ("tf32, inputs rounded to nearest", a_big.double() @ b_big.double()),
                 ("tf32x3, three products", a_big.double() @ b_big.double() + small)):
    print(f"   {label:46s} {rel_err(c, exact):.1e}")
print("   PyTorch's float32 matmul precision by default:", torch.get_float32_matmul_precision(),
      "(no TF32 unless asked)")

print("\n4. One tile, fp16 inputs, fp32 accumulator")
print("   BM x BN x BK    FLOP/byte  bytes per stage  accumulator registers per thread (4 warps, 8 warps)")
for BM, BN, BK in ((16, 16, 16), (64, 64, 32), (128, 128, 64), (128, 256, 64), (256, 256, 64)):
    print(f"   {BM:3d} x {BN:3d} x {BK:2d}  {tile_intensity(BM, BN, 2):9.1f}  {(BM * BK + BK * BN) * 2:15,d}"
          f"  {BM * BN // (32 * 4):4d}, {BM * BN // (32 * 8):4d}")

print("\n5. A 4,096^3 fp16 product on an H100 (3.35 TB/s, 989 TFLOP/s)")
n = 4096
flops = matmul_flops(n, n, n)
r = roofline(matmul_bytes(n, n, n, 2), flops)
print(f"   {flops:,} FLOPs: {r['compute_s'] * 1e6:.1f} us at the compute bound")
print(f"   least traffic {matmul_bytes(n, n, n, 2):,} bytes: {r['memory_s'] * 1e6:.1f} us; intensity "
      f"{r['intensity']:,.0f} FLOP/byte: {r['bound']}-bound")
for BM in (64, 128, 256):
    loads = cdiv(n, BM) ** 2 * cdiv(n, 64) * (BM * 64 + 64 * BM) * 2     # BK = 64
    rt = roofline(loads, flops)
    print(f"   {BM} x {BM} tiles, every tile load from HBM: {loads:,} bytes, {rt['memory_s'] * 1e6:.0f} us, "
          f"{rt['intensity']:.0f} FLOP/byte, {rt['bound']}-bound")

print("\n6. Tile loads in the L2 model (a tile of A or B counts as one load)")
print(f"   tutorial: first 9 programs of 9 x 9 tiles, 9 steps of K: row-major {tile_loads(9, 9, 9, 1, programs=9)}, "
      f"grouped by 3 {tile_loads(9, 9, 9, 3, programs=9)}")
for cache, wave in ((64, 9), (200, 9), (64, 27)):
    print(f"   all 81 programs, {wave} at a time, L2 of {cache} tiles: row-major {tile_loads(9, 9, 9, 1, cache, wave)}, "
          f"grouped by 3 {tile_loads(9, 9, 9, 3, cache, wave)} (at least {18 * 9}, at most {2 * 81 * 9})")
for n, BK, cache in ((4096, 64, 3200), (8192, 128, 1600)):
    g_ = cdiv(n, 128)
    row, grp = (tile_loads(g_, g_, cdiv(n, BK), gm, cache, 132) for gm in (1, 8))
    tile = 128 * BK * 2
    print(f"   {n:,}^3, 128 x 128 x {BK} tiles, 132 at a time, L2 of {cache:,} tiles (50 MiB): row-major {row:,}, "
          f"grouped by 8 {grp:,}, least {2 * g_ * cdiv(n, BK):,}; {row * tile / 1e9:.2f} against {grp * tile / 1e9:.2f} GB")

print("\n7. The compiled matmul, fp16 unless stated, hinted as a launch would hint it")
SIG = {"a_ptr": "*fp16", "b_ptr": "*fp16", "c_ptr": "*fp16", "M": "i32", "N": "i32", "K": "i32",
       "stride_am": "i32", "stride_ak": "i32", "stride_bk": "i32", "stride_bn": "i32", "stride_cm": "i32",
       "stride_cn": "i32"}
HINTS = {"all": ("M", "N", "K", "stride_am", "stride_bk", "stride_cm"),   # integers that are multiples of 16
         "K not a multiple of 16": ("M", "N", "stride_bk", "stride_cm"),
         "K not a multiple of 16, A's rows padded": ("M", "N", "stride_am", "stride_bk", "stride_cm"), "none": ()}
MMA = ("mma.sync", "wgmma.mma_async", "tcgen05.mma")
COUNT = MMA + ("ldmatrix", "cp.async.cg", "ld.global", "fma.rn.f32", "tcgen05.alloc", "tcgen05.ld")


def build(job):
    target, BM, BN, BK, warps, stages, dtype, precision, hints = job
    sig = {k: v.replace("fp16", dtype) for k, v in SIG.items()}
    consts = dict(BM=BM, BN=BN, BK=BK, GROUP_M=8, DOT=tl.float16 if dtype == "fp16" else tl.float32,
                  PRECISION=precision)
    if hints != "none":
        consts.update(stride_ak=1, stride_bn=1, stride_cn=1)   # unit strides, fixed at launch
    compiled = compile_for(matmul_kernel, target, sig, consts, num_warps=warps, num_stages=stages,
                           aligned=HINTS[hints])
    return compiled, compiled_facts(compiled, COUNT)


JOBS = [(t, 128, 128, 64, 8, s, "fp16", "tf32", "all") for t in ("sm_80", "sm_90", "sm_100") for s in (2, 3, 4)]
JOBS += [(t, 128, 256, 64, 4, 3, "fp16", "tf32", "all") for t in ("sm_80", "sm_90", "sm_100")]
JOBS += [("sm_80", 128, 256, 64, 8, 3, "fp16", "tf32", "all"), ("sm_90", 128, 256, 64, 8, 5, "fp16", "tf32", "all")]
JOBS += [("sm_80", 128, 128, 64, 8, 3, "fp16", "tf32", h) for h in ("K not a multiple of 16",
                                                                    "K not a multiple of 16, A's rows padded", "none")]
JOBS += [("sm_80", 64, 64, 32, 4, 3, "fp32", p, "all") for p in ("tf32", "tf32x3", "ieee")]
with ThreadPoolExecutor(4) as pool:            # each compile runs in its own process, four at a time
    BUILT = dict(zip(JOBS, pool.map(build, JOBS)))


def opcode(ptx, prefix):
    """The full opcode of the first instruction that starts with prefix (a predicate @%p1 skipped)."""
    for line in ptx.splitlines():
        words = [w for w in line.split() if not w.startswith("@")]
        if words and words[0].startswith(prefix):
            return words[0]


print("   target  BM x BN x BK  warps stages  regs  spill  shared   per thread")
for job, (compiled, f) in BUILT.items():
    target, BM, BN, BK, warps, stages, dtype, precision, hints = job
    c = f["count"]
    mma = next((m for m in MMA if c[m]), "fma.rn.f32")
    loads = f"{c['cp.async.cg']} cp.async" if c["cp.async.cg"] else ""
    loads += (", " if loads and c["ld.global"] else "") + (f"{c['ld.global']} ld.global" if c["ld.global"] else "")
    note = ("" if dtype == "fp16" else f"; fp32, {precision}") + ("" if hints == "all" else f"; hints: {hints}")
    print(f"   {target:6s}  {BM:3d} x {BN:3d} x {BK:2d}  {warps:5d} {stages:6d}  {f['registers']:4d}  {f['spill_bytes']:5d}"
          f"  {f['shared']:7,d}  {c[mma]} {mma}, {loads}{note}")
for target in ("sm_80", "sm_90", "sm_100"):
    ptx = BUILT[(target, 128, 128, 64, 8, 3, "fp16", "tf32", "all")][0].asm["ptx"]
    print(f"   {target}: {opcode(ptx, MMA)}")
ptx80 = BUILT[("sm_80", 128, 128, 64, 8, 3, "fp16", "tf32", "all")][0].asm["ptx"]
print(f"   sm_80 copies: {opcode(ptx80, 'cp.async.cg')} and {opcode(ptx80, 'ldmatrix')}")
f5 = BUILT[("sm_90", 128, 256, 64, 8, 5, "fp16", "tf32", "all")][1]
print(f"   sm_90, 128 x 256 x 64 in 5 stages compiles, asking for {f5['shared']:,} bytes: more than the H100's 232,448 "
      f"by {f5['shared'] - 232_448:,}")
f100 = BUILT[("sm_100", 128, 128, 64, 8, 3, "fp16", "tf32", "all")][1]["count"]
print(f"   sm_100 accumulator in tensor memory: {f100['tcgen05.alloc']} tcgen05.alloc, {f100['tcgen05.ld']} tcgen05.ld")
for p in ("tf32", "tf32x3", "ieee"):
    ptx = BUILT[("sm_80", 64, 64, 32, 4, 3, "fp32", p, "all")][0].asm["ptx"]
    print(f"   fp32 on sm_80, {p:6s}: {count_instructions(ptx, 'mma.sync'):3d} mma.sync, "
          f"{count_instructions(ptx, 'cvt.rna.tf32.f32'):2d} cvt.rna.tf32.f32, "
          f"{count_instructions(ptx, 'fma.rn.f32'):4d} fma.rn.f32; {opcode(ptx, ('mma.sync', 'fma.rn.f32'))}")

print("\n8. Tensor descriptors: matmul_tma_kernel")
torch.manual_seed(0)
a, b = torch.randn(150, 72, dtype=torch.float16), torch.randn(72, 88, dtype=torch.float16)
out = matmul_tma(a, b)
print(f"   fp16 150 x 72 @ 72 x 88, no masks: error {rel_err(out, matmul_ref(a, b)):.1e}; identical to matmul_kernel's "
      f"result: {torch.equal(out, matmul(a, b))}")
try:
    matmul_tma(torch.randn(64, 70, dtype=torch.float16), torch.randn(70, 64, dtype=torch.float16))
except Exception as e:
    print(f"   K = 70 in fp16 (140-byte rows): {type(e).__name__}: {str(e).splitlines()[-1][:60]}")
TSIG = {"a_ptr": "*fp16", "b_ptr": "*fp16", "c_ptr": "*fp16", "M": "i32", "N": "i32", "K": "i32"}
TCOUNT = ("cp.async.bulk.tensor.2d.shared::cta.global", "cp.async.bulk.tensor.2d.global.shared", "tensormap.replace",
          "cp.async.cg") + MMA


def build_tma(target):
    compiled = compile_for(matmul_tma_kernel, target, TSIG, dict(BM=128, BN=128, BK=64, GROUP_M=8), num_warps=8,
                           num_stages=3, aligned=("M", "N", "K"))
    return compiled, compiled_facts(compiled, TCOUNT)


with ThreadPoolExecutor(3) as pool:
    TMA = dict(zip(("sm_80", "sm_90", "sm_100"), pool.map(build_tma, ("sm_80", "sm_90", "sm_100"))))
for target, (compiled, f) in TMA.items():
    c = f["count"]
    mma = next(m for m in MMA if c[m])
    print(f"   {target:6s} 128 x 128 x 64, 8 warps, 3 stages: TMA loads {c[TCOUNT[0]]}, stores {c[TCOUNT[1]]}, "
          f"{c['tensormap.replace']} tensormap.replace, {c['cp.async.cg']} cp.async, {c[mma]} {mma}; "
          f"{f['registers']} registers, {f['shared']:,} bytes shared, {compiled.metadata.global_scratch_size} of scratch")

print("\n9. Autotuning with a lower bound on the time in place of the GPU's clock")
H100_SHARED = 232_448   # bytes of shared memory one program may use on an H100 (opt-in)


def shared_bytes(BM, BN, BK, stages, elem, target="sm_90"):
    """Shared memory the compiled matmul asks for (part 7): stages - 1 buffers of the A and B tiles on sm_80,
    `stages` buffers on sm_90, where wgmma reads its operands from shared memory while it runs."""
    assert stages >= 2
    return (stages - (target == "sm_80")) * (BM * BK + BK * BN) * elem


CONFIGS = [   # tutorial 03's list for NVIDIA GPUs, with BLOCK_SIZE_M renamed BM and so on
    triton.Config(dict(BM=bm, BN=bn, BK=bk, GROUP_M=8), num_stages=s, num_warps=w) for bm, bn, bk, s, w in (
        (128, 256, 64, 3, 8), (64, 256, 32, 4, 4), (128, 128, 32, 4, 4), (128, 64, 32, 4, 4), (64, 128, 32, 4, 4),
        (128, 32, 32, 4, 4), (64, 32, 32, 5, 2), (32, 64, 32, 5, 2), (128, 256, 128, 3, 8), (256, 128, 128, 3, 8),
        (256, 64, 128, 4, 4), (64, 256, 128, 4, 4), (128, 128, 128, 4, 4), (128, 64, 64, 4, 4), (64, 128, 64, 4, 4),
        (128, 32, 64, 4, 4))]
LOG = {"pruned": [], "ran": []}


def prune(configs, named_args, **kwargs):
    """early_config_prune: drop what cannot run well on an H100, too much shared memory (OutOfResources at
    launch) or an fp32 accumulator of 256 or more registers per thread (it spills, part 7)."""
    elem = named_args["a_ptr"].element_size()
    keep = [c for c in configs if shared_bytes(c.kwargs["BM"], c.kwargs["BN"], c.kwargs["BK"], c.num_stages, elem)
            <= H100_SHARED and c.kwargs["BM"] * c.kwargs["BN"] // (32 * c.num_warps) < 256]
    LOG["pruned"].append((len(configs), len(keep)))
    return keep


def model_time(M, N, K, BM, BN, BK, **meta):
    """perf_model: a lower bound on the seconds an H100 needs, the FLOPs the tiles do (padding included) at the
    tensor-core rate of the SMs the grid can fill, a program running on one SM, or the least traffic, whichever
    is longer. fp32 inputs run as TF32, at half the fp16 rate."""
    elem = meta["a_ptr"].element_size()
    programs = cdiv(M, BM) * cdiv(N, BN)
    flops = 2 * programs * BM * BN * cdiv(K, BK) * BK
    rate = GPUS["H100"]["flops"] / (2 if elem == 4 else 1) * min(programs, 132) / 132
    return max(flops / rate, matmul_bytes(M, N, K, elem) / GPUS["H100"]["bandwidth"])


SEEN = {}


def remember(kwargs, reset_only=False):   # the autotuner calls this before each run, with the config's values
    SEEN.update(kwargs)


def model_bench(kernel_call, quantiles):
    kernel_call()                         # runs the config in the interpreter
    t = model_time(**SEEN)
    a, b, c = SEEN["a_ptr"], SEEN["b_ptr"], SEEN["c_ptr"]
    ok = rel_err(c, matmul_ref(a, b)) <= TOL[a.dtype]
    LOG["ran"].append((SEEN["BM"], SEEN["BN"], SEEN["BK"], SEEN["num_stages"], SEEN["num_warps"], t, ok))
    return [t, t, t]                      # the median, 20th and 80th percentiles that a timer would return


tuned_kernel = triton.autotune(CONFIGS, key=["M", "N", "K"], do_bench=model_bench, pre_hook=remember,
                               prune_configs_by={"early_config_prune": prune, "perf_model": model_time,
                                                 "top_k": 3})(matmul_kernel)


def matmul_tuned(a, b):
    (M, K), (_, N) = a.shape, b.shape
    c = torch.empty(M, N, dtype=a.dtype)
    grid = lambda meta: (cdiv(M, meta["BM"]) * cdiv(N, meta["BN"]),)
    tuned_kernel[grid](a, b, c, M, N, K, a.stride(0), a.stride(1), b.stride(0), b.stride(1), c.stride(0), c.stride(1),
                       DOT=dot_type(a), PRECISION="tf32")
    return c


def cfg(c):
    return f"{c.kwargs['BM']} x {c.kwargs['BN']} x {c.kwargs['BK']}, {c.num_stages} stages, {c.num_warps} warps"


torch.manual_seed(0)
for label, dtype in (("first call", torch.float16), ("same key", torch.float16), ("fp32 inputs, a new key", torch.float32)):
    LOG["pruned"].clear()
    LOG["ran"].clear()
    a, b = torch.randn(256, 256).to(dtype), torch.randn(256, 256).to(dtype)
    c = matmul_tuned(a, b)
    ok = rel_err(c, matmul_ref(a, b)) <= TOL[dtype]
    pruned = f"pruned {LOG['pruned'][0][0]} configs to {LOG['pruned'][0][1]}, " if LOG["pruned"] else ""
    print(f"   {label}, 256^3 {str(dtype)[6:]}: {pruned}ran {len(LOG['ran'])}; chose {cfg(tuned_kernel.best_config)}; "
          f"result correct: {ok}")
    for bm, bn, bk, s, w, t, ok in LOG["ran"]:
        print(f"      ran {bm} x {bn} x {bk}, {s} stages, {w} warps: at least {t * 1e6:.3f} us; correct: {ok}")
print("   cached keys:", list(tuned_kernel.cache))
fp16 = torch.empty(1, dtype=torch.float16)
for c in CONFIGS:
    if c not in prune(CONFIGS, {"a_ptr": fp16}):
        k = c.kwargs
        print(f"   dropped for fp16: {cfg(c)}: {shared_bytes(k['BM'], k['BN'], k['BK'], c.num_stages, 2):,} bytes, "
              f"{k['BM'] * k['BN'] // (32 * c.num_warps)} accumulator registers")
```
```output
1. The matmul against PyTorch, tiles 64 x 64 x 32: max |error| / max |reference|
   float32   worst 6.7e-07, within 1.0e-05: True; 49.6% of 154,053 outputs identical to the reference
   float16   worst 4.6e-04, within 9.8e-04: True; 99.9% of 154,053 outputs identical to the reference
   bfloat16  worst 7.3e-03, within 7.8e-03: True; 49.9% of 154,053 outputs identical to the reference
   grouped and row-major order give identical results: True
   a transposed (strided) input, within 2^-10: True
   running sum of 4,096 products: in fp16 1.6e-02, in fp32 1.7e-06

2. Masks, tested with NaN in the memory past every edge (M 150, K 70, N 90)
   float32  no NaN in C: True; equal to the unpadded result: True; every element outside C still NaN: True
   float16  no NaN in C: True; equal to the unpadded result: True; every element outside C still NaN: True
   told K = 78, the kernel reads 8 poisoned columns and rows: 100% of C is NaN

3. fp32 inputs: the error that rounding them to TF32 alone causes (256 x 4,096 times 4,096 x 256)
   fp32, as the interpreter and PyTorch compute   3.8e-07
   tf32, inputs truncated (the default)           7.8e-04
   tf32, inputs rounded to nearest                3.0e-04
   tf32x3, three products                         7.4e-08
   PyTorch's float32 matmul precision by default: highest (no TF32 unless asked)

4. One tile, fp16 inputs, fp32 accumulator
   BM x BN x BK    FLOP/byte  bytes per stage  accumulator registers per thread (4 warps, 8 warps)
    16 x  16 x 16        8.0            1,024     2,    1
    64 x  64 x 32       32.0            8,192    32,   16
   128 x 128 x 64       64.0           32,768   128,   64
   128 x 256 x 64       85.3           49,152   256,  128
   256 x 256 x 64      128.0           65,536   512,  256

5. A 4,096^3 fp16 product on an H100 (3.35 TB/s, 989 TFLOP/s)
   137,438,953,472 FLOPs: 139.0 us at the compute bound
   least traffic 100,663,296 bytes: 30.0 us; intensity 1,365 FLOP/byte: compute-bound
   64 x 64 tiles, every tile load from HBM: 4,294,967,296 bytes, 1282 us, 32 FLOP/byte, memory-bound
   128 x 128 tiles, every tile load from HBM: 2,147,483,648 bytes, 641 us, 64 FLOP/byte, memory-bound
   256 x 256 tiles, every tile load from HBM: 1,073,741,824 bytes, 321 us, 128 FLOP/byte, memory-bound

6. Tile loads in the L2 model (a tile of A or B counts as one load)
   tutorial: first 9 programs of 9 x 9 tiles, 9 steps of K: row-major 90, grouped by 3 54
   all 81 programs, 9 at a time, L2 of 64 tiles: row-major 810, grouped by 3 324 (at least 162, at most 1458)
   all 81 programs, 9 at a time, L2 of 200 tiles: row-major 162, grouped by 3 162 (at least 162, at most 1458)
   all 81 programs, 27 at a time, L2 of 64 tiles: row-major 324, grouped by 3 324 (at least 162, at most 1458)
   4,096^3, 128 x 128 x 64 tiles, 132 at a time, L2 of 3,200 tiles (50 MiB): row-major 4,096, grouped by 8 4,096, least 4,096; 0.07 against 0.07 GB
   8,192^3, 128 x 128 x 128 tiles, 132 at a time, L2 of 1,600 tiles (50 MiB): row-major 133,147, grouped by 8 44,221, least 8,192; 4.36 against 1.45 GB

7. The compiled matmul, fp16 unless stated, hinted as a launch would hint it
   target  BM x BN x BK  warps stages  regs  spill  shared   per thread
   sm_80   128 x 128 x 64      8      2   184      0   32,768  64 mma.sync, 16 cp.async
   sm_80   128 x 128 x 64      8      3   185      0   65,536  64 mma.sync, 24 cp.async
   sm_80   128 x 128 x 64      8      4   185      0   98,304  64 mma.sync, 32 cp.async
   sm_90   128 x 128 x 64      8      2   118      0   65,536  4 wgmma.mma_async, 16 cp.async
   sm_90   128 x 128 x 64      8      3   124      0   98,304  4 wgmma.mma_async, 24 cp.async
   sm_90   128 x 128 x 64      8      4   124      0  131,072  4 wgmma.mma_async, 32 cp.async
   sm_100  128 x 128 x 64      8      2    98      0   65,552  8 tcgen05.mma, 24 cp.async
   sm_100  128 x 128 x 64      8      3    98      0   98,320  8 tcgen05.mma, 32 cp.async
   sm_100  128 x 128 x 64      8      4    98      0  131,088  8 tcgen05.mma, 40 cp.async
   sm_80   128 x 256 x 64      4      3   255   1584   98,304  256 mma.sync, 72 cp.async
   sm_90   128 x 256 x 64      4      3   255    816  147,456  8 wgmma.mma_async, 72 cp.async
   sm_100  128 x 256 x 64      4      3   230      0  147,472  8 tcgen05.mma, 96 cp.async
   sm_80   128 x 256 x 64      8      3   239      0   98,304  128 mma.sync, 36 cp.async
   sm_90   128 x 256 x 64      8      5   210      0  245,760  4 wgmma.mma_async, 60 cp.async
   sm_80   128 x 128 x 64      8      3   218      0   49,152  64 mma.sync, 12 cp.async, 32 ld.global; hints: K not a multiple of 16
   sm_80   128 x 128 x 64      8      3   168      0   49,152  64 mma.sync, 12 cp.async, 32 ld.global; hints: K not a multiple of 16, A's rows padded
   sm_80   128 x 128 x 64      8      3   255      0   32,768  64 mma.sync, 64 ld.global; hints: none
   sm_80    64 x  64 x 32      4      3   124      0   32,768  32 mma.sync, 24 cp.async; fp32, tf32
   sm_80    64 x  64 x 32      4      3   167      0   32,768  96 mma.sync, 24 cp.async; fp32, tf32x3
   sm_80    64 x  64 x 32      4      3   210      0   32,768  1024 fma.rn.f32, 24 cp.async; fp32, ieee
   sm_80: mma.sync.aligned.m16n8k16.row.col.f32.f16.f16.f32
   sm_90: wgmma.mma_async.sync.aligned.m64n128k16.f32.f16.f16
   sm_100: tcgen05.mma.cta_group::1.kind::f16
   sm_80 copies: cp.async.cg.shared.global and ldmatrix.sync.aligned.m8n8.x4.shared.b16
   sm_90, 128 x 256 x 64 in 5 stages compiles, asking for 245,760 bytes: more than the H100's 232,448 by 13,312
   sm_100 accumulator in tensor memory: 1 tcgen05.alloc, 1 tcgen05.ld
   fp32 on sm_80, tf32  :  32 mma.sync,  0 cvt.rna.tf32.f32,    0 fma.rn.f32; mma.sync.aligned.m16n8k8.row.col.f32.tf32.tf32.f32
   fp32 on sm_80, tf32x3:  96 mma.sync, 80 cvt.rna.tf32.f32,    0 fma.rn.f32; mma.sync.aligned.m16n8k8.row.col.f32.tf32.tf32.f32
   fp32 on sm_80, ieee  :   0 mma.sync,  0 cvt.rna.tf32.f32, 1024 fma.rn.f32; fma.rn.f32

8. Tensor descriptors: matmul_tma_kernel
   fp16 150 x 72 @ 72 x 88, no masks: error 5.7e-05; identical to matmul_kernel's result: True
   K = 70 in fp16 (140-byte rows): AssertionError: rows must be 16-byte aligned
   sm_80  128 x 128 x 64, 8 warps, 3 stages: TMA loads 0, stores 0, 0 tensormap.replace, 24 cp.async, 64 mma.sync; 182 registers, 65,536 bytes shared, 0 of scratch
   sm_90  128 x 128 x 64, 8 warps, 3 stages: TMA loads 6, stores 1, 33 tensormap.replace, 0 cp.async, 4 wgmma.mma_async; 90 registers, 98,328 bytes shared, 384 of scratch
   sm_100 128 x 128 x 64, 8 warps, 3 stages: TMA loads 8, stores 1, 33 tensormap.replace, 0 cp.async, 8 tcgen05.mma; 71 registers, 98,352 bytes shared, 384 of scratch

9. Autotuning with a lower bound on the time in place of the GPU's clock
   first call, 256^3 float16: pruned 16 configs to 11, ran 3; chose 64 x 32 x 32, 5 stages, 2 warps; result correct: True
      ran 64 x 32 x 32, 5 stages, 2 warps: at least 0.140 us; correct: True
      ran 32 x 64 x 32, 5 stages, 2 warps: at least 0.140 us; correct: True
      ran 128 x 32 x 32, 4 stages, 4 warps: at least 0.280 us; correct: True
   same key, 256^3 float16: ran 0; chose 64 x 32 x 32, 5 stages, 2 warps; result correct: True
   fp32 inputs, a new key, 256^3 float32: pruned 16 configs to 10, ran 3; chose 64 x 32 x 32, 5 stages, 2 warps; result correct: True
      ran 64 x 32 x 32, 5 stages, 2 warps: at least 0.280 us; correct: True
      ran 32 x 64 x 32, 5 stages, 2 warps: at least 0.280 us; correct: True
      ran 128 x 32 x 32, 4 stages, 4 warps: at least 0.560 us; correct: True
   cached keys: [(256, 256, 256, 'torch.float16', 'torch.float16', 'torch.float16'), (256, 256, 256, 'torch.float32', 'torch.float32', 'torch.float32')]
   dropped for fp16: 128 x 256 x 128, 3 stages, 8 warps: 294,912 bytes, 128 accumulator registers
   dropped for fp16: 256 x 128 x 128, 3 stages, 8 warps: 294,912 bytes, 128 accumulator registers
   dropped for fp16: 256 x 64 x 128, 4 stages, 4 warps: 327,680 bytes, 128 accumulator registers
   dropped for fp16: 64 x 256 x 128, 4 stages, 4 warps: 327,680 bytes, 128 accumulator registers
   dropped for fp16: 128 x 128 x 128, 4 stages, 4 warps: 262,144 bytes, 128 accumulator registers
```
:::

解释器的检验指标是两个最大值之比，不是逐元素相对误差的最大值。fp32 最差的比值是 $6.7\times10^{-7}$，与求和顺序不同带来的误差相符。fp16 为 $4.6\times10^{-4}$（阈值 $2^{-10}$），99.9% 的输出完全相同。bf16 为 $7.3\times10^{-3}$（阈值 $2^{-7}$），但只有 49.9% 完全相同。转成 bf16 时，解释器做截断，PyTorch 做舍入（模块 11）。NaN 测试检测到了故意制造的越界读取。对于对齐的 128 × 128 × 64 分块，表中共享内存用量在 `sm_80` 上为 $(S-1)\times32{,}768$ 字节，在 `sm_90` 和 `sm_100` 上为 $S\times32{,}768$ 字节（后者再加 16 字节）。在 GPU 上先检查结果，再用 `triton.testing.do_bench` 与 `torch.matmul` 对比计时（模块 9）。示例按这组 fp16 输出的量级设定容差，线程束数量取启动器默认值。可把实测时间与 H100 SXM 上 4,096³ 乘积的理想计算时间 139.0 µs 作比较。

```python norun
# On a GPU: TRITON_INTERPRET=0 python bench.py, with the compute block's first block above this code.
a = torch.randn(4096, 4096, device="cuda", dtype=torch.float16)
b = torch.randn(4096, 4096, device="cuda", dtype=torch.float16)
torch.testing.assert_close(matmul(a, b, 128, 128, 64), torch.matmul(a, b), atol=1e-2, rtol=2 ** -10)
for name, fn in (("torch.matmul", lambda: torch.matmul(a, b)),
                 ("Triton, 128 x 128 x 64", lambda: matmul(a, b, 128, 128, 64))):
    ms = triton.testing.do_bench(fn, return_mode="median")        # after warm-up, in milliseconds
    print(f"{name}: {ms * 1e3:.0f} us, {2 * 4096**3 / (ms * 1e-3) / 1e12:.0f} TFLOP/s")
```

## 本站相关内容 {#elsewhere}

[AI 系统，模块 5](../ai-systems/module_05_ZH.html#tiling) 推导分块为什么能减少矩阵乘积的流量，[它的模块 4](../ai-systems/module_04_ZH.html#execution) 描述上面编译后的代码所用的 SM、线程束、共享内存和张量核心；[它的模块 6](../ai-systems/module_06_ZH.html#timers) 讲解如何诚实地为 kernel 计时，GPU 上的自动调优有赖于此。[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#roofline) 解释屋顶线模型和脊点，[它的模块 19](../ai-maths/module_19_ZH.html#formats) 解释 fp16、bf16 和 fp32 格式。[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels) 在 autocast 下以 bf16 运行模型的矩阵乘积，[基础模型与预训练，模块 17](../llm/module_17_ZH.html#mlp-attention) 构建门控 MLP 和分组查询注意力，这些乘积所乘的正是它们的权重。在本系列中，模块 3 一般性地讲解如何读编译后的代码和计算占用率；模块 6 逐块计算输出层的乘积和损失，使 logits 从不被完整保存；模块 7 和 8 在 FlashAttention 中使用 `tl.dot`；模块 9 在 GPU 上测量 kernel 和自动调优；模块 11 用缩放因子做 FP8 矩阵乘法。

## 练习 {#exercises}

:::: exercise 手工检查一个配置 {#ex-4-1} ★
教程 03 列出了 64 × 256 × 32 的分块、4 级、4 个线程束的配置。对 fp16 输入，用本课的缓冲区模型估算 (a) 这个分块的算术强度，(b) 它在 A100 和 H100 上申请的共享内存，(c) 每个线程的累加器寄存器数。它能通过动手计算中针对 H100 的提前剪枝吗？
::: solution
(a) $2\times64\times256/((64+256)\times2)=51.2$ FLOP/字节，介于 64 × 64 分块的 32 和 128 × 128 分块的 64 之间：细长的分块比面积相同的正方形分块复用得少。(b) 一级占 $(64\times32+32\times256)\times2=20{,}480$ 字节；按模型，A100 上保留 $S-1=3$ 个缓冲区，合计 61,440 字节，H100 上保留 $S=4$ 个缓冲区，合计 81,920 字节。两者都低于各自的上限 166,912 和 232,448 字节。(c) 每个线程 $64\times256/(32\times4)=128$ 个寄存器，是动手计算中剪枝阈值 256 的一半。它能通过：81,920 字节小于 232,448，128 小于 256。
```check
rounds(Rational(2*64*256, (64 + 256)*2), "51.2")
st1_ = (64*32 + 32*256)*2
same(st1_, 20480)
same(3*st1_, 61440)
same(4*st1_, 81920)
holds(3*st1_ <= 166912)
holds(4*st1_ <= 232448)
same(Rational(64*256, 32*4), 128)
holds(128 < 256)
```
:::
::::

:::: exercise 为 fp8 准备的配置 {#ex-4-2} ★★
教程 03 把 128 × 256 × 128、3 级、8 个线程束的配置标为“good config for fp8 inputs”（适合 fp8 输入的配置）。假设缓冲区模型成立，各数据类型都有对应的 kernel。(a) 在 H100 上，fp8 输入（1 字节）和 fp16 输入时，它分别申请多少共享内存？(b) 两种情况下它的强度各是多少？(c) fp16 输入时，`triton.autotune` 在 H100 上尝试它会发生什么，代价是什么？(d) fp16 下它在 H100 上能放下的最大 `num_stages` 是多少，这是不是一个好的选择？
::: solution
(a) 一级包含 $128\times128+128\times256=49{,}152$ 个元素。fp8 下，kernel 申请 $3\times49{,}152=147{,}456$ 字节，能放进 232,448；fp16 下申请 294,912 字节，放不下。(b) $2\times128\times256/(384\,e)$：fp8 下为 170.7 FLOP/字节，fp16 下为 85.3。每个元素的字节数减半，每级的共享内存就减半，同一分块的强度则加倍，这就是教程把 fp8 与 BK = 128 搭配的原因。(c) 若编译成功但共享内存需求超出硬件上限，Triton 会在执行前抛出 `OutOfResources`。[自动调优器](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/runtime/autotuner.py) 把这次失败的试跑时间记为无穷大，任何耗时有限的配置都会胜出。每个新键都可能白费一次编译或启动尝试，所以动手计算中的 `early_config_prune` 在编译任何东西之前，就把它连同另外四个 fp8 配置一起剔除。(d) $S=2$ 时，它在 H100 上需要 $2\times98{,}304=196{,}608$ 字节，能放下；但按模型，两级流水线在当前步骤计算时只能预取下一对分块，而更小的分块配更多的级数，例如教程 03 中 128 × 256 × 64、3 级的配置（147,456 字节），值得一起测量比较。
```check
el_ = 128*128 + 128*256
same(el_, 49152)
same(3*el_, 147456)
holds(3*el_ <= 232448)
same(3*el_*2, 294912)
holds(3*el_*2 > 232448)
rounds(Rational(2*128*256, 384*1), "170.7")
rounds(Rational(2*128*256, 384*2), "85.3")
same(2*el_*2, 196608)
holds(2*el_*2 <= 232448)
same(3*(128*64 + 64*256)*2, 147456)
```
:::
::::

:::: exercise 权重梯度的 split-K 乘积 {#ex-4-3} ★★★
一个 128 × 128 权重在 16,384 个词元上的权重梯度 $X^\top\,\delta Y$，是一个 $M=N=128$、$K=16{,}384$ 的乘积。全题假定输入为 fp16。(a) 若输出也为 fp16，用 128 × 128 的分块，它启动多少个程序？与这个乘积的屋顶线时间相比，这在 H100 上有什么代价？(b) **Split-K**（沿 K 拆分）给每个分块的 `SPLIT_K` 个程序各分配 $K$ 的一段，并用 `tl.atomic_add` 把部分分块加进一个 fp32 的 $C$。用 64 × 64 的分块和 `SPLIT_K` = 32，有多少个程序？原子加的字节数与 $A$ 和 $B$ 的字节数相比是多少？(c) 写出这个 kernel，并在解释器中测试它。(d) 为什么对它做自动调优需要 `reset_to_zero`？没有它时，三个配置各试跑一次再运行胜出的配置，会返回什么？
::: solution
(a) 一个程序：一个程序在一个 SM 上运行，所以最多只能用上 H100 算力的 1/132。这个乘积做 $2\times128^2\times16{,}384=536{,}870{,}912$ 次浮点运算，按一个 SM 分得的 989 TFLOP/s 的份额计需 71.7 µs；读一次 $A$ 和 $B$、写一次 $C$ 要搬运 8,421,376 字节，以 3.35 TB/s 计需 2.5 µs，所以屋顶线时间是 2.5 µs，强度为 64 FLOP/字节，受限于内存带宽。单个程序仅计算一项的耗时下界就是整卡屋顶线时间的 28.5 倍。这些是模型估算值。

(b) $(128/64)^2=4$ 个分块乘以 32 段，共 128 个程序，最多可同时用上 97% 的 SM，每个程序覆盖 $K$ 中的 512。每个程序把一个 64 × 64 的 fp32 分块（16,384 字节）加进 $C$：参与原子加的 fp32 加数共 2,097,152 字节，是 $A$ 和 $B$ 的 8,388,608 字节的四分之一。这里统计的是操作数大小，不能直接当作 HBM 上读改写的流量。GPU 上各元素的原子更新顺序可能不同，舍入结果也可能不同（模块 5）。解释器按顺序运行程序。

(c) 下面的 kernel 让程序 (`t`, `s`) 负责分块 `t`，以及 $K$ 中编号为 `s`、`s + SPLIT_K`、…… 的块；启动器的网格是二维的。在下方划分成 8 份的小样例中，它与 PyTorch 的误差在最大输出的 $5.7\times10^{-7}$ 之内。

(d) 首次调用时，这里用来代替 `do_bench` 的函数让每个配置试跑一次，然后自动调优器再运行胜出的配置。四次调用都向 $C$ 中累加。若没有 `reset_to_zero=["c_ptr"]`，结果约为矩阵乘积的四倍。打印的比值是相对于参考矩阵的最小二乘缩放系数，不能据此验证每个元素。真正的 [`do_bench`](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/testing.py) 通常会反复调用每个 kernel。指定重置后，[自动调优器](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/runtime/autotuner.py) 在每次试跑前和整轮基准测试结束后都会把 $C$ 清零。自定义的 `pre_hook` 会替换这一操作。命中缓存时可能根本不会调优，因此每次计算新乘积时，启动器仍然要初始化 $C$。
```python
import os
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import torch
import triton
import triton.language as tl

torch.set_num_threads(1)


@triton.jit
def matmul_splitk_kernel(a_ptr, b_ptr, c_ptr, M, N, K, stride_am, stride_ak, stride_bk, stride_bn, stride_cm,
                         stride_cn, BM: tl.constexpr, BN: tl.constexpr, BK: tl.constexpr, SPLIT_K: tl.constexpr):
    # Program (t, s) computes tile t of C over slice s of K (the blocks s, s + SPLIT_K, s + 2 SPLIT_K, ... of BK)
    # and adds its partial tile into C, which must be fp32 and hold zeros at the start.
    t, s = tl.program_id(0), tl.program_id(1)
    pid_m, pid_n = t // tl.cdiv(N, BN), t % tl.cdiv(N, BN)
    offs_am = (pid_m * BM + tl.arange(0, BM)) % M
    offs_bn = (pid_n * BN + tl.arange(0, BN)) % N
    acc = tl.zeros((BM, BN), dtype=tl.float32)
    for k in range(s * BK, K, SPLIT_K * BK):
        offs_k = k + tl.arange(0, BK)
        a = tl.load(a_ptr + offs_am[:, None] * stride_am + offs_k[None, :] * stride_ak, mask=offs_k[None, :] < K,
                    other=0.0)
        b = tl.load(b_ptr + offs_k[:, None] * stride_bk + offs_bn[None, :] * stride_bn, mask=offs_k[:, None] < K,
                    other=0.0)
        acc = tl.dot(a, b, acc)
    offs_cm = pid_m * BM + tl.arange(0, BM)
    offs_cn = pid_n * BN + tl.arange(0, BN)
    tl.atomic_add(c_ptr + offs_cm[:, None] * stride_cm + offs_cn[None, :] * stride_cn, acc,
                  mask=(offs_cm[:, None] < M) & (offs_cn[None, :] < N))


def matmul_splitk(a, b, kernel, **meta):
    (M, K), (_, N) = a.shape, b.shape
    c = torch.zeros(M, N)                                   # fp32, zeros: the programs add into it
    grid = lambda m: (triton.cdiv(M, m["BM"]) * triton.cdiv(N, m["BN"]), m["SPLIT_K"])
    kernel[grid](a, b, c, M, N, K, a.stride(0), a.stride(1), b.stride(0), b.stride(1), c.stride(0), c.stride(1), **meta)
    return c


torch.manual_seed(0)
a, b = torch.randn(100, 1000, dtype=torch.float16), torch.randn(1000, 90, dtype=torch.float16)
ref = a.float() @ b.float()
c = matmul_splitk(a, b, matmul_splitk_kernel, BM=64, BN=64, BK=32, SPLIT_K=8)
print(f"split-K 8, fp16 100 x 1000 @ 1000 x 90: error {((c - ref).abs().max() / ref.abs().max()).item():.1e}")
configs = [triton.Config(dict(BM=64, BN=64, BK=32, SPLIT_K=s)) for s in (2, 4, 8)]
one_run = lambda kernel_call, quantiles: (kernel_call(), [1.0, 1.0, 1.0])[1]   # no GPU clock: run once, tie
for reset in (None, ["c_ptr"]):
    tuned = triton.autotune(configs, key=["M", "N", "K"], reset_to_zero=reset, do_bench=one_run)(matmul_splitk_kernel)
    c = matmul_splitk(a, b, tuned)
    print(f"autotuned over 3 configs, reset_to_zero={reset}: C / (A @ B) = {((c * ref).sum() / (ref * ref).sum()).item():.3f}")
```
```output
split-K 8, fp16 100 x 1000 @ 1000 x 90: error 5.7e-07
autotuned over 3 configs, reset_to_zero=None: C / (A @ B) = 4.000
autotuned over 3 configs, reset_to_zero=['c_ptr']: C / (A @ B) = 1.000
```
```check
fl3_ = 2*128**2*16384
same(fl3_, 536870912)
rounds(fl3_/(Rational(989, 132)*10**12)*10**6, "71.7")
by3_ = (2*128*16384 + 128*128)*2
same(by3_, 8421376)
rounds(by3_/(Rational(335, 100)*10**12)*10**6, "2.5")
holds(by3_/(Rational(335, 100)*10**12) > fl3_/(989*10**12))
rounds(Rational(fl3_, 2*128*16384*2 + 128*128*2), "64")
rounds(fl3_/(Rational(989, 132)*10**12)/(by3_/(Rational(335, 100)*10**12)), "28.5")
same(Rational(128, 64)**2*32, 128)
rounds(Rational(128, 132)*100, "97")
same(Rational(16384, 32), 512)
same(64*64*4, 16384)
same(128*16384, 2097152)
same(2*128*16384*2, 8388608)
same(Rational(2097152, 8388608), Rational(1, 4))
same(3 + 1, 4)
```
:::
::::

## 自测 {#quiz}

```quiz
? 以 `num_stages=3` 编译时，128 × 128 × 64 的 fp16 矩阵乘法在 A100 上申请 65,536 字节共享内存，在 H100 上申请 98,304 字节。为什么不同？
- [ ] 同样的配置，H100 使用更大的分块
- [x] `wgmma` 在运行时从共享内存读取操作数，所以 Triton 比 `mma.sync` 所需的 $S-1$ 个缓冲区多保留一个
- [ ] H100 把累加器存放在共享内存中
> 每个缓冲区存放一对共 32,768 字节的分块：A100 上两个，H100 上三个。在 B200 上，累加器移到张量内存，而不是共享内存。

? 一个 Triton fp32 矩阵乘法在解释器中与 `torch.matmul` 的误差在 $10^{-7}$ 量级，在 H100 上却相差最大输出的约 $10^{-3}$。最可能的原因是什么？
- [ ] 沿 $K$ 漏掉了掩码
- [x] 在 GPU 上，`tl.dot` 对 fp32 输入默认使用 TF32，PyTorch 使用完整的 fp32，而解释器忽略 `input_precision`
- [ ] 分组顺序改变了加法的顺序
> 试用 `input_precision="ieee"` 或 `"tf32x3"`，观察误差是否减小。$10^{-3}$ 量级的误差只能提供线索，不能排除掩码错误。

? 分组顺序（`GROUP_M`）改变的是什么？
- [ ] 每个程序做的浮点运算次数
- [ ] 计算指定输出分块所需的输入分块
- [x] 输出分块与程序 id 的对应关系，这可能影响 L2 缓存复用
> $C$ 的每个分块仍需要相同的输入。分组可以让 id 相邻的程序共用更多输入分块，程序实际在何时运行则由硬件决定。
```
