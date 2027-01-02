---
title: 动态模型
part: 1
minutes: 90
needs: 模块 1；矩阵与特征值（[线性代数，模块 9](../linear-algebra/module_09_ZH.html)）；泰勒多项式（[微积分，模块 15](../calculus/module_15_ZH.html)）会有帮助
lead: 用微分方程、可在代码中逐步计算的差分方程和状态空间模型描述同一系统；在工作点附近把非线性模型线性化，并找出它在哪里不再成立；根据时间常数，或者根据阻尼比和固有角频率，读出系统的响应。
goals:
  - 把本系列的被控对象写成微分方程、差分方程和状态空间形式，并在每个采样周期内保持输入不变，精确地逐步推进它们
  - 用雅可比矩阵在工作点附近将模型线性化。检验 CartPole 从静止出发、没有外力时，线性模型在 Gymnasium 允许的 12° 范围内对角加速度的预测精度
  - 根据时间常数，或者根据 ζ 和 ω_n，预测一阶或二阶系统的阶跃响应，并用仿真和 python-control 的 step_info 加以检验；对 ζ = 0.3、ω_n = 2 rad/s，在 1.647 s 时超调 37.23%
---

模块 1 直接使用了三个模型：一辆车速以 20 s 的时间常数（time constant）趋近新值的汽车，一个温度以 15 s 的时间常数趋近新值的处理器，以及 CartPole 在接近竖直时关于角度的方程。本系列的每个设计都从这样的模型出发，本课就来建立它们。它用三种方式写出一个系统：微分方程，代码可以逐步推进的差分方程（difference equation），以及此后每一课都要用的状态空间形式（state-space form）$\dot x=Ax+Bu$。它在工作点（operating point）附近把非线性模型线性化（linearisation），对象是 CartPole 竖直的摆杆和队列的等待时间，并度量线性模型在哪里不再成立。它还从几个数读出响应：本课一阶系统的归一化阶跃响应由时间常数决定，标准二阶系统的阶跃响应由固有角频率（natural frequency）和阻尼比（damping ratio）决定，后两者决定了超调量（overshoot）、峰值时间（peak time）和调节时间（settling time）。每个公式都对照仿真和 python-control 的 `step_info` 做了检验。复数和传递函数留到模块 3。

## 微分方程、差分方程与状态空间 {#state-space}

模型说明系统的**状态**（state）如何变化：状态是这样一组数，有了它们，再加上从现在起的输入，系统的未来就确定了。汽车的状态是车速，处理器的状态是温度，队列的状态是长度。汽车和处理器服从同一形式的一阶微分方程：
$$
\tau\,\dot x=-x+K\,u,
$$
其中 $\tau$ 是**时间常数**，$K$ 是**稳态增益**（steady-state gain），即稳定下来之后 $u$ 每变化一个单位时 $x$ 的变化量。对汽车，$m\dot v=u-b\,v$ 给出 $\tau=m/b=20$ s 和 $K=1/b=1/60$ (m/s)/N；对处理器，$C_{\rm th}\dot T=P-T/R$ 给出 $\tau=RC_{\rm th}=15$ s 和 $K=R=0.3$ K/W。队列则不同。当队列非空时，它的方程 $\dot q=\lambda-\mu n$ 没有 $-q$ 项：它是一个**积分器**（integrator），只要到达与服务之间有差，就一直把差累加起来，只有两者相等时，队列长度才能稳定在正值。服务能力大于到达率时，空队列也会保持为空。

代码推进的是**差分方程** $x_{k+1}=g(x_k,u_k)$，每次推进一个采样周期 $h$。在每个周期内保持输入不变，$\tau\dot x=-x+Ku$ 的精确一步是
$$
x_{k+1}=a\,x_k+K(1-a)\,u_k,\quad a=e^{-h/\tau},
$$
这正是模块 1 对汽车得到的结果。**欧拉方法**（Euler's method，见[微积分，模块 13](../calculus/module_13_ZH.html#euler)）则沿着周期起点处的斜率走：$x_{k+1}=x_k+h\dot x_k=(1-h/\tau)\,x_k+(h/\tau)K\,u_k$。当 $h$ 远小于 $\tau$ 时两者在一阶近似下相同，因为 $e^{-h/\tau}\approx1-h/\tau$。步长更长时两者就分开了。当 $h>\tau$ 时，欧拉方法的因子 $1-h/\tau$ 变为负数，于是逐步算出的温度在目标值两侧交替；当 $h>2\tau$ 时它低于 −1，于是结果发散，尽管处理器本身完全稳定；[计算机科学与人工智能的数学基础，模块 17](../math/module_17_ZH.html#s6) 对衰减方程证明了同样的阈值。对队列，若一步内到达率和服务能力不变，则积分到队列清空为止，以零为下界。这样得到精确更新 $q_{k+1}=\max(0,q_k+h(\lambda_k-\mu n_k))$，这正是模块 1 的自动扩缩器所用的更新。

::: example 逐步推进处理器模型
取 $\tau=15$ s，精确因子 $e^{-h/15}$ 与欧拉方法的因子 $1-h/15$ 在 $h=1$ s 时为 0.9355 和 0.9333，在 $h=10$ s 时为 0.5134 和 0.3333，在 $h=20$ s 时为 0.2636 和 −0.3333，在 $h=40$ s 时为 0.0695 和 −1.6667。欧拉方法的一步只在 $h<2\tau=30$ s 时稳定，只在 $h\le\tau=15$ s 时不交替；精确的一步对任何 $h$ 都稳定。在 $h=10$ s 时，精确的输入系数为 $0.3\times(1-e^{-2/3})=0.1460$ K/W，python-control 的 `c2d` 也得到同样的结果。
```check
for hh_, ex_, eu_ in ((1, "0.9355", "0.9333"), (10, "0.5134", "0.3333"), (20, "0.2636", "-0.3333"), (40, "0.0695", "-1.6667")):
    rounds(exp(-Rational(hh_, 15)), ex_)
    rounds(1 - Rational(hh_, 15), eu_)
same(2*15, 30)
holds(1 - Rational(30, 15) == -1)
xe30_ = [0]
for _ in range(4):
    xe30_.append((1 - Rational(30, 15))*xe30_[-1] + Rational(30, 15)*30)
same(xe30_, [0, 60, 0, 60, 0])
rounds(Rational(3, 10)*(1 - exp(-Rational(2, 3))), "0.1460")
```
:::

有多个状态的系统需要同时写出多个方程。本系列的直流电机（`dc_motor()`，数值是示意性的）有两个状态，即转速 $\omega$ 和绕组中的电流 $i$，由电压 $V$ 驱动：
$$
\begin{aligned}
J\dot\omega&=k_m i-b\,\omega,\\
L_a\dot\imath&=V-R_a i-k_m\omega,
\end{aligned}
$$
其中转动惯量 $J=0.01$，摩擦系数 $b=0.1$，电机常数 $k_m=0.01$，电阻 $R_a=1$ Ω，电感 $L_a=0.5$ H（库中把后三个称为 `K`、`R` 和 `L`）。把状态叠成 $x=(\omega,i)$，这些方程就合成一个，即**状态空间形式**：
$$
\dot x=Ax+Bu,\qquad y=Cx+Du,
$$
其中
$$
\begin{aligned}
A&=\begin{bmatrix}-b/J&k_m/J\\-k_m/L_a&-R_a/L_a\end{bmatrix}\\
&=\begin{bmatrix}-10&1\\-0.02&-2\end{bmatrix},
\end{aligned}
$$
$B=(0,\,2)^{\top}$，$C=(1,\,0)$，$D=0$，输入为 $u=V$，输出为 $y=\omega$。汽车和处理器模型都可写成这种形式，各有一个状态。线性化的 CartPole 模型有四个状态。

