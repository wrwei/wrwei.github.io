---
title: The modern decoder, trained
part: 1
minutes: 90
needs: This series' Modules 1–3; Foundation Models Modules 11 and 17
lead: Train the project's model as the modern decoder, with a learning rate carried from a narrow sweep by μP, a warmup–stable–decay schedule, clipping, the z-loss, and the numbers that say a run is healthy.
goals:
  - Configure the series' 124M decoder from Foundation Models' modern block, and say what each part costs or saves
  - Carry a learning rate across widths with μP for Adam: swept at width 256, the 124M model's hidden matrices learn at about a third of the rate and start with about $1/\sqrt3$ of the spread, and its logits are multiplied by 1/3
  - Schedule, clip and log a run, check a μP implementation with a coordinate check, and say what a toy sweep can and cannot show
---

The project's `GPT` class takes each part of the modern decoder as an option, and its defaults are the decoder of [Foundation Models, Module 17](../llm/module_17_EN.html#rebuilt): RMSNorm before each sublayer, rotary positions, a SwiGLU MLP, as many key-value heads as the configuration asks for, tied embeddings and a scaled initialisation. An architecture is not yet a training run. A team adds a learning rate it can trust at full width, a schedule, guards against spikes, and the numbers it watches. This lesson adds the first to the project's code: the **maximal update parametrisation**, μP, which changes how the model is initialised, how its logits are scaled and how fast each matrix learns, so that a learning rate swept on a narrow model holds for the wide one. The core already has the rest, the warmup–stable–decay schedule, clipping, the z-loss and the logged statistics; the lesson sets them and reads them. The compute block checks the μP code with the test its authors recommend, sweeps the learning rate at two widths in both parametrisations, and trains the sweep's model with the full recipe, its log and its samples. The series' 124M configuration is written out beside it.

## The model {#model}

Foundation Models, Module 17 took the decoder apart and gave the evidence for each change; this series uses its conclusions as configuration. The series' 124M model is GPT-2 small's shape built from the modern parts: $L=12$ blocks of width $d=768$, $h=12$ heads of 64 with $h_{kv}=12$ key-value heads, a SwiGLU width $d_{\rm ff}=\tfrac83d=2{,}048$, GPT-2's vocabulary padded to $V=50{,}304$, and context $T=1{,}024$: 123,587,328 parameters, as Module 9 counts them.

