# GPU Kernels with Triton: plan

Draft for approval, 27 December 2026. Chinese title: 用 Triton 编写 GPU kernel.

## Why this series

The site explains GPU performance and uses fast kernels, but never writes one. Systems for AI explains
how a GPU runs a kernel (Module 4), why tiling, fusion and FlashAttention win (Module 5) and how to
measure a step (Module 6). Pretraining in Practice turns on fused attention, `torch.compile` and fused
AdamW (Lesson 3), and its capstone found that an uncompiled loss with the z-loss holds about 22 bytes
per vocabulary entry per token, enough to run an H100 out of memory (Lesson 12). Foundation Models and
Pre-training builds the modern decoder whose parts (RMSNorm, SwiGLU, RoPE, attention, the loss) are
exactly the kernels teams write by hand.

What no series does is open the box: write the kernel, prove it correct, read what the compiler made of
it, and know before renting a GPU how fast it can be. Triton is the tool for that today. It is the
language `torch.compile` itself generates for GPUs, and the one most custom training kernels are
written in (FlashAttention variants in Triton, Liger Kernel, Unsloth, PyTorch's own Inductor output).
This series teaches it from a vector add to a FlashAttention forward and backward pass, and ends by
replacing the 124M model's hot spots with kernels of the reader's own.

## Who it is for

Engineers and software architects who have read Systems for AI (at least Modules 4 to 6) or Pretraining
in Practice, Lesson 3, and want to write or judge GPU kernels: performance engineers, people trying a
new architecture that no library supports yet, and architects deciding whether a custom kernel is worth
its maintenance. They know Python and PyTorch; no CUDA C++ is assumed.

## Where it lives

`tutorial-sources/triton` (id `triton`), published to `docs/tutorials/triton`, with a card on the
tutorials page after Pretraining in Practice. Same toolchain and short-lesson format as the other
series, in English and Chinese.

## What runs here, and how it was tested

This environment has no GPU. Three things make a checked series possible anyway; each was tested on
27 December 2026 with Triton 3.9.0 (the current release on PyPI) and the CPU build of PyTorch 2.16:

1. **Triton's interpreter.** With `TRITON_INTERPRET=1`, the same `@triton.jit` source that runs on a GPU
   runs on CPU tensors, one program instance at a time, through NumPy. Tested: a vector add (exact), a
   row softmax (error 7e-9), a tiled matmul with `tl.dot` (4e-5 in fp32), a causal FlashAttention
   forward pass with online softmax (3.6e-7 against PyTorch's `scaled_dot_product_attention`, 0.5 s for
   2×4 heads of 256 tokens), and an RMSNorm forward and backward wrapped in `torch.autograd.Function`,
   with `tl.atomic_add` for the weight gradient, that passes `torch.autograd.gradcheck` in float64.
2. **Compiling for a GPU without one.** `triton.compile` with a `GPUTarget` produces every stage (Triton
   IR, Triton GPU IR with its layouts, LLVM IR, PTX and the cubin) for A100 (`sm_80`), H100 (`sm_90`) and
   Blackwell (`sm_100`), and AMDGCN for MI300 (`gfx942`). The wheel ships `ptxas`, `cuobjdump` and
   `nvdisasm`. Tested: the same matmul compiles to `mma.sync` tensor-core instructions with `ldmatrix`
   on A100 and to `wgmma` on H100, with its shared memory and register count (from `cuobjdump
   -res-usage`) readable. These artefacts are deterministic, so lessons can check them. (A first probe
   compiled without the alignment hints the JIT adds at launch and read 255 registers and 32,768 bytes;
   built as a GPU would build it, the same matmul uses 178 registers and 65,536 bytes on A100 and 107
   and 98,304 on H100. See "Changes made while writing".)
3. **Speed by arithmetic, not by stopwatch.** Bytes moved and FLOPs are counted exactly and turned into
   a roofline prediction for a stated GPU (H100: 3.35 TB/s and 989 TFLOP/s dense bf16, as in
   Pretraining in Practice). Measured GPU speeds are cited from published sources, or come from runs you
   make (Decision 2); none is presented as measured here.

**One interpreter bug found.** In Triton 3.9.0's interpreter, `tl.dot` on native bfloat16 operands
returns garbage (errors around 1e10), because the interpreter stores bf16 as raw 16-bit integers and
multiplies those. fp16 operands are exact, and casting bf16 to fp32 before `tl.dot` is exact. Checked
examples use fp16 or cast; the lesson on precision explains the bug, and it is worth reporting upstream.

## Format

- Front matter, sections, examples with `check` blocks, three exercises (★, ★★, ★★★) with solutions, a
  three-question quiz and "Elsewhere on this site", as in the other short-lesson series.
- **Three kinds of code.** *Checked kernels* run in the interpreter on CPU and are compared with PyTorch
  (exactly where the arithmetic allows, otherwise with a stated tolerance). *Checked compilation* builds
  the same kernel for a named GPU and checks facts about the result (instructions, shared memory,
  registers, vector widths). *GPU code* (benchmarks, autotuning, profiling) is shown in `norun` blocks,
  with results cited or from your runs.
- **One running project.** A small kernel library, `kernels.py`, grows lesson by lesson (add, softmax,
  RMSNorm, SwiGLU, matmul, cross-entropy, attention), each kernel with its PyTorch reference and its
  tests. The capstone plugs it into the 124M model of Pretraining in Practice. The Python download is
  that library at the end of each lesson.
- **Sizes.** The interpreter runs a program instance in Python, so checked examples use small tensors
  (a 300×250 matmul takes about 1.5 s); each page must check within about 60 s on four cores.

Notation as in Systems for AI and Pretraining in Practice: tile sizes BM, BN, BK; L layers, width d,
heads h, head width d_h, vocabulary V, context T.

## The lessons

### Part 1: The programming model

#### 1. A first kernel
Why write a kernel at all, and when not to (`torch.compile` first). Triton's model: a grid of programs,
each working on a block; pointers, offsets and masks; `tl.constexpr`; launching with a grid. The vector
add and a fused elementwise chain (SwiGLU's activation). Running in the interpreter, and testing against
PyTorch. The roofline for an elementwise kernel: bytes moved, and the time an H100 needs for them.
*Checked:* the kernels against PyTorch; the byte counts; how much fusing three elementwise kernels into
one saves.

#### 2. Reductions: softmax and normalisation
A row per program: `tl.max`, `tl.sum`, the numerically stable softmax, `other=` for masked lanes, rows
longer than a block (a loop with running values). RMSNorm and LayerNorm forward passes. Why a fused
softmax reads the matrix once where PyTorch's eager code reads it several times.
*Checked:* softmax, RMSNorm and LayerNorm against PyTorch, including ragged rows; the bytes each version
moves.

#### 3. What the compiler makes of it
From Python to Triton IR, to Triton GPU IR (blocked, shared and MMA layouts), LLVM IR, PTX and the cubin.
Reading PTX: vectorised loads, predication from masks, `num_warps`. Registers and shared memory per
program and what they do to occupancy; spills. The same kernel for A100, H100, Blackwell and MI300.
*Checked:* compiled artefacts for named targets: load vector widths, instruction counts, registers and
shared memory, and how they change with `BLOCK` and `num_warps`.

#### 4. Matrix multiplication
Tiles, the K loop and `tl.dot` with an fp32 accumulator; arithmetic intensity of a tile and why bigger
tiles win until registers run out; grouped program ordering for L2 reuse; software pipelining
(`num_stages`); tensor cores (`mma.sync` on Ampere, `wgmma` on Hopper) and tensor descriptors on
Hopper; autotuning with `triton.autotune` (shown, since it needs a GPU's clock).
*Checked:* the matmul against PyTorch in fp32 and fp16; tensor-core instructions in the compiled code
for A100 and H100; intensity per tile size; L2 hits of row-major against grouped ordering in a simple
cache model.

### Part 2: Kernels for training

#### 5. Backward passes and autograd
Wrapping kernels in `torch.autograd.Function`; what to save for the backward pass; RMSNorm's backward,
with the weight gradient summed over rows by atomics or by a two-stage reduction, and why atomics make
GPU results non-deterministic; testing with `gradcheck` in float64.
*Checked:* gradcheck of RMSNorm and SwiGLU; the two reductions agree; bytes moved forward and backward.

#### 6. A fused cross-entropy
The logits problem: V = 50,304 (about 128,000 for Llama 3) times every token of a batch, and the 22V bytes
per token that Pretraining in Practice's capstone measured for an eager loss with the z-loss. A kernel
that computes the loss, the z-loss and the gradient in one pass with an online log-sum-exp, then a
chunked fused linear-plus-cross-entropy that never holds all the logits (as Liger Kernel does).
*Checked:* loss, z-loss and gradients against PyTorch; bytes held per token before and after.

#### 7. FlashAttention: the forward pass
Online softmax over blocks of keys and values, the rescaled accumulator, causal masking that skips
blocks, the log-sum-exp saved for the backward pass; how FlashAttention-2 splits the work; head
dimensions, grouped-query attention.
*Checked:* the kernel against `scaled_dot_product_attention` for causal and non-causal attention and
for GQA; FLOPs and bytes against a naive kernel that writes the score matrix.

#### 8. FlashAttention: the backward pass and variants
Recomputing the scores, dQ, dK and dV, the D = rowsum(dO ∘ O) trick; document masks for packed
sequences (Foundation Models, Module 19); sliding windows; fusing RoPE into the attention kernel.
*Checked:* gradients against PyTorch autograd of the reference; masks against a dense mask.

### Part 3: Kernels in production

#### 9. Measuring a kernel on a GPU
`triton.testing.do_bench`, CUDA events, warm-up and L2 flushing; Triton's Proton profiler and Nsight
Compute; reading achieved bandwidth and FLOP/s against the roofline; autotuning's cost and its cache.
*Scale:* benchmark scripts and cited results; *checked:* the roofline predictions for every kernel of
Parts 1 and 2, and the statistics of repeated timings (median, spread, outliers) on recorded samples.

#### 10. Kernels inside PyTorch
`torch.library.triton_op` and `wrap_triton` so that `torch.compile` traces through a user kernel
instead of breaking the graph; contiguity, strides and dtypes at the boundary; a CPU fallback; what
Inductor generates in Triton for a fused block (shown from a GPU run).
*Checked:* a custom op registered and called eagerly and under `torch.compile` on CPU, with the kernel
in the interpreter and a reference fallback.

#### 11. Low precision and new hardware
FP8 matrix multiplication with per-tensor and per-block scales; `tl.dot_scaled` and the MX formats on
Blackwell; what changes on Hopper (`wgmma`, tensor memory accelerator) and Blackwell; the bf16
interpreter bug and how to test low-precision kernels honestly.
*Checked:* quantisation error of FP8 scaling schemes against fp32 (PyTorch's float8 types work on CPU);
compiled FP8 instructions for H100; the interpreter bug reproduced and its workaround.

#### 12. Capstone: a faster 124M model
The series' 124M model with Triton kernels for RMSNorm, SwiGLU, attention and the fused cross-entropy: a
correctness suite, the expected speed-up from the roofline, published figures for comparison, and how to
switch the kernels on in Pretraining in Practice's training script.
*Checked:* at toy size, the model with the kernels matches the PyTorch model's loss and gradients and
trains for a few steps to the same losses within a stated tolerance; *scale:* the benchmark and
training scripts for one H100.

## Demonstrations

In the shared widget script, tested like the others:

1. `grid` (Lessons 1 and 4): choose a tensor shape and a block size and see how program instances tile
   it, which lanes the mask switches off, and, for a matmul, the order the programs run in (row-major or
   grouped) with the L2 hits of a simple cache model.
2. `flash` (Lessons 7 and 8): step through FlashAttention's loop over key blocks for one query block,
   with the running maximum, the running sum and the rescaled output, and compare with the full softmax.
3. `occupancy` (Lessons 3 and 9): set registers per thread, shared memory per program and warps for an
   A100 or H100, and see programs per SM, occupancy and which limit binds; place a kernel on the roofline
   from its bytes and FLOPs.

## Series files

`course.json` (id `triton`, Python requirements NumPy, PyTorch and `triton==3.9.0`), `src/en` and
`src/zh` with an introduction, twelve lessons, a formula sheet, a glossary and a guide to common
mistakes; the kernel library as the Python download; a card on `docs/tutorials/index.md`.

## Links back

"Kernel in Triton" tips from Systems for AI Modules 4, 5 and 6, Pretraining in Practice Lessons 3 and
12, Foundation Models and Pre-training Modules 17 and 19, Maths for AI Modules 19 (number formats) and
20 (roofline), and AI Modules 6 and 10 (GPU kernels in training and serving), in English and Chinese.

## Checking and review

As before: every number in a `check` block, both languages pass `check.py`, every example reproduces
its output, an independent review of each part before translation (each claim against its source:
papers on arXiv, Triton's source at the pinned version, PyTorch 2.16), the demonstrations tested in both
languages, every page checked for maths rendering, page errors, broken links and phone width. No GPU
speed is presented as measured here.

## Risks

1. **No GPU here.** The checked code proves correctness and what the compiler produced; it cannot time a
   kernel. Speed comes from roofline arithmetic, published figures or your runs (Decision 2).
2. **Interpreter coverage.** The interpreter ran everything Parts 1 and 2 need. Newer features (tensor
   descriptors, `tl.dot_scaled`, FP8 `tl.dot`, warp specialisation) must be prototyped before Part 3 is
   written; where the interpreter cannot run one, the lesson checks its compiled code instead and says
   so. The bf16 `tl.dot` bug is known and worked around.
3. **Hardware limits to cite.** Registers, shared memory and warps per SM for each GPU must come from a
   verifiable source. NVIDIA's documentation site is not reachable from here; the fallback is papers and
   NVIDIA's published sources on GitHub, and the compiler's own target tables.
4. **API drift.** Triton changes quickly (3.9 warns that a default changes in 3.10). The series pins
   Triton 3.9.0 with PyTorch 2.16 and names both on every page that depends on them.
5. **Install size.** Triton is about 1 GB; it must be installed system-wide for the checker (Decision 4).

## Out of scope

CUDA C++ and CUTLASS/CuTe (named for comparison only), communication kernels (NCCL), serving-specific
kernels such as paged attention (AI Module 10 explains them), and tuning for a specific GPU beyond what
the compiled code and the roofline show.

## Decisions for you

1. **Scope:** twelve lessons in three parts as above, or a shorter nine (Parts 1 and 2 plus the
   capstone)?
2. **GPU numbers:** cite published results only, or should the `norun` benchmark blocks also record
   outputs from runs you make on your own or rented GPUs?
3. **Targets:** NVIDIA A100 and H100 as the main targets with Blackwell noted, as drafted; or include AMD
   MI300 throughout (its code compiles here too)?
4. **Install:** install Triton 3.9.0 system-wide in this environment (about 1 GB) and pin it.
5. **Alongside:** Chinese with each part, the three demonstrations, and the links back, as for the other
   series?
6. **Afterwards:** the web-scale corpus companion to Pretraining in Practice, later or not at all?

## Decisions (27 December 2026)

Approved as drafted:

1. **Scope:** twelve lessons in three parts.
2. **GPU numbers:** cited from published results; the `norun` benchmark blocks leave room for runs you
   make later.
3. **Targets:** NVIDIA A100 and H100 as the main targets, Blackwell noted; AMD MI300 shown where its
   compiled code makes a point.
4. **Install:** Triton 3.9.0 installed system-wide in this environment (done 27 December 2026, beside
   PyTorch 2.16.0+cpu) and pinned in `course.json`.
5. **Alongside:** Chinese with each part, the three demonstrations, and the links back.
6. **Afterwards:** the web-scale corpus companion later.

## Changes made while writing

1. **Interpreting and compiling in separate processes.** A prototype found that one Python process cannot
   both interpret and compile a kernel that calls Triton's own library functions (`tl.max`, `tl.sum`,
   `tl.zeros`, `tl.cdiv`, a user helper): whichever way the interpreter is switched on, one of the two
   fails, and Triton's on-disk cache hides the compile failures unless `TRITON_ALWAYS_COMPILE=1` is set.
   Lessons therefore run in Triton's standard interpreter mode (`TRITON_INTERPRET=1`), and a helper,
   `compile_for`, compiles a kernel's source in a fresh Python process without the interpreter and returns
   the compiled facts (0.8 s per compile, identical on every run). No part of Triton is patched.
2. **Alignment hints.** Checked compilation passes the `tt.divisibility` hints that the JIT adds at
   launch for 16-byte-aligned pointers and multiples of 16; without them registers, shared memory and
   vectorisation differ from what a GPU would run.
3. **More interpreter bugs in Triton 3.9.0.** Besides `tl.dot` on bf16: all bf16 arithmetic acts on the
   raw bit patterns; fp32 to bf16 conversion truncates instead of rounding to nearest even; fp32 to fp8
   conversion rounds and saturates wrongly; `atomic_add` on bf16 and `inline_asm_elementwise` are not
   supported; `tl.range` hints are ignored. Checked kernels compute in fp32 or fp16; bf16 paths load and
   convert to fp32; Lesson 11 shows the bugs and what to test on a GPU instead. Worth reporting upstream.
4. **PyTorch integration on CPU.** `torch.library.custom_op` with `register_fake` and
   `register_autograd`, wrapping an interpreted kernel, works eagerly and under `torch.compile` (one graph,
   no breaks, `gradcheck` passes). `triton_op` with `wrap_triton` works eagerly only here, because the
   interpreter cannot run on the fake tensors `torch.compile` traces with; Lesson 10 checks `custom_op`
   and shows `triton_op` in a `norun` block. On a GPU, PyTorch 2.16 can also trace a plain
   `autograd.Function` around a Triton launch, recording the launch as a `triton_kernel_wrapper_mutation`
   node, and falls back to running the Function eagerly only if a line cannot be traced (Lesson 10, from
   Dynamo's source).
5. **Autotuning** needs a GPU's timer; with a cost model passed as `do_bench` it runs deterministically in
   the interpreter, so Lesson 4 can check config pruning and the choice a model would make.
6. **Hardware limits** come from NVIDIA's `cuda_occupancy.h` (shipped in the Triton wheel), CUTLASS and
   PyTorch's device tables, and arXiv papers (FlashAttention-2 and -3, microbenchmark papers). The
   maximum warps per SM of H100 and B200 still need NVIDIA's documentation, which is not reachable here.

7. **The capstone's honest result.** On an H100's roofline, one step of the 124M model takes 219.74 ms
   eager, 85.61 ms compiled and 98.29 ms with the series' kernels as custom operators: 55% below eager,
   15% above compiled, because an opaque operator stops Inductor fusing the residual addition and the
   casts, and the Triton path makes three layout copies per layer. Three changes bring it to 84.17 ms,
   1.7% below compiled. The clear gain is memory: the loss's 14.8 GB down to 0.36 GB per micro-batch.
   That figure needs the fused loss to add bf16 products into its fp32 weight gradient in place, which
   PyTorch 2.16 offers only on CUDA (`torch.addmm` with `out_dtype`), so that branch is in the library,
   Lesson 6 and Lesson 12 but was checked against the source only, not run.
8. **Reviews.** Each part had an independent review against the sources and a rerun of every page: 11
   errors fixed in Part 1, 7 in Part 2, 6 in Lessons 9–11 (one a test that could not fail) and 9 in the
   capstone. The translators caught a few more slips in the English, fixed in both languages.
