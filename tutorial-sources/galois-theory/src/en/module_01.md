---
title: Adjoining a root
part: 1
minutes: 60
needs: Fields, polynomial division and quotient rings
lead: An equation gives a way to shorten every high power of a root. When does it also give a way to divide? Build the smallest field containing the real cube root of two.
goals:
  - Find the minimal polynomial from an irreducible relation
  - Explain why reduced polynomial expressions form a field
  - Compute with a basis of a simple extension
---

## Which numbers must we include? {#adjoin}

Let $\alpha=\sqrt[3]{2}$ be the positive real cube root. If a field contains $\mathbb Q$ and $\alpha$, it also contains $\alpha^2$, every sum $a+b\alpha+c\alpha^2$ with rational coefficients and the inverse of every nonzero such sum. Could taking inverses force us to include more numbers?

Throughout the course fields are subfields of $\mathbb C$ with the usual operations. They all contain the rational numbers. A **field extension** $L/F$ means $F\subseteq L$ with these operations. The slash identifies the base field. An **intermediate field** $K$ satisfies $F\subseteq K\subseteq L$, with endpoints allowed.

Write $F[\alpha]$ for all evaluations $p(\alpha)$ with $p\in F[t]$. Write $F(\alpha)$ for the intersection of all subfields of $\mathbb C$ containing $F$ and $\alpha$. The intersection is a field because every participating field is closed under the required operations, including inversion of nonzero elements. It is the **smallest** such field. Adjoining just one element gives a **simple extension**.

## The shortest polynomial relation {#minimal}

An element $\alpha$ is **algebraic over $F$** if $p(\alpha)=0$ for some nonzero polynomial $p\in F[t]$. Otherwise it is transcendental over $F$. For an algebraic element choose a relation of least degree and divide by its leading coefficient so that it is monic. Call it $m$.

::: theorem Minimal polynomial
This monic polynomial is unique and irreducible over $F$. For every $p\in F[t]$, we have $p(\alpha)=0$ exactly when $m$ divides $p$.
:::

::: proof
Divide $p=qm+r$ with $r=0$ or $\deg r<\deg m$. If $p(\alpha)=0$, then $r(\alpha)=0$ as well. Minimality forces $r=0$. Conversely every multiple of $m$ vanishes. Two monic polynomials of least degree therefore divide each other and agree.

If $m=uv$ with both factors of positive degree, then $u(\alpha)v(\alpha)=0$ in a field. One factor would give a smaller nonzero relation. This contradicts minimality.
:::

Consequently, any monic irreducible polynomial having $\alpha$ as a root is already its minimal polynomial. For our cube root use $t^3-2$. A reducible cubic over a field has a linear factor. A rational root $p/q$ in lowest terms would give $p^3=2q^3$. Then $p$ is even, and writing $p=2k$ gives $q^3=4k^3$, making $q$ even too. This contradicts lowest terms. The cubic is irreducible over $\mathbb Q$.

## Coordinates and division {#basis}

Evaluation gives an isomorphism $F[t]/(m)\to F[\alpha]$. Two polynomials give the same value exactly when their difference is a multiple of $m$, so the map on classes is well defined and injective. It is onto by definition, and evaluation preserves sums and products. By the [field criterion](../abstract-algebra/module_08_EN.html#irreducible), the quotient by an irreducible polynomial is a field. Thus $F[\alpha]$ already contains inverses and equals $F(\alpha)$.

Let $d=\deg m$. Division by $m$ gives a representation of every element as

$$
a_0+a_1\alpha+\cdots+a_{d-1}\alpha^{d-1},
\qquad a_i\in F.
$$

Two distinct representations would give a nonzero relation of degree below $d$ by subtraction. So these coordinates are unique. In vector-space language the powers $1,\alpha,\ldots,\alpha^{d-1}$ form a basis over $F$.

::: example Divide by a binomial
For $\alpha^3=2$, use the identity $(t-1)(t^2+t+1)=t^3-1$. Evaluating at $\alpha$ makes the right side one. Hence

$$
(\alpha-1)^{-1}=1+\alpha+\alpha^2.
$$
```check
same(expand((t-1)*(t**2+t+1)),t**3-1)
same(rem((t-1)*(t**2+t+1),t**3-2,t),1)
```
:::

::: compute Multiply exact coordinate triples
The product of two quadratic expressions has degree at most four. Replace $\alpha^4$ by $2\alpha$ and $\alpha^3$ by $2$. The tuple order starts at the constant coefficient.
```python
def multiply(p, q):
    c = [0] * 5
    for i, a in enumerate(p):
        for j, b in enumerate(q):
            c[i+j] += a*b
    return c[0]+2*c[3], c[1]+2*c[4], c[2]

print(multiply((-1, 1, 0), (1, 1, 1)))
print(multiply((1, 0, 1), (1, 0, 1)))
```
```output
(1, 0, 0)
(1, 2, 2)
```
Explain the middle coordinate of the second answer by tracing the only product that has degree four.
:::

## Exercises {#exercises}

:::: exercise Reduce a high power {#ex-1-1} ★
Write $\alpha^8-\alpha^6+3$ in the basis above for $\alpha=\sqrt[3]2$.
::: solution
Since $\alpha^6=4$ and $\alpha^8=4\alpha^2$, the result is $-1+4\alpha^2$. The coordinates are $(-1,0,4)$.
```check
same(rem(t**8-t**6+3,t**3-2,t),-1+4*t**2)
```
:::
::::

:::: exercise Move the generator {#ex-1-2} ★★
Find the minimal polynomial of $\beta=1+\sqrt[3]2$ over $\mathbb Q$.
::: solution
The polynomial $(t-1)^3-2=t^3-3t^2+3t-3$ vanishes at $\beta$. A factorisation over $\mathbb Q$ would survive substituting $t+1$ for $t$, giving a factorisation of $t^3-2$ of the same positive degrees. This is impossible. The monic polynomial is minimal.
```check
shifted=t**3-3*t**2+3*t-3
same(expand(shifted.subs(t,t+1)),t**3-2)
```
:::
::::

:::: exercise Change the base {#ex-1-3} ★★★
Give the minimal polynomial of $\sqrt2$ over $\mathbb Q$ and over $\mathbb Q(\sqrt2)$. Why does $t^4-4$ fail to be minimal over either?
::: solution nocheck
Over $\mathbb Q$ it is $t^2-2$ since $\sqrt2$ is irrational. Over the larger field $t-\sqrt2$ is available. The quartic factors as $(t^2-2)(t^2+2)$ over both, and the first factor already vanishes.
:::
::::

## Check yourself {#quiz}

```quiz

? Which relation determines the minimal polynomial uniquely?
- [ ] Any nonzero polynomial vanishing at the element
- [x] The monic polynomial of least degree vanishing there
- [ ] The polynomial with the largest degree found so far
> Monicity removes scalar ambiguity and the division argument proves uniqueness.

? For which of these degrees does absence of roots in the base field guarantee irreducibility?
- [x] Three
- [ ] Four
- [ ] Six
> A reducible cubic has a linear factor. Products of rootless quadratics can have degree four or six.

? How many rational coordinates are required in the power basis for $\mathbb Q(\sqrt[3]2)$?
- [ ] One
- [ ] Two
- [x] Three
> The basis contains powers zero through two because the minimal polynomial has degree three.
```
