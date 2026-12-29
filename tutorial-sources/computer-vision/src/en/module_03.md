---
title: Which pixels are glass?
part: 2
minutes: 55
needs: Intensity values, sets and fractions
lead: A bright fleck on the mat looks more like glass than the shaded tile does. Move a threshold through the image, then measure what was lost and what slipped through.
goals:
  - Define a binary foreground mask and an independent reference
  - Calculate pixel precision, recall and intersection over union
  - Identify what a good foreground score leaves unresolved
---

## A six-row work mat {#scene}

Three square tiles lie on the mat. Hand measurements give their [half-open boxes](module_01_EN.html#coordinates) as $A=(1,1,3,3)$, $B=(4,1,6,3)$ and $C=(6,3,8,5)$. In this example, each tile completely fills its box. Mark those twelve cells as the reference foreground $G$. We know these locations from the layout used to construct the example. They stay fixed as we change the image processing.

| Row / column | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |
| 1 | 1 | 9 | 9 | 5 | 8 | 8 | 1 | 1 | 1 |
| 2 | 1 | 9 | 9 | 1 | 8 | 8 | 1 | 1 | 1 |
| 3 | 1 | 1 | 1 | 1 | 1 | 1 | 6 | 6 | 1 |
| 4 | 1 | 1 | 1 | 1 | 1 | 1 | 6 | 6 | 1 |
| 5 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |

The 7 in the upper right is a fleck on the mat. The 5 between A and B is a reflection on the background. C sits in shade and has intensity 6. This matters because a global brightness cutoff high enough to remove the 7 also removes all of C. A more accurate sensor measuring the same intensities would leave this ambiguity in the decision rule.

## Make one decision per cell {#mask}

In **semantic segmentation** we assign a category to each pixel. Here there are two categories, glass and background. For intensity $I(x,y)$, thresholding gives the binary mask $M_t(x,y)=1$ if $I(x,y)\ge t$ and zero otherwise. We also write $M_t$ for the set of selected positions. Use the same coordinate system as the reference. A threshold means very little unless its scale, comparison direction and treatment of equality are recorded.

The [scikit-image thresholding guide](https://scikit-image.org/docs/stable/auto_examples/applications/plot_thresholding_guide.html) compares global and local methods. A local threshold can vary with the surrounding brightness. Our fixed cutoff makes each failure easy to trace. A learned segmentation model can produce a different score at each position using surrounding features. Once its scores have been converted to a binary mask, the same evaluation applies.

## Count the right cells {#overlap}

Let $TP$ count selected glass cells, $FP$ selected background cells and $FN$ missed glass cells. Pixel **precision** measures the glass fraction of the selection, $TP/(TP+FP)$. Pixel **recall** measures the selected fraction of the glass, $TP/(TP+FN)$. Report an undefined ratio when its denominator is zero.

**Intersection over union** (IoU), also called the [Jaccard index](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.jaccard_score.html), counts overlap once and ignores correctly rejected background. The union includes every cell selected by either mask.

$$
\operatorname{IoU}(M_t,G)=\frac{\lvert M_t\cap G\rvert}{\lvert M_t\cup G\rvert}=\frac{TP}{TP+FP+FN}.
$$

::: compute Sweep the cutoff without changing the reference
```python
from fractions import Fraction

image = ['111111117','199588111','199188111',
         '111111661','111111661','111111111']
boxes = [(1,1,3,3),(4,1,6,3),(6,3,8,5)]
glass = {(x,y) for left,top,right,bottom in boxes
         for y in range(top,bottom) for x in range(left,right)}
assert len(glass) == 12

def segment(level):
    return {(x,y) for y,row in enumerate(image)
            for x,v in enumerate(row) if int(v) >= level}

def ratio(n,d):
    return Fraction(n,d) if d else None

for level in [5,6,7,8,10]:
    mask = segment(level)
    tp = len(mask & glass)
    fp, fn = len(mask-glass), len(glass-mask)
    print(level, tp, fp, fn, ratio(tp,tp+fp), ratio(tp,tp+fn),
          ratio(tp,len(mask | glass)))
    assert tp+fp+fn == len(mask | glass)
```
```output
5 12 2 0 6/7 1 6/7
6 12 1 0 12/13 1 12/13
7 8 1 4 8/9 2/3 8/13
8 8 0 4 1 2/3 2/3
10 0 0 12 None 0 0
```
Read each line as threshold, three counts, precision, recall and IoU. At 6 the mask misses nothing and selects just one background cell. At 7 it still selects the fleck but misses all four cells of C. Threshold 10 deliberately produces an empty selection. Its precision is undefined and its IoU is zero because the reference is nonempty.
:::

## Are the pieces separate? {#instances}

At threshold 5, two background errors have different consequences. The fleck sits alone. The reflection connects A to B through a chain of bright cells. IoU counts each mistake as one pixel. A person counting pieces may care more about the connection. In [Module 4](module_04_EN.html#experiment) you can change the neighbours used to define one piece without changing a single selected cell.

## Exercises {#exercises}

:::: exercise Include equality {#ex-3-1} ★
At threshold 6, what are precision and recall if the test is accidentally changed to strict greater than?
::: solution
The four cells equal to 6 disappear. Eight glass cells and the fleck remain. Precision is $8/9$ and recall is $8/12=2/3$.
```check
same([Rational(sum(v>6 for v in [9,8,6]*4),sum(v>6 for v in [9,8,6]*4+[5,7])),Rational(8,12)],[Rational(8,9),Rational(2,3)])
```
:::
::::

:::: exercise An empty prediction {#ex-3-2} ★★
Call all 54 cells background. What are the pixel accuracy and foreground IoU?
::: solution
Forty-two backgrounds are correct. Accuracy is $42/54=7/9$. The intersection is empty and the union has size 12, giving zero IoU.
```check
same([Rational(54-12,54),Rational(0,12)],[Rational(7,9),0])
```
:::
::::

:::: exercise Can one threshold be perfect? {#ex-3-3} ★★★
Prove that no real threshold with our comparison rule can achieve IoU one on this image. Identify every threshold attaining the best IoU.
::: solution
Keeping C requires $t\le6$, while rejecting the fleck requires $t>7$. For $5<t\le6$ only the fleck is wrong, giving $12/13$. Lower thresholds also include the reflection. Higher thresholds miss at least four glass cells, limiting IoU to $8/12$.
```check
glass = [9,8,6]*4
background = [1]*40+[5,7]
scores = {level:Rational(sum(v>=level for v in glass),12+sum(v>=level for v in background))
          for level in range(1,11)}
same(max(scores.values()),Rational(12,13))
same([level for level in scores if scores[level]==max(scores.values())],[6])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which cells are included in the foreground union?
- [x] All positions selected by at least one mask
- [ ] Only correctly selected glass
- [ ] Only correctly rejected background
> A missed reference pixel still contributes to the union.

? What remains fixed in this sweep?
- [ ] The predicted area
- [ ] The number of false positives
- [x] The independently specified reference mask
> The physical arrangement defines the target throughout the comparison.

? Can a semantic mask alone distinguish two touching glass pieces in every image?
- [ ] Yes, every foreground cell has a unique object ID.
- [x] No, the shared class can hide their internal boundary.
- [ ] Yes, high recall forces distinct labels.
> Two layouts can cover exactly the same set of glass pixels.
```
