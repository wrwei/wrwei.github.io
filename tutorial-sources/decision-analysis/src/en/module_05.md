---
title: Choose before demand is known
part: 3
minutes: 55
needs: Expected values or weighted averages
lead: An evening timetable may force extra shifts. A budget reviewer asks how the preferred design depends on the chance of that change.
goals:
  - Build comparable scenarios
  - Contrast expected cost and worst regret
  - Price perfect advance information
---

## Hold service obligations fixed {#states}

For a separate budget question, minimise cost among feasible designs. We will restore the preference for longer access in the project. Assume the timetable is either ordinary (L) or busy (H) throughout the lease. In H, extra loading shifts preserve each design’s promised service. The following totals already include the shifts and discounting. D still costs one more than C in each state, so leave it out.

| Design | L | H |
| --- | --- | --- |
| A | 30 | 54 |
| B | 40 | 40 |
| C | 35 | 41 |

Write $p=P(H)$. The expected present costs are $30+24p$, 40 and $35+6p$. Choosing by the lowest expected cost assumes the reviewer is risk neutral over these bills. A risk-averse reviewer might accept a higher mean for a smaller chance of a very large bill. Check any hard spending limit separately against the states it covers.

## What would we lose in hindsight? {#regret}

Regret is the excess over the cheapest design in the realised state. In H, choosing A incurs $54-40=14$ in regret. Minimising the largest regret needs a set of scenarios but no probabilities.

::: compute Compare three selection rules
```python
cost = {'A': (30,54), 'B': (40,40), 'C': (35,41)}
best = [min(column) for column in zip(*cost.values())]
p = 0.4
for design, row in cost.items():
    expected = (1-p)*row[0] + p*row[1]
    regret = [v-b for v,b in zip(row, best)]
    print(design, round(expected, 2), max(row), max(regret))
```
```output
A 39.6 54 14
B 40.0 40 10
C 37.4 41 5
```
C has the lowest mean and smallest maximum regret. B has the lowest worst cost. A reviewer who cannot cover 41 in H may therefore insist on B. Record the chosen rule before showing the table.
:::

## Pay to know the state? {#evpi}

Perfect information before ordering would let us choose A in L and B in H. At $p=0.4$ that costs $0.6(30)+0.4(40)=34$ on average. The best fixed order costs 37.4 in expectation. The difference of 3.4 bounds the expected saving from any forecast that only informs this choice. A forecast delivered after ordering is worthless if we cannot change anything.

## Exercises {#exercises}

:::: exercise Read one row {#ex-5-1} ★
What is C’s regret in each state?
::: solution
In L it pays 5 more than A. In H it pays 1 more than B. Its worst regret is 5.
```check
same([35-30,41-40],[5,1])
```
:::
::::

:::: exercise Find the middle region {#ex-5-2} ★★
For which probabilities does C minimise expected cost, including ties?
::: solution
Comparing with A requires $18p\ge5$. Comparing with B requires $6p\le5$. Both hold on $[5/18,5/6]$.
```check
same(solve(35+6*x-30-24*x,x),[Rational(5,18)])
same(solve(35+6*x-40,x),[Rational(5,6)])
```
:::
::::

:::: exercise A binding cap {#ex-5-3} ★★★
The chosen design must never cost more than 40 in its actual state. Recompute the benefit of a free, perfect forecast at the original probabilities.
::: solution
Only B meets the cap without information. With advance knowledge A in L and B in H both fit. Their average is 34, giving a saving of 6. Changing the feasible policies changed the bound.
```check
near(40-(.6*30+.4*40),6,1e-9)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which design minimises worst cost?
- [ ] A
- [x] B
- [ ] C
> Its bill never exceeds 40 in this model.

? Which cost can be achieved in expectation with perfect foresight at the stated prior?
- [ ] 37.4
- [ ] 30
- [x] 34
> The design can depend on the state.

? What is needed to compute maximum regret?
- [x] The best attainable cost in each state and the chosen row
- [ ] One overall average
- [ ] A forecast accuracy rate alone
> Regret compares alternatives within the same state.
```
