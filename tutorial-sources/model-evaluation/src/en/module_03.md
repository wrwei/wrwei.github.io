---
title: Who goes to the front of the queue?
part: 2
minutes: 55
needs: The audit definitions in Module 1 and ordered pairs
lead: A new model ranks requests by suspicion. Two requests have the same score and there is one slot left. Evaluate the ordering before deciding how to break the tie.
goals:
  - Build a receiver operating characteristic curve from a score table
  - Count concordant and tied pairs to find the area
  - Distinguish ranking quality from performance in the first few slots
---

## Start with six labelled cases {#scores}

On a small validation batch the model gives a higher score when a title seems more likely to be missing. Scores here are points on a scale. No probability interpretation has been claimed. The plus cases truly are missing.

| Request | A | B | C | D | E | F |
| --- | --- | --- | --- | --- | --- | --- |
| Score | 9 | 8 | 7 | 7 | 4 | 2 |
| Class | + | − | + | − | + | − |

For each threshold, refer everyone scoring at least that much. The **ROC curve** plots false positive rate among negatives horizontally and true positive rate among positives vertically. At eight, one of three negatives and one of three positives are referred. At seven both counts jump to two. A pure threshold cannot select C without D.

## Count the pairs {#area}

Choose a positive and a negative independently and uniformly from their respective groups. Award one point if the positive ranks higher, half for a tie and none otherwise. The average equals the area under the ROC curve, **AUC**, when successive points are joined by straight lines.

::: compute Compare pair counting with a trapezoid sum
```python
from fractions import Fraction

pos, neg = [9,7,4], [8,7,2]
wins2 = sum(2*(p>n)+(p==n) for p in pos for n in neg)
area = Fraction(0)
x = y = 0
for cut in sorted(set(pos+neg),reverse=True):
    u = Fraction(sum(n>=cut for n in neg),len(neg))
    v = Fraction(sum(p>=cut for p in pos),len(pos))
    area += (u-x)*(v+y)/2
    x,y = u,v
    print(cut,x,y)
print(area)
assert area == Fraction(wins2,2*len(pos)*len(neg))
```
```output
9 0 1/3
8 1/3 1/3
7 2/3 2/3
4 2/3 1
2 1 1
11/18
```
Each new negative adds a horizontal width of one third. The height counts the fraction of positives already above that negative. Averaging the starting and ending heights gives the tied positives half credit. The three positives earn 3, 1.5 and 1 points out of nine possible wins in total.
:::

## What happens in the first three slots? {#top}

For three slots take A and B and choose uniformly between C and D. Expected hits are 1.5. A single shift will see either one or two. Use a declared tie rule that staff can reproduce. If the desk always has three slots, also report the number found in those slots. AUC averages over pairs far below the cut as well.

## Exercises {#exercises}

:::: exercise An exact share {#ex-3-1} ★
What fraction of the nine pairs are ties?
::: solution
Only C and D tie, so $1/9$.
```check
same(3*3,9)
```
:::
::::

:::: exercise Swap the leaders {#ex-3-2} ★★
What if A and B exchange scores?
::: solution nocheck
One winning pair becomes a loss. AUC falls by $1/9$ to $1/2$. The first two slots still give one hit.
:::
::::

:::: exercise Change the scale {#ex-3-3} ★★★
Give a transformation that preserves the area but changes who qualifies at threshold eight.
::: solution nocheck
Double every score. Order and ties stay fixed, but E now reaches eight. To preserve the original referrals double the threshold too.
:::
::::

## Check yourself {#quiz}

```quiz
? What does the ROC horizontal axis measure?
- [x] False positive rate
- [ ] Recall
- [ ] Precision
> Its denominator counts negatives.

? What happens to a tied pair in this area calculation?
- [ ] Always a full point
- [ ] Omit it from the denominator
- [x] Half a point
> Linear interpolation gives half credit.

? What does the top-three result also need?
- [ ] A probability interpretation of each score
- [x] A tie rule
- [ ] A test set containing only positives
> The third and fourth positions share a score.
```
