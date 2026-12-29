---
title: Compact operators and finite-rank approximation
part: 4
minutes: 95
needs: Modules 3, 5, 6 and 7
lead: Approximate an infinite-dimensional map by finitely many directions and discover why recovering the input can magnify tiny errors.
goals:
  - Test compactness using bounded input sequences
  - Prove finite-rank approximation for compact operators with Hilbert targets
  - Weigh truncation error against noise amplification in an inverse problem
---

## What can be extracted from bounded data? {#compact}

A bounded linear map preserves boundedness. In infinite dimensions bounded outputs may still point in endlessly different directions. The unit coordinate vectors $e_j$ of $\ell^2$ are separated by distance $\sqrt2$. An operator that shortens the later directions sufficiently can restore a convergent subsequence.

::: definition Compact operator
A bounded linear operator $T:X\to Y$ is **compact** if for every bounded sequence $(x_n)$ in $X$ there exists a subsequence $(x_{n_k})$ for which $Tx_{n_k}$ converges in $Y$. An operator has **finite rank** if its range is finite dimensional.
:::

Every bounded finite-rank operator is compact. Its outputs on a bounded sequence stay bounded in a finite-dimensional space. By the norm comparison in Module 1, the coordinates are bounded. Select convergent subsequences in each of the finitely many coordinates to obtain convergence in norm. In contrast, the identity on $\ell^2$ preserves the separated sequence $e_j$ and fails the compactness test.

## How far can we pass to a limit? {#limit}

::: theorem Limits in operator norm
If $Y$ is Banach and compact operators $T_j:X\to Y$ converge in operator norm to $T$, then $T$ is compact.
:::

::: proof
Take any bounded sequence with $\norm{x_n}\le B$ for some $B>0$. Select a subsequence along which the $T_1$ images converge. Inside it select a further subsequence for $T_2$, and continue. Taking the $k$th term of the $k$th subsequence gives a diagonal subsequence $z_k$ whose images under every fixed $T_j$ converge, since its tail belongs to the $j$th subsequence.

Given $\varepsilon>0$, choose $j$ with $2B\norm{T-T_j}<\varepsilon/2$. Then
$$
\norm{Tz_k-Tz_l}\le2B\norm{T-T_j}+\norm{T_jz_k-T_jz_l}.
$$
For sufficiently large $k,l$ the last term is below $\varepsilon/2$. Thus $Tz_k$ is Cauchy and converges in $Y$.
:::

Convergence on each fixed input alone is weaker. The coordinate projections $P_n$ onto the first $n$ entries of $\ell^2$ satisfy $P_nx\to x$ for each $x$. Yet $\norm{I-P_n}=1$ by testing $e_{n+1}$ and bounding the norm of a tail by the full norm. The limit identity is not compact.

## Use the geometry of the target {#approximation}

::: theorem Finite-rank approximation with a Hilbert target
For normed $X$ and Hilbert $H$, a bounded linear $T:X\to H$ is compact exactly when it is a limit of bounded finite-rank operators in operator norm.
:::

::: proof
The preceding theorem proves one direction. Conversely let $T$ be compact. For each $\varepsilon>0$ the image of the closed unit ball can be covered by finitely many open balls of radius $\varepsilon$. Otherwise, after any finite selection of image points, choose another outside all their $\varepsilon$-balls. The resulting sequence of outputs is separated by at least $\varepsilon$, contradicting compactness.

Let $M$ be the span of the centres of such a finite cover. This finite-dimensional subspace is closed by coordinate completeness. For each $\norm x\le1$ there is a centre within $\varepsilon$ of $Tx$, so the nearest point $P_MTx$ is at least as close. Thus $P_MT$ has finite rank and $\norm{T-P_MT}\le\varepsilon$. Let $\varepsilon$ tend to zero.
:::

## A sharp approximation and an unstable inverse {#diagonal}

On $\ell^2$ set $(Dx)_j=x_j/j$. This bounded operator has norm one. Discarding all outputs after coordinate $n$ gives $D_n=P_nD$ and

$$
\norm{Dx-D_nx}_2^2=\sum_{j>n}\frac{x_j^2}{j^2}\le\frac{\norm x_2^2}{(n+1)^2}.
$$

Testing $e_{n+1}$ gives equality in norm, so $\norm{D-D_n}=1/(n+1)$. Hence $D$ is compact. No operator $R$ of rank at most $n$ can improve on this error. Its restriction to the span of $e_1,\ldots,e_{n+1}$ has a unit kernel vector $u$ by rank–nullity. Then $\norm{(D-R)u}=\norm{Du}\ge1/(n+1)$ since $u$ uses only those first $n+1$ entries.

Recovering $x$ from $y=Dx$ multiplies the $j$th coordinate by $j$. The inverse on the range is unbounded because $\norm{De_j}=1/j$ but $\norm{e_j}=1$. The range contains every finitely supported sequence and misses $(1/j)_{j\ge1}$, whose only possible preimage would be the constant sequence of ones. It is dense and proper, hence incomplete. This explains why the bounded inverse theorem does not apply.

## Limit the noise amplification {#noise}

