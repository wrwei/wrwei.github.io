---
title: Scaling laws
part: 4
minutes: 90
needs: Modules 1 and 4; least squares (Linear Algebra, Module 8)
lead: Read a scaling law, split a training budget between parameters and tokens, and see how such laws are fitted.
goals:
  - Read a power law on log–log axes, and the law $L(N,D)=E+A/N^\alpha+B/D^\beta$
  - Derive the compute-optimal split of $C\approx6ND$: at $10^{21}$ FLOPs and 20 tokens per parameter, about 2.9 billion parameters and 58 billion tokens
  - Explain over-training for cheaper inference, and the debate about emergent abilities
---

## Power laws {#power}

Train the same kind of model at many sizes and its loss falls smoothly and predictably. Kaplan and others (2020) trained transformers from 768 to 1.5 billion parameters, not counting the embedding, and found the loss falling as a power of the model size, $L(N)=(N_c/N)^{0.076}$, when data was plentiful, and as a power of the number of training tokens, with exponent 0.095, when the model was large enough. Some of these trends held over more than six orders of magnitude. The shape of the model, wide or deep, mattered little once its parameter count was fixed.

A **power law** $y=cx^{-\alpha}$ is a straight line on log–log axes, since $\log y=\log c-\alpha\log x$: its slope is $-\alpha$, and every tenfold increase of $x$ multiplies $y$ by the same factor, $10^{-\alpha}$. The loss cannot fall forever, though, since no model beats the entropy of its text (Module 1). So the modern form of a **scaling law** keeps the power laws for the part of the loss above an irreducible floor:
$$
L(N,D)=E+\frac{A}{N^\alpha}+\frac{B}{D^\beta}.
$$
Here $E$ stands for the loss of an ideal model, the entropy of the text, though a fitted $E$ only estimates it, and fits of the same runs can disagree (below); $A/N^\alpha$ is what a model of $N$ parameters misses however long it trains; and $B/D^\beta$ is what training on only $D$ tokens costs. The constants are fitted to training runs, and belong to one corpus, one tokenizer and one recipe. Plotted without subtracting $E$, the loss bends on log–log axes and flattens towards the floor.

::: example Reading a power law
A model family's loss above the floor is 0.80 nats per token at $10^8$ parameters and 0.36 at $10^9$. A tenfold increase multiplied it by $0.36/0.80=0.45$, so $\alpha=-\log_{10}0.45\approx0.347$, and the line on log–log axes has slope $-\alpha$. At $10^{10}$ parameters the law predicts $0.36\times0.45=0.162$: each tenfold step buys the same factor, and so less in absolute terms than the one before.
```check
ratio_ = Rational(36, 100)/Rational(80, 100)
same(ratio_, Rational(45, 100))
rounds(-log(ratio_, 10), "0.347")
same(Rational(36, 100)*ratio_, Rational(162, 1000))
```
:::

## Kaplan and Chinchilla {#chinchilla}

A budget raises the practical question: how to split it. Training a model of $N$ parameters on $D$ tokens costs about $C=6ND$ FLOPs (Module 4), so at a fixed budget a larger model sees fewer tokens. Kaplan and others concluded that the model should grow much faster than the data, $N_{\text{opt}}\propto C^{0.73}$, and that large models should stop well short of convergence. GPT-3, 175 billion parameters on 300 billion tokens, and DeepMind's Gopher, 280 billion on 300 billion, were trained at one or two tokens per parameter.

Hoffmann and others (2022) trained over 400 models, from 70 million to over 16 billion parameters on 5 to 500 billion tokens, and asked the question three ways:

1. Train each model size for several lengths, and at each amount of compute take the lowest loss any run reached.
2. At each of nine budgets, from $6\times10^{18}$ to $3\times10^{21}$ FLOPs, train models of several sizes, each on the tokens the budget leaves it. Their final losses form a valley, an **isoFLOP profile**, and a parabola in $\log N$ through it finds the lowest point.
3. Fit the law above to every final loss, and minimise it subject to $C=6ND$.

