---
title: Boundary conditions and normal modes
part: 2
minutes: 95
needs: Module 3 and Fourier series
lead: Reflect a travelling wave at the end of a string, derive its allowed frequencies and predict which modes a central pluck can excite.
goals:
  - Match odd and even reflection to fixed and free endpoints
  - Derive eigenvalues and modal amplitudes on a finite interval
  - Distinguish a classical solution from an energy approximation to a plucked string
---

## A boundary determines the reflected wave {#reflection}

On $x>0$ an incoming wave $F(x+ct)$ moves towards the origin. Add a reflected wave $G(x-ct)$. At a fixed end the **Dirichlet condition** is $u(0,t)=0$, requiring $G(-ct)=-F(ct)$. An incoming positive pulse returns inverted. At a free end the **Neumann condition** in this small-slope model is $u_x(0,t)=0$. Then $G'(-ct)=-F'(ct)$, giving $G(-ct)=F(ct)$ up to a constant reference displacement.

For two fixed ends at $0,L$, extend both initial profiles oddly about zero and then periodically with period $2L$. The extensions are also odd about $L$. The full-line solution from Module 3 preserves both odd symmetries and so vanishes at the endpoints. For two free ends use even extensions. The symmetry argument applies classically when the extended displacement is $C^2$ and velocity is $C^1$.

For instance an odd $C^2$ extension of the displacement requires $f(0)=f(L)=0$ and $f''(0)=f''(L)=0$. Its first derivatives match automatically. An odd $C^1$ extension of $g$ requires $g(0)=g(L)=0$. These conditions also follow from differentiating the fixed-end condition in time and using the wave equation at the corners when those derivatives extend continuously.

## A shape that only changes amplitude {#eigen}

For $u_{tt}=c^2u_{xx}$ on $(0,L)$ with fixed ends, try a nontrivial product $X(x)A(t)$. The equation gives $X''/X=A''/(c^2A)$ wherever the factors are nonzero. Fixing first a time with $A(t)$ nonzero and then a position with $X(x)$ nonzero in the original equation extends the separated equations across zeros. Call the common constant $-\lambda$. Then
$$
-X''=\lambda X,\qquad X(0)=X(L)=0,\qquad A''+c^2\lambda A=0.
$$
Take real functions. Multiply the spatial equation by $X$ and integrate by parts. The boundary term $[-X'X]_0^L$ vanishes, so $\lambda\int_0^L X^2=\int_0^L(X')^2$. Equality with $\lambda=0$ would force a constant, hence zero by the fixed ends. Thus every nonzero mode has $\lambda>0$.

The condition at $0$ removes the cosine in the general solution. At $L$ we need $\sin(\sqrt\lambda L)=0$. Hence for $n\ge1$,
$$
X_n(x)=\sin(n\pi x/L),\qquad
\lambda_n=(n\pi/L)^2,\qquad \omega_n=c n\pi/L .
$$
Each **normal mode** oscillates at angular frequency $\omega_n$. Its frequency in cycles per unit time is $\omega_n/(2\pi)=cn/(2L)$.

## Determine the amplitudes from both data {#synthesis}

The product-to-sum identity gives $\int_0^L X_nX_m\,\dd x=0$ for $m\ne n$ and $L/2$ for $m=n$. For a function $h\in L^2(0,L)$ put $h_n=(2/L)\int_0^L h(x)X_n(x)\,\dd x$. Projecting the displacement and velocity yields
$$
u_N(x,t)=\sum_{n=1}^N
\left(f_n\cos(\omega_n t)+\frac{g_n}{\omega_n}\sin(\omega_n t)\right)X_n(x).
$$
Differentiate at $t=0$ to see why the velocity coefficient must be divided by $\omega_n$. Each finite sum solves the equation exactly with the projected data. Completeness of the sine functions in $L^2(0,L)$ follows from Fourier completeness applied to the odd $2L$-periodic extension. In particular
$$
\int_0^L\abs h^2\,\dd x=\frac L2\sum_{n\ge1}\abs{h_n}^2.
$$
For the infinite series, $\sum_{n\ge1}(n^2\abs{f_n}+n\abs{g_n})<\infty$ is a convenient sufficient condition for uniform convergence of all derivatives through order two. Then termwise differentiation produces a classical solution for continuous compatible data. Weaker assumptions may give convergence in an energy norm even when second derivatives fail at some points.

## Pluck the string at its centre {#pluck}

