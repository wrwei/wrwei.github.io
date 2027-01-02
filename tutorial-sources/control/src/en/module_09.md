---
title: The linear quadratic regulator
part: 3
minutes: 90
needs: Modules 6, 7 and 8; [Reinforcement Learning, Modules 2](../rl/module_02_EN.html) and [3](../rl/module_03_EN.html), help
lead: State what a good response costs as a quadratic, get the best linear feedback from a Riccati equation that dynamic programming derives, and use the guarantees that come with it, including its place as the benchmark for learned controllers.
goals:
  - Derive the Riccati recursion by dynamic programming and run it as value iteration; for x[k+1] = x[k] + u[k] with unit weights it climbs through ratios of Fibonacci numbers to the golden ratio, 1.618
  - Compute LQR gains with loops.py, SciPy and python-control, choose the weights by Bryson's rule for Gymnasium's CartPole, and show that the cost-to-go is a Lyapunov function of the closed loop
  - Check on a loop broken at the plant input that continuous single-input LQR keeps a phase margin of at least 60° and a gain margin from 1/2 to infinity (62.96° and 0.2362 for the CartPole), and measure learned controllers against the LQR optimum, as Recht's survey does
---

[Module 8](module_08_EN.html) put the CartPole's closed-loop poles where we chose, and [Module 4](module_04_EN.html) tuned a PID by rules; neither says where the poles ought to go. The **linear quadratic regulator** (LQR) answers a different question: what does a response cost? Penalise the state's distance from where you want it and the effort spent getting it there, each squared and weighted, and find the inputs that make the total smallest. The answer turns out to be linear state feedback, $u=-Kx$, with $K$ from a Riccati equation that dynamic programming derives in a few lines: it is the value iteration of reinforcement learning, run on a problem where every value function is a quadratic form. This lesson derives it, computes it four ways, shows what the weights do and what the design guarantees, and ends where Recht's survey of reinforcement learning begins: because LQR's optimum is known exactly, it is the yardstick for any controller that learns.

## A quadratic cost and the Riccati equation {#riccati}

