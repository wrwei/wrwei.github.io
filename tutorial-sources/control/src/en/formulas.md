---
title: Formula sheet
lead: Keep the conditions beside each equation.
---

## Feedback and models {#part1}

| Quantity | Formula | Conditions |
|---|---|---|
| Loop gain | $L=PC$ | At steady state $P$ and $C$ are the plant's and the controller's steady-state gains; Module 3 makes them transfer functions. |
| Steady error under a disturbance | $y-r=\dfrac{P\,d}{1+L}$ | Proportional feedback with feedforward $r/P$; $d$ enters at the plant's input; open loop the error is $P\,d$. |
| Error from a wrong model | $\dfrac{y-r}{r}=\dfrac{\varepsilon}{1+L_1}$ | Plant gain $P(1+\varepsilon)$ where the feedforward assumed $P$; $L_1$ is the real plant's loop gain. |
| Sensitivity and complementary sensitivity | $S=\dfrac1{1+L}$, $T=\dfrac L{1+L}$, $S+T=1$; $\dfrac{dT}{T}=S\,\dfrac{dP}{P}$ | A disturbance's effect is multiplied by $S$, additive sensor noise by $-T$. |
| First-order plant over one period | $x_{k+1}=a\,x_k+K(1-a)\,u_k$, $a=e^{-h/\tau}$ | $\tau\dot x=-x+Ku$ with $u$ held for $h$ (zero-order hold); exact. |
| Sampled proportional loop | $e_{k+1}=(a-b_hk_p)\,e_k-b_hd_k$; stable iff $k_p<(1+a)/b_h$ | $b_h=K(1-a)$, $0<a<1$, $K>0$, $k_p\ge0$; for the car, $k_p<2{,}400.5$ N per m/s at $h=1$ s. |
| Exact step of a state-space model | $x_{k+1}=A_dx_k+B_du_k$, $A_d=e^{Ah}$, $B_d=\int_0^he^{As}\,ds\,B$ | $\dot x=Ax+Bu$ with $u$ held over each period $h$. |
| Euler's step and its limit | $x_{k+1}=(I+hA)\,x_k+hBu_k$; stable iff $\lvert1+h\lambda_i\rvert<1$ | Real eigenvalues $\lambda_i<0$: $h<2/\lvert\lambda_i\rvert$ for every $i$; $h<2\tau$ for $\tau\dot x=-x+Ku$. |
| Linearisation | $\delta\dot x\approx A\,\delta x+B\,\delta u$, $A=\partial f/\partial x$, $B=\partial f/\partial u$ | Jacobians of $\dot x=f(x,u)$ at an equilibrium $(x_0,u_0)$; true to first order in the deviations. |
| First-order step | $x(t)=K(1-e^{-t/\tau})$; rise $\tau\ln9$, 2% settling $\tau\ln50$ | $\tau\dot x=-x+Ku$, unit step from rest; 63.2% at $t=\tau$. |
| Second-order overshoot and peak time | $M_p=e^{-\pi\zeta/\sqrt{1-\zeta^2}}$, $t_p=\pi/\omega_d$, $\omega_d=\omega_n\sqrt{1-\zeta^2}$ | $\ddot y+2\zeta\omega_n\dot y+\omega_n^2y=\omega_n^2u$, $0<\zeta<1$, unit step from rest. |
| Second-order settling time | $t_s\approx4/(\zeta\omega_n)$; $t_s\le\ln\big(50/\sqrt{1-\zeta^2}\big)/(\zeta\omega_n)$ | 2% band, $0<\zeta<1$; the first is an estimate, the second a bound. |
| Laplace transform | $F(s)=\int_0^\infty f(t)e^{-st}\,dt$; $\mathcal L\{e^{at}\}=\dfrac1{s-a}$; $\mathcal L\{f'\}=sF(s)-f(0)$ | $\operatorname{Re}s>\operatorname{Re}a$ for the exponential; a delay $\tau$ multiplies the transform by $e^{-s\tau}$. |
| Transfer function from state space | $G(s)=C(sI-A)^{-1}B+D$; numerator $\det(sI-A+BC)-\det(sI-A)$ | Zero initial state; the numerator formula for one input and one output with $D=0$; the poles are eigenvalues of $A$ unless a factor cancels. |
| Complex pole pair | $s=-\zeta\omega_n\pm j\,\omega_n\sqrt{1-\zeta^2}$; overshoot $e^{-\pi\lvert\operatorname{Re}s\rvert/\operatorname{Im}s}$ | $\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$, no zeros, $0<\zeta<1$, use the pole with $\operatorname{Im}s>0$; $\lvert s\rvert=\omega_n$, and the peak comes at $\pi/\operatorname{Im}s$. |
| Final-value theorem | $\lim_{t\to\infty}y(t)=\lim_{s\to0}sY(s)$; after a unit step, $G(0)$ | For strictly proper rational $Y$, exactly when every pole of $sY(s)$ has a negative real part. |
| Feedback loop | $\dfrac{Y}{R}=\dfrac{G}{1+GH}$; closed-loop poles: roots of $d(s)+n(s)$ | Negative feedback; the second for unity feedback with $L=n/d$ in lowest terms. |
| Routh condition for a cubic | $a_0,a_1,a_2,a_3>0$ and $a_1a_2>a_0a_3$ | For $a_0s^3+a_1s^2+a_2s+a_3$ normalised so $a_0>0$. With nonzero first-column entries, sign changes down the Routh array's first column count the roots in the right half-plane. |
| PID controller | $C(s)=k_p+\dfrac{k_i}{s}+k_ds=K\Big(1+\dfrac1{T_is}+T_ds\Big)$ | $k_p=K$, $k_i=K/T_i$, $k_d=KT_d$; in practice the derivative is filtered, $k_ds/(T_fs+1)$. |
| Steady-state error | Unit step: $1/(1+L(0))$ for type 0, 0 for type 1 or more; unit ramp: $1/\lim_{s\to0}sL(s)$ for type 1 | Stable loop; the type is the number of poles of $L$ at $s=0$. |
| PI on a first-order plant | $k_p=2\zeta\omega_nm-b$, $k_i=\omega_n^2m$ | $P=1/(ms+b)$; with $k_p>0$ the numerator has a zero at $-k_i/k_p$, which can increase overshoot. |
| PI on a queue | $\omega_n=\sqrt{\mu k_i}$, $k_p=2\zeta\omega_n/\mu$ | $q'=\lambda-\mu n$, controller acting on $q-q^*$; $\mu=10$, $k_i=0.02$, $\zeta=0.7$ give $k_p=0.0626$. |
| Ziegler–Nichols rules | P: $K=0.5K_u$; PI: $0.45K_u$, $T_i=T_u/1.2$; PID: $0.6K_u$, $T_u/2$, $T_d=T_u/8$ | $K_u$ and $T_u$: the gain and period at which a proportional loop oscillates steadily; standard form. |
| SIMC PI | $K=\dfrac{\tau_1}{k(\tau_c+\theta)}$, $T_i=\min\big(\tau_1,4(\tau_c+\theta)\big)$ | Model $ke^{-\theta s}/(\tau_1s+1)$, extra lags by the half rule; $\tau_c=\theta$ for tight control; for $k'e^{-\theta s}/s$, $K=1/\big(k'(\tau_c+\theta)\big)$, $T_i=4(\tau_c+\theta)$. |

