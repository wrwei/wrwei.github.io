---
title: Find a useful first split
part: 2
minutes: 60
needs: The squared error identity and sorted lists
lead: The club suspects that changing trays after three sheets adds time. Fit a rule with two predictions and check whether the data really locate that break.
goals:
  - Enumerate distinct threshold partitions
  - Compute the gain from replacing a mean by two means
  - Compare regression and classification criteria
---

## Turn a question into two leaves {#partition}

A **decision stump** asks a single question. If the sheet count $x\le t$, go left. Otherwise go right. Each final group, or leaf, predicts its own mean duration. With the six jobs ordered by sheets, the targets are 6, 8, 7, 15, 14 and 16. For $t=3.5$ the means are 7 and 15. The query of three sheets receives 7 regardless of file size.

Only the partition matters to training loss. Every threshold from 3 inclusive to 4 exclusive gives the same partition here. Try midpoints of consecutive distinct training values, keeping both children nonempty. Repeated sheet counts must travel together. If several questions tie, choose the smaller threshold for this one-feature problem.

## Account for every row {#gain}

Define $S(A)$ as the sum of squared deviations about group A's own mean. Splitting the parent P into L and R gives gain $S(P)-S(L)-S(R)$. Each row contributes once. Averaging the two child mean squared errors without weighting would give a singleton the same influence as the five other jobs combined.

::: compute Compare all five questions
```python
from fractions import Fraction as F

def sse(ys):
    return sum(y*y for y in ys) - F(sum(ys)**2, len(ys))

rows = list(enumerate([6,8,7,15,14,16], 1))
xs = sorted({x for x,y in rows})
scores = []
for a,b in zip(xs,xs[1:]):
    t = F(a+b,2)
    left = [y for x,y in rows if x <= t]
    right = [y for x,y in rows if x > t]
    loss = sse(left) + sse(right)
    scores.append((loss,t))
    print(float(t), str(loss))
loss,t = min(scores)
print('best', float(t), 'gain', str(sse([y for x,y in rows])-loss))
assert (loss,t) == (4,F(7,2))
```
```output
1.5 70
2.5 52
3.5 4
4.5 52
5.5 70
best 3.5 gain 96
```
Expanding the square gives $S(A)=\sum y_i^2-(\sum y_i)^2/|A|$ for a nonempty group. The best split leaves two squared minutes on each side. The gain of 96 describes a pattern in this sample. It cannot establish that changing trays caused the jump.
:::

::: widget name=print-split
Move the cut across the five gaps. Dots are observed minutes and the horizontal lines are fitted means. Change the third job from 7 to 16 minutes. Find the new best gap and explain which jobs changed groups.
:::

Check the modified example. Moving the cut to 2.5 sends C to the right, leaving means 7 and 15.25. The two error sums are 2 and 2.75. Restore the original data before working on warnings.

## A different question for warnings {#classes}

For a binary target let $p$ be the positive share in a node. Its Gini impurity $2p(1-p)$ is the chance that two independent draws with replacement from the node have different labels. At the root it is $4/9$. The split after three gives impurities 0 and $4/9$. Weighting by child sizes gives $2/9$, a reduction of $2/9$. Try separating F alone before assuming the two objectives rank questions alike.

## Exercises {#exercises}

:::: exercise A larger print run {#ex-3-1} ★
Predict eight sheets with the winning stump. Is this extrapolation reliable?
::: solution
Eight goes right and receives 15. The same leaf covers every larger count. The sample ends at six, so the flat continuation needs checking.
```check
same((15+14+16)/3,15)
```
:::
::::

:::: exercise Separate F {#ex-3-2} ★★
Compare the weighted Gini impurity after five with the split after three.
::: solution
The left has one positive in five and the right is pure. The result is $(5/6)(8/25)=4/15$, larger than $2/9$. The split after three is better on this comparison.
```check
same(4*9-2*15,6)
```
:::
::::

:::: exercise Prove a useful shortcut {#ex-3-3} ★★★
Show that for child sizes $a,b$ and means $u,v$ the regression gain equals $ab(u-v)^2/(a+b)$.
::: solution
Let $m=(au+bv)/(a+b)$. Apply the constant predictor identity within each child. The excess for using the parent mean is $a(u-m)^2+b(v-m)^2$. Substitute $u-m=b(u-v)/(a+b)$ and $v-m=a(v-u)/(a+b)$ and simplify. With three per side the result is 96.
```check
same(3*3*(7-15)**2/6,96)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why ignore a cut between identical values?
- [x] One threshold must route both alike
- [ ] The outcomes must match
- [ ] Such jobs are duplicates
> The decision uses only the chosen feature.

? Which cost is minimised here for minutes?
- [ ] Largest leaf size
- [x] Sum of both child error sums
- [ ] Number of positive jobs
> Each job has equal weight.

? What does a pure class leaf imply?
- [ ] Future labels are certain
- [ ] Durations match exactly
- [x] Training labels there agree
> Purity describes observed classes only.
```
