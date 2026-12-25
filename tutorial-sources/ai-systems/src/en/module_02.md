---
title: Atomics, memory order and lock-free updates
part: 1
minutes: 85
needs: Module 1; race conditions and locks (Computer Science Fundamentals 10)
lead: Go below locks to the atomic operations and memory ordering they are built on, and see where AI training depends on them.
goals:
  - Count the interleavings that lose an update, and fix the update with compare-and-swap
  - Explain why processors and compilers reorder memory operations, and what "happens-before" guarantees
  - Explain why atomic floating-point additions make GPU reductions nondeterministic
---

## Interleavings {#interleavings}

The statement `x = x + 1` looks like one step, but a processor runs it as three: **load** `x` into a register, **add** 1 to the register, and **store** the register back to `x`. Two threads that each increment a shared `x = 0` therefore run six steps, three each, and the scheduler may interleave them in any order that keeps each thread's own steps in order. [Computer Science Fundamentals, Module 10](../cs/module_10_EN.html#s5) forces one bad interleaving in its lab; here they are counted.

Choosing which three of the six positions belong to the first thread fixes an interleaving, so there are $\binom63=20$. The result is 2 only if one thread loads after the other has stored, and since a thread's load is its first step and its store its last, that happens only when one thread runs entirely before the other: 2 interleavings of the 20. In the other 18, both threads load 0, both store 1, and one update is lost. How often this happens in a real program depends on timing, which is why races are intermittent and hard to reproduce. In CPython with the GIL the race is real but hidden: since Python 3.10 the interpreter passes the GIL only at certain points, such as a call or the jump back to the start of a loop, so a bare integer `x = x + 1` is not split in practice. Nothing in the language promises this: with a call inside the update, such as `x = x + f()`, in Python 3.9, or in the free-threaded build, updates are lost.

::: example Counting interleavings
Two threads of three steps have $\binom63=20$ interleavings, 2 of them correct. Three threads of three steps have $9!/(3!)^3=1{,}680$.
```check
same(binomial(6, 3), 20)
same(factorial(9)/factorial(3)**3, 1680)
```
:::

::: widget name=race
Step the two threads by hand in the plain mode until an update is lost. Then switch to the lock and to compare-and-swap and try to lose one again. What does each fix cost: who waits, and who repeats work?
:::

## Atomic operations and memory order {#atomics}

A **lock** fixes the race by making the three steps a critical section: a thread acquires the lock before its load and releases it after its store, and the other thread waits meanwhile. Locks are themselves built from **atomic** instructions, which the processor performs as one indivisible step. Two matter most. **Fetch-and-add** adds to a memory location and returns the old value in one step. **Compare-and-swap** (CAS) takes a location, an expected value and a new value; it writes the new value only if the location still holds the expected one, and reports whether it did.

A **CAS loop** increments without a lock: load the old value, then try CAS(old → old + 1); if the CAS fails, another thread changed the value in between, so load again and retry. No update is lost, because a stale CAS always fails. No thread waits for another either, and a CAS fails only because another thread's succeeded, so some thread always completes its update: that is what **lock-free** means. If a thread holding a lock is paused by the scheduler, every thread that needs the lock stops too, while a paused thread in a CAS loop blocks nobody. The price is repeated work under contention. A counter does not need the loop: fetch-and-add increments in one step and never retries, and a GPU's atomic addition is a fetch-and-add. CAS loops serve updates that no single instruction performs, such as keeping a running maximum.

::: example A CAS loop under contention
`x` is 5. Threads A and B both load 5. A's CAS(5 → 6) succeeds. B's CAS(5 → 6) fails, because `x` is now 6, so B loads 6 and its CAS(6 → 7) succeeds. The result is 7, with three CAS attempts for two increments.
```check
x_ = 5
a_ok = (x_ == 5)
x_ = 6 if a_ok else x_
b_ok_first = (x_ == 5)
holds(a_ok and not b_ok_first)
x_ = x_ + 1
same(x_, 7)
```
:::

Even without lost updates, threads can see each other's writes in surprising orders. Take `x = y = 0`, and run thread 1: `x = 1; r1 = y` and thread 2: `y = 1; r2 = x`. If the four operations happen in some single order, the first one to run is a store, so at least one thread reads a 1: of the 6 interleavings, none gives `r1 = r2 = 0`. Yet on an ordinary x86 processor that result really occurs. Each core puts its store in a **store buffer** and lets the next load go ahead before the store reaches memory, so both loads can read 0. Compilers reorder memory operations too, for the same reason: speed.

Languages therefore define a **memory model**. A write by one thread is guaranteed to be visible to a read in another only if the write **happens before** the read. Happens-before comes from synchronisation: everything a thread did before releasing a lock is visible to the next thread that acquires it, and likewise for an atomic store with *release* ordering read by an atomic load with *acquire* ordering. Starting and joining a thread create the same guarantee. Without such a link, a thread may see another's writes late, or in a different order from the one written. *Release* keeps a thread's earlier operations before the store, and *acquire* keeps its later ones after the load; neither stops a load from overtaking an earlier store, so they do not rule out `r1 = r2 = 0`. That takes *sequentially consistent* atomics, the default for C++ atomics and Java's `volatile`, which on x86 empty the store buffer before the next load.

