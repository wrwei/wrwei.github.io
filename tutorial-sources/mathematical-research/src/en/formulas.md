---
title: Formula sheet
lead: Compare the same three measurements with a different pair fixed each time.
---

## Tree conventions {#range}

For finite simple unweighted trees of order $n\ge3$, the leaf count $f$ and the diameter in edges $d$ both lie between $2$ and $n-1$. Put $d=2h+s$ with $h=\lfloor d/2\rfloor$ and $s\in\{0,1\}$.

| Fixed | Possible values |
| --- | --- |
| $d,f$ | $d+f-1\le n\le1+s+fh$ |
| $n,d$ | $\lceil(n-1-s)/h\rceil\le f\le n-d+1$ |
| $n,f$ | $2q+\min(r,2)\le d\le n-f+1$ |

In the last row $n-1=qf+r$ with $0\le r<f$. The [construction in Module 6](module_06_EN.html#classification) gives every permitted order. For the diameter interval note that $C(d)=fh+s$ increases with $d$, while $d\le n-f+1$ bounds the other end. Thus every diameter between its endpoints satisfies the same criterion.

The two minima correspond to [Qiao and Zhan (2022), Theorems 2 and 3](https://doi.org/10.21136/CMJ.2021.0492-20). Our derivations appear in [Module 6](module_06_EN.html#corollary) and [Module 8](module_08_EN.html#solution).

## Cross-checks {#checks}

On $n$ fixed labels there are $n^{n-2}$ trees for $n\ge2$. A Prüfer word contains $\deg(i)-1$ occurrences of each label $i$. Its absent labels give the leaves. For arms with lengths $a_1\ge a_2\ge\cdots\ge a_f\ge1$ meeting only at the hub, use

$$
n=1+\sum_{i=1}^f a_i,\qquad d=a_1+a_2.
$$
