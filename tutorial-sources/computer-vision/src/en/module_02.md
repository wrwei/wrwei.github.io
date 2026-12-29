---
title: What disappears in a thumbnail?
part: 1
minutes: 50
needs: Pixel coordinates and averages
lead: A striped sample looks uniformly dark in one preview and uniformly bright in another. The camera moved by one pixel. Measure how sampling, smoothing and the treatment of borders change the evidence.
goals:
  - Expose aliasing by changing the sampling offset
  - Compute local averages and signed differences
  - Test whether filtering preserves the features needed for the task
---

## Which pixels reach the preview? {#sample}

To make a half-width preview, keep every other column of a row. With alternating values $(1,9,1,9,1,9,1,9)$, starting at column 0 returns four ones. Starting at column 1 returns four nines. The stripe pattern gives exactly the same first preview as a constant dark strip. This loss of distinction is an example of **aliasing**. No procedure seeing just those four ones can always tell which input produced them.

Try replacing each adjacent pair by its mean before reducing the width. Each pair contributes 5, so shifting this alternating pattern by one pixel leaves the preview unchanged. It captures average brightness while discarding the stripes. In two dimensions the analogous $2\times2$ box average uses four cells per output. This particular filter suppresses the alternating pattern. Other fine patterns can still alias. See the [scikit-image resizing notes](https://scikit-image.org/docs/stable/api/skimage.transform.html#skimage.transform.resize) on filtering before reducing resolution.

## An edge has a direction {#difference}

Take the row $(1,1,9,9,1,1)$ across one tile. With $v_i$ denoting the value at column $i$, compute the forward difference $d_i=v_{i+1}-v_i$. It estimates change at the boundary between the cells. The five values are $(0,8,0,-8,0)$. The first jump enters a brighter strip and the second leaves it. Taking absolute values preserves edge strength but erases the direction of the change.

A horizontal difference is sensitive to an edge that runs vertically across the mat. To detect a horizontal edge, compare vertically adjacent rows instead. Adding a constant brightness offset everywhere cancels in a difference as long as the numbers are not clipped. Multiplying all intensities by two doubles the differences under the same condition.

## A speck or a narrow tile? {#filter}

A reflection can create a single bright cell. A **median filter** sorts the neighbouring values and takes the middle one for an odd-sized window. In $(1,9,1)$ the median is 1, whereas the mean is $11/3$. If the central cell really is a narrow piece of glass, restoring the background there is an error. Use a test with known objects before applying a filter to every tray.

::: compute Compare sampling offsets, differences and medians
```python
from statistics import median

stripes = [1,9]*4
print(stripes[::2], stripes[1::2])
print([(a+b)/2 for a,b in zip(stripes[::2],stripes[1::2])])

def differences(row):
    return [b-a for a,b in zip(row,row[1:])]

def middle(row, border):
    left, right = (row[0],row[-1]) if border == 'repeat' else (0,0)
    padded = [left] + row + [right]
    return [median(padded[i:i+3]) for i in range(len(row))]

row = [1,1,9,9,1,1]
print(differences(row))
assert differences([v-1 for v in row]) == differences(row)
test = [9,1,1,9,1,1,9,9,1]
for mode in ['repeat','zero']:
    print(mode, middle(test,mode))
```
```output
[1, 1, 1, 1] [9, 9, 9, 9]
[5.0, 5.0, 5.0, 5.0]
[0, 8, 0, -8, 0]
repeat [9, 1, 1, 1, 1, 1, 9, 9, 1]
zero [1, 1, 1, 1, 1, 1, 9, 9, 1]
```
The middle isolated 9 vanishes with either border rule. The adjacent pair of nines survives because each member has a majority of bright neighbours when the centre is included. For the first pixel, repeating the edge makes the window $(9,9,1)$, while zero padding gives $(0,9,1)$. The output changes even though the camera values agree.
:::

## Measure at the intended resolution {#choice}

Suppose a block contains one 9 and three ones. Its mean is 3. A brightness threshold of 6 applied after averaging will miss the bright pixel. Thresholding first and averaging the binary decisions gives $1/4$, the fraction selected in that block. Choose the order according to what an output pixel should mean. For a preview, a smooth intensity may help. For measuring a small feature, retain the original samples whenever possible.

## Exercises {#exercises}

:::: exercise Reconstruct a row {#ex-2-1} ★
A row starts with 2. Its differences are $(0,5,0,-5)$. Recover the five values.
::: solution
Add each difference to the previous value, giving $(2,2,7,7,2)$. Without the first value a common offset remains undetermined.
```check
same([2+sum([0,5,0,-5][:i]) for i in range(5)],[2,2,7,7,2])
```
:::
::::

:::: exercise A block with two bright cells {#ex-2-2} ★★
A block contains $(9,9,1,1)$. Compare the decision on its mean at threshold 6 with the proportion selected before averaging. Include equality in the foreground.
::: solution
The mean is 5 and the block fails the threshold. At full resolution two out of four pass, giving $1/2$.
```check
same([int(sum([9,9,1,1])>=4*6),Rational(sum(v>=6 for v in [9,9,1,1]),4)],[0,Rational(1,2)])
```
:::
::::

:::: exercise Find a failure of offset invariance {#ex-2-3} ★★★
Add 3 to $(6,9)$, then cap the values at 9. Compare the difference before and after. Which assumption failed?
::: solution
The original difference is 3. The stored pair becomes $(9,9)$ and the difference is zero. Clipping prevented the second pixel from receiving the same increase.
```check
same([9-6,min(9+3,9)-min(6+3,9)],[3,0])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which operation suppresses the alternating pattern before halving the width?
- [ ] Starting one column later
- [ ] Discarding all even columns
- [x] Averaging adjacent pairs
> Every pair contains one bright and one dark sample.

? What does a negative forward difference indicate?
- [ ] The next cell is brighter.
- [x] The next cell is darker.
- [ ] The cell belongs to a tile.
> The definition subtracts the current value from the next.

? Why can a median filter erase a genuine feature?
- [x] The feature can be a minority inside its window.
- [ ] A median always equals zero.
- [ ] It always halves the row length.
> An isolated bright pixel and a reflection can have identical local measurements.
```
