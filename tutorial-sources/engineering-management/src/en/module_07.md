---
title: Project — chair a readiness review
part: 3
minutes: 80
needs: The resource plan, progress ledger and CR7 impact map
lead: A change can fit the calendar if a second engineer joins today. Decide what to authorise now and whether a particular scanner is ready to enter the field trial.
goals:
  - Compare change options at the status date
  - Evaluate evidence against review criteria
  - Record actions, owners and release conditions
---

## Separate the decisions {#project}

At day 9, A, B and D are accepted on the original configuration. C needs the shared engineer until day 11 and E takes two more days. Handover is due on day 16. Operations can accept the original format for this pilot. CR7 would remove manual route annotation, so the reviewer wants three options.

- Defer CR7 and use the existing bench evidence.
- Implement CR7 with the shared engineer after C.
- Bring in a qualified second engineer on day 9 for an extra 8 cost units.

The interface update and build take two engineer-days together. Revised bench work then takes two days with a separate team, including capacity and recovery checks. Assume inputs, importer and revised guide are available when needed and no extra rework. The route needs two days after both reports. Handover takes one more.

## Test the entry criteria {#gate}

Assume the second engineer is authorised. At the day 13 review, require matching bench and fit reports, a recovery demonstration, at least 500 stored records and a recorded disposition of any capacity warning below 550. For this candidate, the expected bench combination is S2, B2, T2, L2 and I2, with a fit report for prototype C1. The submitted bench attachment still names the original S1 and B1 combination. The test lead says a replacement exists. Evaluate the evidence actually available.

::: compute Evaluate dates and review blockers separately
```python
fit_end = 11 + 2
for option, bench_end in [('defer',9), ('shared',11+2+2), ('extra',9+2+2)]:
    entry = max(fit_end, bench_end)
    print(option, entry, entry+3, 16-entry-3)

def blockers(unit, report):
    issues = []
    for key in ['schema','build','procedure','inputs','importer','shell']:
        if report.get(key) != unit[key]:
            issues.append(key)
    for flag in ['bench_pass', 'fit_pass', 'recovered']:
        if report.get(flag) is not True:
            issues.append(flag)
    count = report.get('records')
    if type(count) is not int or count < 500:
        issues.append('capacity')
    elif count < 550 and report.get('disposition') is not True:
        issues.append('warning')
    return issues

unit = dict(schema='S2', build='B2', shell='C1',
            procedure='T2', inputs='L2', importer='I2')
submitted = dict(schema='S1', build='B1', shell='C1',
                 procedure='T1', inputs='L1', importer='I1',
                 bench_pass=True, fit_pass=True, recovered=True,
                 records=520, disposition=False)
print(blockers(unit, submitted))
verified = dict(schema='S2', build='B2', shell='C1',
                procedure='T2', inputs='L2', importer='I2',
                bench_pass=True, fit_pass=True, recovered=True,
                records=535, disposition=True)
print(blockers(unit, verified))
assert blockers(unit, dict(verified, records=499)) == ['capacity']
assert blockers(unit, dict(verified, disposition='False')) == ['warning']
assert blockers(unit, dict(verified, importer='I1')) == ['importer']
assert blockers(unit, dict(verified, fit_pass=False)) == ['fit_pass']
assert blockers(unit, dict(verified, records=550, disposition=False)) == []
```
```output
defer 13 16 0
shared 15 18 -2
extra 13 16 0
['schema', 'build', 'procedure', 'inputs', 'importer', 'warning']
[]
```
The dictionaries summarise several records. A matching shell comes from the fit report. The pass flags refer only to the tested combinations. A missing result or a text string in place of a confirmed pass cannot satisfy the gate. The first result blocks entry, even though the older configuration passed its tests. For the second, assume the test lead retrieved a separate record of a completed S2/B2 run and the reviewer accepted a documented warning response. Relabelling the old file would supply no evidence. The reviewer must inspect the underlying results.
:::

## Deliver the minutes {#deliver}

Submit the three dates, resource assumptions, known premium and a signed decision line for each review. One defensible day 9 decision is to defer unless the benefit warrants the premium and the new engineer is confirmed. If CR7 proceeds in parallel, hold trial entry on the submitted day 13 evidence. Assign the test lead to retrieve or repeat the run and the field lead to verify the actual unit before dispatch. State what happens if this takes another day.

A successful entry review permits F only. At handover reconcile the scan list, final unit, guide, recovery evidence, outstanding actions and depot receipt. Record any approved schedule change alongside the original commitment and current forecast.

## Exercises {#exercises}

:::: exercise Compute the shortfall {#ex-7-1} ★
How late is the shared-engineer option?
::: solution
The revised bench finishes at 15. Trial and handover take three more days, ending at 18, two days late.
```check
same(11+2+2+3-16,2)
```
:::
::::

:::: exercise A late evidence package {#ex-7-2} ★★
Valid evidence is accepted only at 14. Can the field lead still promise day 16 without any other changes?
::: solution
No. Earliest entry is now 14, so the finish is 17. Escalate a one-day slip or seek an approved recovery plan. A forecast update alone cannot authorise skipping checks.
```check
same(max(13,14)+3,17)
```
:::
::::

:::: exercise Test the gate itself {#ex-7-3} ★★★
A matching B2 report contains 499 records, with the warning signed off. What should the reviewer do? How would a 535-record report differ?
::: solution nocheck
499 violates the minimum. A warning disposition addresses only the margin. Hold entry, assign corrective work and repeat the capacity test. At 535 the minimum is met and an accepted disposition can address the warning, provided all other evidence matches.
:::
::::

## Check yourself {#quiz}

```quiz
? Which option implements CR7 and can meet 16 in the stated plan?
- [ ] Defer
- [x] Extra engineer
- [ ] Shared engineer only
> Parallel work makes the two report dates coincide.

? What does a matching build ID establish by itself?
- [x] The cited build identifier agrees.
- [ ] The fit report is correct.
- [ ] The route trial is complete.
> Other claims require their own evidence.

? Who can close the handover on trial entry alone?
- [ ] The second engineer
- [ ] The supplier
- [x] Nobody under the agreed scope
> The route evidence and receipt are still outstanding.
```
