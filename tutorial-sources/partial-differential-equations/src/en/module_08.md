---
title: Finite differences and stability
part: 4
minutes: 105
needs: Modules 4 and 5, Taylor expansions and matrix equations
lead: Decide whether a numerical temperature spike comes from the rod or the time step, and prove an error bound before trusting a refinement experiment.
goals:
  - Derive explicit and implicit schemes for the heat equation
  - Locate unstable high-frequency modes and prove a discrete maximum principle
  - Combine local consistency and stability into a global error estimate
---

## A grid for a cooling rod {#grid}

Return to the homogeneous heat equation $u_t=\kappa u_{xx}$ on $[0,L]$, $\kappa>0$, with zero temperatures at both ends. Let $h=L/N$ for integer $N\ge2$, $x_j=jh$ and $t_m=m\tau$ for $\tau>0$. Write $U_j^m$ for an approximation to $u(x_j,t_m)$. Initialise $U_j^0=f(x_j)$ for compatible data and impose $U_0^m=U_N^m=0$.

Approximate the time derivative by a forward difference and space curvature by a centred second difference. At each interior node,
$$
\frac{U_j^{m+1}-U_j^m}{\tau}
=\kappa\frac{U_{j-1}^m-2U_j^m+U_{j+1}^m}{h^2}.
$$
The dimensionless ratio $r=\kappa\tau/h^2$ controls the update. Solving for the new value gives the explicit rule
$$
U_j^{m+1}=rU_{j-1}^m+(1-2r)U_j^m+rU_{j+1}^m .
$$
All three values on the right must come from the old time level. Overwriting them in a left-to-right loop would define a different scheme.

## When does an update amplify errors? {#stability}

For $0<r\le1/2$ the three weights are nonnegative and sum to one. Every new temperature lies between the smallest and largest old values including the endpoints. This **discrete maximum principle** preserves nonnegativity and gives $\norm{U^{m+1}}_\infty\le\norm{U^m}_\infty$ where the norm is the largest absolute grid value. It applies equally to differences of two computations, since the update is linear.

What if $r>1/2$? For the grid sine $v_j^{(k)}=\sin(k\pi j/N)$, $1\le k<N$, the addition formulas give $v_{j-1}^{(k)}+v_{j+1}^{(k)}=2\cos(k\pi/N)v_j^{(k)}$. Each step therefore multiplies this mode by

$$
G_k=1-4r\sin^2\left(\frac{k\pi}{2N}\right).
$$
The exact solution of Module 5 multiplies the corresponding sine by $e^{-\kappa(k\pi/L)^2\tau}$, always strictly between zero and one. A negative $G_k$ makes a discrete mode alternate signs. When $G_k<-1$ its magnitude grows at every step.

For fixed $N$, the largest allowed $k$ is $N-1$. All modes satisfy $\abs{G_k}\le1$ precisely when $r\le1/(2\cos^2(\pi/(2N)))$. These sine vectors form an orthogonal basis of the interior grid because they have distinct eigenvalues for a real symmetric update matrix. Thus this modal condition is exact for nonexpansion in the Euclidean norm. For fixed $r>1/2$ it eventually fails as $N$ grows. The simpler $r\le1/2$ works on every grid and also guarantees the maximum principle.

## Local residual and global error {#convergence}

Insert exact samples $u_j^m=u(x_j,t_m)$ into the difference equation and call the left side minus the right side $\rho_j^m$. This residual is measured per unit time. Suppose $u_{tt}$ and $u_{xxxx}$ are continuous and bounded by $M_t,M_x$ in absolute value over the closed space-time rectangle ending at $T$. Taylor's theorem gives
$$
\abs{\rho_j^m}\le\frac{\tau}{2}M_t+\frac{\kappa h^2}{12}M_x=:R
\quad(t_{m+1}\le T).
$$
Indeed the first time increment has second-order remainder bounded by $\tau^2 M_t/2$. The two spatial expansions through order three cancel both odd powers. Their two fourth-order remainders together are bounded by $2h^4M_x/24$. Divide by the corresponding step factors and use the PDE.

::: theorem A global bound for the explicit method
For $0<r\le1/2$ with exact boundary values and the regularity above, the grid error $e^m=u^m-U^m$ satisfies
$$
\norm{e^m}_\infty\le\norm{e^0}_\infty+t_m R,\qquad t_m\le T.
$$
:::

::: proof
Subtract the numerical update from the exact-sample update. Writing $A$ for the three-point averaging matrix gives $e^{m+1}=Ae^m+\tau\rho^m$. Hence $\norm{e^{m+1}}_\infty\le\norm{e^m}_\infty+\tau R$ by the maximum principle. Iterating $m$ times gives the result.
:::

With exact initial values and fixed admissible $r$, $\tau$ is proportional to $h^2$. Thus halving $h$ gives a bound four times smaller at a fixed final time, while requiring roughly four times as many steps and twice as many points per step. For nonsmooth initial profiles the derivative bounds can fail at time zero, so this proof may not predict the observed convergence rate.

## Implicit stepping {#implicit}

Evaluate the curvature at the new time instead. Backward Euler requires solving a tridiagonal system at each step,
$$
-rU_{j-1}^{m+1}+(1+2r)U_j^{m+1}-rU_{j+1}^{m+1}=U_j^m .
$$
Call the matrix $B$. At an index where $\abs{V_j}=\norm V_\infty$ for a nonzero vector with zero endpoints, the reverse triangle inequality gives
$$
\abs{(BV)_j}\ge(1+2r)\norm V_\infty-2r\norm V_\infty=\norm V_\infty .
$$
Thus $BV=0$ forces $V=0$, proving invertibility of this square matrix. Moreover $\norm{B^{-1}W}_\infty\le\norm W_\infty$ for every $r>0$. This removes the explicit step restriction for stability. A large time step can still produce a large error. On mode $k$, the factor is $1/(1+4r\sin^2(k\pi/(2N)))$, always positive.

