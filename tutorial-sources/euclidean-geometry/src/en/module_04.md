---
title: Similarity, scale and indirect measurement
part: 2
minutes: 60
needs: Modules 1–3 and ratios
lead: Use a short stick to measure a tall tree. Prove why the ratios work, then find the error caused by measuring only the visible end of a shadow.
goals:
  - Derive the parallel intercept rule from areas
  - Match corresponding sides using angles
  - Explain the square factor in area scaling
---

## Two shadows {#shadows}

A vertical stick $1.5$ metres tall casts a shadow $2$ metres long. A nearby tree casts a shadow $14$ metres long at the same instant. A field notebook gives a height of $10.5$ metres. What did the observer assume?

Use level ground, a vertical tree and parallel sunlight. In a vertical section each shadow forms the base of a right triangle. Both triangles have the same acute angle where a sun ray meets the ground. Their third angles agree by the angle sum. The missing step is why equal angles imply proportional sides.

## A small triangle inside a large one {#parallel}

In $\triangle ABC$ mark $D$ strictly between $A,B$. Through $D$ draw the parallel to $BC$, meeting $AC$ at $E$. Picture $A$ above the base $BC$. Join $BE$ and $CD$.

::: theorem Parallel sections
$$
\frac{AD}{AB}=\frac{AE}{AC}=\frac{DE}{BC}.
$$
:::

::: proof
The triangles $BDE,CDE$ have the same base $DE$. Their opposite vertices lie on the same parallel to it, so they have equal heights and equal areas. Add $[ADE]$ to each. It follows that $[ABE]=[ACD]$.

Divide by $[ABC]$. Using the bases $AE,AC$ with common vertex $B$ gives the ratio on one side. Using $AD,AB$ with common vertex $C$ gives the other.

$$
\frac{AE}{AC}=\frac{[ABE]}{[ABC]}
=\frac{[ACD]}{[ABC]}=\frac{AD}{AB}.
$$

For the remaining ratio, draw the parallel to $AB$ through $E$, meeting $BC$ at $F$. Opposite sides of the parallelogram $DBFE$ agree, so $DE=BF$. This equality follows by cutting along $DF$ and using alternate angles and ASA. Apply the ratio just proved from vertex $C$ to the parallel $EF$. It gives $CF/CB=CE/CA$. Subtract both ratios from one to obtain $BF/BC=AE/AC$.
:::

## Equal angles determine the scale ratios {#scale}

Two triangles are **similar** if their corresponding angles agree and their corresponding sides have a common positive ratio. It is enough to know two pairs of angles agree. This is the **AA criterion**.

To see why, the third angles agree by the triangle sum. Compare a pair of corresponding sides. If they are equal, ASA gives congruence. Otherwise let $AB$ be the longer of the two and mark the shorter length as $AD$. Construct $E$ as above. The angles of $\triangle ADE$ match those of $\triangle ABC$ by parallelism, so ASA makes $\triangle ADE$ congruent to the smaller triangle. The parallel section theorem now gives every side ratio.

If the ratio of each shorter side to its longer counterpart is $k$, meaning $AD=k\,AB$, then the area fraction is $k^2$. Indeed, $[ADE]/[ABE]=AD/AB=k$ by the common height from $E$, and $[ABE]/[ABC]=AE/AC=k$ by the common height from $B$. Multiply the two equalities. Reversing the comparison also handles enlargements.

::: example Match the heights to the heights nocheck
Let the unknown tree height be $h$. Write a ratio of two **heights** and a ratio of two **shadows**, in the same order. Then $h/1.5=14/2$, so $h=10.5$ metres. The two triangle areas have ratio $7^2=49$.
:::

::: compute Missing the beginning of a shadow
A fence hides the first part of the tree shadow. The visible part measures 14 metres. Compare possible hidden lengths using exact fractions.
```python
from fractions import Fraction

stick = Fraction(3, 2)
for hidden in range(3):
    scale = Fraction(14+hidden, 2)
    print(hidden, stick*scale, scale**2)
```
```output
0 21/2 49
1 45/4 225/4
2 12 64
```
If the hidden length is known only to lie between 0 and 2 metres, the heights at the endpoints give rigorous lower and upper bounds under our model. This follows because height increases with total shadow length. The calculation cannot correct a leaning stick or a sloping field.
:::

::: widget name=parallel-section
The base is 14 and the full height is 10. Vary $k$ and try to make the smaller triangle occupy a quarter of the total area. Now slide the apex sideways. Which lengths change while the area fractions stay put?
:::

## Exercises {#exercises}

:::: exercise A midpoint {#ex-4-1} ★
Let $D$ be the midpoint of $AB$ and $DE$ parallel to $BC$ as above. Find $AE/AC$, $DE/BC$ and $[ADE]/[ABC]$.
::: solution
The common length ratio is $AD/AB=1/2$, giving $1/2$ for both requested length ratios. The area ratio is $1/4$.
```check
same((1/2)**2,1/4)
```
:::
::::

:::: exercise A reversed ratio {#ex-4-2} ★★
A student writes $h/1.5=2/14$ for a tree with a 14-metre shadow. Explain the error without solving the equation.
::: solution nocheck
On the left, the tree’s height is divided by the stick’s height. On the right, the shadows are compared in the reverse order. A longer shadow here belongs to a taller object. The displayed right side is less than one and would make the tree shorter than the stick.
:::
::::

:::: exercise An altitude to the hypotenuse {#ex-4-3} ★★★
In a right triangle $ABC$ with right angle at $C$, drop $CH$ to the hypotenuse. Prove $CH^2=AH\cdot HB$ and find $CH$ if the two segments are 4 and 9.
::: solution
The two smaller triangles are right at $H$, and $\angle CAH=\angle BCH$ since both complement $\angle CBH$. Thus $\triangle AHC$ is similar to $\triangle CHB$. The matched sides give $AH/CH=CH/HB$. Multiply through, then take the positive square root of 36 to get 6.
```check
same(4*9,6**2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which data alone guarantee similarity of two triangles?
- [ ] A single equal angle
- [ ] Equal areas
- [x] Two equal pairs of corresponding angles
> The angle sum fixes the last pair, and the parallel section proof gives the ratios.

? A model has length scale $1/20$. What is its area scale for a similar triangular face?
- [ ] $1/20$
- [x] $1/400$
- [ ] $1/40$
> Two factors of $1/20$ enter the area comparison.

? Which triangles have equal area in the opening parallel section proof?
- [x] $BDE$ and $CDE$
- [ ] $ADE$ and $ABC$
- [ ] $ADE$ and $BDE$ for every $D$
> They have base $DE$ and the same height between the parallel lines.
```
