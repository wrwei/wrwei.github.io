---
title: The nonnegative integral and monotone convergence
part: 2
minutes: 90
needs: Modules 2–4
lead: Multiply each height by the size of its level set, then pass from finitely many heights to a general nonnegative measurable function.
goals:
  - Define the Lebesgue integral of a nonnegative measurable function
  - Prove monotone convergence and Fatou’s lemma
  - Exchange sums and integrals for nonnegative functions
---

## Group by height {#integral}

For a die paying $5$ on even outcomes and zero otherwise, the expected payment under the fair law is $5\cdot(1/2)=5/2$. The same finite sum works for any finite list of nonnegative payments with measurable level sets. The restriction to finitely many heights matters here. For $f(x)=x$ on $[0,1]$ with Lebesgue measure, every single level has measure zero, yet the integral will be $1/2$. We will group ranges of heights to handle such functions.

For a nonnegative simple function $s=\sum_{i=1}^k a_i\mathbf1_{A_i}$ on disjoint measurable pieces covering $X$, set

$$
\int_X s\,\dd\mu=\sum_{i=1}^k a_i\mu(A_i),\qquad 0\cdot\infty=0.
$$

This value is independent of the decomposition. Splitting a piece into finitely many parts preserves its contribution by additivity of measure. Two decompositions have a common refinement formed from all pairwise intersections. On each resulting piece, the heights agree. The same refinement shows that the integral of simple functions preserves order, sums and multiplication by nonnegative finite constants.

::: definition Nonnegative Lebesgue integral
Let $\mathcal S_+$ denote the nonnegative simple functions. For measurable $f:X\to[0,\infty]$, define
$$
\int_X f\,\dd\mu=\sup_{s\in\mathcal S_+,\ s\le f}\int_X s\,\dd\mu.
$$
For measurable $E$, write $\int_E f\,\dd\mu=\int_X f\mathbf1_E\,\dd\mu$. We set the product to zero outside $E$, even if $f$ is infinite there.
:::

For simple $f$ the supremum equals its original integral by taking $s=f$. If $0\le f\le g$, all candidates for $f$ also qualify for $g$, so $\int f\le\int g$. For a measurable null set $N$, every simple function supported on $N$ contributes zero and $\int_N f=0$.

## Why one increasing sequence is enough {#mct}

The supremum ranges over many functions. Can we compute it by using just the staircase approximations in Module 4? The potential difficulty is that no fixed step of the approximation has to dominate every smaller simple function.

::: theorem Monotone convergence theorem
If $0\le f_n\uparrow f$ pointwise and the $f_n$ are measurable, then $\int f_n\,\dd\mu\uparrow\int f\,\dd\mu$, allowing infinity.
:::

::: proof
Monotonicity gives $L=\lim_n\int f_n\le\int f$. Fix a nonnegative simple $s\le f$ and a factor $0<c<1$. Put $E_n=\{f_n\ge cs\}$. These sets increase to $X$. Where $s=0$ the test already holds, and where $s>0$ we have $cs<s\le f$, so the sequence eventually passes it.

Write $s=\sum_i a_i\mathbf1_{A_i}$ on disjoint pieces. Continuity of measure from below gives
$$
\int f_n\ge\int cs\mathbf1_{E_n}
=c\sum_i a_i\mu(A_i\cap E_n)\ \longrightarrow\ c\int s.
$$
Hence $L\ge c\int s$. Let $c\uparrow1$, then take the supremum over all such $s$. This gives $L\ge\int f$. The factor $c$ leaves room for a sequence approaching a height without ever reaching it.
:::

::: compute Integrate the staircase for the identity
On $[0,1)$ divide the range of $f(x)=x$ into $2^n$ levels. Each piece has mass $2^{-n}$. Compare the integral of the lower step function with the corresponding upper estimate.
```python
from fractions import Fraction

for n in (1, 2, 4, 8):
    k = 2**n
    lower = sum(Fraction(j, k*k) for j in range(k))
    upper = lower + Fraction(1, k)
    print(n, lower, upper, upper - lower)
```
```output
1 1/4 3/4 1/2
2 3/8 5/8 1/4
4 15/32 17/32 1/16
8 255/512 257/512 1/256
```
Algebra gives the integral of the lower step function as $(2^n-1)/2^{n+1}$. Its limit is $1/2$, the Lebesgue integral of $x$ on this interval.
:::