If data are $y=Dx+\eta$ with $\norm\eta_2\le\delta$, define $R_ny$ by multiplying the first $n$ coordinates by their indices and setting the rest to zero. Since $\norm{R_n}=n$ and $R_nD=P_n$,

$$
\norm{R_ny-x}_2\le\norm{x-P_nx}_2+n\delta.
$$

As the cutoff rises, the tail cannot grow and the noise bound cannot shrink. Knowledge of plausible tails matters as much as the noise level. We can sharpen this estimate. The error from discarded coordinates lies after index $n$, while the retained noise lies in the first $n$ coordinates. Pythagoras gives
$$
\norm{R_ny-x}_2^2=\norm{x-P_nx}_2^2+\norm{R_n\eta}_2^2
\le\norm{x-P_nx}_2^2+n^2\delta^2.
$$
The last inequality is sharp for noise $\eta=\delta e_n$. A fixed noise vector may have very little energy in that direction.

::: compute Recover a short signal from noisy data
Use a finite simulation with a signal supported in coordinates $1$ through $4$ and a noise impulse of size $1/100$ at coordinate $50$. Compare the actual error to the first, additive upper bound for several cutoffs.
```python
from math import sqrt

x = [1/j if j <= 4 else 0 for j in range(1, 51)]
delta = 0.01
y = [a/j for j, a in enumerate(x, 1)]
y[-1] += delta

for n in (2, 4, 20, 50):
    z = [j*b if j <= n else 0 for j, b in enumerate(y, 1)]
    error = sqrt(sum((a-b)**2 for a, b in zip(x, z)))
    bound = sqrt(sum(a*a for a in x[n:])) + n*delta
    print(n, f"{error:.4f}", f"{bound:.4f}")
```
```output
2 0.4167 0.4367
4 0.0000 0.0400
20 0.0000 0.2000
50 0.5000 0.5000
```
Recovering every measured coordinate exactly in the forward model can make the reconstruction worse. The small impulse becomes an error of $50/100$ in the last component.
:::

::: widget name=inverse-cutoff
Now take $x_j=1/j$ through $j=8$, then zero, with one noise impulse $\eta=\delta e_r$. The dots show the actual error for each cutoff and the ring marks the selected one. Compare these errors with the signal tail and the sharper Pythagorean bound.

Start with $r=10$ and raise $n$ from $8$ to $10$. Why is there no cost at $9$? Next try $r=6$ and compare $n=5$ and $n=6$ at several noise levels. Retaining the sixth coordinate replaces the squared error $1/36$ there with $36\delta^2$. Thus the extra coordinate helps exactly when $\delta<1/36$.
:::

## Exercises {#exercises}

:::: exercise A compact diagonal {#ex-8-1} ★
For $Tx=(x_j/2^j)_{j\ge1}$ on $\ell^2$ find $\norm{T-P_nT}$ and conclude compactness.
::: solution nocheck
Every omitted multiplier is at most $2^{-(n+1)}$ and $e_{n+1}$ attains this factor. Thus the norm error is $2^{-(n+1)}\to0$, proving compactness via finite-rank approximation.
:::
::::

:::: exercise The converse diagonal test {#ex-8-2} ★★
For a bounded sequence $a_j$, prove that $(Tx)_j=a_jx_j$ on $\ell^2$ is compact exactly when $a_j\to0$.
::: solution nocheck
If $a_j\to0$, the truncation error is at most $\sup_{j>n}\abs{a_j}\to0$. Otherwise infinitely many multipliers have magnitude at least some $\varepsilon>0$. The corresponding images $a_je_j$ have pairwise distance at least $\sqrt2\varepsilon$, so they have no convergent subsequence.
:::
::::

:::: exercise A converging regularisation rule {#ex-8-3} ★★★
For the operator $D$ and noise bound $0<\delta<1$, choose $n=\lfloor\delta^{-1/2}\rfloor$. Prove $\norm{R_ny-x}_2\to0$ as $\delta\downarrow0$ for every fixed $x\in\ell^2$ and any noise within the bound.
::: solution nocheck
The cutoff tends to infinity, so the fixed signal tail $\norm{x-P_nx}_2$ tends to zero. The noise contribution is at most $n\delta\le\sqrt\delta\to0$. Add the two estimates. This convergence is pointwise in $x$ because the tail size depends on the signal.
:::
::::

## Check yourself {#quiz}

```quiz
? What does compactness of an operator guarantee?
- [ ] All bounded input sequences converge.
- [x] Every bounded input sequence has a subsequence with convergent images.
- [ ] Its range is closed.
> Compactness is a subsequence condition on outputs.

? In which sense do $P_n$ converge to the identity on $\ell^2$?
- [ ] In operator norm
- [ ] Uniformly on the unit ball
- [x] On each fixed input
> The input $e_{n+1}$ always has a full unit of error.

? What does $n\delta$ bound in the truncated inverse estimate?
- [x] The norm of the noise contribution $R_n\eta$ to the reconstruction
- [ ] The exact size of the signal tail
- [ ] The norm of the forward operator
> The largest recovered multiplier is $n$.
```
