---
title: Projection and representation
part: 3
minutes: 95
needs: Modules 4 and 5
lead: Find the closest point in a closed subspace and use the resulting geometry to represent every bounded linear measurement by a vector.
goals:
  - Construct the nearest vector in a closed subspace
  - Prove the Riesz representation theorem and distinguish weak and norm convergence in Hilbert space
  - Define adjoints and derive the normal equations for a best fit
---

## The first obstacle to a best fit {#projection}

Suppose the possible model outputs form a subspace $M$ of a real Hilbert space $H$. Given a target $x$, write $d=\inf_{m\in M}\norm{x-m}$. The infimum gives a sequence of increasingly good fits. In infinite dimensions a bounded sequence may have no convergent subsequence, as distinct coordinate vectors in $\ell^2$ are always $\sqrt2$ apart. We need an argument tied to the special choice of a minimising sequence.

::: theorem Orthogonal projection theorem
For a closed linear subspace $M$ of a real Hilbert space $H$, each $x\in H$ has a unique nearest point $p\in M$. It is characterised by $x-p\in M^\perp$, where $M^\perp=\{r:\langle r,m\rangle=0\text{ for all }m\in M\}$.
:::

::: proof
Choose $m_n\in M$ with $\norm{x-m_n}\to d$. The parallelogram identity from Module 5, applied to $x-m_n$ and $x-m_k$, gives
$$
\begin{aligned}
\norm{m_n-m_k}^2
&=2\norm{x-m_n}^2+2\norm{x-m_k}^2\\
&\quad-4\norm{x-(m_n+m_k)/2}^2\\
&\le 2\norm{x-m_n}^2+2\norm{x-m_k}^2-4d^2.
\end{aligned}
$$
The midpoint belongs to $M$, which gives the last inequality. The bound tends to zero as both indices grow. Thus $(m_n)$ is Cauchy and converges to $p\in M$ by completeness and closedness. Norm continuity yields $\norm{x-p}=d$.

For $m\in M$ and real $t$, $p+tm$ is also admissible. Expanding $\norm{x-p-tm}^2$ shows that its minimum at $t=0$ requires $\langle x-p,m\rangle=0$. Indeed if $m\ne0$ the minimising value is $\langle x-p,m\rangle/\norm m^2$. Conversely if $x-p$ is orthogonal to $M$, then for any $u\in M$,
$$
\norm{x-u}^2=\norm{x-p}^2+\norm{p-u}^2.
$$
This is strictly larger than $\norm{x-p}^2$ unless $u=p$, proving optimality and uniqueness.
:::

Write $p=P_Mx$. Each $x$ has the unique decomposition $x=P_Mx+(x-P_Mx)$ in $M+M^\perp$. Adding decompositions and scaling them proves $P_M$ is linear. Also $P_M^2=P_M$ and $\norm{P_Mx}\le\norm x$ by Pythagoras. A nonzero subspace gives $\norm{P_M}=1$ by testing a unit vector in $M$.

## A vector for every measurement {#riesz}

::: theorem Riesz representation for real Hilbert spaces
For every $F\in H^*$ there is a unique $y\in H$ such that $F(x)=\langle x,y\rangle$ for all $x\in H$. Moreover $\norm F=\norm y$.
:::

::: proof
If $F=0$, use $y=0$. Otherwise $M=\ker F$ is closed by continuity. Pick $x_0$ with $F(x_0)\ne0$ and let $z=x_0-P_Mx_0$. Then $z\perp M$ and $F(z)=F(x_0)\ne0$. Subtract the right multiple of $z$ to enter the kernel,
$$
x-\frac{F(x)}{F(z)}z\in M.
$$
Taking its inner product with $z$ gives $F(x)=\langle x,y\rangle$ with $y=F(z)z/\norm z^2$. Two representing vectors would have difference orthogonal to every vector, including itself. Cauchy–Schwarz yields $\norm F\le\norm y$, and for $y\ne0$ equality follows by testing $y/\norm y$.
:::

## What can converge when the vectors stay apart? {#weak}

