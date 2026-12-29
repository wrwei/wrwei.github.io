---
title: Comparing two models on one test set
part: 8
minutes: 75
needs: Module 2, the binomial distribution, and confidence intervals
lead: Decide whether one model really beats another when both answered the same questions.
goals:
  - Compute the standard error of an accuracy, and the number of test cases needed for a given precision
  - Compare two models scored on the same cases with McNemar's exact test on the cases where they disagree
  - Use paired differences or a paired bootstrap for other metrics, and adjust for several comparisons
---

## How noisy is one score? {#standard-error}

A fixed model with population accuracy $p$, scored on $n$ independent cases drawn from the same population, gets a binomial number of them right. The observed accuracy $\hat p$ therefore has variance $p(1-p)/n$ and **standard error**
$$
\operatorname{SE}(\hat p)=\sqrt{\frac{p(1-p)}{n}}.
$$
Since $p$ is unknown, an approximate 95% interval puts $\hat p$ in its place: $\hat p\pm1.96\sqrt{\hat p(1-\hat p)/n}$. Inverting the formula sizes a test set: for a target half-width $h$ and planning value $p$, use approximately $n=1.96^2\,p(1-p)/h^2$ cases. Expecting at least ten errors and ten successes is a rough guide, with no guarantee of nominal coverage. Below that, use an exact binomial or a Wilson interval. A percentile bootstrap can also fail. With no errors, every resample is perfect and its interval is $[1,1]$.

::: example A reasoning benchmark
For a model with population accuracy 80% on 1,319 independent problems, $\operatorname{SE}=\sqrt{0.8\times0.2/1319}\approx0.0110$, so the approximate 95% interval has half-width $2.2$ percentage points. Pinning the accuracy down to $\pm1$ point would need about $6{,}147$ problems.
```check
se = sqrt(Rational(4,5)*Rational(1,5)/1319)
rounds(se, "0.0110")
rounds(1.96*se*100, "2.2")
n_needed = Rational(196,100)**2*Rational(4,5)*Rational(1,5)/Rational(1,100)**2
rounds(n_needed, "6147")
```
:::

## Paired evidence {#paired}

When the same independent, identically distributed cases are given to both models, let $n_{10}$ count cases only A gets right and $n_{01}$ cases only B gets right. These **discordant** cases determine the direction of the difference. Under equal population accuracies, $P(A\text{ only})=P(B\text{ only})$, since the probability both are correct cancels. Conditional on $m=n_{10}+n_{01}$ discordant cases, the null distribution of $n_{10}$ is $\operatorname{Binomial}(m,\tfrac12)$. The exact two-sided p-value is
$$
p=\min\big(1,\ 2\,P(X\le\min(n_{10},n_{01}))\big),\qquad X\sim\operatorname{Binomial}\big(n_{10}+n_{01},\tfrac12\big).
$$
This is **McNemar's exact test**. Even with no discordant cases the formula works, giving $p=1$. For large $m$, comparing $(n_{10}-n_{01})^2/m$ with a $\chi^2$ distribution with one degree of freedom approximates the test. For small $m$ that approximation can be inaccurate.

Let $d_i=a_i-b_i$, where $a_i$ and $b_i$ indicate correctness. The observed difference in accuracy is $\bar d=\hat p_A-\hat p_B$. Since $d_i^2=1$ exactly on discordant cases, the empirical variance with divisor $n$ is $m/n-\bar d^2$. Divide by $n$ and take the square root for a plug-in standard error. The usual sample variance with divisor $n-1$ would give $\sqrt{(m/n-\bar d^2)/(n-1)}$ for $n>1$.

The population variance of the difference is $\operatorname{Var}(\hat p_A)+\operatorname{Var}(\hat p_B)-2\operatorname{Cov}(\hat p_A,\hat p_B)$. Treating the results as independent overstates uncertainty when the covariance is positive, as often happens when both models find the same cases hard. For other metrics too, a **paired bootstrap** resamples whole cases, keeping both results together and recomputing the metric difference each time. With very few discordant cases a bootstrap interval for the accuracy difference can be misleading. For testing equal accuracies use the exact test above.

Now let $m$ denote the number of tests across models or benchmarks. If each has level $\alpha$, the union bound gives an upper bound of $\min(1,m\alpha)$ on the probability of at least one false rejection, regardless of dependence. **Bonferroni** compares each of the $m$ p-values with $\alpha/m$. **Holm** sorts them and compares the $j$-th smallest with $\alpha/(m-j+1)$; it rejects every hypothesis before the first that fails, and none from it on. Both keep the chance of any false alarm at most $\alpha$, and Holm rejects whatever Bonferroni rejects, and sometimes more.

