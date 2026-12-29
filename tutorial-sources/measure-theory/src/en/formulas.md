---
title: Formulas and convergence tests
lead: Match the structure of the sets or functions to the appropriate limit theorem.
---

## Sets and measures {#sets}

For [measurable sets](module_02_EN.html#subadditivity) $A_n$,
$$
\mu\left(\bigcup_n A_n\right)\le\sum_n\mu(A_n).
$$
Equality holds for pairwise disjoint sets. If the series is finite, $\mu(\bigcap_N\bigcup_{n\ge N} A_n)=0$.

For $A_n\uparrow A$, $\mu(A_n)\uparrow\mu(A)$. For $A_n\downarrow A$, a finite $\mu(A_1)$ guarantees $\mu(A_n)\downarrow\mu(A)$.

For [Lebesgue measurability](module_03_EN.html#cuts) test every $T\subseteq\R$ for $m^*(T)=m^*(T\cap A)+m^*(T\setminus A)$. Every set of outer measure zero passes this test.

## Integration {#integral}

For a [nonnegative simple function](module_05_EN.html#integral) on disjoint measurable sets, $\int\sum_i a_i\mathbf1_{A_i}\,\dd\mu=\sum_i a_i\mu(A_i)$ with $0\cdot\infty=0$. For measurable real $f$ with $\int\abs f<\infty$, $\int f=\int f^+-\int f^-$ and $\abs{\int f}\le\int\abs f$.

## Choosing a convergence theorem {#limits}

All functions below are measurable.

| Hypothesis | Conclusion |
| --- | --- |
| [Monotone convergence](module_05_EN.html#mct) with $0\le f_n\uparrow f$ | $\int f_n\uparrow\int f$ |
| [Fatou](module_05_EN.html#fatou) with $f_n\ge0$ | $\int\liminf f_n\le\liminf\int f_n$ |
| [Dominated convergence](module_06_EN.html#dct) with $f_n\to f$ a.e., $\abs{f_n}\le g$ a.e., $\int g<\infty$ and $g\ge0$ | $\int\abs{f_n-f}\to0$ |

## Products and densities {#change}

On two sigma-finite spaces use [Tonelli](module_07_EN.html#tonelli) to exchange integrals for nonnegative product measurable functions. For signed functions verify $\int\abs f\,\dd(\mu\otimes\nu)<\infty$ before using Fubini.

For finite positive measures with $\nu\ll\mu$, let $h=\dd\nu/\dd\mu$. The [change of measure formula](module_08_EN.html#change) $\int f\,\dd\nu=\int fh\,\dd\mu$ holds for nonnegative measurable $f$ and for $f\in L^1(\nu)$.