## Analysis and design {#part2}

| Quantity | Formula | Conditions |
|---|---|---|
| Frequency response | $G(j\omega)=C(j\omega I-A)^{-1}B+D$; $\sin\omega t\mapsto\lvert G(j\omega)\rvert\sin(\omega t+\arg G(j\omega))$ | Steady response of a stable linear time-invariant system after the transient has died away. |
| Phase as a time lag | lag $=-\arg G(j\omega)/\omega$ seconds | $\arg G$ in radians; for the CPU package at $2\pi/60$ rad/s, $57.52°$ is 9.59 s. |
| Real pole on a Bode plot | Asymptotes at 0 dB below $p$, $-20$ dB per decade above; $-3.01$ dB and $-45°$ at $\omega=p$ | $1/(1+s/p)$, $p>0$; phase $-5.71°$ at $p/10$ and $-84.29°$ at $10p$; a zero is the mirror image. |
| Second-order peak and bandwidth | $\omega_r=\omega_n\sqrt{1-2\zeta^2}$, $M_r=\dfrac1{2\zeta\sqrt{1-\zeta^2}}$; $\omega_{bw}=\omega_n\sqrt{1-2\zeta^2+\sqrt{(1-2\zeta^2)^2+1}}$ | $\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$; $\omega_n>0$, $\zeta>0$, a resonant peak only for $\zeta<1/\sqrt2$. |
| First-order bandwidth and rise time | $\omega_{bw}=1/\tau$, $t_r\,\omega_{bw}=\ln9=2.197$ | $1/(\tau s+1)$, rise time from 10% to 90%; bandwidth where the gain is $1/\sqrt2$ of its value at zero frequency. |
| Convolution and frequency response | $y=g*u$, $G(j\omega)=\int_0^\infty g(t)e^{-j\omega t}\,dt$, $Y=GU$ | $g(t)=Ce^{At}B$, the impulse response of a stable system with $D=0$. |
| Nyquist criterion | $Z=N+P$; stable iff $N=-P$ | $N$: clockwise encirclements of −1 by $L(j\omega)$, $\omega$ from $-\infty$ to $\infty$; $P$: poles of $L$ in the right half-plane; $Z$: closed-loop poles there. $L$ strictly proper, with any imaginary-axis poles detoured around to the right. The plot must avoid −1. |
| Gain and phase margins | $g_m=1/\lvert L(j\omega_{pc})\rvert$, $\varphi_m=180°+\arg L(j\omega_{gc})$; delay margin $\varphi_m/\omega_{gc}$ | $\arg L(j\omega_{pc})=-180°$, $\lvert L(j\omega_{gc})\rvert=1$; $\varphi_m$ in radians for the delay margin. Assumes a stable closed loop with a single gain crossover. For $2/(s+1)^3$: 4, 67.60°, 1.539 s. |
| Sensitivity functions | $y=Tr+Sd-Tn$, $S=\dfrac1{1+L}$, $T=\dfrac L{1+L}$, $S+T=1$ | $d$ added at the output, $n$ to the measurement. An internally stable nominal loop with strictly proper $L$ tolerates $P(1+\Delta)$ for stable proper $\Delta$ with $\sup_\omega\lvert T\Delta\rvert<1$. |
| Margins from the peak sensitivity | $g_m\ge\dfrac{M_s}{M_s-1}$, $\varphi_m\ge2\arcsin\dfrac1{2M_s}$ | $M_s=\max_\omega\lvert S(j\omega)\rvert=1/\min_\omega\lvert1+L(j\omega)\rvert$. Assumes $M_s>1$, an upward limit $g_m>1$ and $\varphi_m>0$. |
| Bode's sensitivity integral | $\int_0^\infty\ln\lvert S(j\omega)\rvert\,d\omega=\pi\sum_k\operatorname{Re}p_k$ | Stable closed loop, relative degree at least 2, $p_k$ the poles of $L$ in the right half-plane (0 if none); with relative degree 1, add $-\frac\pi2\lim_{s\to\infty}sL(s)$. |
| Integrator with delay | $\varphi_m=\pi/2-k\tau$, $g_m=\pi/(2k\tau)$, stable for $0<k<\pi/(2\tau)$ | $L=ke^{-s\tau}/s$, $\omega_{gc}=k$, $\omega_{pc}=\pi/(2\tau)$; a hold of period $h$ adds roughly $h/2$, an estimate that is optimistic here: sampled, $k/s$ fails at $kh=2$, not $\pi$. |
| Zero-order-hold discretisation | $\exp\!\left(\begin{bmatrix}A&B\\0&0\end{bmatrix}h\right)=\begin{bmatrix}A_d&B_d\\0&I\end{bmatrix}$, so $A_d=e^{Ah}$, $B_d=\int_0^he^{A\sigma}d\sigma\,B$ | Input held over each period $h$; exact at the sampling instants for any $h$; $C$ and $D$ unchanged; works when $A$ is singular. |
| Discrete transfer function and poles | $H(z)=C(zI-A_d)^{-1}B_d+D$; state eigenvalues $z=e^{\lambda h}$ | Under a hold, $\lambda$ is an eigenvalue of $A$. Transfer poles can cancel. For stable $A$, $\lvert z\rvert<1$ and $H(1)=P(0)$. |
| Bilinear (Tustin) map | $s=\dfrac2h\dfrac{z-1}{z+1}$; $A_d=(I-\tfrac h2A)^{-1}(I+\tfrac h2A)$, $B_d=(I-\tfrac h2A)^{-1}Bh$, $C_d=C(I-\tfrac h2A)^{-1}$, $D_d=D+\tfrac12CB_d$ | Maps the left half-plane onto the unit disc for every $h$; discrete frequency $\omega$ corresponds to continuous $\tfrac2h\tan(\omega h/2)$. |
| Hold as a delay | $\dfrac{1-e^{-j\omega h}}{j\omega h}=e^{-j\omega h/2}\dfrac{\sin(\omega h/2)}{\omega h/2}$; phase cost about $\omega_{gc}h/2$ | An approximation for $\omega h$ well below $\pi$; for $2/(s+1)^3$ within 1° of the sampled loop's margin until $\omega_{gc}h=0.52$. Near the stability limit it can miss either way: $k/s$ sampled fails at $kh=2$, not $\pi$. |
| Aliasing | $e^{j(\omega+2\pi/h)kh}=e^{j\omega kh}$; Nyquist frequency $\pi/h$ | A component above $\pi/h$ shows in the samples as a slower one; an average over one period has gain $\lvert\sin(\omega h/2)/(\omega h/2)\rvert$. |
| Quadratic inside the unit circle | $z^2+a_1z+a_0$: both roots inside iff $\lvert a_0\rvert<1$ and $1\pm a_1+a_0>0$ | The PI autoscaler with the integral updated first gives $h<2.33$ s. |
| Controllability | $W_c=\begin{bmatrix}B&AB&\cdots&A^{n-1}B\end{bmatrix}$; controllable iff $\operatorname{rank}W_c=n$ | $n$ states; how hard a direction is to steer is measured by the Gramian (next row), not by the singular values of $W_c$, which change with the units. |
| Controllability Gramian | $AW+WA^{\mathsf T}=-BB^{\mathsf T}$; limiting minimum input energy from rest to $x$ is $x^{\mathsf T}W^{-1}x$ | $A$ stable, pair controllable, horizon tending to infinity; $W=\int_0^\infty e^{At}BB^{\mathsf T}e^{A^{\mathsf T}t}dt$. |
| Observability | $W_o=\begin{bmatrix}C\\CA\\\vdots\\CA^{n-1}\end{bmatrix}$; observable iff $\operatorname{rank}W_o=n$ | $W_o(A,C)=W_c(A^{\mathsf T},C^{\mathsf T})^{\mathsf T}$ (duality). |
| Ackermann's formula | $K=\begin{bmatrix}0&\cdots&0&1\end{bmatrix}W_c^{-1}\varphi(A)$ | One input, controllable; $\varphi$ the desired characteristic polynomial, whose roots become the eigenvalues of $A-BK$; repeated roots allowed. |
| Observer | $\dot{\hat x}=A\hat x+Bu+L(y-C\hat x)$, error $\dot e=(A-LC)e$; $L^{\mathsf T}$ = Ackermann's gain for $(A^{\mathsf T},C^{\mathsf T})$ | Observable, $y=Cx$. The error dynamics are independent of $u$ and $x$. The dual formula needs one output. |
| Separation principle | $\begin{bmatrix}A-BK&BK\\0&A-LC\end{bmatrix}$ has the eigenvalues of $A-BK$ and of $A-LC$ | Coordinates $(x,e)$ with $u=-K\hat x$; holds in discrete time with $A_d$, $B_d$; promises the poles, not robustness. |
| Gymnasium's step, linearised | $A_E=I+\tau A$, $B_E=\tau B$ | Exact linearisation of the Euler step $x+\tau f(x,u)$, $\tau=0.02$ s; a hold would give $e^{A\tau}$, differing by up to 0.0032. |

