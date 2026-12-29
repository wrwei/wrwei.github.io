---
title: Glossary
lead: Look up the terms used in the lessons.
---

## One device {#part1}

| English | 中文 | Meaning |
|---|---|---|
| Tensor | 张量 | PyTorch's array: numbers with a shape, a dtype and a device |
| dtype | 数据类型 | The element type. With default settings a list of Python floats becomes float32 in PyTorch and float64 in NumPy. Converting an array can preserve its dtype. |
| Device | 设备 | Where a tensor lives and its operations run: `cpu`, `cuda`, or `meta`, which keeps shapes and dtypes but no data |
| Asynchronous execution | 异步执行 | GPU work can be queued while the CPU proceeds. Reading back a result may stall the host until that result is ready. |
| TF32 | TF32 | A tensor-core mode for float32 matrix products on NVIDIA GPUs since Ampere that rounds the inputs to 10 bits of fraction; off by default for matrix products |
| Autograd | 自动求导 | PyTorch's reverse-mode automatic differentiation: the forward pass records a graph, and `backward()` walks it and adds each gradient into `.grad` |
| Saved tensors | 保存的张量 | The intermediate values autograd keeps from the forward pass for the backward pass, as Foundation Models Module 5's caches did by hand; `torch.autograd.graph.saved_tensors_hooks` sees each one (Module 3) |
| `nn.Module` | `nn.Module` | A model or layer whose parameters, buffers and submodules are registered when assigned, so that `parameters()`, `.to()` and `state_dict()` find them |
| Buffer | 缓冲区 | A tensor a module keeps but does not train; in the state dict unless registered with `persistent=False` |
| State dict | 状态字典 | The shallow mapping of parameter and persistent buffer names to tensors returned by `state_dict()`. Save a copy to retain a snapshot. |
| Parameter group | 参数组 | A set of parameters with its own optimiser options, such as weight decay; pretraining uses one group with decay and one without |
| Optimiser state | 优化器状态 | What the optimiser keeps for each parameter between steps: for AdamW, two moments and a step count |
| Reproducible run | 可复现的训练 | A run whose specified results can be obtained again under stated conditions. The controlled resume test requires exact numerical equality. |
| Unit in the last place | 末位单位 | The gap between a floating-point number and the next one; differences of a few units are rounding, not bugs |
| FineWeb-Edu | FineWeb-Edu | Hugging Face's corpus of English web pages from Common Crawl that a classifier judged educational, 1.3 trillion tokens; released under ODC-By v1.0 and subject to Common Crawl's terms of use; the series' sample is the first 2,000 documents of one of its files |
| Byte-level BPE | 字节级 BPE | Byte-pair encoding over the 256 byte values of UTF-8 text, so that any text can be encoded; GPT-2's tokenizer and the project's |
| End-of-text token | 文本结束词元 | The special token written after each document in the token stream, marking where one document ends and the next begins; id 0 in the project |
| `encode_special_tokens` | `encode_special_tokens` | A setting of the `tokenizers` library that, when true, encodes a special token's text found in the input as ordinary text, so that a document cannot fake an end-of-text id |
| Token file | 词元文件 | A corpus tokenized once and stored as ids, here `uint16` with an end-of-text id after each document, which every run reads |
| Memory-mapped file | 内存映射文件 | A file mapped into a process's address space. The OS can fetch pages on demand, read ahead and share cached pages across processes. |
| Shard | 分片 | One of the many token files of a large corpus, such as llm.c's files of 100 million tokens behind a 1,024-byte header |
| Split by document | 按文档划分 | Assigning each whole document to one split. Duplicate or near-duplicate documents still need separate checks. |
| Stable hash split | 稳定哈希划分 | Holding a document out when a hash of its id, here $\text{crc32}(\text{id})/2^{32}$, falls below the held-out share: the same split on every machine, whatever the corpus's order or size |
| Bits per byte | 每字节比特数 | Total held-out loss in bits divided by the original byte count. Compare the same text with lossless tokenisation and matching boundary and context rules. |
| Token bytes | 词元字节数 | The number of bytes of text that each token id stands for, 0 for end-of-text: the denominator of bits per byte |
| Unigram baseline | 一元基线 | Predict each token from training frequencies alone. A token with zero assigned probability incurs infinite log loss if it occurs. |
| Loader state | 数据加载器状态 | What a loader needs to continue exactly where it stopped, saved in the checkpoint; for random windows, its random generator's whole state |
| Pinned memory | 锁页内存 | Host memory that the operating system may not page out, from which a copy to a GPU can run asynchronously |
| Throughput | 吞吐量 | Tokens trained per second, measured over whole optimiser steps after warm-up, as the median of many steps |
| Model FLOPs utilisation (MFU) | 模型浮点运算利用率 | Throughput times the model's FLOPs per token, divided by the device's dense peak; meaningless without the FLOP count it uses |
| Hardware FLOPs utilisation (HFU) | 硬件浮点运算利用率 | Like MFU but counting every FLOP executed, recomputation included, so activation checkpointing raises it above MFU |
| FlopCounterMode | FlopCounterMode | PyTorch's context manager (`torch.utils.flop_counter`) that adds up the FLOPs of the matrix products and attention kernels that run, from their shapes |
| Meta device | meta 设备 | PyTorch's device whose tensors have shapes and types but no data: for counting a large model's FLOPs without computing (Module 3) or building a model only to read its shapes (Module 4) |
| Host-device synchronisation | 主机-设备同步 | A point where the CPU waits for the GPU to finish its queued work, caused by `.item()`, `float()` or printing a GPU tensor |
| Autocast | 自动混合精度 | `torch.autocast`: runs listed operations, the matrix products (and on the CPU attention), in bf16 and leaves the weights, gradients and optimiser state in float32 |
| Fused attention | 融合注意力 | An attention kernel such as FlashAttention that never stores the $T\times T$ probabilities and recomputes the scores in the backward pass; `scaled_dot_product_attention` chooses one |
| `torch.compile` | `torch.compile` | PyTorch's compiler: TorchDynamo captures graphs from Python bytecode, AOTAutograd traces the backward pass, TorchInductor generates fused kernels |
| Graph break | 图中断 | A point where TorchDynamo cannot capture the code, hands it back to Python and starts a new graph |
| Fused AdamW | 融合 AdamW | An AdamW implementation (`fused=True`) that combines update operations to reduce kernel launches and memory traffic. The exact count depends on backend and grouping. |
| Activation checkpointing | 激活检查点 | Keeping only some tensors, such as each block's input, and recomputing the rest in the backward pass, trading arithmetic for memory |
| Selective checkpointing | 选择性激活检查点 | Recomputing only operations that hold much memory for little arithmetic, chosen per operation or per layer |
| μP (maximal update parametrisation) | 最大更新参数化 | Rules for initial spreads, learning rates and an output multiplier that change with the width so that every layer's features move by about the same amount per step at any width |
| μTransfer | μTransfer | Tuning settings on a narrow proxy under μP and using them unchanged on the wide model |
| Base width | 基准宽度 | The width at which a μP model equals the model the sweep tuned; every μP factor is 1 there |
| Width multiplier | 宽度倍数 | A hidden matrix's fan-in divided by its fan-in at the base width, $m$ |
| Hidden matrix | 隐藏矩阵 | A weight matrix both of whose dimensions grow with the width, such as every matrix inside the blocks; under μP for Adam it learns at $\eta/m$ |
| Vector-like parameter | 类向量参数 | A parameter with one dimension that grows with the width, such as the embedding, the output layer, norm gains and biases; under μP for Adam it keeps $\eta$ |
| Output multiplier | 输出乘数 | The factor $d_0/d$ by which a μP model scales the input of its output layer |
| Proxy model | 代理模型 | The narrow model a sweep is run on, the same depth and recipe as the target at a smaller width |
| Coordinate check | 坐标检查 | Training models of several widths for a few steps and measuring how far their activations move: flat across widths under a correct μP, growing in standard parametrisation |
| Warmup–stable–decay (WSD) | 预热-稳定-衰减 | A schedule that rises linearly, holds the peak rate and decays only at the end, so a decay can branch off any checkpoint of the stable phase |
| Cooldown | 冷却 | The decay phase of a WSD schedule, here the last 20% of the steps |
| Gradient norm | 梯度范数 | The norm of the whole gradient before clipping, logged at every step; a jump within a few steps goes with a loss spike |
| Update/weight ratio | 更新/权重比 | The norm of a step's change to the weights over the norm of the weights, which follows the learning rate |

