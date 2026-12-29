---
title: Tabular prediction reference sheet
lead: Each rule assumes equal row weights unless a bootstrap draw repeats a row. Keep units and training membership beside every fitted quantity.
---

## From rows to predictions {#targets}

For $n>0$ targets define $m=\sum_i y_i/n$. The best constant under squared loss is $m$. The error sum is $S=\sum_i y_i^2-nm^2$. Its mean is $S/n$. In the club example the sum has units of squared minutes. For classification with equal error costs return a most frequent label.

With training span $r_j$ on feature $j$, rank by $d^2(x,z)=\sum_{j:r_j>0}((x_j-z_j)/r_j)^2$. Average the targets of the first $k$ rows for $1\le k\le n$. Fix a tie order before predicting. See the [neighbour lab](module_02_EN.html#scale).

## Compare nonempty children {#trees}

| Quantity | Rule |
| --- | --- |
| Regression gain | $S(P)-S(L)-S(R)$ using each node's own mean |
| Equivalent gain | $ab(u-v)^2/(a+b)$ for sizes $a,b$ and means $u,v$ |
| Binary Gini impurity | $G=2p(1-p)$ for positive share $p$ |
| Child impurity | $(aG_L+bG_R)/(a+b)$ |

An upper depth limit $d$ permits at most $2^d$ leaves in a binary tree. With minimum leaf size $h$ and $n\ge h>0$, at most $\lfloor n/h\rfloor$ leaves can be populated. Both bounds apply.

## Resample and refit {#sample}

A specified row is omitted with probability $(1-1/n)^n$ in a bootstrap sample of size $n$ from $n$ equally likely rows. At prediction time average the fitted values across all trees. For an out-of-bag estimate average only over trees omitting that row and mark an empty subset unavailable. Refit all learned transformations within each training window before comparing candidates on a [later batch](module_06_EN.html#folds).
