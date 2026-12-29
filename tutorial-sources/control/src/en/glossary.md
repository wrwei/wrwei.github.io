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
| Sensitivity | $S=1/(1+L)$, the multiplier on an output disturbance. It also scales small relative changes in the plant into relative changes in $T$. |
| Complementary sensitivity | $T=L/(1+L)$, the closed loop's gain from reference to output. Additive sensor noise reaches the output through $-T$. |
| Sampling period | The interval $h$ at which a digital controller measures and acts. |
| Zero-order hold | Holding the input constant between samples, as a digital controller does. |
| State | The numbers that, with the inputs from now on, fix a system's future. |
| State-space form | $\dot x=Ax+Bu$, $y=Cx+Du$: a linear model as first-order equations in a state vector. |
| Difference equation | A rule $x_{k+1}=g(x_k,u_k)$ that steps a model one sampling period at a time. |
| Time constant | $\tau$ in $\tau\dot x=-x+Ku$: the time to make 63.2% of a change. |
| Steady-state gain | The change in the output per unit change in a constant input, once it has settled: $K$, or $-CA^{-1}B+D$. |
| Integrator | A system whose output adds up its input, such as a nonempty queue, $\dot q=\lambda-\mu n$; it has no steady state unless its input is zero. |
| Mode | A free response $e^{\lambda t}v$ along an eigenvector $v$ of $A$; it decays if the real part of $\lambda$ is negative. |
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
| Pole | A root $p$ of the denominator after cancellation. A simple pole gives a mode $e^{pt}$ and repeated poles also give terms such as $te^{pt}$. |
| Zero | A root of the numerator after cancellation. Zeros affect the weights of the modes. |
| Stable | Every pole in the open left half-plane: every mode decays, and bounded inputs give bounded outputs. |
| Marginally stable | No pole in the right half-plane and some on the imaginary axis, each of them simple, so that their modes neither grow nor decay; a repeated pole on the axis makes the system unstable. |
| DC gain | $G(0)$, the steady output per unit of constant input of a stable system; Module 2's steady-state gain. |
| Final-value theorem | $\lim_{t\to\infty}y(t)=\lim_{s\to0}sY(s)$, for strictly proper rational $Y(s)$ exactly when every pole of $sY(s)$ has a negative real part. |
| Closed-loop poles | For unity feedback with $L=n/d$ in lowest terms, the roots of $d+n$. Check for hidden unstable modes before judging internal stability. |
| Routh array | A table built from a polynomial's coefficients; when its first column has no zero, the column's sign changes count the roots in the right half-plane. |
| PID controller | A controller whose output is $k_pe+k_i\int e\,dt+k_d\,de/dt$, often with the derivative taken of $-y$ instead of $e$. |
| Proportional, integral and derivative action | The three terms: on the present error, on its accumulated past, and on its rate of change. |
| Standard form | $K\big(1+1/(T_is)+T_ds\big)$, with integral time $T_i$ and derivative time $T_d$, the form tuning rules use. |
| System type | The number of integrators, poles at $s=0$, in the loop transfer function $L$. |
| Steady-state error | The error left once a stable loop has settled, read from $E=S\,R$ with the final-value theorem. |
| Incremental form | A PI controller written as a change per sample, $n_k=n_{k-1}+k_p(e_k-e_{k-1})+k_ihe_k$, as an autoscaler adjusts its replicas. |
| Integral windup | The growth of the integral while the actuator is saturated, which can cause overshoot. |
| Setpoint weighting | Taking the proportional term on $\beta r-y$ instead of $r-y$; $\beta=0$ removes the zero a PI controller adds to $T$, and with it the extra overshoot to reference steps, without changing the response to disturbances. |
| Clamping | Anti-windup by freezing the integral while the output saturates in the direction the error pushes it; also called conditional integration. |
| Derivative kick | The spike that a derivative of the error puts into the output when the reference steps. |
| Derivative filter | A first-order low-pass on the derivative, $k_ds/(T_fs+1)$, which caps its gain at high frequencies at $k_d/T_f$. |
| Ultimate gain and period | $K_u$ and $T_u$: the proportional gain at which a loop oscillates steadily, and the period of that oscillation. |
| Quarter-amplitude decay | Ziegler and Nichols' target: each peak of the response a quarter the size of the one a period before. |
| SIMC rules | Skogestad's tuning rules (2003) from a first-order model with a delay, with one knob, the closed-loop time constant $\tau_c$. |
| Half rule | Skogestad's model reduction: half of the second-largest time constant goes to $\tau_1$ and half to the delay, and every smaller one to the delay. |

