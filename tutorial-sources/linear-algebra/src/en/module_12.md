---
title: Low-rank approximation and PCA
part: 3
minutes: 95
needs: Modules 8, 10 and 11
lead: Compress a matrix, derive principal component analysis, and check a complete reconstruction by hand and in Python.
goals:
  - Predict the error of a truncated SVD
  - Centre data and find its principal component directions
  - Reconstruct data and judge the effect of changing feature units
---

## Keep the strongest directions {#low-rank}

The Frobenius norm $\|A\|_F$ is the square root of the sum of squared entries. For $0\le k\le\operatorname{rank} A$, the truncation $A_k=\sum_{i=1}^k\sigma_i\mathbf u_i\mathbf v_i^\mathsf T$ keeps the $k$ largest singular values. Multiplication by an orthogonal matrix on the left preserves column lengths. Multiplication by one on the right preserves row lengths. Either operation therefore preserves the Frobenius norm. In singular coordinates this gives
$\|A-A_k\|_F^2=\sum_{i>k}\sigma_i^2$. The truncation attains the smallest Frobenius error among matrices of rank at most $k$.

To see why, let $P$ project orthogonally onto the column space of a competitor $B$ of rank at most $k$. Since $PB=B$, each column of $A-B$ splits into two perpendicular parts. Adding their squared lengths gives
$\|A-B\|_F^2=\|(I-P)A\|_F^2+\|PA-B\|_F^2$.
Among matrices whose columns lie in the range of $P$, choosing $B=PA$ therefore gives the least error. The first term is $\|A\|_F^2-\|PA\|_F^2$, so we want to retain as much energy as possible.

If $A$ has $m$ rows, complete its left singular vectors to an orthonormal basis of $\mathbb R^m$ and set $\sigma_i=0$ beyond the rank. In singular coordinates,
$\|PA\|_F^2=\sum_{i=1}^m \sigma_i^2\|P\mathbf u_i\|^2$.
Each weight $\|P\mathbf u_i\|^2$ lies in $[0,1]$. To sum them, take an orthonormal basis of the range of $P$. Each basis vector contributes the sum of its squared coordinates along all the $\mathbf u_i$, which is $1$. Thus the weights sum to $\operatorname{rank}P\le k$. Moving weight from a smaller singular value to a larger one can only increase the sum, so its maximum is $\sum_{i=1}^k\sigma_i^2$. Projecting onto the first $k$ left singular vectors attains this bound and gives $PA=A_k$.

::: example A tie at the cutoff
For $A=I_2$ and $k=1$, either $\operatorname{diag}(1,0)$ or $\operatorname{diag}(0,1)$ gives squared error $1$. The best approximation need not be unique.
```check
for projection12 in (diag(1,0),diag(0,1)):
    same(sum(v**2 for v in diag(1,1)-projection12),1)
```
:::

::: widget name=truncation
Increase the retained rank. Compare the reconstruction with the original matrix and notice the error contributed by each discarded singular value.
:::

## Find the directions of greatest sample variance {#pca}

Store $m>1$ observations as rows. Subtract each column mean to get the centred matrix $X$. Its sample covariance matrix is $C=X^\mathsf TX/(m-1)$. A unit direction $\mathbf v$ gives scores $X\mathbf v$, with sample variance $\mathbf v^\mathsf TC\mathbf v$. In eigenvector coordinates this is a weighted average of the covariance eigenvalues. The maximum is the largest eigenvalue. To find each subsequent principal direction, maximise the variance again over unit vectors perpendicular to the directions already chosen.

The first $k$ right singular vectors of $X$ therefore span a principal subspace. Collect these directions as the columns of $V_k$. Form the score matrix $XV_k$ and reconstruct the centred observations as $XV_k V_k^\mathsf T$. Add the mean back to express the reconstruction in the original coordinate system. The covariance eigenvalues are the squared singular values divided by $m-1$, padded with zeros if there are more features than observations. When the total variance is positive, the fraction explained by a component is its eigenvalue divided by their sum.

::: example Four centred observations
Take $(3,0),(-3,0),(0,1),(0,-1)$. Both means are zero. The scatter matrix $X^\mathsf TX$ has diagonal entries $18,2$ and zero off-diagonal entries. The first component lies along the first coordinate and explains $18/(18+2)=9/10$ of the variance. Reconstruction with one component sends the last two observations to the origin. The squared reconstruction error is $2$.
```check
X12=Matrix([[3,0],[-3,0],[0,1],[0,-1]])
P12=diag(1,0)
same(X12.T*X12,diag(18,2)); same(Rational(18,20),Rational(9,10))
same(sum(v**2 for v in X12-X12*P12),2)
```
:::

