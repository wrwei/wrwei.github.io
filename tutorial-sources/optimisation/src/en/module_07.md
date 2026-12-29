---
title: Proximal gradient and sparse fitting
part: 3
minutes: 85
needs: Gradients, least squares and Modules 2 and 6
lead: A least-squares fit can give every predictor a nonzero coefficient. Add an absolute-value penalty, derive an update that can set coefficients exactly to zero, and use a lower bound to decide when to stop.
goals:
  - Solve the scalar proximal problem by checking all signs
  - Prove a descent inequality for a composite objective
  - Construct a feasible dual vector and verify an objective gap
---

## A model with a corner {#lasso}

For data matrix $A\in\mathbb R^{m\times n}$ and observations $b\in\mathbb R^m$, consider the **lasso** objective with $\lambda>0$

$$
F(x)=f(x)+g(x),\qquad
f(x)=\tfrac12\|Ax-b\|_2^2,\quad
g(x)=\lambda\|x\|_1=\lambda\sum_j |x_j|.
$$

The loss $f$ is half the sum of squared residuals. A mean loss would give a different trade-off at the same $\lambda$. The objective $F$ is continuous and tends to infinity as $\|x\|_2$ grows, since $\|x\|_1\ge\|x\|_2$. A minimiser therefore exists by restricting the search to a sufficiently large ball. Identical columns can still make the minimiser nonunique.

For the smooth part, $\nabla f(x)=A^\top(Ax-b)$. The second term has corners wherever a coefficient is zero. A method that simply differentiates absolute value away from zero still needs a rule at precisely the points we most want to reach.

## Keep the corner in the step {#threshold}

At a current point $x$ and step size $\alpha>0$, approximate the smooth part by a tangent plus a quadratic. Keep the penalty exactly. Define $x^+$ to minimise the following model over $z$.

$$
Q(z;x)=f(x)+\nabla f(x)^\top(z-x)+\frac{\|z-x\|_2^2}{2\alpha}+g(z).
$$

Complete the square. Apart from a constant and a positive factor, this is $\|z-v\|^2/2+\alpha g(z)$ with $v=x-\alpha\nabla f(x)$. The operation that minimises this last expression is called a **proximal map**. Here each coordinate separates.

::: theorem Soft thresholding
The unique minimiser of $(z-v)^2/2+t|z|$ for $t\ge0$ is

$$
S_t(v)=\begin{cases}
v-t & v>t,\\0&-t\le v\le t,\\v+t&v<-t.
\end{cases}
$$
:::

::: proof
On the positive half-line the derivative vanishes at $z=v-t$, valid there only when $v>t$. On the negative side it vanishes at $z=v+t$, valid for $v<-t$. At zero the left and right derivatives are $-v-t$ and $-v+t$. They bracket zero exactly for $|v|\le t$. Strict convexity from the quadratic proves uniqueness.
:::

The update is therefore $x^+=S_{\alpha\lambda}(x-\alpha\nabla f(x))$, applied coordinate by coordinate. An entire interval of inputs maps to zero. This explains how exact zeros arise.

## A bound on the objective after each step {#descent}

Choose $L>0$ with $\|Ad\|_2^2\le L\|d\|_2^2$ for all $d$. We can take $L=\|A\|_2^2$ when $A\ne0$. For $0<\alpha\le1/L$, expanding the square shows that $f(x+d)=f(x)+\nabla f(x)^\top d+\|Ad\|^2/2$. Consequently $F(z)\le Q(z;x)$ with equality at $z=x$. Minimising the upper model can only decrease or preserve $F$.

We can say more. The scalar sign calculation provides a subgradient $s$ of $g$ at $x^+$ satisfying $s+\nabla f(x)+(x^+-x)/\alpha=0$. Add the inequality $g(z)\ge g(x^+)+s^\top(z-x^+)$ to the exact expansion of the quadratic part of $Q$ about $x^+$. The linear terms cancel, leaving

$$
Q(z;x)\ge Q(x^+;x)+\frac{\|z-x^+\|^2}{2\alpha}.
$$

On the other hand convexity of $f$ gives $Q(z;x)\le F(z)+\|z-x\|^2/(2\alpha)$. Combine these two bounds and $F(x^+)\le Q(x^+;x)$. For every comparison point $z$,

$$
F(x^+)-F(z)\le\frac{\|z-x\|^2-\|z-x^+\|^2}{2\alpha}.
$$

Taking $z=x$ bounds the decrease. Taking $z=x_*$ at a minimiser and summing with fixed $\alpha$ makes the right side telescope. The last gap is no larger than the average because the values decrease, so $F(x_k)-F(x_*)\le\|x_0-x_*\|^2/(2\alpha k)$ for $k\ge1$.

## A stopping certificate without the answer {#dual}

