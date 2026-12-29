---
title: What counts as a similar ride?
part: 1
minutes: 40
needs: Square roots, coordinates and Python lists
lead: Three cargo bikes return to the quay. Which two journeys would you ask a mechanic to compare? A change of units can reverse the answer.
goals:
  - Choose a unit of observation and two useful features
  - Calculate distances under two scaling rules
  - Freeze a representation for incoming rides
---

## Start with the comparison {#rows}

Quay Cycle Library lends cargo bikes to residents. Mechanics want a varied set of journeys to replay on a test stand. There are no agreed journey types to predict. **Unsupervised learning** looks for structure in observations without supplied target labels. Here the structure should help select replays. The data alone cannot tell us which differences matter to the mechanic.

Take one completed loan as a row. Use elapsed minutes and kilometres travelled, measured from checkout to return. Keep the loan ID for tracing records and leave it out of the feature vector. Include time stopped because the team wants to reproduce long waits under load. Another team studying motion could use moving minutes instead. A lost distance reading is missing data. Replacing it by zero invents a stationary loan.

| Loan | Minutes | Kilometres |
| --- | --- | --- |
| A | 20 | 3 |
| B | 21 | 5 |
| C | 30 | 3 |

## Specify the exchange rate {#scale}

For feature vector $x=(t,r)$ and positive scales $u,v$, use the Euclidean distance after dividing each column by its scale.

$$
d(x_i,x_j)=\sqrt{((t_i-t_j)/u)^2+((r_i-r_j)/v)^2}.
$$

With $u=v=1$, the distance from A to B is $\sqrt5$ and from A to C is 10. Agree that a ten-minute change and a one-kilometre change count equally. With $u=10,v=1$ the distances become $\sqrt{4.01}$ and 1. C is now closer. The units of each ratio cancel.

::: compute Find a neighbour and change units
```python
from math import dist

rides = {'A': (20, 3), 'B': (21, 5), 'C': (30, 3)}

def rank(rows, u, v):
    assert u > 0 and v > 0
    z = {key: (t / u, r / v) for key, (t, r) in rows.items()}
    return sorted((dist(z['A'], x), key) for key, x in z.items() if key != 'A')

seconds = {key: (60*t, r) for key, (t, r) in rides.items()}
for order in (rank(rides, 1, 1), rank(rides, 10, 1), rank(seconds, 600, 1)):
    print([(key, round(d, 3)) for d, key in order])
assert rank(rides, 10, 1) == rank(seconds, 600, 1)
```
```output
[('B', 2.236), ('C', 10.0)]
[('C', 1.0), ('B', 2.002)]
[('C', 1.0), ('B', 2.002)]
```
The last two lines agree because both the time and its scale were converted to seconds. The minimum uses the record ID to resolve exact ties. Such a tie still deserves a note in the replay list.
:::

## Learn scales from a reference sample {#freeze}

Without a physical exchange rate, try standard scores $z=(x-\mu)/s$ for each column. Estimate the mean and positive standard deviation on a declared reference period. State the divisor, here the reference count. Centring alone preserves pairwise distances. Division changes them. A constant column has zero spread, so remove it from the distance and monitor future changes separately. An extreme loan can inflate a spread and suppress a useful distinction.

Store the units, missing-data rule and fitted values. Apply the same transformation to next week's rides before comparing them with this week's. Recomputing a mean on a single incoming ride would put every such ride at the origin after centring.

## Exercises {#exercises}

:::: exercise A further return {#ex-1-1} ★
D takes 40 minutes and travels 4 km. Find its squared distance from A using the agreed scales. Does it displace C?
::: solution
The scaled differences are 2 and 1, so the square is 5. C's square is 1 and it stays closer.
```check
same(((40-20)/10)**2+(4-3)**2,5)
```
:::
::::

:::: exercise Find the switch {#ex-1-2} ★★
Hold $v=1$. At which positive $u$ do B and C tie relative to A? Which wins above it?
::: solution
Equate squares to obtain $1/u^2+4=100/u^2$, hence $u=\sqrt{99}/2$. Above this value the time penalty shrinks enough for C's exact distance reading match to prevail.
```check
same(1/(sqrt(99)/2)**2+4,100/(sqrt(99)/2)**2)
```
:::
::::

:::: exercise Duplicate a feature {#ex-1-3} ★★★
Another analyst adds metres alongside kilometres, dividing metres by 1,000. Derive the new distance and give two ways to retain the original weighting.
::: solution
The two distance columns agree numerically. The squared metric becomes $(\Delta t/10)^2+2(\Delta r)^2$. Remove one column or divide both scaled distance columns by $\sqrt2$. Otherwise a kilometre counts as much as $10\sqrt2$ minutes.
```check
same(2*(1/sqrt(2))**2,1)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which choice makes frequent borrowers contribute more rows?
- [ ] One average per borrower
- [x] One row per loan
- [ ] One median per borrower
> Repeated loans each enter the sample under the loan rule.

? What preserves all Euclidean distances?
- [ ] Divide only time by ten
- [ ] Drop the distance column
- [x] Subtract the same vector from every row
> A common translation cancels in each difference.

? A distance sensor failed. What should enter the audit log?
- [x] A missing reading and the treatment chosen
- [ ] A new true class
- [ ] A measured zero
> Failure gives no evidence of the actual distance.
```
