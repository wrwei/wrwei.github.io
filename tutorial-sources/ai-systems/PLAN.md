# Systems for AI, from Threads to GPU Clusters: plan

Agreed 25 December 2026, with the recommended choices; the decisions are at the end. Written as eight lessons in English and Chinese.

## Why this series

A survey of the sources (December 2026) shows that the site already teaches most of the large-scale
engineering, with derivations, numbers and labs:

| Topic | Where it is taught now |
|---|---|
| Processes, threads, scheduling; races, locks, deadlock | Computer Science Fundamentals 10 ("Processes and threads", "Race conditions, locks and deadlock", Lab 2) |
| Caches and locality | Computer Science Fundamentals 9 ("Caches and locality", Lab 2) |
| Online softmax and tiled attention | AI Module 6 ("FlashAttention and the online softmax", Lab 3) |
| Memory accounting, data parallelism, ring all-reduce, ZeRO, FSDP | AI Module 8 ("Memory accounting", "Data parallelism, ZeRO and FSDP", Lab 4) |
| Tensor, pipeline and context parallelism, the pipeline bubble | AI Module 8 ("Tensor, pipeline and context parallelism; choosing a layout") |
| Expert parallelism, checkpoints and failures | AI Module 8 ("Architecture at scale…", "What breaks, and how a long run is operated") |
| Prefill and decode, roofline, KV cache, datasheets | AI Module 10 (sections 1–4, Labs 1–2) |
| Batching, paged attention, quantisation, speculative decoding | AI Module 10 (sections 5–9, Labs 3–5) |
| Latency metrics, Little's law, the M/M/1 queue | AI Module 10 ("Measuring latency: metrics, load tests and SLOs") |
| Number formats, FLOPs, bytes, the roofline | Maths for AI 19 and 20 |

What no series teaches is the layer underneath. The survey found nothing on Python's threads,
processes and asyncio, atomic operations and memory models, producer–consumer queues, how a GPU executes
a kernel (streaming multiprocessors, warps, shared memory, coalescing), kernel fusion, a general cost
model for communication (latency and bandwidth terms, tree against ring, PCIe), or how to measure
performance honestly.

This series teaches that layer in eight lessons, and does not repeat AI Modules 8 and 10: where a lesson
needs their results, it links to them. It ends by costing a whole training step, which ties the layer
underneath to the layouts AI Module 8 describes.

## Who it is for

Readers who program in Python and know what a matrix product and a transformer are (AI Modules 2 and 6).
Computer Science Fundamentals 9–10 and Maths for AI 20 help, and the lessons link to them. No GPU is
needed.

## Where it lives

**Recommended:** a new series, `tutorial-sources/ai-systems`, in the short-lesson format of Maths for
AI, built with the same toolchain (`course.json`, `src/en` and `src/zh`, `check.py`, `build.mjs`). It is
published at `docs/tutorials/ai-systems`, with a card on the tutorials page after the AI series.

**Alternative:** long modules in the AI series' format (10–15 hours each, with labs and paper guides).
They would go deeper, but would take several times longer to write and could not be checked line by
line in the same way.

## Format

As in Maths for AI (see `tutorial-sources/ai-maths/src/en/module_20.md`):

- Front matter: `title`, `part`, `minutes` (80–90; lesson 8, 100), `needs`, `lead`, `goals` (three; lesson 8, four).
- Two or three sections. Worked examples in `::: example` blocks, every number confirmed by a `check`
  block.
- One `::: compute` Python example per lesson, using the standard library and NumPy. Where real
  behaviour depends on the machine (thread timings, multi-process runs), the checked example is a
  deterministic simulation, and the real experiment follows as a `norun` block for the reader to run.
  Optional PyTorch experiments (for example a real all-reduce across processes on one CPU) are run here
  once before publishing. Code that only a GPU can run is kept to short, standard snippets that fall back
  to the CPU.
