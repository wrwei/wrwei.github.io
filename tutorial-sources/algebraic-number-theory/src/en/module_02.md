---
title: Algebraic integers and discriminants
part: 1
minutes: 85
needs: Trace, norm, minimal polynomials and congruences
lead: The number $(1+\sqrt5)/2$ has a denominator of two but behaves as an integer in its field. Find out when half-integer coordinates are allowed and construct a basis for the full ring.
goals:
  - Use monic polynomials to characterise integrality
  - Prove the integral basis formula for both congruence cases
  - Compute the discriminant and explain why the chosen integral basis does not affect it
---

## The importance of being monic {#monic}

A complex number is an **algebraic integer** if it is a root of a monic polynomial of positive degree in $\mathbb Z[t]$. Every rational number satisfies some integer polynomial, so omitting the leading coefficient condition would make this a poor extension of ordinary integrality.

For example a reduced fraction $a/b$ with $b>0$ satisfying a monic relation of degree $k$ gives $b\mid a^k$ after clearing denominators. Coprimality forces $b=1$. Thus the rational algebraic integers are exactly $\mathbb Z$.

::: theorem The minimal polynomial test
An algebraic number is an algebraic integer if and only if its monic minimal polynomial over $\mathbb Q$ has integer coefficients.
:::
::: proof
An integer polynomial is primitive if its coefficients have greatest common divisor one. A product of two primitive polynomials is primitive. If a prime divided every coefficient of the product, reduction modulo that prime would give a product of two nonzero polynomials equal to zero over a field, which is impossible.

If $\alpha$ satisfies a monic integer polynomial $P$, divide by its monic minimal polynomial $m$ over $\mathbb Q$ to write $P=mh$ with $h$ monic and rational. Clear denominators and remove common factors to write $m=f/a,h=g/b$ with primitive integer $f,g$ and positive integer leading coefficients $a,b$. Then $fg=abP$. The left is primitive while every coefficient on the right is divisible by $ab$, so $a=b=1$. This gives the required integrality of $m$. The reverse implication follows from the definition.
:::

