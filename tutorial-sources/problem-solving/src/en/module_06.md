---
title: Averaging over all orders
part: 2
minutes: 65
needs: Finite sets, fractions and permutations
lead: A workshop needs a large group of participants with no conflicting schedules. Count the successes in many different orders to guarantee that one order works well.
goals:
  - Choose a family of objects to average over
  - Count the same pairs in two ways
  - Convert a fractional average into a guaranteed integer result
---

## A selection with no conflicts {#selection}

Each of 20 participants conflicts with at most three others. Conflicts are mutual. How many people can we always select so that no two selected people conflict? Model each participant as a vertex, and join a conflicting pair by an edge. We want an **independent set**, a set of vertices containing no edge.

Pick someone, keep them, and remove them and all their neighbours from further consideration. Repeat. Each choice removes at most four people. So at least five can be kept. Five separate groups of four, with every pair within a group in conflict and no conflicts between groups, show that the guarantee is sharp.

Now suppose we know **every** vertex degree $d(v)$, the number of its neighbours. The maximum degree alone can waste information. In a star with one centre and nine leaves, the maximum is 9 but all nine leaves can be chosen together.

## A rule that uses the order {#first}

Line up the vertices in any order. Mark a vertex if it appears before **all** its neighbours. An isolated vertex always qualifies. If two vertices are adjacent, only the earlier could qualify. Therefore the marked set is independent for every order.

::: example A path on four vertices nocheck
For the path with successive vertices $A,B,C,D$, take the order $B,A,D,C$. Vertex $B$ precedes both neighbours, and $D$ precedes $C$. We mark $B,D$. In the order $A,B,C,D$ we mark only $A$. When judging $C$, its earlier neighbour $B$ disqualifies it even though $B$ was itself unmarked. This particular rule is designed for counting.
:::

## Count marked appearances {#average}

::: theorem A degree-sensitive bound
Every finite simple undirected graph has an independent set of size at least

$$
\left\lceil\sum_v\frac{1}{d(v)+1}\right\rceil .
$$
:::

::: proof
Count pairs $(\pi,v)$ where $\pi$ is one of the $n!$ orders and $v$ is marked in it. For fixed $\pi$, the count is the size $s(\pi)$ of its marked set. For fixed $v$, look only at $v$ and its neighbours. Each of these $d(v)+1$ vertices occurs first among them equally often. Indeed, swapping two names in each order gives a bijection between the two corresponding cases. Thus $v$ is marked in exactly $n!/(d(v)+1)$ orders.

$$
\frac{1}{n!}\sum_\pi s(\pi)=\sum_v\frac{1}{d(v)+1}.
$$

If every order had fewer marks than this average, their sum would be smaller than itself. At least one order meets or exceeds the average, and its integer size is at least the ceiling.
:::

This is also an expectation argument. For a uniformly chosen order, write the count as a sum of zero–one indicators. The mean of the sum equals the sum of the means by the finite count above. The marks at adjacent vertices cannot both occur, so assuming independence would be a mistake.

For the nine-leaf star the sum is $1/10+9/2=4.6$. The result guarantees five vertices. An explicit selection gives nine. Averaging proves existence, and sometimes a more tailored argument gives a better answer.

::: compute Compare the two counts exactly
Use a five-vertex path and list every order. The histogram distinguishes the smallest, average and largest sizes. The calculation uses rational numbers.

```python
from collections import Counter
from fractions import Fraction
from itertools import permutations

vertices = range(5)
neighbours = [{u for u in vertices if abs(v-u)==1} for v in vertices]
sizes = Counter()
for order in permutations(vertices):
    at = {v: i for i, v in enumerate(order)}
    marked = {v for v in vertices if all(at[v] < at[u] for u in neighbours[v])}
    assert all(not (marked & neighbours[v]) for v in marked)
    sizes[len(marked)] += 1

mean = Fraction(sum(s*k for s, k in sizes.items()), sum(sizes.values()))
bound = sum(Fraction(1, 1+len(row)) for row in neighbours)
assert mean == bound
print(sorted(sizes.items()))
print(mean, max(sizes))
```
```output
[(1, 16), (2, 88), (3, 16)]
2 3
```

Any independent set can be placed first in an order. Every member will be marked, because none of its neighbours occurs among those first vertices. This explains why the largest count over all orders is the true maximum independent-set size, even though the mean can be smaller.
:::

::: widget name=path-order
Find a path order that marks A, C and E. Choose the star instead. What happens if its centre is first? If the centre is last? Compare each answer with the mean over the 120 orders.
:::

## Exercises {#exercises}

:::: exercise An empty neighbourhood {#ex-6-1} ★
A graph consists of a triangle and two isolated vertices. Calculate the bound and find an independent set attaining it.
::: solution
The sum is $3/3+2/1=3$. Keep the isolated vertices and any one triangle vertex. No independent set can take two triangle vertices.
```check
same(3//3+2,3)
```
:::
::::

:::: exercise A cycle of five {#ex-6-2} ★★
Find the guarantee on a cycle of length five. Can three vertices be independent?
::: solution
Each degree is 2, so round $5/3$ up to 2. If three were selected, each would need a distinct unselected clockwise successor. There would have to be at least six vertices, a contradiction.
```check
from math import ceil
same(ceil(5/3),2)
```
:::
::::

:::: exercise A weighted workshop {#ex-6-3} ★★★
Each participant $v$ has nonnegative value $w_v$. Give a lower bound for the total value achievable by some independent set.
::: solution nocheck
Give each pair $(\pi,v)$ weight $w_v$. Summing over orders and dividing by $n!$ gives average value $\sum_v w_v/(d(v)+1)$. Some order reaches at least that value. Do not round up unless the total values are integral.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the chance of marking a vertex of degree 4 in a uniform order?
- [ ] $1/4$
- [ ] $1/2$
- [x] $1/5$
> It must come first among itself and four neighbours.

? Which fact is needed to add the means?
- [ ] All marks must be independent.
- [x] The finite sums can be interchanged.
- [ ] Every order must give the same total.
> The order of summation changes neither pairs nor weights.

? The mean number of marks is 3.2. Which statement must hold?
- [x] Some order marks at least four vertices.
- [ ] Every order marks at least four vertices.
- [ ] Exactly four is the maximum.
> If all sizes were at most three, their mean could not exceed three.
```
