---
title: Beyond text and beyond the transformer
part: 5
minutes: 85
needs: Modules 4 and 6; contrastive learning helps ([Maths for AI and LLMs, Module 11](../ai-maths/module_11_EN.html))
lead: See how the same recipe extends to images and speech, and to experts and recurrences.
goals:
  - Explain contrastive image–text pretraining (CLIP) and how a vision–language model connects an image encoder to a language model
  - Compute a mixture-of-experts layer's active parameters and its load-balancing loss
  - Explain how a state-space model trains as a convolution and generates as a recurrence
---

## Images and speech {#modalities}

A transformer reads any sequence of vectors. The **vision transformer**, [ViT](https://arxiv.org/abs/2010.11929) (Dosovitskiy and others, 2021), cuts an image into square patches, flattens each into a vector, projects it to the model's width and adds a position vector. Each patch becomes a token. For speech, [Whisper](https://arxiv.org/abs/2212.04356) (Radford and others, 2022) turns 30 seconds of audio into a log-Mel spectrogram, measuring energy in frequency bands over time. Two convolutional layers convert it to a shorter sequence of vectors for an encoder–decoder transformer to transcribe. It was trained on 680,000 hours of web audio paired with transcripts or English translations.

::: example Patches as tokens
An image of $224\times224$ pixels cut into $16\times16$ patches gives $14\times14=196$ patches. Each holds $16\times16\times3=768$ numbers, one per colour channel of each pixel, which a linear map turns into one token. The original ViT classifier prepends a learned class token, giving 197 positions in all.
```check
same(224/16, 14)
same(14*14, 196)
same(16*16*3, 768)
same(14*14 + 1, 197)
```
:::

The same pretraining idea also needs no hand-made labels for images. **CLIP** (Radford and others, 2021) trained an image encoder and a text encoder together on 400 million image–caption pairs from the web. In a batch of $n$ pairs, both are embedded as unit vectors, and the $n\times n$ matrix of their cosine similarities, divided by a temperature, is read as logits. Each image must pick out its own caption among the $n$, and each caption its image, with a cross-entropy over each row and each column: the symmetric InfoNCE loss (Maths for AI and LLMs, Module 11). CLIP learned its temperature, starting at 0.07. To classify an image afterwards, embed a caption such as "a photo of a dog" for every class and pick the nearest. The best [CLIP model](https://arxiv.org/abs/2103.00020) reached 76.2% zero-shot accuracy on ImageNet, matching a supervised ResNet-50. Zero-shot here means no supervised fitting on ImageNet. Web data could still contain overlapping images.

::: example The CLIP loss on three pairs
Three images and their captions have cosine similarities
$$
S=\begin{pmatrix}0.5&0.1&0.2\\0.1&0.4&0.3\\0.0&0.2&0.6\end{pmatrix},
$$
row $i$ for image $i$ and column $j$ for caption $j$, with the true pairs on the diagonal. At temperature 0.1 the logits are $10S$. The second image gives its caption probability $e^4/(e+e^4+e^3)\approx0.705$, the weakest of the three, and the rows' losses average 0.145. The columns' average 0.087, and the loss is their mean, 0.116.
```check
S3 = Matrix([[Rational(5, 10), Rational(1, 10), Rational(2, 10)], [Rational(1, 10), Rational(4, 10), Rational(3, 10)], [0, Rational(2, 10), Rational(6, 10)]])
L3 = 10*S3
row_p = [exp(L3[i, i])/sum(exp(L3[i, j]) for j in range(3)) for i in range(3)]
col_p = [exp(L3[i, i])/sum(exp(L3[j, i]) for j in range(3)) for i in range(3)]
rounds(row_p[1], "0.705")
holds(row_p[1] < min(row_p[0], row_p[2]))
rounds(-sum(log(q) for q in row_p)/3, "0.145")
rounds(-sum(log(q) for q in col_p)/3, "0.087")
rounds(-(sum(log(q) for q in row_p) + sum(log(q) for q in col_p))/6, "0.116")
```
:::

A **vision–language model** joins a pretrained image encoder to a pretrained language model with a small connector. [LLaVA](https://arxiv.org/abs/2304.08485) (Liu and others, 2023) maps the vectors of CLIP's image patches with a linear layer into the language model's embedding space, where the language model reads them as tokens alongside the text. It first trains that layer alone, on images and their captions, then the layer and the language model together on instructions about images; the image encoder stays frozen throughout.

## Mixture of experts {#moe}

A **mixture of experts** replaces each block's MLP by $N$ MLPs, the experts (in this section $N$ counts experts, not parameters), and a router: a linear layer that scores the experts for each token. Each token goes to its top $k$ experts, whose outputs are added up, weighted by the router's probabilities. At fixed expert size, expert storage grows with $N$ and expert arithmetic per token grows with $k$. The router still scores all experts. Moving tokens between devices can also be expensive. [Mixtral 8x7B](https://arxiv.org/abs/2401.04088) (Jiang and others, 2024) has 8 experts per layer and sends each token to 2: about 47 billion parameters in all, 13 billion **active** for each token.

::: example Mixtral's parameters
Mixtral has 32 layers of width 4,096. Each expert is a gated MLP of three $4{,}096\times14{,}336$ matrices, 176 million parameters. Attention holds 42 million per layer, since 8 key and value heads of width 128 make its key and value matrices $4{,}096\times1{,}024$, and the input and output embeddings 262 million. In all, $32\times(8\times176.2+41.9)$ million plus 262 million is 46.7 billion. A token uses 2 experts per layer, $32\times(2\times176.2+41.9)$ million plus 262 million, 12.9 billion. These counts omit the small routers and norms and include both embedding matrices in full. An input lookup reads only one row, so this convention for active parameters does not directly count FLOPs.
```check
expert = 3*4096*14336
same(expert, 176160768)
attn = 2*4096*4096 + 2*4096*1024
same(attn, 41943040)
emb = 2*32000*4096
same(emb, 262144000)
rounds(Rational(32*(8*expert + attn) + emb, 10**9), "46.7")
rounds(Rational(32*(2*expert + attn) + emb, 10**9), "12.9")
```
:::

An overloaded expert may run out of capacity while other experts see too few tokens to learn. The [Switch Transformer](https://arxiv.org/abs/2101.03961) (Fedus and others, 2022) routes each token to **one** expert and adds a **load-balancing loss**,
$$
\alpha N\sum_{i=1}^Nf_iP_i,
$$
where $f_i$ is the fraction of tokens in a batch routed to expert $i$, $P_i$ is its mean router probability before selection and $\alpha=0.01$. Each set of fractions sums to one. The counts are treated as constants, so the derivative with respect to $P_i$ is $\alpha N f_i$. If $f_i=P_i$, the loss equals $\alpha N\sum_iP_i^2$, at least $\alpha$, with equality only at $P_i=1/N$ for all experts. This bound assumes matching fractions and probabilities.

[DeepSeek-V3](https://arxiv.org/abs/2412.19437) instead relies mainly on a bias per expert, lowering it for overloaded experts. The bias influences top-$k$ selection but is excluded from the weights used to combine the outputs. A weak auxiliary loss balances load within each sequence.

::: example Balanced and unbalanced
With 8 experts and $\alpha=0.01$, an even spread gives $0.01\times8\times8\times\tfrac18\times\tfrac18=0.01$. If every token goes to one expert with probability 1, the loss is $0.01\times8=0.08$. If half the tokens go to one expert, with $P=0.5$, and the rest spread evenly over the other seven, it is $0.01\times8\times\big(0.25+7\times(0.5/7)^2\big)\approx0.023$.
```check
same(Rational(1, 100)*8*8*Rational(1, 8)*Rational(1, 8), Rational(1, 100))
same(Rational(1, 100)*8*1*1, Rational(8, 100))
rounds(Rational(1, 100)*8*(Rational(1, 4) + 7*(Rational(1, 2)/7)**2), "0.023")
```
:::

## State-space models {#ssm}

Attention compares every token with every earlier one, so its cost grows with the square of the sequence's length, and generating each token reads a cache that grows with the text. A recurrence instead carries a state of fixed size. A **state-space model** uses a linear one,
$$
h_t=Ah_{t-1}+Bx_t,\qquad y_t=Ch_t,
$$
with a state $h$ of fixed size and learned matrices $A$, $B$ and $C$. With constant matrices and $h_0=0$, unrolling gives $y_t=\sum_{k=0}^{t-1}CA^kBx_{t-k}$, a convolution with kernel $CA^kB$. Training can use a convolution across the sequence. Generation can use the recurrence at a constant cost per token. [S4](https://arxiv.org/abs/2111.00396) (Gu and others, 2022) made this practical for very long sequences.

[Mamba](https://arxiv.org/abs/2312.00752) (Gu and Dao, 2023) selects a step size and input and output maps from each token. Its underlying continuous-time state matrix stays fixed, but the step size changes the effective discrete transition. The resulting recurrence has no single convolution kernel, yet a parallel scan still works (Exercise 15.3). The authors measured about four to five times the generation throughput of comparable transformers in their benchmarks. The speed ratio depends on implementation, hardware and batch size.

::: example A scan and a convolution
Take a state of one number, with $A=0.5$, $B=1$, $C=2$ and $h_0=0$, and inputs $x=(1,0,3)$. The recurrence gives $h=(1,0.5,3.25)$ and $y=(2,1,6.5)$. The kernel is $CA^kB=(2,1,0.5)$, and convolving gives $y_1=2\times1=2$, $y_2=2\times0+1\times1=1$ and $y_3=2\times3+1\times0+0.5\times1=6.5$: the same.
```check
h_, ys_ = 0, []
for x_in in (1, 0, 3):
    h_ = Rational(1, 2)*h_ + x_in
    ys_.append(2*h_)
same(ys_, [2, 1, Rational(13, 2)])
kernel = [2*Rational(1, 2)**k_ for k_ in range(3)]
same(kernel, [2, 1, Rational(1, 2)])
xs3 = [1, 0, 3]
same([sum(kernel[k_]*xs3[t_ - k_] for k_ in range(t_ + 1)) for t_ in range(3)], ys_)
```
:::

::: compute Pairing images and captions
Make 20,000 training pairs of an "image" and a "caption": two noisy views, of 20 and 15 numbers, of the same hidden content of 8 numbers, one through a non-linear map. Train two linear encoders into a shared space of 16 dimensions with CLIP's loss at temperature 0.07, in batches of 256. Every so often, embed 500 held-out pairs and count how often each image's nearest caption is its own, and the reverse.
```python
import numpy as np

LATENT, D_IMAGE, D_TEXT, EMBED = 8, 20, 15, 16        # shared content, two input sizes, embedding size
rng = np.random.default_rng(0)
M_image, M_text = rng.normal(size=(LATENT, D_IMAGE)), rng.normal(size=(LATENT, D_TEXT))


def pairs(n):
    """n paired 'images' and 'captions': two noisy views of the same hidden content z."""
    z = rng.normal(size=(n, LATENT))
    return np.tanh(z @ M_image) + 0.3 * rng.normal(size=(n, D_IMAGE)), z @ M_text + rng.normal(size=(n, D_TEXT))


X_train, Y_train = pairs(20000)
X_test, Y_test = pairs(500)


def embed(W, X):                                      # a linear encoder, then unit length
    e = X @ W
    norm = np.linalg.norm(e, axis=1, keepdims=True)
    return e / norm, norm


def softmax(a, axis):
    e = np.exp(a - a.max(axis, keepdims=True))
    return e / e.sum(axis, keepdims=True)


def clip_loss_and_grads(Wx, Wy, X, Y, tau=0.07):
    """CLIP's symmetric loss: each image must pick out its caption among the batch, and each caption its image."""
    u, nu = embed(Wx, X)
    v, nv = embed(Wy, Y)
    logits = u @ v.T / tau                            # cosine similarities over the temperature
    rows, cols = softmax(logits, 1), softmax(logits, 0)
    loss = -(np.log(np.diag(rows)).mean() + np.log(np.diag(cols)).mean()) / 2
    n = len(X)
    dlogits = (rows - np.eye(n) + cols - np.eye(n)) / (2 * n)
    du, dv = dlogits @ v / tau, dlogits.T @ u / tau
    du = (du - u * (u * du).sum(1, keepdims=True)) / nu   # back through the normalisation
    dv = (dv - v * (v * dv).sum(1, keepdims=True)) / nv
    return loss, X.T @ du, Y.T @ dv


def retrieval(Wx, Wy):
    """Share of held-out images whose nearest caption, among 500, is their own; and the reverse."""
    similarity = embed(Wx, X_test)[0] @ embed(Wy, Y_test)[0].T
    right = np.arange(len(similarity))
    return (similarity.argmax(1) == right).mean(), (similarity.argmax(0) == right).mean()


W = [rng.normal(0, D_IMAGE ** -0.5, (D_IMAGE, EMBED)), rng.normal(0, D_TEXT ** -0.5, (D_TEXT, EMBED))]
m, v = [np.zeros_like(w) for w in W], [np.zeros_like(w) for w in W]
print("held-out retrieval among 500 pairs; guessing gives 0.002")
print(f"step    0: image to caption {retrieval(*W)[0]:.3f}, caption to image {retrieval(*W)[1]:.3f}")
for step in range(1, 501):
    rows = rng.integers(0, len(X_train), 256)         # a batch of 256 pairs
    loss, *grads = clip_loss_and_grads(W[0], W[1], X_train[rows], Y_train[rows])
    for i, g in enumerate(grads):                     # Adam
        m[i] = 0.9 * m[i] + 0.1 * g
        v[i] = 0.999 * v[i] + 0.001 * g ** 2
        W[i] -= 0.01 * (m[i] / (1 - 0.9 ** step)) / (np.sqrt(v[i] / (1 - 0.999 ** step)) + 1e-8)
    if step in (10, 30, 100, 500):
        to_caption, to_image = retrieval(*W)
        print(f"step {step:4d}: image to caption {to_caption:.3f}, caption to image {to_image:.3f}; batch loss {loss:.3f}")
```
```output
held-out retrieval among 500 pairs; guessing gives 0.002
step    0: image to caption 0.004, caption to image 0.000
step   10: image to caption 0.092, caption to image 0.106; batch loss 3.368
step   30: image to caption 0.380, caption to image 0.358; batch loss 1.863
step  100: image to caption 0.590, caption to image 0.618; batch loss 1.170
step  500: image to caption 0.618, caption to image 0.632; batch loss 1.146
```
:::

Before training, retrieval is close to the chance rate of 1 in 500. After 30 steps an image finds its caption 38% of the time. After 500 steps this rises to 62%, and a caption finds its image 63% of the time. The final batch loss is about 1.1, compared with $\ln256\approx5.5$ for uniform predictions. To see how much noise and the nonlinear map each contribute to the remaining errors, rerun with each removed in turn.

## Elsewhere on this site {#elsewhere}

[Maths for AI and LLMs, Module 11](../ai-maths/module_11_EN.html#infonce) derives InfoNCE and [the role of its temperature](../ai-maths/module_11_EN.html#bound). [AI Module 8](../ai/module_08_EN.html#s5) sizes a mixture of experts and its balancing loss at scale.

## Exercises {#exercises}

:::: exercise Active parameters {#ex-15-1} ★
A model has 16 layers. Each has attention with 20 million parameters and 8 experts of 50 million each; the embeddings hold 100 million. With top-2 routing, how many parameters does it have, and how many are active for each token?
::: solution
In all, $100+16\times(20+8\times50)=6{,}820$ million, 6.82 billion. Per token, $100+16\times(20+2\times50)=2{,}020$ million, 2.02 billion, about 30% of the model.
```check
same(100 + 16*(20 + 8*50), 6820)
same(100 + 16*(20 + 2*50), 2020)
rounds(Rational(2020, 6820), "0.30")
```
:::
::::

:::: exercise A two-pair loss {#ex-15-2} ★★
Two images and two captions have logits $\begin{pmatrix}2&0\\1&1\end{pmatrix}$, already divided by the temperature, with the true pairs on the diagonal. Find CLIP's loss. Which part of it is largest, and why?
::: solution
Row 1 gives its caption probability $e^2/(e^2+1)\approx0.881$, a loss of 0.127; row 2 gives $e/(e+e)=0.5$, a loss of 0.693, since the second image is as similar to both captions. Each column gives its image $e^2/(e^2+e)\approx0.731$ and $e/(1+e)\approx0.731$, a loss of 0.313 each. The loss is $(0.127+0.693+0.313+0.313)/4\approx0.362$. The second image's row is the largest part: nothing yet separates its caption from the other.
```check
r1, r2 = exp(2)/(exp(2) + 1), exp(1)/(exp(1) + exp(1))
c1, c2 = exp(2)/(exp(2) + exp(1)), exp(1)/(1 + exp(1))
rounds(-log(r1), "0.127")
same(r2, Rational(1, 2))
rounds(-log(r2), "0.693")
rounds(-log(c1), "0.313")
rounds(-log(c2), "0.313")
rounds(-(log(r1) + log(r2) + log(c1) + log(c2))/4, "0.362")
```
:::
::::

:::: exercise A recurrence is a convolution {#ex-15-3} ★★★
Show by induction that $h_t=Ah_{t-1}+Bx_t$ with $h_0=0$ gives $h_t=\sum_{k=0}^{t-1}A^kBx_{t-k}$, so that $y_t=Ch_t$ is a convolution with the kernel $CA^kB$. When $A$ and $B$ depend on the input, as in Mamba, why is there no fixed kernel? Show that the steps still combine associatively, which lets them be computed by a parallel scan.
::: solution
For $t=1$, $h_1=Bx_1$. If $h_{t-1}=\sum_{k=0}^{t-2}A^kBx_{t-1-k}$, then $h_t=A\sum_{k=0}^{t-2}A^kBx_{t-1-k}+Bx_t=\sum_{k=1}^{t-1}A^kBx_{t-k}+A^0Bx_t$, which is the formula. With input-dependent $A_t$ and $B_t$, $h_t=\sum_kA_tA_{t-1}\cdots A_{t-k+1}B_{t-k}x_{t-k}$: the weight on $x_{t-k}$ depends on the inputs in between, so it is not one kernel shared by every position. But each step is a map $h\mapsto A_th+B_tx_t$, and two such maps compose into one of the same form: applying $(A_1,b_1)$ and then $(A_2,b_2)$ gives $(A_2A_1,\ A_2b_1+b_2)$. Composition is associative, so a sequence of $n$ steps can be combined in pairs, then pairs of pairs, in about $\log_2n$ rounds of parallel work.
```check
a1, a2, a3, b1_, b2_, b3_, h0 = symbols("a1 a2 a3 b1_ b2_ b3_ h0", commutative=False)   # matrices and vectors
compose = lambda f, g: (g[0]*f[0], g[0]*f[1] + g[1])   # f first, then g
left = compose(compose((a1, b1_), (a2, b2_)), (a3, b3_))
right = compose((a1, b1_), compose((a2, b2_), (a3, b3_)))
same(simplify(left[0] - right[0]), 0)
same(simplify(left[1] - right[1]), 0)
step3 = a3*(a2*(a1*h0 + b1_) + b2_) + b3_
same(simplify(left[0]*h0 + left[1] - step3), 0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does CLIP train its two encoders to do?
- [ ] Generate a caption for each image
- [x] Pick out each image's own caption among a batch, and each caption's image
- [ ] Classify images into ImageNet's classes
> The loss is a cross-entropy over each row and column of the batch's similarity matrix.

? Mixtral 8x7B sends each token to 2 of 8 experts. Why is its cost per token far below its parameter count?
- [x] Only two experts per layer run for a given token, alongside the shared computations
- [ ] Its experts are smaller than an ordinary MLP
- [ ] It skips attention for most tokens
> About 13 of its 47 billion parameters are active per token, though all the weights still need storage.

? Why can a linear time-invariant state-space model with zero initial state be trained as a convolution but run as a recurrence?
- [ ] Because it has no parameters
- [x] Unrolling the linear recurrence gives a convolution with the kernel $CA^kB$, while generation needs only the fixed-size state
- [ ] Because its attention is causal
> The same computation has two forms: parallel for training, sequential and constant-cost for generation.
```
