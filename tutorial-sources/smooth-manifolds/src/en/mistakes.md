---
title: Common mistakes
lead: Check the directions of maps before differentiating and the order of factors before integrating. These examples expose typical sign and domain errors.
---

## Confusing a chart with its inverse {#chart}

The chart $x$ takes a point to its coordinates. Its inverse $x^{-1}$ parametrises points. To express a map $F$ between manifolds in source coordinates $x$ and target coordinates $y$, start at a list of numbers and use $y\circ F\circ x^{-1}$. Check that the image lands in the [target chart](module_02_EN.html#maps).

## Counting equations without testing rank {#rank}

In $A^\top A=I$ the two triangular parts repeat information. Use symmetric matrices as target and test surjectivity there. A vanishing derivative for one choice of defining equations may say little about the level set, as the [crossing axes](module_03_EN.html#ex-3-3) show.

## Reversing a bracket {#bracket}

With $[X,Y]f=X(Yf)-Y(Xf)$, the coordinate expression is $DY\,X-DX\,Y$. For $X=\partial_x$ and $Y=x\partial_y$ the bracket points up. In a [four-move experiment](module_04_EN.html#sign) list the order of travel explicitly before multiplying operators.

## Treating covectors as coordinate velocities {#dual}

Changing scale to $z=2x$ doubles velocity components and halves the coefficients of one-forms. Test the pairing before and after changing coordinates. It must give the same scalar. A [pullback](module_05_EN.html#pullback) is defined even for a map with no inverse.

## Turning a local potential into a global one {#exact}

The [angular form](module_06_EN.html#angle) on the punctured plane is locally $d\theta$. Its integral around the positive unit circle is $2\pi$. The integral of a globally exact one-form around a closed path would be zero. The missing point matters to the global question.

## Using a scalar area factor for a form {#orientation}

For $(x,y)=(v,u)$ the pullback of $dx\wedge dy$ is $-du\wedge dv$. Scalar area uses the absolute determinant. A form records the orientation through the signed determinant. Check [positive charts](module_07_EN.html#integral) before integrating.

## Following both rims in the same direction {#boundary}

For an annulus with its standard planar orientation the outer circle runs counterclockwise, the inner clockwise. The outward vector at the inner rim points into the hole. Apply the [outward-first rule](module_08_EN.html#sign) at one test point on each component.
