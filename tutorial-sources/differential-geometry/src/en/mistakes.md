---
title: Common mistakes
lead: When two geometric calculations disagree, first check the parameter, then the basis and finally the orientation. These examples isolate one choice at a time.
---

## Confusing acceleration with curvature {#speed}

On the unit circle $(\cos 3t,\sin 3t)$ the acceleration has magnitude nine. Speed is three and the normal component of acceleration has magnitude $v^2\kappa$. Dividing by nine gives curvature one. If speed varies, remove the tangential acceleration first. See [Module 1](module_01_EN.html#turn).

## Normalising a zero vector {#frames}

At the inflection of $(t,t^3,0)$ the derivative of the unit tangent vanishes. The [Frenet normal](module_02_EN.html#frame) is undefined there. On a straight segment the same problem occurs everywhere. The tangent itself can still exist.

## Mistaking a pole for a singularity {#pole}

At the north pole the longitude derivative vanishes. Replace that parametrisation with the graph of the upper hemisphere. The new partial derivatives are independent. To prove an actual singularity try finding three independent surface velocities, as in the [cone exercise](module_03_EN.html#ex-3-3).

## Omitting the mixed term {#mixed}

On $X=(u+v,v,0)$ the parameter velocity $(1,1)$ gives physical velocity $(2,1,0)$. Its squared speed is five. The diagonal entries of $g$ contribute three and the term $2F\dot u\dot v$ supplies the other two. Use the [full metric](module_04_EN.html#metric).

## Diagonalising the wrong matrix {#operator}

The entries of the second fundamental form depend on the scale of the grid. In general solve $\det(b-\lambda g)=0$. Only in an orthonormal tangent basis is $g$ the identity. On a sphere with the outward normal the convention $S=-Dn$ gives negative principal curvatures and positive Gaussian curvature. Compare the [skew saddle](module_05_EN.html#ex-5-2).

## Assuming every geodesic is the shortest route {#global}

Take a great-circle arc longer than a semicircle but shorter than a full turn. It has normal acceleration at unit speed. Its complementary arc between the same endpoints is shorter. Check [spherical distance](module_06_EN.html#sphere) using the principal arccosine.

## Comparing angles without a common reference {#angles}

A transported arrow stays parallel in the sense of the covariant derivative. Its components in a moving frame can change. The return angle $-2\pi\cos u$ on a latitude agrees modulo $2\pi$ with the unit cap area $2\pi(1-\cos u)$. For a [triangle](module_08_EN.html#return), keep the interior on the left for the positive sign and use radians.