PCA depends on units. Converting a column from metres to millimetres multiplies its numerical variance by $1000^2$. Standardise when you mean to compare relative variation across nonconstant features. Keep the original units when the absolute sizes of the deviations matter. Explained variance measures reconstruction in the chosen coordinates, so assess prediction or classification separately.

::: compute Centring, scoring and reconstructing
```python
from sympy import Matrix, ones

data = Matrix([[13, 5], [7, 5], [10, 6], [10, 4]])
mean = ones(1, 4) * data / 4
X = data - ones(4, 1) * mean
v = Matrix([1, 0])
scores = X * v
reconstruction = scores * v.T + ones(4, 1) * mean
print(list(mean))
print(list(scores))
print(reconstruction.tolist())
print(sum(t**2 for t in data - reconstruction))
```
```output
[10, 5]
[3, -3, 0, 0]
[[13, 5], [7, 5], [10, 5], [10, 5]]
2
```
:::

::: compute Find the component numerically

A numerical SVD can choose either sign for a singular vector. The reconstruction uses both the score and the direction, so a sign flip cancels. The code keeps one component and computes the squared reconstruction error in the original coordinates.

```python
import numpy as np

data = np.array([[13., 5.], [7., 5.], [10., 6.], [10., 4.]])
mean = data.mean(axis=0)
X = data - mean
_, singular, vt = np.linalg.svd(X, full_matrices=False)
direction = vt[0]
scores = X @ direction
restored = scores[:, None] * direction + mean
explained = singular[0] ** 2 / np.dot(singular, singular)
print(f"first component explains {explained:.1%}")
print(f"squared reconstruction error = {np.sum((data - restored)**2):.0f}")
```
```output
first component explains 90.0%
squared reconstruction error = 2
```
:::

## Exercises {#exercises}

:::: exercise Discarded energy {#ex-12-1} ★
If the singular values are $5,3,1$, find the Frobenius error of the best rank-one approximation.
::: solution
Discard $3$ and $1$. The sum of their squares is $10$, so the error is $\sqrt{10}$.
```check
same(sqrt(3**2+1**2),sqrt(10))
```
:::
::::

:::: exercise Change the units {#ex-12-2} ★★
In the worked example, multiply the second coordinate by $4$. Which axis now gives the first component, and what fraction of variance does it explain?
::: solution
The diagonal entries of the scatter matrix become $18$ and $16\cdot2=32$. The second axis leads, explaining $32/(18+32)=16/25$.
```check
Y12=X12*diag(1,4)
same(Y12.T*Y12,diag(18,32)); same(Rational(32,50),Rational(16,25))
```
:::
::::

:::: exercise A rotated principal component {#ex-12-3} ★★★
For centred observations $(2,2),(-2,-2),(1,-1),(-1,1)$, find a unit first component and the squared one-component reconstruction error.
::: solution
The scatter matrix has rows $(10,6)$ and $(6,10)$. Along $(1,1)^\mathsf T/\sqrt2$ its eigenvalue is $16$. Along $(1,-1)^\mathsf T/\sqrt2$ the eigenvalue is $4$. The first direction leads. Projecting onto it sends the last two observations to the origin, each of squared length $2$, so the total squared error is $4$.
```check
X12=Matrix([[2,2],[-2,-2],[1,-1],[-1,1]])
v12=Matrix([1,1])/sqrt(2)
same(X12.T*X12,Matrix([[10,6],[6,10]]))
same(X12.T*X12*v12,16*v12)
same(sum(x**2 for x in X12-X12*v12*v12.T),4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does subtracting column means do before PCA?
- [ ] Forces every observation to have unit norm
- [x] Places the centre of the observations at the origin
- [ ] Makes the covariance diagonal
> Every centred column has zero mean. Correlations can still remain.

? Which quantity gives the squared Frobenius error of the rank-$k$ truncation?
- [ ] The first discarded singular value
- [ ] The sum of all retained singular values
- [x] The sum of squares of the discarded singular values
> Orthogonal changes of coordinates preserve the Frobenius norm.

? How do you return a centred PCA reconstruction to the original coordinates?
- [x] Add the original column means
- [ ] Re-centre and discard the means again
- [ ] Divide by the number of observations
> Centring subtracted the means, so undo that shift after projection.
```