::: example Store buffering, enumerated
Each thread's two operations stay in order, so there are $\binom42=6$ interleavings. In each of them at least one of `r1` and `r2` is 1.
```check
def outcomes():
    ops = {0: [("x", None), (None, "y")], 1: [("y", None), (None, "x")]}
    seen = set()
    for first in itertools.combinations(range(4), 2):
        mem, reg, pos = {"x": 0, "y": 0}, {}, {0: 0, 1: 0}
        for slot in range(4):
            t = 0 if slot in first else 1
            store, load = ops[t][pos[t]]
            if store:
                mem[store] = 1
            else:
                reg[t] = mem[load]
            pos[t] += 1
        seen.add((reg[0], reg[1]))
    return seen
import itertools
same(len(list(itertools.combinations(range(4), 2))), 6)
holds((0, 0) not in outcomes())
same(sorted(outcomes()), [(0, 1), (1, 0), (1, 1)])
```
:::

## Where AI training meets atomics {#ai}

Unsynchronised updates are not always fatal. **Hogwild!** (Niu, Recht, Ré and Wright, 2011) runs stochastic gradient descent in many threads that update a shared parameter vector with no locks at all, so a thread may compute its gradient from values that others are part-way through changing; only each single-coordinate addition is atomic. When each gradient touches only a few coordinates, as in many sparse problems, such conflicts are rare and training still converges, faster than with locks.

On a GPU, thousands of threads often add into the same memory with atomic additions: a scatter-add, an embedding-gradient update, some reductions. Each addition is atomic, so none is lost, but the order of the additions changes from run to run. Floating-point addition is not associative: in binary64, $(0.1+0.2)+0.3=0.6000000000000001$ while $0.1+(0.2+0.3)=0.6$. So the sum changes in its last bits from run to run, and because training feeds each result into the next step, small differences can grow. PyTorch's `torch.use_deterministic_algorithms(True)` selects slower kernels with a fixed order, or raises an error where none exists. Changing the number of GPUs changes the order of the all-reduce sum as well, so bit-identical results across layouts are not to be expected.

::: compute Interleavings, compare-and-swap and the order of a sum
Enumerate every interleaving of two plain increments and every schedule of two CAS increments, recording the final values; then sum the same 1,000 numbers in 100 orders.
```python
import itertools
import math
import random
from collections import Counter


def run_plain(order):                       # each thread: load, add, store
    x, reg, step = 0, {0: None, 1: None}, {0: 0, 1: 0}
    for t in order:
        if step[t] == 0:
            reg[t] = x
        elif step[t] == 1:
            reg[t] += 1
        else:
            x = reg[t]
        step[t] += 1
    return x


orders = set(itertools.permutations([0, 0, 0, 1, 1, 1]))
results = Counter(run_plain(o) for o in orders)
print("plain increments:", len(orders), "interleavings, final values", dict(sorted(results.items())))


def schedules(x, pcs, olds, attempts):      # each thread: load, then CAS; a failed CAS loads again
    if all(pc == "done" for pc in pcs):
        yield x, attempts
        return
    for t in (0, 1):
        if pcs[t] == "done":
            continue
        pcs2, olds2, att2 = list(pcs), list(olds), list(attempts)
        if pcs[t] == "load":
            olds2[t], pcs2[t] = x, "cas"
            yield from schedules(x, pcs2, olds2, att2)
        else:
            att2[t] += 1
            if x == olds[t]:
                pcs2[t] = "done"
                yield from schedules(x + 1, pcs2, olds2, att2)
            else:
                pcs2[t] = "load"
                yield from schedules(x, pcs2, olds2, att2)


runs = list(schedules(0, ["load", "load"], [None, None], [0, 0]))
print("CAS increments:", len(runs), "schedules, final values", dict(Counter(x for x, _ in runs)),
      "most attempts by one thread", max(max(a) for _, a in runs))

rng = random.Random(2)
numbers = [rng.random() for _ in range(1000)]
sums = set()
for _ in range(100):
    rng.shuffle(numbers)
    sums.add(sum(numbers))
print(f"1,000 numbers in 100 orders: {len(sums)} different sums, spread {max(sums) - min(sums):.1e},"
      f" correctly rounded sum {math.fsum(numbers)!r}, one of them: {math.fsum(numbers) in sums}")
```
```output
plain increments: 20 interleavings, final values {1: 18, 2: 2}
CAS increments: 6 schedules, final values {2: 6} most attempts by one thread 2
1,000 numbers in 100 orders: 20 different sums, spread 1.6e-12, correctly rounded sum 504.0210525391748, one of them: False
```
:::

Every CAS schedule ends at 2, at the cost of a retry in some of them. The 100 orders give 20 different sums, none of them a mistake: every addition is correctly rounded, and the orders differ only in which roundings they make. None equals the correctly rounded sum that `math.fsum` computes.

The same race, with real threads, for you to run. Here `time.sleep(0)` is a call that releases the GIL between the load and the store, so another thread runs there, as one could between any two steps in the free-threaded build.

