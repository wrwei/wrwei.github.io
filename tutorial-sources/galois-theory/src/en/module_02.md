---
title: Degrees and towers
part: 1
minutes: 65
needs: Simple extensions and linear independence
lead: Adjoin two square roots in succession. Each might double the number of coordinates, or the second might cost nothing. Learn to decide by looking inside the first field.
goals:
  - Read the degree of a field extension as a dimension
  - Prove the tower law by multiplying bases
  - Use degree divisibility to exclude intermediate fields
---

## Two ways to count coordinates {#degree}

Scalar multiplication by elements of $F$ makes an extension $L/F$ into a vector space over $F$. Its dimension is the **degree** $[L:F]$. A basis is a family of vectors in which every element of $L$ has a unique expression as a finite linear combination over $F$. We focus on finite degrees. In particular $[F:F]=1$, with basis $1$. Conversely, if $[L:F]=1$, the nonzero element $1$ is a basis, so $L=F$.

Module 1 proved that $[F(\alpha):F]$ equals the degree of the minimal polynomial for algebraic $\alpha$. Conversely, in a degree-$d$ extension the $d+1$ elements $1,\alpha,\ldots,\alpha^d$ are dependent for every $\alpha\in L$. A nontrivial relation is a polynomial of degree at most $d$ vanishing at $\alpha$. Thus every element of a finite extension is algebraic.

## Multiply the bases {#tower}

::: theorem Tower law
For $F\subseteq K\subseteq L$ with both steps finite,

$$
[L:F]=[L:K][K:F].
$$
:::

::: proof
Take an $F$-basis $u_1,\ldots,u_m$ of $K$ and a $K$-basis $v_1,\ldots,v_n$ of $L$. For $x\in L$ write $x=\sum_j b_jv_j$ with $b_j\in K$. Then write $b_j=\sum_i a_{ij}u_i$ with $a_{ij}\in F$. Substitution expresses $x$ in the $mn$ products $u_i v_j$.

For independence, suppose $\sum_{i,j}a_{ij}u_iv_j=0$. Group by $v_j$. Each coefficient $\sum_i a_{ij}u_i$ belongs to $K$ and must vanish by independence of the $v_j$ over $K$. For each $j$, independence of the $u_i$ over $F$ forces all $a_{ij}=0$. The products are a basis.
:::

If we know only that $[L:F]$ is finite, the two steps are automatically finite. The field $K$ is an $F$-subspace of $L$, and an $F$-basis of $L$ still spans over $K$. Hence $[K:F]$ divides $[L:F]$. In particular an extension of prime degree has no field strictly between its endpoints.

## Two square roots {#biquadratic}

Let $u=\sqrt2$, $v=\sqrt3$, $K=\mathbb Q(u)$ and $L=K(v)=\mathbb Q(u,v)$. The notation with two generators means the smallest field containing both and the base. Does $K$ already contain $v$?

If $v=a+bu$ with rational $a,b$, squaring would give $3=a^2+2b^2+2ab u$. Uniqueness of the $1,u$ coordinates forces $ab=0$. The case $b=0$ requires $a^2=3$. The case $a=0$ requires $b^2=3/2$. Both fail because the exponent of the prime $3$ in a nonzero rational square is even. Indeed numerator and denominator exponents double on squaring.

Thus neither $v$ nor $-v$ is in $K$, so $t^2-3$ remains irreducible there. The tower law gives $[L:\mathbb Q]=2\cdot2=4$, with basis $1,u,v,uv$. By comparison $\sqrt8=2u$ already belongs to $K$, so adjoining $\sqrt8$ to $K$ has degree one.

::: example One generator for four coordinates
Set $w=u+v$. Since $(v-u)(v+u)=1$, we have $w^{-1}=v-u$. Therefore $v=(w+w^{-1})/2$ and $u=(w-w^{-1})/2$. This proves $\mathbb Q(w)=L$. Also $w^2-5=2uv$, whose square is $24$. Hence $w$ satisfies

