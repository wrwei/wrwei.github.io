---
title: When does a period lose its last support?
part: 1
minutes: 50
needs: Domains and relations from Module 1, Python sets
lead: An exhibition must follow binding. One new booking rules out a marbling time even though its tutor never visits the exhibition. Trace how the news travels.
goals:
  - Test support in each direction of a binary constraint
  - Propagate deletions to a fixed point
  - Give a locally consistent problem with no solution
---

## Look for one witness at a time {#support}

Keep the [Friday rules](module_01_EN.html#relations). The folding group now exhibits its books in E for one whole period after B. A, B and E each start with $\{1,2,3\}$ and C with $\{1,2\}$. The three relations are $A<B$, $B<E$ and $A\ne C$. No direct constraint links E and C.

For the directed arc $X\to Y$, ask whether each $x\in D_X$ has a **support**, some $y\in D_Y$ with $(x,y)\in R_{XY}$. If every value has one, this arc is consistent. To revise it, delete the values lacking support from the **tail** domain. Reversing the arc also reverses the columns of the relation. For $B\to A$ the test on input $(b,a)$ is still $a<b$.

A full solution supplies its own witness at every neighbour. Assuming we have kept all solutions so far, deleting one unsupported value therefore preserves them all. By induction this holds through an entire run.

## Return to a previously checked arc {#queue}

First revise $A\to B$. Period 3 disappears but period 2 has a witness in B’s period 3. Now revise $B\to E$. That very witness disappears. Put $A\to B$ back on the work list so it can remove 2. Once A is forced to 1, C loses 1. All these changes follow from relationships between pairs, with no trial booking.

::: compute Record every domain change
```python
from collections import deque
from operator import lt, gt, ne

domains = {x: {1, 2, 3} for x in 'ABE'}
domains['C'] = {1, 2}
rules = {'AB': lt, 'BE': lt, 'BA': gt, 'EB': gt, 'AC': ne, 'CA': ne}
queue = deque(rules)
while queue:
    arc = queue.popleft()
    x, y = arc
    kept = {i for i in domains[x] if any(rules[arc](i, j) for j in domains[y])}
    if kept == domains[x]:
        continue
    domains[x] = kept
    print(arc, x, sorted(kept))
    if not kept:
        break
    for other in rules:
        if other[1] == x and other not in queue:
            queue.append(other)

assert domains == {'A': {1}, 'B': {2}, 'C': {2}, 'E': {3}}
```
```output
AB A [1, 2]
BE B [1, 2]
BA B [2]
EB E [3]
AB A [1]
CA C [2]
```
The queue begins with both directions of each constraint. A change to X requeues every incoming arc ending at X unless already pending. Including the reverse of the arc just processed costs a redundant check here. Each change removes at least one value and only changes add work. Finite domains guarantee termination. An empty domain proves failure. Otherwise when the queue drains, all arcs are consistent. This is a fixed point of revision.
:::

## A fixed point with an empty solution set {#triangle}

In a separate trial, three demonstrations must use different periods in one room. Give each $\{1,2\}$ and use three pairwise inequalities. Every 1 has a neighbouring 2 and vice versa. No value is deleted. Yet placing any demonstration at 1 forces both others to 2, violating their mutual constraint. Starting at 2 gives the same contradiction. Separate witnesses can disagree when used together.

Compare this queue with [Poole and Mackworth’s consistency algorithm](https://artint.info/3e/html/ArtInt3e.Ch4.S3.html). Their more general formulation indexes a check by a variable and a constraint, which will matter when a single rule covers four classes.

## Exercises {#exercises}

:::: exercise Reverse the order check {#ex-2-1} ★
If $D_A=\{2\}$ and $D_B=\{1,2,3\}$, what survives revision of $B\to A$?
::: solution
We need a smaller A for each candidate in B. Only 3 can follow 2. A test for a larger A would incorrectly retain 1.
```check
same({j for j in (1,2,3) if any(i<j for i in (2,))},{3})
```
:::
::::

:::: exercise Close the gallery early {#ex-2-2} ★★
Limit E to the first two periods. Which values can still support B on each side of the chain?
::: solution
The relation to A leaves $\{2,3\}$ for B. The relation to E leaves only $\{1\}$. The intersection is empty. No further class choices could repair that.
```check
same({j for j in (1,2,3) if any(i<j for i in (1,2,3)) and any(j<k for k in (1,2))},set())
```
:::
::::

:::: exercise Break the triangle {#ex-2-3} ★★★
Remove the constraint between the second and third demonstrations in the two-period trial. How many solutions appear? Do the domains change?
::: solution
The first demonstration can take either value. The other two must both take the opposite one. The solutions are $(1,2,2)$ and $(2,1,1)$. Every value still survives in every domain, even though the solution count changed.
```check
same([(i,j,k) for i in (1,2) for j in (1,2) for k in (1,2) if i!=j and i!=k],[(1,2,2),(2,1,1)])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which domain does revision of $A\to B$ modify?
- [ ] B
- [ ] E
- [x] A
> A is the variable whose values need witnesses.

? Why can an old arc need another visit?
- [ ] The queue creates new periods.
- [x] Its last support may disappear.
- [ ] Order constraints change direction after use.
> A neighbour may shrink because of a different constraint.

? What proves failure at the root?
- [x] An empty domain
- [ ] A domain with two choices
- [ ] A cycle in the constraint graph
> A complete assignment needs one value for every variable.
```
