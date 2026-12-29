---
title: Differentiating jumps
part: 1
minutes: 80
needs: Module 1 and integration by parts
lead: The derivative of a step vanishes away from its jump. A test function equal to one at the jump measures exactly the signed change in height.
goals:
  - Differentiate a distribution and justify the minus sign
  - Calculate the mass created by a jump
  - Determine all distributional primitives on an interval
---

## Transfer the differentiation {#derivative}

For $f\in C^1(\Omega)$ and a test $\phi$, the product $f\phi$ is supported away from the boundary. Extend the product by zero and integrate its $i$th derivative along each coordinate line. The endpoint values vanish. Integrating in the other variables gives
$$
\int_\Omega(\partial_i f)\phi=-\int_\Omega f\,\partial_i\phi.
$$
The right side requires only local integrability of $f$. More generally we can feed the differentiated test into any distribution.

::: definition Distributional derivative
Set $\langle\partial_i T,\phi\rangle=-\langle T,\partial_i\phi\rangle$. Iteration gives
$$
\langle D^\alpha T,\phi\rangle=(-1)^{\abs\alpha}\langle T,D^\alpha\phi\rangle .
$$
:::

Derivatives of tests are tests with no larger support. The estimate in Module 1 still works after raising $m_K$ by $\abs\alpha$. Mixed derivatives commute since they commute on smooth tests. Also $T_n\to T$ in distributions implies $\partial_iT_n\to\partial_iT$ in distributions by applying convergence to $\partial_i\phi$. No uniform control on the classical derivatives of an approximating sequence has been assumed.

## Account for every endpoint {#jump}

Write $D$ on the line and identify a locally integrable function with its regular distribution. Let $H_c(x)=\mathbf1_{\{x>c\}}$. Then
$$
\langle DH_c,\phi\rangle=-\int_c^\infty\phi'(x)\,\dd x=\phi(c),
\qquad DH_c=\delta_c .
$$
Changing the assigned value at $c$ makes no difference. The mass comes from the two one-sided limits. Suppose $f$ has finitely many breaks $c_i$ on an open interval and is $C^1$ on each piece, extending with its derivative to the breaks from each side. Write $f'_{\rm pw}$ for the derivative taken separately on the pieces. Then
$$
Df=f'_{\rm pw}+\sum_i [f]_{c_i}\delta_{c_i},
\qquad [f]_c=f(c+)-f(c-).
$$
Indeed, in $-\int f\phi'$ the left piece contributes $-f(c-)\phi(c)$ at its right endpoint, and the right piece contributes $+f(c+)\phi(c)$ at its left endpoint. The outer endpoints contribute nothing. This same balance is used across moving discontinuities in [conservation laws](../partial-differential-equations/module_02_EN.html#weak).

For $r(x)=\max(x,0)$ there is no jump in value, so $Dr=H_0$. The slope jumps by one, giving $D^2r=\delta_0$. Since $\abs x=2r-x$, its second derivative is $2\delta_0$. A corner contributes one derivative later than a jump.

## Multiplication requires care {#product}

For smooth $a$ define $\langle aT,\phi\rangle=\langle T,a\phi\rangle$. The product rule for tests and boundedness of each derivative of $a$ on compact sets give the local estimate. Since $a\partial_i\phi=\partial_i(a\phi)-(\partial_i a)\phi$,
$$
\partial_i(aT)=a\partial_iT+(\partial_i a)T.
$$
For example $x\delta_0=0$. Differentiating gives $xD\delta_0=-\delta_0$. A product like $H_0\delta_0$ has no definition by this rule. Assigning a value to $H_0(0)$ would make the result depend on a choice invisible in the original regular distribution.

## What is lost on differentiating? {#constant}

::: theorem Constants on an interval
On any open interval $I$, if $DT=0$ then $T$ is a constant regular distribution.
:::

::: proof
A test $\eta$ with integral zero has a test primitive $\Phi(x)=\int_{-\infty}^x\eta(t)\,\dd t$ after extending $\eta$ by zero. It vanishes to the left of the support and, crucially, to the right as well. For nonzero $\eta$, the support of $\Phi$ lies in the closed interval joining the outermost points of the support of $\eta$. Hence $\langle T,\eta\rangle=-\langle DT,\Phi\rangle=0$.

Fix one test $\theta$ of integral one in $I$. For arbitrary $\phi$ use $\eta=\phi-(\int_I\phi)\theta$. We obtain $\langle T,\phi\rangle=\langle T,\theta\rangle\int_I\phi$, the action of a constant.
:::

Consequently every solution of $DU=\delta_c$ on an interval containing $c$ is $H_c+C$. An interval matters here. On two disjoint intervals a separate constant is allowed on each.

::: compute Differentiate the shrinking pulse
The centred density of Module 1 has derivative $(\delta_{-h}-\delta_h)/(2h)$ when $c=0$. Apply it to a test equal to $x+x^3$ near the pulse. Compare the reading to $\langle D\delta_0,\phi\rangle=-1$.
```python
from fractions import Fraction

def sensor(x):
    return x + x**3

for n in (2, 4, 8, 16):
    h = Fraction(1, n)
    value = (sensor(-h)-sensor(h))/(2*h)
    print(h, value, abs(value+1))
```
```output
1/2 -5/4 1/4
1/4 -17/16 1/16
1/8 -65/64 1/64
1/16 -257/256 1/256
```
The order of the two point evaluations is the opposite of a central difference for the sensor.
:::

## Exercises {#exercises}

:::: exercise Two edges {#ex-2-1} ★
Find $D(x^2\mathbf1_{(1,3)})$ on the line. Test it against a function equal to $x$ near $[1,3]$.
::: solution
The result is $2x\mathbf1_{(1,3)}+\delta_1-9\delta_3$. The reading $\int_1^3 2x^2\,\dd x+1-27=-26/3$ agrees with $-\int_1^3x^2\,\dd x$.
```check
same(integrate(2*x**2,(x,1,3))+1-27,-Rational(26,3))
same(-integrate(x**2,(x,1,3)),-Rational(26,3))
```
:::
::::

:::: exercise A point derivative {#ex-2-2} ★★
Express $aD\delta_c$ in terms of $\delta_c,D\delta_c$ for smooth $a$.
::: solution nocheck
The reading is $-(a\phi)'(c)=-a'(c)\phi(c)-a(c)\phi'(c)$. Thus $aD\delta_c=a(c)D\delta_c-a'(c)\delta_c$.
:::
::::

:::: exercise All primitives of a corner source {#ex-2-3} ★★★
Find all distributions with $D^2T=2\delta_0$ on $\R$.
::: solution nocheck
Subtract $\abs x$ and write $V=T-\abs x$. The theorem makes $DV$ a constant $A$. Apply it once more to $V-Ax$ to obtain $T=\abs x+Ax+B$. Each such function works.
:::
::::

## Check yourself {#quiz}

```quiz
? What does $D\delta_c$ return?
- [ ] $\phi'(c)$
- [ ] $\phi(c)$
- [x] $-\phi'(c)$
> Transfer one derivative and change the sign.

? A function jumps from three to one. What mass appears in its derivative?
- [ ] $2$
- [x] $-2$
- [ ] $4$
> Subtract the left limit from the right limit.

? What lets a test on an interval have a compactly supported primitive there?
- [x] Its integral vanishes.
- [ ] Its peak equals one.
- [ ] The interval is bounded.
> An integral starting from zero must return to zero past the support.
```
