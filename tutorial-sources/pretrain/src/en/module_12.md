---
title: "Capstone: a 124M model from budget to model card"
part: 3
minutes: 95
needs: This series' Modules 1–11; [Foundation Models Modules 13](../llm/module_13_EN.html) and [20](../llm/module_20_EN.html)
lead: Turn the 124M plan into scripts for an eight-GPU node. Rehearse the shared training and recovery logic on a CPU, check the first hundred steps against the budget and trace each model-card metric back to the run.
goals:
  - Turn Module 9's plan into a data step, a job script and a training script for one node of eight H100s, and estimate its cost under Module 9's assumptions: 19,073 steps of 524,288 tokens, about 46 minutes and USD 15 at USD 2.50 per GPU-hour
  - Check a launch in its first hundred steps against the plan, from a loss of about 10.98 at step 1, ln V plus half the logits' variance, to throughput, memory, the first checkpoint and a test resume, and know which module covers each failure
  - Set the run beside published reproductions of GPT-2 small, evaluate it with intervals and a contamination check, and release it with a model card whose numbers come from the run
---

Eleven modules built the pieces: the data files and an exact resume (Module 2), a fast step (Module 3), the modern decoder and its recipe (Module 4), data parallelism (Module 5), distributed checkpoints (Module 6), a launch that survives failures (Module 8), a plan (Module 9), a watch on the run (Module 10), and an evaluation and a release (Module 11). This lesson puts them together as one recipe that a reader can run on a rented node of eight H100s: Module 9's 124M plan, trained on FineWeb-Edu in GPT-2's tokenizer, so that its curves and scores can be set beside published reproductions of GPT-2 small. The recipe is three files and a module. A data step runs on any machine with CPUs before the GPUs are rented; a job script checks the software and the data and starts `torchrun`; a training script trains, watches, checkpoints, evaluates and releases; and the compute block at the end of the lesson, saved as `capstone.py`, holds every function the two scripts import. The H100 timing is a projection. The rehearsal tested the shared functions on two CPU processes in under a minute on the reference machine: data, a short run that crashes and then trips its spike rule, both recovered, an evaluation with intervals, a contamination check, an export that reloads with identical logits, and a model card. [Foundation Models, Module 20](../llm/module_20_EN.html#stages) follows a large run from warmup to its released weights; this is a small one, done.

## The recipe {#recipe}

The recipe takes one piece from each module and changes as little as it can.

| Piece | In the recipe | Module |
|---|---|---|
| Data | FineWeb-Edu, GPT-2's tokenizer, `uint16` files, split by document, `EpochLoader` | 2 |
| Step | bf16 autocast, model and loss compiled, fused AdamW, delayed metric reads | 3 |
| Model and recipe | the modern decoder; WSD, clipping, z-loss | 4 |
| Layout | DDP on 8 GPUs, $B=b\,m\,W=64\times1\times8$ | 5, 9 |
| Checkpoints | DCP, asynchronous, every 1,000 steps, newest 3 kept | 6, 9 |
| Launch | Slurm or a bare node, `torchrun --max-restarts`, flight recorder | 8 |
| Watch | a log line per step, the spike rule, a rollback | 10 |
| Release | bits per byte, HellaSwag with intervals, 13-grams, safetensors, a card | 11 |

Module 9 chose the layout: the whole training state fits each GPU, so data parallelism with $b=64$ sequences per GPU, $m=1$ and $W=8$, and no sharding. Its activation estimate, $12d+4d_{kv}+6d_{\rm ff}$ bytes per token per layer, describes compiled code; for the code this recipe runs, compiled under autocast with fp32 weights, Module 9 counted $16d+4d_{kv}+6d_{\rm ff}+4h+8$, and for eager code Module 3 counted $32d+4d_{kv}+8d_{\rm ff}+4h+8$. With the z-loss the loss also keeps the fp32 logits, $8V$ bytes per token in all, and its backward pass needs more as it starts. The first example projects that $b=64$ fits if the compiled loss behaves as in the CPU probe. The model and loss are compiled separately. Measure the actual peak in the first GPU steps.

Module 4 left the peak learning rate open for a μP sweep. The recipe runs in standard parametrisation at $6\times10^{-4}$, GPT-3 Small's rate (Brown and others, 2020), which llm.c and Karpathy's build-nanogpt also use for GPT-2 small and Module 5's script took; a reader with Module 4's sweep sets `mup_base_width` and its rate instead, with Module 4's code, and multiplies each parameter group's rate by its `lr_mult` in `fast_step`, as Module 4 does, or μP is undone. The warmup is Module 4's, 715 steps, about 375 million tokens as in GPT-3. [build-nanogpt](https://github.com/karpathy/build-nanogpt/blob/master/train_gpt2.py), the code of Karpathy's lecture on reproducing GPT-2 small, trains the same 19,073 steps of 524,288 tokens on the same `sample-10BT`, "~1 epoch, if data is 10B tokens", as its comment says, with the same warmup, but decays along a cosine to a tenth of its peak where the recipe takes WSD's linear decay over the last 20% of the steps. The parameters stay fp32 and autocast computes in bf16, so Module 6's fix for RoPE, needed when FSDP2 casts the parameters and the tables to bf16, has nothing to fix here: autocast leaves the tables in fp32 (Module 3).

::: example The recipe in numbers
The plan is 19,073 steps of $512\times1{,}024=524{,}288$ tokens, 9,999,745,024 tokens. The warmup is $375{,}000{,}000/524{,}288\approx715$ steps, and the zero-based decay start is $19{,}073-3{,}815=15{,}258$. At the assumed 40% MFU a GPU trains $0.4\times989\times10^{12}/854{,}654{,}976\approx462{,}877$ tokens a second, the node 3.70 million, so a step takes 0.142 s and the training 45 minutes; Module 9 adds evaluations and pauses for 46 minutes, 6.1 GPU-hours, USD 15 at USD 2.50 per GPU-hour, USD 19 with its reserve. Module 9's $b=64$ estimate of 34.5 GB includes $16N=1.98$ GB of training state. The more detailed counts below add $2N$ bytes for autocast's bf16 weight copies. The peak comes as the backward pass starts, while everything it keeps is still held and the loss makes the logits' gradient. Computed eagerly, the loss then holds $22V$ bytes per token: the bf16 logits, their fp32 copy and the log-probabilities, $10V$, and three fp32 temporaries of the log-sum-exp's gradient, $12V$. At $b=64$ that is 72.5 GB, and with the compiled count of $16d+4d_{kv}+6d_{\rm ff}+4h+8=27{,}704$ bytes per layer the step asks for 96.5 GB, more than the GPU has. Extrapolating the CPU observation of about $4.5V$ bytes per token for a compiled loss gives 14.8 GB. This brings the compiled count to 38.8 GB and the eager count, 44,088 bytes per layer, to 51.7 GB. Both are under the 72 GB limit, and DDP's buckets add a copy of the gradients, 0.49 GB, unless `gradient_as_bucket_view=True`. A DCP checkpoint writes the 12 bytes per parameter of the weights and Adam's moments, 1.48 GB, and the tied matrix a second time (Module 6), 0.155 GB more: 1.64 GB, and 4.91 GB for the three kept. Budget space for a fourth during the next asynchronous save and for metadata. The data's 10 billion tokens take 20 GB as `uint16`, and a held-out share of 0.5% sets aside about 50 million tokens, of which each evaluation of 1,024 windows reads 1,048,576. By its `token_count` field the sample holds 9,972,918,177 GPT-2 tokens in 9,672,101 documents; with an end-of-text after each and 0.5% held out, the training split has about 9.93 billion tokens, 18,945 batches of 512 windows, so roughly the last 128 steps fall in a reshuffled second epoch (Module 2). Actual counts depend on document lengths, the starting offset and dropped partial batches.
```check
N12_, f12_, V12_ = 123587328, 854654976, 50304
same(512*1024, 524288)
same(19073*524288, 9999745024)
rounds(Rational(375*10**6, 524288), "715")
same(round(Rational(2, 10)*19073), 3815)
same(19073 - 3815, 15258)
r12_ = Rational(4, 10)*989*10**12/f12_
rounds(r12_, "462877")
rounds(8*r12_/10**6, "3.70")
rounds(524288/(8*r12_), "0.142")
rounds(19073*524288/(8*r12_)/60, "45")
rounds(Rational(16*N12_, 10**9), "1.98")
rounds((16*N12_ + 64*1024*(12*24576 + 4*V12_))/Float(10**9), "34.5")
same(2 + 4 + 4, 10)
same(3*4, 12)
same(10 + 12, 22)
rounds(Rational(22*V12_*64*1024, 10**9), "72.5")
same(16*768 + 4*768 + 6*2048 + 4*12 + 8, 27704)
rounds((18*N12_ + 64*1024*(12*27704 + 22*V12_))/Float(10**9), "96.5")
holds((18*N12_ + 64*1024*(12*27704 + 22*V12_)) > 80*10**9)
rounds(Rational(9, 2)*V12_*64*1024/10**9, "14.8")
rounds((18*N12_ + 64*1024*(12*27704 + Rational(9, 2)*V12_))/Float(10**9), "38.8")
same(32*768 + 4*768 + 8*2048 + 4*12 + 8, 44088)
rounds((18*N12_ + 64*1024*(12*44088 + Rational(9, 2)*V12_))/Float(10**9), "51.7")
rounds(Rational(4*N12_, 10**9), "0.49")
rounds(Rational(12*N12_, 10**9), "1.48")
rounds(Rational(4*V12_*768, 10**9), "0.155")
ck12_ = 12*N12_ + 4*V12_*768
rounds(Rational(ck12_, 10**9), "1.64")
rounds(Rational(3*ck12_, 10**9), "4.91")
same(2*10**10/10**9, 20)
same(Rational(5, 1000)*10**10, 5*10**7)
same(1024*1024, 1048576)
tot12_ = 9972918177 + 9672101
rounds(Rational(5, 1000)*tot12_/10**6, "50")
rounds(Rational(995, 1000)*tot12_/10**9, "9.93")
same(floor(floor(Rational(995, 1000)*tot12_/1024)/512), 18945)
same(19073 - 18945, 128)
```
:::

The data step makes everything the GPUs will read. [FineWeb-Edu's `sample-10BT`](https://huggingface.co/datasets/HuggingFaceFW/fineweb-edu/tree/main/sample/10BT), a random sample of about 10 billion GPT-2 tokens according to its dataset card, is 14 Parquet files, 28.5 GB in the Hub's listing. [llm.c's `dev/data/fineweb.py`](https://github.com/karpathy/llm.c/blob/master/dev/data/fineweb.py) in education mode and [build-nanogpt's `fineweb.py`](https://github.com/karpathy/build-nanogpt/blob/master/fineweb.py) tokenize it with GPT-2's tokenizer through tiktoken's `encode_ordinary`, put end-of-text before each document, and write shards of 100 million `uint16` tokens, the first of which is the validation set, a split by position. The recipe keeps Module 2's choices: each document followed by end-of-text, a split by a hash of each document's id, here with 0.5% held out, and one file per split. It loads GPT-2's own `tokenizer.json` with `tokenizers` 0.23.3 and encodes with `encode_special_tokens` set, as `encode_to_file` does. The two agree: the Hugging Face files `vocab.json` and `merges.txt` of `openai-community/gpt2` have exactly the SHA-256 hashes that tiktoken pins for OpenAI's `encoder.json` and `vocab.bpe`, and on the 2,000 documents of the series' sample `tokenizers` and tiktoken gave identical ids, 2,158,735 tokens, 4.626 bytes of text per token. GPT-2's 50,257 ids fit `uint16`, end-of-text is id 50,256, and the 47 extra vocabulary rows never occur as inputs or targets. They do participate in the output softmax, so mask their logits when generating text. The CPU rehearsal trains its own byte-level tokenizer with Module 2's `train_tokenizer`, with GPT-2's pre-tokenizer and byte alphabet, so every function after it, `encode_to_file`, `token_bytes`, bits per byte, the scorer and the export, runs unchanged on either tokenizer; only the vocabulary and the end-of-text id differ.

The same pass checks HellaSwag for contamination, before any GPU is rented. Module 11's `contamination` collects the 13-grams of the 10,042 validation items, context and right ending, and streams the training documents past them. On this machine's four cores GPT-2's tokenizer encodes the sample at 6 to 8 MB of text a second, and the 13-gram scan, plain Python on one core, reads about 2.2 million words a second. At the sample's 4.626 bytes per token, and the 6.24 bytes per word implied by the rehearsal's 1,512,713 13-grams plus about 12 words per document in the training split's 9,583,042 bytes (Module 2), 10 billion tokens are 46 GB of text and 7.4 billion words: about two hours of encoding and one of scanning, cheap beside the GPUs, and shorter on a machine with more cores.

```check
rounds(Rational(9985877, 2158735), "4.626")
same(50304 - 50257, 47)
holds(50256 < 50257 <= 2**16)
txt12_ = 10**10*Rational(9985877, 2158735)
rounds(txt12_/10**9, "46")
rounds(Rational(9583042, 1512713 + 12*1903), "6.24")
rounds(txt12_/Rational(624, 100)/10**9, "7.4")
rounds(txt12_/(8*10**6)/3600, "1.6")
rounds(txt12_/(6*10**6)/3600, "2.1")
rounds(txt12_/Rational(624, 100)/(Rational(22, 10)*10**6)/3600, "0.94")
```

```python norun
# prepare_124m.py: the 124M run's data, on any machine with CPUs, before the GPUs are rented. One pass over
# FineWeb-Edu's sample-10BT: split by document as Module 2 splits the sample, tokenized with GPT-2's own
# tokenizer into uint16 files, and every training document checked for 13-grams shared with HellaSwag's
# validation items (Module 11). Needs capstone.py (this lesson's compute block), tokenizers 0.23.3 and datasets 5.2.0.
import json
import os
import zlib

import numpy as np
from datasets import load_dataset
from tokenizers import Tokenizer

from capstone import EOT, contamination, token_bytes

VAL_SHARE = 0.005                                        # about 50 million tokens held out, by document
os.makedirs("data", exist_ok=True)
tok = Tokenizer.from_pretrained("openai-community/gpt2")   # GPT-2's tokenizer.json: the ids tiktoken gives llm.c
assert tok.get_vocab_size() <= 2**16, "uint16 holds token ids below 65,536"
tok.save("data/tokenizer.json")
np.save("data/token_bytes.npy", token_bytes(tok))        # bytes per id, for bits per byte (Module 2)
tok.encode_special_tokens = True                         # "<|endoftext|>" inside a document is text
eot = tok.token_to_id(EOT)                               # 50,256
files = {s: open(f"data/{s}.bin", "wb") for s in ("train", "val")}
meta = {s: {"documents": 0, "tokens": 0, "bytes": 0} for s in files}


def write(batch):
    for (split, text), e in zip(batch, tok.encode_batch([text for _, text in batch])):   # every core, in Rust
        ids = np.array(e.ids + [eot], dtype=np.uint16)   # each document followed by end-of-text
        files[split].write(ids.tobytes())
        meta[split]["documents"] += 1
        meta[split]["tokens"] += len(ids)
        meta[split]["bytes"] += len(text.encode("utf-8"))


def training_documents():
    """Stream the sample once, writing every document's tokens to its split, and pass the training ones on."""
    batch = []
    for doc in load_dataset("HuggingFaceFW/fineweb-edu", name="sample-10BT", split="train", streaming=True):
        split = "val" if zlib.crc32(doc["id"].encode()) / 2**32 < VAL_SHARE else "train"   # Module 2's rule
        batch.append((split, doc["text"]))
        if len(batch) == 10_000:
            write(batch)
            batch = []
        if split == "train":
            yield doc
    write(batch)


hella = load_dataset("Rowan/hellaswag", split="validation")   # 10,042 items, where lm-evaluation-harness finds them
items = []
for x in hella:                                          # each ending after a space, as llm.c scores HellaSwag
    endings = [" " + e for e in x["endings"]]
    items.append({"context": tok.encode(x["ctx"]).ids, "endings": endings,
                  "ending_ids": [tok.encode(e).ids for e in endings], "gold": int(x["label"])})
queries = [x["ctx"] + " " + x["endings"][int(x["label"])] for x in hella]
share, distinct, scanned = contamination(queries, training_documents())   # tokenizes while it scans
for f in files.values():
    f.close()
with open("data/meta.json", "w") as f:
    json.dump(meta, f, indent=2)
with open("data/hellaswag.json", "w") as f:
    json.dump({"items": items, "flagged": np.flatnonzero(share > 0).tolist(), "share": share.tolist()}, f)
print(meta, f"HellaSwag items sharing a 13-gram with the training documents: {int((share > 0).sum())} of {len(items)}")
```

Run the data step on a machine with CPUs alone, logged in to the Hugging Face Hub (`hf auth login`), since the Hub throttles large anonymous downloads; on the GPU node its three hours would cost more than the training. Then copy `data/`, 20 GB, with `capstone.py`, `train_124m.py` and `job_124m.sh`, to the node's local disk, by `rsync` or through object storage: at 1 Gbit/s the ideal transfer alone takes 160 seconds. Verify file sizes against the metadata before launch. The node needs the versions the series pins (`pip install torch==2.16.0 tokenizers==0.23.3 numpy`, or a container image that has them). And the run directory belongs on storage that outlives the node: a rented node that is reclaimed takes its local disk with it, and a restart on another node, or Slurm's requeue, can resume only from checkpoints that survived.

```check
holds(Rational(20*10**9*8, 10**9)/60 < 3)
holds(3*8*Rational(5, 2) > 15)
```

The job script runs on a Slurm cluster with `sbatch`, or on a rented node without a scheduler with `bash`, to which the `#SBATCH` lines are comments. It checks the versions the recipe was written for and the data step's files, sets Module 8's variables, and starts one `torchrun` with eight workers. `--standalone` starts the rendezvous on the node itself, and `--max-restarts=3` restarts all eight workers when one fails, each resuming from the newest complete checkpoint; `--requeue` permits a requeue subject to cluster policy. On another node, make the same data and scripts available again before resuming. Every flag is in PyTorch 2.16's `torch/distributed/run.py` and Slurm's manual pages, as Module 8 checked them.

```bash norun
#!/bin/bash
#SBATCH --job-name=pretrain-124m
#SBATCH --nodes=1                    # one node of eight H100 80GB GPUs: Module 9's plan
#SBATCH --ntasks-per-node=1          # one torchrun, which starts the eight workers
#SBATCH --gpus-per-node=8
#SBATCH --exclusive
#SBATCH --time=02:00:00              # 46 planned minutes, compilation, evaluations and restarts
#SBATCH --requeue                    # after a node failure Slurm may run the script again, same job ID
#SBATCH --output=%x-%j.out
# job_124m.sh: sbatch job_124m.sh on a Slurm cluster, or bash job_124m.sh on a rented node. First a smoke test
# of 200 steps that saves at step 100 and runs every evaluation and the release (the run-day checklist):
#   STOP_AT=200 CKPT_EVERY=100 EVAL_EVERY=100 HELLA_EVERY=200 RELEASE=1 RUN_DIR=smoke bash job_124m.sh
set -euo pipefail
cd "${SLURM_SUBMIT_DIR:-$PWD}"       # train_124m.py, capstone.py and data/ are here
python - <<'EOF'
import torch, tokenizers   # the versions the series pins (Modules 2 and 8)
assert torch.__version__.startswith("2.16"), torch.__version__
assert tokenizers.__version__ == "0.23.3", tokenizers.__version__
print(torch.__version__, torch.version.cuda, torch.cuda.nccl.version(), torch.cuda.device_count(), "GPUs")
EOF
for f in train.bin val.bin tokenizer.json token_bytes.npy meta.json hellaswag.json; do
    test -s "data/$f" || { echo "data/$f is missing: run prepare_124m.py first"; exit 1; }
done
export NCCL_DEBUG=WARN                         # INFO to see the network and transports NCCL chose
export TORCH_NCCL_ASYNC_ERROR_HANDLING=3       # on a timeout, dump and abort; torchrun passes 1 unless it is set
mkdir -p "${RUN_DIR:-run}/fr"
export TORCH_FR_DUMP_TEMP_FILE="$(cd "${RUN_DIR:-run}/fr" && pwd)/rank-"   # accepts an absolute RUN_DIR too
torchrun --standalone --nproc-per-node=8 --max-restarts=3 train_124m.py
```

The training script is the rehearsal's `train_worker` on GPUs, with the same functions, imported from `capstone.py`. Five things differ. Each worker takes its GPU from `LOCAL_RANK` and joins a group with NCCL for the GPUs and gloo for the CPU tensors, which the asynchronous saves need (Module 8), through a key–value store whose keys carry the attempt's number. `torchrun` 2.16 hands every attempt the same store, still holding the keys of the attempt that died, and a restarted gloo group can read a dead worker's address from them and fail to form or hang; on two CPU processes that happened in each of three trials without the prefix and never with it. The model is wrapped in DDP and then compiled: compiling the DDP module lets Dynamo split the graph at DDP's bucket boundaries, so that the gradients' all-reduce still overlaps the backward pass (`optimize_ddp`, on by default in 2.16's `torch/_dynamo/config.py`); the loss is compiled too, for the memory of the first example. `fast_step` autocasts to bf16 on the GPU and keeps the loss and the gradient norm there. The log adds the job's numbers: each step's time, tokens per second, MFU by Module 3's count and the peak memory. And HellaSwag, tokenized by the data step, is scored every 1,000 steps by Module 11's scorer, each rank taking every eighth item. The GPU script is an unmeasured example. The CPU rehearsal tests the shared training functions without compilation, CUDA events or the GPU launcher.

```python norun
# train_124m.py: Module 9's 124M plan on one node of eight H100s, started by job_124m.sh with
#   torchrun --standalone --nproc-per-node=8 --max-restarts=3 train_124m.py
# capstone.py is this lesson's compute block saved under that name (the page's Python download): the script
# imports its functions, and the rehearsal at its end runs only when capstone.py itself is run.
import datetime
import json
import os


import numpy as np
import torch
import torch.distributed as dist
from tokenizers import Tokenizer
from torch.distributed.elastic.multiprocessing.errors import record
from torch.nn.parallel import DistributedDataParallel as DDP

from capstone import (EOT, GPT, EpochLoader, GPTConfig, SpikeRule, TrainConfig, Watch, evaluate, export, fast_step,
                      lm_loss, make_optimizer, model_card, multiple_choice, resume, save_next, wilson)

RUN = os.environ.get("RUN_DIR", "run")              # checkpoints/, metrics.jsonl, rollback.json, release/
STOP = int(os.environ.get("STOP_AT", 19_073))       # a smoke test stops early, on the real schedule
EVERY = int(os.environ.get("CKPT_EVERY", 1_000))    # a full checkpoint every 1,000 steps (Module 9)
EVAL_EVERY = int(os.environ.get("EVAL_EVERY", 250)) # held-out bits per byte (a smoke test shortens both)
HELLA_EVERY = int(os.environ.get("HELLA_EVERY", 1_000))
KEEP, GRACE, PEAK = 3, 100, 989e12
cfg = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)   # 123,587,328 parameters
tc = TrainConfig(steps=19_073, batch_size=512, accum=1,        # b x W = 64 x 8 per micro-batch, m = 1: B = 512
                 lr=6e-4, warmup=715, decay_frac=0.2,          # GPT-3 Small's rate; WSD decays from step 15,258
                 clip=1.0, z_loss=1e-4, bf16=True, fused=True)


@record                                             # a failed rank's traceback goes into torchrun's error summary
def main():
    local_rank, attempt = int(os.environ["LOCAL_RANK"]), int(os.environ["TORCHELASTIC_RESTART_COUNT"])
    device = torch.device("cuda", local_rank)
    torch.cuda.set_device(device)
    # torchrun gives every attempt the same store: the prefix keeps this attempt's keys apart from a dead one's
    store = dist.PrefixStore(f"attempt_{attempt}", dist.TCPStore(os.environ["MASTER_ADDR"], int(os.environ["MASTER_PORT"]),
                                                                 is_master=False, timeout=datetime.timedelta(minutes=10)))
    dist.init_process_group("cpu:gloo,cuda:nccl", store=store, rank=int(os.environ["RANK"]),
                            world_size=int(os.environ["WORLD_SIZE"]), timeout=datetime.timedelta(minutes=10), device_id=device)
    rank, world = dist.get_rank(), dist.get_world_size()
    tokens = {s: np.memmap(f"data/{s}.bin", dtype=np.uint16, mode="r") for s in ("train", "val")}
    nbytes, tok = np.load("data/token_bytes.npy"), Tokenizer.from_file("data/tokenizer.json")
    with open("data/hellaswag.json") as f:
        hella = json.load(f)                            # items tokenized by the data step, and its 13-gram flags
    with open("data/meta.json") as f:
        meta = json.load(f)
    if rank == 0:
        print(torch.__version__, torch.version.cuda, torch.cuda.nccl.version(), "attempt", attempt, flush=True)
    torch.manual_seed(0)                                # the same model on every rank
    raw = GPT(cfg).to(device)
    model = torch.compile(DDP(raw, device_ids=[local_rank], forward_sync_buffers=False))   # DDP, then compile
    loss_fn = torch.compile(lm_loss)                    # eager, its backward pass would hold 72.5 GB at b = 64
    opt = make_optimizer(raw, tc)                       # fused AdamW, decay on the matrices only
    loader = EpochLoader(tokens["train"], tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
    group = dist.new_group(backend="gloo")              # the asynchronous saves' own collectives (Module 6)
    rule = SpikeRule(after=2 * tc.warmup)               # Module 10: 4 times the median gradient norm, or 0.5 nats
    start, skipped = resume(RUN, raw, opt, loader, rule)
    watch = Watch(RUN, rule, tc, rank, attempt, start, skipped, GRACE)
    eot, gpu, saving, pending = tok.token_to_id(EOT), dict(device=device, bf16=True), None, None
    slots = [torch.empty(2, dtype=torch.float32, pin_memory=True) for _ in range(2)]

    def report(number, host, begin, ready, peak, drawn):
        ready.synchronize()                    # only wait through this step's copy
        elapsed = begin.elapsed_time(ready) / 1000
        rate = tc.batch_size * tc.accum * cfg.context / elapsed
        watch(number, host[0], host[1], drawn=drawn, seconds=elapsed, tokens_per_s=rate,
              mfu=rate * raw.flops_per_token() / (world * PEAK), memory_gb=peak)

    for step in range(start, STOP):
        begin = torch.cuda.Event(enable_timing=True)
        begin.record()
        loss, grad_norm = fast_step(model, opt, loader, tc, step, device, loss_fn)
        host = slots[step % 2]                  # don't overwrite the preceding step's copy
        host.copy_(torch.stack((loss, grad_norm)), non_blocking=True)
        ready = torch.cuda.Event(enable_timing=True)
        ready.record()
        if pending:
            report(*pending, drawn=step + 1)
        pending = (step + 1, host, begin, ready, torch.cuda.max_memory_allocated() / 1e9)
        if (step + 1) % EVERY == 0 or step + 1 == STOP:
            report(*pending, drawn=step + 1)    # check before saving and at the end
            pending = None
        if watch.alarm is None and (step + 1) % EVERY == 0:
            saving = save_next(saving, RUN, raw, opt, loader, step + 1, group, KEEP, rank)
        if (step + 1) % EVAL_EVERY == 0:                # 1,024 held-out windows, shared by the ranks
            r = evaluate(raw, tokens["val"], nbytes, cfg.context, max_windows=1024, rank=rank, world=world, **gpu)
            watch.log({"step": step + 1, "held_out": r["bpb"]})
        if (step + 1) % HELLA_EVERY == 0:
            counts = multiple_choice(raw, hella["items"], eot, rank, world, **gpu)
            watch.log({"step": step + 1, "hellaswag": {name: k / n for name, (k, n) in counts.items()}})
    # The final step was reported in the loop, even if it was not a checkpoint step.

    save_next(saving, RUN, raw, opt, loader, None, group, KEEP, rank)
    if watch.alarm is not None:
        raise RuntimeError("Unresolved spike at stop. Inspect the log before release.")
    if STOP == tc.steps or os.environ.get("RELEASE") == "1":   # the finished run, or a smoke test: evaluate, release
        final = evaluate(raw, tokens["val"], nbytes, cfg.context, max_windows=None, rank=rank, world=world, **gpu)
        flagged = set(hella["flagged"])
        clean = [x for i, x in enumerate(hella["items"]) if i not in flagged]
        if not clean:
            raise ValueError("No unflagged HellaSwag items. Report full results separately.")
        both = {name: multiple_choice(raw, items, eot, rank, world, **gpu)
                for name, items in (("all", hella["items"]), ("clean", clean))}
        if rank == 0:
            with open(f"{RUN}/metrics.jsonl") as f:
                hours = sum(json.loads(line).get("seconds", 0) for line in f) * world / 3600
            k, n = both["clean"]["per token"]           # llm.c's rule, by which GPT-2 small scores 29.55%
            low, high = wilson(k, n)
            k_all, n_all = both["all"]["per token"]
            card = model_card({
                "name": "Pretraining in Practice: the series' 124M model", "cfg": cfg, "params": raw.num_params(),
                "steps": STOP, "batch": tc.batch_size * tc.accum, "lr": tc.lr, "tc": tc,
                "hardware": f"DDP on {world} H100 80GB GPUs, bf16 autocast, torch.compile; {hours:.1f} estimated GPU-hours in logged training steps",
                "use": "Research and teaching: a base model to set beside GPT-2 small. Not for text anyone relies on.",
                "task": "HellaSwag validation, zero-shot, scored as llm.c scores it", "items": n,
                "flagged": len(flagged), "held_docs": meta["val"]["documents"], "held_tokens": final["tokens"],
                "data": "FineWeb-Edu sample-10BT in GPT-2's tokenizer", "train_docs": meta["train"]["documents"],
                "train_tokens": meta["train"]["tokens"], "seen": STOP * tc.batch_size * tc.accum * cfg.context,
                "bpb": final["bpb"], "nats": final["loss"], "rule": "per token", "acc": k / n, "low": low, "high": high,
                "caveat": f"On all {n_all:,} HellaSwag items: {k_all / n_all:.3f}. The historical GPT-2 small score is 0.2955 on the full set."})
            card = card.replace("English educational web text only; nothing else was measured.",
                                "Evaluated on held-out FineWeb-Edu text and HellaSwag validation items.")
            export(raw, tok, f"{RUN}/release", card)    # float32 safetensors, config.json, tokenizer files, README.md
            with open(f"{RUN}/results.json", "w") as f:
                json.dump({"held_out": final, "hellaswag": both, "gpu_hours": hours}, f, indent=2)
    dist.destroy_process_group()


if __name__ == "__main__":
    main()
```

The GPU loop stages the loss and gradient norm from `fast_step` in two alternating pinned CPU buffers. Calling `.item()` on a CUDA tensor [synchronises its stream](https://github.com/pytorch/pytorch/blob/main/aten/src/ATen/native/cuda/CUDAScalar.cu). Even a late call can wait for newer kernels. Instead the script queues a [non-blocking copy](https://docs.pytorch.org/docs/main/notes/cuda.html) before the next step and records a [CUDA event](https://docs.pytorch.org/docs/stable/generated/torch.cuda.Event.html) after it. Usually the next step has been submitted by the time the host waits for that event. It can then read the CPU buffer safely. This allows overlap but does not guarantee an idle-free GPU. The event interval includes work and stalls between the two markers on the training stream. For end-to-end throughput also time many steps together, synchronising at both ends.

The alarm in `Watch` can consequently lag by one update. The GPU loop drains pending measurements before each checkpoint and at the final step. If an alarm remains open at the end, the script withholds the release. On rollback the watch chooses a complete checkpoint strictly before the alarm, removes newer checkpoints and writes `rollback.json` with the checkpoint number and the count of micro-batches drawn since it. On restart `resume` restores the checkpoint and skips those batches. This example assumes a complete pre-alarm save and an intact log. It rebuilds the baseline from up to 50 preceding logged steps, so a recent recovered alarm can make the reconstructed history differ from an uninterrupted one.

## Run day {#runday}

Two details change Module 9's budget. The script evaluates live weights and writes full DCP checkpoints, omitting the separate bf16 snapshots. Its benchmark scorer makes an extra pass for the unconditional likelihoods used in PMI. Time the complete evaluation during the smoke test before relying on the planned overhead.

A run is cheapest to fix in its first hundred steps. Run a smoke test of 200 steps first, on the real schedule, saving at step 100 and running the evaluations and the release early (`STOP_AT=200 CKPT_EVERY=100 EVAL_EVERY=100 HELLA_EVERY=200 RELEASE=1 RUN_DIR=smoke`), to exercise the normal evaluation and export paths. The spike rule is still disarmed at step 200, so rehearse rollback separately, and check five things in its log before the long run is committed.

1. **The loss at step 1.** For an approximate check, model the initial logits as independent centred Gaussians. Each logit is the dot product of the final norm's output, whose entries have a size of about 1, with an embedding row of spread 0.02, so the logits have a spread $\sigma=0.02\sqrt d\approx0.554$ and hardly depend on the target. For $V$ such logits the expected cross-entropy is about
$$
\ell_1\approx\ln V+\tfrac12\sigma^2,
$$
10.98 nats for $V=50{,}304$, where $\ln V$ alone is 10.83. The compute block builds the 124M model at full size and measures 10.95 on one held-out window; llm.c's GPT-2 log starts at 11.0092. For many logits the mean of their exponentials approaches $\exp(\sigma^2/2)$. Taking the log of their sum gives the estimate when the target logit has mean zero. Tied embeddings and repeated tokens can break these assumptions. A first loss far from 11, such as 7 or 15, warrants decoding a batch and checking the vocabulary and end-of-text id.
2. **Throughput and MFU.** Allow for compilation and warmup. At 40% `mfu` the logged `tokens_per_s` is about 3.70 million **for the node**, or 462,877 per GPU at 0.142 s per step. Module 9's budget assumes at least 32.0% with its planned overheads. Below that, profile a step with Module 3's harness before continuing.
3. **Memory.** `memory_gb` is rank 0's peak tensor allocation so far. Compare it with the estimates of 34.5 GB in Module 9, 38.8 GB for compiled blocks and 51.7 GB for eager blocks with a compiled loss. A large peak warrants checking graph breaks and workspaces. An eager loss alone could push total demand to 96.5 GB. Check the other ranks and memory outside PyTorch's allocator too. If the peak passes 72 GB, halve $b$ and double $m$, which keeps $B$ (Module 3).
4. **The first checkpoint.** `smoke/checkpoints/step000100` holds a `.metadata` file and 1.64 GB. Staging the snapshot on the host can block training, as can waiting on an unfinished previous save.
5. **A test resume.** After the smoke test completes, move `step000200` outside the checkpoint directory and run the smoke test again. It resumes at step 100, and the log then holds steps 101 to 200 twice. They should agree closely for many steps, though not bit for bit: on a GPU some kernels add in an order that varies from run to run, and PyTorch 2.16's documentation of `scaled_dot_product_attention` warns that on CUDA it may choose a nondeterministic algorithm. The compute block shows the bit-for-bit version on a CPU.

::: example What the first hundred steps should show
$\ln50{,}304=10.826$, and $\sigma=0.02\sqrt{768}=0.554$, so $\sigma^2/2=0.154$ and the first loss should be near 10.98. GPT-2's own vocabulary has 50,257 real tokens, $\ln50{,}257=10.825$, and llm.c's first validation loss, 11.0092, sits 0.18 above it. At 0.142 s a step the smoke test's first hundred steps take 14.2 s after compilation. At 32% MFU a GPU trains $0.32\times989\times10^{12}/854{,}654{,}976\approx370{,}301$ tokens a second and a step takes 0.177 s. A checkpoint of 1.64 GB written synchronously at Module 9's 2 GB/s would pause the run for 0.82 s; the asynchronous save copies it to host memory, at least 25.6 ms over PCIe 5.0's 64 GB/s (Module 8), and longer in practice, since 2.16's `async_save` stages into ordinary, unpinned memory unless it is given a stager that pins it.
```check
rounds(log(50304), "10.826")
rounds(log(50304), "10.83")
rounds(Rational(2, 100)*sqrt(768), "0.554")
rounds((Rational(2, 100)*sqrt(768))**2/2, "0.154")
rounds(log(50304) + Rational(4, 10000)*768/2, "10.98")
rounds(log(50257), "10.825")
rounds(Float("11.0092") - log(50257), "0.18")
rounds(100*524288/(8*r12_), "14.2")
r32_ = Rational(32, 100)*989*10**12/f12_
rounds(r32_, "370301")
rounds(524288/(8*r32_), "0.177")
rounds(Rational(ck12_, 2*10**9), "0.82")
rounds(Rational(ck12_, 64*10**9)*1000, "25.6")
same(2*715, 1430)
```
:::

Then the long run: `bash job_124m.sh`, or `sbatch`. Rank 0 writes a JSON training record per logged step to `run/metrics.jsonl`: the step, loss, gradient norm, learning rate and attempt, Module 8's job numbers (seconds, tokens per second, MFU, peak memory), and separate records every 250 steps for the held-out bits per byte, and every 1,000 for HellaSwag's accuracy under Module 11's four rules. TensorBoard, Weights & Biases or MLflow can be fed the same records (Module 10). The spike rule is Module 10's, armed after 1,430 steps, twice the warmup: a step whose gradient norm exceeds four times the median of the last 50 unflagged steps, or whose loss is more than 0.5 nats from their mean, opens an alarm; no checkpoint is saved while it is open; if the last of the next 100 steps is still flagged, the run rolls back.

A useful reference is the [13 October 2024 llm.c run](https://github.com/KellerJordan/modded-nanogpt/tree/master/records/track_1_short/2024-10-13_llmc) on eight H100s. GPT-2 small has similar size and the same matrix FLOP estimate here, but uses learned positions, a GELU MLP, LayerNorm and biases. The [validation log](https://github.com/KellerJordan/modded-nanogpt/blob/master/records/track_1_short/2024-10-13_llmc/main.log) spans 19,560 steps and ends at 3.2722 nats per token. Use 140 ms per step for the estimate below, with the reported validation slice taken to be the first $10\times2^{20}$ FineWeb validation tokens. The [NanoGPT speedrun](https://github.com/KellerJordan/modded-nanogpt) uses a 3.28 target and has since changed the architecture, optimiser and training schedule. Keep the historical baseline distinct from later records.

| Step | Tokens | Validation loss |
|---|---|---|
| 0 | 0 | 11.0092 |
| 250 | 131 million | 6.1710 |
| 1,000 | 524 million | 4.3170 |
| 2,000 | 1.05 billion | 3.8585 |
| 5,000 | 2.62 billion | 3.5535 |
| 10,000 | 5.24 billion | 3.3924 |
| 15,000 | 7.86 billion | 3.3003 |
| 19,560 | 10.26 billion | 3.2722 |

Three cautions apply before setting the recipe's curve beside it. First, the data: llm.c's plotting notebook draws OpenAI's GPT-2 small checkpoint at 3.424958 beside the validation loss of llm.c's runs, which its 124M script measures on FineWeb, and build-nanogpt's notebook draws the same checkpoint at 3.2924 beside its own run's validation loss on FineWeb-Edu. The same model sits 0.13 nats lower on FineWeb-Edu, so a run on FineWeb-Edu can lie below llm.c's curve without being better. Compare on the same tokens: score GPT-2's checkpoint on the recipe's own held-out split, with the same tokenizer. Second, the schedule: [the llm.c script](https://github.com/karpathy/llm.c/blob/master/scripts/run_gpt2_124M.sh) decays along a cosine to zero from the end of its 700 warmup steps, while WSD holds the peak rate until step 15,258, so the recipe's loss may lie above a cosine run's in the middle and fall in the last 3,815 steps ([Foundation Models, Module 11](../llm/module_11_EN.html#schedules)); compare at the end. Third, the reference: [nanoGPT](https://github.com/karpathy/nanoGPT/blob/master/config/train_gpt2.py) trains GPT-2 small on OpenWebText for 600,000 steps of 491,520 tokens, about 295 billion tokens, on eight A100 40GB GPUs, for about four days by its README, to a loss of about 2.85, where the [README table](https://github.com/karpathy/nanoGPT#reproducing-gpt-2) lists OpenAI's checkpoint at 3.12 on the same validation split; its README attributes the gap to the difference between WebText and OpenWebText, since the checkpoint fine-tuned on OpenWebText also reaches about 2.85. A number means something only beside its data and its tokens.

HellaSwag gives the benchmark curve. A model starts at chance, 25%, and climbs slowly; as Module 11 found, a likelihood moves before an accuracy does. The bar for a reproduction is OpenAI's GPT-2 small: 29.55% on the 10,042 validation items when each ending is scored by its log-probability per token, as [llm.c's HellaSwag script](https://github.com/karpathy/llm.c/blob/master/dev/data/hellaswag.py) scores it, which is 2,967 right answers (Module 11 lists the other rules' scores). The plotting notebooks of llm.c and build-nanogpt draw GPT-2 small at 0.294463 and GPT-3 Small at 0.337, the zero-shot score the [GPT-3 paper](https://arxiv.org/pdf/2005.14165#page=63) reports after 300 billion tokens. At 29.55% the 95% half-width on 10,042 items is 0.89 points (Module 11), but a score of 30% by itself does not settle the comparison. Compare paired outcomes on the same items (Exercise 12.3).

::: example Reading llm.c's run on eight H100s
The log's 19,560 steps of 524,288 tokens are 10,255,073,280 tokens, 10.26 billion. At 140 ms a step they took 2,738 s, 45.6 minutes: 6.09 GPU-hours, USD 15.2 at the series' price. Each GPU trained $524{,}288/(0.14\times8)\approx468{,}114$ tokens a second, and at 854,654,976 FLOPs per token, the series' count, which Module 3 showed to be the same for GPT-2 small, that is $4.00\times10^{14}$ FLOP/s, 40.5% of 989 TFLOP/s: close to Module 9's planning assumption for this historical run. It does not measure the Python script above. The run passed GPT-2's checkpoint, 3.4250, between steps 8,500 and 8,750, 43% to 45% of the way, and ended 0.153 nats below it. Its last quarter, from step 14,750, gained only 0.032 nats.
```check
same(19560*524288, 10255073280)
rounds(Float(10255073280)/10**9, "10.26")
rounds(19560*Rational(14, 100), "2738")
rounds(19560*Rational(14, 100)/60, "45.6")
rounds(19560*Rational(14, 100)/3600*8, "6.09")
rounds(19560*Rational(14, 100)/3600*8*Rational(5, 2), "15.2")
tl_ = Rational(524288, 8)/Rational(14, 100)
rounds(tl_, "468114")
rounds(tl_*f12_/10**14, "4.00")
rounds(tl_*f12_/(989*10**12)*100, "40.5")
holds(Float("3.4289") > Float("3.424958") > Float("3.4224"))
rounds(Rational(8500, 19560)*100, "43")
rounds(Rational(8750, 19560)*100, "45")
rounds(Float("3.424958") - Float("3.2722"), "0.153")
rounds(Float("3.3038") - Float("3.2722"), "0.032")
holds(abs(19560*Rational(3, 4) - 14750) < 250)
rounds(Float("3.424958") - Float("3.2924"), "0.13")
same(600000*491520, 294912000000)
rounds(Float(294912000000)/10**9, "295")
same(round(Rational(2955, 10000)*10042), 2967)
rounds(Rational(2967, 10042), "0.2955")
rounds(Rational(196, 100)*sqrt(Rational(2955, 10000)*Rational(7045, 10000)/10042)*100, "0.89")
same(250*524288, 131072000)
same(1000*524288, 524288000)
rounds(Float(2000*524288)/10**9, "1.05")
rounds(Float(5000*524288)/10**9, "2.62")
rounds(Float(10000*524288)/10**9, "5.24")
rounds(Float(15000*524288)/10**9, "7.86")
```
:::

When something goes wrong, the module that covers it says what to do.

| When | First look at | Module |
|---|---|---|
| The step-1 loss is far from 11 | A decoded batch, the vocabulary, the files | 2, 4 |
| MFU stays under 32% | A profile: compilation, fused AdamW, host waits | 3 |
| Peak memory passes 72 GB | Halve $b$, double $m$; then checkpointing | 3, 9 |
| A rank crashes | `torchrun` restarts all eight from the newest checkpoint | 8 |
| No progress, then a timeout | Flight-recorder dumps, `torchfrtrace --allow-incomplete-ranks`, `py-spy` | 8 |
| Steps slow down on one node | When each rank reaches its collectives | 8 |
| The gradient norm jumps | The grace period; then the rollback and skip | 10 |
| The loss falls suspiciously fast | A data bug: draw the batch again by its position | 10 |
| A resumed run drifts from its log | The loader's state and the optimiser in the checkpoint | 2, 6 |
| A score jumps that the loss does not explain | The 13-gram check; score the clean items | 11 |
| The final loss misses a law fitted to short runs | Branched decays, the recipe, the data | 11 |
| The disk fills | Allow for three retained checkpoints and a fourth in flight | 9 |

## Evaluation and release {#release}

After training, the script scores every complete held-out window, about 50 million targets, and reports **held-out loss** in nats per token and bits per byte (Module 2). To compare with GPT-2, score its checkpoint on the same windows of `val.bin`. Across tokenizers, bits per byte provides a common unit only if the text and scoring boundaries are comparable.

For **HellaSwag**, the release uses the log-probability per token of each ending, including its leading space. The historical GPT-2 small reference of 29.55% uses this llm.c protocol on all validation items. The harness's 31.14% used different preprocessing and character normalisation (Module 11). Report both the full result and the result with its Wilson interval on items that passed the **contamination check** for context plus correct ending. Compare models only on identical subsets. Before publishing, load the folder with transformers as in Module 11 and compare the same held-out windows at matching precision.

HellaSwag illustrates why this check matters. Of 10,042 validation items, 6,799 have WikiHow contexts and 3,243 have ActivityNet video captions according to the dataset's `source_id`. Using $N=13$, [GPT-3's team](https://arxiv.org/pdf/2005.14165#page=45) flagged 152 items in its own training corpus. GPT-3 175B in the few-shot setting scored 86.2% on these, 79.2% on unflagged items and 79.3% overall. [Llama 3's team](https://arxiv.org/pdf/2407.21783#page=34) used an 8-gram test and flagged 85% of HellaSwag. For the 8B and 70B models, overall accuracy was 14.8 points above accuracy on the unflagged items (Module 11). Differences in source or difficulty could contribute to this gap. It does not isolate the effect of exposure.

::: example HellaSwag's exposure
6,799 of the 10,042 items, 67.7%, come from WikiHow. GPT-3's 152 dirty items were 1.5% of the set, and scored 7.0 points above the clean ones, but the clean items' score, 79.2%, was within 0.1 of all items'. If the data step flags 1,000 items, the clean set of 9,042 still gives a half-width of 0.94 points near 29.55%, against 0.89 on all 10,042.
```check
same(6799 + 3243, 10042)
rounds(Rational(6799, 10042)*100, "67.7")
rounds(Rational(152, 10042)*100, "1.5")
rounds(Float("86.2") - Float("79.2"), "7.0")
rounds(Float("79.3") - Float("79.2"), "0.1")
rounds(Rational(196, 100)*sqrt(Rational(2955, 10000)*Rational(7045, 10000)/9042)*100, "0.94")
```
:::

The release is Module 11's, at full size: `model.safetensors` with the 110 tensors of the 124M model in float32, 494,349,312 bytes of data, a 12,224-byte header and the 8 bytes that give its length; `config.json` with Module 11's Llama fields and GPT-2's end-of-text, id 50,256, as the beginning and end tokens; GPT-2's `tokenizer.json` and a `tokenizer_config.json`; and the model card as `README.md`. Converted to bf16 before writing, the weights take half, 247 MB. The card's numbers are not typed in. `model_card` builds it from the run's results, the tokens seen, the GPU-hours the log adds up, the held-out bits per byte, the HellaSwag score with its interval and the number of items the 13-gram check removed, using the surviving trajectory for tokens seen. GPU-hours here sum the logged training intervals across attempts and multiply by the GPU count. They may include replayed work and omit unlogged steps, evaluation, checkpoint pauses and restart delays. Use the scheduler's billing records for the actual cost. FineWeb-Edu's licence, ODC-By 1.0 with Common Crawl's terms of use, goes in the card; the weights' own licence is the releaser's choice, Apache 2.0 here as in Module 11.

```check
same(8 + 12224 + 494349312, 494361544)
same(4*N12_, 494349312)
rounds(Rational(2*N12_, 10**6), "247")
```

The compute block rehearses the shared logic at toy size, on two CPU processes, through the functions the two scripts import.

::: compute The recipe, rehearsed on two CPU processes
`capstone.py`: the functions the data step and the training script import, and a rehearsal of the whole recipe that runs when the file itself is run. Each part is copied from the module that built it, with its names. The data code is Module 2's, as in the core, and `EpochLoader` is Module 2's Exercise 2.3, with a `skip` method added for rollbacks. The model and `lm_loss` are the core's, as Module 4 configured them, without μP. `TrainConfig` and `make_optimizer` carry Module 3's `fused` option; `fast_step` is Module 3's harness step with Module 5's DDP lines and a `loss_fn` argument, through which the GPU script passes the loss compiled; `evaluate` now shares its windows over the ranks and runs on a given device. `save_sharded` and `load_sharded` are Module 6's, `checkpoints` is Module 8's `latest_checkpoint` for DCP's folders, `SpikeRule` is Module 10's, and `launch` and `JobFailed` are Module 8's. Module 11's scorer, which now takes a device, its 13-gram check, its safetensors writer and reader and its Llama export are unchanged otherwise. Module 12 adds `resume`, `Watch`, `save_next`, `multiple_choice` and `model_card`, and rebuilds Module 8's `train_worker` and its supervisor, `run_with_restarts`, around them. The core's `Loader`, `train_step`, `train`, `clip_gradients`, checkpoint functions and `generate` are left out. The rehearsal prepares the data with a 1,024-token vocabulary and builds the 124M model at full size, for its first loss. Then it runs Module 4's recipe for the width-32 model, 640 steps of 16 × 64 tokens, WSD at a peak of $2^{-8}$ after 64 steps of warmup, decaying from step 512, clipping at 1, a z-loss of $10^{-4}$ and fused AdamW, on two processes with DDP, $b=4$, $m=2$, $W=2$, saving every 80 steps and keeping three checkpoints, with a held-out evaluation every 128 steps and a grace period of 10. Two faults are injected: rank 1 raises an error in step 300 of the first attempt, and micro-batches 840 to 863, steps 421 to 432, read a shard that a crashed writer left as zeros, Module 10's data bug. Then it scores all complete held-out windows, builds Module 11's cloze test with an item planted from a training document, checks the items' 13-grams, scores the clean ones, exports the model, reloads it and prints its card. The reference rehearsal took about 30 seconds. It uses CPU processes, a local supervisor and a cloze test. It skips `torch.compile` and the GPU event buffers. Unlike the GPU loop it reads every pending step one step late, even at checkpoints, then consumes the last one at the end.
```python
import atexit
import contextlib
import datetime
import glob
import gzip
import json
import math
import os
import queue
import random
import re
import shutil
import socket
import statistics
import sys
import tempfile
import time
import traceback
import zlib
from collections import deque
from dataclasses import dataclass

os.environ.setdefault("TORCH_CPP_LOG_LEVEL", "ERROR")   # before torch: silences gloo's IPv6 warnings
import numpy as np
import torch
import torch._C._distributed_c10d as c10d
import torch._dynamo   # DDP imports it on first use: importing it once here spares every forked rank the import
import torch.distributed as dist
import torch.distributed.checkpoint as dcp
import torch.multiprocessing as mp
import torch.nn as nn
import torch.nn.functional as F
import torch.utils.checkpoint
from torch.distributed.checkpoint.state_dict import get_state_dict, set_state_dict
from torch.nn.parallel import DistributedDataParallel as DDP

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


class EpochLoader:
    """Module 2, Exercise 2.3, in place of the core's Loader: every window of context + 1 tokens once per epoch,
    in a fresh random order, from a random offset. The order and the offset are rebuilt from (seed, epoch), so
    the position is two integers: epoch and batch."""

    def __init__(self, tokens, batch_size, context, seed=0, rank=0, world_size=1):
        assert batch_size % world_size == 0, "the global batch must split evenly over the ranks"
        self.tokens, self.batch_size, self.context, self.seed = tokens, batch_size, context, seed
        self.rank, self.world_size = rank, world_size
        self.epoch, self.batch = 0, 0
        self.plan()

    def plan(self):
        rng = np.random.default_rng([self.seed, self.epoch])
        self.offset = int(rng.integers(0, self.context))            # windows start at offset + k x context
        windows = (len(self.tokens) - 1 - self.offset) // self.context
        self.order = rng.permutation(windows)
        self.batches = windows // self.batch_size                    # the last partial batch is dropped

    def next_batch(self):
        if self.batch == self.batches:                              # the epoch is over: start the next
            self.epoch, self.batch = self.epoch + 1, 0
            self.plan()
        rows = self.order[self.batch * self.batch_size:(self.batch + 1) * self.batch_size]
        self.batch += 1
        local = self.batch_size // self.world_size
        starts = self.offset + self.context * rows[self.rank * local:(self.rank + 1) * local]
        windows = np.stack([self.tokens[s:s + self.context + 1] for s in starts]).astype(np.int64)
        windows = torch.from_numpy(windows)
        return windows[:, :-1], windows[:, 1:]

    def skip(self, n):
        """Module 12: pass over n batches without reading them, as a rollback skips the data of a spike."""
        for _ in range(n):
            if self.batch == self.batches:
                self.epoch, self.batch = self.epoch + 1, 0
                self.plan()
            self.batch += 1

    def state_dict(self):
        return {"epoch": self.epoch, "batch": self.batch}

    def load_state_dict(self, state):
        self.epoch, self.batch = state["epoch"], state["batch"]
        self.plan()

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
    fused: bool = False         # Module 3: AdamW's whole update in one fused kernel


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
    return torch.optim.AdamW(groups, lr=tc.lr, betas=(tc.beta1, tc.beta2), eps=1e-8,
                             fused=tc.fused or None)   # None: PyTorch's default, the for-loop on a CPU



def fast_step(model, opt, loader, tc, step, device, loss_fn=lm_loss):
    """Module 3's fast_step with Module 5's DDP lines: one optimiser step with no wait for the device. The
    micro-batches go to the device, autocast runs there, the gradients are all-reduced once per step (no_sync
    on all micro-batches but the last), the loss is averaged over the ranks on the device, and PyTorch's
    clip_grad_norm_ keeps the norm there. loss_fn is lm_loss, or on a GPU lm_loss compiled. Returns the loss and the
    gradient norm as tensors: read them later."""
    for group in opt.param_groups:
        group["lr"] = learning_rate(step, tc)
    loss = torch.zeros((), device=device)
    for i in range(tc.accum):                                    # m micro-batches of b sequences
        x, y = (t.to(device, non_blocking=True) for t in loader.next_batch())
        last = i == tc.accum - 1
        with contextlib.nullcontext() if last or not hasattr(model, "no_sync") else model.no_sync():
            with torch.autocast(device.type, dtype=torch.bfloat16, enabled=tc.bf16):
                logits = model(x)
            total, ce = loss_fn(logits, y, tc.z_loss)
            (total / tc.accum).backward()
        loss += ce.detach() / tc.accum
    if dist.is_initialized():
        dist.all_reduce(loss, op=dist.ReduceOp.AVG)              # the loss over all ranks' sequences
    # clip 0 means no clipping, as in the core; clip_grad_norm_ with max_norm 0 would zero every gradient
    grad_norm = torch.nn.utils.clip_grad_norm_(model.parameters(), tc.clip or float("inf"))
    opt.step()
    opt.zero_grad(set_to_none=True)
    return loss, grad_norm


@torch.no_grad()
def evaluate(model, tokens, token_bytes, context, batch_size=16, max_windows=64, rank=0, world=1,
             device=torch.device("cpu"), bf16=False):
    """Held-out loss over consecutive windows from the start of a split, the same every time: mean nats
    per token, and bits per byte (total bits over the bytes of text the targets stand for), which
    does not depend on the tokenizer. max_windows=None scores the whole split. Module 12: each of the world
    ranks scores every world-th window, on its device, and the sums are all-reduced."""
    n = (len(tokens) - 1) // context
    n = n if max_windows is None else min(n, max_windows)
    mine = range(rank, n, world)
    was_training = model.training
    model.eval()
    nats, nbytes = 0.0, 0
    for first in range(0, len(mine), batch_size):
        rows = mine[first:first + batch_size]
        w = np.stack([tokens[r * context:r * context + context + 1] for r in rows]).astype(np.int64)
        x, y = torch.from_numpy(w[:, :-1]).to(device), torch.from_numpy(w[:, 1:]).to(device)
        with torch.autocast(device.type, dtype=torch.bfloat16, enabled=bf16):
            logits = model(x).float()
        nats += F.cross_entropy(logits.flatten(0, 1), y.flatten(), reduction="sum").item()
        nbytes += int(token_bytes[w[:, 1:]].sum())
    model.train(was_training)
    if world > 1:
        sums = torch.tensor([nats, nbytes], dtype=torch.float64)
        dist.all_reduce(sums)                              # a CPU tensor: gloo's side of "cpu:gloo,cuda:nccl"
        nats, nbytes = sums[0].item(), int(sums[1].item())
    return {"loss": nats / (n * context), "bpb": nats / math.log(2) / nbytes, "tokens": n * context, "bytes": nbytes}


# -------------------------------------------------------------------------------- checkpoints (Modules 6, 8)

def save_sharded(path, model, opt, loader, step, group):
    """Module 6. Start writing a checkpoint: each rank its share, rank 0 the metadata. Returns a future at once;
    the state is copied first, so training may go on and change the weights while the files are written. Under
    DDP every rank holds the same whole tensors, and DCP's planner gives each tensor to one rank to write."""
    model_state, optim_state = get_state_dict(model, opt)
    state = {"model": model_state, "optim": optim_state, "loader": loader.state_dict(), "step": step}
    return dcp.async_save(state, checkpoint_id=path, process_group=group)


def load_sharded(path, model, opt, loader):
    """Module 6. Load a checkpoint saved on any number of ranks into this run; return the step to resume at."""
    model_state, optim_state = get_state_dict(model, opt)   # the shapes to fill
    state = {"model": model_state, "optim": optim_state, "loader": loader.state_dict(), "step": 0}
    dcp.load(state, checkpoint_id=path)
    set_state_dict(model, opt, model_state_dict=state["model"], optim_state_dict=state["optim"])
    loader.load_state_dict(state["loader"])
    return state["step"]


def checkpoints(folder):
    """Module 8's latest_checkpoint for DCP: the complete checkpoints, oldest first. DCP writes .metadata last,
    so a folder without it is a save that a failure interrupted."""
    return sorted(p for p in glob.glob(os.path.join(folder, "step*")) if os.path.exists(os.path.join(p, ".metadata")))



# ------------------------------------------------------------------------------------ the spike rule (Module 10)

class SpikeRule:
    """Flags a step whose gradient norm exceeds `factor` times the median of the last `window` unflagged
    steps, or whose loss is more than `band` nats from their mean; armed after step `after`. Flagged steps
    stay out of the baseline. `worst` keeps the largest ratio and deviation of the steps that passed."""

    def __init__(self, window=50, factor=4.0, band=0.5, after=0):
        self.factor, self.band, self.after, self.worst, self.ratio = factor, band, after, [0.0, 0.0], 0.0
        self.grads, self.losses = deque(maxlen=window), deque(maxlen=window)

    def check(self, stats):
        reason = None
        if stats["step"] > self.after and len(self.grads) == self.grads.maxlen:
            median, mean = statistics.median(self.grads), statistics.fmean(self.losses)
            g, loss = stats["grad_norm"], stats["loss"]
            self.ratio = g / median
            if g > self.factor * median:
                reason = f"gradient norm {g:.2f} is {g / median:.0f} times the median {median:.2f}"
            elif abs(loss - mean) > self.band:
                reason = f"loss {loss:.2f} is {loss - mean:+.2f} nats from the mean {mean:.2f}"
            else:
                self.worst = [max(self.worst[0], g / median), max(self.worst[1], abs(loss - mean))]
        if reason is None:
            self.grads.append(stats["grad_norm"])
            self.losses.append(stats["loss"])
        return reason


# ------------------------------------------------------------------------------- many processes (Module 8)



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


def last_collective():
    """The newest entry of this process's flight recorder: (sequence number, operation, state)."""
    entries = json.loads(c10d._dump_fr_trace_json())["entries"]
    return (entries[-1]["collective_seq_id"], entries[-1]["profiling_name"], entries[-1]["state"]) if entries else None


class JobFailed(RuntimeError):
    """A launch in which some rank failed. failures: rank -> (seconds after the start, the step it failed
    in, its error, its flight recorder's last collective); killed: ranks stopped without a report."""

    def __init__(self, failures, killed):
        self.failures, self.killed = failures, killed
        self.first = min(failures, key=lambda r: failures[r][0])   # the earliest failure: the likely root cause
        super().__init__(f"rank {self.first} failed first: {failures[self.first][2]}")


def run_rank(rank, world_size, fn, args, reports, start, timeout):
    """Report a failure with its step and last collective to the parent."""
    try:
        torch.set_num_threads(1)
        dist.init_process_group("gloo", rank=rank, world_size=world_size,
                                timeout=datetime.timedelta(seconds=timeout))
        result = to_numpy(fn(rank, world_size, *args))
        dist.destroy_process_group()
        reports.put((rank, result, None))
    except BaseException as e:
        reports.put((rank, None, (time.monotonic() - start, getattr(e, "step", None),
                                  f"{type(e).__name__}: {e}", last_collective())))


def launch(fn, world_size, *args, port=None, timeout=60, grace=5.0):
    """After the first failure, allow other ranks a grace period to report."""
    os.environ.update(MASTER_ADDR="127.0.0.1", MASTER_PORT=str(port or free_port()),
                      TOKENIZERS_PARALLELISM="false")
    if sys.platform == "darwin":
        os.environ["GLOO_SOCKET_IFNAME"] = "lo0"
    ctx = mp.get_context("fork" if sys.platform.startswith("linux") else "spawn")
    reports, start = ctx.Queue(), time.monotonic()
    procs, results, failures = [], {}, {}
    deadline = None
    try:
        for rank in range(world_size):
            p = ctx.Process(target=run_rank, args=(rank, world_size, fn, args, reports, start, timeout))
            p.start()
            procs.append(p)
        while len(results) + len(failures) < world_size:
            if deadline is not None and time.monotonic() >= deadline:
                break
            try:
                rank, result, failure = reports.get(timeout=0.1)
            except queue.Empty:
                # A process can die without posting a report.
                if deadline is None and any(p.exitcode is not None for r, p in enumerate(procs)
                                            if r not in results):
                    deadline = time.monotonic() + grace
                continue
            if failure is None:
                results[rank] = result
            else:
                failures[rank] = failure
                deadline = deadline or time.monotonic() + grace
        missing = [r for r in range(world_size) if r not in results and r not in failures]
        if missing and not failures:
            raise RuntimeError(f"no failure report from ranks {missing}")
        if failures:
            raise JobFailed(failures, missing)
        return [results[r] for r in range(world_size)]
    finally:
        for r, p in enumerate(procs):
            if r in results or r in failures:
                p.join(timeout=10)
            if p.is_alive():
                p.kill()
            p.join()
        reports.close()
# --------------------------------------------------------------------- Module 11: multiple-choice scoring

SENTENCE = re.compile(r"[A-Z][^.!?\n]*[.!?](?=\s|$)")   # from a capital letter to . ! or ?, within one line


def candidates(docs, tok, context=40, longest=24):
    """Cloze candidates from documents: every sentence of 10 to 40 words, cut after half its words. The
    context is the 40 tokens before the cut, as text, and the ending the rest of the sentence, from the space
    before its next word. Endings longer than 24 tokens are skipped, and so are cuts with fewer than 40
    tokens before them or whose 40 tokens do not survive decoding and encoding again."""
    out = []
    for d, doc in enumerate(docs):
        text = doc["text"]
        for m in SENTENCE.finditer(text):
            words = list(re.finditer(r"\S+", m.group()))
            if not 10 <= len(words) <= 40:
                continue
            cut = m.start() + words[len(words) // 2 - 1].end()
            ending = text[cut:m.end()]
            if ending[0] != " " or ending[1].isspace() or len(tok.encode(ending).ids) > longest:
                continue
            ids = tok.encode(text[max(0, cut - 600):cut]).ids[-context:]   # 600 characters hold 40 tokens and more
            before = tok.decode(ids)   # the context as text, which must encode back to the same 40 tokens
            if len(ids) == context and tok.encode(before).ids == ids:
                out.append({"doc": d, "before": before, "ending": ending})
    return out


def encode_pair(tok, context, continuation):
    """lm-evaluation-harness's split of a pair into tokens (_encode_pair): encode the whole text, and take
    the continuation's tokens as those after the context's own encoding. (The harness first moves a context's
    trailing spaces to the continuation; these contexts end in a word.)"""
    context_ids = tok.encode(context).ids
    return context_ids, tok.encode(context + continuation).ids[len(context_ids):]


def make_item(cand, pool, rng, tok):
    """One item: a candidate's context, its own ending, and three endings of other documents' sentences, with
    the right one at a random position. Every ending is tokenized after the item's context."""
    wrong = []
    while len(wrong) < 3:
        other = rng.choice(pool)
        if other["doc"] != cand["doc"] and other["ending"] not in wrong + [cand["ending"]]:
            wrong.append(other["ending"])
    gold = rng.randrange(4)
    endings = wrong[:gold] + [cand["ending"]] + wrong[gold:]
    pairs = [encode_pair(tok, cand["before"], e) for e in endings]
    return {"text": cand["before"], "context": pairs[0][0], "endings": endings, "ending_ids": [e for _, e in pairs],
            "gold": gold}


@torch.no_grad()
def continuation_logprobs(model, rows, batch_size=64, device=torch.device("cpu"), bf16=False):
    """The summed log-probability of each row's continuation given its context: rows of (context ids,
    continuation ids), right-padded into batches, since padding after a row's last token changes nothing
    before it in a causal model. Module 12: on the given device, read back once per batch."""
    was_training = model.training
    model.eval()
    out = []
    for first in range(0, len(rows), batch_size):
        chunk = rows[first:first + batch_size]
        x = torch.zeros(len(chunk), max(len(c) + len(e) for c, e in chunk) - 1, dtype=torch.long)
        for r, (c, e) in enumerate(chunk):
            x[r, :len(c) + len(e) - 1] = torch.tensor((c + e)[:-1])
        with torch.autocast(device.type, dtype=torch.bfloat16, enabled=bf16):
            logp = torch.log_softmax(model(x.to(device)).float(), dim=-1)
        sums = [logp[r, torch.arange(len(c) - 1, len(c) + len(e) - 1), torch.tensor(e)].sum() for r, (c, e) in enumerate(chunk)]
        out += torch.stack(sums).tolist()
    model.train(was_training)
    return np.array(out)


def scores(model, items, eot, **device):
    """Each item's four endings scored under four rules: the summed log-probability (the harness's acc), the
    same divided by the ending's tokens, divided by its characters without the leading space (the harness's
    acc_norm), and minus its log-probability after end-of-text alone (acc_mutual_info, whose empty context
    the harness fills with a prefix token, here end-of-text). Returns the scores and the right endings."""
    rows = [(it["context"], e) for it in items for e in it["ending_ids"]]
    total = continuation_logprobs(model, rows, **device).reshape(-1, 4)
    alone = continuation_logprobs(model, [([eot], e) for _, e in rows], **device).reshape(-1, 4)
    tokens = np.array([[len(e) for e in it["ending_ids"]] for it in items])
    chars = np.array([[len(e) - 1 for e in it["endings"]] for it in items])
    rules = {"sum (acc)": total, "per token": total / tokens, "per character (acc_norm)": total / chars,
             "pmi (acc_mutual_info)": total - alone}
    return rules, np.array([it["gold"] for it in items])


def wilson(k, n, z=1.96):
    """A 95% interval for a proportion k/n (Foundation Models, Module 13)."""
    centre = (k / n + z * z / (2 * n)) / (1 + z * z / n)
    half = z * math.sqrt(k / n * (1 - k / n) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return centre - half, centre + half


# ------------------------------------------------------------------------- Module 11: contamination check

def grams(text, n=13):
    """GPT-3's n-grams for decontamination: lowercase words split on whitespace, punctuation removed."""
    words = re.sub(r"[^\w\s]", "", text.lower()).split()
    return words, [" ".join(words[i:i + n]) for i in range(len(words) - n + 1)]


def contamination(queries, docs, n=13):
    """For each query, the share of its words inside an n-gram that also occurs in the documents; and how
    many distinct n-grams the queries have and how many the documents gave. Like the harness's
    decontaminate.py, it collects the queries' n-grams and scans the documents for them, so the corpus's
    own n-grams are never held in memory."""
    wanted = set().union(*(grams(q, n)[1] for q in queries))
    found, scanned = set(), 0
    for doc in docs:
        doc_grams = grams(doc["text"], n)[1]
        scanned += len(doc_grams)
        found.update(wanted.intersection(doc_grams))
    shares = []
    for q in queries:
        words, qg = grams(q, n)
        covered = np.zeros(len(words), dtype=bool)
        for i, g in enumerate(qg):
            if g in found:
                covered[i:i + n] = True
        shares.append(covered.mean() if len(words) else 0.0)
    return np.array(shares), len(wanted), scanned


# ----------------------------------------------------------------------------------- Module 11: release

DTYPES = {torch.int64: "I64", torch.float32: "F32", torch.bfloat16: "BF16", torch.float16: "F16"}   # the library's order


def safetensors_bytes(tensors, metadata=None):
    """The safetensors format: 8 bytes holding the header's length as a little-endian unsigned 64-bit
    integer, the header (JSON: each tensor's dtype, shape and [begin, end) offsets in the data, padded with
    spaces to a multiple of 8 bytes, as the library pads it), then the tensors' bytes, row-major and
    little-endian, one after another with no gaps. As the library does, tensors go by dtype, the widest
    first, which keeps every tensor aligned to its own size, and then by name."""
    assert sys.byteorder == "little"
    header, chunks, offset = {}, [], 0
    if metadata:
        header["__metadata__"] = metadata
    for name in sorted(tensors, key=lambda k: (list(DTYPES).index(tensors[k].dtype), k)):
        t = tensors[name].detach().contiguous().cpu()
        raw = t.reshape(-1).view(torch.uint8).numpy().tobytes()
        header[name] = {"dtype": DTYPES[t.dtype], "shape": list(t.shape), "data_offsets": [offset, offset + len(raw)]}
        chunks.append(raw)
        offset += len(raw)
    text = json.dumps(header, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 8)
    return len(text).to_bytes(8, "little") + text + b"".join(chunks)


def read_safetensors(blob):
    """Tensors from safetensors bytes, checking what the format promises: a JSON header starting with "{",
    offsets that tile the data exactly, and sizes that match each dtype and shape."""
    n = int.from_bytes(blob[:8], "little")
    header = json.loads(blob[8:8 + n])
    assert blob[8:9] == b"{" and n <= 100_000_000
    metadata = header.pop("__metadata__", None)
    data, out, end = memoryview(blob)[8 + n:], {}, 0
    dtypes = {v: k for k, v in DTYPES.items()}
    for name, info in sorted(header.items(), key=lambda kv: kv[1]["data_offsets"]):
        begin, stop = info["data_offsets"]
        dtype = dtypes[info["dtype"]]
        assert begin == end and stop - begin == math.prod(info["shape"]) * dtype.itemsize
        out[name] = torch.frombuffer(bytearray(data[begin:stop]), dtype=dtype).reshape(info["shape"])
        end = stop
    assert end == len(data), "the data must be covered exactly, with no holes"
    return out, metadata


def permute_halves(w, heads):
    """Reorder each head's rows from the core's RoPE pairs (2i, 2i+1) to the pairs (i, i + head width/2)
    that Hugging Face's rotate_half turns. Queries and keys are permuted alike, so q.k is unchanged."""
    return w.view(heads, -1, 2, w.size(1)).transpose(1, 2).reshape(w.shape)


def unpermute_halves(w, heads):
    return w.view(heads, 2, -1, w.size(1)).transpose(1, 2).reshape(w.shape)


def llama_names(cfg):
    """The core's parameter names and the names transformers' LlamaForCausalLM uses (modeling_llama.py,
    transformers 5.27.1). With tied embeddings the output layer is not stored: tie_word_embeddings rebuilds it."""
    names = {"tok_emb.weight": "model.embed_tokens.weight", "norm.weight": "model.norm.weight"}
    for i in range(cfg.layers):
        b, m = f"blocks.{i}.", f"model.layers.{i}."
        names.update({b + "attn.wq.weight": m + "self_attn.q_proj.weight", b + "attn.wk.weight": m + "self_attn.k_proj.weight",
                      b + "attn.wv.weight": m + "self_attn.v_proj.weight", b + "attn.wo.weight": m + "self_attn.o_proj.weight",
                      b + "mlp.w1.weight": m + "mlp.gate_proj.weight", b + "mlp.w3.weight": m + "mlp.up_proj.weight",
                      b + "mlp.w2.weight": m + "mlp.down_proj.weight",
                      b + "norm1.weight": m + "input_layernorm.weight", b + "norm2.weight": m + "post_attention_layernorm.weight"})
    if not cfg.tied:
        names["head.weight"] = "lm_head.weight"
    return names


def llama_config(model, eot):
    """config.json for a Llama-style loader: the fields of transformers 5.27.1's LlamaConfig."""
    cfg = model.cfg
    assert (cfg.norm, cfg.pos, cfg.mlp, cfg.bias) == ("rmsnorm-pre", "rope", "swiglu", False), "not a Llama block"
    return {"architectures": ["LlamaForCausalLM"], "model_type": "llama",
            "vocab_size": cfg.vocab, "hidden_size": cfg.width, "intermediate_size": model.blocks[0].mlp.w1.out_features,
            "num_hidden_layers": cfg.layers, "num_attention_heads": cfg.heads, "num_key_value_heads": cfg.kv_heads,
            "head_dim": cfg.width // cfg.heads, "hidden_act": "silu", "max_position_embeddings": cfg.context,
            "rms_norm_eps": 1e-5, "rope_parameters": {"rope_type": "default", "rope_theta": cfg.rope_base},
            "tie_word_embeddings": cfg.tied, "attention_bias": False, "mlp_bias": False,
            "bos_token_id": eot, "eos_token_id": eot, "dtype": "float32"}


def export(model, tok, folder, card):
    """Write the model as Hugging Face expects a Llama-style model: config.json, model.safetensors (with the
    metadata transformers writes), tokenizer.json and tokenizer_config.json, and the model card as README.md."""
    eot = tok.token_to_id(EOT)
    state = model.state_dict()
    weights = {hf: state[core] for core, hf in llama_names(model.cfg).items()}
    for core, heads in (("attn.wq.weight", model.cfg.heads), ("attn.wk.weight", model.cfg.kv_heads)):
        for i in range(model.cfg.layers):
            hf = llama_names(model.cfg)[f"blocks.{i}.{core}"]
            weights[hf] = permute_halves(weights[hf], heads)
    os.makedirs(folder, exist_ok=True)
    with open(os.path.join(folder, "model.safetensors"), "wb") as f:
        f.write(safetensors_bytes(weights, {"format": "pt"}))
    with open(os.path.join(folder, "config.json"), "w") as f:
        json.dump(llama_config(model, eot), f, indent=2)
    tok.save(os.path.join(folder, "tokenizer.json"))
    with open(os.path.join(folder, "tokenizer_config.json"), "w") as f:
        json.dump({"tokenizer_class": "PreTrainedTokenizerFast", "bos_token": EOT, "eos_token": EOT,
                   "model_max_length": model.cfg.context, "clean_up_tokenization_spaces": False}, f, indent=2)
    with open(os.path.join(folder, "README.md"), "w") as f:
        f.write(card)


def load_exported(folder):
    """A fresh core model from the exported files alone: the configuration from config.json, the weights
    from model.safetensors with the query and key rows put back in the core's order."""
    with open(os.path.join(folder, "config.json")) as f:
        c = json.load(f)
    cfg = GPTConfig(vocab=c["vocab_size"], context=c["max_position_embeddings"], width=c["hidden_size"],
                    layers=c["num_hidden_layers"], heads=c["num_attention_heads"], kv_heads=c["num_key_value_heads"],
                    hidden=c["intermediate_size"], rope_base=c["rope_parameters"]["rope_theta"], tied=c["tie_word_embeddings"])
    with open(os.path.join(folder, "model.safetensors"), "rb") as f:
        weights, _ = read_safetensors(f.read())
    torch.manual_seed(1)   # other initial weights: loading must replace every one of them
    model = GPT(cfg)
    state = {core: weights[hf] for core, hf in llama_names(cfg).items()}
    for i in range(cfg.layers):
        state[f"blocks.{i}.attn.wq.weight"] = unpermute_halves(state[f"blocks.{i}.attn.wq.weight"], cfg.heads)
        state[f"blocks.{i}.attn.wk.weight"] = unpermute_halves(state[f"blocks.{i}.attn.wk.weight"], cfg.kv_heads)
    if cfg.tied:
        state["head.weight"] = state["tok_emb.weight"]
    model.load_state_dict(state)
    return model, c


@torch.no_grad()
def llama_logits(w, c, idx):
    """Logits from the exported weights, computed the way transformers' modeling_llama.py does: RMSNorm in
    float32, RoPE as cos and sin of cat(freqs, freqs) applied with rotate_half, attention as an explicit
    softmax, the SwiGLU as down_proj(silu(gate_proj(x)) * up_proj(x))."""
    hd, B, T = c["head_dim"], idx.size(0), idx.size(1)
    inv_freq = 1.0 / (c["rope_parameters"]["rope_theta"] ** (torch.arange(0, hd, 2, dtype=torch.float) / hd))
    freqs = torch.arange(T, dtype=torch.float)[:, None] * inv_freq
    cos, sin = torch.cat((freqs, freqs), dim=-1).cos(), torch.cat((freqs, freqs), dim=-1).sin()
    rms = lambda x, g: g * (x * torch.rsqrt(x.pow(2).mean(-1, keepdim=True) + c["rms_norm_eps"]))
    rotate_half = lambda x: torch.cat((-x[..., hd // 2:], x[..., :hd // 2]), dim=-1)
    mask = torch.full((T, T), float("-inf")).triu(1)
    x = w["model.embed_tokens.weight"][idx]
    for i in range(c["num_hidden_layers"]):
        p = f"model.layers.{i}."
        h = rms(x, w[p + "input_layernorm.weight"])
        q, k, v = ((h @ w[p + f"self_attn.{n}_proj.weight"].T).view(B, T, -1, hd).transpose(1, 2) for n in "qkv")
        q, k = q * cos + rotate_half(q) * sin, k * cos + rotate_half(k) * sin
        k = k.repeat_interleave(q.size(1) // k.size(1), dim=1)   # grouped-query attention: repeat_kv
        v = v.repeat_interleave(q.size(1) // v.size(1), dim=1)
        a = torch.softmax(q @ k.transpose(-1, -2) * hd ** -0.5 + mask, dim=-1)
        x = x + (a @ v).transpose(1, 2).reshape(B, T, -1) @ w[p + "self_attn.o_proj.weight"].T
        h = rms(x, w[p + "post_attention_layernorm.weight"])
        x = x + (F.silu(h @ w[p + "mlp.gate_proj.weight"].T) * (h @ w[p + "mlp.up_proj.weight"].T)) @ w[p + "mlp.down_proj.weight"].T
    head = w["model.embed_tokens.weight"] if c["tie_word_embeddings"] else w["lm_head.weight"]
    return rms(x, w["model.norm.weight"]) @ head.T




# ----------------------------------------------------------------------------------------- Module 12: the run

class Rollback(RuntimeError):
    """The spike rule still flags the run at the end of its grace period (Module 10)."""


def resume(run, model, opt, loader, rule):
    """What every attempt does first: load the newest complete checkpoint, pass over the batches that a rollback
    asked to skip (once, from the checkpoint it named), and give the spike rule its baseline from the log of the
    50 steps before the checkpoint. Returns the step to resume at and the batches skipped."""
    done, start, skipped = checkpoints(os.path.join(run, "checkpoints")), 0, 0
    if done:
        start = load_sharded(done[-1], model, opt, loader)
    if os.path.exists(os.path.join(run, "rollback.json")):
        with open(os.path.join(run, "rollback.json")) as f:
            r = json.load(f)
        if r["back"] == start:
            skipped = r["skip"]
            loader.skip(skipped)
    logged = {}
    if os.path.exists(os.path.join(run, "metrics.jsonl")):
        with open(os.path.join(run, "metrics.jsonl")) as f:
            for line in f:
                s = json.loads(line)
                if "loss" in s:
                    logged[s["step"]] = s                  # a step computed twice: its latest record
    for s in sorted(logged):
        if start - 50 < s <= start:
            rule.check(logged[s])
    return start, skipped


class Watch:
    """Module 10's watch, one step late, so that reading a step's numbers never leaves the device idle: log each
    finished step (rank 0), check it with the rule, keep checkpoints from being saved while an alarm is open,
    and roll back if the rule still flags the run `grace` steps after the alarm."""

    def __init__(self, run, rule, tc, rank, attempt, start, skipped, grace):
        self.run, self.rule, self.tc, self.rank, self.attempt = run, rule, tc, rank, attempt
        self.start, self.skipped, self.grace, self.alarm = start, skipped, grace, None
        self.out = open(os.path.join(run, "metrics.jsonl"), "a") if rank == 0 else None

    def log(self, record):
        if self.out:
            self.out.write(json.dumps(record) + "\n")
            self.out.flush()

    def __call__(self, step, loss, grad_norm, drawn, **extra):
        stats = {"step": step, "loss": loss.item(), "grad_norm": grad_norm.item(),
                 "lr": learning_rate(step - 1, self.tc), "attempt": self.attempt, **extra}
        reason = self.rule.check(stats)
        self.log(stats)
        if reason and self.alarm is None:
            self.alarm, self.first = step, reason
        if self.alarm is None or step < self.alarm + self.grace:
            return
        if not reason:
            self.alarm = None                              # recovered: carry on
            return
        folder = os.path.join(self.run, "checkpoints")
        back = int([p for p in checkpoints(folder) if int(p[-6:]) < self.alarm][-1][-6:])
        if self.rank == 0:                                 # newer checkpoints may hold the bad steps
            for p in checkpoints(folder):
                if int(p[-6:]) >= self.alarm:
                    shutil.rmtree(p)
            with open(os.path.join(self.run, "rollback.json"), "w") as f:   # skip every batch drawn since `back`
                json.dump({"back": back, "skip": (drawn - back) * self.tc.accum + (self.skipped if back == self.start else 0),
                           "alarm": self.alarm, "first": self.first, "last": reason}, f)
        dist.barrier()
        raise Rollback(f"step {step} still flagged ({reason}): back to step {back}")


def save_next(saving, run, model, opt, loader, step, group, keep, rank):
    """Wait for the save in flight, keep the newest `keep` checkpoints, and start saving `step` (None: no new save)."""
    if saving is not None:
        saving.result()
        if rank == 0:
            for old in checkpoints(os.path.join(run, "checkpoints"))[:-keep]:
                shutil.rmtree(old)
    if step is not None:
        return save_sharded(os.path.join(run, "checkpoints", f"step{step:06d}"), model, opt, loader, step, group)


def multiple_choice(model, items, eot, rank=0, world=1, **device):
    """Module 11's scorer over the ranks: each scores every world-th item; returns, for each rule, how many items
    it answered right and how many there were, summed over the ranks."""
    rules, gold = scores(model, items[rank::world], eot, **device)
    counts = torch.tensor([[(s.argmax(1) == gold).sum(), len(gold)] for s in rules.values()], dtype=torch.float64)
    if world > 1:
        dist.all_reduce(counts)
    return {rule: (int(c[0]), int(c[1])) for rule, c in zip(rules, counts)}


def train_worker(rank, world, run, cfg, tc, every, keep, grace, eval_every, attempt=0, faults={}, loader_class=EpochLoader):
    """One rank of the run, the GPU script's loop on a CPU: build, resume, train with fast_step under the watch,
    evaluate and save asynchronously. faults maps (attempt, step, rank) to "raise", and attempt plays the part of
    TORCHELASTIC_RESTART_COUNT; loader_class lets the rehearsal inject a data bug."""
    device = torch.device("cpu")
    tokens = {s: np.memmap(os.path.join(run, "data", f"{s}.bin"), dtype=np.uint16, mode="r") for s in ("train", "val")}
    nbytes = np.load(os.path.join(run, "data", "token_bytes.npy"))
    torch.manual_seed(0)                                   # the same model on every rank
    raw = GPT(cfg).to(device)
    model = DDP(raw, forward_sync_buffers=False)           # the RoPE tables are constants: nothing to broadcast
    opt = make_optimizer(raw, tc)
    loader = loader_class(tokens["train"], tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
    group = dist.new_group(backend="gloo")                 # the asynchronous saves' own collectives (Module 6)
    rule = SpikeRule(after=2 * tc.warmup)
    start, skipped = resume(run, raw, opt, loader, rule)
    watch = Watch(run, rule, tc, rank, attempt, start, skipped, grace)
    saving, pending = None, None
    for step in range(start, tc.steps):
        try:
            if faults.get((attempt, step + 1, rank)) == "raise":
                raise RuntimeError("injected fault: uncorrectable ECC error")
            loss, grad_norm = fast_step(model, opt, loader, tc, step, device)
            if pending:
                watch(*pending, drawn=step + 1)
            pending = (step + 1, loss, grad_norm)
        except Exception as e:
            e.step = step + 1                              # tell launch which step failed
            raise
        if watch.alarm is None and (step + 1) % every == 0:
            saving = save_next(saving, run, raw, opt, loader, step + 1, group, keep, rank)
        if (step + 1) % eval_every == 0:
            r = evaluate(raw, tokens["val"], nbytes, cfg.context, max_windows=256, rank=rank, world=world)
            watch.log({"step": step + 1, "held_out": r["bpb"]})
    watch(*pending, drawn=tc.steps)
    save_next(saving, run, raw, opt, loader, None, group, keep, rank)
    final = evaluate(raw, tokens["val"], nbytes, cfg.context, max_windows=None, rank=rank, world=world)
    return {"start": start, "final": final, "worst": rule.worst, "weights": raw.state_dict() if rank == 0 else None}


def run_with_restarts(world, run, *args, faults={}, loader_class=EpochLoader, max_restarts=3):
    """Module 8's supervisor, what torchrun --max-restarts does: on any failure stop every rank and start them all
    again; each attempt resumes from the newest complete checkpoint. Returns rank 0's result and the failures."""
    failures = []
    for attempt in range(max_restarts + 1):
        done = checkpoints(os.path.join(run, "checkpoints"))
        start = int(done[-1][-6:]) if done else 0
        try:
            return launch(train_worker, world, run, *args, attempt, faults, loader_class, timeout=10, grace=2.0)[0], failures
        except JobFailed as e:
            failures.append((attempt, start, e))
    raise RuntimeError(f"failed {max_restarts + 1} times")



def model_card(r):
    """Module 12: Module 11's model card, every number filled from the run's own results, a dict that the GPU
    script and the rehearsal fill alike."""
    c, t = r["cfg"], r["tc"]
    return f"""---
license: apache-2.0
datasets:
- HuggingFaceFW/fineweb-edu
language:
- en
library_name: transformers
pipeline_tag: text-generation
---
# {r['name']}

## Model details
A Llama-style decoder (RMSNorm, RoPE, SwiGLU, tied embeddings), {c.layers} layers, width {c.width}, {c.heads} heads,
vocabulary {c.vocab:,}, context {c.context:,}: {r['params']:,} parameters. Trained with the code of Pretraining in
Practice, Module 12: {r['steps']:,} steps of {r['batch']} sequences, AdamW ({t.beta1}, {t.beta2}) at a peak rate of {r['lr']:.2e},
warmup-stable-decay, clipping at {t.clip}, z-loss {t.z_loss:g}; {r['hardware']}. Licence: Apache 2.0.
## Intended use
{r['use']}
## Factors
English educational web text only; nothing else was measured.
## Metrics
Held-out bits per byte; accuracy on a 4-way multiple-choice test with a 95% Wilson interval.
## Evaluation data
{r['task']}: {r['items']:,} items, after removing the {r['flagged']} that share a 13-gram with the training data.
Held-out text: {r['held_docs']:,} documents set aside by a hash of their ids, {r['held_tokens']:,} tokens.
## Training data
{r['data']}: {r['train_docs']:,} documents, {r['train_tokens']:,} tokens; {r['seen']:,} tokens seen.
FineWeb-Edu is released under ODC-By 1.0 and is subject to Common Crawl's terms of use.
## Quantitative analyses
Held-out: {r['bpb']:.3f} bits per byte ({r['nats']:.3f} nats per token). {r['task']}, {r['rule']}: {r['acc']:.3f}
({r['low']:.3f}-{r['high']:.3f}); chance 0.250.
## Ethical considerations
Web text carries the biases of its sources; the model was not tested for them.
## Caveats and recommendations
{r['caveat']}
"""



# ------------------------------------------------------------------------------ the rehearsal, end to end

EOT_ID, BAD = 0, range(840, 864)   # micro-batches of steps 421-432: a shard that a crashed writer left as zeros

class FaultyLoader(EpochLoader):
    """Module 10's data bug, injected: micro-batches BAD of the first epoch read zeros, end-of-text tokens."""

    def next_batch(self):
        bad = self.epoch == 0 and self.batch in BAD
        x, y = super().next_batch()
        return (x.fill_(EOT_ID), y.fill_(EOT_ID)) if bad else (x, y)


if __name__ == "__main__":   # the GPU script imports this file's functions; the rehearsal runs only as a script
    root = tempfile.mkdtemp(prefix="module12-")
    atexit.register(shutil.rmtree, root, ignore_errors=True)
    run = os.path.join(root, "run")
    os.makedirs(os.path.join(run, "data"))

    # 1. Data (Module 2): split by document, a tokenizer trained on the training split, token files
    data = prepare_data(vocab_size=1024, out_dir=os.path.join(run, "data"))
    data.tokenizer.save(os.path.join(run, "data", "tokenizer.json"))
    np.save(os.path.join(run, "data", "token_bytes.npy"), data.token_bytes)
    train_docs, val_docs = split_documents(read_documents())
    tok, eot = data.tokenizer, data.tokenizer.token_to_id(EOT)
    print(f"1 data      {len(train_docs):,} training documents, {len(data.train):,} tokens; {len(val_docs)} held out, "
          f"{len(data.val):,} tokens, {data.val_bytes:,} bytes; vocabulary {tok.get_vocab_size():,}, end-of-text id {eot}")
    ends = int((data.train == eot).sum()) == len(train_docs) and int((data.val == eot).sum()) == len(val_docs)
    print(f"            one end-of-text per document: {ends}; held-out token bytes add up to its text: "
          f"{int(data.token_bytes[data.val].sum()) == data.val_bytes}")

    # 2. The run: Module 4's recipe on 2 processes with DDP, a crash in step 300, a restart from the newest checkpoint
    cfg = GPTConfig(vocab=1024, context=64, width=32, layers=2, heads=2, kv_heads=2)
    tc = TrainConfig(steps=640, batch_size=8, accum=2, lr=2.0**-8, warmup=64, decay_frac=0.2, clip=1.0, z_loss=1e-4,
                     fused=True)
    W, EVERY, KEEP, GRACE, EVAL_EVERY = 2, 80, 3, 10, 128
    assert eot == EOT_ID

    torch.manual_seed(0)
    probe = GPT(cfg)
    print(f"2 launch    width {cfg.width}, {cfg.layers} blocks, {probe.num_params():,} parameters, "
          f"{probe.flops_per_token():,} FLOPs per token; DDP on {W} processes, B = b m W = {tc.batch_size // W} x "
          f"{tc.accum} x {W} = {tc.batch_size * tc.accum} sequences of {cfg.context} tokens; {tc.steps} steps, "
          f"warmup {tc.warmup}, decay from step {tc.steps - round(tc.decay_frac * tc.steps)}; a checkpoint every "
          f"{EVERY} steps, the newest {KEEP} kept")
    big = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)   # the series' 124M model
    torch.manual_seed(0)
    full = GPT(big)
    window = torch.from_numpy(data.val[:big.context + 1].astype(np.int64))[None]
    with torch.no_grad():
        first = F.cross_entropy(full(window[:, :-1]).flatten(0, 1), window[0, 1:]).item()
    print(f"            the 124M model at full size: {full.num_params():,} parameters, {full.flops_per_token():,} FLOPs per "
          f"token; at initialisation, loss {first:.2f} on one held-out window of {big.context:,} tokens; ln V = "
          f"{math.log(big.vocab):.2f}, ln V + (0.02 sqrt d)^2 / 2 = {math.log(big.vocab) + 0.02**2 * big.width / 2:.2f}")
    del full
    result, failures = run_with_restarts(W, run, cfg, tc, EVERY, KEEP, GRACE, EVAL_EVERY, faults={(0, 300, 1): "raise"},
                                         loader_class=FaultyLoader)
    with open(os.path.join(run, "metrics.jsonl")) as f:
        records = [json.loads(line) for line in f]
    logged = {}
    for r in records:
        if "loss" in r:
            logged.setdefault(r["attempt"], {})[r["step"]] = r
    latest = {s: r for a in sorted(logged) for s, r in logged[a].items()}   # each step as the finished run took it
    held = {r["step"]: r["held_out"] for r in records if "held_out" in r}
    for attempt, start, e in failures:
        first = e.failures[e.first]
        print(f"{'3' if attempt == 0 else ' '} attempt {attempt} from step {start}: failed in step {first[1]}: {first[2]}")
        if "injected" in first[2]:
            twice = sorted(set(logged[attempt]) & set(logged[attempt + 1]))
            print(f"            steps {twice[0]}-{twice[-1]}, logged by attempts {attempt} and {attempt + 1}, identical bit for bit: "
                  f"{all(logged[attempt][s] == dict(logged[attempt + 1][s], attempt=attempt) for s in twice)}")
        else:
            with open(os.path.join(run, "rollback.json")) as f:
                r = json.load(f)
            print(f"            the alarm, at step {r['alarm']}: {r['first']}; skipped: {r['skip']} micro-batches")
    print(f"  attempt {len(failures)} from step {result['start']}: finished step {tc.steps}; checkpoints kept: "
          + " ".join(os.path.basename(p) for p in checkpoints(os.path.join(run, "checkpoints"))))
    print(f"  loss at step 1 {latest[1]['loss']:.2f}, ln V = {math.log(cfg.vocab):.2f}")
    for s in range(64, tc.steps + 1, 64):
        r = latest[s]
        extra = f"  held-out {held[s]:.3f} bits/byte" if s in held else ""
        print(f"  step {s:3d}  loss {r['loss']:.2f}  grad norm {r['grad_norm']:.2f}  lr {r['lr']:.1e}{extra}")
    print(f"  spike rule, armed after step {2 * tc.warmup}, in the finished run: at most {result['worst'][0]:.2f} times "
          f"the median gradient norm and {result['worst'][1]:.2f} nats from the mean loss")
    final = result["final"]
    print(f"4 held out  whole split, {final['tokens']:,} tokens: {final['loss']:.3f} nats/token, {final['bpb']:.3f} bits/byte")

    # 5. A multiple-choice test from the held-out documents (Module 11), one item planted from a training document
    model = GPT(cfg)
    model.load_state_dict({k: torch.from_numpy(v) for k, v in result["weights"].items()})
    rng = random.Random(0)
    pool = candidates(val_docs, tok)
    by_doc = {}
    for cand in pool:
        by_doc.setdefault(cand["doc"], []).append(cand)
    items = [make_item(cand, pool, rng, tok) for d in sorted(by_doc)
             for cand in rng.sample(by_doc[d], min(3, len(by_doc[d])))]
    planted = make_item(dict(candidates(train_docs[:1], tok)[0], doc=-1), pool, rng, tok)
    queries = [x["text"] + x["endings"][x["gold"]] for x in items + [planted]]
    share, distinct, scanned = contamination(queries, train_docs)
    flagged = np.flatnonzero(share > 0)
    clean = [x for i, x in enumerate(items) if share[i] == 0]
    print(f"5 13-grams  {len(items) + 1} items ({len(items)} from {len(by_doc)} held-out documents, 1 planted): "
          f"{distinct:,} distinct 13-grams against the {scanned:,} of the training split; flagged: "
          + ", ".join(f"item {i + 1}{' (the planted one)' if i == len(items) else ''}, {share[i]:.0%} of its words" for i in flagged))
    counts = multiple_choice(model, clean, eot)
    print(f"6 cloze     {len(clean)} clean items, 4 endings each, chance 0.250")
    for rule, (k, n) in counts.items():
        low, high = wilson(k, n)
        print(f"            {rule:26s} {k / n:.3f}  ({low:.3f}-{high:.3f})")

    # 7. Release (Module 11): safetensors, config.json, tokenizer files and the card, filled from the run's results
    best = max(counts, key=lambda rule: counts[rule][0])
    k, n = counts[best]
    low, high = wilson(k, n)
    card = model_card({
        "name": "Pretraining in Practice, Module 12: the CPU rehearsal", "cfg": cfg, "params": model.num_params(),
        "steps": tc.steps, "batch": tc.batch_size * tc.accum, "lr": tc.lr, "tc": tc,
        "hardware": f"DDP on {W} CPU processes (gloo), float32, {len(failures)} restarts",
        "use": "Teaching: a rehearsal of the 124M recipe, end to end. Not for generating text anyone relies on.",
        "task": "Cloze test from held-out sentences", "items": n, "flagged": len(flagged),
        "held_docs": len(val_docs), "held_tokens": final["tokens"],
        "data": "The first 2,000 documents of one FineWeb-Edu shard, 95% for training",
        "train_docs": len(train_docs), "train_tokens": len(data.train), "seen": tc.steps * tc.batch_size * tc.accum * cfg.context,
        "bpb": final["bpb"], "nats": final["loss"], "rule": best, "acc": k / n, "low": low, "high": high,
        "caveat": "A model of this size is near chance on standard benchmarks; judge it by held-out loss."})
    folder = os.path.join(root, "release")
    export(model, tok, folder, card)
    sizes = {name: os.path.getsize(os.path.join(folder, name)) for name in sorted(os.listdir(folder))}
    print("7 release   " + ", ".join(f"{name} {size:,} bytes" for name, size in sizes.items()))
    fresh, hf_cfg = load_exported(folder)
    with open(os.path.join(folder, "model.safetensors"), "rb") as f:
        weights, _ = read_safetensors(f.read())
    probe = torch.from_numpy(data.val[:8 * cfg.context].astype(np.int64).reshape(8, cfg.context))
    model.eval()
    fresh.eval()
    with torch.no_grad():
        ours = model(probe)
        same_logits = torch.equal(ours, fresh(probe))
    from tokenizers import Tokenizer
    reread = Tokenizer.from_file(os.path.join(folder, "tokenizer.json"))
    print(f"            reloaded from the files: logits identical {same_logits}; as transformers' Llama computes them, "
          f"within 1e-5: {(llama_logits(weights, hf_cfg, probe) - ours).abs().max().item() < 1e-5}; tokenizer ids "
          f"identical on every held-out document: {all(reread.encode(d['text']).ids == tok.encode(d['text']).ids for d in val_docs)}")
    with open(os.path.join(folder, "README.md")) as f:
        print(f.read())
```
```output
1 data      1,903 training documents, 3,818,871 tokens; 97 held out, 162,036 tokens, 402,835 bytes; vocabulary 1,024, end-of-text id 0
            one end-of-text per document: True; held-out token bytes add up to its text: True
2 launch    width 32, 2 blocks, 59,552 parameters, 405,504 FLOPs per token; DDP on 2 processes, B = b m W = 4 x 2 x 2 = 16 sequences of 64 tokens; 640 steps, warmup 64, decay from step 512; a checkpoint every 80 steps, the newest 3 kept
            the 124M model at full size: 123,587,328 parameters, 854,654,976 FLOPs per token; at initialisation, loss 10.95 on one held-out window of 1,024 tokens; ln V = 10.83, ln V + (0.02 sqrt d)^2 / 2 = 10.98
3 attempt 0 from step 0: failed in step 300: RuntimeError: injected fault: uncorrectable ECC error
            steps 241-298, logged by attempts 0 and 1, identical bit for bit: True
  attempt 1 from step 240: failed in step 432: Rollback: step 431 still flagged (gradient norm 4.12 is 5 times the median 0.78): back to step 400
            the alarm, at step 421: gradient norm 29.53 is 38 times the median 0.78; skipped: 64 micro-batches
  attempt 2 from step 400: finished step 640; checkpoints kept: step000480 step000560 step000640
  loss at step 1 6.94, ln V = 6.93
  step  64  loss 6.03  grad norm 0.20  lr 3.9e-03
  step 128  loss 5.62  grad norm 0.40  lr 3.9e-03  held-out 3.226 bits/byte
  step 192  loss 5.38  grad norm 0.63  lr 3.9e-03
  step 256  loss 4.99  grad norm 0.72  lr 3.9e-03  held-out 2.918 bits/byte
  step 320  loss 4.96  grad norm 0.71  lr 3.9e-03
  step 384  loss 4.85  grad norm 0.79  lr 3.9e-03  held-out 2.778 bits/byte
  step 448  loss 4.67  grad norm 0.78  lr 3.9e-03
  step 512  loss 4.60  grad norm 0.81  lr 3.9e-03  held-out 2.690 bits/byte
  step 576  loss 4.65  grad norm 0.83  lr 2.0e-03
  step 640  loss 4.46  grad norm 0.79  lr 3.1e-05  held-out 2.616 bits/byte
  spike rule, armed after step 128, in the finished run: at most 1.74 times the median gradient norm and 0.23 nats from the mean loss
4 held out  whole split, 161,984 tokens: 4.568 nats/token, 2.651 bits/byte
5 13-grams  255 items (254 from 91 held-out documents, 1 planted): 3,310 distinct 13-grams against the 1,512,713 of the training split; flagged: item 255 (the planted one), 95% of its words
6 cloze     254 clean items, 4 endings each, chance 0.250
            sum (acc)                  0.224  (0.177-0.280)
            per token                  0.260  (0.210-0.317)
            per character (acc_norm)   0.315  (0.261-0.374)
            pmi (acc_mutual_info)      0.390  (0.332-0.451)
7 release   README.md 1,740 bytes, config.json 553 bytes, model.safetensors 240,272 bytes, tokenizer.json 53,365 bytes, tokenizer_config.json 181 bytes
            reloaded from the files: logits identical True; as transformers' Llama computes them, within 1e-5: True; tokenizer ids identical on every held-out document: True
---
license: apache-2.0
datasets:
- HuggingFaceFW/fineweb-edu
language:
- en
library_name: transformers
pipeline_tag: text-generation
---
# Pretraining in Practice, Module 12: the CPU rehearsal

## Model details
A Llama-style decoder (RMSNorm, RoPE, SwiGLU, tied embeddings), 2 layers, width 32, 2 heads,
vocabulary 1,024, context 64: 59,552 parameters. Trained with the code of Pretraining in
Practice, Module 12: 640 steps of 16 sequences, AdamW (0.9, 0.95) at a peak rate of 3.91e-03,
warmup-stable-decay, clipping at 1.0, z-loss 0.0001; DDP on 2 CPU processes (gloo), float32, 2 restarts. Licence: Apache 2.0.
## Intended use
Teaching: a rehearsal of the 124M recipe, end to end. Not for generating text anyone relies on.
## Factors
English educational web text only; nothing else was measured.
## Metrics
Held-out bits per byte; accuracy on a 4-way multiple-choice test with a 95% Wilson interval.
## Evaluation data
Cloze test from held-out sentences: 254 items, after removing the 1 that share a 13-gram with the training data.
Held-out text: 97 documents set aside by a hash of their ids, 161,984 tokens.
## Training data
The first 2,000 documents of one FineWeb-Edu shard, 95% for training: 1,903 documents, 3,818,871 tokens; 655,360 tokens seen.
FineWeb-Edu is released under ODC-By 1.0 and is subject to Common Crawl's terms of use.
## Quantitative analyses
Held-out: 2.651 bits per byte (4.568 nats per token). Cloze test from held-out sentences, pmi (acc_mutual_info): 0.390
(0.332-0.451); chance 0.250.
## Ethical considerations
Web text carries the biases of its sources; the model was not tested for them.
## Caveats and recommendations
A model of this size is near chance on standard benchmarks; judge it by held-out loss.
```
:::

The data are Module 2's to the last token: 1,903 training documents and 97 held out, one end-of-text after each, and the held-out tokens' bytes adding up to the text's. The 124M model, built at full size on the CPU, has the 123,587,328 parameters and 854,654,976 FLOPs per token that Module 9 planned with, and starts at 10.95 nats on a window of the rehearsal's own tokens against the 10.98 of the formula; this checks the output scale with valid ids, without testing the GPT-2 tokenizer or guaranteeing the same value on repetitive inputs. The small run starts at 6.94 against $\ln1{,}024=6.93$.

The crash cost what Module 8 says a crash costs: the work since the last checkpoint. Rank 1's error in step 300 ended attempt 0, the supervisor started both ranks again, and attempt 1 resumed from the checkpoint of step 240. Attempt 0's log ends at step 298, one step short of the work it did, because each step's numbers are read during the next. The logged loss, gradient norm and learning rate match exactly over the 58 shared steps. This compares records, without checking every parameter. In this experiment the checkpoint held the weights, Adam's moments, the step and the loader's two integers, and with two ranks each gradient is the sum of two numbers, the same in either order, which is why this run needed no discarded pass after a restart, where Module 8's four ranks did. Rerun on four ranks, the replayed steps no longer match bit for bit; rerun on two with six other seeds, they match every time.

The data bug tripped the rule as Module 10's did. At step 421 the gradient norm jumped to 29.53, 38 times its median, and the alarm opened; ten steps later, still on zeros, it was 5 times the median, and the watch rolled the run back. No checkpoint had been saved during the alarm, so the newest before it was step 400's, and the 64 micro-batches drawn since, those of steps 401 to 432, were skipped. Attempt 2 resumed there and finished without an alarm, its healthy steps at most 1.74 times the median gradient norm and 0.23 nats from the mean loss, well inside the rule's factor of 4 and band of 0.5. With six other seeds the alarm opened at step 421 every time, at 34 to 58 times the median, the run went back to step 400 and skipped the same 64 micro-batches, and the healthy steps stayed within 2.37 times the median and 0.30 nats. On the first 256 held-out windows, bits per byte fell from 3.226 at step 128 to 2.690 at step 512, where the decay starts, and to 2.616 at step 640: the decay's 128 steps gained 0.074, about as much as the 128 steps at the peak rate before them, 0.088, but comparing consecutive phases does not isolate the effect of the decay. For that use the matched branches in Module 10. Six other seeds gave 0.062 to 0.085 for the decay and 0.060 to 0.095 for the steps before it. On all 2,531 complete held-out windows (161,984 targets from 162,036 tokens) the finished model scores 4.568 nats per token, 2.651 bits per byte.

The evaluation repeats Module 11's findings on this model. The 13-gram check caught the planted item and nothing else (with other seeds for the items it also flags the medical disclaimer that Module 11 found on held-out and training pages alike). On the 254 clean items PMI scores best, 0.390, with an interval of 0.332 to 0.451 well above chance; per character's, 0.261 to 0.374, clears chance only just, and per token's, around 0.260, includes it. Rerun with six other seeds, PMI was again the best rule, at 0.374 to 0.419, and the only one whose interval cleared chance every time; per character and per token each cleared it twice. That is a reminder for the 124M run, whose HellaSwag score near 30% will sit only a few points above chance: the rule must be fixed before the run, as llm.c's is, and the interval reported with it. The export reloads with identical logits, Hugging Face's way of computing a Llama agrees to within $10^{-5}$, the tokenizer file gives the same ids, and the card prints every number from the run's own results: 655,360 tokens seen, 2.651 bits per byte, PMI's 0.390 with its interval, and the one item removed.

These are exploratory results. The same questions were used to select and report the winning rule. As in Module 11, a macOS replay got one fewer PMI answer correct, 98 of 254 (0.386, Wilson interval 0.328 to 0.447), with the same printed held-out loss.

::: example Reading the rehearsal
With $m=2$, step $s$ draws micro-batches $2(s-1)$ and $2s-1$, so micro-batches 840 to 863 are steps 421 to 432, and the rollback skipped $(432-400)\times2=64$ of them. The alarm's gradient norm was $29.53/0.78\approx38$ times the median and the last flagged step's $4.12/0.78\approx5$ times. The run computed steps 1 to 299, 241 to 432 and 401 to 640: 731 steps for 640, 59 lost to the crash and 32 to the rollback, 14.2% more than an uneventful run. The retained updates used $640\times16\times64=655{,}360$ target tokens. Including discarded updates, the completed steps processed $731\times1{,}024=748{,}544$ targets. PMI's 0.390 is 99 of 254 items. The safetensors file holds $4\times59{,}552$ bytes of weights after a 2,056-byte header and its 8-byte length: 240,272 bytes.
```check
same(2*(421 - 1), 840)
same(2*432 - 1, 863)
same((432 - 400)*2, 64)
rounds(Rational(2953, 78), "38")
rounds(Rational(412, 78), "5")
same(299 + (432 - 240) + (640 - 400), 731)
same(299 - 240, 59)
same(432 - 400, 32)
same(640 + 59 + 32, 731)
rounds(Rational(731 - 640, 640)*100, "14.2")
same(640*16*64, 655360)
same(4*2*2, 16)
same(round(Rational(390, 1000)*254), 99)
rounds(Rational(99, 254), "0.390")
same(8 + 2056 + 4*59552, 240272)
same(298 - 241 + 1, 58)
rounds(Float("2.690") - Float("2.616"), "0.074")
rounds(Float("2.778") - Float("2.690"), "0.088")
rounds(log(1024), "6.93")
rounds(log(50304) + Rational(4, 10000)*768/2, "10.98")
```
:::

## Elsewhere on this site {#elsewhere}

[Foundation Models, Module 20](../llm/module_20_EN.html#stages) follows large runs through their stages, [chooses their data with small runs](../llm/module_20_EN.html#ablations) and [keeps them alive](../llm/module_20_EN.html#operations); [Module 13](../llm/module_13_EN.html#scoring) scores a model's answers and [puts intervals on them](../llm/module_13_EN.html#sure); [Module 11](../llm/module_11_EN.html#schedules) explains the schedules whose curves differ mid-run; [Module 12](../llm/module_12_EN.html#spikes) explains the spikes the rule watches for; [Module 8](../llm/module_08_EN.html#contamination) explains contamination. [AI Module 8](../ai/module_08_EN.html#s13) runs a small pretraining job on one GPU, [operates a long run](../ai/module_08_EN.html#s11) and [evaluates during it](../ai/module_08_EN.html#s12), and [its Lab 2](../ai/module_08_EN.html#lab2) pretrains a small GPT on TinyStories. [Systems for AI, Module 6](../ai-systems/module_06_EN.html#mfu) computes MFU from a step time, the number the run-day check reads. [GPU Kernels with Triton, Module 6](../triton/module_06_EN.html#logits) reconciles the eager loss's $22V$ bytes per token tensor by tensor and, in place of compiling the loss, writes a kernel that computes the loss, the z-loss and their gradient in one pass, then [chunks the output layer with it](../triton/module_06_EN.html#chunked) so that only 103 MB of logits exist at a time instead of 6.59 GB. [Its capstone, Module 12](../triton/module_12_EN.html#speed), puts that kernel and kernels for RMSNorm, SwiGLU and attention into this model behind one switch and accounts for a step on an H100's roofline: 220 ms eager, 86 ms compiled and 98 ms with the kernels as written, which gain mainly memory, the compiled loss's 14.8 GB down to 0.36 GB per micro-batch. In this series, [Module 2](module_02_EN.html#loader) made the data and the resumable loader, [Module 3](module_03_EN.html#measure) the fast step and the FLOP count, [Module 4](module_04_EN.html#run) the recipe, [Module 5](module_05_EN.html#ddp) data parallelism, [Module 6](module_06_EN.html#dcp) the distributed checkpoints, [Module 8](module_08_EN.html#alive) the restarts and the flight recorder, [Module 9](module_09_EN.html#schedule) the plan, [Module 10](module_10_EN.html#spikes) the watch and the rollback, and [Module 11](module_11_EN.html#release) the evaluation and the release that this lesson runs end to end.

## Exercises {#exercises}

:::: exercise Reading a smoke test {#ex-12-1} ★
A smoke test of the recipe logs a first loss of 10.97, a median of 0.205 s per step over steps 10 to 100, and a peak of 52.3 GB per GPU, and writes its checkpoint at step 100. Which of the run-day checks pass? What are the tokens per second per GPU and the MFU, how long would the 19,073 steps take at this speed, and what would their GPU-hours cost against Module 9's budget of USD 19? What do you look at first?
::: solution
The first loss is near 10.98, and 52.3 GB is under 72 GB: both pass, and the save succeeded. Checkpoint integrity and resume still need testing. The speed does not. A step of 524,288 tokens in 0.205 s on 8 GPUs is 319,688 tokens a second per GPU, and at 854,654,976 FLOPs per token, 27.6% of 989 TFLOP/s, under Module 9's floor of 32%. The 19,073 steps would take about 3,910 s if this median represents sustained performance, 65.2 minutes, 8.69 GPU-hours and USD 21.7 for the training alone, more than the USD 19 budget. Look first at what Module 3 lists: whether the step was compiled (`TORCH_LOGS=graph_breaks,recompiles` reports graph breaks and recompilations), where the memory points too, 52.3 GB being near the eager count's 51.7 GB and far from the compiled count's 38.8 GB; whether AdamW is fused, and whether anything reads a tensor every step besides the watch's one late read; then profile a few steps with Module 3's harness.
```check
rounds(Rational(524288, 8)/Rational(205, 1000), "319688")
mfu1_ = Rational(524288, 8)/Rational(205, 1000)*f12_/(989*10**12)
rounds(mfu1_*100, "27.6")
holds(mfu1_ < Rational(32, 100))
rounds(19073*Rational(205, 1000), "3910")
rounds(19073*Rational(205, 1000)/60, "65.2")
rounds(19073*Rational(205, 1000)*8/3600, "8.69")
rounds(19073*Rational(205, 1000)*8/3600*Rational(5, 2), "21.7")
holds(19073*Rational(205, 1000)*8/3600*Rational(5, 2) > 19)
holds(Float("52.3") < 72)
holds(abs(Float("52.3") - Float("51.7")) < abs(Float("52.3") - Float("38.8")))
```
:::
::::

:::: exercise Nats per token and bits per byte {#ex-12-2} ★★
build-nanogpt's notebook draws OpenAI's GPT-2 small at 3.2924 nats per token on its FineWeb-Edu validation shard. (a) Using the sample's 4.626 bytes of text per GPT-2 token, what is that in bits per byte? (b) llm.c's run ended 0.1528 nats per token below the same checkpoint on FineWeb. If the recipe's run ended as far below it on FineWeb-Edu, what would its card report in nats per token and in bits per byte? (c) Why can neither number be set beside the rehearsal's 2.651 bits per byte, and why is (a) only an estimate?
::: solution
(a) A token of 4.626 bytes at 3.2924 nats is $3.2924/(\ln2\times4.626)\approx1.027$ bits per byte. (b) $3.2924-0.1528=3.1396$ nats per token, or 0.979 bits per byte. (c) Bits per byte puts results in a common unit, but comparability also requires the same text, boundaries and scoring protocol: the rehearsal's model has 59,552 parameters and saw 655,360 tokens, and its held-out text is 97 documents of the sample, not the validation shard. And 4.626 bytes per token is the sample's ratio, 2,000 documents of one shard; the validation shard's own ratio, which any run can count with `token_bytes`, gives the exact conversion. The same caution applies to (b): the gap between a reproduction and GPT-2's checkpoint depends on the data, since GPT-2 was trained on WebText, which neither FineWeb nor FineWeb-Edu is.
```check
bpt12_ = Rational(9985877, 2158735)
rounds(Float("3.2924")/(log(2)*bpt12_), "1.027")
rounds(Float("3.2924") - Float("0.152758"), "3.1396")
rounds((Float("3.2924") - Float("0.152758"))/(log(2)*bpt12_), "0.979")
```
:::
::::

:::: exercise Has the run beaten GPT-2? {#ex-12-3} ★★★
Suppose the 124M run scores 3,064 of HellaSwag's 10,042 validation items by llm.c's rule, where GPT-2 small scores 2,967. (a) Give both 95% Wilson intervals. Do they overlap? (b) Treating the two scores as independent samples, what is the $z$ of the difference? (c) Scored on the same items, the run is right where GPT-2 is wrong on 1,290 items, and wrong where GPT-2 is right on 1,193. What does McNemar's test, $z=(n_{10}-n_{01})/\sqrt{n_{10}+n_{01}}$, give? (d) What may the card claim? (These counts are invented for the exercise.)
::: solution
(a) 3,064 of 10,042 is 30.51%, with a Wilson interval of 29.62% to 31.42%; 2,967 is 29.55%, from 28.66% to 30.45%. They overlap. (b) The difference, 0.97 points, over its standard error as independent samples, $\sqrt{p_1q_1/n+p_2q_2/n}$, is $z\approx1.49$. (c) The difference in right answers is $1{,}290-1{,}193=97$, the same 97 items as $3{,}064-2{,}967$, but only the 2,483 discordant correctness pairs enter the uncorrected McNemar statistic: $z=97/\sqrt{2{,}483}\approx1.95$, just under 1.96, a two-sided normal-approximation $p$ of about 0.0516. Pairing increased $z$ by about 31% here because the correctness indicators were positively associated ([Foundation Models, Module 13](../llm/module_13_EN.html#sure)). (d) Report the observed 30.5% (29.6% to 31.4%) against 29.55% and the 0.97-point difference. At a two-sided 5% level the test establishes neither superiority nor equivalence. Save item ids and correctness for both models before aggregating. The current script stores totals, which alone cannot recover the paired counts. Report results on the same unflagged subset too.
```check
def wil12_(k0_, n0_, z0_=Rational(196, 100)):
    c0_ = (Rational(k0_, n0_) + z0_**2/(2*n0_))/(1 + z0_**2/n0_)
    h0_ = z0_*sqrt(Rational(k0_, n0_)*(1 - Rational(k0_, n0_))/n0_ + z0_**2/(4*n0_**2))/(1 + z0_**2/n0_)
    return c0_ - h0_, c0_ + h0_
rounds(Rational(3064, 10042)*100, "30.51")
rounds(wil12_(3064, 10042)[0]*100, "29.62")
rounds(wil12_(3064, 10042)[1]*100, "31.42")
rounds(Rational(2967, 10042)*100, "29.55")
rounds(wil12_(2967, 10042)[0]*100, "28.66")
rounds(wil12_(2967, 10042)[1]*100, "30.45")
holds(wil12_(3064, 10042)[0] < wil12_(2967, 10042)[1])
rounds(Rational(3064 - 2967, 10042)*100, "0.97")
p1_, p2_ = Rational(3064, 10042), Rational(2967, 10042)
z1_ = (p1_ - p2_)/sqrt(p1_*(1 - p1_)/10042 + p2_*(1 - p2_)/10042)
rounds(z1_, "1.49")
same(1290 - 1193, 3064 - 2967)
same(1290 + 1193, 2483)
z2_ = Rational(97)/sqrt(2483)
rounds(z2_, "1.95")
holds(z2_ < Rational(196, 100))
rounds(erfc(z2_/sqrt(2)), "0.05")
rounds(z2_/z1_, "1.3")
rounds(Rational(3064, 10042)*100, "30.5")
rounds(wil12_(3064, 10042)[0]*100, "29.6")
rounds(wil12_(3064, 10042)[1]*100, "31.4")
```
:::
::::

## Check yourself {#quiz}

```quiz
? A smoke test of the recipe logs 10.98 at step 1. What does that say?
- [ ] The model has already learned something about the data
- [x] It is what a correctly built model should give before training: $\ln V=10.83$ plus half the variance of logits with spread $0.02\sqrt{768}\approx0.554$
- [ ] The learning rate is too low
> The compute block's 124M model starts at 10.95 on one held-out window, and llm.c's GPT-2 log at 11.0092. A first loss of 7 or 15 would point at the data or the model's build.

? Why does the training script usually read each step's loss and gradient norm one step late?
- [ ] To smooth the logged curve
- [x] Staging the two scalars before the next step and waiting on their event later can overlap the copy with other work
- [ ] Because the loss is only all-reduced every other step
> The host must wait for the copy before reading the pinned buffer. The GPU script checks the current step before saving a checkpoint and before release.

? llm.c's run ended at 3.2722 nats per token on FineWeb, and a run of the recipe ends at 3.25 on its FineWeb-Edu held-out split. Has the recipe beaten llm.c?
- [ ] Yes, by 0.02 nats per token
- [x] The numbers do not compare: OpenAI's GPT-2 checkpoint itself scores 0.13 lower on FineWeb-Edu than on FineWeb
- [ ] Only if both are converted to bits per byte
> Compare on the same tokens: score GPT-2's checkpoint on the recipe's own held-out split and set the run beside it. Bits per byte gives a common unit but cannot correct for different data.
```