A sequence $x_n$ **converges weakly** to $x$, written $x_n\rightharpoonup x$, if $F(x_n)\to F(x)$ for every $F\in H^*$. By Riesz representation this means $\langle x_n,y\rangle\to\langle x,y\rangle$ for every fixed $y\in H$. Norm convergence implies weak convergence by Cauchy–Schwarz.

Consider the coordinate vectors $e_n$ in $\ell^2$ again. For fixed $y$, $\langle e_n,y\rangle=y_n\to0$ since $\sum_j y_j^2<\infty$. Thus $e_n\rightharpoonup0$ while $\norm{e_n}=1$. The test vector $y=e_n$ detecting that unit length changes with $n$. Conversely, testing **only** individual coordinates can miss a failure of weak convergence. Each coordinate of $n e_n$ eventually vanishes, yet $y=(1/j)_{j\ge1}\in\ell^2$ gives $\langle n e_n,y\rangle=1$ for all $n$.

::: theorem A weakly convergent subsequence
Every bounded sequence in a Hilbert space has a weakly convergent subsequence.
:::

::: proof
Suppose $\norm{x_n}\le B$. Apply Gram–Schmidt to $x_1,x_2,\ldots$, skipping zero residuals. The resulting orthonormal vectors $u_j$ span a dense subspace of $M=\overline{\operatorname{span}}\{x_n:n\ge1\}$. If there are only finitely many $u_j$, compactness of closed balls in finite dimensions gives a norm-convergent subsequence.

Otherwise select a subsequence along which the first coefficient converges, then a subsequence of that one for the second coefficient, and continue. Each scalar sequence is bounded by $B$. The diagonal sequence $z_k$ consisting of the $k$th term of the $k$th subsequence satisfies $\langle z_k,u_j\rangle\to a_j$ for every fixed $j$. For each finite $m$, Bessel gives
$$
\sum_{j=1}^m a_j^2=\lim_{k\to\infty}\sum_{j=1}^m\langle z_k,u_j\rangle^2\le B^2.
$$
Thus the series $x=\sum_j a_j u_j$ has Cauchy partial sums by Pythagoras, so it converges in $M$ with $\norm x\le B$. For arbitrary $y\in H$ approximate $P_My$ by a finite combination $v$ of the $u_j$. Since $z_k-x\in M$,
$$
\abs{\langle z_k-x,y\rangle}
\le\abs{\langle z_k-x,v\rangle}+2B\norm{P_My-v}.
$$
First make the second term arbitrarily small by choosing $v$, then let $k$ grow to make the first term small by coefficient convergence. This proves $z_k\rightharpoonup x$.
:::

Why is this useful in minimisation? If $x_n\rightharpoonup x$, expanding the square gives
$$
\norm{x_n}^2=\norm x^2+2\langle x_n-x,x\rangle+\norm{x_n-x}^2.
$$
The middle term tends to zero and the last is nonnegative. Thus $\norm x^2\le\liminf_n\norm{x_n}^2$. This **weak lower semicontinuity** keeps the squared norm from increasing at the limit. To turn a minimising sequence into a minimiser one must also check that the constraints survive weak convergence.

## Adjoints and the normal equations {#adjoint}

For a bounded linear map $A:H\to K$ of real Hilbert spaces, fix $y\in K$. The functional $x\mapsto\langle Ax,y\rangle$ has norm at most $\norm A\norm y$. Its unique representing vector in $H$ is called $A^*y$. Thus the **adjoint** satisfies

$$
\langle Ax,y\rangle_K=\langle x,A^*y\rangle_H.
$$

Uniqueness implies linearity of $A^*$ in $y$. The norm bound gives $\norm{A^*}\le\norm A$. By symmetry $(A^*)^*=A$, yielding equality of norms. In standard Euclidean coordinates the adjoint is the transpose.

To minimise $\norm{Ax-b}$, the residual $b-Ax$ must be orthogonal to every $Av$. Equivalently $A^*(b-Ax)=0$, giving the **normal equations** $A^*Ax=A^*b$. This condition is sufficient by Pythagoras. If the range of $A$ is closed, projection guarantees a best output for every $b$. Distinct inputs can give the same best output if $\ker A$ is nonzero.

