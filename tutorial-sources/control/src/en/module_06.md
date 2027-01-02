---
title: Stability margins and robustness
part: 2
minutes: 95
needs: Modules 3 to 5
lead: Decide stability from a loop's frequency response with the Nyquist criterion, measure how far the loop is from instability with gain and phase margins and the peak sensitivity, see why feedback that helps at some frequencies must hurt at others, and find what a time delay costs. For a loop that integrates, the delay alone caps the gain.
goals:
  - State the Nyquist criterion and apply it by counting encirclements of −1, checked against the closed-loop poles; $10/(s+1)^3$ circles −1 twice and has two closed-loop poles in the right half-plane
  - Compute gain and phase margins and the peak sensitivity by hand and with python-control, reading its names correctly; $2/(s+1)^3$ has gain margin 4 at $\sqrt3$ rad/s, phase margin 67.60° and peak sensitivity $M_s=5/3$
  - Say what the sensitivity functions $S$ and $T$ limit, check Bode's sensitivity integral, and bound a delayed loop; for $ke^{-s\tau}/s$ the phase margin is $\pi/2-k\tau$ and the critical gain $\pi/(2\tau)$
---

Module 3 decided stability from the closed-loop poles. That takes a model good enough to compute poles from, and it answers only yes or no. A designer needs more. By how much can the plant's gain grow, how much extra lag can it pick up, and how late can the measurements arrive, before the loop oscillates? The answers come from the loop's frequency response $L(j\omega)$ (Module 5), which can be computed from a model or measured on a running system. This lesson derives the Nyquist criterion, which reads stability off the curve $L(j\omega)$; measures how far that curve stays from the point −1, as gain and phase margins and as the peak sensitivity; shows with Bode's sensitivity integral that loops of relative degree at least two cannot attenuate output disturbances at every frequency; and prices a time delay, the defect of every computing system whose metrics arrive late. Two loops run through it: $L(s)=2/(s+1)^3$, which is stable with room to spare, and $10/(s+1)^3$, which is not.

## The Nyquist criterion {#nyquist}

In the loop of Module 3, with loop transfer function $L=PC$ and unity negative feedback, the closed-loop poles are the roots of $1+L(s)=0$. With $L=n(s)/d(s)$ in lowest terms they are the roots of $d+n$: for $K/(s+1)^3$, the roots of $(s+1)^3+K$. The Nyquist criterion counts how many of them lie in the right half-plane without finding them.

It rests on the **argument principle**. Let $f$ be a ratio of polynomials and let $s$ travel once clockwise round a simple closed curve that passes through no zero or pole of $f$. Then $f(s)$ travels round the origin clockwise $Z-P$ times, where $Z$ and $P$ count the zeros and poles of $f$ inside the curve, with multiplicity. The reason is that $f$ is a product of factors $s-z_i$ divided by factors $s-p_k$, and angles add. The angle of $s-z_i$ turns once, clockwise, if $z_i$ is inside the curve, and comes back to where it started without a full turn if $z_i$ is outside; a pole's factor divides, so it turns the other way.

Take $f=1+L$, and as the curve the **Nyquist contour**: up the imaginary axis from $-jR$ to $jR$, then back through the right half-plane along a half-circle of radius $R$, a clockwise trip round the whole right half-plane once $R$ is large. The zeros of $1+L$ inside are the closed-loop poles in the right half-plane, and the poles of $1+L$ are those of $L$. On the half-circle a strictly proper $L$ shrinks to 0, so $1+L$ stays near 1 and adds no turns. On the imaginary axis $1+L(j\omega)$ turns about the origin exactly as $L(j\omega)$ turns about −1. So, with $N$ the number of clockwise encirclements of −1 by the curve $L(j\omega)$ as $\omega$ runs from $-\infty$ to $\infty$, anticlockwise ones counting as negative,
$$
Z=N+P .
$$
This is the **Nyquist criterion**. $Z$ is the number of closed-loop poles in the right half-plane, and $P$ the number of poles of $L$ there, which are known from the plant and the controller. Check first that the plot avoids −1. A hit would give a closed-loop pole on the imaginary axis. With that proviso the closed-loop transfer function is stable when $Z=0$, that is when $N=-P$. For a stable $L$, $P=0$ and the rule is short: the closed loop is stable if and only if the **Nyquist plot**, the curve $L(j\omega)$, avoids −1 and has zero net encirclements of it. For negative frequencies $L(-j\omega)$ is the complex conjugate of $L(j\omega)$, so that half of the curve is the mirror image of the other in the real axis, and plots usually draw $\omega>0$ alone, as the widget does. A pole of $L$ on the imaginary axis, such as an integrator's, needs a small detour into the right half-plane to leave the pole outside the contour. Check also for unstable modes hidden by cancellations before claiming internal stability. The integrating loops of the last section are read by their margins instead.

Why not just compute the poles? Given the unstable pole count and any required detours, the test uses the frequency response directly. It works for a time delay $e^{-s\tau}$, which is not a ratio of polynomials and gives infinitely many closed-loop poles, and for a frequency response measured on a running system with no model at all. And it shows how near the curve came to −1, which is what a margin measures.

::: example Three lags, stable and unstable
For $L=K/(s+1)^3$ with $K>0$ the phase is $-3\arctan\omega$, which reaches −180° at $\omega=\sqrt3$, since $\arctan\sqrt3=60°$. There $1+j\sqrt3=2e^{j\pi/3}$, so
$$
L(j\sqrt3)=\frac{K}{8e^{j\pi}}=-\frac K8 .
$$
The curve starts at $K$ for $\omega=0$, turns clockwise into the origin, and crosses the negative real axis once for $\omega>0$, at $-K/8$. For $K=2$ the crossing is at −0.25 and −1 lies outside the curve, so $N=0$ and, with $P=0$, $Z=0$. Indeed $(s+1)^3=-2$ gives $s=-1+2^{1/3}e^{\pm j\pi/3}=-0.370\pm1.091j$ and $s=-1-2^{1/3}=-2.260$, all in the left half-plane. For $K=10$ the crossing is at −1.25, beyond −1. Each half of the curve, for positive and for negative frequencies, carries $1+L$ once clockwise round the origin, so $N=2$ and $Z=2$: two closed-loop poles in the right half-plane. They are $-1+10^{1/3}e^{\pm j\pi/3}=0.0772\pm1.8658j$, beside $-3.1544$. The boundary is $K=8$, where the curve passes through −1 and two closed-loop poles sit on the imaginary axis at $\pm j\sqrt3$. The compute block counts the encirclements numerically, compares python-control's count and finds the poles.
```check
same(3*atan(sqrt(3)), pi)
same(expand((1 + I*sqrt(3))**3), -8)
same(simplify(k/(1 + I*sqrt(3))**3), -k/8)
same(Abs(1 + I*sqrt(3)), 2)
same(arg(1 + I*sqrt(3)), pi/3)
rounds(-Rational(2, 8), "-0.25")
rounds(-Rational(10, 8), "-1.25")
r2_ = -1 + 2**Rational(1, 3)*exp(I*pi/3)
near(N(expand((r2_ + 1)**3) + 2, 30), 0, 1e-25)
rounds(re(r2_), "-0.370")
rounds(im(r2_), "1.091")
rounds(-1 - 2**Rational(1, 3), "-2.260")
same((-1 - 2**Rational(1, 3) + 1)**3, -2)
r10_ = -1 + 10**Rational(1, 3)*exp(I*pi/3)
near(N(expand((r10_ + 1)**3) + 10, 30), 0, 1e-25)
rounds(re(r10_), "0.0772")
rounds(im(r10_), "1.8658")
rounds(-1 - 10**Rational(1, 3), "-3.1544")
holds(re(r10_) > 0)
same(expand((I*sqrt(3) + 1)**3 + 8), 0)
```
:::

