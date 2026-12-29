---
title: Constraints and Lagrange’s equations
part: 3
minutes: 100
needs: Modules 1–2, multivariable chain rule and integration by parts
lead: Choose coordinates that already satisfy a constraint. Then derive the equation of motion without calculating each reaction force.
goals:
  - Distinguish a virtual displacement from actual motion
  - Derive Lagrange’s equations and the fixed-endpoint variation
  - Analyse a bead on a rotating hoop and identify its conserved quantity
---

## Which displacements are available? {#virtual}

A pendulum bob in a plane has two Cartesian coordinates but one degree of freedom. With a rod of length $\ell$ and upward vertical coordinate $y$, use $x=\ell\sin\theta$, $y=-\ell\cos\theta$. The condition $x^2+y^2=\ell^2$ then holds identically. The infinitesimal change $\delta\mathbf r=\ell(\cos\theta,\sin\theta)\delta\theta$ is tangent to the circle. A radial reaction is perpendicular to this displacement.

More generally suppose smooth position constraints can locally be solved by independent coordinates $q_1,\ldots,q_d$, so each particle has position $\mathbf r_i(q,t)$. Assume the coordinate derivatives span the allowed tangent space and have full rank. Such constraints are called holonomic. At a fixed instant the **virtual displacement** and the actual velocity are
$$
\delta\mathbf r_i=\sum_j\frac{\partial\mathbf r_i}{\partial q_j}\delta q_j,\qquad
\mathbf v_i=\sum_j\frac{\partial\mathbf r_i}{\partial q_j}\dot q_j+\frac{\partial\mathbf r_i}{\partial t}.
$$
For ideal constraints the reactions $\mathbf R_i$ satisfy $\sum_i\mathbf R_i\cdot\delta\mathbf r_i=0$ for every virtual displacement. If the constraint itself moves, the last term in the velocity can still permit nonzero power from the reactions.

## Project Newton’s equations {#lagrange}

Let the applied forces derive from a smooth potential $U$ depending on positions and possibly time. Use the same letter for its expression in $q,t$. Project $m_i\mathbf a_i=-\nabla_i U+\mathbf R_i$ onto the $q_j$ direction and sum. The ideal reactions drop out, giving
$$
\sum_i m_i\mathbf a_i\cdot\frac{\partial\mathbf r_i}{\partial q_j}
=-\frac{\partial U}{\partial q_j}.
$$
For $K=\sum_i m_i\norm{\mathbf v_i}^2/2$, note that $\partial\mathbf v_i/\partial\dot q_j=\partial\mathbf r_i/\partial q_j$. Also $\dd(\partial\mathbf r_i/\partial q_j)/\dd t=\partial\mathbf v_i/\partial q_j$ by equality of mixed partials. Applying the product rule,
$$
\begin{aligned}
\frac{\dd}{\dd t}\frac{\partial K}{\partial\dot q_j}
&=\frac{\dd}{\dd t}\sum_i m_i\mathbf v_i\cdot\frac{\partial\mathbf r_i}{\partial q_j}\\
&=\sum_i m_i\mathbf a_i\cdot\frac{\partial\mathbf r_i}{\partial q_j}
+\frac{\partial K}{\partial q_j}.
\end{aligned}
$$
Combine these identities and set $L=K-U$, the Lagrangian. Then
$$
\frac{\dd}{\dd t}\frac{\partial L}{\partial\dot q_j}
-\frac{\partial L}{\partial q_j}=0.
$$
If $q_j$ is absent from $L$ it is called cyclic, and its conjugate momentum $p_j=\partial L/\partial\dot q_j$ is constant. For a central potential in polar coordinates the angle is cyclic and $p_\theta=mr^2\dot\theta$.

## The same equation from a stationary action {#action}

For a smooth path define the action $S[q]=\int_a^b L(q,\dot q,t)\,\dd t$. Compare with $q+\epsilon\eta$ where $\eta$ is any smooth perturbation vanishing at both ends. Differentiating at $\epsilon=0$ and integrating the $\dot\eta$ terms by parts gives
$$
\left.\frac{\dd}{\dd\epsilon}S[q+\epsilon\eta]\right|_{\epsilon=0}
=\int_a^b\sum_j\left(\frac{\partial L}{\partial q_j}
-\frac{\dd}{\dd t}\frac{\partial L}{\partial\dot q_j}\right)\eta_j\,\dd t .
$$
The endpoint term $\sum_j[p_j\eta_j]_a^b$ vanishes. If any continuous coefficient inside the integral were positive at one interior point, a nonzero nonnegative perturbation supported in a small neighbourhood in that component would give a positive variation. The negative case is analogous. Hence stationarity for all such perturbations is equivalent to Lagrange's equations. It says nothing by itself about the sign of the second variation.

## A driven constraint {#hoop}

