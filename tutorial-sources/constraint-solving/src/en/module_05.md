---
title: Why can two classes reserve two periods?
part: 3
minutes: 60
needs: Arc consistency from Module 2 and counting finite sets
lead: The side room closes. Four demonstrations must now share one room. No tutor has picked a time, yet the last two periods are already spoken for.
goals:
  - Compare a global constraint with its binary decomposition
  - Identify a set of variables that uses every available value in its union
  - Test a candidate by looking for one joint support
---

## The room manager’s argument {#reserve}

On Sunday the studio offers four one-period demonstrations A, B, C and D, with no ordering requirements. Every class uses one room, and just one room is available. A and B finish by period 2. C can run through period 3 and D through period 4. Any period up to and including a class’s deadline is available.

The global constraint $\operatorname{AllDifferent}(A,B,C,D)$ requires four distinct values. Equivalently impose the six pairwise inequalities. Every tuple satisfying all six has four distinct entries, and every tuple with distinct entries satisfies all six. Yet arc consistency on the six pairs deletes nothing. For $C=1$, using 2 for A works on one edge and using 2 for B works on another. They cannot both use 2 in one timetable.

A and B have just two periods between them. They must occupy both. Thus C loses 1 and 2, leaving 3. D must take 4. More generally, for any subset $S$ of variables in an all-different constraint define $U(S)=\bigcup_{X\in S} D_X$. If $\lvert U(S)\rvert<\lvert S\rvert$, too few distinct values are available. If the sizes are equal, any solution uses every value in that union for S. Remove them from all variables outside S in this constraint. Such a tight subset is called a **Hall set**.

## Move the deadlines {#experiment}

The left grid enforces pairwise arc consistency to a fixed point. The right keeps a value only if **one tuple** satisfies the whole all-different constraint with that value in its row. This is generalised arc consistency (GAC) for that constraint. Count the numbered cells in each grid. A cell stands for a possible class–period pair. A timetable selects one cell per row and uses each column once.

::: widget name=studio-slots
Begin with deadlines 2, 2, 3. Lower C’s deadline to 2. Can every remaining value have pairwise support even when there is no timetable? Next set A’s deadline to 1 and watch what a singleton changes.
:::

At the default settings the two counts of surviving cells are 11 and 6. Two timetables remain. Lowering C’s deadline to 2 leaves three demonstrations competing for two periods. All ten original cells survive the pairwise check but the joint test keeps none. Forcing A to 1 then leaves B and C competing for 2 alone. Now even the pairwise check detects failure. The grids continue propagating after the first empty domain to display the full fixed point.

## Project the valid tuples back onto the rows {#projection}

::: compute Check supports by enumerating room orders
```python
from itertools import permutations

def filter_room(deadlines):
    rows = [p for p in permutations(range(1, 5))
            if all(slot <= end for slot, end in zip(p, deadlines))]
    supported = [sorted({p[i] for p in rows}) for i in range(4)]
    return len(rows), supported

for limits in [(2, 2, 3, 4), (2, 2, 2, 4), (2, 2, 4, 4)]:
    print(limits, filter_room(limits))
assert filter_room((1, 2, 3, 4)) == (1, [[1], [2], [3], [4]])
```
```output
(2, 2, 3, 4) (2, [[1, 2], [1, 2], [3], [4]])
(2, 2, 2, 4) (0, [[], [], [], []])
(2, 2, 4, 4) (4, [[1, 2], [1, 2], [3, 4], [3, 4]])
```
All four periods must be used, so checking the 24 permutations suffices here. Projection collects every value that appears in a particular column of an accepted tuple. In the default case A and B can each take 1. The projected sets no longer record that they cannot do so together. Keep the original constraint during search.
:::

## How a larger room problem can be represented {#matching}

Draw classes on the left and periods on the right. Join a class to each of its available periods. A set of edges sharing no endpoint is a **matching**. A matching covering every class witnesses feasibility of this one constraint. A particular edge survives GAC exactly when such a matching includes it. [Régin’s filtering algorithm](https://cdn.aaai.org/AAAI/1994/AAAI94-055.pdf) develops this view to avoid listing permutations. Other rules in a larger problem may still invalidate a matching.

## Exercises {#exercises}

:::: exercise Count the pairs {#ex-5-1} ★
How many binary inequalities replace one all-different over five classes?
::: solution
Each class has four partners, and counting from both ends counts every pair twice. The total is $5\times4/2=10$.
```check
same(sum(i<j for i in range(5) for j in range(5)),10)
```
:::
::::

:::: exercise Leave a hole in the union {#ex-5-2} ★★
A and B may now take only 1 or 3. C and D can run at any of the four times. What can C take?
::: solution
The union for A and B is $\{1,3\}$. Its size matches the number of classes even though the periods are separated. C keeps $\{2,4\}$. D can take whichever of these C leaves.
```check
same({k for i in (1,3) for j in (1,3) for k in range(1,5) for h in range(1,5) if len({i,j,k,h})==4},{2,4})
```
:::
::::

:::: exercise Add a fifth period {#ex-5-3} ★★★
Return to the default deadlines but give D five choices. How many feasible rows are there, and what must change in the lab?
::: solution
A and B still fill 1 and 2. C still takes 3 and D can take 4 or 5, giving four timetables. Generate length-four permutations of five periods with `permutations(range(1, 6), 4)`. One period stays unused.
```check
same(sum(len({i,j,k,h})==4 for i in (1,2) for j in (1,2) for k in (1,2,3) for h in range(1,6)),4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does a numbered cell on the right mean?
- [ ] Every class takes that period.
- [ ] Every solution must use that cell.
- [x] At least one valid room assignment uses it.
> Support is an existence test.

? What changes under the binary decomposition here?
- [ ] The set of complete solutions
- [x] The strength of arc filtering
- [ ] The length of each period
> Different witnesses can pass separate pair checks.

? Which subset proves failure with deadlines 2, 2, 2, 4?
- [x] A, B, C
- [ ] A, D
- [ ] B, C
> The three early classes share just two distinct values.
```
