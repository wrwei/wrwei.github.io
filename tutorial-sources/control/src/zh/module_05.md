---
title: 频率响应
part: 2
minutes: 90
needs: 模块 3（复数、传递函数、极点）；[AI 与大语言模型的数学基础，模块 16](../ai-maths/module_16_ZH.html) 会有帮助
lead: 稳定的线性时不变系统对正弦输入的稳态响应由一个复数决定。学习用它求出各频率上的幅值变化和相移，根据极点与零点手绘伯德图，判断系统的响应速度和滤波效果。
goals:
  - 由 $G(j\omega)$ 预测稳定系统对正弦输入的稳态响应，并用仿真加以验证；功率每 60 s 摆动 ±20 W 的 CPU 封装，温度摆动 ±3.22 K，比功率滞后 9.59 s
  - 根据极点和零点手工画出伯德图，包括转折频率、斜率和转折频率处的修正，并知道直线在哪里会误导人
  - 求出系统的带宽并把它与上升时间联系起来；把频率响应理解为冲激响应的傅里叶变换，于是时域中的卷积变成频域中的乘法
---

前面许多例子都用了阶跃，而真实输入变化多样。流量随一天的时段起落，批处理作业在重负载和轻负载阶段之间交替，汽车一个坡接一个坡地开，传感器叠加的抖动比它测量的任何东西都快得多。本课给稳定的线性时不变系统输入最简单的周期信号，即正弦信号（sinusoid），并发现一旦起始的暂态（transient）消失，响应总是同一频率的正弦信号，只是被缩放和平移，缩放和平移的量由一个复数 $G(j\omega)$ 给出。像 Bode 那样把这些数画成频率的函数，就得到一幅图：我们可以根据极点和零点手工画出这幅图，用它判断系统的响应速度。完整的频率响应还可以用来预测系统对一般输入的零状态响应：线性时不变系统的零状态响应是输入与冲激响应的卷积，而傅里叶变换把卷积变成逐个频率的乘法。模块 6 从同一幅图上读出稳定裕度。

## 正弦输入，正弦输出 {#sinusoid}

取一个单输入、单输出的稳定系统 $\dot x=Ax+Bu$，$y=Cx+Du$，用复指数 $u(t)=e^{j\omega t}$ 驱动它；这个点以每秒 $\omega$ 弧度的速度沿单位圆旋转（模块 3）。试取同样形式的状态 $x(t)=Xe^{j\omega t}$。于是 $\dot x=j\omega Xe^{j\omega t}$，状态方程变为 $j\omega X=AX+B$，所以
$$
X=(j\omega I-A)^{-1}B .
$$
输出为 $y(t)=G(j\omega)\,e^{j\omega t}$，其中
$$
G(j\omega)=C(j\omega I-A)^{-1}B+D,
$$
即模块 3 的传递函数在 $s=j\omega$ 处的值。这个逆矩阵存在，因为 $j\omega$ 不是稳定矩阵 $A$ 的特征值。任何其他解与这个解相差 $\dot x=Ax$ 的一个解，即 $e^{At}(x(0)-X)$，它会消失，因为 $A$ 的每个特征值的实部都为负。所以无论初始状态如何，输出都趋于 $G(j\omega)e^{j\omega t}$。

实输入 $\sin\omega t$ 是 $e^{j\omega t}$ 的虚部。由于 $A$、$B$、$C$ 和 $D$ 都是实的，对虚部的响应就是响应的虚部。记 $G(j\omega)=|G(j\omega)|\,e^{j\varphi}$，
$$
y_{\mathrm{ss}}(t)=|G(j\omega)|\sin(\omega t+\varphi).
$$
这就是**频率响应**（frequency response）。它的**增益**（gain）$|G(j\omega)|$ 缩放幅值，它的**相位**（phase）$\varphi=\arg G(j\omega)$ 平移正弦信号；负的相位表示滞后 $-\varphi/\omega$ 秒。若 $G(j\omega)=0$，则稳态正弦分量为零，相位无定义。线性**时不变**系统的稳态响应不会产生新频率。即使系统是线性的，随时间变化的增益也可能引入新频率。只有暂态取决于系统从哪里出发。

