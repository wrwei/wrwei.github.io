---
title: Paths and contour integrals
part: 2
minutes: 60
needs: Real integration, parametrised curves and Module 3
lead: Along a path in the plane both the function value and the small step can rotate. Multiply them before adding. This detail explains why integrating around a closed circle can give a nonzero result.
goals:
  - Parametrise segments and circles with a specified direction
  - Use primitives and length bounds to evaluate or estimate integrals
  - Explain the special role of the integrand $1/z$
---

## How a path contributes {#definition}

A contour here is an oriented, piecewise continuously differentiable path $\gamma:[a,b]\to\mathbb C$. A closed contour ends where it starts. A simple closed contour visits no point twice except the common endpoint. We orient the boundary of a disk positively by walking counterclockwise, keeping the disk to our left.

Approximate each short step by $\Delta z\approx\gamma'(t)\Delta t$. The sums of $f(z)\Delta z$ lead to the following definition for a continuous $f$ on the trace.

$$
\int_\gamma f(z)\,dz
=\int_a^b f(\gamma(t))\gamma'(t)\,dt.
$$

Integrate the real and imaginary parts separately and add over smooth pieces. Increasing smooth changes of parameter preserve the integral by substitution. Reversing direction negates it, since the limits of integration reverse. If two paths join end to start, add their integrals.

A segment from $p$ to $q$ uses $\gamma(t)=p+t(q-p)$ on $[0,1]$. A circle of radius $r>0$ centred at $a$ uses $\gamma(t)=a+re^{it}$ on $[0,2\pi]$ for one positive turn. Its derivative is $ire^{it}$.

::: example Which powers survive a turn?
Let $C$ be that positively oriented circle. For an integer $m$, substitute $z-a=re^{it}$ into the integral to get

$$
\int_C (z-a)^m\,dz
=ir^{m+1}\int_0^{2\pi}e^{i(m+1)t}\,dt.
$$

For $m\ne-1$ the antiderivative of the exponential is $e^{i(m+1)t}/(i(m+1))$, with equal endpoint values. The result is zero. For $m=-1$ the exponential is constant and the answer is $2\pi i$, independent of the radius. This will select a single coefficient of a series in Module 7.
```check
for power in [-3,-2,-1,0,1,2]:
    same(integrate(I*S(2)**(power+1)*exp(I*(power+1)*t),(t,0,2*pi)),2*pi*I if power==-1 else 0)
```
:::

## When endpoints suffice {#primitives}

A **primitive** of $f$ on an open set is a holomorphic function $F$ there with $F'=f$. If $f$ is continuous and $\gamma$ lies in this set, the chain rule on each smooth piece gives $(F\circ\gamma)'=f(\gamma)\gamma'$. Apply the fundamental theorem of real calculus to both components. Contributions at internal endpoints cancel, leaving

$$
\int_\gamma f(z)\,dz=F(\gamma(b))-F(\gamma(a)).
$$

Thus every closed path in that set has integral zero. The circle calculation for $1/z$ proves there is no primitive for it on the punctured plane. On the slit plane of Module 2, however, the principal logarithm is a primitive. Every closed path confined to that smaller domain gives zero.

## Bound by length {#ml}

If $|f|\le M$ along a path of length $L$, the triangle inequality for sums, followed by the integral limit, gives the **ML estimate**

$$
\left|\int_\gamma f\,dz\right|
\le \int_a^b M|\gamma'(t)|\,dt=ML.
$$

On the upper semicircle $|z|=R>1$, the reverse triangle inequality gives $|z^2+1|\ge R^2-1$. The integral of $1/(z^2+1)$ over that arc has modulus at most $\pi R/(R^2-1)$, tending to zero. Module 8 will use precisely this estimate.

::: compute Sum actual chord steps
Approximate the unit circle integral of $1/z$ by evaluating at the start of each chord and multiplying by the complex displacement to its end.
```python
from cmath import exp
from math import pi

for n in [8, 32, 128, 512]:
    path = [exp(2j*pi*k/n) for k in range(n+1)]
    total = sum((w-z)/z for z, w in zip(path, path[1:]))
    print(n, round(total.real, 5), round(total.imag, 5))
```
```output
8 -2.34315 5.65685
32 -0.61487 6.24289
128 -0.15418 6.28066
512 -0.03855 6.28303
```
The real error shrinks and the imaginary part approaches $2\pi$. Replace the positive angle with a negative angle to test the direction rule.
:::

## Exercises {#exercises}

:::: exercise A segment by endpoints {#ex-4-1} ★
Integrate $2z$ from $1$ to $1+i$ along the straight segment. Would a curved route change the result?
::: solution
A primitive on the whole plane is $z^2$, so the answer is $(1+i)^2-1=-1+2i$. Every piecewise smooth route with these endpoints gives the same value.
```check
same(integrate(2*(1+I*t)*I,(t,0,1)),-1+2*I)
```
:::
::::

:::: exercise A non-holomorphic integrand {#ex-4-2} ★★
Integrate $\bar z$ once clockwise on $|z|=2$.
::: solution
On this circle $z\bar z=4$, so $\bar z=4/z$. The counterclockwise integral would be $8\pi i$. Reversing the direction gives $-8\pi i$.
```check
same(integrate(2*exp(I*t)*(-2*I)*exp(-I*t),(t,0,2*pi)),-8*pi*I)
```
:::
::::

:::: exercise Compare two paths {#ex-4-3} ★★★
Integrate $\bar z$ from $0$ to $1+i$ first along the diagonal, then along the broken path through $1$. Can $\bar z$ have a primitive on the whole plane?
::: solution
On the diagonal $z=(1+i)t$ the product $\bar z\,dz=2t\,dt$ gives $1$. The horizontal leg contributes $\int_0^1t\,dt=1/2$. On the vertical leg $z=1+it$, the product $(1-it)i\,dt=(t+i)\,dt$ gives $1/2+i$. The broken path gives $1+i$, different from $1$. A global primitive would force equality, so none exists.
```check
same(integrate((1-I)*t*(1+I),(t,0,1)),1)
same(integrate(t+(1-I*t)*I,(t,0,1)),1+I)
```
:::
::::

## Check yourself {#quiz}

```quiz

? Which factor accompanies $f(\gamma(t))$ in a contour integral with $dz$?
- [ ] $|\gamma'(t)|$
- [x] $\gamma'(t)$
- [ ] $\gamma(t)$
> The complex displacement includes direction.

? Which integer power has a nonzero integral around the positive unit circle centred at zero?
- [x] $z^{-1}$
- [ ] $z^{-2}$
- [ ] $z$
> The power $-1$ cancels the rotating exponential in $dz$.

? If $|f|\le3$ along a path of length five, what follows?
- [ ] The integral equals $15$
- [ ] Its modulus equals $15$
- [x] Its modulus is at most $15$
> The ML estimate allows cancellation along the path.
```
