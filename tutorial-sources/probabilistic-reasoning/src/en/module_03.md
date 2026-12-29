---
title: Why a wet courtyard connects two independent events
part: 2
minutes: 60
needs: Joint probabilities and the fork from Module 2
lead: Rain and a sprinkler can both leave the stones wet. The gardener’s log sits unopened. Predict what reading it will do to the rain estimate, first before and then after checking the stones.
goals:
  - Specify a common effect with two binary parents
  - Compute a posterior with one explanation still hidden
  - Distinguish a collider from a common parent
---

## Put both explanations on the diagram {#parents}

The sprinkler runs on a timer chosen independently of weather. Let $S=1$ mean it ran during our interval, with $P(s)=0.25$. Keep $P(r)=0.2$ and assume $R\perp S$. Let $W=1$ mean the paving stones are wet at the end of the interval. We have not received either of the reports from [Module 2](module_02_EN.html).

The new arrows form $R\rightarrow W\leftarrow S$. The arrowheads meet at a **collider**. For each pair of parent values we need a wet probability. A splash from a bucket can wet the stones even with neither parent active. Brief rain can leave some patches dry. The complementary probability in each row belongs to dry stones.

| $R$ | $S$ | $P(w\mid R,S)$ | Prior tickets out of 400 | Wet tickets |
| --- | --- | --- | --- | --- |
| 0 | 0 | 0.05 | 240 | 12 |
| 0 | 1 | 0.60 | 80 | 48 |
| 1 | 0 | 0.80 | 60 | 48 |
| 1 | 1 | 0.95 | 20 | 19 |

## Compare three information sets {#condition}

Before looking at the ground, the sprinkler log cannot change the rain probability. Among the 100 tickets with the sprinkler on, 20 have rain. Among the 300 with it off, 60 have rain. Equivalently, summing over both values of $W$ contributes a factor of one in every row.

Now inspect the ground. Wet stones leave 127 tickets, of which 67 have rain, so $P(r\mid w)=67/127$. If the gardener confirms that the sprinkler ran, only the second and fourth rows of the last column survive. The rain probability falls to $P(r\mid w,s)=19/67$. With the sprinkler off it would instead rise to $P(r\mid w,\bar s)=48/60$.

This is **explaining away**. Once we observe a common effect, evidence for one explanation reduces the need for the other in this table. Both events can still occur together. An observed collider permits dependence. The actual size and direction come from the numbers.

## What changes if nobody checks the ground? {#lab}

::: widget name=wet-courtyard
Read the last two bars as alternative log entries. Skip the ground check, vary the sprinkler prior, then restore the wet report. Predict which bars will move before trying it.
:::

With a wet report, raising the sprinkler prior makes rain less necessary as an explanation. Once we know the log entry, changing the sprinkler prior no longer affects that branch. Its prior appears in both numerator and denominator and cancels. The sliders stay away from impossible log entries.

## Check the conditional table {#code}

::: compute Condition with an optional log entry
```python
from fractions import Fraction as F
from itertools import product

wet = [[5, 60], [80, 95]]
prior = {(r, s): [4, 1][r] * [3, 1][s] * 20
         for r, s in product((0, 1), repeat=2)}
weights = {(r, s): n*F(wet[r][s], 100)
           for (r, s), n in prior.items()}
assert sum(weights.values()) == 127

def chance(table, log):
    cells = [(r, n) for (r, s), n in table.items()
             if log is None or log == s]
    return F(sum(r*n for r, n in cells), sum(n for r, n in cells))

for table in (prior, weights):
    print(sum(table.values()), *(chance(table, k) for k in (None, 1, 0)))
```
```output
400 1/5 1/5 1/5
127 67/127 19/67 4/5
```
The columns after the total mean log unknown, sprinkler on and sprinkler off. These probabilities give whole counts for 400 tickets. The code keeps fractions so other table entries can be represented without rounding. If the timer is routinely cancelled in rain, revisit the assumption of independent parents before interpreting the log.
:::

## Exercises {#exercises}

:::: exercise Reverse the query {#ex-3-1} ★
Given wet stones and no log, how likely is it that the sprinkler ran?
::: solution
Count the two rows with the sprinkler on. They contribute $48+19=67$ of the 127 wet tickets, giving $67/127$. Its equality with the rain posterior is a coincidence of this table.
```check
same(Rational(48+19,12+48+48+19),Rational(67,127))
```
:::
::::

:::: exercise Check a dry courtyard {#ex-3-2} ★★
What is $P(r\mid\bar w,s)$? Compare it with the probability if the log is known but the stones are unchecked.
::: solution
Subtract the wet counts from the prior counts in the sprinkler rows. There are 32 dry-ground tickets without rain and one with rain. This gives $1/33$, below the unchecked $1/5$.
```check
same(Rational(20-19,80-48+20-19),Rational(1,33))
```
:::
::::

:::: exercise Change the direction of association {#ex-3-3} ★★★
Replace the wet probabilities in row order by $(0.1,0.1,0.1,0.9)$. Does learning that the sprinkler ran still reduce the rain probability given wet ground?
::: solution
Wet counts become $(24,8,6,18)$. Before reading the log the probability is $24/56$. With the sprinkler on it is $18/26$, which is higher. Wetness now strongly favours the combination.
```check
holds(Rational(18,8+18) > Rational(6+18,24+8+6+18))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which node is the collider?
- [x] $W$
- [ ] $R$
- [ ] $S$
> Both new arrows end at the wetness variable.

? With the original independent parents and no ground observation, what is $P(r\mid s)$?
- [ ] 0.25
- [ ] $19/67$
- [x] 0.2
> Knowing the timer state alone leaves the weather prior intact.

? Which observation most favours rain in the original table?
- [ ] Wet stones with the sprinkler on
- [x] Wet stones with the sprinkler off
- [ ] Wet stones with the log hidden
> Ruling out the sprinkler leaves 48 rainy tickets among 60 wet ones.
```
