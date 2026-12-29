---
title: Integrability and dominated convergence
part: 2
minutes: 90
needs: Modules 4 and 5
lead: Decide which signed integrals exist and when an integrable bound lets a limit pass through an integral.
goals:
  - Separate positive and negative contributions without subtracting infinities
  - Prove dominated convergence using Fatou’s lemma
  - Compare Lebesgue and Riemann integration on a bounded interval
---

## An alternating series revisited {#signed}

Under counting measure on the positive integers, a nonnegative integral is a sum. Apply monotone convergence to truncations on $\{1,\ldots,n\}$ to see this. What should the integral of $f(k)=(-1)^{k-1}/k$ be? The alternating series converges in its natural order, but its positive and negative contributions each have infinite total magnitude. The even reciprocals already sum to half the divergent harmonic series, and each preceding odd reciprocal is larger.

::: definition Integrable function
For a measurable real $f$ set $f^+=\max(f,0)$ and $f^-=\max(-f,0)$. Then $f=f^+-f^-$ and $\abs f=f^++f^-$. Call $f$ **integrable**, or in $L^1(\mu)$ up to equality almost everywhere, if $\int\abs f\,\dd\mu<\infty$. In that case
$$
\int f\,\dd\mu=\int f^+\,\dd\mu-\int f^-\,\dd\mu.
$$
:::

Both terms are finite. If exactly one is infinite we may speak of an extended integral with the corresponding sign, though the function is outside $L^1$. If both are infinite, as in the opening example, the signed Lebesgue integral is undefined.

For integrable $u,v$, the inequality $\abs{u+v}\le\abs u+\abs v$ shows $u+v$ is integrable. To prove additivity write $w=u+v$ and rearrange the positive and negative parts into an equality of nonnegative functions,

$$
w^++u^-+v^-=w^-+u^++v^+.
$$

Integrate both sides and rearrange the finite terms. Scaling by a negative constant exchanges the parts and scales their magnitudes. These facts give linearity. If $u\le v$ almost everywhere, then $v-u$ is nonnegative off a null set and has nonnegative integral. Consequently $\abs{\int f}\le\int\abs f$.

## One bound for the whole sequence {#dct}

A different bound for each function would let the rectangles $n\mathbf1_{(0,1/n)}$ through. What we need is one integrable function that controls the entire sequence.

::: theorem Dominated convergence theorem
Let measurable real functions $f_n$ tend almost everywhere to a measurable real $f$. Suppose an integrable $g\ge0$ satisfies $\abs{f_n}\le g$ almost everywhere for each $n$. Then $f_n,f$ are integrable and
$$
\int\abs{f_n-f}\,\dd\mu\longrightarrow0,\qquad
\int f_n\,\dd\mu\longrightarrow\int f\,\dd\mu.
$$
:::

::: proof
Gather the exceptional sets into one measurable null set and redefine all functions to be zero there. This preserves the integrals of their positive and negative parts. Now $\abs f\le g$ by passage to the limit, giving integrability. Let $d_n=\abs{f_n-f}\le2g$. The nonnegative functions $2g-d_n$ tend to $2g$. Fatou's lemma gives
$$
2\int g\le \liminf_n\left(2\int g-\int d_n\right)
=2\int g-\limsup_n\int d_n.
$$
Since $\int g$ is finite, $\limsup_n\int d_n\le0$. The errors are nonnegative, so they tend to zero. Finally $\abs{\int f_n-\int f}\le\int d_n$.
:::

On a finite measure space any common constant bound is integrable. On a space of infinite measure a positive constant is never integrable. For Lebesgue measure on $\R$, $f_n=\mathbf1_{[n,n+1)}$ tends pointwise to zero with $0\le f_n\le1$, while $\int f_n=1$. Here the mass escapes to the right.

## A bound that grows with the input {#weights}

On the positive integers with $\mu\{k\}=2^{-k}$ take $f_n(k)=(-1)^{k-1}k\mathbf1_{\{k\le n\}}$. The bound $g(k)=k$ is unbounded yet integrable. Writing $k$ as a sum of $k$ ones and exchanging nonnegative sums gives

