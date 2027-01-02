---
title: State feedback and observers
part: 2
minutes: 90
needs: Modules 2, 3 and 7; [Linear Algebra, Module 9](../linear-algebra/module_09_EN.html)
lead: Feed back the whole state and you can put a loop's poles wherever the plant allows; measure only part of it and an observer rebuilds the rest. Test what the plant allows by two ranks, place poles by Ackermann's formula, estimate the state with an observer, and balance Gymnasium's CartPole, finding the angle where the linear design gives out.
goals:
  - Decide controllability and observability from the ranks of `ctrb` and `obsv`, and say what a rank deficit puts out of reach, such as the temperature difference of two CPUs under one power command
  - Place poles by Ackermann's formula and check `place` against it, and build an observer whose error decays at the chosen rate, designed apart from the controller by the separation principle
  - Balance the cart-pole from measurements of the cart's position and the pole's angle alone, check the design on Gymnasium's nonlinear dynamics, and estimate numerically the largest initial angle it recovers from with the observer starting at zero, 41.75° with unlimited force and 27.83° with Gymnasium's 10 N
---

Most of the controllers so far have used a single measured output, such as speed, queue length or temperature. Most plants have more state than they show. A motor has a speed and a current; a pole on a cart has an angle and an angular velocity, and the cart a position and a velocity. If the controller knows the whole state $x$, the simplest law is a matrix, $u=-Kx$, and the closed loop $\dot x=(A-BK)x$ has the eigenvalues of $A-BK$, which $K$ can move. This lesson asks when it can move them anywhere (controllability) and how to choose $K$ for poles you name (Ackermann's formula, and python-control's `place`). When the state cannot be measured, it asks how to estimate it from what can be (observability, and the observer). The two designs turn out to be independent, by the separation principle. The last section puts them together to balance the inverted pendulum on a cart with Gymnasium's CartPole dynamics, from measurements of the cart's position and the pole's angle alone, and finds where the linear design stops working.

## Controllability and observability {#rank}

A system is **controllable** if the input can take its state from any starting point to any other in a finite time. The rank test here assumes unrestricted inputs. Kalman's test decides it with one matrix. The state at time $t$ is $x(t)=e^{At}x_0+\int_0^te^{A(t-\tau)}Bu(\tau)\,d\tau$, and by the Cayley–Hamilton theorem every power of $A$ from $A^n$ on, and so $e^{A(t-\tau)}$, is a combination of $I,A,\dots,A^{n-1}$. Whatever the input does therefore lies in the span of the columns of the **controllability matrix**
$$
W_c=\begin{bmatrix}B&AB&\cdots&A^{n-1}B\end{bmatrix},
$$
and the system is controllable exactly when $W_c$ has rank $n$. If the rank is lower, some direction of the state space is out of the input's reach: what happens along it happens whatever $u$ does, and no feedback moves its poles.

A system is **observable** if its initial state can be worked out from its output, and its known input, over a finite time. Subtract the response to the known input starting from zero, including any direct term $Du$. The remaining output and its derivatives at time zero, with $x$ denoting the initial state, are $y=Cx$, $\dot y=CAx$, …, so the state is pinned down exactly when the **observability matrix**
$$
W_o=\begin{bmatrix}C\\CA\\\vdots\\CA^{n-1}\end{bmatrix}
$$
has rank $n$. The two tests are each other's transpose, $W_o(A,C)=W_c(A^{\mathsf T},C^{\mathsf T})^{\mathsf T}$, which is how `loops.obsv` computes it; this **duality** will turn an observer's design into a controller's. Rank is a yes-or-no answer, and `numpy.linalg.matrix_rank` gives it by counting the singular values of $W_c$ or $W_o$ above a tolerance. How hard a direction is to steer is a matter of degree. A tiny singular value is a warning, but its size changes with the units of time and state. For a full-rank $W_c$ the **controllability Gramian** $W_T=\int_0^T e^{At}BB^{\mathsf T}e^{A^{\mathsf T}t}\,dt$ is invertible for every $T>0$. Indeed $v^{\mathsf T}W_Tv=\int_0^T\|v^{\mathsf T}e^{At}B\|^2\,dt$. If this vanishes, continuity makes the integrand zero throughout. Differentiating $v^{\mathsf T}e^{At}B$ at zero gives $v^{\mathsf T}A^kB=0$ for every $k$, so full rank forces $v=0$. The input $u_*(t)=B^{\mathsf T}e^{A^{\mathsf T}(T-t)}W_T^{-1}x$ takes the state from zero to $x$ at time $T$ by direct substitution. Any other input reaching $x$ differs by a signal $v$ with $\int_0^T e^{A(T-t)}Bv(t)\,dt=0$. Thus $\int_0^T u_*^{\mathsf T}v\,dt=0$, so adding $v$ can only increase the energy. The minimum is $x^{\mathsf T}W_T^{-1}x$. For stable $A$ this approaches $x^{\mathsf T}W^{-1}x$ as $T\to\infty$, with $W=\lim_{T\to\infty}W_T$. SciPy's `solve_continuous_lyapunov` finds $W$ from $AW+WA^{\mathsf T}=-BB^{\mathsf T}$.

::: example The motor, from voltage and from either sensor
For the DC motor, $A=\begin{bmatrix}-10&1\\-0.02&-2\end{bmatrix}$ and $B=\begin{bmatrix}0\\2\end{bmatrix}$, so $W_c=\begin{bmatrix}0&2\\2&-4\end{bmatrix}$, with determinant $-4$: rank 2, controllable. The voltage drives the current, and the current drives the speed. Measuring the speed, $C=\begin{bmatrix}1&0\end{bmatrix}$ gives $W_o=\begin{bmatrix}1&0\\-10&1\end{bmatrix}$, determinant 1: observable, because the current shows in the speed's derivative, $J\dot\omega=Ki-b\omega$. Measuring the current instead gives $W_o=\begin{bmatrix}0&1\\-0.02&-2\end{bmatrix}$, determinant 0.02: observable too, but faintly, since the speed enters the current's equation only through the back-EMF term, with coefficient $-K/L=-0.02$.
```check
A_mot = Matrix([[-10, 1], [-Rational(2, 100), -2]])
B_mot = Matrix([0, 2])
C_mot = Matrix([[1, 0]])
Wc_mot = Matrix.hstack(B_mot, A_mot*B_mot)
same(Wc_mot, Matrix([[0, 2], [2, -4]]))
same(Wc_mot.det(), -4)
Wo_mot = Matrix.vstack(C_mot, C_mot*A_mot)
same(Wo_mot, Matrix([[1, 0], [-10, 1]]))
same(Wo_mot.det(), 1)
Ci_mot = Matrix([[0, 1]])
Wi_mot = Matrix.vstack(Ci_mot, Ci_mot*A_mot)
same(Wi_mot, Matrix([[0, 1], [-Rational(2, 100), -2]]))
same(Wi_mot.det(), Rational(2, 100))
same(Rational(1, 100)/Rational(5, 10), Rational(2, 100))
```
:::

