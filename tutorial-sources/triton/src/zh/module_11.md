---
title: 低精度与新硬件
part: 3
minutes: 90
needs: 本系列模块 1 到 4；[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html) 会有帮助
lead: 把 FP8 矩阵相乘，并把缩放因子施加在它们该在的位置；通过 tl.dot_scaled 使用 MX 格式；读出 H100 和 B200 把两者变成了什么；测试低精度 kernel 时不信任解释器的 bf16 算术及其到 bf16 和 FP8 的转换，因为它们是错的。
goals:
  - 把一个矩阵量化为 FP8，每个张量、每行、每个 1 × 128 分块和 128 × 128 块，或每 32 个元素（MXFP8）一个缩放因子，并把每种缩放因子施加在它该在的位置；在仿照 LLaMA2-7B 离群值构造的激活上，每个张量一个缩放因子会让 22.8% 的元素落到 E4M3 的正规数范围以下，1 × 128 分块则只有 0.01%
  - 读出 FP8 在每种 GPU 上变成什么（H100 上带 E4M3 操作数的 `wgmma`，B200 上的 `tcgen05.mma`，`tl.dot_scaled` 对应的块缩放 `tcgen05.mma`，Hopper 上的 bf16 模拟，A100 上的编译错误），以及它换来什么：在 H100 上是 1,979 对 989 TFLOP/s
  - 诚实地测试低精度 kernel：用 PyTorch 的转换做量化，逐位比较 FP8 值，让解释器的类型转换和 bf16 算术远离每一个测试，并复现它的缺陷，从 bf16 中的 $1+1\approx1.7\times10^{38}$ 到 E4M3 中 127.5 变成 64
---

