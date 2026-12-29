---
title: Heat flow on a ring
part: 4
minutes: 110
needs: Modules 1–6 and ordinary differential equations
lead: Predict how an initially hot semicircle cools into the other half, justify the resulting series and put an error bound on a finite computation.
goals:
  - Solve the periodic heat equation for square-integrable initial data
  - Prove smoothing, uniqueness and decay towards the mean
  - Choose a spectral cutoff for a specified time and accuracy
---

## One initial temperature, two questions {#model}

An insulated circular wire has circumference $2\pi$. Use arc length $x$ modulo $2\pi$ and let $u(x,t)$ denote temperature relative to a reference value. With constant diffusivity $\kappa>0$ and no external heating, the idealised problem is
$$
u_t=\kappa u_{xx},\qquad x\in\mathbb T,\quad t>0,\qquad
u(\cdot,t)\longrightarrow f\quad\text{in }L^2(\mathbb T,m)\text{ as }t\downarrow0.
$$
Take $f$ to be the square wave $q$ from Module 1 for our experiment. It places one semicircle one degree above the reference and the other one degree below. Will the temperature become smooth across the two jumps? How long will it take to approach equilibrium in root mean square?

The initial condition is in norm. A demand for joint continuity all the way down to $t=0$ would exclude this initial profile. We require a classical solution for positive time, with continuous $u,u_t,u_x,u_{xx}$ there and spatial periodicity.

## Every mode follows an ordinary differential equation {#modes}

For a classical solution let $a_k(t)=c_k(u(\cdot,t))$. Differentiate under the integral on a compact positive time interval. Integrating by parts twice gives
$$
a_k'(t)=\kappa\int_{\mathbb T}u_{xx}e^{-ikx}\,\dd m
=-\kappa k^2 a_k(t).
$$
Boundary terms vanish since $u,u_x$ and $e^{-ikx}$ agree at the two ends of the period. The initial limit in norm gives $a_k(t)\to c_k(f)$ by Cauchy–Schwarz. Solving the scalar equation therefore forces
$$
a_k(t)=c_k(f)e^{-\kappa k^2t}.
$$
The mean survives. A mode of twice the frequency decays four times as fast in the exponent. If two solutions existed, their difference would have every coefficient zero at each positive time. Parseval makes the difference zero almost everywhere, and continuity then makes it zero everywhere. This proves uniqueness before constructing a solution.

## Prove the candidate really is a solution {#existence}

::: theorem Heat evolution on the circle
For every $f\in L^2(\mathbb T,m)$ the unique solution in the stated class is
$$
u(x,t)=\sum_{k\in\Z}c_k(f)e^{-\kappa k^2t}e^{ikx}.
$$
It has continuous derivatives of all orders at positive times.
:::

::: proof
Cauchy–Schwarz gives $\abs{c_k(f)}\le\norm f_2$. Fix $\tau>0$. For $t\ge\tau$, taking $r$ spatial and $s$ time derivatives of the $k$th term with $k\ne0$ gives a magnitude at most
$$
\norm f_2\,\kappa^s\abs k^{r+2s}e^{-\kappa k^2\tau}.
$$
The majorant is summable for every pair of nonnegative integers $r,s$ by the ratio test on positive indices and symmetry. The zero mode is constant. Uniform convergence of the series and its derivative series justifies termwise differentiation on compact positive time strips. Every term satisfies the differential equation and periodicity, so the sum does too.

To check the initial condition, integrate the uniformly convergent series at each fixed positive time to read off the coefficients. Parseval yields
$$
\norm{u(\cdot,t)-f}_2^2
=\sum_{k\in\Z}\abs{c_k(f)}^2\abs{e^{-\kappa k^2t}-1}^2\to0 .
$$
Every fixed summand tends to zero and is bounded by $\abs{c_k(f)}^2$, a summable sequence. Equivalently, choose a small coefficient tail first and then a small time for the finitely many remaining terms.
:::

## Two ways to see the smoothing {#kernel}

In frequency space the attenuation factor $e^{-\kappa k^2t}$ samples the Gaussian transform from Module 5 with width $s=\sqrt{2\kappa t}$. To see the corresponding spatial average, wrap the normalised Gaussian density around the ring.
$$
K_t(x)=2\pi\sum_{j\in\Z}g_s(x+2\pi j).
$$
For fixed $t>0$ this sum converges uniformly on $[-\pi,\pi]$ by Gaussian decay and the estimate $\abs{x+2\pi j}\ge2\pi\abs j-\pi$. The factor $2\pi$ compensates for our circle measure. To compute $c_k(K_t)$, integrate term by term and use $e^{2\pi ikj}=1$. The translated intervals tile the line up to endpoints. Thus $c_k(K_t)=\widehat g_s(k)=e^{-\kappa k^2t}$. In particular $K_t$ is nonnegative and has mass one.