::: compute Refine a smooth mode and stress a high mode
Take $L=\kappa=1$, $f(x)=\sin(\pi x)$ and $T=0.1$. With $r=0.4$ the step count is $N^2/4$. Then measure what would happen to a small highest-mode error after 100 steps on the grid with $N=40$.
```python
from math import pi, sin, exp, log2

previous = None
for n in (10, 20, 40, 80):
    values = [sin(pi*j/n) for j in range(n+1)]
    values[-1] = 0.0
    for step in range(n*n//4):
        values = [0.0] + [0.4*values[j-1]+0.2*values[j]+0.4*values[j+1]
                          for j in range(1,n)] + [0.0]
    error = max(abs(v-exp(-pi*pi*0.1)*sin(pi*j/n))
                for j, v in enumerate(values))
    rate = "-" if previous is None else f"{log2(previous/error):.3f}"
    print(n, f"{error:.7f}", rate)
    previous = error

for r in (0.4, 0.6):
    factor = 1-4*r*sin(39*pi/80)**2
    print(r, f"{factor:.5f}", f"{1e-10*abs(factor)**100:.3e}")
```
```output
10 0.0042941 -
20 0.0010625 2.015
40 0.0002649 2.004
80 0.0000662 2.001
0.4 -0.59753 4.328e-33
0.6 -1.39630 3.147e+04
```
The refinement rates refer to $\log_2$ of successive error ratios. The final two lines measure growth of a prescribed perturbation alone. A smooth initial profile may hide such an instability for several steps.
:::

::: widget name=heat-step
Set $r=0.53$ and select the highest mode. Before switching from $N=8$ to $N=16$, predict whether the explicit amplitude will alternate in sign and whether its magnitude will decay or grow. Each plot starts from a unit sine amplitude. Lines connect discrete time samples, and the vertical axis expands to keep all twelve steps visible.

Here $G_{N-1}=1-4r\cos^2(\pi/(2N))$. With $N=8$ the all-mode limit is about $0.51978$, so this mode already grows. At $N=16$ the limit falls to about $0.50485$. Now reduce $r$ to $0.51$ and switch grids again. The sign alternates on both, but only the finer grid amplifies the mode. Selecting $k=1$ hides that instability. An arbitrary perturbation can contain the fastest growing mode even when the intended data are smooth.
:::

## Exercises {#exercises}

:::: exercise Time step budget {#ex-8-1} ★
Take $L=2$, $\kappa=1/4$ and $N=100$. Find the largest step giving nonnegative explicit weights and the minimum number of equal steps to reach time one under this restriction.
::: solution
The grid width is $h=1/50$. We need $\tau\le h^2/(2\kappa)=1/1250$, so $1250$ equal steps suffice and fewer would violate this condition.
```check
same(Rational(2,100)**2/(2*Rational(1,4)),Rational(1,1250))
```
:::
::::

:::: exercise Dissipation and sign {#ex-8-2} ★★
Take $r=1/2$, $N=4$ and the highest grid mode. Compute its explicit and implicit factors. Does the sign change contradict the explicit maximum principle?
::: solution
With $k=3$, the explicit factor is $\cos(3\pi/4)=-\sqrt2/2$. The implicit factor is $1/(2+\sqrt2/2)$. The sine vector has both signs. A convex average of its entries may reverse the sign at a point while staying between the global extremes.
```check
zeta = 2*sin(3*pi/8)**2
same(1-zeta,-sqrt(2)/2)
same(1/(1+zeta),1/(2+sqrt(2)/2))
```
:::
::::

:::: exercise Stability with an inexact implicit solve {#ex-8-3} ★★★
Suppose $B\widetilde U^{m+1}=\widetilde U^m+d^m$ with $\norm{d^m}_\infty\le\delta$ and the same initial values as the exact implicit scheme. Bound the discrepancy by time $T$. What size of $\delta$ preserves a global $O(\tau+h^2)$ error budget?
::: solution nocheck
Apply the inverse norm bound to the difference equation. Each step increases the discrepancy by at most $\delta$, so after $m$ steps it is at most $m\delta\le T\delta/\tau$. For fixed $T$, requiring $\delta=O(\tau(\tau+h^2))$ suffices. Here $d^m$ is the residual of the algebraic system, before any division by the step length.
:::
::::

## Check yourself {#quiz}

```quiz
? Why does halving $h$ require quartering $\tau$ to preserve $r$?
- [ ] The grid has twice as many endpoints.
- [x] The second difference carries a denominator $h^2$.
- [ ] The thermal diffusivity changes.
> The ratio is $\kappa\tau/h^2$.

? Which term is added to $Ae^m$ to obtain $e^{m+1}$ in the explicit method?
- [ ] $\rho^m/\tau$
- [ ] $\rho^m$
- [x] $\tau\rho^m$
> The stated residual was defined per unit time.

? What does unconditional stability of backward Euler establish here?
- [x] The inverse update does not amplify maximum norm differences for any positive step.
- [ ] Every step is exact.
- [ ] No linear system must be solved.
> Accuracy still depends on the grid and regularity.
```
