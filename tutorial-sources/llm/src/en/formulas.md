---
title: Formula sheet
lead: Keep the conditions beside each equation.
---

## What a foundation model is {#part1}

| Quantity | Formula | Conditions |
|---|---|---|
| Chain rule | $p(x_1,\dots,x_T)=\prod_tp(x_t\mid x_{<t})$ | Conditional probabilities for the first $T$ tokens. Include the end token to score stopping. |
| Cross-entropy | $\mathcal L=-\frac1T\sum_t\log_2p(x_t\mid x_{<t})$ | A held-out text with $T>0$ scored tokens. Use $\ln$ for nats. One bit $=\ln2\approx0.693$ nats. |
| Perplexity | $2^{\mathcal L}$, or $e^{\mathcal L}$ in nats | Per token. |
| Bits per byte | $\dfrac{-\log_2p(x_1,\dots,x_T)}{\text{bytes}}=\text{bits per token}\times\text{tokens per byte}$ | Use the same nonempty byte string and boundary conventions. This scores one encoding. Other token sequences may decode to the same text. |
| n-gram estimate | $p(w\mid c)=\#(c,w)/\#(c)$ | The context $c$ has $n-1$ tokens. Count only occurrences with a following token. An unseen continuation gets zero if $\#(c)>0$. If $\#(c)=0$, the estimate is undefined. |
| Add-$k$ smoothing | $p_k(w\mid c)=\dfrac{\#(c,w)+k}{\#(c)+kV}$ | Vocabulary size $V$, pseudocount $k>0$. Add-one sets $k=1$. For $\#(c)=0$ each word gets $1/V$. |
| Cross-entropy and KL | $H(p,q)=H(p)+\mathrm{KL}(p\,\Vert\,q)\ge H(p)$ | Finite vocabulary, same context. Equality holds exactly when $q=p$. If $p(x)>0$ and $q(x)=0$, the loss is infinite. |
| Entropy per token | $H(\text{sentence})/\mathbb E[\text{length}]$ | Long-run rate for independent, identically distributed sentences of finite mean length and entropy. Count the unique end marker in the length. |
| Cosine similarity | $\dfrac{u\cdot v}{\lVert u\rVert\,\lVert v\rVert}$ | Both vectors must be nonzero. The similarity is 1 when they point in the same direction. |
| Embedding parameters | $Vd$, or $2Vd$ with an untied output layer | Vocabulary $V$, width $d$. |
| Unigram segmentation | $\mathrm{best}(i)=\max_{j<i}\mathrm{best}(j)\,p(x_{j:i})$ | Viterbi recurrence with $\mathrm{best}(0)=1$. The piece $x_{j:i}$ spans characters $j+1$ to $i$. Give missing pieces zero probability. |

## The model and its objective {#part2}

| Quantity | Formula | Conditions |
|---|---|---|
| Causal attention | $\mathrm{softmax}\big(QK^\top/\sqrt d+M\big)V$ | One head with key width $d$. Set $M_{tj}=-\infty$ for $j>t$ and 0 otherwise. Apply softmax by row. |
| Parameters of a block | $\approx12d^2$, comprising $4d^2$ in attention and $8d^2$ in the MLP | Full query, key, value and output projections. Two MLP matrices with hidden width $4d$. Biases and gains excluded. |
| Parameters of a decoder | $\approx12Ld^2+Vd$. Add $Vd$ for untied output weights and $Td$ for learned positions. | For $L$ such blocks, vocabulary size $V$ and context length $T$. |
| Training compute | $C\approx6ND$ | Treat $N$ weights as dense matrices used once per token. For each of $D$ tokens, estimate $2N$ FLOPs forward and $4N$ backward. Embedding lookups cost less. Attention scores and value mixing are extra. |
| Attention's own FLOPs | $\approx4Ldt$ for a position that sees $t$ tokens, averaging $\approx2LTd$ per token in the forward pass | Count only query–key products and value mixing. Skipping masked pairs gives a mean of $2Ld(T+1)$ over $T$ causal positions. |
| Gradient of the next-token loss | $\partial\mathcal L/\partial z=\mathrm{softmax}(z)-\mathrm{onehot}(y)$ | One target $y$, logits $z$, loss in nats. For bits divide by $\ln 2$. For a mean loss divide by the number of scored positions as well. |
| AdamW | $\theta\leftarrow\theta-\eta\Big(\dfrac{\hat m}{\sqrt{\hat v}+\epsilon}+\lambda\theta\Big)$, with $\hat m=\dfrac{m}{1-\beta_1^t}$, $\hat v=\dfrac{v}{1-\beta_2^t}$ | Moving averages $m,v$ of $g,g^2$ start at zero, $t\ge1$. Module 5 uses $\lambda=0$ for biases. |
| Temperature | $p_i\propto e^{z_i/\tau}$ | For $\tau>0$, finite logits retain positive probability. As $\tau\to0^+$, mass splits equally among maxima. A unique maximum gives greedy decoding. $\tau>1$ flattens the distribution. |
| Masked language modelling | Select about 15% of eligible tokens. Of these, assign 80% to `[MASK]`, 10% to random replacement and 10% to keeping the original. | BERT token loss uses all selected positions. A random replacement can match the original token. |
| Span corruption | About 15% of tokens dropped in spans of mean length 3, each replaced by a sentinel | In the T5 illustration, each target span follows its sentinel and a final sentinel ends the sequence. |
| Fill-in-the-middle (PSM) | `<PRE>` prefix `<SUF>` suffix `<MID>` middle `<EOT>` | Cut selected documents at two random character boundaries and train left to right on all pieces. [Bavarian et al.](https://arxiv.org/abs/2207.14255) suggest a 50% to 90% FIM rate. SPM uses `<PRE>` `<SUF>` suffix `<MID>` prefix middle `<EOT>`. |
| Multi-token prediction | $\mathcal L_n=-\sum_t\sum_{i=1}^n\log p_i(x_{t+i}\mid x_{\le t})$ | Shared trunk, $n$ parallel heads. Omit targets beyond the sequence. DeepSeek-V3 instead adds a sequential prediction loss weighted by $\lambda=0.3$ and later 0.1. |

## Data {#part3}

| Quantity | Formula | Conditions |
|---|---|---|
| Precision and recall of a filter | precision $=\dfrac{\text{junk removed}}{\text{removed}}$, recall $=\dfrac{\text{junk removed}}{\text{junk}}$ | Junk is the positive class. Each ratio requires a nonzero denominator. |
| Jaccard similarity | $J(A,B)=\dfrac{\lvert A\cap B\rvert}{\lvert A\cup B\rvert}$ | Sets of distinct strings of $n$ consecutive words, with $A\cup B\ne\varnothing$. |
| MinHash | $P\big(\min h(A)=\min h(B)\big)=J(A,B)$ | Nonempty sets. Use the same uniform random permutation $h$ of their union for both sets. Distinct elements never tie. |
| MinHash estimate | Fraction of $k$ rows with matching minima, standard deviation $\sqrt{J(1-J)/k}$ | Use $k\ge1$ independent ideal MinHash permutations. The standard deviation uses the true similarity $J$. |
| LSH candidates | $P(s)=1-(1-s^r)^b$ | For similarity $s$, split independent rows into $b$ bands of $r$ rows. Assume no extra bucket collisions. At the usual threshold $s=b^{-1/r}$, $P=1-(1-1/b)^b$ tends to $1-1/e$ for large $b$. Only $b,r\ge2$ give an S-curve, steepest at $s^r=(r-1)/(rb-1)$. |
| n-grams in an item | $\max(0,L-n+1)$ | Count starting positions, including repeats, for $L$ tokens and $n\ge1$. |
| Temperature sampling | $p_i=\dfrac{q_i^{1/\tau}}{\sum_jq_j^{1/\tau}}$ | Shares $q_i\ge0$ sum to 1. For $\tau>0$ zero shares stay zero. $\tau=1$ preserves the mixture. As $\tau\to\infty$ sampling becomes uniform over sources with $q_i>0$. |
| Epochs of a source | $\dfrac{\text{weight}\times\text{training tokens}}{\text{tokens in the source}}$ | Expected passes over a nonempty source with a fixed token share. [Muennighoff et al.](https://arxiv.org/abs/2305.16264) (2023) saw little loss penalty up to about 4 epochs for whole datasets at fixed compute. |

## Scale {#part4}

| Quantity | Formula | Conditions |
|---|---|---|
| Power law | $y=cx^{-\alpha}$, a line of slope $-\alpha$ on log–log axes | For $x,c>0$, multiplying $x$ by 10 multiplies $y$ by $10^{-\alpha}$. |
| Scaling law | $L(N,D)=E+\dfrac{A}{N^\alpha}+\dfrac{B}{D^\beta}$ | Positive parameter and training token counts $N,D$. Fit the constants to a specific corpus and training setup. |
| Refitted Chinchilla law | $L=1.8172+\dfrac{482.01}{N^{0.3478}}+\dfrac{2085.43}{D^{0.3658}}$ | Fit to reconstructed Chinchilla data by [Besiroglu et al. (2024)](https://arxiv.org/pdf/2404.10102#page=2). Use counts for $N,D$ and nats per token for loss. |
| Compute-optimal split | $N_{\text{opt}}=G(C/6)^a$, $D_{\text{opt}}=G^{-1}(C/6)^b$ | Fix $C=6ND$ with $A,B,\alpha,\beta>0$. Then $a=\beta/(\alpha+\beta)$, $b=\alpha/(\alpha+\beta)$ and $G=(\alpha A/(\beta B))^{1/(\alpha+\beta)}$. The model term is $\beta/\alpha$ times the data term. |
| Twenty tokens per parameter | $C=6N\cdot20N$, so $N=\sqrt{C/120}$ | A rule of thumb from Chinchilla's budgets. |
| Inference cost | $\approx2N$ FLOPs per generated token | One decoding step with a KV cache. Count $N$ active dense weights as one multiply-add each. Attention over cached keys and values costs extra. |
| Cosine schedule | $\eta(t)=\eta_{\min}+\tfrac12(\eta_{\max}-\eta_{\min})\Bigl(1+\cos\dfrac{\pi(t-W)}{S-W}\Bigr)$ | After warmup, $W\le t\le S$ with $0\le W<S$. |
| Noise floor of SGD | Excess loss $\tfrac12hV$, with $V=\dfrac{\eta\sigma^2}{h(2-\eta h)}$ | Stationary expectation on a scalar quadratic with $h>0$ and fixed $0<\eta h<2$. Additive gradient noise is independent across steps, mean zero, variance $\sigma^2$. |
| Gradient noise scale | $B_{\text{noise}}=\operatorname{tr}(\Sigma)/\lVert G\rVert^2$ | [Simple estimate](https://arxiv.org/abs/1812.06162) with nonzero mean gradient $G$ and single-example gradient covariance $\Sigma$. Averaging independent examples reduces variance inversely with batch size. |
| Steps and tokens against batch | $S=S_{\min}(1+B_{\text{noise}}/B)$, $D=D_{\min}(1+B/B_{\text{noise}})$ | Planning model with $D_{\min}=S_{\min}B_{\text{noise}}$. Express $B$ and $B_{\text{noise}}$ in tokens. At $B=B_{\text{noise}}>0$ both costs double relative to their limits. |
| μP for Adam | Multiply the hidden matrix learning rate and the output matrix contribution to logits by $n_0/n$ | Module 11's simplified example at width $n$ and base width $n_0$. The input layer and biases keep the base rate. |
| Gradient clipping | $g\leftarrow g\min(1,c/\lVert g\rVert)$ | Use the global norm for $g\ne0$ and threshold $c>0$. Leave the zero gradient unchanged. |
| z-loss | $\lambda(\ln Z)^2$, $Z=\sum_je^{z_j}$ | PaLM used $\lambda=10^{-4}$. Adding the same constant to all logits leaves cross-entropy unchanged but can change this penalty. |
| Mixed-precision AdamW memory | $2+2+4+4+4=16$ bytes per parameter | Example with bf16 weights and gradients, fp32 master weights and two fp32 moments. Excludes activations and temporary buffers. |
| GPU-hours | $\dfrac{6ND}{\text{peak}\times\text{MFU}\times3600}$ | Estimate with peak FLOP/s per GPU and MFU as a fraction. The worked example assumes 40%. Use the same FLOP convention in the numerator and MFU. |
| Optimiser state of an $n\times m$ matrix | AdamW $2nm$, Lion and Muon $nm$, Adafactor without momentum $n+m$, Shampoo statistics $n^2+m^2$ | Counts exclude cached matrix roots. With fp32 and $n=m=4{,}096$, AdamW takes 134 MB and Adafactor takes 32.8 kB. |
| Adafactor second moment | $\hat v_{ij}=r_ic_j/\sum_kr_k$ | Moving averages $r_i,c_j$ of squared-gradient row and column sums. Require a positive total or add a small stabiliser before factoring. |
| Lion | $\theta\leftarrow\theta-\eta\big(\mathrm{sign}(\beta_1m+(1-\beta_1)g)+\lambda\theta\big)$, then $m\leftarrow\beta_2m+(1-\beta_2)g$ | Defaults $\beta_1=0.9$, $\beta_2=0.99$. [Lion's authors](https://arxiv.org/pdf/2302.06675#page=14) suggest trying 1/10 to 1/3 of AdamW's learning rate with a corresponding 3 to 10 times larger decay coefficient. |
| Shampoo | $W\leftarrow W-\eta\,L^{-1/4}GR^{-1/4}$, with $L\leftarrow L+GG^\top$, $R\leftarrow R+G^\top G$ | For $W$ of size $n\times m$, initialise $L=\epsilon I_n$, $R=\epsilon I_m$ with $\epsilon>0$. Update both before applying the inverse roots. Dense inverse roots cost order $n^3+m^3$, so implementations can reuse them for several steps. |
| Muon | $M\leftarrow\mu M+G$, $W\leftarrow W-\eta\,\mathrm{NS}(M)$, $\mathrm{NS}(M)\approx UV^\top$ for $M=U\Sigma V^\top$ | Hidden matrices, compact SVD. The update direction is zero for $M=0$. Otherwise start at $X=M/\lVert M\rVert_F$ and repeat $X\leftarrow aX+b(XX^\top)X+c(XX^\top)^2X$ five times with $(a,b,c)=(3.4445,-4.7750,2.0315)$. [Liu et al.](https://arxiv.org/pdf/2502.16982#page=6) scale the update by $0.2\sqrt{\max(n,m)}$ for an $n\times m$ matrix. |

## Using and understanding foundation models {#part5}

| Quantity | Formula | Conditions |
|---|---|---|
| An answer's log-likelihood | $\sum_t\log p(a_t\mid\text{prompt},a_{<t})$ | Sum over answer tokens. To normalise, divide by the nonzero token or character count. |
| Standard error of an accuracy | $\mathrm{SE}=\sqrt{p(1-p)/n}$, approximate 95% interval $\hat p\pm1.96\,\widehat{\mathrm{SE}}$ | Use $n>0$ independent Bernoulli trials with common accuracy $p$. Estimate with the sample share $\hat p$. Prefer Wilson for small samples or near 0 or 1. |
| Paired difference | $(a-b)/n$, standard error $\sqrt{a+b-(a-b)^2/n}\,/\,n$ | Same $n$ independent questions for both models. Count $a$ questions only the first model gets right and $b$ only the second gets right. Plug-in error estimate, unreliable with few disagreements. |
| Questions needed | $n\approx z^2\sigma^2/h^2$ | Normal approximation for interval half-width $h>0$ and critical value $z$. For independent sets of size $n$ each with equal accuracy $p$, use $\sigma^2=2p(1-p)$. For paired results use disagreement rate minus squared accuracy gap. |
| LoRA update | $W'=W+\dfrac{\alpha}{r}BA$, with $r(d_{\text{in}}+d_{\text{out}})$ trained parameters | Freeze $W$, choose rank $r>0$ and initialise $B$ to zero. Shapes are $r\times d_{\text{in}}$ for $A$ and $d_{\text{out}}\times r$ for $B$. |
| Distillation loss | $\tau^2\,\mathrm{CE}\big(\mathrm{softmax}(z_t/\tau),\mathrm{softmax}(z_s/\tau)\big)$ | Fixed teacher and $\tau>0$. With natural logs, the student logit gradient is $\tau(p_s-p_t)$ for the two softened distributions. At high temperature the $\tau^2$ factor roughly preserves its scale. |
| CLIP loss | $\tfrac12\big(\mathrm{CE}_{\text{rows}}+\mathrm{CE}_{\text{columns}}\big)$ of $S/\tau$ | $S$ contains cosine similarities of nonzero image and text embeddings, paired on the diagonal. Average each direction's cross-entropy over the batch, with $\tau>0$. |
| Patches | $(H/P)\times(W/P)$ tokens of $P^2C$ numbers | An $H\times W$ image with $C$ channels. Nonoverlapping $P\times P$ patches tile the image exactly. Count before projection or extra tokens. |
| Active parameters of a mixture of experts | Shared parameters $+\,k\times$ the size of one expert, per layer | Each token uses $k$ out of $N$ equally sized experts in the layer. |
| Load-balancing loss | $\alpha N\sum_if_iP_i$ | [Top-1 routing](https://arxiv.org/abs/2101.03961). Let $f_i$ be the fraction routed to expert $i$ and $P_i$ its mean router probability. For $f=P$ and $\alpha>0$ the loss is at least $\alpha$, with equality for uniform routing. This bound need not hold for $f\ne P$. |
| State-space model | $h_t=Ah_{t-1}+Bx_t$, $y_t=Ch_t=\sum_{k=0}^tCA^kBx_{t-k}$ | Fixed matrices, $t\ge0$, $h_{-1}=0$. The same recurrence gives a convolution. Input-dependent matrices generally need a scan or recurrence instead. |
| Superposition readout | $\max(0,\,w_j\cdot h+b)$ | For unit feature vectors, the interference coefficient is $w_j\cdot w_i=\cos\theta$. Multiply by the activation of feature $i$ to get its contribution before the nonlinearity. |

## Pretraining in depth {#part6}

| Quantity | Formula | Conditions |
|---|---|---|
| Pre-norm block | $x\leftarrow x+F(\mathrm{Norm}(x))$, and a final norm before the output layer | $F$ is attention or the MLP. Post-norm uses $x\leftarrow\mathrm{Norm}(x+F(x))$. |
| RMSNorm | $g\odot x\big/\sqrt{\tfrac1d\sum_jx_j^2+\epsilon}$ | Learned gain $g$ has $d$ entries, $\epsilon>0$. With zero input mean this matches bias-free LayerNorm using the same gain and stabiliser. |
| RoPE angles | Pair $i$ at position $t$ turned by $t\theta_i$, with $\theta_i=b^{-2i/d_h}$ | Even head width $d_h$, $i=0,\dots,d_h/2-1$. Rotate queries and keys. The original base was $b=10{,}000$. Llama 3 uses 500,000. |
| RoPE score of one pair | $(q\cdot k)\cos(\Delta\theta)+(q_1k_2-q_2k_1)\sin(\Delta\theta)$ | Hold query and key contents fixed. The unscaled dot product depends on positions $t,s$ only through their signed offset $\Delta=t-s$. |
| SwiGLU MLP | $\big(\mathrm{SiLU}(xW_1)\odot xW_3\big)W_2$, hidden width $\approx\tfrac83d$ | $\mathrm{SiLU}(z)=z\,\sigma(z)$. Before rounding, the three matrices match the $8d^2$ weights of a two-matrix MLP of width $4d$. In Llama 2 7B, rounding up to a multiple of 256 gives 11,008 at $d=4{,}096$. |
| KV cache per token | $2\,L\,h_{kv}\,d_h$ numbers, 2 bytes each in bf16 | Each of $L$ layers has $h_{kv}$ key-value heads of width $d_h$. With $h$ query heads, $h_{kv}=h$ for multi-head and $h_{kv}=1$ for multi-query attention. |
| Loss along the context | $L(t)\approx a+b\,t^{-c}$ | Mean loss at position $t\ge1$. [Kaplan et al.](https://arxiv.org/pdf/2001.08361#page=25) fitted $4.0+3.2\,t^{-0.47}$ and $2.3+5.4\,t^{-0.62}$ nats for the smallest and largest models plotted. |
| In-context learning score | $L(500)-L(50)$ | A more negative score means a larger drop in mean loss from position 50 to 500. [Olsson et al.](https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html) observed about $-0.4$ nats after the transition in many models. |
| Attention on one match | $w=\dfrac{e^m}{e^m+n-1}$, so $m=\ln\dfrac{w(n-1)}{1-w}$ | For $n\ge2$ and $0<w<1$, give one key score $m$ and the rest zero. Weight 0.85 needs $m\approx3.93$ for 10 keys and 6.33 for 100. |
| Exact induction rule | $p(x)=\dfrac{\#\{j<t:s_j=s_t,\ s_{j+1}=x\}}{\#\{j<t:s_j=s_t\}}$ | Use the empirical distribution of tokens that followed earlier occurrences of $s_t$. At a first occurrence the denominator is zero and the rule abstains. |
| Padding waste | $1-\sum_jn_j/(RT)$ | Each document occupies its own rows. The $n_j$ real tokens of document $j$ exclude padding. Total capacity $RT>0$. |
| Pairs across documents | $1-\dfrac{\sum_j\ell_j(\ell_j+1)}{T(T+1)}$ | Fraction of causal query–key pairs that cross document boundaries, including self-pairs in the denominator. Each segment is from a different document and $\sum_j\ell_j=T$. No document mask. |
| Attention's share of the FLOPs | $\dfrac{T}{12d+T}$ | Approximate causal forward cost for long sequences, skipping masked pairs. Compare $2LTd$ for attention scores and mixing with $2N\approx24Ld^2$ for block weights. Excludes the vocabulary projection. |
| RoPE wavelength | $\lambda_i=2\pi/\theta_i=2\pi b^{2i/d_h}$ | A continuous wavelength in token spacings. Positions $0,\dots,T-1$ span $(T-1)/\lambda_i$ turns, less than one if $\lambda_i>T-1$. Actual offsets are integers. |
| Position interpolation | $t\to t/\kappa$, with $\kappa=T'/T$ | Extending to $T'>T$ gives a maximum offset $(T'-1)/\kappa=T-1/\kappa$, slightly above $T-1$. To align endpoints exactly, multiply positions by $(T-1)/(T'-1)$ instead. |
| YaRN | For $r_i\le1$ divide $\theta_i$ by $\kappa$. For $r_i\ge32$ keep $\theta_i$. Use $\sqrt{1/\tau}=0.1\ln\kappa+1$. | [YaRN](https://arxiv.org/abs/2309.00071) uses the heuristic $r_i=T/\lambda_i$. Blend frequencies linearly in $r_i$ between thresholds. Divide attention logits by $\tau$. |
| Linear decay to zero | $\eta(t)=\eta_0\dfrac{S-t}{S-S_0}$ | For $0\le S_0<S$ and $S_0\le t\le S$, from rate $\eta_0$ at step $S_0$ to zero at step $S$. |
| Checkpoint overhead | $\approx\dfrac{\delta}{\tau}+\dfrac{\tau}{2M}+\dfrac{R}{M}$ | First-order cost per unit of useful work. Save pause $\delta$, useful interval $\tau$, mean time between failures $M$, restart time $R$. Assume $\delta\ll\tau\ll M$, rare failures uniform within the interval and none during saves or restarts. |
| Young's interval | $\tau^*=\sqrt{2\delta M}$, save and replay overhead $\approx\sqrt{2\delta/M}$ | Minimises the first-order estimate with fixed restart cost. Saving and replay contribute equally. [Daly (2006)](https://doi.org/10.1016/j.future.2004.11.016) refines Young's 1974 model. |
| Mean time between failures of a job | $M\propto1/N_{\text{GPU}}$ | GPUs fail independently at the same constant rate. Any failure stops the job. Kokolis et al. projected 1.8 hours at 16,384 GPUs from one cluster's rate. |
| Training state to save | $3\times4=12$ bytes per parameter for these arrays | Example at a step boundary. Save one fp32 master weight and both fp32 Adam moments. Regenerate bf16 weights. For 405 billion parameters the arrays total 4.86 TB before metadata, random states, data position or extra copies. |
| Variance of an average of $k$ checkpoints | $\dfrac{V}{k^2}\Bigl(k+2\sum_{j=1}^{k-1}(k-j)\rho^j\Bigr)$ | One parameter measured at $k\ge1$ checkpoints with common variance $V$ and lag-$j$ correlation $\rho^j$. The variance is $V/k$ for independent values and $V$ for $\rho=1$. |