## Analysis and design {#part2}

| Term | Meaning |
|---|---|
| Frequency response | $G(j\omega)$, the transfer function on the imaginary axis: the gain and phase a stable system applies to a sinusoid of frequency $\omega$. |
| Gain (of a frequency response) | $\lvert G(j\omega)\rvert$, the factor by which a sinusoid's amplitude is multiplied. |
| Phase (of a frequency response) | $\arg G(j\omega)$, the angle by which a sinusoid is shifted; negative means a lag. |
| Bode plot | Gain in decibels and phase in degrees, both against frequency on a logarithmic axis. |
| Decibel | $20\log_{10}$ of a gain: a factor of 10 is 20 dB, 2 is 6.02 dB, $1/\sqrt2$ is $-3.01$ dB. |
| Corner frequency | The frequency $p$ of a real pole or zero $1+s/p$, where its two asymptotes meet. |
| Asymptotes | The straight lines a Bode sketch is made of: flat below a corner, sloping 20 dB per decade for each pole or zero above it. |
| Resonant peak | The largest gain of a lightly damped system, above its value at zero frequency: 1.747 at 1.811 rad/s for $\zeta=0.3$, $\omega_n=2$ rad/s. |
| Bandwidth | The frequency at which a system's gain has fallen to $1/\sqrt2$ (3.01 dB below) of its value at zero frequency; python-control's `bandwidth` uses exactly 3 dB. |
| Impulse response | For $D=0$, $g(t)=Ce^{At}B$, the output after a unit impulse at $t=0$ from rest. |
| Convolution | $(g*u)(t)=\int_0^tg(t-\sigma)u(\sigma)\,d\sigma$, the output of a linear time-invariant system from rest. |
| Eigenfunction of a system | An input that produces a constant multiple of itself. In sinusoidal steady state, $e^{j\omega t}$ is multiplied by $G(j\omega)$. |
| Argument principle | As $s$ goes once clockwise round a simple closed curve avoiding zeros and poles of a rational $f$, $f(s)$ goes clockwise round the origin as many times as $f$ has zeros minus poles inside it, counted with multiplicity. |
| Nyquist contour | Up the imaginary axis and back round a large half-circle through the right half-plane: a clockwise curve enclosing it. |
| Nyquist plot | The curve $L(j\omega)$ in the complex plane; usually drawn for $\omega>0$, the negative frequencies giving its mirror image. |
| Nyquist criterion | $Z=N+P$: closed-loop poles in the right half-plane equal the clockwise encirclements of −1 plus the open-loop poles there. |
| Gain margin | A critical gain factor, possibly below one, $1/\lvert L\rvert$ where the phase is −180°. |
| Phase margin | The extra phase lag the loop can take, $180°+\arg L$ where $\lvert L\rvert=1$. |
| Phase crossover frequency | $\omega_{pc}$, where $\arg L=-180°$; python-control's `margin` calls it `wcg`. |
| Gain crossover frequency | $\omega_{gc}$, where $\lvert L\rvert=1$; python-control's `margin` calls it `wcp`. |
| Delay margin | The delay at which a stable loop first loses stability. For a single gain crossover this is $\varphi_m/\omega_{gc}$ with $\varphi_m$ in radians. |
| Sensitivity function | $S=1/(1+L)$, the factor by which feedback changes an output disturbance and a relative error in the plant. |
| Complementary sensitivity function | $T=L/(1+L)$, the reference-to-output gain. The sensor-noise gain is $-T$. See Module 6 for a sufficient robustness test. |
| Peak sensitivity | $M_s=\max_\omega\lvert S(j\omega)\rvert$, the inverse of the shortest distance from the Nyquist plot to −1; python-control's `sm` is $1/M_s$. |
| Relative degree | The number of poles of a transfer function minus the number of zeros. |
| Waterbed effect | For rational loops with stable feedback and relative degree at least two, reducing $\lvert S\rvert$ below 1 over one band raises it above 1 over another. |
| Time delay | $e^{-s\tau}$: no change of gain, a phase of $-\omega\tau$ radians. |
| Padé approximation | A ratio of polynomials matching the Taylor series of $e^{-s\tau}$ to its first $2n+1$ terms (`ct.pade(tau, n)`); an approximation, good at low frequency. |
| $z$-transform | $X(z)=\sum_{k\ge0}x_kz^{-k}$ of a sequence; a shift one step ahead multiplies it by $z$, less a term for the starting value. |
| Discrete transfer function | $H(z)=C(zI-A_d)^{-1}B_d+D$, the $z$-transform of the output over that of the input, from rest. |
| Unit circle | $\lvert z\rvert=1$, the image of the imaginary axis under $z=e^{sh}$; discrete poles inside it give decaying modes. |
| Spectral radius | The largest eigenvalue modulus of a matrix; the loop $x_{k+1}=Mx_k$ is stable when it is below 1. |
| Bilinear (Tustin) map | The substitution $s=\tfrac2h\tfrac{z-1}{z+1}$, trapezoidal integration; keeps a stable design stable and changes $C$ and $D$ as well as $A$ and $B$. |
| Prewarping | Adjusting a continuous design so that the bilinear map's bent frequency axis lands one chosen frequency exactly. |
| Nyquist frequency | $\pi/h$, half the sampling frequency $2\pi/h$; only frequencies below it can be told apart from samples. |
| Alias | A component above the Nyquist frequency that appears in the samples as a slower one, as a 20 s burst read every 15 s appears as a 60 s wave. |
| Deadbeat | Reaching the target in a finite number of samples: every discrete pole at $z=0$. The ideal ratio rule has this property for constant load with a current inverse-replica metric, continuous counts and no limits or tolerance band. |
| Dead zone | A band of error inside which a controller does nothing; Kubernetes' tolerance of ±0.1 on the ratio of metric to target. |
| Rate limit | A bound on how fast a controller's output may change. The testbed caps the new replica count at $\max(2\times\text{current},4)$ on each scale-up. |
| Stabilisation window | Kubernetes' scale-down rule: the replica count may fall only to the largest recommendation of the last 300 s, a running maximum that delays decreases without limiting their size. |
| State feedback | A control law $u=-Kx$ that uses the whole state; the closed loop is $\dot x=(A-BK)x$. |
| Controllable | The input can take the state from any point to any other in finite time; $\operatorname{rank}W_c=n$. |
| Controllability matrix | $W_c=\begin{bmatrix}B&AB&\cdots&A^{n-1}B\end{bmatrix}$, whose columns span every state the input can reach from zero. |
| Controllability Gramian | $W=\int_0^\infty e^{At}BB^{\mathsf T}e^{A^{\mathsf T}t}dt$ of a stable system. For a controllable pair the minimum energy to reach $x$ from rest approaches $x^{\mathsf T}W^{-1}x$ as the horizon grows. |
| Observable | The initial state can be worked out from the output and the known input over a finite time; $\operatorname{rank}W_o=n$. |
| Observability matrix | $W_o$, the rows $C,CA,\dots,CA^{n-1}$ stacked, which map the state to the zero-input output and its derivatives. |
| Duality | Observability of $(A,C)$ is controllability of $(A^{\mathsf T},C^{\mathsf T})$, so an observer gain is designed as a state-feedback gain. |
| Pole placement | Choosing $K$ so that $A-BK$ has eigenvalues you name; possible for every choice exactly when the system is controllable. |
| Ackermann's formula | $K=\begin{bmatrix}0&\cdots&0&1\end{bmatrix}W_c^{-1}\varphi(A)$, the unique pole-placing gain for one input. |
| `place` | python-control's pole placement, SciPy's `place_poles` with the method of Tits and Yang (1996); handles several inputs, refuses a pole repeated more than $\operatorname{rank}B$ times. |
| Observer | A copy of the model, driven by the input and corrected by $L(y-C\hat x)$, whose state $\hat x$ estimates the plant's. |
| Estimation error | $e=x-\hat x$; for an observer it obeys $\dot e=(A-LC)e$ whatever the input. |
| Separation principle | With $u=-K\hat x$, the closed-loop poles are those of $A-BK$ together with those of $A-LC$, so the two gains are designed apart. |

