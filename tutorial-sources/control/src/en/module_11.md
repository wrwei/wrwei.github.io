---
title: Model predictive control
part: 3
minutes: 90
needs: Modules 7 and 9; Mathematical Foundations, Module 20, helps
lead: Use a model to plan a sequence of inputs within the actuator limits. Apply the first input, measure the state and plan again. Find out when this gives exactly the linear quadratic regulator.
goals:
  - Write the cost of a horizon as a quadratic programme in the inputs, solve it under input bounds with SciPy, and check the answer by hand with the KKT conditions and a projected gradient
  - Compare MPC with a clipped LQR under saturation; for the double integrator 2 m from its target, with the acceleration limited to 1 m/s², MPC overshoots by 0.037 m and the clipped LQR by 0.367 m
  - Show that unconstrained MPC with the Riccati solution as its terminal cost gives exactly dlqr's gain at every horizon, and that with terminal weight Q the gain approaches LQR as the horizon grows, to within 7.1 × 10⁻⁴ at 20 steps
---

Every controller so far has been a formula: a PID, a gain matrix, a filter. Real actuators have limits: a motor's voltage saturates, a car's engine has a maximum force, a cluster has a budget of replicas. If the design ignores those limits, clipping the command afterwards can give the plant a different input from the one the model predicts ([Module 4](module_04_EN.html) met the symptom as integral windup). **Model predictive control** (MPC) puts the limits into the design. At every sample it uses the model to plan the next $N$ inputs, the ones that minimise a cost over the horizon while respecting every limit, applies the first, measures where the plant actually went, and plans again. With the linear dynamics, quadratic cost and input bounds used here, finding the plan is a quadratic programming problem. SciPy solves problems of this size in milliseconds. This lesson writes that programme, solves it two ways and checks the answer, compares MPC with a clipped LQR on the double integrator, and finds exactly when MPC is the LQR of [Module 9](module_09_EN.html).

## Plan, apply the first input, plan again {#receding}

Recht's survey of reinforcement learning describes the idea in one paragraph: "In RHC an agent makes a plan based on a simulation from the present until a short time into the future. The agent then executes one step of this plan, and then, based on what it observes after taking this action, returns to short-time simulation to plan the next action" (Recht, 2018, Section 6.2; RHC, **receding horizon control**, is another name for MPC). The horizon recedes: it always reaches $N$ steps beyond the present. The repeated measurement is what makes MPC feedback. A plan made with a wrong model or before a disturbance is thrown away after one step, and the next plan starts from where the plant really is.

The example is a cart on a track whose input is its acceleration, $\ddot y=u$, so the state is position and velocity. Holding the acceleration constant over each interval of $h=0.1$ s ([Module 7](module_07_EN.html)) gives the discrete model $x_{k+1}=Ax_k+Bu_k$, with
$$
A=\begin{bmatrix}1&0.1\\0&1\end{bmatrix},\quad B=\begin{bmatrix}0.005\\0.1\end{bmatrix},
$$
where $0.005=h^2/2$ is how far a unit acceleration moves the cart from rest in one period. The cost of a plan $U=(u_0,\dots,u_{N-1})$ from the current state $x_0$ is
$$
J=\sum_{k=1}^{N}x_k^\top Qx_k+\sum_{k=0}^{N-1}u_k^\top Ru_k ,
$$
with $Q=\operatorname{diag}(1,0.1)$ and $R=0.01$: Module 9's finite-horizon cost without its constant first term $x_0^\top Qx_0$; the last state may get its own weight, a **terminal cost** $Q_f$ in place of $Q$. The acceleration is limited to $|u|\le1$ m/s², and the horizon is $N=20$ steps, 2 s.

The model predicts every state of the horizon from $x_0$ and the plan: $x_k=A^kx_0+\sum_{j<k}A^{k-1-j}Bu_j$. Stacked, $X=(x_1,\dots,x_N)$ is affine in $U$ for fixed $x_0$,
$$
X=S_xx_0+S_uU,
$$
where $S_x$ stacks $A,A^2,\dots,A^N$ and the block of $S_u$ for state $x_k$ (rows numbered from 1) and input $u_j$ (columns numbered from 0) is $A^{k-1-j}B$ for $j<k$ and zero otherwise. With $\bar Q$ and $\bar R$ the block-diagonal matrices of the weights, $J=X^\top\bar QX+U^\top\bar RU$, and substituting $X$ gives a quadratic in the inputs alone,
$$
J(U)=U^\top HU+2x_0^\top F^\top U+c,
$$
$$
H=S_u^\top\bar QS_u+\bar R,\qquad F=S_u^\top\bar QS_x,
$$
where $c$ does not depend on $U$. $H$ is positive definite because $\bar R$ is positive definite and $\bar Q$ is positive semidefinite, so $J$ has one minimiser. This is the **condensed** form: the states have been eliminated, and only the $Nm$ inputs remain as unknowns ($m$ inputs per step).

Without limits, setting the gradient $2(HU+Fx_0)$ to zero gives $U^*=-H^{-1}Fx_0$. The whole plan is linear in $x_0$, and so is its first input: $u_0=-K_Nx_0$, where $K_N$ is the first $m$ rows of $H^{-1}F$. Unconstrained MPC is a fixed linear state feedback, and its gain can be computed once, offline. The compute block finds $K_N$ for horizons from 1 to 50.