$$
\sum_{k\ge1}k2^{-k}=\sum_{j\ge1}\sum_{k\ge j}2^{-k}=\sum_{j\ge1}2^{1-j}=2.
$$

Dominated convergence applies even though the signed partial integrals alternate around their limit. For the tail substitute $k=n+j$ to get $\sum_{k>n}k2^{-k}=2^{-n}(n+2)$.

::: compute Compare a signed sum and an absolute error bound
The last column bounds the magnitude of the entire missing signed contribution.
```python
from fractions import Fraction

value = Fraction(0)
for n in range(1, 21):
    value += Fraction((-1)**(n-1) * n, 2**n)
    if n in (3, 4, 10, 20):
        print(n, value, Fraction(n+2, 2**n))
```
```output
3 3/8 5/8
4 1/8 3/8
10 7/32 3/256
20 116505/524288 11/524288
```
:::

## How this integral relates to Riemann sums {#riemann}

For a bounded Riemann integrable function on $[a,b]$, choose partitions with upper and lower sum gap below $2^{-n}$. Refine each by all its predecessors so the lower step functions increase and the upper ones decrease. Use half-open pieces and include $b$ in the last piece, taking the infimum and supremum over each corresponding closed piece of the refined partition. These bounds need not be attained. Their Lebesgue integrals are the Darboux sums because endpoints have measure zero.

The two step sequences have measurable limits $\ell\le f\le u$. They share a constant bound on a finite interval, so dominated convergence gives $\int\ell=\int u$, both equal to the Riemann integral. Hence $u-\ell=0$ almost everywhere by Module 5. Completeness of Lebesgue measure makes $f$ measurable, since each threshold set differs from that of $\ell$ only on a subset of a null set. Its Lebesgue integral equals the Riemann integral.

The converse fails. The indicator of $\Q\cap[0,1]$ has Lebesgue integral zero and Darboux sums always separated by one.

## Exercises {#exercises}

:::: exercise A limit with a single exception {#ex-6-1} ★
Without evaluating any primitive, find $\lim_n\int_{[0,1]}x^n\,\dd m$.
::: solution nocheck
The functions tend to zero outside the null set $\{1\}$. They are dominated by the integrable constant $1$. Dominated convergence gives the limit zero.
:::
::::

:::: exercise Test a proposed bound {#ex-6-2} ★★
On $(0,1)$, $1/x$ bounds all $n\mathbf1_{(0,1/n)}(x)$. Show directly why it is unsuitable for dominated convergence.
::: solution nocheck
On each interval $[2^{-j-1},2^{-j})$ for $j\ge0$, $1/x\ge2^j$, so the integral there is at least $1/2$. These pieces are disjoint and the lower bounds sum to infinity.
:::
::::

:::: exercise An absolutely summable family {#ex-6-3} ★★★
Suppose measurable real functions $u_k$ satisfy $\sum_k\int\abs{u_k}<\infty$. Show that $\sum_k u_k$ converges absolutely almost everywhere and its integral equals $\sum_k\int u_k$.
::: solution nocheck
By monotone convergence $g=\sum_k\abs{u_k}$ has finite integral. It is finite almost everywhere, since $\int g\ge M\mu\{g=\infty\}$ for each $M>0$. Redefine all terms to be zero on that measurable null set. The partial sums converge and are dominated by the resulting integrable $g$. Apply dominated convergence and finite linearity.
:::
::::

## Check yourself {#quiz}

```quiz
? What is required for $f\in L^1$?
- [ ] $\int f^+<\infty$ alone
- [x] $\int\abs f<\infty$
- [ ] Cancellation in some ordering
> Absolute integrability makes both parts finite.

? When is a constant function $1$ integrable?
- [ ] On every space
- [ ] Only on finite sets
- [x] Exactly when the whole space has finite measure
> Its integral equals $\mu(X)$.

? Which function is used with Fatou’s lemma in the proof above?
- [x] $2g-\abs{f_n-f}$
- [ ] $-g$
- [ ] $f_n-f$
> The first is nonnegative and its integral records the error through subtraction from a finite constant.
```
