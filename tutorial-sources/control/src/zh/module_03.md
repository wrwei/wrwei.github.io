---
title: 传递函数与极点
part: 1
minutes: 90
needs: 模块 1 和 2；[微积分，模块 13](../calculus/module_13_ZH.html)；[线性代数，模块 9](../linear-algebra/module_09_ZH.html)
lead: 把线性模型变成传递函数，从极点在复平面上的位置读出系统的行为，并只凭一个多项式的系数判断回路是否稳定。
goals:
  - 进行复数运算，并从极点在 s 平面上的位置读出它的衰减速率和频率
  - 用拉普拉斯变换、用 SymPy 以及从状态空间模型求传递函数，把它们的极点与状态矩阵的特征值对照检验，并且只在终值定理适用时读取终值
  - 用方框图代数和劳斯-赫尔维茨判据判断稳定性；回路 $L=K/(s+1)^3$ 恰好在 $-1<K<8$ 时稳定，在 $K=8$ 时以 $\sqrt3=1.732$ rad/s 振荡
---

模块 2 用微分方程或状态空间模型描述动态系统，并通过仿真回答关于它的问题。设计却需要在仿真之前就得到答案：这个回路会不会稳定下来，有多快，停在什么值上，增益取哪些值时它保持稳定？本课给线性系统第二种描述，用代数回答这些问题。拉普拉斯变换（Laplace transform）让我们能从零初始条件下的线性常系数微分方程求出两个多项式之比，即系统的**传递函数**（transfer function）。把系统串联起来或接成回路，就变成这些比值的乘除；约去公因子后，分母的根，即**极点**（pole），决定系统的行为。极点通常是复数（complex number），而本系列前面的内容都用不到复数，所以本课先讲控制用到的那部分复数知识。接着用三种方法求传递函数（查表、用 SymPy、从状态空间模型），把它们的极点与状态矩阵的特征值对照检验，并从传递函数读出终值，包括两种读错的情形。最后讲劳斯-赫尔维茨判据（Routh–Hurwitz test），它不必算出任何一个根，只凭回路多项式的系数就能数出不稳定极点的个数。

## 复数与 s 平面 {#complex}

本系列的二阶参考系统，阻尼比（damping ratio）$\zeta=0.3$，固有角频率（natural frequency）$\omega_n=2$ rad/s，满足 $y''+1.2y'+4y=4u$。在没有输入的方程中试代 $y=e^{rt}$，得到特征方程 $r^2+1.2r+4=0$，求根公式给出 $r=-0.6\pm\tfrac12\sqrt{1.44-16}$：负数的平方根。然而这个系统显然有确定的行为：它一边振荡一边衰减，阶跃响应的超调量（overshoot）为 37.23%。复数能精确描述这种运动。

