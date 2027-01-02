---
title: Transfer functions and poles
part: 1
minutes: 90
needs: Modules 1 and 2; [Calculus, Module 13](../calculus/module_13_EN.html); [Linear Algebra, Module 9](../linear-algebra/module_09_EN.html)
lead: Turn a linear model into a transfer function, read how it behaves from where its poles lie in the complex plane, and decide whether a loop is stable from the coefficients of one polynomial.
goals:
  - Calculate with complex numbers and read a pole's decay rate and frequency from its position in the s-plane
  - Find transfer functions by the Laplace transform, with SymPy and from a state-space model, check their poles against the eigenvalues of the state matrix, and read final values only where the final-value theorem applies
  - Decide stability with block-diagram algebra and the Routh–Hurwitz test; the loop $L=K/(s+1)^3$ is stable exactly when $-1<K<8$, and at $K=8$ it oscillates at $\sqrt3=1.732$ rad/s
---

Module 2 described a dynamic system by a differential equation or a state-space model and answered questions about it by simulating. Design needs the answers before the simulation: will this loop settle, how fast, at what value, and for which gains does it stay stable? This lesson gives linear systems a second description that answers those questions with algebra. For a linear constant-coefficient differential equation with zero initial conditions, the Laplace transform gives a ratio of polynomials called the system's **transfer function**. Connecting systems in series or in a loop becomes multiplying and dividing those ratios, and the roots of the denominator, the **poles**, decide how the system behaves. Poles are usually complex numbers, which nothing earlier in this series needed, so the lesson begins with the part of complex numbers that control uses. It then finds transfer functions three ways (by table, with SymPy and from a state-space model), checks their poles against the eigenvalues of the state matrix, and reads final values from a transfer function, including two cases where that reading is wrong. It ends with the Routh–Hurwitz test, which counts a loop's unstable poles from its polynomial's coefficients without computing a single root.

## Complex numbers and the s-plane {#complex}

The series' second-order reference system, with damping ratio $\zeta=0.3$ and natural frequency $\omega_n=2$ rad/s, obeys $y''+1.2y'+4y=4u$. Trying $y=e^{rt}$ in the equation without input gives the characteristic equation $r^2+1.2r+4=0$, and the quadratic formula gives $r=-0.6\pm\tfrac12\sqrt{1.44-16}$: the square root of a negative number. Yet the system plainly does something definite. It oscillates while it decays, and overshoots a step by 37.23%. Complex numbers describe that motion exactly.

