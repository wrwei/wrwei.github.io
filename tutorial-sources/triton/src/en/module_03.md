---
title: What the compiler makes of it
part: 1
minutes: 90
needs: this series' Modules 1 and 2; [Systems for AI, Module 4](../ai-systems/module_04_EN.html)
lead: Follow a kernel from Python through Triton's intermediate languages to PTX and machine code, read what each stage decided, and turn the registers and shared memory it reports into occupancy on an A100 and an H100.
goals:
  - Follow a kernel through Triton IR, Triton GPU IR, LLVM IR, PTX and the cubin, and read a layout to say which thread holds which element and why a load became one 16-byte instruction or four 4-byte ones
  - Estimate programs per SM using NVIDIA’s `cuda_occupancy.h` and explain how `num_warps` affects spilling. A one-block softmax over 50,304 entries uses a 312-byte stack per thread at 16 warps on an A100. The padded row alone would fill an SM’s 65,536 registers
  - Compile one kernel for the A100, H100, B200 and MI300 and say what changes, from the assembler to the reduction instructions and the width of a warp, and what stays the same
---

Modules 1 and 2 ran kernels in Triton's interpreter, which lets us test selected inputs. The interpreter operates on NumPy arrays and does not model register allocation or warp scheduling, even if we set `num_warps`. This lesson examines the compiler’s choices and how they can affect performance. On its way to an NVIDIA GPU a Triton kernel passes through five stages: Triton IR, Triton GPU IR, LLVM IR, PTX and the cubin, the GPU's machine code. Each can be printed, and each answers a question: which thread holds which element, whether a load moves 4 bytes or 16, what a mask costs, how many registers and how much shared memory a program needs, and so how many programs an SM can hold at once. None of this needs a GPU. The series' `compile_for` builds a kernel for an A100, an H100, a B200 or an MI300 in a separate Python process, with explicit assumptions about pointer alignment and arguments, and returns every stage. The checked run compiles the add, softmax and matmul kernels of Modules 1, 2 and 4 eleven times, reads instruction counts, registers, spills and shared memory, and turns them into estimates of theoretical occupancy.

## From Python to PTX {#stages}

Calling `add_kernel[grid](x, y, out, n, BLOCK=1024)` on a GPU first sorts the arguments, as Module 1 explained: Triton's launcher ([`python/src/specialize.cc`](https://github.com/triton-lang/triton/blob/v3.9.0/python/src/specialize.cc) at v3.9.0) marks pointers aligned to 16 bytes and integers that are multiples of 16 as divisible by 16, and turns integers equal to 1 into constants. The marks are part of the cache key, so the kernel called with `n = 4096` and with `n = 1000` is compiled twice, into different code, and the next section shows why. The compiler then runs five stages, each built from the one before ([`add_stages`](https://github.com/triton-lang/triton/blob/v3.9.0/third_party/nvidia/backend/compiler.py) in the NVIDIA back end): `ttir`, `ttgir`, `llir`, `ptx` and `cubin`; for AMD's MI300 the last two are `amdgcn` and `hsaco`. The compiled kernel keeps every stage in its `asm` dictionary, which `compile_for` returns. Part 2 of the compute block prints excerpts of each stage for Module 1's add kernel, compiled in fp32 for the H100 with BLOCK = 1,024 and 4 warps; the excerpts below are its output, with MLIR's location notes removed.

**Triton IR** (TTIR) is the kernel's Python body as operations on whole blocks, written in MLIR, the compiler framework Triton is built on:

```text
%2 = tt.make_range {end = 1024 : i32, start = 0 : i32} : tensor<1024xi32>
%6 = arith.cmpi slt, %4, %5 : tensor<1024xi32>
%9 = tt.load %8, %6 : tensor<1024x!tt.ptr<f32>>
```

`tl.arange(0, BLOCK)` became `tt.make_range`, the mask `offs < n` a signed less-than comparison of 1,024 integers, and the load takes the mask as its second operand. Nothing yet says how the block is shared among threads. The passes at this stage are clean-ups: inlining, canonicalisation and other rewrites, removal of common subexpressions and loop unrolling (`make_ttir`). One depends on the target: before Hopper, it rewrites tensor descriptors (Module 4) as plain pointers.

**Triton GPU IR** (TTGIR) fixes the number of warps and gives every tensor a **layout**: the map from its elements to the threads that hold them, and to the registers within each thread. Loads and stores get a **blocked layout** from Triton's coalescing pass:

```text
#blocked = #ttg.blocked<{sizePerThread = [4], threadsPerWarp = [32], warpsPerCTA = [4], order = [0]}>
%9 = tt.load %8, %6 : tensor<1024x!tt.ptr<f32>, #blocked>
```

