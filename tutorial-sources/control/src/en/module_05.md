---
title: Frequency response
part: 2
minutes: 90
needs: Module 3 (complex numbers, transfer functions, poles); [Maths for AI and LLMs, Module 16](../ai-maths/module_16_EN.html), helps
lead: A stable linear time-invariant system scales and phase-shifts a sinusoidal input in steady state. One complex number gives both changes. Read that number at every frequency, sketch it by hand from the poles and zeros, and use it to say how fast a system is and what it filters out.
goals:
  - Predict a stable system's steady answer to a sinusoid from $G(j\omega)$ and confirm it by simulation; a CPU package whose power swings by ±20 W every 60 s swings by ±3.22 K, 9.59 s behind the power
  - Sketch a Bode plot by hand from poles and zeros, with corner frequencies, slopes and the corrections at the corners, and know where the straight lines mislead
  - Find a system's bandwidth and relate it to its rise time, and read the frequency response as the Fourier transform of the impulse response, so that convolution in time becomes multiplication in frequency
---

Many examples so far have used steps. Real inputs vary. Traffic rises and falls with the day, a batch job alternates heavy and light phases, a car meets one hill after another, and a sensor adds jitter far faster than anything it measures. This lesson feeds a stable linear time-invariant system the simplest periodic input, a sinusoid, and finds that once the start-up transient has died away the answer is always a sinusoid of the same frequency, scaled and shifted by amounts that one complex number, $G(j\omega)$, gives. Drawn against frequency, as Bode did, those numbers make a picture that can be sketched by hand from the poles and zeros, that says how fast a system responds, and that predicts the answer to any input: a linear time-invariant system's zero-state output is the convolution of its input with its impulse response, and the Fourier transform turns convolution into multiplication, one frequency at a time. Module 6 reads stability margins off the same picture.

## A sinusoid in, a sinusoid out {#sinusoid}

Take a stable system $\dot x=Ax+Bu$, $y=Cx+Du$ with one input and one output, and drive it with the complex exponential $u(t)=e^{j\omega t}$, the point that runs round the unit circle at $\omega$ radians per second (Module 3). Try a state of the same form, $x(t)=Xe^{j\omega t}$. Then $\dot x=j\omega Xe^{j\omega t}$, the state equation becomes $j\omega X=AX+B$, and so
$$
X=(j\omega I-A)^{-1}B .
$$
The output is $y(t)=G(j\omega)\,e^{j\omega t}$, with
$$
G(j\omega)=C(j\omega I-A)^{-1}B+D,
$$
the transfer function of Module 3 evaluated at $s=j\omega$. The inverse exists because $j\omega$ is not an eigenvalue of a stable $A$. Any other solution differs from this one by a solution of $\dot x=Ax$, namely $e^{At}(x(0)-X)$, which dies away because every eigenvalue of $A$ has a negative real part. So whatever the initial state, the output settles to $G(j\omega)e^{j\omega t}$.

A real input $\sin\omega t$ is the imaginary part of $e^{j\omega t}$. Since $A$, $B$, $C$ and $D$ are real, the response to the imaginary part is the imaginary part of the response. Writing $G(j\omega)=|G(j\omega)|\,e^{j\varphi}$,
$$
y_{\mathrm{ss}}(t)=|G(j\omega)|\sin(\omega t+\varphi).
$$
This is the **frequency response**. Its **gain** $|G(j\omega)|$ scales the amplitude and its **phase** $\varphi=\arg G(j\omega)$ shifts the sinusoid; a negative phase is a lag of $-\varphi/\omega$ seconds. At a zero of $G(j\omega)$ the sinusoidal output vanishes and its phase is undefined. In steady state a linear **time-invariant** system contributes no new frequencies. A time-varying gain can, even in a linear system. Only the transient depends on where the system started.

::: example A CPU's temperature under a periodic load
The CPU package of `thermal()` obeys $C_{\mathrm{th}}\dot T=P-T/R$, with $T$ its temperature above ambient, $R=0.3$ K/W and $C_{\mathrm{th}}=50$ J/K, so $G(s)=R/(RC_{\mathrm{th}}s+1)=0.3/(15s+1)$ kelvin per watt. A job alternates its load so that the power is $P(t)=40+20\sin(2\pi t/60)$ W, with a period of 60 s. The constant part heats the package by $0.3\times40=12$ K. The swing has $\omega=2\pi/60=0.1047$ rad/s and $\omega RC_{\mathrm{th}}=\pi/2$, so $|G(j\omega)|=0.3/\sqrt{1+\pi^2/4}=0.1611$ K/W: the temperature swings by ±3.22 K, not the ±6 K that a slow swing of ±20 W would give. The phase is $-\arctan(\pi/2)=-57.52°$, so the hottest moment comes 9.59 s after the power's peak. The package's heat capacity smooths the load and delays it. The transient decays as $e^{-t/15}$: after 75 s, five time constants, a fraction $e^{-5}=0.0067$ of it remains.
```check
w_ = 2*pi/60
G_ = Rational(3, 10)/(1 + I*w_*15)
same(1/(I*w_ + Rational(1, 15))/50, G_)
rounds(w_, "0.1047")
same(w_*15, pi/2)
same(Rational(3, 10)*40, 12)
same(Abs(G_), Rational(3, 10)/sqrt(1 + pi**2/4))
rounds(Abs(G_), "0.1611")
rounds(20*Abs(G_), "3.22")
same(Rational(3, 10)*20, 6)
same(arg(G_), -atan(pi/2))
rounds(-atan(pi/2)*180/pi, "-57.52")
rounds(atan(pi/2)/w_, "9.59")
same(5*15, 75)
rounds(exp(-5), "0.0067")
same(Rational(2, 10)*3, Rational(6, 10))
rounds((pi/3)/Rational(1, 2), "2.09")
```
:::

The compute block confirms this three ways: from the formula, with python-control, and by simulating the sinusoid until the transient has gone and fitting its amplitude and phase by least squares. The simulation hides a trap. `lsim` holds each input sample constant for a period of $h$ seconds, and the fundamental component of the held waveform lags the original sinusoid by half a sample period, $h/2$: with $h=0.02$ s that is an extra $0.5\times0.01$ rad, 0.29°, at 0.5 rad/s. Holding the value from the middle of each period removes it. Every sampled controller pays roughly the same half-period delay, which Module 6 counts and Module 7 measures against the exact sampled loop.
```check
rounds(Rational(1, 2)*Rational(2, 100)/2*180/pi, "0.29")
```

## Bode plots by hand {#bode}

A **Bode plot** draws the gain in **decibels**, $20\log_{10}|G(j\omega)|$, and the phase in degrees, both against frequency on a logarithmic axis. A factor of 10 is 20 dB, a factor of 2 is 6.02 dB and $1/\sqrt2$ is −3.01 dB. Logarithms turn the plot into a sum. Factor the transfer function into a gain, integrators, and real poles and zeros written with their **corner frequencies** $p_k$ and $z_i$:
$$
G(s)=\frac{K\prod_i(1+s/z_i)}{s^m\prod_k(1+s/p_k)} .
$$
Gains multiply, so their logarithms add, and phases add. Each factor has a simple shape.

