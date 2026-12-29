---
title: Tests and confidence sets
part: 3
minutes: 110
needs: Modules 2 and 6, binomial probabilities and the gamma distribution
lead: How should a fixed false-alarm budget be spent? Prove an optimal testing rule, calculate its power and invert a family of tests to get exact confidence limits.
goals:
  - Prove the Neyman–Pearson lemma including randomisation at a threshold
  - Construct a uniformly most powerful one-sided test for an exponential rate
  - Invert tests and compute exact coverage using a pivot
---

## Spend a false-alarm budget {#decision}

A laboratory promises to raise a failure-rate alarm on at most five percent of runs when the equipment meets specification. It would like to detect increases early. A rule that never raises an alarm keeps the promise, but also misses every increase. The mathematical problem needs both the constraint and the objective.

A **test** is a measurable function $0\le\phi(x)\le1$ giving the conditional probability of rejection on data $x$. We may reject if an independent uniform draw on $(0,1)$ is at most $\phi(x)$. Values zero and one give an ordinary deterministic decision. The **power function** is $\beta_\phi(\theta)=E_\theta[\phi(X)]$. A level $\alpha$ test of $H_0:\theta\in\Theta_0$ satisfies

$$
\sup_{\theta\in\Theta_0}\beta_\phi(\theta)\le\alpha.
$$

The supremum is the test's size. At an alternative parameter the probability of missing the change is $1-\beta_\phi(\theta)$. A **uniformly most powerful** test has power at least that of every competing level $\alpha$ test at each alternative. Such simultaneous optimality is a strong requirement.

## Which outcomes offer most power for their cost? {#np}

Begin with a simple null density $f_0$ and simple alternative $f_1$ relative to the same measure. Rejecting on a small region spends its null probability and gains its alternative probability. Where both densities are positive, their ratio $f_1/f_0$ measures the gain per unit cost. The argument also works where one density vanishes.

::: theorem Neyman–Pearson lemma
Suppose $c\ge0$ and a test $\phi^*$ satisfy $E_0\phi^*=\alpha$, with $\phi^*=1$ on $\{f_1>cf_0\}$ and $\phi^*=0$ on $\{f_1<cf_0\}$. Values on the equality set can be chosen to reach the required size. Then $\phi^*$ maximises $E_1\phi$ among tests with $E_0\phi\le\alpha$.
:::

**Proof.** Pointwise, $(\phi^*-\phi)(f_1-cf_0)\ge0$. Where the second factor is positive the first is nonnegative, and where negative the first is nonpositive. Integrating gives

$$
E_1\phi^*-E_1\phi\ \ge\ c(E_0\phi^*-E_0\phi)\ \ge\ 0.
$$

For $0<\alpha<1$, a threshold can be obtained from an upper quantile of the ratio under the null. Take $c$ with $P_0(R>c)\le\alpha\le P_0(R\ge c)$, where $R=f_1/f_0$ on the null support. Fill any remaining budget by rejecting on $R=c$ with probability $(\alpha-P_0(R>c))/P_0(R=c)$ if the denominator is positive. Always reject where $f_0=0<f_1$. Such points cost nothing under the null.

::: example Four trials and a fractional decision
Test $p=1/2$ against $p>1/2$ in four independent Bernoulli trials with total $K$. For each fixed alternative $p_1$ in $(1/2,1)$ the ratio is proportional to $(p_1/(1-p_1))^K$, increasing in the count. At level $0.10$, rejecting only at four successes spends $1/16$. Adding all three-success outcomes would spend another $4/16$. On three successes reject with probability

$$
\gamma=\frac{0.10-1/16}{4/16}=0.15.
$$

The power is $p^4+0.15\cdot4p^3(1-p)$, about $0.3797$ at $p=3/4$. The rule is the same for every larger success probability, including the endpoint one by direct inspection. It also controls the composite null $p\le1/2$. Generate each success as $\mathbf1\{U_i\le p\}$ from common independent uniform draws. The count, hence the rejection probability, increases weakly with $p$. The largest false-alarm probability occurs at the boundary.
```check
prob_=symbols('prob_',positive=True)
gamma_=(Rational(1,10)-Rational(1,16))/Rational(4,16)
same(gamma_,Rational(3,20))
power_=prob_**4+gamma_*4*prob_**3*(1-prob_)
same(power_.subs(prob_,Rational(1,2)),Rational(1,10))
rounds(power_.subs(prob_,Rational(3,4)),"0.3797")
```
:::

Randomisation is an explicit part of this design. If the application demands a deterministic count threshold, rejecting only at four successes has a conservative size. The proof of optimality above concerns the larger class allowing random decisions.

## A single rejection region for all faster rates {#exponential}

Let $X_1,\ldots,X_n$ be independent complete exponential lifetimes of rate $\lambda$ with sum $S$. Test $H_0:\lambda\le\lambda_0$ against $\lambda>\lambda_0$. For any fixed $\lambda_1>\lambda_0>0$, the alternative likelihood relative to the boundary value is

$$
\left(\frac{\lambda_1}{\lambda_0}\right)^n \exp(-(\lambda_1-\lambda_0)S).
$$

