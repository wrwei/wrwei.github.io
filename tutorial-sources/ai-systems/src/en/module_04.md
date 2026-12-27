---
title: How a GPU runs a kernel
part: 2
minutes: 90
needs: Module 1; the roofline (AI Module 10 or Maths for AI 20)
lead: Follow a kernel through a GPU's streaming multiprocessors, warps and memories.
goals:
  - Describe streaming multiprocessors, warps, blocks, registers, shared memory and tensor cores
  - Explain coalesced memory access and branch divergence, with their costs
  - Compute occupancy from a kernel's register use
---

## Threads, warps and blocks {#execution}

A GPU runs one function, a **kernel**, on a very large number of threads at once. The threads of a kernel launch are grouped into **blocks**, and the blocks into a **grid**. The hardware is a set of **streaming multiprocessors** (SMs), each with its own arithmetic units, registers and fast memory; the H100 SXM has 132 of them. Each block runs on one SM from start to finish, and an SM can hold several blocks at once.

Inside an SM, threads are handled in groups of 32 called **warps**. The 32 threads of a warp, its **lanes**, issue the same instruction together, each on its own data, a style called SIMT (single instruction, multiple threads). An SM keeps many warps resident and switches between them on every cycle at no cost. That is how a GPU hides the latency of memory: a load from main memory takes hundreds of cycles, and while one warp waits, others compute. A GPU therefore needs far more threads than it has arithmetic units, a design opposite to a CPU's, which hides latency with large caches and out-of-order execution instead.

