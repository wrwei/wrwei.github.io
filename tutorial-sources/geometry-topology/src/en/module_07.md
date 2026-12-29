---
title: Connectedness and paths
part: 3
minutes: 65
needs: Suprema, continuous functions and Modules 4–6
lead: Remove one point from a circle and you can still walk between any two remaining points. Removing an interior point from an interval has a different effect. Use this difference to rule out a homeomorphism.
goals:
  - Construct a separation using relatively open sets
  - Prove that path connectedness implies connectedness and derive the intermediate value theorem
  - Use point removal to distinguish spaces
---

## A precise meaning of one piece {#separation}

Place $\{-1,1\}$ inside the real line. Neither singleton is open in $\R$, yet each is open in this two-point space, as the intersection with a suitable open interval. These two disjoint pieces cover the space.

::: definition Separation
A separation of $X$ is a pair of disjoint, nonempty open subsets $U,V$ of $X$ with $X=U\cup V$. A space is **connected** if it admits no separation. Equivalently its only subsets that are both open and closed are $\varnothing$ and $X$, since either member of a separation is the complement of the other.
:::

::: theorem Intervals are connected
Every interval of $\R$ is connected in its usual subspace topology.
:::

::: proof
Suppose an interval has a separation $U,V$. Choose $a\in U$ and $b\in V$, interchanging the labels if needed so $a<b$. The entire $[a,b]$ is in the interval. Put $c=\sup(U\cap[a,b])$. Then $a\le c\le b$.

If $c\in U$, then $c<b$ and openness supplies a point of $U$ slightly to its right in $[a,b]$, contradicting the upper bound. If $c\in V$, then $c>a$ and an open neighbourhood of $c$ in $V$ excludes points of $U$ arbitrarily close to $c$ from below. This contradicts the supremum property. Both possibilities fail.
:::

A continuous image of a connected space is connected. If the image split, the two preimages would be disjoint nonempty open sets covering the domain. In particular a continuous real function on $[a,b]$ takes every value between $f(a)$ and $f(b)$. Any missed intermediate value $m$ would separate the image using the two open rays on either side of $m$. This is the **intermediate value theorem**.

## Drawing a path {#paths}

A **path** from $p$ to $q$ is a continuous map $\gamma:[0,1]\to X$ with $\gamma(0)=p$ and $\gamma(1)=q$. A space is path connected if every pair can be joined by a path. A convex set in Euclidean space is path connected, since convexity means the straight segment $(1-t)p+tq$ stays inside the set.

A path-connected space is connected. In a proposed separation take one endpoint in each open piece. A joining path has connected image because $[0,1]$ is connected. Intersecting the proposed pieces with this image would separate it. This proves the implication. The converse fails in general, so exhibiting paths is a sufficient test.

::: example A missing point as a test
The interval $[0,1]$ and circle $S^1$ are both compact and path connected. If $h:[0,1]\to S^1$ were a homeomorphism, its restriction after deleting $1/2$ and $h(1/2)$ would still be a homeomorphism because both maps restrict continuously.

The punctured interval splits at $1/2$. The punctured circle is a continuous image of $(0,2\pi)$, using the usual parametrisation and a rotation sending $(1,0)$ to the deleted point. It remains connected. The inverse of the restricted map would send a connected space onto a disconnected one. This is impossible.
```check
removed=Interval(0,1)-FiniteSet(Rational(1,2))
holds(removed==Union(Interval.Ropen(0,Rational(1,2)),Interval.Lopen(Rational(1,2),1)))
```
:::

## Connected without a joining path {#sine}

For a concrete failure of the converse, take the graph $G=\{(x,\sin(1/x)):0<x\le1\}$ and add the vertical segment $L=\{0\}\times[-1,1]$. The graph is a continuous image of $(0,1]$, so it is connected. Every point $(0,y)$ of $L$ is a limit of points on the graph. Choose $\theta$ with $\sin\theta=y$ and take $x_n=1/(\theta+2\pi n)$ for sufficiently large $n$. A separation of $G\cup L$ would put $G$ on one side and a nonempty relatively open set on the other. Every such open set meets $G$, a contradiction.

