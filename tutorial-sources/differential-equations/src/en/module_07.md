---
title: Fourier series and heat flow
part: 3
minutes: 90
needs: Module 6, partial derivatives and infinite series
lead: Turn off the heat in a rod with cold ends. Recover its changing temperature from a sum of sine waves and estimate the cost of dropping higher modes.
goals:
  - Derive the heat equation from a local balance
  - Determine the sine coefficients of a specified initial profile
  - Justify the series solution and prove uniqueness using energy
---

## Balance heat on a small segment {#heat}

A temperature $u(x,t)$ now depends on position and time. In a homogeneous thin rod with no sources or side losses let $C>0$ be the heat capacity per unit length. With a constant $K>0$ including the cross-sectional area, Fourier's conduction law gives rightward heat flow $J=-K u_x$. Heat moves down the temperature gradient.

On any segment $[a,b]$ the rate of change of stored heat equals inflow minus outflow. For a sufficiently smooth temperature field,

$$
\int_a^b C u_t\,dx=J(a,t)-J(b,t)=\int_a^b K u_{xx}\,dx .
$$

Because the continuous integrands have equal integrals on every segment, they agree pointwise. With **thermal diffusivity** $\kappa=K/C$ the resulting partial differential equation (PDE) is

$$
u_t=\kappa u_{xx},\quad 0<x<L,\quad t>0.
$$

We hold both endpoints at zero and specify $u(x,0)=f(x)$ with $f(0)=f(L)=0$. At a smooth interior maximum the curvature $u_{xx}$ is nonpositive, so the temperature there cannot be increasing at that instant.

## Separate space and time {#separation}

Try a nonzero product $u(x,t)=X(x)T(t)$. Substitution gives $T'/(\kappa T)=X''/X$ wherever division is valid. The left side depends only on time and the right only on position, so both equal a constant written $-\lambda$. To include the zeros, return to $XT'=\kappa X''T$. Fix a time with $T\ne0$ to get the spatial equation at every $x$, then fix a position with $X\ne0$ to get the time equation at every $t$. Thus

$$
-X''=\lambda X,\quad X(0)=X(L)=0,\qquad
T'=-\kappa\lambda T.
$$

