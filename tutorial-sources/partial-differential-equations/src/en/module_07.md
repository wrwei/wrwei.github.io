---
title: Weak solutions of Poisson’s equation
part: 4
minutes: 115
needs: Integration by parts, square integrability and Hilbert space projection
lead: A point load makes a sharp corner. Learn to solve the equilibrium problem even when the second derivative is no ordinary function.
goals:
  - Derive the weak Dirichlet problem and its energy functional
  - Establish existence and uniqueness using a Hilbert space argument
  - Solve a point-load example and approximate it by piecewise linear functions
---

## Trade a derivative for a test function {#weak}

On the unit square $\Omega=(0,1)^2$ consider the equilibrium problem
$$
-\Delta u=f\quad (x,y)\in\Omega,\qquad u=0\quad (x,y)\in\partial\Omega .
$$
Here $f$ is a distributed source or load. The minus sign gives a nonnegative quadratic term in the energy. Suppose first $u$ is smooth. Multiply by a real smooth test function $v$ vanishing near the boundary and integrate by parts in both coordinates. We obtain
$$
\int_\Omega\nabla u\cdot\nabla v\,\dd A
=\int_\Omega f v\,\dd A .
$$
Only first derivatives of $u$ now appear. This is useful if the solution has a corner or the data are merely square integrable. We need a function space in which the two sides make sense and the zero boundary requirement survives limits.

## Build the energy space {#space}

A function $u\in L^2(\Omega)$ has **weak derivative** $w_j\in L^2(\Omega)$ if for every smooth test function $\varphi$ with compact support in $\Omega$,
$$
\int_\Omega u\,\partial_j\varphi\,\dd A=-\int_\Omega w_j\varphi\,\dd A .
$$
Suppose $w_j$ and $\widetilde w_j$ satisfy the same identity. Then $z=w_j-\widetilde w_j$ has zero integral against every test. Choose tests converging to $z$ in $L^2$. Cauchy–Schwarz gives $\int_\Omega z^2=0$, proving uniqueness up to null sets. Such tests exist by first cutting off a thin boundary strip, whose contribution to $\int_\Omega z^2$ tends to zero, then [smoothing inside the square](../distributions-sobolev/module_03_EN.html#lp) with a radius smaller than the width of the strip. For smooth functions with square-integrable derivatives, integration by parts recovers the usual derivative.

Let $H^1(\Omega)$ consist of square-integrable functions whose two weak derivatives are square integrable. Its squared norm is $\norm u_2^2+\norm{\nabla u}_2^2$. It is complete. Indeed an $H^1$ Cauchy sequence gives three $L^2$ limits, one for the functions and one for each derivative. Pass to the limit in the test identity by Cauchy–Schwarz to see that the latter two are the derivatives of the first.

::: definition Zero boundary space
Define $H_0^1(\Omega)$ as the closure in $H^1$ of smooth functions compactly supported inside $\Omega$. This imposes zero boundary values through approximation. Assigning zero at each boundary point of an arbitrary $L^2$ representative would have no effect on its equivalence class.
:::

For a smooth compactly supported $v$ on the square, integrate horizontally from $0$. By Cauchy–Schwarz,
$$
\abs{v(x,y)}^2=\abs{\int_0^x v_x(s,y)\,\dd s}^2
\le\int_0^1\abs{v_x(s,y)}^2\,\dd s .
$$
Integrate in $x,y$ and pass to the closure. This gives the **Poincaré inequality** $\norm v_2\le\norm{\nabla v}_2$ on $H_0^1$. Consequently the gradient norm $\norm v_E=\norm{\nabla v}_2$ is equivalent to the full norm on this closed subspace. It makes it a real Hilbert space with inner product $a(u,v)=\int_\Omega\nabla u\cdot\nabla v\,\dd A$.

## Existence, uniqueness and minimisation {#existence}

::: theorem Weak Dirichlet problem
For $f\in L^2(\Omega)$ there exists a unique $u\in H_0^1(\Omega)$ with $a(u,v)=L(v)=\int_\Omega f v\,\dd A$ for every $v\in H_0^1(\Omega)$. Moreover $\norm u_E\le\norm f_2$.
:::

::: proof
The load is a bounded linear functional since $\abs{L(v)}\le\norm f_2\norm v_2\le\norm f_2\norm v_E$. The Riesz representation theorem for real Hilbert spaces supplies a unique representing vector $u$ with $a(u,v)=L(v)$. Taking $v=u$ gives $\norm u_E^2\le\norm f_2\norm u_E$. Divide if $u\ne0$. The zero case already satisfies the bound.
:::

Define $J(v)=a(v,v)/2-L(v)$. Expanding about the solution gives $J(u+w)=J(u)+a(u,w)-L(w)+a(w,w)/2=J(u)+\norm w_E^2/2$. Thus the weak solution uniquely minimises the energy. This argument also handles any bounded linear load, with its functional norm in the estimate. It proves no extra classical differentiability.

## A point load on a string {#point}

For a concrete one-dimensional problem on $[0,1]$ take the energy space of absolutely continuous functions $v$ vanishing at both ends with $v'\in L^2$. This space is complete under $\norm{v'}_2$. Indeed $v\mapsto v'$ identifies it isometrically with the closed subspace of $L^2$ functions of integral zero, with inverse given by integration from the left endpoint.

