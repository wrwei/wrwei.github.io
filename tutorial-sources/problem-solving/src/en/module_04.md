---
title: Extremal choices and uncrossing
part: 2
minutes: 55
needs: Triangle inequality, finite sets and proof by contradiction
lead: Connect red points to blue ones without crossings. Instead of deciding whom to connect first, imagine that a shortest collection of segments is already on the page.
goals:
  - Choose an extremal object from a finite family
  - Make a local improvement that preserves all constraints
  - Distinguish local improvement from global optimality
---

## A drawing problem {#points}

In the plane there are $n$ red points and $n$ blue points. All $2n$ points are distinct and no three lie on one straight line. Match each red point to a different blue point using straight segments. Can the segments always be made disjoint?

Drawing one short segment seems safe. Try red points $(0,0),(1,3)$ and blue points $(2,0),(1,-4)$. The closest red–blue pair is the horizontal segment of length 2. It leaves a vertical segment that cuts straight through it. A good first choice would have to take account of future choices.

## Choose a complete drawing {#shortest}

The **extremal principle** suggests choosing an object that minimises or maximises a carefully selected quantity. Here there are $n!$ matchings before we require disjointness. At least one has least total Euclidean length. We can reason about its properties even if finding it by hand would be tedious.

::: theorem A minimum-length matching has no crossing
Under the stated assumptions, every matching of minimum total length has pairwise disjoint segments.
:::

::: proof
Suppose two segments $AC$ and $BD$ meet at $X$, with $A,B$ red and $C,D$ blue. Their endpoints are distinct, and no three given points are collinear, so $X$ is interior to both segments. Exchange the blue partners. The new segments $AD$ and $BC$ are legal. All other segments stay as they were.

$$
\begin{aligned}
AD+BC &< AX+XD+BX+XC\\
      &= AC+BD .
\end{aligned}
$$

Both triangle inequalities are strict, since the crossing lines are different. The exchange shortens the whole drawing, contradicting minimality. Thus no crossing exists.
:::

Why exchange these endpoints? Joining $A$ to $B$ would also shorten a route through $X$, but it would pair two red points. The proof needs an improvement **within the allowed family**.

## Turn the proof into a procedure {#uncross}

Start with any matching. Pick a crossing and exchange its blue endpoints. Repeat while any crossing remains. A replacement may meet a third segment. We have no need to count crossings. The total length decreases strictly, so no matching can recur. Finiteness of the family forces termination after at most $n!-1$ exchanges.

::: example Stopping at a long drawing nocheck
Colour the opposite corners $(0,0),(5,1)$ red and the other two corners of this rectangle blue. The two horizontal sides form a crossing-free matching of total length 10. The vertical sides form another of total length 2. The procedure stops immediately on either drawing. It solves the drawing problem but does not always find the shortest solution.
:::

::: compute Compare all drawings of a small instance
For points $A,B,C$ the sign of the determinant of $B-A,C-A$ tells which side of the directed line $AB$ contains $C$. With no three collinear, two segments cross exactly when each line separates the other segment's endpoints. Each separation places the unique intersection of the lines inside the corresponding segment.

```python
from itertools import combinations, permutations
from math import dist

def side(a, b, c):
    return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])

def crossing(edge, other):
    a, c = edge
    b, d = other
    return (side(a, c, b)*side(a, c, d) < 0
            and side(b, d, a)*side(b, d, c) < 0)

red = [(0, 0), (1, 3), (5, 4)]
blue = [(2, 0), (1, -4), (6, 1)]
assert all(side(*triple) for triple in combinations(red+blue, 3))
results = []
for order in permutations(range(3)):
    edges = [(p, blue[i]) for p, i in zip(red, order)]
    length = sum(dist(*e) for e in edges)
    count = sum(crossing(*pair) for pair in combinations(edges, 2))
    results.append((length, order, count))
for length, order, count in sorted(results):
    print(order, round(length, 4), count)
```
```output
(1, 0, 2) 10.4477 0
(0, 1, 2) 12.1623 1
(1, 2, 0) 14.5083 1
(0, 2, 1) 16.3294 1
(2, 1, 0) 18.0828 2
(2, 0, 1) 18.1893 2
```

Sorting uses the floating-point lengths before rounding them for display. Orientation tests here are exact integer calculations. The proof with the triangle inequality also covers configurations with irrational distances too close for this floating-point comparison to distinguish.
:::

::: widget name=untangle
AC has fixed length 8. Keep the crossing at 4 and change both vertical distances until AC becomes the unique shortest red–blue segment. Why does it still belong to the longer pairing?
:::

## Exercises {#exercises}

:::: exercise A forced crossing {#ex-4-1} ★
For the two red and two blue points at the beginning, find the total length with the greedy choice and after the exchange.
::: solution
The greedy length is $2+7=9$. The replacement lengths are $\sqrt{17}$ and $\sqrt{10}$. Their sum is smaller than 9 since the first is less than 5 and the second less than 4.
```check
same(1**2+4**2,17)
same(1**2+3**2,10)
```
:::
::::

:::: exercise Drop the colours {#ex-4-2} ★★
Prove that any even number of distinct planar points with no three collinear can be paired by disjoint segments.
::: solution nocheck
Colour any half of the points red and the rest blue. The coloured theorem produces a matching satisfying the original requirements. The extra restriction has given us a theorem we can reuse.
:::
::::

:::: exercise What if points can line up? {#ex-4-3} ★★★
Give four distinct collinear points with two of each colour for which disjoint closed segments are impossible. Identify the failed part of the proof.
::: solution
Put red points at 0 and 1 and blue points at 2 and 3. Every legal segment contains the whole interval $[1,2]$. Both matchings have total length 4. Overlap gives no strict improvement because the triangle inequality can be equality.
```check
same(2+2,3+1)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why can we choose a shortest matching at the outset?
- [ ] Every length is an integer.
- [ ] Every matching is shortest.
- [x] There are finitely many matchings and at least one.
> A finite nonempty set of real lengths has a minimum.

? Which quantity strictly decreases at each uncrossing?
- [ ] Number of blue points
- [x] Total segment length
- [ ] Number of matched pairs
> Triangle inequalities give the strict decrease. Every point remains matched.

? What must a drawing satisfy when the exchange procedure stops?
- [x] It has no crossings.
- [ ] Its length is globally smallest.
- [ ] It is the unique possible matching.
> Two different crossing-free drawings of a rectangle can have different lengths.
```
