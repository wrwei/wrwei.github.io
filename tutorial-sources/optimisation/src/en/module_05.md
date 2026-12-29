---
title: Inequality constraints and sensitivity
part: 2
minutes: 70
needs: Gradients, supporting inequalities and Modules 2–4
lead: A production quota changes from generous to tight. Follow the optimal plan through the switch, find the price of an extra unit and distinguish a certificate from a necessary test.
goals:
  - Choose a consistent multiplier sign for a minimisation problem
  - Prove the sufficiency of the convex KKT conditions
  - Derive a supporting bound for the perturbed optimal value
---

## When a quota starts to bind {#quota}

A supplier would like to make three units. Missing that target costs $f(x)=(x-3)^2/2$. A quota limits output to $0\le x\le B$ with $B>0$. When $B\ge3$ the best choice is 3. For $B<3$ the loss decreases throughout the interval and the best choice is $B$. In a single expression,

$$
x_*(B)=\min(3,B),\qquad V(B)=\tfrac12\max(3-B,0)^2.
$$

For $B=2$, increasing the quota by a small amount $h$ reduces the loss by $h-h^2/2$ as long as $0<h\le1$. For $B=3$ the upper bound still holds with equality at the optimum, yet relaxing it saves nothing. Activity and marginal value are distinct properties.

## Four checks at a candidate {#kkt}

Minimise a differentiable $f$ on $\mathbb R^n$ under $g_i(x)\le0$ and $Ax=b$. Take differentiable $g_i$ and define the **Lagrangian**

$$
L(x,\lambda,\nu)=f(x)+\sum_i\lambda_i g_i(x)+\nu^\top(Ax-b).
$$

For any feasible $x$, choosing $\lambda_i\ge0$ ensures $L(x,\lambda,\nu)\le f(x)$. This explains the multiplier sign for a minimisation problem. The equality multiplier $\nu$ is unrestricted. The **Karush–Kuhn–Tucker conditions** for a proposed triple $(x_*,\lambda,\nu)$ are

1. **Primal feasibility.** $g_i(x_*)\le0$ for every $i$ and $Ax_*=b$.
2. **Dual feasibility.** $\lambda_i\ge0$ for every $i$.
3. **Complementary slackness.** $\lambda_i g_i(x_*)=0$ for each inequality.
4. **Stationarity.** $\nabla_x L(x_*,\lambda,\nu)=0$.

::: theorem Convex sufficiency
If $f$ and all $g_i$ are convex, these four conditions imply that $x_*$ is a global minimiser.
:::

