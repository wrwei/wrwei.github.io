---
title: Compactness and extrema
part: 3
minutes: 75
needs: Suprema, real completeness and Modules 4–5
lead: Each point of a hiking trail has a neighbourhood covered by some station. Can a finite number of stations cover the entire trail? The same question explains why a continuous function on a closed bounded interval attains its maximum.
goals:
  - Construct a cover with no finite subcover
  - Prove compactness of a closed interval and of a continuous image
  - Use compactness to prove attainment of extrema and uniform continuity
---

## From many sets to finitely many {#covers}

::: definition Compact space
An open cover of $X$ is a family of open sets whose union contains all of $X$. A **finite subcover** is a selection of finitely many members of that same family still covering $X$. A space is **compact** if every open cover has such a selection. A subset is compact when it is compact as a subspace.
:::

A single cover without a finite subcover disproves compactness. On $(0,1)$ use $U_n=(1/n,1)$ for integers $n\ge2$. Given $x>0$ in the interval, take $n>1/x$. Then $x\in U_n$. A nonempty finite selection has a largest index $N$ and its union is $U_N$, missing $1/(2N)$.

::: theorem The closed interval is compact
For finite real $a\le b$, the interval $[a,b]$ in its usual metric is compact.
:::

::: proof
Suppose a given open cover has no finite subcover. Bisect the interval into two closed halves. At least one half cannot be covered by finitely many original sets, since otherwise combining the selections would cover both halves. Keep one such half and repeat. Completeness of $\R$ gives a point $p$ common to the nested closed intervals, for example the supremum of their left endpoints.

Some cover member contains $p$, hence contains the relative ball of some radius $r>0$ about it. Eventually the retained interval has length $(b-a)/2^n<r$. Since it contains $p$, the entire interval is in this one member, a contradiction.
:::

## Why a maximum exists {#extrema}

When a subset is covered by open sets of its ambient space, we can intersect them with the subset to get an equivalent relative cover. Conversely each relative open set comes from an ambient one. We may use either kind when testing compactness.

A continuous image of a compact space is compact. Given an open cover of $f(X)$, take the preimages under $f:X\to f(X)$ to obtain an open cover of $X$. Finitely many preimages suffice. Their corresponding original sets then cover every value.

Let $f:X\to\R$ be continuous on nonempty compact $X$. The cover $(-n,n)$ for $n=1,2,\ldots$ of the image has a finite subcover, so the image is bounded. Write $M=\sup f(X)$. If $M$ were missing, the sets $(-\infty,M-1/n)$ would cover the image. A finite selection with largest index $N$ would make $M-1/N$ an upper bound smaller than the least upper bound. Thus the maximum is attained. Apply this argument to $-f$ for the minimum.

::: example Failing to attain an endpoint
On $[0,1]$, $f(x)=x(2-x)=1-(1-x)^2$ reaches its maximum $1$ at $x=1$. Restrict to $[0,1)$. Every value is strictly below $1$, but $f(1-1/n)=1-1/n^2$ approaches it. The supremum survives the restriction and the maximum disappears.
```check
f0=x*(2-x)
same(f0,1-(1-x)**2)
same(f0.subs(x,1-1/n),1-1/n**2)
same(limit(f0,x,1,dir='-'),1)
```
:::

In Euclidean $\R^m$ the **Heine–Borel theorem** says that a subset is compact exactly when closed and bounded. We use the higher-dimensional statement without proof. The ambient space matters. An infinite set with the discrete metric (distance one between distinct points) is closed in itself and bounded by one, but the open cover by singletons has no finite subcover.

## One tolerance everywhere {#uniform}

For continuous $f$ from a compact metric space to any metric space, a single $\delta>0$ works at every input for each fixed $\varepsilon>0$. This is **uniform continuity**. At each $p$ choose $r_p>0$ so the ball of radius $2r_p$ maps into the $\varepsilon/2$-ball about $f(p)$. The smaller balls of radius $r_p$ cover the domain. For a nonempty domain take a finite subcover and let $\delta$ be its smallest radius.

If $d(x,y)<\delta$, choose a selected small ball containing $x$. Then $d(p,y)<r_p+\delta\le2r_p$, so both outputs lie within $\varepsilon/2$ of $f(p)$ and are within $\varepsilon$ of each other. This justifies the uniform step used for velocity in [Module 2](module_02_EN.html#length).

::: compute A finite grid can hide the missing endpoint
Sample $[0,1)$ at multiples of $1/n$. The largest sampled value exists on every grid.
```python
from fractions import Fraction

for n in [4, 10, 100]:
    grid = [Fraction(k, n) for k in range(n)]
    best = max(x*(2-x) for x in grid)
    print(n, best, 1-best)
```
```output
4 15/16 1/16
10 99/100 1/100
100 9999/10000 1/10000
```
The gap shrinks but stays positive. No finite sample shows attainment on the full interval.
:::

## Exercises {#exercises}

:::: exercise A finite cover by hand {#ex-6-1} ★
Cover $[0,3]$ using the family $(t-1,t+1)$ for $t\in[0,3]$. Find the minimum number needed.
::: solution
One interval of length two cannot contain points three units apart. Centres $3/4$ and $9/4$ give overlapping intervals $(-1/4,7/4)$ and $(5/4,13/4)$ covering both endpoints and everything between. Thus two suffice.
```check
u0,v0=Rational(3,4),Rational(9,4)
holds(Interval(0,3).is_subset(Interval.open(u0-1,u0+1).union(Interval.open(v0-1,v0+1))))
```
:::
::::

:::: exercise Compactness survives a closed restriction {#ex-6-2} ★★
Prove a closed subset $F$ of a compact space $X$ is compact.
::: solution nocheck
Write each relatively open set in a cover of $F$ as $F\cap U_i$ with $U_i$ open in $X$. Add the open complement $X\setminus F$ to the $U_i$ to cover $X$. A finite subcover exists. The complement covers no point of $F$, so the finitely many selected $F\cap U_i$ cover $F$.
:::
::::

:::: exercise The inverse of a continuous bijection {#ex-6-3} ★★★
Prove a continuous bijection $f:X\to Y$ from a compact space to a metric space is a homeomorphism. First show a compact subset $K$ of $Y$ is closed by considering distances to an outside point.
::: solution nocheck
An empty $K$ is closed. Otherwise for $y\notin K$, the continuous function $k\mapsto d(y,k)$ attains a positive minimum on $K$. A ball about $y$ with that radius misses $K$, proving closedness. For closed $F\subseteq X$, the previous exercise makes $F$ compact. Its image $f(F)$ is compact and hence closed in $Y$. These images are preimages under the inverse function. Passing to complements proves the inverse is continuous.
:::
::::

## Check yourself {#quiz}

```quiz

? How many counterexample covers are needed to disprove compactness?
- [x] One with no finite subcover
- [ ] Infinitely many
- [ ] One arbitrary infinite cover
> An infinite cover may have a finite subcover. Failure for one cover suffices.

? Which assumption ensures a continuous real-valued function attains a maximum?
- [ ] A bounded domain
- [x] A nonempty compact domain
- [ ] A nonempty open domain
> A nonempty compact real image contains its supremum.

? For uniform continuity, which quantity may depend on $\varepsilon$ but must work for every input?
- [ ] A maximum
- [ ] A derivative
- [x] The positive input tolerance $\delta$
> A single tolerance bounds output changes for all sufficiently close pairs.
```
