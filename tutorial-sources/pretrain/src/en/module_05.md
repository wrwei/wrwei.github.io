---
title: Data parallelism
part: 2
minutes: 90
needs: this series' Modules 1–4; [Systems for AI, Module 7](../ai-systems/module_07_EN.html)
lead: Split each batch across devices, measure DDP's gradient exchange, and check a distributed run against one process.
goals:
  - Start processes with `torch.distributed`, use its collectives and cost each in bytes per rank; a ring all-reduce sends $2(W-1)/W$ of the buffer from each rank, 865 MB per GPU per step for the 124M model's float32 gradients on 8 GPUs
  - Say what DDP does and measure it on CPU processes: the broadcast at construction, the gradient buckets all-reduced during the backward pass, and `no_sync` under gradient accumulation
  - Keep the same global batch $B=b\,m\,W$ across $W$ processes, control randomness, reconsider the learning rate if $B$ changes and launch with `torchrun`
---

Module 9 plans to train the series' 124M model on 10 billion tokens. At 40% MFU one H100 processes about 463,000 tokens per second. That works out to six hours on one GPU or 45 minutes on eight if each sustains the same rate. In **data parallelism** every device holds the whole model and trains on its own share of each batch. The $W$ processes start from identical weights and average gradients before updating their local copies. This lesson uses PyTorch 2.16 to follow that exchange, from the collective operations of `torch.distributed` to `DistributedDataParallel` (DDP), which can overlap communication with backpropagation. The experiment compares four CPU processes with one at the same global batch. A custom ring counts the gradient payload each rank sends.

```check
rate5_ = Rational(4, 10)*989*10**12/854654976
rounds(rate5_/1000, "463")
rounds(9999745024/rate5_/3600, "6.0")
rounds(9999745024/(8*rate5_)/60, "45")
```

## Processes, ranks and collectives {#collectives}

Here we run data parallelism with one process per device. The processes that work together form a **process group**, and each has a **rank**, from 0 to $W-1$, where the **world size** $W$ is the number of processes. On a cluster each process also has a **local rank**, its index among the processes on its own server, which picks its GPU. A process joins the default group with `dist.init_process_group`. By default (`init_method="env://"`) it reads four environment variables: `RANK`, `WORLD_SIZE`, and `MASTER_ADDR` and `MASTER_PORT`, the host and port of a key-value store the processes use to find each other. Rank 0 can host it, or the launcher can provide it. On a GPU server a launcher sets them, usually `torchrun` (below). The project's `launch`, which starts the processes of this series' CPU rehearsals, sets the address and a free port itself and passes each process its rank and the world size.

