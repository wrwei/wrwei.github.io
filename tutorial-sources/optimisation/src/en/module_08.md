---
title: A transport plan with a certificate
part: 3
minutes: 90
needs: Linear programming, equality constraints and complementary slackness from Modules 3–5
lead: Two depots serve three shops. Submit a shipping table, six price inequalities and a response to a changed freight quote. The proof must cover fractional shipments even if you search over integers.
goals:
  - Write a balanced transportation problem and simplify its feasible set
  - Derive a lower bound using row and column potentials
  - Prove when a change in one cost changes the set of minimisers
---

## Project brief {#project}

The north depot has 5 tonnes and the south depot has 7. Shops A, B and C require 3, 4 and 5 tonnes. Each tonne can be split arbitrarily. Every route is available, each shop must receive exactly its order and each depot ships its full stock. The entries below are costs per tonne. There are no fixed charges.

| Depot | A | B | C | Stock |
|---|---:|---:|---:|---:|
| North | 2 | 4 | 7 | 5 |
| South | 5 | 3 | 1 | 7 |
| Order | 3 | 4 | 5 | 12 |

Before reading on, find a feasible table and write down its cost. Which route would you renegotiate? The supplier offers to lower the north-to-C quote from 7 to a nonnegative number $q$. Find the first quote at which a different optimal plan becomes possible.

## Reduce the number of variables {#reduce}

Write $x_{ij}$ for tonnes from depot $i$ to shop $j$, $c_{ij}$ for the cost, $r_i$ for stocks and $d_j$ for orders. The problem is

$$
\min_{x\ge0}\sum_{i,j} c_{ij} x_{ij},\qquad
\sum_j x_{ij}=r_i,\quad \sum_i x_{ij}=d_j.
$$

The equations are dependent. Summing the two stock equations gives the same total as summing the three order equations. Let $(a,b,c)$ be the northern shipments. The southern shipments must be $(3-a,4-b,5-c)$. We need $a+b+c=5$ with $0\le a\le3$, $0\le b\le4$ and $0\le c\le5$.

Start with the bookkeeping cost of serving all demand from the south, $3\cdot5+4\cdot3+5\cdot1=32$. This is a reference value only, since the southern stock cannot cover all orders. Moving one tonne to the north changes cost by $-3$ for A, $+1$ for B and $+6$ for C. Eliminating $b$ gives

$$
32-3a+b+6c=37-4a+5c=25+4(3-a)+5c.
$$

The last two terms are nonnegative. Equality forces $a=3$ and $c=0$, leaving $b=2$. The resulting southern row is $(0,2,5)$. Every requirement holds, proving a unique optimum of 25 even for real-valued shipments.

## A certificate a second person can check {#potentials}

Assign each depot a potential $u_i$ and each shop a potential $v_j$. Since stocks and orders are equalities, neither type needs a sign restriction. Require $u_i+v_j\le c_{ij}$ on every route. Any feasible shipment table then satisfies

$$
\sum_{i,j}c_{ij}x_{ij}\ge\sum_{i,j}(u_i+v_j)x_{ij}
=\sum_i u_i r_i+\sum_j v_j d_j.
$$

Only nonnegativity and the two sets of sums entered the proof. The difference is a sum of terms $(c_{ij}-u_i-v_j)x_{ij}$. To make it vanish, every route carrying a positive shipment must have zero price slack. Use those routes to find the potentials.

::: example Solve along the used routes nocheck
Put $u_N=0$. The north shipments to A and B force $v_A=2$ and $v_B=4$. The south shipment to B forces $u_S=-1$, and the shipment to C gives $v_C=2$. The unused routes have slacks $5-(u_S+v_A)=4$ and $7-(u_N+v_C)=5$. Finally the bound is $5(0)+7(-1)+3(2)+4(4)+5(2)=25$. This proof works without redoing the elimination.
:::

## Change one quote {#quote}

Substituting $q$ for 7 changes the reduced cost expression to $25+4(3-a)+(q-2)c$. For $q>2$ the original solution is still the unique optimum. At $q=2$ every northern row $(3,2-c,c)$ with $0\le c\le2$ is optimal. These shipments move around a four-route cycle between shops B and C. Row and column sums do not change.

For $0\le q<2$ the coefficient of $c$ is negative. Why stop at $c=2$? More C shipments might also displace A shipments. Substitute $c=5-a-b$ to obtain

$$
25+4(3-a)+(q-2)c=21+2q+(q+2)(3-a)+(2-q)b.
$$

Both coefficients of the remaining slacks are positive. Hence the unique new northern row is $(3,0,2)$ and the cost is $21+2q$. For $q=1$ the savings are 2. A certificate is $u=(0,0)$ and $v=(2,3,1)$.

