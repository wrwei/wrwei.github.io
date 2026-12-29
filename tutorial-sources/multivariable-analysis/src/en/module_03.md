---
title: Mixed derivatives and Taylor’s theorem
part: 1
minutes: 90
needs: Modules 1–2, integration by parts and quadratic forms
lead: A linear prediction can miss an entire direction. A second-order term can expose the missing change, provided it controls directions that vary with the step.
goals:
  - Prove symmetry of continuous mixed partial derivatives
  - Obtain an integral remainder and bound it uniformly
  - Distinguish necessary curvature from a sufficient test for a strict extremum
---

## Two orders of subtraction {#mixed}

For a scalar $f\in C^2(U)$ on an open subset of $\R^n$, its gradient is a $C^1$ column field. The derivative of the gradient is the **Hessian** $H_f=(\partial_j\partial_i f)_{ij}$, where the rightmost derivative acts first. The second differential is the bilinear map $D^2f(a)[v,w]=v^\top H_f(a)w$. Higher smoothness classes $C^r$ require all partial derivatives through order $r$ to be continuous.

::: theorem Symmetry
For $f\in C^2(U)$ the Hessian is symmetric at every point of $U$.
:::
::: proof
Fix distinct indices $i,j$ and choose $h,k>0$ small enough to keep a rectangle based at $a$ inside $U$. Form the alternating corner sum
$$
\Delta=f(a+he_i+ke_j)-f(a+ke_j)-f(a+he_i)+f(a).
$$
Group the first two and last two terms. Apply the fundamental theorem along direction $i$, then along $j$, to obtain
$$
\Delta=\int_0^h\int_0^k
\partial_j\partial_i f(a+se_i+te_j)\,\dd t\,\dd s.
$$
Grouping instead by the changes along $j$ gives the reverse derivative averaged over the same rectangle after division by $hk$. Each average differs from the corresponding derivative at $a$ by at most the largest deviation from its value at $a$ anywhere on the rectangle. Both deviations tend to zero by continuity. The common quotient $\Delta/(hk)$ therefore has both mixed derivatives as limits, proving equality.
:::

Existence only at the base point is weaker. Set $f(0,0)=0$ and $f(x,y)=xy(x^2-y^2)/(x^2+y^2)$ elsewhere. Directly from one-variable differences along each axis, $\partial_y f(x,0)=x$ and $\partial_x f(0,y)=-y$, including the origin. Therefore $\partial_x\partial_y f(0,0)=1$ and $\partial_y\partial_x f(0,0)=-1$. The corner quotient is $(h^2-k^2)/(h^2+k^2)$, which depends on the aspect ratio even on tiny rectangles.

## Taylor’s theorem along every segment {#taylor}

Take $[a,a+h]\subset U$ and $g(t)=f(a+th)$. Twice applying the chain rule gives $g'(t)=\nabla f(a+th)^\top h$ and $g''(t)=h^\top H_f(a+th)h$. Integration by parts gives
$$
g(1)-g(0)-g'(0)=\int_0^1(1-t)g''(t)\,\dd t .
$$
Separate out the Hessian at $a$ to obtain
$$
f(a+h)=f(a)+\nabla f(a)^\top h+\tfrac12 h^\top H_f(a)h+R(h),
$$
$$
\abs{R(h)}\le\tfrac12\norm h^2
\sup_{0\le t\le1}\norm{H_f(a+th)-H_f(a)} .
$$
The supremum tends to zero by continuity at $a$. Thus $R(h)=o(\norm h^2)$ even when the direction changes with $\norm h$. If $H_f$ is Lipschitz with constant $L$ on the segment, bound the matrix difference **inside** the integral by $Lt\norm h$. Since $\int_0^1t(1-t)\,\dd t=1/6$, this gives $\abs{R(h)}\le L\norm h^3/6$.

The same argument for $f\in C^r$, $r\ge1$, uses repeated integration by parts on the segment. With $g$ as above,
$$
g(1)=\sum_{j=0}^{r-1}\frac{g^{(j)}(0)}{j!}
+\int_0^1\frac{(1-t)^{r-1}}{(r-1)!}g^{(r)}(t)\,\dd t .
$$
The base case is the fundamental theorem. Integrate the last term by parts using the primitive $-(1-t)^r/r!$ of its weight to pass from order $r$ to $r+1$ when the extra derivative exists and is continuous. Each differentiation of $f(a+th)$ applies $\sum_i h_i\partial_i$, so the quadratic cross term in two variables is $f_{xy}h_1h_2$, with no extra half.