A **complex number** is $z=a+jb$, where $a$ and $b$ are real and $j$ is a new number with $j^2=-1$. Control engineers write $j$ because $i$ stands for current; [Calculus, Module 15](../calculus/module_15_EN.html#complex) writes $i$. The real number $a$ is the **real part** $\operatorname{Re}z$, and $b$ the **imaginary part** $\operatorname{Im}z$. Complex numbers add part by part, and multiply like polynomials in $j$, with $j^2$ replaced by $-1$:
$$
(a+jb)(c+jd)=(ac-bd)+j(ad+bc).
$$
The **conjugate** of $z$ is $\bar z=a-jb$, and $z\bar z=a^2+b^2$ is real and positive unless $z=0$, so dividing by $z$ means multiplying top and bottom by $\bar z$. For example $(3+4j)(3-4j)=25$, so $1/(3+4j)=(3-4j)/25=0.12-0.16j$.

Picture $z$ as the point $(a,b)$ of a plane. Its distance from 0 is the **modulus** $|z|=\sqrt{a^2+b^2}$, and for $z\ne0$ its angle from the positive real axis is the **argument** $\angle z$, computed as `atan2(b, a)`. For $3+4j$ they are 5 and 0.9273 rad (53.13°). **Euler's formula**,
$$
e^{j\theta}=\cos\theta+j\sin\theta,
$$
follows from the Taylor series of the exponential, the cosine and the sine, as [Calculus, Module 15](../calculus/module_15_EN.html#euler-formula) shows. It writes any nonzero complex number in polar form, $z=|z|\,e^{j\angle z}$, and makes multiplication geometric: moduli multiply and arguments add. Python has complex numbers built in (`3 + 4j`, `abs(z)`), and NumPy's `np.angle` gives the argument.

Control needs one consequence. For $s=\sigma+j\omega$,
$$
e^{st}=e^{\sigma t}\,(\cos\omega t+j\sin\omega t).
$$
The real part $\sigma$ sets the size $e^{\sigma t}$, which decays if $\sigma<0$ and grows if $\sigma>0$; the imaginary part $\omega$ turns it at $\omega$ radians per second. The nonreal roots of a polynomial with real coefficients occur in conjugate pairs $s$ and $\bar s$, and in a real signal their terms carry conjugate weights $c$ and $\bar c$. Their sum is real:
$$
ce^{st}+\bar ce^{\bar st}=2|c|\,e^{\sigma t}\cos(\omega t+\angle c).
$$
So each root of a linear system's characteristic polynomial stands for one kind of motion, and where the root lies in the complex plane, which control calls the **s-plane**, says which kind. In the left half ($\sigma<0$) the motion dies away with time constant $1/|\sigma|$; in the right half it grows; on the imaginary axis a single root neither grows nor decays. For a scalar equation a root $p$ of multiplicity $m$ gives the modes $t^k e^{pt}$, $0\le k<m$. Thus a double root on the axis gives a growing mode too. A nonreal root has angular frequency $\lvert\omega\rvert$ rad/s and period $2\pi/\lvert\omega\rvert$. The next section calls these roots poles.
```check
same(solve(s**2 + Rational(12, 10)*s + 4, s), [-Rational(6, 10) - sqrt(Rational(144, 100) - 16)/2, -Rational(6, 10) + sqrt(Rational(144, 100) - 16)/2])
z1_ = 3 + 4*I
same(expand(z1_*conjugate(z1_)), 25)
same(1/z1_, Rational(12, 100) - Rational(16, 100)*I)
same(Abs(z1_), 5)
rounds(atan2(4, 3), "0.9273")
rounds(atan2(4, 3)*180/pi, "53.13")
th_ = symbols('theta_', real=True)
same(expand(exp(I*th_), complex=True), cos(th_) + I*sin(th_))
sg_, om_, tt_, ph_ = symbols('sigma_ omega_ t_ phi_', real=True)
rho_ = symbols('rho_', positive=True)
pair_ = rho_*exp(I*ph_)*exp((sg_ + I*om_)*tt_) + rho_*exp(-I*ph_)*exp((sg_ - I*om_)*tt_)
same(expand_complex(pair_), 2*rho_*exp(sg_*tt_)*cos(om_*tt_ + ph_))
```

For the second-order system $\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$ with $0<\zeta<1$, the roots are
$$
s=-\zeta\omega_n\pm j\,\omega_n\sqrt{1-\zeta^2}.
$$
Their modulus is $\omega_n$, and $\zeta$ is the cosine of their angle from the negative real axis. Module 2's formulas are statements about this position. Write $\omega_d=\omega_n\sqrt{1-\zeta^2}$ for the positive imaginary part. The step response peaks after half an oscillation, at $\pi/\omega_d$, and in that time the envelope $e^{-\zeta\omega_nt}$ shrinks by the factor $e^{-\pi\zeta\omega_n/\omega_d}$, which is the overshoot.

::: example Two systems in the s-plane
The reference system has poles $-0.6\pm1.908j$. Their modulus is 2 and $0.6/2=0.3=\zeta$. The envelope $e^{-0.6t}$ has a time constant of 1.667 s, and the oscillation runs at 1.908 rad/s, a period of 3.293 s. Read from the pole, the peak comes at $\pi/1.908=1.647$ s and the overshoot is $e^{-\pi\times0.6/1.908}=37.23\%$, the values Module 2's formulas give; the compute block's simulation peaks at 1.3723 at $t=1.647$ s.

Module 1's autoscaler is the other kind. Its queue error $q-20$ obeys $q''=-\mu k_i(q-20)$ with $\mu=10$ requests per second per replica and $k_i=0.02$, so the characteristic equation is $r^2+0.2=0$, with roots $\pm0.4472j$. They lie on the imaginary axis, where nothing decays: the queue swings for ever with period $2\pi/0.4472=14.05$ s (Module 1's simulation, stepped once a second, comes round every 13.9 s: sampling shifts the period a little). That is Module 1's puzzle seen in the s-plane. An integrating controller on a queue, which integrates too, puts both roots on the imaginary axis, and no choice of $k_i>0$ moves them off it. [Module 4](module_04_EN.html#terms) adds a proportional term that does.
```check
z_, wn_ = Rational(3, 10), 2
p_ = -z_*wn_ + I*wn_*sqrt(1 - z_**2)
same_set(solve(s**2 + 2*z_*wn_*s + wn_**2, s), [p_, conjugate(p_)])
rounds(re(p_), "-0.6")
rounds(im(p_), "1.908")
same(Abs(p_), 2)
same(-re(p_)/Abs(p_), z_)
rounds(1/(z_*wn_), "1.667")
rounds(2*pi/im(p_), "3.293")
rounds(pi/im(p_), "1.647")
rounds(100*exp(-pi*z_*wn_/im(p_)), "37.23")
same(exp(-pi*z_*wn_/im(p_)), exp(-pi*z_/sqrt(1 - z_**2)))
w_as_ = sqrt(10*Rational(2, 100))
same_set(solve(s**2 + w_as_**2, s), [I*w_as_, -I*w_as_])
same(w_as_**2, Rational(1, 5))
rounds(w_as_, "0.4472")
rounds(2*pi/w_as_, "14.05")
same(Matrix([[1, -10], [Rational(2, 100), 1 - Rational(2, 10)]]).det(), 1)   # Module 1's sampled loop: trace 1.8, det 1
rounds(2*pi/acos(Rational(9, 10)), "13.9")
```
:::

## The Laplace transform and transfer functions {#laplace}

The **Laplace transform** of a signal $f(t)$, given for $t\ge0$, is
$$
F(s)=\int_0^\infty f(t)\,e^{-st}\,dt,
$$
a function of a complex variable $s$, defined where the integral converges. The one transform to work out by hand is the exponential's. For any complex $a$, $e^{(a-s)t}$ decays when $\operatorname{Re}s>\operatorname{Re}a$, and then
$$
\int_0^\infty e^{at}e^{-st}\,dt=\frac{1}{s-a}.
$$
With $a=0$ this is the unit step's transform, $1/s$; with $a=\pm j\omega$ and Euler's formula it gives the sine's and the cosine's. Integration by parts gives the rule that makes the transform useful:
$$
\mathcal L\{f'\}=sF(s)-f(0).
$$
Starting from rest, differentiating a signal multiplies its transform by $s$, and integrating it divides by $s$. Multiplying a signal by $e^{at}$ shifts its transform to $F(s-a)$, and delaying a signal by $\tau$ multiplies its transform by $e^{-s\tau}$ (Modules 5 and 6 use this).

| $f(t)$, $t\ge0$ | $F(s)$ |
|---|---|
| $1$ (unit step) | $1/s$ |
| $t$ | $1/s^2$ |
| $e^{at}$ | $1/(s-a)$ |
| $t\,e^{at}$ | $1/(s-a)^2$ |
| $\sin\omega t$ | $\omega/(s^2+\omega^2)$ |
| $\cos\omega t$ | $s/(s^2+\omega^2)$ |
| $e^{at}f(t)$ | $F(s-a)$ |
| $f'(t)$ | $sF(s)-f(0)$ |
| $f(t-\tau)$, zero before $\tau$ | $e^{-s\tau}F(s)$ |

SymPy's `laplace_transform` computes transforms directly: for $e^{-2t}\sin3t$ it returns $3/((s+2)^2+9)$, which the table gives in two steps, the sine's transform $3/(s^2+9)$ and then the shift $s\to s+2$. The compute block checks every row against SymPy.
```check
same(laplace_transform(exp(a*t), t, s, noconds=True), 1/(s - a))
same(integrate(exp(-2*t)*exp(-s*t), (t, 0, oo), conds='none'), 1/(s + 2))
w0_ = symbols('omega_0', positive=True)
same(laplace_transform(sin(w0_*t), t, s, noconds=True), w0_/(s**2 + w0_**2))
same(laplace_transform(cos(w0_*t), t, s, noconds=True), s/(s**2 + w0_**2))
same((1/(s - I*w0_) - 1/(s + I*w0_))/(2*I), w0_/(s**2 + w0_**2))
same((1/(s - I*w0_) + 1/(s + I*w0_))/2, s/(s**2 + w0_**2))
same(laplace_transform(t*exp(a*t), t, s, noconds=True), 1/(s - a)**2)
same(laplace_transform(exp(-2*t)*sin(3*t), t, s, noconds=True), 3/((s + 2)**2 + 9))
same((3/(s**2 + 9)).subs(s, s + 2), 3/((s + 2)**2 + 9))
same(laplace_transform(Heaviside(t - 2)*sin(3*(t - 2)), t, s, noconds=True), exp(-2*s)*3/(s**2 + 9))
f_ = Function('f')
same(laplace_transform(diff(f_(t), t), t, s, noconds=True), s*LaplaceTransform(f_(t), t, s) - f_(0))
```

**Transfer functions.** Transform the series' cruise-control model, $mv'+bv=u$ with $m=1{,}200$ kg and $b=60$ N s/m, from rest: $(ms+b)V(s)=U(s)$. The ratio
$$
G(s)=\frac{V(s)}{U(s)}=\frac{1}{1200s+60}
$$
is the car's **transfer function**: the transform of the output divided by that of the input, with every initial condition zero. For finite-dimensional linear time-invariant systems without delays this ratio is rational. For a state-space model $\dot x=Ax+Bu$, $y=Cx+Du$, transforming from rest gives $sX=AX+BU$, so $X=(sI-A)^{-1}BU$ and
$$
G(s)=C(sI-A)^{-1}B+D.
$$
The inverse of $sI-A$ is its adjugate divided by its determinant, so the denominator of $G$ is $\det(sI-A)$, the characteristic polynomial of $A$. Cancel any common factors first. The remaining denominator roots are the **poles** of $G$ and the remaining numerator roots its **zeros**. So the poles are eigenvalues of $A$ ([Linear Algebra, Module 9](../linear-algebra/module_09_EN.html#eigenpairs)): all of them, unless a factor of the denominator cancels against the numerator. For one input, one output and $D=0$, the numerator comes from characteristic polynomials too. The matrix determinant lemma,
$$
\begin{aligned}
&\det(sI-A+BC)\\
&\quad=\det(sI-A)\,\big(1+C(sI-A)^{-1}B\big),
\end{aligned}
$$
gives the numerator as $\det(sI-A+BC)-\det(sI-A)$, two calls of NumPy's `np.poly`. The compute block's `ss2tf_siso` does exactly that, and agrees with SymPy's $C(sI-A)^{-1}B$ and python-control's `ss2tf` on the series' plants.

**Poles decide stability.** A unit step has transform $1/s$, so the output is $Y(s)=G(s)/s$. For proper rational $G$ split $Y$ into partial fractions, including any pole from the step. A term $c/(s-p)^k$ gives the **mode** $c\,t^{k-1}e^{pt}/(k-1)!$. A simple pole at $p=0$ supplies a constant. A transfer function is **stable** when every pole of $G$ has a negative real part: then every mode decays, and every bounded input gives a bounded output. One pole in the right half-plane makes its mode grow without limit. If all remaining poles lie in the open left half-plane, simple poles on the imaginary axis give modes that neither grow nor decay, and an input at their frequency makes the output grow; such a system is called **marginally stable**. A repeated pole there, such as the double pole of $1/s^2$, gives a mode that grows like $t$, so the system is unstable. For every unforced state to decay to zero, every eigenvalue of $A$ must lie in the left half-plane; a cancellation can hide an eigenvalue from $G$, so check the state matrix when you have one. Zeros change the weights $c$ but not the modes. A positive real zero $z$ of a stable $G$ with $G(0)>0$ forces the step response below zero at some time. Indeed $\int_0^\infty e^{-zt}y(t)\,dt=G(z)/z=0$, yet the final value is positive. This need not happen at the start. The PI controller of [Module 4](module_04_EN.html#terms) adds a zero that raises the overshoot.

::: example The DC motor, and a pole that grows
The series' DC motor (`dc_motor`) has state (speed, current) and
$$
A=\begin{bmatrix}-10&1\\-0.02&-2\end{bmatrix},\quad B=\begin{bmatrix}0\\2\end{bmatrix},
$$
$C=\begin{bmatrix}1&0\end{bmatrix}$. Then $\det(sI-A)=(s+10)(s+2)+0.02=s^2+12s+20.02$, and $C(sI-A)^{-1}B=2/(s^2+12s+20.02)$. The poles are $-6\pm\sqrt{15.98}$, that is $-2.0025$ and $-9.9975$, the eigenvalues of $A$. Both are negative, so the motor is stable, and the slow pole dominates: its mode $e^{-2.0025t}$ falls below 2% of its start after $4/2.0025=2.0$ s. For a 1 V step, $Y(s)=2/\big(s(s+2.0025)(s+9.9975)\big)$, and its partial fractions give
$$
\begin{aligned}
y(t)={}&0.0999-0.1249\,e^{-2.0025t}\\
&+0.0250\,e^{-9.9975t}\ \text{rad/s},
\end{aligned}
$$
which the compute block evaluates with unrounded coefficients and matches against a simulation to six decimals.

The inverted pendulum on a cart, the series' CartPole linearised about upright (`cartpole_linear`), is the other kind. From the force on the cart to the pole's angle, its transfer function $-1.463s^2/(s^4-15.78s^2)$ cancels to $-1.463/(s^2-15.78)$, with poles $\pm3.972$. The mode $e^{3.972t}$ grows: a small tilt doubles every $\ln2/3.972=0.175$ s. The state matrix's other two eigenvalues, both 0, belong to the cart's position and speed, and cancel out of this transfer function: the angle alone does not show them. Module 8 balances the pole.
```check
Am_ = Matrix([[-10, 1], [-Rational(2, 100), -2]])
Bm_ = Matrix([0, 2])
Cm_ = Matrix([[1, 0]])
Gm_ = cancel((Cm_*(s*eye(2) - Am_).inv()*Bm_)[0])
same(Gm_, 2/(s**2 + 12*s + Rational(2002, 100)))
same(expand((s + 10)*(s + 2) + Rational(2, 100)), s**2 + 12*s + Rational(2002, 100))
p1_, p2_ = -6 + sqrt(Rational(1598, 100)), -6 - sqrt(Rational(1598, 100))
same_set(solve(denom(Gm_), s), [p1_, p2_])
same_set(list(Am_.eigenvals().keys()), [p1_, p2_])
rounds(p1_, "-2.0025")
rounds(p2_, "-9.9975")
rounds(-4/p1_, "2.0")
holds(exp(p1_*(-4/p1_)) < Rational(2, 100))
c0_, c1_, c2_ = 2/(p1_*p2_), 2/(p1_*(p1_ - p2_)), 2/(p2_*(p2_ - p1_))
same(apart(2/(s*(s - p1_)*(s - p2_)), s), c0_/s + c1_/(s - p1_) + c2_/(s - p2_))
rounds(c0_, "0.0999")
rounds(c1_, "-0.1249")
rounds(c2_, "0.0250")
same(c0_ + c1_ + c2_, 0)
g_, mc_, mp_, l_ = Rational(98, 10), 1, Rational(1, 10), Rational(1, 2)
mt_ = mc_ + mp_
dn_ = l_*(Rational(4, 3) - mp_/mt_)
ath_, bth_ = g_/dn_, -1/(mt_*dn_)
Acp_ = Matrix([[0, 1, 0, 0], [0, 0, -mp_*l_*ath_/mt_, 0], [0, 0, 0, 1], [0, 0, ath_, 0]])
Bcp_ = Matrix([0, 1/mt_ - mp_*l_*bth_/mt_, 0, bth_])
Gcp_ = (Matrix([[0, 0, 1, 0]])*(s*eye(4) - Acp_).inv()*Bcp_)[0]
same(cancel(Gcp_), bth_/(s**2 - ath_))
same(factor(Acp_.charpoly(s).as_expr()), factor(s**4 - ath_*s**2))
same(Acp_.eigenvals(), {0: 2, sqrt(ath_): 1, -sqrt(ath_): 1})
rounds(bth_, "-1.463")
rounds(ath_, "15.78")
rounds(sqrt(ath_), "3.972")
rounds(log(2)/sqrt(ath_), "0.175")
```
:::

**Final values.** When $y(t)$ settles, its final value can be read without inverting the transform. For the strictly proper rational $Y(s)$ considered here, the **final-value theorem** says
$$
\lim_{t\to\infty}y(t)=\lim_{s\to0}sY(s),
$$
provided every pole of $sY(s)$ has a negative real part. For a unit step, $sY(s)=G(s)$, so a stable system settles at $G(0)$, its **DC gain** (Module 2's steady-state gain), the steady output per unit of constant input: 0.0999 rad/s per volt for the motor, $1/60=0.0167$ m/s per newton for the car, and 0.3 K per watt for the series' CPU temperature model, $0.3/(15s+1)$, which therefore settles 12 K above ambient at 40 W. Without the pole condition, $\lim_{s\to0}sY(s)$ may fail to exist or may be finite even though the output never settles.
```check
same(Rational(2, 1)/Rational(2002, 100), Rational(100, 1001))
rounds(Rational(100, 1001), "0.0999")
rounds(Rational(1, 60), "0.0167")
Rth_, Cth_ = Rational(3, 10), 50
Gth_ = Rth_/(Rth_*Cth_*s + 1)
same(Gth_, Rational(3, 10)/(15*s + 1))
same(limit(s*Gth_*40/s, s, 0), 12)
same(inverse_laplace_transform(40*Gth_/s, s, t), 12*(1 - exp(-t/15))*Heaviside(t))
```

::: example When the final-value theorem does not apply
Take Module 1's autoscaler that integrates the queue error, $n'=k_i(q-20)$, on the queue $q'=\lambda-\mu n$, and step the arrivals from 60 to 90 requests per second. In deviations from the old equilibrium (queue 20, 6 replicas), transforming from rest gives $sQ=\Lambda-\mu N$ and $sN=k_iQ$, so
$$
Q(s)=\frac{s\,\Lambda(s)}{s^2+\mu k_i},\qquad \Lambda(s)=\frac{30}{s}.
$$
Then $sQ(s)=30s/(s^2+0.2)$, which tends to 0 as $s\to0$: the theorem "predicts" that the queue returns to its target. It does not. The poles $\pm0.4472j$ are not in the open left half-plane, so the theorem does not apply. Inverting by the table, $Q(s)=30/(s^2+0.2)$ gives $67.08\sin(0.4472t)$, a swing of $\pm67.08$ requests for ever, which the compute block's simulation shows from 200 to 300 s. (Module 1's queue cannot fall below 0, a limit this linear model leaves out; with that floor, its queue swings between 0 and 40 instead.) The same trap with a pole in the right half-plane: for $G=1/(s-1)$ and a unit step the limit gives $-1$, while the output is $e^t-1$, 22,025 at $t=10$ s and growing.
```check
mu_, ki_ = 10, Rational(2, 100)
Q_, N_, Lam_ = symbols('Q_ N_ Lambda_')
sol_ = solve([s*Q_ - (Lam_ - mu_*N_), s*N_ - ki_*Q_], [Q_, N_])
same(sol_[Q_], s*Lam_/(s**2 + mu_*ki_))
same(mu_*ki_, Rational(1, 5))
sQ_ = s*sol_[Q_].subs(Lam_, 30/s)
same(sQ_, 30*s/(s**2 + Rational(1, 5)))
same(limit(sQ_, s, 0), 0)
same(inverse_laplace_transform(30/(s**2 + Rational(1, 5)), s, t), 30*sqrt(5)*sin(t/sqrt(5))*Heaviside(t))
rounds(30*sqrt(5), "67.08")
rounds(1/sqrt(5), "0.4472")
same(limit(s*1/(s - 1)/s, s, 0), -1)
same(inverse_laplace_transform(1/(s*(s - 1)), s, t), (exp(t) - 1)*Heaviside(t))
rounds(exp(10) - 1, "22025")
```
:::

## Block diagrams and the Routh–Hurwitz test {#routh}

Transfer functions turn block diagrams into algebra. Two systems in **series** multiply, $G_1G_2$; in **parallel** they add, $G_1+G_2$. In a **feedback loop** with $G$ in the forward path and $H$ in the return path, whose signal is subtracted, $E=R-HY$ and $Y=GE$ give $Y(1+GH)=GR$:
$$
\frac{Y}{R}=\frac{G}{1+GH}.
$$
In Module 1's basic loop without feedforward, a controller $C$ drives a plant $P$, and the measured output is subtracted from the reference $r$. The **loop transfer function** is $L=PC$, and
$$
\begin{aligned}
Y&=T\,R, & T&=L/(1+L),\\
E&=S\,R, & S&=1/(1+L),
\end{aligned}
$$
with $T$ the **complementary sensitivity** and $S$ the **sensitivity**, and $S+T=1$. A disturbance $d$ added at the plant's input reaches the output through $PS$. For a loop with no cancellations, the **closed-loop poles** are the roots of $1+L(s)=0$. With $L=n(s)/d(s)$ they are the roots of $d(s)+n(s)$: `tf_feedback` adds the two polynomials.

::: example Cruise control with a proportional controller
The car is $P=1/(1200s+60)$. A proportional controller $C=k_p=540$ newtons per m/s of speed error gives $L=540/(1200s+60)$ and
$$
T(s)=\frac{540}{1200s+600},
$$
with one pole at $-0.5$: a time constant of 2 s instead of the car's 20 s. But $T(0)=0.9$, so a 1 m/s step in the set speed raises the speed by only 0.9 m/s. The missing 10% is $S(0)=1/(1+L(0))=1/(1+9)$. A larger $k_p$ shrinks this error and never removes it; [Module 4](module_04_EN.html#terms) removes it with integral action.
```check
kp_ = 540
P_ = 1/(1200*s + 60)
T_ = cancel(kp_*P_/(1 + kp_*P_))
same(T_, 540/(1200*s + 600))
same(solve(denom(T_), s), [-Rational(1, 2)])
same(1200/600, 2)
same(1200/60, 20)
same(T_.subs(s, 0), Rational(9, 10))
same(1/(1 + (kp_*P_).subs(s, 0)), Rational(1, 10))
same(cancel(1/(1 + kp_*P_) + T_), 1)
```
:::

Closed-loop poles in closed form stop being practical beyond degree two, and with a gain left as a symbol the formulas say little. Routh (1877) and Hurwitz (1895) showed how to decide stability from the coefficients alone. Write the polynomial as $a_0s^n+a_1s^{n-1}+\dots+a_n$ with $a_0>0$. If every root has a negative real part, the polynomial is a product of factors $s+\alpha$ and $s^2+\beta s+\gamma$ with $\alpha,\beta,\gamma>0$, so every coefficient is positive: a nonpositive coefficient rules out asymptotic stability. For degree two, positive coefficients also suffice. Beyond that, build the **Routh array**. Its first row holds $a_0,a_2,a_4,\dots$ and its second $a_1,a_3,a_5,\dots$, and each later row comes from the two above it,
$$
r_{i,j}=\frac{r_{i-1,0}\,r_{i-2,j+1}-r_{i-2,0}\,r_{i-1,j+1}}{r_{i-1,0}},
$$
with missing entries taken as 0. The **Routh–Hurwitz test**: when no entry of the first column is zero, the number of sign changes down the first column is the number of roots in the right half-plane, so the polynomial is stable exactly when the whole column is positive. For a cubic $a_0s^3+a_1s^2+a_2s+a_3$ the column is $a_0$, $a_1$, $(a_1a_2-a_0a_3)/a_1$, $a_3$: stable exactly when every coefficient is positive and $a_1a_2>a_0a_3$. A row of zeros signals roots placed symmetrically about the origin, often a pair on the imaginary axis; they are the roots of the **auxiliary polynomial** formed from the row above it. The compute block uses `loops.routh_table`. Its recurrence divides by a first-column entry, so treat zero entries separately as in the boundary case below.

::: example Three lags in a loop
Close the loop $L(s)=K/(s+1)^3$. Its closed-loop poles are the roots of $(s+1)^3+K=s^3+3s^2+3s+1+K$, and the Routh array has the rows $(1,\ 3)$, $(3,\ 1+K)$, $\big((8-K)/3\big)$ and $(1+K)$. The first column is positive exactly when $-1<K<8$. At $K=2$ it reads 1, 3, 2, 3: stable, and the gain could grow by a factor of $8/2=4$ before the loop became unstable, which Module 6 calls the gain margin. At $K=10$ it reads 1, 3, $-2/3$, 11: two sign changes, so two poles in the right half-plane, $0.0772\pm1.8658j$. At $K=8$ the third row is zero, and the auxiliary polynomial from the row above, $3s^2+9$, has the roots $\pm j\sqrt3$. The loop then oscillates steadily at $\sqrt3=1.732$ rad/s, with period $2\pi/\sqrt3=3.628$ s; indeed $s^3+3s^2+3s+9=(s+3)(s^2+3)$. Those two numbers, the gain at which a proportional loop oscillates and the period of the oscillation, are where Ziegler and Nichols' tuning rule starts ([Module 4](module_04_EN.html#tuning)).
```check
K_ = symbols('K_', real=True)
c_ = Poly((s + 1)**3 + K_, s).all_coeffs()
same(c_, [1, 3, 3, 1 + K_])
r3_ = (c_[1]*c_[2] - c_[0]*c_[3])/c_[1]
same(r3_, (8 - K_)/3)
same(reduce_inequalities([r3_ > 0, 1 + K_ > 0], K_), And(-1 < K_, K_ < 8))
same([1, 3, r3_.subs(K_, 2), 3], [1, 3, 2, 3])
same(Rational(8, 2), 4)
same([1, 3, r3_.subs(K_, 10), 11], [1, 3, -Rational(2, 3), 11])
roots10_ = Poly(s**3 + 3*s**2 + 3*s + 11, s).nroots()
same(len([q for q in roots10_ if re(q) > 0]), 2)
rounds(max(re(q) for q in roots10_), "0.0772")
rounds(max(im(q) for q in roots10_), "1.8658")
same(r3_.subs(K_, 8), 0)
same_set(solve(3*s**2 + 9, s), [I*sqrt(3), -I*sqrt(3)])
same(expand((s + 3)*(s**2 + 3)), s**3 + 3*s**2 + 3*s + 9)
rounds(sqrt(3), "1.732")
rounds(2*pi/sqrt(3), "3.628")
```
:::

::: compute Transfer functions, poles and stability, checked three ways
The first block copies from the project's `loops.py`: the simulator `as_ss`, `c2d_zoh`, `lsim` and `step_response`, the transfer-function helpers `tf_feedback`, `poles`, `dcgain` and `routh_table`, and the plants `cruise`, `thermal`, `dc_motor` and `cartpole_linear`. New in this lesson are `ss2tf_siso`, the transfer function from the determinant lemma, `rhp_count`, which counts sign changes in the Routh array's first column, and two helpers that print polynomials and roots. The second block prints (1) the reference system's poles and what they predict, against a simulation; (2) the table of transforms against SymPy; (3) the transfer functions of the four plants by NumPy, SymPy and python-control, with their poles against the eigenvalues of the state matrix; and (4) the DC motor's step response by partial fractions against a simulation. The third prints (5) final values from the theorem against long simulations, including the two cases where the theorem does not apply, and (6) the cruise-control loop and the Routh test for $K/(s+1)^3$ against NumPy's roots and python-control's `feedback`. It prints no timings and takes about 3 seconds, most of it importing SymPy and python-control.
```python
import math
import warnings

import numpy as np
import scipy.linalg as sla
import sympy as sp
import control as ct
from scipy.signal import BadCoefficients


# ---- from loops.py: state space, simulation, transfer functions, plants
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


# ---- new in this lesson
def ss2tf_siso(A, B, C):
    """Transfer function C (sI - A)^-1 B of a single-input, single-output system with D = 0, as (num, den).
    den = det(sI - A); by the matrix determinant lemma det(sI - A + BC) = det(sI - A) (1 + C (sI - A)^-1 B),
    so num = det(sI - A + BC) - det(sI - A). np.poly gives a matrix's characteristic polynomial."""
    A, B, C, _ = as_ss(A, B, C)
    den = np.poly(A)
    num = np.poly(A - B @ C) - den
    k = np.argmax(np.abs(num) > 1e-9 * np.abs(num).max())      # drop leading coefficients that are rounding
    return num[k:], den


def rhp_count(den):
    """Sign changes in the first column of the Routh array: the number of roots with positive real part."""
    col = routh_table(den)[:, 0]
    return int(np.sum(np.sign(col[:-1]) != np.sign(col[1:])))


def fmt_poly(c, var="s"):
    """A polynomial's coefficients (highest power first) as text, to 4 significant figures."""
    n = len(c) - 1
    terms = []
    for i, a in enumerate(c):
        if abs(a) < 1e-9 * np.abs(c).max():
            continue
        p = n - i
        power = "" if p == 0 else f" {var}" if p == 1 else f" {var}^{p}"
        coef = f"{a:.4g}" if p == 0 or abs(abs(a) - 1) > 1e-12 else ("-" if a < 0 else "")
        terms.append((coef + power).strip())
    return " + ".join(terms).replace("+ -", "- ")


def fmt_roots(r):
    """Roots as text, a complex pair as a ± bj."""
    out = []
    for z in r:
        re = z.real if abs(z.real) >= 5e-5 else 0.0
        if abs(z.imag) < 1e-9:
            out.append(f"{re:.4f}")
        elif z.imag > 0:
            out.append(f"{re:.4f} ± {z.imag:.4f}j")
    return ", ".join(out)
```
```python
s, t = sp.symbols("s t")
print("1. Poles in the s-plane: the second-order reference, wn^2/(s^2 + 2 zeta wn s + wn^2), zeta = 0.3, wn = 2")
zeta, wn = 0.3, 2.0
r = poles([1, 2 * zeta * wn, wn**2])
p = r[1]
print(f"   poles {fmt_roots(r)}; |p| = {abs(p):.4f}, -Re p/|p| = {-p.real / abs(p):.4f}")
print(f"   read from the pole: peak time pi/Im p = {math.pi / p.imag:.4f} s, overshoot exp(-pi |Re p|/Im p) = "
      f"{100 * math.exp(-math.pi * abs(p.real) / p.imag):.2f}%")
tt, yy = step_response([[0, 1], [-wn**2, -2 * zeta * wn]], [[0], [wn**2]], [[1, 0]], None, 10.0, 0.001)
print(f"   simulated: peak {yy.max():.4f} at t = {tt[np.argmax(yy)]:.3f} s")

print("2. Laplace transforms: SymPy against the table")
table = [(sp.Integer(1), 1 / s), (t, 1 / s**2), (sp.exp(-2 * t), 1 / (s + 2)), (t * sp.exp(-2 * t), 1 / (s + 2)**2),
         (sp.sin(3 * t), 3 / (s**2 + 9)), (sp.cos(3 * t), s / (s**2 + 9)),
         (sp.exp(-2 * t) * sp.sin(3 * t), 3 / ((s + 2)**2 + 9)),
         (sp.Heaviside(t - 2) * sp.sin(3 * (t - 2)), sp.exp(-2 * s) * 3 / (s**2 + 9))]
for f, F in table:
    got = sp.laplace_transform(f, t, s, noconds=True)
    print(f"   {str(f):30s} -> {str(got):24s} table agrees: {sp.simplify(got - F) == 0}")
a = sp.symbols("a")
print("   exp(a*t) ->", sp.laplace_transform(sp.exp(a * t), t, s), "(transform, convergence: Re s > Re a)")
y = sp.Function("y")
print("   y'(t)    ->", sp.laplace_transform(sp.diff(y(t), t), t, s, noconds=True))

print("3. Transfer functions from state space: NumPy (determinant lemma), SymPy C(sI - A)^-1 B, python-control")
A_cp, B_cp = cartpole_linear()
systems = {"cruise": cruise(), "CPU temperature": thermal(), "DC motor": dc_motor(),
           "CartPole, force to angle": (A_cp, B_cp, np.array([[0.0, 0.0, 1.0, 0.0]]))}
rat = lambda M: sp.Matrix(M).applyfunc(lambda v: sp.nsimplify(v, tolerance=1e-12, rational=True))
for name, (A, B, C) in systems.items():
    num, den = ss2tf_siso(A, B, C)
    G_sym = sp.cancel((rat(C) * (s * sp.eye(A.shape[0]) - rat(A)).inv() * rat(B))[0])
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", BadCoefficients)   # SciPy flags the CartPole's rounding residue, 4e-16 s^3
        G_ct = ct.ss2tf(ct.ss(A, B, C, 0))
        p_ct = ct.poles(G_ct)
    test = (0.3 + 1j, 2.0, -0.7j)
    sym_ok = all(abs(complex(G_sym.subs(s, z)) - np.polyval(num, z) / np.polyval(den, z)) < 1e-9 for z in test)
    ct_ok = all(abs(G_ct(z) - np.polyval(num, z) / np.polyval(den, z)) < 1e-9 for z in test)
    eig_ok = np.allclose(poles(den), poles(np.poly(np.linalg.eigvals(A))), atol=1e-6)
    pct_ok = np.allclose(poles(den), poles(np.poly(p_ct)), atol=1e-6)
    print(f"   {name}: G(s) = ({fmt_poly(num)})/({fmt_poly(den)})")
    print(f"      SymPy agrees: {sym_ok}; python-control agrees: {ct_ok}")
    print(f"      poles {fmt_roots(poles(den))}; eigenvalues of A agree: {eig_ok}; "
          f"python-control's poles agree: {pct_ok}")
    n_sym, d_sym = sp.fraction(G_sym)
    if sp.degree(d_sym, s) < len(den) - 1:
        lead = sp.Poly(d_sym, s).LC()
        n_c = [float(c / lead) for c in sp.Poly(n_sym, s).all_coeffs()]
        d_c = [float(c / lead) for c in sp.Poly(d_sym, s).all_coeffs()]
        print(f"      SymPy cancels a common factor: G(s) = ({fmt_poly(n_c)})/({fmt_poly(d_c)}), "
              f"poles {fmt_roots(poles(d_c))}")

print("4. The DC motor's step response by partial fractions and the table, against simulation")
num, den = ss2tf_siso(*dc_motor())
p1, p2 = poles(den)[::-1]                       # -2.0025 (slow), -9.9975 (fast)
c0 = np.polyval(num, 0) / (p1 * p2)             # residues of G(s)/s at 0, p1 and p2
c1 = np.polyval(num, p1) / (p1 * (p1 - p2))
c2 = np.polyval(num, p2) / (p2 * (p2 - p1))
print(f"   y(t) = {c0:.4f} {c1:+.4f} exp({p1:.4f} t) {c2:+.4f} exp({p2:.4f} t)")
tt, yy = step_response(*dc_motor(), None, 10.0, 0.001)
for tk in (0.5, 1.0, 2.0, 10.0):
    print(f"   t = {tk:4.1f} s: by the table {c0 + c1 * math.exp(p1 * tk) + c2 * math.exp(p2 * tk):.6f}, "
          f"simulated {yy[int(round(tk / 0.001))]:.6f}")
```
```output
1. Poles in the s-plane: the second-order reference, wn^2/(s^2 + 2 zeta wn s + wn^2), zeta = 0.3, wn = 2
   poles -0.6000 ± 1.9079j; |p| = 2.0000, -Re p/|p| = 0.3000
   read from the pole: peak time pi/Im p = 1.6466 s, overshoot exp(-pi |Re p|/Im p) = 37.23%
   simulated: peak 1.3723 at t = 1.647 s
2. Laplace transforms: SymPy against the table
   1                              -> 1/s                      table agrees: True
   t                              -> s**(-2)                  table agrees: True
   exp(-2*t)                      -> 1/(s + 2)                table agrees: True
   t*exp(-2*t)                    -> (s + 2)**(-2)            table agrees: True
   sin(3*t)                       -> 3/(s**2 + 9)             table agrees: True
   cos(3*t)                       -> s/(s**2 + 9)             table agrees: True
   exp(-2*t)*sin(3*t)             -> 3/((s + 2)**2 + 9)       table agrees: True
   sin(3*t - 6)*Heaviside(t - 2)  -> 3*exp(-2*s)/(s**2 + 9)   table agrees: True
   exp(a*t) -> (1/(-a + s), re(a), True) (transform, convergence: Re s > Re a)
   y'(t)    -> s*LaplaceTransform(y(t), t, s) - y(0)
3. Transfer functions from state space: NumPy (determinant lemma), SymPy C(sI - A)^-1 B, python-control
   cruise: G(s) = (0.0008333)/(s + 0.05)
      SymPy agrees: True; python-control agrees: True
      poles -0.0500; eigenvalues of A agree: True; python-control's poles agree: True
   CPU temperature: G(s) = (0.02)/(s + 0.06667)
      SymPy agrees: True; python-control agrees: True
      poles -0.0667; eigenvalues of A agree: True; python-control's poles agree: True
   DC motor: G(s) = (2)/(s^2 + 12 s + 20.02)
      SymPy agrees: True; python-control agrees: True
      poles -9.9975, -2.0025; eigenvalues of A agree: True; python-control's poles agree: True
   CartPole, force to angle: G(s) = (-1.463 s^2)/(s^4 - 15.78 s^2)
      SymPy agrees: True; python-control agrees: True
      poles -3.9719, 0.0000, 0.0000, 3.9719; eigenvalues of A agree: True; python-control's poles agree: True
      SymPy cancels a common factor: G(s) = (-1.463)/(s^2 - 15.78), poles -3.9719, 3.9719
4. The DC motor's step response by partial fractions and the table, against simulation
   y(t) = 0.0999 -0.1249 exp(-2.0025 t) +0.0250 exp(-9.9975 t)
   t =  0.5 s: by the table 0.054170, simulated 0.054170
   t =  1.0 s: by the table 0.083037, simulated 0.083037
   t =  2.0 s: by the table 0.097623, simulated 0.097623
   t = 10.0 s: by the table 0.099900, simulated 0.099900
```
```python
print("5. Final values: the theorem's lim s Y(s) as s -> 0, against long simulations")
A, B, C = thermal()
tt, yy = step_response(A, B, C, None, 300.0, 0.1)
print(f"   CPU temperature, 40 W step: theorem 40 G(0) = {40 * dcgain(*ss2tf_siso(A, B, C)):.4f} K; "
      f"simulated at 300 s {40 * yy[-1]:.4f} K")
A, B, C = dc_motor()
tt, yy = step_response(A, B, C, None, 10.0, 0.01)
print(f"   DC motor, 1 V step: theorem G(0) = {dcgain(*ss2tf_siso(A, B, C)):.4f} rad/s, python-control's dcgain "
      f"{ct.dcgain(ct.ss(A, B, C, 0)):.4f}; simulated at 10 s {yy[-1]:.4f}")
mu, ki = 10.0, 0.02
A_as = [[0.0, -mu], [ki, 0.0]]     # state (queue error, replicas above 6), input: arrivals above 60 per second
q = lsim(A_as, [[1.0], [0.0]], [[1.0, 0.0]], None, np.full(30001, 30.0), 0.01)
print(f"   integral-only autoscaler, arrivals +30/s: theorem, 30s/(s^2 + {mu * ki:g}) as s -> 0, gives 0")
print(f"      simulated queue error over 200-300 s: {q[20000:].min():.2f} to {q[20000:].max():.2f}")
tt, yy = step_response([[1.0]], [[1.0]], [[1.0]], None, 10.0, 0.01)
print(f"   G = 1/(s - 1), unit step: theorem {1 / (0 - 1):.0f}; simulated y(10) = {yy[-1]:,.0f}")

print("6. Closed loops: cruise control with kp = 540, and the Routh test for L = K/(s + 1)^3")
num_cl, den_cl = tf_feedback([540.0], [1200.0, 60.0])
T_ct = ct.feedback(540 * ct.tf([1], [1200, 60]))
print(f"   T(s) = {fmt_poly(num_cl)}/({fmt_poly(den_cl)}): pole {fmt_roots(poles(den_cl))} (python-control "
      f"{fmt_roots(ct.poles(T_ct))}); T(0) = {dcgain(num_cl, den_cl):.4f}, S(0) = {1 - dcgain(num_cl, den_cl):.4f}")
for K in (2.0, 10.0):
    num_cl, den_cl = tf_feedback([K], [1.0, 3.0, 3.0, 1.0])
    col = routh_table(den_cl)[:, 0]
    r = poles(den_cl)
    r_ct = ct.poles(ct.feedback(ct.tf([K], [1, 3, 3, 1])))
    print(f"   K = {K:g}: 1 + L -> {fmt_poly(den_cl)}; first column {', '.join(f'{c:.4g}' for c in col)}; "
          f"sign changes {rhp_count(den_cl)}")
    print(f"      roots {fmt_roots(r)}; in the right half-plane: {int(np.sum(r.real > 0))} (NumPy), "
          f"{int(np.sum(r_ct.real > 0))} (python-control)")
print(f"   K = 8: roots of s^3 + 3 s^2 + 3 s + 9: {fmt_roots(poles([1, 3, 3, 9]))}; sqrt(3) = {math.sqrt(3):.4f}")
```
```output
5. Final values: the theorem's lim s Y(s) as s -> 0, against long simulations
   CPU temperature, 40 W step: theorem 40 G(0) = 12.0000 K; simulated at 300 s 12.0000 K
   DC motor, 1 V step: theorem G(0) = 0.0999 rad/s, python-control's dcgain 0.0999; simulated at 10 s 0.0999
   integral-only autoscaler, arrivals +30/s: theorem, 30s/(s^2 + 0.2) as s -> 0, gives 0
      simulated queue error over 200-300 s: -67.08 to 67.08
   G = 1/(s - 1), unit step: theorem -1; simulated y(10) = 22,025
6. Closed loops: cruise control with kp = 540, and the Routh test for L = K/(s + 1)^3
   T(s) = 540/(1200 s + 600): pole -0.5000 (python-control -0.5000); T(0) = 0.9000, S(0) = 0.1000
   K = 2: 1 + L -> s^3 + 3 s^2 + 3 s + 3; first column 1, 3, 2, 3; sign changes 0
      roots -2.2599, -0.3700 ± 1.0911j; in the right half-plane: 0 (NumPy), 0 (python-control)
   K = 10: 1 + L -> s^3 + 3 s^2 + 3 s + 11; first column 1, 3, -0.6667, 11; sign changes 2
      roots -3.1544, 0.0772 ± 1.8658j; in the right half-plane: 2 (NumPy), 2 (python-control)
   K = 8: roots of s^3 + 3 s^2 + 3 s + 9: -3.0000, 0.0000 ± 1.7321j; sqrt(3) = 1.7321
```
:::

The examples' numbers appear above, each computed a second way. The poles of each plant are the eigenvalues of its state matrix, except for the CartPole's force-to-angle transfer function, which cancels the cart's two zero eigenvalues and keeps only $\pm3.972$. The partial-fraction formula for the motor agrees with the exact simulation to $10^{-6}$. The final-value theorem holds for the stable plants but does not apply to the autoscaler or to $1/(s-1)$, whose responses never settle. The Routh array's sign changes count the unstable poles that NumPy and python-control find.

## Elsewhere on this site {#elsewhere}

[Calculus, Module 15](../calculus/module_15_EN.html#euler-formula) introduces complex numbers with $i$ and derives Euler's formula from the Taylor series, and its section on [oscillations](../calculus/module_15_EN.html#oscillations) solves a differential equation whose characteristic roots are complex, as this lesson's poles are. [Calculus, Module 13](../calculus/module_13_EN.html#second-order) solves the damped spring, a second-order system. [Linear Algebra, Module 9](../linear-algebra/module_09_EN.html#eigenpairs) computes the eigenvalues that are a state-space model's poles, and [its section on diagonalisation](../linear-algebra/module_09_EN.html#diagonalisation) notes that real matrices can have complex ones. [Maths for AI and LLMs, Module 16](../ai-maths/module_16_EN.html#fourier) shows a transform turning convolution into multiplication; Module 5 of this series sets $s=j\omega$ in a transfer function to get the frequency response. In this series, Module 1 posed the autoscaler's puzzle, Module 2 built state-space models and the second-order formulas, [Module 4](module_04_EN.html#terms) designs controllers by placing closed-loop poles, Module 6 turns the Routh boundary of the three lags into gain and phase margins, Module 7 carries poles into discrete time, and Module 8 balances the CartPole.

## Exercises {#exercises}

:::: exercise Reading a pair of poles {#ex-3-1} ★
A loop's closed-loop transfer function is $5/(s^2+2s+5)$. Find its poles, its natural frequency and damping ratio, the period of its oscillation, its peak time and its overshoot for a unit step, and its final value.
::: solution
The roots of $s^2+2s+5$ are $-1\pm\tfrac12\sqrt{4-20}=-1\pm2j$. Their modulus is $\omega_n=\sqrt5=2.236$ rad/s and $\zeta=1/\sqrt5=0.4472$, the cosine of their angle from the negative real axis. The envelope is $e^{-t}$ (time constant 1 s) and the oscillation runs at 2 rad/s, a period of $\pi=3.142$ s. The peak comes after half an oscillation, at $\pi/2=1.571$ s, when the envelope has shrunk by $e^{-\pi/2}$: an overshoot of 20.79%. Both poles are in the left half-plane, so the final-value theorem applies and the final value is $G(0)=5/5=1$.
```check
same_set(solve(s**2 + 2*s + 5, s), [-1 + 2*I, -1 - 2*I])
same(Abs(-1 + 2*I), sqrt(5))
rounds(sqrt(5), "2.236")
rounds(1/sqrt(5), "0.4472")
same(1/sqrt(5)*sqrt(5), 1)
rounds(2*pi/2, "3.142")
rounds(pi/2, "1.571")
rounds(100*exp(-pi/2), "20.79")
same(exp(-pi*(1/sqrt(5))/sqrt(1 - Rational(1, 5))), exp(-pi/2))
same(limit(s*5/(s**2 + 2*s + 5)/s, s, 0), 1)
```
:::
::::

:::: exercise Cruise control on a hill {#ex-3-2} ★★
The car of the example, $P=1/(1200s+60)$, meets a hill that pushes back with a constant force of 600 N, added at the plant's input. (a) Without feedback, holding the engine force fixed, how much speed does the car lose, and how fast? (b) With the proportional controller $k_p=540$, find the transfer function from the disturbance to the speed, the speed lost and how fast it is lost. (c) What slope gives 600 N for a 1,200 kg car, with $g=9.8$ m/s²?
::: solution
(a) The speed responds to the force through $P$, so the loss is $600\,P(0)=600/60=10$ m/s, approached with the car's time constant of 20 s.

(b) A disturbance at the plant's input reaches the output through $PS=P/(1+PC)$:
$$
\frac{P}{1+k_pP}=\frac{1}{1200s+600}.
$$
Its pole is $-0.5$, a time constant of 2 s, and the final-value theorem (the pole is in the left half-plane) gives a loss of $600/600=1$ m/s. Feedback divides the loss by $1+L(0)=10$; [Module 4](module_04_EN.html#terms)'s integral action removes it.

(c) $\sin\alpha=600/(1200\times9.8)=0.0510$: a slope of about 5%.
```check
P_h_ = 1/(1200*s + 60)
same(600*P_h_.subs(s, 0), 10)
same(1200/60, 20)
Gd_ = cancel(P_h_/(1 + 540*P_h_))
same(Gd_, 1/(1200*s + 600))
same(solve(denom(Gd_), s), [-Rational(1, 2)])
same(limit(s*Gd_*600/s, s, 0), 1)
same(10/(1 + 540*P_h_.subs(s, 0)), 1)
rounds(Rational(600, 1)/(1200*Rational(98, 10)), "0.0510")
```
:::
::::

:::: exercise Replicas that take time to start {#ex-3-3} ★★★
New replicas do not serve at once. Model the delay crudely as a lag: of the $n$ replicas requested, $n_r$ are serving, with $\tau n_r'=n-n_r$. (a) Show that Module 1's integral-only autoscaler, $n'=k_i(q-20)$ on the queue $q'=\lambda-\mu n_r$, is now unstable for every $k_i>0$ and $\tau>0$, and count its unstable poles. (b) [Module 4](module_04_EN.html#terms) adds a proportional term, $n=k_p(q-20)+k_i\int(q-20)\,dt$ (plus a constant). Show that the loop is stable exactly when $k_p>\tau k_i$. With $\mu=10$, $k_i=0.02$ and Module 4's $k_p=0.0626$, how slow a start can the loop tolerate? (c) At the boundary $k_p=\tau k_i$, at what frequency does the loop oscillate?
::: solution
(a) The loop is the queue $-\mu/s$, the lag $1/(\tau s+1)$ and the controller $k_i/s$, acting on $q-20$, so $1+L=0$ becomes $1+\mu k_i/\big(s^2(\tau s+1)\big)=0$, that is
$$
\tau s^3+s^2+\mu k_i=0.
$$
The coefficient of $s$ is zero, which rules out asymptotic stability. The Routh array's first column is $\tau$, 1, $-\tau\mu k_i$, $\mu k_i$: two sign changes, so two poles in the right half-plane.

(b) With $C=k_p+k_i/s$ the polynomial is $\tau s^3+s^2+\mu k_ps+\mu k_i$, with first column $\tau$, 1, $\mu k_p-\tau\mu k_i$, $\mu k_i$. All are positive exactly when $k_p>\tau k_i$. With $k_p=0.0626$ and $k_i=0.02$, the lag must be shorter than $k_p/k_i=3.13$ s. A slower start needs a larger $k_p$ or a smaller $k_i$; Module 12 designs for a real cold start.

(c) At $k_p=\tau k_i$ the third row is zero, and the auxiliary polynomial from the row above is $s^2+\mu k_i$, with roots $\pm j\sqrt{\mu k_i}=\pm0.4472j$: the loop oscillates at 0.4472 rad/s, the frequency of the integral-only loop without a lag, whatever $\tau$ is.
```check
tau_, mu3_, ki3_, kp3_ = symbols('tau_ mu_3 k_i3 k_p3', positive=True)
cp_ = Poly(numer(together(1 + mu3_*ki3_/(s**2*(tau_*s + 1)))), s).all_coeffs()
same(cp_, [tau_, 1, 0, mu3_*ki3_])
col_a_ = [tau_, 1, (1*0 - tau_*mu3_*ki3_)/1, mu3_*ki3_]
same(col_a_[2], -tau_*mu3_*ki3_)
same(sum(1 for u_, v_ in zip(col_a_[:-1], col_a_[1:]) if sign(u_) != sign(v_)), 2)
cp_b_ = Poly(numer(together(1 + (mu3_/s)*(1/(tau_*s + 1))*(kp3_ + ki3_/s))), s).all_coeffs()
same(cp_b_, [tau_, 1, mu3_*kp3_, mu3_*ki3_])
same((1*mu3_*kp3_ - tau_*mu3_*ki3_)/1, mu3_*(kp3_ - tau_*ki3_))
kp4_ = 2*Rational(7, 10)*sqrt(10*Rational(2, 100))/10
rounds(kp4_, "0.0626")
rounds(kp4_/Rational(2, 100), "3.13")
same_set(solve(s**2 + mu3_*ki3_, s), [I*sqrt(mu3_*ki3_), -I*sqrt(mu3_*ki3_)])
same(expand((tau_*s + 1)*(s**2 + mu3_*ki3_) - (tau_*s**3 + s**2 + mu3_*tau_*ki3_*s + mu3_*ki3_)), 0)
rounds(sqrt(10*Rational(2, 100)), "0.4472")
```
:::
::::

## Check yourself {#quiz}

```quiz
? A system has a pair of poles at $-0.5\pm2j$. What does that pair contribute to its response?
- [ ] A mode that grows like $e^{0.5t}$ while it oscillates
- [x] An oscillation at 2 rad/s inside an envelope $e^{-0.5t}$, which decays with a time constant of 2 s
- [ ] A decay with time constant 0.5 s and no oscillation
> The real part sets the envelope $e^{\sigma t}$ and the imaginary part the frequency: $e^{st}=e^{-0.5t}(\cos2t+j\sin2t)$, and the conjugate pair adds to a real damped cosine.

? For a strictly proper rational $Y(s)$, when may you read a final value as $\lim_{s\to0}sY(s)$?
- [ ] Always, for a linear system
- [ ] Whenever the limit exists and is finite
- [x] Only when every pole of $sY(s)$ has a negative real part
> For the integral-only autoscaler the limit is 0, yet the queue swings by $\pm67.08$ for ever: its poles are on the imaginary axis.

? The Routh array of a closed loop's polynomial has the first column 1, 3, $-2/3$, 11. What does that tell you?
- [ ] The loop is stable, since most entries are positive
- [x] The loop has two poles in the right half-plane
- [ ] The loop has one pole in the right half-plane, at $-2/3$
> Count sign changes down the column: from 3 to $-2/3$ and from $-2/3$ to 11, two changes, so two unstable poles. This is $K/(s+1)^3$ with $K=10$.
```