::: compute Enumerate whole tonnes and check each lower bound
Predict the number of optimal integer tables at the switch. The program only enumerates integer plans. Its dual inequalities and the preceding proof cover fractional plans as well.
```python
from itertools import product

demand = (3, 4, 5)
for q in (7, 2, 1):
    costs = [(2, 4, q), (5, 3, 1)]
    u, v = ((0, -1), (2, 4, 2)) if q >= 2 else ((0, 0), (2, 3, q))
    assert all(u[i]+v[j] <= costs[i][j] for i in range(2) for j in range(3))
    bound = 5*u[0] + 7*u[1] + sum(x*y for x, y in zip(v, demand))
    winners = []
    for north in product(range(4), range(5), range(6)):
        if sum(north) != 5:
            continue
        south = tuple(d-x for d, x in zip(demand, north))
        assert min(south) >= 0 and sum(south) == 7
        cost = sum(c*x for row, rate in zip((north, south), costs)
                   for x, c in zip(row, rate))
        assert cost >= bound
        if cost == bound:
            winners.append(north)
    assert winners
    print(q, bound, winners)
```
```output
7 25 [(3, 2, 0)]
2 25 [(3, 0, 2), (3, 1, 1), (3, 2, 0)]
1 23 [(3, 0, 2)]
```
At the tie there are infinitely many real solutions, even though only three integer solutions appear. In your report include the balance checks, a price vector for each regime and one fractional plan at the switch. Explain why the optimal value is continuous even though its slope jumps.
:::

::: widget name=transport
Keep $a=3$ and vary $c$, so that $b=2-c$. The bars display the two shipments to each shop. Try $q=1.75,2,2.25$ and find a plan with zero gap at each price.

The controls explore one line of feasible plans. Why does the certificate still apply to plans with $a<3$? For $0\le q\le2$ substitute $u=(0,1-q)$ and $v=(2,2+q,q)$ into all six inequalities. Verify that the two possibly positive slacks are $2+q$ on South to A and $2-q$ on North to B. For $q>2$ use the original prices.
:::

## Exercises {#exercises}

:::: exercise A fractional plan {#ex-8-1} ★
At $q=2$, take $c=1/2$. Give both rows, verify the orders and calculate the cost directly.
::: solution
The north ships $(3,3/2,1/2)$ and the south $(0,5/2,9/2)$. They sum by column to $(3,4,5)$. The north costs $6+6+1=13$ and the south $15/2+9/2=12$, giving 25.
```check
same(3*2+4*Rational(3,2)+2*Rational(1,2)+3*Rational(5,2)+Rational(9,2),25)
```
:::
::::

:::: exercise A freedom in the prices {#ex-8-2} ★★
Add a constant $t$ to every depot potential and subtract it from every shop potential. Prove that feasibility and the bound are unchanged.
::: solution nocheck
Every route sum is unchanged. The bound changes by $t(\sum_i r_i-\sum_j d_j)=0$ because the totals match. This explains why we could set $u_N=0$ before solving the price equations.
:::
::::

:::: exercise A new demand pattern {#ex-8-3} ★★★
At the original prices shift $\delta\ge0$ tonnes of demand from C to A. For which values of $\delta$ do the original potentials remain optimal?
::: solution nocheck
The new orders are $(3+\delta,4,5-\delta)$ for $0\le\delta\le5$. To reach the same potential bound 25, the two routes with strictly positive slack must remain unused. This forces northern shipments $(3+\delta,2-\delta,0)$ and southern shipments $(0,2+\delta,5-\delta)$. These are feasible precisely for $0\le\delta\le2$. Beyond 2 the old bound cannot be attained because the north alone cannot serve A. A feasible plan exists, for instance by supplying the first five tonnes of A from the north and all remaining demand from the south. The feasible potentials $u=(0,3)$ and $v=(2,0,-2)$ match that plan's cost of $17+4\delta>25$, proving the previous potentials are no longer optimal.
:::
::::

## Check yourself {#quiz}

```quiz
? Why do the potentials give a lower bound?
- [ ] All depot potentials must be positive
- [x] Multiply each route inequality by its nonnegative shipment and sum
- [ ] Shipments must be integers
> The row and column totals convert the sum into the proposed bound.

? At what north-to-C quote does the optimal plan first cease to be unique as prices fall from 7?
- [x] 2
- [ ] 1
- [ ] 5
> The coefficient $q-2$ becomes zero, allowing changes along the B–C cycle.

? If a feasible plan and feasible prices give the same value, what follows for a route with strictly positive price slack?
- [ ] It carries all available supply
- [ ] Its depot must have zero potential
- [x] It carries zero shipment
> Each nonnegative product of slack and shipment must vanish.
```
