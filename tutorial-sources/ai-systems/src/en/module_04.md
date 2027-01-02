---
title: How a GPU runs a kernel
part: 2
minutes: 90
needs: Module 1 and the roofline ([AI Module 10](../ai/module_10_EN.html) or [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html))
lead: Follow a kernel through a GPU's streaming multiprocessors, warps and memories.
goals:
  - Describe streaming multiprocessors, warps, blocks, registers, shared memory and tensor cores
  - Explain coalesced memory access and branch divergence, with their costs
  - Estimate theoretical occupancy for a specified block size and resource budget
---

## Threads, warps and blocks {#execution}

On an NVIDIA GPU, a launch of one function, a **kernel**, creates a **grid** of **thread blocks**. The threads can work on different parts of the input. The GPU has many **streaming multiprocessors** (SMs), each with its own arithmetic units, registers and fast memory. Each block runs on one SM, which can hold several blocks at once. Blocks that do not fit wait for resources. We use the [H100 SXM](https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/) with 132 SMs throughout this lesson.

Within each block, threads form groups of 32 called **warps**. Each thread occupies a **lane**. If the block size is not a multiple of 32, the final warp has inactive lanes. A warp scheduler issues an instruction to the active lanes of a warp, each working on its own data. This is [SIMT](https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html) (single instruction, multiple threads). Many warps keep their register state resident on the SM. If a warp needs the result of a pending load, a scheduler can issue from another ready warp without saving and restoring registers. This hides latency only while there is other work ready to run.

Each thread has private **registers**. The threads of a block can cooperate through **shared memory**, an on-chip scratchpad managed by the kernel. The [Hopper tuning guide](https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html) gives a maximum of 228 KB per SM. Here and in Module 5, KB for this storage means 1,024 bytes. **Global memory** is accessible across blocks. The H100 SXM has 80 GB of high-bandwidth memory (HBM) with a peak bandwidth of 3.35 TB/s and a 50 MB L2 cache. A global load that hits in cache need not read HBM.

