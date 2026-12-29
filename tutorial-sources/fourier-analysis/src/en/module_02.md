---
title: Partial sums and the Dirichlet kernel
part: 1
minutes: 80
needs: Module 1, geometric sums and Riemann sums
lead: Turn a frequency cutoff into a weighted average in space, then follow the first peak beside a jump as the cutoff increases.
goals:
  - Derive the Dirichlet kernel by summing a geometric progression
  - Show that partial sums are projections on trigonometric polynomials
  - Prove a persistent overshoot for the square wave
---

## The cutoff has a shape {#kernel}

Retain precisely the frequencies $-N,\ldots,N$ of an integrable periodic $f$, where $N\ge0$ is an integer. At a fixed location $x$, how does the result depend on a distant value $f(y)$? Insert the coefficient integrals and interchange a **finite** sum with the integral.
$$
\begin{aligned}
S_N f(x)&=\sum_{k=-N}^{N}c_k(f)e^{ikx}\\
&=\int_{\mathbb T}f(y)\sum_{k=-N}^N e^{ik(x-y)}\,\dd m(y).
\end{aligned}
$$
The coefficient multiplying $f(y)$ depends only on $x-y$. It is the same function at every location, shifted so its centre follows $x$.

::: definition Dirichlet kernel and periodic convolution
Define $D_N(t)=\sum_{k=-N}^N e^{ikt}$. For integrable $f$ and bounded continuous periodic $g$ write
$$
(f*g)(x)=\int_{\mathbb T} f(x-t)g(t)\,\dd m(t).
$$
Changing variables $t=x-y$ in the preceding integral gives $S_N f=f*D_N$.
:::

Away from multiples of $2\pi$ the geometric sum gives
$$
D_N(t)=e^{-iNt}\frac{1-e^{i(2N+1)t}}{1-e^{it}}
=\frac{\sin((N+1/2)t)}{\sin(t/2)}.
$$
To get the second expression use $1-e^{iu}=-2i e^{iu/2}\sin(u/2)$ twice. At $t=0$ the original sum gives $2N+1$. This also fills the removable singularity at any multiple of $2\pi$.

## A projection with negative weights {#projection}

Pairing $k$ with $-k$ gives $D_N=1+2\sum_{k=1}^N\cos(kt)$, real and even. Its integral against $m$ is one, so it preserves a constant signal. But even $D_1(\pi)=-1$. An average with signed weights can exceed the range of its inputs.

Orthogonality from Module 1 gives
$$
c_k(S_N f)=
\begin{cases}
c_k(f),&\abs k\le N,\\
0,&\abs k>N .
\end{cases}
$$
It follows that $S_N(S_N f)=S_N f$. This is the algebraic meaning of a projection. Applying the cutoff twice cannot remove an overshoot it produced on the first pass. Module 4 will identify precisely which error this projection minimises.

## Follow a moving peak {#gibbs}

For the square wave $q$ of Module 1 set $P_m=S_{2m-1}q$ for $m\ge1$. Each partial sum is zero at the jump $x=0$. Differentiate the finite sine sum for $0<x<\pi$.
$$
P_m'(x)=\frac4\pi\sum_{j=0}^{m-1}\cos((2j+1)x)
=\frac2\pi\frac{\sin(2mx)}{\sin x}.
$$
The last equality follows by multiplying each cosine by $2\sin x$ and telescoping the sine differences. For $m\ge2$ the derivative goes from positive to negative at $x_m=\pi/(2m)$, the first peak to the right. The same formula gives the peak for $m=1$.

::: theorem The first peak stays above the plateau
As $m\to\infty$,
$$
P_m(x_m)\longrightarrow\frac2\pi\int_0^\pi\frac{\sin v}{v}\,\dd v>1.
$$
:::

