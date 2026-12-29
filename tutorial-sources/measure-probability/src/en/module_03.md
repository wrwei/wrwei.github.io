---
title: Modes of convergence and uniform integrability
part: 1
minutes: 105
needs: Modules 1–2, Fatou's lemma and dominated convergence
lead: A sequence goes to zero on every sample path while its expectation stays at one. Find exactly what prevents the limit from passing through the integral.
goals:
  - Distinguish four modes of convergence by their quantifiers
  - Extract an almost surely convergent subsequence from convergence in probability
  - Prove the criterion relating uniform integrability to convergence in mean
---

## What does small error mean? {#modes}

Suppose an estimator $X_n$ is intended to approximate $X$. Do we want small average absolute error, a small probability of a visible error today, or eventual accuracy along almost every entire run? The distinction matters in a repeated experiment. To compare values on the same run, put the variables on a common probability space.

| Mode | Definition | What is controlled? |
|---|---|---|
| Almost sure | $P(\{\omega:X_n(\omega)\to X(\omega)\})=1$ | Entire paths outside a single null set |
| In probability | $P(\lvert X_n-X\rvert>\varepsilon)\to0$ for every $\varepsilon>0$ | Large errors at each late index |
| In $L^p$ for $p\ge1$ | $E[\lvert X_n-X\rvert^p]\to0$ for variables in $L^p$ | Size of the error including rare large values |
| In distribution | $F_n(x)\to F(x)$ at every continuity point of $F$ | The laws alone |

We write $X_n\Rightarrow X$ for convergence in distribution. It even permits different underlying probability spaces. Why restrict the test to continuity points? The constants $X_n=1/n$ converge pointwise to zero. At the jump $x=0$ of the limiting distribution function we have $F_n(0)=0$ for every $n$, whereas $F(0)=1$.

## Which arrows can we prove? {#implications}

