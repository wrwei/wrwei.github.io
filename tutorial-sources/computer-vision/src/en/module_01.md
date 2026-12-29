---
title: Where is the tile in this photograph?
part: 1
minutes: 45
needs: Python lists, indexing and rectangles
lead: A mosaic workshop wants a list of glass tiles on a dark mat. A volunteer crops the first tile correctly but draws its outline two columns too far left. Recover the missing coordinates.
goals:
  - Distinguish an image label, an object box and a pixel mask
  - Translate between row and column indices and planar coordinates
  - Map measurements in a crop back to the original image
---

## What should the camera return? {#task}

The workshop photographs leftover glass tiles from above before sorting them by hand. A tray can be empty or contain several pieces. If a program returns one answer saying “tiles present”, it has performed **classification** for the whole image. The staff also want one location per piece. This is an **object detection** task. They may additionally want the visible glass area, including irregular edges. That calls for **segmentation**, a label at every pixel.

We will use tiny synthetic images so every value can be checked by hand. Each pixel stores one grayscale intensity from 0 to 9. Larger numbers mean brighter cells. A bright value is a measurement. Calling it glass is an interpretation that may fail on a reflection. This first image has four rows and seven columns. The headings are indices, outside the image.

| Row / column | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| 1 | 1 | 1 | 1 | 8 | 7 | 1 | 1 |
| 2 | 1 | 1 | 1 | 9 | 8 | 1 | 1 |
| 3 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |

## Name the boundaries and centres {#coordinates}

Set the origin at the upper left corner of the image. Let $x$ grow to the right and $y$ downwards. The pixel in row $r$, column $c$ occupies $[c,c+1)\times[r,r+1)$ and has centre $(c+0.5,r+0.5)$. In code, `image[r][c]` reads a row first. For example, the 9 lies at row 2, column 3 with centre $(3.5,2.5)$. Compare the [scikit-image indexing guide](https://scikit-image.org/docs/stable/user_guide/numpy_images.html) when moving from lists to arrays.

Write an axis-aligned box as $(x_0,y_0,x_1,y_1)$. Use integer boundaries. Include columns from $x_0$ up to but excluding $x_1$, and apply the same rule to rows. This **half-open** convention makes the width $x_1-x_0$ and height $y_1-y_0$. The four bright cells occupy $(3,1,5,3)$. Its right boundary is 5 even though its last column is 4.

## Carry the origin through a crop {#crop}

::: compute Find the tile in a crop and check the original pixels
```python
image = [[int(v) for v in row] for row in
         ('1111111','1118711','1119811','1111111')]

def crop(frame, box):
    x0,y0,x1,y1 = box
    assert 0 <= x0 < x1 <= len(frame[0])
    assert 0 <= y0 < y1 <= len(frame)
    return [row[x0:x1] for row in frame[y0:y1]]

def translate(box, dx, dy):
    x0,y0,x1,y1 = box
    return x0+dx, y0+dy, x1+dx, y1+dy

window = (2,0,6,4)
local = (1,1,3,3)
small = crop(image, window)
original = translate(local, *window[:2])
tile = crop(image, original)
print(len(image), len(image[0]), image[2][3])
print(original, tile)
print(crop(image, local))
assert tile == crop(small, local)
assert translate(original,-2,0) == local
```
```output
4 7 9
(3, 1, 5, 3) [[8, 7], [9, 8]]
[[1, 1], [1, 1]]
```
The volunteer measured the correct box inside a window whose left edge was column 2. Both horizontal boundaries need that offset. Reusing the local coordinates on the full image selects only background. Checking the dimensions alone would miss the error because both crops have shape $2\times2$.
:::

## How can we estimate the real area? {#scale}

Suppose a ruler on the flat mat spans 20 mm over ten pixels, and assume a uniform scale in both directions. One pixel covers $2^2=4$ square millimetres. A fully covered four-pixel square represents 16 square millimetres. This estimate assumes a front-facing plane, negligible distortion, and known coverage of the boundary cells. A tilted camera can make one end of the mat appear smaller. A single ruler reading then cannot establish the same scale everywhere.

## Exercises {#exercises}

:::: exercise Read one cell {#ex-1-1} ★
What is the centre of the cell with intensity 7? What does `image[1][4]` return?
::: solution
The cell is in row 1 and column 4. Its centre is $(4.5,1.5)$, and the lookup returns 7.
```check
same([4+0.5,1+0.5,int('1118711'[4])],[4.5,1.5,7])
```
:::
::::

:::: exercise Restore both coordinates {#ex-1-2} ★★
A second crop starts at $(2,1)$. What local box represents the original tile? Check its area.
::: solution
Subtract two horizontally and one vertically from both corners to get $(1,0,3,2)$. It still covers four cells.
```check
same([u-v for u,v in zip((3,1,5,3),(2,1,2,1))]+[(3-1)*(2-0)],[1,0,3,2,4])
```
:::
::::

:::: exercise Question a box measurement {#ex-1-3} ★★★
At the same scale, an L-shaped piece covers three of the four cells in its tight box. By what fraction of its true area does the full box overstate it?
::: solution
The piece covers 12 square millimetres and the box 16. Divide the excess by the piece area to obtain $(16-12)/12=1/3$. This motivates a pixel mask.
```check
same(Rational((4-3)*2**2,3*2**2),Rational(1,3))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which task returns one box per tile?
- [ ] Whole-image classification
- [x] Object detection
- [ ] Measuring the mean intensity
> Each output must locate a particular piece.

? What is the width of a box spanning columns 3 and 4 only?
- [x] 2
- [ ] 1
- [ ] 3
> Its exclusive right boundary is 5.

? Which quantity survives a pure translation without clipping?
- [ ] The left boundary after a horizontal shift of two
- [ ] The row index after a vertical shift of one
- [x] The area of the box
> Both ends of each interval move by the same amount.
```
