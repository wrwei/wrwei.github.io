---
title: Optimality tests and bounds
lead: Check the direction of the bound, the domain and the assumptions before using any formula.
---

## Geometry {#geometry}

- [Projection](module_01_EN.html#projection) onto a nonempty closed convex set $C$ in Euclidean space has $p=P_C(a)$ exactly when $p\in C$ and $(a-p)^\top(z-p)\le0$ for every $z\in C$.
- [Subgradients](module_02_EN.html#support) satisfy $f(y)\ge f(x)+g^\top(y-x)$ for every $y$ in the domain. The condition $0\in\partial f(x)$ is equivalent to global minimality.
- A [weighted median](module_02_EN.html#median) leaves at most half the weight strictly on either side. It minimises $\sum_i w_i|x-a_i|$ for $w_i>0$.

## Constraints {#constraints}

For [linear maximisation](module_03_EN.html#dual) with $Az\le b$ and $z\ge0$, take $p\ge0$ and $A^\top p\ge c$. The gap is

$$
b^\top p-c^\top z=p^\top(b-Az)+z^\top(A^\top p-c)\ge0.
$$

For an [equality-constrained quadratic](module_04_EN.html#nullspace), write the objective as $x^\top Qx/2+c^\top x$ with symmetric $Q$ and the constraints as $Ax=b$. Take a feasible $x_0$ and a basis matrix $Z$ for $\ker A$. If $Z^\top QZ$ is positive definite, solve $Z^\top QZt=-Z^\top(Qx_0+c)$ and use $x_*=x_0+Zt$.

For [convex minimisation](module_05_EN.html#kkt) with differentiable convex $f,g_i$, inequalities $g_i(x)\le0$ and affine equalities $Ax=b$, check feasibility, $\lambda_i\ge0$, $\lambda_i g_i(x)=0$ and $\nabla f+\sum_i\lambda_i\nabla g_i+A^\top\nu=0$. These suffice for optimality.

## Applications {#applications}

- [Conjugacy](module_06_EN.html#definition) gives $f^*(s)=\sup_x(s^\top x-f(x))$ and $f(x)+f^*(s)\ge s^\top x$. Equality means $s\in\partial f(x)$.
- [Log-sum-exp](module_06_EN.html#entropy) for $\tau>0$ satisfies $\max_i s_i\le \tau\log\sum_i e^{s_i/\tau}\le\max_i s_i+\tau\log m$ for $m$ scores.
- [Lasso](module_07_EN.html#dual) with loss $\|Ax-b\|^2/2$ and penalty $\lambda\|x\|_1$ has lower bound $b^\top u-\|u\|^2/2$ whenever $\|A^\top u\|_\infty\le\lambda$.
- [Transport](module_08_EN.html#potentials) with fixed stocks $r$ and orders $d$ costs at least $r^\top u+d^\top v$ if $u_i+v_j\le c_{ij}$ on every route.
