---
title: The Fourier transform on the line
part: 3
minutes: 90
needs: Modules 1 and 3, improper integrals and dominated convergence
lead: Let the period grow, follow the frequency spacing and see why a continuous spectrum uses a different normalisation.
goals:
  - State the angular-frequency convention and derive the spacing factor
  - Prove continuity and decay for transforms of integrable functions
  - Compute the transforms of a pulse and a Gaussian
---

## From a frequency grid to a density {#convention}

Consider a single pulse supported inside $(-T/2,T/2)$. Repeat it every $T$ units. Substituting $x=2\pi t/T$ in Module 1 gives angular frequencies $\xi_k=2\pi k/T$ and coefficients
$$
c_k^{(T)}=\frac1T\int_{-T/2}^{T/2} f(t)e^{-i\xi_k t}\,\dd t
=\frac{\Delta\xi}{2\pi}\widehat f(\xi_k),\qquad
\Delta\xi=\frac{2\pi}{T}.
$$
Here the integral without the factor $1/T$ is taken over the original pulse. It is a sample of the following transform.

::: definition Fourier transform in angular frequency
For $f\in L^1(\R)$, so $\norm f_1=\int_\R\abs{f(t)}\,\dd t<\infty$, set
$$
\widehat f(\xi)=\int_\R f(t)e^{-i\xi t}\,\dd t,\qquad \xi\in\R .
$$
We use ordinary length on the line. If frequency is measured in cycles per unit, replace $\xi$ by $2\pi\nu$.
:::

For fixed $B>0$ the synthesis sum over $\abs{\xi_k}\le B$ is a Riemann sum for $(2\pi)^{-1}\int_{-B}^B\widehat f(\xi)e^{i\xi t}\,\dd\xi$ as $T$ increases, once continuity is known. This explains the factor in the inverse formula. Letting $B\to\infty$ and recovering the original function require separate justification in Module 6.

## What absolute integrability buys {#decay}

The triangle inequality immediately gives $\abs{\widehat f(\xi)}\le\norm f_1$. More generally $\norm{\widehat f-\widehat g}_\infty\le\norm{f-g}_1$. For continuity, subtract two copies at frequencies $\xi+h$ and $\xi$ to obtain
$$
\abs{\widehat f(\xi+h)-\widehat f(\xi)}
\le\int_\R\abs{f(t)}\abs{e^{-iht}-1}\,\dd t.
$$
The right side is independent of $\xi$ and tends to zero by dominated convergence, with majorant $2\abs f$. Thus the transform is uniformly continuous.

::: theorem Riemann–Lebesgue lemma
For $f\in L^1(\R)$ we have $\widehat f(\xi)\to0$ as $\abs\xi\to\infty$.
:::

::: proof
For an indicator of a bounded interval the transform away from zero is $(e^{-i\xi a}-e^{-i\xi b})/(i\xi)$, of magnitude at most $2/\abs\xi$. The conclusion follows for finite linear combinations of interval indicators. Such step functions approximate $f$ in $L^1$. First discard the tails of the absolutely convergent integral, then truncate large values and round to a finite grid. Approximate each resulting measurable set in the bounded interval by a finite union of intervals as in Module 4. Here the measure of the symmetric difference is exactly the $L^1$ error for indicators.

Choose such a step function $s$ with $\norm{f-s}_1<\varepsilon$. For sufficiently large $\abs\xi$, $\abs{\widehat s(\xi)}<\varepsilon$, so $\abs{\widehat f(\xi)}<2\varepsilon$ by the uniform bound above.
:::

## A pulse and its zeros {#pulse}

Write $\operatorname{sinc}(v)=\sin(v)/v$ for $v\ne0$, with $\operatorname{sinc}(0)=1$. Our argument is in radians. For $p_a=\mathbf 1_{[-a,a]}$ with $a>0$, the interval formula gives
$$
\widehat p_a(\xi)=2a\operatorname{sinc}(a\xi).
$$
The value at zero equals the pulse area. The first positive zero is $\pi/a$. Doubling the width doubles the height of the spectrum at zero and halves the distance to the first zero. In general, substitution gives, for $b\ne0$,
$$
\widehat{f(b\,\cdot)}(\xi)=\frac1{\abs b}\widehat f(\xi/b),\qquad
\widehat{f(\cdot-a)}(\xi)=e^{-ia\xi}\widehat f(\xi).
$$
Decay to zero need not imply absolute integrability of the spectrum. For the pulse, the integral of $\abs{\sin v}/v$ over $[j\pi,(j+1)\pi]$ for $j\ge1$ is at least $2/((j+1)\pi)$. Summing gives divergence.

## A transform determined by a differential equation {#gaussian}

