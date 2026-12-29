---
title: How many spares should the depot hold?
part: 2
minutes: 55
needs: Discrete probabilities and weighted sums
lead: Two spare headphones cover average demand during a delivery delay. The depot still runs out in some weeks. Decide which shortage measure should guide the order.
goals:
  - Build a distribution of demand during lead time
  - Separate a stockout probability from the number of units short
  - Compare an extra spare with the loss it avoids
---

## Name the period at risk {#protection}

A shipment arrives every Monday before opening. Restore the shelf to $s$ spares. Each request consumes one spare. During the week there are no returns or emergency shipments. At the next delivery, unmet requests are handled separately before the shelf is restored. The exercise covers a single replenishment interval. A system with overlapping orders needs a record of stock in transit.

Assume weekly demand $D$ takes values 0, 1, 2, 3 and 4 with probabilities proportional to 1, 2, 4, 2 and 1. The mean is two. Demand equal to stock leaves an empty shelf but every request is filled. Define a shortage as $D>s$.

## Which promise are we making? {#measures}

**Cycle service** is $P(D\le s)$. Expected unfilled demand is the weighted average of $(D-s)^+=\max(0,D-s)$. The long-run fraction of requests filled in repeated independent weeks is $1-E[(D-s)^+]/E[D]$ for positive mean demand. It gives a busy week more weight than a quiet one.

::: compute Compare all stock levels in tenths of a week’s cost
```python
from fractions import Fraction

weights = [1,2,4,2,1]
total = sum(weights)
requests = sum(i*w for i,w in enumerate(weights))
def short(s):
    return sum(max(0,i-s)*w for i,w in enumerate(weights))

for s in range(5):
    service = Fraction(sum(weights[:s+1]),total)
    fill = Fraction(requests-short(s),requests)
    cost10 = total*s + 5*short(s)
    print(s, service, fill, cost10)
assert short(2) == 4
```
```output
0 1/10 0 100
1 3/10 9/20 65
2 7/10 4/5 40
3 9/10 19/20 35
4 1 1 40
```
Holding one spare for the week costs one unit per position reserved, whether or not used. Each unfilled request costs five units. At $s=2$, seven weeks in ten are fully covered in this distribution, but 16 of 20 weighted requests are filled. The cost is $2+5(0.4)=4$ units. At $s=3$ it falls to 3.5.
:::

::: widget name=spare-tail
Start at two spares. When does one extra spare pay for itself? Change the cost of a shortage and see how the preferred stock moves.
:::

## What does one more spare buy? {#margin}

At a penalty of ten, the last spare costs one unit and saves one unit on average. Three and four tie at four cost units. The chart reports the smaller stock, but only four guarantees full coverage of all five demand levels in this model.

Moving from $s$ to $s+1$ saves exactly one shortage in weeks when $D>s$ and none otherwise. If the penalty per shortage is $p$, expected saving before paying for the spare is $pP(D>s)$. A longer lead time would change the distribution. Re-estimate it before using the same shelf target.

## Exercises {#exercises}

:::: exercise An empty shelf {#ex-3-1} ★
With two spares, what is the probability that the shelf ends empty?
::: solution
Demand of two or more empties it, with probability $7/10$. Only demand above two creates a shortage, with probability $3/10$.
```check
same(4+2+1,7)
```
:::
::::

:::: exercise Value the fourth spare {#ex-3-2} ★★
At penalty five, should we increase from three to four?
::: solution nocheck
Expected saving is $5(0.1)=0.5$, below the one-unit holding cost. A hard service requirement could override this comparison.
:::
::::

:::: exercise Censored demand {#ex-3-3} ★★★
The log lists issues only and the shelf holds two. Can we recover the separate frequencies of three and four requests?
::: solution nocheck
Both appear as two issues, just like demand of two. Count unfilled requests at the desk or sample demand during periods with sufficient stock.
:::
::::

## Check yourself {#quiz}

```quiz
? Which event counts as a shortage here?
- [x] Demand exceeds stock.
- [ ] Demand equals stock.
- [ ] A new week starts.
> An empty shelf alone is inconclusive.

? What is the mean weekly demand?
- [ ] 3
- [ ] 4
- [x] 2
> The distribution is symmetric around two.

? Why might a longer lead time matter?
- [ ] Each spare automatically costs less.
- [x] More requests may arrive before supply.
- [ ] The demand distribution must stay unchanged.
> The exposure interval has changed.
```
