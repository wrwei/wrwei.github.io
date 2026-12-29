---
title: Trigonometric polynomials and Fourier coefficients
part: 1
minutes: 75
needs: Complex numbers, integration and inner products
lead: Extract one frequency from a mixture by rotating at that frequency and averaging over a complete turn.
goals:
  - Derive the orthogonality of complex exponentials
  - Translate between complex coefficients and sine and cosine amplitudes
  - Compute the harmonics of a square wave and track a time shift
---

## Listen for a single frequency {#modes}

Suppose a signal repeats every $T$ seconds. Write $x=2\pi t/T$ so one period takes up $2\pi$ units of angle. An oscillation that makes $n$ complete turns per period becomes $e_n(x)=e^{inx}$. Here $n\in\Z$, $i^2=-1$ and Euler's formula gives $e^{ix}=\cos x+i\sin x$. A negative $n$ reverses the direction. The term $e_0=1$ does not rotate at all.

Consider a finite mixture $p(x)=\sum_{n=-N}^N a_ne^{inx}$, called a **trigonometric polynomial** of degree at most $N$. To detect mode $k$, multiply by $e^{-ikx}$. The desired term becomes constant. Every other term still makes a nonzero integer number of turns and averages to zero.

Indeed, write $\dd m(x)=\dd x/(2\pi)$ for normalised length on the circle $\mathbb T=\R/(2\pi\Z)$. An integral over $\mathbb T$ uses any complete period. For $r=n-k\ne0$,
$$
\int_{\mathbb T}e^{irx}\,\dd m(x)
=\frac{e^{ir\pi}-e^{-ir\pi}}{2\pi ir}=0.
$$
When $r=0$ the integral is one. Thus $\langle e_n,e_k\rangle=\mathbf 1_{\{n=k\}}$ for the complex inner product $\langle f,g\rangle=\int_{\mathbb T}f\overline g\,\dd m$. We use this inner product on trigonometric polynomials and, in Module 4, on square-integrable functions identified up to equality almost everywhere. It is linear in the first argument. Conjugating the second is essential to get a frequency **difference**.

## Measure first, reconstruct later {#coefficients}

::: definition Fourier coefficient
For an absolutely integrable periodic function $f$ put
$$
c_k(f)=\int_{\mathbb T}f(x)e^{-ikx}\,\dd m(x)
=\frac1{2\pi}\int_{-\pi}^{\pi}f(x)e^{-ikx}\,\dd x.
$$
In particular $c_0(f)$ is the mean and $\abs{c_k(f)}\le\int_{\mathbb T}\abs f\,\dd m$ by the triangle inequality.
:::

For our finite mixture, orthogonality gives $c_k(p)=a_k$ inside the frequency range and zero outside. This proves uniqueness of its coefficients. For a general $f$ the integral is still well defined. Reconstructing $f$ by summing infinitely many terms is a separate question. Changing one value of $f$ leaves every integral unchanged, so the coefficients alone cannot tell us that value.

For real $f$, conjugation gives $c_{-k}=\overline{c_k}$. Combining the two terms at $k>0$ and $-k$ gives
$$
c_ke^{ikx}+c_{-k}e^{-ikx}
=2\operatorname{Re}(c_k)\cos(kx)-2\operatorname{Im}(c_k)\sin(kx).
$$
Thus the sine coefficient is minus twice the imaginary part. With the real convention $a_0/2+\sum_{k\ge1}(a_k\cos kx+b_k\sin kx)$ we have $a_0=2c_0$ and $c_k=(a_k-ib_k)/2$ for $k>0$.

::: example Recover two rotations
For $p(x)=2+3\cos(2x)-4\sin(2x)$ we get $c_0=2$, $c_2=3/2+2i$ and $c_{-2}=3/2-2i$. The two rotating terms have magnitude $5/2$ each. The real oscillation about the mean has amplitude $5$.
```check
coef = Rational(3,2)+2*I
same(2*re(coef),3)
same(-2*im(coef),-4)
same(2*Abs(coef),5)
```
:::

## The same square wave throughout the course {#square}

