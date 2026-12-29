---
title: Compactness and uniform continuity
part: 2
minutes: 80
needs: Modules 2 and 4
lead: When can you set a single input tolerance before anyone tells you where the measurement will be made?
goals:
  - Characterise compact subsets of the real line using subsequences
  - Prove that a continuous function on a nonempty compact set attains its extrema
  - Prove uniform continuity or exhibit pairs that disprove it
---

## Why a missing endpoint matters {#compact}

The function $x\mapsto x$ has supremum $1$ on both $(0,1)$ and $[0,1]$. To find a maximiser we might take $x_n=1-1/n$ for $n\ge2$ and follow the points as their values approach $1$. On the open interval this plan loses its candidate at the last step. The limit lies outside the domain.

::: definition Closed and compact subsets of the real line
A set $K\subseteq\R$ is **closed** if every sequence in $K$ that converges in $\R$ has its limit in $K$. We use the sequential characterisation of **compactness**. Every sequence in a compact set has a subsequence converging to a point of that set, and this property suffices for compactness on the real line.
:::

::: theorem Compact subsets of the real line
A subset of $\R$ is compact exactly when it is closed and bounded.
:::

::: proof
If $K$ is closed and bounded, Bolzano–Weierstrass supplies a convergent subsequence and closedness keeps the limit inside. Conversely, an unbounded set allows a choice $x_n\in K$ with $\abs{x_n}>n$. No subsequence could converge, so a compact set must be bounded. For a convergent sequence in a compact set, some subsequence has limit in the set. Its limit equals the original limit, proving closedness.
:::

In particular $[a,b]$ is compact, because $a\le x_n\le b$ passes to the limit. A compact set may have gaps, as $[0,1]\cup[2,3]$ does. A sequence there visits at least one of the two compact intervals infinitely often.

## Turn an approximate maximiser into a real one {#extrema}

::: theorem Continuous images and extreme values
If $K\subseteq\R$ is compact and $f:K\to\R$ is continuous, then $f(K)$ is compact. If $K$ is also nonempty, $f$ is bounded and attains both its maximum and its minimum.
:::

::: proof
Take any sequence $y_n$ in the image. For each $n$ choose $x_n\in K$ with $f(x_n)=y_n$. Extract a subsequence $x_{n_k}\to c\in K$. Continuity gives $y_{n_k}\to f(c)\in f(K)$, proving compactness. The image is therefore bounded and closed.

For nonempty $K$ put $s=\sup f(K)$. Choose $y_n$ from the image with $s-1/n<y_n\le s$. Since $y_n\to s$ and the image is closed, $s$ belongs to the image. Apply the same argument to $-f$ for the minimum.
:::

## Moving the choice of the point {#uniform}

In ordinary continuity at $x$, you know the location before you choose $\delta$. In **uniform continuity** on $D$, one $\delta$ must cover every pair of inputs in $D$.

$$
\forall\varepsilon>0\quad\exists\delta>0\quad\forall x,y\in D,\qquad
\abs{x-y}<\delta\ \Longrightarrow\ \abs{f(x)-f(y)}<\varepsilon.
$$

On $[-M,M]$ with $M>0$, $\abs{x^2-y^2}\le 2M\abs{x-y}$, so $\delta=\varepsilon/(2M)$ works. On all of $\R$ take $x_n=n$ and $y_n=n+1/n$. Their gap tends to zero while the gap of their squares is $2+1/n^2$. The single tolerance $\varepsilon=1$ defeats every proposed $\delta$.

::: theorem Heine–Cantor
Every continuous real function on a compact subset of $\R$ is uniformly continuous there.
:::

::: proof
Suppose uniform continuity fails. There is a fixed $\varepsilon_0>0$ and, for each $n$, a pair $x_n,y_n\in K$ with $\abs{x_n-y_n}<1/n$ yet $\abs{f(x_n)-f(y_n)}\ge\varepsilon_0$. By compactness extract $x_{n_k}\to c\in K$. Use the **same indices** for the other sequence. Then
$$
\abs{y_{n_k}-c}\le\abs{y_{n_k}-x_{n_k}}+\abs{x_{n_k}-c}\longrightarrow0.
$$
Both output subsequences converge to $f(c)$ by continuity. Their separation tends to zero, a contradiction.
:::

::: compute Where can the bad pairs hide?
For $f(x)=1/x$ on $(0,1]$ take consecutive reciprocals. The first column is $n$, the second the input distance and the third the output distance. Which point is missing from the domain?
```python
from fractions import Fraction

for n in (5, 50, 500, 5000):
    x, y = Fraction(1, n), Fraction(1, n+1)
    print(n, abs(x - y), abs(1/x - 1/y))
```
```output
5 1/30 1
50 1/2550 1
500 1/250500 1
5000 1/25005000 1
```
The pairs approach $0$. On $[a,1]$ for any fixed $0<a<1$, the estimate $\abs{1/x-1/y}\le\abs{x-y}/a^2$ gives a uniform tolerance.
:::

## Exercises {#exercises}

:::: exercise A compact set with infinitely many isolated points {#ex-5-1} ★
Is $K=\{0\}\cup\{1/n:n\in\N\}$ compact? What if we delete zero?
::: solution nocheck
If any value occurs infinitely often, take a constant subsequence. Otherwise, for any $r>0$ only finitely many members of $K$ are at least $r$, and each occurs finitely often. The sequence tends to $0\in K$. Deleting zero leaves the sequence $1/n$ with no subsequence tending to a member of the set.
:::
::::

:::: exercise Uniform continuity on an unbounded interval {#ex-5-2} ★★
Assume nonnegative square roots exist. Prove $\sqrt x$ is uniformly continuous on $[0,\infty)$ without dividing by a quantity near zero.
::: solution nocheck
For $x\ge y\ge0$, $(\sqrt x-\sqrt y)^2\le(\sqrt x-\sqrt y)(\sqrt x+\sqrt y)=x-y$. By symmetry $\abs{\sqrt x-\sqrt y}\le\sqrt{\abs{x-y}}$, so $\delta=\varepsilon^2$ works everywhere. Compactness is sufficient and this example shows it is optional for a particular function.
:::
::::

:::: exercise Recover the missing endpoint {#ex-5-3} ★★★
If $f:(0,1]\to\R$ is uniformly continuous, prove that it extends continuously to $[0,1]$.
::: solution nocheck
Uniform continuity sends Cauchy sequences to Cauchy sequences. Given an output tolerance use its uniform $\delta$ as the input tolerance for the Cauchy condition. Thus $f(1/n)$ has a real limit $L$. For any $x_n\to0$ in $(0,1]$, $\abs{x_n-1/n}\to0$, so uniform continuity gives $\abs{f(x_n)-f(1/n)}\to0$. Hence $f(x_n)\to L$. Defining $f(0)=L$ gives continuity by the sequential criterion.
:::
::::

## Check yourself {#quiz}

```quiz
? Which subset of $\R$ is compact?
- [ ] $(0,1]$
- [ ] $[1,\infty)$
- [x] $[0,1]\cup\{4\}$
> Only the third is both closed and bounded.

? In the proof of Heine–Cantor why use the same subsequence indices twice?
- [x] They preserve the distance bounds for each pair.
- [ ] Every subsequence of a bounded sequence converges.
- [ ] Both inputs must be identical.
> Independently chosen indices could break the pairing.

? Which dependence is allowed for $\delta$ under uniform continuity?
- [ ] The first input point
- [x] The tolerance and the fixed function and domain
- [ ] The particular pair under test
> Pick a single $\delta$ before choosing either input.
```
