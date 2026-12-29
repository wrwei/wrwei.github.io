---
title: Flows, cuts and a shift-planning project
part: 3
minutes: 70
needs: Modules 6 and 7, sums and inequalities
lead: Build a feasible schedule and a matching upper bound. Learn how sending flow backwards can repair an early decision.
goals:
  - Check capacity on each arc and flow conservation at each internal vertex
  - Reroute flow with a residual path
  - Prove optimality by exhibiting a cut
---

## How many units can get through? {#flow}

A **flow network** has directed arcs, a source $s$ and a distinct sink $t$. Each arc $u\to v$ has capacity $c(u,v)\ge0$. Choose a flow $f(u,v)$ between zero and that capacity. At each vertex other than $s,t$, total inflow must equal total outflow. The **value** is the net flow leaving $s$. Assume a finite network and integer capacities throughout this lesson.

Try these five arcs, each of capacity 1.

$$
s\to a,\quad s\to b,\quad a\to b,\quad a\to t,\quad b\to t.
$$

Sending one unit along $s,a,b,t$ leaves no second forward path. But $s,a,t$ and $s,b,t$ could carry two units. A successful method must let us revise the first choice.

## A path that undoes a decision {#residual}

For each original arc make two **residual** options. We can add up to $c-f$ in the forward direction, or cancel up to $f$ by moving backwards. Keep options of positive residual capacity and remember which original arc each changes. This gives the residual network.

::: example The missing second unit nocheck
Travel along $s,b,a,t$ in the residual network. Increase the flows on $s\to b$ and $a\to t$ by one. The step $b\to a$ cancels the flow on $a\to b$. The result is exactly the two separate routes above. No physical arc from $b$ to $a$ was needed.
:::

In general, use a simple residual path from $s$ to $t$. Increase by its smallest residual capacity, the bottleneck. This amount respects every bound. At an internal vertex arrival increases net inflow, even when it cancels outgoing flow. Departure offsets this change. Thus conservation survives and the flow value increases by the bottleneck.

## A matching upper bound {#cut}

A **cut** selects a set $S$ containing $s$ but excluding $t$. Its capacity is the sum of capacities on original arcs going from $S$ to its complement. Sum the net outflows of the vertices in $S$. Internal arcs cancel and conservation makes every term except that at $s$ zero. Write $f(S,\bar S)$ for the sum of flows on arcs leaving $S$, and use the same convention for capacities and the reverse direction. Then

$$
|f|=f(S,\bar S)-f(\bar S,S)\le c(S,\bar S).
$$

::: theorem Max-flow min-cut
The largest feasible flow value equals the smallest cut capacity. With integer capacities, there is a maximum flow with integer entries.
:::

::: proof
Begin with zero flow. Repeatedly augment along residual paths. All entries remain integral, so each step increases the value by at least one. The capacity leaving $\{s\}$ bounds the value, so eventually no residual path to $t$ remains.

Let $S$ be the vertices still reachable from $s$. Every original arc leaving $S$ is saturated, or we could reach its far endpoint. Every original arc entering $S$ has zero flow, or we could traverse it backwards. Thus $|f|=c(S,\bar S)$. Since each cut bounds every flow, the displayed flow and cut must both be optimal.
:::

## A shift planning project {#project}

Four applicants request one shift each. Ana and Bo can only take the morning. Chi can take morning or evening, and Di can only take evening. Initially there is one morning place and two evening places. Build a network with unit arcs from the source to each applicant and from each applicant to each acceptable shift. Give the two arcs from shifts to the sink their respective capacities.

An integral flow gives an assignment because a person can pass at most one unit to one shift. Conversely, every feasible assignment gives such a flow by routing each assigned person from the source to the sink through their shift. We can schedule Ana in the morning and Chi and Di in the evening. Can one more evening place help?

::: compute Enumerate cuts on a small network
For six intermediate vertices there are 64 choices for $S$. This small independent check counts only outgoing arcs across each cut. Larger networks call for an augmenting-path algorithm.
```python
from itertools import product

def minimum_cut(morning, evening):
    choices = {"A": "M", "B": "M", "C": "ME", "D": "E"}
    arcs = [("s", p, 1) for p in choices]
    arcs += [(p, h, 1) for p in choices for h in choices[p]]
    arcs += [("M", "t", morning), ("E", "t", evening)]
    cuts = []
    for bits in product((0, 1), repeat=6):
        S = {"s"} | {v for v, keep in zip("ABCDME", bits) if keep}
        cuts.append(sum(c for u, v, c in arcs if u in S and v not in S))
    return min(cuts)

for m, e in [(1, 2), (1, 3), (2, 2)]:
    print(m, e, minimum_cut(m, e))
```
```output
1 2 3
1 3 3
2 2 4
```
For an extra evening place take $S=\{s,A,B,M\}$. Only the two source arcs to Chi and Di and the morning arc to the sink leave $S$, so its capacity remains 3. An extra morning place admits all four people. Report both a schedule and a cut for each proposed staffing change. A decision maker can verify either pair without trusting your search program.
:::

::: widget name=shifts
Increase the evening capacity to 3. Which part of the cut shows that a fourth person still cannot work? Now change Bo’s availability. The solid lines give an actual assignment and the orange arc list certifies its optimality.

Here is a shortcut for checking the upper bound by hand. Choose which of the two shifts lie in $S$. Include all applicants whose options are entirely in $S$. For any other applicant, leaving them outside costs one source arc, while putting them inside costs at least one outgoing arc. Therefore one of these four choices gives a minimum cut.
:::

## Exercises {#exercises}

:::: exercise Unused capacity {#ex-8-1} ★
An arc has capacity 9 and flow 4. Give the forward and reverse residual capacities.
::: solution
We may add $9-4=5$ forward or cancel 4 in reverse. Using one option changes both capacities.
```check
same(9-4,5)
```
:::
::::

:::: exercise Certify the first network {#ex-8-2} ★★
Give a cut certifying that two units are optimal in the five-arc example.
::: solution
Use $S=\{s\}$. Two arcs of capacity 1 leave it. Thus no value exceeds 2, and the two separate paths attain 2.
```check
same(1+1,2)
```
:::
::::

:::: exercise Add a new option {#ex-8-3} ★★★
Keep one morning and three evening places but allow Bo to work in the evening as well. Prove the new optimum.
::: solution nocheck
Assign Ana to morning and Bo, Chi and Di to evening. This gives value 4. The cut containing only $s$ still has capacity 4, proving optimality. The earlier cut through morning now also crosses the new arc from Bo to evening.
:::
::::

## Check yourself {#quiz}

```quiz
? What does a reverse residual step do?
- [ ] Adds capacity to the original network
- [x] Cancels part of an existing flow
- [ ] Removes a vertex
> The original capacity stays fixed and the original flow decreases.

? A feasible flow has value 8 and a cut capacity is 8. What follows?
- [x] Both are optimal
- [ ] A flow of 9 may exist
- [ ] All network arcs must be saturated
> The cut bounds every feasible value by 8.

? Why do the augmentations in this proof terminate?
- [ ] Each arc can be used only once
- [ ] The original graph must be a tree
- [x] An integer value grows within a finite bound
> An arc can be reused after cancellation. The increasing value supplies the termination argument.
```
