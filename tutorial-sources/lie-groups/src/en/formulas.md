---
title: Formula sheet
lead: Matrices act on column vectors, the right factor acts first and the Lie bracket uses left-invariant fields. Angles are in radians.
---

## Tangents and exponentials {#exp}

For a [matrix Lie group](module_01_EN.html#translations) $G$, write $\mathfrak g=T_IG$. Then $T_gG=g\mathfrak g=\mathfrak g g$. For invertible $A$ the determinant differential is $\det(A)\operatorname{tr}(A^{-1}H)$ on $H$.

| Group | Real dimension | Tangent condition at the identity |
|---|---|---|
| $GL(n,\mathbb R)$ | $n^2$ | $X$ arbitrary and real |
| $SL(n,\mathbb R)$ | $n^2-1$ | $\operatorname{tr}X=0$ |
| $O(n),SO(n)$ | $n(n-1)/2$ | $X^\top=-X$ |
| $SU(2)$ | $3$ | Pure quaternions |

The [exponential](module_02_EN.html#series) and its basic identities are

$$
\begin{aligned}
e^X&=\sum_{k=0}^\infty X^k/k!,\\
\frac{d}{dt}e^{tX}&=Xe^{tX}=e^{tX}X,\\
\det(e^X)&=e^{\operatorname{tr}X},\\
(e^X)^{-1}&=e^{-X}.
\end{aligned}
$$

For commuting $X,Y$ we have $e^Xe^Y=e^{X+Y}$. For $X\in\mathfrak g$, the flow of $g\mapsto gX$ starting at $g$ is $ge^{tX}$.

## Brackets and homomorphisms {#adjoint}

The [adjoint action](module_04_EN.html#adjoint) is conjugation on generators. For a smooth homomorphism $F$ with $L=dF_I$,

$$
\begin{aligned}
\operatorname{Ad}_g X&=gXg^{-1},\\
\operatorname{ad}_X Y&=[X,Y]=XY-YX,\\
F(e^{tX})&=e^{tLX},\\
L[X,Y]&=[LX,LY].
\end{aligned}
$$

For a smooth [left action](module_07_EN.html#rank), $\Phi_p(g)=g\cdot p$ has constant rank and $T_I G_p=\ker d(\Phi_p)_I$.

## Rotations and rigid motions {#motion}

Use $\widehat u\,v=u\times v$ so $[\widehat u,\widehat v]=\widehat{u\times v}$. For a unit axis $a$ set $K=\widehat a$. The [rotation](module_05_EN.html#rodrigues) by $\theta$ is

$$
R=I+\sin\theta\,K+(1-\cos\theta)K^2.
$$

The two [unit quaternions](module_06_EN.html#conjugate) representing it are $\pm(\cos(\theta/2),a\sin(\theta/2))$. For [rigid motions](module_08_EN.html#group) we have

$$
(R,p)(S,q)=(RS,Rq+p).
$$

For a constant generator with $\omega\ne0$ let $R(t)=e^{t\widehat\omega}$. Pitch per radian, closest axis point and the moving point are

$$
\begin{aligned}
h&=(\omega\cdot v)/\|\omega\|^2,\\
c&=(\omega\times v)/\|\omega\|^2,\\
x(t)&=c+R(t)(x_0-c)+th\omega.
\end{aligned}
$$

If $\omega=0$, use $x(t)=x_0+tv$.