- A constant $K>0$: $20\log_{10}K$ at every frequency, and no phase.
- An integrator $1/s$: $|1/(j\omega)|=1/\omega$, a straight line falling 20 dB per decade (a factor of 10 in frequency) through 0 dB at 1 rad/s, with phase −90°.
- A real pole $1/(1+s/p)$: close to 1 (0 dB) well below $p$, and close to $p/\omega$, falling 20 dB per decade, well above it. The two straight lines, the **asymptotes**, meet at the corner, where the true gain is $1/|1+j|=1/\sqrt2$, 3.01 dB below them, the largest error. At half and at twice the corner frequency the error is 0.97 dB. The phase $-\arctan(\omega/p)$ is −45° at the corner, −5.71° a decade below it and −84.29° a decade above; a sketch draws it as a straight line from 0° at $p/10$ to −90° at $10p$.
- A real zero $1+s/z$: the same shapes turned upside down, rising 20 dB per decade, with phase +45° at the corner. A zero in the right half-plane, $1-s/z$, has the same gain but the phase of a pole: it adds lag. Module 6 meets a time delay, which adds lag without changing the gain at all.
- A complex pair $\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$: 0 dB well below $\omega_n$ and falling 40 dB per decade well above, with phase −90° at $\omega_n$. At $\omega_n$ itself the gain is $1/(2\zeta)$, so a lightly damped pair rises above its asymptotes. For the second-order reference ($\zeta=0.3$, $\omega_n=2$ rad/s) it is 1.667 (4.44 dB) at 2 rad/s, and the peak is 1.747 (4.85 dB) at 1.811 rad/s (Exercise 5.3).

To sketch a Bode plot, mark the corners, start from the low-frequency line $K/\omega^m$, turn it down by 20 dB per decade at each pole and up by 20 at each zero, then draw the curve 3 dB inside each isolated corner. Add the phases of the factors.
```check
same(20*log(10, 10), 20)
rounds(20*log(2, 10), "6.02")
rounds(20*log(1/sqrt(2), 10), "-3.01")
same(Abs(1/(1 + I)), 1/sqrt(2))
rounds(20*log(Abs(1/(1 + 2*I))/Rational(1, 2), 10), "-0.97")
rounds(20*log(Abs(1/(1 + I/2)), 10), "-0.97")
same(-atan(1)*180/pi, -45)
rounds(-atan(Rational(1, 10))*180/pi, "-5.71")
rounds(-atan(10)*180/pi, "-84.29")
same(Abs(1/(1 + 1/(I*10))), Abs(1/(1 + I/10)))
z_, wn_ = Rational(3, 10), 2
G2_ = wn_**2/((I*w)**2 + 2*z_*wn_*I*w + wn_**2)
same(G2_.subs(w, wn_), 1/(2*z_*I))
rounds(1/(2*z_), "1.667")
rounds(20*log(1/(2*z_), 10), "4.44")
rounds(1/(2*z_*sqrt(1 - z_**2)), "1.747")
rounds(20*log(1/(2*z_*sqrt(1 - z_**2)), 10), "4.85")
rounds(wn_*sqrt(1 - 2*z_**2), "1.811")
```

::: example The DC motor's Bode plot by hand
With the values of `dc_motor()`, the motor's speed responds to its voltage through
$$
\begin{aligned}
G(s)&=\frac{K}{(Js+b)(Ls+R)+K^2}\\
&=\frac{2}{s^2+12s+20.02} .
\end{aligned}
$$
Its poles are −2.0025 and −9.9975: close to the electrical corner $R/L=2$ rad/s and the mechanical corner $b/J=10$ rad/s, drawn a little closer together by the coupling $K^2=10^{-4}$. Its gain at zero frequency is $2/20.02=0.0999$, or −20.01 dB. The sketch is flat at −20.01 dB up to 2.0025 rad/s, falls 20 dB per decade to −33.98 dB at 9.9975 rad/s, then 40 dB per decade, reaching −73.98 dB at 100 rad/s. Against the exact values:

| ω (rad/s) | sketch | exact | phase |
|---|---|---|---|
| 0.2 | −20.01 dB | −20.05 dB | −6.85° |
| 2.0025 | −20.01 dB | −23.19 dB | −56.33° |
| 9.9975 | −33.98 dB | −37.16 dB | −123.67° |
| 100 | −73.98 dB | −74.02 dB | −173.14° |

The sketch is 3.18 dB high at each corner, 3.01 dB from that corner's own pole and 0.17 dB from the other, and 0.04 dB high a decade away. At each corner the phase is −45° from its own pole plus the other pole's share, $-\arctan(2.0025/9.9975)=-11.33°$ at the first.
```check
J_, b_, K_, R_, L_ = Rational(1, 100), Rational(1, 10), Rational(1, 100), 1, Rational(1, 2)
den_ = expand(((J_*s + b_)*(L_*s + R_) + K_**2)/(K_/2))
same(den_, s**2 + 12*s + Rational(2002, 100))
p1_, p2_ = 6 - sqrt(36 - Rational(2002, 100)), 6 + sqrt(36 - Rational(2002, 100))
rounds(p1_, "2.0025")
rounds(p2_, "9.9975")
same(p1_*p2_, Rational(2002, 100))
same(R_/L_, 2)
same(b_/J_, 10)
same(K_**2, Rational(1, 10**4))
g0_ = 2/Rational(2002, 100)
rounds(g0_, "0.0999")
rounds(20*log(g0_, 10), "-20.01")
def sketch_(om):
    return 20*log(g0_, 10) - 20*log(Max(om/p1_, 1), 10) - 20*log(Max(om/p2_, 1), 10)
def exact_(om):
    return 20*log(Abs(2/((I*om)**2 + 12*I*om + Rational(2002, 100))), 10)
def phase_(om):
    return -(atan(om/p1_) + atan(om/p2_))*180/pi
rounds(sketch_(p2_), "-33.98")
rounds(sketch_(100), "-73.98")
for om_, sk_, ex_, ph_ in [(Rational(1, 5), "-20.01", "-20.05", "-6.85"), (p1_, "-20.01", "-23.19", "-56.33"),
                           (p2_, "-33.98", "-37.16", "-123.67"), (100, "-73.98", "-74.02", "-173.14")]:
    rounds(sketch_(om_), sk_)
    rounds(exact_(om_), ex_)
    rounds(phase_(om_), ph_)
rounds(sketch_(p1_) - exact_(p1_), "3.18")
rounds(sketch_(p2_) - exact_(p2_), "3.18")
rounds(10*log(1 + (p1_/p2_)**2, 10), "0.17")
rounds(sketch_(Rational(1, 5)) - exact_(Rational(1, 5)), "0.04")
rounds(sketch_(100) - exact_(100), "0.04")
rounds(-atan(p1_/p2_)*180/pi, "-11.33")
```
:::

