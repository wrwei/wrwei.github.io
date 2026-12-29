---
title: Formula sheet
lead: Review error estimates, convergence rates and the assumptions needed to use them.
---

## Accuracy and conditioning {#accuracy}

**[Rounding](module_01_EN.html#rounding).** With $p$ significant binary digits including the leading bit, rounding to nearest gives unit roundoff $u=2^{-p}$. For a correctly rounded normal-range result without overflow, $\operatorname{fl}(z)=z(1+\delta)$ with $|\delta|\le u$.

**[Sensitivity](module_02_EN.html#conditioning).** For differentiable $f$ with $xf(x)\ne0$ the local relative condition number is $|xf'(x)/f(x)|$. It relates small relative changes in input and output to first order.

**[Linear solves](module_04_EN.html#residual).** For nonsingular $A$, $b\ne0$, $Ax=b$ and $r=b-A\hat x$, use a vector norm and its induced matrix norm.

$$
\frac{\|x-\hat x\|}{\|x\|}
\le \|A\|\|A^{-1}\|\frac{\|r\|}{\|b\|}.
$$

## Roots and interpolation {#roots}

**[Bisection](module_03_EN.html#bisection).** A continuous function with opposite signs at the endpoints of $[a,b]$ has a root. After $n$ halvings the midpoint is within $(b-a)/2^{n+1}$ of a retained root if signs are reliable.

**[Newton iteration](module_03_EN.html#newton).** Near a simple root with $|f'|\ge m>0$ and $|f''|\le M$, use $x_{j+1}=x_j-f(x_j)/f'(x_j)$. The new absolute error is at most $M/(2m)$ times the square of the old error.

**[Interpolation](module_05_EN.html#remainder).** For $n+1$ distinct nodes, exact values and $M_{n+1}=\max |f^{(n+1)}|$ on an interval containing all points,

$$
|f(x)-p_n(x)|\le
\frac{M_{n+1}}{(n+1)!}\prod_{j=0}^n |x-x_j|.
$$

## Grids and convergence {#grids}

Let $M_k$ bound the magnitude of the continuous $k$th derivative. Use uniform step size $h$. The bounds below ignore arithmetic rounding.

| Method | Error bound or stability condition |
|---|---|
| [Central difference](module_06_EN.html#differences) with sample errors at most $\eta$ | $M_3h^2/6+\eta/h$ |
| [Composite trapezoid](module_06_EN.html#quadrature) on $[a,b]$ | $(b-a)M_2h^2/12$ |
| [Composite Simpson](module_06_EN.html#simpson), even panel count | $(b-a)M_4h^4/12$ is a sufficient bound |
| [Forward Euler](module_07_EN.html#stiffness) for $y'=-\lambda y$, $\lambda>0$ | $0<h\lambda<2$ for decay |
| [Explicit heat update](module_08_EN.html#stability) with diffusivity $\kappa$ | $\kappa\tau/h^2\le1/2$ keeps weights nonnegative |

On a fixed time interval with a sufficiently smooth solution, stable small steps and negligible roundoff, the global orders are one for Euler, two for explicit midpoint and four for [classical RK4](module_07_EN.html#rk).
