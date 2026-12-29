---
title: Is the timetable pilot worth running?
part: 3
minutes: 55
needs: The cost scenarios and perfect information bound from Module 5
lead: A pilot flags most busy terms but sometimes raises a false alarm. Work out which orders would change before commissioning it.
goals:
  - Distinguish likelihood from posterior probability
  - Choose an action for each observation
  - Deduct the cost of collecting evidence
---

## Read the tree in time order {#tree}

First choose whether to commission a pilot. If commissioned, observe an alert or silence before ordering. Only after the order do we learn which timetable applies. Use the cost-only objective and $P(H)=0.4$. Assume $P(+\mid H)=3/4$ and $P(+\mid L)=1/6$ for an alert. These conditional rates are teaching assumptions. A pilot affecting enrolment would also change the underlying demand model.

Out of 100 equivalent cases, expect 30 busy alerts and 10 ordinary alerts. An alert therefore gives $P(H\mid +)=30/40=0.75$. Silence leaves 10 busy and 50 ordinary cases, giving $P(H\mid -)=10/60=1/6$. The apparent equality between detection rate and busy probability after an alert happens only because of these inputs.

## Fold back the branches {#policy}

At an alert, C costs $35+6(0.75)=39.5$ in expectation, slightly below B. Under silence, A costs $30+24/6=34$ and wins. The following calculation multiplies costs directly by joint probabilities. Within each branch all options would share the same positive denominator.

::: compute Evaluate the contingent order
```python
cost = {'A': (30,54), 'B': (40,40), 'C': (35,41)}
branches = {'+': (10,30), '-': (50,10)}
ordinary, busy = map(sum, zip(*branches.values()))
n = ordinary + busy
fixed = min(ordinary*a + busy*b for a,b in cost.values())
total = 0
for signal, (low, high) in branches.items():
    assert min(low, high) >= 0 and low + high > 0
    weighted = {k: low*a + high*b for k,(a,b) in cost.items()}
    choice = min(weighted, key=weighted.get)
    total += weighted[choice]
    print(signal, choice, weighted[choice]/(low+high))
assert total <= fixed
print(total/n, (fixed-total)/n)
```
```output
+ C 39.5
- A 34.0
36.2 1.2
```
The code first sums the two branches by state to recover 60 ordinary and 40 busy cases. The fixed order must use one design for all of them. The pilot can choose separately after each signal, so before fees it can always do at least as well by ignoring the signal if necessary. The best policy costs 36.2 before paying for the pilot. Relative to ordering C immediately, the expected value of sample information is 1.2. It lies below the 3.4 bound as required.
:::

## Include the delay {#delay}

If the pilot costs 0.8 and holding the supplier slot costs 0.6, its net expected saving is $1.2-0.8-0.6=-0.2$. Decline it under these terms. A cheaper pilot with different detection rates needs a new tree.

## Exercises {#exercises}

:::: exercise Silence {#ex-6-1} ★
What fraction of cases receive no alert?
::: solution
The two silent branches contain $50+10=60$ of 100 cases.
```check
same(50+10,60)
```
:::
::::

:::: exercise New prior {#ex-6-2} ★★
Suppose only 20% are busy, with the same conditional rates. What is the busy probability after an alert?
::: solution
Busy alerts have mass $0.2(3/4)=0.15$ and ordinary alerts have mass $0.8/6$. Normalising gives $9/17$, about 53%.
```check
same(Rational(3,20)/(Rational(3,20)+Rational(4,30)),Rational(9,17))
```
:::
::::

:::: exercise Lose an option {#ex-6-3} ★★★
At the original prior, waiting for the pilot rules out A, but B and C remain available. Revalue the information before fees.
::: solution
C still beats B on alert. In silence C costs 36 against 40. Choosing C on both branches gives 37.4 overall, the same as ordering now. Losing the ability to switch to A removes all expected gain.
```check
near(.4*39.5+.6*36,37.4,1e-9)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What can the order depend on?
- [ ] The future state directly
- [x] The observed signal
- [ ] Unobserved errors
> The pilot reports before ordering.

? Which is the best order on alert here?
- [x] C
- [ ] B
- [ ] A
> 39.5 is below 40 and 48.

? What is the break-even all-in pilot fee?
- [ ] 3.4
- [ ] 36.2
- [x] 1.2
> The gross expected saving is the fee ceiling.
```