::: example Where the straight lines mislead
Module 6's running loop is $L(s)=2/(s+1)^3$: a gain of 2 (6.02 dB) and three poles at the same corner, 1 rad/s. The sketch is flat at 6.02 dB up to 1 rad/s and then falls 60 dB per decade, crossing 0 dB where $2/\omega^3=1$, at $2^{1/3}=1.260$ rad/s. The exact gain $2/(1+\omega^2)^{3/2}$ reaches 1 at $\omega=\sqrt{2^{2/3}-1}=0.7664$ rad/s. At a triple corner the curve lies $3\times3.01=9.03$ dB below the straight lines, and the crossover read from them is 64% too high. The phase $-3\arctan\omega$ is −112.40° at 0.7664 rad/s, −135° at the corner and −180° at $\sqrt3=1.732$ rad/s, where the gain is $2/8=0.25$ (−12.04 dB). Those two frequencies are where Module 6 reads the loop's phase margin, $180°-112.40°=67.60°$, and its gain margin, $1/0.25=4$. One more trap: python-control's `frequency_response` returns the phase wrapped into the interval from −180° to 180°, so at 2 rad/s, where the phase is −190.30°, it reports 169.70°. Unwrap it from low frequency over a fine grid with `np.unwrap`, as the widget does.
```check
rounds(20*log(2, 10), "6.02")
rounds(2**Rational(1, 3), "1.260")
wgc_ = sqrt(2**Rational(2, 3) - 1)
rounds(wgc_, "0.7664")
same(2/(1 + wgc_**2)**Rational(3, 2), 1)
same(Abs(2/(1 + I)**3), sqrt(2)/2)
rounds(20*log(2, 10) - 20*log(sqrt(2)/2, 10), "9.03")
rounds(3*20*log(sqrt(2), 10), "9.03")
rounds((2**Rational(1, 3)/wgc_ - 1)*100, "64")
rounds(-3*atan(wgc_)*180/pi, "-112.40")
same(-3*atan(1)*180/pi, -135)
same(3*atan(sqrt(3)), pi)
rounds(sqrt(3), "1.732")
same(2/(1 + 3)**Rational(3, 2), Rational(1, 4))
rounds(20*log(Rational(1, 4), 10), "-12.04")
rounds(180 - 3*atan(wgc_)*180/pi, "67.60")
same(1/Rational(1, 4), 4)
rounds(-3*atan(2)*180/pi, "-190.30")
rounds(360 - 3*atan(2)*180/pi, "169.70")
near(arg(2/(1 + 2*I)**3).evalf(30), (2*pi - 3*atan(2)).evalf(30), 1e-25)
```
:::

::: widget name=margins
The widget draws the Bode plot of $L(s)=Ke^{-s\tau}G(s)$ for a choice of $G$, beside its Nyquist plot and the closed loop's step response. Its defaults are the example's loop: three lags, $K=2$, $\tau=0$. Check the sketch against it. The magnitude starts at 6.02 dB, bends at 1 rad/s and falls 60 dB per decade; the readout $\omega_{gc}$ is 0.7664 rad/s, not the straight lines' 1.260, and the phase reaches −180° at $\omega_{pc}=1.732$ rad/s, where the gain margin reads 4 (12.04 dB). Raise $K$: the magnitude curve moves up by $20\log_{10}$ of the factor, the phase curve stays where it is, and $\omega_{gc}$ moves right. Choose the integrator: its magnitude is a straight line falling 20 dB per decade that crosses 0 dB at $\omega=K$, and its phase is flat at −90°. Then raise the delay $\tau$. What does it do to the magnitude, and what to the phase?
:::

## Bandwidth and the Fourier view {#bandwidth}

For a low-pass system, the **bandwidth** $\omega_{bw}$ used here is the first positive frequency at which the gain has fallen to $1/\sqrt2$ of its value at zero frequency, 3.01 dB down, corresponding to half the power gain at DC. The attenuation is gradual, so a sinusoid just above this frequency still produces an appreciable output. For a closed loop $T=L/(1+L)$ it says how fast the loop follows its reference. A first-order system $1/(\tau s+1)$ has $\omega_{bw}=1/\tau$ exactly, and its 10–90% rise time is $\tau\ln9=2.197\tau$, so $t_r\,\omega_{bw}=\ln9$ whatever $\tau$ is. For the CPU package $\omega_{bw}=1/15=0.0667$ rad/s, and the rise time is 33.0 s. python-control's `bandwidth` looks for a drop of exactly 3 dB, a factor of $10^{-3/20}=0.70795$ rather than $1/\sqrt2=0.70711$, so for the same model it returns 0.06651 rad/s, 0.24% lower. Either is a bandwidth; say which one you mean.

The second-order reference is the closed loop of $L(s)=4/(s(s+1.2))$: $T=L/(1+L)=4/(s^2+1.2s+4)$. Its bandwidth is 2.907 rad/s and its simulated rise time 0.661 s, so $t_r\,\omega_{bw}=1.92$, close to the first-order value. The loop's gain crossover, where $|L|=1$, is at 1.829 rad/s, and the bandwidth is 1.59 times that. The two are close, which is why designers set a loop's speed through its crossover, as Module 6 does when it bounds a loop with a delay. The same loop shows what feedback can filter. A disturbance added at the output reaches it multiplied by $S=1/(1+L)$ (Module 6 derives this), and here $|S(j\omega)|<1$ only below $\sqrt2=1.414$ rad/s. Disturbances slower than that are reduced; faster ones are amplified, by up to 1.995 near 2.15 rad/s, before $|S|$ returns to 1. In this example disturbance rejection ends well below the tracking bandwidth.
```check
rounds(1/sqrt(2), "0.70711")
rounds(10**(-Rational(3, 20)), "0.70795")
same(Abs(1/(1 + I)), 1/sqrt(2))
rounds(log(9), "2.197")
same(15*log(10) - 15*log(Rational(10, 9)), 15*log(9))
rounds(Rational(1, 15), "0.0667")
rounds(15*log(9), "33.0")
bw_ct_ = sqrt(10**Rational(3, 10) - 1)/15
same(Rational(3, 10)/sqrt(1 + (15*bw_ct_)**2), Rational(3, 10)*10**(-Rational(3, 20)))
rounds(bw_ct_, "0.06651")
rounds((1 - 15*bw_ct_)*100, "0.24")
L4_ = 4/(s*(s + Rational(6, 5)))
same(simplify(L4_/(1 + L4_)), 4/(s**2 + Rational(6, 5)*s + 4))
z_, wn_ = Rational(3, 10), 2
bw2_ = wn_*sqrt(1 - 2*z_**2 + sqrt(4*z_**4 - 4*z_**2 + 2))
rounds(bw2_, "2.907")
rounds(Rational(661, 1000)*bw2_, "1.92")
wgc4_ = sqrt((-Rational(36, 25) + sqrt(Rational(36, 25)**2 + 64))/2)
same(Abs(L4_.subs(s, I*wgc4_)), 1)
rounds(wgc4_, "1.829")
rounds(bw2_/wgc4_, "1.59")
same(Abs(1/(1 + L4_.subs(s, I*sqrt(2)))), 1)
rounds(sqrt(2), "1.414")
```

