"""loops.py: the control library of the Control Theory series.

Plants, simulation, step metrics, transfer functions, a discrete PID controller, frequency response and
stability margins, discretisation, controllability and pole placement, LQR, the Kalman filter, model
predictive control, system identification and an autoscaling testbed. NumPy and SciPy only, so that every
lesson can show what python-control computes; test_loops.py checks each function against python-control
0.10.2, SciPy and closed forms.

Conventions follow Astrom and Murray, Feedback Systems (2nd edition, 2021): plant P, controller C, loop
L = PC, sensitivity S = 1/(1+L), complementary sensitivity T = L/(1+L); state space dx/dt = Ax + Bu,
y = Cx + Du; sampling period h. Transfer functions are (num, den) pairs of coefficient arrays, highest
power first, as in numpy.polyval.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field

import numpy as np
import scipy.linalg as sla
import scipy.optimize as sopt
import scipy.signal as sig

# ------------------------------------------------------------------------------------ state space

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


# --------------------------------------------------------------------------------- step metrics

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


# ---------------------------------------------------------------------------- transfer functions

def tf_eval(num, den, s):
    """G(s) = num(s)/den(s) at a complex point or array of points."""
    return np.polyval(num, s) / np.polyval(den, s)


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


def routh_table(den):
    """The Routh array of a polynomial (highest power first). Its first column's sign changes count the roots
    in the right half-plane, when no entry of the first column is zero."""
    a = np.asarray(den, dtype=float)
    n = len(a)
    cols = (n + 1) // 2
    table = np.zeros((n, cols))
    table[0, :len(a[0::2])] = a[0::2]
    table[1, :len(a[1::2])] = a[1::2]
    for i in range(2, n):
        for j in range(cols - 1):
            table[i, j] = (table[i - 1, 0] * table[i - 2, j + 1] - table[i - 2, 0] * table[i - 1, j + 1]) / table[i - 1, 0]
    return table


# ----------------------------------------------------------------------------------- PID control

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


# ------------------------------------------------------------------------------------ plant models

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


# ------------------------------------------------------------------- frequency response and margins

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


def sensitivity_peak(num, den, delay=0.0, wmin=1e-4, wmax=1e4, points=40001):
    """Ms = max over w of |S(jw)| = 1/min |1 + L(jw)|, the inverse of the shortest distance from the Nyquist
    curve to -1, and the frequency where it occurs (grid maximum)."""
    w = np.logspace(np.log10(wmin), np.log10(wmax), points)
    S = 1 / np.abs(1 + freqresp(num, den, w, delay))
    k = int(np.argmax(S))
    return S[k], w[k]


# ---------------------------------------------------------------- controllability, observers, placement

def ctrb(A, B):
    """Controllability matrix [B, AB, ..., A^(n-1) B]."""
    A, B = np.atleast_2d(A), np.asarray(B, dtype=float).reshape(np.atleast_2d(A).shape[0], -1)
    blocks, M = [], B
    for _ in range(A.shape[0]):
        blocks.append(M)
        M = A @ M
    return np.hstack(blocks)


def obsv(A, C):
    """Observability matrix [C; CA; ...; C A^(n-1)]."""
    return ctrb(np.asarray(A).T, np.asarray(C, dtype=float).reshape(-1, np.atleast_2d(A).shape[0]).T).T


def acker(A, B, desired):
    """Ackermann's formula for a single-input system: K = [0 ... 0 1] Wc^-1 phi(A), where phi is the
    polynomial with the desired closed-loop poles, so that A - B K has exactly those eigenvalues."""
    A = np.atleast_2d(np.asarray(A, dtype=float))
    n = A.shape[0]
    coeffs = np.real(np.poly(desired))
    phi = sum(c * np.linalg.matrix_power(A, n - i) for i, c in enumerate(coeffs))
    e_last = np.zeros((1, n))
    e_last[0, -1] = 1
    return e_last @ np.linalg.solve(ctrb(A, B), phi)


def place(A, B, desired):
    """Pole placement by SciPy's robust method (scipy.signal.place_poles), as python-control's place does."""
    return sig.place_poles(np.asarray(A, dtype=float), np.asarray(B, dtype=float), desired).gain_matrix


# ------------------------------------------------------------------------------------------- LQR

def lqr(A, B, Q, R):
    """Continuous-time LQR: minimise the integral of x'Qx + u'Ru. Returns K (u = -Kx), the Riccati
    solution X and the closed-loop eigenvalues."""
    A, B = np.atleast_2d(A), np.atleast_2d(B)
    R = np.atleast_2d(R)
    X = sla.solve_continuous_are(A, B, Q, R)
    K = np.linalg.solve(R, B.T @ X)
    return K, X, np.linalg.eigvals(A - B @ K)


def dlqr(Ad, Bd, Q, R):
    """Discrete-time LQR: minimise the sum of x'Qx + u'Ru. Returns K, the Riccati solution and the
    closed-loop eigenvalues."""
    Ad, Bd, R = np.atleast_2d(Ad), np.atleast_2d(Bd), np.atleast_2d(R)
    X = sla.solve_discrete_are(Ad, Bd, Q, R)
    K = np.linalg.solve(R + Bd.T @ X @ Bd, Bd.T @ X @ Ad)
    return K, X, np.linalg.eigvals(Ad - Bd @ K)


def riccati_recursion(Ad, Bd, Q, R, N, Qf=None):
    """Finite-horizon discrete LQR by dynamic programming, backwards from P_N = Qf:
    K_k = (R + B'P B)^-1 B'P A, P <- Q + A'P(A - B K_k). Returns gains K_0..K_{N-1} and P_0 (the cost-to-go
    matrix: the optimal cost from x is x'P_0 x). Run long enough, it converges to dlqr: value iteration."""
    Ad, Bd, R = np.atleast_2d(Ad), np.atleast_2d(Bd), np.atleast_2d(R)
    P = np.array(Q if Qf is None else Qf, dtype=float)
    gains = []
    for _ in range(N):
        K = np.linalg.solve(R + Bd.T @ P @ Bd, Bd.T @ P @ Ad)
        P = Q + Ad.T @ P @ (Ad - Bd @ K)
        gains.append(K)
    return gains[::-1], P


# -------------------------------------------------------------------------------- Kalman filter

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


# ------------------------------------------------------------------------------------------- MPC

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


# ------------------------------------------------------------------------------ system identification

def fit_arx(u, y, na, nb, nk=1):
    """Least-squares fit of y[k] = -a_1 y[k-1] - ... - a_na y[k-na] + b_1 u[k-nk] + ... + b_nb u[k-nk-nb+1].
    Returns a = [1, a_1, ..., a_na] and b = [b_1, ..., b_nb], the discrete transfer function
    z^-nk B(z^-1)/A(z^-1)."""
    u, y = np.asarray(u, dtype=float), np.asarray(y, dtype=float)
    start = max(na, nk + nb - 1)
    rows = [np.concatenate([-y[k - na:k][::-1], u[k - nk - nb + 1:k - nk + 1][::-1]]) for k in range(start, len(y))]
    theta, *_ = np.linalg.lstsq(np.array(rows), y[start:], rcond=None)
    return np.concatenate([[1.0], theta[:na]]), theta[na:]


# ------------------------------------------------------------------------------- autoscaling testbed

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
