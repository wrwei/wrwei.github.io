---
title: Banach spaces and fixed points
part: 1
minutes: 85
needs: Module 1, Cauchy sequences and uniform convergence
lead: Use the gaps between successive approximations to certify that an iteration has a limit and estimate how far away it is.
goals:
  - Prove completeness of the continuous functions in the supremum norm
  - Identify a Cauchy sequence whose limit is missing
  - Apply the contraction mapping theorem to an integral equation
---

## Can a sequence run out of space? {#complete}

Write $c_{00}$ for the vector space of sequences with only finitely many nonzero coordinates. In the supremum norm, compare

$$
x^{(n)}=(1,1/2,\ldots,1/n,0,0,\ldots).
$$

For $m>n$ their distance is $1/(n+1)$. They approach one another arbitrarily closely. If they converged in norm to $x$, the inequality $\abs{x^{(n)}_j-x_j}\le\norm{x^{(n)}-x}_\infty$ would force $x_j=1/j$ for each fixed $j$. This candidate has infinitely many nonzero entries, so it lies outside $c_{00}$.

::: definition Banach space
A sequence in a normed space $X$ is **Cauchy** if for every $\varepsilon>0$ some $N$ satisfies $\norm{x_n-x_m}<\varepsilon$ for all $m,n\ge N$. The space is **complete**, or a **Banach space**, if every Cauchy sequence has a limit in $X$ in its norm.
:::

A subset is **closed** if it contains the limit of every sequence in it that converges in the ambient space. A closed subset of a complete space inherits completeness in the induced distance. Conversely, a complete subset of any normed space is closed. A convergent sequence is Cauchy, so its limit supplied by completeness of the subset must be the original limit by uniqueness.

## Take limits one input at a time {#continuous}

::: theorem Completeness of the continuous functions
The space $C[0,1]$ with the supremum norm is Banach.
:::

::: proof
Let $(f_n)$ be Cauchy. For fixed $t$ the real sequence $f_n(t)$ is Cauchy since $\abs{f_n(t)-f_m(t)}\le\norm{f_n-f_m}_\infty$. Call its limit $f(t)$. To show that $f$ belongs to the space we need uniform control.

Given $\varepsilon>0$, choose $N$ so the norm difference is below $\varepsilon/2$ for $n,m\ge N$. Fix $n\ge N$ and let $m\to\infty$ at each $t$. Then $\abs{f_n(t)-f(t)}\le\varepsilon/2$ for all $t$, with the same $N$. This proves uniform convergence, so $f$ is continuous by the uniform limit theorem. The supremum norm error is at most $\varepsilon/2$.
:::

This proof separates two questions. First find the only possible limit, using completeness of the real numbers. Then recover a bound in the original norm to ensure that this limit actually works.

## Turn decreasing steps into a tail bound {#contraction}

::: theorem Contraction mapping theorem
Let $D$ be a nonempty closed subset of a Banach space. Suppose $T:D\to D$ satisfies $\norm{Tx-Ty}\le q\norm{x-y}$ for a fixed $0<q<1$ and all $x,y\in D$. Then $T$ has a unique fixed point $p$, meaning $Tp=p$. From any $x_0\in D$, iteration $x_{n+1}=Tx_n$ satisfies
$$
\norm{x_n-p}\le\frac{q^n}{1-q}\norm{x_1-x_0}.
$$
:::

::: proof
Induction gives $\norm{x_{j+1}-x_j}\le q^j\norm{x_1-x_0}$. For $m>n$, add the step bounds from $n$ to $m-1$ and bound the geometric sum by its infinite tail. Thus
$$
\norm{x_m-x_n}\le\frac{q^n}{1-q}\norm{x_1-x_0}.
$$
The sequence is Cauchy, so it converges to $p\in D$. Letting $m\to\infty$ gives the error bound. The contraction inequality implies continuity, so $Tp=\lim Tx_n=\lim x_{n+1}=p$. If $Tu=u$ also, then $\norm{u-p}\le q\norm{u-p}$ forces $u=p$.
:::