::: example Two CPUs under one power command
Two identical CPU packages, each $C_{th}\dot T=P-T/R$ with $R=0.3$ K/W and $C_{th}=50$ J/K, are driven by the same power command, one cap for both. Then $A=-\tfrac1{15}I$ and $B=\tfrac1{50}\begin{bmatrix}1\\1\end{bmatrix}$, and $AB=-\tfrac1{15}B$, so $W_c$ has rank 1. The difference $d=T_1-T_2$ obeys $\dot d=-d/15$ whatever the command: you can set the average temperature, never the difference. Give the second package a worse heatsink, $R=0.4$ K/W and a time constant of 20 s, and $W_c=\begin{bmatrix}1/50&-1/750\\1/50&-1/1000\end{bmatrix}$ has determinant $1/150{,}000$: rank 2, controllable. Its singular values, 0.02833 and 0.00024, differ by a factor of 120, but that factor depends on the units: with time in minutes it is 27. The Gramian, with entries $b^2/(-a_i-a_j)$, is $W=\begin{bmatrix}3/1000&3/875\\3/875&1/250\end{bmatrix}$, and it settles the question: reaching $x=(1,-1)$ in kelvins takes 97 times the limiting minimum energy of reaching $(1,1)$. These are offsets from an operating point, so the power adjustment may be positive or negative. The optimal inputs differ by a factor of $\sqrt{97}$ in their energy norms. A common power command cannot **hold** the two temperatures at opposite offsets, since a steady input shifts both temperatures in the same direction.
```check
A2_ = -Rational(1, 15)*eye(2)
B2_ = Rational(1, 50)*Matrix([1, 1])
same(A2_*B2_, -Rational(1, 15)*B2_)
same(Matrix.hstack(B2_, A2_*B2_).rank(), 1)
same(Rational(3, 10)*50, 15)
same(Rational(4, 10)*50, 20)
A2b_ = diag(-Rational(1, 15), -Rational(1, 20))
W2b_ = Matrix.hstack(B2_, A2b_*B2_)
same(W2b_, Matrix([[Rational(1, 50), -Rational(1, 750)], [Rational(1, 50), -Rational(1, 1000)]]))
same(W2b_.det(), Rational(1, 150000))
sv_ = sorted([sqrt(e) for e in (W2b_.T*W2b_).eigenvals().keys()], key=lambda e: -float(e))
rounds(sv_[0], "0.02833")
rounds(sv_[1], "0.00024")
rounds(sv_[0]/sv_[1], "120")
W2m_ = Matrix.hstack(60*B2_, 60*A2b_*60*B2_)   # time in minutes: A and B scale by 60
svm_ = sorted([sqrt(e) for e in (W2m_.T*W2m_).eigenvals().keys()], key=lambda e: -float(e))
rounds(svm_[0]/svm_[1], "27")
Wg_ = Matrix(2, 2, lambda i, j: Rational(1, 50)**2/(-A2b_[i, i] - A2b_[j, j]))
same(Wg_, Matrix([[Rational(3, 1000), Rational(3, 875)], [Rational(3, 875), Rational(1, 250)]]))
same(A2b_*Wg_ + Wg_*A2b_.T, -B2_*B2_.T)
en_ = lambda v: (v.T*Wg_.inv()*v)[0]
same(en_(Matrix([1, -1]))/en_(Matrix([1, 1])), 97)
rounds(sqrt(97), "10")
```
:::

## Pole placement and observers {#placement}

For a single input and a controllable system, exactly one $K$ gives $A-BK$ a chosen set of eigenvalues $p_1,\dots,p_n$, closed under complex conjugation. Write $\varphi(s)=(s-p_1)\cdots(s-p_n)$ for the characteristic polynomial you want. **Ackermann's formula** gives the gain:
$$
K=\begin{bmatrix}0&\cdots&0&1\end{bmatrix}W_c^{-1}\,\varphi(A).
$$
For $n=2$ the reason fits in a few lines. $A_K=A-BK$ has characteristic polynomial $\varphi(s)=s^2+a_1s+a_0$, so $\varphi(A_K)=0$ by Cayley–Hamilton. Expanding $A_K^2=A^2-ABK-BKA_K$ gives
$$
\varphi(A)=W_c\begin{bmatrix}KA_K+a_1K\\K\end{bmatrix},
$$
so the last row of $W_c^{-1}\varphi(A)$ is $K$. Larger $n$ adds terms, not ideas. The formula inverts $W_c$, which is badly conditioned for large $n$ or nearly uncontrollable plants. python-control's `place` wraps SciPy's `place_poles` with the method of Tits and Yang (1996), which works with several inputs, where many gains place the same poles, and seeks a gain with well-conditioned closed-loop eigenvectors. For a single input it returns Ackermann's $K$. Its docstring states one limit: it will not place a pole at the same location more than $\operatorname{rank}B$ times, so a repeated pole with one input needs Ackermann's formula (the compute block shows the refusal, and Exercise 8.3 needs a double pole).

Where to put the poles is the design. Each pole sets a mode's decay rate, so faster poles mean faster recovery, and also larger gains, larger inputs and more amplified noise; poles moved far from the plant's own cost the most. Module 9 chooses $K$ by weighing those costs instead of naming poles.

::: example The autoscaler's PI controller is state feedback
Give the queue's error $e=q-20$ a second state, its integral $w$, with $\dot w=e$. Around the operating point, $\dot e=-\mu\tilde n$, where $\tilde n$ is the change in replicas. So $x=(e,w)$, $A=\begin{bmatrix}0&0\\1&0\end{bmatrix}$, $B=\begin{bmatrix}-\mu\\0\end{bmatrix}$ and $W_c=\begin{bmatrix}-\mu&0\\0&-\mu\end{bmatrix}$, rank 2. Ask for $\varphi(s)=s^2+2\zeta\omega_ns+\omega_n^2$. Since $A^2=0$, $\varphi(A)=2\zeta\omega_nA+\omega_n^2I$, and Ackermann's formula gives $K=-\tfrac1\mu\begin{bmatrix}2\zeta\omega_n&\omega_n^2\end{bmatrix}$. The law $\tilde n=-Kx=\tfrac{2\zeta\omega_n}\mu e+\tfrac{\omega_n^2}\mu w$ is a PI controller with $k_p=2\zeta\omega_n/\mu=0.0626$ and $k_i=\omega_n^2/\mu=0.02$ for $\mu=10$, $\zeta=0.7$ and $\omega_n=\sqrt{0.2}=0.447$ rad/s: Module 4's controller. Integral action is state feedback on a plant extended by the integral of its error.
```check
mu_s, ze_, wn_ = symbols('mu_s ze_ wn_', positive=True)
Aq_ = Matrix([[0, 0], [1, 0]])
Bq_ = Matrix([-mu_s, 0])
Wq_ = Matrix.hstack(Bq_, Aq_*Bq_)
same(Wq_, Matrix([[-mu_s, 0], [0, -mu_s]]))
same(Aq_**2, zeros(2, 2))
phiA_ = Aq_**2 + 2*ze_*wn_*Aq_ + wn_**2*eye(2)
Kq_ = Matrix([[0, 1]])*Wq_.inv()*phiA_
same(Kq_, -Matrix([[2*ze_*wn_, wn_**2]])/mu_s)
ss_ = symbols('ss_')
same(expand((ss_*eye(2) - (Aq_ - Bq_*Kq_)).det()), expand(ss_**2 + 2*ze_*wn_*ss_ + wn_**2))
vals_ = {mu_s: 10, ze_: Rational(7, 10), wn_: sqrt(Rational(2, 10))}
rounds((2*ze_*wn_/mu_s).subs(vals_), "0.0626")
same((wn_**2/mu_s).subs(vals_), Rational(2, 100))
rounds(sqrt(Rational(2, 10)), "0.447")
```
:::

