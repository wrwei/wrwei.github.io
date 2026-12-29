---
title: Project — is the sprinkler log worth opening?
part: 3
minutes: 85
needs: The courtyard network, the sampling comparison and the transition table from Modules 3–6
lead: The craft fair needs a location for the next ten-minute demonstration. The organiser can pay for one more observation before choosing. Deliver a recommendation and a program that checks both possible answers from the gardener.
goals:
  - Forecast the target interval under each possible observation
  - Compare a fixed choice with a policy that can respond to the log
  - Price the information and stress-test the recommendation
---

## Freeze the timing and losses {#brief}

Start a new morning with the priors and observations from [Module 4](module_04_EN.html). During interval one a volunteer sees an umbrella and the stones end up wet. Denote these observations by $e=(u,w)$. There is no microphone result. The gardener can reveal exactly whether the sprinkler ran in interval one. Asking costs one point of staff effort, paid regardless of the reply. The organiser must then choose a location for interval two, before knowing its weather.

Use the following fictional loss points. Moving indoors means extra setup. Outdoors, a drizzle would interrupt the paper-folding demonstration. Assume the tables are under cover until the demonstration begins, so current wet stones cause no additional loss. Checking the log and choosing a location have no effect on the weather. Minimise expected total loss, breaking location ties in favour of the hall.

| Location | Dry in interval two | Rain in interval two |
| --- | --- | --- |
| Hall | 60 | 60 |
| Courtyard | 0 | 100 |

Before reading on, write a small decision tree. At the root compare asking with choosing immediately. The ask branch must include both log entries. At each location choice show the two possible weather outcomes. Submit a policy, the maximum fee you would pay, a numerical consistency check and one assumption that could reverse the recommendation.

## Condition first, then advance the clock {#forecast}

At a forecast rain probability $p$, the hall costs 60 and the courtyard costs $100p$ on average. Choose the hall when $p\ge 0.6$. The 60% threshold concerns **next** interval rain. Apply the [transition model](module_06_EN.html#recursion) to the current posterior $b$, giving $p=0.1+0.6b$. This assumes the current weather screens the next state from all the current reports and the timer.

Express the four joint probabilities compatible with the evidence in thousandths, drawing one ticket for each thousandth of probability. This gives 149 tickets in total. For instance the rainy, sprinkler-on contribution is $1000(0.2)(0.25)(0.8)(0.95)=38$. The four surviving counts suffice for pricing the log.

| Information | Dry now | Rain now | Next rain probability | Best location |
| --- | --- | --- | --- | --- |
| No log | 15 | 134 | $953/1490$ | Hall |
| Sprinkler off | 3 | 96 | $15/22$ | Hall |
| Sprinkler on | 12 | 38 | $139/250$ | Courtyard |

## Put the minimum inside the average {#value}

Without the log, the best loss is 60. If the sprinkler ran, the courtyard has expected loss 55.6, saving 4.4. Otherwise the hall remains best, saving nothing. The chance of hearing “on” is $50/149$ given the evidence. Using the timer prior of 0.25 would ignore the wet stones. The log’s **expected value of information** before fees is $(50/149)(4.4)=220/149$, about 1.48 points.

The option to choose after learning the log is essential. Averaging each location’s losses over the log before taking the minimum would force the same action on both branches. With a free optional report we can always imitate the original choice. A strictly positive gain requires that the information help improve that choice on some branch of positive probability.

## Audit the policy against the original tables {#program}

::: compute Rebuild the branches with exact fractions
```python
from fractions import Fraction as F
from itertools import product

rain = [F(4, 5), F(1, 5)]
spray = [F(3, 4), F(1, 4)]
gate = [F(1, 10), F(4, 5)]
wet = [[F(1, 20), F(3, 5)], [F(4, 5), F(19, 20)]]
next_rain = [F(1, 10), F(7, 10)]
cells = {(r, s): rain[r]*spray[s]*gate[r]*wet[r][s]
         for r, s in product((0, 1), repeat=2)}

def decide(p):
    return ("hall", 60) if 100*p >= 60 else ("yard", 100*p)

z = sum(cells.values())
forecast = sum(m*next_rain[r] for (r, s), m in cells.items())/z
location, fixed = decide(forecast)
print("skip", forecast, location, fixed)
adaptive = average = 0
for s in (0, 1):
    mass = cells[0, s] + cells[1, s]
    prob = mass/z
    p = sum(cells[r, s]*next_rain[r] for r in (0, 1))/mass
    action, cost = decide(p)
    print(s, prob, p, action, cost)
    average += prob*p
    adaptive += prob*cost

assert average == forecast
assert z == F(149, 1000) and adaptive <= fixed
fee = 1
value = fixed-adaptive
print("value", value, "total", adaptive+fee)
print("ask" if value > fee else "skip")
```
```output
skip 953/1490 hall 60
0 99/149 15/22 hall 60
1 50/149 139/250 yard 278/5
value 220/149 total 8869/149
ask
```
The first number in each numbered branch is the sprinkler state. The program verifies that averaging the two branch forecasts recovers the forecast without the log. The recommended policy costs $8869/149$, about 59.52 points including the fee. Ask, use the courtyard if the sprinkler ran, and use the hall otherwise. A single rainy demonstration in the courtyard would still be possible.
:::

## Defend the recommendation {#challenge}

The expected advantage is less than half a point. For this small network prefer the exact check. If using the sampler from [Module 5](module_05_EN.html), group weighted draws by the timer state, then recompute the entire policy over independent runs. Watch for decisions that switch as the estimate fluctuates. Report sensitivity to a model change separately from sampling variation.

## Exercises {#exercises}

:::: exercise Raise the fee {#ex-7-1} ★
Would you pay two points? What happens if the fee exactly matches the information value?
::: solution
Two exceeds $220/149$, so choose the hall immediately. At equality both policies have expected loss 60. The program skips the check on a fee tie.
```check
holds(Rational(220,149)<2)
```
:::
::::

:::: exercise Delay the log {#ex-7-2} ★★
If the gardener replies after the location is fixed, what is the value of the reply for this one decision?
::: solution
The action cannot depend on the reply. The same forecast is recovered by $(99/149)(15/22)+(50/149)(139/250)=953/1490$. The best loss stays at 60 before fees, so the reply is worth zero.
```check
same(Rational(99,149)*Rational(15,22)+Rational(50,149)*Rational(139,250),Rational(953,1490))
```
:::
::::

:::: exercise Change persistence {#ex-7-3} ★★★
Raise the chance of rain following rain from 0.7 to 0.8. Keep all other inputs fixed, adjusting the complementary probability. Which policy now wins?
::: solution
The smallest current rain posterior across the log branches is $38/50$. Even this gives $0.1+0.7(38/50)=0.632$ for next rain. Both branches now choose the hall. Skip the log and save the fee. This reverses the purchase decision even with exact inference.
```check
same(Rational(1,10)+Rational(7,10)*Rational(38,50),Rational(632,1000))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which probability weights the sprinkler-on branch?
- [ ] $1/4$
- [x] $50/149$
- [ ] $38/50$
> The branch includes all fifty matching tickets with the sprinkler on.

? When does the courtyard beat the hall?
- [x] The next rain probability is below 0.6.
- [ ] The current rain probability is above 0.6.
- [ ] A wet courtyard is reported.
> The demonstration loss depends on the next interval.

? Why can a free optional log never worsen optimal expected loss here?
- [ ] The log predicts future rain perfectly.
- [ ] The two branches have equal probabilities.
- [x] The same original action is still available on both branches.
> The organiser can ignore a reply when it does not help.
```
