---
title: Find repeated tiles with a sliding window
part: 2
minutes: 60
needs: Half-open boxes and the intersection over union from Modules 1 and 3
lead: The workshop now searches for one standard square tile. A bright reflection along a tile edge produces two plausible locations. Score both, then decide when an overlapping proposal should be removed.
goals:
  - Produce a response map from a fixed template
  - Compute box overlap from coordinate intervals
  - Trace greedy non-maximum suppression and its tie rule
---

## Search by appearance {#template}

A second tray has four rows and eight columns. Its first and last rows are all ones. Both middle rows are $(1,8,8,7,1,1,8,8)$. A standard tile covers $2\times2$ pixels with expected intensity 8. A reflection leaves two sevens next to the left tile. The [component method](module_04_EN.html#fill) at threshold 6 would extend the left box to include both sevens. Can the known shape help?

Place the top left of a small reference image, the **template** $T$, at $(x,y)$. For width $w$ and height $h$, sum the squared differences between corresponding cells. The result is a cost, with zero for an exact match. This is the unnormalised squared-difference method in the [OpenCV tutorial on template matching](https://github.com/opencv/opencv/blob/4.x/doc/tutorials/imgproc/histograms/template_matching/template_matching.markdown).

$$
D(x,y)=\sum_{v=0}^{h-1}\sum_{u=0}^{w-1}\big(I(x+u,y+v)-T(u,v)\big)^2.
$$

Slide by one cell without padding. For an image of width $W$ and height $H$ at least as large as the template, the last legal corner is $(W-w,H-h)$. The response map has $H-h+1$ rows and $W-w+1$ columns, here three by seven. Each response describes an entire patch. To connect this to the score maps in [AI Module 3](../ai/module_03_EN.html), use $-D$ as a score so that larger is better. The score encodes similarity to this particular template and has no probability interpretation in this model.

Expand the square at one placement, summing over corresponding cells. The cost becomes $D=\sum I^2+\sum T^2-2\sum IT$. The last sum is a cross-correlation, a weighted sum over the patch. The template term is constant but the patch term varies. With four template values of 8, an all-nine patch gives a larger cross-correlation than an exact match, $288>256$, yet costs four instead of zero. A raw correlation alone can reward excess brightness.

## Two proposals can describe the same piece {#overlap}

Accept windows with $D\le2$. At $(1,1)$ all four cells equal 8. At $(2,1)$ two cells equal 8 and two equal 7, giving $D=2$. Both windows pass. The first box spans columns 1 and 2 and the second spans columns 2 and 3. Their shared column contains two cells. The union has $4+4-2=6$ cells, so the [box IoU](https://docs.pytorch.org/vision/stable/generated/torchvision.ops.box_iou.html) is $2/6=1/3$.

For any two half-open boxes, take the smaller right edge minus the larger left edge and clamp at zero. Repeat vertically and multiply to get intersection area. The clamp matters even if the two boxes are separated on both axes. Multiplying two negative gaps would otherwise create a positive intersection.

## Keep high scores first {#suppress}

**Non-maximum suppression** (NMS) processes candidates from best to worst. Keep a candidate if its IoU with every previously kept box is at most $\tau$. Otherwise discard it. We use $\tau=1/4$, so the offset box is removed. Equality is allowed here. Compare the [Torchvision NMS definition](https://docs.pytorch.org/vision/stable/generated/torchvision.ops.nms.html). Our example explicitly breaks score ties by smaller row and then smaller column.

::: compute Scan the tray and suppress duplicate detections
```python
from fractions import Fraction

def proposals(rows, target, limit):
    h,w = len(target), len(target[0])
    found = []
    for y in range(len(rows)-h+1):
        for x in range(len(rows[0])-w+1):
            cost = sum((int(rows[y+v][x+u])-int(target[v][u]))**2
                       for v in range(h) for u in range(w))
            if cost <= limit:
                found.append((cost,(x,y,x+w,y+h)))
    return sorted(found, key=lambda p:(p[0],p[1][1],p[1][0]))

def iou(a,b):
    def area(box):
        x,y,r,d = box
        return (r-x)*(d-y)
    w = max(0,min(a[2],b[2])-max(a[0],b[0]))
    h = max(0,min(a[3],b[3])-max(a[1],b[1]))
    return Fraction(w*h,area(a)+area(b)-w*h)

def suppress(ordered, threshold):
    kept = []
    for cost,box in ordered:
        if all(iou(box,other) <= threshold for other in kept):
            kept.append(box)
    return kept

image = ['11111111','18871188','18871188','11111111']
template = ['88','88']
found = proposals(image,template,2)
print(found)
for cutoff in [Fraction(1,4),Fraction(1,3)]:
    print(cutoff, suppress(found,cutoff))

line = proposals(['8888','8888'],template,2)
print(suppress(line,Fraction(1,4)))
print(suppress([line[1],line[0],line[2]],Fraction(1,4)))
assert iou((0,0,2,2),(3,3,5,5)) == 0
```
```output
[(0, (1, 1, 3, 3)), (0, (6, 1, 8, 3)), (2, (2, 1, 4, 3))]
1/4 [(1, 1, 3, 3), (6, 1, 8, 3)]
1/3 [(1, 1, 3, 3), (6, 1, 8, 3), (2, 1, 4, 3)]
[(0, 0, 2, 2), (2, 0, 4, 2)]
[(1, 0, 3, 2)]
```
The proposals include a perfect match at the right boundary, which would vanish if we forgot the last legal corner. For the original tray, increasing the suppression threshold to exactly one third keeps the duplicate. The last two lines use a new image of two touching squares. All three candidate costs are zero. Changing only the tie order changes the number of retained boxes.
:::

## What the template assumes {#limits}

A larger tile, a rotated pattern or a change in illumination can make a correct location score poorly. Even the shaded square of intensity 6 on the [first mat](module_03_EN.html#scene) gives a cost of $4(6-8)^2=16$ and fails this test. A bank of templates can cover more appearances and also create more competing proposals. Compare the final detections with independent annotations before deciding whether the change helps.

## Exercises {#exercises}

:::: exercise Count the windows {#ex-5-1} ★
How many placements fit a two-row, three-column template inside the six-row, nine-column mat? Give the bottom-right placement's top-left coordinate.
::: solution
There are five row starts and seven column starts, giving $5\cdot7=35$ placements. The last starts at $(6,4)$.
```check
same([(6-2+1)*(9-3+1),9-3,6-2],[35,6,4])
```
:::
::::

:::: exercise Shift diagonally {#ex-5-2} ★★
Two square windows of side two differ by one column and one row. Compute their IoU. Would the second survive against the first at $\tau=1/4$?
::: solution
One cell overlaps. The union has seven cells and $1/7<1/4$. Both survive this pairwise test.
```check
holds(Rational((2-1)**2,2*2**2-(2-1)**2)<Rational(1,4))
```
:::
::::

:::: exercise Why does a tie matter? {#ex-5-3} ★★★
For the last image in the program, call the three boxes left, middle and right. At $\tau=1/4$, trace what happens when the middle comes first and when the left comes first.
::: solution
The middle overlaps either end with IoU $1/3$, while the ends share no area. Keeping the middle first suppresses both ends. Keeping the left first removes the middle, and a discarded box cannot suppress the right. The result is one box versus two.
```check
def keep(order):
    result = []
    for left in order:
        box = {left,left+1}
        previous = [{other,other+1} for other in result]
        if all(4*len(box & s) <= len(box | s) for s in previous):
            result.append(left)
    return result
same([keep([1,0,2]),keep([0,1,2])],[[1],[0,2]])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which score is best under the squared-difference cost?
- [ ] The largest cost
- [ ] A cost equal to the image width
- [x] Cost zero
> Every squared term is nonnegative and vanishes on an exact match.

? What does suppression compare in this lesson?
- [ ] A candidate with a hidden reference annotation
- [x] A candidate with previously retained boxes
- [ ] The number of rows with the number of columns
> Suppression can run before any reference is available.

? Why set a tie rule for this lab?
- [x] A different first choice can change the retained set.
- [ ] Ties change the template dimensions.
- [ ] A tie forces every proposed box to be correct.
> Greedy decisions are evaluated against the boxes already kept.
```
