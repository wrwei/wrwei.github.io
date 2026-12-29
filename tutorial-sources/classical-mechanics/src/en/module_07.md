---
title: Hamiltonian dynamics
part: 4
minutes: 100
needs: Module 5, matrix determinants and partial derivatives
lead: Describe mechanical motion with positions and momenta. Compare two algorithms that agree to first order yet predict strikingly different behaviour over many oscillations.
goals:
  - Carry out a regular Legendre transform and derive Hamilton’s equations
  - Prove energy and phase-volume identities with their hypotheses
  - Identify a quadratic invariant and a step-size limit for symplectic Euler
---

## Replacing velocities by momenta {#legendre}

The state of a pendulum can be given by the angle and angular velocity, or by the angle and angular momentum. For a general Lagrangian $L(q,v,t)$ with $d$ degrees of freedom, define $p_j=\partial L/\partial v_j$. Assume $L$ is smooth and the Hessian with respect to $v$ is nonsingular. The inverse function theorem lets us solve locally for $v=v(q,p,t)$.

Define the **Hamiltonian** by the Legendre transform
$$
H(q,p,t)=p\cdot v(q,p,t)-L(q,v(q,p,t),t).
$$
Differentiating, the $p\cdot\dd v$ term cancels the velocity part of $\dd L$ by definition of $p$. The remaining terms are
$$
\dd H=v\cdot\dd p-\nabla_q L\cdot\dd q-\frac{\partial L}{\partial t}\,\dd t .
$$
On a solution $v=\dot q$ and Lagrange's equations give $\dot p=\nabla_q L$. Reading off coefficients therefore gives **Hamilton's equations**
$$
\dot q=\nabla_p H,\qquad \dot p=-\nabla_q H .
$$
These are $2d$ first-order equations. Along a solution, the two inner products in the chain rule for $\dot H$ cancel, leaving $\dd H/\dd t=\partial H/\partial t=-\partial L/\partial t$. In particular an autonomous Hamiltonian is conserved.

For $L=v^\mathsf{T}M(q)v/2-U(q)$ with symmetric positive definite $M$, $p=Mv$ and $H=p^\mathsf{T}M^{-1}p/2+U=K+U$. For the driven hoop of Module 5, $p=mR^2\dot\theta$, and the transform gives the conserved $E_L$ there. The distinction matters when the apparatus supplying a constraint can exchange energy with the body.

## What happens to a patch of initial conditions? {#volume}

The coordinates $(q,p)$ describe phase space. Start with a tiny region and move every point by the same Hamiltonian flow. Orbits may stretch the region in one direction and compress it in another. Its volume is conserved.

::: proof Phase volume under a smooth Hamiltonian flow
Write $F=(\nabla_pH,-\nabla_qH)$. Equality of mixed partials yields
$$
\nabla\cdot F=\sum_j\left(
\frac{\partial^2 H}{\partial q_j\partial p_j}
-\frac{\partial^2 H}{\partial p_j\partial q_j}\right)=0 .
$$
Let $A(t)$ be the derivative of the flow with respect to its initial point, so $\dot A=(DF)A$ and $A(0)=I$. Wherever the smooth flow exists and is locally invertible, the determinant derivative formula gives
$$
\frac{\dd}{\dd t}\det A=\det A\,\operatorname{tr}(A^{-1}\dot A)
=\det A\,\operatorname{tr}(DF)=0.
$$
Thus $\det A=1$. Change of variables preserves the volume of every region whose trajectories exist throughout the interval. The proof works for explicit time dependence too.
:::

In one degree of freedom, preserving oriented area is the symplectic condition. In higher dimensions symplecticity requires $A^\mathsf{T}JA=J$ for $J=\left(\begin{smallmatrix}0&I\\-I&0\end{smallmatrix}\right)$, which is stronger than preservation of volume. A determinant test alone then misses important structure.

## Two updates for one oscillator {#euler}

Take the scaled oscillator $H=(q^2+p^2)/2$. Hamilton's equations are $\dot q=p$, $\dot p=-q$, so exact trajectories are circles or the origin. With step size $s>0$, forward Euler gives
$$
q'=q+sp,\qquad p'=p-sq.
$$
Here primes denote the new state. Expanding squares gives $H'=(1+s^2)H$, and the determinant of the step matrix is $1+s^2$. Every nonzero state spirals out. For fixed final time $T=ns$ the factor $(1+s^2)^n$ tends to one as $s\to0$, so fixed-time convergence can coexist with long-time growth at fixed step size.

Now update momentum first and use its new value to update position. This version of **symplectic Euler** gives
$$
p'=p-sq,\quad q'=q+sp',\qquad
\begin{pmatrix}q'\\p'\end{pmatrix}
=\begin{pmatrix}1-s^2&s\\-s&1\end{pmatrix}
\begin{pmatrix}q\\p\end{pmatrix}.
$$
Each substep is a shear and their product has determinant one. Does the energy stay constant? From $(q,p)=(1,0)$ and $s=1/2$ the new state $(3/4,-1/2)$ has energy $13/32$ instead of $1/2$. A different quadratic expression is exactly preserved.

