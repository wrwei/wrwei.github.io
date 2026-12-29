---
title: Project — release a rehearsal-room booking service
part: 3
minutes: 85
needs: Modules 1–6 and elementary SQL
lead: A rehearsal starts tomorrow. A club has no confirmation and the service has just restarted. Build a reproducible test showing whether a retry preserves the original decision.
goals:
  - Connect requirements to stored facts and executable evidence
  - Inject a failure before commit and lose a reply after commit
  - Produce a release recommendation with explicit limitations
---

## Design for the scenario you will test {#scope}

Build a one-room, one-day prototype for one client namespace. Accept nonempty UTF-8 encodable string request IDs and integer slot boundaries that fit SQLite's signed 64-bit integers. Reject other input shapes before entering the repository. A first request with integer bounds outside $0\le s<e\le48$ gets a recorded `invalid` reply. For a previously seen ID, R4 takes precedence and distinguishes a replay from a conflict. Receipts remain for the life of this test database.

For a fresh ID, an acceptance writes both a booking and a receipt, while `busy` or `invalid` writes only a receipt. Replaying a result or returning `conflict` leaves both tables unchanged. Use an explicit write transaction before the lookup so cooperating writers cannot both observe the same room as free and then insert. Another writer may have to wait or receive a storage error. Keep that error distinct from a genuine `busy` decision about the room.

## A fault on each side of commit {#test}

::: example Predict what each reopened connection will see nocheck
Fail after inserting booking A but before writing its receipt. Rollback should remove the booking. Retry A, commit both records and discard the reply. After reopening the file, retry A again. The original success should return without another booking. A distinct overlapping request B should receive `busy`.
:::

::: compute Run the release rehearsal in a temporary directory
```python
import sqlite3
from pathlib import Path
from tempfile import TemporaryDirectory
from contextlib import closing

def open_room(path):
    if hasattr(sqlite3, "LEGACY_TRANSACTION_CONTROL"):
        return sqlite3.connect(path, autocommit=True)
    return sqlite3.connect(path, isolation_level=None)

def reserve(db, key, s, e, fail=False):
    if type(key) is not str or not key or any(
        type(v) is not int or not -(2**63) <= v < 2**63 for v in (s,e)
    ):
        raise ValueError("bad request shape")
    key.encode("utf-8")
    db.execute("BEGIN IMMEDIATE")
    try:
        row = db.execute(
            "SELECT s,e,status FROM receipt WHERE id=?", (key,)
        ).fetchone()
        if row is not None:
            result = row[2] if row[:2] == (s,e) else "conflict"
        else:
            if not 0 <= s < e <= 48:
                result = "invalid"
            elif db.execute(
                "SELECT 1 FROM booking WHERE s < ? AND e > ? LIMIT 1",
                (e, s)
            ).fetchone():
                result = "busy"
            else:
                result = "accepted"
                db.execute("INSERT INTO booking VALUES(?,?,?)", (key,s,e))
                if fail:
                    raise RuntimeError("interrupted")
            db.execute("INSERT INTO receipt VALUES(?,?,?,?)",
                       (key,s,e,result))
        db.execute("COMMIT")
        return result
    except BaseException:
        if db.in_transaction:
            db.execute("ROLLBACK")
        raise

def report(db, expected):
    rows = db.execute("SELECT * FROM booking ORDER BY s").fetchall()
    records = db.execute("SELECT * FROM receipt ORDER BY id").fetchall()
    assert all(type(s) is int and type(e) is int and 0 <= s < e <= 48
               for _, s, e in rows)
    assert all(x[2] <= y[1] for x,y in zip(rows,rows[1:]))
    assert set(rows) == {(k,s,e) for k,s,e,r in records if r == "accepted"}
    print(rows, len(records))
    assert records == expected

with TemporaryDirectory() as tmp:
    path = Path(tmp) / "room.db"
    with closing(open_room(path)) as db:
        db.execute("CREATE TABLE booking(id TEXT PRIMARY KEY,s INT,e INT)")
        db.execute("CREATE TABLE receipt(id TEXT PRIMARY KEY,s INT,e INT,status TEXT)")
        try:
            reserve(db, "A", 10, 14, fail=True)
        except RuntimeError as error:
            assert not db.in_transaction
            print(error)
        else:
            raise AssertionError("fault was not reached")
    with closing(open_room(path)) as db:
        report(db, [])
        reserve(db, "A", 10, 14)
    with closing(open_room(path)) as db:
        report(db, [("A", 10, 14, "accepted")])
        for key,s,e,want in [
            ("A",10,14,"accepted"), ("A",14,16,"conflict"),
            ("B",11,12,"busy"), ("C",14,16,"accepted"),
            ("D",15,15,"invalid"), ("B",11,12,"busy")
        ]:
            got = reserve(db, key, s, e)
            print(key, got)
            assert got == want
        report(db, [("A", 10, 14, "accepted"), ("B", 11, 12, "busy"),
                    ("C", 14, 16, "accepted"), ("D", 15, 15, "invalid")])
```
```output
interrupted
[] 0
[('A', 10, 14)] 1
A accepted
A conflict
B busy
C accepted
D invalid
B busy
[('A', 10, 14), ('C', 14, 16)] 4
```
The connection leaves transaction control to the explicit SQL statements. For an existing row $[a,b)$ the SQL predicate reads $a<e$ and $b>s$. This is the equivalent overlap rule established in Module 3. The report sorts by start. If each end is at most the next start, then it is at most every later start, so checking adjacent rows suffices. The set comparison in `report` checks that bookings and accepted receipts correspond in both directions. The final assertion also verifies the original parameters and outcomes of all four receipts.
:::

