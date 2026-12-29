---
title: Linear programming and the simplex method
part: 2
minutes: 75
needs: Linear inequalities, elimination and Module 1
lead: A workshop makes two products using two scarce resources. Improve a feasible plan with two pivots and prove its profit cannot be beaten by assigning prices to the resources.
goals:
  - Translate production limits into a linear programme
  - Pivot between feasible basic solutions and read reduced costs
  - Prove weak duality and use equal values to certify an optimum
---

## What is one more unit worth? {#model}

A unit of product X earns 3 and uses two hours of cutting and one of finishing. A unit of Y earns 2 and uses one hour of cutting and two of finishing. Eight cutting hours and seven finishing hours are available. Assume divisible production, constant rates and no other costs. Call the amounts $x,y$. We want to solve

$$
\max\ 3x+2y\qquad
2x+y\le8,\quad x+2y\le7,\quad x,y\ge0.
$$

This is a **linear programme**. Feasible plans form a polygon. Every point on a segment between two plans earns the matching weighted average of their profits. Consequently if the polygon is the convex hull of its vertices, some vertex is optimal. A whole edge can be optimal when both endpoints tie for the best profit.

## Two pivots by hand {#pivot}

Introduce nonnegative slack variables $s,t$ for unused cutting and finishing time. Start with $x=y=0$. Solving for the current **basic variables** $s,t$ gives the dictionary

$$
s=8-2x-y,\qquad t=7-x-2y,\qquad P=3x+2y.
$$

Choose $x$ to enter the basis because its objective coefficient is positive. Hold the other nonbasic variable $y$ at zero. The cutting slack runs out when $x=4$ and the finishing slack when $x=7$. The first limit encountered is 4. To **pivot**, solve the first row for $x$ and substitute in every other row. Then $s$ leaves the basis.

$$
x=4-\tfrac12 y-\tfrac12 s,\quad
t=3-\tfrac32 y+\tfrac12 s,\quad
P=12+\tfrac12 y-\tfrac32 s.
$$

The coefficient $1/2$ is the **reduced cost** of $y$ in this maximisation dictionary. It is the net gain per unit of $y$ after adjusting the basic variables. To increase $y$ with $s=0$, we must keep $x$ and $t$ nonnegative. This gives limits 8 and 2. Now $y$ enters and $t$ leaves. Substitute again to obtain

$$
x=3-\tfrac23s+\tfrac13t,\quad
y=2+\tfrac13s-\tfrac23t,\quad
P=13-\tfrac43s-\tfrac13t.
$$

Every feasible plan has $s,t\ge0$. The last row therefore gives a global upper bound of 13, reached at $(3,2)$. This is more information than a list of improved profits.

The minimum-ratio test uses only rows where an increase of the entering variable decreases a basic variable. With no such row a positive reduced cost gives an unbounded feasible ray. A zero limiting ratio allows a change of basis with no movement. This is **degeneracy**. Some pivot rules can cycle on degenerate problems. Here every chosen pivot moves a positive distance, and the initial slacks already provided a feasible basis. Other problems may first need a separate feasibility phase.

## Resource prices as a proof {#dual}

Price a cutting hour at $u$ and a finishing hour at $v$. To cover each unit's profit, require $2u+v\ge3$ and $u+2v\ge2$. With $u,v\ge0$ the total value of available time bounds the profit. Minimising $8u+7v$ over all such prices is the **dual problem**.

::: theorem Weak duality for a linear programme
For a matrix $A$ and compatible vectors, suppose $Az\le b$, $z\ge0$, $A^\top p\ge c$ and $p\ge0$, with inequalities componentwise. Then $c^\top z\le b^\top p$.
:::

::: proof
Nonnegativity of $z$ gives $c^\top z\le p^\top Az$. Nonnegativity of $p$ gives $p^\top Az\le p^\top b$. Equality requires the two nonnegative terms in the gap to vanish.

