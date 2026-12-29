---
title: Exterior differentiation
part: 2
minutes: 90
needs: Differential forms, pullbacks and mixed partial derivatives
lead: An angle can be chosen smoothly near any nonzero point in the plane. Its differential fits together across all the local choices. Can a single real function have that differential everywhere?
goals:
  - Define the exterior derivative and verify the sign in its product rule
  - Prove that exterior differentiation commutes with pullback
  - Construct a potential on a star-shaped region and detect a global obstruction
---

## Differentiate the coefficients first {#definition}

On an open set in $\mathbb R^m$, abbreviate a coordinate wedge $dx^{i_1}\wedge\cdots\wedge dx^{i_k}$ to $dx^I$ for increasing indices $I$. Each smooth $k$-form is a unique sum $\omega=\sum_I a_I\,dx^I$. Define its **exterior derivative** by

$$
d\omega=\sum_I da_I\wedge dx^I,\qquad
da_I=\sum_j\partial_j a_I\,dx^j.
$$

Thus $d$ raises degree by one and agrees with the usual differential on functions. The new differential goes on the **left**. For $\omega=P\,dx+Q\,dy$ the $dy\wedge dx$ term must be reordered, giving

$$
d\omega=(Q_x-P_y)\,dx\wedge dy.
$$

Two identities explain the rest of the calculus. First $d^2=0$. On a single term the result of applying $d$ twice contains

$$
(\partial_i\partial_j a_I)\,dx^i\wedge dx^j\wedge dx^I.
$$

Terms with $i=j$ vanish, and the terms with exchanged indices cancel by symmetry of mixed partials and antisymmetry of the wedge. Second, when $\alpha$ has degree $k$ we have the graded product rule

$$
d(\alpha\wedge\beta)=d\alpha\wedge\beta+(-1)^k\alpha\wedge d\beta.
$$

Indeed, for $\alpha=a\,dx^I$ and $\beta=b\,dx^J$ the derivative of $ab$ gives two terms. Moving $db$ across the $k$ factors in $dx^I$ requires $k$ swaps. Linearity gives the result for sums.

## Why the definition works on a manifold {#natural}

::: theorem Naturality
For a smooth map $F$ of Euclidean open sets and any smooth form on the target,

