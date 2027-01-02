---
title: Running and steering it
part: 3
minutes: 90
needs: This series' Modules 2, 4 and 9; [Foundation Models Modules 12](../llm/module_12_EN.html) and [20](../llm/module_20_EN.html)
lead: Launch the planned run and keep it on course, from what to log and how to catch and roll back a spike to the changes made in flight, a batch-size ramp, a new mixture, an anneal and a checkpoint average.
goals:
  - Log the numbers that steer a run, each data source's loss, the gradient norm, the update ratio, the largest attention logit and the output's log Z, and say what each one points at and what it costs to log
  - Catch a spike with a stated rule, roll back to the last good checkpoint and skip the offending data; in the compute block a shard of zeros drives the gradient norm to 27 times its median while the loss falls, and the rollback costs 21 of the run's 640 steps
  - Change a run in flight and finish it with a decay, a short annealing test of a data candidate and an average of checkpoints, and say what each showed on the CPU run
---

A plan is a forecast and a run is the weather. Module 9 planned the 124M and 1B runs down to their checkpoints and evaluations; once launched, most of their steps are uneventful, and the work of the people running them is to notice the few that are not, within minutes, and to act on a plan made before launch. [Foundation Models, Module 12](../llm/module_12_EN.html#spikes) explains why a loss spikes and what clipping, the z-loss and QK-norm each bound, and [Module 20](../llm/module_20_EN.html#stages) follows a run through its stages, chooses data with short anneals and averages checkpoints. This lesson is the engineering of both: which numbers to log and what each costs, a rule that turns them into an alarm, the rollback that answers it, and the changes a team makes on purpose while the run goes on. Module 8 kept the job alive; this lesson keeps the model on course. The compute block runs Module 4's model on a mixture of two sources cut from the sample, injects a data bug that its rule catches, rolls the run back past the bad data, and finishes it three ways before averaging its checkpoints.

## What to watch {#watch}

Module 4 logged three numbers at every step: the loss, the gradient norm and the update ratio. A run that will be steered logs a few more, each because it points at a different fault. Module 8's job metrics, the step time, the time spent waiting for data, tokens per second, MFU and memory, say whether the machines are working; these say whether the model is.

- **Loss per source.** A mixture's batch averages the loss over every source in it, which hides where a change came from. If the step retains each sequence's loss, grouping by source takes only a small reduction on one rank. If one source changes alone, inspect its data first. The held-out loss per source, on fixed windows (Module 2) every few hundred steps, is what the run is judged by; Module 9's 124M plan scores held-out text every 250 steps.
- **Gradient norm**, measured before clipping. It drifts slowly over a run; a jump within a step or two goes with a spike. In the OLMo team's runs before OLMo 2, spikes in the gradient norm often came before spikes in the loss (Team OLMo and others, 2024).
- **Update ratio**, $\lVert\Delta\theta\rVert/\lVert\theta\rVert$ (Module 4), per layer in a large run. Its scale depends on Adam's moment estimates and the learning rate. A sudden drop at a fixed rate calls for a closer look at that layer. [Wortsman and others (2023)](https://arxiv.org/abs/2309.14322) found the gradient's root mean square falling towards Adam's $\epsilon=10^{-8}$ in their largest models, where the updates shrink; lowering $\epsilon$ to $10^{-15}$ helped a 4.8-billion-parameter model.
- **Largest attention logit**, $\max q\cdot k/\sqrt{d_h}$ over heads and positions. A large gap between the top two scores in a row can make its softmax nearly one-hot ([Foundation Models, Module 12](../llm/module_12_EN.html#spikes)). Wortsman and others report it for the first layer, where they typically saw the largest values; forcing it to a fixed size in a 10-million-parameter model, they saw the loss deteriorate once that size reached about 1,000 and, at 10,000, end worse than a bigram model. QK-norm bounds it.
- **Mean log Z** of the output softmax, a summary of the per-token values whose squares the z-loss penalises. Opposite signs can cancel in this mean. Wortsman and others found the output logits diverging late in training in models without weight decay, at any size, and a z-loss of $10^{-4}$ preventing it.
- **Throughput.** Tokens per second and MFU (Module 3) belong to Module 8's job metrics, but they are also how a slow node shows: every rank of a synchronous job waits for the slowest. Llama 3 405B ran at 38–43% MFU, and its team saw throughput vary by 1–2% with the time of day, as the midday heat lowered the GPUs' clocks; one straggler, they found, can slow thousands of GPUs (Grattafiori and others, 2024). Timings change from run to run, so this lesson's checked output prints none.

Not every number is free. The loss per source and the mean log Z come from tensors the step already holds. The update ratio needs a copy of the weights before the step, and the largest attention logit needs the scores. A fused kernel can avoid materialising the full score matrix in GPU memory, so our code recomputes it for the log. The examples below are integration sketches. Only rank 0 should open the shared log, and all ranks must agree on the alarm. Sample the update ratio and attention maximum periodically. TorchTitan's metrics processor (commit of 23 December 2026) logs every `log_freq` steps, 10 by default: the loss averaged over all tokens and its maximum over data-parallel ranks, the gradient norm, tokens per second, TFLOP/s and MFU, the time spent loading data and the memory, and it sends them to TensorBoard, Weights & Biases or MLflow. The per-source losses, update ratios and logit statistics are what a team adds.

```python norun
# TorchTitan's own metrics, as its METRICS.md configures them (commit of 23 December 2026)
from torchtitan.observability.metrics import MetricsProcessor, TensorBoardLogger, WandBLogger
metrics = MetricsProcessor.Config(log_freq=10, loggers=[TensorBoardLogger.Config(), WandBLogger.Config()])

# This lesson's statistics, one JSON line per step from rank 0, appended so that a resumed run continues the
# same file; TensorBoard, W&B or MLflow can be fed the same records
log = open(os.path.join(run_dir, "metrics.jsonl"), "a") if rank == 0 else None
for step in range(start, tc.steps):
    stats = train_step(model, opt, loader, tc, step, measure=(step + 1) % 10 == 0)   # the costly ones every 10
    # on 8 ranks a 384 + 128 batch gives ranks 0-5 only web windows and ranks 6-7 only edu: all-reduce each source's
    # summed loss and count (one tensor of 2 x sources) inside train_step before dividing, or rank 0 logs web alone
    stats["batch"] = loader.index - 1                    # the batch, which the loader can draw again by index
    if (step + 1) % 250 == 0:                            # held-out loss per source (Module 9's schedule)
        stats["held_out"] = {name: evaluate(model, val[name], token_bytes, T)["bpb"] for name in val}
    if rank == 0:
        log.write(json.dumps(stats) + "\n")
        log.flush()
    if reason := rule.check(stats):                      # the rule below; an alert carries the reason
        alert(step + 1, reason, stats["sources"])        # and each source's loss (Module 8's alerts)
```

::: example What the extra numbers cost, and what seven deviations mean
For one sequence of the 124M model, the attention scores take $2LT^2d=19{,}327{,}352{,}832$ FLOPs, $1.93\times10^{10}$, against $fT=854{,}654{,}976\times1{,}024\approx8.75\times10^{11}$ to train on it: 2.2%. Computed for one sequence of each logged step's 512, they cost 0.0043% of the step's FLOPs. The small CPU example below recomputes scores for every sequence in a watched batch. The update ratio's copy of the weights takes 4 bytes per parameter, 494 MB for the whole model, or 61.8 MB per GPU when FSDP2 shards it over eight. OLMo 2 counts spikes with a **spike score**, the percentage of values at least seven standard deviations from the rolling average of the previous 1,000. For a Gaussian with known mean and standard deviation this two-sided tail has probability $\operatorname{erfc}(7/\sqrt2)\approx2.56\times10^{-12}$, about once in $3.9\times10^{11}$ values. [OLMo 2](https://arxiv.org/pdf/2501.00656) measured a gradient-norm score of 0.40 with the old initialisation in a stress test, 4 values per 1,000. The Gaussian calculation is a comparison only. Training statistics can drift and the rolling baseline is estimated.
```check
L10_, T10_, d10_ = 12, 1024, 768
same(2*L10_*T10_**2*d10_, 19327352832)
rounds(Float(19327352832)/10**10, "1.93")
same(854654976*1024, 875166695424)
rounds(Float(875166695424)/10**11, "8.75")
rounds(Rational(19327352832, 875166695424)*100, "2.2")
rounds(Rational(19327352832, 512*875166695424)*100, "0.0043")
same(123587328*4, 494349312)
rounds(Rational(494349312, 10**6), "494")
rounds(Rational(494349312, 8*10**6), "61.8")
p7_ = erfc(7/sqrt(2))
rounds(p7_*10**12, "2.56")
rounds(1/p7_/10**11, "3.9")
same(Rational(40, 100)/100*1000, 4)
```
:::

## When a number jumps {#spikes}

A number jumps. Four questions, in order, decide what to do, and each is cheaper to answer than acting wrongly.

**Is the arithmetic right?** Six of Llama 3's 419 unexpected interruptions in 54 days involved silent data corruption ([Foundation Models, Module 20](../llm/module_20_EN.html#operations)). Megatron-LM's experimental [rerun state machine](https://github.com/NVIDIA/Megatron-LM/blob/main/megatron/core/rerun_state_machine.py) can investigate suspect results. In addition to NaN and infinity checks, `check_for_spiky_loss` can flag losses at least `spiky_loss_factor` times the maximum of an initial sample, for example a factor of 10 and 100 initial losses. With deterministic replay enabled, retry on the same GPU, then compare on another GPU if the anomaly persists. A mismatch on the same device suggests a transient problem, a repeatable device-specific result suggests hardware trouble, and agreement suggests checking the data and model. Rule out nondeterministic kernels and changes to the replay state before diagnosing hardware. A tenfold threshold alone will miss the spike below.

**Is it the data?** The loss per source answers first. Then the batch itself: a loader whose batches are a function of their position can draw any logged batch again, and one sequence's gradient norm, computed from the weights before the step, shows which window drove it. OLMo 2's team found long repeated n-grams in many batches where spikes occurred, such as a number repeated over and over, though not deterministically: the same sequence spiked in one data order and not in another, and in a larger model and not a smaller one. It now removes documents in which an n-gram of 1 to 13 tokens repeats 32 or more times consecutively, and its trainer also masks such sequences from the loss as it loads them.

**Does it recover?** Most spikes pass within some steps; [Foundation Models, Module 12](../llm/module_12_EN.html#spikes)'s toy spike took about 80. A policy waits a **grace period** and acts only if the numbers have not come back by its end.

**If not, roll back.** [PaLM 540B](https://arxiv.org/pdf/2204.02311) spiked about 20 times despite clipping. Each time its team restarted from a checkpoint about 100 steps before the spike and skipped 200 to 500 batches, which covered the batches seen before and during it, and the spike did not return; trained on from an earlier checkpoint, the same batches caused no spike, so a spike needed both those batches and that state of the model (Chowdhery and others, 2022). OPT-175B's team, facing divergences, lowered the learning rate and restarted from an earlier checkpoint, lowered the clipping threshold from 1.0 to 0.3 early in training, and chose restart points where its dynamic loss scale was still healthy and the last layer's activation norms were falling, not growing; its logbook of the run is published with the paper (Zhang and others, 2022). Changes to the model itself, the z-loss and QK-norm, which OLMo 2 adopted, and a longer warmup, are for the next run ([Foundation Models, Module 12](../llm/module_12_EN.html#spikes)). Recent recipes need rollbacks rarely: Llama 3 405B saw few spikes and no divergence that needed intervening (Grattafiori and others, 2024).

A rollback works only if the run was built for it before launch. Checkpoints are kept further back than the last, since a spike can begin before the save that precedes its alarm; Module 9's plans keep three. None is saved while an alarm is open, or a damaged state becomes a rollback point. The loader's position is in the checkpoint (Module 2), and each batch is a function of that position, so that with the same data, random state and deterministic operations the replayed steps repeat the first attempt exactly and "skip 500 batches" names definite data. PaLM made each batch a function of the step number alone and its framework bitwise deterministic, so a restart from any checkpoint repeats the original run. The compute block's `MixtureLoader` does the same at small scale: batch $i$ comes from a generator seeded with the run's seed and $i$, its position is $i$, skipping is moving $i$, and a **data guard** rejects batches that fail a check. The rule's own baseline comes from the metrics log.

A slow node needs no rollback: the model is fine and only the clock suffers. Module 8 finds the straggler from when each rank arrives at its collectives, as the flight recorder timestamps them; Megatron-LM's `StragglerDetector` times each rank's own work with CUDA events and reports the ranks of highest and lowest estimated throughput. The node is drained and the job restarts from its last checkpoint.

The compute block flags step $t$ if **either** condition holds. Let $I_t$ index the last 50 unflagged steps.
$$
\begin{aligned}
g_t&>4\operatorname{median}_{i\in I_t}g_i,\\
\lvert\ell_t-\bar\ell\rvert&>0.5,
\end{aligned}
$$
with $g$ the gradient norm, $\ell$ the loss in nats and $\bar\ell$ the mean over the same 50 steps, which leave out flagged steps. It is armed after step 128, twice the warmup, since the loss falls too fast before then for a mean of 50 steps to describe it. After an alarm the run trains a grace period of 10 more steps; if the rule still flags the last of them, the run goes back to the newest checkpoint saved before the alarm. The thresholds are set above what the healthy steps do, which the block reports, with room to spare.

::: example PaLM's rollbacks, counted
About 20 rollbacks of about 100 steps each retrained some 2,000 steps, 0.78% of PaLM 540B's 255,000. Skipping 500 batches late in training, when a batch held 2,048 sequences of 2,048 tokens, passed over 2.1 billion tokens, 0.27% of the 780 billion the run trained on. Some skipped batches may have been processed on the discarded branch. The resumed trajectory omits them and still takes 255,000 steps.
```check
same(20*100, 2000)
rounds(Rational(2000, 255000)*100, "0.78")
same(2048*2048, 4194304)
rounds(Rational(500*4194304, 10**9), "2.1")
rounds(Rational(500*4194304, 780*10**9)*100, "0.27")
```
:::

## Changing a run in flight {#midrun}

Some changes are made on purpose: the batch grows, the mixture shifts, the learning rate decays on a new mixture, and the released weights are an average. Each is a change to a number that the checkpoint must hold, so that a restart after it continues the changed run and not the original one.

A **batch-size ramp** starts with a small global batch and grows it. The [Llama 3 report](https://arxiv.org/pdf/2407.21783) says the 405B run started with batches of 4 million tokens in sequences of 4,096, doubled both after 252 million tokens to 8 million tokens in sequences of 8,192, and doubled the batch again to 16 million tokens after 2.87 trillion; its team chose the small early batch for stability and the large one for efficiency (Grattafiori and others, 2024). PaLM 540B ran 512 sequences of 2,048 tokens until step 50,000, 1,024 until step 115,000 and 2,048 until its last step, 255,000, because small batches learn more per token early and large ones give better gradient estimates late and can enlarge matrix products if the local micro-batch grows ([Foundation Models, Module 11](../llm/module_11_EN.html#batch)). With $B=b\,m\,W$, a ramp usually raises $m$, the micro-batches per step, keeping the local micro-batch and sequence length fixed to control peak memory. A schedule written in steps then shifts in tokens: the warmup covers fewer tokens and a decay over the last 20% of the steps covers more than 20% of the data, so use a token-based schedule to preserve the intended shares (Exercise 10.2).

**Mixture changes** move weight between sources. Llama 3's team raised the share of non-English text and of mathematics during pretraining, added more recent web data late in the run, and lowered the weight of subsets later found to be of lower quality. In the compute block's loader a mixture is the number of windows drawn from each source per batch, its `counts`, saved with the loader's position. Log the counts to verify the change at once. Held-out loss per source then shows which sources benefited.

**Annealing** decays the learning rate while the mixture shifts towards high-quality and target-domain sources; [Foundation Models, Module 20](../llm/module_20_EN.html#stages) gives the evidence and the recipes. [Section 3.4.3 of the Llama 3 report](https://arxiv.org/pdf/2407.21783) says the 405B model used a final linear decay to zero over 40 million tokens while upsampling very high quality sources. OLMo 2 7B ran its mid-training on 50 billion tokens of a new mixture, three times with different data orders. In code, an anneal is a WSD decay with new counts set at its first step.

**Annealing tests** judge a candidate source before it goes into a run. Llama 3's team took a Llama 3 8B model halfway through training and annealed its learning rate linearly to zero over 40 billion tokens, with the candidate at 30% of the mixture. OLMo 2's **microanneals** mix a candidate half and half with web text and decay the learning rate at the pace suited to that small budget; its 19 microanneals, 130 billion tokens in all, cost less than its three 50-billion-token mid-training runs. Some said no: TinyGSM, mathematics problems with answers written as code, lowered the score on a 200-question sample of GSM8K from 28.5 to 25.0, while the same problems rewritten as prose raised it to 65.5 (Team OLMo and others, 2024). [Table 12](https://arxiv.org/pdf/2501.00656) also shows different token budgets, 3.17B versus 6.40B, so the score difference cannot isolate the effect of wording. The compute block runs a test of its own.

**Checkpoint averaging** releases the mean of several checkpoints' weights. Llama 3 averaged checkpoints from its annealing phase, and OLMo 2 averaged its three mid-training runs, which it calls souping. Sanyal and others (2023) averaged the latest five checkpoints, spaced apart, and found the gain larger at high learning rates; Hägele and others (2024) found that averaging along a constant-rate run improved a 210-million-parameter model markedly but did not reach the loss of a real decay. Averaging needs only saved weights, offline, or a moving average kept as the run goes: DeepSeek-V3 kept one in CPU memory, updated after every step, to estimate early how the model would perform after the decay (DeepSeek-AI, 2024).

```python norun
# Module 9's 124M plan (19,073 steps of 512 x 1,024 tokens, Module 4's recipe) with this lesson's watch and finish
sources = {name: np.memmap(f"data/{name}-train.bin", dtype=np.uint16, mode="r") for name in ("web", "edu")}
loader = MixtureLoader(sources, {"web": 384, "edu": 128}, context=1024, seed=1, rank=rank, world_size=8)
rule = SpikeRule(window=50, factor=4.0, band=0.5, after=2 * 715)   # armed after twice the warmup
CHECKPOINT_EVERY, KEEP, GRACE = 1000, 3, 100                       # no full checkpoint while an alarm is open
DECAY_START = 15_258                                               # wsd decays over the last 3,815 steps (Module 4)
ANNEAL = {"web": 256, "edu": 256}                                  # only if an annealing test says so
if step == DECAY_START:
    loader.counts = dict(ANNEAL)                                   # saved with the loader's position

# Averaging offline: the mean of the last k saved weights, as Llama 3 averaged checkpoints of its anneal
state = average([torch.load(path, weights_only=True)["model"] for path in last_k_paths])
# ... or online, an exponential moving average in host memory over roughly the last 1,000 steps (PyTorch 2.16)
from torch.optim.swa_utils import AveragedModel, get_ema_multi_avg_fn
ema = AveragedModel(model, device="cpu", multi_avg_fn=get_ema_multi_avg_fn(0.99))   # an unsharded model
if (step + 1) % 10 == 0:
    ema.update_parameters(model)   # the first call copies the weights, later ones blend them in
```

::: example PaLM's batch schedule in steps and tokens
PaLM 540B's first stage, 50,000 steps of 512 sequences of 2,048 tokens, trained on 52.4 billion tokens; the second, 65,000 steps of 1,024 sequences, on 136.3 billion; the third, 140,000 steps of 2,048, on 587.2 billion: 776 billion in all, the paper's 780 billion to within its rounded step counts. The first stage took 19.6% of the steps and 6.8% of the tokens. Llama 3 405B's first stage was shorter still: 252 million tokens at 4 million a step is 63 steps, inside its 8,000-step warmup. Treat this as arithmetic on the report's rounded figures. The printed final 40 million at 16 million per step would cover only 2.5 steps, so verify actual schedule boundaries before copying them.
```check
s1_, s2_, s3_ = 50000*512*2048, 65000*1024*2048, 140000*2048*2048
same(115000 - 50000, 65000)
same(255000 - 115000, 140000)
rounds(Float(s1_)/10**9, "52.4")
rounds(Float(s2_)/10**9, "136.3")
rounds(Float(s3_)/10**9, "587.2")
rounds(Float(s1_ + s2_ + s3_)/10**9, "776")
rounds(Rational(50000, 255000)*100, "19.6")
rounds(Rational(s1_, s1_ + s2_ + s3_)*100, "6.8")
same(Rational(252, 4), 63)
holds(63 < 8000)
```
:::

::: compute A spike, a rollback and three finishes
Module 4's width-32 model and recipe (vocabulary 1,024, context 64, two blocks; 640 steps at a peak rate of $2^{-8}$ after 64 steps of warmup, WSD decaying from step 512, clipping at 1, a z-loss of $10^{-4}$), now on two sources cut from the sample by FineWeb-Edu's classifier score: **web**, the documents scoring below 3.5, and **edu**, those scoring 3.5 or more, the pages the classifier rounds to 4 or 5. Each batch holds 12 web and 4 edu windows. The block copies the core's data, model and training code with five changes marked "Module 10": `prepare_sources` and `Sources` replace `prepare_data` and `Data` and cut each split into the two sources; `MixtureLoader` replaces `Loader`; `Attention` records its largest logit when watched; `lm_loss` also returns each sequence's loss and the mean log Z; and `train_step` returns each source's loss and, on logged steps, the attention and log Z statistics, without the lines for several processes. Under DDP each source's summed loss and count would need to be reduced across ranks (both can share one collective) before the division, since each rank holds only its slice of the batch, and the loader's slices follow the order of the sources. A guard on distributed data must also agree across ranks before any rank skips a batch. This single-process example leaves out `train`, which the run's own loop replaces, `generate` and the helpers for several processes. The injected bug: zero-based batches 310 to 339 read a shard of web text that a crashed writer left as zeros, which are end-of-text tokens (`np.memmap` in mode `"w+"` on a POSIX system creates a zero-filled file, which `encode_to_file` then fills). The rule watches the training loop up to step 512; a step that passes it with more than twice the median gradient norm is a **near miss**, whose batch is drawn again and its windows' gradient norms measured. After the rollback a guard skips batches holding a window of end-of-text alone. At step 512 three finishes branch off: the constant rate, the decay on the same mixture, and the decay with half of each batch from edu, a test of that source; the block averages subsets of the weights saved every 16 steps. Each source contributes up to 512 full windows of 64 targets to the held-out score, so the combined score weights these sampled windows by their target bytes. The block took about 35 seconds in the reference run.
```python
import atexit
import gzip
import io
import json
import math
import os
import shutil
import statistics
import tempfile
import zlib
from collections import deque
from dataclasses import dataclass, replace

import numpy as np
import torch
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
class Sources:   # Module 10: the corpus as named sources, each split into training and held-out tokens
    tokenizer: object
    train: dict              # source name -> uint16 token ids, memory-mapped
    val: dict
    documents: dict          # (split, source name) -> number of documents
    token_bytes: np.ndarray  # bytes per token id


def prepare_sources(path="fineweb-edu-sample.jsonl.gz", vocab_size=8192, val_share=0.05, threshold=3.5, out_dir=None):
    """Module 10. prepare_data's split and tokenizer, with each split cut into two sources by the FineWeb-Edu
    classifier's score: "edu", the documents scoring at least `threshold`, and "web", the rest."""
    train_docs, val_docs = split_documents(read_documents(path), val_share)
    tok = train_tokenizer([d["text"] for d in train_docs], vocab_size)
    if out_dir is None:
        out_dir = tempfile.mkdtemp(prefix="pretrain-")
        atexit.register(shutil.rmtree, out_dir, ignore_errors=True)
    tokens, documents = {"train": {}, "val": {}}, {}
    for split, docs in (("train", train_docs), ("val", val_docs)):
        for name, keep in (("web", lambda s: s < threshold), ("edu", lambda s: s >= threshold)):
            texts = [d["text"] for d in docs if keep(d["score"])]
            tokens[split][name] = encode_to_file(tok, texts, os.path.join(out_dir, f"{split}-{name}.bin"))
            documents[split, name] = len(texts)
    return Sources(tok, tokens["train"], tokens["val"], documents, token_bytes(tok))


class MixtureLoader:
    """Module 10, in place of the core's Loader. Each batch holds a fixed number of random windows from each
    source (the mixture, `counts`), and batch i is a function of the seed and i alone, as in PaLM's data
    pipeline. The loader's position is the index of its next batch: a resumed run continues exactly, a
    mixture change is a change of the counts, and skipping data is moving the index. A guard, if set, rejects
    batches, which are skipped and listed. As in the core, every rank draws the whole global batch and keeps
    its own slice."""

    def __init__(self, sources, counts, context, seed=0, rank=0, world_size=1):
        assert sum(counts.values()) % world_size == 0, "the global batch must split evenly over the ranks"
        self.sources, self.counts, self.context, self.seed = sources, dict(counts), context, seed
        self.rank, self.world_size, self.index = rank, world_size, 0
        self.guard, self.skipped = None, []

    def draw(self, index):
        rng = np.random.default_rng([self.seed, index])
        rows, source = [], []
        for k, (name, n) in enumerate(self.counts.items()):
            tokens = self.sources[name]
            starts = rng.integers(0, len(tokens) - self.context, n)
            rows += [tokens[s:s + self.context + 1] for s in starts]
            source += [k] * n
        local = len(rows) // self.world_size
        mine = slice(self.rank * local, (self.rank + 1) * local)
        windows = torch.from_numpy(np.stack(rows[mine]).astype(np.int64))
        return windows[:, :-1], windows[:, 1:], torch.tensor(source[mine])   # inputs, targets, sources

    def next_batch(self):
        while True:
            x, y, source = self.draw(self.index)
            self.index += 1
            if self.guard is None or self.guard(x, y):
                return x, y, source
            self.skipped.append(self.index - 1)

    def state_dict(self):
        return {"index": self.index, "counts": dict(self.counts)}

    def load_state_dict(self, state):
        self.index, self.counts = state["index"], dict(state["counts"])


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
        self.watch, self.max_logit = False, 0.0   # Module 10: record the largest attention logit when watched

    def forward(self, x, cos, sin):
        B, T, _ = x.shape
        # (B, heads, T, head_dim); -1 lets tensor parallelism give each rank a share of the heads
        q = self.wq(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        k = self.wk(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        v = self.wv(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        if self.rope:
            q, k = rotate(q, cos, sin), rotate(k, cos, sin)   # queries and keys turn; values do not
        if self.watch:   # Module 10: the scores that the fused kernel never shows, computed again for the log
            with torch.no_grad():
                scores = q @ k.repeat_interleave(q.size(1) // k.size(1), dim=1).transpose(-2, -1)
                future = torch.ones(T, T, dtype=torch.bool).triu(1)
                self.max_logit = (scores / math.sqrt(self.head_dim)).masked_fill(future, -math.inf).amax().item()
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
    which keeps the softmax's log-normaliser near 0. Returns (loss to minimise, cross-entropy, and, for
    the log, each sequence's cross-entropy and the mean log Z)."""   # Module 10: the last two
    logits = logits.float()
    per_token = F.cross_entropy(logits.flatten(0, 1), targets.flatten(), reduction="none")
    ce, log_z = per_token.mean(), torch.logsumexp(logits, dim=-1)
    total = ce + z_loss * log_z.pow(2).mean() if z_loss else ce
    return total, ce, per_token.detach().view(targets.shape).mean(1), log_z.detach().mean()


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
    update. Returns the step's statistics: mean cross-entropy, and each source's (Module 10), gradient norm
    before clipping, and, if measure is true, the update-to-weight ratio of the matrices (|change| /
    |weights|), the largest attention logit and the mean log Z of the output layer (Module 10)."""
    lr = learning_rate(step, tc)
    for group in opt.param_groups:
        group["lr"] = lr
    for block in model.blocks:
        block.attn.watch = measure
    loss, log_z, sums, counts = 0.0, 0.0, {}, {}
    for i in range(tc.accum):
        x, y, source = loader.next_batch()
        with torch.autocast("cpu", dtype=torch.bfloat16, enabled=tc.bf16):
            logits = model(x)
        total, ce, rows, mean_log_z = lm_loss(logits, y, tc.z_loss)
        (total / tc.accum).backward()
        loss += ce.item() / tc.accum
        log_z += mean_log_z.item() / tc.accum
        for k, name in enumerate(loader.counts):   # Module 10: the loss of each source's sequences
            sums[name] = sums.get(name, 0.0) + rows[source == k].sum().item()
            counts[name] = counts.get(name, 0) + int((source == k).sum())
    grad_norm = clip_gradients(model.parameters(), tc.clip)
    matrices = [p for p in model.parameters() if p.dim() == 2]
    before = [p.detach().clone() for p in matrices] if measure else []
    opt.step()
    opt.zero_grad(set_to_none=True)
    stats = {"step": step + 1, "lr": lr, "loss": loss, "grad_norm": grad_norm,
             "sources": {name: sums[name] / counts[name] for name in sums if counts[name]}}
    if measure:
        change = sum(global_value((p.detach() - b).pow(2).sum()) for p, b in zip(matrices, before))
        weight = sum(global_value(b.pow(2).sum()) for b in before)
        stats.update(update_ratio=math.sqrt(change / weight), log_z=log_z,
                     attn_logit=max(block.attn.max_logit for block in model.blocks))
    return stats


@torch.no_grad()
def evaluate(model, tokens, token_bytes, context, batch_size=16, max_windows=64):
    """Held-out loss over consecutive windows from the start of a split, the same every time: mean nats
    per token, and bits per byte (total bits over the bytes of text the targets stand for), which
    does not depend on the tokenizer. max_windows=None scores the whole split."""
    n = (len(tokens) - 1) // context
    n = n if max_windows is None else min(n, max_windows)
    was_training = model.training
    model.eval()
    nats, nbytes = 0.0, 0
    for first in range(0, n, batch_size):
        rows = range(first, min(n, first + batch_size))
        w = np.stack([tokens[r * context:r * context + context + 1] for r in rows]).astype(np.int64)
        x, y = torch.from_numpy(w[:, :-1]), torch.from_numpy(w[:, 1:])
        logits = model(x).float()
        nats += F.cross_entropy(logits.flatten(0, 1), y.flatten(), reduction="sum").item()
        nbytes += int(token_bytes[w[:, 1:]].sum())
    model.train(was_training)
    return {"loss": nats / (n * context), "bpb": nats / math.log(2) / nbytes, "tokens": n * context, "bytes": nbytes}


def save_checkpoint(path, model, opt, loader, step):
    """Everything a resumed run needs to continue exactly: weights, optimiser moments, the step (which
    fixes the learning rate), the loader's position and torch's random state."""
    torch.save({"model": model.state_dict(), "optimizer": opt.state_dict(), "loader": loader.state_dict(),
                "step": step, "torch_rng": torch.get_rng_state()}, path)


def load_checkpoint(path, model, opt, loader):
    """Restore a checkpoint into a freshly built model, optimiser and loader; return the step to resume at."""
    ck = torch.load(path, weights_only=True)
    model.load_state_dict(ck["model"])
    opt.load_state_dict(ck["optimizer"])
    loader.load_state_dict(ck["loader"])
    torch.set_rng_state(ck["torch_rng"])
    return ck["step"]


# ------------------------------------------------------------------------- Module 10: steering a run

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


def average(states):
    """The mean of several state dicts: checkpoint averaging."""
    return {key: torch.stack([s[key] for s in states]).mean(0) for key in states[0]}


# ------------------------------------------------------------------------------- this lesson's run

data = prepare_sources(vocab_size=1024)   # Module 4's small vocabulary
V, T, EOT_ID = 1024, 64, data.tokenizer.token_to_id(EOT)
cfg = GPTConfig(vocab=V, context=T, width=32, layers=2, heads=2, kv_heads=2)   # Module 4's width-32 model
tc = TrainConfig(steps=640, batch_size=16, lr=2.0**-8, warmup=64, decay_frac=0.2, clip=1.0, z_loss=1e-4)
MIX, ANNEAL = {"web": 12, "edu": 4}, {"web": 8, "edu": 8}
BAD = range(310, 340)   # the batches that read a shard of web text left as zeros by a writer that crashed


class FaultyLoader(MixtureLoader):
    """The data bug, injected: in batches BAD every web window reads zeros, which are end-of-text tokens."""

    def draw(self, index):
        x, y, source = super().draw(index)
        if index in BAD:
            x[source == 0], y[source == 0] = EOT_ID, EOT_ID
        return x, y, source


def build(seed=0):
    torch.manual_seed(seed)
    model = GPT(cfg)
    return model, make_optimizer(model, tc), FaultyLoader(data.train, MIX, T, seed=1)


def held_out(model):
    r = {name: evaluate(model, data.val[name], data.token_bytes, T, max_windows=512) for name in ("web", "edu")}
    both = sum(x["bpb"] * x["bytes"] for x in r.values()) / sum(x["bytes"] for x in r.values())
    return {"web": r["web"]["bpb"], "edu": r["edu"]["bpb"], "both": both}


def line(s, note=""):
    extra = f"  update {s['update_ratio']:.1e}  attn {s['attn_logit']:4.1f}  log Z {s['log_z']:.2f}" if "log_z" in s else ""
    print(f"step {s['step']:3d}  loss {s['loss']:.2f}  web {s['sources']['web']:.2f}  edu {s['sources']['edu']:.2f}"
          f"  grad {s['grad_norm']:5.2f}{extra}{note}")


def run(model, opt, loader, start, stop, rule, saved, detail=(), grace=10, near=None):
    """Steps start to stop under the rule; a full checkpoint every 50 steps, the last 3 kept, none while an
    alarm is open. After an alarm, train `grace` more steps; if the last is still flagged, stop. A step that
    passes with more than twice the median gradient norm is a near miss: its batch index and the weights
    before it go into `near`, for a post-mortem (cheap at this size; a large run recomputes from a checkpoint)."""
    history, alarm = [], None
    for step in range(start, stop):
        shown = step + 1 in detail or (step + 1) % 64 == 0
        index = loader.index
        weights = {k: v.clone() for k, v in model.state_dict().items()} if near is not None else None
        stats = train_step(model, opt, loader, tc, step, measure=shown)
        history.append(stats)
        reason = rule.check(stats)
        if reason is None and rule.ratio > 2 and near is not None:
            near.append((stats["step"], rule.ratio, index, weights))
        if reason and alarm is None:
            alarm = step + 1
        if shown:
            line(stats, f"   <- {reason}" if reason and step + 1 == alarm else "")
        if alarm is None and (step + 1) % 50 == 0:
            buffer = io.BytesIO()
            save_checkpoint(buffer, model, opt, loader, step + 1)
            saved.append((step + 1, buffer))
        if alarm is not None and step + 1 == alarm + grace:
            if reason:
                return history, alarm, reason
            alarm = None   # recovered: carry on
    return history, None, None


def gradient_norms(weights, x, y):
    """Each sequence's own gradient norm, from the given weights: which window drove a step."""
    probe = GPT(cfg)
    probe.load_state_dict(weights)
    norms = []
    for i in range(len(x)):
        probe.zero_grad()
        lm_loss(probe(x[i:i + 1]), y[i:i + 1], tc.z_loss)[0].backward()
        norms.append(math.sqrt(sum(float(p.grad.pow(2).sum()) for p in probe.parameters())))
    return norms


print(f"web (score < 3.5): {data.documents['train', 'web']:,} documents, {len(data.train['web']):,} tokens; "
      f"edu (score >= 3.5): {data.documents['train', 'edu']:,} documents, {len(data.train['edu']):,} tokens")
model, opt, loader = build()
print(f"held out: web {len(data.val['web']):,} tokens, edu {len(data.val['edu']):,}; batch: {MIX['web']} web + "
      f"{MIX['edu']} edu windows of {T} tokens; model: {model.num_params():,} parameters")
rule, saved, near = SpikeRule(after=128), deque(maxlen=3), []
first, alarm, reason = run(model, opt, loader, 0, 512, rule, saved, detail=range(309, 322), near=near)
print(f"steps 129-{alarm - 1} passed the rule with at most {rule.worst[0]:.2f} times the median gradient norm "
      f"and {rule.worst[1]:.2f} nats from the mean loss")
for step, ratio, index, weights in near:   # draw the batch again by its index and find the window behind it
    x, y, source = loader.draw(index)
    norms = gradient_norms(weights, x, y)
    i = max(range(len(norms)), key=norms.__getitem__)
    print(f"near miss at step {step}: gradient norm {ratio:.2f} times the median; batch {index}, window {i} "
          f"({list(MIX)[source[i]]}) has gradient norm {norms[i]:.1f}, the other windows a median of "
          f"{statistics.median(norms[:i] + norms[i + 1:]):.1f}: {data.tokenizer.decode(x[i, :24].tolist())!r}")
spiked = held_out(model)
back, buffer = [(s, b) for s, b in saved if s < alarm][-1]
print(f"step {first[-1]['step']}: still flagged ({reason}); held-out web {spiked['web']:.3f}, edu {spiked['edu']:.3f}")
print(f"checkpoints kept {[s for s, _ in saved]}: roll back to step {back}; skip batches holding a window of end-of-text alone")
model, opt, loader = build(seed=1)   # other weights: the checkpoint must replace them
buffer.seek(0)
start = load_checkpoint(buffer, model, opt, loader)
loader.guard = lambda x, y: not bool((x == EOT_ID).all(dim=1).any())
rule = SpikeRule(after=128)
for s in first[start - 50:start]:   # the rule's baseline, from the log of the steps before the checkpoint
    rule.check(s)
second, _, _ = run(model, opt, loader, start, first[-1]["step"], rule, saved, detail=range(309, 322))
resumed = held_out(model)
replayed = all(a["loss"] == b["loss"] and a["grad_norm"] == b["grad_norm"] for a, b in zip(first[start:alarm - 1], second))
print(f"steps {start + 1}-{alarm - 1} replayed bit for bit: {replayed}; batches skipped: {len(loader.skipped)} "
      f"({loader.skipped[0]}-{loader.skipped[-1]}); held-out at step {second[-1]['step']}: web {resumed['web']:.3f}, edu {resumed['edu']:.3f}")
third, alarm, _ = run(model, opt, loader, second[-1]["step"], 512, rule, saved)
r = held_out(model)
print(f"alarms after the rollback: {alarm}; step 512, end of the stable phase: held-out web {r['web']:.3f}, "
      f"edu {r['edu']:.3f}, both {r['both']:.3f}")
branch = io.BytesIO()
save_checkpoint(branch, model, opt, loader, 512)
results, snaps = {}, {}
for label, schedule, counts in (("constant rate", "constant", MIX), ("decay (WSD)", "wsd", MIX),
                                ("decay, half edu", "wsd", ANNEAL)):
    m, o, l = build()
    branch.seek(0)
    load_checkpoint(branch, m, o, l)
    l.counts = dict(counts)
    snaps[label] = []
    for step in range(512, 640):
        s = train_step(m, o, l, replace(tc, schedule=schedule), step, measure=False)
        if (step + 1) % 16 == 0:
            snaps[label].append({k: v.clone() for k, v in m.state_dict().items()})
    results[label] = held_out(m)
    print(f"  {label:16s} {counts['web']:2d} web + {counts['edu']:2d} edu; training loss at step 640: "
          f"web {s['sources']['web']:.2f}, edu {s['sources']['edu']:.2f}")
average_model = GPT(cfg)
for k in (2, 4, 8):
    average_model.load_state_dict(average(snaps["constant rate"][-k:]))
    results[f"constant, mean of last {k}"] = held_out(average_model)
average_model.load_state_dict(average(snaps["decay (WSD)"][-4:]))
results["decay, mean of last 4"] = held_out(average_model)
print("held-out bits per byte at step 640   web    edu    both")
for label, r in results.items():
    print(f"  {label:30s} {r['web']:.3f}  {r['edu']:.3f}  {r['both']:.3f}")
```
```output
web (score < 3.5): 1,656 documents, 3,277,480 tokens; edu (score >= 3.5): 247 documents, 541,391 tokens
held out: web 139,873 tokens, edu 22,163; batch: 12 web + 4 edu windows of 64 tokens; model: 59,552 parameters
step  64  loss 6.03  web 6.05  edu 5.95  grad  0.21  update 2.1e-02  attn  1.9  log Z 6.94
step 128  loss 5.65  web 5.64  edu 5.69  grad  0.43  update 1.5e-02  attn  4.2  log Z 6.93
step 192  loss 5.31  web 5.32  edu 5.27  grad  0.45  update 9.4e-03  attn  6.1  log Z 7.17
step 256  loss 5.08  web 5.13  edu 4.93  grad  0.62  update 8.1e-03  attn  9.8  log Z 7.38
step 309  loss 5.08  web 5.12  edu 4.98  grad  0.69  update 6.9e-03  attn  9.4  log Z 7.49
step 310  loss 4.92  web 4.94  edu 4.86  grad  0.68  update 6.7e-03  attn 10.3  log Z 7.51
step 311  loss 5.26  web 5.33  edu 5.03  grad 17.46  update 6.6e-03  attn  8.9  log Z 8.24   <- gradient norm 17.46 is 27 times the median 0.65
step 312  loss 4.33  web 4.17  edu 4.82  grad 14.77  update 6.8e-03  attn  8.4  log Z 8.20
step 313  loss 3.58  web 3.14  edu 4.90  grad 10.04  update 6.9e-03  attn  8.0  log Z 8.31
step 314  loss 3.15  web 2.50  edu 5.09  grad  9.25  update 7.2e-03  attn  6.9  log Z 8.32
step 315  loss 2.72  web 1.98  edu 4.94  grad  7.28  update 7.6e-03  attn  7.6  log Z 8.25
step 316  loss 2.59  web 1.70  edu 5.27  grad  7.04  update 7.8e-03  attn  7.8  log Z 8.08
step 317  loss 2.31  web 1.47  edu 4.81  grad  6.56  update 7.9e-03  attn  9.5  log Z 7.90
step 318  loss 2.18  web 1.27  edu 4.93  grad  5.89  update 7.8e-03  attn  8.3  log Z 7.80
step 319  loss 2.11  web 1.08  edu 5.20  grad  5.17  update 7.6e-03  attn  9.4  log Z 7.84
step 320  loss 1.99  web 0.92  edu 5.18  grad  4.57  update 7.4e-03  attn  9.9  log Z 7.94
step 321  loss 1.88  web 0.78  edu 5.18  grad  4.06  update 7.3e-03  attn  9.4  log Z 8.06
steps 129-310 passed the rule with at most 2.72 times the median gradient norm and 0.32 nats from the mean loss
near miss at step 151: gradient norm 2.72 times the median; batch 150, window 11 (web) has gradient norm 17.2, the other windows a median of 1.6: '徹 (Toru Iwatani).\nThe game was called 「'
step 321: still flagged (gradient norm 4.06 is 6 times the median 0.65); held-out web 2.881, edu 3.024
checkpoints kept [200, 250, 300]: roll back to step 300; skip batches holding a window of end-of-text alone
step 309  loss 5.08  web 5.12  edu 4.98  grad  0.69  update 6.9e-03  attn  9.4  log Z 7.49
step 310  loss 4.92  web 4.94  edu 4.86  grad  0.68  update 6.7e-03  attn 10.3  log Z 7.51
step 311  loss 5.06  web 5.15  edu 4.79  grad  0.73  update 6.7e-03  attn  9.2  log Z 7.50
step 312  loss 5.02  web 5.00  edu 5.07  grad  0.69  update 6.6e-03  attn 10.7  log Z 7.51
step 313  loss 4.90  web 4.89  edu 4.93  grad  0.66  update 6.6e-03  attn 10.4  log Z 7.51
step 314  loss 4.91  web 4.92  edu 4.87  grad  0.64  update 6.7e-03  attn  9.2  log Z 7.54
step 315  loss 5.00  web 5.02  edu 4.96  grad  0.64  update 6.7e-03  attn 10.2  log Z 7.50
step 316  loss 4.92  web 4.90  edu 5.00  grad  0.66  update 6.8e-03  attn  9.4  log Z 7.55
step 317  loss 4.96  web 4.90  edu 5.16  grad  0.61  update 6.7e-03  attn 10.7  log Z 7.52
step 318  loss 4.98  web 5.02  edu 4.84  grad  0.67  update 6.7e-03  attn 11.0  log Z 7.50
step 319  loss 4.92  web 5.01  edu 4.65  grad  0.61  update 6.6e-03  attn 10.7  log Z 7.49
step 320  loss 4.94  web 4.97  edu 4.86  grad  0.71  update 6.8e-03  attn  8.2  log Z 7.50
step 321  loss 4.92  web 4.92  edu 4.90  grad  0.64  update 6.8e-03  attn  8.2  log Z 7.52
steps 301-310 replayed bit for bit: True; batches skipped: 30 (310-339); held-out at step 321: web 2.795, edu 2.917
step 384  loss 4.72  web 4.62  edu 5.02  grad  0.73  update 6.1e-03  attn 11.2  log Z 7.70
step 448  loss 4.77  web 4.76  edu 4.83  grad  0.83  update 5.9e-03  attn 12.3  log Z 7.74
step 512  loss 4.73  web 4.70  edu 4.80  grad  0.81  update 6.5e-03  attn  9.0  log Z 7.71
alarms after the rollback: None; step 512, end of the stable phase: held-out web 2.656, edu 2.772, both 2.701
  constant rate    12 web +  4 edu; training loss at step 640: web 4.65, edu 4.56
  decay (WSD)      12 web +  4 edu; training loss at step 640: web 4.59, edu 4.53
  decay, half edu   8 web +  8 edu; training loss at step 640: web 4.59, edu 4.47
held-out bits per byte at step 640   web    edu    both
  constant rate                  2.600  2.728  2.650
  decay (WSD)                    2.576  2.699  2.624
  decay, half edu                2.581  2.697  2.627
  constant, mean of last 2       2.582  2.708  2.632
  constant, mean of last 4       2.573  2.696  2.622
  constant, mean of last 8       2.573  2.695  2.621
  decay, mean of last 4          2.579  2.702  2.627
```
:::

The first attempt was healthy up to step 310: loss 4.92, gradient norm 0.68, update ratio $6.7\times10^{-3}$, largest attention logit 10.3, log Z 7.51. At step 311 the zeros arrived. The gradient norm jumped to 17.46, 27 times its median, and the rule fired at once, while the loss rose to 5.26. Then the loss *fell*, to 1.88 by step 321, because predicting end-of-text after end-of-text is easy: the web loss went to 0.78 while the edu loss stayed between 4.81 and 5.27. A rule that watched only for a rising loss would have seen a run learning fast; the per-source losses show one source collapsing alone, which points at its data. The mean log Z climbed from 7.51 to 8.32 within four steps, but this average alone cannot identify which logits changed. The largest attention logit stayed between 6.9 and 9.9, with no sign of an attention spike. At the end of the grace period the gradient norm was still 6 times its median, and the run went back to step 300. By then the bad stretch had cost 0.086 bits per byte on held-out web text and 0.107 on edu, relative to the replay at step 321. The held-out data include genuine document boundaries but no injected corruption.

Rebuilt from the step-300 checkpoint into a model with other initial weights, the run reproduced the loss and gradient norm exactly for steps 301 to 310. The checkpoint restored the optimiser, RNG state and loader position as well as the weights. The guard then skipped exactly the 30 bad batches, steps 311 to 321 show the statistics of a healthy run, and no further persistent alarm was reported before step 512. The incident cost 21 steps trained twice, 3.3% of the run. Before the incident, steps 129–310 had passed the rule with at most 2.72 times the median gradient norm and 0.32 nats from the mean loss, and the one near miss is worth reading: at step 151 a single web window, holding a few Japanese characters that a 1,024-token vocabulary spells byte by byte in rare tokens, had a gradient norm of 17.2 against 1.6 for the median of the other windows. That is legitimate data, and the reason the factor is 4: a factor of 3 would have left a margin of 10% above it.

The finishes start from step 512, at 2.701 bits per byte on both held-out sets together. The constant rate gained 0.051 by step 640 and the decay 0.077, ending 0.026 ahead, Module 4's result again. The test of the edu source said no. Decaying with half of each batch from edu instead of a quarter, 3.5 times its share of the training tokens instead of 1.8, left the edu held-out text where the plain decay left it (2.697 against 2.699) and the web text 0.005 worse. Both sources are FineWeb-Edu pages separated by a single score threshold. For this 59,552-parameter model, the combined score worsened from 2.624 to 2.627, giving little reason to upweight edu. Averaging did almost exactly what the decay did. The mean of the constant run's last four saved weights, steps 592 to 640, scored 2.573 on web and 2.696 on edu, 0.003 better than the decay on each, and the last eight scored about the same; the last two, only 16 steps apart, scored 2.632, between the constant endpoint and the four-checkpoint mean. Averaging the decay's own last four was slightly worse than its last checkpoint, and the earlier three were saved while the rate was still higher. Rerun with five other seeds for the weights and the batches, not shown, the mean of the constant run's last four came out level with the decay or ahead of it by at most 0.006 on both sets together, while the decay stayed 0.023 to 0.033 ahead of the constant rate and the half-edu test kept saying no. That is closer than [Foundation Models, Module 20](../llm/module_20_EN.html#stages)'s toy, where averaging fell slightly short on noisy text, and than Hägele and others' runs at 210 million parameters, where a gap remained. So on this run an average of constant-rate checkpoints gave a nearly decayed model without decaying, useful to estimate where a decay would land mid-run; the decay itself, which in a WSD run costs nothing extra, stays the finish.

::: example Reading the run's numbers
At step 311 the gradient norm was $17.46/0.65\approx26.9$ times the median, and the loss fell from 4.92 at step 310 to 1.88 at step 321, by 3.04 nats. Rolling back from step 321 to step 300 retrained 21 steps, 3.3% of 640. At step 321 the spiked run was 0.086 bits per byte behind the rolled-back one on web text and 0.107 on edu. The near miss's window had $17.2/1.6\approx11$ times the gradient norm of the median window. The edu source holds 541,391 of the 3,818,871 training tokens, 14.2%; 4 windows in 16 sample it at 1.8 times that share and 8 in 16 at 3.5 times. From 2.701, the constant rate reached 2.650 and the decay 2.624; averaging the constant run's last four reached 2.622, and the decay's last four 2.627.
```check
rounds(Rational(1746, 100)/Rational(65, 100), "26.9")
rounds(Rational(1746, 100)/Rational(65, 100), "27")
same(Rational(492 - 188, 100), Rational(304, 100))
same(321 - 300, 21)
rounds(Rational(21, 640)*100, "3.3")
same(Rational(2881 - 2795, 1000), Rational(86, 1000))
same(Rational(3024 - 2917, 1000), Rational(107, 1000))
rounds(Rational(172, 16), "11")
same(541391 + 3277480, 3818871)
rounds(Rational(541391, 3818871)*100, "14.2")
rounds(Rational(4, 16)/Rational(541391, 3818871), "1.8")
rounds(Rational(8, 16)/Rational(541391, 3818871), "3.5")
same(Rational(2701 - 2650, 1000), Rational(51, 1000))
same(Rational(2701 - 2624, 1000), Rational(77, 1000))
same(Rational(2650 - 2624, 1000), Rational(26, 1000))
same(Rational(2581 - 2576, 1000), Rational(5, 1000))
same(Rational(2576 - 2573, 1000), Rational(3, 1000))
same(Rational(2699 - 2696, 1000), Rational(3, 1000))
rounds(Rational(300, 272) - 1, "0.10")
```
:::

## Elsewhere on this site {#elsewhere}

[Foundation Models, Module 12](../llm/module_12_EN.html#spikes) provokes spikes and tests clipping and the z-loss; [Module 20](../llm/module_20_EN.html#stages) follows a run through its stages, [chooses data with small runs and annealing tests](../llm/module_20_EN.html#ablations) and [keeps the run alive](../llm/module_20_EN.html#operations); [Module 11](../llm/module_11_EN.html#batch) explains the batch size and [the schedules](../llm/module_11_EN.html#schedules) behind annealing; [Module 9](../llm/module_09_EN.html#mixtures) sets mixture weights with proxy models. [AI Module 8](../ai/module_08_EN.html#s7) sets the stability measures of a real plan, [operates a long run](../ai/module_08_EN.html#s11), [evaluates during it](../ai/module_08_EN.html#s12) and [covers mid-training](../ai/module_08_EN.html#s14), and [its Lab 3](../ai/module_08_EN.html#lab3) provokes an instability and diagnoses its mechanism. [Systems for AI, Module 6](../ai-systems/module_06_EN.html#variation) reads timings as distributions, which is how throughput is read. In this series, [Module 2](module_02_EN.html#loader) makes the loader's position part of the checkpoint, [Module 4](module_04_EN.html#run) chose the numbers to watch and the recipe this run follows, Module 8 logs the job's own metrics and finds stragglers, [Module 9](module_09_EN.html#schedule) planned the checkpoints, evaluations and risk register this lesson acts on, Module 11 evaluates and releases the model, and Module 12 runs the 124M recipe from end to end.

## Exercises {#exercises}

:::: exercise What a rollback costs the 1B run {#ex-10-1} ★
Module 9's 1B plan takes 2.498 s per step on eight H100s at USD 2.50 per GPU-hour, trains 191,000 steps of 1,048,576 tokens for USD 2,678, and saves a full checkpoint every 1,000 steps, keeping three. A spike's alarm fires 600 steps after the last save and the grace period is 100 steps. How many steps are trained twice, and what do they cost in hours, GPU-hours and dollars? PaLM skipped up to 500 batches per spike: what share of the 1B run's tokens is that? And if the gradient norm had been creeping up since 50 steps before that last save, which checkpoint would the run go back to, and at what cost?
::: solution
The run goes back from step $S+700$ to the save at $S$: 700 steps, $700\times2.498=1{,}748.6$ s, 0.486 hours, 3.89 GPU-hours and USD 9.71, 0.36% of the run's cost. Skipping 500 batches passes over 524,288,000 tokens, 0.26% of the run's 200,278,016,000. If the trouble began before the last save, that checkpoint may already hold a damaged state, which is why OPT's team chose its restart points by their diagnostics, so the run goes back one checkpoint further: 1,700 steps, 9.44 GPU-hours and USD 23.6. That is why the plan keeps three and why no checkpoint is saved while an alarm is open.
```check
same(600 + 100, 700)
rounds(700*Rational(2498, 1000), "1748.6")
rounds(700*Rational(2498, 1000)/3600, "0.486")
rounds(700*Rational(2498, 1000)/3600*8, "3.89")
rounds(700*Rational(2498, 1000)/3600*8*Rational(5, 2), "9.71")
rounds(700*Rational(2498, 1000)/3600*8*Rational(5, 2)/2678*100, "0.36")
same(500*1048576, 524288000)
same(191000*1048576, 200278016000)
rounds(Rational(524288000, 200278016000)*100, "0.26")
rounds(1700*Rational(2498, 1000)/3600*8, "9.44")
rounds(1700*Rational(2498, 1000)/3600*8*Rational(5, 2), "23.6")
```
:::
::::

:::: exercise A batch ramp, and a schedule in tokens {#ex-10-2} ★★
The 1B plan trains 191,000 steps of 512 sequences of 2,048 tokens, with 2,000 steps of warmup and WSD's decay over the last 20% of the steps. Suppose it starts with 256 sequences per step for its first 20,000 steps, as Llama 3 and PaLM started small, and trains on the same number of tokens. (a) How many steps does it take? (b) With the core's `wsd`, which counts steps, how many tokens do the warmup and the decay cover, against the run without the ramp? (c) Write a schedule that counts tokens, so that the warmup and the decay keep their share of the data whatever the batch, and check that it equals `wsd` when the batch is constant.
::: solution
(a) The first 20,000 steps train $20{,}000\times524{,}288=10{,}485{,}760{,}000$ tokens, what 10,000 full steps hold, so 181,000 full steps remain: 201,000 steps for the same 200,278,016,000 tokens. (b) The warmup's 2,000 steps fall inside the ramp, at half the batch, and cover 1,048,576,000 tokens instead of 2,097,152,000. The decay starts at step $201{,}000-40{,}200=160{,}800$ and its 40,200 full steps cover 42,152,755,200 tokens, 21.0% of the data instead of 20.0%. (c) The schedule below measures the warmup and the decay in tokens; with a constant batch it gives `wsd`'s multiplier at every step of the 1B run, and with the ramp its warmup takes the first 4,000 steps, the same 2,097,152,000 tokens as before, while its decay starts at step 162,800 and covers the last 38,200 steps, 20.0% of the data. Here the decay start is a zero-based index. The first decay step still uses the peak rate and the last uses a small positive rate. The token boundaries align with whole steps in this example.
```python
import math


def wsd(step, total, warmup, decay_frac=0.2, min_ratio=0.0):
    """Warmup-stable-decay: rise linearly over warmup steps, hold, then fall linearly towards min_ratio
    over the last decay_frac of the steps. Returns the multiplier of the peak learning rate."""
    if step < warmup:
        return (step + 1) / warmup
    decay_start = total - round(decay_frac * total)
    if step < decay_start:
        return 1.0
    return min_ratio + (1 - min_ratio) * (total - step) / (total - decay_start)


def tokens_before(step, ramp_steps=20_000, small=256 * 2048, full=512 * 2048):
    """Tokens trained before step `step` (counted from 0) when the first ramp_steps steps take the small batch."""
    return small * min(step, ramp_steps) + full * max(0, step - ramp_steps)


def wsd_tokens(step, total_tokens, warmup_tokens, decay_frac=0.2, min_ratio=0.0, **ramp):
    """wsd with its warmup and its decay measured in tokens, whatever the batch at each step."""
    before, after = tokens_before(step, **ramp), tokens_before(step + 1, **ramp)
    if before < warmup_tokens:
        return min(1.0, after / warmup_tokens)
    decay_start = total_tokens - decay_frac * total_tokens
    if before < decay_start:
        return 1.0
    return min_ratio + (1 - min_ratio) * (total_tokens - before) / (total_tokens - decay_start)


full, total = 512 * 2048, 191_000 * 512 * 2048
flat = dict(ramp_steps=0)   # a constant batch of 512 sequences
print("largest difference from wsd at a constant batch:",
      max(abs(wsd_tokens(s, total, 2000 * full, **flat) - wsd(s, 191_000, 2000)) for s in range(191_000)))
m = [wsd_tokens(s, total, 2000 * full) for s in range(201_000)]
warm = next(s for s in range(201_000) if m[s] == 1.0) + 1                    # steps before the peak, inclusive
decay = next(s for s in range(warm, 201_000) if m[s + 1] < 1.0)              # the last step at the peak
print(f"with the ramp: warmup {warm:,} steps, {tokens_before(warm):,} tokens; decay from step {decay:,}, "
      f"the last {201_000 - decay:,} steps, {(total - tokens_before(decay)) / total:.1%} of the tokens; "
      f"all {tokens_before(201_000):,} tokens in 201,000 steps")
```
```output
largest difference from wsd at a constant batch: 0.0
with the ramp: warmup 4,000 steps, 2,097,152,000 tokens; decay from step 162,800, the last 38,200 steps, 20.0% of the tokens; all 200,278,016,000 tokens in 201,000 steps
```
```check
same(20000*524288, 10485760000)
same(10485760000, 10000*1048576)
same(20000 + 181000, 201000)
same(20000*524288 + 181000*1048576, 191000*1048576)
same(2000*524288, 1048576000)
same(2000*1048576, 2097152000)
same(round(Rational(2, 10)*201000), 40200)
same(201000 - 40200, 160800)
same(40200*1048576, 42152755200)
rounds(Rational(42152755200, 191000*1048576)*100, "21.0")
same(round(Rational(2, 10)*191000)*100/191000, 20)
```
:::
::::

:::: exercise What clipping saves Adam's memory {#ex-10-3} ★★★
In the compute block's first attempt the gradient norm had a median of 0.65 before the bad data and was 17.46 at step 311, and the core clips at 1.0. Take a simple model of Adam with $\beta_2=0.95$: every coordinate's squared gradient is proportional to the squared norm, so a step with norm $g$ sends the second moment from its usual level $v_0$ to $v_0\bigl(\beta_2+(1-\beta_2)(g/0.65)^2\bigr)$, and each normal step after it shrinks the excess over $v_0$ by $\beta_2$. (a) Without clipping, how many times larger is $v$ after step 311, what multiplier does the denominator alone imply just after the spike (hold the numerator fixed, use $\sqrt v$ and ignore bias correction and epsilon), and after how many normal steps is the excess below 10% of $v_0$? (b) With clipping at 1.0? (c) The update ratio hardly moved during the bad stretch, from $6.6\times10^{-3}$ to at most $7.9\times10^{-3}$, while the gradient norm rose 27-fold. Why, and why could clipping not prevent the damage that the bad batches did before rollback?
::: solution
(a) The ratio is $r=17.46/0.65\approx26.9$, with $r^2\approx721.5$, so $v$ reaches $0.95+0.05\times721.5\approx37.0$ times $v_0$. Holding the numerator fixed, the denominator grows by $\sqrt{37.0}\approx6.08$, giving a multiplier of 0.164 immediately after the spike. After $k$ normal steps the excess is $0.05(r^2-1)v_0\,0.95^k$. Its initial value is about $36.0\,v_0$. It falls below $0.1\,v_0$ for $k>\ln360.3/\ln(1/0.95)\approx114.8$, hence 115 steps. (b) Clipping gives $r=1/0.65\approx1.54$, $r^2\approx2.37$. The initial excess is $0.05\times1.37\,v_0\approx0.068\,v_0$, already below 10%, and the multiplier is about 0.97. (c) In Adam the first moment also changes. Clipping limits the input to both moments and normalisation can damp changes in scale, but a gradient norm alone cannot predict the update. Eleven bad batches, steps 311–321, pushed the model towards predicting end-of-text before rollback. The guard skipped all 30 on replay. Had the run trained on all 30, perfectly aligned updates at $7\times10^{-3}$ of a fixed reference weight norm per step would sum to 0.21 of that norm.
```check
r_ = Rational(1746, 100)/Rational(65, 100)
rounds(r_, "26.9")
rounds(r_**2, "721.5")
v_ = Rational(95, 100) + Rational(5, 100)*r_**2
rounds(v_, "37.0")
rounds(sqrt(v_), "6.08")
rounds(1/sqrt(v_), "0.164")
ex_ = Rational(5, 100)*(r_**2 - 1)
rounds(ex_, "36.0")
rounds(ex_/Rational(1, 10), "360.3")
k_ = log(ex_/Rational(1, 10))/log(1/Rational(95, 100))
rounds(k_, "114.8")
same(ceiling(k_), 115)
rc_ = 1/Rational(65, 100)
rounds(rc_, "1.54")
rounds(rc_**2, "2.37")
rounds(rc_**2 - 1, "1.37")
exc_ = Rational(5, 100)*(rc_**2 - 1)
rounds(exc_, "0.068")
holds(exc_ < Rational(1, 10))
rounds(1/sqrt(1 + exc_), "0.97")
rounds(30*Rational(7, 1000), "0.21")
```
:::
::::

## Check yourself {#quiz}

```quiz
? In the compute block the training loss fell from 4.92 to 1.88 in eleven steps. What did the other numbers say?
- [ ] The run was learning unusually fast
- [x] A data bug: the web source's loss collapsed while the edu source's held, and the gradient norm had jumped 27-fold
- [ ] The learning rate had dropped
> Predicting end-of-text after end-of-text is easy, so a shard of zeros lowers the loss. The gradient norm, the per-source losses and log Z, which climbed from 7.51 to 8.32, all pointed at it.

? What must already be true for "roll back to step 300 and skip 30 batches" to mean something definite?
- [ ] The loss must be computed in float64
- [x] The checkpoint holds the loader's position and each batch is a function of it, so we know which batches to replay and which to skip
- [ ] Every checkpoint since the start of the run must be kept
> Steps 301 to 310 reproduced both logged quantities exactly. PaLM combined deterministic batch selection with deterministic computation and checkpoint restoration.

? On the CPU run, what did averaging the last four checkpoints of the constant-rate finish do?
- [ ] It fell far short of the decay
- [x] It matched the decay to within 0.003 bits per byte, slightly ahead, where Foundation Models' toy and Hägele and others found averaging close to a decay but short of it
- [ ] It showed that a run never needs a decay
> 2.622 against 2.624 on both held-out sets together. One small run cannot settle the question, and in a WSD run the decay costs nothing extra.
```
