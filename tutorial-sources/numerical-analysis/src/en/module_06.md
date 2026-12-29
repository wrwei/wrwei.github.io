---
title: Differentiation and quadrature
part: 3
minutes: 80
needs: Module 5, Taylor expansion and integration
lead: Estimate a slope and an area using sampled values. Discover why refining a grid improves one calculation long after it begins to harm the other.
goals:
  - Derive first- and second-order finite differences
  - Balance approximation error against uncertainty in sampled values
  - Construct composite trapezoidal and Simpson rules and estimate their errors
---

## Derivatives from neighbouring samples {#differences}

Suppose a differentiable function is available only through evaluations. For a step $h>0$ compare the forward and central differences

$$
D_h^+ f(x)=\frac{f(x+h)-f(x)}{h},\qquad
D_h^0 f(x)=\frac{f(x+h)-f(x-h)}{2h}.
$$

For $f$ twice continuously differentiable on $[x,x+h]$, Taylor's theorem gives $f(x+h)=f(x)+hf'(x)+h^2 f''(\xi)/2$. Thus if $|f''|\le M_2$ on the interval, the forward error is at most $M_2h/2$. To analyse the central difference assume a continuous third derivative bounded in magnitude by $M_3$ on $[x-h,x+h]$. Expand both neighbours through the quadratic term. The constants and quadratic terms cancel when subtracting. The two cubic remainders have magnitude at most $M_3 h^3/6$ each. Dividing their sum of magnitudes by $2h$ gives

$$
|D_h^0 f(x)-f'(x)|\le M_3h^2/6 .
$$

These are **truncation errors**, present even in exact arithmetic. Now suppose each function evaluation has an unknown absolute error no greater than $\eta$. The two errors can have opposite signs. The resulting additional error in the central difference is at most $2\eta/(2h)=\eta/h$, ignoring further arithmetic rounding.

::: example Choose a scale
Minimise $B(h)=M_3h^2/6+\eta/h$ for positive $M_3,\eta$. Its derivative vanishes at $h=(3\eta/M_3)^{1/3}$ and its second derivative is positive. For $M_3=3,\eta=10^{-12}$ choose $h=10^{-4}$ if the derivative bound applies on the required interval. Then $B=1.5\times10^{-8}$.
```check
B_=h**2/2+Rational(1,10**12)/h
same(diff(B_,h).subs(h,Rational(1,10**4)),0)
same(B_.subs(h,Rational(1,10**4)),Rational(15,10**9))
```
:::

::: compute When a smaller step costs accuracy
Differentiate $e^x$ at zero. The exact derivative is 1. The last few digits depend on the system mathematics library.
```python
from math import exp

for h in (1e-2, 1e-4, 1e-6, 1e-8, 1e-10):
    slope = (exp(h) - exp(-h))/(2*h)
    print(h, f"{abs(slope-1):.1e}")
```
```output
0.01 1.7e-05
0.0001 1.7e-09
1e-06 2.7e-11
1e-08 6.1e-09
1e-10 8.3e-08
```
:::

## Integrate an interpolating line {#quadrature}

**Quadrature** approximates an integral by a weighted sum of observations. Divide $[a,b]$ into $n$ equal panels of width $h=(b-a)/n$, with $f_j=f(a+jh)$. On one panel the area under the line through adjacent values is $h(f_j+f_{j+1})/2$. Adding gives the composite trapezoidal rule

$$
T_n=h\left(\tfrac12 f_0+\sum_{j=1}^{n-1} f_j+\tfrac12 f_n\right).
$$

