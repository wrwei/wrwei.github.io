---
title: Weak derivatives and Sobolev spaces
part: 2
minutes: 90
needs: Modules 1–3, completeness of integral norm spaces and the Lebesgue fundamental theorem of calculus
lead: A continuous corner can have finite slope energy. A step cannot. Find the precise condition that separates these two profiles.
goals:
  - Test whether a distributional derivative is represented by a function
  - Prove completeness of a Sobolev space
  - Recover an absolutely continuous representative on an interval
---

## Which derivatives are square integrable? {#weak}

Consider $u(x)=\abs x$ and $v(x)=H_0(x)$ on $(-1,1)$. Both are bounded and classically differentiable almost everywhere. The first has distributional derivative $\operatorname{sgn}x$, a bounded function. The second has derivative $\delta_0$, which no locally integrable function represents. Using just the classical derivative wherever it exists would assign zero slope energy to the jump.

::: definition Weak derivative
For $u\in L^1_{\rm loc}(\Omega)$, a locally integrable function $g_i$ is its **weak derivative** in direction $i$ if
$$
\int_\Omega u\,\partial_i\phi=-\int_\Omega g_i\phi
\qquad(\phi\in C_c^\infty(\Omega)),
$$
so $T_{g_i}=\partial_iT_u$. It is unique up to null sets by Module 3. We write $\partial_i u=g_i$ and collect the derivatives as $\nabla u$.
:::

The test identity detects a defect that pointwise differentiation overlooks. On any compact subset away from the boundary, smoothing $u$ differentiates to the smoothing of $g_i$ by Module 3. If both belong locally to $L^p$, $1\le p<\infty$, this gives simultaneous approximation of the values and first derivatives in that local norm.

## Close the space under limits {#space}

For $1\le p<\infty$, the **Sobolev space** $W^{1,p}(\Omega)$ consists of the $L^p$ functions whose first weak derivatives exist and belong to $L^p$. As usual we identify functions equal almost everywhere. Use the norm
$$
\norm u_{W^{1,p}}^p=\norm u_p^p+\sum_{i=1}^d\norm{\partial_i u}_p^p .
$$
The same definition up to order $k$ using all $D^\alpha$ with $\abs\alpha\le k$ gives $W^{k,p}$. For $p=2$ write $H^k=W^{k,2}$. Thus $\abs x\in H^1(-1,1)$ but $\abs x\notin H^2(-1,1)$ since its second derivative is $2\delta_0$.

::: theorem Completeness
$W^{1,p}(\Omega)$ is Banach. In particular $H^1$ is Hilbert for $\langle u,v\rangle=\int_\Omega(uv+\nabla u\cdot\nabla v)$.
:::

