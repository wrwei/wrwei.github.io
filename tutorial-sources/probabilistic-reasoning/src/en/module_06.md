---
title: Filter a sequence of gate reports
part: 3
minutes: 65
needs: Bayes updates and summing out a hidden state from Modules 1 and 4
lead: The volunteer checks the gate every ten minutes but takes one scheduled break. The weather can still change during that gap. Separate the passage of time from the arrival of evidence.
goals:
  - Specify a two-state hidden Markov model
  - Predict, update and handle a planned gap
  - Verify filtering by summing over complete weather histories
---

## Give every variable a time index {#clock}

Start a fresh morning with $P(R_1=1)=0.2$. During each interval $t$, a gate check produces $U_t$ according to the same umbrella probabilities as in [Module 1](module_01_EN.html). We use only the gate reports here. The new part of the network links each hidden state $R_t$ to its successor $R_{t+1}$.

| Current state | Next interval dry | Next interval rainy | Open umbrella now |
| --- | --- | --- | --- |
| Dry | 0.9 | 0.1 | 0.1 |
| Rain | 0.3 | 0.7 | 0.8 |

The middle columns form the **transition** table. The last column gives one outcome of a separate **emission** distribution. Given the current state, the next state is independent of earlier states and reports. Given the state sequence, reports are independent and each depends only on its own state. These assumptions define our hidden Markov model. They would need revision if the volunteer routinely copied the previous entry.

## Carry one probability forward {#recursion}

**Filtering** asks for the current state given reports up to now. Let $b_t$ be the filtered rain probability. For the next interval, sum over the two possible current states to predict rain. The forecast is $p_{t+1}=0.7b_t+0.1(1-b_t)$, or $0.1+0.6b_t$. Even if rain is certain now, the next forecast is only 0.7.

Use the new report to update that forecast by Bayes’ rule. A positive first report gives $b_1=2/3$. Predict $p_2=1/2$. With no umbrella seen on the second check, use likelihoods 0.2 under rain and 0.9 under dry weather. The result is $b_2=2/11$. If the third check is skipped by prior arrangement, predict $p_3=23/110$ and leave it unchanged.

## Check against all sixteen histories {#replay}

::: compute Track a morning and check the evidence mass
```python
from fractions import Fraction as F
from itertools import product

start = [F(4, 5), F(1, 5)]
move = [[F(9, 10), F(1, 10)], [F(3, 10), F(7, 10)]]
gate = [F(1, 10), F(4, 5)]
reports = [1, 0, None, 1]

def likelihood(report, r):
    if report is None:
        return 1
    return gate[r] if report else 1-gate[r]

p, evidence = start[1], 1
for t, report in enumerate(reports, 1):
    rainy = p*likelihood(report, 1)
    dry = (1-p)*likelihood(report, 0)
    b = rainy/(rainy+dry)
    evidence *= rainy+dry
    print(t, p, b)
    p = (1-b)*move[0][1] + b*move[1][1]

joint = [0, 0]
for path in product((0, 1), repeat=len(reports)):
    mass = start[path[0]]
    for i, r in enumerate(path):
        if i:
            mass *= move[path[i-1]][r]
        mass *= likelihood(reports[i], r)
    joint[path[-1]] += mass
assert sum(joint) == evidence
assert joint[1]/evidence == b
print(evidence, b)
```
```output
1 1/5 2/3
2 1/2 2/11
3 23/110 23/110
4 62/275 496/709
2127/62500 496/709
```
Each numbered line prints the forecast entering that interval and the filtered value after processing its report. The final line uses the product of the conditional report probabilities to recover the evidence mass. Enumeration verifies both this mass and the last update. With $T$ intervals, enumeration visits $2^T$ paths. The two-state filter takes a fixed number of arithmetic operations per interval and can discard earlier probabilities. With exact fractions the integers in those operations can still grow.
:::

## Which moment are you asking about? {#past}

The filter does not revise its stored answer for the first interval when a later report arrives. **Smoothing** uses later reports to revisit an earlier state. For example, the second negative report is more plausible if the first interval was dry, since dry weather tends to persist. It therefore lowers our retrospective estimate for the first interval. Exercise 3 calculates the size of that change.

## Exercises {#exercises}

:::: exercise A deliberate pause {#ex-6-1} ★
What is the rain probability after another skipped check in interval four, starting from $b_3=23/110$?
::: solution
Predict once and use unit likelihoods. The result is $0.1+0.6(23/110)=62/275$. The state continues to evolve.
```check
same(Rational(1,10)+Rational(3,5)*Rational(23,110),Rational(62,275))
```
:::
::::

:::: exercise No reports for a long time {#ex-6-2} ★★
If checks are suspended independently of weather, which rain probability stays unchanged by prediction? Will other starting values approach it?
::: solution
Solve $b=0.1+0.6b$ to get $b=1/4$. Subtract this fixed point from both sides of the update. Each step multiplies the difference by 0.6, so the difference tends to zero.
```check
same(Rational(1,10)+Rational(3,5)*x-Rational(1,4),Rational(3,5)*(x-Rational(1,4)))
```
:::
::::

:::: exercise Look back using a later report {#ex-6-3} ★★★
Using just the first two reports, find the smoothed chance of rain in the first interval.
::: solution
Given initial rain, the chance of the second negative report is $0.7(0.2)+0.3(0.9)=0.41$. Given an initially dry interval it is 0.83. Reweight the first posterior odds of two to one. The result is $82/(82+83)=82/165$, below the original $2/3$.
```check
same(Rational(2*(7*2+3*9),2*(7*2+3*9)+(1*2+9*9)),Rational(82,165))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which probabilities must sum to one in each row of the displayed table?
- [x] The two next-state probabilities
- [ ] The next rain and current umbrella probabilities
- [ ] All three numerical columns together
> The emission belongs to a different distribution.

? What changes on a scheduled break?
- [ ] Keep the previous filtered probability unchanged.
- [ ] Use a negative umbrella report.
- [x] Predict and skip the observation update.
> A break supplies no evidence but time has passed.

? Which task uses tomorrow’s data to reassess today’s weather?
- [ ] Filtering today
- [x] Smoothing
- [ ] Forecasting tomorrow
> The target state precedes part of the evidence.
```