**复数**是 $z=a+jb$，其中 $a$ 和 $b$ 是实数，$j$ 是满足 $j^2=-1$ 的一个新数。控制工程师写 $j$，因为 $i$ 代表电流；[微积分，模块 15](../calculus/module_15_ZH.html#complex) 写的是 $i$。实数 $a$ 是**实部**（real part）$\operatorname{Re}z$，$b$ 是**虚部**（imaginary part）$\operatorname{Im}z$。复数按实部、虚部分别相加；相乘时像 $j$ 的多项式一样展开，再把 $j^2$ 换成 $-1$：
$$
(a+jb)(c+jd)=(ac-bd)+j(ad+bc).
$$
$z$ 的**共轭**（conjugate）是 $\bar z=a-jb$；除非 $z=0$，$z\bar z=a^2+b^2$ 总是正实数，所以除以 $z$ 就是分子分母同乘 $\bar z$。例如 $(3+4j)(3-4j)=25$，所以 $1/(3+4j)=(3-4j)/25=0.12-0.16j$。

把 $z$ 看作平面上的点 $(a,b)$。它到 0 的距离是**模**（modulus）$|z|=\sqrt{a^2+b^2}$，当 $z\ne0$ 时，从正实轴转到该向量的有向角是**辐角**（argument）$\angle z$，用 `atan2(b, a)` 计算。对 $3+4j$，二者分别是 5 和 0.9273 rad（53.13°）。**欧拉公式**（Euler's formula）
$$
e^{j\theta}=\cos\theta+j\sin\theta,
$$
可以由指数函数、余弦和正弦的泰勒级数推出，[微积分，模块 15](../calculus/module_15_ZH.html#euler-formula) 给出了推导。它把任何非零复数写成极坐标形式 $z=|z|\,e^{j\angle z}$，并让乘法有了几何意义：模相乘，辐角相加后按 $2\pi$ 取模。Python 内置了复数（`3 + 4j`、`abs(z)`），NumPy 的 `np.angle` 给出辐角。

控制只需要其中一个推论。对 $s=\sigma+j\omega$，
$$
e^{st}=e^{\sigma t}\,(\cos\omega t+j\sin\omega t).
$$
实部 $\sigma$ 决定大小 $e^{\sigma t}$：$\sigma<0$ 时衰减，$\sigma>0$ 时增长；虚部 $\omega$ 让它以每秒 $\omega$ 弧度的速度旋转。实系数多项式的根要么是实根，要么是成对的共轭根 $s$ 和 $\bar s$；在实信号中，这两个根对应的项带有共轭的权重 $c$ 和 $\bar c$。它们的和是实数：
$$
ce^{st}+\bar ce^{\bar st}=2|c|\,e^{\sigma t}\cos(\omega t+\angle c).
$$
所以线性系统特征多项式的每个根代表一种运动，而根在复平面上的位置说明是哪一种；控制中把这个复平面称为 **s 平面**（s-plane）。在左半平面（$\sigma<0$），运动以时间常数（time constant）$1/|\sigma|$ 逐渐消失；在右半平面，运动增长；在虚轴上，单根既不增长也不衰减。对标量方程，$m$ 重根 $p$ 给出模态 $t^k e^{pt}$，其中 $0\le k<m$。因此虚轴上的二重根还会给出一个增长的模态。非实根的角频率为 $\lvert\omega\rvert$ rad/s，周期为 $2\pi/\lvert\omega\rvert$。下一节把这些根称为极点。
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

对二阶系统 $\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$，当 $0<\zeta<1$ 时，根为
$$
s=-\zeta\omega_n\pm j\,\omega_n\sqrt{1-\zeta^2}.
$$
它们的模是 $\omega_n$，而 $\zeta$ 是它们与负实轴夹角的余弦。模块 2 的公式说的都是这个位置。把正的虚部记为 $\omega_d=\omega_n\sqrt{1-\zeta^2}$。阶跃响应在半个振荡周期之后，即 $\pi/\omega_d$ 时刻达到峰值；在这段时间里，包络线 $e^{-\zeta\omega_nt}$ 缩小为原来的 $e^{-\pi\zeta\omega_n/\omega_d}$ 倍，这就是超调量。

::: example s 平面上的两个系统
参考系统的极点是 $-0.6\pm1.908j$。它们的模是 2，且 $0.6/2=0.3=\zeta$。包络线 $e^{-0.6t}$ 的时间常数为 1.667 s，振荡频率为 1.908 rad/s，周期为 3.293 s。从极点读出，峰值出现在 $\pi/1.908=1.647$ s，超调量为 $e^{-\pi\times0.6/1.908}=37.23\%$，与模块 2 的公式给出的值相同；代码示例中的仿真在 $t=1.647$ s 时达到峰值 1.3723。

再看模块 1 中的自动扩缩器（autoscaler）。在连续时间模型中，忽略队列长度的非负约束时，队列误差 $q-20$ 满足 $q''=-\mu k_i(q-20)$，其中每个副本每秒处理 $\mu=10$ 个请求，$k_i=0.02$，所以特征方程为 $r^2+0.2=0$，根为 $\pm0.4472j$。它们是虚轴上的一对单根，对应的振荡不会衰减：队列以周期 $2\pi/0.4472=14.05$ s 永远摆动下去（模块 1 的仿真每秒步进一次，约每 13.9 s 完成一个振荡周期：采样使周期略有偏移）。这就是在 s 平面上看到的模块 1 的谜题。队列本身就是积分环节，再用积分型的控制器（controller）去控制它，两个根就都落在虚轴上，而且无论 $k_i>0$ 取什么值都无法让它们离开虚轴。[模块 4](module_04_ZH.html#terms) 加入的比例项可以做到。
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

## 拉普拉斯变换与传递函数 {#laplace}

定义在 $t\ge0$ 上的信号 $f(t)$ 的**拉普拉斯变换**是
$$
F(s)=\int_0^\infty f(t)\,e^{-st}\,dt,
$$
它是复变量 $s$ 的函数，在积分收敛的地方有定义。唯一需要手算的变换是指数函数的变换。对任意复数 $a$，当 $\operatorname{Re}s>\operatorname{Re}a$ 时 $e^{(a-s)t}$ 衰减，于是
$$
\int_0^\infty e^{at}e^{-st}\,dt=\frac{1}{s-a}.
$$
取 $a=0$，就得到单位阶跃的变换 $1/s$；取 $a=\pm j\omega$，再用欧拉公式，就得到正弦和余弦的变换。分部积分给出让这个变换真正有用的法则：
$$
\mathcal L\{f'\}=sF(s)-f(0).
$$
从静止开始时，对信号求导就是把它的变换乘以 $s$，对信号积分就是除以 $s$。信号乘以 $e^{at}$，变换就平移为 $F(s-a)$；信号延迟 $\tau$，变换就乘以 $e^{-s\tau}$（模块 5 和 6 会用到）。

| $f(t)$，$t\ge0$ | $F(s)$ |
|---|---|
| $1$（单位阶跃） | $1/s$ |
| $t$ | $1/s^2$ |
| $e^{at}$ | $1/(s-a)$ |
| $t\,e^{at}$ | $1/(s-a)^2$ |
| $\sin\omega t$ | $\omega/(s^2+\omega^2)$ |
| $\cos\omega t$ | $s/(s^2+\omega^2)$ |
| $e^{at}f(t)$ | $F(s-a)$ |
| $f'(t)$ | $sF(s)-f(0)$ |
| $f(t-\tau)$，在 $\tau$ 之前为零 | $e^{-s\tau}F(s)$ |

SymPy 的 `laplace_transform` 直接计算变换：对 $e^{-2t}\sin3t$，它返回 $3/((s+2)^2+9)$；查表则要两步：先取正弦的变换 $3/(s^2+9)$，再作平移 $s\to s+2$。代码示例用 SymPy 逐行检验这张表。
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

**传递函数。** 对本系列的定速巡航（cruise control）模型 $mv'+bv=u$（$m=1{,}200$ kg，$b=60$ N s/m）从静止开始作变换：$(ms+b)V(s)=U(s)$。比值
$$
G(s)=\frac{V(s)}{U(s)}=\frac{1}{1200s+60}
$$
就是这辆车的**传递函数**：在所有初始条件为零时，输出的变换除以输入的变换。无时滞的有限维线性时不变系统的传递函数是有理函数。对状态空间（state space）模型 $\dot x=Ax+Bu$，$y=Cx+Du$，从静止开始作变换得到 $sX=AX+BU$，所以 $X=(sI-A)^{-1}BU$，且
$$
G(s)=C(sI-A)^{-1}B+D.
$$
$sI-A$ 的逆等于它的伴随矩阵除以它的行列式，所以在约分前可以取 $G$ 的分母为 $\det(sI-A)$，即 $A$ 的特征多项式。约去公因子后，分母的根是 $G$ 的**极点**，分子的根是它的**零点**（zero）。因此每个极点都是 $A$ 的特征值（[线性代数，模块 9](../linear-algebra/module_09_ZH.html#eigenpairs)）：除非分母的某个因子与分子约掉，否则 $A$ 的所有特征值都是极点。对单输入、单输出且 $D=0$ 的系统，分子也来自特征多项式。矩阵行列式引理
$$
\begin{aligned}
&\det(sI-A+BC)\\
&\quad=\det(sI-A)\,\big(1+C(sI-A)^{-1}B\big),
\end{aligned}
$$
给出分子 $\det(sI-A+BC)-\det(sI-A)$，只需调用两次 NumPy 的 `np.poly`。代码示例中的 `ss2tf_siso` 正是这样做的，它在本系列的各个被控对象（plant）上与 SymPy 的 $C(sI-A)^{-1}B$ 和 python-control 的 `ss2tf` 结果一致。

**极点决定稳定性。** 单位阶跃的变换是 $1/s$，所以输出的拉普拉斯变换是 $Y(s)=G(s)/s$。对真有理传递函数 $G$，把 $Y$ 分解成部分分式，注意检查阶跃带来的 $1/s$ 因子是否与零点相消。每一项 $c/(s-p)^k$ 给出**模态**（mode）$c\,t^{k-1}e^{pt}/(k-1)!$。在 $p=0$ 处的单极点给出常数项。如果 $G$ 的每个极点的实部都为负，传递函数就是**稳定**（stable）的：这时由 $G$ 的极点产生的模态都衰减，每个有界输入都产生有界输出。只要有一个极点在右半平面，它的模态就会无限增长。若其余极点都在开左半平面，虚轴上的单极点给出既不增长也不衰减的模态，而频率与之相同的输入会让输出不断增长；这样的系统称为**临界稳定**（marginally stable）。虚轴上的重极点，例如 $1/s^2$ 的二重极点，给出像 $t$ 一样增长的模态，所以系统不稳定。要让零输入下的状态从任意初值衰减到零，$A$ 的每个特征值都必须位于左半平面；零极点相消可能把某个特征值从 $G$ 中隐藏起来，所以手头有状态矩阵时要检查它。零点改变权重 $c$，但不改变模态。若稳定的 $G$ 满足 $G(0)>0$ 且有正实零点 $z$，则阶跃响应必在某个时刻低于零。因为 $\int_0^\infty e^{-zt}y(t)\,dt=G(z)/z=0$，而终值为正。这个负值未必出现在开头。[模块 4](module_04_ZH.html#terms) 的 PI 控制器引入的零点会增大超调量。

::: example 直流电机的衰减模态与倒立摆的增长模态
本系列的直流电机（`dc_motor`）以（转速，电流）为状态，且
$$
A=\begin{bmatrix}-10&1\\-0.02&-2\end{bmatrix},\quad B=\begin{bmatrix}0\\2\end{bmatrix},
$$
$C=\begin{bmatrix}1&0\end{bmatrix}$。于是 $\det(sI-A)=(s+10)(s+2)+0.02=s^2+12s+20.02$，$C(sI-A)^{-1}B=2/(s^2+12s+20.02)$。极点是 $-6\pm\sqrt{15.98}$，即 $-2.0025$ 和 $-9.9975$，正是 $A$ 的特征值。两者都为负，所以电机是稳定的；慢极点起主导作用：它的模态 $e^{-2.0025t}$ 在 $4/2.0025=2.0$ s 后降到初始值的 2% 以下。对 1 V 的阶跃，$Y(s)=2/\big(s(s+2.0025)(s+9.9975)\big)$，部分分式给出
$$
\begin{aligned}
y(t)={}&0.0999-0.1249\,e^{-2.0025t}\\
&+0.0250\,e^{-9.9975t}\ \text{rad/s},
\end{aligned}
$$
代码示例用未舍入的系数把它与仿真对照，两者在小数点后六位一致。

另一种是小车倒立摆（CartPole），即本系列在竖直位置附近线性化的 CartPole 模型（`cartpole_linear`）。从作用在小车上的力到摆杆的角度，它的传递函数 $-1.463s^2/(s^4-15.78s^2)$ 约分后为 $-1.463/(s^2-15.78)$，极点为 $\pm3.972$。模态 $e^{3.972t}$ 增长：一个微小的倾斜每隔 $\ln2/3.972=0.175$ s 就翻一倍。状态矩阵的另外两个特征值都是 0，属于小车的位置和速度，它们在这个传递函数中被约掉了：单看角度看不出它们。模块 8 会让摆杆保持平衡。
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

**终值。** 当 $y(t)$ 稳定下来时，不必求逆变换就能读出它的终值。对这里讨论的严格真有理函数 $Y(s)$，**终值定理**（final-value theorem）指出
$$
\lim_{t\to\infty}y(t)=\lim_{s\to0}sY(s),
$$
前提是 $sY(s)$ 的每个极点的实部都为负。对单位阶跃，$sY(s)=G(s)$，所以稳定系统最终停在 $G(0)$，即它的**直流增益**（DC gain），也就是模块 2 中的稳态增益：单位恒定输入对应的稳态输出。电机是每伏 0.0999 rad/s，汽车是每牛顿 $1/60=0.0167$ m/s，本系列的 CPU 温度模型 $0.3/(15s+1)$ 是每瓦 0.3 K，因此在 40 W 时它最终比环境温度高 12 K。极点条件不满足时，$\lim_{s\to0}sY(s)$ 可能不存在，也可能给出有限值，尽管输出永远不会稳定下来。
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

::: example 终值定理不适用的情形
取模块 1 中对队列误差积分的自动扩缩器 $n'=k_i(q-20)$，被控对象是队列 $q'=\lambda-\mu n$，让到达率从每秒 60 个请求阶跃到每秒 90 个请求。以相对于原平衡点（队列 20，6 个副本）的偏差为变量，从静止开始作变换得到 $sQ=\Lambda-\mu N$ 和 $sN=k_iQ$，所以
$$
Q(s)=\frac{s\,\Lambda(s)}{s^2+\mu k_i},\qquad \Lambda(s)=\frac{30}{s}.
$$
于是 $sQ(s)=30s/(s^2+0.2)$，当 $s\to0$ 时趋于 0：定理“预测”队列会回到目标值。事实并非如此。极点 $\pm0.4472j$ 不在开左半平面内，所以定理不适用。查表求逆，$Q(s)=30/(s^2+0.2)$ 给出 $67.08\sin(0.4472t)$，也就是幅度为 $\pm67.08$ 个请求、永不停止的摆动，代码示例中 200 到 300 s 的仿真显示了这一点。（模块 1 的队列不能低于 0，这个线性模型忽略了这一限制；有了这个下限，队列改为在 0 和 40 之间摆动。）右半平面的极点也会设下同样的陷阱：对 $G=1/(s-1)$ 和单位阶跃，极限给出 $-1$，而输出是 $e^t-1$，在 $t=10$ s 时为 22,025，并且还在增长。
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

## 方框图与劳斯-赫尔维茨判据 {#routh}

传递函数把方框图（block diagram）变成代数。两个系统**串联**时相乘，得 $G_1G_2$；**并联**时相加，得 $G_1+G_2$。在**反馈回路**（feedback loop）中，$G$ 在前向通道，$H$ 在反馈通道，反馈通道的信号被减去，于是由 $E=R-HY$ 和 $Y=GE$ 得 $Y(1+GH)=GR$：
$$
\frac{Y}{R}=\frac{G}{1+GH}.
$$
在模块 1 的不含前馈的基本回路中，控制器 $C$ 驱动被控对象 $P$，测得的输出从参考值（reference）$r$ 中减去。**开环传递函数**（loop transfer function）是 $L=PC$，且
$$
\begin{aligned}
Y&=T\,R, & T&=L/(1+L),\\
E&=S\,R, & S&=1/(1+L),
\end{aligned}
$$
其中 $T$ 是**补灵敏度函数**（complementary sensitivity），$S$ 是**灵敏度函数**（sensitivity），且 $S+T=1$。加在被控对象输入端的扰动（disturbance）$d$ 经由 $PS$ 到达输出。若没有零极点相消，**闭环极点**（closed-loop poles）是 $1+L(s)=0$ 的根。若 $L=n(s)/d(s)$，闭环极点就是 $d(s)+n(s)$ 的根：`tf_feedback` 把这两个多项式相加。

::: example 用比例控制器实现定速巡航
汽车是 $P=1/(1200s+60)$。比例控制器 $C=k_p=540$（每 m/s 的速度误差对应 540 N）给出 $L=540/(1200s+60)$ 和
$$
T(s)=\frac{540}{1200s+600},
$$
它只有一个极点，位于 $-0.5$：时间常数是 2 s，而不是汽车本身的 20 s。但 $T(0)=0.9$，所以设定车速阶跃 1 m/s 时，车速只提高 0.9 m/s。差的 10% 就是 $S(0)=1/(1+L(0))=1/(1+9)$。增大 $k_p$ 能缩小这个误差，但永远消除不了；[模块 4](module_04_ZH.html#terms) 用积分作用消除它。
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

次数超过二时，闭环极点的解析表达式就不再实用；增益若保留为符号，公式也说明不了多少。Routh（1877）和 Hurwitz（1895）给出了只凭系数判断稳定性的方法。把多项式写成 $a_0s^n+a_1s^{n-1}+\dots+a_n$，其中 $a_0>0$。如果每个根的实部都为负，就可以把这个多项式分解为首项系数 $a_0$ 与若干因子的乘积。因子有两种形式，即 $s+\alpha$ 和 $s^2+\beta s+\gamma$（$\alpha,\beta,\gamma>0$），所以每个系数都为正：只要有一个系数为零或为负，就能排除渐近稳定性。对二次多项式，系数全为正也是充分条件。次数更高时，就要构造**劳斯表**（Routh array）。它的第一行是 $a_0,a_2,a_4,\dots$，第二行是 $a_1,a_3,a_5,\dots$，之后每一行都由它上面两行算出：
$$
r_{i,j}=\frac{r_{i-1,0}\,r_{i-2,j+1}-r_{i-2,0}\,r_{i-1,j+1}}{r_{i-1,0}},
$$
缺少的元素取 0。**劳斯-赫尔维茨判据**：当第一列没有零元素时，沿第一列向下的符号变化次数等于右半平面根的个数，所以多项式稳定当且仅当整列为正。对三次多项式 $a_0s^3+a_1s^2+a_2s+a_3$，第一列是 $a_0$、$a_1$、$(a_1a_2-a_0a_3)/a_1$、$a_3$：稳定当且仅当所有系数为正且 $a_1a_2>a_0a_3$。全零行表明存在关于原点对称分布的根，常常是虚轴上的一对根；它们是由上一行构成的**辅助多项式**（auxiliary polynomial）的根。代码示例中的 `routh_table` 就是 `loops.routh_table`。递推计算需要除以首列元素，遇到零元素时要单独处理，见下文的边界情形。

::: example 回路中的三个惯性环节
闭合回路 $L(s)=K/(s+1)^3$。闭环极点是 $(s+1)^3+K=s^3+3s^2+3s+1+K$ 的根，劳斯表各行为 $(1,\ 3)$、$(3,\ 1+K)$、$\big((8-K)/3\big)$ 和 $(1+K)$。第一列为正当且仅当 $-1<K<8$。$K=2$ 时第一列为 1、3、2、3：稳定，而且增益还能增大到 $8/2=4$ 倍，回路才变得不稳定，模块 6 把这个倍数称为增益裕度（gain margin）。$K=10$ 时第一列为 1、3、$-2/3$、11：两次符号变化，所以右半平面有两个极点，即 $0.0772\pm1.8658j$。$K=8$ 时第三行为零，由上一行构成的辅助多项式 $3s^2+9$ 的根为 $\pm j\sqrt3$。这时回路以 $\sqrt3=1.732$ rad/s 持续振荡，周期为 $2\pi/\sqrt3=3.628$ s；确实有 $s^3+3s^2+3s+9=(s+3)(s^2+3)$。这两个数，即比例回路开始振荡时的增益和振荡的周期，正是 Ziegler 和 Nichols 整定规则的出发点（[模块 4](module_04_ZH.html#tuning)）。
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

::: compute 传递函数、极点与稳定性，三种方法检验
第一个代码块从项目的 `loops.py` 复制而来：仿真函数 `as_ss`、`c2d_zoh`、`lsim` 和 `step_response`，传递函数辅助函数 `tf_feedback`、`poles`、`dcgain` 和 `routh_table`，以及被控对象 `cruise`、`thermal`、`dc_motor` 和 `cartpole_linear`。本课新增的有：`ss2tf_siso`，用行列式引理求传递函数；`rhp_count`，数劳斯表第一列的符号变化次数；以及两个打印多项式和根的辅助函数。第二个代码块打印：(1) 参考系统的极点及其预测，与仿真对照；(2) 变换表，与 SymPy 对照；(3) 用 NumPy、SymPy 和 python-control 求出的四个被控对象的传递函数，以及它们的极点与状态矩阵特征值的对照；(4) 用部分分式求出的直流电机阶跃响应，与仿真对照。第三个代码块打印：(5) 由终值定理得到的终值，与长时间仿真对照，包括定理不适用的两种情形；(6) 定速巡航回路，以及 $K/(s+1)^3$ 的劳斯判据，与 NumPy 求出的根和 python-control 的 `feedback` 对照。它不打印计时，运行约需 3 秒，大部分时间花在导入 SymPy 和 python-control 上。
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

例题中的数值都出现在上面的输出里，每个都用第二种方法算过。各被控对象的传递函数极点与状态矩阵的特征值一一对应，只有 CartPole 从力到角度的传递函数发生了相消：它约掉了小车的两个零特征值，只保留 $\pm3.972$。电机的部分分式公式与精确仿真之差在 $10^{-6}$ 以内。终值定理对稳定的被控对象成立，但对自动扩缩器和 $1/(s-1)$ 不适用，它们的响应永远不会稳定下来。劳斯表的符号变化次数等于 NumPy 和 python-control 找到的不稳定极点个数。

## 本站相关内容 {#elsewhere}

[微积分，模块 15](../calculus/module_15_ZH.html#euler-formula) 用 $i$ 引入复数，并从泰勒级数推导欧拉公式；它关于[振荡](../calculus/module_15_ZH.html#oscillations)的一节求解了一个特征根为复数的微分方程，与本课的极点一样。[微积分，模块 13](../calculus/module_13_ZH.html#second-order) 求解了有阻尼的弹簧，这是一个二阶系统。[线性代数，模块 9](../linear-algebra/module_09_ZH.html#eigenpairs) 计算的特征值就是状态空间模型的极点，[该模块关于对角化的一节](../linear-algebra/module_09_ZH.html#diagonalisation)指出实矩阵可能有复特征值。[AI 与大语言模型的数学基础，模块 16](../ai-maths/module_16_ZH.html#fourier) 展示了一个把卷积变成乘法的变换；本系列模块 5 在传递函数中令 $s=j\omega$，得到频率响应（frequency response）。在本系列中，模块 1 提出了自动扩缩器的谜题，模块 2 建立了状态空间模型和二阶系统公式，[模块 4](module_04_ZH.html#terms) 通过配置闭环极点来设计控制器，模块 6 把三个惯性环节的劳斯稳定边界转化为增益裕度和相位裕度，模块 7 把极点带到离散时间，模块 8 让 CartPole 保持平衡。

## 练习 {#exercises}

:::: exercise 读懂一对极点 {#ex-3-1} ★
某回路的闭环传递函数为 $5/(s^2+2s+5)$。求它的极点、固有角频率和阻尼比、振荡周期、单位阶跃响应的峰值时间（peak time）和超调量，以及终值。
::: solution
$s^2+2s+5$ 的根是 $-1\pm\tfrac12\sqrt{4-20}=-1\pm2j$。它们的模是 $\omega_n=\sqrt5=2.236$ rad/s，$\zeta=1/\sqrt5=0.4472$，即它们与负实轴夹角的余弦。包络线是 $e^{-t}$（时间常数 1 s），振荡频率为 2 rad/s，周期为 $\pi=3.142$ s。峰值出现在半个振荡周期之后，即 $\pi/2=1.571$ s，此时包络线已缩小为 $e^{-\pi/2}$ 倍：超调量为 20.79%。两个极点都在左半平面，所以终值定理适用，终值为 $G(0)=5/5=1$。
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

:::: exercise 上坡时的定速巡航 {#ex-3-2} ★★
例题中的汽车 $P=1/(1200s+60)$ 遇到一段坡道，坡道以 600 N 的恒定力向后推车，这个力加在被控对象的输入端。(a) 没有反馈、发动机推力保持不变时，汽车的车速会降低多少，下降过程有多快？(b) 使用比例控制器 $k_p=540$ 时，求从扰动到车速的传递函数、车速的下降量及相应的时间常数。(c) 对 1,200 kg 的汽车，取 $g=9.8$ m/s²，多大的坡度会产生 600 N 的力？
::: solution
(a) 车速经由 $P$ 响应作用力，所以损失为 $600\,P(0)=600/60=10$ m/s，以汽车的时间常数 20 s 逐渐逼近。

(b) 被控对象输入端的扰动经由 $PS=P/(1+PC)$ 到达输出：
$$
\frac{P}{1+k_pP}=\frac{1}{1200s+600}.
$$
它的极点是 $-0.5$，时间常数为 2 s；由终值定理（极点在左半平面）得损失为 $600/600=1$ m/s。反馈把损失除以 $1+L(0)=10$；[模块 4](module_04_ZH.html#terms) 的积分作用则能消除它。

(c) $\sin\alpha=600/(1200\times9.8)=0.0510$：坡度约为 5%。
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

:::: exercise 启动需要时间的副本 {#ex-3-3} ★★★
新副本不会立即开始服务。把这段延迟粗略地建模为一个惯性环节：在计划启动的 $n$ 个副本中，有 $n_r$ 个正在服务，且 $\tau n_r'=n-n_r$。(a) 证明模块 1 的纯积分自动扩缩器 $n'=k_i(q-20)$（被控对象为队列 $q'=\lambda-\mu n_r$）现在对每个 $k_i>0$ 和 $\tau>0$ 都不稳定，并数出它的不稳定极点个数。(b) [模块 4](module_04_ZH.html#terms) 加入比例项，$n=k_p(q-20)+k_i\int(q-20)\,dt$（再加一个常数）。证明回路稳定当且仅当 $k_p>\tau k_i$。取 $\mu=10$、$k_i=0.02$ 和模块 4 的 $k_p=0.0626$，回路能容忍多慢的启动？(c) 在边界 $k_p=\tau k_i$ 上，回路以什么频率振荡？
::: solution
(a) 回路由队列 $-\mu/s$、惯性环节 $1/(\tau s+1)$ 和作用于 $q-20$ 的控制器 $k_i/s$ 组成，所以 $1+L=0$ 变为 $1+\mu k_i/\big(s^2(\tau s+1)\big)=0$，即
$$
\tau s^3+s^2+\mu k_i=0.
$$
$s$ 的系数为零，这已经排除了渐近稳定的可能。劳斯表的第一列是 $\tau$、1、$-\tau\mu k_i$、$\mu k_i$：两次符号变化，所以右半平面有两个极点。

(b) 取 $C=k_p+k_i/s$，多项式为 $\tau s^3+s^2+\mu k_ps+\mu k_i$，第一列为 $\tau$、1、$\mu k_p-\tau\mu k_i$、$\mu k_i$。它们全为正当且仅当 $k_p>\tau k_i$。取 $k_p=0.0626$ 和 $k_i=0.02$，惯性环节的时间常数必须小于 $k_p/k_i=3.13$ s。启动更慢时，需要更大的 $k_p$ 或更小的 $k_i$；模块 12 针对真实的冷启动（cold start）进行设计。

(c) 当 $k_p=\tau k_i$ 时第三行为零，由上一行构成的辅助多项式为 $s^2+\mu k_i$，根为 $\pm j\sqrt{\mu k_i}=\pm0.4472j$：无论 $\tau$ 取何值，回路都以 0.4472 rad/s 振荡，这正是没有惯性环节时纯积分回路的频率。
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

## 自测 {#quiz}

```quiz
? 某系统有一对极点 $-0.5\pm2j$。这对极点给它的响应贡献了什么？
- [ ] 一个一边振荡、一边像 $e^{0.5t}$ 一样增长的模态
- [x] 一个频率为 2 rad/s 的振荡，包络线为 $e^{-0.5t}$，以时间常数 2 s 衰减
- [ ] 一个时间常数为 0.5 s 的衰减，没有振荡
> 实部决定包络线 $e^{\sigma t}$，虚部决定频率：$e^{st}=e^{-0.5t}(\cos2t+j\sin2t)$，这对共轭极点的两项相加得到一个实的衰减余弦。

? 对严格真有理函数 $Y(s)$，什么时候可以把终值读作 $\lim_{s\to0}sY(s)$？
- [ ] 对线性系统总是可以
- [ ] 只要这个极限存在且有限
- [x] 只有当 $sY(s)$ 的每个极点的实部都为负时
> 对纯积分自动扩缩器，这个极限是 0，队列却永远以 $\pm67.08$ 的幅度摆动：它的极点在虚轴上。

? 某闭环多项式的劳斯表第一列为 1、3、$-2/3$、11。这说明了什么？
- [ ] 回路稳定，因为大多数元素为正
- [x] 回路在右半平面有两个极点
- [ ] 回路在右半平面有一个极点，位于 $-2/3$
> 沿第一列向下数符号变化：从 3 到 $-2/3$，再从 $-2/3$ 到 11，共两次，所以有两个不稳定极点。这就是 $K=10$ 时的 $K/(s+1)^3$。
```
