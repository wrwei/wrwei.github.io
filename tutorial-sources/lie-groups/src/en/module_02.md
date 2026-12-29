---
title: The matrix exponential
part: 1
minutes: 85
needs: Matrix products, power series and traces
lead: Start with a fixed matrix that sends the current state to its velocity. Use it to reconstruct the motion. The scalar exponential gives a guide, but matrix multiplication puts limits on which exponential laws survive.
goals:
  - Justify the matrix power series and its derivative
  - Prove the exponential law for commuting matrices
  - Relate the determinant of an exponential to trace
---

## Summing powers {#series}

For a real or complex square matrix $X$ define

$$
e^X=\exp X=\sum_{k=0}^\infty\frac{X^k}{k!},\qquad X^0=I.
$$

Use the operator norm $\|A\|=\sup_{\|v\|=1}\|Av\|$ for the Euclidean vector norm. From $\|Av\|\le\|A\|\|v\|$ we get $\|AB\|\le\|A\|\|B\|$. Hence the series converges absolutely by comparison with $e^{\|X\|}$. Convergence is uniform for $\|X\|\le R$ for each fixed $R$.

The map $X\mapsto e^X$ is smooth. For a derivative of order $j$ of $X^k$ in directions of norm at most one, the product rule inserts the $j$ directions into distinct slots in at most $k!/(k-j)!$ ways when $k\ge j$. For $k<j$ it gives zero. After division by $k!$, the norm of a differentiated term is bounded by $R^{k-j}/(k-j)!$ on the ball. The derivative series of each order converges uniformly there, justifying termwise differentiation.

For a fixed $X$, powers of $X$ commute with $X$. Differentiating with respect to the scalar time parameter gives

$$
\frac{d}{dt}e^{tX}=Xe^{tX}=e^{tX}X.
$$

Thus $Y(t)=e^{tX}$ solves $Y'=XY$ with $Y(0)=I$. In particular $D\exp_0(H)=H$. Evaluating the derivative at a general matrix is subtler because a direction $H$ need not commute with that matrix.

## When may we combine exponents? {#commute}

::: theorem Commuting exponents
If $XY=YX$ then $e^Xe^Y=e^{X+Y}$.
:::
::: proof
Absolute convergence allows us to regroup the double series by total degree. At degree $k$ the sum is

$$
\sum_{j=0}^k\frac{X^jY^{k-j}}{j!(k-j)!}
=\frac{(X+Y)^k}{k!}.
$$

The last equality uses the binomial theorem, valid here because the factors commute. Summing gives the claim.
:::

It follows that $e^{tX}e^{sX}=e^{(t+s)X}$ and $(e^X)^{-1}=e^{-X}$. Taking powers term by term also gives

$$
\begin{aligned}
(e^X)^\top&=e^{X^\top},\\
g e^Xg^{-1}&=e^{gXg^{-1}}\quad(g\text{ invertible}).
\end{aligned}
$$

::: example Two shears
Let $X=E_{12}$ and $Y=E_{21}$ in dimension two, where $E_{ij}$ has a single one at $(i,j)$. Both squares vanish, so

$$
e^Xe^Y=\begin{pmatrix}2&1\\1&1\end{pmatrix},\quad
e^Ye^X=\begin{pmatrix}1&1\\1&2\end{pmatrix}.
$$

But $X+Y$ squares to $I$. Grouping even and odd powers gives $e^{X+Y}=\cosh(1)I+\sinh(1)(X+Y)$ with equal diagonal entries. Neither ordered product equals it.
```check
X=Matrix([[0,1],[0,0]])
Y=X.T
same(((X+Y)**2-eye(2)).norm(),0)
same(((eye(2)+X)*(eye(2)+Y))[0,0],2)
same(((eye(2)+Y)*(eye(2)+X))[1,1],2)
```
:::

## Two orders and a symmetric step {#split}

Keep the two shears $X=E_{12},Y=E_{21}$ above. Starting at $e_1$, the exact motion under $X+Y$ is $(\cosh t,\sinh t)^\top$. Divide the time $T$ into $n$ steps of size $h=T/n$. In a step, applying the $Y$ shear then the $X$ shear means multiplying the column by

$$
S_h=(I+hX)(I+hY).
$$

::: widget name=split-shears
At $T=1$ predict the two endpoints for $n=1$ before switching the order. Try $n=4,8,16$ with each scheme. Which one reduces the endpoint error fastest?
:::

The one-step answers are $(2,1)$ and $(1,1)$. To see how the order enters, let $A_h=e^{h(X+Y)}$. Using $X^2=Y^2=0$,

$$
S_h-A_h=\tfrac{h^2}2(XY-YX)+O(h^3).
$$

