---
title: Project — sign a conditional recommendation
part: 3
minutes: 80
needs: Feasibility, value curves and scenarios from Modules 1–6
lead: Take the print room decision to review. Specify exactly when a competing design would be preferable and who should reopen the order.
goals:
  - Integrate a cost distribution with access preferences
  - Check a rectangular uncertainty range
  - Produce a reproducible decision record
---

## Reopen the scales {#project}

Submit a one-page order recommendation with the feasibility log and a reproducible calculation. Keep the original test day. Assume every offered hour works for all pack sizes. Use the ordinary and busy costs from Module 5, including D at 36 and 42. The pilot is unavailable before the deadline. Costs now exceed the old anchor of 40.

Suppose the panel now awards 20 points to the access swing and 80 to a cost reduction from 55 to 30. It agrees to average the resulting scores across states. With access value $a$ unchanged, use

$$
V=w a+(1-w)\frac{55-K}{25}.
$$

Because this is affine in cost, we can substitute expected cost directly. With a kinked cost curve, evaluate each state first. At $p=0.4,w=0.2$, C scores $0.13+0.8(17.6/25)=0.6932$. B scores 0.68. D loses to C on both measures in both states.

## Test the corners {#corners}

The planner gives $0.3\le p\le0.5$. The panel accepts $0.18\le w\le0.22$. At any fixed weight each pairwise difference is linear in probability. Its two endpoint values are each linear in weight. Thus every interior difference lies between the smallest and largest corner differences. Check for a single winner at all four corners.

::: compute Audit the margin over the runner-up
```python
from itertools import product

cases = {'A': (0,30,54), 'B': (1,40,40),
         'C': (.65,35,41), 'D': (.325,36,42)}
for p,w in [(0.4,0.2), *product([.3,.5],[.18,.22])]:
    scores = {}
    for name,(access,low,high) in cases.items():
        expected = low + p*(high-low)
        assert 30 <= low <= high <= 55
        scores[name] = w*access + (1-w)*(55-expected)/25
    assert scores['C'] > max(scores['A'], scores['D'])
    first, second = sorted(scores, key=scores.get, reverse=True)[:2]
    gap = scores[first] - scores[second]
    print(p, w, first, second, f'{gap:.4f}')
```
```output
0.4 0.2 C B 0.0132
0.3 0.18 C B 0.0420
0.3 0.22 C B 0.0228
0.5 0.18 C B 0.0026
0.5 0.22 B C 0.0146
```
The lead switches. At the agreed central weight, C’s advantage over B is $0.8(5-6p)/25-0.07$, which vanishes at $p=0.46875$. To advise a panel that changes its weight, set the full difference $(1-w)(5-6p)/25-0.35w$ to zero. This gives $p^*(w)=(5-8.75w/(1-w))/6$. C beats B below this probability and B beats C above it, within the stated box. A trails C at every corner. The smallest C over A gap occurs at $p=0.3,w=0.18$ and equals $0.18(0.65)+0.82(0.4)/25=0.13012$.
:::

## Hand over a decision {#record}

A defensible note recommends C at the central inputs, with the planner to update the busy probability before signature. If the weight changes, recalculate the crossing and verify the inputs are still in range. Above the applicable crossing, choose B. At a tie report both. Attach dated cost sources, the panel’s anchors, rejected designs and a check that large packs really are available after hours. Repeat with the restricted service in [Exercise 3 of Module 3](module_03_EN.html#ex-3-3). Report which claim depends on that field check.

## Exercises {#exercises}

:::: exercise Recover A’s score {#ex-7-1} ★
What is A’s central score?
::: solution
Expected cost is 39.6 and access value is zero. The remaining contribution is $0.8(55-39.6)/25=0.4928$.
```check
near(.8*(55-39.6)/25,.4928,1e-9)
```
:::
::::

:::: exercise Verify the switch {#ex-7-2} ★★
At $p=0.5$, which design wins for $w=0.2$?
::: solution
C costs 38 on average and scores 0.674. B remains at 0.68. A falls further as demand risk increases and D is dominated. Choose B.
```check
near(.2*.65+.8*(55-38)/25,.674,1e-9)
```
:::
::::

:::: exercise Check the recommendation against field evidence {#ex-7-3} ★★★
Only C has a restricted large-pack desk. Its revised access value is 0.52. At the central inputs, how much lower must its expected cost be to tie B?
::: solution
C now scores $0.6932-0.2(0.65-0.52)=0.6672$. Each unit saved adds 0.032. The 0.0128 gap requires a reduction of 0.4, from 37.4 to 37.0. Without this saving B leads.
```check
near((.68-.6672)/.032,.4,1e-9)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why can we score the mean cost here?
- [ ] The states are equally likely.
- [x] The value function is affine in cost.
- [ ] Costs are certain.
> Averaging commutes with this function.

? What do different corner winners establish?
- [x] No single strict winner spans the box.
- [ ] All designs tie.
- [ ] The input bounds are wrong.
> Those corners are themselves allowed inputs.

? What would require a new screening step?
- [ ] A new spreadsheet colour
- [ ] A different report font
- [x] A higher minimum daily throughput
> A hard requirement can remove an otherwise attractive design.
```
