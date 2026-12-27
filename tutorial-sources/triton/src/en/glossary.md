---
title: Glossary
lead: Look up the terms used in the lessons.
---

## The programming model {#part1}

| Term | Meaning |
|---|---|
| Program | One running instance of a Triton kernel; on an NVIDIA GPU, one thread block of `num_warps` warps (4 by default) on one streaming multiprocessor |
| Grid | The programs of one launch, numbered along up to three axes; given as a tuple, or as a function of the launch's arguments (`meta`) so that it follows the block size |
| Block (Triton) | A tensor a program computes on, held in registers; its shape is fixed at compile time, a power of two along each axis, at most $2^{20}$ elements |
| Offsets | The indices a program handles, `pid * BLOCK + tl.arange(0, BLOCK)` in a 1-D kernel; added to a pointer, a block of addresses |
| Mask | A block of booleans given to `tl.load` and `tl.store`; lanes where it is false neither load nor store, and a masked load returns `other=`, undefined without it |
| Lane | One element position of a block |
| `tl.constexpr` | A kernel argument fixed at compile time, such as a block size; each value compiles a kernel of its own |
| Triton interpreter | Kernels run on the CPU in NumPy, one program at a time, when `TRITON_INTERPRET=1` is set before triton is imported; it checks no bounds and gets bf16 arithmetic wrong in Triton 3.9.0 |
| Specialisation | At a launch, Triton marks pointers aligned to 16 bytes and integers divisible by 16, makes integers equal to 1 constants, and compiles one version of the kernel per pattern |
| `compile_for` | The series' helper that compiles a kernel for a named GPU (`sm_80`, `sm_90`, `sm_100`, `gfx942`) in a fresh Python process, with the launcher's alignment hints; `compiled_facts` reads instructions, registers, spills and shared memory from the result |
| Vector load | One instruction that loads several neighbouring elements, such as `ld.global.v4.b32` (16 bytes) on NVIDIA GPUs or `global_load_dwordx4` on AMD's |
| Arithmetic intensity | FLOPs per byte moved to or from memory; below the ridge point, 295 FLOP per byte on an H100 (989 TFLOP/s over 3.35 TB/s), a kernel is memory-bound |
| Roofline time | The least time a kernel can take: its bytes at full memory bandwidth or its FLOPs at the full arithmetic rate, whichever is longer |
| Fusion | Running a chain of operations in one kernel, so that intermediate values stay in registers instead of passing through memory |
| Reduction | An operation that combines a block's values into one, such as `tl.max` or `tl.sum`; Triton writes both on `tl.reduce` with a combining function |
| Row per program | A grid with one program per row of a matrix, which holds the row, or one block of it at a time, in registers |
| Numerically stable softmax | The softmax computed after subtracting the row's maximum, so that every exponent is at most 0 and the sum is at least 1 |
| `other=` | The value `tl.load` gives a masked lane; without it the value is undefined. Before a reduction it must be the value the reduction ignores: −inf for a maximum, 0 for a sum |
| Safe softmax | The stable softmax in three passes over a row (maximum, sum, write): 4 memory accesses per element (Milakov and Gimelshein, 2018) |
| Online softmax | One pass that keeps a running maximum and a running sum of exponentials, rescaling the sum by $e^{m-m'}$ when the maximum grows; with the write, 3 accesses per element |
| Eager decomposition | An operation written as a chain of PyTorch operators, each of which writes its whole result to memory for the next to read |
| 1/rms (`rstd`) | RMSNorm's $r=(\overline{x^2}+\epsilon)^{-1/2}$, one float32 number per row, kept for the backward pass; LayerNorm keeps the mean and $(\sigma^2+\epsilon)^{-1/2}$ |
| Warp shuffle | `shfl.sync`: a PTX instruction by which the lanes of a warp exchange register values without shared memory |
| Butterfly reduction | A warp reduction by `shfl.sync.bfly` with offsets 16, 8, 4, 2, 1, lane $i$ pairing with lane $i$ XOR the offset; every lane ends with the result |
| Cross-warp reduction | Each warp's result written to shared memory, a `bar.sync` barrier, then the warps' values combined by more shuffles |
| `ex2.approx.f32` | PTX's approximate $2^x$; Triton compiles a float32 `tl.exp` as a multiplication by $\log_2e$ followed by it, run on the multi-function unit (`MUFU.EX2`) |
| `redux.sync` | A single-instruction warp reduction; Triton uses it for 32-bit integer reductions from `sm_80` and, on `sm_100`, for a float32 maximum or minimum instead of shuffles |
| Triton IR (TTIR) | The first compiled stage: the kernel's body as MLIR operations on whole blocks, with no threads yet. |
| Triton GPU IR (TTGIR) | The stage that fixes the number of warps and gives every tensor a layout; software pipelining and tensor-core choices happen here. |
| Layout | The map from a tensor's elements to the threads, and registers or shared-memory addresses, that hold them. |
| Blocked layout | A layout given by elements per thread, threads per warp and warps per program (`sizePerThread`, `threadsPerWarp`, `warpsPerCTA`), repeated over a larger tensor; Triton chooses it for loads and stores. |
| MMA layout | The layout of tensor-core results (`#ttg.nvidia_mma`); version 2 for Ampere's `mma.sync`, 3 for Hopper's `wgmma`. |
| Shared layout | A layout of a tile in shared memory, such as `swizzled_shared`, which permutes groups of elements by an exclusive-or to avoid bank conflicts. |
| PTX | NVIDIA's virtual instruction set, printed by LLVM's NVPTX back end and assembled by `ptxas`. |
| SASS, cubin | The GPU's machine code, and the binary file that holds it; `cuobjdump -sass` or `nvdisasm` prints it. |
| ptxas | NVIDIA's assembler from PTX to SASS, which allocates registers; Triton 3.9.0 ships CUDA 12.9's for sm_80 and CUDA 13.4's `ptxas-blackwell` from sm_90 on. |
| Predication | Making an instruction conditional on a predicate register (`@%p1` in PTX), the way a mask switches lanes off without a branch. |
| Constancy | In Triton's axis analysis, how many neighbouring elements of a tensor are known to be equal; a mask's constancy caps the width of the loads it guards. |
| Spill | A value ptxas moves from registers to the thread's stack in local memory, counted as `STACK` by `cuobjdump -res-usage` and reached by `STL` and `LDL`. |
| Occupancy | Resident warps on an SM as a share of the most it can hold, 64 on an A100 or H100; set by the tightest of the register, shared-memory, warp and block limits of NVIDIA's `cuda_occupancy.h`, where registers go to warps in units of 256, so 33 per thread cost as much as 40. |
| Wavefront | AMD's name for a warp; 64 threads on the MI300 (gfx942). |
| Tile | The BM × BN block of the output $C$ that one program of a matmul computes, or the BM × BK and BK × BN blocks of $A$ and $B$ it loads at each step |
| K loop | A matmul program's loop along the shared dimension, loading one tile of $A$ and one of $B$ per step and adding their product into the accumulator |
| Accumulator | The tile of running sums a matmul program keeps on chip for the whole K loop; fp32 whatever the inputs, rounded to the output type once at the store |
| `tl.dot` | Triton's block matrix product; `tl.dot(a, b, acc)` returns $ab+\text{acc}$ and compiles to tensor-core instructions |
| `mma.sync` | The A100's warp-wide tensor-core instruction (here m16n8k16 for fp16), fed from registers that `ldmatrix` fills from shared memory after `cp.async` copies the tiles there |
| `wgmma` | The H100's asynchronous tensor-core instruction, issued by a warpgroup of four warps, reading its operands from shared memory (here m64n128k16) |
| `tcgen05.mma` and tensor memory | The B200's tensor-core instruction, which keeps the accumulator in tensor memory, 256 KB per SM, allocated with `tcgen05.alloc` and read back with `tcgen05.ld` |
| Software pipelining (`num_stages`) | Fetching each tile $S-1$ steps of the K loop before it is used, so that loads overlap arithmetic; each stage in flight costs a buffer of shared memory |
| Grouped ordering (`GROUP_M`) | Mapping program ids so that consecutive programs walk down `GROUP_M` rows of tiles before moving right, so that programs running together share more tiles in L2 |
| TF32 | A format with fp32's 8-bit exponent and 10 mantissa bits; fp32 `tl.dot` uses it on NVIDIA tensor cores by default, truncating the inputs |
| `input_precision` | `tl.dot`'s choice for fp32 inputs: `"tf32"` (default on NVIDIA), `"tf32x3"` (three TF32 products), `"ieee"` (no tensor cores), `"bf16x3"`, `"bf16x6"`; ignored by the interpreter |
| Tensor descriptor and TMA | A description of a matrix in global memory (base, shape, strides, block shape) whose loads and stores become whole-tile TMA copies on Hopper and Blackwell, zero-filled past the edges; rows must be 16-byte aligned, which compiled code does not check for strides known only at run time |
| `triton.autotune` | A decorator that, for each new key (argument values and tensor dtypes), runs every configuration through `do_bench`, keeps the fastest and caches it; `prune_configs_by` cuts the list first |
| Split-K | A matmul in which several programs share one output tile, each taking a slice of $K$ and adding its partial tile into $C$ with atomics |
