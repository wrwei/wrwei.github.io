---
title: Optimisation at scale
part: 4
minutes: 100
needs: Modules 5 and 10; Adam and mini-batches ([Maths for AI and LLMs, Module 6](../ai-maths/module_06_EN.html))
lead: Choose a learning rate, a schedule, a batch size and an optimiser that still work when the model grows.
goals:
  - Explain warmup, cosine decay and warmup–stable–decay schedules, and why decay can lower the final loss
  - Estimate how a larger batch trades steps for tokens, from the gradient noise scale
  - Explain how μP lets a learning rate tuned on a small model carry over to a large one
---

## Schedules {#schedules}

The learning rate is a key setting, and it often changes during training. Many large models start with a **warmup**, raising the learning rate linearly from near zero over the first few thousand steps. Adam's estimate of each gradient's scale rests on very few steps at first, and a freshly initialised network is where large steps most easily throw training off course, so the first steps are kept small. One way to lower the learning rate after warmup is **cosine decay** (Loshchilov and Hutter, 2017): over a run of $S$ steps with $0<W<S$ warmup steps, for $W\le t\le S$,
$$
\begin{aligned}
\eta(t)&=\eta_{\min}+\tfrac12(\eta_{\max}-\eta_{\min})\\
&\quad\times\Bigl(1+\cos\frac{\pi(t-W)}{S-W}\Bigr),
\end{aligned}
$$
which falls slowly at first, fastest in the middle and slowly again at the end. [Llama 2](https://arxiv.org/html/2307.09288v2) used a peak of $3\times10^{-4}$ for its 7 and 13 billion parameter models, 2,000 warmup steps, and cosine decay to 10% of the peak. [Llama 3](https://arxiv.org/pdf/2407.21783#page=14)'s 405-billion-parameter model peaked at $8\times10^{-5}$ after 8,000 warmup steps and decayed to $8\times10^{-7}$ over 1.2 million steps.

::: example A cosine schedule
Llama 2 7B saw 2 trillion tokens in batches of about 4 million, so about 500,000 steps. Use that rounded step count for this example. With a peak of $3\times10^{-4}$ and a floor of $3\times10^{-5}$, the learning rate is $1.5\times10^{-4}$ at step 1,000, halfway through the warmup. At step 251,000, halfway through the decay, the cosine is zero and the learning rate is the mean of peak and floor, $1.65\times10^{-4}$. At the last step it is $3\times10^{-5}$.
```check
same(2*10**12/(4*10**6), 500000)
peak_, floor_, W_, S_ = Rational(3, 10**4), Rational(3, 10**5), 2000, 500000
def cosine_(t_):
    return peak_*t_/W_ if t_ < W_ else floor_ + (peak_ - floor_)*(1 + cos(pi*(t_ - W_)/(S_ - W_)))/2
same(cosine_(1000), Rational(15, 10**5))
same(cosine_(251000), Rational(165, 10**6))
same(cosine_(500000), floor_)
```
:::

Why decay at all? Near a minimum, noise in a batch gradient can keep the weights fluctuating. A lower learning rate can reduce these fluctuations and their cost in loss. A simple model shows both the potential benefit and a limitation. Lowering the rate also slows the approach to equilibrium.

::: example The noise floor of a learning rate
Take a one-dimensional loss $\tfrac12h\theta^2$ with $h>0$ whose gradient $h\theta$ comes with independent zero-mean noise $\xi$ of variance $\sigma^2$. One SGD step gives $\theta\leftarrow(1-\eta h)\theta-\eta\xi$. For $0<\eta h<2$, the mean tends to zero and the variance of $\theta$ settles where $V=(1-\eta h)^2V+\eta^2\sigma^2$, that is $V=\eta\sigma^2/\bigl(h(2-\eta h)\bigr)$, and the expected loss sits $\tfrac12hV$ above the minimum. With $h=\sigma^2=1$, a learning rate of 0.1 leaves 0.0263 and a learning rate of 0.01 leaves 0.00251: a tenth of the learning rate, about a tenth of the excess loss.
```check
eta1, h1, s2_ = symbols("eta1 h1 s2_", positive=True)
V_ = eta1*s2_/(h1*(2 - eta1*h1))
same(simplify((1 - eta1*h1)**2*V_ + eta1**2*s2_ - V_), 0)
rounds(V_.subs({eta1: Rational(1, 10), h1: 1, s2_: 1})/2, "0.0263")
rounds(V_.subs({eta1: Rational(1, 100), h1: 1, s2_: 1})/2, "0.00251")
```
:::

A cosine schedule has one drawback: its shape depends on the length of the run, fixed before it starts. A run stopped early has not completed its decay, and one extended has decayed too soon. The **warmup–stable–decay** (WSD) schedule, which [MiniCPM (Hu and others, 2024)](https://arxiv.org/abs/2404.06395) named and popularised, holds the peak for most of the run and decays only at the end. [Hägele and others (2024)](https://arxiv.org/abs/2405.18392) found that a constant learning rate followed by a short decay performed similarly to a cosine schedule of the same length in their experiments. A decay can also be branched off from any checkpoint of the stable phase, so one run gives models trained for several lengths: just what a scaling-law study needs (Module 10).

::: example One run, several lengths
A WSD run of 100,000 steps warms up for 1,000, holds the peak until step 80,000, and decays over the last 20,000. To also obtain a model trained for 50,000 steps, branch off the checkpoint at step 40,000 and decay it over 10,000 steps. That costs 10,000 extra steps, a fifth of the 50,000 a separate cosine run would need.
```check
same(100000 - 80000, 20000)
same(40000 + 10000, 50000)
same(Rational(10000, 50000), Rational(1, 5))
```
:::

## Batch size {#batch}

A larger batch averages more examples into each gradient, so each step is less noisy and fewer steps may be needed, but each step costs more. [McCandlish and others (2018)](https://arxiv.org/abs/1812.06162) measured the trade-off with the **gradient noise scale**, here in its simple form, which treats the curvature as the same in every direction
$$
B_{\text{noise}}=\frac{\operatorname{tr}(\Sigma)}{|G|^2},
$$
where $G\ne0$ is the mean gradient and $\Sigma$ the covariance of one example's gradient. For $B$ independent examples, averaging gives total variance $\operatorname{tr}(\Sigma)/B$. This equals the squared signal $|G|^2$ at $B=B_{\text{noise}}$. The noise scale can change during training. Its typical value gives a rough estimate of the **critical batch size**. For planning, use a single representative value in the following model of the work to reach a given loss
$$
S=S_{\min}\Bigl(1+\frac{B_{\text{noise}}}{B}\Bigr)\ \text{steps}
$$
and
$$
D=D_{\min}\Bigl(1+\frac{B}{B_{\text{noise}}}\Bigr)\ \text{tokens},
$$
Here $S_{\min}$ and $D_{\min}=S_{\min}B_{\text{noise}}$ are limiting costs in steps and tokens. Count both $B$ and the scale in tokens, converting from examples by their length if all examples are equally long. Tokens in a sequence need not be independent. Since $D=BS$, the second expression follows from the first. Well below $B_{\text{noise}}$, doubling the batch nearly halves the steps for little extra data. Well above it, the steps hardly fall while the tokens grow in proportion. At $B=B_{\text{noise}}$ the model predicts twice each minimum.

::: example Steps against tokens
A run has $S_{\min}=10{,}000$ steps and $B_{\text{noise}}$ of a million tokens. With 0.25, 0.5, 1, 2 and 4 million tokens per batch it needs 50,000, 30,000, 20,000, 15,000 and 12,500 steps, consuming 12.5, 15, 20, 30 and 50 billion tokens. Doubling the batch from 0.25 to 0.5 million saves 40% of the steps for 20% more tokens; doubling it from 2 to 4 million saves 17% of the steps for 67% more tokens.
```check
def steps_(b_):
    return 10000*(1 + Rational(1, 1)/b_)
batches_ = [Rational(1, 4), Rational(1, 2), 1, 2, 4]
same([steps_(b_) for b_ in batches_], [50000, 30000, 20000, 15000, 12500])
same([steps_(b_)*b_*10**6/10**9 for b_ in batches_], [Rational(25, 2), 15, 20, 30, 50])
same(1 - steps_(Rational(1, 2))/steps_(Rational(1, 4)), Rational(2, 5))
same(Rational(15, 1)/Rational(25, 2) - 1, Rational(1, 5))
rounds(1 - steps_(4)/steps_(2), "0.17")
rounds(Rational(50, 30) - 1, "0.67")
```
:::

The noise scale often rises as loss falls, for instance if the mean gradient shrinks faster than the noise. Some runs increase the batch size accordingly. [GPT-3](https://arxiv.org/abs/2005.14165) ramped from 32,000 tokens to full batches (3.2 million for its largest model) over the first 4 to 12 billion tokens. The [Llama 3 405B report](https://arxiv.org/pdf/2407.21783#page=14) describes batches of 4, 8 and then 16 million tokens, increasing after 252 million and 2.87 trillion training tokens respectively, to balance early stability with later efficiency.

## Carrying a learning rate across widths {#mup}

Trying several complete runs to tune a large model is expensive. Can we tune on smaller models? Under the **standard parametrisation** (SP), with every weight matrix initialised with variance $1/\text{fan-in}$, one over the number of inputs it takes, and one learning rate for all of them, the best learning rate drifts as models widen. GPT-3 illustrates the trend, though depth and other settings also changed: $6\times10^{-4}$ for its smallest model, of width 768, and $0.6\times10^{-4}$ for the largest, of width 12,288. The width grew sixteenfold and the chosen learning rate fell tenfold.

Consider the first bias-corrected Adam step for one example. Where the gradient dominates the numerical stabiliser, each entry moves by about $\eta$ in magnitude. The hidden matrix update can line up with the input. Contributions from $n$ inputs then add coherently, changing an output by order $\eta n$ (Exercise 11.3). This gives intuition for **maximal update parametrisation** (μP). Its width-dependent scaling aims to keep each layer's feature changes comparable across widths. With Adam in our example we divide both the learning rate of the hidden-to-hidden matrix and the output matrix's forward contribution by the width ratio. The input layer and biases keep the base rate. [Yang and others (2022)](https://arxiv.org/abs/2203.03466) call the resulting transfer of hyperparameters **μTransfer**. They tuned on a 40-million-parameter proxy at 7% of the pretraining cost and improved on published GPT-3 6.7B results. Transfer is empirical at finite widths.

::: compute A learning rate that carries over
Train a two-hidden-layer MLP with Adam to classify 32-dimensional inputs into 10 classes labelled by a fixed random network. At widths 32, 128 and 512, sweep base rates from $2^{-14}$ to $2^{-3}$. Our simplified μP variant divides the rate for `W2` and the contribution of `W3` to the logits by $n/32$. We keep the same initial weights as SP, omitting the [mup library's readout rescaling](https://github.com/microsoft/mup/blob/main/mup/layer.py). At width 32 the two runs coincide. The sweep uses double precision and a held-out validation set. Larger rates can make results sensitive to rounding and the numerical libraries used.
```python
import os

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")    # before NumPy loads: one thread is about as fast here
import numpy as np

D_IN, CLASSES, BASE = 32, 10, 32                      # input size, classes, base width
data_rng = np.random.default_rng(0)
W_teacher = data_rng.normal(0, D_IN ** -0.5, (D_IN, 64)), data_rng.normal(0, 0.375, (64, CLASSES))


def teacher(x):                                       # a fixed random network labels the inputs
    return np.argmax(np.tanh(x @ W_teacher[0]) @ W_teacher[1], axis=1)


X_train = data_rng.normal(size=(20000, D_IN))
X_test = data_rng.normal(size=(4000, D_IN))
Y_train, Y_test = teacher(X_train), teacher(X_test)


def forward(p, x, mult):
    h1 = np.maximum(x @ p["W1"] + p["b1"], 0)
    h2 = np.maximum(h1 @ p["W2"] + p["b2"], 0)
    z = mult * (h2 @ p["W3"]) + p["b3"]
    logp = z - z.max(1, keepdims=True)
    return h1, h2, logp - np.log(np.exp(logp).sum(1, keepdims=True))


def gradients(p, x, y, mult):
    h1, h2, logp = forward(p, x, mult)
    dz = np.exp(logp)
    dz[np.arange(len(y)), y] -= 1
    dz /= len(y)
    dh2 = mult * dz @ p["W3"].T * (h2 > 0)
    dh1 = dh2 @ p["W2"].T * (h1 > 0)
    return {"W1": x.T @ dh1, "b1": dh1.sum(0), "W2": h1.T @ dh2, "b2": dh2.sum(0),
            "W3": mult * h2.T @ dz, "b3": dz.sum(0)}


def train(width, lr, mup, steps=300, batch=128):
    """Adam on a two-hidden-layer MLP; returns the held-out loss. muP scales the hidden matrix's
    learning rate and the output by BASE / width; at the base width the two parametrisations agree."""
    r = np.random.default_rng(1)
    p = {"W1": r.normal(0, D_IN ** -0.5, (D_IN, width)), "b1": np.zeros(width),
         "W2": r.normal(0, width ** -0.5, (width, width)), "b2": np.zeros(width),
         "W3": r.normal(0, width ** -0.5, (width, CLASSES)), "b3": np.zeros(CLASSES)}

    mult = BASE / width if mup else 1.0               # muP divides the output layer by the width ratio
    rate = {k: lr * (BASE / width if mup and k == "W2" else 1.0) for k in p}
    m = {k: np.zeros_like(w) for k, w in p.items()}
    v = {k: np.zeros_like(w) for k, w in p.items()}
    for t in range(1, steps + 1):
        rows = r.integers(0, len(X_train), batch)
        g = gradients(p, X_train[rows], Y_train[rows], mult)
        for k in p:
            m[k] = 0.9 * m[k] + 0.1 * g[k]
            v[k] = 0.95 * v[k] + 0.05 * g[k] ** 2
            p[k] -= rate[k] * (m[k] / (1 - 0.9 ** t)) / (np.sqrt(v[k] / (1 - 0.95 ** t)) + 1e-8)
    with np.errstate(all="ignore"):
        loss = -forward(p, X_test, mult)[2][np.arange(len(Y_test)), Y_test].mean()
    return loss if np.isfinite(loss) else np.inf


exponents = range(-14, -2)                            # learning rates 2^-14 to 2^-3
print("held-out loss after 300 steps; learning rates 2^-14 to 2^-3")
for mup in (False, True):
    for width in (32, 128, 512):
        losses = [train(width, 2.0 ** k, mup) for k in exponents]
        best = int(np.argmin(losses))
        row = " ".join(f"{x:5.2f}" for x in losses)
        print(f"{'muP' if mup else 'SP '} width {width:3d}: {row} | best 2^{exponents[best]}, {losses[best]:.3f};"
              f" at 2^-8 {losses[exponents.index(-8)]:.3f}")
```
```output
held-out loss after 300 steps; learning rates 2^-14 to 2^-3
SP  width  32:  2.32  2.19  2.00  1.61  1.03  0.70  0.61  0.63  0.68  0.77  0.87  1.22 | best 2^-8, 0.608; at 2^-8 0.608
SP  width 128:  1.96  1.61  1.10  0.76  0.64  0.62  0.66  0.72  0.82  0.92  1.17  2.24 | best 2^-9, 0.617; at 2^-8 0.656
SP  width 512:  0.93  0.69  0.61  0.60  0.62  0.65  0.74  0.76  0.81  0.99  1.98  2.25 | best 2^-11, 0.604; at 2^-8 0.741
muP width  32:  2.32  2.19  2.00  1.61  1.03  0.70  0.61  0.63  0.68  0.77  0.87  1.22 | best 2^-8, 0.608; at 2^-8 0.608
muP width 128:  2.23  2.16  1.98  1.49  0.83  0.60  0.58  0.60  0.69  0.76  0.86  0.99 | best 2^-8, 0.577; at 2^-8 0.577
muP width 512:  2.24  2.18  2.01  1.50  0.77  0.57  0.56  0.60  0.66  0.72  0.78  0.83 | best 2^-8, 0.557; at 2^-8 0.557
```
:::

The best base rate in the SP sweep falls from $2^{-8}$ at width 32 to $2^{-9}$ at 128 and $2^{-11}$ at 512. Reusing $2^{-8}$ leaves the widest model at 0.741 nats, worse than the narrowest. In the simplified μP sweep the best rate stays at $2^{-8}$, with losses 0.608, 0.577 and 0.557. At width 512, SP losses from $2^{-12}$ to $2^{-10}$ are within 0.02 of the minimum. Look further away at $2^{-4}$ and the gap is striking, 1.98 for SP against 0.78 for μP. This is one seed per width. Within a width we reuse the same initialisation and batches across all settings. Different widths draw different batches.

## Beyond Adam {#optimisers}

Adam keeps two moving averages for every parameter (Module 5), 8 of the 16 bytes per parameter of mixed-precision training (Module 12), and it scales each entry of a weight matrix on its own. The optimisers proposed to replace it keep less state, use the matrix structure of the weights, or both.

**Adafactor** ([Shazeer and Stern, 2018](https://arxiv.org/abs/1804.04235)) factorises the second moment. For an $n\times m$ weight matrix it keeps moving averages of the row sums $r_i$ and the column sums $c_j$ of the squared gradient, $n+m$ numbers instead of $nm$, and estimates the second moment of entry $(i,j)$ as $r_ic_j/\sum_kr_k$: for positive total mass, the rank-one matrix closest to the full one in a generalised Kullback–Leibler divergence. Shazeer and Stern also dropped the first moment, and kept training stable without it by clipping the root-mean-square of each update and letting $\beta_2$ rise during training. T5 was trained with Adafactor (Raffel and others, 2020). [PaLM](https://arxiv.org/abs/2204.02311) used it without the factorisation and with momentum 0.9 (Chowdhery and others, 2022), in effect Adam with each matrix's learning rate scaled by the root-mean-square of its weights.

**Lion** ([Chen and others, 2023](https://arxiv.org/abs/2302.06675)), found by an automated search over programs, keeps only a momentum $m$, and apart from weight decay its update has the same size wherever the sign is nonzero:
$$
\begin{aligned}
\theta&\leftarrow\theta-\eta\big(\mathrm{sign}(\beta_1m+(1-\beta_1)g)+\lambda\theta\big),\\
m&\leftarrow\beta_2m+(1-\beta_2)g,
\end{aligned}
$$
with $\beta_1=0.9$ and $\beta_2=0.99$ by default, and 0.95 and 0.98 for the authors' language models. A nonzero sign is $\pm1$ and $\mathrm{sign}(0)=0$. Adam's ratio $\hat m/\sqrt{\hat v}$ can be much smaller in magnitude than 1, though it need not be bounded by 1 when the two moments have different averaging windows. Liu and others (2025) report AdamW update RMS around 0.2 to 0.4 times the learning rate. Chen and others advise dividing AdamW's learning rate by 3 to 10 for Lion and multiplying weight decay by the same factor, preserving the product $\eta\lambda$.

**Shampoo** ([Gupta and others, 2018](https://arxiv.org/abs/1802.09568)) preconditions a gradient from both sides. For an $n\times m$ weight matrix $W$ with gradient $G$, initialise $L=\epsilon I_n$ and $R=\epsilon I_m$ with $\epsilon>0$ to keep the inverse powers defined. Accumulate $L\leftarrow L+GG^\top$ and $R\leftarrow R+G^\top G$, then update
$$
W\leftarrow W-\eta\,L^{-1/4}GR^{-1/4}.
$$
That is $n^2+m^2$ numbers of state, where a full preconditioner for all $nm$ entries would need $n^2m^2$, but the inverse fourth roots take of order $n^3+m^3$ operations, so practical versions recompute them only every few steps. The authors of **SOAP** ([Vyas and others, 2024](https://arxiv.org/abs/2409.11321)) showed that an idealised Shampoo, with the power $-1/2$ in place of $-1/4$, amounts to running Adafactor in the eigenbasis of $L$ and $R$, and run AdamW in that basis instead, recomputing the basis every 10 steps in their runs. With batches of 2 million tokens, its models of 360 and 660 million parameters reached AdamW's final loss in at least 40% fewer steps and at least 35% less wall-clock time in their experiments.

**Muon** takes momentum and then orthogonalises it. In a simplified version without Nesterov momentum, for a weight matrix $W$ inside the blocks, with gradient $G$,
$$
\begin{aligned}
M&\leftarrow\mu M+G,\\
W&\leftarrow W-\eta\,\mathrm{NS}(M),
\end{aligned}
$$
with $\mu=0.95$. If $M=U\Sigma V^\top$ is the compact singular value decomposition retaining only positive singular values, $\mathrm{NS}(M)$ approximates $UV^\top$: the same singular vectors with every retained singular value set to 1, so that a few dominant directions cannot take over the step. A zero matrix stays zero. For other matrices use five steps of a **Newton–Schulz iteration**, $X\leftarrow aX+b(XX^\top)X+c(XX^\top)^2X$, starting from $X=M/\|M\|_F$, where $\|M\|_F$ is the root of the sum of the squared entries, with $a=3.4445$, $b=-4.7750$ and $c=2.0315$. The embeddings, the output layer and the normalisation gains stay with AdamW.

[Jordan and others (2024)](https://kellerjordan.github.io/posts/muon/) introduced Muon in a blog post, with strong results on small models. [Liu and others (2025)](https://arxiv.org/abs/2502.16982) scaled it up: they added weight decay, and multiplied the update of each $n\times m$ matrix by $0.2\sqrt{\max(n,m)}$, which brings the root-mean-square of an exactly orthogonalised full-rank update to 0.2, within AdamW's range, so that AdamW's learning rate and weight decay carry over. In their compute-optimal runs, with 399 million to 1.5 billion non-embedding parameters, Muon matched AdamW with about 52% of the training FLOPs. [Kimi K2 (Kimi Team, 2025)](https://arxiv.org/abs/2507.20534), a mixture of experts with 1.04 trillion parameters, 32 billion of them active, was trained on 15.5 trillion tokens with **MuonClip**: a Muon variant with QK-Clip. After an update, a head whose maximum attention logit exceeded 100 has its unshared query and key projection components rescaled. Attention logits had exploded more often with Muon than with AdamW in their experiments; the K2 run had no loss spikes.

::: example One matrix, four optimisers
A 4,096 × 4,096 matrix has 16,777,216 entries. In fp32, AdamW's two moments for it take 134 MB, and the single momentum of Lion or Muon 67.1 MB. Adafactor without momentum keeps 4,096 row sums and 4,096 column sums, 32.8 kB, 1/4,096 of the space used by AdamW. Shampoo's $L$ and $R$ alone hold as many numbers as AdamW's moments. In Module 12's count, one state instead of two lowers the 16 bytes per parameter to 12 for the matrices that use it, and factored Adafactor without momentum to just over 8.

Now orthogonalise $M=\begin{pmatrix}2&1\\-1&-2\end{pmatrix}$: $M^\top M$ has eigenvalues 9 and 1, so the singular values of $M$ are 3 and 1, and $UV^\top=\begin{pmatrix}1&0\\0&-1\end{pmatrix}$. Divided by $\|M\|_F=\sqrt{10}$, the singular values become 0.949 and 0.316. Since $XX^\top X=U\Sigma^3V^\top$ when $X=U\Sigma V^\top$, a Newton–Schulz step keeps the singular vectors and maps each singular value $\sigma$ to $a\sigma+b\sigma^3+c\sigma^5$: 0.949 to 0.752 and 0.316 to 0.945. The largest is now 1.26 times the smallest, not 3 times. The coefficients trade precision for speed: they map 1 to 0.701, and after five steps the two values are 0.753 and 1.134, near 1 but not at it. For a full-rank 4,096 × 4,096 matrix, $UV^\top$ has a root-mean-square of $1/64\approx0.0156$, which Liu and others' factor, $0.2\times64=12.8$, raises to 0.2.
```check
same(4 + 4, 8)
n11_ = 4096
same(n11_**2, 16777216)
rounds(2*n11_**2*4/Rational(10**6), "134")
rounds(n11_**2*4/Rational(10**6), "67.1")
rounds(2*n11_*4/Rational(10**3), "32.8")
same(2*n11_**2/(2*n11_), 4096)
same(n11_**2 + n11_**2, 2*n11_**2)
same(2 + 2 + 4 + 4 + 4 - 4, 12)
holds(2 + 2 + 4 + Rational(2*n11_*4, n11_**2) > 8)
holds(2 + 2 + 4 + Rational(2*n11_*4, n11_**2) < Rational(801, 100))
a11, b11, c11 = Rational(34445, 10000), Rational(-4775, 1000), Rational(20315, 10000)
def ns_(q_):                                # one Newton-Schulz step on a singular value
    return a11*q_ + b11*q_**3 + c11*q_**5
M11 = Matrix([[2, 1], [-1, -2]])
same(sorted((M11.T*M11).eigenvals()), [1, 9])
u1_, v1_ = Matrix([1, -1])/sqrt(2), Matrix([1, 1])/sqrt(2)
u2_, v2_ = Matrix([1, 1])/sqrt(2), Matrix([1, -1])/sqrt(2)
same(3*u1_*v1_.T + u2_*v2_.T, M11)
same(u1_*v1_.T + u2_*v2_.T, Matrix([[1, 0], [0, -1]]))
same(sqrt(sum(e_**2 for e_ in M11)), sqrt(10))
X11 = M11/sqrt(10)
sig_ = [3/sqrt(10), 1/sqrt(10)]
same(X11*X11.T*X11, sig_[0]**3*u1_*v1_.T + sig_[1]**3*u2_*v2_.T)
same(a11*X11 + b11*X11*X11.T*X11 + c11*(X11*X11.T)**2*X11, ns_(sig_[0])*u1_*v1_.T + ns_(sig_[1])*u2_*v2_.T)
rounds(sig_[0], "0.949")
rounds(sig_[1], "0.316")
rounds(ns_(sig_[0]), "0.752")
rounds(ns_(sig_[1]), "0.945")
same(sig_[0]/sig_[1], 3)
rounds(ns_(sig_[1])/ns_(sig_[0]), "1.26")
same(ns_(1), Rational(701, 1000))
for _ in range(5):
    sig_ = [ns_(q_) for q_ in sig_]
rounds(sig_[0], "0.753")
rounds(sig_[1], "1.134")
same(sqrt(Rational(n11_, n11_**2)), Rational(1, 64))
rounds(Rational(1, 64), "0.0156")
same(Rational(2, 10)*64, Rational(128, 10))
same(Rational(128, 10)*Rational(1, 64), Rational(2, 10))
same(Rational(6, 10)/Rational(1, 10), 6)
rounds(1 - 1/Rational(14, 10), "0.29")
```
:::

How many tokens does an optimiser save? [Wen and others (2025)](https://arxiv.org/abs/2509.02046) tuned optimisers separately across models of about 0.1 to 1.2 billion parameters and budgets of 1 to 8 times the Chinchilla token count. From a fitted AdamW curve, they estimated how many tokens AdamW would need to reach each alternative's final loss and divided by the tokens the alternative actually used. A ratio of 1.4 means about 29% fewer tokens at matched loss. Wall-clock savings depend on the cost of each step.

Against their tuned AdamW baseline this ratio did not exceed 1.4. Even Lion's preferred weight decay was about 0.6, six times AdamW's 0.1. At eight times the Chinchilla token count, matrix-based optimisers such as Muon and SOAP went from about 1.3–1.4 on the smallest models to about 1.1 at 1.2 billion parameters. Rankings could flip during the final learning-rate decay. Liu and others' comparison of the Moonlight mixture of experts with an AdamW counterpart at 1.2 trillion tokens favoured Muon on many tasks, but preceded the final decay. Compare at the intended endpoint and distinguish tokens, FLOPs and elapsed time.

## Elsewhere on this site {#elsewhere}

[AI Module 8](../ai/module_08_EN.html#s6) sets the optimiser, schedule and batch size for a real pretraining plan, and [its Section 5](../ai/module_08_EN.html#s5) transfers a learning rate with μP. [Maths for AI and LLMs, Module 6](../ai-maths/module_06_EN.html#adam) derives Adam, and [Module 5](../ai-maths/module_05_EN.html#curvature) shows how curvature limits a stable step. [Linear Algebra, Module 11](../linear-algebra/module_11_EN.html#svd) introduces the singular value decomposition behind Muon's update. [Pretraining in Practice, Module 4](../pretrain/module_04_EN.html#mup) adds μP to a PyTorch model, checks it with a coordinate check and sweeps the learning rate at two widths, whose curves agree within 0.017 bits per byte under μP, then trains with [a warmup–stable–decay schedule](../pretrain/module_04_EN.html#run), clipping and the z-loss; [its Module 5](../pretrain/module_05_EN.html#consistency) builds the global batch from micro-batches, accumulation and ranks, and says how to change the learning rate when the batch must change.

## Exercises {#exercises}

:::: exercise A point on a cosine {#ex-11-1} ★
A run of 100,000 steps warms up for 2,000, then follows a cosine from a peak of $6\times10^{-4}$ to a floor of $6\times10^{-5}$. What is the learning rate at step 51,000, and at step 75,500?
::: solution
At step 51,000 the run is halfway through its decay, $(51{,}000-2{,}000)/98{,}000=\tfrac12$, so the cosine is 0 and $\eta=6\times10^{-5}+\tfrac12\times5.4\times10^{-4}=3.3\times10^{-4}$. At step 75,500 it is three quarters through, $\cos(3\pi/4)\approx-0.707$, so $\eta=6\times10^{-5}+2.7\times10^{-4}\times(1-0.707)\approx1.39\times10^{-4}$.
```check
pk, fl = Rational(6, 10**4), Rational(6, 10**5)
def lr_(t_):
    return fl + (pk - fl)*(1 + cos(pi*Rational(t_ - 2000, 98000)))/2
same(Rational(51000 - 2000, 98000), Rational(1, 2))
same(lr_(51000), Rational(33, 10**5))
same(Rational(75500 - 2000, 98000), Rational(3, 4))
rounds(lr_(75500)*10**4, "1.39")
```
:::
::::

:::: exercise Buying time with a bigger batch {#ex-11-2} ★★
A model's critical batch size is 2 million tokens. At 0.5 million tokens per batch, a run reaches its target loss in 100,000 steps. How many steps would it need at 1 million and at 4 million tokens per batch, and how many tokens would each run consume?
::: solution
$S=S_{\min}(1+B_{\text{noise}}/B)$ gives $S_{\min}=100{,}000/(1+4)=20{,}000$. At 1 million tokens, $S=20{,}000\times3=60{,}000$ steps and 60 billion tokens. At 4 million, $S=20{,}000\times1.5=30{,}000$ steps and 120 billion tokens. The first run used 50 billion. Doubling the batch saved 40% of the steps for 20% more tokens; going eight times larger saved 70% of the steps but cost 2.4 times the tokens.
```check
Smin_ = Rational(100000, 1 + 4)
same(Smin_, 20000)
same(Smin_*(1 + 2), 60000)
same(Smin_*(1 + Rational(1, 2)), 30000)
same([Rational(1, 2)*100000, 1*60000, 4*30000], [50000, 60000, 120000])
same(1 - Rational(60000, 100000), Rational(2, 5))
same(Rational(60, 50) - 1, Rational(1, 5))
same(1 - Rational(30000, 100000), Rational(7, 10))
same(Rational(120, 50), Rational(12, 5))
```
:::
::::

:::: exercise Why hidden learning rates shrink {#ex-11-3} ★★★
A hidden layer computes $y=Wx$ from an input $x$ of $n$ entries of magnitude about 1. For one example the weight gradient is $\delta x^\top$. Approximate the first bias-corrected Adam step by a step of magnitude $\eta$ opposite each nonzero gradient entry. For $\delta_j\ne0$, show that the change in $y_j$ on this same input has magnitude about $\eta n$. How should the hidden learning rate scale with width to keep that magnitude fixed? What rate does μP give the hidden matrix at width 512 if $2^{-8}$ was best at width 32?
::: solution
The entry $(j,i)$ of the update is $\Delta W_{ji}\approx-\eta\,\mathrm{sign}(\delta_j)\,\mathrm{sign}(x_i)$, so on the same input
$$
\begin{aligned}
\Delta y_j&=\sum_{i=1}^n\Delta W_{ji}x_i\\
&\approx-\eta\,\mathrm{sign}(\delta_j)\sum_{i=1}^n|x_i|,
\end{aligned}
$$
a sum of $n$ terms of the same sign, of size about $\eta n$. Independent unbiased random signs would give only about $\eta\sqrt n$; the update's alignment with its input is what makes it $n$. Keeping $\Delta y_j$ of order 1 as the width grows needs $\eta\propto1/n$ for hidden matrices. At sixteen times the width, μP divides the hidden learning rate by 16: $2^{-8}\times32/512=2^{-12}$, while the input layer keeps $2^{-8}$.
```check
same(Rational(1, 2**8)*Rational(32, 512), Rational(1, 2**12))
same(Rational(512, 32), 16)
xs_ = [1]*512
same(sum(Rational(1, 2**8)*abs(x_) for x_ in xs_), 2)
same(sum(Rational(1, 2**8)*abs(x_) for x_ in xs_[:32]), Rational(1, 8))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why can decaying the learning rate at the end of a run lower the loss?
- [x] Gradient noise keeps the weights jittering around a minimum, and the jitter's cost grows with the learning rate
- [ ] The model learns new facts only at small learning rates
- [ ] Adam's moment estimates become unreliable late in training
> In the noisy quadratic the excess loss is about proportional to the learning rate.

? A run uses batches far larger than its gradient noise scale. What does doubling the batch do?
- [ ] Halves the number of steps
- [x] Barely reduces the steps, while nearly doubling the tokens consumed
- [ ] Leaves both the steps and the tokens unchanged
> In this model, $B_{\text{noise}}/B$ is already small. Halving it changes the step count very little.

? What does μP aim to keep stable as a model widens?
- [ ] The number of training steps
- [x] The best learning rate, by keeping each layer's change per step about the same at every width
- [ ] The batch size
> With the width-dependent scaling in place, a good base rate on a narrow model often transfers to a wider one.
```
