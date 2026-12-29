---
title: Formulas and normalisations
lead: Start by identifying the domain, the measure and the exponential sign.
---

## A circle of circumference two pi {#circle}

Use $\dd m(x)=\dd x/(2\pi)$ over one complete period. The [coefficient](module_01_EN.html#coefficients) and [partial sum](module_02_EN.html#kernel) are
$$
c_k(f)=\int_{\mathbb T}f(x)e^{-ikx}\,\dd m(x),\quad
S_Nf=\sum_{\abs k\le N}c_k(f)e^{ikx}.
$$
For $f\in L^2$, [Parseval](module_04_EN.html#parseval) gives $\norm{f-S_Nf}_2^2=\sum_{\abs k>N}\abs{c_k(f)}^2$. For real-valued $f$ and $k>0$, the sine and cosine coefficients are $-2\operatorname{Im}c_k$ and $2\operatorname{Re}c_k$ respectively.

## Multipliers and kernels {#weights}

Each row multiplies the original $k$th coefficient by the indicated weight. The kernel has this weight as its own Fourier coefficient.

| Operation | Weight | Condition |
| --- | --- | --- |
| [Partial sum](module_02_EN.html#projection) | $\mathbf1_{\{\abs k\le N\}}$ | $N\ge0$ |
| [Fejér mean](module_03_EN.html#fejer) | $\max(1-\abs k/N,0)$ | $N\ge1$ |
| [Heat flow](module_08_EN.html#kernel) | $e^{-\kappa k^2t}$ | $\kappa,t>0$ |

## The real line {#line}

For $f,\widehat f\in L^1(\R)$ use the [angular-frequency transform](module_05_EN.html#convention) and [inversion](module_06_EN.html#inversion) at a continuity point $t$.
$$
\widehat f(\xi)=\int_\R f(t)e^{-i\xi t}\,\dd t,\qquad
f(t)=\frac1{2\pi}\int_\R\widehat f(\xi)e^{i\xi t}\,\dd\xi.
$$
For integrable inputs $\widehat{f*g}=\widehat f\,\widehat g$. On $L^2$ the [extended transform](module_06_EN.html#plancherel) satisfies $\norm{\widehat f}_2^2=2\pi\norm f_2^2$. For $a,s>0$,
$$
\mathbf1_{[-a,a]}\ \longmapsto\ 2a\operatorname{sinc}(a\xi),\qquad
\frac{e^{-t^2/(2s^2)}}{s\sqrt{2\pi}}\ \longmapsto\ e^{-s^2\xi^2/2}.
$$

## Grids {#discrete}

For an [inverse integral](module_07_EN.html#sampling) with square-integrable spectrum supported in $[-B,B]$, let $\Delta=\pi/B$ and $\operatorname{sinc}(v)=\sin(v)/v$ with value one at zero. Then
$$
u(t)=\sum_{k\in\Z}u(k\Delta)\operatorname{sinc}(B(t-k\Delta)).
$$
For a [finite record](module_07_EN.html#dft) use
$$
X_r=\sum_{j=0}^{N-1}x_j e^{-2\pi irj/N},\quad
x_j=\frac1N\sum_{r=0}^{N-1}X_r e^{2\pi irj/N},\quad
\sum_j\abs{x_j}^2=\frac1N\sum_r\abs{X_r}^2 .
$$
