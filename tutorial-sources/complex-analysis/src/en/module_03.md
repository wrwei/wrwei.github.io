---
title: Complex differentiation
part: 1
minutes: 65
needs: Partial derivatives, limits and Modules 1–2
lead: A complex increment can approach zero from every direction. Requiring the same derivative along all approaches gives a test involving the partial derivatives of the real and imaginary parts.
goals:
  - Check the complex difference quotient along multiple paths
  - Derive the Cauchy–Riemann equations and use a sufficient condition
  - Distinguish differentiability at a point from holomorphicity on a neighbourhood
---

## One multiplier for every small displacement {#derivative}

Let $f$ be defined on an open subset of $\mathbb C$ containing $z_0$. We call $f$ **complex differentiable** at $z_0$ if there is a finite limit

$$
f'(z_0)=\lim_{h\to0}\frac{f(z_0+h)-f(z_0)}h.
$$

Here $h$ ranges over nonzero complex numbers. Equivalently the change in $f$ is $f'(z_0)h+o(|h|)$, where the error divided by $|h|$ tends to zero. If the derivative is nonzero, its linear approximation rotates and scales every direction by the same amount. Even when the derivative vanishes, the change tends to zero, proving continuity.

For $f(z)=z^2$ the quotient simplifies to $2z_0+h$, which tends to $2z_0$ regardless of approach. For $g(z)=\bar z$ it equals $\bar h/h$. Real increments give $1$ and purely imaginary increments give $-1$. This pair of incompatible limits rules out complex differentiability everywhere.

A function is **holomorphic** on an open set if it is complex differentiable at every point of that set. A function holomorphic on the whole plane is **entire**. We call $f$ holomorphic at a point when it is holomorphic in some open neighbourhood of that point.

## The two coordinate tests {#cr}

Write $f(x+iy)=u(x,y)+iv(x,y)$. Along real increments the derivative would be $u_x+iv_x$. Along increments $it$ with $t$ real it would be $(u_y+iv_y)/i=v_y-iu_y$. Equating the real and imaginary parts gives the **Cauchy–Riemann equations**.

$$
u_x=v_y,\qquad u_y=-v_x.
$$

::: theorem A sufficient test
Suppose the first partial derivatives of $u,v$ are continuous in a neighbourhood of $z_0$. If the Cauchy–Riemann equations hold at $z_0$, then $f$ is complex differentiable there and $f'(z_0)=u_x+iv_x$ evaluated at that point.
:::

::: proof
Continuous first partial derivatives give a real linear approximation. For $h=s+it$ the first-order term of the change is

$$
(u_x+iv_x)s+(u_y+iv_y)t.
$$

The equations make the second coefficient $i(u_x+iv_x)$. The entire term is therefore $(u_x+iv_x)h$. The real approximation error is $o(|h|)$, so dividing by $h$ leaves an error tending to zero along every path.
:::

::: example An isolated derivative
For $f(z)=|z|^2$ take $u=x^2+y^2$ and $v=0$. The equations require $2x=0$ and $2y=0$, so they hold only at zero. Directly at zero the quotient is $|h|^2/h=\bar h\to0$. Thus $f'(0)=0$ but there is no open neighbourhood on which $f$ is holomorphic.
```check
u0=x**2+y**2
same(diff(u0,x),2*x)
same(diff(u0,y),2*y)
same_set(list(solve([diff(u0,x),diff(u0,y)],(x,y),set=True)[1]),[(0,0)])
```
:::

## Exponential and logarithmic derivatives {#rules}

For $e^z$, the parts $e^x\cos y$ and $e^x\sin y$ have continuous partials satisfying both equations. Differentiating in $x$ recovers $e^z$, so the exponential is entire with derivative itself. The product, quotient and chain rules follow from the same limit arguments as in real calculus, with a nonzero denominator for quotients.

