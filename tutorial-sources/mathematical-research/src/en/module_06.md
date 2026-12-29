---
title: An existence proof for every intermediate value
part: 2
minutes: 80
needs: Bounds from Modules 1 and 5, simple loops and invariants
lead: Now turn necessary inequalities into a complete classification. Give one construction a reader can run by hand, including when no spare vertices are available.
goals:
  - Prove both directions of a feasibility theorem
  - Use a capacity calculation to fill a whole integer interval
  - Derive the minimum leaf count and check its attainability
---

## State the claim before writing the proof {#classification}

The investigation began with a comparison of shapes. It has become a description of all possible measurements. We now have the conditions needed for one exact statement.

::: theorem Feasible measurements for finite trees
Let $n,f,d$ be integers with $n\ge3$, $f\ge2$ and $d\ge2$. Write $d=2h+s$ with $s\in\{0,1\}$. There is a tree on $n$ vertices with exactly $f$ leaves and diameter exactly $d$ if and only if

$$
d+f-1\ \le n\le\ 1+s+fh.
$$
:::

::: proof
**Necessity.** The [lower bound](module_01_EN.html#boundary) counts internal vertices of a diameter path and all leaves. The [upper bound](module_05_EN.html#bound) counts edges covered by the paths from the centre.

**Sufficiency.** Begin at a hub. Attach two arms of lengths $h+s$ and $h$ and another $f-2$ arms of length one, with all arms meeting only at the hub. Their total length is $d+f-2$, so the order is $d+f-1$. There are exactly $f$ leaves. When $f=2$ the hub has degree two and simply lies inside a path.

The number of vertices still needed is $r=n-(d+f-1)$. By the stated inequalities,

$$
0\le r\le (1+s+fh)-(d+f-1)=(f-2)(h-1).
$$

Process the last $f-2$ arms one at a time. Add as many edges as still needed up to $h-1$ extra edges per arm, extending the tip each time. After processing $j$ arms the number still needed is $\max(0,r-j(h-1))$ by induction. For $j=f-2$ it is zero.

Extending a tip turns the old leaf into a degree-two vertex and creates one new leaf, so $f$ stays fixed. The original two arms give a path of length $d$. All other arms have length at most $h$, so every path has length at most $(h+s)+h=d$. The graph is a tree since each added vertex is attached by a single edge. All three measurements are as required.
:::

## Follow every unit in a construction {#example}

Take $(n,f,d)=(15,5,7)$. Here $h=3$, $s=1$ and the possible orders range from 11 through 17. The initial arms are $4,3,1,1,1$. Of the four surplus vertices, two extend the first short arm and two extend the second. The result $4,3,3,3,1$ has total length 14. The two longest arms still total seven.

::: compute Test the boundaries as well as the middle
The routine returns the arm lengths for a feasible triple. It works without division by $h-1$ or $f-2$, so it still works when one of those quantities is zero.
```python
def arms(n, f, d):
    if d < 2 or f < 2:
        return None
    h, s = divmod(d,2)
    if not d+f-1 <= n <= 1+s+f*h:
        return None
    lengths = [h+s,h]
    extra = n-(d+f-1)
    for _ in range(f-2):
        increment = min(h-1,extra)
        lengths.append(1+increment)
        extra -= increment
    assert extra == 0
    return lengths

for n in [10,11,12,15,17,18]:
    print(n, arms(n,5,7))
for f in range(2,10):
    for d in range(2,16):
        for n in range(3,80):
            lengths = arms(n,f,d)
            if lengths is not None:
                assert 1+sum(lengths) == n
                assert len(lengths) == f
                assert sum(sorted(lengths)[-2:]) == d
```
```output
10 None
11 [4, 3, 1, 1, 1]
12 [4, 3, 2, 1, 1]
15 [4, 3, 3, 3, 1]
17 [4, 3, 3, 3, 3]
18 None
```
:::

## Recover a minimum from the classification {#corollary}

For fixed $n,d$ with $2\le d\le n-1$, rearrange the inequalities to get

$$
\left\lceil\frac{n-1-s}{h}\right\rceil
\le f\le n-d+1.
$$

Why is the interval nonempty? Since $n\ge d+1$, the left endpoint is at least two. Also the construction in [Module 1](module_01_EN.html#exercises) gives a tree with $f=n-d+1$. The necessary lower bound therefore puts this value at or above the left endpoint. The theorem makes every integer in the interval attainable. Its lower endpoint gives exactly [the minimum read in Module 4](module_04_EN.html#translate).

Notice the proof order. The two bounds were proved for arbitrary trees. A single special family now supplies the witnesses. Restricting the initial search to that family without the general bounds would have left a gap.

## Exercises {#exercises}

:::: exercise One surplus vertex {#ex-6-1} ★
Build a tree with $n=10,f=4,d=6$. What are its arm lengths?
::: solution
The initial lengths are $3,3,1,1$, with nine vertices. Add one edge to a short arm to obtain $3,3,2,1$.
```check
same(1+sum([3,3,2,1]),10)
```
:::
::::

:::: exercise No freedom left {#ex-6-2} ★★
Which leaf counts occur with $n=12,d=3$? Explain without division by zero.
::: solution
Here $h=s=1$. The bounds on $n$ coincide at $2+f$. Only $f=10$ is feasible. The construction already has the required order without extending any arm.
```check
same(12-2,10)
```
:::
::::

:::: exercise A different construction {#ex-6-3} ★★★
For the worked triple $(15,5,7)$ produce another multiset of arm lengths and prove the resulting tree is not isomorphic to the first.
::: solution
The lengths $4,3,3,2,2$ also sum to 14, with largest two summing to seven. The unique vertex of degree five must be preserved by any isomorphism. Its distances to the leaves form a different multiset, so no isomorphism exists.
```check
same(sum([4,3,3,2,2]),14)
same(4+3,7)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What keeps the diameter from falling during the construction?
- [ ] Every arm has length one at the end.
- [ ] The number of leaves is odd.
- [x] The two original long arms remain in place.
> The original path witnesses distance d throughout.

? What if the number of leaves is two?
- [ ] There is no tree.
- [x] The only possible order is $d+1$.
- [ ] The order may be arbitrarily large for that d.
> The two bounds coincide and the tree is a path.

? What proves there are no gaps in the interval?
- [x] The construction works for every nonnegative integer surplus up to capacity.
- [ ] The two endpoint examples alone.
- [ ] The reported enumeration through seven vertices.
> The remaining demand reaches zero for every permitted input.
```
