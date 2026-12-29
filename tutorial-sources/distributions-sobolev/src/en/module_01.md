---
title: Test functions and distributions
part: 1
minutes: 75
needs: Lebesgue integration, compact sets and partial derivatives
lead: Squeeze a fixed amount of heat into a shorter and shorter segment. A smooth sensor keeps a finite reading even as the density grows without bound.
goals:
  - Construct a smooth test function with compact support
  - Verify the local bound defining a distribution
  - Distinguish convergence against tests from convergence in norm
---

## Measure a pulse before taking its limit {#pulse}

A point source is an idealisation. Start with unit heat spread uniformly over a segment of radius $h>0$ centred at $c$ on the line. Its density is $p_h(x)=\mathbf1_{\{\abs{x-c}<h\}}/(2h)$. For every fixed $x\ne c$ the density eventually vanishes as $h\downarrow0$. Almost everywhere convergence would suggest a zero limiting density, yet every pulse carries unit mass. Where did that mass go?

Let a sensor have smooth spatial sensitivity $\phi$. The measurement is an average, and
$$
\left|\int_{\R}p_h\phi\,\dd x-\phi(c)\right|
\le\sup_{\abs{x-c}\le h}\abs{\phi(x)-\phi(c)}\longrightarrow0 .
$$
We obtain a perfectly definite rule for all these measurements. The limiting rule takes a function $\phi$ as input and returns $\phi(c)$. If we could only record the heat density $p_h$ at finitely many fixed points away from $c$, we would miss the pulse altogether.

## Localise a question {#test}

Take an open set $\Omega\subset\R^d$. A **test function** is a real smooth function with compact support inside $\Omega$. Write $\mathcal D(\Omega)=C_c^\infty(\Omega)$. Its support is the closure in $\Omega$ of the set where the function is nonzero. Each test vanishes outside some compact $K\subset\Omega$, hence near the boundary. This will remove boundary terms in integration by parts. On $(0,1)$ even the constant one fails the support condition.

There are many such functions. Put $b(s)=e^{-1/s}$ for $s>0$ and $b(s)=0$ otherwise. Each derivative on the right is a polynomial in $1/s$ times the exponential, by induction. Every such product tends to zero even after division by $s$, so all derivatives extend across zero with value zero. Consequently
$$
\psi(x)=e\,b(1-\abs x^2)
$$
is smooth, equals one at zero and vanishes outside the unit ball. Translate and rescale it to fit a closed ball inside $\Omega$. Dividing by its positive integral instead of its peak gives a smooth averaging weight.

## How much continuity is required? {#distribution}

For a multi-index $\alpha=(\alpha_1,\ldots,\alpha_d)$ of nonnegative integers, write $\abs\alpha=\sum_i\alpha_i$ and $D^\alpha=\partial_1^{\alpha_1}\cdots\partial_d^{\alpha_d}$. The index zero means the function itself.

::: definition Distribution
A **distribution** $T\in\mathcal D'(\Omega)$ is a linear functional on $\mathcal D(\Omega)$ with the following property. For every compact $K\subset\Omega$ some finite $C_K\ge0$ and integer $m_K\ge0$ satisfy
$$
\abs{\langle T,\phi\rangle}
\le C_K\max_{\abs\alpha\le m_K}\sup_K\abs{D^\alpha\phi}
$$
for all tests supported in $K$. The brackets denote evaluation of a functional.
:::

The bound ensures readings tend to zero when the tests and all their derivatives tend uniformly to zero with support in a common compact set. The constants may change when that set changes.

* If $f\in L^1_{\mathrm{loc}}(\Omega)$, meaning $\int_K\abs f<\infty$ on every compact subset, then $\langle T_f,\phi\rangle=\int_\Omega f\phi$ works with $m_K=0$ and $C_K=\int_K\abs f$. Such distributions are called **regular**.
* The **Dirac mass** $\langle\delta_c,\phi\rangle=\phi(c)$ at $c\in\Omega$ works with $m_K=0$ and $C_K=1$. A sensor returning $\partial_1\phi(c)$ needs at most one derivative in the bound.

