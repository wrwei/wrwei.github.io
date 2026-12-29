---
title: What survives a shared failure?
part: 3
minutes: 55
needs: Physical allocation and the referral path
lead: Two display units go dark together. A second screen shares a supply with the first. Compare the functions each alternative can still provide.
goals:
  - Separate full service from a degraded capability
  - Expose common dependencies in alternative paths
  - Find minimal sets of unavailable elements that defeat a claim
---

## Specify which outcome must survive {#claim}

A working booking link allows normal automated collection. When it fails, the kiosk can still point students to the help desk if the local timer, display and supply work. During a site outage even that route disappears. The lecturer now asks a separate question. Can an arriving student still find the staffed desk if any single element is unavailable? This wayfinding objective has no two-second timing claim and confers no authority to release a kit.

Assume the desk remains staffed and reachable. Here the letters name physical elements, separate from the earlier function labels. A route works exactly when all its elements work. The first route needs power P, kiosk K with its timer, and screen A. A separate sign controller B with its own screen shares P. A proposed printed direction S is fixed at the entrance and legible under ambient light. Its visibility must be tested.

## Remove one support at a time {#cuts}

A set of failures disables all routes if it intersects every route. It is a **minimal cut set** when removing any member from the failure set would restore at least one route. Minimal refers to inclusion. Some minimal sets can contain more failures than others.

::: compute Enumerate disabled routes in three designs
```python
from itertools import combinations

def cuts(routes):
    parts = sorted(set().union(*routes))
    found = []
    for size in range(1, len(parts)+1):
        for choice in combinations(parts, size):
            down = set(choice)
            if any(old <= down for old in found):
                continue
            if all(down & route for route in routes):
                found.append(down)
    return [''.join(sorted(group)) for group in found]

main = set('PKA')
shared = set('PB')
sign = {'S'}
for paths in [[main], [main, shared], [main, shared, sign]]:
    print(cuts(paths))
assert all(len(c) >= 2 for c in cuts([main, shared, sign]))
```
```output
['A', 'K', 'P']
['P', 'AB', 'BK']
['PS', 'ABS', 'BKS']
```
With two powered displays the single loss of P still disables both. A and B together also defeat them, as do K and B. The printed sign forces every cut to contain S as well. The search tests increasing sizes so every strict superset of an existing cut can be skipped.
:::

## Try to break the independence claim {#assumptions}

What if the only lighting for S also uses P? Replace its route with P and S. The single point of failure returns. What if every direction uses an obsolete room number? The physical drawing omits a shared information source. Assign ownership of sign updates, inspect a desk relocation and walk the route with first-time visitors. A path calculation establishes connectivity under its assumptions. It provides no frequency of failure or guarantee of comprehension.

Keep the direction claim distinct from the ability to complete collection. A sign can preserve the first while the clerk still lacks a current booking record. The degraded procedure should withhold release until booking and custody can be checked.

## Exercises {#exercises}

:::: exercise One failed screen {#ex-6-1} ★
In the two-powered-route design, A is unavailable and all other elements work. Which path survives?
::: solution nocheck
The second path uses P and B and has no dependence on A. It can still direct students to the desk.
:::
::::

:::: exercise A non-minimal cut {#ex-6-2} ★★
When the printed sign is absent, does loss of P and K form a minimal cut for the two powered routes?
::: solution
It disables both routes, but P alone already does that. Removing K from the failure set leaves both disabled, so the larger set is redundant.
```check
same(all('P' in route for route in ('PKA','PB')),True)
```
:::
::::

:::: exercise Make the desk part of the claim {#ex-6-3} ★★★
Extend the objective to reaching a staffed person. All three routes terminate at the same clerk H. How does the list of minimal cuts change?
::: solution
Add H to each route. Loss of H alone becomes a new minimal cut. All old cuts remain minimal because none contains H. No larger set containing H is minimal. A second staffed destination would require a new route and a fresh analysis.
```check
same(3+1,4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which single loss defeats both powered routes?
- [ ] A
- [ ] K
- [x] P
> Both rely on the same supply.

? What must a cut intersect?
- [x] Every route
- [ ] Only the shortest route
- [ ] Only expensive equipment
> Any completely untouched route would still work.

? Which claim needs evidence beyond route availability?
- [ ] Whether P belongs to the first path
- [x] Whether a visitor understands the sign
- [ ] Whether A and B have different labels
> Comprehension requires observation of actual use.
```
