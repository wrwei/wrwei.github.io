---
title: Formula sheet
lead: Coordinate columns describe tangent vectors, dual columns describe measurements and orientation fixes the sign of a top-form integral.
---

## Charts and differentials {#charts}

A [chart](module_01_EN.html#chart) $x:U\to x(U)$ sends manifold points to coordinates. For a transition $z=T(x)$ let $J=DT$. Component columns for a velocity $v$ and a covector $a$ transform by

$$
v_z=Jv_x,\qquad a_z=J^{-\top}a_x.
$$

For a [smooth map](module_02_EN.html#differential) $F:M\to N$ the differential has coordinate matrix $D(y\circ F\circ x^{-1})_{x(p)}$. Along a curve through $p$ at time zero,

$$
\begin{aligned}
dF_p[\gamma]&=[F\circ\gamma],\\
d(G\circ F)_p&=dG_{F(p)}\circ dF_p.
\end{aligned}
$$

When $q$ is a [regular value](module_03_EN.html#regular) with nonempty preimage $S$, we have $\dim S=\dim M-\dim N$ and $T_pS=\ker dF_p$ for $p\in S$.

## Vector fields and forms {#forms}

For [vector fields](module_04_EN.html#bracket) in coordinates, use the convention

$$
\begin{aligned}
[X,Y]f&=X(Yf)-Y(Xf),\\
[X,Y]&=DY\,X-DX\,Y.
\end{aligned}
$$

For [one-forms](module_05_EN.html#wedge), the value of $\alpha_1\wedge\cdots\wedge\alpha_k$ on $v_1,\ldots,v_k$ is $\det(\alpha_i(v_j))$. Swapping forms of degrees $k,\ell$ contributes $(-1)^{k\ell}$. To evaluate a pullback, apply $dF_p$ to each argument and evaluate the target form on the resulting vectors.

$$
\begin{aligned}
F^*(df)&=d(f\circ F),\\
F^*(\alpha\wedge\beta)&=F^*\alpha\wedge F^*\beta,\\
(G\circ F)^*&=F^*\circ G^*.
\end{aligned}
$$

For [exterior differentiation](module_06_EN.html#definition), let $\deg\alpha=k$ and $dx^I$ be a coordinate wedge.

$$
\begin{aligned}
d(a\,dx^I)&=da\wedge dx^I,\\
d(\alpha\wedge\beta)&=d\alpha\wedge\beta+(-1)^k\alpha\wedge d\beta,\\
d^2&=0,\qquad dF^*=F^*d.
\end{aligned}
$$

## Orientation and Stokes’ theorem {#stokes}

Integrate a compactly supported top form in a [positive chart](module_07_EN.html#integral) by integrating its pulled-back coefficient. A negative parametrisation contributes an extra minus sign. For an oriented smooth $n$-manifold with boundary and smooth compactly supported $(n-1)$-form $\omega$,

$$
\int_M d\omega=\int_{\partial M}i^*\omega.
$$

Here $i$ is inclusion and the [boundary orientation](module_08_EN.html#sign) puts the outward vector first. For $n\ge2$ a positive half-space chart $x^1\le0$ induces the coordinate order $x^2,\ldots,x^n$ on the boundary. For $n=1$, give the endpoint sign $+1$ if the outward vector agrees with the orientation and $-1$ otherwise.
