---
title: Which error did the library pay for?
part: 1
minutes: 45
needs: Fractions, counting and Python lists
lead: Two systems both get 98% of requests right. One sends nothing to the librarian. The other fills a review queue and saves an hour of work. Reconstruct their decisions.
goals:
  - Define one observation and a positive class
  - Recover precision and recall from counts
  - Translate errors into a cost under stated assumptions
---

## Name the action first {#decision}

A library accepts requests for titles. Some titles are missing from its catalogue. A model flags requests that may need a manual search. Everything else goes to automatic lookup. A **positive** means a missing title. A positive prediction means a referral. Label the rows by what was true at request time. Label the columns by what the service decided.

In a synthetic audit, staff independently check all 1,000 requests against the catalogue snapshot. Keep repeat visits as separate requests because each creates work. The table describes system B. System A never refers a request.

| Actual state | Refer | Automatic lookup |
| --- | --- | --- |
| Missing | 15 true positives | 5 false negatives |
| Present | 15 false positives | 965 true negatives |

## Three questions about one table {#denominators}

**Recall** asks what fraction of requests for missing titles were referred, $15/20$. **Precision** asks what fraction of referrals were useful, $15/30$. **Accuracy** asks what fraction of decisions were correct, $980/1000$. When no request is referred, precision for the batch is undefined. Report the empty queue explicitly.

::: compute Compute both policies from the same population
```python
def audit(hits, false):
    misses = 20 - hits
    correct = hits + 980 - false
    routed = hits + false
    precision = hits/routed if routed else None
    return correct/1000, precision, hits/20, false+5*misses

print(audit(0,0))
print(audit(15,15))
assert audit(0,0)[-1] - audit(15,15)[-1] == 60
```
```output
(0.98, None, 0.0, 100)
(0.98, 0.5, 0.75, 40)
```
Charge one extra minute for an unnecessary referral and five for each missed title. Assume correct decisions have zero extra cost relative to the ordinary work of fulfilling the request. The cost is 100 minutes on A and 40 on B. If every referral consumes scarce desk time, also check capacity. B needs thirty review slots even though only fifteen referrals are mistakes.
:::

## Who gets a label? {#bias}

If staff only record outcomes for referrals, they see the first column. Reclassifying 45 automatic lookups as misses changes the hidden count from five to fifty while leaving every referral unchanged. Precision is still observable for that queue, but recall cannot be reconstructed without further evidence. Plan a sample of automatic lookups as well.

## Exercises {#exercises}

:::: exercise Rebuild the negative row {#ex-1-1} ★
How many requests for present titles go to automatic lookup on B?
::: solution
There are 980 present cases. Subtract the fifteen false positives to get 965.
```check
same(980-15,965)
```
:::
::::

:::: exercise Use the other denominator {#ex-1-2} ★★
Is the false positive rate 50%?
::: solution nocheck
Half of referrals are wrong. Among present titles the false positive rate is $15/980$, about 1.53%.
:::
::::

:::: exercise Find the switching cost {#ex-1-3} ★★★
If an unnecessary referral costs one minute and a miss costs $c$ minutes, when is B cheaper?
::: solution nocheck
Compare $15+5c$ with $20c$. B saves time for $c>1$. The two have equal cost at one.
:::
::::

## Check yourself {#quiz}

```quiz
? What defines a positive here?
- [ ] The reader returned twice.
- [x] The title is missing.
- [ ] The desk is busy.
> The decision predicts a catalogue condition.

? Which denominator gives B’s precision?
- [x] 30
- [ ] 20
- [ ] 1000
> Condition on referral.

? What can a complete referral log alone reveal?
- [ ] Misses in automatic lookup
- [ ] Recall on all requests
- [x] Precision for a nonempty queue
> The automatic outcomes are missing from the log.
```
