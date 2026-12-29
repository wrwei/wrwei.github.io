"""Tests of loops.py against python-control 0.10.2, SciPy and closed forms. Run: python3 -s test_loops.py
Prints one line per check and a summary; exits non-zero on any failure."""
import math
import sys
import time

import numpy as np
import scipy.signal as sig
import control as ct

import loops as L

t0 = time.time()
results = []


def check(name, ok, detail=""):
    results.append(bool(ok))
    print(f"{'PASS' if ok else 'FAIL'} {name}{': ' + detail if detail else ''}")


# --- discretisation and simulation
A = np.array([[0.0, 1.0], [-4.0, -1.2]]); B = np.array([[0.0], [4.0]]); C = np.array([[1.0, 0.0]]); D = np.zeros((1, 1))
sys_c = ct.ss(A, B, C, D)
for h in (0.05, 0.5):
    Ad, Bd = L.c2d_zoh(A, B, h)
    ref = ct.c2d(sys_c, h, method="zoh")
    check(f"c2d_zoh h={h}", np.allclose(Ad, ref.A, atol=1e-13) and np.allclose(Bd, ref.B, atol=1e-13))
    Ad, Bd, Cd, Dd = L.c2d_tustin(A, B, C, D, h)
    ref = ct.c2d(sys_c, h, method="tustin")
    sp = sig.cont2discrete((A, B, C, D), h, method="bilinear")
    same_tf = np.allclose(ct.ss2tf(ct.ss(Ad, Bd, Cd, Dd, h)).num[0][0], ct.ss2tf(ref).num[0][0], atol=1e-12)
    check(f"c2d_tustin h={h}", np.allclose(Ad, sp[0]) and np.allclose(Bd, sp[1]) and np.allclose(Cd, sp[2])
          and np.allclose(Dd, sp[3]) and same_tf)

t, y = L.step_response(A, B, C, D, 12.0, 0.01)
_, y_ct = ct.step_response(sys_c, t)
check("step_response vs control", np.max(np.abs(y - y_ct)) < 1e-12, f"max diff {np.max(np.abs(y - y_ct)):.1e}")

zeta, wn = 0.3, 2.0
m = L.step_metrics(t, y, yss=1.0)
info = ct.step_info(sys_c, T=t)
check("step_metrics vs step_info", abs(m["overshoot"] - info["Overshoot"]) < 0.05 and abs(m["settling"] - info["SettlingTime"]) < 0.02
      and abs(m["rise"] - info["RiseTime"]) < 0.02,
      f"overshoot {m['overshoot']:.3f} vs {info['Overshoot']:.3f}, settling {m['settling']:.3f} vs {info['SettlingTime']:.3f}, "
      f"rise {m['rise']:.3f} vs {info['RiseTime']:.3f}")
m_p = L.step_metrics(t, 0.8 * (1 - np.exp(-t)), yss=1.0)
check("step_metrics: never reaching 90% gives no rise time or settling time",
      math.isnan(m_p["rise"]) and math.isnan(m_p["settling"]))
m_neg = L.step_metrics(t, -y, yss=-1.0)
check("step_metrics: negative steps mirror positive steps",
      all(math.isclose(m_neg[key], m[key]) for key in ("rise", "settling", "peak_time", "overshoot")))
m_zero = L.step_metrics(t, np.zeros_like(y), yss=0.0)
check("step_metrics: relative measures undefined at zero",
      all(math.isnan(m_zero[key]) for key in ("rise", "settling", "peak_time", "overshoot")))
f = L.second_order(zeta, wn)
check("second_order closed forms", abs(m["overshoot"] - f["overshoot"]) < 0.01 and abs(m["peak_time"] - f["peak_time"]) < 0.01,
      f"overshoot {f['overshoot']:.3f}%, peak {f['peak_time']:.4f} s")

# --- transfer functions
num, den = L.tf_series([2.0], [1, 1], [1.0, 0.8], [1, 0])          # PI (s + 0.8)/s times 2/(s + 1)
cn, cd = L.tf_feedback(num, den)
ref = ct.feedback(ct.tf(num, den), 1)
check("tf_feedback poles", np.allclose(np.sort_complex(L.poles(cd)), np.sort_complex(ct.poles(ref))))
check("dcgain", abs(L.dcgain(cn, cd) - ct.dcgain(ref)) < 1e-12 and L.dcgain(num, den) == np.inf)
rng = np.random.default_rng(1)
ok = True
for _ in range(200):
    p = np.poly(rng.normal(0, 2, 4) + 1j * 0)                       # real roots, some unstable
    p = np.real(p)
    col = L.routh_table(p)[:, 0]
    if np.any(np.abs(col) < 1e-9):
        continue
    changes = int(np.sum(np.sign(col[:-1]) != np.sign(col[1:])))
    ok &= changes == int(np.sum(np.roots(p).real > 0))
check("routh sign changes count right-half-plane roots", ok)

