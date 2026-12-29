---
title: Poisson processes and waiting times
part: 2
minutes: 90
needs: Conditional probability, densities, integrals and the exponential series
lead: A counter reports five arrivals in a ten-minute window. Recover the distribution of their times and predict what happens when the stream is split.
goals:
  - Derive independent Poisson counts from exponential waiting times
  - Locate arrivals conditionally on an observed total
  - Prove the splitting rule and detect when it fails
---

## Build a clock from waiting times {#clocks}

So far the clock has ticked once a second. A packet log instead shows irregular times, say $0.12,0.63,1.13,1.14$ minutes since recording began. A constant average rate alone gives little information about bursts. A **homogeneous Poisson process** with rate $\lambda>0$ makes a specific prediction about gaps and counts. We will construct it in a way that proves both descriptions agree.

Draw independent waiting times $W_1,W_2,\ldots$ with density $\lambda e^{-\lambda w}$ for $w>0$. Put $S_0=0$, $S_k=W_1+\cdots+W_k$ and $N(t)=\max\{k:S_k\le t\}$. The path of the count is constant between arrivals and jumps by one at each $S_k$ for $k\ge1$. Since $S_k/k\to1/\lambda$ almost surely by the strong law, these arrival times cannot accumulate in finite time.

An exponential wait is **memoryless**. For $s,t\ge0$, the conditional probability of waiting at least another $t$ units given that we have already waited $s$ is obtained by dividing two tails.

$$
P(W>s+t\mid W>s)=\frac{e^{-\lambda(s+t)}}{e^{-\lambda s}}=e^{-\lambda t}.
$$

If the rate is two per minute, a silent minute has probability $e^{-2}$. Given that silence, a further half-minute of silence still has probability $e^{-1}$. This model would be questionable for a device programmed to transmit almost exactly every thirty seconds.

## The joint density that explains the count law {#counts}

Fix $t>0$ and suppose exactly $k\ge1$ arrivals occur before it. To compute the **joint density** for this count and the ordered arrival times, write $0<s_1<\cdots<s_k<t$. The transformation from arrival times to gaps $w_j=s_j-s_{j-1}$ is triangular with unit determinant. Multiply the densities of the first $k$ gaps and the chance that the next gap exceeds $t-s_k$. The exponents telescope.

$$
\left(\prod_{j=1}^k\lambda e^{-\lambda(s_j-s_{j-1})}\right)e^{-\lambda(t-s_k)}=\lambda^k e^{-\lambda t}.
$$

The density is constant across this ordered region. Its volume is $t^k/k!$ because the cube $(0,t)^k$ splits into $k!$ orderings of equal volume, apart from ties of volume zero. Integrating gives

$$
P(N(t)=k)=e^{-\lambda t}\frac{(\lambda t)^k}{k!},\qquad k=0,1,2,\ldots
$$

The zero case follows directly from the first wait. The mean and variance are both $\lambda t$. For instance, multiplying by $k$ cancels the last factor of the factorial and gives $E[N(t)]=\lambda t$ after shifting the index. Repeating for $k(k-1)$ gives $E[N(t)(N(t)-1)]=(\lambda t)^2$, from which the variance follows.

Now partition the window into intervals of lengths $t_1,\ldots,t_m$. To have counts $k_1,\ldots,k_m$ we integrate the same density over a product of ordered regions, one per interval. The volume factors. With $k=\sum_j k_j$ and $t=\sum_j t_j$,

$$
\lambda^k e^{-\lambda t}\prod_{j=1}^m\frac{t_j^{k_j}}{k_j!}=\prod_{j=1}^m e^{-\lambda t_j}\frac{(\lambda t_j)^{k_j}}{k_j!}.
$$

This factorisation proves **independent increments**. A count in an interval depends in law only on its length, giving **stationary increments**. For disjoint windows with gaps, add the gaps to the partition and then sum over their counts. The running totals $N(s)$ and $N(t)$ share arrivals, however. When $0<s<t$ their covariance is $\operatorname{Var}(N(s))=\lambda s$.

