---
title: Circulation around a missing cell
part: 4
minutes: 100
needs: Modules 5–7 and linear systems
lead: Recover a distributed rotation, a hidden vortex and vertex potentials from edge integrals. Then corrupt one measurement and see which checks can detect it.
goals:
  - Separate a local curl from a period around a hole
  - Recover the exact component and construct a field on each triangle
  - Bound the effects of measurement errors and test residuals
---

## What could produce these readings? {#model}

A device measures line integrals around a square obstacle. Use grid coordinates $-3,-1,1,3$ on both axes. Remove the open central square and split each of the eight remaining squares along its southwest to northeast diagonal. There are sixteen vertices, twenty-four horizontal or vertical edges and eight diagonals. The sixteen triangles each have area two. The missing square has area four.

Suppose the readings $A_{ab}$ arise from a one-form on a neighbourhood of this mesh, with model
$$
\alpha=dg+\lambda\sigma+\Gamma\tau,\qquad
\sigma=\tfrac12(x\,dy-y\,dx),\quad
\tau=\frac{-y\,dx+x\,dy}{2\pi(x^2+y^2)}.
$$
The unknown smooth potential $g$ contributes only endpoint differences. The rotation term has $d\sigma=dx\wedge dy$ so the curl coefficient is $\lambda$ everywhere on the mesh. The vortex term has $d\tau=0$ there but unit period around the obstacle. Our task is to recover $\lambda,\Gamma$ and the sampled values of $g$ up to an additive constant. Many smooth functions agree at the vertices but differ along the edges or inside the triangles.

For each directed edge from $a=(x,y)$ to $b=(X,Y)$ store the signed area contribution and signed turn
$$
S_{ab}=\frac{xY-yX}{2},\qquad
T_{ab}=\frac{\operatorname{atan2}(xY-yX,xX+yY)}{2\pi}.
$$
By Modules 2 and 5 these are the exact integrals of $\sigma$ and $\tau$. All mesh edges avoid the origin. For example if $g=x^2-xy+2y$, $\lambda=2$ and $\Gamma=3$, the directed edge $(-1,-1)\to(1,-1)$ contributes $2+2\cdot1+3/4=19/4$.

## Read the two boundaries first {#periods}

Let $C_o,C_i$ be the outer and inner boundary readings, **both taken counterclockwise**. The boundary of the retained mesh uses the opposite sign for the inner one. Adding all face sums gives $C_o-C_i=32\lambda$ by Stokes. On the inner loop the potential differences telescope, the area contribution is four and the winding number is one. Thus
$$
C_o=36\lambda+\Gamma,\qquad C_i=4\lambda+\Gamma,\qquad
\lambda=\frac{C_o-C_i}{32},\quad
\Gamma=C_i-4\lambda .
$$
The formula for $C_i$ uses a direct angular measurement. Filling in the missing square and applying Stokes to the vortex there would cross the singularity. For the benchmark above $C_o=75,C_i=11$. Reporting $11$ as the vortex strength would include the rotation over four units of area.

## Can a single potential explain the remainder? {#test}

Set $B_{ab}=A_{ab}-\lambda S_{ab}-\Gamma T_{ab}$. The two boundary sums of $B$ vanish by construction. Check **each** triangle. In the proposed model its original boundary sum must be $2\lambda$, so $B$ must sum to zero around that triangle.

::: proof Sufficiency for the edge data
If all triangle sums vanish for $B$, add the two in each square to eliminate the diagonal. The missing square also has zero sum by the inner boundary equation. On the resulting full rectangular grid Module 6 gives vertex values $g_a$ with $B_{ab}=g_b-g_a$ on horizontal and vertical edges. Each triangle equation forces the same relation on its diagonal. These vertex values may be interpolated by a smooth function, for example a polynomial on the tensor product grid, so the model explains all given measurements.
:::

The two boundary readings force $\lambda,\Gamma$ and connectivity determines vertex values once a root is fixed. To display a piecewise smooth field inside a triangle use $W_1 A$. Its curl is the triangle sum divided by two. Alternatively reconstruct the potential part by $dW_0g$ and keep the analytic terms $\lambda\sigma+\Gamma\tau$. Both reconstructions give the measured integrals on consistent data, with potentially different values inside.

## A fault invisible on both boundaries {#project}

