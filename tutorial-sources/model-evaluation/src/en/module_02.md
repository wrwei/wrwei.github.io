---
title: What is a genuinely new request?
part: 1
minutes: 55
needs: The audit table in Module 1 and Python sets
lead: A perfect test score disappears when we try unseen works. Decide when repeated titles are legitimate and when they leak the answer.
goals:
  - Match the split to the deployment question
  - Keep related examples together when measuring transfer
  - Separate learning, selection and final assessment
---

## Specify the next batch {#target}

Two branches share a catalogue. The first wants to predict the next week of requests, including popular titles seen yesterday. The second wants to add a collection of new works. For the first branch, train only on data available before the forecast date, then test on a later week. For the second, also keep every edition of a test work out of both training and validation. When choosing between models, reserve separate works for validation too. A random row split can answer a different question from either of these.

A **feature** is information the model uses to predict. A **label** is the outcome used to score it. An updated catalogue entry may already contain the result of yesterday’s investigation. Reconstruct the features as they were when each prediction would have been made. A time split cannot fix a feature that contains future information.

## Build a memorising baseline {#lookup}

Assume each work’s status is constant over this short example. The letters identify works. A one means missing. A lookup rule remembers the last observed label and guesses present for an unseen work.

::: compute Score a repeat week and a new collection
```python
week1 = [('A',1),('B',0),('C',1),('D',0)]
week2 = [('B',0),('A',1),('D',0),('C',1)]
new = [('E',1),('F',0),('G',1),('H',0)]

def evaluate(train, test):
    seen = dict(train)
    shared = set(seen) & {key for key,_ in test}
    correct = sum(seen.get(key,0) == y for key,y in test)
    return sorted(shared), correct, len(test)

print(evaluate(week1,week2))
print(evaluate(week1,new))
assert not evaluate(week1,new)[0]
```
```output
(['A', 'B', 'C', 'D'], 4, 4)
([], 2, 4)
```
The rule gets four of four repeated works and two of four new ones right. Both batches have the same class balance. The change in overlap is enough to explain the result here. In real collections the content may differ too.
:::

## Record three separate roles {#freeze}

Use training data to fit the rule and its preprocessing, validation data to choose among rules or thresholds, and untouched test data to assess the choice. If a test error inspires a new feature, keep it as a regression case. Reserve new examples for the next independent evaluation. Write down group identifiers and cut-off dates with each score.

## Exercises {#exercises}

:::: exercise One more edition {#ex-2-1} ★
A fifth item in the new batch is another edition of A with label one. What score does the rule now get?
::: solution
Three of five, but the batch now contains a previously seen work. Report it separately.
```check
same(2+1,3)
```
:::
::::

:::: exercise Fit a transform {#ex-2-2} ★★
The team computes an average title length over the full year to centre a feature used for a July forecast. What changes?
::: solution nocheck
Estimate the mean on training titles available by the forecast date. Apply that same fixed value to the later titles. The full-year calculation includes future data even without using labels.
:::
::::

:::: exercise Unseen at which level? {#ex-2-3} ★★★
The goal changes to titles from new publishers. Is separating works enough?
::: solution nocheck
Two works can share a publisher. Hold out publishers and inspect co-publications for links across the split. Decide in advance how to treat such links.
:::
::::

## Check yourself {#quiz}

```quiz
? Which batch tests recognition of unseen works?
- [ ] The repeat week
- [ ] The training records
- [x] The new collection
> The work identifiers are disjoint.

? Which data should guide threshold selection?
- [ ] The final held-out test
- [x] Validation
- [ ] The next deployment incident
> The final assessment must be separate from selection.

? When is overlap with yesterday appropriate?
- [x] The target includes repeat requests.
- [ ] The goal is unseen works only.
- [ ] The model scores higher with overlap.
> Define the target before seeing the scores.
```