## Margins and the sensitivity functions {#margins}

For a stable closed loop with one ordinary downward crossing of each kind, the **gain margin** $g_m$ is the factor by which the loop gain can grow before the closed loop goes unstable, and the **phase margin** $\varphi_m$ is the extra phase lag it can take. Each is read at a crossover. At the **phase crossover frequency** $\omega_{pc}$ the phase of $L$ is −180°, and
$$
g_m=1/|L(j\omega_{pc})| .
$$
At the **gain crossover frequency** $\omega_{gc}$ the gain $|L|$ is 1, and
$$
\varphi_m=180°+\arg L(j\omega_{gc}) .
$$
Both measure how far the Nyquist plot stays from −1, one along the negative real axis, the other round the unit circle. For a stable $L$ whose phase falls through −180° once and whose gain falls through 1 once, the closed loop is stable exactly when $g_m>1$ and $\varphi_m>0$. A third reading follows from the second: a delay $\tau$ takes $\omega_{gc}\tau$ radians of phase at the crossover without changing the gain (last section), so the **delay margin**, the first delay that brings this stable loop to the boundary, is $\varphi_m/\omega_{gc}$ with $\varphi_m$ in radians. With several crossovers, check every crossing for the first loss of stability.

python-control computes the margins with `gm, pm, wcg, wcp = ct.margin(L)`, and its names need care. Its docstring describes `wcg` as "Crossover frequency associated with gain margin (phase crossover frequency), where phase crosses below -180 degrees", and `wcp` the one associated with the phase margin, where the gain crosses below 1. So `wcg` is the phase crossover, whatever its name suggests, and the gain margin is a factor, not decibels. `ct.stability_margins` returns `(gm, pm, sm, wpc, wgc, wms)`, with clearer names and two more numbers, which the next paragraphs explain.

Two margins check only two directions, and a Nyquist plot can pass close to −1 between them. The sensitivity functions measure every direction. Let a disturbance $d$ add to the output and noise $n$ to the measurement, so that $y=L(r-y-n)+d$. Then
$$
y=Tr+Sd-Tn,
$$
with the **sensitivity function** $S=1/(1+L)$ and the **complementary sensitivity function** $T=L/(1+L)$, and $S+T=1$.

- $|S(j\omega)|$ is the factor by which feedback changes a disturbance at frequency $\omega$; without feedback the disturbance would pass unchanged. It also scales model errors: $dT/T=S\,dP/P$, so where $|S|=0.1$ a 10% error in the plant changes the closed-loop response by approximately 1% to first order. A designer wants $|S|$ small where the disturbances and the model errors are, usually at low frequency.
- $|T(j\omega)|$ is the share of sensor noise that reaches the output, and it limits how wrong the model may be. Assume a strictly proper nominal loop with internal stability under feedback. If the true plant is $P(1+\Delta)$ with $\Delta$ stable and proper, the loop stays stable as long as $|\Delta(j\omega)T(j\omega)|<1$ at every frequency. Indeed $1+L(1+\Delta)=(1+L)(1+T\Delta)$. The extra feedback loop has stable open-loop transfer $T\Delta$ and its Nyquist plot lies inside the unit circle, so it cannot encircle or hit −1. A designer wants $|T|$ small where the model is poor, usually at high frequency, where unmodelled lags and delays live.
- Since $S+T=1$, the two cannot both be small at the same frequency. The usual compromise makes $S$ small at low frequency and $T$ small at high. Designing a controller to keep both below chosen bounds at every frequency is $H_\infty$ control, beyond this series.

The **peak sensitivity** $M_s=\max_\omega|S(j\omega)|=1/\min_\omega|1+L(j\omega)|$ is the inverse of the shortest distance from the Nyquist plot to −1, and it bounds both margins. The plot stays on or outside the circle of radius $1/M_s$ about −1. Consider an upward gain limit $g_m>1$, a positive phase margin and $M_s>1$. At the phase crossover the plot is at $-1/g_m$, so $1-1/g_m\ge1/M_s$; at the gain crossover it is on the unit circle at an angle $\varphi_m$ from −1, a distance $2\sin(\varphi_m/2)$ away. Hence
$$
g_m\ge\frac{M_s}{M_s-1},\qquad \varphi_m\ge2\arcsin\frac1{2M_s} .
$$
A common design target is $M_s\le2$, which guarantees $g_m\ge2$ and $\varphi_m\ge28.96°$ under these conditions. For a **decrease** to a critical gain factor $g_m<1$, the distance is $1/g_m-1$, giving $g_m\le M_s/(M_s+1)$ instead. python-control's `sm` is $1/M_s$, and `wms` is the frequency where it occurs.
```check
P_, C_ = symbols('P_ C_', positive=True)
T_ = P_*C_/(1 + P_*C_)
same(simplify(diff(T_, P_)*P_/T_), 1/(1 + P_*C_))
L_ = symbols('L_')
same(simplify(1/(1 + L_) + L_/(1 + L_)), 1)
yy_, rr_, dd_, nn_ = symbols('yy_ rr_ dd_ nn_')
same(solve(Eq(yy_, L_*(rr_ - yy_ - nn_) + dd_), yy_)[0], L_/(1 + L_)*rr_ + dd_/(1 + L_) - L_/(1 + L_)*nn_)
same(Rational(1, 10)*10, 1)
gm_s, Ms_s = symbols('gm_s Ms_s', positive=True)
same(solve(Eq(1 - 1/gm_s, 1/Ms_s), gm_s)[0], Ms_s/(Ms_s - 1))
ph_s = symbols('ph_s', positive=True)
same(simplify(Abs(exp(I*(pi - ph_s)) + 1)**2), 4*sin(ph_s/2)**2)
same(2/(2 - 1), 2)
rounds(2*asin(Rational(1, 4))*180/pi, "28.96")
```

