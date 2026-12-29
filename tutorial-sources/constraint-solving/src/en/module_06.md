---
title: What is the cost of pleasing a tutor?
part: 3
minutes: 55
needs: AllDifferent from Module 5, sums and minima
lead: Two tutors both want the first period in the only room. A third wants to finish before closing. Price the compromises and find every best timetable.
goals:
  - Represent a preference as a penalty on a small scope
  - Derive an optimistic bound for a partial assignment
  - Prune branches while retaining all tied optima
---

## Agree on the trade-offs {#penalties}

Extend C’s availability through period 4. A and B still have only 1 and 2, and D has all four periods. Keep the one-room all-different constraint and no precedence rule. By the [reservation argument](module_05_EN.html#reserve), C and D can only take 3 and 4. Treat these reduced domains and the room constraint as hard requirements. Each soft rule below adds points to minimise. The figures are fictional choices agreed for this event.

| Preference | Penalty | Scope |
| --- | --- | --- |
| Folding wants period 1 | 2 if missed | A |
| Binding wants period 1 | 4 if missed | B |
| Stamping wants period 3 | 1 if missed | D |
| A visitor attends A and C | 1 per idle period in between | A, C |

Write $[P]$ for 1 when P holds and 0 otherwise. In the reduced domains C is always later than A. The total cost is $F=2[A\ne1]+4[B\ne1]+[D\ne3]+C-A-1$. For $(1,2,3,4)$, binding misses the first period, stamping misses 3 and the visitor waits for period 2. That costs $4+1+1=6$. A solution is feasible as soon as it meets the hard requirements, regardless of its score.

## How cheaply could this branch end? {#bound}

For each cost term take its minimum over the current domains of the variables it mentions. Add those minima to get a lower bound L. Every legal completion costs at least that much, term by term. The minima may use incompatible choices. At the root A and B can each claim a zero penalty in isolation, although only one can take period 1. A weak bound is still safe.

The best cost of a complete feasible schedule seen so far is an **upper bound** U on the optimum. In branch and bound discard a branch when $L>U$. If only one optimum is required, after obtaining a feasible incumbent we may also discard $L=U$. We want all ties here, so equality stays in play.

## Start with the more expensive request {#search}

::: compute Check the pruned search against all room orders
```python
from itertools import permutations

domains = [(1, 2), (1, 2), (3, 4), (3, 4)]

def lower(rows):
    a, b, c, d = rows
    return (2 * (1 not in a) + 4 * (1 not in b) + (3 not in d)
            + min(j - i - 1 for i in a for j in c))

def optimise():
    best, winners, cuts = float('inf'), [], []
    def visit(prefix):
        nonlocal best, winners
        rows = [(prefix[i],) if i < len(prefix)
                else tuple(v for v in row if v not in prefix)
                for i, row in enumerate(domains)]
        if not all(rows):
            return
        bound = lower(rows)
        if bound > best:
            cuts.append((prefix, bound))
            return
        if len(prefix) == 4:
            if bound < best:
                best, winners = bound, []
            winners.append(prefix)
            return
        for v in reversed(rows[len(prefix)]):
            visit(prefix + (v,))
    visit(())
    return best, sorted(winners), cuts

best, winners, cuts = optimise()
print(best, winners)
print(cuts)
audit = [(2*(a != 1) + 4*(b != 1) + (d != 3) + c-a-1, (a,b,c,d))
         for a,b,c,d in permutations(range(1, 5)) if a <= 2 and b <= 2]
assert best == min(cost for cost, row in audit)
assert winners == sorted(row for cost, row in audit if cost == best)
```
```output
3 [(2, 1, 3, 4), (2, 1, 4, 3)]
[((1,), 5)]
```
Descending order tries $A=2$ first so B can get 1. The schedules $(2,1,4,3)$ and $(2,1,3,4)$ each cost 3. In the first the visitor waits one period. In the second the stamping tutor pays one point. For $A=1$, forward checking forces B into 2 and the visitor must wait at least one period. Its lower bound is $4+1=5$. Both completions can be skipped. At a leaf every domain is a singleton, so the bound equals the exact cost.
:::

## Ask who bears each point {#review}

The two winners have different consequences. Report the component penalties alongside the total so the organiser can examine the tie. If a tutor truly cannot stay for period 4, remove that value from the domain. A finite inconvenience penalty might willingly be paid. See [Poole and Mackworth on factored optimisation](https://artint.info/3e/html/ArtInt3e.Ch4.S8.html) for the general model.

## Exercises {#exercises}

:::: exercise Price a different order {#ex-6-1} ★
What does $(1,2,4,3)$ cost?
::: solution
Binding misses 1 for four points. Stamping gets 3 and the visitor waits through 2 and 3. The total is $4+2=6$.
```check
same(2*(1!=1)+4*(2!=1)+(3!=3)+4-1-1,6)
```
:::
::::

:::: exercise Strengthen a bound {#ex-6-2} ★★
At the root, combine the two first-period requests into one term and enforce their inequality when minimising it. What bound results if the other terms remain separate?
::: solution
Exactly one of A and B misses 1. Choosing the cheaper miss costs two points. Each other term can separately be zero. The new lower bound is 2, one point short of the optimum.
```check
same(min(2*(i!=1)+4*(j!=1) for i in (1,2) for j in (1,2) if i!=j),2)
```
:::
::::

:::: exercise Value the visitor’s time differently {#ex-6-3} ★★★
Double the visitor’s penalty per idle period. Which of the original winners survives? Could a former loser now win?
::: solution
The row $(2,1,3,4)$ has zero waiting and stays at 3. The other rises to 4. All other costs can only increase or stay put, and they were already at least 6. The winner is unique.
```check
same(sorted((2*(i!=1)+4*(j!=1)+(h!=3)+2*(k-i-1),(i,j,k,h)) for i,j in [(1,2),(2,1)] for k,h in [(3,4),(4,3)])[:2],[(3,(2,1,3,4)),(4,(2,1,4,3))])
```
:::
::::

## Check yourself {#quiz}

```quiz
? What supplies the upper bound in this minimisation?
- [x] A feasible complete timetable
- [ ] A guess about the visitor’s patience
- [ ] An unfinished assignment with a low score
> The true minimum cannot exceed the cost of a feasible candidate.

? Why can independently minimised penalties give a low estimate?
- [ ] Every minimum is negative.
- [ ] They always count a term twice.
- [x] Their cheapest choices may conflict.
> A and B cannot both have their first choice.

? With best cost 3, which branch can be dropped when seeking every optimum?
- [ ] Lower bound 3
- [x] Lower bound 4
- [ ] Lower bound 2
> A lower bound of 4 rules out both improvement and equality.
```
