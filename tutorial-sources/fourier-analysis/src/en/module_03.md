---
title: Pointwise convergence and Fejér means
part: 2
minutes: 95
needs: Modules 1 and 2, uniform continuity
lead: Prove what a partial sum sees at a jump and why averaging several cutoffs gives a uniform approximation for every continuous periodic function.
goals:
  - Control an oscillatory integral by approximating with step functions
  - Identify the partial-sum limit at a piecewise smooth jump
  - Prove uniform convergence of Fejér means for continuous periodic functions
---

## First fix the observation point {#oscillation}

The moving peak from Module 2 gives no answer at a fixed point. To study a fixed $x$ we will exploit oscillation in $D_N$. The following elementary estimate explains how fast rotations cancel over an interval.

::: theorem An oscillatory integral lemma
If $g$ is bounded and piecewise continuous with finitely many pieces on $[a,b]$ and finite one-sided limits, then $\int_a^b g(t)\sin(\lambda t)\,\dd t\to0$ as $\lambda\to\infty$. The conclusion also holds with cosine.
:::

::: proof
Choose a step function $s$ with $\int_a^b\abs{g-s}\,\dd t<\varepsilon$. To obtain it, extend each continuous piece to its own endpoints using the one-sided limits and use uniform continuity on each closed piece. The finitely many endpoint values do not affect the integral. For each interval where $s$ is constant the integral of the sine has magnitude at most $2/\lambda$. Thus
$$
\abs{\int_a^b g(t)\sin(\lambda t)\,\dd t}
\le\varepsilon+\frac2\lambda\sum_j\abs{s_j},
$$
where $s_j$ are the step heights. Fix the steps before increasing $\lambda$. The last term then tends to zero, and $\varepsilon$ is arbitrary. The cosine estimate is identical.
:::

## The midpoint rule at a jump {#midpoint}

Suppose $f$ is periodic and piecewise $C^1$, meaning that finitely many intervals cover one period and the function on each interior extends with a continuous derivative to the closed interval. Values assigned at the division points are arbitrary. Write $L_\pm=f(x\pm)$ for the right and left limits at $x$.

::: theorem Fourier partial sums at a fixed point
At every $x$ we have $S_N f(x)\to(L_++L_-)/2$.
:::

::: proof
Since $D_N$ is even and has normalised integral one, $\int_0^\pi D_N(t)\,\dd t=\pi$. Fold the convolution integral about zero and subtract the proposed limit to obtain
$$
S_N f(x)-\frac{L_++L_-}2
=\frac1{2\pi}\int_0^\pi
\frac{f(x+t)-L_++f(x-t)-L_-}{\sin(t/2)}
\sin((N+1/2)t)\,\dd t .
$$
The numerator divided by $t$ tends to the right derivative of the right extension minus the left derivative of the left extension. Since $\sin(t/2)/t\to1/2$, the quotient has a finite right limit at zero. Away from zero it is bounded and piecewise continuous. Apply the lemma with $\lambda=N+1/2$.
:::

For the square wave this gives $1$ throughout $(0,\pi)$ and zero at $0$ and $\pi$. A periodic extension of $f(x)=x$ on $(-\pi,\pi)$ has one-sided limits $\pi$ and $-\pi$ at the seam. Its partial sums also converge to zero there, whatever value is assigned to $f(\pi)$.

## Average the cutoffs {#fejer}

What if we assume continuity alone? The quotient in the proof can become unbounded. Instead take the arithmetic mean of the first $N$ partial sums, including $S_0$. Throughout this course $N\ge1$ in this definition.

::: definition Fejér mean and kernel
$$
\sigma_N f=\frac1N\sum_{j=0}^{N-1}S_j f=f*F_N,\qquad
F_N(t)=\sum_{\abs k<N}\left(1-\frac{\abs k}N\right)e^{ikt}.
$$
Mode $k$ occurs in exactly $N-\abs k$ of these partial sums if $\abs k<N$.
:::

Now expand the squared magnitude below. Each difference $k=r-s$ occurs in $N-\abs k$ ordered pairs with $0\le r,s<N$. The geometric sum gives
$$
F_N(t)=\frac1N\abs{\sum_{r=0}^{N-1}e^{irt}}^2
=\frac1N\frac{\sin^2(Nt/2)}{\sin^2(t/2)}.
$$
At multiples of $2\pi$ use $F_N(0)=N$. The kernel is nonnegative and its normalised integral is its constant coefficient, one. For $\delta\le\abs t\le\pi$ with $0<\delta<\pi$ it satisfies $F_N(t)\le1/(N\sin^2(\delta/2))$. Thus its mass outside any fixed neighbourhood of zero tends to zero.

## Uniform approximation {#uniform}

::: theorem Fejér's theorem
For every continuous periodic $f$, $\norm{\sigma_N f-f}_\infty\to0$.
:::

