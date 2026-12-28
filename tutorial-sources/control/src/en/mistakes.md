---
title: Common mistakes
lead: Diagnose the errors that most often derail a design or an experiment.
---

## Feedback and models {#part1}

- **Plan an integrating plant open loop.** A queue adds up every error in the plan: six replicas for 90 requests per second leave the queue growing by 30 requests every second, without limit. See [Module 1](module_01_EN.html#loops).
- **Raise the gain because the steady-state formula rewards it.** The steady error $\lvert d\rvert/(60+k_p)$ keeps falling with $k_p$, but the cruise control sampled once a second diverges above 2,400.5 N per m/s; check the sampled loop's factor $a-b_hk_p$, not only its steady state. See [Module 1](module_01_EN.html#discrete).
- **Expect feedback to correct its own sensor.** A speedometer 0.5 m/s high makes the closed loop 0.455 m/s too slow at $L=10$, and more gain only brings the error closer to the full 0.5 m/s: $T$ approaches 1. See [Module 1](module_01_EN.html#buys).
- **Assume integral action guarantees settling.** The autoscaler that integrates its queue's error has one steady state, the right one, and never reaches it: once the empty queue has cut its first swing short, the queue swings between 0 and 40 every 13.9 s for ever. See [Module 1](module_01_EN.html#discrete).
- **Step a model with Euler's method at a period near its time constant.** For the processor ($\tau=15$ s) an Euler step of 20 s predicts 40 K after one step for a final rise of 30 K, and steps longer than 30 s diverge, though the processor is stable; the exact step is stable for every period. See [Module 2](module_02_EN.html#state-space).
- **Trust a linear model far from its operating point.** CartPole's linear model is within 1% in acceleration at 12° but overstates the force's effect by 18% at 30°; a queue's linearised waiting time is 11% short at 6 replicas instead of 9, where the true slope is 2.25 times larger. See [Module 2](module_02_EN.html#linearise).
- **Read $4/(\zeta\omega_n)$ as a bound.** At $\zeta=0.7$ and $\omega_n=2$ rad/s it says 2.86 s, but the response settles at 2.99 s; the envelope's $\ln\big(50/\sqrt{1-\zeta^2}\big)/(\zeta\omega_n)=3.03$ s is the bound. See [Module 2](module_02_EN.html#responses).
- **Read a final value off $\lim_{s\to0}sY(s)$ without checking the poles.** For the integral-only autoscaler the limit is 0, yet the queue swings by $\pm67.08$ for ever, because its poles, $\pm0.4472j$, lie on the imaginary axis; for $1/(s-1)$ the limit is $-1$ for a response that reaches 22,025 by $t=10$ s. See [Module 3](module_03_EN.html#laplace).
- **Judge a model's stability from a transfer function in which factors cancelled.** CartPole's force-to-angle transfer function, $-1.463/(s^2-15.78)$, has lost the cart's two eigenvalues at 0; check the eigenvalues of $A$ when you have it. See [Module 3](module_03_EN.html#laplace).
- **Take positive coefficients as proof of stability beyond degree two.** $s^3+3s^2+3s+11$, the loop $10/(s+1)^3$ closed, has every coefficient positive and two poles at $0.0772\pm1.8658j$: the cubic's condition $a_1a_2>a_0a_3$ fails, since $9<11$. See [Module 3](module_03_EN.html#routh).
- **Let the integral run while the actuator saturates.** The PI cruise controller, limited to 1,000 N for a 5 m/s step, overshoots by 55.26% and settles after 23.30 s; with clamping, 3.02% and 12.60 s. See [Module 4](module_04_EN.html#software).
- **Put the derivative on the error.** A unit step in the reference with $k_d=2.177$ at $h=0.01$ s makes a first output of 222.46 instead of 4.80; on the measurement, the derivative answers disturbances exactly as before. See [Module 4](module_04_EN.html#software).
- **Read a PI loop's overshoot from its damping ratio alone.** The cruise PI with closed-loop poles at $\zeta=0.7$ overshoots by 18.19%, not 4.60%, because of its zero at $-k_i/k_p=-0.3846$. See [Module 4](module_04_EN.html#terms).
- **Ignore when the integral is updated at a coarse sample period.** At $h=1$ s the integral-only autoscaler's eigenvalues have modulus 1 in incremental form and 1.0954, a growing swing, with `PID`'s update after the output; the incremental form with $k_p$ is `PID` with $k_p+hk_i$. See [Module 4](module_04_EN.html#software).
- **Take Ziegler–Nichols gains as a finished design.** On $1/(s+1)^3$ they overshoot by 52.91% (PID) and 56.60% (PI), where SIMC's PI overshoots by 5.56%. See [Module 4](module_04_EN.html#tuning).
