---
title: Quadratic fields and conjugation
part: 1
minutes: 65
needs: Rational numbers, elementary field theory and determinants
lead: Multiplying a quadratic irrational by its conjugate gives a rational number. Discover why this product, called the norm, is also the determinant of a linear map.
goals:
  - Construct a quadratic field and prove uniqueness of its coordinates
  - Calculate trace and norm using conjugation
  - Interpret the norm as the determinant of multiplication
---

## Adjoin one square root {#field}

A **number field** is a finite extension of $\mathbb Q$. We work inside $\mathbb C$ and study fields of degree two. Fix a squarefree integer $d\ne0,1$. Squarefree means that no prime square divides $d$. Write $s=\sqrt d$, choosing the positive root for $d>0$ and $i\sqrt{|d|}$ for $d<0$. Set

$$
K=\mathbb Q(\sqrt d)=\{a+bs:a,b\in\mathbb Q\}.
$$

The root $s$ is irrational for $d>0$. If $s=m/n$ then $m^2=dn^2$, and any prime dividing $d$ occurs to an even power on the left and an odd power on the right. For $d<0$ the root is nonreal. Thus $s\notin\mathbb Q$ in either case. Two different expressions for the same number would give a nontrivial rational linear relation between $1$ and $s$, which is impossible. The coordinates are unique.

Sums and products stay in this set using $s^2=d$. For $\alpha=a+bs$ its **conjugate** is $\bar\alpha=a-bs$. This map fixes rational numbers, preserves addition and multiplication and is its own inverse. Multiplication by the conjugate gives

$$
\alpha\bar\alpha=a^2-db^2.
$$

If $\alpha\ne0$ its conjugate is also nonzero. The product is then a nonzero rational number, so $\alpha^{-1}=\bar\alpha/(a^2-db^2)$ lies in the set. This proves the field property. The basis $1,s$ gives degree two.

Conversely, in a degree-two field choose any element $\alpha\notin\mathbb Q$. It has a quadratic minimal polynomial $t^2+bt+c$ since $1,\alpha,\alpha^2$ are dependent and $1,\alpha$ independent. Completing the square gives $(2\alpha+b)^2=b^2-4c$. This nonzero rational discriminant is a rational square times a squarefree integer $d$ by collecting prime exponents in pairs. Thus the field has the displayed form.

## Two ways to view a number {#norm}

An embedding into $\mathbb C$ fixing $\mathbb Q$ must send $s$ to one of the two roots of $t^2-d$. The identity and conjugation realise these two possibilities. For $d>0$ both embeddings have real values. Here the bar denotes field conjugation even though ordinary complex conjugation fixes each real number. For $d<0$ the bar agrees with complex conjugation.

Define the field **trace** and **norm** down to $\mathbb Q$ by

$$
\begin{aligned}
\operatorname{Tr}(\alpha)&=\alpha+\bar\alpha=2a,\\
N(\alpha)&=\alpha\bar\alpha=a^2-db^2.
\end{aligned}
$$

Trace is additive. Norm is multiplicative because $\overline{\alpha\beta}=\bar\alpha\bar\beta$ and multiplication commutes. This norm can be negative in a real quadratic field. For rational $q$, the degree-two trace and norm are $2q$ and $q^2$, respectively.

For any $\alpha$ the product $(t-\alpha)(t-\bar\alpha)$ is the rational polynomial

$$
t^2-\operatorname{Tr}(\alpha)t+N(\alpha).
$$

For a nonrational $\alpha$ it is the [minimal polynomial](../galois-theory/module_01_EN.html#minimal). For a rational $\alpha$ it is the square of the minimal polynomial.

## Multiplication as a linear map {#matrix}

Fix $\alpha=a+bs$. Multiplying the basis elements $1,s$ by $\alpha$ gives $a+bs$ and $db+as$. Place their coordinates in columns. The resulting rational matrix is

$$
M_\alpha=\begin{pmatrix}a&db\\ b&a\end{pmatrix}.
$$

Its matrix trace and determinant are exactly $\operatorname{Tr}(\alpha)$ and $N(\alpha)$. Changing the rational basis conjugates the matrix and preserves both quantities. Later, the absolute determinant will count the cosets of the sublattice obtained by multiplying the ring of integers by a nonzero element of that ring.

::: example Rationalise a denominator
In $K=\mathbb Q(\sqrt2)$ let $\alpha=1+\sqrt2$. Its norm is $-1$. Its inverse is $\sqrt2-1$, the negative of its conjugate. The minimal polynomial is $t^2-2t-1$.
```check
alpha=1+sqrt(2)
same(expand(alpha*(sqrt(2)-1)),1)
same(expand(alpha**2-2*alpha-1),0)
```
:::

::: compute Multiply by coordinates
Use pairs of coefficients to work exactly. Keep the same two pairs and change the defining equation for $s$.
```python
def product(x, y, d):
    a, b = x
    c, e = y
    return a*c + d*b*e, a*e + b*c

def norm(x, d):
    a, b = x
    return a*a - d*b*b

x, y = (1, 1), (3, -2)
for d in (2, 3, -1, -5):
    z = product(x, y, d)
    print(d, z, norm(z, d), norm(x, d)*norm(y, d))
```
```output
2 (-1, 1) -1 -1
3 (-3, 1) 6 6
-1 (5, 1) 26 26
-5 (13, 1) 174 174
```
Explain why the last columns agree and why the second coordinate of the product is independent of $d$.
:::

## Exercises {#exercises}

:::: exercise Conjugation in a real quadratic field {#ex-1-1} ★
Find the trace, norm and inverse of $3+2\sqrt2$.
::: solution
The conjugate is $3-2\sqrt2$. The sum is six and the product is $9-8=1$, so the inverse is exactly the conjugate.
```check
same(expand((3+2*sqrt(2))*(3-2*sqrt(2))),1)
```
:::
::::

:::: exercise Read a field from a polynomial {#ex-1-2} ★★
Which field is generated over $\mathbb Q$ by a root of $t^2-3t+4$?
::: solution
The discriminant is $9-16=-7$. A root has the form $(3\pm\sqrt{-7})/2$. It belongs to $\mathbb Q(\sqrt{-7})$ and conversely twice the root minus three gives one of the two square roots. The fields coincide.
```check
same(discriminant(t**2-3*t+4,t),-7)
```
:::
::::

:::: exercise A rational norm equal to zero {#ex-1-3} ★★★
Prove that $a^2-db^2=0$ for rational $a,b$ forces both coefficients to be zero. Where is the squarefree hypothesis used?
::: solution nocheck
If $b\ne0$ then $(a/b)^2=d$, impossible since $d$ is not a rational square. When $b=0$ the equation forces $a=0$. Squarefreeness together with $d\ne0,1$ ensured the nonsquare property. The proof also works for any nonsquare rational $d$.
:::
::::

## Check yourself {#quiz}

```quiz

? What is the norm of $3$ in a quadratic field over $\mathbb Q$?
- [ ] $3$
- [ ] $6$
- [x] $9$
> Both embeddings fix three, so their values multiply to nine.

? Which invariant of the matrix of multiplication by $\alpha$ gives its field norm?
- [x] Determinant
- [ ] Trace
- [ ] Rank alone
> The multiplication matrix has determinant $a^2-db^2$.

? In $\mathbb Q(\sqrt3)$ what is the field conjugate of $\sqrt3$?
- [ ] $\sqrt3$
- [x] $-\sqrt3$
- [ ] $3$
> The nonidentity embedding exchanges the two polynomial roots.
```