# --- PID in a loop
Ap, Bp, Cp = L.cruise()
plant = L.LinearPlant(Ap, Bp, Cp, h=0.1)
pid = L.PID(kp=600.0, ki=60.0, h=0.1, umin=-3000, umax=3000)
ys, us = L.run_loop(plant, pid, r=25.0, steps=3000)
check("PI cruise control: no steady-state error", abs(ys[-1] - 25.0) < 1e-6, f"final speed {ys[-1]:.8f}")
plant2 = L.LinearPlant(Ap, Bp, Cp, h=0.1)
pid2 = L.PID(kp=600.0, ki=60.0, h=0.1, umin=-3000, umax=3000, anti_windup=False)
ys2, _ = L.run_loop(plant2, pid2, r=25.0, steps=3000)
check("anti-windup reduces overshoot", ys.max() < ys2.max(), f"peak {ys.max():.3f} with, {ys2.max():.3f} without")
plant3 = L.LinearPlant(Ap, Bp, Cp, h=0.1)
pid3 = L.PID(kp=600.0, ki=60.0, kd=3000.0, tf=0.5, h=0.1)
_, us3 = L.run_loop(plant3, pid3, r=25.0, steps=3)
check("derivative on measurement: no kick", abs(us3[0] - 600 * 25) < 1e-9, f"first input {us3[0]:.3f}")
plant_lin = L.LinearPlant(A, B, C, h=0.01)
y_lp = [plant_lin.output()] + [plant_lin.advance(1.0) for _ in range(len(t) - 1)]
check("LinearPlant matches lsim", np.max(np.abs(np.array(y_lp) - y)) < 1e-12)

# --- frequency response and margins
for nm, dn in (([10.0], [1, 3, 3, 1]), ([2.0], [1, 3, 3, 1]), ([4.0, 4.0], [1, 3, 2, 0]), ([1.0], [1, 2, 1, 0])):
    mine = L.margins(nm, dn)
    gm, pm, wcg, wcp = ct.margin(ct.tf(nm, dn))
    check(f"margins {nm}/{dn}", math.isclose(mine["gm"], gm, rel_tol=1e-6) and math.isclose(mine["pm"], pm, rel_tol=1e-6),
          f"gm {mine['gm']:.6f} vs {gm:.6f}, pm {mine['pm']:.6f} vs {pm:.6f}")
k, tau = 0.5, 1.0                                                   # k e^{-s tau}/s
mine = L.margins([k], [1, 0], delay=tau)
check("delay: integrator margins", math.isclose(mine["wgc"], k, rel_tol=1e-9) and math.isclose(mine["pm"], 90 - math.degrees(k * tau), rel_tol=1e-9)
      and math.isclose(mine["gm"], (math.pi / 2) / (k * tau), rel_tol=1e-9),
      f"pm {mine['pm']:.6f} (90 - k tau in degrees), gm {mine['gm']:.6f} ((pi/2)/(k tau))")
Ms, wMs = L.sensitivity_peak([2.0], [1, 3, 3, 1])
w = np.logspace(-4, 4, 40001)
mag_ref, _, _ = ct.frequency_response(ct.feedback(1, ct.tf([2.0], [1, 3, 3, 1])), w)
check("sensitivity peak vs control", math.isclose(Ms, np.max(mag_ref), rel_tol=1e-9), f"Ms {Ms:.6f}")

# --- controllability and placement
check("ctrb/obsv vs control", np.allclose(L.ctrb(A, B), ct.ctrb(A, B)) and np.allclose(L.obsv(A, C), ct.obsv(A, C)))
Acp, Bcp = L.cartpole_linear()
Aj, Bj = L.jacobian(lambda x, u: L.cartpole_f(x, u), np.zeros(4), 0.0)
check("cartpole_linear vs numerical Jacobian", np.allclose(Acp, Aj, atol=1e-6) and np.allclose(Bcp, Bj, atol=1e-6))
des = [-2, -3, -4, -5]
Ka = L.acker(Acp, Bcp, des)
check("acker vs control.acker", np.allclose(Ka, ct.acker(Acp, Bcp, des)) and
      np.allclose(np.sort(np.linalg.eigvals(Acp - Bcp @ Ka).real), sorted(des)))
Kp = L.place(Acp, Bcp, des)
check("place vs control.place", np.allclose(Kp, ct.place(Acp, Bcp, des)))

# --- LQR
Q, R = np.diag([10.0, 1.0]), np.array([[0.5]])
K, X, E = L.lqr(A, B, Q, R)
Kc, Xc, Ec = ct.lqr(A, B, Q, R)
check("lqr vs control", np.allclose(K, Kc) and np.allclose(X, Xc))
Ad, Bd = L.c2d_zoh(A, B, 0.1)
Kd, Xd, _ = L.dlqr(Ad, Bd, Q, R)
Kdc, Xdc, _ = ct.dlqr(Ad, Bd, Q, R)
check("dlqr vs control", np.allclose(Kd, Kdc) and np.allclose(Xd, Xdc))
gains, P0 = L.riccati_recursion(Ad, Bd, Q, R, 2000)
check("Riccati recursion converges to dlqr", np.allclose(gains[0], Kd, atol=1e-12) and np.allclose(P0, Xd, atol=1e-9))

