---
title: Glossary
lead: Look up the terms used in the lessons.
---

## Feedback and models {#part1}

| Term | Meaning |
|---|---|
| Feedback | Acting on a measurement of the output, not only on a plan and a model. |
| Plant | The system being controlled, with input $u$ and output $y$. |
| Reference | The output wanted, $r$; also called the setpoint. |
| Error | The reference minus the measured output, $e=r-y$. |
| Disturbance | An input to the plant that the controller does not choose, $d$: a grade, a hot room, a burst of requests. |
| Open loop | Control computed from the reference and a model alone, without measuring the output. |
| Closed loop | Control that measures the output and acts on the error. |
| Block diagram | A drawing of a loop: blocks for systems, arrows for signals, circles that add signals with the signs marked. |
| Feedforward | The part of the input computed from the reference by a model, such as $r/P$. |
| Loop gain | $L=PC$, the factor by which a change is multiplied on its way round the loop. |
| Sensitivity | $S=1/(1+L)$, the factor by which feedback divides a disturbance's effect and a relative error in the plant. |
| Complementary sensitivity | $T=L/(1+L)$, the closed loop's gain from reference to output, and the factor by which a sensor's error reaches the output. |
| Sampling period | The interval $h$ at which a digital controller measures and acts. |
| Zero-order hold | Holding the input constant between samples, as a digital controller does. |
| State | The numbers that, with the inputs from now on, fix a system's future. |
| State-space form | $\dot x=Ax+Bu$, $y=Cx+Du$: a linear model as first-order equations in a state vector. |
| Difference equation | A rule $x_{k+1}=g(x_k,u_k)$ that steps a model one sampling period at a time. |
| Time constant | $\tau$ in $\tau\dot x=-x+Ku$: the time to make 63.2% of a change. |
| Steady-state gain | The change in the output per unit change in a constant input, once it has settled: $K$, or $-CA^{-1}B+D$. |
| Integrator | A system whose output adds up its input, such as a queue, $\dot q=\lambda-\mu n$; it has no steady state unless its input is zero. |
| Mode | A free response $e^{\lambda t}v$ along an eigenvector $v$ of $A$; it decays if the real eigenvalue $\lambda$ is negative. |
| Stiff | Said of a model whose modes have very different speeds, so that Euler's method needs steps far shorter than the response it follows. |
| Operating point | A state and input $(x_0,u_0)$ about which a model is linearised; an equilibrium if $f(x_0,u_0)=0$. |
| Linearisation | Replacing a nonlinear model near an operating point by the first-order terms of its Taylor expansion. |
| Natural frequency | $\omega_n$ in $\ddot y+2\zeta\omega_n\dot y+\omega_n^2y=\omega_n^2u$; it sets the time scale of a second-order response. |
| Damping ratio | $\zeta$ in the same equation; it alone sets the overshoot, and $\zeta\ge1$ means no oscillation. |
| Overshoot | How far a step response's peak exceeds its final value, as a fraction or percentage of it. |
| Rise time and settling time | The time from 10% to 90% of the final value, and the time after which the response stays within 2% of it. |
| Complex number | $z=a+jb$ with $j^2=-1$: real part $a$, imaginary part $b$. Control writes $j$ where mathematics writes $i$. |
| Modulus and argument | $\lvert z\rvert=\sqrt{a^2+b^2}$ and the angle $\angle z$ from the positive real axis, so that $z=\lvert z\rvert e^{j\angle z}$. |
| Euler's formula | $e^{j\theta}=\cos\theta+j\sin\theta$. |
| s-plane | The complex plane of the Laplace variable $s$, where poles are drawn: modes in the left half decay, in the right half they grow. |
| Laplace transform | $F(s)=\int_0^\infty f(t)e^{-st}\,dt$, which turns linear differential equations from rest into algebra. |
| Transfer function | The transform of the output divided by the transform of the input, with every initial condition zero: $G(s)=Y(s)/U(s)$. |
| Pole | A root of a transfer function's denominator; each contributes a mode $e^{pt}$ to the response. |
| Zero | A root of a transfer function's numerator; it changes the weights of the modes, not the modes themselves. |
| Stable | Every pole in the open left half-plane: every mode decays, and bounded inputs give bounded outputs. |
| Marginally stable | No pole in the right half-plane and some on the imaginary axis, each of them simple, so that their modes neither grow nor decay; a repeated pole on the axis makes the system unstable. |
| DC gain | $G(0)$, the steady output per unit of constant input of a stable system; Module 2's steady-state gain. |
| Final-value theorem | $\lim_{t\to\infty}y(t)=\lim_{s\to0}sY(s)$, true only when every pole of $sY(s)$ has a negative real part. |
| Closed-loop poles | The roots of $1+L(s)=0$; they decide whether a loop is stable. |
| Routh array | A table built from a polynomial's coefficients; when its first column has no zero, the column's sign changes count the roots in the right half-plane. |
| PID controller | A controller whose output is $k_pe+k_i\int e\,dt+k_d\,de/dt$, often with the derivative taken of $-y$ instead of $e$. |
| Proportional, integral and derivative action | The three terms: on the present error, on its accumulated past, and on its rate of change. |
| Standard form | $K\big(1+1/(T_is)+T_ds\big)$, with integral time $T_i$ and derivative time $T_d$, the form tuning rules use. |
| System type | The number of integrators, poles at $s=0$, in the loop transfer function $L$. |
| Steady-state error | The error left once a stable loop has settled, read from $E=S\,R$ with the final-value theorem. |
| Incremental form | A PI controller written as a change per sample, $n_k=n_{k-1}+k_p(e_k-e_{k-1})+k_ihe_k$, as an autoscaler adjusts its replicas. |
| Integral windup | The growth of the integral while the actuator is saturated, which must later be undone by overshoot. |
| Setpoint weighting | Taking the proportional term on $br-y$ instead of $r-y$; $b=0$ removes the zero a PI controller adds to $T$, and with it the extra overshoot to reference steps, without changing the response to disturbances. |
| Clamping | Anti-windup by freezing the integral while the output saturates in the direction the error pushes it; also called conditional integration. |
| Derivative kick | The spike that a derivative of the error puts into the output when the reference steps. |
| Derivative filter | A first-order low-pass on the derivative, $k_ds/(T_fs+1)$, which caps its gain at high frequencies at $k_d/T_f$. |
| Ultimate gain and period | $K_u$ and $T_u$: the proportional gain at which a loop oscillates steadily, and the period of that oscillation. |
| Quarter-amplitude decay | Ziegler and Nichols' target: each peak of the response a quarter the size of the one a period before. |
| SIMC rules | Skogestad's tuning rules (2003) from a first-order model with a delay, with one knob, the closed-loop time constant $\tau_c$. |
| Half rule | Skogestad's model reduction: half of the second-largest time constant goes to $\tau_1$ and half to the delay, and every smaller one to the delay. |
