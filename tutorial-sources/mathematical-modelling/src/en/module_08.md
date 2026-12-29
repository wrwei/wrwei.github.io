---
title: A rinse plan with a water budget
part: 3
minutes: 75
needs: Modules 2, 3 and 7, inequalities and a short exchange argument
lead: The studio has 320 litres and 75 minutes. Choose a feasible plan, prove a lower bound on its water use and identify the measurement that would most challenge your recommendation.
goals:
  - Translate resource constraints into inequalities for two procedures
  - Prove a discrete optimum by concentrating batch sizes
  - Report a recommendation together with its assumptions and limitations
---

## The brief {#project}

Return to the print studio. The 120 L tank starts at 8 mg/L and must finish full at or below 0.8 mg/L. Incoming water has a constant but unknown concentration $B$ between 0.2 and 0.4 mg/L. Spend at most 320 L and 75 minutes. Among plans that meet the target throughout the stated ranges, minimise water use. Choose one of two procedures for the entire run. Do not combine them.

* **Continuous.** Run at 6 L/min. Use the effective exponential model and rate bounds from [Module 7](module_07_EN.html#range). The pump can stop at any time.
* **Batch.** Drain an integer number of litres from 1 to 30. Refill by exactly that amount. The separate drain and fill lines each move 12 L/min and operate in sequence. Allow two additional minutes per batch to switch valves and mix thoroughly, including after the last refill. Assume each draw starts from a uniform tank.

Sketch a plan before reading on. Explain what the 75 minutes include. In a real trial, switching the equipment from simultaneous flow to staged replacement would require fresh evidence about mixing.

## Eliminate continuous operation {#continuous}

At the slowest corner $B=0.4$, $k=0.047$, a continuous rinse takes $\log(19)/0.047\approx62.65$ minutes. That fits the clock but uses about 375.89 L. The water budget buys at most $320/6$ minutes. At that time the worst-case prediction is still about 1.02 mg/L. One admissible failure is enough to rule out a guarantee.

## What should each batch do? {#exchange}

Write the replacement volumes as $w_1,\ldots,w_n$ and their sum as $W$. Each batch multiplies the gap above $B$ by $1-w_j/120$, as in [Module 3](module_03_EN.html#batch). Thus

$$
R=\prod_{j=1}^n(1-w_j/120),\qquad
C_n=8R+B(1-R).
$$

Since $0\le R\le1$, the largest concentration occurs at $B=0.4$. The target is equivalent to $R\le1/19$. Total time is $W/12+W/12+2n=W/6+2n$ minutes. For a fixed $W$, using fewer batches saves time. Does it also remove more dye?

::: theorem Fill the largest batches first
For fixed total water $W$ in whole litres, a plan with as many 30 L batches as possible and at most one smaller batch minimises both $R$ and elapsed time.
:::

::: proof
Take two partial batches of sizes $0<a\le b<30$. Transfer $h=\min(a,30-b)$ litres from the smaller to the larger. The sum stays fixed and their product changes by

$$
(a-h)(b+h)-ab=h(a-b)-h^2<0.
$$

Their contribution to $R$ is $1-(a+b)/120+ab/120^2$. It decreases. If a batch becomes empty, omit it and save two minutes. Otherwise the time is unchanged. At least one partial batch disappears at each transfer. The final arrangement is therefore full batches plus a possible remainder, and no other arrangement with that water total can improve either quantity.
:::

## A lower bound and a plan that attains it {#plan}

Ten full batches leave $R=(3/4)^{10}>1/19$. The smallest additional volume $w$ must satisfy

$$
w\ge120\left(1-\frac{1}{19(3/4)^{10}}\right)\approx7.846.
$$

Use 8 more litres for a total of **308 L in 11 batches**. The elapsed time is 73 minutes 20 seconds. The packed plan's remaining fraction decreases with each additional litre, including the step that completes a full batch. At 307 L even this best arrangement misses the target. Every smaller total fails too.

::: compute Verify the boundary with exact arithmetic
The proof reduces the search to one plan per water total. The script compares rational numbers before converting to decimals for display.
```python
from fractions import Fraction as F
from math import prod

def plan(water):
    full, last = divmod(water, 30)
    batches = [30]*full + ([last] if last else [])
    R = prod(F(120-w,120) for w in batches)
    worst = F(2,5) + F(38,5)*R
    duration = F(water,6) + 2*len(batches)
    return worst, duration

feasible = []
for water in range(321):
    c, minutes = plan(water)
    if c <= F(4,5) and minutes <= 75:
        feasible.append(water)
    if water in [307, 308, 309, 318, 319]:
        print(water, f"{float(c):.6f}", minutes)
assert feasible == list(range(308, 319))
print("minimum litres", min(feasible))
```
```output
307 0.803017 439/6
308 0.799451 220/3
309 0.795884 147/2
318 0.763785 75
319 0.760219 451/6
minimum litres 308
```
Check why the loop includes zero water. A general planning routine should be able to report that no action is needed when the initial concentration already meets the target.
:::

::: widget name=rinse-plan
Start at the worst inlet concentration of 0.4 mg/L. Compare 307, 308 and 319 litres. Switch from full batches to an almost equal split at 308 litres. Which plans meet both budgets and the concentration target? For each failed plan, identify the constraint it violates.
:::

## Write the decision memo {#memo}

**Recommendation under the model.** Drain and replace 30 L ten times, then 8 L once. The mathematical optimum has very little slack. Its worst predicted concentration is about 0.79945 mg/L. Losing one litre on the final replacement raises it to about 0.80302. If only that final volume could fall short by up to one litre, ask for 9 L and reserve time and water for all 9. That is a different uncertainty assumption with a different minimum nominal request.

**First measurement to request.** Take samples at the outlet and in the slowest-mixing corner immediately after the allotted mixing period. A persistent discrepancy challenges the uniformity assumption used in every factor of $R$. A tighter numerical tolerance in the script cannot settle that physical question.

## Exercises {#exercises}

:::: exercise Full batches only {#ex-8-1} ★
Suppose the drain can only remove 30 L at a time. Can either procedure meet the brief?
::: solution
No. Ten full batches fail the concentration test and eleven use 330 L and 77 minutes, exceeding both limits. The continuous procedure already fails the water budget.
```check
same([30*11,30*11//6+22],[330,77])
```
:::
::::

:::: exercise A tighter clock {#ex-8-2} ★★
Keep the 320 L limit but reduce the deadline to 73 minutes. Could using extra water help?
::: solution
Any successful batch plan needs at least 308 L, hence at least 11 batches. Its time is at least $308/6+22>73$ minutes. More water cannot reduce this lower bound. Continuous rinsing still uses too much water.
```check
same(308*10+22*60,73*60+20)
```
:::
::::

:::: exercise Changing background {#ex-8-3} ★★★
Suppose the incoming concentration may differ by batch, with every $B_j\le0.4$ and $B_j\ge0.2$. Is the same optimum valid when the schedule is fixed in advance?
::: solution nocheck
Yes. The update $(1-u_j)C_{j-1}+u_jB_j$ is nondecreasing in both arguments. Induction bounds every sequence by the one with all $B_j=0.4$. This worst sequence remains allowed, so the lower bound and the feasible plan both survive.
:::
::::

## Check yourself {#quiz}

```quiz
? Why is 307 L impossible for a batch plan?
- [ ] 307 is prime
- [x] The most effective arrangement at that total already fails
- [ ] Every batch must use 30 L
> The exchange proof compares the packed arrangement to every possible split.

? What does exact rational arithmetic establish here?
- [x] The model comparison against 0.8 is free of floating-point rounding error
- [ ] The volume delivered is exact in the studio
- [ ] Two minutes is always enough to mix the tank
> Exact computation still uses the stated assumptions about the equipment.

? Which new observation most directly challenges the batch recurrence?
- [ ] A total duration of 73 minutes 20 seconds for 308 L
- [ ] An inlet reading of 0.3 mg/L
- [x] Different concentrations in different locations after mixing
> The recurrence assumes that the withdrawn liquid has the same concentration as the entire tank.
```
