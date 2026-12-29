---
title: Singularities and residues
part: 3
minutes: 75
needs: Cauchy’s theorem and Modules 4–6
lead: A function may blow up very rapidly at a point, yet its integral around a small circle can vanish. Exactly one Laurent coefficient controls that integral.
goals:
  - Classify isolated singularities by their principal parts
  - Compute residues at simple and repeated poles
  - Prove and apply the residue theorem with oriented contours
---

## Read the negative powers {#types}

Suppose $f$ is holomorphic throughout a punctured disk $0<|z-a|<R$ and initially left undefined at $a$. Then $a$ is an **isolated singularity** of this punctured function. Its local Laurent expansion has a **principal part**, the sum of the negative powers of $z-a$. This must be the expansion on the punctured disk reaching arbitrarily close to $a$.

| Principal part | Type | Example at zero |
|---|---|---|
| All coefficients zero | Removable | $(e^z-1)/z$ |
| Finitely many nonzero terms with most negative power $-m$ | Pole of order $m$ | $z^{-3}+z^{-1}$ has order three |
| Infinitely many nonzero terms | Essential | $e^{1/z}$ |

In the first case the remaining power series defines the missing value $c_0$. For $(e^z-1)/z$ the series begins $1+z/2+\cdots$, so the extension takes value one. In the second, multiplication by $(z-a)^m$ leaves a holomorphic extension $g$ with $g(a)=c_{-m}\ne0$. Then $|f(z)|=|g(z)|/|z-a|^m$ tends to infinity. Conversely such a factorisation yields a pole of exactly order $m$ by expanding $g$.

For the last example $e^{1/z}=\sum_{n=0}^\infty z^{-n}/n!$. Infinitely many negative powers have nonzero coefficients. Along the positive real axis this function grows without bound near zero, while along the negative axis it tends to zero.

## One coefficient survives integration {#residue}

The **residue** $\operatorname{Res}_{z=a}f$ is $c_{-1}$ in this local expansion. By Module 6 its product with $2\pi i$ is the integral on any sufficiently small positive circle about $a$. A pole can have zero residue, as $1/z^2$ does at zero. The essential singularity of $e^{1/z}$ has residue one.

If $f(z)=g(z)/(z-a)^m$ with $g$ holomorphic near $a$ and $m\ge1$ an integer, take the Taylor coefficient of degree $m-1$ of $g$.

$$
\operatorname{Res}_{z=a}f
=\frac{g^{(m-1)}(a)}{(m-1)!}.
$$

For $f=p/q$ with $p,q$ holomorphic near $a$, $q(a)=0$ and $q'(a)\ne0$, the factor $q(z)/(z-a)$ extends with value $q'(a)$. Hence the residue equals $p(a)/q'(a)$. If $p(a)=0$ too, the singularity is removable.

::: example A double pole with a nonzero residue
At $a=1$, let $f(z)=z^3/(z-1)^2$. Writing $z=1+w$ gives $f=w^{-2}+3w^{-1}+3+w$. Its pole has order two and residue three. Equivalently differentiate $g(z)=z^3$ once and evaluate at $1$.
```check
same((1+w)**3/w**2,1/w**2+3/w+3+w)
same(residue(z**3/(z-1)**2,z,1),3)
```
:::

## Sum the enclosed residues {#theorem}

::: theorem Residue theorem
Suppose $C$ is a positively oriented simple piecewise smooth closed contour. Let $f$ be holomorphic on an open neighbourhood of $C$ and its interior except for finitely many isolated singularities $a_j$ strictly inside. Then

$$
\int_C f(z)\,dz=2\pi i\sum_j\operatorname{Res}_{z=a_j}f.
$$
:::

::: proof
Remove disjoint small closed disks around the singularities, entirely inside $C$. The remaining region has a holomorphic integrand up to and across its boundary. Cauchy’s theorem makes the outer integral equal the sum of the small circle integrals, each now taken counterclockwise. The coefficient formula evaluates each small circle as $2\pi i$ times its residue.
:::

If a pole lies on $C$, the stated theorem does not apply. First inspect the contour and simplify any removable factors. Reversing orientation changes the overall sign.

::: widget name=residue-circle
For $f(z)=1/((z-1)(z-3))$ the simple poles at $1$ and $3$ have residues $-1/2$ and $1/2$. A filled dot is inside, an empty circle outside and a cross marks a pole on the contour. With centre zero, increase the radius from $0.5$ to $3.5$. Compare the two different reasons the integral is zero. Then set the centre to two and the radius to one. Why is the integral unavailable even though the residues sum to zero?
:::

::: compute Cross one pole at a time
For $f(z)=1/((z-1)(z-3))$ compute a circular integral divided by $2\pi i$. The exact residues are $-1/2$ and $1/2$.
```python
from cmath import exp
from math import pi

n = 256
for radius in (0.5, 2, 4):
    points = [radius*exp(2j*pi*k/n) for k in range(n)]
    avg = sum(z/((z-1)*(z-3)) for z in points)/n
    print(radius, round(avg.real, 6) + 0.0, abs(avg.imag) < 1e-10)
```
```output
0.5 0.0 True
2 -0.5 True
4 0.0 True
```
The second column gives the real part of the residue sum. The last checks that its imaginary part is negligible. The small circle encloses no pole. The large circle encloses two poles whose residues cancel.
:::

## Exercises {#exercises}

:::: exercise Classify after cancellation {#ex-7-1} ★
Classify the apparent singularity of $(z^2-1)/(z-1)$ at $1$. Give the residue and any extension value.
::: solution
Off $1$ the quotient is $z+1$, an entire polynomial. Set the missing value to $2$. There are no negative powers, so the singularity is removable with residue zero.
```check
same(cancel((z**2-1)/(z-1)),z+1)
same(limit((z**2-1)/(z-1),z,1),2)
```
:::
::::

:::: exercise A simple pole {#ex-7-2} ★★
Integrate $1/(z^2+4)$ on $|z-2i|=1$ counterclockwise.
::: solution
The poles are $2i$ and $-2i$. The second is four units from the centre, so only $2i$ contributes. The denominator derivative at $2i$ is $4i$. The integral is $2\pi i/(4i)=\pi/2$.
```check
same(2*pi*I*residue(1/(z**2+4),z,2*I),pi/2)
```
:::
::::

:::: exercise An essential singularity {#ex-7-3} ★★★
Find the integral of $z^2 e^{1/z}$ on $|z|=1$ clockwise.
::: solution
The expansion is $\sum_{n=0}^\infty z^{2-n}/n!$. The exponent equals $-1$ at $n=3$, so the residue is $1/6$. The clockwise integral is $-2\pi i/6=-\pi i/3$.
```check
same(-2*pi*I/factorial(3),-pi*I/3)
```
:::
::::

## Check yourself {#quiz}

```quiz

? Which coefficient is the residue at the centre of a punctured disk?
- [ ] $c_0$
- [ ] $c_1$
- [x] $c_{-1}$
> All other powers have zero circular integral.

? What is the residue at zero of $1/z^4$?
- [x] $0$
- [ ] $1$
- [ ] $4$
> The pole has order four but there is no $1/z$ term.

? Which situation prevents direct use of the stated residue theorem?
- [ ] A double pole strictly inside
- [x] A pole exactly on the contour
- [ ] Two internal residues that cancel
> Holomorphicity near the contour itself is required.
```
