---
title: Whitney forms on triangles
part: 4
minutes: 95
needs: Modules 1–3 and 6, affine coordinates
lead: Three measured edge integrals constrain a field inside a triangle. Build a simple interpolant that reproduces each integral and preserves the measured circulation.
goals:
  - Construct the Whitney basis from barycentric coordinates
  - Prove that reconstruction commutes with differentiation
  - Bound the local error and see where triangle shape matters
---

## From vertices to edges {#barycentric}

Let $T=[p_0,p_1,p_2]$ be a nondegenerate counterclockwise triangle in the plane with area $S$. Its **barycentric coordinates** are affine functions $\lambda_i$ equal to one at $p_i$ and zero at the other two vertices. The matrix with columns $p_1-p_0$ and $p_2-p_0$ is invertible, so each point has a unique pair of coordinates $\lambda_1,\lambda_2$ relative to $p_0$. Set $\lambda_0=1-\lambda_1-\lambda_2$. The identities
$$
\sum_i\lambda_i=1,\qquad x=\sum_i\lambda_i(x)p_i
$$
hold because both sides are affine and agree at all three vertices. On $T$ all $\lambda_i$ are nonnegative. Vertex data $f_i$ give the interpolant $W_0 f=\sum_i f_i\lambda_i$. Its restriction to an edge depends only on the two endpoint values.

An edge measurement should reverse sign with direction. For the oriented edge $ij$ form the **Whitney one-form**
$$
w_{ij}=\lambda_i\,d\lambda_j-\lambda_j\,d\lambda_i.
$$
Along the map $t\mapsto(1-t)p_i+tp_j$ the two coordinates become $1-t,t$. Pulling back gives $(1-t)dt-t(-dt)=dt$. Along either other edge one of the coordinates vanishes identically, as does its tangential differential. Consequently
$$
W_1 A=A_{01}w_{01}+A_{12}w_{12}+A_{20}w_{20}
$$
reproduces the three edge integrals. Reversing a reference direction negates both $A_{ij}$ and $w_{ij}$, keeping the product fixed. On a shared edge, neighbouring triangles give the same tangential pullback in a common direction. Their normal components may differ. This produces a piecewise smooth field, with exactly the continuity needed for boundary cancellation.

## Two ways around a calculation {#commute}

Face data consist of one number $B_T$, the integral over $T$. Reconstruct by the constant two-form $W_2 B=(B_T/S)\,dx\wedge dy$. Denote integration on vertices, edges and faces by $I_k$ as in Module 6. We have just checked $I_kW_k$ is the identity on cochains for $k=0,1,2$.

::: theorem Commuting reconstruction on each triangle
$$
dW_0 f=W_1\delta_0 f,\qquad dW_1 A=W_2\delta_1 A .
$$
:::

::: proof
Use $w_{ji}=-w_{ij}$ to rewrite the first edge sum as a sum over all ordered pairs. Then
$$
W_1\delta_0f
=\sum_{i,j}(f_j-f_i)\lambda_i\,d\lambda_j
=\sum_j f_j\,d\lambda_j=dW_0 f.
$$
Here $\sum_i\lambda_i=1$ and $\sum_jd\lambda_j=0$. Next $d w_{ij}=2\,d\lambda_i\wedge d\lambda_j$ has constant coefficients. For each cyclic edge $ij$ its integral over $T$ equals the boundary integral of $w_{ij}$ by Stokes, namely one. Thus $d w_{ij}=dx\wedge dy/S$. Multiply by the edge data and sum to get the second identity.
:::

Combining this with $\delta_k I_k=I_{k+1}d$ gives $d(W_k I_k\omega)=W_{k+1}I_{k+1}(d\omega)$ element by element. For $k=1$ this says that the reconstructed curl coefficient is the **area average** of the original curl, provided the edge integrals were exact. No assumption that the original curl was constant is needed.

## What information was lost? {#example}

On the triangle $(0,0),(1,0),(0,1)$ take $\alpha=x\,dy$. Its three cyclic edge integrals are $0,1/2,0$. Indeed along edge $12$ we have $x=1-t$, $y=t$. Hence
$$
W_1I_1\alpha=\tfrac12(x\,dy-y\,dx),\qquad
\alpha-W_1I_1\alpha=\tfrac12d(xy).
$$
Both $\alpha$ and $W_1I_1\alpha$ have exterior derivative $dx\wedge dy$. Their difference has zero exterior derivative. The missing potential $xy/2$ vanishes at all three vertices, so integrating its differential over any full edge gives zero. The data select a unique representative in the three-dimensional Whitney span, while many smooth fields have those same data.

## A shape-dependent error estimate {#estimate}

