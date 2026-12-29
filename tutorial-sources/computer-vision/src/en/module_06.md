---
title: Two boxes, two tiles, one missed detection
part: 3
minutes: 60
needs: Mask scores and box overlap from Modules 3 and 5
lead: A detector returns exactly the right number of boxes. One covers both pieces and the other fits the left piece perfectly. Decide which predictions earn credit under an explicit matching rule.
goals:
  - Distinguish overlap between predictions from overlap with a reference
  - Trace one-to-one matching in score order
  - Compute detection precision and recall across images
---

## Define the evaluation before counting {#rule}

An annotator supplies two reference boxes $A=(1,0,4,2)$ and $B=(4,0,7,2)$. The predicted boxes are $P=(1,0,7,2)$ and $Q=(1,0,4,2)$. These are the final predictions after any filtering. All boxes have the same height and vertical position, so we can compute IoU using horizontal lengths alone. P covers exactly the union of the two references and overlaps each with IoU $3/6=1/2$. Q coincides with A.

Fix a single-class evaluation rule for this course. Process predictions for one image from highest to lowest score. For each prediction, choose the unused reference with the largest IoU, breaking ties by reference order. Accept the pair if the IoU is **at least** the matching threshold $\alpha$. Remove a reference from consideration only when matched. An unmatched prediction is a false positive, and each unused reference at the end is a false negative. Start with a fresh reference set for each image.

