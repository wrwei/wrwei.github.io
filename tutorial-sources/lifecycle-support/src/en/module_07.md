---
title: Project — keep the exhibition open
part: 3
minutes: 80
needs: The service, spares and withdrawal records from Modules 1–6
lead: A curator wants a guarantee for the opening day of an exhibition. Use two disruption records to test a modest promise and state which changes would invalidate it.
goals:
  - Turn a support proposal into a timetable and a stock decision
  - Search for a feasible plan across several disruption records
  - Explain what to monitor and when to reopen the decision
---

## Agree on a service before costing it {#brief}

Five tours request 3, 4, 4, 2 and 3 guides. A four-unit fleet can draw on up to two spare players. Assume that all six have now passed the handover checks. After each loan a player can serve the next tour unless it is being tested or is down. All content has passed the migration check in [Module 6](module_06_EN.html). Check that every request can be filled on its own departure in each named scenario. The desk can process four loans per departure.

One working core unit needs a charging test during exactly one of departures 2, 3 or 4. Booking those slots costs 0, 1 or 2 points respectively. Failures affect a different unit, either on departures 2 and 3 or on 3 through 5. Each reserve costs four points for the day and remains usable. Choose before the disruption is known.

## Keep the failures in the report {#search}

::: compute Find the lowest cost with zero missed loans in both records
```python
requests = (3,4,4,2,3)
outages = [(0,1,1,0,0),(0,0,1,1,1)]
def missed(stock, slot, down, desk=4):
    return tuple(d-min(d, desk, 4+stock-f-(i == slot))
                 for i,(d,f) in enumerate(zip(requests,down,strict=True),1))

feasible = []
for s in range(3):
    for j in (2,3,4):
        deficits = [sum(missed(s,j,f)) for f in outages]
        cost = 4*s + j-2
        print(s,j,cost,deficits)
        if max(deficits) == 0:
            feasible.append((cost,s,j))
assert min(feasible) == (6,1,4)
print(missed(1,4,outages[0],desk=3))
```
```output
0 2 0 [3, 2]
0 3 1 [3, 2]
0 4 2 [2, 1]
1 2 4 [1, 0]
1 3 5 [1, 1]
1 4 6 [0, 0]
2 2 8 [0, 0]
2 3 9 [0, 0]
2 4 10 [0, 0]
(0, 1, 1, 0, 0)
```
Book one spare and test during departure 4, for six points. Without a spare, the first outage already rules out full service on departures 2 and 3. With one spare, testing during departure 2 conflicts with the first outage. Departure 3 conflicts with both. At departure 4 even a simultaneous outage leaves three units for two people. Two spares allow an earlier test at a higher minimum cost. Reducing desk capacity to three defeats every plan.
:::

## Write the morning briefing {#handover}

Submit the chosen slot, serial numbers of qualified players, desk staffing, a table of worst shortfalls and a rejected cheaper option. Assign the duty manager to compare demand and working stock before each tour. A spare sent for repair or an unsupported title changes the inputs. Recalculate and tell the curator which departures are exposed.

These records are challenges to the plan. No probabilities were supplied, so the comparison yields neither annual availability nor an expected annual cost.

## Exercises {#exercises}

:::: exercise One conflict {#ex-7-1} ★
With one spare and slot 2, how large is the first scenario’s shortfall at departure 2?
::: solution
One. Five units less two unavailable leaves three for four requests.
```check
same(4-(5-2),1)
```
:::
::::

:::: exercise Lose a slot {#ex-7-2} ★★
If slot 4 is cancelled, what is the cheapest plan?
::: solution nocheck
Two spares with slot 2 cost eight. Slot 3 with two costs nine. Both remaining slots need two spares under the first outage.
:::
::::

:::: exercise Question the migration {#ex-7-3} ★★★
Only the tested unit can play one visitor’s title on tour 4. Does the recommended plan still pass?
::: solution nocheck
No. Replace aggregate capacity with a compatibility assignment, qualify another player or move the test, and rerun both scenarios.
:::
::::

## Check yourself {#quiz}

```quiz
? What is chosen before the disruption?
- [ ] The actual outage
- [x] Stock and test time
- [ ] The number of failures observed later
> The same plan must serve both traces.

? Why keep a deficit vector?
- [x] A later surplus cannot fix a missed departure.
- [ ] It shows the likelihood of each outage.
- [ ] It gives repair time for each player.
> Check the promise where demand occurs.

? Which observation reopens the decision?
- [ ] The first scenario occurs exactly as rehearsed.
- [ ] The desk confirms its capacity of four.
- [x] A reserve is no longer qualified.
> Usable capacity is an input to the calculation.
```
