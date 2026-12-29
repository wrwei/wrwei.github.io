---
title: Densities and changes of measure
part: 3
minutes: 105
needs: Modules 2, 5 and 6
lead: When can one probability law be reproduced by changing the weights assigned by another?
goals:
  - Construct a measure from a nonnegative density
  - Prove the Radon–Nikodym theorem for finite positive measures
  - Change the reference measure in an integral and identify impossible reweightings
---

## Can weights create a missing outcome? {#density}

An instrument produces outcomes $a,b,c$ with probabilities $1/2,1/3,1/6$. Suppose we want to compute averages for a target law assigning probabilities $1/4,1/4,1/2$. Multiply each recorded value by the target probability divided by its original probability. The three factors are $1/2,3/4,3$. The outcome $c$ needs triple weight because it occurs three times as often under the target law.

If an outcome has original probability zero, multiplying its weight cannot give it positive probability. On a continuous space each individual point may have probability zero, so we need a condition about all measurable sets.

::: definition Absolute continuity and density
For positive measures $\mu,\nu$ on the same measurable space, write $\nu\ll\mu$ if $\mu(A)=0$ implies $\nu(A)=0$ for every measurable $A$. We say $\nu$ is **absolutely continuous with respect to** $\mu$. A **density** of $\nu$ with respect to $\mu$ is a nonnegative measurable $h$ satisfying
$$
\nu(A)=\int_A h\,\dd\mu
$$
for every measurable $A$. We then write $h=\dd\nu/\dd\mu$.
:::

Starting from any nonnegative measurable $h$, this formula defines a measure. For disjoint sets the indicator of the union is the sum of the indicators, so the series rule in Module 5 gives countable additivity. A $\mu$-null set has integral zero, proving $\nu\ll\mu$. If $\int h\,\dd\mu=1$ then $\nu$ is a probability law.

## A new integral from an old one {#change}

::: theorem Change of measure
If $h$ is a density as above, then for any nonnegative measurable $f$,
$$
\int f\,\dd\nu=\int fh\,\dd\mu.
$$
For real measurable $f$, absolute integrability on the left is equivalent to $\int\abs f h\,\dd\mu<\infty$. In that case the equality also holds.
:::

::: proof
For $f=\mathbf1_A$ the identity is the definition of density. Add finite nonnegative multiples for simple functions, then increase to any nonnegative measurable $f$ using monotone convergence on both sides. Apply this result first to $\abs f$ and then to $f^+,f^-$ in the signed case.
:::

::: compute Reweight an expectation
Attach the values $2,5,11$ to outcomes $a,b,c$. Compare the average under the original law with the target average calculated in two ways.
```python
from fractions import Fraction as F

mu = [F(1, 2), F(1, 3), F(1, 6)]
nu = [F(1, 4), F(1, 4), F(1, 2)]
f = [2, 5, 11]
h = [q/p for p, q in zip(mu, nu)]
original = sum(p*y for p, y in zip(mu, f))
target = sum(q*y for q, y in zip(nu, f))
weighted = sum(p*w*y for p, w, y in zip(mu, h, f))
assert weighted == target
print(*(str(w) for w in h))
print(original, target, weighted)
```
```output
1/2 3/4 3
9/2 29/4 29/4
```
:::

## Is the null-set condition sufficient? {#rn}

::: theorem Radon–Nikodym theorem for finite measures
If $\mu,\nu$ are finite positive measures on $(X,\mathcal F)$ and $\nu\ll\mu$, then a density $h\ge0$ exists. Any two such densities agree $\mu$-almost everywhere.
:::

We will build the largest possible total contribution from densities that never overcharge a set. The key difficulty is showing that any leftover mass would let us raise a candidate somewhere.

### Find a place to increase a density {#lemma}

Let $\rho$ be a finite positive measure with $\rho\ll\mu$ and $\rho(X)>0$. Since $\mu$ is finite and $\mu(X)>0$, choose $c>0$ small enough that $d(X)>0$, where $d(A)=\rho(A)-c\mu(A)$. We claim there is a measurable $P$ with $\mu(P)>0$ such that $d(B)\ge0$ for **every measurable** $B\subseteq P$.

Start with $E_0=X$. At step $n$, let $\alpha_n=\inf\{d(B):B\in\mathcal F,\ B\subseteq E_{n-1}\}$. This lies between $-c\mu(X)$ and zero. When $\alpha_n<0$ choose $B_n\subseteq E_{n-1}$ measurable with $d(B_n)<\alpha_n/2$. Otherwise choose $B_n=\varnothing$. Remove it by setting $E_n=E_{n-1}\setminus B_n$.

