---
title: Independent sums and strong laws
part: 3
minutes: 110
needs: Modules 2 and 5, monotone convergence, series and integral comparisons
lead: When does one sequence of averages settle down? Prove the strong law for independent identically distributed data using only a finite first absolute moment.
goals:
  - Derive convergence of an independent series with summable variances
  - Turn weighted series convergence into a strong law using summation by parts
  - Remove the second moment hypothesis by truncation and prove a converse
---

## A bound at one time or a statement about a path? {#target}

For independent identically distributed observations $X_i$ with mean $\mu$ and finite variance $\sigma^2$, Chebyshev's inequality gives

$$
P\!\left(\left\lvert\frac1n\sum_{i=1}^n X_i-\mu\right\rvert>\varepsilon\right)\le\frac{\sigma^2}{n\varepsilon^2}.
$$

This proves convergence in probability. Summing the displayed bounds over $n$ produces a divergent harmonic series if the variance is positive. The first Borel–Cantelli lemma cannot be applied directly to these bounds. Furthermore, successive averages share observations, so independence of the original observations cannot be used as independence of the deviation events.

We want a stronger conclusion for a wider class of distributions. The proof has two moves. First divide each centred observation by its own index to make a series with small increments. Then recover the average by summation by parts. For infinite-variance observations we will first have to decide which rare values to set aside.

## Build a convergent series {#series}

::: theorem Independent centred series
Let $Y_1,Y_2,\ldots$ be independent, centred and square-integrable. If $\sum_i E[Y_i^2]<\infty$, then $\sum_iY_i$ converges almost surely and in $L^2$.
:::

