---
title: Computer vision reference sheet
lead: Keep the coordinate convention, the unit of evaluation and the direction of each threshold beside the numbers.
---

## Pixels and boxes {#coordinates}

Read `image[y][x]` with zero-based indices. The origin is the top left image corner. Right and down are positive. Pixel $(x,y)$ has centre $(x+0.5,y+0.5)$. A [half-open box](module_01_EN.html#coordinates) $(l,t,r,b)$ covers cells with $l\le x<r$ and $t\le y<b$. Its area is $(r-l)(b-t)$. To recover full-image coordinates from a crop, add the crop origin to both corners.

For a nonempty set of whole cells, take minimum column and row as the left and top edges. Add one to the maximum column and row for the right and bottom edges. With uniform horizontal and vertical scales $s_x,s_y$ in millimetres per pixel, a fully covered set of $n$ cells has area $ns_xs_y$ square millimetres.

## Local measurements and regions {#pixels}

| Operation | Calculation | Assumption to check |
| --- | --- | --- |
| Horizontal forward difference | $v_{i+1}-v_i$ | Both columns exist |
| Average a block of $n$ cells | $\sum_i v_i/n$ | Equal weights and $n>0$ |
| Foreground selection | $I(x,y)\ge t$ | Higher means brighter, equality included |
| 4-neighbour step | $\lvert\Delta x\rvert+\lvert\Delta y\rvert=1$ | Shared edge |
| 8-neighbour step | $\max(\lvert\Delta x\rvert,\lvert\Delta y\rvert)=1$ | Shared edge or corner |

Keep each [connected component](module_04_EN.html#neighbours) of size at least $m$. The number of retained regions gives an object count only under an assumption of one region per piece. A region's pixel area can be smaller than its enclosing box area.

## Sliding windows and overlap {#detection}

For a [template](module_05_EN.html#template) of width $w$ and height $h$ fitting an image of width $W$ and height $H$, scanning with unit stride and no padding gives $(W-w+1)(H-h+1)$ placements. The cost at a placement is the sum of squared differences over corresponding cells. Smaller costs rank first.

Let $A_1,A_2$ denote two box areas. Write $[z]_+=\max(0,z)$. Compute the intersection area $J$ by clipping each side length separately. The union area is $U=A_1+A_2-J$.

$$
J=[\min(r_1,r_2)-\max(l_1,l_2)]_+\,[\min(b_1,b_2)-\max(t_1,t_2)]_+.
$$

For $U>0$, box IoU is $J/U$. [Suppression](module_05_EN.html#suppress) removes a later prediction when its IoU with a retained prediction exceeds $\tau$. [Evaluation](module_06_EN.html#rule) accepts the best unused reference when its IoU reaches $\alpha$. Both depend on the specified ordering.

## Report the unit with the result {#scores}

For pixels, $TP,FP,FN$ count overlapping, extra and missing foreground cells. Foreground IoU is $TP/(TP+FP+FN)$. For objects, count matched pairs, unmatched predictions and unmatched references respectively. Within either unit, precision is $TP/(TP+FP)$ and recall is $TP/(TP+FN)$. Pool by summing counts before division. Mark a ratio undefined if its denominator is zero.
