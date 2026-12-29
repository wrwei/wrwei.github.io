---
title: When can two reports be multiplied?
part: 1
minutes: 55
needs: The four cells and update rule from Module 1
lead: The volunteer sees umbrellas and a microphone picks up tapping on the roof. Two clues share the same weather. A forwarded copy of one clue would share much more.
goals:
  - State a conditional independence assumption in words and symbols
  - Factor a joint distribution using a directed acyclic graph
  - Test a second update against a duplicate report
---

## Draw the fork {#graph}

A microphone inside the hall reports tapping during the same ten minutes. Let $D=1$ denote a detection and $d$ the corresponding event. Assume $P(d\mid r)=0.75$ and $P(d\mid\bar r)=0.25$. Birds sometimes land on the roof. How often would both reports arrive? The separate rates alone do not answer that question.

Start with the fork $U\leftarrow R\rightarrow D$. A **Bayesian network** consists of a directed acyclic graph and a table for each node giving its distribution conditional on its parents. At a root the table gives a prior. For a complete assignment, multiply one entry from each table. The graph says which terms we need.

| Node | Parents | Chance of one |
| --- | --- | --- |
| $R$ | None | 0.2 |
| $U$ | $R$ | 0.1 if dry, 0.8 if rainy |
| $D$ | $R$ | 0.25 if dry, 0.75 if rainy |

## Where the assumption enters {#factor}

The chain rule gives $P(R,U,D)=P(R)P(U\mid R)P(D\mid R,U)$, using capitals for the whole tables. The fork imposes **conditional independence** $U\perp D\mid R$. Once the rain state is given, learning the umbrella report makes no further difference to the tapping probabilities. This must hold in both weather states, for either report with positive conditional probability.

Replace the last factor by $P(D\mid R)$. The model now takes five free numbers instead of the seven required for eight unrestricted joint cells summing to one. For the two positive reports the rainy contribution is $0.2(0.8)(0.75)=0.12$. The dry contribution is $0.8(0.1)(0.25)=0.02$. Normalising gives $P(r\mid u,d)=6/7$.

## Hide the common parent {#sum}

::: compute Enumerate the eight assignments
```python
from fractions import Fraction as F
from itertools import product

rain = F(1, 5)
umbrella = [F(1, 10), F(4, 5)]
tapping = [F(1, 4), F(3, 4)]

def cell(p, value):
    return p if value else 1-p

joint = {}
for r, u, d in product((0, 1), repeat=3):
    joint[r, u, d] = (cell(rain, r) * cell(umbrella[r], u)
                     * cell(tapping[r], d))
assert sum(joint.values()) == 1

pu = sum(p for (r, u, d), p in joint.items() if u)
pd = sum(p for (r, u, d), p in joint.items() if d)
both = joint[0, 1, 1] + joint[1, 1, 1]
print(pu, pd, both, pu*pd)
print(both/pu, joint[1, 1, 1]/both)
assert both != pu*pd
```
```output
6/25 7/20 7/50 21/250
7/12 6/7
```
Summing over rain gives $P(u,d)=0.14$. Multiplying the marginal rates would give $0.24(0.35)=0.084$. Before hearing from the gate, tapping has probability 0.35. After hearing about umbrellas it has probability $7/12$. The report changes our mix of rainy and dry intervals, so the two observations are dependent when we leave weather unknown.
:::

## Trace the source before updating again {#source}

Suppose a dashboard copies the volunteer’s message exactly into a second field $C$. Draw $U\rightarrow C$. Once $u$ is known, a matching copy has probability one under either weather state. The posterior stays at $2/3$. Treating the copy as an independent second umbrella check would inflate it to $16/17$.

Even distinct devices can share an omitted influence. If rain intensity affects both umbrella use and tapping, merely knowing that it rained may leave dependence. Compare joint and marginal report frequencies **within** each weather group. Consider adding intensity as a parent or specifying a joint report table if the products are implausible.

## Exercises {#exercises}

:::: exercise One rainy cell {#ex-2-1} ★
Find the joint mass of rain, no umbrella and tapping.
::: solution
The no-umbrella entry in the rain row is 0.2. Multiply along the fork to get $0.2(0.2)(0.75)=0.03$.
```check
same(Rational(1,5)*Rational(1,5)*Rational(3,4),Rational(3,100))
```
:::
::::

:::: exercise Conflicting clues {#ex-2-2} ★★
An umbrella is seen but the microphone detects nothing. What is $P(r\mid u,\bar d)$?
::: solution
Rain contributes 0.04 and dry weather contributes 0.06. The posterior is $4/(4+6)=0.4$. The silent microphone reduces the umbrella update but rain remains more likely than it was initially.
```check
same(Rational(2*8*1,2*8*1+8*1*3),Rational(2,5))
```
:::
::::

:::: exercise Keep each rate and change the overlap {#ex-2-3} ★★★
Suppose the joint positive rate within rainy intervals is 0.65 and within dry intervals is 0.05. Keep the separate report rates. Are these tables possible, and what is the revised posterior for both positives?
::: solution
In the order both, umbrella only, tapping only, neither, the rainy row is $(0.65,0.15,0.10,0.10)$ and the dry row is $(0.05,0.05,0.20,0.70)$. Both are valid. The new posterior is $0.13/(0.13+0.04)=13/17$. The separate rates did not force the fork.
```check
same(Rational(2*65,2*65+8*5),Rational(13,17))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which equality follows from this fork?
- [ ] $P(d\mid u)=P(d)$
- [ ] $P(r\mid u)=P(r)$
- [x] $P(d\mid r,u)=P(d\mid r)$
> Knowing the common parent blocks this path between observations.

? What is the denominator for the rain posterior with two positive reports?
- [ ] 0.12
- [x] 0.14
- [ ] 0.084
> Add the two contributions compatible with both reports.

? What likelihood ratio does a matching exact copy add once the original is known?
- [x] 1
- [ ] 8
- [ ] 0
> The copy is certain in either state given the original.
```
