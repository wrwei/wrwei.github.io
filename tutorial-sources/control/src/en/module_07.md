---
title: Digital control
part: 2
minutes: 90
needs: Modules 3 and 6; [Linear Algebra, Module 9](../linear-algebra/module_09_EN.html)
lead: Turn a continuous design into code that runs every h seconds. Discretise a plant exactly with a zero-order hold and a controller with the bilinear map, read stability inside the unit circle, find the sample period at which a loop goes unstable, and read Kubernetes' autoscaler as the sampled controller it is.
goals:
  - Discretise a plant exactly for a zero-order hold, as one block matrix exponential that equals `control.c2d`, and a controller by the bilinear (Tustin) map, which changes C and D as well as A and B
  - Find the sample period at which a sampled loop goes unstable from the eigenvalues of its discrete closed loop; the series' PI autoscaler fails at h = 2.33 s, where treating the hold as a delay of h/2 predicts 3.30 s
  - Read Kubernetes' Horizontal Pod Autoscaler as a controller sampled every 15 s with a dead zone, a running maximum on scale-down and a rate limit on scale-up, and show on the testbed that the running maximum is what stops a metric one sync old from making it oscillate with a period of 90 s
---

Earlier modules analysed controllers in continuous time and simulated some of them in discrete time. A digital controller runs on a clock. It wakes every $h$ seconds, reads a measurement, computes, and writes an output that stays put until it wakes again: an autoscaler every 15 s, a motor drive every millisecond. This lesson makes the translation exact. It derives the discrete model of a plant whose input is held between samples as one matrix exponential, and reads stability from where the discrete poles sit relative to the unit circle. It turns a continuous controller into code with the bilinear map, the other standard discretisation; S4 and Mamba, two sequence models of machine learning, use these same two. It then counts what sampling costs, aliasing and about half a period of delay, and finds the sample period at which a loop goes unstable, exactly and by the delay estimate. Last, it reads Kubernetes' Horizontal Pod Autoscaler as a sampled controller and runs it on the series' testbed.

## Sampling and the zero-order hold {#zoh}

