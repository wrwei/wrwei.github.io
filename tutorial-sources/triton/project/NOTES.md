# GPU Kernels with Triton: notes on the kernel library

Measured 27 December 2026 on the same machine as Pretraining in Practice: a 4-core Intel Xeon VM (AVX-512, AMX),
15 GB RAM, Linux 6.18, **no GPU**. Kernels run in Triton's interpreter; GPU code is compiled but never run.
Interpreter timings vary by about ±30% from run to run; treat them as guides.

## Reproducing the checks

See [the course README](../README.md) for a second environment using Linux arm64 and Python 3.12.
The timing tables below describe the original Intel run. Compare results with numerical tolerances.
The CPU math libraries can change the last few bits, the entry with the largest error and the number
of entries that change when summands are reordered.

The library in `kernels.py` follows the lesson order. Run `python3 -sB test_kernels.py --all-targets`
for interpreter tests and offline builds for sm_80, sm_90 and gfx942. Use `--quick` to omit the
compiled-code section or `--bench` for additional CPU measurements at lesson sizes.

The launchers check shapes and devices before computing pointer offsets. The loss rejects invalid
targets and empty means before writing the logits. It multiplies fp16 gradients by the upstream scale
in fp32 to avoid overflowing a scale of 65,536. The attention kernels preserve int64 document IDs.
The tests cover short normalisation vectors, overlapping rows, strided tensors, wide IDs, ignored
targets and large loss scales.

The legacy field `spill_bytes` records the per-thread stack frame on NVIDIA and the reported scratch
size on AMD. Neither measures dynamic spill traffic. Use the disassembly to locate local accesses and a
hardware profiler to count transactions.

## Versions and sources

- Python 3.11.18, PyTorch 2.16.0+cpu, **Triton 3.9.0**, NumPy 2.4.6 with OpenBLAS 0.3.31 (scipy-openblas).
  Triton's wheel ships `ptxas` from CUDA 12.9 (used for sm_80), `ptxas-blackwell` from CUDA 13.4 (sm_90 and later),
  and `cuobjdump` and `nvdisasm` from CUDA 13.1 (`triton/backends/nvidia/bin/`).
- **Triton** at tag `v3.9.0`, commit `b7ddcf86c095de79527ba3098503e73158bb94bd` (shallow clone): tutorials
  `01-vector-add.py`, `02-fused-softmax.py`, `03-matrix-multiplication.py`, `05-layer-norm.py`,
  `06-fused-attention.py`, and `python/triton/runtime/interpreter.py` for the bugs below. The installed wheel's
  `interpreter.py`, `jit.py`, `standard.py`, `knobs.py`, `_utils.py` and `compiler.py` are byte-identical to the tag.
- **Triton main** at `7b35e54aea340b84b74a02c2cbf010e385bea89e` (25 December 2026), `interpreter.py` only, read (not
  run) to see which interpreter bugs are fixed upstream (see Bugs).
- **Liger Kernel** main at `b8acbbef029e0ee1de00a2b04c4c858d924387cf` (v0.8.7, 16 December 2026):
  `src/liger_kernel/ops/cross_entropy.py` (`liger_cross_entropy_kernel`), `fused_linear_cross_entropy.py`
  (`fused_linear_cross_entropy_forward`, the chunk rule and the backward that only rescales), `rms_norm.py`
  (`_rms_norm_backward_kernel`, rows per program and partial dW).
- A parallel prototype agent's findings (`scratchpad/triton/p3/FINDINGS.md`, 27 December 2026) agree with everything
  below that both of us measured; where a fact here rests only on its measurements, it says so.

## How one script both runs and compiles a kernel

This was the hardest part to get right, and every lesson depends on it.

- **`TRITON_INTERPRET=1` must be in the environment before `import triton`.** Triton's own library functions written
  in Triton (33 functions in `tl`: `tl.sum`, `tl.max`, `tl.min`, `tl.zeros`, `tl.cdiv`, `tl.sigmoid`, `tl.softmax`,
  `tl.argmax`, ...) are wrapped by `@jit` when `triton.language` is imported. Imported without the variable and switched on later
  with `triton.knobs.runtime.interpret = True` (the pattern the plan's probe used), a kernel that calls any of them
  fails in the interpreter with `RuntimeError("Cannot call @triton.jit'd outside of the scope of a kernel")`. The
  plan's probes passed only because their kernels used none of them.
- **But then the compiler cannot run in that process.** With the variable set at import, `triton.compile` fails:
  before any interpreted launch with `AssertionError` in `gluon/language/_standard.py` (`assert knobs.runtime.interpret
  or isinstance(fn, JITFunction)`), after one with `CompilationError: 'block_argument' object has no attribute 'dtype'`
  (the library functions are interpreter objects). **Triton's on-disk cache hid both failures** while I was testing:
  a kernel compiled once in another mode came back from `~/.triton/cache` without running the front end.
- **The design:** kernels are ordinary `@triton.jit` functions, `kernels.py` sets `TRITON_INTERPRET=1` (with
  `setdefault`, so `TRITON_INTERPRET=0` runs them on a GPU) before importing triton, and **`compile_for` compiles in a
  fresh Python process** without the variable. It writes the source of the kernel (and of any `helpers=` it calls,
  from `inspect.getsource(k.fn)`) to a temporary module, compiles with `ASTSource` and a `GPUTarget`, and returns the
  stages as JSON (the cubin base64). The child sets `TRITON_ALWAYS_COMPILE=1` (no cache, so a failure cannot hide)
  and `TRITON_DISABLE_LINE_INFO=1` (otherwise the PTX holds `.file`/`.loc` lines with the temporary path). It costs
  0.55–2.2 s per compile, about 0.2 s of it starting Python and importing triton. The coordinator's prototype agent
  reached the same design independently.
- `compile_for` mirrors what Triton's launcher would build: every pointer gets `tt.divisibility=16` (PyTorch's tensors
  are aligned), integers named in `aligned=` too (the launcher does this for a multiple of 16), and integers equal to
  1 (unit strides) must be passed in `constexprs` (the launcher specialises them). **This matters:** the add kernel
  loads 4 × `ld.global.v4` per thread with `n` aligned and 16 × 32-bit loads without; the matmul uses `cp.async` and
  `ldmatrix` only with its unit strides fixed. The plan's "255 registers, 32,768 bytes" for its matmul came from a
  compile without these hints (the prototype agent traced this).