它的解推广了一阶情形的解。利用矩阵指数 $e^{At}=I+At+(At)^2/2!+\cdots$，
$$
x(t)=e^{At}x(0)+\int_0^t e^{A(t-s)}B\,u(s)\,ds .
$$
在每个周期内保持输入不变，就得到一个精确的差分方程 $x_{k+1}=A_dx_k+B_du_k$，其中 $A_d=e^{Ah}$，$B_d=\int_0^he^{As}\,ds\,B$；对于从静止开始的阶跃，当 $A$ 可逆时，$y(t)=CA^{-1}(e^{At}-I)B\,u+Du$。库中的 `c2d_zoh` 由一个更大的矩阵指数算出 $A_d$ 和 $B_d$（模块 7 解释其原理），`lsim` 则用它们逐步推进。在稳态下 $\dot x=0$，所以 $x=-A^{-1}Bu$，稳态增益为 $-CA^{-1}B+D$。若 $A$ 的全部特征值实部都为负，在常值输入下任意初始状态都会收敛到这个平衡点。

当 $A$ 有实特征值 $\lambda_1,\dots,\lambda_n$ 且特征向量线性无关时，$A=V\Lambda V^{-1}$，$e^{At}=Ve^{\Lambda t}V^{-1}$（[线性代数，模块 9](../linear-algebra/module_09_ZH.html#diagonalisation)）。于是每个自由响应都是若干**模态**（mode）之和，每个模态是 $e^{\lambda_it}$ 乘以一个特征向量：负特征值对应一个以时间常数 $-1/\lambda_i$ 衰减的模态，正特征值对应一个增长的模态。特征值也可能成对地以复数出现，这样的模态会振荡；[模块 3](module_03_ZH.html#complex) 介绍它们所需的复数。

::: example 直流电机的模态
$A$ 的特征值满足 $\lambda^2-(\operatorname{tr}A)\lambda+\det A=0$，其中 $\operatorname{tr}A=-12$，$\det A=20+0.02=20.02$：$\lambda=-6\pm\sqrt{36-20.02}$，即 $-2.0025$ 和 $-9.9975$。电机有两个衰减模态，时间常数分别为 0.4994 s 和 0.1000 s；变化发生半秒后，快模态已衰减到初始幅度的约 $e^{-5}$，响应主要由慢模态决定。从电压到转速的稳态增益为 $-CA^{-1}B=k_m/(bR_a+k_m^2)=0.01/0.1001=0.0999$ (rad/s)/V。
```check
Am_ = Matrix([[-10, 1], [-Rational(2, 100), -2]])
Bm_ = Matrix([0, 2])
Cm_ = Matrix([[1, 0]])
same(Am_.trace(), -12)
same(Am_.det(), Rational(2002, 100))
lam_ = sorted(Am_.eigenvals().keys(), key=lambda v: float(v))
same(lam_, sorted([-6 - sqrt(36 - Rational(2002, 100)), -6 + sqrt(36 - Rational(2002, 100))], key=lambda v: float(v)))
rounds(lam_[0], "-9.9975")
rounds(lam_[1], "-2.0025")
rounds(-1/lam_[1], "0.4994")
rounds(-1/lam_[0], "0.1000")
rounds(Rational(5, 10)*(-lam_[0]), "5.0")
same((-Cm_*Am_.inv()*Bm_)[0], Rational(1, 100)/(Rational(1, 10)*1 + Rational(1, 100)**2))
rounds((-Cm_*Am_.inv()*Bm_)[0], "0.0999")
```
:::

代码示例的第 2 部分用三种方式计算电机的阶跃响应：用 `lsim`，用写出的矩阵指数，以及用 python-control，在所有采样时刻，后两种算法与第一种的差异均小于 $10^{-12}$：转速从终值的 10% 升到 90% 用时 1.135 s，在 2.066 s 时进入 2% 以内，没有超调。

## 在工作点附近线性化 {#linearise}

大多数真实模型是非线性的：对某个函数 $f$，$\dot x=f(x,u)$。满足 $f(x_0,u_0)=0$ 的**工作点** $(x_0,u_0)$ 是一个**平衡点**（equilibrium）：系统从那里出发就会停在那里。在它附近，写 $x=x_0+\delta x$、$u=u_0+\delta u$，保留泰勒展开的一阶项（[微积分，模块 15](../calculus/module_15_ZH.html#taylor-polynomials)）：
$$
\delta\dot x\approx A\,\delta x+B\,\delta u,
$$
其中 $A=\partial f/\partial x$ 和 $B=\partial f/\partial u$ 是在工作点处取值的**雅可比矩阵**（Jacobian），即偏导数组成的矩阵。这就是**线性化**：关于偏差的线性模型，精确到一阶，状态偏离得越远就越不准确。

Gymnasium 的 CartPole（`cartpole.py`）有四个状态，即小车的位置 $x$ 和速度 $\dot x$，以及摆杆的角度 $\theta$ 和角速度 $\dot\theta$，输入是作用在小车上的力 $u$。对小车质量 $M=1.0$ kg、摆杆质量 $m=0.1$ kg、半长 $l=0.5$ m 和 $g=9.8$ m/s²，它的方程为
$$
\begin{aligned}
\phi&=\frac{u+ml\,\dot\theta^2\sin\theta}{M+m},\\
\ddot\theta&=\frac{g\sin\theta-\phi\cos\theta}{l\,\big(\tfrac43-\tfrac{m\cos^2\theta}{M+m}\big)},\\
\ddot x&=\phi-\frac{ml\,\ddot\theta\cos\theta}{M+m}.
\end{aligned}
$$
竖直静止，即四个状态和力都为 0，是一个平衡点。在 $\theta=0$ 处，$\sin\theta$ 的导数为 1，$\cos\theta$ 的导数为 0，而 $\dot\theta^2\sin\theta$ 这一项对 $\theta$ 和对 $\dot\theta$ 的导数都为零，所以在一阶近似下，$\sin\theta$ 变为 $\theta$，$\cos\theta$ 变为 1，$\phi$ 变为 $u/(M+m)$。由 $l\,(4/3-m/(M+m))=41/66$ m，
$$
\begin{aligned}
\ddot\theta&\approx a_\theta\,\theta+b_\theta\,u,\\
\ddot x&\approx-\tfrac{147}{205}\,\theta+\tfrac{40}{41}\,u,
\end{aligned}
$$
其中 $a_\theta=g\cdot66/41=3{,}234/205=15.776$ s⁻²，$b_\theta=-(66/41)/(M+m)=-60/41=-1.4634$，正是模块 1 所用的数。写成状态空间形式，
$$
A=\begin{bmatrix}0&1&0&0\\0&0&-0.7171&0\\0&0&0&1\\0&0&15.776&0\end{bmatrix},
$$
以及 $B=(0,\,0.9756,\,0,\,-1.4634)^{\top}$。$A$ 的特征值为 0、0 和 $\pm\sqrt{15.776}=\pm3.972$：两个零特征值对应小车的位置和速度，当摆杆直立且静止、没有水平外力时，小车可以任意恒定速度漂移；摆杆则有一个不稳定模态 $e^{3.972t}$，模块 1 把它看作每 0.175 s 翻一倍。

::: example CartPole 的线性模型
由 $M+m=11/10$、$ml/(M+m)=1/22$ 和 $l\,(4/3-m/(M+m))=\tfrac12\cdot\tfrac{41}{33}=\tfrac{41}{66}$：$a_\theta=\tfrac{49}{5}\cdot\tfrac{66}{41}=\tfrac{3234}{205}$，$b_\theta=-\tfrac{10}{11}\cdot\tfrac{66}{41}=-\tfrac{60}{41}$，小车方程中 $\theta$ 的系数为 $-\tfrac1{22}a_\theta=-\tfrac{147}{205}=-0.7171$，$u$ 的系数为 $\tfrac{10}{11}-\tfrac1{22}b_\theta=\tfrac{40}{41}=0.9756$。
```check
Mt_, ml_ = Rational(11, 10), Rational(1, 10)*Rational(1, 2)
lq_ = Rational(1, 2)*(Rational(4, 3) - Rational(1, 10)/Mt_)
same(lq_, Rational(41, 66))
same(ml_/Mt_, Rational(1, 22))
ath_ = Rational(49, 5)/lq_
bth_ = -1/(Mt_*lq_)
same(ath_, Rational(3234, 205))
same(bth_, Rational(-60, 41))
rounds(ath_, "15.776")
rounds(bth_, "-1.4634")
same(-ath_/22, Rational(-147, 205))
rounds(Rational(-147, 205), "-0.7171")
same(1/Mt_ - bth_/22, Rational(40, 41))
rounds(Rational(40, 41), "0.9756")
rounds(sqrt(ath_), "3.972")
rounds(log(2)/sqrt(ath_), "0.175")
rounds(sqrt(ath_), "3.97")
Acp_ = Matrix([[0, 1, 0, 0], [0, 0, Rational(-147, 205), 0], [0, 0, 0, 1], [0, 0, ath_, 0]])
same(sorted(Acp_.eigenvals(multiple=True), key=lambda v: float(v)), [-sqrt(ath_), 0, 0, sqrt(ath_)])
```
:::

代码示例的第 3 部分用三种方式求出同样的矩阵：用 SymPy 对 Gymnasium 的方程做精确求导（得到上面的分数），用库中基于中心差分的 `jacobian`，以及用 python-control 的 `linearize`。三者相差不超过 $4\times10^{-12}$。

线性模型在哪里不再成立？第 3 部分在一系列角度上用三种方式度量：它对静止在该角度的摆杆预测的角加速度；它对该处的力预测的作用（$\ddot\theta$ 对 $u$ 的导数，非线性方程把它乘以 $\cos\theta$ 和一个接近 1 的因子）；以及它对从 0.01 rad 静止开始倒下的过程预测的角度，与同一时刻的真实角度相比较。线性模型的误差（百分比）如下：

| 角度 | 加速度 | 力的作用 | 倒下过程 |
|---|---|---|---|
| 5° | +0.18 | +0.44 | +0.03 |
| 12° | +1.05 | +2.56 | +0.17 |
| 30° | +6.64 | +17.58 | +1.07 |
| 45° | +15.14 | +46.60 | +2.35 |
| 60° | +27.56 | +110.98 | +4.11 |

在 Gymnasium 允许的 12° 范围内，表中从静止出发、没有外力时的角加速度的相对误差最大为 1.05%，推力对角加速度影响的相对误差不超过 2.6%。这样的模型精度足以用来设计控制器；模块 8 正是这样做的。在 30° 时它把力的作用高估了 18%，在 60° 时高估了一倍多：基于它设计的控制器，会施加过小的推力。倒下过程的误差看起来比实际情况好，因为倒下的大部分时间处在小角度，而那里模型是对的。

::: example 队列的等待时间
模块 1 的队列 $\dot q=\lambda-\mu n$ 在队列非空时本来就是线性的；当 $q=0$ 且服务能力超过到达率时，实际队列会保持为空，线性模型却会给出负的队列长度。运维人员关注的是一个新加入队列的请求的等待时间：它前面有 $q$ 个请求，以每秒 $\mu n$ 个的速度被处理，所以 $W=q/(\mu n)$，它对 $n$ 是非线性的。在工作点 $q_0=20$、$n_0=9$、$\mu=10$：$W_0=20/90=0.2222$ s，$\partial W/\partial q=1/(\mu n_0)=0.01111$ s/请求，$\partial W/\partial n=-q_0/(\mu n_0^2)=-0.02469$ s/副本。有 6 个副本时，线性模型给出 0.2963 s，而实际等待时间为 $20/60=0.3333$ s，线性模型低估了 11.1%；那里的斜率 $\partial W/\partial n$ 为 $-20/360=-0.05556$，是 9 个副本处斜率的 $(9/6)^2=2.25$ 倍。队列长度相同时，基于该等待时间的固定增益控制器在 6 个副本处看到的直接增益是 9 个副本处的 2.25 倍。
```check
q0_, n0_, mu_ = 20, 9, 10
rounds(Rational(q0_, mu_*n0_), "0.2222")
rounds(Rational(1, mu_*n0_), "0.01111")
rounds(-Rational(q0_, mu_*n0_**2), "-0.02469")
Wlin_ = Rational(q0_, mu_*n0_) + (-Rational(q0_, mu_*n0_**2))*(6 - n0_)
rounds(Wlin_, "0.2963")
rounds(Rational(20, 60), "0.3333")
rounds((Wlin_/Rational(20, 60) - 1)*100, "-11.1")
rounds(-Rational(20, 360), "-0.05556")
same(Rational(-20, 360)/(-Rational(q0_, mu_*n0_**2)), Rational(9, 6)**2)
same(Rational(9, 6)**2, Rational(225, 100))
```
:::

只要热阻不变，在本课假设下，处理器的模型就是线性的，这就是牛顿冷却定律（[微积分，模块 13](../calculus/module_13_ZH.html#cooling)）。转速随温度升高的风扇会使 $R$ 依赖于 $T$，模型也就成了非线性的；可以用同样的方法，在它的运行温度附近把它线性化。

## 一阶与二阶响应 {#responses}

从静止开始，$u$ 作单位阶跃后，$\tau\dot x=-x+Ku$ 给出 $x(t)=K\,(1-e^{-t/\tau})$。在 $t=\tau$ 时，它完成了变化量的 $1-e^{-1}=63.2\%$。它在 $\tau\ln(10/9)$ 和 $\tau\ln10$ 时分别越过 10% 和 90%，所以它从 10% 到 90% 的**上升时间**（rise time）为 $\tau\ln9=2.197\,\tau$。它在 $\tau\ln50=3.912\,\tau$ 时进入终值附近 2% 的带内，这是它的**调节时间**。对处理器（$\tau=15$ s），上升时间为 32.96 s，调节时间为 58.68 s；对汽车（$\tau=20$ s），分别为 43.94 s 和 78.24 s；对模块 1 的闭环汽车（$\tau=1.82$ s），调节时间为 7.11 s。
```check
rounds(1 - exp(-1), "0.632")
same(log(10) - log(Rational(10, 9)), log(9))
rounds(log(9), "2.197")
rounds(log(50), "3.912")
rounds(15*log(9), "32.96")
rounds(15*log(50), "58.68")
rounds(20*log(9), "43.94")
rounds(20*log(50), "78.24")
rounds(Rational(1200, 660), "1.82")
rounds(Rational(1200, 660)*log(50), "7.11")
rounds(log(10), "2.30")
rounds(log(50), "3.91")
```

标准形式的二阶系统为
$$
\ddot y+2\zeta\omega_n\dot y+\omega_n^2y=\omega_n^2u,
$$
其中 $\omega_n$ 是**固有角频率**，$\zeta$ 是**阻尼比**；当 $\omega_n>0$ 且 $\zeta>0$ 时，稳态增益为 1。带阻尼器的弹簧上的质量块 $m\ddot x+c\dot x+kx=F$（[微积分，模块 13](../calculus/module_13_ZH.html#second-order)）有 $\omega_n=\sqrt{k/m}$ 和 $\zeta=c/(2\sqrt{km})$。当 $\zeta\ge1$ 时响应不振荡：特征方程 $\lambda^2+2\zeta\omega_n\lambda+\omega_n^2=0$ 有两个实根。当 $\zeta=1$ 时两根重合，模态为 $e^{-\omega_n t}$ 与 $t e^{-\omega_n t}$。直流电机有两个不同的实根，它的方程 $\lambda^2+12\lambda+20.02=0$ 给出 $\omega_n=4.474$ rad/s 和 $\zeta=1.341$。当 $0<\zeta<1$ 时，响应在稳定下来的过程中振荡。利用**阻尼振荡角频率**（damped frequency）$\omega_d=\omega_n\sqrt{1-\zeta^2}$，从静止开始的单位阶跃响应为
$$
\begin{aligned}
y(t)=1-e^{-\zeta\omega_nt}\Big(&\cos\omega_dt\\
&+\tfrac{\zeta}{\sqrt{1-\zeta^2}}\sin\omega_dt\Big),
\end{aligned}
$$
它满足方程，从静止开始，导数为 $\dot y=\big(\omega_n/\sqrt{1-\zeta^2}\big)\,e^{-\zeta\omega_nt}\sin\omega_dt$（代入即可验证）。导数在**峰值时间** $t_p=\pi/\omega_d$ 第一次回到零，此时 $y=1+e^{-\zeta\omega_n t_p}$，所以**超调量**，即峰值超出终值的部分，为
$$
M_p=e^{-\pi\zeta/\sqrt{1-\zeta^2}} .
$$
它只取决于 $\zeta$；$\omega_n$ 只决定时间尺度。响应与 1 的距离从不超过包络线 $e^{-\zeta\omega_nt}/\sqrt{1-\zeta^2}$，所以到 $\ln\big(50/\sqrt{1-\zeta^2}\big)/(\zeta\omega_n)$ 时响应已在 2% 以内，而常用的调节时间估计把这个对数换成 4：$t_s\approx4/(\zeta\omega_n)$。

::: example 本系列的二阶参考系统
在 $\zeta=0.3$、$\omega_n=2$ rad/s 时，$\omega_d=2\sqrt{0.91}=1.9079$ rad/s，峰值出现在 $t_p=\pi/1.9079=1.6466$ s，超调量为 $e^{-0.3\pi/\sqrt{0.91}}=37.23\%$。调节时间的估计值为 $4/0.6=6.67$ s，包络线给出的上界为 6.60 s；第 6 部分的仿真在 5.616 s 时稳定下来，比两者都短。在 $\zeta=0.7$ 时超调量为 4.60%，这就是 $\zeta\approx0.7$ 成为常用设计目标的原因，但那里的估计值 2.86 s 短于仿真得到的 2.990 s：$4/(\zeta\omega_n)$ 是估计，而不是上界，包络线的 3.03 s 才是上界。
```check
z_, w_, t_ = symbols('z_ w_ t_', positive=True)
wd_ = w_*sqrt(1 - z_**2)
ys_ = 1 - exp(-z_*w_*t_)*(cos(wd_*t_) + z_/sqrt(1 - z_**2)*sin(wd_*t_))
same(simplify(diff(ys_, t_, 2) + 2*z_*w_*diff(ys_, t_) + w_**2*ys_ - w_**2), 0)
same(ys_.subs(t_, 0), 0)
same(simplify(diff(ys_, t_) - w_/sqrt(1 - z_**2)*exp(-z_*w_*t_)*sin(wd_*t_)), 0)
same(simplify(ys_.subs(t_, pi/wd_) - 1 - exp(-pi*z_/sqrt(1 - z_**2))), 0)
ref_ = {z_: Rational(3, 10), w_: 2}
rounds(wd_.subs(ref_), "1.9079")
rounds((pi/wd_).subs(ref_), "1.6466")
rounds(100*exp(-pi*z_/sqrt(1 - z_**2)).subs(ref_), "37.23")
rounds(Rational(4, 1)/Rational(6, 10), "6.67")
rounds(log(50/sqrt(1 - Rational(9, 100)))/Rational(6, 10), "6.60")
rounds(100*exp(-pi*Rational(7, 10)/sqrt(1 - Rational(49, 100))), "4.60")
rounds(Rational(4, 1)/Rational(14, 10), "2.86")
rounds(log(50/sqrt(1 - Rational(49, 100)))/Rational(14, 10), "3.03")
rounds(sqrt(Rational(2002, 100)), "4.474")
rounds(12/(2*sqrt(Rational(2002, 100))), "1.341")
rounds((pi/wd_).subs({z_: Rational(3, 10), w_: 20}), "0.165")
```
:::

代码示例的第 6 部分在 $\omega_n=2$ rad/s 下对五个阻尼比仿真标准形式，并比较读取响应的三种方式。对超调量，仿真、闭式解和 `step_info` 相差不超过 $10^{-4}$ 个百分点：

| ζ | 超调量 | 调节时间 | 4/(ζω_n) |
|---|---|---|---|
| 0.1 | 72.92% | 19.19 s | 20.00 s |
| 0.3 | 37.23% | 5.62 s | 6.67 s |
| 0.5 | 16.30% | 4.04 s | 4.00 s |
| 0.7 | 4.60% | 2.99 s | 2.86 s |
| 0.9 | 0.15% | 2.35 s | 2.22 s |

峰值时间在 1 ms 网格的精度内与 $\pi/\omega_d$ 一致。`step_metrics` 和 `step_info` 的调节时间完全相同，因为两者都取最后一个落在带外的采样之后的那个采样。它们的上升时间相差不到一个采样：`step_info` 把每次越过记在越过之后的第一个采样处，而 `step_metrics` 在采样之间插值。另外，`step_info` 从系统的稳态增益取终值，`step_metrics` 则从参数 `yss` 取终值，代码把它设为 1。

::: compute 模型、线性化与响应，逐一检验
第一个代码块是本系列 `loops.py` 中本课用到的部分，原样保留了名称和文档字符串：`as_ss`、`c2d_zoh`、`lsim` 和 `step_response`；`step_metrics` 和给出闭式解的 `second_order`；`NonlinearPlant`，它在每个周期的若干子步上用经典的龙格-库塔方法（[微积分，模块 13](../calculus/module_13_ZH.html#rk4)）积分非线性模型；被控对象 `cruise`、`thermal` 和 `dc_motor`；以及 CartPole 的 `cartpole_f`、`cartpole_linear` 和 `jacobian`。本课没有新增库代码；它在库的结果旁边加上了 SymPy 的精确雅可比矩阵和 python-control 的 `linearize`。其余代码块打印：(1) 用精确方法和欧拉方法逐步推进的处理器，以及 python-control 的 `c2d`；(2) 直流电机的特征值、稳态增益，以及用三种方式算出的阶跃响应，`step_metrics` 与 `step_info` 并列；(3) 用三种方式得到的 CartPole 线性模型，以及线性模型在各角度下的误差；(4) 队列的等待时间；(5) 一阶响应；(6) 五个阻尼比下的二阶响应。运行约需 4 秒，大部分时间花在步长为 1 ms 的二阶仿真上。
```python
import math

import numpy as np
import scipy.linalg as sla
import sympy as sp
import control as ct

# ---- from loops.py: state space, simulation and step metrics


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


def second_order(zeta, wn):
    """Closed forms for wn^2 / (s^2 + 2 zeta wn s + wn^2) with 0 < zeta < 1: overshoot (percent), peak time,
    damped frequency, and the usual 2% settling estimate 4/(zeta wn)."""
    wd = wn * math.sqrt(1 - zeta ** 2)
    return {"overshoot": 100 * math.exp(-math.pi * zeta / math.sqrt(1 - zeta ** 2)),
            "peak_time": math.pi / wd, "wd": wd, "settling_estimate": 4 / (zeta * wn)}


class NonlinearPlant:
    """dx/dt = f(x, u, d), y = g(x), integrated with classical Runge-Kutta over substeps of each period."""

    def __init__(self, f, g, x0, h, substeps=10):
        self.f, self.g, self.h, self.substeps = f, g, h, substeps
        self.x = np.asarray(x0, dtype=float)

    def output(self):
        return self.g(self.x)

    def advance(self, u, d=0.0):
        dt = self.h / self.substeps
        for _ in range(self.substeps):
            k1 = self.f(self.x, u, d)
            k2 = self.f(self.x + dt / 2 * k1, u, d)
            k3 = self.f(self.x + dt / 2 * k2, u, d)
            k4 = self.f(self.x + dt * k3, u, d)
            self.x = self.x + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        return self.output()


# ---- from loops.py: plant models and linearisation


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
```
```python
print("1. Difference equations for the CPU (tau = 15 s, 0.3 K/W): a 100 W step from rest, stepped every h seconds")
A, B, C = thermal()
for h in (1.0, 10.0, 20.0, 30.0, 40.0):
    (ad,), (bd,) = (M.ravel() for M in c2d_zoh(A, B, h))
    ae, be = 1 + h * A.item(), h * B.item()             # Euler: x + h (A x + B u)
    xe = xz = 0.0
    for _ in range(int(round(120 / h))):
        xz, xe = ad * xz + bd * 100, ae * xe + be * 100
    print(f"   h = {h:2.0f} s: exact factor {ad:.4f}, Euler factor {ae:+.4f}; after 120 s exact {xz:6.3f} K, Euler {xe:8.3f} K")
Pd = ct.c2d(ct.ss(A, B, C, 0), 10.0)
print(f"   python-control's c2d at h = 10 s: {Pd.A.item():.4f}, {Pd.B.item():.4f}; c2d_zoh: "
      f"{c2d_zoh(A, B, 10.0)[0].item():.4f}, {c2d_zoh(A, B, 10.0)[1].item():.4f}; closed form 30 (1 - a) / 100 = "
      f"{0.3 * (1 - math.exp(-10 / 15)):.4f}")

print("2. The DC motor: x = (speed, current), u = voltage")
A, B, C = dc_motor()
lam = np.sort(np.linalg.eigvals(A).real)
print(f"   A = {A.tolist()}, B = {B.ravel().tolist()}; eigenvalues {lam[0]:.4f} and {lam[1]:.4f}; "
      f"time constants {-1 / lam[0]:.4f} s and {-1 / lam[1]:.4f} s")
gain = (-C @ np.linalg.solve(A, B)).item()
print(f"   steady speed per volt -C A^-1 B = {gain:.6f}; K/(bR + K^2) = {0.01 / (0.1 * 1 + 0.01 ** 2):.6f}")
t, y = step_response(A, B, C, None, 3.0, 0.001)
y_expm = np.array([(C @ np.linalg.solve(A, (sla.expm(A * tk) - np.eye(2)) @ B)).item() for tk in t])
_, y_ct = ct.step_response(ct.ss(A, B, C, 0), t)
expm_error = np.max(np.abs(y - y_expm))
control_error = np.max(np.abs(y - y_ct))
assert max(expm_error, control_error) < 1e-12
print("   step response: maximum errors of lsim against the matrix exponential and python-control both < 1e-12")
m, info = step_metrics(t, y, yss=gain), ct.step_info(ct.ss(A, B, C, 0), T=t)
print(f"   step_metrics: rise {m['rise']:.3f} s, settling {m['settling']:.3f} s, overshoot {m['overshoot']:.1f}%; "
      f"step_info: rise {info['RiseTime']:.3f} s, settling {info['SettlingTime']:.3f} s, overshoot {info['Overshoot']:.1f}%")
```
```output
1. Difference equations for the CPU (tau = 15 s, 0.3 K/W): a 100 W step from rest, stepped every h seconds
   h =  1 s: exact factor 0.9355, Euler factor +0.9333; after 120 s exact 29.990 K, Euler   29.992 K
   h = 10 s: exact factor 0.5134, Euler factor +0.3333; after 120 s exact 29.990 K, Euler   30.000 K
   h = 20 s: exact factor 0.2636, Euler factor -0.3333; after 120 s exact 29.990 K, Euler   29.959 K
   h = 30 s: exact factor 0.1353, Euler factor -1.0000; after 120 s exact 29.990 K, Euler    0.000 K
   h = 40 s: exact factor 0.0695, Euler factor -1.6667; after 120 s exact 29.990 K, Euler  168.889 K
   python-control's c2d at h = 10 s: 0.5134, 0.1460; c2d_zoh: 0.5134, 0.1460; closed form 30 (1 - a) / 100 = 0.1460
2. The DC motor: x = (speed, current), u = voltage
   A = [[-10.0, 1.0], [-0.02, -2.0]], B = [0.0, 2.0]; eigenvalues -9.9975 and -2.0025; time constants 0.1000 s and 0.4994 s
   steady speed per volt -C A^-1 B = 0.099900; K/(bR + K^2) = 0.099900
   step response: maximum errors of lsim against the matrix exponential and python-control both < 1e-12
   step_metrics: rise 1.135 s, settling 2.066 s, overshoot 0.0%; step_info: rise 1.135 s, settling 2.066 s, overshoot 0.0%
```
```python
print("3. CartPole linearised about upright rest: by hand (SymPy), numerically, by python-control")
xs = sp.symbols("x xdot theta thetadot")
us = sp.Symbol("u")
p = {k: sp.nsimplify(v) for k, v in CARTPOLE.items()}
mt, pml = p["M"] + p["m"], p["m"] * p["l"]
temp = (us + pml * xs[3] ** 2 * sp.sin(xs[2])) / mt
thacc = (p["g"] * sp.sin(xs[2]) - sp.cos(xs[2]) * temp) / (p["l"] * (sp.Rational(4, 3) - p["m"] * sp.cos(xs[2]) ** 2 / mt))
f = sp.Matrix([xs[1], temp - pml * thacc * sp.cos(xs[2]) / mt, xs[3], thacc])
at0 = {**{v: 0 for v in xs}, us: 0}
A_sym, B_sym = f.jacobian(xs).subs(at0), f.jacobian([us]).subs(at0)
print(f"   SymPy: A[1,2] = {A_sym[1, 2]}, A[3,2] = {A_sym[3, 2]}, B = {list(B_sym)}")
A_lin, B_lin = cartpole_linear()
A_num, B_num = jacobian(lambda x, u: cartpole_f(x, u), np.zeros(4), 0.0)
sys_nl = ct.nlsys(lambda t, x, u, params: cartpole_f(x, u[0]), None, inputs=1, outputs=4, states=4)
lin = ct.linearize(sys_nl, np.zeros(4), [0.0])
A_exact, B_exact = np.array(A_sym, dtype=float), np.array(B_sym, dtype=float)
for name, (Ax, Bx) in (("cartpole_linear", (A_lin, B_lin)), ("jacobian", (A_num, B_num)), ("ct.linearize", (lin.A, lin.B))):
    print(f"   {name:15s} differs from SymPy by {max(np.max(np.abs(Ax - A_exact)), np.max(np.abs(Bx - B_exact))):.1e}")
print(f"   eigenvalues of A: {np.round(np.sort(np.linalg.eigvals(A_lin).real), 4).tolist()}")

print("   Where the linear model stops being true (errors of the linear model, in percent):")
print("   angle   acceleration at rest   effect of the force   angle in a fall from 0.01 rad")
fall = NonlinearPlant(lambda x, u, d: cartpole_f(x, u, d), lambda x: x[2], [0, 0, 0.01, 0], 0.001, substeps=4)
ts, ths = [0.0], [0.01]
while ths[-1] < math.radians(90):
    ths.append(fall.advance(0.0))
    ts.append(ts[-1] + 0.001)
ts, ths = np.array(ts), np.array(ths)
for deg in (5, 12, 20, 30, 45, 60):
    th = math.radians(deg)
    acc = cartpole_f(np.array([0, 0, th, 0]), 0.0)[3]
    eff = cartpole_f(np.array([0, 0, th, 0]), 1.0)[3] - acc
    k = int(np.argmax(ths >= th))
    th_lin = (sla.expm(A_lin * ts[k]) @ np.array([0, 0, 0.01, 0]))[2]
    print(f"   {deg:3d}    {100 * (A_lin[3, 2] * th / acc - 1):+6.2f}                 {100 * (B_lin[3, 0] / eff - 1):+6.2f}"
          f"                 {100 * (th_lin / ths[k] - 1):+6.2f} (at {ts[k]:.3f} s)")

print("4. Queue wait W = q / (mu n), linearised at q = 20, n = 9, mu = 10")
q0, n0, mu = 20.0, 9.0, 10.0
dWdq, dWdn = 1 / (mu * n0), -q0 / (mu * n0 ** 2)
print(f"   W0 = {q0 / (mu * n0):.4f} s, dW/dq = {dWdq:.5f} s per request, dW/dn = {dWdn:.5f} s per replica")
for q, n in ((40, 9), (20, 8), (20, 6), (20, 4.5)):
    exact, linear = q / (mu * n), q0 / (mu * n0) + dWdq * (q - q0) + dWdn * (n - n0)
    print(f"   q = {q}, n = {n}: exact {exact:.4f} s, linear {linear:.4f} s ({100 * (linear / exact - 1):+.1f}%); "
          f"dW/dn there {-q / (mu * n ** 2):.5f}")
```
```output
3. CartPole linearised about upright rest: by hand (SymPy), numerically, by python-control
   SymPy: A[1,2] = -147/205, A[3,2] = 3234/205, B = [0, 40/41, 0, -60/41]
   cartpole_linear differs from SymPy by 1.8e-15
   jacobian        differs from SymPy by 3.8e-12
   ct.linearize    differs from SymPy by 3.8e-12
   eigenvalues of A: [-3.9719, 0.0, 0.0, 3.9719]
   Where the linear model stops being true (errors of the linear model, in percent):
   angle   acceleration at rest   effect of the force   angle in a fall from 0.01 rad
     5     +0.18                  +0.44                  +0.03 (at 0.720 s)
    12     +1.05                  +2.56                  +0.17 (at 0.941 s)
    20     +2.93                  +7.33                  +0.48 (at 1.071 s)
    30     +6.64                 +17.58                  +1.07 (at 1.174 s)
    45    +15.14                 +46.60                  +2.35 (at 1.279 s)
    60    +27.56                 +110.98                  +4.11 (at 1.356 s)
4. Queue wait W = q / (mu n), linearised at q = 20, n = 9, mu = 10
   W0 = 0.2222 s, dW/dq = 0.01111 s per request, dW/dn = -0.02469 s per replica
   q = 40, n = 9: exact 0.4444 s, linear 0.4444 s (+0.0%); dW/dn there -0.04938
   q = 20, n = 8: exact 0.2500 s, linear 0.2469 s (-1.2%); dW/dn there -0.03125
   q = 20, n = 6: exact 0.3333 s, linear 0.2963 s (-11.1%); dW/dn there -0.05556
   q = 20, n = 4.5: exact 0.4444 s, linear 0.3333 s (-25.0%); dW/dn there -0.09877
```
```python
print("5. First-order step responses (h = 0.01 s): simulated against the closed forms and step_info")
for name, plant in (("CPU", thermal()), ("car", cruise())):
    A, B, C = plant
    tau, gain = -1 / A.item(), (-C @ np.linalg.solve(A, B)).item()
    t, y = step_response(A, B, C, None, 10 * tau, 0.01)
    m, info = step_metrics(t, y, yss=gain), ct.step_info(ct.ss(A, B, C, 0), T=t)
    k = int(round(tau / 0.01))
    print(f"   {name}: tau = {tau:.0f} s, at tau {100 * y[k] / gain:.1f}%; rise {m['rise']:.2f} s (tau ln 9 = {tau * math.log(9):.2f}),"
          f" settling {m['settling']:.2f} s (tau ln 50 = {tau * math.log(50):.2f}); step_info {info['RiseTime']:.2f} s, "
          f"{info['SettlingTime']:.2f} s")

print("6. Second order, wn = 2 rad/s (h = 0.001 s, 30 s): simulated against the closed forms and step_info")
wn = 2.0
for zeta in (0.1, 0.3, 0.5, 0.7, 0.9):
    A, B, C = [[0, 1], [-wn ** 2, -2 * zeta * wn]], [[0], [wn ** 2]], [[1, 0]]
    t, y = step_response(A, B, C, None, 30.0, 0.001)
    m, f, info = step_metrics(t, y, yss=1.0), second_order(zeta, wn), ct.step_info(ct.ss(A, B, C, 0), T=t)
    bound = math.log(50 / math.sqrt(1 - zeta ** 2)) / (zeta * wn)
    print(f"   zeta {zeta}: overshoot {m['overshoot']:.4f}% (formula {f['overshoot']:.4f}%, step_info {info['Overshoot']:.4f}%), "
          f"peak at {m['peak_time']:.3f} s (formula {f['peak_time']:.4f} s)")
    print(f"            settling {m['settling']:.3f} s (step_info {info['SettlingTime']:.3f} s, 4/(zeta wn) {f['settling_estimate']:.3f} s,"
          f" envelope {bound:.3f} s); rise {m['rise']:.4f} s (step_info {info['RiseTime']:.3f} s)")
```
```output
5. First-order step responses (h = 0.01 s): simulated against the closed forms and step_info
   CPU: tau = 15 s, at tau 63.2%; rise 32.96 s (tau ln 9 = 32.96), settling 58.69 s (tau ln 50 = 58.68); step_info 32.95 s, 58.69 s
   car: tau = 20 s, at tau 63.2%; rise 43.94 s (tau ln 9 = 43.94), settling 78.25 s (tau ln 50 = 78.24); step_info 43.95 s, 78.25 s
6. Second order, wn = 2 rad/s (h = 0.001 s, 30 s): simulated against the closed forms and step_info
   zeta 0.1: overshoot 72.9247% (formula 72.9248%, step_info 72.9247%), peak at 1.579 s (formula 1.5787 s)
            settling 19.192 s (step_info 19.192 s, 4/(zeta wn) 20.000 s, envelope 19.585 s); rise 0.5521 s (step_info 0.552 s)
   zeta 0.3: overshoot 37.2326% (formula 37.2326%, step_info 37.2326%), peak at 1.647 s (formula 1.6466 s)
            settling 5.616 s (step_info 5.616 s, 4/(zeta wn) 6.667 s, envelope 6.599 s); rise 0.6607 s (step_info 0.660 s)
   zeta 0.5: overshoot 16.3034% (formula 16.3034%, step_info 16.3034%), peak at 1.814 s (formula 1.8138 s)
            settling 4.039 s (step_info 4.039 s, 4/(zeta wn) 4.000 s, envelope 4.056 s); rise 0.8188 s (step_info 0.818 s)
   zeta 0.7: overshoot 4.5988% (formula 4.5988%, step_info 4.5988%), peak at 2.200 s (formula 2.1996 s)
            settling 2.990 s (step_info 2.990 s, 4/(zeta wn) 2.857 s, envelope 3.035 s); rise 1.0631 s (step_info 1.063 s)
   zeta 0.9: overshoot 0.1524% (formula 0.1524%, step_info 0.1524%), peak at 3.604 s (formula 3.6037 s)
            settling 2.350 s (step_info 2.350 s, 4/(zeta wn) 2.222 s, envelope 2.635 s); rise 1.4415 s (step_info 1.441 s)
```
:::

精确的一步与欧拉方法在 $h=1$ s 时接近，步长更长时就分开了：在 $h=20$ s 时，欧拉方法算出的温度在正确值两侧交替地趋近它，步长为 30 s 时温升在 0 和 60 K 之间持续交替，步长为 40 s 时偏差的绝对值无限增大，而精确的一步在每个采样点都落在真实曲线上。每个库函数的结果都与它所重复的手工计算一致：`c2d` 与闭式解一致，`step_response` 与矩阵指数一致，`linearize` 和 `jacobian` 与 SymPy 的分数一致，`step_info` 与超调量的闭式解一致。当摆杆倾斜 12°、从静止出发且没有外力时，CartPole 线性模型对角加速度的预测误差约为 1%。副本数从 9 减到 6 时，线性模型把排队等待时间低估了约 11%。

## 本站相关内容 {#elsewhere}

[微积分，模块 13](../calculus/module_13_ZH.html#euler) 介绍了欧拉方法，[其中龙格-库塔方法一节](../calculus/module_13_ZH.html#rk4)介绍了 `NonlinearPlant` 内部的积分方法，[其中的冷却定律](../calculus/module_13_ZH.html#cooling)就是处理器的模型，[其中的二阶方程](../calculus/module_13_ZH.html#second-order)就是 $\zeta$ 和 $\omega_n$ 背后的阻尼弹簧。[计算机科学与人工智能的数学基础，模块 17](../math/module_17_ZH.html#s6) 证明了欧拉方法在什么条件下能让衰减的解保持衰减。[微积分，模块 15](../calculus/module_15_ZH.html#taylor-polynomials) 建立了泰勒多项式，线性化就是把它截断到一阶项；[线性代数，模块 9](../linear-algebra/module_09_ZH.html#eigenpairs) 建立了特征值和对角化，用它们可以把状态空间模型分解成模态。在本系列中，模块 1 未加推导地使用了这些模型；[模块 3](module_03_ZH.html#complex) 介绍振荡模态的复特征值以及传递函数；模块 7 推导 `c2d_zoh`；模块 8 在 CartPole 的线性模型上做设计。

## 练习 {#exercises}

:::: exercise 功率阶跃后的处理器 {#ex-2-1} ★
处理器（$\tau=15$ s，$R=0.3$ K/W）原先处于热平衡状态，此时功率阶跃增加 100 W。(a) 最终温升是多少？10 s 后的温升是多少？何时进入终值的 2% 以内？(b) 一个固件回路每 20 s 用欧拉方法预测一次温度。它在 20、40 和 60 s 后预测的值是多少？真实值又是多少？(c) 哪些欧拉步长会使偏差衰减？其中哪些使偏差衰减且不交替变号？
::: solution
(a) $0.3\times100=30$ K。10 s 后为 $30\,(1-e^{-10/15})=14.60$ K。$15\ln50=58.68$ s 后进入 2% 以内。

(b) 欧拉方法的一步是 $x_{k+1}=(1-20/15)\,x_k+(20/15)\times30$，即 $x_{k+1}=-x_k/3+40$。从 0 开始，它依次预测 40 K、26.67 K、31.11 K：第一步就越过了最终的 30 K，而真实响应从不会这样。真实值为 $30\,(1-e^{-4/3})=22.09$ K、$30\,(1-e^{-8/3})=27.92$ K 和 $30\,(1-e^{-4})=29.45$ K。

(c) $h<2\tau=30$ s 时稳定；$h\le\tau=15$ s 时不交替，此时因子 $1-h/\tau$ 不为负。
```check
same(Rational(3, 10)*100, 30)
rounds(30*(1 - exp(-Rational(10, 15))), "14.60")
rounds(15*log(50), "58.68")
xe_ = [0]
for _ in range(3):
    xe_.append((1 - Rational(20, 15))*xe_[-1] + Rational(20, 15)*30)
same(xe_[1:], [40, Rational(80, 3), Rational(280, 9)])
rounds(Rational(80, 3), "26.67")
rounds(Rational(280, 9), "31.11")
rounds(30*(1 - exp(-Rational(4, 3))), "22.09")
rounds(30*(1 - exp(-Rational(8, 3))), "27.92")
rounds(30*(1 - exp(-4)), "29.45")
holds(1 - Rational(15, 15) >= 0)
```
:::
::::

:::: exercise 用 ζ 和 ω_n 整定 CartPole 的平衡 {#ex-2-2} ★★
模块 1 用 $u=30\,\theta+5\,\dot\theta$ 让 CartPole 的摆杆保持直立。(a) 利用线性模型 $\ddot\theta=a_\theta\theta+b_\theta u$，把闭环写成 $\ddot\theta+2\zeta\omega_n\dot\theta+\omega_n^2\theta=0$ 的形式，求 $\omega_n$ 和 $\zeta$。(b) 为 $\omega_n=6$ rad/s、$\zeta=0.7$ 选取 $u=k_p\theta+k_d\dot\theta$ 中的 $k_p$ 和 $k_d$。(c) 模块 1 的仿真发现，角度从 1.12 s 起保持在 0.001 rad 以内，即初始 0.05 rad 的 2%。把它与 $4/(\zeta\omega_n)$ 比较，并估计新增益下的同一时间。
::: solution
(a) $\ddot\theta=(a_\theta+b_\theta k_p)\theta+b_\theta k_d\dot\theta$，所以 $\omega_n^2=-(a_\theta+b_\theta k_p)=(60/41)\times30-3234/205\approx28.127$，$\omega_n=5.303$ rad/s；$2\zeta\omega_n=-b_\theta k_d=7.317$，$\zeta=0.690$。

(b) $k_p=(\omega_n^2+a_\theta)/|b_\theta|=(36+3{,}234/205)\times41/60=35.38$ N/rad，$k_d=2\zeta\omega_n/|b_\theta|=8.4\times41/60=5.74$ N·s/rad，两者在这些位数上都是精确的。

(c) $4/(0.690\times5.303)=1.09$ s，接近仿真得到的 1.12 s。这是一个估计；对线性模型，包络线给出上界 $\ln\big(50/\sqrt{1-\zeta^2}\big)/(\zeta\omega_n)=1.16$ s，而在非线性模型上用 Gymnasium 的欧拉步做的仿真介于两者之间。对新增益，$4/(0.7\times6)=0.95$ s。
```check
ath2_, bth2_ = Rational(3234, 205), Rational(-60, 41)
wn2_ = -(ath2_ + bth2_*30)
rounds(wn2_, "28.127")
rounds(sqrt(wn2_), "5.303")
rounds(-bth2_*5, "7.317")
zz_ = -bth2_*5/(2*sqrt(wn2_))
rounds(zz_, "0.690")
kp2_ = (36 + ath2_)/(-bth2_)
kd2_ = Rational(2*7*6, 10)/(-bth2_)
same(kp2_, Rational(3538, 100))
same(kd2_, Rational(574, 100))
same(-(ath2_ + bth2_*kp2_), 36)
same(-bth2_*kd2_, Rational(84, 10))
rounds(4/(zz_*sqrt(wn2_)), "1.09")
rounds(log(50/sqrt(1 - zz_**2))/(zz_*sqrt(wn2_)), "1.16")
holds(4/(zz_*sqrt(wn2_)) < Rational(112, 100) < log(50/sqrt(1 - zz_**2))/(zz_*sqrt(wn2_)))   # Module 1's 1.12 s lies between
rounds(Rational(4, 1)/(Rational(7, 10)*6), "0.95")
same(Rational(2, 100)*Rational(5, 100), Rational(1, 1000))
```
:::
::::

:::: exercise 快模态如何限制欧拉法的步长 {#ex-2-3} ★★★
(a) 假设 $A$ 有一组由实特征向量组成的基，且 $h>0$。证明：$\dot x=Ax$ 的欧拉步 $x_{k+1}=(I+hA)\,x_k$ 把 $A$ 的每个模态乘以 $1+h\lambda_i$，而精确的一步把它乘以 $e^{\lambda_ih}$；并由此推出，对负实特征值，欧拉步稳定当且仅当对每个 $i$ 都有 $h<2/|\lambda_i|$。(b) 对直流电机，求稳定欧拉步长的上限，并与决定响应的时间常数比较。在 $h=0.1$ s 时比较欧拉方法的因子与精确因子。(c) $h$ 要多短，慢模态的欧拉因子才能与精确因子相差 1% 以内？
::: solution
(a) 由 $A=V\Lambda V^{-1}$ 得 $I+hA=V(I+h\Lambda)V^{-1}$，所以 $(I+hA)^k=V(I+h\Lambda)^kV^{-1}$：在特征向量坐标下，每一步把每个模态乘以 $1+h\lambda_i$，而 $e^{Ah}=Ve^{\Lambda h}V^{-1}$ 把它乘以 $e^{\lambda_ih}$。$\lambda_i<0$ 的模态在欧拉步下衰减，当且仅当 $|1+h\lambda_i|<1$，即 $0<h<2/|\lambda_i|$；只要这对最大的 $|\lambda_i|$ 成立，所有模态都衰减。

(b) 快模态 $\lambda=-9.9975$ 决定了上限：$h<2/9.9975=0.2001$ s。响应由时间常数为 0.4994 s 的慢模态决定，在 2.066 s 时稳定下来，然而半秒后就几乎消失的快模态，却把欧拉步长的上限限制在约 0.2 s。其实 $h=0.2$ s 仍在稳定区间内，只是离边界很近。当快速衰减的模态迫使显式方法采用远比慢响应的精度要求更小的步长时，我们称这个问题具有**刚性**（stiffness）。在 $h=0.1$ s 时，慢模态的欧拉因子为 0.7997，精确值为 0.8185；快模态的欧拉因子为 0.0003，精确值为 0.3680。`c2d_zoh` 的精确一步没有这样的限制。

(c) 记 $s=|\lambda|h$，欧拉因子的相对误差为 $\big(e^{-s}-(1-s)\big)/e^{-s}=1-(1-s)\,e^{s}$，它在 $s=0.1352$ 时达到 1%，所以 $h\le0.1352/2.0025=0.0675$ s：约为慢时间常数的七分之一，才换来每步 1% 的精度。
```check
Ad3_ = Matrix([[-10, 1], [-Rational(2, 100), -2]])
ls_, lf_ = -6 + sqrt(Rational(1598, 100)), -6 - sqrt(Rational(1598, 100))
same(sorted(Ad3_.eigenvals(multiple=True), key=lambda v: float(v)), [lf_, ls_])
P3_, D3_ = Ad3_.diagonalize()
hs_ = symbols('h_s', positive=True)
same(simplify((eye(2) + hs_*Ad3_) - P3_*(eye(2) + hs_*D3_)*P3_.inv()), zeros(2, 2))
rounds(-2/lf_, "0.2001")
rounds(-1/ls_, "0.4994")
rounds(1 + Rational(1, 10)*ls_, "0.7997")
rounds(exp(Rational(1, 10)*ls_), "0.8185")
rounds(1 + Rational(1, 10)*lf_, "0.0003")
rounds(exp(Rational(1, 10)*lf_), "0.3680")
s3_ = nsolve(1 - (1 - t)*exp(t) - Rational(1, 100), t, 0.1)
rounds(s3_, "0.1352")
rounds(s3_/(-ls_), "0.0675")
rounds((-1/ls_)/(s3_/(-ls_)), "7.4")
```
:::
::::

## 自测 {#quiz}

```quiz
? 系统 $15\dot y+y=u$ 从静止状态受到阶跃输入。15 s 后它完成了最终变化量的多少？
- [ ] 50%
- [x] 63.2%
- [ ] 90%
> $1-e^{-1}=0.632$。它在 $\tau\ln10=2.30\,\tau$ 时达到 90%，从 $\tau\ln50=3.91\,\tau$ 起保持在 2% 以内。

? 两个无零点的标准二阶系统都有 $\zeta=0.3$；一个的 $\omega_n=2$ rad/s，另一个为 20 rad/s。它们从静止状态出发的单位阶跃响应相比如何？
- [x] 超调量相同，都是 37.23%；较快的那个达到峰值的时间只有十分之一，在 0.165 s
- [ ] 较快的那个超调量只有十分之一
- [ ] 较快的那个超调更多，因为它动得更快
> 超调量 $e^{-\pi\zeta/\sqrt{1-\zeta^2}}$ 只取决于 $\zeta$；$\omega_n$ 缩放时间。

? CartPole 的线性模型有特征值 0、0、−3.97 和 3.97。3.97 说明了什么？
- [x] 在接近竖直时，角度的不稳定模态按 $e^{3.97t}$ 增长，每 0.175 s 翻一倍
- [ ] 摆杆以 3.97 s 的周期摆动
- [ ] 小车速度以 $1/3.97$ s 的时间常数衰减
> 正的实特征值对应一个增长的模态；翻倍时间为 $\ln2/3.97$。
```
