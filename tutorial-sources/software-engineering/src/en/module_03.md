---
title: Tests with an independent oracle
part: 2
minutes: 60
needs: Intervals from Module 1 and finite sets
lead: A test copies the same comparison as the implementation. Both are wrong at a shared endpoint. Build a second model that can disagree with the first.
goals:
  - Partition valid and invalid input classes
  - Check the overlap rule against explicit slot sets
  - Measure a test suite by a fault it detects and one it misses
---

## Who supplies the expected result? {#oracle}

A **test oracle** decides what outcome counts as correct. Copying `max(s,a) < min(e,b)` into a test checks that two expressions agree, but the same wrong inequality can occur in both. Derive a second representation directly from the booking policy. Reserve every integer slot $s,s+1,\ldots,e-1$ in a set. Two bookings collide when the two sets have a common member.

::: example A small counterexample nocheck
The sets for $[0,1)$ and $[1,2)$ are $\{0\}$ and $\{1\}$. They are disjoint. A programmer who uses $\le$ gets $1\le1$ and rejects the second request. A test involving only identical or widely separated requests would never notice.
:::

## Choose a finite model {#enumerate}

On a miniature day with $m$ slots, choose two distinct boundaries out of $m+1$ in increasing order. This gives $m(m+1)/2$ valid intervals. With $m=6$ there are 21. Checking ordered pairs, including equal pairs, takes $21^2=441$ comparisons. Include both orders so an asymmetric implementation is exposed.

::: compute Test the original and two deliberate mutations
```python
from itertools import combinations, product

intervals = list(combinations(range(7), 2))
def oracle(p, q):
    return bool(set(range(*p)) & set(range(*q)))

def faults(test):
    return [(p, q) for p, q in product(intervals, repeat=2)
            if test(*p, *q) != oracle(p, q)]

checks = {
    "original": lambda s,e,a,b: max(s,a) < min(e,b),
    "touch": lambda s,e,a,b: max(s,a) <= min(e,b),
    "start": lambda s,e,a,b: a <= s < b
}
for name, test in checks.items():
    bad = faults(test)
    print(name, len(bad), bad[:1])
    assert bool(bad) == (name != "original")
```
```output
original 0 []
touch 70 [((0, 1), (1, 2))]
start 105 [((0, 2), (1, 2))]
```
The two **mutants** fail in different ways. `touch` treats adjacent intervals as overlapping. `start` misses a request that starts before the existing booking and extends into it. A test **kills** a mutant when it fails on that variant and passes on the original. Record a concrete witness for every killed mutant, then add small cases to your fast suite.
:::

::: widget name=overlap-oracle
Move one interval past the fixed booking. Can you produce a false positive for the touching mutant and a false negative for the start-only mutant?
:::

## What remains unchecked? {#layers}

The finite run covers valid intervals in a six-slot day. It has no examples of reversed bounds, zero-length bookings, an end past 48 or a boolean passed as an integer. These belong to a separate validation partition. Even exhaustive pairs for 48 slots would not test persistence, simultaneous calls or a user interface that shifts the time by one slot.

Use small **unit tests** for the policy, **integration tests** against actual storage and a few **end-to-end tests** that submit and display a booking. A useful review question is which failure each layer could detect that the others would miss.

## Exercises {#exercises}

:::: exercise Count a full day {#ex-3-1} ★
How many valid ordered interval pairs exist for 48 slots?
::: solution
There are $49\cdot48/2=1176$ intervals. Squaring gives $1\,382\,976$ ordered pairs.
```check
same((49*48//2)**2,1382976)
```
:::
::::

:::: exercise An asymmetric fault {#ex-3-2} ★★
Supply two intervals for which the start-only mutant changes its answer when the inputs are exchanged.
::: solution nocheck
Take $p=[1,4)$ and $q=[2,5)$. The start of $p$ lies outside $q$, but the start of $q$ lies inside $p$. True overlap is symmetric.
:::
::::

:::: exercise A surviving mutant {#ex-3-3} ★★★
A mutant changes the valid-input overlap rule to $s<b$ and $a<e$. Can a test on valid intervals kill it? Explain.
::: solution nocheck
No. The intervals are disjoint exactly when $b\le s$ or $e\le a$. Negating gives the mutant's rule. This is an equivalent mutant for the stated domain. A survivor need not mean a missing test.
:::
::::

## Check yourself {#quiz}

```quiz
? Which oracle uses a different representation?
- [ ] A copied inequality
- [x] Intersection of occupied slot sets
- [ ] The response from the code being tested
> Sets encode occupancy directly.

? What can an actual storage test reveal?
- [ ] The intended reset policy
- [ ] Every possible race
- [x] A committed booking missing on reopening
> Reopening exercises persistence.

? Which inputs distinguish strict overlap from touching?
- [x] Adjacent intervals
- [ ] Identical positive-length intervals
- [ ] Intervals separated by a vacant slot
> Only adjacency makes the intersection bounds equal here.
```