This decreases in $S$. A faster failure rate produces shorter lifetimes. Under any true value $\lambda$, the **pivot** $Y=\lambda S$ has the same gamma distribution with shape $n$ and rate one. Its CDF from [Module 6](module_06_EN.html#rate) is $F_n(y)$, and $q_u$ denotes its $u$ quantile. The level $\alpha$ rule rejects when

$$
\lambda_0S\le q_\alpha,\qquad \beta(\lambda)=F_n\left(\frac{\lambda}{\lambda_0}q_\alpha\right).
$$

Power increases with the rate and equals $\alpha$ at the null boundary. Thus the test satisfies the composite constraint. Every competing test satisfying that constraint has level at most $\alpha$ at the boundary, where the lemma gives this same best region against **each** alternative. This proves uniform optimality. The one-sided p-value for observed $s$ is $F_n(\lambda_0 s)$, the largest probability under the null of observing a total no greater than $s$.

## From tests to coverage {#invert}

For every point null $\theta=t$, let a test reject with probability at most $\alpha$ when that point is true. Define $C(X)$ as the set of values whose tests do not reject, including any randomisation in the experiment. Denoting the rejection event at $t$ by $A_t$ gives

$$
P_\theta\{\theta\in C(X)\}=1-P_\theta\{A_\theta\}\ge1-\alpha.
$$

This is the **confidence set** guarantee. At the true point only its own test matters to coverage. The set need not be an interval. A continuous pivot with monotone dependence on the parameter often makes inversion straightforward.

For the exponential example, retain candidates satisfying $q_{\alpha/2}\le\lambda S\le q_{1-\alpha/2}$. The exact equal-tail interval is

$$
\left[\frac{q_{\alpha/2}}{S},\frac{q_{1-\alpha/2}}{S}\right].
$$

Each excluded tail has probability $\alpha/2$ at the true rate. This choice specifies an allocation of the error probability. It does not assert shortest length or uniform optimality against a two-sided alternative. For a lower confidence limit alone, invert the one-sided tests and use $q_\alpha/S$ as the endpoint. Endpoint conventions on equality change no probabilities in this continuous model.

::: compute Compute the quantiles and power from finite sums
Four independent units are followed to failure. Their lifetimes in hours are one, two, three and four. Compare the rate with $0.1$ per hour. Use bisection with a bracket that expands until it contains the requested gamma quantile.
```python
from math import exp

def cdf(n, y):
    total = term = exp(-y)
    for j in range(1, n):
        term *= y/j
        total += term
    return 1-total

def quantile(n, u):
    lo, hi = 0.0, 1.0
    while cdf(n, hi) < u:
        hi *= 2
    for _ in range(60):
        mid = (lo+hi)/2
        if cdf(n, mid) < u:
            lo = mid
        else:
            hi = mid
    return (lo+hi)/2

times = [1, 2, 3, 4]
n, s, null = len(times), sum(times), 0.1
cutoff = quantile(n, 0.05)
print(f"p = {cdf(n, null*s):.6f}")
print(f"95% CI = {quantile(n, 0.025)/s:.5f} {quantile(n, 0.975)/s:.5f}")
for rate in (0.05, 0.1, 0.2, 0.4):
    print(f"{rate:.2f} {cdf(n, cutoff*rate/null):.5f}")
```
```output
p = 0.018988
95% CI = 0.10899 0.87673
0.05 0.00529
0.10 0.05000
0.20 0.29312
0.40 0.79433
```
The small one-sided p-value leads to rejection at five percent. Power at twice the boundary rate is still modest. Exact size control says little by itself about the sensitivity of a small experiment. The code uses small positive integer shapes and moderate tails. For very large shapes or extreme tails the subtraction from one can lose precision.
:::

The collection rule matters. If these same four times were the only failures observed among ten units by hour five, the six censored units would carry information too. [Module 8](module_08_EN.html#observed) recomputes the inference for that experiment.

## Exercises {#exercises}

:::: exercise What does the threshold spend? {#ex-7-1} ★
In the four-trial experiment find the size and the power at $p=3/4$ if we reject exactly when $K=4$, with no randomisation.
::: solution
The probability is $p^4$, increasing in $p$. The size over $p\le1/2$ is $1/16$ and power at the indicated point is $81/256$. Part of the available ten percent budget goes unused.
```check
same(Rational(1,2)**4,Rational(1,16))
same(Rational(3,4)**4,Rational(81,256))
```
:::
::::

:::: exercise One lifetime {#ex-7-2} ★★
For a single exponential lifetime, derive the power against $\lambda=2\lambda_0$ at level $0.05$.
::: solution
The unit exponential CDF is $1-e^{-y}$, giving $q_{0.05}=-\log(0.95)$. The power is $1-e^{-2q_{0.05}}=1-0.95^2=0.0975$. The short experiment is unlikely to detect even a doubling.
```check
qq_=-log(Rational(95,100))
same(1-exp(-2*qq_),Rational(975,10000))
```
:::
::::

:::: exercise Why uniform two-sided optimality fails {#ex-7-3} ★★★
Test $\lambda=\lambda_0$ against all other positive rates using complete independent exponential lifetimes. Show that no uniformly most powerful test exists for $0<\alpha<1$.
::: solution nocheck
For a faster alternative the most powerful test uses the lower tail of the sum. For a slower alternative it uses the upper tail. In the lemma, equality of power forces equality of the rules off the ratio threshold almost surely, since the nonnegative integrand must integrate to zero. The two ratios are strictly monotone in opposite directions and the sum has a continuous positive density. The two regions disagree with positive probability, so a single test cannot be optimal for both.
:::
::::

## Check yourself {#quiz}

```quiz
? Why use randomisation at a discrete threshold?
- [ ] To make observations independent
- [x] To spend a remaining portion of the size budget exactly
- [ ] To remove all Type II errors
> A threshold atom may carry more probability than the remaining budget.

? Which exponential totals favour a larger rate?
- [x] Small totals
- [ ] Large totals
- [ ] Only the sample maximum matters
> The ratio for a larger rate decreases with total lifetime.

? What makes the gamma interval exact in this model?
- [ ] The estimate is unbiased
- [ ] The law of large numbers
- [x] The scaled complete lifetime sum has a known parameter-free law
> The coverage event reduces to inclusion of a pivot in a fixed quantile range.
```
