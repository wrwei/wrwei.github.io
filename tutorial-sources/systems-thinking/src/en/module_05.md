---
title: What should the pilot decide?
part: 2
minutes: 50
needs: Basic averages and the service boundary in Module 2
lead: The workshop can test one bay before ordering ten. Price the right to change the design and identify decisions that the trial cannot reverse.
goals:
  - Compare sequential, iterative and incremental work
  - Define evidence for a commitment decision
  - Value information under explicit assumptions
---

## Follow the service past delivery {#lives}

The **life cycle** covers the service from identifying a need through development, production, transition, use, support and retirement. At concept stage ask whether moving the desk closer to class would suffice. During development try the largest cases in the proposed bays. In service someone must replace broken trays. At retirement someone must reconcile outstanding loans. A cheap sealed bay may increase the cost of replacement throughout use.

Choose the order of work by asking when learning can still change a decision. A sequential order makes sense for cutting an approved frame after its dimensions are fixed. Iterate the latch design on the same prototype until users can operate it. Deliver incrementally by opening one functioning bay and later adding nine. A mock-up that cannot lend anything supports iteration but delivers no service increment.

## Quantify a choice before locking it in {#option}

Use thousands of budget units over one common operating period, with no discounting. A standard installation costs 100 including common support and removal. If a forthcoming case type is too large, later modification adds 40. Adjustable bays cost 114 in total and fit either type. Assume a 30% chance of the large type. A trial costing six reveals the type perfectly before ordering and causes no delay. These are teaching assumptions.

::: compute Compare costs in each possible future
```python
plans = {'standard': (100, 140), 'adjustable': (114, 114),
         'trial': (106, 120)}
for chance in (0, 30, 80):
    costs = {name: ((100-chance)*small + chance*large)/100
             for name, (small, large) in plans.items()}
    print(chance, costs, min(costs, key=costs.get))
```
```output
0 {'standard': 100.0, 'adjustable': 114.0, 'trial': 106.0} standard
30 {'standard': 112.0, 'adjustable': 114.0, 'trial': 110.2} trial
80 {'standard': 132.0, 'adjustable': 114.0, 'trial': 117.2} adjustable
```
After the trial choose standard bays for a small case and adjustable bays for a large one. At 30% the best immediate commitment costs 112 on average. With perfect information the expected installation cost is $0.7(100)+0.3(114)=104.2$. The information is worth at most $112-104.2=7.8$, leaving an expected saving of 1.8 after the trial fee. At 80% ordering adjustable bays immediately wins. Expected expenditure alone ignores a hard spending ceiling.
:::

## Specify a decision gate {#gate}

Suppose the university now adds an evidence requirement to the cost comparison. This **decision gate** names an owner, required evidence, alternatives and a deadline. The purchasing lead will authorise a standard order only if the supplier confirms the case revision and a witnessed insertion and removal test succeeds before the order closes. If the revision is unknown, the perfect-information assumption fails. Seek a later order date or evaluate adjustable bays against the ceiling. Pair each commitment with a later check, as in the [MBSE life cycle lesson](../mbse/MBSE_Module2_SELifecycle_EN.html).

## Exercises {#exercises}

:::: exercise The large case arrives {#ex-5-1} ★
How much does the trial policy save over modifying a standard installation in this future?
::: solution
Pay six for the trial and 114 for adjustable bays. Against 140 the saving is 20. This is conditional on the large type.
```check
same(140-(6+114),20)
```
:::
::::

:::: exercise A spending ceiling {#ex-5-2} ★★
No possible bill may exceed 115. Which policy is acceptable?
::: solution
Compare worst bills of 140, 114 and 120. Only immediate adjustable bays satisfy the ceiling even though the trial has a lower mean at 30%.
```check
same(max(106,120),120)
```
:::
::::

:::: exercise A misclassified case {#ex-5-3} ★★★
At 30%, one in four large cases is mistaken for small. All small cases are identified correctly. Keep the trial fee. Comparing the three original policies on mean cost alone, should the decision change?
::: solution
Misclassification adds $140-114=26$ to the correct large-case branch. Both branches pay the same trial fee. The chance of this error is $0.30(0.25)=0.075$. Add $0.075(26)=1.95$ to 110.2 to reach 112.15. Ordering standard bays immediately costs 112 on average, narrowly beating the trial. If the evidence gate also applies, the immediate standard order may be unavailable. Check feasibility before committing.
```check
same(11020+3*26*100//40,11215)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What delivers a service increment?
- [ ] A latch sketch
- [x] One bay taking real bookings
- [ ] A supplier meeting
> An increment adds usable capability.

? Why is the trial valuable here?
- [x] The order can still change
- [ ] It guarantees lower cost in each future
- [ ] It removes support duties
> Learning has value when there is an action left to take.

? Which expense survives retirement planning?
- [ ] Only purchase
- [ ] Only prototyping
- [x] Removal and reconciliation
> Ending operation still consumes resources.
```
