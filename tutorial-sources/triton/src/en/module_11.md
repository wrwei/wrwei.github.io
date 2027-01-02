---
title: Low precision and new hardware
part: 3
minutes: 90
needs: this series' Modules 1–4; [Maths for AI and LLMs, Module 19](../ai-maths/module_19_EN.html), help
lead: Multiply FP8 matrices with their scales applied where they belong, use the MX formats through tl.dot_scaled, read what an H100 and a B200 make of both, and test low-precision kernels without trusting the interpreter's bf16 arithmetic or its conversions to bf16 and FP8, which are wrong.
goals:
  - Quantise a matrix to FP8 with one scale per tensor, per row, per 1 × 128 tile and 128 × 128 block, or per 32 elements (MXFP8), and apply each scale where it belongs; on synthetic activations with outliers modelled on LLaMA2-7B, one scale per tensor leaves 22.8% of the entries below E4M3's normal range, 1 × 128 tiles 0.01%
  - Read what FP8 becomes on each GPU (`wgmma` with E4M3 operands on an H100, `tcgen05.mma` on a B200, block-scaled `tcgen05.mma` for `tl.dot_scaled`, a bf16 emulation on Hopper, a compile error on an A100) and what it buys, 1,979 against 989 TFLOP/s on an H100
  - Test low-precision kernels honestly: quantise with PyTorch's conversions, compare FP8 values bit for bit, keep the interpreter's casts and bf16 arithmetic out of every test, and reproduce its bugs, from $1+1\approx1.7\times10^{38}$ in bf16 to 127.5 becoming 64 in E4M3
---