The **backend** moves tensors. [PyTorch recommends](https://docs.pytorch.org/docs/stable/distributed.html) **NCCL** for NVIDIA GPUs and **Gloo** for CPU tensors. With NCCL, give each process exclusive use of its GPUs. The default process-group operation timeout is 10 minutes for NCCL and 30 minutes for other backends. A timeout can cause the process to fail, so the launcher must handle worker failures (Module 8). Modules 6 and 7 use device meshes to organise ranks into more groups.

A **collective** is an operation that every rank of a group calls together, each with a tensor of an agreed shape. Systems for AI, Module 7 defines [the six standard ones](../ai-systems/module_07_EN.html#collectives); data parallelism and sharding need four, which `torch.distributed` provides as functions:

- `dist.all_reduce(t)` replaces `t` on every rank by its sum over the ranks (other reductions by `op=`).
- `dist.all_gather_into_tensor(out, t)` fills `out`, $W$ times as long as `t`, with every rank's `t` in rank order.
- `dist.reduce_scatter_tensor(out, t)` sums `t` over the ranks and leaves rank $r$ the $r$-th of $W$ equal pieces of the sum.
- `dist.broadcast(t, src)` copies rank `src`'s `t` to every rank.

The default synchronous call completes the operation on CPU tensors before returning. On CUDA it can return while the GPU is still working. Subsequent use on the same stream is ordered, but another stream may need explicit synchronisation. With `async_op=True` the call returns a work handle. Wait on that handle before consuming the result. Every rank of the group must issue compatible collectives in the same order. Mismatches can raise errors, hang or produce incorrect results.

A collective's cost is mostly the bytes each rank must send. Systems for AI, Module 7 costs a transfer as [a latency plus bytes over bandwidth](../ai-systems/module_07_EN.html#alpha-beta), $\alpha+n/\beta$, and derives the ring all-reduce. For the large tensors of training the bandwidth term dominates, and its coefficient is the bytes each rank sends. In a **ring**, each rank sends to the next and receives from the one before. A ring reduce-scatter takes $W-1$ steps; in each, every rank passes on one $W$-th of the buffer and adds the piece it receives to its own, so that after the last step each rank holds one piece summed over all ranks. A ring all-gather passes the finished pieces round in $W-1$ more steps, and the two together are the ring all-reduce. Here $n$ is the full buffer size in bytes, including the gathered output for all-gather. Assume equal chunks. The broadcast row gives a root injection lower bound for more than one rank.

| Collective | Each rank ends with | Bytes sent per rank or indicated root |
|---|---|---|
| All-reduce | the whole sum | $2(W-1)n/W$ |
| Reduce-scatter | $1/W$ of the sum | $(W-1)n/W$ |
| All-gather | all $W$ pieces | $(W-1)n/W$ |
| Broadcast | the root's buffer | $n$, from the root |

[NVIDIA's nccl-tests](https://github.com/NVIDIA/nccl-tests/blob/master/doc/PERFORMANCE.md) converts algorithm bandwidth to **bus bandwidth** with these factors. It multiplies the full buffer size divided by elapsed time by $2(W-1)/W$ for all-reduce, $(W-1)/W$ for reduce-scatter and all-gather, and 1 for broadcast. This normalised rate helps compare runs with hardware limits. The actual load on each link depends on topology and algorithm. A ring all-reduce moves twice the payload of either phase alone at the same precision. Each rank sends 1.5 buffers at 4 ranks and 1.75 at 8, approaching 2 as $W$ grows. At fixed global batch the work per device shrinks. NCCL can also use trees to reduce latency ([Systems for AI, Module 7](../ai-systems/module_07_EN.html#alpha-beta)).

::: example What the 124M model's gradients cost
The series' 124M model has 123,587,328 parameters. Under autocast, as the project trains, the weights stay in float32, and so do their gradients: 494,349,312 bytes. On 8 GPUs a ring all-reduce sends $2\times\tfrac78\times494{,}349{,}312=865{,}111{,}296$ bytes from each GPU, 865 MB a step. Ignoring latency and assuming the full 450 GB/s of one-way NVLink bandwidth that takes 1.92 ms; at 50 GB/s, the network between servers ([Systems for AI, Module 7](../ai-systems/module_07_EN.html#links)), 17.3 ms. A step of 524,288 tokens takes 141.6 ms on 8 H100s if the compute alone sustains 40% of dense peak, so the all-reduce would add 1.4% inside a server and 12.2% across servers if nothing hid it. All-reducing bf16 copies of the gradients would halve both. Do not add communication a second time if using an MFU already measured over complete distributed steps.
```check
N5_ = 123587328
g5_ = 4*N5_
same(g5_, 494349312)
ring5_ = 2*Rational(7, 8)*g5_
same(ring5_, 865111296)
rounds(ring5_/Float(450e9)*1000, "1.92")
rounds(ring5_/Float(50e9)*1000, "17.3")
step5_ = 524288*854654976/(8*Rational(4, 10)*989*10**12)
rounds(step5_*1000, "141.6")
rounds(ring5_/Float(450e9)/step5_*100, "1.4")
rounds(ring5_/Float(50e9)/step5_*100, "12.2")
same(2*Rational(3, 4), Rational(3, 2))
same(2*Rational(7, 8), Rational(7, 4))
```
:::

::: widget name=layout
Choose the 124M model on 8 GPUs, with data parallelism 8, tensor, pipeline and context parallelism 1, no sharding, "fp32 with bf16 autocast", $b=64$, $m=1$ and $T=1{,}024$: the data row shows the example's 865 MB per GPU per step. Double the GPUs and the data parallelism. How much does each GPU's traffic grow, and what happens to its memory and to the global batch?
:::

## What DDP does {#ddp}

`torch.nn.parallel.DistributedDataParallel`, **DDP**, makes a model data-parallel: `model = DDP(model)` after `init_process_group`, with `device_ids=[local_rank]` on a GPU. [Li and others (2020)](https://arxiv.org/abs/2006.15704) describe its design. In PyTorch 2.16 it does four things.

1. By default the constructor checks parameter shapes across ranks and **broadcasts** rank 0's parameters and buffers. All ranks must register the same model in the same order. The 2.16 implementation groups tensors for broadcast with a 250 MiB target. A single tensor can exceed the target. DDP also registers hooks to detect when trainable parameters' gradients are ready.
2. In the forward pass it runs the local model on the local micro-batch. By default (`forward_sync_buffers=True`) it can first broadcast rank 0's buffers again, for buffers that change during training, such as batch norm's running statistics.
3. During backpropagation DDP groups gradients into flat **buckets**. A bucket can start its asynchronous all-reduce when the last gradient arrives and all earlier buckets have been launched. This lets communication overlap with work on earlier layers. The default reducer averages across $W$ ranks. After `backward()` the optimiser can use the averaged gradients in `.grad` on the same stream.
4. Each rank updates the weights locally. Given the same optimiser state and averaged gradients, the ranks take the same step. Ordinary DDP training needs no per-step weight broadcast. Every rank keeps the whole training state, the 16 bytes per parameter of mixed-precision AdamW ([Foundation Models, Module 12](../llm/module_12_EN.html#memory)), which is what Module 6's sharding removes.

Here each rank takes a mean over $b$ equal-length sequences with no masked targets. Averaging $W$ local gradients gives the gradient of the global mean loss. With unequal counts of valid targets, equal weighting of ranks would be wrong. For a single micro-batch, scale each local loss sum by $W$ divided by the global valid-target count before the backward pass. This comparison assumes the same model computation on each example. Different random masks or local batch statistics can also change gradients. Even in this deterministic example floating-point summation order changes with the layout (Module 1).

Buckets trade latency against overlap. One all-reduce per parameter tensor would pay the latency $\alpha$ 110 times a step for the 124M model; one all-reduce of everything could not start until the backward pass had ended. In the [DDP implementation](https://github.com/pytorch/pytorch/blob/main/torch/nn/parallel/distributed.py) tested here, omitting the cap gives rebuilt buckets a target equivalent to `bucket_cap_mb=25` MiB, except for the first, which targets 1 MiB to start earlier. A bucket closes on reaching the target. A large indivisible gradient can take it far past the target. Every rank must all-reduce the same buckets in the same order, so DDP starts bucket $i+1$ only after bucket $i$. The order decides the overlap: a bucket is ready when its last gradient is, so it should hold gradients that are completed together. In PyTorch 2.16, unless told that some parameters may receive no gradient (`find_unused_parameters=True`), DDP initially puts this model's dense, same-dtype gradients in one bucket, notes the order in which the gradients arrive, and rebuilds the buckets in that order before the second step. The backward pass runs from the output layer back to the embedding, so the last blocks' gradients arrive first, and their buckets are all-reduced while earlier blocks' gradients are still being computed. The embedding is the first layer, so its gradient arrives last, and the bucket that holds it overlaps with nothing. In the series' model the embedding matrix is also the output layer, whose part of the gradient is computed first, but the shared matrix's gradient is complete only when both parts have been added, at the very end of the backward pass. [Systems for AI, Module 8](../ai-systems/module_08_EN.html#communication) models how much communication overlap hides; Exercise 5.3 applies it to these buckets.

::: example The 124M model's buckets
The compute block wraps the 124M model in DDP with the default caps and records its buckets. The first step all-reduces a single bucket of all 123,587,328 gradients, once all 110 tensors are complete. From the second step there are 13. The first holds the final norm's gains and the last block's `w2`, 1,573,632 gradients, 6.00 MiB: it passed 1 MiB with `w2`'s 6 MiB. Each of the next 11 holds 7,079,424 gradients, 27.01 MiB: one block's worth, from a block's `w3` to the next block's `w2`, closed on passing 25 MiB. The last holds the rest of block 0 and the embedding, 44,140,032 gradients, 168.38 MiB, which is 35.7% of the gradients and is all-reduced once all gradients are ready. On 8 GPUs its ring sends $1.75\times176{,}560{,}128$ bytes from each GPU, 0.687 ms over NVLink and 6.18 ms at 50 GB/s, in the ideal bandwidth-only model.
```check
blk5_ = 4*768**2 + 3*768*2048 + 2*768
same(blk5_, 7079424)
same(768 + 768*2048, 1573632)
rounds(Rational(1573632*4, 2**20), "6.00")
rounds(Rational(768*2048*4, 2**20), "6.00")
rounds(Rational(7079424*4, 2**20), "27.01")
same(blk5_ - 768*2048 + 50304*768, 44140032)
same(1573632 + 11*7079424 + 44140032, 123587328)
same(12*blk5_ + 50304*768 + 768, 123587328)
rounds(Rational(44140032*4, 2**20), "168.38")
rounds(Rational(44140032, 123587328)*100, "35.7")
same(44140032*4, 176560128)
rounds(Rational(7, 4)*176560128/Float(450e9)*1000, "0.687")
rounds(Rational(7, 4)*176560128/Float(50e9)*1000, "6.18")
```
:::

Three other settings matter for the series' model. `forward_sync_buffers` controls forward-time buffer broadcasts. The older `broadcast_buffers` flag is deprecated. Disabling forward-time sync still lets DDP synchronise buffers at construction. The series' model has only its RoPE tables, constants that every rank computes identically, 262,144 bytes for the 124M model, so `forward_sync_buffers=False` spares a collective per step that achieves nothing. A **communication hook**, registered with `model.register_comm_hook(state, hook)`, replaces the all-reduce of each bucket by any function of the bucket that returns a future holding the result. PyTorch ships `bf16_compress_hook`, which all-reduces a bf16 copy of each bucket, half the bytes, at the cost of summing the gradients in bf16; the compute block uses a hook of its own to count bytes. And `gradient_as_bucket_view=True` makes the parameters' `.grad` views into the buckets, which can save up to one gradient buffer after the first iteration. A custom communication hook must perform the averaging itself.

Gradient accumulation (Module 3) needs one more piece. A step of $m$ micro-batches runs $m$ backward passes, and DDP all-reduces in every one, $m$ times the traffic for the same result: the sum all-reduce is linear, so averaging each micro-batch's gradients and adding them gives what adding first and averaging once gives. `model.no_sync()` turns the all-reduce off. Inside it gradients accumulate locally, and the next backward pass outside it all-reduces the accumulated sum. The documentation warns that the forward pass must be inside the context too, since DDP decides during the forward pass whether the backward pass will synchronise. The project's `train_step` wraps the forward and backward passes of all but the last micro-batch; nanoGPT and llm.c set `model.require_backward_grad_sync` directly, the flag that `no_sync` toggles.

::: example Accumulation and the all-reduce
llm.c's PyTorch script trains GPT-2 small on 8 GPUs with micro-batches of 32 sequences of 1,024 tokens and 524,288 tokens a step, so $m=524{,}288/(32\times1{,}024\times8)=2$. With synchronisation on the second micro-batch only, each GPU sends 865 MB a step for float32 gradients of the series' 124M model; all-reducing both micro-batches would send 1.73 GB. The compute block measures the same factor of 2 on its own model: 3,737,472 bytes per rank with `no_sync` and 7,474,944 without, for gradients that agree within $10^{-6}$.
```check
same(Rational(524288, 32*1024*8), 2)
same(2*865111296, 1730222592)
rounds(Float(1730222592)/10**9, "1.73")
same(2*3737472, 7474944)
```
:::

## One run on W processes {#consistency}

A data-parallel step has three sizes: $b$ sequences per micro-batch on each rank, $m$ micro-batches per step, and $W$ ranks. The optimiser sees the **global batch** of
$$
B=b\,m\,W
$$
sequences of $T$ tokens. The learning rate, the schedule and the token budget were all set for one $B$, so when the number of GPUs changes, the safe move is to keep $B$ and change $b$ or $m$. llm.c's training script computes $m$ from a target number of tokens per step, and nanoGPT's divides its accumulation steps by $W$: both keep $B$ when $W$ changes. With the project's loader, which the next paragraphs explain, keeping $B$ keeps the very batches, so a run on any $W$ that divides $B$ can use the same data, provided each global micro-batch splits evenly too.

::: example One global batch, four device counts
Module 9's plan for the 124M model takes $B=512$ sequences of 1,024 tokens, 524,288 tokens a step, as $b=64$, $m=1$ on $W=8$. On 16 GPUs in two servers the same $B$ is $32\times1\times16$; on 4 GPUs $64\times2\times4$; on one GPU $64\times8\times1$, by Module 3's gradient accumulation. nanoGPT's GPT-2 configuration takes $12\times5\times8=480$ sequences, 491,520 tokens a step, and llm.c's PyTorch script $32\times2\times8=512$. The compute block runs $4\times2\times4$ on 4 ranks and $8\times2\times2$ on 2: the same 32 sequences a step as $16\times2\times1$ in one process.
```check
same(64*1*8, 512)
same(512*1024, 524288)
same(32*1*16, 512)
same(64*2*4, 512)
same(64*8*1, 512)
same(12*5*8, 480)
same(480*1024, 491520)
same(32*2*8, 512)
same(4*2*4, 32)
same(8*2*2, 32)
same(16*2*1, 32)
```
:::

If $B$ must change, for instance because the GPUs are given and $b$ is at its memory limit, the learning rate must be reconsidered. For SGD, [Goyal and others (2017)](https://arxiv.org/abs/1706.02677) stated the **linear scaling rule**, "when the minibatch size is multiplied by k, multiply the learning rate by k", and with a warmup it let them train ResNet-50 on ImageNet with 8,192 images per batch on 256 GPUs in an hour. For Adam, [Malladi and others (2022)](https://arxiv.org/abs/2205.10287) derived a **square-root rule** from a stochastic differential equation that approximates the optimiser: when the batch grows $\kappa$ times, multiply the learning rate by $\sqrt\kappa$, set each $\beta$ to $1-\kappa(1-\beta)$, and divide $\epsilon$ by $\sqrt\kappa$. Check that both new beta values lie in $[0,1)$. Both rules have limited ranges. Beyond the critical batch size of [Foundation Models, Module 11](../llm/module_11_EN.html#batch), a larger batch saves few steps for many more tokens, and a learning rate scaled up by rule can diverge. Treat the rules as the centre of a short sweep at the new batch, as Module 4 sweeps (Exercise 5.2). Published recipes set the two together: GPT-3's smallest model, of 125 million parameters, was trained with 0.5 million tokens per batch at a learning rate of $6\times10^{-4}$, its 1.3-billion-parameter model with 1 million tokens at $2\times10^{-4}$ (Brown and others, 2020).

The batches must be consistent too. The project's `Loader` draws the starts of the whole global batch, $b\,W$ windows per micro-batch, on every rank and from the same seed, and rank $r$ keeps the $r$-th slice of $b$. That costs each rank $b\,W$ random integers per micro-batch instead of $b$, next to nothing beside a training step, and buys three things. The ranks need no coordination for sampling: no rank tells another what to read, and no shared position in a file needs a lock. Together they train on exactly the batch one process would draw (Module 2 checked that four ranks' slices make one process's batch), so a run on $W$ processes can be tested against a run on one, as the compute block does. And the batches do not depend on $W$: a run saved on 8 GPUs and resumed on 4 with the same $B$ continues with exactly the batches it would have seen, and the loader's state, one generator's state that is the same on every rank, is saved once.

[llm.c's PyTorch loader](https://github.com/karpathy/llm.c/blob/master/train_gpt2.py) assigns rank $r$ consecutive windows at offsets $r\,bT$, $(r+W)\,bT$, $(r+2W)\,bT$, … within a shard. Changing $W$ changes each rank's stride. With a fixed global batch the union of windows can stay the same away from shard boundaries. [nanoGPT](https://github.com/karpathy/nanoGPT/blob/master/train.py) seeds torch with 1337 plus the rank, then samples with `torch.randint`. Exact replay would require restoring every rank's generator state. Beware of giving every rank the same seed and an unsliced local loader. All $W$ ranks then draw the same windows. In our deterministic model they produce identical gradients, so we pay for $B$ sequences but get the gradient of $B/W$. The experiment reproduces this bug.

Randomness inside the model follows the same logic. Under DDP the initial weights may differ between ranks, since its constructor broadcasts rank 0's; the compute block builds a different model on each rank and finds all four holding rank 0's afterwards. FSDP2 (Module 6) does not automatically broadcast rank 0's initial weights, so the project seeds torch identically on every rank before building a model, whichever wrapper follows. Our model uses no dropout, but anything random inside a step, such as dropout or random masking, needs a deliberate choice between the same draw on every rank and different draws, as one process would make for different sequences. Keeping the data's randomness on its own generator, as the project's loader does with NumPy's, stops such choices from moving the batches.

A few duties fall to one rank, usually rank 0, and the others must not trip over them. Each rank computes the loss of its own micro-batches, so the project's `train_step` all-reduces the logged loss, and rank 0 prints it. The weights and the optimiser's state are identical on every rank, so rank 0 saves the checkpoint, including the step, optimiser state, model state from `model.module.state_dict()` (the wrapper prefixes every name with `module.`) and the loader's state, while the others wait at a barrier until the file is written. Rank 0 may evaluate alone, but through `model.module`, not the wrapper: DDP's forward pass may begin with a broadcast of the buffers, a collective, and rank 0 would then wait for ranks that are not evaluating until the timeout. A run on two CPU processes here did exactly that. The alternative is for every rank to score a share of the held-out windows and all-reduce the sums.

On a GPU server the processes are started by **torchrun**, PyTorch's launcher. It starts `--nproc-per-node` copies of the script on each server and gives each its environment. Then it watches them: if one fails, it stops them all and restarts the whole group, up to `--max-restarts` times, so the script must resume from its last checkpoint (Module 8). The minimal script below only saves checkpoints. Leave retries disabled until you add a resume path. With `--standalone` it runs on one server and finds a free port itself; across servers, every server runs the same command and the processes meet at a rendezvous endpoint. [Its documentation](https://docs.pytorch.org/docs/stable/elastic/run.html) lists what each process receives. It also warns that `RANK` is not stable across restarts: a restarted process may receive another rank. With the project's loader that does not matter, since each rank derives its slice from the rank it is given and every rank draws the same global batch.

```bash norun
# One server of 8 GPUs: the 124M plan
torchrun --standalone --nproc-per-node=8 train_ddp.py

# Two servers of 8 GPUs: the same command on both, meeting at host:port of one of them
torchrun --nnodes=2 --nproc-per-node=8 --max-restarts=0 \
    --rdzv-id=$JOB_ID --rdzv-backend=c10d --rdzv-endpoint=$HOST_NODE_ADDR train_ddp.py

# What each process finds in its environment, here the sixth process of the first command:
#   RANK=5  LOCAL_RANK=5  WORLD_SIZE=8  LOCAL_WORLD_SIZE=8  GROUP_RANK=0 (the server's index)
#   MASTER_ADDR, MASTER_PORT     where the process-group store listens; init_process_group reads them
#   TORCHELASTIC_RESTART_COUNT   how many times the group has been restarted
#   OMP_NUM_THREADS=1            set by torchrun for more than one process per server, unless already set
```

::: compute Four processes, one run
Train the project's tiny model (width 64, 2 blocks, context 64, 622,912 parameters) with DDP on four CPU processes and gloo, for 20 steps of 32 sequences, $4\times2\times4$, and compare it with one process at the same global batch. Build a different model on each rank, to probe four embedding entries before and after the broadcast; average the gradients with a ring all-reduce written with `isend` and `recv` and installed as DDP's communication hook, so that each rank counts the bytes it sends; count what DDP broadcasts by wrapping the function it broadcasts with; and run one accumulation step with and without `no_sync`. Repeat on two processes ($8\times2\times2$) with DDP's own all-reduce and `forward_sync_buffers=False`, and on four with the naive loader. Before that, call the four collectives on small tensors and run the ring on a buffer the size of the model's gradients; after it, record the 124M model's broadcast and buckets on two processes. The first two blocks are the project's code, with a portable launcher, without `generate`, `evaluate` and the checkpoint functions, which this lesson does not use. The launcher chooses `spawn` on macOS and `fork` on Linux. The core's `train_step` already calls `no_sync` and all-reduces the logged loss. The other three blocks are the experiment.
```python
import atexit
import contextlib
import datetime
import gzip
import json
import math
import os
import shutil
import socket
import tempfile
import time
import traceback
import zlib
from dataclasses import dataclass

os.environ.setdefault("TORCH_CPP_LOG_LEVEL", "ERROR")   # before torch: silences gloo's IPv6 warnings
import numpy as np
import torch
import torch.distributed as dist
import torch.multiprocessing as mp
import torch.nn as nn
import torch.nn.functional as F
import torch.utils.checkpoint

torch.set_num_threads(1)   # float results can depend on the thread count; one thread reproduces anywhere

# ---------------------------------------------------------------------------------------------- data

EOT = "<|endoftext|>"   # the end-of-text token, appended to every document


def read_documents(path="fineweb-edu-sample.jsonl.gz"):
    """The documents of a JSON-lines file, each a dict with id, url, score and text."""
    with gzip.open(path, "rt", encoding="utf-8") as f:
        return [json.loads(line) for line in f]


def split_documents(docs, val_share=0.05):
    """Split by whole documents, by a hash of each id: stable whatever the order or size of the corpus."""
    is_val = [zlib.crc32(d["id"].encode()) / 2**32 < val_share for d in docs]
    return [d for d, v in zip(docs, is_val) if not v], [d for d, v in zip(docs, is_val) if v]


def train_tokenizer(texts, vocab_size=8192):
    """A byte-level BPE tokenizer (GPT-2's pre-tokenizer and byte alphabet) with an end-of-text token.
    Needs tokenizers 0.23: version 1.0 has no trainer."""
    from tokenizers import Tokenizer, decoders, models, pre_tokenizers, trainers
    tok = Tokenizer(models.BPE())
    tok.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
    tok.decoder = decoders.ByteLevel()
    trainer = trainers.BpeTrainer(vocab_size=vocab_size, special_tokens=[EOT], show_progress=False,
                                  initial_alphabet=pre_tokenizers.ByteLevel.alphabet())
    tok.train_from_iterator(texts, trainer)
    return tok


def token_bytes(tok):
    """How many bytes of text each token stands for (0 for end-of-text), to turn nats into bits per byte.
    The byte-level alphabet spells every byte with one character, so a token's length is its bytes."""
    n = np.zeros(tok.get_vocab_size(), dtype=np.int64)
    for token, i in tok.get_vocab().items():
        n[i] = len(token)
    n[tok.token_to_id(EOT)] = 0
    return n


def encode_to_file(tok, texts, path):
    """Encode documents, each followed by end-of-text, into a uint16 file; return it memory-mapped.
    "<|endoftext|>" inside a document is encoded as text, so only the appended id marks a document's end."""
    assert tok.get_vocab_size() <= 2**16, "uint16 holds token ids below 65,536"
    eot = tok.token_to_id(EOT)
    tok.encode_special_tokens = True    # despite its name: special tokens' text is encoded as ordinary text
    pieces = [np.array(e.ids + [eot], dtype=np.uint16) for e in tok.encode_batch(texts)]
    tok.encode_special_tokens = False
    out = np.memmap(path, dtype=np.uint16, mode="w+", shape=(sum(len(p) for p in pieces),))
    start = 0
    for p in pieces:
        out[start:start + len(p)] = p
        start += len(p)
    out.flush()
    return np.memmap(path, dtype=np.uint16, mode="r")


@dataclass
class Data:
    tokenizer: object
    train: np.ndarray        # uint16 token ids, memory-mapped
    val: np.ndarray
    token_bytes: np.ndarray  # bytes per token id
    val_bytes: int           # UTF-8 bytes of the validation documents


def prepare_data(path="fineweb-edu-sample.jsonl.gz", vocab_size=8192, val_share=0.05, out_dir=None):
    """Split the corpus by document, train the tokenizer on the training split, write both splits. The files
    go to a fresh temporary folder, removed at exit, unless out_dir is given: runs side by side never share."""
    train_docs, val_docs = split_documents(read_documents(path), val_share)
    tok = train_tokenizer([d["text"] for d in train_docs], vocab_size)
    if out_dir is None:
        out_dir = tempfile.mkdtemp(prefix="pretrain-")
        atexit.register(shutil.rmtree, out_dir, ignore_errors=True)
    train = encode_to_file(tok, [d["text"] for d in train_docs], os.path.join(out_dir, "train.bin"))
    val = encode_to_file(tok, [d["text"] for d in val_docs], os.path.join(out_dir, "val.bin"))
    val_bytes = sum(len(d["text"].encode("utf-8")) for d in val_docs)
    return Data(tok, train, val, token_bytes(tok), val_bytes)


class Loader:
    """Random windows of context + 1 tokens (they may cross document boundaries), drawn by the loader's own
    generator. Every rank draws the starts of the whole global batch and keeps its own slice, so ranks need
    no coordination and together see exactly the batch one process would. The generator's state is the
    loader's position: restored, a resumed run sees exactly the batches it would have."""

    def __init__(self, tokens, batch_size, context, seed=0, rank=0, world_size=1):
        assert batch_size % world_size == 0, "the global batch must split evenly over the ranks"
        self.tokens, self.batch_size, self.context = tokens, batch_size, context
        self.rank, self.world_size = rank, world_size
        self.rng = np.random.default_rng(seed)

    def next_batch(self):
        starts = self.rng.integers(0, len(self.tokens) - self.context, self.batch_size)
        local = self.batch_size // self.world_size
        starts = starts[self.rank * local:(self.rank + 1) * local]
        windows = np.stack([self.tokens[s:s + self.context + 1] for s in starts]).astype(np.int64)
        windows = torch.from_numpy(windows)
        return windows[:, :-1], windows[:, 1:]   # inputs, and targets shifted by one

    def state_dict(self):
        return {"rng": self.rng.bit_generator.state}

    def load_state_dict(self, state):
        self.rng.bit_generator.state = state["rng"]
```
```python
# --------------------------------------------------------------------------------------------- model

@dataclass
class GPTConfig:
    vocab: int = 8192
    context: int = 128
    width: int = 128
    layers: int = 4
    heads: int = 4
    kv_heads: int = 4           # fewer than heads: grouped-query attention
    hidden: int = 0             # MLP width; 0: 4 x width (relu), 8/3 x width rounded up to 32 (swiglu)
    norm: str = "rmsnorm-pre"   # "none", "layernorm-post" or "rmsnorm-pre"
    pos: str = "rope"           # "learned" or "rope"
    mlp: str = "swiglu"         # "relu" or "swiglu"
    tied: bool = True           # the output layer reuses the token embedding matrix
    bias: bool = False          # biases in the MLP, the LayerNorms and the output layer
    rope_base: float = 10000.0
    recompute: bool = False     # activation checkpointing: recompute each block in the backward pass


def make_norm(cfg):
    if cfg.norm == "none":
        return nn.Identity()
    if cfg.norm == "layernorm-post":
        return nn.LayerNorm(cfg.width, bias=cfg.bias)
    return nn.RMSNorm(cfg.width, eps=1e-5)


def rope_tables(cfg):
    """Cosines and sines of the angles t x theta_i, theta_i = base^(-2i/head width), for every position t."""
    head_dim = cfg.width // cfg.heads
    theta = cfg.rope_base ** (-torch.arange(0, head_dim, 2, dtype=torch.float64) / head_dim)
    angles = torch.arange(cfg.context, dtype=torch.float64)[:, None] * theta
    return angles.cos().float(), angles.sin().float()


def rotate(x, cos, sin):
    """RoPE: turn each pair (x[2i], x[2i+1]) of a head's vector at position t through the angle t x theta_i."""
    c, s = cos[:x.size(-2)], sin[:x.size(-2)]
    x1, x2 = x[..., 0::2], x[..., 1::2]
    return torch.stack((x1 * c - x2 * s, x1 * s + x2 * c), dim=-1).flatten(-2)


class Attention(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        assert cfg.width % cfg.heads == 0 and cfg.heads % cfg.kv_heads == 0
        self.head_dim, self.rope = cfg.width // cfg.heads, cfg.pos == "rope"
        self.wq = nn.Linear(cfg.width, cfg.heads * self.head_dim, bias=False)
        self.wk = nn.Linear(cfg.width, cfg.kv_heads * self.head_dim, bias=False)
        self.wv = nn.Linear(cfg.width, cfg.kv_heads * self.head_dim, bias=False)
        self.wo = nn.Linear(cfg.heads * self.head_dim, cfg.width, bias=False)

    def forward(self, x, cos, sin):
        B, T, _ = x.shape
        # (B, heads, T, head_dim); -1 lets tensor parallelism give each rank a share of the heads
        q = self.wq(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        k = self.wk(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        v = self.wv(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        if self.rope:
            q, k = rotate(q, cos, sin), rotate(k, cos, sin)   # queries and keys turn; values do not
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True, enable_gqa=k.size(1) < q.size(1))
        return self.wo(y.transpose(1, 2).reshape(B, T, -1))


class MLP(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        hidden = cfg.hidden or (4 * cfg.width if cfg.mlp == "relu" else 32 * math.ceil(8 * cfg.width / 3 / 32))
        self.w1 = nn.Linear(cfg.width, hidden, bias=cfg.bias)
        self.w2 = nn.Linear(hidden, cfg.width, bias=cfg.bias)
        self.w3 = nn.Linear(cfg.width, hidden, bias=cfg.bias) if cfg.mlp == "swiglu" else None

    def forward(self, x):
        if self.w3 is None:
            return self.w2(F.relu(self.w1(x)))
        return self.w2(F.silu(self.w1(x)) * self.w3(x))   # SwiGLU: a gated MLP


class Block(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        self.attn, self.mlp = Attention(cfg), MLP(cfg)
        self.norm1, self.norm2 = make_norm(cfg), make_norm(cfg)
        self.post = cfg.norm == "layernorm-post"

    def forward(self, x, cos, sin):
        if self.post:   # the original Transformer: normalise after each residual addition
            x = self.norm1(x + self.attn(x, cos, sin))
            return self.norm2(x + self.mlp(x))
        x = x + self.attn(self.norm1(x), cos, sin)   # pre-norm; with norm "none" the norms are identities
        return x + self.mlp(self.norm2(x))


class GPT(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        assert cfg.norm in ("none", "layernorm-post", "rmsnorm-pre") and cfg.pos in ("learned", "rope")
        assert cfg.mlp in ("relu", "swiglu")
        self.cfg = cfg
        self.tok_emb = nn.Embedding(cfg.vocab, cfg.width)
        self.pos_emb = nn.Embedding(cfg.context, cfg.width) if cfg.pos == "learned" else None
        self.blocks = nn.ModuleList(Block(cfg) for _ in range(cfg.layers))
        self.norm = make_norm(cfg) if cfg.norm == "rmsnorm-pre" else nn.Identity()   # final norm
        self.head = nn.Linear(cfg.width, cfg.vocab, bias=cfg.bias)
        if cfg.tied:
            self.head.weight = self.tok_emb.weight
        cos, sin = rope_tables(cfg)
        self.register_buffer("cos", cos, persistent=False)
        self.register_buffer("sin", sin, persistent=False)
        self.init_weights()

    def init_weights(self):
        """Normal(0, 0.02) matrices and embeddings; the two projections per block that write into the
        residual stream get 0.02 / sqrt(2L), so the stream's variance does not grow with depth (GPT-2).
        Biases start at 0 and norm gains at 1. Seed torch before building a model."""
        for name, p in self.named_parameters():
            if name.endswith("bias"):
                nn.init.zeros_(p)
            elif p.dim() == 1:
                nn.init.ones_(p)
            elif name.endswith(("attn.wo.weight", "mlp.w2.weight")):
                nn.init.normal_(p, 0.0, 0.02 / math.sqrt(2 * self.cfg.layers))
            else:
                nn.init.normal_(p, 0.0, 0.02)

    def num_params(self):
        return sum(p.numel() for p in self.parameters())   # a tied matrix is counted once

    def flops_per_token(self):
        """Training FLOPs per token: 6 per weight that multiplies (every matrix, the output layer included,
        but not the embedding lookups), plus 12 x L x width x T for the attention scores and the weighted
        sum of values (Kaplan et al., 2020; PaLM's MFU), counting the full T x T scores."""
        matmul = sum(p.numel() for n, p in self.named_parameters() if p.dim() == 2 and "emb" not in n)
        if self.cfg.tied:
            matmul += self.tok_emb.weight.numel()   # the shared matrix is also the output layer
        return 6 * matmul + 12 * self.cfg.layers * self.cfg.width * self.cfg.context

    def forward(self, idx):
        x = self.tok_emb(idx)
        if self.pos_emb is not None:
            x = x + self.pos_emb(torch.arange(idx.size(1), device=idx.device))
        for block in self.blocks:
            if self.cfg.recompute and self.training:   # keep only the block's input; recompute the rest
                x = torch.utils.checkpoint.checkpoint(block, x, self.cos, self.sin, use_reentrant=False)
            else:
                x = block(x, self.cos, self.sin)
        return self.head(self.norm(x))   # logits


def lm_loss(logits, targets, z_loss=0.0):
    """Mean next-token cross-entropy in nats, computed in float32, plus z_loss x mean(log Z^2) (PaLM),
    which keeps the softmax's log-normaliser near 0. Returns (loss to minimise, cross-entropy)."""
    logits = logits.float()
    ce = F.cross_entropy(logits.flatten(0, 1), targets.flatten())
    if not z_loss:
        return ce, ce
    return ce + z_loss * torch.logsumexp(logits, dim=-1).pow(2).mean(), ce


# ------------------------------------------------------------------------------------------ training

@dataclass
class TrainConfig:
    steps: int = 300
    batch_size: int = 16        # sequences per micro-batch, over all ranks together
    accum: int = 1              # micro-batches per optimiser step
    lr: float = 3e-3
    schedule: str = "wsd"       # "wsd", "cosine" or "constant"
    warmup: int = 30
    decay_frac: float = 0.2     # WSD: the share of the steps spent decaying
    min_lr_ratio: float = 0.0   # the final learning rate as a share of lr
    weight_decay: float = 0.1
    beta1: float = 0.9
    beta2: float = 0.95
    clip: float = 1.0           # 0: no clipping (the gradient norm is still measured)
    z_loss: float = 0.0
    bf16: bool = False          # bfloat16 autocast for the forward pass


def wsd(step, total, warmup, decay_frac=0.2, min_ratio=0.0):
    """Warmup-stable-decay: rise linearly over warmup steps, hold, then fall linearly towards min_ratio
    over the last decay_frac of the steps. Returns the multiplier of the peak learning rate."""
    if step < warmup:
        return (step + 1) / warmup
    decay_start = total - round(decay_frac * total)
    if step < decay_start:
        return 1.0
    return min_ratio + (1 - min_ratio) * (total - step) / (total - decay_start)


def cosine(step, total, warmup, min_ratio=0.0):
    """Linear warmup, then half a cosine from 1 down to min_ratio at the last step."""
    if step < warmup:
        return (step + 1) / warmup
    progress = (step - warmup) / max(1, total - 1 - warmup)
    return min_ratio + (1 - min_ratio) * 0.5 * (1 + math.cos(math.pi * progress))


def learning_rate(step, tc):
    if tc.schedule == "wsd":
        return tc.lr * wsd(step, tc.steps, tc.warmup, tc.decay_frac, tc.min_lr_ratio)
    if tc.schedule == "cosine":
        return tc.lr * cosine(step, tc.steps, tc.warmup, tc.min_lr_ratio)
    return tc.lr


def make_optimizer(model, tc):
    """AdamW with weight decay on the matrices of the linear layers only. Gains and biases are not
    decayed (decay would pull a gain towards 0, not 1), nor are embedding tables: AdamW decays every row
    at every step, while a row learns only when its token appears, so decay would erode rare tokens.
    With tied embeddings the shared matrix counts as an embedding."""
    decay, no_decay = [], []
    for name, p in model.named_parameters():
        (decay if p.dim() == 2 and "emb" not in name else no_decay).append(p)
    groups = [{"params": decay, "weight_decay": tc.weight_decay}, {"params": no_decay, "weight_decay": 0.0}]
    return torch.optim.AdamW(groups, lr=tc.lr, betas=(tc.beta1, tc.beta2), eps=1e-8)


def global_value(x):
    """A Python float from a tensor, a DTensor (gathered from its shards) or a number."""
    if hasattr(x, "full_tensor"):
        x = x.full_tensor()
    return float(x)


def clip_gradients(params, max_norm):
    """Scale all gradients down together if their global norm exceeds max_norm (0: never); return the norm
    before clipping. Unlike nn.utils.clip_grad_norm_, works with a mix of DTensors and plain tensors."""
    grads = [p.grad for p in params if p.grad is not None]
    norm = math.sqrt(sum(global_value(g.pow(2).sum()) for g in grads))
    if 0 < max_norm < norm:
        for g in grads:
            g.mul_(max_norm / (norm + 1e-6))
    return norm


def train_step(model, opt, loader, tc, step, measure=True):
    """One optimiser step: set the learning rate, accumulate gradients over tc.accum micro-batches, clip,
    update. Returns the step's statistics: mean cross-entropy, gradient norm before clipping, and the
    update-to-weight ratio of the matrices (|change| / |weights|), if measure is true."""
    lr = learning_rate(step, tc)
    for group in opt.param_groups:
        group["lr"] = lr
    loss = 0.0
    for i in range(tc.accum):
        x, y = loader.next_batch()
        last = i == tc.accum - 1
        # DDP all-reduces gradients in every backward pass; skip it but for the last micro-batch
        sync = contextlib.nullcontext() if last or not hasattr(model, "no_sync") else model.no_sync()
        with sync:
            with torch.autocast("cpu", dtype=torch.bfloat16, enabled=tc.bf16):
                logits = model(x)
            total, ce = lm_loss(logits, y, tc.z_loss)
            (total / tc.accum).backward()
        loss += ce.item() / tc.accum
    if dist.is_initialized():   # report the loss over all ranks' data
        t = torch.tensor(loss, dtype=torch.float64)
        dist.all_reduce(t)
        loss = t.item() / dist.get_world_size()
    grad_norm = clip_gradients(model.parameters(), tc.clip)
    matrices = [p for p in model.parameters() if p.dim() == 2]
    before = [p.detach().clone() for p in matrices] if measure else []
    opt.step()
    opt.zero_grad(set_to_none=True)
    stats = {"step": step + 1, "lr": lr, "loss": loss, "grad_norm": grad_norm}
    if measure:
        change = sum(global_value((p.detach() - b).pow(2).sum()) for p, b in zip(matrices, before))
        weight = sum(global_value(b.pow(2).sum()) for b in before)
        stats["update_ratio"] = math.sqrt(change / weight)
    return stats


def train(model, opt, loader, tc, start=0, stop=None, log_every=50, print_log=False):
    """Steps start to stop (default tc.steps) of a run. Returns one statistics dict per step, with the
    seconds since start; the update ratio is measured on logging steps only. Printed lines hold only
    reproducible numbers; timings vary from run to run and machine to machine."""
    history, t0 = [], time.perf_counter()
    for step in range(start, tc.steps if stop is None else stop):
        logging = (step + 1) % log_every == 0
        stats = train_step(model, opt, loader, tc, step, measure=logging)
        stats["seconds"] = time.perf_counter() - t0
        history.append(stats)
        if logging and print_log:
            print(f"step {stats['step']:4d}  loss {stats['loss']:.3f}  grad norm {stats['grad_norm']:.3f}  "
                  f"update/weight {stats['update_ratio']:.1e}  lr {stats['lr']:.1e}")
    return history


# ------------------------------------------------------------------------------------ many processes

def to_numpy(x):
    """Tensors (in lists, tuples and dicts) as NumPy arrays, which survive the trip from a child process."""
    if isinstance(x, torch.Tensor):
        return x.detach().numpy().copy()
    if isinstance(x, dict):
        return {k: to_numpy(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return type(x)(to_numpy(v) for v in x)
    return x


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


import sys


def run_rank(rank, world_size, fn, args, reports):
    """Module scope lets spawn look up this function in a fresh interpreter."""
    try:
        torch.set_num_threads(1)
        dist.init_process_group("gloo", rank=rank, world_size=world_size,
                                timeout=datetime.timedelta(seconds=60))
        try:
            result = to_numpy(fn(rank, world_size, *args))
        finally:
            dist.destroy_process_group()
        reports.put((rank, result, None))
    except Exception:
        reports.put((rank, None, traceback.format_exc()))


def launch(fn, world_size, *args, port=None):
    """Run one CPU process per rank on a single host and return results in rank order."""
    os.environ.update(MASTER_ADDR="127.0.0.1", MASTER_PORT=str(port or free_port()),
                      TOKENIZERS_PARALLELISM="false")
    if sys.platform == "darwin":
        os.environ["GLOO_SOCKET_IFNAME"] = "lo0"
    ctx = mp.get_context("fork" if sys.platform.startswith("linux") else "spawn")
    reports = ctx.Queue()
    workers, results = [], [None] * world_size
    try:
        for rank in range(world_size):
            p = ctx.Process(target=run_rank, args=(rank, world_size, fn, args, reports))
            p.start()
            workers.append(p)
        for _ in workers:
            rank, result, error = reports.get(timeout=180)
            if error:
                raise RuntimeError(f"rank {rank} failed:\n{error}")
            results[rank] = result
        for p in workers:
            p.join(timeout=30)
            if p.exitcode != 0:
                raise RuntimeError("worker did not exit cleanly")
        return results
    finally:
        for p in workers:
            if p.is_alive():
                p.terminate()
            p.join()
        reports.close()
```
```python
from torch.distributed.algorithms.ddp_comm_hooks.default_hooks import allreduce_hook
from torch.nn.parallel import DistributedDataParallel as DDP


# --- collectives, and a ring all-reduce written with send and recv
def ring_reduce_scatter(chunks):
    """Ring reduce-scatter of W chunks: afterwards this rank holds the sum of chunks[rank] over all ranks.
    In each of W - 1 steps every rank sends one chunk to the next rank and adds the one it receives."""
    rank, world = dist.get_rank(), dist.get_world_size()
    sent = 0
    for s in range(world - 1):
        out, into = chunks[(rank - s - 1) % world], chunks[(rank - s - 2) % world]
        incoming = torch.empty_like(into)
        request = dist.isend(out, (rank + 1) % world)    # send without waiting, so that no rank blocks
        dist.recv(incoming, (rank - 1) % world)
        request.wait()
        into += incoming
        sent += out.numel() * out.element_size()
    return sent


def ring_all_gather(chunks):
    """Ring all-gather: each rank starts with chunks[rank] complete and passes complete chunks along."""
    rank, world = dist.get_rank(), dist.get_world_size()
    sent = 0
    for s in range(world - 1):
        out, into = chunks[(rank - s) % world], chunks[(rank - s - 1) % world]
        request = dist.isend(out, (rank + 1) % world)
        dist.recv(into, (rank - 1) % world)
        request.wait()
        sent += out.numel() * out.element_size()
    return sent


def ring_all_reduce(flat):
    """Sum a 1-D tensor over all ranks, in place: a reduce-scatter, then an all-gather. Returns bytes sent."""
    chunks = list(torch.tensor_split(flat, dist.get_world_size()))   # views into flat
    return ring_reduce_scatter(chunks) + ring_all_gather(chunks)


def collectives(rank, world):
    x = torch.tensor([1.0, 2.0, 3.0, 4.0]) * (rank + 1)
    summed = x.clone()
    dist.all_reduce(summed)                                  # in place: the sum, on every rank
    gathered = torch.empty(world * x.numel())
    dist.all_gather_into_tensor(gathered, x)                 # every rank's x, in rank order
    piece = torch.empty(x.numel() // world)
    dist.reduce_scatter_tensor(piece, x)                     # rank r keeps piece r of the sum
    copied = x.clone()
    dist.broadcast(copied, src=0)                            # rank 0's x, on every rank
    g = torch.randn(622_912, generator=torch.Generator().manual_seed(rank))   # the DDP model's size below
    chunks = list(torch.tensor_split(g.clone(), world))
    rs_bytes = ring_reduce_scatter(chunks)
    ag_bytes = ring_all_gather(chunks)
    reference = g.clone()
    dist.all_reduce(reference)
    return summed, gathered, piece, copied, rs_bytes, ag_bytes, float((torch.cat(chunks) - reference).abs().max())


if __name__ == "__main__":
    out = launch(collectives, 4)
    print("4 gloo ranks; rank r starts with x = (r + 1) * [1, 2, 3, 4]")
    print(f"  all_reduce       every rank: {out[0][0]}  (ranks agree: {all(np.array_equal(o[0], out[0][0]) for o in out)})")
    print(f"  all_gather       every rank: {out[0][1]}")
    print("  reduce_scatter   " + ", ".join(f"rank {r}: {out[r][2]}" for r in range(4)))
    print(f"  broadcast        every rank: {out[3][3]}, rank 0's x")
    n_bytes = 4 * 622_912
    print(f"ring of sends and receives on {n_bytes:,} bytes (622,912 float32 numbers):")
    print(f"  reduce-scatter   each rank sent {[o[4] for o in out]} bytes, {out[0][4] / n_bytes} of the buffer")
    print(f"  all-gather       each rank sent {[o[5] for o in out]} bytes, {out[0][5] / n_bytes} of the buffer")
    print(f"  all-reduce       {out[0][4] + out[0][5]:,} bytes per rank = 2(W-1)/W = {(out[0][4] + out[0][5]) / n_bytes} buffers; "
          f"equal to dist.all_reduce within 1e-5: {max(o[6] for o in out) < 1e-5}")
```
```output
4 gloo ranks; rank r starts with x = (r + 1) * [1, 2, 3, 4]
  all_reduce       every rank: [10. 20. 30. 40.]  (ranks agree: True)
  all_gather       every rank: [ 1.  2.  3.  4.  2.  4.  6.  8.  3.  6.  9. 12.  4.  8. 12. 16.]
  reduce_scatter   rank 0: [10.], rank 1: [20.], rank 2: [30.], rank 3: [40.]
  broadcast        every rank: [1. 2. 3. 4.], rank 0's x
ring of sends and receives on 2,491,648 bytes (622,912 float32 numbers):
  reduce-scatter   each rank sent [1868736, 1868736, 1868736, 1868736] bytes, 0.75 of the buffer
  all-gather       each rank sent [1868736, 1868736, 1868736, 1868736] bytes, 0.75 of the buffer
  all-reduce       3,737,472 bytes per rank = 2(W-1)/W = 1.5 buffers; equal to dist.all_reduce within 1e-5: True
```
```python
if __name__ == "__main__":
    data = prepare_data()  # each worker opens the same read-only training file
ddp_cfg = GPTConfig(context=64, width=64, layers=2, heads=4, kv_heads=2)
ddp_tc = TrainConfig(steps=20, batch_size=16, accum=2, warmup=5, lr=3e-3)   # B = 16 x 2 = 32 sequences


def single(tc, cfg=ddp_cfg):
    """The reference: one process, the whole global batch."""
    torch.manual_seed(0)
    model = GPT(cfg)
    history = train(model, make_optimizer(model, tc), Loader(data.train, tc.batch_size, cfg.context, seed=1), tc, log_every=10)
    return np.array([s["loss"] for s in history]), [p.detach().numpy().copy() for p in model.parameters()]


def count_broadcasts():
    """Count the bytes DDP broadcasts from rank 0, by wrapping the function it broadcasts with (private to
    PyTorch: patched here only to count, in a child process)."""
    sizes, real = [], dist._broadcast_coalesced

    def counting(group, tensors, bucket_bytes, src):
        sizes.append(sum(t.numel() * t.element_size() for t in tensors))
        return real(group, tensors, bucket_bytes, src)

    dist._broadcast_coalesced = counting
    return sizes


def ring_hook(state, bucket):
    """A DDP communication hook: average a bucket of gradients with the ring above, counting the bytes this
    rank sends. It blocks until the ring is done: simple, but nothing overlaps with it."""
    flat = bucket.buffer().div_(dist.get_world_size())
    state["sent"] += ring_all_reduce(flat)
    state["buckets"].append([state["names"][id(p)] for p in bucket.parameters()])
    done = torch.futures.Future()
    done.set_result(flat)
    return done


def ddp_worker(rank, world, train_file, tc):
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    broadcasts = count_broadcasts()
    torch.manual_seed(rank)                       # a different model on every rank, on purpose
    model = GPT(ddp_cfg)
    before = model.tok_emb.weight[0, :4].clone()
    names = {id(p): n for n, p in model.named_parameters()}
    model = DDP(model)                            # checks the shapes, broadcasts rank 0's parameters and buffers
    after = model.module.tok_emb.weight[0, :4].clone()
    at_construction = sum(broadcasts)
    state = {"sent": 0, "buckets": [], "names": names}
    model.register_comm_hook(state, ring_hook)
    opt = make_optimizer(model, tc)
    loader = Loader(tokens, tc.batch_size, ddp_cfg.context, seed=1, rank=rank, world_size=world)
    history, per_step = [], []
    for step in range(tc.steps):
        state.update(sent=0, buckets=[])
        seen = len(broadcasts)
        history.append(train_step(model, opt, loader, tc, step, measure=False))   # no_sync on micro-batch 1
        per_step.append((state["sent"], state["buckets"], sum(broadcasts[seen:])))
    traffic, grads = [], []                       # one more accumulation, with and without no_sync
    for use_no_sync in (True, False):
        probe = Loader(tokens, tc.batch_size, ddp_cfg.context, seed=2, rank=rank, world_size=world)
        state.update(sent=0, buckets=[])
        opt.zero_grad(set_to_none=True)
        for i in range(tc.accum):
            x, y = probe.next_batch()
            skip = use_no_sync and i < tc.accum - 1
            with model.no_sync() if skip else contextlib.nullcontext():   # the forward pass inside it too
                (lm_loss(model(x), y)[0] / tc.accum).backward()
        traffic.append((len(state["buckets"]), state["sent"]))
        grads.append(torch.cat([p.grad.flatten() for p in model.parameters()]))
    return (np.array([s["loss"] for s in history]), [p.detach() for p in model.module.parameters()], before, after,
            at_construction, per_step, traffic, float((grads[0] - grads[1]).abs().max()))


def plain_worker(rank, world, train_file, tc, naive=False):
    """DDP with its default all-reduce and no buffer broadcasts before forward. naive=True gives every rank
    a loader of its own b sequences, all from seed 1: the classic bug."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    broadcasts = count_broadcasts()
    torch.manual_seed(0)
    model = DDP(GPT(ddp_cfg), forward_sync_buffers=False)
    seen = len(broadcasts)
    if naive:
        loader = Loader(tokens, tc.batch_size // world, ddp_cfg.context, seed=1)
    else:
        loader = Loader(tokens, tc.batch_size, ddp_cfg.context, seed=1, rank=rank, world_size=world)
    history = train(model, make_optimizer(model, tc), loader, tc, log_every=10)
    return np.array([s["loss"] for s in history]), [p.detach() for p in model.module.parameters()], sum(broadcasts[seen:])


def gap(a, b):
    return max(float(np.abs(np.asarray(x) - np.asarray(y)).max()) for x, y in zip(a, b))


if __name__ == "__main__":
    ref_loss, ref_w = single(ddp_tc)
    out = launch(ddp_worker, 4, data.train.filename, ddp_tc)
    loss, w, _, after0, init_bytes, per_step, traffic, grad_gap = out[0]
    n_params = sum(p.size for p in ref_w)
    grad_bytes = 4 * n_params
    ring_bytes = 2 * (4 - 1) * grad_bytes // 4
    print(f"DDP on 4 ranks: B = b x m x W = 4 x 2 x 4 = {ddp_tc.batch_size * ddp_tc.accum} sequences of {ddp_cfg.context} tokens, "
          f"{ddp_tc.steps} steps; {n_params:,} parameters, {grad_bytes:,} bytes of float32 gradients")
    print(f"  construction   ranks seeded 0-3 built different weights: {len({o[2].tobytes() for o in out}) == 4}; "
          f"after DDP(), every rank holds rank 0's: {all(np.array_equal(o[3], out[0][2]) for o in out)}")
    print(f"                 rank 0 broadcast {init_bytes:,} bytes = 4 x ({n_params:,} parameters + {init_bytes // 4 - n_params:,} buffer values)")
    first, rebuilt = per_step[0][1], per_step[1][1]
    print(f"  buckets        step 1: {len(first)} bucket of {len(first[0])} tensors, {first[0][0]} first, {first[0][-1]} last; "
          f"from step 2: {len(rebuilt)} bucket, rebuilt in arrival order, {rebuilt[0][0]} first, {rebuilt[0][-1]} last")
    print(f"  each step      {len(per_step[-1][1])} all-reduce; bytes sent by ranks 0-3 in step 20: {[o[5][-1][0] for o in out]}; "
          f"2(W-1)/W x {grad_bytes:,} = {ring_bytes:,} in every step: {all(s == ring_bytes for o in out for s, _, _ in o[5])}")
    print(f"                 buffers broadcast before forward: {sorted({b for _, _, b in per_step})} bytes per step (the RoPE tables)")
    print(f"  no_sync        2 micro-batches with it: {traffic[0][0]} all-reduce, {traffic[0][1]:,} bytes; without it: "
          f"{traffic[1][0]}, {traffic[1][1]:,} bytes; the gradients agree within 1e-6: {grad_gap < 1e-6}")
    print("  one process    losses at steps 1, 5, 10, 15, 20: " + " ".join(f"{x:.2f}" for x in ref_loss[[0, 4, 9, 14, 19]]))
    print("  4 ranks        losses at steps 1, 5, 10, 15, 20: " + " ".join(f"{x:.2f}" for x in loss[[0, 4, 9, 14, 19]]) +
          f"; largest differences: losses {np.abs(loss - ref_loss).max():.0e}, weights {gap(w, ref_w):.0e}")
    print(f"                 the 4 ranks' weights identical: {all(gap(o[1], w) == 0 for o in out)}")
    two = launch(plain_worker, 2, data.train.filename, ddp_tc)[0]
    print(f"  2 ranks        B = 8 x 2 x 2: losses within 1e-5 of one process: {np.abs(two[0] - ref_loss).max() < 1e-5}, "
          f"weights within 1e-5: {gap(two[1], ref_w) < 1e-5}; with forward_sync_buffers=False, {two[2]} bytes broadcast in 20 steps")
    naive_tc = TrainConfig(steps=5, batch_size=16, accum=2, warmup=5, lr=3e-3)
    naive = launch(plain_worker, 4, data.train.filename, naive_tc, True)[0]
    small_loss, small_w = single(TrainConfig(steps=5, batch_size=4, accum=2, warmup=5, lr=3e-3))
    print("  naive loader   losses at steps 1-5: " + " ".join(f"{x:.2f}" for x in naive[0]) + "; B = 32 above: " +
          " ".join(f"{x:.2f}" for x in ref_loss[:5]) + "; one process at B = 4 x 2 = 8: " + " ".join(f"{x:.2f}" for x in small_loss))
    print(f"                 naive run and B = 8 within 1e-5, losses and weights: "
          f"{np.abs(naive[0] - small_loss).max() < 1e-5 and gap(naive[1], small_w) < 1e-5}")
```
```output
DDP on 4 ranks: B = b x m x W = 4 x 2 x 4 = 32 sequences of 64 tokens, 20 steps; 622,912 parameters, 2,491,648 bytes of float32 gradients
  construction   ranks seeded 0-3 built different weights: True; after DDP(), every rank holds rank 0's: True
                 rank 0 broadcast 2,495,744 bytes = 4 x (622,912 parameters + 1,024 buffer values)
  buckets        step 1: 1 bucket of 20 tensors, tok_emb.weight first, norm.weight last; from step 2: 1 bucket, rebuilt in arrival order, norm.weight first, tok_emb.weight last
  each step      1 all-reduce; bytes sent by ranks 0-3 in step 20: [3737472, 3737472, 3737472, 3737472]; 2(W-1)/W x 2,491,648 = 3,737,472 in every step: True
                 buffers broadcast before forward: [4096] bytes per step (the RoPE tables)
  no_sync        2 micro-batches with it: 1 all-reduce, 3,737,472 bytes; without it: 2, 7,474,944 bytes; the gradients agree within 1e-6: True
  one process    losses at steps 1, 5, 10, 15, 20: 9.02 8.79 8.25 7.86 7.63
  4 ranks        losses at steps 1, 5, 10, 15, 20: 9.02 8.79 8.25 7.86 7.63; largest differences: losses 6e-07, weights 2e-06
                 the 4 ranks' weights identical: True
  2 ranks        B = 8 x 2 x 2: losses within 1e-5 of one process: True, weights within 1e-5: True; with forward_sync_buffers=False, 0 bytes broadcast in 20 steps
  naive loader   losses at steps 1-5: 9.02 9.03 9.01 8.96 8.92; B = 32 above: 9.02 9.01 8.99 8.94 8.79; one process at B = 4 x 2 = 8: 9.02 9.03 9.01 8.96 8.92
                 naive run and B = 8 within 1e-5, losses and weights: True
```
```python
big = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)   # the series' 124M model


def bucket_worker(rank, world, train_file):
    """The 124M model under DDP with its default buckets: what is broadcast, and which gradients each bucket
    holds and how many of them were complete when it was all-reduced. One sequence of 16 tokens per rank."""
    tokens = np.memmap(train_file, dtype=np.uint16, mode="r")
    broadcasts = count_broadcasts()
    torch.manual_seed(0)
    model = GPT(big)
    names = {id(p): n for n, p in model.named_parameters()}
    ready = []                                    # names of the parameters whose gradient is complete
    for name, p in model.named_parameters():
        p.register_post_accumulate_grad_hook(lambda p, name=name: ready.append(name))
    model = DDP(model, gradient_as_bucket_view=True)   # gradients kept in the buckets: one copy fewer
    at_construction = sum(broadcasts)
    state = {"log": []}

    def logging_hook(state, bucket):              # note the bucket, then DDP's default all-reduce
        tensors = [names[id(p)] for p in bucket.parameters()]
        state["log"].append((bucket.buffer().numel(), len(ready), tensors[0], tensors[-1]))
        return allreduce_hook(None, bucket)

    model.register_comm_hook(state, logging_hook)
    x, y = Loader(tokens, 2, 16, seed=1, rank=rank, world_size=world).next_batch()
    steps = []
    for step in range(2):
        state["log"], ready[:] = [], []
        seen = len(broadcasts)
        model.zero_grad(set_to_none=True)
        lm_loss(model(x), y)[0].backward()
        steps.append((list(state["log"]), sum(broadcasts[seen:])))
    return at_construction, steps, len(ready)


if __name__ == "__main__":
    at_construction, steps, n_tensors = launch(bucket_worker, 2, data.train.filename)[0]
    N = sum(n for n, *_ in steps[1][0])
    print(f"the 124M model under DDP on 2 ranks: {N:,} parameters in {n_tensors} tensors, {4 * N:,} bytes of float32 gradients")
    print(f"  construction   rank 0 broadcast {at_construction:,} bytes = 4 x ({N:,} parameters + {at_construction // 4 - N:,} buffer values)")
    print(f"  each forward   {steps[0][1]:,} and {steps[1][1]:,} bytes of buffers broadcast in steps 1 and 2")
    log1 = steps[0][0]
    print(f"  step 1         {len(log1)} bucket of {log1[0][0]:,} gradients, all-reduced when {log1[0][1]} of {n_tensors} were complete")
    print(f"  step 2         {len(steps[1][0])} buckets, rebuilt with a 25 MiB cap (1 MiB for the first), in the order they were all-reduced:")
    print("    bucket   gradients     MiB  complete  first tensor ... last tensor")
    for i, (n, done, first, last) in enumerate(steps[1][0]):
        print(f"    {i:4d} {n:12,d} {4 * n / 2**20:8.2f} {done:5d}     {first} ... {last}")
```
```output
the 124M model under DDP on 2 ranks: 123,587,328 parameters in 110 tensors, 494,349,312 bytes of float32 gradients
  construction   rank 0 broadcast 494,611,456 bytes = 4 x (123,587,328 parameters + 65,536 buffer values)
  each forward   262,144 and 262,144 bytes of buffers broadcast in steps 1 and 2
  step 1         1 bucket of 123,587,328 gradients, all-reduced when 110 of 110 were complete
  step 2         13 buckets, rebuilt with a 25 MiB cap (1 MiB for the first), in the order they were all-reduced:
    bucket   gradients     MiB  complete  first tensor ... last tensor
       0    1,573,632     6.00     2     norm.weight ... blocks.11.mlp.w2.weight
       1    7,079,424    27.01    11     blocks.11.mlp.w3.weight ... blocks.10.mlp.w2.weight
       2    7,079,424    27.01    20     blocks.10.mlp.w3.weight ... blocks.9.mlp.w2.weight
       3    7,079,424    27.01    29     blocks.9.mlp.w3.weight ... blocks.8.mlp.w2.weight
       4    7,079,424    27.01    38     blocks.8.mlp.w3.weight ... blocks.7.mlp.w2.weight
       5    7,079,424    27.01    47     blocks.7.mlp.w3.weight ... blocks.6.mlp.w2.weight
       6    7,079,424    27.01    56     blocks.6.mlp.w3.weight ... blocks.5.mlp.w2.weight
       7    7,079,424    27.01    65     blocks.5.mlp.w3.weight ... blocks.4.mlp.w2.weight
       8    7,079,424    27.01    74     blocks.4.mlp.w3.weight ... blocks.3.mlp.w2.weight
       9    7,079,424    27.01    83     blocks.3.mlp.w3.weight ... blocks.2.mlp.w2.weight
      10    7,079,424    27.01    92     blocks.2.mlp.w3.weight ... blocks.1.mlp.w2.weight
      11    7,079,424    27.01   101     blocks.1.mlp.w3.weight ... blocks.0.mlp.w2.weight
      12   44,140,032   168.38   110     blocks.0.mlp.w3.weight ... tok_emb.weight
```
:::

The four collectives do what their names say. The all-reduce leaves $[10,20,30,40]$ on every rank, the reduce-scatter leaves rank $r$ the $r$-th number of that sum, and the all-gather and the broadcast copy. The ring built from sends and receives agrees with `dist.all_reduce` within $10^{-5}$, and its byte counts are the table's: each rank sent 0.75 of the 2,491,648-byte buffer in the reduce-scatter and 0.75 in the all-gather, 1.5 buffers in all, $2(W-1)/W$ for $W=4$.

DDP's constructor broadcast rank 0's 622,912 parameters and the 1,024 numbers of the RoPE tables, 2,495,744 bytes, and the four different models became rank 0's. Every step then all-reduced the gradients once, and each rank sent a gradient payload of 3,737,472 bytes, $1.5\times2{,}491{,}648$, as the ring's formula says. The tiny model's gradients make a single bucket even after the rebuild: the first bucket closes only once it passes 1 MiB, which happens when the embedding arrives, last, holding 84% of the model's parameters. With `forward_sync_buffers` left on, each step also broadcast the RoPE tables' 4,096 bytes once, before its first micro-batch: DDP skips the broadcast before a forward pass that follows one under `no_sync`. Without `no_sync`, the extra accumulation step all-reduced twice, 7,474,944 bytes, for the same gradients to within $10^{-6}$.

The single-process and four-rank losses agree to two decimals at each displayed step. The largest loss difference over 20 steps and the largest final weight difference round to $6\times10^{-7}$ and $2\times10^{-6}$. The four ranks' weights compare equal to one another. Two ranks with DDP's own all-reduce agree with the reference within $10^{-5}$. Differences of this size are consistent with floating-point reduction order. On a run restricted to AVX2 (`ATEN_CPU_CAPABILITY=avx2 MKL_ENABLE_INSTRUCTIONS=AVX2`) the corresponding four-rank gaps were $8\times10^{-7}$ and $10^{-6}$. With the naive loader, losses and final weights instead match a single process at $B=8$ within the test tolerance. The fifth loss is 8.92, against 8.79 at the intended $B=32$.

The 124M model shows the same mechanisms at full size. Its construction broadcast 494,611,456 bytes, four for each of its 123,587,328 parameters and 65,536 numbers of RoPE tables, and each forward pass another 262,144 bytes of tables. In the first step its one bucket was all-reduced only when all 110 gradient tensors were complete, so nothing overlapped. In the second, the reducer launched 12 of the 13 rebuilt buckets before all gradients were ready: the first after 2 of the 110 tensors were complete, the second after 11, with nearly eleven blocks of the backward pass still to run, and each next one 9 tensors, one block, later. Only the last, with the embedding, waited for the end.

```check
same(4*(622912 + 1024), 2495744)
same(2*64*(64 // 4 // 2), 1024)
same(Rational(3737472, 2491648), Rational(3, 2))
same(Rational(1868736, 2491648), Rational(3, 4))
rounds(Rational(8192*64, 622912)*100, "84")
same(4*(123587328 + 65536), 494611456)
same(2*1024*(768 // 12 // 2), 65536)
same(4*65536, 262144)
same([2 + 9*k_ for k_ in range(1, 12)], [11, 20, 29, 38, 47, 56, 65, 74, 83, 92, 101])
holds(Float("8.92") > Float("8.79"))
```

The same code path on GPUs is a short script. It needs the compute block's first two blocks. Three things change: each process takes its GPU from `LOCAL_RANK`, the backend is NCCL, and the step moves its micro-batches to the GPU, runs autocast there and keeps the loss there, as on one GPU in Module 3. It clips with PyTorch's `clip_grad_norm_`, whose norm stays on the GPU, instead of the core's `clip_gradients`, which reads every gradient's norm back to the host. Prepare a headerless uint16 file of GPT-2 token IDs for FineWeb-Edu in advance and make it accessible to all workers. The example uses the loader format from Module 2, and the peak learning rate is llm.c's for GPT-2 small until Module 4's sweep gives another. It was not run for this page.

```python norun
# train_ddp.py: Module 9's 124M plan on one server of 8 GPUs, started with
#   torchrun --standalone --nproc-per-node=8 train_ddp.py
# It needs the compute block's first two blocks: the project's data, model and training code.
import contextlib
import os

import numpy as np
import torch
import torch.distributed as dist
from torch.nn.parallel import DistributedDataParallel as DDP

rank, world, local_rank = (int(os.environ[k]) for k in ("RANK", "WORLD_SIZE", "LOCAL_RANK"))
device = torch.device("cuda", local_rank)
torch.cuda.set_device(device)
dist.init_process_group("nccl", device_id=device)    # env://: MASTER_ADDR, MASTER_PORT, RANK, WORLD_SIZE

cfg = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)
tc = TrainConfig(steps=19_073, batch_size=512, accum=1,     # B = 64 x 1 x 8 = 32 x 1 x 16 = 512
                 lr=6e-4, warmup=715, schedule="wsd", bf16=True)
tokens = np.memmap("fineweb_edu_gpt2_train.bin", dtype=np.uint16, mode="r")   # written once (Module 2)
loader = Loader(tokens, tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
torch.manual_seed(0)                                  # the same model on every rank, as FSDP2 will need
model = DDP(GPT(cfg).to(device), device_ids=[local_rank],
            forward_sync_buffers=False)               # the RoPE tables are constants
opt = make_optimizer(model, tc)


def ddp_step(model, opt, loader, tc, step):
    """Module 3's fast_step with no_sync on all but the last micro-batch and the loss averaged over the ranks."""
    for group in opt.param_groups:
        group["lr"] = learning_rate(step, tc)
    loss = torch.zeros((), device=device)
    for i in range(tc.accum):
        x, y = (t.to(device, non_blocking=True) for t in loader.next_batch())
        with model.no_sync() if i < tc.accum - 1 else contextlib.nullcontext():
            with torch.autocast(device.type, dtype=torch.bfloat16, enabled=tc.bf16):
                logits = model(x)
            total, ce = lm_loss(logits, y, tc.z_loss)
            (total / tc.accum).backward()
        loss += ce.detach() / tc.accum
    dist.all_reduce(loss, op=dist.ReduceOp.AVG)       # the loss over all ranks' sequences
    grad_norm = torch.nn.utils.clip_grad_norm_(model.parameters(), tc.clip or float("inf"))   # clip 0: none
    opt.step()
    opt.zero_grad(set_to_none=True)
    return loss, grad_norm


for step in range(tc.steps):
    loss, grad_norm = ddp_step(model, opt, loader, tc, step)
    if rank == 0 and (step + 1) % 100 == 0:          # .item() waits for the GPU: only when logging
        print(f"step {step + 1}  loss {loss.item():.3f}  grad norm {grad_norm.item():.3f}")
    if (step + 1) % 1000 == 0:
        if rank == 0:                                # identical on every rank: one copy is enough
            torch.save({"model": model.module.state_dict(), "optimizer": opt.state_dict(),
                        "loader": loader.state_dict(), "step": step + 1}, "checkpoint.pt")
        dist.barrier()                               # nobody reads the file before it is written
dist.destroy_process_group()
```

Published runs say what to expect. [llm.c's script for GPT-2 small](https://github.com/karpathy/llm.c/blob/master/scripts/run_gpt2_124M.sh) expects about 300 ms per step of 524,288 tokens on eight A100 80GB GPUs: 18,865 steps in 94.3 minutes, USD 22.01 at the historical USD 14 per node-hour (roughly USD 20 in the script), which Module 9 works out to be about 60% MFU. That script runs llm.c's own CUDA code, started with `mpirun -np 8`. Its PyTorch twin, started with `torchrun --standalone --nproc_per_node=8`, takes micro-batches of 32 sequences with $m=2$ and shards the optimiser's state with ZeRO stage 1 (Module 6), and llm.c's README puts its own code about 7% ahead of PyTorch's. nanoGPT, plain DDP under `torchrun` on eight A100 40GB GPUs, trains GPT-2 small on OpenWebText for 600,000 steps of 491,520 tokens, about 295 billion tokens; [its README](https://github.com/karpathy/nanoGPT) reports about four days to a loss of about 2.85, and its configuration file says about five. On the H100s of Module 9's plan at 40% MFU the 124M run's 19,073 steps take 45 minutes, excluding overheads outside the measured steps. Time complete steps after warmup to test the assumption.

```check
rounds(Rational(300, 1000)*18865/60, "94.3")
same(600000*491520, 294912000000)
rounds(Float(294912000000)/10**9, "295")
rounds(19073*step5_/60, "45")
```

## Elsewhere on this site {#elsewhere}

[Systems for AI, Module 7](../ai-systems/module_07_EN.html#collectives) defines the collectives, costs them with [latency and bandwidth](../ai-systems/module_07_EN.html#alpha-beta), compares rings and trees, and gives [the links](../ai-systems/module_07_EN.html#links) inside and between servers, with the hierarchical all-reduce that spares the slow ones; [its Module 8](../ai-systems/module_08_EN.html#communication) models how much communication overlap hides. [AI Module 8](../ai/module_08_EN.html#s9) derives the ring all-reduce's traffic for data parallelism, ZeRO and FSDP, and [its next section](../ai/module_08_EN.html#s10) treats the other parallelisms. [Foundation Models, Module 11](../llm/module_11_EN.html#batch) explains the critical batch size behind the choice of $B$, and [Module 12](../llm/module_12_EN.html#memory) counts the 16 bytes per parameter that every DDP rank holds. In this series, Module 2 builds the loader whose slices the ranks keep, Module 3 accumulates gradients to reach $B$, Module 6 shards the state that DDP replicates, Module 8 runs `torchrun` on a cluster and restarts it, and Module 9 plans the run that this lesson's script starts.

## Exercises {#exercises}

:::: exercise One batch, four layouts {#ex-5-1} ★
Module 9's 124M plan takes $B=512$ sequences as $b=64$, $m=1$ on $W=8$. Keeping $B$ and $b\le64$, give $b$ and $m$ on 16, 4 and 1 GPUs. For each, and for 8, how many bytes does each GPU send per step in DDP's ring all-reduce of the float32 gradients, with `no_sync` and without?
::: solution
On 16 GPUs $b=32$ and $m=1$; on 4, $b=64$ and $m=2$; on one, $b=64$ and $m=8$. The gradients are $4\times123{,}587{,}328=494{,}349{,}312$ bytes, and a ring sends $2(W-1)/W$ of them from each GPU per step: 926,904,960 bytes on 16 GPUs, 865,111,296 on 8 and 741,523,968 on 4. With $m=1$, `no_sync` has nothing to skip. On 4 GPUs without it each GPU would send twice as much, 1,483,047,936 bytes. On one GPU nothing is all-reduced, and `no_sync` is moot. The traffic per GPU grows only from 742 MB to 927 MB between 4 and 16 GPUs, while each GPU's share of the arithmetic falls fourfold, so communication takes a growing share of the step as $W$ grows: the share that overlap must hide.
```check
same(32*1*16, 512)
same(64*2*4, 512)
same(64*8*1, 512)
g1_ = 4*123587328
same(g1_, 494349312)
same(2*Rational(15, 16)*g1_, 926904960)
same(2*Rational(7, 8)*g1_, 865111296)
same(2*Rational(3, 4)*g1_, 741523968)
same(2*741523968, 1483047936)
rounds(Float(741523968)/10**6, "742")
rounds(Float(926904960)/10**6, "927")
```
:::
::::

:::: exercise The learning rate when W changes {#ex-5-2} ★★
A run is tuned on 8 GPUs at $B=512$ sequences ($b=64$, $m=1$), with a peak learning rate of $6\times10^{-4}$, $\beta_1=0.9$ and $\beta_2=0.95$. It moves to 32 GPUs. (a) What $b$ and $m$ keep $B$, and what changes in the run? (b) If each GPU keeps $b=64$ and $m=1$ instead, what are $B$, the tokens per step and the steps for Module 9's 9,999,745,024 tokens? What peak learning rate does the linear scaling rule give, and what do Malladi and others' rule for Adam give for the learning rate and the betas? (c) What would you do?
::: solution
(a) $b=16$ and $m=1$. With the project's loader the batches are the same, so the run is the same to within rounding. Each GPU computes a quarter as much per step but still sends $2\times\tfrac{31}{32}$ of the gradients, 957,801,792 bytes, so communication takes a larger share of a shorter step, and a micro-batch of 16 sequences may use a GPU less well than one of 64. (b) $B=64\times1\times32=2{,}048$ sequences, 2,097,152 tokens a step. The same tokens take 4,768.25 steps, so 4,768 steps stay within them. The batch grows $\kappa=4$ times. The linear rule gives $2.4\times10^{-3}$. Malladi and others' rule gives $\sqrt4\times6\times10^{-4}=1.2\times10^{-3}$, $\beta_1=1-4\times0.1=0.6$ and $\beta_2=1-4\times0.05=0.8$, and halves $\epsilon$. (c) Keep $B=512$ unless micro-batches of 16 leave the GPUs underused; the learning rate, the warmup and the schedule then stand. If $B$ must grow, take the square-root rule's $1.2\times10^{-3}$ as the centre of a short sweep at the new batch (Module 4), and check that 2 million tokens a step is not far beyond the critical batch size ([Foundation Models, Module 11](../llm/module_11_EN.html#batch)), where the extra tokens save few steps. GPT-3 trained its 125-million-parameter model with 0.5 million tokens per batch.
```check
same(Rational(512, 32), 16)
same(2*Rational(31, 32)*4*123587328, 957801792)
same(64*1*32, 2048)
same(2048*1024, 2097152)
same(Rational(9999745024, 2097152), Rational(476825, 100))
holds(4768*2097152 <= 9999745024)
holds(4769*2097152 > 9999745024)
kappa_ = Rational(2048, 512)
same(kappa_, 4)
same(kappa_*Rational(6, 10**4), Rational(24, 10**4))
same(sqrt(kappa_)*Rational(6, 10**4), Rational(12, 10**4))
same(1 - kappa_*(1 - Rational(9, 10)), Rational(6, 10))
same(1 - kappa_*(1 - Rational(95, 100)), Rational(8, 10))
same(1/sqrt(kappa_), Rational(1, 2))
```
:::
::::

:::: exercise What overlap hides {#ex-5-3} ★★★
On 8 H100s, assuming 40% of dense peak before communication, the 124M plan's step takes 141.6 ms of arithmetic. Take two thirds of it as the backward pass, spent in proportion to the FLOPs of each part: the output layer first, then the 12 blocks from the last to the first. A token costs 854,654,976 FLOPs: 6 for each multiplying weight, of which the output layer has 38,633,472 and each block 7,077,888, plus $12\times768\times1{,}024$ per block for attention. Take the compute block's 13 buckets, and assume bucket 0 is ready when the output layer finishes. For $k$ from 1 to 11, assume bucket $k$ is ready when block $12-k$'s backward pass ends. The last bucket is ready when the whole backward pass ends. Suppose the ring's traffic crosses links of 50 GB/s. How long does each bucket's all-reduce take, which does the backward pass hide, and what is left exposed? Compare with no overlap and with `bf16_compress_hook`.
::: solution
A block's backward pass takes $\tfrac23\times(6\times7{,}077{,}888+12\times768\times1{,}024)/854{,}654{,}976\times141.6$ ms, 5.73 ms, and the output layer's 25.6 ms. A ring all-reduce sends 1.75 times a bucket's bytes from each GPU. Bucket 0's 6,294,528 bytes take 0.220 ms, each middle bucket's 28,317,696 bytes 0.991 ms, and the last bucket's 176,560,128 bytes 6.18 ms. Each middle bucket finishes within the 5.73 ms of the next block's backward pass, before the next bucket is ready, so the 11.1 ms of buckets 0 to 11 are hidden. The last bucket starts when the backward pass ends and adds 6.18 ms, 4.4% of compute time. Without overlap the whole 17.3 ms, 12.2% of compute time, would be added. With the gradients all-reduced in bf16 every transfer halves, and 3.09 ms, 2.2%, is left exposed. The embedding sets this floor: as the first layer it receives its gradient last, and DDP puts a parameter's whole gradient in one bucket. Sharding (Module 6) and, between servers, a hierarchical all-reduce (Systems for AI, Module 7) lower it further.
```check
same(6*(12*7077888 + 38633472) + 12*12*768*1024, 854654976)
stepx_ = 524288*854654976/(8*Rational(4, 10)*989*10**12)
blockx_ = Rational(2, 3)*(6*7077888 + 12*768*1024)/854654976*stepx_
rounds(blockx_*1000, "5.73")
headx_ = Rational(2, 3)*6*38633472/854654976*stepx_
rounds(headx_*1000, "25.6")
same(1573632*4, 6294528)
same(7079424*4, 28317696)
t0x_ = Rational(7, 4)*6294528/Float(50e9)
tkx_ = Rational(7, 4)*28317696/Float(50e9)
tlx_ = Rational(7, 4)*176560128/Float(50e9)
rounds(t0x_*1000, "0.220")
rounds(tkx_*1000, "0.991")
rounds(tlx_*1000, "6.18")
holds(tkx_ < blockx_)
holds(t0x_ < blockx_)
rounds((t0x_ + 11*tkx_)*1000, "11.1")
rounds(tlx_/stepx_*100, "4.4")
rounds(Rational(7, 4)*494349312/Float(50e9)*1000, "17.3")
rounds(Rational(7, 4)*494349312/Float(50e9)/stepx_*100, "12.2")
rounds(tlx_/2*1000, "3.09")
rounds(tlx_/2/stepx_*100, "2.2")
```
:::
::::

## Check yourself {#quiz}

```quiz
? Each of 8 GPUs holds 494 MB of float32 gradients, all-reduced with a ring. About how much does each GPU send per step?
- [ ] 494 MB
- [x] 865 MB
- [ ] 3.95 GB
> A ring all-reduce sends $2(W-1)/W$ of the buffer from each rank, 1.75 times here: half in the reduce-scatter, half in the all-gather.

? Why does the project's loader draw the whole global batch on every rank and keep its own slice?
- [ ] DDP needs the same inputs on every rank
- [x] The ranks need no coordination, and together they train on exactly the batch one process would, when $B$ and the global micro-batch split evenly across $W$ ranks
- [ ] Each rank needs the other ranks' sequences for its backward pass
> A run on $W$ processes is then one process's run up to rounding, testable against it and resumable on another $W$. Drawing $b\,W$ random starts instead of $b$ costs next to nothing.

? A step accumulates gradients over 2 micro-batches. What does wrapping the first one, forward and backward, in `no_sync` change?
- [x] Each gradient bucket is all-reduced once per step instead of twice, with equivalent gradients up to rounding
- [ ] The gradients: only the second micro-batch's are averaged across ranks
- [ ] The learning rate, which must be halved
> The all-reduce is linear, so averaging each micro-batch's gradients and adding them equals adding them and averaging once; the compute block measured 3,737,472 bytes per rank with `no_sync` and 7,474,944 without.
```
