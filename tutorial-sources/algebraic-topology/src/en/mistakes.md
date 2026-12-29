---
title: Common mistakes
lead: A proposed deformation, lift or filling can be checked against its defining equations. Each example below singles out a condition that is easy to overlook.
---

## Losing the target during a deformation {#target}

The straight contraction $H(x,u)=(1-u)x$ of a unit circle to zero leaves the circle immediately. As a homotopy into the disk it works. As a homotopy into the circle it fails. Include the target when stating a [homotopy](module_01_EN.html#homotopy).

## Multiplying parametrised loops literally {#classes}

Let $\alpha,\beta,\gamma$ be loops at the same base point. At $t=1/4$, $(\alpha*\beta)*\gamma$ has just finished $\alpha$, while $\alpha*(\beta*\gamma)$ is at $\alpha(1/2)$. These positions differ if $\alpha$ is away from the base point halfway through its trip. A change of time gives the required fixed-endpoint homotopy. The associative law in [Module 2](module_02_EN.html#laws) is a law of classes.

## Counting only the principal angle {#angle}

A loop that makes one full counterclockwise turn returns to the same principal angle. Its [lift](module_03_EN.html#lift) gains one turn. Follow the angle continuously along the path and check that each subdivision lies in a valid angle chart.

## Assuming a lifted loop must close {#covering}

For the square map on the unit circle, one turn starting at $1$ lifts from $1$ to $-1$. Both endpoints lie in the same fibre. Check the [image subgroup](module_04_EN.html#image) to decide whether they coincide.

## Inferring a homeomorphism from an isomorphism {#maps}

A circle and a punctured plane have isomorphic fundamental groups. Only the circle is compact. Even a continuous map inducing an isomorphism can collapse part of a space. See the [torus counterexample](module_05_EN.html#ex-5-3).

## Filling every visible triangle {#faces}

A three-edge loop can occur in a complex with no two-simplices. Check the list of maximal simplices before declaring the loop a boundary. Even when a region has a missing tile its rim might bound a sum of other faces, as in the [punctured torus calculation](module_08_EN.html#ex-8-2).

## Using real rank for a binary matrix {#rank}

The triangle's unsigned vertex-edge matrix in [Module 6](module_06_EN.html#chains) has determinant $-2$ over the reals. Modulo two its three columns sum to zero while any two are independent. Its binary rank is two. Use the same field for the boundary maps, their ranks and the homology quotient.