::: example The running pair's margins and sensitivity
For $L=2/(s+1)^3$, $g_m=8/2=4$ (12.04 dB) at $\omega_{pc}=\sqrt3=1.732$ rad/s. The gain $2/(1+\omega^2)^{3/2}$ is 1 at $\omega_{gc}=\sqrt{2^{2/3}-1}=0.7664$ rad/s, where the phase is −112.40°, so $\varphi_m=67.60°$ and the delay margin is $1.1798/0.7664=1.539$ s. `ct.margin` returns $(4.0, 67.60, 1.732, 0.7664)$. For $K=10$, $g_m=0.8$ and $\varphi_m=-7.03°$ at 1.908 rad/s: unstable, as the Nyquist plot showed. Returning to $K=2$, at zero frequency $S=1/3$ and $T=2/3$: a constant disturbance is cut to a third, and a unit step of the reference settles at 2/3, since the loop has no integrator (Module 4). With $x=\omega^2$,
$$
|1+L|^2=\frac{x^3+3x^2-9x+9}{(1+x)^3},
$$
which is smallest at $x=3/2$, where it is 0.36. So the plot comes within 0.6 of −1, at $\omega=1.2247$ rad/s, and $M_s=5/3=1.667$; `ct.stability_margins` reports `sm` 0.6000 at `wms` 1.2247. The bounds guarantee $g_m\ge2.5$ and $\varphi_m\ge34.92°$, and the actual margins, 4 and 67.60°, are better. The largest $|T|$ is exactly 1, at 1 rad/s, where $\operatorname{Re}L=-1/2$. Doubling the gain to $K=4$ halves the gain margin to 2, cuts the phase margin to 27.14° (Exercise 6.1) and raises $M_s$ to 3.
```check
same(Rational(8, 2), 4)
rounds(20*log(4, 10), "12.04")
rounds(sqrt(3), "1.732")
wgc_ = sqrt(2**Rational(2, 3) - 1)
rounds(wgc_, "0.7664")
same(2/(1 + wgc_**2)**Rational(3, 2), 1)
rounds(-3*atan(wgc_)*180/pi, "-112.40")
pm_ = 180 - 3*atan(wgc_)*180/pi
rounds(pm_, "67.60")
rounds(pm_*pi/180, "1.1798")
rounds((pm_*pi/180)/wgc_, "1.539")
same(Rational(8, 10), Rational(4, 5))
w10_ = sqrt(10**Rational(2, 3) - 1)
rounds(w10_, "1.908")
rounds(180 - 3*atan(w10_)*180/pi, "-7.03")
same(1/(1 + 2), Rational(1, 3))
same(2/(1 + 2), Rational(2, 3))
xx_ = symbols('xx_', positive=True)
Lx_ = 2/(1 + I*sqrt(xx_))**3
num6_ = expand((3 - 3*xx_)**2 + xx_*(3 - xx_)**2)
same(num6_, xx_**3 + 3*xx_**2 - 9*xx_ + 9)
same(simplify(expand(Abs(1 + Lx_)**2 - num6_/(1 + xx_)**3)), 0)
f6_ = num6_/(1 + xx_)**3
same(solve(diff(f6_, xx_), xx_), [Rational(3, 2)])
same(f6_.subs(xx_, Rational(3, 2)), Rational(36, 100))
same(sqrt(Rational(36, 100)), Rational(3, 5))
rounds(sqrt(Rational(3, 2)), "1.2247")
same(1/Rational(3, 5), Rational(5, 3))
rounds(Rational(5, 3), "1.667")
same(Rational(5, 3)/(Rational(5, 3) - 1), Rational(5, 2))
rounds(2*asin(Rational(3, 10))*180/pi, "34.92")
T6_ = 4/num6_
same(solve(diff(num6_, xx_), xx_), [1])
same(T6_.subs(xx_, 1), 1)
same(re(2/(1 + I)**3), -Rational(1, 2))
```
:::

Can a loop make $|S|$ small at every frequency? For rational loops of relative degree at least two, no. **Bode's sensitivity integral** (Bode, 1945) states that if $L$ has no poles in the right half-plane and at least two more poles than zeros (a **relative degree** of at least 2), and the closed loop is stable, then
$$
\int_0^\infty\ln|S(j\omega)|\,d\omega=0 .
$$
With poles $p_k$ of $L$ in the right half-plane the integral is $\pi\sum_k\operatorname{Re}p_k$, larger still. Where feedback helps, $|S|<1$ and $\ln|S|<0$, so every band of frequencies where disturbances are reduced must be paid for by a band where they are amplified, with total positive area under $\ln|S|$ at least as large as the magnitude of the negative area. The areas balance when the loop has no unstable poles. This is the **waterbed effect**: press the sensitivity down at low frequency and it rises somewhere else. The frequency axis here is linear, so in principle the rise could be spread thinly over a wide band; but above the bandwidth the loop gain is small and $|S|$ is pinned near 1, so in practice the rise comes as a peak near the crossover. With exactly one more pole than zero the right-hand side is $\pi\sum_{\operatorname{Re}p_k>0}\operatorname{Re}p_k-\frac\pi2\lim_{s\to\infty}sL(s)$ instead, which for $L=k/(s+1)$ with $k>0$ is $-\pi k/2$: such a loop can keep $|S|<1$ at every frequency. Real loops add lags from sensors, actuators and filters at high frequency, and with them the relative degree rises.
```check
k_ = symbols('k_', positive=True)
same(limit(s*k_/(s + 1), s, oo), k_)
```

::: example The waterbed, measured
Take $K/(s+1)^3$ for $K=1$, 2 and 4. At zero frequency $|S|=1/(1+K)$: 1/2, 1/3 and 1/5. $|S|=1$ where $|1+L|=1$, that is where $|L|^2+2\operatorname{Re}L=0$, which for these loops happens at $\omega^2=(2+K)/6$: at 0.7071, 0.8165 and 1 rad/s. Below that frequency feedback helps, and the area under $\ln|S|$ is −0.3035, −0.5737 and −1.0455. The positive area above that frequency cancels the negative area below it. The code checks that the absolute residual from numerical integration is below $10^{-10}$. Meanwhile the peak $M_s$ climbs from $9/7=1.286$ through $5/3=1.667$ to 3. Better rejection at low frequency was paid for with a higher peak, nearer the crossover.
```check
xx_ = symbols('xx_', positive=True)
Kk_ = symbols('Kk_', positive=True)
Lk_ = Kk_/(1 + I*sqrt(xx_))**3
same(simplify(expand(re(Lk_)*(1 + xx_)**3)), Kk_*(1 - 3*xx_))
same(simplify(Abs(Lk_)**2*(1 + xx_)**3), Kk_**2)
same(solve(Kk_**2 + 2*Kk_*(1 - 3*xx_), xx_), [(2 + Kk_)/6])
for K_, wtxt_ in [(1, "0.7071"), (2, "0.8165"), (4, "1")]:
    rounds(sqrt(Rational(2 + K_, 6)), wtxt_)
same([1/(1 + K_) for K_ in (1, 2, 4)], [Rational(1, 2), Rational(1, 3), Rational(1, 5)])
for K_, Ms_txt, Ms_exact in [(1, "1.286", Rational(9, 7)), (2, "1.667", Rational(5, 3)), (4, "3", 3)]:
    fK_ = ((1 + K_ - 3*xx_)**2 + xx_*(3 - xx_)**2)/(1 + xx_)**3
    crit_ = solve(diff(fK_, xx_), xx_)
    same(len(crit_), 1)
    same(1/sqrt(fK_.subs(xx_, crit_[0])), Ms_exact)
    rounds(Ms_exact, Ms_txt)
import mpmath as mp_
mp_.mp.dps = 30
for K_, below_txt in [(1, "-0.3035"), (2, "-0.5737"), (4, "-1.0455")]:
    lnS_ = lambda om, K_=K_: -mp_.log(abs(1 + K_/(1 + 1j*om)**3))
    w1_ = mp_.sqrt(mp_.mpf(2 + K_)/6)
    below_ = mp_.quad(lnS_, [0, w1_])
    above_ = mp_.quad(lnS_, [w1_, 2*w1_, 10, mp_.inf])
    rounds(below_, below_txt)
    rounds(above_, below_txt.replace("-", ""))
    holds(abs(below_ + above_) < 1e-20)
mp_.mp.dps = 15
```
:::

## Time delay {#delay}

