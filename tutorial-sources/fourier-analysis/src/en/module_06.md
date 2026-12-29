---
title: Convolution and Fourier inversion
part: 3
minutes: 115
needs: Modules 4 and 5, Fubini’s theorem and convergence theorems
lead: Insert a Gaussian in the inverse integral to make every interchange legal, then remove it to recover the signal and its energy.
goals:
  - Justify the convolution theorem by an absolute integral estimate
  - Prove inversion at continuity points under explicit integrability assumptions
  - Extend the transform to square-integrable inputs by Plancherel’s identity
---

## Convolution on the line {#convolution}

A sensor may average nearby values with a response profile $g$. When the same response applies at each location, the reading at $x$ is naturally a convolution. On the line we use ordinary length throughout.

::: theorem Convolution theorem
For $f,g\in L^1(\R)$, the integral $(f*g)(x)=\int_\R f(x-y)g(y)\,\dd y$ exists absolutely for almost every $x$. It defines an integrable function with
$$
\norm{f*g}_1\le\norm f_1\norm g_1,\qquad
\widehat{f*g}(\xi)=\widehat f(\xi)\widehat g(\xi).
$$
:::

::: proof
For the product integral choose Borel representatives of $f$ and $g$, so $(x,y)\mapsto f(x-y)g(y)$ is product measurable. To see that this is possible, take interval step approximations as in Module 5 with $L^1$ errors below $2^{-2n}$. The set where the error exceeds $2^{-n}$ has measure at most $2^{-n}$. By the first Borel–Cantelli lemma the steps converge to the original function almost everywhere. Their limit where it exists, set to zero elsewhere, is Borel by the Cauchy criterion. For each fixed $x$, reflection and translation preserve null sets, so the choice of representatives does not affect the convolution integral in $y$.

Integrate the absolute value of the integrand over $(x,y)$. Tonelli's theorem and the substitution $u=x-y$ give
$$
\int_\R\int_\R\abs{f(x-y)}\abs{g(y)}\,\dd x\,\dd y
=\norm f_1\norm g_1<\infty .
$$
This proves existence almost everywhere and the norm bound. The extra exponential in the transform has magnitude one, so Fubini allows the same exchange. With $x=u+y$, the exponential splits into $e^{-i\xi u}e^{-i\xi y}$ and the two factors integrate separately.
:::

For $p=\mathbf 1_{[-1/2,1/2]}$, $(p*p)(x)$ is the overlap length of two unit intervals with centres $0$ and $x$. Thus the triangle $h(x)=\max(1-\abs x,0)$ has transform $\operatorname{sinc}^2(\xi/2)$. This time the spectrum is integrable because the envelope decays like $1/\xi^2$.

## A legal inverse integral {#regularise}

If we substitute the definition of $\widehat f$ into a proposed inverse integral and immediately exchange integrations, the corresponding absolute integral contains $\int_\R1\,\dd\xi$. For a nonzero $L^1$ input this diverges. We can repair the derivation by inserting the factor $e^{-s^2\xi^2/2}$ for $s>0$. Define
$$
I_s(x)=\frac1{2\pi}\int_\R\widehat f(\xi)e^{-s^2\xi^2/2}e^{i\xi x}\,\dd\xi.
$$
Now the double absolute integral is bounded by $\norm f_1$ times the integral of a Gaussian divided by $2\pi$. Exchange the integrals. By the Gaussian calculation in Module 5 and evenness,
$$
\begin{aligned}
I_s(x)&=\int_\R f(y)
\left[\frac1{2\pi}\int_\R e^{-s^2\xi^2/2}e^{i\xi(x-y)}\,\dd\xi\right]\dd y\\
&=\int_\R f(y)g_s(x-y)\,\dd y=(f*g_s)(x),\\
g_s(u)&=\frac1{s\sqrt{2\pi}}e^{-u^2/(2s^2)} .
\end{aligned}
$$
We computed the inner integral directly. Invoking an inverse theorem here would make the argument circular.

## Recover one point {#inversion}

::: theorem Fourier inversion
If $f,\widehat f\in L^1(\R)$ and $f$ is continuous at $x$, then
$$
f(x)=\frac1{2\pi}\int_\R\widehat f(\xi)e^{i\xi x}\,\dd\xi .
$$
:::

::: proof
On the frequency side, dominated convergence with majorant $\abs{\widehat f}$ gives the displayed integral as the limit of $I_s(x)$ when $s\downarrow0$. On the spatial side subtract $f(x)$ using $\int g_s=1$. Choose $\delta>0$ by continuity so that $\abs{f(x-u)-f(x)}<\varepsilon$ for $\abs u<\delta$. This near region contributes at most $\varepsilon$. The far region contributes at most
$$
\norm f_1 g_s(\delta)+\abs{f(x)}\int_{\abs v\ge\delta/s}g_1(v)\,\dd v.
$$
Both terms tend to zero. The Gaussian at a fixed positive distance decays faster than $1/s$ grows, and the integral is the tail of an integrable function. Hence $I_s(x)\to f(x)$.
:::

Apply inversion to $h$ at zero. Since $h(0)=1$, substitution $v=\xi/2$ gives the exact integral $\int_\R\operatorname{sinc}^2(v)\,\dd v=\pi$.

## Recover energy without assuming an integrable spectrum {#plancherel}

First take $f\in L^1\cap L^2$ on $\R$. A useful fact is that translations are continuous in $L^2$. For an interval indicator the squared norm of a translation difference is the measure of the symmetric difference, at most $2\abs u$ for shift $u$. Approximate $f$ in $L^2$ by finite interval steps, truncating the spatial tails before the argument from Module 4. Since translation preserves the norm, the two approximation errors total at most twice the original error. This proves $\norm{f(\cdot-u)-f}_2\to0$.