Two operations are useful. If $t f(t)$ and $f(t)$ are integrable, then $(\widehat f)'(\xi)=-i\widehat{t f}(\xi)$ by dominated convergence, since $\abs{(e^{-iht}-1)/h}\le\abs t$. If $f$ is $C^1$ with $f,f'\in L^1$ and vanishes at both ends of the line, integration by parts gives $\widehat{f'}(\xi)=i\xi\widehat f(\xi)$. Apply both to $g(t)=e^{-t^2/2}$.

Since $g'=-tg$, its transform $G$ satisfies $G'=i\widehat{g'}=-\xi G$. Thus $G(\xi)=G(0)e^{-\xi^2/2}$. To determine $G(0)$ square the integral, use nonnegativity to combine the two integrals and change to polar coordinates.
$$
G(0)^2=\int_{\R^2}e^{-(x^2+y^2)/2}\,\dd x\,\dd y
=2\pi\int_0^\infty e^{-r^2/2}r\,\dd r=2\pi.
$$
Select the positive root. By scaling, the Gaussian density $g_s(t)=e^{-t^2/(2s^2)}/(s\sqrt{2\pi})$ of width $s>0$ has transform $e^{-s^2\xi^2/2}$. We will use this pair to prove inversion.

::: compute Separate truncation from quadrature
Approximate the transform of the standard Gaussian density at $\xi=2$. First refine the grid with a short window. Then widen the window.
```python
from math import pi, exp, sqrt, cos, fsum

def estimate(radius, count):
    step = 2*radius/count
    grid = (-radius+(j+0.5)*step for j in range(count))
    return step*fsum(exp(-t*t/2)*cos(2*t) for t in grid)/sqrt(2*pi)

for radius, count in ((2, 16), (2, 512), (4, 512), (8, 1024)):
    value = estimate(radius, count)
    print(radius, count, f"{value:.8f}", f"{abs(value-exp(-2)):.8f}")
```
```output
2 16 0.13593422 0.00059894
2 512 0.13673005 0.00139476
4 512 0.13536685 0.00003157
8 1024 0.13533528 0.00000000
```
At radius two the finer grid actually increases the observed error. The coarse quadrature error had partly cancelled the missing tail. Expanding the window resolves this effect. Oddness of the imaginary part makes a cosine integral sufficient.
:::

## Exercises {#exercises}

:::: exercise A frequency shift {#ex-5-1} ★
Find the transform of $e^{i\omega t}f(t)$ and of $\cos(\omega t)f(t)$ for integrable $f$.
::: solution nocheck
Combining exponentials gives $\widehat f(\xi-\omega)$. Splitting the cosine into two exponentials gives $[\widehat f(\xi-\omega)+\widehat f(\xi+\omega)]/2$.
:::
::::

:::: exercise Two half-lines {#ex-5-2} ★★
For $a>0$ find the transform of $e^{-a\abs t}$. Compare the decay with the rectangular pulse.
::: solution
After reflecting the negative half-line, the two integrals are $1/(a+i\xi)$ and $1/(a-i\xi)$. Their sum is $2a/(a^2+\xi^2)$, decaying quadratically and absolutely integrable. The pulse has a reciprocal-frequency envelope and its transform fails absolute integrability.
```check
same(1/(a+I*x)+1/(a-I*x),2*a/(a**2+x**2))
same(integrate(2/(1+x**2),(x,-oo,oo)),2*pi)
```
:::
::::

:::: exercise Recover a Gaussian moment {#ex-5-3} ★★★
Use the second derivative at frequency zero to show $\int_\R t^2g_s(t)\,\dd t=s^2$. Justify differentiating twice.
::: solution
Every fixed polynomial times the Gaussian is absolutely integrable, since eventually the polynomial is bounded by a constant times $e^{t^2/(4s^2)}$. Apply the first derivative rule twice to get $\widehat g_s''(0)=-\int t^2g_s(t)\,\dd t$. Differentiating $e^{-s^2\xi^2/2}$ twice at zero gives $-s^2$.
```check
same(diff(exp(-s**2*x**2/2),x,2).subs(x,0),-s**2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? In angular frequency, what is the spacing for period $T$?
- [ ] $1/T$
- [ ] $T/(2\pi)$
- [x] $2\pi/T$
> One full turn requires phase change $2\pi$.

? What does $\widehat f(0)$ measure?
- [x] The integral of $f$ over the line
- [ ] The value $f(0)$
- [ ] The squared norm of $f$
> At zero the exponential is identically one.

? Which conclusion holds for every absolutely integrable input?
- [ ] Its transform is absolutely integrable.
- [x] Its transform is uniformly continuous and vanishes at infinity.
- [ ] Its transform is always nonnegative.
> The pulse shows why decay need not imply integrability.
```
