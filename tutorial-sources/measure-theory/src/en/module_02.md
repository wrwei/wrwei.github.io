---
title: Measures and countable additivity
part: 1
minutes: 70
needs: Module 1 and limits of real sequences
lead: Assign sizes to events, then see when taking a limit of sets preserves their sizes.
goals:
  - Construct measures from nonnegative point masses
  - Prove continuity of measure from below and from above
  - Control infinitely many occurrences by a sum of measures
---

## One set, several sizes {#measure}

The event $\{2,4,6\}$ contains three outcomes. A fair die gives it probability $1/2$, while a weighted die might give it $3/4$. The set alone does not determine its probability. A measure specifies how we count and combine sizes.

::: definition Measure
On a measurable space $(X,\mathcal F)$, a **measure** $\mu:\mathcal F\to[0,\infty]$ satisfies $\mu(\varnothing)=0$ and is countably additive. For pairwise disjoint measurable $A_n$,
$$
\mu\left(\bigcup_{n=1}^\infty A_n\right)=\sum_{n=1}^\infty\mu(A_n).
$$
The triple $(X,\mathcal F,\mu)$ is a measure space. A finite measure has $\mu(X)<\infty$. A probability measure has $\mu(X)=1$.
:::

Nonnegative infinite sums are suprema of finite partial sums, with $+\infty$ allowed. Hence we may regroup nonnegative terms freely. Each finite selection is contained in a sufficiently long partial sum, so taking the supremum over finite selections gives the same result in every ordering. This argument also works for a countable array by taking the supremum over finite rectangles.

On a countable set assign weights $w_x\ge0$ and put $\mu(A)=\sum_{x\in A}w_x$. Disjoint unions count each weight exactly once, as the regrouping argument permits. Weights $1$ give **counting measure**. Weights $w_n=2^{-n}$ on the positive integers give a probability measure by the geometric series.

## What changes when sets overlap? {#subadditivity}

For $A\subseteq B$ measurable, the disjoint decomposition $B=A\cup(B\setminus A)$ gives $\mu(B)=\mu(A)+\mu(B\setminus A)$. Consequently $\mu(A)\le\mu(B)$. Subtracting $\mu(A)$ is safe if it is finite. The expression $\infty-\infty$ has no assigned value.

For a general sequence of events take $B_1=A_1$ and $B_n=A_n\setminus\bigcup_{k<n}A_k$. Each point in the union is assigned to the first event containing it. The $B_n$ are disjoint, have the same union and satisfy $B_n\subseteq A_n$. Thus

$$
\mu\left(\bigcup_n A_n\right)=\sum_n\mu(B_n)\le\sum_n\mu(A_n).
$$

This is **countable subadditivity**. In particular a countable union of measurable sets of measure zero has measure zero.

## Pass to increasing or decreasing sets {#continuity}

::: theorem Continuity of measure
If $A_n\uparrow A$, meaning $A_n\subseteq A_{n+1}$ and $A=\bigcup_n A_n$, then $\mu(A_n)\uparrow\mu(A)$. If $A_n\downarrow A$, meaning $A_{n+1}\subseteq A_n$ and $A=\bigcap_n A_n$, the conclusion $\mu(A_n)\downarrow\mu(A)$ holds provided $\mu(A_1)<\infty$.
:::

::: proof
For increasing sets the first-occurrence pieces above reduce to $B_1=A_1$ and $B_n=A_n\setminus A_{n-1}$ for $n>1$. Their first $n$ measures sum to $\mu(A_n)$, and the whole series sums to $\mu(A)$. For decreasing sets apply the increasing result to $A_1\setminus A_n\uparrow A_1\setminus A$. Subtract the resulting measures from the finite number $\mu(A_1)$.
:::

Take $A_n=\{n,n+1,\ldots\}$ in the positive integers. The intersection is empty. Under counting measure every $A_n$ has infinite measure. Under the geometric weights the sizes approach zero.

::: compute Account for every point
Compute the mass already removed and the exact remaining mass. The tail starts at $n$, so the removed block ends at $n-1$.
```python
from fractions import Fraction

for n in (1, 2, 5, 10):
    removed = sum((Fraction(1, 2**k) for k in range(1, n)), Fraction(0))
    tail = Fraction(1, 2**(n-1))
    assert removed + tail == 1
    print(n, removed, tail)
```
```output
1 0 1
2 1/2 1/2
5 15/16 1/16
10 511/512 1/512
```
:::

## Rare events over an infinite run {#bc}

::: theorem First Borel–Cantelli lemma
If $\sum_n\mu(A_n)<\infty$, then $\mu(\limsup_n A_n)=0$.
:::

::: proof
For every $N$, $\limsup_n A_n\subseteq\bigcup_{n\ge N} A_n$. Subadditivity bounds its measure by $\sum_{n\ge N}\mu(A_n)$, a tail tending to zero.
:::

If a failure at trial $n$ has probability at most $1/n^2$, the probability of infinitely many failures is zero. The proof gives a quantitative guarantee too. After trial $N$, the probability of any further failure is at most $\sum_{n>N}1/n^2\le1/N$ by comparison with $1/(n-1)-1/n$. No independence assumption entered.

## Exercises {#exercises}

:::: exercise Weigh the even numbers {#ex-2-1} ★
With $w_n=2^{-n}$, compute the mass of the even positive integers.
::: solution
The sum starts at $1/4$ and has ratio $1/4$, so the mass is $(1/4)/(1-1/4)=1/3$.
```check
q = Rational(1,4)
same(q/(1-q),Rational(1,3))
```
:::
::::

:::: exercise A set of finite measure later in the sequence {#ex-2-2} ★★
If $A_n\downarrow A$ and $\mu(A_7)<\infty$, must $\mu(A_n)\to\mu(A)$?
::: solution nocheck
Yes. Start the decreasing sequence at $A_7$. Removing those first six sets preserves its intersection since all of them contain $A_7$. Continuity from above now applies to the tail.
:::
::::

:::: exercise A divergent sum tells less {#ex-2-3} ★★★
Construct events with $\sum_n\mu(A_n)=\infty$ but $\limsup A_n=\varnothing$ in a probability space.
::: solution nocheck
Use geometric weights on the positive integers. List $\{1\}$ twice, then $\{2\}$ four times, and generally $\{k\}$ exactly $2^k$ times. Each block contributes total measure $1$. Every point appears only finitely often.
:::
::::

## Check yourself {#quiz}

```quiz
? When does the measure axiom directly identify the measure of a countable union with the sum of the measures?
- [ ] When the sets have the same size
- [ ] When the sets are increasing
- [x] When the sets are pairwise disjoint
> Disjointness prevents repeated counting.

? Which limit law always holds for increasing measurable sets?
- [x] $\mu(\bigcup_n A_n)=\lim_n\mu(A_n)$
- [ ] $\mu(\bigcup_n A_n)=\sum_n\mu(A_n)$
- [ ] $\lim_n\mu(A_n)=0$
> Add the disjoint increments.

? What must be checked before using $\mu(B\setminus A)=\mu(B)-\mu(A)$ for $A\subseteq B$?
- [ ] $B$ is countable
- [x] The subtraction avoids $\infty-\infty$.
- [ ] $A$ has positive measure
> A finite $\mu(A)$ suffices even if $\mu(B)$ is infinite.
```
