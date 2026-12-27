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
| Warmup–stable–decay | $s(t)=(t+1)/t_{\rm w}$; 1; $(S-t)/(S-t_{\rm d})$ | Warmup $t<t_{\rm w}$; stable $t<t_{\rm d}=S-\mathrm{round}(0.2S)$; linear decay to 0 (`core.wsd`) |
| Update/weight ratio | $r=\lVert\theta_{t+1}-\theta_t\rVert/\lVert\theta_t\rVert$ | Over all matrices, embeddings included; follows the learning rate |
| KV cache per token | $2Lh_{kv}d_h\times2$ bytes | Keys and values in bf16; 36,864 bytes for the 124M model with $h_{kv}=12$ |