## What would justify a release? {#evidence}

| Claim | Evidence from this rehearsal | Remaining risk |
| --- | --- | --- |
| R1 and R2 | D is invalid, B overlaps and C touches the boundary | A client might convert wall time incorrectly |
| R3 | Empty state after rollback and two accepted intervals at the end | Direct database writes could bypass the service |
| R4 | Retry after reopening and a conflict on altered input | Multiple client namespaces need distinct keys |

This evidence supports a controlled demonstration. The exercise simulates an exception and a discarded result. It does not cut power, load-test the service, time requests or exercise concurrent clients. Before a wider release, run a two-writer test, check client time conversion, rehearse recovery on a copy of committed records and set the monitoring threshold from Module 6. Submit the script, test results and a decision explaining any unmet condition.

## Exercises {#exercises}

:::: exercise Count the receipts {#ex-7-1} ★
Which four request IDs have stored outcomes at the end? Why is the conflict absent as a separate row?
::: solution nocheck
A and C have `accepted`, B has `busy` and D has `invalid`. Changing the parameters of A must not overwrite or duplicate A's original receipt.
:::
::::

:::: exercise Invert the SQL test {#ex-7-2} ★★
If the first comparison were changed to `s <= ?`, what new request would fail with $[10,14)$ already stored?
::: solution nocheck
Try $[8,10)$. The stored start 10 would incorrectly pass the test against the new end 10. The other comparison also passes, so an adjacent booking is rejected.
:::
::::

:::: exercise Plan a concurrent test {#ex-7-3} ★★★
Two callers using different request IDs start identical valid bookings on an empty room. Specify a test accounting for temporary storage contention.
::: solution nocheck
Use separate connections to the same file and a start barrier. Retry transient lock failures with the same IDs under a bound. If both complete, require one `accepted`, one `busy`, one booking and two receipts. Treat exhaustion as an availability failure, not a successful safety test. Repeat with both start orders.
:::
::::

## Check yourself {#quiz}

```quiz
? Which operation models a lost response?
- [ ] Dropping the tables
- [x] Discarding a committed return value
- [ ] Rolling back an unfinished transaction
> The committed facts remain available.

? What must follow the injected pre-commit exception?
- [x] No booking and no receipt for A
- [ ] A booking without a receipt
- [ ] A success receipt alone
> Rollback removes the uncommitted write.

? Which conclusion is supported?
- [ ] All power failures are safe.
- [ ] Every request meets its deadline.
- [x] The exercised histories matched the expected results.
> Only the listed histories were observed.
```