For a computed iterate we can also use $\norm{x_n-p}\le\norm{x_n-x_{n+1}}/(1-q)$. Apply the same theorem starting at $x_n$. This uses a single observed step and a proven contraction factor.

## Solve an equation for a whole function {#equation}

On $C[0,1]$ define

$$
(Tf)(t)=1+\frac12\int_0^t f(s)\,\dd s.
$$

The output is continuous. For two inputs the difference at $t$ is bounded by $(t/2)\norm{f-g}_\infty$. Thus $q=1/2$ works. We obtain a unique continuous solution to $f=Tf$. The fundamental theorem of calculus also gives $f(0)=1$ and $f'=f/2$ in the interior. Existence did not require guessing a formula for $f$.

::: compute Use the latest step to decide when to stop
Start at $f_0(t)=1$. Integration of successive monomials gives $f_{n+1}(t)-f_n(t)=t^{n+1}/(2^{n+1}(n+1)!)$. Its maximum is at $1$. Use twice that increment to bound the error of $f_n$ on the whole interval.
```python
from fractions import Fraction

value = Fraction(1)
term = Fraction(1)
for n in range(12):
    term /= 2 * (n+1)
    bound = 2 * term
    if n in (0, 2, 4) or bound < Fraction(1, 10**6):
        print(n, value, bound)
    if bound < Fraction(1, 10**6):
        break
    value += term
```
```output
0 1 1
2 13/8 1/24
4 211/128 1/1920
7 354541/215040 1/5160960
```
:::

## Exercises {#exercises}

:::: exercise A fixed point just outside {#ex-2-1} ★
Why does $Tx=x/2$ on $(0,1)$ have no fixed point despite a contraction factor $1/2$?
::: solution nocheck
The only candidate is $0$, excluded from the domain. Iterating from $1/2$ produces a Cauchy sequence tending to this missing endpoint. The domain is not closed in $\R$.
:::
::::

:::: exercise An observed step {#ex-2-2} ★★
For $q=3/4$ and $\norm{x_{n+1}-x_n}=1/100$, bound the errors of both $x_n$ and $x_{n+1}$.
::: solution
Dividing the step by $1-q$ gives $1/25$ for $x_n$. Multiply by $q$ to get $3/100$ for $x_{n+1}$.
```check
q = Rational(3,4)
bound = Rational(1,100)/(1-q)
same(bound,Rational(1,25))
same(q*bound,Rational(3,100))
```
:::
::::

:::: exercise Complete the coordinate argument {#ex-2-3} ★★★
Prove that $\ell^\infty$ is Banach. Explain why its coordinatewise candidate limit is bounded.
::: solution nocheck
For a Cauchy sequence $x^{(n)}$, each coordinate converges to some $x_j$. Choose $N$ with $\norm{x^{(n)}-x^{(m)}}_\infty<1$ for $m,n\ge N$. Fix $n=N$ and let $m\to\infty$ in each coordinate. Then $\abs{x_j}\le1+\norm{x^{(N)}}_\infty$ for all $j$. Repeat with $\varepsilon/2$ and any sufficiently large $n$ to obtain $\norm{x^{(n)}-x}_\infty\le\varepsilon/2$.
:::
::::

## Check yourself {#quiz}

```quiz
? What does completeness add to the Cauchy condition?
- [ ] Terms must eventually become identical.
- [ ] Successive differences must shrink geometrically.
- [x] The sequence has a limit in the space.
> The candidate limit can be missing in an incomplete space.

? What norm makes convergence in $C[0,1]$ exactly uniform convergence?
- [x] The supremum norm
- [ ] The integral of the absolute value
- [ ] The absolute value at zero
> The supremum controls every input simultaneously.

? Why does a contraction have at most one fixed point?
- [ ] Its image is a singleton.
- [x] Two distinct fixed points would have to move strictly closer.
- [ ] The domain is finite.
> The unchanged distance would have to be at most $q$ times itself with $q<1$.
```
