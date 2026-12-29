---
title: Project — should the desk change its shifts?
part: 3
minutes: 85
needs: Mission measures, circulation and decision gates
lead: Two weeks have identical booking totals. Only one puts six students at the door on Monday. Make a pilot recommendation that the workshop and the lecturer can both check.
goals:
  - Compare policies on matched demand traces
  - Test an end-of-week obligation as well as throughput
  - Specify evidence for launching and reversing a pilot
---

## Agree the question before running the trial {#brief}

Can the university serve every booking in two four-day scenarios without adding an inspection to the weekly allowance of 16? The bench can complete at most six inspections per morning and will accept at most six waiting kits at Thursday close. Its storage during the day is large enough for all nine kits. An issue counts as timely readiness in this simplified model only because we assume every issued kit passes the student's trial recording before class. Check that link in the field.

Start each week with one ready, four borrowed and four awaiting inspection. The four initial loans return on Monday morning. Each new issue returns before the following inspection shift. Measure Thursday’s waiting stock before adding any later returns. Process returns, prepare kits, then issue. An unmet booking expires at class time. The fixed roster plans four inspections each day. The flexible roster reads today's bookings and prepares enough for them plus one spare, subject to capacity and available stock.

## Make a prediction for Monday {#trial}

With six bookings the fixed roster can supply only five kits on Monday. To issue six and retain one spare, the flexible plan needs six inspections in addition to the one kit already ready. Write down both end states before running all four days.

::: compute Keep the daily trail as well as the verdict
```python
def trial(bookings, flexible):
    ready, out, queue = 1, 4, 4
    history = []
    for count in bookings:
        queue += out
        out = 0
        plan = max(0, count + 1 - ready) if flexible else 4
        done = min(plan, 6, queue)
        ready += done
        queue -= done
        out = min(ready, count)
        ready -= out
        assert ready + out + queue == 9
        assert min(ready, out, queue) >= 0
        history.append((done, out, ready, queue))
    work = sum(row[0] for row in history)
    served = sum(row[1] for row in history)
    passed = served == sum(bookings) and work <= 16 and queue <= 6
    return history, work, served, passed

for week in [[4]*4, [6,2,6,2]]:
    for flex in (False, True):
        trail, work, served, ok = trial(week, flex)
        print(flex, trail)
        print('inspections', work, 'served', served, 'pass', ok)
assert not trial([8, 2, 4, 2], True)[-1]
```
```output
False [(4, 4, 1, 4), (4, 4, 1, 4), (4, 4, 1, 4), (4, 4, 1, 4)]
inspections 16 served 16 pass True
True [(4, 4, 1, 4), (4, 4, 1, 4), (4, 4, 1, 4), (4, 4, 1, 4)]
inspections 16 served 16 pass True
False [(4, 5, 0, 4), (4, 2, 2, 5), (4, 6, 0, 3), (4, 2, 2, 5)]
inspections 16 served 15 pass False
True [(6, 6, 1, 2), (2, 2, 1, 6), (6, 6, 1, 2), (2, 2, 1, 6)]
inspections 16 served 16 pass True
```
Each tuple holds inspections, new issues, ready stock and waiting stock. The program checks the weekly allowance after generating the roster. A plan that exceeds it is infeasible. On the uneven week the fixed roster ends with two ready kits but misses Monday. Its spare capacity arrived too late. Flexibility moves work to the two peak days and leaves six waiting at the end. It uses the entire allowance, so a further inspection has to displace other work.
:::

## Restrict the recommendation {#recommendation}

Recommend a reversible trial of flexible shifts for these two schedules if the timetable team can send final counts before staffing is fixed. Eight Monday bookings already exceed the maximum of seven issues even with perfect information. Withhold a general promise. Record count timestamps, staff availability, kit IDs and first successful recordings during the trial. If counts arrive late, freeze further bookings and have the desk arrange alternatives before reverting the next roster.

## Your decision record {#submission}

Submit a boundary diagram with the timetable handover, a table of daily balances for both rosters and a one-page decision. Add a run in which two kits stay out on Monday. Keep those separate from new issues and bring them back on Tuesday. In the revised model, count only new issues towards service but include overdue loans in the fleet balance. Identify the first claim affected by the late returns. A reviewer should be able to reproduce the verdict, identify the first missed booking day and explain who accepts the last outstanding loan after the trial.

## Exercises {#exercises}

:::: exercise Reconcile Monday {#ex-7-1} ★
Give the Monday closing states in ready, borrowed, waiting order for the uneven week.
::: solution
Eight await inspection after returns. Fixed prepares four and issues five, leaving (0,5,4). Flexible prepares six and issues six, leaving (1,6,2). Both totals equal nine.
```check
same((0+5+4)-(1+6+2),0)
```
:::
::::

:::: exercise A delayed pair {#ex-7-2} ★★
Do the two late kits in the submission change flexible service on the uneven week? Explain the stock path.
::: solution
Six are still available for inspection on Monday. The closing state becomes (1,8,0), including the two overdue kits. All eight return on Tuesday, restoring the original pre-inspection state. The service verdict survives but the return assumption has failed.
```check
same(4+4-2,6)
```
:::
::::

:::: exercise Remove the reserve {#ex-7-3} ★★★
On the uneven week prepare only enough for bookings. Does the saving justify replacing the flexible plan under the agreed gate?
::: solution
The inspections become 5, 2, 6, 2 and every booking is served. Thursday closes with zero ready and two borrowed. Conservation leaves seven waiting, one above the limit. Saving one inspection transfers work across the trial boundary and fails the gate.
```check
same(9-0-2,7)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is identical in both weeks?
- [x] Total bookings
- [ ] Daily demand
- [ ] Peak demand
> Each schedule sums to sixteen.

? Which observation challenges the readiness proxy?
- [ ] A full Thursday queue
- [ ] An early return
- [x] A student receives a faulty kit
> Issue no longer guarantees a successful recording.

? What makes the flexible policy executable?
- [ ] A Thursday total
- [x] Counts available before each roster closes
- [ ] Removing the return ledger
> The plan uses same-day demand to set capacity.
```
