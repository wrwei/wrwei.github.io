---
title: Angles, parallels and the triangle sum
part: 1
minutes: 40
needs: Addition, subtraction and simple equations
lead: Two surveyors look at the same tower. Use their sight lines to find the angle at the tower and identify the assumption behind the calculation.
goals:
  - Read the vertex in a three-letter angle name
  - Prove the triangle angle sum using a parallel line
  - Distinguish interior angles from turns along a path
---

## What has actually been measured? {#bearings}

Stand at $A$ and face your colleague at $B$. Turn $48^\circ$ towards a tower at $C$. At $B$ your colleague faces you and turns $67^\circ$ towards the same tower. Imagine the three points on a flat map, with $C$ above the line through $A,B$. What angle would someone at the tower see between the two of you?

Draw the baseline horizontally with $A$ to the left of $B$. Mark both angles with small arcs **inside** the triangle. The rays $BA$ and $BC$ start at $B$. The angle between them is written $\angle ABC$, with its vertex in the middle. Our measurements are $\angle BAC=48^\circ$ and $\angle ABC=67^\circ$. The question asks for $\angle ACB$.

We use ordinary plane geometry. Two distinct points determine one straight line extending both ways. The part between them is a **segment**. We also write $AB$ for its length when doing arithmetic. Three noncollinear points give a triangle. Unless a direction is specified, take the smaller angle between rays, from $0^\circ$ to $180^\circ$. A full turn is $360^\circ$, a straight angle is $180^\circ$ and a right angle is $90^\circ$.

## Bring the three angles together {#parallel}

When two lines cross, adjacent angles on a straight line add to $180^\circ$. The two opposite angles each supplement the same neighbour, so they are equal. This proves the **vertically opposite angles** rule.

We take the Euclidean parallel rule as a starting fact. Through a point off a line there is exactly one parallel to the line. A third line crossing the parallels makes equal angles in corresponding positions. You can picture translating one crossing onto the other. Together with the opposite-angle rule this gives equal **alternate interior angles** on opposite sides of the crossing line and between the parallels.

::: theorem Triangle angle sum
The three interior angles of a plane triangle add to $180^\circ$.
:::

::: proof
Place the triangle with $A$ left of $B$ on a horizontal line and $C$ above it. Draw the parallel to $AB$ through $C$. Label a point $D$ to the left of $C$ and $E$ to its right on that parallel. With $AC$ as the crossing line, $\angle DCA=\angle BAC$. With $BC$ as the crossing line, $\angle BCE=\angle ABC$. The three adjacent angles below $DE$ fill one straight angle.

$$
\angle BAC+\angle ACB+\angle ABC=180^\circ.
$$
:::

So the tower angle is $180^\circ-48^\circ-67^\circ=65^\circ$. Stretching the baseline while keeping the measured angles fixed changes the distances to the tower. The angle at the tower stays the same. In [Module 4](module_04_EN.html#scale) we will describe exactly how the distances change.

::: widget name=sight-lines
The two outer angles at $C$ match the marked angles at the base. Keep the angle at $B$ fixed and increase the angle at $A$ by ten degrees. Which angle at $C$ must decrease by the same amount? The horizontal distances rescale to keep the drawing visible.
:::

## An observer who keeps walking {#turn}

Walk from $A$ to $B$ and then turn towards $C$. Just before the turn you face **away** from $A$. Your left turn at $B$ is therefore $180^\circ-67^\circ=113^\circ$. This **exterior angle** equals the sum of the two remote interior angles, $48^\circ+65^\circ$. To prove it in general, subtract the interior angle at $B$ from the triangle sum.

::: compute Audit a field notebook
A colleague has entered some angles as left turns and others as interior angles. In this table only the second entry might be a turn. Each pair is in degrees. Test both interpretations and require three strictly positive interior angles.
```python
for a, reading in [(48, 67), (80, 110), (90, 90)]:
    possible = []
    for kind, b in [('inside', reading), ('turn', 180-reading)]:
        c = 180-a-b
        if min(a, b, c) > 0:
            possible.append((kind, c))
    print(a, reading, possible)
```
```output
48 67 [('inside', 65), ('turn', 19)]
80 110 [('turn', 30)]
90 90 []
```
For the first row both interpretations work. A diagram of the direction the observer was facing would settle the ambiguity. The second row can only describe a turn at $B$. In the third row both readings give $90^\circ$ at each end of the baseline. The sight lines are parallel, so there is no point $C$ where they meet.
:::

## Exercises {#exercises}

:::: exercise Which angle? {#ex-1-1} ★
A triangle has angles $37^\circ$ at $P$ and $58^\circ$ at $Q$. Find $\angle PRQ$ and the turn at $R$ when walking around the triangle.
::: solution
The angle at $R$ is $180^\circ-37^\circ-58^\circ=85^\circ$. The turn is its supplement, $95^\circ$.
```check
same(180-37-58,85)
same(180-85,95)
```
:::
::::

:::: exercise A ratio of angles {#ex-1-2} ★★
The interior angles are in the ratio $2:3:5$. Prove that two sides meet at right angles.
::: solution
Write the angles as $2x,3x,5x$. Then $10x=180^\circ$, so $x=18^\circ$. The largest angle is $5x=90^\circ$, hence its two sides are perpendicular.
```check
same(5*180/(2+3+5),90)
```
:::
::::

:::: exercise A polygon {#ex-1-3} ★★★
Draw all diagonals from a single vertex of a convex hexagon. What is the interior angle sum? Extend to a convex polygon with $n\ge3$ vertices.
::: solution
The diagonals stay inside by convexity and split the hexagon into four triangles. Their angles exactly partition the interior angles, giving $720^\circ$. In general each of the $n-2$ sides missing the chosen vertex forms one triangle with it, giving $(n-2)180^\circ$.
```check
same(4*180,720)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Where is the vertex of $\angle CAD$?
- [ ] $C$
- [x] $A$
- [ ] $D$
> Both rays start at the middle letter, $A$.

? Two interior angles are $96^\circ$ and $84^\circ$. What follows?
- [x] No nondegenerate triangle has those angles
- [ ] The third angle is a right angle
- [ ] The third angle can be any acute angle
> The sum already reaches $180^\circ$, leaving zero for the third angle.

? Which step uses the Euclidean parallel rule?
- [ ] Naming the vertex of $\angle ABC$
- [ ] Subtracting $67$ from $180$
- [x] Copying the angle at $A$ to the line through $C$
> The parallel through $C$ makes equal alternate interior angles with $AC$.
```
