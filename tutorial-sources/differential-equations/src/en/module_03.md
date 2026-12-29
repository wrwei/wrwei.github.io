---
title: Oscillations and resonance
part: 1
minutes: 75
needs: Module 2, complex numbers and trigonometry
lead: A spring can return slowly, oscillate or build up motion under repeated pushing. Find the parameters that separate these behaviours.
goals:
  - Solve a homogeneous second-order equation using its characteristic roots
  - Track mechanical energy and distinguish three damping regimes
  - Calculate the forced amplitude and identify two different meanings of resonance
---

## From a force balance to an equation {#spring}

Let $x$ be displacement from equilibrium. A spring of stiffness $k>0$ pulls with force $-kx$. A viscous damper of coefficient $c\ge0$ resists motion with force $-cx'$. For a mass $m>0$ and an applied force $F(t)$, Newton's law gives

$$
mx''+cx'+kx=F(t).
$$

Set $2\gamma=c/m$, $\omega_0^2=k/m$ and $f=F/m$. We use angular frequencies throughout this module, with $\omega_0>0$ the natural angular frequency. Two initial data, displacement $x(0)$ and velocity $x'(0)$, determine the motion for continuous forcing. Multiplying the original equation by $x'$ produces an independent check on any calculation.

$$
\frac{d}{dt}\left(\frac{m(x')^2}{2}+\frac{kx^2}{2}\right)
=F(t)x'-c(x')^2.
$$

The two terms in parentheses are kinetic and spring energy. Without forcing the total cannot increase. With forcing, the product of force and velocity measures the rate at which work enters the system.

## Read the roots {#damping}

For $f=0$ try $x=e^{rt}$. The **characteristic equation** is $r^2+2\gamma r+\omega_0^2=0$. Each distinct root gives an independent exponential solution. Because the equation is linear and homogeneous, linear combinations remain solutions.

- **Overdamped**, $\gamma>\omega_0$. Two real negative roots $r_\pm=-\gamma\pm\sqrt{\gamma^2-\omega_0^2}$ give $x=Ae^{r_+t}+Be^{r_-t}$.
- **Critically damped**, $\gamma=\omega_0$. Setting $x=e^{-\gamma t}u(t)$ reduces the equation to $u''=0$. Hence $x=(A+Bt)e^{-\gamma t}$.
- **Oscillatory**, $0\le\gamma<\omega_0$. The roots $-\gamma\pm i\omega_d$, with $\omega_d=\sqrt{\omega_0^2-\gamma^2}$, give $x=e^{-\gamma t}(A\cos\omega_d t+B\sin\omega_d t)$. The case $\gamma=0$ is undamped, while $0<\gamma<\omega_0$ gives underdamping.

::: example Released from rest
For $x''+2x'+5x=0$ the roots are $-1\pm2i$. Set $x(0)=1$ and $x'(0)=0$. The first condition gives $A=1$. The product rule gives $x'(0)=-A+2B$, hence $B=1/2$. The motion is

$$
x(t)=e^{-t}(\cos 2t+\tfrac12\sin 2t).
$$
```check
X_=exp(-t)*(cos(2*t)+sin(2*t)/2)
same(diff(X_,t,2)+2*diff(X_,t)+5*X_,0)
same([X_.subs(t,0),diff(X_,t).subs(t,0)],[1,0])
```
:::

## Drive the oscillator {#resonance}

With forcing $f_0\cos(\omega t)$, $f_0>0$, solve first for the complex forcing $f_0e^{i\omega t}$ and take the real part. Substituting $x_p=Ce^{i\omega t}$ yields

$$
(\omega_0^2-\omega^2+2i\gamma\omega)C=f_0.
$$

For $\gamma>0$, every free solution decays, leaving a steady response (constant when $\omega=0$) with amplitude

$$
|C|=\frac{f_0}{\sqrt{(\omega_0^2-\omega^2)^2+4\gamma^2\omega^2}}.
$$

Maximise this amplitude for $\omega\ge0$ by minimising its squared denominator as a quadratic in $z=\omega^2$. The unconstrained minimum is $z=\omega_0^2-2\gamma^2$. A positive-frequency peak exists only if $\gamma<\omega_0/\sqrt2$. Its frequency differs from the free oscillation frequency $\omega_d$.

::: compute Locate the peak
Take $f_0=1,\omega_0=2$. For each damping rate print the peak frequency, peak amplitude and amplitude at the natural frequency.
```python
from math import hypot, sqrt

def amplitude(w, gamma):
    return 1/hypot(4-w*w, 2*gamma*w)

for gamma in (0.1, 0.5, 1):
    peak = sqrt(max(0, 4-2*gamma**2))
    values = peak, amplitude(peak, gamma), amplitude(2, gamma)
    print(gamma, *(round(v, 4) for v in values))
```
```output
0.1 1.995 2.5031 2.5
0.5 1.8708 0.5164 0.5
1 1.4142 0.2887 0.25
```
:::

::: example An undamped drive at exactly the natural frequency
For $x''+4x=\cos(2t)$ the complex coefficient equation becomes $0C=1$. The trial oscillation is itself a free solution. Multiply a sine by $t$ instead. Twice differentiating $t\sin(2t)$ and adding four times the same function gives $4\cos(2t)$. Thus for zero initial displacement and velocity,

$$
x(t)=\tfrac14 t\sin(2t).
$$

The oscillation envelope grows linearly. At times $t=n\pi$ with $n=0,1,\ldots$, we have $x=0$ and $x'=t/2$. The energy per unit mass at these times grows as $t^2/8$, even though instantaneous input power can change sign. This is undamped resonance.
```check
res_=t*sin(2*t)/4
same(diff(res_,t,2)+4*res_,cos(2*t))
same([res_.subs(t,0),diff(res_,t).subs(t,0)],[0,0])
```
:::

## Where does the input power go? {#phase}

Take $\gamma>0$ again. The complex coefficient also records the delay of the displacement behind the forcing. Write $C=Ae^{-i\phi}$ with $A=|C|$. The argument $\phi$ of the complex denominator $\omega_0^2-\omega^2+2i\gamma\omega$ lies in $[0,\pi]$. This determines the quadrant even when $\omega>\omega_0$ and the real part of the denominator is negative.

$$
x_p(t)=A\cos(\omega t-\phi),\qquad
\phi=\operatorname{atan2}(2\gamma\omega,\omega_0^2-\omega^2).
$$

::: widget name=drive-response
Here $f_0=1$ and $\omega_0=2$. Keep $\omega=2$ and vary the damping. Does the phase lag change? Then follow the peak in displacement amplitude as you increase damping.
:::

At $\omega=\omega_0$ the denominator is positive imaginary, so $\phi=\pi/2$. Displacement lags by a quarter period. **Velocity** is then in phase with the applied force. For any $\omega>0$ in steady state, energy returns to its starting value each cycle. The average input power therefore equals the average dissipation,

$$
\langle F x'\rangle=c\langle(x')^2\rangle
=\frac{cA^2\omega^2}{2}
=\frac{cf_0^2}{2\left[(\omega_0^2/\omega-\omega)^2+4\gamma^2\right]}.
$$

The last expression peaks exactly at $\omega_0$. Thus changing the question from largest displacement to most power absorbed changes which driving frequency to choose.
```check
g_,w_,w0_=symbols("g_ w_ w0_",positive=True)
D_=(w0_**2-w_**2)**2+4*g_**2*w_**2
same(D_/w_**2,(w0_**2/w_-w_)**2+4*g_**2)
same(integrate(sin(t)**2,(t,0,2*pi))/(2*pi),Rational(1,2))
```

## Exercises {#exercises}

:::: exercise Two decay rates {#ex-3-1} ★
Solve $x''+5x'+6x=0$ with $x(0)=1,x'(0)=0$.
::: solution
The roots are $-2,-3$. From $A+B=1$ and $-2A-3B=0$ obtain $A=3,B=-2$, giving $3e^{-2t}-2e^{-3t}$.
```check
same(solve([a+b-1,-2*a-3*b],[a,b]),{a:3,b:-2})
same(factor(x**2+5*x+6),(x+2)*(x+3))
```
:::
::::

:::: exercise One repeated root {#ex-3-2} ★★
Find the critically damped solution of $x''+4x'+4x=0$ with $x(0)=0,x'(0)=1$. When does it reach its maximum for $t\ge0$?
::: solution
Write $(A+Bt)e^{-2t}$. The conditions give $A=0,B=1$. Its derivative $(1-2t)e^{-2t}$ changes sign from positive to negative at $t=1/2$.
```check
U_=t*exp(-2*t)
same(diff(U_,t,2)+4*diff(U_,t)+4*U_,0)
same(diff(U_,t),(1-2*t)*exp(-2*t))
```
:::
::::

:::: exercise An oscillation without a positive-frequency peak {#ex-3-3} ★★★
Take $\omega_0=2,\gamma=3/2$. Does the free system oscillate? At which nonnegative frequency is the forced amplitude largest?
::: solution
The free frequency is $\sqrt{4-9/4}=\sqrt7/2$. The squared denominator is $(4-z)^2+9z=16+z+z^2$ with $z=\omega^2$. It increases on $z\ge0$, so the largest forced amplitude occurs at zero frequency.
```check
same(sqrt(4-Rational(9,4)),sqrt(7)/2)
same((4-z)**2+9*z,16+z+z**2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? How many independent initial values determine this second-order motion?
- [ ] One
- [x] Two
- [ ] Three
> We specify position and velocity.

? What is conserved when $F=0$ and $c=0$?
- [ ] Displacement
- [ ] Velocity
- [x] Mechanical energy
> Both terms in the energy derivative vanish.

? What signals exact undamped resonance for sinusoidal forcing?
- [x] A growing envelope at the natural frequency
- [ ] A repeated negative characteristic root
- [ ] A constant equilibrium
> The drive coincides with a free mode and produces a term proportional to time times a sinusoid.
```
