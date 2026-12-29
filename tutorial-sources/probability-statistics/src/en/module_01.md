---
title: Conditional probability and independence
part: 1
minutes: 55
needs: Sets, fractions and elementary algebra
lead: An alarm catches almost every slow request. Work out why most alarms can still be false and what a second alarm tells you.
goals:
  - Choose an experiment and check how its outcomes are weighted
  - Derive Bayes' rule from a partition of the sample space
  - Distinguish independence from conditional independence
---

## Choose what to sample {#events}

One server handled 90 requests and missed its deadline 9 times. A second handled 10 requests and missed 5 deadlines. What fraction were late? Picking a request uniformly from the combined log gives $14/100$. Picking a server by a fair coin, then a request uniformly from its log, gives $(9/90+5/10)/2=0.30$. Both calculations use every observation. They give different weights to the same requests.

A probability model specifies a set $\Omega$ of outcomes, a collection $\mathcal F$ of events and a function $P$ assigning probabilities to those events. An event is a set of outcomes. In a finite log we can take every subset as an event. In general $\mathcal F$ contains $\Omega$ and is closed under complements and countable unions. This lets us form events such as “at least one request is ever late”.

Probabilities are nonnegative, $P(\Omega)=1$, and the probabilities of countably many pairwise disjoint events add to give the probability of their union. Consequently $P(A^c)=1-P(A)$. For two possibly overlapping events split $A\cup B$ into $A$ and the part of $B$ outside $A$. This gives

$$
P(A\cup B)=P(A)+P(B)-P(A\cap B).
$$

## Reverse a conditional probability {#bayes}

Knowing $B$ occurred restricts us to the outcomes in $B$. To restore total mass one, divide their weights by $P(B)$. Thus for $P(B)>0$,

$$
P(A\mid B)=\frac{P(A\cap B)}{P(B)}.
$$

For $P(B)>0$, suppose $H_1,\ldots,H_m$ are disjoint, cover $\Omega$ and have positive probability. Each outcome in $B$ belongs to exactly one of the sets $B\cap H_j$. Add these contributions and use the definition twice to obtain **total probability** and **Bayes' rule**.

$$
\begin{aligned}
P(B)&=\sum_j P(B\mid H_j)P(H_j),\\
P(H_i\mid B)&=\frac{P(B\mid H_i)P(H_i)}{P(B)}.
\end{aligned}
$$

::: example A ten-thousand-request log
In a new log, 1% of requests are late ($L$). An alarm ($A$) fires on 90% of late requests and 5% of on-time ones. Reconstruct the counts before dividing.

| Request | Alarm | No alarm | Total |
|---|---:|---:|---:|
| Late | 90 | 10 | 100 |
| On time | 495 | 9,405 | 9,900 |
| Total | 585 | 9,415 | 10,000 |

For a uniformly selected request, $P(L\mid A)=90/585=2/13$. The large on-time population contributes more alarms even though its alarm rate is much lower.
```check
same(Rational(90,585),Rational(2,13))
same(Rational(9,10)*100+Rational(1,20)*9900,585)
```
:::

::: widget name=alarm-sources
With one monitor keep sensitivity at 90% and the false alarm rate at 5%. Raise the late rate from 1% to 10%. Predict whether more than half the requests that trigger an alarm will be late. After studying independence below, compare requiring two alarms with copying the first signal.
:::

The first bar shows the composition of the log. The second keeps the same denominator and shows only the requests that trigger the rule. The third expands those triggers to fill the bar. Switching denominators is exactly what conditioning does. The displayed counts are expectations per ten thousand requests and can be fractional. A dash means the rule never triggers.

## When can we multiply? {#independence}

Events $A,B$ are **independent** if $P(A\cap B)=P(A)P(B)$. When $P(B)>0$ this is equivalent to $P(A\mid B)=P(A)$. Disjoint events of positive probability cannot be independent. Observing one excludes the other.

Two monitors observe the *same* random request. Assume they have the preceding error rates and operate independently within each class, late and on time. This **conditional independence** permits multiplication inside each class. After pooling the classes, the alarms can be dependent.

