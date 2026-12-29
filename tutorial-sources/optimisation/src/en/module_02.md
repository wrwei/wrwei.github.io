---
title: Subgradients and weighted medians
part: 1
minutes: 65
needs: Convex sets, derivatives in one variable and Module 1
lead: Where should a service point sit along a straight street? Vary the cost of distance to see an average turn into a median, then prove the criterion at a corner.
goals:
  - Derive a supporting inequality from convexity
  - Compute a set of slopes at an absolute-value corner
  - Characterise every weighted median, including ties
---

## Choose what distance costs {#cost}

Three houses lie at positions 0, 2 and 10. With one visit to each house, minimising the sum of squared distances gives position 4. Differentiate $x^2+(x-2)^2+(x-10)^2$ to get $6x-24$, which changes sign there. If each kilometre instead costs the same amount, placing the service point at 2 costs 10 kilometres in one-way trips. At 4 it costs 12. How do we prove 2 is best when the cost has no derivative there?

A real function on a convex set $C$ is **convex** if its value on every segment is at most the corresponding linear interpolation of its endpoint values. For $0<t<1$,

$$
f(x+t(y-x))\le (1-t)f(x)+tf(y).
$$

Absolute value satisfies this by the triangle inequality. Translations, nonnegative multiples and finite sums preserve convexity by direct substitution. Thus the total distance is convex. A convex function can also have a whole interval of minimisers, as we will see below.

## A slope can support a corner {#support}

Subtract $f(x)$ in the segment inequality and divide by $t$. When $f$ is differentiable at an interior point $x$, passing to the limit $t\downarrow0$ gives $f(y)\ge f(x)+\nabla f(x)^\top(y-x)$. The tangent plane lies below the graph everywhere. This observation suggests a definition that needs no derivative.

A **subgradient** of $f$ at $x$ is any vector $g$ such that

$$
f(y)\ge f(x)+g^\top(y-x)\quad (y\in C).
$$

Write $\partial f(x)$ for the set of all such vectors, the **subdifferential**. A horizontal support is equivalent to global minimality. Indeed, setting $g=0$ in this definition says exactly that every other feasible value is at least $f(x)$.

::: example The corner of an absolute value nocheck
At zero the condition for $f(x)=|x|$ is $|y|\ge gy$ for every real $y$. Positive $y$ forces $g\le1$. Negative $y$ forces $g\ge-1$. These conditions suffice, so $\partial f(0)=[-1,1]$. Away from zero the only supporting slope is the ordinary derivative, as we see by considering nearby points on both sides.
:::

## Every optimal location {#median}

Suppose house $i$ at $a_i$ needs $w_i>0$ visits, interpreted as weights that may be real. Write $F(x)=\sum_i w_i|x-a_i|$. At $x$ let $L,R,E$ be the total weights strictly to its left, strictly to its right and exactly there. Let $W=L+R+E$.

::: theorem Weighted median rule
A point minimises $F$ precisely when $L\le W/2$ and $R\le W/2$.
:::

::: proof
On a short interval just to the left, every coincident house contributes slope $-w_i$. On the right it contributes $+w_i$. The left and right slopes are therefore $L-R-E$ and $L-R+E$. A supporting slope must lie between these numbers by testing a small move in either direction.

Conversely every slope in this interval is a sum of individual supporting slopes. For the coincident houses choose a common fraction $s\in[-1,1]$ and give each the slope $sw_i$. Adding the individual inequalities gives a global support with slope $L-R+sE$. This also covers $E=0$. Hence zero is available exactly when $2L-W\le0\le W-2R$.
:::

::: compute Check the signs on both sides
Give the last house a second visit. Predict the whole set of minimisers before running the code.
```python
def slopes(x, houses):
    left = sum(w for a, w in houses if a < x)
    right = sum(w for a, w in houses if a > x)
    total = sum(w for a, w in houses)
    return 2*left - total, total - 2*right

for last in (1, 2):
    houses = [(0, 1), (2, 1), (10, last)]
    for x in (0, 2, 4, 10):
        low, high = slopes(x, houses)
        value = sum(w*abs(x-a) for a, w in houses)
        print(last, x, value, (low, high), low <= 0 <= high)
```
```output
1 0 12 (-3, -1) False
1 2 10 (-1, 1) True
1 4 12 (1, 1) False
1 10 18 (1, 3) False
2 0 22 (-4, -2) False
2 2 18 (-2, 0) True
2 4 18 (0, 0) True
2 10 18 (0, 4) True
```
For the doubled last weight, any point between 2 and 10 balances two visits on each side in the open interval. The endpoints satisfy the same weak inequalities. The entire closed interval is optimal, including the noninteger points absent from the printout.
:::

::: widget name=median
Keep one visit at position 2. The dashed line uses the supporting slope closest to zero at the proposed point. First keep the default weights and move the point along the flat section. Then add another visit at 10. Which endpoint remains optimal? Can you change the weights to make the whole segment from 0 to 2 optimal?
:::

## Exercises {#exercises}

:::: exercise Repeated demand {#ex-2-1} ★
Find every minimiser of $2|x+1|+5|x-2|+|x-7|$.
::: solution
The total weight is 8. At 2 the strict side weights are 2 and 1. Anywhere else the weight 5 at 2 lies strictly on one side and exceeds half the total. The unique minimiser is 2 with cost $2\cdot3+5=11$.
```check
same(2*abs(2+1)+5*abs(2-2)+abs(2-7),11)
```
:::
::::

:::: exercise A tilted corner {#ex-2-2} ★★
For which real $c$ does $|x|+cx$ attain its minimum at zero? When is it unique?
::: solution nocheck
At zero the subdifferential is $[c-1,c+1]$, which contains zero for $|c|\le1$. If $|c|<1$ both sides rise away from zero. At $c=1$ every $x\le0$ minimises, and at $c=-1$ every $x\ge0$ minimises. For $|c|>1$ one ray is unbounded below.
:::
::::

:::: exercise A criterion for a unique answer {#ex-2-3} ★★★
Show that $G(x)=\sum_i w_i|x-a_i|+\varepsilon x^2$ has exactly one minimiser if all $w_i>0$ and $\varepsilon>0$.
::: solution nocheck
Since $G(x)\ge\varepsilon x^2$, values outside a large closed interval exceed $G(0)$. Continuity gives existence inside it. The squared term satisfies a strict chord inequality between distinct points. Adding the convex distance function preserves the strict inequality. Two different minimisers would have a midpoint with a smaller value.
:::
::::

## Check yourself {#quiz}

```quiz
? What does $0\in\partial f(x)$ imply for a convex function?
- [ ] $f$ must have a derivative at $x$
- [ ] $f(x)=0$
- [x] $x$ is a global minimiser
> Setting the supporting slope to zero gives $f(y)\ge f(x)$ everywhere in the domain.

? What is the subdifferential of $3|x|$ at zero?
- [ ] $\{-3,3\}$
- [x] $[-3,3]$
- [ ] $\{0\}$
> Every intermediate slope also gives a lower support.

? Two houses at 1 and 5 have equal weights. Where is total absolute distance minimised?
- [x] Everywhere on $[1,5]$
- [ ] Only at 3
- [ ] Only at the two houses
> The distance sum stays at 4 throughout the interval and grows outside it.
```