This convention lets us inspect one operating point by hand. A benchmark can specify other details. For example, the [COCO evaluation code](https://github.com/cocodataset/cocoapi/blob/master/PythonAPI/pycocotools/cocoeval.py) handles multiple overlap thresholds, area ranges and detection limits. Scores from different protocols need not agree.

## Who claims A first? {#order}

::: widget name=box-matching
The horizontal axis marks pixel boundaries. All boxes span rows 0 and 1. Keep the minimum IoU at 0.50 and give Q the higher score. Now reduce the width of P by one pixel. The table shows both IoUs even when a reference has already been used.
:::

Initially P goes first. The tie gives P the left reference A. Q has zero overlap with the only unused reference B. With Q first, Q claims A and P can claim B at exactly the threshold. Shrinking P to width five leaves just two columns of B inside P. Their union spans six columns, and $2/6<1/2$. The second match disappears. This example also shows that the greedy protocol can yield fewer matches than the best possible assignment.

## Account for every box {#metrics}

Let $T$ be the number of accepted pairs, $D$ the number of detections and $G$ the number of reference objects. Then $FP=D-T$ and $FN=G-T$. The usual [precision and recall definitions](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_recall_fscore_support.html) give $T/D$ and $T/G$ respectively, when the denominators are positive. These counts refer to objects. Correctly rejected background pixels contribute to neither denominator.

::: compute Match ranked boxes using their occupied cells
```python
from fractions import Fraction as F

def cells(box):
    x,y,r,b = box
    return {(i,j) for i in range(x,r) for j in range(y,b)}

def overlap(a,b):
    s,t = cells(a),cells(b)
    return F(len(s & t),len(s | t))

def match(ordered, truth, cutoff=F(1,2)):
    unused = list(range(len(truth)))
    pairs = []
    for index,box in enumerate(ordered):
        if not unused:
            break
        j = max(unused,key=lambda k:overlap(box,truth[k]))
        if overlap(box,truth[j]) >= cutoff:
            pairs.append((index,j))
            unused.remove(j)
    hits = len(pairs)
    return pairs,(hits,len(ordered)-hits,len(unused))

def metrics(counts):
    tp,fp,fn = counts
    return F(tp,tp+fp) if tp+fp else None, F(tp,tp+fn) if tp+fn else None

A,B = (1,0,4,2),(4,0,7,2)
P,Q = (1,0,7,2),A
for ranked in ([P,Q], [Q,P], [Q,P,Q]):
    pairs,counts = match(ranked,[A,B])
    print(pairs, counts, *metrics(counts))

empty = match([Q],[])[1]
combined = tuple(a+b for a,b in zip(counts,empty))
print(empty, combined, *metrics(combined))
assert match([P,Q],[A,B],F(3,4))[1] == (1,1,1)
assert metrics((0,0,0)) == (None,None)
```
```output
[(0, 0)] (1, 1, 1) 1/2 1/2
[(0, 0), (1, 1)] (2, 0, 0) 1 1
[(0, 0), (1, 1)] (2, 1, 0) 2/3 1
(0, 1, 0) (2, 2, 0) 1/2 1
```
The paired indices start at zero. The three counts are hits, false positives and misses. A third prediction duplicating Q earns no extra hit even though it fits A perfectly. The last line pools that three-prediction image with an empty tray that produced one false alarm. The totals give precision $2/4$ and recall $2/2$. Enumerating cells provides a simple independent check of the interval formula for small integer boxes.
:::

## Keep the thresholds separate {#thresholds}

| Parameter | Compared quantities | Effect |
| --- | --- | --- |
| Appearance cutoff | A window's cost and a limit | Chooses which proposals enter the detector's list |
| Suppression threshold $\tau$ | A prediction and an earlier kept prediction | Removes competing predictions during detection |
| Matching threshold $\alpha$ | A final prediction and an unused reference | Decides whether to award a hit during evaluation |

In [Module 5](module_05_EN.html#suppress) the detector could suppress a proposal without any labels. Matching requires reference boxes. Agree on the evaluation rule before choosing detector parameters. If several photos contain the same arrangement, keep them in one split so a near-copy of the test image cannot influence those choices.

## Exercises {#exercises}

:::: exercise Follow the higher score {#ex-6-1} ★
Evaluate the original P and Q with P first at $\alpha=3/4$. Does P reserve the left reference?
::: solution
P reaches only $1/2$ on either reference, so neither is taken. Q then matches A. There is one hit, one false positive and one miss.
```check
same([int(bool(v>=Rational(3,4))) for v in [Rational(3,6),Rational(3,3)]],[0,1])
```
:::
::::

:::: exercise Pool two images {#ex-6-2} ★★
One image has one perfect detection and one reference. Another has one correct detection among nine predictions and three references. Find the pooled precision and recall.
::: solution
The totals are two hits, ten predictions and four references. Precision is $2/10$ and recall is $2/4$. Averaging the two image precisions equally would give $5/9$ because it gives the first image much more weight per detection.
```check
same([Rational(2,1+9),Rational(2,1+3),(1+Rational(1,9))/2],[Rational(1,5),Rational(1,2),Rational(5,9)])
```
:::
::::

:::: exercise Match a merged component {#ex-6-3} ★★★
At threshold 5 and minimum area 2 with edge neighbours, [the original mat](module_04_EN.html#fill) gives an A–B box $(1,1,6,3)$ and a perfect C box. Match at $\alpha=1/2$. Why does the count error alone hide part of the failure?
::: solution
The merged box covers ten cells and each constituent covers four. Both IoUs are $4/10$, so only C matches. Comparing two predicted boxes with three references suggests a shortfall of one. In fact the detector missed two pieces and produced one unmatched box.
```check
merged = {(x,y) for y in [1,2] for x in range(1,6)}
parts = [{(x,y) for x in [a,a+1] for y in [1,2]} for a in (1,4)]
same([Rational(len(merged & p),len(merged | p)) for p in parts],[Rational(2,5)]*2)
hits = 1 + int(any(2*len(merged & p) >= len(merged | p) for p in parts))
same([hits,2-hits,3-hits],[1,1,2])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which rule prevents two predictions receiving credit for the same reference?
- [x] Remove the matched reference from the unused set.
- [ ] Always count both if they are bright.
- [ ] Reduce the number of background pixels.
> Each reference can contribute at most one hit.

? An empty tray produces two predictions. How does it affect pooled counts?
- [ ] It adds two false negatives.
- [ ] It adds two hits.
- [x] It adds two false positives.
> No reference is available for either box.

? Which threshold changes the matching criterion while keeping a submitted list of boxes fixed?
- [ ] The intensity cutoff used to generate the mask
- [x] The matching threshold used only during evaluation
- [ ] The suppression threshold used to filter the proposals
> The evaluator can demand closer overlap while reading the same predictions.
```
