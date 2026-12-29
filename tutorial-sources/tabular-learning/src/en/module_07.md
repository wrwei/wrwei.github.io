---
title: Project — release a print-time estimator
part: 3
minutes: 90
needs: Fitted transformations, stumps and independent validation
lead: The club will display an estimate beside new submissions. Stage a chronological rehearsal, lock a model choice and test the exact rule that would go live.
goals:
  - Compare three complete learning procedures on shared rows
  - Refit the chosen procedure and audit individual test predictions
  - Specify limits, fallback and evidence for a trial
---

## Agree the release rule first {#brief}

Estimate minutes from print start to completion at submission. Use the six records with E's missing size from Module 6, four later validation jobs and four still later test jobs. Assume distinct designs and an unchanged printer. These batches are separate from the depth exercise. Sheet counts are required positive integers. File sizes in kB can be missing. In this exercise the club sends jobs outside one to six sheets for manual quotation.

Before looking at test outcomes, rank a constant mean, a sheet-count stump and one scaled neighbour by validation sum of squared errors. Break ties in that order. Refit the winner and the constant baseline on the ten development rows. Offer a limited trial only if test loss beats that baseline strictly and no absolute test error exceeds two minutes. These illustrative conditions authorise collecting more evidence for this printer alone.

## Keep selection and testing apart {#run}

Read the code down to the winner and predict which model will struggle with the new three-sheet job. Each fitted function carries the state it needs. The nearest-neighbour tie rule chooses the earlier row. Stump costs use exact fractions, which also avoid comparing rounded quotes at the release boundary.

::: compute Run a frozen rehearsal
```python
from fractions import Fraction as F
from statistics import median

train = [(1,400,6), (2,100,8), (3,1000,7),
         (4,450,15), (5,None,14), (6,800,16)]
valid = [(2,120,8), (3,400,7), (4,None,14), (5,300,15)]

def avg(rows):
    return F(sum(y for s,b,y in rows),len(rows))

def score(model, rows):
    return sum((model(s,b)-y)**2 for s,b,y in rows)

def fit(kind, rows):
    m = avg(rows)
    best = lambda s,b: m
    if kind == 'mean':
        return best
    sheets = sorted({s for s,b,y in rows})
    if kind == 'stump':
        cost = score(best, rows)
        for a,c in zip(sheets,sheets[1:]):
            t = F(a+c,2)
            l = avg([r for r in rows if r[0] <= t])
            h = avg([r for r in rows if r[0] > t])
            def candidate(s,b,t=t,l=l,h=h):
                return l if s <= t else h
            loss = score(candidate, rows)
            if loss < cost:
                best, cost = candidate, loss
        return best
    assert kind == 'nearest'
    sizes = [b for s,b,y in rows if b is not None]
    if not sizes:
        raise ValueError('no observed file sizes')
    fill = F(median(sizes))
    spans = (max(sheets)-min(sheets), max(sizes)-min(sizes))
    def point(s,b):
        return s, fill if b is None else b
    def predict(s,b):
        def distance(row):
            return sum((F(u-v)/r)**2 for u,v,r in zip(
                point(s,b), point(*row[:2]), spans) if r)
        return min(rows, key=distance)[2]
    return predict

choices = ['mean','stump','nearest']
losses = [score(fit(k,train),valid) for k in choices]
winner = choices[losses.index(min(losses))]
print('validation', list(map(str,losses)), winner)
dev = train + valid
model, base = fit(winner,dev), fit('mean',dev)

test = [(1,140,7), (2,None,8), (4,600,15), (6,910,16)]
errors = []
for s,b,y in test:
    quote = model(s,b)
    errors.append(abs(quote-y))
    print(s, float(quote), y, float(errors[-1]))
loss, reference = score(model,test), score(base,test)
print('test', str(loss), str(reference))
print('trial', loss < reference and max(errors) <= 2)
assert winner == 'stump' and loss == F(54,25)

def estimate(s,b):
    if type(s) is not int or not 1 <= s <= 6:
        return 'manual'
    return model(s,b)

assert estimate(7,None) == 'manual'
assert estimate(4,None) == F(74,5)
```
```output
validation ['50', '2', '66'] stump
1 7.2 7 0.2
2 7.2 8 0.8
4 14.8 15 0.2
6 14.8 16 1.2
test 54/25 66
trial True
```
The validation stump makes two one-minute errors. The nearest neighbour of the new three-sheet job is D. Predicting 15 instead of 7 accounts for 64 of the neighbour model's 66 squared minutes. Refitting keeps the split at 3.5 and changes the small-job mean to $36/5$ and the large-job mean to $74/5$. Default arguments in `candidate` preserve each threshold and both means as the loop continues. Without them a saved function could silently use the last candidate.
:::

## Audit the trial recommendation {#report}

Test loss is 2.16 squared minutes against 66. The largest absolute error is 1.2 minutes. Both conditions pass. The four cases include no three-sheet or five-sheet jobs. Keep the outcome provisional. Log the submitted features, fitted version, quote and eventual duration. Return to manual estimates after a printer change until new evidence is available.

Submit a data dictionary with availability times, a diagram of the three batches, a fitted rule and a per-job error table. Test the wrapper at both endpoints, just outside them and with a missing sheet count. Add a new hypothetical test case that breaks just one condition. Explain why changing the rule after reading that case would require fresh evidence. Include a plan to compare errors on missing-size and complete jobs during the trial.

## Exercises {#exercises}

:::: exercise Recover the small-job quote {#ex-7-1} ★
Which durations enter the final left leaf?
::: solution
The original 6, 8 and 7 join validation values 8 and 7. Divide 36 by five to obtain 7.2 minutes.
```check
same((6+8+7+8+7)/5,7.2)
```
:::
::::

:::: exercise One more job {#ex-7-2} ★★
Append a five-sheet job taking 18 minutes to the frozen test as a sensitivity check. Which condition fails?
::: solution
The quote is 14.8, missing by 3.2. Loss rises to $2.16+3.2^2=12.4$. The baseline rises to $66+7^2=115$. Relative performance still passes but the individual error limit fails. Preserve the original report separately.
```check
same(216+32**2,1240)
```
:::
::::

:::: exercise Hide a repeated design {#ex-7-3} ★★★
Two test files turn out to be minor revisions of training designs. The intended trial is for unseen designs. Repair the experiment.
::: solution nocheck
Create a design-family key from provenance before scoring. At each date check whether a family was already observed. Evaluate new families separately on later submissions and keep revisions in a separate report. If earlier validation mixed the two tasks, repeat selection under the new rule and reserve a fresh test period. Deleting just the largest errors would select on outcomes.
:::
::::

## Check yourself {#quiz}

```quiz
? When may the validation rows join fitting here?
- [ ] Before comparing candidates
- [x] After locking the model choice
- [ ] Only after reading test outcomes
> The final comparison uses a separate batch.

? What should a seven-sheet query receive?
- [x] Manual quotation
- [ ] An automatic 14.8 minutes
- [ ] The longest test duration
> The operating rule restricts the supported range.

? What does passing the gate support?
- [ ] Promising every future error is small
- [ ] Launching on any printer
- [x] A limited trial with logging
> Four observations leave many workloads untested.
```
