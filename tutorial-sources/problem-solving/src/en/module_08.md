---
title: Twelve coins and three weighings
part: 3
minutes: 80
needs: Counting, cases and the strategy arguments of Module 7
lead: One coin differs in mass. Design a fixed schedule that identifies both the coin and the direction of the difference. Then prove the limit even for a strategy that can change its mind.
goals:
  - Distinguish possible physical situations from possible outcomes
  - Design a balanced comparison schedule and decode its results
  - Prove an upper bound for adaptive strategies
---

## The brief {#brief}

You have twelve labelled coins A through L. Exactly one is heavier or lighter than an ordinary coin. All the other coins have the same mass. A balance compares **equal numbers** of coins on its pans, reporting left heavy, right heavy or balance. No extra reference coin is available. Find the odd coin and state whether it is heavy or light in at most three weighings.

Before reading the construction, draw the first weighing as a tree with three branches. Write beside each branch how many physical situations remain possible. A complete submission needs three parts. Give the comparisons, explain how to interpret the results and prove how many coins any strategy can handle.

## Count the branches before choosing the coins {#bound}

With $N$ coins there are $2N$ situations. Three weighings give at most $3^3=27$ result strings, even if the choice of coins depends on earlier results. Thus $N\le13$. This leaves a tantalising possibility. Can we do thirteen?

::: proof A stronger upper bound
Let the first weighing put $s$ coins on each pan. Each branch can distinguish at most $3^2=9$ remaining situations. If the left pan is heavier, either a left coin is heavy or a right coin is light. This gives $2s$ possibilities. A balance leaves $2(N-2s)$ possibilities among the unused coins. Both counts are even, so both must be at most 8.

$$
s\le4,\qquad N-2s\le4,\qquad N\le12.
$$

This proof allows the two later weighings to depend on everything learned so far. It also forces the first split for twelve coins to be four against four, with four left aside.
:::

## Work backwards from a readable result {#columns}

Try an even stronger construction. Decide all three weighings in advance. Use $+$ for left heavy, $-$ for right heavy and $0$ for balance. Write a three-symbol column for each coin, with $+$ meaning place it on the left, $-$ on the right and $0$ leave it aside. With equal numbers on the pans, a **heavy** coin produces its own column as the result. A **light** coin produces the same column with signs reversed.

For instance, if B is placed left, left, right, its column is $(+,+,-)$. A light B yields $(-,-,+)$. We must never use that reversed column for another coin. A zero column is also useless because the two possible masses would be indistinguishable.

There are 26 nonzero strings, forming 13 opposite pairs. For a fixed weighing, nine pairs have a nonzero entry there. Using one from every pair would put nine coins on the balance, an odd number. Omit the pair $(+,+,+)$ and $(-,-,-)$. Each weighing now uses eight coins. We still need to orient the remaining columns so that four go on each side.

## A schedule and its certificate {#plan}

Here is one orientation. Each row gives the instructions for one weighing. To predict the results for a heavy coin, follow its letter through the three rows and record which pan it occupies each time, using $0$ when it sits out.

| Round | Left | Right | Off the balance |
|---|---|---|---|
| 1 | ABCG | DEFH | IJKL |
| 2 | ABFH | GIJK | CDEL |
| 3 | CEHK | BFIL | ADGJ |

::: example Decode a surprising tilt nocheck
The left pan is heavier, then the right pan is heavier, then the left pan is heavier. Which hypothesis fits $(+,-,+)$? A heavy coin must be in ABCG, then GIJK, then CEHK. Only G survives the first two lists, and it fails the third. A light coin must be in DEFH, then ABFH, then BFIL. The intersection is F. It is light.
:::

::: compute Construct the orientation and check every possibility
Choose the representative of each opposite pair whose first nonzero symbol is positive. Search the $2^{12}$ sign choices in a fixed order for one that balances every row. The final nested loops check the resulting comparisons for every possible odd coin, both heavy and light.