Why does one function of frequency describe a linear system completely? Because a linear, time-invariant system computes a convolution. Its **impulse response** $g(t)=Ce^{At}B$ (with $D=0$) is its output after a unit impulse at $t=0$. Any input is a sum of shifted, scaled impulses, so by linearity and time invariance the output from rest is the same sum of shifted, scaled impulse responses,
$$
y(t)=\int_0^t g(t-\sigma)\,u(\sigma)\,d\sigma=(g*u)(t),
$$
a **convolution**. Feed it $e^{j\omega t}$ from the distant past and substitute $\sigma\to t-\sigma$:
$$
y(t)=\Big(\int_0^\infty g(\sigma)e^{-j\omega\sigma}\,d\sigma\Big)e^{j\omega t}.
$$
The bracket is $G(j\omega)$. The frequency response is the Fourier transform of the impulse response, and every complex exponential is an eigenfunction of the convolution, with eigenvalue $G(j\omega)$. These are the continuous forms of the discrete facts in [Maths for AI and LLMs, Module 16](../ai-maths/module_16_EN.html#fourier): each $e^{2\pi ikn/N}$ is an eigenvector of every circular convolution, and the transform of a convolution is the product of the transforms. For an absolutely integrable input from rest, $Y(j\omega)=G(j\omega)U(j\omega)$. When Fourier inversion applies, split the input into sinusoids, scale and shift each by $G(j\omega)$ at its own frequency, and add them up.
```check
g_ = Rational(1, 50)*exp(-t/15)
same(integrate(g_*exp(-a*t), (t, 0, oo), conds='none'), Rational(3, 10)/(15*a + 1))
same((Rational(3, 10)/(15*a + 1)).subs(a, I*w), Rational(3, 10)/(1 + 15*I*w))
```

::: example A load that switches
Real jobs switch rather than swing. Let the package's power alternate between 50 W for 30 s and 30 W for 30 s: a square wave of ±10 W about 40 W, with a period of 60 s. Its Fourier series is $40+\frac{40}{\pi}\sum_{k\ge 1,\ k\ \mathrm{odd}}\frac{\sin k\omega t}{k}$ with $\omega=2\pi/60$, harmonics of ±12.732 W, ±4.244 W and ±2.546 W for $k=1,3,5$. Each passes through $|G(jk\omega)|=0.3/\sqrt{1+(k\pi/2)^2}$, so the temperature's harmonics are ±2.0513 K, ±0.2643 K and ±0.0965 K. The square wave's harmonics fall as $1/k$ and the temperature's as $1/k^2$, because above its corner the package divides each one by another factor close to $k$. Adding all of them at the switch from high to low power gives the peak, 2.2848 K above the mean of 12 K. The time domain agrees. In the hot half the temperature heads for $0.3\times50=15$ K with a time constant of 15 s, so a swing of $\pm a$ satisfies $15-(15-12+a)e^{-2}=12+a$, which gives $a=3(1-e^{-2})/(1+e^{-2})=3\tanh1=2.2848$ K. The compute block simulates the switching load, computes the same output by convolving the samples with the response to one held sample, both directly and through the FFT, and sums 100,000 harmonics.
```check
rounds(40/pi, "12.732")
rounds(40/(3*pi), "4.244")
rounds(40/(5*pi), "2.546")
same(Abs(Rational(3, 10)/(1 + I*15*3*2*pi/60)), Rational(3, 10)/sqrt(1 + (3*pi/2)**2))
for k_, txt_ in [(1, "2.0513"), (3, "0.2643"), (5, "0.0965")]:
    rounds(40/(pi*k_)*Rational(3, 10)/sqrt(1 + (k_*pi/2)**2), txt_)
same(Rational(3, 10)*(50 + 30)/2, 12)
same(Rational(3, 10)*50, 15)
a_sol = solve(15 - (15 - 12 + a)*exp(-2) - (12 + a), a)
same(len(a_sol), 1)
near(a_sol[0].evalf(30), (3*(1 - exp(-2))/(1 + exp(-2))).evalf(30), 1e-25)
near((3*(1 - exp(-2))/(1 + exp(-2))).evalf(30), (3*tanh(1)).evalf(30), 1e-25)
rounds(3*tanh(1), "2.2848")
# each harmonic's value at the switch is (40/(pi k)) |G| sin(-arg G) = 24/(4 + k^2 pi^2)
k1_ = symbols('k1_', positive=True)
Gk_ = Rational(3, 10)/(1 + I*k1_*pi/2)
same(simplify(40/(pi*k1_)*(-im(Gk_))), 24/(4 + k1_**2*pi**2))
import mpmath as mp5_
mp5_.mp.dps = 30
near(mp5_.nsum(lambda j_: 24/(4 + (2*j_ - 1)**2*mp5_.pi**2), [1, mp5_.inf]), 3*tanh(1), 1e-20)
mp5_.mp.dps = 15
```
:::

::: compute Frequency response three ways
The block copies from the series' library, `loops.py`: `as_ss`, `c2d_zoh`, `lsim`, `step_response`, `step_metrics`, `tf_eval`, `dcgain`, `freqresp`, `thermal` and `dc_motor`. This lesson adds `ss_freqresp`, which evaluates $C(j\omega I-A)^{-1}B+D$; `sine_response`, which simulates a sinusoid to steady state and fits its amplitude and phase by least squares; `bode_asymptotes`, the straight-line sketch; and `bandwidth`. The block prints (1) the CPU package's gain and phase at four frequencies, by hand, with python-control and by simulation, and the extra lag of a held sample; (2) the hand sketches of the DC motor and of $2/(s+1)^3$ against the exact curves and python-control; (3) bandwidths, rise times, and the crossover and sensitivity of the second-order reference's loop; and (4) the switching load by simulation, by convolution and by its harmonics, and the Fourier transform of the impulse response. It takes about 6 seconds.
```python
import math

import numpy as np
import scipy.linalg as sla
import scipy.optimize as sopt
import scipy.signal as sig

# ---- from loops.py, the series' library ----------------------------------------------------------------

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


def tf_eval(num, den, s):
    """G(s) = num(s)/den(s) at a complex point or array of points."""
    return np.polyval(num, s) / np.polyval(den, s)


def dcgain(num, den):
    """G(0); infinite if the plant has an integrator."""
    d = np.polyval(den, 0.0)
    return np.inf if d == 0 else np.polyval(num, 0.0) / d


def freqresp(num, den, w, delay=0.0):
    """L(jw), with an optional time delay exp(-jw delay)."""
    s = 1j * np.asarray(w, dtype=float)
    return tf_eval(num, den, s) * np.exp(-s * delay)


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


# ---- new in this lesson ----------------------------------------------------------------------------------

def ss_freqresp(A, B, C, D, w):
    """G(jw) = C (jw I - A)^-1 B + D for a single-input, single-output state-space model."""
    A, B, C, D = as_ss(A, B, C, D)
    return complex((C @ np.linalg.solve(1j * w * np.eye(A.shape[0]) - A, B) + D)[0, 0])


def sine_response(A, B, C, D, w, h=0.02, settle=300.0, periods=2, hold="middle"):
    """Drive the system with u = sin(w t) from rest, skip `settle` seconds of transient, and fit
    y = a sin(w t) + b cos(w t) + c by least squares over whole periods; return (amplitude, phase in degrees).
    lsim holds each sample over a period h. hold="middle" holds the input's value at the middle of each
    period, which removes the lag of h/2 that holding the value at the start ("start") adds."""
    n_settle = int(round(settle / h))
    n_fit = int(round(periods * 2 * math.pi / w / h))
    t = np.arange(n_settle + n_fit) * h
    y = lsim(A, B, C, D, np.sin(w * (t + (h / 2 if hold == "middle" else 0.0))), h)
    t, y = t[n_settle:], y[n_settle:]
    M = np.column_stack([np.sin(w * t), np.cos(w * t), np.ones_like(t)])
    a, b, _ = np.linalg.lstsq(M, y, rcond=None)[0]
    return math.hypot(a, b), math.degrees(math.atan2(b, a))


def bode_asymptotes(gain, zeros, poles, w, integrators=0):
    """Straight-line Bode sketch of gain * prod(1 + s/z) / (s^integrators * prod(1 + s/p)) for real corner
    frequencies z, p > 0: magnitude in dB (the slope changes by +-20 dB/decade at each corner) and phase in
    degrees (each corner's +-90 degrees spread linearly over the two decades from corner/10 to 10 corner)."""
    w = np.asarray(w, dtype=float)
    db = 20 * np.log10(gain) - 20 * integrators * np.log10(w)
    phase = -90.0 * integrators + 0 * w
    for c, sign in [(z, 1) for z in zeros] + [(p, -1) for p in poles]:
        db = db + sign * 20 * np.log10(np.maximum(w / c, 1.0))
        phase = phase + sign * 45 * np.clip(np.log10(w / c) + 1, 0, 2)
    return db, phase


def bandwidth(num, den, drop=1 / math.sqrt(2)):
    """The lowest frequency at which |G(jw)| falls to `drop` times |G(0)| (default 1/sqrt 2, -3.01 dB),
    found on a logarithmic grid and refined by Brent's method."""
    g0 = abs(dcgain(num, den))
    f = lambda x: abs(freqresp(num, den, x)) - drop * g0
    w = np.logspace(-4, 4, 4001)
    k = int(np.argmax(f(w) < 0))
    return sopt.brentq(f, w[k - 1], w[k], xtol=1e-14)


import control as ct   # python-control 0.10.2, to compare

print("1. CPU temperature, G(s) = 0.3/(15 s + 1) K/W: gain and phase three ways")
A, B, C = thermal()
D = np.zeros((1, 1))
num_th, den_th = [0.3], [15.0, 1.0]
print("   w (rad/s)   by hand           python-control    simulated sinusoid")
for w in [0.01, 1 / 15, 2 * math.pi / 60, 0.5]:
    G = freqresp(num_th, den_th, w)
    assert abs(G - ss_freqresp(A, B, C, D, w)) < 1e-15      # transfer function = state-space formula
    resp = ct.frequency_response(ct.tf(num_th, den_th), [w])
    amp, ph = sine_response(A, B, C, D, w)
    print(f"   {w:9.4f}   {abs(G):.4f} {math.degrees(np.angle(G)):7.2f}°   "
          f"{resp.magnitude[0]:.4f} {math.degrees(resp.phase[0]):7.2f}°   {amp:.4f} {ph:7.2f}°")
w = 2 * math.pi / 60
G = freqresp(num_th, den_th, w)
print(f"   power 40 + 20 sin(2 pi t/60) W: swing ±{20 * abs(G):.2f} K (±{20 * 0.3:.0f} K if slow), "
      f"lag {-np.angle(G) / w:.2f} s")
extra = sine_response(A, B, C, D, 0.5)[1] - sine_response(A, B, C, D, 0.5, hold="start")[1]
print(f"   held at the start of each period instead of the middle: {extra:.3f}° more lag at 0.5 rad/s "
      f"(w h/2 = {math.degrees(0.5 * 0.02 / 2):.3f}°)")

print("2. Bode plots by hand against the exact curves")
A, B, C = dc_motor()
tf_m = ct.tf(ct.ss(A, B, C, 0))
num_m, den_m = tf_m.num[0][0], tf_m.den[0][0]
corners = np.sort(-np.roots(den_m))
print(f"   DC motor: G(s) = {num_m[0]:g}/(s^2 + {den_m[1]:g} s + {den_m[2]:g}), corners {corners[0]:.4f} and "
      f"{corners[1]:.4f} rad/s, DC gain {dcgain(num_m, den_m):.4f} ({20 * np.log10(dcgain(num_m, den_m)):.2f} dB)")
wm = np.array([0.2, corners[0], corners[1], 100.0])
db_a, ph_a = bode_asymptotes(dcgain(num_m, den_m), [], corners, wm)
Gm = freqresp(num_m, den_m, wm)
resp = ct.frequency_response(tf_m, wm)
print("   w (rad/s)  sketch    exact     python-control   sketch phase  exact phase")
for k in range(len(wm)):
    print(f"   {wm[k]:8.4f}  {db_a[k]:6.2f} dB {20 * np.log10(abs(Gm[k])):6.2f} dB  "
          f"{20 * np.log10(resp.magnitude[k]):6.2f} dB       {ph_a[k]:8.2f}°   {math.degrees(np.angle(Gm[k])):8.2f}°")
num3, den3 = [2.0], [1.0, 3.0, 3.0, 1.0]
w_exact = sopt.brentq(lambda x: abs(freqresp(num3, den3, x)) - 1, 0.1, 2)
gap = bode_asymptotes(2.0, [], [1, 1, 1], 1.0)[0] - 20 * np.log10(abs(freqresp(num3, den3, 1.0)))
print(f"   2/(s+1)^3: the sketch crosses 0 dB at {2 ** (1 / 3):.3f} rad/s, the exact curve at {w_exact:.4f}; "
      f"at the corner the curve is {gap:.2f} dB below the sketch")
for w in [w_exact, 1.0, math.sqrt(3), 2.0]:
    g = freqresp(num3, den3, w)
    resp = ct.frequency_response(ct.tf(num3, den3), [w])
    print(f"   w = {w:.4f}: |L| = {abs(g):.4f} ({20 * np.log10(abs(g)):6.2f} dB), phase -3 atan w = "
          f"{-3 * math.degrees(math.atan(w)):7.2f}°, python-control's phase {math.degrees(resp.phase[0]):7.2f}°")

print("3. Bandwidth")
bw_th = bandwidth(num_th, den_th)
A1, B1, C1 = thermal()
t, y = step_response(A1, B1, C1, None, 200.0, 0.001)
rise1 = step_metrics(t, y, yss=0.3)["rise"]
print(f"   CPU temperature: {bw_th:.4f} rad/s (1/15 = {1 / 15:.4f}); python-control's bandwidth, exactly -3 dB: "
      f"{ct.bandwidth(ct.tf(num_th, den_th)):.5f}; rise time {rise1:.1f} s, x bandwidth = {rise1 * bw_th:.3f} "
      f"(ln 9 = {math.log(9):.3f})")
num2, den2 = [4.0], [1.0, 1.2, 4.0]               # the second-order reference, zeta = 0.3, wn = 2
bw2 = bandwidth(num2, den2)
z_, wn = 0.3, 2.0
closed = wn * math.sqrt(1 - 2 * z_ ** 2 + math.sqrt(4 * z_ ** 4 - 4 * z_ ** 2 + 2))
print(f"   second-order reference 4/(s^2 + 1.2 s + 4): {bw2:.4f} rad/s, closed form {closed:.4f}, "
      f"python-control {ct.bandwidth(ct.tf(num2, den2)):.4f}")
w_grid = np.logspace(-2, 2, 40001)
mag = np.abs(freqresp(num2, den2, w_grid))
print(f"   resonant peak {mag.max():.4f} ({20 * np.log10(mag.max()):.2f} dB) at {w_grid[mag.argmax()]:.3f} rad/s")
t, y = step_response([[0, 1], [-4, -1.2]], [[0], [4]], [[1, 0]], None, 20.0, 0.001)
rise2 = step_metrics(t, y, yss=1.0)["rise"]
print(f"   rise time {rise2:.3f} s, x bandwidth = {rise2 * bw2:.2f}")
num_L, den_L = [4.0], [1.0, 1.2, 0.0]             # L = 4/(s(s + 1.2)), whose closed loop is the reference
w_gc = sopt.brentq(lambda x: abs(freqresp(num_L, den_L, x)) - 1, 0.1, 10)
S = 1 / np.abs(1 + freqresp(num_L, den_L, w_grid))
w_s1 = sopt.brentq(lambda x: abs(1 + freqresp(num_L, den_L, x)) - 1, 0.1, 10)
print(f"   its loop L = 4/(s(s + 1.2)): gain crossover {w_gc:.4f} rad/s, bandwidth/crossover {bw2 / w_gc:.2f}; "
      f"|S| = 1 at {w_s1:.4f} rad/s; largest |S| {S.max():.3f} at {w_grid[S.argmax()]:.2f} rad/s")

print("4. Convolution and the Fourier view (CPU temperature)")
A, B, C = thermal()
h = 0.05
n = int(round(600 / h))
t = np.arange(n) * h
P = np.where((t % 60) < 30, 50.0, 30.0)               # 50 W for 30 s, then 30 W for 30 s
y_sim = lsim(A, B, C, None, P, h)
pulse = np.zeros(n)
pulse[0] = 1.0
g_d = lsim(A, B, C, None, pulse, h)                   # the response to one held sample: the pulse response
y_conv = np.convolve(g_d, P)[:n]
y_fft = sig.fftconvolve(g_d, P)[:n]                   # the same convolution, computed through the FFT
print(f"   simulation against convolution with the pulse response: largest difference "
      f"{np.max(np.abs(y_sim - y_conv)):.0e} K directly, {np.max(np.abs(y_sim - y_fft)):.0e} K through the FFT")
last = t >= 540
swing = (y_sim[last].max() - y_sim[last].min()) / 2
w0 = 2 * math.pi / 60
k = np.arange(1, 200001, 2)                           # the square wave's odd harmonics
Gk = freqresp(num_th, den_th, k * w0)
peak = np.sum(40 / (math.pi * k) * np.abs(Gk) * np.sin(-np.angle(Gk)))   # each one's value at a switch
print(f"   square wave of 30 and 50 W, period 60 s: mean {y_sim[last].mean():.2f} K, swing ±{swing:.4f} K simulated, "
      f"±{peak:.4f} K from 100,000 harmonics, ±{3 * math.tanh(1):.4f} K = ±3 tanh 1")
for k in (1, 3, 5):
    print(f"      harmonic {k}: power ±{40 / (math.pi * k):.3f} W, temperature "
          f"±{40 / (math.pi * k) * abs(freqresp(num_th, den_th, k * w0)):.4f} K")
tt = np.linspace(0, 600, 600001)
g = (C @ B).item() * np.exp(A.item() * tt)            # impulse response C e^(At) B of the first-order model
w = 2 * math.pi / 60
F = np.trapezoid(g * np.exp(-1j * w * tt), tt)        # its Fourier transform, by the trapezoidal rule
G = freqresp(num_th, den_th, w)
print(f"   impulse response g(t) = e^(-t/15)/50, its Fourier transform at {w:.4f} rad/s: {F.real:.6f}{F.imag:+.6f}j; "
      f"G(jw) = {G.real:.6f}{G.imag:+.6f}j")
```
```output
1. CPU temperature, G(s) = 0.3/(15 s + 1) K/W: gain and phase three ways
   w (rad/s)   by hand           python-control    simulated sinusoid
      0.0100   0.2967   -8.53°   0.2967   -8.53°   0.2967   -8.53°
      0.0667   0.2121  -45.00°   0.2121  -45.00°   0.2121  -45.00°
      0.1047   0.1611  -57.52°   0.1611  -57.52°   0.1611  -57.52°
      0.5000   0.0396  -82.41°   0.0396  -82.41°   0.0396  -82.41°
   power 40 + 20 sin(2 pi t/60) W: swing ±3.22 K (±6 K if slow), lag 9.59 s
   held at the start of each period instead of the middle: 0.286° more lag at 0.5 rad/s (w h/2 = 0.286°)
2. Bode plots by hand against the exact curves
   DC motor: G(s) = 2/(s^2 + 12 s + 20.02), corners 2.0025 and 9.9975 rad/s, DC gain 0.0999 (-20.01 dB)
   w (rad/s)  sketch    exact     python-control   sketch phase  exact phase
     0.2000  -20.01 dB -20.05 dB  -20.05 dB           0.00°      -6.85°
     2.0025  -20.01 dB -23.19 dB  -23.19 dB         -58.58°     -56.33°
     9.9975  -33.98 dB -37.16 dB  -37.16 dB        -121.42°    -123.67°
   100.0000  -73.98 dB -74.02 dB  -74.02 dB        -180.00°    -173.14°
   2/(s+1)^3: the sketch crosses 0 dB at 1.260 rad/s, the exact curve at 0.7664; at the corner the curve is 9.03 dB below the sketch
   w = 0.7664: |L| = 1.0000 (  0.00 dB), phase -3 atan w = -112.40°, python-control's phase -112.40°
   w = 1.0000: |L| = 0.7071 ( -3.01 dB), phase -3 atan w = -135.00°, python-control's phase -135.00°
   w = 1.7321: |L| = 0.2500 (-12.04 dB), phase -3 atan w = -180.00°, python-control's phase -180.00°
   w = 2.0000: |L| = 0.1789 (-14.95 dB), phase -3 atan w = -190.30°, python-control's phase  169.70°
3. Bandwidth
   CPU temperature: 0.0667 rad/s (1/15 = 0.0667); python-control's bandwidth, exactly -3 dB: 0.06651; rise time 33.0 s, x bandwidth = 2.197 (ln 9 = 2.197)
   second-order reference 4/(s^2 + 1.2 s + 4): 2.9074 rad/s, closed form 2.9074, python-control 2.9061
   resonant peak 1.7471 (4.85 dB) at 1.811 rad/s
   rise time 0.661 s, x bandwidth = 1.92
   its loop L = 4/(s(s + 1.2)): gain crossover 1.8287 rad/s, bandwidth/crossover 1.59; |S| = 1 at 1.4142 rad/s; largest |S| 1.995 at 2.15 rad/s
4. Convolution and the Fourier view (CPU temperature)
   simulation against convolution with the pulse response: largest difference 2e-13 K directly, 2e-13 K through the FFT
   square wave of 30 and 50 W, period 60 s: mean 12.00 K, swing ±2.2848 K simulated, ±2.2848 K from 100,000 harmonics, ±2.2848 K = ±3 tanh 1
      harmonic 1: power ±12.732 W, temperature ±2.0513 K
      harmonic 3: power ±4.244 W, temperature ±0.2643 K
      harmonic 5: power ±2.546 W, temperature ±0.0965 K
   impulse response g(t) = e^(-t/15)/50, its Fourier transform at 0.1047 rad/s: 0.086520-0.135906j; G(jw) = 0.086520-0.135906j
```
:::

Every column of the first table agrees to the digits shown: the formula, python-control and a simulated sinusoid fitted after 300 s give the same gain and phase, and the transfer function equals the state-space formula $C(j\omega I-A)^{-1}B+D$. Holding the input at the start of each sample period instead of the middle adds a lag equal to $\omega h/2$, the half-period delay of a held sample. The sketches are within 3.18 dB of the DC motor's exact curve, worst at the corners, while for the triple corner of $2/(s+1)^3$ they misplace the crossover by 64%, and python-control's wrapped phase reads 169.70° where the unwrapped phase is −190.30°. The first-order rise time times the bandwidth is $\ln 9$, and the switching load gives the same temperature by simulation, by convolution and by its harmonics.

## Elsewhere on this site {#elsewhere}

[Calculus, Module 15](../calculus/module_15_EN.html#euler-formula) proves Euler's formula $e^{i\theta}=\cos\theta+i\sin\theta$, which turns a complex exponential into the sine and cosine used here (Calculus writes $i$ where control writes $j$). [Maths for AI and LLMs, Module 16](../ai-maths/module_16_EN.html#fourier) proves the convolution theorem for the discrete Fourier transform and finds complex exponentials as the eigenvectors of every circular convolution, and [its first section](../ai-maths/module_16_EN.html#toeplitz) writes a convolution as a matrix, as the compute block's pulse response does. [Linear Algebra, Module 8](../linear-algebra/module_08_EN.html#least-squares) explains the least-squares fit that `sine_response` uses to read amplitude and phase. [Calculus, Module 13](../calculus/module_13_EN.html#second-order) solves the damped mass on a spring, whose motion the second-order reference describes. In this series, Module 3 introduced transfer functions and the complex numbers they need; Module 6 reads gain and phase margins and the sensitivity functions off the Bode and Nyquist plots; and Module 7 derives the half-period delay of a held sample.

## Exercises {#exercises}

:::: exercise Hills under a fixed throttle {#ex-5-1} ★
The car of `cruise()` ($m=1{,}200$ kg, $b=60$ N s/m) drives with its throttle fixed over a road whose hills push and pull it with a force $d(t)=120\sin(\pi t/10)$ N, one hill every 20 s. Once the initial transient has died away, how large is the speed's swing, and how long after the force's peak does the speed peak? Compare with a force that changes slowly.
::: solution
The deviation $v$ from the steady speed on level ground obeys $m\dot v=-bv+d$, so $G(s)=1/(ms+b)=1/(1{,}200s+60)$ metres per second per newton. At $\omega=\pi/10=0.3142$ rad/s, $|G(j\omega)|=1/\sqrt{60^2+(1{,}200\omega)^2}=0.0026196$, so the speed oscillates with amplitude $120\times0.0026196\approx0.314$ m/s. A slowly changing force of ±120 N would give an amplitude close to $120/60=2$ m/s. The hills come at $2\pi$ times the corner frequency $b/m=0.05$ rad/s, and the car's mass divides their effect by $\sqrt{1+4\pi^2}=6.36$. The phase is $-\arctan(1{,}200\omega/60)=-\arctan2\pi=-80.96°$, a lag of 4.50 s: the car is fastest almost a quarter of a period after the force pushes it hardest.
```check
G_c = 1/(1200*I*w + 60)
om_c = pi/10
rounds(om_c, "0.3142")
same(Abs(G_c.subs(w, om_c)), 1/sqrt(60**2 + (1200*om_c)**2))
rounds(Abs(G_c.subs(w, om_c)), "0.0026196")
rounds(120*Abs(G_c.subs(w, om_c)), "0.314")
same(Rational(120, 60), 2)
same(Rational(60, 1200), Rational(1, 20))
same(om_c/Rational(1, 20), 2*pi)
rounds(sqrt(1 + 4*pi**2), "6.36")
same(Rational(2, 1)/(120*Abs(G_c.subs(w, om_c))), sqrt(1 + 4*pi**2))
same(arg(G_c.subs(w, om_c)), -atan(2*pi))
rounds(-atan(2*pi)*180/pi, "-80.96")
rounds(atan(2*pi)/om_c, "4.50")
```
:::
::::

:::: exercise The autoscaler loop by hand {#ex-5-2} ★★
Module 4's PI autoscaler closes a loop around the queue with $L(s)=\mu(k_ps+k_i)/s^2$, where $\mu=10$ requests per second per replica, $k_i=0.02$ and $k_p=2\zeta\omega_n/\mu=0.0626$ for $\zeta=0.7$ and $\omega_n=\sqrt{\mu k_i}$. Write $L$ in the form of the Bode section, find its corner, sketch its gain, and read the gain crossover off the sketch. Then find the exact crossover and the phase there.
::: solution
$L(s)=\dfrac{\mu k_i\,(1+s\,k_p/k_i)}{s^2}$: a gain $\mu k_i=0.2$, two integrators and a zero with corner $z=k_i/k_p=\omega_n/(2\zeta)=0.3194$ rad/s. The sketch falls 40 dB per decade along $0.2/\omega^2$, which is 5.85 dB at the corner, and then 20 dB per decade along $\mu k_p/\omega=0.626/\omega$. The first line alone would cross 0 dB at $\sqrt{0.2}=0.447$ rad/s, but the corner comes first, so the sketch crosses on the second line, at 0.626 rad/s. Exactly, $|L|^2=\big((\mu k_p\omega)^2+(\mu k_i)^2\big)/\omega^4=1$ is a quadratic in $\omega^2$, with
$$
\begin{aligned}
\omega_{gc}^2&=\tfrac12\Big((\mu k_p)^2\\
&\quad+\sqrt{(\mu k_p)^4+4(\mu k_i)^2}\Big),
\end{aligned}
$$
so $\omega_{gc}=0.690$ rad/s, and the sketch is 9% low. The phase there is $-180°+\arctan(\omega_{gc}/z)=-114.84°$. Module 6 reads the phase margin, 65.16°, and asks how much delay removes it.
```check
mu_, ki_, zeta_ = 10, Rational(2, 100), Rational(7, 10)
wn_a = sqrt(mu_*ki_)
kp_ = 2*zeta_*wn_a/mu_
rounds(kp_, "0.0626")
s_ = s
L_a = mu_*(kp_*s_ + ki_)/s_**2
same(simplify(L_a - mu_*ki_*(1 + s_*kp_/ki_)/s_**2), 0)
same(mu_*ki_, Rational(1, 5))
z_a = ki_/kp_
same(z_a, wn_a/(2*zeta_))
rounds(z_a, "0.3194")
rounds(20*log(Rational(1, 5)/z_a**2, 10), "5.85")
rounds(mu_*kp_, "0.626")
rounds(sqrt(Rational(1, 5)), "0.447")
holds(z_a < sqrt(Rational(1, 5)))
wgc_a = sqrt(((mu_*kp_)**2 + sqrt((mu_*kp_)**4 + 4*(mu_*ki_)**2))/2)
same(simplify(Abs(L_a.subs(s_, I*wgc_a))), 1)
rounds(wgc_a, "0.690")
rounds((1 - mu_*kp_/wgc_a)*100, "9")
rounds(-180 + atan(wgc_a/z_a)*180/pi, "-114.84")
near(arg(L_a.subs(s_, I*wgc_a)).evalf(30), (-pi + atan(wgc_a/z_a)).evalf(30), 1e-20)
rounds(atan(wgc_a/z_a)*180/pi, "65.16")
```
:::
::::

:::: exercise Resonance and bandwidth of a second-order system {#ex-5-3} ★★★
Take $\zeta>0$ and $\omega_n>0$. For $G(s)=\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$, find the frequency of the largest gain, the largest gain, and the bandwidth, as formulas in $\zeta$ and $\omega_n$. Evaluate them for the second-order reference, $\zeta=0.3$ and $\omega_n=2$ rad/s. For which damping ratios is there no peak at all?
::: solution
$|G(j\omega)|^2=\omega_n^4/D(\omega^2)$ with $D(x)=(\omega_n^2-x)^2+4\zeta^2\omega_n^2x$. The gain is largest where $D$ is smallest: $D'(x)=-2(\omega_n^2-x)+4\zeta^2\omega_n^2=0$ at $x=\omega_n^2(1-2\zeta^2)$. Thus for $0<\zeta<1/\sqrt2$ we obtain
$$
\begin{aligned}
\omega_r&=\omega_n\sqrt{1-2\zeta^2},\\
M_r&=\frac{1}{2\zeta\sqrt{1-\zeta^2}},
\end{aligned}
$$
since $D(\omega_r^2)=4\zeta^2\omega_n^4(1-\zeta^2)$. For the reference, $\omega_r=1.811$ rad/s and $M_r=1.747$ (4.85 dB). The minimum sits at a positive frequency only if $1-2\zeta^2>0$; for $\zeta\ge1/\sqrt2=0.707$ the gain falls from the start and its maximum is $G(0)=1$ at zero frequency. The bandwidth solves $D(x)=2\omega_n^4$, that is $x^2-2\omega_n^2(1-2\zeta^2)x-\omega_n^4=0$, whose positive root gives
$$
\begin{aligned}
\omega_{bw}&=\omega_n\sqrt{a+\sqrt{a^2+1}},\\
a&=1-2\zeta^2,
\end{aligned}
$$
2.907 rad/s for the reference, as the compute block finds by search.
```check
zz, ww, xx = symbols('zz ww xx', positive=True)
D_ = (ww**2 - xx)**2 + 4*zz**2*ww**2*xx
xr_ = solve(diff(D_, xx), xx)[0]
same(xr_, ww**2*(1 - 2*zz**2))
same(simplify(D_.subs(xx, xr_)), 4*zz**2*ww**4*(1 - zz**2))
Mr_ = 1/(2*zz*sqrt(1 - zz**2))
same(simplify(ww**4/D_.subs(xx, xr_) - Mr_**2), 0)
vals_ = {zz: Rational(3, 10), ww: 2}
rounds(sqrt(xr_.subs(vals_)), "1.811")
rounds(Mr_.subs(vals_), "1.747")
rounds(20*log(Mr_.subs(vals_), 10), "4.85")
rounds(1/sqrt(2), "0.707")
same(expand(D_ - 2*ww**4), expand(xx**2 - 2*ww**2*(1 - 2*zz**2)*xx - ww**4))
xb_ = ww**2*((1 - 2*zz**2) + sqrt((1 - 2*zz**2)**2 + 1))
same(simplify(expand(D_.subs(xx, xb_) - 2*ww**4)), 0)
rounds(sqrt(xb_.subs(vals_)), "2.907")
same(expand((1 - 2*zz**2)**2 + 1), expand(4*zz**4 - 4*zz**2 + 2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? A stable linear time-invariant system has $G(j0.5)=0.2\,e^{-j\pi/3}$. It is driven by $3\sin(0.5t)$. Once the transient has died away, what is the output?
- [x] $0.6\sin(0.5t-\pi/3)$, a sinusoid that lags the input by 2.09 s
- [ ] $0.6\sin(0.5t)$, followed after 60 s by a phase jump
- [ ] A sum of sinusoids at 0.5 rad/s and its harmonics
> The gain multiplies the amplitude by 0.2 and the phase shifts the sinusoid by $-\pi/3$, a lag of $(\pi/3)/0.5$ seconds. A linear time-invariant system in steady state makes no new frequencies.

? At the corner frequency of the pole factor $1/(1+s/p)$ with $p>0$, how far is the exact Bode curve from the straight-line sketch?
- [x] 3.01 dB below the sketch, with phase −45°
- [ ] On the sketch, with phase −90°
- [ ] 6.02 dB below the sketch, with phase −45°
> $|1/(1+j)|=1/\sqrt2$, which is −3.01 dB, and $\arg 1/(1+j)=-45°$. At a triple corner the errors add up to 9.03 dB.

? Why does $G(j\omega)$ determine the zero-state response of a stable linear time-invariant system to an absolutely integrable input?
- [ ] Because every input of interest is a sinusoid
- [x] Because the output is the convolution of the input with the impulse response, whose Fourier transform is $G(j\omega)$, so each frequency of the input is scaled and shifted on its own
- [ ] Because the poles of a stable system lie on the imaginary axis
> The Fourier transform turns convolution into multiplication, $Y(j\omega)=G(j\omega)U(j\omega)$. A nonzero initial state could contribute a separate transient.
```
