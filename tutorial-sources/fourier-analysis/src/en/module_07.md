---
title: Sampling and the discrete Fourier transform
part: 4
minutes: 110
needs: Modules 1, 4 and 6
lead: Decide when a grid determines a signal, reconstruct a band-limited function and discover which frequencies become indistinguishable in a finite record.
goals:
  - Derive sinc interpolation for a bounded band of angular frequencies
  - Prove the DFT inversion and energy identities with a declared scaling
  - Diagnose aliasing and distinguish it from finite-window leakage
---

## The ambiguity in a grid {#alias}

Sample a complex oscillation at $t_j=j\Delta$, where $\Delta>0$ and $j\in\Z$. For every integer $m$,
$$
e^{i(\xi+2\pi m/\Delta)t_j}=e^{i\xi t_j}e^{2\pi imj}=e^{i\xi t_j}.
$$
This exact ambiguity is **aliasing**. Even infinitely many samples cannot distinguish these rotations. In cycles per second, sampling at $100$ samples per second makes an $80$ Hz rotation indistinguishable from a $-20$ Hz rotation. Taking the real part makes the two cosines at $80$ and $20$ Hz agree.

To recover a unique signal we need a restriction on the allowed frequencies. We first solve a problem on the whole line with an infinite grid. Afterwards we will study a finite vector of samples.

## A spectrum on a bounded interval {#sampling}

Fix $B>0$. Consider exactly the functions represented by
$$
u(t)=\frac1{2\pi}\int_{-B}^{B}H(\xi)e^{i\xi t}\,\dd\xi,\qquad
H\in L^2([-B,B]).
$$
Extend $H$ by zero outside this band. Module 6, Exercise 3, shows that $u$ is continuous and $\norm u_2^2=\norm H_2^2/(2\pi)$. This choice of a continuous representative matters because samples are point values.

::: theorem Sampling in a finite band
Put $\Delta=\pi/B$. With $\operatorname{sinc}(v)=\sin(v)/v$ and value one at zero,
$$
u(t)=\sum_{k\in\Z}u(k\Delta)\operatorname{sinc}(B(t-k\Delta)),\qquad
\norm u_2^2=\Delta\sum_{k\in\Z}\abs{u(k\Delta)}^2 .
$$
The symmetric partial sums converge both uniformly and in $L^2(\R)$.
:::

::: proof
Treat $H$ as a Fourier series on the frequency interval. The normalised measure is $\dd\xi/(2B)$ and an orthonormal basis is $e^{-ik\Delta\xi}$ by the change of variable $x=\pi\xi/B$ and Module 4. The minus sign simply reverses the indexing. Its $k$th coefficient is
$$
\frac1{2B}\int_{-B}^B H(\xi)e^{ik\Delta\xi}\,\dd\xi
=\Delta\,u(k\Delta).
$$
Let $H_N$ be the finite expansion through $\abs k\le N$. Substitute each term into the inverse integral. The factor $\Delta/(2\pi)=1/(2B)$ turns the integral of $e^{i\xi(t-k\Delta)}$ into $\operatorname{sinc}(B(t-k\Delta))$. This proves the claimed expression for the finite reconstruction $u_N$.

Since $\norm{H-H_N}_2\to0$ with ordinary length as well, Module 6 gives $\norm{u-u_N}_2\to0$. For uniform convergence use Cauchy–Schwarz in the integral to get $\abs{u(t)-u_N(t)}\le\sqrt{2B}\norm{H-H_N}_2/(2\pi)$ for every $t$. Finally Parseval on the frequency interval gives
$$
\frac1{2\pi}\norm H_2^2
=\frac{2B}{2\pi}\sum_k\Delta^2\abs{u(k\Delta)}^2
=\Delta\sum_k\abs{u(k\Delta)}^2 .
$$
:::

At a sample location every sinc factor except the matching one vanishes. For a smaller spacing, enlarge the frequency interval to $[-\pi/\Delta,\pi/\Delta]$ by padding $H$ with zeros. At the critical spacing the pure sinusoid $\sin(Bt)$ vanishes on the grid, but it has infinite energy and is outside this theorem. For pure tones of arbitrary phase one normally requires an upper frequency limit strictly below $\pi/\Delta$.

## What a finite transform actually recovers {#dft}

Given just $N$ complex numbers $x_0,\ldots,x_{N-1}$ with $N\ge1$, the following finite problem needs no assumption on a continuous source.

::: definition Discrete Fourier transform (DFT)
Use an unscaled forward sum and a factor $1/N$ on inversion.
$$
X_r=\sum_{j=0}^{N-1}x_j e^{-2\pi irj/N},\qquad
x_j=\frac1N\sum_{r=0}^{N-1}X_r e^{2\pi irj/N}.
$$
:::

To prove inversion, insert the first sum into the second. The coefficient of input $x_\ell$ is $N^{-1}\sum_{r=0}^{N-1}e^{2\pi ir(j-\ell)/N}$. It equals one if $j-\ell$ is divisible by $N$. Otherwise the geometric sum is zero because its ratio is a nontrivial $N$th root of unity. Over the given index range only $\ell=j$ survives. Multiplying the inverse by $\overline{x_j}$ and summing gives
$$
\sum_{j=0}^{N-1}\abs{x_j}^2=\frac1N\sum_{r=0}^{N-1}\abs{X_r}^2 .
$$
A fast Fourier transform (FFT) is an algorithm for computing these same numbers. Interpreting the inverse for all integer $j$ extends the record periodically with period $N$.

