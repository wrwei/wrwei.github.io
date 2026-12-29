---
title: Common mistakes
lead: Before comparing matrix formulas, check which transformations act first, which side carries a velocity and how a positive rotation is defined.
---

## Testing the group equation on a generator {#tangent}

The identity belongs to $SO(3)$ and fails the skew-symmetry condition for its tangent space. Conversely, the zero matrix is a valid generator and is singular. Differentiate the [defining equations](module_01_EN.html#orthogonal) at the identity to obtain the tangent conditions.

## Combining noncommuting exponents {#commute}

In $e^{tX}e^{tY}$ the mixed term of degree two is $t^2XY$. In $e^{t(X+Y)}$ it is $t^2(XY+YX)/2$. Their difference at this order is $t^2[X,Y]/2$. Test with the [two shears](module_02_EN.html#commute) before simplifying a product.

## Swapping left and right {#left}

A left-invariant field with value $X$ at the identity has value $gX$ at $g$. Its flow multiplies on the right by $e^{tX}$. Using right-invariant fields with the same vector field convention gives the [opposite bracket](module_03_EN.html#ex-3-3).

## Extending a local conclusion to the whole group {#local}

The inverse function theorem gives a logarithm near the identity. A generator of one full turn in unit time has the same exponential as the zero generator. The uniqueness proof for [group homomorphisms](module_04_EN.html#connected) uses connectedness and products of exponentials. It does not require a global logarithm.

## Dividing by zero at a half-turn {#axis}

The axis recovery formula using $R-R^\top$ divides by $2\sin\theta$. At $\theta=\pi$ choose a nonzero column of $R+I$ instead and normalise it. At zero every axis works. See [Module 5](module_05_EN.html#axis).

## Forgetting the quaternion half-angle {#quaternion}

For a unit axis $a$, the quaternion $(\cos s,a\sin s)$ rotates by $2s$. Negating all four entries gives the same action. Negating just the vector part conjugates the quaternion and reverses the rotation. Compare the [covering proof](module_06_EN.html#cover).

## Treating the translation block as a velocity {#screw}

For pure translation the time-one displacement equals $v$. When angular velocity is nonzero and the axis misses the origin, the displacement also depends on the rotation. A half-turn around the vertical line through $(3,2,0)$ moves the origin to $(6,4,0)$ even though the axial advance is zero. Check the [screw formula](module_08_EN.html#screw).
