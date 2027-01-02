---
title: "Capstone: designing an autoscaler"
part: 3
minutes: 95
needs: Modules 4, 6, 10 and 11; [Linear Algebra, Module 8](../linear-algebra/module_08_EN.html)
lead: Estimate a service model from its logs. Design a PI controller for a target phase margin, apply a Kalman filter to the load and use model predictive control to enforce replica limits. Compare the designs with a model of Kubernetes' autoscaling rule on identical traffic.
goals:
  - Identify a service's rate and dead time from a step test by least squares, 10.00 requests per second per replica and 31 s from request to service, and count the loop's delay
  - Use Module 6's delay result to design a PI controller for a 45° phase margin. Check it three ways, add Kalman-filtered feedforward and try MPC with prediction over the cold start
  - Compare the designs with the testbed's Horizontal Pod Autoscaler on step, spike and diurnal traffic. Identify which performs best on queue length, replica-hours and flapping
---

Module 1 left a puzzle: an autoscaler that integrates its queue error oscillates for ever. Module 4 fixed it with a PI controller, for a service whose new replicas are ready at once and whose metrics are fresh. In practice both startup and measurement can take time. A new replica must be scheduled, pull its image, start and pass a readiness check, and the metrics that drive the decision arrive late. This capstone designs an autoscaler for such a service, the series' testbed with a 30 s cold start and metrics 10 s old, the way the series has taught: identify a model from data, design to a stated margin, estimate what the measurements hide, plan under the limits, and check every number. Then it compares three designs with a simplified model of Kubernetes' Horizontal Pod Autoscaler (HPA) on the same seeded traffic. The loop ends as a SysML v2 model, for readers who keep their designs in one.

## Identifying the service {#identify}

The testbed is `loops.Service` with $\mu=10$ requests per second per ready replica, a cold start of 30 s, metrics 10 s late, and between 1 and 30 replicas; `traffic` makes arrivals with 5% noise, seeded. The designer does not get to read these numbers from the code. A real team has logs: arrivals, queue length and the replica count requested, once a second. The model must come from them.

