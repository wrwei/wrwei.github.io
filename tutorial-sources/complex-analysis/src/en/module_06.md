---
title: Taylor and Laurent series
part: 3
minutes: 75
needs: Geometric series, convergence and Modules 4–5
lead: The same rational function can have different expansions centred at zero. The missing detail is where the series must converge. Derive the expansions by choosing which ratios have modulus less than one.
goals:
  - Obtain a Taylor series from Cauchy’s integral formula
  - Choose positive and negative powers to fit an annulus
  - Prove coefficient uniqueness on a fixed annulus
---

## Expand the Cauchy kernel {#taylor}

The geometric series $\sum_{n=0}^\infty q^n=1/(1-q)$ holds for $|q|<1$. Subtracting the sum through degree $N$ from the limit leaves $q^{N+1}/(1-q)$. If $|q|\le\rho<1$, the modulus of that remainder is at most $\rho^{N+1}/(1-\rho)$, independent of $q$. This **uniform** bound lets us control a whole contour at once.

::: theorem Holomorphic functions have Taylor expansions
If $f$ is holomorphic in $|z-a|<R$, then throughout that disk

$$
f(z)=\sum_{n=0}^\infty
\frac{f^{(n)}(a)}{n!}(z-a)^n.
$$
:::

::: proof
Fix $z$ inside and choose $|z-a|<r<R$. On the circle $|w-a|=r$, write

$$
\frac1{w-z}=\frac1{w-a}
\sum_{n=0}^\infty\left(\frac{z-a}{w-a}\right)^n.
$$

The ratio has constant modulus $|z-a|/r<1$ along the circle. Substituting into Cauchy’s integral formula for $f(z)$, integrate term by term. This is valid because $f$ is bounded on the circle, and the ML estimate with the uniform remainder makes the integrated error tend to zero. By the derivative formula, each coefficient is exactly $f^{(n)}(a)/n!$.
:::

Thus a holomorphic function is **analytic**, locally equal to a convergent power series. We also use the standard power series theorem that within its radius of convergence a complex power series can be differentiated termwise and defines a holomorphic function. Behaviour on the boundary needs separate analysis. For instance $1/(1-z)=\sum z^n$ on $|z|<1$, yet its series diverges at $z=-1$ where the function equals $1/2$.

## A hole produces negative powers {#laurent}

Suppose $f$ is holomorphic on the annulus $r<|z-a|<R$ with $0\le r<R$. The **Laurent expansion** there has the form

$$
f(z)=\sum_{n=0}^\infty c_n(z-a)^n
+\sum_{m=1}^\infty\frac{c_{-m}}{(z-a)^m}.
$$

Here the two series converge separately. To see why these powers occur, choose two concentric circles within the annulus with $z$ between them. Apply the proof of Cauchy’s formula by removing a small circle about $z$ as well. The value $2\pi i f(z)$ equals the outer integral of $f(w)/(w-z)$ minus the inner integral, both taken counterclockwise.

On the outer circle expand as before. On the inner circle use the minus sign and the smaller ratio $(w-a)/(z-a)$ to write

$$
\frac{-1}{w-z}=\sum_{m=1}^{\infty}
\frac{(w-a)^{m-1}}{(z-a)^m}.
$$

The same remainder estimates work uniformly for $z$ in any closed subannulus strictly between the two circles. This gives the Laurent series with coefficients obtained from either circle, since the boundary theorem lets us move the coefficient integrals within the annulus.

For any integer $n$ and $r<s<R$, on a positively oriented circle the coefficient is

$$
c_n=\frac{1}{2\pi i}
\int_{|w-a|=s}\frac{f(w)}{(w-a)^{n+1}}\,dw.
$$

For uniqueness, take any such series converging separately in the two directions throughout the annulus. Choose radii $r<s_1<s<s_2<R$. Convergence at radius $s_2$ bounds $|c_n|s_2^n$ for $n\ge0$ by some $M$, since the terms tend to zero. At radius $s$ the corresponding terms are bounded by $M(s/s_2)^n$. Likewise convergence at $s_1$ bounds the negative terms at $s$ by $M'(s_1/s)^m$ for $m\ge1$. The two geometric bounds prove uniform convergence on the circle of radius $s$.