The spatial problem is precisely [Module 6's eigenvalue problem](module_06_EN.html#eigenvalues). Write $k_n=n\pi/L$. Each mode $\sin(k_n x)$ decays at rate $\kappa k_n^2$. Finite sums solve the PDE by linearity. To fit a wider class of initial profiles we seek an infinite sum.

$$
u(x,t)=\sum_{n=1}^\infty b_n e^{-\kappa k_n^2t}\sin(k_n x).
$$

::: example Two spatial scales
Take $L=\pi,\kappa=1$ and $f(x)=\sin x+\tfrac14\sin(3x)$. The two-mode solution is $e^{-t}\sin x+\tfrac14e^{-9t}\sin(3x)$. At $t=\log2$ the first amplitude is $1/2$ and the third is $1/2048$. The finer detail fades much faster.
```check
u_=exp(-t)*sin(x)+exp(-9*t)*sin(3*x)/4
same(diff(u_,t),diff(u_,x,2))
same([u_.subs(x,r_) for r_ in (0,pi)],[0,0])
same(exp(-9*log(2))/4,Rational(1,2048))
```
:::

## Fit a parabola with sines {#fourier}

Multiply the proposed initial expansion by $\sin(k_m x)$ and integrate. Orthogonality removes every mode except $m$, whose sine factor has squared $L^2$ norm $L/2$. This leads to the **Fourier sine coefficients**

$$
b_m=\frac2L\int_0^L f(x)\sin(k_m x)\,dx .
$$

For an infinite series, extracting coefficients and recovering the function require justification. We use the Fourier convergence theorem for a piecewise smooth periodic function. Its Fourier series converges at each point to the average of the left and right limits. Extend $f$ oddly across zero and periodically with period $2L$. For continuous piecewise smooth $f$ vanishing at both ends, this extension is continuous, and the sine series recovers $f$.

Suppose the rod was heated to the [steady profile](module_06_EN.html#boundary) $f(x)=x(\pi-x)$ before the internal source was removed. Take $L=\pi,\kappa=1$. Integrate by parts twice. The first endpoint term vanishes because $f$ is zero at each end. The second vanishes because the sine is zero there. Since $f''=-2$,

$$
\begin{aligned}
\int_0^\pi f(x)\sin(nx)\,dx
&=-\frac1{n^2}\int_0^\pi f''(x)\sin(nx)\,dx\\
&=\frac{2(1-(-1)^n)}{n^3}.
\end{aligned}
$$

The even coefficients vanish. For odd $n$, $b_n=8/(\pi n^3)$. These absolute values are summable, giving uniform convergence up to $t=0$. For $t\ge\delta>0$, differentiating once in time or twice in space introduces a factor $n^2$, dominated by the decay $e^{-n^2\delta}$. The differentiated series converge uniformly there. This validates the PDE for positive time.

::: compute How many modes are useful?
Compare the midpoint value using one, three and thirty odd modes. At time zero the exact midpoint temperature is $\pi^2/4\approx2.467401$.
```python
from math import exp, pi, sin

def midpoint(t, count):
    return sum(8*sin(k*pi/2)*exp(-k*k*t)/(pi*k**3)
               for k in range(1, 2*count, 2))

for t in (0, 0.1, 0.5, 1):
    print(t, *(round(midpoint(t, m), 6) for m in (1, 3, 30)))
```
```output
0 2.546479 2.472537 2.467395
0.1 2.30415 2.267477 2.267422
0.5 1.544518 1.54347 1.54347
1 0.936797 0.936786 0.936786
```
:::

## Check a truncation against a known profile {#truncation}

Retain the first $m$ odd modes, up to $N=2m-1$, and call the sum $S_N$. At time zero the difference from the parabola is the actual error. At positive times the rod has also lost heat, so that comparison no longer isolates truncation. Instead, bound every exponential in the tail by $e^{-(N+1)^2t}$. This also covers the even indices, whose coefficients vanish. Using the bound proved in Exercise 3 gives

$$
|u(x,t)-S_N(x,t)|\le e^{-(N+1)^2t}
\frac{8}{\pi}\sum_{n>N}\frac1{n^3}
\le \frac{4e^{-(N+1)^2t}}{\pi N^2}.
$$

::: widget name=heat-sum
At $t=0$ and $x=\pi/2$, compare one odd mode with two. Then fix two modes and advance time. Move the sensor. Which quantity stays fixed as the sensor moves?
:::

For $m=2$, $N=3$. At $t=0.5$ the bound is $4e^{-8}/(9\pi)<0.000048$ at **every** position. It bounds the analytic truncation error before rounding, even when the bound is smaller than floating-point precision. It says nothing about the precision of the input measurements.

There is a subtlety at the two initial corners. The sine terms and their second derivatives vanish at the ends, whereas the parabola has $f''=-2$ right up to the ends. If $u_t$ and $u_{xx}$ extended continuously to the corners, the fixed endpoint would give $u_t=0$ there while the PDE would give $u_t=-2$. This explains why the earlier justification of termwise differentiation kept a positive distance from time zero.
```check
same(round(10**7*4*exp(-8)/(9*pi)),475)
```

## Uniqueness by an energy estimate {#energy}

Suppose two solutions are continuous up to the initial time, have the required continuous derivatives up to the spatial boundaries for $t>0$, and share all data. Their difference $w$ solves the same homogeneous PDE with zero initial and boundary values. Define $E(t)=\tfrac12\int_0^L w^2\,dx$. For $t>0$, integration by parts gives

$$
E'(t)=\kappa\int_0^L w w_{xx}\,dx
=-\kappa\int_0^L w_x^2\,dx\le0 .
$$

Continuity gives $E(0)=0$. Since energy is nonnegative and cannot increase, it stays zero. Continuity in space now forces $w=0$ everywhere. This mathematical energy measures the squared difference between two temperature fields.

## Exercises {#exercises}

:::: exercise A time scale {#ex-7-1} ★
How does the half-life of the first mode change when the length doubles at fixed diffusivity?
::: solution
The half-life solves $e^{-\kappa(\pi/L)^2t}=1/2$, giving $L^2\log2/(\kappa\pi^2)$. Doubling $L$ quadruples it.
```check
same((2*x)**2*log(2)/(a*pi**2),4*x**2*log(2)/(a*pi**2))
```
:::
::::

:::: exercise A missing coefficient {#ex-7-2} ★★
Why does the second sine mode disappear for $f(x)=x(\pi-x)$ even before doing the integral?
::: solution
Reflection about the midpoint leaves $f$ unchanged and sends $\sin(2x)$ to $-\sin(2x)$. The integrals of their product over the two halves cancel.
```check
same(integrate(x*(pi-x)*sin(2*x),(x,0,pi)),0)
```
:::
::::

:::: exercise A guaranteed truncation bound {#ex-7-3} ★★★
For the parabola example, bound the absolute error everywhere when retaining all indices $n\le N$ with $N\ge1$, uniformly for $t\ge0$.
::: solution
Both $|\sin(nx)|$ and $e^{-n^2t}$ are at most 1. Include even indices in the upper bound. Since $s^{-3}$ decreases, the tail is at most $(8/\pi)\int_N^\infty s^{-3}\,ds=4/(\pi N^2)$. For positive times the exponential factors give a tighter bound.
```check
N_=symbols("N_",positive=True)
same(8/pi*integrate(s**-3,(s,N_,oo)),4/(pi*N_**2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which data specify the heat problem here?
- [ ] Only the two endpoint temperatures
- [x] Initial temperature profile and two endpoint conditions
- [ ] Initial velocity alone
> The PDE is first order in time and second order in space.

? What happens to a mode's decay rate if its index triples?
- [ ] It triples.
- [ ] It stays fixed.
- [x] It increases by a factor of nine.
> The decay rate is proportional to $n^2$.

? Which fact removes the boundary term in the uniqueness proof?
- [x] The difference vanishes at both ends.
- [ ] The two initial profiles are positive.
- [ ] All spatial derivatives vanish.
> The term $[w w_x]_0^L$ has a zero factor at each end.
```
