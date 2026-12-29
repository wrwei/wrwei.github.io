---
title: Rayleigh quotients and vibration
part: 4
minutes: 105
needs: Modules 4–6, separation of variables and ordinary differential equations
lead: Predict a string’s lowest vibration frequency by minimising an energy ratio. Prove that trial shapes give upper bounds and see how a heavier right end changes the preferred shape.
goals:
  - Relate a normal mode equation to a Rayleigh quotient
  - Prove attainment and derive the eigenvalue equation from the weak form
  - Compare trial functions and use weighted orthogonality
---

## The eigenvalue is the squared angular frequency {#mode}

Take a flexible string of length one under constant tension $T>0$ with a continuous mass density satisfying $0<\rho_0\le\rho(x)\le\rho_1$. For small transverse displacements $w(x,t)$ the linear model with fixed ends is
$$
\rho(x)w_{tt}=T w_{xx},\qquad w(0,t)=w(1,t)=0.
$$
For a standing wave $w(x,t)=u(x)\cos(\omega t)$, the spatial shape satisfies
$$
-Tu''=\lambda\rho u,\qquad u(0)=u(1)=0,\qquad \lambda=\omega^2 .
$$
A nonzero solution is an eigenfunction. Multiply by $u$, integrate and use the zero endpoints. The result is the **Rayleigh quotient** evaluated at that shape,
$$
\lambda=R[u]=\frac{T\int_0^1 u'^2\,\dd x}{\int_0^1\rho u^2\,\dd x}.
$$
For any nonzero $u\in H_0^1(0,1)$ this quotient is positive and unchanged when $u$ is multiplied by a nonzero constant. We want to show its minimum is itself an eigenvalue. Merely substituting known eigenfunctions would not establish this conclusion.

## Existence and the weak equation {#minimum}

Normalise each candidate by $\int\rho u^2=1$. There are such candidates, for instance a suitable multiple of $\sin(\pi x)$. Minimising $R$ is now equivalent to minimising $T\int u'^2$ in that class. A minimising sequence has bounded derivative norms. By the compactness argument of Module 6 a subsequence converges uniformly to $u_*$ and its derivatives converge weakly to $u_*'$.

Uniform convergence and bounded density preserve the normalisation, so $u_*$ is nonzero. Weak lower semicontinuity of the derivative energy proves that the infimum is attained. Write $\lambda_1=R[u_*]$. The quotient is defined in a neighbourhood of $u_*$ along any line $u_*+t\eta$. Differentiating at its minimum gives
$$
T\int_0^1u_*'\eta'\,\dd x
=\lambda_1\int_0^1\rho u_*\eta\,\dd x
\quad\forall\,\eta\in H_0^1(0,1).
$$
The same equation follows from the regular normalisation constraint in Module 4. The direct differentiation of the quotient automatically includes the change of its denominator.

::: proof From the weak equation to a classical mode
Set $g=\lambda_1\rho u_*$, a continuous function, and $G(x)=\int_0^x g(s)\,\dd s$. Integrating the right side by parts shows $\int_0^1(Tu_*'+G)\eta'\,\dd x=0$ for every test direction. Put $v=Tu_*'+G\in L^2$ and $\bar v=\int_0^1 v$. Choose
$$
\eta(x)=\int_0^x(v(s)-\bar v)\,\dd s .
$$
This function has zero endpoint values and square integrable derivative. It gives $\int(v-\bar v)^2=0$. Thus $Tu_*'=\bar v-G$ almost everywhere. Integrating shows $u_*$ has a continuously differentiable representative with derivative $(\bar v-G)/T$, and differentiating once more yields $-Tu_*''=g$ everywhere in the interior.
:::

Every classical mode has eigenvalue equal to its quotient, and the minimiser supplies a classical mode. Therefore $\lambda_1$ is the lowest eigenvalue and every nonzero admissible trial function gives the upper bound $\lambda_1\le R[u]$. The first angular frequency is $\sqrt{\lambda_1}$.

## Uniform and nonuniform strings {#uniform}

When $\rho=\rho_c$ is constant, the ordinary equation gives sine modes $\sin(j\pi x)$ with $\lambda_j=T(j\pi)^2/\rho_c$, $j=1,2,\ldots$. In particular the lowest eigenvalue is $T\pi^2/\rho_c$. This also extends the sharp inequality of Module 5 to all $H_0^1$ functions because the quotient minimum was taken over that full space.

For general density compare the denominator with $\rho_0\int u^2$ and $\rho_1\int u^2$. The lower bound follows for all candidates and the upper one by testing the first sine,
$$
\frac{T\pi^2}{\rho_1}\le\lambda_1\le\frac{T\pi^2}{\rho_0}.
$$
Two modes $u,v$ with distinct eigenvalues are orthogonal in the weighted inner product. Test the equation for $u$ against $v$, and the equation for $v$ against $u$. Their left sides agree, so $(\lambda_u-\lambda_v)\int\rho uv=0$. The mass density is part of this orthogonality relation.

## Two trial modes for a heavier right side {#trial}

Let $T=1$ and $\rho=1+x$. Try $u_a=\sin(\pi x)+a\sin(2\pi x)$. Orthogonality of the cosines gives the slope energy. For the denominator, $\int_0^1(1+x)\sin^2(j\pi x)\,\dd x=3/4$ by reflection. Using the product-to-sum identity gives $\int_0^1 x\sin(\pi x)\sin(2\pi x)\,\dd x=-8/(9\pi^2)$. Thus
$$
R[u_a]=\frac{\pi^2(1+4a^2)/2}{3(1+a^2)/4-16a/(9\pi^2)}.
$$
A small negative $a$ increases the denominator to first order, while the numerator changes only to second order. The second sine is negative on the right half. A negative coefficient therefore moves some of the displacement towards the heavier side.

::: compute Search within a two-mode family
Search a fixed grid of coefficients. Each exact quotient gives a valid upper bound regardless of grid resolution. The displayed values are rounded estimates of those bounds.
```python
from math import pi, sqrt

def ratio(a):
    return pi**2*(1+4*a*a)/2/(0.75*(1+a*a)-16*a/(9*pi**2))

best = min((j/10000 for j in range(-5000,5001)), key=ratio)
for a in (0, -0.1, best):
    print(f"{a:.4f}", f"{ratio(a):.7f}", f"{sqrt(ratio(a)):.7f}")
```
```output
0.0000 6.5797363 2.5650997
-0.1000 6.6178086 2.5725102
-0.0398 6.5484587 2.5589956
```
The columns are $a$, the upper bound on $\lambda_1$ and the corresponding bound on angular frequency. A larger family can improve the best attainable bound. Module 8 replaces these global sine functions by local piecewise linear functions.
:::

## Exercises {#exercises}

:::: exercise A polynomial trial {#ex-7-1} ★
Take $T=\rho=1$ and $u=x(1-x)$. Find the Rayleigh bound and compare it with the exact eigenvalue.
::: solution
The numerator is $1/3$ and denominator $1/30$, so $R[u]=10$. This exceeds $\pi^2$ by about $0.1304$. The angular frequency bound is $\sqrt{10}$.
```check
profile = x*(1-x)
same(integrate(diff(profile,x)**2,(x,0,1))/integrate(profile**2,(x,0,1)),10)
holds(pi**2<10)
```
:::
::::

:::: exercise Scale the material {#ex-7-2} ★★
If the tension doubles and the density is multiplied everywhere by eight, how do the first eigenvalue and angular frequency change?
::: solution
Every admissible quotient is multiplied by $2/8=1/4$, so its minimum is multiplied by $1/4$. Taking the positive square root halves the angular frequency. The same shapes minimise both quotients.
```check
same(sqrt(Rational(2,8)),S.Half)
```
:::
::::

:::: exercise Restrict away the first mode {#ex-7-3} ★★★
For $T=\rho=1$, minimise the quotient over nonzero functions in $H_0^1$ satisfying $\int_0^1u\sin(\pi x)\,\dd x=0$. Prove the value is $4\pi^2$.
::: solution nocheck
The orthogonality condition passes to uniform limits, so the same compactness proof applies. Quotient differentiation gives the weak equation for all directions orthogonal to the first sine. For that sine itself the right side vanishes, and integration by parts makes the left side $\pi^2\int u\sin(\pi x)=0$. Decomposing an arbitrary test into these two parts gives the full weak equation. The minimiser is a classical mode other than the first. The second sine is feasible, so its eigenvalue $4\pi^2$ is the minimum.
:::
::::

## Check yourself {#quiz}

```quiz
? For a nonzero trial shape $u\in H_0^1(0,1)$, what does $R[u]$ bound from above?
- [ ] Every eigenvalue
- [ ] The mass at each point
- [x] The lowest squared angular frequency
> The minimum of the quotient is $\lambda_1=\omega_1^2$.

? Which normalisation fixes the denominator?
- [x] $\int\rho u^2=1$
- [ ] $\int u=1$
- [ ] $u(0)=1$
> The denominator is the squared mass-weighted norm.

? Which integral vanishes for two modes with distinct eigenvalues?
- [ ] $\int\rho u^2$
- [x] $\int\rho uv$
- [ ] $\int\rho (u-v)^2$
> Symmetry of the derivative energy gives weighted orthogonality.
```