::: example 周期负载下的 CPU 温度
`thermal()` 的 CPU 封装满足 $C_{\mathrm{th}}\dot T=P-T/R$，其中 $T$ 是它高出环境的温度，$R=0.3$ K/W，$C_{\mathrm{th}}=50$ J/K，所以 $G(s)=R/(RC_{\mathrm{th}}s+1)=0.3/(15s+1)$，单位为开尔文每瓦。某个作业交替改变负载，使功率为 $P(t)=40+20\sin(2\pi t/60)$ W，周期为 60 s。恒定部分使封装升温 $0.3\times40=12$ K。摆动部分的 $\omega=2\pi/60=0.1047$ rad/s，$\omega RC_{\mathrm{th}}=\pi/2$，所以 $|G(j\omega)|=0.3/\sqrt{1+\pi^2/4}=0.1611$ K/W：温度摆动 ±3.22 K，而不是 ±20 W 的缓慢摆动所产生的 ±6 K。相位为 $-\arctan(\pi/2)=-57.52°$，所以最热的时刻出现在功率峰值之后 9.59 s。封装的热容减弱了温度波动，也使温度变化滞后于负载变化。暂态按 $e^{-t/15}$ 衰减：75 s 即五个时间常数之后，只剩下 $e^{-5}=0.0067$。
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

代码示例用三种方法验证这一点：用公式，用 python-control，以及把正弦输入仿真到暂态消失，再用最小二乘（least squares）拟合它的幅值和相位。仿真藏着一个陷阱。`lsim` 把每个输入采样值保持 $h$ 秒不变，在本例的采样频率下，保持后信号的基频分量比原正弦信号滞后半个采样周期，即 $h/2$：取 $h=0.02$ s，在 0.5 rad/s 处就多出 $0.5\times0.01$ rad，即 0.29°。改为保持每个周期中点的值，就能消除它。采用零阶保持的采样回路在低频下也有约半个采样周期的等效时滞（time delay），模块 6 把它计入回路，模块 7 把它与精确的采样回路作比较。
```check
rounds(Rational(1, 2)*Rational(2, 100)/2*180/pi, "0.29")
```

## 手工画伯德图 {#bode}

**伯德图**（Bode plot）以**分贝**（decibel）为单位画出增益 $20\log_{10}|G(j\omega)|$，以度为单位画出相位，横轴都是对数刻度的频率。10 倍是 20 dB，2 倍是 6.02 dB，$1/\sqrt2$ 是 −3.01 dB。取对数后，可把各个因子的增益按分贝相加。把传递函数分解为一个增益、若干积分器以及若干实极点和实零点，后者用它们的**转折频率**（corner frequency）$p_k$ 和 $z_i$ 表示：
$$
G(s)=\frac{K\prod_i(1+s/z_i)}{s^m\prod_k(1+s/p_k)} .
$$
增益相乘，所以它们的对数相加；相位也相加。每个因子的形状都很简单。

- 常数 $K>0$：在每个频率上都是 $20\log_{10}K$ dB，相位恒为 0°。
- 积分器 $1/s$：$|1/(j\omega)|=1/\omega$，是一条每十倍频程（decade，即频率变为 10 倍）下降 20 dB 的直线，在 1 rad/s 处穿过 0 dB，相位为 −90°。
- 实极点 $1/(1+s/p)$：远低于 $p$ 时接近 1（0 dB），远高于 $p$ 时接近 $p/\omega$，每十倍频程下降 20 dB。这两条直线，即**渐近线**（asymptote），在转折频率处相交；那里的真实增益是 $1/|1+j|=1/\sqrt2$，比渐近线低 3.01 dB，这是最大的误差。在转折频率的一半和两倍处，误差为 0.97 dB。相位 $-\arctan(\omega/p)$ 在转折频率处为 −45°，低一个十倍频程处为 −5.71°，高一个十倍频程处为 −84.29°；草图把它画成一条直线，从 $p/10$ 处的 0° 到 $10p$ 处的 −90°。
- 实零点 $1+s/z$：形状相同但上下翻转，每十倍频程上升 20 dB，在转折频率处相位为 +45°。右半平面的零点 $1-s/z$ 增益相同，相位却与极点的一样：它增加滞后。模块 6 会遇到时滞，它增加滞后，却完全不改变增益。
- 一对复极点 $\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$：远低于 $\omega_n$ 时为 0 dB，远高于 $\omega_n$ 时每十倍频程下降 40 dB，在 $\omega_n$ 处相位为 −90°。在 $\omega_n$ 处增益为 $1/(2\zeta)$，所以阻尼小的一对极点会高出渐近线。对二阶参考系统（$\zeta=0.3$，$\omega_n=2$ rad/s），2 rad/s 处的增益为 1.667（4.44 dB），峰值为 1.811 rad/s 处的 1.747（4.85 dB）（练习 5.3）。