Reversing the order negates the quadratic term. The symmetric step $(I+hX/2)(I+hY)(I+hX/2)$ includes both $h^2XY/2$ and $h^2YX/2$, so its error starts at order three.

Why do small step errors suffice? For any of these approximations $B_h$, telescope the difference

$$
B_h^n-A_h^n=\sum_{j=0}^{n-1}B_h^{n-1-j}(B_h-A_h)A_h^j.
$$

For $h\ge0$ each step has norm at most $e^{h(\|X\|+\|Y\|)}$ by the series bound applied to its factors. The factors surrounding each local error therefore contribute at most $e^{T(\|X\|+\|Y\|)}$, independent of $n$. At fixed $T$, summing $n$ terms bounds the global error by $O(1/n)$ for either unsymmetrised order and $O(1/n^2)$ for the symmetric scheme.

## Determinants from infinitesimal volume {#det}

Let $A(t)=e^{tX}$. It is invertible by the preceding argument. Apply the [determinant differential](module_01_EN.html#special) with direction $A'(t)=A(t)X$. Writing $d(t)=\det A(t)$, we find

$$
d'(t)=d(t)\operatorname{tr}X,\qquad d(0)=1.
$$

Multiplying by $e^{-t\operatorname{tr}X}$ makes the derivative zero. Thus

$$
\det(e^X)=e^{\operatorname{tr}X}.
$$

Every real exponential has positive determinant. A real trace-zero generator gives a path in $SL(n,\mathbb R)$. For a real skew-symmetric $X$, the transpose identity also gives $(e^{tX})^\top e^{tX}=I$. The diagonal of $X$ is zero, so its trace is zero. The determinant formula then puts the path in $SO(n)$. This constructs exact group curves from tangent matrices.

::: compute Approximate one rotation
For the plane generator $J$ with $J(x,y)=(-y,x)$, multiplication by $J$ is multiplication by $i$ in complex coordinates. Approximate $e^{tJ}$ by a truncated series acting on the first basis vector. Compare position error with the failure to preserve unit length.
```python
from math import pi

t = pi / 2
term = value = 1 + 0j
for k in range(1, 15):
    term *= 1j*t/k
    value += term
    if k in (1, 3, 6, 10, 14):
        print(k, f"{abs(value-1j):.10f}", f"{abs(abs(value)-1):.10f}")
```
```output
1 1.1514375566 0.8620958891
3 0.2454916310 0.0460971750
6 0.0046124277 0.0045252538
10 0.0000035729 0.0000035426
14 0.0000000007 0.0000000007
```
The infinite series gives an orthogonal matrix. Finite truncations can drift off the group, even when the error is small.
:::

## Exercises {#exercises}

:::: exercise A nilpotent generator {#ex-2-1} ★
For $N=E_{12}+E_{23}$ in dimension three compute $e^{tN}$.
::: solution
Here $N^2=E_{13}$ and $N^3=0$, so the series stops at $I+tN+t^2E_{13}/2$. The diagonal entries are all one and the determinant is one.
```check
N=Matrix([[0,1,0],[0,0,1],[0,0,0]])
same((N**2)[0,2],1)
same((N**3).norm(),0)
same((eye(3)+t*N+t*t*N**2/2).det(),1)
```
:::
::::

:::: exercise A volume multiplier {#ex-2-2} ★★
For a real matrix $X$ with trace $-2$ find $\det(e^{3X})$ and explain whether $e^{3X}$ can be orthogonal.
::: solution
The trace of $3X$ is $-6$, giving determinant $e^{-6}$. Its absolute value is strictly less than one, so this matrix cannot be orthogonal.
```check
same(exp(3*(-2)),exp(-6))
```
:::
::::

:::: exercise A periodic exponential {#ex-2-3} ★★★
For $J$ from the experiment prove $e^{tJ}=\cos t\,I+\sin t\,J$. What does this imply for global injectivity?
::: solution nocheck
Since $J^2=-I$, the even powers give the cosine series times $I$, and the odd powers give the sine series times $J$. In particular $e^{2\pi J}=I=e^0$, so the exponential is not globally injective in this example.
:::
::::

## Check yourself {#quiz}

```quiz

? Which hypothesis guarantees $e^Xe^Y=e^{X+Y}$ here?
- [ ] Equal traces
- [ ] Equal determinants
- [x] $XY=YX$
> The binomial expansion then groups all mixed products correctly.

? What is $D\exp_0(H)$?
- [x] $H$
- [ ] $I$
- [ ] $e^H$
> The linear term in $e^{tH}$ is $tH$.

? Which real matrix cannot be a real matrix exponential?
- [ ] The identity
- [x] A reflection of determinant $-1$
- [ ] A plane rotation
> A real exponential has positive determinant.
```
