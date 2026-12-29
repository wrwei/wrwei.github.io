---
title: Likelihood and sufficiency
part: 1
minutes: 105
needs: Module 1, conditional probability and conditional expectation
lead: A technician wants to keep one number from a week of counts. Prove when that compression preserves the evidence about a rate and when it destroys a question you still need to ask.
goals:
  - Construct likelihoods from observed-data laws, including parameter-dependent support
  - Prove a factorisation criterion for sufficient statistics
  - Identify a minimal sufficient statistic and state what is lost by reduction
---

## A function of which variable? {#function}

Let $f_\theta(x)$ denote the probability mass or density of an observation relative to one common reference measure. Fixing $\theta$ gives a sampling law as $x$ varies. Fixing the realised data $x$ gives the **likelihood** $L_x(\theta)=f_\theta(x)$ as the parameter varies. A likelihood compares parameter values at the observed data. It need not integrate to one in the parameter.

When $L_x(\theta_0)>0$, the **likelihood ratio** comparing $\theta_1$ with $\theta_0$ is $L_x(\theta_1)/L_x(\theta_0)$. Multiplying $L_x$ by any positive finite function of $x$ alone preserves these ratios and maximisers. This matters when changing units. If a lifetime measured in hours is recorded in minutes, the density becomes $f_\theta(y/60)/60$. The factor $1/60$ cancels in the ratio for the same observation. A support indicator depending on $\theta$ cannot be removed this way.