A **step test** makes the logs informative. From a backlog of 3,000 requests, so that the queue never empties, request 3 replicas and one more each minute, up to 10, with a mean arrival rate of 60 requests per second and 5% noise. While the queue is positive, the requests served in second $k$ are $s_k=\lambda_k+q_{k-1}-q_k$, which the logs give, and they should be $\mu$ times the replicas ready, which are the replicas requested some $d$ seconds earlier. So fit
$$
s_k=b\,n_{k-d}
$$
by least squares for each candidate delay $d$, with `loops.fit_arx` (no past outputs, one input term, input delay $d$), and keep the delay with the smallest root mean square (RMS) residual. With one regressor, least squares is the normal equation of [Linear Algebra, Module 8](../linear-algebra/module_08_EN.html#least-squares) in one line: $b=\sum n_{k-d}s_k/\sum n_{k-d}^2$.

The compute block finds a sharp minimum at $d=31$ s, with $b=10.000$ and a residual of 0.40 requests per second, close to the 0.41 expected if the two rounding errors in each $s_k$ are independent and uniform on $[-0.5,0.5]$, each with variance $1/12$; at 30 s and 32 s the residual is 1.30 and 1.32. A model that ignores the delay ($d=1$) fits $b=9.352$ with a residual of 4.91: wrong in both numbers. The 31 s is the cold start plus one sample, because a request made in second $k$ cannot change the queue of second $k$, which has already been counted. The step test cannot see the metrics' delay, because the logs are stamped where the queue is counted; the 10 s comes from the metrics pipeline itself, from its configuration or by comparing what the controller received with the logs. The test only adds replicas, on purpose: the service removes surplus replicas at once, so its delay is one-sided, and a test with removals would have mixed two delays into one estimate. The same log gives an estimated arrival-rate variance of 7.45 (requests/s)². With independent Gaussian fluctuations, 5% noise at 60 requests per second implies a variance of 9 and a standard error of about $9\sqrt{2/479}\approx0.6$ for a variance estimate from 480 observations. The estimate is about 2.7 standard errors below 9. Here that low estimate has little effect because we keep the ratio of the filter's two variances fixed, which preserves the steady-state gain.

::: example Counting the delay
A request made at second $k$ serves from second $k+31$, and the controller sees each queue length 10 s late, so the loop from a decision back to the measurement it causes holds $31+10=41$ samples of delay: $q_k=q_{k-1}+\lambda_k-\mu n_{k-31}$, and the measurement is $q_{k-10}$. In $z$, the loop with controller $C(z)$ is
$$
L(z)=\frac{\mu\,C(z)\,z^{-41}}{1-z^{-1}} .
$$
On the unit circle, $1/(1-e^{-j\omega})=e^{j\omega/2}/(2j\sin(\omega/2))$: the phase of a running sum is exactly that of an integrator advanced by half a sample, because it counts the current second in full. Thus the delayed queue has the phase of $\mu e^{-s\tau}/s$ with $\tau=41-0.5=40.5$ s for $0<\omega<\pi$. The digital PI uses $C(z)=k_p+k_i/(z-1)$, updating its integral after the output. Its phase differs slightly from the continuous PI's, but the three calculated phase margins agree within 0.01° here. These margins apply to the linear delay model, before rounding, saturation or immediate removals.
```check
same(30 + 1 + 10, 41)
rounds(sqrt(Rational(2, 12)), "0.41")
rounds(9*sqrt(Rational(2, 479)), "0.6")
rounds((9 - Rational(745, 100))/(9*sqrt(Rational(2, 479))), "2.7")
holds(Rational(745, 100) < 9)
w_ = symbols('w_', positive=True)
lhs_ = 1/(1 - exp(-I*w_))
rhs_ = exp(I*w_/2)/(2*I*sin(w_/2))
same(simplify((lhs_ - rhs_).rewrite(exp)), 0)
wt_ = Float("0.013344")
same(nsimplify(41 - Rational(1, 2)), Rational(81, 2))
near(arg(lhs_.subs(w_, wt_)), -pi/2 + wt_/2, 1e-12)
holds(Abs(1/(2*sin(wt_/2)) - 1/wt_) < 1e-4/wt_)
```
:::

## Designing for a phase margin and filtering the load {#pi}

[Module 6](module_06_EN.html) found that an integrating plant with delay $\tau$ under proportional control has the phase margin $\pi/2-\omega_c\tau$, where $\omega_c$ is the crossover frequency. A PI controller, $C(s)=k_p\big(1+1/(T_is)\big)$, adds integral action. In a stable linear loop it removes steady-state queue error after a step in the arrival rate, at the cost of a phase lag of $\arctan\!\big(1/(\omega_cT_i)\big)$:
$$
\begin{aligned}
\text{PM}&=\tfrac\pi2-\omega_c\tau-\arctan\tfrac1{\omega_cT_i},\\
1&=\mu k_p\sqrt{1+1/(\omega_cT_i)^2}\,\big/\,\omega_c .
\end{aligned}
$$
The second line says that $|L|=1$ at $\omega_c$. Put the zero a factor 4 below crossover, $T_i=4/\omega_c$, which costs $\arctan\frac14=14.04°$ (Exercise 12.3 shows why 4 is a good choice), and ask for a phase margin of 45°. Then $\omega_c\tau=90°-45°-14.04°=30.96°$, so $\omega_c=0.013344$ rad/s, $k_p=0.0012945$ replicas per request of queue error, $k_i=k_p/T_i=4.3184\times10^{-6}$ per request-second, and $T_i=299.8$ s.

The sampled-loop computation uses an explicit frequency grid from $10^{-4}$ to $\pi$ rad/s. The lower limit avoids the pole at zero and the upper limit is the Nyquist frequency for one-second samples. Doubling the number of intervals checks the resolution of the crossings found on this grid. A finite grid can still miss a narrow feature, so we also check the closed-loop poles.

For comparison, `loops.margins`, which handles the delay $e^{-s\tau}$ exactly, finds 45.00° for the continuous loop, and python-control's `stability_margins` finds 45.00° for the exact sampled loop of 41 samples, as does evaluating $L$ on the unit circle by hand; the gain margins are 2.811 and 2.815. The slowest closed-loop pole of the sampled loop has modulus 0.99519, a time constant of $-1/\ln0.99519=207$ s. That is what the delay allows. Module 4's PI ($k_p=0.0626$, $k_i=0.02$), designed with no delay, diverges here. Simulated as Modules 4 and 7 do, with the integral updated before the output, its largest closed-loop pole has modulus 0.6115 without delay, as there, and 1.085 with this service's 41 samples. The continuous model for that PI gives a delay margin of about 1.6 s (Exercise 12.2). The service has an effective delay of 40.5 s.

With such a small integral gain, the PI needs a large accumulated error to correct a sustained change in load. In the ideal continuous PI loop, when the arrivals step up by $\Delta\lambda$, the integral term must end up supplying $\Delta\lambda/\mu$ more replicas, and it gains $k_i$ for every request-second of queue error, so the queue error must integrate to $\Delta\lambda/(\mu k_i)$: for the step from 60 to 90 requests per second, 694,694 request-seconds. For PI alone, the simulated queue errors sum to 740,428 request-seconds over the 800 s after the step. The controller integrates a delayed measurement. With rounding, the command must reach 9.5 for a tenth replica to start. The queue still holds about 189 requests at the end. The arrivals are measured, though, and their rate can be used directly. A **feedforward** term adds $\hat\lambda/\mu$, the replicas that just keep up with the estimated rate, to the PI's output; the integral then has almost nothing to learn. Feedforward does not pass through the loop, so it changes none of the margins just computed.

Feeding the raw arrival rate forward makes the replica count fluctuate. Away from the initial transient and the step (samples 100–399 and 500–1,199), the standard deviation of the error about the mean rate is 3.94 requests per second, equivalent to 0.39 replicas. The compute block counts 504 changes of the replica count in 20 minutes of step traffic with raw arrivals as feedforward. A Kalman filter ([Module 10](module_10_EN.html)) estimates the rate instead, with the simplest model that fits: the rate is a random walk, $\lambda_{k+1}=\lambda_k+w_k$, seen through noise, $y_k=\lambda_k+v_k$, with variances $Q$ and $R$. Module 10 tuned this filter for the testbed with $Q=1$ and $R=20.25$, the noise variance at 90 requests per second. The scalar filter's steady-state gain depends only on the ratio $Q/R$, so keeping Module 10's ratio with the step test's $R=7.45$ gives $Q=0.368$ and Module 10's gain, 0.1989. The filtered rate's error has a standard deviation of 1.38 requests per second, about a third of the raw one; the replica count changes 120 times instead of 504.

::: example The PI's numbers and the filter's gain by hand
The design: $\omega_c=(\pi/4-\arctan\frac14)/40.5=0.013344$ rad/s; $k_p=\omega_c/(10\sqrt{17/16})=0.0012945$; $k_i=k_p\omega_c/4=4.3184\times10^{-6}$; $T_i=4/\omega_c=299.8$ s; and the margin, from the formula, is exactly 45°. The step of 30 requests per second needs the queue error to integrate to $30/(10k_i)=694{,}694$ request-seconds. The filter: for a scalar random walk the prior variance $p$ solves $p=p-p^2/(p+r)+q_w$, so $p^2=q_w(p+r)$ and $p=\big(q_w+\sqrt{q_w^2+4q_wr}\big)/2$. With $r=7.45$ and $q_w=7.45/20.25=0.368$, $p=1.850$ and the gain is $K=p/(p+r)=0.1989$; Module 10's $Q=1$ and $R=20.25$ give $p=5.028$ and the same gain, because scaling $q_w$ and $r$ together scales $p$ and leaves $K$ alone. python-control's `dlqe` returns $AK$, which here is $K$, since $A=1$ ([Module 10](module_10_EN.html) explains the two conventions).
```check
wc_ = (pi/4 - atan(Rational(1, 4)))/Rational(81, 2)
rounds(wc_, "0.013344")
kp_ = wc_/(10*sqrt(Rational(17, 16)))
ki_ = kp_*wc_/4
rounds(kp_, "0.0012945")
rounds(ki_, "4.3184e-6")
rounds(4/wc_, "299.8")
rounds(atan(Rational(1, 4))*180/pi, "14.04")
rounds(90 - 45 - atan(Rational(1, 4))*180/pi, "30.96")
same(simplify(pi/2 - wc_*Rational(81, 2) - atan(1/(wc_*4/wc_))), pi/4)
same(simplify(10*kp_*sqrt(1 + 1/(wc_*(4/wc_))**2)/wc_), 1)
rounds(30/(10*ki_), "694694")
rounds(-1/log(Float("0.99519")), "207")
r_ = Rational(745, 100)
qw_ = r_/Rational(2025, 100)
rounds(qw_, "0.368")
p_ = (qw_ + sqrt(qw_**2 + 4*qw_*r_))/2
same(simplify(p_**2 - qw_*(p_ + r_)), 0)
rounds(p_, "1.850")
rounds(p_/(p_ + r_), "0.1989")
p10_ = (1 + sqrt(1 + 4*Rational(2025, 100)))/2
rounds(p10_, "5.028")
same(simplify(p10_/(p10_ + Rational(2025, 100)) - p_/(p_ + r_)), 0)
rounds(Float("3.94")/10, "0.39")
rounds(Float("1.38")/Float("3.94"), "0.35")
```
:::

## MPC, and Kubernetes' rule on the same traffic {#compare}

The PI acts on a queue it sees 10 s late, through replicas that serve 31 s after it asks for them. A model can do better: the controller knows how many replicas are already starting, so it can **predict** the queue over the next 30 s and plan the capacity needed after that. That is the idea behind the Smith predictor (Smith, 1957, "Closer control of loops with dead time"), and it suits MPC. Every 5 s the controller estimates the current queue from the delayed measurement and the replicas ready since, predicts it 30 s ahead with the replicas starting and the filtered rate (never letting it go below zero), and then plans the replicas ready after the cold start with [Module 11](module_11_EN.html)'s `mpc_control`. For the subsequent optimisation the model ignores rounding and the zero floor on the queue. It has one state, $x=q-20$, and one input, $u=n-\hat\lambda/\mu$, and over a period of 5 s $x_{j+1}=x_j-50u_j$. With $Q=1$ and $R=2{,}500=50^2$ it is once more Module 9's golden-ratio regulator: $P=\varphi=1.618$, $K=-1/(50\varphi)=-0.012361$, pole $1/\varphi^2=0.382$ per period. The horizon is 12 periods, 60 s beyond the cold start, the terminal cost is $P$, and the bounds are the replica limits, $1-\hat\lambda/\mu\le u\le30-\hat\lambda/\mu$, so $R$ penalises departures from the estimated break-even replica count, while the budget is a hard limit.

One more thing the model must respect is the actuator. A lower request removes surplus replicas immediately, including ones still starting. A higher request adds serving capacity only after 31 s. Asking for 30 replicas now and 10 at the next decision would cancel the extra 20 before they ever served. The controller therefore takes the largest of the first replica counts proposed by its last seven plans and rounds it to the nearest integer. That holds each increase for at least 35 s, longer than the cold start. The hold must outlast the cold start, so a service whose replicas start more slowly needs a longer one. Without that hold the compute block's MPC changes the replica count 163, 130 and 197 times on the three traffic patterns instead of 35, 31 and 53, and its mean queues are 373, 355 and 331 instead of 55, 176 and 157.

The comparison runs each traffic pattern for 1,200 s with seed 0: a **step** from 60 to 90 requests per second at 400 s, a **spike** to 180 requests per second from 600 s to 660 s, and a **diurnal** swing of ±40% with a period of 600 s. The testbed uses `loops.HPA`, Module 7's simplified model of Kubernetes' rule with no `behavior` field set. Every 15 s it recommends $\lceil n_{\mathrm{ready}}\times\text{utilisation}/0.7\rceil$, or the current count if the ratio is within 0.1 of 1. It selects the largest recommendation from the last 300 s and caps the result at $\max(2\times\text{current},4)$. This allows immediate increases while delaying decreases. With one-second steps the utilisation reading is $\min(1,(\lambda_k+q_{k-1})/(\mu n_{\mathrm{ready},k}))$. This counts the backlog as well as new arrivals. The HPA combines a ten-second-old reading with the current ready count. The 100% utilisation cap is a modelling choice. Kubernetes computes aggregate usage as a percentage of aggregate requests (`GetResourceUtilizationRatio`). This may exceed 100% when CPU limits exceed requests. The testbed sets those limits equal to requests. Every run in this comparison starts with six ready replicas. "Changes" counts differences between successive rounded requests, excluding the initial decision at time zero. Replica-hours sum the rounded requested counts, including starting replicas, and divide by 3,600.

| Traffic and design | Queue mean / max | Replica-hours | Changes |
|---|---|---|---|
| Step: HPA | 0.9 / 59 | 3.87 | 1 |
| Step: PI | 636.8 / 2,349 | 2.73 | 15 |
| Step: PI + Kalman | 119.8 / 1,377 | 2.79 | 120 |
| Step: MPC | 55.3 / 1,252 | 2.99 | 35 |
| Spike: HPA | 250.5 / 4,826 | 4.96 | 4 |
| Spike: PI | 504.7 / 6,898 | 2.58 | 18 |
| Spike: PI + Kalman | 296.0 / 5,245 | 2.51 | 75 |
| Spike: MPC | 176.4 / 4,925 | 2.67 | 31 |
| Diurnal: HPA | 1.0 / 101 | 3.95 | 9 |
| Diurnal: PI | 349.7 / 1,731 | 2.55 | 8 |
| Diurnal: PI + Kalman | 155.6 / 706 | 2.19 | 53 |
| Diurnal: MPC | 157.3 / 730 | 2.58 | 53 |

**Where the HPA does well.** On the step and the diurnal swing its queue is almost empty, because its target of 70% utilisation keeps spare capacity: at time zero it requests 9 replicas, matching $\lceil60/7\rceil=9$ for the nominal load. Once ready, they can serve 90 requests per second, exactly the step's new rate. And it hardly ever changes its mind: 1, 4 and 9 changes, against 8 to 18 for the slow PI and 31 to 120 for the designs with feedforward or prediction. The tolerance band is a dead zone ([Module 7](module_07_EN.html)) wider than the 5% noise, and the stabilisation window lets the count fall only to the highest recommendation of the last five minutes, which reduces flapping on these runs.

**Where it does badly.** The spare capacity, and on the spike the window, cost 29%, 86% and 53% more replica-hours than the MPC. On the spike it also has a larger mean queue than MPC. Utilisation cannot exceed 100% here, so for $n$ ready replicas the utilisation rule proposes at most $\lceil n/0.7\rceil$ replicas however long the queue. That is a factor of $1/0.7\approx1.43$ **before** rounding up. A queue-length metric would avoid this particular saturation. The testbed multiplies the delayed utilisation ratio by the current **ready** count, so replicas still starting do not contribute to the next increase. It omits Kubernetes' separate checks for missing metrics and unready pods ([Module 7](module_07_EN.html)). The resulting requests were 13 replicas at 615 s, 19 at 660 s, 28 at 705 s, 45 s apart (Exercise 12.1). The third step was ready 76 s after the spike had ended. Then the window held 28 replicas until 1,035 s. The MPC, which sees the queue's size and not a capped ratio, asked for the cap of 30 at 615 s, five seconds after the surge reached its metrics, drained the backlog sooner (mean queue 176 against 250) and was back to a request for 6 replicas by 715 s.

**What no design escapes.** At the nominal operating point of 6 replicas, 60 arrivals per second use all capacity. Extra replicas requested in response to a surge can first serve 41 s after it starts. On the step the queue grows by about 30 per second for those 41 s, to about $20+30\times41=1{,}250$; the MPC reached 1,252, and on the spike 4,925 against $20+120\times41=4{,}940$ (the arrivals are noisy, so these are estimates rather than strict bounds). In this testbed, reducing the initial backlog requires capacity arranged in advance. The HPA maintains spare capacity by targeting 70% utilisation. If the load is predictable, an alternative is to start replicas on a forecast. By Little's law ([AI Module 10](../ai/module_10_EN.html#s12)), the MPC's mean queue of 55.3 requests on the step, at 79.9 requests per second, suggests a mean wait of 0.69 s. The corresponding HPA estimate is 0.011 s. These finite-run estimates ignore any waiting after the observation window.

**What the designs here add.** Identification found the delay that the PI must respect, and the margin design made a loop that is stable with it, where Module 4's diverges. The Kalman filter turned a feedforward that flapped 504 times into one that changes 120 times, and the feedforward cut the PI's mean queues by a factor of 1.7 to 5.3. The MPC's prediction over the cold start gave the lowest mean queues of the designs without spare capacity on the step and the spike, 55 and 176 against 120 and 296 for PI + Kalman, and about the same on the diurnal swing, 157 against 156. That tie belongs to this seed: on seeds 1 to 5 the MPC's mean queue is below PI + Kalman's on every traffic pattern, by 13% to 26% on the diurnal swing, the HPA's is again the lowest on the step and the diurnal swing, and the HPA uses 1.30 to 1.88 times the MPC's replica-hours. For this one-state model with only input bounds, the first move of each MPC plan agreed with the clipped LQR move to within $10^{-6}$ at all 720 decisions on seed 0. This comparison is before the hold and rounding. Here prediction and the hold account for the improvement. In Module 11's two-state cart, clipping overshot ten times as much as planning: what an optimiser adds depends on the model's states and constraints, not on the name.

::: example What the bounds say
For a design with 6 replicas and no foresight, the step's queue reaches about $20+30\times41=1{,}250$, and the MPC's 1,252 is within 0.2% of it; on the spike, $20+(180-60)\times41=4{,}940$ against 4,925. The HPA's 9 replicas at 60 requests per second, ceil(60/7), serve 90. Its replica-hours are 1.29, 1.86 and 1.53 times the MPC's on the three traffic patterns. Little's law gives approximate mean waits for these finite runs: $55.3/79.9=0.69$ s for the MPC on the step and $0.9/79.9=0.011$ s for the HPA.
```check
same(20 + 30*41, 1250)
holds(Rational(1252 - 1250, 1250) < Rational(2, 1000))
same(20 + (180 - 60)*41, 4940)
same(ceiling(Rational(60, 7)), 9)
same(9*10, 90)
rounds(Rational(387, 299), "1.29")
rounds(Rational(496, 267), "1.86")
rounds(Rational(395, 258), "1.53")
rounds((Rational(387, 299) - 1)*100, "29")
rounds((Rational(496, 267) - 1)*100, "86")
rounds((Rational(395, 258) - 1)*100, "53")
rounds(Rational(553, 799), "0.69")
rounds(Rational(9, 799), "0.011")
same(705 + 31 - 660, 76)
rounds(1/Float("0.7"), "1.43")
rounds(Float("636.8")/Float("119.8"), "5.3")
rounds(Float("504.7")/Float("296.0"), "1.7")
rounds(Float("349.7")/Float("155.6"), "2.2")
```
:::

::: compute An autoscaler identified, designed and compared with Kubernetes' rule
The first block copies from `loops.py` the frequency-response functions `tf_eval`, `freqresp` and `margins` of Module 6, Module 4's `PID`, Module 9's `dlqr`, Module 10's `KalmanFilter` and `kalman_gain`, Module 11's `mpc_matrices` and `mpc_control`, and the identification function `fit_arx` and the testbed `traffic`, `Service`, `simulate_service` and `HPA`. The second block adds this lesson's code, `PIScaler`, `MPCScaler` and a logging `HPA`. `PIScaler` uses `loops.PID`, which updates the integral after computing the output, so its controller is $k_p+k_i/(z-1)$, and the margins are computed for that; with $k_i$ near $4\times10^{-6}$, updating the integral first instead, as Modules 1, 4 and 7 do, also displays 45.00° when rounded to two decimal places. At higher precision the margins differ slightly. Solving the unit-circle crossover equation gives about 45.0034° with the integral updated afterwards and 44.9966° with it updated first. The block prints (1) the step test and the fitted delay; (2) the PI design and its margins three ways, and Module 4's PI on the same loop; (3) the Kalman filter's gain against python-control and its error on the step traffic; (4) the MPC's model after the cold start; (5) the comparison table; (6) what the table hides: the feedforward without the filter, the MPC without the hold, the HPA's steps on the spike and the PI's integrated error; and (7) the same comparison on seeds 1 to 5.
```python
import math
from dataclasses import dataclass, field

import numpy as np
import scipy.linalg as sla
import scipy.optimize as sopt
import control as ct


def tf_eval(num, den, s):
    """G(s) = num(s)/den(s) at a complex point or array of points."""
    return np.polyval(num, s) / np.polyval(den, s)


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


def dlqr(Ad, Bd, Q, R):
    """Discrete-time LQR: minimise the sum of x'Qx + u'Ru. Returns K, the Riccati solution and the
    closed-loop eigenvalues."""
    Ad, Bd, R = np.atleast_2d(Ad), np.atleast_2d(Bd), np.atleast_2d(R)
    X = sla.solve_discrete_are(Ad, Bd, Q, R)
    K = np.linalg.solve(R + Bd.T @ X @ Bd, Bd.T @ X @ Ad)
    return K, X, np.linalg.eigvals(Ad - Bd @ K)


class KalmanFilter:
    """x_{k+1} = A x_k + B u_k + w_k (cov Qn), y_k = C x_k + v_k (cov Rn).
    predict() forms the prior; update(y) the posterior with the filter gain K = P C'(C P C' + Rn)^-1."""

    def __init__(self, A, C, Qn, Rn, B=None, x0=None, P0=None):
        self.A, self.C = np.atleast_2d(A).astype(float), np.atleast_2d(C).astype(float)
        n = self.A.shape[0]
        self.B = np.zeros((n, 1)) if B is None else np.asarray(B, dtype=float).reshape(n, -1)
        self.Qn, self.Rn = np.atleast_2d(Qn).astype(float), np.atleast_2d(Rn).astype(float)
        self.x = np.zeros(n) if x0 is None else np.asarray(x0, dtype=float)
        self.P = np.eye(n) if P0 is None else np.asarray(P0, dtype=float)
        self.K = np.zeros((n, self.C.shape[0]))

    def predict(self, u=0.0):
        self.x = self.A @ self.x + self.B @ np.atleast_1d(u)
        self.P = self.A @ self.P @ self.A.T + self.Qn
        return self.x

    def update(self, y):
        S = self.C @ self.P @ self.C.T + self.Rn
        self.K = np.linalg.solve(S.T, (self.P @ self.C.T).T).T
        self.x = self.x + self.K @ (np.atleast_1d(y) - self.C @ self.x)
        I_KC = np.eye(len(self.x)) - self.K @ self.C
        self.P = I_KC @ self.P @ I_KC.T + self.K @ self.Rn @ self.K.T   # Joseph form reduces covariance roundoff errors
        return self.x


def kalman_gain(A, C, Qn, Rn):
    """Steady-state gains from the filter's Riccati equation (the dual of LQR): returns the filter gain K
    (used in x+ = x- + K(y - C x-)), the predictor gain L = A K (python-control's dlqe returns this one),
    and the prior covariance P."""
    A, C = np.atleast_2d(A), np.atleast_2d(C)
    P = sla.solve_discrete_are(A.T, C.T, np.atleast_2d(Qn), np.atleast_2d(Rn))
    K = P @ C.T @ np.linalg.inv(C @ P @ C.T + Rn)
    return K, A @ K, P


def mpc_matrices(Ad, Bd, N):
    """Condensed prediction over N steps: stacked states X = Sx x0 + Su U (x_1..x_N, inputs u_0..u_{N-1})."""
    Ad, Bd = np.atleast_2d(Ad), np.atleast_2d(Bd)
    n, m = Bd.shape
    Sx = np.vstack([np.linalg.matrix_power(Ad, k + 1) for k in range(N)])
    Su = np.zeros((N * n, N * m))
    for i in range(N):
        for j in range(i + 1):
            Su[i * n:(i + 1) * n, j * m:(j + 1) * m] = np.linalg.matrix_power(Ad, i - j) @ Bd
    return Sx, Su


def mpc_control(Ad, Bd, Q, R, N, x0, umin=-math.inf, umax=math.inf, Qf=None):
    """Model predictive control with input bounds: minimise sum_{k=1..N} x_k'Q x_k (Qf at k = N) plus
    sum_{k=0..N-1} u_k'R u_k over U, as a box-constrained quadratic programme solved by L-BFGS-B with its
    exact gradient. Returns the first input and the whole optimal sequence."""
    Ad, Bd = np.atleast_2d(Ad), np.atleast_2d(Bd)
    n, m = Bd.shape
    Sx, Su = mpc_matrices(Ad, Bd, N)
    Qbar = sla.block_diag(*([np.atleast_2d(Q)] * (N - 1) + [np.atleast_2d(Q if Qf is None else Qf)]))
    Rbar = sla.block_diag(*([np.atleast_2d(R)] * N))
    H = Su.T @ Qbar @ Su + Rbar
    f = Su.T @ Qbar @ Sx @ np.asarray(x0, dtype=float)

    def cost(U):
        return U @ H @ U + 2 * f @ U, 2 * (H @ U + f)

    U0 = np.clip(-np.linalg.solve(H, f), umin, umax)
    res = sopt.minimize(cost, U0, jac=True, method="L-BFGS-B", bounds=[(umin, umax)] * (N * m),
                        options={"ftol": 1e-15, "gtol": 1e-12, "maxiter": 10000})
    U = res.x.reshape(N, m)
    return U[0], U


def fit_arx(u, y, na, nb, nk=1):
    """Least-squares fit of y[k] = -a_1 y[k-1] - ... - a_na y[k-na] + b_1 u[k-nk] + ... + b_nb u[k-nk-nb+1].
    Returns a = [1, a_1, ..., a_na] and b = [b_1, ..., b_nb], the discrete transfer function
    z^-nk B(z^-1)/A(z^-1)."""
    u, y = np.asarray(u, dtype=float), np.asarray(y, dtype=float)
    start = max(na, nk + nb - 1)
    rows = [np.concatenate([-y[k - na:k][::-1], u[k - nk - nb + 1:k - nk + 1][::-1]]) for k in range(start, len(y))]
    theta, *_ = np.linalg.lstsq(np.array(rows), y[start:], rcond=None)
    return np.concatenate([[1.0], theta[:na]]), theta[na:]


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
```
```python
MU, Q_TARGET, STEPS = 10.0, 20.0, 1200
svc = Service(mu=MU, cold_start=30, metric_delay=10, nmin=1, nmax=30)

print("1. Identification: a step test from a backlog of 3,000, one more replica each minute, 3 to 10")
lam_id = traffic("step", 1440, seed=1)[:480]                 # the first third: 60 requests/s, 5% noise
test = simulate_service(svc, lam_id, lambda obs, k=iter(range(480)): 3 + next(k) // 60, n0=3, q0=3000.0)
q_log, n_log = np.round(test["queue"]), np.round(test["desired"])      # logs keep whole numbers
served = lam_id + np.concatenate([[3000.0], q_log[:-1]]) - q_log        # requests served in each second
print(f"   the queue never empties (lowest {q_log.min():,.0f}), so served = mu x ready replicas every second")
print("   delay (s)   b (requests/s per replica)   RMS residual")
fits = {}
for nk in range(1, 46):
    _, b = fit_arx(n_log, served, 0, 1, nk)
    fits[nk] = (b[0], np.sqrt(np.mean((served[nk:] - b[0] * n_log[:-nk]) ** 2)))
best = min(fits, key=lambda nk: fits[nk][1])
for nk in (1, 29, 30, best, 32, 33):
    print(f"   {nk:6d}      {fits[nk][0]:10.3f}                {fits[nk][1]:6.2f}")
u31 = n_log[:-best]
print(f"   best delay {best} s; the normal equation by hand, sum(u y)/sum(u^2) = {u31 @ served[best:] / (u31 @ u31):.3f}")
r_hat = np.var(lam_id)
print(f"   arrival noise variance: {r_hat:.2f} (requests/s)^2")

print("2. PI to a 45 degree phase margin: the loop is mu (kp + ki/(z - 1)) z^-41 / (1 - z^-1), about tau = 40.5 s")
tau, ratio = best + svc.metric_delay - 0.5, 4.0
wc = (math.pi / 4 - math.atan(1 / ratio)) / tau
KP = wc / (MU * math.sqrt(1 + 1 / ratio ** 2))
KI = KP * wc / ratio
print(f"   wc = {wc:.6f} rad/s, kp = {KP:.7f} replicas per request, ki = {KI:.4e} per request-second, Ti = {KP / KI:.1f} s")
m = margins([MU * KP, MU * KI], [1, 0, 0], delay=tau)
print(f"   continuous loop with the delay (loops.margins): phase margin {m['pm']:.2f} deg, gain margin {m['gm']:.3f}")


def sampled_loop(kp, ki, delay=best + svc.metric_delay - 1, integral_first=False):
    """Numerator and denominator, in powers of z, of mu C(z) z^-delay / (z - 1). loops.PID updates the integral
    after the output, C(z) = kp + ki/(z - 1); updated before it, as Lessons 1, 4 and 7 do, C(z) = kp + ki z/(z - 1)."""
    num = MU * np.array([kp + ki, -kp]) if integral_first else MU * np.array([kp, ki - kp])
    return num, np.polymul([1, -2, 1], [1] + [0] * delay)


num, den = sampled_loop(KP, KI)
# Fix a strictly increasing grid. At zero the loop has an integrator pole.
def sampled_margins(num, den, points=5001):
    omega = np.geomspace(1e-4, np.pi, points)  # one-second samples, Nyquist = pi rad/s
    response = ct.frd(ct.tf(num, den, dt=1), omega)
    return ct.stability_margins(response, method="frd")


gm, pm, sm, wpc, wgc, wms = sampled_margins(num, den)
# Check sensitivity to grid resolution for this loop.
np.testing.assert_allclose([gm, pm, wgc], np.array(sampled_margins(num, den, 10001))[[0, 1, 4]],
                           rtol=1e-6, atol=1e-9)
w = np.linspace(1e-4, 0.05, 50001)
z = np.exp(1j * w)
Lw = MU * (KP + KI / (z - 1)) * z ** -40 / (z - 1)
k = np.argmin(np.abs(np.abs(Lw) - 1))
print(f"   sampled loop (python-control): phase margin {pm:.2f} deg at {wgc:.5f} rad/s, gain margin {gm:.3f};"
      f" by hand on the unit circle {180 + np.degrees(np.angle(Lw[k])):.2f} deg")
print(f"   largest closed-loop |pole| of the sampled loop: {np.abs(np.roots(np.polyadd(den, num))).max():.5f}")
pm_first = sampled_margins(*sampled_loop(KP, KI, integral_first=True))[1]
print(f"   the same gains with the integral updated before the output: phase margin {pm_first:.2f} deg")
KP4 = 2 * 0.7 * math.sqrt(MU * 0.02) / MU                       # Module 4: 2 zeta wn / mu, zeta = 0.7
pole4 = [np.abs(np.roots(np.polyadd(d4, n4))).max()
         for n4, d4 in (sampled_loop(KP4, 0.02, delay=0, integral_first=True), sampled_loop(KP4, 0.02, integral_first=True))]
print(f"   Module 4's PI (kp {KP4:.4f}, ki 0.02, integral first): largest |pole| {pole4[0]:.4f} with no delay, {pole4[1]:.3f} with this one")

print("3. A Kalman filter for the arrival rate: a random walk seen through 5% noise")
QW = r_hat / 20.25                     # Module 10's ratio Q/R = 1/20.25, with R measured by the step test
print(f"   Q = {QW:.3f}, R = {r_hat:.2f}")
Kf, Lp, Pp = kalman_gain([[1.0]], [[1.0]], [[QW]], [[r_hat]])
Lc, _, _ = ct.dlqe([[1.0]], [[1.0]], [[1.0]], [[QW]], [[r_hat]])
print(f"   steady filter gain {Kf[0, 0]:.4f}; python-control's dlqe (predictor gain, A = 1) {np.asarray(Lc)[0, 0]:.4f}")
lam_step = traffic("step", STEPS, seed=0)
true_rate = np.where(np.arange(STEPS) < STEPS // 3, 60.0, 90.0)
kf = KalmanFilter([[1.0]], [[1.0]], QW, r_hat, x0=[60.0], P0=[[100.0]])
est = []
for y in lam_step:
    kf.predict()
    est.append(kf.update(y)[0])
calm = np.r_[100:400, 500:STEPS]
print(f"   error of the rate seen by a controller, step traffic away from the step: raw {np.std(lam_step[calm] - true_rate[calm]):.2f},"
      f" filtered {np.std(np.array(est)[calm] - true_rate[calm]):.2f} requests/s")


class PIScaler:
    """n = feedforward + kp e + ki sum(e), e = q - 20, from loops.PID with clamping at the replica limits.
    feedforward: None (a fixed 6 replicas), "raw" (arrivals / mu) or "kalman" (filtered arrivals / mu)."""

    def __init__(self, feedforward=None, n0=6.0):
        self.pid = PID(KP, KI, h=1.0, umin=svc.nmin, umax=svc.nmax, u0=n0)
        self.feedforward = feedforward
        self.kf = KalmanFilter([[1.0]], [[1.0]], QW, r_hat, x0=[60.0], P0=[[100.0]])

    def __call__(self, obs):
        if self.feedforward == "raw":
            self.pid.u0 = obs["arrivals"] / MU
        elif self.feedforward == "kalman":
            self.kf.predict()
            self.pid.u0 = self.kf.update(obs["arrivals"])[0] / MU
        return self.pid.update(obs["queue"], Q_TARGET)        # e = r - y = q - 20


class MPCScaler:
    """Every T seconds: estimate the queue now from the delayed measurement, predict it over the cold start
    (which no new request can change), then plan the replicas ready after it with mpc_control, within the
    replica limits. Each request is held while any plan of the last 7 decisions (35 s) still needs it."""

    def __init__(self, T=5, N=12, R=2500.0, n0=6, hold=7):
        self.T, self.N, self.R = T, N, R
        self.A, self.B = np.array([[1.0]]), np.array([[-T * MU]])   # x = q - 20, u = n - rate/mu
        self.K, self.P, _ = dlqr(self.A, self.B, [[1.0]], [[R]])
        self.kf = KalmanFilter([[1.0]], [[1.0]], QW, r_hat, x0=[60.0], P0=[[100.0]])
        self.pending = [n0] * (svc.cold_start + 1)    # a copy of the service's queue of starting replicas
        self.ready, self.plans, self.request = [], [float(n0)] * hold, n0
        self.t, self.decisions, self.as_clipped_lqr = 0, 0, 0

    def __call__(self, obs):
        self.kf.predict()
        rate = self.kf.update(obs["arrivals"])[0]
        self.ready.append(obs["ready"])
        if self.t % self.T == 0:
            n_bar, q = rate / MU, obs["queue"]
            for r in self.ready[max(1, len(self.ready) - svc.metric_delay):] + self.pending[1:]:
                q = max(0.0, q + rate - MU * r)               # up to now, then over the cold start
            x0, lo, hi = np.array([q - Q_TARGET]), svc.nmin - n_bar, svc.nmax - n_bar
            u, _ = mpc_control(self.A, self.B, [[1.0]], [[self.R]], self.N, x0, lo, hi, Qf=self.P)
            self.decisions += 1
            self.as_clipped_lqr += bool(abs(u[0] - np.clip(-self.K @ x0, lo, hi)[0]) < 1e-6)
            self.plans = self.plans[1:] + [float(u[0]) + n_bar]
            self.request = int(round(min(max(max(self.plans), svc.nmin), svc.nmax)))
        self.pending = self.pending[1:] + [self.request]
        self.pending = [min(p, self.request) for p in self.pending]
        self.t += 1
        return self.request


m_ = MPCScaler()
print(f"4. MPC model after the cold start, per 5 s: x[j+1] = x[j] - 50 u[j]; Q = 1, R = 2,500:"
      f" P = {m_.P[0, 0]:.6f}, K = {m_.K[0, 0]:.6f}, pole {1 + 50 * m_.K[0, 0]:.6f}")


def score(out):
    q, n = out["queue"], np.round(out["desired"])
    return q.mean(), q.max(), n.sum() / 3600, int(np.sum(np.diff(n) != 0))


class LoggedHPA(HPA):
    """Kubernetes' rule, keeping each sync's recommendation (before the stabilisation window)."""

    def __init__(self):
        super().__init__()
        self.log = []

    def __call__(self, obs):
        sync = self.t % self.sync == 0
        n = super().__call__(obs)
        if sync:
            self.log.append((self.t - 1, self.recs[-1][1]))
        return n


print("5. 1,200 s of each traffic, seed 0: queue mean / max (requests), replica-hours, changes of the replica count")
print("   mean arrivals:", ", ".join(f"{kind} {traffic(kind, STEPS, seed=0).mean():.1f}" for kind in ("step", "spike", "diurnal")),
      "requests/s")
designs = {"HPA": LoggedHPA, "PI": PIScaler, "PI + Kalman": lambda: PIScaler("kalman"), "MPC": MPCScaler}
extra = {"PI + raw arrivals": lambda: PIScaler("raw"), "MPC, requests not held": lambda: MPCScaler(hold=1)}
runs = {}
for kind in ("step", "spike", "diurnal"):
    lam = traffic(kind, STEPS, seed=0)
    for name, make in {**designs, **extra}.items():
        ctrl = make()
        runs[kind, name] = (simulate_service(svc, lam, ctrl), ctrl)
    for name in designs:
        qm, qx, rh, ch = score(runs[kind, name][0])
        print(f"   {kind:8s} {name:12s} {qm:7.1f} / {qx:5,.0f}   {rh:5.2f}   {ch:4d}")

print("6. Behind the table")
for name in extra:
    print(f"   {name}: changes", " / ".join(str(score(runs[kind, name][0])[3]) for kind in ("step", "spike", "diurnal")),
          "; mean queue", " / ".join(f"{score(runs[kind, name][0])[0]:.0f}" for kind in ("step", "spike", "diurnal")))
mpcs = [runs[kind, "MPC"][1] for kind in ("step", "spike", "diurnal")]
print(f"   MPC's first move was the clipped LQR move at {sum(c.as_clipped_lqr for c in mpcs)} of {sum(c.decisions for c in mpcs)} decisions;"
      f" its request reached the cap of 30 replicas in {sum(int((runs[kind, 'MPC'][0]['desired'] == 30).sum()) for kind in ('step', 'spike', 'diurnal'))} seconds"
      f" and never exceeded it")
n_hpa = np.round(runs["spike", "HPA"][0]["desired"])
print("   HPA on the spike (600 to 660 s): replicas", ", ".join(f"{int(n_hpa[t])} at {t} s" for t in np.nonzero(np.diff(n_hpa))[0] + 1))
log = runs["spike", "HPA"][1].log
print("   its recommendations from 600 s to 750 s:", ", ".join(f"{r} at {t}" for t, r in log if 600 <= t <= 750))
n_mpc = np.round(runs["spike", "MPC"][0]["desired"])
print("   MPC on the spike (600 to 800 s): replicas", ", ".join(f"{int(n_mpc[t])} at {t} s" for t in np.nonzero(np.diff(n_mpc))[0] + 1 if 600 <= t < 800))
pi_step = runs["step", "PI"][0]
print(f"   PI alone on the step: queue error summed from 400 s to the end {np.sum(pi_step['queue'][400:] - Q_TARGET):,.0f}"
      f" request-seconds; 30 / (mu ki) = {30 / (MU * KI):,.0f}")

print("7. Seeds 1 to 5: is the HPA's queue the lowest, is the MPC's below PI + Kalman's, and the HPA's replica-hours over the MPC's")
for kind in ("step", "spike", "diurnal"):
    rows = []
    for seed in range(1, 6):
        lam = traffic(kind, STEPS, seed=seed)
        s = {name: score(simulate_service(svc, lam, designs[name]())) for name in ("HPA", "PI + Kalman", "MPC")}
        rows.append((s["HPA"][0], s["PI + Kalman"][0], s["MPC"][0], s["HPA"][2] / s["MPC"][2]))
    rows = np.array(rows)
    cut = 100 * (1 - rows[:, 2] / rows[:, 1])
    print(f"   {kind:8s} HPA lowest in {int(np.sum(rows[:, 0] < rows[:, 1:3].min(axis=1)))} of 5; MPC below PI + Kalman in"
          f" {int(np.sum(cut > 0))} of 5, by {cut.min():.0f}% to {cut.max():.0f}%; HPA / MPC replica-hours {rows[:, 3].min():.2f} to {rows[:, 3].max():.2f}")
```
```output
1. Identification: a step test from a backlog of 3,000, one more replica each minute, 3 to 10
   the queue never empties (lowest 2,704), so served = mu x ready replicas every second
   delay (s)   b (requests/s per replica)   RMS residual
        1           9.352                  4.91
       29           9.950                  1.77
       30           9.975                  1.30
       31          10.000                  0.40
       32          10.021                  1.32
       33          10.043                  1.78
   best delay 31 s; the normal equation by hand, sum(u y)/sum(u^2) = 10.000
   arrival noise variance: 7.45 (requests/s)^2
2. PI to a 45 degree phase margin: the loop is mu (kp + ki/(z - 1)) z^-41 / (1 - z^-1), about tau = 40.5 s
   wc = 0.013344 rad/s, kp = 0.0012945 replicas per request, ki = 4.3184e-06 per request-second, Ti = 299.8 s
   continuous loop with the delay (loops.margins): phase margin 45.00 deg, gain margin 2.811
   sampled loop (python-control): phase margin 45.00 deg at 0.01332 rad/s, gain margin 2.815; by hand on the unit circle 45.00 deg
   largest closed-loop |pole| of the sampled loop: 0.99519
   the same gains with the integral updated before the output: phase margin 45.00 deg
   Module 4's PI (kp 0.0626, ki 0.02, integral first): largest |pole| 0.6115 with no delay, 1.085 with this one
3. A Kalman filter for the arrival rate: a random walk seen through 5% noise
   Q = 0.368, R = 7.45
   steady filter gain 0.1989; python-control's dlqe (predictor gain, A = 1) 0.1989
   error of the rate seen by a controller, step traffic away from the step: raw 3.94, filtered 1.38 requests/s
4. MPC model after the cold start, per 5 s: x[j+1] = x[j] - 50 u[j]; Q = 1, R = 2,500: P = 1.618034, K = -0.012361, pole 0.381966
5. 1,200 s of each traffic, seed 0: queue mean / max (requests), replica-hours, changes of the replica count
   mean arrivals: step 79.9, spike 65.9, diurnal 59.9 requests/s
   step     HPA              0.9 /    59    3.87      1
   step     PI             636.8 / 2,349    2.73     15
   step     PI + Kalman    119.8 / 1,377    2.79    120
   step     MPC             55.3 / 1,252    2.99     35
   spike    HPA            250.5 / 4,826    4.96      4
   spike    PI             504.7 / 6,898    2.58     18
   spike    PI + Kalman    296.0 / 5,245    2.51     75
   spike    MPC            176.4 / 4,925    2.67     31
   diurnal  HPA              1.0 /   101    3.95      9
   diurnal  PI             349.7 / 1,731    2.55      8
   diurnal  PI + Kalman    155.6 /   706    2.19     53
   diurnal  MPC            157.3 /   730    2.58     53
6. Behind the table
   PI + raw arrivals: changes 504 / 347 / 432 ; mean queue 236 / 417 / 206
   MPC, requests not held: changes 163 / 130 / 197 ; mean queue 373 / 355 / 331
   MPC's first move was the clipped LQR move at 720 of 720 decisions; its request reached the cap of 30 replicas in 65 seconds and never exceeded it
   HPA on the spike (600 to 660 s): replicas 13 at 615 s, 19 at 660 s, 28 at 705 s, 10 at 1035 s
   its recommendations from 600 s to 750 s: 8 at 600, 13 at 615, 13 at 630, 13 at 645, 19 at 660, 19 at 675, 19 at 690, 28 at 705, 28 at 720, 9 at 735, 8 at 750
   MPC on the spike (600 to 800 s): replicas 19 at 610 s, 30 at 615 s, 28 at 680 s, 18 at 685 s, 15 at 700 s, 9 at 705 s, 7 at 710 s, 6 at 715 s, 7 at 765 s
   PI alone on the step: queue error summed from 400 s to the end 740,428 request-seconds; 30 / (mu ki) = 694,694
7. Seeds 1 to 5: is the HPA's queue the lowest, is the MPC's below PI + Kalman's, and the HPA's replica-hours over the MPC's
   step     HPA lowest in 5 of 5; MPC below PI + Kalman in 5 of 5, by 55% to 62%; HPA / MPC replica-hours 1.30 to 1.43
   spike    HPA lowest in 0 of 5; MPC below PI + Kalman in 5 of 5, by 40% to 45%; HPA / MPC replica-hours 1.83 to 1.88
   diurnal  HPA lowest in 5 of 5; MPC below PI + Kalman in 5 of 5, by 13% to 26%; HPA / MPC replica-hours 1.63 to 1.71
```
:::

The step test finds the service rate and the dead time; the PI meets its 45° margin in the continuous model, in the sampled loop and on the unit circle, where Module 4's PI diverges; the filter's gain matches python-control and cuts the rate's error to a third. The table is the one above, and the lines after it show why the filter and the hold matter, how the HPA requests 13, then 19, then 28 replicas while the MPC requests 19 and reaches the cap of 30 five seconds later, and how much queue error the PI alone must accumulate to learn a step.

**The loop as a SysML v2 model.** A systems model can record the components, their interfaces and the design requirements alongside the simulation. Here is the loop in the textual notation of the site's [SysML v2 series](../sysml/index.html): parts for the service, the metrics pipeline and the autoscaler with its filter ([its Module 3](../sysml/SysMLv2_Module3_StructureModelling_EN.html)), the items that flow between their ports, the identified and designed numbers as attributes, two requirements ([its Module 5](../sysml/SysMLv2_Module5_Requirements_EN.html)) and an analysis that compares the supplied margin with the requirement ([its Module 7](../sysml/SysMLv2_Module7_Analysis_EN.html)). No SysML v2 tool runs here, so the model is not machine-checked; its numbers are the ones the compute block checked.

```text norun
// The capstone's autoscaling loop. Not machine-checked: no SysML v2 tool runs on this site.
package AutoscalerLoop {
    private import ISQ::*;
    private import SI::*;
    private import ScalarValues::*;

    // ── Items that flow around the loop ──────────────────────
    item def Load         { attribute rate : Real; }          // requests per second
    item def Metrics {
        attribute queueLength : Real;                          // requests waiting
        attribute arrivalRate : Real;                          // requests per second
    }
    item def ScaleCommand { attribute replicas : Integer; }

    port def MetricsPort { out item metrics : Metrics; }
    port def ScalePort   { in item command : ScaleCommand; }

    // ── The plant: a queue served by replicas that start slowly ─
    part def Service {
        attribute serviceRate : Real = 10.0;                   // per ready replica (identified)
        attribute coldStart   : ISQ::TimeValue = 30 [s];       // identified dead time: 31 s
        attribute minReplicas : Integer = 1;
        attribute maxReplicas : Integer = 30;
        in item arrivals : Load;
        port metricsOut : MetricsPort;
        port scaleIn    : ScalePort;
    }

    part def MetricsPipeline {
        attribute delay : ISQ::TimeValue = 10 [s];
        port fromService  : ~MetricsPort;
        port toController : MetricsPort;
    }

    // ── The controller: a Kalman filter for the rate, then PI ──
    part def RateFilter {                                      // random walk seen through noise
        attribute processNoise     : Real = 0.368;            // Module 10's ratio Q/R = 1/20.25
        attribute measurementNoise : Real = 7.45;              // from the step test
        attribute filterGain       : Real = 0.1989;
    }

    part def Autoscaler {
        attribute samplePeriod : ISQ::TimeValue = 1 [s];
        attribute queueTarget  : Real = 20.0;
        attribute kp : Real = 0.0012945;                       // replicas per request
        attribute ki : Real = 4.3184E-6;                       // replicas per request-second
        attribute requestedReplicas : Integer;
        part filter : RateFilter;
        port metricsIn : ~MetricsPort;
        port scaleOut  : ~ScalePort;
    }

    // ── The loop: service, metrics, autoscaler, service ─────
    part def ScalingLoop {
        attribute loopDelay   : ISQ::TimeValue = 40.5 [s];     // 31 + 10 samples, less half a sample
        attribute phaseMargin : Real;                          // degrees, from MarginAnalysis
        part service    : Service;
        part metrics    : MetricsPipeline;
        part autoscaler : Autoscaler;

        flow of Metrics from service.metricsOut.metrics to metrics.fromService.metrics;
        flow of Metrics from metrics.toController.metrics to autoscaler.metricsIn.metrics;
        flow of ScaleCommand from autoscaler.scaleOut.command to service.scaleIn.command;
    }

    // ── Requirements and the analysis that checks them ──────
    requirement def <'REQ-AS-001'> StabilityMarginReq {
        doc /* The loop shall keep a phase margin of at least 45 degrees
             at the identified loop delay. */
        subject loop : ScalingLoop;
        require constraint { loop.phaseMargin >= 45.0 }
    }

    requirement def <'REQ-AS-002'> ReplicaLimitReq {
        doc /* The autoscaler shall never request fewer replicas than the
             minimum or more than the maximum. */
        subject loop : ScalingLoop;
        require constraint {
            loop.autoscaler.requestedReplicas >= loop.service.minReplicas and
            loop.autoscaler.requestedReplicas <= loop.service.maxReplicas
        }
    }

    analysis def MarginAnalysis {
        subject loop : ScalingLoop;
        objective { require constraint { loop.phaseMargin >= 45.0 } }
        return pm : Real = loop.phaseMargin;
    }

    // ── The design as built ─────────────────────────────────
    part capstone : ScalingLoop {
        :>> phaseMargin = 45.0;                                // 45.00: formula, sampled loop, python-control
    }
    analysis marginCheck : MarginAnalysis { subject loop = capstone; }
    assert satisfy requirement : StabilityMarginReq by capstone;
    assert satisfy requirement : ReplicaLimitReq by capstone;
}
```

The model records what the design depends on, but it does not compute the margin: `phaseMargin` is entered from the compute block, and nothing in the model ties it to `loopDelay`. If the cold start or the metrics pipeline gets slower, recompute both `loopDelay` and the margin before claiming compliance with REQ-AS-001. A rounded display of 45.00° alone cannot establish that the margin is at least 45°. The MPC would replace the PI's two gains with its period, horizon, weights and bounds, and the replica limits would then be its constraints as well as a requirement.

## Elsewhere on this site {#elsewhere}

[Linear Algebra, Module 8](../linear-algebra/module_08_EN.html#least-squares) derives the least squares that identified the service. [Systems for AI, Module 3](../ai-systems/module_03_EN.html#queues) explains queues and backpressure, the plant of this lesson, and [AI Module 10](../ai/module_10_EN.html#s12) uses Little's law and latency targets to judge a serving system, as the comparison does. The [SysML v2 series](../sysml/index.html) teaches the notation of the model above. In this series, [Module 1](module_01_EN.html) posed the autoscaler puzzle and [Module 4](module_04_EN.html) solved it without delays; [Module 6](module_06_EN.html) derived the phase margin of an integrator with delay; [Module 7](module_07_EN.html) read Kubernetes' rule as a sampled controller with a dead zone; [Module 10](module_10_EN.html) built the Kalman filter, and [Module 11](module_11_EN.html) the MPC and its link to LQR.

## Exercises {#exercises}

:::: exercise Kubernetes' rule on a spike {#ex-12-1} ★
At 600 s the arrivals triple from 60 to 180 requests per second for 60 s, while the HPA runs 9 replicas with a target of 0.7. It sees utilisation 10 s late and syncs at multiples of 15 s; a replica serves 31 s after it is requested; utilisation is capped at 100%, and the testbed multiplies the measured ratio by the current ready replica count. (a) What does each sync recommend while utilisation reads 100%, and does the cap $\max(2\times\text{current},4)$ ever bind? (b) When is each step requested, and when is it ready? (c) How many replicas would hold the spike at the target, and when does the HPA have them? (d) Its last recommendation of 28 is made at 720 s, and a recommendation leaves the 300 s window only when it is strictly older than the window. When does it first scale down?
::: solution
(a) $\lceil9/0.7\rceil=13$, $\lceil13/0.7\rceil=19$ and $\lceil19/0.7\rceil=28$. The caps would be 18, 26 and 38, never reached: $1/0.7<2$. (b) The surge first shows in the metric at 610 s, so the sync at 615 s asks for 13, ready at 646 s. The syncs at 630 s and 645 s still see 9 ready replicas and ask for 13 again. By 660 s, 13 replicas are ready and the utilisation sampled at 650 s is still 100%, so the controller requests 19, ready at 691 s. At 705 s the reading from 695 s is again 100%, so it requests 28, ready at 736 s. The backlog keeps the measured utilisation at 100% through the sync at 720 s, even after the arrival rate has fallen. Here the first sync after each 31 s start-up occurs 14 s later, so the 10 s measurement delay still leaves a reading from after start-up. (c) $\lceil180/7\rceil=26$; the HPA has 28 at 736 s, 76 s after the spike ended. (d) At 1,020 s the recommendation made at 720 s is exactly 300 s old and stays in the window; at 1,035 s it is strictly older and leaves, so the HPA scales down at 1,035 s, as the compute block shows (`Before(cutoff)` in `horizontal.go`).
```check
same([ceiling(Rational(9*10, 7)), ceiling(Rational(13*10, 7)), ceiling(Rational(19*10, 7))], [13, 19, 28])
same([max(2*9, 4), max(2*13, 4), max(2*19, 4)], [18, 26, 38])
holds(Rational(10, 7) < 2)
same(600 + 10, 610)
same([615 + 31, 646 + 10, 660 + 31, 691 + 10, 705 + 31], [646, 656, 691, 701, 736])
same([660 - 615, 705 - 660], [45, 45])
same(ceiling(Rational(180, 7)), 26)
same(736 - 660, 76)
holds(not (720 < 1020 - 300) and (720 < 1035 - 300))
```
:::
::::

:::: exercise How much delay Module 4's PI can take {#ex-12-2} ★★
Module 4's PI for the queue has $k_p=2\zeta\omega_n/\mu=0.0626$, with $\zeta=0.7$ and $\omega_n=\sqrt{\mu k_i}$, and $k_i=0.02$, with $\mu=10$. Using the continuous-time approximation, find its crossover frequency and phase margin without delay. Compute the delay margin and compare it with this service's 40.5 s. By what factor does the crossover fall for the 45° design at 40.5 s with $\omega_cT_i=4$?
::: solution
$T_i=k_p/k_i=3.13$ s. The crossover solves $\mu k_p\sqrt{1+1/(\omega T_i)^2}/\omega=1$, which gives $\omega_c=0.690$ rad/s. The PI contributes a phase lag of $\arctan(1/(\omega_cT_i))=24.84°$, so the margin without delay is $90°-24.84°=65.16°$. A delay $\tau$ removes $\omega_c\tau$ radians at crossover, so the loop is stable while $\omega_c\tau<1.137$ rad, that is $\tau<1.648$ s. This service has 40.5 s, 25 times as much, and the compute block finds that the largest pole modulus of the sampled closed loop is 1.085, outside the unit circle. The 45° design crosses over at 0.013344 rad/s, 52 times lower: the price of the delay.
```check
wq_ = symbols('wq_', positive=True)
kp4_ = 2*Rational(7, 10)*sqrt(10*Rational(2, 100))/10
rounds(kp4_, "0.0626")
Ti4_ = kp4_/Rational(2, 100)
rounds(Ti4_, "3.13")
wc4_ = nsolve(10*kp4_*sqrt(1 + 1/(wq_*Ti4_)**2)/wq_ - 1, wq_, Float("0.7"))
rounds(wc4_, "0.690")
rounds(atan(1/(wc4_*Ti4_))*180/pi, "24.84")
pm4_ = pi/2 - atan(1/(wc4_*Ti4_))
rounds(pm4_*180/pi, "65.16")
rounds(pm4_, "1.137")
rounds(pm4_/wc4_, "1.648")
rounds(Rational(81, 2)/(pm4_/wc4_), "25")
rounds(wc4_/wc_, "52")
```
:::
::::

:::: exercise Why the PI zero is at a quarter of the crossover frequency {#ex-12-3} ★★★
Keep the 45° margin at $\tau=40.5$ s, but let the PI's zero move: write $x=\omega_cT_i$. Express $k_i$ as a function of $x$, find the $x$ that makes it largest, and say why a large $k_i$ is what an autoscaler wants. How much does the choice $x=4$ give up?
::: solution
The margin condition gives $\omega_c\tau=\pi/4-\arctan(1/x)$, which needs $x>1$, so $\omega_c(x)=(\pi/4-\arctan(1/x))/\tau$. The gain condition gives $k_p=\omega_c/(\mu\sqrt{1+1/x^2})$, and $k_i=k_p/T_i=k_p\omega_c/x$, so
$$
k_i(x)=\frac{\omega_c(x)^2}{\mu\sqrt{1+x^2}} .
$$
A small $x$ puts the zero close to crossover, where the PI's phase lag forces a low crossover frequency; a large $x$ allows a higher crossover but makes the integral weak beside the proportional term. Write $a=\pi/4-\arctan(1/x)$. Since $a'=1/(1+x^2)$, the derivative of $\ln k_i$ is $(2/a-x)/(1+x^2)$. The product $xa$ increases strictly from zero to infinity on $x>1$, so the derivative changes from positive to negative exactly once. Solving $xa=2$ gives $x^*=3.79$ and $k_i=4.3267\times10^{-6}$; at $x=4$, $k_i=4.3184\times10^{-6}$, 99.8% of the best. The integral gain is what matters because after a step $\Delta\lambda$ in the arrivals the queue error must integrate to $\Delta\lambda/(\mu k_i)$: 693,367 request-seconds for a step of 30 at the best $x$, against 694,694 at $x=4$. The rule of thumb is all but optimal for this loop, and no choice of $x$ escapes the delay: the PI alone remains slow, which is why the feedforward and the prediction were needed.
```check
xq_ = symbols('xq_', positive=True)
wcx_ = (pi/4 - atan(1/xq_))/Rational(81, 2)
kix_ = wcx_**2/(10*sqrt(1 + xq_**2))
same(simplify(kix_.subs(xq_, 4) - ki_), 0)
xs_ = nsolve(diff(kix_, xq_), xq_, 4)
rounds(xs_, "3.79")
rounds(kix_.subs(xq_, xs_), "4.3267e-6")
rounds(kix_.subs(xq_, 4)/kix_.subs(xq_, xs_)*100, "99.8")
holds(kix_.subs(xq_, 3) < kix_.subs(xq_, xs_) and kix_.subs(xq_, 5) < kix_.subs(xq_, xs_))
rounds(30/(10*kix_.subs(xq_, xs_)), "693367")
rounds(30/(10*ki_), "694694")
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why does Module 4's PI controller diverge on this service?
- [ ] Its integral term winds up at the replica limit
- [x] It crosses over at 0.69 rad/s, too fast for 40.5 s of loop delay: it tolerates only 1.6 s
- [ ] Its proportional gain is too small to drain a backlog
> A delay removes $\omega_c\tau$ radians of phase at crossover; our 45° design with $\omega_cT_i=4$ crosses over at 0.0133 rad/s instead.

? What reduces flapping in the testbed's HPA, and what limits its raw scale-up recommendation on a spike?
- [x] The tolerance band and the 300 s stabilisation window; utilisation capped at 100%, so each sync proposes at most the ready count divided by 0.7 and rounded up
- [ ] Its 15 s sync period; the cap of twice the current replicas
- [ ] Its target of 70%; the 10 s metric delay alone
> Starting from 9 replicas before the spike, it requested 13, 19 and 28 at 45 s intervals and held 28 until 1,035 s. The requested count changed only four times after the initial decision in 20 minutes.

? Why does the MPC request the largest count that any of its last seven plans needs?
- [ ] To keep its requests within the replica limits
- [ ] Because L-BFGS-B needs a feasible starting point
- [x] Because a lower request removes starting replicas at once, so a plan that tapers off would cancel replicas before they ever served
> Without the hold its replica count changed 163 times on the step traffic instead of 35, and its mean queue rose from 55 to 373.
```