```python
from itertools import product

names = "ABCDEFGHIJKL"
columns = [v for v in product((1, 0, -1), repeat=3)
           if any(v) and next(x for x in v if x) == 1 and v != (1, 1, 1)]
assert len(columns) == len(names)
for signs in product((1, -1), repeat=len(names)):
    signed = [tuple(t*x for x in v) for t, v in zip(signs, columns)]
    rows = list(zip(*signed))
    if all(sum(row) == 0 for row in rows):
        break
else:
    raise AssertionError("unbalanced")

pans = []
for row in rows:
    left = "".join(c for c, v in zip(names, row) if v == 1)
    right = "".join(c for c, v in zip(names, row) if v == -1)
    assert len(left) == len(right) == 4 and not set(left) & set(right)
    pans.append((left, right))
    print(left, right)

decode = {}
for odd in names:
    for delta in (-1, 1):
        def mass(pan):
            return sum(10 + delta*(c == odd) for c in pan)
        result = tuple(mass(a)-mass(b) for a, b in pans)
        assert result not in decode
        decode[result] = (odd, delta)
print(len(decode), decode[(1, -1, 1)], decode[(0, -1, 1)])
```
```output
ABCG DEFH
ABFH GIJK
CEHK BFIL
24 ('F', -1) ('K', 1)
```

Finding one set of orientations supplies a construction. Verifying the mass comparisons for all 24 possibilities proves that it works under the stated rules. This is a finite universal claim. A run on just a few chosen coins would leave an essential part of the proof missing.
:::

## Submit a solution someone can audit {#project}

Give a partner the table and a result such as $(0,-,+)$. Ask them to decode it, then to swap the pan assignments of one coin in a single row and check the number of coins on each pan again. Explain which step of your reasoning relied on equality of counts.

Finally, label the two bounds in your report. The count of opposite pairs explains the design of a **fixed** schedule. The first-branch argument rules out thirteen coins even with **adaptive** choices. Confusing their scopes would leave a gap in the optimality claim.

::: widget name=weighing-evidence
Before changing a report, predict which coins it will exclude. Can you find all three impossible result strings? Reverse the tilts on a possible one. The decoded coin should stay the same while its mass difference changes sign.
:::

## Exercises {#exercises}

:::: exercise An unused result {#ex-8-1} ★
Decode $(0,-,+)$. Explain what the result $(0,0,0)$ would mean for the stated assumptions.
::: solution nocheck
K sits out the first weighing, then goes right and left. K is heavy. The all-zero result is impossible because every coin is weighed at least once. Check the record, the balance or the assumption of exactly one odd coin.
:::
::::

:::: exercise Only two weighings {#ex-8-2} ★★
With no reference coin, how many coins can always be handled in two weighings under the same rules?
::: solution
Each first branch can hold at most three cases, so its even count is at most two. Thus $s\le1$ and $N-2s\le1$, giving $N\le3$. Compare A with B and then A with C. Their columns $(+,+),(-,0),(0,-)$ and their negatives are all distinct.
```check
same(len({(1,1),(-1,0),(0,-1),(-1,-1),(1,0),(0,1)}),6)
```
:::
::::

:::: exercise A trusted extra coin {#ex-8-3} ★★★
If a known ordinary coin is available in addition to the suspects, handle thirteen suspects in three weighings and show that fourteen remain impossible.
::: solution
Add the thirteenth suspect to the left pan and the ordinary coin to the right pan in every row. The twelve old cases of each sign retain their results. The new results are the two previously omitted constant nonzero strings. Fourteen suspects give 28 situations, exceeding 27 strings.
```check
same(2*14-3**3,1)
```
:::
::::

## Check yourself {#quiz}

```quiz
? After a balance in the first four-against-four weighing, how many possibilities remain?
- [ ] 4
- [x] 8
- [ ] 16
> Four unused coins could each be heavy or light.

? Why can two coins never have opposite columns in a successful fixed schedule?
- [x] One coin being heavy would give the same results as the other being light.
- [ ] Both would always remain off the balance.
- [ ] One column would have to contain four symbols.
> Negating a column reverses every tilt while preserving balances.

? Which argument rules out thirteen suspects without a reference coin for adaptive strategies?
- [ ] The inequality $26>27$
- [ ] A failure to find a fixed schedule by trial
- [x] The even counts on the first branches
> Each first branch has room for at most eight possibilities once parity is used.
```
