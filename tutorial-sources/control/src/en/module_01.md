---
title: Why feedback
part: 1
minutes: 90
needs: Python and NumPy; derivatives and first-order differential equations ([Calculus, Module 13](../calculus/module_13_EN.html))
lead: See how feedback reduces the effects of disturbances and model errors, balances an unstable system and can itself become unstable. Simulate the loop in a few lines of NumPy.
goals:
  - Draw a loop as a block diagram, name its signals, and tell an open loop from a closed one
  - Derive the factor 1/(1 + L) by which feedback scales a disturbance’s steady effect. On a 2% grade, cruise control with a loop gain of 10 reduces the speed loss from 3.92 m/s to 0.356 m/s
  - Simulate a sampled loop in NumPy and find where feedback fails; sampled once a second, the same cruise control diverges above about 2,400.5 N per m/s, and an autoscaler that integrates its queue never settles
---

A cruise control holds a car at 25 m/s. Nobody tells it the grade of the road, the wind or the load in the boot; it measures the speed and pushes harder when the speed falls. An autoscaler does the same with a queue, and a processor with its own temperature. That is **feedback**: acting on what you measure, not only on what you planned. This lesson shows what feedback buys and what it costs. It draws loops as block diagrams, derives the one number that measures what a loop buys at steady state, the factor $1/(1+L)$, and checks it on cruise control and a CPU's thermal model. It holds the CartPole of reinforcement learning upright with two gains. Then it writes a loop as code, sampled in discrete time as software runs it, and finds two ways in which feedback goes wrong: too much gain, and an autoscaler that never settles, which the series leaves as its first puzzle.

## Open loop and closed loop {#loops}

The system you want to steer is the **plant**. For cruise control it is the car: its input $u$ is the engine's force in newtons and its output $y$ the speed in m/s. For a processor's thermal loop the input is the power it draws and the output its temperature; for an autoscaler, the input is the number of replicas and the output the length of the request queue. A **disturbance** $d$ is whatever else acts on the plant, which you do not choose: the grade of the road, the temperature of the room, the arrivals of requests. The output you want is the **reference** $r$, or setpoint.

