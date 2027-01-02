---
title: Matrix multiplication
part: 1
minutes: 95
needs: this series’ Modules 1–3. [Systems for AI, Module 5](../ai-systems/module_05_EN.html) is helpful
lead: Write the tiled matrix product with tl.dot, check its handling of incomplete tiles, and find what limits it, from the arithmetic intensity of a tile and the assignment of tiles to programs to the tensor-core instructions, registers and shared memory the compiler gives it on an A100, an H100 and a B200.
goals:
  - Write a tiled matmul with `tl.dot` and an fp32 accumulator, mask it for ragged shapes, and test it against PyTorch in fp32 and fp16, using NaN guard regions to detect some masking errors
  - Count what a tile buys, $2\,\text{BM}\,\text{BN}/((\text{BM}+\text{BN})\,e)$ FLOP per byte, 64 for a 128 × 128 tile of fp16, and estimate what it costs in the builds shown, the accumulator's registers and $S-1$ pipeline buffers of shared memory on an A100 against $S$ on an H100, 98,304 bytes on an H100 for 128 × 128 × 64 tiles in three stages (65,536 on an A100)
  - Read the tensor-core instructions (`mma.sync`, `wgmma`, `tcgen05.mma`), the spills and the TMA copies in the compiled code, order programs for L2 reuse, and autotune with `triton.autotune`, pruning configurations that cannot fit
---

[Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#measure) counts 854,654,976 FLOPs per token for the 124M model. Its estimate counts the weight and attention matrix products, omitting work such as normalization. These products can use tensor cores and reuse each input many times. The [H100 SXM](https://www.nvidia.com/en-us/data-center/h100/) has a dense bf16 tensor-core peak of about 989 TFLOP/s. How can we feed it enough data? Following [Triton’s matrix multiplication tutorial](https://triton-lang.org/main/getting-started/tutorials/03-matrix-multiplication.html), we give each program one tile of the output and walk along the shared dimension with `tl.dot`. A custom kernel can fuse an activation or scale before the store or form part of a larger kernel such as attention (Modules 7 and 8). We test fp32 and fp16 products on ragged shapes in the interpreter, model L2 reuse, then inspect instructions, register pressure and shared memory in offline builds for an A100, an H100 and a B200. To demonstrate the autotuner without a GPU we substitute a cost model for the timer.

## Tiles, the K loop and `tl.dot` {#tiles}

Take $C=AB$ with $A$ of $M\times K$ and $B$ of $K\times N$. The kernel gives each program one BM × BN **tile** of $C$, so a launch has $\lceil M/\text{BM}\rceil\lceil N/\text{BN}\rceil$ programs. A program walks along $K$ in steps of BK, the **K loop**: at each step it loads a BM × BK tile of $A$ and a BK × BN tile of $B$ and adds their product into an **accumulator** intended to stay on chip for the whole loop; at the end it writes its tile of $C$ once. [Systems for AI, Module 5](../ai-systems/module_05_EN.html#tiling) shows why this cuts the traffic from global memory: in a full tile each input is used BN or BM times. In Triton the loop takes a dozen lines (the whole kernel is in the compute block):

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

A block of pointers comes from broadcasting: a column of row offsets times the row stride plus a row of column offsets times the column stride. Strides let us use a transposed matrix without copying it. The compute block checks one. Assume positive dimensions, compatible 2D inputs with matching types on the same device and a separate, non-overlapping output of the correct shape and type. These short examples assume index and stride products fit signed 32-bit arithmetic. For large tensors widen indices before multiplying, as in Module 2. How a program id becomes the pair (`pid_m`, `pid_n`) is the second section's subject.

`tl.dot(a, b, acc)` returns $ab+\text{acc}$, and `tl.zeros` with `dtype=tl.float32` makes the accumulator fp32 whatever the inputs. Tensor cores add 16-bit products into fp32 natively: the instruction the compiler picks on an A100 is an `mma.sync` whose type suffix, `.f32.f16.f16.f32`, says fp16 inputs and an fp32 sum in and out. A 16-bit running sum can lose small terms. In the compute block, we sum 4,096 products of fp16 numbers in each of 1,000 dot products. Rounding the running sum to fp16 after each addition gives a maximum absolute error of 1.6% of the largest fp64 reference magnitude. Keeping it in fp32 gives a ratio of 1.7e-6. The tile is rounded to the output type once, at the store. That is also where the tutorial applies an activation, "while the accumulator is still in FP32", and where a kernel of your own adds a bias or a scale without a separate pass over the output.

::: example What 16 bits hold
fp16 stores 10 fraction bits, so between $2^{11}=2{,}048$ and 4,096 neighbouring fp16 numbers are $2^{11-10}=2$ apart: adding a positive product below 1 to 2,048 and rounding to nearest leaves 2,048 unchanged. In the other direction the next number is 2,047, so subtracting 0.75 already changes the result. At 64 the upward spacing is $2^{6-10}=1/16$. bf16 stores 7 fraction bits, so its upward spacing is already 2 at $2^8=256$. **TF32**, the format below, keeps fp32's exponent and 10 of its 23 mantissa bits: for normal finite inputs whose conversion stays normal and finite, truncating an fp32 number to it changes the number by less than $2^{-10}\approx9.8\times10^{-4}$ of itself, and rounding by at most half that, $4.9\times10^{-4}$. These are the relative errors of single inputs; the compute block measures what they do to a product.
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

Shapes rarely divide by the tiles, and the kernel treats each edge differently. Rows of $A$ and columns of $B$ past the edge wrap round, `% M` and `% N`: those loads stay inside the matrices and need no mask, and the rows and columns of $C$ they produce are never stored. Along $K$ a wrapped load would add wrong products, so the loads are masked with `other=0.0`, and zeros add nothing to a dot product. The store is masked to the matrix. We use power-of-two tile sides for the ranges starting at zero in `tl.arange`, and in Triton 3.9.0 a compiled `tl.dot` needs BK of at least 16 for 16-bit inputs and 8 for fp32 ([`min_dot_size`](https://github.com/triton-lang/triton/blob/v3.9.0/third_party/nvidia/backend/compiler.py) in the NVIDIA backend); the corresponding minimum for BM and BN is 1. The interpreter need not enforce backend constraints. Test a new shape with `compile_for` too. Invalid accesses can corrupt memory or crash the process. The compute block reserves NaN guard regions, then deliberately increases $K$ by 8 **within the allocated buffers**. Now every entry of $C$ is NaN. This catches that particular overread. Unchanged guards cannot prove that every access was valid. Keep masks in place even when experimenting.

::: example A shape just past a tile
A 4,100³ product with 128 × 128 × 64 tiles needs $\lceil4{,}100/128\rceil^2=33^2=1{,}089$ programs, each taking $\lceil4{,}100/64\rceil=65$ steps along $K$. The tensor cores multiply whole tiles, so they do $2\times4{,}224^2\times4{,}160\approx148.4\times10^9$ FLOPs, of which $2\times4{,}100^3\approx137.8\times10^9$ FLOPs are wanted: 7.1% of the work is padding. A 4,096³ product needs 137.4 GFLOP and, with 1,024 programs of 64 steps, pads nothing: 0.3% fewer useful FLOPs for 7.4% less work. Choosing dimensions that are already tile multiples can avoid overhead. Padding 4,100 up to a multiple does not remove the extra arithmetic.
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

fp32 inputs bring a surprise. On an A100 or H100, `tl.dot` on fp32 tiles runs on the tensor cores in TF32 unless told otherwise: its `input_precision` argument defaults to `"tf32"` on NVIDIA GPUs (or to the environment variable `TRITON_F32_DEFAULT`), and also accepts `"tf32x3"`, `"ieee"`, `"bf16x3"` and `"bf16x6"`. This lesson’s wrapper passes `PRECISION` explicitly, so changing the environment default will not change these builds. The compiled code for a 64 × 64 × 32 tile on an A100 shows the three main choices (compute block, part 7). `"tf32"` gives 32 `mma.sync...tf32.tf32` per thread and no conversion of the inputs, which, as the [`tl.dot` documentation](https://triton-lang.org/main/python-api/generated/triton.language.dot.html) warns, "may be truncated to TF32 format ... without rounding": the model below drops the low 13 bits. `"tf32x3"` splits each input into a rounded TF32 part and a remainder (80 `cvt.rna.tf32.f32`) and does three products, 96 `mma.sync`. `"ieee"` gives up the tensor cores for 1,024 ordinary `fma.rn.f32` per thread. [NVIDIA’s A100 specifications](https://www.nvidia.com/en-us/data-center/a100/) give dense peak rates of 156 TFLOP/s for TF32, 312 for fp16 and 19.5 for fp32 off the tensor cores. These are ceilings, with fp32 at a sixteenth of fp16.

[PyTorch’s `set_float32_matmul_precision`](https://docs.pytorch.org/docs/2.16/generated/torch.set_float32_matmul_precision.html) defaults to full fp32. [Triton’s interpreter](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/runtime/interpreter.py) uses NumPy’s matrix multiplication and ignores `input_precision`. A comparison with `torch.matmul` that passes at $10^{-5}$ here may fail on a GPU. For $K=4{,}096$, part 3 measures maximum absolute error divided by the largest absolute fp64 reference value. It uses fp64 products and sums to isolate **input** error. Truncating to TF32 gives $7.8\times10^{-4}$ and rounding gives $3.0\times10^{-4}$. The three-product model for tf32x3 omits only the product of the two remainders and truncates the remainders to TF32. It gives $7.4\times10^{-8}$ here. The separate fp32 baseline gives $3.8\times10^{-7}$ including accumulation error. A real tf32x3 kernel also incurs accumulation error. Neither $10^{-3}$ nor any other single tolerance is justified for all inputs by this example. Test representative cases and try `input_precision="ieee"` to isolate precision effects. The interpreter also stores bf16 as raw bit patterns, so the launcher uses `DOT` to widen those tiles to fp32 before `tl.dot` in the interpreter only (Module 11).

## What a tile buys {#reuse}

At each full step along $K$ a program loads $\text{BM}\cdot\text{BK}+\text{BK}\cdot\text{BN}$ numbers and does $2\,\text{BM}\,\text{BN}\,\text{BK}$ FLOPs. With $e$ bytes per element, its **arithmetic intensity** for input loads alone (excluding the output store and ignoring caches) is
$$
\begin{aligned}
I&=\frac{2\,\text{BM}\,\text{BN}\,\text{BK}}{(\text{BM}\,\text{BK}+\text{BK}\,\text{BN})\,e}\\
&=\frac{2\,\text{BM}\,\text{BN}}{(\text{BM}+\text{BN})\,e}.
\end{aligned}
$$
BK cancels: it sets how much shared memory a step needs, not the intensity. For a square tile of side $b$ this is $b/e$, Systems for AI's $b/2$ for 2-byte numbers; a non-square rectangle does worse than a square of the same area. In fp16 a 16 × 16 tile does 8 FLOP per byte, 64 × 64 does 32, 128 × 128 does 64, 128 × 256 does 85.3 and 256 × 256 does 128 (compute block, part 4). Every one is below the H100 SXM's dense fp16 balance point of 295 FLOP per byte ([Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#roofline)), so if every tile load went to HBM, none of these tile sizes would make a matrix product compute-bound on an H100. The L2 cache has to catch most of the loads.

Bigger tiles can improve reuse but also consume more resources. For an evenly distributed register-resident fp32 accumulator, the average count is, $\text{BM}\,\text{BN}/(32\,w)$ per thread with $w$ warps: 128 for a 128 × 128 tile with 4 warps, 64 with 8, and 256 for 128 × 256 with 4 warps, more than the 255 registers the compiler gives a thread at most, so it spills (third section). Each pipeline stage's pair of input tiles lives in shared memory, $(\text{BM}\,\text{BK}+\text{BK}\,\text{BN})\,e$ bytes: 32,768 for 128 × 128 × 64 in fp16. A larger tile also means fewer programs, and a product with fewer programs than the GPU has SMs leaves some idle.

::: example What a 4,096³ product asks of the L2
A 4,096³ product in fp16 does $2\times4{,}096^3=137{,}438{,}953{,}472$ FLOPs: 139.0 µs at the H100's 989 TFLOP/s. Reading $A$ and $B$ once and writing $C$ once moves 100,663,296 bytes, 30.0 µs at 3.35 TB/s: an intensity of 1,365 FLOP per byte, well above the balance point of 295, so the product can be compute-bound. With 128 × 128 × 64 tiles, though, each of the 1,024 programs loads $64\times(128\times64+64\times128)\times2=2{,}097{,}152$ bytes, and together they load 2,147,483,648, each tile of $A$ and $B$ 32 times: 641 µs if all came from HBM, at the tile's intensity of 64. In the 139.0 µs of arithmetic HBM can deliver 465.5 MB, of which writing $C$ takes 33.6 MB, so in this model at least 79.9% of requested input bytes must come from cache to reach peak compute throughput. That is necessary but does not guarantee it.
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

Which loads hit in L2 depends on which programs run together. Triton's tutorial reasons, as the model below does, as if programs started in order of their id. The GPU scheduler makes no such guarantee. In **row-major order**, program `pid` takes tile (`pid // grid_n`, `pid % grid_n`), so programs that run together walk along one row of $C$: they share their tiles of $A$, but each needs its own column of $B$. **Grouped ordering** walks down `GROUP_M` rows of tiles before moving to the next column, so programs that run together cover a squarer block of $C$ and need fewer distinct tiles. The first lines of the kernel compute it, as tutorial 03 does:

```python norun
num_pid_in_group = GROUP_M * num_pid_n                  # programs in one band of GROUP_M rows of tiles
group_id = pid // num_pid_in_group
first_pid_m = group_id * GROUP_M
group_size_m = min(num_pid_m - first_pid_m, GROUP_M)    # the last band may be shorter
pid_m = first_pid_m + ((pid % num_pid_in_group) % group_size_m)   # down the band ...
pid_n = (pid % num_pid_in_group) // group_size_m                    # ... then across
```

Grouping changes which output tile a program id owns but preserves the arithmetic for each tile; the compute block checks that both orders give identical results. The project's `tile_loads` models the cache: programs run in waves of $P$ in increasing id order and step through $K$ together, each loading its tile of $A$ and then of $B$, and every load looks its tile up in a least-recently-used cache of a fixed number of tiles. With an unlimited cache it reproduces the tutorial's figure: the first nine programs of a product of 9 × 9 tiles, with nine steps along $K$, need 90 tiles in row-major order and 54 grouped by 3. For a 4,096³ fp16 product with 128 × 128 × 64 tiles, 132 programs at a time (one per SM of an H100) and an L2 of 3,200 such tiles (50 MiB), both orders read every tile exactly once. At 8,192³ with 128 × 128 × 128 tiles and room for 1,600 of them, row-major order reads 133,147 tiles, 4.36 GB, and grouped order with `GROUP_M` = 8 reads 44,221, 1.45 GB, against a floor of 8,192. A real L2 works in cache lines, not tiles, and programs do not run in tidy waves, so use the model to compare orders, not to predict a time. On a GPU, the tutorial reports that grouping improves its kernel "by more than 10% on some hardware architecture (e.g., 220 to 245 TFLOPS on A100)".

::: example Where 90 and 54 come from
Programs that cover $r$ rows and $c$ columns of tiles of $C$ need $r+c$ rows and columns of tiles of $A$ and $B$, each with one tile per step along $K$: $(r+c)\lceil K/\text{BK}\rceil$ distinct tiles. Nine programs in a row of a 9 × 9 grid with nine steps need $(1+9)\times9=90$; in a 3 × 3 block, $(3+3)\times9=54$. For $P$ programs at once, a single row of tiles needs $(1+P)$ per step and a complete square block $2\sqrt P$. At 8,192³ in the model, the row-major order's 133,147 tiles of 32,768 bytes take 1.30 ms at 3.35 TB/s and the grouped order's 44,221 take 0.43 ms, while the arithmetic takes 1.11 ms: under this roofline model, row-major order is memory-bound and grouping is compute-bound, even after allowing for the output write. The tutorial's A100 figures are 71% and 79% of its 312 TFLOP/s.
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
Part B starts from the tutorial's example: $M=N=K=1{,}152$ with tiles of 128, so 9 × 9 tiles of $C$ and nine steps along $K$, `GROUP_M` = 3, nine programs at once and an L2 of 64 tiles. Row-major order loads 810 tiles from memory and grouped order 324, a ratio of 2.5 to 1, against a floor of 162; the first nine programs need 90 distinct tiles in one order and 54 in the other. Raise the L2 to 200 tiles: both orders reach the floor. Put it back to 64 and run 27 programs at once: both read 324. When does the order matter, and why do 27 programs at once help row-major order as much as grouping does?
:::

## What the compiler builds {#compiled}

Module 3 reads compiled code in general; here is what is particular to a matrix product. Compiled for each GPU with the hints a launch adds (compute block, part 7), the same source becomes three different programs. On an A100 (`sm_80`) each warp issues `mma.sync.aligned.m16n8k16`, a 16 × 8 × 16 product: 64 collective instructions per warp at each step for a 128 × 128 × 64 tile with 8 warps. `cp.async.cg` copies the tiles from global to shared memory, 16 bytes at a time, without passing through registers, and `ldmatrix` moves them from shared memory into the registers that `mma.sync` reads. On an H100 (`sm_90`) a **warpgroup** of four warps issues `wgmma.mma_async` of shape `m64n128k16`, a 64 × 128 × 16 product, four per step. It reads both operands from shared memory through descriptors and runs asynchronously, so the operands need not occupy general registers alongside the accumulator. With three stages we count 124 registers in total per thread, against 185 on the A100. On a B200 (`sm_100`) `tcgen05.mma` keeps even the accumulator out of registers, in **tensor memory**, [512 columns by 128 rows of 32 bits](https://docs.nvidia.com/cuda/parallel-thread-execution/index.html) in the CTA’s address space, or 256 KiB; the kernel allocates it with one `tcgen05.alloc` and reads the tile back with one `tcgen05.ld` after the loop, and uses 98 registers.

**Software pipelining** overlaps the loads of later steps with the arithmetic of the current one. In these builds with `num_stages` $=S$, each pair of tiles is fetched $S-1$ steps before it is used. The A100 code shows it: 16, 24 and 32 `cp.async` per thread for 2, 3 and 4 stages, eight for each pair of tiles (32,768 bytes over 256 threads, 16 bytes each), $S-1$ pairs before the loop and one inside it. The pairs in flight need shared memory: $(S-1)\times32{,}768$ bytes on the A100, so 32,768, 65,536 and 98,304. On the H100 it is $S\times32{,}768$: 65,536, 98,304 and 131,072. `wgmma` reads its operands from shared memory while it runs, so the buffer of the current step cannot be refilled until it finishes, and Triton's pipeliner allocates one more ("Allocate additional buffer required by the wgmma pipelining", in `LowerLoops.cpp`). The B200 build keeps $S$ buffers too, plus 16 bytes. One program may use at most 166,912 bytes of shared memory on an A100 and 232,448 on an H100 or a [B200](https://docs.nvidia.com/cuda/blackwell-tuning-guide/index.html). Offline compilation can still succeed for an oversized request, as the compute block's H100 build of 128 × 256 × 64 tiles in five stages shows, at 245,760 bytes; the launch then raises `OutOfResources`, after comparing the kernel's shared memory with the device's limit.

All of this rests on the hints a launch adds: Triton marks pointers that are 16-byte aligned and integers that are multiples of 16, and fixes integers equal to 1 (Module 3). With integer hints and unit-stride constants removed (the “none” row still assumes aligned pointers), the A100 code loads its tiles with 64 plain `ld.global`, keeps a single 32,768-byte buffer and uses 255 registers: no `cp.async`, no multi-buffer pipeline here. The hints follow the shapes. If $K$ is not a multiple of 16, the launch marks neither $K$ nor $A$'s row stride, which is $K$ for a row-major $A$, and the A100 build loads $A$ with 32 `ld.global` while only $B$ keeps its `cp.async`, in 49,152 bytes of shared memory. The length mark matters even when the stride is aligned. $A$'s mask, `offs_k < K - k * BK`, varies along $A$'s rows, and with $K$ unmarked the compiler cannot show it constant over the 8 elements of a 16-byte copy; so padding only $A$'s storage, to a row stride of 4,112 for $K=4{,}100$, leaves the copy counts unchanged but reduces register use from 218 to 168 (compute block, part 7). $B$'s mask varies down its columns and leaves its rows whole. Padding $K$ itself with zeros on both inputs can restore the hint. Measure the cost of the padding as well.

Registers set the other limit. A 128 × 256 × 64 tile with 4 warps needs 256 accumulator registers per thread, and the compiler gives a thread at most 255: the A100 build reports a stack frame of 1,584 bytes per thread and the H100 build 816, while the B200 build, with its accumulator in tensor memory, needs 230 registers and spills nothing. With 8 warps the A100 build needs 128 accumulator registers per thread, uses 239 and spills nothing. Here the column labelled “spill” measures stack size. To locate any extra memory traffic within the loop, inspect the SASS as in Module 3.

::: example Shared memory and registers of one configuration
Tutorial 03's first configuration is 128 × 256 × 64 with 3 stages and 8 warps. A stage's pair of fp16 tiles takes $(128\times64+64\times256)\times2=49{,}152$ bytes, so the kernel asks for $2\times49{,}152=98{,}304$ bytes on an A100 and $3\times49{,}152=147{,}456$ on an H100. Its accumulator takes $128\times256/(32\times8)=128$ registers per thread. Its intensity is $2\times128\times256/(384\times2)\approx85.3$ FLOP per byte. The most stages that fit are four on either GPU: $3\times49{,}152=147{,}456\le166{,}912$ on the A100, where five would need 196,608, and $4\times49{,}152=196{,}608\le232{,}448$ on the H100, where five would need 245,760.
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

Hopper and Blackwell have one more way to move tiles. A **tensor descriptor** describes a matrix in global memory, its base, shape, strides and the block shape to fetch, and on these GPUs its loads and stores become **TMA** (tensor memory accelerator) copies: one instruction moves a whole tile between global and shared memory, and the hardware knows the matrix's bounds. The lesson's `matmul_tma_kernel` builds three with [`tl.make_tensor_descriptor`](https://triton-lang.org/main/python-api/generated/triton.language.make_tensor_descriptor.html), giving each a base pointer, `shape=[M, K]`, `strides=[K, 1]` and `block_shape=[BM, BK]` for $A$, and loads a tile with `a_desc.load` at the offsets `[pid_m * BM, k * BK]`. It needs no masks and no wrap-round: a load past an edge comes back as zeros and a store past one is dropped. In the interpreter it gives the same result as the pointer kernel, bit for bit, on a ragged shape. The base pointer and row stride in bytes must both be multiples of 16, with the last stride equal to one element. Even a contiguous view may start at a misaligned offset. The launcher must reject an fp16 matrix with $K=70$, as `matmul_tma` does with an assertion before anything runs (the interpreter would refuse it too). Compiled for the H100 it has 7 `cp.async.bulk.tensor` instructions (six tile loads, the store of $C$) in place of `cp.async`, 90 registers instead of 124, and 384 bytes of global scratch per program for three 128-byte descriptors that the kernel writes with `tensormap.replace`; on a GPU Triton asks the function given to `triton.set_allocator` for that scratch, as the launcher does. Descriptors built on the host, with `TensorDescriptor` from `triton.tools.tensor_descriptor`, avoid this per-program scratch. On the A100 the same source falls back to `cp.async` and `mma.sync`.

So the best configuration depends on the GPU, the shapes and the types, and the practical answer is to measure. [`triton.autotune`](https://triton-lang.org/main/python-api/generated/triton.autotune.html) takes a list of `triton.Config`, each fixing constexprs and `num_warps` and `num_stages`, and a `key` of argument names. On a cache miss with multiple candidates, the autotuner benchmarks the remaining configurations with `do_bench`, keeps the fastest and caches it in memory; the key also holds the dtypes of the tensor arguments, so fp16 and fp32 inputs are tuned apart. For fp16 inputs on a GPU it looks like this (as in tutorial 03; not run here):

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

Each configuration is a compile and a benchmark, so a long list is slow to tune. `prune_configs_by` cuts it before anything runs: `early_config_prune`, called with the configurations and the kernel's arguments, drops what cannot work, and `perf_model` with `top_k` keeps the configurations a cost model ranks best. A configuration that still fails with `OutOfResources` gets an infinite time, and ties go to the configuration listed first. Because tuning runs the kernel several times, a kernel that adds into its output, a split-K product for one (Exercise 4.3), must reset its output for each trial, for instance with `reset_to_zero` (or `restore_value` for one it changes in place); a `pre_hook` of your own replaces the hook that does the resetting. The compute block runs the autotuner in the interpreter with a stand-in for `do_bench`: an optimistic time estimate for cold data, from the FLOPs the tiles do at the tensor-core rate of the SMs the grid can fill, or the least traffic, whichever is longer. Its early pruning applies this section's approximate buffer and register estimates for an H100 to tutorial 03's sixteen configurations: five of them, the ones with BK = 128 that follow the tutorial's comment "Good config for fp8 inputs", are estimated to need 262,144 to 327,680 bytes of shared memory in fp16 and are dropped. The model keeps three, each of which runs in the interpreter and computes the right product, and for a 256³ product it chooses 64 × 32 × 32 tiles: with only 32 programs on 132 SMs, small tiles can use more of the GPU. Here 64 × 32 ties with 32 × 64 and comes first in the list. The model cannot see stages, warps or latency, which is what the GPU's clock is for.

::: compute A matrix product, checked and compiled
The first block is the project's library as this lesson uses it: the compiling and roofline helpers from `kernels.py` and its section for this module, with three changes. `matmul_kernel` takes a constexpr `PRECISION` and passes it to `tl.dot` as `input_precision`; `matmul` takes `precision=` and `out=`, so that the result can go into a view of a larger buffer; and `matmul_tma_kernel`, with its launcher `matmul_tma`, is new. As in `kernels.py`, `matmul`'s docstring gives the NVIDIA backend’s limits in Triton 3.9.0: BK of at least 16 (8 for fp32), with a minimum of 1 for BM and BN. The second block prints (1) the matmul against PyTorch in fp32, fp16 and bf16 (through fp32) on ragged shapes, and a comparison of fp16 and fp32 running sums; (2) the masks, tested with NaN past every edge; (3) the error of TF32 inputs; (4) intensity, shared memory and accumulator registers of one tile; (5) the roofline of a 4,096³ product on an H100; (6) the L2 model; (7) the compiled matmul for A100, H100 and B200 across tiles, stages and hints; (8) the descriptor kernel, run and compiled; and (9) autotuning with the cost model. The 23 offline compilations run up to four at a time in separate processes. Part 7 counts static PTX instructions, including the pipeline prologue and a single copy of the loop body. Collective instructions involve a warp or warpgroup, and some instructions are predicated. The table gives neither executed instructions per thread nor GPU timings.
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

The interpreter comparisons use the ratio of two maxima, not the maximum of elementwise relative errors. The worst fp32 ratio is $6.7\times10^{-7}$, consistent with different summation orders. For fp16 it is $4.6\times10^{-4}$ (threshold $2^{-10}$), with 99.9% of outputs identical. For bf16 it is $7.3\times10^{-3}$ (threshold $2^{-7}$), yet only 49.9% are identical. The interpreter truncates when converting to bf16 where PyTorch rounds (Module 11). The NaN test detects the deliberate overread. For the aligned 128 × 128 × 64 tiles the table shows $(S-1)\times32{,}768$ bytes of shared memory on `sm_80` and $S\times32{,}768$ on `sm_90` and `sm_100` (plus 16 bytes on the latter). For a GPU comparison, check the result before timing against `torch.matmul` with `triton.testing.do_bench` (Module 9). The example uses a tolerance scaled to this fp16 output and the launcher’s default warp count. Compare measured times with the idealized compute time of 139.0 µs for a 4,096³ product on an H100 SXM.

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

## Elsewhere on this site {#elsewhere}

[Systems for AI, Module 5](../ai-systems/module_05_EN.html#tiling) derives why tiles cut a matrix product's traffic, and [its Module 4](../ai-systems/module_04_EN.html#execution) describes the SMs, warps, shared memory and tensor cores the compiled code above uses; [its Module 6](../ai-systems/module_06_EN.html#timers) times kernels honestly, which autotuning on a GPU relies on. [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#roofline) explains the roofline and the balance point, and [its Module 19](../ai-maths/module_19_EN.html#formats) the fp16, bf16 and fp32 formats. [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#kernels) runs a model's matrix products in bf16 under autocast, and [Foundation Models, Module 17](../llm/module_17_EN.html#mlp-attention) builds the gated MLP and the grouped-query attention whose weights these products multiply. In this series, Module 3 reads compiled code and occupancy in general, Module 6 computes the output layer's product and the loss chunk by chunk, so that the logits are never held whole, Modules 7 and 8 use `tl.dot` inside FlashAttention, Module 9 measures kernels and autotuning on a GPU, and Module 11 multiplies FP8 matrices with scales.

## Exercises {#exercises}

:::: exercise Checking a configuration by hand {#ex-4-1} ★
Tutorial 03 lists 64 × 256 × 32 tiles with 4 stages and 4 warps. For fp16 inputs, use this lesson’s buffer model to estimate (a) the tile's arithmetic intensity, (b) the shared memory it asks for on an A100 and on an H100, and (c) its accumulator registers per thread. Does it pass the compute block's early pruning for an H100?
::: solution
(a) $2\times64\times256/((64+256)\times2)=51.2$ FLOP per byte, between a 64 × 64 tile's 32 and a 128 × 128 tile's 64: a thin tile reuses less than a square one of the same area would. (b) A stage holds $(64\times32+32\times256)\times2=20{,}480$ bytes; the model gives $S-1=3$ buffers on the A100 (61,440 bytes) and $S=4$ on the H100 (81,920 bytes), within the respective limits of 166,912 and 232,448 bytes. (c) $64\times256/(32\times4)=128$ registers per thread, half the 256 used as a pruning threshold. It passes: 81,920 bytes is under 232,448 and 128 is under 256.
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

:::: exercise The configurations for fp8 {#ex-4-2} ★★
Tutorial 03 marks 128 × 256 × 128 with 3 stages and 8 warps as a "good config for fp8 inputs". Assume the buffer model and a suitable kernel for each dtype. (a) What shared memory does it ask for on an H100 with fp8 inputs (1 byte) and with fp16 inputs? (b) What is its intensity in each? (c) With fp16 inputs, what happens when `triton.autotune` tries it on an H100, and what does it cost? (d) What is the largest `num_stages` with which it fits on an H100 in fp16, and is that a good choice?
::: solution
(a) A stage holds $128\times128+128\times256=49{,}152$ elements. With fp8 the kernel asks for $3\times49{,}152=147{,}456$ bytes, which fits in 232,448; with fp16, 294,912, which does not. (b) $2\times128\times256/(384\,e)$: 170.7 FLOP per byte in fp8, 85.3 in fp16. Halving the bytes per element halves the shared memory of each stage and doubles the intensity of the same tile, which is why the tutorial pairs fp8 with BK = 128. (c) If compilation succeeds but shared memory exceeds the device limit, Triton raises `OutOfResources` before execution. The [autotuner](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/runtime/autotuner.py) assigns the failed trial an infinite time. Any finite result beats it. A new key can therefore waste a compile or a launch attempt, which is why the compute block's `early_config_prune` drops it, with four other fp8 configurations, before anything compiles. (d) With $S=2$ it needs $2\times98{,}304=196{,}608$ bytes on an H100 and fits; but the model allows only one future pair of tiles in flight while the current step computes, and a smaller tile with more stages, such as tutorial 03's 128 × 256 × 64 with 3 stages (147,456 bytes), is worth benchmarking.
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

:::: exercise A split-K product for a weight gradient {#ex-4-3} ★★★
A layer's weight gradient $X^\top\,\delta Y$ for a 128 × 128 weight over 16,384 tokens is a product with $M=N=128$ and $K=16{,}384$. Assume fp16 inputs throughout. (a) With fp16 output and 128 × 128 tiles, how many programs does it launch, and what does that cost on an H100 against the product's roofline time? (b) **Split-K** gives each of `SPLIT_K` programs per tile a slice of $K$ and adds the partial tiles into an fp32 $C$ with `tl.atomic_add`. With 64 × 64 tiles and `SPLIT_K` = 32, how many programs, and how many bytes of atomic additions against the bytes of $A$ and $B$? (c) Write the kernel and test it in the interpreter. (d) Why does autotuning it need `reset_to_zero`, and what would three configurations without it return if each is tried once before the final run?
::: solution
(a) One program: a program runs on one SM, so at most 1/132 of the H100's arithmetic is available. The product does $2\times128^2\times16{,}384=536{,}870{,}912$ FLOPs, which take 71.7 µs on one SM's share of 989 TFLOP/s; reading $A$ and $B$ once and writing $C$ moves 8,421,376 bytes, 2.5 µs at 3.35 TB/s, so the roofline time is 2.5 µs, memory-bound at an intensity of 64 FLOP per byte. The compute-only bound for one program is 28.5 times this whole-device bound. These are model estimates.

(b) $(128/64)^2=4$ tiles times 32 slices make 128 programs, enough for at most 97% of the SMs at once, each covering 512 of $K$. Each adds a 64 × 64 fp32 tile, 16,384 bytes, into $C$: 2,097,152 bytes of fp32 contributions to the atomics, a quarter of the 8,388,608 bytes of $A$ and $B$. This counts operands, not read-modify-write traffic at HBM. On a GPU the atomic updates to each element can occur in different orders and therefore round differently (Module 5). The interpreter runs the programs serially.

(c) The kernel below gives program (`t`, `s`) tile `t` and the blocks `s`, `s + SPLIT_K`, ... of $K$; the launcher's grid is two-dimensional. On the smaller test case below with 8 splits it agrees with PyTorch to $5.7\times10^{-7}$ of the largest output.

(d) On the first call our replacement for `do_bench` runs each configuration once, then the autotuner launches the winner. All four calls add to $C$. Without `reset_to_zero=["c_ptr"]` the result is about four times the product. The printed ratio is the least-squares scale factor against the reference, so it cannot verify every element. The real [`do_bench`](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/testing.py) typically calls each kernel many times. The [autotuner](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/runtime/autotuner.py) resets $C$ before each trial and once after benchmarking when requested. A custom `pre_hook` replaces this behavior. On a cache hit there may be no tuning at all, so the launcher still needs to initialize $C$ for each product.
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

## Check yourself {#quiz}

```quiz
? Compiled with `num_stages=3`, a 128 × 128 × 64 fp16 matmul asks for 65,536 bytes of shared memory on an A100 and 98,304 on an H100. Why the difference?
- [ ] The H100 uses larger tiles for the same configuration
- [x] `wgmma` reads its operands from shared memory while it runs, so Triton keeps one more buffer than the $S-1$ that `mma.sync` needs
- [ ] The H100 stores the accumulator in shared memory
> Each buffer holds a 32,768-byte pair of tiles: two on the A100, three on the H100. On a B200 the accumulator moves to tensor memory, not to shared memory.

? A Triton fp32 matmul agrees with `torch.matmul` to $10^{-7}$ in the interpreter and differs by about $10^{-3}$ of the largest output on an H100. The likeliest cause?
- [ ] A missing mask along $K$
- [x] `tl.dot` uses TF32 for fp32 inputs by default on the GPU, PyTorch uses full fp32, and the interpreter ignores `input_precision`
- [ ] Grouped ordering changes the order of the additions
> Try `input_precision="ieee"` or `"tf32x3"` and check whether the error shrinks. An error near $10^{-3}$ is a clue. It cannot rule out a masking bug.

? What does grouped ordering (`GROUP_M`) change?
- [ ] The FLOPs each program does
- [ ] The input tiles needed to compute a given output tile
- [x] The assignment of output tiles to program ids, which can affect L2 reuse
> Each tile of $C$ still needs the same inputs. Grouping can give nearby program ids more tiles in common. The hardware decides when they run.
```
