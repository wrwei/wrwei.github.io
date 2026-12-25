---
title: Formula sheet
lead: Keep the conditions beside each equation.
---

## What a foundation model is {#part1}

| Quantity | Formula | Conditions |
|---|---|---|
| Chain rule | $p(x_1,\dots,x_T)=\prod_tp(x_t\mid x_{<t})$ | Any sequence model. |
| Cross-entropy | $\mathcal L=-\frac1T\sum_t\log_2p(x_t\mid x_{<t})$ | A held-out text of $T$ tokens; in bits, or in nats with $\ln$; 1 bit $=\ln2\approx0.693$ nats. |
| Perplexity | $2^{\mathcal L}$, or $e^{\mathcal L}$ in nats | Per token. |
| Bits per byte | $\dfrac{-\log_2p(\text{text})}{\text{bytes}}=\text{bits per token}\times\text{tokens per byte}$ | Compares models with different tokenizers. |
| n-gram estimate | $p(w\mid c)=\#(c,w)/\#(c)$ | Context $c$ of $n-1$ tokens; zero for pairs unseen in training. |
| Add-$k$ smoothing | $p_k(w\mid c)=\dfrac{\#(c,w)+k}{\#(c)+kV}$ | $V$ words in the vocabulary; $k=1$ is add-one. |
| Cross-entropy and KL | $H(p,q)=H(p)+\mathrm{KL}(p\,\|\,q)\ge H(p)$ | Equality only when $q=p$. |
| Entropy per token | $H(\text{sentence})/\mathbb E[\text{length}]$ | Independent sentences, each ending in an end token that occurs nowhere else. |
| Cosine similarity | $\dfrac{u\cdot v}{\|u\|\,\|v\|}$ | 1 for vectors pointing the same way. |
| Embedding parameters | $Vd$, or $2Vd$ with an untied output layer | Vocabulary $V$, width $d$. |
| Unigram segmentation | $\mathrm{best}(i)=\max_{j<i}\mathrm{best}(j)\,p(x_{j:i})$ | $\mathrm{best}(0)=1$; $x_{j:i}$ is the piece made of characters $j+1$ to $i$; the Viterbi algorithm over positions in the word. |

## The model and its objective {#part2}

| Quantity | Formula | Conditions |
|---|---|---|
| Causal attention | $\mathrm{softmax}\big(QK^\top/\sqrt d+M\big)V$ | $M_{tj}=-\infty$ for $j>t$ and 0 otherwise; one head of width $d$. |
| Parameters of a block | $\approx12d^2$: $4d^2$ in attention, $8d^2$ in the MLP | Without biases and gains; an MLP four times wider than $d$. |
| Parameters of a decoder | $\approx12Ld^2+Vd$, plus $Vd$ if the output layer is untied, and $Td$ for learned positions | $L$ blocks of width $d$, vocabulary $V$, context $T$. |
| Training compute | $C\approx6ND$ | $N$ parameters, $D$ tokens: $2N$ FLOPs forward and $4N$ backward per token. |
| Attention's own FLOPs | $\approx4Ldt$ forward at a position that sees $t$ tokens; $\approx2LTd$ per token averaged over a causal sequence | Context length $T$; left out of $6ND$. |
| Gradient of the next-token loss | $\partial\mathcal L/\partial z=\mathrm{softmax}(z)-\mathrm{onehot}(y)$ | Logits $z$ and target $y$ at one position, before averaging. |
| AdamW | $\theta\leftarrow\theta-\eta\Big(\dfrac{\hat m}{\sqrt{\hat v}+\epsilon}+\lambda\theta\Big)$, with $\hat m=\dfrac{m}{1-\beta_1^t}$, $\hat v=\dfrac{v}{1-\beta_2^t}$ | $m$, $v$ moving averages of $g$ and $g^2$; decay on weight matrices only. |
| Temperature | $p_i\propto e^{z_i/\tau}$ | $\tau\to0$ gives greedy decoding; $\tau>1$ flattens. |
| Masked language modelling | 15% selected: 80% [MASK], 10% random, 10% kept | Loss at the selected positions only. |
| Span corruption | About 15% of tokens dropped in spans of mean length 3, each replaced by a sentinel | Targets: each sentinel with its span, then a final sentinel. |
| Fill-in-the-middle (PSM) | `<PRE>` prefix `<SUF>` suffix `<MID>` middle `<EOT>` | A share of documents, the FIM rate (50% to 90% recommended), cut at two random characters; trained left to right with the loss on every piece. SPM order: `<PRE>` `<SUF>` suffix `<MID>` prefix middle `<EOT>`. |
| Multi-token prediction | $\mathcal L_n=-\sum_t\sum_{i=1}^n\log p_i(x_{t+i}\mid x_{\le t})$ | $n$ output heads on a shared trunk, head $i$ predicting token $t+i$; DeepSeek-V3 adds one sequential module's cross-entropy, weighted by $\lambda=0.3$ and later 0.1. |

## Data {#part3}

| Quantity | Formula | Conditions |
|---|---|---|
| Precision and recall of a filter | precision $=\dfrac{\text{junk removed}}{\text{removed}}$, recall $=\dfrac{\text{junk removed}}{\text{junk}}$ | The filter as a junk detector. |
| Jaccard similarity | $J(A,B)=\dfrac{\lvert A\cap B\rvert}{\lvert A\cup B\rvert}$ | Sets of shingles, runs of $n$ words. |
| MinHash | $P\big(\min h(A)=\min h(B)\big)=J(A,B)$ | A hash that orders $A\cup B$ uniformly at random. |
| MinHash estimate | Share of $k$ minima that agree, standard deviation $\sqrt{J(1-J)/k}$ | $k$ independent hash functions. |
| LSH candidates | $P(s)=1-(1-s^r)^b$ | $b$ bands of $r$ rows; threshold about $(1/b)^{1/r}$, where $P\approx1-1/e$; steepest where $s^r=(r-1)/(rb-1)$; S-shaped only for $r\ge2$. |
| n-grams in an item | $L-n+1$ | An item of $L$ tokens. |
| Temperature sampling | $p_i=\dfrac{q_i^{1/\tau}}{\sum_jq_j^{1/\tau}}$ | Shares $q_i$ of the text; $\tau=1$ natural, $\tau\to\infty$ uniform. |
| Epochs of a source | $\dfrac{\text{weight}\times\text{training tokens}}{\text{tokens in the source}}$ | Up to about 4 epochs costs little (Muennighoff and others, 2023, for a whole data set; a rule of thumb per source). |

## Scale {#part4}

| Quantity | Formula | Conditions |
|---|---|---|
| Power law | $y=cx^{-\alpha}$, a line of slope $-\alpha$ on log–log axes | Each tenfold rise in $x$ multiplies $y$ by $10^{-\alpha}$. |
| Scaling law | $L(N,D)=E+\dfrac{A}{N^\alpha}+\dfrac{B}{D^\beta}$ | $N$ parameters, $D$ training tokens; constants fitted to one corpus and recipe. |
| Refitted Chinchilla law | $L=1.8172+\dfrac{482.01}{N^{0.3478}}+\dfrac{2085.43}{D^{0.3658}}$ | Nats per token on Chinchilla's data (Besiroglu and others, 2024). |
| Compute-optimal split | $N_{\text{opt}}=G(C/6)^a$, $D_{\text{opt}}=G^{-1}(C/6)^b$ | $a=\beta/(\alpha+\beta)$, $b=\alpha/(\alpha+\beta)$, $G=(\alpha A/(\beta B))^{1/(\alpha+\beta)}$; at the optimum the model term is $\beta/\alpha$ times the data term. |
| Twenty tokens per parameter | $C=6N\cdot20N$, so $N=\sqrt{C/120}$ | A rule of thumb from Chinchilla's budgets. |
| Inference cost | $\approx2N$ FLOPs per generated token | The forward pass only. |
| Cosine schedule | $\eta(t)=\eta_{\min}+\tfrac12(\eta_{\max}-\eta_{\min})\Bigl(1+\cos\dfrac{\pi(t-W)}{S-W}\Bigr)$ | After $W$ warmup steps, over a run of $S$ steps. |
| Noise floor of SGD | Excess loss $\tfrac12hV$, with $V=\dfrac{\eta\sigma^2}{h(2-\eta h)}$ | A quadratic of curvature $h$, gradient noise of variance $\sigma^2$. |
| Gradient noise scale | $B_{\text{noise}}=\operatorname{tr}(\Sigma)/\lvert G\rvert^2$ | $\Sigma$ the covariance of one example's gradient, $G$ the true gradient. |
| Steps and tokens against batch | $S=S_{\min}(1+B_{\text{noise}}/B)$, $D=D_{\min}(1+B/B_{\text{noise}})$ | $D_{\min}=S_{\min}B_{\text{noise}}$, batch $B$ in tokens; at $B=B_{\text{noise}}$ each is twice its minimum. |
| μP for Adam | Hidden matrices' learning rate and the output layer $\times\,n_0/n$ | Width $n$, base width $n_0$; input layer and biases unchanged. |
| Gradient clipping | $g\leftarrow g\min(1,c/\lVert g\rVert)$ | Global norm over all parameters. |
| z-loss | $\lambda(\log Z)^2$, $Z=\sum_je^{z_j}$ | PaLM used $\lambda=10^{-4}$; the cross-entropy is unchanged by shifting every logit. |
| Mixed-precision AdamW memory | 16 bytes per parameter: $2+2+4+4+4$ | bf16 weight and gradient, fp32 master weight and two moments; activations extra. |
| GPU-hours | $\dfrac{6ND}{\text{peak}\times\text{MFU}\times3600}$ | Model FLOPs utilisation of about 40% for large runs. |
| Optimiser state of an $n\times m$ matrix | AdamW $2nm$; Lion and Muon $nm$; Adafactor without momentum $n+m$; Shampoo's statistics $n^2+m^2$ | Numbers kept per matrix, 4 bytes each in fp32: 134 MB for AdamW at $n=m=4{,}096$, 32.8 kB for Adafactor. |
| Adafactor second moment | $\hat v_{ij}=r_ic_j/\sum_kr_k$ | $r_i$, $c_j$ moving averages of the row and column sums of the squared gradient. |
| Lion | $\theta\leftarrow\theta-\eta\big(\mathrm{sign}(\beta_1m+(1-\beta_1)g)+\lambda\theta\big)$, then $m\leftarrow\beta_2m+(1-\beta_2)g$ | $\beta_1=0.9$, $\beta_2=0.99$ by default; learning rate 3 to 10 times smaller and weight decay 3 to 10 times larger than AdamW's. |
| Shampoo | $W\leftarrow W-\eta\,L^{-1/4}GR^{-1/4}$, with $L\leftarrow L+GG^\top$, $R\leftarrow R+G^\top G$ | An $n\times m$ matrix $W$ with gradient $G$; inverse roots cost about $n^3+m^3$ operations, so they are recomputed every few steps. |
| Muon | $M\leftarrow\mu M+G$, $W\leftarrow W-\eta\,\mathrm{NS}(M)$, $\mathrm{NS}(M)\approx UV^\top$ for $M=U\Sigma V^\top$ | Hidden matrices only; five Newton–Schulz steps $X\leftarrow aX+b(XX^\top)X+c(XX^\top)^2X$ from $X=M/\lVert M\rVert_F$, $(a,b,c)=(3.4445,-4.7750,2.0315)$; Liu and others scale the update by $0.2\sqrt{\max(n,m)}$ for an $n\times m$ matrix. |

## Using and understanding foundation models {#part5}

| Quantity | Formula | Conditions |
|---|---|---|
| An answer's log-likelihood | $\sum_t\log p(a_t\mid\text{prompt},a_{<t})$ | Summed over the answer's tokens; divide by its tokens or characters to normalise for length. |
| Standard error of an accuracy | $\sqrt{p(1-p)/n}$; 95% interval $\pm1.96\,\mathrm{SE}$ | $n$ independent questions; use the Wilson interval near 0 or 1. |
| Paired difference | $(a-b)/n$, standard error $\sqrt{a+b-(a-b)^2/n}\,/\,n$ | $a$, $b$ questions only the first or only the second model gets right. |
| Questions needed | $n\approx z^2\sigma^2/h^2$ | Half-width $h$; $\sigma^2=2p(1-p)$ on separate sets, about the disagreement rate when paired. |
| LoRA update | $W'=W+\dfrac{\alpha}{r}BA$, with $r(d_{\text{in}}+d_{\text{out}})$ trained parameters | $A$ is $r\times d_{\text{in}}$, $B$ is $d_{\text{out}}\times r$ and starts at zero. |
| Distillation loss | $\tau^2\,\mathrm{CE}\big(\mathrm{softmax}(z_t/\tau),\mathrm{softmax}(z_s/\tau)\big)$ | Gradient $\tau(p_s-p_t)$ in the student's logits; the $\tau^2$ keeps its size, and its balance with a hard-target loss, about independent of a high $\tau$. |
| CLIP loss | $\tfrac12\big(\mathrm{CE}_{\text{rows}}+\mathrm{CE}_{\text{columns}}\big)$ of $S/\tau$ | $S$ the cosine similarities of a batch's images and captions, true pairs on the diagonal. |
| Patches | $(H/P)\times(W/P)$ tokens of $P^2C$ numbers | An $H\times W$ image with $C$ channels, patches of $P\times P$. |
| Active parameters of a mixture of experts | Shared parameters $+\,k\times$ one expert, per layer | $N$ experts, top $k$ for each token. |
| Load-balancing loss | $\alpha N\sum_if_iP_i$ | $f_i$ the share of tokens sent to expert $i$, $P_i$ its mean router probability; $\ge\alpha$ when $f=P$, equal when uniform. |
| State-space model | $h_t=Ah_{t-1}+Bx_t$, $y_t=Ch_t=\sum_{k\ge0}CA^kBx_{t-k}$ | A recurrence for generation, a convolution for training; input-dependent $A$, $B$ need a scan. |
| Superposition readout | $\max(0,\,w_j\cdot h+b)$ | Interference $w_j\cdot w_i=\cos\theta$ between stored features. |
