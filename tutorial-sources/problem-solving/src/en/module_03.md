---
title: Descent in a circle of differences
part: 1
minutes: 60
needs: Parity, integer powers and induction
lead: Four numbers chase each other round a square. A quantity that sometimes stays still can prove termination if you examine several moves at once.
goals:
  - Separate a weak bound from a proof of termination
  - Analyse several simultaneous updates modulo 2
  - Find a decreasing quantity after rescaling
---

## Four neighbours {#circle}

Write a nonnegative integer at each corner of a square. In one round replace each number by the absolute difference between it and its clockwise neighbour. All four replacements use the **old** numbers. Will every square eventually read zero everywhere?

$$
D(a,b,c,d)=(|a-b|,|b-c|,|c-d|,|d-a|).
$$

::: example A stubborn maximum nocheck
Starting from $(0,1,2,4)$ the next three rows are

$$
(1,1,2,4),\qquad(0,1,2,3),\qquad(1,1,1,3).
$$

If every entry lies between 0 and $M$, every difference does too. The maximum never increases. But it is 4 twice and then 3 twice. Why must it ever go down again?
:::

A finite supply of states guarantees eventual repetition. It allows a nonzero cycle. For three corners the rows $(1,0,1),(1,1,0),(0,1,1)$ repeat in that order. A proof for four numbers must use something special about four.

## Look only at parity {#parity}

Absolute values make it awkward to expand several rounds. Modulo 2 the signs disappear. Both $u-v$ and $v-u$ are congruent to $u+v$. What happens to the first entry after two rounds?

$$
(a+b)+(b+c)\equiv a+c \pmod 2.
$$

The two copies of the middle term cancel. Opposite corners now have the same parity. Repeat the two-round rule on this new row. At each position we now add the values at opposite corners. They have the same parity, so their sum is zero modulo 2. Thus **four rounds always give four even numbers**.

## Shrink the problem {#descent}

::: theorem Four corners
If $0\le M<2^k$ and all four starting integers lie in $[0,M]$, then after at most $4k$ rounds all entries are zero. Here $k$ is a nonnegative integer.
:::

::: proof
For $k=0$ the entries already vanish. Suppose the claim holds for $k-1$ with $k\ge1$. After four rounds every entry is even and still below $2^k$. Divide the row by 2. This new integer row has entries below $2^{k-1}$, so it reaches zero within $4(k-1)$ more rounds.

Dividing a row was never one of the permitted moves. The inference works because $D(2x)=2D(x)$ for every row $x$. Applying this identity repeatedly, the actual row stays twice the divided one for every subsequent round. Hence it too reaches zero within the same number of additional rounds.
:::

This is a **descent** argument. The largest entry on the rescaled row is strictly smaller whenever the original maximum was positive. The unscaled maximum was too weak for a one-step proof.

::: compute Find the first repeated row
Record the first visit time of every row. A repeat supplies both the initial waiting time and the exact period of the eventual cycle.

```python
def step(row):
    return tuple(abs(a-b) for a, b in zip(row, row[1:]+row[:1]))

def cycle(start):
    first = {}
    row = start
    while row not in first:
        first[row] = len(first)
        row = step(row)
    return first[row], len(first)-first[row], row

for x in [(0, 1, 2, 4), (0, 1, 4, 9), (1, 0, 0), (0, 1, 0, 0, 0)]:
    print(x, cycle(x))
```
```output
(0, 1, 2, 4) (7, 1, (0, 0, 0, 0))
(0, 1, 4, 9) (8, 1, (0, 0, 0, 0))
(1, 0, 0) (1, 3, (1, 0, 1))
(0, 1, 0, 0, 0) (1, 15, (1, 1, 0, 0, 0))
```

The all-zero row counts as a cycle of length 1. Compare the reported waiting time with the proof's upper bound. The two descriptions answer different questions.
:::

## Why powers of two matter {#doubling}

For a ring of any length, the parity after $2^j$ rounds at position $i$ is the sum modulo 2 of the original entries at $i$ and $i+2^j$, with positions read cyclically. The one-round formula starts the induction. Applying the $2^j$ rule twice cancels the repeated middle term, giving the rule at $2^{j+1}$.

When the length itself is $2^j$, the two positions coincide. That gives an all-even row, so the same rescaling proof works. The three-corner cycle shows why an argument based on boundedness alone could never have discovered this distinction.

::: widget name=ducci-parity
Inspect rounds 0, 2 and 4. Do opposite entries agree in value or only in parity after two rounds? Switch to the three-entry row and locate the first repeated state. Then predict a round by which the eight-entry row has all entries even.
:::

## Exercises {#exercises}

:::: exercise A guaranteed deadline {#ex-3-1} ★
All four entries are between 0 and 100 inclusive. Use the theorem to give a deadline.
::: solution
Since $2^6=64\le100<128=2^7$, use $k=7$. At most 28 rounds suffice. This bound need not be sharp.
```check
same(4*(100).bit_length(),28)
```
:::
::::

:::: exercise A drop in the sum? {#ex-3-2} ★★
Find a row of four nonnegative integers whose sum increases after one round. Can the sum more than double?
::: solution
The row $(1,0,0,0)$ becomes $(1,0,0,1)$, doubling its sum. Each absolute difference is at most the sum of its two entries, and each entry occurs twice. Hence a larger factor is impossible.
```check
same(sum([1,0,0,1]),2*sum([1,0,0,0]))
```
:::
::::

:::: exercise Rational and signed starts {#ex-3-3} ★★★
Prove that four arbitrary rational numbers also reach zero.
::: solution nocheck
One round makes every entry nonnegative. Multiply the new row by a common positive denominator. The integer theorem applies. Since scaling by any positive factor commutes with $D$, the original row must reach zero at the same step as its scaled copy, counting from the first round.
:::
::::

## Check yourself {#quiz}

```quiz
? Why is the parity of the first entry after two rounds independent of the original second entry?
- [ ] It is the smallest entry.
- [x] It occurs twice modulo 2.
- [ ] Absolute value turns it into zero.
> Two copies sum to an even number.

? Which conclusion follows from bounded nonnegative integer entries and a deterministic update alone?
- [x] Eventually a row repeats.
- [ ] The maximum decreases every round.
- [ ] Zero is inevitable.
> A bounded array of fixed length has finitely many integer states.

? Why is halving an even row helpful?
- [ ] The ordinary rule always halves the maximum.
- [ ] Halving removes all differences.
- [x] It reduces the size while keeping an integer problem of the same form.
> The rule commutes with positive scaling, so the smaller problem controls the larger one.
```
