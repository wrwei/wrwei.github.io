---
title: Linear systems and modes
part: 2
minutes: 75
needs: Module 3, matrix products and eigenvectors
lead: Two connected blocks exchange heat while both lose it to the room. Explain why the cooler block first warms and then cools.
goals:
  - Convert a second-order scalar equation to a first-order system
  - Separate coupled equations into independent modes
  - Recognise rotations and repeated roots in matrix exponentials
---

## The state contains enough information to continue {#state}

A mass can pass through equilibrium moving either left or right. Position alone leaves its future ambiguous. Include velocity as a second coordinate. The oscillator of [Module 3](module_03_EN.html#spring) becomes

$$
\frac{d}{dt}\begin{pmatrix}x\\v\end{pmatrix}
=\begin{pmatrix}0&1\\-\omega_0^2&-2\gamma\end{pmatrix}
\begin{pmatrix}x\\v\end{pmatrix}
+\begin{pmatrix}0\\f(t)\end{pmatrix}.
$$

The first row says $x'=v$. Substituting it into the second gives the original equation. More generally a first-order linear system can be written $\mathbf y'=A\mathbf y+\mathbf b(t)$. We take $A$ constant and first consider zero forcing.

## Directions that keep their shape {#modes}

If $A\mathbf v=\lambda\mathbf v$ with $\mathbf v\ne0$, the function $\mathbf y(t)=e^{\lambda t}\mathbf v$ solves the homogeneous system. Differentiation multiplies it by exactly the same $\lambda$ as the matrix does. Given a basis of eigenvectors, expand the initial state in that basis and evolve each coefficient independently.

Suppose two blocks of equal heat capacity each lose heat to a room at a rate equal to their excess temperature in chosen units. In addition, the blocks exchange heat at a rate proportional to their temperature difference, with unit coefficient. Write $u,v$ for the two excess temperatures. The exchange terms must cancel in their sum.

$$
u'=-u-(u-v),\qquad v'=-v+(u-v).
$$

This matrix has eigenvectors $(1,1)^\mathsf T$ and $(1,-1)^\mathsf T$ with eigenvalues $-1$ and $-3$. Add and subtract the two equations to see the same result in new coordinates.

$$
m=\frac{u+v}{2},\quad d=\frac{u-v}{2},\qquad
m'=-m,\quad d'=-3d.
$$

::: example A temporary rise
Start from $u=50,v=10$. The initial mean is 30 and the half-difference is 20. Reconstruct $u=m+d$, $v=m-d$ to obtain

$$
u(t)=30e^{-t}+20e^{-3t},\qquad
v(t)=30e^{-t}-20e^{-3t}.
$$

Initially $v'(0)=30>0$. The derivative vanishes when $e^{2t}=2$, then becomes negative. The cooler block reaches its peak at $(\log 2)/2$, although the pair loses total heat throughout.
```check
A_=Matrix([[-2,1],[1,-2]])
y_=Matrix([30*exp(-t)+20*exp(-3*t),30*exp(-t)-20*exp(-3*t)])
same(y_.diff(t),A_*y_)
same(y_.subs(t,0),Matrix([50,10]))
same(diff(y_[1],t).subs(t,0),30)
same(diff(y_[1],t).subs(t,log(2)/2),0)
```
:::

::: compute Separate the time scales
The last column gives $v/u$, the ratio of the two excess temperatures. Both approach zero, and their difference decays faster than their mean.
```python
from math import exp

for t in (0, 0.5, 1, 2):
    m = 30*exp(-t)
    d = 20*exp(-3*t)
    u, v = m+d, m-d
    print(t, round(u, 4), round(v, 4), round(v/u, 4))
```
```output
0 50.0 10.0 0.2
0.5 22.6585 13.7333 0.6061
1 12.0321 10.0406 0.8345
2 4.1096 4.0105 0.9759
```
:::

::: widget name=exchange-modes
Start with the temperatures in the example divided by ten. Watch $v$ rise and then fall. At time zero compare the initial pairs $(m,d)=(1,0)$ and $(0,1)$. Which loses its squared distance from equilibrium faster?
:::

A single block can warm up while a measure of the whole system declines. Set $E=(m^2+d^2)/2$. Differentiation gives a negative definite quadratic form,

$$
E'=mm'+dd'=-m^2-3d^2=-2E-2d^2\le-2E.
$$

At the two proposed starting points $E'$ equals $-1$ and $-3$ respectively. The squared distance in the $(m,d)$ plane is $2E$, so its rates are $-2$ and $-6$. More generally, $(e^{2t}E)'=e^{2t}(E'+2E)\le0$, so $E(t)\le E(0)e^{-2t}$ for $t\ge0$. The pure mean mode attains the bound. The pure difference mode loses its squared distance at three times that exponential rate.
```check
e_=(a**2*exp(-2*t)+b**2*exp(-6*t))/2
same(diff(e_,t)+2*e_,-2*b**2*exp(-6*t))
```

## Matrix exponentials {#exponential}

A matrix need not have a basis of eigenvectors. Its **matrix exponential** always exists, defined by the convergent series

$$
e^{At}=I+tA+\frac{t^2A^2}{2!}+\cdots .
$$

Why may we differentiate term by term? For $|t|\le T$ use a matrix norm satisfying $\|AB\|\le\|A\|\|B\|$, such as the largest absolute row sum. The term of order $j\ge1$ is bounded in norm by $(T\|A\|)^j/j!$ and its derivative by $\|A\|(T\|A\|)^{j-1}/(j-1)!$. Both numerical series converge by the exponential series. This gives uniform convergence of the original and differentiated series. The derivative is $Ae^{At}$, with $e^{A0}=I$. Hence the solution for a continuous input from time zero is

$$
\mathbf y(t)=e^{At}\mathbf y(0)+\int_0^t e^{A(t-s)}\mathbf b(s)\,ds .
$$

Differentiate the right side. The moving upper limit contributes $\mathbf b(t)$ and all remaining terms equal $A\mathbf y(t)$. For uniqueness, the difference $w$ of two solutions with the same data satisfies $(e^{-At}w)'=0$, hence $e^{-At}w=0$. Multiplication by $e^{At}$ gives $w=0$ since $(e^{At}e^{-At})'=0$ and the product starts at $I$. This is the matrix version of [the scalar forcing formula](module_02_EN.html#forcing).

::: example A matrix with only one eigenvector direction
For $A=-I+N$ where $N=\begin{pmatrix}0&1\\0&0\end{pmatrix}$, we have $N^2=0$. Since $-I$ and $N$ commute, $e^{At}=e^{-t}(I+tN)$. Starting at $(0,1)^\mathsf T$ gives $e^{-t}(t,1)^\mathsf T$. The factor of $t$ recalls the repeated-root oscillator.
```check
N_=Matrix([[0,1],[0,0]])
same(N_**2,zeros(2))
M_=exp(-t)*(eye(2)+t*N_)
same(M_.diff(t),(-eye(2)+N_)*M_)
same(M_.subs(t,0),eye(2))
```
:::

## A rotation with a changing radius {#spirals}

Let $J=\begin{pmatrix}0&-1\\1&0\end{pmatrix}$. Because $J^2=-I$, the even and odd terms in its exponential give cosine and sine. For $A=aI+bJ$,

$$
e^{At}=e^{at}\begin{pmatrix}
\cos(bt)&-\sin(bt)\\
\sin(bt)&\cos(bt)
\end{pmatrix}.
$$

The eigenvalues $a\pm ib$ tell us the radial growth rate and the magnitude of angular speed. For $b>0$ motion is anticlockwise and for $b<0$ clockwise. In either case a nonzero trajectory spirals inward when $a<0$, stays on a circle when $a=0$ and spirals outward when $a>0$. If $b=0$, there is no rotation. The state scales along its initial ray and is constant if $a$ also vanishes.

## Exercises {#exercises}

:::: exercise An equal start {#ex-4-1} ★
Find the two excess temperatures when both start at 12.
::: solution
Here $d(0)=0$ and $m(0)=12$. The exchange term stays zero. Both excess temperatures equal $12e^{-t}$.
```check
same(A_*Matrix([12,12]),Matrix([-12,-12]))
```
:::
::::

:::: exercise One full turn {#ex-4-2} ★★
For $A=-I+2J$ start at $(1,0)^\mathsf T$. When does the trajectory first complete a full turn, and what is its radius then?
::: solution
We need $2t=2\pi$, so $t=\pi$. The radius is then $e^{-\pi}$.
```check
same((exp(-t)*Matrix([cos(2*t),sin(2*t)])).subs(t,pi),Matrix([exp(-pi),0]))
```
:::
::::

:::: exercise Equal heating on both blocks {#ex-4-3} ★★★
Add 6 to both thermal equations as a constant forcing and start both blocks at ambient. Solve for the excess temperatures. What is the equilibrium?
::: solution
Equal forcing cancels from the half-difference, so $d=0$. The mean solves $m'=-m+6$ with zero initial value. Both temperatures have excess $6(1-e^{-t})$, approaching 6.
```check
p_=6*(1-exp(-t))*ones(2,1)
same(p_.diff(t),A_*p_+6*ones(2,1))
same(A_*ones(2,1)*6+6*ones(2,1),zeros(2,1))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which mode decays faster for the two blocks?
- [ ] The mean
- [x] The half-difference
- [ ] They decay at equal rates.
> The half-difference decays at rate 3 and the mean at rate 1.

? What is $e^{A0}$?
- [ ] The zero matrix
- [ ] $A$
- [x] The identity matrix
> Only the constant term remains in the defining series.

? When can we safely split $e^{(A+B)t}$ into $e^{At}e^{Bt}$ for all $t$?
- [x] When $AB=BA$
- [ ] Whenever the matrices are square
- [ ] Whenever both matrices are invertible
> Commuting matrices obey the binomial expansion used in multiplying the two series.
```