::: compute Recover the field and inject an error
Use the benchmark potential and parameters to generate measurements. Recover the parameters using only boundary edges. A tree of horizontal rows and the leftmost column reconstructs vertex values, then all unused edges check them. Alter the southwest square's diagonal by $0.1$. It belongs to neither boundary nor tree.
```python
from math import atan2, pi, fsum

grid = [-3,-1,1,3]
def loop(poly):
    return list(zip(poly, poly[1:]+poly[:1]))

def pieces(a,b):
    x,y = a
    X,Y = b
    det = x*Y-y*X
    return det/2, atan2(det,x*X+y*Y)/(2*pi)

def g(a):
    x,y = a
    return x*x-x*y+2*y

triangles = []
for x in grid[:-1]:
    for y in grid[:-1]:
        if (x,y) == (-1,-1):
            continue
        a,b,c,d = (x,y),(x+2,y),(x+2,y+2),(x,y+2)
        triangles.extend([[a,b,c],[a,c,d]])

edges = {tuple(sorted(e)) for tri in triangles for e in loop(tri)}
def read(omega, a, b):
    return omega[a,b] if a < b else -omega[b,a]

def boundary(r):
    s = [x for x in grid if abs(x) <= r]
    return ([(x,-r) for x in s[:-1]]+[(r,y) for y in s[:-1]]
          + [(x,r) for x in s[:0:-1]]+[(-r,y) for y in s[:0:-1]])

def recover(A):
    def period(p):
        return fsum(read(A,a,b) for a,b in loop(p))
    outer, inner = period(boundary(3)), period(boundary(1))
    lam = (outer-inner)/32
    gamma = inner-4*lam
    B = {}
    for a,b in edges:
        S,T = pieces(a,b)
        B[a,b] = A[a,b]-lam*S-gamma*T
    values = {(-3,-3):0}
    for y in grid:
        if y > -3:
            values[-3,y] = values[-3,y-2]+read(B,(-3,y-2),(-3,y))
        for x in grid[1:]:
            values[x,y] = values[x-2,y]+read(B,(x-2,y),(x,y))
    mismatch = max(abs(B[a,b]-(values[b]-values[a])) for a,b in edges)
    bad = sum(abs(period(t)-2*lam)>1e-10 for t in triangles)
    print(f"{lam:.3f}", f"{gamma:.3f}", bad, f"{mismatch:.3f}")
    return values

A = {}
for a,b in edges:
    S,T = pieces(a,b)
    A[a,b] = g(b)-g(a)+2*S+3*T
answer = recover(A)
assert max(abs(v-g(a)+g((-3,-3))) for a,v in answer.items()) < 1e-10
A[(-3,-3),(-1,-1)] += 0.1
recover(A)
```
```output
2.000 3.000 0 0.000
2.000 3.000 2 0.100
```
The columns give the estimated rotation and vortex strength, the number of failing triangles and the largest edge mismatch. The corrupted diagonal enters its two triangles with opposite signs. Their total still agrees with both boundaries. The two local failures expose the defect.
:::

::: widget name=loop-fault
Keep the benchmark field and change one directed edge by $\eta=0.1$. Predict the signs on the two triangles sharing the diagonal. Move the same perturbation to the inner boundary. Why do faces far from that edge now fail? Finally add $\eta$ to the potential at one vertex, with the corresponding changes on all incident edges. Which readings can now distinguish the data sets?

Each face shows the sign of its counterclockwise sum minus $2\widehat\lambda$. The orange arrow gives the positive direction of the changed edge. The diagonal has opposite signs on its two incident faces and changes neither fitted parameter. On the inner loop a positive error raises $C_i$ and lowers $\widehat\lambda$ by $\eta/32$. On each untouched face the residual therefore increases by $\eta/16$. The adjacent face uses that edge in reverse, giving $-15\eta/16$. Changing a vertex potential instead makes all loop changes telescope. Individual edge readings still change, and a tree reconstruction records the new relative potential.
:::

## How much error is plausible? {#uncertainty}

If each measured edge has error at most $\varepsilon$, the twelve outer and four inner edges give $\abs{\Delta C_o}\le12\varepsilon$ and $\abs{\Delta C_i}\le4\varepsilon$. Consequently
$$
\abs{\Delta\lambda}\le\varepsilon/2,\qquad
\abs{\Delta\Gamma}\le4\varepsilon+4(\varepsilon/2)=6\varepsilon .
$$
A triangle sum has error at most $3\varepsilon$ and the predicted $2\lambda$ has error at most $\varepsilon$. If the absolute value of any face residual exceeds $4\varepsilon$, the readings are inconsistent with the model and that error budget. Staying within this bound is only a necessary condition. Model discrepancies can cancel, and adding consistent vertex differences would change the recovered potential without altering any loop test.

## Exercises {#exercises}

:::: exercise New boundary data {#ex-8-1} ★
Suppose $C_o=-29,C_i=3$. Find the parameters and the predicted counterclockwise triangle sum.
::: solution
The difference is $-32$, so $\lambda=-1$, $\Gamma=3+4=7$ and each predicted sum is $-2$.
```check
same(Matrix([[36,1],[4,1]])*Matrix([-1,7]),Matrix([-29,3]))
```
:::
::::

:::: exercise Perturb an inner edge {#ex-8-2} ★★
Increase one inner reading in its counterclockwise direction by $\eta$, leaving the outer readings unchanged. Compute both parameter changes.
::: solution
We have $\Delta\lambda=-\eta/32$ and $\Delta\Gamma=\eta+4\eta/32=9\eta/8$. A single boundary error affects every predicted triangle sum.
```check
same(36*(-x/32)+9*x/8,0)
same(4*(-x/32)+9*x/8,x)
```
:::
::::

:::: exercise An undetectable perturbation {#ex-8-3} ★★★
Give a smooth change to $g$ that alters its gradient inside a triangle but leaves all thirty-two readings unchanged.
::: solution nocheck
Add $h(x,y)=(x^2-1)(x^2-9)$. It vanishes at all grid vertices and has a nonzero derivative at many interior points. The integral of $dh$ on every edge is the difference of two zeros. Even exact measurements identify only the vertex values up to a common constant.
:::
::::

## Check yourself {#quiz}

```quiz
? How are the two reported periods oriented?
- [x] Both counterclockwise
- [ ] Both clockwise
- [ ] The inner clockwise and the outer counterclockwise
> The subtraction in the balance supplies the inner boundary sign.

? What distinguishes the vortex term from distributed rotation?
- [ ] It has no period.
- [ ] Every retained triangle detects its strength.
- [x] Its curl vanishes on the mesh but it has a period around the hole.
> Local curl measurements alone cannot recover this coefficient.

? Why does the altered diagonal escape the two boundary tests?
- [ ] Every diagonal has zero integral.
- [x] It is interior and its two incidences cancel.
- [ ] The potential must be constant.
> Opposite local errors disappear when the face sums are added.
```
