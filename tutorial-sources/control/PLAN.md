# Control Theory: plan

Draft for approval, 28 December 2026. Chinese title: 控制理论 (see Decision 4).

## Why this series

Control and systems theory (MSC 93) is the largest gap on the site that fits its readers. The maths it
needs is already taught: differential equations (Calculus, Module 13), eigenvalues (Linear Algebra,
Modules 9 and 10), least squares (Linear Algebra, Module 8), probability (Mathematical Foundations,
Modules 21 to 25), the Fourier view (Maths for AI, Module 16), matrix powers (Maths for AI, Module 17),
optimisation with constraints (Mathematical Foundations, Modules 19 and 20) and the Bellman equation
(Reinforcement Learning, Modules 2 and 3). No series puts them together into feedback: why a loop
corrects errors no model predicted, why the same loop can oscillate or diverge, and how to design one
that does neither.

Feedback is everywhere in the systems these readers build, usually designed by trial and error. An
autoscaler is a controller: Kubernetes' Horizontal Pod Autoscaler sets the replica count to the
ceiling of the usage ratio times the ready pods, inside a 0.1 tolerance band, every 15 s, with a
5-minute window before scaling down (read from `replica_calculator.go` and the controller's defaults
in the Kubernetes source). TCP congestion control, rate limiters, retry back-off, thermal throttling,
GPU power capping and learning-rate warm-up are loops too. Systems engineers meet control in every
SysML and MBSE model of a physical product. And machine-learning engineers meet it twice: as the
continuous-control setting of reinforcement learning (Recht, "A Tour of Reinforcement Learning: The View
from Continuous Control", arXiv 1806.09460), and inside state-space sequence models, where S4
discretises a continuous state-space system with the bilinear method and Mamba with a zero-order hold
(both read from the papers, arXiv 2111.00396 and 2312.00752), the two discretisations Lesson 7 derives.

## Who it is for

Software architects, systems engineers and ML engineers who want to design a feedback loop instead of
tuning one by hand, read a control design in a systems model, or see what RL's continuous control is
built on. They know Python and NumPy and have met derivatives, simple differential equations,
matrices and eigenvalues, at the level of Calculus Modules 1 to 13 and Linear Algebra Modules 1 to 9,
or Mathematical Foundations Modules 9 to 17. Complex numbers appear on the site only in Calculus,
Module 15 (Euler's formula and oscillations), so Lesson 3 teaches the part control needs and links there.

## Where it lives

`tutorial-sources/control` (id `control`), published to `docs/tutorials/control`, with a card on the
tutorials page after Linear Algebra. Same toolchain and short-lesson format as the other series, in
English and Chinese.

## What runs here, and how it was tested

Everything in control theory that the lessons check is deterministic linear algebra and simulation, so
it runs on a CPU in seconds. A probe on 28 December 2026 used NumPy 2.4.6 (installed), SciPy 1.17.1,
python-control 0.10.2 and SymPy 1.14.0 (installed) in a scratch environment, and compared each library
result with SciPy and with first principles:

1. **Step responses.** A second-order system's step response agreed three ways (python-control,
   `scipy.signal`, and the matrix exponential written out) to 3e-14. Its overshoot, 37.21% at damping
   ratio 0.3, matched the closed form $e^{-\pi\zeta/\sqrt{1-\zeta^2}}$, 37.23%, to the simulation grid.
2. **PI control.** The closed-loop poles of a PI controller on a first-order plant matched the roots of
   the characteristic polynomial worked by hand, and the steady-state error was zero to 1e-12.
3. **Stability margins.** For $L(s)=10/(s+1)^3$, python-control's gain margin, 0.8 at $\omega=\sqrt3$
   (so the loop is unstable), matched the hand calculation; for $2/(s+1)^3$ the phase margin, 67.598°,
   matched to 1e-6.
4. **Discretisation.** `c2d` with a zero-order hold matched the block matrix exponential exactly.
5. **LQR.** `lqr` matched SciPy's continuous Riccati solver exactly; `dlqr` matched SciPy's discrete
   solver exactly and the Riccati recursion run as value iteration (the dynamic-programming view
   that links to the RL series) to 2e-15.
6. **Pole placement.** `place` matched Ackermann's formula.
7. **Kalman filter.** A filter written in NumPy and run on simulated data converged to the steady-state
   gain, and its posterior variance (0.0456) agreed with the empirical error variance (0.0479) to 5%.
   python-control's `dlqe` returns the *predictor* gain, $A$ times the filter gain (0.2003 against
   0.1822 + 0.1 × 0.1809): a convention the lesson must spell out.
