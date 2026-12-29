---
title: Which class should choose first?
part: 2
minutes: 55
needs: Forward checking and backtracking from Module 3
lead: A stamping demonstration joins the programme in a different room. Choosing the busiest tutor first sounds sensible. Try two other ways to reach the first legal timetable and measure their costs.
goals:
  - Choose a variable by remaining domain size and degree
  - Order its values by immediate deletions
  - Separate search effort from the cost of ranking choices
---

## Draw only the actual conflicts {#graph}

Keep [Saturday’s one-room demonstrations](module_03_EN.html#trial) A, B and C. Stamping D runs in a side room and shares a tutor with C. D can run alongside A or B. All are single periods. Draw an edge between two letters if their periods must differ. The edges are AB, AC, BC and CD. This **constraint graph** also tells us which domains need forward checking after each choice.

| Class | Initial domain | Unassigned neighbours at the root |
| --- | --- | --- |
| A | $\{1,2\}$ | B, C |
| B | $\{1,2\}$ | A, C |
| C | $\{1,2,3\}$ | A, B, D |
| D | $\{1,2,3\}$ | C |

## Two different questions {#order}

The **minimum remaining values** heuristic (MRV) chooses an unassigned variable with the fewest current choices. It gives a fragile decision an early chance to fail. Among ties prefer the largest number of unassigned neighbours, then alphabetical order. A wins the initial tie with B. After $A=1$, B has one choice while C has two and D has three. Recompute the order at every node.

The **least constraining value** heuristic (LCV) ranks the values of the chosen variable. Here we count how many neighbour values forward checking would immediately delete. If choosing C first, period 1 deletes one option each from A, B and D. Period 2 does likewise. Period 3 deletes just one option from D. Try 3 first. Equal scores use the smaller period. This score ignores conflicts among the neighbours themselves.

## Measure the first answer {#compare}

Keep the constraints, forward checking and stopping rule fixed. Change one ordering policy at a time. Count **attempts** when a value is tried, including immediate failures. Count **scores** when the solver evaluates a candidate for LCV. These counts measure different operations and should be reported separately.

::: compute Compare four policies on identical domains
```python
initial = {'C': {1, 2, 3}, 'A': {1, 2}, 'B': {1, 2}, 'D': {1, 2, 3}}
near = {'A': 'BC', 'B': 'AC', 'C': 'ABD', 'D': 'C'}

def first(mrv, lcv):
    attempts = scores = 0

    def visit(dom):
        nonlocal attempts, scores
        if not dom:
            return {}
        def priority(x):
            degree = sum(y in dom for y in near[x])
            return len(dom[x]), -degree, x

        x = min(dom, key=priority) if mrv else next(iter(dom))
        values = sorted(dom[x])
        if lcv:
            scores += len(values)
            values.sort(key=lambda v: sum(v in dom[y] for y in near[x] if y in dom))
        for v in values:
            attempts += 1
            child = {y: options - {v} if y in near[x] else options
                     for y, options in dom.items() if y != x}
            if all(child.values()):
                result = visit(child)
                if result is not None:
                    return {x: v, **result}
        return None

    answer = visit(initial)
    assert all(answer[x] in initial[x] for x in initial)
    assert all(answer[x] != answer[y] for x in near for y in near[x])
    return attempts, scores, tuple(answer[x] for x in 'ABCD')

for mrv in (False, True):
    for lcv in (False, True):
        print(mrv, lcv, first(mrv, lcv))
```
```output
False False (8, 0, (1, 2, 3, 1))
False True (4, 8, (1, 2, 3, 1))
True False (4, 0, (1, 2, 3, 1))
True True (4, 6, (1, 2, 3, 1))
```
The fixed order is C, A, B, D. Its first two C choices each cost a C attempt and a failed A attempt. Ranking values first avoids those four attempts. MRV instead starts at A and takes just four attempts without scoring values. When MRV is already on, computing scores buys no further reduction on this instance. All policies may share unchanged sets safely here because the code never mutates them.
:::

## Keep the other branches {#limits}

Ordering changes which leaf we visit first. Discarding a value because it has a poor score could remove a solution. If the task changes to listing **all** solutions, a pure reordering of values with a fixed variable order and the same filtering traverses the same branches in a different sequence. That extra ranking work now needs another justification. The [Berkeley CS 188 ordering notes](https://inst.eecs.berkeley.edu/~cs188/textbook/csp/ordering.html) give further context for both heuristics.

## Exercises {#exercises}

:::: exercise Recalculate a score {#ex-4-1} ★
Restrict D to $\{1,2\}$. What are C’s LCV scores for periods 1, 2 and 3 at the root?
::: solution
All three neighbours contain 1 and 2. None contains 3. The scores are 3, 3 and 0. C still prefers period 3.
```check
same([sum(v in row for row in [(1,2)]*3) for v in (1,2,3)],[3,3,0])
```
:::
::::

:::: exercise Resolve a new tie {#ex-4-2} ★★
Give A and B all three periods too. Which variable does MRV with our tie rules choose first?
::: solution
Every domain now has size three. C’s degree is three, ahead of A and B at two and D at one. Choose C.
```check
same([len(row) for row in ('BC','AC','ABD','C')],[2,2,3,1])
```
:::
::::

:::: exercise Ask for all schedules {#ex-4-3} ★★★
For the original four domains, predict the number of distinct solutions. Could any LCV score certify the count?
::: solution
A and B must use 1 and 2 in either order. C then takes 3 and D can take either 1 or 2. This yields $2\times1\times2=4$. Immediate deletions alone give no count of joint completions.
```check
same(sum(i!=j and k not in (i,j,h) for i in (1,2) for j in (1,2) for k in (1,2,3) for h in (1,2,3)),4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does MRV rank?
- [ ] Complete solutions by cost
- [x] Unassigned variables
- [ ] Candidate values of C alone
> It compares the sizes of current domains.

? If C goes first, which period does LCV try first?
- [x] 3
- [ ] 2
- [ ] 1
> Only D loses an option when C takes 3.

? Does a lower attempt count establish a faster solver?
- [ ] Yes, every decision takes identical time.
- [ ] Yes, a score costs nothing.
- [x] No, ranking itself has a cost.
> A full comparison also counts filtering, ranking and other work.
```