::: example Fifteen against five
On 200 cases, A alone is right on 15 and B alone on 5. Then $p=2\,P(X\le5)$ with $X\sim\operatorname{Binomial}(20,\tfrac12)$, which is $2\times21{,}700/2^{20}\approx0.041$. A's advantage is $10/200=0.05$, with paired standard error $\sqrt{(20/200-0.05^2)/200}\approx0.022$. If both models were near 80% accuracy, assuming independence would give an estimated standard error equal to $\sqrt{2\times0.8\times0.2/200}=0.040$, almost twice as large. The $\chi^2$ approximation, with statistic $10^2/20=5$, gives $p\approx0.025$, smaller than the exact $0.041$.
```check
tail = sum(binomial(20, j) for j in range(6))
same(tail, 21700)
rounds(2*Rational(tail, 2**20), "0.041")
d = Rational(10, 200)
rounds(sqrt((Rational(20, 200) - d**2)/200), "0.022")
same(sqrt(2*Rational(4,5)*Rational(1,5)/200), Rational(1,25))
same(Rational((15 - 5)**2, 15 + 5), 5)
rounds(erfc(sqrt(Rational(5,2))), "0.025")
```
:::

::: compute An exact test and a bootstrap
Compute McNemar's exact p-value, then a paired bootstrap of the difference in accuracy for the counts of Example 18.2, with 2,000 resamples.
```python
import random
from math import comb

def mcnemar_exact(n10, n01):
    n, k = n10 + n01, min(n10, n01)
    return min(1.0, 2 * sum(comb(n, j) for j in range(k + 1)) / 2 ** n)

print(f"p = {mcnemar_exact(15, 5):.4f}")

# One entry per case: +1 if only A is right, -1 if only B is, 0 if they agree.
cases = [1] * 15 + [-1] * 5 + [0] * 180
random.seed(4)
diffs = sorted(sum(random.choices(cases, k=len(cases))) / len(cases) for _ in range(2000))
print(f"difference {sum(cases) / len(cases):.3f}, 95% interval [{diffs[49]:.3f}, {diffs[1949]:.3f}]")
```
```output
p = 0.0414
difference 0.050, 95% interval [0.010, 0.095]
```
:::

## In the AI series {#ai}

[Module 1](../ai/module_01_EN.html#s10) of the AI series introduces standard errors, bootstrap intervals and McNemar's test, and [Lab 4](../ai/module_01_EN.html#lab4) shows when the bootstrap and the test disagree. [Module 7](../ai/module_07_EN.html#s12) asks for baselines and uncertainty in "Baselines and uncertainty", and [Module 9](../ai/module_09_EN.html#s12) compares checkpoints on small suites in "Paired evidence on small suites".

[Module 13 of the Foundation Models and Pre-training series](../llm/module_13_EN.html#sure) applies these intervals and paired comparisons to multiple-choice benchmarks.

## Exercises {#exercises}

:::: exercise A larger benchmark {#ex-18-1} ★
Assuming a population accuracy of 70%, compute the standard error over 14,042 independent questions, and the half-width of the 95% interval in points.
::: solution
$\sqrt{0.7\times0.3/14042}\approx0.0039$, so the approximate 95% confidence interval has a half-width of $0.76$ percentage points.
```check
se = sqrt(Rational(7,10)*Rational(3,10)/14042)
rounds(se, "0.0039")
rounds(1.96*se*100, "0.76")
```
:::
::::

:::: exercise Eight against two {#ex-18-2} ★★
A alone is right on 8 cases and B alone on 2. Compute McNemar's exact p-value. Is the difference significant at the 5% level?
::: solution
$p=2\,P(X\le2)$ with $X\sim\operatorname{Binomial}(10,\tfrac12)$: $2\times(1+10+45)/1024=112/1024\approx0.109$. Not significant: eight against two is not yet strong evidence.
```check
same(sum(binomial(10, j) for j in range(3)), 56)
rounds(2*Rational(56, 1024), "0.109")
holds(2*Rational(56, 1024) > Rational(5, 100))
```
:::
::::

:::: exercise Three benchmarks {#ex-18-3} ★★★
Three comparisons give p-values $0.012$, $0.020$ and $0.040$. At $\alpha=0.05$, which are significant after Bonferroni, and which after Holm?
::: solution
Bonferroni compares each with $0.05/3\approx0.0167$: only $0.012$ passes. Holm compares the smallest with $0.05/3$ (passes), the next with $0.05/2=0.025$ (passes), and the largest with $0.05$ (passes): all three are significant.
```check
alpha = Rational(5, 100)
ps = [Rational(12, 1000), Rational(20, 1000), Rational(40, 1000)]
same([p <= alpha/3 for p in ps], [True, False, False])
same([ps[j] <= alpha/(3 - j) for j in range(3)], [True, True, True])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which cases does McNemar's test use?
- [ ] All the cases, weighted equally
- [x] Only those on which exactly one of the two models is right
- [ ] Only those both models get wrong
> Agreement says nothing about which model is better.

? When the two correctness indicators have positive covariance, why is the paired standard error smaller than the independence formula predicts?
- [x] The models tend to find the same cases hard, and pairing removes that shared variation
- [ ] It uses more test cases
- [ ] It assumes the models are equally good
> The variance of the difference subtracts what the two results have in common.

? How many test cases does a $\pm1$-point interval at 95% need near 50% accuracy?
- [ ] About 1,000
- [x] About 9,600
- [ ] About 100,000
> $1.96^2\times0.25/0.01^2\approx9{,}604$.
```