Insert the series into the coefficient integral and integrate term by term. Only the term with index $n$ produces power $-1$ after division. The circle calculation in Module 4 therefore proves uniqueness on this annulus.

::: example Expand on the correct side of a pole
Take $f(z)=1/(z-2)$ about zero. For $|z|<2$ factor out $-2$ from the denominator to get

$$
f(z)=-\frac12\sum_{n=0}^\infty(z/2)^n.
$$

For $|z|>2$ factor out $z$ instead. Then

$$
f(z)=\frac1z\sum_{n=0}^\infty(2/z)^n.
$$

The coefficient of $1/z$ is zero in the inner expansion and one in the outer. Uniqueness applies to each region separately.
```check
same(-S.Half/(1-z/2),1/(z-2))
same((1/z)/(1-2/z),1/(z-2))
```
:::

::: compute Use each series on both sides
Measure the error of the first eight terms at several real inputs. The large entries reveal where a geometric ratio exceeds one.
```python
for z in (1, 1.8, 2.2, 4):
    target = 1/(z-2)
    inner = -sum((z/2)**k for k in range(8))/2
    outer = sum((2/z)**k for k in range(8))/z
    print(z, round(abs(inner-target), 5), round(abs(outer-target), 5))
```
```output
1 0.00391 256.0
1.8 2.15234 11.61529
2.2 10.71794 2.33254
4 128.0 0.00195
```
Near $|z|=2$ even the convergent expansion may need many terms. An exact ratio test is more reliable than a few partial sums.
:::

## Exercises {#exercises}

:::: exercise Shift the centre {#ex-6-1} ★
Expand $1/z$ about $a=1$ and give its radius of convergence.
::: solution
Since $z=1+(z-1)$, use the ratio $-(z-1)$. The series is $\sum_{n=0}^\infty(-1)^n(z-1)^n$ for $|z-1|<1$. The radius is one because the terms fail to tend to zero for $|z-1|\ge1$.
```check
same(1/(1-(-(z-1))),1/z)
```
:::
::::

:::: exercise A missing centre {#ex-6-2} ★★
Find the coefficients of $z^{-2}$, $z^{-1}$ and $z^0$ for $e^z/z^2$ on $0<|z|<\infty$.
::: solution
The exponential begins $1+z+z^2/2+\cdots$. Divide every term by $z^2$ to get $z^{-2}+z^{-1}+1/2+\cdots$. The coefficients are $1,1,1/2$.
```check
same(series(exp(z)/z**2,z,0,1).removeO(),1/z**2+1/z+S.Half)
```
:::
::::

:::: exercise Two forbidden circles {#ex-6-3} ★★★
Find the Laurent expansion of $1/((z-1)(z-3))$ in $1<|z|<3$. What is $c_{-1}$?
::: solution
Partial fractions give $-1/(2(z-1))+1/(2(z-3))$. Use the exterior expansion for the first and the interior expansion for the second. This yields

$$
-\frac1{2z}\sum_{n=0}^\infty z^{-n}
-\frac16\sum_{n=0}^\infty(z/3)^n.
$$

Both ratios have modulus below one precisely on the required intersection. Only the first sum contributes to $c_{-1}$, giving $-1/2$.
```check
same(-1/(2*z)/(1-1/z)-S.One/6/(1-z/3),1/((z-1)*(z-3)))
```
:::
::::

## Check yourself {#quiz}

```quiz

? Which bound lets a geometric expansion pass through a contour integral?
- [x] $|q|\le\rho<1$ everywhere on the contour
- [ ] $|q|=1$ somewhere
- [ ] $|q|<2$ everywhere
> The geometric tail then has one bound tending to zero along the whole contour.

? Which ratio expands $1/(z-5)$ for $|z|>5$?
- [ ] $z/5$
- [x] $5/z$
- [ ] $5z$
> Factor $z$ out of the denominator, leaving $1-5/z$.

? What fixes a Laurent expansion of a given function?
- [ ] A centre alone
- [ ] A single function value
- [x] A centre and a specified annulus of holomorphicity
> The coefficient integrals use circles within that annulus.
```
