# Pretraining in Practice: plan

Draft for approval, 26 December 2026. Chinese title: 预训练实战.

## Why this series

The site explains pretraining thoroughly. Foundation Models and Pre-training (20 lessons) covers the
objectives, data, scaling laws, stability, the modern decoder, long contexts and the anatomy of a run,
with every experiment at toy scale in NumPy. The AI series pretrains a small GPT on TinyStories on one
device (Module 8, Lab 2). Systems for AI explains how a GPU runs a kernel, what communication costs and
what a training step holds.

What no series does is take a reader through *running* a pretraining job with the tools real teams use:
PyTorch on one device made fast, then on many devices with data, sharded, tensor, pipeline and context
parallelism, launched on a cluster, checkpointed, monitored, evaluated and released. That is the gap
between understanding pretraining and doing it. This series closes it with one project that grows from
a laptop to a multi-GPU run: a GPT-2-small-class model (about 124 million parameters) pretrained from a
budget to a model card.

## Who it is for

Engineers and software architects who have read Foundation Models and Pre-training (or AI Module 8) and
want to train a model, or to plan the infrastructure for a team that will. They know Python and the
ideas; they need the engineering: which API, which configuration, which number to watch, what breaks.

## Where it lives

`tutorial-sources/pretrain` (id `pretrain`), published to `docs/tutorials/pretrain`, with a card on the
tutorials page after Foundation Models and Pre-training. Same toolchain and short-lesson format as
Foundation Models and Pre-training, in English and Chinese.

## Format

- Front matter, sections, examples with `check` blocks, three exercises (★, ★★, ★★★) with solutions, a
  three-question quiz and "Elsewhere on this site", as in the other short-lesson series.
- **Two kinds of code.** *Checked* code runs on an ordinary CPU with Python, NumPy and PyTorch, is
  seeded, and reproduces its recorded output, as now. *Scale* code is the same script configured for
  GPUs and clusters; it is shown in `norun` blocks, with configurations and expected numbers taken from
  published reference runs (cited) or from runs you make (Decision 2). Every scale script has a checked
  CPU rehearsal with the same code path, so a reader can debug it on a laptop before renting GPUs.
- **Many devices on one CPU.** Multi-device lessons start several processes on the CPU with PyTorch's
  `gloo` backend, so DDP, sharding, tensor and pipeline parallelism run for real at toy size, with
  their communication and memory measured. (To be prototyped first: see Risks.)
- **One running project.** Each lesson adds a piece to the same codebase, a single-file trainer of a
  few hundred lines in the spirit of nanoGPT, growing to the modern decoder, sharded training and
  evaluation. The Python download is that codebase at the end of each lesson.

Notation as in Foundation Models and Pre-training: N parameters, D tokens, C ≈ 6ND, L layers, width d,
heads h, vocabulary V, context T, global batch B.

## The lessons

### Part 1: One device

#### 1. From NumPy to PyTorch
Foundation Models' toy decoder rebuilt with tensors, `autograd` and `nn.Module`, checked against the
NumPy model: the same weights give the same loss and gradients to within rounding. AdamW and the
schedule as PyTorch objects; parameter groups (no decay on gains and biases); seeding and determinism.
*Checked:* the equivalence test, and Foundation Models' Module 5 run (2.479 bits) reproduced to within the rounding of 32-bit arithmetic.

#### 2. Data for one machine
Train a byte-level BPE tokenizer on a real corpus; tokenize it once into a memory-mapped array of
`uint16` tokens with end-of-text separators; a sampler that draws training windows, a held-out split
by document, and a loader whose position is part of the checkpoint so a resumed run sees exactly the
batches it would have. Throughput of the loader against the model. Pointers to Foundation Models
Lessons 3 and 19 for the ideas. *Checked:* tokenizing and loading a public-domain corpus (Decision 4),
and a resume that reproduces the next 100 batches exactly.