## Many devices {#part2}

| English | 中文 | Meaning |
|---|---|---|
| Process group | 进程组 | The processes that run collectives together; `dist.init_process_group` joins the default group, and device meshes divide it for larger layouts |
| Rank and world size | 进程编号与进程总数 | A process's index in its group, 0 to $W-1$, and the number of processes $W$ |
| Local rank | 本地进程编号 | A process's index among the processes on its own server, which picks its GPU; `torchrun` sets it in `LOCAL_RANK` |
| Backend | 后端 | The library that moves a process group's data: NCCL for NVIDIA GPUs, gloo for CPU tensors |
| Collective | 集合通信 | An operation that participating ranks in a group must call in a compatible order with matching specifications. They can arrive at different times. |
| All-reduce | 全归约 | A reduction across ranks that gives each rank the same reduced tensor. The operation used here is summation. |
| Reduce-scatter | 归约分散 | The collective that sums the ranks' tensors and leaves each rank one $W$-th of the sum |
| All-gather | 全收集 | The collective that leaves every rank's piece, concatenated, on every rank |
| Bus bandwidth | 总线带宽 | A normalised bandwidth in nccl-tests. Multiply the algorithm bandwidth by $2(W-1)/W$ for all-reduce, $(W-1)/W$ for reduce-scatter or all-gather, and 1 for broadcast. Individual links can carry different amounts. |
| DDP | DDP | `DistributedDataParallel`: broadcasts rank 0's parameters and buffers at construction, then averages gradients with an all-reduce per bucket during the backward pass |
| Gradient bucket | 梯度桶 | A group of gradients communicated together. DDP schedules ready buckets in a consistent order across ranks, allowing communication to overlap computation. |
| Communication hook | 通信钩子 | A function registered with `register_comm_hook` that replaces DDP's all-reduce of each bucket, such as `bf16_compress_hook` |
| `no_sync` | `no_sync` | A DDP context manager that defers synchronisation. Enclose both forward and backward for each accumulating micro-batch and leave the final one outside `no_sync`. |
| `torchrun` | `torchrun` | PyTorch's launcher: starts one process per GPU on each server, sets `RANK`, `LOCAL_RANK`, `WORLD_SIZE`, `MASTER_ADDR` and `MASTER_PORT`, and, with `--max-restarts` above its default of 0, restarts the whole group when a process fails |
| ZeRO | 零冗余优化器 | Zero Redundancy Optimizer (Rajbhandari and others, 2020): data parallelism with the training state sharded across the ranks instead of copied to each |
| ZeRO-1, ZeRO-2, ZeRO-3 | ZeRO-1、ZeRO-2、ZeRO-3 | ZeRO's cumulative stages, sharding the optimiser state, then the gradients too, then the weights as well; the third moves 1.5 times data parallelism's elements |
| FSDP | 全分片数据并行 | Fully sharded data parallelism: PyTorch's ZeRO-3, which gathers each group's weights before its forward and backward passes and reduce-scatters its gradients |
| FSDP2 | FSDP2 | PyTorch's second FSDP, `torch.distributed.fsdp.fully_shard`, which shards each parameter as a DTensor along its first dimension and keeps parameter names unchanged |
| DTensor | DTensor | PyTorch's distributed tensor: it records its global shape and one placement per dimension of a mesh of ranks, `Shard(dim)`, `Replicate()` or `Partial()`, and holds this rank's piece; `to_local()` gives the piece, `full_tensor()` gathers the whole |
| Root (FSDP) | 根模块 | The outermost sharded module, here holding the tied embedding and the final norm; FSDP2 keeps its weights gathered from the forward to the backward pass by default |
| `reshard_after_forward` | `reshard_after_forward` | Whether a group frees its gathered weights after its forward pass and gathers them again for the backward pass; false behaves like ZeRO-2, trading memory for one gather fewer |
| Prefetching (FSDP) | 预取 | Starting the next group's all-gather while the current group computes, on a separate stream; in the backward pass, the group that ran before in the forward pass |
| `MixedPrecisionPolicy` | `MixedPrecisionPolicy` | FSDP2's precision settings: `param_dtype` for the gathered weights and computation, `reduce_dtype` for the gradient reduction (fp32 for fp32 parameters by default since PyTorch 2.15) |
| `ZeroRedundancyOptimizer` | `ZeroRedundancyOptimizer` | PyTorch's ZeRO-1 for DDP: whole parameters are assigned to ranks, each rank updates its own and broadcasts them |
| HSDP | HSDP | Hybrid sharding: FSDP inside each group of ranks (a node) and replication across groups, on a two-dimensional mesh |
| Distributed checkpoint (DCP) | 分布式检查点 | `torch.distributed.checkpoint`: each rank writes its shards and rank 0 a metadata file of global shapes and offsets, so any sharding can load it |
| Resharding | 重新分片 | Loading a checkpoint into a different number of ranks or a different sharding, each rank reading only the slices its new shards cover |
| Asynchronous checkpoint | 异步检查点 | A save that copies (stages) the state to host memory and writes it from a background thread or process while training continues (`dcp.async_save`) |
| Tensor parallelism | 张量并行 | Splitting each layer's matrices over the GPUs of a group, so that every GPU computes part of every layer; four all-reduces per block per micro-batch |
| Column- and row-parallel layers | 列并行层与行并行层 | A linear layer split by output features, which needs no communication, and one split by input features, whose partial sums are all-reduced; Megatron-LM pairs them in the MLP and in attention |
| Sequence parallelism | 序列并行 | Tensor parallelism that also splits the norms and residual regions along the sequence, turning each all-reduce into a reduce-scatter and an all-gather of the same bytes and dividing those activations by $t$ |
| Device mesh | 设备网格 | An array of ranks with named dimensions, such as (dp, pp, cp, tp); in `init_device_mesh` the last dimension holds consecutive ranks |
| Loss parallelism | 损失并行 | Computing the cross-entropy on logits split over the vocabulary, exchanging three numbers per token instead of gathering $V$ logits (`loss_parallel()` in PyTorch) |
| Pipeline parallelism | 流水线并行 | Splitting the stack of layers into stages on different GPUs, which pass activations forward and gradients back, point to point, for each micro-batch |
| Pipeline bubble | 流水线气泡 | The share of a pipeline step in which stages wait for the pipeline to fill and drain: $(p-1)/(m+p-1)$ for $p$ stages and $m$ micro-batches |
| GPipe | GPipe | The pipeline schedule that runs all forward passes, then all backward passes, so each stage holds all $m$ micro-batches' activations |
| 1F1B | 1F1B | The schedule (PipeDream-Flush) that alternates one forward and one backward pass once the pipeline is full: GPipe's bubble, with at most $p$ micro-batches held |
| Interleaved 1F1B | 交错 1F1B | Each rank alternates work on $v$ chunks of layers. For $p>1$ ranks, a balanced schedule can shorten the bubble while increasing the number of boundaries from $p-1$ to $pv-1$. |
| Context parallelism | 上下文并行 | Splitting each sequence over GPUs; every layer but attention works on its own tokens, and attention gathers the other GPUs' keys and values |
| Ring attention | 环形注意力 | Context parallelism that passes blocks of keys and values around a ring of GPUs while computing on the current block, merging the results with an online softmax |
| Layout (4D parallelism) | 并行布局 | The degrees of tensor, context, pipeline and data parallelism, innermost first, whose product is the number of GPUs: Llama 3 405B ran $8\times1\times16\times128$ on 16,384 |
| Rendezvous | 会合 | The meeting point where a job's `torchrun` agents exchange addresses and agree on ranks before the first collective; the c10d backend's is a key–value store at `--rdzv-endpoint` |
| Elastic agent | 弹性代理 | `torchrun`'s supervisor on each node: it starts the workers, watches them, and on any failure stops and restarts them all, up to `--max-restarts` times |
| Elastic job | 弹性作业 | A job whose number of nodes may change between a minimum and a maximum (`--nnodes=min:max`); a lost node leaves a smaller group with a new world size |
| Collective timeout | 集合通信超时 | How long a collective may wait before PyTorch fails it, set in `init_process_group`: 10 minutes for NCCL and 30 for other backends by default |
| Watchdog | 看门狗 | The NCCL backend's thread that checks outstanding collectives every second and, by default, aborts the process after a timeout or error, once the flight recorder has dumped |
| Flight recorder | 飞行记录器 | PyTorch's ring buffer of each process's last collectives (2,000 by default), with sequence numbers, states and times, dumped on failure and merged by `torchfrtrace` |
| Hang | 挂起 | A job that stops making progress without an error until a timeout fires; the rank to inspect is the one that never reached the collective the others wait in |
| Straggler | 掉队节点 | A rank that works, but slowly; in a synchronous job it sets every rank's step time, and shows in who arrives last at each collective |
| Atomic checkpoint | 原子检查点 | A checkpoint published in one visible operation, for example by renaming a complete temporary directory on the same filesystem. Durability after power loss is a separate property. |
| Requeue | 重新排队 | Slurm's restart of a whole batch job from the beginning of its script, under the same job ID, after a node failure (`--requeue`; counted in `SLURM_RESTART_COUNT`) |
| JobSet | JobSet | A Kubernetes API that runs a group of Jobs as a unit, with stable host names and a failure policy that recreates them all |
| Container image | 容器镜像 | A frozen software stack, such as an NGC PyTorch image, that fixes PyTorch, its CUDA libraries and NCCL; the host supplies only the GPU driver |
| Rail | 轨道 | A network design in which network card $i$ of every node connects to the same switch, the $i$-th rail; NCCL tries to keep traffic between nodes on cards of the same index |