## Add a series under the integral {#sums}

For nonnegative measurable $f,g$, take simple approximations $s_n\uparrow f$ and $t_n\uparrow g$. Then $s_n+t_n\uparrow f+g$. Applying monotone convergence to these three sequences transfers additivity from simple functions to all nonnegative measurable functions. The same method proves multiplication by nonnegative finite constants. In particular, two nonnegative measurable functions equal almost everywhere have equal integrals, since we may split off their common exceptional null set.

Finite partial sums of nonnegative measurable functions $u_k$ increase. Applying the theorem once more yields

$$
\int\sum_{k=1}^\infty u_k\,\dd\mu=\sum_{k=1}^\infty\int u_k\,\dd\mu.
$$

For instance $\sum_{k\ge1}\mathbf1_{(0,2^{-k}]}$ on $[0,1]$ counts how many intervals cover a point. Its integral is $\sum_{k\ge1}2^{-k}=1$, even though counts become arbitrarily large near zero.

## When monotonicity is absent {#fatou}

::: theorem Fatou’s lemma
For nonnegative measurable $f_n$,
$$
\int\liminf_n f_n\,\dd\mu\le\liminf_n\int f_n\,\dd\mu.
$$
:::

::: proof
Set $g_N=\inf_{n\ge N}f_n$. As the tail shrinks its infimum increases to $\liminf_n f_n$. Since $g_N\le f_n$ for every $n\ge N$, we have $\int g_N\le\inf_{n\ge N}\int f_n$. Pass to the limit using monotone convergence on the left.
:::

The inequality can be strict. For $f_n=n\mathbf1_{(0,1/n)}$ on $[0,1]$, every point eventually sees zero, while every integral is $1$. The next lesson gives a condition that prevents this loss of mass.

## Exercises {#exercises}

:::: exercise Overlapping payments {#ex-5-1} ★
On $[0,1]$ with Lebesgue measure integrate $2\mathbf1_{[0,3/4]}+3\mathbf1_{[1/2,1]}$.
::: solution
The overlap receives both payments. Additivity gives $2(3/4)+3(1/2)=3$. Splitting into levels gives $2(1/2)+5(1/4)+3(1/4)=3$ as well.
```check
same(2*Rational(3,4)+3*S.Half,3)
same(2*S.Half+5*Rational(1,4)+3*Rational(1,4),3)
```
:::
::::

:::: exercise Zero integral {#ex-5-2} ★★
Show that measurable $f\ge0$ has integral zero exactly when $f=0$ almost everywhere.
::: solution nocheck
If the integral is zero, $\int f\ge(1/k)\mu\{f\ge1/k\}$ forces each displayed set to be null. Their countable union is $\{f>0\}$. Conversely a function zero off a measurable null set contributes nothing to its integral.
:::
::::

:::: exercise Why leave some room? {#ex-5-3} ★★★
In the proof of monotone convergence, what fails if we set $c=1$ from the start? Give an explicit sequence and simple function.
::: solution nocheck
On $[0,1]$, take $f_n=1-1/n$ and $s=f=1$. Then $\{f_n\ge s\}$ is empty at every step. With any fixed $c<1$ the sets $\{f_n\ge cs\}$ eventually fill the interval.
:::
::::

## Check yourself {#quiz}

```quiz
? What is $\int \mathbf1_A\,\dd\mu$ for a measurable set $A$?
- [x] $\mu(A)$
- [ ] $1$ for every $A$
- [ ] $\mu(X)$ for every $A$
> Only the level of height one contributes.

? Which condition suffices to exchange a series with an integral on any measure space?
- [ ] Every term has finite integral.
- [x] Every term is nonnegative and measurable.
- [ ] Every term is bounded.
> Adding nonnegative terms makes the partial sums nondecreasing, so monotone convergence applies.

? How does Fatou’s lemma apply to the shrinking rectangles of area one?
- [ ] $1\le0$
- [ ] $1=0$
- [x] $0\le1$
> The pointwise limit has integral zero and the integrals stay at one.
```
