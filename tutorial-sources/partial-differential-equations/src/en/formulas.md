---
title: Equations and estimates
lead: Match each formula with its domain, initial conditions and boundary conditions.
---

## Characteristics and jumps {#transport}

For [constant-speed transport](module_01_EN.html#characteristics) on the line with $u(x,0)=f(x)$,
$$
u_t+cu_x=s,\qquad
u(x,t)=f(x-ct)+\int_0^t s(x-c(t-\tau),\tau)\,\dd\tau.
$$
In a finite pipe, trace the characteristic backwards until it first meets the initial line or the inflow boundary. Integrate the source only from that time onwards.

For $u_t+\partial_xF(u)=0$, a [jump](module_02_EN.html#weak) of speed $s$ must satisfy $s(u_R-u_L)=F(u_R)-F(u_L)$. The Burgers flux $F(u)=u^2/2$ gives speed $(u_L+u_R)/2$ for distinct states. For a single initial step, decreasing states give a shock and increasing states a rarefaction under the convex entropy condition.

## Waves and diffusion {#modes}

On the line, for smooth initial displacement $f$ and velocity $g$ and $c>0$, the [wave solution](module_03_EN.html#dalembert) is
$$
u(x,t)=\tfrac12[f(x-ct)+f(x+ct)]+\frac1{2c}\int_{x-ct}^{x+ct}g(y)\,\dd y.
$$

With zero Dirichlet data on $[0,L]$, use $k_n=n\pi/L$ and $h_n=(2/L)\int_0^L h(x)\sin(k_nx)\,\dd x$ for $n\ge1$. The following factors multiply $\sin(k_nx)$.

| Equation | Mode amplitude |
| --- | --- |
| [Wave](module_04_EN.html#synthesis) $u_{tt}=c^2u_{xx}$ | $f_n\cos(ck_nt)+g_n\sin(ck_nt)/(ck_n)$ |
| [Heat](module_05_EN.html#series) $u_t=\kappa u_{xx}$ | $f_n e^{-\kappa k_n^2t}$ |

## Equilibrium {#equilibrium}

For continuous rim data $b$ on the unit disk, the [harmonic extension](module_06_EN.html#poisson) for $r<1$ is
$$
u(r,\theta)=\frac1{2\pi}\int_0^{2\pi}
\frac{(1-r^2)b(\phi)}{1-2r\cos(\theta-\phi)+r^2}\,\dd\phi .
$$
For $-\Delta u=f$ with zero boundary values on the unit square and $f\in L^2$, the [weak equation](module_07_EN.html#existence) is $\int\nabla u\cdot\nabla v=\int f v$ for $u\in H_0^1$ and every $v\in H_0^1$. The energy norm is $\norm u_E=\norm{\nabla u}_2$.

## Time stepping {#numerics}

The [explicit heat update](module_08_EN.html#grid) has weights $(r,1-2r,r)$, with $r=\kappa\tau/h^2$. The maximum principle holds for $0<r\le1/2$. Under this step restriction, with exact boundary values and the stated smoothness, the [grid error](module_08_EN.html#convergence) at $t_m\le T$ obeys
$$
\norm{e^m}_\infty\le\norm{e^0}_\infty+T\left(\frac\tau2\norm{u_{tt}}_\infty+
\frac{\kappa h^2}{12}\norm{u_{xxxx}}_\infty\right).
$$
