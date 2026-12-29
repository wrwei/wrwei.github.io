---
title: Working backwards from the last move
part: 1
minutes: 45
needs: Positive integers, divisibility and basic proofs
lead: Two buttons add numbers. Discover how to recover a missing history and prove that some displays can never occur.
goals:
  - Find a forced last move
  - Justify that a reverse procedure always stops
  - Prove an exact condition for reachability
---

## A lost record {#display}

A machine starts with the pair $(1,1)$. Pressing L replaces the left entry by the sum of the entries. Pressing R does the same on the right. One display reads $(14,9)$, another $(39,15)$. Which records could have come from the machine? Recover the sequence of button presses if possible.

Try three forward steps. There are already eight possible strings of buttons, and nobody told us how many steps were taken. Instead, cover the starting display. Imagine that someone has just pressed R. What inequality must you see?

## A choice disappears {#last}

Every entry stays positive. After pressing R, the new right entry exceeds the unchanged left entry. After pressing L the inequality goes the other way. Equality can only occur at the start. When $a>b$, therefore, the only possible last button was L and the preceding pair must have been $(a-b,b)$.

::: example The first display nocheck
Undo the operations, recording the button just removed.

$$
\begin{aligned}
(14,9)&\xrightarrow{L}(5,9)\xrightarrow{R}(5,4)\\
&\xrightarrow{L}(1,4)\xrightarrow{R}(1,3)\\
&\xrightarrow{R}(1,2)\xrightarrow{R}(1,1).
\end{aligned}
$$

We read the **labels in reverse order** to obtain the original history RRRLRL. Checking it forward gives $(1,4)$ after three presses, then $(5,4)$, $(5,9)$ and $(14,9)$.
:::

The second display reduces through $(24,15),(9,15),(9,6),(3,6)$ to $(3,3)$. It gets stuck at the wrong equality. Why can we trust this failure? No other predecessor was possible at any step. A procedure that merely picks one of several predecessors would need a separate argument.

## Recognise all possible displays {#criterion}

The second trail has a clue. All the entries are divisible by 3. A **common divisor** divides both numbers. Their largest positive common divisor is denoted by $\gcd(a,b)$.

::: theorem The display test
A positive integer pair is reachable from $(1,1)$ exactly when its greatest common divisor is 1. Every reachable pair has a unique button history, including the empty history at the start.
:::

::: proof
If $d$ divides $a$ and $b$, it divides their sum. If it divides $a+b$ and $b$, it divides their difference $a$. Thus pressing L preserves the entire set of common divisors. The same argument works for R. Every reachable pair must have greatest common divisor 1.

Conversely, start at any positive pair with greatest common divisor 1. Undo the forced move until the entries agree. Each subtraction keeps both entries positive and strictly decreases their integer sum, so there can only be finitely many steps. At equality $(d,d)$ the greatest common divisor is $d$. It was preserved throughout, so $d=1$. Reversing the trail constructs a legal history. Every predecessor was forced, and the start has no predecessor. This proves uniqueness.
:::

The common divisor rules out impossible goals. The decreasing sum ensures termination. Reversing the moves supplies the missing existence proof. Keep those jobs separate when you try the next problem.

::: compute Replay the recovered history
The code deliberately returns the final equality as well as the buttons. When the equality is wrong the buttons describe a route from a different starting pair.

```python
def recover(a, b):
    assert a > 0 and b > 0
    removed = []
    while a != b:
        if a > b:
            a -= b
            removed.append("L")
        else:
            b -= a
            removed.append("R")
    return a, "".join(reversed(removed))

def replay(d, buttons):
    a = b = d
    for button in buttons:
        if button == "L":
            a += b
        else:
            b += a
    return a, b

for goal in [(14, 9), (39, 15), (37, 23), (1, 1)]:
    d, buttons = recover(*goal)
    assert replay(d, buttons) == goal
    print(goal, (d, d), repr(buttons), d == 1)
```
```output
(14, 9) (1, 1) 'RRRLRL' True
(39, 15) (3, 3) 'RLRLL' False
(37, 23) (1, 1) 'RRRLRLRL' True
(1, 1) (1, 1) '' True
```

A successful replay from $(d,d)$ checks one proposed history. The argument about the larger entry is what rules out a second history. Try $(1,100)$ and compare the number of steps with the size of the smaller entry.
:::

## When would this idea fail? {#branch}

Suppose a third button swaps the two entries. At $(5,4)$ the previous display could now be $(1,4)$ or $(4,5)$. Also, swapping twice leaves any pair unchanged. Our previous proof that histories are unique breaks at its first step. In a new problem, check whether the last action leaves a recognisable trace before you try to undo it.

::: widget name=forced-buttons
Can you make the path follow a straight line for 15 presses? Change the other entry to 2. Which endpoints on that line still have a history from the original start?
:::

## Exercises {#exercises}

:::: exercise An erased button log {#ex-1-1} ★
Recover the history of $(7,4)$ and check it forward.
::: solution
Undo L, R, L, L to reach $(3,4),(3,1),(2,1),(1,1)$. The string LLRL gives $(2,1),(3,1),(3,4),(7,4)$.
```check
a = b = 1
for c in "LLRL":
    if c == "L": a += b
    else: b += a
same(a, 7)
same(b, 4)
```
:::
::::

:::: exercise A different starting point {#ex-1-2} ★★
Which pairs of positive integers can be reached from $(6,6)$? Does divisibility of both entries by 6 suffice?
::: solution
Exactly those with greatest common divisor 6. The reverse walk ends at that common divisor repeated twice. Divisibility alone also allows $(12,12)$, which is impossible.
```check
from math import gcd
same(gcd(12,12),12)
```
:::
::::

:::: exercise Undo several moves {#ex-1-3} ★★★
If $a>b$, show that the number of consecutive L moves to undo before the left entry ceases to be larger is $\lfloor(a-1)/b\rfloor$. Why subtract 1?
::: solution
The final left entry must satisfy $1\le a-kb\le b$. This means $kb\le a-1<(k+1)b$, specifying the quotient. Without the subtraction we would reach zero when $b$ divides $a$. For $(12,3)$ stop after three moves at $(3,3)$.
```check
same((12-1)//3,3)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which button could immediately produce $(5,8)$?
- [ ] L
- [x] R
- [ ] Either button
> The changed entry is strictly larger.

? What guarantees that undoing cannot continue forever?
- [x] The positive integer sum strictly decreases.
- [ ] The greatest common divisor is fixed.
- [ ] The entries remain different at every stage.
> A decreasing positive integer has only finitely many smaller positive values.

? Why is $(8,10)$ impossible from the original start?
- [ ] Their sum is even.
- [ ] The right entry is larger.
- [x] Both entries have a common divisor 2.
> The greatest common divisor remains 1. Even sums occur at $(1,1)$ and $(3,1)$.
```