A **time delay** of $\tau$ seconds passes its input on unchanged but late, $y(t)=u(t-\tau)$, with transfer function $e^{-s\tau}$. At $s=j\omega$,
$$
|e^{-j\omega\tau}|=1,\qquad \arg e^{-j\omega\tau}=-\omega\tau ,
$$
in radians. A delay changes no gain and takes phase in proportion to frequency: the faster the loop, the more phase it costs. It is not a ratio of polynomials, so the Routh–Hurwitz test of Module 3 cannot handle it, but the Nyquist criterion and the margins can. `loops.margins` takes the delay exactly. With python-control you can supply frequency-response data including the delay to `margin(mag, phase, omega)`, giving the phase in degrees. To use `margin(sys)` with a rational transfer function, the example replaces the delay by `ct.pade(tau, n)`. This ratio of degree-$n$ polynomials matches the first $2n+1$ terms of the Taylor series of $e^{-s\tau}$ and is accurate at low frequencies.

Many plants integrate: a queue integrates the difference between arrivals and service, a tank its inflow, a cart its velocity. Under proportional control with a delay the loop is $L(s)=ke^{-s\tau}/s$. Its gain $k/\omega$ is 1 at $\omega_{gc}=k$, and its phase is $-\pi/2-\omega\tau$. So
$$
\begin{aligned}
\varphi_m&=\pi/2-k\tau,\\
\omega_{pc}&=\pi/(2\tau),\quad g_m=\pi/(2k\tau).
\end{aligned}
$$
For $\tau>0$ the closed loop is stable exactly when $0<k\tau<\pi/2$. At the **critical gain** $\pi/(2\tau)$, $s=\pm jk$ solves $s+ke^{-s\tau}=0$, so the endpoint is excluded. To see why, any root with $\operatorname{Re}s\ge0$ satisfies $|s|\le k$. For $0<k\tau<\pi/2$ this gives $\cos(\tau\operatorname{Im}s)>0$, contradicting $\operatorname{Re}s=-k e^{-\tau\operatorname{Re}s}\cos(\tau\operatorname{Im}s)$. As $k$ increases, every imaginary-axis crossing goes to the right since $ds/dk=s/[k(1+s\tau)]$ has positive real part there. The bound $|s|\le k$ prevents roots escaping to infinity in the right half-plane over a finite gain interval. Since the crossover is $k$, the delay caps the speed of the loop too. A phase margin of 45° needs $k\tau=\pi/4$, a crossover of $0.785/\tau$, and 60° needs $0.524/\tau$: a loop cannot correct faster than about one radian per delay.
```check
tau_, om_ = symbols('tau_ om_', positive=True)
same(Abs(exp(-I*om_*tau_)), 1)
kk_ = symbols('kk_', positive=True)
Ld_ = kk_*exp(-I*om_*tau_)/(I*om_)
same(simplify(Abs(Ld_)), kk_/om_)
same(simplify(Ld_.subs(om_, pi/(2*tau_))), -2*kk_*tau_/pi)
same(simplify(Ld_.subs(om_, kk_)/exp(-I*(pi/2 + kk_*tau_))), 1)
same(solve(Eq(pi/2 - kk_*tau_, pi/4), kk_)[0]*tau_, pi/4)
rounds(pi/4, "0.785")
same(solve(Eq(pi/2 - kk_*tau_, pi/3), kk_)[0]*tau_, pi/6)
rounds(pi/6, "0.524")
rounds(pi/20, "0.157")
```

::: example A one-second delay
With $\tau=1$ s and $k=1$, $\varphi_m=90°-57.30°=32.70°$ and $g_m=\pi/2\approx1.571$. The stability boundary is at $k=\pi/2$. At $k=1.5$ the margin is 4.06°, and at $k=1.6$ it is −1.67°. Exact closed-loop poles confirm this. They are the roots of $s+ke^{-s\tau}=0$, infinitely many. Multiplying by $\tau e^{s\tau}$ gives $(s\tau)e^{s\tau}=-k\tau$, which Lambert's $W$ function solves: $s=W_n(-k\tau)/\tau$ on branch $n\in\mathbb Z$. Of the branches the compute block tries, the principal branch gives one of the two rightmost conjugate roots. The pairs are $-0.0328\pm1.5496j$ for $k=1.5$ and $0.0131\pm1.5791j$ for $k=1.6$, just inside and just outside the stable half-plane. The simulation places the delay in the measurement path, which gives the same characteristic equation. Between 100 and 120 s the maximum absolute step error is about 0.0401 for $k=1.5$ and exceeds 5 for $k=1.6$. For $2/(s+1)^3$, the same one-second delay adds a phase lag of 0.7664 radians (43.91°) at gain crossover, leaving a phase margin of 23.69°.
```check
rounds(180/pi, "57.30")
rounds(90 - 180/pi, "32.70")
rounds(pi/2, "1.571")
rounds(90 - Rational(3, 2)*180/pi, "4.06")
rounds(90 - Rational(8, 5)*180/pi, "-1.67")
W15_ = LambertW(-Rational(3, 2)).evalf(30)
W16_ = LambertW(-Rational(8, 5)).evalf(30)
near(W15_*exp(W15_), -Rational(3, 2), 1e-25)
rounds(re(W15_), "-0.0328")
rounds(im(W15_), "1.5496")
rounds(re(W16_), "0.0131")
rounds(im(W16_), "1.5791")
near(W16_ + Rational(8, 5)*exp(-W16_), 0, 1e-25)
wgc_ = sqrt(2**Rational(2, 3) - 1)
rounds(wgc_*180/pi, "43.91")
rounds(wgc_*180/pi, "43.9")
rounds(180 - 3*atan(wgc_)*180/pi - wgc_*180/pi, "23.69")
```
:::

::: widget name=margins
Start from the defaults: three lags, $K=2$, $\tau=0$. The Nyquist plot crosses the negative real axis at −0.25, and the readouts show a gain margin of 4 (12.04 dB) at $\omega_{pc}=1.732$ rad/s, a phase margin of 67.60° at $\omega_{gc}=0.7664$ rad/s, $M_s=1.667$ with $1/M_s=0.6$, and a stable loop. Raise $K$ past 8: the crossing passes −1, the gain margin falls below 1 and the readout turns to unstable. Back at $K=2$, raise the delay. $\omega_{gc}$ stays at 0.7664 rad/s, because a delay changes no gain, but the phase margin falls by 43.9° for every second of delay, and the loop turns unstable between 1.50 and 1.55 s, as the delay margin of 1.539 s predicts. Watch the Nyquist plot curl round towards −1 as the delay grows. Then choose the integrator with $K=2$: at what delay should it fail?
:::

