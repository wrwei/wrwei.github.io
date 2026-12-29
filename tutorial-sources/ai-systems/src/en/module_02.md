---
title: Atomics, memory order and lock-free updates
part: 1
minutes: 85
needs: Module 1; race conditions and locks (Computer Science Fundamentals 10)
lead: See how threads can lose an update, what an atomic operation guarantees, and why the order of a sum matters in AI training.
goals:
  - Count the interleavings that lose an update, and fix the update with compare-and-swap
  - Explain why processors and compilers reorder memory operations, and what "happens-before" guarantees
  - Explain why floating-point sums using atomic additions can vary across GPU runs
---

## Interleavings {#interleavings}

Model `x = x + 1` as three steps. **Load** `x` into a private register, **add** 1 there, then **store** the result back to `x`. Start with `x = 0` and let two threads each increment it once. An **interleaving** puts the six steps into one sequence, preserving the order within each thread. Assume each load sees the most recent store in that sequence or the initial value. This model lets us reason about the race without assuming a particular machine instruction count. [Computer Science Fundamentals, Module 10](../cs/module_10_EN.html#s5) forces one bad interleaving in its lab.

Choosing which three of the six positions belong to the first thread fixes an interleaving, so there are $\binom63=20$. For a final value of 2, one thread must load after the other has stored. The load comes first and the store last within each thread, so one thread must finish before the other starts. Only 2 of the 20 interleavings meet that condition. In the other 18, both threads load 0, both store 1, and one update is lost. Counting schedules gives no probability until we specify how schedules are chosen.

In Python, the [GIL does not guarantee atomicity of a compound update](https://docs.python.org/3/faq/library.html#what-kinds-of-global-value-mutation-are-thread-safe). Whether a particular run loses updates depends on the interpreter, the operations and the timing. Protect the whole update even if a test happens to return the expected answer.

::: example Counting interleavings
Two threads of three steps have $\binom63=20$ interleavings, 2 of them correct. Three threads of three steps have $9!/(3!)^3=1{,}680$.
```check
same(binomial(6, 3), 20)
same(factorial(3)**2/factorial(6), Rational(1, 20))
same(factorial(9)/factorial(3)**3, 1680)
```
:::

::: widget name=race
In plain mode, step A once, B once, then finish A and B. Repeat with the lock and with compare-and-swap. Who waits and who retries? A waiting step counts one unsuccessful lock attempt. **Random schedule** chooses between the unfinished threads at each step, so it does not sample the 20 plain interleavings uniformly. In plain mode, try **Uniform shuffle** as well. At each step it chooses a thread in proportion to its remaining instruction count. Every complete interleaving then has probability $3!3!/6!=1/20$.
:::

For example, with an independent fair choice whenever both threads are unfinished, the update survives if the first three choices are all A or all B. That gives $2(1/2)^3=1/4$, compared with $2/20=1/10$ for a uniform choice of complete interleaving.
```check
same(2*Rational(1, 2)**3, Rational(1, 4))
same(Rational(2, 20), Rational(1, 10))
```

## Atomic operations and memory order {#atomics}

A **lock** can protect a critical section. In this example every thread must acquire the same lock before loading and hold it through the store. A competing thread waits to enter. An **atomic** operation instead provides an indivisible effect on the shared object, possibly using several machine instructions. **Fetch-and-add** returns the old value and adds a number in one atomic operation. **Compare-and-swap** (CAS) compares a location with an expected value, replaces it on a match and reports success or failure. Here we use strong CAS on integers.

In the widget's **CAS loop**, load the old value and try CAS(old → old + 1). On failure, reload and retry. Assume only increments and no wraparound. Every mismatch then indicates another successful increment. CAS compares values, so a change from A to B and back to A can go undetected. This is the **ABA problem**.

Assume the underlying [atomic operations](https://eel.is/c++draft/intro.progress) guarantee system-wide progress. This loop is then **lock-free**. If threads keep taking steps on pending increments, some increment must finish even if one thread is paused. In the two-increment widget there can be only one failed attempt. With a continuing stream of increments one unlucky thread can keep retrying indefinitely. A **wait-free** algorithm would guarantee completion in finitely many of each operation's own steps. Fetch-and-add saves writing the loop yourself, though the implementation may still retry internally.

::: example A CAS loop under contention
`x` is 5. Threads A and B both load 5. A's CAS(5 → 6) succeeds. B's CAS(5 → 6) fails, because `x` is now 6, so B loads 6 and its CAS(6 → 7) succeeds. The result is 7, with three CAS attempts for two increments.
```check
x_ = 5
a_ok = (x_ == 5)
x_ = 6 if a_ok else x_
b_ok_first = (x_ == 5)
holds(a_ok and not b_ok_first)
b_ok_retry = (x_ == 6)
holds(b_ok_retry)
x_ = 7 if b_ok_retry else x_
same([a_ok, b_ok_first, b_ok_retry], [True, False, True])
same(x_, 7)
```
:::

Here is a C++17 version. Save it as `counter.cpp` and compile on a system with POSIX threads using `c++ -std=c++17 -pthread counter.cpp -o counter`. In C++ a failed [compare-and-exchange](https://eel.is/c++draft/atomics.types.operations) writes the observed value into `old`, so the next attempt already has a fresh starting point. The weak variant can also fail spuriously.

```cpp
#include <atomic>
#include <cassert>
#include <thread>

std::atomic<int> count{0};

void increment() {
    int old = count.load(std::memory_order_relaxed);
    while (!count.compare_exchange_strong(old, old + 1,
                                          std::memory_order_relaxed)) {
        // Failure updates old. Recompute old + 1 on the next attempt.
    }
}

int main() {
    std::thread a(increment), b(increment);
    a.join();
    b.join();
    assert(count.load() == 2);
}
```

Relaxed ordering suffices for this standalone counter. Both changes are atomic and the main thread reads after both [joins](https://eel.is/c++draft/thread.thread.member). The code relies on the counter alone and uses no other shared data to communicate. Correctness does not require this implementation of `std::atomic<int>` to be lock-free. Concurrent conflicting accesses to a plain C++ integer, with at least one write and no happens-before ordering, cause a [data race and undefined behaviour](https://eel.is/c++draft/intro.races). The model's interleaving count cannot constrain the results of such a C++ program.

Now initialise two **atomic** variables `x` and `y` to zero. Each thread has its own private result. In pseudocode with memory order still to be chosen, thread 1 does `x = 1; r1 = y` and thread 2 does `y = 1; r2 = x`. In a single order preserving both threads' program order, the first store precedes the other thread's load, so at least one result is 1. The [x86-TSO model](https://www.cl.cam.ac.uk/~pes20/weakmemory/cacm.pdf) explains how ordinary machine stores and loads to different addresses can instead give two zeros. Each hardware thread can have a pending store in its **store buffer** when it loads the other location, before the other store becomes visible.

Store buffering lets a processor continue useful work while a store is pending. A compiler can also schedule independent instructions earlier to hide delays. These optimisations must [preserve observable behaviour](https://eel.is/c++draft/intro.abstract) allowed by the language. The C++ **memory model** defines which effects another thread may observe. Its **happens-before** relation combines sequencing within a thread with synchronisation between threads and is transitive. For example, [unlocking a mutex](https://eel.is/c++draft/thread.mutex.requirements.mutex) synchronises with the next successful lock on that mutex.

Consider publishing a result once. A producer writes ordinary data, then sets an atomic flag with a *release* store. If a consumer's *acquire* load reads that store, the data write happens before the consumer's subsequent read. With no other writers the consumer can safely use the data. If the consumer reads the initial flag, that synchronisation has not occurred. It must leave the data alone. Using relaxed operations on the flag alone would also fail to publish the data safely.

In the two-variable example, release stores and acquire loads still permit two zeros. Neither load then reads the other thread's store. Making **all four** operations [sequentially consistent](https://eel.is/c++draft/atomics.order), the default for C++ atomic loads and stores, rules this out. Those four operations must fit one order preserving each thread's sequence.

::: example Store buffering, enumerated
Under sequential consistency, each thread's two operations stay in order, so there are $\binom42=6$ interleavings. In each of them at least one of `r1` and `r2` is 1.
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

[Hogwild!](https://arxiv.org/abs/1106.5730) (Niu, Recht, Ré and Wright, 2011) studies stochastic gradient descent with concurrent updates to a shared parameter vector. Its model assumes atomic additions to individual coordinates. A gradient can still use a mixture of old and new coordinates. If gradients are sparse and rarely touch the same coordinates, workers can spend less time contending. The convergence analysis makes additional assumptions, including strong convexity and a bound on how far updates can lag. Sparsity alone guarantees neither convergence nor speed-up.

On a GPU, several threads can use [CUDA atomic addition](https://docs.nvidia.com/cuda/archive/12.6.0/cuda-c-programming-guide/index.html#atomicadd) on one scalar accumulator, for example in a scatter-add. With the appropriate scope, each addition takes effect, but the order can vary. Rounding still matters. In binary64 with rounding to nearest, $(0.1+0.2)+0.3=0.6000000000000001$ while $0.1+(0.2+0.3)=0.6$, using the usual short decimal displays. A different order can give a different result even when no update was lost.

[PyTorch's deterministic mode](https://docs.pytorch.org/docs/2.9/generated/torch.use_deterministic_algorithms.html) selects deterministic implementations where available and, by default, raises an error for known nondeterministic operations without an alternative. Enable it with `torch.use_deterministic_algorithms(True)`. It can cost performance and cannot by itself reproduce an entire training run. Changing the GPU layout can change the reduction order too.

::: compute Interleavings, compare-and-swap and the order of a sum
Enumerate every interleaving of two plain increments and every schedule of two CAS increments, recording the final values. Then sum the same 1,000 numbers in 100 orders. Explicitly add one value at a time. Python 3.12 [changed how `sum` handles floats](https://docs.python.org/3/library/functions.html#sum), so a call to `sum` could hide this effect. For a reference, add the exact rational values of the stored floats and round once at the end.
```python
import itertools
from fractions import Fraction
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

assert results == {1: 18, 2: 2}
assert Counter(sum(a) for _, a in runs) == {2: 2, 3: 4}
assert all(x == 2 for x, _ in runs)
assert (0.1 + 0.2) + 0.3 == 0.6000000000000001
assert 0.1 + (0.2 + 0.3) == 0.6

rng = random.Random(2)
numbers = [rng.random() for _ in range(1000)]
reference = float(sum(map(Fraction, numbers)))
sums = set()
for _ in range(100):
    rng.shuffle(numbers)
    total = 0.0
    for value in numbers:
        total += value
    sums.add(total)
print(f"1,000 numbers in 100 orders: {len(sums)} different sums, spread {max(sums) - min(sums):.1e},"
      f" rounded reference {reference!r}, one of them: {reference in sums}")
```
```output
plain increments: 20 interleavings, final values {1: 18, 2: 2}
CAS increments: 6 schedules, final values {2: 6} most attempts by one thread 2
1,000 numbers in 100 orders: 20 different sums, spread 1.6e-12, rounded reference 504.0210525391748, one of them: False
```
:::

Every CAS schedule ends at 2. Four schedules require a retry and two need none. The 100 orders give 20 different sums. Each addition rounds a partial sum, so changing the order changes the sequence of rounding errors. Here none of the 20 results equals the reference rounded just once.

Try the same update with real threads. In CPython, [`time.sleep(0)`](https://docs.python.org/3/library/time.html#time.sleep) gives other threads a chance to run between the load and the store. It provides no guarantee of a switch or of which thread goes next.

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

One four-core CPython 3.11 run counted 10,004 of 40,000 increments without the lock and all 40,000 with it. The unlocked count can vary. Several threads can read the same value, and a delayed store can even overwrite a larger count. The final number alone cannot tell us the order of events.

## Elsewhere on this site {#elsewhere}

[Computer Science Fundamentals, Module 10](../cs/module_10_EN.html#s5) introduces race conditions, locks and deadlock. [Maths for AI and LLMs, Module 7](../ai-maths/module_07_EN.html#precision) explains rounding, the reason the order of a sum matters, and [Module 19](../ai-maths/module_19_EN.html#formats) the formats used in training.

## Exercises {#exercises}

:::: exercise Two steps each {#ex-2-1} ★
Start with `x = 0`. Each of two threads loads `x`, then stores the loaded value plus 1. How many interleavings are there, and how many give the right answer?
::: solution
Choosing two of the four positions for the first thread gives $\binom42=6$ interleavings. Only the two that run one thread entirely before the other give 2.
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
Three threads increment `x = 0` with CAS loops. All three load 0 first. Then in each round the unfinished threads each try strong CAS once in A, B, C order. A thread that fails reloads immediately and retries next round. Trace the attempts. How many are there in total, and what is the final value?
::: solution
A's CAS(0 → 1) succeeds. B and C both fail at CAS(0 → 1) and load 1. B's CAS(1 → 2) succeeds. C's CAS(1 → 2) fails, so C loads 2. C's CAS(2 → 3) succeeds. A made 1 attempt, B 2 and C 3, for 6 in total. The final value of `x` is 3.

With $n$ threads, a successful increment can invalidate at most one pending attempt per remaining thread. That gives at most $1+2+\cdots+n=n(n+1)/2$ attempts including successes. This schedule attains the bound. Lock-free progress can still involve many retries.
```check
def cas_attempts(n):
    x, waiting, attempts = 0, list(range(n)), 0
    olds = {t: 0 for t in waiting}
    while waiting:
        done = None
        for t in list(waiting):
            attempts += 1
            if olds[t] == x:
                x, done = x + 1, t
            else:
                olds[t] = x
        waiting.remove(done)
    return attempts, x
same(cas_attempts(1), (1, 1))
same(cas_attempts(2), (3, 2))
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

? In the widget, what does a failed strong compare-and-swap tell an incrementing thread?
- [x] Another thread changed the value since it was loaded, so it should load again and retry
- [ ] The value cannot be changed
- [ ] The lock is held by another thread
> A CAS writes only if the location still holds the expected value.

? Why can two runs of the same GPU step give sums that differ in the last bits?
- [ ] Atomic additions lose some updates
- [x] The additions happen in a different order, and floating-point addition is not associative
- [ ] The GPU rounds differently each time
> Each atomic addition takes effect. The order may vary, and each intermediate result is rounded.
```
