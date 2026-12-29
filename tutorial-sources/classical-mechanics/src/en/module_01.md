---
title: Motion and Newton’s laws
part: 1
minutes: 75
needs: Vectors, differentiation and elementary integration
lead: Translate a description of motion into a differential equation, choose units that expose the time scale and check the answer against limiting cases.
goals:
  - Distinguish position, velocity, speed and acceleration
  - Choose an inertial frame and construct a force balance
  - Solve a linear drag model and interpret its dimensionless form
---

## A curve and its clock {#motion}

Suppose a particle follows a circle of radius $R$. The circle alone does not tell us how long a lap takes, in which direction it moves or whether its speed changes. A trajectory $\mathbf r(t)$ specifies both a path and its timing. In fixed Cartesian coordinates we write
$$
\mathbf v=\dot{\mathbf r},\qquad
\mathbf a=\dot{\mathbf v},\qquad
v=\norm{\mathbf v}.
$$
Velocity is a vector. Speed is its magnitude. Differentiating $\mathbf v\cdot\mathbf v=v^2$ gives $\mathbf v\cdot\mathbf a=v\dot v$ whenever $v>0$. Thus at constant positive speed acceleration is perpendicular to velocity, possibly zero. At a stop the speed itself may fail to be differentiable even if velocity is smooth.

::: example Uniform circular motion
For $\mathbf r(t)=R(\cos\omega t,\sin\omega t)$ with constant $\omega\ne0$, the velocity is $R\omega(-\sin\omega t,\cos\omega t)$ and $\mathbf a=-\omega^2\mathbf r$. The speed is $R\abs\omega$ and the acceleration magnitude is $v^2/R$. The inward acceleration describes the change of direction.
```check
position = r*Matrix([cos(w*t),sin(w*t)])
vel = position.diff(t)
acc = vel.diff(t)
same(acc,-w**2*position)
same(vel.dot(acc),0)
same(vel.dot(vel),r**2*w**2)
```
:::

## Which forces belong in the equation? {#newton}

Choose a single particle of constant mass $m>0$. In an **inertial frame**, a free particle continues with constant velocity. Newton's second law relates changes in momentum to the sum of external forces. For constant mass,
$$
\frac{\dd}{\dd t}(m\mathbf v)=m\mathbf a
=\sum_j\mathbf F_j(\mathbf r,\mathbf v,t).
$$
This is a model assumption about the physical system. The conclusions we derive will depend on which force laws and approximations enter it. To determine a trajectory we prescribe the initial position and velocity. For forces continuous in time and locally Lipschitz in position and velocity with a common Lipschitz bound in a neighbourhood of the initial time, the associated first-order system has a unique local solution.

For the circular example, the required total radial force is $mv^2/R$ towards the centre. A tension, a gravitational force or several forces together can provide it. Adding another inward force just because the path is circular would count the same requirement twice. Newton's third law pairs interaction forces on different bodies, which is why the reaction to a force on the selected particle belongs in the other body's balance.

Two frames with parallel fixed axes and relative motion $\mathbf r'=\mathbf r-\mathbf b-\mathbf U t$ for constant $\mathbf b,\mathbf U$ agree on acceleration. For a frame whose origin instead follows $\mathbf B(t)$, differentiating twice gives $m\ddot{\mathbf r}'=\sum_j\mathbf F_j-m\ddot{\mathbf B}$. The extra term accounts for the accelerating origin. Here the axes do not rotate.

## Gravity with a linear resistance {#drag}

Measure displacement $y$ positively downwards. Assume uniform gravitational acceleration $g>0$ and a medium at rest exerting force $-bv$ with $b>0$ on the signed velocity $v=\dot y$. This linear law is an idealisation. The signed scalar equation is
$$
m\dot v=mg-bv,\qquad v(0)=v_0,\quad y(0)=y_0.
$$
The units of $b$ are mass per time. Setting $\dot v=0$ gives the terminal velocity $v_*=mg/b$. Put $\tau=m/b$ and subtract the equilibrium equation. The difference $w=v-v_*$ satisfies $\dot w=-w/\tau$, hence
$$
\begin{aligned}
v(t)&=v_*+(v_0-v_*)e^{-t/\tau},\\
y(t)&=y_0+v_*t+(v_0-v_*)\tau(1-e^{-t/\tau}).
\end{aligned}
$$
Differentiate the second line to check the first. Over each interval of length $\tau$ the difference from terminal velocity is multiplied by $1/e$. For $v_0<0$ the resistance points downwards before the particle turns, as the sign rule requires.