Computing systems are full of delays, because their measurements arrive late. Kubernetes' Horizontal Pod Autoscaler reconciles every 15 s by default (`HorizontalPodAutoscalerSyncPeriod` in `config/v1alpha1/defaults.go`, in Kubernetes' `pkg/controller/podautoscaler`), and the replica count it sets holds until the next sync. A value held for $h$ seconds is a delay in disguise: the hold's frequency response is
$$
\frac{1-e^{-j\omega h}}{j\omega h}=e^{-j\omega h/2}\,\frac{\sin(\omega h/2)}{\omega h/2},
$$
a delay of exactly $h/2$ times a real factor that is close to 1 while $\omega h$ is small, 0.9933 at $\omega h=0.4$ (Module 7 derives the hold). So at low frequencies a 15 s sync alone acts like a delay of about 7.5 s, and a metric that is already old when it is read adds its age. Take a queue served at $\mu=10$ requests per second per replica, $\dot q=\lambda-\mu n$, under a proportional autoscaler $n=n_0+k_p(q-q^*)$. Its loop is $\mu k_pe^{-s\tau}/s$, an integrator with delay, so with $\tau=7.5$ s the estimate says it is stable for $\mu k_p<\pi/15$, that is $k_p<0.0209$ replicas per queued request, and that a 45° margin needs $k_p\approx0.0105$, a crossover of 0.105 rad/s. The sampled loop itself is stricter. With $n_0=\lambda/\mu$ and $k_p>0$, while the queue remains positive its error changes over one sync by $-\mu k_ph$ times itself, $e_{k+1}=(1-\mu k_ph)e_k$, which is stable exactly when $0<\mu k_ph<2$: $k_p<0.0133$, not 0.0209, and at the unrounded gain $k_p=\pi/300\approx0.0105$ the error flips sign at every sync, retaining about 0.571 of its previous magnitude. A delay of $h/2$ is a low-frequency estimate, and this loop fails at the Nyquist frequency, where the estimate is weakest (Module 7). Module 4's PI controller was designed as if the queue were measured instantly. Its loop $\mu(k_ps+k_i)/s^2$ has a phase margin of 65.16° at 0.690 rad/s (Exercise 5.2), and a delay of $1.137/0.690=1.648$ s removes all of it, so at a 15 s sync, with more than four times that delay, the loop would be unstable. Module 7 analyses the sampled loop exactly, and Module 12 designs an autoscaler for metrics that arrive late.
```check
hh_ = symbols('hh_', positive=True)
same(simplify(((1 - exp(-I*om_*hh_))/(I*om_*hh_) - exp(-I*om_*hh_/2)*sin(om_*hh_/2)/(om_*hh_/2)).rewrite(exp)), 0)
same(pi/(2*Rational(15, 2)), pi/15)
rounds(pi/15/10, "0.0209")
rounds(pi/(4*Rational(15, 2))/10, "0.0105")
rounds(pi/(4*Rational(15, 2)), "0.105")
rounds(2/(10*15), "0.0133")
rounds(1 - 10*(pi/(4*Rational(15, 2))/10)*15, "-0.571")
mu_, ki_, zeta_ = 10, Rational(2, 100), Rational(7, 10)
kp_ = 2*zeta_*sqrt(mu_*ki_)/mu_
wgc_pi = sqrt(((mu_*kp_)**2 + sqrt((mu_*kp_)**4 + 4*(mu_*ki_)**2))/2)
pm_pi = atan(wgc_pi/(ki_/kp_))
rounds(pm_pi*180/pi, "65.16")
rounds(pm_pi, "1.137")
rounds(wgc_pi, "0.690")
rounds(pm_pi/wgc_pi, "1.648")
holds(Rational(15, 2)/(pm_pi/wgc_pi) > 4)
x4_ = Rational(2, 5)
rounds(sin(x4_/2)/(x4_/2), "0.9933")
```

