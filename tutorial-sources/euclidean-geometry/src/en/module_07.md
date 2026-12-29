---
title: Reflections and shortest routes
part: 3
minutes: 60
needs: Modules 2–4 and a number line
lead: Collect water from a straight riverbank on the way between two camps. Find the best collection point, then solve the problem again when only a short stretch is open.
goals:
  - Convert a broken path into a straight comparison
  - Identify when a lower bound is attained uniquely
  - Prove where the optimum moves under a segment constraint
---

## An extra stop {#problem}

Two camps $A,B$ stand on the same side of a long straight riverbank $\ell$. You must walk from $A$ to a point $P$ on the bank and on to $B$. Assume the terrain is flat and available on the camps’ side, so both legs can be straight. Where should you stop?

The triangle inequality gives $AP+PB\ge AB$. This is true for every $P$, but equality requires $P$ to lie on segment $AB$. That segment never reaches the bank. We need a better lower bound and a feasible route that attains it.

## Reflect one camp {#reflection}

Drop the perpendicular from $A$ to $\ell$ at $U$. On the same perpendicular mark $A'$ on the other side with $UA'=UA$. This is the reflection of $A$ in the bank. Every possible $P$ is on the perpendicular bisector of $AA'$, so $AP=A'P$. The change of picture preserves the cost at **every** candidate.

::: theorem Shortest riverbank route
For two points strictly on the same side of a line, the unique best stop on the line is $P_*=\ell\cap A'B$, where $A'B$ denotes the segment from the reflected first point to the second.
:::

::: proof
For every point $P$ on the line,

$$
AP+PB=A'P+PB\ge A'B.
$$

The two endpoints $A',B$ lie on opposite sides, so their segment crosses the line once. The point of crossing gives equality. Equality forces $P$ onto this same segment, proving uniqueness.
:::

Reflection preserves angles. The incoming and outgoing segments therefore make equal unsigned angles with the bank at $P_*$. This is also the equal-angle rule for a ray of light in a uniform medium reflecting off a straight mirror.

## Locate the stop with a ratio {#example}

Let $V$ be the foot of $B$ on the bank. Measure distance along the bank from $U$ towards $V$. Set $UV=12$, $AU=3$, $BV=6$ and $UP_*=x$. The right triangles $A'UP_*$ and $BVP_*$ have equal angles at $P_*$ because those are vertically opposite. Similarity gives

$$
\frac{x}{12-x}=\frac{3}{6},\qquad x=4.
$$

The reflected straight route spans 12 horizontally and $3+6=9$ vertically, so its length is $\sqrt{12^2+9^2}=15$. A direct check gives legs 5 and 10. If the two camps had equal distances to the bank, the stop would be halfway between the feet. Here the nearer camp takes the shorter share of the bank distance.

## Only part of the bank is open {#constraint}

Suppose the accessible segment starts at position 7 and ends at 11, including both endpoints. The crossing at 4 is unavailable. How do we know the closest endpoint, 7, is optimal? A sketch of a longer path proves little about the other infinitely many choices.

::: proof
Take two stops $P,Q$ on the same side of $P_*$ along the line, with $P$ strictly between $P_*$ and $Q$. Consider the triangle $A'QB$. Its base $A'B$ contains $P_*$, so $P$ is inside it. Continue the ray $A'P$ to meet $QB$ at $X$. Then

$$
\begin{aligned}
A'P+PB&<A'P+PX+XB\\
       &=A'X+XB\\
       &<A'Q+QX+XB=A'Q+QB.
\end{aligned}
$$

Both strict inequalities compare bent paths with their straight shortcuts. The route length therefore increases strictly on each side as we move away from $P_*$. An accessible closed segment either contains $P_*$ or has a unique nearer endpoint, which then minimises the route.
:::

::: compute What can a grid miss?
Sample positions every two units starting at 1. Compare the best sampled route with the exact answer for the full bank and then with the answer for $[7,11]$.
```python
from math import hypot

def length(x):
    return hypot(x, 3)+hypot(12-x, 6)

for positions in (range(1, 12, 2), range(7, 12, 2)):
    best = min(positions, key=length)
    print(best, round(length(best), 5))
print(4, round(length(4), 5))
```
```output
5 15.0505
7 15.42602
4 15.0
```
The unrestricted optimum falls between grid points. The restricted optimum is sampled because the first accessible point happens to belong to the grid. Its optimality follows from the geometric comparison above.
:::

::: widget name=river
Move $P$ until the orange segment lines up with $PB$. Now restrict access to $[7,11]$. The dashed diagonal still crosses at 4. Does it still show a feasible stop? Compare with $(7,11]$ and explain why the slider’s first allowed tick can mislead you about the continuous problem.
:::

## Exercises {#exercises}

:::: exercise Change the heights {#ex-7-1} ★
Keep $UV=12$ and swap the distances so $AU=6$ and $BV=3$. Find the best position and route length.
::: solution
Now $x/(12-x)=6/3$, so $x=8$. The reflected horizontal and vertical displacements are unchanged, and the minimum is still 15.
```check
same(12*6/(6+3),8)
```
:::
::::

:::: exercise A shared foot {#ex-7-2} ★★
Suppose $U=V$, $AU=3$ and $BV=6$. Which step needs replacing? Find the optimum.
::: solution
The two smaller right triangles collapse, so their side ratios cannot be used. The reflected segment still crosses at $U$, giving the unique optimum with length $3+6=9$.
```check
same(3+6,9)
```
:::
::::

:::: exercise An excluded endpoint {#ex-7-3} ★★★
Return to the original example. If the only open stretch is $7<x\le11$, does any stop minimise the length?
::: solution nocheck
No. Given any allowed $x$, the point $(7+x)/2$ is allowed and nearer to 4 on the same side, so its route is strictly shorter. The earlier argument needed the nearer endpoint to be included.
:::
::::

## Check yourself {#quiz}

```quiz
? Why does reflecting $A$ preserve the cost?
- [x] Every stop lies on the perpendicular bisector of $AA'$
- [ ] Every stop lies halfway between the camps
- [ ] The camps are equally far from the bank
> The perpendicular bisector gives $AP=A'P$ for each allowed $P$.

? When is $A'P+PB=A'B$?
- [ ] At any point of the line $A'B$ extended indefinitely
- [ ] Whenever $AP=PB$
- [x] When $P$ lies on segment $A'B$
> Going beyond an endpoint would require backtracking.

? If the allowed interval is $[0,3]$ and $P_*$ is at 4, where is the minimum?
- [ ] $0$
- [x] $3$
- [ ] $1.5$
> All allowed points lie on one side and 3 is the nearest to 4.
```