H100 的稠密 FP8 理论峰值是 1,979 TFLOP/s，是它稠密 bf16 速率 989 的两倍；B200 则是 4,500 对 2,250。不计缩放因子时，FP8 每个元素的字节数是 bf16 的一半。代价是精度和范围：尾数只有三位，常用格式的最大值是 448。这里为每个量化张量配上至少一个**缩放因子**（scale），kernel 必须把它施加在正确的位置。[DeepSeek-AI](https://arxiv.org/pdf/2412.19437#page=16) 在 DeepSeek-V3 的大量计算中采用 FP8，并报告了两次较小规模的对照实验，训练损失与 bf16 基准的相对偏差低于 0.25%。本课为模块 4 的矩阵乘积写出 FP8 版本，缩放因子按张量、按行和列、按块给出，在形状仿照真实模型的激活上测量每种缩放方式的代价，并对 MX 格式使用 `tl.dot_scaled`：MX 格式的小块由 Blackwell 的张量核心（tensor core）在硬件中缩放。本课还读出 A100、H100 和 B200 把每个 kernel 变成了什么。它也要正面处理本系列从模块 1 起就遇到的一个问题：Triton 3.9.0 的解释器（interpreter）会算错 bf16 算术，把 fp32 转换为 bf16 或 FP8 时舍入也是错的。本页检验的运行在几个值上复现每个缺陷，让你亲眼看到它们，并给出一种不依赖这些缺陷的测试方法。

## 缩放因子该放在哪里 {#scales}

这里用两种 FP8 编码，[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html#formats) 逐位解读过它们。**E4M3** 有 4 个指数位和 3 个尾数位，最大值为 448，从 1 到下一个数的间距为 $2^{-3}$；**E5M2** 有 5 个指数位和 2 个尾数位，最大到 57,344，精度只有前者的一半。PyTorch 称它们为 `torch.float8_e4m3fn`（仅有限值的变体，没有无穷大）和 `torch.float8_e5m2`；Triton 的签名中称为 `fp8e4nv` 和 `fp8e5`。[Micikevicius 等](https://arxiv.org/pdf/2209.05433)建议权重和激活用 E4M3，梯度用 E5M2。DeepSeek-V3 的前向和反向传播对 FP8 操作数都采用 E4M3，分小组分别缩放。

缩放因子 $s$ 把张量映射到格式的范围内：张量存储为 $q=\mathrm{fp8}(x/s)$，代表 $\hat x=s\,q$。若块中所有元素有限且不全为零，就把最大的绝对值映射到 E4M3 的上限。全零块可用缩放因子 1。代码还会防止过小的 fp32 缩放因子下溢。
$$
\begin{aligned}
s&=\max_i|x_i|/448,\\
\hat x_i&=s\cdot\mathrm{fp8}(x_i/s).
\end{aligned}
$$
FP8 是浮点格式，这决定了缩放因子能做什么。任何落在 E4M3 正规数范围（$2^{-6}$ 到 448）内的值，无论缩放因子是多少，都在二进制小数点后保留 3 位，所以舍入让它移动至多其自身的 $2^{-4}$。缩放因子只是让这个范围整体滑动。最大的绝对值映射为 448。最小正规数对应的幅度为 $2^{-6}s$，即最大绝对值除以 28,672。低于这个量级时，**次正规数**（subnormal）的绝对间距固定，相对精度下降。就近舍入且中点取偶时，绝对值小于或等于 $2^{-10}s$（最大绝对值除以 458,752）的数都舍入为零。一个**离群值**（outlier）就能决定与它共用缩放因子的所有元素的这个阈值。

真实的激活就有这样的离群值。Sun 等（2024）在大语言模型中发现了“巨量激活”（massive activations），即少数几个远大于其余值的值：在 LLaMA2-7B 的一个隐状态中，绝对值的中位数为 0.2，最大的几个值为 2,622、1,547、802 和 477.3（他们的表 1），位于两个固定的特征维度上，出现在起始词元和第一个句号或换行符处；在 Mixtral-8x7B 中，最大值达到 7,100。动手计算按这个配方构造激活：256 个词元，每个 4,096 个特征，服从绝对值中位数为 0.2 的正态分布，再把那四个值放在前两个词元的两个特征上。

::: example 一个离群值决定缩放因子
整个张量用一个缩放因子时，$s=2{,}622/448\approx5.853$。一个典型值 0.2 变为 $0.2/s\approx 0.03417$，它位于 $2^{-5}$ 与 $2^{-4}$ 之间，那里的 E4M3 数相距 $2^{-8}$：它舍入为 $9\times2^{-8}\approx 0.03516$，还原后为 $0.2058$，偏差 2.9%，是普通的舍入误差。但 $|x|/s$ 低于 $2^{-6}-2^{-10}$ 的值会舍入为次正规数或零，分界点约为 $|x|=0.0857$。激活服从 $\sigma=0.2/0.6745\approx 0.2965$ 的正态分布，所以这占 22.8%；低于 $2^{-10}s\approx 0.00572$ 的 1.54% 恰好变为 0。动手计算数出的是 22.79% 和 1.54%。
```check
s_ = Rational(2622, 448)
rounds(s_, "5.853")
rounds(Rational(2, 10)/s_, "0.03417")
holds(Rational(1, 32) <= Rational(2, 10)/s_ < Rational(1, 16))
same(floor(Rational(2, 10)/s_*256 + Rational(1, 2)), 9)
rounds(Rational(9, 256), "0.03516")
rounds(Rational(9, 256)*s_, "0.2058")
rounds((Rational(9, 256)*s_/Rational(2, 10) - 1)*100, "2.9")
same(448*2**6, 28672)
same(448*2**10, 458752)
rounds(sqrt(2)*erfinv(Rational(1, 2)), "0.6745")
sig_ = Rational(2, 10)/(sqrt(2)*erfinv(Rational(1, 2)))
rounds(sig_, "0.2965")
rounds((Rational(1, 64) - Rational(1, 1024))*s_, "0.0857")
rounds(erf((Rational(1, 64) - Rational(1, 1024))*s_/(sig_*sqrt(2)))*100, "22.8")
rounds(Rational(1, 1024)*s_, "0.00572")
rounds(erf(Rational(1, 1024)*s_/(sig_*sqrt(2)))*100, "1.54")
```
:::

矩阵乘积需要把缩放因子乘回去。每个张量一个缩放因子时，$C=AB$ 近似为 $s_As_B\,(Q_AQ_B)$：张量核心把 FP8 数相乘，累加器类型为 fp32（内部精度因硬件而异），两个缩放因子之积在 K 循环（K loop）之后乘到累加器（accumulator）上一次，也就是模块 4 的 kernel 施加激活函数的位置。$A$ 每行（每个词元）一个、$B$ 每列（每个输出通道）一个缩放因子时也一样，$c_{ij}=a_ib_j\sum_kq_{ik}q_{kj}$，由两个缩放因子向量的外积乘以累加器。沿 $K$ 变化的缩放因子则无法提到和式之外。DeepSeek-V3 沿 $K$ 改变缩放因子，激活按 1 × 128 分块，权重按 128 × 128 分块。令 $g$ 遍历沿 $K$ 每 128 个元素组成的各组，
$$
c_{ij}=\sum_g a_{ig}\,b_{gj}\sum_{k\in g}q_{ik}\,q_{kj}.
$$
常规 FP8 矩阵乘法不会替我们施加这些缩放因子。在 Triton 中，它们只需几行代码：取 BK = 128，K 循环的每一步恰好覆盖一组，kernel 在加上这一步的部分乘积之前先对它做缩放。本课的 `fp8_matmul_kernel` 就是模块 4 的矩阵乘法，加上一个对应三种布局的 constexpr `SCALE`（完整的 kernel 在动手计算中）：

```python norun
acc = tl.zeros((BM, BN), dtype=tl.float32)
for k in range(0, tl.cdiv(K, BK)):                       # BK = 128 for "block": one group per step
    a = tl.load(a_ptrs, mask=offs_k[None, :] < K - k * BK, other=0.0)          # FP8 tiles
    b = tl.load(b_ptrs, mask=offs_k[:, None] < K - k * BK, other=0.0)
    if SCALE == "block":                                 # the scales change along K: apply them per step
        sa = tl.load(sa_ptr + offs_am * tl.cdiv(K, 128) + k)          # this step's 1 x 128 tile of each row
        sb = tl.load(sb_ptr + k * tl.cdiv(N, 128) + offs_bn // 128)   # this step's 128 x 128 block
        acc += tl.dot(a, b) * (sa[:, None] * sb[None, :])
    else:                                                # constant along K: apply them once, after the loop
        acc = tl.dot(a, b, acc)
    a_ptrs += BK * stride_ak
    b_ptrs += BK * stride_bk
if SCALE == "tensor":
    acc = acc * (tl.load(sa_ptr) * tl.load(sb_ptr))
elif SCALE == "row":
    acc = acc * (tl.load(sa_ptr + offs_am)[:, None] * tl.load(sb_ptr + offs_bn)[None, :])
```

::: example 缩放因子的代价
对 $K=4{,}096$ 的乘积，按块的方案让每个输出有 $4{,}096/128=32$ 个部分和需要缩放并相加，而张量核心上有 4,096 次乘加：不计形成缩放因子乘积的代价，额外的普通 fp32 乘加次数相当于张量核心乘加次数的 0.78%。这只是运算次数之比，不能据此预测耗时。为 H100 编译的代码每个线程每步有 64 条 `fma.rn.f32`，即每个累加器值一条：128 × 128 的分块分给 256 个线程。按行和列缩放时，每个输出最后要做两次乘法；按张量缩放时一次。缩放因子也占内存。一个 1 × 128 分块的 fp32 缩放因子在 128 字节之外再加 4 字节，即 3.1%，每个元素 0.25 位；一个 128 × 128 块的缩放因子在 16,384 字节之外加 4 字节，每个元素 0.002 位。
```check
same(Rational(4096, 128), 32)
rounds(Rational(32, 4096)*100, "0.78")
same(Rational(128*128, 256), 64)
rounds(Rational(4, 128)*100, "3.1")
same(Rational(4*8, 128), Rational(1, 4))
rounds(Rational(4*8, 128*128), "0.002")
```
:::

方案的选择有多大影响？动手计算用 PyTorch 的转换，在五种方案下量化（quantise）上面的激活，以及从标准差为 0.02 的正态分布中抽取的 4,096 × 1,024 权重（第 1 部分）。它测量激活中普通元素（除四个离群值外的全部元素）的相对误差（差值的范数除以参照的范数）、最终落到正规数范围以下或变为零的元素比例，以及在不含离群值的 254 个词元上乘积的误差：

| 激活的缩放方式 | 误差 | 低于正规数范围 | 为零 |
|---|---|---|---|
| E4M3，每个张量一个缩放因子 | 2.69% | 22.79% | 1.54% |
| E5M2，每个张量一个缩放因子 | 5.25% | 0.00% | 0.00% |
| E4M3，每行一个缩放因子 | 2.65% | 0.13% | 0.01% |
| E4M3，1 × 128 分块 | 2.57% | 0.01% | 0.00% |
| MXFP8，32 个元素一块 | 2.87% | 0.01% | 0.00% |

按范数计，几种 E4M3 方案相差不大，因为无论值落在正规数范围的哪里，浮点数都保持它的相对精度：次正规数和零是最小的那些元素，分量很轻。不同的是被挤出正规数范围的元素比例，22.79% 对 0.01%，而且它随离群值增大而增长。离群值增大到四倍（10,488，超过 Mixtral 的 7,100）时，每个张量一个缩放因子给出 4.54%，6.2% 的元素变为零；增大到十六倍时为 17.79%，24.2% 变为零；而 1 × 128 分块保持在 2.57% 和 2.58%。按行缩放在这里表现不错，只是因为离群值集中在两个词元中。改为在每个词元的同样两个特征上放 2,622 和 $-1{,}547$，每行一个缩放因子就会像每个张量一个缩放因子那样，把 22.8% 的元素挤出正规数范围，而 1 × 128 分块只挤出 1.1%：受影响的只是每行中含离群值的那两个分块。E5M2 几乎不把任何元素挤出范围，但本例中按范数计算的误差约增至两倍：尾数只有两位而不是三位。这就是 DeepSeek-V3 的取舍：FP8 操作数用 E4M3，按小组缩放。乘积的误差随之而定：按张量为 3.78%，用分块和块为 3.69%，E5M2 为 7.45%。权重没有离群值，在每种使用 fp32 缩放因子的 E4M3 方案下量化误差都是 2.65%（MXFP8 为 2.93%）。在普通元素上，MXFP8 比每个张量一个缩放因子还略差一些，原因在下一节给出。

## Hopper 和 Blackwell 上的 FP8 与 MX {#hardware}

这个 kernel 通过了以下解释器测试。给它输入由 PyTorch 量化的 FP8 张量时，在三种布局下，它与用同样的量化值和缩放因子在 float64 中算出的乘积分别相差 $8.4\times10^{-8}$、$6.7\times10^{-8}$ 和 $7.3\times10^{-8}$，与 fp32 缩放和求和时的舍入误差相符；与 fp32 乘积分别相差 3.33%、2.82% 和 2.77%，这来自量化（第 2 部分）。这个乘积沿 $K$ 和 $N$ 都有两个 128 的块，所以把 $B$ 的块缩放因子行列读反的 kernel 会失败；沿 $N$ 只有一个块则发现不了这种错误。解释器把 FP8 加宽为 fp16，这是精确的，再用 NumPy 在 fp32 中做乘法。同一份源代码针对不同代际的 GPU 编译时会产生不同指令（第 4 部分，128 × 128 × 128 的分块，8 个线程束，3 级流水线）：
下面的指令数按 PTX 中静态出现的位置统计。循环、谓词和集体指令会让它与每线程动态执行次数不同。为保持兼容，辅助函数保留了旧键名 `spill_bytes`。在 NVIDIA 上，它读取 `cuobjdump` 报告的 `STACK`，即每线程栈空间。栈较大可能提示寄存器溢出，但不能据此确定读写流量。

- **A100。** Ampere 没有 FP8 张量核心，Triton 以 `CompilationError` 拒绝 E4M3：“type fp8e4nv not supported in this architecture. The supported fp8 dtypes are ('fp8e4b15', 'fp8e5')”。E5M2 能编译，被加宽为 fp16：一个 E5M2 数就是一个 fp16 数的高字节（1.5 是 `0x3E` 和 `0x3E00`），所以加宽只是字节重排（共 360 条 `prmt`，其中 288 条在循环中），乘积则以128 条 fp16 `mma.sync` 运行，吞吐量受 fp16 峰值限制。
- **H100。** 形状为 `m64n128k32`、类型为 `.e4m3.e4m3` 的 `wgmma`：每条指令沿 $K$ 走 32，fp16 则走 16，都是每行的 32 个字节，所以 128 的一步每个线程需要 4 条，与 fp16 下 64 的一步相同。[Shah 等](https://arxiv.org/pdf/2407.08608)指出，FP8 WGMMA 要求共享内存中的操作数采用 K 主序。按 $K\times N$ 存储、$N$ 方向连续时，$B$ 的方向是反的，Triton 经由寄存器转置每个分块：PTX 中有 22 条 `ld.global`、48 条 `prmt` 和 80 条 `st.shared`，共享内存缓冲区也少一个（65,536 字节）。按 $N\times K$ 存储时，即 `nn.Linear` 为 $y=xW^\top$ 保存权重的方式，$B$ 用 `cp.async` 直接送入：共 24 条，三个缓冲区，98,304 字节，126 个寄存器。在解释器中，两种布局给出完全相同的结果；只有编译后的代码能把它们区分开。
- **B200。** 带 `kind::f8f6f4` 的 `tcgen05.mma`，每步 4 条（Triton 把第一步从循环中剥离出来，所以 PTX 中有 8 条），累加器放在张量内存（tensor memory）中，最后用 `tcgen05.ld` 读回一次，与模块 4 对 fp16 展示的一样。$B$ 的两种布局编译出的寄存器、共享内存和指令数都相同：144 个寄存器，98,320 字节。

解释器无法反映另一种误差。[DeepSeek-V3](https://arxiv.org/pdf/2412.19437#page=17) 报告，H800 的 FP8 GEMM 测试中累加精度约为 14 位，在 $K=4{,}096$ 的一个例子中最大相对误差接近 2%。研究者每隔一段就把部分和累加到 fp32 寄存器中，选择 $N_C=128$ 个元素，相当于 4 次 WGMMA。在 Hopper 上，`tl.dot` 以 `max_num_imprecise_acc` 接受这个间隔。取 128 时，H100 的构建每个线程每步多出 64 条 `add.f32`，每个累加器值一条，并用 166 个寄存器而不是 126 个。Triton 3.9.0 在 `sm_90` 上的默认值是 $2^{30}$（在 NVIDIA 后端的 `compiler.py` 中设定），本例的大小不会触发这种提升。按块缩放的 kernel 反正会做这种提升（promotion），因为每一步的 `tl.dot` 都从零开始，再用 64 条 `fma.rn.f32` 在 fp32 中加上去，用 255 个寄存器，报告的栈空间为零。解释器在完整的 fp32 中对 FP8 乘积求和，所以在这里以 $10^{-6}$ 通过的测试，在沿整个 $K$ 累加的 Hopper GPU 上可能失败，就像模块 4 的 TF32 例子在 fp32 上失败那样。

在 B200 上，同一个按块缩放的 kernel 有一项 H100 没有的代价：每一步的部分乘积必须从张量内存取到寄存器中才能缩放；在这样的分块下，构建中有两条 `tcgen05.ld`，而按行缩放的构建只有一条，它用 255 个寄存器，每个线程使用 624 字节栈空间。Blackwell 的解决办法是在张量核心内部对块做缩放，这就是 **MX 格式**（microscaling，微缩放）。[Rouhani 等](https://arxiv.org/pdf/2310.10537#page=3)介绍了每块标量共用一个 E8M0 缩放因子的方案。他们的表 1 列出的块都是 32 个元素（最后一列加上了 32 个元素共用的缩放因子的 8 位）：

| 格式 | 元素 | 缩放因子 | 每个元素的位数 |
|---|---|---|---|
| MXFP8 | E4M3 或 E5M2 | E8M0 | 8.25 |
| MXFP6 | E2M3 或 E3M2 | E8M0 | 6.25 |
| MXFP4 | E2M1 | E8M0 | 4.25 |

字节取 0 到 254 时，E8M0 缩放因子是 2 的幂，字节 $s$ 表示 $2^{s-127}$；PyTorch 的 `torch.float8_e8m0fnu` 正是这样读这些字节的（第 3 部分）。[OCP MX 规范表 7](https://www.opencompute.org/documents/ocp-microscaling-formats-mx-v1-0-spec-final-pdf#page=14)规定字节 255 保留给 NaN。代码对全零块使用缩放因子 1（字节 127），并将指数下限设为 −127。对远离这个下限的非零块，论文的算法 1 用 $X=2^{\lfloor\log_2\max_i|V_i|\rfloor-e}$ 转换一个由 32 个值 $V_i$ 组成的块，其中 $e=8$ 是 E4M3 最大正规数 $1.75\times2^8$ 的指数，并将超出范围的数钳制到有限值上限。钳制前，最大的绝对值至少为 256 且严格小于 512，超过 448 就被钳制。在上面的激活中，11% 的块发生了这种情况，涉及 0.48% 的元素，它们承担了 15% 的平方误差：这在很大程度上解释了为什么 MXFP8 的 2.87% 高于使用 fp32 缩放因子的 1 × 128 分块的 2.57%。

[`tl.dot_scaled`](https://triton-lang.org/main/python-api/generated/triton.language.dot_scaled.html) 对 MX 操作数做乘法。它接受 `lhs`、`lhs_scale` 和 `lhs_format`，`rhs` 的同样三个参数，以及一个可选的 `acc`。在 Triton 3.9.0 中，格式有 `"e2m1"`、`"e4m3"`、`"e5m2"`、`"bf16"` 和 `"fp16"`；其中没有 MXFP6（`semantic.py` 中的 `allowed_formats`）。FP4 值每字节打包两个，“the first element in lower bits”（第一个元素在低位）。缩放因子是由 E8M0 字节组成的 `uint8` 张量，`lhs_scale` 的形状为 $[M,K/32]$，`rhs_scale` 为 $[N,K/32]$，对后者，文档字符串警告：“Important: Do NOT transpose rhs_scale”（重要：不要转置 rhs_scale）。本课的 `mx_matmul_kernel` 对 $A$ 的每一行和 $B$ 的每一列，在这一步所覆盖的那段 $K$ 中每 32 个元素加载一个缩放字节，每步调用一次 `tl.dot_scaled`。在解释器中，它与用同样的 MX 值在 float64 中算出的乘积相差 $5.2\times10^{-8}$（第 3 部分）。为 B200 编译时，它变成带 `kind::mxf8f6f4` 和 `.block_scale.block32` 的 `tcgen05.mma`，缩放因子由 `tcgen05.st` 复制到张量内存中，用 226 个寄存器，报告的栈空间为零；MXFP4 操作数使用 `kind::mxf4`。H100 上没有这样的指令，所以模拟实现会在乘法前先把这些操作数加宽为 `bf16`。构建用 `cvt.rn.f16x2.e4m3x2` 做转换，用形状为 `m64n128k16` 的 bf16 `wgmma` 做乘法，共 16 处，每线程用 255 个寄存器和 720 字节栈空间。

::: example FP8 换来什么
一个 4,096³ 的乘积做 $2\times4{,}096^3=137{,}438{,}953{,}472$ 次浮点运算（FLOPs）：在 H100 上，bf16 以 989 TFLOP/s 计需 139.0 µs，FP8 以 1,979 TFLOP/s 计需 69.4 µs；在 B200 上，bf16 需 61.1 µs，FP8 需 30.5 µs。在输入为 FP8、输出为 bf16 且忽略缩放因子的理想模型中，它至少搬运 67,108,864 字节，以 3.35 TB/s 计需 20.0 µs：强度为 2,048 FLOP/字节，而 H100 的 FP8 脊点（balance point）为 $1{,}979/3.35\approx591$，所以它可以受限于计算。一个 128 × 128 的 FP8 分块对它加载的每个字节做 128 次浮点运算，是 fp16 的 64 的两倍；FP8 下 BK = 128 的一步与 fp16 下 64 的一步加载同样的 32,768 字节，所以两种构建在三级流水线中都占 98,304 字节。MXFP8 每个元素存储 8.25 位，MXFP4 为 4.25 位，而每个 1 × 128 分块一个 fp32 缩放因子的 E4M3 为 8.25 位。
```check
fl_ = 2*4096**3
same(fl_, 137438953472)
rounds(fl_/(989*Integer(10)**12)*10**6, "139.0")
rounds(fl_/(1979*Integer(10)**12)*10**6, "69.4")
rounds(fl_/(2250*Integer(10)**12)*10**6, "61.1")
rounds(fl_/(4500*Integer(10)**12)*10**6, "30.5")
by8_ = 2*4096**2*1 + 4096**2*2
same(by8_, 67108864)
rounds(by8_/(Rational(335, 100)*10**12)*10**6, "20.0")
same(Rational(fl_, by8_), 2048)
rounds(Rational(1979)/Rational(335, 100), "591")
same(Rational(2*128*128, (128 + 128)*1), 128)
same(Rational(2*128*128, (128 + 128)*2), 64)
same((128*128 + 128*128)*1, (128*64 + 64*128)*2)
same(3*32768, 98304)
same(8 + Rational(8, 32), Rational(33, 4))
same(4 + Rational(8, 32), Rational(17, 4))
same(6 + Rational(8, 32), Rational(25, 4))
same(8 + Rational(32, 128), Rational(33, 4))
```
:::

## 诚实地测试低精度 {#testing}

解释器把 bf16 值存成它 16 位的位模式（bit pattern）：`interpreter.py` 中写道“bfloat16 types are stored as uint16”；NumPy 把这些位模式当作整数来相加、相乘和比较。bf16 转换为 fp32 是精确的，因此要在加载后立即加宽，避免直接对位模式做算术。动手计算的第 5 部分在四对数上展示了这一点：$1+1$ 得到 $1.7\times10^{38}$，$1.5+1.5$ 得到无穷大，$1\times1$ 得到 2，$\max(-1,2)$ 得到 $-1$。建立在这些运算之上的东西也随之出错：两个 16 × 16 bf16 分块的 `tl.dot` 最多相差 $2.7\times10^{10}$，而把同样的分块加宽到 fp32 后就是精确的。这就是库中的解释器路径在加载后立即把 bf16 加宽到 fp32 的原因（项目库中的 `ACC` 和 `DOT`）。

::: example 把位模式相加
bf16 保留 fp32 数的高 16 位，所以 1.0 是 `0x3F80`，即整数 16,256。两个相加得 32,512，即 `0x7F00`：符号位 0，指数字段 254，尾数 0，表示 $2^{254-127}=2^{127}\approx1.70\times10^{38}$。1.5 是 `0x3FC0`，即 16,320；它的两倍是 32,640，即 `0x7F80`，指数字段全为 1、尾数为零：无穷大。$16{,}256^2$ 对 $2^{16}$ 取模余 16,384，即 `0x4000`，表示 2.0。而 $-1$ 是 `0xBF80`，即 49,024，作为无符号整数比 2.0 的 16,384 大，所以最大值选中 $-1$。
```check
same(0x3F80, 16256)
same(2*16256, 32512)
same(32512, 0x7F00)
same(0x7F00 >> 7, 254)
rounds(Integer(2)**(254 - 127), "1.70e38")
same(0x3FC0, 16320)
same(2*16320, 0x7F80)
same(0x7F80 >> 7, 255)
same(0x7F80 & 0x7F, 0)
same(16256**2 % 2**16, 16384)
same(16384, 0x4000)
same(Integer(2)**((0x4000 >> 7) - 127), 2)
same(0xBF80, 49024)
holds(49024 > 16384)
```
:::

转换也是错的，问题在 `_convert_float` 和 `cast_impl` 中。**fp32 到 bf16 的转换是截断**：`cast_impl` 不传舍入模式，所以低 16 位被直接丢掉。$1/3$ 变成 0.33203125，而 PyTorch 就近舍入到偶数（round to nearest even），得到 0.333984375；65,536 个随机值中有 32,660 个比 PyTorch 的结果离零近一个步长。编译后的代码用 `cvt.rn.bf16x2.f32` 做舍入。所以由解释执行的 kernel 存储的 bf16 结果，约有一半元素离零近一个步长，正如模块 4 的 bf16 矩阵乘法所发现的那样（49.9% 的输出与 PyTorch 的完全相同）。**fp32 到 FP8 的转换**错在五个方面，每一个都打印在第 5 部分中：

1. 它只看被截掉的第一位来舍入，平局时向上舍入（half up）：400 变成 416，而就近舍入到偶数得到 384。
2. 从尾数溢出的进位（carry）被按位或进指数字段，而不是加上去：127.5 变成 64，而不是 128。
3. 它不做饱和（saturate）处理：500 变成 256，$-464$ 变成 NaN，而 PyTorch 给出 448 和 $-448$。
4. 它的下溢处理是错的：$10^{-38}$ 变成 0.0117，而不是 0。
5. 它的次正规数差一个步长：0.005 变成 0.0039，而不是 0.0059。第二个错误中的进位在这里也会丢失：0.0155 变成 0.0078，只有应得的 0.0156 的一半。

以全部有限 bf16 值（共 65,280 个）为输入，解释器的 E4M3 结果有 27,734 个与 PyTorch 的不同，其中 1,030 个在 $\pm448$ 之内；E5M2 有 22,798 个不同，其中 1,294 个在它的范围之内。为 H100 编译时，同样的转换是一条指令，即带 `.e4m3x2.f32` 的 `cvt.rn.satfinite`：就近舍入，并且饱和。

::: example 手算两次 E4M3 舍入
$400=1.5625\times2^8$，尾数用二进制表示为 $.1001$。E4M3 保留三位，即 $.100$，丢掉的部分 $.0001$ 恰好是半个步长：一个平局。就近舍入到偶数保留 $.100$，得到 $1.5\times256=384$；平局向上舍入则加一个步长，得到 $1.625\times256=416$。$127.5=1.9921875\times2^6$，尾数为 $.1111111$：前三位是 $111$，下一位是 1，所以向上舍入为 $1000$，产生进位。正确地加上时，进位把指数字段从 $6+7=13$ 提高到 14，结果为 $2^7=128$。按位或进 13，即二进制的 $1101$，什么也没改变，而尾数此时为 $000$，结果为 $2^6=64$。按位或上 1 只在字段为偶数时才等于加 1，所以只要指数字段是奇数，进位就会丢失。
```check
same(Rational(400, 256), Rational(25, 16))
same(Rational(25, 16) - 1, Rational(9, 16))
same(Rational(9, 16), Rational(1, 2) + Rational(1, 16))
same(Rational(1, 16), Rational(1, 2)*Rational(1, 8))
same(Rational(3, 2)*256, 384)
same(Rational(13, 8)*256, 416)
same(Rational(255, 2), Rational(255, 128)*2**6)
same(Rational(255, 128) - 1, Rational(127, 128))
same(6 + 7, 13)
same(13 | 1, 13)
same(12 | 1, 12 + 1)
same(13 + 1, 14)
same(Integer(2)**(14 - 7), 128)
same(Integer(2)**(13 - 7), 64)
```
:::

这里用固定版本的 CPU 转换作为参照。PyTorch 2.16 的 `fp8e4m3fn_from_fp32_value` 就近舍入到偶数，并且用它自己的话说，“Finite overflow or inf → saturate to max finite value”（有限值溢出或 inf → 饱和到最大有限值）；它的 E5M2 转换在溢出时得到无穷大，所以缩放时要保证没有值溢出。Triton 自己的 MX 格式参照量化器（v3.9.0 仓库中的 `triton_kernels`）就用它们模拟 GPU 的转换：先钳制，再调用 PyTorch 的 `.to()`，因为“Conversion must use satfinite PTX”（转换必须使用 satfinite PTX）。解释器还漏掉了另外四件对低精度很重要的事：

- **最小的 $K$。** 编译后的 `tl.dot` 对 FP8 操作数要求 $K\ge32$，对 16 位操作数为 16，fp32 为 8，fp64 为 4（NVIDIA 后端 [`compiler.py`](https://github.com/triton-lang/triton/blob/v3.9.0/third_party/nvidia/backend/compiler.py#L20-L34) 中的 `min_dot_size`）；解释器的下限是 1。E4M3 分块的 16 × 16 乘积在解释器中能运行，而且精确，为 H100 编译时却失败，报错“Input shapes should have M >= 1, N >= 1 and K >= 32”。
- **Hopper 上 FP8 的累加方式**以及 `max_num_imprecise_acc` 的效果。解释器并不模拟这一硬件行为。
- **除法。** Triton 对 fp32 的 `/` 编译成 `div.full.f32`，而不是 `tl.math.div_rn` 的 `div.rn.f32`，后者被它的文档称为“precise division (rounding to nearest wrt the IEEE standard)”（精确除法，按 IEEE 标准就近舍入）；解释器中的 NumPy 按 IEEE 舍入做除法。在 GPU 上字节必须与 PyTorch 相同的量化器，要用 `div_rn` 做除法（练习 11.3）。
- fp32 `tl.dot` 所用的 **TF32**，模块 4 已经展示过。

所以，这样测试低精度 kernel：

1. **在主机端用 PyTorch 量化**，把 FP8 张量传给 kernel。本例的有限 FP8 输入可以精确加宽。解释器在这里用 fp32 累加 `tl.dot`，所以长点积仍可能有舍入误差。
2. **用同样的量化值和缩放因子构建参照**，在 float64 中计算。这就能单独测出 kernel 的误差，包括 fp32 缩放和求和误差，这里低于 $10^{-7}$。与 fp32 相比的误差要另外测量：它属于格式，而不属于 kernel。
3. **逐位比较量化值**，用 `q.view(torch.uint8)`。在正规数的同一个二进制量级内，E4M3 的一个步长是值的 6.7% 到 12.5%，宽到能容下一个步长的容差，也会放过错误的舍入。
4. **把转换误差和计算误差分开。** 加载 bf16 后立即加宽。若只有最后一次 fp32 到 bf16 的转换不同，截断与就近舍入可能相差一个步长。对同一有限输入用同一规则舍入，应要求结果逐位相同。测试完整 kernel 时，要根据累加精度、归约长度和相消程度选择容差。单次正确舍入的半步误差界不能用作整个归约的误差界。
5. **在 GPU 上测试只有 GPU 才做的事**：kernel 内的量化器要逐位比较，FP8 乘积要用考虑到 H100 累加方式的容差，或者设置 `max_num_imprecise_acc`，还有速度（模块 9）。

这些现象针对固定版本的 [Triton 3.9.0 解释器](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/runtime/interpreter.py)。换版本或向上游报告问题之前，要先重新运行这些最小复现示例。

::: compute FP8、MX 与解释器的缺陷：检验与编译
第一段代码是本课所用的项目库：`kernels.py` 中的编译辅助函数，以及新代码。`quantize` 和 `quantize_mx` 用 PyTorch 的转换做量化，分别按块和按 MXFP8（Rouhani 等的算法 1）。`fp8_matmul_kernel` 是模块 4 的 `matmul_kernel` 加上 FP8 输入、三种缩放因子布局（`SCALE`），以及作为 constexpr 的 `tl.dot` 参数 `max_num_imprecise_acc`（`IMPRECISE`）；它的启动器（launcher）`fp8_matmul` 写出 fp32 结果，因为在这里存储 bf16 会被截断。`mx_matmul_kernel` 调用 `tl.dot_scaled`。四个小 kernel 暴露解释器与 GPU 之间的差别：`cast_kernel`、`bf16_ops_kernel`、`small_dot_kernel` 和 `divide_kernel`。第二段代码打印 (1) 五种方案在带巨大离群值的激活上的量化误差，以及离群值增大时的情况；(2) FP8 矩阵乘法与同样的量化值的对照，涵盖每种缩放因子布局和 $B$ 的两种存储方向；(3) MXFP8 上的 `tl.dot_scaled`；(4) 为 A100、H100 和 B200 编译的代码；以及 (5) 解释器的缺陷与 PyTorch 的对照，以及 GPU 改用的指令。它不打印任何计时，约需 10 秒，大部分时间花在 17 次编译上，这些编译在单独的进程中每次并行四个。
```python
# GPU Kernels with Triton, Lesson 11: the project's library as this lesson uses it (kernels.py: the compiling
# helpers and the Lesson 4 matmul, extended to FP8 with scales), FP8 and MX quantisers built on PyTorch's own
# conversions, a tl.dot_scaled kernel, and four small kernels that show where the interpreter and a GPU differ.
# Triton 3.9.0, PyTorch 2.16.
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
from types import SimpleNamespace

import torch
import triton
import triton.language as tl

torch.set_num_threads(1)                     # the references' float sums depend on the thread count
E4M3, E5M2 = torch.float8_e4m3fn, torch.float8_e5m2
FP8_MAX = {E4M3: 448.0, E5M2: 57344.0}       # the largest finite values (Maths for AI and LLMs, Module 19)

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
    TRITON_INTERPRET (Lesson 3). signature maps each runtime argument to its type ("*fp8e4nv", "i32"); constexprs
    fixes the tl.constexpr arguments and any integer equal to 1 (a unit stride), as Triton's launcher would;
    `aligned` names the integers that are multiples of 16. Pointers are taken to be 16-byte aligned, as
    PyTorch's tensors are. Returns .asm (each stage's text; the binary as bytes) and .metadata."""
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
    memory Triton allocates per program (metadata.shared), and registers and per-thread stack or scratch bytes,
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
        facts["spill_bytes"] = int(re.search(r"STACK:(\d+)", usage).group(1))   # stack size, not a count of spills
    else:
        facts["registers"] = int(re.search(r"; NumVgprs: (\d+)", code).group(1))
        facts["spill_bytes"] = int(re.search(r"; ScratchSize: (\d+)", code).group(1))
        facts["occupancy"] = int(re.search(r"; Occupancy: (\d+)", code).group(1))   # waves per SIMD
    return facts


# ------------------------------------------------------------------------------ quantising, with PyTorch's casts

def quantize(x, rows, cols, fmt=E4M3):
    """Quantise a 2-D x to FP8 in blocks of rows x cols: each block gets the fp32 scale amax / (the format's
    largest value), so its largest |value| lands on the largest FP8 number, and x / scale is rounded by PyTorch's
    own conversion (to nearest even; e4m3 saturates at 448). Returns the FP8 tensor q, the scales, one per block,
    as a (rows of blocks) x (columns of blocks) fp32 tensor, and the dequantised q * scale in float64 (exact)."""
    R, C = x.shape
    blocks = x.reshape(R // rows, rows, C // cols, cols)
    amax = blocks.abs().amax(dim=(1, 3), keepdim=True)
    scale = torch.where(amax > 0, (amax / FP8_MAX[fmt]).clamp_min(torch.finfo(x.dtype).tiny), torch.ones_like(amax))
    q = (blocks / scale).to(fmt)
    return q.reshape(R, C), scale.reshape(R // rows, C // cols), (q.double() * scale).reshape(R, C)


def quantize_mx(x):
    """MXFP8 (E4M3) along each row: every 32 consecutive elements share a power-of-two scale 2^e, stored as the
    E8M0 byte e + 127. As Rouhani and others (2023), Algorithm 1: e = floor(log2(amax)) - 8, since E4M3's largest
    normal number is 1.75 x 2^8, and elements above 448 after scaling are clamped (PyTorch's e4m3 cast saturates).
    Returns q, the scale bytes (rows x columns/32, uint8) and the dequantised values in float64."""
    R, C = x.shape
    blocks = x.reshape(R, C // 32, 32)
    amax = blocks.abs().amax(dim=2, keepdim=True)
    # E8M0 encodes exponents -127...127, and 255 means NaN. Use scale 1 for an all-zero block.
    e = torch.where(amax > 0, (torch.floor(torch.log2(amax)) - 8).clamp_min(-127), torch.zeros_like(amax))
    q = (blocks / torch.exp2(e)).to(E4M3)
    return q.reshape(R, C), (e + 127).to(torch.uint8).reshape(R, C // 32), (q.double() * torch.exp2(e)).reshape(R, C)


# ------------------------------------------------------------------------- Lesson 11: an FP8 matmul with scales

@triton.jit
def fp8_matmul_kernel(a_ptr, b_ptr, c_ptr, sa_ptr, sb_ptr, M, N, K, stride_am, stride_ak, stride_bk, stride_bn,
                      stride_cm, stride_cn, BM: tl.constexpr, BN: tl.constexpr, BK: tl.constexpr,
                      GROUP_M: tl.constexpr, SCALE: tl.constexpr, IMPRECISE: tl.constexpr):
    # matmul_kernel (Lesson 4) for FP8 A and B with scales: C = (s_A q_A)(s_B q_B), the products of the FP8 values
    # summed in fp32. SCALE says how the scales are laid out, and so where they can be applied:
    #   "tensor": one scale each, sa_ptr[0] and sb_ptr[0]: on the accumulator, once, after the K loop;
    #   "row":    one per row of A, sa_ptr[M], and per column of B, sb_ptr[N]: after the loop too;
    #   "block":  one per 1 x 128 tile of A, sa_ptr[M, K/128], and per 128 x 128 block of B, sb_ptr[K/128, N/128].
    #             These change along K, so each step's partial product is scaled before it is added (BK = 128).
    # IMPRECISE is tl.dot's max_num_imprecise_acc, which on an H100 bounds how far along K the tensor cores
    # accumulate FP8 products before the sum is added into fp32 registers (None: the target's default).
    pid = tl.program_id(0)
    num_pid_m = tl.cdiv(M, BM)
    num_pid_n = tl.cdiv(N, BN)
    num_pid_in_group = GROUP_M * num_pid_n
    group_id = pid // num_pid_in_group
    first_pid_m = group_id * GROUP_M
    group_size_m = min(num_pid_m - first_pid_m, GROUP_M)   # the last group may be shorter
    pid_m = first_pid_m + ((pid % num_pid_in_group) % group_size_m)
    pid_n = (pid % num_pid_in_group) // group_size_m

    offs_am = (pid_m * BM + tl.arange(0, BM)) % M          # wrap round: in bounds, never stored (Lesson 4)
    offs_bn = (pid_n * BN + tl.arange(0, BN)) % N
    offs_k = tl.arange(0, BK)
    a_ptrs = a_ptr + offs_am[:, None] * stride_am + offs_k[None, :] * stride_ak
    b_ptrs = b_ptr + offs_k[:, None] * stride_bk + offs_bn[None, :] * stride_bn
    acc = tl.zeros((BM, BN), dtype=tl.float32)
    for k in range(0, tl.cdiv(K, BK)):
        a = tl.load(a_ptrs, mask=offs_k[None, :] < K - k * BK, other=0.0)
        b = tl.load(b_ptrs, mask=offs_k[:, None] < K - k * BK, other=0.0)
        if SCALE == "block":
            tl.static_assert(BK == 128)
            sa = tl.load(sa_ptr + offs_am * tl.cdiv(K, 128) + k)             # this step's tile of each row
            sb = tl.load(sb_ptr + k * tl.cdiv(N, 128) + offs_bn // 128)      # this step's block of each column
            acc += tl.dot(a, b, max_num_imprecise_acc=IMPRECISE) * (sa[:, None] * sb[None, :])
        else:
            acc = tl.dot(a, b, acc, max_num_imprecise_acc=IMPRECISE)
        a_ptrs += BK * stride_ak
        b_ptrs += BK * stride_bk
    if SCALE == "tensor":
        acc = acc * (tl.load(sa_ptr) * tl.load(sb_ptr))
    elif SCALE == "row":
        acc = acc * (tl.load(sa_ptr + offs_am)[:, None] * tl.load(sb_ptr + offs_bn)[None, :])

    offs_cm = pid_m * BM + tl.arange(0, BM)
    offs_cn = pid_n * BN + tl.arange(0, BN)
    c_ptrs = c_ptr + offs_cm[:, None] * stride_cm + offs_cn[None, :] * stride_cn
    tl.store(c_ptrs, acc.to(c_ptr.dtype.element_ty), mask=(offs_cm[:, None] < M) & (offs_cn[None, :] < N))


def fp8_matmul(qa, sa, qb, sb, scale, BM=32, BN=64, BK=128, group_m=8, imprecise=None, num_warps=4, num_stages=3):
    """(s_A q_A)(s_B q_B) in fp32 for FP8 q_A [M, K] and q_B [K, N] and their scales, laid out as `quantize`
    returns them for SCALE "tensor" (blocks of M x K and K x N), "row" (1 x K and K x 1) or "block" (1 x 128 and
    128 x 128). On a GPU, 128 x 128 x 128 tiles want num_warps=8, as part 4 compiles them; the interpreter
    ignores both launch options."""
    (M, K), (K2, N) = qa.shape, qb.shape
    if min(M, N, K) <= 0 or K != K2 or qa.dtype != qb.dtype or qa.dtype not in FP8_MAX:
        raise ValueError("expected nonempty compatible FP8 matrices with matching dtypes")
    shapes = {"tensor": ((1, 1), (1, 1)), "row": ((M, 1), (1, N)),
              "block": ((M, triton.cdiv(K, 128)), (triton.cdiv(K, 128), triton.cdiv(N, 128)))}
    if shapes.get(scale) != (sa.shape, sb.shape) or sa.dtype != torch.float32 or sb.dtype != torch.float32:
        raise ValueError("wrong scale layout, shape or dtype")
    if not qa.device == qb.device == sa.device == sb.device:
        raise ValueError("all inputs must be on one device")
    c = torch.empty(M, N, device=qa.device, dtype=torch.float32)
    grid = (triton.cdiv(M, BM) * triton.cdiv(N, BN),)
    fp8_matmul_kernel[grid](qa, qb, c, sa.contiguous(), sb.contiguous(), M, N, K, qa.stride(0), qa.stride(1),
                            qb.stride(0), qb.stride(1), c.stride(0), c.stride(1), BM=BM, BN=BN, BK=BK,
                            GROUP_M=group_m, SCALE=scale, IMPRECISE=imprecise, num_warps=num_warps,
                            num_stages=num_stages)
    return c


# ------------------------------------------------------------------- Lesson 11: microscaling with tl.dot_scaled

@triton.jit
def mx_matmul_kernel(a_ptr, as_ptr, b_ptr, bs_ptr, c_ptr, M, N, K, BM: tl.constexpr, BN: tl.constexpr,
                     BK: tl.constexpr, FMT: tl.constexpr):
    # C = A @ B for MX operands: FMT "e4m3" or "e5m2" (MXFP8, one byte per element) or "e2m1" (MXFP4, two elements
    # per byte, the first in the low four bits), row-major, with one E8M0 scale byte per 32 elements along K:
    # as_ptr [M, K/32], and bs_ptr [N, K/32], which tl.dot_scaled wants not transposed. M, N and K must be
    # multiples of BM, BN and BK, so no masks.
    PACK: tl.constexpr = 2 if FMT == "e2m1" else 1
    offs_m = tl.program_id(0) * BM + tl.arange(0, BM)
    offs_n = tl.program_id(1) * BN + tl.arange(0, BN)
    offs_ka = tl.arange(0, BK // PACK)
    offs_s = tl.arange(0, BK // 32)
    acc = tl.zeros((BM, BN), dtype=tl.float32)
    for k in range(0, K, BK):
        a = tl.load(a_ptr + offs_m[:, None] * (K // PACK) + (k // PACK + offs_ka)[None, :])
        b = tl.load(b_ptr + (k // PACK + offs_ka)[:, None] * N + offs_n[None, :])
        sa = tl.load(as_ptr + offs_m[:, None] * (K // 32) + (k // 32 + offs_s)[None, :])
        sb = tl.load(bs_ptr + offs_n[:, None] * (K // 32) + (k // 32 + offs_s)[None, :])
        acc = tl.dot_scaled(a, sa, FMT, b, sb, FMT, acc)
    tl.store(c_ptr + offs_m[:, None] * N + offs_n[None, :], acc)


def mx_matmul(qa, sa, qb, sb, fmt="e4m3", BM=32, BN=32, BK=64):
    """A @ B for MXFP8 operands: q_A [M, K] with scale bytes [M, K/32], q_B [K, N] with scale bytes [N, K/32]."""
    (M, K), (K2, N) = qa.shape, qb.shape
    expected = {"e4m3": E4M3, "e5m2": E5M2}.get(fmt)
    if expected is None or qa.dtype != expected or qb.dtype != expected:
        raise ValueError("this launcher accepts matching MXFP8 operands only")
    if min(M, N, K, BM, BN, BK) <= 0 or K != K2 or M % BM or N % BN or K % BK or BK % 32:
        raise ValueError("MX kernel requires complete tiles and scale groups")
    if sa.shape != (M, K // 32) or sb.shape != (N, K // 32) or sa.dtype != torch.uint8 or sb.dtype != torch.uint8:
        raise ValueError("wrong MX scale layout or dtype")
    if not all(t.device == qa.device and t.is_contiguous() for t in (qa, qb, sa, sb)):
        raise ValueError("MX kernel requires contiguous inputs on one device")
    c = torch.empty(M, N, device=qa.device, dtype=torch.float32)
    mx_matmul_kernel[(M // BM, N // BN)](qa, sa, qb, sb, c, M, N, K, BM=BM, BN=BN, BK=BK, FMT=fmt)
    return c


# -------------------------------------------------------------- four kernels that expose the interpreter's bugs

@triton.jit
def cast_kernel(x_ptr, y_ptr, n, BLOCK: tl.constexpr):
    # Load fp32 and store it as y's type: the conversion a kernel does when it writes bf16 or FP8.
    offs = tl.program_id(0) * BLOCK + tl.arange(0, BLOCK)
    mask = offs < n
    tl.store(y_ptr + offs, tl.load(x_ptr + offs, mask=mask).to(y_ptr.dtype.element_ty), mask=mask)


@triton.jit
def bf16_ops_kernel(x_ptr, y_ptr, add_ptr, mul_ptr, max_ptr, n, BLOCK: tl.constexpr):
    # x + y, x * y and max(x, y) in the inputs' own type, bf16 here.
    offs = tl.arange(0, BLOCK)
    mask = offs < n
    x = tl.load(x_ptr + offs, mask=mask)
    y = tl.load(y_ptr + offs, mask=mask)
    tl.store(add_ptr + offs, x + y, mask=mask)
    tl.store(mul_ptr + offs, x * y, mask=mask)
    tl.store(max_ptr + offs, tl.maximum(x, y), mask=mask)


@triton.jit
def small_dot_kernel(a_ptr, b_ptr, c_ptr, BK: tl.constexpr):
    # One 16 x BK times BK x 16 product, to find the smallest K a compiled tl.dot accepts.
    r = tl.arange(0, 16)
    k = tl.arange(0, BK)
    a = tl.load(a_ptr + r[:, None] * BK + k[None, :])
    b = tl.load(b_ptr + k[:, None] * 16 + r[None, :])
    tl.store(c_ptr + r[:, None] * 16 + r[None, :], tl.dot(a, b))


@triton.jit
def divide_kernel(x_ptr, s_ptr, y_ptr, n, PRECISE: tl.constexpr, BLOCK: tl.constexpr):
    # x / s in fp32, with Triton's `/` or with tl.math.div_rn, the division its documentation calls precise.
    offs = tl.program_id(0) * BLOCK + tl.arange(0, BLOCK)
    mask = offs < n
    x = tl.load(x_ptr + offs, mask=mask)
    s = tl.load(s_ptr)
    tl.store(y_ptr + offs, tl.math.div_rn(x, s) if PRECISE else x / s, mask=mask)
```
```python
from concurrent.futures import ThreadPoolExecutor


def rel_err(out, ref, where=None):
    """||out - ref|| / ||ref|| in float64, over the entries `where` selects (all if None)."""
    out, ref = out.double(), ref.double()
    if where is not None:
        out, ref = out[where], ref[where]
    diff, scale = (out - ref).norm(), ref.norm()
    return (diff / scale if scale else diff).item() if torch.isfinite(diff) else float("inf")


def hidden_states(tokens=256, width=4096, grow=1.0, seed=0, every_token=False):
    """Activations shaped like a hidden state of LLaMA2-7B as Sun and others (2024) report it: median |x| of 0.2,
    and four massive activations, 2,622, 1,547, 802 and 477.3 in magnitude, in two fixed feature dimensions of
    the first two tokens. `grow` multiplies the four; every_token puts 2,622 and -1,547 in those two features of
    every token instead."""
    g = torch.Generator().manual_seed(seed)
    x = torch.randn(tokens, width, generator=g) * (0.2 / 0.6745)      # a normal's median |x| is 0.6745 sigma
    c1, c2 = torch.randperm(width, generator=g)[:2].tolist()
    if every_token:
        x[:, c1], x[:, c2] = 2622.0 * grow, -1547.0 * grow
        return x
    for (t, c), v in zip(((0, c1), (0, c2), (1, c1), (1, c2)), (2622.0, -1547.0, 802.0, -477.3)):
        x[t, c] = v * grow
    return x


def below_normal(q, x):
    """The share of x's nonzero entries whose FP8 value q is below the format's smallest normal number."""
    return ((q.float().abs() < torch.finfo(q.dtype).smallest_normal) & (x != 0)).float().mean().item()


print("1. Quantising activations with massive outliers to FP8 (256 tokens x 4,096 features)")
x = hidden_states()
w = torch.randn(4096, 1024, generator=torch.Generator().manual_seed(1)) * 0.02   # weights, K x N
massive = x.abs() > 100
plain = ~massive.any(1)                                               # the tokens without a massive activation
print(f"   median |x| {x.abs().median():.3f}, largest {x.abs().max():,.0f}; massive activations: {int(massive.sum())}")
SCHEMES = {   # name: (quantise x, quantise w), each returning (q, scales, dequantised)
    "e4m3, one scale per tensor": (lambda x: quantize(x, *x.shape), lambda w: quantize(w, *w.shape)),
    "e5m2, one scale per tensor": (lambda x: quantize(x, *x.shape, E5M2), lambda w: quantize(w, *w.shape, E5M2)),
    "e4m3, per row / per column": (lambda x: quantize(x, 1, x.shape[1]), lambda w: quantize(w, w.shape[0], 1)),
    "e4m3, 1 x 128 / 128 x 128": (lambda x: quantize(x, 1, 128), lambda w: quantize(w, 128, 128)),
    "MXFP8, 1 x 32, powers of 2": (lambda x: quantize_mx(x), lambda w: [t.t() for t in quantize_mx(w.t().contiguous())]),
}
exact = x.double() @ w.double()
print("   scheme (x / w)               x error  x below normal  x zero  w error  product error")
for name, (qx_, qw_) in SCHEMES.items():
    qx, _, dx = qx_(x)
    qw, _, dw = qw_(w)
    below = below_normal(qx, x)
    zero = ((qx.float() == 0) & (x != 0)).float().mean().item()
    print(f"   {name:27s} {rel_err(dx, x, ~massive):7.2%}  {below:14.2%}  {zero:6.2%}  {rel_err(dw, w):7.2%}  "
          f"{rel_err(dx @ dw, exact, plain):13.2%}")
print("   x error: over the ordinary entries; product error: over the 254 tokens without a massive activation")
for grow in (4, 16):
    xg = hidden_states(grow=grow)
    q, _, dq = quantize(xg, *xg.shape)
    zero = ((q.float() == 0) & (xg != 0)).float().mean().item()
    print(f"   outliers {grow:2d} times larger (largest {2622 * grow:,}): one scale per tensor {rel_err(dq, xg, xg.abs() <= 100):.2%} "
          f"({zero:.1%} become 0), 1 x 128 tiles {rel_err(quantize(xg, 1, 128)[2], xg, xg.abs() <= 100):.2%}")
xf = hidden_states(every_token=True)
(qr, _, dr), (qt, _, dt) = quantize(xf, 1, 4096), quantize(xf, 1, 128)
print(f"   2,622 and -1,547 in two features of every token: one scale per row {rel_err(dr, xf, xf.abs() <= 100):.2%} "
      f"({below_normal(qr, xf):.1%} below normal), 1 x 128 tiles {rel_err(dt, xf, xf.abs() <= 100):.2%} "
      f"({below_normal(qt, xf):.1%})")
blocks = x.reshape(256, 128, 32)
e = torch.floor(torch.log2(blocks.abs().amax(2, keepdim=True))) - 8
clamped = (blocks / torch.exp2(e)).abs() > 448
err = quantize_mx(x)[2].reshape(256, 128, 32) - blocks.double()
print(f"   MXFP8 clamps in {clamped.any(2).float().mean():.0%} of its blocks: {clamped.float().mean():.2%} of the entries, "
      f"{(err[clamped].norm() ** 2 / err.norm() ** 2).item():.0%} of the squared error")

print("\n2. The FP8 matmul in the interpreter, inputs quantised by PyTorch (M 50, K 256, N 256; BM 32, BN 64, BK 128)")
xs = hidden_states(tokens=50, width=256, seed=2)
ws = torch.randn(256, 256, generator=torch.Generator().manual_seed(3)) * 0.02   # two blocks of 128 along K and N
LAYOUT = {"tensor": ((50, 256), (256, 256)), "row": ((1, 256), (256, 1)), "block": ((1, 128), (128, 128))}
for scale, ((ra, ca), (rb, cb)) in LAYOUT.items():
    qa, sa, da = quantize(xs, ra, ca)
    qb, sb, db = quantize(ws, rb, cb)
    c = fp8_matmul(qa, sa, qb, sb, scale)
    err = rel_err(c, da @ db)                           # the same FP8 values and scales, multiplied in float64
    print(f"   {scale:6s} scales {str(tuple(sa.shape)):9s} and {str(tuple(sb.shape)):9s}: against the same quantised values "
          f"{err:.1e}, within 1e-6: {err <= 1e-6}; against fp32 {rel_err(c, xs @ ws):.2%}")
    if scale == "row":
        kmajor = qb.t().contiguous().t()                # stored N x K, as nn.Linear stores its weight
        print(f"   row    scales, B stored N x K (strides {kmajor.stride()}): identical result: "
              f"{torch.equal(fp8_matmul(qa, sa, kmajor, sb, scale), c)}")

print("\n3. tl.dot_scaled on MXFP8 (e4m3, 32-element blocks, E8M0 scales) in the interpreter (M 64, K 256, N 64)")
zero_q, zero_scale, zero_dq = quantize_mx(torch.zeros(1, 32))
assert zero_scale.item() == 127 and zero_q.float().count_nonzero() == 0 and zero_dq.count_nonzero() == 0
xm, wm = hidden_states(tokens=64, width=256, seed=5), ws[:, :64]
qa, sa, da = quantize_mx(xm)
qbt, sbt, dbt = quantize_mx(wm.t().contiguous())                    # B's blocks run along K: quantise B's columns
print(f"   first scale bytes of A {sa[0, :4].tolist()}: 2^{(sa[0, :4].int() - 127).tolist()}; read as "
      f"torch.float8_e8m0fnu {sa[0, :4].view(torch.float8_e8m0fnu).float().tolist()}")
c = mx_matmul(qa, sa, qbt.t().contiguous(), sbt)
err = rel_err(c, da @ dbt.t())
print(f"   against the same MX values {err:.1e}, within 1e-6: {err <= 1e-6}; against fp32 {rel_err(c, xm @ wm):.2%}")

print("\n4. Compiled: the FP8 matmul with 128 x 128 x 128 tiles, 8 warps, 3 stages; tl.dot_scaled with 4 warps")
FSIG = {"a_ptr": "*fp8e4nv", "b_ptr": "*fp8e4nv", "c_ptr": "*fp32", "sa_ptr": "*fp32", "sb_ptr": "*fp32",
        "M": "i32", "N": "i32", "K": "i32", "stride_am": "i32", "stride_ak": "i32", "stride_bk": "i32",
        "stride_bn": "i32", "stride_cm": "i32", "stride_cn": "i32"}
MSIG = {"a_ptr": "*fp8e4nv", "as_ptr": "*u8", "b_ptr": "*fp8e4nv", "bs_ptr": "*u8", "c_ptr": "*fp32",
        "M": "i32", "N": "i32", "K": "i32"}
COUNT = ("mma.sync", "wgmma.mma_async", "tcgen05.mma", "tcgen05.ld", "tcgen05.st", "cp.async.cg", "ld.global",
         "prmt", "st.shared", "add.f32", "fma.rn.f32")


def build(job):
    """job: (label, kernel, target, signature, constexprs, aligned). Returns (compiled, facts), or (None, the
    error's kind and its cause) when the compiler refuses."""
    label, kernel, target, sig, consts, aligned = job
    try:
        compiled = compile_for(kernel, target, sig, consts, num_warps=8 if kernel is fp8_matmul_kernel else 4,
                               num_stages=3, aligned=aligned)
        return compiled, compiled_facts(compiled, COUNT)
    except RuntimeError as e:
        lines = [l.strip() for l in str(e).splitlines() if re.match(r"\s*([\w.]+Error\b|\w+Error\()", l)]
        kind = "CompilationError" if any("CompilationError" in l for l in lines) else lines[-1].split(":")[0]
        return None, f"{kind}: {next(l for l in lines if 'CompilationError' not in l)}"


def fp8(target, scale="row", imprecise=None, kmajor=False, sig=FSIG):
    """A job for fp8_matmul_kernel; kmajor: B stored N x K (its K stride is 1), else K x N (its N stride is 1)."""
    unit = dict(stride_ak=1, stride_cn=1, **({"stride_bk": 1} if kmajor else {"stride_bn": 1}))
    label = f"{'e4m3' if sig is FSIG else 'e5m2'}, {scale} scales, B {'N x K' if kmajor else 'K x N'}"
    label += f", max_num_imprecise_acc={imprecise}" if imprecise else ""
    return (label, fp8_matmul_kernel, target, sig, dict(BM=128, BN=128, BK=128, GROUP_M=8, SCALE=scale,
            IMPRECISE=imprecise, **unit), ("M", "N", "K", "stride_am", "stride_bn" if kmajor else "stride_bk", "stride_cm"))


def mx(target, fmt):
    sig = MSIG if fmt == "e4m3" else {k: v.replace("fp8e4nv", "u8") for k, v in MSIG.items()}
    return (f"{'MXFP8 e4m3' if fmt == 'e4m3' else 'MXFP4 e2m1'}, tl.dot_scaled", mx_matmul_kernel, target, sig,
            dict(BM=128, BN=128, BK=128, FMT=fmt), ("M", "N", "K"))


E5 = {k: v.replace("fp8e4nv", "fp8e5") for k, v in FSIG.items()}
JOBS = [fp8("sm_80"), fp8("sm_80", sig=E5), fp8("sm_90"), fp8("sm_90", kmajor=True),
        fp8("sm_90", imprecise=128, kmajor=True), fp8("sm_90", "block", kmajor=True), fp8("sm_100"),
        fp8("sm_100", kmajor=True), fp8("sm_100", "block", kmajor=True), mx("sm_90", "e4m3"), mx("sm_100", "e4m3"),
        mx("sm_100", "e2m1"),
        ("tl.dot of 16 x 16 e4m3 tiles", small_dot_kernel, "sm_90",
         {"a_ptr": "*fp8e4nv", "b_ptr": "*fp8e4nv", "c_ptr": "*fp32"}, {"BK": 16}, ())]
JOBS += [(f"fp32 stored as {dt}", cast_kernel, "sm_90", {"x_ptr": "*fp32", "y_ptr": f"*{dt}", "n": "i32"},
          {"BLOCK": 1024}, ("n",)) for dt in ("bf16", "fp8e4nv")]
JOBS += [(f"fp32 division, {'tl.math.div_rn' if p else '/'}", divide_kernel, "sm_90",
          {"x_ptr": "*fp32", "s_ptr": "*fp32", "y_ptr": "*fp32", "n": "i32"}, {"PRECISE": p, "BLOCK": 1024}, ("n",))
         for p in (False, True)]
with ThreadPoolExecutor(4) as pool:            # each compile runs in its own process, four at a time
    BUILT = list(zip(JOBS, pool.map(build, JOBS)))


def opcodes(ptx, *prefixes):
    """The distinct full opcodes in ptx that start with one of the prefixes, in order of appearance."""
    found = []
    for line in ptx.splitlines():
        words = [w.rstrip(";") for w in line.split() if not w.startswith("@")]
        if words and words[0].startswith(prefixes) and words[0] not in found:
            found.append(words[0])
    return found


for (label, kernel, target, *_), (compiled, f) in BUILT:
    if kernel in (cast_kernel, divide_kernel):
        continue
    if compiled is None:
        print(f"   {target:6s} {label}: {f}")
        continue
    counts = ", ".join(f"{v} {k}" for k, v in f["count"].items() if v)
    print(f"   {target:6s} {label}: {f['registers']} registers, {f['spill_bytes']} stack, {f['shared']:,} shared")
    print(f"          {' '.join(opcodes(compiled.asm['ptx'], 'mma.sync', 'wgmma.mma_async', 'tcgen05.mma', 'cvt.rn.f16x2'))}")
    print(f"          PTX sites: {counts}")
print(f"   1.5 as e5m2 is 0x{torch.tensor(1.5).to(E5M2).view(torch.uint8).item():02X}, as fp16 "
      f"0x{torch.tensor(1.5, dtype=torch.float16).view(torch.int16).item():04X}: e5m2 is the top byte of fp16")

print("\n5. The interpreter's low-precision bugs, against PyTorch's conversions and arithmetic")
x16 = torch.tensor([1.0, 1.5, 1.0, -1.0], dtype=torch.bfloat16)
y16 = torch.tensor([1.0, 1.5, 1.0, 2.0], dtype=torch.bfloat16)
add, mul, big = (torch.empty(4, dtype=torch.bfloat16) for _ in range(3))
bf16_ops_kernel[(1,)](x16, y16, add, mul, big, 4, BLOCK=4)
bits = lambda t: " ".join(f"0x{v & 0xFFFF:04X}" for v in t.view(torch.int16).tolist())
show = lambda t: "[" + ", ".join(f"{v:.4g}" for v in t.float().tolist()) + "]"
print(f"   bf16 x = {show(x16)}, bit patterns {bits(x16)}")
print(f"   bf16 y = {show(y16)}, bit patterns {bits(y16)}")
print(f"   x + y      interpreter {show(add)} ({bits(add)}); PyTorch {show(x16 + y16)}")
print(f"   x * y      interpreter {show(mul)}; PyTorch {show(x16 * y16)}")
print(f"   max(x, y)  interpreter {show(big)}; PyTorch {show(torch.maximum(x16, y16))}")


def cast(xs, dtype):
    """xs (fp32) stored as dtype by cast_kernel in the interpreter."""
    y = torch.empty(len(xs), dtype=dtype)
    cast_kernel[(triton.cdiv(len(xs), 65536),)](xs, y, len(xs), BLOCK=65536)
    return y


vals = torch.tensor([1 / 3, 400.0, 127.5, 500.0, -464.0, 1e-38, 0.005, 0.0155])
for dtype, vs in ((torch.bfloat16, vals[:1]), (E4M3, vals[1:])):
    print(f"   fp32 {[float(f'{v:.6g}') for v in vs.tolist()]} to {str(dtype)[6:]}:")
    print(f"      interpreter {cast(vs, dtype).float().tolist()}, PyTorch {vs.to(dtype).float().tolist()}")
r = torch.randn(65536, generator=torch.Generator().manual_seed(4)) * 4
y, ref = cast(r, torch.bfloat16), r.to(torch.bfloat16)
d = y.view(torch.int16) != ref.view(torch.int16)
step = (y.view(torch.int16).int() - ref.view(torch.int16).int()).abs()[d]
print(f"   fp32 to bf16, 65,536 random values: {int(d.sum()):,} differ from PyTorch, each by one step towards zero: "
      f"{bool((step == 1).all() and (y.float().abs()[d] < ref.float().abs()[d]).all())}")
allbf = torch.arange(-32768, 32768, dtype=torch.int32).to(torch.int16).view(torch.bfloat16).float()
allbf = allbf[torch.isfinite(allbf)]           # every finite bf16 value, as fp32
for dtype in (E4M3, E5M2):
    d = cast(allbf, dtype).view(torch.uint8) != allbf.to(dtype).view(torch.uint8)
    inside = allbf.abs() <= FP8_MAX[dtype]
    print(f"   fp32 to {str(dtype)[6:]:13s} on all {len(allbf):,} finite bf16 values: {int(d.sum()):,} differ, "
          f"{int((d & inside).sum()):,} of them within +-{FP8_MAX[dtype]:,.0f}")
for (label, kernel, target, *_), (compiled, f) in BUILT:
    if kernel in (cast_kernel, divide_kernel):
        print(f"   compiled for {target}, {label}: {opcodes(compiled.asm['ptx'], 'cvt.rn', 'div')}")
g = torch.Generator().manual_seed(6)
a8, b8 = torch.randn(16, 16, generator=g).to(E4M3), torch.randn(16, 16, generator=g).to(E4M3)
c = torch.empty(16, 16)
small_dot_kernel[(1,)](a8, b8, c, BK=16)
print(f"   tl.dot of 16 x 16 e4m3 tiles in the interpreter: runs, and exact: {torch.equal(c, (a8.double() @ b8.double()).float())}")
a16, b16 = a8.to(torch.bfloat16), b8.to(torch.bfloat16)              # the same values, exactly, in bf16
small_dot_kernel[(1,)](a16, b16, c, BK=16)
wrong = (c.double() - a16.double() @ b16.double()).abs().max().item()
small_dot_kernel[(1,)](a16.float(), b16.float(), c, BK=16)
print(f"   tl.dot of the same tiles in bf16: largest error {wrong:.1e}; widened to fp32 first: "
      f"{(c.double() - a16.double() @ b16.double()).abs().max().item():.1e}")
```
```output
1. Quantising activations with massive outliers to FP8 (256 tokens x 4,096 features)
   median |x| 0.200, largest 2,622; massive activations: 4
   scheme (x / w)               x error  x below normal  x zero  w error  product error
   e4m3, one scale per tensor    2.69%          22.79%   1.54%    2.65%          3.78%
   e5m2, one scale per tensor    5.25%           0.00%   0.00%    5.27%          7.45%
   e4m3, per row / per column    2.65%           0.13%   0.01%    2.65%          3.75%
   e4m3, 1 x 128 / 128 x 128     2.57%           0.01%   0.00%    2.65%          3.69%
   MXFP8, 1 x 32, powers of 2    2.87%           0.01%   0.00%    2.93%          4.10%
   x error: over the ordinary entries; product error: over the 254 tokens without a massive activation
   outliers  4 times larger (largest 10,488): one scale per tensor 4.54% (6.2% become 0), 1 x 128 tiles 2.57%
   outliers 16 times larger (largest 41,952): one scale per tensor 17.79% (24.2% become 0), 1 x 128 tiles 2.58%
   2,622 and -1,547 in two features of every token: one scale per row 2.69% (22.8% below normal), 1 x 128 tiles 2.58% (1.1%)
   MXFP8 clamps in 11% of its blocks: 0.48% of the entries, 15% of the squared error

2. The FP8 matmul in the interpreter, inputs quantised by PyTorch (M 50, K 256, N 256; BM 32, BN 64, BK 128)
   tensor scales (1, 1)    and (1, 1)   : against the same quantised values 8.4e-08, within 1e-6: True; against fp32 3.33%
   row    scales (50, 1)   and (1, 256) : against the same quantised values 6.7e-08, within 1e-6: True; against fp32 2.82%
   row    scales, B stored N x K (strides (1, 256)): identical result: True
   block  scales (50, 2)   and (2, 2)   : against the same quantised values 7.3e-08, within 1e-6: True; against fp32 2.77%

3. tl.dot_scaled on MXFP8 (e4m3, 32-element blocks, E8M0 scales) in the interpreter (M 64, K 256, N 64)
   first scale bytes of A [118, 129, 118, 118]: 2^[-9, 2, -9, -9]; read as torch.float8_e8m0fnu [0.001953125, 4.0, 0.001953125, 0.001953125]
   against the same MX values 5.2e-08, within 1e-6: True; against fp32 3.23%

4. Compiled: the FP8 matmul with 128 x 128 x 128 tiles, 8 warps, 3 stages; tl.dot_scaled with 4 warps
   sm_80  e4m3, row scales, B K x N: CompilationError: ValueError("type fp8e4nv not supported in this architecture. The supported fp8 dtypes are ('fp8e4b15', 'fp8e5')")
   sm_80  e5m2, row scales, B K x N: 196 registers, 0 stack, 65,536 shared
          mma.sync.aligned.m16n8k16.row.col.f32.f16.f16.f32
          PTX sites: 128 mma.sync, 12 cp.async.cg, 12 ld.global, 360 prmt, 16 st.shared
   sm_90  e4m3, row scales, B K x N: 128 registers, 0 stack, 65,536 shared
          wgmma.mma_async.sync.aligned.m64n128k32.f32.e4m3.e4m3
          PTX sites: 4 wgmma.mma_async, 12 cp.async.cg, 22 ld.global, 48 prmt, 80 st.shared
   sm_90  e4m3, row scales, B N x K: 126 registers, 0 stack, 98,304 shared
          wgmma.mma_async.sync.aligned.m64n128k32.f32.e4m3.e4m3
          PTX sites: 4 wgmma.mma_async, 24 cp.async.cg, 18 ld.global, 16 st.shared
   sm_90  e4m3, row scales, B N x K, max_num_imprecise_acc=128: 166 registers, 0 stack, 98,304 shared
          wgmma.mma_async.sync.aligned.m64n128k32.f32.e4m3.e4m3
          PTX sites: 4 wgmma.mma_async, 24 cp.async.cg, 18 ld.global, 16 st.shared, 64 add.f32
   sm_90  e4m3, block scales, B N x K: 255 registers, 0 stack, 98,304 shared
          wgmma.mma_async.sync.aligned.m64n128k32.f32.e4m3.e4m3
          PTX sites: 4 wgmma.mma_async, 24 cp.async.cg, 34 ld.global, 16 st.shared, 64 fma.rn.f32
   sm_100 e4m3, row scales, B K x N: 144 registers, 0 stack, 98,320 shared
          tcgen05.mma.cta_group::1.kind::f8f6f4
          PTX sites: 8 tcgen05.mma, 1 tcgen05.ld, 1 tcgen05.st, 32 cp.async.cg, 17 ld.global, 16 st.shared
   sm_100 e4m3, row scales, B N x K: 144 registers, 0 stack, 98,320 shared
          tcgen05.mma.cta_group::1.kind::f8f6f4
          PTX sites: 8 tcgen05.mma, 1 tcgen05.ld, 1 tcgen05.st, 32 cp.async.cg, 17 ld.global, 16 st.shared
   sm_100 e4m3, block scales, B N x K: 255 registers, 624 stack, 98,320 shared
          tcgen05.mma.cta_group::1.kind::f8f6f4
          PTX sites: 8 tcgen05.mma, 2 tcgen05.ld, 32 cp.async.cg, 130 ld.global, 16 st.shared, 64 fma.rn.f32
   sm_90  MXFP8 e4m3, tl.dot_scaled: 255 registers, 720 stack, 98,304 shared
          cvt.rn.f16x2.e4m3x2 wgmma.mma_async.sync.aligned.m64n128k16.f32.bf16.bf16
          PTX sites: 16 wgmma.mma_async, 24 cp.async.cg, 8 ld.global, 19 prmt, 163 st.shared
   sm_100 MXFP8 e4m3, tl.dot_scaled: 226 registers, 0 stack, 66,048 shared
          tcgen05.mma.cta_group::1.kind::mxf8f6f4.block_scale.block32
          PTX sites: 4 tcgen05.mma, 1 tcgen05.ld, 3 tcgen05.st, 48 cp.async.cg, 8 ld.global, 30 prmt, 32 st.shared
   sm_100 MXFP4 e2m1, tl.dot_scaled: 224 registers, 0 stack, 25,088 shared
          tcgen05.mma.cta_group::1.kind::mxf4.block_scale.block32
          PTX sites: 2 tcgen05.mma, 1 tcgen05.ld, 3 tcgen05.st, 12 ld.global, 78 prmt, 96 st.shared
   sm_90  tl.dot of 16 x 16 e4m3 tiles: CompilationError: AssertionError: Input shapes should have M >= 1, N >= 1 and K >= 32
   1.5 as e5m2 is 0x3E, as fp16 0x3E00: e5m2 is the top byte of fp16

5. The interpreter's low-precision bugs, against PyTorch's conversions and arithmetic
   bf16 x = [1, 1.5, 1, -1], bit patterns 0x3F80 0x3FC0 0x3F80 0xBF80
   bf16 y = [1, 1.5, 1, 2], bit patterns 0x3F80 0x3FC0 0x3F80 0x4000
   x + y      interpreter [1.701e+38, inf, 1.701e+38, -inf] (0x7F00 0x7F80 0x7F00 0xFF80); PyTorch [2, 3, 2, 1]
   x * y      interpreter [2, 2.524e-29, 2, 0]; PyTorch [1, 2.25, 1, -2]
   max(x, y)  interpreter [1, 1.5, 1, -1]; PyTorch [1, 1.5, 1, 2]
   fp32 [0.333333] to bfloat16:
      interpreter [0.33203125], PyTorch [0.333984375]
   fp32 [400.0, 127.5, 500.0, -464.0, 1e-38, 0.005, 0.0155] to float8_e4m3fn:
      interpreter [416.0, 64.0, 256.0, nan, 0.01171875, 0.00390625, 0.0078125], PyTorch [384.0, 128.0, 448.0, -448.0, 0.0, 0.005859375, 0.015625]
   fp32 to bf16, 65,536 random values: 32,660 differ from PyTorch, each by one step towards zero: True
   fp32 to float8_e4m3fn on all 65,280 finite bf16 values: 27,734 differ, 1,030 of them within +-448
   fp32 to float8_e5m2   on all 65,280 finite bf16 values: 22,798 differ, 1,294 of them within +-57,344
   compiled for sm_90, fp32 stored as bf16: ['cvt.rn.bf16x2.f32']
   compiled for sm_90, fp32 stored as fp8e4nv: ['cvt.rn.satfinite.e4m3x2.f32']
   compiled for sm_90, fp32 division, /: ['div.full.f32']
   compiled for sm_90, fp32 division, tl.math.div_rn: ['div.rn.f32']
   tl.dot of 16 x 16 e4m3 tiles in the interpreter: runs, and exact: True
   tl.dot of the same tiles in bf16: largest error 2.7e+10; widened to fp32 first: 0.0e+00
```
:::

在解释器中测试的每个缩放矩阵乘积 都与用同样的量化值构建的参照一致，差别在 fp32 的舍入之内：FP8 矩阵乘法为 $6.7\times10^{-8}$ 到 $8.4\times10^{-8}$，`tl.dot_scaled` 为 $5.2\times10^{-8}$。与 fp32 相比的量化误差，2.77% 到 3.33%，属于格式本身。编译后的代码展示了解释器展示不了的东西：A100 拒绝 E4M3，H100 的构建为方向存反的操作数增加的转置，`max_num_imprecise_acc` 和按块缩放因子带来的 fp32 加法，B200 构建为寄存器中的缩放分配的较大栈空间，以及不需这些栈空间的块缩放版本。缺陷在展示的每个值上都能复现，并给出第三节引用的穷举计数。下面可选的 GPU 测试在 Hopper 上按行、列缩放时改变累加提升间隔。按块缩放本来就每 128 个元素重置累加器。基准测试将预先量化的 FP8 输入、fp32 输出与 bf16 输入、bf16 输出的乘法比较，未计入量化耗时，和上面的理想化字节模型条件不同。使用有限的 fp32 输入，并保证量化块完整、索引偏移在有符号 32 位整数范围内（计时见模块 9）。

```python norun
# On an H100 or a B200: TRITON_INTERPRET=0 python fp8_bench.py, with the compute block's first block above this.
import triton.testing
torch.manual_seed(0)
M = N = K = 4096
x = torch.randn(M, K, device="cuda")
w = torch.randn(N, K, device="cuda") * 0.02                    # stored N x K, as nn.Linear keeps it
qa, sa, da = quantize(x, 1, 128)                               # 1 x 128 tiles of the activations
qw, sw, dw = quantize(w, 128, 128)                             # 128 x 128 blocks of the weight
qb, sb = qw.t(), sw.t().contiguous()                           # B = W^T, K-major: the layout FP8 wgmma wants
# A single scale per row or column lets the FP8 accumulator span K. Block scaling forces a reset every 128.
qar, sar, dar = quantize(x, 1, K)
qwr, swr, dwr = quantize(w, 1, K)
ref = dar @ dwr.t()
for imprecise in ((None, 128) if torch.cuda.get_device_capability()[0] == 9 else (None,)):
    c = fp8_matmul(qar, sar, qwr.t(), swr.t().contiguous(), "row", BM=128, BN=128, BK=128, imprecise=imprecise, num_warps=8)
    err = ((c.double() - ref).norm() / ref.norm()).item()
    print(f"max_num_imprecise_acc={imprecise}: error against the same quantised values {err:.1e}")
bf = (x.bfloat16(), w.bfloat16().t())
for name, fn in (("torch.matmul, bf16", lambda: bf[0] @ bf[1]),
                 ("fp8_matmul, 1 x 128 / 128 x 128",
                  lambda: fp8_matmul(qa, sa, qb, sb, "block", 128, 128, 128, num_warps=8))):
    ms = triton.testing.do_bench(fn, return_mode="median")
    print(f"{name}: {ms * 1e3:.0f} us, {2 * M * N * K / (ms * 1e-3) / 1e12:.0f} TFLOP/s")
```

## 本站相关内容 {#elsewhere}

[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html#formats) 从一种格式的位读出它的范围和精度，其中包括 FP8 的两种格式，并解释[混合精度](../ai-maths/module_19_ZH.html#mixed)、主权重和损失缩放。[AI 系列模块 8](../ai/module_08_ZH.html#s7) 在长时间训练运行的背景下讨论 bf16 和 FP8，包括 DeepSeek-V3 的分块和块，[AI 系列模块 10](../ai/module_10_ZH.html#s7) 为推理服务量化模型。[基础模型与预训练，模块 12](../llm/module_12_ZH.html#memory) 计算混合精度为每个参数保留的字节数，[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels) 在 autocast 下以 bf16 运行模型的矩阵乘积。[AI 系统，模块 4](../ai-systems/module_04_ZH.html#execution) 描述这些指令所驱动的张量核心。在本系列中，模块 1 讲解没有 GPU 时如何测试；模块 4 构建本课加上缩放因子的矩阵乘法，并一般性地讲解 `mma.sync`、`wgmma`、`tcgen05.mma` 和 TMA；模块 7 编写注意力 kernel，FlashAttention-3 在 H100 上也以 FP8 运行它；模块 9 在 GPU 上测量 kernel；模块 12 把本系列的 kernel 接入一个模型。

## 练习 {#exercises}

:::: exercise 一个块，两种缩放因子 {#ex-11-1} ★
把块 $(0.5,\ -3.2,\ 12,\ 0.01)$ 量化为 E4M3：(a) 用 fp32 缩放因子 $\max|x|/448$；(b) 用 MX 的算法 1 所选的 2 的幂缩放因子（补 28 个零得到完整的 MX 块）。给出每个缩放因子、FP8 值、反量化后的值及其相对误差。(c) 在这里哪个缩放因子更好？
::: solution
(a) $s=12/448=3/112\approx0.02679$。除以它之后，各值变为 $18.67$、$-119.47$、448 和 $0.3733$。E4M3 数在 16 与 32 之间相距 2，在 64 与 128 之间相距 8，在 0.25 与 0.5 之间相距 $2^{-5}$，所以它们舍入为 18、$-120$、448 和 0.375，代表 0.48214、$-3.2143$、12 和 0.010045：误差为 3.6%、0.45%、0 和 0.45%。

(b) $\lfloor\log_2 12\rfloor=3$，所以 $X=2^{3-8}=1/32$，存储为 E8M0 字节 122。各值变为 16、$-102.4$、384 和 0.32，舍入为 16、$-104$、384 和 0.3125，代表 0.5、$-3.25$、12 和 0.0097656：误差为 0、1.6%、0 和 2.3%。

(c) 两者都不是处处更好。两者都让每个值留在正规数范围内，所以每个误差都是普通的舍入误差，取决于值落在它所在的二进制量级（binade）中的什么位置，而移动缩放因子就移动了网格。fp32 缩放因子把最大值恰好放在 448 上；2 的幂把它留在 384，并让那些本身是缩放因子乘以 2 的幂的值（例如 0.5）保持精确。在更大的样本上，哪种方案更好取决于数据分布以及超过 448 后被钳制的频率。
```check
def e4m3_(v_):
    """Round to the nearest E4M3 number, ties to even, saturating at 448 (exact arithmetic)."""
    v_ = Rational(v_)
    if v_ == 0:
        return v_
    a_ = abs(v_)
    step_ = Integer(2)**(max(floor(log(a_, 2)), -6) - 3)
    n_ = a_/step_
    r_ = floor(n_ + Rational(1, 2)) if n_ - floor(n_) != Rational(1, 2) else floor(n_) + (floor(n_) % 2)
    return sign(v_)*min(r_*step_, 448)

blk_ = [Rational(1, 2), Rational(-16, 5), Integer(12), Rational(1, 100)]
sa_ = Rational(12, 448)
same(sa_, Rational(3, 112))
rounds(sa_, "0.02679")
rounds(blk_[0]/sa_, "18.67")
rounds(blk_[1]/sa_, "-119.47")
same(blk_[2]/sa_, 448)
rounds(blk_[3]/sa_, "0.3733")
same([e4m3_(v_/sa_) for v_ in blk_], [18, -120, 448, Rational(3, 8)])
deq_ = [e4m3_(v_/sa_)*sa_ for v_ in blk_]
rounds(deq_[0], "0.48214")
rounds(deq_[1], "-3.2143")
same(deq_[2], 12)
rounds(deq_[3], "0.010045")
rounds(abs(deq_[0]/blk_[0] - 1)*100, "3.6")
rounds(abs(deq_[1]/blk_[1] - 1)*100, "0.45")
rounds(abs(deq_[3]/blk_[3] - 1)*100, "0.45")
same(floor(log(12, 2)), 3)
X_ = Integer(2)**(3 - 8)
same(X_, Rational(1, 32))
same(3 - 8 + 127, 122)
same([v_/X_ for v_ in blk_], [16, Rational(-512, 5), 384, Rational(8, 25)])
same([e4m3_(v_/X_) for v_ in blk_], [16, -104, 384, Rational(5, 16)])
deqm_ = [e4m3_(v_/X_)*X_ for v_ in blk_]
same(deqm_[:3], [Rational(1, 2), Rational(-13, 4), 12])
rounds(deqm_[3], "0.0097656")
rounds(abs(deqm_[1]/blk_[1] - 1)*100, "1.6")
rounds(abs(deqm_[3]/blk_[3] - 1)*100, "2.3")
```
:::
::::

:::: exercise FP8 什么时候划算？ {#ex-11-2} ★★
一个 $K=N=4{,}096$ 的线性层 $y=xW^\top$ 在 H100 上对 $M$ 个词元运行。字节数按读一次 $x$ 和 $W$、写一次 $y$ 计算，分别考虑输入和输出都是 bf16，以及输入为 FP8、输出为 bf16 两种情况（忽略缩放因子）。(a) 在每种情况下，$M$ 从多少起，乘积受限于计算？(b) 在 $M=16$（十六个序列各解码一个词元）和 $M=8{,}192$ 时，它的屋顶线时间（roofline time）各是多少？(c) 在每种情形下，FP8 换来什么？
::: solution
(a) 乘积做 $2M\cdot4{,}096^2$ 次浮点运算。bf16 下它搬运 $2\cdot4{,}096\,(2M+4{,}096)$ 字节，强度为 $4{,}096M/(2M+4{,}096)$，在 $M=345$ 时达到脊点 $989/3.35=295.2$。FP8 下它搬运 $4{,}096\,(3M+4{,}096)$ 字节，强度为 $8{,}192M/(3M+4{,}096)$，在 $M=377$ 时达到 $1{,}979/3.35=590.7$。

(b) 在 $M=16$ 时，两者都受限于内存带宽：bf16 搬运 33,816,576 字节，需 10.09 µs，FP8 搬运 16,973,824 字节，需 5.07 µs；算术只需 0.54 和 0.27 µs。在 $M=8{,}192$ 时，两者都受限于计算：274,877,906,944 次浮点运算在 bf16 下需 277.9 µs，在 FP8 下需 138.9 µs，而字节分别只需 50.1 和 35.1 µs。

(c) 两种情形下理想吞吐量都约翻倍，原因却不同。解码时，权重的字节占主导，FP8 让它们减半；$M$ 很大时，FP8 让张量核心的速率翻倍。乘积转为受限于计算时的 batch 几乎不变，从 345 个词元变为 377 个，因为速率和每个权重的字节数都相差两倍。
```check
bw_ = Rational(335, 100)*10**12
b16_, b8_ = Rational(989)/Rational(335, 100), Rational(1979)/Rational(335, 100)
rounds(b16_, "295.2")
rounds(b8_, "590.7")
M_ = symbols("M_", positive=True)
m16_ = solve(Eq(4096*M_/(2*M_ + 4096), b16_), M_)[0]
m8_ = solve(Eq(8192*M_/(3*M_ + 4096), b8_), M_)[0]
same(ceiling(m16_), 345)
same(ceiling(m8_), 377)
same(2*4096*(2*16 + 4096), 33816576)
same(4096*(3*16 + 4096), 16973824)
rounds(33816576/bw_*10**6, "10.09")
rounds(16973824/bw_*10**6, "5.07")
rounds(2*16*4096**2/(989*Integer(10)**12)*10**6, "0.54")
rounds(2*16*4096**2/(1979*Integer(10)**12)*10**6, "0.27")
same(2*8192*4096**2, 274877906944)
rounds(274877906944/(989*Integer(10)**12)*10**6, "277.9")
rounds(274877906944/(1979*Integer(10)**12)*10**6, "138.9")
rounds(2*4096*(2*8192 + 4096)/bw_*10**6, "50.1")
rounds(4096*(3*8192 + 4096)/bw_*10**6, "35.1")
```
:::
::::

:::: exercise 诚实地测试一个量化器 {#ex-11-3} ★★★
写一个 kernel，把一个行优先存储的矩阵按 1 × 128 分块量化为 E4M3，为每个分块存储一个 fp32 缩放因子 $\max|x|/448$，并存储 FP8 值。(a) 在带离群值的激活上，在解释器中把它与 PyTorch 对照测试：它的哪些输出在这里可以逐位检查，哪些不能？(b) 解释器算错了多少个 FP8 值？(c) 写出在 GPU 上检验其余输出的测试，并说明 kernel 必须怎样做才能通过这个测试。
::: solution
(a) 缩放因子和缩放后的值 $x/s$ 对本例的有限输入和可表示的非零缩放因子可以精确比较：绝对值的最大值是精确的，而 fp32 除法在 NumPy 和 CPU 上的 PyTorch 中以同样的方式舍入。FP8 字节则不能，因为解释器的转换是错的。所以下面的 kernel 在要求时还会存储 $x/s$（`scaled_ptr`），使测试能检查类型转换之前的一切。

(b) 在 64 行、每行 512 个服从正态分布的值、带两个离群值的输入上，缩放因子和缩放后的值与 PyTorch 的完全相同，而 32,768 个 FP8 字节中有 710 个不同：次正规数差一个步长，以及丢失的进位，例如 0.0307 变成 0.0156，而不是 0.0312。

(c) 在 GPU 上，转换是 `cvt.rn.satfinite`，它就近舍入并且饱和，与 PyTorch 的转换一样，所以整个输出都必须与 CPU 上的参照逐位一致；下面的测试正是这样要求的。要通过它，kernel 的除法必须像 PyTorch 的除法那样舍入：用 Triton 的 `/` 会编译成 `div.full.f32`，所以 kernel 使用 `tl.math.div_rn`，它编译成 `div.rn.f32`，解释器则把它当作普通除法运行。
```python
import os
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import torch
import triton
import triton.language as tl


@triton.jit
def quantize_tiles_kernel(x_ptr, q_ptr, s_ptr, scaled_ptr, n_cols, BLOCK: tl.constexpr):
    # One program per 1 x BLOCK tile of a row-major x: scale = amax / 448, q = x / scale as E4M3. If scaled_ptr is
    # given, x / scale is also stored in fp32, so that a test can check it before the cast.
    row, tile = tl.program_id(0), tl.program_id(1)
    offs = row * n_cols + tile * BLOCK + tl.arange(0, BLOCK)
    x = tl.load(x_ptr + offs)
    amax = tl.max(tl.abs(x), axis=0)
    scale = tl.where(amax > 0, tl.math.div_rn(amax, 448.0), 1.0)     # div_rn: IEEE division, as PyTorch's
    tl.store(s_ptr + row * (n_cols // BLOCK) + tile, scale)
    if scaled_ptr is not None:
        tl.store(scaled_ptr + offs, tl.math.div_rn(x, scale))
    tl.store(q_ptr + offs, tl.math.div_rn(x, scale).to(q_ptr.dtype.element_ty))


def quantize_tiles(x, block=128, keep_scaled=False):
    rows, cols = x.shape
    assert x.is_contiguous() and cols % block == 0
    q = torch.empty(rows, cols, dtype=torch.float8_e4m3fn, device=x.device)
    s = torch.empty(rows, cols // block, device=x.device)
    scaled = torch.empty_like(x) if keep_scaled else None
    quantize_tiles_kernel[(rows, cols // block)](x, q, s, scaled, cols, BLOCK=block)
    return q, s, scaled


def quantize_ref(x, block=128):
    """The same quantisation with PyTorch's conversion (round to nearest even, saturating at 448)."""
    rows, cols = x.shape
    tiles = x.reshape(rows, cols // block, block)
    amax = tiles.abs().amax(dim=2, keepdim=True)
    s = torch.where(amax > 0, amax / 448.0, torch.ones_like(amax))
    return (tiles / s).to(torch.float8_e4m3fn).reshape(rows, cols), s.reshape(rows, -1), (tiles / s).reshape(rows, cols)


g = torch.Generator().manual_seed(0)
x = torch.randn(64, 512, generator=g) * 0.3
x[0, 7], x[1, 300] = 2622.0, -1547.0
q, s, scaled = quantize_tiles(x, keep_scaled=True)
q_ref, s_ref, scaled_ref = quantize_ref(x)
same_bits = q.view(torch.uint8) == q_ref.view(torch.uint8)
print(f"scales identical to PyTorch's, bit for bit: {torch.equal(s, s_ref)}")
print(f"x / scale identical, bit for bit: {torch.equal(scaled, scaled_ref)}")
print(f"E4M3 bytes identical: {int(same_bits.sum()):,} of {q.numel():,}; the interpreter's cast gets {int((~same_bits).sum()):,} wrong")
wrong = (~same_bits).nonzero()[:3].tolist()
for r, c in wrong:
    print(f"   x / scale = {scaled[r, c].item():.6g}: interpreter {q[r, c].float().item():g}, PyTorch {q_ref[r, c].float().item():g}")
```
```output
scales identical to PyTorch's, bit for bit: True
x / scale identical, bit for bit: True
E4M3 bytes identical: 32,058 of 32,768; the interpreter's cast gets 710 wrong
   x / scale = -0.0128443: interpreter -0.0117188, PyTorch -0.0136719
   x / scale = 0.0306957: interpreter 0.015625, PyTorch 0.03125
   x / scale = -0.00888807: interpreter -0.0078125, PyTorch -0.00976562
```
做可选的 GPU 测试时，前面的代码只取导入语句和到 `quantize_ref` 为止的定义，跳过随后的 CPU 实验。不能把那个实验的 CPU 张量传给 GPU kernel。
```python norun
# TRITON_INTERPRET=0 python quantize_test.py on H100 or B200. Paste the imports and definitions above through
# quantize_ref, omitting the CPU experiment that follows it.
g = torch.Generator().manual_seed(0)
x = torch.randn(4096, 4096, generator=g) * 0.3
x[0, 7], x[1, 300] = 2622.0, -1547.0
q, s, _ = quantize_tiles(x.cuda())
q_ref, s_ref, _ = quantize_ref(x)                       # on the CPU: IEEE division, PyTorch's conversion
assert torch.equal(s.cpu(), s_ref), "scales differ"
assert torch.equal(q.cpu().view(torch.uint8), q_ref.view(torch.uint8)), "FP8 bytes differ"
print("scales and FP8 bytes identical to PyTorch's, bit for bit")
```
```check
same(64*512, 32768)
same(32768 - 32058, 710)
holds(Rational(710, 32768) < Rational(3, 100))
```
:::
::::

## 自测 {#quiz}

```quiz
? 本课将 FP8 操作数送入张量核心的矩阵乘法沿 $K$ 按 1 × 128 分块缩放它的激活。kernel 必须在哪里施加这些缩放因子？
- [ ] 在 K 循环之后对累加器施加一次，就像按张量的缩放因子那样
- [x] 在 K 循环内部，在每一步的部分乘积加上去之前施加，因为它们沿 $K$ 变化
- [ ] 在 `tl.dot` 之前施加在 FP8 分块上，为此先把它们转换为 fp32
> 沿 $K$ 不变的缩放因子可以从和式中提出来，乘到累加器上一次；沿 $K$ 变化的则不行。取 BK = 128 时每一步覆盖一组，这一步的 `tl.dot` 在加上去之前乘以两个缩放因子向量的外积。

? 一个 kernel 在 fp32 中计算并存储 bf16。在解释器中，它的输出约有一半元素与 PyTorch 的一致，其余离零近一个步长。在 H100 上，它们几乎处处一致。为什么？
- [ ] H100 在 bf16 中计算
- [x] 解释器把 fp32 截断为 bf16，而 GPU 与 PyTorch 一样就近舍入到偶数（`cvt.rn`）
- [ ] PyTorch 在 CPU 上做截断
> Triton 3.9.0 的 `cast_impl` 对 fp32 到 bf16 的转换不传舍入模式。要用相同的 fp32 输入单独比较最后的转换。中间计算不同可能带来更大的误差。

? MXFP8 操作数上的 `tl.dot_scaled` 在 H100 上编译成什么？
- [ ] 带块缩放的 `tcgen05.mma`
- [ ] 带 E4M3 操作数、在张量核心内部施加缩放因子的 `wgmma`
- [x] 先用缩放因子把操作数向上转换，再做 bf16 `wgmma`：Hopper 没有块缩放指令
> 在 B200 上，同样的源代码变成带 `kind::mxf8f6f4` 和 `.block_scale.block32` 的 `tcgen05.mma`，缩放因子放在张量内存中；在 H100 上，bf16 路径还要付出转换开销。
```
