---
title: Mollifiers and approximation
part: 2
minutes: 85
needs: Modules 1–2, Fubini and dominated convergence
lead: Turn a distribution into smooth local readings. For an ordinary density we can say exactly which errors tend to zero as the sensor shrinks.
goals:
  - Smooth a distribution away from the boundary
  - Prove approximation in finite integral norms
  - Recover locally integrable functions up to null sets
---

## Slide a smooth window {#mollifier}

Normalise the radial bump from Module 1 to obtain an even nonnegative test $\rho$ supported in the closed unit ball of $\R^d$, with integral one. For $\varepsilon>0$ define the **mollifier**
$$
\rho_\varepsilon(z)=\varepsilon^{-d}\rho(z/\varepsilon).
$$
The power compensates for the volume change. For $x\in\Omega$ at distance greater than $\varepsilon$ from the complement of $\Omega$, put
$$
T_\varepsilon(x)=\langle T,\rho_\varepsilon(x-\cdot)\rangle .
$$
For a density this is convolution $f*\rho_\varepsilon$. For $\delta_c$ the reading is the bump $\rho_\varepsilon(x-c)$. Near the boundary the window may extend outside $\Omega$. Values there would require a choice of extension.

::: theorem Differentiation commutes with smoothing
The reading is smooth wherever the window fits strictly inside the domain, and $\partial_iT_\varepsilon=(\partial_i T)_\varepsilon$ there.
:::

::: proof
For $x$ in a small closed ball about a permitted centre all translated tests have support in a common compact subset of $\Omega$. The difference quotient in $x_i$ of $\rho_\varepsilon(x-y)$ tends uniformly in $y$ to its $x_i$ derivative. The same holds after each of the finitely many $y$ derivatives needed in the distribution estimate, by Taylor's theorem on a compact set. Thus differentiation passes through the brackets. Since $\partial_{x_i}\rho_\varepsilon(x-y)=-\partial_{y_i}\rho_\varepsilon(x-y)$, the result is the smoothed derivative. Applying the same reasoning repeatedly gives smoothness.
:::

Fix a test $\phi$ and take $\varepsilon$ small enough to fit all windows centred in its support. Evenness gives
$$
\int T_\varepsilon(x)\phi(x)\,\dd x
=\langle T,\phi*\rho_\varepsilon\rangle .
$$
To justify this exchange approximate the integral of $\phi(x)\rho_\varepsilon(x-y)$ in $x$ by Riemann sums over a box containing the support, omitting zero summands. These sums and each needed $y$ derivative converge uniformly by uniform continuity on a compact box. They are supported in a common compact neighbourhood inside $\Omega$. Apply the distribution estimate to pass to the limit.

For any test derivative $g=D^\alpha\phi$ the change caused by averaging is bounded by $\sup_{x,\abs z\le\varepsilon}\abs{g(x-z)-g(x)}\to0$. All supports remain in one compact neighbourhood for small radii. Hence the displayed readings converge to $\langle T,\phi\rangle$. This argument works on each fixed compact region even though the permitted centres depend on $\varepsilon$.

## What changes for a density? {#lp}

Suppose $f\in L^p(\R^d)$ with $1\le p<\infty$. Translations satisfy $\norm{f(\cdot-h)-f}_p\to0$ as $h\to0$. For an indicator of a bounded box, the $p$th power of the norm is the volume of the symmetric difference with a translated box. Only thin slabs near the faces contribute. Finite linear combinations follow by the triangle inequality.

Such combinations are dense. Discard the spatial tails and large values using integrability of $\abs f^p$. Round the remaining bounded values on the finite box to a fine grid. Each resulting level set inside the box can be covered by countably many open boxes of total volume arbitrarily close to its measure by the definition of Lebesgue outer measure. Retaining a finite union drops arbitrarily little volume. Its indicator is a finite combination of box indicators by inclusion and exclusion. Since translation preserves norms, using such an approximation $s$ costs at most $2\norm{f-s}_p$ in the translation estimate.

Use a Borel representative of $f$ so that $(x,z)\mapsto f(x-\varepsilon z)$ is jointly measurable. To construct one, choose the box approximations above with $\sum_n\norm{s_n-f}_p^p<\infty$. Tonelli gives $\sum_n\abs{s_n(x)-f(x)}^p<\infty$ almost everywhere. The limit of the $s_n$, set to zero where no finite limit exists, is Borel and agrees with $f$ almost everywhere.

