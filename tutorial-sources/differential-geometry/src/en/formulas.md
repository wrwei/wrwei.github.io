---
title: Formula sheet
lead: Start by checking regularity, speed and the choice of normal. The formulas below use dots for time derivatives and subscript $s$ for differentiation by arc length.
---

## Curves {#curves}

For a [regular curve](module_01_EN.html#speed), $v=\|\dot\gamma\|>0$ and $T=\dot\gamma/v$. Use $d/ds=(1/v)d/dt$. For a $C^2$ curve in the oriented plane, let $J(x,y)=(-y,x)$. Then

$$
T_s=kJT,\qquad
k=\frac{\dot x\ddot y-\dot y\ddot x}{v^3}.
$$

A continuous heading satisfies $\theta_s=k$. In space let $C=\dot\gamma\times\ddot\gamma$. For a $C^3$ curve with $C\ne0$ use the [Frenet equations](module_02_EN.html#equations).

$$
\begin{aligned}
\kappa&=\|C\|/v^3,\quad \tau=\frac{C\cdot\dddot\gamma}{\|C\|^2},\\
T_s&=\kappa N,\quad B=T\times N,\\
N_s&=-\kappa T+\tau B,\quad B_s=-\tau N.
\end{aligned}
$$

## Surface measurements {#surface}

On a [regular patch](module_03_EN.html#patch) put $A=(X_u,X_v)$ and choose one of the normals $\pm(X_u\times X_v)/\|X_u\times X_v\|$. Denote it by $n$. The matrices of the two fundamental forms are

$$
g=A^\top A,\qquad b_{ij}=n\cdot X_{ij}.
$$

For a coordinate column $c\ne0$, the length of the corresponding tangent vector is $\sqrt{c^\top g c}$ and its [normal curvature](module_05_EN.html#shape) is $c^\top b c/(c^\top g c)$. The [area element](module_04_EN.html#coordinates) is $\sqrt{\det g}\,du\,dv$.

With $S=-Dn$ the shape matrix is $M=g^{-1}b$. Its eigenvalues are the principal curvatures. Gaussian and mean curvature are

$$
K=\det M,\qquad H=\tfrac12\operatorname{tr}M.
$$

## Moving along a surface {#motion}

The tangent projection is $P(w)=w-(w\cdot n)n$. [Geodesics](module_06_EN.html#condition) satisfy $P(\ddot\gamma)=0$ with affine parameter. A [parallel field](module_07_EN.html#parallel) satisfies $P(\dot V)=0$ and stays tangent if transported by $\dot V=-(V\cdot\dot n)n$ from a tangent initial vector.

## Sphere of radius $R$ {#sphere}

With centre zero and colatitude $u$, the parallel length is $2\pi R\sin u$, the north cap area is $2\pi R^2(1-\cos u)$ and $K=1/R^2$. The shortest length from $p$ to $q$ is $R\arccos(p\cdot q/R^2)$.

For a convex [spherical triangle](module_08_EN.html#triangle) with short great-circle sides, the excess $A+B+C-\pi$ equals area divided by $R^2$. It also gives the parallel transport angle modulo $2\pi$ for the positive boundary orientation.