Write $y=Cx$, subtracting any known $Du$ from the measurement. An **observer** estimates the state by running a copy of the model, driven by the same input, and correcting the copy by how far its predicted output is from the measured one:
$$
\dot{\hat x}=A\hat x+Bu+L(y-C\hat x).
$$
Subtract this from $\dot x=Ax+Bu$: the estimation error $e=x-\hat x$ obeys $\dot e=(A-LC)e$, whatever the input and whatever the state does. Choose $L$ so that $A-LC$ has fast, stable poles, and the error dies out at their rate. By duality the eigenvalues of $A-LC$ are those of $A^{\mathsf T}-C^{\mathsf T}L^{\mathsf T}$, a state-feedback problem for $(A^{\mathsf T},C^{\mathsf T})$, so for one measured output $L^{\mathsf T}$ is Ackermann's gain for that pair, and an $L$ exists for every choice of poles exactly when the system is observable. Observers are usually made a few times faster than the controller, since the controller acts on the estimate. How fast is limited by measurement noise, which $L$ amplifies; Module 10's Kalman filter chooses $L$ from the noise itself.

::: example An observer for the motor's current
Measure the motor's speed and estimate its current, with observer poles at $-20$ and $-40$. With $L=(l_1,l_2)$, $A-LC=\begin{bmatrix}-10-l_1&1\\-0.02-l_2&-2\end{bmatrix}$ has characteristic polynomial $s^2+(12+l_1)s+2(10+l_1)+0.02+l_2$. Matching $(s+20)(s+40)=s^2+60s+800$ gives $l_1=48$ and $l_2=683.98$. Start the observer with the speed right and the current wrong by 1 A, $e(0)=(0,1)$. The error is a mix of $e^{-20t}$ and $e^{-40t}$, so once the faster part has gone it shrinks by $e^{-20\times0.25}=0.006738$ every quarter of a second; between $t=0.25$ and 0.5 s it shrinks by 0.006759, within about 0.3% of the predicted factor.
```check
l1_, l2_, so_ = symbols('l1_ l2_ so_')
Lv_ = Matrix([l1_, l2_])
cpo_ = expand((so_*eye(2) - (A_mot - Lv_*C_mot)).det())
same(cpo_, expand(so_**2 + (12 + l1_)*so_ + 2*(10 + l1_) + Rational(2, 100) + l2_))
sol_ = solve([Eq(12 + l1_, 60), Eq(2*(10 + l1_) + Rational(2, 100) + l2_, 800)], [l1_, l2_])
same(sol_[l1_], 48)
same(sol_[l2_], Rational(68398, 100))
same(expand((so_ + 20)*(so_ + 40)), so_**2 + 60*so_ + 800)
Mo_ = A_mot - Matrix([48, Rational(68398, 100)])*C_mot
same(Mo_, Matrix([[-58, 1], [-684, -2]]))
e_at = lambda tt: (Mo_*tt).exp()*Matrix([0, 1])
ratio_ = sqrt(sum(v**2 for v in e_at(Rational(1, 2))))/sqrt(sum(v**2 for v in e_at(Rational(1, 4))))
rounds(ratio_, "0.006759")
rounds(exp(-5), "0.006738")
rounds((ratio_/exp(-5) - 1)*100, "0.3")
```
:::

When the controller uses the estimate, $u=-K\hat x$, the plant obeys $\dot x=Ax-BK\hat x=(A-BK)x+BKe$, and the error obeys $\dot e=(A-LC)e$ as before. In the coordinates $(x,e)$ the closed loop's matrix is block triangular,
$$
\begin{bmatrix}\dot x\\\dot e\end{bmatrix}=\begin{bmatrix}A-BK&BK\\0&A-LC\end{bmatrix}\begin{bmatrix}x\\e\end{bmatrix},
$$
so its eigenvalues are those of $A-BK$ together with those of $A-LC$. This is the **separation principle**: design $K$ as if the state were measured and $L$ as if no control were applied, and the combination has exactly the poles of both. It promises the poles, not robustness. A model error couples the two designs again, and Module 10 meets Doyle's 1978 result that this combination, even when each half is optimal, can have arbitrarily small margins.

::: example The motor with its observer
For the motor, $K=\begin{bmatrix}24.99&-1\end{bmatrix}$ places the controller's poles at $-5\pm5j$ (Exercise 8.1 finds it by hand), and the observer above has poles $-20$ and $-40$. The closed loop with state $(x,\hat x)$, $\dot x=Ax-BK\hat x$ and $\dot{\hat x}=LCx+(A-BK-LC)\hat x$, has the characteristic polynomial $(s^2+10s+50)(s+20)(s+40)$: poles $-5\pm5j$, $-20$ and $-40$, as the compute block also finds numerically.
```check
K_mot = Matrix([[Rational(2499, 100), -1]])
L_mot = Matrix([48, Rational(68398, 100)])
Acl_mot = Matrix.vstack(Matrix.hstack(A_mot, -B_mot*K_mot), Matrix.hstack(L_mot*C_mot, A_mot - B_mot*K_mot - L_mot*C_mot))
sc_ = symbols('sc_')
same(expand(Acl_mot.charpoly(sc_).as_expr()), expand((sc_**2 + 10*sc_ + 50)*(sc_ + 20)*(sc_ + 40)))
same_set(solve(sc_**2 + 10*sc_ + 50, sc_), [-5 + 5*I, -5 - 5*I])
```
:::

## Balancing the cart-pole {#cartpole}

Gymnasium's CartPole-v1 (`cartpole.py` in `gymnasium/envs/classic_control`) is a pole hinged on a cart that moves along a track: gravity 9.8 m/s², a cart of 1.0 kg, a pole of 0.1 kg whose half-length is 0.5 m, and a force of 10 N on the cart. The state is the cart's position and velocity and the pole's angle and angular velocity, $(x,\dot x,\theta,\dot\theta)$. The environment advances it by an Euler step of $\tau=0.02$ s, ends an episode when the pole leans more than 12° or the cart leaves $\pm2.4$ m, and starts each episode with all four variables drawn uniformly from $\pm0.05$. A reinforcement-learning agent chooses only the direction of the 10 N push. Here the force is continuous, as a motor-driven cart would give it, and clipped to 10 N where the text says so. The equations, as `loops.cartpole_f` copies them, are
$$
\begin{aligned}
\ddot\theta&=\frac{g\sin\theta-T\cos\theta}{l\bigl(\tfrac43-\tfrac{m\cos^2\theta}{M+m}\bigr)},\\
\ddot x&=T-\frac{ml\,\ddot\theta\cos\theta}{M+m},
\end{aligned}
$$
with $T=(F+ml\dot\theta^2\sin\theta)/(M+m)$, cart mass $M$, pole mass $m$, half-length $l$ and force $F$. Upright and at rest, $\sin\theta\approx\theta$, $\cos\theta\approx1$ and $\dot\theta^2\approx0$, which gives the linear model of `cartpole_linear`, linearised as Module 2 linearised the pendulum.