## Where were the arrivals? {#positions}

Divide the joint density above by $P(N(t)=k)$. Conditional on this count, the ordered arrival times have density $k!/t^k$. This is precisely the law of $k$ independent uniform draws on $(0,t)$ **sorted** into increasing order. The unsorted positions are independent in this construction. The first and last sorted positions are dependent for $k\ge2$.

::: example Five packets in ten minutes
Given five arrivals, each unsorted position falls in the first four minutes with probability $0.4$. Thus the first-window count is binomial with parameters $5,0.4$. The probability of exactly two there is $\binom52(0.4)^2(0.6)^3=0.3456$. The probability of no arrivals in the first four minutes is $0.6^5=0.07776$. These answers do not involve the unknown overall rate.
```check
p_=Rational(2,5)
same(binomial(5,2)*p_**2*(1-p_)**3,Rational(3456,10000))
same((1-p_)**5,Rational(7776,100000))
same(integrate((1-t/10)**5,(t,0,10)),Rational(5,3))
```
:::

::: widget name=arrival-window
Choose a total of five and a first window of four minutes. At $k=2$ compare the point probability with the cumulative probability. Change $k$ to zero, then try a value exceeding the total. The dark part of the top bar shows the fraction of time in the first window.
:::

If the total is fixed at five, a large count in the first window leaves fewer for the remaining six minutes. Conditional counts are dependent despite the independent increments before conditioning.

### How can independent counts become dependent? {#conditional}

Write $A,B$ for the two counts, $N=A+B$ and $p$ for the first window's fraction of the time. Given $N=k$, we have $B=k-A$. Hence $\operatorname{Cov}(A,B\mid N=k)=-kp(1-p)$. When $k>0$ and $0<p<1$ the conditional correlation is exactly $-1$. This does not contradict independent increments. We can see the cancellation explicitly.

$$
\begin{aligned}
\operatorname{Cov}(A,B)
&=E[\operatorname{Cov}(A,B\mid N)]+\operatorname{Cov}(E[A\mid N],E[B\mid N])\\
&=-p(1-p)E[N]+p(1-p)\operatorname{Var}(N)=0.
\end{aligned}
$$

The first identity follows by expanding both covariances and cancelling $E[E[A\mid N]E[B\mid N]]$. For the last step use the equal mean and variance of a Poisson count. Inside each fixed-total group the two counts compete. Across groups with larger totals both conditional means grow together. A random total with variance larger than its mean and the same binomial allocation would instead give positive covariance.

## A deadline for the third packet {#arrivals}

For $k\ge1$, the event $S_k>t$ means fewer than $k$ arrivals have occurred. This dual description gives the tail immediately. Negate the derivative of the tail to obtain the **Erlang density**.

$$
P(S_k>t)=e^{-\lambda t}\sum_{j=0}^{k-1}\frac{(\lambda t)^j}{j!},\qquad f_{S_k}(t)=\frac{\lambda^k t^{k-1} e^{-\lambda t}}{(k-1)!}\quad(t>0).
$$

Use the sum of independent gaps to obtain $E[S_k]=k/\lambda$ and $\operatorname{Var}(S_k)=k/\lambda^2$. At two packets a minute the third has mean arrival time 1.5 minutes. Its chance of arriving within one minute is $1-5e^{-2}\approx0.3233$. The count formula protects against a frequent off-by-one mistake. By the third arrival the count is already three.

::: compute Estimate both sides of the same identity
Generate independent exponential gaps in repeated one-minute windows. Record the third arrival time even when it occurs after the deadline. The count and time events must agree on every run.
```python
from math import exp, log1p, sqrt
from random import Random

rng = Random(731)
trials = 30000
hits = 0
for _ in range(trials):
    t = 0.0
    k = by_deadline = 0
    while t <= 1 or k < 3:
        t += -log1p(-rng.random())/2
        k += 1
        if t <= 1:
            by_deadline += 1
        if k == 3:
            third = t
    assert (third <= 1) == (by_deadline >= 3)
    hits += (third <= 1)

p = 1 - 5*exp(-2)
print(round(hits/trials, 5), round(p, 5))
print(round(sqrt(p*(1-p)/trials), 5))
```
```output
0.32477 0.32332
0.0027
```
The first line compares the estimate and the exact probability. The second gives the model standard error for independent windows. The transformation $-\log(1-U)/2$ produces an exponential wait of rate two from a uniform $U$. In the loop, `log1p` evaluates the logarithm accurately for tiny inputs.
:::

