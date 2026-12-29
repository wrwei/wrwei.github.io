---
title: Uniform boundedness and the open mapping theorem
part: 4
minutes: 100
needs: Modules 2 and 3
lead: Turn separate bounds for each input into a bound valid for every unit vector, then use the same completeness argument to study inverse maps.
goals:
  - Prove the closed-set form of the Baire category theorem
  - Apply uniform boundedness and identify where completeness is used
  - Derive the open mapping, bounded inverse and closed graph theorems
---

## A bound for each input {#question}

For each $n$ let $T_nx=nx_n$ on $c_{00}$ with the supremum norm. Fix a particular input $x$. After its last nonzero coordinate every output is zero, so $\sup_n\abs{T_nx}<\infty$. Yet $\norm{T_n}=n$ by testing $e_n$. Each input has its own bound and the operator norms grow without limit.

Module 2 showed that $c_{00}$ is incomplete. On a Banach space this pattern cannot occur for bounded linear operators defined on the entire space. To see why, we first study how a complete space can be covered by closed sets.

## A closed set with room inside {#baire}

Write $B(x,r)=\{y:\norm{y-x}<r\}$ for an open ball and $\overline B(x,r)$ for the corresponding closed ball with $\le r$. A set is open if each of its points lies in an open ball contained in the set. A set has nonempty interior if it contains some open ball of positive radius.

::: theorem Baire category theorem for Banach spaces
If a Banach space is a countable union of closed sets $F_n$, at least one $F_n$ contains an open ball of positive radius.
:::

::: proof
Suppose each $F_n$ has empty interior. Inside any starting open ball there is a point outside $F_1$. Since $F_1$ is closed, a sufficiently small closed ball $\overline B(x_1,r_1)$ about that point lies inside the starting ball and avoids $F_1$. Require $0<r_1\le1/2$.

Inside $B(x_{n-1},r_{n-1})$ repeat the construction to avoid $F_n$ with a closed ball of radius $0<r_n\le2^{-n}$. The centres form a Cauchy sequence because all later centres lie in each earlier ball of shrinking diameter. Completeness supplies a limit. Closedness puts that limit in every chosen closed ball, hence outside every $F_n$, contradicting the cover.
:::

## Exchange the order of two bounds {#ubp}

::: theorem Uniform boundedness principle
Let $X$ be Banach, $Y$ normed and $\mathcal T$ a nonempty family in $\mathcal B(X,Y)$. If $\sup_{T\in\mathcal T}\norm{Tx}<\infty$ for every $x\in X$, then $\sup_{T\in\mathcal T}\norm T<\infty$.
:::

::: proof
For positive integers $m$ let $F_m=\{x:\norm{Tx}\le m\ \forall T\in\mathcal T\}$. This is an intersection of closed sets by continuity, and these $F_m$ cover $X$ by hypothesis. Baire supplies $B(x_0,r)\subseteq F_m$ for some $m,r>0$. For $\norm u\le1$, both $x_0$ and $x_0+(r/2)u$ lie in this ball. For every $T$ we obtain
$$
\frac r2\norm{Tu}\le\norm{T(x_0+(r/2)u)}+\norm{Tx_0}\le2m.
$$
Thus $\norm T\le4m/r$ simultaneously for all $T\in\mathcal T$.
:::

::: compute A single input that exposes the growing norms
Extend the opening operators to $\ell^\infty$. Compare a sequence cut off after coordinate $8$ with $x_n=1/\sqrt n$. The latter is bounded, and its images $\sqrt n$ grow without bound.
```python
from math import sqrt

for n in (1, 4, 9, 16, 100, 10000):
    x = 1 / sqrt(n)
    short = x if n <= 8 else 0
    print(n, f"{n*short:.2f}", f"{n*x:.2f}", n)
```
```output
1 1.00 1.00 1
4 2.00 2.00 4
9 0.00 3.00 9
16 0.00 4.00 16
100 0.00 10.00 100
10000 0.00 100.00 10000
```
The last column is the operator norm. The principle predicts that some single input must expose unbounded outputs on a Banach domain. It need not attain each operator norm.
:::

## From approximate solutions to exact ones {#open}

::: theorem Open mapping theorem
A bounded linear surjection $T:X\to Y$ between Banach spaces maps open sets to open sets.
:::