Let $q(x)$ equal $1$ on $(0,\pi)$ and $-1$ on $(-\pi,0)$, with value zero at the jump points and periodic extension. Oddness gives $c_0=0$ and removes all cosine terms. For $k\ne0$ the product $q(x)\sin(kx)$ is even, hence
$$
c_k(q)=-\frac i\pi\int_0^\pi\sin(kx)\,\dd x
=-\frac{i(1-(-1)^k)}{\pi k}.
$$
Only odd harmonics survive. Pairing opposite frequencies, the sum through frequency $2m-1$ becomes
$$
\frac4\pi\sum_{j=0}^{m-1}\frac{\sin((2j+1)x)}{2j+1}.
$$
At $x=\pi/2$ the first term alone gives $4/\pi>1$. More terms might reduce this error at the centre. What happens close to a jump? We will return to this question in Module 2.

## A shift changes phase {#shift}

For $g(x)=f(x-a)$ put $u=x-a$ in the coefficient integral. Periodicity allows the shifted integration interval to slide back to the original one, giving $c_k(g)=e^{-ika}c_k(f)$. Magnitudes stay fixed. Even knowing every magnitude cannot distinguish a signal from its translate.

::: compute Measure the first three modes
Use midpoint rectangles with an even number of panels to keep samples off the jumps. Each row gives the grid size, mode and absolute error in the imaginary part.
```python
from math import pi
from cmath import exp

for size in (16, 256):
    points = [-pi + (j+0.5)*2*pi/size for j in range(size)]
    for k in (1, 2, 3):
        c = sum((1 if x > 0 else -1)*exp(-1j*k*x)
                for x in points)/size
        exact = -(1-(-1)**k)/(pi*k)
        print(size, k, f"{abs(c.imag-exact):.7f}")
```
```output
16 1 0.0041091
16 2 0.0000000
16 3 0.0127875
256 1 0.0000160
256 2 0.0000000
256 3 0.0000479
```
Refining the grid estimates a **fixed** coefficient more accurately. A finite grid does not determine all coefficients. Module 7 will explain why.
:::

## Exercises {#exercises}

:::: exercise A squared oscillation {#ex-1-1} ★
Find every nonzero coefficient of $\sin^2(3x)$.
::: solution
Since $\sin^2(3x)=(1-\cos(6x))/2$, we have $c_0=1/2$ and $c_{\pm6}=-1/4$.
```check
same(trigsimp(sin(3*x)**2-(1-cos(6*x))/2),0)
same(integrate(sin(3*x)**2,(x,-pi,pi))/(2*pi),S.Half)
```
:::
::::

:::: exercise A pulse of adjustable width {#ex-1-2} ★★
Let $0<a<\pi$ and take the periodic indicator of $(-a,a)$. Compute $c_k$ including $k=0$. What happens to $c_1$ when the centre moves to $\pi/2$?
::: solution
The mean is $a/\pi$. For $k\ne0$ integrate the even cosine part to get $c_k=\sin(ka)/(\pi k)$. The translation multiplies $c_1$ by $e^{-i\pi/2}=-i$.
```check
j = symbols('j', integer=True, nonzero=True)
same(integrate(cos(j*x),(x,0,a))/pi,sin(j*a)/(pi*j))
same(exp(-I*pi/2),-I)
```
:::
::::

:::: exercise Missing harmonics {#ex-1-3} ★★★
Prove that any integrable periodic $f$ satisfying $f(x+\pi)=-f(x)$ almost everywhere has no even harmonics. Does oddness alone imply this?
::: solution nocheck
A shift by $-\pi$ multiplies $c_k$ by $(-1)^k$ but also negates the signal, so $((-1)^k+1)c_k=0$. For even $k$ the factor is two. The odd function $\sin(2x)$ contains only even frequencies, disproving the second claim.
:::
::::

## Check yourself {#quiz}

```quiz
? Which multiplier measures $c_3$ before averaging?
- [ ] $e^{3ix}$
- [x] $e^{-3ix}$
- [ ] $\cos(3x)$
> Only the negative rotation turns mode three into a constant without mixing in mode minus three.

? For a real signal with $c_2=i$, what is $c_{-2}$?
- [x] $-i$
- [ ] $i$
- [ ] $0$
> Conjugate symmetry pairs the two frequencies.

? What does changing the square wave at one point do to its coefficients?
- [ ] It changes only the mean.
- [ ] It switches the sign of odd harmonics.
- [x] It leaves every coefficient unchanged.
> One point contributes zero to every integral.
```
