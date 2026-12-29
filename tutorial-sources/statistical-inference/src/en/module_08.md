---
title: Inference with censored lifetimes
part: 3
minutes: 120
needs: Modules 2, 5–7, survival probabilities and independent exponential waiting times
lead: Four failures led to an alarm. Six additional records say only that the units were still operating at the deadline. Rebuild the analysis from the observation rule and compare two stopping designs.
goals:
  - Write a likelihood with both density contributions and a point mass at the censoring time
  - Construct and interpret finite-sample limits for a fixed-deadline experiment
  - Prove the waiting-time pivot for a failure-count design and explain where it fails
---

## What was observed about each unit? {#observed}

The four lifetimes in [Module 7](module_07_EN.html#invert) were treated as a complete independent sample. Now consider a different synthetic experiment. Ten independent, exchangeable units start together. Four fail at hours one, two, three and four. The remaining six are working when observation ends at hour five. Treat the recorded failure times as exact in this idealised example. If an instrument reported only the hour bin, the failure observations would instead be intervals.

Let the unobserved lifetimes $T_i$ be independent exponentials with common rate $\lambda>0$ per hour. A fixed administrative cutoff $c>0$ gives the **right-censored** records

$$
Y_i=\min(T_i,c),\qquad \Delta_i=\mathbf1\{T_i\le c\}.
$$

A unit surviving to the end has $\Delta_i=0$ and tells us $T_i>c$. Its contribution is a probability mass $P_\lambda(T_i>c)=e^{-\lambda c}$. A failure with $\Delta_i=1$ has density $\lambda e^{-\lambda y_i}$ for $0<y_i\le c$. A common reference measure uses length along the failure segment and a unit atom at $(c,0)$. Integrating the density on the segment gives $1-e^{-\lambda c}$, and adding the atom restores total mass one.

| Observation | Number | Contribution to failures $D$ | Contribution to exposure $W$ |
|---|---|---|---|
| Failures at hours $1,2,3,4$ | $4$ | $4$ | $10$ hours |
| Still running at hour $5$ | $6$ | $0$ | $30$ hours |

When labels are retained, independence gives the exact likelihood relative to the product measure. If only sorted failure times are retained, a combinatorial factor independent of $\lambda$ changes the density but cancels from likelihood ratios. In either representation,

$$
D=\sum_i\Delta_i,\qquad W=\sum_iY_i,\qquad L(\lambda)\propto\lambda^D e^{-\lambda W}.
$$

The pair $(D,W)$ is sufficient by factorisation. Its components describe two different aspects of the run. Counting failures alone loses the amount of time the failed units were under observation.

## How six surviving units change the answer {#estimate}

::: example Fit the complete record
For $D>0$ the log likelihood derivative $D/\lambda-W$ vanishes at $\widehat\lambda=D/W$. The second derivative $-D/\lambda^2$ is strictly negative. The data give a rate of $4/40=0.1$ per hour. Treating the four recorded failures as a complete, uncensored sample would give $4/10=0.4$ per hour. For a unit known to fail by the deadline, the conditional failure-time density is $\lambda e^{-\lambda t}/(1-e^{-\lambda c})$ on the observed segment, so the observed failures are selected for short lifetimes.

At $D=0$ the likelihood is strictly decreasing for positive rates. Its supremum is approached as $\lambda\downarrow0$. With parameter space $(0,\infty)$ there is no maximiser then. Assigning zero as an extended estimate is useful for calculations but does not demonstrate infinite lifetime.
```check
rate_,cc_=symbols('rate_ cc_',positive=True)
ll_=4*log(rate_)-40*rate_
same(diff(ll_,rate_).subs(rate_,Rational(1,10)),0)
same(diff(ll_,rate_,2),-4/rate_**2)
same(integrate(rate_*exp(-rate_*x),(x,0,cc_))+exp(-rate_*cc_),1)
same(Rational(4,10)/Rational(4,40),4)
```
:::

For one unit the failure probability and expected time under observation satisfy

$$
q=P_\lambda(\Delta=1)=1-e^{-\lambda c},\qquad E_\lambda[Y]=\int_0^cP_\lambda(T>t)\,dt=\frac q\lambda.
$$

The integral follows by writing $Y$ as the integral of its survival indicator. With fixed $c$, the strong law makes $D/W$ consistent as the number of units grows, taking zero on no-failure samples. The expected information per unit is $q/\lambda^2$ from the curvature identity. For fixed $\lambda>0$ the maximum likelihood limit theorem applies because the support is fixed and the observation and indicator are bounded. The probability of $D=0$ tends to zero, so assigning any finite value to the log estimate on that event leaves its limit law unchanged. The asymptotic standard error of $\log\widehat\lambda$ is $1/\sqrt{nq}$. Estimating $nq$ by $D$ is reasonable asymptotically. Four failures give little assurance that the normal approximation is accurate.

## A finite-sample analysis that uses the count {#exact}

Under fixed-time censoring, often called **Type I censoring**, $D\sim\operatorname{Binomial}(n,q)$. This gives an exact sampling law at the price of ignoring the failure times. It is useful when the experiment is small or even when no unit fails. For an observed count $d$ and error budget $\alpha$, define the equal-tail limits by

$$
P_{q_L}(D\ge d)=\alpha/2\quad(d>0),\qquad P_{q_U}(D\le d)=\alpha/2\quad(d<n).
$$

Set $q_L=0$ when $d=0$ and $q_U=1$ when $d=n$. The first tail increases with $q$ and the second decreases, by the uniform coupling of [Module 7](module_07_EN.html#np). In the interior the monotonicity is strict for these nontrivial tails. The resulting **Clopper–Pearson interval** covers with probability at least $1-\alpha$.

**Proof of coverage.** For true $q$, define $H_q(d)=P_q(D\ge d)$. The event $q_L(D)>q$ requires an observed count so large that $H_q(D)<\alpha/2$. If any such counts exist they form an upper tail starting at its smallest count, whose probability is below $\alpha/2$. The lower tail for $q_U(D)<q$ works the same way. The union bound proves coverage. Discreteness usually makes it conservative.

Transform the limits by the increasing function $\lambda(q)=-\log(1-q)/c$, taking the limit $+\infty$ at one. Intersect with the positive rate space when interpreting a zero lower endpoint. A one-sided test for an increase over $\lambda_0$ uses the upper binomial tail computed at $q_0=1-e^{-\lambda_0c}$.

::: compute Report the fit, the count interval and the alarm decision
Represent a still-running unit by `None`. The bisection routine accepts any increasing binomial tail. The upper endpoint uses the complement of the lower tail.
```python
from math import comb, expm1, inf, log1p

def tail(n, d, p):
    return sum(comb(n, j)*p**j*(1-p)**(n-j) for j in range(d, n+1))

def inverse(n, d, target):
    lo, hi = 0.0, 1.0
    for _ in range(60):
        mid = (lo+hi)/2
        if tail(n, d, mid) < target:
            lo = mid
        else:
            hi = mid
    return (lo+hi)/2

def count_interval(n, d, c, alpha):
    lo = inverse(n, d, alpha/2) if d else 0.0
    hi = inverse(n, d+1, 1-alpha/2) if d < n else 1.0
    return -log1p(-lo)/c, (-log1p(-hi)/c if hi < 1 else inf)

records = [1, 2, 3, 4] + [None]*6
c, null = 5, 0.1
n = len(records)
d = sum(t is not None for t in records)
w = sum(c if t is None else t for t in records)
lo, hi = count_interval(n, d, c, 0.05)
print(n, d, w, d/w)
print(f"95% count CI = {lo:.5f} {hi:.5f}")
p0 = -expm1(-null*c)
print(f"p = {tail(n, d, p0):.5f}")
for rate in (0.02, 0.1, 0.4):
    p = -expm1(-rate*c)
    coverage = 0.0
    for j in range(n+1):
        a, b = count_interval(n, j, c, 0.05)
        if a <= rate <= b:
            coverage += comb(n, j)*p**j*(1-p)**(n-j)
    print(f"{rate:.2f} {coverage:.5f}")
```
```output
10 4 40 0.1
95% count CI = 0.02592 0.26759
p = 0.60121
0.02 0.98924
0.10 0.98229
0.40 0.99368
```
At the five percent level the count test gives no alarm for an increase beyond $0.1$ per hour. The estimate uses all recorded times, while the interval and test use the count alone. State both choices in the report. The last rows sum the coverage over possible counts at three rates. The general guarantee comes from the tail argument.
:::

## What if the laboratory stops at the fourth failure? {#stopping}

For **Type II censoring**, choose $1\le r\le n$ before the experiment and stop at the $r$th failure, with no replacements and no other losses. Let $V_j$ be the gap from the previous failure to failure $j$, starting at time zero. Write $\mathcal F_{j-1}$ for the history through the previous failure. While $k=n-j+1$ units remain, independence and exponential memorylessness give

$$
P_\lambda(V_j>v\mid\mathcal F_{j-1})=(e^{-\lambda v})^k=e^{-k\lambda v}.
$$

To justify the restart, condition on the first failure time and identity using the joint density. At time $v$ the winning unit contributes $\lambda e^{-\lambda v}$. For each survivor with excess lifetime $u>0$, the original density factors as $e^{-\lambda v}\lambda e^{-\lambda u}$. After normalisation the excesses are independent rate-$\lambda$ exponentials, independent of the winner and time. Repeat this argument after each failure.

Thus the weighted gaps $(n-j+1)V_j$ are independent rate-$\lambda$ exponential variables. Summing them gives the total time under observation, since all surviving units contribute throughout a gap. Consequently

$$
W=\sum_{j=1}^r(n-j+1)V_j,\qquad \lambda W\sim\operatorname{Gamma}(r,1).
$$

The [exact gamma interval](module_07_EN.html#invert) now applies with shape $r$. For the same first four failure times among ten units, stopping immediately at hour four gives $W=10+9+8+7=34$ hours. Continuing the remaining six units for one further hour adds six. The Type I exposure conditional on four failures is bounded by $nc$, so it cannot have a positive-shape gamma distribution with unbounded support. Replacing a fixed shape by the observed count would be unjustified.

## Record the design alongside the estimate {#report}

A defensible summary for the fixed deadline would report ten independent units, five hours of planned follow-up, four failures and forty unit-hours. It would give the common exponential rate estimate, the count-based interval, the comparison value and the chosen one-sided test. It would also identify what could invalidate the analysis.

A shared temperature shock could correlate the units. Ageing could make the failure rate depend on elapsed time. A technician who removes units after detecting warning signs may cause informative censoring. Each changes the observation model. With independent but non-exponential lifetimes, the fixed-deadline binomial interval still estimates the probability of failure by that time under a common law. Turning it into a constant rate then needs a separate justification.

## Exercises {#exercises}

:::: exercise No failures at all {#ex-8-1} ★
Ten units survive five hours each. Find a one-sided 95 percent upper rate limit by inverting the probability of this event.
::: solution
The probability is $e^{-50\lambda}$. Setting it to $0.05$ gives $-\log(0.05)/50\approx0.05991$ per hour. This is a one-sided bound, so the full five percent is assigned to one tail.
```check
upper_=-log(Rational(1,20))/50
same(exp(-50*upper_),Rational(1,20))
rounds(upper_,"0.05991")
```
:::
::::

:::: exercise Rounded failure times {#ex-8-2} ★★
If a record means failure between hours two and three, what likelihood contribution should replace the density at hour three? Evaluate at $\lambda=0.1$.
::: solution
Use the probability $P_\lambda(2<T\le3)=e^{-2\lambda}-e^{-3\lambda}\approx0.07791$ at the specified rate. This integrates the density over the interval recorded by the device.
```check
event_=integrate(rate_*exp(-rate_*x),(x,2,3))
same(event_,exp(-2*rate_)-exp(-3*rate_))
rounds(event_.subs(rate_,Rational(1,10)),"0.07791")
```
:::
::::

:::: exercise An unbiased rate estimate at a failure-count stop {#ex-8-3} ★★★
For Type II censoring with $r>1$, find a constant $a$ such that $a/W$ is unbiased. Why does the same derivation fail for one observed failure?
::: solution
For $Y=\lambda W$ the gamma density is $y^{r-1}e^{-y}/(r-1)!$. Dividing by $y$ and integrating gives $E[1/Y]=(r-2)!/(r-1)!=1/(r-1)$. Thus $a=r-1$. For $r=1$ the integral diverges at zero. With four failures and $W=34$ the unbiased estimate is $3/34$, compared with the likelihood estimate $4/34$.
```check
same(integrate(x**2*exp(-x)/factorial(3),(x,0,oo)),Rational(1,3))
same(sum([10,9,8,7]),34)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is the likelihood contribution from a unit still running at a fixed time $c$?
- [ ] $\lambda e^{-\lambda c}$
- [ ] One
- [x] $e^{-\lambda c}$
> The recorded event is survival beyond the deadline.

? Why does a count interval ignore some information?
- [x] It discards the individual failure times
- [ ] It uses the number of surviving units
- [ ] It estimates the probability of failure by the deadline
> Two records with the same count may have different total exposure.

? Which design gives the exact gamma law for the scaled total exposure with shape four?
- [ ] Stop at a fixed hour and observe four failures by chance
- [x] Plan to stop at the fourth failure under independent common exponential lifetimes
- [ ] Stop at a fixed hour with no failures
> The four independent weighted exponential gaps arise from the planned failure-count stop.
```