Take a sampled plant $x_{k+1}=Ax_k+Bu_k$ and the cost of $N$ steps,
$$
J=\sum_{k=0}^{N-1}\big(x_k^\top Qx_k+u_k^\top Ru_k\big)+x_N^\top Q_fx_N .
$$
$Q$ and $Q_f$ are symmetric and positive semidefinite ($x^\top Qx\ge0$ for every $x$), and $R$ is symmetric positive definite ($u^\top Ru>0$ for every $u\ne0$): the quadratic forms of [Linear Algebra, Module 10](../linear-algebra/module_10_EN.html#forms). $Q$ says which deviations of the state matter and how much; $R$ prices the input. For diagonal weights, a large diagonal entry of $R$ makes the controller frugal with that input, a large diagonal entry of $Q$ makes it aggressive about that state.

Dynamic programming solves the problem backwards. Let the **cost-to-go** $V_k(x)$ be the least cost of the remaining steps from state $x$ at step $k$. At the end $V_N(x)=x^\top Q_fx$, and one step earlier the best input balances this step's cost against the cost-to-go from where it leads:
$$
\begin{aligned}
V_k(x)=\min_u\big[&x^\top Qx+u^\top Ru\\
&+V_{k+1}(Ax+Bu)\big].
\end{aligned}
$$
Suppose $V_{k+1}(x)=x^\top P_{k+1}x$, which is true at $k+1=N$ with $P_N=Q_f$. The bracket is then a quadratic in $u$ whose Hessian $2(R+B^\top P_{k+1}B)$ is positive definite, and setting its gradient $2Ru+2B^\top P_{k+1}(Ax+Bu)$ to zero gives
$$
\begin{aligned}
u&=-K_kx,\\
K_k&=(R+B^\top P_{k+1}B)^{-1}B^\top P_{k+1}A .
\end{aligned}
$$
Put back, the minimum is again a quadratic form, $V_k(x)=x^\top P_kx$, with
$$
P_k=Q+A^\top P_{k+1}(A-BK_k),
$$
the **Riccati recursion**. Nobody chose a linear controller: the best input is linear state feedback because the cost is quadratic and the plant linear.

Each step of the recursion is one sweep of value iteration ([Reinforcement Learning, Module 3](../rl/module_03_EN.html#iteration)) on a problem with continuous states and actions: costs instead of rewards, a minimum instead of a maximum, no discount, no transition probabilities, and a value function that one matrix holds exactly, because a quadratic goes in and a quadratic comes out. $P_k$ is the cost-to-go with $N-k$ steps left. Run it for longer horizons and $P_k$ settles to a fixed point $P$, the solution of the **discrete algebraic Riccati equation** (DARE),
$$
\begin{aligned}
P={}&Q+A^\top PA\\
&-A^\top PB(R+B^\top PB)^{-1}B^\top PA,
\end{aligned}
$$
and the gain becomes a constant $K$: the infinite-horizon LQR. Reinforcement learning proved its convergence by a contraction with factor $\gamma<1$ ([Module 3](../rl/module_03_EN.html#contraction)); here there is no discount, and what makes the recursion converge instead is that the plant can be stabilised, $(A,B)$ **stabilisable**, and that every nondecaying mode of $A$, including one with $\lvert\lambda\rvert=1$, shows up in the state cost, $(A,Q^{1/2})$ **detectable**. Then the fixed point is the one positive semidefinite $P$ whose gain puts every eigenvalue of $A-BK$ inside the unit circle. SciPy's `solve_discrete_are` does not iterate: by its documentation, it finds the stable invariant subspace of a matrix pencil with a QZ decomposition, and `loops.dlqr` calls it.

In continuous time, with $\dot x=Ax+Bu$ and the cost $\int_0^\infty(x^\top Qx+u^\top Ru)\,dt$, apply the same argument to a short interval $dt$: the cost-to-go is the cost of the interval, $(x^\top Qx+u^\top Ru)\,dt$, plus the cost-to-go from $x+\dot x\,dt$. With $V(x)=x^\top Px$ and $V(x+\dot x\,dt)\approx V(x)+2x^\top P\dot x\,dt$, cancelling $V(x)$ and dividing by $dt$ leaves
$$
0=\min_u\big[x^\top Qx+u^\top Ru+2x^\top P\dot x\big].
$$
The gradient in $u$, $2Ru+2B^\top Px$, vanishes at $u=-Kx$ with $K=R^{-1}B^\top P$, and putting that back, $P$ solves the **continuous algebraic Riccati equation** (CARE)
$$
A^\top P+PA-PBR^{-1}B^\top P+Q=0 .
$$
For the continuous problem assume stabilisability and detectability as above, now testing modes with $\operatorname{Re}\lambda\ge0$. Use the stabilising solution of the CARE. Then python-control's `lqr` and `dlqr` return $K$, $P$ and the closed-loop eigenvalues; without the optional Slycot library, which is not installed here, both call SciPy's solvers, as `loops.lqr` and `loops.dlqr` do. Multiplying $Q$ and $R$ by the same $\rho>0$ keeps $K$ and the closed-loop poles unchanged, since the inputs that minimise $J$ also minimise $\rho J$. Both $P$ and the optimal cost scale by $\rho$.

::: example Value iteration to the golden ratio
Take the scalar integrator $x_{k+1}=x_k+u_k$ with $Q=R=Q_f=1$. Then $K=p/(1+p)$ and a sweep is $p\leftarrow1+p-p^2/(1+p)=(1+2p)/(1+p)$. From $p=1$ the sweeps give $3/2$, $8/5$, $21/13$, $55/34$, $144/89$: ratios of Fibonacci numbers, $F_{2k+2}/F_{2k+1}$. The fixed point solves $p(1+p)=1+2p$, that is $p^2-p-1=0$, so $p=\varphi=(1+\sqrt5)/2=1.618$, the golden ratio. The gain is $K=\varphi/(1+\varphi)=1/\varphi=0.618$, because $1+\varphi=\varphi^2$, and the closed loop is $x_{k+1}=(1-1/\varphi)x_k=x_k/\varphi^2=0.382\,x_k$. Each sweep shrinks the error of $p$ by a factor that tends to $1/\varphi^4=0.146$, the square of that pole. For example, after five sweeps $p=1.617978$, $5.6\times10^{-5}$ below $\varphi$, and the last sweep cut the error by 0.146.
```check
p_ = [Integer(1)]
for _ in range(5):
    p_.append((1 + 2*p_[-1])/(1 + p_[-1]))
same(p_, [1, Rational(3, 2), Rational(8, 5), Rational(21, 13), Rational(55, 34), Rational(144, 89)])
same(p_, [fibonacci(2*j_ + 2)/fibonacci(2*j_ + 1) for j_ in range(6)])
same(1 + p_[2] - p_[2]**2/(1 + p_[2]), p_[3])
phi_ = (1 + sqrt(5))/2
same(phi_*(1 + phi_), 1 + 2*phi_)
same(phi_**2 - phi_ - 1, 0)
rounds(phi_, "1.618")
same(1 + phi_, phi_**2)
same(phi_/(1 + phi_), 1/phi_)
rounds(1/phi_, "0.618")
same(1 - 1/phi_, 1/phi_**2)
rounds(1/phi_**2, "0.382")
rounds(phi_**-4, "0.146")
rounds(p_[5], "1.617978")
rounds(phi_ - p_[5], "5.6e-5")
rounds((phi_ - p_[5])/(phi_ - p_[4]), "0.146")
```
:::

::: example The double integrator by hand
A mass pushed by a force, $\ddot y=u$, has $A=\begin{bmatrix}0&1\\0&0\end{bmatrix}$ and $B=\begin{bmatrix}0\\1\end{bmatrix}$. With $Q=I$ and $R=1$, write $P=\begin{bmatrix}p_1&p_2\\p_2&p_3\end{bmatrix}$; the CARE's three distinct entries are $1-p_2^2=0$, $p_1-p_2p_3=0$ and $2p_2+1-p_3^2=0$. They have two real solutions, $p_2=1$ with $p_1=p_3=\pm\sqrt3$, and only the positive one makes $P$ positive definite: $p_1=p_3=\sqrt3$. So $K=B^\top P=(1,\sqrt3)=(1,1.732)$, and the closed loop's characteristic polynomial is $s^2+\sqrt3\,s+1$: natural frequency 1 rad/s and damping ratio $\sqrt3/2=0.866$. The weights chose the damping; nobody placed a pole.
```check
p1_, p2_, p3_ = symbols('p1_ p2_ p3_', real=True)
A9_ = Matrix([[0, 1], [0, 0]])
B9_ = Matrix([0, 1])
Pg_ = Matrix([[p1_, p2_], [p2_, p3_]])
care_ = A9_.T*Pg_ + Pg_*A9_ - Pg_*B9_*B9_.T*Pg_ + eye(2)
sols_ = solve([care_[0, 0], care_[0, 1], care_[1, 1]], [p1_, p2_, p3_], dict=True)
same(len(sols_), 2)
pd_ = [sl for sl in sols_ if Matrix([[sl[p1_], sl[p2_]], [sl[p2_], sl[p3_]]]).is_positive_definite]
same(len(pd_), 1)
same([pd_[0][p1_], pd_[0][p2_], pd_[0][p3_]], [sqrt(3), 1, sqrt(3)])
P9_ = Matrix([[sqrt(3), 1], [1, sqrt(3)]])
same(A9_.T*P9_ + P9_*A9_ - P9_*B9_*B9_.T*P9_ + eye(2), zeros(2, 2))
K9_ = B9_.T*P9_
same(K9_, Matrix([[1, sqrt(3)]]))
rounds(sqrt(3), "1.732")
s9_ = symbols('s9_')
same((s9_*eye(2) - (A9_ - B9_*K9_)).det(), s9_**2 + sqrt(3)*s9_ + 1)
rounds(sqrt(3)/2, "0.866")
```
:::

## Weights, stability and margins {#guarantees}

The weights are the design. A rule of thumb known as **Bryson's rule** is a good first guess: divide each variable by the largest value you would tolerate, $Q_{ii}=1/x_{i,\max}^2$ and $R_{jj}=1/u_{j,\max}^2$, so that each term of the cost is 1 when its variable reaches its limit; then adjust by looking at the response. It is a starting point, not a theorem. Gymnasium's CartPole states its own limits: an episode fails when the cart leaves $\pm2.4$ m or the pole leans more than 12°, and the force is 10 N. With the velocities left out of the cost (a weight of zero says "I don't mind"), Bryson's rule gives
$$
\begin{aligned}
Q&=\operatorname{diag}\!\big(\tfrac1{2.4^2},0,\tfrac1{0.2094^2},0\big),\\
R&=1/10^2 .
\end{aligned}
$$
The compute block finds $K=(-4.167,-7.396,-75.115,-14.874)$, with SciPy and python-control agreeing to within $10^{-11}$, and closed-loop eigenvalues $-6.613\pm5.291j$ and $-0.663\pm0.628j$. Multiplying $R$ by $\rho$ trades effort for speed. From a pole $0.1$ rad off vertical, $\rho=0.1$ needs a peak force of 19.18 N, more than Gymnasium allows, and brings the angle within 0.01 rad in 0.71 s; $\rho=1$ needs 7.51 N and 1.22 s; $\rho=10$ needs 3.83 N and 1.85 s, and lets the cart wander 0.262 m instead of 0.156 m.

The cost-to-go certifies stability. Here we use a **Lyapunov function** that vanishes at equilibrium, is positive elsewhere and never increases along trajectories. For a positive definite quadratic form, convergence of the function to zero implies convergence of the state to the equilibrium. For the LQR loop, take $V(x)=x^\top Px$. With $K=R^{-1}B^\top P$ the CARE can be rearranged as
$$
\begin{aligned}
(A-BK)^\top P&+P(A-BK)\\
&=-(Q+K^\top RK),
\end{aligned}
$$
so along the closed loop $\dot V=-(x^\top Qx+u^\top Ru)$: $V$ falls at exactly the rate the cost accrues, and integrating gives $\int_0^\infty(x^\top Qx+u^\top Ru)\,dt=x_0^\top Px_0$. In discrete time, $V(x_k)-V(x_{k+1})=x_k^\top Qx_k+u_k^\top Ru_k$. $P$ is positive definite when every motion of the state eventually shows up in $x^\top Qx$, which holds for the CartPole: from the position and the angle, the velocities follow. With zero weights on the velocities the rate of decrease is zero at some states, but no trajectory other than rest can stay at them, so $V$ still falls to zero. The compute block checks all of this: $P$'s smallest eigenvalue is 0.0164, the largest absolute entry of the residual is below $10^{-10}$, and from the tilted pole $V(x_0)=0.063146$ while the trapezoidal estimate of the cost over 10 s is 0.063147. The slight excess is quadrature error. The exact cost over those 10 s is $V(x_0)-V(x(10))$, with $V(x(10))\approx4.3\times10^{-8}$.

The best-known guarantee is robustness. Break the loop at the plant input: cut the wire that carries $u$ into the cart, and follow a signal injected there through the plant and back through the gain. That loop is $L(s)=K\Phi(s)B$ with $\Phi(s)=(sI-A)^{-1}$; the minus sign of $u=-Kx$ is the loop's negative feedback. For continuous-time LQR with one input, multiply the CARE, written as $(-sI-A^\top)P+P(sI-A)=Q-PBR^{-1}B^\top P$, by $B^\top\Phi(-s)^\top$ on the left and $\Phi(s)B$ on the right, use $B^\top P=RK$, add $R$ to both sides and set $s=j\omega$. What comes out is the **return difference equality** of Kalman's "When is a linear control system optimal?" (Kalman, 1964):
$$
\begin{aligned}
|1+L(j\omega)|^2&=1+\tfrac1R\big\lVert Q^{1/2}\Phi(j\omega)B\big\rVert^2\\
&\ge1 .
\end{aligned}
$$
The Nyquist curve of $L$ ([Module 6](module_06_EN.html)) never enters the disc of radius 1 around $-1$, and two margins follow by geometry. Where $|L|=1$, the point $L(j\omega)$ is on the unit circle around 0 and outside the disc around $-1$; the two circles cross at angles $\pm120°$, so the phase there is at least 60° away from $-180°$: a **phase margin of at least 60°**. And the disc contains the real segment from $-2$ to 0. Multiplying the loop by a gain $k>0$ moves the critical point to $-1/k$, which stays inside that segment for every $k>1/2$; the curve never crosses the segment, so it encircles $-1/k$ exactly as often as $-1$, and the loop stays stable: a **gain margin from 1/2 to infinity**. Both hold for any $Q\ge0$ and $R>0$ and any plant whose LQR loop is stable (stabilisable and detectable, as above), as long as the whole state is measured and fed back.

For the CartPole the compute block finds the smallest return difference over $10^{-3}$ to $10^4$ rad/s to be 1.000000, reached at high frequency; the loop stays stable for every input gain above 0.2362, which python-control reports as a gain margin of 0.2362 because the open loop is unstable and reducing the gain is what breaks it; and the phase margin is 62.96° at 14.714 rad/s, confirmed by multiplying the input by $e^{-j\varphi}$ and finding the largest $\varphi$ before an eigenvalue crosses. Both are inside the guarantee, the phase margin close to its bound. Three things the guarantee does not cover. It needs the full state: with an observer or a Kalman filter in the loop it disappears ([Module 10](module_10_EN.html#lqg)). It is a continuous-time result: the discrete-time LQR designed for a zero-order hold at Gymnasium's 0.02 s sample period has a minimum $|1+L|$ of about 0.8646 and goes unstable if the input gain exceeds 7.39. And a phase margin is not a delay margin: a delay $\tau$ costs $\omega\tau$ of phase, and this loop crosses over at 14.71 rad/s, so its 62.96° buys only 74.7 ms of delay (Exercise 9.3).

::: example Bryson's weights and the force they ask for
The CartPole's limits give $Q_{11}=1/2.4^2=0.1736$, $Q_{33}=1/0.2094^2=22.80$ (12° is 0.2094 rad) and $R=0.01$. The first entry of the gain is exactly $\sqrt{Q_{11}/R}=10/2.4=4.167$ in size, whatever the rest of the system, because the first column of $A$ is zero (Exercise 9.2). The pole tilted by 0.1 rad first asks for $75.115\times0.1=7.51$ N, the peak force of the $\rho=1$ design and inside Gymnasium's 10 N: the rule put the effort on the scale it was asked to. Holding the tilt would cost $Q_{33}\times0.1^2=0.228$ per second; the whole correction costs $V(x_0)=0.0631$, what 0.28 s of tilt would.
```check
q11_ = 1/Rational(24, 10)**2
q33_ = 1/(12*pi/180)**2
r11_ = Rational(1, 100)
rounds(q11_, "0.1736")
rounds(12*pi/180, "0.2094")
rounds(q33_, "22.80")
same(sqrt(q11_/r11_), Rational(25, 6))
same(Rational(10, 1)/Rational(24, 10), Rational(25, 6))
rounds(sqrt(q11_/r11_), "4.167")
rounds(Rational(75115, 1000)*Rational(1, 10), "7.51")
holds(Rational(751, 100) < 10)
rounds(q33_*Rational(1, 100), "0.228")
rounds(Rational(63146, 10**6), "0.0631")
rounds(Rational(63146, 10**6)/(q33_*Rational(1, 100)), "0.28")
```
:::

::: example The golden ratio's Lyapunov function
In the scalar example, $V(x)=\varphi x^2$, the input is $u=-x/\varphi$ and the next state is $x/\varphi^2$. The drop in $V$ over one step is $\varphi x^2(1-\varphi^{-4})$, and the step's cost is $x^2+x^2/\varphi^2=x^2(1+\varphi^{-2})$; the two are equal, since $\varphi-\varphi^{-3}=1+\varphi^{-2}$. Summing the costs from $x_0=1$ gives the geometric series $(1+\varphi^{-2})\sum_k\varphi^{-4k}=(1+\varphi^{-2})/(1-\varphi^{-4})=\varphi=V(1)$: the cost-to-go is the total cost, and it falls by each step's share of it.
```check
phi_ = (1 + sqrt(5))/2
same(phi_*(1 - phi_**-4), 1 + phi_**-2)
same(phi_ - phi_**-3, 1 + phi_**-2)
same((1 + phi_**-2)/(1 - phi_**-4), phi_)
x_ = symbols('x_')
V_ = lambda z_: phi_*z_**2
same(V_(x_) - V_(x_/phi_**2), x_**2 + (x_/phi_)**2)
```
:::

::: example Why the disc gives 60° and 1/2
The unit circles around 0 and $-1$ cross at $-\tfrac12\pm j\tfrac{\sqrt3}2$, at angles $\pm120°$ from the positive real axis, so a point of $L$ with $|L|=1$ outside the disc has a phase at least $180°-120°=60°$ from $-180°$. On the negative real axis, $L=-a$ with $a>0$ is outside the disc only if $|1-a|\ge1$, that is $a\ge2$. For the double integrator above, $L(s)=(\sqrt3\,s+1)/s^2$ and $\Phi(j\omega)B=\big(1/(j\omega)^2,\,1/(j\omega)\big)$, and both sides of the equality are $1+(1+\omega^2)/\omega^4$. For the CartPole, $62.96°\ge60°$ and $0.2362\le\tfrac12$, and the delay that uses up the phase margin at 14.714 rad/s is $62.96°$ in radians, 1.0989, divided by 14.714: 74.7 ms.
```check
z_ = Rational(-1, 2) + I*sqrt(3)/2
same(Abs(z_), 1)
same(Abs(z_ + 1), 1)
same(arg(z_), 2*pi/3)
same(180 - 120, 60)
a_ = symbols('a_', positive=True)
same(solveset(Abs(1 - a_) < 1, a_, Interval.open(0, oo)), Interval.open(0, 2))
w_ = symbols('w_', positive=True)
L9_ = (sqrt(3)*I*w_ + 1)/(I*w_)**2
lhs_ = expand(simplify((1 + L9_)*(1 + conjugate(L9_))))
rhs_ = 1 + Abs(1/(I*w_)**2)**2 + Abs(1/(I*w_))**2
same(lhs_, 1 + (1 + w_**2)/w_**4)
same(rhs_, 1 + (1 + w_**2)/w_**4)
holds(Rational(6296, 100) >= 60 and Rational(2362, 10000) <= Rational(1, 2))
rounds(Rational(6296, 100)*pi/180, "1.0989")
rounds(Rational(6296, 100)*pi/180/Rational(14714, 1000)*1000, "74.7")
```
:::

## LQR as the benchmark for learned controllers {#benchmark}

Recht's survey "A Tour of Reinforcement Learning: The View from Continuous Control" (Recht, 2018, arXiv 1806.09460) treats reinforcement learning as optimal control with unknown dynamics, and makes LQR its test case. Section 4 argues for it as the simplest non-trivial optimal control problem, convex quadratic costs with linear dynamics, and observes that if a complicated method fails on a simple problem, that indicates a flaw in the method; when $A$ and $B$ are known the answer is the DARE (his equation 4.2, with $M$ for our $P$), and his Section 4 also notes that dynamic programming derives it, as above. So a learning method's controller can be scored exactly, by its cost $J$ against the optimum $J^*$.

Section 5.1 runs that comparison on a sampled double integrator, $x_{t+1}=\begin{bmatrix}1&1\\0&1\end{bmatrix}x_t+\begin{bmatrix}0\\1\end{bmatrix}u_t$, steered from $x_0=(-1,0)$ with $Q=\operatorname{diag}(1,0)$, process noise of covariance $10^{-4}I$ and training episodes of 10 steps. Fitting $A$ and $B$ by least squares ([Linear Algebra, Module 8](../linear-algebra/module_08_EN.html#least-squares)) from one 10-sample episode driven by white noise gave, in Recht's words, an estimate "correct to 3 digits of precision", and solving the DARE for the fitted model (**nominal control**, also called certainty equivalence) gave a nearly optimal controller; policy gradient needed thousands of times as many samples. The compute block repeats the experiment with $R=1$, since the survey leaves its $R$ as "some scalar". Noise enters the training episodes. For evaluation, each gain is scored on the true, noise-free dynamics over an infinite horizon from $(-1,0)$, using the discrete Lyapunov equation. Persistent process noise here would give an infinite expected total undiscounted cost. The identification run starts from zero, whereas random search trains from $(-1,0)$. The optimum for evaluation is $K^*=(0.4805,1.2496)$ with $J^*=2.6005$. The least-squares model from one episode is off by at most 0.0034 in any entry, and its controller's cost is within $1.7\times10^{-5}$ of $J^*$ in relative terms. Pure random search, the two-point method of Recht's Section 3.3.3, which perturbs the gain along random directions and steps along the measured differences in cost, gets within $7.9\times10^{-2}$ after 800 samples, $9.7\times10^{-4}$ after 8,000 and $4.5\times10^{-4}$ after 16,000: still 26 times further from the optimum, with 1,600 times the data. It also stops improving: the directional differences estimate a gradient for the smoothed, finite-horizon training objective and are noisy, so with a fixed step the gain keeps wandering around $K^*$ instead of settling, and its last value, $(0.4961,1.2829)$, has overshot. The benchmark makes that visible; without $J^*$ you would see only a learning curve that flattens. And this run is a lucky one. From seeds 0 to 9 the same step of 0.02 turns the very first update into a gain that destabilises the loop 6 times out of 10: far from the optimum the cost differences are large, and one step jumps out of the stabilising gains. A step of 0.005 stays stable from all ten seeds but is still $1.2\times10^{-3}$ to $4.5\times10^{-3}$ from $J^*$ after 16,000 samples. Choosing a safe step needs to know how fast the cost changes with the gain, which is what a model would have said.

The CartPole makes the same point from the other side. By default Gymnasium's CartPole-v1 pays 1 per step. Its registration in `gymnasium/envs/__init__.py` sets a 500-step limit and a reward threshold of 475. Test the gain designed for the linear model with a zero-order hold on Gymnasium's nonlinear Euler dynamics. Use only the sign of the control signal. Push right with 10 N when $-Kx>0$ and left otherwise. In the compute block that policy lasts all 500 steps of 100 episodes from Gymnasium's random starts, the maximum return, where always pushing right lasts 8 to 11 steps. A learned policy that reaches 500 has matched a controller computed from the model in two lines, with no experience at all. That is what the benchmark is for: it tells you what a learned controller costs against what the physics allows, and what the data bought.

::: example Counting samples
Random search spends two episodes of 10 steps on each of its 4 directions per iteration, 80 samples, so 200 iterations use 16,000 samples, 1,600 times the nominal method's 10. The two relative gaps, $4.5\times10^{-4}$ and $1.7\times10^{-5}$, differ by a factor of 26. The optimal cost is the first entry of the DARE's solution, since $x_0=(-1,0)$; iterating the Riccati recursion gives $K^*=(0.4805,1.2496)$ and $J^*=2.6005$. A CartPole return of 500 clears the threshold of 475 by 25.
```check
same(2*10*4, 80)
same(200*80, 16000)
same(16000/10, 1600)
rounds(Rational(45, 10**5)/Rational(17, 10**6), "26")
A2_ = Matrix([[1, 1], [0, 1]])
B2_ = Matrix([0, 1])
Q2_ = diag(1, 0)
P2_ = Q2_.evalf(30)
for _ in range(200):
    K2_ = (Matrix([[1]]) + B2_.T*P2_*B2_).inv()*B2_.T*P2_*A2_
    P2_ = Q2_ + A2_.T*P2_*(A2_ - B2_*K2_)
rounds(K2_[0], "0.4805")
rounds(K2_[1], "1.2496")
x02_ = Matrix([-1, 0])
rounds((x02_.T*P2_*x02_)[0], "2.6005")
same(500 - 475, 25)
```
:::

::: compute LQR four ways, its margins, and learned controllers measured against it
The first block copies from `loops.py` the state-space helpers `as_ss` and `c2d_zoh`, the CartPole model (`CARTPOLE`, `cartpole_f`, `cartpole_linear`), the frequency response (`tf_eval`, `freqresp`, `margins`) and the optimal control functions `lqr`, `dlqr` and `riccati_recursion`. `margins` is the library's version for loops with unstable poles: the unwrapped phase of such a loop can start a whole turn away from the true one (the CartPole's starts at $0°$ instead of $-360°$), so it looks for crossings of any odd multiple of $-180°$ and reduces the phase margin to $[-180°,180°)$; for the stable loops of earlier lessons it gives the answers it always gave. The second block runs value iteration on the scalar example and on the CartPole, and compares it with SciPy and python-control in discrete and continuous time. The third varies the weights and checks the Lyapunov function; the fourth measures the margins at the plant input three ways; the fifth runs Gymnasium's CartPole and Recht's double integrator, with random search repeated from ten seeds and two step sizes.
```python
import math

import numpy as np
import scipy.linalg as sla
import scipy.optimize as sopt
import scipy.signal as sig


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
```
```python
import control as ct

# 1. Value iteration on x[k+1] = x[k] + u[k] with q = r = 1, from the terminal weight 1
for N in range(6):
    _, P = riccati_recursion([[1.0]], [[1.0]], np.eye(1), np.eye(1), N)
    print(f"N = {N}: p = {P[0, 0]:.6f}", end="   " if N % 3 < 2 else "\n")
print(f"golden ratio {(1 + math.sqrt(5)) / 2:.6f}")

# 2. The CartPole, with Bryson's weights (Gymnasium's limits: 2.4 m, 12 degrees, 10 N)
A, B = cartpole_linear()
Q = np.diag([1 / 2.4 ** 2, 0, 1 / math.radians(12) ** 2, 0])
R = np.array([[1 / 10 ** 2]])
h = CARTPOLE["tau"]
Ad, Bd = c2d_zoh(A, B, h)
Kd, Pd, Ed = dlqr(Ad, Bd, Q, R)                       # SciPy's DARE solver
P = Q.copy()                                          # value iteration until a sweep changes nothing
for sweeps in range(1, 100000):
    gains, P_next = riccati_recursion(Ad, Bd, Q, R, 1, Qf=P)
    if np.abs(P_next - P).max() < 1e-12 * np.abs(P).max():
        break
    P = P_next
Kdc, Pdc, _ = ct.dlqr(Ad, Bd, Q, R)
print("discrete, h = 0.02 s: K =", np.round(Kd, 3), " max |eigenvalue| =", round(np.abs(Ed).max(), 4))
assert np.abs(Kdc - Kd).max() < 1e-11
print(f"  value iteration: {sweeps} sweeps, differs from SciPy by {np.abs(gains[0] - Kd).max():.1e};"
      " python-control differs from SciPy by < 1e-11")
K, Pc, Ec = lqr(A, B, Q, R)                           # SciPy's CARE solver
Kc, Pcc, _ = ct.lqr(A, B, Q, R)
residual = A.T @ Pc + Pc @ A - Pc @ B @ np.linalg.solve(R, B.T @ Pc) + Q
print("continuous: K =", np.round(K, 3))
print("  eigenvalues", np.round(np.sort_complex(Ec), 3))
assert np.abs(residual).max() < 1e-10 and np.abs(Kc - K).max() < 1e-11
print("  max absolute CARE residual < 1e-10; gain difference from python-control < 1e-11")
for hs in (0.02, 0.002, 0.0002):                    # the sampled design tends to the continuous one
    Kh = dlqr(*c2d_zoh(A, B, hs), Q, R)[0]
    print(f"  discrete with h = {hs}: largest relative difference from K {np.abs(Kh - K).max() / np.abs(K).max():.1e}")
```
```output
N = 0: p = 1.000000   N = 1: p = 1.500000   N = 2: p = 1.600000
N = 3: p = 1.615385   N = 4: p = 1.617647   N = 5: p = 1.617978
golden ratio 1.618034
discrete, h = 0.02 s: K = [[ -3.603  -6.433 -67.06  -13.545]]  max |eigenvalue| = 0.9868
  value iteration: 891 sweeps, differs from SciPy by 1.2e-09; python-control differs from SciPy by < 1e-11
continuous: K = [[ -4.167  -7.396 -75.115 -14.874]]
  eigenvalues [-6.613-5.291j -6.613+5.291j -0.663-0.628j -0.663+0.628j]
  max absolute CARE residual < 1e-10; gain difference from python-control < 1e-11
  discrete with h = 0.02: largest relative difference from K 1.1e-01
  discrete with h = 0.002: largest relative difference from K 1.1e-02
  discrete with h = 0.0002: largest relative difference from K 1.1e-03
```
```python
# 3. The weights: Bryson's R scaled by rho, from a pole 0.1 rad off vertical (linear model, 10 s)
x0 = np.array([0.0, 0.0, 0.1, 0.0])
dt, T = 0.001, 10.0
t = np.arange(int(round(T / dt)) + 1) * dt
print(" rho   |u| peak   |x| peak   |theta| < 0.01 from   slowest pole")
for rho in (0.1, 1.0, 10.0):
    Kr, Pr, Er = lqr(A, B, Q, rho * R)
    Phi = sla.expm((A - B @ Kr) * dt)
    xs = np.empty((len(t), 4))
    xs[0] = x0
    for k in range(1, len(t)):
        xs[k] = Phi @ xs[k - 1]
    us = -xs @ Kr.T
    outside = np.nonzero(np.abs(xs[:, 2]) >= 0.01)[0]
    print(f"{rho:5}   {np.abs(us).max():6.2f} N   {np.abs(xs[:, 0]).max():6.3f} m   "
          f"{t[outside[-1] + 1]:8.2f} s           {Er.real.max():7.3f}")
    if rho == 1.0:
        traj, u1, P1 = xs, us, Pr

# 4. The cost-to-go x'Px as a Lyapunov function of the closed loop (rho = 1)
V = np.einsum("ki,ij,kj->k", traj, P1, traj)
stage = np.einsum("ki,ij,kj->k", traj, Q, traj) + (u1 ** 2)[:, 0] * R[0, 0]
Acl = A - B @ K
lyap = Acl.T @ P1 + P1 @ Acl + Q + K.T @ R @ K
assert np.abs(lyap).max() < 1e-10
print(f"P > 0: smallest eigenvalue {np.linalg.eigvalsh(P1).min():.4f}; max absolute Lyapunov residual < 1e-10")
print(f"V(x0) = {V[0]:.6f}; cost over 10 s by the trapezoid rule {np.trapezoid(stage, t):.6f}; V(x(10)) = {V[-1]:.1e}")
print("V never increases along the trajectory:", bool(np.all(np.diff(V) <= 1e-12)))
```
```output
 rho   |u| peak   |x| peak   |theta| < 0.01 from   slowest pole
  0.1    19.18 N    0.107 m       0.71 s            -0.671
  1.0     7.51 N    0.156 m       1.22 s            -0.663
 10.0     3.83 N    0.262 m       1.85 s            -0.599
P > 0: smallest eigenvalue 0.0164; max absolute Lyapunov residual < 1e-10
V(x0) = 0.063146; cost over 10 s by the trapezoid rule 0.063147; V(x(10)) = 4.3e-08
V never increases along the trajectory: True
```
```python
# 5. Margins at the plant input: L(s) = K (sI - A)^-1 B, the loop broken where u enters the cart
num, den = sig.ss2tf(A, B, K, np.zeros((1, 1)))
mine = margins(num[0], den)
gm, pm, sm, wpc, wgc, wms = ct.stability_margins(ct.ss(A, B, K, 0))
print(f"loops.margins:  gain margin {mine['gm']:.4f} at {mine['wpc']:.3f} rad/s,"
      f" phase margin {mine['pm']:.2f} deg at {mine['wgc']:.3f} rad/s")
print(f"python-control: gain margin {gm:.4f} at {wpc:.3f} rad/s, phase margin {pm:.2f} deg at {wgc:.3f} rad/s")
w = np.logspace(-3, 4, 70001)
ret = np.abs(1 + np.array([(K @ np.linalg.solve(1j * wk * np.eye(4) - A, B))[0, 0] for wk in w]))
print(f"smallest |1 + L(jw)| for w from 1e-3 to 1e4 rad/s: {ret.min():.6f}")


def worst_real_part(gain):            # the plant input multiplied by a gain, possibly complex
    return np.linalg.eigvals(A - gain * (B @ K)).real.max()


k_low = sopt.brentq(worst_real_part, 0.01, 0.99)
print(f"stable for input gains above {k_low:.4f}; at a gain of 1e6 the worst real part is {worst_real_part(1e6):.3f}")
phi = sopt.brentq(lambda p: worst_real_part(np.exp(-1j * p)), 0.1, 1.5)
print(f"largest phase lag at the input before instability: {math.degrees(phi):.2f} deg")
for rho in (0.1, 1.0, 10.0):
    Kr = lqr(A, B, Q, rho * R)[0]
    mr = margins(*[c.ravel() for c in sig.ss2tf(A, B, Kr, np.zeros((1, 1)))])
    print(f"  rho = {rho:4}: phase margin {mr['pm']:.2f} deg at {mr['wgc']:.2f} rad/s,"
          f" so a delay of {np.radians(mr['pm']) / mr['wgc'] * 1000:.1f} ms destabilises")
zs = np.exp(1j * np.linspace(1e-4, np.pi, 20001))          # the sampled design, h = 0.02 s, on the unit circle
ret_d = np.abs(1 + np.array([(Kd @ np.linalg.solve(z * np.eye(4) - Ad, Bd))[0, 0] for z in zs]))
k_high = sopt.brentq(lambda g: np.abs(np.linalg.eigvals(Ad - g * Bd @ Kd)).max() - 1, 1.01, 100)
print(f"sampled LQR: smallest |1 + L| {ret_d.min():.4f} (bound {math.sqrt(R[0, 0] / (R + Bd.T @ Pd @ Bd)[0, 0]):.4f});"
      f" unstable for input gains above {k_high:.2f}")
```
```output
loops.margins:  gain margin 0.2362 at 2.700 rad/s, phase margin 62.96 deg at 14.714 rad/s
python-control: gain margin 0.2362 at 2.700 rad/s, phase margin 62.96 deg at 14.714 rad/s
smallest |1 + L(jw)| for w from 1e-3 to 1e4 rad/s: 1.000000
stable for input gains above 0.2362; at a gain of 1e6 the worst real part is -0.534
largest phase lag at the input before instability: 62.96 deg
  rho =  0.1: phase margin 64.21 deg at 24.47 rad/s, so a delay of 45.8 ms destabilises
  rho =  1.0: phase margin 62.96 deg at 14.71 rad/s, so a delay of 74.7 ms destabilises
  rho = 10.0: phase margin 61.25 deg at 9.88 rad/s, so a delay of 108.2 ms destabilises
sampled LQR: smallest |1 + L| 0.8646 (bound 0.8646); unstable for input gains above 7.39
```
```python
# 6. Gymnasium's CartPole-v1: Euler steps of 0.02 s, forces of +-10 N only, failure at 2.4 m or 12 degrees
def gym_step(s, force):
    _, xacc, _, thacc = cartpole_f(s, force)
    return s + h * np.array([s[1], xacc, s[3], thacc])


def episode_length(policy, s, limit=500):
    for k in range(limit):
        s = gym_step(s, policy(s))
        if abs(s[0]) > 2.4 or abs(s[2]) > math.radians(12):
            return k + 1
    return limit


rng = np.random.default_rng(0)
starts = rng.uniform(-0.05, 0.05, size=(100, 4))       # Gymnasium's reset distribution
for name, policy in [("push the way -K x says", lambda s: 10.0 if (Kd @ s)[0] < 0 else -10.0),
                     ("always push right", lambda s: 10.0)]:
    lengths = [episode_length(policy, s) for s in starts]
    print(f"{name}: episode lengths {min(lengths)} to {max(lengths)}, mean {np.mean(lengths):.1f}")

# 7. Recht's double integrator (Section 5.1): learned controllers against the LQR optimum
A2, B2 = np.array([[1.0, 1.0], [0.0, 1.0]]), np.array([[0.0], [1.0]])
Q2, R2, x02, noise = np.diag([1.0, 0.0]), np.eye(1), np.array([-1.0, 0.0]), 1e-2   # noise covariance 1e-4 I
K2, P2, _ = dlqr(A2, B2, Q2, R2)
J_opt = x02 @ P2 @ x02


def cost_of(Kg):                       # infinite-horizon cost from x0 of u = -Kg x, from a Lyapunov equation
    Acl2 = A2 - B2 @ Kg
    if np.abs(np.linalg.eigvals(Acl2)).max() >= 1:
        return math.inf
    return x02 @ sla.solve_discrete_lyapunov(Acl2.T, Q2 + Kg.T @ R2 @ Kg) @ x02


print("optimal gain", np.round(K2, 4), f" optimal cost J* = {J_opt:.4f}")
rng = np.random.default_rng(1)                         # nominal control: one episode of 10 samples
X, U, Xn = [], [], []
x = np.zeros(2)
for _ in range(10):
    u = rng.standard_normal(1)
    x_next = A2 @ x + B2 @ u + noise * rng.standard_normal(2)
    X.append(x), U.append(u), Xn.append(x_next)
    x = x_next
theta, *_ = np.linalg.lstsq(np.hstack([X, U]), np.array(Xn), rcond=None)
A_hat, B_hat = theta[:2].T, theta[2:].T
K_hat = dlqr(A_hat, B_hat, Q2, R2)[0]
print(f"least squares from 10 samples: largest error in A, B {np.abs(np.hstack([A_hat - A2, B_hat - B2])).max():.4f};"
      f" (J - J*)/J* = {(cost_of(K_hat) - J_opt) / J_opt:.1e}")


def rollout(Kg, rng, L=10):            # cost of one episode of length L from x0, with noise
    x, c = x02.copy(), 0.0
    for _ in range(L):
        u = -Kg @ x
        c += x @ Q2 @ x + u @ R2 @ u
        x = A2 @ x + B2 @ u + noise * rng.standard_normal(2)
    return c


def random_search(seed, step, iterations, sigma=0.05, m=4):
    """Random search (Section 3.3.3) from K = (0.1, 0.5) with m two-point estimates per iteration, 80 samples:
    yields each iteration and the gain after it."""
    rng, Kg = np.random.default_rng(seed), np.array([[0.1, 0.5]])
    for iteration in range(1, iterations + 1):
        g = np.zeros((1, 2))
        for _ in range(m):
            d = rng.standard_normal((1, 2))
            g += (rollout(Kg + sigma * d, rng) - rollout(Kg - sigma * d, rng)) / (2 * sigma) * d
        Kg = Kg - step * g / m
        yield iteration, Kg


def gap(Kg):
    return (cost_of(Kg) - J_opt) / J_opt


print(f"random search from K = (0.1, 0.5), (J - J*)/J* = {gap(np.array([[0.1, 0.5]])):.3f}:")
for iteration, Kg in random_search(2, 0.02, 200):
    if iteration in (10, 50, 100, 200):
        print(f"  {80 * iteration:6,} samples: K = ({Kg[0, 0]:.4f}, {Kg[0, 1]:.4f}), (J - J*)/J* = {gap(Kg):.1e}")
first = [next(random_search(seed, 0.02, 1))[1] for seed in range(10)]
print(f"  the same step from seeds 0 to 9: the first update leaves an unstable gain {sum(cost_of(Kg) == math.inf for Kg in first)} times")
gaps = np.array([[gap(Kg) for _, Kg in random_search(seed, 0.005, 200)] for seed in range(10)])
print(f"  a step of 0.005 from seeds 0 to 9: stable at every iteration: {bool(np.isfinite(gaps).all())};"
      f" (J - J*)/J* after 16,000 samples {gaps[:, -1].min():.1e} to {gaps[:, -1].max():.1e}")
```
```output
push the way -K x says: episode lengths 500 to 500, mean 500.0
always push right: episode lengths 8 to 11, mean 9.5
optimal gain [[0.4805 1.2496]]  optimal cost J* = 2.6005
least squares from 10 samples: largest error in A, B 0.0034; (J - J*)/J* = 1.7e-05
random search from K = (0.1, 0.5), (J - J*)/J* = 0.557:
     800 samples: K = (0.3151, 0.7856), (J - J*)/J* = 7.9e-02
   4,000 samples: K = (0.4546, 1.1419), (J - J*)/J* = 3.8e-03
   8,000 samples: K = (0.4809, 1.2124), (J - J*)/J* = 9.7e-04
  16,000 samples: K = (0.4961, 1.2829), (J - J*)/J* = 4.5e-04
  the same step from seeds 0 to 9: the first update leaves an unstable gain 6 times
  a step of 0.005 from seeds 0 to 9: stable at every iteration: True; (J - J*)/J* after 16,000 samples 1.2e-03 to 4.5e-03
```
:::

Value iteration reaches SciPy's answer, slowly: the sampled CartPole's slowest closed-loop eigenvalue has modulus 0.9868, and the error of a sweep shrinks by about its square, so 891 sweeps leave the gain $1.2\times10^{-9}$ from the QZ solution, which python-control matches to within $10^{-11}$. Both continuous-time gain calculations use the same SciPy solver and also agree within $10^{-11}$. The sampled design differs from the continuous one by 11% at Gymnasium's 0.02 s and by a tenth as much each time the step shrinks tenfold. The margins agree three ways (`loops.margins` on the frequency response, python-control, and the eigenvalues with a perturbed input), and the table shows why a phase margin is not enough: a cheaper input ($\rho=0.1$) keeps the phase margin above 60° but crosses over at 24.47 rad/s, so 45.8 ms of delay is enough to destabilise it.

## Elsewhere on this site {#elsewhere}

[Reinforcement Learning, Module 2](../rl/module_02_EN.html#mdp) sets up the decision problem and [its Module 3](../rl/module_03_EN.html#iteration) runs value iteration on a grid; the Riccati recursion is the same sweep with quadratic values, and [its Module 9](../rl/module_09_EN.html#theorem) derives the policy gradient that Recht compares with LQR. [Linear Algebra, Module 10](../linear-algebra/module_10_EN.html#forms) covers the quadratic forms used for $Q$, $R$ and $P$, including semidefinite weights, and [its Module 8](../linear-algebra/module_08_EN.html#least-squares) the least squares that nominal control fits a model with. In this series, Module 6 introduces the margins checked here, Module 8 places poles by hand, [Module 10](module_10_EN.html#gain) builds the Kalman filter from the same Riccati equation transposed, and Module 11 shows that model predictive control without constraints becomes LQR as its horizon grows.

## Exercises {#exercises}

:::: exercise A scalar regulator for cruise control {#ex-9-1} ★
The cruise-control model is $\dot v=av+bu$ with $a=-1/20$ per second and $b=1/1{,}200$ (speed in m/s, force in N). (a) For $Q,R>0$, solve the scalar CARE $2ap-p^2b^2/R+Q=0$ for $p>0$, and give $K$ and the closed-loop pole. (b) With Bryson's rule for a speed error of 1 m/s and a force of 600 N, compute $K$ and the closed-loop time constant. (c) What would change if the plant were unstable, $a>0$?
::: solution
(a) $p=\dfrac{R}{b^2}\Big(a+\sqrt{a^2+b^2Q/R}\Big)$, the positive root, so $K=bp/R=\big(a+\sqrt{a^2+b^2Q/R}\big)/b$, and the closed-loop pole is $a-bK=-\sqrt{a^2+b^2Q/R}$.

(b) $Q=1$ and $R=1/600^2$ give $b^2Q/R=(600/1{,}200)^2=0.25$, so the pole is $-\sqrt{0.0025+0.25}=-0.5025$, a time constant of 1.990 s instead of the plant's 20 s, and $K=(-0.05+0.5025)\times1{,}200=543.0$ N per m/s: an error of 1 m/s asks for 543 N, close to the 600 N the rule allowed.

(c) Nothing in the formula: the pole is $-\sqrt{a^2+b^2Q/R}$ for either sign of $a$, so the loop is stable whatever the plant. As $Q/R\to0$ (input very expensive) the pole tends to $-|a|$: a stable plant is left alone, and an unstable pole at $a>0$ is mirrored to $-a$, the stabilising feedback that costs least.
```check
a1_, b1_ = Rational(-1, 20), Rational(1, 1200)
q1e_, r1e_ = 1, Rational(1, 600**2)
p1e_ = (r1e_/b1_**2)*(a1_ + sqrt(a1_**2 + b1_**2*q1e_/r1e_))
same(2*a1_*p1e_ - p1e_**2*b1_**2/r1e_ + q1e_, 0)
same(b1_**2*q1e_/r1e_, Rational(1, 4))
K1e_ = b1_*p1e_/r1e_
same(a1_ - b1_*K1e_, -sqrt(a1_**2 + b1_**2*q1e_/r1e_))
rounds(sqrt(a1_**2 + b1_**2*q1e_/r1e_), "0.5025")
rounds(1/sqrt(a1_**2 + b1_**2*q1e_/r1e_), "1.990")
rounds(K1e_, "543.0")
a0_, e0_ = symbols('a0_ e0_', positive=True)
same(limit(-sqrt(a0_**2 + b1_**2*e0_), e0_, 0), -a0_)
same(limit(-sqrt((-a0_)**2 + b1_**2*e0_), e0_, 0), -a0_)
```
:::
::::

:::: exercise The position gain is set by the weights alone {#ex-9-2} ★★
Suppose the first column of $A$ is zero (the first state, such as the cart's position, is an integral of the others and nothing depends on it) and there is one input. (a) Use the $(1,1)$ entry of the CARE to show that $|K_1|=\sqrt{Q_{11}/R}$. (b) Check it on the double integrator with $Q=I$, $R=1$, and on the CartPole with Bryson's weights. (c) What does it mean for the cart's response to a position error, as $R$ changes?
::: solution
(a) $(A^\top P)_{11}=\sum_iA_{i1}P_{i1}=0$, and $(PA)_{11}=(A^\top P)_{11}$ by symmetry, so the $(1,1)$ entry of the CARE is $Q_{11}-(PB)_1^2/R=0$. Since $K=B^\top P/R$, $K_1=(PB)_1/R$, so $RK_1^2=Q_{11}$ and $|K_1|=\sqrt{Q_{11}/R}$.

(b) The double integrator: $\sqrt{1/1}=1$, the $K_1$ found by hand. The CartPole: $\sqrt{(1/2.4^2)/0.01}=10/2.4=4.167$, the size of the computed $K_1=-4.167$.

(c) The stiffness of the cart's position loop is fixed by the ratio of the weights alone, whatever the pole's dynamics: halving $R$ multiplies it by $\sqrt2$. The other entries of $K$ adjust around it.
```check
Pc_ = Matrix(4, 4, lambda i, j: Symbol(f'p{min(i, j)}{max(i, j)}_'))
Ac_ = Matrix(4, 4, lambda i, j: 0 if j == 0 else Symbol(f'a{i}{j}_'))
Bc_ = Matrix(4, 1, lambda i, j: Symbol(f'b{i}_'))
rc_ = Symbol('rc_', positive=True)
same((Ac_.T*Pc_ + Pc_*Ac_)[0, 0], 0)
k1c_ = (Bc_.T*Pc_)[0]/rc_
same((Pc_*Bc_*Bc_.T*Pc_)[0, 0]/rc_, rc_*k1c_**2)
same(sqrt(Rational(1, 1)/1), 1)
rounds(sqrt((1/Rational(24, 10)**2)/Rational(1, 100)), "4.167")
same(sqrt(Rational(1, 2))**-1, sqrt(2))
```
:::
::::

:::: exercise A phase margin is not a delay margin {#ex-9-3} ★★★
The CartPole design with Bryson's weights has a phase margin of 62.96° at a gain crossover of 14.714 rad/s, its only one. (a) A delay $\tau$ multiplies the loop by $e^{-j\omega\tau}$. What delay makes the loop unstable? (b) A controller that acts on the observation one Gymnasium step old, $\tau=0.02$ s, loses how much phase at crossover, and what phase margin is left? (c) The compute block finds phase margins of 64.21° at 24.47 rad/s for $\rho=0.1$ and 61.25° at 9.88 rad/s for $\rho=10$. Which design tolerates more delay, and why does the LQR guarantee not settle the question?
::: solution
(a) The delay leaves $|L|$ unchanged and lowers the phase at crossover by $\omega_{gc}\tau$, so the loop reaches $-180°$ there when $\omega_{gc}\tau$ equals the phase margin: $\tau=1.0989/14.714=74.7$ ms. With only one gain crossover, that is the delay margin.

(b) $14.714\times0.02=0.294$ rad, 16.86°, leaving $62.96°-16.86°=46.10°$: still stable in this continuous model with a pure delay.

(c) The expensive-input design: $61.25°$ at 9.88 rad/s allows 108.2 ms, against 45.8 ms for $\rho=0.1$. The guarantee bounds the phase margin, at least 60° for every $\rho$, but not the crossover frequency. The return difference equality, $|1+L|^2=1+\lVert Q^{1/2}\Phi B\rVert^2/R$, grows at every frequency as $R$ falls, wherever the weighted response is nonzero. The computed crossovers show that here the lower $R$ design crosses at a higher frequency, using up a similar phase margin in less time. Real loops have delays (sampling, computation, a metric that arrives late), so a design should be checked against them, not against the 60° alone.
```check
pm_, wgc_ = Rational(6296, 100), Rational(14714, 1000)
rounds(pm_*pi/180, "1.0989")
rounds(pm_*pi/180/wgc_*1000, "74.7")
rounds(wgc_*Rational(2, 100), "0.294")
rounds(wgc_*Rational(2, 100)*180/pi, "16.86")
rounds(pm_ - wgc_*Rational(2, 100)*180/pi, "46.10")
rounds(Rational(6125, 100)*pi/180/Rational(988, 100)*1000, "108.2")
rounds(Rational(6421, 100)*pi/180/Rational(2447, 100)*1000, "45.8")
holds(Rational(6421, 100) > 60 and Rational(6125, 100) > 60)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does one sweep of the Riccati recursion compute?
- [ ] The closed-loop eigenvalues for the current gain
- [x] The cost-to-go matrix with one more step left, and the best gain for that step
- [ ] A gradient step on the gain
> $P_k=Q+A^\top P_{k+1}(A-BK_k)$ is value iteration: the optimal cost of $N-k$ steps is a quadratic form, so one matrix holds it.

? Continuous-time LQR with one input and the full state fed back guarantees what at the plant input?
- [x] $|1+L(j\omega)|\ge1$, so a phase margin of at least 60° and stability for every input gain factor $m>1/2$
- [ ] A delay margin of at least 60 ms for all plants and weights
- [ ] The same margins with a Kalman filter in the loop
> The return difference equality gives the disc around $-1$; the delay margin depends on the crossover, and an estimator removes the guarantee ([Module 10](module_10_EN.html#lqg)).

? In the double-integrator comparison based on Recht's survey, which approach got closest to the optimum from the fewest samples?
- [ ] Random search over the gain
- [ ] Policy gradient
- [x] Fitting $A$ and $B$ by least squares and solving the Riccati equation for the fitted model
> One episode of 10 samples gave a model off by at most 0.0034 and a cost within $1.7\times10^{-5}$ of $J^*$ in the compute block; random search, on a seed where its step did not destabilise the loop, was 26 times further away after 16,000 samples.
```
