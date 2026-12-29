---
title: Formula sheet
lead: Keep the object variables visible. Every composite below is read from right to left.
---

## Arrows and translations {#arrows}

For $f:A\to B$, [cancellation](module_02_EN.html#cancel) uses arrows with the following types. Juxtaposition denotes composition.

| Test | Equation |
| --- | --- |
| Monic, $u,v:X\to A$ | $fu=fv\Rightarrow u=v$ |
| Epic, $u,v:B\to X$ | $uf=vf\Rightarrow u=v$ |
| Inverse $g:B\to A$ | $gf=1_A$, $fg=1_B$ |

For functors $F,G:\mathcal C\to\mathcal D$ and $\eta:F\Rightarrow G$, [naturality](module_03_EN.html#natural) at $f:A\to B$ states

$$
G(f)\eta_A=\eta_BF(f):F(A)\to G(B).
$$

## Factorisation tests {#factor}

* [Product](module_04_EN.html#product). Given $u:X\to A,v:X\to B$, find a unique $h:X\to P$ with $ph=u,qh=v$.
* [Pullback](module_05_EN.html#pullback). For $A\xrightarrow f C\xleftarrow g B$, require $fp=gq$ and use the same test only for pairs satisfying $fu=gv$.
* [Coproduct](module_04_EN.html#coproduct). Given $u:A\to X,v:B\to X$, find a unique $h:Q\to X$ with $hi=u,hj=v$.
* [Pushout](module_05_EN.html#pushout). For $A\xleftarrow s D\xrightarrow t B$, require $is=jt$ and test only pairs with $us=vt$.

## Natural bijections {#natural}

For $H_A=\mathcal C(A,-)$ the [Yoneda bijection](module_06_EN.html#yoneda) takes $\eta:H_A\Rightarrow F$ to $\eta_A(1_A)$. The inverse sends $a\in F(A)$ to

$$
\eta^a_X(u)=F(u)(a),\qquad u:A\to X.
$$

For [adjoints](module_07_EN.html#adjunction) $L\dashv U$ with unit $\eta$ and counit $\epsilon$, the two directions of the bijection are

$$
\begin{aligned}
k:LX\to M&\longmapsto Uk\circ\eta_X,\\
a:X\to UM&\longmapsto\epsilon_M\circ La.
\end{aligned}
$$
