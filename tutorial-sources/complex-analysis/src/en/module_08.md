---
title: Contour methods for real integrals
part: 3
minutes: 80
needs: Improper integrals and Modules 4–7
lead: A real integral is only part of a closed contour. The extra arc has to be estimated before residues can give the answer. A periodic integral takes a different route around the unit circle.
goals:
  - Separate the real segment, closing arc and enclosed poles
  - Choose a half-plane using the sign of a frequency
  - Convert trigonometric integrals to unit-circle residues
---

## Close a line with an arc {#semicircle}

Consider $\int_{-\infty}^\infty dx/(x^2+1)$. For $|x|\ge1$ the integrand is bounded above by $1/x^2$, so both improper tails converge. This matters because our contours will first produce symmetric truncations $[-R,R]$. A symmetric limit alone can exist when the separate tails diverge.

Take $R>1$ and integrate $f(z)=1/(z^2+1)$ from $-R$ to $R$ along the real axis. Return from $R$ to $-R$ on the upper semicircle $A_R$, with $z=Re^{it}$ and $0\le t\le\pi$. This is a positively oriented contour. Of the two simple poles $i,-i$ only $i$ lies inside, with residue $1/(2i)$. The residue theorem gives

$$
\int_{-R}^{R}\frac{dx}{x^2+1}
+\int_{A_R} f(z)\,dz=\pi.
$$

On $A_R$, the reverse triangle inequality gives $|z^2+1|\ge R^2-1$. The arc length is $\pi R$, so the arc integral has modulus at most $\pi R/(R^2-1)\to0$. We can now pass to the limit and obtain $\pi$ for the original integral. As a check, the ordinary antiderivative $\arctan x$ gives the same answer.

::: example An oscillating numerator
For real $b$ evaluate

$$
I(b)=\int_{-\infty}^{\infty}
\frac{\cos(bx)}{x^2+1}\,dx.
$$

On the real axis, $|e^{ibx}|=1$. Both tails of the exponential integral therefore converge absolutely by the same comparison with $1/x^2$. Start with $b\ge0$. Use $e^{ibz}/(z^2+1)$ and take the real part at the end. On the upper semicircle, $|e^{ibz}|=e^{-b\operatorname{Im}z}\le1$, so the same arc estimate holds. The residue at $i$ is $e^{-b}/(2i)$, making the integral $\pi e^{-b}$. The real integral is even in $b$, giving $I(b)=\pi e^{-|b|}$ for every real $b$.

For $b<0$ one can also close the exponential integral below. The arc now goes clockwise. Its enclosed pole $-i$ has residue $e^b/(-2i)$ and the multiplier is $-2\pi i$, giving $\pi e^b$. For $b\ne0$, closing above with $\cos(bz)$ directly would lose the bound because one of its two exponentials grows.
```check
same(2*pi*I*residue(exp(I*b*z)/(z**2+1),z,I),pi*exp(-b))
same(-2*pi*I*residue(exp(I*b*z)/(z**2+1),z,-I),pi*exp(b))
same(limit(pi*r/(r**2-1),r,oo),0)
```
:::

## A period is already a closed path {#periodic}

For a trigonometric integral over $0\le t\le2\pi$, set $z=e^{it}$. The unit circle is traversed once counterclockwise, and

$$
\cos t=\frac{z+z^{-1}}2,\qquad
dt=\frac{dz}{iz}.
$$

Take $J=\int_0^{2\pi}dt/(2+\cos t)$. The real denominator stays at least one. Substitution yields

$$
J=\frac2i\int_{|z|=1}
\frac{dz}{z^2+4z+1}.
$$

The roots are $-2\pm\sqrt3$. Only $a=-2+\sqrt3$ lies inside the unit circle. At $a$ the derivative of the denominator equals $2a+4=2\sqrt3$. Thus $J=(2/i)(2\pi i)/(2\sqrt3)=2\pi/\sqrt3$. The answer lies between $2\pi/3$ and $2\pi$, the bounds from the minimum and maximum of the original integrand.

## Know what limit was taken {#limits}

The **Cauchy principal value at infinity** takes the symmetric limit as $R\to\infty$. For the odd function $x/(1+x^2)$ every symmetric integral is zero, while $\int_0^R x/(1+x^2)\,dx=\tfrac12\ln(1+R^2)$ diverges. Hence the ordinary two-sided improper integral fails to exist. A pole directly on the real axis also requires separate treatment and is outside our semicircle argument.