::: compute Nyquist, margins, the waterbed and delay
The block copies from the series' library, `loops.py`: `tf_eval`, `poles`, `freqresp`, `margins` and `sensitivity_peak`. This lesson adds `encirclements`, which counts the turns of $1+L(j\omega)$ round the origin; `sensitivity_integral`, which integrates $\ln|S|$ with SciPy's `quad`, split where $|S|=1$; and `delay_loop_error`, which simulates an integrator under feedback through a delay. The block prints (1) the encirclements counted in NumPy and by python-control's `nyquist_response`, against the closed-loop poles; (2) the margins from `loops.margins`, `ct.margin` and `ct.stability_margins`, with $M_s$ and the margins it guarantees; (3) Bode's sensitivity integral for three gains and for a loop of relative degree 1; (4) the integrator with a one-second delay: the phase margin by formula, by `loops.margins` and by a Padé approximation in python-control, the rightmost closed-loop pole from Lambert's $W$ and the error of a simulation; and (5) the margins of Module 4's PI autoscaler, the phase of a hold, and the gain limit for a proportional autoscaler behind a 15 s sync, by the delay estimate and from the sampled loop. It takes about 2 seconds.
```python
import math

import numpy as np
import scipy.integrate as sint
import scipy.optimize as sopt
import scipy.special as sspec

# ---- from loops.py, the series' library ----------------------------------------------------------------

def tf_eval(num, den, s):
    """G(s) = num(s)/den(s) at a complex point or array of points."""
    return np.polyval(num, s) / np.polyval(den, s)


def poles(den):
    """Roots of the denominator, sorted by real part then imaginary part."""
    r = np.roots(den)
    return r[np.lexsort((r.imag, r.real))]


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


# ---- new in this lesson ----------------------------------------------------------------------------------

def encirclements(num, den, wmax=1e6, points=400001):
    """Net clockwise encirclements of -1 by L(jw) as w runs from -wmax to wmax (L strictly proper, with no
    poles on the imaginary axis): minus the total change in the angle of 1 + L(jw), divided by 2 pi."""
    half = np.logspace(-6, np.log10(wmax), points // 2)
    w = np.concatenate([-half[::-1], [0.0], half])
    angle = np.unwrap(np.angle(1 + freqresp(num, den, w)))
    return -(angle[-1] - angle[0]) / (2 * np.pi)


def sensitivity_integral(num, den):
    """Bode's integral of ln|S(jw)| over w from 0 to infinity, split at the frequency where |S| = 1
    (the lowest crossing): returns (that frequency, the area below it, the area above it, their sum)."""
    lnS = lambda x: -math.log(abs(1 + freqresp(num, den, x)))
    w = np.logspace(-4, 4, 4001)
    k = int(np.argmax(np.abs(1 + freqresp(num, den, w)) < 1))
    w1 = sopt.brentq(lambda x: abs(1 + freqresp(num, den, x)) - 1, w[k - 1], w[k], xtol=1e-14)
    below = sint.quad(lnS, 0, w1, limit=200)[0]
    above = sint.quad(lnS, w1, np.inf, limit=200)[0]
    return w1, below, above, below + above


def delay_loop_error(k, tau, t_end, h=0.001):
    """Simulate y' = k (1 - y(t - tau)) from rest, the unit-step response of the loop k e^(-s tau)/s with
    unity feedback, by Euler steps of h with the delay as a buffer of tau/h samples; return the largest
    |1 - y| over the last 20 s."""
    d, n = int(round(tau / h)), int(round(t_end / h))
    y = np.zeros(n + 1)
    for i in range(n):
        y[i + 1] = y[i] + h * k * (1 - (y[i - d] if i >= d else 0.0))
    return np.max(np.abs(1 - y[-int(round(20 / h)):]))


import control as ct   # python-control 0.10.2, to compare

lags = [1.0, 3.0, 3.0, 1.0]                            # (s + 1)^3

print("1. The Nyquist criterion: encirclements of -1 against closed-loop poles in the right half-plane")
cases = [("2/(s+1)^3", [2.0], lags), ("8.5/(s+1)^3", [8.5], lags), ("10/(s+1)^3", [10.0], lags),
         ("2/(s-1)", [2.0], [1.0, -1.0]), ("0.5/(s-1)", [0.5], [1.0, -1.0])]
print("   loop            P   N (NumPy)  N (python-control)  Z = N + P  closed-loop poles in the RHP")
for label, num, den in cases:
    P = int(np.sum(poles(den).real > 0))
    N = encirclements(num, den)
    count = ct.nyquist_response(ct.tf(num, den)).count
    cl = poles(np.polyadd(den, num))
    cl_ct = ct.feedback(ct.tf(num, den)).poles()
    assert np.allclose(np.sort_complex(cl), np.sort_complex(cl_ct))
    print(f"   {label:13s}  {P:2d}  {round(N, 4) + 0.0:8.4f}  {count:10d}           {round(N) + P:4d}       "
          f"{int(np.sum(cl.real > 0))}: " + ", ".join(f"{p.real:.4f}{p.imag:+.4f}j" for p in cl if p.real > 0))
print("   closed-loop poles of 10/(s+1)^3:", ", ".join(f"{p.real:.4f}{p.imag:+.4f}j" for p in poles(np.polyadd(lags, [10.0]))))

print("2. Margins and sensitivity: loops.margins against python-control")
for K in (2.0, 4.0, 10.0):
    m = margins([K], lags)
    gm, pm, wcg, wcp = ct.margin(ct.tf([K], lags))
    gm2, pm2, sm, wpc, wgc, wms = ct.stability_margins(ct.tf([K], lags))
    print(f"   K = {K:4.1f}  mine:   gm {m['gm']:.4f} ({20 * math.log10(m['gm']):6.2f} dB) at wpc {m['wpc']:.4f}, "
          f"pm {m['pm']:7.2f}° at wgc {m['wgc']:.4f}")
    print(f"             margin: gm {gm:.4f}, pm {pm:7.2f}°, wcg {wcg:.4f} (phase crossover), wcp {wcp:.4f} (gain crossover)")
    if K < 8:
        Ms, wMs = sensitivity_peak([K], lags)
        print(f"             Ms {Ms:.4f} at {wMs:.4f} rad/s; stability_margins: sm {sm:.4f} at wms {wms:.4f}, 1/sm {1 / sm:.4f}; "
              f"guaranteed gm >= {Ms / (Ms - 1):.2f}, pm >= {math.degrees(2 * math.asin(1 / (2 * Ms))):.2f}°")
w = np.logspace(-4, 4, 40001)
L2 = freqresp([2.0], lags, w)
T2 = np.abs(L2 / (1 + L2))
print(f"   2/(s+1)^3: S(0) = {abs(1 / (1 + L2[0])):.4f}, T(0) = {T2[0]:.4f}, largest |T| {T2.max():.4f} at {w[T2.argmax()]:.4f} rad/s")
print(f"   2/(s-1): python-control's margin {tuple(round(float(v), 4) for v in ct.margin(ct.tf([2.0], [1.0, -1.0])))}; "
      f"|S(jw)| between {np.min(1 / np.abs(1 + freqresp([2.0], [1.0, -1.0], w))):.6f} and "
      f"{np.max(1 / np.abs(1 + freqresp([2.0], [1.0, -1.0], w))):.6f}")

print("3. Bode's sensitivity integral: the area of ln|S| below 1 equals the area above")
for K in (1.0, 2.0, 4.0):
    w1, below, above, total = sensitivity_integral([K], lags)
    assert abs(total) < 1e-10
    print(f"   K = {K:3.1f}: |S| = 1 at {w1:.4f} rad/s; |S(0)| = {1 / (1 + K):.4f}; area below {below:.4f}, above {above:+.4f}, "
          f"|sum| < 1e-10; Ms {sensitivity_peak([K], lags)[0]:.4f}")
total1 = sint.quad(lambda x: -math.log(abs(1 + freqresp([2.0], [1.0, 1.0], x))), 0, np.inf, limit=400)[0]
print(f"   relative degree 1, 2/(s+1): integral {total1:.4f} (-pi k/2 = {-math.pi:.4f})")

print("4. Time delay: L = k e^(-s tau)/s with tau = 1 s")
tau = 1.0
print("   k     pm = 90 - k tau (deg)  loops.margins     pade(6) + margin  rightmost pole (Lambert W)   max |1 - y|, 100-120 s")
for k in (0.5, 1.0, 1.5, 1.6):
    m = margins([k], [1.0, 0.0], delay=tau)
    num_p, den_p = ct.pade(tau, 6)
    Lp = ct.tf([k], [1.0, 0.0]) * ct.tf(num_p, den_p)
    pm_pade = ct.margin(Lp)[1]
    branches = [sspec.lambertw(-k * tau, b) / tau for b in range(-3, 4)]
    right = branches[3]                                # the principal branch, b = 0
    assert all(right.real >= z.real - 1e-12 for z in branches)
    err = delay_loop_error(k, tau, 120.0)
    print(f"   {k:3.1f}   {90 - math.degrees(k * tau):8.2f}               {m['pm']:7.2f}° gm {m['gm']:.4f}   "
          f"{pm_pade:7.2f}°          {right.real:+.4f}{right.imag:+.4f}j            {err:.3f}")
print(f"   largest stable gain pi/(2 tau) = {math.pi / (2 * tau):.4f}")
m3 = margins([2.0], lags)
tau_max = math.radians(m3["pm"]) / m3["wgc"]
print(f"   2/(s+1)^3: delay margin {tau_max:.4f} s; with a delay of 1.50 s pm {margins([2.0], lags, delay=1.5)['pm']:.2f}°, "
      f"with 1.55 s {margins([2.0], lags, delay=1.55)['pm']:.2f}°")
print(f"   2/(s+1)^3 with 1 s of delay: pm {margins([2.0], lags, delay=1.0)['pm']:.2f}°, largest stable K "
      f"{2.0 * margins([2.0], lags, delay=1.0)['gm']:.4f}")

print("5. Late metrics: a queue (mu = 10 per replica) under an autoscaler")
mu, ki, zeta = 10.0, 0.02, 0.7
kp = 2 * zeta * math.sqrt(mu * ki) / mu
m = margins([mu * kp, mu * ki], [1.0, 0.0, 0.0])
print(f"   Module 4's PI (kp = {kp:.4f}, ki = {ki}): pm {m['pm']:.2f}° at wgc {m['wgc']:.4f} rad/s; "
      f"a delay of {math.radians(m['pm']) / m['wgc']:.3f} s removes it all")
h = 15.0
x = 0.4
hold = (1 - np.exp(-1j * x)) / (1j * x)
print(f"   a sample-and-hold of h = {h:.0f} s at w h = {x}: phase {math.degrees(np.angle(hold)):.2f}° = -w h/2 "
      f"({-math.degrees(x / 2):.2f}°), gain {abs(hold):.4f}")
tau = h / 2
print(f"   proportional autoscaler n = kp (q - q*), loop {mu:.0f} kp e^(-s tau)/s with tau = {tau} s: stable for "
      f"kp < pi/(2 tau mu) = {math.pi / (2 * tau * mu):.4f}; for a 45° margin kp = {math.pi / (4 * tau * mu):.4f}, "
      f"crossover {math.pi / (4 * tau):.4f} rad/s")
print(f"   the sampled loop e[k+1] = (1 - mu kp h) e[k]: stable for kp < 2/(mu h) = {2 / (mu * h):.4f}; "
      f"at kp = {math.pi / (4 * tau * mu):.4f} its pole is {1 - mu * h * math.pi / (4 * tau * mu):.3f}")
```
```output
1. The Nyquist criterion: encirclements of -1 against closed-loop poles in the right half-plane
   loop            P   N (NumPy)  N (python-control)  Z = N + P  closed-loop poles in the RHP
   2/(s+1)^3       0    0.0000           0              0       0:
   8.5/(s+1)^3     0    2.0000           2              2       2: 0.0204-1.7674j, 0.0204+1.7674j
   10/(s+1)^3      0    2.0000           2              2       2: 0.0772-1.8658j, 0.0772+1.8658j
   2/(s-1)         1   -1.0000          -1              0       0:
   0.5/(s-1)       1    0.0000           0              1       1: 0.5000+0.0000j
   closed-loop poles of 10/(s+1)^3: -3.1544+0.0000j, 0.0772-1.8658j, 0.0772+1.8658j
2. Margins and sensitivity: loops.margins against python-control
   K =  2.0  mine:   gm 4.0000 ( 12.04 dB) at wpc 1.7321, pm   67.60° at wgc 0.7664
             margin: gm 4.0000, pm   67.60°, wcg 1.7321 (phase crossover), wcp 0.7664 (gain crossover)
             Ms 1.6667 at 1.2246 rad/s; stability_margins: sm 0.6000 at wms 1.2247, 1/sm 1.6667; guaranteed gm >= 2.50, pm >= 34.92°
   K =  4.0  mine:   gm 2.0000 (  6.02 dB) at wpc 1.7321, pm   27.14° at wgc 1.2328
             margin: gm 2.0000, pm   27.14°, wcg 1.7321 (phase crossover), wcp 1.2328 (gain crossover)
             Ms 3.0000 at 1.4145 rad/s; stability_margins: sm 0.3333 at wms 1.4142, 1/sm 3.0000; guaranteed gm >= 1.50, pm >= 19.19°
   K = 10.0  mine:   gm 0.8000 ( -1.94 dB) at wpc 1.7321, pm   -7.03° at wgc 1.9083
             margin: gm 0.8000, pm   -7.03°, wcg 1.7321 (phase crossover), wcp 1.9083 (gain crossover)
   2/(s+1)^3: S(0) = 0.3333, T(0) = 0.6667, largest |T| 1.0000 at 1.0000 rad/s
   2/(s-1): python-control's margin (0.5, 60.0, 0.0, 1.7321); |S(jw)| between 1.000000 and 1.000000
3. Bode's sensitivity integral: the area of ln|S| below 1 equals the area above
   K = 1.0: |S| = 1 at 0.7071 rad/s; |S(0)| = 0.5000; area below -0.3035, above +0.3035, |sum| < 1e-10; Ms 1.2857
   K = 2.0: |S| = 1 at 0.8165 rad/s; |S(0)| = 0.3333; area below -0.5737, above +0.5737, |sum| < 1e-10; Ms 1.6667
   K = 4.0: |S| = 1 at 1.0000 rad/s; |S(0)| = 0.2000; area below -1.0455, above +1.0455, |sum| < 1e-10; Ms 3.0000
   relative degree 1, 2/(s+1): integral -3.1416 (-pi k/2 = -3.1416)
4. Time delay: L = k e^(-s tau)/s with tau = 1 s
   k     pm = 90 - k tau (deg)  loops.margins     pade(6) + margin  rightmost pole (Lambert W)   max |1 - y|, 100-120 s
   0.5      61.35                 61.35° gm 3.1416     61.35°          -0.7940+0.7701j            0.000
   1.0      32.70                 32.70° gm 1.5708     32.70°          -0.3181+1.3372j            0.000
   1.5       4.06                  4.06° gm 1.0472      4.06°          -0.0328+1.5496j            0.040
   1.6      -1.67                 -1.67° gm 0.9817     -1.67°          +0.0131+1.5791j            5.365
   largest stable gain pi/(2 tau) = 1.5708
   2/(s+1)^3: delay margin 1.5394 s; with a delay of 1.50 s pm 1.73°, with 1.55 s -0.47°
   2/(s+1)^3 with 1 s of delay: pm 23.69°, largest stable K 2.4952
5. Late metrics: a queue (mu = 10 per replica) under an autoscaler
   Module 4's PI (kp = 0.0626, ki = 0.02): pm 65.16° at wgc 0.6899 rad/s; a delay of 1.648 s removes it all
   a sample-and-hold of h = 15 s at w h = 0.4: phase -11.46° = -w h/2 (-11.46°), gain 0.9933
   proportional autoscaler n = kp (q - q*), loop 10 kp e^(-s tau)/s with tau = 7.5 s: stable for kp < pi/(2 tau mu) = 0.0209; for a 45° margin kp = 0.0105, crossover 0.1047 rad/s
   the sampled loop e[k+1] = (1 - mu kp h) e[k]: stable for kp < 2/(mu h) = 0.0133; at kp = 0.0105 its pole is -0.571
```
:::

