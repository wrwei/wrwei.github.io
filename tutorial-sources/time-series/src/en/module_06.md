---
title: Spectra and periodicity
part: 3
minutes: 105
needs: Modules 1–3, complex exponentials and Fourier coefficients
lead: A busy service has a peak near one cycle per week. Decide what the peak measures, why it spreads across nearby frequencies and when it can arise from noise.
goals:
  - Derive a spectral density from autocovariances and verify its normalisation
  - Read a linear filter through its frequency response
  - Separate a finite-record periodogram from a population spectrum
---

## Which clock is a frequency using? {#conventions}

A daily record that repeats every seven days has frequency $1/7$ cycles per observation and angular frequency $2\pi/7$ radians per observation. If the same process is recorded hourly, the weekly angular frequency is $2\pi/168$. Write the sampling interval next to every frequency. Confusing hourly and daily sampling can put the reported frequency off by a factor of 24.

For integer observation times, $e^{i(\omega+2\pi)t}=e^{i\omega t}$, so one interval of length $2\pi$ covers distinct frequencies. We use $[-\pi,\pi]$ with its endpoints identified. Real signals have matching positive and negative frequency powers. With a physical sampling interval $\Delta$, the highest distinct nonnegative frequency is $1/(2\Delta)$ cycles per unit time. Faster signals can alias into this range. See [Fourier Analysis, Module 7](../fourier-analysis/module_07_EN.html#alias) for the sampling argument.

## A population decomposition of variance {#spectrum}

Let $X_t$ be a centred weakly stationary real process. Assume $\sum_{h\in\mathbb Z}\lvert\gamma(h)\rvert<\infty$. Its two-sided **spectral density** under the angular-frequency convention is

$$
f(\omega)=\frac1{2\pi}\sum_{h\in\mathbb Z}\gamma(h)e^{-ih\omega}=\frac{\gamma(0)+2\sum_{h\ge1}\gamma(h)\cos(h\omega)}{2\pi}.
$$

The series converges uniformly by absolute summability, and the covariance symmetry gives a real even function. Multiply by $e^{ik\omega}$ and integrate. The integral of a nonconstant integer exponential over a full period is zero, so only one coefficient survives.

$$
\gamma(k)=\int_{-\pi}^{\pi} e^{ik\omega}f(\omega)\,d\omega,\qquad \gamma(0)=\int_{-\pi}^{\pi}f(\omega)\,d\omega.
$$

The total area is the variance. A frequency band contributes the integral over that band. The [long-run variance](module_01_EN.html#average) governing sample means is $2\pi f(0)$. We will prove nonnegativity by connecting this formula with finite observations.

::: example A flat input and two different filters
Unit-variance white noise has $\gamma(0)=1$ and no other nonzero autocovariances, so $f(\omega)=1/(2\pi)$. For $X_t=\varepsilon_t+\theta\varepsilon_{t-1}$ with that noise, $2\pi f_X(\omega)=1+\theta^2+2\theta\cos\omega$. Taking $\theta=1$ gives four at frequency zero and zero at $\pi$. Taking $\theta=-1$ reverses the two values. Each output has variance two, distributed very differently over frequencies.
```check
spec_=(1+u**2+2*u*cos(x))/(2*pi)
same(integrate(spec_,(x,-pi,pi)),1+u**2)
same(integrate(spec_*cos(x),(x,-pi,pi)),u)
same(2*pi*spec_.subs({x:0,u:1}),4)
same(spec_.subs({x:pi,u:1}),0)
```
:::

## How a filter moves power {#response}

Let $Y_t=\sum_{j\ge0}b_jX_{t-j}$ with absolutely summable real coefficients. An input $e^{i\omega t}$ would emerge multiplied by the **frequency response** $H(\omega)=\sum_j b_je^{-ij\omega}$. For a stationary random input, expand the covariance of $Y$ at lag $h$.

$$
\gamma_Y(h)=\sum_{j,k}b_j b_k\gamma_X(h-j+k).
$$

The sum of absolute values over $h,j,k$ is bounded by $(\sum_j\lvert b_j\rvert)^2\sum_h\lvert\gamma_X(h)\rvert$. This justifies changing the order of summation. Put $r=h-j+k$ in the spectral series. The two coefficient sums are complex conjugates. Thus

$$
f_Y(\omega)=\lvert H(\omega)\rvert^2 f_X(\omega).
$$

For a stable AR(1) driven by white noise of variance $\sigma^2$, sum the geometric filter to get $H(\omega)=1/(1-\phi e^{-i\omega})$. Therefore

$$
f_X(\omega)=\frac{\sigma^2}{2\pi(1+\phi^2-2\phi\cos\omega)}.
$$

A positive $\phi$ puts more power near zero. For $\phi=0.8$, the ratio $f(0)/f(\pi)=(1+0.8)^2/(1-0.8)^2=81$. Strong slow variation can arise from persistence alone. It need not mean there is a deterministic multi-year cycle.

## A finite record produces a periodogram {#periodogram}

For a centred record $X_0,\ldots,X_{n-1}$ define the **periodogram**

$$
I_n(\omega)=\frac1{2\pi n}\left\lvert\sum_{t=0}^{n-1} X_t e^{-it\omega}\right\rvert^2.
$$

For this calculation the population mean is known to be zero. Multiply the transform by its conjugate, take expectations and group the $n-\lvert h\rvert$ pairs with difference $h$. This gives

$$
E[I_n(\omega)]=\frac1{2\pi}\sum_{\lvert h\rvert<n}(1-\lvert h\rvert/n)\gamma(h)e^{-ih\omega}.
$$

Under absolute summability the right side converges to $f(\omega)$ by dominated convergence for the series. Each left side is nonnegative, completing the proof that $f\ge0$. At finite $n$, the triangular weights reveal one source of bias. Subtracting a sample mean forces the periodogram at zero to vanish. That behaviour cannot estimate the true long-run variance at zero directly.

**Convergence of the expected periodogram does not control its sampling variability.** For independent Gaussian white noise of variance $\sigma^2$ at a Fourier frequency $\omega_k=2\pi k/n$ with $0<k<n/2$, the cosine and sine sums are independent centred normal variables, each of variance $n\sigma^2/2$. Orthogonality of the sampled sine and cosine gives zero covariance and the squared lengths are both $n/2$. Consequently $I_n(\omega_k)/f(\omega_k)$ is distributed as $(Z_1^2+Z_2^2)/2$ for independent standard normals. Its mean and variance are both one, regardless of record length.

A raw ordinate can therefore remain noisy in a very long record. In this white Gaussian case, averaging $m$ distinct positive interior Fourier ordinates divides the variance by $m$, since the corresponding Fourier directions are orthogonal and jointly Gaussian. For a varying spectrum, averaging nearby frequencies trades resolution for reduced variability. Too wide a band can hide a narrow peak.

## What if a cycle never decays? {#lines}

For the [random-phase cosine](module_01_EN.html#ex-1-3) with $0<\omega_0<\pi$, the covariance is $\gamma(h)=\cos(\omega_0 h)/2$. It fails absolute summability. One can still recover the covariance by integrating $e^{ih\omega}$ against a **spectral measure** assigning mass $1/4$ at each of $\omega_0$ and $-\omega_0$. The two lines carry variance $1/2$ in total. They have no ordinary density. This is why a repeating cycle and a persistent AR process deserve different explanations.

::: compute Change the length of a weekly record
Use a synthetic signal with a seven-day cycle and a weaker fourteen-day cycle. Report up to three of the largest positive-frequency bins of its mean-centred periodogram, omitting heights at or below $10^{-9}$ to suppress roundoff. Check that integrating over the full Fourier grid returns the sample variance with divisor $n$.
```python
from cmath import exp
from math import cos, isclose, pi

for n in (84, 81):
    y = [3*cos(2*pi*t/7) + cos(2*pi*t/14) for t in range(n)]
    z = [x-sum(y)/n for x in y]
    power = []
    for k in range(n):
        coef = sum(x*exp(-2j*pi*k*t/n) for t, x in enumerate(z))
        power.append(abs(coef)**2/(2*pi*n))
    assert isclose((2*pi/n)*sum(power), sum(x*x for x in z)/n)
    best = sorted(range(1, n//2+1), key=power.__getitem__, reverse=True)
    print(n, [(k, round(n/k, 2), round(power[k], 3))
              for k in best[:3] if power[k] > 1e-9])
```
```output
84 [(12, 7.0, 30.08), (6, 14.0, 3.342)]
81 [(12, 6.75, 16.241), (11, 7.36, 7.766), (6, 13.5, 2.503)]
```
Each tuple gives the Fourier index, the implied period in days and the periodogram height. At 84 days both components complete an integer number of periods. At 81 days energy spreads into neighbouring bins, called **spectral leakage**. The generating frequencies did not change. A larger printed peak can also arise because the frequency bins narrowed, so compare integrated power as well as heights.
:::

## Exercises {#exercises}

:::: exercise Find the frequency a weekly average removes {#ex-6-1} ★
For a seven-day trailing average find the gain at angular frequency $2\pi/7$ and at zero.
::: solution nocheck
At $2\pi/7$ the response is one seventh of the sum of all seventh roots of unity. The geometric series gives zero. At zero the coefficients sum to one. The filter preserves a constant and removes the exact weekly sinusoid.
:::
::::

:::: exercise A long-run variance from the spectrum {#ex-6-2} ★★
For $\phi=0.8$ and unit-variance driving noise, find the AR(1) variance and the long-run variance. Compare the two.
::: solution
The variance is $1/(1-0.8^2)=25/9$. The long-run variance is $2\pi f(0)=1/(1-0.8)^2=25$. Thus the leading variance of a long average is nine times the calculation that would incorrectly assume independent observations of the same marginal variance.
```check
phi_=Rational(4,5)
same(1/(1-phi_**2),Rational(25,9))
same(1/(1-phi_)**2,25)
same((1+phi_)**2/(1-phi_)**2,81)
```
:::
::::

:::: exercise Height versus area {#ex-6-3} ★★★
For $x_t=A\cos(2\pi kt/n)$ with $A\ne0$ and integer $0<k<n/2$, find the two nonzero periodogram heights on the full Fourier grid. Explain why the total area stays constant with growing $n$.
::: solution
The two nonzero Fourier coefficients in the unnormalised sum have magnitude $n\lvert A\rvert/2$. The heights are $nA^2/(8\pi)$ each. Multiplying their sum by the bin width $2\pi/n$ gives $A^2/2$, the mean square of the sinusoid. A taller peak can represent the same variance.
```check
same(2*n*a**2/(8*pi)*2*pi/n,a**2/2)
same((n*a/2)**2/(2*pi*n),n*a**2/(8*pi))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What equals the full area under this two-sided spectral density?
- [x] The marginal variance
- [ ] The population mean
- [ ] The variance divided by the number of timestamps
> The inversion identity at lag zero gives the area.

? Why can a raw periodogram remain noisy as the record grows?
- [ ] Its expected value always diverges.
- [x] A single Fourier ordinate can retain nonvanishing variance.
- [ ] Only negative frequencies contain signal.
> For Gaussian white noise the normalised ordinate at a Fourier frequency with $0<k<n/2$ has variance one.

? What can spread a fixed sinusoid across several Fourier bins?
- [ ] An integer number of cycles in the observation window always causes it.
- [ ] Increasing amplitude alone changes the frequency.
- [x] The window contains a noninteger number of cycles.
> A finite window can create leakage.
```