::: example The modified ellipse
Put $Q_s=q^2+p^2-sqp$. Substituting $q'=q+sp'$ gives $(q')^2+(p')^2-sq'p'=q^2+(p')^2+sqp'=q^2+pp'=Q_s$. Since $2\abs{qp}\le q^2+p^2$,
$$
(2-s)H\le Q_s\le(2+s)H.
$$
For $0<s<2$ its level curves at positive values are ellipses and every numerical orbit is bounded. This calculation is specific to this oscillator.
```check
q,p = symbols('q p')
qn,pn = (1-s*s)*q+s*p,p-s*q
same(qn**2+pn**2-s*qn*pn,q**2+p**2-s*q*p)
same(Matrix([[1-s*s,s],[-s,1]]).det(),1)
same((Rational(3,4)**2+S.Half**2)/2,Rational(13,32))
```
:::

::: compute Inspect both the energy and the invariant
Start from $(1,0)$ with $s=0.1$. Compare the two methods as time advances.
```python
s = 0.1
x, y = 1, 0
q, p = 1, 0
for step in range(1, 1001):
    x, y = x+s*y, y-s*x
    p -= s*q
    q += s*p
    conserved = q*q+p*p-s*q*p
    assert abs(conserved-1) < 1e-12
    if step in (1, 10, 100, 500, 1000):
        print(step, f"{(x*x+y*y)/2:.5f}", f"{(q*q+p*p)/2:.5f}",
              f"{conserved:.8f}")
```
```output
1 0.50500 0.49505 1.00000000
10 0.55231 0.47902 1.00000000
100 1.35241 0.47781 1.00000000
500 72.38639 0.51191 1.00000000
1000 10479.57782 0.52132 1.00000000
```
The last three columns are forward Euler energy, symplectic Euler energy and $Q_s$. Even a bounded orbit can acquire a phase error. The next module tests phase and conservation separately.
:::

## Exercises {#exercises}

:::: exercise The pendulum in phase space {#ex-7-1} ★
For $L=m\ell^2\dot\theta^2/2-mg\ell(1-\cos\theta)$ find $p$, $H$ and the two Hamilton equations.
::: solution nocheck
We have $p=m\ell^2\dot\theta$ and $H=p^2/(2m\ell^2)+mg\ell(1-\cos\theta)$. Hence $\dot\theta=p/(m\ell^2)$ and $\dot p=-mg\ell\sin\theta$. Eliminating $p$ recovers the second-order pendulum equation.
:::
::::

:::: exercise At the limit of the step size {#ex-7-2} ★★
Show that at $s=2$ some symplectic Euler trajectories are unbounded despite determinant one.
::: solution
The matrix is $A=-I+B$ with $B=\left(\begin{smallmatrix}-2&2\\-2&2\end{smallmatrix}\right)$ and $B^2=0$. Thus $A^n=(-1)^n(I-nB)$. Applying this to $(1,0)$ produces linear growth in magnitude. At this step size $Q_s=(q-p)^2$ no longer bounds the whole state.
```check
B = Matrix([[-2,2],[-2,2]])
same(B**2,zeros(2))
same((-eye(2)+B)**5,-eye(2)+5*B)
```
:::
::::

:::: exercise A numerical angular frequency {#ex-7-3} ★★★
For $0<s<2$ derive the oscillation angle per step from the eigenvalues of the symplectic Euler matrix. Compare the numerical and exact angular frequencies for small $s$.
::: solution
The determinant is one and the trace is $2-s^2$. The eigenvalues are $e^{\pm i\phi}$ with $\cos\phi=1-s^2/2$, so $\phi=2\arcsin(s/2)$ for $0<\phi<\pi$. The numerical angular frequency $\phi/s=1+s^2/24+O(s^4)$ exceeds the exact value one for small positive $s$. The accumulated phase difference after $n$ steps is $n(\phi-s)$ before reduction modulo $2\pi$. This phase comes from the eigenvalues. The polar angle of a point on the modified ellipse need not change by the same amount at every step.
```check
same(series(2*asin(s/2)/s,s,0,4).removeO(),1+s**2/24)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What lets us solve locally for $v$ from $p=\nabla_v L$?
- [ ] Zero potential
- [ ] Constant momentum
- [x] A nonsingular velocity Hessian
> This is the Jacobian required by the inverse function theorem.

? Which quantity equals $\dd H/\dd t$ along a Hamiltonian trajectory?
- [x] $\partial H/\partial t$
- [ ] $\nabla_p H\cdot\nabla_q H$
- [ ] $H$
> The position and momentum contributions cancel.

? What does the symplectic Euler oscillator preserve exactly in exact arithmetic?
- [ ] The exact phase for all step sizes
- [x] $q^2+p^2-sqp$
- [ ] $q^2+p^2$ for every initial state
> The modified invariant is positive definite for $0<s<2$.
```