画伯德图时，先标出各个转折频率，从低频直线 $K/\omega^m$ 出发，每经过一个一阶实极点的转折频率，斜率就减小 20 dB/十倍频程，每经过一个一阶实零点的转折频率，斜率就增加相同的量。在孤立的一阶转折频率处，极点使曲线比渐近线低约 3 dB，零点则使其高约 3 dB。相位则把各因子的相位相加。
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

::: example 手工画直流电机的伯德图
取 `dc_motor()` 中的参数，电机转速对电压的响应为
$$
\begin{aligned}
G(s)&=\frac{K}{(Js+b)(Ls+R)+K^2}\\
&=\frac{2}{s^2+12s+20.02} .
\end{aligned}
$$
它的极点是 −2.0025 和 −9.9975：接近电气转折频率 $R/L=2$ rad/s 和机械转折频率 $b/J=10$ rad/s，被耦合项 $K^2=10^{-4}$ 稍稍拉近。它在零频率处的增益为 $2/20.02=0.0999$，即 −20.01 dB。草图在 2.0025 rad/s 之前平直地保持在 −20.01 dB，然后每十倍频程下降 20 dB，在 9.9975 rad/s 处到达 −33.98 dB，此后每十倍频程下降 40 dB，在 100 rad/s 处到达 −73.98 dB。与精确值对比：

| ω (rad/s) | 草图 | 精确值 | 相位 |
|---|---|---|---|
| 0.2 | −20.01 dB | −20.05 dB | −6.85° |
| 2.0025 | −20.01 dB | −23.19 dB | −56.33° |
| 9.9975 | −33.98 dB | −37.16 dB | −123.67° |
| 100 | −73.98 dB | −74.02 dB | −173.14° |

草图在每个转折频率处都高出 3.18 dB，其中 3.01 dB 来自该转折频率自身的极点，0.17 dB 来自另一个极点；在相距一个十倍频程处高出 0.04 dB。在每个转折频率处，相位是自身极点贡献的 −45° 加上另一个极点的份额，在第一个转折频率处，后者为 $-\arctan(2.0025/9.9975)=-11.33°$。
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

::: example 直线误导人的地方
模块 6 的主线回路是 $L(s)=2/(s+1)^3$：增益 2（6.02 dB），以及位于同一转折频率 1 rad/s 的三个极点。草图在 1 rad/s 之前平直地保持在 6.02 dB，然后每十倍频程下降 60 dB，在 $2/\omega^3=1$ 即 $2^{1/3}=1.260$ rad/s 处穿过 0 dB。精确增益 $2/(1+\omega^2)^{3/2}$ 在 $\omega=\sqrt{2^{2/3}-1}=0.7664$ rad/s 处达到 1。在三重转折频率处，曲线比直线低 $3\times3.01=9.03$ dB，从直线读出的穿越频率（crossover frequency）高了 64%。相位 $-3\arctan\omega$ 在 0.7664 rad/s 处为 −112.40°，在转折频率处为 −135°，在 $\sqrt3=1.732$ rad/s 处为 −180°，那里的增益为 $2/8=0.25$（−12.04 dB）。模块 6 正是在这两个频率处读出回路的相位裕度（phase margin）$180°-112.40°=67.60°$ 和增益裕度（gain margin）$1/0.25=4$。还有一个陷阱：python-control 的 `frequency_response` 返回的相位被折回 −180° 到 180° 的区间，所以在相位为 −190.30° 的 2 rad/s 处，它报告 169.70°。要像演示那样，在细密的网格上用 `np.unwrap` 从低频开始展开相位。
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
这个演示针对所选的 $G$ 画出 $L(s)=Ke^{-s\tau}G(s)$ 的伯德图，旁边是它的奈奎斯特图（Nyquist plot）和闭环的阶跃响应。默认设置就是例题中的回路：三个惯性环节（“三个一阶滞后 1/(s + 1)³”），$K=2$，$\tau=0$。用它检验草图。幅值从 6.02 dB 开始，在 1 rad/s 处弯折，然后每十倍频程下降 60 dB；读数 $\omega_{gc}$ 是 0.7664 rad/s，而不是直线给出的 1.260，相位在 $\omega_{pc}=1.732$ rad/s 处到达 −180°，那里增益裕度的读数为 4（12.04 dB）。增大 $K$：幅值曲线上移该倍数的 $20\log_{10}$，相位曲线保持不动，$\omega_{gc}$ 右移。选择积分器（“积分器 1/s”）：它的幅值是一条每十倍频程下降 20 dB 的直线，在 $\omega=K$ 处穿过 0 dB，相位平直地保持在 −90°。然后增大时滞 $\tau$（“时滞 τ”）。它对幅值有什么影响？对相位呢？
:::