# --- Kalman filter
Ak = np.array([[1.0, 0.1], [0.0, 1.0]]); Ck = np.array([[1.0, 0.0]]); Qn = np.diag([1e-4, 1e-2]); Rn = np.array([[0.25]])
Kf, Lp, Pk = L.kalman_gain(Ak, Ck, Qn, Rn)
Lc, Pc, _ = ct.dlqe(Ak, np.eye(2), Ck, Qn, Rn)
check("kalman_gain predictor vs dlqe", np.allclose(Lp, Lc) and np.allclose(Lp, Ak @ Kf))
kf = L.KalmanFilter(Ak, Ck, Qn, Rn)
for yk in rng.normal(0, 1, 3000):
    kf.predict(); kf.update(yk)
check("filter gain converges to kalman_gain", np.allclose(kf.K, Kf, atol=1e-10), f"K {np.round(kf.K.ravel(), 6)}")

# --- MPC
Ad2 = np.array([[1, 0.1], [0, 1]]); Bd2 = np.array([[0.005], [0.1]]); Q2 = np.diag([1.0, 0.1]); R2 = np.array([[0.01]])
K2, X2, _ = L.dlqr(Ad2, Bd2, Q2, R2)
u0, _ = L.mpc_control(Ad2, Bd2, Q2, R2, 10, [1.0, 0.0], Qf=X2)
check("MPC with terminal cost = LQR when unconstrained", abs(u0[0] - (-K2 @ [1.0, 0.0])[0]) < 1e-6,
      f"MPC {u0[0]:.6f}, LQR {(-K2 @ [1.0, 0.0])[0]:.6f}")
x = np.array([1.0, 0.0]); us = []
for _ in range(80):
    u, _ = L.mpc_control(Ad2, Bd2, Q2, R2, 20, x, -1.0, 1.0)
    us.append(u[0]); x = Ad2 @ x + Bd2[:, 0] * u[0]
check("MPC respects |u| <= 1 and regulates", max(abs(np.array(us))) <= 1 + 1e-12 and abs(x[0]) < 1e-3,
      f"max |u| {max(abs(np.array(us))):.4f}, final position {x[0]:.2e}")

# --- system identification
a_true, b_true = [1.0, -0.8], [0.5]
u_id = rng.normal(0, 1, 400)
y_id = sig.lfilter(np.concatenate([[0.0], b_true]), a_true, u_id)
a_hat, b_hat = L.fit_arx(u_id, y_id, 1, 1)
check("fit_arx recovers a first-order system", np.allclose(a_hat, a_true) and np.allclose(b_hat, b_true),
      f"a {np.round(a_hat, 10)}, b {np.round(b_hat, 10)}")

# --- autoscaling testbed
lam = L.traffic("step", 900, seed=0)
svc = L.Service(mu=10.0)
qtarget = 20.0
class PIScaler:
    def __init__(self, kp, ki, n0=6.0):
        self.kp, self.ki, self.n0, self.i = kp, ki, n0, 0.0
    def __call__(self, obs):
        e = obs["queue"] - qtarget
        self.i += self.ki * e
        return self.n0 + self.kp * e + self.i
out = L.simulate_service(svc, lam, PIScaler(0.0626, 0.02))
tail = slice(700, 900)
check("PI autoscaler holds the queue near its target", abs(np.mean(out["queue"][tail]) - qtarget) < 5 and np.std(out["ready"][tail]) < 1.0,
      f"queue mean {np.mean(out['queue'][tail]):.2f}, replicas mean {np.mean(out['ready'][tail]):.2f}")
hpa = L.HPA()
obs = {"utilisation": 0.75, "ready": 10, "desired": 10, "queue": 0.0, "arrivals": 0.0}
check("HPA tolerance band", hpa(obs) == 10)
hpa = L.HPA()
check("HPA ceil rule and scale-up cap", hpa(dict(obs, utilisation=1.0, ready=10)) == math.ceil(10 / 0.7) and
      L.HPA()(dict(obs, utilisation=1.0, ready=1, desired=1)) == 2)
hpa = L.HPA(sync=1, window=3)
seq = [hpa(dict(obs, utilisation=u, ready=r, desired=r)) for u, r in ((0.7, 10), (0.35, 10), (0.35, 10), (0.35, 10), (0.35, 10))]
check("HPA downscale stabilisation window", seq == [10, 10, 10, 10, 5], f"{seq}")

print(f"{sum(results)} PASS, {len(results) - sum(results)} FAIL, {time.time() - t0:.1f} s")
sys.exit(0 if all(results) else 1)
