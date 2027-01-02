---
title: Dynamic models
part: 1
minutes: 90
needs: Module 1; matrices and eigenvalues ([Linear Algebra, Module 9](../linear-algebra/module_09_EN.html)); Taylor polynomials ([Calculus, Module 15](../calculus/module_15_EN.html)) help
lead: Describe a system with differential equations, difference equations and state-space models. Test the accuracy of a linear approximation and predict a step response from a few parameters.
goals:
  - Write the series' plants as differential equations, as difference equations and in state-space form, and step them exactly with the input held over each sample
  - Use Jacobians to linearise a model about an operating point. Check the prediction of CartPole’s angular acceleration from rest with no applied force up to Gymnasium’s 12° limit
  - Predict a first- or second-order step response from its time constant, or from ζ and ω_n, and check it by simulation and with python-control's step_info; for ζ = 0.3 and ω_n = 2 rad/s, an overshoot of 37.23% at 1.647 s
---

Module 1 used three models without much comment: a car whose speed approaches its new value with a time constant of 20 s, a processor whose temperature does the same in 15 s, and CartPole's equation for its angle near upright. Every design in this series starts from a model like these, and this lesson builds them. It writes a system three ways: as a differential equation, as a difference equation that code can step, and in state-space form, $\dot x=Ax+Bu$, which every later lesson uses. It linearises nonlinear models about an operating point, CartPole's upright pole and a queue's waiting time, and measures where the linear model stops being true. And it reads responses from a few numbers: a first-order system's from its time constant, a second-order system's from its natural frequency and damping ratio, which set its overshoot, its peak time and its settling time. Every formula is checked against simulation and against python-control's `step_info`. Complex numbers and transfer functions wait for Module 3.

## Differential equations, difference equations and state space {#state-space}

A model says how a system's **state** changes: the numbers that, with the inputs from now on, fix its future. The car's state is its speed, the processor's its temperature, a queue's its length. The car and the processor obey first-order differential equations of the same form,
$$
\tau\,\dot x=-x+K\,u,
$$
with **time constant** $\tau$ and **steady-state gain** $K$, the change in $x$ per unit change in $u$ once it has settled. For the car, $m\dot v=u-b\,v$ gives $\tau=m/b=20$ s and $K=1/b=1/60$ m/s per newton; for the processor, $C_{\rm th}\dot T=P-T/R$ gives $\tau=RC_{\rm th}=15$ s and $K=R=0.3$ K/W. A queue is different. While the queue is nonempty, its equation, $\dot q=\lambda-\mu n$, has no $-q$ term: it is an **integrator**, which adds up the difference between arrivals and service for as long as there is one, and has a steady state only when they are equal. An empty queue also stays empty when capacity exceeds arrivals.