::: compute Check the periodic integral by sampling
Average equally spaced function values and multiply by the period. Count the starting point once.
```python
from math import cos, pi, sqrt

exact = 2*pi/sqrt(3)
for n in (4, 8, 16, 32):
    values = [1/(2+cos(2*pi*k/n)) for k in range(n)]
    estimate = 2*pi*sum(values)/n
    print(n, round(estimate, 8), round(abs(estimate-exact), 8))
```
```output
4 3.66519143 0.0375927
8 3.62779152 0.00019279
16 3.62759873 1e-08
32 3.62759873 0.0
```
The computation uses only real numbers and independently checks the orientation sign and the factor from $dt$.
:::

## Exercises {#exercises}

:::: exercise Rescale the pole {#ex-8-1} ★
For $a>0$ evaluate $\int_{-\infty}^\infty dx/(x^2+a^2)$ using the upper semicircle.
::: solution
Both tails converge by comparison with $1/x^2$. The upper pole is $ia$ with residue $1/(2ia)$. For $R>a$ the arc estimate is $\pi R/(R^2-a^2)\to0$. Thus the real integral is $2\pi i/(2ia)=\pi/a$.
```check
aa=Symbol('aa',positive=True)
same(2*pi*I*residue(1/(z**2+aa**2),z,I*aa),pi/aa)
same(limit(pi*r/(r**2-aa**2),r,oo),0)
```
:::
::::

:::: exercise A quartic denominator {#ex-8-2} ★★
Compute $\int_{-\infty}^\infty dx/(1+x^4)$ and justify the limit.
::: solution
The tails converge by comparison with $1/x^4$. The upper poles are $p=(1+i)/\sqrt2$ and $q=(-1+i)/\sqrt2$. At either root $w$, $w^4=-1$ gives residue $1/(4w^3)=-w/4$. Their sum is $-i\sqrt2/4$. For $R>1$ the arc integral is bounded in modulus by $\pi R/(R^4-1)\to0$. Multiplying the residue sum by $2\pi i$ gives $\pi/\sqrt2$.
```check
p0,q0=(1+I)/sqrt(2),(-1+I)/sqrt(2)
same(p0**4,-1)
same(q0**4,-1)
same(2*pi*I*(1/(4*p0**3)+1/(4*q0**3)),pi/sqrt(2))
same(limit(pi*r/(r**4-1),r,oo),0)
```
:::
::::

:::: exercise A family of periodic integrals {#ex-8-3} ★★★
For real $a>1$ evaluate $\int_0^{2\pi}dt/(a+\cos t)$ by a unit-circle substitution. What fails at $a=1$?
::: solution
The transformed integral has factor $2/i$ and denominator $z^2+2az+1$. Its roots are $-a\pm\sqrt{a^2-1}$. The plus root has modulus $1/(a+\sqrt{a^2-1})<1$, and the other root is outside. The denominator derivative at the inside root is $2\sqrt{a^2-1}$. Taking the residue gives $2\pi/\sqrt{a^2-1}$. At $a=1$ the double root $-1$ lies on the contour, and the real denominator vanishes quadratically at $t=\pi$, causing divergence.
```check
inner=-aa+sqrt(aa**2-1)
same(inner**2+2*aa*inner+1,0)
same((2/I)*(2*pi*I)/(2*inner+2*aa),2*pi/sqrt(aa**2-1))
same(limit((1+cos(t))/(t-pi)**2,t,pi),S.Half)
```
:::
::::

## Check yourself {#quiz}

```quiz

? When $b>0$, which half-plane bounds $|e^{ibz}|$ by one?
- [ ] Lower
- [x] Upper
- [ ] Right
> The modulus is $e^{-b\operatorname{Im}z}$.

? For $z=e^{it}$, what replaces $dt$?
- [x] $dz/(iz)$
- [ ] $iz\,dz$
- [ ] $dz/z$
> Differentiate to get $dz=iz\,dt$.

? What does a finite symmetric limit alone establish at infinity?
- [ ] Absolute convergence
- [ ] Separate convergence of both tails
- [x] Existence of the principal value at infinity
> Opposite divergent tails can cancel under symmetric truncation.
```
