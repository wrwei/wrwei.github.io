---
title: Formulas and theorem hypotheses
lead: Before applying a bound, identify the norm and check which spaces need to be complete.
---

## Norms and iteration {#norms}

For any [norm](module_01_EN.html#norms), $\abs{\norm x-\norm y}\le\norm{x-y}$. Two norms $p,q$ are equivalent if $c\,p(x)\le q(x)\le C\,p(x)$ for fixed $0<c\le C<\infty$ and all $x$.

For a [contraction](module_02_EN.html#contraction) with factor $0<q<1$ mapping a nonempty closed subset of a Banach space into itself, the iterates $x_{n+1}=Tx_n$ converge to the unique fixed point $p$ and satisfy
$$
\norm{x_n-p}\le\frac{\norm{x_{n+1}-x_n}}{1-q}
\le\frac{q^n\norm{x_1-x_0}}{1-q}.
$$

## Operators and duality {#operators}

For [bounded linear maps](module_03_EN.html#bounded), $\norm T=\sup_{\norm x\le1}\norm{Tx}$ and $\norm{ST}\le\norm S\norm T$ for compatible spaces. On a Banach space, $q=\norm A<1$ implies
$$
(I-A)^{-1}=\sum_{k\ge0}A^k,\qquad
\norm{(I-A)^{-1}}\le(1-q)^{-1}.
$$

[Hahn–Banach](module_04_EN.html#extension) extends a bounded real linear functional from a subspace without changing its norm. It gives $\norm x=\sup_{\norm F\le1}\abs{F(x)}$ over $F\in X^*$.

## Hilbert geometry {#geometry}

For an [orthonormal sequence](module_05_EN.html#bessel), $\sum_j\abs{\langle x,e_j\rangle}^2\le\norm x^2$, with equality for every $x$ if its span is dense. A [closed subspace](module_06_EN.html#projection) $M$ of a Hilbert space has a nearest-point map satisfying $x-P_Mx\perp M$ and $\norm{P_M}\le1$.

On a real Hilbert space each bounded linear functional has the form $F(x)=\langle x,y\rangle$ with $\norm F=\norm y$. The adjoint satisfies $\langle Ax,y\rangle=\langle x,A^*y\rangle$. A least-squares solution satisfies $A^*Ax=A^*b$.

## Completeness and approximation {#theorems}

| Result | Hypotheses and conclusion |
| --- | --- |
| [Uniform boundedness](module_07_EN.html#ubp) | On a Banach domain a pointwise bounded family of bounded linear operators is bounded in operator norm. |
| [Open mapping](module_07_EN.html#open) | A bounded linear surjection between Banach spaces maps open sets to open sets. |
| [Closed graph](module_07_EN.html#closedgraph) | An everywhere-defined linear map between Banach spaces with closed graph is bounded. |
| [Finite-rank approximation](module_08_EN.html#approximation) | For a Hilbert target, compactness is equivalent to approximation by bounded finite-rank maps in operator norm. |