::: example The linearised cart-pole
With $M+m=1.1$ and $l\bigl(\tfrac43-\tfrac m{M+m}\bigr)=\tfrac12\bigl(\tfrac43-\tfrac1{11}\bigr)=\tfrac{41}{66}$, the pole's equation is $\ddot\theta=15.7756\,\theta-1.4634\,F$, from $9.8\times66/41$ and $-1/(1.1\times41/66)=-60/41$, and the cart's is $\ddot x=-0.7171\,\theta+0.9756\,F$. The eigenvalues of $A$ are 0, 0 and $\pm\sqrt{15.7756}=\pm3.9719$: the unstable angular mode grows by a factor of $e$ every 0.2518 s. $W_c$ has rank 4, so the one force controls all four states. Measuring the angle alone, $W_o$ has rank 2, because neither $x$ nor $\dot x$ appears in the pole's equation: carts at different places or speeds tilt their poles identically, so the angle cannot tell them apart. Measuring the position alone gives rank 4, and so do both together.
```check
mt_, den_ = Rational(11, 10), Rational(1, 2)*(Rational(4, 3) - Rational(1, 10)/Rational(11, 10))
same(den_, Rational(41, 66))
ath_ = Rational(98, 10)/den_
bth_ = -1/(mt_*den_)
same(bth_, -Rational(60, 41))
ax_ = -Rational(1, 10)*Rational(1, 2)*ath_/mt_
bx_ = 1/mt_ - Rational(1, 10)*Rational(1, 2)*bth_/mt_
rounds(ath_, "15.7756")
rounds(bth_, "-1.4634")
rounds(ax_, "-0.7171")
same(bx_, Rational(40, 41))
rounds(bx_, "0.9756")
Acp_ = Matrix([[0, 1, 0, 0], [0, 0, ax_, 0], [0, 0, 0, 1], [0, 0, ath_, 0]])
Bcp_ = Matrix([0, bx_, 0, bth_])
same_set(list(Acp_.eigenvals().keys()), [0, sqrt(ath_), -sqrt(ath_)])
rounds(sqrt(ath_), "3.9719")
rounds(1/sqrt(ath_), "0.2518")
Wo_of = lambda Cm: Matrix.vstack(*[Cm*Acp_**i for i in range(4)])
same(Wo_of(Matrix([[0, 0, 1, 0]])).rank(), 2)
same(Wo_of(Matrix([[1, 0, 0, 0]])).rank(), 4)
same(Wo_of(Matrix([[1, 0, 0, 0], [0, 0, 1, 0]])).rank(), 4)
same(Matrix.hstack(*[Acp_**i*Bcp_ for i in range(4)]).rank(), 4)
```
:::

The design asks for controller poles at $-2$, $-3$, $-4$ and $-5$, the slowest with a time constant of half a second, and observer poles five times faster, at $-10$, $-15$, $-20$ and $-25$. Ackermann's formula and `place` agree on the continuous gain (compute block, item 4), $K=(-8.3673,\,-10.7381,\,-64.8749,\,-16.7254)$, so the force is $u=-Kx=8.37x+10.74\dot x+64.87\theta+16.73\dot\theta$. The angle terms push the cart under a falling pole. The position term may seem surprising. A cart at rest to the right of home with the pole upright is pushed further right. It has to be. The cart can only get home by tilting the pole towards home first, and it tilts the pole by moving away. Started at 0.5 m with the pole upright, the cart first goes out to 0.5358 m and tips the pole to $-0.0678$ rad before it comes home.

The code runs where Gymnasium does, every $\tau=0.02$ s. Module 7 would discretise with a hold, but Gymnasium's CartPole is itself a discrete system, $x_{k+1}=x_k+\tau f(x_k,u_k)$, and its exact linearisation is $A_E=I+\tau A$ and $B_E=\tau B$: the Jacobian of its step equals them to $8\times10^{-14}$, while the hold's $e^{A\tau}$ differs from $A_E$ by up to 0.0032. So the sampled design places the poles of $(A_E,B_E)$ at $e^{p_i\tau}$, the controller's by Ackermann's formula and the observer's by `place`, since with two measurements the observer's gain is no longer unique. The observer is the discrete one, $\hat x_{k+1}=A_E\hat x_k+B_Eu_k+L(y_k-C\hat x_k)$ with $u_k=-K\hat x_k$, and by the separation principle in discrete time the closed loop's eigenvalues are the eight chosen ones.

::: example Gymnasium's step, linearised
The unstable mode $s=3.9719$ becomes $1+3.9719\times0.02=1.0794$ in Gymnasium's step, where a hold would give $e^{0.0794}=1.0827$. The slowest closed-loop pole, $s=-2$, goes to $e^{-0.04}=0.9608$ per step, and the slowest observer pole, $s=-10$, to $e^{-0.2}=0.8187$: an estimation error that shrinks at a rate of 10 per second once the faster modes have died.
```check
rounds(1 + sqrt(ath_)*Rational(2, 100), "1.0794")
rounds(exp(sqrt(ath_)*Rational(2, 100)), "1.0827")
rounds(sqrt(ath_)*Rational(2, 100), "0.0794")
rounds(exp(-Rational(4, 100)), "0.9608")
rounds(exp(-Rational(2, 10)), "0.8187")
same(-Rational(2, 10)/Rational(2, 100), -10)
```
:::

Then the check that matters: run the design on Gymnasium's nonlinear dynamics. From a small angle, 0.01 rad, with the observer starting at zero, the observer's error follows the linear model's prediction to within 2% over the first second, and between 0.5 and 1 s it decays at 10.2 per second, the slowest observer pole's rate. Its largest component first grows, to 0.0496 at 0.1 s, because the observer must infer the angular velocity from a few samples of the angle. From 0.1 rad (5.7°) the pole is within 1° of upright after 1.46 s and the cart reaches a maximum displacement of 0.166 m, but the controller briefly asks for 13.13 N while the observer is still wrong, more than Gymnasium's 10 N. An observer and controller built on the hold's model instead of Gymnasium's own step carry 4.3 times as much estimation error at 0.5 s and 179 times as much at 1 s, because their model error decays only as fast as the state, at the controller's 2 per second rather than the observer's 10: model the system you run.

