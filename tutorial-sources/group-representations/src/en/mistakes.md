---
title: Common mistakes
lead: Most incorrect decompositions can be caught by checking the action convention, a dimension or a weighted inner product.
---

## Moving a reading in the wrong direction {#direction}

For $r=(0\ 1\ 2)$ the old reading at 0 moves to position 1. The new reading at 0 came from position 2. Thus the [basis and coordinate formulas](module_01_EN.html#action) are $\rho(r)e_x=e_{rx}$ and $(\rho(r)v)_x=v_{r^{-1}x}$. Using the forward action for both reverses the product law on functions for noncommuting permutations.

## Confusing invariant and fixed {#fixed}

The [sum-zero plane](module_02_EN.html#standard) is invariant under every symmetry of the triangle. A vector such as $(1,-1,0)$ moves inside that plane. Indeed the only vector of this plane fixed by every motion is zero, since fixed vectors have equal coordinates.

## Applying Schur to the whole space {#schur}

The all-ones matrix $J$ commutes with every permutation matrix on three letters and is nonscalar. This is consistent with [Schur’s lemma](module_03_EN.html#schur). The space splits into the constant line, where $J$ acts by 3, and the sum-zero plane, where it acts by zero. For two copies of the same irreducible even the off-diagonal blocks can carry nonzero intertwiners.

## Dropping the conjugate or the class size {#weights}

On a cyclic group of order four the row $(1,i,-1,-i)$ has squared norm one, although the sum of its squared values is zero. Conjugate the second factor. In the [triangle table](module_06_EN.html#table), weight the identity, reflection and rotation columns by $1,3,2$ and divide by 6. An unweighted average gives the trivial and sign rows a spurious nonzero inner product.

## Treating every class function as a character {#coefficients}

For the group of order two the class function $(1,3)$ has coefficients $2,-1$ in the basis of trivial and sign characters. A negative multiplicity is impossible. Check [nonnegative integrality](module_05_EN.html#positive) of every coefficient even if the value at the identity is a positive integer.

## Counting copies using the rank alone {#rank}

If an irreducible of dimension three occurs twice, its [isotypic projector](module_06_EN.html#projector) has rank six. Divide that rank by the irreducible dimension to get the multiplicity. In the regular representation multiplicity equals dimension, so each type contributes its dimension squared.

## Squaring a trace instead of a group element {#square}

For a reflection $s$ in the standard triangle representation, $\chi(s)^2=0$ but $\chi(s^2)=\chi(e)=2$. Both values enter [the square formulas](module_07_EN.html#squares). Use the cycle type of the squared permutation to locate the second value.

## Counting fixed diagonals as fixed vertices {#diagonal}

A transposition of the four body diagonals fixes two diagonals as lines. In the associated cube rotation the common sign is negative, so both endpoints on each fixed diagonal exchange places. No vertex is fixed. Use [the signed action](module_08_EN.html#cube) before doubling the diagonal count.
