---
title: Nested models, ANOVA and contrasts
part: 2
minutes: 95
needs: Modules 1–3, orthogonal sums and simple probability densities
lead: Three settings give three sample means. A planned comparison detects a difference at the 5% level while a test of all three means does not. Derive both tests and explain how this can happen.
goals:
  - Derive the extra sum of squares and its exact null distribution
  - Build a one-way ANOVA table and partition the setting effect into contrasts
  - Distinguish planned inference from a search over many comparisons
---

## What does an extra column buy? {#nested}

Suppose two designs are fitted to the same observations and every response mean allowed by the smaller design also belongs to the larger one. These are **nested models**. Let their column spaces be $\mathcal C_0\subset\mathcal C_1$ of dimensions $p_0<p_1<n$, their orthogonal projections $H_0,H_1$ and their residual sums of squares $\mathrm{RSS}_0,\mathrm{RSS}_1$.

A larger model can always fit at least as well. To separate genuine evidence from the gain expected by fitting noise, consider $D=H_1-H_0$. Since $H_1H_0=H_0$ and by transposition $H_0H_1=H_0$, we get $D^2=D$. The matrix is symmetric and projects onto the part of $\mathcal C_1$ perpendicular to $\mathcal C_0$. Its rank is $q=p_1-p_0$, the number of new independent directions.

The smaller model's residual is $DY+(I-H_1)Y$. The two pieces are orthogonal. Therefore the **extra sum of squares** is precisely the squared length of the newly fitted component.

$$
\mathrm{RSS}_0-\mathrm{RSS}_1=\|DY\|^2.
$$

::: theorem A nested-model F test
Assume a fixed design, independent Gaussian errors of common variance $\sigma^2>0$ and a mean in $\mathcal C_1$. Under the null hypothesis that the mean lies in $\mathcal C_0$, put $\nu=n-p_1$. Then

$$
F=\frac{(\mathrm{RSS}_0-\mathrm{RSS}_1)/q}{\mathrm{RSS}_1/\nu}\sim F_{q,\nu}.
$$
:::

