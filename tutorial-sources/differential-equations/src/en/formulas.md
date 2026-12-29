---
title: Formula sheet
lead: Choose the method from the equation, data and interval of interest.
---

## One unknown and one independent variable {#scalar}

**[Separable equations](module_01_EN.html#separation).** For $y'=g(t)h(y)$ with continuous $g,h$, first keep every constant solution satisfying $h(y)=0$. On any solution branch on which $h$ is nonzero,

$$
\int_{y_0}^{y(t)}\frac{du}{h(u)}=\int_{t_0}^t g(s)\,ds.
$$

**[Linear first-order equations](module_02_EN.html#factor).** For $y'+a(t)y=b(t)$ with continuous coefficients, take $M(t)=\exp(\int_{t_0}^t a(s)\,ds)$. Then

$$
y(t)=M(t)^{-1}\left(y_0+\int_{t_0}^t M(s)b(s)\,ds\right).
$$

**[Damped oscillators](module_03_EN.html#damping).** For $x''+2\gamma x'+\omega_0^2x=0$ with $\omega_0>0,\gamma\ge0$, use the roots $r_\pm=-\gamma\pm\sqrt{\gamma^2-\omega_0^2}$.

| Condition | General solution |
|---|---|
| $\gamma>\omega_0$ | $Ae^{r_+t}+Be^{r_-t}$ |
| $\gamma=\omega_0$ | $(A+Bt)e^{-\gamma t}$ |
| $\gamma<\omega_0$, $\omega_d=\sqrt{\omega_0^2-\gamma^2}$ | $e^{-\gamma t}(A\cos\omega_d t+B\sin\omega_d t)$ |

For acceleration input $f_0\cos\omega t$, $f_0,\gamma>0$, divide $f_0$ by $\sqrt{(\omega_0^2-\omega^2)^2+4\gamma^2\omega^2}$ to obtain the steady displacement amplitude.

## Systems and stability {#systems}

**[Matrix exponential](module_04_EN.html#exponential).** For $\mathbf y'=A\mathbf y+\mathbf b(t)$ with constant $A$ and continuous forcing,

$$
\mathbf y(t)=e^{At}\mathbf y(0)+\int_0^t e^{A(t-s)}\mathbf b(s)\,ds.
$$

**[Linearisation](module_05_EN.html#linearisation).** At an equilibrium of a continuously differentiable autonomous system, calculate the Jacobian $J_{ij}=\partial f_i/\partial x_j$. Strictly negative real parts for all eigenvalues imply local asymptotic stability. Any positive real part implies instability. In all other cases study the nonlinear terms.

## Space and time {#fields}

**[Fixed ends](module_06_EN.html#eigenvalues).** For $-X''=\lambda X$ on $[0,L]$ with $X(0)=X(L)=0$, set $k_n=n\pi/L$, $n=1,2,\ldots$. The eigenfunctions are $\sin(k_n x)$ with eigenvalues $k_n^2$. The sine coefficient of $f$ is

$$
a_n=\frac2L\int_0^L f(x)\sin(k_n x)\,dx.
$$

**[Heat](module_07_EN.html#fourier).** For $u_t=\kappa u_{xx}$, $\kappa>0$, multiply each initial coefficient by $e^{-\kappa k_n^2t}$.

**[Waves](module_08_EN.html#standing).** For $u_{tt}=c^2u_{xx}$, $c>0$, use $a_n\cos(ck_nt)+b_n\sin(ck_nt)/(ck_n)$ for the time coefficient, where $a_n,b_n$ are sine coefficients of initial displacement and velocity. Check convergence before differentiating an infinite series.

**[Transport](module_08_EN.html#characteristics).** On the real line with constant speed $c$, the equation $u_t+cu_x=0$ transports a differentiable profile as $u(x,t)=f(x-ct)$.