By the [linear interpolation remainder](module_05_EN.html#remainder), at distance $s$ from the left edge the absolute interpolation error is at most $M_2s(h-s)/2$ for a twice continuously differentiable function with $|f''|\le M_2$. Integrate from 0 to $h$ and add all panels.

$$
\left|\int_a^b f(x)\,dx-T_n\right|
\le\frac{nM_2h^3}{12}=\frac{(b-a)M_2h^2}{12}.
$$

All trapezoid weights are positive and sum to $b-a$. Sample perturbations bounded by $\eta$ therefore contribute at most $(b-a)\eta$, independently of the panel count. This explains why integration responds more gently than differentiation to noisy data. Arithmetic roundoff in summation is a separate issue.

## Use a quadratic on each pair of panels {#simpson}

On three consecutive nodes, integrate their quadratic interpolant over the two panels. In coordinates $-h,0,h$ the three basis integrals are $h/3,4h/3,h/3$. Symmetry also integrates a centred cubic exactly. For even $n$ this gives **Simpson's rule**

$$
S_n=\frac h3\left(f_0+4f_1+2f_2+4f_3+\cdots+4f_{n-1}+f_n\right)
$$

with weight 1 at both endpoints. The interior weights alternate 4 and 2, starting and ending at 4. If $f$ has four continuous derivatives with $|f^{(4)}|\le M_4$, Taylor expansion around each pair's midpoint leaves a remainder at most $M_4h^4/24$ in magnitude. Integrating and applying the quadrature weights separately to this remainder gives a total bound $(b-a)M_4h^4/12$. This simple bound establishes fourth order. Sharper constants are possible.

::: compute Check the rates by halving the panel width
Integrate $e^x$ over $[0,1]$. Each row gives the interval count, trapezoidal error and Simpson error. Compare successive rows with factors of 4 and 16.
```python
from math import exp

for n in (4, 8, 16, 32):
    h = 1/n
    y = [exp(j*h) for j in range(n+1)]
    T = h*(sum(y[1:-1]) + (y[0]+y[-1])/2)
    S = h/3*(y[0]+y[-1]+4*sum(y[1:-1:2])+2*sum(y[2:-1:2]))
    print(n, f"{abs(T-(exp(1)-1)):.4e}", f"{abs(S-(exp(1)-1)):.4e}")
```
```output
4 8.9401e-03 3.7013e-05
8 2.2368e-03 2.3262e-06
16 5.5930e-04 1.4559e-07
32 1.3983e-04 9.1027e-09
```
:::

### A sharper bound for Simpson's rule {#hermite}

::: widget name=panel-errors
For $x^2$ on $[0,1]$, compare the trapezoidal errors at $n=4$ and $n=8$ with $1/(6n^2)$. Then try $x^4$. Which interpolating curve stays above the target between all nodes? Which crosses it inside a panel pair?
:::

The trapezoidal bound is attained by $x^2$, whose second derivative is constant. Simpson's rule is exact for it. For $x^4$, the quadratic interpolation errors change sign, so bounding every error in absolute value before integrating gives away some cancellation. A different interpolant exposes it.

On $[-h,h]$, let $H$ be the cubic of degree at most three matching the three function values and the derivative at zero. To construct it, add a multiple of $s(s^2-h^2)$ to the quadratic interpolant. This leaves all three values intact and adjusts the slope at zero, since the added polynomial has derivative $-h^2$ there. Simpson's rule integrates $H$ exactly and uses only the same three values.

For $s$ away from the nodes, subtract $Cz^2(z^2-h^2)$ from $f(z)-H(z)$ with $C$ chosen to give an extra zero at $z=s$. The difference now has five zeros counting zero twice. The first derivative vanishes between consecutive distinct zeros and also at zero. Applying Rolle's theorem three more times produces a zero of the fourth derivative. Therefore $C=f^{(4)}(\xi)/24$. This gives the following bound on one pair.

$$
\left|\int_{-h}^h(f-H)\,ds\right|
\le\frac{M_4}{24}\int_{-h}^h s^2(h^2-s^2)\,ds
=\frac{M_4h^5}{90}.
$$

Translate each pair to its own midpoint and add $(b-a)/(2h)$ such bounds. The result is $(b-a)M_4h^4/180$. The quartic $x^4$ attains it because the fourth derivative is constant and the cubic remainder has one sign. On $[0,1]$, $S_n-1/5=2/(15n^4)$.
```check
same(integrate(x**2*(h**2-x**2)/24,(x,-h,h)),h**5/90)
same((0+4*Rational(1,16)+1)/6-Rational(1,5),Rational(2,15*2**4))
```

## Exercises {#exercises}

:::: exercise A central difference {#ex-6-1} ★
For $f(x)=x^3$, compute $D_h^0f(x)$ exactly and compare its error with the bound.
::: solution
Expand the two cubes. Dividing their difference by $2h$ gives $3x^2+h^2$. Since $f'''=6$, the error equals $6h^2/6=h^2$.
```check
same(((x+h)**3-(x-h)**3)/(2*h),3*x**2+h**2)
```
:::
::::

:::: exercise Integrate a parabola {#ex-6-2} ★★
Use two equal panels on $[0,1]$ for $f(x)=x^2$. Find both quadrature estimates.
::: solution
The values are $0,1/4,1$. The trapezoid rule gives $3/8$ and Simpson gives $(0+4/4+1)/6=1/3$. The latter is exact. The trapezoidal error is $1/24$.
```check
same((Rational(1,4)+Rational(1,2))/2,Rational(3,8))
same(Rational(3,8)-integrate(x**2,(x,0,1)),Rational(1,24))
```
:::
::::

:::: exercise Cancel the leading error {#ex-6-3} ★★★
Suppose $D_h=f'(x)+Ch^2+O(h^4)$ as $h\to0$. Combine $D_h$ and $D_{h/2}$ to cancel the $h^2$ term.
::: solution
The half-step term is $Ch^2/4$. Use $(4D_{h/2}-D_h)/3$, which leaves $f'(x)+O(h^4)$. This extrapolation relies on the stated expansion and can still amplify rounding error.
```check
same((4*(a+c*(h/2)**2)-(a+c*h**2))/3,a)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which term in the error bound grows when a differentiation step shrinks?
- [ ] $M_3h^2/6$
- [x] $\eta/h$ for fixed positive $\eta$
- [ ] $M_2h/2$
> The difference divides sample errors by a small step.

? What condition does the composite Simpson rule here impose?
- [x] An even number of panels
- [ ] An even number of nodes
- [ ] A quadratic integrand only
> Each quadratic fit uses a pair of panels.

? For smooth data and negligible roundoff, what factor should the leading fourth-order error fall by when $h$ halves?
- [ ] 2
- [ ] 4
- [x] 16
> The leading term scales as $h^4$.
```
