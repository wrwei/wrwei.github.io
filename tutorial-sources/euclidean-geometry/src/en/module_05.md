---
title: Chords, arcs and inscribed angles
part: 2
minutes: 60
needs: Modules 1–3, especially isosceles triangles
lead: The sight lines from a boat to two harbour lights meet at a right angle. Find all possible positions of the boat and explain what changes for any other viewing angle.
goals:
  - Identify the arc that excludes the observer
  - Prove the inscribed angle theorem for all centre positions
  - Use supplementary angles in a cyclic quadrilateral
---

## A map with two lights {#diameter}

Mark lights $A,B$ and the midpoint $O$ of $AB$. The circle with centre $O$ and radius $OA$ has $AB$ as a **diameter**, a segment through its centre with endpoints on the circle. Choose any other point $C$ on the circle. Join $CO$.

::: theorem Thales’ theorem and its converse
For $C$ distinct from $A,B$, the angle $\angle ACB$ is right exactly when $C$ is on the circle with diameter $AB$.
:::

::: proof
On the circle $OA=OC=OB$. Let $\alpha=\angle CAO$ and $\beta=\angle CBO$. The isosceles triangles give $\angle ACO=\alpha$ and $\angle BCO=\beta$. Adding the three angles of $\triangle ABC$ yields $2(\alpha+\beta)=180^\circ$. Hence the angle at $C$ is right.

Conversely suppose $\angle ACB=90^\circ$. Complete a rectangle with consecutive vertices $A,C,B,D$ by drawing parallels. Its diagonals $AB,CD$ have equal lengths by Pythagoras, since each spans the two side lengths. They bisect each other. Indeed, if they meet at $M$, then $\triangle AMC$ and $\triangle BMD$ agree by ASA, using $AC=BD$ and alternate angles. Thus $M=O$ and $OC=AB/2$, as required.
:::

So the right-angle sighting determines a circle with its two light positions removed. If you also know which side of the baseline the boat occupies, you can narrow it down to one open semicircle.

## Which arc does the angle see? {#arc}

Now let $A,B$ be any two distinct points on a circle of centre $O$. The segment $AB$ is a **chord**. Its endpoints split the circle into two arcs. The measure of an arc is the angle swept by a radius following it, in degrees. The longer arc may measure more than $180^\circ$. The two measures add to $360^\circ$.

::: theorem Inscribed angle theorem
Let $A,B,C$ be distinct points on a circle. The angle $\angle ACB$ is half the measure of the arc from $A$ to $B$ **not containing $C$**.
:::

::: proof
Draw the diameter from $C$ to $D$. First choose $A$ different from $C,D$. Triangle $AOC$ is isosceles, so the exterior angle $\angle AOD$ equals $2\angle ACO=2\angle ACD$. This central angle measures the arc $AD$ on the semicircle containing $A$, away from $C$. If $A=D$ the corresponding angle and arc both have measure zero.

Repeat the calculation for $B$. If $A,B$ lie on opposite sides of line $CD$, the two arcs to $D$ join to give the arc $AB$ avoiding $C$. The two angles at $C$ add as well. If $A,B$ lie on the same side, the shorter arc to $D$ is part of the longer one. Subtract their measures and subtract the two angles in the same order. If either endpoint is $D$, the first calculation already gives the result. In every case the factor is two.
:::

::: widget name=harbour
Move $C$ along one arc, then switch to the other. The dashed line joins the lights. Try a lower arc of $120^\circ$ and then $180^\circ$. When does switching sides keep the angle unchanged?
:::

## Staying on one arc or crossing the chord {#cyclic}

Slide $C$ along one open arc from $A$ to $B$. The arc it sees stays fixed, so the angle stays fixed. Move $C$ to the other arc and the angle becomes its supplement. In particular if $A,C,B,E$ occur in this order around a circle, the opposite angles of the **cyclic quadrilateral** $ACBE$ satisfy