$$
d(F^*\omega)=F^*(d\omega).
$$
:::
::: proof
Work on a term $a\,dy^{i_1}\wedge\cdots\wedge dy^{i_k}$. By [pullback](module_05_EN.html#pullback), the coefficient becomes $a\circ F$ and each factor becomes $dF^{i_j}$. Differentiate by the product rule. Every term differentiating a factor vanishes because $d^2F^{i_j}=0$. The surviving factor $d(a\circ F)$ equals $F^*(da)$ by the chain rule. This gives exactly the pullback of the exterior derivative.
:::

Applying this theorem to chart transitions shows that the coordinate definitions agree on overlaps. This defines $d$ globally on smooth manifolds. Applying the same calculation in charts gives naturality for smooth maps of manifolds.

## Closed and exact {#potential}

A form is **closed** if $d\omega=0$ and **exact** if $\omega=d\eta$ for a globally defined form of degree one less. Exact forms are closed. For one-forms on a star-shaped open set the converse holds.

Suppose $U$ is star-shaped about zero, meaning every segment from zero to $x\in U$ lies in $U$. For a closed one-form $\alpha=\sum_i a_i\,dx^i$ define

$$
f(x)=\int_0^1\sum_i x^i a_i(tx)\,dt.
$$

Closedness says $\partial_j a_i=\partial_i a_j$. Differentiate under the integral, valid by smoothness on the compact parameter interval locally in $x$. The resulting integrand for $\partial_j f$ is

$$
\begin{aligned}
a_j(tx)+t\sum_i x^i\partial_j a_i(tx)
&=\frac{d}{dt}\bigl(t a_j(tx)\bigr).
\end{aligned}
$$

Integration gives $\partial_j f=a_j(x)$, proving $df=\alpha$. Translation gives the same result for any star centre. Each point on a manifold has a chart that can be shrunk to a coordinate ball. Thus every closed one-form is locally exact.

## A hole prevents a global potential {#angle}

On the punctured plane, write $r^2=x^2+y^2$ and consider the angular form

$$
\alpha=\frac{-y\,dx+x\,dy}{x^2+y^2}.
$$

Its coefficients satisfy $Q_x=P_y=(y^2-x^2)/r^4$, so it is closed. Substitution of polar coordinates gives $d\theta$ wherever a smooth angle is chosen. Along the unit circle $\gamma(t)=(\cos t,\sin t)$ we get $\gamma^*\alpha=dt$. Its integral from zero to $2\pi$ is $2\pi$.

If $\alpha=df$ globally, its pullback would be $d(f\circ\gamma)$ and the integral would be the difference of two identical endpoint values. This contradiction rules out a global potential. The quotient of closed one-forms by exact one-forms is the first **de Rham cohomology** group. This argument detects a nonzero class on the punctured plane without classifying every class.

::: compute Compare loops around different centres
For $\gamma(t)=(c+\cos t,\sin t)$ the angular form pulls back to a coefficient $(1+c\cos t)/(1+c^2+2c\cos t)$ times $dt$. Approximate its integral in turns. Exclude both $c=1$ and $c=-1$. The loop with $c=1$ hits the missing origin at $t=\pi$, and the loop with $c=-1$ hits it at $t=0$.
```python
from math import cos, pi

def turns(c, n):
    angles = (2*pi*(j+0.5)/n for j in range(n))
    return sum((1+c*cos(t))/(1+c*c+2*c*cos(t)) for t in angles)/n

for c in (0, 0.75, 1.1, 2):
    print(c, *(f"{abs(turns(c,n)):.6f}" for n in (16, 64, 256)))
```
```output
0 1.000000 1.000000 1.000000
0.75 0.990077 1.000000 1.000000
1.1 0.178732 0.002238 0.000000
2 0.000015 0.000000 0.000000
```
The output shows the magnitude of each estimate, since rounding can produce small values of either sign near zero. Which loop needs a finer partition? Inspect the denominator near $t=\pi$.
:::

## Exercises {#exercises}

:::: exercise Check a sign {#ex-6-1} ★
Find $d(xy\,dx+x^2\,dy)$.
::: solution
Use $Q_x-P_y=2x-x=x$. The result is $x\,dx\wedge dy$.
```check
same(diff(x**2,x)-diff(x*y,y),x)
```
:::
::::

:::: exercise Recover a potential {#ex-6-2} ★★
Find a potential on the plane for $\alpha=(2xy+1)\,dx+x^2\,dy$.
::: solution
Integrating the first coefficient in $x$ gives $f=x^2y+x+h(y)$. Differentiating in $y$ gives $x^2+h'(y)$, hence $h$ must be constant. Taking it zero gives a potential.
```check
f=x**2*y+x
same(diff(f,x),2*x*y+1)
same(diff(f,y),x**2)
```
:::
::::

:::: exercise An angular integral {#ex-6-3} ★★★
Pull the angular form back by $\gamma(t)=(3\cos(2t),-3\sin(2t))$ for $0\le t\le2\pi$. Find the integral.
::: solution
The denominator is nine and the numerator evaluated on the velocity is $-18$. Thus the form becomes $-2\,dt$ with integral $-4\pi$. The negative sign records two clockwise turns.
```check
a,b=3*cos(2*t),-3*sin(2*t)
coef=trigsimp((a*diff(b,t)-b*diff(a,t))/(a**2+b**2))
same(coef,-2)
same(integrate(coef,(t,0,2*pi)),-4*pi)
```
:::
::::

## Check yourself {#quiz}

```quiz

? What is $d(df)$ for any smooth function?
- [ ] The Hessian
- [x] Zero
- [ ] The gradient
> Symmetry of mixed partials cancels against antisymmetry of the wedge.

? Which statement holds on any smooth manifold?
- [x] Every exact form is closed
- [ ] Every closed one-form is globally exact
- [ ] All one-forms are closed
> Applying $d$ twice gives zero.

? If $\alpha$ is a one-form and $f$ a function, which formula is correct?
- [ ] $d(f\alpha)=f\,d\alpha$
- [ ] $d(f\alpha)=df\wedge\alpha-f\,d\alpha$
- [x] $d(f\alpha)=df\wedge\alpha+f\,d\alpha$
> The degree of $f$ is zero, giving a positive sign.
```
