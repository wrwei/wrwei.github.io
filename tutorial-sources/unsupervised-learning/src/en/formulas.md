---
title: Unsupervised learning reference sheet
lead: Match the calculation to the question, from the meaning of a unit to the largest uncovered gap.
---

## Choose a geometry {#geometry}

For coordinates $j$ with fixed positive scales $s_j$, compute $d(x,y)^2=\sum_j((x_j-y_j)/s_j)^2$. Fit any data-dependent scales on reference rows only. For the [workshop](module_01_EN.html#scale), time is divided by ten minutes and distance by one kilometre.

For $n>1$ centred scaled rows in $X$, the sample covariance is $S=X^\mathsf{T}X/(n-1)$. A unit leading eigenvector $u$ yields scores $Xu$. Keeping one axis retains $\lambda_1/\sum_j\lambda_j$ of total variance when that total is positive. Multiply a score by $u$, add the scaled mean and undo scaling to reconstruct physical units.

## Group observations {#groups}

| Method | Calculation | Interpretation |
| --- | --- | --- |
| K-means | $\sum_i\lVert x_i-\mu_{c_i}\rVert^2$ | Minimise squared error with unconstrained means |
| Single linkage | $\min_{i\in A,j\in B} d_{ij}$ | A short bridge suffices |
| Complete linkage | $\max_{i\in A,j\in B} d_{ij}$ | A cut bounds the diameter |
| Average linkage | $\sum_{i\in A,j\in B}d_{ij}/(\lvert A\rvert\lvert B\rvert)$ | Weight each cross pair equally |
| DBSCAN | $\sum_j\mathbf 1[d_{ij}\le\varepsilon]\ge m$ | Core test including self |

## Audit a result {#audit}

For a non-singleton, take the mean distance $a$ to its other members and the smallest mean $b$ to another group. Use $(b-a)/\max(a,b)$ for the [silhouette](module_06_EN.html#silhouette), assigning zero for a zero denominator or singleton. Compare co-membership pair sets by the size of their intersection divided by the size of their non-empty union.

For fixed replay set $P$, calculate $e_i=\min_{p\in P}d(x_i,x_p)$. Minimise $\max_i e_i$ on the reference sample. Measure the fraction with $e_i\le2$ on a [later batch](module_07_EN.html#audit), comparing before rounding.