## Let the equation choose its scales {#scaling}

Set $s=t/\tau$, $V=v/v_*$ and $Y=(y-y_0)/(v_*\tau)$. Since $v_*/\tau=g$, the equation reduces to
$$
\frac{\dd V}{\dd s}=1-V,\qquad \frac{\dd Y}{\dd s}=V.
$$
Every release from rest in this model follows the same dimensionless curves $V=1-e^{-s}$ and $Y=s-1+e^{-s}$. At small $s$, $Y=s^2/2+O(s^3)$, so $y-y_0=gt^2/2+O(gt^3/\tau)$. This also proves the gravity-only limit at fixed $t$ as $b\downarrow0$. Substituting $b=0$ directly into $mg/b$ would obscure that limit.

::: compute Compare two time scales
Use consistent units with $g=10$. Compare two masses with the same linear resistance. For each, inspect half a time constant and two time constants after release.
```python
from math import expm1

g, b = 10, 2
for mass in (1, 4):
    tau = mass/b
    terminal = g*tau
    for s in (0.5, 2.0):
        time = s*tau
        speed = -terminal*expm1(-s)
        distance = terminal*tau*(s+expm1(-s))
        print(mass, time, f"{speed:.4f}", f"{distance:.4f}",
              f"{speed/terminal:.5f}", f"{distance/(terminal*tau):.5f}")
```
```output
1 0.25 1.9673 0.2663 0.39347 0.10653
1 1.0 4.3233 2.8383 0.86466 1.13534
4 1.0 7.8694 4.2612 0.39347 0.10653
4 4.0 17.2933 45.4134 0.86466 1.13534
```
The final two columns agree at equal scaled times. The dimensional speeds and distances differ. The function expm1 evaluates $e^z-1$ accurately for small $z$. At extremely short times the distance formula still involves a cancellation, and the expansion above becomes useful.
:::

## Exercises {#exercises}

:::: exercise Constant force {#ex-1-1} ★
For a constant force $\mathbf F$ and mass $m$ derive the position from initial data $\mathbf r_0,\mathbf v_0$. How does the answer change under a constant-velocity frame shift?
::: solution nocheck
Integrating twice gives $\mathbf r=\mathbf r_0+\mathbf v_0t+\mathbf Ft^2/(2m)$. In the shifted frame replace the initial data by $\mathbf r_0-\mathbf b,\mathbf v_0-\mathbf U$. The quadratic term stays unchanged.
:::
::::

:::: exercise Half the terminal speed {#ex-1-2} ★★
From rest find the time and distance to reach $v_*/2$ in the drag model.
::: solution
Solving $1-e^{-s}=1/2$ gives $s=\log 2$. The time is $\tau\log 2$ and the distance is $v_*\tau(\log 2-1/2)$, positive since $\log 2>1/2$.
```check
same(1-exp(-log(2)),S.Half)
same((s-1+exp(-s)).subs(s,log(2)),log(2)-S.Half)
holds(log(2)>S.Half)
```
:::
::::

:::: exercise An upward initial velocity {#ex-1-3} ★★★
Set $v_0=-u$ with $u>0$. Find the time until the velocity changes sign and the height gained. Show that the height is positive.
::: solution
At the turn $e^{-t/\tau}=v_*/(v_*+u)$, so $t=\tau\log(1+u/v_*)$. Substitution in the displacement gives height $y_0-y=\tau[u-v_*\log(1+u/v_*)]$. This is positive because $\log(1+z)=\int_0^z(1+s)^{-1}\,\dd s<z$ for $z>0$.
```check
same(v-(u+v)*v/(u+v),0)
same((u+v)*(1-v/(u+v)),u)
```
:::
::::

## Check yourself {#quiz}

```quiz
? For constant positive speed on a circle, which quantity changes?
- [ ] The magnitude of velocity
- [x] The velocity vector
- [ ] The mass
> The direction rotates even at constant speed.

? Which quantity has units of time for linear resistance?
- [x] $m/b$
- [ ] $b/m$
- [ ] $mg/b$
> The resistance coefficient has units of mass divided by time.

? Where is the reaction force paired with the force acting on a selected particle?
- [ ] On the same particle by definition
- [ ] At the origin of the frame
- [x] On the other interacting body
> The two forces belong in different single-body balances.
```
