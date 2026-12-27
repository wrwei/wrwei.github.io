---
title: Formula sheet
lead: Keep the conditions beside each equation.
---

## One device {#part1}

| Quantity | Formula | Conditions |
|---|---|---|
| AdamW step in PyTorch | $\theta\leftarrow\theta(1-\eta\lambda)-\eta\,\hat m/(\sqrt{\hat v}+\epsilon)$ | $\eta$ the step's learning rate, $\lambda$ the group's `weight_decay`, $\hat m$ and $\hat v$ the bias-corrected moments; the same as Foundation Models Module 5's update |
| A linear layer | $y=xW^\top+b$ | `nn.Linear` stores $W$ as $n_{\rm out}\times n_{\rm in}$, so a NumPy $xW$ matrix is transposed when ported |
| WSD multiplier at step $s$ | $(s+1)/w$ while $s<w$; 1 until $s_d$; then $(S-s)/(S-s_d)$ | steps counted from 0, $S$ steps, warmup $w$, decay from $s_d=S-\mathrm{round}(fS)$ over the last share $f$; the core's `wsd` with `min_ratio` 0 |
| Shrinking of a weight whose gradient is always zero | $\prod_t(1-\eta_t\lambda)\approx e^{-\lambda\sum_t\eta_t}$ | PyTorch's AdamW; for example an untied input embedding's row for a token that never appears |
| Unit in the last place | $2^{e-52}$ in float64, $2^{e-23}$ in float32 | for $2^e\le\lvert x\rvert<2^{e+1}$ |
| Resumable checkpoint | 12 bytes per parameter | float32 weights and AdamW's two moments, 4 bytes each |
| Bits per byte | $\sum_t\ell_t/(\ln2\sum_tb_t)$ | $\ell_t$ nats at target $t$; $b_t$ bytes its token stands for, 0 for end-of-text; compares models with different tokenizers |
| Nats per token from bits per byte | $\text{bits per byte}\times\ln2\times\text{bytes per token}$ | the same text, scored with one tokenizer |
| Uniform baseline | $\ln V$ nats per token, $\log_2V\times\text{tokens}/\text{bytes}$ bits per byte | every id equally likely; about a model's loss at initialisation |
| Token file size | $2D$ bytes as `uint16`, $4D$ as `uint32` | $D$ tokens, end-of-text tokens included; `uint16` while $V\le65{,}536$ |
| Share of tokens never a target | $(1-T/(n-T))^k\approx e^{-kT/n}$ | $k$ random windows of $T$ targets over $n$ tokens, drawn with replacement; $1/e\approx37\%$ after one epoch's worth, $kT=n$ |
| Documents held out by hash | held out if $\text{crc32}(\text{id})/2^{32}<s$; about $sN$, standard deviation $\sqrt{Ns(1-s)}$ | $N$ documents, held-out share $s$; the same split whatever the corpus's order or size |
| Model FLOPs utilisation | $\text{MFU}=\text{tokens/s}\times f/\text{peak}$ | $f$ stated with the figure; dense peak at the matrices' precision (989 TFLOP/s bf16 for the H100); whole optimiser steps after warm-up, median of many |
| FLOPs per token | $f=6N_{\rm mm}+12LdT$ | PaLM's count, `GPT.flops_per_token()`: multiplying weights (tied output layer in, embedding lookup out) and full $T\times T$ attention, no recomputation; a fused attention kernel executes $2LdT$ more |
| Hardware FLOPs utilisation | $\text{HFU}=\text{MFU}\times f_{\rm hw}/f$ | $f_{\rm hw}$ the FLOPs executed per token; checkpointing every block adds $2(2d^2+2d\,d_{kv}+2d\,d_{\rm ff})L+4LdT$ (PyTorch's non-reentrant checkpoint skips the last product) |
| Global batch | $B=b\,m\,W$ | sequences: $b$ per micro-batch, $m$ micro-batches per step, $W$ data-parallel ranks; dividing each micro-batch's mean loss by $m$ is exact only for equal token counts |
| Saved bytes per token per layer | $36d+8d_{kv}+16d_{\rm ff}+4h+8$ | the project's block in eager float32 with fused attention; $32d+4d_{kv}+8d_{\rm ff}+4h+8$ under bf16 autocast with float32 weights; a fused bf16 implementation keeps $12d+4d_{kv}+6d_{\rm ff}$ |
| AdamW memory traffic per parameter | 80 bytes unfused, 28 fused | float32, a decayed parameter (72 unfused without decay); for-loop and `foreach` move the same bytes |
| μP width multiplier | $m=n_{\rm in}/n_{\rm in,0}$ | Per hidden matrix: its fan-in over its fan-in at the base width $d_0$ (`mup`'s `width_mult()`) |
| μP for Adam, hidden matrices | rate $\eta/m$, spread $\sigma/\sqrt m$, AdamW decay $\lambda m$ | Embedding (tied output), gains and biases keep $\eta$ and $\sigma$; the decay grows because PyTorch's AdamW multiplies it by the rate |
| μP output multiplier | logits $\times\,d_0/d$ | Tied or untied output layer; heads added at a fixed head width keep attention's $1/\sqrt{d_h}$ |
| Update/weight ratio | $r=\lVert\theta_{t+1}-\theta_t\rVert/\lVert\theta_t\rVert$ | Over all matrices, embeddings included; follows the learning rate |
| KV cache per token | $2Lh_{kv}d_h\times2$ bytes | Keys and values in bf16; 36,864 bytes for the 124M model with $h_{kv}=12$ |

## Many devices {#part2}

| Quantity | Formula | Conditions |
|---|---|---|
| Ring all-reduce, bytes each rank sends | $2(W-1)n/W$ | buffer of $n$ bytes on each of $W$ ranks; 1.5 buffers on 4 ranks, 1.75 on 8, approaching 2 |
| Ring reduce-scatter or all-gather, bytes each rank sends | $(W-1)n/W$ | $n$ bytes in the whole buffer, summed or gathered; an all-reduce is one of each |
| Broadcast, bytes | $n$ out of the root | however the buffer is relayed; nccl-tests' bus-bandwidth factor 1 |
| DDP's gradient traffic per step | $2(W-1)/W\times gN$ bytes per GPU, $m$ times that without `no_sync` | $N$ parameters, $g$ bytes per gradient: 4 under autocast, 2 with `bf16_compress_hook`; 865 MB for the 124M model on 8 GPUs |
| Learning rate when the batch grows $\kappa$ times | SGD: $\kappa\eta$ (linear rule); Adam: $\sqrt\kappa\,\eta$, $\beta\to1-\kappa(1-\beta)$, $\epsilon\to\epsilon/\sqrt\kappa$ | Goyal and others (2017); Malladi and others (2022); starting points for a sweep, below the critical batch size |
| Model state per rank, ZeRO's count | $16N$; $(4+12/W)N$; $(2+14/W)N$; $16N/W$ | DDP, ZeRO-1, ZeRO-2, ZeRO-3 (FSDP) on $W$ ranks; bf16 weights and gradients beside an fp32 master and two fp32 moments (2 + 2 + 12 bytes) |
| Model state per rank, PyTorch's count | $16N$; $(8+8/W)N$; $(4+12/W)N$; $16N/W$ | The same stages when the fp32 weights are the only lasting copy, as under autocast and FSDP2 (4 + 4 + 8 bytes); activations come on top, unsharded |
| Elements through collectives | DDP $2N$ per step; ZeRO-1 and 2 $2N$; ZeRO-3 $3N$ per micro-batch | A ring sends $(W-1)/W$ of each pass from every rank; FSDP's gathers repeat for every micro-batch |
| FSDP bytes sent per rank | $S_{\rm FSDP}=\tfrac{W-1}{W}(2p+g)N$ | Per micro-batch, every group gathered twice; $p$ bytes per gathered weight, $g$ per reduced gradient; $p=2$, $g=4$ equals an fp32 DDP step, $2\tfrac{W-1}{W}\,4N$ |
| FSDP with the root kept gathered | $(3-\rho)N$ elements, $(3-\rho)/2$ of DDP | $\rho$ the root's share of the parameters, gathered once per micro-batch (FSDP2's default) |
| Resumable sharded checkpoint | $12N$ bytes, $12N/W$ written by each rank | fp32 weights and Adam's two moments; a tied matrix listed under two names is written twice |
| Tensor-parallel traffic per GPU | $8\,b\,T\,d\,(t-1)/t$ values per block per micro-batch | four ring all-reduces (two forward, two backward) over $t$ GPUs; the same bytes with sequence parallelism |
| Pipeline sends | $b\,T\,d$ values per micro-batch per stage boundary, each way | $b\,T\,d/t$ per GPU with scatter/gather under tensor parallelism; $v$ times the crossings with $v$ interleaved chunks per GPU |
| Pipeline bubble | $(p-1)/(m+p-1)$ of the step; $(p-1)/(vm+p-1)$ interleaved | GPipe and 1F1B with $p$ equal stages and $m$ micro-batches; $(p-1)/m$ of the busy time; independent of the backward pass's length |
| Micro-batches held by stage $i$ | $\min(p-i,\,m)$ under 1F1B; $m$ under GPipe | stages counted from $i=0$ |
| Context-parallel traffic per GPU | $2\,\tfrac{c-1}{c}\times2\,b\,T\,d_{kv}$ values per layer per micro-batch | all-gather of keys and values forward, reduce-scatter of their gradients backward, over $c$ GPUs; $d_{kv}$ per tensor-parallel rank; the same bytes by a ring |
| Ring attention hides its transfers | blocks of at least $(F/B)(d_{kv}/d)$ tokens | GPU of $F$ FLOP/s, link of $B$ bytes/s; Liu and others (2023), scaled for grouped-query attention |
| Rank of a worker | $\text{RANK}=g\,n_{\rm local}+\text{LOCAL\_RANK}$ | identical nodes; $g$ the node's rank in the rendezvous, $n_{\rm local}$ workers per node; ranks can change between restarts |
| Bus bandwidth of an all-reduce | $\text{busbw}=\text{algbw}\cdot2(n-1)/n$ | nccl-tests' definition, algbw = size/time over $n$ ranks; should approach the hardware bottleneck's bandwidth |
| Mean time between failures of a job | $M_N\approx M_8\cdot8/N$ | Kokolis and others (2025): falls in inverse proportion to the GPUs, most consistently from 32 up; 47.7 days for 8-GPU jobs, 7.9 hours measured for 1,024 |
| Synchronous checkpoint pause | $\delta=12N/\text{write bandwidth}$ | fp32 weights and Adam's two moments; 6.43 s for the 1B model at an assumed 2 GB/s; an asynchronous save pauses only for the copy to host memory |
| Exact time per checkpoint interval | $E=Me^{R/M}\bigl(e^{(\tau+\delta)/M}-1\bigr)$ | failures at random, also during saves and restarts; share lost $1-\tau/E$; to first order Foundation Models Module 20's $\delta/\tau+\tau/(2M)+R/M$ |

## The run {#part3}

| Quantity | Formula | Conditions |
|---|---|---|
| Tokens a budget buys | $D=3600\,H\,P\,\text{MFU}/f$ | $H$ GPU-hours, $P$ peak FLOP/s per GPU; $f$ counted as the assumed MFU counts it |
| Compute-optimal size | $N_{\rm opt}=\sqrt{C/120}$ | Chinchilla's convention $C=6ND$ at 20 tokens per parameter |
| Memory per GPU | $M_{\rm GPU}=sN+bT(La+4V)$ | $b$ sequences per micro-batch; $s$ = 16, $8+8/W$, $4+12/W$ or $16/W$ bytes per parameter for DDP, ZeRO-1, ZeRO-2, FSDP in PyTorch's count; $a=12d+4d_{kv}+6d_{\rm ff}$ bytes per token per layer, the estimate for compiled code with bf16 parameters; fp32 logits; plan to 90% of the GPU's memory |
| Saved bytes per token per layer, bf16 parameters | eager $26d+4d_{kv}+8d_{\rm ff}+4h+8$; compiled $14d+4d_{kv}+6d_{\rm ff}+4h+8$ | the project's block as FSDP2's mixed precision gives it; eager counted in Module 6, `torch.compile` on a CPU in Module 9; 1.67 and 1.07 times the estimate for the 1B block |
| Evaluation share | $E/(3\,nBT)$ | $E$ tokens evaluated every $n$ steps; a forward pass costs a third of a training step per token |
| Spike rule | flag step $t$ if $g_t>4\operatorname{median}(g_{t-50..t-1})$ or $\lvert\ell_t-\bar\ell\rvert>0.5$ nats | $g$ the gradient norm before clipping, $\ell$ the training loss, $\bar\ell$ its mean over the same 50 unflagged steps; armed after twice the warmup; thresholds above the healthy steps' largest excursions (2.72 times and 0.32 nats in Module 10) |
| Spike score (OLMo 2) | share of values with $\lvert x_t-\bar x\rvert\ge7\sigma$ over the previous 1,000 | Gaussian noise gives $\operatorname{erfc}(7/\sqrt2)\approx2.6\times10^{-12}$; applied to the loss and the gradient norm |
| Cost of a rollback | $(t_{\rm alarm}+\text{grace}-t_{\rm ckpt})$ steps retrained | $t_{\rm ckpt}$ the newest checkpoint saved before the alarm (none saved while an alarm is open); skipped batches cost data, not compute |
| Checkpoint average | $\bar\theta=\frac1k\sum_{j=1}^k\theta_{t_j}$ | the last $k$ saved weights, spaced apart (Sanyal and others: $k=5$); on Module 10's run the mean of the constant-rate run's last four matched or beat the decay by up to 0.006 bits per byte in six seeds; at 210 million parameters (Hägele and others) and in Foundation Models' toy it fell short |
| Adam's second moment after one large gradient | $v/v_0=\beta_2+(1-\beta_2)r^2$, excess shrinking by $\beta_2$ a step | $r$ the step's gradient norm over the usual one, at most $c/\text{median}$ under clipping at $c$; a simple model in which every coordinate scales with the norm |
| Tokens before step $s$ with a batch ramp | $b_1\min(s,s_r)+b_2\max(0,s-s_r)$ | $b_1$ tokens per step for the first $s_r$ steps, $b_2$ after; schedules written in tokens keep the warmup's and the decay's share of the data |
| A law through runs that double | $2^\beta=\frac{L_1-L_2}{L_2-L_3}$, $E=L_3-\frac{L_2-L_3}{2^\beta-1}$ | Held-out losses after $D$, $2D$, $4D$ tokens at one model size, $L(D)=E+B/D^\beta$; then $L(D)=E+(L_3-E)(D_3/D)^\beta$ |
| Standard error of an accuracy, lm-evaluation-harness | $s/\sqrt n=\sqrt{p(1-p)/(n-1)}$ | Version 0.4.13, any metric aggregated by `mean`; bootstrapped (100,000 resamples) only for metrics without a closed form |
| Multiple-choice scores of a choice | sum $\ell$; $\ell/\text{characters}$ (`acc_norm`); $\ell-\ell_\varnothing$ (`acc_mutual_info`) | $\ell$ the choice's summed log-likelihood after the prompt; the harness counts characters without the leading space and takes $\ell_\varnothing$ after an empty context (a prefix token); OLMES counts the space and conditions on `Answer:` |
| n-grams in an item | $w-n+1$ | An item of $w$ words; 13-grams: $w-12$ |
| safetensors file size | $8+N+\sum_i\text{bytes}_i$ | $N$ the JSON header's length, padded with spaces to a multiple of 8; the 124M model in float32: $8+12{,}224+494{,}349{,}312$ |
| RoPE rows, core to Llama layout | new row $hd_h+r\,d_h/2+i$ ← old row $hd_h+2i+r$ | For $W_q$ and $W_k$ only, head $h$, $i<d_h/2$, $r\in\{0,1\}$: interleaved pairs to the halves that `rotate_half` turns |
| Loss at initialisation | $\ell_1\approx\ln V+\tfrac12(0.02\sqrt d)^2$ | Logits of spread $0.02\sqrt d$, from embedding rows of spread 0.02 against a final norm's output of size 1; 10.98 for the series' 124M model ($\ln V=10.83$) |
| Micro-batches skipped by a rollback | $(s_d-s_b)\,m+k$ | $s_d$ steps drawn when the rule gives up, $s_b$ the checkpoint returned to, $m$ micro-batches per step, $k$ the skip already applied if the run resumed from $s_b$ |
| Loss memory at the start of the backward pass | $22V$ bytes per token computed eagerly with the z-loss; about $4.5V$ compiled | Eager: the bf16 logits, their fp32 copy and the log-probabilities, and three fp32 temporaries of the log-sum-exp's gradient; compiled, measured on a CPU; at $b=64$, $T=1{,}024$, $V=50{,}304$: 72.5 GB eager, 14.8 GB compiled |
| Paired comparison of two models on one test (McNemar) | $z=(n_{10}-n_{01})/\sqrt{n_{10}+n_{01}}$ | $n_{10}$ items only the first gets right, $n_{01}$ only the second; the items both get right or wrong carry no noise |