Read it from the inside out. Each thread holds 4 consecutive elements; the 32 threads of a warp hold 32 consecutive groups of 4; the 4 warps of a program follow one another (Triton calls a program's block of threads a CTA); `order = [0]` makes axis 0, the only one here, the fastest. One pass of the pattern covers 512 elements, and a larger tensor repeats it, so it takes two passes to cover 1,024 elements and each thread holds 8 elements, 4 in each half. The coalescing pass (`CoalesceUtils.cpp`) chose 4: as many consecutive elements as one 128-bit access holds, as far as the pointer's known alignment and contiguity allow, and no more than the block has per thread, BLOCK/(32 · `num_warps`). Neighbouring threads then touch neighbouring 16-byte pieces of memory, the coalesced pattern of [Systems for AI, Module 4](../ai-systems/module_04_EN.html#coalescing).

A matrix product needs two more kinds of layout. Module 4's matmul, compiled for the A100 with 64 × 64 tiles of C, BK = 32, 4 warps and 3 stages, has these (part 8):

```text
#mma = #ttg.nvidia_mma<{versionMajor = 2, versionMinor = 0, warpsPerCTA = [2, 2], instrShape = [16, 8]}>
#shared = #ttg.swizzled_shared<{vec = 8, perPhase = 2, maxPhase = 4, order = [1, 0]}>
%53 = ttg.local_alloc : () -> !ttg.memdesc<2x64x32xf16, #shared, #smem, mutable>
```

An **MMA layout** is the layout of the tensor cores' results. Version 2 is the Turing and Ampere generation, version 3 Hopper's (Triton's attribute definitions, `TritonGPUAttrDefs.td`); here the 64 × 64 fp32 accumulator is split over 2 × 2 warps, 32 × 32 each, in pieces of 16 × 8, the shape of the `mma.sync.aligned.m16n8k16` instruction in the PTX. A **shared layout** places a tile in shared memory instead of registers: `ttg.local_alloc` reserves two 64 × 32 fp16 tiles of A, and a second line two 32 × 64 tiles of B; and `swizzled_shared` makes groups of 8 elements in a row trade places by an exclusive-or with a phase that changes every 2 rows and takes 4 values, which Triton's definitions give as the way to avoid shared-memory bank conflicts. Data moves from global to shared memory with `cp.async`, from shared memory into registers with `ldmatrix`, in the layout the tensor cores expect, and through `mma.sync`. Module 4 builds this kernel. Here it shows that every value a kernel touches has a layout, in registers or in shared memory, and the layout fixes which thread holds which element.

**LLVM IR** turns the layouts into the code of one thread. Triton writes each global load as a line of inline PTX, `@$5 ld.global.v4.b32 { $0, $1, $2, $3 }, [ $4 + 0 ];`: four 32-bit results, an address and a predicate, operand 5, computed from the mask. Shared memory is allocated at this stage, and its total per program becomes `metadata.shared`, which every launch requests. LLVM's NVPTX back end then prints **PTX**, NVIDIA's virtual instruction set, and NVIDIA's assembler `ptxas` turns the PTX into the **cubin**, the machine code (**SASS**), choosing the registers as it goes. The Triton 3.9.0 wheel ships two assemblers, CUDA 12.9's `ptxas` for the A100 and CUDA 13.4's `ptxas-blackwell` for the H100 and B200 (`get_ptxas` in the NVIDIA back end), and `cuobjdump` and `nvdisasm` to read cubins. The PTX names its target, `.target sm_90a` for the H100 (Triton adds the `a` from capability 90 on), and the size of every program, `.reqntid 128`: 4 warps of 32 threads.

::: example Who holds element 700?
In the add kernel's layout, with BLOCK = 1,024 and 4 warps, which thread of program 0 holds element 700, and as which of its values? One pass of the layout covers $4\times32\times4=512$ elements, so element 700 lies in the second pass, at position $700-512=188$. Groups of 4 go to consecutive threads: $188/4=47$, thread 47, lane 15 of warp 1. It is the first element of its group, so it is the thread's value number 4, counting from 0, after the 4 it holds from the first pass. The PTX computes the same: `mov.u32 %r28, %tid.x` reads the thread's index, `shl.b32` by 2 multiplies it by 4 and `and.b32` with 508 keeps it below 512; one `or.b32` adds the program's start, `%ctaid.x` shifted left by 10 (times 1,024), and another adds 512 for the second group (an `or` adds here because the bits do not overlap). For thread 47 of program 0 that gives 188 and 700. Every thread holds $1{,}024/128=8$ values.
```check
same(4*32*4, 512)
same(700 - 512, 188)
same(188 // 4, 47)
same(divmod(47, 32), (1, 15))
same(1*4 + 188 % 4, 4)
same((47 << 2) & 508, 188)
same(508, 4*127)
same(2**10, 1024)
same(188 | 512, 700)
same(1024 // (32*4), 8)
```
:::

## Reading the PTX {#ptx}

Module 1 counted the add kernel's loads: 4 vector loads per thread with `n` marked as a multiple of 16, 16 single ones without. The stages show where the difference arises. Here is the core of the PTX, as part 2 prints it; `%r27` holds `n`, and `%r31` and `%r32` are the first indices of the thread's two groups of 4:

```text
setp.lt.s32 %p1, %r31, %r27;
setp.lt.s32 %p2, %r32, %r27;
@%p1 ld.global.v4.b32 { %r1, %r2, %r3, %r4 }, [ %rd1 + 0 ];
@%p2 ld.global.v4.b32 { %r5, %r6, %r7, %r8 }, [ %rd2 + 0 ];
```

`setp.lt.s32` compares a group's first index with `n` and sets a predicate, and `@%p1` makes the load happen only where it is true. This is **predication**: the mask becomes a condition on single instructions, not a branch. `ld.global.v4.b32` is a **vector load**, four 32-bit words, 16 bytes, in one instruction, one for each group of 4 the layout gave the thread. In the SASS each is one `LDG.E.128`, a 128-bit load, under a predicate that ptxas computed itself (`@!P0` runs where P0 is false). A thread can use one predicate for four elements only if all four agree on the mask. Triton's axis analysis tracks how many neighbouring elements of a tensor are equal, their **constancy**, and the lowering of a load caps its vector width at the mask's constancy (`LoadStoreOpToLLVM.cpp`). With `n` a multiple of 16, `offs < n` is constant over each run of 16 neighbours that starts at a multiple of 16; with nothing known about `n`, the analysis can promise a run of 1. So without the mark (part 3) the layout is unchanged, still `sizePerThread = [4]`, but every vector splits into single 32-bit accesses, 16 loads and 8 stores per thread under 8 predicates instead of 2. The layout says which elements a thread holds; the mask's constancy, how many it may move in one instruction.

`num_warps` sets the size of a program in these NVIDIA examples, 32 · `num_warps` threads (`.reqntid`), and so each thread's share of a block, BLOCK/(32 · `num_warps`) elements. Module 2's softmax over a row of 4,096 fp32 values with 8 warps gives each thread 16: 4 vector loads and 16 exponentials. Module 2 read what a reduction becomes: each thread combines its own values in registers, a warp combines its 32 partial results in 5 butterfly shuffles (`shfl.sync.bfly`), and with more than one warp, each warp writes its result to shared memory, the warps wait at a barrier, and $\log_2 w$ more shuffles combine the $w$ results. So for this fp32 softmax on the A100, `num_warps` also sets a reduction's shuffles, $5+\log_2 w$, and its shared memory, 4 bytes per warp. Part 5 counts all of these for the softmax at three sizes; the example checks the counts against the rules.

::: example Loads, exponentials and shuffles per thread
Each thread holds BLOCK/(32 · `num_warps`) values, a 16-byte load carries 4 fp32 values, and a reduction over $w>1$ warps takes $5+\log_2 w$ shuffles. For the softmax on the A100, BLOCK = 4,096 with 8 warps gives $4{,}096/256=16$ values per thread, 4 loads, 16 exponentials and $2(5+3)=16$ shuffles. BLOCK = 65,536 with 16 warps gives 128 values, 32 loads and $2(5+4)=18$ shuffles; with 32 warps, 64 values, 16 loads and 20 shuffles. Shared memory is 4 bytes per warp: 32, 64 and 128 bytes. These are the rows of part 5's table. For the add kernel without the hint the vector width falls to 1, so each input's 8 values per thread take 8 loads, 16 for x and y against 4 with the hint, and the 8 stores take 8 instructions.
```check
same(4096 // (32*8), 16)
same(32*8, 256)
same(16 // 4, 4)
same(2*(5 + log(8, 2)), 16)
same(65536 // (32*16), 128)
same(128 // 4, 32)
same(2*(5 + log(16, 2)), 18)
same(65536 // (32*32), 64)
same(64 // 4, 16)
same(2*(5 + log(32, 2)), 20)
same([4*8, 4*16, 4*32], [32, 64, 128])
same(1024 // (32*4), 8)
same(2*8, 16)
same(Rational(16, 4), 4)
```
:::

The cubin is binary; `cuobjdump -sass` (or `nvdisasm`) prints its SASS, as `sass` in the compute block does. Part 4 reports whether two builds of the add kernel gave identical PTX and cubins. Even when they match, the useful checks across builds are instruction counts and resources. With line information on, which is Triton's default, the PTX names the kernel's source file by its absolute path in a `.file` line and points into it with `.loc` lines, so the same kernel compiled from another folder, or from `compile_for`'s fresh temporary folder, gives different text; `compile_for` sets `TRITON_DISABLE_LINE_INFO=1`, and its PTX has no such lines. Another compiler version may change register names or instruction order in PTX, and a new assembler may make different choices for SASS. Even counts can change, so record the toolchain.

What changes from one GPU to another? Part 7 compiles the softmax at BLOCK = 4,096 with 8 warps for all four. For the H100 instead of the A100 the registers (32), shared memory (32 bytes) and the instructions part 7 counts stay the same; the assembler changes, CUDA 13.4's `ptxas-blackwell` instead of 12.9's `ptxas`, and with it the PTX version, 9.4 instead of 8.8. The assembler's choices differ: at BLOCK = 65,536 with 16 warps, the H100 cubin reports a stack of 368 bytes per thread and the A100 cubin 312. The B200 (`sm_100`) changes the code itself. As Module 2 found, Triton 3.9.0 reduces fp32 maxima within a warp with `redux.sync`, one instruction, on compute capability 10 only (`matchReduxKind` in the NVIDIA back end), so the max needs no shuffles: 8 `shfl.sync` remain, all for the sum, beside 2 `redux.sync`. And 23 instructions work on pairs of fp32 values held in 64-bit registers (`mul.f32x2`, `sub.f32x2`, `add.f32x2`). Registers and shared memory stay the same, 32 registers and 32 bytes. The MI300 (`gfx942`) changes the shape. Its warps, which AMD calls wavefronts, have 64 threads, as Module 1 found for the add (Triton's AMD back end sets 64 below gfx10), so the layout reads `threadsPerWarp = [64]`, 8 warps are 512 threads and each thread holds 8 values: 2 `buffer_load_dwordx4` of 16 bytes and 8 `v_exp_f32`. The AMD compiler reports 22 vector registers (VGPRs) and 32 bytes of shared memory, which AMD calls LDS, and its stages end in `amdgcn` assembly and an `hsaco` binary. Matrix products change most of all: Modules 4 and 11 follow `mma.sync` on the A100 to `wgmma` on the H100 and the B200's own tensor-core instructions.

## Registers, shared memory and occupancy {#occupancy}

For these kernels, first read registers per thread, shared memory per program and warps per program. [`cuobjdump -res-usage`](https://docs.nvidia.com/cuda/cuda-binary-utilities/index.html) prints `REG` and `STACK`. The latter is the size in bytes of each thread’s stack frame in local memory. When values do not fit in registers, ptxas may **spill** them to local memory. A stack frame can have other uses, so the helper’s `spill_bytes` is a clue. To check for spills here, look for local stores and loads in the SASS as well. Shared memory is `metadata.shared`. Warps are `num_warps`. `compiled_facts` reads these numbers.

Consider Module 2’s one-block softmax over the 124M model’s 50,304 logits. Padding to BLOCK = 65,536 makes the register pressure clear. This implementation keeps the loaded values across the maximum reduction, then the exponentials across the sum. At 16 warps, `.reqntid 512` means 512 threads, each responsible for 128 fp32 values. Each gets exactly 128 registers, the most that permits the block to fit. Where can addresses and temporaries go? In the A100 build the stack frame is 312 bytes per thread. The SASS contains 80 `STL` and 113 `LDL` instructions accessing local memory relative to R1, for example `STL.64 [R1], R8`. These static instruction counts do not measure bytes transferred. At 32 warps each thread has 64 values and 64 registers, with a 136-byte frame. At 8 warps, 256 values exceed the 255-register limit per thread even before accounting for addresses (`cuda_occupancy.h` rounds the allocation up to 256). Changing `num_warps` alone cannot make room for the entire padded row plus other state in registers. Each thread’s share of both the row and the SM’s register file is $65{,}536/(32w)$. A different strategy, such as Module 2’s loop over smaller blocks, can reduce this pressure. Spills can cost time. Part 1 only tests the arithmetic in the interpreter, which simulates neither registers nor spill costs.

**Occupancy** is the number of warps resident on an SM as a share of the most it can hold. [Systems for AI, Module 4](../ai-systems/module_04_EN.html#occupancy) computed it from registers alone and named two finer rules; here we estimate the theoretical limit for ordinary single-block programs, assuming maximum shared-memory carveout and enough independent work. NVIDIA's own rules ship with Triton as the header `cuda_occupancy.h`, in the wheel's `backends/nvidia/include` folder, and `programs_per_sm` in the compute block follows its function for the active blocks per multiprocessor, one program being one thread block of $w$ warps:

- **Registers** go to whole warps in units of 256, the header's allocation granularity, so a warp whose threads use $r$ registers takes $256\lceil r/8\rceil$. An SM's 65,536 registers lie in 4 sub-partitions of 16,384 each, and a warp's registers come from one. A program that needs more than 65,536 cannot run.
- **Shared memory**: from Ampere on, the driver reserves 1,024 bytes per block beside the $s$ bytes a program asks for ("Starting Ampere, CUDA driver reserves additional shared memory per block", in the header), and the sum is rounded up to a multiple of 128 bytes. An SM has $S_{\rm SM}$ = 164 KiB at the largest carveout on the A100 and 228 KiB on the H100 (the header's carveout tables), and one program may use at most 166,912 or 232,448 bytes (CUTLASS's capacity table: $(164-1)\times1{,}024$ and $(228-1)\times1{,}024$).
- **Warps**. Both the A100 and H100 (`sm_90` for H100) allow up to 64 warps, or 2,048 threads, per SM. See NVIDIA’s [Ampere](https://docs.nvidia.com/cuda/ampere-tuning-guide/index.html) and [Hopper](https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html) tuning guides for these limits and the shared-memory capacities.
- **Blocks**: at most 32 per SM on both, by the header's table.

For legal launches here with positive register counts, registers allow
$$
P_{\rm reg}=\left\lfloor\frac{4\,\lfloor 64/\lceil r/8\rceil\rfloor}{w}\right\rfloor
$$
programs, the floor of 64 over $\lceil r/8\rceil$ being the warps that fit in a sub-partition, and shared memory
$$
P_{\rm smem}=\left\lfloor\frac{S_{\rm SM}}{128\lceil(s+1{,}024)/128\rceil}\right\rfloor .
$$
The model allows up to $P=\min(P_{\rm reg},P_{\rm smem},\lfloor64/w\rfloor,32)$ programs, and the occupancy is $Pw/64$. Part 6 applies the rules to the compiled kernels. The softmax at BLOCK = 4,096 can reach full occupancy on both GPUs: 8 programs, 64 warps, 100%. The vocabulary softmax holds one program per SM, limited by registers: 25% at 16 warps on both GPUs, which have the same registers and warps per SM (the H100's larger shared memory does not matter to a kernel that uses 64 bytes of it), and 50% at 32 warps on the A100. The add kernel fills an H100's SM with 16 programs of 4 warps.

::: example The vocabulary softmax on an SM
At 16 warps a program has $16\times32=512$ threads, and $65{,}536/512=128$ registers per thread is the most that lets it fit, exactly what ptxas gave. A warp then takes $32\times128=4{,}096$ registers, already a multiple of 256; a sub-partition's 16,384 hold 4 such warps and the SM 16, one program of 16 warps: 25% occupancy. Shared memory, $64+1{,}024=1{,}088$ bytes rounded up to 1,152, would allow 145 programs on the A100. At 32 warps the cap is $65{,}536/1{,}024=64$ registers; warps of 2,048 registers fit 8 to a sub-partition and 32 to the SM, again one program, 50%. At 8 warps a thread's share would be $65{,}536/256=256$ values. The softmax at BLOCK = 4,096 and 8 warps needs 32 registers: warps of 1,024, 16 per sub-partition, 64 per SM, so 8 programs, where the warp limit also allows exactly $64/8=8$: 100%.
```check
same(16*32, 512)
same(65536 // 512, 128)
same(32*128, 4096)
same(4096 % 256, 0)
same(65536 // 4, 16384)
same(16384 // 4096, 4)
same(4*4 // 16, 1)
rounds(Rational(16, 64)*100, "25")
same(ceiling(Rational(64 + 1024, 128))*128, 1152)
same(164*1024 // 1152, 145)
same(65536 // 1024, 64)
same(32*64, 2048)
same(16384 // 2048, 8)
same(8*4 // 32, 1)
rounds(Rational(32, 64)*100, "50")
same(65536 // (32*8), 256)
same(32*32, 1024)
same(16384 // 1024, 16)
same(16*4 // 8, 8)
same(64 // 8, 8)
same(ceiling(Rational(32, 8)), 4)
same(floor(4*floor(Rational(64, ceiling(Rational(128, 8))))/16), 1)
```
:::

::: example Five programs of a matmul
Module 4's matmul with 64 × 64 tiles and BK = 32 keeps two buffers of each tile in shared memory, as the `ttg.local_alloc` lines show: $2\,(64\cdot32+32\cdot64)\cdot2=16{,}384$ bytes. Its 4 warps use 96 registers per thread. Registers: warps of $32\times96=3{,}072$, 5 per sub-partition, 20 per SM, so 5 programs. Shared memory: $16{,}384+1{,}024=17{,}408$ bytes, a multiple of 128, of which the A100's 167,936 hold 9. So 5 programs, 20 of 64 warps, 31% occupancy, limited by registers. Because registers come in steps of 8 per thread, anything from 89 to 96 registers takes the same 3,072 per warp, and a sixth program would need at most 80. The 16 `mma.sync` in the PTX are one step along K, all inside the loop: each warp's 32 × 32 share of the accumulator holds $2\times4=8$ pieces of 16 × 8, and BK = 32 is two of the instruction's steps of 16.
```check
same(2*(64*32 + 32*64)*2, 16384)
same(32*96, 3072)
same(16384 // 3072, 5)
same(5*4, 20)
same(20 // 4, 5)
same(16384 + 1024, 17408)
same(17408 % 128, 0)
same(164*1024, 167936)
same(167936 // 17408, 9)
rounds(Rational(20, 64)*100, "31")
same(ceiling(Rational(89*32, 256))*256, 3072)
same(ceiling(Rational(96*32, 256))*256, 3072)
same(4*(16384 // (ceiling(Rational(80*32, 256))*256)) // 4, 6)
same(4*(16384 // (ceiling(Rational(81*32, 256))*256)) // 4, 5)
same((32 // 16)*(32 // 8), 8)
same(8*(32 // 16), 16)
same([(164 - 1)*1024, (228 - 1)*1024], [166912, 232448])
same(228*1024, 233472)
same(64*32, 2048)
```
:::

Occupancy is not speed. More resident warps help a kernel that hides memory latency by switching warps, and the softmax, which streams its row once, is such a kernel. A fast matrix product can run at low occupancy on purpose, keeping large tiles in registers and shared memory ([Systems for AI, Module 4](../ai-systems/module_04_EN.html#occupancy)); Module 4 counts what bigger tiles buy and what they cost in registers. [Triton’s tutorial 02](https://triton-lang.org/main/getting-started/tutorials/02-fused-softmax.html) sizes its persistent softmax grid from the same numbers, `kernel.n_regs` and `kernel.metadata.shared`, with a shorter rule that Exercise 3.3 tests.

::: widget name=occupancy
The widget opens at 178 registers per thread, 65,536 bytes of shared memory and 8 warps on the A100, close to Module 4's 128 × 128 × 64 matmul tile, which compiles to 185 registers: which limit binds? Enter the softmax at BLOCK = 4,096 from part 6 (32 registers, 32 bytes, 8 warps), then give it one register more and watch two programs go. Enter the vocabulary softmax at 16 warps (128 registers, 64 bytes) and switch between the A100 and the H100: what changes? Part B places a kernel's bytes and FLOPs on the roofline.
:::

::: compute Eleven compiles of three kernels
The block copies from `kernels.py` the helpers that compile for a GPU we need not own (`TARGETS`, `compile_for`, `count_instructions`, `compiled_facts`, with `dot_type`) and three kernels with their launchers: `add_kernel` from Module 1, `softmax_kernel` from Module 2 and `matmul_kernel` from Module 4. It adds `sass`, which disassembles a cubin with the `cuobjdump` in Triton's wheel, `count_sass`, `excerpt`, which picks lines out of a stage, and `programs_per_sm`, the occupancy rules of `cuda_occupancy.h`, with the A100's and H100's limits in `SM`. It (1) runs the three kernels in the interpreter against PyTorch, with the add kernel's output buffer filled with −1 past `n` so a changed sentinel would reveal a stray store; then compiles eleven times, four at a time, and prints (2) the add kernel's stages for the H100, (3) the same kernel without the hint that `n` is a multiple of 16, (4) two identical compiles compared, (5) the softmax's instruction counts, registers, spills and shared memory on the A100 at three sizes, (6) programs per SM on the A100 and the H100, (7) the softmax for four GPUs and (8) the matmul's layouts. The softmax reference keeps the result of `torch.softmax(x.double(), dim=-1)` in fp64. On the long row, fp32 summation in the reference itself can exceed the tolerance on some CPUs. We compare the largest absolute error with the largest reference magnitude over the entire tensor. This run measures no GPU times.
```python
import os

# Read when triton and NumPy are imported, so they come first. TRITON_INTERPRET=1 runs every kernel on CPU tensors.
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
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace

import torch
import triton
import triton.language as tl

INTERPRET = triton.knobs.runtime.interpret   # read only: setting it would also write os.environ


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



# ------------------------------------------------- new in this lesson: excerpts, SASS and occupancy

NVIDIA_BIN = os.path.join(os.path.dirname(triton.__file__), "backends", "nvidia", "bin")   # ptxas, cuobjdump, nvdisasm


def sass(compiled):
    """The cubin's machine code (SASS), disassembled by the cuobjdump that ships with Triton."""
    with tempfile.NamedTemporaryFile(suffix=".cubin") as f:
        f.write(compiled.asm["cubin"])
        f.flush()
        run = subprocess.run([os.path.join(NVIDIA_BIN, "cuobjdump"), "-sass", f.name], capture_output=True, text=True,
                             check=True)   # for sm_80 it also warns, on stderr, about the disassembler's format
    return run.stdout


def count_sass(code, opcode):
    """SASS instructions with this opcode, whatever their suffixes (STL counts STL.64) and predicate (@!P0)."""
    return re.findall(r"^\s*/\*[0-9a-f]+\*/\s+(?:@!?U?P[T0-9]+\s+)?([A-Z0-9_]+)", code, flags=re.M).count(opcode)


def excerpt(code, *patterns):
    """The lines of IR or assembly that match any of the patterns, without MLIR's loc(...) notes, SASS's addresses
    and encodings, or runs of spaces."""
    out = []
    for line in code.splitlines():
        if any(re.search(p, line) for p in patterns):
            line = re.sub(r" loc\([^)]*\)|/\*\s*[0-9a-fx]+\s*\*/", "", line)
            out.append(" ".join(line.split()))
    return out


SM = {   # per streaming multiprocessor: 32-bit registers, resident warps and blocks, shared memory (all, and per block)
    "A100": {"registers": 65536, "warps": 64, "blocks": 32, "shared": 164 * 1024, "shared_per_block": 166912},
    "H100": {"registers": 65536, "warps": 64, "blocks": 32, "shared": 228 * 1024, "shared_per_block": 232448},
}


def programs_per_sm(gpu, registers, shared, num_warps):
    """Programs (thread blocks) of a compiled kernel resident on one SM, and the limits that bind, by the rules of
    cudaOccMaxActiveBlocksPerMultiprocessor in NVIDIA's cuda_occupancy.h (shipped with Triton): registers go to whole
    warps in units of 256, from 4 sub-partitions that each hold a quarter of the SM's registers; each program's shared
    memory gets 1,024 bytes more, reserved by the driver, and is rounded up to a multiple of 128 bytes."""
    g = SM[gpu]
    per_warp = -(-registers * 32 // 256) * 256
    fits = registers <= 255 and per_warp * -(-num_warps // 4) * 4 <= g["registers"]
    limits = {"registers": g["registers"] // 4 // per_warp * 4 // num_warps if fits else 0,
              "shared memory": g["shared"] // (-(-(shared + 1024) // 128) * 128) if shared <= g["shared_per_block"] else 0,
              "warps": g["warps"] // num_warps,
              "blocks": g["blocks"]}
    n = min(limits.values())
    return n, [name for name, value in limits.items() if value == n]


# -------------------------------------------------------------- the kernels of Modules 1, 2 and 4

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


@triton.jit
def softmax_kernel(out_ptr, in_ptr, in_stride, out_stride, n_cols, BLOCK: tl.constexpr):
    # As tutorial 02-fused-softmax, one row per program (the tutorial loops over rows in persistent programs).
    row = tl.program_id(0).to(tl.int64)   # int64: row * in_stride passes 2^31 for 65,536 rows of 50,304
    cols = tl.arange(0, BLOCK)       # BLOCK >= n_cols: the whole row in one block
    mask = cols < n_cols
    x = tl.load(in_ptr + row * in_stride + cols, mask=mask, other=-float("inf")).to(tl.float32)
    x = x - tl.max(x, axis=0)        # masked lanes hold -inf: they change neither the max nor the sum
    num = tl.exp(x)
    y = num / tl.sum(num, axis=0)
    tl.store(out_ptr + row * out_stride + cols, y.to(out_ptr.dtype.element_ty), mask=mask)


def softmax(x):
    rows, n_cols = x.shape
    assert x.stride(1) == 1
    out = torch.empty_like(x)
    softmax_kernel[(rows,)](out, x, x.stride(0), out.stride(0), n_cols, BLOCK=triton.next_power_of_2(n_cols))
    return out


def softmax_ref(x):
    return torch.softmax(x.float(), dim=-1).to(x.dtype)


@triton.jit
def matmul_kernel(a_ptr, b_ptr, c_ptr, M, N, K, stride_am, stride_ak, stride_bk, stride_bn, stride_cm, stride_cn,
                  BM: tl.constexpr, BN: tl.constexpr, BK: tl.constexpr, GROUP_M: tl.constexpr, DOT: tl.constexpr):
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
        acc = tl.dot(a, b, acc)                            # tensor cores on a GPU; fp32 inputs use TF32 there
        a_ptrs += BK * stride_ak
        b_ptrs += BK * stride_bk

    offs_cm = pid_m * BM + tl.arange(0, BM)
    offs_cn = pid_n * BN + tl.arange(0, BN)
    c_ptrs = c_ptr + offs_cm[:, None] * stride_cm + offs_cn[None, :] * stride_cn
    tl.store(c_ptrs, acc.to(c_ptr.dtype.element_ty), mask=(offs_cm[:, None] < M) & (offs_cn[None, :] < N))


def matmul(a, b, BM=64, BN=64, BK=32, group_m=8):
    """A @ B in a's dtype, accumulated in fp32. In Triton 3.9.0 tl.dot needs BK of at least 16 for 16-bit
    inputs and 8 for fp32 (min_dot_size); the minimum for BM and BN is 1."""
    (M, K), (K2, N) = a.shape, b.shape
    assert K == K2 and a.dtype == b.dtype
    c = torch.empty(M, N, dtype=a.dtype, device=a.device)
    grid = (triton.cdiv(M, BM) * triton.cdiv(N, BN),)
    matmul_kernel[grid](a, b, c, M, N, K, a.stride(0), a.stride(1), b.stride(0), b.stride(1), c.stride(0), c.stride(1),
                        BM=BM, BN=BN, BK=BK, GROUP_M=group_m, DOT=dot_type(a))
    return c


def matmul_ref(a, b):
    return (a.float() @ b.float()).to(a.dtype)



# ---------------------------------------------------------------------------------------------- the run

torch.manual_seed(0)
print("1. The kernels compiled below, run in the interpreter against PyTorch")
for n in (1000, 4096):
    x, y = torch.randn(n), torch.randn(n)
    out = torch.full((n + 1024,), -1.0)            # room past the end, filled with -1: a write past n would show
    add_kernel[(triton.cdiv(n, 1024),)](x, y, out, n, BLOCK=1024)
    print(f"   add, n = {n:,}: exact {torch.equal(out[:n], x + y)}; nothing written past n {bool((out[n:] == -1).all())}")
for rows, cols in ((37, 300), (3, 50304)):
    x = 4 * torch.randn(rows, cols)
    ref = torch.softmax(x.double(), dim=-1)
    err = ((softmax(x) - ref).abs().max() / ref.abs().max()).item()
    print(f"   softmax, {rows} rows of {cols:,} (BLOCK {triton.next_power_of_2(cols):,}): within 1e-5 of the largest value {err < 1e-5}")
a, b = torch.randn(100, 80).half(), torch.randn(80, 70).half()
ref = matmul_ref(a, b).float()
err = ((matmul(a, b).float() - ref).abs().max() / ref.abs().max()).item()
print(f"   matmul, fp16, 100 x 80 times 80 x 70: within 2^-10 of the largest value {err <= 2 ** -10}")

# Eleven compiles, four at a time (each runs in its own process).
add_sig = {"x_ptr": "*fp32", "y_ptr": "*fp32", "out_ptr": "*fp32", "n": "i32"}
softmax_sig = {"out_ptr": "*fp32", "in_ptr": "*fp32", "in_stride": "i32", "out_stride": "i32", "n_cols": "i32"}
matmul_sig = {"a_ptr": "*fp16", "b_ptr": "*fp16", "c_ptr": "*fp16", "M": "i32", "N": "i32", "K": "i32",
              "stride_am": "i32", "stride_bk": "i32", "stride_cm": "i32"}
jobs = {"add": (add_kernel, "sm_90", add_sig, {"BLOCK": 1024}, 4, ("n",)),
        "add again": (add_kernel, "sm_90", add_sig, {"BLOCK": 1024}, 4, ("n",)),
        "add, n any": (add_kernel, "sm_90", add_sig, {"BLOCK": 1024}, 4, ()),
        "matmul": (matmul_kernel, "sm_80", matmul_sig, {"stride_ak": 1, "stride_bn": 1, "stride_cn": 1, "BM": 64, "BN": 64,
                   "BK": 32, "GROUP_M": 8, "DOT": tl.float16}, 4, ("M", "N", "K", "stride_am", "stride_bk", "stride_cm"))}
for target, block, warps in (("sm_80", 4096, 8), ("sm_80", 65536, 16), ("sm_80", 65536, 32), ("sm_90", 4096, 8),
                             ("sm_90", 65536, 16), ("sm_100", 4096, 8), ("gfx942", 4096, 8)):
    jobs[target, block, warps] = (softmax_kernel, target, softmax_sig, {"BLOCK": block}, warps,
                                  ("in_stride", "out_stride", "n_cols"))
with ThreadPoolExecutor(4) as pool:
    futures = {name: pool.submit(compile_for, kernel, target, sig, consts, num_warps=warps, aligned=aligned)
               for name, (kernel, target, sig, consts, warps, aligned) in jobs.items()}
    built = {name: future.result() for name, future in futures.items()}
facts = {name: compiled_facts(c, count=()) for name, c in built.items()}

print(f"2. The add kernel, fp32, BLOCK 1024, 4 warps, for the H100 (sm_90); {len(built)} compiles in all")
c = built["add"]
print("   stages:", ", ".join(c.asm))
shown = {"TTIR": excerpt(c.asm["ttir"], r"tt\.make_range", r"arith\.cmpi", r"tt\.load")[:3],
         "TTGIR": excerpt(c.asm["ttgir"], r"^#blocked", r"tt\.load")[:2],
         "PTX": excerpt(c.asm["ptx"], r"\.reqntid", r"%ctaid", r"param_3\]", r"%tid", r"shl\.b32", r"and\.b32", r"or\.b32", r"setp",
                        r"ld\.global")[:13]}   # the first 13: up to the loads of x
for stage, found in shown.items():
    for line in found:
        print(f"   {stage:5s} {line}")
llir = [re.search(r"@\$5 ld\.global[^;]*;", line).group() for line in c.asm["llir"].splitlines() if "@$5 ld.global" in line]
print(f"   LLIR  {len(llir)} loads written as inline PTX, the first: {llir[0]}")
code = sass(c)
for line in excerpt(code, r"LDG"):
    print(f"   SASS  {line}")
print(f"   per thread: {count_instructions(c.asm['ptx'], 'ld.global.v4')} ld.global.v4 and "
      f"{count_instructions(c.asm['ptx'], 'st.global.v4')} st.global.v4 in PTX; {count_sass(code, 'LDG')} LDG and "
      f"{count_sass(code, 'STG')} STG in SASS; {facts['add']['registers']} registers, {facts['add']['spill_bytes']} bytes "
      f"of stack, {facts['add']['shared']} bytes of shared memory")
u = built["add, n any"]
print(f"3. With n not known to be a multiple of 16: the same layout {excerpt(u.asm['ttgir'], '^#blocked') == excerpt(c.asm['ttgir'], '^#blocked')}; "
      f"{count_instructions(u.asm['ptx'], 'ld.global.b32')} ld.global.b32, {count_instructions(u.asm['ptx'], 'st.global.b32')} "
      f"st.global.b32 and {count_instructions(u.asm['ptx'], 'setp')} predicates per thread; {facts['add, n any']['registers']} registers")
lines = built["add"].asm["ptx"].splitlines()
print(f"4. Compiled twice: identical PTX {built['add'].asm['ptx'] == built['add again'].asm['ptx']}, identical cubin "
      f"{built['add'].asm['cubin'] == built['add again'].asm['cubin']}; .file or .loc lines in the PTX: "
      f"{sum(line.lstrip().startswith(('.file', '.loc')) for line in lines)}")

print("5. The softmax, fp32, on the A100 (sm_80); counts are per thread")
print("   BLOCK   warps values  v4 loads  ex2  shfl  registers  stack  shared   STL  LDL")
for block, warps in ((4096, 8), (65536, 16), (65536, 32)):
    c, f = built["sm_80", block, warps], facts["sm_80", block, warps]
    code = sass(c)
    print(f"   {block:6,d} {warps:5d} {block // (32 * warps):6d} {count_instructions(c.asm['ptx'], 'ld.global.v4'):9d} "
          f"{count_instructions(c.asm['ptx'], 'ex2.approx'):4d} {count_instructions(c.asm['ptx'], 'shfl.sync'):5d} "
          f"{f['registers']:10d} {f['spill_bytes']:6d} {f['shared']:7d} {count_sass(code, 'STL'):5d} {count_sass(code, 'LDL'):4d}")
print(f"   BLOCK 65,536: {excerpt(built['sm_80', 65536, 16].asm['ptx'], 'reqntid')[0]} at 16 warps, "
      f"{excerpt(built['sm_80', 65536, 32].asm['ptx'], 'reqntid')[0]} at 32; the first spills at 16 warps, in SASS:")
for line in excerpt(sass(built["sm_80", 65536, 16]), r"STL")[:2]:
    print(f"      {line}")
f = facts["sm_90", 65536, 16]
print(f"   the same BLOCK 65,536, 16 warps on the H100: {f['registers']} registers, {f['spill_bytes']} bytes of stack")

print("6. Programs per SM by cuda_occupancy.h's rules; occupancy = resident warps / 64")
for gpu, name, label, warps in (("A100", ("sm_80", 4096, 8), "softmax 4,096, 8 warps", 8),
                                ("A100", ("sm_80", 65536, 16), "softmax 65,536, 16 warps", 16),
                                ("A100", ("sm_80", 65536, 32), "softmax 65,536, 32 warps", 32),
                                ("A100", "matmul", "matmul 64 x 64 x 32, 4 warps", 4),
                                ("H100", "add", "add 1,024, 4 warps", 4),
                                ("H100", ("sm_90", 4096, 8), "softmax 4,096, 8 warps", 8),
                                ("H100", ("sm_90", 65536, 16), "softmax 65,536, 16 warps", 16)):
    f = facts[name]
    n, binding = programs_per_sm(gpu, f["registers"], f["shared"], warps)
    print(f"   {gpu} {label:29s} {f['registers']:3d} registers, {f['shared']:6,d} bytes: {n:2d} program{'s' if n > 1 else ''}, "
          f"{n * warps:2d} warps, {100 * n * warps / 64:5.1f}%, limited by {' and '.join(binding)}")

print("7. The softmax, BLOCK 4,096, 8 warps, on four GPUs")
for tool in ("ptxas", "ptxas-blackwell"):
    version = subprocess.run([os.path.join(NVIDIA_BIN, tool), "--version"], capture_output=True, text=True).stdout
    print(f"   {tool} (for {'sm_80' if tool == 'ptxas' else 'sm_90 and sm_100'}): CUDA {re.search(r'release ([0-9.]+)', version).group(1)}")
for target in ("sm_80", "sm_90", "sm_100"):
    ptx, f = built[target, 4096, 8].asm["ptx"], facts[target, 4096, 8]
    packed = sum(count_instructions(ptx, op + ".f32x2") for op in ("add", "sub", "mul"))
    header = " ".join(excerpt(ptx, r"^\.version", r"^\.target"))
    print(f"   {target:6s} {header}: {f['registers']} registers, "
          f"{f['shared']} bytes shared; shfl.sync {count_instructions(ptx, 'shfl.sync')}, "
          f"redux.sync {count_instructions(ptx, 'redux.sync')}, packed f32x2 arithmetic {packed}")
c, f = built["gfx942", 4096, 8], facts["gfx942", 4096, 8]
print(f"   gfx942 stages {', '.join(c.asm)}; {excerpt(c.asm['ttgir'], '^#blocked')[0]}")
print(f"          {count_instructions(c.asm['amdgcn'], 'buffer_load_dwordx4')} buffer_load_dwordx4, "
      f"{count_instructions(c.asm['amdgcn'], 'v_exp_f32')} v_exp_f32 per thread; {f['registers']} VGPRs, "
      f"{f['spill_bytes']} bytes of scratch, {f['shared']} bytes of shared memory (LDS)")

print("8. Module 4's matmul, fp16, 64 x 64 x 32 tiles, 4 warps, 3 stages, on the A100: its layouts")
c = built["matmul"]
for line in excerpt(c.asm["ttgir"], r"^#(mma|shared) ", r"ttg\.local_alloc"):
    print(f"   {line}")
print(f"   in the PTX: {count_instructions(c.asm['ptx'], 'mma.sync')} mma.sync, "
      f"{count_instructions(c.asm['ptx'], 'ldmatrix')} ldmatrix, {count_instructions(c.asm['ptx'], 'cp.async.cg')} "
      f"cp.async; {facts['matmul']['registers']} registers, {facts['matmul']['shared']:,} bytes of shared memory")
```
```output
1. The kernels compiled below, run in the interpreter against PyTorch
   add, n = 1,000: exact True; nothing written past n True
   add, n = 4,096: exact True; nothing written past n True
   softmax, 37 rows of 300 (BLOCK 512): within 1e-5 of the largest value True
   softmax, 3 rows of 50,304 (BLOCK 65,536): within 1e-5 of the largest value True
   matmul, fp16, 100 x 80 times 80 x 70: within 2^-10 of the largest value True
2. The add kernel, fp32, BLOCK 1024, 4 warps, for the H100 (sm_90); 11 compiles in all
   stages: source, ttir, ttgir, llir, ptx, cubin
   TTIR  %2 = tt.make_range {end = 1024 : i32, start = 0 : i32} : tensor<1024xi32>
   TTIR  %6 = arith.cmpi slt, %4, %5 : tensor<1024xi32>
   TTIR  %9 = tt.load %8, %6 : tensor<1024x!tt.ptr<f32>>
   TTGIR #blocked = #ttg.blocked<{sizePerThread = [4], threadsPerWarp = [32], warpsPerCTA = [4], order = [0]}>
   TTGIR %9 = tt.load %8, %6 : tensor<1024x!tt.ptr<f32>, #blocked>
   PTX   .reqntid 128
   PTX   mov.u32 %r25, %ctaid.x;
   PTX   shl.b32 %r26, %r25, 10;
   PTX   ld.param.b32 %r27, [add_kernel_param_3];
   PTX   mov.u32 %r28, %tid.x;
   PTX   shl.b32 %r29, %r28, 2;
   PTX   and.b32 %r30, %r29, 508;
   PTX   or.b32 %r31, %r30, %r26;
   PTX   or.b32 %r32, %r31, 512;
   PTX   setp.lt.s32 %p1, %r31, %r27;
   PTX   setp.lt.s32 %p2, %r32, %r27;
   PTX   @%p1 ld.global.v4.b32 { %r1, %r2, %r3, %r4 }, [ %rd1 + 0 ];
   PTX   @%p2 ld.global.v4.b32 { %r5, %r6, %r7, %r8 }, [ %rd2 + 0 ];
   LLIR  4 loads written as inline PTX, the first: @$5 ld.global.v4.b32 { $0, $1, $2, $3 }, [ $4 + 0 ];
   SASS  @!P0 LDG.E.128 R16, desc[UR4][R2.64] ;
   SASS  @!P0 LDG.E.128 R12, desc[UR4][R20.64] ;
   SASS  @!P1 LDG.E.128 R4, desc[UR4][R2.64+0x800] ;
   SASS  @!P1 LDG.E.128 R8, desc[UR4][R20.64+0x800] ;
   per thread: 4 ld.global.v4 and 2 st.global.v4 in PTX; 4 LDG and 2 STG in SASS; 26 registers, 0 bytes of stack, 0 bytes of shared memory
3. With n not known to be a multiple of 16: the same layout True; 16 ld.global.b32, 8 st.global.b32 and 8 predicates per thread; 26 registers
4. Compiled twice: identical PTX True, identical cubin True; .file or .loc lines in the PTX: 0
5. The softmax, fp32, on the A100 (sm_80); counts are per thread
   BLOCK   warps values  v4 loads  ex2  shfl  registers  stack  shared   STL  LDL
    4,096     8     16         4   16    16         32      0      32     0    0
   65,536    16    128        32  128    18        128    312      64    80  113
   65,536    32     64        16   64    20         64    136     128    41   54
   BLOCK 65,536: .reqntid 512 at 16 warps, .reqntid 1024 at 32; the first spills at 16 warps, in SASS:
      STL.64 [R1], R8 ;
      STL.64 [R1+0x8], R10 ;
   the same BLOCK 65,536, 16 warps on the H100: 128 registers, 368 bytes of stack
6. Programs per SM by cuda_occupancy.h's rules; occupancy = resident warps / 64
   A100 softmax 4,096, 8 warps         32 registers,     32 bytes:  8 programs, 64 warps, 100.0%, limited by registers and warps
   A100 softmax 65,536, 16 warps      128 registers,     64 bytes:  1 program, 16 warps,  25.0%, limited by registers
   A100 softmax 65,536, 32 warps       64 registers,    128 bytes:  1 program, 32 warps,  50.0%, limited by registers
   A100 matmul 64 x 64 x 32, 4 warps   96 registers, 16,384 bytes:  5 programs, 20 warps,  31.2%, limited by registers
   H100 add 1,024, 4 warps             26 registers,      0 bytes: 16 programs, 64 warps, 100.0%, limited by registers and warps
   H100 softmax 4,096, 8 warps         32 registers,     32 bytes:  8 programs, 64 warps, 100.0%, limited by registers and warps
   H100 softmax 65,536, 16 warps      128 registers,     64 bytes:  1 program, 16 warps,  25.0%, limited by registers
7. The softmax, BLOCK 4,096, 8 warps, on four GPUs
   ptxas (for sm_80): CUDA 12.9
   ptxas-blackwell (for sm_90 and sm_100): CUDA 13.4
   sm_80  .version 8.8 .target sm_80: 32 registers, 32 bytes shared; shfl.sync 16, redux.sync 0, packed f32x2 arithmetic 0
   sm_90  .version 9.4 .target sm_90a: 32 registers, 32 bytes shared; shfl.sync 16, redux.sync 0, packed f32x2 arithmetic 0
   sm_100 .version 9.4 .target sm_100a: 32 registers, 32 bytes shared; shfl.sync 8, redux.sync 2, packed f32x2 arithmetic 23
   gfx942 stages source, ttir, ttgir, llir, amdgcn, hsaco; #blocked = #ttg.blocked<{sizePerThread = [4], threadsPerWarp = [64], warpsPerCTA = [8], order = [0]}>
          2 buffer_load_dwordx4, 8 v_exp_f32 per thread; 22 VGPRs, 0 bytes of scratch, 32 bytes of shared memory (LDS)
8. Module 4's matmul, fp16, 64 x 64 x 32 tiles, 4 warps, 3 stages, on the A100: its layouts
   #mma = #ttg.nvidia_mma<{versionMajor = 2, versionMinor = 0, warpsPerCTA = [2, 2], instrShape = [16, 8]}>
   #shared = #ttg.swizzled_shared<{vec = 8, perPhase = 2, maxPhase = 4, order = [1, 0]}>
   %53 = ttg.local_alloc : () -> !ttg.memdesc<2x64x32xf16, #shared, #smem, mutable>
   %54 = ttg.local_alloc : () -> !ttg.memdesc<2x32x64xf16, #shared1, #smem, mutable>
   in the PTX: 16 mma.sync, 12 ldmatrix, 12 cp.async; 96 registers, 16,384 bytes of shared memory
```
:::

In these interpreter tests the three kernels agree with PyTorch within the stated tolerances, and the guard values after the add output at indices ≥ `n` are unchanged. This checks these inputs and leaves compiled GPU execution untested. The offline builds tell us something else. The launcher’s information about `n` changes four vector load instructions to sixteen scalar ones. The 4,096-element softmax can fit 8 programs per SM. At BLOCK = 65,536 the builds tested at 16 and 32 warps show local memory traffic and fit just one program per SM. The B200 and MI300 use different instructions, while the A100 and H100 agree on the counts shown for BLOCK = 4,096.

To inspect a GPU build, start a fresh process without the interpreter setting at the top of the CPU block and define the same kernel. The actual compiler version and launch arguments matter. `warmup` compiles without launching, and tutorial 02 reads registers and shared memory this way:

```python norun
# On a machine with an NVIDIA GPU, TRITON_INTERPRET unset: the kernel Triton built and loaded for it
x = torch.randn(4096, 50304, device="cuda")
y = torch.empty_like(x)
k = softmax_kernel.warmup(y, x, x.stride(0), y.stride(0), x.shape[1], BLOCK=65536, num_warps=16, grid=(1,))
k._init_handles()                               # load the cubin onto the GPU, as tutorial 02 does
print(k.n_regs, k.n_spills, k.metadata.shared)  # registers; local memory per thread in 4-byte words; shared bytes
print(k.asm["ttgir"][:300])                     # every stage is in k.asm, as in compile_for
```

`n_spills` is the CUDA driver's local memory per thread divided by 4 (`loadBinary` in Triton's NVIDIA driver, [`driver.c`](https://github.com/triton-lang/triton/blob/v3.9.0/third_party/nvidia/backend/driver.c)). This measures space, not a spill count. With the default cache, choose a specific cubin path from the listing below and set `CUBIN` to it. The last command assumes a local training script and forces a fresh build.

```bash norun
# Triton's cache keeps every stage of every kernel it compiles; the wheel's NVIDIA tools read the cubins
ls ~/.triton/cache/*/softmax_kernel.*            # .source .ttir .ttgir .llir .ptx .cubin .json
BIN=$(python -c "import os, triton; print(os.path.join(os.path.dirname(triton.__file__), 'backends', 'nvidia', 'bin'))")
"$BIN/cuobjdump" -res-usage "$CUBIN"   # REG, STACK (stack frame bytes per thread), SHARED
"$BIN/cuobjdump" -sass "$CUBIN"        # SASS with encodings
TRITON_ALWAYS_COMPILE=1 TRITON_KERNEL_DUMP=1 TRITON_DUMP_DIR=dump python train.py
```

## Elsewhere on this site {#elsewhere}

[Systems for AI, Module 4](../ai-systems/module_04_EN.html#execution) explains the warps, registers and shared memory whose use this lesson reads, [coalesced access](../ai-systems/module_04_EN.html#coalescing), which blocked layouts arrange, and [occupancy](../ai-systems/module_04_EN.html#occupancy), computed here with NVIDIA's finer rules; [its Module 5](../ai-systems/module_05_EN.html#tiling) explains why a matrix product stages tiles in shared memory. [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#kernels) turns on `torch.compile`, whose Inductor writes Triton kernels that pass through the same five stages. [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#roofline) explains the roofline that part B of the widget draws. In this series, Module 1 wrote the add kernel and first compiled it, and Module 2 the softmax, with the looped softmax that avoids the vocabulary-sized block; Module 4 builds the matmul and follows its tensor-core instructions from the A100 to the H100 and the B200; Module 9 measures kernels on a GPU, where occupancy and spills become time; Module 11 compiles for the B200's newer instructions.

## Exercises {#exercises}

:::: exercise Reading a layout {#ex-3-1} ★
Assuming aligned pointers, a row length and strides marked divisible by 16, and fp16 input, Module 2's softmax at BLOCK = 4,096 with 8 warps loads its row with this layout:
```text
#blocked = #ttg.blocked<{sizePerThread = [8], threadsPerWarp = [32], warpsPerCTA = [8], order = [0]}>
```
How many values does each thread hold, and in how many 16-byte loads? Which warp and lane hold element 3,000, and as which of the thread's values? Why 8 here, where the fp32 softmax has 4?
::: solution
One pass of the layout covers $8\times32\times8=2{,}048$ elements, so the row of 4,096 takes two, and each thread holds $4{,}096/256=16$ values in two groups of 8. A group of 8 fp16 values is 16 bytes, so each group is one vector load: two per thread, where the fp32 softmax needed four for its 16 values. Element 3,000 lies in the second pass at position $3{,}000-2{,}048=952$; $952/8=119$, so thread 119, lane 23 of warp 3. It is the first of its group, so it is value number 8, counting from 0. The coalescing pass gives a thread as many consecutive elements as one 128-bit access holds, 4 fp32 or 8 fp16, so halving the element size halves the loads while each thread's share of the row stays 16.
```check
same(8*32*8, 2048)
same(4096 // 2048, 2)
same(4096 // (32*8), 16)
same(8*2, 16)
same(16 // 8, 2)
same(16 // 4, 4)
same(3000 - 2048, 952)
same(952 // 8, 119)
same(divmod(119, 32), (3, 23))
same(8*1 + 952 % 8, 8)
same([128 // 32, 128 // 16], [4, 8])
```
:::
::::

:::: exercise One register too many {#ex-3-2} ★★
A kernel compiled for the A100 runs programs of 8 warps with 20,000 bytes of shared memory. How many programs does an SM hold, at what occupancy and limited by what, if ptxas gives it 32 registers per thread, and if it gives it 33? Answer again for the H100.
::: solution
With 32 registers a warp takes $32\times32=1{,}024$; a sub-partition holds 16 such warps and the SM 64, so registers allow 8 programs, as does the warp limit. Shared memory takes $20{,}000+1{,}024=21{,}024$ bytes, rounded up to 21,120, and the A100's 167,936 hold 7. So 7 programs, 56 warps, 87.5%, limited by shared memory. With 33 registers a warp takes $32\times33=1{,}056$, rounded up to 1,280; 12 warps fit in a sub-partition and 48 in the SM: 6 programs, 48 warps, 75%, limited by registers. One more register cost one program. On the H100, 233,472 bytes hold 11 programs, so shared memory no longer binds: 8 programs and 100% with 32 registers, 6 and 75% with 33, two programs for one register. The allocation increases just past each multiple of 8, but occupancy falls only if that changes the minimum of the limits. The widget shows both GPUs.
```check
same(32*32, 1024)
same(16384 // 1024, 16)
same(4*16 // 8, 8)
same(64 // 8, 8)
same(20000 + 1024, 21024)
same(ceiling(Rational(21024, 128))*128, 21120)
same(167936 // 21120, 7)
same(7*8, 56)
rounds(Rational(56, 64)*100, "87.5")
same(32*33, 1056)
same(ceiling(Rational(1056, 256))*256, 1280)
same(16384 // 1280, 12)
same(4*12, 48)
same(48 // 8, 6)
rounds(Rational(48, 64)*100, "75")
same(233472 // 21120, 11)
same(8 - 6, 2)
```
:::
::::

:::: exercise Tutorial 02's shortcut {#ex-3-3} ★★★
Triton's tutorial 02 ([`02-fused-softmax.py`](https://github.com/triton-lang/triton/blob/v3.9.0/python/tutorials/02-fused-softmax.py) at v3.9.0) launches a persistent softmax: up to NUM_SM × occupancy programs, capped by the row count, each looping over rows. On NVIDIA GPUs it computes `occupancy = NUM_REGS // (n_regs * WARP_SIZE * num_warps)` and then `min(occupancy, SIZE_SMEM // size_smem)`, where `NUM_REGS` is the registers a block may use, 65,536, and `SIZE_SMEM` the opt-in shared memory per block, 232,448 bytes on an H100. Assuming enough rows on an H100 with 132 SMs, compare its programs per SM with `cuda_occupancy.h`'s for (a) the compute block's softmax at BLOCK = 4,096 with 8 warps, 32 registers and 32 bytes; (b) a program of 4 warps with 26 registers and 16 bytes; (c) 8 warps, 33 registers and 20,000 bytes; (d) 8 warps, 32 registers and 116,224 bytes. Where they differ, which rule did the shortcut leave out, and what happens to the programs that do not fit?
::: solution
(a) $65{,}536/(32\cdot32\cdot8)=8$ and $232{,}448/32$ gives 7,264, so 8 per SM; the rules give 8 too, and all 1,056 programs could fit at once.

(b) $65{,}536/(26\cdot32\cdot4)$ rounds down to 19, and shared memory allows 14,528: 19 per SM, 2,508 programs. But 26 registers are allocated as 32 (a warp takes 1,024), so registers allow 16 programs of 4 warps, and the warp limit allows $64/4=16$ as well: up to 2,112 resident. The shortcut leaves out the 64-warp limit, which 19 programs of 4 warps, 76 warps, would exceed, and the allocation granularity.

(c) $65{,}536/(33\cdot32\cdot8)$ rounds down to 7, and shared memory allows 11: 7. The rules give 6, as Exercise 3.2 found: the granularity again.

(d) $65{,}536/(32\cdot32\cdot8)=8$ and $232{,}448/116{,}224=2$: 2. With the 1,024 bytes the driver reserves, a program takes 117,248 bytes, and the H100's 233,472 hold only one. The shortcut leaves out the reservation.

Extra programs wait for a slot. In (b) the grid exceeds capacity by 396 programs (2,508 against 2,112), in (c) by 132 (924 against 792), and in (d) by a full wave of 132. A slot opens as soon as one resident program finishes its rows. There is no grid-wide barrier between waves. A small tail may leave much of the GPU idle. To target one resident wave, use a resource estimate such as `programs_per_sm` and check it on the GPU. (The tutorial’s AMD branch also caps by the warps a compute unit can hold.)
```check
same(65536 // (32*32*8), 8)
same(232448 // 32, 7264)
same(8*132, 1056)
same(26*32*4, 3328)
same(65536 // 3328, 19)
same(232448 // 16, 14528)
same(19*132, 2508)
same(ceiling(Rational(26*32, 256))*256, 1024)
same(4*(16384 // 1024) // 4, 16)
same(64 // 4, 16)
same(16*132, 2112)
same(19*4, 76)
holds(76 > 64)
same(65536 // (33*32*8), 7)
same(232448 // 20000, 11)
same(232448 // 116224, 2)
same(116224 + 1024, 117248)
same(117248 % 128, 0)
same(233472 // 117248, 1)
same(2508 - 2112, 396)
same([7*132, 6*132], [924, 792])
same(924 - 792, 132)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Compiled with `n` marked as a multiple of 16, the add kernel loads with 4 `ld.global.v4.b32` per thread; without the mark, with 16 `ld.global.b32`. Why?
- [ ] Without the mark the layout gives each thread fewer elements
- [x] A 16-byte load needs all 4 elements of a group to agree on the mask. Here the mark on `n` proves it.
- [ ] Without the mark the pointers are no longer aligned
> The layout is the same in both compiles; the mask’s constancy caps the vector width. A known multiple of 4 would suffice for these aligned groups. The launcher tests divisibility by 16.

? `cuobjdump -res-usage` reports `REG:128 STACK:312` for the softmax at BLOCK = 65,536 with 16 warps on an A100. What happened?
- [ ] The kernel failed to compile and fell back to local memory
- [x] ptxas held each of the 512 threads to 128 registers, the most that lets a program fit on an SM, and spilled the rest to local memory
- [ ] The kernel uses 312 bytes of shared memory per thread
> $65{,}536/512=128$; a thread's 128 values and its addresses do not fit, the stack frame is 312 bytes per thread and the SASS shows local loads and stores.

? Why do we focus on comparing instruction counts and registers instead of relying on a whole-file PTX comparison?
- [ ] Compiled PTX changes randomly from run to run
- [x] With line information on, PTX names the source file's path, and text records register numbers and instruction order, which another compiler version may change without changing the code's cost
- [ ] PTX cannot be read without a GPU
> Two compiles here gave identical PTX and cubins; comparing counts makes specific changes easier to diagnose.
```