::: compute Fit a line on a centred grid
Fit $u+vt$ to the values $1,2,6$ at $t=-1,0,1$. The columns of ones and times are orthogonal since the times sum to zero. Divide the inner product with each column by its squared length. Verify both residual conditions exactly.
```python
from fractions import Fraction

t = [-1, 0, 1]
b = [1, 2, 6]
u = Fraction(sum(b), len(b))
v = Fraction(sum(s*y for s, y in zip(t, b)), sum(s*s for s in t))
r = [y-u-v*s for s, y in zip(t, b)]
print(u, v)
print(*(str(a) for a in r))
print(sum(r), sum(s*a for s, a in zip(t, r)))
```
```output
3 5/2
1/2 -1 1/2
0 0
```
:::

## Exercises {#exercises}

:::: exercise Project onto constants {#ex-6-1} ★
Find the nearest vector to $(2,3,7)$ in the span of $(1,1,1)$ in Euclidean space.
::: solution
The coefficient is $(2+3+7)/3=4$, giving $(4,4,4)$. The residual $(-2,-1,3)$ sums to zero and is orthogonal to the constant direction.
```check
v=Matrix([2,3,7])
e=Matrix([1,1,1])
same(v.dot(e)/e.dot(e),4)
same((v-4*e).dot(e),0)
```
:::
::::

:::: exercise The adjoint of a shift {#ex-6-2} ★★
On $\ell^2$, $S(x_1,x_2,\ldots)=(0,x_1,x_2,\ldots)$. Find $S^*$ and compare $S^*S$ with $SS^*$.
::: solution nocheck
Since $\langle Sx,y\rangle=\sum_{j\ge1}x_jy_{j+1}$, we have $S^*y=(y_2,y_3,\ldots)$. Then $S^*S=I$ and $SS^*y=(0,y_2,y_3,\ldots)$, the projection onto sequences with first coordinate zero.
:::
::::

:::: exercise A distance with no nearest point {#ex-6-3} ★★★
In $\ell^2$ let $M=c_{00}$. Show that $x=(1,1/2,1/3,\ldots)$ has distance zero to $M$ but no closest point in it.
::: solution nocheck
The reciprocal squares are summable. Truncating $x$ gives members of $M$ with squared errors $\sum_{j>n}1/j^2\to0$. A closest point would therefore have distance zero and be $x$ itself, which has infinite support. The subspace fails closedness.
:::
::::

:::: exercise Recover norm convergence {#ex-6-4} ★★
Suppose $x_n\rightharpoonup x$ in a Hilbert space. Show that $x_n$ converges to $x$ in norm if and only if $\norm{x_n}\to\norm x$. Explain why a convergent sequence of lengths alone is insufficient.
::: solution nocheck
One direction follows from $\abs{\norm{x_n}-\norm x}\le\norm{x_n-x}$. Conversely, the identity $\norm{x_n-x}^2=\norm{x_n}^2-2\langle x_n,x\rangle+\norm x^2$ has limit zero under the two hypotheses. The coordinate vectors $e_n$ in $\ell^2$ all have length one but converge weakly to zero, whose length is zero. The lengths must converge to the correct value.
:::
::::

## Check yourself {#quiz}

```quiz
? Which property identifies the projection $p\in M$ of $x$?
- [x] $x-p\perp M$
- [ ] $p\perp M$
- [ ] $x+p=0$
> The residual is orthogonal to every allowed correction.

? Why is $\ker F$ closed for $F\in H^*$?
- [ ] It is always finite dimensional.
- [ ] It contains only zero.
- [x] $F$ is continuous.
> A convergent sequence of zeros has a zero as its limit.

? What guarantees a unique input once a best output exists?
- [ ] $A$ is bounded.
- [x] $\ker A=\{0\}$
- [ ] $b$ has unit norm.
> Two inputs with equal output differ by a kernel vector.
```