Start from rest with a triangular displacement $f(x)=2hx/L$ up to $L/2$ and $f(x)=2h(L-x)/L$ afterwards, with $h>0$. Write $k_n=n\pi/L$. One integration by parts has no endpoint term and gives
$$
f_n=\frac2{L k_n}\int_0^L f'(x)\cos(k_nx)\,\dd x
=\frac{8h}{\pi^2 n^2}\sin(n\pi/2).
$$
The slope changes from $2h/L$ to $-2h/L$ at the centre. This explains why the two half-integrals add for odd modes. Every even mode vanishes by symmetry. The series for displacement converges uniformly by comparison with $\sum1/n^2$. The initial slope has a jump, so the smooth classical interpretation at that corner is unavailable.

For each finite sum orthogonality of both the sines and their cosine derivatives gives the conserved energy
$$
E_N=\frac12\int_0^L\big((u_N)_t^2+c^2(u_N)_x^2\big)\,\dd x
=\frac L4\sum_{n=1}^N(\omega_n^2 f_n^2+g_n^2).
$$
For the pluck the series on the right converges by comparison with $\sum1/n^2$. Applying the identity to differences of partial sums proves the velocity and spatial derivative sequences are Cauchy in $L^2$ uniformly in time. This is a precise sense in which the approximations converge in energy.

::: compute How many modes recover the energy?
Use $L=c=h=1$. The exact initial energy is $\frac12\int_0^1 4\,\dd x=2$. Compare the reconstructed centre height with the fraction of energy retained.
```python
from math import pi, fsum

for n in (1, 5, 21, 101):
    odd = range(1, n+1, 2)
    amplitude = [8/(pi*k)**2 for k in odd]
    centre = fsum(amplitude)
    energy = fsum((pi*k*a)**2 for k, a in zip(odd, amplitude))/4
    print(n, f"{centre:.6f}", f"{energy/2:.6f}")
```
```output
1 0.810569 0.810569
5 0.933056 0.933056
21 0.981591 0.981591
101 0.996027 0.996027
```
The columns coincide because both expressions reduce to $(8/\pi^2)\sum_{k\le N,\ k\in2\Z+1,\ k>0}1/k^2$ for this particular profile. The general energy formula is quadratic in the amplitudes.
:::

## Exercises {#exercises}

:::: exercise An initial velocity mode {#ex-4-1} ★
With $L=\pi$, $c=2$, take $f=0$ and $g(x)=6\sin(3x)$. Find the solution and its maximum absolute displacement.
::: solution
The angular frequency is $\omega_3=6$, so the solution is $\sin(6t)\sin(3x)$. The maximum absolute displacement is one, attained for example at $x=\pi/6$, $t=\pi/12$.
```check
ans = sin(6*t)*sin(3*x)
same(diff(ans,t,2),4*diff(ans,x,2))
same(diff(ans,t).subs(t,0),6*sin(3*x))
same(ans.subs({x:pi/6,t:pi/12}),1)
```
:::
::::

:::: exercise One fixed end and one free end {#ex-4-2} ★★
Find the allowed positive angular frequencies when $u(0,t)=0$ and $u_x(L,t)=0$. Is there a zero mode?
::: solution nocheck
The condition at zero gives $X=\sin(kx)$ up to scaling. At $L$ we require $\cos(kL)=0$, so $\omega_n=c(n+1/2)\pi/L$ for $n=0,1,\ldots$. A zero eigenvalue would give $X=ax+b$, and the two conditions force $b=a=0$.
:::
::::

:::: exercise Two free ends {#ex-4-3} ★★★
For two free ends derive the evolution of the mean displacement and explain why zero elastic energy does not force zero displacement.
::: solution nocheck
The mean $M(t)=L^{-1}\int_0^L u\,\dd x$ satisfies $M''=c^2[u_x(L,t)-u_x(0,t)]/L=0$. Thus $M(t)=\bar f+t\bar g$, where the bars are spatial means. A constant in space has $u_x=0$ and costs no elastic energy. It is precisely the zero mode missing under fixed ends.
:::
::::

## Check yourself {#quiz}

```quiz
? Which reflection enforces zero displacement?
- [x] Odd reflection
- [ ] Even reflection
- [ ] An arbitrary time shift
> Opposite amplitudes cancel at the fixed endpoint.

? Why is $g_n$ divided by $\omega_n$?
- [ ] To change the spatial period
- [ ] To make every mode have equal energy
- [x] Differentiation in time restores the factor $\omega_n$.
> The coefficient of this mode in the initial velocity must equal $g_n$.

? Which frequencies are missing when the symmetric triangular profile above is released from rest?
- [ ] All odd modes
- [x] All even modes
- [ ] Every mode except the fundamental
> The coefficients contain $\sin(n\pi/2)$.
```
