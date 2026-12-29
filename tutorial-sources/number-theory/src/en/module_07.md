---
title: Approximating a diagonal with fractions
part: 3
minutes: 60
needs: Fractions, inequalities, Module 3 and the pigeonhole principle
lead: How close can a rational number come to the diagonal of a unit square? Use the pigeonhole principle to guarantee an approximation and a continued fraction to construct a sequence of them.
goals:
  - Prove that the diagonal length is irrational
  - Produce a rational approximation with a bounded denominator
  - Use an exact identity to bound approximation error
---

## No common measuring stick {#irrational}

In a unit square, Pythagoras gives the diagonal length $\sqrt2$. If a common unit of length measured the side in $q$ whole steps and the diagonal in $p$ whole steps, we would have $\sqrt2=p/q$. Then $p^2=2q^2$. The exponent of 2 on the left is even while on the right it is odd. By [uniqueness of prime exponents](module_03_EN.html#squares) equality is impossible. This argument never needs to assume the fraction is reduced.

Suppose a measuring tool permits at most 100 subdivisions per unit. Rounding $100\sqrt2$ to 141 gives $141/100$. Could fewer subdivisions do better?

## A guarantee from crowded intervals {#dirichlet}

::: theorem Dirichlet's approximation theorem
For every real $\alpha$ and positive integer $N$ there are integers $p,q$ with $1\le q\le N$ such that

$$
\left|\alpha-\frac pq\right|<\frac{1}{qN}.
$$
:::

::: proof
Let $\{x\}=x-\lfloor x\rfloor$ denote the fractional part of $x$. Divide $[0,1)$ into $N$ half-open intervals of equal length $1/N$. Put the $N+1$ values $\{j\alpha\}$ for $j=0,\ldots,N$ into these intervals. By the [pigeonhole principle](../discrete-mathematics/module_03_EN.html#principle), two indices $i<j$ give values in the same interval.

Set $q=j-i$ and $p=\lfloor j\alpha\rfloor-\lfloor i\alpha\rfloor$. The difference of the two fractional parts is $q\alpha-p$. Its magnitude is strictly less than $1/N$ because each interval excludes its right endpoint. Divide by $q>0$.
:::

## Constructing better rulers {#continued}

Write $u=\sqrt2-1$. Since $(\sqrt2-1)(\sqrt2+1)=1$, we have $u=1/(2+u)$. Repeated substitution gives the **continued fraction** for $\sqrt2$. To obtain finite fractions, start with $u_0=0$, put $u_{j+1}=1/(2+u_j)$ and add 1 to each term.

$$
1,\quad 1+\frac12=\frac32,\quad
1+\frac{1}{2+\frac12}=\frac75,\quad
\frac{17}{12},\quad\frac{41}{29},\quad\frac{99}{70}.
$$

If $1+u_j=p/q$, the next term is $1+q/(p+q)=(p+2q)/(p+q)$. Why should this sequence approach $\sqrt2$? A repeated formal substitution alone does not prove convergence.

::: proof
The update satisfies $(p+2q)^2-2(p+q)^2=-(p^2-2q^2)$. Initially $p=q=1$, so the difference alternates between $-1$ and $1$. Rationalise the error to get

$$
\left|\frac pq-\sqrt2\right|
=\frac{|p^2-2q^2|}{q^2(p/q+\sqrt2)}
<\frac1{2q^2}.
$$

We used $p/q\ge1$ for every term. Each new denominator $p+q$ is at least twice the old one, so the error tends to zero.
:::

::: compute Compare without subtracting near-equal numbers
The signed difference of squares uses integers only. Python’s Fraction class lets us compare rigorous error bounds without rounding.
```python
from fractions import Fraction

p, q = 1, 1
while q <= 100:
    print(p, q, p*p - 2*q*q)
    p, q = p + 2*q, p + q
print(141**2 - 2*100**2)
print(Fraction(1411, 1000)**2 < 2)
print(Fraction(1, 2*70**2) < Fraction(1, 1000))
```
```output
1 1 -1
3 2 1
7 5 -1
17 12 1
41 29 -1
99 70 1
-119
True
True
```
The signs show that $99/70$ is above $\sqrt2$ and $141/100$ below it. To compare their errors, observe that $(1411/1000)^2<2$, so $\sqrt2-141/100>1/1000$. Our upper bound for the error of $99/70$ is $1/9800<1/1000$. Thus $99/70$ is closer. This comparison leaves open whether an even better fraction is possible with denominator at most 100.
:::

## Exercises {#exercises}

:::: exercise Another diagonal {#ex-7-1} ★
Show $\sqrt{12}$ is irrational using exponents.
::: solution nocheck
If $p^2=12q^2$ for positive integers, the exponent of 3 is even on the left and odd on the right. Counting factors of 2 would give no contradiction here.
:::
::::

:::: exercise The next fraction {#ex-7-2} ★★
Find the fraction following $99/70$. Which side of the diagonal is it on?
::: solution
The new numerator is $99+140=239$ and denominator $99+70=169$. Since $239^2-2\cdot169^2=-1$, it is below $\sqrt2$.
```check
same(239**2-2*169**2,-1)
same(99**2-2*70**2,1)
holds(1411**2 < 2*1000**2)
```
:::
::::

:::: exercise Infinitely many approximations {#ex-7-3} ★★★
Prove that an irrational $\alpha$ has infinitely many distinct fractions satisfying $\lvert\alpha-p/q\rvert<1/q^2$.
::: solution nocheck
The theorem gives such a fraction for each $N$ because $q\le N$. If only finitely many distinct values occurred, their distances to $\alpha$ would have a positive minimum $d$. Choose $N>1/d$. The theorem gives a distance less than $1/(qN)\le1/N<d$, a contradiction.
:::
::::

## Check yourself {#quiz}

```quiz
? Why include the index zero in the proof?
- [x] It provides the extra point that forces a shared interval
- [ ] It makes the denominator zero
- [ ] It makes every fractional part positive
> There are $N+1$ indices and only $N$ intervals.

? Which identity controls the error of the diagonal fractions?
- [ ] $p^2-2q^2=0$
- [ ] $p-q=1$
- [x] $|p^2-2q^2|=1$
> A difference of squares converts this fixed magnitude into a shrinking error.

? Why does the error bound tend to zero?
- [ ] The signs alternate
- [x] Denominators grow without bound
- [ ] Every numerator is odd
> The bound is $1/(2q^2)$ and $q$ at least doubles each time.
```
