---
title: Change a controlled configuration
part: 3
minutes: 60
needs: The day 9 status and package evidence
lead: Operations wants a route code on every exported record. The old bench report is genuine. Does it still support the proposed scanner?
goals:
  - Identify the items in a configuration baseline
  - Trace direct and indirect change impacts
  - Distinguish approval, implementation and closure
---

## Identify the starting point {#baseline}

A **configuration item** is a product or record controlled as a unit. The day 9 bench baseline links interface S1, build B1, bench procedure T1, input labels L1, depot importer I1 and report D1. Record exact revisions, storage locations, status and approving authority. The enclosure is pending and belongs in the later release list. A baseline states which versions are agreed together. It may include software, hardware and documents.

Change request CR7 proposes making a route code mandatory in S2. An older importer may reject the extra field. Ask operations to supply a compatible test importer and examples of missing, repeated and valid codes. Preserve D1 as evidence for its original configuration. It cannot establish compatibility of a new build B2.

## Follow the dependencies {#impact}

Each arrow in this impact map runs from an item to a user of that item. An interface change can affect both code and its test. Route evidence depends on the bench report and on fit. A change in the report therefore points forward to the route, without travelling backwards to the shell.

::: compute Find the review set, including indirect users
```python
uses = {'schema': ['build','procedure','importer'],
        'build': ['bench','guide'], 'procedure': ['bench'],
        'labels': ['bench'], 'importer': ['bench'],
        'shell': ['fit'], 'fit': ['route'], 'bench': ['route'],
        'route': ['release'], 'guide': ['release']}

def affected(item):
    seen = set()
    pending = [item]
    while pending:
        current = pending.pop()
        if current in seen:
            continue
        seen.add(current)
        pending.extend(uses.get(current, []))
    return sorted(seen)

print(affected('schema'))
print(affected('shell'))
```
```output
['bench', 'build', 'guide', 'importer', 'procedure', 'release', 'route', 'schema']
['fit', 'release', 'route', 'shell']
```
Reachability gives a review list. For each item decide whether to revise, repeat evidence or justify reuse. An absent edge can hide an impact. Check separately whether longer records threaten offline capacity, and add that measurement to the repeat plan.
:::

## Decide and record the change {#control}

The change owner logs the reason, urgency, affected baseline and options including deferral. The engineer estimates work, risk and rollback steps. The depot manager and technical lead assess interface compatibility, funding and the day 16 commitment before authorising a specific scope. Log the decision and reason, including rejections.

After approval, build B2 in a separate candidate configuration. For CR7, identify the compatible importer as I2 and register L1 plus the new cases as input set L2. Run procedure T2 against I2 using L2. Keep the original L1 capacity workload separately for a like-for-like comparison. Check recovery and repeat offline capacity tests. Close CR7 only after the actual unit, revised guide, report and release list agree and the authorised reviewer accepts the evidence. Retain a way to read records written by either version before attempting rollback.

## Exercises {#exercises}

:::: exercise Identify the evidence {#ex-6-1} ★
D1 names B1 and T1. What can it support after B2 appears?
::: solution nocheck
It supports the tested B1 configuration under T1’s conditions. Preserve it for comparison. It has no direct result for B2.
:::
::::

:::: exercise Trace a narrower change {#ex-6-2} ★★
Only the labels change. Which items appear in the review set under the map?
::: solution nocheck
Start with labels, then bench, route and release. Four items are reached. No reverse edge from bench leads back to build.
:::
::::

:::: exercise A missing dependency {#ex-6-3} ★★★
The guide instructs staff to type a route code manually even when using the old build. How would you test whether the impact map and release are adequate?
::: solution nocheck
Link the guide directly to the schema it explains, adding an edge from schema to guide. Walk through the guide with each supported build and importer. If B1 offers no such field, issue a version-specific guide or remove B1 from that release claim.
:::
::::

## Check yourself {#quiz}

```quiz
? Which specifies an agreed combination?
- [x] Configuration baseline
- [ ] Newest file in a folder
- [ ] An unreviewed request
> A baseline identifies related revisions together.

? What does reachability establish?
- [ ] All reached files must change.
- [x] Reached items merit review.
- [ ] Unaffected items can never fail.
> Impact still needs engineering judgement.

? What closes the request here?
- [ ] Writing a new field
- [ ] Budget approval alone
- [x] Accepted evidence for the implemented change and reconciled records
> Permission to change precedes verification.
```
