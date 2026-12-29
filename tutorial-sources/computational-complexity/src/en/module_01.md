---
title: Input length and the meaning of efficient
lead: For a fixed price list, a program can fill a table in a number of steps proportional to its target. Doubling the target may require only one extra input bit.
part: 1
minutes: 50
needs: Binary notation, loops and asymptotic bounds
goals:
  - Choose an encoding and count input symbols
  - Compare polynomial and exponential growth
  - Identify a pseudo-polynomial algorithm
---

## Which number measures the input? {#size}

A **decision problem** asks a yes or no question about a finite input. With a fixed alphabet and encoding we can treat it as a language of yes instances. Include a rule for malformed strings, such as always rejecting them. An algorithm deciding the language must halt on every input and answer correctly.

Write $N$ for input length. Worst-case time is the maximum number of elementary steps over inputs of length $N$ in a stated machine model. A positive integer $T$ needs $\lfloor\log_2 T\rfloor+1$ bits in binary without leading zeros, or $T$ marks in unary. Thus $T=1024$ costs 11 bits or 1024 marks. A bound in $T$ can mean very different things.

## What is in P? {#polynomial}

**P** consists of the languages decided by a deterministic machine in time $O(N^k)$ for some fixed constant $k$. We may use a deterministic multitape Turing machine with a fixed finite alphabet as reference. When reasoning from Python, count the size of integers and other objects too. An operation on an arbitrarily long integer cannot automatically count as one step.

For example, to decide reachability in an explicitly listed directed graph, mark the source, then repeatedly scan the edge list marking destinations whose sources are marked. Each mark certifies an actual path from the source. After $j$ scans every vertex reachable from the source in at most $j$ edges has a mark. A reachable vertex has a simple path of fewer than $V$ edges, where $V$ counts listed vertices. Stop after $V-1$ scans. Even linear searches for marks keep the total time polynomial.

## A budget table with an expensive last column {#budget}

Can a subset of positive integer prices sum to a nonnegative integer target $T$? Each entry may be used once. Keep a Boolean array with position $s$ true just when the processed prefix can make $s$. Initially only 0 is possible. For a price $a$, a newly possible sum is an old sum plus $a$. Scan downwards so that the source of an update still describes the previous prefix.

::: compute Count inner loop iterations
```python
def possible(prices, target):
    can = [True] + [False] * target
    steps = 0
    for a in prices:
        for s in range(target, a-1, -1):
            can[s] = can[s] or can[s-a]
            steps += 1
    return can[target], steps
for t in [6,7,16,32]:
    print(t, t.bit_length(), possible([3,4,8], t))
assert possible([3],6)[0] is False
```
```output
6 3 (False, 7)
7 3 (True, 9)
16 5 (False, 36)
32 6 (False, 84)
```
:::

The table uses $T+1$ cells. For $m$ prices, the counter records at most $mT$ inner iterations, excluding initialisation and the cost of arithmetic on long integers. This **pseudo-polynomial** method is polynomial with unary prices and target but need not be polynomial with binary numbers. For prices fixed at 3, 4 and 8 and $T=2^b$, even initialising the table is exponential in $b$. A faster rejection for targets above the total would repair this particular example. The running time of one algorithm alone cannot rule out every polynomial algorithm for the problem.

## Exercises {#exercises}

:::: exercise The next bit {#ex-1-1} ★
How many bits are needed for 1023 and 1024?
::: solution
Since $1023=2^{10}-1$, it fills ten bits. The next number is a 1 followed by ten zeros.
```check
same((1023).bit_length(),10)
same((1024).bit_length(),11)
```
:::
::::

:::: exercise Reuse by mistake {#ex-1-2} ★★
Show why scanning upward fails for a single price of 3 and target 6.
::: solution nocheck
Position 3 becomes true from 0. The same pass then uses that new 3 to mark 6. The program has bought the only item twice.
:::
::::

:::: exercise Even with early rejection {#ex-1-3} ★★★
Give a family that still forces a large table if the only new shortcut rejects targets exceeding the sum.
::: solution nocheck
Take prices $2^{b-1},2^{b-1}$ for $b\ge1$ and target $2^b$. Their sum equals the target. The three binary fields use $O(b)$ symbols with separators and the table still needs $2^b+1$ cells.
:::
::::

## Check yourself {#quiz}

```quiz
? What does $N$ count?
- [x] Encoded input length
- [ ] The largest price
- [ ] The output value
> The chosen encoding fixes the unit.

? Which bound is polynomial in $N$?
- [ ] $2^N$
- [ ] $N^N$
- [x] $N^{30}$
> A fixed exponent qualifies even if its practical cost is high.

? What establishes membership in P?
- [ ] A fast example
- [x] A deterministic polynomial-time decider
- [ ] An exhaustive search with no polynomial time bound
> A single correct algorithm with the required worst-case bound suffices.
```
