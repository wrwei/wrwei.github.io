---
title: The Kalman filter
part: 3
minutes: 90
needs: Modules 8 and 9; Mathematical Foundations, Modules 21 to 25, help
lead: Estimate a hidden state by combining a model prediction with a noisy measurement. Explore how the uncertainty in each affects the estimate, then test the result in a feedback loop.
goals:
  - Derive the Kalman filter's correction as Bayes' rule for a Gaussian, and run predict and correct with loops.KalmanFilter
  - Compute the steady-state gain in both conventions; for the series' tracking example the filter gain is (0.1822, 0.1809), and python-control's dlqe returns A times it, (0.2003, 0.1809)
  - Tune the noise covariances by their effect on RMS error, combine the filter with LQR and see why LQG has no guaranteed margins, and filter an autoscaler's noisy arrival rate
---

[Module 9](module_09_EN.html#riccati)'s regulator needs the whole state, and [Module 8](module_08_EN.html)'s observer estimated it from the outputs with poles placed by hand. Real sensors are noisy and real models drift, and the right observer gain depends on how much of each: lean on the measurement when the model is poor, on the model when the sensor is poor. The **Kalman filter** (Kalman, 1960, "A new approach to linear filtering and prediction problems") is the observer that makes this trade-off optimally for Gaussian noise. Each sample it predicts the state from the model, then corrects the prediction by Bayes' rule with the new measurement; its gain settles to a constant that comes from Module 9's Riccati equation with the matrices transposed. This lesson derives the filter, computes its gain three ways and in both of its conventions, shows what happens when its noise covariances are wrong, puts it in a loop with LQR, and uses it to steady an autoscaler.

## A Gaussian updated by a measurement {#bayes}

Start with one number. Before a measurement, belief about $x$ is a Gaussian with mean $m$ and variance $P>0$, the **prior**; the measurement is $y=x+v$ with independent zero-mean Gaussian noise $v$ of variance $R>0$. By Bayes' rule ([Mathematical Foundations, Module 21](../math/module_21_EN.html#s4)) the **posterior** density is proportional to $e^{-(x-m)^2/(2P)}\,e^{-(y-x)^2/(2R)}$, and completing the square in $x$ shows it is again Gaussian, with
$$
\begin{aligned}
\tfrac1{P^+}&=\tfrac1P+\tfrac1R,\\
m^+&=m+K(y-m),\quad K=\tfrac{P}{P+R}.
\end{aligned}
$$
Precisions add, so the posterior is narrower than either source, and the mean moves towards the measurement by the fraction $K$: all the way when the prior knows nothing ($P\to\infty$), not at all when the sensor is useless ($R\to\infty$). $P^+=PR/(P+R)=(1-K)P$.

For a Gaussian state vector with prior mean $\hat x^-$ and covariance $P^-$, and a measurement $y=Cx+v$ with independent zero-mean Gaussian noise of positive definite covariance $R$, the state and the measurement are jointly Gaussian: $y$ has mean $C\hat x^-$ and covariance $S=CP^-C^\top+R$, and the covariance between $x$ and $y$ is $P^-C^\top$. Conditioning a Gaussian on part of itself ([Mathematical Foundations, Module 23](../math/module_23_EN.html#s6) treats covariance matrices) gives the **correction**:
$$
\begin{aligned}
\hat x^+&=\hat x^-+K(y-C\hat x^-),\\
K&=P^-C^\top S^{-1},\\
P^+&=(I-KC)P^-.
\end{aligned}
$$
$y-C\hat x^-$ is the **innovation**, what the measurement says that the prediction did not, and $S$ is its covariance; the **filter gain** $K$ decides how much of it to believe. Assume a Gaussian initial state and zero-mean Gaussian process and measurement noises, all independent across times and sources and independent of that state. The model $x_{k+1}=Ax_k+Bu_k+w_k$, with process noise $w$ of covariance $Q$, gives the **prediction**:
$$
\begin{aligned}
\hat x^-_{k+1}&=A\hat x^+_k+Bu_k,\\
P^-_{k+1}&=AP^+_kA^\top+Q .
\end{aligned}
$$
A linear map of a Gaussian is Gaussian, so the cycle closes: predict, correct, predict. For Gaussian noise the filter's mean and covariance are exactly the posterior given all the measurements so far ([Mathematical Foundations, Module 25](../math/module_25_EN.html#s5) updates a posterior with new data, for a beta prior); with fixed inputs, the same means and covariances and the same absence of correlations, even without Gaussianity this is the minimum mean-square affine estimate from the measurements. Two things stand out. The covariances never look at the data, so the gains can be computed before a single measurement arrives. For fixed initial conditions, $Q$ and $R$ are the tuning parameters: they say how far to trust the model and the sensor.

`loops.KalmanFilter` holds $\hat x$ and $P$; `predict(u)` forms the prior and `update(y)` the posterior. It writes $P^+$ in **Joseph form**, $(I-KC)P^-(I-KC)^\top+KRK^\top$, which equals $(I-KC)P^-$ for this $K$ and reduces the risk of losing symmetry or positive semidefiniteness through rounding. The series' tracking example has the position and velocity of something moving at a roughly constant speed, sampled every $h=0.1$ s: $A=\begin{bmatrix}1&0.1\\0&1\end{bmatrix}$, only the position is measured, $C=\begin{bmatrix}1&0\end{bmatrix}$ with $R=0.25$, and the motion wanders with $Q=\operatorname{diag}(10^{-4},10^{-2})$, mostly in the velocity.

::: example One reading of the arrival rate
An autoscaler predicts 60 requests per second with variance 16 (a standard deviation of 4), and reads 70 from a counter whose noise has variance 9 (3 requests per second, 5% of 60). The gain is $K=16/(16+9)=0.64$, so the estimate moves to $60+0.64\times10=66.4$, with variance $16\times9/25=5.76$, a standard deviation of 2.4: narrower than both the prediction's 4 and the counter's 3. As precisions, $1/16+1/9=25/144$, and $144/25=5.76$.
```check
xg_ = symbols('xg_', real=True)
m_, P_, y_, R_ = 60, 16, 70, 9
K_ = Rational(P_, P_ + R_)
same(K_, Rational(16, 25))
rounds(K_, "0.64")
mp_, Pp_ = m_ + K_*(y_ - m_), P_*R_/Rational(P_ + R_)
same(mp_, Rational(332, 5))
rounds(mp_, "66.4")
rounds(Pp_, "5.76")
rounds(sqrt(Pp_), "2.4")
same(Rational(1, 16) + Rational(1, 9), Rational(25, 144))
same(1/(Rational(1, 16) + Rational(1, 9)), Pp_)
expo_ = -(xg_ - m_)**2/(2*P_) - (y_ - xg_)**2/(2*R_)
same(expand(expo_ + (xg_ - mp_)**2/(2*Pp_)).diff(xg_), 0)
holds(sqrt(Pp_) < 3 and sqrt(Pp_) < 4)
```
:::

::: example The first step of the tracking filter
From $\hat x=(0,0)$ and $P=I$, the prediction gives $P^-=AA^\top+Q=\begin{bmatrix}1.0101&0.1\\0.1&1.01\end{bmatrix}$, so $S=1.0101+0.25=1.2601$ and $K=(1.0101,\,0.1)/1.2601=(0.8016,\,0.0794)$. A large prior uncertainty against a sensor variance of 0.25 means the first measurement is believed 80%. The second entry matters more: a measurement of the position moves the estimate of the velocity, which is never measured, because the prediction made the two correlated (the 0.1 off the diagonal). That is how the filter learns the velocity at all.
```check
A1_ = Matrix([[1, Rational(1, 10)], [0, 1]])
C1_ = Matrix([[1, 0]])
Q1_ = diag(Rational(1, 10**4), Rational(1, 100))
R1_ = Rational(1, 4)
Pm1_ = A1_*eye(2)*A1_.T + Q1_
same(Pm1_, Matrix([[Rational(10101, 10000), Rational(1, 10)], [Rational(1, 10), Rational(101, 100)]]))
S1_ = (C1_*Pm1_*C1_.T)[0] + R1_
same(S1_, Rational(12601, 10000))
K1_ = Pm1_*C1_.T/S1_
rounds(K1_[0], "0.8016")
rounds(K1_[1], "0.0794")
holds(K1_[0] > Rational(8, 10))
```
:::

## The steady-state gain, and tuning it {#gain}

Substitute the correction into the prediction and the prior covariance follows its own recursion,
$$
\begin{aligned}
P^-_{k+1}={}&AP^-_kA^\top+Q\\
&-AP^-_kC^\top S_k^{-1}CP^-_kA^\top,
\end{aligned}
$$
which is Module 9's Riccati recursion with $A^\top$ for $A$ and $C^\top$ for $B$: the filter is the **dual** of the regulator, run forwards in time where the regulator runs backwards. When $(A,C)$ is detectable and $(A,Q^{1/2})$ is stabilisable, including modes on the unit circle, it converges to the solution of a DARE, and `loops.kalman_gain` gets it by calling SciPy's `solve_discrete_are` on the transposed matrices. For the tracking example the steady filter gain is $K=(0.1822,0.1809)$: the iterated recursion, `kalman_gain` and python-control agree to $10^{-14}$.

There are two ways to write the same filter, and libraries disagree on which gain to return. The **filter form** keeps the posterior: $\hat x^+=\hat x^-+K(y-C\hat x^-)$, then predict. The **predictor form** keeps only the predictions, in one recursion,
$$
\hat x^-_{k+1}=A\hat x^-_k+Bu_k+L(y_k-C\hat x^-_k),
$$
which is Module 8's observer, with the **predictor gain** $L=AK$. python-control's `dlqe(A, G, C, QN, RN)` returns $L$ (its documentation states this form), the prior covariance and the eigenvalues of $A-LC$. For the tracking example $L=(0.1822+0.1\times0.1809,\ 0.1809)=(0.2003,0.1809)$: substituting the predictor gain in the filter's position update gives each measurement 10% too much weight. The estimator's eigenvalues are $0.8998\pm0.0898j$, so the homogeneous error modes decay by a factor of about 0.904 per step. Process and measurement noise keep exciting those modes.

The gain converges fast. Started from $P=I$, it is $(0.8016,0.0794)$ after the first update, within 1% of the steady state from the 29th update on, and $(0.1822,0.1809)$ after the 300th, when the filter's own posterior standard deviation of the position is 0.2134. On the compute block's seeded run, the estimate's RMS position error over steps 50 to 299 (counted from 0, as the code and the widget count them) is 0.2436 against 0.5305 for the raw measurements.

The filter knows only the $Q$ and $R$ it is told, and tuning them is most of the work. Multiply $Q$, $R$ **and the initial covariance** by the same positive factor. The recursions show that every $P$ scales by that factor while $K$ and the estimates stay unchanged for the same data and initial mean. With the initial covariance fixed instead, the transient generally changes. The steady gain is still invariant if the Riccati recursion converges to the same stabilising branch. A $Q$ that is too small, or an $R$ that is too large, makes the filter trust its model: a small gain and an estimate that lags real changes. A $Q$ that is too large, or an $R$ too small, makes it chase the measurements: a large gain that lets the noise through. The uncertainty it reports is wrong too, and which way depends on which covariance is wrong: with $Q$ too small it is smaller than the real error, with $Q$ too large somewhat larger, while a wrong $R$ also scales the reported variance, so an $R$ that is too large overstates the error and one that is too small understates it (the example below). The table shows the RMS position errors from a 20,000-step simulation with the assumed $Q$ scaled by $q$, excluding the first 50 steps. The compute block also calculates the steady-state RMS errors from the Lyapunov equation.

| $q$ | simulated RMS error | filter's own $\sigma$ |
|---|---|---|
| 0.01 | 0.6323 | 0.1238 |
| 1 | 0.2116 | 0.2134 |
| 100 | 0.3132 | 0.3489 |

The correct covariances give the smallest RMS error and predict it accurately. When the assumed $Q$ is a hundredth of its true value, the filter underestimates the RMS error by a factor of about five. A mistuned filter's real error can be computed rather than simulated: the posterior error obeys $e^+_{k+1}=(I-KC)(Ae^+_k+w_k)-Kv_{k+1}$, so its steady covariance solves a discrete Lyapunov equation. In practice $R$ comes from the sensor, by measuring something that does not move; $Q$ is the real choice, and the check is consistency: the actual errors, or the innovations, should be as large as the filter says.

::: widget name=kalman
The widget runs the tracking example: 300 steps of 0.1 s from rest, the position measured with noise variance 0.25, and `loops.KalmanFilter` assuming $q$ times the true $Q$ and $r$ times the true $R$, from $\hat x=(0,0)$ and $P=I$. With the defaults ($q=r=1$), watch the gain panel: the position gain starts at 0.80, settles within about 3 s, and the readout ends at (0.1822, 0.1809), with a predicted standard deviation of 0.2134. Compare the two RMS readouts: the measurements' error sits near 0.5, the estimate's well below it. Drag $q$ down to 0.01: the gain falls to (0.0613, 0.0194) and the band narrows to $\sigma=0.1238$, while the estimate lags the truth and the ratio of actual to predicted error climbs well above 1 (in the long run it is 5.0). Drag $q$ up to 100: the gain rises to (0.4871, 1.4324) and the estimate starts to follow the measurements' noise. Then set $q=r=10$: why does the estimate barely move while the band widens by $\sqrt{10}$? Finally press New data a few times: which readouts change, and which never do?
:::

::: example The gain in two conventions
Iterating the prior recursion from $P=I$ reaches a fixed point whose position variance is $0.0557$. The filter gain's first entry is then $0.0557/(0.0557+0.25)=0.1822$, and $K=(0.1822,0.1809)$. The predictor gain is $AK$: the velocity entry is unchanged and the position entry gains $0.1\times0.1809$, giving $(0.2003,0.1809)$. The posterior variance of the position is $(1-0.1822)\times0.0557=0.1822\times0.25=0.0456$, a standard deviation of 0.2134, the band the filter reports.
```check
A2_ = Matrix([[1, Rational(1, 10)], [0, 1]])
C2_ = Matrix([[1, 0]])
Q2_ = diag(Rational(1, 10**4), Rational(1, 100))
R2_ = Rational(1, 4)
Pk_ = eye(2).evalf(30)
for _ in range(400):
    Pk_ = A2_*(Pk_ - Pk_*C2_.T*C2_*Pk_/((C2_*Pk_*C2_.T)[0] + R2_))*A2_.T + Q2_
Kk_ = Pk_*C2_.T/((C2_*Pk_*C2_.T)[0] + R2_)
rounds(Pk_[0, 0], "0.0557")
rounds(Kk_[0], "0.1822")
rounds(Kk_[1], "0.1809")
Lk_ = A2_*Kk_
rounds(Lk_[0], "0.2003")
rounds(Lk_[1], "0.1809")
near(Lk_[0], Kk_[0] + Kk_[1]/10, 1e-20)
post_ = ((eye(2) - Kk_*C2_)*Pk_)[0, 0]
near(post_, Kk_[0]*R2_, 1e-20)
rounds(post_, "0.0456")
rounds(sqrt(post_), "0.2134")
rounds(Lk_[0]/Kk_[0], "1.10")
rounds(sqrt(Rational(8998, 10000)**2 + Rational(898, 10000)**2), "0.904")
```
:::

::: example What a mistuned filter really does
With $q=0.01$ the steady gain is $(0.0613,0.0194)$. Solving the Lyapunov equation for the posterior error with the true $Q$ and $R$ gives a real RMS position error of 0.6191, while the filter's own posterior says 0.1238: a ratio of 5.0. With $q=100$ the gain is $(0.4871,1.4324)$, the real error 0.3138 and the reported one 0.3489, a ratio of 0.90. With $q=1$ the two agree at 0.2134. The simulations of 20,000 steps in the compute block land within about 2% of these values. Mistuning $R$ by the inverse factor gives the same gains, since only the ratio counts, but the reported variance is $r$ times as large: with $r=100$ the filter reports $10\times0.1238=1.238$, twice its real error of 0.6191, and with $r=0.01$ it reports 0.0349, a ninth of its real 0.3138.
```check
A3_ = Matrix([[1, Rational(1, 10)], [0, 1]])
C3_ = Matrix([[1, 0]])
Q3_ = diag(Rational(1, 10**4), Rational(1, 100))
R3_ = Rational(1, 4)
s11_, s12_, s22_ = symbols('s11_ s12_ s22_')
def mistuned_(qs_):
    Pq_ = eye(2).evalf(30)
    for _ in range(600):
        Pq_ = A3_*(Pq_ - Pq_*C3_.T*C3_*Pq_/((C3_*Pq_*C3_.T)[0] + R3_))*A3_.T + qs_*Q3_
    Kq_ = Pq_*C3_.T/((C3_*Pq_*C3_.T)[0] + R3_)
    G_ = eye(2) - Kq_*C3_
    Sg_ = Matrix([[s11_, s12_], [s12_, s22_]])
    sol_ = solve(list(G_*A3_*Sg_*A3_.T*G_.T + G_*Q3_*G_.T + Kq_*R3_*Kq_.T - Sg_), [s11_, s12_, s22_])
    return Kq_, sqrt(sol_[s11_]), sqrt((G_*Pq_)[0, 0])
Ka_, real_a_, own_a_ = mistuned_(Rational(1, 100))
rounds(Ka_[0], "0.0613")
rounds(Ka_[1], "0.0194")
rounds(real_a_, "0.6191")
rounds(own_a_, "0.1238")
rounds(real_a_/own_a_, "5.0")
Kb_, real_b_, own_b_ = mistuned_(100)
rounds(Kb_[0], "0.4871")
rounds(Kb_[1], "1.4324")
rounds(real_b_, "0.3138")
rounds(own_b_, "0.3489")
rounds(real_b_/own_b_, "0.90")
Kc_, real_c_, own_c_ = mistuned_(1)
rounds(real_c_, "0.2134")
rounds(own_c_, "0.2134")
holds(abs(Rational(6323, 10000)/real_a_ - 1) < Rational(25, 1000))
holds(abs(Rational(3132, 10000)/real_b_ - 1) < Rational(25, 1000))
holds(abs(Rational(2116, 10000)/real_c_ - 1) < Rational(25, 1000))
rounds(10*own_a_, "1.238")
rounds(10*own_a_/real_a_, "2.0")
rounds(own_b_/10, "0.0349")
rounds(own_b_/10/real_b_, "0.11")
```
:::

## LQG, and the autoscaler's load {#lqg}

Feed the estimate to the regulator, $u=-K\hat x$, with $K$ from LQR and $\hat x$ from a Kalman filter, and you have **linear quadratic Gaussian** (LQG) control. Two facts make it work. The **separation principle**: with fixed gains the closed loop's eigenvalues are those of $A-BK$ together with those of the estimator, as for Module 8's observers, so the two can be designed apart. And **certainty equivalence**: for the unconstrained linear Gaussian model here with control-independent noise and a finite-horizon expected quadratic cost, the best controller that sees only the measurements is exactly the corresponding time-dependent LQR gain applied to the Kalman estimate. In continuous time the steady-state filter (the Kalman–Bucy filter) has gain $L=PC^\top R^{-1}$ with $P$ from a CARE, which `lqr` computes when given $A^\top$ and $C^\top$.

What the combination does not inherit is LQR's robustness. Doyle (1978), "Guaranteed margins for LQG regulators" (*IEEE Transactions on Automatic Control* 23(4), 756–757), showed that LQG regulators have no guaranteed stability margins at all: the 60° and the gain range from 1/2 to infinity of [Module 9](module_09_EN.html#guarantees) belong to the loop with the true state, and an estimator in the loop can shrink them to almost nothing. His own example, a two-state plant, shows it:
$$
\begin{aligned}
\dot x&=\begin{bmatrix}1&1\\0&1\end{bmatrix}x+\begin{bmatrix}0\\1\end{bmatrix}u+\begin{bmatrix}1\\1\end{bmatrix}w,\\
y&=x_1+v,
\end{aligned}
$$
with running cost $q(x_1+x_2)^2+u^2$ (minimise the long-run expected cost per unit time), process noise of intensity $q$ along $(1,1)$ and measurement noise of intensity 1. The CARE gives $K=f\,(1,1)$ with $f=2+\sqrt{4+q}$, and the filter's CARE, by duality, $L=f\,(1,1)^\top$. Multiply the plant input by $m$, as an actuator that is stronger or weaker than modelled would. The closed loop's characteristic polynomial ends in the constant term $1+f^2(1-m)$, so the loop is unstable for every $m>1+1/f^2$. At $q=60$, $f=10$: the LQG loop is stable only for $m$ between 0.9297 and 1.01, so an actuator more than 1% stronger than modelled destabilises it, while the same $K$ fed the true state tolerates any $m$ above $2/f=0.2$. At $q=1000$ the range is 0.9730 to 1.0009. The lesson is not to avoid LQG but to check the margins of the loop that will actually run, estimator included, broken at the plant input as in Module 9.

Back to the autoscaler. The testbed's arrival rate is read once a second with 5% noise, a standard deviation of 3 requests per second at 60 and 4.5 at 90. A sizing rule that provisions for 80% utilisation, $n=\lceil\lambda/(0.8\mu)\rceil$ with $\mu=10$ requests per second per replica, flaps when it reads the raw rate: on the step from 60 to 90 requests per second, it changes the replica count 287 times in 600 s, nearly every other second, each change starting or stopping one or more pods. The same noisy arrivals drive both the service and the filter. The filter treats fluctuations about the mean as measurement noise. Model the underlying mean rate as a **random walk** seen through noise: $x_{k+1}=x_k+w_k$ with $Q=1$ (the rate may drift by about 1 request per second each second) and $y_k=x_k+v_k$ with $R=20.25$ ($4.5^2$). This scalar filter's gain has a closed form,
$$
\begin{aligned}
P^-&=\tfrac12\big(Q+\sqrt{Q^2+4QR}\big),\\
K&=P^-/(P^-+R),
\end{aligned}
$$
here $K=0.1989$, and in steady state the filter is exponential smoothing, $\hat x\leftarrow\hat x+0.1989\,(y-\hat x)$, with a time constant of 4.51 s. Across the three seeded runs, the filter cuts the RMS error in estimating the **mean** arrival rate from 3.93–3.96 to 1.20–1.30 requests per second. The code measures that error at sample indices 50–199 and 300–599 to avoid start-up and step transients. Over the full runs the number of replica changes drops from 260–287 to 35–43. The price is lag: after the step the estimate takes 7 to 9 s to reach 85.5, 95% of the new rate. The largest queue is not systematically worse (7.0, 27.3 and 13.8 against 7.0, 18.2 and 22.3 for the raw rule). Kubernetes' autoscaler damps flapping another way, with a tolerance band of ±0.1 and a five-minute window before scaling down, which Module 7 reads as a dead zone and a running maximum; a filter is the estimation answer, and Module 12 compares the approaches on the same traffic.

::: example The LQG margin, derived
For the plant above with $f=d$ (cost and noise weighted alike), $P=\begin{bmatrix}2f&f\\f&f\end{bmatrix}$ solves the CARE exactly when $f^2-4f-q=0$, which gives $K=B^\top P=f\,(1,1)$ and $f=2+\sqrt{4+q}$; $q=60$ gives $f=10$. With $K=f(1,1)$, $L=d(1,1)^\top$ and the input multiplied by $m$, SymPy finds the characteristic polynomial
$$
\begin{aligned}
&s^4+(d+f-4)s^3\\
&+(df-2d-2f+6)s^2\\
&+(2dfm-2df+d+f-4)s\\
&+1+df(1-m).
\end{aligned}
$$
A monic real Hurwitz polynomial needs a positive constant term, so $m<1+1/(df)=1.01$ at $f=d=10$; the other Hurwitz conditions put the lower end at $(97-8\sqrt{85})/25=0.9297$. With the true state the loop is $A-mBK$, with characteristic polynomial $s^2+(mf-2)s+1$, stable for every $m>2/f$.
```check
s_, m_, f_, d_, q_ = symbols('s_ m_ f_ d_ q_', positive=True)
Ad_ = Matrix([[1, 1], [0, 1]])
Bd_ = Matrix([0, 1])
Cd_ = Matrix([[1, 0]])
Pd_ = Matrix([[2*f_, f_], [f_, f_]])
care_ = Ad_.T*Pd_ + Pd_*Ad_ - Pd_*Bd_*Bd_.T*Pd_ + q_*Matrix([[1, 1], [1, 1]])
same(care_, (4*f_ - f_**2 + q_)*ones(2, 2))
same(care_.subs(q_, f_**2 - 4*f_), zeros(2, 2))
same_set(solve(f_**2 - 4*f_ - q_, f_), [2 + sqrt(q_ + 4), 2 - sqrt(q_ + 4)])
holds(2 - sqrt(4 + 60) < 0)
same((2 + sqrt(4 + q_)).subs(q_, 60), 10)
same(Bd_.T*Pd_, f_*Matrix([[1, 1]]))
Kd_ = f_*Matrix([[1, 1]])
Ld_ = d_*Matrix([1, 1])
Acl_ = Matrix(BlockMatrix([[Ad_, -m_*Bd_*Kd_], [Ld_*Cd_, Ad_ - Bd_*Kd_ - Ld_*Cd_]]))
cp_ = Poly((s_*eye(4) - Acl_).det(), s_).all_coeffs()
same(cp_, [1, d_ + f_ - 4, d_*f_ - 2*d_ - 2*f_ + 6, 2*d_*f_*m_ - 2*d_*f_ + d_ + f_ - 4, 1 + d_*f_*(1 - m_)])
same(solve(cp_[4].subs({f_: 10, d_: 10}), m_), [Rational(101, 100)])
a4_, a3_, a2_, a1_, a0_ = [c_.subs({f_: 10, d_: 10}) for c_ in cp_]
roots_ = solve(expand((a3_*a2_ - a1_)*a1_ - a3_**2*a0_), m_)
same(min(roots_), Rational(97, 25) - 8*sqrt(85)/25)
rounds(min(roots_), "0.9297")
mm_ = Rational(95, 100)
holds(all(v_ > 0 for v_ in [a3_, (a3_*a2_ - a1_).subs(m_, mm_), ((a3_*a2_ - a1_)*a1_ - a3_**2*a0_).subs(m_, mm_), a0_.subs(m_, mm_)]))
same((s_*eye(2) - (Ad_ - m_*Bd_*Kd_)).det().expand(), s_**2 + (m_*f_ - 2)*s_ + 1)
same(2/(2 + sqrt(4 + 60)), Rational(1, 5))
rounds(1 + 1/(2 + sqrt(1004))**2, "1.0009")
```
:::

::: example The arrival-rate filter in numbers
With $Q=1$ and $R=20.25$, $\sqrt{Q^2+4QR}=\sqrt{82}=9.055$, so $P^-=5.028$ and $K=5.028/25.278=0.1989$. Smoothing with $1-K=0.8011$ per second is a time constant of $-1/\ln0.8011=4.51$ s. For a rate that does not change, the estimate's error variance is $K^2R/(1-(1-K)^2)=KR/(2-K)$, so the noise's standard deviation is multiplied by $\sqrt{K/(2-K)}=0.3323$: from 3 to 1.0 at 60 requests per second and from 4.5 to 1.5 at 90. Without noise, the error after the $k$-th reading at the new rate is $30(1-K)^k$, which falls below 4.5 once $k\ge9$. The first of those readings is the step's own second, so the compute block, which counts from it, would show 8 s; noise moved the three runs to 7 to 9 s.
```check
Qa_, Ra_ = 1, Rational(2025, 100)
same(sqrt(Qa_**2 + 4*Qa_*Ra_), sqrt(82))
rounds(sqrt(82), "9.055")
Pa_ = (Qa_ + sqrt(Qa_**2 + 4*Qa_*Ra_))/2
rounds(Pa_, "5.028")
rounds(Pa_ + Ra_, "25.278")
Ka_ = Pa_/(Pa_ + Ra_)
rounds(Ka_, "0.1989")
same(Pa_**2 - Qa_*Pa_ - Qa_*Ra_, 0)
rounds(1 - Ka_, "0.8011")
rounds(-1/log(1 - Ka_), "4.51")
kk_ = symbols('kk_', positive=True)
same(simplify(kk_**2*Ra_/(1 - (1 - kk_)**2) - kk_*Ra_/(2 - kk_)), 0)
rounds(sqrt(Ka_/(2 - Ka_)), "0.3323")
rounds(3*sqrt(Ka_/(2 - Ka_)), "1.0")
rounds(Rational(9, 2)*sqrt(Ka_/(2 - Ka_)), "1.5")
holds(30*(1 - Ka_)**8 > Rational(9, 2) and 30*(1 - Ka_)**9 < Rational(9, 2))
same(Rational(855, 10), Rational(95, 100)*90)
```
:::

::: compute The tracking filter, its tuning, LQG's margins and an autoscaler's load
The first block copies from `loops.py` the filter, `KalmanFilter` and `kalman_gain`, the regulator `lqr`, and the autoscaling testbed's `traffic`, `Service` and `simulate_service`; none needed changing. The second runs the tracking example: the first step by hand, 300 seeded steps through `loops.KalmanFilter` (the widget's setting, with NumPy's random numbers instead of the widget's), and the steady state three ways, iterated, by SciPy and by python-control's `dlqe`. The third tunes the filter on 20,000 steps and computes each mistuned filter's real error exactly from a Lyapunov equation. The fourth builds the LQG loop of the two-state plant for three weights, checks the separation principle and searches for the range of input gains it survives. The fifth filters the arrival rate in the testbed and sizes the service from the raw and the filtered rate.
```python
import math
from dataclasses import dataclass

import numpy as np
import scipy.linalg as sla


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


def lqr(A, B, Q, R):
    """Continuous-time LQR: minimise the integral of x'Qx + u'Ru. Returns K (u = -Kx), the Riccati
    solution X and the closed-loop eigenvalues."""
    A, B = np.atleast_2d(A), np.atleast_2d(B)
    R = np.atleast_2d(R)
    X = sla.solve_continuous_are(A, B, Q, R)
    K = np.linalg.solve(R, B.T @ X)
    return K, X, np.linalg.eigvals(A - B @ K)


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
```
```python
import control as ct

# 1. The tracking example: position and velocity, h = 0.1 s, the position measured with noise variance 0.25
A = np.array([[1.0, 0.1], [0.0, 1.0]])
C = np.array([[1.0, 0.0]])
Qn = np.diag([1e-4, 1e-2])
Rn = np.array([[0.25]])

P_prior = A @ np.eye(2) @ A.T + Qn                     # the first step by hand, from x = (0, 0), P = I
K_first = P_prior @ C.T / (C @ P_prior @ C.T + Rn)
print("first prior covariance", np.round(P_prior, 4).tolist(), " first gain", np.round(K_first.ravel(), 4))


def simulate(steps, seed):
    """The true state and the measurements, with process and measurement noise from the seed."""
    rng = np.random.default_rng(seed)
    w = rng.standard_normal((steps, 2)) * np.sqrt(np.diag(Qn))
    v = rng.standard_normal(steps) * math.sqrt(Rn[0, 0])
    x, xs, ys = np.zeros(2), np.empty((steps, 2)), np.empty(steps)
    for k in range(steps):
        x = A @ x + w[k]
        xs[k], ys[k] = x, x[0] + v[k]
    return xs, ys


def run_filter(ys, q=1.0, r=1.0):
    """loops.KalmanFilter assuming q Qn and r Rn: estimates, gains and predicted position sd at each step."""
    kf = KalmanFilter(A, C, q * Qn, r * Rn)
    est, gains, sd = np.empty((len(ys), 2)), np.empty((len(ys), 2)), np.empty(len(ys))
    for k, y in enumerate(ys):
        kf.predict()
        kf.update(y)
        est[k], gains[k], sd[k] = kf.x, kf.K.ravel(), math.sqrt(kf.P[0, 0])
    return est, gains, sd


def rms(e):
    return math.sqrt(np.mean(np.square(e)))


xs, ys = simulate(300, seed=1)
est, gains, sd = run_filter(ys)
K_ss, L_ss, P_ss = kalman_gain(A, C, Qn, Rn)
near = np.nonzero(np.abs(gains - K_ss.ravel()).max(axis=1) <= 0.01 * np.abs(K_ss).max())[0]
print(f"filter's first gain {np.round(gains[0], 4)}; within 1% of the steady state from step {near[0]}")
print(f"after 300 steps: gain ({gains[-1, 0]:.4f}, {gains[-1, 1]:.4f}), predicted sd {sd[-1]:.4f}")
e_est, e_meas = rms(est[50:, 0] - xs[50:, 0]), rms(ys[50:] - xs[50:, 0])
print(f"RMS position error over steps 50-299: estimate {e_est:.4f}, measurements {e_meas:.4f};"
      f" estimate / predicted sd {e_est / sd[-1]:.2f}")

# 2. The steady state three ways: the Riccati recursion iterated, SciPy's DARE (kalman_gain), python-control
P = np.eye(2)
for sweeps in range(1, 10000):
    P_new = A @ (P - P @ C.T @ np.linalg.solve(C @ P @ C.T + Rn, C @ P)) @ A.T + Qn    # prior to next prior
    if np.abs(P_new - P).max() < 1e-15:
        break
    P = P_new
K_iter = P @ C.T @ np.linalg.inv(C @ P @ C.T + Rn)
L_ct, P_ct, E_ct = ct.dlqe(A, np.eye(2), C, Qn, Rn)
print(f"filter gain K: iterated ({sweeps} sweeps) {np.round(K_iter.ravel(), 4)}, kalman_gain {np.round(K_ss.ravel(), 4)},"
      f" difference {np.abs(K_iter - K_ss).max():.0e}")
print(f"predictor gain A K {np.round(L_ss.ravel(), 4)}; dlqe {np.round(L_ct.ravel(), 4)},"
      f" difference {np.abs(L_ct - L_ss).max():.0e}; dlqe's P is the prior: {np.allclose(P_ct, P_ss)}")
P_post = (np.eye(2) - K_ss @ C) @ P_ss
print(f"steady prior variance of the position {P_ss[0, 0]:.4f}, posterior {P_post[0, 0]:.4f}"
      f" (sd {math.sqrt(P_post[0, 0]):.4f}); estimator eigenvalues {np.round(E_ct, 4)}")
```
```output
first prior covariance [[1.0101, 0.1], [0.1, 1.01]]  first gain [0.8016 0.0794]
filter's first gain [0.8016 0.0794]; within 1% of the steady state from step 28
after 300 steps: gain (0.1822, 0.1809), predicted sd 0.2134
RMS position error over steps 50-299: estimate 0.2436, measurements 0.5305; estimate / predicted sd 1.14
filter gain K: iterated (158 sweeps) [0.1822 0.1809], kalman_gain [0.1822 0.1809], difference 6e-15
predictor gain A K [0.2003 0.1809]; dlqe [0.2003 0.1809], difference 0e+00; dlqe's P is the prior: True
steady prior variance of the position 0.0557, posterior 0.0456 (sd 0.2134); estimator eigenvalues [0.8998+0.0898j 0.8998-0.0898j]
```
```python
# 3. Tuning: the filter assumes q Qn (or r Rn), the data have Qn and Rn; 20,000 steps, errors from step 50 on
xs_long, ys_long = simulate(20000, seed=3)
print("    q   gain K             RMS error: simulated   exact   filter's own sd")
for q in (0.01, 0.1, 1.0, 10.0, 100.0):
    est_q, _, sd_q = run_filter(ys_long, q=q)
    Kq = kalman_gain(A, C, q * Qn, Rn)[0]
    G = np.eye(2) - Kq @ C                             # posterior error: e+ = (I - KC)(A e + w) - K v
    Sigma = sla.solve_discrete_lyapunov(G @ A, G @ Qn @ G.T + Kq @ Rn @ Kq.T)
    print(f"{q:6}   ({Kq[0, 0]:.4f}, {Kq[1, 0]:.4f})          {rms(est_q[50:, 0] - xs_long[50:, 0]):.4f}"
          f"     {math.sqrt(Sigma[0, 0]):.4f}   {sd_q[-1]:.4f}")
est10, gains10, sd10 = run_filter(ys, q=10.0, r=10.0)
print(f"q = r = 10 on the 300 steps: gain ({gains10[-1, 0]:.4f}, {gains10[-1, 1]:.4f}), predicted sd {sd10[-1]:.4f},"
      f" RMS error {rms(est10[50:, 0] - xs[50:, 0]):.4f}; estimates differ from q = r = 1 by at most"
      f" {np.abs(est10[50:, 0] - est[50:, 0]).max():.0e}")
same_gain = np.abs(kalman_gain(A, C, Qn, 100 * Rn)[0] - kalman_gain(A, C, 0.01 * Qn, Rn)[0]).max()
print(f"steady gain with r = 100 minus steady gain with q = 0.01: {same_gain:.0e}")
```
```output
    q   gain K             RMS error: simulated   exact   filter's own sd
  0.01   (0.0613, 0.0194)          0.6323     0.6191   0.1238
   0.1   (0.1066, 0.0598)          0.2888     0.2889   0.1632
   1.0   (0.1822, 0.1809)          0.2116     0.2134   0.2134
  10.0   (0.3038, 0.5277)          0.2461     0.2475   0.2756
 100.0   (0.4871, 1.4324)          0.3132     0.3138   0.3489
q = r = 10 on the 300 steps: gain (0.1822, 0.1809), predicted sd 0.6749, RMS error 0.2436; estimates differ from q = r = 1 by at most 5e-04
steady gain with r = 100 minus steady gain with q = 0.01: 1e-15
```
```python
# 4. LQG on a two-state plant: x' = [[1, 1], [0, 1]] x + [0, 1] u + [1, 1] w, y = x1 + v
Ap = np.array([[1.0, 1.0], [0.0, 1.0]])
Bp, Cp, Gp = np.array([[0.0], [1.0]]), np.array([[1.0, 0.0]]), np.array([[1.0], [1.0]])


def closed_loop(m, K, L):
    """Plant and estimator with the plant input multiplied by m; the controller applies u = -K xhat."""
    return np.block([[Ap, -m * Bp @ K], [L @ Cp, Ap - Bp @ K - L @ Cp]])


def stable_edge(stable, direction, limit):
    """From m = 1 (stable), take growing steps in one direction until the loop is unstable or the limit is
    reached, then bisect; returns the edge of the stable interval, or the limit if it is stable there."""
    inside, step = 1.0, 1e-4
    while True:
        trial = 1.0 + direction * step
        if direction * (trial - limit) >= 0:
            trial = limit
            if stable(limit):
                return limit
            break
        if not stable(trial):
            break
        inside, step = trial, step * 1.5
    outside = trial
    for _ in range(60):
        mid = (inside + outside) / 2
        inside, outside = (mid, outside) if stable(mid) else (inside, mid)
    return inside


for q in (5.0, 60.0, 1000.0):                       # the same number weights the cost and the process noise
    K, _, _ = lqr(Ap, Bp, q * Gp @ Gp.T, np.eye(1))            # cost: q (x1 + x2)^2 + u^2
    Lt, _, _ = lqr(Ap.T, Cp.T, q * Gp @ Gp.T, np.eye(1))       # Kalman-Bucy filter, by duality
    L = Lt.T
    poly_lqg = np.poly(closed_loop(1.0, K, L))
    poly_sep = np.polymul(np.poly(Ap - Bp @ K), np.poly(Ap - L @ Cp))
    lqg_ok = lambda m: np.linalg.eigvals(closed_loop(m, K, L)).real.max() < 0
    sf_ok = lambda m: np.linalg.eigvals(Ap - m * Bp @ K).real.max() < 0
    separation_error = np.abs(poly_lqg - poly_sep).max() / np.abs(poly_sep).max()
    assert separation_error < 1e-11
    print(f"q = {q:6g}: K = {np.round(K.ravel(), 4)}, L = {np.round(L.ravel(), 4)};"
          " separation: relative coefficient error (max norm) < 1e-11")
    print(f"   input gains kept stable: LQG ({stable_edge(lqg_ok, -1, 0.0):.4f}, {stable_edge(lqg_ok, 1, 1e3):.4f});"
          f" state feedback ({stable_edge(sf_ok, -1, 0.0):.4f}, at least {stable_edge(sf_ok, 1, 1e3):g})")
```
```output
q =      5: K = [5. 5.], L = [5. 5.]; separation: relative coefficient error (max norm) < 1e-11
   input gains kept stable: LQG (0.9150, 1.0400); state feedback (0.4000, at least 1000)
q =     60: K = [10. 10.], L = [10. 10.]; separation: relative coefficient error (max norm) < 1e-11
   input gains kept stable: LQG (0.9297, 1.0100); state feedback (0.2000, at least 1000)
q =   1000: K = [33.686 33.686], L = [33.686 33.686]; separation: relative coefficient error (max norm) < 1e-11
   input gains kept stable: LQG (0.9730, 1.0009); state feedback (0.0594, at least 1000)
```
```python
# 5. The autoscaler's arrival rate as a random walk seen through 5% noise, one reading per second
Qa, Ra = 1.0, 20.25                                    # drift of 1 (req/s)^2 per second; (5% of 90 req/s)^2
P_minus = (Qa + math.sqrt(Qa ** 2 + 4 * Qa * Ra)) / 2
K_rate = P_minus / (P_minus + Ra)
print(f"steady gain from the closed form {K_rate:.4f}, time constant {-1 / math.log(1 - K_rate):.2f} s,"
      f" noise sd multiplied by {math.sqrt(K_rate / (2 - K_rate)):.4f} for a constant rate")


def rate_filter():
    return KalmanFilter([[1.0]], [[1.0]], [[Qa]], [[Ra]], x0=[60.0], P0=[[Ra]])


def sizing(filtered, utilisation=0.8, mu=10.0):
    """Replicas for the arrival rate at 80% utilisation, from the raw reading or the filtered one."""
    kf = rate_filter()

    def controller(obs):
        rate = obs["arrivals"]
        if filtered:
            kf.predict()
            rate = kf.update(rate)[0]
        return math.ceil(rate / (utilisation * mu))
    return controller


steps = 600
t = np.arange(steps)
mean = np.where(t < steps // 3, 60.0, 90.0)
quiet = np.r_[50:200, 300:600]                         # away from the start and the step
print("seed   RMS rate error: raw  filtered   filter reaches 85.5   replica changes  max queue")
for seed in (0, 1, 2):
    lam = traffic("step", steps, seed=seed)
    kf, est = rate_filter(), np.empty(steps)
    for k, y in enumerate(lam):
        kf.predict()
        est[k] = kf.update(y)[0]
    reach = next(k for k in range(steps // 3, steps) if est[k] >= 85.5) - steps // 3
    runs = [simulate_service(Service(mu=10.0), lam, sizing(f), n0=8) for f in (False, True)]
    changes = [int(np.sum(r["desired"][1:] != r["desired"][:-1])) for r in runs]
    print(f"{seed:4}   {rms(lam[quiet] - mean[quiet]):18.2f} {rms(est[quiet] - mean[quiet]):9.2f}"
          f"   {reach:12d} s        {changes[0]:5d} {changes[1]:5d}    {runs[0]['queue'].max():5.1f} {runs[1]['queue'].max():5.1f}")
print(f"final gain of the filter {kf.K[0, 0]:.4f}")
```
```output
steady gain from the closed form 0.1989, time constant 4.51 s, noise sd multiplied by 0.3323 for a constant rate
seed   RMS rate error: raw  filtered   filter reaches 85.5   replica changes  max queue
   0                 3.96      1.20              9 s          287    35      7.0   7.0
   1                 3.93      1.30              7 s          260    43     18.2  27.3
   2                 3.96      1.30              9 s          280    42     22.3  13.8
final gain of the filter 0.1989
```
:::

The filter's gain after 300 steps matches the steady state to four digits and the posterior standard deviation it reports, 0.2134, is the one the widget shows. On this short run the estimate's error is 1.14 times the predicted one: 250 correlated errors are a small sample, and the 20,000-step run puts the correctly tuned filter's error at 0.2116 against 0.2134. Scaling $Q$ and $R$ by 10 together left the starting covariance $P=I$ unchanged, so the estimates differed during the initial transient. From step 50 onwards, the largest difference in the position estimates was about $5\times10^{-4}$. The reported standard deviation grew by $\sqrt{10}$ to 0.6749. The separation principle predicts that the closed-loop characteristic polynomial factors into the regulator and estimator polynomials. The relative error in the coefficient vector, measured in the maximum norm, is below $10^{-11}$ in each LQG example. The range of input gains shrinks from 0.9150 to 1.0400 at $q=5$ down to 0.9730 to 1.0009 at $q=1000$, while state feedback alone keeps a lower limit of $2/f$ (0.4000, 0.2000, 0.0594) and no upper one up to 1,000.

## Elsewhere on this site {#elsewhere}

[Mathematical Foundations, Module 21](../math/module_21_EN.html#s4) states Bayes' rule, [its Module 23](../math/module_23_EN.html#s6) covariance matrices and Gaussian structure, and [its Module 25](../math/module_25_EN.html#s5) updates a beta–Bernoulli posterior with new data, the Bayesian step that the filter takes for Gaussians. [Systems for AI, Module 3](../ai-systems/module_03_EN.html#queues) explains the queues whose load the autoscaler estimates, and [AI Module 10](../ai/module_10_EN.html#s12) relates arrival rate, latency and queue length by Little's law. In this series, [Module 9](module_09_EN.html#riccati) solves the Riccati equation the filter shares and [derives the margins](module_09_EN.html#guarantees) that LQG loses, Module 8 places observer poles by hand, Module 11 needs a state estimate for model predictive control, and Module 12 filters the capstone's load.

## Exercises {#exercises}

:::: exercise Two thermometers {#ex-10-1} ★
Two sensors read a CPU package's temperature at the same moment: 71.0 °C from one with a standard deviation of 2 °C, and 74.0 °C from one with 1 °C. Assume independent, unbiased Gaussian errors and a flat prior on temperature. (a) Combine them by adding precisions. (b) Treat the first reading as a prior and the second as a measurement, and apply one Kalman correction. (c) Do it in the other order.
::: solution
(a) Precisions $1/4$ and 1 add to $5/4$, so the variance is $0.8$, a standard deviation of 0.894 °C, and the mean is $(71/4+74)/(5/4)=73.4$ °C.

(b) $K=4/(4+1)=0.8$, so $71+0.8\times3=73.4$ °C, with variance $(1-0.8)\times4=0.8$.

(c) $K=1/(1+4)=0.2$, so $74+0.2\times(71-74)=73.4$ °C, with variance $0.8\times1=0.8$. The order does not matter, and the result is closer to the better sensor and more certain than either.
```check
v_ = 1/(Rational(1, 4) + 1)
same(v_, Rational(4, 5))
rounds(sqrt(v_), "0.894")
same((Rational(71, 4) + 74)*v_, Rational(367, 5))
rounds(Rational(367, 5), "73.4")
Kb_ = Rational(4, 5)
same(71 + Kb_*3, Rational(367, 5))
same((1 - Kb_)*4, Rational(4, 5))
Kc_ = Rational(1, 5)
same(74 + Kc_*(71 - 74), Rational(367, 5))
same((1 - Kc_)*1, Rational(4, 5))
```
:::
::::

:::: exercise The random-walk filter {#ex-10-2} ★★
For $x_{k+1}=x_k+w_k$, $y_k=x_k+v_k$ with variances $Q$ and $R$: (a) derive the steady prior variance $P^-=\tfrac12\big(Q+\sqrt{Q^2+4QR}\big)$ and show that the gain depends only on $Q/R$; (b) show that $K\approx\sqrt{Q/R}$ when $Q\ll R$, and compare for the arrival rate ($Q=1$, $R=20.25$); (c) what $Q$ gives a time constant of 2 s instead of 4.51 s, and what does it cost in noise?
::: solution
(a) In steady state $P^-=P^++Q$ and $P^+=P^-R/(P^-+R)$, so $P^-(P^-+R)=P^-R+Q(P^-+R)$, that is $(P^-)^2-QP^--QR=0$, whose positive root is the formula. Dividing by $R$, $P^-/R=\tfrac12\big(Q/R+\sqrt{(Q/R)^2+4Q/R}\big)$ and $K=(P^-/R)/(P^-/R+1)$ depend on $Q/R$ alone.

(b) When $Q\ll R$, $P^-\approx\sqrt{QR}$, much smaller than $R$, so $K\approx\sqrt{QR}/R=\sqrt{Q/R}$. For the arrival rate, $\sqrt{1/20.25}=0.2222$ against the exact 0.1989: the approximation is rough when $Q/R$ is as large as 0.05.

(c) A time constant of 2 s needs $1-K=e^{-1/2}$, $K=0.3935$. From (a), $P^-=KR/(1-K)$ and $Q=(P^-)^2/(P^-+R)=K^2R/(1-K)$, which is $5.17$ for $R=20.25$. The noise factor becomes $\sqrt{K/(2-K)}=0.4949$ instead of 0.3323: the estimate follows a step a little over twice as fast and lets half the noise through instead of a third.
```check
Qs_, Rs_, Ps_ = symbols('Qs_ Rs_ Ps_', positive=True)
same_set(solve(Ps_*(Ps_ + Rs_) - (Ps_*Rs_ + Qs_*(Ps_ + Rs_)), Ps_), [(Qs_ + sqrt(Qs_**2 + 4*Qs_*Rs_))/2, (Qs_ - sqrt(Qs_**2 + 4*Qs_*Rs_))/2])
holds((1 - sqrt(1 + 4*Rational(2025, 100)))/2 < 0)
Pf_ = (Qs_ + sqrt(Qs_**2 + 4*Qs_*Rs_))/2
Kf_ = Pf_/(Pf_ + Rs_)
lam_ = symbols('lam_', positive=True)
same(simplify(Kf_.subs({Qs_: lam_*Qs_, Rs_: lam_*Rs_}) - Kf_), 0)
eps_ = symbols('eps_', positive=True)
same(limit(Kf_.subs({Qs_: eps_**2, Rs_: 1})/eps_, eps_, 0), 1)
rounds(sqrt(1/Rational(2025, 100)), "0.2222")
rounds(Kf_.subs({Qs_: 1, Rs_: Rational(2025, 100)}), "0.1989")
K2s_ = 1 - exp(-Rational(1, 2))
rounds(K2s_, "0.3935")
Q2s_ = K2s_**2*Rational(2025, 100)/(1 - K2s_)
rounds(Q2s_, "5.17")
near(Kf_.subs({Qs_: Q2s_, Rs_: Rational(2025, 100)}), K2s_, 1e-20)
rounds(sqrt(K2s_/(2 - K2s_)), "0.4949")
```
:::
::::

:::: exercise No guaranteed stability margin for LQG {#ex-10-3} ★★★
In the two-state LQG example, the regulator's weight $q$ and the noise intensity $\sigma$ may differ, so that $K=f\,(1,1)$ with $f=2+\sqrt{4+q}$ and $L=d\,(1,1)^\top$ with $d=2+\sqrt{4+\sigma}$. (a) Show that the loop is unstable for every input gain $m>1+1/(df)$. (b) Keep the regulator at $q=60$ ($f=10$) and make the filter cautious, $\sigma=0$ ($d=4$). What is the upper limit now? (c) A larger $q$ widens the range of input gains that LQR with the true state tolerates. Why does it narrow the LQG loop's?
::: solution
(a) The constant term of the characteristic polynomial is $1+df(1-m)$, and a monic real polynomial with a negative constant term has a positive real root (the polynomial is negative at $s=0$ and positive for large $s$). So $m>1+1/(df)$ is unstable, and as $q$ and $\sigma$ grow, $df$ grows without bound and the margin above 1 vanishes. That is Doyle's point: no positive margin is guaranteed.

(b) With $f=10$ and $d=4$, $1+1/40=1.025$: a 2.5% margin instead of 1%. To check stability all the way up to this limit, write the polynomial as $s^4+10s^3+18s^2+as+b$. For $1\le m<1.025$ we have $10\le a=80m-70<12$ and $0<b=41-40m\le1$. The Routh tests $180>a$ and $180a>a^2+100b$ both hold. At the limit $b=0$ gives a zero pole.

(c) With the true state, a larger $q$ gives a larger $f$, and the loop $s^2+(mf-2)s+1$ is stable for $m>2/f$, a range that widens. In the LQG loop the controller acts on an estimate whose dynamics also contain $f$ and $d$; a larger gain multiplies any mismatch between the modelled and the real input, $df(1-m)$ in the constant term, so it amplifies exactly the model error that the margin is meant to absorb.
```check
s3_, m3_, f3_, d3_ = symbols('s3_ m3_ f3_ d3_', positive=True)
A3_ = Matrix([[1, 1], [0, 1]])
B3_ = Matrix([0, 1])
C3_ = Matrix([[1, 0]])
Acl3_ = Matrix(BlockMatrix([[A3_, -m3_*B3_*f3_*Matrix([[1, 1]])], [d3_*Matrix([1, 1])*C3_, A3_ - B3_*f3_*Matrix([[1, 1]]) - d3_*Matrix([1, 1])*C3_]]))
cp3_ = Poly((s3_*eye(4) - Acl3_).det(), s3_).all_coeffs()
same(cp3_[-1], 1 + d3_*f3_*(1 - m3_))
same(solve(cp3_[-1], m3_), [1 + 1/(d3_*f3_)])
same(2 + sqrt(4 + 0), 4)
same(2 + sqrt(4 + 60), 10)
same(1 + Rational(1, 40), Rational(41, 40))
rounds(Rational(41, 40), "1.025")
same((s3_*eye(2) - (A3_ - m3_*B3_*f3_*Matrix([[1, 1]]))).det().expand(), s3_**2 + (m3_*f3_ - 2)*s3_ + 1)
```
:::
::::

## Check yourself {#quiz}

```quiz
? For the tracking example, `kalman_gain` gives the filter gain (0.1822, 0.1809), but python-control's `dlqe` returns (0.2003, 0.1809). Why?
- [ ] python-control assumes a different measurement noise
- [x] `dlqe` returns the predictor gain $L=AK$, for the form that updates the prediction directly
- [ ] One of them has not converged
> $L=AK$ adds $0.1\times0.1809$ to the position entry. Use $K$ in $\hat x^+=\hat x^-+K(y-C\hat x^-)$ and $L$ in $\hat x^-_{k+1}=A\hat x^-_k+Bu_k+L(y_k-C\hat x^-_k)$.

? You multiply the assumed $Q$, $R$ and initial covariance by 10, keeping the data and initial mean fixed. What changes?
- [ ] The gain rises and the estimate gets noisier
- [ ] Nothing at all
- [x] The steady gain and the estimate stay the same, and the reported variance grows tenfold
> A common scale cancels from the gain at every step. If only $Q$ and $R$ were scaled, the first few gains could change.

? What did Doyle (1978) show about LQG regulators?
- [ ] They keep LQR's 60° phase margin if the filter is well tuned
- [x] They have no guaranteed margins: a well-designed LQG loop can be destabilised by an arbitrarily small change in the plant's gain
- [ ] They are unstable whenever the plant is
> The estimator removes the guarantee; in the two-state example an actuator more than 1% stronger destabilises the loop at $q=\sigma=60$, so check the margins of the loop that will run.
```
