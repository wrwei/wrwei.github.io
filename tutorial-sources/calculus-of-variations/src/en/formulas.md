---
title: Variations and boundary formulas
lead: The endpoint conditions and the admissible class determine which terms survive.
---

## First and second variations {#variations}

For $J[u]=\int_a^b F(x,u,u')\,\dd x$ let $y,p$ denote the second and third arguments of $F$. For $F$ twice continuously differentiable near the graph and $C^1$ curves and directions, the [first](module_01_EN.html#direction) and [second](module_05_EN.html#second) variations are
$$
\begin{aligned}
\delta J[u;\eta]&=\int_a^b(F_y\eta+F_p\eta')\,\dd x,\\
Q_u[\eta]&=\int_a^b(F_{yy}\eta^2+2F_{yp}\eta\eta'+F_{pp}\eta'^2)\,\dd x.
\end{aligned}
$$
For a $C^2$ stationary curve with free interior variations, the [Euler–Lagrange equation](module_02_EN.html#equation) and a first integral are
$$
\frac{\dd}{\dd x}F_p=F_y,\qquad
F_x=0\ \Longrightarrow\ F-u'F_p=C .
$$
For fixed endpoint values and no additional constraints, $Q_u\ge0$ is necessary for a minimum. Joint convexity of $F$ in $(y,p)$ makes stationarity sufficient for a global minimum.

## Boundary and integral constraints {#boundary}

The endpoint term at fixed horizontal limits is $[F_p\eta]_a^b$. With the left endpoint fixed, the [terminal rule](module_03_EN.html#boundary) depends on the right endpoint's admissible motion.

| Right endpoint | Condition at $b$ |
| --- | --- |
| Value prescribed at a fixed $b$ | $\eta(b)=0$ |
| Value free at a fixed $b$, no end cost | $F_p=0$ |
| Value free at a fixed $b$, end cost $\Psi(u(b))$ | $F_p+\Psi'(u(b))=0$ |
| Sliding on $y=g(x)$, no end cost | $F+(g'-u')F_p=0$ |

For one regular equality $G[u]=A$, use the [multiplier rule](module_04_EN.html#multiplier)
$$
\delta J[u;\eta]=\lambda\,\delta G[u;\eta],\qquad G[u]=A .
$$
On feasible paths the second-order necessary test uses the second variation of $J-\lambda G$ in tangent directions.

## Compactness and vibration {#vibration}

On $[0,1]$ every [absolutely continuous zero-endpoint function](module_06_EN.html#space) with square integrable derivative satisfies
$$
\abs{u(x)-u(y)}\le \norm{u'}_2\sqrt{\abs{x-y}},\qquad
\int_0^1u'^2\,\dd x\ge\pi^2\int_0^1u^2\,\dd x .
$$
For constant tension $T>0$ and continuous positive density the [first mode](module_07_EN.html#minimum) satisfies
$$
\omega_1^2=\lambda_1
=\min_{0\ne u\in H_0^1(0,1)}
\frac{T\int_0^1u'^2\,\dd x}{\int_0^1\rho u^2\,\dd x},
\qquad -Tu''=\lambda_1\rho u .
$$
On [nested piecewise linear spaces](module_08_EN.html#convergence) with exact integrals the discrete minima satisfy $\lambda_1\le\lambda_{h/2}\le\lambda_h$. Use $\omega_h=\sqrt{\lambda_h}$ to report an angular frequency.