## Optimal control, estimation and constraints {#part3}

| Quantity | Formula | Conditions |
|---|---|---|
| Riccati recursion | $K_k=(R+B^\top P_{k+1}B)^{-1}B^\top P_{k+1}A$; $P_k=Q+A^\top P_{k+1}(A-BK_k)$ | $x_{k+1}=Ax_k+Bu_k$, cost $\sum(x^\top Qx+u^\top Ru)+x_N^\top Q_fx_N$, from $P_N=Q_f$, $Q,Q_f\succeq0$, $R\succ0$; each step is one sweep of value iteration, and $V_k(x)=x^\top P_kx$. |
| Discrete LQR (DARE) | $P=Q+A^\top PA-A^\top PB(R+B^\top PB)^{-1}B^\top PA$; $K=(R+B^\top PB)^{-1}B^\top PA$ | $Q\ge0$, $R>0$, $(A,B)$ stabilisable and $(A,Q^{1/2})$ detectable; $u=-Kx$ puts every eigenvalue of $A-BK$ inside the unit circle. |
| Continuous LQR (CARE) | $A^\top P+PA-PBR^{-1}B^\top P+Q=0$; $K=R^{-1}B^\top P$ | The same conditions, cost $\int_0^\infty(x^\top Qx+u^\top Ru)\,dt$; scaling $Q$ and $R$ together leaves $K$ unchanged. |
| Cost-to-go as a Lyapunov function | $\dot V=-(x^\top Qx+u^\top Ru)$ for $V=x^\top Px$; $\int_0^\infty(x^\top Qx+u^\top Ru)\,dt=x_0^\top Px_0$ | For a positive definite Lyapunov function require $P\succ0$. Closed loop $u=-Kx$ with the CARE's $P$; in discrete time $V(x_k)-V(x_{k+1})=x_k^\top Qx_k+u_k^\top Ru_k$. |
| Return difference equality and LQR margins | $\lvert1+L(j\omega)\rvert^2=1+\tfrac1R\lVert Q^{1/2}(j\omega I-A)^{-1}B\rVert^2\ge1$; phase margin $\ge60°$, stable for input gains in $(1/2,\infty)$ | Continuous-time LQR, one input, the whole state fed back, $L=K(sI-A)^{-1}B$ broken at the plant input; not for sampled LQR or LQG, and not a delay margin. |
| Bryson's rule | $Q_{ii}=1/x_{i,\max}^2$, $R_{jj}=1/u_{j,\max}^2$ | A rule of thumb for first weights, adjusted by looking at the response. |
| Gaussian update of one number | $K=\dfrac{P}{P+R}$, $m^+=m+K(y-m)$, $\dfrac1{P^+}=\dfrac1P+\dfrac1R$ | $x\sim N(m,P)$, $v\sim N(0,R)$ independent, $P,R>0$, $y=x+v$. |
| Kalman correction | $K=P^-C^\top(CP^-C^\top+R)^{-1}$; $\hat x^+=\hat x^-+K(y-C\hat x^-)$; $P^+=(I-KC)P^-$ | $y=Cx+v$, independent zero-mean Gaussian measurement noise with covariance $R\succ0$; `loops.KalmanFilter` writes $P^+$ in Joseph form, $(I-KC)P^-(I-KC)^\top+KRK^\top$. |
| Kalman prediction | $\hat x^-_{k+1}=A\hat x^+_k+Bu_k$; $P^-_{k+1}=AP^+_kA^\top+Q$ | $x_{k+1}=Ax_k+Bu_k+w_k$, independent zero-mean process noise with covariance $Q$; the steady $P^-$ solves the DARE with $A^\top$ for $A$ and $C^\top$ for $B$. |
| Predictor gain | $L=AK$; $\hat x^-_{k+1}=A\hat x^-_k+Bu_k+L(y_k-C\hat x^-_k)$ | The one-recursion form of the same filter; python-control's `dlqe` returns $L$, not $K$. |
| Random-walk filter in steady state | $P^-=\tfrac12\big(Q+\sqrt{Q^2+4QR}\big)$, $K=P^-/(P^-+R)$; for a constant true state, measurement noise standard deviation multiplied by $\sqrt{K/(2-K)}$ | $x_{k+1}=x_k+w_k$, $y_k=x_k+v_k$; the filter is exponential smoothing with weight $K$, and $K$ depends only on $Q/R$. |
| LQG gain margin in the two-state example | Unstable for every input gain $m>1+1/(df)$ | $\dot x=\begin{bmatrix}1&1\\0&1\end{bmatrix}x+\begin{bmatrix}0\\1\end{bmatrix}u$, $y=x_1$, $K=f(1,1)$, $L=d(1,1)^\top$, $f=2+\sqrt{4+q}$, $d=2+\sqrt{4+\sigma}$. |
| Condensed prediction | $X=S_xx_0+S_uU$; block $(k,j)$ of $S_u$ is $A^{k-1-j}B$ for $j<k$ | $X=(x_1,\dots,x_N)$, $U=(u_0,\dots,u_{N-1})$, $x_{k+1}=Ax_k+Bu_k$. |
| MPC cost as a quadratic programme | $J(U)=U^\top HU+2x_0^\top F^\top U+c$, $H=S_u^\top\bar QS_u+\bar R$, $F=S_u^\top\bar QS_x$ | $\bar Q$, $\bar R$ block-diagonal weights, $Q_f$ in the last block of $\bar Q$; $H$ positive definite for $R\succ0$ and $Q,Q_f\succeq0$. |
| Unconstrained MPC gain | $u_0=-K_Nx_0$, $K_N$ = first $m$ rows of $H^{-1}F$ | No active constraints; $K_N$ equals the first gain of the Riccati recursion run $N$ steps from $P_N=Q_f$. |
| KKT conditions for input bounds | $g=2(HU+Fx_0)$: $g_i=0$ inside, $g_i\ge0$ at a lower bound, $g_i\le0$ at an upper bound | Distinct lower and upper bounds and $H$ positive definite; then they identify the one minimiser. |
| Projected gradient step | $U\leftarrow\operatorname{clip}\big(U-g/(2\lambda_{\max}(H))\big)$ | Nonempty box and $H\succ0$. Convergence can be slow for ill-conditioned $H$. |
| Terminal cost that makes MPC exact | $Q_f=P$ (DARE) $\Rightarrow K_N=K$ for every $N$ | Unconstrained, or whenever the unconstrained plan respects the constraints. |
| Served requests from logs | $s_k=\lambda_k+q_{k-1}-q_k=\mu\,n_{k-d}$ | While the queue is positive; fit $b=\mu$ and the dead time $d$ by least squares, $b=\sum n_{k-d}s_k/\sum n_{k-d}^2$. |
| Sampled queue loop | $L(z)=\mu C(z)z^{-41}/(1-z^{-1})\approx\mu C(s)e^{-40.5s}/s$ | 31 samples from request to service, 10 of metric delay; the running sum leads the integral by half a sample. |
| PI with delay: phase margin | $\text{PM}=\pi/2-\omega_c\tau-\arctan\big(1/(\omega_cT_i)\big)$ | Integrating plant $\mu e^{-s\tau}/s$, $C=k_p(1+1/(T_is))$; with $\mu k_p\sqrt{1+1/(\omega_cT_i)^2}=\omega_c$. |
| Integrated error after a load step | $\int e\,dt=\Delta\lambda/(\mu k_i)$ | PI alone, once the loop has settled after a step in arrivals. The example gives 694,694 request-seconds with $\mu=10$, $\Delta\lambda=30$ and $k_i\approx4.3184\times10^{-6}$. |
| Random-walk filter gain | $p=\tfrac12\big(q_w+\sqrt{q_w^2+4q_wr}\big)$, $K=p/(p+r)$ | Rate $\lambda_{k+1}=\lambda_k+w_k$ read through noise; $K$ depends only on $q_w/r$. |
