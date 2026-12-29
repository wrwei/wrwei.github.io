---
title: Formula sheet
lead: For loops, mark the base point and the order of concatenation. For homology, record the coefficient field and the simplices actually present.
---

## Maps and deformations {#maps}

A [homotopy](module_01_EN.html#homotopy) between $f,g:X\to Y$ is continuous on $X\times I$ with $H(x,0)=f(x)$ and $H(x,1)=g(x)$. For a convex target a choice is $(1-u)f(x)+ug(x)$.

For a deformation retract $A$ of $X$, with inclusion $i:A\to X$ and associated retraction $r:X\to A$, we have

$$
r\circ i=\mathrm{id}_A,\quad i\circ r\simeq\mathrm{id}_X
\quad\text{rel }A.
$$

The induced maps on fundamental groups are inverse isomorphisms at any base point in $A$.

## Fundamental groups {#loops}

[Travel first along](module_02_EN.html#product) $\alpha$, then along $\beta$. Within the fundamental group

$$
\begin{aligned}
[\alpha][\beta]&=[\alpha*\beta],\\
[\alpha]^{-1}&=[t\mapsto\alpha(1-t)],\\
f_*[\alpha]&=[f\circ\alpha].
\end{aligned}
$$

For $P(t)=e^{2\pi i t}$, the [winding number](module_03_EN.html#classification) of a loop based at $1$ is $a(1)$ for the lift satisfying $P\circ a=\alpha$ and $a(0)=0$. Under the [power covering](module_04_EN.html#cover) $z\mapsto z^m$ with a positive integer $m$, its lift closes if and only if $m$ divides that winding number.

$$
\begin{aligned}
\pi_1(S^1,1)&\cong\mathbb Z,\\
\pi_1(T^2,(1,1))&\cong\mathbb Z^2.
\end{aligned}
$$

A [torus map](module_05_EN.html#matrices) given by an integer matrix $A$ sends a winding column $w$ to $Aw$. Such a map is a homeomorphism precisely when $\det A=\pm1$.

## Finite complexes over the two-element field {#chains}

Take [ordinary chains](module_06_EN.html#chains) over $\mathbb F_2$, with $\partial_0=0$. For positive degree each basis simplex maps to the sum of all faces obtained by removing one vertex.

$$
\begin{aligned}
\partial_k\partial_{k+1}&=0,\\
Z_k&=\ker\partial_k,\\
B_k&=\operatorname{im}\partial_{k+1},\\
H_k(K;\mathbb F_2)&=Z_k/B_k.
\end{aligned}
$$

With $c_k$ the simplex count and $r_k$ the rank in degree $k$, the [dimension](module_07_EN.html#rank) and [Euler characteristic](module_08_EN.html#euler) are

$$
\begin{aligned}
\beta_k&=c_k-r_k-r_{k+1},\\
\chi(K)&=\sum_k(-1)^k\beta_k.
\end{aligned}
$$

For a graph with $c$ connected components, $\beta_0=c$ and $\beta_1=E-V+c$. For the triangulations in Module 8, $(\beta_0,\beta_1,\beta_2)$ equals $(1,0,1)$ on the sphere and $(1,2,1)$ on the torus.
