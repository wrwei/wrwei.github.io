---
title: What survives a projection?
part: 2
minutes: 55
needs: Dot products, means and two-dimensional vectors
lead: Two very different journeys overlap on a one-dimensional dashboard. Compute their projections and recover the difference that vanished.
goals:
  - Centre scaled features and form a sample covariance matrix
  - Compute scores, reconstructions and residuals
  - Compare variance retained with the distinctions needed for a test
---

## Compress two readings into one {#covariance}

Use the library's ten-minute and one-kilometre units. Four rides give rows $(1,1),(2,4),(4,2),(5,5)$. A one-dimensional display needs a direction along which to place each point. **Principal component analysis** (PCA) chooses a unit direction $u$ maximising sample variance after projection. Subtract the column means $(3,3)$ and stack the centred rows in $X$.

$$
S=\frac{X^\mathsf{T} X}{4-1}=\frac13\begin{pmatrix}10&6\\6&10\end{pmatrix},
\qquad \operatorname{Var}(Xu)=u^\mathsf{T}Su.
$$

The first column has squared sum $4+1+1+4=10$. Cross-products sum to $4-1-1+4=6$. Along $u=(1,1)/\sqrt2$ the eigenvalue is $16/3$. The perpendicular direction $v=(1,-1)/\sqrt2$ has eigenvalue $4/3$. A unit direction $au+bv$ has variance $(16a^2+4b^2)/3$ with $a^2+b^2=1$. Choosing $u$ therefore retains $16/(16+4)=80\%$ of total variance. See [Linear Algebra](../linear-algebra/module_12_EN.html#pca) for the general argument.

## Put a ride back {#reconstruct}

For a row $x$, its score is $s=(x-\bar x)\cdot u$. Reconstruct $\hat x=\bar x+su$. The residual $x-\hat x$ is perpendicular to $u$. A point with score zero returns to the mean even if it lies far from the mean in another direction.

::: compute Audit what the display loses
```python
from math import sqrt, dist, isclose
from statistics import mean

rows = [(1, 1), (2, 4), (4, 2), (5, 5)]
centre = tuple(map(mean, zip(*rows)))
axis = (1/sqrt(2), 1/sqrt(2))
lost = total = 0
for x in rows:
    score = sum((a-b)*u for a, b, u in zip(x, centre, axis))
    fitted = tuple(b+score*u for b, u in zip(centre, axis))
    error = dist(x, fitted)**2
    lost += error
    total += dist(x, centre)**2
    print(x, round(score, 3), tuple(round(a, 2) for a in fitted), round(error, 2))
print(f'retained {1-lost/total:.0%}')
assert isclose(lost, 4) and isclose(total, 20)
```
```output
(1, 1) -2.828 (1.0, 1.0) 0.0
(2, 4) 0.0 (3.0, 3.0) 2.0
(4, 2) 0.0 (3.0, 3.0) 2.0
(5, 5) 2.828 (5.0, 5.0) 0.0
retained 80%
```
The middle rides have identical scores and opposite residuals. One took 20 minutes over 4 km and one took 40 minutes over 2 km. If the workshop wants both fast and slow profiles, retain their original coordinates beside the display. The sum of squared residuals equals three times the discarded sample variance.
:::

## Reuse the axis {#reuse}

Fit the scales, centre and axes once on the reference sample. Keep that order for future data. Reversing an axis flips scores while preserving reconstructed points. Nearly equal eigenvalues can make individual axes sensitive to small changes. Before naming a direction, check how its loadings and the plotted neighbours change under resampling.

## Exercises {#exercises}

:::: exercise An incoming journey {#ex-5-1} ★
Score a 40-minute, 4 km journey and reconstruct it.
::: solution
Its scaled row is $(4,4)$, centred to $(1,1)$. The score $\sqrt2$ restores both coordinates exactly after adding the mean.
```check
same(2/sqrt(2),sqrt(2))
```
:::
::::

:::: exercise Inspect the lost direction {#ex-5-2} ★★
Find the two middle rides' scores on $v$ and their original separation.
::: solution
Centred rows $(-1,1)$ and $(1,-1)$ score $-\sqrt2$ and $\sqrt2$. The separation $2\sqrt2$ lies entirely along the discarded axis.
```check
same(sqrt(2**2+2**2),2*sqrt(2))
```
:::
::::

:::: exercise A constraint on every ride {#ex-5-3} ★★★
The stand permits at most one unit of Euclidean reconstruction error per ride. Test the leading axis and decide if another line through the mean could work.
::: solution
The middle rides have error $\sqrt2$, exceeding one. Four errors of at most one require a squared sum at most four. The leading line already minimises that sum at four, and the unequal eigenvalues make the line unique. Any different line has a larger sum, so no line works.
```check
same(20-16,4)
holds(sqrt(2)>1)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which step makes the fitted line pass through the sample mean when restored?
- [x] Centre and add the mean back
- [ ] Sort rides by time
- [ ] Use only positive scores
> The zero score reconstructs to the mean.

? What does 80% measure here?
- [ ] Fraction of journeys reproduced exactly
- [ ] Accuracy against known labels
- [x] Share of scaled sample variance retained
> The leading eigenvalue is divided by the sum of eigenvalues.

? Replace $u$ by $-u$. What stays the same?
- [ ] Every nonzero score
- [x] Every reconstructed row
- [ ] The signs of the loadings
> The score and axis both reverse, leaving the product unchanged.
```
