---
title: Recurrences from the last move
part: 2
minutes: 50
needs: Modules 1 and 3, induction
lead: Count tilings by removing a final tile. Use the same recurrence to count binary words and prove a closed formula.
goals:
  - Divide objects into smaller disjoint cases
  - Choose initial values that include the empty object
  - Verify a proposed solution by induction
---

## Removing the final tile {#tiles}

Tile a strip of length $n$ with squares of length 1 and dominoes of length 2. Tiles of the same size are identical. For length 3, write the three tilings as 111, 12 and 21. The order matters because a domino can occupy different positions.

Let $T_n$ be the number of tilings. A tiling ending in a square leaves a tiling of length $n-1$. Appending a square reverses that operation, so this class has exactly $T_{n-1}$ members. Removing a final domino likewise gives $T_{n-2}$ possibilities. Every nonempty tiling ends in exactly one of the two types.

$$
T_0=1,\quad T_1=1,\quad T_n=T_{n-1}+T_{n-2}\quad(n\ge2).
$$

There is one way to leave an empty strip tiled, namely using no tiles. If $T_0$ were 0, the formula would miss the single domino covering a strip of length 2.

## A different object with the same pattern {#words}

Let $B_n$ count length-$n$ strings of zeros and ones with no adjacent ones. For $n\ge1$, appending 0 to a valid string of length $n-1$ gives every valid length-$n$ string ending in 0 exactly once. If it ends in 1 and $n\ge2$, the last two digits must be 01. Removing 01 gives an arbitrary valid string of length $n-2$. Appending 01 always works because its initial zero separates the ones.

The recurrence is the same but $B_0=1$ and $B_1=2$. Since $T_1=1$ and $T_2=2$, we have $B_n=T_{n+1}$. To prove this, check the first two values, then use the two preceding equalities in the recurrence.

::: compute Compare an exhaustive count to a recurrence
Why does the recurrence need only two stored values? Watch how Python evaluates the right-hand side before assigning the new pair.
```python
from itertools import product

a, b = 1, 2
for n in range(8):
    count = sum("11" not in "".join(word)
                for word in product("01", repeat=n))
    assert a == count
    print(n, a)
    a, b = b, a+b
```
```output
0 1
1 2
2 3
3 5
4 8
5 13
6 21
7 34
```
The exhaustive method inspects $2^n$ strings for each $n$. To generate the next count by the recurrence, one addition suffices. The integers themselves grow, so the cost of an addition eventually grows too.
:::

::: widget name=tilings
There is also a direct correspondence. For a strip of length $n\ge1$, inspect the $n-1$ gaps between cells. Write 1 where a domino crosses a gap and 0 otherwise. Adjacent 1s would make two dominoes share a cell. Conversely, place one domino across each gap marked 1, then fill every unused cell with a square. This reconstructs exactly one tiling, proving $T_n=B_{n-1}$.

At length 5, find the tiling with code 0101. Regroup the rows by the number of dominoes and use the counts to check Exercise 3.
:::

## Guess a formula and justify it {#closed}

If $r^n$ obeys the recurrence and $r\ne0$, then $r^2=r+1$. The roots are $\phi=(1+\sqrt5)/2$ and $\psi=(1-\sqrt5)/2$. Either sequence of powers obeys the recurrence. By distributing addition, so does any fixed linear combination.

::: theorem
$$
T_n=\frac{\phi^{n+1}-\psi^{n+1}}{\sqrt5}.
$$
:::

::: proof
The formula gives $(\phi-\psi)/\sqrt5=1$ at zero. At one, factor the numerator to get the same expression multiplied by $\phi+\psi=1$. These two values agree with the initial data. Since the expression obeys the recurrence, induction proves agreement at every later index.
:::

A formula involving irrational numbers can yield an integer exactly. For large $n$, the integer recurrence avoids loss of precision from evaluating those powers in floating point.

## Exercises {#exercises}

:::: exercise Count by hand {#ex-4-1} ★
List all tilings for $n=4$.
::: solution
They are 1111, 112, 121, 211 and 22. There are three ending in a square and two ending in a domino.
```check
same(3+2,5)
```
:::
::::

:::: exercise Two colours {#ex-4-2} ★★
Squares come in two colours and dominoes in one. Give the new recurrence and initial values.
::: solution nocheck
$C_0=1$, $C_1=2$. A last square has two choices, giving $C_n=2C_{n-1}+C_{n-2}$ for $n\ge2$. Colour matters only in the square case.
:::
::::

:::: exercise Count by number of dominoes {#ex-4-3} ★★★
Prove $T_n=\sum_{j=0}^{\lfloor n/2\rfloor}\binom{n-j}{j}$.
::: solution nocheck
With $j$ dominoes there are $n-2j$ squares, hence $n-j$ tiles altogether. Choose which $j$ tile positions hold dominoes. The choices of $j$ are disjoint and exhaust the tilings.
:::
::::

## Check yourself {#quiz}

```quiz
? What is $T_2$?
- [ ] 1
- [ ] 3
- [x] 2
> One domino or two squares fill the strip.

? A valid binary word has length at least two and ends in 1. Which suffix must it have?
- [ ] 11
- [x] 01
- [ ] 10
> The preceding digit cannot be 1.

? Why do $T_n$ and $B_n$ differ despite sharing a recurrence?
- [x] Their initial values differ
- [ ] Only one counts finite objects
- [ ] The recurrence gives several choices for each next term
> The two starting values determine each subsequent term uniquely.
```
