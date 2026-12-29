---
title: Existence by the direct method
part: 3
minutes: 120
needs: Modules 1–5, Lebesgue integration and Hilbert space weak convergence
lead: A point load creates a corner. Prove existence in a space that admits corners and identify exactly what can fail if the class of curves is too small.
goals:
  - Construct a bounded minimising sequence by coercivity
  - Extract a uniformly convergent subsequence with weakly convergent slopes
  - Use lower semicontinuity to prove attainment and recognise failure cases
---

## Solve before differentiating {#space}

A stationary equation is useful once we know what kind of object might solve it. The **direct method** starts instead with the infimum of a functional. Choose a sequence whose energies approach that infimum, find a limit inside the admissible class and prove that the energy cannot jump upwards at the limit.

On the unit interval we use $H_0^1(0,1)$, represented here by absolutely continuous functions $u$ with zero endpoint values and $u'\in L^2(0,1)$. In one dimension such a function obeys
$$
u(x)=\int_0^x u'(s)\,\dd s,\qquad
\abs{u(x)-u(y)}\le\norm{u'}_2\sqrt{\abs{x-y}} .
$$
The second inequality is Cauchy–Schwarz on the interval between $x$ and $y$. It implies $\norm u_\infty\le\norm{u'}_2$, so evaluation at a point is a bounded linear functional in the derivative norm. A continuous piecewise linear curve with finitely many pieces and zero endpoints belongs to this space. Its derivative need only exist almost everywhere.

Consider the energy with measurable stiffness $0<k_0\le k(x)\le k_1<\infty$ almost everywhere, a load $f\in L^2(0,1)$ and one point load $P\in\R$ at $0<c<1$,
$$
J[u]=\tfrac12\int_0^1 k u'^2\,\dd x-\int_0^1 fu\,\dd x-Pu(c).
$$

## Coercivity keeps competitors bounded {#coercivity}

Write $s=\norm{u'}_2$. The load terms have combined magnitude at most $(\norm f_2+\abs P)s$ since $\norm u_2\le\norm u_\infty$ on the unit interval. Hence
$$
J[u]\ge\frac{k_0}{2}s^2-(\norm f_2+\abs P)s .
$$
This quadratic is bounded below and tends to infinity with $s$. The latter property is coercivity. The infimum $m$ is finite since $J[0]=0$. Choose $u_j$ with $m\le J[u_j]\le m+1/j$. They all lie in the sublevel $J\le1$, so the bound gives a common constant $M$ with $\norm{u_j'}_2\le M$.

## Compactness in one dimension {#compact}

A bounded sequence in the Hilbert space $L^2(0,1)$ has a weakly convergent subsequence. Apply this fact to the slopes, relabelling so $u_j'\rightharpoonup v$. This means $\int u_j'\phi\to\int v\phi$ for every $\phi\in L^2$. To recall the argument, take a countable orthonormal basis, extract a diagonal subsequence along which every coefficient converges, and use the uniform squared-norm bound to see that the limiting coefficients are square summable. They define $v$ of norm at most $M$. Approximating any test function by finite basis sums and applying Cauchy–Schwarz proves weak convergence.

Test with $\phi=\mathbf 1_{[0,x]}$ for each $x$. Then $u_j(x)\to u(x)=\int_0^x v(s)\,\dd s$. Both endpoints remain zero, so $u\in H_0^1$ with $u'=v$ almost everywhere. In fact convergence is uniform. On a finite mesh the pointwise errors at all mesh points tend to zero together. At a point within $\delta$ of a mesh point the additional error is at most $2M\sqrt\delta$ by the previous estimate for $u_j$ and $u$. First choose a fine mesh, then take $j$ large.

## Pass the energy to the limit {#lower}

Uniform convergence gives convergence of the load terms, since $f\in L^1$ on this interval and the point values converge. For the slope term use
$$
\int k u_j'^2=\int k u'^2+2\int k u'(u_j'-u')+\int k(u_j'-u')^2 .
$$
The middle term tends to zero by weak convergence tested against $ku'\in L^2$. The last is nonnegative. Thus $J[u]\le\liminf J[u_j]=m$, the required **lower semicontinuity** inequality along this sequence. Since $u$ is admissible, $J[u]\ge m$ and equality follows. The minimiser is unique. If two distinct functions minimised, their midpoint would lower the mean energy by $\int k(u'-v')^2/8>0$.

## A corner selected by a point load {#point}

Set $k=1$, $f=0$, $P=1$. Try the continuous tent
$$
u_*(x)=
\begin{cases}
(1-c)x,&x\le c,\\
c(1-x),&x\ge c .
\end{cases}
$$
Its slopes differ by one. For any $\eta\in H_0^1$, integrating separately on each side gives $\int u_*'\eta'=(1-c)\eta(c)+c\eta(c)=\eta(c)$. This is exactly the weak stationarity condition. As in Module 1 the energy difference is $\norm{\eta'}_2^2/2$. The unique minimiser has a corner at $c$. For $0<d<\min(c,1-c)$ replace its slope on $[c-d,c+d]$ by the straight line joining the two slope values. Integrating from zero gives a $C^1$ competitor with unchanged endpoints because the mean slope on the edited interval is unchanged. The two triangular slope errors have heights $1/2$ and widths $d$, so the energy gap is $d/12$. Thus $C^1$ competitors approach the same infimum, yet none can attain it because the unique tent is outside that class.

::: compute Resolve the point load on a grid
Take $c=1/2$. Interpolate the exact solution linearly at the grid nodes. Compare the energy with the exact minimum $-1/8$ for both even and odd interval counts.
```python
from math import fsum

for n in (3, 4, 7, 8, 15, 16, 31):
    y = [min(i,n-i)/(2*n) for i in range(n+1)]
    middle = (y[n//2]+y[(n+1)//2])/2
    strain = n*fsum((b-a)**2 for a,b in zip(y,y[1:]))/2
    gap = strain-middle+1/8
    print(n, f"{middle:.6f}", f"{gap:.6f}")
```
```output
3 0.166667 0.041667
4 0.250000 0.000000
7 0.214286 0.017857
8 0.250000 0.000000
15 0.233333 0.008333
16 0.250000 0.000000
31 0.241935 0.004032
```
Even counts place a node at the corner and reproduce the exact piecewise linear solution. Odd counts flatten the tent over one interval. The slope error on that interval has magnitude $1/2$, so the energy gap is $1/(8n)$.
:::

## Exercises {#exercises}

:::: exercise A point load of arbitrary strength {#ex-6-1} ★
For $k=1$, $f=0$ and real $P$, find the minimiser and minimum energy.
::: solution
Multiply the unit tent by $P$. Its derivative norm squared is $P^2[c(1-c)^2+(1-c)c^2]=P^2c(1-c)$. The point value is $Pc(1-c)$, so the energy is $-P^2c(1-c)/2$. The scaled weak equation proves stationarity and the positive remainder proves minimality.
```check
same(c*(1-c)**2+(1-c)*c**2,c*(1-c))
same(x**2*c*(1-c)/2-x*x*c*(1-c),-x**2*c*(1-c)/2)
```
:::
::::

:::: exercise Weak convergence can lose slope energy {#ex-6-2} ★★
For $u_n(x)=\sin(n\pi x)/(n\pi)$ show that $u_n\to0$ uniformly and $u_n'\rightharpoonup0$ in $L^2$, although $\norm{u_n'}_2^2=1/2$.
::: solution nocheck
The uniform norm is bounded by $1/(n\pi)$. The slopes are $\cos(n\pi x)$, an orthogonal family of squared norm $1/2$. For each fixed $L^2$ test function the coefficients against the normalised family are square summable by Bessel's inequality, hence tend to zero. The slope energies need not converge to the energy of the weak limit.
:::
::::

:::: exercise Loss of coercivity {#ex-6-3} ★★★
Minimise $\int_0^1x^2u'^2\,\dd x$ among absolutely continuous functions with square integrable slopes and $u(0)=0$, $u(1)=1$. Try $u_n(x)=\min(nx,1)$.
::: solution
The energy is $n^2\int_0^{1/n}x^2\,\dd x=1/(3n)$, while $\norm{u_n'}_2^2=n$. The infimum is zero. Attaining zero would require $u'=0$ almost everywhere, forcing $u$ constant and contradicting the endpoints. The stiffness lacks a positive uniform lower bound.
```check
same(n**2*integrate(x**2,(x,0,1/n)),1/(3*n))
same(n**2*integrate(1,(x,0,1/n)),n)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which estimate gives uniform control of function values from slope bounds here?
- [ ] $\norm u_\infty\le\abs{u(1)}$
- [x] $\norm u_\infty\le\norm{u'}_2$
- [ ] $\norm u_\infty=\norm{u'}_2$ for every curve
> Integrate from the fixed zero endpoint and use Cauchy–Schwarz.

? Which inequality is useful when taking a limit of a minimising sequence?
- [x] $J[u]\le\liminf J[u_j]$
- [ ] $J[u]\ge\limsup J[u_j]$ alone
- [ ] $J[u]>J[u_j]$ for every $j$
> The limiting energy must stay at or below the target infimum to prove attainment.

? What feature allows the tent to minimise the point-load energy?
- [ ] Its slope is continuous at the peak.
- [ ] The point load has zero strength.
- [x] A slope jump is compatible with square integrable derivatives.
> The weak equation records the jump through the point evaluation.
```
