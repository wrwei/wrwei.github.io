---
title: Power of a point and tangent lengths
part: 2
minutes: 65
needs: Modules 2–5, products and differences of squares
lead: A circular garden is cut by several straight paths through one gate. Explain why a product of distances stays fixed and use it to construct the tangents.
goals:
  - Derive the chord product using perpendiculars and Pythagoras
  - Keep track of the sign inside and outside the circle
  - Construct the two tangent points from an exterior point
---

## A gate and two paths {#gate}

From a gate $P$ outside a circle a path enters the garden after 3 metres and leaves it after 12 metres, both distances measured from $P$. A second path enters after 4 metres. How far from the gate does it leave? Mistaking a distance from the gate for a distance **inside** the garden gives a different answer.

A line meeting a circle in two distinct points $A,B$ is a **secant**. Let $O$ be the centre and $r$ the radius. The midpoint $H$ of the chord $AB$ is the foot of the perpendicular from $O$ to the line, by [the perpendicular bisector theorem](module_02_EN.html#locus). If the line passes through $O$, take $H=O$ directly. Thus

$$
HA^2=HB^2=r^2-OH^2.
$$

## One calculation, two cases {#power}

::: definition Power of a point
The **power** of $P$ with respect to the circle is $OP^2-r^2$. It is positive outside, zero on the circle and negative inside. Power has units of length squared.
:::

Take a secant through $P$ and put $u=PH$ and $v=AH$. By Pythagoras, including the limiting cases of zero horizontal or vertical distance,

$$
OP^2-r^2=(u^2+OH^2)-(v^2+OH^2)=u^2-v^2.
$$

* **Outside**, $u>v$. The distances from $P$ to the near and far endpoints are $u-v$ and $u+v$. Their product is $OP^2-r^2$.
* **Inside**, $u<v$. The distances to the endpoints are $v-u$ and $v+u$, in some order. Their positive product is $r^2-OP^2$, the negative of the power.
* **On the circle**, one distance is zero and the product vanishes.

The right side is independent of which secant we chose. Back at the gate, the product is $3\cdot12=36$ square metres. The second path therefore leaves at $36/4=9$ metres from the gate. It spends $9-4=5$ metres inside the garden.

::: example A second proof for crossing chords nocheck
Let chords $AB$ and $CD$ meet at $P$ inside the circle, with $A,C,B,D$ in order around the circle. The angles $APC,DPB$ are vertically opposite. The angles $PAC,PDB$ both see chord $BC$ from the same arc. Thus $\triangle APC$ and $\triangle DPB$ are similar. Their corresponding sides give $PA/PD=PC/PB$, or $PA\cdot PB=PC\cdot PD$. This proof makes no use of the centre.
:::

## The path that just touches {#tangent}

A **tangent** is a line meeting the circle at exactly one point $T$. Drop a perpendicular from $O$ to a line, with foot $H$. Every point $X$ on the line satisfies $OX^2=OH^2+HX^2$. If $OH<r$ there are two solutions to $OX=r$, one on either side of $H$. If $OH>r$ there are none. So tangency occurs just when $OH=r$ and $H=T$. In particular, a tangent is perpendicular to the radius at the contact point. The same argument applies to a line through the centre by taking $H=O$.

::: theorem Tangent and secant lengths
For an exterior point $P$, a tangent $PT$ and a secant through $P$ meeting the circle at $A,B$ satisfy

$$
PT^2=OP^2-r^2=PA\cdot PB.
$$
:::

The first equality is Pythagoras in $\triangle OTP$. The second was proved above. Both tangent lengths are therefore equal. To **construct** the contact points, draw the circle with diameter $OP$. It meets the given circle twice because $0<r<OP$ and the midpoint of $OP$ is at distance $OP/2$ from $O$. At each intersection $T$, Thales’ theorem gives $\angle OTP=90^\circ$. Conversely every contact point satisfies this condition and lies on the diameter circle. This also proves we have found all the tangents.

::: compute Which reports are consistent?
The gate is $7.5$ metres from the centre of a garden of radius $4.5$. Check four pairs giving the distance to entry and the length travelled **inside**. Double each distance so that the calculation uses only integers.
```python
four_power = 15**2-9**2
for near, inside in [(3, 9), (4, 5), (2, 16), (6, 0)]:
    far = near+inside
    print(near, far, 4*near*far == four_power, 0 < inside <= 9)
```
```output
3 12 True True
4 9 True True
2 18 True False
6 6 True False
```
The distance product is necessary but it does not check every condition. A proposed near distance must lie between $OP-r$ and the tangent length, with the latter excluded for a true secant. The last row describes the tangent limit. The third has the right product but its near distance is too short and its proposed chord is longer than a diameter.
:::

::: widget name=garden
The radius is $4.5$. For $OP=7.5$ start at $0^\circ$ and rotate the line. While the line still cuts the circle twice, the distances change. What happens to their product? Now set $OP=9$ and the angle to $30^\circ$ for a tangent. Finish with $OP=3$ and compare the sign of the power with the sign of the distance product. The readouts round each distance and the product separately to three decimal places.
:::

## Exercises {#exercises}

:::: exercise Measure from the same point {#ex-6-1} ★
A secant first travels 5 units outside a circle and then 15 units inside. Find the tangent length from its starting point.
::: solution
The near and far distances are $5$ and $5+15=20$. Hence the tangent length is $\sqrt{5\cdot20}=10$.
```check
same(5*(5+15),10**2)
```
:::
::::

:::: exercise Two signs {#ex-6-2} ★★
A point $P$ is 3 units from the centre of a circle of radius 5. What is its power? If one chord through $P$ is divided into lengths 4 and $x$, find $x$.
::: solution
The power is $9-25=-16$. The positive product is $16$, so $4x=16$ and $x=4$. This chord has $P$ as midpoint.
```check
same(5**2-3**2,4*4)
```
:::
::::

:::: exercise A locus of equal powers {#ex-6-3} ★★★
Two circles have equal radii and different centres $O_1,O_2$. Find the locus of points of equal power. Do the circles have to meet?
::: solution nocheck
Cancel the common squared radius. Equality of the squared distances is equivalent to equality of the distances, so the locus is the perpendicular bisector of $O_1O_2$. The argument never requires an intersection.
:::
::::

## Check yourself {#quiz}

```quiz
? Which number is negative when $P$ lies strictly inside?
- [ ] $PA\cdot PB$ for ordinary distances
- [ ] $OP^2+r^2$
- [x] $OP^2-r^2$
> Inside, the radius is larger than the centre distance.

? The tangent from an exterior point $P$ touches the circle at $T$. Which angle is right?
- [ ] $\angle OPT$
- [x] $\angle OTP$
- [ ] $\angle TOP$
> The radius to the contact point is perpendicular to the tangent.

? The chord length is 8 in a circle of radius 5. How far is its line from the centre?
- [x] $3$
- [ ] $4$
- [ ] $1$
> Use the half-chord of length 4, giving $\sqrt{25-16}=3$.
```