An H100 has a theoretical dense FP8 peak of 1,979 TFLOP/s, twice its dense bf16 rate of 989, and a B200 at 4,500 against 2,250. FP8 halves the bytes per element relative to bf16, before scales. The price is precision and range: three bits of mantissa, and 448 as the largest value of the usual format. Here each quantised tensor has at least one **scale**, and a kernel must apply it in the right place. [DeepSeek-AI](https://arxiv.org/pdf/2412.19437#page=16) used FP8 for much of DeepSeek-V3’s computation, reporting relative training loss differences below 0.25% against bf16 in two smaller-scale trials. This lesson writes the FP8 matrix product of Module 4 with scales per tensor, per row and column, and per block, measures what each choice of scale costs on activations shaped like a real model's, and uses `tl.dot_scaled` for the MX formats, whose small blocks Blackwell's tensor cores scale in hardware. It reads what an A100, an H100 and a B200 make of each kernel. And it confronts a problem this series has met since Module 1: Triton 3.9.0's interpreter gets bf16 arithmetic wrong, and rounds wrongly when it converts fp32 to bf16 or FP8. The checked run reproduces each bug on a few values, so you can see them, and shows the way to test such kernels that does not depend on them.

## Scales and where they go {#scales}

We use two FP8 encodings, whose bits [Maths for AI and LLMs, Module 19](../ai-maths/module_19_EN.html#formats) reads. **E4M3** has 4 exponent bits and 3 mantissa bits, a largest value of 448 and a step above 1 of $2^{-3}$; **E5M2** has 5 and 2, reaches 57,344, and is half as precise. PyTorch calls them `torch.float8_e4m3fn` (the finite-only variant, with no infinities) and `torch.float8_e5m2`; a Triton signature calls them `fp8e4nv` and `fp8e5`. [Micikevicius and others](https://arxiv.org/pdf/2209.05433) suggested E4M3 for weights and activations and E5M2 for gradients. DeepSeek-V3 instead used E4M3 for the FP8 operands in both passes, scaling small groups separately.

A scale $s$ maps a tensor into the format's range: the tensor is stored as $q=\mathrm{fp8}(x/s)$ and stands for $\hat x=s\,q$. For a finite nonzero block, map the largest magnitude to E4M3’s maximum. An all-zero block can use scale 1. The code guards against underflow of tiny fp32 scales.
$$
\begin{aligned}
s&=\max_i|x_i|/448,\\
\hat x_i&=s\cdot\mathrm{fp8}(x_i/s).
\end{aligned}
$$
FP8 is a floating-point format, and that decides what a scale can do. Any value that lands in E4M3's normal range, $2^{-6}$ to 448, keeps 3 bits after the binary point whatever the scale, so rounding moves it by at most $2^{-4}$ of itself. The scale only slides the range along. It puts the largest magnitude at 448. The smallest normal magnitude represents $2^{-6}s$, the maximum divided by 28,672. Below it, **subnormals** have fixed absolute spacing and lose relative precision. With ties to even, magnitudes at or below $2^{-10}s$, the maximum divided by 458,752, round to zero. One **outlier** can set this threshold for every entry sharing its scale.

Real activations have such outliers. Sun and others (2024) found "massive activations" in large language models, a handful of values far larger than the rest: in one hidden state of LLaMA2-7B the median magnitude is 0.2 and the largest values are 2,622, 1,547, 802 and 477.3 (their Table 1), in two fixed feature dimensions, at the starting token and the first period or newline; in Mixtral-8x7B the largest reaches 7,100. The compute block builds activations to that recipe: 256 tokens of 4,096 features, normal with a median magnitude of 0.2, and those four values in two features of the first two tokens.

::: example One outlier sets the scale
With one scale for the whole tensor, $s=2{,}622/448\approx5.853$. A typical value, 0.2, becomes $0.2/s\approx 0.03417$, which lies between $2^{-5}$ and $2^{-4}$, where E4M3 numbers are $2^{-8}$ apart: it rounds to $9\times2^{-8}\approx 0.03516$, and comes back as $0.2058$, 2.9% off, an ordinary rounding error. But a value whose $|x|/s$ is below $2^{-6}-2^{-10}$ rounds to a subnormal or zero. The cutoff is about $|x|=0.0857$. The activations are normal with $\sigma=0.2/0.6745\approx 0.2965$, so that is 22.8% of them, and below $2^{-10}s\approx 0.00572$, 1.54%, become exactly 0. The compute block counts 22.79% and 1.54%.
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

A matrix product needs its scales back. With one scale per tensor, $C=AB$ is approximated by $s_As_B\,(Q_AQ_B)$: the tensor cores multiply the FP8 numbers with an fp32 accumulator type (internal precision varies), and the product of the two scales multiplies the accumulator once, after the K loop, where Module 4's kernel would apply an activation. A scale per row of $A$ (per token) and per column of $B$ (per output channel) works the same way, $c_{ij}=a_ib_j\sum_kq_{ik}q_{kj}$, with the outer product of the two scale vectors multiplying the accumulator. A scale that changes along $K$ cannot leave the sum. DeepSeek-V3 changes the scales along $K$ with 1 × 128 activation tiles and 128 × 128 weight blocks. With $g$ running over the groups of 128 along $K$,
$$
c_{ij}=\sum_g a_{ig}\,b_{gj}\sum_{k\in g}q_{ik}\,q_{kj}.
$$
The conventional FP8 matrix product does not apply these scales for us. In Triton they cost a few lines: with BK = 128, each step of the K loop covers exactly one group, and the kernel scales the step's partial product before adding it. The lesson's `fp8_matmul_kernel` is Module 4's matmul with a `SCALE` constexpr for the three layouts (the whole kernel is in the compute block):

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

::: example What the scales cost
For a product with $K=4{,}096$, the blockwise scheme gives each output $4{,}096/128=32$ partial sums to scale and add, against 4,096 multiply-adds on the tensor cores: the extra fp32 multiply-adds amount to 0.78% of the tensor-core multiply-add count, excluding scale formation. This is an operation ratio only. The compiled H100 code has 64 `fma.rn.f32` per thread per step, which is one per accumulator value: a 128 × 128 tile over 256 threads. Per row and column, each output takes two multiplications at the end; per tensor, one. The scales also take memory. A 1 × 128 tile's fp32 scale adds 4 bytes to 128, 3.1%, or 0.25 bits per element; a 128 × 128 block's adds 4 bytes to 16,384, 0.002 bits per element.
```check
same(Rational(4096, 128), 32)
rounds(Rational(32, 4096)*100, "0.78")
same(Rational(128*128, 256), 64)
rounds(Rational(4, 128)*100, "3.1")
same(Rational(4*8, 128), Rational(1, 4))
rounds(Rational(4*8, 128*128), "0.002")
```
:::

How much does the scheme matter? The compute block quantises the activations above, and weights of 4,096 × 1,024 drawn from a normal distribution with standard deviation 0.02, with PyTorch's conversion, under five schemes (part 1). It measures the relative error (norm of the difference divided by the reference norm) of the ordinary entries of the activations (all but the four outliers), the share of entries that end below the normal range or at zero, and the error of the product over the 254 tokens without an outlier:

| Activations, scaled by | Error | Below normal | Zero |
|---|---|---|---|
| E4M3, one scale per tensor | 2.69% | 22.79% | 1.54% |
| E5M2, one scale per tensor | 5.25% | 0.00% | 0.00% |
| E4M3, one scale per row | 2.65% | 0.13% | 0.01% |
| E4M3, 1 × 128 tiles | 2.57% | 0.01% | 0.00% |
| MXFP8, blocks of 32 | 2.87% | 0.01% | 0.00% |

In norm the E4M3 schemes are close, because floating point keeps its relative precision wherever a value lands in the normal range: the subnormals and zeros are the smallest entries, which weigh little. The share of entries pushed out of the normal range is what differs, 22.79% against 0.01%, and it grows with the outliers. Four times larger (10,488, beyond Mixtral's 7,100), one scale per tensor gives 4.54% with 6.2% of the entries at zero; sixteen times larger, 17.79% with 24.2% at zero, while 1 × 128 tiles stay at 2.57% and 2.58%. Scales per row hold up here only because the outliers sit in two tokens. Put 2,622 and $-1{,}547$ in the same two features of every token instead, and one scale per row pushes 22.8% of the entries out of the normal range, as one scale per tensor did, while 1 × 128 tiles push 1.1%: only the two tiles of each row that hold an outlier suffer. E5M2 pushes almost nothing out of range and roughly doubles the norm errors in this example: two mantissa bits instead of three. That is DeepSeek-V3's trade, E4M3 for FP8 operands with small groups. The products follow: 3.78% per tensor, 3.69% with tiles and blocks, 7.45% in E5M2. The weights, with no outliers, quantise to 2.65% under every E4M3 scheme with fp32 scales (2.93% as MXFP8). MXFP8 is a little worse than one scale per tensor on the ordinary entries, for a reason the next section gives.

## FP8 and MX on Hopper and Blackwell {#hardware}

The kernel passes these interpreter checks. Fed FP8 tensors that PyTorch quantised, it agrees with the float64 product of the same quantised values and scales to $8.4\times10^{-8}$, $6.7\times10^{-8}$ and $7.3\times10^{-8}$ for the three layouts, consistent with fp32 scaling and summation, and with the fp32 product to 3.33%, 2.82% and 2.77%, which is quantisation (part 2). The product has two blocks of 128 along both $K$ and $N$, so a kernel that read $B$'s block scales the wrong way round would fail; one block along $N$ would not catch it. The interpreter widens FP8 to fp16, which is exact, and multiplies in fp32 with NumPy. What the compiler builds from the same source differs by generation (part 4, 128 × 128 × 128 tiles, 8 warps, 3 stages):
Counts below are static PTX instruction sites. Loops, predicates and collective instructions make them different from dynamic instructions per thread. The helper retains the legacy key `spill_bytes` for compatibility. On NVIDIA it reads `STACK` from `cuobjdump`, the per-thread stack allocation. A large stack can suggest spills but cannot tell us how much traffic they cause.

- **A100.** Ampere has no FP8 tensor cores, and Triton refuses E4M3 with a `CompilationError`: "type fp8e4nv not supported in this architecture. The supported fp8 dtypes are ('fp8e4b15', 'fp8e5')". E5M2 compiles, widened to fp16: an E5M2 number is the top byte of an fp16 one (1.5 is `0x3E` and `0x3E00`), so the widening is a byte shuffle (360 `prmt` sites, 288 of them in the loop), and the products run as 128 fp16 `mma.sync` sites, subject to fp16 throughput limits.
- **H100.** `wgmma` of shape `m64n128k32` with types `.e4m3.e4m3`: 32 along $K$ per instruction where fp16 takes 16, the same 32 bytes of each row, so each step of 128 takes 4 per thread, as a step of 64 does in fp16. [Shah and others](https://arxiv.org/pdf/2407.08608) explain that FP8 WGMMA requires K-major operands in shared memory. Stored $K\times N$, with $N$ contiguous, $B$ is the wrong way round, and Triton transposes each tile through registers: 22 `ld.global`, 48 `prmt` and 80 `st.shared` in the PTX, and one buffer of shared memory fewer (65,536 bytes). Stored $N\times K$, as `nn.Linear` keeps its weight for $y=xW^\top$, $B$ goes straight in with `cp.async`: 24 sites, three buffers, 98,304 bytes, 126 registers. In the interpreter both layouts give identical results; only the compiled code tells them apart.
- **B200.** `tcgen05.mma` with `kind::f8f6f4`, 4 per step (Triton peels the first step out of the loop, so the PTX holds 8), with the accumulator in tensor memory and read back once with `tcgen05.ld`, as Module 4 showed for fp16. Both layouts of $B$ compile to the same registers, shared memory and instruction counts: 144 registers, 98,320 bytes.

The interpreter misses another effect. [DeepSeek-V3](https://arxiv.org/pdf/2412.19437#page=17) reports about 14 bits of accumulation precision in an H800 FP8 GEMM test and nearly 2% maximum relative error in an example at $K=4{,}096$. The authors periodically accumulated partial results in fp32 registers, choosing $N_C=128$ elements, or 4 WGMMA operations. On Hopper, `tl.dot` takes the interval as `max_num_imprecise_acc`. With 128, the H100 build adds 64 `add.f32` per thread per step, one per accumulator value, and uses 166 registers instead of 126. Triton 3.9.0's default on `sm_90` is $2^{30}$ (set in the NVIDIA backend's `compiler.py`), so no such promotion is requested at these sizes. The blockwise kernel promotes anyway, since each step's `tl.dot` starts from zero and is added in fp32 with 64 `fma.rn.f32`, in 255 registers with zero reported stack. The interpreter sums FP8 products in full fp32, so a test that passes here at $10^{-6}$ can fail on a Hopper GPU that accumulates over all of $K$, as Module 4's TF32 example failed for fp32.

On a B200 the same blockwise kernel has a cost the H100 does not: each step's partial product must come out of tensor memory into registers to be scaled, and at these tiles the build has two `tcgen05.ld` where the per-row build has one, uses 255 registers and allocates 624 stack bytes per thread. Blackwell's answer is to scale blocks inside the tensor core, in the **MX formats** (microscaling). [Rouhani and others](https://arxiv.org/pdf/2310.10537#page=3) describe blocks of scalar values sharing an E8M0 scale. Their Table 1 lists blocks of 32 (the last column adds the scale's 8 bits shared by 32 elements):

| Format | Elements | Scale | Bits per element |
|---|---|---|---|
| MXFP8 | E4M3 or E5M2 | E8M0 | 8.25 |
| MXFP6 | E2M3 or E3M2 | E8M0 | 6.25 |
| MXFP4 | E2M1 | E8M0 | 4.25 |

For byte values 0 through 254, an E8M0 scale is a power of two, $2^{s-127}$ for the byte $s$; PyTorch's `torch.float8_e8m0fnu` reads the bytes so (part 3). Byte 255 is reserved for NaN, per the [OCP MX specification, Table 7](https://www.opencompute.org/documents/ocp-microscaling-formats-mx-v1-0-spec-final-pdf#page=14). The code gives all-zero blocks scale 1 (byte 127) and limits the exponent below at −127. For nonzero blocks away from this limit the paper's Algorithm 1 converts a block of 32 values $V_i$ with $X=2^{\lfloor\log_2\max_i|V_i|\rfloor-e}$, where $e=8$ is the exponent of E4M3's largest normal number, $1.75\times2^8$, with saturation at the finite limit. Before saturation, the largest magnitude is at least 256 and strictly below 512. Values above 448 are clamped. In the activations above that happens in 11% of the blocks, to 0.48% of the entries, which carry 15% of the squared error: a large part of why MXFP8's 2.87% is above the 2.57% of 1 × 128 tiles with fp32 scales.

[`tl.dot_scaled`](https://triton-lang.org/main/python-api/generated/triton.language.dot_scaled.html) multiplies MX operands. It takes `lhs`, `lhs_scale` and `lhs_format`, the same three for `rhs`, and an optional `acc`. In Triton 3.9.0 the formats are `"e2m1"`, `"e4m3"`, `"e5m2"`, `"bf16"` and `"fp16"`; MXFP6 is not among them (`allowed_formats` in `semantic.py`). FP4 values are packed two to a byte, "the first element in lower bits". The scales are `uint8` tensors of E8M0 bytes, `lhs_scale` of shape $[M,K/32]$ and `rhs_scale` of $[N,K/32]$, for which the docstring warns: "Important: Do NOT transpose rhs_scale". The lesson's `mx_matmul_kernel` loads, for each row of $A$ and each column of $B$, one scale byte per 32 elements of the step's slice of $K$, and calls `tl.dot_scaled` once per step. In the interpreter it agrees with the float64 product of the same MX values to $5.2\times10^{-8}$ (part 3). Compiled for a B200, it becomes `tcgen05.mma` with `kind::mxf8f6f4` and `.block_scale.block32`, with the scales copied into tensor memory by `tcgen05.st`, in 226 registers with zero reported stack; MXFP4 operands use `kind::mxf4`. On an H100 there is no such instruction, so the emulation widens these operands to `bf16` before multiplication. The build converts with `cvt.rn.f16x2.e4m3x2` and multiplies with bf16 `wgmma` of shape `m64n128k16`, 16 sites, using 255 registers and 720 stack bytes per thread.

::: example What FP8 buys
A 4,096³ product does $2\times4{,}096^3=137{,}438{,}953{,}472$ FLOPs: 139.0 µs at the H100's 989 TFLOP/s in bf16 and 69.4 µs at its 1,979 in FP8; on a B200, 61.1 µs in bf16 and 30.5 µs in FP8. In an idealised example with FP8 inputs and a bf16 output, ignoring scales, it moves at least 67,108,864 bytes, 20.0 µs at 3.35 TB/s: an intensity of 2,048 FLOP per byte against the H100's FP8 balance point of $1{,}979/3.35\approx591$, so it can be compute-bound. A 128 × 128 tile of FP8 does 128 FLOP per byte it loads, twice fp16's 64, and a step of BK = 128 in FP8 loads the same 32,768 bytes as a step of 64 in fp16, which is why both builds hold 98,304 bytes in three stages. MXFP8 stores 8.25 bits per element and MXFP4 4.25, against 8.25 for E4M3 with an fp32 scale per 1 × 128 tile.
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

## Testing low precision honestly {#testing}

The interpreter stores a bf16 value as its 16-bit pattern ("bfloat16 types are stored as uint16", says `interpreter.py`), and NumPy adds, multiplies and compares those patterns as integers. Converting bf16 to fp32 is exact, so widen immediately after loading and avoid arithmetic on the raw patterns. The compute block's part 5 shows it on four pairs: $1+1$ gives $1.7\times10^{38}$, $1.5+1.5$ gives infinity, $1\times1$ gives 2 and $\max(-1,2)$ gives $-1$. What is built on these fails with them: a `tl.dot` of two 16 × 16 bf16 tiles is off by up to $2.7\times10^{10}$, and exact once the same tiles are widened to fp32. That is why the library's interpreter paths widen bf16 inputs to fp32 right after the load (`ACC` and `DOT` in the project's library).

::: example Adding bit patterns
bf16 keeps the top 16 bits of an fp32 number, so 1.0 is `0x3F80`, the integer 16,256. Two of them add to 32,512, `0x7F00`: sign 0, exponent field 254, mantissa 0, which is $2^{254-127}=2^{127}\approx1.70\times10^{38}$. 1.5 is `0x3FC0`, 16,320; twice that is 32,640, `0x7F80`, an exponent field of all ones and a zero mantissa: infinity. $16{,}256^2$ leaves 16,384 modulo $2^{16}$, `0x4000`, which is 2.0. And $-1$ is `0xBF80`, 49,024, larger as an unsigned integer than 2.0's 16,384, so the maximum picks $-1$.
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

The conversions are wrong too, in `_convert_float` and `cast_impl`. **fp32 to bf16 truncates**: `cast_impl` passes no rounding mode, so the low 16 bits are dropped. $1/3$ becomes 0.33203125 where PyTorch, rounding to nearest even, gives 0.333984375, and 32,660 of 65,536 random values come out one step nearer zero than PyTorch's. Compiled code rounds, with `cvt.rn.bf16x2.f32`. So a bf16 result stored by an interpreted kernel is one step nearer zero in about half its elements, as Module 4's bf16 matmul found (49.9% of its outputs identical to PyTorch's). **fp32 to FP8** goes wrong in five ways, each on the page in part 5:

1. It rounds by the first cut-off bit alone, half up: 400 becomes 416, where rounding to nearest even gives 384.
2. A carry out of the mantissa is OR-ed into the exponent field instead of added: 127.5 becomes 64, not 128.
3. It does not saturate: 500 becomes 256 and $-464$ becomes NaN, where PyTorch gives 448 and $-448$.
4. It underflows wrongly: $10^{-38}$ becomes 0.0117, not 0.
5. Its subnormals are off by a step: 0.005 becomes 0.0039, not 0.0059. And the carry of the second fault is lost there too: 0.0155 becomes 0.0078, half the 0.0156 it should be.

Over every finite bf16 value as input, 65,280 of them, the interpreter's E4M3 differs from PyTorch's on 27,734, of which 1,030 lie within $\pm448$; E5M2 differs on 22,798, of which 1,294 lie within its range. Compiled for an H100 the same conversion is one instruction, `cvt.rn.satfinite` with `.e4m3x2.f32`: round to nearest, saturating.

::: example Two E4M3 roundings by hand
$400=1.5625\times2^8$, a mantissa of $.1001$ in binary. E4M3 keeps three bits, $.100$, and the dropped part, $.0001$, is exactly half a step: a tie. Rounding to nearest even keeps $.100$ and gives $1.5\times256=384$; rounding half up adds a step and gives $1.625\times256=416$. $127.5=1.9921875\times2^6$, mantissa $.1111111$: the first three bits are $111$ and the next is 1, so it rounds up to $1000$, a carry. Added properly, the carry raises the exponent field from $6+7=13$ to 14 and the result is $2^7=128$. OR-ed into 13, binary $1101$, it changes nothing, and with the mantissa now $000$ the result is $2^6=64$. OR-ing in 1 adds 1 only to an even field, so the carry is lost whenever the exponent field is odd.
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

We use the pinned CPU conversions as the reference. PyTorch 2.16's `fp8e4m3fn_from_fp32_value` rounds to nearest even and, in its own words, "Finite overflow or inf → saturate to max finite value"; its E5M2 conversion overflows to infinity, so scale so that nothing overflows. Triton's own reference quantiser for MX formats (`triton_kernels`, in the v3.9.0 repository) emulates the GPU's conversion with them, a clamp followed by PyTorch's `.to()`, because "Conversion must use satfinite PTX". The interpreter misses four more things that matter for low precision:

- **The smallest $K$.** A compiled `tl.dot` needs $K\ge32$ for FP8 operands, 16 for 16-bit ones, 8 for fp32 and 4 for fp64 (`min_dot_size` in the NVIDIA backend's [`compiler.py`](https://github.com/triton-lang/triton/blob/v3.9.0/third_party/nvidia/backend/compiler.py#L20-L34)); the interpreter's minimum is 1. A 16 × 16 product of E4M3 tiles runs in the interpreter, exactly, and fails to compile for an H100 with "Input shapes should have M >= 1, N >= 1 and K >= 32".
- **Hopper’s FP8 accumulation** and the effect of `max_num_imprecise_acc`. The interpreter does not simulate this hardware behaviour.
- **Division.** Triton's `/` on fp32 compiles to `div.full.f32`, not to the `div.rn.f32` of `tl.math.div_rn`, which its documentation calls "precise division (rounding to nearest wrt the IEEE standard)"; NumPy in the interpreter divides with IEEE rounding. A quantiser whose bytes must equal PyTorch's on a GPU divides with `div_rn` (Exercise 11.3).
- **TF32** for fp32 `tl.dot`, as Module 4 showed.

So test low-precision kernels this way:

1. **Quantise on the host, with PyTorch**, and pass FP8 tensors to the kernel. The tested finite FP8 inputs widen exactly. The interpreter uses fp32 accumulation for this `tl.dot`, so a long dot product can still round.
2. **Build the reference from the same quantised values and scales**, in float64. This isolates kernel error, including fp32 scaling and summation, here below $10^{-7}$. Measure the error against fp32 apart from that: it belongs to the format, not to the kernel.
3. **Compare quantised values bit for bit**, with `q.view(torch.uint8)`. Within a normal binade one E4M3 step is 6.7% to 12.5% of a value, and a tolerance wide enough to admit a step also admits a wrong rounding.
4. **Separate casts from arithmetic.** Widen bf16 immediately after loading. When only the final fp32-to-bf16 cast differs, truncation and nearest rounding can differ by one step. Require bit equality for identical rounding of the same finite input. For a full kernel, choose tolerances from accumulation precision, reduction length and cancellation. A half-step bound for one correctly rounded conversion does not bound an entire reduction.
5. **Test on a GPU what only a GPU does**: an in-kernel quantiser bit for bit, an FP8 product with a tolerance that allows for the H100's accumulation or with `max_num_imprecise_acc` set, and the speed (Module 9).

These observations apply to the pinned [Triton 3.9.0 interpreter](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/runtime/interpreter.py). Rerun the small reproductions before relying on them with a different release or reporting a bug upstream.

::: compute FP8, MX and the interpreter's bugs, checked and compiled
The first block is the project's library as this lesson uses it: the compiling helpers from `kernels.py`, and new code. `quantize` and `quantize_mx` quantise with PyTorch's conversions, per block and as MXFP8 (Algorithm 1 of Rouhani and others). `fp8_matmul_kernel` is Module 4's `matmul_kernel` with FP8 inputs, three layouts of scales (`SCALE`) and `tl.dot`'s `max_num_imprecise_acc` as a constexpr (`IMPRECISE`); its launcher `fp8_matmul` writes an fp32 result, since a bf16 store would truncate here. `mx_matmul_kernel` calls `tl.dot_scaled`. Four small kernels expose the differences between the interpreter and a GPU: `cast_kernel`, `bf16_ops_kernel`, `small_dot_kernel` and `divide_kernel`. The second block prints (1) the quantisation error of five schemes on activations with massive outliers, and as the outliers grow; (2) the FP8 matmul against the same quantised values, for each layout of scales and for $B$ stored either way round; (3) `tl.dot_scaled` on MXFP8; (4) the compiled code for A100, H100 and B200; and (5) the interpreter's bugs against PyTorch, with the instructions a GPU uses instead. It prints no timings and takes about 10 seconds, most of it 17 compiles, four at a time in separate processes.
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

Each of the scaled matrix products tested in the interpreter agrees with its reference built from the same quantised values, to fp32's rounding: $6.7\times10^{-8}$ to $8.4\times10^{-8}$ for the FP8 matmul and $5.2\times10^{-8}$ for `tl.dot_scaled`. The quantisation errors against fp32, 2.77% to 3.33%, belong to the formats. The compiled code shows what the interpreter cannot: E4M3 refused on an A100, the transpose an H100 build adds for an operand stored the wrong way round, the fp32 additions that `max_num_imprecise_acc` and the blockwise scales add, a large B200 stack allocation for scaling in registers, and a block-scaled build without that allocation. The bugs reproduce on every value shown, with the exhaustive counts the third section gives. The optional GPU test below varies the promotion interval for row and column scales on Hopper. Block scales already reset the accumulator every 128 elements. The benchmark times prequantised FP8 inputs with an fp32 output against a bf16 product with a bf16 output. It excludes quantisation and is separate from the idealised byte model above. Use finite fp32 inputs with complete quantisation blocks and sizes whose offsets fit in signed 32-bit indices (Module 9 covers timing).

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

## Elsewhere on this site {#elsewhere}

[Maths for AI and LLMs, Module 19](../ai-maths/module_19_EN.html#formats) reads range and precision from a format's bits, FP8's two formats among them, and explains [mixed precision](../ai-maths/module_19_EN.html#mixed), master weights and loss scaling. [AI Module 8](../ai/module_08_EN.html#s7) places bf16 and FP8 in a long training run, with DeepSeek-V3's tiles and blocks, and [AI Module 10](../ai/module_10_EN.html#s7) quantises models for serving. [Foundation Models, Module 12](../llm/module_12_EN.html#memory) counts the bytes per parameter that mixed precision keeps, and [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#kernels) runs a model's matrix products in bf16 under autocast. [Systems for AI, Module 4](../ai-systems/module_04_EN.html#execution) describes the tensor cores these instructions drive. In this series, Module 1 sets out how to test without a GPU, Module 4 builds the matmul that this lesson scales and reads `mma.sync`, `wgmma`, `tcgen05.mma` and TMA in general, Module 7 writes the attention kernel, which FlashAttention-3 also runs in FP8 on H100s, Module 9 measures kernels on a GPU, and Module 12 plugs the series' kernels into a model.

## Exercises {#exercises}

:::: exercise One block, two kinds of scale {#ex-11-1} ★
Quantise the block $(0.5,\ -3.2,\ 12,\ 0.01)$ to E4M3 (a) with an fp32 scale, $\max|x|/448$, and (b) with a power-of-two scale as MX's Algorithm 1 chooses it (pad with 28 zeros for a full MX block). Give each scale, the FP8 values, the dequantised values and their relative errors. (c) Which scale is better here?
::: solution
(a) $s=12/448=3/112\approx0.02679$. Divided by it, the values become $18.67$, $-119.47$, 448 and $0.3733$. E4M3 numbers are 2 apart between 16 and 32, 8 apart between 64 and 128, and $2^{-5}$ apart between 0.25 and 0.5, so they round to 18, $-120$, 448 and 0.375, which mean 0.48214, $-3.2143$, 12 and 0.010045: errors of 3.6%, 0.45%, 0 and 0.45%.

(b) $\lfloor\log_2 12\rfloor=3$, so $X=2^{3-8}=1/32$, stored as the E8M0 byte 122. The values become 16, $-102.4$, 384 and 0.32, which round to 16, $-104$, 384 and 0.3125, meaning 0.5, $-3.25$, 12 and 0.0097656: errors of 0, 1.6%, 0 and 2.3%.

(c) Neither, uniformly. Both keep every value in the normal range, so each error is an ordinary rounding, set by where the value lands within its binade, and moving the scale moves the grid. The fp32 scale puts the largest value exactly on 448; the power of two leaves it at 384 and keeps values that are themselves powers of two times the scale, such as 0.5, exact. Which wins on a larger sample depends on the data and the frequency of clipping above 448.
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

:::: exercise When does FP8 pay? {#ex-11-2} ★★
A linear layer $y=xW^\top$ with $K=N=4{,}096$ runs on an H100 for $M$ tokens. Count the bytes as reading $x$ and $W$ once and writing $y$ once, with bf16 inputs and output, or with FP8 inputs and a bf16 output (ignore the scales). (a) From what $M$ is the product compute-bound in each case? (b) What is its roofline time at $M=16$, sixteen sequences decoding one token each, and at $M=8{,}192$? (c) What does FP8 buy in each regime?
::: solution
(a) The product does $2M\cdot4{,}096^2$ FLOPs. In bf16 it moves $2\cdot4{,}096\,(2M+4{,}096)$ bytes, an intensity of $4{,}096M/(2M+4{,}096)$, which reaches the balance point of $989/3.35=295.2$ at $M=345$. In FP8 it moves $4{,}096\,(3M+4{,}096)$ bytes, an intensity of $8{,}192M/(3M+4{,}096)$, which reaches $1{,}979/3.35=590.7$ at $M=377$.

(b) At $M=16$ both are memory-bound: bf16 moves 33,816,576 bytes, 10.09 µs, and FP8 16,973,824, 5.07 µs; the arithmetic would take 0.54 and 0.27 µs. At $M=8{,}192$ both are compute-bound: 274,877,906,944 FLOPs take 277.9 µs in bf16 and 138.9 µs in FP8, against 50.1 and 35.1 µs for the bytes.

(c) About twice the ideal throughput in both regimes, for different reasons. When decoding, the weight's bytes dominate and FP8 halves them; at large $M$, FP8 doubles the tensor cores' rate. The batch at which the product turns compute-bound hardly moves, from 345 to 377 tokens, because the rate and the bytes per weight both change by a factor of two.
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

:::: exercise An honest test of a quantiser {#ex-11-3} ★★★
Write a kernel that quantises a row-major matrix to E4M3 in 1 × 128 tiles, storing one fp32 scale per tile, $\max|x|/448$, and the FP8 values. (a) Test it in the interpreter against PyTorch on activations with outliers: which of its outputs can be checked bit for bit here, and which cannot? (b) How many FP8 values does the interpreter get wrong? (c) Write the test that settles the rest on a GPU, and say what the kernel must do for that test to pass.
::: solution
(a) The scales and the scaled values $x/s$ can be compared exactly for these finite inputs with nonzero representable scales. Here the maximum of absolute values is exact, and fp32 division rounds the same way in NumPy and in PyTorch on a CPU. The FP8 bytes cannot, because the interpreter's conversion is wrong. The kernel below therefore stores $x/s$ as well when asked (`scaled_ptr`), so that the test checks everything up to the cast.

(b) On 64 rows of 512 normal values with two outliers, the scales and the scaled values are identical to PyTorch's, and 710 of the 32,768 FP8 bytes differ: subnormals off by a step, and lost carries such as 0.0307 becoming 0.0156 instead of 0.0312.

(c) On a GPU the conversion is `cvt.rn.satfinite`, which rounds to nearest and saturates, as PyTorch's conversion does, so the whole output must match a CPU reference bit for bit; the test below demands exactly that. For it to pass, the kernel's divisions must round as PyTorch's do: with Triton's `/` they would compile to `div.full.f32`, so the kernel uses `tl.math.div_rn`, which compiles to `div.rn.f32` and which the interpreter runs as an ordinary division.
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
For the optional GPU test, use only the imports and definitions through `quantize_ref` above. Skip the CPU experiment that follows the definitions. Its CPU tensors cannot be passed to a GPU launch.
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

## Check yourself {#quiz}

```quiz
? The lesson's FP8 matmul using FP8 tensor-core operands scales its activations per 1 × 128 tile along $K$. Where must the kernel apply those scales?
- [ ] Once, to the accumulator after the K loop, like a per-tensor scale
- [x] Inside the K loop, to each step's partial product before it is added, because they change along $K$
- [ ] To the FP8 tiles before `tl.dot`, by converting them to fp32
> A scale that is constant along $K$ factors out of the sum and multiplies the accumulator once; one that changes along $K$ cannot. With BK = 128 each step covers one group, and the step's `tl.dot` is multiplied by the outer product of the two scale vectors before it is added.

? A kernel computes in fp32 and stores bf16. In the interpreter its outputs match PyTorch's in about half the elements and are one step nearer zero in the rest. On an H100 they match nearly everywhere. Why?
- [ ] The H100 computes in bf16
- [x] The interpreter truncates fp32 to bf16, while the GPU rounds to nearest even (`cvt.rn`), as PyTorch does
- [ ] PyTorch truncates on the CPU
> Triton 3.9.0's `cast_impl` passes no rounding mode for fp32 to bf16. Compare the final cast separately on identical fp32 inputs. Different intermediate calculations may introduce larger errors.

? What does `tl.dot_scaled` on MXFP8 operands compile to on an H100?
- [ ] `tcgen05.mma` with block scales
- [ ] `wgmma` with E4M3 operands and the scales applied inside the tensor core
- [x] A bf16 `wgmma` after upcasting the operands with their scales: Hopper has no block-scaled instruction
> On a B200 the same source becomes `tcgen05.mma` with `kind::mxf8f6f4` and `.block_scale.block32`, the scales in tensor memory; on an H100 the bf16 path includes conversion overhead.
```
