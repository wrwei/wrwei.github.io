---
title: Project — reopen the lending desk
part: 3
minutes: 80
needs: The event schema, outer joins and transaction boundaries
lead: A checkout fails between two writes. Reopen the database file and report who has each camera, including the one that has never been borrowed.
goals:
  - Encode an invariant about open loans
  - Inject a failure between two writes and verify rollback
  - Distinguish a reopen test from a crash recovery argument
---

## Define the observable result {#contract}

Implement a desk for two devices. A checkout has a unique number, a unit, a borrower and a start day. Keep history after return. For each unit allow at most one row whose return day is missing. A return on the start day is valid. The desk processes events in chronological order and never edits historical dates. Checking arbitrary backdated intervals for overlap would require a stronger rule.

Store the optional return day on the loan this time. A **partial unique index** on item covers just rows with `back IS NULL`. Two active loans for one camera would put the same key in that index twice. A return removes its row from the indexed subset while leaving the row in the table. We also require a receipt entry for each successful checkout issued through our service.

## Audit the failed handover {#replay}

Predict who has camera 17 each time the program prints a report. Ada borrows it. Ben tries to borrow it while Ada still has it. After Ada returns it, the desk fails to issue Ben’s receipt, so he tries again. Camera 18 stays in the cupboard.

::: compute Interrupt the operation after its first write
```python
import sqlite3
from pathlib import Path
from tempfile import TemporaryDirectory

def connect(path):
    db = sqlite3.connect(path, isolation_level=None)
    db.execute('PRAGMA foreign_keys = ON')
    return db

def issue(db, number, who, day, fail=False):
    db.execute('BEGIN')
    try:
        db.execute('INSERT INTO loan VALUES(?,17,?,?,NULL)',
                   (number, who, day))
        if fail:
            raise RuntimeError('receipt unavailable')
        db.execute('INSERT INTO receipt VALUES(?)', (number,))
        db.execute('COMMIT')
    except (RuntimeError, sqlite3.IntegrityError):
        db.execute('ROLLBACK')
        return False
    return True

def report(db):
    return db.execute('''SELECT u.id,l.who FROM unit u
        LEFT JOIN loan l ON l.item=u.id AND l.back IS NULL
        ORDER BY u.id''').fetchall()

with TemporaryDirectory() as tmp:
    path = Path(tmp) / 'desk.db'
    db = connect(path)
    db.executescript('''
    CREATE TABLE unit(id INTEGER PRIMARY KEY);
    INSERT INTO unit VALUES (17),(18);
    CREATE TABLE loan(id INTEGER PRIMARY KEY,
        item INTEGER NOT NULL REFERENCES unit(id),
        who TEXT NOT NULL, start INTEGER NOT NULL, back INTEGER,
        CHECK(typeof(start) = 'integer' AND start >= 1),
        CHECK(back IS NULL OR (typeof(back) = 'integer' AND back >= start)));
    CREATE UNIQUE INDEX active ON loan(item) WHERE back IS NULL;
    CREATE TABLE receipt(id INTEGER PRIMARY KEY REFERENCES loan(id));
    ''')
    issued = issue(db, 81, 'Ada', 1)
    assert issued
    issued = issue(db, 82, 'Ben', 2)
    assert not issued
    print(report(db))
    db.execute('UPDATE loan SET back=3 WHERE id=81 AND back IS NULL')
    issued = issue(db, 82, 'Ben', 4, True)
    assert not issued
    print(report(db))
    issued = issue(db, 82, 'Ben', 4)
    assert issued
    db.close()
    db = connect(path)
    print(report(db))
    assert db.execute('SELECT COUNT(*) FROM loan').fetchone() == (2,)
    assert db.execute('SELECT COUNT(*) FROM receipt').fetchone() == (2,)
    db.close()
```
```output
[(17, 'Ada'), (18, None)]
[(17, None), (18, None)]
[(17, 'Ben'), (18, None)]
```
The first refusal protects Ada. The second reverses an insert that had already succeeded. Reusing 82 succeeds because its uncommitted row was removed. The final join keeps both units. The foreign key alone ensures every receipt has a loan. The reverse direction relies on the transaction and on having no other writers bypass it.
:::

## What survived and why? {#recovery}

The experiment triggers an exception, rolls back explicitly and closes normally. To reason about sudden power loss, consider a separate simplified **write-ahead log** model. Committed updates may still be absent from data pages. Assume uncommitted data never reaches those pages, the log is durable through each acknowledged commit, and each redo record describes the new value. On restart, replay committed updates in log order from a known checkpoint. A log with “81 returned”, commit, “82 borrowed” and no later commit restores only the return. Overwriting with final values in replay order makes repeating the whole replay safe. Systems that allow uncommitted pages on disk also need a way to undo or hide them.

## Submit an audit trail {#deliver}

Generalise `issue` to accept an item. Add a return operation that checks its affected row count. Submit the schema, a table of expected and observed outcomes for duplicate checkout, a return dated before checkout, repeated return and failed receipt, plus an audit query for loans without receipts. State which assertions depend on the service.

## Exercises {#exercises}

:::: exercise Why two rows? {#ex-7-1} ★
After reopening, why does the history contain two loans when the report contains one name?
::: solution nocheck
Loan 81 remains with back equal to 3. Only 82 satisfies the join condition. Unit 18 gets a placeholder with no name.
:::
::::

:::: exercise A second return {#ex-7-2} ★★
Give a conditional update for return day d and loan n. What happens if it runs twice with valid inputs?
::: solution nocheck
Bind (d,n) to `UPDATE loan SET back=? WHERE id=? AND back IS NULL`. The first change removes the active entry. The second affects zero rows. Report that separately from an invalid earlier date rejected by CHECK.
:::
::::

:::: exercise Find an audit gap {#ex-7-3} ★★★
A different writer inserts a valid loan but no receipt. Give a query that reveals it. Can the earlier count check locate the row?
::: solution nocheck
Use `SELECT id FROM loan l WHERE NOT EXISTS (SELECT 1 FROM receipt r WHERE r.id=l.id)`. With the given keys and enforced references, a count mismatch signals a gap, but only the query lists which IDs are missing.
:::
::::

## Check yourself {#quiz}

```quiz
? Which rows enter the unique index?
- [ ] Every historical loan
- [x] Loans with no return day
- [ ] Only returned loans
> The index predicate selects the active subset.

? The receipt fails before commit. Which loan survives this attempt?
- [x] Only the earlier history
- [ ] An active loan for Ben
- [ ] Both active loans
> Rollback reverses this transaction’s insert.

? What does the reopen test demonstrate directly?
- [ ] Every disk failure is recoverable.
- [ ] The engine uses the simplified log algorithm.
- [x] Committed rows persist across a normal close here.
> No actual power failure occurred.
```
