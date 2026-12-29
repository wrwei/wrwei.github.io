---
title: Glossary
lead: Look up the terms used in the lessons.
---

## The programming model {#part1}

| English | 中文 | Meaning |
|---|---|---|
| Program | 程序 | One running instance of a Triton kernel. In these NVIDIA examples each program runs as one thread block on a streaming multiprocessor, with `num_warps` warps (4 by default). |
| Grid | 网格 | All programs in a launch, indexed along one to three axes. Give the grid dimensions as a tuple or compute them from launch parameters (`meta`). |
| Block (Triton) | 块（Triton） | A tensor processed by one program. The blocks here have a fixed compile-time shape, a power of 2 along each axis, and at most $2^{20}$ elements in total. The compiler decides where to store the values. |
| Offsets | 偏移 | Indices relative to a base pointer, in elements. Adding `pid * BLOCK + tl.arange(0, BLOCK)` to the pointer gives a block of addresses in the vector example. |
| Mask | 掩码 | A Boolean condition on `tl.load` or `tl.store`. A false position skips that memory access. For a masked load, `other=` supplies the result at that position. Without it the value is undefined. |
| Lane | 通道 | In a Triton block, one element position. In a hardware warp, one thread position. A thread can handle several block elements. |
| `tl.constexpr` | `tl.constexpr` | A compile-time value, such as a block size. Changing a kernel argument marked this way selects a different compiled specialisation. |
| Triton interpreter | Triton 解释器 | Set `TRITON_INTERPRET=1` before importing Triton to run programs serially with NumPy on the CPU. The interpreter does no general bounds checking or GPU scheduling. In Triton 3.9.0, direct bf16 addition can operate on the raw bits. |
| Specialisation | 特化 | Compiling variants for different argument properties. Here the launcher can mark 16-byte-aligned pointers and integers divisible by 16, and specialise integer 1 as a constant. |
| `compile_for` | `compile_for` | Course helper for offline compilation targeting `sm_80`, `sm_90`, `sm_100` or `gfx942`. It assumes 16-byte-aligned pointers. `compiled_facts` reads static instruction counts, registers, stack or scratch size and shared memory. |
| Vector load | 向量加载 | One instruction loads several adjacent elements. Examples include NVIDIA’s `ld.global.v4.b32` and AMD’s `global_load_dwordx4`, each loading 16 bytes per active thread. |
| Arithmetic intensity | 算术强度 | FLOPs per byte transferred at a specified memory level. Below the roofline ridge, bandwidth limits throughput in the model. On an H100 SXM at 3.35 TB/s the ridge is about 20 FLOP/byte for ordinary fp32 (67 TFLOP/s) and 295 for dense bf16 tensor-core products (989 TFLOP/s). |
| Roofline time | 屋顶线时间 | An idealised estimate. Take the larger of bytes divided by bandwidth and FLOPs divided by the relevant peak rate. Use the same memory level for the traffic and bandwidth. |
| Fusion | 融合 | Combining operations into one kernel so that intermediate results can stay on chip and avoid a write to global memory followed by a read. |
| Reduction | 归约 | Combining values along an axis or over a whole block. Triton implements `tl.max` and `tl.sum` using `tl.reduce` with a combining function. |
| Row per program | 每个程序一行 | Assigning each matrix row to a program that handles the whole row together or streams it in smaller blocks. |
| Numerically stable softmax | 数值稳定的 softmax | For a nonempty row of finite logits, subtract the maximum before exponentiating. Every argument of the exponential is at most 0, and at least one term equals 1. The denominator is therefore at least 1. |
| `other=` | `other=` | The fill value for masked positions in `tl.load`. Choose it so padding makes no contribution after any transformations. For softmax, −inf preserves the maximum and exponentiates to 0. |
| Safe softmax | 安全 softmax | The three-pass stable softmax of Milakov and Gimelshein (2018). Find the maximum, sum the shifted exponentials, then normalise. Streaming the row takes 3 reads and 1 write per element. |
| Online softmax | 在线 softmax | Find the maximum and normaliser together. When the maximum rises from $m$ to $m'$, multiply the previous sum by $e^{m-m'}$ before adding new terms. Streaming the full output takes 2 reads and 1 write per element. |
| Eager decomposition | eager 分解 | Expressing an operation as separate eager PyTorch operators. Our traffic model counts each materialized intermediate as written and read again by its consumer. |
| 1/rms (`rstd`) | 1/rms | RMSNorm saves the regularised inverse root mean square $r=(\overline{x^2}+\epsilon)^{-1/2}$ for the backward pass, one float32 value per row. LayerNorm saves the mean and $(\sigma^2+\epsilon)^{-1/2}$. |
| Warp shuffle | warp 洗牌 | The PTX instruction `shfl.sync` lets participating lanes in a warp exchange register values without using shared memory. |
| Butterfly reduction | 蝶形归约 | In the full warp example, `shfl.sync.bfly` uses offsets 16, 8, 4, 2 and 1 in turn. At each step lane $i$ combines its value with that of the lane whose index is $i$ XOR the offset. Every lane ends with the result. |
| Cross-warp reduction | 跨线程束归约 | Combining partial results from different warps. In the H100 softmax example each warp writes to shared memory. After a `bar.sync` barrier, further shuffles combine the partials. |
| `ex2.approx.f32` | `ex2.approx.f32` | The PTX approximation to $2^x$. Here Triton lowers float32 `tl.exp` to multiplication by $\log_2 e$ followed by this instruction. The machine code uses `MUFU.EX2`. |
| `redux.sync` | `redux.sync` | A PTX warp reduction in one instruction. Triton 3.9.0 can use it for supported 32-bit integer reductions from `sm_80` onward. On `sm_100` it also uses it for float32 maxima in the softmax example. |
| Triton IR (TTIR) | Triton IR | The first intermediate representation in these builds. It describes the kernel as MLIR operations on whole blocks before assigning elements to threads. |
| Triton GPU IR (TTGIR) | Triton GPU IR | Triton’s GPU-specific representation records tensor layouts and the warp count. Compiler passes here can select tensor-core operations and schedule software pipelines. |
| Layout | 布局 | The mapping between tensor elements and the threads and register positions that hold them, or their locations in shared memory. |
| Blocked layout | 分块布局 | A pattern described by elements per thread, threads per warp, warps per thread block and axis order (`sizePerThread`, `threadsPerWarp`, `warpsPerCTA`, `order`). It repeats to cover larger tensors. |
| MMA layout | MMA 布局 | The layout of tensor-core results. In the examples `#ttg.nvidia_mma` uses version 2 for Ampere’s `mma.sync` and version 3 for Hopper’s `wgmma`. |
| Shared layout | 共享内存布局 | The placement of a tile in shared memory. For example, `swizzled_shared` permutes groups of elements with an exclusive-or to help avoid bank conflicts. |
| PTX | PTX | NVIDIA’s virtual instruction set. LLVM’s NVPTX backend emits PTX, which `ptxas` assembles into machine code. |
| SASS, cubin | SASS，cubin | SASS is NVIDIA GPU machine code. A cubin is a binary that contains it. Inspect the instructions with `cuobjdump -sass` or `nvdisasm`. |
| ptxas | ptxas | NVIDIA’s PTX assembler also allocates registers. In the Triton 3.9.0 wheel tested here, sm_80 uses the CUDA 12.9 assembler and sm_90 and sm_100 use CUDA 13.4’s `ptxas-blackwell`. |
| Predication | 谓词执行 | Making an instruction conditional on a predicate register. In the vector add, PTX uses predicates such as `@%p1` to suppress masked accesses without a branch. |
| Constancy | 恒定性 | The length of an aligned run of equal values that Triton’s axis analysis can guarantee. A mask’s constancy limits the width of the loads it guards. |
| Spill | 溢出 | When registers are scarce, the compiler may move values to local memory. `cuobjdump -res-usage` reports stack frame size as `STACK`. To investigate spills, also inspect the local stores (`STL`) and loads (`LDL`) in SASS. |
| Occupancy | 占用率 | Resident warps per SM divided by the hardware maximum (64 on A100 and H100). The model based on `cuda_occupancy.h` estimates the upper limit from registers, shared memory, warps and blocks. Allocation in units of 256 registers per warp gives 33 and 40 registers per thread the same cost. |
| Wavefront | 波前 | AMD’s counterpart to a warp. A wavefront on the MI300X (gfx942) contains 64 threads. |
| Tile | 分块 | A rectangular part of a matrix. In the basic matmul, a program computes a BM × BN tile of $C$ from BM × BK tiles of $A$ and BK × BN tiles of $B$. |
| K loop | K 循环 | The loop over the shared dimension of a matrix product. Each step loads one tile of $A$ and one of $B$ and adds their product to the accumulator. |
| Accumulator | 累加器 | The running sums for a tile of the output. These examples accumulate in fp32 and convert to the output type at the final store. Register pressure can force some values into local memory. |
| `tl.dot` | `tl.dot` | Triton’s block matrix product. `tl.dot(a, b, acc)` computes $ab+\text{acc}$. The target, shapes, types and precision settings influence whether the compiler uses tensor cores. |
| `mma.sync` | `mma.sync` | A warp-wide matrix multiply-accumulate instruction. In the A100 fp16 example, `cp.async` copies tiles to shared memory and `ldmatrix` loads the operand registers for m16n8k16. |
| `wgmma` | `wgmma` | Hopper’s asynchronous warpgroup matrix multiply-accumulate. In the H100 example a group of four warps issues m64n128k16 using operands in shared memory. |
| `tcgen05.mma` and tensor memory | `tcgen05.mma` 和张量内存 | The B200 example accumulates matrix products in tensor memory. A thread block can address 256 KiB of tensor memory. The kernel allocates space with `tcgen05.alloc` and reads the results with `tcgen05.ld`. |
| Software pipelining (`num_stages`) | 软件流水线 | Overlapping loads for later iterations with current arithmetic. In the aligned pointer examples with $S$ stages, the A100 build buffers $S-1$ pairs of tiles in shared memory and the H100 build buffers $S$. |
| Grouped ordering (`GROUP_M`) | 分组程序顺序 | Assigning consecutive program ids to tiles down a band of up to `GROUP_M` rows before moving right. This can improve L2 reuse. The hardware decides which programs run together. |
| TF32 | TF32 | A tensor-core input format with fp32’s 8 exponent bits and 10 explicit fraction bits. In the A100 and H100 examples, `tl.dot` defaults to TF32 for fp32 inputs and may truncate them without rounding. |
| `input_precision` | `input_precision` | The precision option for fp32 `tl.dot`. Here the NVIDIA backend accepts `"tf32"`, `"tf32x3"` (three products), `"ieee"`, `"bf16x3"` and `"bf16x6"`. The interpreter ignores this option. |
| Tensor descriptor and TMA | 张量描述符和张量内存加速器 | A descriptor records the base address, shape, strides and tile shape. In these Hopper and Blackwell builds the tensor memory accelerator copies whole tiles, zero-fills out-of-bounds loads and discards out-of-bounds stores. The launcher must ensure a 16-byte-aligned base and row stride, with unit column stride. |
| `triton.autotune` | `triton.autotune` | A decorator that caches a configuration by selected arguments and tensor dtypes. On a cache miss, `prune_configs_by` can narrow the list before `do_bench` compares candidates. Reset mutable outputs between trials and initialise them for ordinary calls too. |
| Split-K | Split-K | Several programs compute partial results for one output tile over different parts of $K$. The example uses atomic additions into a zero-initialised fp32 $C$. The order of updates can affect rounding. |