**Proof.** Let $\mathcal F_n=\sigma(Y_1,\ldots,Y_n)$ and $M_n=\sum_{i=1}^n Y_i$. Independence gives $E[Y_{n+1}\mid\mathcal F_n]=0$, so the partial sums form a martingale. Independence and centring give $E[M_n^2]=\sum_{i=1}^n E[Y_i^2]$, bounded uniformly by hypothesis. Apply the [mean-square martingale theorem](module_05_EN.html#maximal).

::: example The signed harmonic series
Let $\xi_i$ be independent fair signs. The random series $\sum_{i\ge1}\xi_i/i$ converges almost surely because $\sum_i1/i^2<\infty$. Every path has divergent sum of absolute values. For a truncation after $n$ terms, the remaining mean squared error is $\sum_{i>n}1/i^2\le\int_n^\infty x^{-2}\,dx=1/n$. This equality of the mean squared error with the tail variance uses convergence in $L^2$.
```check
n_=symbols('n_',positive=True)
same(integrate(x**-2,(x,n_,oo)),1/n_)
holds(sum(Rational(1,k_**2) for k_ in range(21,201))<Rational(1,20))
```
:::

## Recover the ordinary average {#kronecker}

The next step is purely deterministic. Given real numbers $z_i$, suppose $s_n=\sum_{i=1}^n z_i/i$ converges to a finite value $s$, and set $s_0=0$. Then $z_i=i(s_i-s_{i-1})$. Rearrange the finite sum.

$$
\frac1n\sum_{i=1}^n z_i=s_n-\frac1n\sum_{i=1}^{n-1}s_i.
$$

The second term tends to $s$ by the Cesàro argument. Split off a fixed initial portion whose contribution tends to zero and make every remaining $s_i$ as close to $s$ as desired. The difference tends to zero. This is **Kronecker's lemma** for weights $i$. Apply it separately to every path on which the weighted series converges.

For independent square-integrable $X_i$, with no common law required, take $Y_i=(X_i-E[X_i])/i$. We have proved

$$
\sum_{i=1}^\infty\frac{\operatorname{Var}(X_i)}{i^2}<\infty\quad\Longrightarrow\quad\frac1n\sum_{i=1}^n(X_i-E[X_i])\xrightarrow{\mathrm{a.s.}}0.
$$

In particular the hypothesis holds when the variances are uniformly bounded. To obtain a limit for the raw averages, also check the deterministic averages of the expectations. Independence cannot prevent a deliberately drifting sequence of means.

## Large observations that occur only finitely often {#truncate}

::: theorem Strong law for identically distributed independent variables
If $X_1,X_2,\ldots$ are independent and have the same law as $X$ with $E[\lvert X\rvert]<\infty$, then $n^{-1}\sum_{i=1}^n X_i\to E[X]$ almost surely. Conversely, if these averages converge almost surely to any finite limit, then the first absolute moment must be finite.
:::

**Step 1. Truncate at a growing threshold.** Set $Z_i=X_i\mathbf1\{\lvert X_i\rvert\le i\}$. These variables remain independent, though their laws now vary with the index. Using identical distributions before truncation and interchanging a nonnegative sum with expectation gives

$$
\sum_{i=1}^\infty P(X_i\ne Z_i)=E\!\left[\sum_{i=1}^\infty\mathbf1\{\lvert X\rvert>i\}\right]\le E[\lvert X\rvert].
$$

The first [Borel–Cantelli lemma](module_02_EN.html#infinitely) says that almost surely only finitely many terms were changed. On such a path the difference between the two partial sums eventually becomes a finite constant, so their averages have the same limiting behaviour.

**Step 2. Prove summability of the truncated variances.** Bounding $Z_i^2$ merely by $i^2$ would be too crude. Instead put $V=\lvert X\rvert$ and gather the contributions from a given size $V$ across all indices. Tonelli gives

$$
\sum_{i\ge1}\frac{\operatorname{Var}(Z_i)}{i^2}\le E\!\left[V^2\sum_{i\ge1,\ i\ge V} i^{-2}\right].
$$

For $0\le V\le1$, the sum is bounded by $1+\int_1^\infty x^{-2}\,dx=2$, and $2V^2\le2V$. For $V>1$, put $m=\lceil V\rceil$. Then $\sum_{i=m}^\infty i^{-2}\le m^{-2}+1/m\le2/V$. Thus the entire expression is at most $2E[V]<\infty$. The preceding independent-series argument applies to the centred truncated variables.

**Step 3. Restore the mean.** The number $E[Z_i]$ equals $E[X\mathbf1\{\lvert X\rvert\le i\}]$ by equality of laws. Dominated convergence gives $E[Z_i]\to E[X]$. The averages of these numbers have the same limit. Restore them to the centred average, then use Step 1 to restore the original observations. This proves the strong law.

## Why the moment condition is exact {#converse}

If $A_n=n^{-1}\sum_{i=1}^n X_i$ converges almost surely to a finite value, then $X_n/n=A_n-(1-1/n)A_{n-1}\to0$ almost surely. Thus $\{\lvert X_n\rvert>n\}$ occurs only finitely often almost surely. The events are independent. By the contrapositive of the second Borel–Cantelli lemma, $\sum_n P(\lvert X\rvert>n)<\infty$. Since $v\le1+\sum_{n\ge1}\mathbf1\{v>n\}$ for every $v\ge0$, integration gives $E[\lvert X\rvert]<\infty$. The forward theorem now identifies the limit.

## The cost of a rare large value {#pareto}

Consider independent draws with density $(3/2)x^{-5/2}$ for $x\ge1$, zero elsewhere. The mean is three and the second moment is infinite. The strong law applies. A standard error based on finite population variance is unavailable. For a cutoff $b\ge1$, the exact omitted expectation is

$$
E[X\mathbf1\{X>b\}]=\int_b^\infty\tfrac32 x^{-3/2}\,dx=3/\sqrt b.
$$

At a cutoff of 100, the omitted probability is only $0.001$, yet the omitted mean is $0.3$, a tenth of the entire mean. Looking at a short run with no large observations can be misleading.

::: compute Compare a proof device with a fixed data filter
A uniform $U$ on $(0,1)$ gives $X=U^{-2/3}$ with the required tail. Track the original mean, the mean after discarding contributions above their index, and the mean after always discarding contributions above 100. Every discarded contribution is replaced by zero. All averages divide by the original sample count.
```python
from random import Random

rng = Random(218)
raw = increasing = fixed = 0.0
changes = 0
for n in range(1, 100001):
    x = (1-rng.random())**(-2/3)
    raw += x
    if x <= n:
        increasing += x
    else:
        changes += 1
    if x <= 100:
        fixed += x
    if n in (100, 1000, 10000, 100000):
        print(n, *(round(s/n, 4) for s in (raw, increasing, fixed)), changes)
```
```output
100 2.175 2.0905 2.175 2
1000 2.7185 2.7101 2.7185 2
10000 2.8234 2.8226 2.6612 2
100000 2.9466 2.9465 2.6973 2
```
The final column counts replacements under the growing threshold. The strong law predicts limiting means of $3,3,2.7$ in that order. The finite trace cannot certify the theorem or rule out another replacement much later. A fixed filter changes the target.
:::

## Exercises {#exercises}

:::: exercise A changing variance {#ex-6-1} ★
Suppose independent centred variables satisfy $\operatorname{Var}(X_i)=\sqrt i$. Show their average tends to zero almost surely. Does the same argument work for variance $i$?
::: solution nocheck
The weighted variance sum becomes $\sum_i i^{-3/2}$, which converges by integral comparison. With variance $i$ it becomes $\sum_i 1/i$, which diverges. Our sufficient condition is then inconclusive.
:::
::::

:::: exercise A tail that defeats ordinary averaging {#ex-6-2} ★★
For independent observations with common tail $P(X>x)=1/x$ for $x\ge1$, find the first moment and show directly why the averages cannot converge almost surely to a finite limit.
::: solution nocheck
We have $P(X>1)=1$ and the tail integral $\int_1^\infty dx/x$ diverges. The events $X_n>n$ occur infinitely often almost surely by independence and the divergent harmonic series. Thus $X_n/n$ cannot tend to zero, contradicting a necessary condition for a finite average limit.
:::
::::

:::: exercise Cap instead of discarding {#ex-6-3} ★★★
In the density example, replace each value by $\min(X,100)$. What is the new limiting mean? Compare with replacing large contributions by zero.
::: solution
The retained contribution below the cutoff has mean $3-0.3=2.7$. At and above the cap the additional contribution has mean $100P(X>100)=0.1$ because there is no atom at 100. The new limit is $2.8$ by the strong law.
```check
density_=Rational(3,2)*x**Rational(-5,2)
same(integrate(density_,(x,1,oo)),1)
same(integrate(x*density_,(x,1,oo)),3)
same(integrate(x*density_,(x,100,oo)),Rational(3,10))
tail_=integrate(density_,(x,100,oo))
same(tail_,Rational(1,1000))
same(integrate(x*density_,(x,1,100))+100*tail_,Rational(14,5))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why divide centred observations by their index?
- [ ] To make the observations identically distributed
- [ ] To remove the need for any moment bound
- [x] To seek a series whose variances sum to a finite value
> Summation by parts later recovers the average.

? What does the first truncation step establish?
- [x] Only finitely many observations change almost surely.
- [ ] No observation ever changes.
- [ ] The truncated observations remain identically distributed.
> The tail sum of change probabilities is finite.

? For independent and identically distributed observations, which moment condition suffices for almost sure convergence of averages to a finite mean?
- [ ] A finite second moment is necessary.
- [x] A finite first absolute moment.
- [ ] No moment condition is needed.
> The converse shows that the first absolute moment is also necessary.
```