Use Cauchy–Schwarz against the probability density $g_1(v)$ inside the convolution, then integrate by Tonelli. We obtain
$$
\norm{I_s-f}_2^2
\le\int_\R g_1(v)\norm{f(\cdot-sv)-f}_2^2\,\dd v\to0.
$$
The squared norm inside is at most $4\norm f_2^2$, so dominated convergence applies.

::: theorem Plancherel's identity
For $f\in L^1\cap L^2$ the ordinary transform belongs to $L^2$ and satisfies
$$
\norm f_2^2=\frac1{2\pi}\norm{\widehat f}_2^2.
$$
:::

::: proof
Integrate $I_s(x)\overline{f(x)}$ in $x$. The frequency representation permits Fubini since $\widehat f$ is bounded, $f$ is integrable and the Gaussian is integrable. The inner integral over $x$ gives $\overline{\widehat f(\xi)}$, so
$$
\langle I_s,f\rangle=\frac1{2\pi}\int_\R\abs{\widehat f(\xi)}^2e^{-s^2\xi^2/2}\,\dd\xi .
$$
Along $s=1/n$ the left side tends to $\norm f_2^2$ by Cauchy–Schwarz and the norm convergence just proved. The right side increases to $(2\pi)^{-1}\norm{\widehat f}_2^2$ by monotone convergence. This also proves finiteness.
:::

For arbitrary $f\in L^2$ truncate to $f_n=f\mathbf 1_{[-n,n]}$. By Cauchy–Schwarz each $f_n$ is integrable. Plancherel makes $\widehat f_n$ a Cauchy sequence in the complete space $L^2$. Define $\widehat f$ to be its norm limit. The same identity on differences shows that every approximating sequence in $L^1\cap L^2$ gives that limit. The extension satisfies the identity by continuity. It gives an equivalence class of functions and need not be an absolutely convergent integral at any frequency.

::: compute An inverse integral with a slow tail
Estimate the triangle's central value by cutting its spectrum at $B$. Since $\operatorname{sinc}^2(\xi/2)\le4/\xi^2$ away from zero, the omitted contribution is at most $4/(\pi B)$. This bound concerns the tail only.
```python
from math import fsum, pi, sin

for cutoff in (4, 16, 64, 256):
    count = 100*cutoff
    step = cutoff/count
    grid = ((j+0.5)*step for j in range(count))
    value = step/pi * fsum((sin(x/2)/(x/2))**2 for x in grid)
    print(cutoff, f"{value:.6f}", f"{4/(pi*cutoff):.6f}")
```
```output
4 0.856122 0.318310
16 0.960626 0.079577
64 0.989912 0.019894
256 0.997523 0.004974
```
The integrand is even, so the computation uses only positive frequencies and doubles their contribution.
:::

## Exercises {#exercises}

:::: exercise A normalisation check {#ex-6-1} ★
Use inversion at zero for $e^{-a\abs x}$, $a>0$, to evaluate $\int_\R(a^2+\xi^2)^{-1}\,\dd\xi$.
::: solution
Module 5 gives the integrable transform $2a/(a^2+\xi^2)$. Inversion gives $1=(a/\pi)\int_\R(a^2+\xi^2)^{-1}\,\dd\xi$, so the integral is $\pi/a$.
```check
bpos = symbols('bpos', positive=True)
same(integrate(1/(bpos**2+x**2),(x,-oo,oo)),pi/bpos)
```
:::
::::

:::: exercise Blur twice {#ex-6-2} ★★
Show $g_s*g_t=g_{\sqrt{s^2+t^2}}$ for $s,t>0$. Explain why equality holds at every point.
::: solution nocheck
The product of the two transforms is $e^{-(s^2+t^2)\xi^2/2}$, the transform of the proposed density. All three spectra are integrable. The convolution is continuous by dominated convergence, bounding the shifted $g_s$ by its maximum against integrable $g_t$. Inversion therefore gives equality everywhere.
:::
::::

:::: exercise A bounded frequency window {#ex-6-3} ★★★
For $H\in L^2(\R)$ supported in $[-B,B]$, $B>0$, set $u(x)=(2\pi)^{-1}\int_{-B}^B H(\xi)e^{ix\xi}\,\dd\xi$. Prove $u$ is continuous and $\norm u_2^2=(2\pi)^{-1}\norm H_2^2$.
::: solution nocheck
Cauchy–Schwarz gives $\norm H_1\le\sqrt{2B}\norm H_2$. Now $u(x)=\widehat H(-x)/(2\pi)$ is continuous by Module 5. Reflection preserves the squared norm. Apply Plancherel to $H$ and divide by $(2\pi)^2$ to obtain the claim.
:::
::::

## Check yourself {#quiz}

```quiz
? What allows the exchange of integrations in the regularised inverse?
- [ ] The original pulse is continuous.
- [x] The Gaussian gives a finite double absolute integral.
- [ ] The exponential always integrates to zero.
> The absolute value of the complex phase is one. The Gaussian supplies decay.

? Which identity holds with our convention?
- [x] $\widehat{f*g}=\widehat f\,\widehat g$
- [ ] $\widehat{f*g}=2\pi\widehat f\,\widehat g$
- [ ] $\widehat{f*g}=\widehat f+\widehat g$
> Convolution here uses ordinary length on the line.

? How is the transform of an arbitrary square-integrable input defined here?
- [ ] Evaluate the integral absolutely at every frequency.
- [ ] Sum only integer frequencies.
- [x] Take a limit in the square-integrable norm.
> The identity on differences makes the limit independent of the approximation.
```
