---
title: When does the ranking change?
part: 2
minutes: 55
needs: The curves and weighted sum from Module 3
lead: Two proposals tie at equal weights. A third beats both. Find the full interval over which the compromise leads.
goals:
  - Remove dominated options with a witness
  - Derive the switching weights
  - Test a second uncertain judgement
---

## Compare before weighting {#pareto}

Among feasible designs, X **dominates** Y if X costs no more, offers at least as many hours and is strictly better on at least one of these two measures. C costs 35 against D’s 36 and offers 14 hours against 12. Keep C as a witness when filing D. If assisted collection becomes a separate objective, reopen the comparison.

::: compute Find every witness and the surviving set
```python
rows = {'A': (30, 10), 'B': (40, 18), 'C': (35, 14), 'D': (36, 12)}

def dominates(x, y):
    return x[0] <= y[0] and x[1] >= y[1] and x != y

front = []
for y, pair in rows.items():
    better = [x for x in rows if dominates(rows[x], pair)]
    if better:
        print(y, better)
    else:
        front.append(y)
print(front)
```
```output
D ['C']
['A', 'B', 'C']
```
These survivors form the **Pareto frontier** of this list. Each extra four hours costs five more. Whether the panel should pay depends on where those hours fall on the curve.
:::

## Trace the highest line {#switch}

Let $w$ vary from 0 to 1, keeping the cost weight at $1-w$. The scores become

$$
V_A=1-w,\qquad V_C=0.5+0.15w,\qquad V_B=w.
$$

Solving $V_C\ge V_A$ gives $w\ge10/23$. Solving $V_C\ge V_B$ gives $w\le10/17$. Thus C leads alone between about 43.48% and 58.82% and ties at each end. At 50% the A and B lines intersect below C. A pairwise tie need not change the recommendation.

::: widget name=trade-envelope
Move the access weight through both crossings. Next set the value of 14 hours to 45%. Can any weight now make C win?
:::

## Record a robust claim {#robust}

At a fixed midpoint value of 0.65, a panel willing to endorse any weight from 46% to 55% gets the same recommendation. The differences in scores are linear in the weight, so checking both endpoints suffices. Varying the curve itself can break that guarantee. For continuous design spaces, see [Optimisation](../optimisation/index.html).

## Exercises {#exercises}

:::: exercise A competing bid {#ex-4-1} ★
E2 offers 14 hours for 34. Which original survivors does it dominate?
::: solution nocheck
Only C. It saves one for equal access. A costs less and B offers more hours.
:::
::::

:::: exercise A narrow margin {#ex-4-2} ★★
At 55% which competitor is closest to C and by how much?
::: solution
C scores 0.5825. B scores 0.55 and A scores 0.45. The nearest gap is 0.0325 to B.
```check
near(.5+.15*.55-.55,.0325,1e-9)
```
:::
::::

:::: exercise An unsupported design {#ex-4-3} ★★★
Set the midpoint value to 0.45. Prove C can never lead and explain why it still belongs on the frontier.
::: solution nocheck
Now $V_C=0.5-0.05w$. For positive weights it lies below 0.5, while the larger of A and B is always at least 0.5. At zero A wins. C’s physical hours and cost are unchanged, so no single design dominates it.
:::
::::

## Check yourself {#quiz}

```quiz
? Does a duplicate cost and hours pair dominate its original?
- [ ] Yes, always
- [x] No
- [ ] Only at 50%
> One measure must improve strictly.

? Which leads at 60% with the original curve?
- [ ] C
- [ ] A
- [x] B
> B scores 0.60 against C’s 0.59.

? Which crossing matters for the winner?
- [x] An intersection of the highest lines where the lead changes
- [ ] Every pairwise tie
- [ ] Only an intersection at 50%
> A third line can cover a crossing.
```
