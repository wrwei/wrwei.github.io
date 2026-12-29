---
title: Congruence and perpendicular bisectors
part: 1
minutes: 55
needs: Module 1, measuring lengths
lead: Two villages want a well equally far from each. Find every possible site and construct the line of sites with straightedge and compass.
goals:
  - Match vertices before invoking congruence
  - Prove both directions of the equal-distance criterion
  - Explain why four hinged bars can move and three cannot
---

## What determines a triangle? {#rigid}

Pin the ends of three rigid bars together to make a triangle. Could you flatten it a little without stretching a bar? Four bars can change shape at the hinges. A diagonal brace often fixes the problem. We need a precise test for when two triangles have the same shape **and** size.

Two figures are **congruent** if a rigid motion carries one onto the other. We allow translations, rotations and reflections. These preserve lengths and angles. Write $\triangle ABC\cong\triangle PQR$ when the matches are $A$ with $P$, $B$ with $Q$, $C$ with $R$. This notation tells us, for instance, that $BC=QR$.

We use the following basic construction facts of Euclidean geometry. A point at a fixed positive distance from a centre lies on a circle. Two circles with distinct centres have at most two intersections, one on each side of the line of centres if there are two. For radii $r,s$ and centre distance $d$, two distinct intersections occur precisely when

$$
|r-s|<d<r+s.
$$

At either equality the three points line up. Beyond these limits the circles either miss externally or one sits entirely inside the other. These strict inequalities are also the **triangle inequalities** for positive side lengths $d,r,s$. In particular, a bent two-segment route is strictly longer than the straight segment joining its ends. For collinear points $A,P,B$, equality $AP+PB=AB$ occurs exactly when $P$ lies on segment $AB$.

## Three useful tests {#tests}

* **SSS, three sides.** Lay one side over its equal partner. The remaining vertex sits at the intersection of two circles with known radii. Reflection across the base exchanges the two possible positions, so they give congruent triangles. This explains the rigid frame.
* **SAS, two sides and the included angle.** Match the common vertex and one ray. If needed reflect to put the second rays on the same side. Equality of the included angles aligns these rays. The two distances now locate the other vertices.
* **ASA, two angles and the side between them.** Match that side. After choosing the same half-plane the angles determine two rays. They meet in just one point for a nondegenerate triangle.

::: example Why the included angle matters nocheck
Put $A$ outside a circle centred at $B$. Draw a ray from $A$ cutting through the circle at $C$ and $D$, missing the centre. Then $AB$ is shared, $BC=BD$ and the angles at $A$ are equal. Yet $AC\ne AD$. The known angle sits opposite the known radius. Two sides and this non-included angle can give two different triangles.
:::

Why can four bars move? Take four bars of length 5 and choose the distance $d$ between two opposite hinges. For any $0<d<10$, two circles of radius 5 centred at these hinges meet at two points. Use these as the other hinges. Varying $d$ changes the shape continuously while keeping all four bar lengths fixed. A rigid brace joining the original hinges fixes $d$, leaving two triangles determined by SSS.

One short consequence of SSS is worth remembering. If $AB=AC$, compare $\triangle ABC$ with $\triangle ACB$. The correspondence swaps $B$ with $C$ and preserves all three lengths. Thus the two **base angles** of an isosceles triangle are equal.

## The possible well sites {#locus}

Let $A,B$ be distinct villages and $M$ the midpoint of $AB$. The **perpendicular bisector** of $AB$ is the line through $M$ at right angles to $AB$. A **locus** is the set of all points satisfying a condition. A locus proof must include every acceptable point and exclude every other one.

::: theorem
$PA=PB$ if and only if $P$ lies on the perpendicular bisector of $AB$.
:::

::: proof
For a point $P$ on the perpendicular bisector other than $M$, the two triangles $AMP,BMP$ agree by SAS. They share $MP$, the two halves of $AB$ agree and both angles at $M$ are right angles. Thus $PA=PB$. At $M$ the conclusion follows from the midpoint definition.

Conversely, let $PA=PB$. On the line $AB$ only $M$ works. Off the line, $\triangle AMP\cong\triangle BMP$ by SSS. The angles at $M$ are equal and add to $180^\circ$, so each is $90^\circ$. Hence $P$ lies on the required line.
:::

Use the same compass opening at both villages, greater than half their separation. Call the intersections $U,V$. The theorem puts both points on the desired line. Drawing $UV$ with a straightedge constructs that line without measuring a midpoint or a right angle. An opening equal to $AB$ always works.

::: compute Can a triangle close?
Count the possible positions of a hinge given its distances from the two endpoints of a fixed base of length 8. We count a collinear position even though it gives no triangle.
```python
def positions(d, r, s):
    if d < abs(r-s) or d > r+s:
        return 0
    if d == abs(r-s) or d == r+s:
        return 1
    return 2

for r, s in [(3, 3), (4, 4), (5, 5), (11, 3), (12, 3)]:
    print(r, s, positions(8, r, s))
```
```output
3 3 0
4 4 1
5 5 2
11 3 1
12 3 0
```
Which row describes a circle inside the other touching at one point? Explain why radius 4 cannot be used at both ends to construct the perpendicular bisector by joining two intersections.
:::

::: widget name=compass
The villages are eight units apart. Set the radius to 3, 4 and 5 in turn. Which radius gives two distinct points through which you can draw the bisector? Slide the proposed well $P$ along the dashed line. Does it have to lie on either circle?
:::

## Exercises {#exercises}

:::: exercise Pick the third side {#ex-2-1} ★
Two sides have lengths 7 and 11. What positive integer values can the third length have?
::: solution
The length $d$ satisfies $4<d<18$. This gives every integer from 5 to 17 inclusive. Both excluded endpoints would flatten the triangle.
```check
same(len(range(5,18)),13)
```
:::
::::

:::: exercise The reverse isosceles test {#ex-2-2} ★★
Show that $\angle ABC=\angle ACB$ implies $AB=AC$.
::: solution nocheck
Compare $\triangle ABC$ and $\triangle ACB$. The side $BC$ has the same length in either direction and the two pairs of adjacent angles agree. ASA gives congruence and the matched sides $AB,AC$ are equal.
:::
::::

:::: exercise Three villages {#ex-2-3} ★★★
For noncollinear $A,B,C$, prove there is exactly one point equally distant from all three. What changes for three distinct collinear villages?
::: solution nocheck
The perpendicular bisectors of $AB$ and $AC$ have different directions and intersect once. At their intersection $O$, $OA=OB$ and $OA=OC$, so $OB=OC$ too. Every candidate must lie on both lines, proving uniqueness. For three collinear villages these bisectors are distinct parallel lines with no intersection.
:::
::::

## Check yourself {#quiz}

```quiz
? What does $\triangle ABC\cong\triangle XYZ$ imply?
- [ ] $AC=YZ$ always
- [ ] $AC=XY$ always
- [x] $AC=XZ$
> The first and third letters correspond in order.

? Which condition fixes a triangle up to rigid motion?
- [ ] Three angles
- [x] Two sides and their included angle
- [ ] One side and one angle
> SAS fixes both rays and the distances on them. Three angles leave the size free.

? If $PA=PB$ for distinct $A,B$, must $P$ lie on segment $AB$?
- [x] No, it can be anywhere on the perpendicular bisector
- [ ] Yes, it is the midpoint
- [ ] Yes, it is an endpoint
> The midpoint is the only such point on the segment, but there are infinitely many off it.
```
