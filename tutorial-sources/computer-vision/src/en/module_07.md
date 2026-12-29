---
title: Project — can the workshop trust the count?
part: 3
minutes: 90
needs: Connected components, box matching and mask IoU from Modules 3–6
lead: The workshop needs one inventory entry per tile. Choose a detector on two development images, freeze its settings and audit three new trays. A correct total can conceal both missed objects and invented ones.
goals:
  - Select a brightness threshold using object-level costs
  - Compare pooled mask overlap with one-to-one detection results
  - Trace failures to specific cells and propose a fresh test
---

## Agree on the inventory contract {#project}

The workshop will use a suggested list only if staff can trace every entry back to the mat. During this trial every suggested box is checked against an independent layout record. A false entry costs one unit of correction work. Finding and adding a missing tile costs two. All tiles are the same class. The loss is $L=FP+2FN$, summed over trays. The workshop wants every test tray to have zero misses before it considers using the list without manual checking. These are fictional requirements for the exercise.

Use the [component detector](module_04_EN.html#fill) with edge neighbours, a minimum area of two pixels and a single intensity threshold from $\{5,6,7\}$. Rank retained regions by peak intensity, breaking ties by the first cell encountered in row order. Report their tight boxes. These disjoint components already give one proposal per region. Apply no additional suppression. Use [score-ordered matching](module_06_EN.html#rule) at $\alpha=1/2$, with ties in reference order. Choose the lowest development loss, breaking ties by lower intensity threshold.

## Compare the two development views {#development}

The first view is the [mat with a reflection](module_03_EN.html#scene). The second keeps the same arrangement. Remove the fleck and reflection by resetting them to 1, then reduce C to intensity 5. Both views belong in the development set. The new trays use other layouts. Every reference is a filled square of side two, recorded by its top-left corner. Write down the ranked boxes and costs for both development views before looking at the audit results.

| Threshold | Hits | False entries | Misses | Loss | Pooled mask IoU |
| --- | --- | --- | --- | --- | --- |
| 5 | 4 | 1 | 2 | 5 | $24/25$ |
| 6 | 5 | 0 | 1 | 2 | $20/24$ |
| 7 | 4 | 0 | 2 | 4 | $16/24$ |

The IoU column divides the sum of foreground intersections by the sum of foreground unions after area filtering. At 5 a single extra pixel joins A and B in the first image. At 6 the second image loses C. The object loss selects 6 even though the best mask overlap occurs at 5. Freeze 6 before evaluating the new trays.

## Run an audit from the raw grids {#audit}

::: compute Select on the development set and evaluate once on the test set
```python
from fractions import Fraction as F
from collections import deque

layout = [(1,1),(4,1),(6,3)]
dev = [
    ('mat', '111111117 199588111 199188111 111111661 111111661 111111111',
     layout),
    ('dim', '111111111 199188111 199188111 111111551 111111551 111111111',
     layout)
]

def cells(box):
    x,y,r,b = box
    return {(i,j) for i in range(x,r) for j in range(y,b)}

def detect(rows, level):
    active = {(x,y) for y,row in enumerate(rows)
              for x,v in enumerate(row) if int(v) >= level}
    ranked, mask = [], set()
    for y,row in enumerate(rows):
        for x in range(len(row)):
            if (x,y) not in active:
                continue
            active.remove((x,y))
            part, queue = [], deque([(x,y)])
            while queue:
                a,b = queue.popleft()
                part.append((a,b))
                for p in [(a-1,b),(a+1,b),(a,b-1),(a,b+1)]:
                    if p in active:
                        active.remove(p)
                        queue.append(p)
            if len(part) < 2:
                continue
            mask.update(part)
            xs,ys = zip(*part)
            box = (min(xs),min(ys),max(xs)+1,max(ys)+1)
            peak = max(int(rows[j][i]) for i,j in part)
            ranked.append((-peak,y,x,box))
    return [box for _,_,_,box in sorted(ranked)],mask

def audit(case, level, show=False):
    name,picture,starts = case
    boxes,mask = detect(picture.split(),level)
    refs = [cells((x,y,x+2,y+2)) for x,y in starts]
    glass = set().union(*refs)
    unused = list(range(len(refs)))
    for box in boxes:
        if not unused:
            break
        s = cells(box)
        scores = {j:F(len(s & refs[j]),len(s | refs[j])) for j in unused}
        j = max(unused,key=scores.get)
        if scores[j] >= F(1,2):
            unused.remove(j)
    hits = len(refs)-len(unused)
    counts = (hits,len(boxes)-hits,len(unused))
    if show:
        print(name,boxes,counts)
    return counts + (len(mask & glass),len(mask | glass))

def evaluate(cases, level, show=False):
    rows = [audit(case,level,show) for case in cases]
    tp,fp,fn,common,union = map(sum,zip(*rows))
    loss = fp + 2*fn
    print(level, (tp,fp,fn), loss, F(common,union) if union else None)
    return loss

loss,chosen = min((evaluate(dev,t),t) for t in (5,6,7))
assert (loss,chosen) == (2,6)
test = [
    ('edge', '881111111 881199111 111199111 111111111 111111177 111111177',
     [(0,0),(4,1),(7,4)]),
    ('glare','111111188 111111188 996771111 991771111 111111111 111111111',
     [(7,0),(0,2),(3,2)]),
    ('empty','111111111 111771111 111111111 111111111 111111111 111111111',
     [])
]
test_loss = evaluate(test,chosen,True)
assert test_loss == 6
```
```output
5 (4, 1, 2) 5 24/25
6 (5, 0, 1) 2 5/6
7 (4, 0, 2) 4 2/3
edge [(4, 1, 6, 3), (0, 0, 2, 2), (7, 4, 9, 6)] (3, 0, 0)
glare [(0, 2, 5, 4), (7, 0, 9, 2)] (1, 1, 2)
empty [(3, 1, 5, 2)] (0, 1, 0)
6 (4, 2, 2) 6 8/9
```
The first three lines print threshold, object counts, loss and pooled pixel IoU. Each test line shows predicted boxes and counts in the order hits, false positives and misses. The last line pools the three test trays. The queue replaces the stack from Module 4. Every cell entering it leaves `active` immediately and is explored once. The detector receives only the picture and threshold. The reference layout is used in evaluation.
:::

## Explain the apparent success {#handover}

The detector proposes six boxes for six reference tiles. Only four pairs match. On `edge` the border cells are handled correctly. On `glare` a single reflection at column 2 in row 2 joins two squares. The combined box has IoU $4/10$ with each, so both references are missed. On `empty` the neighbouring sevens survive the area test. The two misses cancel the two false positives in the total count.

Keep manual verification. The trial fails the zero-miss requirement even though every reference foreground pixel was selected. Submit the two development traces, the frozen settings, the three test rows and a diagram marking the three extra foreground cells. Explain whether a proposed improvement addresses fragmentation, merging or spurious regions. To test it, collect new layouts including close pairs, dim tiles and empty mats with reflections. Once the test failures have influenced the design, keep those examples as regression tests and evaluate the revision on fresh trays.

## Exercises {#exercises}

:::: exercise Reconstruct the pooled score {#ex-7-1} ★
Count the mask intersection and union separately for each test tray. Recover the pooled IoU.
::: solution
The edge image gives 12 and 12. The glare image gives 12 and 13. The empty tray gives zero and two. The pooled score is $(12+12+0)/(12+13+2)=8/9$.
```check
same(Rational(sum([12,12,0]),sum([12,13,2])),Rational(8,9))
```
:::
::::

:::: exercise Revise the area rule {#ex-7-2} ★★
After reviewing the failures, raise the minimum area to three. What changes on these test images? Can you now approve the detector?
::: solution
The two-pixel false region disappears, but the nine-pixel merged component remains. There are four hits, one false positive and two misses. Loss falls to $1+2(2)=5$. Misses still prevent approval, and the revised settings would need an independent trial.
```check
same([sum(a>=3 for a in [4,4,4,4,9,2]),sum(a>=3 for a in [9,2])+2*(6-4)],[5,5])
```
:::
::::

:::: exercise Check a proposed split {#ex-7-3} ★★★
A colleague suggests applying the [template detector](module_05_EN.html#template) with its original cost limit of 2 to the merged patch in the glare image. Evaluate all four horizontal placements of the standard template in that two-row patch. Would either true tile be recovered?
::: solution
The two rows are `99677` and `99177`. Costs from left to right are $4,55,55,4$. The true left and right tiles each differ from intensity 8 by one at every pixel. Neither passes the original limit. A new limit is a design choice to test on other trays.
```check
same([sum((int(row[i])-8)**2 for row in ['99677','99177'] for i in [x,x+1]) for x in range(4)],[4,55,55,4])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which threshold does the specified development loss select?
- [ ] 5
- [x] 6
- [ ] 7
> One miss and no false entries cost two units, the smallest loss.

? Why does the empty tray matter for evaluation?
- [x] It tests whether reflections alone can create entries.
- [ ] It guarantees perfect precision.
- [ ] It always contributes a missed tile.
> There are no reference objects, so every prediction there is a false positive.

? What is the strongest conclusion supported by this audit?
- [ ] No vision system could count the tiles.
- [ ] The measured error rate applies to every future mat.
- [x] These settings fail the stated acceptance rule on the test trays.
> The failure is observable on these examples. Broader performance requires representative new data.
```