::: example Two alarms on one request
The joint probability of two alarms is $0.01(0.9)^2+0.99(0.05)^2=0.010575$. The product of the marginal probabilities is only $(0.0585)^2=0.00342225$. The first alarm raises the conditional probability that the request is late. That makes a second alarm more likely.
```check
q_,s_,f_=Rational(1,100),Rational(9,10),Rational(1,20)
j_=q_*s_**2+(1-q_)*f_**2
rounds(j_,"0.010575")
rounds((q_*s_+(1-q_)*f_)**2,"0.00342225")
```
:::

::: compute Repeated evidence
Use exact fractions. For each number of monitors, report the probability that they all fire and the conditional probability of lateness when they do. Assume mutual independence within each class.
```python
from fractions import Fraction as F

for m in (1, 2, 3):
    late = F(1, 100) * F(9, 10)**m
    on_time = F(99, 100) * F(1, 20)**m
    print(m, late + on_time, late / (late + on_time))
```
```output
1 117/2000 2/13
2 423/40000 36/47
3 5931/800000 648/659
```
:::

::: pitfall
If a second screen displays a copy of the first alarm, their intersection is exactly the first alarm. No evidence has been added. Before using a power such as $0.05^m$, identify which errors the monitors might share.
:::

### What is the price of requiring agreement? {#agreement}

Write $s=P(A\mid L)$ and $f=P(A\mid L^c)$ for one monitor. If two monitors with the same rates are independent within each class, requiring **both** signals changes their class rates to $s^2,f^2$. Triggering on **either** gives $1-(1-s)^2,1-(1-f)^2$ by taking complements. At the original rates the first rule misses $1-0.9^2=19\%$ of late requests. The second misses only $1\%$ but triggers on $9.75\%$ of on-time requests. Which cost dominates depends on the consequences of a missed delay and a false alarm.

For three or more events, **pairwise independence** checks every pair. **Mutual independence** requires the probability of the intersection of every nonempty subcollection to equal the product of its probabilities. The calculation for three independent monitors uses this stronger property inside each class. Exercise 3 shows why it matters.
```check
same(1-s_**2,Rational(19,100))
same((1-s_)**2,Rational(1,100))
same(1-(1-f_)**2,Rational(975,10000))
```

## Exercises {#exercises}

:::: exercise One missing cell {#ex-1-1} ★
Of 100 requests, 28 are large, 15 are late and 8 are both. What is the probability that a uniformly selected request is neither?
::: solution
The union has $28+15-8=35$ requests. The complement has 65, giving $0.65$.
```check
same(100-(28+15-8),65)
```
:::
::::

:::: exercise When do true alarms dominate? {#ex-1-2} ★★
With the original sensitivity and false alarm rate, how large must the prevalence $q$ be for more than half of alarms to concern a late request?
::: solution
Compare the joint contributions. We need $0.9q>0.05(1-q)$, so $q>1/19$. At equality exactly half of the alarms are true.
```check
same(solve(18*x-(1-x),x),[Rational(1,19)])
```
:::
::::

:::: exercise Pairwise versus mutual independence {#ex-1-3} ★★★
Toss two independent fair coins. Let $A$ and $B$ be heads on the first and second coin respectively, and $C$ be matching faces. Are the three events pairwise independent? Mutually independent?
::: solution
Each event has probability $1/2$. Every pair intersects only at two heads, so each pair gives $1/4=(1/2)^2$. All three also intersect at two heads. Their intersection has probability $1/4$, whereas mutual independence would require $1/8$.
```check
A_,B_,C_={"HH","HT"},{"HH","TH"},{"HH","TT"}
same([len(i_&j_) for i_,j_ in [(A_,B_),(B_,C_),(A_,C_)]],[1,1,1])
holds(Rational(len(A_&B_&C_),4)!=Rational(1,8))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which count is the denominator in the original $P(L\mid A)$?
- [ ] 100
- [x] 585
- [ ] 10,000
> We restrict the log to all alarms.

? If $P(B)=0$, what does the elementary ratio for $P(A\mid B)$ give?
- [ ] Zero
- [ ] $P(A)$
- [x] An undefined ratio
> The proposed denominator is zero.

? Can independence within each class coexist with dependence overall?
- [x] Yes
- [ ] Only for disjoint events
- [ ] Never
> Both alarms depend on a shared class label.
```
