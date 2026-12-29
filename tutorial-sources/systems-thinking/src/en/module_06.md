---
title: Who accepts the last return?
part: 3
minutes: 50
needs: Stock conservation and life-cycle decisions
lead: The new lockers open on Monday. A student still holds a kit from Friday. Design a handover that survives a change of desk and a failed launch.
goals:
  - Distinguish transition from final retirement
  - Reconcile identities across two registers
  - Set a rollback point and a closure condition
---

## A service can outlive its equipment {#transfer}

An old desk stops new lending at 17:00 on Friday. Three loans remain open. On Monday a replacement desk issues kits through lockers. Removing the old terminal at 17:01 would leave a question unanswered. Who has authority to accept a return for an old loan, and where is the evidence? **Transition** transfers operating responsibility. **Retirement** closes or transfers remaining obligations before removing a capability.

| Stage | Who may change the record? | Exit evidence |
| --- | --- | --- |
| Freeze | Neither desk, returns held with numbered slips | Signed snapshot and slip count |
| Rehearsal | New desk on a copy only | Every open ID and kit agrees |
| Switch | New desk alone | Slips processed once and receipts checked |
| Close | Old desk read-only until release | Custodian accepts records and open obligations |

## An equal count hides missing and mismatched loans {#compare}

Use immutable loan IDs as keys and kit serial numbers as values. Look for missing and unexpected IDs in both directions, then compare assignments on their intersection. A dictionary keeps only the last value for each key. Compare its size with the original row count before trusting it. Also check that no serial number appears on two open loans.

::: compute Rehearse the switch and process a delayed slip
```python
def register(rows):
    data = dict(rows)
    if len(data) != len(rows) or len(set(data.values())) != len(data):
        raise ValueError('duplicate loan or kit')
    return data

def differences(old, new):
    changed = [k for k in old.keys() & new.keys() if old[k] != new[k]]
    return sorted(old.keys()-new.keys()), sorted(new.keys()-old.keys()), sorted(changed)

old = register([(21,'A'), (22,'B'), (23,'C')])
trial = register([(21,'A'), (22,'D'), (24,'C')])
print(differences(old, trial))
live = old.copy()
assert differences(old, live) == ([], [], [])
for number, kit in [(22,'B'), (22,'B')]:
    if live.get(number) == kit:
        del live[number]
        print('received', number)
    else:
        print('review', number)
print(sorted(live))
```
```output
([23], [24], [22])
received 22
review 22
[21, 23]
```
The rehearsal loses 23, creates 24 and changes 22's kit. Stop and restore the signed snapshot. The corrected copy accepts one slip for 22 and flags the duplicate. In operation retain a history of processed slips and investigate a mismatch against physical custody. The dictionary represents open loans only.
:::

## When can we go back? {#rollback}

Before the switch, the old snapshot plus all slips can reconstruct the state. After new issues, Friday's snapshot alone can show a borrowed kit as available if it was free on Friday. If kit B was returned and reissued, the same snapshot still assigns it to the old borrower. Freeze again and reconcile all new transactions against custody before choosing the authoritative register. Keep a staffed return point until both the data owner and the person taking physical custody confirm transfer.

## Exercises {#exercises}

:::: exercise Count open obligations {#ex-6-1} ★
Three loans were open. Two identical slips arrive for 22. With no other changes how many loans should remain?
::: solution
Two. A slip copy represents no extra physical return. Close 22 once and retain 21 and 23.
```check
same(3-len({22,22}),2)
```
:::
::::

:::: exercise A swap with no missing IDs {#ex-6-2} ★★
The trial lists 21 with B, 22 with A and 23 with C. Which comparison catches it?
::: solution nocheck
Both ID sets and both serial sets agree. Pairwise comparison under each loan ID marks 21 and 22. Neither the counts nor uniqueness checks reveal a swap.
:::
::::

:::: exercise A failed Monday {#ex-6-3} ★★★
Loan 25 for kit B opens after 22 closes. Explain why replaying only the return into Friday's register is dangerous and propose a recovery check.
::: solution nocheck
That replay releases B while the borrower of 25 still holds it. Keep new issues paused, replay the ordered return and issue, then compare active pairs (21,A), (23,C), (25,B) against receipts. Reopen only one writable register.
:::
::::

## Check yourself {#quiz}

```quiz
? Which choice preserves the original during rehearsal?
- [ ] An erased register
- [ ] Two live writers
- [x] An isolated copy of a signed snapshot
> A copy allows rehearsal while preserving the original.

? Which trial loan changed serial?
- [x] 22
- [ ] 23
- [ ] 24
> Loan 22 changes from B to D.

? Which obligation can survive a terminal shutdown?
- [ ] Its screen refresh
- [x] Accepting an old loan back
- [ ] A running fan
> Borrowers still need a return point.
```