::: compute Is the error cubic?
Take $f(x,y)=e^x\cos y$ at the origin. Its quadratic approximation is $1+x+(x^2-y^2)/2$. Along $(x,y)=(t,2t)$ the cubic term is $t^3/6-2t^3=-11t^3/6$. Print the error after each approximation divided by its predicted leading power.
```python
from math import exp, cos

for j in (2, 4, 6, 8, 10):
    t = 2.0**(-j)
    value = exp(t)*cos(2*t)
    linear = 1+t
    quadratic = linear-1.5*t*t
    print(f"{t:.7f} {(value-linear)/t**2:.6f} {(value-quadratic)/t**3:.6f}")
```
```output
0.2500000 -1.970587 -1.882348
0.0625000 -1.615637 -1.850188
0.0156250 -1.528716 -1.837807
0.0039062 -1.507166 -1.834467
0.0009766 -1.501791 -1.833618
```
The last two columns approach $-3/2$ and $-11/6$. Along a direction where the cubic coefficient is zero this experiment would miss it. At very small steps subtraction of nearly equal floating-point numbers also obscures the limit.
:::

## Why positive curvature suffices {#extrema}

At an interior local minimum of a $C^2$ function, every line through $a$ has a local minimum at zero in its line parameter. Its first derivative vanishes and its second derivative is nonnegative. Thus $\nabla f(a)=0$ and $v^\top H_f(a)v\ge0$ for all $v$.

Conversely suppose the gradient vanishes and the Hessian is positive definite. The continuous function $v\mapsto v^\top H_f(a)v$ has a strictly positive minimum $\mu$ on the compact unit sphere. Choose a radius so $\abs{R(h)}\le\mu\norm h^2/4$. Then $f(a+h)-f(a)\ge\mu\norm h^2/4$ there, proving strict local minimality. This argument needs a single lower bound for all directions. A negative definite Hessian gives a strict maximum by applying the result to $-f$. Positive and negative directions at a stationary point give a saddle by testing two lines.

## Exercises {#exercises}

:::: exercise A cross term {#ex-3-1} ★
Expand $\log(1+x+2y)$ through degree two at zero. Give the Hessian and justify a cubic remainder bound locally.
::: solution
With $s=x+2y$, use $s-s^2/2+O(\abs s^3)$. The third derivative of $\log(1+s)$ is bounded on $\abs s\le1/2$, and $\abs s\le\sqrt5\norm{(x,y)}$. The Hessian is $-\left(\begin{smallmatrix}1&2\\2&4\end{smallmatrix}\right)$. The cross term is $-2xy$.
```check
same(hessian(log(1+x+2*y),(x,y)).subs({x:0,y:0}),-Matrix([[1,2],[2,4]]))
same(diff(-(x+2*y)**2/2,x,y),-2)
```
:::
::::

:::: exercise Flat quadratic direction {#ex-3-2} ★★
Classify the origin for $f_\pm(x,y)=x^2\pm y^4$. Why does the Hessian test leave both open?
::: solution nocheck
Both Hessians are $\operatorname{diag}(2,0)$ at zero. The plus sign gives a strict global minimum by nonnegativity and the unique common zero. The minus sign gives a saddle by taking the two axes. Their difference is invisible at second order.
:::
::::

:::: exercise Even all the lines can mislead {#ex-3-3} ★★★
For $f(x,y)=(y-x^2)(y-2x^2)$ show that the restriction of $f$ to every line through the origin has a strict local minimum there, although $f$ has no local minimum there on the plane.
::: solution
On $(at,bt)$ with $b\ne0$ the leading term is $b^2t^2$. For $b=0$ and $a\ne0$ the value is $2a^4t^4$. Both are positive for small nonzero $t$ on a fixed line. Yet on $y=3x^2/2$ the value is $-x^4/4$. No common radius works for all the lines.
```check
f=(y-x**2)*(y-2*x**2)
same(f.subs(y,3*x**2/2),-x**4/4)
same(f.subs(y,0),2*x**4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What forces the two mixed partials to agree in our proof?
- [ ] A single directional derivative
- [x] The same rectangle quotient tends to both values.
- [ ] A symmetric choice of coordinates
> Continuity controls each average on shrinking rectangles.

? Which factor weights the second derivative in the segment integral?
- [ ] $2t$
- [ ] $1$
- [x] $1-t$
> Integrating by parts recovers the initial slope term.

? A stationary point has positive definite Hessian and the function is $C^2$. What follows?
- [x] A strict local minimum
- [ ] A unique global minimum
- [ ] A saddle
> Compactness gives a positive lower bound for the quadratic form on the unit sphere.
```
