---
title: Optimisation at scale
part: 4
minutes: 85
needs: Modules 5 and 10; Adam and mini-batches (Maths for AI and LLMs, Module 6)
lead: Choose a learning rate, a schedule and a batch size that still work when the model grows.
goals:
  - Explain warmup, cosine decay and warmup–stable–decay schedules, and why decay lowers the final loss
  - Estimate how a larger batch trades steps for tokens, from the gradient noise scale
  - Explain how μP lets a learning rate tuned on a small model carry over to a large one
---

## Schedules {#schedules}

The learning rate is the most important setting of a run, and it changes over the run. Almost every large model starts with a **warmup**, raising the learning rate linearly from near zero over the first few thousand steps. Adam's estimate of each gradient's scale rests on very few steps at first, and a freshly initialised network is where large steps most easily throw training off course, so the first steps are kept small. After the warmup the learning rate decays. The commonest choice is **cosine decay** (Loshchilov and Hutter, 2017): over a run of $S$ steps with $W$ of warmup, for $W\le t\le S$,
$$
\begin{aligned}
\eta(t)&=\eta_{\min}+\tfrac12(\eta_{\max}-\eta_{\min})\\
&\quad\times\Bigl(1+\cos\frac{\pi(t-W)}{S-W}\Bigr),
\end{aligned}
$$
which falls slowly at first, fastest in the middle and slowly again at the end. Llama 2 used a peak of $3\times10^{-4}$ for its 7 and 13 billion parameter models, 2,000 warmup steps, and cosine decay to 10% of the peak. Llama 3's 405-billion-parameter model peaked at $8\times10^{-5}$ after 8,000 warmup steps and decayed to $8\times10^{-7}$ over 1.2 million steps.

::: example A cosine schedule
Llama 2 7B saw 2 trillion tokens in batches of about 4 million, so about 500,000 steps. With a peak of $3\times10^{-4}$ and a floor of $3\times10^{-5}$, the learning rate is $1.5\times10^{-4}$ at step 1,000, halfway through the warmup. At step 251,000, halfway through the decay, the cosine is zero and the learning rate is the mean of peak and floor, $1.65\times10^{-4}$. At the last step it is $3\times10^{-5}$.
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

Why decay at all? Near a minimum the gradient still carries noise from the batch, so the weights never settle: each step lands them a little off the bottom, and the higher the learning rate, the further off. Lowering the learning rate at the end lets them settle, and the loss drops in the last part of a run for this reason more than because anything new is learned.

::: example The noise floor of a learning rate
Take a one-dimensional loss $\tfrac12h\theta^2$ whose gradient $h\theta$ comes with independent noise $\xi$ of variance $\sigma^2$. One step gives $\theta\leftarrow(1-\eta h)\theta-\eta\xi$, so the variance of $\theta$ settles where $V=(1-\eta h)^2V+\eta^2\sigma^2$, that is $V=\eta\sigma^2/\bigl(h(2-\eta h)\bigr)$, and the expected loss sits $\tfrac12hV$ above the minimum. With $h=\sigma^2=1$, a learning rate of 0.1 leaves 0.0263 and a learning rate of 0.01 leaves 0.00251: a tenth of the learning rate, about a tenth of the excess loss.
```check
eta1, h1, s2_ = symbols("eta1 h1 s2_", positive=True)
V_ = eta1*s2_/(h1*(2 - eta1*h1))
same(simplify((1 - eta1*h1)**2*V_ + eta1**2*s2_ - V_), 0)
rounds(V_.subs({eta1: Rational(1, 10), h1: 1, s2_: 1})/2, "0.0263")
rounds(V_.subs({eta1: Rational(1, 100), h1: 1, s2_: 1})/2, "0.00251")
```
:::

A cosine schedule has one drawback: its shape depends on the length of the run, fixed before it starts. A run stopped early has not decayed, and one extended has decayed too soon. The **warmup–stable–decay** (WSD) schedule, which MiniCPM (Hu and others, 2024) named and popularised, holds the peak for most of the run and decays only at the end. Hägele and others (2024) found that a constant learning rate followed by a short decay matched a cosine schedule of the same length. A decay can also be branched off from any checkpoint of the stable phase, so one run gives models trained for several lengths: just what a scaling-law study needs (Module 10).

::: example One run, several lengths
A WSD run of 100,000 steps warms up for 1,000, holds the peak until step 80,000, and decays over the last 20,000. A model trained for 50,000 steps comes almost free: branch off the checkpoint at step 40,000 and decay it over 10,000 steps. That costs 10,000 extra steps, a fifth of the 50,000 a separate cosine run would need.
```check
same(100000 - 80000, 20000)
same(40000 + 10000, 50000)
same(Rational(10000, 50000), Rational(1, 5))
```
:::

## Batch size {#batch}

