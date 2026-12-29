---
title: Project — a string with variable density
part: 4
minutes: 130
needs: Modules 6–7, symmetric eigenproblems and basic Python
lead: Build a finite element approximation to the lowest vibration mode. Use exact element integrals, a known uniform string and nested grids to tell a genuine improvement from a misleading decimal.
goals:
  - Derive local stiffness and mass matrices from a quotient
  - Prove an upper bound and convergence for nested trial spaces
  - Implement inverse iteration and separate solver error from approximation error
---

## Specify the experiment {#target}

A unit string with unit tension has density $\rho(x)=1+\beta x$. We will compare $\beta=0$ and $\beta=1$. The first is our calibration case with known lowest squared angular frequency $\pi^2$. For the second, estimate the lowest angular frequency, test the predicted shift of the largest displacement and compare with the two-sine trial family of Module 7.

Divide $[0,1]$ into $n\ge2$ equal elements of width $h=1/n$ with nodes $x_i=ih$. Let $V_h$ consist of continuous functions that are linear on each element and vanish at both ends. Each belongs to $H_0^1$ even though slopes may jump. Its values $q_i$ at the $n-1$ interior nodes determine it completely. Put $q_0=q_n=0$.

## Derive both matrices {#elements}

On one element use $s=(x-x_i)/h$ and basis functions $N_0=1-s$, $N_1=s$. Write $u_h=q_iN_0+q_{i+1}N_1$. The constant slope is $(q_{i+1}-q_i)/h$, giving the local derivative energy $(q_{i+1}-q_i)^2/h$. Its matrix is
$$
K_e=\frac1h\begin{pmatrix}1&-1\\-1&1\end{pmatrix}.
$$
For the mass integral let $a=\rho(x_i)$ and $b=\rho(x_{i+1})$. Linearity of the density gives $\rho=aN_0+bN_1$. The local matrix has entries $h\int_0^1(aN_0+bN_1)N_rN_\ell\,\dd s$, using $r,\ell$ as basis indices in this expression. Since the pure cubic basis powers integrate to $1/4$ and the mixed cubics to $1/12$,
$$
M_e=\frac h{12}\begin{pmatrix}
3a+b&a+b\\
a+b&a+3b
\end{pmatrix}.
$$
Add contributions sharing a node and retain only the free interior rows and columns. The global matrices $K,M$ are symmetric tridiagonal, and for nonzero interior vectors $q$ we have
$$
q^\mathsf T Kq=\int_0^1u_h'^2\,\dd x>0,\qquad
q^\mathsf T Mq=\int_0^1\rho u_h^2\,\dd x>0.
$$
The minimum $\lambda_h$ of their quotient exists on the compact ellipsoid $q^\mathsf T Mq=1$. Differentiating there as in Module 7 gives the generalised eigenproblem $Kq=\lambda_h Mq$.

## Why refinement improves the bound {#convergence}

Because we integrate both numerator and denominator exactly and minimise over a subspace, $\lambda_h\ge\lambda_1$, where $\lambda_1$ is the continuous minimum. Bisecting each element gives $V_h\subset V_{h/2}$, hence
$$
\lambda_1\le\lambda_{h/2}\le\lambda_h .
$$
Changing the denominator by a quadrature rule can destroy this bound. A proof of convergence still needs a way to approximate the true minimiser.