::: example Two steps by hand
With $N=2$, $S_x$ stacks $A$ and $A^2$, and
$$
S_u=\begin{bmatrix}B&0\\AB&B\end{bmatrix},\qquad AB=\begin{bmatrix}0.015\\0.1\end{bmatrix}:
$$
$u_0$ reaches $x_2$ through $AB$, after a period of drift. With $\bar Q=\operatorname{diag}(Q,Q)$ and $\bar R=\operatorname{diag}(R,R)$,
$$
H=\begin{bmatrix}0.01225&0.001075\\0.001075&0.011025\end{bmatrix},
$$
and $F$ has rows $(0.02,\ 0.0235)$ and $(0.005,\ 0.011)$. The first row of $H^{-1}F$ is $K_2=(1.6066,\ 1.8466)$, so from rest 2 m away the two-step plan begins with $u_0=-3.213$, more than the limit allows; the LQR gain for the same weights is $K=(7.6130,\ 4.5849)$, much stronger. A two-step horizon sees too little of the future to be in a hurry.
```check
Ad_ = Matrix([[1, Rational(1, 10)], [0, 1]])
Bd_ = Matrix([Rational(1, 200), Rational(1, 10)])
Q_ = diag(1, Rational(1, 10))
R_ = Matrix([[Rational(1, 100)]])
same(Bd_, Matrix([Rational(1, 10)**2/2, Rational(1, 10)]))
same(Ad_*Bd_, Matrix([Rational(15, 1000), Rational(1, 10)]))
Sx2_ = Matrix.vstack(Ad_, Ad_**2)
Su2_ = Matrix([[Bd_[0], 0], [Bd_[1], 0], [(Ad_*Bd_)[0], Bd_[0]], [(Ad_*Bd_)[1], Bd_[1]]])
H2_ = Su2_.T*diag(Q_, Q_)*Su2_ + diag(R_, R_)
F2_ = Su2_.T*diag(Q_, Q_)*Sx2_
same(H2_, Matrix([[Rational(1225, 100000), Rational(1075, 1000000)], [Rational(1075, 1000000), Rational(11025, 1000000)]]))
same(F2_, Matrix([[Rational(2, 100), Rational(235, 10000)], [Rational(5, 1000), Rational(11, 1000)]]))
K2_ = (H2_.inv()*F2_)[0, :]
rounds(K2_[0], "1.6066")
rounds(K2_[1], "1.8466")
rounds(-2*K2_[0], "-3.213")
```
:::

## Constraints make a quadratic programme {#qp}