All three gave $N_{\text{opt}}\propto C^a$ with $a$ near one half (0.50, 0.49 and 0.46): parameters and tokens should grow together. At the budgets they studied that meant about 20 tokens per parameter, and Gopher was far too large for its data. Chinchilla, 70 billion parameters trained on 1.4 trillion tokens with Gopher's budget, beat Gopher on nearly every evaluation, and costs a quarter as much to run.

The third method gives the optimum in closed form. With $D=C/(6N)$ the law depends on $N$ alone, and setting its derivative to zero (Exercise 10.3) gives
$$
N_{\text{opt}}=G\Bigl(\frac C6\Bigr)^{a},\qquad D_{\text{opt}}=\frac1G\Bigl(\frac C6\Bigr)^{b},
$$
$$
a=\frac{\beta}{\alpha+\beta},\quad b=\frac{\alpha}{\alpha+\beta},\quad G=\Bigl(\frac{\alpha A}{\beta B}\Bigr)^{\frac{1}{\alpha+\beta}}.
$$
The exponents add up to 1, because $ND=C/6$. A model is **compute-optimal** when it sits at this point for its budget; there the model term $A/N^\alpha$ is $\beta/\alpha$ times the data term $B/D^\beta$.

::: example The optimum for 10^21 FLOPs
At 20 tokens per parameter, $C=6N\times20N=120N^2$, so $N=\sqrt{10^{21}/120}\approx2.89\times10^9$ and $D=20N\approx5.77\times10^{10}$: a model of 2.9 billion parameters on 58 billion tokens. The refitted law below puts the optimum at 2.78 billion parameters and 21.6 tokens per parameter (the compute block's "optimum N" column).
```check
N21 = sqrt(Rational(10**21, 120))
same(6*N21*(20*N21), 10**21)
rounds(N21/10**9, "2.89")
rounds(20*N21/10**9, "57.7")
G21_ = (Float("0.3478")*Float("482.01")/(Float("0.3658")*Float("2085.43")))**(1/(Float("0.3478") + Float("0.3658")))
N21opt = G21_*(Float(10)**21/6)**(Float("0.3658")/(Float("0.3478") + Float("0.3658")))
rounds(N21opt/10**9, "2.78")
rounds(Float(10)**21/(6*N21opt**2), "21.6")
```
:::

Why did the two studies disagree? Hoffmann and others pointed to the learning-rate schedule. Kaplan and others decayed every run's learning rate over the same 130 billion tokens and read losses from part-way through. The loss of a short run, read from the middle of a schedule meant for a longer one, is higher than the run would reach with a schedule of its own length. Hoffmann and others argued that this underrated training on fewer tokens than the schedule's length, and so helped lead Kaplan to models that grow faster than their data. Kaplan's models were also smaller, many under 100 million parameters. Later work found more. Pearce and Song (2024) traced much of the gap to Kaplan's counting only non-embedding parameters at small scale, where the embedding is a large share of a model; the compute block shows the effect. Porian and others (2024) corrected the compute of the last layer, the length of warm-up and the tuning of the optimiser at each size, recovered Chinchilla's law, and found the schedule mattered less than Hoffmann had thought.

The third method had trouble of its own. Besiroglu and others (2024) reconstructed the data from the paper's figures and refitted the law. Hoffmann and others' constants, printed rounded as $E=1.69$, $A=406.4$, $B=410.7$, $\alpha=0.34$ and $\beta=0.28$, fit the data poorly. Most of the misfit comes from the rounding, but even the unrounded values fit worse than the best fit, because their optimiser had stopped before it converged. Their optimum also drifts towards more tokens per parameter as budgets grow, about 59 at Gopher's budget (Exercise 10.3), against Chinchilla's 20. The refit is
$$
L(N,D)=1.8172+\frac{482.01}{N^{0.3478}}+\frac{2085.43}{D^{0.3658}}
$$
in nats per token, and agrees with methods 1 and 2: about 20 tokens per parameter. This lesson uses it. It describes Chinchilla's data and tokenizer, though, and other corpora give other constants: Llama 3's own isoFLOP fit called for about 40 tokens per parameter.

::: example Chinchilla against Gopher
$6ND$ gives Chinchilla $6\times70\times10^9\times1.4\times10^{12}=5.88\times10^{23}$ FLOPs and Gopher $6\times280\times10^9\times3\times10^{11}=5.04\times10^{23}$; the paper's more detailed count puts both at $5.76\times10^{23}$. The refit predicts $1.8172+0.0815+0.0752=1.974$ nats per token for Chinchilla and $1.8172+0.0503+0.1321=2.000$ for Gopher. Gopher's model term is smaller, but its data term is much larger: it was starved of tokens. Chinchilla's two terms are nearly equal, as at the optimum, where their ratio is $\beta/\alpha\approx1.05$.
```check
E_, A_, B_ = Float("1.8172"), Float("482.01"), Float("2085.43")
al_, be_ = Float("0.3478"), Float("0.3658")
same(6*70*10**9*14*10**11, Rational(588, 100)*10**23)
same(6*280*10**9*3*10**11, Rational(504, 100)*10**23)
rounds(A_/Float(7e10)**al_, "0.0815")
rounds(B_/Float(1.4e12)**be_, "0.0752")
rounds(A_/Float(2.8e11)**al_, "0.0503")
rounds(B_/Float(3e11)**be_, "0.1321")
rounds(E_ + A_/Float(7e10)**al_ + B_/Float(1.4e12)**be_, "1.974")
rounds(E_ + A_/Float(2.8e11)**al_ + B_/Float(3e11)**be_, "2.000")
rounds(be_/al_, "1.05")
```
:::

## Beyond compute-optimal {#beyond}

A compute-optimal model is the cheapest way to reach a loss in training. But a model is trained once and used many times, and every token it generates costs about $2N$ FLOPs (Module 4). A model that will serve many requests is cheaper over its life if it is smaller and trained on more tokens than the optimum: **over-training**. Sardana and others (2024) folded expected inference into the law, and found that models kept improving far beyond the optimum: a 150-million-parameter model up to 10,000 tokens per parameter, and larger ones as far as they tested, 1,000. Meta trained the 8-billion-parameter Llama 3 on over 15 trillion tokens. The Llama 3 paper says its smaller models were trained "much longer than is compute-optimal", and perform better than compute-optimal models at the same inference budget. The same paper shows method 2 at work: isoFLOP parabolas from $6\times10^{18}$ to $10^{22}$ FLOPs, extrapolated to its budget of $3.8\times10^{25}$, called for 402 billion parameters on 16.55 trillion tokens. Meta trained 405 billion on 15.6 trillion.

::: example Over-training
Llama 3 8B saw $15\times10^{12}/8\times10^9=1{,}875$ tokens per parameter, at $6ND=7.2\times10^{23}$ FLOPs, a little more than Chinchilla's budget. There the refit's optimum is about 81 billion parameters on 1.48 trillion tokens. The refit describes Chinchilla's data and not Llama 3's, so only its comparisons mean anything, and even they lean optimistic here: Chinchilla's runs went up to about 100 tokens per parameter, and a law fitted to such runs overstates what extra tokens buy at extreme ratios (Sardana and others, 2024). It predicts 2.022 nats per token for the 8B model and 1.968 for the optimum, 0.054 worse. But the 8B model costs about a tenth as much per generated token. Trained compute-optimally, it would have stopped at about 164 billion tokens, with a predicted loss of 2.155.
```check
same(Rational(15*10**12, 8*10**9), 1875)
same(6*8*10**9*15*10**12, Rational(72, 100)*10**24)
G_ = (al_*A_/(be_*B_))**(1/(al_ + be_))
N72 = G_*(Float(7.2e23)/6)**(be_/(al_ + be_))
D72 = Float(7.2e23)/(6*N72)
rounds(N72/10**9, "81")
rounds(D72/10**12, "1.48")
rounds(E_ + A_/Float(8e9)**al_ + B_/Float(1.5e13)**be_, "2.022")
rounds(E_ + A_/N72**al_ + B_/D72**be_, "1.968")
rounds(A_/Float(8e9)**al_ + B_/Float(1.5e13)**be_ - A_/N72**al_ - B_/D72**be_, "0.054")
rounds(N72/(8*10**9), "10.1")
D8 = (Float(8e9)/G_)**((al_ + be_)/be_)/Float(8e9)
rounds(D8/10**9, "164")
rounds(E_ + A_/Float(8e9)**al_ + B_/D8**be_, "2.155")
```
:::

A scaling law predicts the loss, not what a model can do. Wei and others (2022) called an ability **emergent** if it is absent in smaller models and present in larger ones, so that it cannot be predicted by extrapolating from small models. On several benchmarks, accuracy sat near chance across many model sizes, then rose sharply. Schaeffer and others (2023) argued that much of this lies in the measurement. An all-or-nothing metric such as exact match turns a smooth gain in per-token accuracy into a sudden jump, while a continuous one, such as the probability given to the right answer, improves smoothly and predictably. Some abilities may still change sharply under every metric, but a jump should be checked against a continuous measure before it is called emergent. The Llama 3 team predicted benchmark scores in two steps: from compute to the log-likelihood of the right answers, which scales smoothly, then from that to accuracy.

::: example A longer answer looks more emergent
Three models of increasing size get 80%, 90% and 95% of answer tokens right. Exact match on a one-token answer rises smoothly, 0.80, 0.90, 0.95. On a twenty-token answer it is $p^{20}$: 0.0115, 0.122 and 0.358, a thirty-fold rise from near zero. Its logarithm, $20\ln p$, climbs steadily from $-4.46$ to $-1.03$: on a log scale nothing sudden happened.
```check
rounds(Rational(8, 10)**20, "0.0115")
rounds(Rational(9, 10)**20, "0.122")
rounds(Rational(95, 100)**20, "0.358")
rounds(Rational(95, 100)**20/Rational(8, 10)**20, "31.1")
rounds(20*log(Rational(8, 10)), "-4.46")
rounds(20*log(Rational(95, 100)), "-1.03")
```
:::

::: widget name=scaling
Choose a compute budget and see its isoFLOP valley: the loss of every model the budget can train, with the compute-optimal one marked. Move your own model away from the optimum to see what over-training costs, and switch between the refit and Hoffmann and others' original fit, with its constants unrounded.
:::

::: compute Fitting a law the way Chinchilla did
Fitting a law to the Module 5 model's own runs did not work. At toy scale the final losses were noisy, and the model learned the grammar in stages rather than along a smooth curve, so the fitted floor fell below the language's entropy. This example simulates the runs instead. Take the refit as the truth. At four budgets from $10^{18}$ to $10^{21}$ FLOPs, train nine model sizes each, a factor of 2 apart, and add noise of 0.005 nats to each final loss. Find the optimum both ways Hoffmann and others did, with a parabola per budget (method 2) and with a fitted law (method 3), and use each to plan a run at Gopher's budget. For fixed exponents the law is linear in $E$, $A$ and $B$, so method 3 can search a grid of exponents with least squares for the rest. Last, count the optimal models and their compute without the embedding, as Kaplan and others did.
```python
import math

import numpy as np

E, A, B, ALPHA, BETA = 1.8172, 482.01, 2085.43, 0.3478, 0.3658   # the refitted law, nats per token
GOPHER = 5.76e23                                      # Gopher's budget in FLOPs, also Chinchilla's


def law(N, D, e=E, a=A, b=B, alpha=ALPHA, beta=BETA):
    """The loss of a model of N parameters trained on D tokens."""
    return e + a / N ** alpha + b / D ** beta


def optimum(C, a=A, b=B, alpha=ALPHA, beta=BETA):
    """The model size and token count that minimise the law at C = 6ND FLOPs."""
    G = (alpha * a / (beta * b)) ** (1 / (alpha + beta))
    N = G * (C / 6) ** (beta / (alpha + beta))
    return N, C / (6 * N)


# Simulated runs: at each budget, nine model sizes a factor of 2 apart around a guess of
# 20 tokens per parameter. Each final loss comes from the law, plus noise.
rng = np.random.default_rng(0)
budgets = np.array([1e18, 1e19, 1e20, 1e21])
runs = [(C, N) for C in budgets for N in math.sqrt(C / 120) * 2.0 ** np.arange(-4, 5)]
C_, N_ = map(np.array, zip(*runs))
D_ = C_ / (6 * N_)
loss = law(N_, D_) + rng.normal(0, 0.005, len(runs))
print(f"{len(runs)} runs, {N_.min():.2g} to {N_.max():.2g} parameters")

# Method 2: a parabola in log N through each budget's runs; its lowest point is the optimum
valley = []
for C in budgets:
    at = C_ == C
    c2, c1, c0 = np.polyfit(np.log(N_[at]), loss[at], 2)
    valley.append(math.exp(-c1 / (2 * c2)))
slope, intercept = np.polyfit(np.log(budgets), np.log(valley), 1)

# Method 3: fit the law to every run; for fixed exponents it is linear in E, A and B
best = None
for alpha in np.arange(0.2, 0.6, 0.005):
    for beta in np.arange(0.2, 0.6, 0.005):
        X = np.column_stack([np.ones(len(runs)), N_ ** -alpha, D_ ** -beta])
        coef = np.linalg.lstsq(X, loss, rcond=None)[0]
        sse = ((X @ coef - loss) ** 2).sum()
        if best is None or sse < best[0]:
            best = (sse, alpha, beta, coef)
_, alpha, beta, (e, a, b) = best
print(f"fitted law: E {e:.3f}, A {a:.0f}, alpha {alpha:.3f}, B {b:.0f}, beta {beta:.3f}")

print("  budget  optimum N   parabola  fitted law  tokens per parameter")
for C, v in zip(budgets, valley):
    N0, D0 = optimum(C)
    print(f"{C:8.0e} {N0:10.3g} {v:10.3g} {optimum(C, a, b, alpha, beta)[0]:11.3g} {D0 / N0:12.1f}")
print(f"N_opt grows as C^a with a = {slope:.3f} by the parabolas, {beta / (alpha + beta):.3f} by the fitted law"
      f" and {BETA / (ALPHA + BETA):.3f} in the law itself")
N_par = math.exp(intercept + slope * math.log(GOPHER))
N_fit = optimum(GOPHER, a, b, alpha, beta)[0]
N_law, D_law = optimum(GOPHER)
print(f"at {GOPHER:.3g} FLOPs: {N_par / 1e9:.0f}B parameters by the parabolas, {N_fit / 1e9:.0f}B by the fitted law;"
      f" the law's optimum is {N_law / 1e9:.0f}B on {D_law / 1e12:.2f}T tokens")


def non_embedding(N):
    """Kaplan and others counted only the blocks' 12 L d^2 parameters (Module 4). With GPT-2 small's shape,
    d = 64 L, and its vocabulary of 50,257 tokens, a model of N parameters in all has width d with
    12 L d^2 + 50,257 d = N."""
    d = max(r.real for r in np.roots([12 / 64, 0, 50257, -N]) if abs(r.imag) < 1e-6)
    return 12 / 64 * d ** 3


def kaplan_count(budgets):
    """The embedding's share of each optimal model, and the exponent of the optimal size against compute
    when both leave the embedding out, as Kaplan and others counted: C = 6 x (non-embedding N) x D."""
    sizes = np.array([optimum(C)[0] for C in budgets])
    blocks = np.array([non_embedding(N) for N in sizes])
    return 1 - blocks / sizes, np.polyfit(np.log(budgets * blocks / sizes), np.log(blocks), 1)[0]


share, slope_ne = kaplan_count(budgets)
print("embedding's share of the optimal model: " + ", ".join(f"{x:.0%}" for x in share))
share_small, slope_small = kaplan_count(budgets / 1000)
print(f"without the embedding in N and C, the optimal size grows as C^{slope_ne:.3f};"
      f" at 1e15 to 1e18 FLOPs, where the embedding is {share_small[-1]:.0%} to {share_small[0]:.0%}, as C^{slope_small:.3f}")
```
```output
36 runs, 5.7e+06 to 4.6e+10 parameters
fitted law: E 1.819, A 499, alpha 0.350, B 2055, beta 0.365
  budget  optimum N   parabola  fitted law  tokens per parameter
   1e+18   8.05e+07   7.88e+07    8.05e+07         25.7
   1e+19   2.62e+08   2.56e+08    2.61e+08         24.2
   1e+20   8.53e+08   8.43e+08    8.45e+08         22.9
   1e+21   2.78e+09   2.69e+09    2.74e+09         21.6
N_opt grows as C^a with a = 0.512 by the parabolas, 0.510 by the fitted law and 0.513 in the law itself
at 5.76e+23 FLOPs: 70B parameters by the parabolas, 70B by the fitted law; the law's optimum is 72B on 1.33T tokens
embedding's share of the optimal model: 40%, 20%, 9%, 4%
without the embedding in N and C, the optimal size grows as C^0.543; at 1e15 to 1e18 FLOPs, where the embedding is 40% to 99%, as C^0.703
```
:::

Both methods recover the law's exponent, $a\approx0.51$, from runs of at most $10^{21}$ FLOPs, and plan a run 576 times larger: 70 billion parameters, about 3% below the law's own optimum of 72 billion on 1.33 trillion tokens. That is Chinchilla's size. The parabolas land 1–3% below the optimum at each budget, because the valley is not a parabola: it rises more steeply towards large models, which run short of data, than towards small ones, and the nine sizes are centred on 20 tokens per parameter rather than on the optimum. Method 3 did well partly because the simulated runs follow the law's form exactly. Real runs do not, and Hoffmann and others weighted their fit with a robust loss on log losses (a Huber loss). The last two lines show Pearce and Song's point. The embedding is 40% of the optimal model at $10^{18}$ FLOPs and 4% at $10^{21}$, so leaving it out of both the size and the compute shrinks small models more than large ones and steepens the trend, from 0.51 to 0.54 here. At budgets a thousand times smaller, where the optimal models have under 100 million parameters, like many of Kaplan and others' runs, the embedding is 40% to 99% of the model, and the same count gives 0.70, close to Kaplan's 0.73.

## Elsewhere on this site {#elsewhere}

[AI Module 7](../ai/module_07_EN.html#s4) derives the same optimum, works Gopher against Chinchilla with the published constants, and discusses their rounding. [Its next section](../ai/module_07_EN.html#s5) prices over-training over a model's life, and [Lab 3](../ai/module_07_EN.html#lab3) fits the law with a Huber loss and a bootstrap. [AI Module 8](../ai/module_08_EN.html#s1) plans a pretraining budget. [Linear Algebra, Module 8](../linear-algebra/module_08_EN.html#least-squares) covers the least squares in method 3.

## Exercises {#exercises}

:::: exercise A budget split {#ex-10-1} ★
A lab has $6\times10^{23}$ FLOPs. At 20 tokens per parameter and $C=6ND$, how large a model should it train, and on how many tokens? How do both change if the budget grows a hundredfold?
::: solution
$120N^2=6\times10^{23}$, so $N=\sqrt{5\times10^{21}}\approx7.07\times10^{10}$, about 71 billion parameters, and $D=20N\approx1.41\times10^{12}$ tokens: Chinchilla's own size. A hundredfold budget multiplies each by $\sqrt{100}=10$: 707 billion parameters on 14.1 trillion tokens.
```check
N23 = sqrt(Rational(6*10**23, 120))
rounds(N23/10**9, "70.7")
rounds(20*N23/10**12, "1.41")
same(sqrt(Rational(6*10**25, 120))/N23, 10)
```
:::
::::

:::: exercise What more data buys {#ex-10-2} ★★
With the refit, predict the loss of a model of 1 billion parameters trained on 20 billion tokens, and on 200 billion. What is the lowest loss a model of this size could reach with unlimited data, and how much of the gap to it does the tenfold data close?
::: solution
The model term is $482.01/(10^9)^{0.3478}\approx0.357$, so the floor for this size is $1.8172+0.357\approx2.174$. The data term is 0.356 at 20 billion tokens, a loss of 2.530, and 0.153 at 200 billion, a loss of 2.328. Tenfold data multiplies the data term by $10^{-0.3658}\approx0.431$, closing 57% of the gap to 2.174. More data would close more of it, ever more slowly, but no amount of data takes this model below 2.174: that needs a larger model.
```check
m1 = A_/Float(1e9)**al_
d20 = B_/Float(2e10)**be_
d200 = B_/Float(2e11)**be_
rounds(m1, "0.357")
rounds(E_ + m1, "2.174")
rounds(d20, "0.356")
rounds(E_ + m1 + d20, "2.530")
rounds(d200, "0.153")
rounds(E_ + m1 + d200, "2.328")
rounds(Float(10)**(-be_), "0.431")
rounds(1 - Float(10)**(-be_), "0.569")
```
:::
::::

:::: exercise The compute-optimal exponents {#ex-10-3} ★★★
Substitute $D=C/(6N)$ into $L=E+A/N^\alpha+B/D^\beta$ and show that the loss is lowest at $N_{\text{opt}}=G(C/6)^a$, with $a=\beta/(\alpha+\beta)$ and $G=(\alpha A/(\beta B))^{1/(\alpha+\beta)}$, and that there the model term is $\beta/\alpha$ times the data term. Find $a$ for the refit and for Hoffmann and others' unrounded fit, $\alpha=0.3392$, $\beta=0.2849$, $A=406.4$, $B=410.7$. With the latter, how many tokens per parameter does the optimum use at Gopher's budget of $5.76\times10^{23}$ FLOPs?
::: solution
Along the budget, $L(N)=E+AN^{-\alpha}+B(C/6)^{-\beta}N^{\beta}$. Its derivative is $-\alpha AN^{-\alpha-1}+\beta B(C/6)^{-\beta}N^{\beta-1}$. Setting it to zero and multiplying by $N$ gives $\alpha AN^{-\alpha}=\beta B(C/6)^{-\beta}N^{\beta}=\beta BD^{-\beta}$: the model term is $\beta/\alpha$ times the data term. Collecting the powers of $N$ gives $N^{\alpha+\beta}=\frac{\alpha A}{\beta B}(C/6)^{\beta}$, which is the formula. In $u=\ln N$ the loss is $E+Ae^{-\alpha u}+B(C/6)^{-\beta}e^{\beta u}$, a sum of convex functions, so this one stationary point is the minimum. For the refit $a=0.3658/0.7136\approx0.513$. For the unrounded original fit $a=0.2849/0.6241\approx0.456$ and $G\approx1.300$, so at Gopher's budget $N_{\text{opt}}\approx4.03\times10^{10}$ and $D_{\text{opt}}=(C/6)/N_{\text{opt}}\approx2.38\times10^{12}$: 59 tokens per parameter, three times Chinchilla's ratio. The rounded constants printed in the paper give 93, as AI Module 7 finds.
```check
rounds(be_/(al_ + be_), "0.513")
alH, beH, AH, BH = Float("0.3392"), Float("0.2849"), Float("406.4"), Float("410.7")
rounds(beH/(alH + beH), "0.456")
GH = (alH*AH/(beH*BH))**(1/(alH + beH))
rounds(GH, "1.300")
NH = GH*(Float(5.76e23)/6)**(beH/(alH + beH))
rounds(NH/10**10, "4.03")
rounds(Float(5.76e23)/6/NH/10**12, "2.38")
rounds(Float(5.76e23)/6/NH**2, "59")
NR = (Float("0.34")*AH/(Float("0.28")*BH))**(1/Float("0.62"))*(Float(5.76e23)/6)**(Float("0.28")/Float("0.62"))
rounds(Float(5.76e23)/6/NR**2, "93")
```
:::
::::

## Check yourself {#quiz}

```quiz
? A power law $y=cx^{-\alpha}$ is plotted on log–log axes. What does the plot look like?
- [x] A straight line of slope $-\alpha$
- [ ] A parabola with its lowest point at $x=c$
- [ ] A curve that flattens towards a floor
> $\log y=\log c-\alpha\log x$. A law with a floor, $E+A/N^\alpha$, is the one that flattens.

? Under $C=6ND$ and $N_{\text{opt}}\propto C^{0.5}$, the budget grows a hundredfold. What happens to the compute-optimal model?
- [ ] Its parameters grow a hundredfold and its tokens stay the same
- [x] Its parameters and its tokens each grow tenfold
- [ ] Its tokens grow a hundredfold and its parameters stay the same
> $100^{0.5}=10$ for each, and $10\times10=100$ keeps $C=6ND$.

? Why train a model on far more tokens than the compute-optimal number?
- [ ] It lowers the loss more than any larger model could at the same budget
- [x] A smaller model costs less every time it is used, which can outweigh the extra training
- [ ] The scaling law stops applying beyond 20 tokens per parameter
> Over-training trades a little loss at a fixed training budget for a cheaper model to serve.
```