## Split a stream or combine two {#split}

Independently label each arrival urgent with probability $p\in(0,1)$, independently also of the arrival process. In a window with mean count $m=\lambda t$, let $A,B$ count urgent and ordinary arrivals. Given $A+B=a+b$, the first count has a binomial law. Multiply by the probability of the total.

$$
\begin{aligned}P(A=a,B=b)&=e^{-m}\frac{m^{a+b}}{(a+b)!}\binom{a+b}a p^a(1-p)^b\\&=e^{-mp}\frac{(mp)^a}{a!}e^{-m(1-p)}\frac{(m(1-p))^b}{b!}.\end{aligned}
$$

The factors prove independence after averaging over the random total. The same reasoning in every disjoint interval gives two independent Poisson processes with rates $\lambda p$ and $\lambda(1-p)$. Conversely, adding independent Poisson processes adds their rates. Sum the product of their count probabilities over all splits of the total and apply the binomial theorem. Independence across disjoint intervals survives addition.

Sending every second arrival to a second server violates independent labelling. Its gaps are sums of two exponentials. Comparing observed gap variation and count variance against the Poisson predictions can reveal such scheduling effects. Agreement on one moment alone cannot establish independent increments.

## Exercises {#exercises}

:::: exercise A quiet interval {#ex-4-1} ★
At rate three per hour, find the chance of no arrivals in the next twenty minutes given that the previous hour contained eight.
::: solution
The disjoint interval has an independent count of mean $3/3=1$. The answer is $e^{-1}\approx0.3679$. This assumes a known fixed rate. Learning an unknown rate from the previous hour would pose a different prediction problem.
```check
rounds(exp(-1),"0.3679")
rounds(1-5*exp(-2),"0.3233")
```
:::
::::

:::: exercise Time to the first arrival given the total {#ex-4-2} ★★
Find the expected first arrival time given five arrivals in ten minutes.
::: solution
All five uniform positions must exceed $s$ for the earliest to exceed $s$. Integrate the tail to obtain $\int_0^{10}(1-s/10)^5\,ds=10/6$ minutes. The answer is one sixth of the window. The five arrivals divide it into six gaps including the final gap after the last arrival.
```check
same(integrate((1-s/10)**5,(s,0,10)),Rational(10,6))
```
:::
::::

:::: exercise Merge two independent sources {#ex-4-3} ★★★
Two independent Poisson sources have rates of three and two packets per minute. Given seven total arrivals in a minute, find the probability that exactly four came from the first source.
::: solution
Divide the joint probability of counts four and three by the probability of seven at combined rate five. Exponentials cancel, leaving $\binom74(3/5)^4(2/5)^3=0.290304$.
```check
ratio_=Rational(3**4*2**3*factorial(7),factorial(4)*factorial(3)*5**7)
same(ratio_,binomial(7,4)*Rational(3,5)**4*Rational(2,5)**3)
same(ratio_,Rational(290304,10**6))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which pair is independent for a Poisson process?
- [ ] $N(1)$ and $N(2)$
- [ ] The first and second arrival times
- [x] $N(1)$ and $N(2)-N(1)$
> The last pair counts disjoint windows.

? What event equals $S_4>t$?
- [x] $N(t)\le3$
- [ ] $N(t)\le4$
- [ ] $N(t)=4$
> The fourth arrival has yet to occur at the deadline.

? How may a Poisson stream be split into two independent Poisson streams?
- [ ] Alternate destinations.
- [x] Assign independent labels with fixed probabilities, independently of the arrival times.
- [ ] Route according to the previous gap length.
> The factorisation requires independent labels with fixed probabilities.
```
