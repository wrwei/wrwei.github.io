---
title: A first kernel
part: 1
minutes: 90
needs: Python and PyTorch; Systems for AI, Modules 4 and 5, help
lead: Write a Triton kernel, launch it over a grid, test it against PyTorch on a computer without a GPU, read the instructions a GPU would run, and know before renting one how fast an elementwise kernel can be.
goals:
  - Write a kernel as a grid of programs, each loading a block of offsets under a mask, with its block size a `tl.constexpr`, and launch it with a grid from `triton.cdiv` or from a function of the launch's arguments
  - Test a kernel in Triton's interpreter against PyTorch, exactly where the arithmetic allows and with a tolerance derived from the number format where it does not, and catch a missing mask that the interpreter cannot see
  - Count the bytes an elementwise kernel moves and turn them into a roofline time; SwiGLU's activation for 4,096 tokens of Llama 3 8B moves 336 MiB fused against 896 MiB as three eager kernels, 105 µs against 280 µs on an H100
---

Every PyTorch operation that computes on a GPU runs a **kernel**, a function that the GPU executes on thousands of threads at once ([Systems for AI, Module 4](../ai-systems/module_04_EN.html#execution)). PyTorch calls a ready-made kernel for each operation, and `torch.compile` generates new ones that fuse chains of operations. This series writes them by hand, in Triton, the language `torch.compile` itself generates for GPUs. A Triton kernel says what one *program* does to one *block* of a tensor, and the compiler decides how a GPU's threads carry it out. This lesson writes two kernels: the vector add of Triton's first tutorial, and SwiGLU's activation, $\mathrm{silu}(a)\cdot b$, in one pass where eager PyTorch makes three. It runs them on a computer without a GPU, tests them against PyTorch, counts the bytes they move, which for such kernels sets their speed, and reads the instructions an H100 would run. Writing, proving, counting and reading recur in every lesson of the series, and this one sets up the tools for all four.

## Programs, blocks and masks {#grid}

Write a kernel last. Try `torch.compile` first. Its code generator, TorchInductor, fuses chains of elementwise operations, and reductions with the elementwise work around them, into single kernels, and on a GPU it writes them in Triton: `"triton"` is PyTorch 2.16's default `cuda_backend`. [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#kernels) shows what it fuses in a training step. On this machine's CPU, `torch.compile` turns `a * torch.sigmoid(a) * b`, three eager kernels, into one generated kernel, `cpp_fused_mul_sigmoid_0`, which is all that this lesson's fused kernel does. A kernel of your own pays in three cases. The compiled code may still move far more bytes than the computation needs, which a profile shows ([Systems for AI, Module 6](../ai-systems/module_06_EN.html#mfu)). The fast version may be a different algorithm, which no compiler derives from the eager code, such as FlashAttention's online softmax over blocks of keys (this series' Modules 7 and 8): Inductor itself recognises attention written out in full and hands it to PyTorch's fused attention kernels, which people wrote by hand. Or the operation is new, and no library has it yet. Every kernel is code to test, port to the next GPU and maintain, so measure before writing one, and again after.

Triton's unit of work is the **program**, one running instance of the kernel. A launch starts a **grid** of programs, numbered along one, two or three axes, and `tl.program_id(axis)` gives a program its number. On an NVIDIA GPU a program runs as one thread block of `num_warps` warps, 4 by default, on one streaming multiprocessor. A program computes on **blocks**: tensors of values held in its registers, whose shape is fixed when the kernel is compiled, a power of two along each axis, with at most $2^{20}=1{,}048{,}576$ elements (Triton 3.9.0's `validate_block_shape`). In CUDA C++ you write what each thread does. In Triton you write what each program does to its blocks, and the compiler spreads every block over the program's threads, picks the vector instructions and keeps the values in registers. Here is the add, as in Triton's tutorial `01-vector-add.py`; the compute block runs exactly this code:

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

A tensor passed to a kernel arrives as a **pointer** to its first element, so `x_ptr + offs` is a block of 1,024 pointers, and `tl.load` reads all of them at once. Program `pid` takes the **offsets** `pid * BLOCK + tl.arange(0, BLOCK)`: program 0 takes elements 0 to 1,023, program 1 the next 1,024, and so on. Offsets index the tensor's memory, which is why `add` insists on contiguous tensors. When $n$ is not a multiple of the block, the last program's offsets run past the end. The **mask** `offs < n` switches those **lanes** off: a masked lane neither loads nor stores. A masked load returns the value given as `other=`, and without one, says Triton's documentation, the value is undefined; nothing here reads it, but a reduction would (Module 2). `BLOCK` is a **`tl.constexpr`**, a value known when the kernel is compiled, as the length of `tl.arange` must be. Each value of `BLOCK` compiles a kernel of its own, with the block's size built into its instructions.

A kernel is launched by indexing it with its grid and calling it. The grid is a tuple of program counts, here `(triton.cdiv(n, block),)`, where `triton.cdiv(a, b)` is $\lceil a/b\rceil$; or it is a function that returns such a tuple. Triton calls the function with the launch's arguments in a dictionary, by convention named `meta`, so that the grid follows a block size chosen elsewhere, as it must under autotuning (Module 4):

```python norun
grid = lambda meta: (triton.cdiv(n, meta["BLOCK"]),)
add_kernel[grid](x, y, out, n, BLOCK=256)   # 385 programs for n = 98,432
```

Pass `tl.constexpr` arguments by keyword, as the tutorial asks. On a GPU the call returns as soon as the kernel is queued, before it has run, so time it only as [Systems for AI, Module 6](../ai-systems/module_06_EN.html#timers) explains.

::: widget name=grid
In part A, keep the 1-D split of the default 7 × 40 tensor with BLOCK 64: grid (5,), 320 lanes, of which 40, 12.5%, are switched off, all in the last program, which has 24 active lanes. Try BLOCK 16, then 512. Why does only the last program need its mask, and which block size wastes the most lanes? Then switch to the 2-D split: the default 32 × 64 tile covers the whole tensor with one program and switches off 1,768 of its 2,048 lanes; try tiles of 8 × 8. Part B, the order in which a matrix product's programs run, returns in Module 4.
:::

::: example Covering a ragged vector
Triton's tutorial adds vectors of $n=98{,}432$ elements. With BLOCK 1,024 the grid has $\lceil98{,}432/1{,}024\rceil=97$ programs and $97\times1{,}024=99{,}328$ lanes, of which 896, 0.9%, are masked, all in the last program, which has 128 active lanes. With BLOCK 4,096 there are 25 programs and 3,968 masked lanes, 3.9%. For $n=4{,}097$, one more than four blocks of 1,024, the fifth program has 1 active lane and 1,023 masked ones: a fifth of all the lanes do nothing. With 4 warps of 32 threads, each thread of a BLOCK-1,024 program handles 8 elements. And 97 programs can occupy at most 97 of an H100's 132 streaming multiprocessors: a vector this small leaves a GPU partly idle, however good the kernel.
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

## Testing without a GPU {#testing}

The series checks every kernel on an ordinary computer, in two ways that this section sets up once for every lesson. The first is Triton's **interpreter**. With the environment variable `TRITON_INTERPRET=1`, launching a `@triton.jit` kernel runs the same source in Python instead of on a GPU: Triton copies the memory of each tensor argument to the host, runs the programs one at a time in grid order, with NumPy doing each block's arithmetic, and copies the memory back. CPU tensors work as they are. The variable must be set before `triton` is imported, because Triton prepares its library functions that are themselves written in Triton, such as `tl.sum`, `tl.max` and `tl.sigmoid`, for one mode or the other at import; switched on later, the interpreter fails on any kernel that calls them. So the first block of every lesson's checked run begins:

```python norun
import os
os.environ.setdefault("TRITON_INTERPRET", "1")          # before importing triton
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")  # keep 3.9's default; it changes in 3.10
```

The second line keeps Triton 3.9's default of fusing a multiplication and an addition into one instruction in compiled code, and silences the warning that the default changes in Triton 3.10. `setdefault` leaves alone a value set outside: with `TRITON_INTERPRET=0`, on a machine with a GPU and with tensors on it, the same kernels run on the GPU. The interpreter is slow, so the checked runs keep tensors small and blocks large.

The interpreter runs your kernel, but it is not a GPU, and it misses mistakes a GPU would punish. It checks no bounds: a load or a store goes to whatever address the program computes. Programs never overlap, so races and missing synchronisation cannot show. `num_warps` and the other launch options are ignored, a masked load without `other=` returns zeros where a GPU's value would be undefined, and multiplications and additions are never fused. In Triton 3.9.0 it also gets bfloat16 arithmetic wrong, because it stores bf16 values as raw 16-bit integers and adds or multiplies those: the compute block's add of 64 bf16 pairs gets all 64 sums wrong. Converting bf16 to fp32 is exact, so the series' kernels that take bf16 widen it right after loading, its tests run in fp32 and fp16, and Module 11 shows the bug and how to test low precision honestly.

A test compares the kernel with a reference, here PyTorch's own result, and it should be exact wherever the arithmetic allows. The add allows it: an IEEE addition rounds the exact sum to the nearest representable number, in fp16 as in fp32, so the kernel and `x + y` must agree bit for bit, and the compute block checks `torch.equal` in both types at three lengths. SwiGLU's activation does not. The kernel computes $a/(1+e^{-a})\cdot b$ in fp32, while PyTorch computes $a\,\sigma(a)\,b$ with its own exponential, so in fp32 a third of the outputs differ from PyTorch's in the last bits, by up to 4 units in the last place. On a GPU the compiled kernel uses yet another exponential, an approximate hardware instruction (third section). A test of such a kernel needs a tolerance, and a reason for it. Comparing both results with a float64 reference computed from the same inputs gives the reason: each one's error, relative to the largest value.

::: example How close is close enough
fp16 keeps 10 bits after the binary point ([Maths for AI and LLMs, Module 19](../ai-maths/module_19_EN.html#formats)), so the numbers between $2^e$ and $2^{e+1}$ are $2^{e-10}$ apart, and rounding to the nearest moves a value $v$ by at most $2^{e-11}$:
$$
\lvert\mathrm{fl}(v)-v\rvert\le2^{-11}\lvert v\rvert.
$$
$2^{-11}$ is $4.88\times10^{-4}$. The kernel computes in fp32 and rounds once, at the store, so its error stays within $2^{-11}$ of the largest value plus fp32's own error, about $10^{-7}$: the compute block measures $2.7\times10^{-4}$. PyTorch's eager chain rounds after each of its three kernels, so its error can approach three times the bound, $1.46\times10^{-3}$; it measures $7.7\times10^{-4}$, nearly three times the kernel's. In fp32 one rounding moves a value by at most $2^{-24}\approx5.96\times10^{-8}$ of itself, and both the kernel and PyTorch measure $8.7\times10^{-8}$. The test follows from these bounds: within $2^{-11}+10^{-6}$ of the largest value in fp16, and within $10^{-6}$ in fp32. A tolerance found by loosening it until the test passed would also pass the next bug.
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

Masks need a test of their own, since the interpreter will not catch a missing one. Give the kernel inputs whose memory continues with poison past their end, and an output followed by a canary value, then check the result and the canaries. The compute block's `padded` puts a tensor at the start of a buffer rounded up to whole blocks: NaN follows each input, and $-7$ follows the output. With $n=4{,}097$, the kernel leaves all 1,023 canaries alone. The same kernel without its mask still computes all 4,097 sums correctly, so a test that compares only `out` with `x + y` passes; but it reads 1,023 poisoned elements past the end of each input and writes 1,023 NaNs over the canaries. On a GPU those writes land in whatever follows the tensor. PyTorch's GPU allocator rounds each allocation up to a multiple of 512 bytes and packs small ones, up to 1 MiB, into blocks of 2 MiB (`kMinBlockSize`, `kSmallSize` and `kSmallBuffer` in PyTorch 2.16's `c10/core/AllocatorConfig.h`), so a short overrun usually stays inside the allocator's memory, where it corrupts padding or a neighbouring tensor, silently, rather than stopping the program.

The second way to check a kernel without a GPU is to compile it for one. Given a kernel's source and a `GPUTarget`, `triton.compile` runs Triton's whole pipeline for a supported GPU: Triton IR, Triton GPU IR with its layouts, LLVM IR, then PTX, NVIDIA's assembly language, and a cubin assembled by the `ptxas` that ships inside Triton's wheel; for AMD, AMDGCN assembly and a binary. The series uses `sm_80` (A100), `sm_90` (H100), `sm_100` (B200) and `gfx942` (MI300X). Nothing runs, so this says nothing about time. It says exactly which instructions, how many registers and how much shared memory a GPU would get, the same on every compile. One process cannot both interpret and compile a kernel that calls Triton's library functions, so the series' helper `compile_for` writes the kernel's source to a file and compiles it in a fresh Python process without `TRITON_INTERPRET`, bypassing Triton's on-disk cache, which could otherwise return an old result and hide a failure. `compiled_facts` then counts instructions and reads registers and spills with `cuobjdump`, also in the wheel. One detail decides whether this is the code a GPU would really run. At a real launch, Triton's launcher inspects the arguments: a pointer aligned to 16 bytes, or an integer that is a multiple of 16, is marked divisible by 16, and an integer equal to 1 becomes a constant (`python/src/specialize.cc` in Triton 3.9.0). It compiles a separate version of the kernel for each pattern it meets. `compile_for` marks every pointer, as PyTorch aligns new tensors, and marks the integers named in `aligned=`; leave them out and the compiled code is not what a GPU would run.

## Bytes, the roofline and the compiled code {#roofline}

An elementwise kernel does a few operations per element and must read every input and write every output at least once. The add does 1 FLOP per element and moves 12 bytes in fp32, an **arithmetic intensity** of $1/12\approx0.083$ FLOP per byte, about 3,500 times below the 295 FLOP per byte at which an H100's arithmetic, rather than its memory, becomes the limit ([Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#roofline)). Its time is set by its bytes:
$$
t\ \ge\ \frac{\text{bytes moved}}{\text{bandwidth}},
$$
with the H100's 3.35 TB/s of memory bandwidth (Shah and others, 2024). This **roofline time** is a lower bound. A real kernel reaches some fraction of the bandwidth, and a very small one is dominated by costs the formula leaves out, such as launching it; Module 9 measures how close kernels come. The roofline also says what to optimise. FLOPs are nearly free here and bytes are not, and the bytes a single elementwise kernel must move are fixed by its inputs and outputs. The way to move fewer is to do more in each pass over memory: **fusion** ([Systems for AI, Module 5](../ai-systems/module_05_EN.html#fusion)).

SwiGLU's activation, $\mathrm{silu}(a)\cdot b=a\,\sigma(a)\,b$, sits between the matrix products of every SwiGLU MLP ([Foundation Models, Module 17](../llm/module_17_EN.html#mlp-attention)). Written as `a * torch.sigmoid(a) * b`, it runs as three eager kernels. `sigmoid` reads $a$ and writes $\sigma(a)$; the first product reads $a$ and $\sigma(a)$ and writes their product; the second reads that and $b$ and writes the result: $8n$ elements moved for $n$ outputs. The compute block counts them by watching the operations PyTorch dispatches. `F.silu(a) * b` runs two kernels, since PyTorch has a SiLU kernel of its own, and moves $5n$. The fused kernel reads $a$ and $b$ and writes the output, $3n$, three-eighths of the three-kernel chain; its intermediate values never leave registers. It widens 16-bit inputs to fp32 after loading (`.to(ACC)`), since `tl.exp` accepts only fp32 and fp64, and rounds once, at the store.

::: example SwiGLU's activation in Llama 3 8B
Llama 3 8B's MLP is 14,336 wide, 3.5 times its width of 4,096, so 4,096 tokens give $n=4{,}096\times14{,}336=58{,}720{,}256$ activations, 2 bytes each in bf16. The fused kernel moves $3n\times2=352{,}321{,}536$ bytes, 336 MiB, in at least 105.2 µs on an H100. `F.silu(a) * b` moves 560 MiB in 175.3 µs, and the three-kernel chain 896 MiB in 280.5 µs. Over the model's 32 layers, fusion saves 5.6 ms of the forward pass over these tokens against the three kernels, and 2.2 ms against `F.silu`. The kernel also runs two special-function operations per element: the exponential, and the reciprocal that its division becomes in the machine code (`MUFU.EX2` and `MUFU.RCP`, which Module 2 reads). At the H100's 3.9 TFLOP/s for such special functions (Shah and others, 2024), the 117.4 million of them need 30.1 µs, under a third of the time the bytes need: even fused, the activation is memory-bound.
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

What would a GPU run? The compute block compiles the add for an H100 as the launcher would build it for $n=98{,}432$, a multiple of 16. A program has 128 threads, so each thread handles 8 of the block's 1,024 elements. The compiler gives each thread two runs of four neighbouring floats and loads each run with one 16-byte instruction, `ld.global.v4.b32`: 4 such loads per thread for $x$ and $y$, and 2 stores of the same width, in 26 registers, with no shared memory. Across a warp, one such load reads 512 contiguous bytes, perfectly coalesced ([Systems for AI, Module 4](../ai-systems/module_04_EN.html#coalescing)). For the A100, `sm_80`, the counts and registers are the same. The mask costs two compares per thread, one per run of four: since $n$ is a multiple of 16 and every run starts at a multiple of 4, a run lies wholly inside the tensor or wholly past its end, and one predicate guards each vector load.

Without that knowledge the code changes. For $n=4{,}097$ the launcher cannot mark $n$, so the compiler cannot prove that the four lanes of a run share one mask value, and it splits every vector into single 32-bit accesses, each behind its own compare: 16 loads and 8 stores per thread instead of 4 and 2, and 8 compares instead of 2. The bytes are the same; the instructions that move them are four times as many, and whether that costs time depends on the GPU, which is for Module 9 to measure. With no mask at all the loads are vectors again and the compares vanish, but the kernel is then correct only when BLOCK divides $n$. Because the launcher compiles one version per pattern, the same `add` runs vector code on 98,432 elements and scalar code on 4,097. On an MI300X, whose wavefronts have 64 threads, each of the 256 threads of a 4-warp program takes 4 elements, one 16-byte `global_load_dwordx4` per input, in 10 vector registers, and without the hint 8 single loads. The fused SwiGLU compiles to the same vector loads plus, per thread, 8 `ex2.approx.f32` instructions and 8 `div.full.f32`. For fp32, Triton computes $e^x$ on NVIDIA GPUs as $2^{x\log_2e}$ with that approximate hardware exponential, and its own tests hold `div.full.f32` to within 2 units in the last place. That is why the tolerance of the second section must hold on a GPU as well: there the same formula runs on different instructions.

::: example What the launcher told the compiler
$98{,}432=16\times6{,}152$, so the launcher marks $n$; $4{,}097=16\times256+1$, so it cannot. Each thread's 8 elements of an input are 32 bytes, two 16-byte vectors, so the two inputs take 4 loads and the output 2 stores, and one load instruction across a warp's 32 threads covers $32\times16=512$ bytes. Unmarked, each element is its own access: 16 loads and 8 stores, four times as many instructions. The compares fall from one per element to one per four. Whichever version runs, each full program moves $1{,}024\times12=12{,}288$ bytes, and the whole launch 1,181,184 bytes, which an H100's memory moves in 0.35 µs: far too little work to occupy a GPU, as the first example found. On the MI300X, $1{,}024/(4\times64)=4$ elements of 4 bytes make one 16-byte load per input.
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

::: compute Two kernels, tested, counted and compiled
The first block is this module's part of the project's `kernels.py`: `add_kernel` and `swiglu_fwd_kernel` with their launchers, PyTorch references and byte counts, and `acc_type`. New here are `add_kernel_nomask`, the add without its mask; `padded`, which builds the poisoned buffers; `tensor_bytes` and `Traffic`, which record the operations eager PyTorch dispatches and the bytes they read and write; and `worst`, the error measure. It prints (1) the kernels against PyTorch at three lengths, in fp32 and fp16, a launch with a grid read from `meta`, and the interpreter's bf16 bug; and (2) the missing mask, caught by poisoned buffers. The second block adds the library's `GPUS` and `roofline` and prints (3) the kernels and bytes of three versions of SwiGLU's activation and (4) roofline times on an H100. The third adds `TARGETS`, `compile_for`, `count_instructions` and `compiled_facts`, and prints (5) facts about the add and SwiGLU compiled for `sm_90`, `sm_80` and `gfx942`. It prints no timings and takes about 10 seconds: under a second in the interpreter, and seven compiles of about a second each.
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

The kernels agree with PyTorch exactly where they should: the add bit for bit in fp32 and fp16, at a length of one, at a length that leaves one lane in the last program, and at the tutorial's length, with the grid given as a tuple or read from `meta`. SwiGLU agrees within the bounds derived for it, and closer to the exact result than eager PyTorch in fp16, because it rounds once. The poisoned buffers show the masked kernel touching nothing past the end, and the unmasked one passing the ordinary comparison while overwriting every canary. The byte counts come from the operations PyTorch actually dispatched, and the compiled facts show the vector loads appear only when the launcher can promise a multiple of 16.

The harness below measures what the checked run cannot: the bandwidth the two kernels and eager PyTorch reach on a GPU, against the H100's 3.35 TB/s. It needs the definitions of the compute block's first two blocks (the kernels, launchers, byte counts and `roofline`, but not their checks, which use CPU tensors), a GPU, and `TRITON_INTERPRET=0` set before running. It was not run here; Module 9 explains `triton.testing.do_bench` and what can go wrong in timing kernels.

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

## Elsewhere on this site {#elsewhere}

[Systems for AI, Module 4](../ai-systems/module_04_EN.html#execution) follows a kernel through a GPU's multiprocessors, warps and memories, explains [coalescing](../ai-systems/module_04_EN.html#coalescing) and computes [occupancy](../ai-systems/module_04_EN.html#occupancy); [its Module 5](../ai-systems/module_05_EN.html#fusion) counts what fusion saves and [tiles a matrix product](../ai-systems/module_05_EN.html#tiling), and [its Module 6](../ai-systems/module_06_EN.html#timers) times GPU code honestly. [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#kernels) switches on `torch.compile` and fused kernels in a training step. [Foundation Models, Module 17](../llm/module_17_EN.html#mlp-attention) introduces SwiGLU and Llama 3's widths. [Maths for AI and LLMs, Module 19](../ai-maths/module_19_EN.html#formats) covers the number formats behind the tolerances, and [its Module 20](../ai-maths/module_20_EN.html#roofline) the roofline. In this series, Module 2 writes reductions, where masked lanes need `other=`; Module 3 reads the compiler's stages and layouts in detail; Module 4 writes a matrix product, whose output can take an elementwise step for free; Module 9 measures kernels on a GPU; and Module 11 returns to the interpreter's bf16 bug.

## Exercises {#exercises}

:::: exercise Covering a million elements {#ex-1-1} ★
An fp32 vector of $n=1{,}000{,}000$ elements goes through `add` with BLOCK 1,024. (a) How many programs run, how many lanes are masked, and how many lanes of the last program are active? (b) Does the launcher's version load with 16-byte vectors or with single 32-bit loads? (c) How many bytes does the launch move, and what is its roofline time on an H100? (d) Answer (a) and (b) again for $n=1{,}000{,}001$.
::: solution
(a) $\lceil1{,}000{,}000/1{,}024\rceil=977$ programs and $977\times1{,}024=1{,}000{,}448$ lanes, so 448 are masked, all in the last program, which has $1{,}000{,}000-976\times1{,}024=576$ active lanes.

(b) $1{,}000{,}000=16\times62{,}500$, so the launcher marks $n$ and the compiled code loads with `ld.global.v4`, 4 per thread.

(c) $12\times1{,}000{,}000=12{,}000{,}000$ bytes, 3.58 µs at 3.35 TB/s.

(d) Still 977 programs, now with 447 masked lanes and 577 active in the last program. $1{,}000{,}001$ is odd, so it is not a multiple of 16: the launcher compiles the version with 16 single loads per thread. One element more changes which code runs.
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

:::: exercise A test that passes a missing mask {#ex-1-2} ★★
A colleague removes the mask from `add_kernel` to save its compares. Their test, `torch.equal(add(x, y), x + y)` on $n=98{,}432$ fp32 elements in the interpreter, passes. (a) How many elements past the end of each input does the launch read, and how many bytes does it write past the end of `out`? (b) Why does the test pass, and where would those bytes land on a GPU? (c) For which lengths would the unmasked kernel never touch memory past the end, and why is it a poor fix to allow only those? (d) What test fails, and what did the mask cost at this length?
::: solution
(a) The 97 programs cover 99,328 offsets, so the launch reads $99{,}328-98{,}432=896$ elements past the end of $x$ and of $y$, 3,584 bytes each, and writes 3,584 bytes past the end of `out`.

(b) The first $n$ sums depend only on the first $n$ inputs, so they are right; the interpreter checks no bounds, and the test never looks past the end of `out`. On a GPU, `out` holds $98{,}432\times4=393{,}728$ bytes, exactly 769 times 512, so the allocator adds no padding: all 3,584 bytes land in whatever follows in the allocator's 2 MiB block: free space, or another tensor.

(c) Lengths that are multiples of BLOCK, such as $96\times1{,}024=98{,}304$. But the kernel would then be correct only as long as every caller remembers the rule, and a caller that changes BLOCK, as autotuning does, breaks it silently. If the rule is wanted, the launcher must enforce it with an assertion.

(d) The compute block's test: inputs followed by NaN, an output followed by canaries, and a check that no canary changed; the unmasked kernel overwrites 896 of them. The mask was nearly free: at this length the launcher marks $n$, and the compiled code loads with the same vector instructions with or without the mask, adding 2 compares per thread of 8 elements.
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

:::: exercise Is a fused SwiGLU worth writing? {#ex-1-3} ★★★
Liger Kernel's authors measured their fused SwiGLU on an A100 80 GB at parity in speed with Hugging Face's implementation, with peak memory about 1.6 times lower at a sequence length of 16,384, because the backward pass recomputes the SiLU instead of saving it (Hsu and others, 2024). Their benchmark script times the whole MLP, matrix products included. Check this against the roofline for Llama 3 8B's MLP (width 4,096, hidden width 14,336) on 4,096 tokens in bf16 on an H100. (a) What are the FLOPs and the roofline time of the MLP's three matrix products, and are they compute-bound? (b) What is the roofline time of the activation as `F.silu(a) * b` and as the fused kernel, and what share of the MLP's roofline time does fusion save? (c) Suppose instead that one matrix product computes $a$ and $b$ together, with $W_1$ and $W_3$ stacked, and applies $\mathrm{silu}(a)\cdot b$ to its results before writing them. What does that save?
::: solution
(a) Each product costs $2\times4{,}096\times4{,}096\times14{,}336$ FLOPs, and the three together $1{,}443{,}109{,}011{,}456\approx1.44\times10^{12}$, 1.459 ms at 989 TFLOP/s. Their bytes, at least: $x$ and the stacked $W_1$ and $W_3$ read and $a$ and $b$ written, then the activation's output and $W_2$ read and the result written, 771,751,936 bytes, 0.230 ms at 3.35 TB/s. So they are compute-bound, by a factor of about 6.

(b) `F.silu(a) * b` moves $5n$ elements, 175.3 µs; the fused kernel $3n$, 105.2 µs. With `F.silu` the MLP takes at least 1,634.4 µs, and fusion saves 70.1 µs of it, 4.3%. A gain that size is easily lost in kernels that reach less than the roofline and in the noise of a benchmark, which is consistent with Liger's parity. Liger's gain was memory.

(c) The activation kernel disappears. The product writes $n$ elements instead of $2n$, nothing reads $a$ and $b$ back, and the few FLOPs per element it adds are nothing beside the products' 1.44 trillion. Since the product is compute-bound, writing fewer bytes leaves its roofline time unchanged, while the whole 175.3 µs of the activation goes: 10.7% of the MLP's roofline time, 2.5 times what the separate fused kernel saves. In training the backward pass needs $a$ and $b$ as well, so such a product still writes them (or the backward pass recomputes them); the activation's kernel and its 175.3 µs go all the same. The best place for an elementwise step is often inside the kernel that produces its inputs, which a matrix product of your own allows (Module 4).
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

## Check yourself {#quiz}

```quiz
? `add_kernel` runs on $n=4{,}097$ elements with BLOCK 1,024. Which lanes does the mask switch off?
- [ ] The last 1,023 lanes of every program
- [x] 1,023 lanes of the fifth and last program, whose offsets are 4,097 or more
- [ ] None: the grid rounds down to four programs
> $\lceil4{,}097/1{,}024\rceil=5$ programs; only the last runs past the end.

? A kernel passes every test in Triton's interpreter. Which bug can it still have?
- [ ] A wrong sum for fp32 inputs
- [x] A missing mask that reads and writes past the end of a tensor
- [ ] A grid with too few programs
> The interpreter checks no bounds. Test masks with poisoned memory past the end; a grid too small leaves outputs unwritten, which an ordinary comparison catches.

? Compiled for an H100, `add_kernel` loads with 16-byte `ld.global.v4` instructions when $n=98{,}432$ but with single 32-bit loads when $n=4{,}097$. Why?
- [ ] 4,097 elements do not fill a whole number of warps
- [x] The launcher marks lengths that are multiples of 16, which lets the compiler prove that a vector's four lanes share one mask value
- [ ] fp32 vector loads need an even number of programs
> Triton compiles one version of a kernel per pattern of arguments; without the mark, every element gets its own compare and its own load.
```