The count of encirclements, from NumPy and from python-control, gives $Z=N+P$ equal to the number of closed-loop poles in the right half-plane in every case, including the two loops with an unstable pole of their own. `loops.margins` agrees with `ct.margin` and `ct.stability_margins` to the digits shown once `wcg` is read as the phase crossover, and $1/$`sm` is $M_s$. In the output, “largest stable” denotes the critical gain itself, which is excluded from the stable interval. In part 3 the areas of $\ln|S|$ below and above zero cancel for the three-lag loops, while the loop of relative degree 1 gives $-\pi k/2$. For the delayed integrator the formula, `loops.margins` and the sixth-order Padé approximation agree on the phase margin, and the sign of the margin matches the side of the imaginary axis on which Lambert's $W$ puts the rightmost pole and whether the simulated error dies or grows.

## Elsewhere on this site {#elsewhere}

[Systems for AI, Module 3](../ai-systems/module_03_EN.html#queues) introduces the queue between a producer and a consumer, the plant of this lesson's autoscaler, and [AI Module 10](../ai/module_10_EN.html#s12) applies Little's law to serving. [Calculus, Module 15](../calculus/module_15_EN.html#taylor-series) builds the Taylor series that a Padé approximation of a delay matches. [Robotics, Module 4](../robotics/module_04_EN.html#swing) uses this lesson's delay margin to decide how far ahead a cart has to look. In this series, Module 3 set up the closed loop and found its poles; Module 5 drew the Bode plots whose crossovers are read here; Module 7 analyses a sampled loop exactly; Module 9 shows that the linear quadratic regulator guarantees a phase margin of at least 60°, and Module 10 that a regulator fed by a Kalman filter guarantees none (Doyle, 1978); and Module 12 designs an autoscaler to a phase margin with metrics that arrive late.

## Exercises {#exercises}

:::: exercise Twice the gain {#ex-6-1} ★
For $L(s)=4/(s+1)^3$, find the gain margin as a factor and in decibels, the phase margin, the peak sensitivity $M_s$ and the margins that $M_s$ guarantees.
::: solution
The phase reaches −180° at $\sqrt3$ rad/s, where $L=-4/8=-0.5$, so $g_m=2$ (6.02 dB): doubling the gain to 8 reaches the stability boundary. The gain is 1 where $(1+\omega^2)^{3/2}=4$, at $\omega_{gc}=\sqrt{4^{2/3}-1}=1.2328$ rad/s, where the phase is $-3\arctan1.2328=-152.86°$, so $\varphi_m=27.14°$. With $x=\omega^2$, $|1+L|^2=\big((5-3x)^2+x(3-x)^2\big)/(1+x)^3$, which is smallest at $x=2$, where it is 1/9: the plot comes within 1/3 of −1 at $\sqrt2$ rad/s, and $M_s=3$. That guarantees only $g_m\ge3/2$ and $\varphi_m\ge2\arcsin(1/6)=19.19°$. Doubling the gain from this lesson's running loop halved the gain margin, lost 40.46° of phase margin and almost doubled $M_s$.
```check
same(-Rational(4, 8), -Rational(1, 2))
same(1/Rational(1, 2), 2)
rounds(20*log(2, 10), "6.02")
w4_ = sqrt(4**Rational(2, 3) - 1)
rounds(w4_, "1.2328")
same(4/(1 + w4_**2)**Rational(3, 2), 1)
rounds(-3*atan(w4_)*180/pi, "-152.86")
rounds(180 - 3*atan(w4_)*180/pi, "27.14")
xx_ = symbols('xx_', positive=True)
f4_ = ((5 - 3*xx_)**2 + xx_*(3 - xx_)**2)/(1 + xx_)**3
same(simplify(Abs(1 + 4/(1 + I*sqrt(xx_))**3)**2 - f4_), 0)
same(solve(diff(f4_, xx_), xx_), [2])
same(f4_.subs(xx_, 2), Rational(1, 9))
same(3/(3 - 1), Rational(3, 2))
rounds(2*asin(Rational(1, 6))*180/pi, "19.19")
rounds((180 - 3*atan(sqrt(2**Rational(2, 3) - 1))*180/pi) - (180 - 3*atan(w4_)*180/pi), "40.46")
```
:::
::::

:::: exercise An unstable plant {#ex-6-2} ★★
The plant $1/(s-1)$ is unstable on its own, like an inverted pendulum. Close the loop with a gain of 2, so that $L(s)=2/(s-1)$. Apply the Nyquist criterion, find the closed-loop pole and the phase margin, and say what happens if the gain is lowered. What does python-control's `margin`, which returns `(0.5, 60.0, 0.0, 1.7321)` for this loop, mean by a gain margin of 0.5?
::: solution
$L$ has one pole in the right half-plane, so $P=1$. Its Nyquist plot is $L(j\omega)=2/(j\omega-1)$, and $|1+L(j\omega)|=|1+j\omega|/|j\omega-1|=1$: a circle of radius 1 about −1, running from −2 at $\omega=0$ to the origin. As $\omega$ runs from $-\infty$ to $\infty$ it goes once anticlockwise round −1, so $N=-1$ and $Z=N+P=0$: the closed loop is stable, with its pole at $s=-1$, the root of $s-1+2$. The gain $2/\sqrt{1+\omega^2}$ is 1 at $\omega_{gc}=\sqrt3$, where the phase is $-180°+\arctan\sqrt3=-120°$, so $\varphi_m=60°$. With a gain $K$ the plot is a circle of radius $K/2$ about $-K/2$, which contains −1 only while $K>1$; below that $N=0$, $Z=1$, and the closed-loop pole $1-K$ is in the right half-plane. So the gain may fall by a factor of 0.5 before the loop goes unstable, and that is what python-control's 0.5 at frequency 0 reports. The value 0.5 marks a **lower** limit. At $K=1$ the pole is zero. A margin by itself cannot replace the Nyquist count. One more oddity: $|S(j\omega)|=1$ at every frequency, so this loop stabilises the plant but reduces no disturbance at any frequency, as Bode's integral for one unstable pole and relative degree 1, $\pi\cdot1-\frac\pi2\cdot2=0$, allows.
```check
om2_ = symbols('om2_', real=True)
L2_ = 2/(I*om2_ - 1)
same(simplify(Abs(1 + L2_)**2), 1)
same(L2_.subs(om2_, 0), -2)
same(limit(L2_, om2_, oo), 0)
same(solve(Eq(s - 1 + 2, 0), s), [-1])
same_set(solve(Eq(2/sqrt(1 + om2_**2), 1), om2_), [-sqrt(3), sqrt(3)])
same(arg(2/(I*sqrt(3) - 1)), -pi + atan(sqrt(3)))
same((-pi + atan(sqrt(3)))*180/pi, -120)
same(180 - 120, 60)
KK_ = symbols('KK_', positive=True)
same(simplify(Abs(KK_/(I*om2_ - 1) + KK_/2)**2), KK_**2/4)
same(solve(Eq(s - 1 + KK_, 0), s), [1 - KK_])
same(Rational(1, 2)*2, 1)
same(pi*1 - pi/2*limit(s*2/(s - 1), s, oo), 0)
```
:::
::::

:::: exercise How much delay can three lags take? {#ex-6-3} ★★★
For $L(s)=Ke^{-s\tau}/(s+1)^3$: (a) with $K=2$, what is the delay margin? (b) With $K=2$ and $\tau=1$ s, what phase margin is left? (c) With $\tau=1$ s, what is the critical gain, compared with 8 without a delay?
::: solution
(a) The delay leaves the gain crossover at 0.7664 rad/s and takes $0.7664\,\tau$ radians of phase there, so the margin of 67.60° (1.1798 rad) is gone at $\tau=1.1798/0.7664=1.539$ s. (b) A delay of 1 s takes 0.7664 rad, 43.91°, leaving 23.69°. (c) The phase is now $-3\arctan\omega-\omega$, which reaches $-\pi$ where $3\arctan\omega+\omega=\pi$. Solving this equation numerically gives $\omega_{pc}=0.9163$ rad/s, down from $\sqrt3=1.732$, and the critical gain is $(1+\omega_{pc}^2)^{3/2}=2.495$, less than a third of 8. A delay of a second, in a loop whose own lags are a second each, costs most of its gain margin, and the compute block's `margins` with `delay=1.0` agrees.
```check
wgc_ = sqrt(2**Rational(2, 3) - 1)
pmr_ = pi - 3*atan(wgc_)
rounds(pmr_, "1.1798")
rounds(pmr_/wgc_, "1.539")
rounds(wgc_, "0.7664")
rounds(wgc_*180/pi, "43.91")
rounds((pmr_ - wgc_)*180/pi, "23.69")
wpc_ = nsolve(3*atan(w) + w - pi, w, 0.9)
rounds(wpc_, "0.9163")
Kmax_ = (1 + wpc_**2)**Rational(3, 2)
rounds(Kmax_, "2.495")
holds(Kmax_ < Rational(8, 3))
rounds(sqrt(3), "1.732")
```
:::
::::

## Check yourself {#quiz}

```quiz
? For $2/(s+1)^3$, `gm, pm, wcg, wcp = ct.margin(L)` returns $(4.0, 67.60, 1.732, 0.7664)$. What is `wcg`?
- [x] The phase crossover frequency, where the phase is −180° and the gain margin is read
- [ ] The gain crossover frequency, where $|L|=1$ and the phase margin is read
- [ ] The frequency of the peak sensitivity
> python-control names each crossover after the margin read there: `wcg` goes with the gain margin, so it is where the phase crosses −180°. `ct.stability_margins` calls it `wpc`.

? An integrating loop $ke^{-s\tau}/s$ acts on metrics that arrive 10 s late. What is the critical gain at which stability is lost?
- [x] $\pi/20$, about 0.157 per second
- [ ] $1/10$ per second
- [ ] There is no limit, because a delay changes no gain
> The phase margin is $\pi/2-k\tau$, which must stay positive, so $0<k<\pi/(2\tau)$.

? A stable loop of relative degree 3 with a stable closed loop cuts slow disturbances by a factor of 5. What does Bode's sensitivity integral imply?
- [ ] With enough gain, $|S|$ can be kept below 1 at every frequency
- [x] $|S|$ must exceed 1 over some band, with as much area of $\ln|S|$ above 0 as below
- [ ] $|T|$ must also be small at low frequency
> $\int_0^\infty\ln|S(j\omega)|\,d\omega=0$: the waterbed effect. For $4/(s+1)^3$, $|S(0)|=1/5$ and $M_s=3$.
```
