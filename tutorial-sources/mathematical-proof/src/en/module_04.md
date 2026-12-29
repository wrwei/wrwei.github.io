---
title: The contrapositive and the converse
part: 2
minutes: 45
needs: Modules 1 and 2
lead: Prove a statement backwards by negating the conclusion and explaining exactly what follows.
goals:
  - Explain why contraposition preserves truth
  - Find the single row that breaks an implication
  - Distinguish necessary and sufficient conditions
---

## The one way to break a promise {#implication}

“If your train arrives after 10 pm tonight, I will meet you at the station.” Let $P$ mean arrival after that deadline and $Q$ mean I meet you. The promise rules out just one combination, $P$ true and $Q$ false. Meeting your train at noon today is allowed. The promise said nothing about early trains.

The **contrapositive** $\neg Q\Rightarrow\neg P$ fails exactly when $\neg Q$ is true and $\neg P$ is false. That is exactly the forbidden combination above. The **converse** $Q\Rightarrow P$ fails in another row. It would rule out the noon meeting.

::: compute Compare three truth columns
An implication holds if its premise is false or its conclusion is true. Each output row gives $P,Q$ followed by the original implication, its contrapositive and its converse. A 1 denotes true.
```python
from itertools import product

def implies(p, q):
    return int(not p or q)

for p, q in product((0, 1), repeat=2):
    print(p, q, implies(p, q), implies(not q, not p), implies(q, p))
```
```output
0 0 1 1 1
0 1 1 1 0
1 0 0 0 1
1 1 1 1 1
```
Columns three and four give the original implication and its contrapositive. They agree on all four rows. Here enumeration proves equivalence because the table exhausts the possibilities.
:::

## Why negating a conclusion can help {#parity}

::: theorem An even square
For an integer $n$, if $n^2$ is even then $n$ is even.
:::

Starting with $n^2=2k$ leaves a square root. Taking it gives no obvious integer witness for $n=2r$. The opposite of “even” gives an exact expression for $n$ instead. Every integer is either $2r$ or $2r+1$ by division with remainder by 2.

::: proof
Suppose $n$ is odd. Write $n=2r+1$ for an integer $r$. Then

$$
n^2=4r^2+4r+1=2(2r^2+2r)+1.
$$

The expression in brackets is an integer, so $n^2$ is odd. This proves the contrapositive, completing the argument.
:::

## Read the arrow {#necessary}

Divisibility by 4 is **sufficient** for evenness. Evenness is **necessary** for divisibility by 4. Both sentences express $4\mid n\Rightarrow 2\mid n$. The integer 6 shows that the reverse arrow fails. For the square theorem both arrows happen to hold, but they need separate justifications.

## Exercises {#exercises}

:::: exercise Read the direction {#ex-4-1} ★
Translate “an integer is divisible by 6 only if it is divisible by 3” and refute its converse.
::: solution
$6\mid n\Rightarrow3\mid n$. Take $n=3$. It satisfies the latter condition alone.
```check
same([3%6,3%3],[3,0])
```
:::
::::

:::: exercise An odd product {#ex-4-2} ★★
Prove that if $ab$ is odd for integers $a,b$, both factors are odd.
::: solution nocheck
Negating “both odd” gives “at least one even”. If $a=2k$ then $ab=2(kb)$ is even. The case $b=2k$ gives $ab=2(ak)$. These cases exhaust the negation.
:::
::::

:::: exercise A sharper square test {#ex-4-3} ★★★
Determine whether $4\mid n^2$ is equivalent to $2\mid n$ for integers $n$.
::: solution nocheck
Yes. If 4 divides the square, then the square is even, so $n$ is even by the theorem. Conversely $n=2k$ gives $n^2=4k^2$.
:::
::::

## Check yourself {#quiz}

```quiz
? Which statement is equivalent to $P\Rightarrow Q$?
- [ ] $Q\Rightarrow P$
- [ ] $\neg P\Rightarrow\neg Q$
- [x] $\neg Q\Rightarrow\neg P$
> Both $P\Rightarrow Q$ and $\neg Q\Rightarrow\neg P$ rule out exactly the case where $P$ is true and $Q$ is false.

? How do you negate “both factors are odd”?
- [ ] Both are even
- [x] At least one is even
- [ ] Exactly one is even
> An even factor suffices, and the other can have either parity.

? Which is sufficient for an integer to be divisible by 3?
- [x] Divisibility by 12
- [ ] Evenness
- [ ] Divisibility by 4
> Writing $n=12k=3(4k)$ supplies the witness.
```