::: compute Ranks, pole placement, observers and the balanced cart-pole
The first block is this lesson's part of the project's `loops.py`, copied with its names: `as_ss` and `c2d_zoh`, the plants `thermal` and `dc_motor`, `ctrb`, `obsv`, `acker` and `place`, and the cart-pole's `CARTPOLE`, `cartpole_f`, `cartpole_linear` and `jacobian`. It prints (1) the ranks for the motor and the two CPUs, against `control.ctrb` and `control.obsv`, and the two CPUs' Gramian; (2) the autoscaler's PI controller found by Ackermann's formula, `control.acker` and `place`; and (3) the motor's controller and observer, the observer error's rate of decay and the separation principle. The second block adds `gym_step`, one step of Gymnasium's environment; `balance`, the observer-based controller run on it; `balanced`; and `largest_angle`, which scans the initial angle in steps of 1°, checks that every larger angle on the scan also fails, and bisects, with the observer starting at zero or told the initial state. It prints (4) the linearised cart-pole, the ranks, the continuous gain by three routes and the sampled design; (5) the runs on Gymnasium's dynamics; and (6) the largest initial angle, with unlimited force and with Gymnasium's 10 N. The blocks print no timings and take about 2 seconds.
```python
import math

import numpy as np
import scipy.linalg as sla
import scipy.signal as sig

import control as ct

# ---- from loops.py: discretisation, plants, controllability, observers and pole placement, the cart-pole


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


np.set_printoptions(precision=4, suppress=True)
rank = np.linalg.matrix_rank
sv = lambda M: np.linalg.svd(M, compute_uv=False)

print("1. Controllability and observability, against control.ctrb and control.obsv")
A, B, C = dc_motor()
Wc, Wo, Wi = ctrb(A, B), obsv(A, C), obsv(A, [[0.0, 1.0]])
agree = np.allclose(Wc, ct.ctrb(A, B)) and np.allclose(Wo, ct.obsv(A, C))
print(f"   DC motor: Wc {Wc.tolist()}, rank {rank(Wc)}; from the speed Wo {Wo.tolist()}, rank {rank(Wo)}; "
      f"from the current rank {rank(Wi)}, det {np.linalg.det(Wi):.2f}; python-control agrees: {agree}")
a1, b1 = thermal()[0].item(), thermal()[1].item()
for label, R2 in (("identical", 0.3), ("the second at R = 0.4 K/W", 0.4)):
    A2 = np.diag([a1, thermal(R=R2)[0].item()])
    B2 = np.array([[b1], [thermal(R=R2)[1].item()]])
    W2 = ctrb(A2, B2)
    s2 = sv(W2)
    print(f"   two CPUs, one power command, {label}: rank {rank(W2)}, singular values {s2.round(5).tolist()}"
          + (f", ratio {s2[0] / s2[1]:.0f}" if rank(W2) == 2 else ""))
    if rank(W2) == 2:
        G2 = sla.solve_continuous_lyapunov(A2, -B2 @ B2.T)          # controllability Gramian
        energy = lambda v: v @ np.linalg.solve(G2, v)                 # least input energy to reach v
        print(f"      Gramian {G2.round(6).tolist()}; energy to reach (1, -1) K over energy to reach (1, 1) K: "
              f"{energy(np.array([1.0, -1.0])) / energy(np.array([1.0, 1.0])):.2f}")

print("2. The PI autoscaler as state feedback: state (queue error, its integral), input replicas")
mu, zeta, wn = 10.0, 0.7, math.sqrt(10.0 * 0.02)
Aq, Bq = np.array([[0.0, 0.0], [1.0, 0.0]]), np.array([[-mu], [0.0]])
poles_q = np.roots([1, 2 * zeta * wn, wn ** 2])
Kq = acker(Aq, Bq, poles_q)
print(f"   rank {rank(ctrb(Aq, Bq))}; acker K {Kq.round(4).tolist()}, control.acker {np.round(ct.acker(Aq, Bq, poles_q), 4).tolist()}, "
      f"place {place(Aq, Bq, poles_q).round(4).tolist()}: n = {-Kq[0, 0]:.4f} e + {-Kq[0, 1]:.4f} * integral")

print("3. The motor: pole placement, an observer from the speed, and the separation principle")
Km = acker(A, B, [-5 + 5j, -5 - 5j])
Lm = acker(A.T, C.T, [-20.0, -40.0]).T                       # duality: an observer gain is a gain for (A', C')
print(f"   K {Km.round(4).tolist()} (control.place {np.round(ct.place(A, B, [-5 + 5j, -5 - 5j]), 4).tolist()}); "
      f"L {Lm.ravel().round(4).tolist()} (control.place {np.round(ct.place(A.T, C.T, [-20.0, -40.0]).T.ravel(), 4).tolist()})")
try:
    place(A, B, [-5.0, -5.0])
except ValueError as err:
    print(f"   a double pole at -5: place raises ValueError ({err}); acker gives {acker(A, B, [-5.0, -5.0]).round(4).tolist()}")
e0 = np.array([0.0, 1.0])                                    # speed known, current wrong by 1 A
err = lambda t: np.linalg.norm(sla.expm((A - Lm @ C) * t) @ e0)
print(f"   observer error |e(t)|: t = 0.1 {err(0.1):.4f}, 0.25 {err(0.25):.6f}, 0.5 {err(0.5):.4e}; "
      f"|e(0.5)|/|e(0.25)| = {err(0.5) / err(0.25):.6f}, exp(-20 x 0.25) = {math.exp(-5):.6f}")
Acl = np.block([[A, -B @ Km], [Lm @ C, A - B @ Km - Lm @ C]])  # state (x, x_hat), u = -K x_hat
print(f"   closed loop with the observer: eigenvalues {np.round(np.sort_complex(np.linalg.eigvals(Acl)), 4).tolist()}")
```
```output
1. Controllability and observability, against control.ctrb and control.obsv
   DC motor: Wc [[0.0, 2.0], [2.0, -4.0]], rank 2; from the speed Wo [[1.0, 0.0], [-10.0, 1.0]], rank 2; from the current rank 2, det 0.02; python-control agrees: True
   two CPUs, one power command, identical: rank 1, singular values [0.02835, 0.0]
   two CPUs, one power command, the second at R = 0.4 K/W: rank 2, singular values [0.02833, 0.00024], ratio 120
      Gramian [[0.003, 0.003429], [0.003429, 0.004]]; energy to reach (1, -1) K over energy to reach (1, 1) K: 97.00
2. The PI autoscaler as state feedback: state (queue error, its integral), input replicas
   rank 2; acker K [[-0.0626, -0.02]], control.acker [-0.0626, -0.02], place [[-0.0626, -0.02]]: n = 0.0626 e + 0.0200 * integral
3. The motor: pole placement, an observer from the speed, and the separation principle
   K [[24.99, -1.0]] (control.place [[24.99, -1.0]]); L [48.0, 683.98] (control.place [48.0, 683.98])
   a double pole at -5: place raises ValueError (at least one of the requested pole is repeated more than rank(B) times); acker gives [[12.49, -1.0]]
   observer error |e(t)|: t = 0.1 0.2407, 0.25 0.012766, 0.5 8.6288e-05; |e(0.5)|/|e(0.25)| = 0.006759, exp(-20 x 0.25) = 0.006738
   closed loop with the observer: eigenvalues [(-40+0j), (-20+0j), (-5-5j), (-5+5j)]
```
```python
# ---- new in this lesson: the cart-pole balanced by an observer-based controller, on Gymnasium's dynamics

H = CARTPOLE["tau"]                                          # Gymnasium's step, 0.02 s, is the sample period
C_CP = np.array([[1.0, 0.0, 0.0, 0.0], [0.0, 0.0, 1.0, 0.0]])   # measured: cart position and pole angle


def gym_step(x, u):
    """One step of Gymnasium's CartPole with force u: explicit Euler over tau, as its 'euler' integrator does."""
    return x + H * cartpole_f(x, u)


def balance(K, L, Ad, Bd, x0, steps=500, umax=math.inf, xh0=None):
    """Run u_k = -K x_hat_k, clipped to +/- umax, on Gymnasium's dynamics, with the observer
    x_hat_(k+1) = Ad x_hat_k + Bd u_k + L (y_k - C x_hat_k) started at xh0 (default zero). Returns the
    states, the estimates and the forces, or stops early if the pole passes the horizontal."""
    x = np.asarray(x0, dtype=float)
    xh = np.zeros(4) if xh0 is None else np.asarray(xh0, dtype=float)
    xs, xhs, us = [], [], []
    for _ in range(steps):
        u = float(np.clip(-(K @ xh).item(), -umax, umax))
        xs.append(x), xhs.append(xh), us.append(u)
        x, xh = gym_step(x, u), Ad @ xh + Bd[:, 0] * u + L @ (C_CP @ x - C_CP @ xh)
        if abs(x[2]) > math.pi / 2:
            break
    return np.array(xs + [x]), np.array(xhs + [xh]), np.array(us)


def balanced(K, L, Ad, Bd, theta0, umax=math.inf, told=False):
    """True if, from rest at angle theta0, the pole is upright (within 0.001 rad) and the cart home (within
    0.01 m) after 10 s, without the pole ever passing the horizontal. The observer starts at zero, or at the
    true state if told."""
    x0 = [0.0, 0.0, theta0, 0.0]
    xs, _, us = balance(K, L, Ad, Bd, x0, umax=umax, xh0=x0 if told else None)
    return len(us) == 500 and abs(xs[-1, 2]) < 1e-3 and abs(xs[-1, 0]) < 1e-2


def largest_angle(K, L, Ad, Bd, umax=math.inf, told=False):
    """The largest initial angle (degrees) from which the loop balances: a scan in steps of 1 degree finds
    the first failure, a check that no larger angle on the scan succeeds, then bisection to 0.001 degree."""
    grid = np.arange(1, 90)
    ok = [balanced(K, L, Ad, Bd, math.radians(g), umax, told) for g in grid]
    first = int(np.argmin(ok))
    assert not any(ok[first:]), "the region of success is not an interval on the scan"
    lo, hi = float(grid[first - 1]), float(grid[first])
    while hi - lo > 1e-3:
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if balanced(K, L, Ad, Bd, math.radians(mid), umax, told) else (lo, mid)
    return lo


print("4. The cart-pole, linearised about upright rest")
Acp, Bcp = cartpole_linear()
Aj, Bj = jacobian(lambda x, u: cartpole_f(x, u), np.zeros(4), 0.0)
print(f"   A rows 2 and 4: {Acp[1].round(4).tolist()}, {Acp[3].round(4).tolist()}; B {Bcp.ravel().round(4).tolist()}; "
      f"largest difference from the numerical Jacobian {max(abs(Acp - Aj).max(), abs(Bcp - Bj).max()):.1e}")
print(f"   eigenvalues {np.sort(np.linalg.eigvals(Acp).real).round(4).tolist()}; rank of Wc {rank(ctrb(Acp, Bcp))}; "
      f"rank of Wo measuring x {rank(obsv(Acp, C_CP[:1]))}, theta {rank(obsv(Acp, C_CP[1:]))}, both {rank(obsv(Acp, C_CP))}")
p_ctrl, p_obs = np.array([-2.0, -3.0, -4.0, -5.0]), np.array([-10.0, -15.0, -20.0, -25.0])
Kc = acker(Acp, Bcp, p_ctrl)
print(f"   continuous K (acker) {Kc.round(4).tolist()}")
print(f"      place {place(Acp, Bcp, p_ctrl).round(4).tolist()}, control.place {np.round(ct.place(Acp, Bcp, p_ctrl), 4).tolist()}")
Ae, Be = np.eye(4) + H * Acp, H * Bcp                         # Gymnasium's step, linearised
Ag, Bg = jacobian(gym_step, np.zeros(4), 0.0)
Az, Bz = c2d_zoh(Acp, Bcp, H)
print(f"   Gymnasium's step linearised: I + hA and hB, against the Jacobian of gym_step {max(abs(Ae - Ag).max(), abs(Be - Bg).max()):.0e}; "
      f"against the hold's model {abs(Az - Ae).max():.4f}")
Kd = acker(Ae, Be, np.exp(p_ctrl * H))
Ld = place(Ae.T, C_CP.T, np.exp(p_obs * H)).T
Acl = np.block([[Ae, -Be @ Kd], [Ld @ C_CP, Ae - Be @ Kd - Ld @ C_CP]])
eig_cl = np.sort(np.linalg.eigvals(Acl).real)
want = np.sort(np.exp(np.concatenate([p_ctrl, p_obs]) * H))
print(f"   sampled design, poles at exp(p h): K {Kd.round(4).tolist()}")
print(f"      closed loop with the observer: largest distance of its eigenvalues from exp(p h) {abs(eig_cl - want).max():.0e}")

print("5. On Gymnasium's dynamics, cart at rest, observer starting at zero")
th0 = 0.01
xs, xhs, us = balance(Kd, Ld, Ae, Be, [0.0, 0.0, th0, 0.0])
e_lin = [np.array([0.0, 0.0, th0, 0.0])]
for _ in range(50):
    e_lin.append((Ae - Ld @ C_CP) @ e_lin[-1])
print(f"   observer error from {th0} rad, largest component:   t     run        linear model")
for k in (0, 5, 10, 25, 50):
    print(f"                                                   {k * H:4.2f}   {abs(xs[k] - xhs[k]).max():.3e}   {abs(e_lin[k]).max():.3e}")
print(f"   decay between 0.5 and 1 s: {math.log(abs(e_lin[50]).max() / abs(e_lin[25]).max()) / 0.5:.1f} per second")
xs, xhs, us = balance(Kd, Ld, Ae, Be, [0.0, 0.0, 0.1, 0.0])
t = np.arange(len(xs)) * H
inside = np.nonzero(np.abs(xs[:, 2]) > math.radians(1))[0]
print(f"   from 0.1 rad (5.7 degrees): peak force {abs(us).max():.2f} N at t = {t[np.argmax(abs(us))]:.2f} s; "
      f"cart out to {xs[:, 0].max():.3f} m; within 1 degree from t = {t[inside[-1] + 1]:.2f} s")
print(f"      after 10 s: cart {abs(xs[-1, 0]):.0e} m, angle {abs(xs[-1, 2]):.0e} rad; "
      f"observer error at 0.5 s {abs(xs[25] - xhs[25]).max():.3e} (linear model {10 * abs(e_lin[25]).max():.3e})")
xs2, _, _ = balance(Kd, Ld, Ae, Be, [0.5, 0.0, 0.0, 0.0], xh0=[0.5, 0.0, 0.0, 0.0])
print(f"   from the cart at 0.5 m, pole upright, observer told: the cart first moves out to {xs2[:, 0].max():.4f} m at "
      f"t = {np.argmax(xs2[:, 0]) * H:.2f} s, tilting the pole to {xs2[:, 2].min():.4f} rad, then comes home")
Kz, Lz = acker(Az, Bz, np.exp(p_ctrl * H)), place(Az.T, C_CP.T, np.exp(p_obs * H)).T
xs3, xhs3, _ = balance(Kz, Lz, Az, Bz, [0.0, 0.0, th0, 0.0])
print(f"   designed on the hold's model instead: observer error from {th0} rad {abs(xs3[25] - xhs3[25]).max():.3e} at 0.5 s, "
      f"{abs(xs3[50] - xhs3[50]).max():.3e} at 1 s")

print("6. The largest initial angle the design balances on Gymnasium's dynamics")
for umax in (math.inf, CARTPOLE["force"]):
    deg = largest_angle(Kd, Ld, Ae, Be, umax)
    xs, _, us = balance(Kd, Ld, Ae, Be, [0.0, 0.0, math.radians(deg), 0.0], umax=umax)
    print(f"   force limit {umax:4} N: {deg:.2f} degrees; there the force peaks at {abs(us).max():.1f} N "
          f"and the cart travels {abs(xs[:, 0]).max():.2f} m; with the observer told the initial state "
          f"{largest_angle(Kd, Ld, Ae, Be, umax, told=True):.2f} degrees")
```
```output
4. The cart-pole, linearised about upright rest
   A rows 2 and 4: [0.0, 0.0, -0.7171, 0.0], [0.0, 0.0, 15.7756, 0.0]; B [0.0, 0.9756, 0.0, -1.4634]; largest difference from the numerical Jacobian 3.8e-12
   eigenvalues [-3.9719, 0.0, 0.0, 3.9719]; rank of Wc 4; rank of Wo measuring x 4, theta 2, both 4
   continuous K (acker) [[-8.3673, -10.7381, -64.8749, -16.7254]]
      place [[-8.3673, -10.7381, -64.8749, -16.7254]], control.place [[-8.3673, -10.7381, -64.8749, -16.7254]]
   Gymnasium's step linearised: I + hA and hB, against the Jacobian of gym_step 8e-14; against the hold's model 0.0032
   sampled design, poles at exp(p h): K [[-7.2808, -9.6383, -60.6743, -15.6332]]
      closed loop with the observer: largest distance of its eigenvalues from exp(p h) 8e-11
5. On Gymnasium's dynamics, cart at rest, observer starting at zero
   observer error from 0.01 rad, largest component:   t     run        linear model
                                                   0.00   1.000e-02   1.000e-02
                                                   0.10   4.960e-02   4.960e-02
                                                   0.20   2.058e-02   2.058e-02
                                                   0.50   8.794e-04   8.768e-04
                                                   1.00   5.323e-06   5.411e-06
   decay between 0.5 and 1 s: -10.2 per second
   from 0.1 rad (5.7 degrees): peak force 13.13 N at t = 0.04 s; cart out to 0.166 m; within 1 degree from t = 1.46 s
      after 10 s: cart 5e-09 m, angle 3e-09 rad; observer error at 0.5 s 1.136e-02 (linear model 8.768e-03)
   from the cart at 0.5 m, pole upright, observer told: the cart first moves out to 0.5358 m at t = 0.30 s, tilting the pole to -0.0678 rad, then comes home
   designed on the hold's model instead: observer error from 0.01 rad 3.823e-03 at 0.5 s, 9.539e-04 at 1 s
6. The largest initial angle the design balances on Gymnasium's dynamics
   force limit  inf N: 41.75 degrees; there the force peaks at 95.7 N and the cart travels 1.80 m; with the observer told the initial state 47.22 degrees
   force limit 10.0 N: 27.83 degrees; there the force peaks at 10.0 N and the cart travels 1.70 m; with the observer told the initial state 30.05 degrees
```
:::

