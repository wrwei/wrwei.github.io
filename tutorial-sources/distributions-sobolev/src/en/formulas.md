---
title: Formulas and hypotheses
lead: Check the domain, the test space and the sign convention before differentiating.
---

## Local measurements {#local}

For $\phi\in C_c^\infty(\Omega)$, $f\in L^1_{\rm loc}(\Omega)$ and $c\in\Omega$, [regular distributions and point masses](module_01_EN.html#distribution) satisfy
$$
\langle T_f,\phi\rangle=\int_\Omega f\phi,\quad
\langle\delta_c,\phi\rangle=\phi(c),\quad
\langle D^\alpha T,\phi\rangle=(-1)^{\abs\alpha}\langle T,D^\alpha\phi\rangle.
$$
For piecewise $C^1$ functions on an interval with finitely many breaks and one-sided $C^1$ extensions, [each jump](module_02_EN.html#jump) contributes a signed mass.
$$
Df=f'_{\rm pw}+\sum_c(f(c+)-f(c-))\delta_c .
$$
Where a [mollifier](module_03_EN.html#mollifier) of radius $\varepsilon$ fits strictly inside the domain, $\partial_i T_\varepsilon=(\partial_i T)_\varepsilon$. For locally $L^p$ densities with $1\le p<\infty$ there is local $L^p$ convergence as $\varepsilon\downarrow0$.

## Interval estimates {#interval}

Use the [continuous representative](module_04_EN.html#representative) of $u\in H^1(0,1)$. Then
$$
u(y)-u(x)=\int_x^y u',\qquad
\abs{u(y)-u(x)}\le\sqrt{\abs{y-x}}\norm{u'}_2 .
$$
If both [traces](module_05_EN.html#zero) vanish, $u\in H_0^1(0,1)$ and
$$
\norm u_2^2\le\tfrac14\norm{u'}_2^2,\quad
\abs{u(c)}\le\sqrt{c(1-c)}\norm{u'}_2 \quad(0<c<1).
$$
The second constant is sharp by the [Green function](module_06_EN.html#green).

## Weak formulation and energy {#energy}

If $k$ is measurable, $0<\lambda\le k\le\Lambda<\infty$ almost everywhere and $L\in V^*$ for $V=H_0^1(0,1)$ with the slope norm, [Lax–Milgram](module_06_EN.html#lax) gives a unique $u\in V$ with
$$
a(u,v)=\int_0^1ku'v'=L(v)\quad(v\in V),\qquad
\norm{u'}_2\le\norm L_{V^*}/\lambda .
$$
For [one point heater](module_07_EN.html#model) of strength $P$, $q=-ku'$ jumps by $P$. The [Galerkin error](module_08_EN.html#exact) $e=u-u_h$ satisfies $a(e,e)=L(e)=P e(c)$. For piecewise constant $k$ with all seams resolved and affine elements, a heater inside an element of length $h$, conductivity $k_i$ and fractional position $\theta$ gives $a(e,e)=P^2h\theta(1-\theta)/k_i$.
