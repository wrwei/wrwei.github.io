---
title: Project — protect the repeated tiles
part: 3
minutes: 65
needs: Modules 1, 5 and 6, and minimum-cost paths from Module 3
lead: A new recogniser halves the word error rate. Its two mistakes both shorten a run of identical colours. Decide whether an extra review slot makes the change acceptable.
goals:
  - Implement word-level edit distance
  - Check pooled errors and whole rows separately
  - Decide under a review budget without using reference labels to select rows
---

## Agree how the trial will be scored {#project}

The mosaic workshop compares two frozen recognisers. A transcription panel listens independently of the predictions. The speakers in this fictional trial are separate from the ones used to choose the models and review rule. Each of the six recordings contains one row. Each letter represents a **whole word**. Strip punctuation and case before mapping the two English colour words. Keep repetitions.

A pilot requires a lower raw word error rate. The new system after review must also have at least as many exact rows as the old system before review. In addition, every row containing an adjacent repetition in the reference must be correct after review. There is one review slot. The agreed rule sends the row with the **smallest** gap between the two highest decoder scores, with earlier IDs first in a tie. Gaps are supplied in thousandths. Assume review can replace the entire selected transcript with a correct one.

| Row | Reference | Old | New | New gap |
| --- | --- | --- | --- | --- |
| A | `RBRB` | `BBRR` | `RBRB` | 180 |
| B | `BRB` | `BR` | `BRB` | 95 |
| C | `RBR` | `RBRB` | `RBR` | 75 |
| D | `BR` | `BR` | `BR` | 110 |
| E | `RRB` | `RRB` | `RB` | 15 |
| F | `BB` | `BB` | `B` | 230 |

## Align words to count mistakes {#edits}

For a reference of length $n$ and hypothesis of length $m$, let $D_{ij}$ be the minimum edits between the first $i$ and $j$ words. Start with $D_{i0}=i$ and $D_{0j}=j$. A diagonal step costs zero for a match and one for a substitution. Removing a reference word costs one, as does inserting a hypothesis word. Compare these rules with the moves and local costs in [time warping](module_03_EN.html#table).

Compute each row independently. Add its minimum number of substitutions, deletions and insertions combined. Divide the pooled count by the total reference word count to get the **word error rate** (WER). The [NIST scoring toolkit](https://github.com/usnistgov/SCTK) supports more complex scoring conventions. For other languages or tasks declare the segmentation policy before counting. A character error rate can use a different denominator.

::: compute Select without the answers and score afterwards
```python
from fractions import Fraction

ref = ["RBRB","BRB","RBR","BR","RRB","BB"]
old = ["BBRR","BR","RBRB","BR","RRB","BB"]
new = ["RBRB","BRB","RBR","BR","RB","B"]
gaps = [180,95,75,110,15,230]
review = min(range(len(gaps)), key=gaps.__getitem__)

def edits(a,b):
    row = list(range(len(b)+1))
    for i,x in enumerate(a,1):
        nxt = [i]
        for j,y in enumerate(b,1):
            nxt.append(min(row[j]+1, nxt[-1]+1, row[j-1]+(x!=y)))
        row = nxt
    return row[-1]

def score(pred):
    assert len(pred) == len(ref)
    errors = [edits(a,b) for a,b in zip(ref,pred)]
    repeat_misses = [i for i,a in enumerate(ref)
                     if errors[i] and any(x==y for x,y in zip(a,a[1:]))]
    wer = Fraction(sum(errors), sum(map(len,ref)))
    print(errors, wer, errors.count(0), repeat_misses)
    return wer, errors.count(0), repeat_misses

old_rate, baseline, _ = score(old)
new_rate, _, _ = score(new)
fixed = new.copy()
fixed[review] = ref[review]
_, exact, failed = score(fixed)
assert review == 4 and failed == [5]
print(new_rate < old_rate and exact >= baseline and not failed)
```
```output
[2, 1, 1, 0, 0, 0] 4/17 3 []
[0, 0, 0, 0, 1, 1] 2/17 4 [4, 5]
[0, 0, 0, 0, 0, 1] 1/17 5 [5]
False
```
The raw rates are $4/17$ and $2/17$. The original system got three rows exactly right. Even if it used its own slot perfectly it could reach at most four. The new one gets four before review and five afterwards. Indices in the printed lists start at zero. Review fixes E at index 4 and leaves F at index 5 wrong. Do not approve the pilot under the stated conditions.
:::

## Explain the failure without guessing its cause {#diagnosis}

A large gap did not protect F. Check the number of output steps first. If there were only two, CTC could never produce `BB`. With at least three, inspect blank probabilities and try a wider search before blaming the encoder. The table alone cannot tell us which failure occurred.

Submit the three score lines, the failed requirement and the next test you would run. Keep these cases as regression tests. Any revised rule needs fresh speakers, different rates of speech, both repeated and alternating colours, and a check of actual reviewer accuracy. See [Evaluating Machine Learning Models](../model-evaluation/index.html) for comparisons on paired data.

## Exercises {#exercises}

:::: exercise Pool the words {#ex-7-1} ★
What is the unweighted mean of the six new row error rates before review?
::: solution
Only E and F have errors, giving $(1/3+1/2)/6=5/36$. The pooled rate gives longer rows more weight and equals $2/17$.
```check
same((Rational(1,3)+Rational(1,2))/6,Rational(5,36))
```
:::
::::

:::: exercise Allow a second check {#ex-7-2} ★★
Which row is next by the frozen rule? Would this rescue the pilot?
::: solution
C has the second smallest gap, 75. It is already correct. F still fails. Choosing F because we know its reference would change the evaluation.
```check
same(sorted(range(6),key=[180,95,75,110,15,230].__getitem__)[:2],[4,2])
```
:::
::::

:::: exercise Exceed one hundred per cent {#ex-7-3} ★★★
A one-word reference `B` produces `BBB`. What is WER?
::: solution
Two insertions and one reference word give $2/1=2$, or 200%. This ratio counts edits per reference word.
```check
same((len("BBB")-len("B"))/len("B"),2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does one letter represent here?
- [ ] One acoustic frame
- [x] A whole colour word
- [ ] One English spelling character
> The mapping sets the scoring unit.

? Why is F missed by the reviewer?
- [x] It has the largest gap.
- [ ] The panel discarded it.
- [ ] Its reference has no repetition.
> The smallest gap gets the slot.

? Which conclusion follows from the table alone?
- [ ] The encoder certainly used two steps.
- [ ] Every future recognition will fail.
- [x] The stated pilot rule fails on these rows.
> The outcomes are known, but the internal alignments are missing.
```