#### 3. Making one device fast
Where the time goes, measured: `torch.profiler`, tokens per second and model FLOPs utilisation (MFU)
computed honestly. The levers: bf16 autocast and what stays fp32; fused attention through
`scaled_dot_product_attention`; `torch.compile`; fused AdamW; gradient accumulation to reach a global
batch; activation checkpointing to trade compute for memory. *Checked:* each lever's effect on CPU
(where it has one) and its effect on memory; *scale:* published GPU throughput for the same model and
the MFU it implies.

#### 4. The modern decoder, trained
The project's model becomes Foundation Models Lesson 17's decoder: RMSNorm, RoPE, SwiGLU, grouped-query
attention, tied embeddings, scaled initialisation. A learning-rate sweep at small width (with μP, so it
carries to the full width), a warmup–stable–decay schedule, gradient clipping and the z-loss, logging of
loss, gradient norm and update ratio. *Checked:* a CPU run on the corpus with its loss curve and
samples; *scale:* the 124M configuration.

### Part 2: Many devices

#### 5. Data parallelism
`torch.distributed`: process groups, ranks, collectives (all-reduce, all-gather, reduce-scatter) and
what each costs (Systems for AI, Module 7). DDP: gradient buckets, overlapping communication with the
backward pass, the global batch and the learning rate, keeping ranks' data and randomness consistent,
`torchrun`. *Checked:* four CPU processes training the project with DDP, matching single-process
training step for step, with the bytes each rank sends.

#### 6. Sharding: ZeRO and FSDP
ZeRO's three stages as memory arithmetic (Foundation Models Lesson 12's 16 bytes per parameter, divided);
FSDP2's `fully_shard`, its all-gather and reduce-scatter per layer, prefetching, mixed-precision
policies and CPU offload. Distributed checkpoints with `torch.distributed.checkpoint`, saved
asynchronously and resharded on resume to a different number of ranks. *Checked:* memory per rank
under each stage, measured; a checkpoint saved on four processes and resumed on two.

#### 7. Tensor, pipeline and context parallelism
Splitting a layer: column- and row-parallel matrices for the MLP and attention, the two all-reduces per
block, and why tensor parallelism stays inside a node; DTensor and its parallel plans. Splitting the
stack: pipeline schedules (GPipe, 1F1B, interleaved) and the bubble. Splitting the sequence: context
parallelism and ring attention for long contexts (Foundation Models Lesson 19). Composing them into a
layout for thousands of GPUs, as TorchTitan and Megatron-LM configure it, with communication volume per
step. *Checked:* tensor and pipeline parallelism on CPU processes, matching the unsplit model; the
bubble measured against the formula.

#### 8. Clusters and jobs
Launching on Slurm and on Kubernetes; containers; NCCL's environment, topology and the network it
needs; storage for data and checkpoints and the bandwidth they demand. Keeping a job alive: elastic
restarts, heartbeats and timeouts, finding a straggler, debugging a hang, and the checkpoint interval
of Foundation Models Lesson 20. Monitoring with a metrics store and alerts. *Scale:* annotated job
scripts and configurations; *checked:* a fault injected into a CPU run and recovered from its last
checkpoint, and the interval arithmetic.

### Part 3: The run

#### 9. Planning a run
From a budget to a plan: model size and tokens (compute-optimal or over-trained for inference), the
memory plan per GPU, the parallel layout, expected throughput and MFU, GPU-hours and cost, checkpoint
interval and storage, an evaluation schedule, and a risk register. A worked plan for the 124M model and
one for a 1-billion-parameter model. *Checked:* every number of both plans.

#### 10. Running and steering it
Launch, then watch: loss per source, gradient norm, update ratio, attention-logit and log-normaliser
statistics, throughput. What to do about a spike (Foundation Models Lessons 12 and 20), a slow node, a
data bug. Mid-run changes: batch-size ramp, mixture changes, annealing on high-quality data and
checkpoint averaging; small annealing runs to choose data. *Checked:* the project's CPU run steered
through an injected spike and finished with an anneal and an average.

