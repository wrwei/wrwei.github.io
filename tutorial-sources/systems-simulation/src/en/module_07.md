---
title: Project — plan a return window
part: 3
minutes: 80
needs: The event model, validation evidence and paired experiment
lead: The desk can request a second inspector, move two students together to a later slot or do both. Find a plan that copes with uncertain inspection times and specify how to test it in service.
goals:
  - Define a class-level acceptance rule
  - Enumerate a finite input distribution exactly
  - Separate a simulated result from a deployment claim
---

## Register the study {#project}

Keep the three-place room and compare one or two inspectors. Either keep the compressed appointments or move both minute 3 arrivals to minute 5. A class fails if **any** student is refused or waits strictly more than four minutes after arrival. The desk wants failure probability at most 0.10 for each assumed long-inspection probability $p$ in 0.3, 0.5 and 0.7. Assume independent durations and perfect attendance at the assigned times. Waiting before an appointment is outside this metric.

There are only $2^6=64$ vectors of potential durations. A particular vector with $k$ long jobs has probability $p^k(1-p)^{6-k}$. Enumerate them all, even for jobs later refused. Their unused draws sum out. This removes Monte Carlo error for the assumed model. Pass each probability to the lab as an exact fraction. Only the displayed probabilities are rounded.

## Audit every input path {#paths}

::: compute Stop on the first breach
```python
from fractions import Fraction
from itertools import product

def fails(crew, slot, durations):
    free = [0]*crew
    ends = []
    for a,d in zip([0,1,2,slot,slot,9], durations):
        if sum(f > a for f in ends) >= 3:
            return True
        i = free.index(min(free))
        start = max(a, free[i])
        if start - a > 4:
            return True
        free[i] = start + d
        ends.append(free[i])
    return False

def probability(crew, slot, p):
    assert isinstance(p, Fraction) and 0 <= p <= 1
    total = loss = 0
    for durations in product([2,4], repeat=6):
        k = durations.count(4)
        mass = p**k * (1-p)**(6-k)
        total += mass
        if fails(crew, slot, durations):
            loss += mass
    assert total == 1
    return loss

for crew,slot in product([1,2],[3,5]):
    values = [probability(crew, slot, Fraction(i, 10)) for i in (3,5,7)]
    passed = max(values) <= Fraction(1, 10)
    print(crew, slot, [round(float(v), 4) for v in values], passed)
```
```output
1 3 [1.0, 1.0, 1.0] False
1 5 [0.7599, 0.9375, 0.9919] False
2 3 [0.51, 0.75, 0.91] False
2 5 [0.0, 0.0, 0.0] True
```
Only the second inspector together with the later appointments meets the rule. With two inspectors even four-minute jobs 1 and 2 finish by 4 and 5. Student 3 can start by 4. Both new arrivals fit at 5 and the last of them starts by 8. One of those two students starts at 5 and finishes by 9, freeing both a place and an inspector for the final arrival. The longest possible wait is therefore three minutes. This argument explains the zero without relying on rounded output.
:::

## Write the evidence note {#deliver}

Submit the four-row table, one hand trace for a failure, a boundary test for simultaneous events and the proposed decision. Then stress the recommendation by moving both appointments back to minute 3 on 20% of days, independently of durations. State whether it survives. During a pilot, record scheduled and actual arrivals, inspection times and refused attempts for new classes. Freeze the prediction before comparing it with those logs. Account separately for the inconvenience of later appointments in a [trade study](../decision-analysis/index.html).

## Exercises {#exercises}

:::: exercise Weight one path {#ex-7-1} ★
At $p=0.5$, what is the probability of the all-long path?
::: solution
Independence gives $(1/2)^6=1/64$. The other 63 paths share the same mass individually.
```check
same(Rational(1,2)**6,Rational(1,64))
```
:::
::::

:::: exercise Check a row by hand {#ex-7-2} ★★
With two inspectors and compressed appointments, what must happen to avoid a refusal at minute 3?
::: solution
Both first jobs must be short. Only then are there two vacancies. The third job then starts at 2 and the remaining waits also fit the rule. Failure probability is $1-(1-p)^2$, equal to 0.75 at the central input.
```check
near(1-(1-.5)**2,.75,1e-9)
```
:::
::::

:::: exercise Stress the proposed policy {#ex-7-3} ★★★
At $p=0.7$, does the 20% early-arrival mixture pass? How frequent could such days be?
::: solution
The mixture fails with probability $0.2(0.91)+0.8(0)=0.182$. The permitted share is at most $0.10/0.91$, which rounds to 11.0%. Using 11.0% as an operational limit gives $0.11(0.91)=0.1001$, just above the target. If the desk sets a limit to one decimal place in percentage points, use 10.9% and verify adherence.
```check
near(.2*.91,.182,1e-9)
rounds(100*.1/.91,'11.0')
same(109*91 <= 10000 < 110*91,True)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why may a simulation stop at the first refusal here?
- [ ] Refusals take no time.
- [x] The class failure indicator is already determined.
- [ ] Later arrivals cannot be refused.
> Further events cannot reverse a breach.

? What does exact enumeration remove?
- [x] Sampling error from drawing duration paths
- [ ] Uncertainty about attendance
- [ ] All structural errors
> All possible paths of the stated distribution are included.

? Which field record tests appointment adherence?
- [ ] Mean inspection duration
- [ ] Crew payroll
- [x] Paired scheduled and actual arrival times
> The difference reveals early or late arrivals.
```
