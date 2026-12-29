---
title: Polynomials and field extensions
part: 3
minutes: 85
needs: Domains, fields and quotient rings from Modules 6 and 7
lead: Build a number system containing a square root of two. Every number will fit in a pair of rational coordinates, even after division by a nonzero number.
goals:
  - Use polynomial division to find a unique representative of each class
  - Explain why irreducibility over the chosen field matters
  - Implement exact multiplication and inversion in a quadratic extension
---

## Force a new relation {#division}

The equation $t^2=2$ has no rational solution. If a fraction $p/q$ in lowest terms satisfied it, then $p^2=2q^2$ would force $p$ to be even. Write $p=2k$ to obtain $q^2=2k^2$, so $q$ would also be even, contradicting lowest terms. We will build a larger field where a solution exists.

Start with $\Q[t]$ and take the quotient by $(t^2-2)$. Call the class $[t]$ by the shorter name $\alpha$. In this quotient $[t^2-2]=[0]$, hence $\alpha^2=2$. To make this useful we need a way to recognise when two expressions give the same number.

::: theorem Polynomial division
Let $F$ be a field. For $p,f\in F[t]$ with $f\ne0$ there are unique $q,r$ with $p=qf+r$ and either $r=0$ or $\deg r<\deg f$. The degree of a nonzero polynomial is its highest exponent with a nonzero coefficient.
:::

::: proof
While the current nonzero remainder has degree at least $\deg f$, divide its leading term by the leading term of $f$ and subtract that multiple of $f$. The leading coefficient of $f$ is invertible. Each subtraction lowers the degree or gives zero, so the process stops. The multipliers add up to $q$.

