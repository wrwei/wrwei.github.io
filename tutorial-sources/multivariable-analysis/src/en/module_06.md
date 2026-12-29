---
title: Curvature under constraints
part: 2
minutes: 85
needs: Modules 3 and 5, orthogonal complements and positive definiteness
lead: A nonzero linear objective on the plane has zero Hessian, yet its restriction to a circle has a strict maximum. The bending of the constraint supplies the missing term.
goals:
  - Derive equality multipliers from feasible velocities
  - Compute a second variation on the tangent space
  - Prove a sufficient test using local coordinates
---

## The first derivative along a feasible curve {#multipliers}

Let $f:U\to\R$ and $G:U\to\R^m$ be $C^2$ on an open $U\subset\R^n$, with $1\le m<n$. We seek local extrema of $f$ among points with $G(x)=0$. Suppose $G(a)=0$ and $A=DG(a)$ has full row rank. By Module 5 every $v\in T=\ker A$ is the velocity at zero of a $C^2$ feasible curve $\gamma$ through $a$.

At a local extremum we must have $\nabla f(a)^\top v=0$ for every such velocity. Hence $\nabla f(a)$ lies in $T^\perp$. Each row of $A$ annihilates $T$, and the row space has dimension $m$, equal to $\dim T^\perp$ by rank-nullity. Thus there is a unique vector of **Lagrange multipliers** $\lambda$ with
$$
\nabla f(a)=A^\top\lambda .
$$
Uniqueness follows because $A^\top$ is injective. For the sign convention $L(x)=f(x)-\lambda^\top G(x)$ the relation says $\nabla L(a)=0$. We hold $\lambda$ fixed when taking derivatives of $L$ in $x$. Changing both multiplier sign and convention leaves $L$ unchanged.

## How the constraint contributes curvature {#curvature}

On a feasible curve, $f(\gamma(t))=L(\gamma(t))$. Differentiate twice. Since the gradient of $L$ vanishes at $a$, the acceleration term disappears, leaving
$$
(f\circ\gamma)''(0)=v^\top H_L(a)v,\qquad
H_L=H_f-\sum_{i=1}^m\lambda_i H_{G_i}.
$$
One can also see the cancellation directly. The acceleration of a curve on a bent surface need not be tangent. Twice differentiating $G_i(\gamma(t))=0$ gives $\nabla G_i(a)^\top\gamma''(0)=-v^\top H_{G_i}(a)v$. The multiplier relation converts the objective's acceleration term into precisely the correction above.

::: theorem Second-order test on the tangent space
At a regular constrained minimum the form $v^\top H_L(a)v$ is nonnegative on $T$. Conversely at a regular stationary point strict positivity on every nonzero $v\in T$ implies a strict constrained local minimum. Reverse the signs for maxima.
:::
::: proof
The curve calculation proves necessity. For sufficiency write nearby feasible points as $\psi(u)=(u,\phi(u))$ in the coordinates of Module 5, with $\psi(u_0)=a$. Set $B=D\psi(u_0)$. Its columns form a basis of $T$ because the first block is the identity and $AB=0$. The reduced objective $f\circ\psi=L\circ\psi$ is stationary at $u_0$. Testing along every parameter line shows its Hessian there is $B^\top H_L(a)B$. This matrix is positive definite under the hypothesis. Module 3 proves strict minimality in parameter space. Since every nearby feasible point has these coordinates, the constrained conclusion follows.
:::

