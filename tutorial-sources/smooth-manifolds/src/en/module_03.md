---
title: Submanifolds and regular values
part: 1
minutes: 85
needs: Differentials, rank and the Euclidean inverse function theorem
lead: A sphere is specified by one scalar constraint, a rotation by several matrix constraints. Count the genuinely independent equations to find the dimension and the allowed velocities.
goals:
  - Apply the inverse function theorem in charts
  - Derive the regular level set theorem and tangent space formula
  - Calculate dimensions of spheres and orthogonal matrix groups
---

## Local coordinates from a derivative {#inverse}

A smooth map $F:M^m\to N^n$ has rank at $p$ equal to the rank of $dF_p$. In charts that is the Jacobian rank. Multiplication by invertible transition matrices on either side preserves rank. When $dF_p$ is injective we say $F$ is immersive at $p$, and when it is surjective we say $F$ is submersive there.

We use the following Euclidean inverse function theorem without proof. A smooth map between open subsets of $\mathbb R^m$ with invertible derivative at a point restricts to a diffeomorphism between open neighbourhoods of that point and its image. Applying the theorem to a coordinate representative and translating back gives the same local conclusion for manifolds of equal dimension.

The map $t\mapsto(\cos t,\sin t)$ from the line to the circle has nonzero velocity everywhere, so the differential between the one-dimensional tangent spaces is an isomorphism everywhere. The map is locally a diffeomorphism. Its period $2\pi$ prevents a global inverse.

## Straightening independent equations {#regular}

An **embedded submanifold** $S\subset M$ of dimension $d$ has the subspace topology and looks in suitable charts around each of its points like the slice where the last $m-d$ coordinates vanish. Restricting the remaining $d$ coordinates gives charts on $S$. Transition maps are smooth because we insert zero coordinates, apply the ambient transition and keep the first $d$ outputs.

A value $q\in N$ is a **regular value** of $F$ if $dF_p$ is onto for every $p$ with $F(p)=q$. This includes a value with empty preimage. We state the dimension conclusion for nonempty fibres.

::: theorem Regular level sets
For a regular value $q$ with nonempty preimage, $S=F^{-1}(\{q\})$ is an embedded submanifold of dimension $m-n$ and

$$
T_pS=\ker dF_p\qquad(p\in S).
$$
:::
::: proof
In local coordinates centre the target at $q=0$. Write the source coordinates as $(u,v)$ with $v$ of dimension $n$. Because the Jacobian has rank $n$, we can reorder source coordinates so that $D_v\widehat F$ is invertible at the chosen point. Consider the map

$$
\Phi(u,v)=(u,\widehat F(u,v)).
$$

Its derivative is block triangular with diagonal blocks $I$ and $D_v\widehat F$. The inverse function theorem makes $\Phi$ a new coordinate system locally. In it $F$ just projects onto the last $n$ coordinates, so $S$ is exactly the required slice. Tangent velocities in the slice have last $n$ components zero and every such velocity is realised by a line in the slice. This is the kernel of the projection derivative, proving the tangent statement via the inclusion into $M$.
:::

One useful consequence of the slice description is that a map into an embedded submanifold is smooth whenever it is smooth as a map into the ambient manifold. In the slice chart simply drop the final zero coordinates.

## Two families of examples {#orthogonal}

For $F(x)=x\cdot x$ on $\mathbb R^{n+1}$, the differential $h\mapsto2x\cdot h$ is onto $\mathbb R$ whenever $x\ne0$. Hence $S^n=F^{-1}(1)$ has dimension $n$ and $T_xS^n=x^\perp$. The explicit stereographic formulas in Module 1 are smooth in these slice charts, and their inverses have smooth ambient components. They define the same structure.

For real $n\times n$ matrices set $F(A)=A^\top A$ with target the vector space of symmetric matrices. This target has dimension $n(n+1)/2$ because the entries below the diagonal are determined. The level $F(A)=I$ is the orthogonal group $O(n)$. Expand $F(A+tH)$ and take the linear coefficient.

