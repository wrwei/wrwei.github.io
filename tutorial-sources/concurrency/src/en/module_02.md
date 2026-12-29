---
title: Locks, invariants and deadlock
part: 1
minutes: 55
needs: The interleaving model of Module 1
lead: Two transfers move credits in opposite directions. Protect the balance without trapping both workers in a permanent wait.
goals:
  - Identify the critical section that maintains an invariant
  - Construct a circular wait from two local lock orders
  - Prove what a global acquisition order guarantees
---

## Who can see half a transfer? {#transfer}

Two accounts start at 7 and 5. Transfer 3 from A to B by checking the available amount, subtracting 3, then adding 3. The sum goes from 12 through 9 back to 12. The invariant “balances are nonnegative and sum to 12” is a promise at operation boundaries. It need not hold inside a protected operation.

A **mutex** grants ownership to at most one worker at a time. Protect the whole check and transfer with one mutex. A reader computing the sum must take the same mutex across both reads. If it drops the lock between reads and reads A before the transfer and B afterwards, it can report $7+8=15$ even though both individual reads occurred at safe boundaries. Require release on every exit. If a write can fail, restore the invariant before releasing or use a transactional store.

## More locks can reduce progress {#wait}

Suppose there are thousands of accounts. Disjoint transfers could overlap with one lock per account. Let each worker acquire the source lock, then the destination. Worker P owns A and needs B. Worker Q owns B and needs A. Neither releases before owning both. This is a **deadlock**. The wait-for graph has an arrow from each worker to the other.

::: compute Explore lock acquisition without hanging a real process
```python
from functools import lru_cache

def stuck(orders):
    @lru_cache(None)
    def visit(i, j):
        if (i, j) == (3, 3):
            return set()
        moves = []
        for k, (n, other) in enumerate([(i,j), (j,i)]):
            held = orders[1-k][:other] if other < 3 else ''
            if n == 2 or (n < 2 and orders[k][n] not in held):
                moves.append((i+1,j) if k == 0 else (i,j+1))
        if not moves:
            return {(i,j)}
        return set().union(*(visit(*m) for m in moves))
    return sorted(visit(0,0))

print(stuck(('AB','BA')))
print(stuck(('AB','AB')))
```
```output
[(1, 1)]
[]
```
Counters 0, 1 and 2 mean that many locks held. Step 3 completes the transfer and releases both. Each move increases one counter, so exploration terminates. In the first run both can reach 1 together. With a common order, the worker that acquires A can acquire B as well. Its peer must wait for A.
:::

## Rule out an entire class of waits {#order}

Give each lock a distinct permanent rank. Acquire all required locks once each in increasing order, even when credits flow the other way. In a cycle of workers each owns a lock needed by the preceding worker and waits for a strictly higher lock. Following the cycle would give $r_1<r_2<\cdots<r_1$, impossible. This covers waits for these locks under the rule. A worker can still starve if it is repeatedly overtaken. Waiting for a message while holding a lock introduces a different dependency.

## Exercises {#exercises}

:::: exercise An impossible total {#ex-2-1} ★
Release the lock between reads. Read B before the transfer and A afterwards. What total appears?
::: solution
The old 5 plus the new 4 gives 9. No completed state has this total.
```check
same(5+7-3,9)
```
:::
::::

:::: exercise Same account twice {#ex-2-2} ★★
What if A is also the destination and the mutex cannot be acquired twice by its owner?
::: solution nocheck
Requesting it twice can block the worker on itself. Deduplicate the required lock set and handle the transfer as a single-account operation.
:::
::::

:::: exercise Find the missing edge {#ex-2-3} ★★★
P owns A and waits for Q’s reply. Q needs A to produce that reply. Does ranking help?
::: solution nocheck
No. One edge is a message dependency. Copy the request data while locked, release, then wait. On reacquiring A, check whether the state still permits the proposed change.
:::
::::

## Check yourself {#quiz}

```quiz
? Where must the funds check happen?
- [ ] Before acquiring any lock
- [ ] After the lock is released
- [x] Inside the same protected transfer
> An earlier balance can become stale.

? Which state is stuck for opposite lock orders?
- [ ] (0,0)
- [x] (1,1)
- [ ] (2,0)
> Both workers hold the other’s next lock.

? Which outcome remains possible under ordered locking?
- [x] Starvation
- [ ] A cycle solely of strictly increasing lock ranks
- [ ] Two simultaneous owners of one mutex
> Lock order gives no scheduling fairness guarantee.
```
