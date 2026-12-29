---
title: Diffusion on an interval
part: 3
minutes: 95
needs: Module 4, uniform convergence and integration by parts
lead: Use the same spatial modes that described a vibrating string to predict cooling in a rod, then bound the temperature without summing a single mode.
goals:
  - Reduce constant boundary temperatures to homogeneous data
  - Construct a solution for square-integrable initial temperatures
  - Prove the maximum principle and an energy decay estimate
---

## Subtract the steady profile {#steady}

Imagine a rod on $[0,L]$ with both ends held at fixed temperatures $A$ and $B$. Assume constant conductivity and heat capacity, with no sources or side losses. Heat flux is proportional to the negative temperature gradient, so conservation gives
$$
u_t=\kappa u_{xx},\qquad u(0,t)=A,\qquad u(L,t)=B,\qquad \kappa>0.
$$
The diffusivity $\kappa$ has dimensions length squared per unit time. A time-independent solution must have zero second derivative, so its graph is the line $\ell(x)=A+(B-A)x/L$. Set $v=u-\ell$ and $h=f-\ell$ for initial temperature $f$. The function $v$ satisfies the same PDE with zero endpoint values and initial profile $h$.

Differentiable time-dependent endpoint values can also be removed by subtracting their linear spatial interpolant $\ell(x,t)$. This produces a source term $-\ell_t$ in the equation for $v$. Always substitute the change of variable into the equation as well as the data.

## The sine modes decay {#series}

Write $k_n=n\pi/L$ and $h_n=(2/L)\int_0^L h(x)\sin(k_nx)\,\dd x$. A separated solution $a_n(t)\sin(k_nx)$ satisfies $a_n'=-\kappa k_n^2a_n$. The same spatial eigenvalue as in Module 4 now appears in a first-order time equation. Only the initial temperature is prescribed.

::: theorem Solution for positive time
For real $h\in L^2(0,L)$, the unique solution smooth up to the spatial endpoints at positive times and satisfying $\norm{v(\cdot,t)-h}_2\to0$ as $t\downarrow0$ is
$$
v(x,t)=\sum_{n=1}^\infty h_n e^{-\kappa k_n^2t}\sin(k_nx).
$$
The norm here uses ordinary length on $[0,L]$.
:::

::: proof
Cauchy–Schwarz gives $\abs{h_n}\le\sqrt{2/L}\norm h_2$. For $t\ge\tau>0$ every fixed derivative of a term is bounded by a constant times a power of $n$ times $e^{-\kappa n^2\pi^2\tau/L^2}$. These bounds are summable. Thus the series and all its derivative series converge uniformly there, so the sum solves the PDE term by term and vanishes at the ends.

By the sine energy identity in Module 4,
$$
\norm{v(\cdot,t)-h}_2^2
=\frac L2\sum_{n\ge1}\abs{h_n}^2(1-e^{-\kappa k_n^2t})^2\to0 .
$$
The squared coefficients are summable, and each factor in parentheses tends to zero while staying within $[0,1]$. For uniqueness, project any solution in the stated class onto each sine. Two integrations by parts have zero boundary terms since the sine and $v$ vanish at both ends. The projected coefficient therefore satisfies the same scalar equation, with its limit at zero fixed by norm convergence. Equality of all coefficients gives equality in $L^2$, then everywhere by continuity at positive times.
:::

For $h=1$ on $(0,L)$, $h_n=4/(n\pi)$ for odd $n$ and zero for even $n$. The solution instantly satisfies the zero boundary conditions, yet it cannot converge uniformly to one on the open interval as $t\downarrow0$. At every positive time points arbitrarily close to an endpoint have temperatures arbitrarily close to zero.

## A bound without a series {#maximum}

For this argument assume the solution is continuous on the **closed** rectangle $[0,L]\times[0,T]$, twice differentiable in space and differentiable in time at interior spatial points for $0<t\le T$, using the left derivative at the top. The parabolic boundary consists of the initial edge and the two sides, excluding the interior of the top edge.

::: theorem Weak maximum principle
If $w_t-\kappa w_{xx}\le0$, then the maximum of $w$ on the rectangle equals its maximum on the parabolic boundary.
:::

::: proof
Take $z=w-\varepsilon t$ with $\varepsilon>0$. Now $z_t-\kappa z_{xx}\le-\varepsilon$. At a maximum away from the parabolic boundary, $z_{xx}\le0$ and $z_t\ge0$. This includes a maximum on the top edge because the left time derivative is nonnegative there. The strict inequality rules out both cases. Thus $w(x,t)\le\max_{\mathrm{boundary}}w+\varepsilon T$. Let $\varepsilon$ decrease to zero.
:::

