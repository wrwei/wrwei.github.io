---
title: Glossary
lead: Look up the terms used in the lessons.
---

## One device {#part1}

| Term | Meaning |
|---|---|
| Tensor | PyTorch's array: numbers with a shape, a dtype and a device |
| dtype | A tensor's number format: float32 by default in PyTorch, float64 in NumPy; a tensor made from a NumPy array keeps the array's |
| Device | Where a tensor lives and its operations run: `cpu`, `cuda`, or `meta`, which keeps shapes and dtypes but no data |
| Asynchronous execution | On a GPU, PyTorch queues each kernel and returns at once, waiting only when a result must reach the CPU, as at `.item()` |
| TF32 | A tensor-core mode for float32 matrix products on NVIDIA GPUs since Ampere that rounds the inputs to 10 bits of fraction; off by default for matrix products |
| Autograd | PyTorch's reverse-mode automatic differentiation: the forward pass records a graph, and `backward()` walks it and adds each gradient into `.grad` |
| Saved tensors | The intermediate values autograd keeps from the forward pass for the backward pass, as Foundation Models Module 5's caches did by hand; `torch.autograd.graph.saved_tensors_hooks` sees each one (Module 3) |
| `nn.Module` | A model or layer whose parameters, buffers and submodules are registered when assigned, so that `parameters()`, `.to()` and `state_dict()` find them |
| Buffer | A tensor a module keeps but does not train; in the state dict unless registered with `persistent=False` |
| State dict | A mapping from the name of each parameter and persistent buffer to its tensor, used to save, load and port weights |
| Parameter group | A set of parameters with its own optimiser options, such as weight decay; pretraining uses one group with decay and one without |
| Optimiser state | What the optimiser keeps for each parameter between steps: for AdamW, two moments and a step count |
| Reproducible run | A run that gives the same numbers bit for bit every time on the same machine, software and thread count |
| Unit in the last place | The gap between a floating-point number and the next one; differences of a few units are rounding, not bugs |
| FineWeb-Edu | Hugging Face's corpus of English web pages from Common Crawl that a classifier judged educational, 1.3 trillion tokens; released under ODC-By v1.0 and subject to Common Crawl's terms of use; the series' sample is the first 2,000 documents of one of its files |
| Byte-level BPE | Byte-pair encoding over the 256 byte values of UTF-8 text, so that any text can be encoded; GPT-2's tokenizer and the project's |
| End-of-text token | The special token written after each document in the token stream, marking where one document ends and the next begins; id 0 in the project |
| `encode_special_tokens` | A setting of the `tokenizers` library that, when true, encodes a special token's text found in the input as ordinary text, so that a document cannot fake an end-of-text id |
| Token file | A corpus tokenized once and stored as ids, here `uint16` with an end-of-text id after each document, which every run reads |
| Memory-mapped file | A file read as an array: the operating system reads in only the pages a slice touches and keeps them in its page cache for every process |
| Shard | One of the many token files of a large corpus, such as llm.c's files of 100 million tokens behind a 1,024-byte header |
| Split by document | A held-out split that keeps each document whole on one side, so that no held-out token's document is in training |
| Stable hash split | Holding a document out when a hash of its id, here $\text{crc32}(\text{id})/2^{32}$, falls below the held-out share: the same split on every machine, whatever the corpus's order or size |
| Bits per byte | The held-out loss in bits divided by the bytes of text it covers; unlike nats per token, it does not depend on the tokenizer |
| Token bytes | The number of bytes of text that each token id stands for, 0 for end-of-text: the denominator of bits per byte |
| Unigram baseline | The loss of predicting every token by its frequency in the training split: what a model reaches by learning frequencies alone |
| Loader state | What a loader needs to continue exactly where it stopped, saved in the checkpoint; for random windows, its random generator's whole state |
| Pinned memory | Host memory that the operating system may not page out, from which a copy to a GPU can run asynchronously |
| Throughput | Tokens trained per second, measured over whole optimiser steps after warm-up, as the median of many steps |
| Model FLOPs utilisation (MFU) | Throughput times the model's FLOPs per token, divided by the device's dense peak; meaningless without the FLOP count it uses |
| Hardware FLOPs utilisation (HFU) | Like MFU but counting every FLOP executed, recomputation included, so activation checkpointing raises it above MFU |
| FlopCounterMode | PyTorch's context manager (`torch.utils.flop_counter`) that adds up the FLOPs of the matrix products and attention kernels that run, from their shapes |
| Meta device | PyTorch's device whose tensors have shapes and types but no data: for counting a large model's FLOPs without computing (Module 3) or building a model only to read its shapes (Module 4) |
| Host-device synchronisation | A point where the CPU waits for the GPU to finish its queued work, caused by `.item()`, `float()` or printing a GPU tensor |
| Autocast | `torch.autocast`: runs listed operations, the matrix products (and on the CPU attention), in bf16 and leaves the weights, gradients and optimiser state in float32 |
| Fused attention | An attention kernel such as FlashAttention that never stores the $T\times T$ probabilities and recomputes the scores in the backward pass; `scaled_dot_product_attention` chooses one |
| `torch.compile` | PyTorch's compiler: TorchDynamo captures graphs from Python bytecode, AOTAutograd traces the backward pass, TorchInductor generates fused kernels |
| Graph break | A point where TorchDynamo cannot capture the code, hands it back to Python and starts a new graph |
| Fused AdamW | AdamW's whole update in one kernel (`fused=True`), reading and writing each tensor once, against eight kernels per tensor in the for-loop version |
| Activation checkpointing | Keeping only some tensors, such as each block's input, and recomputing the rest in the backward pass, trading arithmetic for memory |
| Selective checkpointing | Recomputing only operations that hold much memory for little arithmetic, chosen per operation or per layer |
| μP (maximal update parametrisation) | Rules for initial spreads, learning rates and an output multiplier that change with the width so that every layer's features move by about the same amount per step at any width |
| μTransfer | Tuning settings on a narrow proxy under μP and using them unchanged on the wide model |
| Base width | The width at which a μP model equals the model the sweep tuned; every μP factor is 1 there |
| Width multiplier | A hidden matrix's fan-in divided by its fan-in at the base width, $m$ |
| Hidden matrix | A weight matrix both of whose dimensions grow with the width, such as every matrix inside the blocks; under μP for Adam it learns at $\eta/m$ |
| Vector-like parameter | A parameter with one dimension that grows with the width, such as the embedding, the output layer, norm gains and biases; under μP for Adam it keeps $\eta$ |
| Output multiplier | The factor $d_0/d$ by which a μP model scales the input of its output layer |
| Proxy model | The narrow model a sweep is run on, the same depth and recipe as the target at a smaller width |
| Coordinate check | Training models of several widths for a few steps and measuring how far their activations move: flat across widths under a correct μP, growing in standard parametrisation |
| Warmup–stable–decay (WSD) | A schedule that rises linearly, holds the peak rate and decays only at the end, so a decay can branch off any checkpoint of the stable phase |
| Cooldown | The decay phase of a WSD schedule, here the last 20% of the steps |
| Gradient norm | The norm of the whole gradient before clipping, logged at every step; a jump within a few steps goes with a loss spike |
| Update/weight ratio | The norm of a step's change to the weights over the norm of the weights, which follows the learning rate |