::: proof Why a density cannot represent the point mass
If $\delta_c=T_f$ with $f$ locally integrable, test against $\phi_h(x)=\psi((x-c)/h)$. All sufficiently small supports lie in a fixed compact ball $K$ inside $\Omega$. The point reading is always one. But $\phi_h\to0$ almost everywhere and $\abs{f\phi_h}\le\abs f\mathbf1_K$. Dominated convergence forces the integral to zero, a contradiction.
:::

## A limit for every fixed sensor {#convergence}

We write $T_n\to T$ **in distributions** when $\langle T_n,\phi\rangle\to\langle T,\phi\rangle$ for every fixed test. The opening calculation gives $T_{p_h}\to\delta_c$. There can be no $L^1$ limit. Norm convergence to a density would imply distributional convergence to its regular distribution by the estimate with $\sup\abs\phi$, contradicting the proof above.

::: compute Average a smooth sensor exactly
Use a sensor equal to $1+3x+6x^2$ near $[-1,1]$ and cut off smoothly farther out. For $c=0$ and $0<h\le1$, split the average into its three terms. Print the radius, density height, reading and error divided by $h^2$.
```python
from fractions import Fraction

for n in (1, 2, 4, 8, 16):
    h = Fraction(1, n)
    def primitive(x):
        return x + 3*x*x/2 + 2*x**3
    reading = (primitive(h)-primitive(-h))/(2*h)
    print(h, 1/(2*h), reading, (reading-1)/h**2)
```
```output
1 1/2 3 2
1/2 1 3/2 2
1/4 2 9/8 2
1/8 4 33/32 2
1/16 8 129/128 2
```
The linear term cancels by symmetry. A general twice continuously differentiable sensor has error bounded by $h^2\sup_{[-h,h]}\abs{\phi''}/6$ by Taylor's theorem.
:::

## Exercises {#exercises}

:::: exercise A one-sided pulse {#ex-1-1} ★
On $(0,h)$ put density $1/h$, zero elsewhere. What is its distributional limit on $\R$? Compute the reading if $\phi(x)=1+3x+6x^2$ near zero.
::: solution
The same continuity bound gives $\delta_0$. For sufficiently small $h$ the average is $1+3h/2+2h^2$. Losing symmetry introduces a first-order error.
```check
same(integrate(1+3*x+6*x**2,(x,0,t))/t,1+3*t/2+2*t**2)
```
:::
::::

:::: exercise A smooth plateau {#ex-1-2} ★★
Using $b$ above, construct a test on $\R$ equal to one on $[-1,1]$ and zero for $\abs x\ge2$.
::: solution nocheck
The denominator in $s(t)=b(t)/(b(t)+b(1-t))$ is always positive. This smooth step is zero for $t\le0$ and one for $t\ge1$. Use $s((4-x^2)/3)$.
:::
::::

:::: exercise A source leaves the interval {#ex-1-3} ★★★
For $n\ge2$ find the distributional limit of $\delta_{1/n}$ first on $(0,1)$ and then on $\R$.
::: solution nocheck
On the open interval each fixed test vanishes near zero. Its readings eventually vanish, so the limit is zero. On the line continuity gives $\phi(1/n)\to\phi(0)$ and the limit is $\delta_0$. The domain changes the available tests.
:::
::::

## Check yourself {#quiz}

```quiz
? What is fixed when testing distributional convergence?
- [ ] The maximum density
- [x] Each test function in turn
- [ ] A common support for all the sources
> A changing test could zoom in on a shrinking pulse.

? Which bound works for a Dirac mass?
- [x] $\sup\abs\phi$
- [ ] $\inf\abs\phi$
- [ ] $\abs{\int\phi}$
> A point value never exceeds the supremum in absolute value.

? Why does a regular distribution ignore changes on a null set?
- [ ] All tests vanish there.
- [ ] The density must be continuous.
- [x] Its readings are Lebesgue integrals.
> A point mass reads its test at one specified point.
```
