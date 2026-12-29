---
title: Project — bid for a gallery upgrade
part: 3
minutes: 80
needs: Parallel reliability, repair distributions, cycle means and uncertainty
lead: The curator can buy a second renderer, a faster recovery kit or both. Decide which promises the gallery could defend and where another trial matters most.
goals:
  - Evaluate three distinct service targets
  - Screen affordable designs under two common-cause scenarios
  - Write a conditional recommendation and a data plan
---

## Read the bid conditions {#brief}

The fictional gallery has three credits. Another renderer costs two. A kit costs one. The curator wants at least 0.975 reliability for a fresh one-hour show, at least 0.99 long-run time availability during continuous opening, and at least four of five recorded restoration drills completed within ten minutes. Apply all three rules separately. The last rule scores these drills only.

| Input | Base | Alternative |
| --- | --- | --- |
| Mission display success | 0.99 | Unchanged |
| Local failure given a good file | 0.04 | Two conditionally independent copies, seamless selection |
| File failure per show | 0.01 | Stress case 0.02 |
| Mean up hours in continuous trials | 15 | 24 with two copies |
| Restoration minutes | 8, 9, 30, 13, 22 | 6, 7, 10, 9, 18 with kit |

Assume display success is independent of the file and the renderers, as in [Module 3](module_03_EN.html#blocks). Use mission probabilities as scenario inputs. Use a separate cycle model fitted to continuous trials, where shows are not reset every hour. Treat drill averages as provisional mean downtimes for either architecture. This assumes the kit affects only recovery and that maintaining two copies adds no extra downtime. Challenge both assumptions in the report.

## Check every design {#screen}

::: compute Print cost, reliability, availability, drill count and decision
```python
from itertools import product
from statistics import mean

def evaluate(c, copies, kit):
    cost = 2*(copies-1) + int(kit)
    reliability = 0.99*(1-c)*(1-0.04**copies)
    up = {1: 15, 2: 24}[copies]
    drills = [6, 7, 10, 9, 18] if kit else [8, 9, 30, 13, 22]
    down = mean(drills)/60
    availability = up/(up+down)
    quick = sum(d <= 10 for d in drills)
    ok = (cost <= 3 and reliability >= 0.975
          and availability >= 0.99 and quick >= 4)
    return cost, reliability, availability, quick, ok

for c in [0.01, 0.02]:
    for n, kit in product((1, 2), (False, True)):
        cost, r, a, quick, ok = evaluate(c, n, kit)
        print(c, cost, round(r, 6), round(a, 6), quick, ok)
assert [c for c in [0.01, 0.02] if evaluate(c, 2, True)[-1]] == [0.01]
```
```output
0.01 0 0.940896 0.982104 2 False
0.01 1 0.940896 0.989011 4 False
0.01 2 0.978532 0.988739 2 False
0.01 3 0.978532 0.993103 4 True
0.02 0 0.931392 0.982104 2 False
0.02 1 0.931392 0.989011 4 False
0.02 2 0.968648 0.988739 2 False
0.02 3 0.968648 0.993103 4 False
```
Cost three is the only passing base design. Its predicted availability uses ten minutes down per 24 up hours. Without the kit, 16.4 minutes down gives less than 0.99 even with two copies. In the stress case the file and display ceiling is $0.99(0.98)=0.9702$. No number of renderers can deliver 0.975 under those assumptions.
:::

## Defend a conditional decision {#deliver}

Submit both decision tables with units and unrounded comparisons. Recommend a two-copy kit trial only if the base inputs are credible. If the curator demands success in both scenarios, document the gap. Keep the continuous trial inputs fixed in this sensitivity exercise. A file problem affecting continuous use would also require refitting the up times.

Starting from the full bid, reduce changeover success to 0.90. Separately add one minute of restoration logging per drill. Identify which target each change puts at risk. Plan an independent file sample, instrumented changeovers and timed two-copy repairs. Distinguish a scenario calculation from a guarantee about the next show.

## Exercises {#exercises}

:::: exercise A missing minute {#ex-7-1} ★
Add one minute to every kit drill. How many meet ten minutes?
::: solution
The times become 7, 8, 11, 10 and 19. Only three pass, so even the full bid misses the drill requirement. If logging delays restoration, mean downtime rises to 11 minutes and time availability becomes $24/(24+11/60)\approx0.99242$, still above 0.99. Logging after service resumes would fall outside this clock.
```check
same(sum(d+1 <= 10 for d in [6,7,10,9,18]),3)
rounds(24/(24+Rational(11,60)), '0.99242')
```
:::
::::

:::: exercise File limit {#ex-7-2} ★★
For two perfect-changeover copies, find the greatest allowed file failure probability.
::: solution
Solve $0.99(1-c)(1-0.04^2)\ge0.975$. This gives $c\le1-0.975/(0.99(1-0.04^2))$. The bound is approximately 0.01357323. If specifying a maximum in steps of 0.0001, use 0.0135. Rounding up to 0.0136 would permit a reliability of 0.9749735424, below target. The base and stress assumptions lie on opposite sides.
```check
limit_c = 1-Rational(975,1000)/(Rational(99,100)*(1-Rational(4,100)**2))
rounds(limit_c, '0.01357323')
holds(Rational(135,10000) <= limit_c < Rational(136,10000))
rounds(Rational(99,100)*(1-Rational(136,10000))*(1-Rational(4,100)**2), '0.9749735424')
```
:::
::::

:::: exercise Imperfect transfer {#ex-7-3} ★★★
With base file probability and original drills, would changeover success 0.90 suffice given local primary failure and backup survival?
::: solution
Use $0.99^2(0.96+0.04(0.96)(0.90))\approx0.9748$. The reliability target is missed even if the cycle inputs still hold. Rounding to three decimals before comparing would conceal the miss.
```check
rounds(0.99**2*(0.96+0.04*0.96*0.90),'0.9748')
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which design meets all base screens?
- [ ] Kit only
- [ ] Second renderer only
- [x] Both purchases
> Each purchase addresses a different shortfall.

? What caps stress-case reliability?
- [x] File and display survival
- [ ] Kit price
- [ ] Mean downtime
> Every successful path needs both shared functions.

? Which data challenge equal repair times across designs?
- [ ] File names
- [x] Timed repairs on both architectures
- [ ] Only show durations
> Compare the complete restoration task under both designs.
```
