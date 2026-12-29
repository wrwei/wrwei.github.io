---
title: Glossary
lead: Follow each term to the construction or proof that uses it.
---

## Distributions {#distributions}

**[Test function](module_01_EN.html#test)**. A smooth function whose support is a compact subset of the open domain. The space is $\mathcal D(\Omega)$.

**[Distribution](module_01_EN.html#distribution)**. A linear functional on tests satisfying a finite derivative bound on each fixed compact support. The space is $\mathcal D'(\Omega)$.

**[Regular distribution](module_01_EN.html#distribution)**. Integration of tests against a locally integrable density. The Dirac mass $\delta_c$ is singular and evaluates tests at $c$.

**[Distributional derivative](module_02_EN.html#derivative)**. A derivative defined by transferring differentiation to the test with a minus sign per derivative.

**[Mollifier](module_03_EN.html#mollifier)**. A smooth compactly supported averaging weight, nonnegative and of integral one, scaled to a shrinking neighbourhood.

## Energy spaces {#energy}

**[Weak derivative](module_04_EN.html#weak)**. A locally integrable representative of a distributional derivative.

**[Sobolev space](module_04_EN.html#space)**. $W^{k,p}$ requires the function and its weak derivatives through order $k$ to be in $L^p$. We write $H^k$ when $p=2$.

**[Trace](module_05_EN.html#trace)**. A continuous way of assigning boundary data. For $H^1$ on a bounded interval it gives the endpoint values of the continuous representative.

**[Negative Sobolev space](module_06_EN.html#dual)**. Here $H^{-1}$ is the continuous dual of $H_0^1$, the closure of smooth compactly supported functions in $H^1$.

**[Coercivity](module_06_EN.html#lax)**. A positive lower bound for $a(v,v)$ proportional to the squared norm, uniform over all $v$.

## The project {#project}

**[Flux jump](module_07_EN.html#model)**. The right limit minus the left limit of the signed current. It equals the point power in the steady rod model.

**[Galerkin orthogonality](module_08_EN.html#galerkin)**. The error satisfies $a(u-u_h,v_h)=0$ for every discrete test $v_h$. For a symmetric coercive form this yields best approximation in the energy norm.

**[Hat function](module_08_EN.html#matrix)**. A continuous piecewise affine basis function taking value one at its own node and zero at all other nodes.