The removed sets are disjoint and $\sum_n\abs{d(B_n)}\le c\mu(X)$ because each $d(B_n)\le0$. Hence $\abs{\alpha_n}\le2\abs{d(B_n)}\to0$. For $P=\bigcap_n E_n$ every measurable $B\subseteq P$ has $d(B)\ge\alpha_n$ for every $n$, so $d(B)\ge0$. Also $d(P)=d(X)-\sum_n d(B_n)>0$. Therefore $\rho(P)>0$ and $\mu(P)>0$ by absolute continuity.

### Maximise the mass already accounted for {#construction}

::: proof
Consider all nonnegative measurable $g$ satisfying $\int_A g\,\dd\mu\le\nu(A)$ for every measurable $A$. Zero qualifies. If $g_1,g_2$ qualify, so does their maximum. Split each $A$ according to which function is larger and apply the two bounds on the separate pieces.

Let $S$ be the supremum of $\int_X g\,\dd\mu$ over candidates, finite since $S\le\nu(X)$. Choose candidates $g_n$ with total integral above $S-1/n$ and set $h_n=\max(g_1,\ldots,g_n)$. The increasing limit $h$ qualifies by monotone convergence on each $A$, and its total integral is $S$. It is finite almost everywhere and may be set to zero on the null set where infinite.

The remainder $\rho(A)=\nu(A)-\int_A h\,\dd\mu$ is a positive measure by the candidate bounds and countable additivity of the two finite measures. It satisfies $\rho\ll\mu$. If $\rho(X)>0$, the preceding argument gives $P,c$ with $\rho(A)\ge\rho(A\cap P)\ge c\mu(A\cap P)$. Hence $h+c\mathbf1_P$ still qualifies and has integral $S+c\mu(P)>S$. This contradiction forces $\rho=0$, proving existence.

If $h,k$ both represent $\nu$, their integrals agree on $A=\{h>k\}$. The nonnegative difference on $A$ has integral zero, so $\mu(A)=0$ by Module 5. Reverse the roles for $\{k>h\}$ to prove uniqueness almost everywhere.
:::

The finiteness assumptions matter for this proof. Without any restriction on the measures, uniqueness can fail. On a one-point space with $\mu(X)=\nu(X)=\infty$, both $h=1$ and $h=2$ represent $\nu$ and they disagree on the whole space.

The ratio of point masses from the start of the lesson has become a function determined by its integrals over sets. This remains meaningful when all the individual point masses vanish.

## Exercises {#exercises}

:::: exercise A continuous density {#ex-8-1} ★
For Lebesgue measure on $[0,1]$ and $h(x)=2x$, verify that $\nu=h\,m$ is a probability law and calculate $\nu([1/2,1])$.
::: solution
The density is nonnegative and $\int_0^1 2x\,\dd x=1$. The mass above $1/2$ is $1-(1/2)^2=3/4$.
```check
same(integrate(2*x,(x,0,1)),1)
same(integrate(2*x,(x,S.Half,1)),Rational(3,4))
```
:::
::::

:::: exercise A point mass refuses the change {#ex-8-2} ★★
Can the measure assigning mass one to $0$ and zero elsewhere on $[0,1]$ have a density with respect to Lebesgue measure?
::: solution nocheck
No. The singleton $\{0\}$ has Lebesgue measure zero and mass one for the proposed law. Any density integrates to zero on that singleton, even if its value there is infinite.
:::
::::

:::: exercise Chain two changes of measure {#ex-8-3} ★★★
For finite measures with $\eta\ll\nu\ll\mu$, let $k=\dd\eta/\dd\nu$ and $h=\dd\nu/\dd\mu$. Prove $\dd\eta/\dd\mu=kh$ almost everywhere for $\mu$.
::: solution nocheck
For every measurable $A$, $\eta(A)=\int\mathbf1_A k\,\dd\nu=\int\mathbf1_A kh\,\dd\mu$ by the change of measure formula. This makes $kh$ a density. Uniqueness gives the equality almost everywhere, using the zero-product convention where $h=0$.
:::
::::

## Check yourself {#quiz}

```quiz
? What does $\nu\ll\mu$ require?
- [ ] Every $\nu$-null set is $\mu$-null.
- [x] Every $\mu$-null set is $\nu$-null.
- [ ] The measures have equal total mass.
> A density with respect to $\mu$ cannot add mass on a $\mu$-null set.

? Why take the running maximum of the candidate functions?
- [x] It preserves all set bounds and gives an increasing sequence.
- [ ] It makes the integral zero.
- [ ] It makes all candidates constant.
> The maximum qualifies after splitting a test set according to the larger function.

? In the Radon–Nikodym theorem for finite measures, in what sense is the density unique?
- [ ] At every point in the space
- [ ] Only at atoms
- [x] Up to equality almost everywhere for the reference measure
> Changing a measurable density on a reference-null set without losing measurability changes no integral.
```