**Tensor cores** accelerate small matrix multiply-accumulate operations in formats including bf16 and fp8. [NVIDIA's specifications](https://www.nvidia.com/en-us/data-center/h100/) list 67 TFLOP/s for fp32 and 1,979 TFLOP/s for bf16 tensor operations with structured sparsity. Dense bf16 has about half that peak. We use 989 TFLOP/s as in [AI Module 10](../ai/module_10_EN.html#s4), counting one multiply-add as two operations.

::: example Filling the machine
An H100 SM holds at most 2,048 resident threads, giving $132\times2048=270{,}336$ across the GPU. A grid with fewer than 132 blocks cannot use every SM. Adding a bias to a million elements with one thread per element in blocks of 256 needs 3,907 blocks. The last block has only 64 valid elements, so guard the load and store with an index check. At most 8 such blocks fit per SM by thread count. At that limit the whole GPU can hold 1,056 blocks, giving three full loads of blocks and 739 left over. This is a capacity calculation. SMs can pick up new blocks as earlier blocks finish.
```check
same(132*2048, 270336)
same(ceiling(Rational(10**6, 256)), 3907)
same(10**6 - 3906*256, 64)
same(2048//256, 8)
same(132*8,1056)
same(divmod(3907,1056),(3,739))
```
:::

## Memory access {#coalescing}

For one warp load from global memory on the H100, count the distinct **32-byte sectors** touched by the active lanes. For now all 32 lanes read distinct, naturally aligned 4-byte words. If the first address is a multiple of 32 bytes and neighbours read consecutive words, the 128 bytes fit in four sectors. This efficient grouping is [coalesced access](https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html#coalesced-access-to-global-memory). Shift the start by one word and the same 128 bytes touch five sectors.

With a stride of 32 words the addresses lie 128 bytes apart. Each lane touches a different sector. The request covers 1,024 sector bytes for 128 useful bytes, an efficiency of 12.5%. This is eight times the sector traffic of the aligned contiguous load. HBM traffic and running time can scale differently because of caches and other bottlenecks.

**Branch divergence** occurs when lanes of one warp follow different paths. Suppose 16 lanes take each side of an `if`. For an instruction exclusive to one side, only 16 of 32 lane slots do useful work. The other side needs its own instructions. The [CUDA programming guide](https://docs.nvidia.com/cuda/archive/12.9.1/cuda-c-programming-guide/index.html#simt-architecture) explains how execution of the paths can interleave since Volta. The 50% figure describes the divergent instructions in this example. It does not predict a doubling of kernel time. A condition uniform within each warp avoids this divergence.

::: widget name=warp
Move the stride from 1 to 2, 4 and 8. Return to stride 1 and shift the start by one word. Which lane adds a sector? Under “After the load”, choose “Two equal paths”. The top of the diagram still counts one full-warp load. Below, the two rows show the active lanes of separate instructions after that load.
:::

## Occupancy {#occupancy}

**Occupancy** is the number of resident warps per SM divided by its warp capacity. On an H100 SM the limits include 64 warps, 2,048 threads, 32 blocks, 65,536 registers of 32 bits each and up to 228 KB of shared memory. For the independent blocks in this lesson, theoretical occupancy uses the number of whole blocks that fit under all these limits. Achieved occupancy is measured during execution. It can be lower, for example when few blocks remain.

Use blocks of 256 threads, or eight warps. [Register allocation](https://forums.developer.nvidia.com/t/optimisation-of-occupancy-summary-table/265684) rounds each warp's requirement up to a multiple of 256 registers. Thus 33 registers per thread cost as much as 40. With 32 registers per thread, all 2,048 threads can fit if nothing else binds.

For shared memory assume the largest configuration. CUDA reserves 1 KB per block. A request for 64 KB therefore occupies 65 KB, and a single block can request at most 227 KB. Requests above 48 KB per block require dynamic shared memory and explicit opt-in. Use the [CUDA occupancy API](https://docs.nvidia.com/cuda/cuda-runtime-api/group__CUDART__OCCUPANCY.html) for a compiled kernel and its actual launch configuration.

More resident warps can help hide memory latency. A matrix product may benefit more from keeping large tiles in registers and shared memory, even if fewer warps fit. Module 5 counts that reuse.

::: example Registers and occupancy
Assume registers are the only extra constraint on 256-thread blocks. With 64 registers per thread, $65{,}536/64=1{,}024$ threads fit in four blocks, half of 2,048. With 40 registers per thread, each block needs 10,240 registers. Six blocks fit, giving 1,536 threads and 75% occupancy.
```check
same(65536//64, 1024)
same(Rational(1024, 2048), Rational(1, 2))
same(65536//(40*256), 6)
same(Rational(6*256, 2048), Rational(3, 4))
same(256*ceiling(Rational(33*32,256)),40*32)
same(228//(57+1),3)
```
:::

::: compute Sectors and occupancy
Count the sectors touched by one instruction and the useful bytes within them. Then estimate the capacity of one H100 SM for 256-thread blocks. The register model gives each of the four SM subpartitions 16,384 registers and two warps per block. Shared-memory requests are in whole KB.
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

From stride 8 on, every lane touches its own sector. This random sample also touches 32 sectors, though a different sample may share some. A shift of one word adds a fifth sector because lane 31 now starts at byte 128. In the occupancy model a block requesting 57 KB occupies 58 KB, so only three fit. Ignoring the reservation would predict four.

## Elsewhere on this site {#elsewhere}

[AI Module 10](../ai/module_10_EN.html#s4) reads a GPU's datasheet and [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#roofline) explains the roofline used to estimate the compute and memory limits of a kernel. [Computer Science Fundamentals, Module 9](../cs/module_09_EN.html#s4) explains caches and locality on a CPU, the same idea that coalescing applies to a warp. [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#kernels) runs a training step's matrix products in bf16 under autocast, a format accelerated by tensor cores, and lists which operations stay in float32. [Its first section](../pretrain/module_03_EN.html#measure) profiles the step to see where its time goes. [GPU Kernels with Triton, Module 1](../triton/module_01_EN.html#grid) writes a first kernel as a grid of programs, each a thread block that handles one block of the tensor under a mask. It also [examines instructions for an H100](../triton/module_01_EN.html#roofline). Each lane loads four neighbouring floats with a 16-byte instruction, giving 512 contiguous bytes per warp. [Its Module 3](../triton/module_03_EN.html#occupancy) reads the registers, spills and shared memory of compiled kernels and turns them into occupancy on an A100 and an H100 by the rules of NVIDIA's `cuda_occupancy.h`.

## Exercises {#exercises}

:::: exercise Stride two {#ex-4-1} ★
All 32 lanes read one 4-byte word each, at a stride of 2 words from a 32-byte-aligned base. How many sectors are requested, and what fraction of their bytes is used?
::: solution
The word starts are at offsets 0 through $31\times8=248$ in steps of eight. The last byte is at offset 251. These addresses touch sectors 0 through 7, using 128 bytes of $8\times32=256$ bytes, or 50%.
```check
same(31*8+3,251)
same(len({(8*t)//32 for t in range(32)}), 8)
same(Rational(128, 8*32), Rational(1, 2))
```
:::
::::

:::: exercise Limited by shared memory {#ex-4-2} ★★
A kernel uses 32 registers per thread in 256-thread blocks and requests 64 KB of shared memory per block with opt-in. Estimate theoretical occupancy on an H100 SM configured for 228 KB.
::: solution
Registers allow all 2,048 threads. With the 1 KB reservation per block, shared memory limits residency to $\lfloor228/65\rfloor=3$ blocks. That gives 768 threads or 24 warps, for $24/64=37.5\%$ occupancy.
```check
same(65536//(32*256)*256, 2048)
same(228//(64+1), 3)
same(Rational(3*256, 2048), Rational(3, 8))
```
:::
::::

:::: exercise Structures of arrays {#ex-4-3} ★★★
Particles are stored as an array of structures, each holding four 4-byte numbers $x$, $y$, $z$ and $w$. A kernel reads only $x$, one particle per lane in a full warp, in consecutive order. Count the sectors a warp requests, then count them again if the particles are stored as a structure of arrays, with all the $x$ values together. How many sectors does the change save per warp? Assume a 32-byte-aligned first $x$ in each layout and exactly 16 bytes per structure.
::: solution
In the array of structures the $x$ values start at offsets 0, 16, …, 496. The warp touches 16 sectors and uses 128 of their 512 bytes, or 25%. With all $x$ values together it uses all 128 bytes of four sectors. The change saves 12 sectors per warp for this field. Accessing all four fields together would give a different comparison.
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

? All 32 lanes read aligned 4-byte words 128 bytes apart. What share of the requested sector bytes is used?
- [ ] 100%
- [ ] 50%
- [x] 12.5%
> Each lane's word lies in a separate 32-byte sector. The warp uses 128 of the 1,024 sector bytes.

? With 256-thread blocks, 64 registers per thread and no further constraints, what is the theoretical occupancy on an H100 SM?
- [ ] 25%
- [x] 50%
- [ ] 100%
> $65{,}536/64=1{,}024$ threads, half of 2,048.
```
