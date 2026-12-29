---
title: Boundary traces and compactness
part: 3
minutes: 90
needs: Module 4 and compactness of bounded closed intervals
lead: A function class ignores changes at individual points. To clamp the ends of a rod we need boundary values that survive limits in the energy space.
goals:
  - Control values and endpoint traces by a Sobolev norm
  - Characterise the closure of compactly supported smooth functions on an interval
  - Prove compactness into continuous functions and test the role of dimension
---

## The boundary as a continuous measurement {#trace}

Return to the unit interval. For $u\in H^1(0,1)$ always use the absolutely continuous representative of Module 4. Cauchy–Schwarz on the interval from $x$ to $y$ gives
$$
\abs{u(x)-u(y)}\le\sqrt{\abs{x-y}}\norm{u'}_2 .
$$
Hence $\abs{u(x)}\le\abs{u(y)}+\norm{u'}_2$. Integrate over $y$ and use $\norm u_1\le\norm u_2$ to find
$$
\norm u_\infty\le\norm u_2+\norm{u'}_2\le\sqrt2\norm u_{H^1}.
$$
In particular the **trace** map $u\mapsto(u(0),u(1))$ is linear and continuous. If someone changes a representative at a single point, recover the continuous representative before applying the trace. An affine function $A+(B-A)x$ attains any pair of prescribed traces $A,B$. Subtract it to reduce to zero endpoints.

## Which limits have fixed ends? {#zero}

For any open set $\Omega$, define $H_0^1(\Omega)$ as the closure of $C_c^\infty(\Omega)$ in the $H^1$ norm. This is a closed subspace of a Hilbert space. The definition itself does not assume pointwise boundary values exist.

::: theorem Zero trace on the unit interval
$H_0^1(0,1)=\{u\in H^1(0,1)\colon u(0)=u(1)=0\}$.
:::

::: proof
Every test has both traces zero, and continuity preserves this property under limits. Conversely take a function with both traces zero. Its derivative $g=u'$ has integral zero. By Module 3 choose tests $h_n$ with $\norm{h_n-g}_2\to0$. Their integrals tend to zero since $\abs{\int(h_n-g)}\le\norm{h_n-g}_2$.

Choose a fixed test $\theta$ with integral one and put $g_n=h_n-(\int h_n)\theta$. Then $\int g_n=0$ exactly and $g_n\to g$ in $L^2$. Each primitive $u_n(x)=\int_0^x g_n$ is a test by the zero-integral argument of Module 2. Since $\norm{u_n-u}_\infty\le\norm{g_n-g}_2$, both the values and derivatives converge in $L^2$. Thus $u_n\to u$ in $H^1$.
:::

If only $u(0)=0$, then $\abs{u(x)}^2\le x\norm{u'}_2^2$. Integrating gives a **Poincaré inequality** $\norm u_2\le\norm{u'}_2/\sqrt2$. Thus on $H_0^1(0,1)$ we may use $\norm{u'}_2$ as an equivalent complete norm. Without any boundary or mean constraint this would assign zero to every constant.

## Extracting a uniformly convergent subsequence {#compact}

A sequence bounded by $M$ in $H^1(0,1)$ is uniformly bounded by $\sqrt2 M$ and has a common modulus of continuity $M\sqrt h$. Enumerate the rationals in $[0,1]$. Successively extract subsequences with converging values at the first, second and subsequent rational points. The diagonal sequence $v_n$ converges at every rational.

Choose a finite rational mesh of spacing $h=1/m$ with $2M\sqrt h<\varepsilon/2$. At its finitely many nodes, all differences $\abs{v_n-v_k}$ are below $\varepsilon/2$ once both indices are large. For any $x$ choose a node $y$ within $h$. Then
$$
\abs{v_n(x)-v_k(x)}\le2M\sqrt h+\abs{v_n(y)-v_k(y)}<\varepsilon.
$$
Completeness of $C[0,1]$ gives a uniform limit. This proves compactness of the inclusion $H^1(0,1)\to C[0,1]$. In a minimisation argument a further subsequence of derivatives converges weakly in $L^2$ by [Hilbert space compactness for weak convergence](../functional-analysis/module_06_EN.html#weak). The test identity identifies that weak limit as the derivative of the uniform limit.

## What fails in dimension two? {#dimension}

In the unit disk take $0<h<1/2$ and an explicit radial profile equal to one for $r\le h$, zero for $r\ge1/2$ and $\log(1/(2r))/\log(1/(2h))$ in between. It is continuous. Integration by parts on the three regions gives its piecewise gradient as weak gradient because the matching values cancel interface terms. The squared gradient norm is
$$
\frac{2\pi}{\log^2(1/(2h))}\int_h^{1/2}\frac{\dd r}{r}
=\frac{2\pi}{\log(1/(2h))}\to0 .
$$
The function tends to zero almost everywhere and is bounded by one, so its $L^2$ norm also tends to zero. Its value at the origin stays one. Even smooth tests show this failure. Extend by zero and mollify with radius $h/2$. The centre stays one, the support remains inside the disk and Jensen's inequality from Module 3 bounds both smoothed norms by their original values. Thus point evaluation at zero has no continuous extension from tests to $H_0^1$ of the disk.

::: compute Compare the cost of concentrating a value
In one dimension take the tent $\max(1-\abs x/h,0)$ on $(-1,1)$, which also equals one at the centre. Print the radius and the two squared gradient norms.
```python
from math import pi, log

for k in (2, 4, 8, 16, 32):
    h = 2.0**(-k)
    print(f"{h:.3g}", f"{2/h:.3g}", f"{2*pi/log(1/(2*h)):.6f}")
```
```output
0.25 8 9.064720
0.0625 32 3.021573
0.00391 512 1.294960
1.53e-05 1.31e+05 0.604315
2.33e-10 8.59e+09 0.292410
```
The slow logarithmic decrease in the disk is easy to underestimate on a coarse grid.
:::

::: widget name=radial-energy
Could the different costs above be due to our choice of profiles? Give all three dimensions the same task. Keep a radial profile at one for $r\le h$, at zero for $r\ge R=1/2$, and minimise its squared gradient norm in between. Fix the probe at $r=1/8$ and shrink the core from $h=1/8$ to $h=1/256$. Predict which readings collapse fastest. The graph moves towards the centre from left to right.

For an absolutely continuous transition $v$, write $I_d(s)=\int_s^R r^{1-d}\,\dd r$. Weighted Cauchy–Schwarz gives
$$
1=\left(\int_h^R -v'(r)\,\dd r\right)^2
\le I_d(h)\int_h^R v'(r)^2r^{d-1}\,\dd r .
$$
Equality holds for $v(r)=I_d(r)/I_d(h)$ on the transition. The full minimum energy is $S_{d-1}/I_d(h)$, where the radial integration factors are $2$, $2\pi$ and $4\pi$ in dimensions one through three. The integrals $I_d(h)$ are $R-h$, $\log(R/h)$ and $1/h-1/R$. At $h=1/256$ the disk reading is $\log4/\log128=2/7$, while the three-dimensional reading is only $6/254$. In one dimension the fixed outer radius lets us spread the slope over most of the interval, but even this cheapest radial profile costs at least four.
:::

## Exercises {#exercises}

:::: exercise A trace obstruction {#ex-5-1} ★
Can a sequence of tests approximate $u(x)=x$ in $H^1(0,1)$? How about $L^2$?
::: solution nocheck
The trace at one is one, so $H^1$ approximation is impossible. The density argument in Module 3 gives $L^2$ approximation. The stronger norm also charges for sharp cutoffs near one.
:::
::::

:::: exercise Use both endpoints {#ex-5-2} ★★
Improve the estimate for $\norm u_2^2$ by using both zero endpoints and the nearer one at each $x$.
::: solution
We have $\abs{u(x)}^2\le\min(x,1-x)\norm{u'}_2^2$. Integrating the tent gives $\norm u_2^2\le\norm{u'}_2^2/4$. This need not be the best possible constant.
```check
same(2*integrate(x,(x,0,Rational(1,2))),Rational(1,4))
```
:::
::::

:::: exercise Why no compactness of the slopes? {#ex-5-3} ★★★
Take $u_n(x)=\sin(n\pi x)/(n\pi)$ for positive integers $n$. Show that the functions converge uniformly but no subsequence of derivatives converges in $L^2(0,1)$.
::: solution nocheck
The heights are bounded by $1/(n\pi)\to0$. The derivatives $\cos(n\pi x)$ are pairwise orthogonal by the cosine product formula and each has squared norm $1/2$. Distinct derivatives are distance one apart, so no subsequence is Cauchy.
:::
::::

## Check yourself {#quiz}

```quiz
? Which representative gives the trace on an interval?
- [ ] Any assignment at the endpoints
- [ ] A piecewise constant approximation
- [x] The continuous representative
> The interior determines both endpoint limits.

? What is subtracted from $h_n$ in the zero-trace proof?
- [x] Its integral times a fixed unit-integral test
- [ ] Its derivative
- [ ] Its maximum value everywhere
> The correction makes the primitive vanish near both ends.

? Why can point evaluation fail to be continuous on the disk?
- [ ] The disk has infinite area.
- [x] Smooth tests can retain a unit peak while their Sobolev norms tend to zero.
- [ ] No test can equal one at the centre.
> A continuous functional would send the sequence to zero.
```