Starting at rest with the observer at zero, a one-degree scan followed by bisection estimates recovery limits of 41.75° with unlimited force and 27.83° with force clipped to 10 N. Success requires the pole to stay above horizontal and, after 10 s, to be within 0.001 rad of upright with the cart within 0.01 m of home. This finite test could miss narrow intervals of success or failure. Gymnasium starts its episodes within 0.05 rad, 2.9°, and ends them at 12°, well inside both. Told the initial state, the observer starts right and the limits rise to 47.22° and 30.05°, so its first wrong guesses cost a few degrees. The rest is the linear model. At 41.75° the force term in the numerator of Module 2's equation picks up a factor $\cos\theta=0.746$, and the gravity term $\sin\theta$ is 8.6% below $\theta$. The denominator changes too. Its upright value divided by its tilted value is $(4/3-1/11)/(4/3-\cos^2\theta/11)\approx0.969$. So the angular acceleration per newton is just $0.723$ times the linear prediction. And the observer runs the same linear model, so its estimate is wrong too, just when the controller relies on it most. Near the limit the force reaches 95.7 N and the cart swings 1.80 m, so a real track and motor would end the attempt sooner. Module 9 designs the gain by optimisation instead of naming poles, on the same linear model.
```check
rounds(cos(Rational(4175, 100)*pi/180), "0.746")
ctilt_ = cos(Rational(4175, 100)*pi/180)
inertia_ratio_ = (Rational(4,3)-Rational(1,11))/(Rational(4,3)-ctilt_**2/11)
rounds(inertia_ratio_, "0.969")
rounds(ctilt_*inertia_ratio_, "0.723")
rounds((1 - sin(Rational(4175, 100)*pi/180)/(Rational(4175, 100)*pi/180))*100, "8.6")
rounds(Rational(5, 100)*180/pi, "2.9")
rounds(Rational(1, 10)*180/pi, "5.7")
rounds(Float("3.823e-3")/Float("8.794e-4"), "4.3")
rounds(Float("9.539e-4")/Float("5.323e-6"), "179")
```

