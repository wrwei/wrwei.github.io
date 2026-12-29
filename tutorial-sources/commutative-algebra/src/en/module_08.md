---
title: Normalising the cusp
part: 3
minutes: 110
needs: Integral closure, localisation, cotangent spaces and polynomial quotients
lead: The line parametrises a cusp bijectively. At a single point the two rings of functions still disagree. Identify the discrepancy, locate it with an ideal and measure it in the fibre over the cusp.
goals:
  - Find the integral closure of the cusp ring in its fraction field
  - Compute the conductor and the localisations away from it
  - Compare the points, fibre rings and tangent spaces of the two models
---

## Recover the missing function {#normal}

Let $k=\mathbb C$. Consider the curve $Y$ given by $y^2=x^3$ and the map $\nu:k\to Y$ with $\nu(t)=(t^2,t^3)$. If $x\ne0$ on the curve, then $t=y/x$ satisfies $t^2=x$ and $t^3=y$. If $x=0$ then $y=0$ and only $t=0$ works. Thus every point has exactly one preimage.

Substitution gives an inclusion

$$
A=k[x,y]/(y^2-x^3)\simeq k[t^2,t^3]\ \subseteq\ B=k[t].
$$

Indeed reduce modulo $y^2-x^3$ to $f(x)+yg(x)$. Under substitution this becomes $f(t^2)+t^3g(t^2)$. The first term has only even powers and the second only odd ones. Vanishing as a polynomial forces $f=g=0$, so the stated relation generates the kernel.

Every exponent at least two is even or is three plus an even number. Hence $A=k+t^2k[t]$, the polynomials with no linear term. In particular $t\notin A$, although $t=t^3/t^2\in\operatorname{Frac}(A)$ and the two fraction fields coincide. The element $t$ satisfies the monic equation $T^2-x=0$ over $A$, so $B=A[t]$ is a finite integral extension generated as an $A$-module by $1,t$.

