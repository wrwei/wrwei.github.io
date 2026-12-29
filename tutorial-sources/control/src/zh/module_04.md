---
title: PID 控制
part: 1
minutes: 95
needs: 模块 1 到 3
lead: 了解比例、积分和微分三项各自的作用，用 PI 控制器把闭环极点配置到设计所要求的位置，写出在软件中运行、带限幅、抗积分饱和和滤波微分的 PID，按规则整定它，并消除模块 1 中自动扩缩器的持续振荡。
goals:
  - 说出三项各自对回路的作用，并根据回路的型别预测它的稳态误差
  - 配置 PI 控制器的闭环极点；对模块 1 的自动扩缩器，$k_p=2\zeta\omega_n/\mu=0.0626$ 给出 $\zeta=0.7$，最终稳定在 9 个副本、队列长度 20
  - 写出在软件中运行的离散 PID，带钳位抗积分饱和和作用于测量值的滤波微分，并用 Ziegler 和 Nichols 的规则以及 Skogestad 的 SIMC 规则整定它
---

工业反馈回路大多采用 PID 控制器，许多软件系统也采用这种控制器：它们的输出是误差、误差的积分和误差的导数的加权和。这三个权重很容易设得不好。模块 1 留下了一个谜题：一个对队列误差积分的自动扩缩器（autoscaler）永远振荡下去；[模块 3](module_03_ZH.html#complex) 找到了原因：两个闭环极点都在虚轴上。本课说明每一项对回路的极点和稳态误差（steady-state error）有什么作用，用 PI 控制器把闭环极点配置到设计要求的位置，从而修好这个自动扩缩器。然后写出在软件中运行的 PID：它以固定的采样周期（sample time）运行，面对的是有限幅的执行器（actuator），这时常会遇到两个问题：积分饱和（integral windup）和微分冲击（derivative kick）。最后介绍两条在只有一次实验或一个粗略模型时可用的整定规则（tuning rule），即 Ziegler 和 Nichols 1942 年的规则和 Skogestad 2003 年的 SIMC 规则，并在本系列的被控对象（plant）上检验它们。

## 每一项的作用 {#terms}

PID 控制器根据误差 $e=r-y$ 计算输出：
$$
u=k_pe+k_i\int_0^te\,dt'+k_d\frac{de}{dt},
$$
所以它的传递函数是
$$
C(s)=k_p+\frac{k_i}{s}+k_ds.
$$
整定规则和许多产品把同一个控制器写成**标准形式**（standard form）$K\big(1+1/(T_is)+T_ds\big)$，其中 $T_i$ 是**积分时间**（integral time），$T_d$ 是**微分时间**（derivative time）；于是 $k_p=K$，$k_i=K/T_i$，$k_d=KT_d$。

**比例。** 比例项的输出与当前误差成正比。单独使用时，只要被控对象的直流增益有限，它就会留下误差：[模块 3](module_03_ZH.html#routh) 中 $k_p=540$ 的定速巡航控制器最终差了 10%，因为要产生恒定的力，就需要恒定的误差。稳定回路在单位阶跃下留下的误差是 $S(0)=1/(1+L(0))$。对于这辆车，增大 $k_p$ 能缩小这个误差，让回路更快，也让执行器出力更猛，但永远消除不了误差（练习 4.1）。

**积分。** 积分项把过去的误差累加起来，而说明它能消除误差的论证很短。假设误差和积分状态都收敛，且 $\dot I=k_i e$，$k_i>0$。若 $e$ 趋于非零极限，$\dot I$ 最终将保持同一符号且绝对值有正下界，这与 $I$ 收敛矛盾。因此稳态误差为零。这适用于内部稳定的线性回路中的阶跃参考值和恒定扰动。若执行器饱和且积分冻结，则误差可能长期存在。代价是控制器在 $s=0$ 处有一个极点，而阻尼不足的积分作用会让回路振荡：模块 1 的自动扩缩器只有积分，在连续时间下对每个 $k_i>0$ 都会振荡。

**微分。** 微分项对误差变化的快慢作出反应，这相当于预判误差的走向，并增加阻尼。对被控对象 $1/(s^2+a_1s+a_0)$ 和 $C=k_p+k_ds$，闭环多项式为 $s^2+(a_1+k_d)s+(a_0+k_p)$：$k_d$ 恰好加在由阻尼决定的那个系数上。它的弱点是噪声，因为微分会放大快速变化，所以实践中总要对它滤波（下一节）。

**系统型别。** $L$ 中积分器的个数，即它在 $s=0$ 处的极点个数，称为回路的**型别**（type）。下表给出稳定回路对单位阶跃 $r=1$ 和单位斜坡 $r=t$ 的稳态误差。对表中有限的误差，可将终值定理用于 $E=S\,R$。0 型回路跟踪斜坡时，$E$ 在原点有二重极点，因此误差无界增长。

| 型别 | 阶跃误差 | 斜坡误差 |
|---|---|---|
| 0 | $1/(1+L(0))$ | $\infty$ |
| 1 | 0 | $1/\lim_{s\to0}sL(s)$ |
| 2 | 0 | 0 |

对加在被控对象输入端的扰动，$Y/D=P/(1+PC)$。如果被控对象的直流增益有限且非零，或被控对象本身含积分器，只要控制器对误差积分且闭环内部稳定，该比值在直流处就趋于零。若只有被控对象中含积分器且 $0<\lvert C(0)\rvert<\infty$，则 $Y/D\to1/C(0)$。
```check
L0_ = symbols('L_0', positive=True)
Kv_ = symbols('K_v', positive=True)
same(limit(s*(1/(1 + L0_))*(1/s), s, 0), 1/(1 + L0_))
same(limit(s*(1/(1 + L0_))/s**2, s, 0), oo)
same(limit(s*(1/(1 + Kv_/s))/s, s, 0), 0)
same(limit(s*(1/(1 + Kv_/s))/s**2, s, 0), 1/Kv_)
K2_ = symbols('K_2', positive=True)
same(limit(s*(1/(1 + K2_/s**2))/s**2, s, 0), 0)
a1_, a0_, kp_, kd_ = symbols('a_1 a_0 k_p k_d', positive=True)
same(expand(numer(together(1 + (kp_ + kd_*s)/(s**2 + a1_*s + a0_)))), s**2 + (a1_ + kd_)*s + a0_ + kp_)
kpg_ = symbols('k_pg', positive=True)
same(limit(-(1/s)/(1 + kpg_/s), s, 0), -1/kpg_)
same(1 - Rational(540, 600), Rational(1, 10))
```

**用极点配置设计 PI。** 对一阶被控对象 $P=1/(ms+b)$ 和 $C=k_p+k_i/s$，闭环极点是 $ms^2+(b+k_p)s+k_i$ 的根。除以 $m$，再与 $s^2+2\zeta\omega_ns+\omega_n^2$ 对比系数：
$$
k_p=2\zeta\omega_nm-b,\qquad k_i=\omega_n^2m.
$$
两个增益决定两个系数，所以只要执行器允许，任何 $\zeta$ 和 $\omega_n$ 都能得到。

::: example 用极点配置设计 PI 定速巡航
对这辆车，$m=1{,}200$ kg，$b=60$ N s/m。取 $\zeta=0.7$、$\omega_n=0.5$ rad/s，得 $k_p=2\times0.7\times0.5\times1{,}200-60=780$ N/(m/s)，$k_i=0.25\times1{,}200=300$ N/m。闭环多项式 $1{,}200s^2+840s+300$ 的根为 $-0.35\pm0.3571j$；代码示例从闭环状态矩阵的特征值和 python-control 的 `feedback` 得到同样的极点。$T(0)=300/300=1$，所以没有稳态误差，仿真中 40 s 后的误差小于 $10^{-6}$。然而超调量是 18.19%（下一节的离散 `PID` 在 $h=0.01$ s 时为 18.30%），而不是模块 2 的公式对 $\zeta=0.7$ 给出的 4.60%。那个公式适用于 $\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$，而这个回路的
$$
T(s)=\frac{780s+300}{1{,}200s^2+840s+300}
$$
在 $-k_i/k_p=-0.3846$ 处有一个零点，离极点很近。极点决定响应衰减的快慢；零点改变响应的形状。
```check
m_c_, b_c_, z_c_, w_c_ = 1200, 60, Rational(7, 10), Rational(1, 2)
kp_c_, ki_c_ = 2*z_c_*w_c_*m_c_ - b_c_, w_c_**2*m_c_
same([kp_c_, ki_c_], [780, 300])
Lc_ = (kp_c_ + ki_c_/s)/(m_c_*s + b_c_)
Tc_ = cancel(Lc_/(1 + Lc_))
same(Tc_, (780*s + 300)/(1200*s**2 + 840*s + 300))
same_set(solve(1200*s**2 + 840*s + 300, s), [-Rational(35, 100) + I*sqrt(Rational(1275, 10000)), -Rational(35, 100) - I*sqrt(Rational(1275, 10000))])
rounds(sqrt(Rational(1275, 10000)), "0.3571")
same(Tc_.subs(s, 0), 1)
rounds(-Rational(300, 780), "-0.3846")
rounds(100*exp(-pi*z_c_/sqrt(1 - z_c_**2)), "4.60")
```
:::

零点可以移动而不移动极点。在比例项中给参考值加权，$u=k_p(\beta r-y)+k_i\int(r-y)\,dt$：取 $\beta=0$，闭环变为 $T(s)=300/(1{,}200s^2+840s+300)$，即 $\zeta=0.7$、$\omega_n=0.5$ rad/s 的标准形式，超调量为 4.60%。这种**设定值加权**（setpoint weighting）只改变对参考值的响应，因为扰动不经过 $r$；它对比例项的作用，相当于作用于测量值的微分（下一节）对微分项的作用。库中的 `PID` 保持 $\beta=1$。
```check
bw_ = symbols('b_w', nonnegative=True)
Pw_ = 1/(m_c_*s + b_c_)
Tw_ = cancel((bw_*kp_c_ + ki_c_/s)*Pw_/(1 + (kp_c_ + ki_c_/s)*Pw_))
same(Tw_.subs(bw_, 1), Tc_)
same(Tw_.subs(bw_, 0), 300/(1200*s**2 + 840*s + 300))
same(cancel(Tw_.subs(bw_, 0) - w_c_**2/(s**2 + 2*z_c_*w_c_*s + w_c_**2)), 0)
```

::: example 自动扩缩器终于稳定下来
模块 1 的队列是 $q'=\lambda-\mu n$，每个副本每秒处理 $\mu=10$ 个请求，目标队列长度为 20。副本越多，队列越短，所以控制器作用于 $q-20$ 而不是 $20-q$：
$$
n=n_0+k_p(q-20)+k_i\!\int(q-20)\,dt.
$$
取这个符号，回路为 $L(s)=\mu(k_ps+k_i)/s^2$，闭环极点是下面这个多项式的根：
$$
s^2+\mu k_ps+\mu k_i.
$$
当 $k_p=0$ 时，它是 $s^2+0.2$，根为 $\pm0.4472j$：模块 1 的无阻尼振荡器，$\omega_n=\sqrt{\mu k_i}=0.4472$ rad/s。比例项通过 $2\zeta\omega_n=\mu k_p$ 设定阻尼，因此，要得到 $\zeta=0.7$，
$$
k_p=\frac{2\times0.7\times0.4472}{10}=0.0626,
$$
极点移到 $-0.3130\pm0.3194j$。当积分器工作且 $k_i>0$ 时，稳定下来的回路都有 $q'=0$，所以 $n=\lambda/\mu=90/10=9$ 个副本；积分也保持不变，所以 $q=20$。

自动扩缩器每秒运行一次。以 $h=1$ s 采样时，控制器测量队列，并按 $n_k=n_{k-1}+k_p(e_k-e_{k-1})+k_ihe_k$ 改变副本数，其中 $e_k=q_k-20$；然后队列继续演变，$q_{k+1}=\max\big(0,\,q_k+h(\lambda-\mu n_k)\big)$。这种**增量形式**（incremental form）是自动扩缩器写 PI 控制器的自然方式。没有比例项时，它的特征值的模恰好为 1，这就是模块 1 中的摆动既不增长也不消失的原因；取 $k_p=0.0626$ 时，模为 0.6115。到达率从每秒 60 个请求阶跃到每秒 90 个请求后，队列在两秒后达到峰值 55.22（练习 4.2 的连续模型峰值为 50.76；采样时，控制器要在阶跃一秒后才第一次看到它），从阶跃后 10 s 起与目标值相差不超过 1；副本数峰值为 9.793，最终稳定在 9.0000，队列为 20.0000。没有比例项时，摆动永不停止：0 处的下限不断削减摆动，直到队列刚好触及 0，此后摆动在 0 和 40 之间重复，副本数在 8.1 和 9.9 之间。真实的副本数还必须是整数。按最接近的整数提供服务，并把到达率提高到每秒 95 个请求（这需要 9.5 个副本），回路就不再有稳态：在代码示例中，它在 200 s 内在 9 和 10 个副本之间切换 100 次，队列在 15 和 25 之间。Kubernetes 的容差带（tolerance band）能减少切换，模块 7 把它看作死区。在这个负载下，要使非空队列的长度保持不变，仍需要非整数个副本的服务能力。

持续上升的负载是另一回事。到达率的变化相当于被控对象输入端的扰动。抑制这种扰动时，起决定作用的是控制器中的积分环节。如果到达率持续上升，每过一秒就增加每秒 $a=0.1$ 个请求，那么由队列误差的变换 $s\Lambda(s)/(s^2+\mu k_ps+\mu k_i)$ 和 $\Lambda=a/s^2$ 可得终值误差为 $a/(\mu k_i)=0.5$，仿真中的队列最终稳定在 20.5000。
```check
mu_, ki_, zeta_ = 10, Rational(2, 100), Rational(7, 10)
kpa_ = symbols('k_pa', positive=True)
Qn_, Nn_, Ln_ = symbols('Q_n N_n L_n')
sol_ = solve([s*Qn_ - (Ln_ - mu_*Nn_), Nn_ - (kpa_ + ki_/s)*Qn_], [Qn_, Nn_])
same(sol_[Qn_], s*Ln_/(s**2 + mu_*kpa_*s + mu_*ki_))
same(cancel(1 + mu_*(kpa_*s + ki_)/s**2), (s**2 + mu_*kpa_*s + mu_*ki_)/s**2)
wn_a_ = sqrt(mu_*ki_)
rounds(wn_a_, "0.4472")
same_set(solve(s**2 + mu_*ki_, s), [I*wn_a_, -I*wn_a_])
kp_a_ = 2*zeta_*wn_a_/mu_
rounds(kp_a_, "0.0626")
pa_ = solve(s**2 + mu_*kp_a_*s + mu_*ki_, s)
rounds(re(pa_[0]), "-0.3130")
rounds(Abs(im(pa_[0])), "0.3194")
same(Rational(90, 10), 9)
same(limit(s*sol_[Qn_].subs(kpa_, kp_a_).subs(Ln_, Rational(1, 10)/s**2), s, 0), Rational(1, 2))
same(Rational(1, 10)/(mu_*ki_), Rational(1, 2))
sgA_, wdA_ = zeta_*wn_a_, wn_a_*sqrt(1 - zeta_**2)
tpA_ = atan(wdA_/sgA_)/wdA_
rounds(20 + 30/wdA_*exp(-sgA_*tpA_)*sin(wdA_*tpA_), "50.76")
same(Rational(95, mu_), Rational(19, 2))
```
:::

## 软件中的 PID {#software}

软件中的控制器以固定的**采样周期** $h$ 运行：读取测量值，计算输出，写给执行器，等待下一个时钟节拍。库中的 `run_loop` 正是这样做的。积分变成累加和 $I\leftarrow I+k_ihe$，微分变成一个周期内的差分。输出从 $u_0$ 开始，即执行器在工作点（operating point）的值（6 个副本，或维持巡航车速所需的力），所以积分只保存修正量。下面是本系列的控制器 `loops.PID`，与代码示例运行的代码完全相同：

```python norun
@dataclass
class PID:
    """A discrete PID controller as it is implemented in software, with sample time h.

    u = kp e + I + D, where e = r - y. The integral is updated after the output is computed,
    I <- I + ki h e (forward Euler), and is frozen while the output saturates in the direction the error
    pushes it (clamping anti-windup), unless anti_windup is False. The derivative acts on the measurement,
    not the error, so a step in r gives no kick, and is filtered with time constant tf (0: unfiltered):
    D <- (tf D - kd (y - y_prev)) / (tf + h)."""
    kp: float
    ki: float = 0.0
    kd: float = 0.0
    h: float = 1.0
    umin: float = -math.inf
    umax: float = math.inf
    anti_windup: bool = True
    tf: float = 0.0
    u0: float = 0.0           # output when the error is zero and the integral empty (the operating point)
    i: float = field(default=0.0, init=False)
    d: float = field(default=0.0, init=False)
    y_prev: float | None = field(default=None, init=False)

    def reset(self):
        self.i, self.d, self.y_prev = 0.0, 0.0, None

    def update(self, r, y):
        e = r - y
        if self.kd and self.y_prev is not None:
            self.d = (self.tf * self.d - self.kd * (y - self.y_prev)) / (self.tf + self.h)
        self.y_prev = y
        u_free = self.u0 + self.kp * e + self.i + self.d
        u = min(max(u_free, self.umin), self.umax)
        pushing_out = (u_free > self.umax and e > 0) or (u_free < self.umin and e < 0)
        if not (self.anti_windup and pushing_out):
            self.i += self.ki * self.h * e
        return u
```

这段实现体现了五项设计选择。

1. **固定的周期。** $k_ihe$ 和 $k_d(y_k-y_{k-1})/h$ 这两项假定回路每 $h$ 秒运行一次。若实际采样间隔变长而仍沿用原周期，积分增量的绝对值会偏小，差分估计的导数绝对值会偏大；要保持周期固定，或者使用实测的时间间隔。
2. **何时更新积分。** `PID` 在算出输出之后才加上 $k_ihe$，所以第 $k$ 步的输出用到的是截至第 $k-1$ 步的误差；自动扩缩器的增量形式则包含当前误差。只要 $h$ 相对于回路的时间尺度很小，这个差别就无关紧要。自动扩缩器每秒采样一次，而 $\omega_n=0.447$ rad/s，这时差别就要紧了。只有积分时，增量形式的特征值的模为 1，`PID` 的为 1.0954，所以用 `PID` 时振荡每秒增长 9.5%；取 $k_p=0.0626$ 时，两者的模分别为 0.6115 和 0.7576。两种顺序恰好相差 $hk_i$ 的比例增益：比例增益为 $k_p$ 的增量形式就是比例增益为 $k_p+hk_i$ 的 `PID`（练习 4.3），所以把这个值传给 `PID` 就能复现它。采样更慢，代价更大。在这组增益下，只要 $h$ 超过 2.33 s，增量形式就不稳定：这时有一个特征值到达 $-1$，副本数在相邻采样之间来回跳变；Kubernetes 的自动扩缩器每 15 s 运行一次（见其 `pkg/controller/podautoscaler` 中的 `config/v1alpha1/defaults.go`）。模块 7 会精确地设计采样回路。
3. **饱和与积分饱和。** 每个执行器都有限幅：发动机的推力、副本数上限、CPU 的功耗预算。输出被截断期间，回路实际上是开环的，但普通的积分仍在不断累加误差。如果积累的积分量超过维持新目标所需的值，要达到平衡就需要相反符号的误差。对向上的阶跃而言，这就意味着超调。这就是**积分饱和**。**钳位**（clamping），也叫条件积分，是最简单的解决办法：当输出已饱和、而误差还在把它推向更深的饱和时，冻结积分。除非 `anti_windup=False`，`PID` 都会钳位。它的判断条件假定输出越大，测量值越高。对于作用方向相反的回路，例如副本数对队列，要把参考值和测量值取反（$r=-20$，$y=-q$），而不是把增益取反：增益为负时，钳位恰好在积分应当回退时冻结它，一个被限幅的自动扩缩器就会一直停在上限。另一种常用的办法是反算抗积分饱和法（back-calculation），它按输出被截断的量逐渐泄放积分。
4. **微分冲击。** 对误差求微分，会把参考值的阶跃变成一个脉冲；在离散时间中，就是输出在一个采样内出现 $k_d\Delta r/h$ 的尖峰。由于只要 $r$ 不变就有 $de/dt=-dy/dt$，作用于测量值的微分 $-k_d\,dy/dt$ 对扰动的响应与原来完全相同，而对参考值的阶跃不作反应。`PID` 就是这样做的。
5. **微分滤波器。** 各采样时刻互不相关、标准差为 $\sigma$ 的测量噪声（measurement noise）使差分 $(y_k-y_{k-1})/h$ 以标准差 $\sqrt2\,\sigma/h$ 波动。一阶滤波器 $k_ds/(T_fs+1)$ 把微分在高频处的增益限制在 $k_d/T_f$。用后向差分离散化后，它就是 `PID` 的更新式 $D\leftarrow\big(T_fD-k_d(y_k-y_{k-1})\big)/(T_f+h)$。
```check
hh_, mm_, kk_ = 1, 10, Rational(2, 100)
kpz_ = 2*Rational(7, 10)*sqrt(mm_*kk_)/mm_
Minc_ = lambda kq: Matrix([[1 - hh_*mm_*kq - hh_**2*mm_*kk_, -hh_*mm_], [hh_*kk_, 1]])
Mlib_ = lambda kq: Matrix([[1 - hh_*mm_*kq, -hh_*mm_], [hh_*kk_, 1]])
same([Abs(ev) for ev in Minc_(0).eigenvals()], [1, 1])
rounds(max(Abs(ev) for ev in Mlib_(0).eigenvals()), "1.0954")
rounds(sqrt(Rational(12, 10)) - 1, "0.095")
rounds(max(Abs(ev) for ev in Minc_(kpz_).eigenvals()), "0.6115")
rounds(max(Abs(ev) for ev in Mlib_(kpz_).eigenvals()), "0.7576")
same(Mlib_(kpz_ + hh_*kk_), Minc_(kpz_))
hl_ = symbols('h_l', positive=True)
Mh_ = lambda hv: Matrix([[1 - hv*mm_*kpz_ - hv**2*mm_*kk_, -hv*mm_], [hv*kk_, 1]])
hb_ = solve(Eq(1 + Mh_(hl_).trace() + Mh_(hl_).det(), 0), hl_)   # an eigenvalue at -1
same(len(hb_), 1)
rounds(hb_[0], "2.33")
holds(Mh_(hb_[0]).det() > -1)
holds(max(Abs(N(ev)) for ev in Mh_(2).eigenvals()) < 1)
holds(max(Abs(N(ev)) for ev in Mh_(Rational(24, 10)).eigenvals()) > 1)
Tf_, Df_, hs_, kds_, yk_, yp_ = symbols('T_f D_f h_s k_ds y_k y_p', positive=True)
Dn_ = symbols('D_n')
same(solve(Tf_*(Dn_ - Df_)/hs_ + Dn_ + kds_*(yk_ - yp_)/hs_, Dn_)[0], (Tf_*Df_ - kds_*(yk_ - yp_))/(Tf_ + hs_))
same(limit(kds_*s/(Tf_*s + 1), s, oo), kds_/Tf_)
```

::: example 定速巡航中的积分饱和
让 PI 定速巡航控制器（$k_p=780$，$k_i=300$，以 $h=0.1$ s 运行）把车速提高 5 m/s，而发动机最多只能增加 1,000 N。起初它要求 $780\times5=3{,}900$ N，只得到 1,000 N，尽管维持新车速只需要 $60\times5=300$ N。没有抗积分饱和（anti-windup）时，积分一直在增长，输出在限幅上停留 12.3 s，车速超调 55.26%，直到 23.30 s 后才稳定下来。使用钳位时，输出在 5.1 s 后离开限幅，超调量为 3.02%，车速在 12.60 s 后稳定下来。两种情况下，车速最终都比原来提高了 5 m/s：本例中积分饱和损害的是暂态性能，而不是稳态精度。
```check
same(780*5, 3900)
holds(3900 > 1000)
same(Rational(60*5, 1), 300)
holds(300 < 1000)
```
:::

::: example 微分冲击与噪声
取下一节中 Ziegler 和 Nichols 为 $P=1/(s+1)^3$ 整定的 PID：$k_p=4.8$，$k_i=2.646$，$k_d=2.177$，$h=0.01$ s。对 $r$ 的单位阶跃，若微分作用于误差，第一个输出在不滤波时为 $k_p+k_d/h=222.46$，取 $T_f=0.1$ s 滤波时为 $k_p+k_d/(T_f+h)=24.59$。若微分作用于测量值，第一个输出为 $k_p=4.80$。加入标准差为 0.01 的测量噪声：不滤波的控制器的输出在稳态时以标准差 3.100 波动，接近估计值 $\sqrt2\times2.177\times0.01/0.01=3.078$，是控制器稳态输出 1 的三倍。滤波器把它降到 0.249。
```check
Tu_k_ = 2*pi/sqrt(3)
kp_k_, ki_k_, kd_k_ = Rational(48, 10), Rational(48, 10)/(Tu_k_/2), Rational(48, 10)*Tu_k_/8
rounds(ki_k_, "2.646")
rounds(kd_k_, "2.177")
rounds(kp_k_ + kd_k_/Rational(1, 100), "222.46")
rounds(kp_k_ + kd_k_/(Rational(1, 10) + Rational(1, 100)), "24.59")
rounds(sqrt(2)*kd_k_, "3.078")
rounds(Rational(3100, 249), "12")
same(Rational(1, 1)/(0 + 1)**3, 1)
```
:::

::: widget name=pid
这个演示运行本节的 `PID`，取 $T_f=0.1$ s、$h=0.01$ s，在单位阶跃下运行 30 s。使用默认设置（一阶被控对象 $1/(5s+1)$，Kp = 2，Ki = 1）时，超调量为 11.54%，调节时间为 11.42 s。把 Ki 设为 0：30 s 时的绝对误差读数为 0.333，即第一节中 0 型回路的误差 $1/(1+L(0))=1/(1+2)$，响应永远停不到 1。把 Ki 恢复为 1，勾选“执行器限幅”，把“限幅 u_max”设为 1.5：开启抗积分饱和时，超调量为 5.35%，调节时间为 12.36 s；取消勾选“抗积分饱和”，超调量升到 23.92%，调节时间为 15.06 s。然后取消勾选限幅，选择积分器，它的行为就像队列。取 Kp = 2、Ki = 1 时，连续时间闭环多项式为 $s^2+2s+1$，在 $-1$ 处有二重极点，阻尼比恰好为 1，但连续时间响应仍然超调 13.53%，采样响应超调 13.67%。这是控制器的哪一部分造成的？它在 s 平面上位于哪里？最后勾选“15 秒时加负载扰动”，观察积分项如何把输出拉回来。
:::

## 整定规则 {#tuning}

配置极点需要模型。整定规则需要的更少：对被控对象做一次实验，或者从阶跃响应中读出一个粗略的模型。

**Ziegler 和 Nichols（1942）。** 关掉积分和微分，增大比例增益，直到回路持续等幅振荡，记下这时的增益，即**临界增益**（ultimate gain）$K_u$，以及振荡的周期，即**临界周期**（ultimate period）$T_u$。然后按他们的规则设定：

| 控制器 | $K$ | $T_i$ | $T_d$ |
|---|---|---|---|
| P | $0.5K_u$ | | |
| PI | $0.45K_u$ | $T_u/1.2$ | |
| PID | $0.6K_u$ | $T_u/2$ | $T_u/8$ |

他们追求的是振荡幅度每个周期缩小为四分之一的响应，即四分之一幅值衰减：快，但阻尼很小。这个实验要把回路推到失稳的边缘，很少有生产系统允许这样做。

**Skogestad 的 SIMC 规则（2003）。** 用带时滞（time delay）的一阶模型 $k\,e^{-\theta s}/(\tau_1s+1)$ 近似被控对象：增益 $k$，时间常数 $\tau_1$，时滞 $\theta$。对含多个惯性环节的被控对象，Skogestad 的**半规则**（half rule）把最大的时间常数保留为 $\tau_1$，把第二大的时间常数一半加到 $\tau_1$、另一半加到 $\theta$，再把所有更小的时间常数都加到 $\theta$。选定闭环时间常数 $\tau_c$（唯一的调节旋钮），然后设定
$$
\begin{aligned}
K&=\frac{1}{k}\,\frac{\tau_1}{\tau_c+\theta},\\
T_i&=\min\big(\tau_1,\ 4(\tau_c+\theta)\big).
\end{aligned}
$$
Skogestad 推荐取 $\tau_c=\theta$，既快速又保持鲁棒。对积分型被控对象 $k'e^{-\theta s}/s$，规则为 $K=1/\big(k'(\tau_c+\theta)\big)$ 和 $T_i=4(\tau_c+\theta)$。

::: example 两条规则用于三个惯性环节
取 $P=1/(s+1)^3$。[模块 3](module_03_ZH.html#routh) 的劳斯判据求得 $K_u=8$，闭环极点位于 $\pm j\sqrt3$，所以 $T_u=2\pi/\sqrt3=3.628$ s。Ziegler 和 Nichols 的 PI 为 $K=3.6$、$T_i=3.023$ s（$k_i=1.191$）；他们的 PID 为 $K=4.8$、$T_i=1.814$ s、$T_d=0.4534$ s（$k_i=2.646$，$k_d=2.177$）。半规则给出 $\tau_1=1+0.5=1.5$ 和 $\theta=0.5+1=1.5$，取 $\tau_c=\theta=1.5$ 的 SIMC 给出 $K=1.5/3=0.5$、$T_i=\min(1.5,12)=1.5$ s 的 PI（$k_i=0.3333$）。用 `PID` 以 $h=0.01$ s、$T_f=0.1$ s 仿真，单位阶跃响应为：

| 规则 | 超调量 | 上升时间 | 调节时间 |
|---|---|---|---|
| ZN PI | 56.60% | 1.05 s | 30.92 s |
| ZN PID | 52.91% | 0.93 s | 9.48 s |
| SIMC PI | 5.56% | 3.80 s | 10.97 s |

Ziegler 和 Nichols 的比例增益分别是 SIMC 的 7.2 倍和 9.6 倍。他们的回路上升速度约为 SIMC 的四倍，超调量超过一半，其中 PI 振荡持续得最久。SIMC 的 PI 上升较慢，调节时间为 10.97 s，超调量为 5.56%。
```check
Ku_ = 8
Tu_ = 2*pi/sqrt(3)
rounds(Tu_, "3.628")
same(Rational(45, 100)*Ku_, Rational(36, 10))
rounds(Tu_/Rational(12, 10), "3.023")
rounds(Rational(36, 10)/(Tu_/Rational(12, 10)), "1.191")
same(Rational(6, 10)*Ku_, Rational(48, 10))
rounds(Tu_/2, "1.814")
rounds(Tu_/8, "0.4534")
tau1_, th_s_ = 1 + Rational(1, 2), Rational(1, 2) + 1
same([tau1_, th_s_], [Rational(3, 2), Rational(3, 2)])
Ks_ = tau1_/(th_s_ + th_s_)
Tis_ = Min(tau1_, 4*(th_s_ + th_s_))
same([Ks_, Tis_], [Rational(1, 2), Rational(3, 2)])
rounds(Ks_/Tis_, "0.3333")
same([Rational(36, 10)/Ks_, Rational(48, 10)/Ks_], [Rational(72, 10), Rational(96, 10)])
holds(Rational(35, 10) < Rational(380, 105) < Rational(45, 10) and Rational(35, 10) < Rational(380, 93) < Rational(45, 10))
```
:::

同一条规则也适用于演示中带 1 s 时滞的一阶被控对象 $e^{-s}/(5s+1)$，而且模型是精确的：$k=1$，$\tau_1=5$，$\theta=1$。取 $\tau_c=1$ 的 SIMC 给出 $K=5/2=2.5$ 和 $T_i=\min(5,8)=5$ s，所以 Kp = 2.5，Ki = 0.5。重置演示，选择带时滞的一阶被控对象，再输入这两个增益。超调量从默认设置下的 35.05% 降到 4.21%，调节时间从 14.50 s 缩短到 6.10 s。按规则得到初始参数后，还需检验回路的性能。模块 6 测量它们留下的裕度，模块 12 先用数据拟合模型再整定。
```check
same(Rational(5, 1)/(1 + 1), Rational(5, 2))
same(Min(5, 4*(1 + 1)), 5)
same(Rational(5, 2)/5, Rational(1, 2))
```

::: compute PID 控制，逐项检验
第一个代码块从项目的 `loops.py` 复制而来：`as_ss` 和 `c2d_zoh`，阶跃指标函数 `step_metrics` 和 `second_order`，传递函数辅助函数 `tf_series`、`tf_feedback`、`poles` 和 `dcgain`，控制器 `PID` 及 `LinearPlant` 和 `run_loop`，以及被控对象 `cruise`。本课新增的有：`companion`，传递函数的一种状态空间形式，用于仿真 $1/(s+1)^3$ 和演示中的被控对象；`DelayedPlant`，把被控对象的输入延迟整数个采样；`autoscaler`，即模块 1 的采样队列加上增量形式的 PI 控制器；`pid_widget`，即 `pid` 演示的仿真，返回它的读数；以及 `fmt_roots`。第二个代码块打印：(1) 定速巡航控制器：比例控制器的误差，以及用三种方法（特征多项式的根、闭环状态矩阵的特征值、python-control）求出的 PI 极点，还有它的零点、超调量和稳态误差；(2) 自动扩缩器的极点，两种积分更新方式下采样系统特征值的模，以及有无比例项、负载上升和副本数取整时的仿真；(3) 有无钳位时的积分饱和。第三个代码块打印：(4) 先把友矩阵形式与 python-control 对照检验，再把各条整定规则用于 $1/(s+1)^3$；(5) 微分冲击与噪声；(6) 本课引用的演示运行结果。它不打印计时，运行约需 3 秒。
```python
import math
from dataclasses import dataclass, field

import numpy as np
import scipy.linalg as sla
import control as ct


# ---- from loops.py: state space, step metrics, transfer functions, the PID controller, plants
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


def second_order(zeta, wn):
    """Closed forms for wn^2 / (s^2 + 2 zeta wn s + wn^2) with 0 < zeta < 1: overshoot (percent), peak time,
    damped frequency, and the usual 2% settling estimate 4/(zeta wn)."""
    wd = wn * math.sqrt(1 - zeta ** 2)
    return {"overshoot": 100 * math.exp(-math.pi * zeta / math.sqrt(1 - zeta ** 2)),
            "peak_time": math.pi / wd, "wd": wd, "settling_estimate": 4 / (zeta * wn)}


def tf_series(n1, d1, n2, d2):
    """G1 G2."""
    return np.polymul(n1, n2), np.polymul(d1, d2)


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


@dataclass
class PID:
    """A discrete PID controller as it is implemented in software, with sample time h.

    u = kp e + I + D, where e = r - y. The integral is updated after the output is computed,
    I <- I + ki h e (forward Euler), and is frozen while the output saturates in the direction the error
    pushes it (clamping anti-windup), unless anti_windup is False. The derivative acts on the measurement,
    not the error, so a step in r gives no kick, and is filtered with time constant tf (0: unfiltered):
    D <- (tf D - kd (y - y_prev)) / (tf + h)."""
    kp: float
    ki: float = 0.0
    kd: float = 0.0
    h: float = 1.0
    umin: float = -math.inf
    umax: float = math.inf
    anti_windup: bool = True
    tf: float = 0.0
    u0: float = 0.0           # output when the error is zero and the integral empty (the operating point)
    i: float = field(default=0.0, init=False)
    d: float = field(default=0.0, init=False)
    y_prev: float | None = field(default=None, init=False)

    def reset(self):
        self.i, self.d, self.y_prev = 0.0, 0.0, None

    def update(self, r, y):
        e = r - y
        if self.kd and self.y_prev is not None:
            self.d = (self.tf * self.d - self.kd * (y - self.y_prev)) / (self.tf + self.h)
        self.y_prev = y
        u_free = self.u0 + self.kp * e + self.i + self.d
        u = min(max(u_free, self.umin), self.umax)
        pushing_out = (u_free > self.umax and e > 0) or (u_free < self.umin and e < 0)
        if not (self.anti_windup and pushing_out):
            self.i += self.ki * self.h * e
        return u


class LinearPlant:
    """A continuous linear plant advanced exactly over one sampling period with the input held (ZOH).
    E is the matrix through which a disturbance d enters (default: same as B)."""

    def __init__(self, A, B, C, h, x0=None, E=None):
        self.A, self.B, self.C, _ = as_ss(A, B, C)
        self.E = self.B if E is None else np.asarray(E, dtype=float).reshape(self.A.shape[0], -1)
        n, m = self.B.shape
        BE = np.hstack([self.B, self.E])
        self.Ad, BEd = c2d_zoh(self.A, BE, h)
        self.Bd, self.Ed = BEd[:, :m], BEd[:, m:]
        self.h = h
        self.x = np.zeros(n) if x0 is None else np.asarray(x0, dtype=float)

    def output(self):
        return float((self.C @ self.x)[0])

    def advance(self, u, d=0.0):
        self.x = self.Ad @ self.x + self.Bd @ np.atleast_1d(u) + self.Ed @ np.atleast_1d(d)
        return self.output()


def run_loop(plant, controller, r, d=None, steps=None):
    """Close the loop: at each sample read y, compute u = controller.update(r[k], y), advance the plant.
    r and d are sequences (or scalars); returns arrays y (before each update) and u."""
    if steps is None:
        steps = len(r)               # r must then be a sequence; pass steps for a constant reference
    r = np.broadcast_to(np.asarray(r, dtype=float), (steps,))
    d = np.zeros(steps) if d is None else np.broadcast_to(np.asarray(d, dtype=float), (steps,))
    ys, us = np.empty(steps), np.empty(steps)
    for k in range(steps):
        ys[k] = plant.output()
        us[k] = controller.update(r[k], ys[k])
        plant.advance(us[k], d[k])
    return ys, us


def cruise(m=1200.0, b=60.0):
    """Car speed with drag linearised about cruising speed: m dv/dt = u - b v + d (force u in newtons,
    speed v in m/s). Illustrative values: time constant m/b = 20 s. Returns A, B, C."""
    return np.array([[-b / m]]), np.array([[1 / m]]), np.array([[1.0]])


# ---- new in this lesson
def companion(num, den):
    """A state-space form (controllable canonical form) of num(s)/den(s), with deg num < deg den: A, B, C."""
    den = np.asarray(den, dtype=float)
    num = np.asarray(num, dtype=float) / den[0]
    a = den[1:] / den[0]
    n = len(a)
    A = np.zeros((n, n))
    A[0, :] = -a
    A[1:, :-1] = np.eye(n - 1)
    C = np.zeros((1, n))
    C[0, n - len(num):] = num
    return A, np.eye(n, 1), C


class DelayedPlant:
    """A plant whose input reaches it n samples late: a buffer of n inputs, as the pid widget delays its input."""

    def __init__(self, plant, n):
        self.plant, self.buffer = plant, [0.0] * n

    def output(self):
        return self.plant.output()

    def advance(self, u, d=0.0):
        self.buffer.append(u)
        return self.plant.advance(self.buffer.pop(0), d)


def autoscaler(kp, ki, lam, mu=10.0, target=20.0, n0=6.0, q0=20.0, h=1.0, floor=True, whole=False):
    """Module 1's fluid queue, q <- max(0, q + h (lam - mu n)), with a PI autoscaler in incremental form,
    n <- n + kp (e - e_prev) + ki h e, e = q - target, updated from each measured queue before the queue
    moves on. Replicas are real numbers, unless whole=True: then the nearest whole number of them serves.
    Returns per-second arrays: queue, replicas (as the controller sets them)."""
    q, n, e_prev = q0, n0, q0 - target
    Q, N = np.empty(len(lam)), np.empty(len(lam))
    for k, lam_k in enumerate(lam):
        e = q - target
        n += kp * (e - e_prev) + ki * h * e
        e_prev = e
        Q[k], N[k] = q, n
        q = q + h * (lam_k - mu * (round(n) if whole else n))
        if floor:
            q = max(0.0, q)
    return Q, N


def pid_widget(plant="first", kp=2.0, ki=1.0, kd=0.0, umax=None, anti_windup=True, disturbance=False):
    """The pid widget's run: h = 0.01 s, 0 to 30 s, r = 1, the PID above with tf = 0.1 s, the plant advanced
    exactly (ZOH), a delay of 100 samples on the plant's input, d = -0.5 at the input from 15 s. Returns its
    readouts."""
    h, steps = 0.01, 3001
    models = {"first": ([1.0], [5.0, 1.0]), "second": ([1.0], [1.0, 0.4, 1.0]),
              "delay": ([1.0], [5.0, 1.0]), "integrator": ([1.0], [1.0, 0.0])}
    p = LinearPlant(*companion(*models[plant]), h)
    if plant == "delay":
        p = DelayedPlant(p, 100)
    lim = math.inf if umax is None else umax
    pid = PID(kp=kp, ki=ki, kd=kd, h=h, tf=0.1, umin=-lim, umax=lim, anti_windup=anti_windup)
    t = np.arange(steps) * h
    d = np.where(t >= 15, -0.5, 0.0) if disturbance else None
    y, u = run_loop(p, pid, np.ones(steps), d)
    m = step_metrics(t, y, yss=1.0)
    return {"overshoot": m["overshoot"], "rise": m["rise"], "settling": m["settling"], "final_error": abs(1 - y[-1]),
            "peak_u": np.abs(u).max(), "iae": h * np.abs(1 - y).sum()}


def fmt_roots(r):
    """Roots as text, a complex pair as a +/- bj."""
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
print("1. Cruise control (m = 1,200 kg, b = 60 N s/m): P against PI")
m_car, b_car = 1200.0, 60.0
num_cl, den_cl = tf_feedback([540.0], [m_car, b_car])
print(f"   P, kp = 540: closed-loop pole {fmt_roots(poles(den_cl))}, "
      f"steady-state error 1 - T(0) = {1 - dcgain(num_cl, den_cl):.4f}")
zeta, wn = 0.7, 0.5
kp, ki = 2 * zeta * wn * m_car - b_car, wn**2 * m_car
num_l, den_l = tf_series([kp, ki], [1.0, 0.0], [1.0], [m_car, b_car])
num_cl, den_cl = tf_feedback(num_l, den_l)
A_cl = np.array([[-(b_car + kp) / m_car, -ki / m_car], [1.0, 0.0]])        # state (speed, integral of y - r)
T_ct = ct.feedback(ct.tf([kp, ki], [1, 0]) * ct.tf([1], [m_car, b_car]))
eig_ok = np.allclose(poles(den_cl), poles(np.poly(np.linalg.eigvals(A_cl))))
ct_ok = np.allclose(poles(den_cl), poles(np.poly(ct.poles(T_ct))))
print(f"   PI for zeta = {zeta}, wn = {wn}: kp = {kp:.0f}, ki = {ki:.0f}")
print(f"      closed-loop poles, roots of {den_cl[0]:.0f} s^2 + {den_cl[1]:.0f} s + {den_cl[2]:.0f}: "
      f"{fmt_roots(poles(den_cl))}")
print(f"      eigenvalues of the closed loop's state matrix agree: {eig_ok}; python-control's feedback agrees: {ct_ok}")
print(f"   zero of T at -ki/kp = {-ki / kp:.4f}; T(0) = {dcgain(num_cl, den_cl):.4f}")
t = np.arange(4001) * 0.01
_, y_ct = ct.step_response(T_ct, t)
plant = LinearPlant(*cruise(), h=0.01)
y_pid, _ = run_loop(plant, PID(kp=kp, ki=ki, h=0.01), np.ones(len(t)))
m_ct, m_pid, so = step_metrics(t, y_ct, yss=1.0), step_metrics(t, y_pid, yss=1.0), second_order(zeta, wn)
print(f"   unit step: overshoot {m_ct['overshoot']:.2f}% (python-control), "
      f"{m_pid['overshoot']:.2f}% (the discrete PID, h = 0.01 s)")
print(f"      the second-order formula, without the zero: {so['overshoot']:.2f}%")
print(f"      settling {m_ct['settling']:.2f} s; error at 40 s {abs(1 - y_ct[-1]):.1e} (python-control), "
      f"{abs(1 - y_pid[-1]):.1e} (PID)")

print("2. The autoscaler: q' = lam - mu n, mu = 10, target queue 20, arrivals 60 -> 90 at t = 0")
mu, ki = 10.0, 0.02
wn = math.sqrt(mu * ki)
kp = 2 * 0.7 * wn / mu
print(f"   wn = sqrt(mu ki) = {wn:.4f} rad/s (period {2 * math.pi / wn:.2f} s); kp = 2 zeta wn / mu = {kp:.4f}")
for k_p in (0.0, kp):
    den_cl = [1.0, mu * k_p, mu * ki]
    L_ct = ct.tf([mu * k_p, mu * ki], [1, 0, 0])
    print(f"   kp = {k_p:.4f}: s^2 + {mu * k_p:.4f} s + {mu * ki:.1f}, poles {fmt_roots(poles(den_cl))}; "
          f"python-control {fmt_roots(poles(np.poly(ct.poles(ct.feedback(L_ct)))))}")
print("   sampled every h = 1 s, state (queue error, integral), eigenvalue moduli:")
h = 1.0
for k_p in (0.0, kp):
    M_inc = np.array([[1 - h * mu * k_p - h * h * mu * ki, -h * mu], [h * ki, 1.0]])   # integral has this error
    M_lib = np.array([[1 - h * mu * k_p, -h * mu], [h * ki, 1.0]])                     # integral after the output
    print(f"      kp = {k_p:.4f}: incremental form {np.abs(np.linalg.eigvals(M_inc)).max():.4f}; "
          f"integral after the output (loops.PID) {np.abs(np.linalg.eigvals(M_lib)).max():.4f}")
lam = np.full(400, 90.0)
for k_p, floor in ((0.0, False), (0.0, True), (kp, True)):
    Q, N = autoscaler(k_p, ki, lam, floor=floor)
    label = "queue floored at 0" if floor else "linear (no floor)"
    print(f"   kp = {k_p:.4f}, {label:18s}: last 100 s queue {Q[-100:].min():6.2f} to {Q[-100:].max():6.2f}, "
          f"replicas {N[-100:].min():.3f} to {N[-100:].max():.3f}")
Q, N = autoscaler(kp, ki, lam)
k_out = np.nonzero(np.abs(Q - 20) > 1)[0][-1] + 1
print(f"   PI: queue peaks at {Q.max():.2f} at t = {Q.argmax()} s, lowest afterwards {Q[Q.argmax():].min():.2f}, "
      f"within 1 of 20 from t = {k_out} s")
print(f"      replicas peak {N.max():.3f}; at 400 s: replicas {N[-1]:.4f}, queue {Q[-1]:.4f}")
Q, N = autoscaler(kp, ki, 90.0 + 0.1 * np.arange(600))
print(f"   arrivals rising 0.1/s per second: queue at 600 s {Q[-1]:.4f}; theorem 20 + a/(mu ki) = "
      f"{20 + 0.1 / (mu * ki):.4f}")
Q, N = autoscaler(kp, ki, np.full(400, 95.0), whole=True)
served = np.round(N[-200:])
print(f"   whole replicas, arrivals 95/s: last 200 s replicas {served.min():.0f} to {served.max():.0f}, "
      f"{int(np.sum(np.diff(served) != 0))} changes; queue {Q[-200:].min():.2f} to {Q[-200:].max():.2f}")

print("3. Windup: cruise control, PI (kp = 780, ki = 300), a 5 m/s step, extra force limited to +/-1,000 N, h = 0.1 s")
t = np.arange(600) * 0.1
for aw in (False, True):
    pid = PID(kp=780.0, ki=300.0, h=0.1, umin=-1000.0, umax=1000.0, anti_windup=aw)
    plant = LinearPlant(*cruise(), h=0.1)
    ys, us = run_loop(plant, pid, np.full(len(t), 5.0))
    m = step_metrics(t, ys, yss=5.0)
    label = "clamping" if aw else "no anti-windup"
    print(f"   {label:14s}: overshoot {m['overshoot']:5.2f}%, settling {m['settling']:5.2f} s, "
          f"time at the limit {0.1 * np.sum(np.abs(us) >= 1000.0):4.1f} s, speed at 60 s {ys[-1]:.4f}")
```
```output
1. Cruise control (m = 1,200 kg, b = 60 N s/m): P against PI
   P, kp = 540: closed-loop pole -0.5000, steady-state error 1 - T(0) = 0.1000
   PI for zeta = 0.7, wn = 0.5: kp = 780, ki = 300
      closed-loop poles, roots of 1200 s^2 + 840 s + 300: -0.3500 ± 0.3571j
      eigenvalues of the closed loop's state matrix agree: True; python-control's feedback agrees: True
   zero of T at -ki/kp = -0.3846; T(0) = 1.0000
   unit step: overshoot 18.19% (python-control), 18.30% (the discrete PID, h = 0.01 s)
      the second-order formula, without the zero: 4.60%
      settling 9.84 s; error at 40 s 8.1e-07 (python-control), 8.5e-07 (PID)
2. The autoscaler: q' = lam - mu n, mu = 10, target queue 20, arrivals 60 -> 90 at t = 0
   wn = sqrt(mu ki) = 0.4472 rad/s (period 14.05 s); kp = 2 zeta wn / mu = 0.0626
   kp = 0.0000: s^2 + 0.0000 s + 0.2, poles 0.0000 ± 0.4472j; python-control 0.0000 ± 0.4472j
   kp = 0.0626: s^2 + 0.6261 s + 0.2, poles -0.3130 ± 0.3194j; python-control -0.3130 ± 0.3194j
   sampled every h = 1 s, state (queue error, integral), eigenvalue moduli:
      kp = 0.0000: incremental form 1.0000; integral after the output (loops.PID) 1.0954
      kp = 0.0626: incremental form 0.6115; integral after the output (loops.PID) 0.7576
   kp = 0.0000, linear (no floor) : last 100 s queue -48.82 to  88.81, replicas 5.922 to 12.077
   kp = 0.0000, queue floored at 0: last 100 s queue   0.02 to  39.99, replicas 8.106 to 9.893
   kp = 0.0626, queue floored at 0: last 100 s queue  20.00 to  20.00, replicas 9.000 to 9.000
   PI: queue peaks at 55.22 at t = 2 s, lowest afterwards 19.85, within 1 of 20 from t = 10 s
      replicas peak 9.793; at 400 s: replicas 9.0000, queue 20.0000
   arrivals rising 0.1/s per second: queue at 600 s 20.5000; theorem 20 + a/(mu ki) = 20.5000
   whole replicas, arrivals 95/s: last 200 s replicas 9 to 10, 100 changes; queue 15.00 to 25.00
3. Windup: cruise control, PI (kp = 780, ki = 300), a 5 m/s step, extra force limited to +/-1,000 N, h = 0.1 s
   no anti-windup: overshoot 55.26%, settling 23.30 s, time at the limit 12.3 s, speed at 60 s 5.0000
   clamping      : overshoot  3.02%, settling 12.60 s, time at the limit  5.1 s, speed at 60 s 5.0000
```
```python
print("4. Tuning P = 1/(s + 1)^3: Ziegler and Nichols from the ultimate gain, SIMC from a first-order-plus-delay model")
num3, den3 = [1.0], [1.0, 3.0, 3.0, 1.0]
A3, B3, C3 = companion(num3, den3)
t = np.arange(4001) * 0.01
_, y_ct = ct.step_response(ct.tf(num3, den3), t)
plant = LinearPlant(A3, B3, C3, 0.01)
y_own = np.array([plant.output() if k == 0 else plant.advance(1.0) for k in range(len(t))])
print(f"   companion form against python-control, open-loop step: largest difference {np.abs(y_own - y_ct).max():.1e}")
Ku = 8.0                                                    # Module 3's Routh test: stable for K < 8
r = poles(tf_feedback([Ku], den3)[1])
wu = r[-1].imag
Tu = 2 * math.pi / wu
print(f"   at K = Ku = 8 the closed-loop poles are {fmt_roots(r)}: Tu = 2 pi/{wu:.4f} = {Tu:.4f} s")
rules = {"ZN PI": (0.45 * Ku, Tu / 1.2, 0.0), "ZN PID": (0.6 * Ku, Tu / 2, Tu / 8)}
theta, tau1 = 0.5 + 1.0, 1.0 + 0.5            # half rule: half of the second lag to each, the third lag to theta
tauc = theta
rules["SIMC PI"] = (tau1 / (tauc + theta), min(tau1, 4 * (tauc + theta)), 0.0)
for name, (K, Ti, Td) in rules.items():
    pid = PID(kp=K, ki=K / Ti, kd=K * Td, h=0.01, tf=0.1)
    plant = LinearPlant(A3, B3, C3, 0.01)
    ys, us = run_loop(plant, pid, np.ones(len(t)))
    m = step_metrics(t, ys, yss=1.0)
    print(f"   {name:7s}: K = {K:.4f}, Ti = {Ti:.4f} s, Td = {Td:.4f} s, "
          f"so kp {K:.4f}, ki {K / Ti:.4f}, kd {K * Td:.4f}")
    print(f"            overshoot {m['overshoot']:5.2f}%, rise {m['rise']:.2f} s, settling {m['settling']:5.2f} s, "
          f"peak |u| {np.abs(us).max():.2f}")

print("5. Derivative kick and noise: the ZN PID above, a unit step in r at t = 0, h = 0.01 s")
K, Ti, Td = rules["ZN PID"]
kp, ki, kd = K, K / Ti, K * Td
for tf in (0.0, 0.1):
    first = PID(kp=kp, ki=ki, kd=kd, h=0.01, tf=tf).update(1.0, 0.0)
    print(f"   tf = {tf}: first output, derivative on the error kp + kd/(tf + h) = {kp + kd / (tf + 0.01):.2f}; "
          f"on the measurement {first:.2f}")
rng = np.random.default_rng(0)
noise = 0.01 * rng.standard_normal(len(t))
for tf in (0.0, 0.1):
    pid = PID(kp=kp, ki=ki, kd=kd, h=0.01, tf=tf)
    plant = LinearPlant(A3, B3, C3, 0.01)
    us = np.empty(len(t))
    for k in range(len(t)):
        us[k] = pid.update(1.0, plant.output() + noise[k])  # the controller sees a noisy measurement
        plant.advance(us[k])
    print(f"   noise of std 0.01 on y, tf = {tf}: std of u over 20-40 s {us[2000:].std():.3f}")
print(f"   unfiltered estimate sqrt(2) kd 0.01/h = {math.sqrt(2) * kd * 0.01 / 0.01:.3f}")

print("6. The pid widget's runs (h = 0.01 s, 0-30 s, r = 1, tf = 0.1 s)")
runs = {"first order, Kp 2, Ki 1": pid_widget(),
        "first order, Ki 0": pid_widget(ki=0.0),
        "first order, umax 1.5": pid_widget(umax=1.5),
        "  the same, anti-windup off": pid_widget(umax=1.5, anti_windup=False),
        "integrator, Kp 2, Ki 1": pid_widget("integrator"),
        "delay, Kp 2, Ki 1": pid_widget("delay"),
        "delay, Kp 2.5, Ki 0.5 (SIMC)": pid_widget("delay", kp=2.5, ki=0.5)}
for name, w in runs.items():
    settled = f"{w['settling']:5.2f} s" if w["settling"] < 30 else "not settled"
    print(f"   {name:29s} overshoot {w['overshoot']:5.2f}%, settling {settled}, final error {w['final_error']:.4f}, "
          f"peak |u| {w['peak_u']:.2f}, IAE {w['iae']:.3f}")
print(f"   integrator, Kp 2, Ki 1: closed-loop poles {fmt_roots(poles([1.0, 2.0, 1.0]))}, zero {-1.0 / 2.0}")
print(f"      in continuous time the overshoot is exp(-2) = {100 * math.exp(-2):.2f}%")
```
```output
4. Tuning P = 1/(s + 1)^3: Ziegler and Nichols from the ultimate gain, SIMC from a first-order-plus-delay model
   companion form against python-control, open-loop step: largest difference 1.4e-15
   at K = Ku = 8 the closed-loop poles are -3.0000, 0.0000 ± 1.7321j: Tu = 2 pi/1.7321 = 3.6276 s
   ZN PI  : K = 3.6000, Ti = 3.0230 s, Td = 0.0000 s, so kp 3.6000, ki 1.1909, kd 0.0000
            overshoot 56.60%, rise 1.05 s, settling 30.92 s, peak |u| 3.99
   ZN PID : K = 4.8000, Ti = 1.8138 s, Td = 0.4534 s, so kp 4.8000, ki 2.6464, kd 2.1766
            overshoot 52.91%, rise 0.93 s, settling  9.48 s, peak |u| 5.30
   SIMC PI: K = 0.5000, Ti = 1.5000 s, Td = 0.0000 s, so kp 0.5000, ki 0.3333, kd 0.0000
            overshoot  5.56%, rise 3.80 s, settling 10.97 s, peak |u| 1.12
5. Derivative kick and noise: the ZN PID above, a unit step in r at t = 0, h = 0.01 s
   tf = 0.0: first output, derivative on the error kp + kd/(tf + h) = 222.46; on the measurement 4.80
   tf = 0.1: first output, derivative on the error kp + kd/(tf + h) = 24.59; on the measurement 4.80
   noise of std 0.01 on y, tf = 0.0: std of u over 20-40 s 3.100
   noise of std 0.01 on y, tf = 0.1: std of u over 20-40 s 0.249
   unfiltered estimate sqrt(2) kd 0.01/h = 3.078
6. The pid widget's runs (h = 0.01 s, 0-30 s, r = 1, tf = 0.1 s)
   first order, Kp 2, Ki 1       overshoot 11.54%, settling 11.42 s, final error 0.0001, peak |u| 2.07, IAE 2.165
   first order, Ki 0             overshoot  0.00%, settling not settled, final error 0.3333, peak |u| 2.00, IAE 11.116
   first order, umax 1.5         overshoot  5.35%, settling 12.36 s, final error 0.0001, peak |u| 1.50, IAE 2.579
     the same, anti-windup off   overshoot 23.92%, settling 15.06 s, final error 0.0006, peak |u| 1.50, IAE 3.658
   integrator, Kp 2, Ki 1        overshoot 13.67%, settling  5.38 s, final error 0.0000, peak |u| 2.00, IAE 0.739
   delay, Kp 2, Ki 1             overshoot 35.05%, settling 14.50 s, final error 0.0004, peak |u| 3.03, IAE 3.693
   delay, Kp 2.5, Ki 0.5 (SIMC)  overshoot  4.21%, settling  6.10 s, final error 0.0000, peak |u| 3.00, IAE 2.177
   integrator, Kp 2, Ki 1: closed-loop poles -1.0000, -1.0000, zero -0.5
      in continuous time the overshoot is exp(-2) = 13.53%
```
:::

定速巡航控制器的闭环极点用三种方法算出的结果一致。自动扩缩器的闭环特征根与 python-control 给出的极点也一致，而且两者都消除了稳态误差：定速巡航控制器的误差在 40 s 后低于 $10^{-6}$，自动扩缩器则精确地停在 9 个副本、队列 20。没有比例项时，采样自动扩缩器的特征值的模恰好为 1，即模块 1 中永不消失的摆动；有比例项时为 0.6115；`PID` 更新积分的方式会把无阻尼振荡变成增长的振荡。钳位把定速巡航控制器的超调量从 55.26% 降到 3.02%。作用于测量值的微分消除了冲击，滤波器把输出中的噪声降为原来的 1/12。在本例比较的几条整定规则中，SIMC 的超调量最小，代价是上升较慢。

## 本站相关内容 {#elsewhere}

[AI 系统，模块 3](../ai-systems/module_03_ZH.html#queues) 讨论生产者、消费者以及它们之间的队列，也就是本课自动扩缩器的被控对象；[AI 系列模块 10](../ai/module_10_ZH.html#s12) 给出了 Little 定律，按照它，以每秒 90 个请求的速率处理 20 个请求的积压，意味着大约 $20/90=0.22$ s 的等待。[微积分，模块 13](../calculus/module_13_ZH.html#euler) 介绍欧拉方法，离散积分 $I\leftarrow I+k_ihe$ 就是欧拉方法。在本系列中，模块 1 提出了自动扩缩器的谜题；[模块 3](module_03_ZH.html#routh) 用劳斯判据求出了临界增益，并讲解了零点和终值定理；模块 5 和 6 测量这些设计的裕度；模块 7 把连续时间设计精确地转化为采样设计；模块 12 针对副本启动缓慢、监控指标有延迟的情况设计自动扩缩器，并与 Kubernetes 的规则作比较。
```check
rounds(Rational(20, 90), "0.22")
```

## 练习 {#exercises}

:::: exercise 比例增益要多大？ {#ex-4-1} ★
汽车 $P=1/(1200s+60)$ 使用比例控制器。(a) 要让设定车速阶跃后的稳态误差为 1%，$k_p$ 应取多少？(b) 在 2 m/s 阶跃的瞬间，它要求多大的力？这个力会给 1,200 kg 的汽车多大的加速度？它追求的闭环时间常数是多少？(c) 第一个例题中的 PI 控制器在那一瞬间要求多大的力，留下多大的误差？
::: solution
(a) 误差为 $S(0)=1/(1+k_p/60)$，所以 $1+k_p/60=100$，$k_p=5{,}940$ N/(m/s)。

(b) $5{,}940\times2=11{,}880$ N，加速度为 $11{,}880/1{,}200=9.9$ m/s²，约为 1 g，所需推力远超积分饱和示例中额外推力的 1,000 N 上限；执行器会饱和。闭环极点为 $-(60+5{,}940)/1{,}200=-5$，时间常数为 0.2 s。

(c) 起初为 $780\times2=1{,}560$ N，而且没有稳态误差：积分作用不需要高增益就能消除误差。
```check
kp1_ = symbols('k_p1', positive=True)
same(solve(Eq(1/(1 + kp1_/60), Rational(1, 100)), kp1_), [5940])
same(5940*2, 11880)
same(Rational(11880, 1200), Rational(99, 10))
same(-Rational(60 + 5940, 1200), -5)
same(Rational(1, 5), Rational(2, 10))
same(780*2, 1560)
Tpi_ = cancel(((780 + 300/s)/(1200*s + 60))/(1 + (780 + 300/s)/(1200*s + 60)))
same(1 - Tpi_.subs(s, 0), 0)
```
:::
::::

:::: exercise 把 SIMC 用于队列 {#ex-4-2} ★★
队列 $q'=\lambda-\mu n$ 是积分型被控对象：按自动扩缩器误差的符号，$k'=\mu=10$，$\theta=0$。(a) 证明无论 $\tau_c$ 取何值，SIMC 的 PI 都把两个闭环极点放在 $-1/(2\tau_c)$，阻尼比恰好为 1。(b) 选择 $\tau_c$，使 $k_i=0.02$，与模块 1 相同。得到的 $k_p$ 是多少？(c) 到达率突然增加 30 个请求/秒时，求连续模型中队列的峰值，并与 $\zeta=0.7$ 的设计比较。
::: solution
(a) $K=1/(\mu\tau_c)$，$T_i=4\tau_c$，所以 $\mu k_p=1/\tau_c$，$\mu k_i=\mu K/T_i=1/(4\tau_c^2)$。闭环多项式为 $s^2+s/\tau_c+1/(4\tau_c^2)=\big(s+1/(2\tau_c)\big)^2$。

(b) 由 $1/(4\mu\tau_c^2)=0.02$ 得 $\tau_c^2=1.25$，$\tau_c=1.118$ s，$k_p=1/(10\times1.118)=0.0894$，大于 $\zeta=0.7$ 时的 0.0626。二重极点位于 $-0.4472$：$\omega_n=\sqrt{\mu k_i}$ 不变，只有阻尼不同。

(c) 队列误差的变换为 $30/(s+0.4472)^2$，所以 $q-20=30\,t\,e^{-0.4472t}$，它在 $t=1/0.4472=2.236$ s 时达到峰值 $30\times2.236/e=24.68$：队列为 44.68，而且不会降到 20 以下。取 $\zeta=0.7$ 时，$q-20=(30/\omega_d)\,e^{-\sigma t}\sin\omega_dt$，其中 $\sigma=0.3130$，$\omega_d=0.3194$；它在 $t=\arctan(\omega_d/\sigma)/\omega_d=2.490$ s 时达到峰值，比目标值高 30.76，随后降到比目标值低 1.415。临界阻尼的整定用更大的比例增益把队列压得更低。
```check
tc_, muq_ = symbols('tau_c mu_q', positive=True)
Kq_, Tiq_ = 1/(muq_*tc_), 4*tc_
same(expand(s**2 + muq_*Kq_*s + muq_*Kq_/Tiq_), expand((s + 1/(2*tc_))**2))
tcv_ = solve(Eq(1/(4*10*tc_**2), Rational(2, 100)), tc_)[0]
same(tcv_**2, Rational(5, 4))
rounds(tcv_, "1.118")
rounds(1/(10*tcv_), "0.0894")
rounds(-1/(2*tcv_), "-0.4472")
same(1/(2*tcv_), sqrt(10*Rational(2, 100)))
dq_ = inverse_laplace_transform(30/(s + 1/(2*tcv_))**2, s, t)
same(dq_, 30*t*exp(-t/(2*tcv_))*Heaviside(t))
rounds(2*tcv_, "2.236")
rounds(30*2*tcv_/E, "24.68")
rounds(20 + 30*2*tcv_/E, "44.68")
sg7_ = Rational(7, 10)*sqrt(Rational(1, 5))
wd7_ = sqrt(Rational(1, 5))*sqrt(1 - Rational(49, 100))
rounds(sg7_, "0.3130")
rounds(wd7_, "0.3194")
dq7_ = 30/wd7_*exp(-sg7_*t)*sin(wd7_*t)
same(inverse_laplace_transform(30/(s**2 + 2*sg7_*s + Rational(1, 5)), s, t), dq7_*Heaviside(t))
tp7_ = atan(wd7_/sg7_)/wd7_
same(diff(dq7_, t).subs(t, tp7_), 0)
rounds(tp7_, "2.490")
rounds(dq7_.subs(t, tp7_), "30.76")
rounds(dq7_.subs(t, tp7_ + pi/wd7_), "-1.415")
```
:::
::::

:::: exercise 在哪里更新积分 {#ex-4-3} ★★★
用 `PID` 的顺序代替增量形式对自动扩缩器采样：$n_k=n_0+k_pe_k+I_k$，然后 $I_{k+1}=I_k+k_ihe_k$，$q_{k+1}=q_k+h(\lambda-\mu n_k)$，不设下限，其中 $n_0$ 是与到达率平衡的副本数。(a) 证明 $x_k=(e_k,I_k)$ 满足 $x_{k+1}=Mx_k$，其中
$$
M=\begin{bmatrix}1-h\mu k_p&-h\mu\\hk_i&1\end{bmatrix},
$$
并证明增量形式给出的矩阵相同，只是左上角元素加上了 $-h^2\mu k_i$。(b) 证明 $\det M=1-h\mu k_p+h^2\mu k_i$，并证明特征值为复数时，其模为 $\sqrt{\det M}$。(c) 取 $h=1$ s、$\mu=10$、$k_i=0.02$，当 $0\le k_p<0.0894$ 时特征值为复数。在这个范围内，$k_p$ 取哪些值时 `PID` 的回路稳定？$k_p$ 取多少时，它的模等于增量形式在 $k_p=0.0626$ 时的模？
::: solution
(a) 以相对于平衡点的偏差表示，$e_{k+1}=e_k-h\mu(n_k-n_0)=e_k-h\mu(k_pe_k+I_k)$，这是第一行；$I_{k+1}=I_k+hk_ie_k$ 是第二行。增量形式的输出用的是加上本次采样误差之后的积分 $I_k+hk_ie_k$，所以 $e_{k+1}$ 多出 $-h^2\mu k_ie_k$。

(b) $\det M=(1-h\mu k_p)\cdot1-(-h\mu)(hk_i)=1-h\mu k_p+h^2\mu k_i$。这个实矩阵的两个非实特征值以共轭对 $z,\bar z$ 的形式出现，而 $\det M=z\bar z=|z|^2$。

(c) 当 $|z|<1$，即 $1-10k_p+0.2<1$ 时，回路稳定，所以 $k_p>hk_i=0.02$；而增量形式的行列式 $1-h\mu k_p$ 对每个 $k_p>0$ 都小于 1。取未舍入的设计增益 $k_p=1.4\sqrt{0.2}/10\approx0.0626$ 时，增量形式的模为 $\sqrt{0.3739}=0.6115$；`PID` 在 $1.2-10k_p=0.3739$，即 $k_p=0.0826$ 时与之相同：恰好是 $0.0626+hk_i$。两者相同的不只是模。增量形式的输出是
$$
\begin{aligned}
n_k&=n_0+k_pe_k+k_ih\textstyle\sum_{j\le k}e_j\\
&=n_0+(k_p+hk_i)e_k\\
&\quad+k_ih\textstyle\sum_{j<k}e_j,
\end{aligned}
$$
这就是比例增益为 $k_p+hk_i$ 的 `PID` 的输出：两个回路完全相同，特征值也相同。`PID` 的积分晚一个采样，代价是 $hk_i$ 的比例增益，当 $h\to0$ 时这个代价趋于零。
```check
hq_, muq3_, kiq_, kpq_ = symbols('h_q mu_q3 k_iq k_pq', positive=True)
e0_, I0_ = symbols('e_0 I_0')
e1_ = e0_ - hq_*muq3_*(kpq_*e0_ + I0_)
I1_ = I0_ + hq_*kiq_*e0_
M_ = Matrix([[1 - hq_*muq3_*kpq_, -hq_*muq3_], [hq_*kiq_, 1]])
same(M_*Matrix([e0_, I0_]), Matrix([e1_, I1_]))
e1i_ = e0_ - hq_*muq3_*(kpq_*e0_ + I0_ + hq_*kiq_*e0_)
same(expand(e1i_ - e1_), -hq_**2*muq3_*kiq_*e0_)
same(M_.det(), 1 - hq_*muq3_*kpq_ + hq_**2*muq3_*kiq_)
Mi_ = M_ + Matrix([[-hq_**2*muq3_*kiq_, 0], [0, 0]])
same(expand(Mi_.det()), 1 - hq_*muq3_*kpq_)
num_ = {hq_: 1, muq3_: 10, kiq_: Rational(2, 100)}
disc_ = (M_.trace()**2 - 4*M_.det()).subs(num_)
same(solve(Eq(disc_, 0), kpq_), [sqrt(Rational(8, 1000))])
rounds(sqrt(Rational(8, 1000)), "0.0894")
same(solve(Eq(M_.det().subs(num_), 1), kpq_), [Rational(2, 100)])
kpz3_ = 2*Rational(7, 10)*sqrt(Rational(1, 5))/10
rounds(1 - 10*kpz3_, "0.3739")
rounds(sqrt(1 - 10*kpz3_), "0.6115")
kmatch_ = solve(Eq(M_.det().subs(num_), 1 - 10*kpz3_), kpq_)[0]
same(kmatch_, kpz3_ + Rational(2, 100))
rounds(kmatch_, "0.0826")
holds(kmatch_ < sqrt(Rational(8, 1000)))
same(M_.subs(kpq_, kpq_ + hq_*kiq_), Mi_)
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么在稳定回路中，未饱和的 PI 控制器在参考值阶跃后不留稳态误差？
- [x] 回路一旦稳定下来，积分就是常数，这要求它的输入，即误差，为零
- [ ] 它的比例增益抵消了被控对象的直流增益
- [ ] 常数参考值的导数为零
> 这个论证要求回路收敛且积分器一直工作。定速巡航控制器（$k_p=780$，$k_i=300$）有 $T(0)=1$；只用 $k_p=540$ 时，它最终差 10%。

? 车速设定值升高后，PI 控制器达到上限，积累的积分量超过了维持新目标所需的值。若没有抗积分饱和，车速要最终稳定在目标值上，必然会发生什么？
- [ ] 什么也不会发生：饱和只是让响应推迟
- [x] 它存下的积分必须靠相反符号的误差来抵消，所以输出会超调
- [ ] 回路最终稳定下来，但留有稳态误差
> 在定速巡航的例题中，没有抗积分饱和时超调量为 55.26%，使用钳位时为 3.02%，两种情况下，车速最终都比原来提高了 5 m/s。

? 微分作用于测量值而不是误差时，什么发生了变化？
- [ ] 对负载扰动的响应变慢
- [x] 参考值的阶跃不再使输出出现尖峰；对扰动的响应不变
- [ ] 微分不再需要滤波器
> 当 $r$ 不变时，$de/dt=-dy/dt$。取 $k_d=2.177$、$h=0.01$ s，若不滤波，微分冲击会使第一个输出从 4.80 升至 222.46。消除冲击后，仍需滤波来抑制噪声。
```
