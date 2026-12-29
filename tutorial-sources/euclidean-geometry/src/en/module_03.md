---
title: Area and the Pythagorean theorem
part: 1
minutes: 55
needs: Modules 1–2, expanding a square, square roots
lead: A roof panel changes shape while its base and height stay fixed. Explain why it needs the same amount of material, then rearrange four panels to prove a theorem about distance.
goals:
  - Use the perpendicular distance to the entire base line
  - Prove a squared-length identity by comparing areas
  - Prove the converse and use it to check a corner
---

## Which dimension counts as height? {#height}

Draw $A,B$ ten centimetres apart on a line. Draw a parallel line six centimetres above it and slide $C$ along that line. The edges $AC,BC$ change length. Does the area of $\triangle ABC$ change? Try a position where the foot $H$ of the perpendicular from $C$ falls beyond $B$.

We write $[ABC]$ for area. Take as starting rules that a rectangle of side lengths $b,h$ has area $bh$, congruent pieces have equal area and areas add when pieces do not overlap in their interiors. A diagonal divides a rectangle into two congruent right triangles by SSS, since opposite sides of a rectangle have equal lengths. Thus each has area $bh/2$.

::: theorem
For a triangle with base length $b$ and perpendicular height $h$ to the line of that base, the area is $bh/2$.
:::

::: proof
Set $b=AB$ and $h=CH$. For $H$ strictly between $A,B$, add the two right triangles. The sum is $(AH+HB)h/2=bh/2$. At an endpoint the original triangle is already right-angled.

If the order is $A,B,H$, subtract $[BHC]$ from $[AHC]$. The difference is $(AH-BH)h/2=bh/2$. Interchanging $A,B$ covers the other outside case.
:::

In our sliding example the area stays at $30$ square centimetres. Areas are measured in square units. A length of $30$ centimetres would describe a different quantity.

## Four copies in a square {#pythagoras}

Suppose a right triangle has legs $a,b>0$ and hypotenuse $c$, the side opposite its right angle. Draw a square of side $a+b$. Walking clockwise around its boundary, mark a point a distance $a$ along each side from the corner you just left. Join consecutive marks, including the last to the first.

Each corner now holds a right triangle with legs $a,b$, congruent to the original by SAS. The inner quadrilateral has four sides of length $c$. Equal sides alone could give a tilted rhombus. Check the angles too. At each mark one acute angle of each kind from the original triangle sits beside the inner angle on a straight line. The acute angles sum to $90^\circ$, leaving $90^\circ$ inside. The inner figure is a square.

::: theorem Pythagorean theorem
Compare the area of the large square with its five pieces.

$$
(a+b)^2=4\cdot\frac{ab}{2}+c^2.
$$

Expanding and subtracting $2ab$ gives $a^2+b^2=c^2$.
:::

::: widget name=square-dissection
Change the legs from $(3,4)$ to $(2,5)$. Both outer squares have the same area. Which pair of legs leaves the larger central square? Explain the difference by comparing the areas cut from the corners.
:::

## Checking a builder’s corner {#converse}

Mark points 3 and 4 metres along two straight walls from their common corner. The marks are 5 metres apart. The theorem above predicts this distance **if** the corner is right. Can we infer that the corner is right from the observed distance?

::: proof Converse
Suppose a triangle has positive side lengths $a,b,c$ with $a^2+b^2=c^2$. Construct a second triangle with perpendicular legs of lengths $a,b$. The theorem gives its third side as $\sqrt{a^2+b^2}=c$. SSS matches the original triangle to this right triangle. Thus the angle opposite $c$ is right. The $3,4,5$ wall test follows for exact measurements.
:::

::: compute The lost precision of a rounded measurement
Keep the legs from the corner at exactly 300 and 400 centimetres. Suppose the distance across is reported to the nearest ten centimetres. Compare three possible actual distances by calculating the squared-length difference in square centimetres.
```python
for d in (499, 500, 501):
    report = 10*((d+5)//10)
    difference = 300**2+400**2-d**2
    print(d, report, difference)
```
```output
499 500 999
500 500 0
501 500 -1001
```
All three distances give the same report. Only one proves a right angle. Keep the units and measurement resolution in a survey record. For more examples with exact integer lengths see [Number Theory](../number-theory/module_08_EN.html#primitive).
:::

## Exercises {#exercises}

:::: exercise An outside foot {#ex-3-1} ★
$AB=10$, $BH=3$ and the order is $A,B,H$. If $CH$ is perpendicular to the base line and has length 6, find $[ABC]$ by subtraction.
::: solution
The large triangle has area $13\cdot6/2=39$ and the part beyond $B$ has area $3\cdot6/2=9$. The difference is 30 square units.
```check
same(13*6/2-3*6/2,30)
```
:::
::::

:::: exercise An unknown height {#ex-3-2} ★★
An isosceles triangle has side lengths $13,13,10$. Find its area.
::: solution
By the perpendicular bisector theorem the apex is above the midpoint of the base of length 10. The altitude is $\sqrt{13^2-5^2}=12$, so the area is $10\cdot12/2=60$.
```check
same(13**2-5**2,12**2)
same(10*12/2,60)
```
:::
::::

:::: exercise Angle classification {#ex-3-3} ★★★
In $\triangle ABC$ put $AB=c$, $AC=b$, $BC=a$. Place $A$ at position 0, $B$ at $c$ and the perpendicular foot from $C$ at signed position $x$ along the base. Use the height $h$ to show that $a^2>b^2+c^2$ exactly when the angle at $A$ is obtuse.
::: solution nocheck
By Pythagoras $b^2=x^2+h^2$ and $a^2=(c-x)^2+h^2$, also valid when a horizontal leg vanishes. Thus $a^2-b^2-c^2=-2cx$, positive exactly for $x<0$. That puts the foot behind $A$, precisely the obtuse case. The same argument gives the acute case when the difference is negative.
:::
::::

## Check yourself {#quiz}

```quiz
? Which quantity stays fixed when the apex moves parallel to a fixed base?
- [ ] Both sloping side lengths
- [x] Area
- [ ] Perimeter
> Base and perpendicular height stay fixed.

? Why is the inner quadrilateral a square?
- [x] Its sides are equal and its angles are right
- [ ] Its sides are equal, which is sufficient by itself
- [ ] Its diagonals cross
> A rhombus can have non-right angles. The acute angles of the corner triangles supply the missing argument.

? Which result identifies a right angle from exact side lengths $5,12,13$?
- [ ] The triangle inequality alone
- [ ] The exterior angle rule alone
- [x] The converse of the Pythagorean theorem
> $5^2+12^2=13^2$, so the angle opposite 13 is right.
```
