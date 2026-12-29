---
title: Formulas and hypotheses
lead: Check the domain, regularity and rank before using a derivative to make a finite prediction.
---

## Linear and quadratic approximation {#approximation}

For open domains, [differentiability](module_01_EN.html#frechet) means a linear map $A$ satisfies
$$
F(a+h)=F(a)+Ah+o(\norm h),\qquad A=DF(a).
$$
If both maps are differentiable at the relevant points, $D(G\circ F)(a)=DG(F(a))DF(a)$. For $F\in C^1$ on an open set containing the [whole segment](module_02_EN.html#segment),
$$
F(a+h)-F(a)=\int_0^1 DF(a+th)h\,\dd t .
$$
For a $C^2$ scalar function [Taylor's theorem](module_03_EN.html#taylor) gives
$$
f(a+h)=f(a)+\nabla f(a)^\top h+\tfrac12 h^\top H_f(a)h+R(h).
$$
Here $R=o(\norm h^2)$. If the Hessian is Lipschitz with constant $L$ on the segment then $\abs R\le L\norm h^3/6$.

## Local solution and curvature {#inverse}

For a $C^1$ map in equal dimensions, invertibility of $DF(a)$ gives a [local inverse](module_04_EN.html#inverse) $H$ with $DH(y)=DF(H(y))^{-1}$. For $C^1$ equations $F(x,y)=0$ with invertible $D_y F$, the [local branch](module_05_EN.html#implicit) through the given solution satisfies
$$
y=\phi(x),\qquad D\phi=-[D_yF]^{-1}D_xF .
$$
Evaluate both blocks at $(x,\phi(x))$. At a [regular constrained minimum](module_06_EN.html#curvature) of $C^2$ data $f,G$ with $G(a)=0$ and $DG(a)$ of full row rank,
$$
\nabla f(a)=DG(a)^\top\lambda,\qquad
v^\top H_{f-\lambda^\top G}(a)v\ge0\quad(v\in\ker DG(a)).
$$
Strict positivity on nonzero tangent vectors together with stationarity suffices for strict local minimality.

## Integration and the project {#volume}

For a $C^1$ [diffeomorphism](module_07_EN.html#formula) $F:U\to V$ and nonnegative Borel $g$,
$$
\int_V g(y)\,\dd y=\int_Ug(F(x))\abs{\det DF(x)}\,\dd x .
$$
For the [sensor channels](module_08_EN.html#model), the smooth upper branch requires $b^2+u-v^2/4>0$. There
$$
x=1+v/2,\qquad y=\sqrt{b^2+u-v^2/4},\qquad
\abs{\det D(F^{-1})}=\frac1{4y}.
$$