$$
\angle ACB+\angle AEB=\tfrac12\cdot360^\circ=180^\circ.
$$

::: example A second possible circle nocheck
Suppose the lights subtend an angle of $60^\circ$ at $C$. On the circumcircle of $ABC$, the arc $AB$ avoiding $C$ measures $120^\circ$. The two radii to $A,B$ form an isosceles triangle with angles $30^\circ,30^\circ,120^\circ$. Hence the centre can be constructed on either side of $AB$ by drawing the two base angles. On each circle take the longer open arc of possible observer positions. The shorter open arc gives $120^\circ$ instead. Every such observer is accounted for because three noncollinear points determine a unique circle by [Module 2](module_02_EN.html#ex-2-3).
:::

For any viewing angle $\alpha$ strictly between $0^\circ$ and $180^\circ$ other than a right angle, the smaller central angle is $2\min(\alpha,180^\circ-\alpha)$. As above, its two equal base angles locate one possible centre on each side of $AB$. The observer lies on the longer open arc for acute $\alpha$ and the shorter one for obtuse $\alpha$, since the arc **avoiding** the observer must have measure $2\alpha$.

::: compute Use the observer to select the arc
Measure positions counterclockwise from a fixed radius, using degrees from 0 up to but excluding 360. The expression ```(b-a) % 360``` gives the counterclockwise sweep from $A$ to $B$. Which sweep avoids the observer?
```python
def sight(a, b, c):
    assert len({a, b, c}) == 3
    sweep = (b-a) % 360
    if (c-a) % 360 < sweep:
        sweep = 360-sweep
    return sweep/2

for observer in (0, 120, 180, 300):
    print(observer, sight(330, 90, observer))
```
```output
0 120.0
120 60.0
180 60.0
300 60.0
```
The endpoints at $330^\circ$ and $90^\circ$ straddle the zero mark. Comparing the raw numbers without wrapping around would misclassify the observer at $0^\circ$.
:::

## Exercises {#exercises}

:::: exercise Two observers {#ex-5-1} ★
An arc $AB$ has measure $84^\circ$. What angles do observers on the two open arcs see?
::: solution
An observer on the other arc sees $84^\circ/2=42^\circ$. An observer inside the named arc sees $(360^\circ-84^\circ)/2=138^\circ$.
```check
same((360-84)/2,138)
```
:::
::::

:::: exercise Circumradius {#ex-5-2} ★★
A triangle has sides 8, 15 and 17. Find its circumradius and the position of its circumcentre.
::: solution
Since $8^2+15^2=17^2$, the converse of Pythagoras gives a right angle. By the converse of Thales’ theorem the circle has the longest side as diameter. Its centre is the midpoint of that side and its radius is $17/2$.
```check
same(8**2+15**2,17**2)
```
:::
::::

:::: exercise A cyclic parallelogram {#ex-5-3} ★★★
Prove that a parallelogram whose four vertices lie on one circle is a rectangle.
::: solution nocheck
Opposite angles of the parallelogram are equal, as follows from its two pairs of parallel sides. Opposite angles of the cyclic quadrilateral add to $180^\circ$. Each angle therefore equals $90^\circ$.
:::
::::

## Check yourself {#quiz}

```quiz
? Which arc determines $\angle ACB$ for three distinct points on a circle?
- [x] The arc $AB$ avoiding $C$
- [ ] Always the shorter arc $AB$
- [ ] Always the longer arc $AB$
> The vertex selects the arc to exclude.

? When does moving to the other arc keep the viewing angle unchanged?
- [ ] For every chord
- [ ] Only for an angle of $60^\circ$
- [x] When $AB$ is a diameter
> An angle equal to its supplement must be $90^\circ$.

? What is opposite a $103^\circ$ interior angle of a convex cyclic quadrilateral?
- [ ] $103^\circ$
- [x] $77^\circ$
- [ ] $51.5^\circ$
> The two intercepted arcs together measure $360^\circ$.
```