::: proof
Write the error as the integral of $[f(x-t)-f(x)]F_N(t)$ against $m$. By uniform continuity choose $\delta$ so the bracket has magnitude below $\varepsilon$ for $\abs t<\delta$, uniformly in $x$. By nonnegativity and unit mass the near integral contributes at most $\varepsilon$. On the remaining region use the preceding kernel bound to get
$$
\norm{\sigma_N f-f}_\infty
\le\varepsilon+\frac{2\norm f_\infty}{N\sin^2(\delta/2)}.
$$
Take $N$ large after fixing $\delta$. Since $\varepsilon$ was arbitrary this proves uniform convergence.
:::

In particular, trigonometric polynomials are uniformly dense in continuous periodic functions. We have proved this with the means. No conclusion about uniform convergence of the ordinary partial sums for every continuous function follows from the argument.

::: compute Compare equal frequency ranges
For even $N$ compare $S_{N-1}q$ with $\sigma_Nq$ at the first peak $x=\pi/N$ of the ordinary sum.
```python
from math import pi, sin

for n in (8, 32, 128, 512):
    modes = [(k, 4*sin(k*pi/n)/(pi*k)) for k in range(1, n, 2)]
    direct = sum(b for k, b in modes)
    averaged = sum((1-k/n)*b for k, b in modes)
    print(n, f"{direct:.5f}", f"{averaged:.5f}")
```
```output
8 1.18423 0.76833
32 1.17931 0.77337
128 1.17900 0.77367
512 1.17898 0.77369
```
A nonnegative kernel of unit mass cannot send a real signal outside its original bounds. The averaged approximation stays within $[-1,1]$ but still has a transition layer. The uniform convergence theorem assumes continuity.
:::

::: widget name=moving-peak
Compare $S_{N-1}q$ and $\sigma_N q$ with the probe halfway across the plot. On the fixed arc this tests $x=\pi/4$. Following the peak tests $x=\pi/N$. Raise $N$ in each view and decide which observation is relevant to pointwise convergence. The peak excess is $S_{N-1}q(\pi/N)-1$.

Does avoiding overshoot guarantee uniform convergence? At zero, oddness gives $\sigma_Nq(0)=0$. With $N$ fixed, continuity implies $\sigma_Nq(x)\to0$ as $x\downarrow0$, yet $q(x)=1$ just to the right. Even on $(0,\pi)$ the supremum error is at least one for every $N$.
:::

## Exercises {#exercises}

:::: exercise Count appearances {#ex-3-1} ★
Compute $\sigma_4 f$ for $f(x)=1+2\cos x+4\sin(3x)+\cos(4x)$.
::: solution
The weights for $0,1,3,4$ are respectively $1,3/4,1/4,0$. The result is $1+(3/2)\cos x+\sin(3x)$.
```check
p = 1+2*cos(x)
same((1+p+p+p+4*sin(3*x))/4,1+3*cos(x)/2+sin(3*x))
```
:::
::::

:::: exercise Uniqueness from averages {#ex-3-2} ★★
Two continuous periodic functions have the same Fourier coefficients. Show that they agree at every point. Where does continuity enter?
::: solution nocheck
Their difference has every Fejér mean identically zero. Uniform convergence to the continuous difference forces the difference to vanish everywhere. Without continuity one could change a single value without changing a coefficient.
:::
::::

:::: exercise A jump with no derivative {#ex-3-3} ★★★
Let $f$ be bounded, measurable and periodic with finite one-sided limits at $x$. Prove $\sigma_N f(x)\to(f(x+)+f(x-))/2$.
::: solution nocheck
Fold the integral onto $[0,\pi]$ using evenness. Each half of the kernel has mass $1/2$. Subtract the matching one-sided limit in each half. For sufficiently small positive $t$, the two differences $f(x\pm t)-f(x\pm)$ each have magnitude below $\varepsilon$. The near contributions total at most $\varepsilon$. The far contributions vanish by boundedness and the kernel estimate outside that neighbourhood.
:::
::::

## Check yourself {#quiz}

```quiz
? For a piecewise $C^1$ periodic function with one-sided limits $2$ and $6$, what is the limit of the Fourier partial sums at the jump?
- [x] $4$
- [ ] $2$
- [ ] The assigned point value in every case
> The two half-kernels have equal integral.

? What is the highest possible frequency magnitude in $\sigma_N f$?
- [ ] $N$
- [ ] $2N$
- [x] $N-1$
> The average begins at $S_0$ and ends at $S_{N-1}$.

? What controls the integral near zero uniformly in $x$ in Fejér's theorem?
- [ ] Differentiability of every continuous function
- [x] Uniform continuity, nonnegativity of the kernel and unit mass
- [ ] Pointwise decay of every partial sum
> The same neighbourhood works at every observation point.
```
