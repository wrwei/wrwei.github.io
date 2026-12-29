---
title: Boundary values and eigenfunctions
part: 3
minutes: 75
needs: Modules 2 and 3, integration by parts
lead: Fix the ends of a rod or string. Find out when two boundary values determine a unique shape and when infinitely many shapes fit.
goals:
  - Distinguish initial data from boundary data
  - Find the eigenvalues and eigenfunctions of the fixed-end problem
  - Use orthogonality to test whether a forced problem has a solution
---

## Values at different places {#boundary}

A thin rod has steady temperature $u(x)$ for $0\le x\le L$. After scaling, constant conductivity and uniform internal heating give $-u''=q$ with $q>0$. Holding the ends at zero imposes $u(0)=u(L)=0$. The slope at the left end must be found as part of the problem.

::: example A heated rod
Integrate twice to get $u=-qx^2/2+Ax+B$. The first endpoint gives $B=0$. The second gives $A=qL/2$. Hence $u=qx(L-x)/2$ and the maximum at $x=L/2$ is $qL^2/8$. Doubling the length quadruples the peak at the same scaled heating rate.
```check
q_,L_=symbols("q_ L_",positive=True)
rod_=q_*x*(L_-x)/2
same(-diff(rod_,x,2),q_)
same([rod_.subs(x,s_) for s_ in [0,L_,L_/2]],[0,0,q_*L_**2/8])
```
:::

Prescribing function values gives **Dirichlet conditions**. Prescribing normal derivatives gives **Neumann conditions**. A perfectly insulated endpoint has zero heat flux and hence zero derivative here. If both ends are insulated, $-u''=q>0$ cannot hold in steady state. Integration gives $qL=u'(0)-u'(L)=0$, a contradiction. A physical rod would continue heating up.

## Which shapes satisfy both endpoints? {#eigenvalues}

Seek a nonzero function satisfying the **eigenvalue problem**

$$
-u''=\lambda u,\qquad u(0)=u(L)=0,\quad L>0.
$$