## Kernels for training {#part2}

| English | 中文 | Meaning |
|---|---|---|
| `torch.autograd.Function` | `torch.autograd.Function` | A class with static `forward` and `backward` methods that tells autograd how to differentiate an operation it cannot see into, such as a Triton kernel; called through `.apply` |
| Vector–Jacobian product | 向量-雅可比积 | The incoming gradient times the Jacobian of an operation's outputs with respect to its inputs, computed without forming the Jacobian; what a backward pass returns |
| `ctx.save_for_backward` | `ctx.save_for_backward` | Saves tensors for use in backward and allows autograd to check their version counters. Store metadata such as block sizes directly on `ctx`. |
| `ctx.needs_input_grad` | `ctx.needs_input_grad` | A tuple of booleans, one per input of `forward`, saying which gradients the backward pass must compute; a frozen weight's can be skipped |
| Saved tensors | 保存的张量 | Forward values retained for use during backward. A saved tensor can share storage with an input. Counting both as new allocations overstates the cost. |
| Recomputation | 重计算 | Computing a value again in the backward pass instead of saving it, worth it when the arithmetic costs less than the bytes: $\sigma(a)$ in SwiGLU's backward pass, and the tiles of $P$ that FlashAttention's backward pass rebuilds from the saved log-sum-exp (Module 8) |
| gradcheck | gradcheck | `torch.autograd.gradcheck` compares analytic derivatives with numerical differences. Use double precision and avoid nondifferentiable points. `fast_mode=True` checks projections. |
| Reentrant backward | 可重入的反向传播 | In gradcheck, repeating backward on the same inputs must reproduce the gradient within `nondet_tol`. This check alone says nothing about whether the gradient is correct. |
| Atomic add | 原子加 | `tl.atomic_add` performs an indivisible read, addition and write at one address for participating threads in scope. The order of competing additions can vary. |
| Two-stage reduction | 两阶段归约 | Each program writes partial sums to its own storage. A second pass can add them in a fixed order, avoiding contention on the final output. |
| Contention | 争用 | Many programs adding into one address, whose atomic additions must happen one after another |
| Bitwise reproducible | 逐位可复现 | Identical output bits on repeated runs under fixed conditions. Contending atomic additions of floating-point numbers can change the last bits. |
| Logits | logits | The output layer's $V$ scores per token, $xW^{\top}$ for hidden states $x$; $N\times V$ values for a batch of $N$ tokens |
| Log-sum-exp | log-sum-exp | $\ell=\log\sum_je^{x_j}$, the logarithm of the softmax's normaliser $Z$; a token's cross-entropy is $\ell-x_y$ |
| z-loss | z-loss | $\lambda\ell^2$ added per token, which pulls $\log Z$ towards 0; PaLM used $\lambda=10^{-4}$ |
| Ignore index | 忽略索引 | An integer target such as −100 that excludes the row from the loss and mean denominator. The row receives zero gradient. The example rejects a batch with no valid rows. |
| In-place gradient | 原地梯度 | The forward pass writes the gradient over the logits. Reuse requires exclusive access to disposable logits. Scaling the result in backward can still require temporary memory. |
| Held bytes | 持有的字节 | The example’s `Held` mode follows live storage seen through `TorchDispatchMode`. Its peak includes visible temporaries and can differ from device memory usage, which also reflects workspaces and allocator caching. |
| Fused linear cross-entropy | 融合线性交叉熵 | The output layer and the loss computed together over chunks of tokens, each chunk's logits turned at once into $dx$ and a share of $dW$, so that only one chunk's logits exist |
| Chunk | 词元块 | A run of $c$ consecutive tokens processed together by the fused linear cross-entropy |
| Reference cycle (interpreter) | 解释器中的引用环 | Triton 3.9.0's interpreter keeps a launch's argument storages in a cycle that Python frees only when its cycle collector runs |
| `target_nll` | `target_nll` | Liger’s loss calculation excludes the target from the exponential sum, then evaluates $\operatorname{softplus}(\log d_{\neq y}+m-x_y)$. This reduces cancellation for confident predictions. |
| FlashAttention | FlashAttention | Tiled attention with an online softmax. In exact arithmetic it gives the same result as dense attention under the same mask, without materialising the $T\times T$ score and probability matrices in HBM. |
| Output accumulator | 输出累加器 | $\tilde o=\sum_j e^{s_j-m}v_j$ per query, held in registers, multiplied by $e^{m-m'}$ when the running maximum rises and divided by $\ell$ after the last block |
| Rescale factor | 重新缩放因子 | $e^{m_{\rm old}-m_{\rm new}}$ rescales both $\ell$ and $\tilde o$. It is zero on the first block with a finite score. Skip earlier fully masked blocks to avoid $-\infty-(-\infty)$. |
| Deferred normalisation | 推迟归一化 | FlashAttention-2's division by $\ell$ once after the loop, where FlashAttention-1 divides after every block: $T_c$ times fewer divisions over $T_c$ key blocks |
| Saved log-sum-exp | 保存的 log-sum-exp | $L=m+\ln\ell$, one fp32 number per query, which the forward pass stores so that the backward pass can rebuild each tile of probabilities as $e^{S-L}$ |
| Query block | 查询块 | Up to BM queries of one head assigned to one program. For batch size $B$ and $H$ heads the example uses the grid $(\lceil T/\text{BM}\rceil,BH)$. |
| Causal block skipping | 因果块跳过 | A causal query block stops after the key block containing its last query. Tiles wholly in the future can be skipped. |
| Diagonal block | 对角块 | A key block that overlaps a program's queries; the only kind that needs the causal mask applied score by score |
| Split-Q | Split-Q | FlashAttention-2's division of a program's query rows among its warps, so that no warp needs another's partial results; Triton's compiled layout does the same (`warpsPerCTA = [4, 1]` at 4 warps) |
| Grouped-query attention in a kernel | kernel 中的分组查询注意力 | $g=H/H_{kv}$ query heads read the same key-value head, found by index; no copies of $K$ and $V$ are made |
| Head width as a constexpr | 作为 constexpr 的头宽度 | The example fixes $D$ at compile time and requires a power of two of at least 16. The hardware and compiler may impose other limits for specific operand types. |
| Compulsory traffic | 必需流量 | The bytes a kernel cannot avoid: for attention's forward pass, $Q$, $K$ and $V$ read and $O$ written once, and the log-sum-exp |
| Requested traffic | 请求的流量 | The bytes a kernel asks of global memory, re-reads included; how many reach HBM depends on the L2 cache |
| Base-2 softmax | 以 2 为底的 softmax | Scaling scores by $\log_2 e$ lets the kernel compute exponentials with `ex2.approx` on NVIDIA GPUs. Use the same base for stored log-sum-exp values and reconstruction. |
| $D$ (delta) | $D$ | $D_i=\mathrm{rowsum}(dO\circ O)_i$, the term the softmax's gradient subtracts; computed by a small preprocessing kernel, so no pass over the keys is needed to form $dS$ |
| dK/dV kernel | dK/dV kernel | One program owns a key block for one key-value head. It accumulates $dK_j$ and $dV_j$ over contributing query blocks and all query heads in the group. |
| Second pass for $dQ$ | 计算 $dQ$ 的第二遍 | A separate program for each query block recomputes $S$, $P$ and $dP$ to accumulate $dQ_i$ locally. This costs seven matrix products per tile pair in total and avoids competing writes. |
| Atomic accumulation of $dQ$ | $dQ$ 的原子累加 | Each dK/dV program adds a contribution to $dQ$ using atomics. The five-product algorithm saves two products per tile pair but the accumulation order can vary. |
| GQA gradient sum | GQA 梯度求和 | $dK$ and $dV$ of a shared key-value head add up the contributions of its `group` query heads; looped inside one dK/dV program, it needs no atomics but gives `group` times fewer programs |
| Document mask | 文档掩码 | A packed row can hold several documents. A causal document mask lets a token attend to itself and earlier tokens of its own document. |
| Spans | 跨度 | For each token, the position of its document's first token and one past its last; with documents as runs of tokens they give the mask and the range of blocks a program must visit |
| Block skipping for documents and windows | 文档和窗口的块跳过 | Use the allowed interval of keys to restrict a query block’s loop. Tiles that straddle an interval boundary still need elementwise masking. |
| BlockMask | BlockMask | PyTorch FlexAttention's record of which tiles (128 × 128 by default) of a mask are empty, partial (masked inside) or full (computed without the mask) |
| Sliding-window attention | 滑动窗口注意力 | Each query sees only the last $W$ keys up to itself; the cost grows as $TW$ instead of $T^2$, with a bound on the loop at both ends |
| Fused RoPE | 融合 RoPE | Turning $q$ and $k$ by their positions' angles as the attention kernels load them, and turning $dq$ and $dk$ back before storing, instead of separate passes over memory |
| Spill placement | 溢出位置 | Local-memory instructions such as `STL` and `LDL` can indicate spills. Inspect their operands and position in loops to estimate repeated work, then profile on the device. |

## Kernels in production {#part3}

| English | 中文 | Meaning |
|---|---|---|
| Stream | 流 | An ordered queue of GPU work. Host launches are normally asynchronous. Different streams can overlap when dependencies permit. |
| CUDA event | CUDA 事件 | Record two timing events on one stream and wait for the second. `start.elapsed_time(end)` gives elapsed milliseconds on the device timeline, including gaps. |
| `triton.testing.do_bench` | `triton.testing.do_bench` | Triton's timer: one untimed call (which compiles), an estimate from five flushed runs, warm-up and timed runs sized in milliseconds, an L2 flush before each timed run; returns the mean by default, or quantiles |
| L2 flush | L2 清空 | Triton 3.9.0’s `do_bench` zeros a 256 MiB buffer to displace cached data before timing. Eviction depends on the device. A model can have different reuse patterns. |
| Hot and cold | 热与冷 | A hot benchmark repeats a kernel on tensors still in L2; a cold one evicts them first; an NVFP4 decoding GEMM on a B200 took 7.09 µs hot and 12.64 µs streaming from HBM (Li and others, 2026) |
| `do_bench_cudagraph` | `do_bench_cudagraph` | Times batches of calls replayed from a CUDA graph. This amortises launch overhead. It does not flush L2 between calls. |
| Launch-bound timing | 受限于启动的计时 | A gap between a start event and a short kernel can inflate the time attributed to the kernel when the host cannot submit work fast enough. |
| Achieved bandwidth, achieved FLOP/s | 达到的带宽，达到的 FLOP/s | Divide modelled bytes or FLOPs by elapsed time. Effective bandwidth based on compulsory bytes can differ from HBM bandwidth measured with hardware counters. |
| Proton | Proton | Triton's profiler (`triton.profiler`): kernel times under named scopes, achieved bandwidth and FLOP/s from attached metrics, `util`, and program-counter sampling with stall reasons; `proton` and `proton-viewer` on the command line |
| Stall reason | 停顿原因 | Why a sampled warp could not issue an instruction (`stalled_long_scoreboard`, `stalled_barrier`, ...), counted per source line by Proton's `pcsampling` mode or Nsight Compute |
| Nsight Compute (`ncu`) | Nsight Compute | NVIDIA's kernel profiler: hardware counters for chosen launches, throughput against peaks, cache hit rates, achieved occupancy and stall reasons by source line |
| Clock locking | 锁定时钟 | Restricting clocks to reduce timing variation. `nvidia-smi --lock-gpu-clocks` concerns the GPU core clock. The memory clock is controlled separately. |
| Autotuner caches | 自动调优器的缓存 | In memory: the chosen configuration per key (key arguments and tensor dtypes) for the process; on disk, with `cache_results=True` or `TRITON_CACHE_AUTOTUNING=1`, the timings in `TRITON_CACHE_DIR` |
| Graph break | 图中断 | Where Dynamo stops recording, runs a piece of code in ordinary Python and starts a new graph; operations on either side cannot be fused, and `fullgraph=True` fails |
| Guard | 守卫 | A condition such as a shape or dtype check on a cached graph. When a guard fails, another graph may match. Otherwise the system may compile again or fall back to eager execution. |
| FakeTensor | fake 张量 | A tensor with a shape, dtype, strides and device but no data; Dynamo, AOTAutograd and Inductor trace with them, so a kernel launch cannot run on them |
| Custom operator | 自定义算子 | `torch.library.custom_op` registers an operation under a name such as `namespace::name`. Here `torch.compile` treats it as an opaque call. The implementation determines which devices it supports. |
| Schema | schema | An operator's signature, inferred from type hints, such as `(Tensor x, Tensor weight, float eps) -> (Tensor, Tensor)`; `Tensor(a!)` marks an argument the operator writes |
| `mutates_args` | `mutates_args` | The arguments an operator writes into; it must be exact, and an operator that mutates its inputs cannot register an autograd formula |
| Fake implementation | fake 实现 | The function registered with `register_fake`: gives the outputs' sizes, dtypes, strides and device from the inputs', without data, with sizes that may be symbolic |
| `register_autograd` | `register_autograd` | Gives a custom operator a backward function and a `setup_context` that saves what the backward needs from the inputs and outputs; both must be traceable |
| `torch.library.opcheck` | `torch.library.opcheck` | Checks registration, autograd integration, fake outputs and dynamic compilation on sample inputs. Verify gradients separately against a reference or with `gradcheck`. |
| `triton_op` and `wrap_triton` | `triton_op` 和 `wrap_triton` | `triton_op` exposes an operator body to `torch.compile`. Use `wrap_triton` to make kernel calls traceable. Execution requires an implementation for the selected device. |
| Layout constraint | 布局约束 | The strides Inductor must give an operator's inputs: exactly eager mode's by default for custom operators, contiguous with `torch.Tag.needs_contiguous_strides`, eager mode's order for Triton kernels |
| Recompilation | 重新编译 | Producing another graph when a call matches no cached version. In this PyTorch 2.16 experiment `recompile_limit` is 8, including the first graph. |
| SymInt | SymInt | A symbolic integer such as a size in a graph that handles multiple shapes. Guards and constraints limit its values. |
| Persistent reduction | 持久化归约 | An Inductor kernel that keeps a reduction’s working set in one block. In this build the `triton_per_` prefix identifies these kernels. The choice depends on compiler heuristics. |
| E4M3 and E5M2 | E4M3 和 E5M2 | The two FP8 formats: 3 mantissa bits and a largest value of 448 (PyTorch's `torch.float8_e4m3fn`, Triton's `fp8e4nv`), or 2 bits and 57,344 (`torch.float8_e5m2`, `fp8e5`); Micikevicius and others (2022) recommend E4M3 for weights and activations and E5M2 for gradients |
| Quantisation scale | 量化缩放因子 | Encode a group as $\mathrm{fp8}(x/s)$ with a positive scale $s$ and multiply by that scale on reconstruction. The example uses scale 1 for an all-zero group. |
| Per-tensor, per-row and blockwise scaling | 按张量、按行和按块缩放 | One scale for a whole tensor, one per row (or column), or one per block, such as DeepSeek-V3's 1 × 128 tiles of activations and 128 × 128 blocks of weights; only scales constant along $K$ can multiply a matmul's accumulator after the K loop |
| Subnormal | 次正规数 | A nonzero representable value with magnitude below the smallest positive normal value ($2^{-6}$ in E4M3). With ties to even, half the smallest positive subnormal rounds to zero. |
| Massive activation | 巨量激活 | One of a handful of activations thousands of times larger than the rest (2,622 against a median magnitude of 0.2 in a hidden state of LLaMA2-7B, Sun and others, 2024); it sets any scale it shares |
| MX formats (microscaling) | MX 格式（微缩放） | MXFP8, MXFP6 and MXFP4: blocks of 32 elements in FP8, FP6 or FP4 sharing one E8M0 scale (Rouhani and others, 2023); Blackwell's tensor cores apply the scales in hardware |
| E8M0 | E8M0 | In `torch.float8_e8m0fnu`, bytes $0\le s\le254$ represent $2^{s-127}$. Byte 255 encodes NaN. There is no zero scale. |
| `tl.dot_scaled` | `tl.dot_scaled` | Triton's product of MX operands, with formats `"e2m1"`, `"e4m3"`, `"e5m2"`, `"bf16"`, `"fp16"` (no FP6 in 3.9.0) and `uint8` scales of shape $[M,K/32]$ and $[N,K/32]$; `tcgen05.mma` with `.block_scale.block32` on a B200, upcast to bf16 on an H100 |
| `max_num_imprecise_acc` | `max_num_imprecise_acc` | In the `sm_90` FP8 example this `tl.dot` option limits how far along $K$ the tensor cores accumulate before a partial sum is promoted to fp32 registers. The default $2^{30}$ exceeds the tested sizes. |
| K-major | K 主序 | Stored with $K$ contiguous; FP8 `wgmma` accepts only K-major operands in shared memory, so a $K\times N$ operand costs an H100 build an in-kernel transpose, while $N\times K$ (as `nn.Linear` stores its weight) does not |
| `cvt.rn.satfinite` | `cvt.rn.satfinite` | The PTX conversion an H100 build uses for fp32 to FP8: round to nearest, saturating to finite values; the interpreter's conversion does neither correctly |
| `tl.math.div_rn` | `tl.math.div_rn` | The tested NVIDIA build uses `div.rn.f32` for round-to-nearest division and `div.full.f32` for ordinary fp32 division. Matching the division rule removes one source of numerical differences. |
| `min_dot_size` | `min_dot_size` | The NVIDIA backend's smallest $K$ for a compiled `tl.dot`: 32 for FP8, 16 for 16-bit types, 8 for fp32, 4 for fp64; the interpreter accepts 1 |
| Backward operator | 反向算子 | The backward kernel registered as a second custom operator and called from the formula given to `register_autograd`, so that AOTAutograd can trace the backward pass with fake tensors |
| Autocast rule | 自动混合精度规则 | `torch.library.register_autocast(op, device, dtype)`: inside an autocast region, the operator's floating-point inputs are cast to `dtype` before it runs, as autocast does for its listed operations |
| `use_triton` switch | `use_triton` 开关 | The capstone's field in `GPTConfig` that replaces RMSNorm, SwiGLU's activation, attention and the loss with the series' kernels while keeping every parameter's name, so checkpoints load into either version |
| Fusion wall | 融合墙 | Inductor treats the custom operator as an external call here. It can fuse neighbouring operations with each other but cannot move them into that kernel. |
| Mix-order reduction | 混合顺序归约 | Inductor's fusion of reductions of one tensor along different dimensions into one kernel, such as a norm's per-row and per-column sums in its backward pass; on by default in PyTorch 2.16 |
| Eager, compiled and Triton versions | eager、编译后和 Triton 版本 | The three ways the capstone's step is accounted for: PyTorch's operators as dispatched; Inductor's fused kernels at best; and the series' kernels as custom operators with Inductor fusing what lies between them |
| Layout copy | 布局复制 | A copy between storage layouts. The capstone’s accounting includes three per layer for its attention implementation, covering $V$, $dO$ and the return of $dV$ to the original layout. |
| Fallback path | 回退路径 | The PyTorch implementation kept one flag away (`USE_TRITON=0`), loading the same checkpoints, so a run can resume without the kernels |
