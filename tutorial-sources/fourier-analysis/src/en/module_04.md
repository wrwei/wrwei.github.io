---
title: Mean-square convergence and Parseval’s identity
part: 2
minutes: 100
needs: Modules 1–3, square integrability and orthogonality
lead: Reconcile a persistent peak with vanishing total squared error, and use the energy of a square wave to evaluate an infinite series.
goals:
  - Prove that the partial sum is the unique best mean-square approximation
  - Pass from uniform approximation of continuous functions to density in the square-integrable space
  - Compute the exact energy retained after a cutoff
---

## Which error are we minimising? {#energy}

A rectangular pulse of height one over an arc of length $h$ has maximum one and mean squared magnitude $h/(2\pi)$. As the arc shrinks, the two error measures tell different stories. This is the distinction we need for a square wave.

Work in $L^2(\mathbb T,m)$, the space of complex measurable functions with $\norm f_2^2=\int_{\mathbb T}\abs f^2\,\dd m<\infty$, identifying functions equal almost everywhere. We call this squared norm the **energy per period** in our normalisation. The norm itself is the root mean square. Cauchy–Schwarz with the constant one gives $\int\abs f\,\dd m\le\norm f_2$, so each Fourier coefficient exists.

## A best approximation for each cutoff {#best}

Let $V_N$ be the span of $e_k$ for $\abs k\le N$. The residual $f-S_N f$ has zero coefficients at these frequencies, so it is orthogonal to every vector in $V_N$. For $p\in V_N$, write $f-p=(f-S_N f)+(S_N f-p)$. The cross term in the squared norm is twice the real part of an inner product that vanishes. Thus
$$
\norm{f-p}_2^2=\norm{f-S_N f}_2^2+\norm{S_N f-p}_2^2.
$$
Equality with the minimum is possible only when $p=S_N f$ in $L^2$. Since both are continuous polynomials, equality almost everywhere implies equality everywhere. A nonzero difference at one point would persist on an interval.

Putting $p=0$ and using orthonormality again gives the finite energy identity
$$
\norm f_2^2=\norm{f-S_N f}_2^2+\sum_{\abs k\le N}\abs{c_k(f)}^2.
$$
Discarding the nonnegative error and letting $N$ increase proves **Bessel's inequality**. The sum of squared coefficients is at most $\norm f_2^2$. Is any energy left over as $N$ tends to infinity?

## Fill the gap with density {#density}

Fejér's theorem already gives a useful observation. For continuous periodic $g$, the polynomial $\sigma_{N+1}g$ belongs to $V_N$. Best approximation and the fact that $m$ has mass one imply
$$
\norm{g-S_Ng}_2\le\norm{g-\sigma_{N+1}g}_2
\le\norm{g-\sigma_{N+1}g}_\infty\to0.
$$
To reach arbitrary square-integrable $f$ we need one approximation fact. The proof uses Lebesgue measure and dominated convergence.

::: theorem Continuous periodic functions are dense
For every $f\in L^2(\mathbb T,m)$ and $\varepsilon>0$ there is a continuous periodic $g$ with $\norm{f-g}_2<\varepsilon$.
:::

::: proof
First truncate by setting $f$ to zero where $\abs f>B$. The squared error tends to zero by dominated convergence with majorant $\abs f^2$. Round the real and imaginary parts of the bounded remainder to a fine grid. The pointwise error is uniformly small and the rounded function takes finitely many values, so it is a finite linear combination of measurable indicators.

For a measurable set $E$ on the circle and $\eta>0$, cover $E$ by countably many open arcs whose total normalised lengths are below $m(E)+\eta$, using the outer measure definition. The union exceeds $E$ by mass at most $\eta$. Retain finitely many arcs so the sum of lengths of the discarded arcs is below $\eta$. The finite union $A$ thus satisfies $m(E\triangle A)<2\eta$, exactly the squared distance between the indicators. Here $\triangle$ denotes symmetric difference.

At every boundary point of the finite union, choose a short arc disjoint from the others, treating the seam as one point of the circle. Interpolate linearly between the indicator values at the two ends of that arc. This also fills any isolated missing points where two open arcs meet. The squared error is bounded by the total measure of the short transition arcs, which can be arbitrarily small. Apply this to all finitely many indicators and use the triangle inequality, choosing each error small enough for its coefficient.
:::

## No missing energy {#parseval}

::: theorem Mean-square convergence and Parseval's identity
For every $f\in L^2(\mathbb T,m)$,
$$
\norm{f-S_N f}_2\to0,\qquad
\int_{\mathbb T}\abs f^2\,\dd m=\sum_{k\in\Z}\abs{c_k(f)}^2.
$$
:::

