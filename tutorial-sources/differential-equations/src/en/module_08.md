---
title: Transport and waves
part: 3
minutes: 90
needs: Modules 3, 6 and 7, the multivariable chain rule
lead: Follow a moving signal, split a pulse into two travelling waves and compare a vibrating string with a cooling rod.
goals:
  - Follow a characteristic line to recover a transported signal
  - Derive the wave solution for specified displacement and velocity
  - Use mode frequencies and energy to compare waves with diffusion
---

## Ride with the signal {#characteristics}

Suppose a concentration profile moves along a straight pipe at constant speed $c>0$ with no mixing or reaction. A parcel starting at position $\xi$ is at $x=\xi+ct$ at time $t$. Its concentration remains fixed, so the chain rule gives

$$
0=\frac{d}{dt}u(\xi+ct,t)=cu_x+u_t .
$$

Each line $x=\xi+ct$ is a **characteristic** of this transport equation. Given $u(x,0)=f(x)$ on the real line, trace the characteristic through $(x,t)$ back to $x-ct$. This gives $u(x,t)=f(x-ct)$. The minus sign in the argument produces motion to the right. On a finite pipe the same backward line may reach the inlet before it reaches time zero, so inlet data are also needed.

::: example Transport with decay
Suppose instead $u_t+cu_x=-ku$ with $k>0$. Along the same characteristic we now have the scalar equation $U'=-kU$, giving $u(x,t)=e^{-kt}f(x-ct)$. For $c=2,k=1$ a unit peak initially at zero reaches $x=6$ at $t=3$ with height $e^{-3}$.
```check
U_=exp(-t)*exp(-(x-2*t)**2)
same(diff(U_,t)+2*diff(U_,x),-U_)
same(U_.subs({x:6,t:3}),exp(-3))
```
:::

## Two directions from one equation {#dalembert}

For small transverse displacements of an ideal string, the net transverse force per unit length is approximately proportional to curvature. The resulting **wave equation** $u_{tt}=c^2u_{xx}$ is second order in time. Specify both $u(x,0)=f(x)$ and $u_t(x,0)=g(x)$. First take $x$ on the entire real line and assume $f$ is twice continuously differentiable and $g$ once continuously differentiable.

Use coordinates $r=x-ct$, $s=x+ct$ and write $u(x,t)=V(r,s)$. Then $\partial_x=\partial_r+\partial_s$ and $\partial_t=-c\partial_r+c\partial_s$. Subtracting the second derivatives gives $u_{tt}-c^2u_{xx}=-4c^2V_{rs}$. Thus $V_{rs}=0$. The derivative $V_r$ is independent of $s$, so integration gives $V=F(r)+G(s)$.

At $t=0$ we need $F+G=f$ and $-cF'+cG'=g$. Integrate the latter from $x-ct$ to $x+ct$ and combine with the endpoint values of $f$. This yields **d'Alembert's formula**.

$$
u(x,t)=\frac{f(x-ct)+f(x+ct)}{2}
+\frac{1}{2c}\int_{x-ct}^{x+ct}g(\xi)\,d\xi .
$$

Only initial values within $[x-ct,x+ct]$ can affect this point. This **finite propagation speed** is visible in a pulse released from rest. With $g=0$, two half-height copies travel in opposite directions.

::: compute Follow a compact pulse
Use $f(x)=\max(0,1-x^2)^3$ and $c=1$. Each row gives the time and seven values from $x=-1.5$ to $1.5$ at spacing $0.5$. Predict when the centre first returns to zero.
```python
def pulse(x):
    return max(0, 1-x*x)**3

for t in (0, 0.5, 1, 1.5):
    values = [(pulse(i/2-t) + pulse(i/2+t))/2
              for i in range(-3, 4)]
    print(t, *(round(v, 4) for v in values))
```
```output
0 0.0 0.0 0.4219 1.0 0.4219 0.0 0.0
0.5 0.0 0.2109 0.5 0.4219 0.5 0.2109 0.0
1 0.2109 0.5 0.2109 0.0 0.2109 0.5 0.2109
1.5 0.5 0.2109 0.0 0.0 0.0 0.2109 0.5
```
At $t=1$ the two trailing edges meet at zero height. At later times an interval of zero displacement opens between the pulses.
:::

