---
title: How many replicas must answer?
part: 2
minutes: 55
needs: Sets, counting and failures from Module 1
lead: Five replicas store a timetable. A completed change reached three. Can a reader who hears from two safely stop waiting?
goals:
  - Prove the read and write intersection bound
  - Construct a stale read and a partially completed write
  - Compare availability for different quorum sizes
---

## A register with numbered versions {#rules}

Let $N$ fixed replicas store a pair (version, value) initially (0, old). A single writer issues strictly increasing versions and does not overlap its own writes. Replicas persist the highest version received before acknowledging it. A write completes when $W$ different replicas have acknowledged that write. A reader waits for replies to its current request from $R$ different replicas and selects the pair with the greatest version. Here $1\le R,W\le N$. Each responding replica reports its local state at response time. A **quorum** here means any set reaching the required size.

## Put the reader as far away as possible {#overlap}

Take the last completed write before a read begins. Call its acknowledging set $A$ and the response set $B$. Since the union fits in $N$ replicas, $|A\cap B|=W+R-|A\cup B|\ge W+R-N$ when we count the first $W$ and $R$. Sizes cannot be negative. If $W+R>N$, at least one reply carries that version or a higher one. If $W+R\le N$, place all responders outside $A$ and delay the remaining write messages.

::: compute Enumerate the most distant readers
```python
from itertools import combinations

def least(n, w, r):
    written = set(range(w))
    return min((len(written.intersection(b)), b)
               for b in combinations(range(n), r))

for r in [2, 3, 4]:
    print(r, least(5,3,r))
for n in range(1,8):
    for w in range(1,n+1):
        for r in range(1,n+1):
            assert least(n,w,r)[0] == max(0,w+r-n)
```
```output
2 (0, (3, 4))
3 (1, (0, 3, 4))
4 (2, (0, 1, 3, 4))
```
Fixing the write set loses no cases because replica identities are interchangeable in this model. With sets of three out of five, losing two responders still leaves enough for either operation if messages to the rest arrive. Losing three stops both.
:::

::: widget name=quorum-overlap
Use five replicas and require three acknowledgements per write. Raise the read threshold from two to three, then from three to five. How does the last increase change the minimum overlap and the number of unresponsive replicas a read can tolerate?
:::

## A new value followed by an old one {#partial}

Intersection gives a lower bound relative to completed writes. It alone cannot prove [linearizability](../concurrency/module_04_EN.html#contract). Take three replicas A, B, C with $W=R=2$. A new write reaches A alone and stalls. A read from A and B returns new. After that read finishes, a read from B and C returns old. Ignoring the pending write cannot explain the first result. Placing it before that read cannot explain the second. A stronger single-writer protocol sends the highest (version, value) pair back to the replicas and waits for $W$ distinct acknowledgements before returning. If $W+R>N$, every later read then sees at least that version, at the cost of another round of communication.

## Exercises {#exercises}

:::: exercise Find a disjoint set {#ex-3-1} ★
Of replicas A through E, only A, B and C hold the new value. Which pair can miss it?
::: solution nocheck
D and E. Their two replies can both be old.
:::
::::

:::: exercise Plan for outages {#ex-3-2} ★★
Among seven replicas, a write must tolerate two missing acknowledgements and a read must tolerate four missing replies. Can you guarantee intersection?
::: solution
Yes. Choose $W=5,R=3$. They fit both budgets and sum to eight, forcing at least one common replica.
```check
same(5+3-7,1)
```
:::
::::

:::: exercise Count identities {#ex-3-3} ★★★
How could duplicated messages defeat a reader counting packets instead of senders?
::: solution nocheck
In the five-replica example D can send one stale reply duplicated twice. Three packets would look sufficient while all came from outside the write set. Deduplicate by request and replica.
:::
::::

## Check yourself {#quiz}

```quiz
? What sum forces intersection?
- [x] $W+R>N$
- [ ] $W+R=N$
- [ ] $W+R<N$
> Disjoint sets fit whenever the sum is at most N.

? What does a read choose here?
- [ ] Fastest packet alone
- [ ] Average value
- [x] Largest reported version
> The common replica need not answer first.

? What can a reader observe during an unfinished write?
- [ ] Only the initial value forever
- [x] A newer, partially propagated version
- [ ] A guaranteed majority for every returned value
> The maximum can come from one responder.
```