#### 11. Evaluating and releasing
Evaluation during and after training with lm-evaluation-harness and the OLMES conventions: cloze and
multiple-choice formats, few-shot prompts, normalisation, intervals (Foundation Models Lesson 13);
decontamination checks; checking the run against a scaling law fitted to your own small runs. Release:
exporting weights as safetensors, the Hugging Face format and tokenizer files, a model card, a datasheet
and licence. *Checked:* scoring the CPU model on a small multiple-choice set with intervals; the export
round-trips.

#### 12. Capstone: a 124M model from budget to model card
The whole project as one reproducible recipe on a rented multi-GPU node: configuration, data, launch,
monitoring, expected loss and benchmark curves from published reproductions of GPT-2 small, the
evaluation and the model card. *Checked:* the full pipeline rehearsed end to end on CPU at toy size;
*scale:* the recipe, with costs.

## Demonstrations

In the shared widget script, tested like the others:

1. `layout` (Lessons 7 and 9): choose a model, a GPU and a number of GPUs, set data, tensor, pipeline
   and context parallelism, and see memory per GPU, communication per step and the pipeline bubble.
2. `pipeline` (Lesson 7): step through GPipe and 1F1B schedules and watch the bubble shrink with more
   micro-batches.
3. `checkpoint` (Lessons 8 and 10): set the save time, the failure rate and the restart time, and see
   the best interval and the share of the run lost.

## Series files

`course.json` (id `pretrain`, Python requirements NumPy and PyTorch), `src/en` and `src/zh` with an
introduction, twelve lessons, a formula sheet, a glossary and a guide to common mistakes; the project
code as the Python download; a card on `docs/tutorials/index.md`.

## Links back

"Pretraining-practice" tips from AI Module 8 (its labs and its operations section), Systems for AI
Modules 4–8, and Foundation Models and Pre-training Lessons 5, 11, 12, 17, 19 and 20, in English and
Chinese, as for the earlier refreshers.

## Checking and review

As before: every number in a `check` block, both languages pass `check.py`, every seeded example
reproduces its output, a fresh-eyes review of each part before translation, the demonstrations tested
against their formulas in both languages, every page checked for maths rendering, page errors, broken
links and phone width. Scale claims cite their source; no GPU number is presented as measured here.

## Risks

1. **No GPU here.** Every GPU number is cited or comes from your runs (Decision 2); the checked code
   proves correctness and relative effects, not GPU speed.
2. **PyTorch on CPU in the checker.** Needs a CPU build of PyTorch (Decision 3) and a check that the
   worker can start several processes from a code block (fork start method with `gloo`). DDP on CPU is
   routine; FSDP2, DTensor tensor parallelism and pipeline schedules on CPU must be prototyped before
   Part 2 is written. Where one does not run on CPU, that lesson's example falls back to a simulation of
   the same communication pattern, and says so.
3. **Run time.** Every checked block must finish within the checker's limit on four cores; multi-process
   examples use models of a few hundred thousand parameters.
4. **API drift.** PyTorch's distributed APIs change quickly; the series pins one PyTorch version and
   names it on every page that depends on it.

## Out of scope

Post-training (AI Module 9), serving (AI Module 10), writing GPU kernels (a possible Triton series),
building a web-scale corpus (a possible companion series: crawl processing, classifiers and
deduplication at scale with real tools), and buying or operating hardware.

## Decisions for you

1. **Scope:** twelve lessons in three parts as above, or a shorter version (for example Parts 1 and 2
   plus the capstone, nine lessons)?
2. **GPU numbers:** cite published reference runs only, or should the scale blocks also record outputs
   from runs you make on your own or rented GPUs?
3. **Network for the work:** allow `download.pytorch.org` (CPU builds of PyTorch) and `huggingface.co`
   (datasets and tokenizer files) for this environment when work starts. Without them the checked code
   is limited to what PyPI's PyTorch build and GitHub-hosted corpora allow.