Two answers would give $(q-q')f=r'-r$. If $q\ne q'$, the left has degree at least $\deg f$ because leading coefficients multiply to a nonzero number. The right has smaller degree or is zero, a contradiction. Thus $q=q'$ and $r=r'$.
:::

::: example Reduce a cubic
Divide $t^3+3t^2-t+1$ by $t^2-2$. Subtract $t(t^2-2)$ to leave $3t^2+t+1$. Subtract $3(t^2-2)$ to leave $t+7$. Thus the original expression represents $7+\alpha$. Every class has one such representative $a+b\alpha$ with $a,b\in\Q$.
```check
same(div(t**3+3*t**2-t+1,t**2-2,t),(t+3,t+7))
```
:::

## Which quotients are fields? {#irreducible}

A polynomial $f$ of positive degree over $F$ is **irreducible** over $F$ if it cannot be written as a product of two positive-degree polynomials over $F$. In degree two or three, any such product has a linear factor. By division by $t-c$, a root $c\in F$ is equivalent to a factor $t-c$. Thus in these degrees it suffices to rule out roots in $F$.

The opening proof shows $t^2-2$ is irreducible over $\Q$. Over $\R$ it factors as $(t-\sqrt2)(t+\sqrt2)$. The choice of coefficient field changes the answer.

::: theorem Field criterion
For a polynomial $f$ of positive degree over a field $F$, the ring $F[t]/(f)$ is a field exactly when $f$ is irreducible over $F$.
:::

::: proof
If $f=uv$ with both factors of positive degree, then each factor has degree below $\deg f$. Their classes are nonzero by uniqueness of remainders, yet their product is zero.

Conversely, let $f$ be irreducible. Represent a nonzero class by $r$ of smaller degree. Repeatedly divide $f$ by $r$, then $r$ by the remainder, and continue until the remainder is zero. Take $d$ to be the last nonzero divisor used in a division step. If the first division is exact, then $d=r$. In all cases $d$ divides its predecessor. Reading the division equations backwards shows it divides every earlier term, including $f$ and $r$. As $\deg r<\deg f$, irreducibility forces $d$ to be a nonzero constant.

Each new remainder is the previous dividend minus a polynomial multiple of the divisor. By substitution $d=uf+vr$ for polynomials $u,v$. Divide by $d$ and take classes. Then $[v/d][r]=[1]$. Every nonzero class has an inverse, and $[1]\ne[0]$ since $f$ has positive degree.
:::

## A field in two coordinates {#extension}

The constant classes give a copy of $\Q$ inside our field. A field with a chosen embedding of a base field is called a **field extension** of that base. The embedding may even be the identity. Sending $a+b\alpha$ to the real number $a+b\sqrt2$ preserves both operations and is injective by irrationality. We may therefore identify our construction with the subfield $\Q(\sqrt2)$ of the reals.

Add coordinates componentwise. For multiplication expand and replace $\alpha^2$ by $2$. For inversion multiply by the conjugate $a-b\alpha$.

$$
\begin{aligned}
(a+b\alpha)(c+d\alpha)
&=(ac+2bd)\\
&\quad +(ad+bc)\alpha,\\
(a+b\alpha)^{-1}
&=\frac{a-b\alpha}{a^2-2b^2}.
\end{aligned}
$$

For a nonzero pair the denominator cannot vanish. If $b\ne0$, vanishing would give $(a/b)^2=2$. If $b=0$, it would force $a=0$ too.

::: compute Capstone — exact division
Solve $(3+2\alpha)x=1+\alpha$ without a decimal approximation. Represent each element by a pair and use rational arithmetic for the inverse.
```python
from fractions import Fraction

def mul(x, y):
    a, b = x
    c, d = y
    return a*c + 2*b*d, a*d + b*c

def inverse(x):
    a, b = x
    den = a*a - 2*b*b
    if den == 0:
        raise ZeroDivisionError("zero element")
    return Fraction(a, den), Fraction(-b, den)

lhs, rhs = (3, 2), (1, 1)
answer = mul(inverse(lhs), rhs)
print(*answer)
print(*mul(lhs, answer))
for a in range(-3, 4):
    for b in range(-3, 4):
        if (a, b) != (0, 0):
            assert mul((a, b), inverse((a, b))) == (1, 0)
```
```output
-1 1
1 1
```
The answer is $-1+\alpha$. The second line reconstructs the right-hand side. The loop tests a finite grid. The denominator argument establishes why the calculation works for all nonzero rational pairs.
:::

## Exercises {#exercises}

:::: exercise Reduce a fourth power {#ex-8-1} ★
Reduce $(1+\alpha)^4$ to two rational coordinates.
::: solution
Squaring once gives $1+2\alpha+2=3+2\alpha$. Squaring again gives $9+12\alpha+8=17+12\alpha$. The coordinates are $(17,12)$.
```check
same(rem((1+t)**4,t**2-2,t),17+12*t)
```
:::
::::

:::: exercise A rational denominator {#ex-8-2} ★★
Find the inverse of $2+3\alpha$ and check the product.
::: solution
The denominator is $4-18=-14$. The inverse is $-1/7+(3/14)\alpha$. On multiplication the constant coefficient is $-2/7+18/14=1$, and the coefficient of $\alpha$ is $6/14-3/7=0$.
```check
same(rem((2+3*t)*(-Rational(1,7)+Rational(3,14)*t),t**2-2,t),1)
```
:::
::::

:::: exercise The limits of a root test {#ex-8-3} ★★★
Give a quartic over $\Q$ with no rational root whose quotient ring has zero divisors. Exhibit the two classes.
::: solution
Take $f=(t^2+1)(t^2+2)$. Both factors are strictly positive on the reals, excluding rational roots. Their classes are nonzero because each has degree two, below four. Their product is $[f]=[0]$. A factorisation into two quadratics escapes a search for linear factors.
```check
f8=(t**2+1)*(t**2+2)
same(degree(f8,t),4)
same(rem(t**2+1,f8,t),t**2+1)
same(rem(t**2+2,f8,t),t**2+2)
same(rem((t**2+1)*(t**2+2),f8,t),0)
```
:::
::::

## Check yourself {#quiz}

```quiz

? Which set consists of exactly the possible remainders on division by a polynomial of degree three over a field?
- [ ] Only constants
- [x] Zero and polynomials of degree at most two
- [ ] Only monic cubics
> The remainder is zero or has degree below three. Each such polynomial is its own remainder. A monic cubic can represent a class, but division will reduce it further.

? Why is $t^2-2$ irreducible over $\Q$?
- [x] A factorisation into two linear polynomials over $\Q$ would give a rational root
- [ ] Every quadratic is irreducible
- [ ] It has no real root
> The parity argument excludes rational roots, so no linear factor exists over $\Q$.

? In $\Q[t]/(t^2-2)$, what is $(1+\alpha)(1-\alpha)$?
- [ ] $0$
- [ ] $1$
- [x] $-1$
> The product is $1-\alpha^2=1-2=-1$.
```