## A string with fixed ends {#standing}

On $0<x<L$ with $u(0,t)=u(L,t)=0$, separate variables again. The spatial modes $\sin(k_nx)$, $k_n=n\pi/L$, are the same as for [heat flow](module_07_EN.html#separation). Now each time coefficient satisfies $T_n''+c^2k_n^2 T_n=0$. A single mode with initial displacement coefficient $a_n$ and initial velocity coefficient $b_n$ is

$$
\left(a_n\cos(ck_nt)+\frac{b_n}{ck_n}\sin(ck_nt)\right)
\sin(k_nx).
$$

Each mode is a **standing wave**. Its nodes stay fixed. The factor $1/(ck_n)$ ensures differentiation gives the prescribed initial velocity. Finite sums always work for matching finite sine data. Infinite sums require convergence checks on the data and derivatives.

::: example Energy moves between two forms
For a sufficiently smooth solution define $E=\tfrac12\int_0^L(u_t^2+c^2u_x^2)\,dx$. Differentiating, substituting the PDE and integrating by parts gives $E'=c^2[u_tu_x]_0^L=0$ because both endpoints remain fixed. For $L=\pi,c=1$ and $u=\sin x\cos t$, the two contributions are $(\pi/4)\sin^2t$ and $(\pi/4)\cos^2t$. Their sum never changes.
```check
mode_=sin(x)*cos(t)
same(diff(mode_,t,2),diff(mode_,x,2))
E1_=integrate(diff(mode_,t)**2/2,(x,0,pi))
E2_=integrate(diff(mode_,x)**2/2,(x,0,pi))
same(E1_,pi*sin(t)**2/4)
same(E1_+E2_,pi/4)
```
:::

## Compare one initial shape in two models {#project}

Take $L=\pi$, $c=\kappa=1$ and $f(x)=\sin x+\tfrac14\sin(3x)$. Use zero initial velocity for the string. Derive both solutions and compare their midpoint values at $t=0,\pi/2,\pi,2\pi$. Verify the PDE and boundary conditions by differentiation. Explain whether a zero midpoint reading implies zero energy. Then replace the third mode by the fifth and predict which model loses the extra detail first.

::: tip
At $t=\pi/2$ both string displacement modes vanish everywhere. Differentiate in time before drawing conclusions about the motion. The heat solution in [Module 7](module_07_EN.html#separation) has positive midpoint temperature at every finite nonnegative time.
:::

::: widget name=heat-vs-wave
At $t=\pi/2$, compare the third and second modes. Move the sensor away from the midpoint before deciding whether the whole string is straight. Then check what returns to its initial value at $t=2\pi$.
:::

### A worked comparison {#comparison}

Let the integer $n>1$ index the added mode. The rod temperature $U$ and string displacement $V$ are

$$
\begin{aligned}
U(x,t)&=e^{-t}\sin x+\tfrac14 e^{-n^2t}\sin(nx),\\
V(x,t)&=\cos t\sin x+\tfrac14\cos(nt)\sin(nx).
\end{aligned}
$$

Each spatial factor vanishes at both ends. Its second derivative introduces $-j^2$ for $j=1,n$. This matches one time derivative of $e^{-j^2t}$ and two of $\cos(jt)$. The time factors start at 1, and those for the string have zero initial slope. With $n=3$, the midpoint readings are therefore

| $t$ | $U(\pi/2,t)$ | $V(\pi/2,t)$ |
|---|---|---|
| $0$ | $3/4$ | $3/4$ |
| $\pi/2$ | $e^{-\pi/2}-e^{-9\pi/2}/4$ | $0$ |
| $\pi$ | $e^{-\pi}-e^{-9\pi}/4$ | $-3/4$ |
| $2\pi$ | $e^{-2\pi}-e^{-18\pi}/4$ | $3/4$ |

Squaring the velocity and integrating kills the cross term by orthogonality. The same holds for the cosine factors in the gradient. Hence kinetic energy $K$ and total energy $E$ satisfy

$$
K=\frac\pi4\left(\sin^2t+\frac{n^2}{16}\sin^2(nt)\right),\qquad
E=\frac\pi4\left(1+\frac{n^2}{16}\right).
$$

At the first zero reading for the third-mode example, the string is straight and $K=E=25\pi/64$. With $n=2$ the same midpoint reading conceals a curved string, since at that instant $V(x,\pi/2)=-\sin(2x)/4$. Changing from the third mode to the fifth changes heat decay from $e^{-9t}$ to $e^{-25t}$. On the string it gives a faster oscillation with the same displacement amplitude. Each mode recovers its initial displacement after $2\pi$.
```check
for j_ in (2,3,5):
    U_=exp(-t)*sin(x)+exp(-j_**2*t)*sin(j_*x)/4
    V_=cos(t)*sin(x)+cos(j_*t)*sin(j_*x)/4
    same(diff(U_,t),diff(U_,x,2))
    same(diff(V_,t,2),diff(V_,x,2))
    same(diff(V_,t).subs(t,0),0)
    same(U_.subs(t,0),V_.subs(t,2*pi))
    if j_==3:
        same([V_.subs({x:pi/2,t:z_}) for z_ in (0,pi/2,pi,2*pi)],
             [Rational(3,4),0,-Rational(3,4),Rational(3,4)])
        same(integrate(diff(V_,t).subs(t,pi/2)**2/2,(x,0,pi)),25*pi/64)
```

## Exercises {#exercises}

:::: exercise Arrival time {#ex-8-1} ★
For $u_t+3u_x=0$ with $f(x)=e^{-(x-2)^2}$, when does the peak reach $x=14$?
::: solution
The peak follows $x=2+3t$. Solving $14=2+3t$ gives $t=4$.
```check
same(solve(2+3*t-14,t),[4])
```
:::
::::

:::: exercise Motion from velocity alone {#ex-8-2} ★★
On the whole line take $c=1,f=0,g(x)=\cos x$. Use d'Alembert's formula and check both initial data.
::: solution
The integral gives $(\sin(x+t)-\sin(x-t))/2=\cos x\sin t$. Its initial displacement is zero and its initial time derivative is $\cos x$.
```check
trial_=integrate(cos(s),(s,x-t,x+t))/2
same(trial_,cos(x)*sin(t))
same([trial_.subs(t,0),diff(trial_,t).subs(t,0)],[0,cos(x)])
```
:::
::::

:::: exercise The midpoint can miss a whole mode {#ex-8-3} ★★★
For a string of length $\pi$ with $c=1$, give a nonzero fixed-end solution that a displacement sensor at the midpoint can never detect. Where could a second sensor detect it?
::: solution
Use $u=\sin(2x)\cos(2t)$. The midpoint is a node because $\sin(\pi)=0$. At $x=\pi/4$ the signal is $\cos(2t)$, visible except at its isolated zeros.
```check
W_=sin(2*x)*cos(2*t)
same(diff(W_,t,2),diff(W_,x,2))
same([W_.subs(x,r_) for r_ in [pi/2,pi/4]],[0,cos(2*t)])
```
:::
::::

## Check yourself {#quiz}

```quiz
? For $c>0$, which formula translates any initial profile $f$ to the right at speed $c$?
- [ ] $f(x+ct)$
- [x] $f(x-ct)$
- [ ] $f(x)e^{-ct}$
> A feature initially at zero moves to $x=ct$.

? Which data enter the integral in d'Alembert's formula here?
- [x] Initial velocity
- [ ] Initial displacement
- [ ] Final displacement
> The displacements contribute through the two endpoint evaluations.

? How does the angular frequency of a fixed-end string mode vary with its index?
- [ ] It is constant.
- [ ] It grows quadratically.
- [x] It grows linearly.
> The frequency is $cn\pi/L$.
```