::: proof
Put $u_j=(j+1/2)/m$. Then
$$
P_m(x_m)=\frac2{\pi m}\sum_{j=0}^{m-1}\frac{\sin(\pi u_j)}{u_j}.
$$
This is a midpoint Riemann sum with a continuous extension at zero. Substitute $v=\pi u$ in the limit. To prove strict overshoot without relying on decimal output, use $\sin v\ge v-v^3/6$ on $[0,\pi/2]$ by integrating $\cos v\ge1-v^2/2$. On $[\pi/2,\pi]$ use $1/v\ge1/\pi$. Together these give
$$
\int_0^\pi\frac{\sin v}{v}\,\dd v
\ge \frac\pi2-\frac{\pi^3}{144}+\frac1\pi>\frac\pi2
$$
because $\pi^4<144$.
:::

The peak moves towards zero and its height approaches about $1.179$. The excess above $1$ is about $8.95\%$ of the jump of size two. This is the **Gibbs phenomenon** in this example. It disproves uniform convergence even on the open interval $(0,\pi)$, where $q$ is constant. It says nothing adverse about convergence at a single fixed interior point.

::: compute Two ways to inspect the same partial sum
Keep one observation at $\pi/2$ and let another track $x_m$.
```python
from math import pi, sin, fsum

def partial(m, x):
    return 4/pi * fsum(sin(k*x)/k for k in range(1, 2*m, 2))

for m in (4, 16, 64, 256):
    peak = partial(m, pi/(2*m))
    print(m, f"{partial(m, pi/2):.6f}", f"{peak:.6f}",
          f"{(peak-1)/2:.3%}")
```
```output
4 0.921583 1.184225 9.211%
16 0.980125 1.179305 8.965%
64 0.995027 1.179000 8.950%
256 0.998757 1.178981 8.949%
```
The last column uses the full jump as denominator. Keeping the location fixed would miss the persistent peak.
:::

## Exercises {#exercises}

:::: exercise Test a low cutoff {#ex-2-1} ★
For $f(x)=1+2\cos x-\sin(3x)$ compute $S_1 f$ and $S_2(S_1 f)$.
::: solution
Only the term at frequencies $\pm3$ is removed. Both results are $1+2\cos x$. The second cutoff cannot recover the missing term.
```check
p = 1+2*cos(x)-sin(3*x)
same(integrate(exp(-I*x)*p,(x,-pi,pi))/(2*pi),1)
same(integrate(cos(2*x)*p,(x,-pi,pi)),0)
```
:::
::::

:::: exercise Two kernels in succession {#ex-2-2} ★★
Evaluate $D_N*D_M$ on the circle and deduce $S_NS_M f$ for any integrable $f$.
::: solution nocheck
Convolving $D_N$ with $D_M$ applies $S_M$ to a polynomial with coefficient one at every $\abs k\le N$. The remaining coefficients give $D_{\min(M,N)}$. Likewise the two successive projections preserve exactly the common frequencies, so $S_NS_M f=S_{\min(M,N)}f$.
:::
::::

:::: exercise Resolve the shape near a jump {#ex-2-3} ★★★
For fixed $a>0$ find $\lim_{m\to\infty}P_m(a/(2m))$. Which value of $a$ gives the first maximum of the limiting profile?
::: solution nocheck
Replace $\pi$ by $a$ inside the sine of the midpoint sum, keeping the normalisation $2/\pi$. The limit is $(2/\pi)\int_0^a(\sin v)/v\,\dd v$. Its derivative is $2\sin a/(\pi a)$, first changing from positive to negative at $a=\pi$.
:::
::::

## Check yourself {#quiz}

```quiz
? What is $D_N(0)$?
- [ ] $1$
- [ ] $N$
- [x] $2N+1$
> Every exponential in the sum equals one at zero.

? What does unit integral of a kernel guarantee?
- [x] It preserves constant signals.
- [ ] It has no negative values.
- [ ] It preserves all frequencies.
> A constant can be pulled outside the integral.

? Why does following $x_m$ rule out uniform convergence on $(0,\pi)$?
- [ ] Every point stays fixed as $m$ changes.
- [x] The supremum error dominates the error at each moving peak.
- [ ] The jump is inside the open interval.
> The quantifier over all locations includes one chosen separately for each cutoff.
```
