---
title: A blocked factorial study
part: 3
minutes: 115
needs: Modules 3–7, paired differences and elementary Python
lead: Should the workshop move from low pressure and short dwell to high pressure and long dwell? Analyse 24 assigned sheets, quantify uncertainty across rolls and test whether the recommendation survives a change in assumptions.
goals:
  - Plan a blocked factorial design around a prespecified practical effect
  - Compare a paired confidence interval with an exact sharp-null test
  - Check sensitivity to individual blocks and communicate a qualified decision
---

## Write down the decision before looking {#brief}

The workshop wants an average improvement exceeding 2 N per standard strip to justify a slower pressing cycle. The primary comparison is high pressure and long dwell minus low pressure and short dwell. Require the lower endpoint of a two-sided 95% confidence interval for the **mean gain across comparable rolls** to exceed 2 N before recommending a larger trial. Changes in the individual controls are secondary questions.

Sample six rolls independently from the intended population. Cut four comparable sheets from each. Within each roll assign the four combinations of pressure and dwell time by an independent uniform permutation. Process each sheet in a separate run, reset the press between runs and randomise the run order. Measure the same prespecified strip position on each sheet after the same curing period. Record the roll, sheet, assigned settings and any deviations before examining outcomes.

The roll is a block, the sheet is the experimental unit, and a strip supplies the measurement. Assume assignments are followed with no interference across runs. Independent block sampling supports generalisation beyond these 24 sheets. A convenience sample of unusually uniform rolls would weaken that step.

## Read the blocked data {#data}

Here is a synthetic record in newtons. The first sign codes pressure and the second codes dwell. Columns are arranged by treatment to help comparison. They do not show the random run order. Let $D_j$ be the last force minus the first within roll $j$.

| Roll | $--$ | $+-$ | $-+$ | $++$ | $D_j$ |
|---|---:|---:|---:|---:|---:|
| 1 | 8 | 9 | 9 | 13 | 5 |
| 2 | 12 | 12 | 13 | 15 | 3 |
| 3 | 10 | 11 | 12 | 14 | 4 |
| 4 | 14 | 16 | 15 | 20 | 6 |
| 5 | 9 | 10 | 9 | 11 | 2 |
| 6 | 13 | 14 | 14 | 17 | 4 |
| Mean | 11 | 12 | 12 | 15 | 4 |

