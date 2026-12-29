---
title: Covering spaces and lifting
part: 2
minutes: 90
needs: Fundamental groups, circle lifts and compactness
lead: Take a square root continuously while a point goes once around the circle. Why does the root come back with its sign reversed? A local inverse can exist everywhere without giving a global choice.
goals:
  - Recognise an evenly covered neighbourhood
  - Prove path lifting and fixed-endpoint homotopy lifting
  - Identify the image subgroup by testing whether lifts close
---

## From one local inverse to many {#cover}

A **covering map** is a continuous surjection $p:E\to B$ such that every $b\in B$ has an open neighbourhood $U$ with the following property. The inverse image $p^{-1}(U)$ is a disjoint union of open sets called **sheets**, and $p$ restricts to a homeomorphism from each sheet onto $U$. The neighbourhood is **evenly covered**. The set $p^{-1}(\{b\})$ is the **fibre** at $b$.

Each fibre is discrete in its subspace topology because each sheet contains exactly one of its points. In the angle covering $\mathbb R\to S^1$ of [Module 3](module_03_EN.html#lift), a short open arc has infinitely many disjoint interval lifts, one per integer shift.

Write $P(t)=e^{2\pi i t}$. For a positive integer $m$, the map $q_m:S^1\to S^1$ sending $z$ to $z^m$ has $m$ sheets over a short arc. Choose an interval $(a,b)$ of length less than one that maps onto the arc under $P$. Each point of the arc is $P(t)$ for a unique $t$ in that interval. The inverse branches are

$$
P(t)\longmapsto P((t+j)/m),\quad 0\le j<m,
$$

with $j$ integral. These open arcs are disjoint and account for all roots. For $m=2$, a once-around loop $P(t)$ starting at $1$ lifts from $1$ to $P(t/2)$, which ends at $-1$.

## Subdivide until one inverse works {#lifting}

We need a compactness fact for the interval and square. Given an open cover of either, there is a $\delta>0$ such that every subset of diameter below $\delta$ lies in a member of the cover. Otherwise choose for each $n$ a counterexample of diameter below $1/n$ and a point in it. Some subsequence of these points converges by compactness. A cover member containing the limit contains a small relative ball around it and eventually the entire corresponding sets, a contradiction. This is the Lebesgue number lemma in the cases we need.

::: theorem Path lifting
Given a covering $p:E\to B$, a path $\alpha:I\to B$ and $e_0$ over $\alpha(0)$, there is exactly one path $\widetilde\alpha$ starting at $e_0$ with $p\circ\widetilde\alpha=\alpha$.
:::
::: proof
Pull back the evenly covered neighbourhoods by $\alpha$. They cover the interval by open sets. Choose a finite partition with mesh smaller than the Lebesgue number. On each closed subinterval the image lies inside a single evenly covered neighbourhood. The starting point selects one sheet. The inverse of $p$ restricted to that sheet supplies a continuous lift on this piece and the starting point for the next. Paste the finitely many pieces. Any other lift of a piece with that starting point must stay in that sheet by connectedness, hence must coincide.
:::

## Lift a whole square {#square}

Suppose $H(t,u)$ is a homotopy of paths with fixed endpoints and we have lifted the bottom edge $H(t,0)$. Pull the evenly covered neighbourhoods back to the square. By the same lemma choose a square grid so fine that each closed cell maps into one such neighbourhood. It suffices to make the diagonal of each cell shorter than the Lebesgue number.

Work across the bottom row from left to right, then proceed upwards row by row. For each cell, the lift at its lower left corner selects a sheet over the chosen neighbourhood. Apply the inverse of the restriction of $p$ to that sheet to lift the whole cell. It agrees on the bottom edge by path uniqueness, and also on any previously lifted left edge by the same argument. Pasting gives a continuous lift of the square.

The two vertical sides map downstairs to constant paths, so their lifts are constant by uniqueness. Thus lifts of endpoint-fixed homotopic paths from the same starting point have the same terminal point and are homotopic with endpoints fixed upstairs.

## Which loops return? {#image}

Write $b_0=p(e_0)$. The induced homomorphism $p_*:\pi_1(E,e_0)\to\pi_1(B,b_0)$ is injective. Indeed a loop whose projection contracts has a lifted contraction starting with that loop. Its final path lifts the constant loop and is therefore constant. This proves the kernel is trivial.

The image consists exactly of classes whose lifts from $e_0$ end at $e_0$. A closed lift represents a preimage class. Conversely a loop in an image class is homotopic to a projected loop, whose lift closes. The square argument transfers closure to the original loop.

For $q_m$, take a loop based at $1$ and let $a(t)$ be its real lift with $a(0)=0$. The path $P((a(t)+j)/m)$ starts at $P(j/m)$ and its $m$th power is the base loop, so uniqueness identifies it as the lift through that point. A loop of winding $k$ closes upstairs exactly when $P((k+j)/m)=P(j/m)$, or $m\mid k$. Thus the image subgroup corresponds to $m\mathbb Z$.

::: compute Track the endpoint sheet
For $q_m$ label the points above $1$ by $j=0,\ldots,m-1$. A loop of winding $k$ lifts from label $j$ to label $j+k$ modulo $m$. Predict how many times you must traverse the loop before its lift first returns to its starting point.
```python
m = 6
for k in (1, 2, -3, 6):
    image = [(j+k) % m for j in range(m)]
    visits = [0]
    while image[visits[-1]] != 0:
        visits.append(image[visits[-1]])
    print(k, image, len(visits))
```
```output
1 [1, 2, 3, 4, 5, 0] 6
2 [2, 3, 4, 5, 0, 1] 3
-3 [3, 4, 5, 0, 1, 2] 2
6 [0, 1, 2, 3, 4, 5] 1
```
The last column gives the first positive number of traversals after which the lift starting at label zero returns there. Relate it to the least positive integer $r$ with $m$ dividing $rk$.
:::

## Exercises {#exercises}

:::: exercise Does the lift close? {#ex-4-1} ★
Under $q_4$ a loop of winding $-6$ lifts from $1$. Find the endpoint and the least positive number of repetitions needed to close.
::: solution
The final label is $-6\equiv2\pmod4$, giving $P(2/4)=-1$. Two traversals have winding $-12$, divisible by four. One traversal fails, so two is minimal.
```check
same((-6)%4,2)
same((-12)%4,0)
```
:::
::::

:::: exercise Exclude branching {#ex-4-2} ★★
Why is $z\mapsto z^2$ from the complex plane to itself not a covering at zero?
::: solution nocheck
The fibre over zero has a single point, so an evenly covered neighbourhood of zero would have just one sheet. Every such neighbourhood contains nonzero complex numbers, each having two distinct preimages. One sheet cannot supply them.
:::
::::

:::: exercise Test a proposed section {#ex-4-3} ★★★
Can a continuous $s:S^1\to S^1$ satisfy $q_m\circ s=\mathrm{id}$ for $m>1$?
::: solution nocheck
Following $s(P(t))$ would give a closed lift of the once-around loop from $s(1)$. From every starting label that loop advances one label modulo $m$. None returns when $m>1$, a contradiction.
:::
::::

## Check yourself {#quiz}

```quiz

? What selects a unique lift of a path under a covering?
- [ ] A choice of speed
- [x] An initial point over the path's starting point
- [ ] A choice of orientation on the base
> The starting point selects the first sheet and the rest follow by continuation.

? What is the image of $(q_3)_*$ in the integers?
- [ ] All integers
- [ ] Only zero
- [x] $3\mathbb Z$
> Exactly the loops with winding divisible by three lift to closed loops.

? Which property follows from the lifted contraction argument for a covering?
- [x] The induced map on fundamental groups is injective
- [ ] Every based loop lifts to a closed loop
- [ ] All fibres are finite
> A loop upstairs whose projection contracts also contracts upstairs.
```