$$
b^\top p-c^\top z=p^\top(b-Az)+z^\top(A^\top p-c).
$$
:::

The coefficients lost per slack hour in the final dictionary suggest $(u,v)=(4/3,1/3)$. Both covering inequalities hold with equality and $8u+7v=13$. Together with a feasible plan earning 13, this proves that both plans are optimal without any appeal to a general strong duality theorem.

::: compute Verify with rational arithmetic
Check the identity at each visited vertex. Then try a pair of prices that underprices product Y. The code rejects it before reporting a bound.
```python
from fractions import Fraction as Q

def verify(x, y, u, v):
    s, t = 8-2*x-y, 7-x-2*y
    a, b = 2*u+v-3, u+2*v-2
    if min(x, y, s, t, u, v, a, b) < 0:
        return "infeasible"
    profit, bound = 3*x+2*y, 8*u+7*v
    assert bound-profit == u*s + v*t + x*a + y*b
    return f"profit {profit}, bound {bound}, gap {bound-profit}"

for x, y in [(0, 0), (4, 0), (3, 2)]:
    print(verify(x, y, Q(4, 3), Q(1, 3)))
print(verify(3, 2, Q(3, 2), 0))
```
```output
profit 0, bound 13, gap 13
profit 12, bound 13, gap 1
profit 13, bound 13, gap 0
infeasible
```
For a new budget the prices still give an upper bound. To claim that they predict the new optimum exactly we must also find a feasible plan meeting that bound.
:::

## Exercises {#exercises}

:::: exercise Start with the other product {#ex-3-1} ★
Enter $y$ first from the origin. Which slack leaves and what profit results?
::: solution
At $x=0$ the two limits are $8$ and $7/2$. Finishing time runs out first, so $t$ leaves. Profit is $2(7/2)=7$ and cutting slack is $8-7/2=9/2$.
```check
same(8-Rational(7,2),Rational(9,2))
```
:::
::::

:::: exercise A change in capacity {#ex-3-2} ★★
Replace the eight cutting hours by $8+h$, keeping seven finishing hours. For which $h$ do the same prices certify a plan using both resources fully?
::: solution
Solve the two binding equations. They give $x=3+2h/3$ and $y=2-h/3$, both nonnegative for $-9/2\le h\le6$. In that range profit is $13+4h/3$, equal to the price bound. Outside it the intersection is infeasible. Since both prices are positive, equality would require both resources to be exhausted.
```check
h = Symbol("h")
same(3*(3+2*h/3)+2*(2-h/3),13+4*h/3)
```
:::
::::

:::: exercise When can a product stay unused? {#ex-3-3} ★★★
Suppose a feasible plan and a feasible price vector have equal values. If $(A^\top p)_j>c_j$, prove that $z_j=0$. Is the converse true?
::: solution nocheck
In the gap decomposition every product of nonnegative factors must be zero. A strictly positive surplus forces $z_j=0$. Conversely, two identical products with the same profit can have zero surplus and only one need be made. For example maximise $x+y$ subject to $x+y\le1$ and nonnegativity. Take $(1,0)$ and price 1.
:::
::::

## Check yourself {#quiz}

```quiz
? Why does the first pivot stop at $x=4$?
- [ ] Profit is already maximal
- [x] The cutting slack reaches zero first
- [ ] The finishing slack is zero
> With $y=0$, cutting limits $x$ to 4 and finishing limits it to 7.

? In another linear maximisation problem a feasible plan earns 12 and feasible dual prices cost 14. What can you infer from these facts alone?
- [x] The optimal profit lies in $[12,14]$
- [ ] The optimum is 13
- [ ] The plan must be optimal
> The two values bound the optimum. A positive gap alone cannot identify it.

? What can happen at a degenerate pivot?
- [ ] All resource prices become negative
- [ ] The objective is necessarily unbounded
- [x] The basis changes while the point stays fixed
> A zero limiting ratio can prevent any movement in the entering variable.
```
