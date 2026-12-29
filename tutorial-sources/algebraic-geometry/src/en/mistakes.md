---
title: Common mistakes
lead: When an equation and a picture disagree, check the ideal, the domain of the chosen map and the chart in which the picture was drawn.
---

## Simultaneous equations or a product? {#sets}

**Writing both equations means intersection.** A point of $V(x,y)$ satisfies $x=y=0$. A point of $V(xy)$ only needs one zero coordinate. Passing from a sum of ideals to a product can turn one point into two whole lines. See [zero sets](module_01_EN.html#topology).

**Taking points can erase powers.** Both $y^2$ and $y$ define the same line. Its coordinate ring uses the ideal $(y)$, and its tangent space is given by $v_y=0$. Using only the derivative of $y^2$ gives a zero row and loses that constraint. See [the radical](module_02_EN.html#radical) and [first-order equations](module_05_EN.html#first).

**Irreducible components may meet.** The two axes share the origin. It is a closed irreducible subset contained in larger irreducible subsets, so listing it separately would violate maximality. See [component decomposition](module_03_EN.html#components).

## Does the inverse work near every point? {#inverse}

**A bijection can fail to preserve regular functions.** On the cusp $y^2=x^3$, the parameter $y/x$ works where $x\ne0$. A regular extension to the origin would give $a(t^2,t^3)=t b(t^2,t^3)$ with $b(0,0)\ne0$. Comparing the coefficient of $t$ rules this out. Merely observing a zero denominator in one expression would be insufficient. For example $x^2/x$ extends by the polynomial $x$. See [the cusp inverse](module_04_EN.html#birational).

**The tangent space can be larger than the tangent cone.** At the cusp's origin the linearised equation is zero. The lowest nonzero part is $y^2$, recording a repeated horizontal direction. These answer different questions about the same singular point. See [tangent cones](module_05_EN.html#cone).

## What has the chart hidden? {#charts}

**Homogenising generators can add extra points.** The affine ideal $(x,y-x^2)$ contains $y$. The equations $X=0,YZ-X^2=0$ allow $[0:1:0]$, but $Y=0$ excludes it. A consequence lost by introducing a factor of $Z$ can matter precisely at infinity. See [the twisted cubic](module_07_EN.html#twisted).

**Count the root at infinity.** On $[S^2:ST:T^2]$ a nonzero quartic restriction of affine degree three leaves order one at $[1:0]$. If the restriction vanishes identically, the entire conic lies on the equation and the finite count theorem no longer applies. See [the intersection project](module_08_EN.html#project).