- `compiled_facts` counts instructions by opcode prefix (a predicate `@%p1` is skipped), reads `metadata.shared` (the
  dynamic shared memory requested at launch) and runs `cuobjdump -res-usage` on the cubin for registers and `STACK`
  (the stack frame size in bytes) or parses `; NumVgprs`, `; ScratchSize` and `; Occupancy`
  from the AMDGCN text.
- **Repeatability in this environment.** Three fresh compiles each of the dkdv, matmul and cross-entropy kernels
  for sm_80, sm_90 and gfx942 gave identical PTX/AMDGCN hashes, registers, stack or scratch sizes and shared memory; the test checks
  that two compiles of the add kernel give identical PTX and cubin.
- `kernels.py` also sets `OPENBLAS_NUM_THREADS=1`: the interpreter's `tl.dot` is NumPy's `matmul`, which by default
  starts a thread per core. Alone that makes a big attention kernel faster (3.6 s against 4.6 s forward), but four
  copies side by side oversubscribe the cores and slow to 2–4× their single-thread time (table below). With one thread
  each, four copies run within 1.0–1.5× of one.
- The checker (`calculus/tools/calc_worker.py`) `exec`s each box after registering its source with `linecache`, so
  `inspect.getsource` works for kernels defined in a box. I ran all of `kernels.py` as such a box in a process with
  only `PATH`, `HOME` and `PYTHONHASHSEED=0` in its environment (as the checker's worker has): a softmax ran and
  `compile_for` built it for sm_90. Nothing reaches stderr: the full suite, also under `-W default`, writes nothing
  there (the compiler's output is captured by `compile_for`).

## Design decisions

### Shared conventions
- **Plain `@triton.jit` kernels, close to the tutorials**, each followed by a launcher (`add`, `softmax`, `matmul`,
  ...), a PyTorch reference (`*_ref`), byte or FLOP counters, and for training kernels a `torch.autograd.Function`
  and a differentiable wrapper (`rmsnorm`, `swiglu`, `cross_entropy`, `fused_linear_cross_entropy`, `flash_attention`).
  A comment at each kernel names the tutorial or Liger function it follows. No kernel calls a user helper, so a
  lesson can copy one kernel alone; `compile_for(..., helpers=)` exists for lessons that do (tested).
- **`ACC: tl.constexpr`**, the dtype arithmetic is done in: `tl.float32`, or `tl.float64` for float64 inputs
  (`acc_type`), so that `gradcheck` in float64 tests the real kernels. Every training kernel widens 16-bit loads with
  `.to(ACC)` and rounds once at the store. Kernels without a backward (softmax, LayerNorm, matmul) use fp32.
- **`DOT: tl.constexpr`**, the dtype `tl.dot`'s operands are cast to (`dot_type`): the input's own dtype, except
  bfloat16 in the interpreter, which becomes fp32 because of the bug below. On a GPU the cast is a no-op.
- **Kernels read a 1-D gain or bias at unit stride**, so `rmsnorm_forward`, `rmsnorm_backward` and
  `layernorm_forward` pass it through `.contiguous()` (a copy only when it is strided). Before this, a slice such as
  `w[::2]` was read as the next 100 elements of its storage and gave a silently wrong result (Lesson 10's drafter found
  errors up to 8.2); the test with a strided gain and bias fails on the old launchers.
- **Launchers allocate on the input's device** and do not assume CPU, so `TRITON_INTERPRET=0 python ...` should run
  the same library on a GPU. **Not tested: no GPU here.**
- Kernels that index rows of big tensors cast program ids to int64 (the softmax, RMSNorm and LayerNorm forward
  kernels and cross-entropy, as Liger does; attention, as the tutorial's backward does): 65,536 rows of 50,304 logits
  put `row * stride` past 2^31. The cast adds three integer instructions to the softmax's PTX (fp16, BLOCK 1,024,
  4 warps, sm_90: 131 instead of 128) and changes none of its loads, reductions, exponentials, registers or shared
  memory on sm_80, sm_90, sm_100 or gfx942; one stack size moves, 376 to 368 bytes on sm_90 at BLOCK 65,536 with
  16 warps. The add, SwiGLU and matmul kernels keep the tutorials' int32 offsets, which overflow once a tensor
  passes 2^31 elements.

### Helpers
- `TARGETS`: `sm_80` (A100), `sm_90` (H100), `sm_100` (B200) with 32-thread warps; `gfx942` (MI300X) with 64.
- `GPUS` has only the H100 (3.35 TB/s, 989 TFLOP/s dense bf16, the figures Pretraining in Practice uses). **A100
  figures are left out** as asked: none could be checked against a source here. `roofline(bytes, flops)` returns the
  time, which limit binds, and the intensity. The H100's balance point is 295 FLOP per byte.
- `saved_bytes(fn, *args)` counts the bytes of the tensors autograd saves for backward (each storage once, the
  arguments' own storages left out), with `torch.autograd.graph.saved_tensors_hooks`, the deterministic measure
  Pretraining in Practice's notes recommend on CPU. It counts what is held until backward, not transient peaks.

### Lesson 1: `add_kernel`, `swiglu_fwd_kernel`
- `add` is tutorial 01's kernel. It computes `x + y` in the input dtype, so it is exact in fp32 and fp16 and **wrong
  for bf16 in the interpreter** (the test keeps it that way, as the bug's reproduction).
- SwiGLU's activation `silu(a) * b = a / (1 + exp(-a)) * b` in one kernel, in `ACC`; the reference is three eager
  kernels `a * torch.sigmoid(a) * b`. Bytes: fused 3n, eager 8n elements (sigmoid reads 1 and writes 1, each product
  reads 2 and writes 1), so fusion moves 3/8 of the bytes: for 4,096 tokens × 14,336 in bf16, 336 MiB against 896 MiB,
  105 µs against 280 µs on an H100's roofline. In fp16 the eager chain's error was 3.9e-4 (three roundings) against
  the fused kernel's 3.2e-4 (one).

### Lesson 2: softmax, RMSNorm, LayerNorm
- `softmax_kernel` is tutorial 02's kernel with one row per program (the tutorial loops over rows in persistent
  programs sized from the GPU's register and shared-memory limits, which need a GPU). BLOCK is the next power of two.
- `softmax_looped_kernel`: rows longer than a block. Pass 1 keeps a **scalar** running max and running sum of
  exp(x − m), rescaled when the max grows; pass 2 writes. Scalars rather than per-lane vectors avoid −inf − (−inf) on
  lanes that are masked in every block, at the cost of a reduction per block. It reads the row twice (3RC bytes against
  the one-block kernel's 2RC; eager PyTorch per tutorial 02's count moves 8RC + 4R, about 4×).
- `rmsnorm_fwd_kernel` saves 1/rms per row (fp32, or fp64 under gradcheck); `layernorm_fwd_kernel` is tutorial 05's
  forward pass with the row in one block, and saves mean and 1/std. Both normalise the last axis of any shape.

### Lesson 4: `matmul_kernel` and the L2 model
- Tutorial 03's kernel without autotuning: grouped ordering (`GROUP_M`), `% M` and `% N` wrap-round so that only K is
  masked on loads, masked stores, fp32 accumulator, output in the input dtype. **fp32 inputs:** the interpreter
  multiplies in exact fp32, but compiled `tl.dot` on fp32 uses TF32 tensor cores by default
  (`mma.sync.aligned.m16n8k8.row.col.f32.tf32.tf32.f32` on sm_80, checked): GPU results are about 1e-3 relative, not 1e-7.
- `program_order` is the kernel's pid → tile mapping in Python; `tile_loads` is the L2 model: programs run `wave` at a
  time in launch order and step through K together, an LRU cache of `cache_tiles` tiles. With an unlimited cache it
  reproduces tutorial 03's figure: the first 9 programs of a 9 × 9-tile product with 9 K steps need 90 tiles row-major
  and 54 grouped by 3. For 32 × 32 tiles, 32 K steps, 64 programs at a time: row-major reads 17,408 tiles with a cache
  of 256, 512 or 1,024 tiles; GROUP_M=8 reads 8,192, 5,120 and 5,120 (the minimum is 2,048).
- `tile_intensity(BM, BN, elem) = 2·BM·BN / ((BM + BN)·elem)`: 8, 32, 64 and 85 FLOP per byte for 16², 64², 128² and
  128 × 256 tiles of 2-byte inputs.

### Lesson 5: backward passes
- `rmsnorm_bwd_kernel`: each program takes a run of rows (`rows_per_program`, as Liger's RMSNorm backward), computes
  dx = (g − x̂·mean(g·x̂))/rms with g = dy·w, and accumulates its share of dw in registers; then `ATOMIC=True` adds it
  into one fp32 row with `tl.atomic_add`, `ATOMIC=False` writes a row of partial sums that `sum_rows_kernel` (like
  tutorial 05's `_layer_norm_bwd_dwdb`) adds in a fixed order. Tutorial 05 uses a lock-protected scheme instead; a run
  of rows per program is simpler to read and is what Liger does. Default 64 programs (on a GPU, a few per SM).
  The program id is cast to int64 (as the forward row kernels and Liger's backward do). `COMPUTE_DW=False`
  (`dw_mode=None`) skips dw, and `RMSNormFunction.backward` passes it when `ctx.needs_input_grad[1]` is false (a
  frozen gain), as Liger's Function does: on sm_90 at BLOCK 1,024 and 4 warps, 40 registers and 16 bytes of shared
  memory instead of 56 and 4,096.
- The atomic is `atom.global.gpu.acq_rel.add.v4.f32` on sm_90 (vector atomics need compute capability 9.0 and PTX
  8.1, `supportVectorizedAtomics` in `TargetInfo.cpp`) and scalar `.add.f32` on sm_80; with `sem="relaxed"` or
  `"release"` and the result unused it becomes `red` (`useRed` in `LoadStoreOpToLLVM.cpp`; checked by compiling).
- `swiglu_bwd_kernel` recomputes silu(a) (the Function saves only a and b).
- RMSNorm saves exactly 1/rms beyond its inputs (256 bytes for 64 rows); SwiGLU saves nothing beyond its inputs while
  the eager chain saves two more tensors (8,000 bytes for 1,000 fp32 elements).

### Lesson 6: cross-entropy
- `cross_entropy_kernel` follows `liger_cross_entropy_kernel` without label smoothing, class weights, soft-capping,
  accuracy outputs and Liger's `d_others` refinement (which keeps 1 − p_y exact when p_y rounds to 1). One program per
  token: the target's logit is read first, pass 1 is the online log-sum-exp, pass 2 overwrites the logits with
  (p_j(1 + 2·z·lse) − [j = y]) / n_valid. Per-row loss (lse − x_y) and lse go to fp32 buffers; the launcher sums.
  **Semantics:** mean cross-entropy over tokens whose target is not `ignore_index` (as `F.cross_entropy`), plus
  z_loss × mean(lse²) over the same tokens (Liger's choice; Pretraining in Practice's `lm_loss` averages over all
  tokens, identical when nothing is ignored). Returns (loss, cross-entropy), like `lm_loss`.
- Reading x_y before pass 1: on a GPU, warps of one program are not in lockstep, but pass 1's reductions synchronise
  them, so no warp can overwrite logit y in pass 2 before every warp has read it. Liger reads it first too.
- `CrossEntropyFunction(inplace=True)` writes the gradient over the caller's logits and saves that storage: **zero
  extra bytes per vocabulary entry**, against 8.0 V bytes per token saved by the eager reference on bf16 logits (fp32
  upcast and log-softmax). Pretraining in Practice's capstone figure of about 22 V bytes per token is its own
  measurement of the whole uncompiled loss; this count covers only the tensors saved for the backward pass.
  `inplace=False` clones first (used by gradcheck, which perturbs its input in place).
- `fused_linear_cross_entropy_forward` follows Liger: tokens in chunks of `next_pow2(cdiv(N, cdiv(V, H)))` (the chunk's
  logits about as large as the N × H input), logits = x_c @ Wᵀ, the kernel turns them into their gradient, then
  dx_c = g @ W and dW += gᵀ @ x_c, with PyTorch's matmul for both products as Liger uses cuBLAS. The backward pass only
  rescales the saved dx and dW. Each chunk's logits are deleted before the next is made (`del logits`; without it the
  line that makes a chunk runs while the name still holds the previous one, so two chunks are alive), and dW is
  accumulated with `addmm_` when the logits' dtype is the accumulator's, with no V × H temporary per chunk; both as
  Liger does. Liger's bf16 path, `torch.addmm(..., out_dtype=torch.float32)`, is not implemented in the CPU build
  (`NotImplementedError` for `aten::addmm.dtype`). At 256 tokens, H 64, V 4,096 (fp32) the eager path saves 8.0 MiB,
  the fused one only dx and dW (1.06 MiB); Liger's rule gives chunks of 4 tokens there (cdiv(4,096, 64) = 64,
  cdiv(256, 64) = 4), so 64 KiB of logits exist at a time. Lesson 6 measures 512 tokens, H 256, V 4,096 (chunks of 32):
  the forward and backward pass peak at exactly cV + NH + VH + cH fp32 values plus 8 bytes per token.

### Lessons 7–8: FlashAttention
- `flash_fwd_kernel`: tutorial 06's FlashAttention-2 forward pass, rewritten for clarity: plain pointers instead of
  tensor descriptors, one loop with masks instead of the tutorial's two stages (unmasked off-diagonal blocks, then the
  diagonal), masks for any T, GQA (`group` query heads per key-value head), an optional document mask (`doc`: an id
  per token; a query sees only keys of its document), exp2 with log2(e) folded into the scale as in the tutorial,
  causal block skipping (the loop stops at the diagonal). It saves the natural-log log-sum-exp per query.
  **Masking with −inf** needs one guard: a row whose valid keys have not started yet has max −inf, so the kernel
  subtracts 0 instead (`m_use`); the tutorial instead adds −1e6, which works only because every row it meets has a
  valid key in its first block. A second guard (`l_i = 1` where 0) covers padding rows past T under a document mask,
  which see no key at all; without it NumPy prints divide warnings on stderr (the rows are never stored).
- Backward: `flash_bwd_preprocess_kernel` (D = rowsum(dO ∘ O), tutorial 06), `flash_bwd_dkdv_kernel` (one program per
  key block of a key-value head; it loops over the group's query heads, so **GQA needs no atomics**),
  `flash_bwd_dq_kernel` (one program per query block). Tutorial 06 computes dQ in the same launch as dK and dV; two
  kernels are easier to read. Only q, k, v, o and the log-sum-exp are saved.
- Not included: Lesson 8's variants (its copy of the three kernels takes the document mask as spans, `doc_spans`, and
  skips key and query blocks outside them, and adds a sliding window, `WINDOW`, and RoPE applied inside the kernels,
  `ROPE` with the helper `rope`; with all three off its compiled facts match the table below). The library keeps the
  id-per-token document mask of Lesson 7's kernel, which that lesson prints; Lesson 12 should take Lesson 8's copy if
  it needs windows or fused RoPE, and account for the 1,016-byte stack frame and local accesses in the dK/dV
  loop on sm_80 at head width 128 with fused RoPE. Also not included: fp8 attention, persistent and warp-specialised variants,
  LayerNorm's backward, `triton.autotune` (with more than one config it fails without a GPU, "0 active drivers",
  unless given a cost model; the prototype agent's finding).

## Tests: what they check, errors and interpreter times

Errors are max |out − ref| / max |ref| against a float32 reference computed from the same (16-bit) inputs. Times are
the interpreter's at the test sizes, one process on an idle machine (the whole suite: 96–98 s, of which about 24 s is
compiling).

| Kernel | Shapes tested | fp32 | fp16 | bf16 (cast in kernel) | Time per call |
|---|---|---|---|---|---|
| add | n = 1, 1,000, 4,097, 98,432 | exact | exact | wrong (bug) | ≤ 0.07 s |
| swiglu forward | same | 0.8–1.9e-7 | ≤ 3.2e-4 | ≤ 6.8e-3 | ≤ 0.10 s |
| softmax (one block) | (1,1), (37,300), (64,781), (5,1024), (3,4097) | ≤ 1.4e-7 | ≤ 2.6e-4 | ≤ 5.5e-3 | ≤ 0.10 s |
| softmax looped | (37,300)/128, (8,4097)/256, (4,50304)/4096, (2,50304)/1024 | ≤ 1.2e-6 | ≤ 3.5e-4 | — | 0.10–0.30 s |
| RMSNorm, LayerNorm forward | (1,16), (37,100), (64,768), (2,17,96) | ≤ 1.6e-7 | ≤ 3.7e-4 | ≤ 6.7e-3 | ≤ 0.20 s |
| matmul | 64³, 150×70·70×90, 1×33·33×17, 300×200·200×250, 128×16·16×512 | ≤ 5.9e-7 | ≤ 3.9e-4 | ≤ 6.4e-3 | ≤ 0.45 s |
| RMSNorm backward (dx, dw), both modes | (37,100), (64,768), (3,5,33) | ≤ 2.6e-7 | ≤ 4.5e-4 | — | ≤ 0.35 s |
| SwiGLU backward | n = 1,000, 4,097 | ≤ 1.0e-7 | ≤ 5.9e-4 | ≤ 6.0e-3 | ≤ 0.02 s |
| cross-entropy (loss; gradient in place) | 1×10, 16×1000, 37×5000, 8×50304; z 0 and 1e-4; ignored tokens | ≤ 1.2e-7; ≤ 1.6e-7 | ≤ 1.5e-7; ≤ 4.4e-4 | ≤ 1.5e-7; ≤ 5.6e-3 | ≤ 0.65 s |
| fused linear CE (loss, dx, dW) | N 40/37, H 32/64, V 500/1000, chunks 8, 16, auto | ≤ 2.8e-7 | — | — | 0.11 s |
| flash forward (output; lse abs.) | B1 H1 T1; B2 H4/4 T128 D32; B2 H4/2 T200 D64; B1 H2/1 T77 D16; causal and not; doc mask | ≤ 6.0e-7; ≤ 1.2e-6 | ≤ 4.3e-4 | ≤ 7.2e-3 | 0.01–0.90 s |
| flash backward (dq, dk, dv) | B2 H4/2 T100 D32 (BM=BN=32); B1 H2/2 T64 D16; B1 H1 T1 | ≤ 7.4e-7 | ≤ 6.3e-4 | — | 0.03–1.9 s |

gradcheck in float64 (default tolerances), all passing: RMSNorm 4 × 24, atomic 3.5–4.6 s and two-stage 4.2–5.4 s;
SwiGLU 3 × 37, 1.2–1.4 s; cross-entropy with z-loss and an ignored token, 5 × 37, 4.8–5.8 s; fused linear CE, 6 tokens,
H 8, V 20, chunks of 4, 6.4–8.6 s; FlashAttention with GQA 2/1, T 24, blocks of 16 (causal; document mask; both),
**fast mode** 0.7–0.95 s each. Full-mode gradcheck of the attention took **221 s and 262 s per case** (1,536 inputs,
3,072 forward passes in the interpreter): too slow for a lesson; fast mode checks one random direction.

Other checks: both dweight reductions agree within 4e-7 and atomics repeat exactly here; the fused cross-entropy
saves no extra bytes; causal block skipping computes 72 of 128 tile pairs at T 1,024 with BM 128, BN 64; at B 8, H 12,
T 1,024, D 64 in bf16 FlashAttention moves 48 MiB and a naive kernel 816 MiB (15 µs and 256 µs on an H100, both
memory-bound at this size).

## What fits in a lesson's 60 seconds

Fixed costs per box: importing `kernels` (torch and triton) 1.1–1.3 s alone, up to 2.2 s under load; the first
interpreted launch costs nothing noticeable (0.04 s); each `compile_for` 0.55–2.2 s. **Per program instance the
interpreter costs 0.5–0.8 ms** alone, and up to about 1.2–1.3 ms while other checks share the cores: 2²⁰ elements take
0.54–0.89 s as 1,024 programs and 0.06–0.12 s as 64. Big blocks are the main lever.

`test_kernels.py --bench`, alone ("1") and four copies at once on the 4 cores ("4 copies", range over the copies),
with one OpenBLAS thread (the default `kernels.py` now sets); the last column is the same four copies with NumPy's
default threads:

| Work | 1 | 4 copies | 4 copies, default threads |
|---|---|---|---|
| add 2²⁰ fp32, BLOCK 1024 | 0.54–0.89 s | 0.55–1.23 | 0.95–1.47 |
| swiglu forward 2²⁰ fp32 | 0.62–0.98 | 0.64–0.72 | 1.19–1.41 |
| softmax 256 × 4,096 | 0.32–0.60 | 0.32–0.47 | 0.32–0.83 |
| softmax looped 64 × 50,304, BLOCK 4096 | 1.5–2.6 | 1.5–2.2 | 2.3–2.7 |
| RMSNorm forward 1,024 × 1,024 | 1.1–1.5 | 1.1–1.8 | 1.4–2.3 |
| RMSNorm backward 1,024², two-stage, 64 programs | 1.4–1.5 | 2.2–2.4 | 1.8–2.6 |
| RMSNorm backward 1,024², atomic, 1,024 programs | 2.3–2.5 | 3.3–3.8 | 2.2–4.1 |
| matmul 256³ fp16, 64 × 64 × 32 tiles | 0.20 | 0.21–0.33 | 0.19–0.40 |
| matmul 512³ fp16, 64 × 64 × 32 / 128 × 128 × 32 | 1.4 / 0.32–0.42 | 1.3–2.0 / 0.46–0.55 | 1.3–1.7 / 0.32–0.45 |
| matmul 1,024³ fp16, 128 × 128 × 32 | 2.2–2.4 | 3.3–3.8 | 2.5–3.8 |
| cross-entropy 64 × 50,304 | 0.47–0.60 | 0.62–0.84 | 0.75–0.95 |
| fused linear CE, 512 tokens, H 256, V 50,304 | 9.7–12.4 | 12.9–14.4 | 13.8–15.3 |
| flash fwd / bwd, B1 H4 T256 D64, causal | 0.21 / 0.46 | 0.19–0.54 / 0.35–0.61 | 0.24–0.32 / 0.41–0.58 |
| flash fwd / bwd, B1 H4 T512 D64, BM 64, causal / not | 0.76 / 1.1; 1.1 / 1.7 | 0.8–0.9 / 1.4; 1.3–1.4 / 2.0–2.1 | similar |
| flash fwd / bwd, B1 H4 T512 D64, BM 128, causal | 0.43 / 0.75 | 0.45–0.49 / 0.84–0.89 | 0.53–1.09 / 1.3–2.8 |
| flash fwd / bwd, B2 H8/2 T256 D64, causal | 0.77 / 1.2 | 1.1 / 1.6–1.7 | 1.0–1.7 / 1.1–2.0 |
| flash fwd / bwd, B1 H12 T1024 D64, BM 128, causal | 3.1–3.5 / 5.8–7.4 | 4.5–4.7 / 7.1–7.7 | **6.6–10.4 / 19–26** |
| flash fwd / bwd, same, not causal | 5.3–6.7 / 8.0–9.0 | 5.7–7.4 / 7.7–10.4 | **12.5–17.1 / 23–29** |

Suggested budget for one box: **at most about 25 s of interpreter time measured alone**, which leaves room for
contention (up to 1.5× here, more if 8 boxes share 4 cores) and fixed costs. For example: a FlashAttention forward and
backward at B 1, H 4, T 512, D 64 (2 s), a 1,024³ matmul (2.4 s), a cross-entropy over 64 × 50,304 (0.6 s). Keep the
fused linear cross-entropy at 128 tokens or fewer with V 50,304 (about 3 s), or use a smaller V. Use full gradcheck
only for elementwise kernels and norms at about 100 inputs (4–6 s); fast mode for attention.

## What the interpreter handled, and what it did not (Triton 3.9.0)

Handled (used by the kernels here or tested in probes): masked `tl.load`/`tl.store` with `other=`, `tl.arange`,
`tl.program_id`, `tl.num_programs`, loops with runtime bounds, early `return`, branches on `tl.constexpr`, `tl.dtype`
passed as a constexpr, `None` passed for an unused pointer, builtin `min` on tensors, int64 casts, `tl.full`/`tl.zeros`
scalars, `tl.max`/`tl.sum`/`tl.cumsum`, `tl.where`, `tl.exp`/`exp2`/`log`/`log2`/`sqrt`/`sigmoid`, `tl.dot` on fp16,
fp32 and fp64 (and fp8, which it widens to fp16: exact), `tl.trans`, `tl.atomic_add` on fp32, fp64 and int32, user
`@triton.jit` helpers, `tl.rand`, `tl.multiple_of`, `tl.static_assert`, `tl.debug_barrier` (a no-op), `tl.device_print`
(prints each program's index), and tensor descriptors (`tl.make_tensor_descriptor` load and store, ragged edges
included, with 16-byte-aligned strides; the interpreter does not need `triton.set_allocator`, which a GPU does
for device-side descriptors, so launchers call it anyway).

Not handled, or different from a GPU:
- **bf16 arithmetic is wrong.** bf16 is stored as raw `uint16` and NumPy adds, multiplies, compares and sums the bit
  patterns: `x + y` on bf16 gave 64 wrong sums out of 64; in a probe, `*`, `-`, `tl.maximum`, `tl.where` on a
  comparison, multiplying by a constant and `tl.sum` (0.026 for a true sum of −5.15) were all wrong, and `tl.dot` on
  bf16 is off by about 3e9 (the plan knew only this case). Loading bf16 and converting to fp32 is exact, so every
  kernel here widens after the load (`ACC`, `DOT`).
- **fp32 → bf16 conversion truncates** instead of rounding to nearest even (`create_fp_trunc` passes no rounding
  mode to `_convert_float`): 2,090 of 4,096 random values differ from PyTorch's `.to(torch.bfloat16)`, each by one bf16
  step towards zero. So every bf16 result stored by an interpreted kernel can be one step low in magnitude. fp32 →
  fp16 uses NumPy's `astype` and rounds to nearest even, as PyTorch does. The prototype agent found fp32 → fp8
  conversion wrong in several ways as well (not needed here).
- `tl.atomic_add` on bf16 raises `ValueError('Unsupported data type')`.
- `tl.extra.libdevice` functions fail (`libdevice.tanh`: `TypeError: cannot convert None ... to tensor`), and
  `tl.inline_asm_elementwise` raises `NotImplementedError`.
- **No bounds checking**: an unmasked load past the end of a tensor ran without an error (it reads whatever lies
  beyond the tensor). A missing mask is not caught here.
- **No minimum `tl.dot` size**: the interpreter's `min_dot_size` is (1, 1, 1) (`interpreter.py`), where the NVIDIA
  backend needs an inner dimension of at least 16 for 16-bit operands, 8 for fp32 (`min_dot_size` in its
  `compiler.py`). Lesson 7's attention kernel runs here at head width 4; compiled at 8 in fp16 it fails with
  "Input shapes should have M >= 1, N >= 1 and K >= 16". Compile a new tile shape once before trusting it.
- **Each launch's arguments stay in a reference cycle** until Python's cycle collector runs: in
  `GridExecutor._init_args_hst` the recursive closure `_to_cpu` refers to itself and holds the `storages` dict, so an
  argument's storage is not freed when its last name goes (checked with `gc.disable()` and `weakref.finalize`).
  Memory counts that follow storages with `weakref.finalize` (Lesson 6's `Held`) run `gc.collect()` before counting;
  otherwise a chunk of logits that nothing uses still counts as alive.
- **Programs run one at a time**, in grid order with the last axis fastest (checked with an atomic counter). Atomics
  are therefore deterministic and races cannot happen: a kernel with a race or a missing barrier passes here.
- `num_warps`, `num_stages` and `tl.range` hints are ignored (they change nothing here; the prototype agent read the
  code: `tl.range` becomes Python's `range`).
- **fp32 `tl.dot` is exact fp32** here and TF32 on NVIDIA GPUs by default; **no multiply-add contraction** here, while
  compiled code with `TRITON_DEFAULT_FP_FUSION=1` fuses (the compiled SwiGLU backward has 8 `fma.rn.f32` per thread,
  none with fusion off). Results on a GPU differ in the last bits for that reason alone.
- `tl.exp` on fp16 or bf16 is rejected (`Expected dtype ['fp32', 'fp64']`), as by the compiler: widen first.
- `tl.sum` on fp16 or bf16 accumulates in the input dtype unless `dtype=` is given (`_pick_sum_dtype` in
  `standard.py`; the PTX shows `add.bf16x2`, per the prototype agent): another reason to widen before reducing.

## Numerical tolerances

- **fp32**: errors 1e-8 to 1.2e-6 (the largest: the looped softmax over 50,304 columns, where the sum of exponentials
  is accumulated block by block in a different order from PyTorch's). The tests allow 1e-5.
- **fp16 outputs** are computed in fp32 and rounded once, so they are within half an fp16 step of the fp32 result:
  2^-11 ≈ 4.9e-4 of the largest value. Observed 1e-5 to 4.5e-4 (5.1–5.9e-4 for SwiGLU's backward, whose two
  outputs are compared against the larger of them). Tests allow 2^-10, 2·2^-10 for backward passes.
- **bf16 outputs** are one step coarser (2^-8) and truncated here, so within one step: 2^-7 ≈ 7.8e-3. Observed
  1.7e-3 to 7.2e-3. Tests allow 2^-7. On a GPU (rounding to nearest) they would be within half that.
- **FlashAttention in fp16** casts P to fp16 before P @ V, as the tutorial and a GPU do: errors 2.5–4.3e-4 forward,
  2.8–6.3e-4 backward (dq, dk and dv compared together, relative to the largest of them; tests allow 2^-9 and 2^-7).
  In bf16 the interpreter keeps P in fp32 (`DOT` = fp32), so bf16 attention here is more accurate than on a GPU.
  Log-sum-exp: within 1.2e-6 (absolute).
- **Losses** are summed in fp32 from per-row fp32 values: relative errors ≤ 1.6e-7 for every logits dtype.
- With **T = 1**, softmax over one key makes dq and dk exactly 0; the tests compare the three gradients together
  relative to the largest, otherwise rounding noise of 1e-8 divided by 0 fails.

## Compiled facts (`--all-targets`)

Every kernel compiles for sm_80, sm_90 and gfx942 at training sizes (bf16 data, fp32 arithmetic, head width 128):

| Kernel (options) | sm_80: regs, stack, shared | sm_90: regs, stack, shared | gfx942: VGPRs, scratch, LDS | Instructions |
|---|---|---|---|---|
| add, fp32, BLOCK 1024, 4 warps | 26, 0, 0 | 26, 0, 0 | 10, 0, 0 | 4 × `ld.global.v4`; gfx942 2 × `global_load_dwordx4` |
| swiglu forward, BLOCK 1024 | 28, 0, 0 | 26, 0, 0 | 36, 0, 0 | 2 × v4, 8 × `ex2.approx` |
| softmax, BLOCK 4096, 8 warps | 30, 0, 32 | 30, 0, 32 | 23, 0, 32 | 2 × v4, 16 × `ex2.approx` |
| softmax looped, BLOCK 4096, 8 warps | 31, 0, 32 | 31, 0, 32 | 38, 0, 32 | 4 × v4, 33 × `ex2.approx` |
| RMSNorm forward, BLOCK 4096, 8 warps | 39, 0, 32 | 34, 0, 32 | 21, 0, 32 | 4 × v4 |
| LayerNorm forward, BLOCK 4096, 8 warps | 48, 0, 32 | 48, 0, 32 | 26, 0, 32 | 6 × v4 |
| matmul 128 × 128 × 64, 8 warps, 3 stages | 185, 0, 65,536 | 124, 0, 98,304 | 130, 0, 65,536 | sm_80 64 `mma.sync`, 35 `cp.async` (counted by prefix, so including the `cp.async.commit_group` and `cp.async.wait_group` lines), 30 `ldmatrix`; sm_90 4 `wgmma.mma_async`; gfx942 48 `v_mfma` |
| RMSNorm backward, BLOCK 4096, 8 warps | 101, 0, 8,192 | 104, 0, 8,192 | 59, 0, 16,384 | 6 × v4 |
| sum_rows 16 × 128 | 40, 0, 2,048 | 40, 0, 2,048 | 27, 0, 2,048 | 4 × v4 |
| SwiGLU backward, BLOCK 1024 | 32, 0, 0 | 32, 0, 0 | 42, 0, 0 | 3 × v4 |
| cross-entropy, BLOCK 32768, 32 warps | 51, 0, 128 | 63, 0, 128 | 54, 0, 128 | 8 × v4, 65 × `ex2.approx` |
| flash forward, BM 128, BN 64, 8 warps | 209, 0, 98,304 | 184, 0, 131,072 | 256, **12**, 81,920 | sm_80 128 `mma.sync`; sm_90 12 `wgmma`; gfx942 144 `v_mfma` |
| flash preprocess, BM 128 | 48, 0, 512 | 47, 0, 512 | 106, 0, 512 | 32 × v4 |
| flash dK/dV, BM 32, BN 128, 8 warps | **255, 64**, 98,816 | 251, 0, 115,200 | 256, **864**, 49,152 | sm_80 128 `mma.sync`; sm_90 20 `wgmma` |
| flash dQ, BM 128, BN 32, 8 warps | 200, 0, 98,304 | 159, 0, 114,688 | 248, 0, 40,960 | sm_80 96 `mma.sync`; sm_90 18 `wgmma` |

So the dK/dV kernel at head width 128 uses 64 bytes of stack on A100 and 864 bytes of scratch on MI300X, a ready example
for Lesson 3; the FlashAttention forward pass asks for 128 KiB of shared memory per program on sm_90 at these tiles.

Lesson 3 facts from the default run (dtype stated per kernel; the add kernel is fp32):
- add, 4 warps, BLOCK 1024, sm_80/sm_90/sm_100: stages source, ttir, ttgir, llir, ptx, cubin; 4 × `ld.global.v4` and
  2 × `st.global.v4` per thread, 26 registers; with `n` not known to be a multiple of 16: 16 × `ld.global.b32`, no
  vector loads. gfx942: stages end amdgcn, hsaco; 2 × `global_load_dwordx4`, 10 VGPRs, occupancy 8.
- add on sm_90, loads per thread and registers by BLOCK × warps: 256: 1 warp 4 × v4 (30 regs), 4 warps 2 × v2 (16),
  8 warps scalar (14); 1024: 16 × v4 (69), 4 × v4 (26), 2 × v4 (20); 4096: 64 × v4 (230), 16 × v4 (54), 8 × v4 (38).
- softmax fp16, BLOCK 1024, 4 warps, sm_80 and sm_90: 1 × `ld.global.v4`, 8 × `ex2.approx`, 14 × `shfl.sync`,
  3 × `bar.sync`, 21 registers, 16 bytes of shared memory (the cross-warp reduction).
- matmul fp16 128 × 128 × 64, 8 warps, 3 stages: sm_80 64 `mma.sync`, 35 `cp.async`, 30 `ldmatrix`, 185 registers,
  65,536 bytes shared (two buffered stages of the 32 KiB A and B tiles); sm_90 4 `wgmma.mma_async`, 124 registers,
  98,304 bytes (three stages); sm_100 8 `tcgen05.mma`, 98 registers, 98,320 bytes; gfx942 (2 stages) 48 `v_mfma`,
  128 VGPRs, 32,768 bytes. No stack or scratch allocation reported.
- matmul fp32 64 × 64 × 32 on sm_80: all 32 `mma.sync` are `m16n8k8.row.col.f32.tf32.tf32.f32` (TF32).
- flash forward fp16, D 64, BM 128, BN 64, 4 warps, causal: sm_80 128 `mma.sync`, 68 `ex2.approx`, 255 registers,
  49,152 bytes; sm_90 16 `wgmma.mma_async`, 228 registers, 65,536 bytes. No stack or scratch allocation reported.
- A kernel that calls `tl.sigmoid` and a user helper runs in the interpreter and compiles with `helpers=`.

## Bugs and surprises, for the lessons and for upstream

1. **Interpreter: bf16 arithmetic on raw bits** (all ops, not only `tl.dot`). Still present on Triton main at
   `7b35e54` by reading the source: bf16 is still stored as `uint16` and `binary_op` and `create_dot` still operate on
   `.data` directly. Worth one upstream report with item 2.
2. **Interpreter: fp32 → bf16 truncates.** Fixed on main (`create_fp_trunc` now passes `RTNE`), not in 3.9.0.
3. **Mode mixing** (above): the documented interpreter mode and `triton.compile` cannot share a process; the knob
   set after import breaks the interpreter for every library function written in Triton; Triton's cache hides both.
   Setting the knob also writes `TRITON_INTERPRET` into `os.environ` (inherited by child processes), so `kernels.py`
   only reads it.
4. Compiled PTX embeds the source path unless `TRITON_DISABLE_LINE_INFO=1`.
5. **gradcheck vs in-place kernels**: gradcheck perturbs its input in place, so a Function that overwrites its input
   (the in-place cross-entropy) must clone for gradcheck (`inplace=False`).
6. NumPy's default threads make interpreted `tl.dot` scale badly when several jobs share the cores (table above).
7. The interpreter accepts and ignores launch options (`num_warps=...`), and `kernel[grid]` drops keyword arguments
   the kernel does not take, so a typo in a constexpr name passed as a keyword can go unnoticed here.

## Things lesson authors must know

1. Put `import os; os.environ.setdefault("TRITON_INTERPRET", "1")` (and `TRITON_DEFAULT_FP_FUSION`,
   `OPENBLAS_NUM_THREADS`) **before** importing torch or triton in any box that pastes kernels; `kernels.py` does.
   If anything imported triton earlier in the same process, it is too late.
2. Never call `triton.compile` in the interpreting process; use `compile_for`. Pass unit strides in `constexprs` and
   multiples of 16 in `aligned`, or the compiled code is not what a GPU would run.
3. Check registers, stack sizes, shared memory and instruction counts; they reproduced exactly. Do not print PTX without
   line info off (`compile_for` turns it off) and never print cubin hashes in checked output.
4. Test 16-bit kernels in fp32 and fp16 first; for bf16, widen after the load, compare with a one-step tolerance
   (2^-7 relative to the largest value), and say why.
5. Never print interpreter timings in checked output; they vary by ±30% and with load.
6. Interpreted atomics are deterministic; say so when Lesson 5 explains non-determinism on a GPU.
7. A missing mask is not caught in the interpreter; Lesson 1 should say so when it introduces masks.
8. Use `gradcheck(..., fast_mode=True)` for attention; full mode is minutes.
9. The GPU path (`TRITON_INTERPRET=0`) is written but untested here.

## Found while writing the lessons

- Lesson 2: a softmax's warp shuffles grow as 5 + log2(num_warps) per reduction (sm_90, fp16, BLOCK 1,024: 10, 12,
  14, 16, 18 for 1 to 16 warps), with 4 bytes of shared memory per warp; on sm_100 the fp32 maximum uses
  `redux.sync.max.f32`; SASS shows `MUFU.EX2` per exponential and one `MUFU.RCP`; vector loads need `n_cols`
  marked as a multiple of 16. The row kernels computed `row * stride` in int32, which overflows past 2^31
  elements; the review made them cast the row to int64.
- Lesson 3: ptxas caps a thread at 65,536 / (32 · num_warps) registers, so a one-block softmax over 50,304 entries
  has a stack frame at every tested num_warps (312 bytes per thread at 16 warps on sm_80, 368 on sm_90; 376 with int32 rows).
- Lesson 4: if K is not a multiple of 16, only A's loads lose `cp.async` pipelining, even with A's row stride
  marked (the mask along K is no longer constant over 8 neighbours), so padding A's storage alone does not help;
  128 × 256 tiles with 4 warps allocate 1,584 bytes of stack on sm_80 and 816 on sm_90, none on sm_100; `matmul` registers at 8 warps and 3 stages are 185
  (sm_80), 124 (sm_90) and 98 (sm_100).
- Lesson 5: gradcheck (slow mode, PyTorch 2.16) runs 1 + 2 per input element + 1 forward passes (the last for the
  undefined-gradient check) and 2 per output element + 2 backward passes: 162 and 122 for RMSNorm on 3 × 20 with its
  gain. `F.rms_norm` on the CPU build keeps the normalised row (196,864 bytes for 64 × 768 fp32); on CUDA it goes
  through `aten::_fused_rms_norm`, whose autograd node keeps the input, the gain and 1/rms only.
- Lesson 6: Pretraining in Practice's eager loss with the z-loss on bf16 logits holds 10V bytes per token after the
  forward pass and peaks at 22V + 8 bytes per token (+ 16 bytes) at the third fp32 temporary of the log-sum-exp's
  backward pass; PyTorch's own memory profiler (`torch.profiler._memory_profiler`, CPU allocator events) gives the same
  numbers once the targets (8 bytes per token) are left out. `torch.logsumexp` also makes a 4V scratch tensor inside
  its forward pass, freed at once (peak 14V there).
- Lesson 7: at head width 256 with BM = BN = 64 and 3 stages the forward kernel asks for 172,032 bytes of shared memory
  on sm_80, above the A100's 166,912 per block (it compiles; the launch would raise `OutOfResources`); BN 32 needs
  102,400, and sm_90 229,376, under the H100's 232,448.
- Lesson 8: at head width 128 the sm_80 dK/dV kernel uses a 64-byte frame with 16 `STL` before the loops and 16 `LDL`
  after them (none in either loop). With RoPE fused it uses a 1,016-byte frame and has 80 `STL` and 101 `LDL` inside the
  innermost loop of 1,691 instructions.

- Lesson 9: Triton 3.9.0's `do_bench` makes one call first (compilation stays out of the timing), flushes a 256 MiB
  buffer before every run, and returns the mean unless `return_mode="median"` is passed; Triton 3.7.1's code is the
  same, though its docstring promised the median. The library's `matmul` passes no `num_warps`, so a GPU harness that
  calls it gets 4 warps: 128 × 128 × 64 tiles then take 193 registers on sm_90 against 113 at 8. The PyTorch
  cross-entropy reference at 65,536 × 50,304 peaks near 40 GB beside 13.2 GB of bf16 logits: too much for a 40 GB A100.
  The A100's L2 is "40 MB" in Luo and others; the lesson reads it as MiB, as FlashAttention-3 writes the H100's 50 MiB.
- Lesson 10 (PyTorch 2.16): `wrap_triton` returns an `InterpretedFunction` unchanged, so a `triton_op` runs eagerly
  in the interpreter but cannot be compiled here. Inductor's generated code checks a custom operator's outputs against
  the *fake's* shape and strides (`assert_tensor_metadata`) and raises `AssertionError` at run time when they differ.
  Inductor's Python wrapper renames a user kernel's `def` to a unique name (`rmsnorm_fwd_kernel_0`,
  `_rename_kernel_module_globals`). `graph_break_count` is `graph_count - 1` (`eval_frame.py`), so counting break
  reasons is the reliable measure. A cold Inductor cache adds about 15 s to the lesson's first run.
- Lesson 11: the interpreter's FP8 conversion loses the rounding carry in the subnormals too (0.0155 → 0.0078, not
  0.0156) and is a step off there (0.005 → 0.0039, not 0.0059). Triton main at 7b35e54 rounds fp32 → bf16 to nearest
  even and rounds and carries FP8 correctly, but still does not saturate (500 → 256), and still stores bf16 as raw
  16-bit integers with arithmetic on them. A block-scale test needs N of at least two blocks (256 here): at N = 128
  B's scales have one column and a kernel that reads them transposed passes. On sm_100 an FP8 128 × 128 × 128 step is
  4 `tcgen05.mma`; Triton peels the first step out of the loop, so the PTX holds 8. The FP8 test keeps K = 256, a
  multiple of BK = 128, so it does not exercise the K mask (the interpreter would not catch a missing mask anyway).
- Lesson 12 (review): Inductor obeys `TRITON_INTERPRET` for its own kernels too (`async_compile.py` in PyTorch
  2.16), so a GPU script that imports a module setting it to "1" must set it to "0" first. The values' gradient leaves
  the backward kernel contiguous where the projection's backward pass needs the transposed layout, so the Triton path
  makes three layout copies per layer, not two; attention's output is copied to (B, T, d) before `wo` in both compiled
  columns. Under autocast the bf16 logits missed `addmm_`'s in-place branch, so each chunk made a bf16 and an fp32
  V × H temporary (+0.232 GB); `fused_linear_cross_entropy_forward` now adds bf16 products into the fp32 sum with
  `torch.addmm(..., out_dtype=acc, out=dweight)` on CUDA, as Liger does. That overload (`aten::addmm.dtype_out`) is not
  implemented on the CPU, so the branch is checked against the 2.16 source and binding only, not run. A custom operator
  with several outputs must call `ctx.mark_non_differentiable` on the ones without gradients, or `backward()` on them
  returns zeros silently. Possible next step: attention kernels that take V and dO through their strides and write dV
  (and dQ, dK) in the inputs' layouts would remove the three copies.