::: proof
The norm is the product norm of $(u,\partial_1u,\ldots,\partial_du)$ in $d+1$ copies of $L^p$. A Cauchy sequence therefore has $L^p$ limits $u_n\to u$ and $\partial_i u_n\to g_i$ by completeness of each factor. For any test $\phi$, Hölder gives
$$
\left|\int_\Omega(u_n-u)\partial_i\phi\right|
\le\norm{u_n-u}_p\norm{\partial_i\phi}_{p'}\to0,
\quad \frac1p+\frac1{p'}=1,
$$
using $p'=\infty$ if $p=1$. The same estimate applies to $(\partial_i u_n-g_i)\phi$. Passing to the limit in the test identity proves that $g_i$ is the weak derivative of $u$. Thus the limiting tuple still comes from a Sobolev function and the convergence holds in the full norm. For $p=2$ the stated inner product induces this norm.
:::

## Why one dimension is special {#representative}

On a bounded interval $(a,b)$, $L^p\subset L^1$ by Hölder. Recall the Lebesgue fundamental theorem. The indefinite integral of an $L^1$ function is absolutely continuous with that derivative almost everywhere. Conversely an absolutely continuous function is recovered from its almost everywhere derivative and one value by integration.

::: theorem Representative on an interval
Every $u\in W^{1,p}(a,b)$ with weak derivative $g$ has a unique continuous representative $U$ on $[a,b]$. It is absolutely continuous and satisfies
$$
U(y)-U(x)=\int_x^y g(t)\,\dd t.
$$
:::

::: proof
Put $V(x)=\int_a^x g(t)\,\dd t$. Fubini gives $\int_a^b V\phi'=\int_a^b g(t)\int_t^b\phi'(x)\,\dd x\,\dd t=-\int_a^b g\phi$. The exchange is justified by $\norm g_1(b-a)\norm{\phi'}_\infty<\infty$. Hence $D(u-V)=0$ as distributions. Module 2 makes $u-V$ a constant distribution and Module 3 identifies its density almost everywhere with that constant. Take $U=V+C$. Two distinct continuous representatives would differ on an interval of positive length.
:::

Conversely an absolutely continuous $U$ with $U'\in L^p$ lies in $W^{1,p}$ on this bounded interval by the same calculation. For $p>1$, Hölder now gives $\abs{U(y)-U(x)}\le\norm g_p\abs{y-x}^{1-1/p}$. From now on point values on such intervals refer to this representative.

::: compute A borderline power
For $u(x)=x^\alpha$ on $(0,1)$ with $\alpha>0$, the squared slope integral is $\alpha^2\int_0^1x^{2\alpha-2}\,\dd x$. Print its truncated value for three exponents as the lower endpoint recedes towards zero.
```python
from math import log, expm1

def slope_energy(a, h):
    r = 2*a-1
    integral = -log(h) if r == 0 else -expm1(r*log(h))/r
    return a*a*integral

for h in (1e-2, 1e-4, 1e-8):
    print(h, *(f"{slope_energy(a,h):.6f}" for a in (0.25, 0.5, 0.75)))
```
```output
0.01 1.125000 1.151293 1.012500
0.0001 12.375000 2.302585 1.113750
1e-08 1249.875000 4.605170 1.124888
```
The column for $\alpha=1/2$ grows logarithmically. Exactly $\alpha>1/2$ gives membership in $H^1$ among these positive powers. All positive powers have integrable first derivative.
:::

## Exercises {#exercises}

:::: exercise Measure a corner {#ex-4-1} ★
Find $\norm{\abs x}_{H^1(-1,1)}^2$.
::: solution
The weak derivative has magnitude one almost everywhere. The sum is $\int_{-1}^1(x^2+1)\,\dd x=8/3$. The derivative need not be assigned a value at zero.
```check
same(integrate(x**2+1,(x,-1,1)),Rational(8,3))
```
:::
::::

:::: exercise Can the slopes converge? {#ex-4-2} ★★
Let $u_n$ rise linearly from zero at $0$ to one at $1/n$, remaining constant on the rest of each side in $(-1,1)$. Compute $\norm{u_n-H_0}_2^2$ and $\norm{u_n'}_2^2$.
::: solution
Only the ramp matters. Integrating $(1-nx)^2$ gives $1/(3n)$, while integrating $n^2$ gives $n$. The functions converge in $L^2$ and their slope norms diverge.
```check
same(integrate((1-t*x)**2,(x,0,1/t)),1/(3*t))
same(integrate(t**2,(x,0,1/t)),t)
```
:::
::::

:::: exercise A nonlinear operation {#ex-4-3} ★★★
If $u\in H^1(0,1)$ prove $u^2\in H^1(0,1)$ with derivative $2uu'$.
::: solution nocheck
Its continuous representative is bounded by some $M$. Since $\abs{u(y)^2-u(x)^2}\le2M\abs{u(y)-u(x)}$, the square is absolutely continuous as well. The classical product rule applies almost everywhere and $2uu'$ belongs to $L^2$ by boundedness of $u$. Use the converse representative result.
:::
::::

## Check yourself {#quiz}

```quiz
? Why is the step excluded from $H^1(-1,1)$?
- [x] Its distributional derivative has no square-integrable density.
- [ ] It is unbounded.
- [ ] Its ordinary derivative exists nowhere.
> The jump gives a point mass.

? What identifies the limits of approximating derivatives?
- [ ] Pointwise convergence at one point
- [x] Passing to the limit in the test identity
- [ ] Discarding a neighbourhood of each corner
> Hölder controls both integrals.

? For $H^1(0,1)$ what exponent follows from the integral estimate for point differences?
- [ ] $2$
- [ ] $1$
- [x] $1/2$
> The interval indicator has squared $L^2$ norm equal to its length.
```