For the probability weight $\rho(z)\,\dd z$, convexity of $\abs{\cdot}^p$ gives Jensen's inequality. Integrate it in $x$ and use Tonelli to obtain
$$
\norm{f*\rho_\varepsilon-f}_p^p
\le\int\rho(z)\norm{f(\cdot-\varepsilon z)-f}_p^p\,\dd z\to0.
$$
The bound $(2\norm f_p)^p\rho(z)$ permits dominated convergence. For locally $L^p$ data on $\Omega$, fix a compact $K$ and cut off $f$ outside a slightly larger compact neighbourhood inside $\Omega$. Extend by zero. On $K$ small windows give the original readings, proving convergence in $L^p(K)$.

## When do all readings determine a function? {#unique}

If locally integrable $f,g$ define the same distribution, then $(f-g)*\rho_\varepsilon=0$ wherever defined. Take the local $L^1$ limit to obtain $f=g$ almost everywhere on each compact subset. Countably many closed balls inside the domain cover it, so equality holds almost everywhere throughout. This proves uniqueness of a density whenever a distribution has one.

::: compute Watch the transition layer
For the step $H_0$, the smoothed value at $\varepsilon t$ is $\int_{-1}^t\rho(z)\,\dd z$ for $\abs t\le1$. Midpoint bins approximate that cumulative integral. Print the radius, midpoint value, integrated absolute error and root integrated squared error over the whole line. Only the transition layer contributes.
```python
from math import exp, fsum, sqrt

m = 4000
z = [-1+(2*i+1)/m for i in range(m)]
w = [exp(-1/(1-t*t)) for t in z]
total, acc, errors = fsum(w), 0, []
for t, a in zip(z, w):
    errors.append(abs((acc+a/2)/total - int(t > 0)))
    acc += a
for eps in (1, 0.5, 0.25, 0.125):
    dx = 2*eps/m
    print(eps, *(f"{x:.6f}" for x in
          (fsum(w[:m//2])/total, dx*fsum(errors),
           sqrt(dx*fsum(a*a for a in errors)))))
```
```output
1 0.500000 0.334454 0.325143
0.5 0.500000 0.167227 0.229911
0.25 0.500000 0.083614 0.162572
0.125 0.500000 0.041807 0.114955
```
The centre stays at one half. On each side the monotone transition stays within one half of the target, and continuity gives errors arbitrarily close to one half on intervals of positive length. The essential supremum error is therefore exactly one half for every radius. In contrast the substitution $x=\varepsilon t$ shows that the $L^p$ error equals $\varepsilon^{1/p}$ times the error at unit radius for every $1\le p<\infty$. The step itself is only locally integrable on the line, but the error is compactly supported.
:::

## Exercises {#exercises}

:::: exercise Quadratic readings {#ex-3-1} ★
For $f(x)=x^2$ on $\R$, compute $f*\rho_\varepsilon$ using the second moment $\mu_2=\int z^2\rho(z)\,\dd z$.
::: solution
Expand $(x-\varepsilon z)^2$. The odd term integrates to zero, leaving $x^2+\varepsilon^2\mu_2$.
```check
same(((x-t*z)**2+(x+t*z)**2)/2,x**2+t**2*z**2)
```
:::
::::

:::: exercise A shrinking derivative {#ex-3-2} ★★
On the line find $\norm{\rho_\varepsilon'}_1$. Does it stay bounded as the smoothed point mass concentrates?
::: solution nocheck
The derivative is $\varepsilon^{-2}\rho'(x/\varepsilon)$. Substitution gives $\varepsilon^{-1}\norm{\rho'}_1$, unbounded since a unit bump is nonconstant. Distributional convergence still holds by Module 2.
:::
::::

:::: exercise Dense tests {#ex-3-3} ★★★
Prove $C_c^\infty(0,1)$ dense in $L^p(0,1)$ for $1\le p<\infty$. Why cut off before smoothing?
::: solution nocheck
Restrict to $[h,1-h]$ and set the rest to zero on the line. The discarded norm tends to zero by dominated convergence. For each fixed $h$ smooth with $\varepsilon<h/2$ small enough to meet the remaining error budget. The resulting support stays inside $(0,1)$. Smoothing a zero extension alone can spread nonzero values up to the endpoints.
:::
::::

## Check yourself {#quiz}

```quiz
? Why use the factor $\varepsilon^{-d}$?
- [ ] To preserve the peak
- [x] To preserve the integral
- [ ] To preserve the radius
> Volume scales by the inverse factor.

? How does smoothing interact with differentiation inside the domain?
- [ ] It annihilates all derivatives.
- [ ] It reverses the derivative sign.
- [x] The two operations commute where the window fits.
> The two minus signs cancel.

? What does equality of two regular distributions imply about their densities?
- [x] Equality almost everywhere
- [ ] Equality at every point
- [ ] Continuity
> Smoothing recovers the densities in local integral norm.
```