::: proof
Choose continuous periodic $g$ within $\varepsilon/2$ of $f$ in norm. For every sufficiently large $N$, $S_Ng$ is within $\varepsilon/2$ of $g$. Since $S_Ng\in V_N$, best approximation gives $\norm{f-S_Nf}_2\le\norm{f-S_Ng}_2<\varepsilon$. Take the limit in the finite energy identity.
:::

For the square wave $q$, $\abs q^2=1$ almost everywhere. Each positive odd $k$ and its negative partner contribute $8/(\pi^2 k^2)$ together. This evaluates the odd reciprocal-square sum. Splitting the total sum $A$ into its odd and even terms then gives
$$
\sum_{j=0}^\infty\frac1{(2j+1)^2}=\frac{\pi^2}8,\qquad
A=\frac{\pi^2}8+\frac A4,\qquad A=\frac{\pi^2}6.
$$

::: compute Estimate the decay rate of the root mean square
When we retain the first $m$ positive odd harmonics and their negative-frequency partners, the squared residual is the omitted energy. The decreasing function $g(t)=(2t+1)^{-2}$ bounds the tail sum between $\int_m^\infty g$ and $g(m)+\int_m^\infty g$. Hence $m\norm{q-S_{2m-1}q}_2^2\to2/\pi^2$.
```python
from math import pi, fsum, sqrt

for m in (4, 16, 64, 256):
    energy = 8/pi**2 * fsum(1/k**2 for k in range(1, 2*m, 2))
    error = sqrt(1-energy)
    print(m, f"{error:.6f}", f"{sqrt(m)*error:.6f}")
print(f"{sqrt(2)/pi:.6f}")
```
```output
4 0.224504 0.449009
16 0.112521 0.450085
64 0.056269 0.450154
256 0.028135 0.450158
0.450158
```
The error roughly halves each time we quadruple the mode count. This decay is compatible with the moving peak in Module 2.
:::

## Exercises {#exercises}

:::: exercise Count both partners {#ex-4-1} ★
For $f(x)=2+3\cos x-4\sin(5x)$ compute $\norm f_2^2$ and $\norm{f-S_2 f}_2^2$.
::: solution
The constant contributes $4$, the cosine pair $9/2$ and the sine pair $8$, giving $33/2$. The cutoff drops only the sine pair, so the squared error is $8$.
```check
same(integrate((2+3*cos(x)-4*sin(5*x))**2,(x,-pi,pi))/(2*pi),Rational(33,2))
same(integrate(16*sin(5*x)**2,(x,-pi,pi))/(2*pi),8)
```
:::
::::

:::: exercise A second route to the series {#ex-4-2} ★★
Apply Parseval to the periodic extension of $f(x)=x$ on $(-\pi,\pi)$ to recover $\sum_{k\ge1}1/k^2$.
::: solution
Oddness removes the mean. Integration by parts gives $\int_0^\pi x\sin(kx)\,\dd x=-\pi(-1)^k/k$, so $c_k=i(-1)^k/k$ for $k\ne0$. The energy is $\pi^2/3$. Pairing frequencies gives $2\sum_{k\ge1}1/k^2=\pi^2/3$.
```check
j = symbols('j', integer=True, positive=True)
same(integrate(x*sin(j*x),(x,0,pi)),-pi*(-1)**j/j)
same(integrate(x**2,(x,-pi,pi))/(2*pi),pi**2/3)
```
:::
::::

:::: exercise Cross energy {#ex-4-3} ★★★
Prove $\langle f,g\rangle=\sum_k c_k(f)\overline{c_k(g)}$ for $f,g\in L^2$. Why is this series absolutely convergent?
::: solution nocheck
For $S_N f$ the identity with the finite sum follows by linearity and conjugate symmetry. The difference in inner products has magnitude at most $\norm{f-S_Nf}_2\norm g_2\to0$. Cauchy–Schwarz on coefficient sequences bounds the sum of absolute products by $\norm f_2\norm g_2$ using Parseval.
:::
::::

## Check yourself {#quiz}

```quiz
? Which norm does $S_N f$ minimise over $V_N$?
- [ ] The uniform error
- [x] The root mean squared error
- [ ] The largest coefficient of the approximant
> The residual is orthogonal to every allowed change.

? Which step upgrades Bessel's inequality to equality for all functions?
- [ ] Counting positive frequencies alone
- [ ] Pointwise evaluation at zero
- [x] Proving density of trigonometric polynomials
> Density forces the best approximation error to vanish.

? Two square-integrable functions agree in all Fourier coefficients. What follows?
- [x] They agree almost everywhere.
- [ ] Both are continuous.
- [ ] They agree at every point.
> Parseval gives zero squared norm for their difference.
```