The baseline force ranges from 8 to 14 N. By subtracting within a roll, any additive roll contribution cancels. The estimated gain is $\bar D=4$ N. From the four cell means, the factorial main effects are both 2 N. The pressure effect increases from 1 N at short dwell to 3 N at long dwell, giving a factorial interaction effect of 1 N under [our convention](module_07_EN.html#coding). These are estimates, and three positive effects do not establish three significant results.

## Estimate uncertainty at the roll level {#interval}

Assume the six differences are independent draws from a common normal distribution with mean $\Delta$ and unknown positive variance. This model permits both measurement variation and variation in gains across rolls. It makes no claim that absolute strengths are identical on every roll. Fit the intercept-only model to the six differences. [Module 3](module_03_EN.html#pivot) gives five residual degrees of freedom.

$$
s_D^2=\frac{1+1+0+4+4+0}{5}=2,\qquad \operatorname{SE}(\bar D)=\sqrt{2/6}.
$$

Using $t_{5,0.975}\approx2.570582$, the interval in newtons is $4\pm2.570582/\sqrt3$, approximately $(2.516,5.484)$. The lower endpoint exceeds the planned 2 N threshold. Only six independent differences support that comparison. Check individual rolls before relying on a distributional assumption.
```check
D_=Matrix([5,3,4,6,2,4])
same(sum(D_)/6,4)
same(sum((x_-4)**2 for x_ in D_)/5,2)
rounds(4-Rational(2570582,10**6)/sqrt(3),"2.516")
rounds(4+Rational(2570582,10**6)/sqrt(3),"5.484")
```
::: widget name=roll-audit
Keep every roll and compare the lower endpoint with the threshold. Then omit each roll in turn. Does removing the largest gain have the greatest effect on the lower endpoint?
:::

## A second calculation with a different null {#randomisation}

Condition on which sheets were assigned to the two intermediate settings within each roll. Within each roll, either remaining sheet was equally likely to receive $++$, with the other receiving $--$. These assignments were independent across rolls. Under the **sharp null** that every sheet gains exactly 2 N from this switch, subtract 2 from each observed high-long response. The resulting adjusted pair consists of the two low-short potential outcomes. Swapping assignments reverses the sign of $D_j-2$.

For a prespecified upper-tail statistic, use $\sum_j(D_j-2)$ and include ties. The observed adjusted differences are $3,1,2,4,0,2$. Five are positive. Only assignments keeping those five signs positive can be at least as extreme. The zero contributes two tied assignments out of 64, giving $p=2/64=0.03125$. Using the absolute sum for a two-sided test gives $4/64=0.0625$.

The sharp-null calculation fixes potential outcomes for these sheets. The paired t interval models a population of differences and targets their mean. Under heterogeneous effects a claim that only the mean equals 2 N does not imply those sign flips. Decide which question matters before choosing a tail, and report both the assumptions and the observed magnitudes.

::: compute Reproduce the analysis and examine sensitivity
The two supplied constants are the 0.975 quantiles for four and five degrees of freedom. After the full analysis, recompute the mean and interval after omitting each roll, then enumerate all 64 assignments for the full sample.
```python
from math import sqrt
from statistics import mean, stdev
from itertools import product

rows = [(8,9,9,13), (12,12,13,15), (10,11,12,14),
        (14,16,15,20), (9,10,9,11), (13,14,14,17)]
d = [v[3]-v[0] for v in rows]
critical = {4: 2.776445, 5: 2.570582}

for omit in range(7):
    z = [x for i,x in enumerate(d, 1) if i != omit]
    half = critical[len(z)-1]*stdev(z)/sqrt(len(z))
    print(omit, mean(z), round(mean(z)-half, 3), round(mean(z)+half, 3))

adj = [x-2 for x in d]
totals = [sum(a*b for a,b in zip(s, adj)) for s in product((-1,1), repeat=6)]
print(sum(t >= sum(adj) for t in totals)/len(totals))
print(sum(abs(t) >= abs(sum(adj)) for t in totals)/len(totals))
```
```output
0 4 2.516 5.484
1 3.8 1.958 5.642
2 4.2 2.358 6.042
3 4 2.037 5.963
4 3.6 2.184 5.016
5 4.4 2.984 5.816
6 4 2.037 5.963
0.03125
0.0625
```
Omitting roll 1 brings the lower endpoint just below 2. Omitting roll 4, which has the largest gain, lowers the average further but also reduces the spread. These are sensitivity calculations. Choosing the most favourable subset after examining them would invalidate the planned interval procedure.
:::

## What could we gain by pooling? {#alternative}

An alternative model fits one intercept per roll and common factorial coefficients, with independent equal-variance normal errors on all sheets. The three sign columns each sum to zero within every roll, so they are orthogonal to the six roll indicators. This gives rank $6+3=9$, leaving 15 residual degrees of freedom. Write $y_{jk}$ for the force on roll $j$ at setting $k$. The fitted value is the roll mean plus the setting mean minus the grand mean. This lies in the model space and its residual sums to zero within every row and column.

The residual sum of squares is 8. Under this model the fitted gain still equals 4, with estimated standard error $\sqrt{(8/15)(2/6)}\approx0.422$ N. Pooling borrows information about noise from the other two settings. If rolls respond differently to changing the settings, a common additive block shift can be too restrictive. The primary analysis uses the observed variation of the six gains themselves.
```check
Y_=Matrix([[8,9,9,13],[12,12,13,15],[10,11,12,14],[14,16,15,20],[9,10,9,11],[13,14,14,17]])
E_=(eye(6)-ones(6)/6)*Y_*(eye(4)-ones(4)/4)
same((E_.T*E_).trace(),8)
rounds(sqrt(Rational(8,15)*Rational(2,6)),"0.422")
```
## What the workshop can conclude {#report}

**Recommend a larger confirmation trial.** For the sampled roll population the estimated mean gain is 4 N, with a 95% paired interval of about 2.52 to 5.48 N under independent normal differences. This clears the prespecified margin. The conclusion is sensitive to one omission, and the data give limited information about the shape of the distribution. Replicate on fresh rolls across the intended production conditions. Also measure the slower cycle's cost and monitor failures of the reset procedure. A gain in average force alone cannot establish that every sheet will benefit.

## Exercises {#exercises}

:::: exercise Recover the interaction {#ex-8-1} ★
Using the four average forces, compute the difference of differences and the regression interaction coefficient.
::: solution
The simple pressure effects are $12-11=1$ and $15-12=3$. Their difference is 2 N. In sign coding the coefficient is one quarter of this, $0.5$ N.
```check
same((15-12)-(12-11),2)
same(Rational(11-12-12+15,4),Rational(1,2))
```
:::
::::

:::: exercise A different sharp null {#ex-8-2} ★★
What is the exact two-sided absolute-sum p-value if the sharp null specifies zero gain for every sheet?
::: solution
All six differences are strictly positive, so only the observed signs and their full reversal qualify. The p-value is $2/64=0.03125$. Removing the 2 N shift eliminated the zero adjusted difference.
```check
same(Rational(2,64),Rational(3125,100000))
```
:::
::::

:::: exercise Plan the next trial {#ex-8-3} ★★★
For rough planning, suppose the standard deviation of differences were known to be $\sqrt2$ N. How many independent rolls would give a normal 95% interval of half-width at most 0.5 N? How many sheets in a complete four-setting block design?
::: solution
Require $1.96\sqrt{2/b}\le0.5$, giving $b\ge30.7328$. Use 31 rolls and 124 sheets. In practice the pilot variance is uncertain. Recheck the calculation at higher plausible standard deviations before committing the run budget.
```check
same(ceiling(2*(Rational(196,100)/Rational(1,2))**2),31)
same(4*31,124)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which units supply the independent paired differences?
- [x] Rolls
- [ ] All four cells within each roll separately
- [ ] Every strip position on the same sheet
> One comparison is made per sampled block.

? Why condition on the allocation of the intermediate settings?
- [ ] To increase the sample size
- [ ] To impose Gaussian errors
- [x] To retain fair swaps of the two settings in the primary comparison
> The specified sharp null relates those two settings alone.

? What conclusion survives the primary analysis?
- [ ] Every sheet gains over 2 N.
- [x] The mean-gain interval clears the margin under the stated assumptions.
- [ ] The interaction must be exactly zero.
> The experimental target was a population mean, with uncertainty from six blocks.
```
