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

## Kernels for training {#part2}

| Term | Meaning |
|---|---|
| `torch.autograd.Function` | A class with static `forward` and `backward` methods that tells autograd how to differentiate an operation it cannot see into, such as a Triton kernel; called through `.apply` |
| Vector–Jacobian product | The incoming gradient times the Jacobian of an operation's outputs with respect to its inputs, computed without forming the Jacobian; what a backward pass returns |
| `ctx.save_for_backward` | Keeps tensors from the forward pass for the backward pass; autograd checks that they were not changed in place, and saved-tensor hooks see them. Anything that is not a tensor goes on `ctx` as an attribute |
| `ctx.needs_input_grad` | A tuple of booleans, one per input of `forward`, saying which gradients the backward pass must compute; a frozen weight's can be skipped |
| Saved tensors | What the forward pass keeps for the backward pass: written to memory, held until the backward pass and read back |
| Recomputation | Computing a value again in the backward pass instead of saving it, worth it when the arithmetic costs less than the bytes: $\sigma(a)$ in SwiGLU's backward pass, and the tiles of $P$ that FlashAttention's backward pass rebuilds from the saved log-sum-exp (Module 8) |
| gradcheck | `torch.autograd.gradcheck`: compares the Jacobian from the backward pass, row by row, with central differences, column by column, entry by entry, in float64 (the difference's own error is $O(h^2)$, but rounding swamps it in float32); `fast_mode=True` compares one random projection |
| Reentrant backward | A backward pass that gives identical results when run twice on the same inputs; gradcheck requires it unless given `nondet_tol` |
| Atomic add | `tl.atomic_add`: a read-modify-write of memory that no other program's update can interleave; no addition is lost, but on a GPU their order varies from run to run |
| Two-stage reduction | Each program writes a row of partial sums; a second pass adds them in an order the code fixes, so every run on one GPU gives the same bits |
| Contention | Many programs adding into one address, whose atomic additions must happen one after another |
| Bitwise reproducible | Giving the same bits on every run with the same hardware and software; a GPU kernel that sums with atomics is not |
| Logits | The output layer's $V$ scores per token, $xW^{\top}$ for hidden states $x$; $N\times V$ values for a batch of $N$ tokens |
| Log-sum-exp | $\ell=\log\sum_je^{x_j}$, the logarithm of the softmax's normaliser $Z$; a token's cross-entropy is $\ell-x_y$ |
| z-loss | $\lambda\ell^2$ added per token, which pulls $\log Z$ towards 0; PaLM used $\lambda=10^{-4}$ |
| Ignore index | A target value, −100 by PyTorch's convention, whose token adds no loss and gets a zero gradient; the mean is over the other tokens |
| In-place gradient | The loss's gradient written over the logits in the forward pass, so that the backward pass allocates nothing; safe only when nothing else needs the logits |
| Held bytes | The memory of the tensors alive at a moment; at the peak it includes temporaries, unlike the saved tensors, which are only what autograd keeps for the backward pass. The lesson's `Held`, a `TorchDispatchMode`, follows every storage an operator returns until it is freed and keeps the running total and its peak |
| Fused linear cross-entropy | The output layer and the loss computed together over chunks of tokens, each chunk's logits turned at once into $dx$ and a share of $dW$, so that only one chunk's logits exist |
| Chunk | A run of $c$ consecutive tokens processed together by the fused linear cross-entropy |
| Reference cycle (interpreter) | Triton 3.9.0's interpreter keeps a launch's argument storages in a cycle that Python frees only when its cycle collector runs |
| `target_nll` | Liger's per-token loss written as $\operatorname{softplus}(\log d_{\neq y}+m-x_y)$ from the sum without the target's term, exact when $p_y$ rounds to 1 |
| FlashAttention | Exact attention that streams blocks of keys and values past a block of queries with the online softmax, so the $T\times T$ scores and probabilities are never written to memory (Dao and others, 2022; Dao, 2023) |
| Output accumulator | $\tilde o=\sum_j e^{s_j-m}v_j$ per query, held in registers, multiplied by $e^{m-m'}$ when the running maximum rises and divided by $\ell$ after the last block |
| Rescale factor | $e^{m_{\rm old}-m_{\rm new}}\le1$, applied to $\ell$ and $\tilde o$ when a block raises a row's maximum; 0 on the first block, where $m_{\rm old}=-\infty$ |
| Deferred normalisation | FlashAttention-2's division by $\ell$ once after the loop, where FlashAttention-1 divides after every block: $T_c$ times fewer divisions over $T_c$ key blocks |
| Saved log-sum-exp | $L=m+\ln\ell$, one fp32 number per query, which the forward pass stores so that the backward pass can rebuild each tile of probabilities as $e^{S-L}$ |
| Query block | The BM queries of one head that one program handles; the forward grid is $(\lceil T/\text{BM}\rceil, BH)$ |
| Causal block skipping | Ending a program's loop over key blocks at the block holding its last query, so the tiles above the diagonal are never computed |
| Diagonal block | A key block that overlaps a program's queries; the only kind that needs the causal mask applied score by score |
| Split-Q | FlashAttention-2's division of a program's query rows among its warps, so that no warp needs another's partial results; Triton's compiled layout does the same (`warpsPerCTA = [4, 1]` at 4 warps) |
| Grouped-query attention in a kernel | $g=H/H_{kv}$ query heads read the same key-value head, found by index; no copies of $K$ and $V$ are made |
| Head width as a constexpr | $D$ fixed at compile time, a power of two, at least 16 for 16-bit `tl.dot` in Triton 3.9.0 (8 for fp32); the accumulator is a BM × D block in registers |
| Compulsory traffic | The bytes a kernel cannot avoid: for attention's forward pass, $Q$, $K$ and $V$ read and $O$ written once, and the log-sum-exp |
| Requested traffic | The bytes a kernel asks of global memory, re-reads included; how many reach HBM depends on the L2 cache |
| Base-2 softmax | Scores multiplied by $\log_2e$ together with $1/\sqrt{d_h}$, so that each exponential is one `ex2.approx`; the maximum and sum are then kept in base 2 |
| $D$ (delta) | $D_i=\mathrm{rowsum}(dO\circ O)_i$, the term the softmax's gradient subtracts; computed by a small preprocessing kernel, so no pass over the keys is needed to form $dS$ |
| dK/dV kernel | The backward kernel with one program per block of keys of a key-value head, which walks over every block of queries and keeps $dK_j$ and $dV_j$ in registers until the end (FlashAttention-2's Algorithm 2) |
| Second pass for $dQ$ | A program per block of queries that recomputes $S$, $P$ and $dP$ and keeps $dQ_i$ in registers: deterministic, at 7 matrix products per tile pair instead of 5; with it, or with an ordered accumulation such as FlexAttention's precomputed write order (`compute_dq_write_order`), the gradients repeat bit for bit |
| Atomic accumulation of $dQ$ | Each dK/dV program adding its contribution into $dQ$ in memory with atomic additions, as FlashAttention-2 and -3 do; no extra products, but the order of the additions, and so the last bits, change from run to run |
| GQA gradient sum | $dK$ and $dV$ of a shared key-value head add up the contributions of its `group` query heads; looped inside one dK/dV program, it needs no atomics but gives `group` times fewer programs |
| Document mask | A block-diagonal causal mask for documents packed into one row: a token attends only to the earlier tokens of its own document |
| Spans | For each token, the position of its document's first token and one past its last; with documents as runs of tokens they give the mask and the range of blocks a program must visit |
| Block skipping for documents and windows | Starting and ending a program's loop, beyond Module 7's causal skipping, at the first and last block that the queries' spans and window allow, so empty tiles are never loaded; a tile with one visible pair is still computed whole |
| BlockMask | PyTorch FlexAttention's record of which tiles (128 × 128 by default) of a mask are empty, partial (masked inside) or full (computed without the mask) |
| Sliding-window attention | Each query sees only the last $W$ keys up to itself; the cost grows as $TW$ instead of $T^2$, with a bound on the loop at both ends |
| Fused RoPE | Turning $q$ and $k$ by their positions' angles as the attention kernels load them, and turning $dq$ and $dk$ back before storing, instead of separate passes over memory |
| Spill placement | Where the spill instructions (`STL`, `LDL`) of compiled code sit: before or after the loops they cost little, inside the innermost loop they are paid on every pass |

## Kernels in production {#part3}

| Term | Meaning |
|---|---|
| Stream | A GPU's queue of work; a launch adds a kernel to it and returns before the kernel runs |
| CUDA event | A marker recorded in a stream and stamped with the GPU's time when reached; `start.elapsed_time(end)` gives the milliseconds between two, with no host clock involved |
| `triton.testing.do_bench` | Triton's timer: one untimed call (which compiles), an estimate from five flushed runs, warm-up and timed runs sized in milliseconds, an L2 flush before each timed run; returns the mean by default, or quantiles |
| L2 flush | Zeroing a buffer larger than the L2 (256 MiB in `do_bench`) before a timed run, so that the kernel's tensors come from HBM as they would inside a model |
| Hot and cold | A hot benchmark repeats a kernel on tensors still in L2; a cold one evicts them first; an NVFP4 decoding GEMM on a B200 took 7.09 µs hot and 12.64 µs streaming from HBM (Li and others, 2026) |
| `do_bench_cudagraph` | Times calls captured in one CUDA graph and replayed ten times, so no launch is timed; it does not flush the L2 |
| Launch-bound timing | A per-call event pair that measures the host's launch because the kernel is shorter than it; `do_bench` (Triton 3.7.1, the same code as 3.9.0) read about 84 µs for 4 to 37 µs products on a B200 (Li and others, 2026) |
| Achieved bandwidth, achieved FLOP/s | The compulsory bytes, or the FLOPs, of a kernel divided by its measured time |
| Proton | Triton's profiler (`triton.profiler`): kernel times under named scopes, achieved bandwidth and FLOP/s from attached metrics, `util`, and program-counter sampling with stall reasons; `proton` and `proton-viewer` on the command line |
| Stall reason | Why a sampled warp could not issue an instruction (`stalled_long_scoreboard`, `stalled_barrier`, ...), counted per source line by Proton's `pcsampling` mode or Nsight Compute |
| Nsight Compute (`ncu`) | NVIDIA's kernel profiler: hardware counters for chosen launches, throughput against peaks, cache hit rates, achieved occupancy and stall reasons by source line |
| Clock locking | Fixing the SM and memory clocks (`nvidia-smi --lock-gpu-clocks`, `set_gpu_clock` in `triton.testing`) for reproducible timings; peak FLOP/s scales with the clock |
| Autotuner caches | In memory: the chosen configuration per key (key arguments and tensor dtypes) for the process; on disk, with `cache_results=True` or `TRITON_CACHE_AUTOTUNING=1`, the timings in `TRITON_CACHE_DIR` |
| Graph break | Where Dynamo stops recording, runs a piece of code in ordinary Python and starts a new graph; operations on either side cannot be fused, and `fullgraph=True` fails |
| Guard | A condition on an input, such as a tensor's size or dtype, that Dynamo checks before reusing a compiled graph; a failed guard means a recompilation |
| FakeTensor | A tensor with a shape, dtype, strides and device but no data; Dynamo, AOTAutograd and Inductor trace with them, so a kernel launch cannot run on them |
| Custom operator | A function registered with `torch.library.custom_op` as "namespace::name"; `torch.compile` records it as one opaque node, and it works on any device |
| Schema | An operator's signature, inferred from type hints, such as `(Tensor x, Tensor weight, float eps) -> (Tensor, Tensor)`; `Tensor(a!)` marks an argument the operator writes |
| `mutates_args` | The arguments an operator writes into; it must be exact, and an operator that mutates its inputs cannot register an autograd formula |
| Fake implementation | The function registered with `register_fake`: gives the outputs' sizes, dtypes, strides and device from the inputs', without data, with sizes that may be symbolic |
| `register_autograd` | Gives a custom operator a backward function and a `setup_context` that saves what the backward needs from the inputs and outputs; both must be traceable |
| `torch.library.opcheck` | Tests an operator's registration in four ways: its schema, its autograd registration, its fake against the real outputs, and eager against compiled with dynamic shapes |
| `triton_op` and `wrap_triton` | A custom operator whose body, PyTorch operations and Triton launches wrapped in `wrap_triton`, `torch.compile` traces, so that Inductor sees and compiles the kernels; it compiles only on a GPU |
| Layout constraint | The strides Inductor must give an operator's inputs: exactly eager mode's by default for custom operators, contiguous with `torch.Tag.needs_contiguous_strides`, eager mode's order for Triton kernels |
| Recompilation | Compiling a function again because a call failed its guards, for example with a new size; at most `recompile_limit` times, 8 in PyTorch 2.16 |
| SymInt | A symbolic size, standing for every value a dimension takes in a graph compiled for many sizes; the fake implementation receives sizes in this form |
| Persistent reduction | An Inductor kernel that holds a whole row in one block, chosen for a reduction along the last axis of at most 1,024 elements; its name starts `triton_per_` |
| E4M3 and E5M2 | The two FP8 formats: 3 mantissa bits and a largest value of 448 (PyTorch's `torch.float8_e4m3fn`, Triton's `fp8e4nv`), or 2 bits and 57,344 (`torch.float8_e5m2`, `fp8e5`); Micikevicius and others (2022) recommend E4M3 for weights and activations and E5M2 for gradients |
| Quantisation scale | The number $s$ a low-precision tensor is multiplied by to mean its values: stored as $\mathrm{fp8}(x/s)$, usually with $s$ set so that the largest value lands on the format's largest |
| Per-tensor, per-row and blockwise scaling | One scale for a whole tensor, one per row (or column), or one per block, such as DeepSeek-V3's 1 × 128 tiles of activations and 128 × 128 blocks of weights; only scales constant along $K$ can multiply a matmul's accumulator after the K loop |
| Subnormal | A number below a format's smallest normal value ($2^{-6}$ in E4M3), held with fewer significant bits; values that a scale pushes there lose precision, and below half the smallest subnormal they become zero |
| Massive activation | One of a handful of activations thousands of times larger than the rest (2,622 against a median magnitude of 0.2 in a hidden state of LLaMA2-7B, Sun and others, 2024); it sets any scale it shares |
| MX formats (microscaling) | MXFP8, MXFP6 and MXFP4: blocks of 32 elements in FP8, FP6 or FP4 sharing one E8M0 scale (Rouhani and others, 2023); Blackwell's tensor cores apply the scales in hardware |
| E8M0 | An 8-bit scale format with only an exponent: the byte $s$ means $2^{s-127}$ (`torch.float8_e8m0fnu`) |
| `tl.dot_scaled` | Triton's product of MX operands, with formats `"e2m1"`, `"e4m3"`, `"e5m2"`, `"bf16"`, `"fp16"` (no FP6 in 3.9.0) and `uint8` scales of shape $[M,K/32]$ and $[N,K/32]$; `tcgen05.mma` with `.block_scale.block32` on a B200, upcast to bf16 on an H100 |
| `max_num_imprecise_acc` | `tl.dot`'s bound, for FP8 on `sm_90` only, on how far along $K$ the tensor cores accumulate before the partial sum is added in fp32 registers; Triton 3.9.0's default there is $2^{30}$, never |
| K-major | Stored with $K$ contiguous; FP8 `wgmma` accepts only K-major operands in shared memory, so a $K\times N$ operand costs an H100 build an in-kernel transpose, while $N\times K$ (as `nn.Linear` stores its weight) does not |
| `cvt.rn.satfinite` | The PTX conversion an H100 build uses for fp32 to FP8: round to nearest, saturating to finite values; the interpreter's conversion does neither correctly |
| `tl.math.div_rn` | Division with IEEE round-to-nearest (`div.rn.f32`); Triton's `/` on fp32 compiles to `div.full.f32` instead, so bit-for-bit tests on a GPU need `div_rn` |
| `min_dot_size` | The NVIDIA backend's smallest $K$ for a compiled `tl.dot`: 32 for FP8, 16 for 16-bit types, 8 for fp32, 4 for fp64; the interpreter accepts 1 |
| Backward operator | The backward kernel registered as a second custom operator and called from the formula given to `register_autograd`, so that AOTAutograd can trace the backward pass with fake tensors |
| Autocast rule | `torch.library.register_autocast(op, device, dtype)`: inside an autocast region, the operator's floating-point inputs are cast to `dtype` before it runs, as autocast does for its listed operations |
| `use_triton` switch | The capstone's field in `GPTConfig` that replaces RMSNorm, SwiGLU's activation, attention and the loss with the series' kernels while keeping every parameter's name, so checkpoints load into either version |
| Fusion wall | The boundary a custom operator puts in a compiled graph: Inductor runs it as an external kernel and fuses nothing across it, so neighbouring additions and casts become kernels of their own |
| Mix-order reduction | Inductor's fusion of reductions of one tensor along different dimensions into one kernel, such as a norm's per-row and per-column sums in its backward pass; on by default in PyTorch 2.16 |
| Eager, compiled and Triton versions | The three ways the capstone's step is accounted for: PyTorch's operators as dispatched; Inductor's fused kernels at best; and the series' kernels as custom operators with Inductor fusing what lies between them |
| Layout copy | A copy a kernel forces when it takes or returns only contiguous tensors; the library's attention needs three per layer of the 124M model, of $V$, of $dO$ and of $dV$ back into $V$'s layout, which PyTorch's fused attention avoids by reading strided inputs and returning each gradient in its input's layout |
| Fallback path | The PyTorch implementation kept one flag away (`USE_TRITON=0`), loading the same checkpoints, so a run can resume without the kernels |
