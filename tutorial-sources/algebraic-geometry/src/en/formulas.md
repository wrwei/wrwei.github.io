---
title: Formula sheet
lead: All point sets and polynomials are over the complex numbers. Check the ambient space, the ideal used and the chart before applying a formula.
---

## Ideals and points {#ideals}

For ideals $J,K$ in $R=\mathbb C[x_1,\ldots,x_n]$ and an arbitrary subset $Y\subseteq\mathbb A^n$, the [zero set rules](module_01_EN.html#topology) are

$$
\begin{aligned}
V(J+K)&=V(J)\cap V(K),\\
V(JK)&=V(J)\cup V(K),\\
Y\subseteq V(J)&\iff J\subseteq I(Y),\\
\overline Y&=V(I(Y)).
\end{aligned}
$$

Here $I(Y)$ consists of all polynomials vanishing on $Y$. By the [Nullstellensatz](module_02_EN.html#strong),

$$
\begin{aligned}
I(V(J))&=\sqrt J=\{f:\exists m\ge1,\ f^m\in J\},\\
V(J)=\varnothing&\iff 1\in J.
\end{aligned}
$$

## Coordinate rings and maps {#maps}

For $X=V(J)$ its coordinate ring is $\mathbb C[X]=R/\sqrt J$. For nonempty $X$ the following are [equivalent](module_03_EN.html#criterion).

- $X$ is irreducible.
- Any two nonempty open subsets of $X$ meet.
- $I(X)$ is a prime ideal.
- $\mathbb C[X]$ is a domain.

For morphisms $F:X\to Y$, $G:Y\to Z$ between affine varieties,

$$
\begin{aligned}
F^*:\mathbb C[Y]&\to\mathbb C[X],\quad h\mapsto h\circ F,\\
(G\circ F)^*&=F^*\circ G^*.
\end{aligned}
$$

The map $F$ is an isomorphism precisely when $F^*$ is an isomorphism of complex algebras. Its image is dense precisely when $F^*$ is injective. A fraction $a/b$ in $\mathbb C(X)=\operatorname{Frac}(\mathbb C[X])$ is regular wherever $b\ne0$. Check other presentations before ruling out extension to a point. See [Module 4](module_04_EN.html#regular).

## Tangents {#tangent}

For $p\in X\subseteq\mathbb A^n$ with $I(X)=(f_1,\ldots,f_r)$, the [Jacobian test](module_05_EN.html#first) gives

$$
\begin{aligned}
J(p)_{ij}&=\frac{\partial f_i}{\partial x_j}(p),\\
T_pX&=\ker J(p),\\
\dim T_pX&=n-\operatorname{rank}J(p).
\end{aligned}
$$

For a plane curve with reduced equation $f=0$, smoothness at $p$ means $\nabla f(p)\ne0$. At such a point the affine tangent line has equation $\nabla f(p)\cdot(x-p)=0$ using the bilinear pairing without complex conjugation.

## Projective charts and degrees {#projective}

In $W\ne0$ use coordinates $x_i=X_i/W$. For a polynomial $f$ of degree $d$,

$$
f^h(X,W)=W^d f(X/W).
$$

The [projective closure](module_07_EN.html#closure) uses the homogeneous equations $f^h=0$ for **all** $f\in I(X)$. For $C=V_+(XZ-Y^2)$, [Module 8](module_08_EN.html#count) uses

$$
\begin{aligned}
\nu([S:T])&=[S^2:ST:T^2],\\
H(S,T)&=G(S^2,ST,T^2),\\
h(s)&=H(s,1).
\end{aligned}
$$

For $G$ homogeneous of degree $d\ge1$ with $H\ne0$, finite root orders of $h$ sum to $\deg h$. The order at infinity is $2d-\deg h$. The total intersection count along $C$ is $2d$.