## 带宽与傅里叶视角 {#bandwidth}

对这里的低通系统，**带宽**（bandwidth）$\omega_{bw}$ 是增益降到零频率处数值的 $1/\sqrt2$、即下降 3.01 dB 时的最小正频率。此时功率增益降至直流值的一半。衰减是渐进的，略高于此频率的正弦输入仍能产生明显的输出。对闭环 $T=L/(1+L)$，带宽说明回路跟随参考值有多快。一阶系统 $1/(\tau s+1)$ 的带宽恰好是 $\omega_{bw}=1/\tau$，它从 10% 到 90% 的上升时间（rise time）是 $\tau\ln9=2.197\tau$，所以无论 $\tau$ 取何值，都有 $t_r\,\omega_{bw}=\ln9$。CPU 封装的 $\omega_{bw}=1/15=0.0667$ rad/s，上升时间为 33.0 s。python-control 的 `bandwidth` 寻找恰好 3 dB 的下降，即 $10^{-3/20}=0.70795$ 倍而不是 $1/\sqrt2=0.70711$ 倍，所以对同一个模型它返回 0.06651 rad/s，低 0.24%。两者都是带宽；要说明你指的是哪一个。

二阶参考系统是 $L(s)=4/(s(s+1.2))$ 的闭环：$T=L/(1+L)=4/(s^2+1.2s+4)$。它的带宽为 2.907 rad/s，仿真得到的上升时间为 0.661 s，所以 $t_r\,\omega_{bw}=1.92$，与一阶系统的值相近。这个回路的增益穿越频率（gain crossover frequency），即 $|L|=1$ 处，为 1.829 rad/s，带宽是它的 1.59 倍。两者很接近，所以设计者通过穿越频率来设定回路的速度，模块 6 在给带时滞的回路设定上限时就是这样做的。同一个回路还说明了反馈能滤掉什么。加在输出端的扰动乘以 $S=1/(1+L)$ 后到达输出（模块 6 推导这一点），而这里只有在 $\sqrt2=1.414$ rad/s 以下才有 $|S(j\omega)|<1$。比这更慢的扰动被削弱；更快的扰动被放大，在 2.15 rad/s 附近最多放大到 1.995 倍，之后 $|S|$ 才回到 1。本例中扰动得到抑制的频段远窄于跟踪带宽。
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

