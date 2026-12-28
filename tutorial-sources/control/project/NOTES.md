# Control Theory: notes on the control library

## Files

- `loops.py`: the library. NumPy and SciPy only, so each lesson can show what python-control computes.
- `test_loops.py`: 36 checks against python-control 0.10.2, SciPy 1.17.1 and closed forms; runs in under
  a second (`python3 -s test_loops.py`).

## Versions

NumPy 2.4.6, SciPy 1.17.1, python-control 0.10.2 (no slycot), SymPy 1.14.0, Python 3.11, installed
system-wide on 28 December 2026. python-control imports matplotlib at import time, and matplotlib imports
Pillow; Debian's Pillow 10.2.0 does not load under this Python 3.11, so Pillow 13.0.0 from PyPI is installed
in `/usr/local` beside it (`pip install --ignore-installed pillow`). Importing python-control takes about a
second.

## What is in the library

| Area | Functions |
|---|---|
| State space, simulation | `as_ss`, `c2d_zoh`, `c2d_tustin`, `lsim`, `step_response`, `LinearPlant`, `NonlinearPlant` (RK4), `run_loop` |
| Step metrics | `step_metrics` (10–90% rise, overshoot, peak time, 2% settling, as `control.step_info`), `second_order` (closed forms) |
| Transfer functions | `tf_eval`, `tf_series`, `tf_feedback`, `poles`, `dcgain`, `routh_table` |
| PID | `PID` (discrete, clamping anti-windup, derivative on measurement with a filter, operating point `u0`) |
| Plants | `cruise` (20 s), `thermal` (15 s, 0.3 K/W), `dc_motor`, `cartpole_f` and `cartpole_linear` (Gymnasium's CartPole-v1 dynamics and parameters), `jacobian` |
| Frequency domain | `freqresp` (with delay), `margins` (gain and phase margins with crossovers, delay allowed), `sensitivity_peak` |
| State feedback | `ctrb`, `obsv`, `acker`, `place` |
| Optimal control | `lqr`, `dlqr`, `riccati_recursion` (value iteration) |
| Estimation | `KalmanFilter` (Joseph-form update), `kalman_gain` (filter gain, predictor gain, prior covariance) |
| MPC | `mpc_matrices`, `mpc_control` (box-constrained inputs, L-BFGS-B with the exact gradient) |
| Identification | `fit_arx` (least squares) |
| Autoscaling | `traffic`, `Service`, `simulate_service`, `HPA` |

## Conventions and traps

- **Margins.** `control.margin` returns `(gm, pm, wcg, wcp)` where `wcg` is the *phase* crossover frequency
  (where the gain margin is read) and `wcp` the *gain* crossover frequency (where the phase margin is read),
  in python-control's own words. `loops.margins` returns a dict with the unambiguous names `wpc` and `wgc`.
  The gain margin is a factor, not decibels (0.8 for 10/(s+1)^3, so that loop is unstable).
- **Kalman gains.** `control.dlqe` returns the *predictor* gain L of x[n+1] = A x[n] + B u[n] + L(y[n] − C x[n]),
  which is A times the filter gain K of x⁺ = x⁻ + K(y − C x⁻). For A = [[1, 0.1], [0, 1]], C = [1, 0],
  Q = diag(1e-4, 1e-2), R = 0.25: K = (0.1822, 0.1809), L = (0.2003, 0.1809).
- **Tustin.** The bilinear map changes C and D as well as A and B (`scipy.signal.cont2discrete` does this);
  `c2d_tustin` returns all four so that the transfer function is exactly the continuous one under the map.
- **Step metrics.** `step_metrics` takes the final value from `yss` (default: the last sample), as
  `control.step_info` takes it from the DC gain; pass `yss` when the run is too short to settle.
  Pass `T` to `control.step_info` as well: without it, python-control picks a coarse grid (100 points, 0.116 s
  for the second-order reference), and its rise time comes out 0.581 s instead of 0.661 s.
- **PID timing.** The integral updates after the output is computed; the derivative acts on the measurement.
  So a reference step gives no derivative kick: the first output is exactly kp times the step plus u0.
- **Margins of unstable plants.** For 2/(s − 1) the phase starts at −180° and rises, so `loops.margins` finds
  no phase crossover (gain margin ∞); `control.margin` reports 0.5 at ω = 0, meaning the gain may fall by half.
  Read margins of open-loop unstable plants with the Nyquist criterion (Lesson 6).
- **Wrapped phase margins.** `margins` (like `control.margin`) reduces the phase margin to [−180°, 180°).
  With a long delay the unwrapped phase passes several turns, and the reduced margin can look healthy for an
  unstable loop (+46.02° for one); decide stability from the closed loop or the Nyquist count, and read the
  margin only when the loop is known to be stable.
- **Delays.** `margins(..., delay=τ)` handles e^(−sτ) exactly. python-control has no exact delay in `margin`;
  use `control.pade` only for simulation, and say it is an approximation.

## The autoscaling testbed

- `Service`: a fluid queue served by ready replicas at `mu` requests per second each; the backlog never goes
  negative; replicas requested become ready after `cold_start` seconds; removals are immediate; controllers
  see measurements `metric_delay` seconds old.
- `HPA` reproduces Kubernetes' Horizontal Pod Autoscaler without a behaviour block, read from
  `pkg/controller/podautoscaler` (`replica_calculator.go`, `horizontal.go`, `config/v1alpha1/defaults.go`):
  desired = ceil(ready × metric/target) outside a ±0.1 tolerance band; sync every 15 s; a scale-up capped at
  max(2 × current, 4) (`calculateScaleUpLimit`); a scale-down takes the largest recommendation of the last
  300 s, where a recommendation expires only when it is strictly older than the window (`Before(cutoff)`).
  With a behaviour block, the API defaults are +100% or +4 pods per 15 s, whichever is larger, for scale-up
  and −100% per 15 s for scale-down (`pkg/apis/autoscaling/v2/defaults.go`).
- Not modelled: on a scale-up, `replica_calculator.go` counts pods that have no metric yet as using nothing,
  which damps the double scale-up a stale reading would otherwise cause (Lesson 7 says so).
- The utilisation metric is offered load (arrivals plus backlog) over capacity, capped at 1: the testbed's
  model of a CPU metric that saturates when every replica is busy. Kubernetes itself caps nothing
  (`GetResourceUtilizationRatio` only clamps to int32); a CPU reading saturates at the pod's limit, and an
  external queue-length metric does not saturate at all. With the cap, an overloaded service reads 100%
  however overloaded it is, so the rule scales up by at most 1/target per sync (Lesson 12).

## Numbers found while building it

- An autoscaler that integrates the queue's error (n' = ki (q − q*)) on a queue (q' = λ − μ n) is an undamped
  oscillator: q'' = −μ ki (q − q*). With μ = 10, ki = 0.02 and h = 1 s, the linearised discrete loop's
  eigenvalues have modulus exactly 1 when the integral is updated before the output (incremental form, as
  Lessons 1 and 4 simulate it). Adding kp = 2 ζ ωn / μ with ωn = √(μ ki) = 0.447 and ζ = 0.7, kp = 0.0626,
  settles at 9 replicas for 90 requests per second with the queue at its target of 20 (modulus 0.6115).
  With `loops.PID`'s ordering (integral updated after the output) the same gains give moduli 1.0954 (growing)
  and 0.7576: the ordering of one line changes the loop at this sample period (Lesson 4, Exercise 4.3).
- Gymnasium's CartPole integrates with Euler steps of 0.02 s; `NonlinearPlant` uses RK4 with substeps, so
  long open-loop runs differ slightly from Gymnasium's.