Suppose a path $(x(t),y(t))$ goes from $L$ to $G$. The last time $t_0$ with $x(t_0)=0$ exists since these times form a nonempty closed subset of $[0,1]$, hence a compact set. On any $[t_0,t_1]$ with $t_1>t_0$, the first coordinate attains every value between zero and $x(t_1)>0$. Among these values are arbitrarily small positive numbers with $\sin(1/x)=1$ and others with $\sin(1/x)=-1$. Thus $y(t)$ takes both values arbitrarily close to $t_0$, contradicting continuity. This space is connected but has no path from the segment to the graph.

::: compute Cut two finite networks
Use edges to represent the allowed short paths. Remove vertex 2 from a chain and a loop, then count reachable groups by exploring neighbours.
```python
def groups(edges):
    left = set(range(6)) - {2}
    sizes = []
    while left:
        todo = [left.pop()]
        size = 0
        while todo:
            v = todo.pop()
            size += 1
            neighbours = {w for w in left
                          if (v, w) in edges or (w, v) in edges}
            left -= neighbours
            todo.extend(neighbours)
        sizes.append(size)
    return sorted(sizes)

chain = {(i, i+1) for i in range(5)}
print(groups(chain))
print(groups(chain | {(5, 0)}))
```
```output
[2, 3]
[5]
```
Connectivity here refers to walking along edges. The finite set of vertices alone with its Euclidean subspace topology would be discrete.
:::

## Exercises {#exercises}

:::: exercise A missing irrational {#ex-7-1} ★
Separate the rational numbers $\Q$ in their usual subspace topology using $\sqrt2$.
::: solution nocheck
Intersect $\Q$ with $(-\infty,\sqrt2)$ and $(\sqrt2,\infty)$. Both pieces are relatively open and disjoint, and contain $1$ and $2$ respectively. They exhaust $\Q$ because $\sqrt2$ is irrational.
:::
::::

:::: exercise A guaranteed solution {#ex-7-2} ★★
Show $x^3+x-1=0$ has exactly one solution in $[0,1]$.
::: solution
The polynomial is continuous with values $-1$ and $1$ at the endpoints. The intermediate value theorem supplies a zero. Its derivative $3x^2+1$ is positive, so strict increase rules out any second zero.
```check
p0=x**3+x-1
same(p0.subs(x,0),-1)
same(p0.subs(x,1),1)
same(diff(p0,x),3*x**2+1)
```
:::
::::

:::: exercise Walk around an obstacle {#ex-7-3} ★★★
Prove $\R^2\setminus\{0\}$ is path connected. Why can a single segment fail?
::: solution nocheck
The segment from $(1,0)$ to $(-1,0)$ hits the origin. For arbitrary nonzero $p,q$, choose a point $r$ outside the two lines through zero determined by $p$ and $q$. Such a point exists since a circle meets these lines in at most four points. By noncollinearity, neither the segment from $p$ to $r$ nor the one from $r$ to $q$ passes through zero. Traverse the first on $[0,1/2]$ and the second on $[1/2,1]$, joining continuously at $r$.
:::
::::

## Check yourself {#quiz}

```quiz

? Which space is disconnected?
- [ ] $(0,1)$
- [x] $[-1,0)\cup(0,1]$
- [ ] $[0,1]$
> The two rays at zero separate the middle space.

? What does a continuous map preserve when passing to its image?
- [x] Connectedness
- [ ] All distances
- [ ] Distinctness of points
> A separation of the image would pull back to a separation of the domain.

? What must a path joining $p,q$ satisfy?
- [ ] It has finite length
- [ ] It is injective
- [x] It is continuous with the specified endpoints
> The definition permits retracing, pauses and curves of infinite length.
```