::: proof
With the proposed multipliers fixed, $L$ is a sum of convex functions with nonnegative weights and an affine term. By [the supporting inequality](module_02_EN.html#support), stationarity makes $x_*$ a global minimiser of $L$. For any feasible $z$ we have

$$
f(z)\ge L(z,\lambda,\nu)\ge L(x_*,\lambda,\nu)=f(x_*).
$$

The final equality uses primal feasibility and complementary slackness. This proof starts with given multipliers. It makes no assumption that we can always find them.
:::

## Why multipliers can fail {#regularity}

For the reverse direction we state the classical first-order necessity theorem. For continuously differentiable data, if the rows of $A$ and gradients of the **active** inequalities are linearly independent at a local minimum, that point admits KKT multipliers. This hypothesis is called the linear independence constraint qualification. For some problems weaker conditions suffice. See [the Foundations discussion](../math/module_20_EN.html#s3) for the geometry behind this condition.

::: example A smooth description that loses information nocheck
Minimise $f(x)=x$ subject to $x^2\le0$. The only feasible point is zero, so its optimality is certain. Yet stationarity would require $1+2\lambda\cdot0=0$. A finite multiplier cannot exist. At zero the derivative of the constraint vanishes. Replacing the constraint by the equality $x=0$ gives the same set and the multiplier $\nu=-1$.
:::

## How far can we trust a price? {#price}

In the convex setting, suppose we have a KKT triple and perturb the inequalities to $g_i(x)\le u_i$. Let $V(u)$ be the new infimum. For any newly feasible $x$ we can use the **old** multipliers with the **new** constraints. This subtracts $\lambda^\top u$ from the old Lagrangian. Its minimising point in the unconstrained variable stays the same. Taking a lower bound gives

$$
V(u)\ge V(0)-\lambda^\top u.
$$

When $V$ is differentiable at the origin, this supporting slope must equal its gradient. If $V$ has a corner there, more than one supporting slope may be valid.

::: compute Test a price across the switch
In the opening problem use $x-B\le0$ and $-x\le0$. The lower multiplier is zero for every $B>0$. Stationarity gives the upper multiplier $\lambda=3-x_*$. Compare the value and the support calculated at $B=2$.
```python
from fractions import Fraction as Q

def solve(b):
    assert b > 0
    x = min(3, b)
    price = 3 - x
    assert price >= 0 and price*(x-b) == 0
    return Q((x-3)**2, 2), price

v0, price0 = solve(2)
for b in (1, 2, Q(5, 2), 3, 4):
    value, price = solve(b)
    lower = v0 - price0*(b-2)
    assert value >= lower
    print(b, value, price, lower)
```
```output
1 2 2 3/2
2 1/2 1 1/2
5/2 1/8 1/2 0
3 0 0 -1/2
4 0 0 -3/2
```
The support can become negative although the loss is a square. It remains a correct lower bound. We can strengthen it by taking the maximum of this bound and zero.
:::

## Exercises {#exercises}

:::: exercise Reverse the inequality {#ex-5-1} ★
Minimise $(x-1)^2/2$ subject to $x\ge4$. Give the multiplier for $4-x\le0$ and the derivative of the optimal value with respect to the lower bound at 4.
::: solution
The minimiser is 4 and stationarity reads $4-1-\lambda=0$, so $\lambda=3$. For a nearby bound $a$, $V(a)=(a-1)^2/2$ and $V'(4)=3$. Raising a lower bound tightens it, accounting for the positive sign.
```check
a = Symbol("a")
same(diff((a-1)**2/2,a).subs(a,4),3)
```
:::
::::

:::: exercise Perfect conditions at a maximum {#ex-5-2} ★★
Find a KKT point of $\min -x^2$ on $[-1,1]$ that fails to minimise. Which step of the sufficiency proof breaks?
::: solution nocheck
At zero both bounds are slack and both multipliers are zero. The derivative vanishes, yet the endpoints give $-1<0$. The Lagrangian is concave, so stationarity cannot supply the global lower comparison.
:::
::::

:::: exercise Two competing limits {#ex-5-3} ★★★
Minimise $-x$ subject to $x\le u$ and $x\le0$. Compute $V(u)$ and every upper multiplier pair at $u=0$. Relate the first multiplier to the corner.
::: solution nocheck
The optimum is $x=\min(u,0)$, hence $V(u)=\max(-u,0)$. At $u=0$ stationarity requires $\lambda_1+\lambda_2=1$ with both nonnegative. Every pair $(s,1-s)$ for $0\le s\le1$ works. The slopes $-s$ fill the entire subdifferential $[-1,0]$ of the value function at zero.
:::
::::

## Check yourself {#quiz}

```quiz
? When $g_i(x_*)<0$ what does complementarity require?
- [x] $\lambda_i=0$
- [ ] $\lambda_i>0$
- [ ] $\lambda_i<0$
> A strictly negative number times the multiplier must equal zero.

? What does a valid convex KKT certificate prove?
- [ ] Uniqueness of all multipliers
- [ ] Strict feasibility of the candidate
- [x] Global optimality
> The fixed Lagrangian supplies a lower bound attained by the candidate.

? At $B=3$ in the quota example, what is the upper multiplier?
- [ ] 1
- [x] 0
- [ ] 3
> The unconstrained optimum lies exactly on the boundary and the ordinary derivative vanishes.
```
