---
title: Who had a chance to see the greenhouse?
part: 3
minutes: 60
needs: Weighted averages, probability and the limits of replay from Module 5
lead: The bell tower earns three saves and the greenhouse earns one. The old home page also showed the tower four times as often. Use a small randomised log to ask what a different display policy might achieve.
goals:
  - Explain how exposure affects the next training sample
  - Estimate a single-slot policy’s value from known assignment probabilities
  - Diagnose missing support and unstable weights
---

## Trace a feedback loop {#loop}

A popular card appears more often. More appearances give members more opportunities to save it. Training tomorrow’s popularity list on those saves may reinforce today’s decision. A new card outside the shortlist may get no evidence at all from this display. Other distortions can arise if the first position draws more attention or only enthusiastic members leave ratings. [Schnabel and colleagues](https://proceedings.mlr.press/v48/schnabel16.html) discuss selection effects in recommendation data.

Run a separate fictional trial with **one fixed position**, ten independent members and one request each. Both B and G are eligible for every request. A random draw displays B with probability $4/5$ and G with probability $1/5$. Observe whether the member saves the displayed card during that visit. All outcomes are available, including visits without a save. There is no second suggestion competing for attention.

| Displayed card | Assignment probability | Displays | Saves |
| --- | --- | --- | --- |
| B | $4/5$ | 8 | 3 |
| G | $1/5$ | 2 | 1 |

The displayed counts happen to match the probabilities exactly. In another ten visits they may differ. Log the probability used at each draw. Recovering it from the observed frequency would ignore the random variation and any differences between requests.

## Reweight the observed outcomes {#weights}

The **logging policy** draws a card $a$ at context $x$ with probability $\mu(a\mid x)$, called its propensity. The **target policy** would draw it with probability $\pi(a\mid x)$. A reward $r$ is one for a save and zero otherwise. For $n$ visits the inverse propensity score estimator is

$$
\widehat V=\frac1n\sum_{j=1}^n\frac{\pi(a_j\mid x_j)}{\mu(a_j\mid x_j)}r_j.
$$

Assume the draw is random given the logged context, the probabilities are correct, outcomes are fully observed for the displayed action, and the response to showing that action in that context would be the same under either policy. Assume also the target population of contexts is unchanged and visits do not affect one another. **Support** requires $\mu(a\mid x)>0$ wherever $\pi(a\mid x)>0$. With $m(x,a)$ the expected response to showing a, the conditional mean is

$$
\sum_{a:\,\mu(a\mid x)>0}\mu(a\mid x)\frac{\pi(a\mid x)}{\mu(a\mid x)}m(x,a)=\sum_a\pi(a\mid x)m(x,a).
$$

The logging probability cancels inside the expectation. This justifies the estimator for a fixed target under the assumptions. If the old policy never offered G to a type of member, no weight can restore those unobserved responses. The assignment mechanism must be checked beyond the rows that happened to occur.

## Compare three policies {#trial}

::: compute Keep visits without saves in the denominator
```python
from fractions import Fraction as F

log = [('B', r) for r in (1,0,1,0,0,0,1,0)] + [('G', 1), ('G', 0)]
logger = {'B': F(4,5), 'G': F(1,5)}

def estimate(target, logging):
    if any(p and not logging.get(i,0) for i,p in target.items()):
        raise ValueError('unsupported target')
    weights = [target.get(i,0)/logging[i] for i,r in log]
    value = sum(w*r for w,(i,r) in zip(weights,log))/len(log)
    denom = sum(w*w for w in weights)
    effective = sum(weights)**2/denom if denom else None
    return value, effective

for target in (logger, {'B': F(1,2), 'G': F(1,2)}, {'G': F(1)}):
    print(*estimate(target, logger))
try:
    estimate({'G': F(1)}, {'B': F(1)})
except ValueError as problem:
    print(problem)
else:
    raise AssertionError('support check failed')
```
```output
2/5 10
7/16 32/5
1/2 2
unsupported target
```
For equal display probabilities, B’s weight is $5/8$ and G’s is $5/2$. The estimate is $(3\cdot5/8+1\cdot5/2)/10=7/16$. The second output column is the diagnostic $(\sum_j w_j)^2/\sum_j w_j^2$ for importance weights. With identical positive weights it equals the visit count. If all weights are zero, the diagnostic is undefined and the sample contains no matches for the target policy. With G alone, only two visits carry weight. This effective sample size measures weight concentration and supplies no confidence interval by itself.
:::

## Avoid promising a lift {#decision}

The G-only estimate is $1/2$. Changing its one observed save to a non-save would drop it to zero. The estimates are too fragile to establish a winner here. Rare actions can produce very large weights. Capping them can reduce variance while introducing bias. [Swaminathan and Joachims](https://proceedings.mlr.press/v37/swaminathan15.html) examine the role of variance in learning from logged feedback.

For two jointly displayed cards the action may need to include **both cards and their order**. A single-slot draw supplies no such observations. To compare two complete home pages, a different trial could randomise members between the pages and record the assignment and the predefined outcome for each member.

## Exercises {#exercises}

:::: exercise Replay the logger {#ex-6-1} ★
Why does evaluating the logging policy itself give $2/5$?
::: solution
Each importance ratio is one. Four saves across ten visits give $4/10$. The six visits without saves remain in the denominator.
```check
same(Rational(3+1,10),Rational(2,5))
```
:::
::::

:::: exercise A different mix {#ex-6-2} ★★
Let the target show G with probability $3/5$ and B otherwise. What does the log estimate?
::: solution
B has weight $1/2$ and G has weight 3. The estimate is $(3/2+3)/10=9/20$. The single successful G visit contributes more than the three B saves combined.
```check
same((3*Rational(2,5)/Rational(4,5)+Rational(3,5)/Rational(1,5))/10,Rational(9,20))
```
:::
::::

:::: exercise Limit a weight {#ex-6-3} ★★★
Cap the equal-display policy’s weights at 2. Compute the new estimate and identify the lost contribution.
::: solution
B keeps $5/8$ and G drops from $5/2$ to 2. The result is $(15/8+2)/10=31/80$, lower by $1/20$. The exact cancellation for G in the expectation no longer holds.
```check
same((3*min(Rational(5,8),2)+min(Rational(5,2),2))/10,Rational(7,16)-Rational(1,20))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is a propensity here?
- [x] The logging policy’s probability of assigning the card in that context
- [ ] The card’s estimated chance of a save
- [ ] Its number of tags
> The assignment happens before the outcome.

? When does the support assumption fail?
- [ ] A displayed action receives no save.
- [ ] A sampled count differs from its expectation.
- [x] A target action has positive probability where the logger assigns it zero.
> A prohibited action cannot contribute a logged outcome in that context.

? What makes the G-only estimate fragile?
- [ ] All ten visits displayed G.
- [x] Only two visits receive nonzero weight.
- [ ] G is alphabetically last.
> Large weights concentrate influence on a few outcomes.
```
