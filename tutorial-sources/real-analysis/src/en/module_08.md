---
title: Pointwise and uniform convergence
part: 4
minutes: 95
needs: Modules 3, 5 and 7
lead: When is it safe to integrate a limit, and how can an approximation hide an entire unit of area in a shrinking interval?
goals:
  - Compare pointwise and uniform convergence through their quantifiers
  - Prove preservation of continuity and justify exchanging a limit with an integral
  - Use a summable majorant to obtain uniform approximation with an error bound
---

## Can we choose the stopping index in advance? {#uniform}

Suppose a program evaluates $f_n(x)$ after $n$ steps. If we know $x$ first, we can choose the stopping index for that point. A program that must stop after the same number of steps for every input needs a stronger guarantee.

::: definition Two modes of convergence
For real functions on a common nonempty domain $D$, **pointwise convergence** $f_n\to f$ means $f_n(x)\to f(x)$ for each fixed $x\in D$. In **uniform convergence** the order of the choices is
$$
\forall\varepsilon>0\quad\exists N\quad\forall n\ge N\quad
\forall x\in D\quad\abs{f_n(x)-f(x)}<\varepsilon.
$$
Equivalently the worst error $E_n=\sup_{x\in D}\abs{f_n(x)-f(x)}$ tends to zero, allowing $+\infty$ for unbounded errors. For the forward direction use tolerance $\varepsilon/2$ to get $E_n\le\varepsilon/2<\varepsilon$. The converse follows because every error is at most $E_n$.
:::

::: example nocheck The point that moves towards the boundary
For $f_n(x)=x^n$ on $[0,1]$, the limit is $0$ when $x<1$ and $1$ at $x=1$. Even on $[0,1)$, where the limit is the continuous zero function, convergence fails to be uniform. For each fixed $n$, continuity at $1$ gives values of $x^n$ arbitrarily close to $1$ from the left. Hence on $[0,1)$ the supremum error is $1$ for every $n$, though no point attains it. On $[0,r]$ with $0<r<1$, the error is at most $r^n\to0$, restoring uniform convergence.
:::

## What a uniform bound buys us {#preservation}

::: theorem Uniform limit theorem
If every $f_n$ is continuous on $D$ and $f_n\to f$ uniformly there, then $f$ is continuous on $D$.
:::

::: proof
Fix $a\in D$ and $\varepsilon>0$. Pick **one** index $N$ giving error below $\varepsilon/3$ everywhere. Continuity of this fixed $f_N$ supplies a $\delta$ so that for $x\in D$ with $\abs{x-a}<\delta$,
$$
\begin{aligned}
\abs{f(x)-f(a)}
&\le\abs{f(x)-f_N(x)}+\abs{f_N(x)-f_N(a)}\\
&\quad+\abs{f_N(a)-f(a)}<\varepsilon.
\end{aligned}
$$
The two outside errors use the same approximation at different points. Pointwise convergence alone gives no such choice for every nearby $x$ at once.
:::

On a closed bounded interval $[a,b]$ with $a<b$, these continuous functions and their limit are Riemann integrable. For all sufficiently large $n$, the inequalities $f-E_n\le f_n\le f+E_n$ give

$$
\abs{\int_a^b f_n(x)\,\dd x-\int_a^b f(x)\,\dd x}\le(b-a)E_n\longrightarrow0.
$$

Indeed, ordering functions orders their lower sums, and adding a constant $C$ increases each sum by $C(b-a)$. This proves the estimate directly from Module 7.

## A shrinking triangle hides a fixed area {#spike}

On $[0,1]$ define $g_n(x)=2n\max(0,1-\abs{2nx-1})$. The graph rises from $0$ to $2n$ at $x=1/(2n)$ and falls back to zero at $1/n$. The rest is zero. At $x=0$ it vanishes, and for any fixed $x>0$ it is zero once $n>1/x$. The pointwise limit is zero everywhere. Yet each integral is the triangle's area $\frac12(1/n)(2n)=1$.

To check this area by integration, the rising side is $4n^2x$ on $[0,1/(2n)]$. Its integral is $[2n^2x^2]_0^{1/(2n)}=1/2$. The falling side $4n-4n^2x$ has the same integral on $[1/(2n),1/n]$, using the primitive $4nx-2n^2x^2$.

::: compute A grid that misses all the area
Sample the triangle on a fixed grid of 17 points, then at the actual peak. The last column uses the exact area.
```python
from fractions import Fraction

def spike(n, x):
    return 2*n * max(0, 1 - abs(2*n*x - 1))

grid = [Fraction(k, 16) for k in range(17)]
for n in (4, 8, 16, 32, 64):
    sampled = max(spike(n, x) for x in grid)
    peak = spike(n, Fraction(1, 2*n))
    print(n, sampled, peak, peak * Fraction(1, 2*n))
```
```output
4 8 8 1
8 16 16 1
16 0 32 1
32 0 64 1
64 0 128 1
```
:::