Code steps a **difference equation**, $x_{k+1}=g(x_k,u_k)$, one sampling period $h$ at a time. With the input held over each period, the exact step of $\tau\dot x=-x+Ku$ is
$$
x_{k+1}=a\,x_k+K(1-a)\,u_k,\quad a=e^{-h/\tau},
$$
as Module 1 found for the car. **Euler's method** ([Calculus, Module 13](../calculus/module_13_EN.html#euler)) instead follows the slope at the start of the period: $x_{k+1}=x_k+h\dot x_k=(1-h/\tau)\,x_k+(h/\tau)K\,u_k$. For $h$ much shorter than $\tau$ the two agree, since $e^{-h/\tau}\approx1-h/\tau$. For longer steps they part. Euler's factor $1-h/\tau$ turns negative when $h>\tau$, so the stepped temperature alternates about its target, and falls below −1 when $h>2\tau$, so it diverges, though the processor itself is perfectly stable; [Mathematical Foundations, Module 17](../math/module_17_EN.html#s6) proves the same threshold for the decay equation. For the queue with constant arrival rate and capacity over the step, integrate until the queue empties and clip at zero. This gives the exact update $q_{k+1}=\max(0,q_k+h(\lambda_k-\mu n_k))$, the update Module 1's autoscaler used.

::: example Stepping the processor
With $\tau=15$ s, the exact factor $e^{-h/15}$ and Euler's $1-h/15$ are 0.9355 and 0.9333 at $h=1$ s, 0.5134 and 0.3333 at $h=10$ s, 0.2636 and −0.3333 at $h=20$ s, and 0.0695 and −1.6667 at $h=40$ s. Euler's step is stable only for $h<2\tau=30$ s, and free of alternation only for $h\le\tau=15$ s; the exact step is stable for every $h$. At $h=10$ s the exact input coefficient is $0.3\times(1-e^{-2/3})=0.1460$ K per watt, as python-control's `c2d` also finds.
```check
for hh_, ex_, eu_ in ((1, "0.9355", "0.9333"), (10, "0.5134", "0.3333"), (20, "0.2636", "-0.3333"), (40, "0.0695", "-1.6667")):
    rounds(exp(-Rational(hh_, 15)), ex_)
    rounds(1 - Rational(hh_, 15), eu_)
same(2*15, 30)
holds(1 - Rational(30, 15) == -1)
xe30_ = [0]
for _ in range(4):
    xe30_.append((1 - Rational(30, 15))*xe30_[-1] + Rational(30, 15)*30)
same(xe30_, [0, 60, 0, 60, 0])
rounds(Rational(3, 10)*(1 - exp(-Rational(2, 3))), "0.1460")
```
:::

A system with several states needs several equations at once. The series' DC motor (`dc_motor()`, with illustrative values) has two states, its speed $\omega$ and the current $i$ in its winding, and is driven by the voltage $V$:
$$
\begin{aligned}
J\dot\omega&=k_m i-b\,\omega,\\
L_a\dot\imath&=V-R_a i-k_m\omega,
\end{aligned}
$$
with inertia $J=0.01$, friction $b=0.1$, motor constant $k_m=0.01$, resistance $R_a=1$ Ω and inductance $L_a=0.5$ H (the library calls the last three `K`, `R` and `L`). Stack the states into $x=(\omega,i)$ and the equations become one, in **state-space form**:
$$
\dot x=Ax+Bu,\qquad y=Cx+Du,
$$
with
$$
\begin{aligned}
A&=\begin{bmatrix}-b/J&k_m/J\\-k_m/L_a&-R_a/L_a\end{bmatrix}\\
&=\begin{bmatrix}-10&1\\-0.02&-2\end{bmatrix},
\end{aligned}
$$
$B=(0,\,2)^{\top}$, $C=(1,\,0)$ and $D=0$, for input $u=V$ and output $y=\omega$. The car and the processor each fit this form with one state. The linearised CartPole model uses four.

The solution generalises the first-order one. With the matrix exponential $e^{At}=I+At+(At)^2/2!+\cdots$,
$$
x(t)=e^{At}x(0)+\int_0^t e^{A(t-s)}B\,u(s)\,ds .
$$
With the input held over each period this gives an exact difference equation, $x_{k+1}=A_dx_k+B_du_k$, with $A_d=e^{Ah}$ and $B_d=\int_0^he^{As}\,ds\,B$; for a step from rest, $y(t)=CA^{-1}(e^{At}-I)B\,u+Du$ when $A$ is invertible. The library's `c2d_zoh` computes $A_d$ and $B_d$ from one larger matrix exponential, which Module 7 explains, and `lsim` steps them. At a steady state $\dot x=0$, so $x=-A^{-1}Bu$, and the steady-state gain is $-CA^{-1}B+D$. All initial states converge to this equilibrium for constant input if every eigenvalue of $A$ has negative real part.

When $A$ has real eigenvalues $\lambda_1,\dots,\lambda_n$ with independent eigenvectors, $A=V\Lambda V^{-1}$ and $e^{At}=Ve^{\Lambda t}V^{-1}$ ([Linear Algebra, Module 9](../linear-algebra/module_09_EN.html#diagonalisation)). Every free response is then a sum of **modes**, each $e^{\lambda_it}$ times an eigenvector: a negative eigenvalue is a mode that decays with time constant $-1/\lambda_i$, a positive one a mode that grows. Eigenvalues can also come in complex pairs, which oscillate; [Module 3](module_03_EN.html#complex) brings the complex numbers they need.

::: example The DC motor's modes
The eigenvalues of $A$ solve $\lambda^2-(\operatorname{tr}A)\lambda+\det A=0$, with $\operatorname{tr}A=-12$ and $\det A=20+0.02=20.02$: $\lambda=-6\pm\sqrt{36-20.02}$, that is $-2.0025$ and $-9.9975$. The motor has two decaying modes, with time constants 0.4994 s and 0.1000 s; half a second after a change the fast one has decayed by a factor of $e^{5}$, and the slow one sets the response. The steady-state speed is $-CA^{-1}B=k_m/(bR_a+k_m^2)=0.01/0.1001=0.0999$ rad/s per volt.
```check
Am_ = Matrix([[-10, 1], [-Rational(2, 100), -2]])
Bm_ = Matrix([0, 2])
Cm_ = Matrix([[1, 0]])
same(Am_.trace(), -12)
same(Am_.det(), Rational(2002, 100))
lam_ = sorted(Am_.eigenvals().keys(), key=lambda v: float(v))
same(lam_, sorted([-6 - sqrt(36 - Rational(2002, 100)), -6 + sqrt(36 - Rational(2002, 100))], key=lambda v: float(v)))
rounds(lam_[0], "-9.9975")
rounds(lam_[1], "-2.0025")
rounds(-1/lam_[1], "0.4994")
rounds(-1/lam_[0], "0.1000")
rounds(Rational(5, 10)*(-lam_[0]), "5.0")
same((-Cm_*Am_.inv()*Bm_)[0], Rational(1, 100)/(Rational(1, 10)*1 + Rational(1, 100)**2))
rounds((-Cm_*Am_.inv()*Bm_)[0], "0.0999")
```
:::

Part 2 of the compute block computes the motor's step response three ways, with `lsim`, with the matrix exponential written out and with python-control, which agree to within $10^{-12}$ over the sampled times: the speed rises from 10% to 90% of its final value in 1.135 s and settles within 2% in 2.066 s, without overshoot.

## Linearising about an operating point {#linearise}

Most real models are nonlinear: $\dot x=f(x,u)$ for some function $f$. An **operating point** $(x_0,u_0)$ with $f(x_0,u_0)=0$ is an **equilibrium**: started there, the system stays. Near it, write $x=x_0+\delta x$ and $u=u_0+\delta u$, and keep the first-order terms of the Taylor expansion ([Calculus, Module 15](../calculus/module_15_EN.html#taylor-polynomials)):
$$
\delta\dot x\approx A\,\delta x+B\,\delta u,
$$
where $A=\partial f/\partial x$ and $B=\partial f/\partial u$ are the **Jacobians**, the matrices of partial derivatives, evaluated at the operating point. This is **linearisation**: a linear model of the deviations, true to first order, and less true the further the state strays.

Gymnasium's CartPole (`cartpole.py`) has four states, the cart's position $x$ and velocity $\dot x$ and the pole's angle $\theta$ and angular velocity $\dot\theta$, and the force $u$ on the cart as its input. Its equations, for cart mass $M=1.0$ kg, pole mass $m=0.1$ kg, half-length $l=0.5$ m and $g=9.8$ m/s², are
$$
\begin{aligned}
\phi&=\frac{u+ml\,\dot\theta^2\sin\theta}{M+m},\\
\ddot\theta&=\frac{g\sin\theta-\phi\cos\theta}{l\,\big(\tfrac43-\tfrac{m\cos^2\theta}{M+m}\big)},\\
\ddot x&=\phi-\frac{ml\,\ddot\theta\cos\theta}{M+m}.
\end{aligned}
$$
Upright rest, with all four states and the force at 0, is an equilibrium. At $\theta=0$ the derivative of $\sin\theta$ is 1 and that of $\cos\theta$ is 0, and the term $\dot\theta^2\sin\theta$ has zero derivative in both $\theta$ and $\dot\theta$, so to first order $\sin\theta$ becomes $\theta$, $\cos\theta$ becomes 1, and $\phi$ becomes $u/(M+m)$. With $l\,(4/3-m/(M+m))=41/66$ m,
$$
\begin{aligned}
\ddot\theta&\approx a_\theta\,\theta+b_\theta\,u,\\
\ddot x&\approx-\tfrac{147}{205}\,\theta+\tfrac{40}{41}\,u,
\end{aligned}
$$
with $a_\theta=g\cdot66/41=3{,}234/205=15.776$ s⁻² and $b_\theta=-(66/41)/(M+m)=-60/41=-1.4634$, the numbers Module 1 used. In state-space form,
$$
A=\begin{bmatrix}0&1&0&0\\0&0&-0.7171&0\\0&0&0&1\\0&0&15.776&0\end{bmatrix},
$$
and $B=(0,\,0.9756,\,0,\,-1.4634)^{\top}$. The eigenvalues of $A$ are 0, 0 and $\pm\sqrt{15.776}=\pm3.972$: two for the cart, which drifts at any constant speed without a force, and an unstable mode $e^{3.972t}$ for the pole, which Module 1 met as a doubling every 0.175 s.

::: example CartPole's linear model
With $M+m=11/10$, $ml/(M+m)=1/22$ and $l\,(4/3-m/(M+m))=\tfrac12\cdot\tfrac{41}{33}=\tfrac{41}{66}$: $a_\theta=\tfrac{49}{5}\cdot\tfrac{66}{41}=\tfrac{3234}{205}$, $b_\theta=-\tfrac{10}{11}\cdot\tfrac{66}{41}=-\tfrac{60}{41}$, the cart's coefficient of $\theta$ is $-\tfrac1{22}a_\theta=-\tfrac{147}{205}=-0.7171$, and its coefficient of $u$ is $\tfrac{10}{11}-\tfrac1{22}b_\theta=\tfrac{40}{41}=0.9756$.
```check
Mt_, ml_ = Rational(11, 10), Rational(1, 10)*Rational(1, 2)
lq_ = Rational(1, 2)*(Rational(4, 3) - Rational(1, 10)/Mt_)
same(lq_, Rational(41, 66))
same(ml_/Mt_, Rational(1, 22))
ath_ = Rational(49, 5)/lq_
bth_ = -1/(Mt_*lq_)
same(ath_, Rational(3234, 205))
same(bth_, Rational(-60, 41))
rounds(ath_, "15.776")
rounds(bth_, "-1.4634")
same(-ath_/22, Rational(-147, 205))
rounds(Rational(-147, 205), "-0.7171")
same(1/Mt_ - bth_/22, Rational(40, 41))
rounds(Rational(40, 41), "0.9756")
rounds(sqrt(ath_), "3.972")
rounds(log(2)/sqrt(ath_), "0.175")
rounds(sqrt(ath_), "3.97")
Acp_ = Matrix([[0, 1, 0, 0], [0, 0, Rational(-147, 205), 0], [0, 0, 0, 1], [0, 0, ath_, 0]])
same(sorted(Acp_.eigenvals(multiple=True), key=lambda v: float(v)), [-sqrt(ath_), 0, 0, sqrt(ath_)])
```
:::

Part 3 of the compute block finds the same matrices three ways: by SymPy's exact differentiation of Gymnasium's equations (the fractions above), by the library's `jacobian`, which uses central differences, and by python-control's `linearize`. They agree to $4\times10^{-12}$.

How far from equilibrium does the linear model remain accurate? Part 3 measures it three ways at a range of angles: the angular acceleration it predicts for a pole at rest at that angle, the effect it predicts for the force there (the derivative of $\ddot\theta$ with respect to $u$, which the nonlinear equations multiply by $\cos\theta$ and a factor near 1), and the angle it predicts during a fall from rest at 0.01 rad, compared with the true angle at the same moment. The errors of the linear model, in percent:

| Angle | Acceleration | Force's effect | Fall |
|---|---|---|---|
| 5° | +0.18 | +0.44 | +0.03 |
| 12° | +1.05 | +2.56 | +0.17 |
| 30° | +6.64 | +17.58 | +1.07 |
| 45° | +15.14 | +46.60 | +2.35 |
| 60° | +27.56 | +110.98 | +4.11 |

Up to Gymnasium's 12° the linear model is within about 1% in acceleration and 2.6% in the force's effect, close enough to design a controller on; Module 8 does. At 30° it overstates the effect of the force by 18%. At 60° the prediction is more than twice the actual effect, so a controller designed with this model would apply too little force. The fall looks better than it is, because a fall spends most of its time at small angles, where the model is right.

::: example A queue's waiting time
Module 1's queue, $\dot q=\lambda-\mu n$, is already linear while the queue is not empty; when $q=0$ and capacity exceeds arrivals, the real queue stays empty while the linear model predicts a negative length. What an operator watches is the waiting time of a request that joins the queue, with $q$ requests ahead of it served at $\mu n$ per second: $W=q/(\mu n)$, which is nonlinear in $n$. At the operating point $q_0=20$, $n_0=9$, $\mu=10$: $W_0=20/90=0.2222$ s, $\partial W/\partial q=1/(\mu n_0)=0.01111$ s per request and $\partial W/\partial n=-q_0/(\mu n_0^2)=-0.02469$ s per replica. With 6 replicas the linear model says 0.2963 s where the wait is $20/60=0.3333$ s, 11.1% short, and the slope $\partial W/\partial n$ there is $-20/360=-0.05556$, $(9/6)^2=2.25$ times the slope at 9. At the same queue length, a fixed-gain controller acting on this waiting time therefore sees 2.25 times the direct gain at 6 replicas.
```check
q0_, n0_, mu_ = 20, 9, 10
rounds(Rational(q0_, mu_*n0_), "0.2222")
rounds(Rational(1, mu_*n0_), "0.01111")
rounds(-Rational(q0_, mu_*n0_**2), "-0.02469")
Wlin_ = Rational(q0_, mu_*n0_) + (-Rational(q0_, mu_*n0_**2))*(6 - n0_)
rounds(Wlin_, "0.2963")
rounds(Rational(20, 60), "0.3333")
rounds((Wlin_/Rational(20, 60) - 1)*100, "-11.1")
rounds(-Rational(20, 360), "-0.05556")
same(Rational(-20, 360)/(-Rational(q0_, mu_*n0_**2)), Rational(9, 6)**2)
same(Rational(9, 6)**2, Rational(225, 100))
```
:::

The processor's model is linear for as long as its thermal resistance is constant, which is Newton's law of cooling ([Calculus, Module 13](../calculus/module_13_EN.html#cooling)). A fan whose speed rises with temperature makes $R$ depend on $T$, and the model nonlinear; it is linearised the same way, about the temperature it runs at.

## First- and second-order responses {#responses}

After a unit step in $u$ from rest, $\tau\dot x=-x+Ku$ gives $x(t)=K\,(1-e^{-t/\tau})$. At $t=\tau$ it has made $1-e^{-1}=63.2\%$ of its change. It passes 10% and 90% at $\tau\ln(10/9)$ and $\tau\ln10$, so its **rise time**, from 10% to 90%, is $\tau\ln9=2.197\,\tau$. It enters a band of 2% about its final value at $\tau\ln50=3.912\,\tau$, its **settling time**. For the processor ($\tau=15$ s) that is a rise time of 32.96 s and a settling time of 58.68 s; for the car ($\tau=20$ s), 43.94 s and 78.24 s; for Module 1's closed-loop car ($\tau=1.82$ s), a settling time of 7.11 s.
```check
rounds(1 - exp(-1), "0.632")
same(log(10) - log(Rational(10, 9)), log(9))
rounds(log(9), "2.197")
rounds(log(50), "3.912")
rounds(15*log(9), "32.96")
rounds(15*log(50), "58.68")
rounds(20*log(9), "43.94")
rounds(20*log(50), "78.24")
rounds(Rational(1200, 660), "1.82")
rounds(Rational(1200, 660)*log(50), "7.11")
rounds(log(10), "2.30")
rounds(log(50), "3.91")
```

A second-order system in standard form is
$$
\ddot y+2\zeta\omega_n\dot y+\omega_n^2y=\omega_n^2u,
$$
with **natural frequency** $\omega_n$ and **damping ratio** $\zeta$; for $\omega_n>0$ and $\zeta>0$ its steady-state gain is 1. A mass on a spring with a damper, $m\ddot x+c\dot x+kx=F$ ([Calculus, Module 13](../calculus/module_13_EN.html#second-order)), has $\omega_n=\sqrt{k/m}$ and $\zeta=c/(2\sqrt{km})$. When $\zeta\ge1$ the response does not oscillate: its characteristic equation $\lambda^2+2\zeta\omega_n\lambda+\omega_n^2=0$ has two real roots. At $\zeta=1$ they coincide, giving modes $e^{-\omega_n t}$ and $t e^{-\omega_n t}$. The DC motor has distinct roots. Its equation $\lambda^2+12\lambda+20.02=0$ gives $\omega_n=4.474$ rad/s and $\zeta=1.341$. When $0<\zeta<1$ it oscillates as it settles. With the **damped frequency** $\omega_d=\omega_n\sqrt{1-\zeta^2}$, the unit-step response from rest is
$$
\begin{aligned}
y(t)=1-e^{-\zeta\omega_nt}\Big(&\cos\omega_dt\\
&+\tfrac{\zeta}{\sqrt{1-\zeta^2}}\sin\omega_dt\Big),
\end{aligned}
$$
which satisfies the equation, starts at rest, and has derivative $\dot y=\big(\omega_n/\sqrt{1-\zeta^2}\big)\,e^{-\zeta\omega_nt}\sin\omega_dt$ (substitute to check). The derivative first returns to zero at the **peak time** $t_p=\pi/\omega_d$, where $y=1+e^{-\zeta\omega_n t_p}$, so the **overshoot**, the peak's excess over the final value, is
$$
M_p=e^{-\pi\zeta/\sqrt{1-\zeta^2}} .
$$
It depends on $\zeta$ alone; $\omega_n$ only sets the time scale. The distance from 1 never exceeds the envelope $e^{-\zeta\omega_nt}/\sqrt{1-\zeta^2}$, so the response is inside 2% by $\ln\big(50/\sqrt{1-\zeta^2}\big)/(\zeta\omega_n)$, and the common estimate of the settling time replaces the logarithm by 4: $t_s\approx4/(\zeta\omega_n)$.

::: example The series' second-order reference
At $\zeta=0.3$ and $\omega_n=2$ rad/s, $\omega_d=2\sqrt{0.91}=1.9079$ rad/s, the peak comes at $t_p=\pi/1.9079=1.6466$ s and the overshoot is $e^{-0.3\pi/\sqrt{0.91}}=37.23\%$. The settling estimate is $4/0.6=6.67$ s and the envelope's bound 6.60 s; the simulation in part 6 settles at 5.616 s, inside both. At $\zeta=0.7$ the overshoot is 4.60%, which is why $\zeta\approx0.7$ is a common design target, but there the estimate, 2.86 s, is short of the simulated 2.990 s: $4/(\zeta\omega_n)$ is an estimate, not a bound, and the envelope's 3.03 s is the bound.
```check
z_, w_, t_ = symbols('z_ w_ t_', positive=True)
wd_ = w_*sqrt(1 - z_**2)
ys_ = 1 - exp(-z_*w_*t_)*(cos(wd_*t_) + z_/sqrt(1 - z_**2)*sin(wd_*t_))
same(simplify(diff(ys_, t_, 2) + 2*z_*w_*diff(ys_, t_) + w_**2*ys_ - w_**2), 0)
same(ys_.subs(t_, 0), 0)
same(simplify(diff(ys_, t_) - w_/sqrt(1 - z_**2)*exp(-z_*w_*t_)*sin(wd_*t_)), 0)
same(simplify(ys_.subs(t_, pi/wd_) - 1 - exp(-pi*z_/sqrt(1 - z_**2))), 0)
ref_ = {z_: Rational(3, 10), w_: 2}
rounds(wd_.subs(ref_), "1.9079")
rounds((pi/wd_).subs(ref_), "1.6466")
rounds(100*exp(-pi*z_/sqrt(1 - z_**2)).subs(ref_), "37.23")
rounds(Rational(4, 1)/Rational(6, 10), "6.67")
rounds(log(50/sqrt(1 - Rational(9, 100)))/Rational(6, 10), "6.60")
rounds(100*exp(-pi*Rational(7, 10)/sqrt(1 - Rational(49, 100))), "4.60")
rounds(Rational(4, 1)/Rational(14, 10), "2.86")
rounds(log(50/sqrt(1 - Rational(49, 100)))/Rational(14, 10), "3.03")
rounds(sqrt(Rational(2002, 100)), "4.474")
rounds(12/(2*sqrt(Rational(2002, 100))), "1.341")
rounds((pi/wd_).subs({z_: Rational(3, 10), w_: 20}), "0.165")
```
:::

Part 6 of the compute block simulates the standard form for five damping ratios at $\omega_n=2$ rad/s and compares three ways of reading the response. For overshoot, the simulation, the closed form and `step_info` agree to $10^{-4}$ percentage points:

| ζ | Overshoot | Settling | 4/(ζω_n) |
|---|---|---|---|
| 0.1 | 72.92% | 19.19 s | 20.00 s |
| 0.3 | 37.23% | 5.62 s | 6.67 s |
| 0.5 | 16.30% | 4.04 s | 4.00 s |
| 0.7 | 4.60% | 2.99 s | 2.86 s |
| 0.9 | 0.15% | 2.35 s | 2.22 s |

The peak times match $\pi/\omega_d$ to the 1 ms grid. The settling times of `step_metrics` and `step_info` are identical, since both take the first sample after the last one outside the band. Their rise times differ by less than one sample: `step_info` reads each crossing at the first sample past it, while `step_metrics` interpolates between samples. And `step_info` takes the final value from the system's steady-state gain, `step_metrics` from its argument `yss`, which the code sets to 1.

::: compute Models, linearisations and responses, checked
The first block is the part of the series' `loops.py` this lesson uses, copied with its names and docstrings: `as_ss`, `c2d_zoh`, `lsim` and `step_response`; `step_metrics`, and `second_order` with the closed forms; `NonlinearPlant`, which integrates a nonlinear model with the classical Runge–Kutta method ([Calculus, Module 13](../calculus/module_13_EN.html#rk4)) over substeps of each period; the plants `cruise`, `thermal` and `dc_motor`; and for CartPole, `cartpole_f`, `cartpole_linear` and `jacobian`. The lesson adds no library code; it adds SymPy's exact Jacobian and python-control's `linearize` beside the library's. The other blocks print (1) the processor stepped exactly and by Euler's method, and python-control's `c2d`; (2) the DC motor's eigenvalues, steady-state gain and step response, three ways, with `step_metrics` beside `step_info`; (3) CartPole's linear model three ways and the errors of the linear model by angle; (4) the queue's waiting time; (5) first-order responses; and (6) second-order responses for five damping ratios. The run takes about 4 seconds, most of it in the second-order simulations at steps of 1 ms.
```python
import math

import numpy as np
import scipy.linalg as sla
import sympy as sp
import control as ct

# ---- from loops.py: state space, simulation and step metrics


def as_ss(A, B, C, D=None):
    """Return A, B, C, D as float arrays of consistent shapes (n x n, n x m, p x n, p x m)."""
    A = np.atleast_2d(np.asarray(A, dtype=float))
    n = A.shape[0]
    B = np.asarray(B, dtype=float).reshape(n, -1)
    C = np.asarray(C, dtype=float).reshape(-1, n)
    D = np.zeros((C.shape[0], B.shape[1])) if D is None else np.asarray(D, dtype=float).reshape(C.shape[0], B.shape[1])
    return A, B, C, D


def c2d_zoh(A, B, h):
    """Exact discretisation for an input held constant over each period h (zero-order hold):
    [[Ad, Bd], [0, I]] = expm([[A, B], [0, 0]] h)."""
    A, B, _, _ = as_ss(A, B, np.zeros((1, np.atleast_2d(A).shape[0])))
    n, m = B.shape
    M = sla.expm(np.block([[A, B], [np.zeros((m, n + m))]]) * h)
    return M[:n, :n], M[:n, n:]


def lsim(A, B, C, D, u, h, x0=None):
    """Outputs at t = 0, h, 2h, ... for an input held constant over each period (exact for steps).
    u has one row per sample; returns one output row per sample (squeezed)."""
    A, B, C, D = as_ss(A, B, C, D)
    Ad, Bd = c2d_zoh(A, B, h)
    u = np.asarray(u, dtype=float).reshape(len(u), -1)
    x = np.zeros(A.shape[0]) if x0 is None else np.asarray(x0, dtype=float)
    ys = np.empty((len(u), C.shape[0]))
    for k, uk in enumerate(u):
        ys[k] = C @ x + D @ uk
        x = Ad @ x + Bd @ uk
    return ys.squeeze()


def step_response(A, B, C, D, t_end, h):
    """Unit-step response from rest: times and outputs at multiples of h up to t_end."""
    n_steps = int(round(t_end / h)) + 1
    t = np.arange(n_steps) * h
    return t, lsim(A, B, C, D, np.ones(n_steps), h)


def step_metrics(t, y, yss=None, settle=0.02):
    """Rise time (10% to 90%), overshoot in percent, peak time and settling time (last exit from a band of
    +/- settle around the final value), with rise crossings interpolated between samples. yss defaults to y[-1].
    For steps from zero, a missed 90% threshold or a final sample outside the band gives nan
    for rise or settling time respectively. Relative step metrics require nonzero yss."""
    t, y = np.asarray(t, dtype=float), np.asarray(y, dtype=float)
    yss = y[-1] if yss is None else yss
    if yss == 0:
        return {"rise": math.nan, "overshoot": math.nan, "peak_time": math.nan, "settling": math.nan, "final": yss}

    def first_crossing(level):
        reached = y >= level if yss > 0 else y <= level
        if not reached.any():
            return math.nan              # never reaches the level: no rise time
        k = int(np.argmax(reached))
        if k == 0:
            return t[0]
        return t[k - 1] + (level - y[k - 1]) * (t[k] - t[k - 1]) / (y[k] - y[k - 1])

    rise = first_crossing(0.9 * yss) - first_crossing(0.1 * yss)
    kpeak = int(np.argmax(y)) if yss > 0 else int(np.argmin(y))
    overshoot = max(0.0, (y[kpeak] - yss) / yss * 100)
    outside = np.nonzero(np.abs(y - yss) > settle * abs(yss))[0]
    ksettle = 0 if len(outside) == 0 else outside[-1] + 1
    settling = t[ksettle] if ksettle < len(t) else math.nan
    return {"rise": rise, "overshoot": overshoot, "peak_time": t[kpeak], "settling": settling, "final": yss}


def second_order(zeta, wn):
    """Closed forms for wn^2 / (s^2 + 2 zeta wn s + wn^2) with 0 < zeta < 1: overshoot (percent), peak time,
    damped frequency, and the usual 2% settling estimate 4/(zeta wn)."""
    wd = wn * math.sqrt(1 - zeta ** 2)
    return {"overshoot": 100 * math.exp(-math.pi * zeta / math.sqrt(1 - zeta ** 2)),
            "peak_time": math.pi / wd, "wd": wd, "settling_estimate": 4 / (zeta * wn)}


class NonlinearPlant:
    """dx/dt = f(x, u, d), y = g(x), integrated with classical Runge-Kutta over substeps of each period."""

    def __init__(self, f, g, x0, h, substeps=10):
        self.f, self.g, self.h, self.substeps = f, g, h, substeps
        self.x = np.asarray(x0, dtype=float)

    def output(self):
        return self.g(self.x)

    def advance(self, u, d=0.0):
        dt = self.h / self.substeps
        for _ in range(self.substeps):
            k1 = self.f(self.x, u, d)
            k2 = self.f(self.x + dt / 2 * k1, u, d)
            k3 = self.f(self.x + dt / 2 * k2, u, d)
            k4 = self.f(self.x + dt * k3, u, d)
            self.x = self.x + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        return self.output()


# ---- from loops.py: plant models and linearisation


def cruise(m=1200.0, b=60.0):
    """Car speed with drag linearised about cruising speed: m dv/dt = u - b v + d (force u in newtons,
    speed v in m/s). Illustrative values: time constant m/b = 20 s. Returns A, B, C."""
    return np.array([[-b / m]]), np.array([[1 / m]]), np.array([[1.0]])


def thermal(R=0.3, Cth=50.0):
    """A CPU package's temperature above ambient, Cth dT/dt = P - T/R, with power P in watts, thermal
    resistance R in K/W and heat capacity Cth in J/K. Illustrative values: time constant R Cth = 15 s,
    steady rise 0.3 K per watt. Returns A, B, C."""
    return np.array([[-1 / (R * Cth)]]), np.array([[1 / Cth]]), np.array([[1.0]])


def dc_motor(J=0.01, b=0.1, K=0.01, R=1.0, L=0.5):
    """A DC motor's speed: state (speed, current), J dw/dt = K i - b w, L di/dt = V - R i - K w.
    Illustrative values. Returns A, B, C with input voltage and output speed."""
    A = np.array([[-b / J, K / J], [-K / L, -R / L]])
    return A, np.array([[0.0], [1 / L]]), np.array([[1.0, 0.0]])


# Gymnasium's CartPole-v1 (gymnasium/envs/classic_control/cartpole.py): gravity 9.8, cart 1.0 kg, pole
# 0.1 kg, length 0.5 m ("actually half the pole's length"), force 10 N, Euler steps of 0.02 s.
CARTPOLE = {"g": 9.8, "M": 1.0, "m": 0.1, "l": 0.5, "force": 10.0, "tau": 0.02}


def cartpole_f(x, u, d=0.0, p=CARTPOLE):
    """Gymnasium's CartPole dynamics, state (position, velocity, angle, angular velocity), force u."""
    _, xdot, th, thdot = x
    mt, pml = p["M"] + p["m"], p["m"] * p["l"]
    temp = (u + d + pml * thdot ** 2 * math.sin(th)) / mt
    thacc = (p["g"] * math.sin(th) - math.cos(th) * temp) / (p["l"] * (4 / 3 - p["m"] * math.cos(th) ** 2 / mt))
    xacc = temp - pml * thacc * math.cos(th) / mt
    return np.array([xdot, xacc, thdot, thacc])


def cartpole_linear(p=CARTPOLE):
    """The CartPole linearised about the upright rest state: A, B (state as in cartpole_f)."""
    mt = p["M"] + p["m"]
    den = p["l"] * (4 / 3 - p["m"] / mt)
    a_th = p["g"] / den                  # d(thacc)/d(theta)
    b_th = -1 / (mt * den)               # d(thacc)/du
    A = np.array([[0, 1, 0, 0],
                  [0, 0, -p["m"] * p["l"] * a_th / mt, 0],
                  [0, 0, 0, 1],
                  [0, 0, a_th, 0]])
    B = np.array([[0], [1 / mt - p["m"] * p["l"] * b_th / mt], [0], [b_th]])
    return A, B


def jacobian(f, x0, u0, eps=1e-6):
    """Numerical linearisation of dx/dt = f(x, u) about (x0, u0) by central differences: A, B."""
    x0 = np.asarray(x0, dtype=float)
    n = len(x0)
    A = np.empty((n, n))
    for i in range(n):
        dx = np.zeros(n)
        dx[i] = eps
        A[:, i] = (f(x0 + dx, u0) - f(x0 - dx, u0)) / (2 * eps)
    B = ((f(x0, u0 + eps) - f(x0, u0 - eps)) / (2 * eps)).reshape(n, 1)
    return A, B
```
```python
print("1. Difference equations for the CPU (tau = 15 s, 0.3 K/W): a 100 W step from rest, stepped every h seconds")
A, B, C = thermal()
for h in (1.0, 10.0, 20.0, 30.0, 40.0):
    (ad,), (bd,) = (M.ravel() for M in c2d_zoh(A, B, h))
    ae, be = 1 + h * A.item(), h * B.item()             # Euler: x + h (A x + B u)
    xe = xz = 0.0
    for _ in range(int(round(120 / h))):
        xz, xe = ad * xz + bd * 100, ae * xe + be * 100
    print(f"   h = {h:2.0f} s: exact factor {ad:.4f}, Euler factor {ae:+.4f}; after 120 s exact {xz:6.3f} K, Euler {xe:8.3f} K")
Pd = ct.c2d(ct.ss(A, B, C, 0), 10.0)
print(f"   python-control's c2d at h = 10 s: {Pd.A.item():.4f}, {Pd.B.item():.4f}; c2d_zoh: "
      f"{c2d_zoh(A, B, 10.0)[0].item():.4f}, {c2d_zoh(A, B, 10.0)[1].item():.4f}; closed form 30 (1 - a) / 100 = "
      f"{0.3 * (1 - math.exp(-10 / 15)):.4f}")

print("2. The DC motor: x = (speed, current), u = voltage")
A, B, C = dc_motor()
lam = np.sort(np.linalg.eigvals(A).real)
print(f"   A = {A.tolist()}, B = {B.ravel().tolist()}; eigenvalues {lam[0]:.4f} and {lam[1]:.4f}; "
      f"time constants {-1 / lam[0]:.4f} s and {-1 / lam[1]:.4f} s")
gain = (-C @ np.linalg.solve(A, B)).item()
print(f"   steady speed per volt -C A^-1 B = {gain:.6f}; K/(bR + K^2) = {0.01 / (0.1 * 1 + 0.01 ** 2):.6f}")
t, y = step_response(A, B, C, None, 3.0, 0.001)
y_expm = np.array([(C @ np.linalg.solve(A, (sla.expm(A * tk) - np.eye(2)) @ B)).item() for tk in t])
_, y_ct = ct.step_response(ct.ss(A, B, C, 0), t)
expm_error = np.max(np.abs(y - y_expm))
control_error = np.max(np.abs(y - y_ct))
assert max(expm_error, control_error) < 1e-12
print("   step response: maximum errors of lsim against the matrix exponential and python-control both < 1e-12")
m, info = step_metrics(t, y, yss=gain), ct.step_info(ct.ss(A, B, C, 0), T=t)
print(f"   step_metrics: rise {m['rise']:.3f} s, settling {m['settling']:.3f} s, overshoot {m['overshoot']:.1f}%; "
      f"step_info: rise {info['RiseTime']:.3f} s, settling {info['SettlingTime']:.3f} s, overshoot {info['Overshoot']:.1f}%")
```
```output
1. Difference equations for the CPU (tau = 15 s, 0.3 K/W): a 100 W step from rest, stepped every h seconds
   h =  1 s: exact factor 0.9355, Euler factor +0.9333; after 120 s exact 29.990 K, Euler   29.992 K
   h = 10 s: exact factor 0.5134, Euler factor +0.3333; after 120 s exact 29.990 K, Euler   30.000 K
   h = 20 s: exact factor 0.2636, Euler factor -0.3333; after 120 s exact 29.990 K, Euler   29.959 K
   h = 30 s: exact factor 0.1353, Euler factor -1.0000; after 120 s exact 29.990 K, Euler    0.000 K
   h = 40 s: exact factor 0.0695, Euler factor -1.6667; after 120 s exact 29.990 K, Euler  168.889 K
   python-control's c2d at h = 10 s: 0.5134, 0.1460; c2d_zoh: 0.5134, 0.1460; closed form 30 (1 - a) / 100 = 0.1460
2. The DC motor: x = (speed, current), u = voltage
   A = [[-10.0, 1.0], [-0.02, -2.0]], B = [0.0, 2.0]; eigenvalues -9.9975 and -2.0025; time constants 0.1000 s and 0.4994 s
   steady speed per volt -C A^-1 B = 0.099900; K/(bR + K^2) = 0.099900
   step response: maximum errors of lsim against the matrix exponential and python-control both < 1e-12
   step_metrics: rise 1.135 s, settling 2.066 s, overshoot 0.0%; step_info: rise 1.135 s, settling 2.066 s, overshoot 0.0%
```
```python
print("3. CartPole linearised about upright rest: by hand (SymPy), numerically, by python-control")
xs = sp.symbols("x xdot theta thetadot")
us = sp.Symbol("u")
p = {k: sp.nsimplify(v) for k, v in CARTPOLE.items()}
mt, pml = p["M"] + p["m"], p["m"] * p["l"]
temp = (us + pml * xs[3] ** 2 * sp.sin(xs[2])) / mt
thacc = (p["g"] * sp.sin(xs[2]) - sp.cos(xs[2]) * temp) / (p["l"] * (sp.Rational(4, 3) - p["m"] * sp.cos(xs[2]) ** 2 / mt))
f = sp.Matrix([xs[1], temp - pml * thacc * sp.cos(xs[2]) / mt, xs[3], thacc])
at0 = {**{v: 0 for v in xs}, us: 0}
A_sym, B_sym = f.jacobian(xs).subs(at0), f.jacobian([us]).subs(at0)
print(f"   SymPy: A[1,2] = {A_sym[1, 2]}, A[3,2] = {A_sym[3, 2]}, B = {list(B_sym)}")
A_lin, B_lin = cartpole_linear()
A_num, B_num = jacobian(lambda x, u: cartpole_f(x, u), np.zeros(4), 0.0)
sys_nl = ct.nlsys(lambda t, x, u, params: cartpole_f(x, u[0]), None, inputs=1, outputs=4, states=4)
lin = ct.linearize(sys_nl, np.zeros(4), [0.0])
A_exact, B_exact = np.array(A_sym, dtype=float), np.array(B_sym, dtype=float)
for name, (Ax, Bx) in (("cartpole_linear", (A_lin, B_lin)), ("jacobian", (A_num, B_num)), ("ct.linearize", (lin.A, lin.B))):
    print(f"   {name:15s} differs from SymPy by {max(np.max(np.abs(Ax - A_exact)), np.max(np.abs(Bx - B_exact))):.1e}")
print(f"   eigenvalues of A: {np.round(np.sort(np.linalg.eigvals(A_lin).real), 4).tolist()}")

print("   Where the linear model stops being true (errors of the linear model, in percent):")
print("   angle   acceleration at rest   effect of the force   angle in a fall from 0.01 rad")
fall = NonlinearPlant(lambda x, u, d: cartpole_f(x, u, d), lambda x: x[2], [0, 0, 0.01, 0], 0.001, substeps=4)
ts, ths = [0.0], [0.01]
while ths[-1] < math.radians(90):
    ths.append(fall.advance(0.0))
    ts.append(ts[-1] + 0.001)
ts, ths = np.array(ts), np.array(ths)
for deg in (5, 12, 20, 30, 45, 60):
    th = math.radians(deg)
    acc = cartpole_f(np.array([0, 0, th, 0]), 0.0)[3]
    eff = cartpole_f(np.array([0, 0, th, 0]), 1.0)[3] - acc
    k = int(np.argmax(ths >= th))
    th_lin = (sla.expm(A_lin * ts[k]) @ np.array([0, 0, 0.01, 0]))[2]
    print(f"   {deg:3d}    {100 * (A_lin[3, 2] * th / acc - 1):+6.2f}                 {100 * (B_lin[3, 0] / eff - 1):+6.2f}"
          f"                 {100 * (th_lin / ths[k] - 1):+6.2f} (at {ts[k]:.3f} s)")

print("4. Queue wait W = q / (mu n), linearised at q = 20, n = 9, mu = 10")
q0, n0, mu = 20.0, 9.0, 10.0
dWdq, dWdn = 1 / (mu * n0), -q0 / (mu * n0 ** 2)
print(f"   W0 = {q0 / (mu * n0):.4f} s, dW/dq = {dWdq:.5f} s per request, dW/dn = {dWdn:.5f} s per replica")
for q, n in ((40, 9), (20, 8), (20, 6), (20, 4.5)):
    exact, linear = q / (mu * n), q0 / (mu * n0) + dWdq * (q - q0) + dWdn * (n - n0)
    print(f"   q = {q}, n = {n}: exact {exact:.4f} s, linear {linear:.4f} s ({100 * (linear / exact - 1):+.1f}%); "
          f"dW/dn there {-q / (mu * n ** 2):.5f}")
```
```output
3. CartPole linearised about upright rest: by hand (SymPy), numerically, by python-control
   SymPy: A[1,2] = -147/205, A[3,2] = 3234/205, B = [0, 40/41, 0, -60/41]
   cartpole_linear differs from SymPy by 1.8e-15
   jacobian        differs from SymPy by 3.8e-12
   ct.linearize    differs from SymPy by 3.8e-12
   eigenvalues of A: [-3.9719, 0.0, 0.0, 3.9719]
   Where the linear model stops being true (errors of the linear model, in percent):
   angle   acceleration at rest   effect of the force   angle in a fall from 0.01 rad
     5     +0.18                  +0.44                  +0.03 (at 0.720 s)
    12     +1.05                  +2.56                  +0.17 (at 0.941 s)
    20     +2.93                  +7.33                  +0.48 (at 1.071 s)
    30     +6.64                 +17.58                  +1.07 (at 1.174 s)
    45    +15.14                 +46.60                  +2.35 (at 1.279 s)
    60    +27.56                 +110.98                  +4.11 (at 1.356 s)
4. Queue wait W = q / (mu n), linearised at q = 20, n = 9, mu = 10
   W0 = 0.2222 s, dW/dq = 0.01111 s per request, dW/dn = -0.02469 s per replica
   q = 40, n = 9: exact 0.4444 s, linear 0.4444 s (+0.0%); dW/dn there -0.04938
   q = 20, n = 8: exact 0.2500 s, linear 0.2469 s (-1.2%); dW/dn there -0.03125
   q = 20, n = 6: exact 0.3333 s, linear 0.2963 s (-11.1%); dW/dn there -0.05556
   q = 20, n = 4.5: exact 0.4444 s, linear 0.3333 s (-25.0%); dW/dn there -0.09877
```
```python
print("5. First-order step responses (h = 0.01 s): simulated against the closed forms and step_info")
for name, plant in (("CPU", thermal()), ("car", cruise())):
    A, B, C = plant
    tau, gain = -1 / A.item(), (-C @ np.linalg.solve(A, B)).item()
    t, y = step_response(A, B, C, None, 10 * tau, 0.01)
    m, info = step_metrics(t, y, yss=gain), ct.step_info(ct.ss(A, B, C, 0), T=t)
    k = int(round(tau / 0.01))
    print(f"   {name}: tau = {tau:.0f} s, at tau {100 * y[k] / gain:.1f}%; rise {m['rise']:.2f} s (tau ln 9 = {tau * math.log(9):.2f}),"
          f" settling {m['settling']:.2f} s (tau ln 50 = {tau * math.log(50):.2f}); step_info {info['RiseTime']:.2f} s, "
          f"{info['SettlingTime']:.2f} s")

print("6. Second order, wn = 2 rad/s (h = 0.001 s, 30 s): simulated against the closed forms and step_info")
wn = 2.0
for zeta in (0.1, 0.3, 0.5, 0.7, 0.9):
    A, B, C = [[0, 1], [-wn ** 2, -2 * zeta * wn]], [[0], [wn ** 2]], [[1, 0]]
    t, y = step_response(A, B, C, None, 30.0, 0.001)
    m, f, info = step_metrics(t, y, yss=1.0), second_order(zeta, wn), ct.step_info(ct.ss(A, B, C, 0), T=t)
    bound = math.log(50 / math.sqrt(1 - zeta ** 2)) / (zeta * wn)
    print(f"   zeta {zeta}: overshoot {m['overshoot']:.4f}% (formula {f['overshoot']:.4f}%, step_info {info['Overshoot']:.4f}%), "
          f"peak at {m['peak_time']:.3f} s (formula {f['peak_time']:.4f} s)")
    print(f"            settling {m['settling']:.3f} s (step_info {info['SettlingTime']:.3f} s, 4/(zeta wn) {f['settling_estimate']:.3f} s,"
          f" envelope {bound:.3f} s); rise {m['rise']:.4f} s (step_info {info['RiseTime']:.3f} s)")
```
```output
5. First-order step responses (h = 0.01 s): simulated against the closed forms and step_info
   CPU: tau = 15 s, at tau 63.2%; rise 32.96 s (tau ln 9 = 32.96), settling 58.69 s (tau ln 50 = 58.68); step_info 32.95 s, 58.69 s
   car: tau = 20 s, at tau 63.2%; rise 43.94 s (tau ln 9 = 43.94), settling 78.25 s (tau ln 50 = 78.24); step_info 43.95 s, 78.25 s
6. Second order, wn = 2 rad/s (h = 0.001 s, 30 s): simulated against the closed forms and step_info
   zeta 0.1: overshoot 72.9247% (formula 72.9248%, step_info 72.9247%), peak at 1.579 s (formula 1.5787 s)
            settling 19.192 s (step_info 19.192 s, 4/(zeta wn) 20.000 s, envelope 19.585 s); rise 0.5521 s (step_info 0.552 s)
   zeta 0.3: overshoot 37.2326% (formula 37.2326%, step_info 37.2326%), peak at 1.647 s (formula 1.6466 s)
            settling 5.616 s (step_info 5.616 s, 4/(zeta wn) 6.667 s, envelope 6.599 s); rise 0.6607 s (step_info 0.660 s)
   zeta 0.5: overshoot 16.3034% (formula 16.3034%, step_info 16.3034%), peak at 1.814 s (formula 1.8138 s)
            settling 4.039 s (step_info 4.039 s, 4/(zeta wn) 4.000 s, envelope 4.056 s); rise 0.8188 s (step_info 0.818 s)
   zeta 0.7: overshoot 4.5988% (formula 4.5988%, step_info 4.5988%), peak at 2.200 s (formula 2.1996 s)
            settling 2.990 s (step_info 2.990 s, 4/(zeta wn) 2.857 s, envelope 3.035 s); rise 1.0631 s (step_info 1.063 s)
   zeta 0.9: overshoot 0.1524% (formula 0.1524%, step_info 0.1524%), peak at 3.604 s (formula 3.6037 s)
            settling 2.350 s (step_info 2.350 s, 4/(zeta wn) 2.222 s, envelope 2.635 s); rise 1.4415 s (step_info 1.441 s)
```
:::

The exact step and Euler's nearly agree at $h=1$ s and part beyond: at $h=20$ s Euler's temperature alternates on its way to the right value, at 30 s it alternates for ever between 0 and 60 K, and at 40 s it grows without limit, while the exact step lands on the true curve at every sample. Each library result matches the hand computation it repeats: `c2d` the closed form, `step_response` the matrix exponential, `linearize` and `jacobian` SymPy's fractions, and `step_info` the closed forms for overshoot. At 12° the linear CartPole model predicts the angular acceleration from rest with no applied force to within about 1%. For the queue, reducing the number of replicas from 9 to 6 leaves the linear prediction of waiting time 11% too low.

## Elsewhere on this site {#elsewhere}

[Calculus, Module 13](../calculus/module_13_EN.html#euler) introduces Euler's method, [its Runge–Kutta section](../calculus/module_13_EN.html#rk4) the integrator inside `NonlinearPlant`, [its cooling law](../calculus/module_13_EN.html#cooling) the processor's model, and [its second-order equations](../calculus/module_13_EN.html#second-order) the damped spring behind $\zeta$ and $\omega_n$. [Mathematical Foundations, Module 17](../math/module_17_EN.html#s6) proves when Euler's method keeps a decaying solution decaying. [Calculus, Module 15](../calculus/module_15_EN.html#taylor-polynomials) builds the Taylor polynomials that linearisation truncates after the first-order terms, and [Linear Algebra, Module 9](../linear-algebra/module_09_EN.html#eigenpairs) the eigenvalues and diagonalisation that split a state-space model into modes. In this series, Module 1 used these models without deriving them; [Module 3](module_03_EN.html#complex) brings the complex eigenvalues of oscillating modes, and transfer functions; Module 7 derives `c2d_zoh`; and Module 8 designs on CartPole's linear model.

## Exercises {#exercises}

:::: exercise The processor after a power step {#ex-2-1} ★
The processor ($\tau=15$ s, $R=0.3$ K/W) is at rest when its power steps up by 100 W. (a) What is its final temperature rise, its rise after 10 s, and when is it within 2% of the final value? (b) A firmware loop predicts the temperature with Euler's method every 20 s. What does it predict after 20, 40 and 60 s, and what are the true values? (c) Which Euler steps give decay, and which give decay without alternation?
::: solution
(a) $0.3\times100=30$ K. After 10 s, $30\,(1-e^{-10/15})=14.60$ K. Within 2% after $15\ln50=58.68$ s.

(b) Euler's step is $x_{k+1}=(1-20/15)\,x_k+(20/15)\times30$, that is $x_{k+1}=-x_k/3+40$. From 0 it predicts 40 K, then 26.67 K, then 31.11 K: its first step overshoots the final 30 K, which the true response never does. The true values are $30\,(1-e^{-4/3})=22.09$ K, $30\,(1-e^{-8/3})=27.92$ K and $30\,(1-e^{-4})=29.45$ K.

(c) Stable for $h<2\tau=30$ s; free of alternation for $h\le\tau=15$ s, where the factor $1-h/\tau$ is not negative.
```check
same(Rational(3, 10)*100, 30)
rounds(30*(1 - exp(-Rational(10, 15))), "14.60")
rounds(15*log(50), "58.68")
xe_ = [0]
for _ in range(3):
    xe_.append((1 - Rational(20, 15))*xe_[-1] + Rational(20, 15)*30)
same(xe_[1:], [40, Rational(80, 3), Rational(280, 9)])
rounds(Rational(80, 3), "26.67")
rounds(Rational(280, 9), "31.11")
rounds(30*(1 - exp(-Rational(4, 3))), "22.09")
rounds(30*(1 - exp(-Rational(8, 3))), "27.92")
rounds(30*(1 - exp(-4)), "29.45")
holds(1 - Rational(15, 15) >= 0)
```
:::
::::

:::: exercise Tuning CartPole's balance by ζ and ω_n {#ex-2-2} ★★
Module 1 held CartPole upright with $u=30\,\theta+5\,\dot\theta$. (a) Using the linear model $\ddot\theta=a_\theta\theta+b_\theta u$, write the closed loop in the form $\ddot\theta+2\zeta\omega_n\dot\theta+\omega_n^2\theta=0$ and find $\omega_n$ and $\zeta$. (b) Choose $k_p$ and $k_d$ in $u=k_p\theta+k_d\dot\theta$ for $\omega_n=6$ rad/s and $\zeta=0.7$. (c) Module 1's simulation found the angle within 0.001 rad, 2% of its starting 0.05 rad, from 1.12 s. Compare with $4/(\zeta\omega_n)$, and estimate the same time for the new gains.
::: solution
(a) $\ddot\theta=(a_\theta+b_\theta k_p)\theta+b_\theta k_d\dot\theta$, so $\omega_n^2=-(a_\theta+b_\theta k_p)=(60/41)\times30-3234/205\approx28.127$, $\omega_n=5.303$ rad/s, and $2\zeta\omega_n=-b_\theta k_d=7.317$, $\zeta=0.690$.

(b) $k_p=(\omega_n^2+a_\theta)/|b_\theta|=(36+3{,}234/205)\times41/60=35.38$ N per rad and $k_d=2\zeta\omega_n/|b_\theta|=8.4\times41/60=5.74$ N s per rad, both exact to these digits.

(c) $4/(0.690\times5.303)=1.09$ s, close to the simulated 1.12 s. That is an estimate; for the linear model the envelope gives a bound, $\ln\big(50/\sqrt{1-\zeta^2}\big)/(\zeta\omega_n)=1.16$ s, and the simulation, on the nonlinear model with Gymnasium's Euler steps, lies between the two. For the new gains, $4/(0.7\times6)=0.95$ s.
```check
ath2_, bth2_ = Rational(3234, 205), Rational(-60, 41)
wn2_ = -(ath2_ + bth2_*30)
rounds(wn2_, "28.127")
rounds(sqrt(wn2_), "5.303")
rounds(-bth2_*5, "7.317")
zz_ = -bth2_*5/(2*sqrt(wn2_))
rounds(zz_, "0.690")
kp2_ = (36 + ath2_)/(-bth2_)
kd2_ = Rational(2*7*6, 10)/(-bth2_)
same(kp2_, Rational(3538, 100))
same(kd2_, Rational(574, 100))
same(-(ath2_ + bth2_*kp2_), 36)
same(-bth2_*kd2_, Rational(84, 10))
rounds(4/(zz_*sqrt(wn2_)), "1.09")
rounds(log(50/sqrt(1 - zz_**2))/(zz_*sqrt(wn2_)), "1.16")
holds(4/(zz_*sqrt(wn2_)) < Rational(112, 100) < log(50/sqrt(1 - zz_**2))/(zz_*sqrt(wn2_)))   # Module 1's 1.12 s lies between
rounds(Rational(4, 1)/(Rational(7, 10)*6), "0.95")
same(Rational(2, 100)*Rational(5, 100), Rational(1, 1000))
```
:::
::::

:::: exercise A fast mode that limits Euler {#ex-2-3} ★★★
(a) Assume $A$ has a basis of real eigenvectors and $h>0$. Show that Euler's step for $\dot x=Ax$, $x_{k+1}=(I+hA)\,x_k$, multiplies each mode of $A$ by $1+h\lambda_i$ where the exact step multiplies it by $e^{\lambda_ih}$, and conclude that for real negative eigenvalues Euler's step is stable if and only if $h<2/|\lambda_i|$ for every $i$. (b) For the DC motor, find the upper limit on a stable Euler step, and compare it with the time constant that governs the response. Compare Euler's factors with the exact ones at $h=0.1$ s. (c) How short must $h$ be for Euler's factor for the slow mode to be within 1% of the exact one?
::: solution
(a) With $A=V\Lambda V^{-1}$, $I+hA=V(I+h\Lambda)V^{-1}$, so $(I+hA)^k=V(I+h\Lambda)^kV^{-1}$: in eigenvector coordinates each mode is multiplied by $1+h\lambda_i$ at every step, while $e^{Ah}=Ve^{\Lambda h}V^{-1}$ multiplies it by $e^{\lambda_ih}$. A mode with $\lambda_i<0$ decays under Euler's step if and only if $|1+h\lambda_i|<1$, that is $0<h<2/|\lambda_i|$; all modes decay if this holds for the largest $|\lambda_i|$.

(b) The fast mode, $\lambda=-9.9975$, sets the limit: $h<2/9.9975=0.2001$ s. The response is governed by the slow mode, with time constant 0.4994 s, and settles in 2.066 s, yet the fast mode, which has all but vanished after half a second, sets the step limit near 0.2 s. In fact $h=0.2$ s still works, just inside the boundary. If fast decaying modes force an explicit method to take much shorter steps than accuracy on the slow response requires, the problem is **stiff**. At $h=0.1$ s, Euler's factors are 0.7997 for the slow mode against an exact 0.8185, and 0.0003 for the fast mode against 0.3680. The exact step of `c2d_zoh` has no such limit.

(c) With $s=|\lambda|h$, the relative error of Euler's factor is $\big(e^{-s}-(1-s)\big)/e^{-s}=1-(1-s)\,e^{s}$, which reaches 1% at $s=0.1352$, so $h\le0.1352/2.0025=0.0675$ s: about a seventh of the slow time constant, for 1% per step.
```check
Ad3_ = Matrix([[-10, 1], [-Rational(2, 100), -2]])
ls_, lf_ = -6 + sqrt(Rational(1598, 100)), -6 - sqrt(Rational(1598, 100))
same(sorted(Ad3_.eigenvals(multiple=True), key=lambda v: float(v)), [lf_, ls_])
P3_, D3_ = Ad3_.diagonalize()
hs_ = symbols('h_s', positive=True)
same(simplify((eye(2) + hs_*Ad3_) - P3_*(eye(2) + hs_*D3_)*P3_.inv()), zeros(2, 2))
rounds(-2/lf_, "0.2001")
rounds(-1/ls_, "0.4994")
rounds(1 + Rational(1, 10)*ls_, "0.7997")
rounds(exp(Rational(1, 10)*ls_), "0.8185")
rounds(1 + Rational(1, 10)*lf_, "0.0003")
rounds(exp(Rational(1, 10)*lf_), "0.3680")
s3_ = nsolve(1 - (1 - t)*exp(t) - Rational(1, 100), t, 0.1)
rounds(s3_, "0.1352")
rounds(s3_/(-ls_), "0.0675")
rounds((-1/ls_)/(s3_/(-ls_)), "7.4")
```
:::
::::

## Check yourself {#quiz}

```quiz
? A system $15\dot y+y=u$ receives a step input from rest. What fraction of its final change has it made after 15 s?
- [ ] 50%
- [x] 63.2%
- [ ] 90%
> $1-e^{-1}=0.632$. It reaches 90% at $\tau\ln10=2.30\,\tau$ and stays within 2% from $\tau\ln50=3.91\,\tau$.

? Two standard second-order systems without zeros have $\zeta=0.3$; one has $\omega_n=2$ rad/s and the other 20 rad/s. How do their unit-step responses from rest compare?
- [x] The same overshoot, 37.23%; the faster one peaks ten times sooner, at 0.165 s
- [ ] The faster one overshoots ten times less
- [ ] The faster one overshoots more, because it moves faster
> The overshoot $e^{-\pi\zeta/\sqrt{1-\zeta^2}}$ depends on $\zeta$ alone; $\omega_n$ scales time.

? CartPole's linear model has eigenvalues 0, 0, −3.97 and 3.97. What does the 3.97 say?
- [x] Near upright, the unstable angular mode grows like $e^{3.97t}$, doubling every 0.175 s
- [ ] The pole swings with a period of 3.97 s
- [ ] The cart's speed decays with time constant $1/3.97$ s
> A positive real eigenvalue is a mode that grows; the doubling time is $\ln2/3.97$.
```
