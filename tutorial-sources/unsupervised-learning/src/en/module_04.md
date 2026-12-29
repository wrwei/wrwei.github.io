---
title: Where does a dense group end?
part: 2
minutes: 50
needs: Distances, sets and graph paths
lead: A rare long journey sits apart from two popular bands. Change a radius and watch a group disappear, expand or join another.
goals:
  - Identify core, border and noise points
  - Connect only eligible neighbours
  - Test a density rule against a changing sample
---

## Count observations inside a radius {#core}

The library wants recurring test conditions and a separate review list. DBSCAN uses a radius $\varepsilon$ and a minimum count $m$. The closed neighbourhood $N_i=\{j:d(x_i,x_j)\le\varepsilon\}$ includes the observation itself. A **core** point has at least $m$ rows in its neighbourhood. Draw edges between core points within the radius and take connected components. Each component is the core of one cluster.

Attach a non-core point within the radius of a core as a **border** point. It cannot extend the chain. If two components could claim it, the assignment may depend on processing order. Everything else is **noise** under these settings. Keep its record for inspection.

## Trace a neighbourhood with a one-kilometre radius {#trace}

For 1, 2, 3, 6, 7, 8 and 16 km, set $\varepsilon=1$ km and $m=3$. Counts are 2, 3, 2, 2, 3, 2 and 1. Only 2 and 7 are core. They cannot reach one another and each takes its two neighbours. Increasing the radius to 3 makes 3 and 6 adjacent cores, joining the two bands.

::: compute Expand components in record order
```python
def groups(xs, radius, minimum):
    near = [{j for j, y in enumerate(xs) if abs(x-y) <= radius} for x in xs]
    core = {i for i, row in enumerate(near) if len(row) >= minimum}
    unseen = core.copy()
    labels = [-1]*len(xs)
    count = 0
    while unseen:
        queue = [min(unseen)]
        unseen.remove(queue[0])
        for i in queue:
            for j in sorted(near[i]):
                if labels[j] == -1:
                    labels[j] = count
                if j in unseen:
                    unseen.remove(j)
                    queue.append(j)
        count += 1
    return sorted(core), labels

xs = [1, 2, 3, 6, 7, 8, 16]
for radius in (1, 2, 3):
    print(radius, groups(xs, radius, 3))
assert groups(xs, 1, 3)[1] == [0, 0, 0, 1, 1, 1, -1]
```
```output
1 ([1, 4], [0, 0, 0, 1, 1, 1, -1])
2 ([0, 1, 2, 3, 4, 5], [0, 0, 0, 1, 1, 1, -1])
3 ([0, 1, 2, 3, 4, 5], [0, 0, 0, 0, 0, 0, -1])
```
The search tracks row indices so repeated distances count separately. The first component reaching a shared border keeps it. The all-pairs search is suitable for this small audit. Storing every neighbour set can require quadratic space.
:::

::: widget name=ride-density
Each bar shows a neighbourhood count, with a horizontal line at the minimum. Try radii 1, 2 and 3 with the minimum at 3. Then set the radius to 2 and move the last ride from 16 to 10. Which ride changes from noise to border without becoming core?
:::

## Check the sampling process {#sampling}

A duplicated upload can create artificial density. Distinguish different loans of equal length from repeated imports of one loan. Compare equal observation windows. When a busy route and a sparse route need different radii, one global threshold can join the first too readily or discard the second. Publish coverage along with the clusters.

## Exercises {#exercises}

:::: exercise Raise the count {#ex-4-1} ★
What survives at radius 1 and minimum 4 for the original seven rides?
::: solution
The largest neighbourhood has three members. Without a core there can be no border, so all seven count as noise.
```check
same(max([2,3,2,2,3,2,1]),3)
```
:::
::::

:::: exercise Move the last ride {#ex-4-2} ★★
Set the final ride to 10 and the minimum to 3. At what smallest integer radius does this ride become core?
::: solution
At radius 2 only 8 and 10 qualify. At radius 3 the ride of 7 also enters the neighbourhood. The required radius is 3.
```check
same(sorted([10-x for x in [1,2,3,6,7,8,10]])[2],3)
```
:::
::::

:::: exercise A shared border {#ex-4-3} ★★★
Use 1, 2, 2, 3, 5, 7, 8, 8, 9 with radius 2 and minimum 4. Does 5 join the two sides? Identify the ambiguous assignment.
::: solution
The neighbourhood of 5 contains only 3, 5 and 7. Both 3 and 7 have five neighbours including themselves. Their gap is 4 and no core crosses it. Point 5 can be assigned to either side as a border. It cannot join the components.
```check
same([sum(abs(x-y)<=2 for y in [1,2,2,3,5,7,8,8,9]) for x in [3,5,7]],[5,3,5])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which point can propagate a connection?
- [ ] Any attached point
- [x] A core point
- [ ] Every point near a border
> Expansion uses the neighbourhoods of core points.

? At fixed minimum, what can widening the radius do?
- [x] Turn noise into a core point
- [ ] Remove a core point's own record
- [ ] Reduce every neighbourhood count
> A larger closed ball contains the smaller one.

? The long ride was labelled noise. What conclusion follows?
- [ ] It was never ridden
- [ ] The tyre needs replacing
- [x] It is outside core neighbourhoods at these settings
> Density measures local support under a particular representation.
```
