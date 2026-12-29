---
title: Counts, waiting times and distributions
part: 1
minutes: 70
needs: Module 1, derivatives, geometric series and basic integrals
lead: Connect a count of arrivals to a waiting time. Then account for the requests that never wait at all.
goals:
  - Read point masses and interval probabilities from a cumulative distribution function
  - Derive the Poisson limit and the exponential waiting law
  - Compute expectations from tails, including a distribution with an atom at zero
---

## What can a distribution tell us? {#cdf}

One log can answer “How many requests arrived this minute?” and “How long until the next arrival?” Each question defines a **random variable**, a numerical function $X$ of the outcome for which $\{X\le x\}$ is an event at every real $x$. Its **cumulative distribution function** (CDF) $F_X(x)=P(X\le x)$ works for both questions.

Subtracting nested events gives $P(a<X\le b)=F_X(b)-F_X(a)$ for $a\le b$. A jump at $x$ has size $P(X=x)$. A discrete law lists these masses $p_x$. An absolutely continuous law has a density $f$ and $F_X(x)=\int_{-\infty}^{x}f(u)\,du$. Only areas give probabilities for such a density.

::: widget name=mass-or-density
In binomial mode move the threshold from 2 to 2.75 and then to 3. Next choose the uniform law on $(0,0.5)$ and set the threshold to 0.25. Its density is 2 and the area to the left is 0.5. In the cache delay model studied below, move across zero and compare the jump in the CDF with the point mass.
:::

To read a discontinuity, approach $x$ from below. The events $\{X\le x-1/n\}$ increase to $\{X<x\}$. Summing the probabilities of their disjoint increments shows that their probabilities increase to $P(X<x)$. This is the left limit $F_X(x^-)$. Subtract it from $F_X(x)$ to recover the atom at $x$. Approaching from above gives $P(X\le x)$ by applying the same argument to complements. This is why a cumulative distribution function is right-continuous.

The **expectation** $E[X]$ averages values using these weights. It is $\sum_x x p_x$ for a discrete law or $\int x f(x)\,dx$ over the support of a density. For a finite mean require $E[|X|]<\infty$. The **variance** $E[(X-E[X])^2]$ measures spread. Expanding gives $E[X^2]-E[X]^2$ for finite second moments.

## From small slots to a Poisson count {#poisson}

Divide a minute into $n$ equal slots. In a first model each slot independently has one arrival with probability $p$ and none otherwise. A particular sequence with $k$ arrivals has probability $p^k(1-p)^{n-k}$. Choosing its $k$ occupied slots gives the **binomial** law $P(N=k)=\binom nk p^k(1-p)^{n-k}$.

Keep the expected count $\lambda>0$ fixed by taking $p=\lambda/n$ for $n>\lambda$. For fixed $k\ge0$, rewrite the mass as

$$
\frac{\lambda^k}{k!}
\prod_{j=0}^{k-1}(1-j/n)
(1-\lambda/n)^n(1-\lambda/n)^{-k}.
$$

The finite product tends to 1, the middle power tends to $e^{-\lambda}$ and the final factor tends to 1. This gives the **Poisson** mass $e^{-\lambda}\lambda^k/k!$. Summing over $k$ gives one by the exponential series. To find the mean, multiply each mass by $k$ and cancel $k/k!=1/(k-1)!$ for $k\ge1$. What remains sums to $\lambda$. Similarly $E[N(N-1)]=\lambda^2$, so the variance is also $\lambda$.

::: compute The chance of an empty minute
With two expected arrivals per minute, compare increasingly fine slot models to the limiting probability. Why is the first estimate zero?
```python
from math import exp

for n in (2, 10, 100, 1000):
    print(n, round((1 - 2/n)**n, 6))
print(round(exp(-2), 6))
```
```output
2 0.0
10 0.107374
100 0.13262
1000 0.135065
0.135335
```
At $n=2$ each slot must be occupied. This coarse model leaves no room for a quiet minute.
:::

## Waiting for the first arrival {#waiting}

A **homogeneous Poisson process** starts with count zero, has independent counts on disjoint time intervals, and counts arrivals in any interval of length $t$ with a Poisson law of mean $\lambda t$. Here $\lambda$ is the rate per unit time. A good Poisson fit to one histogram cannot establish independence of counts across disjoint intervals.

Let $T$ be the time until the first arrival. Waiting more than $t$ means there were zero arrivals by $t$. Hence for $t\ge0$,

$$
P(T>t)=e^{-\lambda t},\quad
F_T(t)=1-e^{-\lambda t},\quad
f_T(t)=\lambda e^{-\lambda t}.
$$

This is the **exponential** law. Dividing the tail at $s+t$ by the tail at $s$ gives $P(T>s+t\mid T>s)=e^{-\lambda t}$. This memoryless property describes the remaining wait, even after a long silence.

