---
title: Common mistakes
lead: Check the norm, the domain and the order of the quantifiers before transferring an argument from finite dimensions.
---

## Treating a value at one point as a norm {#norms}

On $C[0,1]$ the expression $\abs{f(0)}$ assigns zero to $f(t)=t$. A [norm](module_01_EN.html#norms) must detect every nonzero vector. By contrast the integral of $\abs f$ detects a nonzero continuous function on a whole interval of positive length.

## Letting the limit leave the space {#complete}

Finite truncations of $(1/j)$ form a Cauchy sequence in $c_{00}$ with the supremum norm. The only possible limit has infinitely many nonzero coordinates. [Completeness](module_02_EN.html#complete) is the condition that keeps Cauchy limits inside.

## Turning a supremum into a maximum {#dual}

The functional on $\ell^1$ with coefficients $1-1/j$ has norm one, but every unit input produces a value strictly smaller than one in magnitude. The [dual norm](module_04_EN.html#dual) uses a supremum and may require a sequence of test inputs.

## Assuming an infinite orthonormal family spans everything {#orthogonal}

Delete $e_1$ from the coordinate basis of $\ell^2$. The remaining vectors are still orthonormal. Every coefficient of $e_1$ against them is zero. [Parseval’s identity](module_05_EN.html#bessel) for every vector requires a dense span.

## Assuming every least-squares problem has a minimiser {#projection}

A subspace can contain vectors arbitrarily close to a target while missing the target. [Projection](module_06_EN.html#projection) is guaranteed onto closed subspaces of a Hilbert space. For a bounded operator check the range before assuming a best output exists for every target.

## Confusing convergence on each vector with norm convergence {#normlimit}

The truncations $P_n$ to the first $n$ coordinates on $\ell^2$ satisfy $P_nx\to x$ for every fixed $x$. Each omitted vector $e_{n+1}$ witnesses $\norm{I-P_n}=1$. The [compactness limit theorem](module_08_EN.html#limit) needs convergence in operator norm.