4. **Corpus for the checked runs:** a public-domain corpus reachable from here (for example Project
   Gutenberg texts mirrored on GitHub), or a sample of FineWeb-Edu once `huggingface.co` is allowed.
5. **Alongside:** Chinese with each part, the three demonstrations, and the links back, as for the other
   series?
6. **Afterwards:** the web-scale corpus companion and a Triton kernels series, later or not at all?

## Decisions (26 December 2026)

Approved as drafted:
1. Twelve lessons in three parts.
2. GPU numbers are cited from published reference runs; scale blocks can later record runs you make.
3. `download.pytorch.org` and `huggingface.co` are requested for this environment when work starts.
4. The checked runs use a sample of FineWeb-Edu once `huggingface.co` is reachable, and public-domain
   texts mirrored on GitHub otherwise.
5. Chinese alongside each part, the three demonstrations, and the links back.
6. The web-scale corpus companion and a Triton series are left for later.

Work starts by prototyping PyTorch on CPU in the checker (Risk 2) before Part 1 is written.

## Changes made while writing

1. **Risk 2 retired.** With the CPU build of PyTorch 2.16.0 and the `gloo` backend, a checked code
   block can fork processes that run DDP, FSDP2 (`fully_shard`), tensor parallelism
   (`parallelize_module`), pipeline parallelism (`ScheduleGPipe`) and distributed checkpoints
   (saved on four ranks, loaded on two); each matched a single-process reference exactly and
   reproduced in the checker. Results cross processes as NumPy arrays, not tensors.
2. **Data.** `data/fineweb-edu-sample.jsonl.gz` holds the first 2,000 documents of one FineWeb-Edu
   shard (about 2.16 million GPT-2 tokens, 3.9 MB), with its attribution in `data/DATA.md`. The
   checker now copies a course's `data/` folder beside the code it runs and into the Python
   download (an opt-in change to `calc.py` and `check.py`; series without `data/` are unaffected),
   so examples read the sample by a plain relative path, offline.
3. The PyTorch index serves its wheels from `download-r2.pytorch.org` and Hugging Face its files from
   `us.aws.cdn.hf.co`; both were allowed alongside the hosts in Decision 3.
4. **Fixed shapes.** Lesson 9 fixed the series' two models: the 124M model (L 12, d 768, 12 heads, SwiGLU
   2,048, GPT-2's vocabulary padded to 50,304, tied, RMSNorm, RoPE; 123,587,328 parameters) and a 1B model
   with TinyLlama's blocks and the same vocabulary, tied (1,071,998,976 parameters). Every lesson uses the
   batch notation b (sequences per micro-batch), m (micro-batches per step), W (data-parallel ranks).
5. **What the memory estimate describes.** The series' activation estimate, 12d + 4d_kv + 6d_ff bytes per
   token per layer, is what compiled code keeps (measured within 1.07–1.14 times on the project's block).
   Eager PyTorch keeps 1.6–1.8 times as much (Lessons 3 and 6), so Lesson 6's uncompiled 1B script runs
   8 sequences per GPU, and an eager loss with the z-loss holds about 22V bytes per token, so the
   capstone compiles the loss too. Lesson 9 states both; the layout demo is labelled accordingly.
6. **Things found in PyTorch 2.16 on the way**, each tested and stated in its lesson: the open-source NCCL
   backend (`ProcessGroupNCCL2`) and the variables it reads; torchrun's restarts reusing one key-value
   store (scripts use an attempt prefix); FSDP2's mixed precision casting the RoPE tables; the 1F1B
   schedule's informational action list mislabelling the last rank; DDP's first-step single bucket;
   evaluating on rank 0 through the DDP wrapper can hang.
7. **Reviews.** Each part had an independent review (lessons 1–4, 5–8, 9–11, 12); every finding was fixed
   or answered, and the claims the drafters based on seed reruns were rerun by the reviewers.
