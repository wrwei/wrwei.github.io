---
title: Align a slow word with a fast one
part: 2
minutes: 50
needs: Module 2 and a table of minimum costs
lead: Two workers read the same tile colour at different speeds. A slow start should not force the rest of a word out of step. Find a least-cost alignment and explain its limits.
goals:
  - Specify the start, end and legal moves of a warping path
  - Fill a dynamic programming table and reconstruct a path
  - Explain when a low cost is misleading
---

## Set up the grid {#path}

Assume we have already isolated a **single** spoken word. Each frame is represented by a number between zero and four, as in [Module 2](module_02_EN.html#scale). Use the invented trajectories `R = [0,2,4]` and `B = [4,2,0]`. These examples let us compare algorithms. The trajectories are independent of how the two English words actually sound.

Our observation is $x=(0,0,2,3,4)$. Put its frames in the rows of a grid, a template $y$ in the columns and cost $\lvert x_i-y_j\rvert$ in each cell. Number rows and columns from one. Start at $(1,1)$ and finish at $(n,m)$. Move down, right or diagonally down and right. Every index must be visited. Moving down keeps the same template frame for another observation.

## Pay for the current pair once {#table}

The best path to a cell must arrive from one of its three legal predecessors. Replacing a costly prefix by a cheaper prefix ending at the same predecessor preserves every later move. This gives the [dynamic time warping recurrence](https://www.audiolabs-erlangen.de/resources/MIR/FMP/C3/C3S2_DTWbasic.html).

$$D_{ij}=\lvert x_i-y_j\rvert+\min(D_{i-1,j-1},D_{i-1,j},D_{i,j-1}).$$

Use $D_{00}=0$ and positive infinity elsewhere on row or column zero. This forces payment for the first cell. Here is the **accumulated** table for R. Column headers show template values.

| Row | Input | 0 | 2 | 4 |
| --- | --- | --- | --- | --- |
| 1 | 0 | 0 | 2 | 6 |
| 2 | 0 | 0 | 2 | 6 |
| 3 | 2 | 2 | 0 | 2 |
| 4 | 3 | 5 | 1 | 1 |
| 5 | 4 | 9 | 3 | 1 |

## Walk back from the end {#trace}

At row four, column two, the cost is $1+\min(2,0,5)=1$. At the final cell either of two predecessors can give the optimum. Record a predecessor during the forward pass, preferring the diagonal in a tie, then the cell above, then the cell to the left.

::: compute Trace and independently price each path
```python
def align(obs, ref):
    n, m = len(obs), len(ref)
    assert n and m
    d = {(0,0): 0}
    back = {}
    for i, x in enumerate(obs, 1):
        for j, y in enumerate(ref, 1):
            prev = [(i-1,j-1), (i-1,j), (i,j-1)]
            p = min(prev, key=lambda z: d.get(z, float("inf")))
            d[i,j] = d[p]+abs(x-y)
            back[i,j] = p
    path = []
    end = (n,m)
    while end != (0,0):
        path.append(end)
        end = back[end]
    path.reverse()
    assert sum(abs(obs[i-1]-ref[j-1]) for i,j in path) == d[n,m]
    return d[n,m], path

obs = [0,0,2,3,4]
for ref in ([0,2,4], [4,2,0]):
    print(align(obs, ref))
```
```output
(1, [(1, 1), (2, 1), (3, 2), (4, 2), (5, 3)])
(11, [(1, 1), (2, 2), (3, 2), (4, 2), (5, 3)])
```
R costs one, B costs eleven. The only cost on the chosen R path is pairing 3 with 2. The table takes $O(nm)$ time and space. If only the cost matters, keep two rows. A standard two-row implementation discards the pointers you would need for this immediate traceback.
:::

::: widget name=tile-warp
Set all five observations to 2. Why do both templates cost four? Switch templates and inspect the highlighted path.
:::

## Can a template count tiles? {#limits}

A frame can match many copies of itself for free. This helps with speaking rate, yet two identical words without a known boundary could be mistaken for one extended word. A recogniser also needs a way to choose how many words it heard. We have assumed that answer here.

## Exercises {#exercises}

:::: exercise Rebuild a cell {#ex-3-1} ★
Why is row three, column two zero?
::: solution
The frame matches 2 exactly. The diagonal predecessor costs zero, so no payment is needed anywhere along that prefix.
```check
same(abs(2-2)+min(0,2,2),0)
```
:::
::::

:::: exercise Trace the other winner {#ex-3-2} ★★
Which input pairs with 4 if the final predecessor is directly above?
::: solution
Both 3 and 4 pair with 4. The path costs $0+0+0+1+0=1$.
```check
same(sum(abs(a-b) for a,b in zip([0,0,2,3,4],[0,0,2,4,4])),1)
```
:::
::::

:::: exercise Test identity {#ex-3-3} ★★★
Can different sequences have zero cost? Give a shortest example with unequal lengths.
::: solution
Match `[2]` to `[2,2]` in two cells. Each local cost is zero. This violates the identity requirement for a metric.
```check
same(sum(abs(2-a) for a in (2,2)),0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does a downward move reuse?
- [x] A template frame
- [ ] An observation frame
- [ ] A word boundary
> The column stays fixed.

? Which entry gives the total cost?
- [ ] The smallest entry in the final row
- [ ] The centre of the table
- [x] The bottom right cell
> The specified path must reach both ends.

? What can a tie rule change?
- [ ] The minimum total cost
- [x] Which optimal path is shown
- [ ] Which moves are permitted
> Tied predecessors give the same cost.
```