Write $\mathcal O_K$ for the set of algebraic integers in $K=\mathbb Q(\sqrt d)$. For this quadratic field [Module 1](module_01_EN.html#norm) now gives the following test for nonrational elements. It also holds for rational elements, since $q^2\in\mathbb Z$ with rational $q$ forces $q\in\mathbb Z$ by reducing the fraction.

$$
\alpha\in\mathcal O_K
\iff\operatorname{Tr}(\alpha),N(\alpha)\in\mathbb Z.
$$

## Classify the possible denominators {#basis}

Keep $d\ne0,1$ squarefree as before. For an integral $\alpha=a+b\sqrt d$ put $m=2a=\operatorname{Tr}(\alpha)$ and $n=2b$. We know $m\in\mathbb Z$ and

$$
dn^2=m^2-4N(\alpha)\in\mathbb Z.
$$

If $n=u/v$ in lowest terms then $v^2$ divides $d$, forcing $v=1$ for positive $v$. Thus $m,n$ are both integers. The remaining condition for integrality is $m^2\equiv dn^2\pmod4$.

If $n$ is even, then $m$ is even. If $n$ is odd, then $n^2\equiv1\pmod4$. A square modulo four is zero or one, and squarefree $d$ cannot be zero modulo four. Consequently an odd $n$ requires $d\equiv1\pmod4$ and odd $m$. Conversely these parity conditions suffice.

It follows that $\mathcal O_K=\mathbb Z+\mathbb Z\omega$ where

$$
\omega=\begin{cases}
(1+\sqrt d)/2 & d\equiv1\pmod4,\\
\sqrt d & d\equiv2,3\pmod4.
\end{cases}
$$

In the first case use $\alpha=(m-n)/2+n\omega$. In the second both coefficients in $1,\sqrt d$ are already integers. Write $T=\operatorname{Tr}(\omega)$ and $U=N(\omega)$. The relation $\omega^2=T\omega-U$ has integer coefficients and proves closure under multiplication. Thus $\mathcal O_K$ is a ring, called the **ring of integers**. The pair $1,\omega$ is an **integral basis** because each ring element has unique integer coordinates.

## A basis-independent integer {#discriminant}

For a basis $\alpha_1,\alpha_2$ of the ring as an additive group, form the matrix with entries $\operatorname{Tr}(\alpha_i\alpha_j)$. Its determinant is the **field discriminant** $\Delta_K$. A new integral basis is related by an integer matrix $A$ with integer inverse. Thus $\det A=\pm1$. The trace matrix changes from $B$ to $A^\top BA$, leaving its determinant unchanged.

For $1,\omega$ we have $\operatorname{Tr}(\omega^2)=T^2-2U$, giving

$$
\begin{aligned}
\Delta_K&=\det\begin{pmatrix}2&T\\T&T^2-2U\end{pmatrix}\\
&=T^2-4U=(\omega-\bar\omega)^2\\
&=\begin{cases}d& d\equiv1\pmod4,\\
4d & d\equiv2,3\pmod4.
\end{cases}
\end{aligned}
$$

::: compute Test half-integer coordinates
For $\alpha=(m+n\sqrt d)/2$ list the possible parities of $m,n$. Four consecutive representatives in each coordinate suffice for a test modulo four.
```python
from itertools import product

for d in (-5, -3, -1, 2, 5, 13):
    allowed = {(m % 2, n % 2) for m, n in product(range(4), repeat=2)
               if (m*m-d*n*n) % 4 == 0}
    delta = d if d % 4 == 1 else 4*d
    print(d, sorted(allowed), delta)
```
```output
-5 [(0, 0)] -20
-3 [(0, 0), (1, 1)] -3
-1 [(0, 0)] -4
2 [(0, 0)] 8
5 [(0, 0), (1, 1)] 5
13 [(0, 0), (1, 1)] 13
```
Compare $d=-3$ and $d=-5$. The sign of $d$ alone cannot decide whether a half-integer basis is required.
:::

## Exercises {#exercises}

:::: exercise The golden ratio {#ex-2-1} ★
For $\omega=(1+\sqrt5)/2$ compute $T,U$ and the multiplication relation.
::: solution
Adding the conjugate gives $T=1$, and the product is $U=(1-5)/4=-1$. Therefore $\omega^2=\omega+1$. This shows directly why the denominator does not prevent integrality.
```check
w=(1+sqrt(5))/2
same(expand(w*w),w+1)
```
:::
::::

:::: exercise A false candidate {#ex-2-2} ★★
Is $(1+\sqrt{-5})/2$ integral? Give the discriminant of its field.
::: solution
Its trace is one, but its norm is $(1+5)/4=3/2$. The norm fails the integer test. Since $-5\equiv3\pmod4$, the field discriminant is $4(-5)=-20$.
```check
same((1+sqrt(-5))*(1-sqrt(-5))/4,Rational(3,2))
same(4*(-5),-20)
```
:::
::::

:::: exercise A smaller order {#ex-2-3} ★★★
Compare $1,\sqrt5$ with $1,\omega$ from the first exercise. Why does the first pair give trace determinant twenty?
::: solution
Since $\sqrt5=2\omega-1$, the matrix expressing the first pair in the second basis has columns $(1,0)$ and $(-1,2)$. Its determinant is two. The trace determinant therefore multiplies by four from five to twenty. The pair spans $\mathbb Z[\sqrt5]$ of index two and misses $\omega$.
```check
A=Matrix([[1,-1],[0,2]])
B=Matrix([[2,1],[1,3]])
same(B.det(),5)
same((A.T*B*A).det(),20)
```
:::
::::

## Check yourself {#quiz}

```quiz

? Which condition makes a polynomial relation certify integrality?
- [x] A monic polynomial of positive degree with integer coefficients
- [ ] Any rational polynomial
- [ ] A polynomial with integer constant term alone
> The leading coefficient must be one in the defining test.

? Which squarefree radicand requires the half-integer basis here?
- [ ] $2$
- [ ] $-5$
- [x] $-3$
> The residue of $-3$ modulo four is one.

? What happens to the field discriminant under a change between integral bases?
- [ ] It reverses sign
- [x] It stays fixed
- [ ] It doubles
> The determinant of the change-of-basis matrix is $\pm1$, so its square is one.
```
