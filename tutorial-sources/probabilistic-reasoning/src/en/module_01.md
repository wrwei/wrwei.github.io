---
title: What does an open umbrella tell us?
part: 1
minutes: 45
needs: Fractions, two-way tables and a Python function
lead: The fair opens in an hour. A volunteer sees an open umbrella at the gate. How much should that single observation change the chance of rain?
goals:
  - Distinguish the hidden state from a report
  - Build a joint distribution from two conditional probabilities and a prior
  - Update on a positive, negative or missing report
---

## Specify what could be true {#window}

The craft fair occupies a courtyard. The organiser works in a windowless hall. Fix one ten-minute interval. Let $R=1$ mean that rain falls in the courtyard during that interval. Let $U=1$ mean that a volunteer reports at least one open umbrella at the gate in the same interval. Zero means no rain or a completed check with no open umbrella, respectively. We will write $r$ for the event $R=1$ and $\bar r$ for $R=0$, and similarly for $u$.

Set the **prior** $P(r)=0.2$. When it rains the volunteer sees an open umbrella with probability $P(u\mid r)=0.8$. In a dry interval some visitors carry parasols, so $P(u\mid\bar r)=0.1$. These numbers define a fictional model. Our question concerns the current interval. A forecast for the next interval needs an extra assumption.

## Fill four cells before dividing {#mass}

Imagine 100 equally weighted tickets representing possible intervals. Put 20 in the rain row and split those 20 according to the umbrella report. Repeat for the 80 dry tickets. Each interior cell divided by 100 gives a **joint probability**. For instance $P(r,u)=P(r)P(u\mid r)=0.16$. This multiplication rule follows from the definition of conditional probability.

| State | Open umbrella | None seen | Total |
| --- | --- | --- | --- |
| Rain | 16 | 4 | 20 |
| Dry | 8 | 72 | 80 |
| Total | 24 | 76 | 100 |

Hearing “umbrella” leaves 24 compatible tickets. Of those, 16 have rain. The **posterior** is $P(r\mid u)=16/24=2/3$. The entry 0.8 used the row total 20 as its denominator. Reversing the question changes which tickets count.

## Turn Bayes’ rule into a function {#update}

For an observation $e$, write $a=P(e\mid r)$ and $b=P(e\mid\bar r)$. These likelihoods describe the same report under different states. Multiply each by its prior, then divide by the total mass of the report. With $p=P(r)$ this gives $P(r\mid e)=pa/(pa+(1-p)b)$ when the denominator is positive.

::: compute Replay three messages at the gate
```python
from fractions import Fraction as F

def update(p, a, b):
    wet, dry = p*a, (1-p)*b
    total = wet + dry
    if total == 0:
        raise ValueError("Impossible report")
    return total, wet/total

p = F(1, 5)
a, b = F(4, 5), F(1, 10)
for report, x, y in [("yes", a, b), ("no", 1-a, 1-b), ("skip", 1, 1)]:
    mass, posterior = update(p, x, y)
    print(report, mass, posterior)
assert update(p, a, b)[1] == F(2, 3)
```
```output
yes 6/25 2/3
no 19/25 1/19
skip 1 1/5
```
The first two lines print the probability of each report and the revised chance of rain. On the third line the organiser deliberately skips the check regardless of weather. The weights of one leave the prior intact. If volunteers go silent more often in rain, silence itself supplies evidence and needs its own likelihoods.
:::

## How strong was the evidence? {#odds}

The ratio of rain mass to dry mass starts at $1/4$. The report multiplies it by $0.8/0.1=8$, giving odds of two to one. Eight is a likelihood ratio. With a different prior the same evidence can leave rain unlikely. Predict the effect of a lower prior, then check the arithmetic in Exercise 3.

## Exercises {#exercises}

:::: exercise Read the other column {#ex-1-1} ★
What is the chance of rain after a completed check with no umbrella?
::: solution
Four rainy tickets remain among 76. The result is $4/76=1/19$. The 72 other tickets explain why a negative report is informative.
```check
same(Rational(4,76),Rational(1,19))
```
:::
::::

:::: exercise Forget which message arrived {#ex-1-2} ★★
If a check always takes place, average the two possible posterior probabilities using their report probabilities. What do you recover?
::: solution
We recover the prior. The two columns partition all intervals, so $(24/100)(2/3)+(76/100)(1/19)=1/5$. Giving the reports equal weight would change the population.
```check
same(Rational(24,100)*2/3+Rational(76,100)/19,Rational(1,5))
```
:::
::::

:::: exercise Move the fair {#ex-1-3} ★★★
Another courtyard has prior $1/20$ with the same report likelihoods. Does an open umbrella make rain more likely than dry weather?
::: solution
Prior odds are one to nineteen. After multiplying by eight the odds are eight to nineteen, so the chance is $8/27$, below half.
```check
same(Rational(1,20)*8/(Rational(1,20)*8+Rational(19,20)),Rational(8,27))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which quantity is supplied by the rain row alone?
- [ ] $P(r\mid u)$
- [x] $P(u\mid r)$
- [ ] $P(u)$
> The row contains all rainy tickets and the number with umbrellas among them.

? Which pair of likelihoods leaves the prior unchanged?
- [x] 0.4 and 0.4
- [ ] 0.8 and 0.1
- [ ] 0 and 0
> A common positive multiplier cancels in normalisation.

? Both states give a message zero probability. What should the program do?
- [ ] Return zero rain probability.
- [ ] Return the prior.
- [x] Flag a conflict with the model.
> There are no compatible tickets from which to form a fraction.
```