- Three exercises (★, ★★, ★★★) with worked solutions, and three self-check questions. Lesson 8, the capstone, has a fourth ★★★ exercise and a fourth question, added after the Part 3 reviews.
- A last section, "Elsewhere on this site", linking the AI series, Maths for AI and Computer Science
  Fundamentals.
- A formula sheet, a glossary and a guide to common mistakes.
- English and Simplified Chinese.

Notation and figures as in the AI series: FLOPs for a count, FLOP/s for a rate, FLOP/byte for intensity;
P_peak, BW, I and the ridge point I*; MFU; decimal GB and TB/s; layouts written DP × TP × PP; the H100
SXM at 989 TFLOP/s and 3.35 TB/s; NVLink at about 450 GB/s and InfiniBand at about 50 GB/s per GPU.
6ND is labelled as a shortcut, as AI Module 6 asks.

## The lessons

Eight lessons in three parts.

### Part 1: Concurrency in practice

#### 1. Threads, processes and asyncio in Python

80 minutes. Needs: Python; Computer Science Fundamentals 10 ("Processes and threads").
Lead: Choose between threads, processes and an event loop for a Python job, and predict how much faster
it can get.

Goals:
- Explain what the global interpreter lock (GIL) blocks, and why NumPy and PyTorch still use several
  cores.
- Choose threads, processes or asyncio for a task that computes or one that waits.
- Bound speed-up with Amdahl's law, and scaled speed-up with Gustafson's.

Sections and worked examples:
1. *The GIL.* One thread runs Python bytecode at a time; native code releases the lock. CPython's
   optional free-threaded build, and what it changes.
2. *Three models.* Threads for waiting and native code, processes for pure-Python computation, asyncio
   for many waits at once (the "Scaling" section of AI Agents 15 mentions it; here it is taught).
3. *Limits.* S(p) = 1/((1 − f) + f/p). With f = 0.95, 8 cores give 5.93, and no number of cores more
   than 20. Growing the problem with the cores (Gustafson) gives 7.65.

Python: a table of Amdahl and Gustafson speed-ups (checked); as `norun`, a CPU-bound function timed
with threads and processes, and a waiting job timed with threads and asyncio (as written: asyncio cannot
speed up computation, so it is timed only where it helps).
Exercises: ★ the speed-up with f = 0.9 on 16 cores (6.4); ★★ the parallel fraction needed for 10× on 16
cores (0.96); ★★★ the Karp–Flatt metric: estimate the serial fraction from a measured speed-up.

#### 2. Atomics, memory order and lock-free updates

85 minutes. Needs: Lesson 1; Computer Science Fundamentals 10 ("Race conditions, locks and deadlock").
Lead: Go below locks to the atomic operations and memory ordering they are built on, and see where AI
training depends on them.

Goals:
- Count the interleavings that lose an update, and fix the update with compare-and-swap.
- Explain why processors and compilers reorder memory operations, and what "happens-before" guarantees.
- Explain why atomic floating-point additions make GPU reductions nondeterministic.

Sections and worked examples:
1. *Interleavings.* Two threads each run x = x + 1 as load, add, store: of the 20 interleavings only 2
   give 2. Computer Science Fundamentals 10 forces one lost update in its lab; here they are counted.
2. *Atomics and ordering.* Compare-and-swap loops; the store-buffering example in which two threads both
   read a stale 0; happens-before from locks and atomics.
3. *In AI training.* Lock-free asynchronous SGD, which accepts lost updates when gradients are sparse.
   Floating-point addition is not associative, (0.1 + 0.2) + 0.3 ≠ 0.1 + (0.2 + 0.3) in binary64, so
   atomic adds in a different order give a different sum: one source of run-to-run differences.

Python: enumerate every interleaving of two increments and count the lost updates; sum the same numbers
in several orders and compare (both checked). As `norun`, real threads with and without a lock.
Demonstration: `race`, an interleaving stepper with a plain update, a lock and compare-and-swap.
Exercises: ★ the interleavings of two two-step threads (6, of which 2 are correct); ★★ a compare-and-swap
loop traced under contention; ★★★ of the 1,680 interleavings of three three-step increments, only 6 lose
no update.

