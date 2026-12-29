---
title: PID control
part: 1
minutes: 95
needs: Modules 1 to 3
lead: Explore how proportional, integral and derivative action change a feedback loop. Choose PI gains to place the closed-loop poles, implement a PID with actuator limits, anti-windup and a filtered derivative, and tune the autoscaler until it settles.
goals:
  - Say what each of the three terms does to a loop, and predict a loop's steady-state error from its type
  - Place a PI controller's closed-loop poles; for Module 1's autoscaler, $k_p=2\zeta\omega_n/\mu=0.0626$ gives $\zeta=0.7$ and settles at 9 replicas with the queue at 20
  - Write the discrete PID that runs in software, with clamping anti-windup and a filtered derivative on the measurement, and tune it by Ziegler and Nichols' rules and by Skogestad's SIMC rules
---

Most feedback loops in industry are PID controllers, and many in software are too: their output is a weighted sum of the error, its integral and its derivative. The three weights are easy to set badly. Module 1 left a puzzle, an autoscaler that integrates its queue error and oscillates for ever, and [Module 3](module_03_EN.html#complex) found the cause: both closed-loop poles sit on the imaginary axis. This lesson explains what each term does to a loop's poles and to its steady-state error, uses PI gains to place the closed-loop poles, and so fixes the autoscaler. Then it writes the PID as it runs in software, at a fixed sample time and against an actuator with limits, where two classic failures wait: integral windup and derivative kick. It ends with two tuning rules for when you have only an experiment or a rough model, Ziegler and Nichols' of 1942 and Skogestad's SIMC rules of 2003, checked on the series' plants.

## What each term does {#terms}

A PID controller computes its output from the error $e=r-y$:
$$
u=k_pe+k_i\int_0^te\,dt'+k_d\frac{de}{dt},
$$
so its transfer function is
$$
C(s)=k_p+\frac{k_i}{s}+k_ds.
$$
Tuning rules and many products write the same controller in the **standard form** $K\big(1+1/(T_is)+T_ds\big)$, with an **integral time** $T_i$ and a **derivative time** $T_d$; then $k_p=K$, $k_i=K/T_i$ and $k_d=KT_d$.

**Proportional.** The proportional term pushes in proportion to the present error. On its own it leaves an error whenever the plant has a finite DC gain: [Module 3](module_03_EN.html#routh)'s cruise controller with $k_p=540$ settled 10% short, because a constant force needs a constant error to produce it. A stable loop under a unit step leaves the error $S(0)=1/(1+L(0))$. For this car a larger $k_p$ shrinks that error, makes the loop faster and drives the actuator harder, but never removes the error (Exercise 4.1).

**Integral.** The integral term adds up the past error, and the argument that it removes the error is short. Assume the error and the integrator state both settle, with $\dot I=k_i e$ and $k_i>0$. If $e$ tended to a nonzero limit, $\dot I$ would eventually keep one sign and stay away from zero, contradicting convergence of $I$. So the steady error vanishes. This covers steps in the reference and constant disturbances in an internally stable linear loop. A saturated actuator with a frozen integral can leave a persistent error. The price is a pole at $s=0$ in the controller, and integral action without enough damping makes a loop oscillate: Module 1's autoscaler, all integral, oscillates in continuous time for every $k_i>0$.

**Derivative.** The derivative term reacts to how fast the error changes, which anticipates where it is heading and adds damping. For a plant $1/(s^2+a_1s+a_0)$ and $C=k_p+k_ds$, the closed-loop polynomial is $s^2+(a_1+k_d)s+(a_0+k_p)$: $k_d$ adds to the very coefficient that damping sets. Its weakness is noise, since a derivative amplifies fast changes, so it is always filtered in practice (next section).

**System type.** The number of integrators in $L$, its poles at $s=0$, is the loop's **type**. The table shows the errors of a stable loop for a unit step $r=1$ and a unit ramp $r=t$. For the finite entries, apply the final-value theorem to $E=S\,R$. In the type-0 ramp case the error grows without bound because $E$ has a double pole at zero.

| Type | Step error | Ramp error |
|---|---|---|
| 0 | $1/(1+L(0))$ | Unbounded |
| 1 | 0 | $1/\lim_{s\to0}sL(s)$ |
| 2 | 0 | 0 |

For a disturbance added at the plant input, $Y/D=P/(1+PC)$. With a nonzero finite plant DC gain, or an integrating plant, this ratio tends to zero at DC if the controller integrates the error and the closed loop is internally stable. An integrator in the plant alone leaves $Y/D\to1/C(0)$ for $0<\lvert C(0)\rvert<\infty$.
```check
L0_ = symbols('L_0', positive=True)
Kv_ = symbols('K_v', positive=True)
same(limit(s*(1/(1 + L0_))*(1/s), s, 0), 1/(1 + L0_))
same(limit(s*(1/(1 + L0_))/s**2, s, 0), oo)
same(limit(s*(1/(1 + Kv_/s))/s, s, 0), 0)
same(limit(s*(1/(1 + Kv_/s))/s**2, s, 0), 1/Kv_)
K2_ = symbols('K_2', positive=True)
same(limit(s*(1/(1 + K2_/s**2))/s**2, s, 0), 0)
a1_, a0_, kp_, kd_ = symbols('a_1 a_0 k_p k_d', positive=True)
same(expand(numer(together(1 + (kp_ + kd_*s)/(s**2 + a1_*s + a0_)))), s**2 + (a1_ + kd_)*s + a0_ + kp_)
kpg_ = symbols('k_pg', positive=True)
same(limit(-(1/s)/(1 + kpg_/s), s, 0), -1/kpg_)
same(1 - Rational(540, 600), Rational(1, 10))
```

**PI by pole placement.** For a first-order plant $P=1/(ms+b)$ and $C=k_p+k_i/s$, the closed-loop poles are the roots of $ms^2+(b+k_p)s+k_i$. Divide by $m$ and match $s^2+2\zeta\omega_ns+\omega_n^2$:
$$
k_p=2\zeta\omega_nm-b,\qquad k_i=\omega_n^2m.
$$
Two gains set the two coefficients, so any $\zeta$ and $\omega_n$ can be had, as far as the actuator allows.

::: example PI cruise control by pole placement
For the car, $m=1{,}200$ kg and $b=60$ N s/m. For $\zeta=0.7$ and $\omega_n=0.5$ rad/s, $k_p=2\times0.7\times0.5\times1{,}200-60=780$ N per m/s and $k_i=0.25\times1{,}200=300$ N per m. The closed-loop polynomial $1{,}200s^2+840s+300$ has roots $-0.35\pm0.3571j$; the compute block finds the same poles as eigenvalues of the closed loop's state matrix and from python-control's `feedback`. $T(0)=300/300=1$, so there is no steady-state error, and the simulated error after 40 s is below $10^{-6}$. The overshoot, though, is 18.19% (18.30% for the discrete `PID` of the next section at $h=0.01$ s), not the 4.60% that Module 2's formula gives for $\zeta=0.7$. That formula is for $\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$, and this loop's
$$
T(s)=\frac{780s+300}{1{,}200s^2+840s+300}
$$
has a zero at $-k_i/k_p=-0.3846$, close to the poles. The poles set how fast the response decays; the zero changes its shape.
```check
m_c_, b_c_, z_c_, w_c_ = 1200, 60, Rational(7, 10), Rational(1, 2)
kp_c_, ki_c_ = 2*z_c_*w_c_*m_c_ - b_c_, w_c_**2*m_c_
same([kp_c_, ki_c_], [780, 300])
Lc_ = (kp_c_ + ki_c_/s)/(m_c_*s + b_c_)
Tc_ = cancel(Lc_/(1 + Lc_))
same(Tc_, (780*s + 300)/(1200*s**2 + 840*s + 300))
same_set(solve(1200*s**2 + 840*s + 300, s), [-Rational(35, 100) + I*sqrt(Rational(1275, 10000)), -Rational(35, 100) - I*sqrt(Rational(1275, 10000))])
rounds(sqrt(Rational(1275, 10000)), "0.3571")
same(Tc_.subs(s, 0), 1)
rounds(-Rational(300, 780), "-0.3846")
rounds(100*exp(-pi*z_c_/sqrt(1 - z_c_**2)), "4.60")
```
:::

The zero can be moved without moving the poles. Weight the reference in the proportional term, $u=k_p(\beta r-y)+k_i\int(r-y)\,dt$: with $\beta=0$ the closed loop becomes $T(s)=300/(1{,}200s^2+840s+300)$, the standard form with $\zeta=0.7$ and $\omega_n=0.5$ rad/s, which overshoots by 4.60%. This **setpoint weighting** changes only the response to the reference, since a disturbance does not pass through $r$; it does for the proportional term what a derivative on the measurement (next section) does for the derivative. The library's `PID` keeps $\beta=1$.
```check
bw_ = symbols('b_w', nonnegative=True)
Pw_ = 1/(m_c_*s + b_c_)
Tw_ = cancel((bw_*kp_c_ + ki_c_/s)*Pw_/(1 + (kp_c_ + ki_c_/s)*Pw_))
same(Tw_.subs(bw_, 1), Tc_)
same(Tw_.subs(bw_, 0), 300/(1200*s**2 + 840*s + 300))
same(cancel(Tw_.subs(bw_, 0) - w_c_**2/(s**2 + 2*z_c_*w_c_*s + w_c_**2)), 0)
```

::: example The autoscaler, settled
Module 1's queue is $q'=\lambda-\mu n$, with $\mu=10$ requests per second per replica, and its target is 20. More replicas shrink the queue, so the controller acts on $q-20$ rather than $20-q$:
$$
n=n_0+k_p(q-20)+k_i\!\int(q-20)\,dt.
$$
With that sign the loop is $L(s)=\mu(k_ps+k_i)/s^2$, and the closed-loop poles are the roots of
$$
s^2+\mu k_ps+\mu k_i.
$$
With $k_p=0$ this is $s^2+0.2$, with roots $\pm0.4472j$: Module 1's undamped oscillator, $\omega_n=\sqrt{\mu k_i}=0.4472$ rad/s. A proportional term sets the damping through $2\zeta\omega_n=\mu k_p$, so for $\zeta=0.7$
$$
k_p=\frac{2\times0.7\times0.4472}{10}=0.0626,
$$
and the poles move to $-0.3130\pm0.3194j$. With an active integrator and $k_i>0$, a settled loop has $q'=0$, so $n=\lambda/\mu=90/10=9$ replicas, and a constant integral, so $q=20$.

An autoscaler runs once a second. Sampled with $h=1$ s, the controller measures the queue and changes the replica count by $n_k=n_{k-1}+k_p(e_k-e_{k-1})+k_ihe_k$, with $e_k=q_k-20$; then the queue moves on, $q_{k+1}=\max\big(0,\,q_k+h(\lambda-\mu n_k)\big)$. This **incremental form** is how an autoscaler naturally writes a PI controller. Without the proportional term its eigenvalues have modulus exactly 1, which is why Module 1's swing neither grows nor dies away; with $k_p=0.0626$ the modulus is 0.6115. After the arrivals step from 60 to 90 requests per second, the queue peaks at 55.22 two seconds later (the continuous model of Exercise 4.2 peaks at 50.76; sampled, the controller first sees the step a second after it) and stays within 1 of its target from 10 s after the step, and the replicas peak at 9.793 and settle at 9.0000 with the queue at 20.0000. Without the proportional term the swing never ends: the floor at 0 trims it until the queue just touches 0, and it then repeats between 0 and 40, with the replicas between 8.1 and 9.9. Real replicas also come in whole numbers. Serve with the nearest whole number and raise the arrivals to 95 requests per second, which would need 9.5 replicas, and the loop has no steady state left: in the compute block it changes between 9 and 10 replicas 100 times in 200 s, with the queue between 15 and 25. Kubernetes' tolerance band, which Module 7 reads as a dead zone, can reduce switching. Holding a positive queue constant at this load would still require fractional service capacity.

Rising load is another matter. The arrivals enter at the queue's input, where only the controller's integrator counts. If they keep rising by $a=0.1$ requests per second every second, the queue error's transform $s\Lambda(s)/(s^2+\mu k_ps+\mu k_i)$ with $\Lambda=a/s^2$ gives a final error of $a/(\mu k_i)=0.5$, and the simulated queue settles at 20.5000.
```check
mu_, ki_, zeta_ = 10, Rational(2, 100), Rational(7, 10)
kpa_ = symbols('k_pa', positive=True)
Qn_, Nn_, Ln_ = symbols('Q_n N_n L_n')
sol_ = solve([s*Qn_ - (Ln_ - mu_*Nn_), Nn_ - (kpa_ + ki_/s)*Qn_], [Qn_, Nn_])
same(sol_[Qn_], s*Ln_/(s**2 + mu_*kpa_*s + mu_*ki_))
same(cancel(1 + mu_*(kpa_*s + ki_)/s**2), (s**2 + mu_*kpa_*s + mu_*ki_)/s**2)
wn_a_ = sqrt(mu_*ki_)
rounds(wn_a_, "0.4472")
same_set(solve(s**2 + mu_*ki_, s), [I*wn_a_, -I*wn_a_])
kp_a_ = 2*zeta_*wn_a_/mu_
rounds(kp_a_, "0.0626")
pa_ = solve(s**2 + mu_*kp_a_*s + mu_*ki_, s)
rounds(re(pa_[0]), "-0.3130")
rounds(Abs(im(pa_[0])), "0.3194")
same(Rational(90, 10), 9)
same(limit(s*sol_[Qn_].subs(kpa_, kp_a_).subs(Ln_, Rational(1, 10)/s**2), s, 0), Rational(1, 2))
same(Rational(1, 10)/(mu_*ki_), Rational(1, 2))
sgA_, wdA_ = zeta_*wn_a_, wn_a_*sqrt(1 - zeta_**2)
tpA_ = atan(wdA_/sgA_)/wdA_
rounds(20 + 30/wdA_*exp(-sgA_*tpA_)*sin(wdA_*tpA_), "50.76")
same(Rational(95, mu_), Rational(19, 2))
```
:::

## The PID in software {#software}

A controller in software runs at a fixed **sample time** $h$: read the measurement, compute the output, write it to the actuator, wait for the next tick. The library's `run_loop` does exactly that. The integral becomes a running sum, $I\leftarrow I+k_ihe$, and the derivative a difference over one period. The output starts from $u_0$, the actuator's value at the operating point (6 replicas, or the force that holds a cruising speed), so the integral holds only the correction. Here is the series' controller, `loops.PID`, exactly as the compute block runs it:

```python norun
@dataclass
class PID:
    """A discrete PID controller as it is implemented in software, with sample time h.

    u = kp e + I + D, where e = r - y. The integral is updated after the output is computed,
    I <- I + ki h e (forward Euler), and is frozen while the output saturates in the direction the error
    pushes it (clamping anti-windup), unless anti_windup is False. The derivative acts on the measurement,
    not the error, so a step in r gives no kick, and is filtered with time constant tf (0: unfiltered):
    D <- (tf D - kd (y - y_prev)) / (tf + h)."""
    kp: float
    ki: float = 0.0
    kd: float = 0.0
    h: float = 1.0
    umin: float = -math.inf
    umax: float = math.inf
    anti_windup: bool = True
    tf: float = 0.0
    u0: float = 0.0           # output when the error is zero and the integral empty (the operating point)
    i: float = field(default=0.0, init=False)
    d: float = field(default=0.0, init=False)
    y_prev: float | None = field(default=None, init=False)

    def reset(self):
        self.i, self.d, self.y_prev = 0.0, 0.0, None

    def update(self, r, y):
        e = r - y
        if self.kd and self.y_prev is not None:
            self.d = (self.tf * self.d - self.kd * (y - self.y_prev)) / (self.tf + self.h)
        self.y_prev = y
        u_free = self.u0 + self.kp * e + self.i + self.d
        u = min(max(u_free, self.umin), self.umax)
        pushing_out = (u_free > self.umax and e > 0) or (u_free < self.umin and e < 0)
        if not (self.anti_windup and pushing_out):
            self.i += self.ki * self.h * e
        return u
```

Five decisions are written into it.

1. **A fixed period.** The terms $k_ihe$ and $k_d(y_k-y_{k-1})/h$ assume the loop runs every $h$ seconds. A loop that runs late integrates too little and differentiates too much; keep the period fixed, or use the measured interval.
2. **When the integral is updated.** `PID` adds $k_ihe$ after computing the output, so the output at step $k$ uses the errors up to step $k-1$; the incremental form of the autoscaler includes the current error. While $h$ is small against the loop's time scale the difference does not matter. The autoscaler samples once a second against $\omega_n=0.447$ rad/s, and there it does. With the integral alone, the incremental form's eigenvalues have modulus 1 and `PID`'s 1.0954, so with `PID` the oscillation grows by 9.5% every second; with $k_p=0.0626$ the moduli are 0.6115 and 0.7576. The two orderings differ by exactly $hk_i$ of proportional gain: the incremental form with $k_p$ is `PID` with $k_p+hk_i$ (Exercise 4.3), so pass that to `PID` to reproduce it. Sampling more slowly costs more. With these gains the incremental form is unstable for any $h$ above 2.33 s, where an eigenvalue reaches $-1$ and the replica count alternates from sample to sample; Kubernetes' autoscaler runs every 15 s (`config/v1alpha1/defaults.go` in its `pkg/controller/podautoscaler`). Module 7 designs sampled loops exactly.
3. **Saturation and windup.** Every actuator has limits: an engine's force, a replica cap, a CPU's power budget. While the output is clipped the loop is effectively open, but a plain integral keeps adding the error. If the integral builds up beyond the value needed to hold the new target, reaching equilibrium requires an error of the opposite sign. For an upward step that means overshoot. This is **integral windup**. **Clamping**, also called conditional integration, is the simplest cure: freeze the integral while the output is saturated and the error pushes it further into saturation. `PID` clamps unless `anti_windup=False`. Its test assumes that more output raises the measurement. For a loop that acts the other way, such as replicas against a queue, negate the reference and the measurement ($r=-20$, $y=-q$), not the gains: with negative gains the clamp freezes the integral exactly when it should unwind, and a capped autoscaler stays at its cap. Another common cure, back-calculation, bleeds the integral by the amount the output was clipped.
4. **Derivative kick.** A derivative of the error turns a step in the reference into an impulse; in discrete time, a spike of $k_d\Delta r/h$ in the output for one sample. Since $de/dt=-dy/dt$ whenever $r$ is constant, a derivative on the measurement, $-k_d\,dy/dt$, responds to disturbances exactly as before and ignores reference steps. `PID` does this.
5. **A derivative filter.** Uncorrelated measurement noise samples of standard deviation $\sigma$ make the difference $(y_k-y_{k-1})/h$ vary with standard deviation $\sqrt2\,\sigma/h$. A first-order filter, $k_ds/(T_fs+1)$, caps the derivative's gain at high frequencies at $k_d/T_f$. Discretised with a backward difference, it is `PID`'s update $D\leftarrow\big(T_fD-k_d(y_k-y_{k-1})\big)/(T_f+h)$.
```check
hh_, mm_, kk_ = 1, 10, Rational(2, 100)
kpz_ = 2*Rational(7, 10)*sqrt(mm_*kk_)/mm_
Minc_ = lambda kq: Matrix([[1 - hh_*mm_*kq - hh_**2*mm_*kk_, -hh_*mm_], [hh_*kk_, 1]])
Mlib_ = lambda kq: Matrix([[1 - hh_*mm_*kq, -hh_*mm_], [hh_*kk_, 1]])
same([Abs(ev) for ev in Minc_(0).eigenvals()], [1, 1])
rounds(max(Abs(ev) for ev in Mlib_(0).eigenvals()), "1.0954")
rounds(sqrt(Rational(12, 10)) - 1, "0.095")
rounds(max(Abs(ev) for ev in Minc_(kpz_).eigenvals()), "0.6115")
rounds(max(Abs(ev) for ev in Mlib_(kpz_).eigenvals()), "0.7576")
same(Mlib_(kpz_ + hh_*kk_), Minc_(kpz_))
hl_ = symbols('h_l', positive=True)
Mh_ = lambda hv: Matrix([[1 - hv*mm_*kpz_ - hv**2*mm_*kk_, -hv*mm_], [hv*kk_, 1]])
hb_ = solve(Eq(1 + Mh_(hl_).trace() + Mh_(hl_).det(), 0), hl_)   # an eigenvalue at -1
same(len(hb_), 1)
rounds(hb_[0], "2.33")
holds(Mh_(hb_[0]).det() > -1)
holds(max(Abs(N(ev)) for ev in Mh_(2).eigenvals()) < 1)
holds(max(Abs(N(ev)) for ev in Mh_(Rational(24, 10)).eigenvals()) > 1)
Tf_, Df_, hs_, kds_, yk_, yp_ = symbols('T_f D_f h_s k_ds y_k y_p', positive=True)
Dn_ = symbols('D_n')
same(solve(Tf_*(Dn_ - Df_)/hs_ + Dn_ + kds_*(yk_ - yp_)/hs_, Dn_)[0], (Tf_*Df_ - kds_*(yk_ - yp_))/(Tf_ + hs_))
same(limit(kds_*s/(Tf_*s + 1), s, oo), kds_/Tf_)
```

::: example Windup in cruise control
Ask the PI cruise controller ($k_p=780$, $k_i=300$, run at $h=0.1$ s) for 5 m/s more speed while the engine can add at most 1,000 N. At first it asks for $780\times5=3{,}900$ N and gets 1,000, although holding the new speed takes only $60\times5=300$ N. Without anti-windup the integral grows all the while, the output stays at its limit for 12.3 s, and the speed overshoots by 55.26% and settles only after 23.30 s. With clamping the output leaves its limit after 5.1 s, the overshoot is 3.02% and the speed settles after 12.60 s. Both reach the same steady increase of 5 m/s. Here windup affects only the transient.
```check
same(780*5, 3900)
holds(3900 > 1000)
same(Rational(60*5, 1), 300)
holds(300 < 1000)
```
:::

::: example Kick and noise
Take Ziegler and Nichols' PID of the next section on $P=1/(s+1)^3$: $k_p=4.8$, $k_i=2.646$, $k_d=2.177$, at $h=0.01$ s. For a unit step in $r$, a derivative on the error makes the first output $k_p+k_d/h=222.46$ without a filter, and $k_p+k_d/(T_f+h)=24.59$ with $T_f=0.1$ s. With the derivative on the measurement it is $k_p=4.80$. Add measurement noise of standard deviation 0.01: the unfiltered controller's output then varies with a standard deviation of 3.100 in steady state, close to the estimate $\sqrt2\times2.177\times0.01/0.01=3.078$ and three times the controller's steady output of 1. The filter cuts it to 0.249.
```check
Tu_k_ = 2*pi/sqrt(3)
kp_k_, ki_k_, kd_k_ = Rational(48, 10), Rational(48, 10)/(Tu_k_/2), Rational(48, 10)*Tu_k_/8
rounds(ki_k_, "2.646")
rounds(kd_k_, "2.177")
rounds(kp_k_ + kd_k_/Rational(1, 100), "222.46")
rounds(kp_k_ + kd_k_/(Rational(1, 10) + Rational(1, 100)), "24.59")
rounds(sqrt(2)*kd_k_, "3.078")
rounds(Rational(3100, 249), "12")
same(Rational(1, 1)/(0 + 1)**3, 1)
```
:::

::: widget name=pid
The widget runs this section's `PID`, with $T_f=0.1$ s, at $h=0.01$ s for 30 s against a unit step. With the defaults (the first-order plant $1/(5s+1)$, Kp = 2, Ki = 1) the overshoot is 11.54% and the response settles in 11.42 s. Set Ki to 0: the absolute error at 30 s reads 0.333, the type-0 error $1/(1+L(0))=1/(1+2)$ of the first section, and the response never settles at 1. Restore Ki = 1, tick "Actuator limit" and set umax to 1.5: with anti-windup on, the overshoot is 5.35% and settling takes 12.36 s; untick "Anti-windup" and the overshoot rises to 23.92%, with settling after 15.06 s. Then untick the limit and choose the integrator, which behaves like a queue. With Kp = 2 and Ki = 1 the continuous closed-loop polynomial is $s^2+2s+1$, a double pole at $-1$ and a damping ratio of exactly 1, yet the continuous response overshoots by 13.53% and the sampled response by 13.67%. Which part of the controller causes that, and where does it sit in the s-plane? Finally tick "Load disturbance at 15 s" and watch the integral term bring the output back.
:::

## Tuning rules {#tuning}

Placing poles needs a model. Tuning rules need less: an experiment on the plant, or a rough model read from a step response.

**Ziegler and Nichols (1942).** Switch the integral and derivative off, raise the proportional gain until the loop oscillates steadily, and note that gain, the **ultimate gain** $K_u$, and the period of the oscillation, the **ultimate period** $T_u$. Their rules then set:

| Controller | $K$ | $T_i$ | $T_d$ |
|---|---|---|---|
| P | $0.5K_u$ | | |
| PI | $0.45K_u$ | $T_u/1.2$ | |
| PID | $0.6K_u$ | $T_u/2$ | $T_u/8$ |

They aimed at a response whose oscillation shrinks by a factor of 4 each period, a quarter-amplitude decay: fast, and lightly damped. The experiment drives the loop to the edge of instability, which few production systems allow.

**Skogestad's SIMC rules (2003).** Approximate the plant by a first-order model with a delay, $k\,e^{-\theta s}/(\tau_1s+1)$: gain $k$, time constant $\tau_1$, delay $\theta$. For a plant with several lags, Skogestad's **half rule** keeps the largest time constant as $\tau_1$, adds half of the second largest to $\tau_1$ and the other half to $\theta$, and adds every smaller one to $\theta$. Choose the closed-loop time constant $\tau_c$, the one tuning knob, and set
$$
\begin{aligned}
K&=\frac{1}{k}\,\frac{\tau_1}{\tau_c+\theta},\\
T_i&=\min\big(\tau_1,\ 4(\tau_c+\theta)\big).
\end{aligned}
$$
Skogestad recommends $\tau_c=\theta$ for fast control that is still robust. For an integrating plant $k'e^{-\theta s}/s$ the rules are $K=1/\big(k'(\tau_c+\theta)\big)$ and $T_i=4(\tau_c+\theta)$.

::: example Two rules on three lags
Take $P=1/(s+1)^3$. [Module 3](module_03_EN.html#routh)'s Routh test found $K_u=8$, with closed-loop poles at $\pm j\sqrt3$, so $T_u=2\pi/\sqrt3=3.628$ s. Ziegler and Nichols' PI has $K=3.6$ and $T_i=3.023$ s ($k_i=1.191$); their PID has $K=4.8$, $T_i=1.814$ s and $T_d=0.4534$ s ($k_i=2.646$, $k_d=2.177$). The half rule gives $\tau_1=1+0.5=1.5$ and $\theta=0.5+1=1.5$, and SIMC with $\tau_c=\theta=1.5$ gives a PI with $K=1.5/3=0.5$ and $T_i=\min(1.5,12)=1.5$ s ($k_i=0.3333$). Simulated with `PID` at $h=0.01$ s and $T_f=0.1$ s, a unit step gives:

| Rule | Overshoot | Rise | Settling |
|---|---|---|---|
| ZN PI | 56.60% | 1.05 s | 30.92 s |
| ZN PID | 52.91% | 0.93 s | 9.48 s |
| SIMC PI | 5.56% | 3.80 s | 10.97 s |

Ziegler and Nichols' proportional gains are 7.2 and 9.6 times SIMC's. Their loops rise about four times as fast and overshoot by more than half, and their PI rings for longest. SIMC's PI rises slowly and settles in 10.97 s with 5.56% overshoot.
```check
Ku_ = 8
Tu_ = 2*pi/sqrt(3)
rounds(Tu_, "3.628")
same(Rational(45, 100)*Ku_, Rational(36, 10))
rounds(Tu_/Rational(12, 10), "3.023")
rounds(Rational(36, 10)/(Tu_/Rational(12, 10)), "1.191")
same(Rational(6, 10)*Ku_, Rational(48, 10))
rounds(Tu_/2, "1.814")
rounds(Tu_/8, "0.4534")
tau1_, th_s_ = 1 + Rational(1, 2), Rational(1, 2) + 1
same([tau1_, th_s_], [Rational(3, 2), Rational(3, 2)])
Ks_ = tau1_/(th_s_ + th_s_)
Tis_ = Min(tau1_, 4*(th_s_ + th_s_))
same([Ks_, Tis_], [Rational(1, 2), Rational(3, 2)])
rounds(Ks_/Tis_, "0.3333")
same([Rational(36, 10)/Ks_, Rational(48, 10)/Ks_], [Rational(72, 10), Rational(96, 10)])
holds(Rational(35, 10) < Rational(380, 105) < Rational(45, 10) and Rational(35, 10) < Rational(380, 93) < Rational(45, 10))
```
:::

The same rule fits the widget's first-order plant with a 1 s delay, $e^{-s}/(5s+1)$, whose model is exact: $k=1$, $\tau_1=5$, $\theta=1$. SIMC with $\tau_c=1$ gives $K=5/2=2.5$ and $T_i=\min(5,8)=5$ s, so Kp = 2.5 and Ki = 0.5. Reset the widget, choose the delayed first-order plant and enter those gains. The overshoot falls from 35.05% with the defaults to 4.21%, and the response settles in 6.10 s instead of 14.50 s. Rules are a start, not an end. Module 6 measures what margins they leave, and Module 12 fits a model to data before it tunes.
```check
same(Rational(5, 1)/(1 + 1), Rational(5, 2))
same(Min(5, 4*(1 + 1)), 5)
same(Rational(5, 2)/5, Rational(1, 2))
```

::: compute PID control, checked
The first block copies from the project's `loops.py`: `as_ss` and `c2d_zoh`, the step metrics `step_metrics` and `second_order`, the transfer-function helpers `tf_series`, `tf_feedback`, `poles` and `dcgain`, the controller `PID` with `LinearPlant` and `run_loop`, and the plant `cruise`. New in this lesson are `companion`, a state-space form of a transfer function, for simulating $1/(s+1)^3$ and the widget's plants; `DelayedPlant`, which delays a plant's input by whole samples; `autoscaler`, Module 1's sampled queue with a PI controller in incremental form; `pid_widget`, the `pid` widget's simulation, which returns its readouts; and `fmt_roots`. The second block prints (1) the cruise controllers: the proportional controller's error, and the PI's poles three ways (roots of the characteristic polynomial, eigenvalues of the closed loop's state matrix, python-control), its zero, its overshoot and its steady-state error; (2) the autoscaler's poles, its sampled eigenvalue moduli for both ways of updating the integral, and simulations with and without the proportional term, under rising load and with whole replicas; and (3) windup with and without clamping. The third prints (4) the tuning rules on $1/(s+1)^3$, after checking the companion form against python-control; (5) derivative kick and noise; and (6) the widget's runs quoted in this lesson. It prints no timings and takes about 3 seconds.
```python
import math
from dataclasses import dataclass, field

import numpy as np
import scipy.linalg as sla
import control as ct


# ---- from loops.py: state space, step metrics, transfer functions, the PID controller, plants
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


def tf_series(n1, d1, n2, d2):
    """G1 G2."""
    return np.polymul(n1, n2), np.polymul(d1, d2)


def tf_feedback(num, den, sign=-1):
    """Closed loop G/(1 + G) for unity negative feedback (sign=-1), or G/(1 - G) for sign=+1."""
    return np.asarray(num, dtype=float), np.polysub(den, num) if sign == 1 else np.polyadd(den, num)


def poles(den):
    """Roots of the denominator, sorted by real part then imaginary part."""
    r = np.roots(den)
    return r[np.lexsort((r.imag, r.real))]


def dcgain(num, den):
    """G(0); infinite if the plant has an integrator."""
    d = np.polyval(den, 0.0)
    return np.inf if d == 0 else np.polyval(num, 0.0) / d


@dataclass
class PID:
    """A discrete PID controller as it is implemented in software, with sample time h.

    u = kp e + I + D, where e = r - y. The integral is updated after the output is computed,
    I <- I + ki h e (forward Euler), and is frozen while the output saturates in the direction the error
    pushes it (clamping anti-windup), unless anti_windup is False. The derivative acts on the measurement,
    not the error, so a step in r gives no kick, and is filtered with time constant tf (0: unfiltered):
    D <- (tf D - kd (y - y_prev)) / (tf + h)."""
    kp: float
    ki: float = 0.0
    kd: float = 0.0
    h: float = 1.0
    umin: float = -math.inf
    umax: float = math.inf
    anti_windup: bool = True
    tf: float = 0.0
    u0: float = 0.0           # output when the error is zero and the integral empty (the operating point)
    i: float = field(default=0.0, init=False)
    d: float = field(default=0.0, init=False)
    y_prev: float | None = field(default=None, init=False)

    def reset(self):
        self.i, self.d, self.y_prev = 0.0, 0.0, None

    def update(self, r, y):
        e = r - y
        if self.kd and self.y_prev is not None:
            self.d = (self.tf * self.d - self.kd * (y - self.y_prev)) / (self.tf + self.h)
        self.y_prev = y
        u_free = self.u0 + self.kp * e + self.i + self.d
        u = min(max(u_free, self.umin), self.umax)
        pushing_out = (u_free > self.umax and e > 0) or (u_free < self.umin and e < 0)
        if not (self.anti_windup and pushing_out):
            self.i += self.ki * self.h * e
        return u


class LinearPlant:
    """A continuous linear plant advanced exactly over one sampling period with the input held (ZOH).
    E is the matrix through which a disturbance d enters (default: same as B)."""

    def __init__(self, A, B, C, h, x0=None, E=None):
        self.A, self.B, self.C, _ = as_ss(A, B, C)
        self.E = self.B if E is None else np.asarray(E, dtype=float).reshape(self.A.shape[0], -1)
        n, m = self.B.shape
        BE = np.hstack([self.B, self.E])
        self.Ad, BEd = c2d_zoh(self.A, BE, h)
        self.Bd, self.Ed = BEd[:, :m], BEd[:, m:]
        self.h = h
        self.x = np.zeros(n) if x0 is None else np.asarray(x0, dtype=float)

    def output(self):
        return float((self.C @ self.x)[0])

    def advance(self, u, d=0.0):
        self.x = self.Ad @ self.x + self.Bd @ np.atleast_1d(u) + self.Ed @ np.atleast_1d(d)
        return self.output()


def run_loop(plant, controller, r, d=None, steps=None):
    """Close the loop: at each sample read y, compute u = controller.update(r[k], y), advance the plant.
    r and d are sequences (or scalars); returns arrays y (before each update) and u."""
    if steps is None:
        steps = len(r)               # r must then be a sequence; pass steps for a constant reference
    r = np.broadcast_to(np.asarray(r, dtype=float), (steps,))
    d = np.zeros(steps) if d is None else np.broadcast_to(np.asarray(d, dtype=float), (steps,))
    ys, us = np.empty(steps), np.empty(steps)
    for k in range(steps):
        ys[k] = plant.output()
        us[k] = controller.update(r[k], ys[k])
        plant.advance(us[k], d[k])
    return ys, us


def cruise(m=1200.0, b=60.0):
    """Car speed with drag linearised about cruising speed: m dv/dt = u - b v + d (force u in newtons,
    speed v in m/s). Illustrative values: time constant m/b = 20 s. Returns A, B, C."""
    return np.array([[-b / m]]), np.array([[1 / m]]), np.array([[1.0]])


# ---- new in this lesson
def companion(num, den):
    """A state-space form (controllable canonical form) of num(s)/den(s), with deg num < deg den: A, B, C."""
    den = np.asarray(den, dtype=float)
    num = np.asarray(num, dtype=float) / den[0]
    a = den[1:] / den[0]
    n = len(a)
    A = np.zeros((n, n))
    A[0, :] = -a
    A[1:, :-1] = np.eye(n - 1)
    C = np.zeros((1, n))
    C[0, n - len(num):] = num
    return A, np.eye(n, 1), C


class DelayedPlant:
    """A plant whose input reaches it n samples late: a buffer of n inputs, as the pid widget delays its input."""

    def __init__(self, plant, n):
        self.plant, self.buffer = plant, [0.0] * n

    def output(self):
        return self.plant.output()

    def advance(self, u, d=0.0):
        self.buffer.append(u)
        return self.plant.advance(self.buffer.pop(0), d)


def autoscaler(kp, ki, lam, mu=10.0, target=20.0, n0=6.0, q0=20.0, h=1.0, floor=True, whole=False):
    """Module 1's fluid queue, q <- max(0, q + h (lam - mu n)), with a PI autoscaler in incremental form,
    n <- n + kp (e - e_prev) + ki h e, e = q - target, updated from each measured queue before the queue
    moves on. Replicas are real numbers, unless whole=True: then the nearest whole number of them serves.
    Returns per-second arrays: queue, replicas (as the controller sets them)."""
    q, n, e_prev = q0, n0, q0 - target
    Q, N = np.empty(len(lam)), np.empty(len(lam))
    for k, lam_k in enumerate(lam):
        e = q - target
        n += kp * (e - e_prev) + ki * h * e
        e_prev = e
        Q[k], N[k] = q, n
        q = q + h * (lam_k - mu * (round(n) if whole else n))
        if floor:
            q = max(0.0, q)
    return Q, N


def pid_widget(plant="first", kp=2.0, ki=1.0, kd=0.0, umax=None, anti_windup=True, disturbance=False):
    """The pid widget's run: h = 0.01 s, 0 to 30 s, r = 1, the PID above with tf = 0.1 s, the plant advanced
    exactly (ZOH), a delay of 100 samples on the plant's input, d = -0.5 at the input from 15 s. Returns its
    readouts."""
    h, steps = 0.01, 3001
    models = {"first": ([1.0], [5.0, 1.0]), "second": ([1.0], [1.0, 0.4, 1.0]),
              "delay": ([1.0], [5.0, 1.0]), "integrator": ([1.0], [1.0, 0.0])}
    p = LinearPlant(*companion(*models[plant]), h)
    if plant == "delay":
        p = DelayedPlant(p, 100)
    lim = math.inf if umax is None else umax
    pid = PID(kp=kp, ki=ki, kd=kd, h=h, tf=0.1, umin=-lim, umax=lim, anti_windup=anti_windup)
    t = np.arange(steps) * h
    d = np.where(t >= 15, -0.5, 0.0) if disturbance else None
    y, u = run_loop(p, pid, np.ones(steps), d)
    m = step_metrics(t, y, yss=1.0)
    return {"overshoot": m["overshoot"], "rise": m["rise"], "settling": m["settling"], "final_error": abs(1 - y[-1]),
            "peak_u": np.abs(u).max(), "iae": h * np.abs(1 - y).sum()}


def fmt_roots(r):
    """Roots as text, a complex pair as a +/- bj."""
    out = []
    for z in r:
        re = z.real if abs(z.real) >= 5e-5 else 0.0
        if abs(z.imag) < 1e-9:
            out.append(f"{re:.4f}")
        elif z.imag > 0:
            out.append(f"{re:.4f} ± {z.imag:.4f}j")
    return ", ".join(out)
```
```python
print("1. Cruise control (m = 1,200 kg, b = 60 N s/m): P against PI")
m_car, b_car = 1200.0, 60.0
num_cl, den_cl = tf_feedback([540.0], [m_car, b_car])
print(f"   P, kp = 540: closed-loop pole {fmt_roots(poles(den_cl))}, "
      f"steady-state error 1 - T(0) = {1 - dcgain(num_cl, den_cl):.4f}")
zeta, wn = 0.7, 0.5
kp, ki = 2 * zeta * wn * m_car - b_car, wn**2 * m_car
num_l, den_l = tf_series([kp, ki], [1.0, 0.0], [1.0], [m_car, b_car])
num_cl, den_cl = tf_feedback(num_l, den_l)
A_cl = np.array([[-(b_car + kp) / m_car, -ki / m_car], [1.0, 0.0]])        # state (speed, integral of y - r)
T_ct = ct.feedback(ct.tf([kp, ki], [1, 0]) * ct.tf([1], [m_car, b_car]))
eig_ok = np.allclose(poles(den_cl), poles(np.poly(np.linalg.eigvals(A_cl))))
ct_ok = np.allclose(poles(den_cl), poles(np.poly(ct.poles(T_ct))))
print(f"   PI for zeta = {zeta}, wn = {wn}: kp = {kp:.0f}, ki = {ki:.0f}")
print(f"      closed-loop poles, roots of {den_cl[0]:.0f} s^2 + {den_cl[1]:.0f} s + {den_cl[2]:.0f}: "
      f"{fmt_roots(poles(den_cl))}")
print(f"      eigenvalues of the closed loop's state matrix agree: {eig_ok}; python-control's feedback agrees: {ct_ok}")
print(f"   zero of T at -ki/kp = {-ki / kp:.4f}; T(0) = {dcgain(num_cl, den_cl):.4f}")
t = np.arange(4001) * 0.01
_, y_ct = ct.step_response(T_ct, t)
plant = LinearPlant(*cruise(), h=0.01)
y_pid, _ = run_loop(plant, PID(kp=kp, ki=ki, h=0.01), np.ones(len(t)))
m_ct, m_pid, so = step_metrics(t, y_ct, yss=1.0), step_metrics(t, y_pid, yss=1.0), second_order(zeta, wn)
print(f"   unit step: overshoot {m_ct['overshoot']:.2f}% (python-control), "
      f"{m_pid['overshoot']:.2f}% (the discrete PID, h = 0.01 s)")
print(f"      the second-order formula, without the zero: {so['overshoot']:.2f}%")
print(f"      settling {m_ct['settling']:.2f} s; error at 40 s {abs(1 - y_ct[-1]):.1e} (python-control), "
      f"{abs(1 - y_pid[-1]):.1e} (PID)")

print("2. The autoscaler: q' = lam - mu n, mu = 10, target queue 20, arrivals 60 -> 90 at t = 0")
mu, ki = 10.0, 0.02
wn = math.sqrt(mu * ki)
kp = 2 * 0.7 * wn / mu
print(f"   wn = sqrt(mu ki) = {wn:.4f} rad/s (period {2 * math.pi / wn:.2f} s); kp = 2 zeta wn / mu = {kp:.4f}")
for k_p in (0.0, kp):
    den_cl = [1.0, mu * k_p, mu * ki]
    L_ct = ct.tf([mu * k_p, mu * ki], [1, 0, 0])
    print(f"   kp = {k_p:.4f}: s^2 + {mu * k_p:.4f} s + {mu * ki:.1f}, poles {fmt_roots(poles(den_cl))}; "
          f"python-control {fmt_roots(poles(np.poly(ct.poles(ct.feedback(L_ct)))))}")
print("   sampled every h = 1 s, state (queue error, integral), eigenvalue moduli:")
h = 1.0
for k_p in (0.0, kp):
    M_inc = np.array([[1 - h * mu * k_p - h * h * mu * ki, -h * mu], [h * ki, 1.0]])   # integral has this error
    M_lib = np.array([[1 - h * mu * k_p, -h * mu], [h * ki, 1.0]])                     # integral after the output
    print(f"      kp = {k_p:.4f}: incremental form {np.abs(np.linalg.eigvals(M_inc)).max():.4f}; "
          f"integral after the output (loops.PID) {np.abs(np.linalg.eigvals(M_lib)).max():.4f}")
lam = np.full(400, 90.0)
for k_p, floor in ((0.0, False), (0.0, True), (kp, True)):
    Q, N = autoscaler(k_p, ki, lam, floor=floor)
    label = "queue floored at 0" if floor else "linear (no floor)"
    print(f"   kp = {k_p:.4f}, {label:18s}: last 100 s queue {Q[-100:].min():6.2f} to {Q[-100:].max():6.2f}, "
          f"replicas {N[-100:].min():.3f} to {N[-100:].max():.3f}")
Q, N = autoscaler(kp, ki, lam)
k_out = np.nonzero(np.abs(Q - 20) > 1)[0][-1] + 1
print(f"   PI: queue peaks at {Q.max():.2f} at t = {Q.argmax()} s, lowest afterwards {Q[Q.argmax():].min():.2f}, "
      f"within 1 of 20 from t = {k_out} s")
print(f"      replicas peak {N.max():.3f}; at 400 s: replicas {N[-1]:.4f}, queue {Q[-1]:.4f}")
Q, N = autoscaler(kp, ki, 90.0 + 0.1 * np.arange(600))
print(f"   arrivals rising 0.1/s per second: queue at 600 s {Q[-1]:.4f}; theorem 20 + a/(mu ki) = "
      f"{20 + 0.1 / (mu * ki):.4f}")
Q, N = autoscaler(kp, ki, np.full(400, 95.0), whole=True)
served = np.round(N[-200:])
print(f"   whole replicas, arrivals 95/s: last 200 s replicas {served.min():.0f} to {served.max():.0f}, "
      f"{int(np.sum(np.diff(served) != 0))} changes; queue {Q[-200:].min():.2f} to {Q[-200:].max():.2f}")

print("3. Windup: cruise control, PI (kp = 780, ki = 300), a 5 m/s step, extra force limited to +/-1,000 N, h = 0.1 s")
t = np.arange(600) * 0.1
for aw in (False, True):
    pid = PID(kp=780.0, ki=300.0, h=0.1, umin=-1000.0, umax=1000.0, anti_windup=aw)
    plant = LinearPlant(*cruise(), h=0.1)
    ys, us = run_loop(plant, pid, np.full(len(t), 5.0))
    m = step_metrics(t, ys, yss=5.0)
    label = "clamping" if aw else "no anti-windup"
    print(f"   {label:14s}: overshoot {m['overshoot']:5.2f}%, settling {m['settling']:5.2f} s, "
          f"time at the limit {0.1 * np.sum(np.abs(us) >= 1000.0):4.1f} s, speed at 60 s {ys[-1]:.4f}")
```
```output
1. Cruise control (m = 1,200 kg, b = 60 N s/m): P against PI
   P, kp = 540: closed-loop pole -0.5000, steady-state error 1 - T(0) = 0.1000
   PI for zeta = 0.7, wn = 0.5: kp = 780, ki = 300
      closed-loop poles, roots of 1200 s^2 + 840 s + 300: -0.3500 ± 0.3571j
      eigenvalues of the closed loop's state matrix agree: True; python-control's feedback agrees: True
   zero of T at -ki/kp = -0.3846; T(0) = 1.0000
   unit step: overshoot 18.19% (python-control), 18.30% (the discrete PID, h = 0.01 s)
      the second-order formula, without the zero: 4.60%
      settling 9.84 s; error at 40 s 8.1e-07 (python-control), 8.5e-07 (PID)
2. The autoscaler: q' = lam - mu n, mu = 10, target queue 20, arrivals 60 -> 90 at t = 0
   wn = sqrt(mu ki) = 0.4472 rad/s (period 14.05 s); kp = 2 zeta wn / mu = 0.0626
   kp = 0.0000: s^2 + 0.0000 s + 0.2, poles 0.0000 ± 0.4472j; python-control 0.0000 ± 0.4472j
   kp = 0.0626: s^2 + 0.6261 s + 0.2, poles -0.3130 ± 0.3194j; python-control -0.3130 ± 0.3194j
   sampled every h = 1 s, state (queue error, integral), eigenvalue moduli:
      kp = 0.0000: incremental form 1.0000; integral after the output (loops.PID) 1.0954
      kp = 0.0626: incremental form 0.6115; integral after the output (loops.PID) 0.7576
   kp = 0.0000, linear (no floor) : last 100 s queue -48.82 to  88.81, replicas 5.922 to 12.077
   kp = 0.0000, queue floored at 0: last 100 s queue   0.02 to  39.99, replicas 8.106 to 9.893
   kp = 0.0626, queue floored at 0: last 100 s queue  20.00 to  20.00, replicas 9.000 to 9.000
   PI: queue peaks at 55.22 at t = 2 s, lowest afterwards 19.85, within 1 of 20 from t = 10 s
      replicas peak 9.793; at 400 s: replicas 9.0000, queue 20.0000
   arrivals rising 0.1/s per second: queue at 600 s 20.5000; theorem 20 + a/(mu ki) = 20.5000
   whole replicas, arrivals 95/s: last 200 s replicas 9 to 10, 100 changes; queue 15.00 to 25.00
3. Windup: cruise control, PI (kp = 780, ki = 300), a 5 m/s step, extra force limited to +/-1,000 N, h = 0.1 s
   no anti-windup: overshoot 55.26%, settling 23.30 s, time at the limit 12.3 s, speed at 60 s 5.0000
   clamping      : overshoot  3.02%, settling 12.60 s, time at the limit  5.1 s, speed at 60 s 5.0000
```
```python
print("4. Tuning P = 1/(s + 1)^3: Ziegler and Nichols from the ultimate gain, SIMC from a first-order-plus-delay model")
num3, den3 = [1.0], [1.0, 3.0, 3.0, 1.0]
A3, B3, C3 = companion(num3, den3)
t = np.arange(4001) * 0.01
_, y_ct = ct.step_response(ct.tf(num3, den3), t)
plant = LinearPlant(A3, B3, C3, 0.01)
y_own = np.array([plant.output() if k == 0 else plant.advance(1.0) for k in range(len(t))])
print(f"   companion form against python-control, open-loop step: largest difference {np.abs(y_own - y_ct).max():.1e}")
Ku = 8.0                                                    # Module 3's Routh test: stable for K < 8
r = poles(tf_feedback([Ku], den3)[1])
wu = r[-1].imag
Tu = 2 * math.pi / wu
print(f"   at K = Ku = 8 the closed-loop poles are {fmt_roots(r)}: Tu = 2 pi/{wu:.4f} = {Tu:.4f} s")
rules = {"ZN PI": (0.45 * Ku, Tu / 1.2, 0.0), "ZN PID": (0.6 * Ku, Tu / 2, Tu / 8)}
theta, tau1 = 0.5 + 1.0, 1.0 + 0.5            # half rule: half of the second lag to each, the third lag to theta
tauc = theta
rules["SIMC PI"] = (tau1 / (tauc + theta), min(tau1, 4 * (tauc + theta)), 0.0)
for name, (K, Ti, Td) in rules.items():
    pid = PID(kp=K, ki=K / Ti, kd=K * Td, h=0.01, tf=0.1)
    plant = LinearPlant(A3, B3, C3, 0.01)
    ys, us = run_loop(plant, pid, np.ones(len(t)))
    m = step_metrics(t, ys, yss=1.0)
    print(f"   {name:7s}: K = {K:.4f}, Ti = {Ti:.4f} s, Td = {Td:.4f} s, "
          f"so kp {K:.4f}, ki {K / Ti:.4f}, kd {K * Td:.4f}")
    print(f"            overshoot {m['overshoot']:5.2f}%, rise {m['rise']:.2f} s, settling {m['settling']:5.2f} s, "
          f"peak |u| {np.abs(us).max():.2f}")

print("5. Derivative kick and noise: the ZN PID above, a unit step in r at t = 0, h = 0.01 s")
K, Ti, Td = rules["ZN PID"]
kp, ki, kd = K, K / Ti, K * Td
for tf in (0.0, 0.1):
    first = PID(kp=kp, ki=ki, kd=kd, h=0.01, tf=tf).update(1.0, 0.0)
    print(f"   tf = {tf}: first output, derivative on the error kp + kd/(tf + h) = {kp + kd / (tf + 0.01):.2f}; "
          f"on the measurement {first:.2f}")
rng = np.random.default_rng(0)
noise = 0.01 * rng.standard_normal(len(t))
for tf in (0.0, 0.1):
    pid = PID(kp=kp, ki=ki, kd=kd, h=0.01, tf=tf)
    plant = LinearPlant(A3, B3, C3, 0.01)
    us = np.empty(len(t))
    for k in range(len(t)):
        us[k] = pid.update(1.0, plant.output() + noise[k])  # the controller sees a noisy measurement
        plant.advance(us[k])
    print(f"   noise of std 0.01 on y, tf = {tf}: std of u over 20-40 s {us[2000:].std():.3f}")
print(f"   unfiltered estimate sqrt(2) kd 0.01/h = {math.sqrt(2) * kd * 0.01 / 0.01:.3f}")

print("6. The pid widget's runs (h = 0.01 s, 0-30 s, r = 1, tf = 0.1 s)")
runs = {"first order, Kp 2, Ki 1": pid_widget(),
        "first order, Ki 0": pid_widget(ki=0.0),
        "first order, umax 1.5": pid_widget(umax=1.5),
        "  the same, anti-windup off": pid_widget(umax=1.5, anti_windup=False),
        "integrator, Kp 2, Ki 1": pid_widget("integrator"),
        "delay, Kp 2, Ki 1": pid_widget("delay"),
        "delay, Kp 2.5, Ki 0.5 (SIMC)": pid_widget("delay", kp=2.5, ki=0.5)}
for name, w in runs.items():
    settled = f"{w['settling']:5.2f} s" if w["settling"] < 30 else "not settled"
    print(f"   {name:29s} overshoot {w['overshoot']:5.2f}%, settling {settled}, final error {w['final_error']:.4f}, "
          f"peak |u| {w['peak_u']:.2f}, IAE {w['iae']:.3f}")
print(f"   integrator, Kp 2, Ki 1: closed-loop poles {fmt_roots(poles([1.0, 2.0, 1.0]))}, zero {-1.0 / 2.0}")
print(f"      in continuous time the overshoot is exp(-2) = {100 * math.exp(-2):.2f}%")
```
```output
4. Tuning P = 1/(s + 1)^3: Ziegler and Nichols from the ultimate gain, SIMC from a first-order-plus-delay model
   companion form against python-control, open-loop step: largest difference 1.4e-15
   at K = Ku = 8 the closed-loop poles are -3.0000, 0.0000 ± 1.7321j: Tu = 2 pi/1.7321 = 3.6276 s
   ZN PI  : K = 3.6000, Ti = 3.0230 s, Td = 0.0000 s, so kp 3.6000, ki 1.1909, kd 0.0000
            overshoot 56.60%, rise 1.05 s, settling 30.92 s, peak |u| 3.99
   ZN PID : K = 4.8000, Ti = 1.8138 s, Td = 0.4534 s, so kp 4.8000, ki 2.6464, kd 2.1766
            overshoot 52.91%, rise 0.93 s, settling  9.48 s, peak |u| 5.30
   SIMC PI: K = 0.5000, Ti = 1.5000 s, Td = 0.0000 s, so kp 0.5000, ki 0.3333, kd 0.0000
            overshoot  5.56%, rise 3.80 s, settling 10.97 s, peak |u| 1.12
5. Derivative kick and noise: the ZN PID above, a unit step in r at t = 0, h = 0.01 s
   tf = 0.0: first output, derivative on the error kp + kd/(tf + h) = 222.46; on the measurement 4.80
   tf = 0.1: first output, derivative on the error kp + kd/(tf + h) = 24.59; on the measurement 4.80
   noise of std 0.01 on y, tf = 0.0: std of u over 20-40 s 3.100
   noise of std 0.01 on y, tf = 0.1: std of u over 20-40 s 0.249
   unfiltered estimate sqrt(2) kd 0.01/h = 3.078
6. The pid widget's runs (h = 0.01 s, 0-30 s, r = 1, tf = 0.1 s)
   first order, Kp 2, Ki 1       overshoot 11.54%, settling 11.42 s, final error 0.0001, peak |u| 2.07, IAE 2.165
   first order, Ki 0             overshoot  0.00%, settling not settled, final error 0.3333, peak |u| 2.00, IAE 11.116
   first order, umax 1.5         overshoot  5.35%, settling 12.36 s, final error 0.0001, peak |u| 1.50, IAE 2.579
     the same, anti-windup off   overshoot 23.92%, settling 15.06 s, final error 0.0006, peak |u| 1.50, IAE 3.658
   integrator, Kp 2, Ki 1        overshoot 13.67%, settling  5.38 s, final error 0.0000, peak |u| 2.00, IAE 0.739
   delay, Kp 2, Ki 1             overshoot 35.05%, settling 14.50 s, final error 0.0004, peak |u| 3.03, IAE 3.693
   delay, Kp 2.5, Ki 0.5 (SIMC)  overshoot  4.21%, settling  6.10 s, final error 0.0000, peak |u| 3.00, IAE 2.177
   integrator, Kp 2, Ki 1: closed-loop poles -1.0000, -1.0000, zero -0.5
      in continuous time the overshoot is exp(-2) = 13.53%
```
:::

For cruise control, the three calculations of the closed-loop poles agree. For the autoscaler, the roots match the poles returned by python-control. Both PI designs remove the steady-state error. The speed error falls below $10^{-6}$ after 40 s and the autoscaler settles at 9 replicas with 20 requests in the queue. The sampled autoscaler's eigenvalues have modulus exactly 1 without a proportional term, Module 1's swing that never dies away, and 0.6115 with it; `PID`'s way of updating the integral would turn the undamped oscillation into a growing one. Clamping cuts the cruise controller's overshoot from 55.26% to 3.02%. The derivative on the measurement removes the kick, and the filter cuts the noise in the output by a factor of 12. Of the tuning rules, SIMC's produces the least overshoot here, at the price of a slower rise.

## Elsewhere on this site {#elsewhere}

[Systems for AI, Module 3](../ai-systems/module_03_EN.html#queues) treats producers, consumers and the queue between them, the plant of this lesson's autoscaler, and [AI Module 10](../ai/module_10_EN.html#s12) states Little's law, by which a backlog of 20 requests at 90 requests per second means a wait of about $20/90=0.22$ s. [Calculus, Module 13](../calculus/module_13_EN.html#euler) introduces Euler's method, which is what a discrete integral $I\leftarrow I+k_ihe$ is. In this series, Module 1 posed the autoscaler's puzzle; [Module 3](module_03_EN.html#routh) found the ultimate gain with the Routh test and explained zeros and the final-value theorem; Modules 5 and 6 measure the margins of these designs; Module 7 turns continuous designs into sampled ones exactly; and Module 12 designs the autoscaler for slow starts and late metrics and compares it with Kubernetes' rule.
```check
rounds(Rational(20, 90), "0.22")
```

## Exercises {#exercises}

:::: exercise How much proportional gain? {#ex-4-1} ★
The car $P=1/(1200s+60)$ has a proportional controller. (a) What $k_p$ leaves a steady-state error of 1% after a step in the set speed? (b) What force does it ask for at the instant of a 2 m/s step, what acceleration would that give the 1,200 kg car, and what closed-loop time constant does it aim at? (c) What does the PI controller of the first example ask for at that instant, and what error does it leave?
::: solution
(a) The error is $S(0)=1/(1+k_p/60)$, so $1+k_p/60=100$ and $k_p=5{,}940$ N per m/s.

(b) $5{,}940\times2=11{,}880$ N, an acceleration of $11{,}880/1{,}200=9.9$ m/s², about 1 g, well above the 1,000 N limit on extra force in the windup example. That actuator would saturate. The closed-loop pole is $-(60+5{,}940)/1{,}200=-5$, a time constant of 0.2 s.

(c) $780\times2=1{,}560$ N at first, and no steady-state error: integral action removes the error without a high gain.
```check
kp1_ = symbols('k_p1', positive=True)
same(solve(Eq(1/(1 + kp1_/60), Rational(1, 100)), kp1_), [5940])
same(5940*2, 11880)
same(Rational(11880, 1200), Rational(99, 10))
same(-Rational(60 + 5940, 1200), -5)
same(Rational(1, 5), Rational(2, 10))
same(780*2, 1560)
Tpi_ = cancel(((780 + 300/s)/(1200*s + 60))/(1 + (780 + 300/s)/(1200*s + 60)))
same(1 - Tpi_.subs(s, 0), 0)
```
:::
::::

:::: exercise SIMC on the queue {#ex-4-2} ★★
The queue $q'=\lambda-\mu n$ is an integrating plant: with the sign of the autoscaler's error, $k'=\mu=10$ and $\theta=0$. (a) Show that SIMC's PI puts both closed-loop poles at $-1/(2\tau_c)$, a damping ratio of exactly 1, whatever $\tau_c$. (b) Choose $\tau_c$ so that $k_i=0.02$, as in Module 1. What $k_p$ results? (c) For a step of 30 requests per second in arrivals, find the queue's peak in the continuous model, and compare it with the $\zeta=0.7$ design.
::: solution
(a) $K=1/(\mu\tau_c)$ and $T_i=4\tau_c$, so $\mu k_p=1/\tau_c$ and $\mu k_i=\mu K/T_i=1/(4\tau_c^2)$. The closed-loop polynomial is $s^2+s/\tau_c+1/(4\tau_c^2)=\big(s+1/(2\tau_c)\big)^2$.

(b) $1/(4\mu\tau_c^2)=0.02$ gives $\tau_c^2=1.25$, $\tau_c=1.118$ s, and $k_p=1/(10\times1.118)=0.0894$, larger than the 0.0626 of $\zeta=0.7$. The double pole is at $-0.4472$: $\omega_n=\sqrt{\mu k_i}$ is unchanged, and only the damping differs.

(c) The queue error's transform is $30/(s+0.4472)^2$, so $q-20=30\,t\,e^{-0.4472t}$, which peaks at $t=1/0.4472=2.236$ s at $30\times2.236/e=24.68$: a queue of 44.68, and no dip below 20. With $\zeta=0.7$, $q-20=(30/\omega_d)\,e^{-\sigma t}\sin\omega_dt$ with $\sigma=0.3130$ and $\omega_d=0.3194$; it peaks at $t=\arctan(\omega_d/\sigma)/\omega_d=2.490$ s at 30.76 above target, then dips 1.415 below it. The critically damped tuning holds the queue lower, with a larger proportional gain.
```check
tc_, muq_ = symbols('tau_c mu_q', positive=True)
Kq_, Tiq_ = 1/(muq_*tc_), 4*tc_
same(expand(s**2 + muq_*Kq_*s + muq_*Kq_/Tiq_), expand((s + 1/(2*tc_))**2))
tcv_ = solve(Eq(1/(4*10*tc_**2), Rational(2, 100)), tc_)[0]
same(tcv_**2, Rational(5, 4))
rounds(tcv_, "1.118")
rounds(1/(10*tcv_), "0.0894")
rounds(-1/(2*tcv_), "-0.4472")
same(1/(2*tcv_), sqrt(10*Rational(2, 100)))
dq_ = inverse_laplace_transform(30/(s + 1/(2*tcv_))**2, s, t)
same(dq_, 30*t*exp(-t/(2*tcv_))*Heaviside(t))
rounds(2*tcv_, "2.236")
rounds(30*2*tcv_/E, "24.68")
rounds(20 + 30*2*tcv_/E, "44.68")
sg7_ = Rational(7, 10)*sqrt(Rational(1, 5))
wd7_ = sqrt(Rational(1, 5))*sqrt(1 - Rational(49, 100))
rounds(sg7_, "0.3130")
rounds(wd7_, "0.3194")
dq7_ = 30/wd7_*exp(-sg7_*t)*sin(wd7_*t)
same(inverse_laplace_transform(30/(s**2 + 2*sg7_*s + Rational(1, 5)), s, t), dq7_*Heaviside(t))
tp7_ = atan(wd7_/sg7_)/wd7_
same(diff(dq7_, t).subs(t, tp7_), 0)
rounds(tp7_, "2.490")
rounds(dq7_.subs(t, tp7_), "30.76")
rounds(dq7_.subs(t, tp7_ + pi/wd7_), "-1.415")
```
:::
::::

:::: exercise Where the integral is updated {#ex-4-3} ★★★
Sample the autoscaler with `PID`'s ordering instead of the incremental form: $n_k=n_0+k_pe_k+I_k$, then $I_{k+1}=I_k+k_ihe_k$, and $q_{k+1}=q_k+h(\lambda-\mu n_k)$, without the floor, where $n_0$ is the replica count that balances the arrivals. (a) Show that $x_k=(e_k,I_k)$ obeys $x_{k+1}=Mx_k$ with
$$
M=\begin{bmatrix}1-h\mu k_p&-h\mu\\hk_i&1\end{bmatrix},
$$
and that the incremental form gives the same matrix with $-h^2\mu k_i$ added to the top-left entry. (b) Show that $\det M=1-h\mu k_p+h^2\mu k_i$, and that when the eigenvalues are complex their modulus is $\sqrt{\det M}$. (c) With $h=1$ s, $\mu=10$ and $k_i=0.02$, the eigenvalues are complex for $0\le k_p<0.0894$. For which $k_p$ is `PID`'s loop stable there? What $k_p$ gives it the modulus that the incremental form has with $k_p=0.0626$?
::: solution
(a) In deviations from the balance, $e_{k+1}=e_k-h\mu(n_k-n_0)=e_k-h\mu(k_pe_k+I_k)$, which is the first row, and $I_{k+1}=I_k+hk_ie_k$ is the second. The incremental form's output uses the integral after this sample's error is added, $I_k+hk_ie_k$, so $e_{k+1}$ gains $-h^2\mu k_ie_k$.

(b) $\det M=(1-h\mu k_p)\cdot1-(-h\mu)(hk_i)=1-h\mu k_p+h^2\mu k_i$. The two nonreal eigenvalues of this real matrix form a conjugate pair $z,\bar z$, and $\det M=z\bar z=|z|^2$.

(c) The loop is stable when $|z|<1$, that is $1-10k_p+0.2<1$, so $k_p>hk_i=0.02$, whereas the incremental form's determinant, $1-h\mu k_p$, is below 1 for every $k_p>0$. Using the unrounded design gain $k_p=1.4\sqrt{0.2}/10\approx0.0626$ the incremental modulus is $\sqrt{0.3739}=0.6115$, and `PID` matches it when $1.2-10k_p=0.3739$, at $k_p=0.0826$: exactly $0.0626+hk_i$. The match is more than a modulus. The incremental form's output is
$$
\begin{aligned}
n_k&=n_0+k_pe_k+k_ih\textstyle\sum_{j\le k}e_j\\
&=n_0+(k_p+hk_i)e_k\\
&\quad+k_ih\textstyle\sum_{j<k}e_j,
\end{aligned}
$$
which is `PID`'s output with the proportional gain $k_p+hk_i$: the two loops are the same, and so are their eigenvalues. The one-sample delay in `PID`'s integral costs $hk_i$ of proportional gain, which vanishes as $h\to0$.
```check
hq_, muq3_, kiq_, kpq_ = symbols('h_q mu_q3 k_iq k_pq', positive=True)
e0_, I0_ = symbols('e_0 I_0')
e1_ = e0_ - hq_*muq3_*(kpq_*e0_ + I0_)
I1_ = I0_ + hq_*kiq_*e0_
M_ = Matrix([[1 - hq_*muq3_*kpq_, -hq_*muq3_], [hq_*kiq_, 1]])
same(M_*Matrix([e0_, I0_]), Matrix([e1_, I1_]))
e1i_ = e0_ - hq_*muq3_*(kpq_*e0_ + I0_ + hq_*kiq_*e0_)
same(expand(e1i_ - e1_), -hq_**2*muq3_*kiq_*e0_)
same(M_.det(), 1 - hq_*muq3_*kpq_ + hq_**2*muq3_*kiq_)
Mi_ = M_ + Matrix([[-hq_**2*muq3_*kiq_, 0], [0, 0]])
same(expand(Mi_.det()), 1 - hq_*muq3_*kpq_)
num_ = {hq_: 1, muq3_: 10, kiq_: Rational(2, 100)}
disc_ = (M_.trace()**2 - 4*M_.det()).subs(num_)
same(solve(Eq(disc_, 0), kpq_), [sqrt(Rational(8, 1000))])
rounds(sqrt(Rational(8, 1000)), "0.0894")
same(solve(Eq(M_.det().subs(num_), 1), kpq_), [Rational(2, 100)])
kpz3_ = 2*Rational(7, 10)*sqrt(Rational(1, 5))/10
rounds(1 - 10*kpz3_, "0.3739")
rounds(sqrt(1 - 10*kpz3_), "0.6115")
kmatch_ = solve(Eq(M_.det().subs(num_), 1 - 10*kpz3_), kpq_)[0]
same(kmatch_, kpz3_ + Rational(2, 100))
rounds(kmatch_, "0.0826")
holds(kmatch_ < sqrt(Rational(8, 1000)))
same(M_.subs(kpq_, kpq_ + hq_*kiq_), Mi_)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why does an unsaturated PI controller in a stable loop leave no steady-state error after a step in the reference?
- [x] Once the loop settles the integral is constant, which needs its input, the error, to be zero
- [ ] Its proportional gain cancels the plant's DC gain
- [ ] The derivative of a constant reference is zero
> The loop must settle with its integrator still active. The cruise controller ($k_p=780$, $k_i=300$) has $T(0)=1$; with $k_p=540$ alone it settles 10% short.

? Following a step up in speed, a PI controller at its upper limit accumulates more integral action than the new target needs. Without anti-windup, what must happen for the speed to settle at the target?
- [ ] Nothing: saturation only delays the response
- [x] The integral it stored must be undone by an error of the opposite sign, so the output overshoots
- [ ] The loop settles with a steady-state error
> In the cruise example the overshoot is 55.26% without anti-windup and 3.02% with clamping, and both settle at exactly 5 m/s.

? What changes when the derivative acts on the measurement instead of on the error?
- [ ] The response to load disturbances becomes slower
- [x] A step in the reference no longer makes a spike in the output; the response to disturbances is unchanged
- [ ] The derivative no longer needs a filter
> With $r$ constant, $de/dt=-dy/dt$. For $k_d=2.177$ and $h=0.01$ s the unfiltered kick would make the first output 222.46 instead of 4.80, and noise still needs the filter.
```