A numerical calculation may use any basis matrix $Z$ of the kernel. Replacing $Z$ by $ZP$ for invertible $P$ changes the reduced Hessian by congruence, so the sign test is independent of the basis. For linear constraints each $H_{G_i}=0$, recovering [the reduced Hessian for linear equalities](../optimisation/module_04_EN.html#nullspace).

## The transition on a circle {#circle}

Take $G=(x^2+y^2-1)/2$ and $f=x+c y^2$. At $a=(1,0)$ the gradients agree, so $\lambda=1$. The tangent space is the vertical axis. On the tangent unit vector, $H_f$ gives $2c$, but $H_L$ gives $2c-1$. We get a strict maximum for $c<1/2$ and a strict minimum for $c>1/2$. These are local statements.

At equality use $y^2=1-x^2$ to obtain $f-1=-(1-x)^2/2$. Thus the maximum is strict even globally. Near $a$, $1-x=y^2/(1+x)$ makes the leading change $-y^4/8$. The quadratic test alone misses this.

::: compute Distinguish quadratic and quartic changes
Use $x=\sqrt{1-y^2}$ and avoid cancellation by expressing the difference in terms of $d=1-x$. Print the change divided by $y^2$ for $c=0.4,0.6$ and by $y^4$ for $c=0.5$.
```python
from math import sqrt

for y in (.5,.25,.125,.0625,.03125):
    d = y*y/(1+sqrt(1-y*y))
    def change(c):
        return (c-.5)*y*y-d*d/2
    print(f"{y:.5f} {change(.4)/y**2:.7f} {change(.6)/y**2:.7f} {change(.5)/y**4:.7f}")
```
```output
0.50000 -0.1358984 0.0641016 -0.1435935
0.25000 -0.1080666 0.0919334 -0.1290658
0.12500 -0.1019685 0.0980315 -0.1259862
0.06250 -0.1004892 0.0995108 -0.1252447
0.03125 -0.1001221 0.0998779 -0.1250611
```
The limiting coefficients are $-0.1$, $0.1$ and $-0.125$. Notice that the objective Hessian in the tangent direction is positive for all three choices.
:::

## Exercises {#exercises}

:::: exercise A singular representation {#ex-6-1} ★
Minimise $y$ subject to $y^2=0$ in the plane. What goes wrong with the multiplier equation?
::: solution nocheck
Every feasible point minimises since all values are zero. The constraint gradient vanishes, so it cannot span $(0,1)$. The same set described by $y=0$ is regular and has multiplier one. Regularity depends on the defining equations.
:::
::::

:::: exercise Nearest point on a parabola {#ex-6-2} ★★
Minimise $f=x^2+(y-1)^2$ on $G=y-x^2=0$. Classify the origin using the tangent test, then find all global minima.
::: solution
At zero $\lambda=-2$, $T$ is horizontal and the reduced curvature is $2-4=-2$, giving a strict local maximum. Substituting $y=x^2$ gives $(x^2-1/2)^2+3/4$. The two minima are $(\pm1/\sqrt2,1/2)$.
```check
f=x**2+(y-1)**2
same(diff(f+2*(y-x**2),x,2),-2)
same(f.subs(y,x**2),(x**2-S.Half)**2+S(3)/4)
```
:::
::::

:::: exercise A constrained saddle {#ex-6-3} ★★★
For $f=x^2+2y^2+4z^2$ on the unit sphere classify $(0,1,0)$ and determine the global range.
::: solution
Use $G=x^2+y^2+z^2-1$. The multiplier is two. The tangent basis $e_1,e_3$ gives reduced Hessian $\operatorname{diag}(-2,4)$, hence a saddle. The value is a weighted average of $1,2,4$ with nonnegative weights summing to one. The great circle $y=0$ attains every value in $[1,4]$.
```check
L=x**2+2*y**2+4*z**2-2*(x**2+y**2+z**2-1)
same(hessian(L,(x,z)),diag(-2,4))
```
:::
::::

## Check yourself {#quiz}

```quiz
? For full row rank, where does the objective gradient lie at an extremum?
- [x] In the span of the constraint gradients
- [ ] Always along a nonzero feasible velocity
- [ ] Always at zero
> It annihilates the tangent space.

? Which Hessian is restricted to the tangent space?
- [ ] $H_f$ alone
- [ ] The first constraint Hessian alone
- [x] $H_f-\sum_i\lambda_iH_{G_i}$
> The correction accounts for the acceleration required to stay feasible.

? What if every tangent quadratic term vanishes?
- [ ] Strict extrema are impossible.
- [x] Higher terms may decide the result.
- [ ] The objective is constant on the constraint.
> The critical circle example has a quartic change.
```