## Optimal control, estimation and constraints {#part3}

| Term | Meaning |
|---|---|
| Linear quadratic regulator (LQR) | The state feedback $u=-Kx$ that minimises a quadratic cost of state and input for a linear plant; $K$ comes from a Riccati equation. |
| Cost-to-go | The least cost of the remaining steps from a given state; for LQR the quadratic form $x^\top P_kx$. |
| Riccati recursion | The backward update $P_k=Q+A^\top P_{k+1}(A-BK_k)$ that dynamic programming gives for LQR: value iteration with quadratic values. |
| Discrete algebraic Riccati equation (DARE) | The fixed point of the Riccati recursion, whose solution gives the infinite-horizon discrete LQR gain. |
| Continuous algebraic Riccati equation (CARE) | $A^\top P+PA-PBR^{-1}B^\top P+Q=0$, whose solution gives the continuous LQR gain $K=R^{-1}B^\top P$. |
| Stabilisable | Every nondecaying mode of $A$ can be moved by the input; needed for an LQR gain that stabilises. |
| Detectable | Every nondecaying mode of $A$ shows up in the output or, for LQR, in the cost $x^\top Qx$; a standard hypothesis for convergence of the Riccati recursion. |
| Bryson's rule | A rule of thumb that scales each weight by the largest tolerable value of its variable, $Q_{ii}=1/x_{i,\max}^2$, $R_{jj}=1/u_{j,\max}^2$. |
| Lyapunov function | A function of the state that is zero at the equilibrium, positive elsewhere, and never increases along trajectories; the LQR cost-to-go has these properties when $P$ is positive definite. |
| Loop broken at the plant input | The loop seen from where the control signal enters the plant, $L(s)=K(sI-A)^{-1}B$ for state feedback; LQR's margin guarantees are stated there. |
| Return difference equality | $\lvert1+L(j\omega)\rvert^2=1+\lVert Q^{1/2}(j\omega I-A)^{-1}B\rVert^2/R$ for continuous single-input LQR (Kalman, 1964), which keeps the Nyquist curve out of the unit disc around $-1$. |
| Nominal control | Fitting a model from data, by least squares for LQR, and designing for the fitted model as if it were true; also called certainty equivalence. |
| Pure random search | A derivative-free method that perturbs the policy's parameters along random directions and steps along the measured differences in cost (Recht, 2018, Section 3.3.3). |
| Prior and posterior | The belief about the state before and after a measurement; for the Kalman filter, Gaussians with means $\hat x^-$, $\hat x^+$ and covariances $P^-$, $P^+$. |
| Kalman filter | The estimator that alternates a prediction from the model with a correction by each measurement, optimal for a linear model with Gaussian noise. |
| Innovation | $y-C\hat x^-$, the part of a measurement the prediction did not foresee; its covariance is $S=CP^-C^\top+R$. |
| Filter gain | $K=P^-C^\top S^{-1}$, the fraction of the innovation added to the prediction: $\hat x^+=\hat x^-+K(y-C\hat x^-)$. |
| Predictor gain | $L=AK$, the gain of the filter written as one recursion on predictions; what python-control's `dlqe` returns. |
| Joseph form | Writing the posterior covariance as $(I-KC)P^-(I-KC)^\top+KRK^\top$, equal to $(I-KC)P^-$ for the optimal gain and less prone to losing symmetry or positive semidefiniteness through rounding. |
| Kalman–LQR duality | The filter's Riccati equation is the regulator's with $A^\top$ for $A$ and $C^\top$ for $B$, run forwards in time instead of backwards. |
| Random walk | A state that changes by independent noise each step, $x_{k+1}=x_k+w_k$: a model for a quantity that drifts, such as an arrival rate. |
| Exponential smoothing | $\hat x\leftarrow\hat x+K(y-\hat x)$ with a fixed weight; the steady-state Kalman filter of a random walk. |
| Kalman–Bucy filter | The continuous-time Kalman filter, with gain $L=PC^\top R^{-1}$ and $P$ from a continuous Riccati equation. |
| Linear quadratic Gaussian (LQG) control | LQR's gain applied to the Kalman filter's estimate, $u=-K\hat x$. |
| Certainty equivalence | For an unconstrained linear plant, control-independent Gaussian noise and a quadratic cost, the best output-feedback controller applies the full-state optimal gain to the best estimate. |
| Model predictive control (MPC) | At every sample, plan the next $N$ inputs that minimise a cost under the constraints, apply the first, and plan again from the measured state. |
| Receding horizon | The horizon of the plan always reaches $N$ steps beyond the present; another name for MPC is receding horizon control. |
| Prediction horizon | The number of steps $N$ a plan covers; for the double integrator, 20 steps of 0.1 s. |
| Condensed form | The MPC problem with the predicted states eliminated, so that only the inputs are unknowns. |
| Quadratic programme (QP) | Minimising a quadratic function subject to linear constraints. The examples here use convex costs. |
| Box constraint | A lower and an upper bound on each variable separately, such as $\lvert u\rvert\le1$ or $1\le n\le30$ replicas. |
| Active constraint | A constraint that holds with equality at the solution, such as an input at its limit. |
| KKT conditions | The optimality conditions of a constrained problem; for distinct box bounds a gradient component is zero inside, nonnegative at the lower bound and nonpositive at the upper bound. |
| Terminal cost | The cost $x_N^\top Q_f x_N$ assigned to the last predicted state to approximate the cost beyond the horizon. For unconstrained LQR, choosing $Q_f=P$ gives the exact remaining cost. |
| Clipped LQR | $u=\operatorname{clip}(-Kx)$: an LQR whose output is saturated afterwards, without planning for the limit. |
| Soft constraint | A constraint that may be violated at a penalty in the cost. The remaining hard constraints must still be feasible. |
| Projected gradient | A gradient step followed by projection back onto the feasible set; for a box, clipping each variable. |
| L-BFGS-B | SciPy's limited-memory quasi-Newton method with bounds; `loops.mpc_control` uses it with the exact gradient. |
| Step test | An experiment that changes an input in steps, here one replica a minute from a standing backlog, to identify a model from its response. |
| Dead time | A pure delay between an input and its first effect; for the testbed, 31 s from a replica request to its first served request. |
| Cold start | The time a new replica takes to become ready: scheduling, image pull, start and readiness check; 30 s in the capstone. |
| Metric delay | The age of the measurements a controller acts on; 10 s in the capstone. |
| Loop delay | All the delay around a loop, here 41 samples, which behaves like $\tau=40.5$ s in continuous time. |
| Disturbance feedforward | A control term computed from a measured disturbance, here $\hat\lambda/\mu$ replicas for the filtered arrival rate; it does not change the loop's margins. |
| Flapping | A replica count that changes back and forth with measurement noise; 504 changes in 20 minutes with raw arrivals as feedforward. |
| Headroom | Capacity kept beyond the load, as the HPA's 70% utilisation target keeps; the only defence against a surge faster than the loop delay. |
| Smith predictor | A controller that predicts the output over the plant's dead time with a model, so that it acts on the predicted rather than the delayed output. |
| Tolerance band | Kubernetes' dead zone: no change while the metric is within 10% of its target. |
| Replica-hours | Replicas that exist, ready or starting, summed over time: the cost of an autoscaling policy. |
