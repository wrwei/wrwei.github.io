---
title: Plan for both answers to a question
part: 3
minutes: 60
needs: Action preconditions, set intersection and minimum costs
lead: The right slide is in a red or blue drawer. Opening the wrong one jams the tray. Decide when paying to look is worth more than a fixed loading sequence.
goals:
  - Represent uncertainty by a set of possible worlds
  - Branch only on available observations
  - Optimise the worst-case cost of a contingent plan
---

## What is known at the arch? {#belief}

The projector is wound and the tray empty. Replace the known slide from Module 5 with two possibilities. Exactly one drawer holds the correct slide and it stays there until loaded. The two worlds R and B look identical from the cart. In this lesson the letters refer to colours. We consider only loading at A.

| Action | Duration in minutes | Result |
| --- | --- | --- |
| Red | 1 | Loads in R, jams in B |
| Blue | 2 | Loads in B, jams in R |
| Feeder | 4 | Loads in either world |
| Scan | 1 | Reports the correct colour without loading |

A jam prevents completion. No probabilities are supplied. A **belief state** $K$ is the nonempty set of worlds consistent with the observations so far. Initially $K=\{R,B\}$. If a scan reports red, intersect with the set of worlds yielding red, leaving $\{R\}$. This update works because scanning does not move the slide. If an action changes the world, first predict its possible successor worlds and then filter by what was observed.

## Choose at an OR node, cover every AND branch {#branches}

The cart chooses one action at an **OR** node. At an **AND** branch the plan needs a continuation for every possible observation. For a strong plan, every allowed outcome must reach the goal in finitely many steps. In a finite acyclic decision tree, use zero cost at success, infinity for an unrecoverable jam and work backwards. For each applicable action with cost $c(a)$ independent of the hidden world and possible observations $O(K,a)$ giving new beliefs $K_{a,o}$,

$$
V(K)=\min_a\left[c(a)+\max_{o\in O(K,a)}V(K_{a,o})\right].
$$

Include status such as jammed or loaded in the worlds when applying this general rule. A scan is useful at most once here. An identical repeat would add positive cost without distinguishing any new worlds.

Work out one backup. With red known, opening red costs one, opening blue fails and the feeder costs four. The best continuation therefore costs one. With blue known it costs two. A plan that scans first costs $1+\max(1,2)=3$ in the worst case. The two continuations are alternatives, so their times do not add.

::: compute Compare a fixed choice with an observation policy
```python
from math import inf

worlds = {'R','B'}
durations = {'red':1, 'blue':2, 'feeder':4}

def best_load(possible):
    candidates = []
    for action, minutes in durations.items():
        def cost(world):
            if action == 'feeder' or {'red':'R', 'blue':'B'}[action] == world:
                return minutes
            return inf
        candidates.append((max(cost(w) for w in possible), action))
    return min(candidates)

fixed = best_load(worlds)
branches = {}
for colour in sorted(worlds):
    after = {w for w in worlds if w == colour}
    branches[colour] = best_load(after)
print(fixed)
print(branches)
for scan in [1,2,3]:
    contingent = scan + max(cost for cost,_ in branches.values())
    print(scan, contingent, min(fixed[0], contingent))
assert fixed == (4, 'feeder')
```
```output
(4, 'feeder')
{'B': (2, 'blue'), 'R': (1, 'red')}
1 3 3
2 4 4
3 5 4
```
Before observing the colour, a single drawer choice has infinite worst-case cost. The best fixed choice is the feeder. With a one-minute scan, follow red by opening red and blue by opening blue. The worst branch takes three minutes. A scan taking two minutes ties the feeder.
:::

## Respect the order of information {#order}

Minimising separately in each world and taking the worse of the two answers gives two minutes. That calculation grants the operator the drawer colour before acting. Without a scan the two histories are indistinguishable, so the first action must be the same. With probabilities and a different objective, the backup calculation may instead take a weighted average. Compare [value functions in reinforcement learning](../rl/module_02_EN.html).

## Exercises {#exercises}

:::: exercise Read a report {#ex-6-1} ★
The scan says blue. What remains possible and what is the cheapest next action?
::: solution nocheck
Only $\{B\}$ remains. The blue drawer takes two minutes and the feeder takes four. Opening red would jam the tray.
:::
::::

:::: exercise Different objectives {#ex-6-2} ★★
Suppose red occurs with probability 0.8. Find both the mean and worst loading time for the policy with a one-minute scan.
::: solution
The branches cost two and three minutes. The mean is $0.8(2)+0.2(3)=2.2$. The worst remains three because blue is possible.
```check
near(.8*2+.2*3,2.2,1e-9)
```
:::
::::

:::: exercise An unreliable report {#ex-6-3} ★★★
Any finite sequence of colour reports can now occur in either world. No other observations are available. Can a strong plan still beat the four-minute feeder?
::: solution nocheck
After either report both worlds remain possible. Even a long sequence of reports cannot rule out either world. Opening either drawer could jam. Feeding immediately costs four and avoids paying for an uninformative scan.
:::
::::

## Check yourself {#quiz}

```quiz
? What does a belief state contain here?
- [ ] The most likely world alone
- [x] All worlds consistent with observations
- [ ] A list of unsuccessful actions
> No probability ranking is needed for this representation.

? Who chooses the colour reported by an accurate scan?
- [ ] The planner at an OR node
- [ ] The cheapest successor
- [x] The actual hidden placement
> The plan has to cover both possible reports.

? Why does a two-minute scan tie the feeder?
- [x] The blue branch takes four minutes including the scan.
- [ ] Both branches take four minutes.
- [ ] The drawer costs are averaged.
> The slower branch determines the worst case.
```