::: example Will we wait another 30 seconds?
At two arrivals per minute the probability of waiting over half a minute is $e^{-1}\approx0.368$. After two minutes of silence the conditional probability of waiting at least another half minute is $e^{-5}/e^{-4}=e^{-1}$.
```check
same(exp(-5)/exp(-4),exp(-1))
rounds(exp(-1),"0.368")
```
:::

## A jump at zero {#mixed}

For any nonnegative random variable $W$, the area under its survival curve gives its expectation. For a fixed outcome the indicator of $t<W$ is one on an interval of length $W$. Integrate this indicator in $t$ and take expectations. Since the integrand is nonnegative, Tonelli's theorem lets us reverse the order even if the mean is infinite.

$$
E[W]=E\!\left[\int_0^\infty \mathbf{1}_{\{W>t\}}\,dt\right]
=\int_0^\infty P(W>t)\,dt.
$$

::: example A cache hit
A request waits zero minutes with probability $0.7$. Otherwise its delay follows an exponential law with rate 2 per minute. For $t\ge0$, $P(W>t)=0.3e^{-2t}$. The CDF jumps to $0.7$ at zero. The continuous part integrates to $0.3$, and the mean delay is $\int_0^\infty 0.3e^{-2t}\,dt=0.15$ minutes, or nine seconds.
```check
surv_=Rational(3,10)*exp(-2*t)
same(integrate(-diff(surv_,t),(t,0,oo)),Rational(3,10))
same(60*integrate(surv_,(t,0,oo)),9)
```
:::

### Does memorylessness survive a cache hit? {#conditional-wait}

For a positive elapsed time $s$, knowing $W>s$ tells us a miss has occurred. Now $P(W>s+t\mid W>s)=e^{-2t}$ for $t\ge0$. The unconditional tail is $0.3e^{-2t}$. The mixture has lost the memoryless property even though its positive component retains it. This distinction also appears in [Poisson arrival times](../stochastic-processes/module_04_EN.html#clocks), where an exponential survival law arises from independent increments.

We can compute the variance as well. Apply the same area argument to $W^2=\int_0^W2t\,dt$. Then $E[W^2]=\int_0^\infty 2t(0.3e^{-2t})\,dt=0.15$ in square minutes. The variance is $0.15-0.15^2=0.1275$ in square minutes. Changing to seconds multiplies the variance by $60^2$.
```check
same(integrate(2*t*surv_,(t,0,oo)),Rational(3,20))
same(Rational(3,20)-Rational(3,20)**2,Rational(1275,10000))
```

## Exercises {#exercises}

:::: exercise At least two arrivals {#ex-2-1} ★
At rate 2 per minute in a homogeneous Poisson process, what is the probability of at least two arrivals in 30 seconds?
::: solution
The mean count is $2(0.5)=1$. Subtract the probabilities of zero and one arrivals from one, obtaining $1-2e^{-1}\approx0.264$.
```check
rounds(1-sum(exp(-1)/factorial(i_) for i_ in range(2)),"0.264")
```
:::
::::

:::: exercise A deadline for 95% of requests {#ex-2-2} ★★
In the cache example find the smallest time by which at least 95% of requests finish waiting.
::: solution
The CDF starts at $0.7$ and increases strictly for positive times. Solve $0.3e^{-2t}=0.05$ for $t=(\log 6)/2\approx0.896$ minutes.
```check
same(surv_.subs(t,log(6)/2),Rational(1,20))
rounds(log(6)/2,"0.896")
```
:::
::::

:::: exercise Race between two clocks {#ex-2-3} ★★★
Independent exponential clocks $X,Y$ have positive rates $a,b$. Find the law and mean of the first ring time.
::: solution
The minimum exceeds $t\ge0$ exactly when both exceed $t$. Independence gives $e^{-at}e^{-bt}=e^{-(a+b)t}$. This is the survival function of an exponential law with rate $a+b$. Integration gives the mean $1/(a+b)$.
```check
u_,v_=symbols("u_ v_",positive=True)
same(integrate(exp(-u_*t)*exp(-v_*t),(t,0,oo)),1/(u_+v_))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does a jump of size 0.3 in the CDF at 1 represent?
- [ ] $P(X<1)=0.3$
- [ ] $P(X\le1)=0.3$
- [x] $P(X=1)=0.3$
> The jump records the mass exactly at 1.

? Which count corresponds to a waiting time exceeding $t$?
- [x] Zero arrivals by $t$
- [ ] One arrival by $t$
- [ ] At least one arrival by $t$
> The first arrival is still in the future.

? What are the units of $\lambda t$ when $\lambda$ is a rate per minute and $t$ is in minutes?
- [ ] Minutes
- [x] A dimensionless expected count
- [ ] Minutes squared
> The time units cancel.
```