Even uniform convergence does not control derivatives by itself. On $[-1,1]$, $h_n(x)=x/(1+n^2x^2)$ has $\abs{h_n(x)}\le1/(2n)$ because $(n\abs x-1)^2\ge0$. Yet $h_n'(0)=\lim_{t\to0}1/(1+n^2t^2)=1$, whereas the derivative of the zero limit is zero.

::: widget name=spike-grid
Keep $m=16$ and compare $n=8,12,16$. The two plots show the same function at different horizontal scales. The dashed segments join the sampled values, so the area under those segments is the composite trapezoidal estimate. A grid with $m$ intervals has $m+1$ points. Once $n\ge m$, the first positive grid location $1/m$ lies at or beyond $1/n$. Every sample is then zero.

Now change the scaling to a fixed peak of one. The graph represents $g_n/(2n)$. Compare the true areas and the supremum errors for the two families before attempting Exercise 2.
:::

## A series you can integrate term by term {#mtest}

::: theorem Weierstrass M-test
If $\abs{u_k(x)}\le M_k$ for all $x\in D$ and $\sum M_k$ converges, then $\sum u_k(x)$ converges uniformly on $D$.
:::

::: proof
Comparison gives absolute convergence for each fixed $x$. The triangle inequality on finite tails, followed by passage to the limit, bounds the error after term $n$ by $\sum_{k>n}M_k$. This bound is independent of $x$ and tends to zero.
:::

For $0<r<1$ and $0\le t\le r$, $\abs{t^k}\le r^k$. The geometric series therefore gives uniform convergence to $1/(1-t)$ on this interval. Integrate its continuous partial sums from $0$ to $x\le r$ with $x\ge0$. The fundamental theorem evaluates the finitely many polynomial integrals, and our uniform estimate justifies the limit.

$$
\int_0^x\frac{\dd t}{1-t}
=\lim_{n\to\infty}\sum_{k=0}^n\frac{x^{k+1}}{k+1}.
$$

The error for the displayed partial sum is at most $r\cdot r^{n+1}/(1-r)$. At $x=1$ the right side would be the harmonic series, and the integrand is unbounded at the endpoint. The restriction on the interval carries mathematical content.

## Exercises {#exercises}

:::: exercise Uniform on which domain? {#ex-8-1} ★
Classify convergence of $f_n(x)=x/n$ on $[0,5]$ and on $\R$.
::: solution nocheck
The pointwise limit is zero on both. On $[0,5]$, $E_n=5/n\to0$. On $\R$ the moving input $x_n=n$ gives error $1$ for every $n$, disproving uniform convergence.
:::
::::

:::: exercise An integral can still converge {#ex-8-2} ★★
Give a sequence of continuous functions converging pointwise to zero on $[0,1]$ whose integrals tend to zero but whose convergence is nonuniform.
::: solution nocheck
Divide the triangular spike $g_n$ by $2n$. The pointwise limit stays zero and each integral becomes $1/(2n)$, but each peak still has height $1$. Uniform convergence is sufficient for the integral conclusion and this example shows it is unnecessary in general.
:::
::::

:::: exercise Repair the differentiation rule {#ex-8-3} ★★★
Let $f_n$ be continuously differentiable on $[a,b]$ with $f_n(a)\to A$ and $f_n'\to g$ uniformly. Show that $f_n$ converges uniformly to a function with derivative $g$ on $(a,b)$.
::: solution nocheck
The uniform limit $g$ is continuous. Set $F(x)=A+\int_a^x g(t)\,\dd t$, so $F'=g$ inside by the fundamental theorem. Also $f_n(x)=f_n(a)+\int_a^x f_n'(t)\,\dd t$. Thus $\abs{f_n(x)-F(x)}\le\abs{f_n(a)-A}+(b-a)\sup_{[a,b]}\abs{f_n'-g}$. Both terms tend to zero independently of $x$. The condition at $a$ fixes the additive constants.
:::
::::

## Check yourself {#quiz}

```quiz
? For uniform convergence on a fixed domain, what may $N$ depend on?
- [ ] The evaluation point
- [ ] The index $n$ selected afterwards
- [x] The requested accuracy
> One threshold must serve every input.

? Which conclusion holds for a uniform limit of continuous functions on $[0,1]$?
- [x] The limit is continuous.
- [ ] The limit is constant.
- [ ] All derivatives converge uniformly.
> The three-error proof controls the function values. Derivatives require further hypotheses.

? Which bound lets the M-test prove uniform convergence of $\sum_{k=1}^\infty u_k(x)$?
- [ ] $\abs{u_k(x)}\le1/k$
- [x] $\abs{u_k(x)}\le1/k^2$
- [ ] $\abs{u_k(x)}\le1$
> The reciprocal squares have a convergent sum by Module 3.
```