```python norun
import threading
import time

N, THREADS = 10_000, 4
count = 0
lock = threading.Lock()


def plain():
    global count
    for _ in range(N):
        value = count
        time.sleep(0)                       # let another thread run between the load and the store
        count = value + 1


def locked():
    global count
    for _ in range(N):
        with lock:
            value = count
            time.sleep(0)
            count = value + 1


for worker in (plain, locked):
    count = 0
    threads = [threading.Thread(target=worker) for _ in range(THREADS)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    print(f"{worker.__name__:7s} {count:,} of {N * THREADS:,}")
```

One run on one machine (four cores, CPython 3.11) counted 10,004 of 40,000 increments without the lock, and all 40,000 with it. Almost exactly a quarter: each thread gives way at `time.sleep(0)`, so the four take turns, all load the same value, and three of every four increments are lost.

## Elsewhere on this site {#elsewhere}

[Computer Science Fundamentals, Module 10](../cs/module_10_EN.html#s5) introduces race conditions, locks and deadlock. [Maths for AI and LLMs, Module 7](../ai-maths/module_07_EN.html#precision) explains rounding, the reason the order of a sum matters, and [Module 19](../ai-maths/module_19_EN.html#formats) the formats used in training.

## Exercises {#exercises}

:::: exercise Two steps each {#ex-2-1} ★
Each of two threads increments `x` in two steps: load `x`, then store the loaded value plus 1. How many interleavings are there, and how many give the right answer?
::: solution
Choose which two of the four positions belong to the first thread: $\binom42=6$ interleavings. Only the two that run one thread entirely before the other give 2.
```check
import itertools
def two_steps(order):
    x, reg = 0, {}
    for t in order:
        if t in reg:
            x = reg[t] + 1
        else:
            reg[t] = x
    return x
orders = set(itertools.permutations([0, 0, 1, 1]))
same(len(orders), 6)
same(sum(1 for o in orders if two_steps(o) == 2), 2)
```
:::
::::

:::: exercise Three threads and a CAS loop {#ex-2-2} ★★
Three threads increment `x = 0` with CAS loops. All three load 0 first; then they attempt their CASes in the order A, B, C, and every thread that fails loads again at once before the next attempt. Trace the attempts. How many are there in total, and what is the final value?
::: solution
A's CAS(0 → 1) succeeds; B's and C's CAS(0 → 1) fail, and both load 1. B's CAS(1 → 2) succeeds; C's CAS(1 → 2) fails, and C loads 2. C's CAS(2 → 3) succeeds. A made 1 attempt, B 2 and C 3: 6 in total, and `x` ends at 3. With $n$ threads in this worst case the attempts number $1+2+\cdots+n=n(n+1)/2$, so contention can make a lock-free counter slower than a lock.
```check
def cas_attempts(n):
    x, waiting, attempts = 0, list(range(n)), 0
    olds = {t: 0 for t in waiting}
    while waiting:
        done = None
        for t in list(waiting):
            attempts += 1
            if olds[t] == x and done is None:
                x, done = x + 1, t
            else:
                olds[t] = None
        waiting.remove(done)
        for t in waiting:
            olds[t] = x
    return attempts, x
same(cas_attempts(3), (6, 3))
same(cas_attempts(5)[0], 15)
```
:::
::::

:::: exercise Three increments {#ex-2-3} ★★★
Three threads each run `x = x + 1` as load, add and store on `x = 0`. Show that of the 1,680 interleavings exactly 6 give 3.
::: solution
Each thread stores the value it loaded plus 1, so the final value is the value loaded by the last thread to store, plus 1. For it to be 3, that thread loaded 2, which another thread stored after loading 1, which the remaining thread stored after loading 0. So each thread's load comes after the previous thread's store, and the threads run one after another. Any of the $3!=6$ orders of the threads works, and no other interleaving does.
```check
import itertools
def final(order):
    x, reg, step = 0, {}, {0: 0, 1: 0, 2: 0}
    for t in order:
        if step[t] == 0:
            reg[t] = x
        elif step[t] == 2:
            x = reg[t] + 1
        step[t] += 1
    return x
orders = set(itertools.permutations([0, 0, 0, 1, 1, 1, 2, 2, 2]))
same(len(orders), 1680)
same(sum(1 for o in orders if final(o) == 3), 6)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Two threads each run `x = x + 1` as load, add and store, starting from `x = 0`. How many of the 20 interleavings give 2?
- [ ] 18
- [ ] 10
- [x] 2
> Only the two that run one thread entirely before the other.

? What does a failed compare-and-swap tell a thread?
- [x] Another thread changed the value since it was loaded, so it should load again and retry
- [ ] The value cannot be changed
- [ ] The lock is held by another thread
> A CAS writes only if the location still holds the expected value.

? Why can two runs of the same GPU step give sums that differ in the last bits?
- [ ] Atomic additions lose some updates
- [x] The additions happen in a different order, and floating-point addition is not associative
- [ ] The GPU rounds differently each time
> Each atomic addition is kept, but the order changes from run to run.
```
