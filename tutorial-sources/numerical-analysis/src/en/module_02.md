---
title: Conditioning and stability
part: 1
minutes: 65
needs: Module 1 and first-order Taylor expansion
lead: An accurate input can give a poor answer for two reasons. Measure how sensitive the question is and how much error the algorithm adds.
goals:
  - Compute a scalar condition number from a derivative
  - Interpret a computed answer as the exact result for nearby data
  - Reformulate the small root of a quadratic and test the improvement
---

## How sensitive is the problem? {#conditioning}

If the measured side of a square is a little too large, the calculated area will also be too large, even with exact arithmetic. Let $f$ be differentiable at the input $x$. For a small input perturbation $\Delta x$,

$$
f(x+\Delta x)-f(x)=f'(x)\Delta x+o(|\Delta x|).
$$

The last term divided by $|\Delta x|$ tends to zero. Thus $|f'(x)|$ is the local **absolute condition number**. For $x\ne0$ and $f(x)\ne0$, divide each error by its corresponding reference value to obtain the **relative condition number**

$$
\kappa_f(x)=\left|\frac{xf'(x)}{f(x)}\right|.
$$

To first order the relative output error is $\kappa_f(x)$ times the relative input error. This is a local statement. A finite perturbation that crosses a singularity requires a separate analysis.

::: example Two measurements near one
For $f(x)=x^2$ the relative condition number is 2 for nonzero $x$. For $g(x)=x-1$ at $x=1.0001$, it is $10001$. Increasing the input by $10^{-6}$ changes the small difference $0.0001$ by 1%. No arithmetic improvement can recover an unknown input digit.
```check
p_=Rational(10001,10000)
same(x*diff(x**2,x)/x**2,2)
same(p_/(p_-1),10001)
same(Rational(1,10**6)/(p_-1),Rational(1,100))
```
:::

## Which problem did the algorithm solve? {#stability}

For an algorithm returning $\hat y$ in place of $f(x)$, the **forward error** compares $\hat y$ with $f(x)$. A **backward error** asks for a small perturbation $\Delta x$ making $\hat y=f(x+\Delta x)$. An algorithm is backward stable in a given error model if such a perturbation can be bounded at the scale of roundoff, allowing for problem size.

For example, suppose $\hat y$ approximates $\sqrt x$ for $x>0$ and $\hat y\ge0$. It is exactly the square root of $\hat y^2$. Therefore the relative backward error is $|\hat y^2-x|/x$. Since the relative condition number is $1/2$, a small relative backward error should give roughly half as much relative forward error. This combines a property of the algorithm with a property of the problem.

::: example A square-root estimate
Take $x=2$ and $\hat y=1.414$. The nearby input $\hat y^2=1.999396$ differs from 2 by a relative $0.000302$. The relative forward error is about $0.000151$, agreeing with the first-order prediction.
```check
est_=Rational(1414,1000)
same(est_**2,Rational(1999396,1000000))
rounds((2-est_**2)/2,"0.000302")
rounds(1-est_/sqrt(2),"0.000151")
```
:::

## A well-conditioned root and an unstable formula {#quadratic}

Consider $x^2+Bx-1=0$ for $B>0$. Let $x(B)$ denote the positive root. Implicit differentiation gives $(2x+B)x'+x=0$. The relative condition number with respect to $B$ is $B/(2x+B)<1$. The mathematical problem is quite insensitive to small relative errors in $B$.

Yet the quadratic formula subtracts numbers close to one another for large $B$. Rationalising as in [Module 1](module_01_EN.html#cancellation) gives an alternative.

$$
x=\frac{\sqrt{B^2+4}-B}{2}
=\frac{2}{\sqrt{B^2+4}+B}.
$$

The rightmost expression adds two positive quantities. When the intermediate quantities stay in the normal range, it avoids amplification from the subtraction. For very large $B$, even forming $B^2$ can overflow. Scaled evaluation using $x=(2/B)/(\sqrt{1+(2/B)^2}+1)$ then helps.

::: compute Compare the two formulas
After the input and both answers, print the magnitude of the polynomial at the first answer. The two formulas disagree long before the first one returns zero.
```python
from math import sqrt

for b in (10., 1e4, 1e8, 1e12):
    d = sqrt(b*b+4)
    first = (d-b)/2
    second = 2/(d+b)
    residual = abs(first*(first+b)-1)
    print(f"{b:.0e} {first:.8g} {second:.8g} {residual:.2g}")
```
```output
1e+01 0.099019514 0.099019514 3.4e-15
1e+04 9.9999999e-05 9.9999999e-05 2.9e-09
1e+08 7.4505806e-09 1e-08 0.25
1e+12 0 1e-12 1
```
:::

A **residual** measures how well an answer satisfies the original equation. Here $r=\hat x^2+B\hat x-1$. When $\hat x>0$, a change $\Delta B=-r/\hat x$ makes the candidate a root. If $\hat x=0$, no finite change to $B$ will do. A small residual needs to be interpreted in the units and scale of the equation.

## Predict the loss of a positive root {#scale}

A positive root must satisfy $Bx=1-x^2$. For large $B$ the root approaches zero, so plot $Bx$ instead of $x$. The scaled value should approach 1 from below. This makes it easy to distinguish a tiny correct answer from a lost answer.

::: widget name=root-loss
Set $B=3\cdot2^k$. In binary32, compare $k=10,11,12$. In binary64 try $k=24,25,26$. Find a binary32 result that violates $Bx<1$ before the subtraction gives zero. Each displayed curve uses the indicated precision for the elementary operations, with results scaled by $B$ for display.
:::

Where should trouble begin? The exact gap $\sqrt{B^2+4}-B$ is about $2/B$. A relative error at the scale of unit roundoff $u$ in the square root is an absolute uncertainty of order $uB$. These sizes become comparable around $B\approx\sqrt{2/u}$. The precise cutoff depends on the locations of the neighbouring floats and on the earlier addition of 4.

For binary32 with $k=11$, $B=6144$. The gap between adjacent floats there is $2^{-11}$. The rounded square root lies one gap above $B$, giving $Bx=6144\cdot2^{-12}=1.5$. At $k=12$ the spacing doubles and the true gap roughly halves. Now the square root rounds to $B$ itself. The change in conditioning across these two examples is negligible.
```check
import struct
def single_(v_):
    return struct.unpack('f',struct.pack('f',v_))[0]
for j_,sc_ in [(10,1.125),(11,1.5),(12,0)]:
    B_=3*2**j_
    S_=single_(float(single_(B_**2+4))**0.5)
    same(B_*(S_-B_)/2,sc_)
```

## Exercises {#exercises}

:::: exercise A power law {#ex-2-1} ★
Find the relative condition number of $f(x)=x^{-3}$ for $x>0$.
::: solution
Differentiate to get $-3x^{-4}$. Then $xf'(x)/f(x)=-3$, so the relative condition number is 3.
```check
same(x*diff(x**-3,x)/x**-3,-3)
```
:::
::::

:::: exercise A sign restriction {#ex-2-2} ★★
For $x=4$ a routine returns $\hat y=-2$ for the principal square root. What goes wrong with checking only $\hat y^2-x$?
::: solution
The residual vanishes, yet the forward error is 4. Squaring discarded the required nonnegative sign. No nonnegative real input has principal square root $-2$.
```check
same((-2)**2-4,0)
same(abs(-2-sqrt(4)),4)
```
:::
::::

:::: exercise A coefficient correction {#ex-2-3} ★★★
For $B=10$ take $\hat x=0.1$ in the quadratic. Find the relative backward error when only $B$ may change.
::: solution
The residual is $0.01+1-1=0.01$. Then $\Delta B=-0.01/0.1=-0.1$, so the corrected coefficient is $9.9$ and the relative error is $0.1/10=0.01$.
```check
same(Rational(1,10)**2+Rational(99,10)*Rational(1,10)-1,0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which quantity describes a problem before choosing any algorithm?
- [ ] Number of arithmetic operations
- [x] Condition number
- [ ] Rounding history
> The condition number describes the input-output relationship.

? What does a small backward error establish?
- [x] The computed answer solves a nearby problem.
- [ ] The original problem is well conditioned.
- [ ] The forward error must be zero.
> Conditioning governs how the nearby solution can differ.

? What damages the first quadratic formula for large $B$?
- [ ] A large condition number for this root
- [ ] Multiplication by two
- [x] Subtraction of two close quantities
> Rounding the square root can remove digits needed after subtraction.
```
