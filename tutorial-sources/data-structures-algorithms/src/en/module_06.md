---
title: Weighted intervals and dynamic programming
lead: Choosing the first talk to finish lets you hear many talks. What if some talks are worth more to you?
part: 3
minutes: 55
needs: Binary search and induction on a prefix
goals:
  - Construct an example where earliest finish loses value
  - Derive a recurrence with a compatible predecessor
  - Recover an optimal schedule from saved values
---

## The wrong objective {#choice}

Each talk $i$ uses the half-open interval $[s_i,f_i)$ with $s_i<f_i$ and has value $w_i$. You may attend disjoint intervals and leaving exactly at the next start is allowed. If the goal is to attend as many talks as possible, replacing the first talk in an optimal schedule with an earliest finisher leaves the rest feasible. Applying this exchange repeatedly justifies a greedy algorithm.

Let A run from 0 to 2 for value 3, B from 1 to 4 for 9 and C from 2 to 4 for 4. Taking A forces us to give up B. Even adding C gives only 7. The exchange leaves room for C, but its value does not make up for losing B.

## Partition feasible schedules {#split}

Number the talks from 1 in nondecreasing finish order. Let $p(i)$ count earlier finishes at or before $s_i$. Sortedness makes these exactly the first $p(i)$ talks. Write $D[i]$ for the best value among schedules using any subset of the first $i$ talks, including the empty subset.

$$
D[0]=0,\qquad D[i]=\max(D[i-1],\,w_i+D[p(i)]).
$$

If we omit $i$, the earlier optimum is attainable. If we include $i$, everything else must be in the compatible prefix, and **every** schedule from that prefix can be extended with $i$. These two cases cover every possibility and justify both the upper bound and its attainment. Each dependency has smaller index, so one forward pass suffices.

::: compute Append D running from 4 to 6
```python
from bisect import bisect_right
talks = [(0,2,3,'A'), (1,4,9,'B'), (2,4,4,'C'), (4,6,5,'D')]
talks.sort(key=lambda t:t[1])
ends = [t[1] for t in talks]
best, pred = [0], [0]
for i, (s,f,w,name) in enumerate(talks, 1):
    j = bisect_right(ends, s, 0, i-1)
    pred.append(j)
    best.append(max(best[-1], w + best[j]))
plan, i = [], len(talks)
while i:
    if best[i] == best[i-1]:
        i -= 1
    else:
        plan.append(talks[i-1][3])
        i = pred[i]
print(pred, best, plan[::-1])
assert best[-1] == 14
```
```output
[0, 0, 0, 1, 3] [0, 3, 9, 9, 14] ['B', 'D']
```
:::

## Reading the table backwards {#recover}

The upper index in `bisect_right(ends, s, 0, i-1)` is exclusive. This limits the search to the $i-1$ earlier talks and counts every finish at or before the start, including ties. The predecessor counts are 0, 0, 1 and 3. At D, 14 beats 9, so select D and jump to 3. The prefix ending in C has the same value as the one ending in B, so skip C. We reach B and take it. On a tie the code prefers omission. It promises one optimal answer.

Sorting and all the binary searches take $O(n\log(n+1))$ time for $n$ talks. Reconstruction takes $O(n)$ time. The stored tables require linear space.

## Exercises {#exercises}

:::: exercise Change one value {#ex-6-1} ★
Raise C to 7. What changes?
::: solution
A and C give 10, beating B. Appending D yields the new optimum 15.
```check
same(max(3+7,9)+5,15)
```
:::
::::

:::: exercise Closed endpoints {#ex-6-2} ★★
How should the search change if touching intervals conflict?
::: solution nocheck
Count only finishes strictly before the start. Use `bisect_left` with the same search bounds. Now A and C conflict and D conflicts with both B and C.
:::
::::

:::: exercise A second optimum {#ex-6-3} ★★★
Set C to 6. How can a backtracking procedure return all optima?
::: solution nocheck
Follow both branches whenever both equal the current best. Here B and A with C tie at 9, so both can be followed by D. Disjoint pairs of identical positive-value alternatives can double the output count per pair. Enumeration time cannot generally stay linear.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the length of the longest compatible prefix for C?
- [ ] 0
- [ ] 2
- [x] 1
> Only A finishes by minute 2.

? What is $D[0]$?
- [x] 0
- [ ] 1
- [ ] $-\infty$
> An empty schedule is feasible.

? Why store predecessor counts?
- [ ] To sort by start
- [x] To jump over conflicts during recovery
- [ ] To force every tie to be taken
> A jump goes to the last prefix compatible with the chosen talk.
```
