# Pretraining in Practice: notes on the core

Measured 27 December 2026 on this machine: Intel Xeon (Sapphire Rapids, AVX-512, AMX-BF16), 4 cores,
15 GB RAM, Linux 6.18, no GPU. Timings vary by ±20% from run to run on this VM; treat them as guides.

## Files

| File | What it is |
|---|---|
| `core.py` | The project's code: 527 lines, 379 of them code (the rest docstrings, comments and blank lines). |
| `test_core.py` | Tests and timings: `python3 -s test_core.py` (3.5–4.5 minutes; `--quick` trains 30 steps instead of 300). |
| `test_equivalence.py` | Foundation Models Module 5 (NumPy) against PyTorch in float64 and float32 (30 s). |
The timings below are historical measurements from the Linux machine described above.
The original benchmark driver is not part of this checkout. Run `test_core.py` on Linux
from the course's `data/` directory. The course download has its own portable CPU
launchers and a separate replay test described in [the course README](../README.md).
`test_equivalence.py` reads the published NumPy source in the neighbouring `llm` course.

## Versions

- Python 3.11.18, PyTorch 2.16.0+cpu (MKL 2026.2, oneDNN 3.14.1, gloo), NumPy 2.4.6.
- **tokenizers 0.23.3, not 1.0.** `pip install tokenizers` now gives 1.0.1 (released December 2026), which
  encodes about ten times faster but has **no training API** (no `tokenizers.trainers`; Hugging Face says
  training will return later; transformers still uses 0.23). I installed 1.0.1 first, found this, and
  replaced it system-wide with 0.23.3. Checked: 1.0.1 loads a `tokenizer.json` saved by 0.23.3 and encodes
  the whole sample to identical ids, in 0.14 s instead of 1.3 s, but its `Tokenizer` has no `encode_batch`
  (one calls `tokenizer.compile()` first), so the two APIs differ for encoding too.
  **Action for the series:** `course.json` should list `tokenizers==0.23.3` in `pythonRequirements`
  (I did not edit it), and Lesson 2 should say why the version is pinned.

## Design decisions

### Data
- `read_documents(path="fineweb-edu-sample.jsonl.gz")` reads the sample by the plain relative path.
- **Split by document**, by `crc32(id) / 2^32 < 0.05`: stable whatever the order or size of the corpus.
  Result: 1,903 training documents (2,443,794 tokens) and 97 validation documents (105,081 tokens,
  402,835 bytes).
- **The tokenizer is trained on the training split only** (byte-level BPE, GPT-2's pre-tokenizer regex,
  the 256-character byte alphabet, `<|endoftext|>` as the only special token, id 0). With 8,192 tokens:
  3.92 bytes per token on the sample. Training is deterministic: the same `tokenizer.json` with 1 or 4
  Rayon threads, run after run.
- Each document is encoded, followed by end-of-text, into one `uint16` file per split, memory-mapped
  read-only. `prepare_data()` writes to a fresh `tempfile.mkdtemp()` folder that is deleted at exit,
  so two checker jobs never write the same file; pass `out_dir=` to keep the files (Lesson 2).
- **Bits per byte**: `token_bytes(tok)` gives each id's byte length (the byte-level alphabet spells each
  byte with one character, so it is the length of the token's string); end-of-text counts 0 bytes. The
  test checks that the validation tokens' bytes add up to the validation text's UTF-8 bytes exactly.
- **Loader**: random windows of T+1 tokens (windows may cross document boundaries), drawn with its own
  `numpy.random.Generator` (PCG64). Its `state_dict()` is the generator's state, which `torch.save`
  and `torch.load(weights_only=True)` handle (plain ints). **Every rank draws the starts of the whole
  global batch and keeps its slice**, so ranks never coordinate and DDP sees exactly one process's
  batch; that is what makes DDP and FSDP2 match single-process training in the tests. The loader takes
  0.07 ms per batch of 16 × 129 tokens: 30 million tokens/s against the model's 3,500.

