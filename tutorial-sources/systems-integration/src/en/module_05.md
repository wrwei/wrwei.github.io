---
title: Who really understood the label?
part: 2
minutes: 50
needs: Verification versus validation and simple fractions
lead: Everyone at the front recognises the poet. A visitor at the back sees only SL. Design a trial that keeps both experiences visible.
goals:
  - Turn a need into an observable task
  - Control learning and assistance during a trial
  - Interpret subgroup results without overgeneralising
---

## Start with the decision {#trial}

U1 asks whether a first-time visitor can identify the speaker before the next tap. The club is deciding whether to retain initials in a two-row room. Give each newcomer a programme listing both poets. Use a recorded reading with voices unfamiliar to participants, five seconds between taps and both poets out of sight. At one preselected switch, record which name the visitor points to, the elapsed time from the tap and any prompt. The programme gives no speaking order. Seat one visitor at a time so that answers cannot be copied.

Define success as the correct name **without help** in strictly less than five seconds. A missing answer counts as unsuccessful when the observation is complete. A broken stopwatch invalidates the timing and calls for investigation. For this exploratory trial agree on at least four successes out of five in each row. This is a local decision rule for ten observations, with no guarantee about future audiences.

## Keep the denominator {#rows}

::: compute Score one complete observation per visitor
```python
front = [(True, t, False) for t in [2, 3, 2, 4, 3]]
back = [(True, t, False) for t in [3, 4, 4, 5]] + [(True, 3, True)]

def count(group):
    return sum(right and t < 5 and not helped
               for right, t, helped in group)

for group in [front, back, front + back]:
    print(count(group), '/', len(group))
assert count(front + back) == 8
assert min(count(front), count(back)) < 4
```
```output
5 / 5
3 / 5
8 / 10
```
The pooled result reaches 80%. The back row misses the agreed threshold. One answer arrived at the next tap, the other needed help. Counting every correct name would give ten successes and erase both difficulties. Keep those observations attached to the failed task.
:::

## Test an explanation {#redesign}

A visitor faced with two identical initials may guess correctly. Score the answer as agreed, then ask what the visitor could read. To compare initials with unique names on one shared board, run separate sessions in random order. Within each row, randomly assign each new visitor to just one design and balance which poet speaks across sessions. Hold the programme and pace fixed. Showing both designs to the same person in fixed order would let the second benefit from practice. A recording also removes some live distractions. Check transfer at a later rehearsal.

## Exercises {#exercises}

:::: exercise The boundary {#ex-5-1} ★
A visitor answers correctly at exactly five seconds without help. Score the trial.
::: solution nocheck
It fails the strict rule. At five seconds the next tap has occurred. The inclusive limit in R1 concerns a different event.
:::
::::

:::: exercise A missing record {#ex-5-2} ★★
One of three successful back-row timings is lost. Can recovering it alone make the row pass?
::: solution
Two known successes plus at most one recovered success still gives three. Preserve the data issue separately from the two observed unsuccessful tasks.
```check
holds(2+1 < 4)
```
:::
::::

:::: exercise A confounded comparison {#ex-5-3} ★★★
All front visitors see names and all back visitors see initials. Names win. Can the difference be attributed to names? Redesign the comparison.
::: solution nocheck
Distance varies with label, so both explanations fit. Assign both designs within each row to distinct newcomers. Compare results within row and retain a check for an effect that differs by distance.
:::
::::

## Check yourself {#quiz}

```quiz
? Who best represents U1?
- [ ] Volunteer who knows the script
- [x] A newcomer with the programme
- [ ] The board developer
> Prior knowledge changes the task.

? Which score determines whether the weaker row passes?
- [ ] 8/10
- [ ] 5/5
- [x] 3/5
> The agreed rule applies separately.

? What can a prompt change?
- [x] Whether the task counts as independent
- [ ] The R1 limit
- [ ] The number of seats
> Record help even if the final answer is correct.
```
