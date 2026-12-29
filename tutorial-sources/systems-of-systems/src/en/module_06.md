---
title: Which partner upgrades first?
part: 3
minutes: 55
needs: Identifiers from Module 2 and basic sets
lead: The ticket exchange plans a new message version. The theatre can upgrade its live reader tonight, but the fallback desk team cannot upgrade until Friday. Find a release order that preserves both routes.
goals:
  - Model compatibility as a relation between senders and receivers
  - Test intermediate states and a rollback
  - Define evidence for retiring an old version
---

## State what is still in circulation {#matrix}

Initially the exchange issues version 1. Valid old tickets can circulate until after the switch to version 2. Each reader accepts version 1 alone, both versions or version 2 alone. A version counts as accepted only after matching meaning and outcomes have been demonstrated on the cases in [Module 2](module_02_EN.html).

In ordinary operation a working live reader can cover a desk outage. Here the stronger release condition requires either route to be usable on its own. Let $V$ be the set of versions that may still be presented, $G$ those understood at the gate and $D$ those understood at the desk. Require $V\subseteq G\cap D$.

## Test every transition {#sequence}

::: compute Try every order of the three first changes
```python
from itertools import permutations

def trace(order):
    valid, gate, desk = {1}, {1}, {1}
    for step in order:
        if step == 'G': gate.add(2)
        if step == 'D': desk.add(2)
        if step == 'X': valid.add(2)
        if not valid <= (gate & desk):
            return "blocked at " + step
    return "ready"

for order in permutations('GDX'):
    print(''.join(order), trace(order))
```
```output
GDX ready
GXD blocked at X
DGX ready
DXG blocked at X
XGD blocked at X
XDG blocked at X
```
The first version 2 issue X must follow both reader upgrades. Their relative order is free under this model. The earliest feasible date depends on the slower owner. A coordinator can ask the exchange to stage its software earlier with issuance disabled. Installation and activation are distinct changes.
:::

## Reversing a release {#back}

Stopping new issues of version 2 after a defect does not recall tickets already sold. Keep both readers able to handle those tickets or arrange a tested exchange and notify holders. Before dropping version 1, the issuer must confirm the last valid date, any extensions and the treatment of offline copies. A quiet gate log alone cannot establish expiry.

## Exercises {#exercises}

:::: exercise Two orders {#ex-6-1} ★
How many of the six orders pass all intermediate checks?
::: solution
Two, GDX and DGX. Both make X last.
```check
same(2*1,2)
```
:::
::::

:::: exercise Lose the desk {#ex-6-2} ★★
What does GXD violate even if every live gate test passes?
::: solution nocheck
After X a holder of version 2 could arrive while the gate is down and the desk still accepts only version 1.
:::
::::

:::: exercise Change the rule {#ex-6-3} ★★★
Suppose either reader may accept any given ticket and both are guaranteed available. Which weaker relation captures that promise?
::: solution nocheck
$V\subseteq G\cup D$. It permits readers to specialise. It cannot establish survival of either individual outage.
:::
::::

## Check yourself {#quiz}

```quiz
? What belongs in the set of circulating versions?
- [x] Every version a valid holder may present
- [ ] Only the latest software installed
- [ ] Only versions seen yesterday
> Outstanding tickets survive a release.

? What can be done before Friday here?
- [ ] Remove all old support
- [ ] Issue version 2 immediately
- [x] Upgrade the live reader while keeping old support
> Preparation can precede activation.

? Which evidence supports retirement?
- [ ] One quiet day
- [x] A checked expiry record covering extensions
- [ ] A successful test of version 2 alone
> Retirement requires accounting for outstanding commitments.
```