For independent observations the joint likelihood is the product of individual densities. With dependence, use successive conditional densities if available. Before multiplying, check how the sample was selected and what the recorder retains. A blank entry can encode valuable survival information in a lifetime experiment. [Module 8](module_08_EN.html#observed) develops that example.

## Why the total may be enough {#counts}

Let $X_1,\ldots,X_n$ be independent Poisson counts over known positive exposures $w_1,\ldots,w_n$ hours. At a common rate $\lambda>0$, the means are $\lambda w_i$. Put $T=\sum_iX_i$ and $W=\sum_i w_i$. The joint mass is

$$
L_x(\lambda)=e^{-\lambda W}\lambda^{\sum_i x_i}\prod_{i=1}^n\frac{w_i^{x_i}}{x_i!}.
$$

The product at the right depends on the data and the design. It contains no unknown rate. Every likelihood ratio between positive rates is determined by the observed total $T$ and known $W$. The sample size alone would fail to represent total exposure if the observation windows differed in length.

The sum has distribution $\operatorname{Poisson}(\lambda W)$ by the independent count law. Conditional on $T=t$, divide the original mass by the total's mass. For nonnegative integers $x_i$ summing to $t$,

$$
P_\lambda(X=x\mid T=t)=\frac{t!}{\prod_i x_i!}\prod_i(w_i/W)^{x_i}.
$$

This is a multinomial allocation over the observed windows. No unknown parameter remains. Given the total, one could regenerate a statistically equivalent allocation using only the known window lengths. This refers to the *conditional law*. The total alone cannot tell us which allocation actually occurred.

::: example Two counters with unequal exposure
Set $w_1=1$ and $w_2=3$. If the total is four, the chance of observing counts $(1,3)$ is $\binom41(1/4)(3/4)^3=27/64$. For either $(1,3)$ or $(2,2)$ the likelihood ratio of rate two to rate one is $2^4 e^{-4}$. The absolute probabilities of these records differ. Their evidence about the two candidate rates is the same.
```check
same(binomial(4,1)*Rational(1,4)*Rational(3,4)**3,Rational(27,64))
def pmf_(a_,b_,r_):
    return exp(-4*r_)*r_**a_*(3*r_)**b_/(factorial(a_)*factorial(b_))
for aa_,bb_ in [(1,3),(2,2)]:
    same(pmf_(aa_,bb_,2)/pmf_(aa_,bb_,1),16*exp(-4))
```
:::

## A general test for lossless reduction within a model {#sufficient}

A statistic $T$ is **sufficient** for the family if, for every data event $A$, the conditional probability $P_\theta(A\mid T)$ can be chosen as the same function of $T$ for all $\theta$. This definition allows each law its own null sets. On countable data it means that, for every possible total or summary, the conditional distribution on its fibre is independent of the parameter wherever that summary has positive probability.

::: theorem Factorisation on a countable sample space
A statistic $T$ is sufficient exactly when the joint probability mass can be written as $f_\theta(x)=g_\theta(T(x))h(x)$ for nonnegative functions, with $h$ independent of the parameter.
:::

**Proof.** Given the factorisation, fix a fibre $T=t$ of positive mass. Divide by the sum over that fibre. The factor $g_\theta(t)$ cancels, giving $h(x)/\sum_{y:T(y)=t}h(y)$. Conversely, if $T$ is sufficient, take $g_\theta(t)=P_\theta(T=t)$ and use the common conditional mass on each fibre for $h(x)$. Set the latter to zero on fibres impossible under every parameter. Multiplication recovers the joint law, including zero-mass cases.

## A density proof that avoids conditioning on null fibres {#continuous}

If the summary itself has a continuous distribution, each exact value has probability zero. Here is a useful version of the factorisation theorem. Assume one law $P_*$ in the family dominates all the others, meaning $P_\theta\ll P_*$ for every $\theta$. Set $L_\theta=dP_\theta/dP_*$. Then $T$ is sufficient exactly when every $L_\theta$ has a $\sigma(T)$-measurable version. In the common-support case the density ratio $f_\theta/f_*$ is a direct way to check this.

**Sufficiency.** Write $\mathcal G=\sigma(T)$. For each data event $A$, choose $H_A=E_*[\mathbf1_A\mid\mathcal G]$. If $L_\theta$ is $\mathcal G$-measurable, then for $B\in\mathcal G$,

$$
E_\theta[\mathbf1_B H_A]=E_*[L_\theta\mathbf1_B H_A]=E_*[L_\theta\mathbf1_B\mathbf1_A]=P_\theta(A\cap B).
$$

The middle equality uses the [conditional expectation tests](../measure-probability/module_04_EN.html#tools), first for bounded multipliers and then by truncation. Therefore $H_A$ is a common conditional probability for all parameters.

**Necessity.** Suppose a common version $H_A$ exists for every $A$ and let $D_\theta=E_*[L_\theta\mid\mathcal G]$. Then

$$
P_\theta(A)=E_\theta[H_A]=E_*[L_\theta H_A]=E_*[D_\theta H_A]=E_*[D_\theta\mathbf1_A].
$$

By uniqueness of the density $D_\theta=L_\theta$ almost surely under $P_*$. Thus each likelihood ratio is measurable from the summary up to null sets. This argument extends beyond densities relative to ordinary volume. The assumption that a dominating family member exists should be checked before using this particular proof.

## Is the summary still redundant? {#minimal}

A **minimal sufficient statistic** is sufficient and is a function of every other sufficient statistic up to irrelevant null sets. On a countable space with all masses positive, two observations can share a sufficient statistic's value only if their likelihoods are proportional as functions of the parameter. This follows immediately by cancelling $g_\theta$ in the factorisation above. Conversely grouping all proportional likelihoods gives a sufficient statistic, since within a group each mass is a fixed multiple of one representative mass.

For the independent Poisson counts, the likelihood ratio of two records at the same rate is a positive constant times $\lambda^{T(x)-T(y)}$. It is constant in $\lambda$ precisely when the totals agree. Thus $T$ is minimal sufficient. If different windows have different unknown rates, the conditional allocation above changes and the total generally loses information about their differences. Keep the original record for model checking.

::: compute Enumerate every allocation of a fixed total
Take three independent counts, exposures one, two and three, and observed total four. Group the allocations by the first count. Compute the conditional probabilities exactly using integer factorials.
```python
from fractions import Fraction as F
from math import factorial

total = 4
first = []
for i in range(total+1):
    mass = F(0)
    for j in range(total-i+1):
        k = total-i-j
        ways = factorial(total)//(factorial(i)*factorial(j)*factorial(k))
        mass += ways * F(1, 6)**i * F(2, 6)**j * F(3, 6)**k
    first.append(mass)
assert sum(first) == 1
print(*first)
print(sum(i*p for i, p in enumerate(first)))
```
```output
625/1296 125/324 25/216 5/324 1/1296
2/3
```
The first count has conditional mean $4/6$. The allocation probabilities contain no estimate of the common rate. An unusually uneven allocation can instead call into question the assumption of a common rate.
:::

## Exercises {#exercises}

:::: exercise Find the maximum-likelihood rate {#ex-2-1} ★
For the Poisson design above, maximise the likelihood when $T>0$. What if $T=0$ and the parameter space contains only positive rates?
::: solution
The log likelihood up to data terms is $T\log\lambda-W\lambda$. Its derivative $T/\lambda-W$ changes from positive to negative at $T/W$. For zero total the likelihood decreases strictly and its supremum as $\lambda\downarrow0$ is unattained. Allowing the boundary rate zero would make zero a maximiser in that case.
```check
same(diff(t*log(x)-w*x,x),t/x-w)
same((t/x-w).subs(x,t/w),0)
```
:::
::::

:::: exercise Keep the support indicator {#ex-2-2} ★★
For $n$ independent uniform observations on $(0,\theta]$ with $0<\theta\le1$, show that the maximum is sufficient. Use the displayed endpoint convention for the density. What likelihood maximiser does it give for data with $0<x_i\le1$ for every $i$?
::: solution nocheck
Take the law at $\theta=1$ as reference. For observations satisfying $0<x_i\le1$, the density ratio is $\theta^{-n}\mathbf1\{\max_i x_i\le\theta\}$. It is a function of the maximum. For any such sample the likelihood decreases for $\theta$ at or above the observed maximum, with zero likelihood below it. Thus the maximum itself is the maximiser for this version.
:::
::::

:::: exercise Which question does compression destroy? {#ex-2-3} ★★★
Now let independent unit-time counts have separate unknown positive rates $\lambda_1,\lambda_2$. Compare records $(1,0)$ and $(0,1)$ to test whether the sum is sufficient for the pair.
::: solution nocheck
Both records sum to one, but their likelihood ratio is $\lambda_1/\lambda_2$. Since it depends on the parameters, the sum cannot be sufficient. In fact the conditional probability of a first-window count of one given a total of one is $\lambda_1/(\lambda_1+\lambda_2)$.
:::
::::

## Check yourself {#quiz}

```quiz
? Which factor may be dropped without changing likelihood ratios?
- [x] A strictly positive finite factor depending only on the data
- [ ] A parameter-dependent support indicator
- [ ] The total exposure multiplying the rate in an exponential
> The same data-only factor cancels at every candidate parameter.

? What is preserved by sufficiency?
- [ ] The original order of every individual event
- [ ] Information about any more general model
- [x] A common conditional law for the data given the summary
> The property depends on the specified family.

? What must a minimal sufficient statistic satisfy?
- [ ] It has the fewest decimal places.
- [x] It is recoverable from any sufficient statistic.
- [ ] Its expectation equals the parameter.
> Minimality compares the information retained by sufficient summaries.
```
