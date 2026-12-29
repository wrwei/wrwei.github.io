---
title: Cauchy’s theorem and integral formula
part: 2
minutes: 80
needs: Modules 3–4 and elementary double integrals
lead: Knowing a holomorphic function on a circle determines its values and derivatives inside, provided it is holomorphic across the disk. See how a small circle isolates one value.
goals:
  - Check holomorphicity on the entire region used in a contour argument
  - Derive the integral formula by removing a small disk
  - Apply Cauchy’s estimates to bound derivatives and prove Liouville’s theorem
---

## When a closed integral vanishes {#theorem}

Module 4 found a nonzero integral of $1/z$ around the unit circle. The integrand is holomorphic near the circle, yet it fails at the centre. A theorem that cancels the contributions across a region must account for every point of that region.

::: theorem Cauchy’s integral theorem for a region
Let a bounded plane region $D$ have a simple piecewise smooth outer boundary and possibly finitely many holes with pairwise disjoint closures strictly inside it. Each hole has a simple piecewise smooth boundary. Orient all boundaries with the region on the left. If $f$ is holomorphic on an open neighbourhood of the closure of the region, then

$$
\int_{\partial D}f(z)\,dz=0.
$$

This sums the outer boundary counterclockwise and the inner boundaries clockwise.
:::

We give the proof when the first partial derivatives of $f=u+iv$ are continuous, using the real-variable Green theorem. The Cauchy–Goursat theorem supplies the holomorphic version without that extra assumption. We use that version as a theorem here.

::: proof
Expand $f\,dz$ using $dz=dx+i\,dy$. Its real part is $u\,dx-v\,dy$ and its imaginary part is $v\,dx+u\,dy$. Green’s theorem converts a boundary integral of $P\,dx+Q\,dy$ to the area integral of $Q_x-P_y$ with the orientations above. Thus the real part becomes the area integral of $-v_x-u_y$ and the imaginary part the integral of $u_x-v_y$. Both integrands vanish by the Cauchy–Riemann equations.
:::

For one hole this says the two boundary integrals agree if both curves are traversed counterclockwise. The integrand $f$ must be holomorphic **between** the curves and in a neighbourhood of both boundaries. It may have a singularity deeper inside the hole, as $1/z$ does in an annulus centred at zero.

## Shrink a circle to read a value {#formula}

Let $C$ be a positively oriented simple piecewise smooth closed contour and assume $f$ holomorphic on a neighbourhood of $C$ and its entire interior. For every point $a$ inside, **Cauchy’s integral formula** states

$$
f(a)=\frac1{2\pi i}\int_C\frac{f(z)}{z-a}\,dz.
$$

::: proof
Remove a small disk about $a$ with positive circular boundary $C_r$ of radius $r$. The function $f(z)/(z-a)$ is holomorphic on the remaining closed region and nearby. By the boundary theorem the integral on $C$ equals that on $C_r$ with both contours taken counterclockwise.

On $C_r$ write $f(z)=f(a)+(f(z)-f(a))$. The constant part contributes $2\pi i f(a)$ by the circle calculation in Module 4. The remaining integral has modulus at most

$$
2\pi r\,\frac{\max_{C_r}|f(z)-f(a)|}{r}.
$$

This tends to zero by continuity at $a$. The integral on $C$ is independent of $r$, so it equals $2\pi i f(a)$.
:::

## Differentiate the kernel {#derivatives}

For $a$ inside $C$ set $\delta=\min_{z\in C}|z-a|>0$. Then the difference quotients of $(z-a)^{-1}$ with respect to $a$ converge uniformly on $C$ to $(z-a)^{-2}$. Indeed the quotient is $1/((z-a-h)(z-a))$, and for $0<|h|<\delta/2$ its difference from $(z-a)^{-2}$ has modulus

$$
\frac{|h|}{|z-a-h|\,|z-a|^2}\le\frac{2|h|}{\delta^3}.
$$

This bound is independent of $z$, and $f$ is bounded on $C$. The ML estimate allows the uniform limit through the integral. Repeating on a small neighbourhood of $a$ gives derivatives of every order and

$$
f^{(n)}(a)=\frac{n!}{2\pi i}
\int_C\frac{f(z)}{(z-a)^{n+1}}\,dz.
$$

::: example Read the correct derivative
Integrate $e^z/(z-1)^3$ on the positive circle $|z|=2$. The denominator vanishes at $z=1$ inside the circle. Its exponent $3$ calls for the second derivative, divided by $2!$. The result is $2\pi i\,e/2!=\pi i e$.
```check
same(2*pi*I*diff(exp(z),z,2).subs(z,1)/factorial(2),pi*I*E)
```
:::