A larger batch averages more examples into each gradient, so each step is less noisy and fewer steps are needed, but each step costs more. McCandlish and others (2018) measured the trade-off with the **gradient noise scale**, here in its simple form, which treats the curvature as the same in every direction
$$
B_{\text{noise}}=\frac{\operatorname{tr}(\Sigma)}{|G|^2},
$$
where $G$ is the true gradient and $\Sigma$ the covariance of one example's gradient. A batch of $B$ examples has gradient noise of total variance $\operatorname{tr}(\Sigma)/B$, as large as the signal $|G|^2$ when $B=B_{\text{noise}}$. To reach a given loss, a run then needs about
$$
S=S_{\min}\Bigl(1+\frac{B_{\text{noise}}}{B}\Bigr)\ \text{steps}
$$
and
$$
D=D_{\min}\Bigl(1+\frac{B}{B_{\text{noise}}}\Bigr)\ \text{tokens},
$$
where $S_{\min}$ is the fewest steps any batch could manage and $D_{\min}=S_{\min}B_{\text{noise}}$ the fewest tokens, with $B$ counted in tokens. (McCandlish and others count examples and write $E$; $D$ keeps Module 10's symbol for tokens.) Well below $B_{\text{noise}}$, doubling the batch nearly halves the steps for almost no extra data. Well above it, the steps hardly fall while the data grows in proportion. At $B=B_{\text{noise}}$, the **critical batch size**, a run takes twice the minimum of each.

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

The noise scale grows as the loss falls, because the true gradient shrinks while the per-example noise does not. So the useful batch grows during a run, and many runs ramp it up. GPT-3 raised its batch from 32,000 tokens to its full size, 3.2 million for the largest model, over the first 4 to 12 billion tokens. Llama 3 405B started at 4 million tokens per batch, doubled to 8 million after 252 million tokens and to 16 million after 2.87 trillion, for stability early and efficiency later.

## Carrying a learning rate across widths {#mup}

The best learning rate for a large model cannot be found by trying several full runs. It has to come from small models. Under the **standard parametrisation** (SP), with every weight matrix initialised with variance $1/\text{fan-in}$, one over the number of inputs it takes, and one learning rate for all of them, the best learning rate drifts as models widen. GPT-3's learning rates show the drift: $6\times10^{-4}$ for its smallest model, of width 768, and $0.6\times10^{-4}$ for the largest, of width 12,288. The width grew sixteenfold and the chosen learning rate fell tenfold.

The cause is Adam's normalised step. Each entry of a weight update has size about $\eta$, whatever the gradient's scale, and for a hidden matrix the update lines up with the layer's input. So the change it makes to each output adds up over all $n$ inputs coherently and grows like $\eta n$ (Exercise 11.3). A wider model therefore changes its features more per step at the same learning rate. The **maximal update parametrisation**, μP (Yang and Hu, 2021), rescales each layer with the width so that every layer's features change by about the same amount per step at any width. For Adam it divides the hidden matrices' learning rate by the width, relative to a base width, and divides the output layer's contribution the same way, leaving the input layer and the biases alone. The best learning rate then stays put: tune it on a narrow model and use it on a wide one. Yang and others (2022) called this **μTransfer**. Tuned on a model of 40 million parameters, it beat the published 6.7-billion-parameter GPT-3, for a tuning cost of 7% of one pretraining run. Its theory covers width; in their experiments settings also carried across depth for pre-norm transformers, and later work extends μP to depth.

::: compute A learning rate that carries over
Train a small MLP with Adam to classify 32-dimensional inputs into 10 classes, labelled by a fixed random network. It has two hidden layers of width 32, 128 or 512. At each width, sweep the learning rate from $2^{-14}$ to $2^{-3}$, in standard parametrisation and in μP, which here divides the hidden matrix's learning rate and the output layer by the width ratio $n/32$, as the mup library does for Adam (the library also scales up the output layer's initial weights; starting them smaller, as here, is allowed in μP). At width 32 the two are identical. The matrices are 32-bit floats, which halves the run time.
```python
import os

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")    # before NumPy loads: one thread is about as fast here
import numpy as np

D_IN, CLASSES, BASE = 32, 10, 32                      # input size, classes, base width
data_rng = np.random.default_rng(0)
W_teacher = data_rng.normal(0, D_IN ** -0.5, (D_IN, 64)), data_rng.normal(0, 0.375, (64, CLASSES))


def teacher(x):                                       # a fixed random network labels the inputs
    return np.argmax(np.tanh(x @ W_teacher[0]) @ W_teacher[1], axis=1)


X_train = data_rng.normal(size=(20000, D_IN)).astype(np.float32)
X_test = data_rng.normal(size=(4000, D_IN)).astype(np.float32)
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
    p = {k: w.astype(np.float32) for k, w in p.items()}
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
        row = " ".join(f"{x:5.2f}" if x < 10 else "  inf" for x in losses)
        print(f"{'muP' if mup else 'SP '} width {width:3d}: {row} | best 2^{exponents[best]}, {losses[best]:.3f};"
              f" at 2^-8 {losses[exponents.index(-8)]:.3f}")
```
```output
held-out loss after 300 steps; learning rates 2^-14 to 2^-3
SP  width  32:  2.32  2.19  2.00  1.61  1.03  0.70  0.61  0.63  0.68  0.76  0.87  1.42 | best 2^-8, 0.608; at 2^-8 0.608
SP  width 128:  1.96  1.61  1.10  0.76  0.64  0.62  0.65  0.72  0.80  0.88  1.06  2.24 | best 2^-9, 0.617; at 2^-8 0.654
SP  width 512:  0.93  0.69  0.61  0.60  0.62  0.65  0.71  0.75  0.81  1.02  1.90  2.25 | best 2^-11, 0.604; at 2^-8 0.712
muP width  32:  2.32  2.19  2.00  1.61  1.03  0.70  0.61  0.63  0.68  0.76  0.87  1.42 | best 2^-8, 0.608; at 2^-8 0.608
muP width 128:  2.23  2.16  1.98  1.49  0.83  0.60  0.58  0.60  0.69  0.76  0.86  1.00 | best 2^-8, 0.577; at 2^-8 0.577
muP width 512:  2.24  2.18  2.01  1.50  0.77  0.57  0.56  0.60  0.66  0.75  0.78  0.91 | best 2^-8, 0.557; at 2^-8 0.557
```
:::