For $0<a<1$ let $L(v)=v(a)$. This point measurement is bounded because $\abs{v(a)}\le\sqrt a\,\norm{v'}_2$. In two dimensions [smooth peaks](../distributions-sobolev/module_05_EN.html#dimension) supported in a small disk around an interior point can keep unit height as their energy norms tend to zero. Translation and a fixed change of scale put the disk inside this square. Point evaluation therefore fails to be bounded in the square's energy norm. Now solve
$$
\int_0^1 u'v'\,\dd x=v(a).
$$
The triangular function $u(x)=(1-a)x$ for $x\le a$ and $u(x)=a(1-x)$ for $x\ge a$ has slope jump $-1$. Indeed
$$
\int_0^1 u'v'\,\dd x
=(1-a)(v(a)-v(0))-a(v(1)-v(a))=v(a).
$$
We have solved $-u''=\delta_a$ weakly, where $\delta_a$ denotes the unit point load acting by evaluation. The second derivative vanishes on each side and the jump supplies the entire load.

## Approximation as projection {#galerkin}

Choose a finite-dimensional subspace $V_h$ of the energy space. The **Galerkin approximation** $u_h$ solves $a(u_h,v_h)=L(v_h)$ for every $v_h\in V_h$. Existence follows by Riesz in this subspace. Subtraction gives $a(u-u_h,v_h)=0$, so Pythagoras proves
$$
\norm{u-u_h}_E=\min_{v_h\in V_h}\norm{u-v_h}_E .
$$
For a one-dimensional mesh take continuous piecewise linear functions vanishing at both ends. The interpolant matching $u$ at every node is the Galerkin solution. On each element $v_h'$ is constant and the integral of the derivative of the interpolation error is zero because that error vanishes at both endpoints. Sum over elements to get the required orthogonality. This exact nodal property uses the constant coefficient in our one-dimensional energy.

::: compute Place the load between nodes
Let $a=1/3$. Compute the energy error of the interpolant by integrating squared slope differences over each part of every element.
```python
from math import sqrt

a = 1/3

def exact(x):
    return min((1-a)*x, a*(1-x))

for n in (4, 8, 12, 16, 32):
    total = 0.0
    for j in range(n):
        x, y = j/n, (j+1)/n
        slope = (exact(y)-exact(x))/(y-x)
        left = max(0.0, min(y,a)-x)
        total += left*(slope-(1-a))**2 + (y-x-left)*(slope+a)**2
    print(n, f"{sqrt(total):.6f}")
```
```output
4 0.235702
8 0.166667
12 0.000000
16 0.117851
32 0.083333
```
The grid with twelve intervals includes the corner exactly. For other grids only the element containing the load contributes in exact arithmetic.
:::

## Exercises {#exercises}

:::: exercise A smooth distributed source {#ex-7-1} ★
Solve $-u''=2$ on $(0,1)$ with zero endpoints. Check the energy identity $\int_0^1(u')^2=2\int_0^1u$.
::: solution
Integration twice and the two endpoint values give $u=x(1-x)$. Both integrals including their factors equal $1/3$. This is the weak equation tested against $u$.
```check
ans = x*(1-x)
same(-diff(ans,x,2),2)
same(integrate(diff(ans,x)**2,(x,0,1)),Rational(1,3))
same(2*integrate(ans,(x,0,1)),Rational(1,3))
```
:::
::::

:::: exercise One interior hat {#ex-7-2} ★★
Use only the piecewise linear basis function $\phi$ equal to one at $1/2$ and zero at $0,1$. For the point load at $a=1/3$, find $u_h=C\phi$.
::: solution
The slopes are $2,-2$, so $\int(\phi')^2=4$. The load is $\phi(1/3)=2/3$, giving $4C=2/3$ and $C=1/6$. This equals the exact displacement at $1/2$.
```check
same((2*Rational(1,3))/4,Rational(1,6))
same(Rational(1,3)*(1-S.Half),Rational(1,6))
```
:::
::::

:::: exercise Error on the cut element {#ex-7-3} ★★★
Suppose $a$ lies a fraction $\theta$ of the way along an element of length $h$, $0\le\theta\le1$. Show that the squared energy error for our point load is $h\theta(1-\theta)$.
::: solution
The interpolated slope is the weighted average $\theta(1-a)+(1-\theta)(-a)=\theta-a$. The two exact slopes differ from it by $1-\theta$ and $-\theta$. The squared error is therefore $h[\theta(1-\theta)^2+(1-\theta)\theta^2]=h\theta(1-\theta)$. All other elements are exact.
```check
same(theta*(1-a)+(1-theta)*(-a),theta-a)
same(h*(theta*(1-theta)**2+(1-theta)*theta**2),h*theta*(1-theta))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What makes the gradient norm a genuine norm here?
- [ ] Every derivative is continuous.
- [ ] Every load is positive.
- [x] The Poincaré inequality on the zero boundary space
> A zero gradient norm forces the function itself to have zero norm.

? How does the point load act on the one-dimensional test function?
- [x] $v\mapsto v(a)$
- [ ] $v\mapsto v'(a)$
- [ ] $v\mapsto\int_0^1 v$
> Evaluation is bounded by integrating the first derivative from an endpoint.

? Which error does the Galerkin projection minimise here?
- [ ] Maximum pointwise error in every dimension
- [x] The energy norm of the error
- [ ] The error in the second derivative
> Orthogonality is with respect to the energy inner product.
```