#### 3. Queues, pipelines and backpressure

80 minutes. Needs: Lesson 1; Little's law (AI Module 10, "Measuring latency: metrics, load tests and
SLOs").
Lead: Overlap the stages of a job with bounded queues, and keep a GPU fed.

Goals:
- Build a producer–consumer pipeline with a bounded queue, and explain backpressure.
- Find a pipeline's throughput and latency from its stages.
- Size a training input pipeline with Little's law.

Sections and worked examples:
1. *Producers and consumers.* Bounded queues, blocking and backpressure; what goes wrong with an
   unbounded queue.
2. *Pipelines.* Throughput is set by the slowest stage and latency by the sum: stages of 30, 50 and
   20 ms give 20 items per second and 100 ms.
3. *Feeding the GPU.* A GPU that takes a batch every 50 ms, fed by loaders that take 200 ms per batch,
   needs 4 batches in flight (AI Module 10 derives Little's law for serving; here it sizes the loaders).

Python: a deterministic event simulation of a three-stage pipeline with bounded queues (checked); a
threaded and an asyncio version as `norun`.
Exercises: ★ loaders needed for a given batch time; ★★ throughput and latency of a four-stage pipeline;
★★★ the queue bound that keeps a bursty producer from stalling the consumer.

### Part 2: Inside the GPU

#### 4. How a GPU runs a kernel

90 minutes. Needs: Lesson 1; the roofline (AI Module 10 or Maths for AI 20).
Lead: Follow a kernel through a GPU's streaming multiprocessors, warps and memories.

Goals:
- Describe streaming multiprocessors, warps, blocks, registers, shared memory and tensor cores.
- Explain coalesced memory access and branch divergence, with their costs.
- Compute occupancy from a kernel's register use.

Sections and worked examples:
1. *Threads, warps and blocks.* 32 threads of a warp issue together; blocks are scheduled on
   streaming multiprocessors.
2. *Memory access.* 32 neighbouring 4-byte reads are served as four 32-byte sectors; with a stride of
   32 words they touch 32 sectors and fetch 1,024 bytes for 128 used, 12.5% efficiency. A branch that
   splits a warp in half runs both paths, at half efficiency.
3. *Occupancy.* With 65,536 registers and at most 2,048 threads per H100 multiprocessor, a kernel that
   uses 64 registers per thread can keep 1,024 threads resident: 50% occupancy.

Python: count the sectors fetched for several access patterns, and occupancy for several register
counts (checked).
Demonstration: `warp`, a warp's 32 addresses and the sectors they fetch, with a stride slider and a
branch toggle.
Exercises: ★ sectors and efficiency for a given stride; ★★ occupancy limited by shared memory instead of
registers; ★★★ reorganise an array of structures into a structure of arrays and count the sectors saved.

#### 5. Fast kernels: tiling and fusion

90 minutes. Needs: Lesson 4; the online softmax (AI Module 6, "FlashAttention and the online softmax").
Lead: Move fewer bytes: tile a matrix product through shared memory, fuse elementwise operations, and
count what FlashAttention saves.

Goals:
- Count the memory traffic of a matrix product with and without tiling.
- Explain kernel fusion, and count the bytes it saves.
- Count the memory traffic of standard attention against FlashAttention.

Sections and worked examples:
1. *Tiling.* An n × n product moves about 2n³ numbers without reuse and 2n³/b with b × b tiles in shared
   memory: 128 times less for b = 128.
2. *Fusion.* y = ax + b in bf16 does 2 FLOPs per 4 bytes, an intensity of 0.5, about 590 times below the
   H100's ridge. Fusing three elementwise operations cuts the traffic from 12 to 4 bytes per element.
3. *FlashAttention on the hardware.* AI Module 6 proves the online softmax; here its memory traffic is
   counted. Standard attention moves about 4N² + 4Nd numbers per head, 545 MB in bf16 at N = 8,192 and
   d = 128, because it writes the score matrix out.

Python: count the words moved by a naive and a tiled product under a simple fast-memory model, and the
traffic of the two attention algorithms (checked). Optional: a PyTorch timing of fused against unfused
operations (`norun`).
Exercises: ★ the largest tile with three tiles in a given shared memory; ★★ the bytes saved by fusing a
chain of operations; ★★★ why a matrix–vector product stays bandwidth-bound however it is tiled.

#### 6. Measuring performance honestly

75 minutes. Needs: Lesson 5; standard errors (Maths for AI 18).
Lead: Time code so that the numbers mean something, and turn a step time into model FLOPs utilisation.

Goals:
- Avoid the common timing errors: no warm-up, timing asynchronous GPU work without synchronising, and
  single runs.
- Summarise repeated timings with a median and an interval for a speed-up.
- Compute MFU from a measured step time, and read a profile.

Sections and worked examples:
1. *What a timer measures.* Wall-clock against CPU time; warm-up, caching and asynchronous launches.
2. *Variation.* Repeated runs, medians, interquartile ranges, and an interval for a speed-up from paired
   timings.
3. *Utilisation.* A 7-billion-parameter model, a million tokens a step, on 64 H100s: with the 6ND
   shortcut, a measured step of 1.66 s is 40% MFU. AI Module 10 defines MFU; here it is measured.

Python: summaries of a fixed set of recorded timings (checked); the timing pattern with warm-up and
synchronisation as `norun`.
Exercises: ★ MFU from a step time; ★★ an interval for a speed-up; ★★★ why one profiled step can mislead,
with a worked example.

### Part 3: Communication and the whole step

#### 7. The cost of communication

85 minutes. Needs: Lesson 3; ring all-reduce (AI Module 8, "Data parallelism, ZeRO and FSDP").
Lead: Cost any collective with a latency term and a bandwidth term, and choose between algorithms and
links.

Goals:
- Define broadcast, reduce, all-reduce, all-gather, reduce-scatter and all-to-all.
- Cost a transfer as α + n/β, and compare ring and tree all-reduce.
- Compare PCIe, NVLink and InfiniBand, and cost a hierarchical all-reduce.

Sections and worked examples:
1. *The collectives,* and all-reduce as a reduce-scatter followed by an all-gather.
2. *Latency and bandwidth.* AI Module 8 gives ring all-reduce's bandwidth term; adding the latency
   term shows when a tree wins. With 64 GPUs, α = 5 μs and β = 50 GB/s, the ring's latency term is
   630 μs and the tree's 60 μs; the tree is faster below about 2.8 MB, the ring above.
3. *Links.* All-reducing 2 GB across 8 GPUs takes about 7.8 ms over NVLink and 70 ms at InfiniBand
   speed, which is why all-reduce is done in stages: inside each server, then between servers.

Python: simulate ring and tree all-reduce on lists, check their results, and count steps and bytes
(checked). Optional: a real all-reduce across four CPU processes with `torch.distributed` (`norun`).
Demonstration: `allreduce`, ring against tree, stepped through, with their α–β cost curves.
Exercises: ★ ring all-reduce time for given p, n, α and β; ★★ the crossover message size; ★★★ a
hierarchical all-reduce over 4 servers of 8 GPUs.

#### 8. Anatomy of a training step

100 minutes. Needs: Lessons 4–7; memory accounting and parallel layouts (AI Module 8, "Memory
accounting" and "Tensor, pipeline and context parallelism; choosing a layout").
Lead: Put compute, memory, communication, overlap and idle time together, and predict the step time of
a parallel layout.

Goals:
- Estimate a step's compute time from FLOPs and an achievable rate.
- Check that a layout fits in memory, with and without activation checkpointing.
- Add the communication each kind of parallelism needs, and the part that overlap hides.
- Compare layouts by predicted step time and MFU, against AI Module 8's rules of thumb.

Sections and worked examples:
1. *Compute.* FLOPs per step over devices × peak × an achievable fraction.
2. *Memory.* Model states with ZeRO-1, activations per token per layer under TP, the first pipeline
   stage's activations under one-forward-one-backward, checkpointing, a 72 GB budget; micro-batches
   defined. (Added after the Part 3 review, which found that the first draft's best layout did not fit.)
3. *Communication and overlap.* Data-parallel all-reduce in stages across servers, with overlap limited
   to the last micro-batch's backward pass; tensor-parallel all-reduces on the critical path; the
   pipeline bubble.
4. *Choosing a layout.* Five layouts of a 13B model on 32 GPUs, checked against memory and costed term
   by term.

Python: a step-time and memory model that takes a model, a cluster and a DP × TP × PP layout and prints
each term, the MFU and whether it fits (checked).
Exercises: ★ the exposed communication when gradients accumulate; ★★ the micro-batches that bring the
bubble under 5%; ★★★ choose a layout for a 70B model after checking memory, and justify it term by
term; ★★★ ZeRO-2 against a pipeline, too close for the model to call.

## Demonstrations

In the shared widget script, `tutorial-sources/math/assets/widgets.js`, tested like the existing ones:

1. `race` (Lesson 2): step two threads through an increment as a plain update, with a lock, and with
   compare-and-swap.
2. `warp` (Lesson 4): a warp's 32 addresses and the memory sectors they fetch, with a stride slider and
   a branch toggle.
3. `allreduce` (Lesson 7): ring and tree all-reduce stepped through, with their cost curves against
   message size.

Lessons 5 and 6 can reuse `roofline`.

## Series files

- `course.json` (id `ai-systems`, Python requirement NumPy), `src/en` and `src/zh` with an
  introduction, eight lessons, a formula sheet, a glossary and a guide to common mistakes.
- Mistakes to include: adding threads to pure-Python computation; timing GPU work without
  synchronising; reading Amdahl's limit as a target; strided access that defeats coalescing; expecting
  bit-identical sums from atomic reductions; a ring all-reduce for many tiny messages.
- A card on `docs/tutorials/index.md`, and the Python download.

## Links back

A one-line "Systems refresher" tip where the AI series relies on this layer (Modules 6, 8 and 10), in
English and Chinese, like the maths refreshers. Computer Science Fundamentals 10 gets a line pointing to
Part 1.

## Checking and review

- Every number in a `check` block. `check.py` passes in both languages and the build succeeds.
- Every simulation reproduces its recorded output. `norun` blocks are run here once before publishing;
  their sample output is labelled as one run on one machine.
- Hardware figures taken from published spec sheets, with the source named, and matching AI Module 10.
- A fresh-eyes review of each part: correctness, agreement with the AI series, and the lesson format.
  Fixes applied before translation.
- Demonstrations tested against their formulas in both languages; every page checked for maths
  rendering, page errors and broken links.

## Order of work

Part by part, 1 to 3, each published on the branch for review with its Chinese edition.

## Out of scope

Everything AI Modules 8 and 10 already derive (sharding, parallel layouts, batching, paged attention,
speculative decoding, checkpoint intervals), which the lessons link to instead. Also writing CUDA C,
running a cluster (schedulers, Kubernetes; see the DevOps series), network protocol internals, and
hardware design.

## Decisions (25 December 2026)

1. The short-lesson format of Maths for AI, with its toolchain.
2. Python with NumPy on an ordinary CPU; optional PyTorch experiments; no GPU needed.
3. Chinese alongside each part, the three demonstrations, and the links back from the AI series.
4. Reinforcement Learning is written first, then Systems for AI.
5. Nothing added or dropped.
6. PyTorch is not installed where the lessons are checked: PyTorch snippets are shown unrun and say so,
   and Module 5 times fusion with NumPy.