### Model (`GPTConfig`, `GPT`)
- Options as asked: `norm` in {"none", "layernorm-post", "rmsnorm-pre"}, `pos` in {"learned", "rope"},
  `mlp` in {"relu", "swiglu"}, `kv_heads` < `heads` for grouped-query attention, `tied` on/off. Defaults
  are the modern decoder: RMSNorm pre-norm (eps 1e-5) with a final norm, RoPE (base 10,000), SwiGLU, tied.
  Post-norm has no final norm (each block already ends with one); "none" has no norm at all.
- Names follow Llama and TorchTitan: `tok_emb`, `pos_emb`, `blocks.i.attn.{wq,wk,wv,wo}`,
  `blocks.i.mlp.{w1,w2,w3}` (SwiGLU = `w2(silu(w1 x) * w3 x)`, as in Foundation Models Lesson 17),
  `blocks.i.norm1/norm2`, `norm`, `head`.
- **Separate q, k, v projections** (no fused qkv) and `view(B, T, -1, head_dim)`, so that tensor
  parallelism can split the heads with `ColwiseParallel` and the code infers each rank's local heads.
- **RoPE turns interleaved pairs (x[2i], x[2i+1])**, the convention of Foundation Models Lesson 17 (and
  of the original RoPE and Meta's Llama code), not Hugging Face's "rotate half". The tables are computed
  in float64 and stored as non-persistent buffers (not in the state dict).
- Attention is `F.scaled_dot_product_attention(..., is_causal=True, enable_gqa=...)`; on CPU it runs the
  flash-attention CPU kernel, in float32, float64 and bf16.
- SwiGLU's hidden width is 8/3 × width rounded up to a multiple of 32 (352 for width 128; 2,048 for
  768), so it has about the parameters of a 4 × width ReLU MLP; `hidden=` overrides it.
- `bias=True` adds biases to the MLP, the LayerNorms and the output layer, never to attention: that is
  exactly Module 5's toy decoder, which `test_equivalence.py` reproduces with `core.GPT`.
- **Initialisation**: Normal(0, 0.02) for every matrix and embedding, 0.02/sqrt(2L) for `wo` and `w2`
  (the projections that write to the residual stream), zero biases, unit gains. Seed torch before
  building a model (FSDP2 does not broadcast weights, so every rank must build the same model).