**Proof.** Under the null both $D$ and $I-H_1$ annihilate the mean. Rotate the noise into orthonormal bases for the smaller fitted space, the extra space and the full residual space, as in [Module 3](module_03_EN.html#rotate). Dividing each squared length by $\sigma^2$ gives independent $\chi^2_q$ and $\chi^2_\nu$ variables for the last two spaces. Their ratio after dividing by their respective degrees of freedom defines the stated $F$ distribution.

A mean component in the extra space increases the expected numerator by its squared length divided by $q$. This motivates rejecting for large $F$. If the models are not nested, a difference of their projections need not be a projection at all, and this argument breaks down.

## Three settings on one table {#anova}

Add a third press setting to the trial. Assume independent strips, a common variance and the normal model. Each setting gets its own mean in the full model. The reduced model fits one common mean to every observation. The null is $\mu_A=\mu_B=\mu_C$. This comparison is **one-way analysis of variance** (ANOVA), with setting as the single factor.

| Setting | Strip forces (N) | Mean | Within-setting RSS |
|---|---|---:|---:|
| A | 8, 10, 12 | 10 | 8 |
| B | 11, 13, 15 | 13 | 8 |
| C | 12, 14, 16 | 14 | 8 |

With $g$ groups of sizes $n_j$, denote the group means by $\bar y_j$ and overall mean by $\bar y$. The projection onto the extra space repeats $\bar y_j-\bar y$ at all $n_j$ entries of group $j$. Hence the between-group sum of squares is $\sum_j n_j(\bar y_j-\bar y)^2$. The total corrected sum of squares is $\sum_i(y_i-\bar y)^2$. It partitions into the between-group sum and the within-group RSS.

::: example Fill in the ANOVA table
Here $\bar y=37/3$. The between-group variation is $3[(7/3)^2+(2/3)^2+(5/3)^2]=26$. Divide each sum of squares by its degrees of freedom to obtain a mean square.

| Source | Sum of squares | Degrees of freedom | Mean square |
|---|---:|---:|---:|
| Settings | 26 | $g-1=2$ | 13 |
| Residual | 24 | $n-g=6$ | 4 |
| Total about the mean | 50 | $n-1=8$ | — |

The observed statistic is $F=13/4=3.25$. The total row uses $n-1$ because the common mean was fitted before measuring total variation.
```check
y_=Matrix([8,10,12,11,13,15,12,14,16])
fit_=Matrix([10]*3+[13]*3+[14]*3)
mid_=ones(9,1)*sum(y_)/9
same((y_-mid_).dot(y_-mid_),50)
same((y_-fit_).dot(y_-fit_),24)
same((fit_-mid_).dot(fit_-mid_),26)
```
:::

## Ask a narrower question {#contrasts}

Before seeing any strips the engineer had specified two quantities. The first compares the average of the two new settings with A, and is the primary test. The second describes how the new settings differ. Put

$$
L_1=-\mu_A+\tfrac12\mu_B+\tfrac12\mu_C,\qquad L_2=-\mu_B+\mu_C.
$$

For any group contrast with coefficients $c_j$, its estimate $\hat L_c=\sum_j c_j\bar Y_j$ has variance $\sigma^2\sum_j c_j^2/n_j$. This follows from independence and the variance of each group mean. The covariance with the estimate $\hat L_d$ of another contrast is $\sigma^2\sum_j c_jd_j/n_j$. A zero weighted sum gives **orthogonal contrasts**. The estimates are then independent in the Gaussian model, although their studentised statistics use the same estimated noise scale.

The observation weight vector for $c$ repeats $c_j/n_j$ on group $j$. It lies in the group space and is perpendicular to the all-ones column. Normalise this vector to unit length, take its dot product with $Y$ and square the result. This gives the contrast sum of squares

$$
\mathrm{SS}_c=\frac{\hat L_c^2}{\sum_j c_j^2/n_j},\qquad t_c=\frac{\hat L_c}{s\sqrt{\sum_j c_j^2/n_j}},\qquad t_c^2=\mathrm{SS}_c/s^2.
$$

Our two orthogonal directions span the entire two-dimensional extra space. They give $\hat L_1=3.5$ and $\hat L_2=1$, with sums of squares $3.5^2/(1/2)=24.5$ and $1^2/(2/3)=1.5$. Their sum is 26. Almost all of the evidence lies along the first direction. Its studentised value is $3.5/\sqrt2\approx2.475$, exceeding the two-sided 5% cutoff $t_{6,0.975}\approx2.447$. The omnibus test averages the gain over both directions, diluting this particular signal.

::: widget name=contrast-plane
Set the within-group offset to 2. Move B and C in opposite directions while keeping their sum fixed. Which comparison changes? Then increase the within-group spread and watch the scaled statistics.
:::

::: compute Compute a tail probability without a table
For $F_{2,6}$, write $F=(U/2)/(V/6)$ with independent chi-squares. Since $U\sim\chi^2_2$ has tail $e^{-u/2}$ at $u\ge0$, conditioning on $V$ gives $P(F\ge f)=E[e^{-fV/6}]$ for $f\ge0$. Each of the six independent squared normal terms contributes $(1+f/3)^{-1/2}$ by a Gaussian integral. Thus the answer is $(1+f/3)^{-3}$.
```python
from statistics import mean
from math import sqrt

groups = [[8, 10, 12], [11, 13, 15], [12, 14, 16]]
means = list(map(mean, groups))
within = sum((x-mean(g))**2 for g in groups for x in g)
between = sum(3*(m-mean(means))**2 for m in means)
F = (between/2)/(within/6)
print(round(F, 4), round((1+F/3)**(-3), 6))
for contrast in ((-1, 0.5, 0.5), (0, -1, 1)):
    L = sum(a*m for a, m in zip(contrast, means))
    scale = sum(a*a/3 for a in contrast)
    ss = L*L/scale
    t = L/sqrt(scale*within/6)
    print(round(L, 3), round(ss, 3), round(t, 3))
```
```output
3.25 0.110592
3.5 24.5 2.475
1 1.5 0.612
```
The omnibus p-value exceeds 0.05. The equal-means null allows one common mean. It imposes two restrictions on the three group means. The omnibus test averages over the two contrast directions, while the planned test concentrates on one. Their rejection regions differ, so only the planned comparison is significant here.
:::

## If many comparisons are the goal {#multiple}

Suppose we want intervals for all three pairwise differences, or the freedom to choose which of the three to report after looking. To obtain simultaneous coverage of at least $1-\alpha$, construct each interval at level $1-\alpha/3$. The probability that **any** misses its target is at most the sum of the three individual miss probabilities. This is the **Bonferroni** argument. It needs no independence.

For $\alpha=0.05$ and six residual degrees of freedom, the two-sided critical value becomes $t_{6,1-0.05/6}\approx3.28746$. Each pairwise difference has standard error $2\sqrt{2/3}$. All three intervals include zero. The scientific question and the set of intended comparisons determine which error probability is relevant.

## Exercises {#exercises}

:::: exercise Rescale a contrast {#ex-4-1} ★
Double every coefficient of the primary contrast. What happens to its estimate, standard error and sum of squares?
::: solution
The estimate and its standard error both double. The squared estimate and variance factor both quadruple, so the sum of squares stays at 24.5.
```check
same(7**2/(Rational(4+1+1,3)),Rational(49,2))
```
:::
::::

:::: exercise An additional slope {#ex-4-2} ★★
Adding one predictor reduces RSS from 72 to 60. The larger model has 15 residual degrees of freedom. Calculate the partial F statistic and the magnitude of the corresponding t statistic.
::: solution
The residual mean square is $60/15=4$. Assuming the predictor adds an independent direction, the extra sum of squares is 12 on one degree of freedom, so $F=3$ and the magnitude is $\sqrt3$.
```check
same((72-60)/(Rational(60,15)),3)
```
:::
::::

:::: exercise Unequal group sizes {#ex-4-3} ★★★
With group sizes $3,3,6$ in order, do the two earlier contrasts remain orthogonal? Find a replacement for the first contrast still comparing the two new settings with A.
::: solution
The cross term is $-1/6+1/12=-1/12$, so orthogonality fails. For $(-1,b,c)$ impose $b+c=1$ and $-b/3+c/6=0$. This gives $b=1/3,c=2/3$, comparing the pooled new strips with A. The scientific target changes because the new settings receive different weights.
```check
same(-Rational(1,6)+Rational(1,12),-Rational(1,12))
same(solve([x+y-1,-x/3+y/6],[x,y]),{x:Rational(1,3),y:Rational(2,3)})
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which residual sum of squares and divisor does the nested F test use to estimate the noise variance?
- [x] The larger model's, divided by its residual degrees of freedom
- [ ] The smaller model's, divided by the sample size
- [ ] The difference of the two, with no division
> The full residual space is orthogonal to the extra fitted directions.

? When two contrasts are orthogonal in a balanced one-way Gaussian model, what is independent?
- [ ] Their two t statistics using the same estimated variance
- [x] Their unstandardised estimates
- [ ] The two residual sums for every possible model
> Independent normal coordinates may still share a random denominator after standardisation.

? What allows the Bonferroni guarantee?
- [ ] Every interval must miss together.
- [ ] The tests use independent data.
- [x] The union bound applies to miss events.
> The probability of at least one miss cannot exceed the sum of the separate miss probabilities.
```