Limits on the inputs, $u_{\min}\le u_k\le u_{\max}$, are **box constraints** on $U$. Minimising $J(U)$ over the box is a **quadratic programme** (QP): a convex quadratic cost and linear constraints. Because $H$ is positive definite, the QP has one solution, and the **KKT conditions** of [Mathematical Foundations, Module 20](../math/module_20_EN.html#s3) tell whether a candidate is it. Assume $u_{\min}<u_{\max}$ in every component. Let $g=2(HU+Fx_0)$ be the gradient of $J$. At the solution, an input strictly inside its bounds has $g_i=0$; an input at its lower bound has $g_i\ge0$ (lowering it is forbidden, and raising it would increase the cost); an input at its upper bound has $g_i\le0$. Since $J$ is convex, any feasible $U$ that satisfies these conditions is the minimiser.

One way to find it is the **projected gradient** method of [the same module](../math/module_20_EN.html#s6): take a gradient step, then clip each input back into its box,
$$
U\leftarrow\operatorname{clip}\big(U-\alpha g\big),
$$
with $\alpha=1/(2\lambda_{\max}(H))$. For this positive definite $H$, the linear part of the gradient step has norm $1-\lambda_{\min}(H)/\lambda_{\max}(H)<1$. Clipping cannot increase distances, so the iteration converges to a unique fixed point, slowly if $H$ is ill-conditioned. The box KKT conditions above say exactly that the clipped step leaves this point fixed. A second method, used by `loops.mpc_control`, is SciPy's L-BFGS-B. This quasi-Newton method uses a limited history of steps and gradient changes to approximate the action of the inverse Hessian. It handles bounds directly and can stop when the largest absolute component of the projected gradient or the relative decrease in cost is small. Given the exact gradient, it solves this lesson's 20-input QP in milliseconds. A QP library would do the same with general linear constraints; at these sizes SciPy is enough.

From rest 2 m away, the unconstrained plan begins with $u_0=-15.224$ m/s². With $|u|\le1$, the compute block finds a plan that accelerates towards the target at the limit for 14 steps, eases through $-0.564$ and $0.878$, brakes at the limit for 3 steps and ends at $0.85$: as hard as allowed towards the target, then as hard as allowed against the motion, to limit overshoot. The KKT conditions hold to numerical precision: the 14 inputs at $-1$ have gradients of at least 0.040, the 3 at $+1$ gradients of at most $-0.009$, and the 3 inside have gradient components of magnitude below $10^{-6}$; the projected gradient in NumPy reaches the same plan.

Applied in closed loop for 10 s, MPC never asks for more than 1 m/s², by construction. A **clipped LQR**, $u=\operatorname{clip}(-Kx)$, never exceeds it either, but it plans nothing: it pushes at full acceleration while $-Kx$ is below the lower bound. It eases off as $-Kx$ comes back inside the box and only starts braking when the command changes sign. For comparison, the simulation totals $x_k^\top Qx_k+u_k^\top Ru_k$ for $k=0,\ldots,99$, including the initial state. From 1 m away the two hardly differ: the cart overshoots by 0.0040 m under MPC and 0.0092 m under clipping, and the costs are 9.016 and 9.019. From 2 m, where the limit binds for longer, MPC overshoots by 0.037 m and the clipped LQR by 0.367 m, ten times as much, at costs of 47.527 and 49.072. The unconstrained LQR, which would ask for 15.2 m/s², costs $x_0^\top Px_0=24.090$ over the infinite horizon, matching the ten-second total to the displayed precision. The excess cost of MPC also reflects its finite planning horizon.

The same machinery handles a replica budget if we treat the replica count as continuous for planning. The controller can always choose a feasible input sequence when the only constraints are non-empty input boxes. Constraints on states, such as a maximum queue, cannot always be met, because a disturbance can push the state where no admissible input brings it back; then the QP has no solution at all. The usual remedy is a **soft constraint**: allow the state constraint to be violated and charge the violation in the cost, so that the QP remains feasible if the other hard constraints can be satisfied.

::: example A service that cannot keep up under a replica cap
Take the queue of the series with $h=1$ s and write $x=q-20$ and $u=n-\lambda/\mu$, the replicas beyond those that just keep up. While the queue is positive, $x_{k+1}=x_k-10u_k$. With $Q=1$ and $R=100$, this is Module 9's golden-ratio example with the new input $-10u_k$: the Riccati solution is $P=\varphi=1.618$, the gain $K=-1/(10\varphi)=-0.0618$, so $n=\lambda/\mu+0.0618\,(q-20)$, and the closed-loop pole is $1/\varphi^2=0.382$. Now let 150 requests arrive per second with a cap of 12 replicas. The box for $u$ is $[1-15,\ 12-15]=[-14,-3]$, which does not contain 0: no admissible input holds the queue. The QP is still solvable, and its plan is $n=12$ at every step (the compute block checks it); the queue grows by at least 30 per second. With all 12 replicas it reaches 620 after 20 s from 20 initially. A hard constraint $q\le100$ would leave even the first plan with no solution, since at full capacity the queue reaches $20+3\times30=110$ at the third step.
```check
ph_ = (1 + sqrt(5))/2
pq_ = symbols('pq_', positive=True)
same(solve(Eq(pq_, 1 + pq_ - 100*pq_**2/(100 + 100*pq_)), pq_), [ph_])
Kq_ = -10*ph_/(100 + 100*ph_)
same(Kq_, -1/(10*ph_))
rounds(ph_, "1.618")
rounds(Kq_, "-0.0618")
rounds(-Kq_, "0.0618")
same(1 + 10*Kq_, 1/ph_**2)
rounds(1/ph_**2, "0.382")
same([1 - 150/10, 12 - 150/10], [-14, -3])
holds(12 - 150/10 < 0)
same(20 + 20*(150 - 12*10), 620)
same(20 + 3*30, 110)
holds(20 + 2*30 <= 100 and 20 + 3*30 > 100)
```
:::

## When MPC is LQR {#lqr}

Without constraints, MPC is the linear feedback $u_0=-K_Nx_0$, and dynamic programming says what $K_N$ is. The $N$-step cost is the finite-horizon LQR problem of Module 9, so $K_N$ is the first gain of the Riccati recursion run backwards for $N$ steps from $P_N=Q_f$. The compute block checks this: the condensed QP and the recursion give the same $K_N$ to $10^{-10}$, two derivations of one gain. Two consequences follow.

**With the ordinary state weight at the terminal step** ($Q_f=Q$), $K_N$ approaches the LQR gain as $N$ grows, because the recursion converges to the DARE's fixed point: value iteration. For the double integrator the largest absolute difference between corresponding gain components is 7.2 at $N=1$, 2.1 at $N=5$, 0.16 at $N=10$, $7.1\times10^{-4}$ at $N=20$ and $5.4\times10^{-11}$ at $N=50$. Here a shorter horizon slows the response too. Omitting the terminal penalty entirely would mean $Q_f=0$, giving $K_1=0$ because only input effort remains in the one-step objective. Restoring $Q_f=Q$ with $N=1$, the closed loop's eigenvalues have modulus 0.9524, against 0.7613 for LQR: the one-step plan sees too little of the future to move the cart decisively (Exercise 11.1).

**With the Riccati solution as terminal cost** ($Q_f=P$), $K_N=K$ exactly, for every $N$, even $N=1$. The recursion starts at its own fixed point, $P_N=P$, and never leaves it (Exercise 11.3): $x^\top Px$ is the exact cost of everything after the horizon, so the horizon loses nothing. This is the exact case of Recht's remark about receding horizon control: "The better a model you make of the Q-function, the shorter a time horizon you need for simulation" (Recht, 2018, Section 6.2). With constraints, if the unconstrained plan respects the bounds over the current horizon it is the constrained optimum for that horizon. The test must be repeated as the horizon moves. From 2 m away the last input at the limit occurs at step 26 (counting from 0) for both terminal costs; from step 27 on, MPC with terminal cost $P$ applies exactly $-Kx$, to $10^{-10}$, while with $Q_f=Q$ the largest observed difference from $-Kx$ is about $5.8\times10^{-5}$ m/s².

MPC is also planning with a model, in the sense of [Reinforcement Learning, Module 11](../rl/module_11_EN.html#mcts). Monte Carlo tree search plans at decision time: before each move it searches ahead from the current position, plays the move it found best, and searches again from the position that results. MPC does the same with a known linear model and a quadratic cost, so its search is a convex QP solved to numerical tolerance in milliseconds instead of a tree grown by sampling. And the terminal cost plays the part of [AlphaZero's](../rl/module_11_EN.html#alphazero) value network, which evaluates the positions where the search stops instead of playing them out. In LQR that value is known exactly, $x^\top Px$, which is why the horizon can shrink to one step.

::: example The golden-ratio regulator's horizon
For the queue regulator of the previous example, Module 9's recursion is $p\leftarrow(1+2p)/(1+p)$, and an $N$-step plan's first gain is $K_N=-p/(10(1+p))$ with the $p$ reached after $N-1$ sweeps from $p=Q_f$. With $Q_f=Q$, $p$ starts at 1 and climbs through $3/2$, $8/5$, $21/13$, so $K_1=-0.05$, $K_2=-0.06$, $K_3=-0.061538$ and $K_4=-0.061765$, approaching $K=-1/(10\varphi)=-0.061803$. With $Q_f=\varphi$, $p$ starts at its fixed point and $K_1=-\varphi/(10(1+\varphi))=-1/(10\varphi)$ already: a one-step plan with the right terminal cost is the infinite-horizon regulator.
```check
pseq_ = [Integer(1)]
for _ in range(3):
    pseq_.append(simplify((1 + 2*pseq_[-1])/(1 + pseq_[-1])))
same(pseq_, [1, Rational(3, 2), Rational(8, 5), Rational(21, 13)])
KN_ = [-pp/(10*(1 + pp)) for pp in pseq_]
same(-10*pq_/(100 + 100*pq_), -pq_/(10*(1 + pq_)))
same(simplify(1 + pq_ - 100*pq_**2/(100 + 100*pq_) - (1 + 2*pq_)/(1 + pq_)), 0)
same(KN_[0], -Rational(1, 20))
same(KN_[1], -Rational(3, 50))
rounds(KN_[2], "-0.061538")
rounds(KN_[3], "-0.061765")
rounds(-1/(10*ph_), "-0.061803")
same(-ph_/(10*(1 + ph_)), -1/(10*ph_))
same(simplify((1 + 2*ph_)/(1 + ph_) - ph_), 0)
```
:::

::: compute MPC on the double integrator, checked against LQR
The first block copies from `loops.py` the helpers `as_ss` and `c2d_zoh`, the optimal control functions `dlqr` and `riccati_recursion` of Module 9, and this lesson's `mpc_matrices` and `mpc_control`. Two functions are new on this page: `qp_matrices` returns the $H$ and $F$ that `mpc_control` builds, so that the gain $K_N$ and the KKT conditions can be read from them, and `projected_gradient` solves the box QP by hand. The second block prints (1) the double integrator discretised by `c2d_zoh` and by python-control; (2) the LQR gain from `loops.dlqr` and python-control's `dlqr`; (3) the unconstrained MPC gain $K_N$ for horizons from 1 to 50, against the Riccati recursion and with the terminal cost $P$; (4) the first constrained plan from $(2,0)$, by L-BFGS-B and by projected gradient, with its KKT conditions; (5) MPC, the clipped LQR and LQR in closed loop from 1 m and 2 m away, and when MPC becomes LQR; and (6) the queue regulator and its plan under a replica cap.
```python
import math

import numpy as np
import scipy.linalg as sla
import scipy.optimize as sopt
import control as ct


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


def qp_matrices(Ad, Bd, Q, R, N, Qf=None):
    """The quadratic programme of mpc_control: J(U) = U'HU + 2 x0'F'U + const, so f = F x0."""
    Sx, Su = mpc_matrices(Ad, Bd, N)
    Qbar = sla.block_diag(*([np.atleast_2d(Q)] * (N - 1) + [np.atleast_2d(Q if Qf is None else Qf)]))
    Rbar = sla.block_diag(*([np.atleast_2d(R)] * N))
    return Su.T @ Qbar @ Su + Rbar, Su.T @ Qbar @ Sx


def projected_gradient(H, f, lo, hi, iters=20000):
    """Minimise U'HU + 2f'U over lo <= U <= hi: a gradient step of length 1/(2 lambda_max(H)), then clip."""
    step = 1 / np.linalg.eigvalsh(H).max()
    U = np.clip(-np.linalg.solve(H, f), lo, hi)
    for _ in range(iters):
        U = np.clip(U - step * (H @ U + f), lo, hi)
    return U
```
```python
h = 0.1
Ad, Bd = c2d_zoh([[0, 1], [0, 0]], [[0], [1]], h)
sysd = ct.c2d(ct.ss([[0, 1], [0, 0]], [[0], [1]], [[1, 0]], 0), h, method="zoh")
print("1. The double integrator held over h = 0.1 s: Ad =", Ad.round(4).tolist(), " Bd =", Bd.ravel().round(4).tolist())
print("   python-control's c2d agrees:", np.allclose(sysd.A, Ad, atol=1e-12) and np.allclose(sysd.B, Bd, atol=1e-12))

Q, R, N = np.diag([1.0, 0.1]), np.array([[0.01]]), 20
K, P, E = dlqr(Ad, Bd, Q, R)
Kc, Pc, Ec = ct.dlqr(Ad, Bd, Q, R)
print("2. LQR: K =", K.ravel().round(4).tolist(), " P =", P.round(4).tolist(), " |eigenvalues| =", np.abs(E).round(4).tolist())
print("   python-control's dlqr agrees:", np.allclose(K, Kc, atol=1e-12) and np.allclose(P, Pc, atol=1e-10))

print("3. Unconstrained MPC: u0 = -K_N x0, with K_N the first row of H^-1 F")
print("     N   K_N                |K_N - K|   largest |eigenvalue| of Ad - Bd K_N")
same_recursion, same_terminal = True, True
for n_ in (1, 2, 5, 10, 20, 50):
    H, F = qp_matrices(Ad, Bd, Q, R, n_)
    KN = np.linalg.solve(H, F)[:1]
    gains, _ = riccati_recursion(Ad, Bd, Q, R, n_)
    same_recursion &= np.allclose(gains[0], KN, rtol=0, atol=1e-10)
    Hp, Fp = qp_matrices(Ad, Bd, Q, R, n_, Qf=P)
    same_terminal &= np.allclose(np.linalg.solve(Hp, Fp)[:1], K, rtol=0, atol=1e-10)
    print(f"   {n_:3d}   ({KN[0, 0]:.4f}, {KN[0, 1]:.4f})   {abs(KN - K).max():8.1e}   {np.abs(np.linalg.eigvals(Ad - Bd @ KN)).max():.4f}")
print("   the Riccati recursion from P_N = Q gives the same K_N (to 1e-10):", same_recursion)
print("   with the terminal cost Qf = P, K_N = K for every N (to 1e-10):", same_terminal)

x0 = np.array([2.0, 0.0])
H, F = qp_matrices(Ad, Bd, Q, R, N)
f = F @ x0
_, Ub = mpc_control(Ad, Bd, Q, R, N, x0, -1, 1)
Ub = Ub.ravel()
print("4. The first plan from x0 = (2, 0), |u| <= 1, N = 20; unconstrained, u0 would be", round(float(-np.linalg.solve(H, f)[0]), 3))
groups = []
for v in Ub.round(3):
    if groups and groups[-1][0] == v:
        groups[-1][1] += 1
    else:
        groups.append([v, 1])
print("   plan:", ", ".join(f"{v:g}" + (f" (x{k})" if k > 1 else "") for v, k in groups))
print("   projected gradient in NumPy agrees with L-BFGS-B (to 1e-6):", np.allclose(projected_gradient(H, f, -1, 1), Ub, rtol=0, atol=1e-6))
g = 2 * (H @ Ub + f)
lo, hi = Ub <= -1 + 1e-9, Ub >= 1 - 1e-9
free = ~(lo | hi)
print(f"   KKT: {lo.sum()} inputs at -1, gradient >= {g[lo].min():.3f}; {hi.sum()} at +1, gradient <= {g[hi].max():.3f};"
      f" {free.sum()} inside, |gradient| < 1e-6: {bool(abs(g[free]).max() < 1e-6)}")


def closed_loop(policy, x0, steps=100):
    x, cost, us, xs = np.array(x0, dtype=float), 0.0, [], []
    for _ in range(steps):
        u = policy(x)
        cost += x @ Q @ x + R[0, 0] * u * u
        us.append(u)
        x = Ad @ x + Bd[:, 0] * u
        xs.append(x)
    return np.array(xs), np.array(us), cost


print("5. Closed loop for 10 s (100 steps): the cost counts x'Qx + u'Ru at every step")
print("   start       controller     max |u|   overshoot (m)   cost")
for start in ((1.0, 0.0), (2.0, 0.0)):
    for name, policy in (("MPC", lambda x: mpc_control(Ad, Bd, Q, R, N, x, -1, 1)[0][0]),
                         ("clipped LQR", lambda x: float(np.clip(-K @ x, -1, 1)[0])),
                         ("LQR", lambda x: float((-K @ x)[0]))):
        xs, us, cost = closed_loop(policy, start)
        print(f"   {str(start):11s} {name:12s}  {abs(us).max():7.3f}   {max(0.0, -xs[:, 0].min()):10.4f}   {cost:7.3f}")
for Qf, label in ((None, "Q"), (P, "P")):
    x, rows = x0.copy(), []
    for k in range(100):
        u = mpc_control(Ad, Bd, Q, R, N, x, -1, 1, Qf=Qf)[0][0]
        rows.append((abs(u), abs(u - (-K @ x)[0])))
        x = Ad @ x + Bd[:, 0] * u
    last = max(k for k, (a, _) in enumerate(rows) if a > 1 - 1e-9)
    gap = max(d for _, d in rows[last + 1:])
    print(f"   from (2, 0), terminal cost {label}: |u| = 1 up to step {last}, then |u + Kx| <= "
          + (f"{gap:.1e}" if gap > 1e-10 else "1e-10"))

print("6. The queue as a regulator, h = 1 s: x = q - 20, u = n - lambda/mu, x[k+1] = x[k] - 10 u[k]; Q = 1, R = 100")
Kq, Pq, Eq = dlqr([[1.0]], [[-10.0]], [[1.0]], [[100.0]])
print(f"   P = {Pq[0, 0]:.6f}, K = {Kq[0, 0]:.6f}, closed-loop pole {Eq[0].real:.6f}")
lam = 150.0
u0, U = mpc_control([[1.0]], [[-10.0]], [[1.0]], [[100.0]], N, [0.0], 1 - lam / 10, 12 - lam / 10)
n_plan = U.ravel() + lam / 10
print(f"   150 arrivals/s, 1 <= n <= 12, from q = 20: every planned n is 12: {bool(np.allclose(n_plan, 12))};"
      f" queue after {N} s: {20 + N * (lam - 120):.0f}")
```
```output
1. The double integrator held over h = 0.1 s: Ad = [[1.0, 0.1], [0.0, 1.0]]  Bd = [0.005, 0.1]
   python-control's c2d agrees: True
2. LQR: K = [7.613, 4.5849]  P = [[6.0225, 1.0124], [1.0124, 0.6091]]  |eigenvalues| = [0.7613, 0.7613]
   python-control's dlqr agrees: True
3. Unconstrained MPC: u0 = -K_N x0, with K_N the first row of H^-1 F
     N   K_N                |K_N - K|   largest |eigenvalue| of Ad - Bd K_N
     1   (0.4535, 0.9524)    7.2e+00   0.9524
     2   (1.6066, 1.8466)    6.0e+00   0.9074
     5   (5.5457, 3.7536)    2.1e+00   0.8077
    10   (7.4536, 4.5230)    1.6e-01   0.7648
    20   (7.6122, 4.5847)    7.1e-04   0.7613
    50   (7.6130, 4.5849)    5.4e-11   0.7613
   the Riccati recursion from P_N = Q gives the same K_N (to 1e-10): True
   with the terminal cost Qf = P, K_N = K for every N (to 1e-10): True
4. The first plan from x0 = (2, 0), |u| <= 1, N = 20; unconstrained, u0 would be -15.224
   plan: -1 (x14), -0.564, 0.878, 1 (x3), 0.85
   projected gradient in NumPy agrees with L-BFGS-B (to 1e-6): True
   KKT: 14 inputs at -1, gradient >= 0.040; 3 at +1, gradient <= -0.009; 3 inside, |gradient| < 1e-6: True
5. Closed loop for 10 s (100 steps): the cost counts x'Qx + u'Ru at every step
   start       controller     max |u|   overshoot (m)   cost
   (1.0, 0.0)  MPC             1.000       0.0040     9.016
   (1.0, 0.0)  clipped LQR     1.000       0.0092     9.019
   (1.0, 0.0)  LQR             7.613       0.0045     6.023
   (2.0, 0.0)  MPC             1.000       0.0370    47.527
   (2.0, 0.0)  clipped LQR     1.000       0.3665    49.072
   (2.0, 0.0)  LQR            15.226       0.0091    24.090
   from (2, 0), terminal cost Q: |u| = 1 up to step 26, then |u + Kx| <= 5.8e-05
   from (2, 0), terminal cost P: |u| = 1 up to step 26, then |u + Kx| <= 1e-10
6. The queue as a regulator, h = 1 s: x = q - 20, u = n - lambda/mu, x[k+1] = x[k] - 10 u[k]; Q = 1, R = 100
   P = 1.618034, K = -0.061803, closed-loop pole 0.381966
   150 arrivals/s, 1 <= n <= 12, from q = 20: every planned n is 12: True; queue after 20 s: 620
```
:::

The discretisation and the LQR gain agree with python-control. The table is the convergence of value iteration seen from the controller's side: a short horizon gives a weak, slow gain, and by 20 steps, 2 s, the gain is within $7.1\times10^{-4}$ of LQR's; with the terminal cost $P$ the gain is LQR's at every horizon. The constrained plan passes its KKT test and agrees with the projected gradient. In closed loop, MPC and the clipped LQR both respect the limit. MPC's advantage over clipping is larger in the run where the limit binds for longer. Once the unconstrained plan stays inside the limits, MPC with terminal weight $P$ agrees with LQR to rounding error. When demand exceeds the capacity of the allowed replicas, the plan uses every replica available. The input box is still non-empty even though the queue must grow.

## Elsewhere on this site {#elsewhere}

[Mathematical Foundations, Module 20](../math/module_20_EN.html#s3) states the KKT conditions used to certify the plan, and [its projected gradient section](../math/module_20_EN.html#s6) solves a complete quadratic programme the way `projected_gradient` does. [Reinforcement Learning, Module 11](../rl/module_11_EN.html#mcts) plans at decision time with tree search, and [its AlphaZero section](../rl/module_11_EN.html#alphazero) evaluates the leaves of the search with a learned value, as MPC evaluates the end of its horizon with $x^\top Px$; [its Module 3](../rl/module_03_EN.html#iteration) runs the value iteration whose convergence the table of $K_N$ shows. [Linear Algebra, Module 10](../linear-algebra/module_10_EN.html#forms) explains why a positive definite $H$ makes the cost a bowl with one bottom. In this series, [Module 4](module_04_EN.html) met saturation as integral windup, [Module 7](module_07_EN.html) derived the zero-order hold, [Module 9](module_09_EN.html) derived the Riccati recursion and the golden-ratio regulator, and [Module 12](module_12_EN.html) puts MPC in charge of an autoscaler whose replicas take 30 s to start.

## Exercises {#exercises}

:::: exercise A horizon of one step {#ex-11-1} ★
Show that the one-step MPC gain is $K_1=(B^\top QB+R)^{-1}B^\top QA$, compute it for the double integrator, and decide whether the closed loop is stable. How long does its slowest mode take to shrink by a factor $e$, compared with LQR's?
::: solution
With $N=1$ the cost is $x_1^\top Qx_1+u_0^\top Ru_0$ with $x_1=Ax_0+Bu_0$. Its gradient in $u_0$ is $2B^\top Q(Ax_0+Bu_0)+2Ru_0$, which vanishes at $u_0=-(B^\top QB+R)^{-1}B^\top QAx_0$. Here $B^\top QB+R=0.005^2+0.1\times0.1^2+0.01=0.011025$ and $B^\top QA=(0.005,\ 0.0105)$, so $K_1=(200/441,\ 20/21)=(0.4535,\ 0.9524)$, the first row of the compute block's table. The closed-loop matrix $A-BK_1$ has determinant $400/441$ and complex eigenvalues, so both have modulus $\sqrt{400/441}=20/21=0.9524<1$: stable. The envelope shrinks by $e$ in $-h/\ln(20/21)=2.05$ s, against $-h/\ln0.7613=0.367$ s for LQR, more than five times faster. A one-step plan sees only the next state. In 0.1 s the acceleration changes the velocity by $0.1u$ but contributes only $0.005u$ to the position, so the controller mostly damps the velocity and lets the position drift back slowly.
```check
Bt_ = Bd_.T
den1_ = (Bt_*Q_*Bd_ + R_)[0, 0]
same(den1_, Rational(11025, 1000000))
same(Bt_*Q_*Ad_, Matrix([[Rational(5, 1000), Rational(105, 10000)]]))
K1_ = (Bt_*Q_*Ad_)/den1_
same(K1_, Matrix([[Rational(200, 441), Rational(20, 21)]]))
rounds(K1_[0], "0.4535")
rounds(K1_[1], "0.9524")
Acl1_ = Ad_ - Bd_*K1_
same(Acl1_.det(), Rational(400, 441))
ev1_ = list(Acl1_.eigenvals().keys())
holds(all(im(e_) != 0 for e_ in ev1_))
same([simplify(Abs(e_)) for e_ in ev1_], [Rational(20, 21), Rational(20, 21)])
rounds(-Rational(1, 10)/log(Rational(20, 21)), "2.05")
rounds(-Rational(1, 10)/log(Float("0.761295797")), "0.367")
holds(-Rational(1, 10)/log(Rational(20, 21)) > 5*(-Rational(1, 10)/log(Float("0.761295797"))))
```
:::
::::

:::: exercise When MPC is LQR from the first step {#ex-11-2} ★★
The cart starts at rest at position $p_0$. Below which $|p_0|$ does MPC with the terminal cost $P$ apply exactly the LQR inputs from the very first step, with $|u|\le1$? Why does the same not hold with $Q_f=Q$ and $N=20$? Along the LQR trajectory from $(1,0)$ the inputs are $-7.613$, $-3.833$, $-1.350$, and the maximum magnitude from then on is approximately 1.632.
::: solution
With $Q_f=P$ the unconstrained plan is the LQR trajectory itself, since $K_N=K$ at every step of the plan. If every input on it satisfies $|u_k|\le1$, that plan lies in the box, and a minimiser over all plans that lies in the box is also the minimiser over the box: the constraint changes nothing. LQR is linear, so from $(p_0,0)$ every input scales with $p_0$, and the largest is the first, $7.613|p_0|$. Writing $K=(k_p,k_v)$, the plan is admissible exactly when $|k_p p_0|\le1$, that is $|p_0|\le1/|k_p|\approx0.1314$ m; MPC then applies $-Kx$ at the first step and every later one. With $Q_f=Q$ the unconstrained plan's first input is $-K_{20}x_0$, and $K_{20}=(7.6122,\ 4.5847)$ differs from $K$ by $7.1\times10^{-4}$, so even when constraints are inactive, a nonzero starting position generally gives a different first input. Saturation can make the two inputs coincide.
```check
import numpy as np_
import scipy.linalg as sla_
A_np_ = np_.array([[1, 0.1], [0, 1.0]])
B_np_ = np_.array([[0.005], [0.1]])
P_np_ = sla_.solve_discrete_are(A_np_, B_np_, np_.diag([1, 0.1]), np_.array([[0.01]]))
K_np_ = np_.linalg.solve(0.01 + B_np_.T @ P_np_ @ B_np_, B_np_.T @ P_np_ @ A_np_)
xs_ = np_.array([1.0, 0.0])
us_ = []
for _ in range(300):
    us_.append(float((-K_np_ @ xs_)[0]))
    xs_ = (A_np_ - B_np_ @ K_np_) @ xs_
rounds(us_[0], "-7.613")
rounds(us_[1], "-3.833")
rounds(us_[2], "-1.350")
rounds(max(abs(v_) for v_ in us_[3:]), "1.632")
holds(max(abs(v_) for v_ in us_[1:]) < abs(us_[0]))
rounds(1/abs(us_[0]), "0.1314")
rounds(K_np_[0, 0], "7.6130")
rounds(K_np_[0, 1], "4.5849")
```
:::
::::

:::: exercise Why the terminal cost makes any horizon exact {#ex-11-3} ★★★
Use the Riccati recursion of Module 9, $K_k=(R+B^\top P_{k+1}B)^{-1}B^\top P_{k+1}A$ and $P_k=Q+A^\top P_{k+1}(A-BK_k)$, to prove that if $Q_f=P$, the solution of the DARE, then the first gain of the $N$-step problem is the LQR gain $K$ for every $N$. Then explain why, whenever the unconstrained plan respects the bounds over the current horizon, constrained MPC applies $-Kx$ at this step. Does this alone guarantee agreement at the next step? Check the DARE's fixed point for the double integrator.
::: solution
Start the recursion at $P_N=Q_f=P$. Its first step gives $K_{N-1}=(R+B^\top PB)^{-1}B^\top PA$, which is the LQR gain $K$ by definition, and $P_{N-1}=Q+A^\top P(A-BK)$. The DARE in Module 9's form says that this is $P$ again. So $P_{N-1}=P$, and by induction $P_k=P$ and $K_k=K$ for every $k$: the $N$-step problem's gains are all $K$, its first gain included, whatever $N$ is. In words, $x_N^\top Px_N$ is the exact optimal cost of every step after the horizon, so the $N$-step problem with this terminal cost is the infinite-horizon problem.

With constraints, write $U^\circ$ for the unconstrained plan, which is the LQR trajectory from the current state. If $U^\circ$ respects the box, it minimises $J$ over all plans and lies in the box, so it also minimises $J$ over the box: MPC applies its first input, $-Kx$. The next horizon adds one new input. Its feasibility needs checking. For example, take the double integrator with $N=1$, $|u|\le1$, $K=(k_p,k_v)$ and $x_0=(-2k_v/k_p,2)$. The LQR input is zero now, but the cart travels 0.2 m in one step. Its next LQR input is $-0.2k_p\approx-1.523$, outside the box. Agreement at every later step follows if the **entire future** LQR trajectory respects the bounds and the model is exact. In the 2 m simulation agreement to $10^{-10}$ from step 27 onward is a numerical observation. The check confirms that $P=Q+A^\top P(A-BK)$ holds for the double integrator to $10^{-12}$, and that the one-step gain with $Q_f=P$ is $K$.
```check
Pfix_ = np_.diag([1, 0.1]) + A_np_.T @ P_np_ @ (A_np_ - B_np_ @ K_np_)
k_pos_, k_vel_ = K_np_.ravel()
xc_ = np_.array([-2 * k_vel_ / k_pos_, 2.0])
holds(abs((K_np_ @ xc_).item()) < 1e-12)
rounds((-K_np_ @ A_np_ @ xc_).item(), "-1.523")
holds(float(np_.abs(Pfix_ - P_np_).max()) < 1e-12)
K1P_ = np_.linalg.solve(0.01 + B_np_.T @ P_np_ @ B_np_, B_np_.T @ P_np_ @ A_np_)
holds(float(np_.abs(K1P_ - K_np_).max()) < 1e-12)
rounds(P_np_[0, 0], "6.0225")
rounds(4*P_np_[0, 0], "24.090")
```
:::
::::

## Check yourself {#quiz}

```quiz
? At each sample, what does a model predictive controller apply?
- [ ] The whole optimal input sequence, one input per sample until it runs out
- [x] The first input of the optimal plan, before measuring again and planning anew
- [ ] The average of the planned inputs
> The plan is recomputed from the measured state at every sample; that repeated measurement is the feedback.

? With no active constraints and the DARE's solution $P$ as terminal cost, what is the gain of a one-step MPC?
- [ ] A weaker gain that approaches LQR's as the horizon grows
- [x] Exactly the LQR gain
- [ ] Zero, since one step is too short to plan
> The Riccati recursion started at its fixed point stays there, so every gain of the plan is $K$. With $Q_f=Q$, $K_1$ is much weaker: $(0.4535,\ 0.9524)$ against $(7.6130,\ 4.5849)$.

? Why is a cap on replicas a safer constraint for an MPC than a cap on the queue length?
- [x] The controller can choose a replica count within the allowed range, but a surge can make a hard queue limit impossible to satisfy over the horizon
- [ ] Queue caps make the cost non-convex
- [ ] L-BFGS-B cannot handle more than one constraint
> At 150 requests per second and 12 replicas, the queue passes 100 at the third step whatever the plan; constraints on states are usually softened into penalties.
```
