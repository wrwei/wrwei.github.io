---
title: Which designs deserve a comparison?
part: 1
minutes: 45
needs: Ratios, inequalities and Python loops
lead: A campus print room needs a collection point. Decide which combinations can serve the same mission before asking which is best.
goals:
  - Separate constraints from preferences
  - Generate alternatives by combining functions
  - Record a reason for each exclusion
---

## Write a decision statement {#frame}

The print manager has one room for two years. Choose how students will collect sealed packs before placing the fit-out order. Printing and payment stay upstream. Count floor space for circulation and storage inside the room. Count staff time for loading as well as handover. A locker moves work from students’ visits to staff loading rounds. Excluding those rounds would quietly favour automation.

The room must fit within 12 square metres and release at least 100 packs over the agreed test day. A pack counts once at collection. Each design faces the same sequence of requests, with pack sizes, arrival times and staffing rules fixed before the trial. Include enough requests to distinguish the larger designs. Each design must also prevent students from taking another person’s pack. Students also want longer daily access. Extra hours may justify extra expense, but cannot make a room larger. See [Requirements Engineering](../requirements-engineering/index.html) for ways to specify test conditions.

## Combine ways of doing the work {#generate}

List ways to **store** packs (shelf, compartments) and **release** them (clerk, code). An open shelf with a code on the entrance door still exposes other people’s packs, so reject that pairing at design review. Include a split service with staffed oversize collection and coded compartments for standard packs. Its capacity comes from a trial of the combined service. Both routes share loading staff.

| ID | Design | Packs | Area in square metres | Hours |
| --- | --- | --- | --- | --- |
| R | Existing desk | 84 | 8 | 8 |
| A | Extended desk | 100 | 10 | 10 |
| B | Full locker bank | 120 | 12 | 18 |
| C | Split service | 110 | 11 | 14 |
| D | Staffed compartments | 105 | 12 | 12 |
| E | Two banks | 160 | 16 | 18 |

## Keep the rejected rows {#screen}

::: compute Report signed margins
```python
designs = {'R': (84, 8), 'A': (100, 10), 'B': (120, 12),
           'C': (110, 11), 'D': (105, 12), 'E': (160, 16)}
for name, (packs, area) in designs.items():
    margins = (packs - 100, 12 - area)
    print(name, margins, all(m >= 0 for m in margins))
```
```output
R (-16, 4) False
A (0, 2) True
B (20, 0) True
C (10, 1) True
D (5, 0) True
E (60, -4) False
```
These two numerical tests apply only after the design review. For each measure a positive margin means spare capacity. Preserve the units. Adding spare packs to a deficit in square metres has no meaning. A zero margin passes the rule but warrants checking how the quantity was measured. For a missing trial result, mark the design pending and name the evidence needed to admit it.
:::

## Exercises {#exercises}

:::: exercise Read a margin {#ex-1-1} ★
What prevents E from passing?
::: solution
It exceeds the area limit by $16-12=4$ square metres even with 60 spare collections.
```check
same(16-12,4)
```
:::
::::

:::: exercise Allow for measurement error {#ex-1-2} ★★
A survey may have understated each area by up to 0.4 square metres. Which accepted designs are guaranteed to fit?
::: solution
Test the upper ends. A and C reach at most 10.4 and 11.4. B and D may need 12.4, so measure again before treating them as feasible.
```check
same([q for q in [10,12,11,12] if q*10+4<=120],[10,11])
```
:::
::::

:::: exercise Challenge the test {#ex-1-3} ★★★
A hybrid trial collects 20 large and 90 standard packs. A revised day requires 30 large and 70 standard. Can the total alone certify C? Design a discriminating test.
::: solution nocheck
The large-pack desk may stop at 20 even with spare compartments. Replay the revised mix at the agreed arrival times with shared loaders. Check both class counts and log any missed collection.
:::
::::

## Check yourself {#quiz}

```quiz
? Which quantity is a preference here?
- [ ] Maximum permitted area
- [x] Daily access hours
- [ ] Minimum acceptable output
> Longer access can be traded against cost.

? Which design just meets the throughput rule?
- [x] A
- [ ] R
- [ ] C
> Equality is acceptable at 100.

? Why keep R in the record?
- [ ] It must win if cheapest.
- [ ] It passes both rules.
- [x] It exposes the gap in the existing service.
> The baseline falls short by 16 packs.
```