Rotate a smooth vertical circular hoop of radius $R$ at prescribed constant angular speed $\Omega$ about its vertical diameter. A bead slides freely. With $\theta$ measured from the bottom, its height relative to the centre is $-R\cos\theta$ and its horizontal coordinates are $R\sin\theta(\cos\Omega t,\sin\Omega t)$. The velocity due to sliding is orthogonal to that due to rotation, so
$$
L=\tfrac12mR^2(\dot\theta^2+\Omega^2\sin^2\theta)+mgR\cos\theta,\qquad
\ddot\theta=\sin\theta(\Omega^2\cos\theta-g/R).
$$
The bottom is linearly oscillatory for $\Omega^2<g/R$ and unstable for $\Omega^2>g/R$. To see the instability directly, fix a small $\delta>0$ with $\Omega^2\cos\delta>g/R$. Release the bead from rest at any $0<\theta_0<\delta$. Until $\theta$ reaches $\delta$ the acceleration is at least $\sin\theta_0(\Omega^2\cos\delta-g/R)>0$ if $\delta<\pi/2$. So it exits that neighbourhood in finite time, however close to the bottom it starts. Here two further equilibria appear with $\cos\theta_*=g/(R\Omega^2)$. Differentiating the right side at either gives $-\Omega^2\sin^2\theta_*<0$, so both have oscillatory linearisation.

Multiplying the equation by $mR^2\dot\theta$ and integrating gives the constant
$$
E_L=\tfrac12mR^2\dot\theta^2-\tfrac12mR^2\Omega^2\sin^2\theta-mgR\cos\theta .
$$
The difference between the bead's mechanical energy $K+U$ and $E_L$ is $mR^2\Omega^2\sin^2\theta$, which can change. The drive maintaining the hoop speed can transfer energy to the bead.

::: compute Follow the stable positions
Use $g/R=1$. Print the angular speed, one stable angle in degrees and the angular frequency of small oscillations obtained by linearising there.
```python
from math import acos, degrees, sqrt, sin

for omega in (0, 0.8, 1, 1.2, 2, 5):
    if omega <= 1:
        angle = 0
        frequency = sqrt(1-omega**2)
    else:
        angle = acos(1/omega**2)
        frequency = omega*sin(angle)
    print(omega, f"{degrees(angle):.3f}", f"{frequency:.4f}")
```
```output
0 0.000 1.0000
0.8 0.000 0.6000
1 0.000 0.0000
1.2 46.017 0.8635
2 75.522 1.9365
5 87.708 4.9960
```
Why call these angles stable? Let $W(\theta)$ be the part of $E_L$ independent of velocity, and write the equation as $\ddot\theta=F(\theta)$. Then $W''(\theta_*)=-mR^2F'(\theta_*)$. Where the linearisation is oscillatory, this is positive. Hence $E_L$ has a strict local minimum at $(\theta_*,0)$, and nearby trajectories are trapped by energy conservation as in Exercise 2. At the threshold the linear coefficient vanishes. Exercise 2 settles the stability question using the full equation.
:::

## Exercises {#exercises}

:::: exercise Bring back the pendulum {#ex-5-1} ★
Set $\Omega=0$. Recover the pendulum equation and the small-angle period from Module 2.
::: solution nocheck
The equation becomes $\ddot\theta=-(g/R)\sin\theta$. To first order $\ddot\theta+(g/R)\theta=0$, so the period tends to $2\pi\sqrt{R/g}$. The constant $E_L$ now agrees with the mechanical energy for the chosen height origin.
:::
::::

:::: exercise The threshold {#ex-5-2} ★★
At $\Omega^2=g/R$, show that the bottom is stable despite the vanishing angular frequency in the linearised model.
::: solution
The effective potential in $E_L$ differs from its bottom value by $mgR(1-\cos\theta)^2/2$. It has a strict local minimum of order four. For any sufficiently small ball centred at the equilibrium, the conserved excess energy has a positive minimum on its boundary. Data sufficiently close to rest have smaller excess energy and cannot cross that boundary.
```check
same(trigsimp(1-cos(x)-sin(x)**2/2-(1-cos(x))**2/2),0)
same(series((1-cos(x))**2/2,x,0,6).removeO(),x**4/8)
```
:::
::::

:::: exercise A stationary path with lower-action neighbours {#ex-5-3} ★★★
For $L=(\dot q^2-\omega^2q^2)/2$, $\omega>0$, consider $q=0$ on $[0,T]$. Find the action of $q_\epsilon=\epsilon\sin(\pi t/T)$ and explain what happens if $T>\pi/\omega$.
::: solution
Each squared sine or cosine integrates to $T/2$. Hence $S[q_\epsilon]=\epsilon^2T[(\pi/T)^2-\omega^2]/4$, negative for nonzero $\epsilon$ under the stated condition. Although $q=0$ solves the equations and has zero action, arbitrarily small perturbations can lower it.
```check
same(integrate(sin(pi*x)**2,(x,0,1)),S.Half)
same(integrate(cos(pi*x)**2,(x,0,1)),S.Half)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What stays fixed when defining a virtual displacement?
- [ ] Every coordinate
- [x] The instant of time
- [ ] The mechanical energy
> Vary the coordinates within the constraints at the chosen time.

? Which condition guarantees conservation of $p_j$ in these equations?
- [x] $\partial L/\partial q_j=0$ identically
- [ ] $q_j=0$ initially
- [ ] $U=0$ at one point
> Lagrange's equation identifies $\dot p_j$ with $\partial L/\partial q_j$.

? A rotating ideal constraint can supply power because of which term?
- [ ] $\delta t$ in a virtual displacement
- [ ] A friction force required in every case
- [x] $\partial\mathbf r_i/\partial t$ in the actual velocity
> Virtual work can vanish while the constraint moves.
```