## Many devices {#part2}

| Term | Meaning |
|---|---|
| Process group | The processes that run collectives together; `dist.init_process_group` joins the default group, and device meshes divide it for larger layouts |
| Rank and world size | A process's index in its group, 0 to $W-1$, and the number of processes $W$ |
| Local rank | A process's index among the processes on its own server, which picks its GPU; `torchrun` sets it in `LOCAL_RANK` |
| Backend | The library that moves a process group's data: NCCL for NVIDIA GPUs, gloo for CPU tensors |
| Collective | An operation that every rank of a group calls together with tensors of agreed shapes, such as all-reduce; a rank that skips one leaves the others waiting until the timeout |
| All-reduce | The collective that leaves the sum of every rank's tensor on every rank; a ring sends $2(W-1)/W$ of the tensor from each rank |
| Reduce-scatter | The collective that sums the ranks' tensors and leaves each rank one $W$-th of the sum |
| All-gather | The collective that leaves every rank's piece, concatenated, on every rank |
| Bus bandwidth | nccl-tests' rate per link: the measured size over time, times $2(W-1)/W$ for all-reduce, $(W-1)/W$ for reduce-scatter and all-gather, 1 for broadcast, comparable with the hardware's rate whatever $W$ |
| DDP | `DistributedDataParallel`: broadcasts rank 0's parameters and buffers at construction, then averages gradients with an all-reduce per bucket during the backward pass |
| Gradient bucket | A flat buffer into which DDP copies gradients as they are completed, 25 MiB by default and 1 MiB for the first, all-reduced as soon as its last gradient arrives |
| Communication hook | A function registered with `register_comm_hook` that replaces DDP's all-reduce of each bucket, such as `bf16_compress_hook` |
| `no_sync` | DDP's context manager that skips the all-reduce, so that gradients of several micro-batches accumulate locally and are all-reduced once; the forward pass must be inside it |
| `torchrun` | PyTorch's launcher: starts one process per GPU on each server, sets `RANK`, `LOCAL_RANK`, `WORLD_SIZE`, `MASTER_ADDR` and `MASTER_PORT`, and, with `--max-restarts` above its default of 0, restarts the whole group when a process fails |
| ZeRO | Zero Redundancy Optimizer (Rajbhandari and others, 2020): data parallelism with the training state sharded across the ranks instead of copied to each |
| ZeRO-1, ZeRO-2, ZeRO-3 | ZeRO's cumulative stages, sharding the optimiser state, then the gradients too, then the weights as well; the third moves 1.5 times data parallelism's elements |
| FSDP | Fully sharded data parallelism: PyTorch's ZeRO-3, which gathers each group's weights before its forward and backward passes and reduce-scatters its gradients |
| FSDP2 | PyTorch's second FSDP, `torch.distributed.fsdp.fully_shard`, which shards each parameter as a DTensor along its first dimension and keeps parameter names unchanged |
| DTensor | PyTorch's distributed tensor: it records its global shape and one placement per dimension of a mesh of ranks, `Shard(dim)`, `Replicate()` or `Partial()`, and holds this rank's piece; `to_local()` gives the piece, `full_tensor()` gathers the whole |
| Root (FSDP) | The outermost sharded module, here holding the tied embedding and the final norm; FSDP2 keeps its weights gathered from the forward to the backward pass by default |
| `reshard_after_forward` | Whether a group frees its gathered weights after its forward pass and gathers them again for the backward pass; false behaves like ZeRO-2, trading memory for one gather fewer |
| Prefetching (FSDP) | Starting the next group's all-gather while the current group computes, on a separate stream; in the backward pass, the group that ran before in the forward pass |
| `MixedPrecisionPolicy` | FSDP2's precision settings: `param_dtype` for the gathered weights and computation, `reduce_dtype` for the gradient reduction (fp32 for fp32 parameters by default since PyTorch 2.15) |
| `ZeroRedundancyOptimizer` | PyTorch's ZeRO-1 for DDP: whole parameters are assigned to ranks, each rank updates its own and broadcasts them |
| HSDP | Hybrid sharding: FSDP inside each group of ranks (a node) and replication across groups, on a two-dimensional mesh |
| Distributed checkpoint (DCP) | `torch.distributed.checkpoint`: each rank writes its shards and rank 0 a metadata file of global shapes and offsets, so any sharding can load it |
| Resharding | Loading a checkpoint into a different number of ranks or a different sharding, each rank reading only the slices its new shards cover |
| Asynchronous checkpoint | A save that copies (stages) the state to host memory and writes it from a background thread or process while training continues (`dcp.async_save`) |
| Tensor parallelism | Splitting each layer's matrices over the GPUs of a group, so that every GPU computes part of every layer; four all-reduces per block per micro-batch |
| Column- and row-parallel layers | A linear layer split by output features, which needs no communication, and one split by input features, whose partial sums are all-reduced; Megatron-LM pairs them in the MLP and in attention |
| Sequence parallelism | Tensor parallelism that also splits the norms and residual regions along the sequence, turning each all-reduce into a reduce-scatter and an all-gather of the same bytes and dividing those activations by $t$ |
| Device mesh | An array of ranks with named dimensions, such as (dp, pp, cp, tp); in `init_device_mesh` the last dimension holds consecutive ranks |
| Loss parallelism | Computing the cross-entropy on logits split over the vocabulary, exchanging three numbers per token instead of gathering $V$ logits (`loss_parallel()` in PyTorch) |
| Pipeline parallelism | Splitting the stack of layers into stages on different GPUs, which pass activations forward and gradients back, point to point, for each micro-batch |
| Pipeline bubble | The share of a pipeline step in which stages wait for the pipeline to fill and drain: $(p-1)/(m+p-1)$ for $p$ stages and $m$ micro-batches |
| GPipe | The pipeline schedule that runs all forward passes, then all backward passes, so each stage holds all $m$ micro-batches' activations |
| 1F1B | The schedule (PipeDream-Flush) that alternates one forward and one backward pass once the pipeline is full: GPipe's bubble, with at most $p$ micro-batches held |
| Interleaved 1F1B | 1F1B with $v$ chunks of layers per GPU, which divides the bubble time by $v$ for $v$ times the point-to-point traffic |
| Context parallelism | Splitting each sequence over GPUs; every layer but attention works on its own tokens, and attention gathers the other GPUs' keys and values |
| Ring attention | Context parallelism that passes blocks of keys and values around a ring of GPUs while computing on the current block, merging the results with an online softmax |
| Layout (4D parallelism) | The degrees of tensor, context, pipeline and data parallelism, innermost first, whose product is the number of GPUs: Llama 3 405B ran $8\times1\times16\times128$ on 16,384 |
| Rendezvous | The meeting point where a job's `torchrun` agents exchange addresses and agree on ranks before the first collective; the c10d backend's is a key–value store at `--rdzv-endpoint` |
| Elastic agent | `torchrun`'s supervisor on each node: it starts the workers, watches them, and on any failure stops and restarts them all, up to `--max-restarts` times |
| Elastic job | A job whose number of nodes may change between a minimum and a maximum (`--nnodes=min:max`); a lost node leaves a smaller group with a new world size |
| Collective timeout | How long a collective may wait before PyTorch fails it, set in `init_process_group`: 10 minutes for NCCL and 30 for other backends by default |
| Watchdog | The NCCL backend's thread that checks outstanding collectives every second and, by default, aborts the process after a timeout or error, once the flight recorder has dumped |
| Flight recorder | PyTorch's ring buffer of each process's last collectives (2,000 by default), with sequence numbers, states and times, dumped on failure and merged by `torchfrtrace` |
| Hang | A job that stops making progress without an error until a timeout fires; the rank to inspect is the one that never reached the collective the others wait in |
| Straggler | A rank that works, but slowly; in a synchronous job it sets every rank's step time, and shows in who arrives last at each collective |
| Atomic checkpoint | A checkpoint written under a temporary name and renamed when complete, so that a crash never leaves a truncated file for a restart to load |
| Requeue | Slurm's restart of a whole batch job from the beginning of its script, under the same job ID, after a node failure (`--requeue`; counted in `SLURM_RESTART_COUNT`) |
| JobSet | A Kubernetes API that runs a group of Jobs as a unit, with stable host names and a failure policy that recreates them all |
| Container image | A frozen software stack, such as an NGC PyTorch image, that fixes PyTorch, its CUDA libraries and NCCL; the host supplies only the GPU driver |
| Rail | A network design in which network card $i$ of every node connects to the same switch, the $i$-th rail; NCCL tries to keep traffic between nodes on cards of the same index |