::: proof
Put $U=B_X(0,1)$. Surjectivity implies $Y=\bigcup_{n\ge1}\overline{T(nU)}$, where the bar denotes closure. By Baire in $Y$, some closure contains $B_Y(y_0,r)$. For $\norm y<r$, both $y_0+y$ and $y_0$ are limits of images of inputs of norm below $n$. Subtract the approximations. Their differences have input norms below $2n$, so $y\in\overline{T(2nU)}$. Scaling yields
$$
B_Y(0,\delta)\subseteq\overline{T(U)},\qquad\delta=\frac r{2n}>0.
$$

Now take $\norm y<\delta/2$. Using the scaled inclusion choose $\norm{x_1}<1/2$ with $\norm{y-Tx_1}<\delta/4$. Approximate the residual by $Tx_2$ with $\norm{x_2}<1/4$ leaving error below $\delta/8$. Continue so $\norm{x_j}<2^{-j}$ and the residual after $j$ steps is below $\delta\,2^{-j-1}$.

By completeness of $X$, the series $\sum_j x_j$ converges to $x$ with $\norm x<1$, since already the first term is strictly below its budget. Continuity gives $Tx=y$. Thus $T(U)$ contains $B_Y(0,\delta/2)$. Translating and scaling show that the image of every open set contains an open ball about each image point.
:::

The proof uses completeness twice. Completeness of the codomain gives a ball of outputs that can be approximated by images of unit-ball inputs. Completeness of the domain lets the corrections sum to an exact input.

## Two consequences for inverse problems {#closedgraph}

A bounded linear bijection between Banach spaces has a **bounded inverse**. Openness of $T$ is continuity of $T^{-1}$, and this inverse is linear.

The **closed graph theorem** says that a linear $A:X\to Y$ defined on all of a Banach space $X$ with Banach target $Y$ is bounded if its graph $G=\{(x,Ax):x\in X\}$ is closed. Indeed $X\times Y$ is Banach under $\norm{(x,y)}=\norm x+\norm y$ by coordinatewise completeness. Thus $G$ is Banach. The first-coordinate map $G\to X$ is a bounded linear bijection. Its inverse $x\mapsto(x,Ax)$ is bounded by the preceding result. Composing with the second-coordinate map proves boundedness of $A$.

## Exercises {#exercises}

:::: exercise A bounded family without a computed constant {#ex-7-1} ★
If $T_n:X\to Y$ are bounded linear operators on a Banach domain and $T_nx$ converges for every $x$, show $\sup_n\norm{T_n}<\infty$.
::: solution nocheck
Each converging output sequence is bounded. Apply uniform boundedness to the family $\{T_n\}$.
:::
::::

:::: exercise An incomplete target {#ex-7-2} ★★
Consider the identity from $C[0,1]$ with the supremum norm onto the same space with the integral norm. Show that the inverse is unbounded. What does this imply about the target?
::: solution nocheck
The forward map is bounded since $\norm f_1\le\norm f_\infty$. For $t^n$ the inverse amplifies by $n+1$. If the target were Banach, the bounded inverse theorem would forbid this. Thus it is incomplete.
:::
::::

:::: exercise Check a graph by sequences {#ex-7-3} ★★★
Let $A:X\to Y$ be linear between Banach spaces. Suppose $x_n\to0$ and $Ax_n\to y$ always imply $y=0$. Prove $A$ is bounded.
::: solution nocheck
For any convergent graph sequence $(x_n,Ax_n)\to(x,z)$ we have $x_n-x\to0$ and $A(x_n-x)\to z-Ax$. The assumption gives $z=Ax$. The graph is closed, so the closed graph theorem applies.
:::
::::

## Check yourself {#quiz}

```quiz
? Where does the uniform boundedness proof apply Baire?
- [x] The domain $X$
- [ ] Only the target $Y$
- [ ] The scalar field alone
> The closed sets consist of inputs with a common output bound.

? What turns the ball in the closure of an image into a ball in the image?
- [ ] Throwing away all error terms
- [x] Summing successively smaller input corrections
- [ ] Assuming every image is closed
> The series of corrections converges in the complete domain and continuity gives the exact output.

? Which additional condition makes a bounded linear surjection between Banach spaces invertible?
- [ ] It has a nonzero kernel.
- [ ] It maps zero to zero.
- [x] It is injective.
> Bijectivity gives an inverse and the open mapping theorem gives continuity of that inverse.
```