Each thread has **registers**, the fastest storage, private to it. The threads of a block share **shared memory**, a fast on-chip scratchpad of up to 228 KB per SM on the H100 (NVIDIA's KB are 1,024 bytes, as are those of on-chip memory in Module 5), which the kernel manages itself. All threads see **global memory**, the 80 GB of high-bandwidth memory (HBM), which is large but far slower, with an L2 cache of 50 MB in front of it. **Tensor cores** are units in each SM that multiply small matrices in one instruction, in formats such as bf16 and fp8; the 989 TFLOP/s of dense bf16 arithmetic on the datasheet that [AI Module 10](../ai/module_10_EN.html#s4) reads is their rate; the ordinary arithmetic units manage 67 TFLOP/s in fp32. The figures here come from NVIDIA's H100 architecture whitepaper and the CUDA programming guide (compute capability 9.0).

::: example Filling the machine
Each H100 SM holds at most 2,048 resident threads, so the whole GPU holds $132\times2048=270{,}336$. A kernel launched with fewer than 132 blocks leaves whole SMs idle, and one with fewer threads than that leaves the SMs fewer warps to switch between; one that adds a bias to a vector of a million elements, one thread per element in blocks of 256, launches 3,907 blocks, about 30 per SM, which run in waves of up to 8 at a time and keep every SM busy.
```check
same(132*2048, 270336)
same(ceiling(Rational(10**6, 256)), 3907)
rounds(Rational(3907, 132), "30")
same(2048//256, 8)
```
:::

## Memory access {#coalescing}

Global memory is read in **sectors** of 32 bytes. When the 32 threads of a warp load at once, the hardware gathers their addresses and fetches every sector that any of them touches. If neighbouring threads read neighbouring 4-byte words, the warp's 128 bytes lie in 4 sectors, and every fetched byte is used: the access is **coalesced**. If each thread reads every 32nd word instead, the 32 addresses lie 128 bytes apart, every one in a different sector: 32 sectors, 1,024 bytes fetched for 128 used, an efficiency of 12.5%. A kernel limited by memory bandwidth then runs up to eight times slower, for the same arithmetic.

The same warp structure makes branches costly. If an `if` sends half the threads of a warp one way and half the other, the warp runs the two paths in turn, never at once (since the Volta generation it may interleave them), with the threads of the other path idle: **branch divergence**. A branch that splits a warp in half runs at half efficiency, while a branch on which all 32 threads agree costs nothing extra. Conditions that depend only on the block, or on whole warps, avoid divergence.

::: widget name=warp
Move the stride from 1 to 2, 4 and 8 and watch the sectors fetched. Shift the start by one word: why does a neat stride-1 access now need five sectors? Then turn on the branch and compare the share of lanes doing work.
:::

## Occupancy {#occupancy}

**Occupancy** is the number of warps resident on an SM as a fraction of the most it can hold. More resident warps give the scheduler more work to switch to while others wait for memory. What limits it is whichever resource runs out first. On the H100 an SM has 65,536 registers, holds at most 2,048 threads and at most 32 blocks, and has 228 KB of shared memory.

Registers are often the limit. A kernel whose threads each need 64 registers can keep only $65{,}536/64=1{,}024$ threads resident, half the maximum: 50% occupancy. With 32 registers per thread, all 2,048 fit. Shared memory limits blocks in the same way: a block that uses 64 KB of it leaves room for only three blocks per SM.

High occupancy is not a goal in itself. It matters for kernels that hide memory latency by switching warps. A well-written matrix product deliberately runs at low occupancy, keeping large tiles of its operands in registers and shared memory, because reuse from fast memory beats having more warps waiting for slow memory. Module 5 counts that reuse.

::: example Registers and occupancy
At 64 registers per thread, $65{,}536/64=1{,}024$ threads fit, half of 2,048. At 40 registers, blocks of 256 threads need 10,240 registers each, so 6 blocks fit: 1,536 threads, 75% occupancy.
```check
same(65536//64, 1024)
same(Rational(1024, 2048), Rational(1, 2))
same(65536//(40*256), 6)
same(Rational(6*256, 2048), Rational(3, 4))
```
:::

::: compute Sectors and occupancy
Count the 32-byte sectors a warp fetches for several access patterns of 4-byte words, and the threads an H100 SM can hold for several register counts, with blocks of 256 threads.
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

From stride 8 on, every lane falls in its own sector and the efficiency stops falling: random access is as bad as stride 32. A shift of one word spoils a perfect access only a little, adding one sector. The register table is the occupancy calculation that NVIDIA's tools perform, without two finer rules: registers are allocated per warp in units of 256, so 33 registers count as 40, and each block reserves 1 KB of shared memory, so blocks of 57 KB fit three to an SM, not four. Neither changes a figure here.

## Elsewhere on this site {#elsewhere}

[AI Module 10](../ai/module_10_EN.html#s4) reads a GPU's datasheet and [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#roofline) explains the roofline that decides whether a kernel is limited by compute or by memory. [Computer Science Fundamentals, Module 9](../cs/module_09_EN.html#s4) explains caches and locality on a CPU, the same idea that coalescing applies to a warp. [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#kernels) runs a training step's matrix products in bf16 under autocast, the format the tensor cores multiply at full rate, and lists which operations stay in float32; [its first section](../pretrain/module_03_EN.html#measure) profiles the step to see where its time goes. [GPU Kernels with Triton, Module 1](../triton/module_01_EN.html#grid) writes a first kernel as a grid of programs, each a thread block that handles one block of the tensor under a mask, and [reads what an H100 would run](../triton/module_01_EN.html#roofline): one 16-byte load for each four neighbouring floats, 512 contiguous bytes per warp. [Its Module 3](../triton/module_03_EN.html#occupancy) reads the registers, spills and shared memory of compiled kernels and turns them into occupancy on an A100 and an H100 by the rules of NVIDIA's `cuda_occupancy.h`.

## Exercises {#exercises}

:::: exercise Stride two {#ex-4-1} ★
Thirty-two threads read 4-byte words with a stride of 2 words. How many sectors are fetched, and what fraction of the fetched bytes is used?
::: solution
The warp spans $32\times8=256$ bytes, 8 sectors, of which it uses 128 bytes: 50%.
```check
same(len({(8*t)//32 for t in range(32)}), 8)
same(Rational(128, 8*32), Rational(1, 2))
```
:::
::::

:::: exercise Limited by shared memory {#ex-4-2} ★★
A kernel uses 32 registers per thread, blocks of 256 threads, and 64 KB of shared memory per block. What occupancy does it reach on an H100 SM with 228 KB of shared memory?
::: solution
Registers would allow all 2,048 threads, but shared memory allows only $\lfloor228/64\rfloor=3$ blocks: 768 threads, an occupancy of $768/2048=37.5\%$. Shared memory, not registers, is the limit.
```check
same(65536//(32*256)*256, 2048)
same(228//64, 3)
same(Rational(3*256, 2048), Rational(3, 8))
```
:::
::::

:::: exercise Structures of arrays {#ex-4-3} ★★★
Particles are stored as an array of structures, each holding four 4-byte numbers $x$, $y$, $z$ and $w$. A kernel reads only $x$, one particle per thread. Count the sectors a warp fetches, then count them again if the particles are stored as a structure of arrays, with all the $x$ values together. How many sectors does the change save per warp?
::: solution
In the array of structures, consecutive $x$ values are 16 bytes apart, a stride of 4 words: the warp spans 512 bytes, 16 sectors, of which it uses 128 bytes, 25%. In the structure of arrays, the $x$ values are neighbours: 4 sectors, 100% used. The change saves 12 of 16 sectors on every warp's read, which is why GPU code favours structures of arrays.
```check
aos = len({(16*t)//32 for t in range(32)})
soa = len({(4*t)//32 for t in range(32)})
same([aos, soa], [16, 4])
same(aos - soa, 12)
```
:::
::::

## Check yourself {#quiz}

```quiz
? How does a GPU hide the latency of a load from global memory?
- [ ] With a very large cache for each thread
- [x] By switching to other resident warps while the loading warp waits
- [ ] By predicting the address in advance
> An SM keeps many warps resident and issues from whichever is ready.

? A warp's threads read 4-byte words 128 bytes apart. What share of the fetched bytes is used?
- [ ] 100%
- [ ] 50%
- [x] 12.5%
> Each thread's word lies in its own 32-byte sector: 128 bytes used of 1,024 fetched.

? A kernel uses 64 registers per thread on an SM with 65,536 registers and room for 2,048 threads. What is its occupancy?
- [ ] 25%
- [x] 50%
- [ ] 100%
> $65{,}536/64=1{,}024$ threads, half of 2,048.
```