| Part | In `GPTConfig` | Foundation Models, Module 17 |
|---|---|---|
| RMSNorm before each sublayer, final norm | `norm="rmsnorm-pre"` | [Normalisation and depth](../llm/module_17_EN.html#norm) |
| Rotary positions, base 10,000 | `pos="rope"` | [Positions](../llm/module_17_EN.html#positions) |
| SwiGLU MLP, width $\tfrac83d$ | `mlp="swiglu"` | [Gated MLPs and shared keys](../llm/module_17_EN.html#mlp-attention) |
| Grouped-query attention | `kv_heads` | [Gated MLPs and shared keys](../llm/module_17_EN.html#mlp-attention) |
| Tied embeddings, no biases | `tied=True`, `bias=False` | [Gated MLPs and shared keys](../llm/module_17_EN.html#mlp-attention) |
| Scaled initialisation | `GPT.init_weights` | [Normalisation and depth](../llm/module_17_EN.html#norm) |

Each part buys something a run needs. Pre-norm leaves the residual stream free of normalisation from the embedding to the final norm, so the gradient reaches every block, and deep stacks train without the long warmup that post-norm needs. RoPE turns queries and keys by their positions, so that a score depends on the offset between two tokens, with no table of positions to learn. SwiGLU's three matrices of $d\times\tfrac83d$ hold as many weights as a ReLU MLP of width $4d$; at $d=768$ the width comes out at exactly 2,048, a multiple of the sizes hardware works in. Fewer key-value heads than query heads shrink the cache that generation reads at every step. Tying makes one matrix both embed tokens and score them. Dropping biases follows PaLM and Llama. The initialisation is the one nanoGPT takes from GPT-2: every matrix and the embedding drawn with a spread of 0.02, and the two projections per block that write into the residual stream, attention's $w_o$ and the MLP's $w_2$, with $0.02/\sqrt{2L}$, so that $2L$ writes into the stream do not add up to a variance that grows with depth. Foundation Models, Module 17 notes that there is no settled recipe: OLMo 2 uses 0.02 throughout. Whatever the recipe, μP below changes it with the width.

::: example Where the 124M model's parameters sit
A block holds $4d^2=2{,}359{,}296$ attention weights (queries, keys, values and output, with $h_{kv}=h$), $3d\,d_{\rm ff}=4{,}718{,}592$ in the SwiGLU MLP, twice as many, and two norm gains of 768: 7,079,424 in all. The 12 blocks hold 84,953,088 parameters, 68.7% of the 123,587,328, and the tied embedding holds 38,633,472, 31.3%; untied, the output layer would add as many again. The matrices start with a spread of 0.02 and the 24 projections into the stream with $0.02/\sqrt{24}\approx0.00408$. With 4 key-value heads instead of 12, each block's $w_k$ and $w_v$ would shrink from 768 × 768 to 256 × 768, saving 9,437,184 parameters, 7.6%, and the KV cache would hold $2Lh_{kv}d_h\times2=12{,}288$ bytes per token in bf16 instead of 36,864: 12.6 MB instead of 37.7 MB for a sequence of 1,024 tokens. That matters when serving many long sequences, not when training a model this small, so the series keeps $h_{kv}=h$, which also keeps it comparable with GPT-2 small. Module 9's 1B plan takes TinyLlama's 4 key-value heads for 32 query heads.
```check
d4_, ff4_, L4_, V4_ = 768, 2048, 12, 50304
same(Rational(8, 3)*d4_, ff4_)
same(ff4_ % 32, 0)
same(d4_//12, 64)
same(4*d4_**2, 2359296)
same(3*d4_*ff4_, 4718592)
same(3*d4_*ff4_, 2*4*d4_**2)
blk4_ = 4*d4_**2 + 3*d4_*ff4_ + 2*d4_
same(blk4_, 7079424)
same(L4_*blk4_, 84953088)
N4_ = L4_*blk4_ + V4_*d4_ + d4_
same(N4_, 123587328)
rounds(Rational(L4_*blk4_, N4_)*100, "68.7")
same(V4_*d4_, 38633472)
rounds(Rational(V4_*d4_, N4_)*100, "31.3")
same(2*L4_, 24)
rounds(Rational(2, 100)/sqrt(24), "0.00408")
same(L4_*2*d4_*(768 - 256), 9437184)
rounds(Rational(9437184, N4_)*100, "7.6")
same(2*12*4*64*2, 12288)
same(2*12*12*64*2, 36864)
rounds(Rational(12288*1024, 10**6), "12.6")
rounds(Rational(36864*1024, 10**6), "37.7")
```
:::

## A learning rate that carries {#mup}

The learning rate is the setting a run is most sensitive to ([Foundation Models, Module 11](../llm/module_11_EN.html#schedules)), and at full width every trial is a full run. Module 9's plan keeps back part of the budget for a sweep at small width; μP is what makes the narrow sweep's answer hold at full width. [Foundation Models, Module 11](../llm/module_11_EN.html#mup) explains why it does not without μP. Adam moves every entry of a weight matrix by about the learning rate $\eta$, and the update of a hidden matrix lines up with the matrix's input, so it changes each output by about $\eta n$ for fan-in $n$: a wider model changes its features more per step at the same rate. GPT-3's chosen rates fell from $6\times10^{-4}$ at width 768 to $0.6\times10^{-4}$ at 12,288 (Brown and others, 2020), and Module 11's compute block shows the same drift on a small MLP, and μP removing it.

Yang and others (2022) give μP for Adam in several equivalent forms. The one that allows the input and output embeddings to be tied, their Table 8, is the one Microsoft's `mup` library implements. Choose a **base width** $d_0$, the width the sweep runs at. Every matrix inside the blocks is a **hidden matrix**: both of its dimensions grow with the width. Its **width multiplier** $m$ (in this lesson only: elsewhere in the series $m$ counts micro-batches) is its fan-in divided by its fan-in at the base width, which `mup` computes as `p.infshape.width_mult()`. With $\eta$ and $\sigma$ the learning rate and spread that the sweep tuned at $d_0$,
$$
\begin{aligned}
m&=n_{\rm in}/n_{\rm in,0},\\
\eta_{\rm hidden}&=\eta/m,\quad\sigma_{\rm hidden}=\sigma/\sqrt m,
\end{aligned}
$$
and the parameters with only one dimension that grows, the embedding (which is also the output layer), the norm gains and any biases, keep $\eta$ and $\sigma$. The output layer instead multiplies its input by $d_0/d$: a logit sums $d$ products, and the update of the output matrix lines up with its input as a hidden matrix's does, so the multiplier keeps its change per step the same at every width. At $d=d_0$ every factor is 1, and the model is the one the sweep tuned.

| Parameters | Spread at start | Adam's learning rate | In the forward pass |
|---|---|---|---|
| Hidden matrices | $\sigma/\sqrt m$ | $\eta/m$ | unchanged |
| Embedding, also the output layer | $\sigma$ | $\eta$ | logits × $d_0/d$ |
| Norm gains, biases | 1, 0 | $\eta$ | unchanged |

In `mup` these are `mup.init.normal_`, `MuAdamW` and `MuSharedReadout`. Three more settings follow from the paper's appendix. Weight decay in AdamW should not change with the width, and PyTorch's AdamW multiplies the decay by the group's learning rate (`param.mul_(1 - lr * weight_decay)` in PyTorch 2.16); so a hidden group whose rate is divided by $m$ gets its decay multiplied by $m$, which keeps the decay per step, $\eta\lambda$, as it was. That is what `MuAdamW` does unless it is told that the optimiser decouples decay from the rate. Gradient clipping is compatible if its threshold stays fixed, and Adam's $\beta_1$, $\beta_2$ and a negligible $\epsilon$ stay too. Attention needs care: Yang and others' μP for a transformer divides attention scores by the head width $d_h$ instead of $\sqrt{d_h}$ (their Definition 4.1; `mup`'s README writes $8/d_h$, which equals $1/\sqrt{d_h}$ at $d_h=64$), which matters only when the head width grows. The project widens a model by adding heads of a fixed width, which the paper found transfers as well: the 124M model's base at width 256 has 4 heads of 64, and the core's $1/\sqrt{64}$ stays right.

What transfers and what does not is part of the method. Optimisation settings, initial spreads and multipliers transfer; regularisation such as weight decay does not, since it depends on the amount of data as well as the model's size (their Table 1). Transfer across width is the theory's; across depth, batch size, sequence length and training time Yang and others found it empirically, across depth only for pre-norm transformers. For language models they found that settings transfer "if some minimum width (e.g. 256), depth (e.g., 4), batch size (e.g., 32), sequence length (e.g., 128), and training steps (e.g., 5000) are met". For GPT-3 6.7B they swept a proxy of width 256, about 40 million parameters and 168 times smaller, by random search over six settings: the learning rate, an initialisation scale, the attention and output temperatures, an embedding multiplier and a relative-position multiplier. The tuning cost 7% of the pretraining, and the transferred model beat the published 6.7B.

The lesson's code makes four changes, each marked "Module 4" in the compute block. `GPTConfig` gains `mup_base_width` (0, the default, means no μP). `base_shapes` builds the same model at the base width on PyTorch's meta device, which holds shapes but no memory and draws no random numbers, the way `mup`'s `set_base_shapes` reads them from a base model; `GPT` stores each hidden matrix's $m$ and the output multiplier, `init_weights` divides spreads by $\sqrt m$, and `forward` multiplies the final norm's output by $d_0/d$. `make_optimizer` groups the hidden matrices by $m$, with a learning-rate multiplier `lr_mult` of $1/m$ and decay $\lambda m$. And `train_step` sets each group's rate to the schedule's rate times its `lr_mult`. That last change is the easiest to miss: the core's `train_step` gave every group the same rate at every step, which would silently put every hidden matrix back at $\eta$, so that its updates grow with the width as in standard parametrisation, and `mup`'s README warns about exactly this in hand-written schedulers. Without `mup_base_width` every multiplier is 1, and the model and the optimiser are the core's.

A μP implementation is checked as hand-written gradients are. In Yang and others' **coordinate check**, models of several widths take a few training steps, and one measures how far their activations moved. In standard parametrisation (SP) the change grows with the width; under μP it stays flat. The logits are the exception at initialisation: under μP they start smaller in wider models, like $1/\sqrt d$, and so do attention scores when the head width grows. `mup`'s README calls this transient; Yang and others remove it by starting the output layer and the query matrices at zero, which tied embeddings rule out for the output layer. The compute block runs the check before it sweeps.

::: example From width 256 to 768
The 124M model's sweep runs at width 256: the same 12 blocks with 4 heads of 64, a SwiGLU width of $32\lceil8\times256/3/32\rceil=704$, 22,518,016 parameters and 172,818,432 FLOPs per token, 4.95 times fewer than the full model's 854,654,976. Carried to width 768, the queries, keys, values, attention's output and the MLP's $w_1$ and $w_3$ have three times their base fan-in, $m=3$, and $w_2$ has $m=2{,}048/704=32/11\approx2.91$. Those matrices start with a spread of $0.02/\sqrt3\approx0.0115$, and the projections into the stream with $0.02/\sqrt{24}/\sqrt m$, 0.00236 for $w_o$ and 0.00239 for $w_2$. They learn at $\eta/3$, $w_2$ at $11\eta/32\approx0.344\eta$, with AdamW decay 0.3 and 0.291, so that rate times decay stays $0.1\eta$. The logits are multiplied by $256/768=1/3$. The embedding, the gains, the clipping threshold and Adam's betas keep the sweep's values. A sweep of 5 rates, each run for 5,000 steps of 524,288 tokens, trains the proxy on 13.1 billion tokens, $2.27\times10^{18}$ FLOPs, 26.5% of the 124M run's $8.55\times10^{18}$. A model this cheap could be swept at full width too, for 1.31 runs' compute. μP earns its keep on larger models: for the 1B plan a proxy of width 512 costs 9.5 times less per token than the model (Exercise 4.1), and the same sweep at 1,048,576 tokens per step costs 1.4% of the run.
```check
p_ = 32*ceiling(Rational(8*256, 3)/32)
same(p_, 704)
blkp_ = 4*256**2 + 3*256*p_
same(12*(blkp_ + 2*256) + 50304*256 + 256, 22518016)
fp_ = 6*(12*blkp_ + 50304*256) + 12*12*256*1024
same(fp_, 172818432)
f4_ = 6*(L4_*(4*d4_**2 + 3*d4_*ff4_) + V4_*d4_) + 12*L4_*d4_*1024
same(f4_, 854654976)
rounds(Rational(f4_, fp_), "4.95")
same(Rational(768, 256), 3)
same(Rational(2048, 704), Rational(32, 11))
rounds(Rational(32, 11), "2.91")
rounds(Rational(2, 100)/sqrt(3), "0.0115")
rounds(Rational(2, 100)/sqrt(24)/sqrt(3), "0.00236")
rounds(Rational(2, 100)/sqrt(24)/sqrt(Rational(32, 11)), "0.00239")
rounds(Rational(11, 32), "0.344")
rounds(Rational(1, 10)*Rational(32, 11), "0.291")
same(Rational(1, 3)*Rational(3, 10), Rational(1, 10))
same(Rational(11, 32)*Rational(1, 10)*Rational(32, 11), Rational(1, 10))
same(Rational(256, 768), Rational(1, 3))
tok_s_ = 5*5000*524288
rounds(Float(tok_s_)/10**9, "13.1")
rounds(Float(tok_s_*fp_)/10**18, "2.27")
C4_ = 19073*524288*f4_
rounds(Float(C4_)/10**18, "8.55")
rounds(Rational(tok_s_*fp_, C4_)*100, "26.5")
rounds(Rational(5*5000, 19073), "1.31")
fpb_ = 6*(22*(2*512**2 + 2*512*64 + 3*512*1408) + 50304*512) + 12*22*512*2048
rounds(Rational(7538737152, fpb_), "9.5")
rounds(Rational(5*5000*2**20*fpb_, 191000*2**20*7538737152)*100, "1.4")
```
:::

## The run and the numbers to watch {#run}

The core's schedule is **warmup–stable–decay** (WSD), `wsd` in `core.py`, as a multiplier of the peak rate at step $t$ of $S$:
$$
s(t)=\begin{cases}(t+1)/t_{\rm w}, & t<t_{\rm w},\\ 1, & t<t_{\rm d},\\ (S-t)/(S-t_{\rm d}), & t\ge t_{\rm d},\end{cases}
$$
with the decay starting at $t_{\rm d}=S-\mathrm{round}(0.2S)$ and falling linearly to zero. [Foundation Models, Module 11](../llm/module_11_EN.html#schedules) explains why a warmup protects the first steps, why a decay lowers the final loss (gradient noise keeps the weights jittering above a minimum by an amount that grows with the rate), and why WSD can branch a decay off any checkpoint of its stable phase, so that one run gives models for several lengths. Hägele and others (2024), with models of 124 million parameters among others, found that a constant rate followed by a linear decay over the last 20% of the steps matched a tuned cosine schedule, that longer decays gained little beyond about 20%, and that a decay shaped as $1-\sqrt{u}$, $u$ the share of the decay done, beat the linear one (Exercise 4.2). For the warmup the 124M run takes GPT-3's: the first 375 million tokens (Brown and others, 2020).

Two guards keep a step from doing damage ([Foundation Models, Module 12](../llm/module_12_EN.html#spikes)). The core's `clip_gradients` rescales the whole gradient when its norm exceeds a threshold, 1.0 as in GPT-3 and PaLM, and returns the norm measured before clipping, which is the number to log. The z-loss adds $\lambda(\log Z)^2$ per token, $Z$ the softmax's normaliser, which pulls $\log Z$ towards 0; PaLM used $\lambda=10^{-4}$ "to encourage the softmax normalizer log(Z) to be close to 0, which we found increases the stability of training" (Chowdhery and others, 2022). The core's `lm_loss` returns the cross-entropy alone for logging, so the logged loss stays comparable with runs without it.

Three numbers come out of every step, and the core logs them. The **training loss** is one batch's cross-entropy, noisy from step to step; the held-out loss, every few hundred steps on fixed windows, is what a run is judged by. The **gradient norm**, before clipping, sets how often clipping acts; a slow drift is common, and in long runs the norm climbs fastest near the end, which Defazio (2025) traces to an interaction of weight decay, normalisation layers and the schedule, while a jump within a few steps goes with a loss spike. The **update/weight ratio**
$$
r=\frac{\|\theta_{t+1}-\theta_t\|}{\|\theta_t\|},
$$
over all matrices, embeddings included, measures how much of the weights a step rewrites. Adam's step has a size set by the learning rate, not by the gradient, so $r$ follows the schedule: it rises with the warmup, drifts down through the stable phase, and falls with the rate in the decay. A ratio that climbs during the stable phase means the steps are growing relative to the weights, because the weights are shrinking or Adam's steps are lengthening, and either is worth understanding.

::: example The 124M run's schedule
GPT-3's 375 million tokens of warmup are 715 steps of 524,288 tokens. Of the run's 19,073 steps, `wsd` holds the peak until step $19{,}073-\mathrm{round}(0.2\times19{,}073)=15{,}258$ and decays over the last 3,815, to $\eta/3{,}815$ at the last step. A model for 10,000 steps branches off the same run: decay the checkpoint of step 8,000 over 2,000 steps, a fifth of the cost of a separate run. Clipping at 1.0 rescales a gradient of norm 1.6 by 0.625 and leaves one of 0.84 alone. In the compute block's run the mean $\log Z$ ends at 7.89, where PaLM's z-loss adds about $10^{-4}\times7.89^2\approx0.0062$ nats per token, 0.14% of the held-out loss of 4.567 nats, and pulls on $\log Z$ with a gradient of $2\times10^{-4}\times7.89\approx0.0016$.
```check
rounds(Rational(375*10**6, 524288), "715")
same(round(Rational(2, 10)*19073), 3815)
same(19073 - 3815, 15258)
same(Rational(19073 - 19072, 19073 - 15258), Rational(1, 3815))
same(Rational(2000, 10000), Rational(1, 5))
same(1/Rational(16, 10), Rational(625, 1000))
holds(Rational(84, 100) < 1)
rounds(Rational(1, 10**4)*Rational(789, 100)**2, "0.0062")
rounds(Rational(1, 10**4)*Rational(789, 100)**2/Rational(4567, 1000)*100, "0.14")
rounds(2*Rational(1, 10**4)*Rational(789, 100), "0.0016")
rounds(Rational(9999745024)/(8*Rational(4, 10)*989*10**12/854654976)/60, "45")
same(8*64, 512)
same(19073*524288, 9999745024)
```
:::

On GPUs the run is the same code with the series' 124M configuration. Module 9 planned it: 19,073 steps of 512 sequences on one node of eight H100s, 64 sequences per GPU with no accumulation, at an assumed 40% MFU about 45 minutes of training. Module 9 wrote out the 1B run's configuration with its learning rate left open, as `PEAK_LR`, for a sweep like this lesson's to supply; the 124M run's configuration leaves it open in the same way. On a GPU it needs a step that autocasts on the GPU, since `train_step`'s `torch.autocast("cpu")` leaves CUDA tensors in float32, and that keeps this lesson's change to the learning rate: Module 3's `fast_step`, with its rate set as `train_step` now sets it.

```python norun
# The series' 124M model in this lesson's classes, on one node of eight GPUs (Module 9's plan):
#   torchrun --standalone --nproc_per_node=8 <training script>
model = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12,   # d_ff = 2,048
                  mup_base_width=256)                    # 123,587,328 parameters; rates tuned at width 256
proxy = replace(model, width=256, heads=4, kv_heads=4)   # the sweep's model: 4 heads of 64, d_ff 704, 22,518,016 parameters
run = TrainConfig(steps=19_073,                          # 9,999,745,024 tokens
                  batch_size=512, accum=1,               # sequences per step over all ranks: 64 per GPU x 8
                  lr=PEAK_LR,                            # the sweep's best at width 256; muP gives each hidden matrix PEAK_LR / m
                  schedule="wsd", warmup=715, decay_frac=0.2,   # GPT-3's 375 million tokens of warmup
                  weight_decay=0.1, beta1=0.9, beta2=0.95,      # GPT-3's AdamW settings
                  clip=1.0, z_loss=1e-4, bf16=True)             # GPT-3's and PaLM's guards; bf16 autocast (Module 3)
sweep = replace(run, steps=5_000)                        # one proxy run per rate, 2^-10 to 2^-6, at the same batch
# log loss, gradient norm and update/weight ratio every 10 steps; held-out loss every 250 (Module 9)
# before the sweep: a coordinate check of the proxy and the model, as in the compute block
# the step on GPUs: Module 3's fast_step, with group["lr"] = learning_rate(step, tc) * group.get("lr_mult", 1.0)
```

::: compute A sweep at two widths, and a run
The project's data, model and training code as Module 3 left it, with its `fused` option and `Recompute` wrapper, and with μP added in the four places marked "Module 4"; the helpers for several processes are left out. Without `mup_base_width` it computes what the core computes; the training log prints losses to 2 decimals, so that it reproduces on other CPUs. The data use a vocabulary of 1,024 instead of the project's 8,192: at these widths an output layer over 8,192 tokens would hold most of the weights and take most of the time, while with 1,024 the blocks of the width-128 model hold 75% of its weights, as the 124M model's hold 69% of its. The models have 2 blocks of heads 16 wide. First the coordinate check, at widths 32 to 256 in SP and under μP with base width 32: 5 Adam steps at a rate of $2^{-10}$, without clipping, and the RMS change of the residual stream (the last block's output) and of the logits on 8 held-out windows. Then the sweep: held-out bits per byte after 40 steps of 8 × 64 tokens, at rates from $2^{-12}$ to $2^{-6}$, for width 32 and for width 128 in both parametrisations. Then the width-32 model, the one the sweep tuned, at $2^{-8}$ for 640 steps of 16 × 64 tokens, with WSD, clipping at 1 and a z-loss of $10^{-4}$, its log every 64 steps; at step 512, where the decay starts, its checkpoint goes into a freshly built model, which runs the last 128 steps without the decay.
```python
import atexit
import contextlib
import gzip
import io
import json
import math
import os
import shutil
import tempfile
import time
import zlib
from dataclasses import dataclass, replace

import numpy as np
import torch
import torch.distributed as dist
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
    mup_base_width: int = 0     # Module 4. muP: the width the learning rate was tuned at; 0: standard (no muP)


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


def base_shapes(cfg):
    """Module 4. The parameter shapes of the same model at the muP base width, as mup's base model gives
    them: the heads scale with the width at a fixed head width, so attention's 1/sqrt(head width) needs no
    change. Built on the meta device, which stores nothing and draws no random numbers."""
    b, head_dim = cfg.mup_base_width, cfg.width // cfg.heads
    assert b % head_dim == 0 and (b // head_dim) * cfg.kv_heads % cfg.heads == 0, "base heads must be whole"
    base = replace(cfg, width=b, heads=b // head_dim, kv_heads=b // head_dim * cfg.kv_heads // cfg.heads,
                   hidden=cfg.hidden * b // cfg.width, mup_base_width=0)
    with torch.device("meta"):
        return {name: p.shape for name, p in GPT(base).named_parameters()}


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
        # Module 4. muP: each hidden matrix's width multiplier m (its fan-in over its fan-in at the base
        # width) and the output multiplier base/width; all 1 without muP, which leaves the model as it was
        base = base_shapes(cfg) if cfg.mup_base_width else {}
        self.width_mult = {name: p.shape[1] / base[name][1] if base else 1.0
                           for name, p in self.named_parameters() if name.startswith("blocks.") and p.dim() == 2}
        self.out_mult = cfg.mup_base_width / cfg.width if cfg.mup_base_width else 1.0
        self.init_weights()

    def init_weights(self):
        """Normal(0, 0.02) matrices and embeddings; the two projections per block that write into the
        residual stream get 0.02 / sqrt(2L), so the stream's variance does not grow with depth (GPT-2).
        Biases start at 0 and norm gains at 1. Under muP a hidden matrix's spread is divided by sqrt(m),
        so its variance goes as 1/fan-in, as mup.init.normal_ does. Seed torch before building a model."""
        for name, p in self.named_parameters():
            if name.endswith("bias"):
                nn.init.zeros_(p)
            elif p.dim() == 1:
                nn.init.ones_(p)
            elif name.endswith(("attn.wo.weight", "mlp.w2.weight")):
                nn.init.normal_(p, 0.0, 0.02 / math.sqrt(2 * self.cfg.layers) / math.sqrt(self.width_mult[name]))
            else:
                nn.init.normal_(p, 0.0, 0.02 / math.sqrt(self.width_mult.get(name, 1.0)))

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
        x = self.norm(x)
        if self.out_mult != 1.0:   # Module 4. muP: the logits shrink as base/width (mup's MuSharedReadout)
            x = x * self.out_mult
        return self.head(x)   # logits


def lm_loss(logits, targets, z_loss=0.0):
    """Mean next-token cross-entropy in nats, computed in float32, plus z_loss x mean(log Z^2) (PaLM),
    which keeps the softmax's log-normaliser near 0. Returns (loss to minimise, cross-entropy)."""
    logits = logits.float()
    ce = F.cross_entropy(logits.flatten(0, 1), targets.flatten())
    if not z_loss:
        return ce, ce
    return ce + z_loss * torch.logsumexp(logits, dim=-1).pow(2).mean(), ce


class Recompute(nn.Module):
    """New in Module 3: activation checkpointing for any part of a model. The wrapped module keeps only
    its inputs for the backward pass and runs again inside it."""

    def __init__(self, inner):
        super().__init__()
        self.inner = inner

    def forward(self, *args):
        return torch.utils.checkpoint.checkpoint(self.inner, *args, use_reentrant=False)


@torch.no_grad()
def generate(model, idx, n_new, temperature=1.0, top_k=None, seed=0):
    """Append n_new tokens to idx (batch, length), each drawn from the model's distribution at the last
    position, with the logits divided by the temperature and, if top_k is set, only the top_k likeliest."""
    gen = torch.Generator().manual_seed(seed)
    was_training = model.training
    model.eval()
    for _ in range(n_new):
        logits = model(idx[:, -model.cfg.context:])[:, -1].float() / temperature
        if top_k:
            logits = logits.masked_fill(logits < torch.topk(logits, top_k).values[:, -1:], float("-inf"))
        idx = torch.cat([idx, torch.multinomial(torch.softmax(logits, dim=-1), 1, generator=gen)], dim=1)
    model.train(was_training)
    return idx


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
    fused: bool = False         # new in Module 3: AdamW's whole update in one fused kernel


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
    With tied embeddings the shared matrix counts as an embedding. Module 4: under muP a hidden matrix
    with width multiplier m learns at lr / m and is decayed at weight_decay x m, which keeps PyTorch's
    decay per step, lr x weight_decay, as it was (mup's MuAdamW). Each group's lr_mult is the factor
    train_step applies to the schedule's learning rate."""
    groups = {"no_decay": {"params": [], "weight_decay": 0.0, "lr_mult": 1.0}}
    for name, p in model.named_parameters():
        if p.dim() == 2 and "emb" not in name:
            m = model.width_mult.get(name, 1.0)
            group = groups.setdefault(m, {"params": [], "weight_decay": tc.weight_decay * m, "lr_mult": 1 / m})
        else:
            group = groups["no_decay"]
        group["params"].append(p)
    return torch.optim.AdamW(list(groups.values()), lr=tc.lr, betas=(tc.beta1, tc.beta2), eps=1e-8,
                             fused=tc.fused or None)   # None: PyTorch's default, the for-loop on a CPU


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
        group["lr"] = lr * group.get("lr_mult", 1.0)   # Module 4: relative to each group, or muP is undone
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
        if logging and print_log:   # Module 4: the training loss to 2 decimals, which reproduces on other CPUs
            print(f"step {stats['step']:4d}  loss {stats['loss']:.2f}  grad norm {stats['grad_norm']:.2f}  "
                  f"update/weight {stats['update_ratio']:.1e}  lr {stats['lr']:.1e}")
    return history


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


# ------------------------------------------------------------------------------- this lesson's runs

data = prepare_data(vocab_size=1024)   # a small vocabulary, so that the blocks hold most of the weights
V, T, BASE = 1024, 64, 32


def toy(width, mup):
    """Two blocks with heads 16 wide; under muP the base width is 32, where muP and standard agree."""
    return GPTConfig(vocab=V, context=T, width=width, layers=2, heads=width // 16, kv_heads=width // 16,
                     mup_base_width=BASE if mup else 0)


# 1. Coordinate check: how far 5 Adam steps at lr 2^-10 move the residual stream and the logits
probe = Loader(data.val, 8, T, seed=7).next_batch()[0]
widths, after5 = (32, 64, 128, 256), {}
print(f"coordinate check: RMS change after 5 steps at lr 2^-10, widths {widths}")
for mup in (False, True):
    moved = {"stream": [], "logits": []}
    for width in widths:
        torch.manual_seed(0)
        model = GPT(toy(width, mup))
        seen = {}
        model.norm.register_forward_hook(lambda module, args, out: seen.update(stream=args[0]))
        with torch.no_grad():
            z0, s0 = model(probe), seen["stream"]   # the stream: the last block's output, before the final norm
        tc = TrainConfig(steps=5, batch_size=4, lr=2.0**-10, schedule="constant", clip=0.0)
        train(model, make_optimizer(model, tc), Loader(data.train, 4, T, seed=1), tc, log_every=1000)
        with torch.no_grad():
            z1, s1 = model(probe), seen["stream"]
        after5[mup, width] = z1
        moved["stream"].append((s1 - s0).pow(2).mean().sqrt().item())
        moved["logits"].append((z1 - z0).pow(2).mean().sqrt().item())
    for key, values in moved.items():
        print(f"  {'muP' if mup else 'SP '} {key:6s} " + "  ".join(f"{v:.1e}" for v in values))
print("  at the base width muP is the standard model, bit for bit:", torch.equal(after5[False, 32], after5[True, 32]))

# 2. Learning-rate sweep, 40 steps of 8 x 64 tokens: width 32, and width 128 standard and muP
counts = np.bincount(data.train, minlength=V) + 0.5   # for reference: a model of token frequencies alone
unigram = -np.log(counts / counts.sum())[data.val[1:]].sum() / math.log(2) / data.token_bytes[data.val[1:]].sum()
exps = (-12, -10, -8, -6)
print(f"held-out bits per byte after 40 steps at learning rates 2^{exps} (token frequencies alone: {unigram:.3f})")
for width, mup in ((32, False), (128, False), (128, True)):
    row = []
    for e in exps:
        torch.manual_seed(0)
        model = GPT(toy(width, mup))
        tc = TrainConfig(steps=40, batch_size=8, lr=2.0**e, warmup=4)
        train(model, make_optimizer(model, tc), Loader(data.train, 8, T, seed=1), tc, log_every=1000)
        row.append(evaluate(model, data.val, data.token_bytes, T, max_windows=128)["bpb"])
    turn = min(e for e, b in zip(exps, row) if b < min(row) + 0.05)   # the smallest rate near the row's best
    print(f"  width {width:3d} {'muP' if mup else 'SP '}: " + "  ".join(f"{b:.3f}" for b in row)
          + f"   within 0.05 of its best from 2^{turn}")

# 3. The width-32 model at 2^-8 for 640 steps: warmup-stable-decay, clipping at 1, z-loss 1e-4, and a branch
cfg = toy(32, False)
tc = TrainConfig(steps=640, batch_size=16, lr=2.0**-8, warmup=64, decay_frac=0.2, clip=1.0, z_loss=1e-4)
torch.manual_seed(0)
model = GPT(cfg)
opt, loader = make_optimizer(model, tc), Loader(data.train, 16, T, seed=1)
log_z = lambda m: torch.logsumexp(m(probe).float(), dim=-1).mean().item()   # the softmax's log-normaliser
start, start_z = evaluate(model, data.val, data.token_bytes, T, max_windows=128), log_z(model)
print(f"width 32: {model.num_params():,} parameters; 640 steps of 16 x {T} tokens, decay from step 512")
history = train(model, opt, loader, tc, stop=512, log_every=64, print_log=True)
branch = io.BytesIO()
save_checkpoint(branch, model, opt, loader, 512)   # the end of the stable phase: a decay can branch from here
stable = evaluate(model, data.val, data.token_bytes, T, max_windows=128)
history += train(model, opt, loader, tc, start=512, log_every=64, print_log=True)
decayed = evaluate(model, data.val, data.token_bytes, T, max_windows=128)
torch.manual_seed(1)   # other initial weights and another loader seed: the checkpoint must replace them
flat = GPT(cfg)
flat_opt, flat_loader = make_optimizer(flat, tc), Loader(data.train, 16, T, seed=2)
branch.seek(0)
step = load_checkpoint(branch, flat, flat_opt, flat_loader)
train(flat, flat_opt, flat_loader, replace(tc, schedule="constant"), start=step)   # the same steps, no decay
held = evaluate(flat, data.val, data.token_bytes, T, max_windows=128)
clipped = sum(h["grad_norm"] > tc.clip for h in history)
print(f"steps clipped: {clipped} of {len(history)}; mean log Z on 8 held-out windows: {start_z:.2f} -> {log_z(model):.2f}")
for label, r in (("before training", start), ("step 512, end of the stable phase", stable),
                 ("step 640, after the decay", decayed), ("step 640 without the decay", held)):
    print(f"held-out, {label:34s} {r['loss']:.3f} nats/token, {r['bpb']:.3f} bits/byte")
for i, text in enumerate(["The water cycle", "In 1905,", "Students should"]):
    ids = torch.tensor([data.tokenizer.encode(text).ids])
    print(repr(data.tokenizer.decode(generate(model, ids, 40, temperature=0.8, top_k=50, seed=i)[0].tolist())))
```
```output
coordinate check: RMS change after 5 steps at lr 2^-10, widths (32, 64, 128, 256)
  SP  stream 3.4e-03  7.2e-03  3.9e-02  2.0e-01
  SP  logits 2.4e-02  6.6e-02  2.9e-01  6.7e-01
  muP stream 3.4e-03  3.1e-03  3.0e-03  3.1e-03
  muP logits 2.4e-02  1.9e-02  1.5e-02  1.4e-02
  at the base width muP is the standard model, bit for bit: True
held-out bits per byte after 40 steps at learning rates 2^(-12, -10, -8, -6) (token frequencies alone: 3.509)
  width  32 SP : 3.909  3.695  3.463  3.465   within 0.05 of its best from 2^-8
  width 128 SP : 3.651  3.459  3.479  3.500   within 0.05 of its best from 2^-10
  width 128 muP: 3.894  3.678  3.462  3.469   within 0.05 of its best from 2^-8
width 32: 59,552 parameters; 640 steps of 16 x 64 tokens, decay from step 512
step   64  loss 6.07  grad norm 0.21  update/weight 2.2e-02  lr 3.9e-03
step  128  loss 5.72  grad norm 0.41  update/weight 1.6e-02  lr 3.9e-03
step  192  loss 5.21  grad norm 0.55  update/weight 9.5e-03  lr 3.9e-03
step  256  loss 5.12  grad norm 0.57  update/weight 7.7e-03  lr 3.9e-03
step  320  loss 4.94  grad norm 0.70  update/weight 6.7e-03  lr 3.9e-03
step  384  loss 4.74  grad norm 0.75  update/weight 6.2e-03  lr 3.9e-03
step  448  loss 4.86  grad norm 0.83  update/weight 6.3e-03  lr 3.9e-03
step  512  loss 4.59  grad norm 0.76  update/weight 5.5e-03  lr 3.9e-03
step  576  loss 4.57  grad norm 0.84  update/weight 2.9e-03  lr 2.0e-03
step  640  loss 4.45  grad norm 0.80  update/weight 5.1e-05  lr 3.1e-05
steps clipped: 3 of 640; mean log Z on 8 held-out windows: 6.94 -> 7.89
held-out, before training                    6.936 nats/token, 3.933 bits/byte
held-out, step 512, end of the stable phase  4.672 nats/token, 2.649 bits/byte
held-out, step 640, after the decay          4.567 nats/token, 2.590 bits/byte
held-out, step 640 without the decay         4.628 nats/token, 2.624 bits/byte
'The water cycle tases at the stressures and the cults the pafereggs or government, and the sarred a himently confer'
'In 1905, Curfining for Anber 13./1322566)\nEUSS, Courtin,\nBoky 30'
'Students should working on a proton mams that tources.\nTlhile service dilles\n“Dal, such a brusting, and'
```
:::

The coordinate check comes out as the theory says. In SP the residual stream moved 59 times as far at width 256 as at width 32, for 8 times the width, and the logits 28 times as far. Under μP the stream moved $3.0\times10^{-3}$ to $3.4\times10^{-3}$ at every width. The logits' change under μP falls from $2.4\times10^{-2}$ to $1.4\times10^{-2}$: part of it passes through the random initial output weights, whose contribution shrinks with the width under μP, the transient described above. At width 32 the two parametrisations are the same model, bit for bit, as they must be.

The sweep shows what the toy can show and where it stops. Under μP the width-128 curve lies on the width-32 curve, within 0.017 bits per byte at every rate. In SP the wide model learns as if its rate were four or more times higher: at $2^{-12}$ it is at 3.651, already ahead of the narrow model at $2^{-10}$, and it comes within 0.05 bits per byte of its best from $2^{-10}$, where the other two need $2^{-8}$. At the top rate it is the worst of the three, 0.035 behind the narrow model, the first sign of the fall at high rates that Foundation Models, Module 11 saw in wider SP models. So the curve moves by the width ratio in SP and stays put under μP. Runs with three other seeds, for the weights and for the batches, kept these orderings and the three turning points; what moved was each wide model's gap to the narrow one at the top rate, by a few hundredths, and which rate gave the lowest loss, $2^{-8}$ or $2^{-6}$, because the curves are flat there. What the toy cannot show is a sharp optimum. After 40 steps at $2^{-8}$ and $2^{-6}$ the width-32 model and the μP width-128 model end within 0.007 bits per byte of one another, and the SP width-128 model's best is 3.459: all on a plateau barely below the 3.509 of token frequencies alone. The models have learned which tokens are common and little else. Finding the optimum takes runs long enough to leave the plateau, hundreds of steps for every rate: on this machine, more than ten minutes of one core for the three curves. Nor does the toy reach Yang and others' minimum sizes for reliable transfer (width 256, depth 4, batch 32, sequence 128, 5,000 steps), nor show that the wide model is better than the narrow one at the transferred rate. Those are the proxy sweep's job on GPUs.

The run's log reads as a healthy run's. The training loss fell from 6.07 at step 64 to 4.59 at step 512 and 4.45 at the end; held out, it went from 3.933 bits per byte before training to 2.649 at the end of the stable phase and 2.590 after the decay. The model is still learning, and the decay still paid: the same 128 steps at the peak rate reached 2.624, so the decay gained 0.034 bits per byte, and about as much in runs with other seeds, the gain that Foundation Models, Module 11 puts down to gradient noise. The run is long for its model, 11 tokens per parameter; the 124M run will see 81. The update/weight ratio did what the schedule says: $2.2\times10^{-2}$ after the warmup, drifting down to $5.5\times10^{-3}$ at the end of the stable phase, then $5.1\times10^{-5}$ at the last step, 108 times lower, as the rate fell 128 times. The gradient norm drifted up from 0.21 to 0.84 and crossed the threshold on 3 of the 640 steps, which clipping rescaled. The z-loss did not hold $\log Z$ near zero: it rose from 6.94, about $\ln1{,}024$, since the untrained model's logits are near zero, to 7.89. Its pull is weak, and what it guards against, logits drifting to where 16-bit numbers lose resolution, belongs to long runs in bf16. The samples are what 59,552 parameters and 655,360 tokens buy: frequent words, plausible fragments and punctuation, and no sense.

::: example Reading the run's numbers
The stream's change in SP grew from $3.4\times10^{-3}$ to $2.0\times10^{-1}$, a factor of 59, and the logits' from $2.4\times10^{-2}$ to $6.7\times10^{-1}$, 28. Under μP the width-128 curve differs from the width-32 one by $-0.015$, $-0.017$, $-0.001$ and $+0.004$ bits per byte. In the run, the decay's rate at step 576 is $2^{-8}\times65/128\approx2.0\times10^{-3}$ and at step 640 $2^{-8}/128\approx3.1\times10^{-5}$, as logged. The run trained on $640\times16\times64=655{,}360$ tokens, 11.0 per parameter; the width-128 model, with 8.95 times the parameters, would need as many times the steps for the same ratio.
```check
rounds(Rational(20, 100)/Rational(34, 10000), "59")
rounds(Rational(67, 100)/Rational(24, 1000), "28")
same([Rational(3894 - 3909, 1000), Rational(3678 - 3695, 1000), Rational(3462 - 3463, 1000), Rational(3469 - 3465, 1000)], [Rational(-15, 1000), Rational(-17, 1000), Rational(-1, 1000), Rational(4, 1000)])
same(Rational(3500 - 3465, 1000), Rational(35, 1000))
holds(Rational(3651, 1000) < Rational(3695, 1000))
same(max(3463, 3465, 3462, 3469) - min(3463, 3465, 3462, 3469), 7)
holds(Rational(3459, 1000) < Rational(3509, 1000))
rounds(Rational(2*(4*128**2 + 3*128*352 + 2*128), 533120)*100, "75")
same(32*ceiling(Rational(8*128, 3)/32), 352)
rounds(Rational(84953088, 123587328)*100, "69")
rounds(Rational(9999745024, 123587328), "81")
same(Rational(2624 - 2590, 1000), Rational(34, 1000))
rounds(Rational(1, 2**8)*Rational(65, 128)*1000, "2.0")
rounds(Rational(1, 2**8)/128*10**5, "3.1")
rounds(Rational(55, 10**4)/Rational(51, 10**6), "108")
same(640*16*64, 655360)
rounds(Rational(655360, 59552), "11.0")
rounds(Rational(533120, 59552), "8.95")
rounds(log(1024), "6.93")
```
:::

## Elsewhere on this site {#elsewhere}

[Foundation Models, Module 17](../llm/module_17_EN.html#rebuilt) rebuilds the toy decoder from the modern parts and trains each variant; [Module 11](../llm/module_11_EN.html#mup) derives μP's rule for hidden matrices and sweeps an MLP in both parametrisations, and [its section on schedules](../llm/module_11_EN.html#schedules) explains warmup, decay and WSD; [Module 12](../llm/module_12_EN.html#spikes) provokes spikes and tests clipping and the z-loss. [AI Module 8](../ai/module_08_EN.html#s5) transfers a learning rate with μP in a case study, sets [the optimiser recipe](../ai/module_08_EN.html#s6) and [the stability measures](../ai/module_08_EN.html#s7) of a real plan, and [its Lab 2](../ai/module_08_EN.html#lab2) pretrains a small GPT on TinyStories. [AI Module 6](../ai/module_06_EN.html#s9) assembles the modern decoder block part by part, and [Maths for AI and LLMs, Module 6](../ai-maths/module_06_EN.html#adam) derives Adam. In this series, Module 3 made the step fast, Module 9 planned the run whose learning rate this lesson's sweep supplies, Module 10 watches these numbers in a real run and steers it through a spike, and Module 12 runs the 124M configuration.

## Exercises {#exercises}

:::: exercise A proxy for the 1B plan {#ex-4-1} ★
Module 9's 1B model has $L=22$, $d=2{,}048$, 32 heads of 64 with 4 key-value heads, $d_{\rm ff}=5{,}632$, $V=50{,}304$ and $T=2{,}048$. Why can its μP sweep not run at width 256 with heads of 64? At width 512, with 8 heads, 1 key-value head and $d_{\rm ff}=1{,}408$, what are the width multipliers, the initial spreads (0.02, and $0.02/\sqrt{2L}$ for the projections into the stream), the learning rates and AdamW decays of the hidden matrices, and the logits' multiplier? How much cheaper is a token of the proxy than one of the model, whose FLOPs per token are 7,538,737,152?
::: solution
At width 256 the proxy would have 4 heads of 64, and keeping the model's 8 query heads per key-value head would leave it half a key-value head. Width 512 has 8 heads and 1 key-value head, multi-query attention. Every hidden matrix then has four times its base fan-in: $2{,}048/512=4$ for the queries, keys, values, $w_1$ and $w_3$, $(32\times64)/(8\times64)=4$ for attention's output, and $5{,}632/1{,}408=4$ for $w_2$; so $m=4$ throughout. The spreads are $0.02/\sqrt4=0.01$ and $0.02/\sqrt{44}/2\approx0.00151$; the hidden matrices learn at $\eta/4$ with decay 0.4, so that rate times decay stays $0.1\eta$; the logits are multiplied by $512/2{,}048=1/4$. A block of the proxy has $2\times512^2+2\times512\times64+3\times512\times1{,}408=2{,}752{,}512$ multiplying weights, so a token costs $6\times(22\times2{,}752{,}512+50{,}304\times512)+12\times22\times512\times2{,}048=794{,}689{,}536$ FLOPs, 9.5 times fewer than the model's.
```check
same(Rational(256, 64), 4)
same(Rational(32, 4), 8)
same(Rational(4, 8), Rational(1, 2))
same(Rational(512, 64), 8)
same(Rational(8, 8), 1)
same([Rational(2048, 512), Rational(32*64, 8*64), Rational(5632, 1408)], [4, 4, 4])
same(Rational(2, 100)/sqrt(4), Rational(1, 100))
rounds(Rational(2, 100)/sqrt(44)/2, "0.00151")
same(Rational(1, 4)*Rational(4, 10), Rational(1, 10))
same(Rational(512, 2048), Rational(1, 4))
blkq_ = 2*512**2 + 2*512*64 + 3*512*1408
same(blkq_, 2752512)
fq_ = 6*(22*blkq_ + 50304*512) + 12*22*512*2048
same(fq_, 794689536)
rounds(Rational(7538737152, fq_), "9.5")
```
:::
::::

:::: exercise A different cooldown {#ex-4-2} ★★
Hägele and others' decay replaces the linear multiplier $1-u$, where $u$ is the share of the decay done, by $1-\sqrt u$. For the 124M run's decay of 3,815 steps, what is each multiplier halfway through the decay, how many steps does each take to halve the rate, and what is each one's mean over the decay? Write the core's `wsd` with this shape.
::: solution
Halfway, $u=\tfrac12$: the linear multiplier is 0.5 and $1-\sqrt{0.5}\approx0.293$. The linear one halves the rate after half the decay, 1,907.5 steps, so about 1,908; $1-\sqrt u=\tfrac12$ needs $u=\tfrac14$, about 954 steps. Over the decay the means are $\int_0^1(1-u)\,du=\tfrac12$ and $\int_0^1(1-\sqrt u)\,du=1-\tfrac23=\tfrac13$: the new shape spends a third less of the peak rate in the decay, and drops it faster at first. In code, only the last line of `wsd` changes:
```python norun
def wsd_sqrt(step, total, warmup, decay_frac=0.2):
    """Warmup-stable-decay with the decay shaped as 1 - sqrt(share of the decay done) (Hägele and others)."""
    if step < warmup:
        return (step + 1) / warmup
    decay_start = total - round(decay_frac * total)
    if step < decay_start:
        return 1.0
    return 1 - math.sqrt((step - decay_start) / (total - decay_start))
```
```check
u_ = symbols("u_", positive=True)
same(1 - Rational(1, 2), Rational(1, 2))
rounds(1 - sqrt(Rational(1, 2)), "0.293")
same(Rational(3815, 2), Rational(38150, 20))
rounds(Rational(3815, 2), "1907.5")
same(solve(Eq(1 - sqrt(u_), Rational(1, 2)), u_), [Rational(1, 4)])
rounds(Rational(3815, 4), "954")
same(integrate(1 - u_, (u_, 0, 1)), Rational(1, 2))
same(integrate(1 - sqrt(u_), (u_, 0, 1)), Rational(1, 3))
same(1 - Rational(1, 3)/Rational(1, 2), Rational(1, 3))
```
:::
::::

:::: exercise Why the embedding keeps its rate {#ex-4-3} ★★★
Under μP the hidden matrices' learning rate falls as $1/m$ while the tied embedding keeps $\eta$. (a) Adam moves each entry of an embedding row by about $\eta$ in a step. Show that the row's change relative to its initial spread does not depend on the width, and evaluate it at the compute block's peak rate. (b) The same matrix scores tokens: logit $z_j=e_j\cdot\hat x\times d_0/d$, with $\hat x$ the final norm's output, whose entries have size about 1. If the update of $e_j$ has entries of size $\eta$ with the signs of $\hat x$, show that the logit changes by about $\eta d_0$ at any width, and by $\eta d$ without the multiplier. (c) PyTorch's AdamW multiplies each weight by $1-\eta_g\lambda_g$ per step. Show that a hidden group with $\eta_g=\eta/m$ and $\lambda_g=\lambda m$ decays as the base model does, and find what share of its decay per step a hidden matrix of the 124M model would keep if $\lambda$ were left at 0.1.
::: solution
(a) The row starts with entries of spread $\sigma$, independent of the width, and moves by about $\eta$ per entry, so the relative change is about $\eta/\sigma$ whatever $d$ is: no width factor is needed. At the run's peak rate a step of $\eta=2^{-8}$ per entry against $\sigma=0.02$ is about 0.195, a fifth of the initial spread, for every token in the batch. (b) The update changes the logit by $\Delta e_j\cdot\hat x\times d_0/d\approx\eta\sum_{i=1}^d|\hat x_i|\times d_0/d\approx\eta d\times d_0/d=\eta d_0$: the $d$ terms add coherently, and the multiplier cancels their number. Without it the change is $\eta d$, three times larger at 768 than at 256, which is the drift μP removes. (c) $1-(\eta/m)(\lambda m)=1-\eta\lambda$, the base model's factor. With $\lambda$ left at 0.1 the factor is $1-\eta\lambda/m$: the 124M model's hidden matrices, at $m=3$ (and 2.91 for $w_2$), would keep a third (and 11/32) of their decay per step, a regularisation that weakens as the model widens, which is what Yang and others' rule that AdamW's decay be independent of the width forbids.
```check
eta3_, lam3_, m3_ = symbols("eta3_ lam3_ m3_", positive=True)
same(simplify(1 - (eta3_/m3_)*(lam3_*m3_) - (1 - eta3_*lam3_)), 0)
same(simplify(1 - (eta3_/m3_)*lam3_ - (1 - eta3_*lam3_/m3_)), 0)
rounds(Rational(1, 2**8)/Rational(2, 100), "0.195")
d3_, d03_ = symbols("d3_ d03_", positive=True)
same(simplify(eta3_*d3_*d03_/d3_), eta3_*d03_)
same(Rational(768, 256), 3)
same(1/Rational(32, 11), Rational(11, 32))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Under μP, why must `train_step` set each group's rate as the schedule's rate times the group's multiplier?
- [ ] So that the embedding learns more slowly than the hidden matrices
- [x] Otherwise every group gets the full rate, the hidden matrices learn $m$ times too fast, and their updates grow with the width as in standard parametrisation
- [ ] Because PyTorch's AdamW ignores the learning rate of all but the first group
> The core's `train_step` assigned one rate to every group, which silently undoes μP; `mup`'s README warns about it for hand-written schedulers.

? What shows, in a coordinate check, that μP is implemented correctly?
- [ ] The wider models reach a lower loss after a few steps
- [x] How far the activations move in a few steps stays about the same at every width
- [ ] The gradient norm grows in proportion to the width
> In the compute block the residual stream moved $3.0\times10^{-3}$ to $3.4\times10^{-3}$ at widths 32 to 256 under μP, and 59 times further at 256 than at 32 in SP.

? What can a warmup–stable–decay run do that a cosine schedule cannot?
- [ ] Train without a warmup
- [x] Branch a decay off any checkpoint of its stable phase, giving models for several lengths from one run
- [ ] Reach a lower loss than any cosine schedule
> A cosine schedule's shape is fixed by the run's length; in WSD the stable phase does not depend on it, as the compute block's branch at step 512 shows.
```
