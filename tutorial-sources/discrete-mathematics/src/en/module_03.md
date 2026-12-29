---
title: How crowded must a box be?
part: 1
minutes: 45
needs: Modules 1 and 2, division with remainder
lead: Force a repetition without knowing its location. Use the same idea to find a consecutive block whose sum is divisible by a chosen number.
goals:
  - Prove a lower bound on maximum occupancy
  - Construct a configuration that meets the bound
  - Choose boxes by a shared property
---

## An unavoidable queue {#principle}

Seventeen jobs are assigned to five workers. Someone gets at least four jobs. If everyone got at most three there would be at most 15 jobs. Can you guarantee five for someone? The distribution $(4,4,3,3,3)$ rules that out.

::: theorem Pigeonhole principle
For $N$ objects in $b>0$ boxes, one box holds at least $\lceil N/b\rceil$ objects. Here the ceiling is the smallest integer at least as large as its argument.
:::

::: proof
Write $N=bq+r$ with $0\le r<b$. If $r>0$, a limit of $q$ per box would fit only $bq<N$ objects. If $r=0$ and every box had fewer than $q$, the total would be less than $bq=N$. These give the required bounds $q+1$ and $q$ respectively.
:::

Distribute $q$ to every box, then put one extra in each of $r$ different boxes. This **sharpness** construction shows why counting alone cannot force more.

## Invent the boxes {#prefix}

Given $n\ge1$ integers $a_1,\ldots,a_n$, prove that some nonempty consecutive block has sum divisible by $n$. Consecutive is the obstacle. Two numbers with the same remainder have a divisible **difference**. How can a difference describe a block sum?

::: proof
Form the prefix sums $s_0=0$ and $s_k=a_1+\cdots+a_k$. Place the $n+1$ indices in the $n$ boxes labelled by the remainders of $s_k$ upon division by $n$. Two indices $i<j$ meet in a box. Hence $s_j-s_i$ is divisible by $n$. The common beginning cancels, leaving exactly $a_{i+1}+\cdots+a_j$. This block contains at least one term because $j>i$.
:::

::: example A block starting in the middle
For $(2,1,3,2)$ the prefix sums are $(0,2,3,6,8)$. Dividing by 4 gives remainders $(0,2,3,2,0)$. Indices 1 and 3 meet. Their block contains 1 and 3, whose sum is 4.
```check
same([v%4 for v in (0,2,3,6,8)],[0,2,3,2,0])
```
:::

::: compute Store the first visit to each box
A Python slice with bounds $i,j$ includes the entry at index $i$ but stops before $j$. With zero-based indexing it is exactly the required block. Try removing the initial entry for the empty prefix and running the second case again.
```python
def block(values):
    n = len(values)
    assert n > 0
    first = {0: 0}
    total = 0
    for j, value in enumerate(values, 1):
        total += value
        r = total % n
        if r in first:
            return values[first[r]:j]
        first[r] = j
    raise AssertionError("no repeated remainder")

print(block([2, 1, 3, 2]))
print(block([1, 1, 1, 1]))
```
```output
[1, 3]
[1, 1, 1, 1]
```
The proof guarantees a return before the loop finishes. In the all-ones example the entire list is needed, so a guarantee of a shorter block would fail.
:::

## Exercises {#exercises}

:::: exercise Birthday months {#ex-3-1} ★
How many people guarantee at least three born in one month?
::: solution
Two per month accommodate 24. The 25th person forces a third in some month. The even distribution of 24 proves minimality.
```check
same(12*2+1,25)
```
:::
::::

:::: exercise Near neighbours {#ex-3-2} ★★
Choose six distinct integers from 1 through 10. Prove two are consecutive.
::: solution nocheck
Use the five boxes $\{1,2\},\{3,4\},\ldots,\{9,10\}$. Two chosen numbers share a box and every box contains a consecutive pair.
:::
::::

:::: exercise A lattice midpoint {#ex-3-3} ★★★
Prove that among five distinct points with integer coordinates in the plane, two have a midpoint with integer coordinates.
::: solution nocheck
Label each point by the parities of its two coordinates. There are four labels, so two points have matching parities in both coordinates. Each coordinate sum is then even and halving gives integers.
:::
::::

## Check yourself {#quiz}

```quiz
? What is guaranteed for 13 items and four boxes?
- [ ] Every box holds at least three
- [x] Some box holds at least four
- [ ] Some box holds at least five
> The ceiling of $13/4$ is 4 and the loads $4,3,3,3$ attain it.

? How many prefix sums do we use for $n$ terms?
- [x] $n+1$
- [ ] $n-1$
- [ ] $n$
> The empty prefix adds one more sum.

? What does $s_j-s_i$ represent when $i<j$?
- [ ] The sum from 1 through $i$
- [ ] Only the term at $j$ in all cases
- [x] The sum from $i+1$ through $j$
> Exactly the first $i$ terms cancel.
```