The series' car (`cruise()` in the project's library) has mass $m=1{,}200$ kg, and its linear drag coefficient near cruising speed is $b=60$ N per m/s:
$$
m\,\dot v=u-b\,v+d .
$$
At constant speed the forces balance, so the speed settles at $(u+d)/b$, and it gets there with a **time constant** of $m/b=20$ s: after a change, 63% of the way in 20 s ([Calculus, Module 13](../calculus/module_13_EN.html#linear) solves this equation). These are illustrative values, like all the series' plants.

An **open-loop** controller computes the input from the reference and a model alone. To cruise at 25 m/s on the level the model says $u=b\,r=1{,}500$ N, so it applies 1,500 N and never looks at the speedometer. A **closed-loop** controller measures the output and acts on the **error** $e=r-y$. A home thermostat is the simplest closed loop: it switches the heating on below its setpoint and off above it. A processor reads its die temperature and lowers its clock as it nears its limit. Kubernetes' Horizontal Pod Autoscaler measures the pods' utilisation and sets the replica count to the ceiling of the ready replicas times the ratio of measured to target utilisation (`GetResourceReplicas` in `replica_calculator.go`, in Kubernetes' `pkg/controller/podautoscaler`); Lessons 7 and 12 read it as a controller.

A **block diagram** draws a loop. Each block is a system that turns the signal on its incoming arrow into the signal on its outgoing one; a circle adds its inputs, with the signs marked; a branch point copies a signal without changing it. The open loop is a chain:

```text norun
                d
                │
r ──►[ C ]──►(+)──►[ P ]──► y
```

The basic closed loop feeds the output back and subtracts it from the reference. We will add a separate feedforward path below.

```text norun
                    d
                    │
r ──►(+)─e─►[ C ]──►(+)──►[ P ]──┬──► y
      ▲ −                        │
      └──────────────────────────┘
```

Here $C$ is the controller and $P$ the plant, in the notation of Åström and Murray (2021), which the series follows. A real loop has a sensor in the return path, with its own errors; the next section counts what they cost.

At steady state each block is a number: the change in its output per unit change in its input. The car's steady-state gain is $P=1/b=1/60$ m/s per newton. Suppose the controller adds a **feedforward** term $r/P$, the input the model says the reference needs, to a proportional correction: $u=r/P+C\,(r-y)$. With $y=P(u+d)$, substituting gives $y=r+PC\,(r-y)+P\,d$, so $(1+PC)(y-r)=P\,d$:
$$
y-r=\frac{P\,d}{1+L},\qquad L=PC .
$$
With feedforward alone ($C=0$ in this equation), the disturbance moves the output by $P\,d$. Closing the loop divides that by $1+L$, where $L$ is the **loop gain**: the factor by which a change is multiplied on its way round the loop, through the controller and the plant and back. Here it is a number; [Module 3](module_03_EN.html#laplace) turns $P$, $C$ and $L$ into transfer functions, which carry a system's dynamics as well as its steady state.

::: example A hill, open and closed loop
The car cruises at $r=25$ m/s on 1,500 N. Using the small-angle approximation for a 2% grade, the opposing force is $m g\times0.02=1{,}200\times9.8\times0.02=235.2$ N. Open loop, the speed falls by $235.2/60=3.92$ m/s, to 21.08 m/s, over the car's 20 s time constant. A proportional controller $u=1{,}500+600\,(r-v)$ has $C=600$ N per m/s, so $L=600/60=10$, and the speed falls by only $3.92/11=0.356$ m/s; the controller settles at $1{,}500+600\times0.3564=1{,}713.8$ N. The closed loop is faster too: $m\dot v=1{,}500+600\,(r-v)-60\,v+d$ has time constant $1{,}200/660=1.82$ s, eleven times shorter than the car's own.
```check
mc_, bc_, rc_, kpc_ = 1200, 60, 25, 600
grade_ = mc_*Rational(98, 10)*Rational(2, 100)
rounds(grade_, "235.2")
same(bc_*rc_, 1500)
same(Rational(mc_, bc_), 20)
rounds(100*(1 - exp(-1)), "63")
rounds(grade_/bc_, "3.92")
rounds(rc_ - grade_/bc_, "21.08")
Lc_ = Rational(kpc_, bc_)
same(Lc_, 10)
drop_ = grade_/bc_/(1 + Lc_)
same(drop_, grade_/(bc_ + kpc_))
rounds(drop_, "0.356")
rounds(1500 + kpc_*drop_, "1713.8")
rounds(Rational(mc_, bc_ + kpc_), "1.82")
same(Rational(mc_, bc_)/Rational(mc_, bc_ + kpc_), 11)
```
:::

The compute block's part 1 simulates both loops, and python-control's steady-state gains agree: the speed falls by 3.9200 m/s open loop and 0.3564 m/s closed loop. An open-loop autoscaler fares worse than an open-loop car. Six replicas of 10 requests per second each serve 60 requests per second; if arrivals rise to 90, the queue grows by 30 requests every second, 1,800 in a minute, and never stops. A nonempty queue integrates the difference between arrivals and service. A sustained shortfall in capacity leaves no steady state.
```check
same(6*10, 60)
same(90 - 6*10, 30)
same(30*60, 1800)
```

## What feedback buys, and what it costs {#buys}

**Constant disturbances at steady state.** In this linear model, when the loop settles, feedback divides the open-loop effect of a constant disturbance by $1+L$. Examples include a steady headwind and a sustained rise in room temperature. The loop need never identify the disturbance. A controller with $L=10$ leaves roughly a tenth of its effect, and one with $L=100$ a hundredth. For a short burst, the response also depends on the loop dynamics.

**Feedback scales the effect of a small relative error in plant gain by $1/(1+L)$.** Feedforward alone is only as good as the model behind it. If the plant's gain is $P(1+\varepsilon)$ where the model says $P$, the open loop's output is off by the fraction $\varepsilon$. With feedback, the same substitution as before gives
$$
\frac{y-r}{r}=\frac{\varepsilon}{1+L_1},
$$
where $L_1=P(1+\varepsilon)C$ is the loop gain of the real plant. The general form is a derivative. Without feedforward, the closed loop's gain from $r$ to $y$ is $T=L/(1+L)$, and differentiating,
$$
\frac{dT}{T}=\frac{1}{1+L}\,\frac{dP}{P} .
$$
To first order, the relative change in $T$ is the relative change in the plant divided by $1+L$. This factor is the **sensitivity**, $S=1/(1+L)$, and $T$ is the **complementary sensitivity**; together $S+T=1$. Both names and symbols are Åström and Murray's, and Module 6 follows them across frequency.

::: example A dusty heatsink
The series' CPU (`thermal()`) has thermal resistance $R=0.3$ K/W and heat capacity 50 J/K: $50\,\dot T=P-T/R$, where $T$ is the temperature above ambient and $P$ the power, with time constant 15 s. To hold the die 45 K above ambient, the model asks for $45/0.3=150$ W. Dust raises $R$ by 20%, to 0.36 K/W. Open loop the die rises to $0.36\times150=54$ K, 9 K and 20% too hot. With feedback, $P=150+30\,(45-T)$ W, the dusty loop has $L_1=0.36\times30=10.8$, so the error is $20\%/11.8=1.69\%$, 0.763 K, and the controller settles at 127.1 W. At the design point $L=9$, so the first-order estimate, $S\times20\%=2\%$, is a little pessimistic.
```check
R0_, R1_, kt_ = Rational(3, 10), Rational(36, 100), 30
same(R0_*50, 15)
same(45/R0_, 150)
same(R1_*150, 54)
same(R1_/R0_ - 1, Rational(1, 5))
L1_ = R1_*kt_
rounds(L1_, "10.8")
rounds((R1_/R0_ - 1)/(1 + L1_)*100, "1.69")
rounds(45*(R1_/R0_ - 1)/(1 + L1_), "0.763")
T1_ = 45*(1 + (R1_/R0_ - 1)/(1 + L1_))
rounds(150 + kt_*(45 - T1_), "127.1")
same(R0_*kt_, 9)
same(Rational(1, 1 + 9)*20, 2)
# the formula from the steady state of the loop itself
Tss_ = symbols('T_ss')
same(solve(Eq(Tss_, R1_*(150 + kt_*(45 - Tss_))), Tss_)[0], T1_)
```
:::

**An unstable plant can be made stable.** Balance a pole on a cart. Gymnasium's CartPole-v1 (`cartpole.py` in its `classic_control` environments) uses a cart of 1.0 kg, a pole of 0.1 kg with half-length 0.5 m, and gravity 9.8 m/s². Near upright its equation for the angle $\theta$, with $\sin\theta\approx\theta$, $\cos\theta\approx1$ and a small term in $\dot\theta^2$ dropped, becomes $\ddot\theta=a_\theta\,\theta+b_\theta\,u$, where $u$ is the force on the cart; Module 2 derives it. Left alone, a small angle grows like $e^{\sqrt{a_\theta}\,t}$ until the pole falls. A force that pushes the cart towards the side the pole leans holds it up.

::: example Holding CartPole upright
With Gymnasium's parameters, $a_\theta=g/\big(l\,(4/3-m/(M+m))\big)=15.78$ s⁻² and $b_\theta=-1/\big((M+m)\,l\,(4/3-m/(M+m))\big)=-1.463$ rad/s² per newton, for cart mass $M$, pole mass $m$ and half-length $l$. Left alone, an angle grows like $e^{3.97t}$, doubling every $\ln2/3.97=0.175$ s. The feedback $u=30\,\theta+5\,\dot\theta$ (newtons, with $\theta$ in radians) gives
$$
\ddot\theta=-28.13\,\theta-7.32\,\dot\theta ,
$$
using $a_\theta+30b_\theta\approx-28.13$ and $5b_\theta\approx-7.32$, rounding only at the end. Both coefficients are negative: a spring and a damper pull the angle back to 0, like the damped spring of [Calculus, Module 13](../calculus/module_13_EN.html#second-order).
```check
g_, Mc_, mp_, lp_ = Rational(98, 10), 1, Rational(1, 10), Rational(1, 2)
den_ = lp_*(Rational(4, 3) - mp_/(Mc_ + mp_))
acp_ = g_/den_
bcp_ = -1/((Mc_ + mp_)*den_)
rounds(acp_, "15.78")
rounds(bcp_, "-1.463")
rounds(sqrt(acp_), "3.97")
rounds(log(2)/sqrt(acp_), "0.175")
rounds(acp_ + 30*bcp_, "-28.13")
rounds(5*bcp_, "-7.32")
holds(acp_ + 30*bcp_ < 0)
```
:::

Part 3 of the compute block runs Gymnasium's own Euler steps of 0.02 s from rest at 0.05 rad, the edge of its random starting range. Without a force the angle passes 12°, where Gymnasium ends an episode, at the 28th step, 0.56 s. With the feedback it stays below 0.001 rad from 1.12 s on, after swinging 0.0032 rad past upright, and the largest force it asks for is 1.50 N. Two caveats. Gymnasium's environment only applies $\pm10$ N, not any force a controller chooses. And the cart drifts at 0.128 m/s, so it would pass 2.4 m from the centre, where Gymnasium also ends an episode, after 933 steps, 18.66 s (longer than CartPole-v1's episodes of 500 steps, so a policy can earn the full return while drifting). Feedback on the angle alone does not hold the cart; Module 8 uses all four states.

**What feedback costs.** First, a sensor, and the loop believes it. A speedometer that reads 0.5 m/s high makes the cruise control drive too slowly by $T\times0.5=0.455$ m/s at $L=10$, where the open loop, which never looks, is unaffected: an additive sensor bias reaches the output multiplied by $-T$, and more gain only brings $T$ closer to 1 (Exercise 1.3). Second, effort: the controller answers every error with $C$ times as much input, so the grade cost 213.8 N more than the open loop applied, and a noisy measurement makes a noisy actuator. Third, and most important, dynamics. The same loop that corrects errors can oscillate or diverge: a gain too high for the loop's delays, or a controller that integrates, can turn a quiet plant into an unstable loop. The next section finds both. Module 6 measures how far a loop is from that edge.
```check
rounds(Rational(10, 11)*Rational(1, 2), "0.455")
rounds(kpc_*drop_, "213.8")
```

::: widget name=pid
The widget closes a loop around a plant you choose, sampled every 0.01 s with the series' PID controller, as this lesson's code samples its loops. With its defaults (the first-order plant $5\dot y+y=u$, $K_p=2$, $K_i=1$, $K_d=0$) the output overshoots by 11.54% and settles in 11.42 s. Set $K_i$ to 0, so that the controller is proportional, $u=K_pe$. The output now levels off at 2/3, so the settling readout, which measures against $r=1$, says "not settled by 30 s", and the absolute error at 30 s reads 0.333: the reference divided by $1+L$, with $L=K_p=2$. At $K_p=9$ it reads 0.100, and peak |u| rises from 2.000 to 9.000: the gain is paid for in effort. Tick "Load disturbance at 15 s", which subtracts 0.5 from the plant's input. Open loop the output would fall by 0.5; at $K_p=9$ this error grows to 0.150, a fall of $0.5/10$, and at $K_p=2$ to 0.500, a fall of $0.5/3$. Return to $K_p=2$ and $K_i=1$ with the load still on: the error is almost gone by 30 s (0.00332), and [Module 4](module_04_EN.html#terms) explains why. Last, untick "Load disturbance at 15 s" and choose the integrator, which is what a queue is, with $K_p=0$ and $K_i=1$: the autoscaler at the end of this lesson. The output overshoots by 115.19% and never settles. Does a smaller $K_i$ help?
:::

## A loop in discrete time {#discrete}

Software runs a loop at a fixed **sampling period** $h$: measure, decide, apply, wait. Between samples the plant moves on continuously, with the input held at its last value; this is a **zero-order hold**. Over one period the car's equation, with $u$ and $d$ constant, has the exact solution
$$
v_{k+1}=a\,v_k+b_h\,(u_k+d_k),\quad a=e^{-h/20},
$$
with $b_h=(1-a)/60$, where $v_k$ is the speed at time $kh$: the speed closes the fraction $1-a$ of the gap to its new steady value $(u+d)/60$. Unlike Euler's method ([Calculus, Module 13](../calculus/module_13_EN.html#euler)), this is not an approximation: it is what a held input does to this plant. Module 2 writes the same step for any linear plant, and the project's `LinearPlant` takes it with a matrix exponential. The loop itself is four lines:

```python norun
v = 25.0
for k in range(steps):
    y = v                          # 1. measure
    u = 1500 + 600 * (r - y)       # 2. decide
    v = a * v + b_h * (u + d[k])   # 3. apply u for h seconds
```

Subtract the operating point, $v=r$ and $u=1{,}500$, and the error $e_k=r-v_k$ obeys
$$
e_{k+1}=(a-b_h k_p)\,e_k-b_h d_k .
$$
For constant $d_k=d$ the equilibrium error is $e_*=-d/(60+k_p)$, since $(1-a)/b_h=60$. Subtract the equilibrium equation from the recurrence. Each period multiplies the **deviation** $e_k-e_*$ by $a-b_hk_p$. This deviation dies away exactly when $\lvert a-b_hk_p\rvert<1$. For $k_p\ge0$ that requires $k_p<(1+a)/b_h$. At the threshold a nonzero deviation reverses sign every sample without shrinking. Above it the oscillation grows.

::: example Sampling the cruise control
At $h=1$ s, $a=e^{-1/20}=0.951229$ and $b_h=(1-a)/60=8.1284\times10^{-4}$ m/s per newton, so the loop diverges above $k_p=(1+a)/b_h=2{,}400.5$ N per m/s. At $k_p=600$ the deviation from equilibrium is multiplied by $+0.4635$ each second; at 2,000 by $-0.6745$, so the error oscillates about and approaches $235.2/2{,}060=0.1142$ m/s on the grade; at 3,000 by $-1.4873$, and it grows without limit.
```check
ad_ = exp(-Rational(1, 20))
bd_ = (1 - ad_)/60
rounds(ad_, "0.951229")
rounds(bd_, "8.1284e-4")
rounds((1 + ad_)/bd_, "2400.5")
rounds(ad_ - bd_*600, "0.4635")
rounds(ad_ - bd_*2000, "-0.6745")
rounds(ad_ - bd_*3000, "-1.4873")
same(simplify((1 - ad_)/bd_), 60)
# the sampled loop's steady error, -b_h d/(1 - a + b_h kp), is the continuous one, -d/(60 + kp)
same(simplify(bd_*Rational(2352, 10)/(1 - ad_ + bd_*2000)), Rational(2352, 10)/2060)
rounds(Rational(2352, 10)/2060, "0.1142")
rounds(60*(1 + exp(-Rational(1, 200)))/(1 - exp(-Rational(1, 200))), "24000")
```
:::

The limit grows as $h$ shrinks: it is $60\,(1+a)/(1-a)$, about 24,000 N per m/s at $h=0.1$ s. Module 7 finds the sampling period at which a given loop goes unstable. The compute block simulates all of this.

::: compute A loop in NumPy: what it buys, where it fails
The first block is the part of the series' `loops.py` this lesson uses, copied with its names and docstrings: `as_ss` and `c2d_zoh` (the exact step of a linear plant over one period, which Module 7 derives), `step_metrics`, `PID`, `LinearPlant`, `run_loop`, the plants `cruise` and `thermal`, and Gymnasium's CartPole dynamics, `cartpole_f`. New on this page are `gym_step`, one Euler step as Gymnasium takes it, and `integral_autoscaler`, the fluid queue with an autoscaler that integrates its error. It adds each new reading of the queue to the integral before it sets the replicas; `PID` adds the error after computing its output, and at a sample period of 1 s that one-line difference would make this loop's swing grow ([Module 4](module_04_EN.html#software) explains it). The other blocks print (1) the cruise control on the grade, open and closed loop, with the loop written out by hand beside `run_loop`, and python-control's steady-state gains; (2) the dusty heatsink; (3) CartPole without and with feedback; (4) the cruise control sampled once a second, with python-control's `c2d` beside `c2d_zoh`; (5) the readouts the widget shows for the settings its prompt names; and (6) the autoscaler. The run takes about 2 seconds, most of it importing python-control.
```python
import math
from dataclasses import dataclass, field

import numpy as np
import scipy.linalg as sla
import control as ct

# ---- from loops.py: state space and step metrics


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


# ---- from loops.py: the PID controller, the plant and the loop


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


# ---- from loops.py: plant models


def cruise(m=1200.0, b=60.0):
    """Car speed with drag linearised about cruising speed: m dv/dt = u - b v + d (force u in newtons,
    speed v in m/s). Illustrative values: time constant m/b = 20 s. Returns A, B, C."""
    return np.array([[-b / m]]), np.array([[1 / m]]), np.array([[1.0]])


def thermal(R=0.3, Cth=50.0):
    """A CPU package's temperature above ambient, Cth dT/dt = P - T/R, with power P in watts, thermal
    resistance R in K/W and heat capacity Cth in J/K. Illustrative values: time constant R Cth = 15 s,
    steady rise 0.3 K per watt. Returns A, B, C."""
    return np.array([[-1 / (R * Cth)]]), np.array([[1 / Cth]]), np.array([[1.0]])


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


# ---- new in this lesson


def gym_step(x, u, p=CARTPOLE):
    """One step of Gymnasium's CartPole with its Euler integrator: every state moves on by tau times its
    derivative at the old state. (Gymnasium itself only applies u = +force or -force.)"""
    return x + p["tau"] * cartpole_f(x, u, p=p)


def integral_autoscaler(lam, ki=0.02, mu=10.0, target=20.0, q0=20.0, n0=6.0, h=1.0):
    """The fluid queue q' = lam - mu n (never below 0) under an autoscaler that integrates the queue's
    error, n' = ki (q - target), stepped every h seconds: the queue moves on with the replicas of the
    last step, then the autoscaler reads it. Returns the queue and the replicas after each step."""
    q, n = q0, n0
    Q, N = np.empty(len(lam)), np.empty(len(lam))
    for k, lk in enumerate(lam):
        q = max(0.0, q + h * (lk - mu * n))
        n = n + h * ki * (q - target)
        Q[k], N[k] = q, n
    return Q, N
```
```python
print("1. Cruise control at 25 m/s; a 2% grade (d = -235.2 N) from t = 10 s; h = 0.1 s")
A, B, C = cruise()
h, steps, r, u0, grade = 0.1, 3001, 25.0, 1500.0, -1200 * 9.8 * 0.02
d = np.where(np.arange(steps) * h >= 10, grade, 0.0)
a, b_h = math.exp(-h / 20), (1 - math.exp(-h / 20)) / 60    # the car over one period, by hand
v, by_hand = r, []
for k in range(steps):                                       # the loop, written out
    by_hand.append(v)                                        # 1. measure
    u = u0 + 600.0 * (r - v)                                 # 2. decide
    v = a * v + b_h * (u + d[k])                             # 3. apply u for h seconds
for label, kp in (("open loop, u = 1500 N", 0.0), ("closed loop, kp = 600", 600.0)):
    y, u = run_loop(LinearPlant(A, B, C, h, x0=[r]), PID(kp=kp, h=h, u0=u0), r, d=d, steps=steps)
    print(f"   {label:22s}: speed after 300 s {y[-1]:.4f} m/s, error {r - y[-1]:.4f} m/s, force {u[-1]:7.1f} N")
print(f"   the loop written out differs from run_loop by {np.max(np.abs(np.array(by_hand) - y)):.1e} m/s")
P = ct.ss(A, B, C, 0)
print(f"   python-control: speed per newton of disturbance {ct.dcgain(P):.6f} open loop, "
      f"{ct.dcgain(ct.feedback(P, 600.0)):.6f} closed loop")
print(f"      so the grade costs {-grade * ct.dcgain(P):.4f} and {-grade * ct.dcgain(ct.feedback(P, 600.0)):.4f} m/s; "
      f"T = {ct.dcgain(ct.feedback(600.0 * P, 1)):.6f}")
```
```output
1. Cruise control at 25 m/s; a 2% grade (d = -235.2 N) from t = 10 s; h = 0.1 s
   open loop, u = 1500 N : speed after 300 s 21.0800 m/s, error 3.9200 m/s, force  1500.0 N
   closed loop, kp = 600 : speed after 300 s 24.6436 m/s, error 0.3564 m/s, force  1713.8 N
   the loop written out differs from run_loop by 3.6e-15 m/s
   python-control: speed per newton of disturbance 0.016667 open loop, 0.001515 closed loop
      so the grade costs 3.9200 and 0.3564 m/s; T = 0.909091
```
```python
print("2. CPU 45 K above ambient: power planned for R = 0.3 K/W, actual R = 0.36 K/W")
h, steps, r = 0.1, 3001, 45.0
A, B, C = thermal(R=0.36)
for label, k in (("open loop, P = 150 W", 0.0), ("closed loop, k = 30 W/K", 30.0)):
    y, u = run_loop(LinearPlant(A, B, C, h, x0=[r]), PID(kp=k, h=h, u0=r / 0.3), r, steps=steps)
    print(f"   {label:23s}: rise {y[-1]:.3f} K, error {y[-1] - r:+.3f} K ({100 * (y[-1] / r - 1):+.2f}%), "
          f"power {u[-1]:.1f} W")

print("3. CartPole from rest at 0.05 rad, with Gymnasium's Euler steps of 0.02 s")
limit = 12 * 2 * math.pi / 360          # Gymnasium ends an episode beyond 12 degrees or 2.4 m
for label, policy in (("no force", lambda x: 0.0), ("u = 30 theta + 5 theta'", lambda x: 30 * x[2] + 5 * x[3])):
    x, states, forces = np.array([0.0, 0.0, 0.05, 0.0]), [], []
    while abs(x[2]) <= limit and abs(x[0]) <= 2.4:
        forces.append(policy(x))
        x = gym_step(x, forces[-1])
        states.append(x)
    states, k = np.array(states), len(states)
    if abs(x[2]) > limit:
        print(f"   {label}: the angle passes 12 degrees at step {k} ({k * 0.02:.2f} s)")
    else:
        last_out = np.nonzero(np.abs(states[:, 2]) >= 1e-3)[0][-1] + 1
        print(f"   {label}: the angle stays below 0.001 rad from {(last_out + 1) * 0.02:.2f} s, "
              f"after swinging {-states[:, 2].min():.4f} rad past upright; largest force {np.max(np.abs(forces)):.2f} N")
        print(f"      but the cart drifts at {x[1]:.4f} m/s and passes 2.4 m at step {k} ({k * 0.02:.2f} s)")
```
```output
2. CPU 45 K above ambient: power planned for R = 0.3 K/W, actual R = 0.36 K/W
   open loop, P = 150 W   : rise 54.000 K, error +9.000 K (+20.00%), power 150.0 W
   closed loop, k = 30 W/K: rise 45.763 K, error +0.763 K (+1.69%), power 127.1 W
3. CartPole from rest at 0.05 rad, with Gymnasium's Euler steps of 0.02 s
   no force: the angle passes 12 degrees at step 28 (0.56 s)
   u = 30 theta + 5 theta': the angle stays below 0.001 rad from 1.12 s, after swinging 0.0032 rad past upright; largest force 1.50 N
      but the cart drifts at 0.1277 m/s and passes 2.4 m at step 933 (18.66 s)
```
```python
print("4. The cruise control sampled once a second (h = 1 s): each second multiplies the error by a - b_h kp")
A, B, C = cruise()
(a,), (b_h,) = (M.ravel() for M in c2d_zoh(A, B, 1.0))
Pd = ct.c2d(ct.ss(A, B, C, 0), 1.0)
print(f"   a = {a:.6f}, b_h = {b_h:.4e} m/s per N (python-control's c2d: {Pd.A.item():.6f}, {Pd.B.item():.4e}); "
      f"diverges above kp = {(1 + a) / b_h:.1f}")
d = np.where(np.arange(61) >= 5, -1200 * 9.8 * 0.02, 0.0)
for kp in (600.0, 2000.0, 3000.0):
    y, _ = run_loop(LinearPlant(A, B, C, 1.0, x0=[25.0]), PID(kp=kp, h=1.0, u0=1500.0), 25.0, d=d, steps=61)
    print(f"   kp = {kp:4.0f}: a - b_h kp = {a - b_h * kp:+.4f}; speed error at 20 s {25 - y[20]:+.4f} m/s, "
          f"at 60 s {25 - y[60]:+.4g} m/s")

print("5. The pid widget (h = 0.01 s, 0 to 30 s, r = 1): first-order plant 5y' + y = u, and the integrator y' = u")
t = np.arange(3001) * 0.01
plants = {"first order": ([[-0.2]], [[0.2]], [[1.0]]), "integrator": ([[0.0]], [[1.0]], [[1.0]])}
for name, kp, ki, load in (("first order", 2, 1, False), ("first order", 2, 0, False), ("first order", 9, 0, False),
                           ("first order", 9, 0, True), ("first order", 2, 0, True), ("first order", 2, 1, True),
                           ("integrator", 0, 1, False), ("integrator", 0, 0.25, False)):
    d = np.where(t >= 15, -0.5, 0.0) if load else None
    y, u = run_loop(LinearPlant(*plants[name], h=0.01), PID(kp=kp, ki=ki, h=0.01, tf=0.1), 1.0, d=d, steps=3001)
    m = step_metrics(t, y, yss=1.0)
    settling = f"{m['settling']:5.2f} s" if m["settling"] < 30 else "not settled by 30 s"
    print(f"   {name}, Kp {kp}, Ki {ki}{', load' if load else ''}: overshoot {m['overshoot']:.2f}%, "
          f"settling {settling}, final error {abs(1 - y[-1]):#.3g}, peak |u| {np.max(np.abs(u)):#.4g}")

print("6. The autoscaler: 10 requests/s per replica; arrivals 60, then 90 requests/s from t = 10 s; target queue 20")
lam = np.where(np.arange(1, 601) <= 10, 60.0, 90.0)
Q, N = integral_autoscaler(lam)                   # Q[k], N[k]: at the end of second k + 1
kq, kn = int(np.argmax(Q)), int(np.argmax(N))
empty = np.nonzero(Q[:40] == 0)[0] + 1
print(f"   queue peaks at {Q[kq]:.1f} at t = {kq + 1} s; replicas peak at {N[kn]:.2f} at t = {kn + 1} s; "
      f"queue empty from t = {empty[0]} to {empty[-1]} s")
up = np.nonzero((Q[:-1] < 20) & (Q[1:] >= 20))[0]
for start, stop in ((60, 120), (540, 600)):
    print(f"   from {start} to {stop} s: queue {Q[start:stop].min():.2f} to {Q[start:stop].max():.2f}, "
          f"replicas {N[start:stop].min():.3f} to {N[start:stop].max():.3f}")
print(f"   after the first minute the queue rises through 20 every {np.mean(np.diff(up[up > 60])):.2f} s")
```
```output
4. The cruise control sampled once a second (h = 1 s): each second multiplies the error by a - b_h kp
   a = 0.951229, b_h = 8.1284e-04 m/s per N (python-control's c2d: 0.951229, 8.1284e-04); diverges above kp = 2400.5
   kp =  600: a - b_h kp = +0.4635; speed error at 20 s +0.3564 m/s, at 60 s +0.3564 m/s
   kp = 2000: a - b_h kp = -0.6745; speed error at 20 s +0.1145 m/s, at 60 s +0.1142 m/s
   kp = 3000: a - b_h kp = -1.4873; speed error at 20 s +29.7041 m/s, at 60 s +2.331e+08 m/s
5. The pid widget (h = 0.01 s, 0 to 30 s, r = 1): first-order plant 5y' + y = u, and the integrator y' = u
   first order, Kp 2, Ki 1: overshoot 11.54%, settling 11.42 s, final error 8.64e-05, peak |u| 2.072
   first order, Kp 2, Ki 0: overshoot 0.00%, settling not settled by 30 s, final error 0.333, peak |u| 2.000
   first order, Kp 9, Ki 0: overshoot 0.00%, settling not settled by 30 s, final error 0.100, peak |u| 9.000
   first order, Kp 9, Ki 0, load: overshoot 0.00%, settling not settled by 30 s, final error 0.150, peak |u| 9.000
   first order, Kp 2, Ki 0, load: overshoot 0.00%, settling not settled by 30 s, final error 0.500, peak |u| 2.000
   first order, Kp 2, Ki 1, load: overshoot 11.54%, settling 22.46 s, final error 0.00332, peak |u| 2.072
   integrator, Kp 0, Ki 1: overshoot 115.19%, settling not settled by 30 s, final error 0.178, peak |u| 1.161
   integrator, Kp 0, Ki 0.25: overshoot 102.38%, settling not settled by 30 s, final error 0.789, peak |u| 0.5180
6. The autoscaler: 10 requests/s per replica; arrivals 60, then 90 requests/s from t = 10 s; target queue 20
   queue peaks at 87.2 at t = 13 s; replicas peak at 12.01 at t = 16 s; queue empty from t = 18 to 25 s
   from 60 to 120 s: queue 0.11 to 39.85, replicas 8.111 to 9.890
   from 540 to 600 s: queue 0.04 to 39.94, replicas 8.107 to 9.892
   after the first minute the queue rises through 20 every 13.92 s
```
:::

The loop written out by hand and the library's `run_loop` agree to rounding, and both agree with python-control on the steady state: the grade costs 3.92 m/s open loop and 0.3564 m/s closed loop, a factor of 11. The dusty heatsink's error is 20% open loop and 1.69% closed loop. Feedback holds the pole up but lets the cart drift. Sampled once a second, the cruise control behaves as the factor $a-b_hk_p$ predicts: at 3,000 N per m/s the speed error is already 29.7 m/s after 20 s and hundreds of millions of m/s after a minute, a simulation of a loop that no longer means anything physical. The widget's readouts in part 5 are the numbers its prompt quotes.

**A puzzle.** The autoscaler in part 6 runs a service in which each replica serves $\mu=10$ requests per second. The queue grows by arrivals minus service, $\dot q=\lambda-\mu n$, and cannot go below 0; replicas can be fractional in this fluid model. The autoscaler aims for a queue of 20 and integrates its error, $\dot n=k_i\,(q-20)$ with $k_i=0.02$ replicas per second per queued request: it keeps adding replicas while the queue is long and removing them while it is short, and once a second it reads the queue and sets the replicas. Integrating the error is the standard way to remove a steady-state error, and at 90 requests per second this loop has only one steady state, the right one: 9 replicas, so that service matches arrivals, with the queue at 20, so that the integral stops. Arrivals step from 60 to 90 requests per second at $t=10$ s, with the loop at rest at 6 replicas. The queue peaks at 87.2 at 13 s; the replicas overshoot to 12.01 at 16 s, and the queue is empty from 18 s to 25 s. That first swing is cut short. The loop would drive the queue below 0 if it could; instead the queue sits empty while the replicas fall back to about 9, and the swing that is left starts from an empty queue, so its lowest point is 0. From then on the loop swings, the queue between 0 and 40 and the replicas between 8.1 and 9.9, rising through 20 every 13.9 s, and the swing is as wide after ten minutes as after one. It never settles. The widget's integrator also oscillates. Its amplitude grows slowly because the widget updates the integral after computing the output. Why does a loop made of nothing but a queue and an integrator oscillate for ever, and what would make it settle? [Module 4](module_04_EN.html#terms) answers both.
```check
mu_, ki_ = 10, Rational(2, 100)
same(Rational(90, mu_), 9)
same(mu_*9, 90)
```

## Elsewhere on this site {#elsewhere}

[Calculus, Module 13](../calculus/module_13_EN.html#linear) solves the first-order linear equations that model the car and the processor, [its Euler's method](../calculus/module_13_EN.html#euler) is the integrator Gymnasium's CartPole uses, and [its damped spring](../calculus/module_13_EN.html#second-order) is the closed loop that holds the pole. [Systems for AI, Module 3](../ai-systems/module_03_EN.html#queues) shows an unbounded queue growing when its producer outpaces its consumer, the open-loop autoscaler, and backpressure, a feedback loop between them. [AI, Module 10](../ai/module_10_EN.html#s12) measures the latency and throughput that an autoscaler is meant to protect. In this series, Module 2 builds the models every later lesson uses, including the linearised pendulum; [Module 3](module_03_EN.html#routh) turns the loop gain $L$ into a transfer function; [Module 4](module_04_EN.html#terms) answers the puzzle; Module 6 measures how far a loop is from instability; Module 7 makes sampling exact; and Module 8 balances the cart and the pole together.

## Exercises {#exercises}

:::: exercise A hot aisle {#ex-1-1} ★
The processor of the dusty-heatsink example, with its clean heatsink ($R=0.3$ K/W), is held at a die temperature of 70 °C in a room at 25 °C by $P=150+30\,(70-T_{\rm die})$ W, where the die temperature is the room's plus $R\,P$ at steady state. The room warms to 33 °C. (a) How hot would the die get with a fixed 150 W? (b) With the feedback? (c) At what power does the controller settle?
::: solution
(a) $33+0.3\times150=78$ °C: the whole 8 K rise reaches the die.

(b) The room's temperature adds to the output, a disturbance divided by $1+L$ like any other, and the loop gain is $L=0.3\times30=9$, so the die rises by $8/10=0.8$ K, to 70.8 °C. From the steady state directly: $T_{\rm die}=33+0.3\,\big(150+30\,(70-T_{\rm die})\big)$ gives $10\,T_{\rm die}=708$.

(c) $P=150+30\times(70-70.8)=126$ W: the controller takes 24 W off to make room for the warmer air.
```check
Td_ = symbols('T_d')
same(33 + Rational(3, 10)*150, 78)
same(Rational(3, 10)*30, 9)
same(solve(Eq(Td_, 33 + Rational(3, 10)*(150 + 30*(70 - Td_))), Td_)[0], Rational(708, 10))
same(70 + Rational(8, 10), Rational(708, 10))
same(150 + 30*(70 - Rational(708, 10)), 126)
```
:::
::::

:::: exercise How much gain a steep hill needs {#ex-1-2} ★★
The car's steady speed must stay within 0.5 m/s of 25 m/s on a 4% grade. (a) What is the smallest proportional gain $k_p$ that achieves it, and what loop gain is that? (b) Is the loop stable if it is sampled once a second? (c) For which sampling periods is the loop stable with that gain?
::: solution
(a) The grade pulls back with $1{,}200\times9.8\times0.04=470.4$ N, and the speed falls by $470.4/(60+k_p)$, which is at most 0.5 when $k_p\ge470.4/0.5-60=880.8$ N per m/s, a loop gain of $880.8/60=14.68$.

(b) At $h=1$ s the limit is 2,400.5 N per m/s, so yes: each second multiplies the deviation from equilibrium by $0.951229-8.1284\times10^{-4}\times880.8=0.2353$.

(c) With $a=e^{-h/20}$ and $b_h=(1-a)/60$, the limit $(1+a)/b_h=60\,(1+e^{-h/20})/(1-e^{-h/20})$ is $60\coth(h/40)$. It falls to 880.8 when $\coth(h/40)=14.68$, that is, $h=40\,\operatorname{artanh}(1/14.68)=2.729$ s. Thus $0<h<40\,\operatorname{artanh}(1/14.68)$ s. At the upper endpoint the multiplier equals $-1$, so the endpoint is excluded.
```check
dg_ = 1200*Rational(98, 10)*Rational(4, 100)
rounds(dg_, "470.4")
kpmin_ = dg_/Rational(1, 2) - 60
rounds(kpmin_, "880.8")
rounds(kpmin_/60, "14.68")
same(dg_/(60 + kpmin_), Rational(1, 2))
rounds(exp(-Rational(1, 20)) - (1 - exp(-Rational(1, 20)))/60*kpmin_, "0.2353")
hh_ = symbols('hh', positive=True)
same(simplify((60*(1 + exp(-hh_/20))/(1 - exp(-hh_/20))).rewrite(exp) - (60*coth(hh_/40)).rewrite(exp)), 0)
hmax_ = 40*atanh(60/kpmin_)
rounds(hmax_, "2.729")
rounds(60*coth(hmax_/40), "880.8")
```
:::
::::

:::: exercise Feedback trusts its sensor {#ex-1-3} ★★★
The car's speedometer reads $\beta=0.5$ m/s high. (a) Find the steady speed error open loop and with $u=1{,}500+600\,(r-v_{\rm measured})$. (b) Show that, for a proportional loop with feedforward, the steady output deviation $y-r$ is $S\,P\,d-T\beta$, so that a disturbance's effect is multiplied by $S$ and the sensor's error by $-T$, with $S+T=1$. (c) On the 2% grade, with the bias of either sign, what is the worst steady error at $L=10$, and what does it approach as the gain grows?
::: solution
(a) On level ground the open loop ignores the speedometer, so the bias causes no speed error. In closed loop $v=25+10(25-v-\beta)$, hence $v=25-T\beta$ with $T=10/11$. The car runs about 0.455 m/s too slowly. The measured speed is $25+(1-T)\beta\approx25.045$ m/s, still slightly above the setpoint.

(b) With $y_{\rm measured}=y+\beta$, $u=r/P+C\,(r-y-\beta)$ and $y=P(u+d)$:
$$
\begin{aligned}
y&=r+L\,(r-y)-L\beta+P\,d,\\
y-r&=\frac{P\,d}{1+L}-\frac{L}{1+L}\,\beta .
\end{aligned}
$$
The first term is $S\,P\,d$, the second $-T\beta$, and $S+T=(1+L)/(1+L)=1$.

(c) The worst case adds the magnitudes: $(3.92+0.5L)/(1+L)$, which is $8.92/11=0.811$ m/s at $L=10$. It falls as $L$ grows, since $3.92>0.5$, but only towards 0.5 m/s, the sensor's own error: no gain makes the loop better than its sensor. To do better, measure better.
```check
y_, r_, Pg_, Cg_, d_, be_ = symbols('y_ r_ P_g C_g d_ beta_')
sol_ = solve(Eq(y_, Pg_*(r_/Pg_ + Cg_*(r_ - y_ - be_) + d_)), y_)[0]
Lg_ = Pg_*Cg_
same(simplify(sol_ - r_ - (Pg_*d_/(1 + Lg_) - Lg_/(1 + Lg_)*be_)), 0)
same(simplify(1/(1 + Lg_) + Lg_/(1 + Lg_)), 1)
rounds(Rational(10, 11)*Rational(1, 2), "0.455")
rounds((Rational(392, 100) + Rational(1, 2)*10)/11, "0.811")
same(Rational(392, 100) + 5, Rational(892, 100))
Ls_ = symbols('L_s', positive=True)
holds(diff((Rational(392, 100) + Rational(1, 2)*Ls_)/(1 + Ls_), Ls_).subs(Ls_, 10) < 0)
same(limit((Rational(392, 100) + Rational(1, 2)*Ls_)/(1 + Ls_), Ls_, oo), Rational(1, 2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? A loop has gain $L=4$ at steady state. A disturbance that would move the output by 2.5 K in open loop moves it by how much with the loop closed?
- [x] 0.5 K
- [ ] 0.625 K
- [ ] 2 K
> Closing the loop divides the effect by $1+L=5$. 2 K would be the effect multiplied by $T=L/(1+L)$, the magnitude factor for a sensor bias here.

? The cruise control is sampled once a second with $k_p=3{,}000$ N per m/s. What happens after a disturbance?
- [ ] It settles faster than at 600 N per m/s, with a smaller error
- [x] It diverges because each second multiplies the deviation from equilibrium by about −1.49
- [ ] It settles, but oscillates on the way
> The limit at $h=1$ s is $(1+a)/b_h=2{,}400.5$ N per m/s. In continuous time no limit exists; sampling creates one.

? Which steady error persists as the proportional gain grows arbitrarily large in this continuous-time negative-feedback loop?
- [ ] A disturbance it was not told about
- [ ] An error of 20% in the plant's gain
- [x] An error in its own sensor
> An additive sensor bias reaches the output multiplied by $-T=-L/(1+L)$, which approaches $-1$ as the gain grows.
```