For real $u$, multiply by $u$ and integrate by parts. The endpoint term $[-uu']_0^L$ vanishes, leaving

$$
\lambda\int_0^L u^2\,dx=\int_0^L(u')^2\,dx.
$$

The left integral multiplying $\lambda$ is positive for a nonzero continuous function. The right side could vanish only for a constant, which the boundary conditions force to be zero. Hence $\lambda>0$. Write $\lambda=k^2$ with $k>0$. The equation now reads $u''+k^2u=0$, giving $u=A\cos(kx)+B\sin(kx)$. The left condition removes the cosine. At the right endpoint we need $B\sin(kL)=0$ and $B\ne0$. Therefore

$$
\lambda_n=\left(\frac{n\pi}{L}\right)^2,\qquad
\phi_n(x)=\sin\left(\frac{n\pi x}{L}\right),\qquad
n=1,2,\ldots .
$$

The function $\phi_n$ is an **eigenfunction**. Any nonzero scalar multiple is equally valid. The index counts half-waves along the interval.

::: compute A nearly singular boundary condition
Set $L=\pi$ and replace the final value by $u(\pi)=1$. For $u''+k^2u=0$ and $u(0)=0$, the multiplier becomes $B=1/\sin(k\pi)$ whenever defined. Print $k,B,u(\pi/2)$.
```python
from math import pi, sin

for k in (0.5, 0.9, 0.99, 0.999):
    B = 1/sin(k*pi)
    print(k, round(B, 3), round(B*sin(k*pi/2), 3))
```
```output
0.5 1.0 0.707
0.9 3.236 3.196
0.99 31.836 31.832
0.999 318.31 318.31
```
At $k=1$ the exact boundary problem has no solution. A floating-point approximation to $\sin\pi$ may be tiny and nonzero. A huge coefficient in that calculation would reflect roundoff.
:::

### Use the initial slope as a control {#shooting}

Take $k>0$. Starting with $u(0)=0$, an initial slope $u'(0)=kB$ launches $u=B\sin(kx)$. Choose a desired right endpoint $r$. The **shooting method** adjusts the initial slope to make the mismatch $R(B)=B\sin(k\pi)-r$ vanish. Here the mismatch is linear in the trial coefficient up to an additive constant, so it takes just one division when $\sin(k\pi)\ne0$.

::: widget name=boundary-sine
Choose $k=1$ and move $B$. Compare the targets 0 and 1. Next keep the target at 1 and move from $k=0.99$ to $k=1.01$. Why do the fitted shapes change sign near the midpoint?
:::

For positive integer $k$, all slopes hit the target zero and none hit a nonzero target. For $k=1+\varepsilon$ with small nonzero $\varepsilon$, we have $\sin(k\pi)=-\sin(\pi\varepsilon)\approx-\pi\varepsilon$. Thus $B\approx-r/(\pi\varepsilon)$, while $\sin(k\pi/2)$ stays close to 1. The endpoint uniquely specifies the solution on either side of 1, but a small absolute error $\Delta r$ produces the coefficient error $\Delta B=\Delta r/\sin(k\pi)$. Its size can be much larger than the original error.
```check
e_=symbols("e_",real=True)
same(limit(e_/sin(pi*(1+e_)), e_, 0),-1/pi)
same(sin(pi*Rational(99,100)),-sin(pi*Rational(101,100)))
```

## Orthogonality by integration {#orthogonality}

An inner product for continuous real functions is $\langle f,g\rangle=\int_0^L f(x)g(x)\,dx$. Two functions are **orthogonal** if this number is zero. For twice continuously differentiable $u,v$ vanishing at both ends, integration by parts gives

$$
\langle -u'',v\rangle=\int_0^L u'v'\,dx=\langle u,-v''\rangle.
$$

Taking $u=\phi_n$ and $v=\phi_m$ gives $(\lambda_n-\lambda_m)\langle\phi_n,\phi_m\rangle=0$. Distinct eigenvalues imply orthogonality. Also $\int_0^L\phi_n^2\,dx=L/2$ from the double-angle identity. These two facts will let us isolate individual coefficients in a sum of modes.

::: example A forcing that cannot be balanced
On $[0,\pi]$ suppose $-u''-u=\sin x$ with zero endpoints. Take the inner product with $\sin x$. The left side becomes $\langle u,-(\sin x)''-\sin x\rangle=0$, whereas the right side is $\pi/2$. No solution exists. If the forcing is $\sin(2x)$ instead, a solution is $\sin(2x)/3$. Adding any multiple of $\sin x$ gives another solution.
```check
same(integrate(sin(x)**2,(x,0,pi)),pi/2)
same(integrate(sin(x)*sin(2*x),(x,0,pi)),0)
part_=sin(2*x)/3+a*sin(x)
same(-diff(part_,x,2)-part_,sin(2*x))
```
:::

## Exercises {#exercises}

:::: exercise Changing the length {#ex-6-1} ★
Find the first two eigenvalues and an eigenfunction for each when $L=2\pi$.
::: solution
The wave numbers are $1/2$ and $1$. Squaring gives $1/4$ and 1. Corresponding functions are $\sin(x/2)$ and $\sin x$.
```check
same(-diff(sin(x/2),x,2),sin(x/2)/4)
same([sin(pi),sin(2*pi)],[0,0])
```
:::
::::

:::: exercise An insulated rod {#ex-6-2} ★★
For $-u''=0$ on $[0,L]$ with $u'(0)=u'(L)=0$, describe all solutions. What extra datum selects one?
::: solution
Every solution is affine, $u=Ax+B$. The derivative conditions set $A=0$ and leave $B$ arbitrary. Prescribing the mean temperature fixes $B$ since the mean of a constant is that constant.
```check
same(integrate(b,(x,0,L_))/L_,b)
```
:::
::::

:::: exercise Two different end conditions {#ex-6-3} ★★★
Find the positive eigenvalues of $-u''=\lambda u$ with $u(0)=0$, $u'(L)=0$.
::: solution
With $k=\sqrt\lambda>0$ the left boundary gives $u=B\sin(kx)$. A nonzero solution then needs $\cos(kL)=0$, so $\lambda_n=((n+1/2)\pi/L)^2$ for $n=0,1,\ldots$.
```check
j_=symbols("j_",integer=True,nonnegative=True)
same(cos((j_+Rational(1,2))*pi),0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which data define the fixed-temperature rod?
- [x] $u(0),u(L)$
- [ ] $u(0),u'(0)$
- [ ] $u'(0),u'(L)$
> Temperature is the function value at each end.

? Why exclude $u=0$ in the eigenvalue problem?
- [ ] It has the wrong units.
- [ ] It violates the boundary conditions.
- [x] It satisfies the homogeneous equation for every $\lambda$.
> Allowing it would no longer distinguish special values of the parameter.

? Which quantity vanishes for distinct fixed-end modes?
- [ ] The pointwise product everywhere
- [x] The integral of the product over the interval
- [ ] The integral of each square
> Orthogonality is an integral statement.
```