## The run {#part3}

| English | 中文 | Meaning |
|---|---|---|
| Run plan | 运行计划 | The model, tokens, memory, layout, time, cost, checkpoints, evaluations and risks of a run, each derived from stated assumptions |
| Planning assumption | 规划假设 | An input a plan cannot derive, such as a peak rate, a price or an MFU, stated with its source and date and replaced by a measurement once the run starts |
| Tokens first | 词元优先 | Planning from a fixed number of training tokens to the budget it needs |
| Budget first | 预算优先 | Planning from a fixed budget, in money or GPU-hours, to the tokens it buys |
| Reserve | 预留 | The share of a budget, here 20%, kept back from the main run for smoke tests, sweeps, restarts and a slower run than planned |
| Tokens per parameter | 每参数词元数 | $D/N$ for training tokens $D$ and parameters $N$. The planning exercise uses 20 as a reference ratio. Deployment costs and data constraints can change the choice. |
| Micro-batch | 微批量 | The $b$ sequences one GPU processes in one forward and backward pass |
| Gradient accumulation | 梯度累积 | Summing the gradients of $m$ micro-batches before one optimiser step, to reach the global batch $B=b\,m\,W$ |
| Memory limit | 内存上限 | The share of a GPU's memory a plan may fill, here 72 of 80 GB, leaving room for buffers, workspaces and fragmentation |
| Critical path | 关键路径 | The chain of operations a step must wait for; communication on it, such as tensor parallelism's all-reduces, adds directly to the step time |
| Evaluation overhead | 评估开销 | The cost of evaluation relative to training alone. A ratio of 0.1 adds 10% to the original cost and accounts for about 9.1% of the combined cost. |
| Weights-only checkpoint | 只含权重的检查点 | The bf16 weights alone, 2 bytes per parameter, kept for loss curves, evaluations and averaging; a full checkpoint holds 12 bytes per parameter and resumes the run |
| Risk register | 风险登记表 | A table of what could go wrong in a run, the sign of it, the mitigation and who watches for it |
| Spot instance | 竞价实例 | A cloud GPU sold below the on-demand price that the provider can take back, so a run on it must save often and restart automatically |
| Loss per source | 每个来源的损失 | The training or held-out loss averaged over the sequences of one data source; a source whose loss moves alone points at its data |
| Mixture | 数据混合 | The weight of each source in a batch; in Module 10's `MixtureLoader`, the number of windows drawn from each per batch, saved with the loader's position |
| Largest attention logit | 最大的注意力 logit | $\max q\cdot k/\sqrt{d_h}$ over heads and positions; its growth makes the softmax one-hot, and QK-norm bounds it |
| Mean log Z | 平均 log Z | Mean log-normaliser of the output softmax. The z-loss penalises the mean of the squared log-normalisers. Opposite signs can cancel in the mean but still incur a penalty. |
| Spike rule | 尖峰规则 | A stated test that turns the logged statistics into an alarm, such as a gradient norm several times its running median or a loss far from its running mean |
| Spike score | 尖峰分数 | OLMo 2's measure: the percentage of values in a series at least seven standard deviations from the rolling average of the previous 1,000 |
| Grace period | 宽限期 | The steps a policy waits after an alarm to see whether the numbers come back before it rolls back |
| Near miss | 险情 | A step that passes the spike rule but strays well beyond the usual, worth a post-mortem of its batch |
| Rollback | 回滚 | Restarting from a checkpoint saved before a spike, usually with the offending batches skipped |
| Skipping batches | 跳过批次 | Moving the loader past the batches seen before and during a spike, as PaLM did; possible only when each batch is a function of the loader's position |
| Data guard | 数据守卫 | A check in the loader that rejects a batch, such as one holding a window of end-of-text alone; rejected batches are skipped and listed |
| Rerun state machine | 重跑状态机 | Megatron-LM's experimental mechanism that reruns a step with a NaN or spiky loss, on the same GPU and then from a checkpoint on another, to tell a transient fault, a faulty GPU and the data apart |
| Batch-size ramp | batch 大小递增 | Starting a run with a small global batch and enlarging it in stages, as Llama 3 and PaLM did |
| Annealing test | 退火测试 | A short decay of a partly trained model on a mixture holding a candidate source, to judge the source; OLMo 2 calls its version a microanneal |
| Souping | 模型汤 | OLMo 2's name for averaging the weights of several runs that start from one checkpoint with different data orders |
| Checkpoint averaging | 检查点平均 | Releasing the mean of the weights of several checkpoints of one run, offline from saved weights or online as a moving average |
| lm-evaluation-harness | lm-evaluation-harness | EleutherAI's evaluation framework (`lm_eval`, version 0.4.13 here): tasks as YAML files, scored by log-likelihood, rolling log-likelihood or generation |
| Task (harness) | 任务 | A YAML file naming a data set, how a document becomes a prompt, its answer choices and the metrics to report |
| Cloze formulation (CF) | 完形填空格式 | Scoring each answer's text as a continuation of the question; the only form in which small or early models score above chance |
| Multiple-choice formulation (MCF) | 多项选择格式 | Listing the options after letters and scoring the letter that follows `Answer:`; strong models score higher this way |
| Few-shot prompt | 少样本提示词 | Solved examples placed before the question; OLMES uses five curated ones from each task's training set, separated by blank lines |
| `acc_norm` | `acc_norm` | The harness's choice by log-likelihood per character of the choice, the leading space not counted; `acc_bytes` divides by UTF-8 bytes |
| Pointwise mutual information (PMI) | 逐点互信息 | Subtract the log-likelihood of an answer under a reference prompt from its log-likelihood with the question (`acc_mutual_info`). The choice of reference matters. |
| OLMES | OLMES | A standard for evaluating base models on ten multiple-choice tasks: fixed formats, curated 5-shot prompts, a normalisation per task, 1,000-question samples, and the better of CF and MCF |
| Dirty example | 疑似受污染样例 | A test item flagged by the chosen overlap rule, such as a shared sequence of $N$ words. Common phrases can trigger false positives. |
| Estimated performance gain | 估计性能增益 | A difference between scores on the full test and its clean subset. State the subtraction order. Different item difficulty can confound the estimate. |
| safetensors | safetensors | A weights format of an 8-byte header length, a JSON header of names, dtypes, shapes and offsets, and the raw tensor bytes: nothing to execute, readable one tensor at a time |
| Llama layout | Llama 布局 | Hugging Face's `config.json` fields and weight names for `LlamaForCausalLM`, which transformers and lm-evaluation-harness load |
| Model card | 模型卡 | A model's documentation in nine sections, from model details and intended use to quantitative analyses and caveats; on the Hub, the folder's `README.md` |
| Datasheet | 数据表 | A data set's documentation in seven groups of questions: motivation, composition, collection, preprocessing, uses, distribution and maintenance |
| Recipe | 配方 | A run written down so that someone else can repeat it: the data step, the job script, the training script, the configuration and the code they import |
| Data step | 数据步骤 | The work done once, on CPUs, before the GPUs are rented: download, split by document, tokenize into token files, and check the benchmarks for contamination |
| Smoke test | 冒烟测试 | A short run on the real schedule and hardware, here 200 steps saving at step 100 and running the evaluations and the release early, whose log is checked before the long run is committed |
| Run-day checklist | 运行当天的检查清单 | What the first hundred steps must show: a first loss near $\ln V+\sigma^2/2$, throughput and MFU near the plan, peak memory under the limit, a complete checkpoint and a resume that repeats the log |
| `sample-10BT` | `sample-10BT` | FineWeb-Edu's random sample of about 10 billion GPT-2 tokens, 14 Parquet files, the data of build-nanogpt's run and of the recipe |
| Reading one step late | 晚一步读取 | Queue the next step before reading the last step's metrics. This can reduce idle time but delays decisions based on those metrics. |
| `rollback.json` | `rollback.json` | The recipe's note from a rollback: the checkpoint to return to and the micro-batches to skip, applied once by the next attempt |
| Reproduction | 复现 | A run that sets out to match a published model at its size and tokens, here GPT-2 small at 10 billion tokens, judged on the same tokens and the same scoring rule |
| Baseline checkpoint | 基线检查点 | The published model itself scored on your own held-out tokens and benchmark rules, the fair line to set a reproduction beside |
| llm.c's HellaSwag rule | llm.c 的 HellaSwag 规则 | Each ending scored by its log-probability per token after a space, with the raw context; GPT-2 small scores 29.55% by it |
| Clean score | 干净得分 | The score on items that pass a stated contamination filter. It can miss paraphrases or exclude unrelated items that happen to share text. |
| Speedrun | 速通 | modded-nanogpt's contest for the shortest time to a FineWeb validation loss of 3.28 on eight H100s, the loss llm.c's GPT-2 small reproduction reached in 45 minutes |
