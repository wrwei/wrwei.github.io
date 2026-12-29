---
title: Report progress at a common cut-off
part: 3
minutes: 55
needs: The B-first plan and budget arithmetic
lead: The scanner team has spent less than planned, yet the enclosure is late. Reconcile the accounts with the work actually accepted on day 9.
goals:
  - Separate planned value, earned value and actual cost
  - Forecast from remaining dependencies
  - Track a technical measure alongside progress
---

## Freeze the measurement rule {#status}

At the end boundary of day 9, include work finishing exactly at 9. Use fictional cost units. Credit each short package with zero until its stated evidence is accepted, then credit its full budget. This 0/100 rule is simple but can hide progress inside a long package. Split lengthy work at verifiable intermediate products when planning.

| Package | Planned finish | Budget | Accepted at cut-off | Actual spend |
| --- | --- | --- | --- | --- |
| A | 2 | 20 | Yes | 20 |
| B | 6 | 40 | Yes | 42 |
| C | 9 | 30 | No | 20 |
| D | 9 | 30 | Yes | 28 |
| E | 11 | 20 | No | 0 |
| F | 13 | 20 | No | 0 |
| G | 14 | 10 | No | 0 |

## Reconcile three totals {#earned}

Planned value (PV) is the budget for work scheduled to be complete. Earned value (EV) uses the same budget rates for accepted work. Actual cost (AC) includes spending on unfinished work as well.

::: compute Calculate variances and a fresh finish date
```python
planned = dict(A=2, B=6, C=9, D=9, E=11, F=13, G=14)
budget = dict(A=20, B=40, C=30, D=30, E=20, F=20, G=10)
spent = dict(A=20, B=42, C=20, D=28, E=0, F=0, G=0)
accepted = set('ABD')
cut = 9
pv = sum(budget[j] for j in planned if planned[j] <= cut)
ev = sum(budget[j] for j in accepted)
ac = sum(spent.values())
print(pv, ev, ac, ev-pv, ev-ac)
print(round(ev/pv, 3), round(ev/ac, 3))
remaining_c, fit_days = 2, 2
bench_end = 9
fit_end = cut + remaining_c + fit_days
finish = max(bench_end, fit_end) + 2 + 1
print(finish, 16-finish)
```
```output
120 90 110 -30 -20
0.75 0.818
16 0
```
Spending is 10 below the time-phased plan, but accepted work is 30 behind in budget terms. The cost variance $EV-AC=-20$ includes the 20 spent on C without credit. Ratios $EV/PV$ and $EV/AC$ compare earned work to plan and spending. Use these ratios when the respective denominators are positive.
:::

## Forecast and track performance {#forecast}

The designer now estimates two more days for C. With D accepted, E still takes two days after C, followed by F and G. Finish moves to day 16 with no reserve left. The schedule variance of −30 is in budget units. Only the remaining network gives the two-day slip. Keep the original baseline available for comparison.

Also track offline capacity on the same labelled input set. The route needs 500 records and the team’s early warning level is 550. A build holding 520 passes the minimum with 20 records to spare, yet falls 30 below the warning level. This triggers investigation. Establishing a downward trend would require at least one earlier comparable measurement. Name the build, input revision and engineer responsible for the next run.

## Exercises {#exercises}

:::: exercise Read the cost ledger {#ex-5-1} ★
Which package explains the gap between planned and earned value at day 9?
::: solution
C was due for 30 but has earned zero. All other packages due by the cut-off are accepted.
```check
same(120-90,30)
```
:::
::::

:::: exercise A later cut-off {#ex-5-2} ★★
At day 11 C is accepted after spending a further 12. E has yet to start. No other spending or acceptance changes. Find the three totals.
::: solution
E was planned to finish at 11, so PV rises to 140. C adds 30 to EV, giving 120. AC rises to 122. The cost variance improves to −2 without undoing the delay.
```check
same([120+20,90+30,110+12],[140,120,122])
```
:::
::::

:::: exercise A misleading performance trend {#ex-5-3} ★★★
The next build holds 560 records, but the test used shorter labels. Can the warning be closed? Propose a controlled comparison.
::: solution nocheck
A smaller record can increase capacity with unchanged memory. Re-run both builds with the same label set, starting storage and stop condition. Compare counts and recovered IDs before closing the warning against 550.
:::
::::

## Check yourself {#quiz}

```quiz
? Which includes spending on unfinished C?
- [ ] EV
- [x] AC
- [ ] PV alone
> Spending is recorded as incurred.

? What units does the schedule variance use?
- [ ] Days
- [ ] Records
- [x] Budget units
> It subtracts planned value from earned value.

? Which date should be used for the current forecast?
- [x] 16
- [ ] 14
- [ ] 12
> Remaining work after day 9 takes seven days.
```