Apply the principle to the difference of two heat solutions and to its negative. The largest absolute difference on the entire rectangle is bounded by the largest difference in their data. This yields a stability statement in the uniform norm for solutions continuous up to all the data. The incompatible initial example above needs a different initial interpretation.

## How fast does the rod settle? {#decay}

For the homogeneous problem, integration by parts shows that the squared norm cannot increase.
$$
\frac12\frac{\dd}{\dd t}\int_0^L v^2\,\dd x
=-\kappa\int_0^L v_x^2\,\dd x.
$$
The sine expansion gives the sharp estimate $\norm{v(\cdot,t)}_2\le e^{-\kappa\pi^2t/L^2}\norm h_2$ because every $k_n^2$ is at least $\pi^2/L^2$. Equality holds for the first mode. Doubling the rod length multiplies the slowest decay time by four.

::: compute Resolve an early boundary layer
Set $L=\kappa=1$ and $h=1$ in the interior. Use the first $200$ sine frequencies. The omitted $L^2$ norm is at most $e^{-(201\pi)^2t}\norm h_2$ by the same estimate on omitted modes.
```python
from math import pi, sin, exp, fsum, sqrt

for t in (0.0001, 0.001, 0.01, 0.1):
    coeff = [(n, 4*exp(-(n*pi)**2*t)/(n*pi))
             for n in range(1, 201, 2)]
    near = fsum(a*sin(n*pi*0.02) for n, a in coeff)
    centre = fsum(a*sin(n*pi/2) for n, a in coeff)
    norm = sqrt(fsum(a*a for n, a in coeff)/2)
    print(t, f"{near:.6f}", f"{centre:.6f}", f"{norm:.6f}")
```
```output
0.0001 0.842701 1.000000 0.983913
0.001 0.345279 1.000000 0.948195
0.01 0.112463 0.999186 0.825134
0.1 0.029808 0.474487 0.335555
```
The point at $x=0.02$ cools before a comparable change is visible at $x=0.5$. The last column is the norm of the finite approximation. The norm bound alone does not certify each pointwise decimal.
:::

## Exercises {#exercises}

:::: exercise Nonzero endpoints {#ex-5-1} ★
Let $L=1$, $\kappa=2$, $A=1$, $B=3$ and $f(x)=1+2x+5\sin(\pi x)$. Find $u$ and the time for the sine amplitude to drop to $1$.
::: solution
The line $1+2x$ is steady. The first mode gives $u=1+2x+5e^{-2\pi^2t}\sin(\pi x)$, so the time is $\log(5)/(2\pi^2)$.
```check
ans = 1+2*x+5*exp(-2*pi**2*t)*sin(pi*x)
same(diff(ans,t),2*diff(ans,x,2))
same(ans.subs(x,1),3)
same(ans.subs(t,log(5)/(2*pi**2)),1+2*x+sin(pi*x))
```
:::
::::

:::: exercise A bounded source {#ex-5-2} ★★
Suppose $w_t-\kappa w_{xx}=s$ with $\abs s\le M$ and zero data on the parabolic boundary. Under the maximum principle hypotheses show $\abs{w(x,t)}\le Mt$.
::: solution nocheck
Both $w-Mt$ and $-w-Mt$ have nonpositive heat operator and nonpositive boundary values. Apply the maximum principle to each to get the upper and lower bounds.
:::
::::

:::: exercise Derive a sharp Poincaré inequality {#ex-5-3} ★★★
For a real $C^1$ function $w$ vanishing at both endpoints prove $\int_0^L w_x^2\ge(\pi/L)^2\int_0^L w^2$. Use the cosine projections of $w_x$.
::: solution nocheck
Integration by parts gives $(2/L)\int_0^L w_x\cos(k_nx)\,\dd x=k_n w_n$. Orthogonality bounds $\int w_x^2$ below by $(L/2)\sum_{n\ge1}k_n^2w_n^2$ using Bessel's inequality. Replace $k_n$ by $k_1$ and apply the sine energy identity to $w$. A multiple of $\sin(\pi x/L)$ attains equality.
:::
::::

## Check yourself {#quiz}

```quiz
? Which profile is steady with fixed temperatures $A,B$?
- [ ] A spatial constant for all $A,B$
- [ ] Any sine mode
- [x] The line joining the endpoint values
> The second spatial derivative must vanish.

? Where is the maximum controlled for a continuous heat solution?
- [x] The initial edge and spatial sides
- [ ] The final edge alone
- [ ] The initial mean alone
> These three edges form the parabolic boundary.

? Which mode decays most slowly for zero endpoint temperatures?
- [ ] A constant mode
- [x] $\sin(\pi x/L)$
- [ ] $\sin(10\pi x/L)$
> The smallest allowed eigenvalue is $(\pi/L)^2$.
```