For any $u\in\mathbb R^m$, completing a square gives $\|b-Ax\|^2/2\ge u^\top(b-Ax)-\|u\|^2/2$. If each coordinate of $A^\top u$ has magnitude at most $\lambda$, [the absolute-value conjugate](module_06_EN.html#examples) gives $x^\top A^\top u\le\lambda\|x\|_1$. Adding the inequalities yields

$$
F(x)\ge b^\top u-\tfrac12\|u\|^2=:D(u).
$$

A practical way to make $u$ feasible is to take the residual $r=b-Ax$ and divide it by $\max(1,\|A^\top r\|_\infty/\lambda)$. The gap $F(x)-D(u)$ then bounds the remaining objective error. This works for any iterate.

::: compute Verify every step exactly
Use $A=\operatorname{diag}(1,2)$, $b=(3,1/4)^\top$ and $\lambda=1$. The step $1/4$ satisfies the curvature bound. Compute with fractions so that even the stopping comparison is exact.
```python
from fractions import Fraction as Q

def soft(v, t):
    return max(0, v-t) - max(0, -v-t)

a, b = (1, 2), (3, Q(1, 4))
x, step = [Q(0), Q(0)], Q(1, 4)
for k in range(101):
    r = [bi-ai*xi for ai, bi, xi in zip(a, b, x)]
    scale = max(Q(1), *(abs(ai*ri) for ai, ri in zip(a, r)))
    u = [ri/scale for ri in r]
    assert all(abs(ai*ui) <= 1 for ai, ui in zip(a, u))
    value = sum(ri**2 for ri in r)/2 + sum(map(abs, x))
    lower = sum(bi*ui-ui**2/2 for bi, ui in zip(b, u))
    gap = value - lower
    assert lower <= Q(81, 32) <= value
    if k in (0, 1, 4) or gap <= Q(1, 10**6):
        print(k, round(float(x[0]), 7), x[1], f"{float(gap):.3e}")
    if gap <= Q(1, 10**6):
        break
    x = [soft(xi+step*ai*ri, step) for ai, xi, ri in zip(a, x, r)]
else:
    raise AssertionError("gap target missed")
```
```output
0 0.0 0 2.014e+00
1 0.5 0 1.136e+00
4 1.3671875 0 2.049e-01
26 1.9988712 0 6.768e-07
```
At $x=(2,0)$, $u=b-Ax=(1,1/4)^\top$ is feasible and both values equal $81/32$. This proves optimality. Full column rank makes the squared loss strictly convex, so the solution is unique.
:::

## Exercises {#exercises}

:::: exercise One step with the identity {#ex-7-1} ★
With $A=I$, $b=(-4,1,5)^\top$ and $\lambda=2$, find the optimum using one step of length 1 from any point.
::: solution
Before thresholding we have $x-(x-b)=b$. Soft thresholding gives $(-2,0,3)^\top$. The model equals the original objective at every trial point for this step, proving optimality.
```check
same([max(0,v-2)-max(0,-v-2) for v in [-4,1,5]],[-2,0,3])
```
:::
::::

:::: exercise When is the zero vector optimal? {#ex-7-2} ★★
Show that the zero vector minimises the lasso objective exactly when $\|A^\top b\|_\infty\le\lambda$.
::: solution nocheck
If the condition holds, $u=b$ is feasible and $D(b)=F(0)$. Conversely, if coordinate $j$ violates it, move from zero a distance $t>0$ along the signed coordinate direction matching $(A^\top b)_j$. The change is $t(\lambda-|(A^\top b)_j|)+t^2\|A e_j\|^2/2$, negative for small enough $t$.
:::
::::

:::: exercise Two identical columns {#ex-7-3} ★★★
Take $A=(1,1)$, a single observation $b=3$ and $\lambda=1$. Find all solutions.
::: solution nocheck
Put $s=x_1+x_2$. The triangle inequality gives $\|x\|_1\ge|s|$, attained when the entries have the same weak sign. The reduced problem minimises $(s-3)^2/2+|s|$, giving $s=2$. Exactly the nonnegative pairs summing to 2 attain both minima.
:::
::::

## Check yourself {#quiz}

```quiz
? What is $S_2(-5)$?
- [x] $-3$
- [ ] $-7$
- [ ] $0$
> For $v<-t$ add $t$ to $v$.

? Why keep $g$ exact inside the step?
- [ ] It makes the entire objective differentiable
- [ ] It removes the need to check the step size
- [x] Each coordinate can be minimised exactly, even at the corner
> The quadratic model applies to the smooth term. The absolute values are handled by the proximal map.

? Which check makes $D(u)$ a lower bound here?
- [ ] $\|u\|_2=1$
- [x] $\|A^\top u\|_\infty\le\lambda$
- [ ] $u$ must be nonnegative
> This condition bounds the linear term by the absolute-value penalty for every $x$.
```
