---
title: How much is another hour worth?
part: 2
minutes: 50
needs: Present cost from Module 2 and straight-line interpolation
lead: The first evening hours serve students leaving class. Later hours reach fewer people. Turn that judgement into a testable preference model.
goals:
  - Fix value anchors before scoring
  - Elicit a swing weight
  - Test whether an additive model fits
---

## Draw the access curve {#curve}

Assume every service starts at the same hour and all packs are available throughout. In a workshop, ask the student panel to place 14 hours between a 10-hour reference and an 18-hour target. They judge the first four extra hours worth 65% of the whole improvement. This is a preference judgement. It need not equal the fraction of visits in those hours.

Join $(10,0),(14,0.65),(18,1)$ by straight lines. For 12 hours the access value $a$ is 0.325. Each later hour beyond 14 adds only $0.35/4$. For present cost $K$ use a separate scale $c=(40-K)/10$ over 30 to 40. Zero means the least preferred anchor. A score of zero can still describe a feasible design. The panel treats throughput and area as constraints only. Once a design passes, spare capacity earns no extra points in this model.

## Compare full improvements {#swing}

Begin at 10 hours and cost 40. Give 100 points to extending to 18 hours alone. Suppose the joint panel assigns 100 points to saving 10 alone. Divide by the total to get access weight $w=0.5$ and cost weight $1-w$. Ask this question again whenever the endpoints change.

::: compute Keep each contribution visible
```python
def access(hours):
    assert 10 <= hours <= 18
    if hours <= 14:
        return 0.65 * (hours - 10) / 4
    return 0.65 + 0.35 * (hours - 14) / 4

weights = (0.5, 0.5)
for name, hours, cost in [('A',10,30), ('B',18,40),
                          ('C',14,35), ('D',12,36)]:
    assert 30 <= cost <= 40
    x = weights[0] * access(hours)
    y = weights[1] * (40 - cost) / 10
    print(name, x, y, round(x + y, 4))
```
```output
A 0.0 0.5 0.5
B 0.5 0.0 0.5
C 0.325 0.25 0.575
D 0.1625 0.2 0.3625
```
For C, $V=wa+(1-w)c=0.325+0.25=0.575$. A and B tie because the panel values their two full swings equally.
:::

## Test the trade {#independence}

The sum assumes a gain from 10 to 14 hours is worth the same score increment at costs 31 and 36. If crossing 35 crowds out a student service, ask again about cost near 35. If late access helps only when a clerk is present, score usable hours by pack type or elicit joint outcomes. Adding a second benefit called “evening convenience” from the same visits risks counting them twice.

## Exercises {#exercises}

:::: exercise Interpolate {#ex-3-1} ★
Find the access value at 16 hours.
::: solution
Halfway along the second segment gives $0.65+0.35/2=0.825$.
```check
near(0.65+0.35/2,0.825,1e-9)
```
:::
::::

:::: exercise A different panel {#ex-3-2} ★★
Access gets 60 points to cost’s 90. Compare A and C.
::: solution
Access weight is $60/150=0.4$. C gets $0.4(0.65)+0.6(0.5)=0.56$. A gets 0.60 and leads.
```check
near(.4*.65+.6*.5,.56,1e-9)
```
:::
::::

:::: exercise Check the opening promise {#ex-3-3} ★★★
C serves large packs for only 10 hours. Standard packs account for 80% of users. If users have equal weight and share the curve, revise C’s score at equal criterion weights.
::: solution
Average the access values to get $0.8(0.65)+0.2(0)=0.52$. The total becomes 0.51. If each group has a minimum entitlement, check that before averaging.
```check
near((.8*.65+.5)/2,.51,1e-9)
```
:::
::::

## Check yourself {#quiz}

```quiz
? How much does one hour add from 14 to 15?
- [ ] 0.1625
- [ ] 0.35
- [x] 0.0875
> Divide the remaining value by four.

? What does a swing weight compare?
- [x] Specified changes between anchors
- [ ] Units of time and currency directly
- [ ] Criterion names alone
> The size of each change matters.

? A cost of 45 appears. What first?
- [ ] Clamp it to 40 automatically.
- [x] Revisit the range and weights.
- [ ] Keep the original score table.
> The elicited range ends at 40.
```