As in Module 6, Fubini gives $c_k(f*K_t)=c_k(f)c_k(K_t)$ for periodic convolution. The absolute double integral is bounded by $\norm f_1\norm{K_t}_1$. The convolution is continuous by uniform continuity of $K_t$ and integrability of $f$. It therefore agrees everywhere with our solution by Fourier uniqueness. For the initial square wave this gives $-1\le u(x,t)\le1$. The true heat flow cannot create the overshoot of a sharp frequency cutoff.

## An accuracy target sets the cutoff {#cutoff}

Let $u_N$ keep $\abs k\le N$ in the solution. By Parseval,
$$
\begin{aligned}
\norm{u-u_N}_2^2
&=\sum_{\abs k>N}\abs{c_k(f)}^2e^{-2\kappa k^2t}\\
&\le e^{-2\kappa(N+1)^2t}\norm{f-S_N f}_2^2 .
\end{aligned}
$$
With $N=0$, the equilibrium is $\bar f=c_0(f)$ and $\norm{u-\bar f}_2\le e^{-\kappa t}\norm{f-\bar f}_2$. The initial profile $\cos x$ attains this bound. For square-wave data and $\kappa=1$, time $t\ge\log 100$ is sufficient for root mean squared distance at most $0.01$ from equilibrium.

::: compute Choose a cutoff at three times
Use $\kappa=1$ and $\norm q_2=1$. For $0<\varepsilon<1$, to guarantee root mean squared truncation error at most $\varepsilon$, it suffices that $N+1\ge\sqrt{\log(1/\varepsilon)/t}$. Also approximate the temperature at the centre of the initially hotter semicircle.
```python
from math import pi, exp, log, ceil, sqrt, fsum

tol = 1e-6
for t in (0.01, 0.1, 1.0):
    n = max(0, ceil(sqrt(log(1/tol)/t))-1)
    centre = 4/pi * fsum((-1)**(k//2)*exp(-k*k*t)/k
                         for k in range(1, n+1, 2))
    bound = exp(-(n+1)**2*t)
    print(t, n, f"{centre:.7f}", f"{bound:.3e}")
```
```output
0.01 37 1.0000000 5.355e-07
0.1 11 0.9991119 5.574e-07
1.0 3 0.4683463 1.125e-07
```
Later times require fewer modes. The last column shows the norm bound rounded to four significant figures. The unrounded formula gives the guarantee in exact arithmetic. A separate pointwise estimate is needed for the centre value, as in Exercise 3.
:::

## Exercises {#exercises}

:::: exercise Time to equilibrium {#ex-8-1} ★
Take $f(x)=3+2\cos(2x)$ and $\kappa=1/2$. Find the first time when $\norm{u-3}_2$ is half its initial value.
::: solution
We have $u=3+2e^{-2t}\cos(2x)$. The norm ratio is $e^{-2t}$, so the first such time is $(\log 2)/2$.
```check
profile = 3+2*exp(-2*t)*cos(2*x)
same(diff(profile,t),diff(profile,x,2)/2)
same(exp(-2*(log(2)/2)),S.Half)
```
:::
::::

:::: exercise Diagnose backward heat flow {#ex-8-2} ★★
For fixed $t>0$ prove that recovering the initial profile from the profile at time $t$ cannot be a bounded inverse on the range in $L^2$.
::: solution nocheck
Use initial profiles $\sqrt2\cos(kx)$ of norm one for $k\ge1$. Their time-$t$ images have norm $e^{-\kappa k^2t}\to0$. An inverse of norm $C$ would force $1\le C e^{-\kappa k^2t}$ for all $k$, impossible. High frequencies invisible within measurement error can hide order-one initial energy.
:::
::::

:::: exercise Certify a point value {#ex-8-3} ★★★
Using only $\norm f_2$ and the omitted exponential factors, give a bound for $\sup_x\abs{u(x,t)-u_N(x,t)}$. Replace the infinite sum in it by a geometric bound.
::: solution nocheck
Cauchy–Schwarz and Parseval bound the pointwise error by $\norm f_2(2\sum_{k>N}e^{-2\kappa k^2t})^{1/2}$, with the sum over positive $k$. The first term is $e^{-2\kappa(N+1)^2t}$ and successive ratios are at most $r=e^{-2\kappa(2N+3)t}<1$. Thus the error is at most $\norm f_2 e^{-\kappa(N+1)^2t}\sqrt{2/(1-r)}$, independent of $x$.
:::
::::

## Check yourself {#quiz}

```quiz
? Which coefficient stays unchanged by heat flow?
- [x] $c_0$
- [ ] $c_1$ for every initial profile
- [ ] Every odd coefficient
> The zero mode has zero second derivative.

? Why can we differentiate the solution series at positive times?
- [ ] Every initial function is smooth.
- [ ] Pointwise convergence alone suffices.
- [x] Gaussian factors dominate derivative powers uniformly away from time zero.
> Fix a positive lower time before bounding the derivative series.

? Why does the exact solution with square-wave initial data stay within $[-1,1]$?
- [ ] Every frequency cutoff preserves pointwise bounds.
- [x] The wrapped Gaussian is nonnegative with unit mass.
- [ ] Parseval controls all point values.
> The convolution is a positive weighted average.
```
