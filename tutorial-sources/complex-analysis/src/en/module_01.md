---
title: Complex numbers and geometry
part: 1
minutes: 50
needs: Algebra, coordinates and trigonometry
lead: Multiplying by a single number rotates every point of the plane through a quarter turn. Examine that operation and use it to find all the roots of a complex number.
goals:
  - Use conjugation to divide and measure distances
  - Explain multiplication as a rotation and a scaling
  - List all distinct roots using polar coordinates
---

## Arithmetic on points {#arithmetic}

Write a point $(x,y)$ as $z=x+iy$, where $x,y\in\R$ and $i^2=-1$. We say $\operatorname{Re}z=x$ and $\operatorname{Im}z=y$. Both parts are real numbers. The set of all these points is the complex plane $\mathbb C$. Add component by component. Multiply by expanding and replacing every $i^2$ by $-1$.

$$
(a+ib)(x+iy)=(ax-by)+i(bx+ay).
$$

In particular $iz=-y+ix$. Follow the point $1$ through four successive multiplications by $i$. Its orbit is $1,i,-1,-i,1$. The transformation $(x,y)\mapsto(-y,x)$ turns the whole plane counterclockwise by $90^\circ$.

The **conjugate** $\bar z=x-iy$ reflects $z$ across the real axis. The **modulus** $|z|=\sqrt{x^2+y^2}$ is its distance from zero, so $|z-w|$ measures the distance between two points. Multiplication gives $z\bar z=|z|^2$. Hence for $w\ne0$,

$$
\frac{z}{w}=\frac{z\bar w}{|w|^2}.
$$

::: example Make a denominator real
For $(3+4i)/(1-2i)$ multiply top and bottom by $1+2i$. The numerator becomes $3+10i-8=-5+10i$ and the denominator is $5$. The quotient is $-1+2i$. Its modulus $\sqrt5$ equals the ratio $5/\sqrt5$ of the original moduli.
```check
same((3+4*I)/(1-2*I),-1+2*I)
same(Abs(-1+2*I),sqrt(5))
```
:::

Two distance inequalities will control later integrals. The triangle inequality gives $|z+w|\le|z|+|w|$. Applying it to $z=(z-w)+w$ and then exchanging $z,w$ gives the reverse bound

$$
\big||z|-|w|\big|\le|z-w|.
$$

## Angles add under multiplication {#polar}

For $z\ne0$ let $r=|z|$ and choose an **argument** $\theta$, any angle measured in radians from the positive real axis to $z$. Then $z=r(\cos\theta+i\sin\theta)$. Angles differing by an integer multiple of $2\pi$ describe the same direction. Zero has no argument.

::: theorem Multiplication in polar form
The product of nonzero numbers with moduli $r,s$ and arguments $\theta,\phi$ has modulus $rs$ and an argument $\theta+\phi$.
:::

::: proof
After factoring out $rs$, the real part of the product is $\cos\theta\cos\phi-\sin\theta\sin\phi$. Its imaginary part is $\sin\theta\cos\phi+\cos\theta\sin\phi$. The angle addition identities turn these into $\cos(\theta+\phi)$ and $\sin(\theta+\phi)$. The resulting unit vector is scaled by $rs$.
:::

::: widget name=complex-turn
Follow the blue point $z$ on the unit circle and the green point $(a+ib)z$. For $a=0,b=1$ the image stays a quarter turn ahead. Try $a=b=1$ and predict the added angle and radius. The panel uses degrees, so $180^\circ$ corresponds to $\pi$ radians. What happens when both coefficients vanish?
:::

## Solve a power equation {#roots}

If $w^n=z\ne0$ for a positive integer $n$, repeated multiplication forces $|w|=r^{1/n}$ and $n\arg w=\theta+2\pi k$ for some integer $k$. Thus the distinct root angles are

$$
\phi_k=\frac{\theta+2\pi k}{n},
\qquad k=0,\ldots,n-1.
$$

Each angle works. Successive ones differ by $2\pi/n$ and the next after the list repeats the first direction. The roots form the vertices of a regular polygon for $n\ge3$. For $z=0$ there is only one distinct root, zero.

::: compute Cube roots of a negative real number
Use modulus $8$ and argument $\pi$ for $-8$. Python writes the imaginary unit as 1j.
```python
from cmath import rect
from math import pi

for k in range(3):
    w = rect(2, (pi + 2*pi*k)/3)
    print(round(w.real, 5), round(w.imag, 5), abs(w**3+8) < 1e-12)
```
```output
1.0 1.73205 True
-2.0 0.0 True
1.0 -1.73205 True
```
The real root $-2$ has two companions, $1+i\sqrt3$ and $1-i\sqrt3$. The tolerance accounts for floating-point approximations to angles.
:::

## Exercises {#exercises}

:::: exercise A circle in disguise {#ex-1-1} ★
Describe $|z-2+i|=3$ geometrically. Does $z=2+2i$ lie on it?
::: solution
The difference is $z-(2-i)$, so this is the circle of radius three centred at $(2,-1)$. Substitution gives $|3i|=3$, confirming membership.
```check
same(Abs((2+2*I)-2+I),3)
```
:::
::::

:::: exercise A high power {#ex-1-2} ★★
Compute $(1+i)^{10}$ using polar coordinates.
::: solution
The modulus becomes $(\sqrt2)^{10}=32$. The argument becomes $10\pi/4=2\pi+\pi/2$, giving $32i$.
```check
same(expand((1+I)**10),32*I)
```
:::
::::

:::: exercise A perpendicular bisector {#ex-1-3} ★★★
Describe all $z$ satisfying $|z-1|=|z-i|$ and verify your answer algebraically.
::: solution
These points have equal distance from $(1,0)$ and $(0,1)$. Their perpendicular bisector is $y=x$. Squaring the equality gives $(x-1)^2+y^2=x^2+(y-1)^2$, which reduces to $-2x+2y=0$. Both moduli are nonnegative, so squaring has introduced no extra solutions.
```check
same(expand((x-1)**2+y**2-x**2-(y-1)**2),2*(y-x))
```
:::
::::

## Check yourself {#quiz}

```quiz

? What is $\operatorname{Im}(2-3i)$?
- [ ] $-3i$
- [x] $-3$
- [ ] $3$
> The imaginary part is the real coefficient of $i$.

? Which operation reflects a point in the real axis?
- [x] $z\mapsto\bar z$
- [ ] $z\mapsto-z$
- [ ] $z\mapsto iz$
> Conjugation keeps the real coordinate and negates the imaginary coordinate.

? For $z\ne0$, what is the angular spacing between consecutive fourth roots?
- [ ] $\pi$
- [ ] $\pi/4$
- [x] $\pi/2$
> Divide one full turn by four.
```
