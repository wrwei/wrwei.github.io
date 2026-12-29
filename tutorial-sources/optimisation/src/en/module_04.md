---
title: Equality constraints and reduced curvature
part: 2
minutes: 70
needs: Null spaces, gradients, symmetric matrices and positive definiteness
lead: Two instruments measure quantities whose total is known exactly. Reconcile the readings and learn why a quadratic with a negative eigenvalue can still have a unique constrained minimum.
goals:
  - Parameterise feasible changes using a null-space basis
  - Derive the multiplier equations and check their signs
  - Classify quadratic minima by the curvature of feasible directions
---

## A fixed total {#readings}

Two meters give readings 7 and 5. A more accurate measurement fixes the total at 10. The first meter is more precise, so a one-unit correction there costs four times as much as on the second. We model that preference by

$$
\min\ \tfrac12\bigl(4(x-7)^2+(y-5)^2\bigr),\qquad x+y=10.
$$

Write $x=7+t$, so $y=3-t$. The objective becomes $(5t^2+4t+4)/2$. Its derivative $5t+2$ vanishes at $t=-2/5$. Thus the reconciled readings are $33/5$ and $17/5$. Their changes sum to $-2$, and the second adjustment is four times as large as the first.

At this point the gradient in the plane is $(-8/5,-8/5)^\top$. Its negative points in the direction of increasing the total. The only allowed velocities have the form $(s,-s)$ and are perpendicular to the gradient. This geometry explains the nonzero gradient without invoking a multiplier rule.

## Eliminate the equalities {#nullspace}

Consider $f(x)=x^\top Qx/2+c^\top x$ with symmetric $Q$ and a consistent system $Ax=b$. Choose one feasible $x_0$ and let the columns of $Z$ be a basis of $\ker A$. Two feasible points differ by a null vector. Conversely adding a null vector to $x_0$ preserves feasibility. Thus every feasible point has a unique representation $x=x_0+Zt$.

Expanding the objective removes the constraints and reveals the **reduced Hessian** $H=Z^\top QZ$.

$$
f(x_0+Zt)=f(x_0)+t^\top Z^\top(Qx_0+c)+\tfrac12 t^\top Ht.
$$

::: theorem Curvature along the feasible space
If $d^\top Qd>0$ for every nonzero $d\in\ker A$, the constrained quadratic has a unique minimiser. If some $d\in\ker A$ gives $d^\top Qd<0$, the objective is unbounded below on the feasible set.
:::

::: proof
With a nontrivial null space, the first condition makes $H$ positive definite because $Zt\ne0$ for $t\ne0$. Solve $Ht_*=-Z^\top(Qx_0+c)$. Subtracting the value at $t_*$ leaves $(t-t_*)^\top H(t-t_*)/2$, positive away from the solution. If $\ker A=\{0\}$ the feasible point is already unique. In the negative case evaluate $f(x_0+sd)$ as $s\to\infty$. Its negative quadratic term dominates every linear term.
:::

For example $f(x,y)=x^2-y^2$ has a saddle at the origin in the plane. Under $y=1$ its minimum is $-1$ at $(0,1)$. Under $x=1$ it has no lower bound. Under $y=x$ it vanishes identically. The zero-curvature case requires us to check the linear term as well. Adding $+x$ to this last objective would make it unbounded along the same line.

## Keep the equations instead {#multipliers}

At a local minimum of a differentiable objective with affine equalities, each feasible line $x+sd$ admits both signs of $s$. The derivative of $s\mapsto f(x+sd)$ at zero must vanish. Hence $\nabla f(x)\perp\ker A$. By the row-space theorem there exists a vector $\nu$ such that $\nabla f(x)+A^\top\nu=0$. The sign matches the Lagrangian $f(x)+\nu^\top(Ax-b)$. For a quadratic the equations become

$$
\begin{pmatrix} Q&A^\top\\A&0\end{pmatrix}
\begin{pmatrix}x\\\nu\end{pmatrix}
=\begin{pmatrix}-c\\b\end{pmatrix}.
$$

If the rows of $A$ are independent and the reduced curvature is positive, this matrix is invertible. A homogeneous solution $(d,v)$ obeys $Ad=0$ and $Qd+A^\top v=0$. Multiply the second equation by $d^\top$ to get $d^\top Qd=0$, forcing $d=0$. Then $A^\top v=0$ forces $v=0$.

::: compute A price for changing the total
For the meters, stationarity gives $x=7-\nu/4$ and $y=5-\nu$. With a general total $b$, solve for $\nu$ using $x+y=b$.
```python
from fractions import Fraction as Q

for b in (10, 11, 12, 13):
    nu = Q(4*(12-b), 5)
    x, y = 7 - nu/4, 5 - nu
    value = (4*(x-7)**2+(y-5)**2)/2
    assert x+y == b and 4*(x-7)+nu == y-5+nu == 0
    print(b, x, y, nu, value)
```
```output
10 33/5 17/5 8/5 8/5
11 34/5 21/5 4/5 2/5
12 7 5 0 0
13 36/5 29/5 -4/5 2/5
```
Substituting the readings gives $V(b)=2(12-b)^2/5$, so $V'(10)=-8/5=-\nu$. Increasing the total slightly saves cost at the original constraint. Moving it all the way to 12 saves $8/5$, less than twice the initial marginal saving. The price changes as the constraint moves.
:::

## Exercises {#exercises}

:::: exercise A different basis {#ex-4-1} ★
For $x+y=10$ use the feasible point $(5,5)$ and basis column $(2,-2)^\top$ to solve the meter problem again.
::: solution
Substitute $(5+2t,5-2t)$ to get $10t^2-16t+8$. The optimum is at $t=4/5$, giving $(33/5,17/5)$ as before. The parameter changes but the physical solution stays the same.
```check
t = Symbol("t")
same((4*(-2+2*t)**2+(-2*t)**2)/2,10*t*t-16*t+8)
```
:::
::::

:::: exercise A redundant sensor equation {#ex-4-2} ★★
Add $2x+2y=20$ to the meter problem. Are the multipliers unique?
::: solution nocheck
The feasible set and solution stay the same. Stationarity now requires $\nu_1+2\nu_2=8/5$. Both $(8/5,0)$ and $(0,4/5)$ work, as does every pair on that line. The block system is singular because the rows are dependent.
:::
::::

:::: exercise Classify a family {#ex-4-3} ★★★
Minimise $x^2-y^2+x$ on $y=mx$ for real $m$. When is the minimum attained?
::: solution nocheck
The restricted objective is $(1-m^2)x^2+x$. For $|m|<1$ the unique optimum has $x=-1/[2(1-m^2)]$. For $|m|>1$ the leading coefficient is negative. For $|m|=1$ the function reduces to $x$. In both latter cases it is unbounded below.
:::
::::

## Check yourself {#quiz}

```quiz
? What makes a direction $d$ preserve $Ax=b$?
- [ ] $Ad=b$ for every $b$
- [ ] $d$ must be a row of $A$
- [x] $Ad=0$
> For feasible $x$, $A(x+td)=b+tAd$.

? Which matrix measures curvature in coordinates $x=x_0+Zt$?
- [ ] $A^\top A$
- [x] $Z^\top QZ$
- [ ] $Z^\top Z$ for every $Q$
> Expand the quadratic and read the coefficient between $t^\top$ and $t$.

? Can a unique minimiser have a nonzero gradient?
- [x] Yes, if the gradient is normal to the feasible affine space
- [ ] Only if the constraints are inconsistent
- [ ] Never for a quadratic
> All feasible directional rates can vanish even with a nonzero ambient gradient.
```