For $C$ the circle $|z-a|=R$ and $M=\max_C|f|$, the ML estimate gives **Cauchy’s estimate** $|f^{(n)}(a)|\le n!M/R^n$. A bounded entire function admits a common bound $M_0$ on every such circle. Let $R\to\infty$ in $|f'(a)|\le M_0/R$ to get $f'(a)=0$ at every point. Along any segment its derivative is zero by the chain rule, so the function is constant. This is **Liouville’s theorem**.

## Why nonconstant complex polynomials have roots {#algebra}

Liouville's theorem gives the **fundamental theorem of algebra**. Let $P(z)=a_nz^n+\cdots+a_0$ have degree $n\ge1$. As $|z|\to\infty$, $P(z)/z^n$ tends to $a_n\ne0$. Thus outside a sufficiently large disk $|P(z)|\ge |a_n||z|^n/2$. If $P$ had no zero, $1/P$ would be entire and would tend to zero at infinity. On the remaining closed disk it is bounded by continuity and compactness. Liouville's theorem would make it constant, with its limit forcing that constant to be zero. A reciprocal cannot be zero.

Hence $P$ has a root $a$. Dividing by $z-a$ leaves zero remainder and lowers the degree by one. Repeating yields exactly $n$ complex roots counted with multiplicity. This is the algebraic closure property used in the [Nullstellensatz](../algebraic-geometry/module_02_EN.html#field).

::: compute Reconstruct an interior value
On $z=e^{it}$ the integral formula for $f(a)$ averages $f(z)z/(z-a)$ over the angle. Approximate it for $f(z)=e^z$ and $a=1/2$.
```python
from cmath import exp
from math import pi

a = 0.5
for n in [4, 8, 16, 32]:
    points = [exp(2j*pi*k/n) for k in range(n)]
    estimate = sum(exp(z)*z/(z-a) for z in points)/n
    print(n, round(estimate.real, 8), round(abs(estimate-exp(a)), 8))
```
```output
4 1.80486927 0.156148
8 1.6552131 0.00649183
16 1.64874643 2.516e-05
32 1.64872127 0.0
```
Move $a$ closer to the boundary, for example to $0.95$. A nearby denominator can be small, so more angular samples may be needed.
:::

## Exercises {#exercises}

:::: exercise Outside the contour {#ex-5-1} ★
Integrate $1/(z-3)$ on the positive unit circle.
::: solution
The sole singularity is at $3$, outside the closed disk. The function is holomorphic on a neighbourhood of the disk, so Cauchy’s theorem gives zero.
```check
holds(Abs(3)>1)
```
:::
::::

:::: exercise A derivative from the boundary {#ex-5-2} ★★
Integrate $(z^3+2)/(z-i)^2$ on $|z|=2$ counterclockwise.
::: solution
The point $i$ is inside. Use $f(z)=z^3+2$ with $n=1$. Then $f'(i)=3i^2=-3$, so the integral is $-6\pi i$.
```check
same(2*pi*I*diff(z**3+2,z).subs(z,I),-6*pi*I)
```
:::
::::

:::: exercise Linear growth {#ex-5-3} ★★★
Suppose $f$ is entire and $|f(z)|\le 5+2|z|$. Prove $f$ is a polynomial of degree at most one.
::: solution
Fix $a$. On $|z-a|=R$, $|f(z)|\le5+2|a|+2R$. Thus $|f''(a)|\le 2(5+2|a|+2R)/R^2\to0$. Hence $f''$ vanishes everywhere. The segment argument makes $f'$ constant, say $c$. Apply it again to $f(z)-cz$ to get $f(z)=cz+d$.
```check
same(limit(2*(5+2*Abs(a)+2*r)/r**2,r,oo),0)
```
:::
::::

## Check yourself {#quiz}

```quiz

? What orientation should the inner boundary of an annular region have in the boundary theorem?
- [x] Clockwise
- [ ] Counterclockwise
- [ ] Either direction independently
> With clockwise travel on the inner boundary the annulus lies to the left.

? Which derivative goes with a denominator $(z-a)^4$?
- [ ] Second
- [x] Third
- [ ] Fourth
> The exponent is $n+1$ for derivative order $n$.

? Which hypothesis makes Liouville’s theorem applicable?
- [ ] Holomorphic and bounded on a unit disk
- [ ] Entire and bounded only on the real line
- [x] Entire and bounded on the whole plane
> One common bound must work on arbitrarily large circles.
```