The **normalisation** of a domain is its integral closure in its fraction field. Here it equals $B$. We just proved one inclusion. Conversely, anything in $k(t)$ integral over $A$ is integral over $B$, using the very same equation. Since $k[t]$ is [integrally closed](module_07_EN.html#tower), that element belongs to $B$.

## Locate the difference {#conductor}

As an $A$-module the quotient $B/A$ has one $k$-basis element, the class of $t$. We take a module quotient here because $A$ is a proper subring containing 1 and cannot be an ideal of $B$. The **conductor** is the ideal

$$
\mathfrak c=\operatorname{Ann}_A(B/A)=\{a\in A:aB\subseteq A\}.
$$

Since $1,t$ generate $B$ it suffices to test $at$. Its linear coefficient is exactly $a(0)$, so

$$
\mathfrak c=t^2k[t]=(t^2,t^3)A=(x,y)=\mathfrak m.
$$

This is the maximal ideal of the origin. At every other prime $P$ of $A$ there is some $s\in\mathfrak c\setminus P$ because $\mathfrak c$ is maximal. For $b\in B$ we have $b=(sb)/s$ with $sb\in A$. Thus with $S=A\setminus P$ we get $A_P=S^{-1}B$ inside $k(t)$. At the origin $t\notin A_{\mathfrak m}$ because any allowed $s$ has $s(0)\ne0$, so $st\notin A$.

## One preimage with a nonreduced fibre {#fibre}

For a point $\nu(c)$ let $\mathfrak m_c=(x-c^2,y-c^3)$ in $A$. This is the kernel of evaluation at that point, since setting $x=c^2,y=c^3$ leaves exactly $k$. The **fibre ring** records the result of imposing these equations in $B$.

$$
B/\mathfrak m_cB=k[t]/(t^2-c^2,t^3-c^3).
$$

If $c\ne0$, both generators are divisible by $t-c$ and

$$
(t^3-c^3)-t(t^2-c^2)=c^2(t-c).
$$

The ideal is exactly $(t-c)$, giving the field $k$. For $c=0$ the ideal is $(t^2)$. Now the class of $t$ is nonzero but has square zero. The ring is **nonreduced**, meaning it has a nonzero nilpotent. Its dimension over $k$ is two. It has only one prime, since every prime contains the class of $t$ and the quotient by that class is a field.

The point count misses this change in the ring. It is also visible in the differential. The cotangent space $\mathfrak m/\mathfrak m^2$ has basis the classes of $t^2,t^3$ since $\mathfrak m^2=t^4k[t]$. Upstairs the cotangent space $(t)/(t^2)$ has basis the class of $t$. The map from the first space to the second is zero. Its dual, the tangent map of $\nu$ at zero, is zero as well. This agrees with differentiating the parametrisation and explains why there can be no regular inverse near the cusp.

::: compute Compute the fibre dimensions exactly
Use polynomial division over the rationals for sample parameters. The degree of the monic greatest common divisor gives the dimension of the quotient by the two equations, since that polynomial generates their ideal.
```python
from fractions import Fraction

def trim(f):
    while f and f[-1] == 0:
        f.pop()
    return f

def remainder(f, g):
    f = f.copy()
    while len(f) >= len(g):
        n, a = len(f)-len(g), f[-1]/g[-1]
        for i, b in enumerate(g):
            f[n+i] -= a*b
        trim(f)
    return f

def monic_gcd(f, g):
    f, g = list(map(Fraction, f)), list(map(Fraction, g))
    while g:
        f, g = g, remainder(f, g)
    return [c/f[-1] for c in f]

for c in (-2, -1, 0, 1, 2):
    d = monic_gcd([-c*c, 0, 1], [-c**3, 0, 0, 1])
    print(c, [str(a) for a in d], len(d)-1)
```
```output
-2 ['2', '1'] 1
-1 ['1', '1'] 1
0 ['0', '0', '1'] 2
1 ['-1', '1'] 1
2 ['-2', '1'] 1
```
Coefficients run from the constant term upwards. Compare the output for $c=0$ with the other cases. The earlier identity covers all complex parameters.
:::

## Exercises {#exercises}

:::: exercise Minimum number of module generators {#ex-8-1} ★
Could $B$ be generated by one element as an $A$-module? What happens after inverting $x$?
::: solution
The images of any $A$-module generating set of $B$ must span $B/\mathfrak m B\simeq k[t]/(t^2)$ over $k$, so at least two elements are needed. The list $1,t$ suffices. After inverting $x$, we have $t=y/x$, so the localised rings coincide and 1 suffices.
```check
same(rem(t,t**2,t),t)
same(rem(t**2,t**2,t),0)
same(cancel(t**3/t**2),t)
```
:::
::::

:::: exercise Another cusp {#ex-8-2} ★★
For $A'=k[t^2,t^5]$ determine the missing powers, the integral closure and the conductor in $B=k[t]$.
::: solution
All even exponents and all odd exponents at least five occur. Thus only $t,t^3$ are missing. The fraction field contains $t=t^5/(t^2)^2$, and $t$ is integral as before, so $B$ is the integral closure. For $a\in A'$ the product $at$ lies in $A'$ precisely when $a$ has zero constant and quadratic coefficients. Since $1,t$ still generate $B$ as an $A'$-module, the conductor is $t^4k[t]$.
```check
degrees={2*i+5*j for i in range(10) for j in range(5)}
same([d for d in range(19) if d not in degrees],[1,3])
same([d for d in range(9) if d in degrees and d+1 in degrees],[4,5,6,7,8])
```
:::
::::

:::: exercise The square of the conductor {#ex-8-3} ★★★
Prove $\mathfrak m^n=t^{2n}k[t]$ as subsets of $A$ for every $n\ge1$. Deduce $\dim_k A/\mathfrak m^n$.
::: solution
Products of $n$ members of $t^2k[t]$ are multiples of $t^{2n}$. Conversely $t^{2n}h=(t^2)^{n-1}(t^2h)$ is a product of $n$ members of $\mathfrak m$. Exactly the exponents from zero to $2n-1$ other than one survive, giving dimension $2n-1$.
```check
same([len([i for i in range(2*d) if i!=1]) for d in range(1,6)],[1,3,5,7,9])
```
:::
::::

## Check yourself {#quiz}

```quiz

? Why does $t$ belong to the normalisation of $A$?
- [ ] Every rational function belongs to it
- [x] It lies in the fraction field and satisfies a monic equation over $A$
- [ ] It is already a polynomial in $t^2,t^3$
> Use $t=y/x$ and $t^2=x$.

? Which ideal of $A$ kills $B/A$ and contains every element doing so?
- [ ] $(0)$
- [ ] $(x)$
- [x] $(x,y)$
> Multiplying $t$ by $a\in A$ removes the linear term precisely when $a(0)=0$.

? What changes in the fibre over the origin?
- [x] Its ring has a nonzero nilpotent
- [ ] It has two distinct points
- [ ] Its ring is the zero ring
> The fibre ring is $k[t]/(t^2)$ with a single prime.
```