In standard parametrisation the best learning rate falls as the model widens: $2^{-8}$ at width 32, $2^{-9}$ at 128 and $2^{-11}$ at 512. Carried over from width 32, $2^{-8}$ leaves the widest model at 0.712, worse than the narrowest. In μP the best learning rate stays at $2^{-8}$ at every width, and wider models are better there, 0.608, 0.577 and 0.557: μTransfer in miniature. With other random seeds the μP optimum sometimes moves one step of the grid, a factor of 2, while the SP optimum at width 512 stays eight times lower. The SP optima are flat, since anything from $2^{-12}$ to $2^{-10}$ is within 0.02 of the best at width 512, so the drift shows most clearly where the loss blows up: at $2^{-4}$ SP's widest model is already at 1.90, where μP's is at 0.78.

## Elsewhere on this site {#elsewhere}

[AI Module 8](../ai/module_08_EN.html#s6) sets the optimiser, schedule and batch size for a real pretraining plan, and [its Section 5](../ai/module_08_EN.html#s5) transfers a learning rate with μP. [Maths for AI and LLMs, Module 6](../ai-maths/module_06_EN.html#adam) derives Adam, and [Module 5](../ai-maths/module_05_EN.html#curvature) shows how curvature limits a stable step.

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
A hidden layer computes $y=Wx$ from an input $x$ of $n$ entries, each of size about 1. Its gradient is an outer product $\delta x^\top$, and Adam's update has entries of size about $\eta$ with the opposite signs to the gradient's. Show that the update changes each $y_j$ by about $\eta n$, and conclude how the learning rate must scale with the width to keep that change fixed. What learning rate does μP give the hidden matrix of a model of width 512 if $2^{-8}$ was best at width 32?
::: solution
The entry $(j,i)$ of the update is $\Delta W_{ji}\approx-\eta\,\mathrm{sign}(\delta_j)\,\mathrm{sign}(x_i)$, so on the same input
$$
\begin{aligned}
\Delta y_j&=\sum_{i=1}^n\Delta W_{ji}x_i\\
&\approx-\eta\,\mathrm{sign}(\delta_j)\sum_{i=1}^n|x_i|,
\end{aligned}
$$
a sum of $n$ terms of the same sign, of size about $\eta n$. Random signs would give only about $\eta\sqrt n$; the update's alignment with its input is what makes it $n$. Keeping $\Delta y_j$ of order 1 as the width grows needs $\eta\propto1/n$ for hidden matrices. At sixteen times the width, μP divides the hidden learning rate by 16: $2^{-8}\times32/512=2^{-12}$, while the input layer keeps $2^{-8}$.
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
? Why does decaying the learning rate at the end of a run lower the loss?
- [x] Gradient noise keeps the weights jittering around a minimum, and the jitter's cost grows with the learning rate
- [ ] The model learns new facts only at small learning rates
- [ ] Adam's moment estimates become unreliable late in training
> In the noisy quadratic the excess loss is about proportional to the learning rate.

? A run uses batches far larger than its gradient noise scale. What does doubling the batch do?
- [ ] Halves the number of steps
- [x] Barely reduces the steps, while nearly doubling the tokens consumed
- [ ] Leaves both the steps and the tokens unchanged
> Above the noise scale the gradient is already nearly exact, so a bigger batch mostly wastes data.

? What does μP keep stable as a model widens?
- [ ] The number of training steps
- [x] The best learning rate, by keeping each layer's change per step about the same at every width
- [ ] The batch size
> Under μP a learning rate tuned on a narrow model carries over to a wide one.
```