8. **A computing-systems loop.** A fluid model of a queue served by $n$ replicas, with an autoscaler
   that integrates the queue's error, oscillates forever: the queue integrates the arrival surplus,
   the controller integrates again, and the linearised loop's eigenvalues have modulus exactly 1.
   Adding a proportional term for damping ratio 0.7 settles at 9 replicas (90 requests/s over 10 per
   replica) with the queue at its target of 20. This is Lesson 1's opening puzzle and Lesson 4's fix.
9. **Constrained MPC with SciPy alone.** A 20-step horizon for a double integrator with $|u|\le1$,
   solved by `scipy.optimize.minimize` (L-BFGS-B with bounds), brought the position to 0.0000 with the
   input at its limit, 60 control steps in 1.6 s. No QP library is needed at lesson sizes.
10. **Symbolic transforms.** SymPy's Laplace transform of $e^{-2t}\sin3t$ is $3/((s+2)^2+9)$.

The whole probe, imports included, took 3.6 s. **Installing it here** (Decision 3): SciPy and
python-control are not installed system-wide. A dry run shows `pip install scipy==1.17.1
control==0.10.2` adds only those two packages (NumPy and matplotlib are present). But python-control
imports matplotlib, and matplotlib here imports Debian's Pillow 10.2.0, whose compiled module does not
load under Python 3.11; Pillow from PyPI must be installed beside them.

## Format

- Front matter, sections, examples with `check` blocks, three exercises (★, ★★, ★★★) with solutions, a
  three-question quiz and "Elsewhere on this site", as in the other short-lesson series.
- **Each idea twice.** Every library call (python-control, SciPy) is first computed by hand or in a few
  lines of NumPy and checked against the library, so readers learn the tool and what it computes.
- **Two threads of examples, side by side** (Decision 2). Computing systems: a service queue and its
  autoscaler, a rate limiter, TCP's additive-increase/multiplicative-decrease, a CPU's thermal loop.
  Physical systems: cruise control, a DC motor, an inverted pendulum on a cart (the CartPole of the RL
  series). Each lesson uses one of each where it helps.
- **One running project.** A small library, `loops.py`, grows lesson by lesson: plant models, a
  simulator, a discrete PID with anti-windup, margins, discretisation, pole placement, LQR, a Kalman
  filter and MPC, each with tests against python-control and SciPy. The download is that library.
- **Plots.** Code prints numbers; the three demonstrations show responses, Bode and Nyquist plots and
  filters interactively.
- **Sizes.** Every page checks well under 60 s; the probe ran everything above in under 4 s.

Notation: Åström and Murray's *Feedback Systems* (2nd edition, 2021) where conventions differ:
plant $P$, controller $C$, loop $L=PC$, sensitivity $S=1/(1+L)$, complementary sensitivity $T=L/(1+L)$;
state $x$, input $u$, output $y$, $\dot x=Ax+Bu$, $y=Cx+Du$; sampling period $h$.

## The lessons

### Part 1: Feedback and models

**1. Why feedback.** Open loop against closed loop: a thermostat, cruise control and an autoscaler.
Block diagrams. What feedback buys (disturbances rejected, sensitivity to the model reduced, an
unstable system made stable) and what it costs (it can oscillate or diverge). Simulating a loop in
discrete time in NumPy. The autoscaler that integrates its queue error and never settles, left as
the series' first puzzle. *Checked:* the open-loop error under a load step against the closed-loop
error, and the reduction in sensitivity $1/(1+L)$ at steady state.