$$
dF_A(H)=A^\top H+H^\top A.
$$

For any symmetric $C$ and any orthogonal $A$, choose $H=AC/2$. The formula gives $C$, proving surjectivity at every point of the fibre. Consequently

$$
\begin{aligned}
\dim O(n)&=n(n-1)/2,\\
T_AO(n)&=\{AK:K^\top=-K\}.
\end{aligned}
$$

Indeed $K=A^\top H$ is skew-symmetric precisely when $H$ lies in the kernel. Using all matrices as target instead would make this derivative nonsurjective when $n>1$, since its outputs are always symmetric.

::: compute First-order and second-order error
At the identity compare a skew-symmetric direction $K$ with a symmetric direction $H$. For $D=K$ and $D=H$, compute the largest absolute entry of $(I+tD)^\top(I+tD)-I$.
```python
def defect(D, t):
    cols = [[(i == j) + t*D[i][j] for i in range(2)]
            for j in range(2)]
    return max(abs(sum(x*y for x, y in zip(a, b)) - (i == j))
               for i, a in enumerate(cols) for j, b in enumerate(cols))

K = [[0, -1], [1, 0]]
H = [[1, 0], [0, 0]]
for t in (0.2, 0.1, 0.05, 0.025):
    print(t, f"{defect(K, t):.6f}", f"{defect(H, t):.6f}")
```
```output
0.2 0.040000 0.440000
0.1 0.010000 0.210000
0.05 0.002500 0.102500
0.025 0.000625 0.050625
```
The skew direction cancels the linear term. For $K\ne0$ the remaining term $t^2K^\top K$ is nonzero whenever $t\ne0$, so $I+tK$ leaves the group. Tangency constrains the initial velocity of a curve.
:::

## Exercises {#exercises}

:::: exercise Tangency to a sphere {#ex-3-1} ★
At $p=(3/5,4/5,0)$ on $S^2$, find a basis of the tangent space.
::: solution
The kernel condition is $3h_1+4h_2=0$. The two independent solutions $(-4,3,0)$ and $(0,0,1)$ form a basis because the tangent dimension is two.
```check
B=Matrix([[-4,0],[3,0],[0,1]])
same(B.rank(),2)
same((Matrix([[3,4,0]])*B).norm(),0)
```
:::
::::

:::: exercise How many rotation parameters? {#ex-3-2} ★★
Find the dimension of $SO(4)$, the orthogonal matrices of size four with determinant one.
::: solution
Orthogonality implies $\det(A)^2=1$. In $O(4)$ the condition $\det A=1$ is equivalent to $\det A>0$, an open condition by continuity. An open submanifold has the same dimension, so the answer is $4\cdot3/2=6$.
```check
same(4**2-binomial(5,2),6)
```
:::
::::

:::: exercise A failed rank test {#ex-3-3} ★★★
Compare the zero sets of $f(x,y)=y^2$ and $g(x,y)=xy$ near the origin. Both have vanishing gradient there. Which is an embedded one-manifold?
::: solution nocheck
The first zero set is the horizontal axis, cut out regularly by $y=0$. The second is the union of both axes. Its two coordinate lines through zero give independent tangent velocities. A one-dimensional embedded submanifold could not contain both. Failure of the rank hypothesis alone cannot settle the geometry.
:::
::::

## Check yourself {#quiz}

```quiz

? What must hold at every point over a regular value?
- [ ] The differential is injective
- [x] The differential is surjective
- [ ] The differential vanishes
> The derivative has full target rank along that fibre.

? What is the tangent space of a regular level set?
- [x] The kernel of the differential
- [ ] Its image
- [ ] The whole target space
> Tangent velocities preserve the constraint to first order.

? Which matrices are tangent to $O(n)$ at $I$?
- [ ] All symmetric matrices
- [ ] All orthogonal matrices
- [x] All skew-symmetric matrices
> At $I$ the kernel equation is $H+H^\top=0$.
```
