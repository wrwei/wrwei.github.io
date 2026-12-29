---
title: Finding a winning strategy
part: 3
minutes: 55
needs: Induction and remainders after division
lead: You may take one, three or four counters. Solve the game for 100 counters and prove that your strategy works against every possible reply.
goals:
  - Classify positions from the viewpoint of the next player
  - Turn a small table into a conjecture
  - Prove both parts of a winning strategy
---

## Start at the end {#outcome}

Two players alternate turns on one pile. On a turn take exactly 1, 3 or 4 counters, without taking more than remain. Whoever has no legal move loses. There is no chance of a draw because the pile shrinks at every turn. With 100 counters, would you prefer to play first or second?

Call a position **winning** if the player about to move has a strategy that wins against every reply. Call it **losing** if the other player can force a win. The labels change viewpoint at every move.

- A move to even one losing position makes the current position winning.
- If every legal move gives the opponent a winning position, the current position is losing. This includes the empty pile.

These rules are exhaustive by induction. Every move leads to a smaller pile whose status is already determined. Each winning position needs one witness. Each losing position needs **all** moves checked.

::: example The first few decisions nocheck
At 0 we lose. At 1 we take the last counter. At 2 we can only leave 1, so we lose. From 3 or 4 we can empty the pile. From 5 or 6 we can leave 2. But from 7 the only possible remainders are 6, 4 and 3, all winning. So 7 is losing.
:::

::: compute Generate a conjecture
The list at index $n$ will contain every move that hands the opponent a losing position. An empty list means the player to move cannot force a win. Predict the entries at 8 and 9 before running it.

```python
moves = (1, 3, 4)
good = []
for n in range(101):
    good.append([k for k in moves if k <= n and not good[n-k]])

print([n for n in range(30) if not good[n]])
for n in (8, 9, 97, 100):
    print(n, good[n])
assert all((not good[n]) == (n % 7 in {0, 2}) for n in range(101))
```
```output
[0, 2, 7, 9, 14, 16, 21, 23, 28]
8 [1]
9 []
97 [4]
100 []
```

The observed losing sizes repeat in pairs seven apart. The recurrence lets us compute the next entry, but a finite list of examples alone cannot establish that the pattern continues forever.
:::

## Two checks on seven residues {#proof}

::: theorem The losing piles
With moves $1,3,4$, a pile is losing precisely when its size is congruent to 0 or 2 modulo 7.
:::

::: proof
First, two residues in $\{0,2\}$ can differ only by $0,2$ or $5$ modulo 7. None is an allowed move. Thus there is no move between two proposed losing sizes.

Second, every other residue can reach one of them. The table gives one move for each. Each subtraction is legal even for the smallest pile of that residue.

| Remainder | Take | New remainder |
|---|---|---|
| 1 | 1 | 0 |
| 3 | 1 | 2 |
| 4 | 4 | 0 |
| 5 | 3 | 2 |
| 6 | 4 | 2 |

Since 0 is losing, induction on the pile size with these two checks proves the classification.
:::

Now $100=14\cdot7+2$. Choose to play second. After an opening move of 3 you see 97, with remainder 6. Take 4 to leave 93, with remainder 2. Repeat the table rule after **each** opponent move. Your opponent always receives a losing pile and the game ends, so the opponent receives the empty pile.

## The same proof without arithmetic {#mirror}

Change to two piles. A move removes any positive number from exactly one pile. Equal piles have no move to equal piles. Unequal piles can be made equal by reducing the larger pile. Since the empty pair is equal and every move decreases the total, equal piles are exactly the losing positions. The two tests have survived a complete change of move rules.

::: widget name=pile-plan
At 17 counters, can two choices both win? Set the pile to 1 and reverse the terminal rule. Check whether your description of losing positions still works at 0, 1 and 2.
:::

## Exercises {#exercises}

:::: exercise Two good moves {#ex-7-1} ★
Find all winning moves from 17 counters.
::: solution
Taking 1 leaves 16, with remainder 2. Taking 3 leaves 14, with remainder 0. Both moves win. Taking 4 leaves 13, with remainder 6, so it fails against best play.
```check
same((17-1)%7,2)
same((17-3)%7,0)
same((17-4)%7,6)
```
:::
::::

:::: exercise A different subtraction rule {#ex-7-2} ★★
If a turn removes 2 or 3 counters, prove that the losing sizes have remainders 0 or 1 modulo 5.
::: solution nocheck
Both 0 and 1 are terminal. Differences of the proposed residues are 0, 1 or 4 modulo 5. None permits a move between them. For remainders 2, 3 and 4 respectively take 2, 3 and 3, leaving remainder 0, 0 and 1. Induct on the pile size.
:::
::::

:::: exercise Reverse the ending {#ex-7-3} ★★★
Return to moves 1, 3 and 4, but now the player with no move wins. Determine all losing positions.
::: solution
Zero is winning and 1 is losing. For $n>0$, the new status of $n$ equals the old status of $n-1$. Prove this by induction. Moves leaving at least 1 correspond exactly to old moves on $n-1$. An extra move that empties the pile only gives the opponent a win. Thus the losing sizes are precisely the positive integers congruent to 1 or 3 modulo 7.
```check
win = [True]
for n in range(1,101):
    win.append(any(k<=n and not win[n-k] for k in [1,3,4]))
    same(int(win[n]), int(n%7 not in {1,3}))
```
:::
::::

## Check yourself {#quiz}

```quiz
? How do you prove that a position is winning under the original rule?
- [x] Exhibit one move to a losing position.
- [ ] Exhibit one move to a winning position.
- [ ] Count how many counters have gone.
> The opponent is the next player after your move.

? Which pile is losing for moves 1, 3 and 4?
- [ ] 24
- [ ] 25
- [x] 23
> Dividing 23 by 7 leaves 2, a losing residue. The piles of 24 and 25 leave 3 and 4, both winning residues.

? What makes the induction on two piles valid?
- [ ] Every move makes the piles equal.
- [x] Every move decreases the total number of counters.
- [ ] Both piles must start nonempty.
> The total gives a nonnegative integer that decreases regardless of the chosen pile.
```