## The run {#part3}

| Term | Meaning |
|---|---|
| Run plan | The model, tokens, memory, layout, time, cost, checkpoints, evaluations and risks of a run, each derived from stated assumptions |
| Planning assumption | An input a plan cannot derive, such as a peak rate, a price or an MFU, stated with its source and date and replaced by a measurement once the run starts |
| Tokens first | Planning from a fixed number of training tokens to the budget it needs |
| Budget first | Planning from a fixed budget, in money or GPU-hours, to the tokens it buys |
| Reserve | The share of a budget, here 20%, kept back from the main run for smoke tests, sweeps, restarts and a slower run than planned |
| Tokens per parameter | $D/N$; about 20 is compute-optimal, and more is over-training for cheaper inference |
| Micro-batch | The $b$ sequences one GPU processes in one forward and backward pass |
| Gradient accumulation | Summing the gradients of $m$ micro-batches before one optimiser step, to reach the global batch $B=b\,m\,W$ |
| Memory limit | The share of a GPU's memory a plan may fill, here 72 of 80 GB, leaving room for buffers, workspaces and fragmentation |
| Critical path | The chain of operations a step must wait for; communication on it, such as tensor parallelism's all-reduces, adds directly to the step time |
| Evaluation share | The fraction of the training compute that evaluations during the run cost |
| Weights-only checkpoint | The bf16 weights alone, 2 bytes per parameter, kept for loss curves, evaluations and averaging; a full checkpoint holds 12 bytes per parameter and resumes the run |
| Risk register | A table of what could go wrong in a run, the sign of it, the mitigation and who watches for it |
| Spot instance | A cloud GPU sold below the on-demand price that the provider can take back, so a run on it must save often and restart automatically |
| Loss per source | The training or held-out loss averaged over the sequences of one data source; a source whose loss moves alone points at its data |
| Mixture | The weight of each source in a batch; in Module 10's `MixtureLoader`, the number of windows drawn from each per batch, saved with the loader's position |
| Largest attention logit | $\max q\cdot k/\sqrt{d_h}$ over heads and positions; its growth makes the softmax one-hot, and QK-norm bounds it |
| Mean log Z | The mean of the output softmax's log-normaliser, which the z-loss pulls towards 0; it rose when a shard of zeros taught the model one token |
| Spike rule | A stated test that turns the logged statistics into an alarm, such as a gradient norm several times its running median or a loss far from its running mean |
| Spike score | OLMo 2's measure: the percentage of values in a series at least seven standard deviations from the rolling average of the previous 1,000 |
| Grace period | The steps a policy waits after an alarm to see whether the numbers come back before it rolls back |
| Near miss | A step that passes the spike rule but strays well beyond the usual, worth a post-mortem of its batch |
| Rollback | Restarting from a checkpoint saved before a spike, usually with the offending batches skipped |
| Skipping batches | Moving the loader past the batches seen before and during a spike, as PaLM did; possible only when each batch is a function of the loader's position |
| Data guard | A check in the loader that rejects a batch, such as one holding a window of end-of-text alone; rejected batches are skipped and listed |
| Rerun state machine | Megatron-LM's experimental mechanism that reruns a step with a NaN or spiky loss, on the same GPU and then from a checkpoint on another, to tell a transient fault, a faulty GPU and the data apart |
| Batch-size ramp | Starting a run with a small global batch and enlarging it in stages, as Llama 3 and PaLM did |
| Annealing test | A short decay of a partly trained model on a mixture holding a candidate source, to judge the source; OLMo 2 calls its version a microanneal |
| Souping | OLMo 2's name for averaging the weights of several runs that start from one checkpoint with different data orders |
| Checkpoint averaging | Releasing the mean of the weights of several checkpoints of one run, offline from saved weights or online as a moving average |
| lm-evaluation-harness | EleutherAI's evaluation framework (`lm_eval`, version 0.4.13 here): tasks as YAML files, scored by log-likelihood, rolling log-likelihood or generation |
| Task (harness) | A YAML file naming a data set, how a document becomes a prompt, its answer choices and the metrics to report |
| Cloze formulation (CF) | Scoring each answer's text as a continuation of the question; the only form in which small or early models score above chance |
| Multiple-choice formulation (MCF) | Listing the options after letters and scoring the letter that follows `Answer:`; strong models score higher this way |
| Few-shot prompt | Solved examples placed before the question; OLMES uses five curated ones from each task's training set, separated by blank lines |
| `acc_norm` | The harness's choice by log-likelihood per character of the choice, the leading space not counted; `acc_bytes` divides by UTF-8 bytes |
| Pointwise mutual information (PMI) | A choice's log-likelihood after the question minus its log-likelihood without it, so that answers likely in any context gain nothing (`acc_mutual_info`) |
| OLMES | A standard for evaluating base models on ten multiple-choice tasks: fixed formats, curated 5-shot prompts, a normalisation per task, 1,000-question samples, and the better of CF and MCF |
| Dirty example | A test example with an n-gram that also occurs in the training data (GPT-3: any N-gram, N the 5th-percentile example length in words, from 8 to 13) |
| Estimated performance gain | The difference between a model's score on the clean part of a test set and on the whole set, Llama 3's measure of what contamination is worth |
| safetensors | A weights format of an 8-byte header length, a JSON header of names, dtypes, shapes and offsets, and the raw tensor bytes: nothing to execute, readable one tensor at a time |
| Llama layout | Hugging Face's `config.json` fields and weight names for `LlamaForCausalLM`, which transformers and lm-evaluation-harness load |
| Model card | A model's documentation in nine sections, from model details and intended use to quantitative analyses and caveats; on the Hub, the folder's `README.md` |
| Datasheet | A data set's documentation in seven groups of questions: motivation, composition, collection, preprocessing, uses, distribution and maintenance |
| Recipe | A run written down so that someone else can repeat it: the data step, the job script, the training script, the configuration and the code they import |
| Data step | The work done once, on CPUs, before the GPUs are rented: download, split by document, tokenize into token files, and check the benchmarks for contamination |
| Smoke test | A short run on the real schedule and hardware, here 200 steps saving at step 100 and running the evaluations and the release early, whose log is checked before the long run is committed |
| Run-day checklist | What the first hundred steps must show: a first loss near $\ln V+\sigma^2/2$, throughput and MFU near the plan, peak memory under the limit, a complete checkpoint and a resume that repeats the log |
| `sample-10BT` | FineWeb-Edu's random sample of about 10 billion GPT-2 tokens, 14 Parquet files, the data of build-nanogpt's run and of the recipe |
| Reading one step late | Reading a step's loss and gradient norm after the next step is queued, so that the host's wait never leaves the GPU idle; the rule then acts a step later |
| `rollback.json` | The recipe's note from a rollback: the checkpoint to return to and the micro-batches to skip, applied once by the next attempt |
| Reproduction | A run that sets out to match a published model at its size and tokens, here GPT-2 small at 10 billion tokens, judged on the same tokens and the same scoring rule |
| Baseline checkpoint | The published model itself scored on your own held-out tokens and benchmark rules, the fair line to set a reproduction beside |
| llm.c's HellaSwag rule | Each ending scored by its log-probability per token after a space, with the raw context; GPT-2 small scores 29.55% by it |
| Clean score | A benchmark score on the items that share no n-gram with the training data, reported beside the score on all items |
| Speedrun | modded-nanogpt's contest for the shortest time to a FineWeb validation loss of 3.28 on eight H100s, the loss llm.c's GPT-2 small reproduction reached in 45 minutes |
