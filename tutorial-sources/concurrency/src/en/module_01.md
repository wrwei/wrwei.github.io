---
title: Where did the second increment go?
part: 1
minutes: 45
needs: Variables, functions and threads in Computer Science Fundamentals 10
lead: Two gates share a counter that records one visitor despite two arrivals. Enumerate every legal order of two short programs and find the first observation that makes the final count inevitable.
goals:
  - Distinguish concurrency from parallel execution
  - Write down the atomic steps assumed by a model
  - Explore all interleavings of two small threads
---

## One core is enough {#model}

Two gates A and B each report one arrival. Each completed report should increase the count by one. **Concurrent** activities can be in progress together. **Parallel** activities execute simultaneously. One core can suspend A while B runs. That already allows interference when one writes a value the other reads or writes.

Model a report by two **atomic** steps. First read shared $x$ into a private register. Later write the register plus one into $x$. Nobody can observe the inside of either step. Assume **sequential consistency** for this model. All steps form one total order preserving each thread’s program order. Each read sees the last preceding write, or the initial value zero. This is an explicit teaching model. A real language may allow weaker ordering or leave data races undefined.

## Keep private values visible {#trace}

| Action | A | B | $x$ |
| --- | --- | --- | --- |
| A reads | 0 | — | 0 |
| B reads | 0 | 0 | 0 |
| A writes | 0 | 0 | 1 |
| B writes | 0 | 0 | 1 |

After the second read both registers hold zero. From that point each remaining write will store one, whichever is last. A **race condition** means correctness depends on relative timing. A **data race** concerns conflicting accesses by different threads to the same memory location, with at least one write and no required synchronisation between them. The exact definition depends on the language. A higher-level race can persist even when individual reads and writes are atomic.

## Six possible histories {#enumerate}

::: widget name=gate-trace
Pause after step two. For which schedules is a lost update already inevitable? Compare the saved values in A and B with the current value of x.
:::

::: compute Choose the two positions occupied by A
```python
from itertools import combinations
from collections import Counter

totals = Counter()
for slots in combinations(range(4), 2):
    x, saved = 0, {}
    order = ''.join('A' if i in slots else 'B' for i in range(4))
    for gate in order:
        if gate not in saved:
            saved[gate] = x
        else:
            x = saved[gate] + 1
    print(order, x)
    totals[x] += 1
assert totals == {1:4, 2:2}
```
```output
AABB 2
ABAB 1
ABBA 1
BAAB 1
BABA 1
BBAA 2
```
The first appearance of a letter means read and the second means write. Choosing two slots for A gives every legal order exactly once. Four failing schedules out of six is a count. A probability would also need a distribution on schedules. Running a threaded program many times would sample orders with a bias determined by its environment.
:::

## Exercises {#exercises}

:::: exercise Change the initial count {#ex-1-1} ★
Trace ABBA from 8. Which gate writes last?
::: solution nocheck
Both read 8. B writes 9 first, then A overwrites it with 9. Two arrivals should have produced 10.
:::
::::

:::: exercise Three reports {#ex-1-2} ★★
Three gates each read once and then write once. How many interleavings preserve each gate’s order? Give one that ends at one from zero.
::: solution
Choose two slots for A, then two of the remaining four for B. That gives $15\cdot6=90$. In ABCABC all three reads precede the first write.
```check
same(15*6,90)
```
:::
::::

:::: exercise Choose a scheduler {#ex-1-3} ★★★
At each step choose uniformly among unfinished gates. For two gates, what is the chance of a lost update?
::: solution nocheck
Once the first gate reads, both gates remain eligible. A different second gate means both read zero, while the same gate finishes before its peer starts. The failure probability is one half.
:::
::::

## Check yourself {#quiz}

```quiz
? What is ABAB’s final value from zero?
- [ ] 0
- [x] 1
- [ ] 2
> Both writes use zero.

? What order does the model preserve?
- [x] Each thread’s own steps
- [ ] All A steps before B
- [ ] Alternating letters
> Both AABB and ABAB are legal.

? What would make every order count two?
- [ ] An atomic read and a separate atomic write
- [ ] A longer pause between steps
- [x] One atomic increment per report
> Each atomic increment reads the result of the previous one or the initial value.
```