For a continuous logarithm branch $L$, set $w=L(z)$ and $k=L(z+h)-L(z)$. Then $k\to0$ by continuity and $e^{w+k}-e^w=h$. For $h\ne0$ also $k\ne0$, so

$$
\frac{k}{h}=\frac{k}{e^{w+k}-e^w}
\longrightarrow\frac1{e^w}=\frac1z.
$$

This proves $L'(z)=1/z$ throughout its domain without assuming the branch differentiable in advance.

::: compute Sample directional quotients
At $z=1+i$ shrink the step in three directions and compare squaring with conjugation.
```python
z = 1+1j
for d in (1, 1j, 1+1j):
    for step in (0.1, 0.001):
        h = d*step
        q = ((z+h)**2-z**2)/h
        c = h.conjugate()/h
        print(f"{q.real:.3f} {q.imag:.3f}", c == 1, c == -1)
```
```output
2.100 2.000 True False
2.001 2.000 True False
2.000 2.100 False True
2.000 2.001 False True
2.100 2.100 False False
2.001 2.001 False False
```
The first two columns approach $2,2$. The last two indicate whether the conjugation quotient equals $1$ or $-1$. On the diagonal it equals $-i$. Agreement along finitely many directions alone could never certify a limit.
:::

## Exercises {#exercises}

:::: exercise Identify a derivative {#ex-3-1} ★
Apply the coordinate test to $f(z)=x^2-y^2+2ixy$.
::: solution
The partials $u_x=2x=v_y$ and $u_y=-2y=-v_x$ are continuous. Hence $f$ is entire with $f'(z)=2x+2iy=2z$, as expected from $f(z)=z^2$.
```check
u1,v1=x**2-y**2,2*x*y
same(diff(u1,x),diff(v1,y))
same(diff(u1,y),-diff(v1,x))
same(diff(u1+I*v1,x),2*(x+I*y))
```
:::
::::

:::: exercise A branch derivative {#ex-3-2} ★★
On the slit plane in Module 2, differentiate $g(z)=\exp(\operatorname{Log}z/2)$ and express the answer in terms of $g$.
::: solution
The chain rule gives $g'(z)=g(z)/(2z)$. Since $g(z)^2=z\ne0$, this equals $1/(2g(z))$.
```check
g1=exp(log(z)/2)
same(diff(g1,z),1/(2*g1))
```
:::
::::

:::: exercise When both coordinate tests pass {#ex-3-3} ★★★
Define $f(0)=0$ and $f(x+iy)=xy/\sqrt{x^2+y^2}$ elsewhere. Check the equations at zero and test the quotient along $h=t(1+i)$ with $t>0$.
::: solution
The function vanishes on both axes, so both real partials at zero vanish, as do the imaginary partials. The equations hold there. Along the diagonal $f(h)=t/\sqrt2$, so the quotient is the nonzero constant $1/(\sqrt2(1+i))$. Along either axis it is zero. The complex derivative fails to exist. The sufficient test needed regularity beyond equations at a single point.
```check
p1=Symbol('p1',positive=True)
same(p1**2/sqrt(2*p1**2)/(p1*(1+I)),1/(sqrt(2)*(1+I)))
```
:::
::::

## Check yourself {#quiz}

```quiz

? A complex derivative at $p$ forces which property at $p$?
- [ ] A nonzero derivative
- [x] Continuity
- [ ] Holomorphicity in a disk about $p$
> The increment is a linear term plus an error tending to zero.

? If $f=u+iv$ is complex differentiable at a point, which identity must hold there?
- [x] $u_y=-v_x$
- [ ] $u_x=-v_y$ in every case
- [ ] $u_x=v_x$ in every case
> Divide the vertical increment by $it$ before comparing coefficients.

? What is the derivative of any logarithm branch on its domain?
- [ ] $z$
- [ ] $1/|z|$
- [x] $1/z$
> A branch locally inverts the exponential, whose derivative at $L(z)$ is $z$.
```
