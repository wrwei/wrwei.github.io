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
| Sensitivity and complementary sensitivity | $S=\dfrac1{1+L}$, $T=\dfrac L{1+L}$, $S+T=1$; $\dfrac{dT}{T}=S\,\dfrac{dP}{P}$ | A disturbance's effect is multiplied by $S$, a sensor's error by $T$. |
| First-order plant over one period | $x_{k+1}=a\,x_k+K(1-a)\,u_k$, $a=e^{-h/\tau}$ | $\tau\dot x=-x+Ku$ with $u$ held for $h$ (zero-order hold); exact. |
| Sampled proportional loop | $e_{k+1}=(a-b_hk_p)\,e_k-b_hd_k$; stable iff $k_p<(1+a)/b_h$ | $b_h=K(1-a)$; for the car, $k_p<2{,}400.5$ N per m/s at $h=1$ s. |
| Exact step of a state-space model | $x_{k+1}=A_dx_k+B_du_k$, $A_d=e^{Ah}$, $B_d=\int_0^he^{As}\,ds\,B$ | $\dot x=Ax+Bu$ with $u$ held over each period $h$. |
| Euler's step and its limit | $x_{k+1}=(I+hA)\,x_k+hBu_k$; stable iff $\lvert1+h\lambda_i\rvert<1$ | Real eigenvalues $\lambda_i<0$: $h<2/\lvert\lambda_i\rvert$ for every $i$; $h<2\tau$ for $\tau\dot x=-x+Ku$. |
| Linearisation | $\delta\dot x\approx A\,\delta x+B\,\delta u$, $A=\partial f/\partial x$, $B=\partial f/\partial u$ | Jacobians of $\dot x=f(x,u)$ at an equilibrium $(x_0,u_0)$; true to first order in the deviations. |
| First-order step | $x(t)=K(1-e^{-t/\tau})$; rise $\tau\ln9$, 2% settling $\tau\ln50$ | $\tau\dot x=-x+Ku$, unit step from rest; 63.2% at $t=\tau$. |
| Second-order overshoot and peak time | $M_p=e^{-\pi\zeta/\sqrt{1-\zeta^2}}$, $t_p=\pi/\omega_d$, $\omega_d=\omega_n\sqrt{1-\zeta^2}$ | $\ddot y+2\zeta\omega_n\dot y+\omega_n^2y=\omega_n^2u$, $0<\zeta<1$, unit step from rest. |
| Second-order settling time | $t_s\approx4/(\zeta\omega_n)$; $t_s\le\ln\big(50/\sqrt{1-\zeta^2}\big)/(\zeta\omega_n)$ | 2% band, $0<\zeta<1$; the first is an estimate, the second a bound. |
| Laplace transform | $F(s)=\int_0^\infty f(t)e^{-st}\,dt$; $\mathcal L\{e^{at}\}=\dfrac1{s-a}$; $\mathcal L\{f'\}=sF(s)-f(0)$ | $\operatorname{Re}s>\operatorname{Re}a$ for the exponential; a delay $\tau$ multiplies the transform by $e^{-s\tau}$. |
| Transfer function from state space | $G(s)=C(sI-A)^{-1}B+D$; numerator $\det(sI-A+BC)-\det(sI-A)$ | Zero initial state; the numerator formula for one input and one output with $D=0$; the poles are eigenvalues of $A$ unless a factor cancels. |
| Complex pole pair | $s=-\zeta\omega_n\pm j\,\omega_n\sqrt{1-\zeta^2}$; overshoot $e^{-\pi\lvert\operatorname{Re}s\rvert/\operatorname{Im}s}$ | $\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$, no zeros, $0<\zeta<1$; $\lvert s\rvert=\omega_n$, and the peak comes at $\pi/\operatorname{Im}s$. |
| Final-value theorem | $\lim_{t\to\infty}y(t)=\lim_{s\to0}sY(s)$; after a unit step, $G(0)$ | Only when every pole of $sY(s)$ has a negative real part. |
| Feedback loop | $\dfrac{Y}{R}=\dfrac{G}{1+GH}$; closed-loop poles: roots of $d(s)+n(s)$ | Negative feedback; the second for unity feedback with $L=n/d$. |
| Routh condition for a cubic | $a_0,a_1,a_2,a_3>0$ and $a_1a_2>a_0a_3$ | $a_0s^3+a_1s^2+a_2s+a_3$; in general, sign changes down the Routh array's first column count the roots in the right half-plane. |
| PID controller | $C(s)=k_p+\dfrac{k_i}{s}+k_ds=K\Big(1+\dfrac1{T_is}+T_ds\Big)$ | $k_p=K$, $k_i=K/T_i$, $k_d=KT_d$; in practice the derivative is filtered, $k_ds/(T_fs+1)$. |
| Steady-state error | Unit step: $1/(1+L(0))$ for type 0, 0 for type 1 or more; unit ramp: $1/\lim_{s\to0}sL(s)$ for type 1 | Stable loop; the type is the number of poles of $L$ at $s=0$. |
| PI on a first-order plant | $k_p=2\zeta\omega_nm-b$, $k_i=\omega_n^2m$ | $P=1/(ms+b)$; the closed loop also has a zero at $-k_i/k_p$, which adds overshoot. |
| PI on a queue | $\omega_n=\sqrt{\mu k_i}$, $k_p=2\zeta\omega_n/\mu$ | $q'=\lambda-\mu n$, controller acting on $q-q^*$; $\mu=10$, $k_i=0.02$, $\zeta=0.7$ give $k_p=0.0626$. |
| Ziegler–Nichols rules | P: $K=0.5K_u$; PI: $0.45K_u$, $T_i=T_u/1.2$; PID: $0.6K_u$, $T_u/2$, $T_d=T_u/8$ | $K_u$ and $T_u$: the gain and period at which a proportional loop oscillates steadily; standard form. |
| SIMC PI | $K=\dfrac{\tau_1}{k(\tau_c+\theta)}$, $T_i=\min\big(\tau_1,4(\tau_c+\theta)\big)$ | Model $ke^{-\theta s}/(\tau_1s+1)$, extra lags by the half rule; $\tau_c=\theta$ for tight control; for $k'e^{-\theta s}/s$, $K=1/\big(k'(\tau_c+\theta)\big)$, $T_i=4(\tau_c+\theta)$. |
