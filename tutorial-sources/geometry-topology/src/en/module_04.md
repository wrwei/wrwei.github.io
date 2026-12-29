---
title: Open sets, closed sets and topologies
part: 2
minutes: 55
needs: Sets, complements and Module 3
lead: At the endpoint of a path you can only move in one direction. Deciding which points are nearby depends on the space in which you are allowed to walk.
goals:
  - Prove the rules for unions and intersections of open sets
  - Compute interior, closure and boundary in a specified space
  - Check whether a family of sets defines a topology
---

## Leave room around each point {#open}

In a metric space $X$, a set $U$ is **open** if every $x\in U$ has some radius $r>0$ with $B(x,r)\subseteq U$. The radius can depend on $x$. For instance in $(0,1)$ we can use $r=\min(x,1-x)$, which shrinks near the ends. A set $F$ is **closed** if its complement $X\setminus F$ is open. Both the empty set and $X$ are open and closed.

Every open ball is open. Given $y\in B(x,r)$, set $\delta=r-d(x,y)>0$. For $z\in B(y,\delta)$ the triangle inequality gives $d(x,z)\le d(x,y)+d(y,z)<r$. This small ball around $y$ stays inside the original ball.

::: theorem Combining open sets
An arbitrary union of open sets is open. A finite intersection of open sets is open.
:::

::: proof
A point of a union belongs to some member. A ball in that member works for the whole union. For a point in the intersection of $k\ge1$ open sets, take one radius for each. Their minimum is positive and works for all $k$ sets. The empty union is $\varnothing$ and the empty intersection is $X$.
:::

For infinitely many radii the infimum can be zero. In $\R$, intersect $(-1/n,1/n)$ over all positive integers $n$. Only zero survives and no positive-radius ball fits inside the singleton. Taking complements in the theorem gives the dual rules for closed sets, arbitrary intersections and finite unions.

## Which space are you in? {#relative}

If $Y\subseteq X$ inherits its metric, a ball in $Y$ equals $Y\cap B_X(y,r)$. Thus the **subspace** open sets are exactly $Y\cap U$ for $U$ open in $X$. For the reverse direction of this description, unite the ambient balls chosen at each point of a relatively open set, then intersect that union with $Y$.

For $A\subseteq X$, its **interior** consists of points having a ball contained in $A$. Its **closure** $\overline A$ consists of points whose every ball meets $A$. The **boundary** $\partial A$ consists of points whose every ball meets both $A$ and $X\setminus A$. Hence $\partial A=\overline A\setminus\operatorname{int} A$. These definitions also work using open neighbourhoods in place of balls.

::: example The endpoint changes status
Let $A=[0,1)$, first in $\R$ and then in $Y=[0,2]$. In $\R$ every ball about zero contains a negative number. In $Y$ the ball $B_Y(0,1)$ equals $A$. Also $A=Y\cap(-1,1)$.

| Space | Interior | Closure | Boundary |
|---|---|---|---|
| $\R$ | $(0,1)$ | $[0,1]$ | $\{0,1\}$ |
| $Y$ | $[0,1)$ | $[0,1]$ | $\{1\}$ |
```check
seg=Interval.Ropen(0,1)
holds(seg.interior==Interval.open(0,1))
same_set(seg.boundary,FiniteSet(0,1))
holds(Interval(0,2).intersect(Interval.open(-1,1))==seg)
```
:::

## Forget the radii {#topology}

A **topology** $\mathcal T$ on $X$ is a family of subsets containing $\varnothing,X$ and closed under arbitrary unions and finite intersections. We call its members open. The proof above shows every metric gives a topology. The three distances of Module 3 yield the same topology, since a ball of radius $r$ for any one contains a ball of radius $r/2$ for either other metric about the same point.

For any topological space the same subspace rule defines a topology on $Y\subseteq X$. Intersections with $Y$ commute with unions and nonempty finite intersections. The empty set and $Y$ itself come from $\varnothing$ and $X$. In this generality a point lies in $\overline A$ exactly when every open neighbourhood meets $A$. Indeed a point outside the closure has an open neighbourhood disjoint from $A$, and the union of all such neighbourhoods is the largest open set disjoint from $A$. Its complement is the smallest closed set containing $A$.

::: compute Enumerate topologies on two points
Label the points a and b. The only optional open sets are their singletons. For a finite family checking pairwise unions and intersections suffices once the empty and full sets are present.
```python
from itertools import product

for keep_a, keep_b in product([False, True], repeat=2):
    family = [set(), set("ab")]
    if keep_a:
        family.append({"a"})
    if keep_b:
        family.append({"b"})
    good = all((u | v) in family and (u & v) in family
               for u in family for v in family)
    print(keep_a, keep_b, good)
```
```output
False False True
False True True
True False True
True True True
```
All four choices work. Only the last can come from a metric on two points. A ball of half the distance between the points would make each singleton open.
:::

## Exercises {#exercises}

:::: exercise A closed interval {#ex-4-1} ★
Find the boundary of $[-2,3]$ in $\R$ and show the interval is closed.
::: solution
The complement $(-\infty,-2)\cup(3,\infty)$ is open. Each endpoint has points of both sets in every ball. Other points admit a ball entirely on one side of the boundary. Thus the boundary is $\{-2,3\}$.
```check
same_set(Interval(-2,3).boundary,FiniteSet(-2,3))
```
:::
::::

:::: exercise A missing set {#ex-4-2} ★★
On $X=\{a,b,c\}$, start with $\varnothing,X,\{a,b\},\{b,c\}$. What is the smallest topology containing these?
::: solution nocheck
The two middle-sized sets intersect in $\{b\}$, which must be added. They have union $X$. The new singleton lies inside both, so combining it with either gives sets already present. These five sets form the required topology.
:::
::::

:::: exercise Closure by sequences {#ex-4-3} ★★★
Prove in a metric space that $p\in\overline A$ exactly when some sequence in $A$ tends to $p$.
::: solution nocheck
From each $B(p,1/n)$ choose a point $a_n$ in $A$, possible by the closure condition. The bound $d(a_n,p)<1/n$ proves convergence. Conversely, each ball about the limit contains a tail, so it meets $A$. This gives closure membership even if $p$ itself lies outside $A$.
:::
::::

## Check yourself {#quiz}

```quiz

? Which operation always preserves openness?
- [ ] Countable intersection
- [x] Arbitrary union
- [ ] Complement
> A single open member containing a point supplies a neighbourhood in the union.

? In $[0,1]$ with its usual subspace topology, which set is open?
- [x] $[0,1/2)$
- [ ] $\{0\}$
- [ ] $[0,1/2]$
> Intersect $(-1,1/2)$ with the whole space.

? Which sets are both open and closed in every topological space?
- [ ] All singletons
- [ ] All finite subsets
- [x] The empty set and the whole space
> Each is open by definition and its complement is the other.
```