Almost sure convergence implies convergence in probability. For fixed $\varepsilon>0$, apply [dominated convergence](../measure-theory/module_06_EN.html#dct) to $\mathbf1\{\lvert X_n-X\rvert>\varepsilon\}$. The indicators tend to zero almost surely and are bounded by one. Convergence in $L^p$ also implies convergence in probability by Markov's inequality

$$
P(\lvert X_n-X\rvert>\varepsilon)\le\frac{E[\lvert X_n-X\rvert^p]}{\varepsilon^p}.
$$

Convergence in probability implies convergence in distribution. Let $e_n=P(\lvert X_n-X\rvert>\varepsilon)$. Away from the error event, $X\le x-\varepsilon$ ensures $X_n\le x$, and $X_n\le x$ ensures $X\le x+\varepsilon$. Therefore

$$
F(x-\varepsilon)-e_n\le F_n(x)\le F(x+\varepsilon)+e_n.
$$

First take lower and upper limits in $n$, then let $\varepsilon$ decrease to zero at a continuity point of $F$. Both bounds converge to $F(x)$. The reverse implication fails in general. Let $U$ be uniform on $(0,1)$ and set $X_n=1-U$ for every $n$ and let $X=U$. Their distributions coincide, yet $P(\lvert X_n-X\rvert>1/2)=1/2$.

## A small event that visits every point {#moving}

On $[0,1)$ with length measure, take all dyadic half-open intervals at level $k$, from left to right. List their indicators level by level. For $0\le j<2^k$, set

$$
X_{2^k+j}=\mathbf1_{[j2^{-k},(j+1)2^{-k})}.
$$

At level $k$, $E[\lvert X_n\rvert^p]=2^{-k}$ for every finite $p\ge1$. This **typewriter sequence** converges to zero in each such $L^p$ and in probability. Each point, however, is visited exactly once per level, and missed by the other indicators at that level. The sequence oscillates forever at every point.

::: compute Follow a fixed point through shrinking intervals
For a fixed rational point, compute the unique index at each level where the indicator equals one. Also compute the mean of the indicator and of a rescaled spike on that interval.
```python
from fractions import Fraction as F

u = F(3, 10)
for k in range(7):
    width = 2**k
    j = int(width*u)
    n = width + j
    assert F(j, width) <= u < F(j+1, width)
    mass = F(1, width)
    print(k, n, mass, width*mass)
```
```output
0 1 1 1
1 2 1/2 1
2 5 1/4 1
3 10 1/8 1
4 20 1/16 1
5 41 1/32 1
6 83 1/64 1
```
The first two columns identify the level and the index. The third is the probability that a uniformly selected point lands in this particular interval. A fixed point supplies a different failing index at each level. Those two ways of choosing an index explain why the average and pathwise conclusions differ.
:::

## Recover almost sure convergence along a subsequence {#subsequences}

::: theorem Subsequence criterion
A sequence converges in probability to $X$ exactly when every subsequence contains a further subsequence converging to $X$ almost surely.
:::

Suppose we have convergence in probability. In any given subsequence, choose increasing indices $n_k$ so that $P(\lvert X_{n_k}-X\rvert>2^{-k})\le2^{-k}$. This is possible by applying convergence for one fixed tolerance at a time. The sum of these probabilities is finite. By [Borel–Cantelli](module_02_EN.html#infinitely) only finitely many of these deviations occur almost surely, which proves the claimed convergence.

Conversely, failure of convergence in probability yields some $\varepsilon,\eta>0$ and a subsequence on which every probability of error above $\varepsilon$ is at least $\eta$. No further subsequence can converge almost surely, since that would imply convergence in probability there.

## When can we exchange the integral and limit? {#tails}

::: example A spike that grows taller as its support shrinks
On $(0,1)$ set $Y_n=n\mathbf1_{(0,1/n)}$. For every fixed point $u>0$, eventually $1/n\le u$ so $Y_n(u)=0$. Yet $E[Y_n]=1$ always. The expectations of the absolute values are bounded, but for any cutoff $K$ choose $n>K$. Then $E[Y_n\mathbf1\{Y_n>K\}]=1$. All the mass in the integral lies beyond the cutoff.
```check
d_=symbols('d_',positive=True)
same(integrate(d_,(x,0,1/d_)),1)
same(integrate(d_**2,(x,0,1/d_)),d_)
```
:::

A family of integrable random variables $\mathcal H$ is **uniformly integrable** if

$$
\lim_{K\to\infty}\sup_{Y\in\mathcal H}E[\lvert Y\rvert\mathbf1\{\lvert Y\rvert>K\}]=0.
$$

A single integrable envelope implies this condition by dominated convergence. A uniform bound $E[\lvert Y\rvert^{1+\delta}]\le C$ for some $\delta>0$ also works. On the tail $\lvert Y\rvert>K$ we can bound $\lvert Y\rvert$ by $\lvert Y\rvert^{1+\delta}/K^\delta$, giving a common bound $C/K^\delta$.

::: theorem Vitali convergence on a probability space
Suppose integrable $X_n$ converge in probability to a finite real random variable $X$. Then $X$ is integrable and $E[\lvert X_n-X\rvert]\to0$ if and only if the family $\{X_n:n\ge1\}$ is uniformly integrable.
:::

**Sufficiency.** Uniform integrability gives $\sup_n E[\lvert X_n\rvert]<\infty$ by splitting at one sufficiently large cutoff. Extract an almost surely convergent subsequence and use Fatou's lemma to get $E[\lvert X\rvert]<\infty$. For $K>0$ clip each variable by $C_K(x)=\max(-K,\min(x,K))$. Each clipping changes the original variable in mean absolute value by at most its tail integral. The tails of $X_n$ are uniformly small for large $K$, and the tail of $X$ is small by integrability.

For a fixed cutoff and any $\varepsilon>0$ the clipped variables differ by at most $\varepsilon$ on the event $\lvert X_n-X\rvert\le\varepsilon$, and by at most $2K$ elsewhere. Hence

$$
E[\lvert C_K(X_n)-C_K(X)\rvert]\le\varepsilon+2K P(\lvert X_n-X\rvert>\varepsilon).
$$

First choose $K$ to make both tail errors small. For this fixed $K$, the limit superior of the expectation on the left is at most $\varepsilon$. Letting $\varepsilon$ be arbitrarily small and using the triangle inequality proves convergence in mean.

**Necessity.** On $\{\lvert X_n\rvert>K\}$, either $\lvert X\rvert>K/2$ or $\lvert X_n-X\rvert\ge\lvert X_n\rvert/2$. In either case,

$$
\lvert X_n\rvert\mathbf1\{\lvert X_n\rvert>K\}\le2\lvert X_n-X\rvert+\lvert X\rvert\mathbf1\{\lvert X\rvert>K/2\}.
$$

The first term has small expectation for all sufficiently late indices by $L^1$ convergence. The second becomes small with $K$ by integrability. The finitely many early variables each have vanishing tail integrals, so increase $K$ once more to cover them all.

## Exercises {#exercises}

:::: exercise Convergence to a constant {#ex-3-1} ★
If $X_n\Rightarrow c$ for a constant $c$, prove $X_n\to c$ in probability.
::: solution nocheck
Both $c-\varepsilon$ and $c+\varepsilon$ are continuity points for $\varepsilon>0$. Bound the error probability by $F_n(c-\varepsilon)+1-F_n(c+\varepsilon)$. Its limit is $0+1-1=0$.
:::
::::

:::: exercise A spike with a smaller height {#ex-3-2} ★★
On $(0,1)$ let $Z_n=\sqrt n\,\mathbf1_{(0,1/n)}$. Decide convergence to zero almost surely, in $L^1$ and in $L^2$. Is the family uniformly integrable?
::: solution
Each point eventually leaves the support. Also $E[\lvert Z_n\rvert]=1/\sqrt n$ and $E[Z_n^2]=1$. Thus convergence holds almost surely and in $L^1$ but fails in $L^2$. The uniform second moment bound gives uniform integrability.
```check
same(integrate(sqrt(d_),(x,0,1/d_)),1/sqrt(d_))
same(integrate(sqrt(d_)**2,(x,0,1/d_)),1)
```
:::
::::

:::: exercise Uniform integrability of a transformed family {#ex-3-3} ★★★
Assume $X_n\to X$ in probability and $\sup_n E[\lvert X_n\rvert^3]<\infty$. Prove convergence in $L^2$.
::: solution nocheck
Use an almost surely convergent subsequence and Fatou to get $E[\lvert X\rvert^3]<\infty$. Put $Y_n=\lvert X_n-X\rvert^2$. Then $Y_n\to0$ in probability and $E[Y_n^{3/2}]\le4E[\lvert X_n\rvert^3+\lvert X\rvert^3]$ by convexity. The family is uniformly integrable. Vitali gives $E[Y_n]\to0$.
:::
::::

## Check yourself {#quiz}

```quiz
? Which mode depends only on the individual laws?
- [ ] Almost sure convergence
- [ ] Convergence in mean square
- [x] Convergence in distribution
> Only the distribution functions appear in its definition.

? What is true of the dyadic typewriter sequence?
- [x] It tends to zero in probability.
- [ ] It tends to one almost surely.
- [ ] It has no almost surely convergent subsequence.
> Every point is visited infinitely often, but each interval gets smaller.

? Which bound implies uniform integrability?
- [ ] A uniform bound on first absolute moments alone
- [x] A uniform second moment bound
- [ ] Almost sure convergence alone
> The second moment bound gives a common tail estimate of order $1/K$.
```