**2. Dynamic models.** Differential and difference equations; state-space form; linearising a
nonlinear model about an operating point (pendulum, queue, thermal model) with a Taylor expansion and
checking where the linear model stops being true; first-order responses (time constant) and
second-order responses (natural frequency, damping ratio, overshoot, settling time). *Checked:* the
overshoot and peak-time formulas against simulation; the linearised pendulum against the nonlinear one
by angle.

**3. Transfer functions and poles.** The part of complex numbers control needs ($e^{j\omega t}$,
the $s$-plane). The Laplace transform by SymPy and by table; transfer functions; poles, zeros and
stability; the final-value theorem; block-diagram algebra; the Routh–Hurwitz test. *Checked:*
transforms by SymPy, poles against eigenvalues of the state matrix, final values against long
simulations.

**4. PID control.** What the proportional, integral and derivative terms each do; steady-state error
and system type; integral windup and anti-windup; derivative kick and filtering; tuning rules (Ziegler
and Nichols, and Skogestad's SIMC). The discrete PID as a software engineer writes it, with
saturation and a fixed sample time. The autoscaler fixed with a PI controller. *Checked:* closed-loop
poles against the characteristic polynomial; zero steady-state error with integral action; windup's
overshoot with and without clamping.

### Part 2: Analysis and design

**5. Frequency response.** A linear system's answer to a sinusoid; Bode plots by hand from poles and
zeros; bandwidth; the link to the Fourier transform and convolution (Maths for AI, Module 16).
*Checked:* magnitude and phase at chosen frequencies against `freqresp` and against a simulated
sinusoid's steady state.

**6. Stability margins and robustness.** The Nyquist criterion; gain and phase margins; the sensitivity
functions $S$ and $T$ and what each limits; Bode's sensitivity integral (the waterbed effect); time delay
and the phase it costs, which bounds how fast a loop with lagged metrics can be. For an integrating
plant with delay $\tau$, the phase margin is $\pi/2-\omega_c\tau$ radians. *Checked:* the margins of
$10/(s+1)^3$ and $2/(s+1)^3$ (see the probe); the largest stable gain for a given delay.

**7. Digital control.** Sampling and the zero-order hold; `c2d` derived as a matrix exponential; the
$z$-transform; stability inside the unit circle; aliasing and choosing the sampling period; the
bilinear (Tustin) method. Kubernetes' autoscaler read as a sampled controller: its tolerance band is a
dead zone and its downscale window a running maximum that delays scale-downs. A sidebar: S4 discretises with the bilinear method,
Mamba with a zero-order hold. *Checked:* `c2d` against the block exponential; discrete poles against
$e^{sh}$; the sample period at which a loop goes unstable.

**8. State feedback and observers.** Controllability and observability; pole placement (Ackermann's
formula and `place`); observers that estimate the state from outputs; the separation principle. The
inverted pendulum on a cart, balanced. *Checked:* `place` against Ackermann; closed-loop eigenvalues;
observer error decaying at the chosen rate.

### Part 3: Optimal control, estimation and constraints

**9. The linear quadratic regulator.** A quadratic cost; the Riccati equation derived by dynamic
programming, so the finite-horizon recursion is value iteration (Reinforcement Learning, Module 3);
choosing $Q$ and $R$; the cost-to-go as a Lyapunov function; the 60° phase margin continuous LQR
guarantees. LQR as the benchmark for learned controllers (Recht). *Checked:* `lqr` and `dlqr` against
SciPy's Riccati solvers and the recursion (see the probe); the guaranteed margin.

**10. The Kalman filter.** Estimating a state from noisy measurements as a Bayesian update of a
Gaussian (Mathematical Foundations, Modules 21 to 25); predict and correct; the steady-state gain and
its two conventions (filter and predictor); tuning the noise covariances; LQG, and Doyle's 1978
result that LQG has no guaranteed margins. Filtering a noisy arrival rate for the autoscaler.
*Checked:* the filter's converged gain against `dlqe` (with the predictor factor), its variance against
the empirical error.

**11. Model predictive control.** Optimise over a horizon, apply the first input, repeat; input and
state constraints (replica limits, scale-up rate, actuator saturation); MPC as a quadratic programme
solved with SciPy; when MPC reduces to LQR; the link to planning with a model (Reinforcement Learning,
Module 11). *Checked:* the unconstrained MPC gain against LQR as the horizon grows; constraints never
violated.

**12. Capstone: designing an autoscaler.** A service with a queue, a cold-start delay for new replicas
and metrics that arrive late. Identify a model from simulated traffic by least squares (Linear Algebra,
Module 8); design a PI controller to a phase margin; filter the noisy load with a Kalman filter; add MPC
for replica limits and cost; compare all of them with the Kubernetes rule on the same traffic, on
queue length, replicas used and oscillation. Optionally (Decision 5) the loop as a SysML v2 model.
*Checked:* every design's margins and closed-loop poles, and the comparison table on fixed, seeded
traffic.

## Demonstrations

Three interactive demonstrations, added to the shared `widgets.js` with tests in both languages, as for
the other series:

1. **`pid`** (Lessons 1, 4): a plant chosen from a list (first order, second order, integrator with
   delay, the queue), sliders for $K_p$, $K_i$, $K_d$, delay and actuator limit, an anti-windup switch;
   the step response, the control effort, overshoot, settling time and steady-state error, and the
   closed-loop poles.
2. **`margins`** (Lessons 5, 6, 7): a loop's Bode plot and Nyquist plot with gain, delay and sampling
   period sliders; gain and phase margins marked, and the closed-loop step response beside them.
3. **`kalman`** (Lesson 10): a moving target, noisy measurements, sliders for the two noise covariances;
   truth, measurements, estimate and its uncertainty band, with the gain as it converges.

## Series files

`course.json` (`pythonRequirements`: numpy, scipy, control, sympy), `src/en` and `src/zh` (lessons,
introduction, formulas, glossary, common mistakes), `project/loops.py` with `test_loops.py` and
`NOTES.md`.

## Links back

From Calculus, Module 13 (differential equations); Linear Algebra, Modules 8 and 9 (least squares,
eigenvalues); Maths for AI, Modules 16 and 17 (frequency view, matrix powers); Mathematical
Foundations, Module 20 (constraints and KKT, for MPC); Reinforcement Learning, Modules 3, 11 and 12
(value iteration and LQR, planning and MPC, the map of RL); Systems for AI, Module 3 (queues and
backpressure); AI Module 10 (serving and Little's law). The SysML and MBSE series are built by a
different toolchain; a link from their analysis and behaviour modules can follow if wanted.

## Checking and review

The repository checker runs every page in English and Chinese. Each part gets an independent review
against the sources and a rerun of every page before translation, as for the other series. The three
demonstrations get automated tests of every number they show, in both languages, and every built page
gets the browser tests (maths rendering, links, page errors, phone width).

## Risks

- **python-control's API moves.** Version 0.10 changed several return types (`step_info`, response
  objects). Pin 0.10.2 and test every call the lessons use in the library's tests.
- **Sources not reachable here.** Åström and Murray's book site is not on this environment's allowed
  hosts. The lessons cite it for conventions and derive every number they check; facts about real
  systems come from sources that are reachable (arXiv, and the Kubernetes and python-control source
  code).
- **Continuous and discrete time.** Classical control is taught in continuous time and implemented in
  discrete time. Lessons 1 to 6 keep both visible (every continuous design is also simulated as code);
  Lesson 7 makes the translation exact.
- **Complex numbers.** Only Calculus, Module 15 touches them; Lesson 3 must carry them without becoming a
  complex-analysis course.

## Out of scope

$H_\infty$ and $\mu$-synthesis (mentioned in Lesson 6 only); adaptive control; nonlinear control beyond
linearisation and Lyapunov functions (feedback linearisation, sliding mode, backstepping);
multivariable frequency-domain design; control of PDEs; hybrid-system verification (the Formal Methods
series covers invariants of state machines); PLCs and real-time hardware.

## Decisions for you

1. **Scope:** twelve lessons in three parts as above, or nine (Parts 1 and 2 plus the capstone, without
   LQR, the Kalman filter and MPC)?
2. **Emphasis:** computing systems and physical systems side by side, as drafted, or one of them only?
3. **Tools:** install SciPy 1.17.1 and python-control 0.10.2 system-wide, with Pillow from PyPI so that
   python-control's matplotlib import works; or NumPy and SymPy only, with Riccati solvers,
   discretisation and margins written by hand (more code, and readers never see the standard library)?
4. **Title:** "Control Theory" (控制理论), or "Feedback Control for Software and Systems"
   (软件与系统的反馈控制)?
5. **SysML v2:** include the capstone loop as a textual SysML v2 model (not machine-checked here), or
   leave modelling to the SysML and MBSE series?
6. **Alongside:** Chinese with each part, the three demonstrations, and the links back, as for the other
   series?

## Decisions (28 December 2026)

Approved as drafted:

1. **Scope:** twelve lessons in three parts.
2. **Emphasis:** computing systems and physical systems side by side.
3. **Tools:** SciPy 1.17.1 and python-control 0.10.2 installed system-wide, with Pillow from PyPI so that
   python-control's matplotlib import works.
4. **Title:** "Control Theory" (控制理论).
5. **SysML v2:** the capstone loop included as a textual SysML v2 model, marked as not machine-checked.
6. **Alongside:** Chinese with each part, the three demonstrations, and the links back.

## Changes made while writing

1. **Pillow.** python-control imports matplotlib at import time, and Debian's Pillow does not load under this
   Python, so Pillow from PyPI is installed beside it in `/usr/local` (`pip install --ignore-installed pillow`).
2. **The order of one line in a PI controller.** Updating the integral before or after computing the output
   is the same controller with k_p shifted by h·k_i, but at the autoscaler's 1 s sample period it decides
   whether the integral-only loop oscillates for ever (modulus 1) or slowly grows (1.0954). Lessons 1, 4 and 7
   simulate the incremental form; `loops.PID` updates after the output; Lesson 4 and Exercise 4.3 explain it.
3. **Library fixes found by the authors and reviewers:** a negative rise time for responses that never reach
   90%; `run_loop` with a constant reference; `margins` on loops with unstable open-loop poles (the balanced
   CartPole: 0.2362 and 62.96°, as python-control gives) and its wrapped phase margin; and Kubernetes' HPA
   storing raw recommendations before the scale-up cap, with the window's cutoff as `Before(cutoff)`.
4. **Kubernetes, read from its source.** The tolerance band is a dead zone and the five-minute window a running
   maximum that delays scale-downs, not a rate limit; only the scale-up cap limits the rate. Kubernetes caps
   no utilisation: the testbed's cap at 1 models a saturating CPU reading, and the lessons say so.
5. **Hold as a delay.** A zero-order hold acts roughly like a delay of h/2, within a degree of phase margin up
   to ω_gc h ≈ 0.5 on the three-lag loop, but the estimate is optimistic for an integrator (kh < π against
   the exact kh < 2), and the 15 s autoscaler bound comes from the exact sampled loop (k_p < 0.0133).
6. **Reviews.** Each part had an independent review against the sources and a rerun of every page: 4 errors
   and several gaps fixed in Part 1, 6 errors and 6 gaps in Part 2, 7 errors and 5 gaps in Part 3. The
   translators caught a few more slips in the English, fixed in both languages.
