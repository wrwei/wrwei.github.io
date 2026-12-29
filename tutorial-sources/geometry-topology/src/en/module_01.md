---
title: Euclidean motions and distances
part: 1
minutes: 55
needs: Vectors, dot products and matrix multiplication
lead: A surveyor records the positions of three markers before and after a move. Can their distances tell us whether the whole plane moved rigidly?
goals:
  - Test a proposed motion with a matrix calculation
  - Recover a plane isometry from three marker positions
  - Distinguish orientation from distance and area
---

## What a ruler can detect {#distance}

Imagine sliding a sheet of squared paper across a desk. Each point changes coordinates but the length of every segment drawn on the paper stays the same. Flipping the sheet over also preserves lengths. How can you tell these moves apart?

Use column vectors in $\R^2$. Write $u\cdot v=u^\mathsf T v$ and $\|u\|=\sqrt{u\cdot u}$. The Euclidean distance between points $p$ and $q$ is $\|p-q\|$. When both coordinate differences are nonzero, their absolute values are the leg lengths of a right triangle. If one vanishes, the distance is the absolute value of the other.

::: definition Isometry
An isometry between two spaces with distances is a bijection preserving every pairwise distance. For a motion $f$ of the plane we require

$$
\|f(p)-f(q)\|=\|p-q\|
$$

for all $p,q$. A translation $p\mapsto p+b$ passes this test because the two copies of $b$ cancel.
:::

## Follow the axes {#axes}

Take three markers $O=(0,0)$, $E=(1,0)$ and $F=(0,1)$. Let $b=f(O)$ and form a matrix $A$ with columns $f(E)-b$ and $f(F)-b$. A rigid move must leave both columns of length one and the distance between their tips equal to $\sqrt2$. Expanding $\|u-v\|^2=\|u\|^2+\|v\|^2-2u\cdot v$ shows that these columns are perpendicular.

::: theorem Form of a plane isometry
Every plane isometry has the form $f(p)=Ap+b$ with $A^\mathsf T A=I$. Conversely, every such formula is an isometry. The condition on $A$ says its columns are orthonormal. We call $A$ an **orthogonal matrix**.
:::

::: proof
The marker argument gives $A^\mathsf T A=I$, so $A^{-1}=A^\mathsf T$. Write $w=f(p)-b$. Then $\|w\|=\|p\|$. The distance from $f(p)$ to $f(E)$ satisfies $\|w-AE\|^2=\|p-E\|^2$. Expanding as above leaves $w\cdot AE=p\cdot E$, the first coordinate of $p$. Using $F$ gives the second coordinate. Together these say $A^\mathsf T w=p$, hence $w=Ap$.

Conversely, the proposed map has inverse $q\mapsto A^\mathsf T(q-b)$. For $v=p-q$ its squared output distance is $v^\mathsf T A^\mathsf T A v=v^\mathsf T v$. Taking nonnegative square roots finishes the proof.
:::

If all three pairwise distances are preserved, the markers determine a unique rigid candidate. If any distance changes, no isometry fits. An unknown map could agree there and move a fourth point incorrectly. To certify the entire map, check the formula on the whole plane or use a prior guarantee that the map is affine.

## Left and right {#orientation}

Taking determinants gives $(\det A)^2=1$. In the plane $\det A=1$ preserves the counterclockwise order of a labelled triangle, while $\det A=-1$ reverses it. The sign comes from the signed area of the parallelogram formed by the columns.

::: example Reconstruct the survey
Suppose the images of $O,E,F$ are $(3,1),(3,2),(2,1)$ in order. Subtract $(3,1)$ to get columns $(0,1)$ and $(-1,0)$. The map

$$
(x,y)\mapsto(3-y,1+x)
$$