A digital controller sees the plant only at the **sampling instants** $t=kh$, $k=0,1,2,\dots$, where $h$ is the **sampling period**. It computes $u_k$ from what it has seen and writes it to the actuator, which holds it until the next instant: $u(t)=u_k$ for $kh\le t<(k+1)h$. That staircase is a **zero-order hold**. Over one period the plant $\dot x=Ax+Bu$ sees a constant input, so its state moves as the solution of a linear equation with constant forcing ([Calculus, Module 13](../calculus/module_13_EN.html#linear) solves the scalar case):
$$
x_{k+1}=e^{Ah}x_k+\int_0^h e^{A\sigma}\,d\sigma\;Bu_k .
$$
So the sampled plant is $x_{k+1}=A_dx_k+B_du_k$, $y_k=Cx_k+Du_k$, with
$$
A_d=e^{Ah},\qquad B_d=\int_0^h e^{A\sigma}\,d\sigma\;B .
$$
Nothing is approximated. At the sampling instants the discrete model and the continuous plant agree exactly, for any $h$, as long as the input really is held.

One matrix exponential computes both matrices. While $u$ is held it is a state that does not change, $\dot u=0$, so $(x,u)$ obeys a linear equation whose solution over one period is a matrix exponential, and its top row is the pair above:
$$
\exp\!\left(\begin{bmatrix}A&B\\0&0\end{bmatrix}h\right)=\begin{bmatrix}A_d&B_d\\0&I\end{bmatrix}.
$$
This is `loops.c2d_zoh`, and it is what `control.c2d(sys, h, method="zoh")` returns; the compute block finds the two equal. The tidier formula $B_d=A^{-1}(e^{Ah}-I)B$ needs $A$ to be invertible. The block exponential does not, which matters for every plant with an integrator, a queue among them.

::: example A car and a queue, discretised by hand
For a scalar plant $\dot x=ax+bu$ with $a\ne0$ the block matrix is $2\times2$, and its exponential is $\begin{bmatrix}e^{ah}&\tfrac ba(e^{ah}-1)\\0&1\end{bmatrix}$. The car of `cruise()` has $a=-1/20$ per second and $b=1/1{,}200$ per kilogram. At $h=1$ s, $A_d=e^{-1/20}=0.951229$ and $B_d=(1-e^{-1/20})/60=8.128\times10^{-4}$: a push of 1 N held for one second adds 0.8128 mm/s. The gain at rest, $B_d/(1-A_d)=1/60=0.016667$ (m/s)/N, is exactly the continuous plant's gain $-b/a=1/60$, the reciprocal of the drag coefficient of 60 N s/m; a hold keeps the steady-state gain. The queue $\dot q=\lambda-\mu n$ has $a=0$, where $(e^{ah}-1)/a$ tends to $h$, so $q_{k+1}=q_k+h(\lambda-\mu n_k)$, with $-\mu h=-10$ at $h=1$ s. For an integrator whose input is held, the step Euler's method would take is exact.
```check
a_ = symbols('a_', nonzero=True)
b_, h_ = symbols('b_ h_', positive=True)
same(exp(Matrix([[a_, b_], [0, 0]])*h_), Matrix([[exp(a_*h_), b_/a_*(exp(a_*h_) - 1)], [0, 1]]))
Ad_car = exp(-Rational(1, 20))
Bd_car = Rational(1, 1200)/(-Rational(1, 20))*(exp(-Rational(1, 20)) - 1)
rounds(Ad_car, "0.951229")
same(Bd_car, (1 - exp(-Rational(1, 20)))/60)
rounds(Bd_car*10**4, "8.128")
rounds(Bd_car*1000, "0.8128")
same(simplify(Bd_car/(1 - Ad_car)), Rational(1, 60))
rounds(Rational(1, 60), "0.016667")
same(limit((exp(a_*h_) - 1)/a_, a_, 0), h_)
same(exp(Matrix([[0, -10], [0, 0]])*1)[0, 1], -10)
```
:::

Sequences have their own transform. The **$z$-transform** of $x_0,x_1,\dots$ is $X(z)=\sum_{k\ge0}x_kz^{-k}$, and shifting the sequence one step ahead multiplies it by $z$ (less a term for the starting value), as differentiating multiplies a Laplace transform by $s$ (Module 3). From rest, $x_{k+1}=A_dx_k+B_du_k$ becomes $zX=A_dX+B_dU$, and the **discrete transfer function** is
$$
H(z)=C(zI-A_d)^{-1}B_d+D .
$$
Every eigenvalue $\lambda$ of $A$ maps to $e^{\lambda h}$ in $A_d=e^{Ah}$. Indeed $Av=\lambda v$ gives $e^{Ah}v=e^{\lambda h}v$ by the exponential series. These eigenvalues give the poles of $H$ up to cancellations. When $A=V\Lambda V^{-1}$ is diagonalisable, $e^{Ah}=Ve^{\Lambda h}V^{-1}$ ([Linear Algebra, Module 9](../linear-algebra/module_09_EN.html#diagonalisation)). Write $\lambda=-\sigma+j\omega$. Then $z=e^{\lambda h}$ has modulus $e^{-\sigma h}$ and angle $\omega h$, and a mode of the sampled plant is multiplied by $z$ at every step, so it decays exactly when $|z|<1$, that is when $\sigma>0$. **The left half-plane maps into the unit disc, and the imaginary axis onto the unit circle.** The discrete state dynamics are asymptotically stable when all their eigenvalues lie inside the unit circle, which is to say the spectral radius of $A_d$ is below 1 ([Maths for AI and LLMs, Module 17](../ai-maths/module_17_EN.html#products)). Two more facts follow. For a stable plant a constant held input produces the same equilibrium as in continuous time, hence $H(1)=P(0)$. Changing $h$ generally changes the image $z$ of $s$, so a discrete design belongs to its sample period.

::: example Where the motor's poles land
The DC motor of `dc_motor()` has $A=\begin{bmatrix}-10&1\\-0.02&-2\end{bmatrix}$, characteristic polynomial $s^2+12s+20.02$ and poles $s=-6\pm\sqrt{15.98}$, that is $-2.0025$ and $-9.9975$. Sampled every $h=0.1$ s, its poles are $e^{-0.20025}=0.8185$ and $e^{-0.99975}=0.3680$. The slow mode shrinks by a factor of 0.8185 per sample and its continuous envelope $e^{-2.0025t}$ reaches 2% after about 1.95 s, or $\ln0.02/\ln0.8185\approx19.5$ sampling periods. The first sample below 2% is therefore at the end of period 20. A pole at $s=-2$ would land at $e^{-0.2}=0.819$. The integrating autoscaler of Module 1 has its poles on the imaginary axis, at $\pm0.447j$, and its loop as simulated there at $h=1$ s has eigenvalues of modulus exactly 1 (compute block, item 6): on the circle, an oscillation that neither grows nor decays.
```check
A_mot = Matrix([[-10, 1], [-Rational(2, 100), -2]])
s_ = symbols('s_')
same(A_mot.charpoly(s_).as_expr(), s_**2 + 12*s_ + Rational(2002, 100))
lam_ = sorted(A_mot.eigenvals().keys(), key=lambda e: float(e))
same(lam_, [-6 - sqrt(Rational(1598, 100)), -6 + sqrt(Rational(1598, 100))])
rounds(lam_[1], "-2.0025")
rounds(lam_[0], "-9.9975")
rounds(exp(lam_[1]/10), "0.8185")
rounds(exp(lam_[0]/10), "0.3680")
rounds(log(Rational(2, 100))/log(exp(lam_[1]/10)), "19.5")
rounds(log(50)/(-lam_[1]), "1.95")
rounds(exp(-Rational(2, 10)), "0.819")
same(1 - 2*Rational(1, 10), Rational(8, 10))
rounds(sqrt(10*Rational(2, 100)), "0.447")
```
:::

A plant is discretised to predict it; a controller is discretised to run it. For a controller designed in continuous time, as in Modules 4 to 6, the aim is a recursion that behaves like $C(s)$, and the standard tool is the **bilinear** or **Tustin** map. Integrating over one period by the trapezoidal rule, $x_{k+1}=x_k+\tfrac h2(\dot x_k+\dot x_{k+1})$, turns $1/s$ into $\tfrac h2\,\tfrac{z+1}{z-1}$, so every $s$ in a transfer function is replaced by
$$
s=\frac2h\,\frac{z-1}{z+1},\qquad z=\frac{1+sh/2}{1-sh/2}.
$$
$|z|<1$ exactly when $s$ is nearer to $-2/h$ than to $2/h$, that is when $\operatorname{Re}s<0$: the left half-plane maps onto the whole unit disc for every $h$, so a stable controller stays stable. The price is a bent frequency axis. The unit circle $z=e^{j\omega h}$ is the image of $s=j\tfrac2h\tan(\omega h/2)$, so the discrete controller does at $\omega$ what the continuous one did at $\tfrac2h\tan(\omega h/2)$, close to $\omega$ only while $\omega h$ is small; a designer who needs one frequency exact, a notch filter's for instance, **prewarps** the design so that it lands there. In state space the map gives, as SciPy's `cont2discrete`, python-control's `"tustin"` and `loops.c2d_tustin` compute it,
$$
\begin{aligned}
A_d&=(I-\tfrac h2A)^{-1}(I+\tfrac h2A),\\
B_d&=(I-\tfrac h2A)^{-1}Bh,\\
C_d&=C(I-\tfrac h2A)^{-1},\\
D_d&=D+\tfrac12CB_d .
\end{aligned}
$$
$C$ and $D$ change too. If $x_k$ denotes the trapezoidal approximation, define a new state $\xi_k=(I-hA/2)x_k-hBu_k/2$. The trapezoid equation gives $\xi_{k+1}=(I+hA/2)x_k+hBu_k/2$. Solve the definition for $x_k$ and substitute into this update and $y_k=Cx_k+Du_k$ to get the four matrices above. The new state removes the need to know $u_{k+1}$ in advance. Keep $C$ and $D$ and you have a different filter: for the motor at $h=0.1$ s its frequency response is off by up to $8.3\times10^{-3}$, against less than $10^{-13}$ on the same grid with $C_d$ and $D_d$ (compute block, item 2). Use the hold for a plant, whose input really is held, and the bilinear map for a controller.

::: example A PI controller by Tustin
A PI controller $C(s)=k_p+k_i/s$ is the state-space system $\dot x=e$, $u=k_ix+k_pe$: $A=0$, $B=1$, $C=k_i$, $D=k_p$. Then $I-\tfrac h2A=1$, so $A_d=1$, $B_d=h$, $C_d=k_i$ and $D_d=k_p+k_ih/2$. As code, with $I_k=k_i\xi_k$: $u_k=I_k+(k_p+\tfrac12k_ih)e_k$ and then $I_{k+1}=I_k+k_ihe_k$, so the integral term is a trapezoidal sum that counts the current error with weight one half. For the autoscaler's PI, $k_p=0.0626$ and $k_i=0.02$, at $h=1$ s, $D_d=0.0726$: the code's proportional gain is 16% larger than the continuous $k_p$. Its transfer function $k_ih/(z-1)+k_p+k_ih/2$ is exactly $C(s)$ with $s=\tfrac2h\tfrac{z-1}{z+1}$.
```check
kp_, ki_, hs_, z_ = symbols('k_p k_i h_s z_', positive=True)
Hd_ = ki_*hs_/(z_ - 1) + kp_ + ki_*hs_/2
same(simplify(Hd_ - (kp_ + ki_/(2/hs_*(z_ - 1)/(z_ + 1)))), 0)
kp0_ = 2*Rational(7, 10)*sqrt(10*Rational(2, 100))/10
rounds(kp0_, "0.0626")
rounds(kp0_ + Rational(2, 100)*1/2, "0.0726")
rounds(Rational(1, 100)/kp0_*100, "16")
```
:::

**Two sequence models, two discretisations.** State-space sequence models in machine learning run a continuous system $\dot x=Ax+Bu$, $y=Cx$ over a sequence, reading each token as a sample $u_k=u(k\Delta)$ with a step $\Delta$ that is learned. S4 says it follows prior work "in using the bilinear method", and its equation (3) is $\bar A=(I-\tfrac\Delta2A)^{-1}(I+\tfrac\Delta2A)$, $\bar B=(I-\tfrac\Delta2A)^{-1}\Delta B$ and $\bar C=C$, with the recurrence $x_k=\bar Ax_{k-1}+\bar Bu_k$, $y_k=Cx_k$ (Gu, Goel and Ré, 2022, Section 2.3). Those are Tustin's $A_d$ and $B_d$, but $C$ is kept. Mamba says that "various rules can be used such as the zero-order hold", gives that rule as its equation (4), $\bar A=\exp(\Delta A)$, $\bar B=(\Delta A)^{-1}(\exp(\Delta A)-I)\cdot\Delta B$ (Gu and Dao, 2023, Section 2), and uses it in its Theorem 1 (Section 3.5.1) and when it reads $A$ through $\bar A=\exp(\Delta A)$ (Section 3.5.2): the hold's $A_d$ and $B_d$, written for an invertible $A$. Its real-valued $A$ is diagonal and starts at $A_n=-(n+1)$ (Section 3.6), so each mode is a scalar stable pole. Both maps keep such a mode inside the unit circle at every step size, as this section showed; Euler's $1+\Delta A_n$ would leave it once $\Delta>2/(n+1)$.

::: example Two sequence models, two discretisations
Mamba's Theorem 1 (Section 3.5.1) takes one mode, $A=-1$, $B=1$, with the step $\Delta=\operatorname{softplus}(z)=\ln(1+e^z)$ computed from the input. The hold gives $\bar A=e^{-\Delta}=1/(1+e^z)=1-\sigma(z)$ and $\bar B=(e^{-\Delta}-1)/(-1)=\sigma(z)$, where $\sigma$ is the logistic function, so the recurrence is $x_k=(1-g_k)x_{k-1}+g_ku_k$ with $g_k=\sigma(z)$: the gate of a recurrent network, as the theorem states. S4's convention for one mode $a$ gives the filter $z\,c\bar b/(z-\bar a)$, because its input enters the same step its output reads. The exact bilinear image of $cb/(s-a)$ is $\tfrac{z+1}2\,c\bar b/(z-\bar a)$, so the two differ by the factor $2z/(z+1)$: equal at $z=1$, zero frequency, and a gain of $1/\cos(\omega\Delta/2)$ with a phase lead of $\omega\Delta/2$ for $0<\omega\Delta<\pi$, half a step ahead. The compute block finds this factor for a four-state S4 matrix too (item 3).
```check
zz_ = symbols('zz_', real=True)
De_ = log(1 + exp(zz_))
sig_ = 1/(1 + exp(-zz_))
same(simplify(exp(-De_) - (1 - sig_)), 0)
same(simplify((exp(-De_) - 1)/(-1) - sig_), 0)
a1_ = symbols('a1_', negative=True)
c1_, b1_, D1_, w1_ = symbols('c1_ b1_ D1_ w1_', positive=True)
zq_ = symbols('zq_')
abar_ = (1 + D1_*a1_/2)/(1 - D1_*a1_/2)
bbar_ = D1_*b1_/(1 - D1_*a1_/2)
exact_ = c1_*b1_/(2/D1_*(zq_ - 1)/(zq_ + 1) - a1_)
same(simplify(exact_ - (zq_ + 1)/2*c1_*bbar_/(zq_ - abar_)), 0)
same(simplify(zq_*c1_*bbar_/(zq_ - abar_)/exact_ - 2*zq_/(zq_ + 1)), 0)
th_ = symbols('th_', positive=True)
same(simplify((2*exp(I*th_)/(exp(I*th_) + 1)*cos(th_/2)/exp(I*th_/2)).rewrite(exp)), 1)
Dl_, nn_ = symbols('Dl_ nn_', positive=True)
same(solve(Eq(1 - Dl_*(nn_ + 1), -1), Dl_), [2/(nn_ + 1)])
```
:::

## Choosing the sampling period {#period}

Sampling throws information away. Two sinusoids whose frequencies differ by a multiple of the sampling frequency $2\pi/h$ give the same samples, since $e^{j(\omega+2\pi/h)kh}=e^{j\omega kh}$. Only frequencies below the **Nyquist frequency** $\pi/h$ can be told apart, and a component above it shows up in the samples as a slower one, an **alias**. No controller can undo an alias after sampling: it reacts to a slow variation that is not there. The remedy is to remove fast components before sampling, with an analogue filter in hardware or, for a software metric, by averaging over the period instead of reading one instant. An average over one period has gain $|\sin(\omega h/2)/(\omega h/2)|$ at frequency $\omega$: zero at nonzero multiples of $2\pi/h$, but only an attenuation in between.

::: example A burst every 20 s, read every 15 s
A batch job loads a service every 20 s, a frequency of 1/20 Hz, and a controller reads the load every 15 s, a sampling frequency of 1/15 Hz and a Nyquist frequency of 1/30 Hz. The fundamental sinusoid of the burst lies above it and aliases to $|1/20-1/15|=1/60$ Hz: the samples trace a wave with a period of 60 s, which the controller would chase. Averaged over each 15 s period instead, this sinusoid keeps $|\sin(3\pi/4)/(3\pi/4)|=2\sqrt2/(3\pi)=0.300$ of its amplitude: weaker, and still there.
```check
same(Abs(Rational(1, 20) - Rational(1, 15)), Rational(1, 60))
holds(Rational(1, 20) > Rational(1, 30))
same([cos(2*pi*15*k/20) for k in range(12)], [cos(2*pi*15*k/60) for k in range(12)])
same(sin(3*pi/4)/(3*pi/4), 2*sqrt(2)/(3*pi))
rounds(2*sqrt(2)/(3*pi), "0.300")
```
:::

Sampling also delays. A hold keeps each value for a whole period, so on average its output is half a period late. Its frequency response, relative to the sample it holds, makes that precise:
$$
\frac{1-e^{-j\omega h}}{j\omega h}=e^{-j\omega h/2}\,\frac{\sin(\omega h/2)}{\omega h/2},
$$
a delay of $h/2$ multiplied by a gain close to 1 when $\omega h$ is small. Module 6 showed that a delay $\tau$ costs $\omega\tau$ radians of phase and leaves the gain alone, so at the gain crossover a hold costs about $\omega_{gc}h/2$ of phase margin. That is an approximation: it treats the sampled loop as a continuous one and ignores the aliases the sampler makes. The compute block measures it (item 5) on Module 6's loop $L=2/(s+1)^3$, phase margin 67.60° at $\omega_{gc}=0.7664$ rad/s, by computing the sampled loop's own phase margin on the unit circle:

| $h$ (s) | sampled loop | delay $h/2$ |
|---|---|---|
| 0.1 | 65.42° | 65.40° |
| 0.5 | 57.14° | 56.62° |
| 1 | 48.06° | 45.64° |
| 2 | 36.97° | 23.69° |

The estimate stays within a degree until $\omega_{gc}h$ reaches 0.52 ($h=0.68$ s here) and grows more pessimistic after that. The hold also lowers the gain, by $\sin(\omega h/2)/(\omega h/2)=0.9757$ at the original continuous-time crossover when $h=1$ s and 0.9049 when $h=2$ s, which moves the crossover down to where the phase is better; the delay leaves that out.

::: widget name=margins
The frequency plots and stability readout use the continuous-time loop. The step-response panel simulates a controller sampled every 0.01 s. In the frequency plots, use the delay slider to estimate the effect of a sampling period $h$, since a hold acts roughly like a delay of $h/2$. Keep three lags and $K=2$: phase margin 67.60°, gain margin 4. Set the delay $\tau$ to 0.5 s, which stands for sampling every second. The phase margin falls to 45.64° while $\omega_{gc}$ stays at 0.7664 rad/s, because a delay changes only the phase, and the gain margin falls to 1.772; the exact sampled loop keeps 48.06°. Now raise $\tau$ until the readout says unstable, between 1.50 and 1.55 s, and double it for the sample period this predicts. Then switch to the integrator and lag at $K=2$ and find its delay limit: would that loop tolerate a slower sample rate or a faster one?
:::

The approximation also predicts when a loop breaks: when the delay $h/2$ uses up the whole margin, at $h=2\times\text{PM}/\omega_{gc}=2\times1.539=3.08$ s for this loop. The exact answer comes from the sampled loop itself. With $u_k=r_k-y_k$ on the held plant, $x_{k+1}=(A_d-B_dC)x_k+B_dr_k$, which is stable while every eigenvalue of $A_d-B_dC$ lies inside the unit circle. Its spectral radius first reaches 1 at $h=3.81$ s, where a pole leaves through $z=-1$: the output flips sign every sample, an oscillation at the Nyquist frequency. The estimate falls 19% short. It can miss the other way too. An integrator under proportional control, $k/s$ with a hold, has the estimate $ke^{-sh/2}/s$, which allows $kh<\pi$ (Module 6); but the sampled loop is $e_{k+1}=(1-kh)e_k$, which fails at $kh=2$, also through $z=-1$, so there the estimate is 57% too generous. Both loops break at the Nyquist frequency, where a hold is no longer much like a delay. A loop whose controller is also discretised can be further off still, because the controller's discretisation changes its gain too.

::: example The sample period that breaks the autoscaler
Run Module 4's PI autoscaler every $h$ seconds. The replica count is $n_k=n_0+k_pe_k+I_k$, with $e_k=q_k-20$ and the integral updated first, $I_k=I_{k-1}+k_ihe_k$, and it is held for a period, over which the queue grows at $\lambda-\mu n_k$. Taking $n_0=\lambda/\mu$ and assuming the queue remains positive, in deviations from the target, with state $(e_k,I_{k-1})$,
$$
\begin{aligned}
e_{k+1}&=\bigl(1-\mu h(k_p+k_ih)\bigr)e_k-\mu hI_{k-1},\\
I_k&=k_ihe_k+I_{k-1},
\end{aligned}
$$
with characteristic polynomial $z^2+a_1z+a_0$, $a_1=-(2-\mu k_ph-\mu k_ih^2)$ and $a_0=1-\mu k_ph$. This real monic quadratic has both roots inside the unit circle exactly when $|a_0|<1$, $1+a_1+a_0>0$ and $1-a_1+a_0>0$. Here $1+a_1+a_0=\mu k_ih^2$ is always positive; $|a_0|<1$ needs $h<2/(\mu k_p)=3.19$ s; and $1-a_1+a_0=4-2\mu k_ph-\mu k_ih^2>0$ needs
$$
h<\frac{\sqrt{\mu^2k_p^2+4\mu k_i}-\mu k_p}{\mu k_i}=2.33\ \text{s},
$$
which binds first. So the loop goes unstable at $h=2.33$ s through $z=-1$, the replica count alternating up and down every period. At $h=1$ s its eigenvalues have modulus $\sqrt{1-\mu k_p}=0.6115$; with $k_p=0$, Module 1's integral-only loop, $a_0=1$ and they sit exactly on the circle. At Kubernetes' 15 s the spectral radius is 52.6. The delay estimate, from the continuous loop's phase margin of 65.16° at $\omega_{gc}=0.6899$ rad/s, is $2\times1.648=3.30$ s, 42% too long: updating the integral first adds $k_ih$ to the proportional gain the code applies, 0.047 at $h=2.33$ s on top of $k_p=0.0626$, and the delay knows nothing of that. Exercise 7.2 updates the integral after the output instead.
```check
mu_, ki0_, h7_, zc_ = 10, Rational(2, 100), symbols('h7_', positive=True), symbols('zc_')
kp0_ = 2*Rational(7, 10)*sqrt(mu_*ki0_)/mu_
M7_ = Matrix([[1 - mu_*h7_*(kp0_ + ki0_*h7_), -mu_*h7_], [ki0_*h7_, 1]])
cp7_ = expand(M7_.charpoly(zc_).as_expr())
a1_7, a0_7 = cp7_.coeff(zc_, 1), cp7_.coeff(zc_, 0)
same(a1_7, -(2 - mu_*kp0_*h7_ - mu_*ki0_*h7_**2))
same(a0_7, 1 - mu_*kp0_*h7_)
same(expand(1 + a1_7 + a0_7), mu_*ki0_*h7_**2)
same(expand(1 - a1_7 + a0_7), 4 - 2*mu_*kp0_*h7_ - mu_*ki0_*h7_**2)
hstar_ = (sqrt(mu_**2*kp0_**2 + 4*mu_*ki0_) - mu_*kp0_)/(mu_*ki0_)
same(simplify((4 - 2*mu_*kp0_*h7_ - mu_*ki0_*h7_**2).subs(h7_, hstar_)), 0)
rounds(hstar_, "2.33")
rounds(2/(mu_*kp0_), "3.19")
holds(hstar_ < 2/(mu_*kp0_))
same(cp7_.subs(h7_, hstar_).subs(zc_, -1).simplify(), 0)
rounds(sqrt(1 - mu_*kp0_), "0.6115")
same(Matrix([[1 - mu_*h7_*ki0_*h7_, -mu_*h7_], [ki0_*h7_, 1]]).det(), 1)
wg2_ = (mu_**2*kp0_**2 + sqrt(mu_**4*kp0_**4 + 4*mu_**2*ki0_**2))/2
rounds(sqrt(wg2_), "0.6899")
pm7_ = atan(kp0_*sqrt(wg2_)/ki0_)
rounds(pm7_*180/pi, "65.16")
rounds(pm7_/sqrt(wg2_), "1.648")
rounds(2*pm7_/sqrt(wg2_), "3.30")
rounds((2*pm7_/sqrt(wg2_) - hstar_)/hstar_*100, "42")
rounds(ki0_*hstar_, "0.047")
wg3_ = sqrt(2**Rational(2, 3) - 1)
pm3_ = pi - 3*atan(wg3_)
same(Abs(2/(I*wg3_ + 1)**3), 1)
rounds(wg3_, "0.7664")
rounds(pm3_*180/pi, "67.60")
rounds(pm3_/wg3_, "1.539")
rounds(2*pm3_/wg3_, "3.08")
import mpmath as mp7_
def zm1_(hv):   # det(I + Ad - Bd C) for 2/(s + 1)^3 sampled every hv: zero when a pole sits at z = -1
    E_ = mp7_.expm(mp7_.matrix([[0, 1, 0, 0], [0, 0, 1, 0], [-1, -3, -3, 1], [0, 0, 0, 0]])*hv)
    return mp7_.det(mp7_.eye(3) + E_[0:3, 0:3] - E_[0:3, 3]*mp7_.matrix([[2, 0, 0]]))
h3_ = mp7_.findroot(zm1_, 3.8)
rounds(h3_, "3.81")
rounds((h3_ - 2*pm3_/wg3_)/h3_*100, "19")
kk7_, hh7_ = symbols('kk7_ hh7_', positive=True)
same(exp(Matrix([[0, 1], [0, 0]])*hh7_)[0, 1], hh7_)
same(solve(Eq(1 - kk7_*hh7_, -1), kk7_), [2/hh7_])
same(solve(Eq(pi/2 - kk7_*hh7_/2, 0), kk7_), [pi/hh7_])
rounds((pi/2 - 1)*100, "57")
rounds(Float("0.6750")*wg3_, "0.52")
rounds(Float("0.6750"), "0.68")
holds(Rational(150, 100) < pm3_/wg3_)
holds(pm3_/wg3_ < Rational(155, 100))
rounds((pm3_ - wg3_*Rational(1, 2))*180/pi, "45.64")
rounds(sin(wg3_/2)/(wg3_/2), "0.9757")
rounds(sin(wg3_)/wg3_, "0.9049")
```
:::

Choosing $h$ is then a matter of budget. Decide how much phase margin the hold may cost, divide by what it costs per second of $h$, about $\omega_{gc}/2$ radians, and check the sampled loop exactly, as above. A budget of 10°, 0.1745 rad, allows $h\le2\times0.1745/\omega_{gc}$: 0.51 s for the PI autoscaler, whose crossover is 0.6899 rad/s. Read the other way, a controller that must run every 15 s, as Kubernetes' does, can afford a crossover of at most 0.0233 rad/s on the same budget, a loop 30 times slower than Module 4's. Anything in the measurement faster than $\pi/h$ has to be filtered out before it is sampled.
```check
rounds(10*pi/180, "0.1745")
rounds(2*(10*pi/180)/sqrt(wg2_), "0.51")
rounds(2*(10*pi/180)/15, "0.0233")
rounds(sqrt(wg2_)/(2*(10*pi/180)/15), "30")
```

## Kubernetes' autoscaler as a sampled controller {#hpa}

Kubernetes' Horizontal Pod Autoscaler (HPA) sets the number of replicas of a workload from a metric, typically CPU utilisation against a target. Its source in `pkg/controller/podautoscaler`, with no `behavior` field set on the autoscaler, gives the rule:

- Every sync period, 15 s by default (`config/v1alpha1/defaults.go`), it computes the ratio $r$ of the metric to its target and, unless $r$ lies within the tolerance of 1, 0.1 by default, recommends $\lceil r\times\text{ready replicas}\rceil$ (`replica_calculator.go`).
- A scale-up goes at most to $\max(2\times\text{current},4)$ replicas (`calculateScaleUpLimit` in `horizontal.go`).
- A scale-down goes only as far as the largest recommendation of the last 5 minutes (`stabilizeRecommendation`, with the window from the same defaults).

Read as a controller, this is a sampler with $h=15$ s and a hold: the replica count stays put until the next sync. The update $n^+=\lceil n\,r\rceil$ is multiplicative. First omit the tolerance, window and rate limits. If the metric is current and the service is below capacity, its utilisation is $\lambda/(\mu n)$, so $n^+=\lceil\lambda/(\mu\cdot\text{target})\rceil$ whatever $n$ was: the rule jumps to the right size in one sync. In the linearised model without rounding, a controller that reaches its target in a finite number of samples is **deadbeat** (its discrete poles are at $z=0$), and that is why a period of 15 s does not destabilise this rule the way 2.33 s destabilises the PI controller above. The tolerance, window and rate limit introduce three nonlinear effects. The tolerance is a **dead zone**: inside it the controller does nothing, so noise in the metric does not make it flap, at the price of a band of equilibria instead of one. The stabilisation window is a **running maximum** on scale-down: the replica count can fall only to the largest recommendation of the last 300 s, so a scale-down waits until the higher recommendations have expired and then drops at once to the largest one left. It delays decreases without limiting their size. The cap on scale-up is a true **rate limit**: at most a doubling, or 4 replicas, per sync.

::: example The replica counts the rule accepts
At 90 requests per second, with $\mu=10$ per replica and a target of 0.7, $n$ replicas run at utilisation $9/n$, so $r=9/(0.7n)$. The rule leaves $n$ alone while $0.9\le r\le1.1$, that is $9/0.77\le n\le9/0.63$, or $11.69\le n\le14.29$: 12, 13 and 14 replicas are all equilibria. At 60 requests per second the band is $7.79\le n\le9.52$: 8 or 9. When the load steps from 60 to 90 with 9 replicas, utilisation reads $90/90=1.0$, and one sync recommends $\lceil9\times1.0/0.7\rceil=13$, inside the new band.
```check
same(Rational(90, 10*10), Rational(9, 10))
nlo_, nhi_ = Rational(9, 1)/(Rational(7, 10)*Rational(11, 10)), Rational(9, 1)/(Rational(7, 10)*Rational(9, 10))
same(Rational(7, 10)*Rational(11, 10), Rational(77, 100))
same(Rational(7, 10)*Rational(9, 10), Rational(63, 100))
rounds(nlo_, "11.69")
rounds(nhi_, "14.29")
same([n_ for n_ in range(1, 30) if nlo_ <= n_ <= nhi_], [12, 13, 14])
rounds(6/(Rational(7, 10)*Rational(11, 10)), "7.79")
rounds(6/(Rational(7, 10)*Rational(9, 10)), "9.52")
same([n_ for n_ in range(1, 30) if 6/(Rational(77, 100)) <= n_ <= 6/(Rational(63, 100))], [8, 9])
same(ceiling(9*1/Rational(7, 10)), 13)
```
:::

Lags break the deadbeat property. Suppose the metric the HPA reads is one sync old, so that at sync $k$ it reflects the replicas of sync $k-1$: $n_{k+1}=n_k\,\lambda/(\mu\,n_{k-1}\cdot\text{target})$, ignoring the ceiling. In logarithms, $x=\ln n$, this is linear, $x_{k+1}=x_k-x_{k-1}+\ln\bigl(\lambda/(\mu\cdot\text{target})\bigr)$, with characteristic polynomial $z^2-z+1$.

::: example A metric one sync old
The roots of $z^2-z+1$ are $(1\pm j\sqrt3)/2=e^{\pm j\pi/3}$, on the unit circle. In the ideal ratio model without rounding, saturation, rate limits, the band or the window, starting away from equilibrium, the replica count oscillates for ever, neither growing nor decaying, with a period of $2\pi/(\pi/3)=6$ syncs, 90 s. At 90 requests per second, $\lambda/(\mu\cdot\text{target})=12.857$, and from 9 and 13 replicas the recursion $n_{k+1}=12.857\,n_k/n_{k-1}$ gives 18.57, 18.37, 12.72, 8.90, and then 9 and 13 again, exactly.
```check
zr_ = symbols('zr_')
same_set(solve(zr_**2 - zr_ + 1, zr_), [(1 + I*sqrt(3))/2, (1 - I*sqrt(3))/2])
same(exp(I*pi/3), (1 + I*sqrt(3))/2)
same(Abs((1 + I*sqrt(3))/2), 1)
same(2*pi/(pi/3), 6)
same(6*15, 90)
c7_ = Rational(90, 7)
rounds(c7_, "12.857")
seq_ = [Rational(9), Rational(13)]
for _ in range(6):
    seq_.append(c7_*seq_[-1]/seq_[-2])
rounds(seq_[2], "18.57")
rounds(seq_[3], "18.37")
rounds(seq_[4], "12.72")
rounds(seq_[5], "8.90")
same(seq_[6:8], [9, 13])
```
:::

The testbed shows what the band and the window do with such a loop. The run below is the series' autoscaler example: 60 requests per second, then 90 from $t=600$ s, with 5% noise, served at $\mu=10$ per replica, for 30 minutes, under Kubernetes' rule with a utilisation target of 0.7. The metric is the testbed's utilisation, offered load over capacity, which the testbed caps at 1 to model a CPU reading that saturates when every replica is busy (Kubernetes itself caps nothing), and new replicas are ready at once. It is run with the metric current, one sync old (15 s) and two syncs old (30 s), with and without the tolerance and the window. The testbed leaves out one guard of the real rule. When some pods lack metrics, `replica_calculator.go` recomputes the CPU utilisation ratio. For this 70% target it assigns those pods zero usage on scale-up and their full CPU request on scale-down. It also assigns zero usage on scale-up to pods classified as unready. If the revised ratio falls inside the tolerance band or reverses the proposed direction, Kubernetes keeps the current count. This can prevent a second scale-up based on a stale reading.

::: compute Discretisation, sampling and Kubernetes' rule
The first block is this lesson's part of the project's `loops.py`, copied with its names: `as_ss`, `c2d_zoh` and `c2d_tustin`, the plants `cruise`, `thermal` and `dc_motor`, and `tf_eval`, `freqresp` and `margins`. New here are `dtf_eval`, a discrete transfer function at a point; `sampled_pm`, the phase margin of a sampled loop read on the unit circle; `spectral_radius`; and `pi_queue_matrix`, the PI autoscaler's sampled loop. It prints (1) the hold's block exponential against `control.c2d` for the car, the CPU and the motor, with the poles against $e^{sh}$ and the gain at rest; (2) the bilinear map against `control.c2d(method="tustin")` for the PI controller and the motor, and what keeping $C$ and $D$ would cost; (3) S4's and Mamba's discretisations, from their equations, against `c2d_tustin` and `c2d_zoh`; (4) the aliased burst; (5) the sampled three-lag loop's phase margins against a delay of $h/2$, where they part by a degree, and the sample period where it goes unstable; and (6) the same for the PI autoscaler. The second block copies the testbed, `traffic`, `Service`, `simulate_service` and `HPA`, adds `oscillation_period`, and prints (7) Kubernetes' rule on the load step, with the band and the window each removed and both. The blocks print no timings and take about 2 seconds.
```python
import math
from dataclasses import dataclass

import numpy as np
import scipy.linalg as sla
import scipy.optimize as sopt
import scipy.signal as sig

import control as ct

# ---- from loops.py: state space, discretisation, plants, frequency response and margins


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


def c2d_tustin(A, B, C, D, h):
    """Bilinear (Tustin) discretisation, s = (2/h)(z - 1)/(z + 1), as scipy.signal.cont2discrete does it:
    returns Ad, Bd, Cd, Dd with the same transfer function as the continuous system under that map."""
    A, B, C, D = as_ss(A, B, C, D)
    n = A.shape[0]
    M = np.eye(n) - A * h / 2
    Ad = np.linalg.solve(M, np.eye(n) + A * h / 2)
    Bd = np.linalg.solve(M, B * h)
    Cd = np.linalg.solve(M.T, C.T).T
    Dd = D + C @ Bd / 2
    return Ad, Bd, Cd, Dd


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


def tf_eval(num, den, s):
    """G(s) = num(s)/den(s) at a complex point or array of points."""
    return np.polyval(num, s) / np.polyval(den, s)


def freqresp(num, den, w, delay=0.0):
    """L(jw), with an optional time delay exp(-jw delay)."""
    s = 1j * np.asarray(w, dtype=float)
    return tf_eval(num, den, s) * np.exp(-s * delay)


def margins(num, den, delay=0.0, wmin=1e-4, wmax=1e4, points=40001):
    """Gain margin (as a factor), phase margin (degrees) and the crossover frequencies of a loop L.

    The phase is unwrapped along a logarithmic grid. The gain margin is 1/|L| at the lowest frequency where
    the phase crosses an odd multiple of -180 degrees (inf if it never does); the phase margin is 180 + phase
    at the lowest frequency where |L| falls through 1, reduced to [-180, 180) (inf if |L| never falls through
    1). Crossings are refined by Brent's method."""
    w = np.logspace(np.log10(wmin), np.log10(wmax), points)
    Lw = freqresp(num, den, w, delay)
    mag = np.abs(Lw)
    ph = np.unwrap(np.angle(Lw))
    if ph[0] > np.pi / 2:            # a phase near +180 at low frequency means -180 (e.g. three integrators)
        ph -= 2 * np.pi

    def phase_at(x):
        k = np.searchsorted(w, x)
        k = min(max(k, 1), len(w) - 1)
        p = np.angle(freqresp(num, den, x, delay))
        ref = ph[k]
        return p + 2 * np.pi * np.round((ref - p) / (2 * np.pi))

    gm, wpc = math.inf, math.nan
    # The unwrapped phase of a loop with unstable poles can start a whole turn away from the true one (the
    # CartPole's starts at 0 instead of -360 degrees), so look for a crossing of any odd multiple of
    # -180 degrees, and reduce the phase margin to [-180, 180).
    turns = np.floor((ph + np.pi) / (2 * np.pi))
    idx = np.nonzero(turns[:-1] != turns[1:])[0]
    if len(idx):
        k = idx[0]
        target = -np.pi + 2 * np.pi * max(turns[k], turns[k + 1])
        wpc = sopt.brentq(lambda x: phase_at(x) - target, w[k], w[k + 1], xtol=1e-14)
        gm = 1 / abs(freqresp(num, den, wpc, delay))
    pm, wgc = math.inf, math.nan
    lm = np.log(mag)
    idx = np.nonzero((lm[:-1] > 0) & (lm[1:] <= 0))[0]
    if len(idx):
        k = idx[0]
        wgc = sopt.brentq(lambda x: np.log(abs(freqresp(num, den, x, delay))), w[k], w[k + 1], xtol=1e-14)
        pm = (math.degrees(phase_at(wgc)) + 360) % 360 - 180
    return {"gm": gm, "pm": pm, "wpc": wpc, "wgc": wgc}


# ---- new in this lesson


def dtf_eval(Ad, Bd, Cd, Dd, z):
    """H(z) = Cd (zI - Ad)^-1 Bd + Dd of a single-input, single-output discrete system at a point z."""
    n = Ad.shape[0]
    return (Cd @ np.linalg.solve(z * np.eye(n) - Ad, Bd) + Dd).item()


def sampled_pm(Ad, Bd, Cd, h):
    """Phase margin (degrees) and gain crossover of a sampled loop L(z) = Cd (zI - Ad)^-1 Bd, read on the unit
    circle z = exp(jwh) below the Nyquist frequency pi/h, with the phase unwrapped from low frequency."""
    D0 = np.zeros((1, 1))
    w = np.linspace(1e-4, math.pi / h, 4001)[:-1]
    Lw = np.array([dtf_eval(Ad, Bd, Cd, D0, np.exp(1j * x * h)) for x in w])
    ph = np.unwrap(np.angle(Lw))
    k = int(np.nonzero((np.abs(Lw[:-1]) > 1) & (np.abs(Lw[1:]) <= 1))[0][0])
    wgc = sopt.brentq(lambda x: abs(dtf_eval(Ad, Bd, Cd, D0, np.exp(1j * x * h))) - 1, w[k], w[k + 1], xtol=1e-14)
    p = np.angle(dtf_eval(Ad, Bd, Cd, D0, np.exp(1j * wgc * h)))
    p += 2 * np.pi * np.round((ph[k] - p) / (2 * np.pi))
    return 180 + math.degrees(p), wgc


def spectral_radius(M):
    """Largest eigenvalue modulus: a discrete loop x[k+1] = M x[k] is stable when it is below 1."""
    return max(abs(np.linalg.eigvals(M)))


def pi_queue_matrix(h, mu=10.0, kp=2 * 0.7 * math.sqrt(0.2) / 10, ki=0.02):
    """The autoscaler's PI loop sampled every h seconds, in deviations from the target: the queue integrates
    -mu n over each period with n held; n_k = kp e_k + I_k with the integral updated first,
    I_k = I_(k-1) + ki h e_k. State (e_k, I_(k-1))."""
    return np.array([[1 - mu * h * (kp + ki * h), -mu * h], [ki * h, 1.0]])


np.set_printoptions(precision=4, suppress=True)
mu, ki = 10.0, 0.02
kp = 2 * 0.7 * math.sqrt(mu * ki) / mu                 # Module 4: damping ratio 0.7, kp = 0.0626

print("1. Zero-order hold: one matrix exponential, against control.c2d")
for name, (A, B, C), h in (("car", cruise(), 1.0), ("CPU", thermal(), 1.0), ("DC motor", dc_motor(), 0.1)):
    Ad, Bd = c2d_zoh(A, B, h)
    ref = ct.c2d(ct.ss(A, B, C, 0), h, method="zoh")
    diff = max(abs(Ad - ref.A).max(), abs(Bd - ref.B).max())
    s = np.sort(np.linalg.eigvals(A).real)
    print(f"   {name:8s} h = {h:3}: difference {diff:.1e}; poles {np.sort(np.linalg.eigvals(Ad).real).round(4).tolist()}, "
          f"exp(sh) {np.exp(s * h).round(4).tolist()}; H(1) {dtf_eval(Ad, Bd, C, np.zeros((1, 1)), 1.0):.6f}, "
          f"P(0) {(-C @ np.linalg.solve(A, B)).item():.6f}")
    if name == "car":
        print(f"      Ad {Ad.item():.6f}, Bd {Bd.item():.4e}")

print("2. Tustin against control.c2d(method='tustin')")
h = 1.0
Ad, Bd, Cd, Dd = c2d_tustin(0.0, 1.0, ki, kp, h)
ref = ct.c2d(ct.ss(0.0, 1.0, ki, kp), h, method="tustin")
print(f"   PI, kp {kp:.4f}, ki {ki}, h = {h}: Ad {Ad.item():.4f}, Bd {Bd.item():.4f}, Cd {Cd.item():.4f}, "
      f"Dd {Dd.item():.4f}; control.c2d: Cd {ref.C.item():.4f}, Dd {ref.D.item():.4f}")
A, B, C = dc_motor()
h = 0.1
Ad, Bd, Cd, Dd = c2d_tustin(A, B, C, 0.0, h)
ref = ct.c2d(ct.ss(A, B, C, 0), h, method="tustin")
diff = max(abs(M1 - M2).max() for M1, M2 in ((Ad, ref.A), (Bd, ref.B), (Cd, ref.C), (Dd, ref.D)))
print(f"   DC motor, h = {h}: difference {diff:.1e}; Cd {Cd.round(4).tolist()} (C was {C.tolist()}), Dd {Dd.item():.5f}")
G = lambda s: (C @ np.linalg.solve(s * np.eye(2) - A, B)).item()
zs = np.exp(1j * np.linspace(0.01, 0.99 * math.pi, 50))
miss = lambda Cx, Dx: max(abs(dtf_eval(Ad, Bd, Cx, Dx, z) - G(2 / h * (z - 1) / (z + 1))) for z in zs)
assert miss(Cd, Dd) < 1e-13
print("      largest |H(z) - G(s)| on the sampled arc, s = (2/h)(z - 1)/(z + 1): < 1e-13; "
      f"keeping C and D: {miss(C, 0 * Dd):.1e}")
s_pole = np.sort(np.linalg.eigvals(A).real)
print(f"      poles {np.sort(np.linalg.eigvals(Ad).real).round(4).tolist()} = (1 + sh/2)/(1 - sh/2) "
      f"{((1 + s_pole * h / 2) / (1 - s_pole * h / 2)).round(4).tolist()}; the hold gives {np.exp(s_pole * h).round(4).tolist()}")

print("3. Two sequence models")
N, delta = 4, 0.1
n_, k_ = np.meshgrid(np.arange(N), np.arange(N), indexing="ij")
A_s4 = -np.where(n_ > k_, np.sqrt((2 * n_ + 1) * (2 * k_ + 1)), np.where(n_ == k_, n_ + 1, 0.0))   # S4, equation (2)
B_1, C_1 = np.ones((N, 1)), np.ones((1, N))
Ab = np.linalg.solve(np.eye(N) - delta / 2 * A_s4, np.eye(N) + delta / 2 * A_s4)                 # S4, equation (3)
Bb = np.linalg.solve(np.eye(N) - delta / 2 * A_s4, delta * B_1)
Ad, Bd, Cd, Dd = c2d_tustin(A_s4, B_1, C_1, 0.0, delta)
print(f"   S4 (HiPPO A, N = {N}, step {delta}): |A_bar - Ad| {abs(Ab - Ad).max():.1e}, |B_bar - Bd| {abs(Bb - Bd).max():.1e}; "
      f"c2d_tustin also moves C by up to {abs(Cd - C_1).max():.4f} and sets D to {Dd.item():.4f}")
zs = np.exp(1j * np.linspace(0.1, 3.0, 30))
ratio = np.array([z * dtf_eval(Ab, Bb, C_1, np.zeros((1, 1)), z) / dtf_eval(Ad, Bd, Cd, Dd, z) for z in zs])
assert abs(ratio - 2 * zs / (zs + 1)).max() < 1e-11
print("      S4 filter divided by the exact bilinear filter: maximum error against 2z/(z + 1) < 1e-11 on the grid")
A_mb = np.diag(-(np.arange(N) + 1.0))                                                # Mamba's real A: A_n = -(n + 1)
for delta in (0.1, 1.0):
    Ab = sla.expm(delta * A_mb)                                                       # Mamba, equation (4)
    Bb = np.linalg.solve(delta * A_mb, (Ab - np.eye(N)) @ (delta * B_1))
    Ad, Bd = c2d_zoh(A_mb, B_1, delta)
    a = np.diag(A_mb)
    print(f"   Mamba (A_n = -(n + 1), step {delta}): |A_bar - Ad| {abs(Ab - Ad).max():.1e}, |B_bar - Bd| {abs(Bb - Bd).max():.1e}")
    print(f"      poles: hold {np.diag(Ab).round(4).tolist()}, Tustin {((1 + delta * a / 2) / (1 - delta * a / 2)).round(4).tolist()}, "
          f"Euler {(1 + delta * a).round(4).tolist()}")

print("4. Aliasing: a load that bursts every 20 s, read every 15 s")
k = np.arange(40)
t = np.linspace(0, 15, 150001)
kept = abs(np.trapezoid(np.exp(2j * np.pi * t / 20), t)) / 15
print(f"   samples of the 20 s wave minus samples of a 60 s wave: largest {abs(np.cos(2 * np.pi * 15 * k / 20) - np.cos(2 * np.pi * 15 * k / 60)).max():.1e}; "
      f"averaged over each period it keeps {kept:.3f} of its amplitude")

print("5. The hold as a delay of h/2: L = 2/(s + 1)^3 with a zero-order hold, unity feedback")
num, den = [2.0], [1.0, 3.0, 3.0, 1.0]
Ac, Bc, Cc, _ = sig.tf2ss(num, den)
m0 = margins(num, den)
print(f"   continuous: PM {m0['pm']:.2f} deg at w_gc {m0['wgc']:.4f} (control.margin: {ct.margin(ct.tf(num, den))[1]:.2f})")
print("     h    sampled PM   w_gc    delay h/2   hold gain at w_gc")
for h in (0.1, 0.5, 1.0, 2.0):
    Ad, Bd = c2d_zoh(Ac, Bc, h)
    pm, wgc = sampled_pm(Ad, Bd, Cc, h)
    print(f"   {h:4.1f}     {pm:6.2f}    {wgc:.4f}    {margins(num, den, delay=h / 2)['pm']:6.2f}       "
          f"{np.sinc(m0['wgc'] * h / 2 / np.pi):.4f}")
gap = lambda h: sampled_pm(*c2d_zoh(Ac, Bc, h), Cc, h)[0] - margins(num, den, delay=h / 2)["pm"] - 1.0
h1 = sopt.brentq(gap, 0.5, 1.0, xtol=1e-6)
print(f"   the delay estimate is 1 degree low from h = {h1:.4f} s, where w_gc h = {m0['wgc'] * h1:.3f}")
md = margins(num, den, delay=0.5)
print(f"   control.margin of the sampled loop at h = 1: PM {ct.margin(ct.c2d(ct.ss(Ac, Bc, Cc, 0), 1.0))[1]:.2f}; "
      f"with a 0.5 s delay instead: GM {md['gm']:.3f}, w_gc {md['wgc']:.4f}")
closed = lambda h: c2d_zoh(Ac, Bc, h)[0] - c2d_zoh(Ac, Bc, h)[1] @ Cc
h3 = sopt.brentq(lambda h: spectral_radius(closed(h)) - 1, 3.5, 4.0, xtol=1e-12)
z3 = ct.poles(ct.feedback(ct.c2d(ct.ss(Ac, Bc, Cc, 0), h3), 1))
tau3 = math.radians(m0["pm"]) / m0["wgc"]
print(f"   unstable from h = {h3:.3f} s: poles {np.sort(z3.real).round(3).tolist()} (control.feedback of control.c2d); "
      f"delay estimate 2 x {tau3:.3f} = {2 * tau3:.3f} s")

print("6. The PI autoscaler sampled every h seconds: mu = 10, ki = 0.02, kp = 0.0626, integral updated first")
print(f"   h = 1: eigenvalue modulus {spectral_radius(pi_queue_matrix(1.0)):.4f}; integral alone (kp = 0): "
      f"{abs(np.linalg.eigvals(pi_queue_matrix(1.0, kp=0.0))).round(4).tolist()}")
h_pi = sopt.brentq(lambda h: spectral_radius(pi_queue_matrix(h)) - 1, 1.0, 3.0, xtol=1e-12)
mpi = margins([mu * kp, mu * ki], [1.0, 0.0, 0.0])
print(f"   unstable from h = {h_pi:.3f} s: poles {np.sort(np.linalg.eigvals(pi_queue_matrix(h_pi)).real).round(3).tolist()}; "
      f"at the HPA's 15 s the spectral radius is {spectral_radius(pi_queue_matrix(15.0)):.1f}")
print(f"   continuous loop: PM {mpi['pm']:.2f} deg at w_gc {mpi['wgc']:.4f}; delay estimate "
      f"2 x {math.radians(mpi['pm']) / mpi['wgc']:.3f} = {2 * math.radians(mpi['pm']) / mpi['wgc']:.3f} s")
```
```output
1. Zero-order hold: one matrix exponential, against control.c2d
   car      h = 1.0: difference 0.0e+00; poles [0.9512], exp(sh) [0.9512]; H(1) 0.016667, P(0) 0.016667
      Ad 0.951229, Bd 8.1284e-04
   CPU      h = 1.0: difference 0.0e+00; poles [0.9355], exp(sh) [0.9355]; H(1) 0.300000, P(0) 0.300000
   DC motor h = 0.1: difference 0.0e+00; poles [0.368, 0.8185], exp(sh) [0.368, 0.8185]; H(1) 0.099900, P(0) 0.099900
2. Tustin against control.c2d(method='tustin')
   PI, kp 0.0626, ki 0.02, h = 1.0: Ad 1.0000, Bd 1.0000, Cd 0.0200, Dd 0.0726; control.c2d: Cd 0.0200, Dd 0.0726
   DC motor, h = 0.1: difference 0.0e+00; Cd [[0.6666, 0.0303]] (C was [[1.0, 0.0]]), Dd 0.00303
      largest |H(z) - G(s)| on the sampled arc, s = (2/h)(z - 1)/(z + 1): < 1e-13; keeping C and D: 8.3e-03
      poles [0.3334, 0.818] = (1 + sh/2)/(1 - sh/2) [0.3334, 0.818]; the hold gives [0.368, 0.8185]
3. Two sequence models
   S4 (HiPPO A, N = 4, step 0.1): |A_bar - Ad| 0.0e+00, |B_bar - Bd| 0.0e+00; c2d_tustin also moves C by up to 0.3798 and sets D to 0.1418
      S4 filter divided by the exact bilinear filter: maximum error against 2z/(z + 1) < 1e-11 on the grid
   Mamba (A_n = -(n + 1), step 0.1): |A_bar - Ad| 1.1e-16, |B_bar - Bd| 4.2e-17
      poles: hold [0.9048, 0.8187, 0.7408, 0.6703], Tustin [0.9048, 0.8182, 0.7391, 0.6667], Euler [0.9, 0.8, 0.7, 0.6]
   Mamba (A_n = -(n + 1), step 1.0): |A_bar - Ad| 9.5e-15, |B_bar - Bd| 2.4e-15
      poles: hold [0.3679, 0.1353, 0.0498, 0.0183], Tustin [0.3333, 0.0, -0.2, -0.3333], Euler [0.0, -1.0, -2.0, -3.0]
4. Aliasing: a load that bursts every 20 s, read every 15 s
   samples of the 20 s wave minus samples of a 60 s wave: largest 4.5e-14; averaged over each period it keeps 0.300 of its amplitude
5. The hold as a delay of h/2: L = 2/(s + 1)^3 with a zero-order hold, unity feedback
   continuous: PM 67.60 deg at w_gc 0.7664 (control.margin: 67.60)
     h    sampled PM   w_gc    delay h/2   hold gain at w_gc
    0.1      65.42    0.7663     65.40       0.9998
    0.5      57.14    0.7621     56.62       0.9939
    1.0      48.06    0.7488     45.64       0.9757
    2.0      36.97    0.6940     23.69       0.9049
   the delay estimate is 1 degree low from h = 0.6750 s, where w_gc h = 0.517
   control.margin of the sampled loop at h = 1: PM 48.06; with a 0.5 s delay instead: GM 1.772, w_gc 0.7664
   unstable from h = 3.807 s: poles [-1.0, -0.387, -0.011] (control.feedback of control.c2d); delay estimate 2 x 1.539 = 3.079 s
6. The PI autoscaler sampled every h seconds: mu = 10, ki = 0.02, kp = 0.0626, integral updated first
   h = 1: eigenvalue modulus 0.6115; integral alone (kp = 0): [1.0, 1.0]
   unstable from h = 2.328 s: poles [-1.0, 0.458]; at the HPA's 15 s the spectral radius is 52.6
   continuous loop: PM 65.16 deg at w_gc 0.6899; delay estimate 2 x 1.648 = 3.296 s
```
```python
import math
from dataclasses import dataclass
import numpy as np

# ---- from loops.py: the autoscaling testbed


def traffic(kind, steps, seed=0, base=60.0):
    """Arrival rates (requests per second), one per second: 'step' (base, then +50% at t = steps/3),
    'ramp' (base to double over the middle third), 'diurnal' (a sinusoid of period steps/2 with +/-40%) or
    'spike' (base with a tripling for 60 s at t = steps/2), each with 5% Gaussian noise from the seed."""
    rng = np.random.default_rng(seed)
    t = np.arange(steps)
    if kind == "step":
        lam = np.where(t < steps // 3, base, 1.5 * base)
    elif kind == "ramp":
        lam = base * (1 + np.clip((t - steps / 3) / (steps / 3), 0, 1))
    elif kind == "diurnal":
        lam = base * (1 + 0.4 * np.sin(2 * np.pi * t / (steps / 2)))
    elif kind == "spike":
        lam = np.where((t >= steps // 2) & (t < steps // 2 + 60), 3 * base, base)
    else:
        raise ValueError(kind)
    return np.maximum(0.0, lam * (1 + 0.05 * rng.standard_normal(steps)))


@dataclass
class Service:
    """A service as a fluid queue: each ready replica serves mu requests per second, the backlog q grows by
    arrivals minus service and never goes negative. A requested replica becomes ready cold_start seconds
    later; replicas leave at once. Controllers see measurements metric_delay seconds old."""
    mu: float = 10.0
    cold_start: int = 0
    metric_delay: int = 0
    nmin: int = 1
    nmax: int = 50


def simulate_service(service, lam, controller, n0=6, q0=0.0):
    """Run a controller against arrivals lam (one per second). controller(obs) gets a dict with the delayed
    'queue', 'utilisation' (offered load over capacity, capped at 1, as a CPU metric is), 'arrivals' and the
    current 'desired' and 'ready' replica counts, and returns the desired replica count. Returns per-second
    arrays: queue, ready, desired, utilisation."""
    steps = len(lam)
    pending = [n0] * (service.cold_start + 1)        # pending[0]: replicas ready now
    desired, q = float(n0), q0
    Q, Nr, Nd, U = (np.empty(steps) for _ in range(4))
    hist = []
    for k in range(steps):
        ready = pending[0]
        util = min(1.0, (lam[k] + q) / (service.mu * ready))
        q = max(0.0, q + lam[k] - service.mu * ready)
        hist.append({"queue": q, "utilisation": util, "arrivals": lam[k]})
        obs = dict(hist[max(0, k - service.metric_delay)], desired=desired, ready=ready)
        desired = float(np.clip(controller(obs), service.nmin, service.nmax))
        n_int = int(round(desired))
        pending = pending[1:] + [n_int]              # new replicas arrive after the cold start...
        pending = [min(p, n_int) for p in pending]   # ...but removals take effect at once
        Q[k], Nr[k], Nd[k], U[k] = q, ready, desired, util
    return {"queue": Q, "ready": Nr, "desired": Nd, "utilisation": U}


class HPA:
    """Kubernetes' Horizontal Pod Autoscaler rule (pkg/controller/podautoscaler, no behaviour block set):
    every sync period, the recommendation is ceil(ready * metric / target), or the current count if
    metric/target is within the tolerance band of 1; the result is the largest recommendation of the
    stabilisation window (stabilizeRecommendation), capped at max(2 * current, 4) replicas
    (calculateScaleUpLimit), so scale-ups are immediate and scale-downs wait. Defaults from the controller's
    configuration: sync period 15 s, tolerance 0.1, window 5 minutes."""

    def __init__(self, target=0.7, tolerance=0.1, sync=15, window=300):
        self.target, self.tolerance, self.sync, self.window = target, tolerance, sync, window
        self.t, self.recs, self.current = 0, [], None

    def __call__(self, obs):
        if self.current is None:
            self.current = obs["desired"]
        if self.t % self.sync == 0:
            ratio = obs["utilisation"] / self.target
            rec = self.current if abs(ratio - 1) <= self.tolerance else math.ceil(obs["ready"] * ratio)
            # stabilizeRecommendation: keep the raw recommendation, take the largest of the window
            # (one expires only when it is strictly older than the window: Before(cutoff))...
            self.recs = [(t, r) for t, r in self.recs if t >= self.t - self.window] + [(self.t, rec)]
            stabilised = max(r for _, r in self.recs)
            # ...then convertDesiredReplicasWithRules caps a scale-up at max(2 * current, 4)
            self.current = min(stabilised, max(2 * self.current, 4))
        self.t += 1
        return self.current

# ---- new in this lesson


def oscillation_period(x, shortest=20, longest=300):
    """The lag (in samples) of the highest peak of x's autocorrelation between shortest and longest."""
    x = np.asarray(x, dtype=float) - np.mean(x)
    ac = np.correlate(x, x, "full")[len(x) - 1:]
    return shortest + int(np.argmax(ac[shortest:longest]))


lam = traffic("step", 1800, seed=0)        # 60 requests/s, then 90 from t = 600 s, 5% noise
print("7. Kubernetes' rule on the testbed: 60 -> 90 requests/s at t = 600 s, 30 minutes, mu = 10, target 0.7")
print("   metric delay  tolerance  window   changes  peak queue  replicas      mean")
for delay, tol, window in ((0, 0.1, 300), (15, 0.1, 300), (15, 0.1, 0), (15, 0.0, 300), (15, 0.0, 0),
                          (30, 0.1, 300), (30, 0.1, 0), (30, 0.0, 300), (30, 0.0, 0)):
    out = simulate_service(Service(mu=10.0, metric_delay=delay), lam, HPA(tolerance=tol, window=window))
    changes = int(np.sum(np.diff(out["desired"]) != 0))
    print(f"   {delay:6d} s      {tol:5.1f}   {window:6d} s   {changes:5d}   {out['queue'].max():8.1f}     "
          f"{out['ready'].min():2.0f} to {out['ready'].max():2.0f}    {out['ready'].mean():5.2f}")
    if tol == 0.1 and window == 300 and delay < 30:
        moves = np.nonzero(np.diff(out["desired"]) != 0)[0] + 1
        print("      replicas at t = 0:", int(out["desired"][0]), " then", [(int(k), int(out["desired"][k])) for k in moves])
    if delay == 15 and window == 0:
        print(f"      period of the oscillation over the first 600 s: {oscillation_period(out['ready'][:600])} s")
```
```output
7. Kubernetes' rule on the testbed: 60 -> 90 requests/s at t = 600 s, 30 minutes, mu = 10, target 0.7
   metric delay  tolerance  window   changes  peak queue  replicas      mean
        0 s        0.1      300 s       2        0.4      6 to 15    12.23
      replicas at t = 0: 9  then [(600, 13), (1290, 15)]
       15 s        0.1      300 s       5        0.4      6 to 17    13.71
      replicas at t = 0: 9  then [(15, 13), (345, 10), (615, 13), (630, 17), (960, 14)]
       15 s        0.1        0 s      71      282.6      6 to 20    11.95
      period of the oscillation over the first 600 s: 90 s
       15 s        0.0      300 s       9        0.4      6 to 17    13.98
       15 s        0.0        0 s     102      296.8      6 to 22    12.18
      period of the oscillation over the first 600 s: 90 s
       30 s        0.1      300 s      10        0.4      6 to 21    15.58
       30 s        0.1        0 s     115     4059.4      1 to 50    14.72
       30 s        0.0      300 s      13        0.4      6 to 21    15.85
       30 s        0.0        0 s     118     4059.4      1 to 50    14.72
```
:::

With the metric current, the rule behaves as the deadbeat reading predicts: 9 replicas at once, 13 at the sync the step arrives ($t=600$ s), and no queue to speak of. It then moved to 15 at $t=1{,}290$ s, when noise pushed the ratio past 1.1, and never came back. At 15 replicas the ratio averages $90/(150\times0.7)=0.857$, but with 5% noise some syncs fall inside the band, and each of them records 15 again in the window. A dead zone with a window can ratchet upwards under noise. With the metric one sync old, the testbed's rule acts twice on the same stale reading: 13 replicas at $t=15$ s and 17 at 630 s, each overshoot held for 300 s, so it runs 13.71 replicas on average against 12.23. Take the window away and the loop oscillates with a period of 90 s, as the linear analysis predicts, changing the replica count 71 times in 30 minutes and letting the queue reach 283 requests. Take the band away as well and it changes 102 times. Keep the window without the band and it changes 9 times and the queue peaks at 0.4 requests. The window is what stabilises this loop; the dead zone only stops small moves. With the metric two syncs old the loop without either feature hits the replica limits of 1 and 50 and builds a queue of 4,059 requests, while the full rule still holds, with 10 changes and 15.58 replicas on average; Exercise 7.3 explains why.
```check
rounds(Rational(90, 150)/Rational(7, 10), "0.857")
holds(Rational(90, 150)/Rational(7, 10) < Rational(9, 10))
```

## Elsewhere on this site {#elsewhere}

[Calculus, Module 13](../calculus/module_13_EN.html#linear) solves the first-order linear equation whose solution over one period is the hold's discretisation, and [its section on Euler's method](../calculus/module_13_EN.html#euler) takes the step that the hold makes exact for an integrator. [Linear Algebra, Module 9](../linear-algebra/module_09_EN.html#diagonalisation) diagonalises a matrix, which turns $e^{Ah}$ into $e^{\lambda h}$ along the diagonal. [Maths for AI and LLMs, Module 17](../ai-maths/module_17_EN.html#products) shows why the spectral radius decides whether a linear recurrence grows or decays, the discrete stability test of this lesson, and [its Module 16](../ai-maths/module_16_EN.html#fourier) introduces the discrete Fourier transform, the frequency view in which aliasing lives. [Systems for AI, Module 3](../ai-systems/module_03_EN.html#queues) treats the queues an autoscaler controls. In this series, Module 3 introduced the Laplace transform, whose discrete counterpart is the $z$-transform; Module 4 designed the PI autoscaler; Module 6 measured the phase a delay costs; [Module 8](module_08_EN.html#cartpole) runs a controller at Gymnasium's sample period of 0.02 s; Module 11 builds limits on the replica count into model predictive control as constraints; and Module 12 compares the HPA with designed controllers on the same testbed.

This lesson assumes that every sample is taken on time. [Embedded and Real-Time Systems, Module 1](../embedded-systems/module_01_EN.html#requirement) turns that assumption into a requirement, and [its Module 5](../embedded-systems/module_05_EN.html#bound) computes how late a sample can be.

## Exercises {#exercises}

:::: exercise The CPU, one sample per second {#ex-7-1} ★
Discretise `thermal()`, $C_{th}\dot T=P-T/R$ with $R=0.3$ K/W and $C_{th}=50$ J/K, for a hold at $h=1$ s. (a) Find $A_d$, $B_d$ and the gain at rest. (b) Euler's method gives $A_E=1-h/15$ and $B_E=h/C_{th}$. Compare, and find the sample period at which Euler's pole leaves the unit circle. Where is the hold's pole at that period?
::: solution
(a) Here $a=-1/15$ and $b=1/50$, so $A_d=e^{-1/15}=0.935507$ and $B_d=\tfrac ba(e^{ah}-1)=0.3(1-e^{-1/15})=0.019348$ K for each watt held over the period. The gain at rest is $B_d/(1-A_d)=0.3$ K/W, which is $R$, as a hold must give.

(b) Euler gives $A_E=0.933333$ and $B_E=0.02$, close at $h=1$ s, where $h$ is a fifteenth of the time constant. Its pole $1-h/15$ passes $-1$ at $h=30$ s, and beyond it Euler's model of a stable CPU diverges. The hold's pole is $e^{-h/15}$, between 0 and 1 for every $h$: $e^{-2}=0.1353$ at $h=30$ s.
```check
Ad_cpu = exp(-Rational(1, 15))
Bd_cpu = Rational(1, 50)/(-Rational(1, 15))*(exp(-Rational(1, 15)) - 1)
rounds(Ad_cpu, "0.935507")
same(Bd_cpu, Rational(3, 10)*(1 - exp(-Rational(1, 15))))
rounds(Bd_cpu, "0.019348")
same(simplify(Bd_cpu/(1 - Ad_cpu)), Rational(3, 10))
rounds(1 - Rational(1, 15), "0.933333")
same(Rational(1, 50), Rational(2, 100))
hE_ = symbols('hE_', positive=True)
same(solve(Eq(1 - hE_/15, -1), hE_), [30])
rounds(exp(-Rational(30, 15)), "0.1353")
```
:::
::::

:::: exercise Update the integral after the output {#ex-7-2} ★★
Run the PI autoscaler as `loops.PID` orders its steps: $n_k=n_0+k_pe_k+I_k$, then $I_{k+1}=I_k+k_ihe_k$, with $\mu=10$, $k_i=0.02$ and $k_p=0.0626$. (a) Write the sampled loop's matrix and its characteristic polynomial. (b) At what sample period does it go unstable, and how? (c) What happens to Module 1's integral-only loop, $k_p=0$, with this ordering?
::: solution
(a) With state $(e_k,I_k)$: $e_{k+1}=(1-\mu hk_p)e_k-\mu hI_k$ and $I_{k+1}=k_ihe_k+I_k$, so the characteristic polynomial is $z^2-(2-\mu k_ph)z+(1-\mu k_ph+\mu k_ih^2)$.

(b) $1+a_1+a_0=\mu k_ih^2>0$. $1-a_1+a_0=4-2\mu k_ph+\mu k_ih^2$ has no real root, since $4\mu^2k_p^2-16\mu k_i=-1.63<0$, so it is always positive and no pole ever reaches $z=-1$. That leaves $|a_0|<1$. $a_0>-1$ always holds, since $\mu k_ih^2-\mu k_ph+2$ has no real root either ($\mu^2k_p^2-8\mu k_i=-1.21$), and $a_0<1$ holds while $\mu k_ih^2<\mu k_ph$, that is $h<k_p/k_i=2\zeta/\omega_n=3.13$ s. There a complex pair crosses the unit circle: the loop oscillates and grows instead of flipping every sample. The ordering alone moves the limit by 34%, from 2.33 s.

(c) With $k_p=0$, $a_0=1+\mu k_ih^2>1$: the poles lie outside the circle for every $h$, with modulus $\sqrt{1.2}=1.095$ at $h=1$ s. The integral-only loop that oscillated for ever with the integral updated first now diverges at any sample period.
```check
h72_, z72_ = symbols('h72_', positive=True), symbols('z72_')
mu_, ki0_ = 10, Rational(2, 100)
kp0_ = 2*Rational(7, 10)*sqrt(mu_*ki0_)/mu_
M72_ = Matrix([[1 - mu_*h72_*kp0_, -mu_*h72_], [ki0_*h72_, 1]])
cp72_ = expand(M72_.charpoly(z72_).as_expr())
same(cp72_, expand(z72_**2 - (2 - mu_*kp0_*h72_)*z72_ + 1 - mu_*kp0_*h72_ + mu_*ki0_*h72_**2))
rounds(4*mu_**2*kp0_**2 - 16*mu_*ki0_, "-1.63")
rounds(mu_**2*kp0_**2 - 8*mu_*ki0_, "-1.21")
same(solve(Eq(mu_*ki0_*h72_**2, mu_*kp0_*h72_), h72_), [kp0_/ki0_])
rounds(kp0_/ki0_, "3.13")
same(simplify(kp0_/ki0_ - 2*Rational(7, 10)/sqrt(mu_*ki0_)), 0)
roots72_ = [r for r in solve(cp72_.subs(h72_, kp0_/ki0_), z72_)]
same([simplify(Abs(r)) for r in roots72_], [1, 1])
holds(all(im(r) != 0 for r in roots72_))
hs2_ = (sqrt(mu_**2*kp0_**2 + 4*mu_*ki0_) - mu_*kp0_)/(mu_*ki0_)
rounds((kp0_/ki0_ - hs2_)/hs2_*100, "34")
rounds(sqrt(1 + mu_*ki0_), "1.095")
```
:::
::::

:::: exercise A metric two syncs old {#ex-7-3} ★★★
In the ideal ratio model, if the HPA's metric is two syncs old, the logarithm of the replica count obeys $x_{k+1}=x_k-x_{k-2}+c$. (a) Find the characteristic polynomial and its roots. Is the loop stable? (b) How fast does the oscillation grow, and what is its period? (c) The compute block ran this case. Which feature contained the oscillation in this run, the band or the window? Explain why.
::: solution
(a) Trying $x_k-c=z^k$ gives $z^3=z^2-1$, so $z^3-z^2+1=0$, with roots $-0.7549$ and $0.8774\pm0.7449j$. The complex pair has modulus 1.1510, outside the unit circle: unstable.

(b) The oscillation in $\ln n$ grows by 15.1% per sync, and the pair's angle, 0.7039 rad, gives a period of $2\pi/0.7039=8.93$ syncs, 134 s.

(c) The window contained the oscillation here. The band only suppresses moves when the ratio lies within 10% of 1, so larger deviations still prompt adjustments. The window blocks decreases below each recommendation for 300 s, more than two periods of the oscillation, which removes the downswings on which the growth feeds. In the compute block the loop without either feature drives the replica count to the testbed's limits of 1 and 50 and builds a queue of 4,059 requests, and the band alone does no better, with 115 changes and the same queue. The window alone makes 13 changes with a peak queue of 0.4 requests. The full rule makes 10 changes with the same peak, at the price of 15.58 replicas on average where 9, then 13, would do.
```check
zt_ = symbols('zt_')
rr_ = Poly(zt_**3 - zt_**2 + 1, zt_).nroots(n=30)
real_ = [r for r in rr_ if abs(im(r)) < 1e-20]
cplx_ = [r for r in rr_ if im(r) > 0]
rounds(re(real_[0]), "-0.7549")
rounds(re(cplx_[0]), "0.8774")
rounds(im(cplx_[0]), "0.7449")
rounds(Abs(cplx_[0]), "1.1510")
rounds((Abs(cplx_[0]) - 1)*100, "15.1")
rounds(arg(cplx_[0]), "0.7039")
rounds(2*pi/arg(cplx_[0]), "8.93")
rounds(2*pi/arg(cplx_[0])*15, "134")
holds(300 > 2*2*pi/arg(cplx_[0])*15)
```
:::
::::

## Check yourself {#quiz}

```quiz
? A stable continuous pole at $s=-2$ is sampled with a zero-order hold every $h=0.1$ s. Where is the discrete pole?
- [ ] At 0.8, one step of Euler's method
- [x] At $e^{-0.2}\approx0.819$, inside the unit circle
- [ ] At $-0.2$, since $z=sh$
> Under a hold every state eigenvalue maps to $z=e^{sh}$, and the left half-plane maps into the unit disc.

? Why does the bilinear map change $C$ and $D$ as well as $A$ and $B$?
- [x] So that the discrete transfer function equals the continuous one with $s$ replaced by $\tfrac2h\tfrac{z-1}{z+1}$
- [ ] Because its discrete state equals the continuous state at the sampling instants
- [ ] To make the discrete controller causal
> The transformed state mixes the trapezoidal state and the current input. Keeping $C$ and $D$ gives a different filter, off by $8.3\times10^{-3}$ for the motor at $h=0.1$ s.

? A metric one sync old makes the HPA's ratio rule oscillate with a period of 90 s. Which feature of the rule stops that on the testbed?
- [ ] The tolerance band of ±0.1
- [x] The 300 s stabilisation window on scale-down
- [ ] The scale-up cap of $\max(2\times\text{current},4)$
> Without the window the rule changed the replica count 71 times in 30 minutes, 102 without the band too; with the window, 5 times, and 9 without the band.
```
