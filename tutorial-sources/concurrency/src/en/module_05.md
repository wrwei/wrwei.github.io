---
title: A counter that retries
part: 2
minutes: 55
needs: Atomic steps and linearisation points
lead: A gate reads zero. Another gate finishes before the first can publish its new value. Use a conditional atomic update to detect the stale calculation and find out who is guaranteed to make progress.
goals:
  - Trace a compare-and-swap loop
  - Separate safety from different progress guarantees
  - Construct a history that fools an equality test
---

## Commit only if the value still matches {#attempt}

A strong **compare-and-swap** operation `CAS(x, expected, desired)` atomically compares the current value of location $x$ with the expected value. On equality it stores the desired value and succeeds. Otherwise it leaves $x$ alone and fails. Assume sequential consistency, atomic reads, an unbounded counter and no operations except increments. The atomic primitive is part of the model. Writing an ordinary comparison and assignment as two statements would split it.

A worker reads $v$, prepares $v+1$ and tries `CAS(x,v,v+1)`. Failure discards the proposal and starts a new read. A successful CAS changes the counter from exactly $v$ to $v+1$. The atomic update is the linearisation point. No failed attempt changes the counter, so induction on successful attempts recovers the exact number of increments from an initial zero.

## Make the delays explicit {#schedule}

::: compute Simulate the primitive as one scheduled event
```python
x = 0
observed = {}
committed = []
for who in 'ABBAAA':
    if who not in observed:
        observed[who] = x
        print(who, 'read', x)
    else:
        v = observed.pop(who)
        if x == v:
            x = v + 1
            committed.append(who)
            print(who, 'commit', x)
        else:
            print(who, 'retry', x)
assert x == 2 and committed == ['B', 'A']
```
```output
A read 0
B read 0
B commit 1
A retry 1
A read 1
A commit 2
```
The simulation has no real threads. Each letter is either a read or one indivisible attempt. A’s first attempt cannot overwrite B. Recomputing the proposal matters. Reusing $1$ as the desired value while updating only the expected value could turn a successful retry into a no-op.
:::

## Who actually finishes? {#progress}

Assume finitely many workers and a bounded number of local steps per attempt, including the read and the strong CAS. If retries continue forever, some worker fails infinitely often. Each of its failed attempts requires a successful update by another worker between that read and that CAS. Those intervals are disjoint for this worker, so the other workers must collectively succeed infinitely often. Thus the loop gives **lock-free** system-wide progress. It need not be **wait-free**, which would require every participating call to finish in finitely many of its own steps regardless of interference. Another gate can always slip in between A’s read and attempt.

::: pitfall
Equality says little about history. If resetting is allowed, A can see 0, miss a change to 1 and back to 0, then succeed. This **ABA problem** matters when a proposal depends on the identity or history behind a repeated value. A counter increment alone may still be correct at that instant. Publishing other shared data also needs the ordering guarantees of the chosen language. The single-location argument gives no such guarantee.
:::

## Exercises {#exercises}

:::: exercise Count the cost {#ex-5-1} ★
How many reads and CAS attempts occur in the schedule?
::: solution
A reads twice and attempts twice, B once each. Six steps complete two increments.
```check
same(2*(2+1),6)
```
:::
::::

:::: exercise No stale side effects {#ex-5-2} ★★
Why avoid printing a ticket between the read and CAS?
::: solution nocheck
The proposal can fail after printing. Its retry can print a second ticket for one increment. Keep speculative work private and handle external effects separately.
:::
::::

:::: exercise Tag a reset {#ex-5-3} ★★★
Use a pair (value, version) compared as a unit. Increment the version on every change. When can equality recover its meaning?
::: solution nocheck
If the version never repeats during any outstanding attempt, equal pairs exclude intervening changes. A finite counter that wraps during a long pause invalidates the argument.
:::
::::

## Check yourself {#quiz}

```quiz
? Which step changes the shared counter?
- [ ] Read
- [ ] Failed CAS
- [x] Successful CAS
> Only a matching comparison writes.

? Who can starve in this loop?
- [ ] All gates while they collectively keep taking steps forever
- [x] A repeatedly overtaken gate
- [ ] A lone gate with no interference
> Infinitely many attempts imply infinitely many successes overall. A particular gate can still lose every race.

? Which assumption prevents a return to zero here?
- [x] An unbounded counter that only increases
- [ ] Two workers
- [ ] Atomic reads alone
> The sequence strictly increases on each success.
```