## Elsewhere on this site {#elsewhere}

[Linear Algebra, Module 9](../linear-algebra/module_09_EN.html#eigenpairs) introduces the eigenvalues that pole placement moves, and [its section on diagonalisation](../linear-algebra/module_09_EN.html#diagonalisation) the change of coordinates behind arguments like the separation principle's block-triangular form. [Calculus, Module 13](../calculus/module_13_EN.html#euler) takes the Euler step with which Gymnasium advances the cart-pole. [Reinforcement Learning, Module 2](../rl/module_02_EN.html#mdp) defines a state by the Markov property, that it carries everything the future depends on; an observer rebuilds such a state from measurements that do not have the property on their own. In this series, Module 2 linearised the pendulum about upright; Module 4 designed the PI autoscaler that the second section rederives; [Module 7](module_07_EN.html#zoh) discretised plants with a hold and showed why poles go to $e^{sh}$; Module 9 chooses the gain by minimising a cost; and Module 10 chooses the observer gain from the noise, as the Kalman filter.

## Exercises {#exercises}

:::: exercise The motor's gain by hand, and a set point {#ex-8-1} ★
(a) Find the motor's $K$ for closed-loop poles at $-5\pm5j$ by matching the coefficients of $\det(sI-A+BK)$. (b) With $u=-Kx+k_rr$, choose $k_r$ so that the speed settles at $r$. (c) For $r=1$ rad/s, what are the steady current and voltage, and do they agree with the motor's own equations?
::: solution
(a) $A-BK=\begin{bmatrix}-10&1\\-0.02-2k_1&-2-2k_2\end{bmatrix}$, so $\det(sI-A+BK)=s^2+(12+2k_2)s+20+20k_2+0.02+2k_1$. Matching $s^2+10s+50$ gives $k_2=-1$ and $k_1=24.99$.

(b) Then $A-BK=\begin{bmatrix}-10&1\\-50&0\end{bmatrix}$, and the gain at rest from $r$ to the speed is $-C(A-BK)^{-1}Bk_r=0.04\,k_r$, so $k_r=25$.

(c) At steady speed $\omega=1$, use $k_m=0.01$ for the motor constant. Then $J\dot\omega=k_m i-b\omega=0$ gives $i=b\omega/k_m=10$ A. The law gives $u=-24.99\times1+1\times10+25=10.01$ V, and the motor's steady-state electrical equation requires $Ri+k_m\omega=10+0.01=10.01$ V: they agree.
```check
k1_, k2_, s81_ = symbols('k1_ k2_ s81_')
Kk_ = Matrix([[k1_, k2_]])
cp81_ = expand((s81_*eye(2) - (A_mot - B_mot*Kk_)).det())
same(cp81_, expand(s81_**2 + (12 + 2*k2_)*s81_ + 20 + 20*k2_ + Rational(2, 100) + 2*k1_))
same(solve([Eq(12 + 2*k2_, 10), Eq(20 + 20*k2_ + Rational(2, 100) + 2*k1_, 50)], [k1_, k2_]), {k1_: Rational(2499, 100), k2_: -1})
Acl81_ = A_mot - B_mot*K_mot
same(Acl81_, Matrix([[-10, 1], [-50, 0]]))
dc81_ = (-C_mot*Acl81_.inv()*B_mot)[0]
same(dc81_, Rational(4, 100))
same(1/dc81_, 25)
same(Rational(1, 10)*1/Rational(1, 100), 10)
same(-Rational(2499, 100)*1 + 1*10 + 25, Rational(1001, 100))
same(1*10 + Rational(1, 100)*1, Rational(1001, 100))
```
:::
::::

:::: exercise Observing the cart with one sensor {#ex-8-2} ★★
(a) Show that measuring only the pole's angle leaves two states unobservable. Which, and why? (b) Measuring only the cart's position, find the observer gain that puts the poles of $A-LC$ at $-10$, $-15$, $-20$ and $-25$, by Ackermann's formula for $(A^{\mathsf T},C^{\mathsf T})$. (c) What does the size of that gain say about using this observer?
::: solution
(a) With $C=\begin{bmatrix}0&0&1&0\end{bmatrix}$ the rows of $W_o$ are $(0,0,1,0)$, $(0,0,0,1)$, $(0,0,15.7756,0)$ and $(0,0,0,15.7756)$: rank 2. The cart's position and velocity never enter the pole's equation, which involves only the angle and the force, so two carts that differ in where they are or how fast they move produce the same angle record. An observer could never correct its estimate of where the cart is.

(b) Transposing Ackermann's formula gives $L=\varphi(A)W_o^{-1}e_4$, where $e_4$ is the fourth standard basis vector. Use the target polynomial

$$
\varphi(s)=(s+10)(s+15)(s+20)(s+25).
$$

Substitution gives the following gain, rounded for display.

$$
L\approx\begin{bmatrix}70\\1{,}790.8\\-28{,}385\\-143{,}989\end{bmatrix}.
$$

(c) The angle has to be inferred from the cart's acceleration, which it affects only through the coefficient $-0.7171$, two derivatives away from the measured position. So the gain is huge: a position error of 1 mm changes the rate of the angular-velocity estimate by 144 rad/s², and measurement noise is amplified as much. Observable is not the same as well observed. Measuring the angle as well, as the compute block's design does, makes the job far easier.
```check
Ct_ = Matrix([[0, 0, 1, 0]])
same(Wo_of(Ct_), Matrix([[0, 0, 1, 0], [0, 0, 0, 1], [0, 0, ath_, 0], [0, 0, 0, ath_]]))
same(Wo_of(Ct_).rank(), 2)
Cx_ = Matrix([[1, 0, 0, 0]])
s82_ = symbols('s82_')
phi82_ = Poly(expand((s82_ + 10)*(s82_ + 15)*(s82_ + 20)*(s82_ + 25)), s82_).all_coeffs()
phiA82_ = zeros(4, 4)
for i82_, c82_ in enumerate(phi82_):
    phiA82_ += c82_*Acp_**(4 - i82_)
L82_ = phiA82_*Wo_of(Cx_).inv()*Matrix([0, 0, 0, 1])
same_set(list((Acp_ - L82_*Cx_).eigenvals().keys()), [-10, -15, -20, -25])
same(L82_[0], 70)
rounds(L82_[1], "1790.8")
rounds(L82_[2], "-28385")
rounds(L82_[3], "-143989")
rounds(-L82_[3]/1000, "144")
```
:::
::::

:::: exercise Deadbeat control of the sampled motor {#ex-8-3} ★★★
Sample the motor with a hold at $h=0.1$ s (Module 7) and place both discrete poles at $z=0$. (a) Find $K$ by Ackermann's formula and show that the state reaches zero in two steps from any start. (b) Why can `place` not do this? (c) What voltages does it apply from $\omega=1$, $i=0$, and what does that say about deadbeat control?
::: solution
(a) With $\varphi(z)=z^2$, $K=\begin{bmatrix}0&1\end{bmatrix}W_c^{-1}A_d^2=\begin{bmatrix}18.99&5.83\end{bmatrix}$, where $W_c=\begin{bmatrix}B_d&A_dB_d\end{bmatrix}$. The closed-loop matrix $A_d-B_dK$ has characteristic polynomial $z^2$, so by Cayley–Hamilton $(A_d-B_dK)^2=0$, and $x_2=(A_d-B_dK)^2x_0=0$ for every $x_0$. Under $z=e^{sh}$, no finite continuous pole maps to zero. For fixed $h>0$, $z$ tends to zero as $\operatorname{Re}s\to-\infty$. Module 7's idealised ratio rule is also deadbeat.

(b) A double pole at 0 with one input asks `place` to put a pole at one location twice, more than $\operatorname{rank}B=1$ times, which it refuses with a `ValueError`, as the compute block shows for a double pole at $-5$. Ackermann's formula takes any polynomial.

(c) $u_0=-18.99$ V and $u_1=15.55$ V, after which the state, and so the input, is zero. Stopping the motor in 0.2 s takes about 19 V of push and pull, against the 10.01 V that holds it at 1 rad/s (Exercise 8.1). A deadbeat design pays for its speed in input, and a voltage limit or measurement noise spoils it; a longer sample period lowers the voltages and lengthens the settling.
```check
Mb83_ = Matrix([[-10, 1, 0], [-Rational(2, 100), -2, 2], [0, 0, 0]])
E83_ = (Mb83_*Rational(1, 10)).exp().evalf(40)
Ad83_, Bd83_ = E83_[:2, :2], E83_[:2, 2]
Wc83_ = Matrix.hstack(Bd83_, Ad83_*Bd83_)
K83_ = Matrix([[0, 1]])*Wc83_.inv()*Ad83_**2
rounds(K83_[0], "18.99")
rounds(K83_[1], "5.83")
Acl83_ = Ad83_ - Bd83_*K83_
holds(max(abs(v) for v in Acl83_**2) < 1e-25)
x0_83 = Matrix([1, 0])
u0_83 = -(K83_*x0_83)[0]
x1_83 = Ad83_*x0_83 + Bd83_*u0_83
u1_83 = -(K83_*x1_83)[0]
rounds(u0_83, "-18.99")
rounds(u1_83, "15.55")
holds(max(abs(v) for v in Ad83_*x1_83 + Bd83_*u1_83) < 1e-25)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Two identical CPU packages share one power command. What does the rank-1 controllability matrix say?
- [ ] The average temperature cannot be controlled
- [x] The temperature difference evolves on its own, whatever the command
- [ ] Feedback from both temperatures would make the system controllable
> $AB$ is a multiple of $B$, so the input reaches only the direction $(1,1)$. The difference decays with its own 15 s time constant, and no feedback changes that.

? A controller uses an observer's estimate, $u=-K\hat x$. What are the closed loop's poles?
- [x] The eigenvalues of $A-BK$ together with those of $A-LC$
- [ ] The eigenvalues of $A-BK-LC$
- [ ] The eigenvalues of $A-BK$ only, once the observer has converged
> In the coordinates $(x,e)$ the closed loop is block triangular. For the motor: $-5\pm5j$ from $K$, and $-20$ and $-40$ from $L$.

? Measuring only the pole's angle, why can no observer estimate the cart's position?
- [ ] The angle sensor is too noisy
- [ ] The system is not controllable
- [x] The cart's position and velocity never enter the pole's equation, so the observability matrix has rank 2
> Carts at different places, or moving at different speeds, tilt their poles identically; measuring the position instead gives rank 4.
```