turns the plane a quarter turn counterclockwise around $O$ and then translates it. The columns are orthonormal and the determinant is $1$. A fourth marker $(4,2)$ should arrive at $(1,5)$.
```check
A=Matrix([[0,-1],[1,0]])
same(A.T*A,eye(2))
same(A.det(),1)
same(A*Matrix([4,2])+Matrix([3,1]),Matrix([1,5]))
```
:::

::: widget name=plane-isometry
The dashed curve is the unit circle and the blue curve is its image. Start with the shear $A=\begin{pmatrix}1&1\\0&1\end{pmatrix}$ and check the two column lengths and their dot product. Change the rows to $(0,-1)$ and $(1,0)$ for a quarter turn. Both matrices have determinant one. Which one also preserves the lengths of all three sides of the marker triangle? Negate the second column of the rotation to see a reflection.
:::

::: compute Compare squared distances
Squared lengths let us use integer arithmetic. Compare the three sides and the orientation of the marker triangle.
```python
def report(f):
    o, e, g = [f(x, y) for x, y in [(0, 0), (1, 0), (0, 1)]]
    def d2(a, b):
        return sum((x-y)**2 for x, y in zip(a, b))
    area2 = ((e[0]-o[0]) * (g[1]-o[1])
             - (e[1]-o[1]) * (g[0]-o[0]))
    print(d2(o, e), d2(o, g), d2(e, g), area2)

report(lambda x, y: (3-y, 1+x))
report(lambda x, y: (x, -y))
report(lambda x, y: (x+y, y))
```
```output
1 1 2 1
1 1 2 -1
1 2 1 1
```
Only the reflection reverses orientation. The third map keeps area but fails the length test.
:::

## Exercises {#exercises}

:::: exercise Find a mirror {#ex-1-1} ★
Find the fixed points and the determinant of the linear part of $f(x,y)=(x,6-y)$. Is it an isometry?
::: solution
Solving $y=6-y$ gives the line $y=3$, with $x$ free. The matrix $\operatorname{diag}(1,-1)$ is orthogonal with determinant $-1$. The map reflects across this line.
```check
same(solve(y-(6-y),y),[3])
same(diag(1,-1).det(),-1)
```
:::
::::

:::: exercise Rotate about another centre {#ex-1-2} ★★
Turn $(4,3)$ counterclockwise by $90^\circ$ around $(1,2)$. Give a formula valid at every point.
::: solution
Move the centre $c$ to the origin, apply the quarter turn $A$ above, then move back. Thus $f(p)=A(p-c)+c$. The displacement $(3,1)$ becomes $(-1,3)$, giving $(0,5)$.
```check
centre=Matrix([1,2])
same(A*(Matrix([4,3])-centre)+centre,Matrix([0,5]))
```
:::
::::

:::: exercise Why three noncollinear markers? {#ex-1-3} ★★★
Prove that two plane isometries agreeing on three noncollinear points are equal. What can go wrong for three collinear points?
::: solution nocheck
Write the maps as $Ap+b$ and $Cp+d$. Subtract the equation at the first point from those at the other two. Then $A-C$ sends two independent difference vectors to zero, so it vanishes on their span, the whole plane. The first equation now gives $b=d$. A reflection in a line agrees with the identity on that entire line but moves every point off it.
:::
::::

## Check yourself {#quiz}

```quiz

? Which condition guarantees $p\mapsto Ap+b$ is a plane isometry?
- [ ] $\det A=1$
- [x] $A^\mathsf T A=I$
- [ ] $b=0$
> The matrix identity preserves the squared norm of every difference.

? Which operation reverses orientation?
- [ ] A half turn
- [ ] A translation
- [x] A single reflection in a line
> The linear part of a reflection fixes a vector parallel to the mirror line and negates a perpendicular vector.

? What is the inverse of $p\mapsto Ap+b$ for orthogonal $A$?
- [x] $q\mapsto A^\mathsf T(q-b)$
- [ ] $q\mapsto A^\mathsf T q-b$ in every case
- [ ] $q\mapsto A(q+b)$ in every case
> Undo the translation first, then apply the inverse matrix.
```