$$
w^4-10w^2+1=0.
$$

Its minimal polynomial has degree four by the field equality. The monic quartic $t^4-10t^2+1$ must therefore be irreducible over $\mathbb Q$. The degree argument rules out quadratic factors as well as linear ones.
```check
w0=sqrt(2)+sqrt(3)
same(w0*(sqrt(3)-sqrt(2)),1)
same(expand(w0**4-10*w0**2+1),0)
```
:::

::: compute Multiply in the product basis
Represent $u^iv^j$ by its exponents $i,j$ in $\{0,1\}$. Reducing $u^2$ and $v^2$ contributes factors two and three. Predict the coordinates of $w^2$ and $w^4$.
```python
basis = [(0, 0), (1, 0), (0, 1), (1, 1)]
def multiply(x, y):
    out = [0] * 4
    for a, (i, j) in zip(x, basis):
        for b, (p, q) in zip(y, basis):
            factor = 2**((i+p)//2) * 3**((j+q)//2)
            k = basis.index(((i+p)%2, (j+q)%2))
            out[k] += a*b*factor
    return out

w = [0, 1, 1, 0]
square = multiply(w, w)
fourth = multiply(square, square)
print(square, fourth)
print([10*b-a for a, b in zip(fourth, square)])
```
```output
[5, 0, 0, 2] [49, 0, 0, 20]
[1, 0, 0, 0]
```
The final output represents $10w^2-w^4$. Explain why only the constant coordinate survives.
:::

## Exercises {#exercises}

:::: exercise Two degrees are known {#ex-2-1} ★
If $F\subseteq K\subseteq L$ with $[L:F]=18$ and $[K:F]=6$, find $[L:K]$. Could another intermediate field have degree four over $F$?
::: solution
The tower law gives $18=6[L:K]$, so the missing degree is three. Four does not divide eighteen, excluding the proposed field.
```check
same(18//6,3)
same(18%4,2)
```
:::
::::

:::: exercise A third quadratic field {#ex-2-2} ★★
Show that $\mathbb Q(\sqrt6)$ is a proper intermediate field of $L/\mathbb Q$ distinct from $\mathbb Q(\sqrt2)$ and $\mathbb Q(\sqrt3)$.
::: solution nocheck
The element $uv=\sqrt6$ lies in $L$ and is irrational, so it generates an extension of degree two. This lies strictly between degrees one and four. The basis $1,u,v,uv$ shows $uv$ is neither a rational combination of $1,u$ nor one of $1,v$. Thus the three quadratic fields are distinct.
:::
::::

:::: exercise Adding a square root to a cubic field {#ex-2-3} ★★★
Let $M=\mathbb Q(\sqrt[3]2)$. Prove $\sqrt2\notin M$ and find $[M(\sqrt2):\mathbb Q]$.
::: solution nocheck
If $\sqrt2\in M$, the quadratic field it generates would be intermediate in an extension of degree three, violating divisibility. Therefore $t^2-2$ has no root in $M$ and is irreducible there. The extra step doubles the degree to six.
:::
::::

## Check yourself {#quiz}

```quiz

? If $[L:F]=7$, which degree over $F$ is possible for an intermediate field?
- [ ] 2
- [ ] 3
- [x] 7
> The full field is allowed. Seven has no positive divisors besides one and itself.

? Which fact proves that $t^2-3$ remains irreducible over $\mathbb Q(\sqrt2)$?
- [ ] It is irreducible over $\mathbb Q$
- [x] Neither root lies in the larger field
- [ ] Its degree is even
> A quadratic is reducible over a field exactly when it has a root there.

? What ensures that $w=\sqrt2+\sqrt3$ generates both square roots?
- [x] $1/w=\sqrt3-\sqrt2$
- [ ] $w$ is positive
- [ ] $w^2$ is irrational
> The sum and difference recover each square root individually.
```