## Aliasing versus leakage {#leakage}

If a trigonometric polynomial $p$ is sampled at $2\pi j/N$, substitute its finite expansion into the DFT. By the same geometric sum,
$$
X_r/N=\sum_{k\equiv r\pmod N}c_k(p).
$$
Thus $N\ge2K+1$ suffices for unique recovery of every trigonometric polynomial of degree at most $K$. Its allowed indices $-K,\ldots,K$ have distinct residues. If $N=2K$, then $K$ and $-K$ collide.

For a different effect take $x_j=e^{2\pi i\alpha j/N}$ with noninteger $\alpha$. The record contains a noninteger number of turns over $N$ sample spacings. Then
$$
X_r=\frac{1-e^{2\pi i\alpha}}{1-e^{2\pi i(\alpha-r)/N}}.
$$
Every bin is nonzero. This spreading across bins is **spectral leakage** from the finite observation window. Two genuinely different rotations can produce identical samples by aliasing, while one rotation alone can produce leakage.

::: compute Three rotations and one finite grid
Measure the share of the total spectral energy in the largest bin. Compare two aliased rotations directly.
```python
from cmath import exp
from math import pi

n = 16

def tone(turns):
    return [exp(2j*pi*turns*j/n) for j in range(n)]

def dft(x):
    return [sum(z*exp(-2j*pi*r*j/n) for j, z in enumerate(x))
            for r in range(n)]

for turns in (3, 19, 3.25):
    energy = [abs(z)**2 for z in dft(tone(turns))]
    print(turns, energy.index(max(energy)), f"{max(energy)/sum(energy):.5f}")
print(max(abs(a-b) for a, b in zip(tone(3), tone(19))) < 1e-12)
```
```output
3 3 1.00000
19 3 1.00000
3.25 3 0.81122
True
```
The tolerance in the last line accommodates rounded exponentials. Equality of the ideal samples follows exactly from the integer shift by $16$.
:::

::: widget name=alias-leakage
For $\alpha=2$ switch the second tone from $\alpha$ to $\alpha+N$. The upper graph shows only the **real parts** between the first four samples. The lower graph uses all $N$ **complex** samples. Each bar is $\abs{X_r}^2/N^2$ because the input has unit magnitude and the DFT energy is $N^2$.

Now set both tones to $\alpha=2.5$. Two bins tie for the largest share and even the smallest bins are nonzero. Add $N$ turns to the second tone again. Which control creates a second continuous signal with the same samples, and which changes the leakage?
:::

## Exercises {#exercises}

:::: exercise Four samples {#ex-7-1} ★
Compute the DFT of $(1,0,-1,0)$ and check the energy identity.
::: solution
Only $j=0,2$ contribute, so $X_r=1-(-1)^r$. The transform is $(0,2,0,2)$. The input energy is two and the spectral energy divided by four is also two.
```check
vals = [1-exp(-I*pi*j) for j in range(4)]
same(vals,[0,2,0,2])
same(sum(Abs(z0)**2 for z0 in vals)/4,2)
```
:::
::::

:::: exercise Identify the negative frequency {#ex-7-2} ★★
For $N=12$ and spacing $\Delta=1/120$ seconds, give two frequencies in cycles per second that produce bin $10$ for a complex exponential. Which is in the interval $[-60,60)$?
::: solution
The bin spacing is $1/(N\Delta)=10$ Hz, giving $100$ Hz. Subtracting the sampling rate $120$ Hz gives $-20$ Hz, the representative in the specified interval.
```check
same(10/(12*Rational(1,120)),100)
same((-2)%12,10)
```
:::
::::

:::: exercise Exact tail of sinc interpolation {#ex-7-3} ★★★
With the sampling theorem's notation show $\norm{u-u_N}_2^2=\Delta\sum_{\abs k>N}\abs{u(k\Delta)}^2$. Why does this give no uniform rate over the unit ball?
::: solution nocheck
Apply the energy identity to the residual. Its samples vanish at the retained indices and coincide with the original samples elsewhere. For each $N$ take $\Delta^{-1/2}\operatorname{sinc}(B(t-(N+1)\Delta))$, obtained from a single exponential on the frequency interval. Its only nonzero sample is just beyond the cutoff, so its norm and residual norm are both one.
:::
::::

## Check yourself {#quiz}

```quiz
? At spacing $\Delta$, which angular frequency gives the same samples as $\xi$?
- [ ] $\xi+\pi/\Delta$
- [x] $\xi+2\pi/\Delta$
- [ ] $\xi+1/(2\Delta)$
> The difference in phase is an integer multiple of a full turn at every grid point.

? How many samples does the stated whole-line interpolation theorem use?
- [ ] Exactly $N$ for every signal
- [ ] Only one per period
- [x] All integer grid locations
> The finite DFT addresses a different reconstruction problem.

? What causes the off-grid tone to spread across DFT bins here?
- [x] A noninteger number of turns across the observation window
- [ ] Loss of invertibility of the DFT
- [ ] The choice of a fast implementation
> The geometric sum no longer vanishes at the other bins.
```
