---
title: Capacity planning for a queue
part: 4
minutes: 110
needs: Modules 3–5, geometric series and conditional distributions
lead: Choose a service speed and buffer capacity under two requirements. Rejecting fewer arrivals can make those admitted wait longer.
goals:
  - Construct a finite birth–death model and justify which law arrivals see
  - Compute blocking, throughput and the delay distribution for admitted packets
  - Defend a design across a range of arrival rates and check its assumptions
---

## A decision with two denominators {#brief}

A device processes packets one at a time in order of arrival. It holds at most $K\ge1$ packets **including the one in service**. A packet finding it full is discarded. The arrival rate is expected to be between 4 and 4.2 packets per minute. Two service settings are available, with mean rates of six or seven completions per minute of busy time.

The design must meet two long-run requirements at **every fixed rate** in that range. Among all attempted arrivals, at most 1% may be discarded. Among admitted packets, at most 10% may take longer than one minute from arrival to completion. Prefer the lower speed if feasible, then the smallest total capacity. A single slow but accepted packet counts in the second denominator. A rejected packet is absent from that denominator.

Use a homogeneous Poisson stream of attempted arrivals at rate $\lambda>0$. Busy service times are independent exponentials of rate $\mu>0$, independent of arrivals. There are no retries, priorities, interruptions or failures. This is an **M/M/1/K queue**. The two M's refer to memoryless interarrival and service times. One server works whenever the queue is nonempty. All numbers are synthetic.

## Model occupancy, including blocked arrivals {#occupancy}

The occupancy $X_t$ is a continuous-time birth–death chain on $0,\ldots,K$. A birth increases the state by one at rate $\lambda$ when $i<K$. A death decreases it at rate $\mu$ when $i>0$. A blocked arrival leaves the state unchanged, so it does **not** appear among the off-diagonal rates at $K$. The diagonal at $K$ is $-\mu$. Keep a separate counter for rejected packets.

The finite chain is irreducible. Balance between neighbouring states gives $\pi_i\lambda=\pi_{i+1}\mu$. Writing $\rho=\lambda/\mu$, normalise the resulting geometric weights.

$$
\pi_i=\frac{\rho^i}{\sum_{j=0}^K\rho^j}=\begin{cases}(1-\rho)\rho^i/(1-\rho^{K+1})&\rho\ne1,\\1/(K+1)&\rho=1.\end{cases}
$$

A finite capacity permits a stationary law even if arrivals outpace service. Losses absorb the excess. With unlimited capacity the same weights can be normalised only when $\rho<1$. Indeed the balance across the cut between $i$ and $i+1$ forces the same ratio in any stationary law. For $\rho<1$ the infinite-buffer mean occupancy is $\rho/(1-\rho)$, obtained by differentiating the geometric series.

## Do arriving packets see time averages? {#arrivals}

The fraction of time spent full is $\pi_K$. To identify it with the fraction of arrivals blocked we need one more argument. An arrival rule that deliberately avoids busy times would give different proportions.