::: proof A quadratic eigenvalue error bound
Normalise the exact first mode $u$ by $\int\rho u^2=1$. It is $C^2$ by Module 7. Let $v$ be its piecewise linear interpolant and $e=v-u$. On each element $v'$ is the average of $u'$ there. Thus $\abs{e'}\le h\norm{u''}_\infty$ away from nodes. Integrating from an element endpoint gives $\norm e_\infty\le h^2\norm{u''}_\infty$. In particular $\int\rho v^2\to1$.

Expand the quotient difference. The mixed terms cancel by the weak equation tested against $e$, leaving
$$
0\le\lambda_h-\lambda_1\le R[v]-\lambda_1
=\frac{\int e'^2-\lambda_1\int\rho e^2}{\int\rho v^2}
\le\frac{h^2\norm{u''}_\infty^2}{\int\rho v^2}
$$
for sufficiently small $h$. Thus the upper bounds converge with error $O(h^2)$.
:::

## Compute a first mode {#inverse}

Choose a starting vector $q$ with a nonzero first-mode coefficient in the mass inner product. A zero coefficient would stay zero in exact arithmetic. Repeatedly solve $Kz=Mq$ and replace $q$ by $z/\sqrt{z^\mathsf T Mz}$. In an $M$-orthonormal eigenbasis the inverse step multiplies the coefficient of mode $j$ by $1/\lambda_{h,j}$. Such a basis exists by diagonalising the symmetric positive definite matrix $M^{-1/2}KM^{-1/2}$. Relative to the first mode, each higher coefficient is multiplied by $\lambda_{h,1}/\lambda_{h,j}<1$ when the lowest eigenvalue is simple.

The first eigenvalue here is simple. For a fixed positive eigenvalue the tridiagonal equation determines successive values from $q_0=0$ and $q_1$, because each off-diagonal of $K-\lambda M$ is strictly negative. A first mode can be chosen nonnegative by replacing each nodal value with its absolute value. This can only decrease adjacent squared differences and increase the mass form with positive off-diagonals. Consequently the positive sine start has nonzero projection onto the first mode.

::: compute Assemble the mass action and solve the tridiagonal system
Keep zero endpoints in the Python arrays. The terminal entries in each product are placeholders. Check $\norm{Kq-\lambda Mq}_2/\norm{Kq}_2<10^{-10}$ and print $n$, the uniform-string eigenvalue error, then the variable-density eigenvalue, angular frequency and peak location.
```python
from math import pi, sin, sqrt, fsum

def dot(u,v):
    return fsum(a*b for a,b in zip(u,v))

def mass(u,beta):
    n = len(u)-1
    r = [0.0]*(n+1)
    for i in range(n):
        a, b = 1+beta*i/n, 1+beta*(i+1)/n
        r[i] += ((3*a+b)*u[i]+(a+b)*u[i+1])/(12*n)
        r[i+1] += ((a+b)*u[i]+(a+3*b)*u[i+1])/(12*n)
    r[0] = r[n] = 0.0
    return r

def inverse_stiffness(r):
    n = len(r)-1
    d, y = [2.0]*(n+1), [v/n for v in r]
    for i in range(2,n):
        d[i] -= 1/d[i-1]
        y[i] += y[i-1]/d[i-1]
    u = [0.0]*(n+1)
    for i in reversed(range(1,n)):
        u[i] = (y[i]+u[i+1])/d[i]
    return u

def mode(n,beta):
    u = [0.0]+[sin(pi*i/n) for i in range(1,n)]+[0.0]
    for _ in range(60):
        z = inverse_stiffness(mass(u,beta))
        length = sqrt(dot(z,mass(z,beta)))
        u = [a/length for a in z]
    v = mass(u,beta)
    w = [0.0]+[n*(2*u[i]-u[i-1]-u[i+1]) for i in range(1,n)]+[0.0]
    lam = dot(u,w)/dot(u,v)
    residual = sqrt(fsum((a-lam*b)**2 for a,b in zip(w,v))/dot(w,w))
    peak = max(range(n+1),key=u.__getitem__)/n
    return lam, residual, peak

for n in (4,8,16,32,64,128):
    uniform, r0, _ = mode(n,0)
    lam, r, peak = mode(n,1)
    assert max(r0,r) < 1e-10
    print(n, f"{uniform-pi*pi:.7f}", f"{lam:.7f}",
          f"{sqrt(lam):.7f}", f"{peak:.5f}")
```
```output
4 0.5170376 6.8974879 2.6263069 0.50000
8 0.1274763 6.6345462 2.5757613 0.50000
16 0.0317493 6.5698591 2.5631736 0.50000
32 0.0079297 6.5537566 2.5600306 0.53125
64 0.0019820 6.5497353 2.5592451 0.53125
128 0.0004955 6.5487303 2.5590487 0.52344
```
:::

## Report the evidence {#report}

For the uniform string, each bisection reduces the eigenvalue error by a factor of about four. For $\rho=1+x$ the last eigenvalue differences are approximately $0.00402$ and $0.00101$, also consistent with a quadratic leading error. The finest angular frequency estimate is about $2.55905$. The peak near $0.52$ lies to the right of the midpoint, though a nodal peak is limited by the mesh resolution.

Module 7 obtained $6.5484587$ with two sine modes. That is a tighter upper estimate than $6.5487303$ at $128$ elements. There is no contradiction with monotonicity because neither trial space contains the other. Extending the loop to $256$ and $512$ elements gives $6.5484791$ and $6.5484162$, so the piecewise linear family eventually improves on the sine trial.

The small residual tests the algebraic eigenpair. The refinement study tests the approximation space. The upper-bound proof assumes exact arithmetic and exact integrals. The printed rounded values are estimates, with no interval arithmetic to certify their last digits. For a report, compare the best bounds from both trial families, then repeat with $\rho=1+x/2$ and explain the direction of the change using the quotient.

## Can we prove which way the peak moves? {#peak}

The nodal experiment suggests a claim about the **continuous** first mode. For $\beta>0$ it has a unique peak to the right of the midpoint, after choosing its sign. Here is an independent check that uses no mesh.

Replace a minimiser by its absolute value. It remains absolutely continuous with the same mass and no greater slope energy, so it also minimises the quotient. By Module 7 this nonnegative minimiser $u$ is a classical solution. An interior zero would be a local minimum with $u'=0$. Uniqueness for the linear initial value problem would then force $u$ to vanish identically. Thus $u>0$ inside, and $u''=-\lambda_1\rho u<0$ gives a unique maximum.

Reflect the mode by setting $v(x)=u(1-x)$ and differentiate $W=v'u-vu'$. For $0<x<1/2$,
$$
W'=-\lambda_1[\rho(1-x)-\rho(x)]uv<0 .
$$
Both functions vanish at zero, giving $W(0)=0$. At the midpoint, $W(1/2)=-2u(1/2)u'(1/2)<0$. Consequently $u'(1/2)>0$. The mode is still rising at the midpoint, so its maximum must occur farther right. The proof establishes the direction of the shift but gives no decimal estimate of its size.

## Exercises {#exercises}

:::: exercise A single free node {#ex-8-1} ★
For $n=2$, find the discrete first eigenvalues for $\rho=1$ and $\rho=1+x$.
::: solution
Take the interior value one. The slope magnitudes are two, giving $q^\mathsf T Kq=4$. For uniform density the squared tent integrates to $1/3$. By symmetry weighting with $1+x$ multiplies this by $3/2$, giving $1/2$. The eigenvalues are $12$ and $8$.
```check
mass = integrate((2*x)**2,(x,0,S.Half))+integrate((2-2*x)**2,(x,S.Half,1))
weighted = integrate((1+x)*(2*x)**2,(x,0,S.Half))+integrate((1+x)*(2-2*x)**2,(x,S.Half,1))
same(4/mass,12)
same(4/weighted,8)
```
:::
::::

:::: exercise A misleading quadrature rule {#ex-8-2} ★★
For the same uniform two-element tent, replace the integral of the squared displacement by the composite trapezoidal rule on its nodes. Does the quotient remain an upper bound?
::: solution
The approximate mass is $1/2$ instead of $1/3$, so the quotient is $8<\pi^2$. This is no longer the exact continuous Rayleigh quotient of the trial function. The original upper-bound argument no longer applies.
```check
same(4/S.Half,8)
holds(8<pi**2)
```
:::
::::

:::: exercise A formula for the uniform grid {#ex-8-3} ★★★
For uniform density use $q_i=\sin(i\pi h)$ to derive the exact discrete first eigenvalue and its leading error.
::: solution
Since $q_{i-1}+q_{i+1}=2\cos(\pi h)q_i$, stiffness multiplies the vector by $2(1-\cos(\pi h))/h$ and mass by $h(2+\cos(\pi h))/3$. This positive interior vector has nonzero mass inner product with the nonnegative first mode and therefore belongs to its eigenspace. Dividing gives
$$
\lambda_h=\frac{6(1-\cos(\pi h))}{h^2(2+\cos(\pi h))}
=\pi^2+\frac{\pi^4}{12}h^2+O(h^4).
$$
The positive leading coefficient agrees with the upper-bound property.
```check
exact = 6*(1-cos(pi*h))/(h**2*(2+cos(pi*h)))
same(series(exact,h,0,4).removeO(),pi**2+pi**4*h**2/12)
same(integrate((1-x)**3,(x,0,1)),Rational(1,4))
same(integrate(x*(1-x)**2,(x,0,1)),Rational(1,12))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why is the discrete minimum an upper bound in exact arithmetic here?
- [ ] The trial space includes every smooth curve.
- [x] The exact quotient is minimised over a smaller admissible space.
- [ ] Every tridiagonal matrix gives upper bounds.
> Restricting the feasible set cannot lower an infimum.

? Which linear system appears in one inverse iteration?
- [ ] $Mz=Kq$
- [ ] $Kz=q$ for every mass matrix
- [x] $Kz=Mq$
> This scales each mode by the reciprocal of its eigenvalue before normalisation.

? What does a small relative eigenpair residual directly test?
- [x] Agreement with the discrete matrix equation
- [ ] Exact agreement with the continuum solution
- [ ] Accuracy of the chosen physical model
> Separate the algebraic check from the refinement study.
```
