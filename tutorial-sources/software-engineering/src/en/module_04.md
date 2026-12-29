---
title: Change a data format while old clients still run
part: 2
minutes: 55
needs: Modules 1–3 and dictionary records
lead: An older calendar stores the last occupied slot. The new service stores the boundary immediately after it. Plan a migration that can pause, restart and roll back without shifting any booking.
goals:
  - Distinguish a refactoring from a visible behaviour change
  - Design a compatibility window for two formats
  - Check an idempotent conversion against a behavioural invariant
---

## Decide what must stay the same {#preserve}

A **refactoring** changes internal structure while preserving specified observable behaviour. A public format change is visible to clients, so an internal refactoring alone cannot make it compatible. Here a legacy record stores `start` and inclusive `last`. Our current domain model uses `start` and exclusive `end`. Keep the booking identity and the set of occupied slots fixed across conversion.

::: example Test the edge before the middle nocheck
A legacy record with `start=47` and `last=47` occupies one slot. The new end is 48, a boundary beyond the last slot. An earlier booking can end exactly where the next one starts, so `end` need not denote a free slot. Copying the old value into `end` would create an empty booking. For every valid legacy record $(s,l)$ the equality $\{s,\ldots,l\}=[s,l+1)\cap\mathbb Z$ explains the conversion.
:::

## Expand, migrate, contract {#rollout}

Allow both fields in storage. Deploy readers that understand legacy records and flag inconsistent fields. Before any row gains an `end`, pause writes, let in-flight writes finish, then resume writes through an adapter that updates both fields atomically. Otherwise a legacy writer could update `last` on a newly written row, leaving a stale `end` even before backfill starts. If clients reject unknown fields, send each client only the format it understands.

Backfill small batches and verify the invariant. Check the version at write time or lock each row from read to update so stale backfill data cannot overwrite a concurrent edit. After all readers use the new field, continue writing both fields through the agreed rollback window. Remove it only after confirming that no running or rollback version still requires it.

## Make repeated runs safe {#restart}

::: compute Backfill and validate every legal legacy interval
```python
def expand(row):
    s, last = row["start"], row["last"]
    if type(s) is not int or type(last) is not int or not 0 <= s <= last < 48:
        raise ValueError("invalid legacy row")
    end = last + 1
    if "end" in row and (type(row["end"]) is not int or row["end"] != end):
        raise ValueError("conflicting fields")
    return {**row, "end": end}

checked = 0
for s in range(48):
    for last in range(s, 48):
        record = {"id": checked, "start": s, "last": last}
        new = expand(record)
        assert expand(new) == new and new["id"] == checked
        assert list(range(s, last+1)) == list(range(new["start"], new["end"]))
        checked += 1
print(checked, new)
try:
    expand({"start": 8, "last": 9, "end": 9})
except ValueError as error:
    print(error)
else:
    raise AssertionError("disagreement hidden")
```
```output
1176 {'id': 1175, 'start': 47, 'last': 47, 'end': 48}
conflicting fields
```
For valid records the conversion $f$ satisfies $f(f(r))=f(r)$. This is **idempotence**. The test checks all valid intervals for this day size, plus one conflicting record. It makes no claim about a live database. The function expects the old fields during the compatibility window. Once they are removed this particular backfill job must also be retired.
:::

A reviewable change set separates the new reader, the writer switch, backfill and field removal. For each change record the precondition, evidence and reversal plan. A command that restores an older executable cannot recreate deleted data.

## Exercises {#exercises}

:::: exercise Convert an inclusive end {#ex-4-1} ★
A legacy booking starts at 0 and has `last=2`. Give its new end and length.
::: solution
The occupied slots are 0, 1 and 2. The exclusive end and length are both 3.
```check
same(len(range(0,2+1)),3)
```
:::
::::

:::: exercise Detect repeated increment {#ex-4-2} ★★
An alternative implementation sets `end` to one plus the existing `end` if present, or one plus `last` otherwise. Explain its failure starting with `last=10` and no `end`.
::: solution nocheck
The first run produces 11 and the second 12. A retry silently adds a slot. The stable source field must determine the result on every run.
:::
::::

:::: exercise Simulate an old writer {#ex-4-3} ★★★
A row has `last=12` and `end=13`. An old writer changes `last` to 15. Why is preferring `end` dangerous?
::: solution nocheck
A legacy reader considers slots 13 through 15 occupied while the newer reader might offer them to another club. Treat the mismatch as a conflict and reconcile against the authoritative change history before allowing new reservations there.
:::
::::

## Check yourself {#quiz}

```quiz
? What is preserved across this migration?
- [ ] The spelling of each field
- [ ] The number of fields
- [x] The occupied slot set
> The same booking must reserve the same time.

? When can the legacy field be removed?
- [x] Once active and rollback versions no longer need it
- [ ] After one row is converted
- [ ] Before deploying readers
> Old code may still need the original representation.

? What does idempotence give here?
- [ ] Freedom from concurrent edits
- [x] No further change on reapplying the conversion
- [ ] Proof that every record is valid
> It describes repeated application to the same result.
```
