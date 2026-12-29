---
title: Formula sheet
lead: All representations are finite-dimensional over the complex numbers and $G$ is finite. The inner product is linear in its first argument.
---

## Conventions and averaging {#actions}

For a left action on a finite set $X$, the associated permutation representation satisfies

$$
\rho(g)e_x=e_{gx},\qquad (\rho(g)f)(x)=f(g^{-1}x),\qquad
\chi(g)=\#\{x\in X:gx=x\}.
$$

If $P$ is any projection onto a $G$-invariant subspace $W$, an equivariant projection onto $W$ is

$$
Q=\frac1{|G|}\sum_g \rho(g)P\rho(g)^{-1}.
$$

The projection onto the fixed subspace $V^G$ is instead obtained directly by averaging the action,

$$
P_{\mathbf1}=\frac1{|G|}\sum_g\rho(g),\qquad
\dim V^G=\frac1{|G|}\sum_g\chi_V(g).
$$

## Characters and multiplicities {#character}

The character $\chi_V(g)=\operatorname{tr}\rho_V(g)$ is constant on conjugacy classes, has $\chi_V(e)=\dim V$ and satisfies $\chi_V(g^{-1})=\overline{\chi_V(g)}$. For class functions and one representative $c_C$ of each conjugacy class $C$,

$$
\langle f,h\rangle=\frac1{|G|}\sum_C |C|f(c_C)\overline{h(c_C)}.
$$

Let $U_i$ run over one representative of each irreducible type, with character $\chi_i$ and dimension $d_i$. For $V\simeq\bigoplus_i U_i^{\oplus m_i}$,

$$
m_i=\langle\chi_V,\chi_i\rangle,\qquad
\langle\chi_V,\chi_V\rangle=\sum_i m_i^2.
$$

The latter is one exactly for irreducible $V$. More generally $\langle\chi_W,\chi_V\rangle=\dim\operatorname{Hom}_G(V,W)$. A class function is a character exactly when its coefficients in the irreducible basis are nonnegative integers.

## Completeness and projections {#regular}

The [regular representation](module_05_EN.html#regular) gives $\sum_i d_i^2=|G|$ and $\chi_{\rm reg}=\sum_i d_i\chi_i$. The number of irreducible types equals the number of conjugacy classes. An [isotypic projector](module_06_EN.html#projector) and its rank are

$$
P_i=\frac{d_i}{|G|}\sum_g\overline{\chi_i(g)}\rho_V(g),\qquad
\operatorname{rank}P_i=m_i d_i.
$$

## New representations {#products}

For representations of the same group, characters add under direct sums and multiply pointwise under tensor products. For $\chi=\chi_V$ and $d=\dim V$, [the two squares](module_07_EN.html#squares) have characters

$$
\chi_{\operatorname{Sym}^2 V}(g)=\frac{\chi(g)^2+\chi(g^2)}2,\qquad
\chi_{\bigwedge^2 V}(g)=\frac{\chi(g)^2-\chi(g^2)}2.
$$

Evaluate at the identity for dimensions $d(d+1)/2$ and $d(d-1)/2$. Compare the [triangle table](module_06_EN.html#table) and [cube table](module_08_EN.html#table) when applying a sign twist.