- `num_params()` counts a tied matrix once. `flops_per_token()` = 6 × (weights of every matrix that
  multiplies, the output layer included, the embedding lookups not) + 12 × L × width × T (attention
  scores and weighted values, full T × T, as in PaLM's MFU). The default model: 1,852,544 parameters,
  11.9 MFLOP per token. GPT-2 small's shape (V 50,304, T 1,024, d 768, L 12, tied): 124,373,760
  parameters, 855 MFLOP per token.
- `recompute=True` is activation checkpointing per block (`torch.utils.checkpoint`, non-reentrant):
  gradients identical bit for bit, 15% slower here.
- `generate(model, idx, n, temperature, top_k, seed)` samples with its own `torch.Generator`.

### Training
- **AdamW parameter groups**: weight decay 0.1 on the matrices of linear layers only. No decay on norm
  gains and biases (decay would pull a gain towards 0, not 1), **nor on the embedding tables**: AdamW
  decays every row at every step while a row learns only when its token appears, so decay erodes rare
  tokens. **With tied embeddings the shared matrix is treated as an embedding and not decayed** (nanoGPT
  decays it; OLMo 2 does not decay embeddings). betas (0.9, 0.95), eps 1e-8, PyTorch's default implementation:
  in 2.16 that is foreach on CUDA, XPU and MTIA tensors and the for-loop on CPU tensors
  (`_default_to_fused_or_foreach`); fused AdamW on CPU works but gave no measurable gain at these sizes.
- Schedules are plain functions of the step returning a multiplier: `wsd` (linear warmup, constant,
  **linear decay to `min_lr_ratio`, default 0, over the last 20% of steps**) and `cosine` (linear warmup,
  half cosine down to `min_lr_ratio` at the last step). The learning rate is set from the step at every
  step, so the scheduler's state is just the step number.
- `train_step`: learning rate, `accum` micro-batches (DDP's `no_sync()` on all but the last), bf16
  autocast around the forward pass only (`lm_loss` upcasts logits to float32), optional z-loss
  (`z_loss × mean(logsumexp²)`; the logged loss is the cross-entropy alone), clipping, update.
- **Clipping is written out (`clip_gradients`) instead of `nn.utils.clip_grad_norm_`**, because the
  latter fails when some parameters are DTensors and some plain tensors (tensor parallelism of the
  blocks only: "aten._foreach_norm got mixed torch.Tensor and DTensor"). It gathers each gradient's
  squared norm (`full_tensor()` for DTensors) and scales by max_norm/(norm + 1e-6), as PyTorch does.
- Logged statistics: mean cross-entropy (averaged over micro-batches and, under `torch.distributed`,
  over ranks), the gradient norm before clipping, and the **update/weight ratio**
  ‖θ_after − θ_before‖ / ‖θ_before‖ over all matrices (embeddings included), measured on logging steps
  only because it copies the weights. Seen in the default run: 2e-2 early, 1e-2 at the end of the
  stable phase, 2e-4 at the last decay step.
- `evaluate`: held-out loss over the first `max_windows` (default 64: 8,192 tokens, 0.7 s for the
  default model) consecutive non-overlapping windows of the split, always the same; `None` scores the
  whole split (105,081 tokens, 9 s). Returns nats per token and bits per byte.
- **Save/resume**: one `torch.save` of the model and optimiser state dicts, the loader state, the step
  and torch's RNG state; `load_checkpoint` into a freshly built model, optimiser and loader (with
  different initial weights, to prove they are overwritten). 100 + 100 steps equal 200 uninterrupted
  steps **bit for bit** (all weights `torch.equal`, every loss identical). The test model's checkpoint
  (0.63M parameters) is 7.6 MB: weights and Adam's two moments, 12 bytes per parameter.

### Many processes (`launch`)
- `launch(fn, world_size, *args)` forks `world_size` processes (`multiprocessing.get_context("fork")`),
  each `torch.set_num_threads(1)` and `init_process_group("gloo")` with MASTER_ADDR=127.0.0.1 and a
  60-second collective timeout, runs `fn(rank, world_size, *args)` and returns the results in rank
  order with tensors converted to NumPy (`to_numpy`). Gather DTensors with `full_tensor()` inside `fn`.
- **The port is a free one by default** (bound and released by the parent), not a fixed number: the
  checker runs up to 8 jobs at once, and two boxes on the same fixed port would collide. `port=` fixes it.
- A failing rank's traceback is sent back and raised in the parent as `RuntimeError("rank r failed: ...")`
  instead of hanging on the queue (without this a child's error is invisible: its stderr is the
  checker's captured copy).
- `launch` sets `TOKENIZERS_PARALLELISM=false` before forking: tokenizers 0.23 otherwise prints a
  warning (to fd 2) in every child forked after it encoded in parallel.
- Children's `print` output is lost in the checker (their `sys.stdout` is a copy of the captured
  buffer): return values and print in the parent.

## What the tests show (`test_core.py`, final run)

See the bottom of this file for the full output. Summary:
- Data: `prepare_data` 2.6–3.9 s over several runs (tokenizer training 1.6–2.1 s, encoding about 1.3 s,
  with tokenizers' own threads; 6.2–9.4 s with one Rayon thread); importing core (torch, NumPy) 1–2 s.
- All 72 configurations (3 norms × 2 positions × 2 MLPs × kv_heads 4/2/1 × tied/untied) give loss
  ln V ± 0.1 at initialisation and finite gradients.
- Default model (width 128, 4 layers, 4 heads, context 128, V 8,192), 300 steps of 16 × 128 tokens,
  WSD at 3e-3: held-out 9.037 → 6.215 nats per token (whole validation split; 3.287 → 2.340 bits per
  byte), 614,400 tokens in 146–187 s over two runs: **3,300–4,200 tokens/s single-threaded**
  (39–50 GFLOP/s). The sample after 300 steps: "The water cycle of the state of a tid of the “Bangmist
  H. Provrical Bak, the original research of a year".
- Exact resume: bit for bit (see above).
- DDP, 4 processes, global batch 16 × 2 micro-batches, 20 steps: losses within 6e-7 and weights within
  1.5e-6 of one process; FSDP2 (`fully_shard` per block, then the root): the same, rank 0 holding 155,728
  of 622,912 parameters. The differences are float32 summation order (gloo's all-reduce versus one
  process's batch mean), not bugs: the ranks agree with each other exactly.
- Tensor parallelism, 2 ranks (`ColwiseParallel` on wq, wk, wv, w1, w3; `RowwiseParallel` on wo, w2,
  embedding and head replicated): loss identical, gradients within 6e-9; 5 AdamW steps through
  `core.train`: losses identical, weights within 5e-6 (largest on a hidden unit whose gradients are tiny,
  where Adam's division magnifies rounding).
- Pipeline parallelism, 2 stages with `ScheduleGPipe` and 4 micro-batches, **untied** embeddings: weights
  within 4e-6 after 3 AdamW steps. With tied embeddings the first and last stages share a matrix and
  would need their two gradients summed between stages; not done here.
- Distributed checkpoint: an FSDP2 model saved with `torch.distributed.checkpoint` on 4 ranks loads on 2
  ranks with identical weights.

## Run in the site's checker

I ran a two-box page through `linear-algebra/tools/check.py` from a scratch course (with a `data/`
folder): box 1 pastes all of `core.py` and trains the default model for 60 steps with evaluation and a
sample; box 2 pastes `core.py` and compares DDP on 4 processes with one process for 10 steps. Both
outputs were recorded with `--update`, then reproduced exactly on a second check, with nothing on
stderr; the whole page, both boxes in parallel, took 38 s, and the Python download (which runs the
whole module as one script) also ran. So pasting the full core into a box works.

## Speed and budgets

### Throughput (training: forward, backward and AdamW; batch 16; tokens per second)

| Model | V | Params | MFLOP/token | fp32, 1 thread | fp32, 4 threads | bf16, 1 thread |
|---|---|---|---|---|---|---|
| tiny: w64, L2, h4, T64 | 8,192 | 0.63M | 3.9 | 6,500 | 9,900 (1.5×) | 6,700 (1.0×) |
| tiny | 4,096 | 0.37M | 2.3 | 12,300 | 17,500 (1.4×) | 11,600 (0.9×) |
| small: w128, L4, h4, T128 (default) | 8,192 | 1.85M | 11.9 | 3,300–4,200 | 10,500 (2.8×) | 4,500 (1.2×) |
| small | 4,096 | 1.33M | 8.7 | 5,100 | 13,600 (2.7×) | 6,000 (1.2×) |
| w192, L6, h6, T128 | 8,192 | 4.23M | 27.1 | 2,200 | 5,500 (2.5×) | 2,200 (1.0×) |
| w256, L4, h4, T128 | 8,192 | 5.31M | 33.4 | 1,900 | 4,500 (2.4×) | 3,200 (1.7×) |
| w384, L6, h6, T256 (batch 8) | 8,192 | 13.8M | 89.7 | 830 | 2,500 (3.1×) | 1,800 (2.2×) |

Single-threaded float32 reaches 25–80 GFLOP/s, rising with size. In the default model, matrix products
take 56% of the time and the softmax over 8,192 tokens (forward and backward) 16%.

### What fits in a lesson's 60 seconds

Fixed costs per compute box (each box is a fresh process): importing torch 2 s, `prepare_data()` 4 s
(up to 9 s when the checker's other jobs take the cores). The checker runs up to 8 boxes at once on 4
cores, so a box that takes 40 s on an idle machine can take 60–80 s in a full check (the hard limit is
180 s). I suggest **at most about 35 s of single-threaded training and evaluation per box**:

| Model | Tokens in ~35 s | For example |
|---|---|---|
| tiny (w64, L2, T64, V 8,192) | 220,000 | 200 steps of 16 × 64 |
| small, the default (w128, L4, T128, V 8,192) | 120,000 | 60 steps of 16 × 128 (the checker run above) |
| w192, L6 | 75,000 | 35 steps of 16 × 128 |
| w384, L6, T256 | 29,000 | a few steps, for throughput or memory measurements only |

Multi-process boxes: 4 processes on 4 cores, so use the tiny model and tens of steps: DDP of the tiny
model, 20 steps × 32 sequences, took 1.6–2.6 s on 4 processes (5.0–6.4 s on one); FSDP2 3.5–4.5 s.

Two data points for planning lessons:
- **Vocabulary**: at the same wall time (about 55 s), the default model with V 8,192 (100 steps)
  reached 2.618 bits per byte and with V 4,096 (160 steps, 1.4× the tokens per second) 2.697: keep 8,192.
- **Learning rate**, tiny model, 150 steps: 1e-3 → 2.619, 3e-3 → 2.614, 1e-2 → 2.607, 3e-2 → 2.640
  bits per byte: a flat optimum near 1e-2 at this length. The default 3e-3 is safe.

## What does and does not work on CPU

- **Threads and reproducibility.** One thread is reproducible run after run, bit for bit. Two or four
  threads are each reproducible with themselves but differ from one thread: after 30 steps of the default
  model the loss was 7.38393 (1 thread), 7.38499 (2), 7.38494 (4), which already differs at the third
  decimal. Four threads train 2.5–3× faster than one for the small and larger models (1.5× for the tiny
  one). So `core` calls `torch.set_num_threads(1)` on import; a lesson that shows threads must not print
  numbers that depend on them.
- **Readers' machines.** Single-threaded float32 bits also depend on the instruction set that MKL and
  PyTorch's kernels pick. Simulating an AVX2 machine (`ATEN_CPU_CAPABILITY=avx2
  MKL_ENABLE_INSTRUCTIONS=AVX2`) and one with no vector kernels, a 60-step run of the default model gave
  training losses 7.150734 / 7.152945 / 7.152671 and held-out losses 7.154248 / 7.154798 / 7.154284
  (bits per byte 2.602 in all three). So: held-out losses to 3 decimals and bits per byte reproduced;
  a single batch's training loss can move in the third decimal. Print held-out numbers to 3 decimals,
  training losses to 2 if the page claims they reproduce elsewhere; float64 (Lesson 1) is robust.
- **`torch.compile` works** (Inductor generates C++ and compiles it with the system g++, which a reader
  also needs). Cold compilation of the default model's training step: 26–39 s; with the on-disk cache
  warm (`/tmp/torchinductor_<user>`), 1.6 s. Speed-up only 7–10% here (3,850 → 4,120–4,260 tokens/s).
  It is deterministic (the same weights, bit for bit, cold or warm), but its weights differ in the last
  bits from eager mode (the loss agreed to all printed digits after 40 steps). No warnings on stderr. A
  lesson can show it, but the first compile eats half a box's budget, and in the checker whether the
  cache is warm depends on what ran before: do not print compile times.
- **bf16 autocast works** and helps only where the CPU has bf16 matrix units (this one has AMX-BF16 and
  AVX512-BF16): 1.0–1.2× for the small models, 1.7–2.2× for widths 256–384, single-threaded. Over 200
  steps of the default model: 88 s against 110 s, held-out 6.433 against 6.454 nats (2.422 against 2.430
  bits per byte): no harm to the loss at this scale, but a different trajectory. On a CPU without bf16
  units it is typically slower than float32, so checked examples should run float32 and present bf16's
  speed as this machine's, not a general fact.
- **Fused AdamW** (`fused=True`) works on CPU; no measurable gain at 2M parameters (3,350 against 3,210
  tokens/s, within noise).
- **Activation checkpointing** works: identical gradients, 3,970 → 3,390 tokens/s (15% slower).
- **Memory on CPU**: there is no `max_memory_allocated` as on CUDA, and the profiler's
  `profile_memory=True` reports allocations per operator, not the peak. A deterministic measure that
  works (and can be printed in checked output) is to count the bytes of the tensors autograd saves for
  the backward pass with `torch.autograd.graph.saved_tensors_hooks` (skipping parameters and repeats).
  Default model, batch 16 × 128: 155.2 MiB in float32, 128.3 MiB with bf16 autocast, 71.1 MiB with
  `recompute=True` (what remains is mostly the output layer: the 16 × 128 × 8,192 logits are 64 MiB in
  float32). Parameter and optimiser memory per rank is counted exactly from the shards
  (`p.to_local().numel()`), as `test_core.py` does for FSDP2.
- **`torch.profiler`** works; it writes two `USDT: ... profiler_start/stop` lines to file descriptor 2
  (C++), which the checker does not capture from Python's stderr, so they do not fail a check, but a
  reader running the download sees them.
- DDP, FSDP2 (`fully_shard`), tensor parallelism (`parallelize_module`), pipeline parallelism
  (`PipelineStage`, `ScheduleGPipe`) and `torch.distributed.checkpoint` with resharding all work on
  CPU with gloo, with the project's GPT (see the tests).

## Module 5 in PyTorch (`test_equivalence.py`)

The script takes Module 5's Python block from its page and runs it up to the training runs, then builds
the same decoder twice in PyTorch and copies the NumPy weights in: (A) a direct port with Module 5's
parameter names and `x @ W` products, and (B) `core.GPT` with `norm="none", pos="learned", mlp="relu",
hidden=64, heads=1, tied=False, bias=True`. AdamW uses Module 5's groups (decay on every matrix,
embeddings included), lr 3e-3, betas (0.9, 0.95), eps 1e-8, decay 0.1, and the batches come from the
same NumPy generator.

The current sampler includes the last complete input and target window. The following
measurements come from a separate macOS CPU replay using Python 3.12, NumPy 2.4.6 and
PyTorch 2.16. The script now checks the initial comparisons, ten updates and all four
held-out measurements, with tolerances for differences in kernel arithmetic.

| Comparison (two blocks) | Largest difference |
|---|---|
| Loss at initialisation, float64 (3.523916932661) | 0 (A), 4.4e-16 (B) |
| Gradients at initialisation, float64 | 1.2e-16 (A), 9.7e-17 (B) |
| Weights after 10 AdamW steps, float64 | 3.6e-15 (A), 3.1e-15 (B) |
| Held-out bits after 0/100/300/1,000 steps, float64 | 1.3e-14 (A), 1.2e-14 (B) |
| The same in float32 | 2.0e-3 (A), 1.3e-3 (B) |

NumPy and both float64 ports print 5.070, 2.790, 2.536 and 2.479 bits per token.
The direct float32 port prints 5.070, 2.790, 2.538 and 2.481. The float32
`core.GPT` port with the original decay groups prints 5.070, 2.790, 2.535 and 2.480.

## Things lesson authors must know

1. Keep each compute box self-contained. For multiprocessing, put worker functions
   at module scope and protect the parent entry point with a `__main__` guard. Use the
   download launchers for portable labs. The original project launcher uses Linux `fork`.
2. **Never print timings, tokens per second or speed-ups in checked output**: they change on every run.
   Print them in `norun` blocks or describe them in prose as this machine's measurements.
3. Pin `tokenizers==0.23.3` (see Versions).
4. `core` sets `torch.set_num_threads(1)` on import, and `launch` sets it in each child.
5. Seed torch before building any model (`torch.manual_seed(0); model = GPT(cfg)`); every rank of a
   multi-process run must build the same model.
6. Under DDP, FSDP2 or TP, compare a run with one process by losses (equal to 4 decimals here) or with a
   tolerance (1e-5 on weights after 20 AdamW steps; 1e-4 for TP), not bit for bit: summation order
   differs, and Adam magnifies tiny differences where gradients are near zero.
7. Pipeline parallelism needs untied embeddings unless the lesson sums the shared matrix's gradients
   across the first and last stages. The `Stage` wrapper in `test_core.py` (embedding and first half of
   the blocks; second half, final norm and head) is a starting point for Lesson 7.
8. Tensor parallelism: `heads` and `kv_heads` must be divisible by the number of ranks. Parallelising
   only the blocks leaves embeddings, norms and head as plain replicated tensors; `core.clip_gradients`
   and AdamW handle the mix (`nn.utils.clip_grad_norm_` does not).
9. FSDP2 synchronises gradients at every micro-batch under accumulation (correct, just more traffic);
   `model.set_requires_gradient_sync(False)` on all but the last micro-batch would avoid it.
10. Not included: μP (Lesson 4's sweep with μP needs per-group learning-rate and initialisation scaling
    by width and an output multiplier), QK-norm, dropout (pretraining uses none), a multiple-choice
    scorer (Lesson 11), safetensors export (Lesson 11).
11. Child processes cannot print in the checker; `launch` returns what `fn` returns.

## Full output of the final `test_core.py` run

```
== Data: tokenizer, memmap, split by document
  2000 documents, 9,951,411 characters, 9,985,877 bytes; read in 0.10 s
  tokenizer training alone: 1.60 s; prepare_data (train tokenizer, encode, write both files): 2.85 s
  vocabulary 8192, end-of-text id 0
  train: 1903 documents, 2,443,794 tokens; validation: 97 documents, 105,081 tokens, 402,835 bytes
  bytes per token 3.918 (end-of-text tokens included), 3.921 (excluded)
  PASS  same tokenizer when trained twice
  PASS  token bytes add up to the validation text's bytes
  PASS  dtype uint16 memmap
  PASS  one end-of-text per document
  PASS  decoding the first validation document gives its text
  PASS  no document in both splits

== Loader: resume reproduces the next 100 batches
  PASS  100 batches identical after restoring the state
  PASS  targets are inputs shifted by one
  loader: 0.06 ms per batch of 16 x 129 tokens (35,150,052 tokens/s)

== Every configuration: norm x pos x mlp x GQA x tied, forward and backward
  PASS  72 of 72 configurations give loss ln V +- 0.1 at initialisation and finite gradients
  default config GPTConfig(vocab=8192, context=128, width=128, layers=4, heads=4, kv_heads=4, hidden=0, norm='rmsnorm-pre', pos='rope', mlp='swiglu', tied=True, bias=False, rope_base=10000.0, recompute=False)
  parameters 1,852,544; training FLOPs per token 11,894,784
  GPT-2 small shape (V 50304, T 1024, d 768, L 12, ReLU MLP, learned positions, tied): 124,373,760 parameters, 855 MFLOP per token
  PASS  GPT-2 small shape has about 124M parameters  (124,373,760)

== Training the default model: width 128, 4 layers, 4 heads, context 128, vocabulary 8192
step   50  loss 7.349  grad norm 0.420  update/weight 1.9e-02  lr 3.0e-03
step  100  loss 6.872  grad norm 0.712  update/weight 1.6e-02  lr 3.0e-03
step  150  loss 6.628  grad norm 0.476  update/weight 1.4e-02  lr 3.0e-03
step  200  loss 6.451  grad norm 0.497  update/weight 1.2e-02  lr 3.0e-03
step  250  loss 6.428  grad norm 0.590  update/weight 9.5e-03  lr 2.6e-03
step  300  loss 6.280  grad norm 0.433  update/weight 2.0e-04  lr 5.0e-05
  held-out before: 9.037 nats/token, 3.287 bits/byte (64 windows, 8,192 tokens, 0.64 s)
  held-out after:  6.268 nats/token, 2.280 bits/byte; whole split: 6.215 nats/token, 2.340 bits/byte (104,960 tokens, 7.5 s)
  300 steps, 614,400 tokens in 145.7 s: 4,216 tokens/s single-threaded, 50.1 GFLOP/s
  PASS  loss falls
  PASS  ln V at initialisation  (9.037 vs 9.011)
  PASS  sampling is reproducible
  sample: 'The water cycle of the state of a tid of the “Bangmist H.\nProvrical Bak, the original research of a year'

== Other code paths: bf16 autocast, z-loss, cosine, accumulation, no clipping, recompute
  PASS  bf16 + z-loss + cosine + accumulation run  (loss 8.644)
  PASS  activation recomputation gives the same gradients, bit for bit
  PASS  schedules

== Exact resume: 100 steps, save, resume for 100, against 200 uninterrupted
  PASS  resumed weights equal the uninterrupted run's, bit for bit
  PASS  losses of steps 101-200 identical
  checkpoint 7.6 MB; final loss 7.2140; 400 steps in 23.9 s

== DDP and FSDP2 on 4 processes against one process, same global batch (16 x 2 micro-batches)
  PASS  DDP: losses and weights match one process  (largest difference: loss 6.0e-07, weights 1.5e-06; 1.6 s against 5.0 s)
  PASS  DDP: ranks agree on the loss
  PASS  FSDP2: losses and weights match one process  (largest difference: loss 6.0e-07, weights 1.1e-06; 3.5 s against 5.0 s, parameters held by rank 0: 155,728 of 622,912)
  PASS  FSDP2: ranks agree on the loss

== Tensor parallelism (2 ranks) and pipeline parallelism (2 stages, GPipe) against one process
  PASS  TP: loss and gradients match  (loss difference 0.0e+00, gradients 5.6e-09; block parameters per rank 49,408 of 98,560; 1.0 s)
  PASS  TP: 5 AdamW steps with core.train match  (largest difference: loss 0.0e+00, weights 4.3e-06 (Adam magnifies rounding where gradients are tiny))
  PASS  PP: weights after 3 steps match  (largest difference 3.8e-06; 0.7 s)

== Distributed checkpoint: FSDP2 model saved on 4 ranks, loaded on 2
  PASS  weights loaded on 2 ranks equal those saved on 4

== launch reports a failing rank
  PASS  error raised with the child's traceback

0 failure(s)

real	3m24.233s
user	2m57.519s
sys	0m46.396s
```

## Found while writing the lessons

- **RoPE tables under FSDP2's bf16 policy.** With `MixedPrecisionPolicy(param_dtype=torch.bfloat16)`, the
  default `cast_forward_inputs=True` casts every block's floating-point inputs, including the RoPE cosine
  and sine tables, to bf16 (errors up to 2^-9). Lesson 6's GPU script computes `rotate` in fp32 and casts
  back to the input's dtype, and passes `cast_forward_inputs=False` to the blocks' `fully_shard`. The
  checked lessons train in float32, so `core.py` is unchanged.
- **Tied embeddings in checkpoints.** The state dict holds both `tok_emb.weight` and `head.weight`, the
  same tensor, so a distributed checkpoint writes the matrix twice (Lesson 6).
- **GPU syncs.** `train_step` calls `.item()` per micro-batch and `clip_gradients` calls `float()` per
  tensor; on a GPU each forces the host to wait (Lesson 3). GPU scripts use their own step (Lessons 3, 5).
- **Evaluating under DDP.** Evaluating on rank 0 alone through the DDP wrapper can hang, because DDP's
  forward may begin with a buffer broadcast; evaluate through `model.module` (Lesson 5).
- **A rank that hangs without exiting.** `launch` waits on `queue.get()` with no timeout. The other ranks'
  collectives time out after 60 s and they report, but a rank stuck outside a collective never reports, and
  the parent then waits for ever. Lesson 8's copy adds a `timeout`, a grace period after the first failure
  (killing ranks that have not reported, as torchrun does) and a `JobFailed` naming the earliest failure.
- **PyTorch 2.16's NCCL backend** in the open-source build is `ProcessGroupNCCL2`: it reads
  `TORCH_NCCL_ASYNC_ERROR_HANDLING` (default 3), `TORCH_NCCL_BLOCKING_WAIT` and `TORCH_FR_BUFFER_SIZE`
  (default 2,000; `TORCH_NCCL_TRACE_BUFFER_SIZE` still accepted), not `TORCH_NCCL_HEARTBEAT_TIMEOUT_SEC`
  or `TORCH_NCCL_ENABLE_MONITORING` (Lesson 8). The flight recorder records gloo collectives too.
- **DDP imports `torch._dynamo` lazily** at construction, about 3.7 s in every forked rank; import it in
  the parent before forking (Lesson 8).