为什么频率响应能描述稳定线性时不变系统的零状态响应？因为线性时不变系统计算的是卷积。它的**冲激响应**（impulse response）$g(t)=Ce^{At}B$（取 $D=0$）是它在 $t=0$ 受到单位冲激后的输出。任何输入都是平移、缩放后的冲激之和，所以由线性和时不变性，从静止开始的输出就是以同样方式平移、缩放的冲激响应之和：
$$
y(t)=\int_0^t g(t-\sigma)\,u(\sigma)\,d\sigma=(g*u)(t),
$$
即**卷积**（convolution）。从遥远的过去起就输入 $e^{j\omega t}$，并作代换 $\sigma\to t-\sigma$：
$$
y(t)=\Big(\int_0^\infty g(\sigma)e^{-j\omega\sigma}\,d\sigma\Big)e^{j\omega t}.
$$
括号里的就是 $G(j\omega)$。频率响应是冲激响应的傅里叶变换（Fourier transform），每个复指数都是这个卷积的特征函数（eigenfunction），特征值为 $G(j\omega)$。这些是 [AI 与大语言模型的数学基础，模块 16](../ai-maths/module_16_ZH.html#fourier) 中离散结论的连续形式：每个 $e^{2\pi ikn/N}$ 都是每个循环卷积的特征向量，卷积的变换等于变换的乘积。对从静止开始的绝对可积输入，有 $Y(j\omega)=G(j\omega)U(j\omega)$。在傅里叶反演成立时，可把输入分解成正弦信号，在各自的频率上用 $G(j\omega)$ 缩放并平移每一个，再把它们加起来。
```check
g_ = Rational(1, 50)*exp(-t/15)
same(integrate(g_*exp(-a*t), (t, 0, oo), conds='none'), Rational(3, 10)/(15*a + 1))
same((Rational(3, 10)/(15*a + 1)).subs(a, I*w), Rational(3, 10)/(1 + 15*I*w))
```

::: example 切换的负载
实际作业的负载常在不同水平之间切换。让封装的功率在 50 W（持续 30 s）和 30 W（持续 30 s）之间交替：这是围绕 40 W、幅度 ±10 W、周期 60 s 的方波（square wave）。它的傅里叶级数（Fourier series）是 $40+\frac{40}{\pi}\sum_{k\ge 1,\ k\ \mathrm{odd}}\frac{\sin k\omega t}{k}$，其中 $\omega=2\pi/60$；$k=1,3,5$ 的谐波（harmonic）分别为 ±12.732 W、±4.244 W 和 ±2.546 W。每个谐波都经过 $|G(jk\omega)|=0.3/\sqrt{1+(k\pi/2)^2}$，所以温度的谐波为 ±2.0513 K、±0.2643 K 和 ±0.0965 K。方波的谐波按 $1/k$ 衰减，温升的高次谐波幅值则按 $1/k^2$ 的量级衰减，因为在远高于转折频率时，封装的增益近似与 $k$ 成反比。将各谐波按相位叠加，在功率从 50 W 切换到 30 W 的瞬间得到温升峰值，比平均温升 12 K 高 2.2848 K。时域给出同样的结果。在功率较高的半个周期里，温升以 15 s 的时间常数趋向 $0.3\times50=15$ K，所以摆幅 $\pm a$ 满足 $15-(15-12+a)e^{-2}=12+a$，由此得 $a=3(1-e^{-2})/(1+e^{-2})=3\tanh1=2.2848$ K。代码示例仿真这个切换的负载，将输入采样序列与单个保持采样值产生的响应作卷积，求得同一个输出，分别直接计算和通过 FFT 计算，并对 100,000 个谐波求和。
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

::: compute 频率响应，三种方法检验
代码块从本系列的库 `loops.py` 复制而来：`as_ss`、`c2d_zoh`、`lsim`、`step_response`、`step_metrics`、`tf_eval`、`dcgain`、`freqresp`、`thermal` 和 `dc_motor`。本课新增的有：`ss_freqresp`，计算 $C(j\omega I-A)^{-1}B+D$；`sine_response`，把正弦输入仿真到稳态，并用最小二乘拟合幅值和相位；`bode_asymptotes`，即直线草图；以及 `bandwidth`。代码块打印：(1) CPU 封装在四个频率上的增益和相位，分别用手算、python-control 和仿真求出，以及保持采样值带来的额外滞后；(2) 直流电机和 $2/(s+1)^3$ 的手绘草图，与精确曲线和 python-control 对照；(3) 带宽、上升时间，以及二阶参考系统所对应回路的穿越频率和灵敏度；(4) 用仿真、卷积和谐波三种方法得到的切换负载响应，以及冲激响应的傅里叶变换。运行约需 6 秒。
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

第一张表的每一列在所示位数上都一致：公式、python-control 和 300 s 后拟合的仿真正弦响应给出相同的增益和相位，而传递函数等于状态空间公式 $C(j\omega I-A)^{-1}B+D$。在每个采样周期的起点而不是中点保持输入，会增加等于 $\omega h/2$ 的滞后，这就是保持采样值带来的半个采样周期的时滞。草图与直流电机精确曲线的差距在 3.18 dB 以内，最差的是在转折频率处；而对 $2/(s+1)^3$ 的三重转折频率，草图把穿越频率放错了 64%，python-control 折回后的相位读数为 169.70°，而展开后的相位是 −190.30°。一阶系统的上升时间乘以带宽等于 $\ln 9$；切换负载用仿真、卷积和谐波三种方法得到相同的温度。

## 本站相关内容 {#elsewhere}

[微积分，模块 15](../calculus/module_15_ZH.html#euler-formula) 证明了欧拉公式 $e^{i\theta}=\cos\theta+i\sin\theta$，它把复指数变成本课用到的正弦和余弦（微积分写 $i$ 的地方，控制写 $j$）。[AI 与大语言模型的数学基础，模块 16](../ai-maths/module_16_ZH.html#fourier) 证明了离散傅里叶变换的卷积定理，并发现复指数是每个循环卷积的特征向量；[它的第一节](../ai-maths/module_16_ZH.html#toeplitz)把卷积写成矩阵，代码示例使用脉冲响应（pulse response）的方式正是如此。[线性代数，模块 8](../linear-algebra/module_08_ZH.html#least-squares) 讲解了 `sine_response` 用来读出幅值和相位的最小二乘拟合。[微积分，模块 13](../calculus/module_13_ZH.html#second-order) 求解了有阻尼的弹簧振子，二阶参考系统描述的正是它的运动。在本系列中，模块 3 引入了传递函数及其所需的复数；模块 6 从伯德图和奈奎斯特图上读出增益裕度、相位裕度和灵敏度函数；模块 7 推导保持采样值带来的半个采样周期的时滞。

## 练习 {#exercises}

:::: exercise 油门固定时的坡道 {#ex-5-1} ★
`cruise()` 中的汽车（$m=1{,}200$ kg，$b=60$ N s/m）以固定的油门行驶在起伏的路面上，坡道以力 $d(t)=120\sin(\pi t/10)$ N 推拉它，每 20 s 一个坡。起步阶段的影响消失后，车速的摆幅有多大？车速峰值比力的峰值晚多久？与缓慢变化的力作比较。
::: solution
车速相对于平路稳态车速的偏差 $v$ 满足 $m\dot v=-bv+d$，所以 $G(s)=1/(ms+b)=1/(1{,}200s+60)$，单位为米每秒每牛顿。在 $\omega=\pi/10=0.3142$ rad/s 处，$|G(j\omega)|=1/\sqrt{60^2+(1{,}200\omega)^2}=0.0026196$，所以车速的振幅为 $120\times0.0026196\approx0.314$ m/s。缓慢变化的 ±120 N 的力会使车速振幅接近 $120/60=2$ m/s；坡道出现的频率是转折频率 $b/m=0.05$ rad/s 的 $2\pi$ 倍，汽车的质量把它们的影响除以 $\sqrt{1+4\pi^2}=6.36$。相位为 $-\arctan(1{,}200\omega/60)=-\arctan2\pi=-80.96°$，即滞后 4.50 s：力推得最猛之后将近四分之一个周期，汽车才最快。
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

:::: exercise 手工分析自动扩缩器回路 {#ex-5-2} ★★
模块 4 的 PI 自动扩缩器围绕队列闭合回路，$L(s)=\mu(k_ps+k_i)/s^2$，其中每个副本的服务速率为 $\mu=10$ 个请求/秒，$k_i=0.02$，取 $\zeta=0.7$ 和 $\omega_n=\sqrt{\mu k_i}$ 时 $k_p=2\zeta\omega_n/\mu=0.0626$。把 $L$ 写成伯德图一节中的形式，求出它的转折频率，画出它的增益草图，并从草图上读出增益穿越频率。然后求出精确的穿越频率以及那里的相位。
::: solution
$L(s)=\dfrac{\mu k_i\,(1+s\,k_p/k_i)}{s^2}$：增益 $\mu k_i=0.2$，两个积分器，以及一个转折频率为 $z=k_i/k_p=\omega_n/(2\zeta)=0.3194$ rad/s 的零点。草图先沿 $0.2/\omega^2$ 每十倍频程下降 40 dB，在转折频率处为 5.85 dB，然后沿 $\mu k_p/\omega=0.626/\omega$ 每十倍频程下降 20 dB。单看第一条直线，它会在 $\sqrt{0.2}=0.447$ rad/s 处穿过 0 dB，但转折频率先到，所以草图在第二条直线上、于 0.626 rad/s 处穿过 0 dB。精确地说，$|L|^2=\big((\mu k_p\omega)^2+(\mu k_i)^2\big)/\omega^4=1$ 是 $\omega^2$ 的二次方程，解得
$$
\begin{aligned}
\omega_{gc}^2&=\tfrac12\Big((\mu k_p)^2\\
&\quad+\sqrt{(\mu k_p)^4+4(\mu k_i)^2}\Big),
\end{aligned}
$$
所以 $\omega_{gc}=0.690$ rad/s，草图低了 9%。那里的相位是 $-180°+\arctan(\omega_{gc}/z)=-114.84°$。模块 6 读出相位裕度 65.16°，并追问多大的时滞会把它耗尽。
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

:::: exercise 二阶系统的谐振与带宽 {#ex-5-3} ★★★
设 $\zeta>0$，$\omega_n>0$。对 $G(s)=\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$，用 $\zeta$ 和 $\omega_n$ 的公式表示最大增益所在的频率、最大增益和带宽。对二阶参考系统 $\zeta=0.3$、$\omega_n=2$ rad/s 求出它们的值。阻尼比取哪些值时根本没有峰值？
::: solution
$|G(j\omega)|^2=\omega_n^4/D(\omega^2)$，其中 $D(x)=(\omega_n^2-x)^2+4\zeta^2\omega_n^2x$。$D$ 最小处增益最大：$D'(x)=-2(\omega_n^2-x)+4\zeta^2\omega_n^2=0$ 的解为 $x=\omega_n^2(1-2\zeta^2)$。所以当 $0<\zeta<1/\sqrt2$ 时有
$$
\begin{aligned}
\omega_r&=\omega_n\sqrt{1-2\zeta^2},\\
M_r&=\frac{1}{2\zeta\sqrt{1-\zeta^2}},
\end{aligned}
$$
因为 $D(\omega_r^2)=4\zeta^2\omega_n^4(1-\zeta^2)$。对参考系统，$\omega_r=1.811$ rad/s，$M_r=1.747$（4.85 dB）。只有当 $1-2\zeta^2>0$ 时，最小值才位于正频率处；当 $\zeta\ge1/\sqrt2=0.707$ 时，增益从一开始就下降，最大值 $G(0)=1$ 在零频率处取得。带宽满足 $D(x)=2\omega_n^4$，即 $x^2-2\omega_n^2(1-2\zeta^2)x-\omega_n^4=0$，它的正根给出
$$
\begin{aligned}
\omega_{bw}&=\omega_n\sqrt{a+\sqrt{a^2+1}},\\
a&=1-2\zeta^2,
\end{aligned}
$$
对参考系统为 2.907 rad/s，与代码示例搜索得到的结果相同。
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

## 自测 {#quiz}

```quiz
? 某稳定的线性时不变系统有 $G(j0.5)=0.2\,e^{-j\pi/3}$，用 $3\sin(0.5t)$ 驱动它。暂态消失后，输出是什么？
- [x] $0.6\sin(0.5t-\pi/3)$，一个比输入滞后 2.09 s 的正弦信号
- [ ] $0.6\sin(0.5t)$，60 s 后出现一次相位跳变
- [ ] 0.5 rad/s 及其谐波上的若干正弦信号之和
> 增益把幅值乘以 0.2，相位把正弦信号平移 $-\pi/3$，即滞后 $(\pi/3)/0.5$ 秒。线性时不变系统的稳态响应不会产生新的频率。

? 在极点因子 $1/(1+s/p)$（$p>0$）的转折频率处，精确的伯德曲线离直线草图有多远？
- [x] 比草图低 3.01 dB，相位为 −45°
- [ ] 正好在草图上，相位为 −90°
- [ ] 比草图低 6.02 dB，相位为 −45°
> $|1/(1+j)|=1/\sqrt2$，即 −3.01 dB，且 $\arg 1/(1+j)=-45°$。在三重转折频率处，误差累加到 9.03 dB。

? 为什么只要知道 $G(j\omega)$ 就能确定稳定的线性时不变系统对绝对可积输入的零状态响应？
- [ ] 因为所有值得关心的输入都是正弦信号
- [x] 因为输出是输入与冲激响应的卷积，而冲激响应的傅里叶变换是 $G(j\omega)$，所以输入的每个频率分量各自被缩放和平移
- [ ] 因为稳定系统的极点位于虚轴上
> 傅里叶变换把卷积化为乘法，$Y(j\omega)=G(j\omega)U(j\omega)$。非零初始状态还可能引入额外的暂态。
```
