---
title: Project — should the library switch on referrals?
part: 3
minutes: 80
needs: The counts, split plan and cost rule in Modules 1–6
lead: A one-hour saving looks promising. Open a previously sealed branch report and decide whether the service kept its promise to both branches.
goals:
  - Implement a predeclared release rule
  - Reconcile branch counts with the published aggregate
  - Specify an independent repeat test after a proposed change
---

## Freeze the decision in writing {#protocol}

Return to the fully audited 1,000 requests in [Module 1](module_01_EN.html). Treat that table as the summary of an untouched test week. The team fixed the rule on earlier data. Neither the aggregate nor the branch results were available when choosing the threshold. The six-case validation exercise illustrated the method on a different scale.

To open a supervised pilot the proposal must meet all three conditions on the test week. Refer at most 30 requests. Spend at most 50 extra minutes at the original costs. Refer at least half of all requests for missing titles in **each** branch. A branch without positive cases supplies insufficient evidence for this last check. These are local trial criteria and say nothing about guaranteed weekly performance.

## Reconcile the observations {#breakdown}

| Branch | Hit | False alarm | Miss | Correct automatic lookup |
| --- | --- | --- | --- | --- |
| East | 14 | 10 | 2 | 774 |
| West | 1 | 5 | 3 | 191 |

::: compute Check every gate even after the first failure
```python
from fractions import Fraction

rows = {'East':(14,10,2,774), 'West':(1,5,3,191)}
totals = tuple(map(sum,zip(*rows.values())))
assert totals == (15,15,5,965)

def recall(row):
    hit,_,miss,_ = row
    return Fraction(hit,hit+miss) if hit+miss else None

h,f,m,_ = totals
print(h+f, f+5*m, recall(totals))
gates = [h+f <= 30, f+5*m <= 50]
for branch,row in rows.items():
    r = recall(row)
    print(branch,r)
    gates.append(r is not None and r >= Fraction(1,2))
print(gates, all(gates))
assert recall((0,1,0,9)) is None
```
```output
30 40 3/4
East 7/8
West 1/4
[True, True, True, False] False
```
The pooled recall is a weighted average with weights 16 and 4, the numbers of requests for missing titles. East accounts for four fifths of the weight. Its high recall masks West’s one in four. The capacity and time limits pass but the proposal must wait.
:::

## Preserve the test record {#next}

Inspect the three West misses with local staff. Check catalogue dates, identifiers and whether the same work reappears. Changes prompted by these cases make this batch development evidence. Freeze the revised policy, including an overflow rule, before testing it on another week. Submit the table, code, decision and a plan for auditing automatic lookups during any later pilot.

## Exercises {#exercises}

:::: exercise Branch totals {#ex-7-1} ★
How many requests did West handle and what was its referral precision?
::: solution
West handled 200 and referred six. One referral was useful, so precision is $1/6$.
```check
same(1+5+3+191,200)
```
:::
::::

:::: exercise Repair just one miss {#ex-7-2} ★★
Reclassify one West miss as a hit. Leave everything else fixed. Does the decision change?
::: solution nocheck
West reaches half and cost falls to 35, but referrals rise to 31. The decision remains to wait.
:::
::::

:::: exercise Redesign and retest {#ex-7-3} ★★★
One analyst picks a second change on this test set that corrects an East false alarm. Can those two corrections justify a pilot?
::: solution nocheck
They would give 30 referrals and cost 34 with both branch floors met. But the selection used test outcomes. Treat this as a design target and evaluate the frozen replacement on independent data.
:::
::::

## Check yourself {#quiz}

```quiz
? What weights produce the overall recall?
- [ ] Total requests per branch
- [x] Counts of requests for missing titles
- [ ] Equal branch weights
> Recall conditions on actual positives.

? Which original criterion fails?
- [x] West recall
- [ ] Total referrals
- [ ] Total cost
> The cap permits exactly thirty referrals.

? How should a week with no West positives be treated under this rule?
- [ ] Automatic pass at 100% recall
- [ ] Count East positives instead
- [x] Insufficient evidence for that branch
> The branch denominator would be zero.
```