Use [uniformisation](module_05_EN.html#uniformisation) with a clock of rate $\lambda+\mu$. At each tick choose an arrival with probability $\lambda/(\lambda+\mu)$, otherwise a potential completion. Marks are independent across ticks. The independent splitting rule generates the two required Poisson streams. Ignore completion attempts while idle, and count arrival attempts while full. Exponential memorylessness makes the construction equivalent to the queue above.

In stationarity the pre-tick state has law $\pi$ and is independent of the **current** mark. Consequently an attempted arrival sees the same occupancy distribution just before admission or rejection. To justify long-run fractions, include the fresh mark with each pre-tick state in a finite chain. Given that pair, update the state and draw a fresh independent mark. This chain is irreducible and has the product of $\pi$ and the mark law as its invariant law. Apply the [time-average theorem](module_03_EN.html#cycles) to count state-and-arrival pairs and divide by the fraction of arrival marks. This proves **Poisson arrivals see time averages**, often called PASTA, for this model.

Thus the blocking probability is $B=\pi_K$ and the admitted rate is $\lambda_{\rm eff}=\lambda(1-B)$. Sum the neighbouring balance equations to obtain a useful independent check, $\lambda_{\rm eff}=\mu(1-\pi_0)$. This is the rate at which service finishes while busy, averaged over all time.

## A delay distribution for admitted packets {#delay}

An admitted packet sees $i<K$ existing packets with probability $w_i=\pi_i/(1-\pi_K)$. It needs $i+1$ completions including its own. If a packet is already in service, its remaining service time is exponential by memorylessness. Later arrivals cannot move ahead. Thus its time $W$ in the system, conditional on that state, is the sum of $i+1$ independent exponential waits of rate $\mu$. By [Module 4](module_04_EN.html#arrivals),

$$
P(W>d)=\sum_{i=0}^{K-1}w_i e^{-\mu d}\sum_{j=0}^{i}\frac{(\mu d)^j}{j!},\qquad E[W]=\sum_{i=0}^{K-1}w_i\frac{i+1}{\mu}.
$$

These formulas describe a typical admitted packet in equilibrium. The tail probability is also the long-run fraction among admitted packets. For example, group observations into cycles from one arrival to an empty system up to the next such arrival, excluding that next arrival. Cycles are independent with finite expected numbers of packets by the finite-chain return argument. Each admitted packet finishes in its own cycle. Applying the strong law to packet and late-packet counts justifies the frequency interpretation.

Let $L=\sum_{i=0}^K i\pi_i$ be the mean occupancy. The formula for the mean delay gives an exact verification of **Little's law** here.

$$
\lambda_{\rm eff}E[W]=\sum_{i=0}^{K-1}(i+1)\frac{\lambda\pi_i}{\mu}=\sum_{i=0}^{K-1}(i+1)\pi_{i+1}=L.
$$

Using the offered rate in place of the admitted rate would count rejected packets in one part of the calculation only. The units also provide a check. Packets per minute times minutes gives packets.

## Can capacity alone solve both problems? {#decision}

For fixed rates, blocking decreases with $K$ because $B=1/\sum_{j=0}^K\rho^{-j}$. The conditional weights of the number ahead are proportional to $1,\rho,\ldots,\rho^{K-1}$. Increasing $K$ adds a new longest-wait case, leaving the old weights in the same ratios. A sum of one more positive service time has a larger tail at every positive deadline. The late fraction among admitted packets therefore increases with capacity.

For fixed capacity and speed, the worst rate for both criteria is $\lambda=4.2$. Blocking increases directly by the inverse-power formula above. To check the late fraction, raise $\rho$ to $\rho'>\rho$. The new admitted probabilities reweight the old ones by the increasing factor $(\rho'/\rho)^i$ followed by normalisation. If $g(i)$ is the conditional late probability and $h(i)$ the new factor, both are increasing. For independent copies $I,I'$ of the old queue position,

$$
2\operatorname{Cov}(g(I),h(I))=E[(g(I)-g(I'))(h(I)-h(I'))]\ge0.
$$

Thus $E[g(I)h(I)]/E[h(I)]\ge E[g(I)]$. This proves the endpoint check covers the whole interval of **constant** rates. It does not address within-run bursts or a rate that follows a timetable.

::: compute Search for the smallest capacity meeting the loss target
Evaluate two capacities around the first feasible loss level for each speed. The columns are service rate, total capacity, blocking probability, probability of missing the deadline after admission and mean time in minutes. Check the two throughput estimates and Little's law on every row.
```python
from math import exp, factorial, isclose

def metrics(rate, speed, capacity, deadline=1.0):
    weights = [(rate/speed)**i for i in range(capacity+1)]
    law = [x/sum(weights) for x in weights]
    block = law[-1]
    admit = [x/(1-block) for x in law[:-1]]
    mean = sum(w*(i+1)/speed for i, w in enumerate(admit))
    load = sum(i*p for i, p in enumerate(law))
    throughput = rate*(1-block)
    assert isclose(throughput, speed*(1-law[0]))
    assert isclose(load, throughput*mean)
    z = speed*deadline
    late = sum(w*exp(-z)*sum(z**j/factorial(j) for j in range(i+1))
               for i, w in enumerate(admit))
    return block, late, mean

for speed in (6, 7):
    first = next(k for k in range(1, 41)
                 if metrics(4.2, speed, k)[0] <= 0.01)
    for k in (first-1, first):
        print(speed, k, *(f"{x:.6f}" for x in metrics(4.2, speed, k)))
```
```output
6 9 0.012458 0.131812 0.492480
6 10 0.008645 0.141582 0.507108
7 7 0.011389 0.041318 0.328343
7 8 0.006787 0.047666 0.337619
```
The search range is ample for these inputs. At a rate above the server speed, the limiting loss fraction as capacity grows can exceed the target, so a general search should report failure when no acceptable value is found.
:::

::: example A recommendation with a margin
At speed six, capacity ten is the first to keep losses below 1%. Its admitted late fraction is about $14.16\%$ and larger capacities can only increase that fraction. No capacity works at that speed. At speed seven, capacity seven loses about $1.14\%$, whereas capacity eight loses about $0.68\%$ and has a late fraction of about $4.77\%$. Choose **seven completions per busy minute and capacity eight**, meaning seven waiting places plus one in service.
```check
def queue_(speed_,capacity_):
    load_=Rational(21,5*speed_)
    law_=[load_**i_ for i_ in range(capacity_+1)]
    b_=law_[-1]/sum(law_)
    p_=sum(w_*exp(-speed_)*sum(speed_**j_/factorial(j_) for j_ in range(i_+1)) for i_,w_ in enumerate(law_[:-1]))/sum(law_[:-1])
    return b_,p_
for speed_,cap_ in [(6,10),(7,8)]:
    holds(queue_(speed_,cap_-1)[0]>Rational(1,100))
    holds(queue_(speed_,cap_)[0]<Rational(1,100))
rounds(100*queue_(6,10)[1],"14.16")
rounds(100*queue_(7,7)[0],"1.14")
rounds(100*queue_(7,8)[0],"0.68")
rounds(100*queue_(7,8)[1],"4.77")
```
:::

### Inspect the tradeoff across capacities {#tradeoff}

::: widget name=queue-design
At the worst constant input rate, look for a capacity meeting both limits at service speed six. Switch to seven, then shorten the deadline to 45 seconds. Test your conclusion against the monotonicity argument before searching beyond the displayed capacities.
:::

These criteria have different denominators. To cross-check a design, count failures among **all** attempted arrivals. An attempt fails if it is discarded or if admitted and late. Therefore its failure probability is $B+(1-B)P(W>d\mid\text{admitted})$. At the recommended setting this is about $5.41\%$. A single aggregate percentage hides whether rejection or slow service caused each failure, so we retain both original requirements.
```check
rho_=Rational(3,5)
w_=[rho_**i_ for i_ in range(9)]
B_=w_[-1]/sum(w_)
late_=sum(v_*exp(-7)*sum(Integer(7)**j_/factorial(j_) for j_ in range(i_+1)) for i_,v_ in enumerate(w_[:-1]))/sum(w_[:-1])
rounds(100*(B_+(1-B_)*late_),"5.41")
```

## What would make you change the model? {#validation}

For a project, rerun the calculation with a 45-second deadline and report the first acceptable capacity for each speed, or prove that none works. Put the units, denominators, service discipline and stationarity assumption next to your decision. A threshold on an individual packet's delay is a statement about a distribution, so the mean delay alone cannot certify it.

Before deploying the model, collect arrival times including rejected attempts, start and finish times of accepted jobs, and occupancy just before each event. Examine count variance relative to the mean across equal windows, dependence between neighbouring windows and service-time variability. A hidden batch process or a slower server during bursts can make all three diagnostics disagree with the model.

For an independent simulation check, start runs from an empty system and use complete busy cycles, or initialise from the invariant law with an exponential remaining service time if busy. Record all attempts, admissions and late completions for the same arrival cohort, draining the remaining work after the observation window. A packet still waiting at the end cannot be recorded as on time. Use independent runs or cycle totals to assess simulation uncertainty. Consecutive delays on a busy server share workload.

::: compute Validate the recommendation on independent runs
A second implementation keeps a list of scheduled completion times. A packet that sees space immediately reserves a service interval after the last queued packet. Each run begins just **before** a typical attempted arrival, with occupancy drawn from $\pi$ and independent exponential remaining workloads. The first arrival is processed immediately. The run ends after a fixed number of attempted arrivals, so every included job has a known completion time even if it lies beyond the observation window.
```python
from collections import deque
from math import log1p, sqrt
from random import Random

rng = Random(4085)
rate, speed, cap = 4.2, 7, 8
weights = [(rate/speed)**i for i in range(cap+1)]

def gap(r):
    return -log1p(-rng.random())/r

def run(n):
    t = 0.0
    finish = deque()
    initial = rng.choices(range(cap+1), weights=weights)[0]
    for _ in range(initial):
        finish.append((finish[-1] if finish else t) + gap(speed))
    lost = late = 0
    for i in range(n):
        if i > 0:
            t += gap(rate)
        while finish and finish[0] <= t:
            finish.popleft()
        if len(finish) == cap:
            lost += 1
        else:
            finish.append((finish[-1] if finish else t) + gap(speed))
            late += finish[-1] - t > 1
    return lost, late, n-lost

traces = [run(1200) for _ in range(200)]

# Independent runs are the sampling units.
m = len(traces)
for col in (0,1):
    pairs = [(row[col], row[0]+row[2] if col == 0 else row[2]) for row in traces]
    denominator = sum(b for a,b in pairs)
    ratio = sum(a for a,b in pairs) / denominator
    ss = sum((a - ratio*b)**2 for a,b in pairs)
    se = sqrt(ss*m/(m-1)) / denominator
    print(f"{ratio:.5f}", f"{se:.5f}")
```
```output
0.00719 0.00032
0.04933 0.00113
```
Keep the rate and capacity fixed and compare the fractions with the analytic values. Change the seed to investigate sampling variability. To estimate the variability of the second fraction, resample whole independent runs and recompute the ratio of totals. Resampling individual packets would break the dependence created by queueing.
:::

### Why the first arrival occurs at time zero {#initialise}

Observe the queue just before a typical arrival. If we first generate a fresh waiting time until another arrival, the queue may drain during that gap. For $K=1$, take an ordinary stationary snapshot and wait for the **first arrival after the snapshot**. It sees a busy server only if the server was already busy and the next arrival beats the service clock. Its blocking probability is therefore $B\lambda/(\lambda+\mu)=B^2$. With rates four and six this is $0.16$, compared with the long-run blocking fraction $0.4$. The two observation rules select different arrivals.

We can verify the simulation's initialisation by matrix multiplication. Let $A$ add one packet unless full and $D$ remove one unless empty, written as stochastic matrices. Put $p=\lambda/(\lambda+\mu)$. Invariance at every clock tick gives $\pi=p\pi A+(1-p)\pi D$. From just before one arrival to just before the next, first apply $A$, then apply $D$ once for each potential completion before the next arrival mark. The transition matrix for this observation rule is

$$
R=A\sum_{j=0}^{\infty}p(1-p)^jD^j
=pA[I-(1-p)D]^{-1}.
$$

The geometric series converges because $D$ is stochastic and $1-p<1$. Rearranging the invariance equation gives $\pi[I-(1-p)D]=p\pi A$, hence $\pi R=\pi$. After the first immediate arrival, ordinary exponential interarrival times preserve the intended law from one observation to the next.

### Measure uncertainty across runs {#uncertainty}

The first output row gives blocking and its estimated standard error. The second gives the admitted late fraction and its estimated standard error. For independent runs $r=1,\ldots,m$, write $A_r$ for the numerator count and $B_r$ for the denominator count. Let $\hat p=\sum A_r/\sum B_r$. For a target ratio $p=E[A_r]/E[B_r]$ with $E[B_r]>0$, subtract $p$ and collect terms.

$$
\hat p-p=\frac{m^{-1}\sum_r(A_r-pB_r)}{\bar B},\qquad
\widehat{\operatorname{SE}}(\hat p)=
\frac{\sqrt{\sum_r(A_r-\hat p B_r)^2/(m-1)}}{\sqrt m\,\bar B}.
$$

The numerators in the first average have mean zero. The independent-run central limit theorem and convergence of $\bar B$ justify the large-sample estimate on the right for identically distributed runs with finite second moments. Here every count is bounded by 1,200. The formula retains the dependence between late and admitted counts within each run. The displayed uncertainty measures simulation noise under the assumed model.

## Exercises {#exercises}

:::: exercise A critical finite queue {#ex-8-1} ★
Take $\lambda=\mu=5$ per minute and $K=4$. Find the blocking probability, throughput, mean occupancy and mean total delay for admitted packets.
::: solution
All five states have probability $1/5$. Thus $B=1/5$, throughput is four packets per minute, $L=2$ and $E[W]=2/4=1/2$ minute. An admitted packet is equally likely to find zero, one, two or three packets ahead of it. Averaging the corresponding mean delays gives the same result.
```check
same(sum(Rational(i_,5) for i_ in range(5)),2)
same(sum(Rational(i_+1,20) for i_ in range(4)),Rational(1,2))
same(5*(1-Rational(1,5)),4)
```
:::
::::

:::: exercise Remove all waiting places {#ex-8-2} ★★
Take $K=1$ with rates $\lambda=4$ and $\mu=6$ per minute. Find blocking and the late fraction for admitted packets at a one-minute deadline. Why can a good delay percentage be misleading?
::: solution
The busy probability is $4/(4+6)=0.4$. An admitted packet starts service immediately, so its tail probability is $e^{-6}\approx0.00248$. This system obtains a small late fraction by excluding 40% of attempts from the delay measurement.
```check
same(Rational(4,4+6),Rational(2,5))
rounds(exp(-6),"0.00248")
```
:::
::::

:::: exercise Check the 45-second project {#ex-8-3} ★★★
At the worst constant arrival rate, test the first capacity meeting the loss target for each speed at the new deadline. Can more slots rescue the design?
::: solution
Use $d=3/4$ minute. Blocking is unchanged. At speed six and capacity ten, the admitted late fraction is about $23.78\%$. At speed seven and capacity eight it is about $10.83\%$. Both exceed the limit. Smaller capacities fail the loss test and larger capacities increase the late fraction. A different service setting or a change to the requirements is needed.
```check
for speed_,capacity_,target_ in [(6,10,"23.78"),(7,8,"10.83")]:
    w_=[Rational(21,5*speed_)**i_ for i_ in range(capacity_)]
    z_=Rational(3*speed_,4)
    late_=sum(x_*exp(-z_)*sum(z_**j_/factorial(j_) for j_ in range(i_+1)) for i_,x_ in enumerate(w_))/sum(w_)
    rounds(100*late_,target_)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is included in capacity $K$ here?
- [ ] Only waiting places
- [ ] Only completed work
- [x] All waiting packets and the one in service
> The state counts everyone in the system.

? Which rate belongs in Little's law for the admitted delay?
- [x] $\lambda(1-\pi_K)$
- [ ] $\lambda$ for every capacity
- [ ] $\mu$ for every capacity
> The flow and duration must refer to the same population.

? Which effect can follow from adding waiting places?
- [ ] A guaranteed reduction in the admitted late fraction
- [x] Fewer losses but a higher admitted late fraction
- [ ] A smaller service rate by definition
> The newly accepted jobs may join a longer line.
```