Suppose the coefficient vector of $\alpha$ is Lipschitz on $T$ with constant $L$. Let $h$ be the longest edge and $b$ the shortest altitude. Use Euclidean coefficient norms. Fix $x\in T$ and subtract the constant one-form $a$ whose coefficients are those of $\alpha$ at $x$. Every constant one-form is reproduced exactly, since it is the differential of an affine function and $W_0$ reproduces such functions.

On any edge the integral of $\alpha-a$ is bounded in magnitude by $Lh^2$. The gradient of $\lambda_i$ has magnitude equal to the reciprocal altitude from $p_i$, since the value changes by one along that altitude. Thus $\norm{w_{ij}(x)}\le2/b$. Summing over three edges gives
$$
\norm{(\alpha-W_1I_1\alpha)(x)}\le6Lh^2/b .
$$
For a uniform Lipschitz bound $L$ and triangles with $h/b$ uniformly bounded this guarantees first-order accuracy in $h$. If elements become very thin this estimate alone can lose its force.

::: compute Recover an average curl
Scale the reference triangle to legs of length $s$. Take $\alpha=x^2\,dy$. Only its diagonal edge contributes. Integrate along it with Simpson's rule, exact for a quadratic. Compare the reconstructed curl to $2x$ at the centroid and at the vertex $(s,0)$.
```python
from fractions import Fraction as F

for m in (1, 2, 4, 8):
    s = F(1,m)
    def diagonal(t):
        return (s*(1-t))**2*s
    A = (diagonal(0)+4*diagonal(F(1,2))+diagonal(1))/6
    curl = A/(s*s/2)
    print(s, A, curl, 2*s/3, 2*s)
    assert curl == 2*s/3
```
```output
1 1/3 2/3 2/3 2
1/2 1/24 1/3 1/3 1
1/4 1/192 1/6 1/6 1/2
1/8 1/1536 1/12 1/12 1/4
```
The average of an affine scalar on a triangle equals its value at the centroid. Indeed, affine maps permuting the vertices preserve unsigned area and permute the barycentric coordinates. Their three averages are equal, and sum to one, so each is $1/3$. Every affine scalar is a linear combination of those coordinates. The last column shows that this value can differ from a measurement at a vertex.
:::

## Exercises {#exercises}

:::: exercise Write the first basis form {#ex-7-1} ★
On the reference triangle compute $w_{01}$ and $d w_{01}$.
::: solution
With $\lambda_0=1-x-y$ and $\lambda_1=x$ we get $w_{01}=(1-y)\,dx+x\,dy$ and $d w_{01}=2\,dx\wedge dy$. Its derivative integrates to one over the triangle of area $1/2$.
```check
a,b=1-x-y,x
P,Q=a*diff(b,x)-b*diff(a,x),a*diff(b,y)-b*diff(a,y)
same(P,1-y)
same(Q,x)
same(diff(Q,x)-diff(P,y),2)
```
:::
::::

:::: exercise Reconstruct closed data {#ex-7-2} ★★
Use the reference triangle and $A_{01}=2,A_{12}=-5,A_{20}=3$. Find $W_1 A$ using a potential.
::: solution
Choose vertex values $0,2,-3$. Their differences match the data. The affine interpolant is $2x-3y$, so the first commuting identity gives $W_1A=2dx-3dy$.
```check
same(2*(1-y)-5*(-y)+3*(-y),2)
same(2*x-5*x+3*(x-1),-3)
```
:::
::::

:::: exercise Edge integrals do not determine the interior {#ex-7-3} ★★★
Find a smooth form on the reference triangle with zero edge integrals and a nonzero exterior derivative somewhere. Does this contradict commuting reconstruction?
::: solution
Take $\eta=xy(1-x-y)\,dy$. Its coefficient vanishes on every edge. Its derivative coefficient $y(1-2x-y)$ is nonzero at $(1/4,1/4)$ but has integral zero by Stokes. Thus both reconstructed sides of the identity vanish.
```check
q=diff(x*y*(1-x-y),x)
same(q.subs({x:Rational(1,4),y:Rational(1,4)}),Rational(1,16))
same(integrate(q,(x,0,1-y),(y,0,1)),0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is the pullback of $w_{ij}$ along $t\mapsto(1-t)p_i+tp_j$ for $t\in[0,1]$?
- [ ] $0$
- [ ] $t\,dt$
- [x] $dt$
> The two barycentric contributions sum to one.

? Which part agrees across a shared edge?
- [x] The tangential pullback in a common direction
- [ ] Every normal component
- [ ] All coefficient derivatives
> Both triangles use the same edge integral.

? Which geometric control makes the error estimate first order?
- [ ] An increasing number of edges per triangle
- [x] A uniform bound on longest edge divided by shortest altitude
- [ ] Equal edge data
> Then $h^2/b$ is bounded by a fixed multiple of $h$.
```
