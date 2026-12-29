---
title: Common mistakes
lead: Test a proposed rule against these examples before relying on it.
---

## Functions and branches {#functions}

### Using the tangent alone for direction {#quadrant}

The points $1+i$ and $-1-i$ have the same ratio $y/x$, but their [arguments](module_01_EN.html#polar) differ by $\pi$ modulo $2\pi$. Check the quadrant and handle $x=0$ separately.

### Assuming the logarithm always undoes the exponential {#log}

Although $e^{\operatorname{Log}z}=z$ on the [principal branch](module_02_EN.html#branches), $\operatorname{Log}(e^{2\pi i})=0$. The logarithm chooses one imaginary part from infinitely many possibilities.

### Testing only horizontal and vertical increments {#directions}

The example in [Module 3](module_03_EN.html#ex-3-3) has zero difference quotients on the axes and a nonzero quotient on a diagonal. Use a full limit argument or verify the regularity assumptions of the Cauchy–Riemann test.

## Contours and series {#integration}

### Dropping the differential {#differential}

On $z=e^{it}$ one has $dz=ie^{it}\,dt$. Omitting this factor turns the [integral of $1/z$](module_04_EN.html#definition) into an average of rotating directions and incorrectly suggests zero.

### Checking holomorphicity only on a path {#interior}

The function $1/z$ is holomorphic near the unit circle and singular at its centre. To conclude zero by [Cauchy’s theorem](module_05_EN.html#theorem), check the whole enclosed region or include the boundaries of any holes.

### Forgetting the factorial {#factorial}

For $f(z)/(z-a)^3$ with holomorphic numerator and $a$ inside a positive simple contour, the integral is $2\pi i f''(a)/2!$ under the [integral formula’s assumptions](module_05_EN.html#derivatives). Subtract one from the exponent before taking the factorial.

### Using a distant expansion for a local residue {#local}

For $1/(z-2)$ the [outer series](module_06_EN.html#laurent) has $1/z$ coefficient one. At zero the function is holomorphic, and its local expansion has no negative powers. State the annulus first.

### Equating pole order and residue {#order}

At zero $1/z^2$ has order two and residue zero. Adding $7/z$ changes the [residue](module_07_EN.html#residue) to seven while leaving the order fixed.

### Discarding an arc without an estimate {#arc}

On a semicircle of radius $R$, a bound of order $1/R$ may only keep the integral bounded. For $1/z$ the upper arc from $R$ to $-R$ contributes $i\pi$ for every $R$. Compare the [quadratic denominator](module_08_EN.html#semicircle), where the arc integral tends to zero.
