---
title: Two clerks, one remaining camera
part: 3
minutes: 60
needs: Reading and writing one row, basic directed graphs
lead: Both clerks see a camera in stock. Each approves a loan, yet the counter ends at zero. Which guarantee would have ruled this out?
goals:
  - Recognise a lost update in an interleaving
  - Build a precedence graph for a simple history
  - Use an atomic conditional change and handle failure
---

## What should a transaction preserve? {#history}

A **transaction** groups operations into one unit. Atomicity makes a committed unit take effect as a whole and prevents aborted changes from surviving. Durability protects a successful commit against the failures covered by the system. Isolation constrains what concurrent transactions can observe. Consistency still requires that each transaction, run alone from a legal state, respects the business rules.

A pool starts with one free camera and no promises. At each transaction boundary, free stock must be nonnegative and the sum of free stock and approved loans must equal one. A clerk reads stock, then if positive writes the value read minus one and approves a loan. In a serial run one clerk succeeds and one sees zero. Consider the interleaving below in a simple single-version model.

| Step | A | B | Free |
| --- | --- | --- | --- |
| 1 | Read 1 | | 1 |
| 2 | | Read 1 | 1 |
| 3 | Write 0, approve | | 0 |
| 4 | | Write 0, approve | 0 |

## Could any serial order explain this? {#order}

Two operations from different transactions **conflict** if they access the same item and at least one writes. For each such pair, draw an edge from the transaction that performed the earlier operation to the one that performed the later operation. A’s read precedes B’s write, and B’s read precedes A’s write. The cycle prevents any serial order preserving those conflicts. Both approvals also directly contradict the serial outcomes. Checking only the final counter misses the lost update.

For this read/write model an acyclic graph gives **conflict serialisability**. Choose a topological order. Swap adjacent operations from different transactions that are reversed relative to it. Such a pair cannot conflict, or the edge would force the opposite order. Each swap removes an inversion until transactions are grouped in serial order. Other notions of serialisability and multiversion histories need their own tests.

## Ask for a change and inspect its result {#conditional}

::: compute Put the test inside the update
```python
import sqlite3

db = sqlite3.connect(':memory:', isolation_level=None)
db.executescript('''
CREATE TABLE stock(free INTEGER NOT NULL CHECK(free >= 0));
INSERT INTO stock VALUES (1);
CREATE TABLE promise(who TEXT PRIMARY KEY NOT NULL);
''')
for name in ['Ada', 'Ben']:
    with db:
        db.execute('BEGIN')
        count = db.execute(
            'UPDATE stock SET free=free-1 WHERE free>0').rowcount
        if count == 1:
            db.execute('INSERT INTO promise VALUES(?)', (name,))
    print(name, count)
free, = db.execute('SELECT free FROM stock').fetchone()
loans, = db.execute('SELECT COUNT(*) FROM promise').fetchone()
assert free >= 0 and free + loans == 1
print(free, loans)
```
```output
Ada 1
Ben 0
0 1
```
This serial replay uses one SQLite connection. Each `BEGIN` starts a transaction. On normal exit from `with db`, Python commits the transaction. An exception in the block causes a rollback. The stock table has exactly one row in this example. A successful guarded update reserves the last unit. The approval is in the same transaction so an insertion error can roll both operations back. Only announce success after commit. The replay checks the serial contract. A real concurrent deployment must also handle lock conflicts or aborts, redoing the complete transaction with fresh reads when safe.
:::

## Exercises {#exercises}

:::: exercise Count the promises {#ex-6-1} ★
How far is the bad history from the invariant?
::: solution nocheck
Free is zero and there are two promises, so the sum exceeds the initial capacity by one. Both writes individually pass a nonnegativity check.
:::
::::

:::: exercise One direction only {#ex-6-2} ★★
For $r_A(x),w_A(x),r_B(x),w_B(x)$ list the edges.
::: solution nocheck
Every conflicting pair goes from A to B. Repeated edges collapse to one. The two reads do not conflict and the order A then B is already serial.
:::
::::

:::: exercise Stock split across two rows {#ex-6-3} ★★★
Consider a separate example in which two rooms each have one spare camera. A and B both read the two rows. Each gives away a different camera if the total exceeds one. Can checking only for two writes to one row preserve a reserve of one?
::: solution nocheck
Both can see two, then write different rows and leave zero. This is write skew. Each read of the other room precedes the corresponding write. A serialisable transaction with retry on abort, or coordinating through one shared reserve record, can prevent that history.
:::
::::

## Check yourself {#quiz}

```quiz
? What is lost in the first history?
- [x] One decrement
- [ ] Both approvals
- [ ] The entire table
> Both write the same value computed from one old count.

? Which operations always commute in the simple model?
- [ ] A read and a write of the same item
- [ ] Two arbitrary writes of the same item
- [x] Reads of the same item by different transactions
> Neither read changes the item.

? The guarded update changes zero rows. What follows here?
- [ ] Grant one loan.
- [x] Do not add a promise.
- [ ] Assume a crash.
> No unit was reserved.
```
