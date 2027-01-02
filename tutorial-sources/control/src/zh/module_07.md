---
title: 数字控制
part: 2
minutes: 90
needs: 模块 3 和 6；[线性代数，模块 9](../linear-algebra/module_09_ZH.html)
lead: 把连续时间的设计变成每 h 秒运行一次的代码。用零阶保持精确地离散化被控对象，用双线性变换离散化控制器，在单位圆内判读稳定性，找出使回路失稳的采样周期，并看清 Kubernetes 的自动扩缩器其实就是一个采样控制器。
goals:
  - 在零阶保持假设下精确离散化被控对象，写成一个与 `control.c2d` 结果相等的分块矩阵指数；用双线性（Tustin）变换离散化控制器，它除了改变 A 和 B，也改变 C 和 D
  - 由离散闭环的特征值求出采样回路失稳时的采样周期；本系列的 PI 自动扩缩器在 h = 2.33 s 时失稳，而把保持器当作 h/2 的时滞来估计，给出的是 3.30 s
  - 把 Kubernetes 的水平 Pod 自动扩缩器看作每 15 s 采样一次的控制器，它带有死区、缩容时的滑动最大值和扩容时的速率限制；并在测试平台上表明，正是滑动最大值阻止了滞后一个同步周期的指标使它以 90 s 的周期振荡
---

前六个模块常用连续时间方程设计控制器。软件实现则必须按采样周期更新。程序每隔 $h$ 秒读取一次测量值，计算并写出控制量，保持该值直到下一次更新：自动扩缩器每 15 s 一次，电机驱动器每毫秒一次。本课先假设相邻采样时刻之间的输入保持不变，用矩阵指数推导被控对象的精确离散模型，并根据离散极点相对于单位圆（unit circle）的位置判读稳定性。我们再用另一种标准的离散化（discretisation）方法，即双线性变换（bilinear map），把连续时间控制器变成代码；机器学习中的两个序列模型 S4 和 Mamba 用的正是这两种方法。接着，我们考察采样和保持带来的混叠（aliasing）及约半个采样周期的延迟，并找出使回路失稳的采样周期，既精确地求，也用时滞估计来求。最后，我们把 Kubernetes 的水平 Pod 自动扩缩器（Horizontal Pod Autoscaler，HPA）看作采样控制器，并在本系列的测试平台上运行它。

## 采样与零阶保持 {#zoh}

数字控制器只在**采样时刻**（sampling instants）$t=kh$，$k=0,1,2,\dots$ 看到被控对象，其中 $h$ 是**采样周期**（sampling period）。它根据已经看到的值计算 $u_k$，写给执行器，执行器把它保持到下一个时刻：当 $kh\le t<(k+1)h$ 时，$u(t)=u_k$。这种阶梯形的输入就是**零阶保持**（zero-order hold）。在一个周期内，被控对象 $\dot x=Ax+Bu$ 受到的是恒定输入，所以它的状态按照恒定强迫项作用下线性方程的解变化（[微积分，模块 13](../calculus/module_13_ZH.html#linear) 求解了标量情形）：
$$
x_{k+1}=e^{Ah}x_k+\int_0^h e^{A\sigma}\,d\sigma\;Bu_k .
$$
所以采样后的被控对象为 $x_{k+1}=A_dx_k+B_du_k$，$y_k=Cx_k+Du_k$，其中
$$
A_d=e^{Ah},\qquad B_d=\int_0^h e^{A\sigma}\,d\sigma\;B .
$$
这里没有任何近似。只要输入确实被保持，对任何 $h$，离散模型和连续被控对象在采样时刻都精确一致。

一个矩阵指数就能算出这两个矩阵。在 $u$ 被保持期间，它是一个不变的状态，$\dot u=0$，所以 $(x,u)$ 满足一个线性方程，这个方程在一个周期内的解是一个矩阵指数，其第一分块行就是上面那一对矩阵：
$$
\exp\!\left(\begin{bmatrix}A&B\\0&0\end{bmatrix}h\right)=\begin{bmatrix}A_d&B_d\\0&I\end{bmatrix}.
$$
这就是 `loops.c2d_zoh`，也是 `control.c2d(sys, h, method="zoh")` 返回的结果；代码示例验证两者相等。更简洁的公式 $B_d=A^{-1}(e^{Ah}-I)B$ 要求 $A$ 可逆，分块指数则不要求，这对每个带积分器的被控对象都很重要，队列就是其中之一。

::: example 手工离散化汽车和队列
对标量被控对象 $\dot x=ax+bu$，当 $a\ne0$ 时，分块矩阵是 $2\times2$ 的，它的指数为 $\begin{bmatrix}e^{ah}&\tfrac ba(e^{ah}-1)\\0&1\end{bmatrix}$。`cruise()` 中的汽车 $a=-1/20$，单位为每秒，$b=1/1{,}200$，单位为每千克。在 $h=1$ s 时，$A_d=e^{-1/20}=0.951229$，$B_d=(1-e^{-1/20})/60=8.128\times10^{-4}$：与推力不变的情况相比，额外施加 1 N 推力并维持一秒，车速多出 0.8128 mm/s。静态增益（gain at rest）$B_d/(1-A_d)=1/60=0.016667$ (m/s)/N，恰好是连续被控对象的增益 $-b/a=1/60$，即阻力系数 60 N s/m 的倒数；零阶保持保留了稳态增益。队列 $\dot q=\lambda-\mu n$ 的 $a=0$，此时 $(e^{ah}-1)/a$ 趋于 $h$，所以 $q_{k+1}=q_k+h(\lambda-\mu n_k)$，在 $h=1$ s 时 $-\mu h=-10$。对输入被保持的积分器，欧拉方法走的那一步是精确的。
```check
a_ = symbols('a_', nonzero=True)
b_, h_ = symbols('b_ h_', positive=True)
same(exp(Matrix([[a_, b_], [0, 0]])*h_), Matrix([[exp(a_*h_), b_/a_*(exp(a_*h_) - 1)], [0, 1]]))
Ad_car = exp(-Rational(1, 20))
Bd_car = Rational(1, 1200)/(-Rational(1, 20))*(exp(-Rational(1, 20)) - 1)
rounds(Ad_car, "0.951229")
same(Bd_car, (1 - exp(-Rational(1, 20)))/60)
rounds(Bd_car*10**4, "8.128")
rounds(Bd_car*1000, "0.8128")
same(simplify(Bd_car/(1 - Ad_car)), Rational(1, 60))
rounds(Rational(1, 60), "0.016667")
same(limit((exp(a_*h_) - 1)/a_, a_, 0), h_)
same(exp(Matrix([[0, -10], [0, 0]])*1)[0, 1], -10)
```
:::

序列有自己的变换。序列 $x_0,x_1,\dots$ 的 **$z$ 变换**（z-transform）是 $X(z)=\sum_{k\ge0}x_kz^{-k}$；把序列向前移一步，就是把它乘以 $z$（再减去一个与初值有关的项），正如求导就是把拉普拉斯变换乘以 $s$（模块 3）。从静止出发，$x_{k+1}=A_dx_k+B_du_k$ 变为 $zX=A_dX+B_dU$，于是**离散传递函数**（discrete transfer function）为
$$
H(z)=C(zI-A_d)^{-1}B_d+D .
$$
$A$ 的每个特征值 $\lambda$ 都映射为 $A_d=e^{Ah}$ 的特征值 $e^{\lambda h}$。事实上，由 $Av=\lambda v$ 及指数级数可得 $e^{Ah}v=e^{\lambda h}v$。除去相消的因子，这些特征值给出 $H$ 的极点。若能对角化为 $A=V\Lambda V^{-1}$，则 $e^{Ah}=Ve^{\Lambda h}V^{-1}$（[线性代数，模块 9](../linear-algebra/module_09_ZH.html#diagonalisation)）。记 $\lambda=-\sigma+j\omega$。于是 $z=e^{\lambda h}$ 的模为 $e^{-\sigma h}$，辐角为 $\omega h$；采样后被控对象的每个模态每一步都乘以 $z$，所以它衰减当且仅当 $|z|<1$，即 $\sigma>0$。**左半平面映射到单位圆盘内，虚轴映射到单位圆上。**离散状态方程渐近稳定的充要条件是所有特征值都位于单位圆内，也就是说，$A_d$ 的谱半径（spectral radius）小于 1（[AI 与大语言模型的数学基础，模块 17](../ai-maths/module_17_ZH.html#products)）。由此还可得出两点。对稳定的被控对象，保持恒定的输入给出的平衡点与连续时间下一样，所以 $H(1)=P(0)$。另外，改变 $h$ 通常会改变 $s$ 对应的 $z$，所以离散设计只属于它自己的采样周期。

::: example 电机的极点落在哪里
`dc_motor()` 中的直流电机 $A=\begin{bmatrix}-10&1\\-0.02&-2\end{bmatrix}$，特征多项式为 $s^2+12s+20.02$，极点为 $s=-6\pm\sqrt{15.98}$，即 $-2.0025$ 和 $-9.9975$。每 $h=0.1$ s 采样一次，它的极点为 $e^{-0.20025}=0.8185$ 和 $e^{-0.99975}=0.3680$。慢模态每个采样周期衰减到原来的 0.8185 倍。连续包络 $e^{-2.0025t}$ 降到 2% 需要约 1.95 s，相当于 $\ln0.02/\ln0.8185\approx19.5$ 个采样周期。因此首次低于 2% 的采样点在第 20 个周期末。$s=-2$ 处的极点会落在 $e^{-0.2}=0.819$。模块 1 的积分型自动扩缩器的极点在虚轴上，位于 $\pm0.447j$，而它在那里以 $h=1$ s 仿真的回路，特征值的模恰好为 1（代码示例第 6 项）：落在单位圆上，是一个既不增长也不衰减的振荡。
```check
A_mot = Matrix([[-10, 1], [-Rational(2, 100), -2]])
s_ = symbols('s_')
same(A_mot.charpoly(s_).as_expr(), s_**2 + 12*s_ + Rational(2002, 100))
lam_ = sorted(A_mot.eigenvals().keys(), key=lambda e: float(e))
same(lam_, [-6 - sqrt(Rational(1598, 100)), -6 + sqrt(Rational(1598, 100))])
rounds(lam_[1], "-2.0025")
rounds(lam_[0], "-9.9975")
rounds(exp(lam_[1]/10), "0.8185")
rounds(exp(lam_[0]/10), "0.3680")
rounds(log(Rational(2, 100))/log(exp(lam_[1]/10)), "19.5")
rounds(log(50)/(-lam_[1]), "1.95")
rounds(exp(-Rational(2, 10)), "0.819")
same(1 - 2*Rational(1, 10), Rational(8, 10))
rounds(sqrt(10*Rational(2, 100)), "0.447")
```
:::

离散化被控对象是为了预测它；离散化控制器是为了运行它。对于在连续时间中设计的控制器（如模块 4 到 6 中那样），目标是得到一个行为与 $C(s)$ 相似的递推式，标准工具是**双线性**（bilinear）变换，也称 **Tustin** 变换。用梯形法则在一个周期内积分，$x_{k+1}=x_k+\tfrac h2(\dot x_k+\dot x_{k+1})$，就把 $1/s$ 变成 $\tfrac h2\,\tfrac{z+1}{z-1}$，所以传递函数中的每个 $s$ 都换成
$$
s=\frac2h\,\frac{z-1}{z+1},\qquad z=\frac{1+sh/2}{1-sh/2}.
$$
当且仅当 $s$ 离 $-2/h$ 比离 $2/h$ 更近，即 $\operatorname{Re}s<0$ 时，$|z|<1$：对每个 $h$，左半平面都映射到整个单位圆盘上，所以稳定的控制器仍然稳定。代价是频率轴被弯曲了。单位圆 $z=e^{j\omega h}$ 是 $s=j\tfrac2h\tan(\omega h/2)$ 的像，所以离散控制器在 $\omega$ 处的行为，就是连续控制器在 $\tfrac2h\tan(\omega h/2)$ 处的行为，只有当 $\omega h$ 很小时这个频率才接近 $\omega$；需要某个频率精确不变的设计者（例如陷波滤波器的频率）会对设计做**预畸变**（prewarp），让这个频率恰好落在应在的位置。在状态空间中，这个变换给出如下结果，SciPy 的 `cont2discrete`、python-control 的 `"tustin"` 和 `loops.c2d_tustin` 都这样计算：
$$
\begin{aligned}
A_d&=(I-\tfrac h2A)^{-1}(I+\tfrac h2A),\\
B_d&=(I-\tfrac h2A)^{-1}Bh,\\
C_d&=C(I-\tfrac h2A)^{-1},\\
D_d&=D+\tfrac12CB_d .
\end{aligned}
$$
$C$ 和 $D$ 也变了。若 $x_k$ 表示梯形法近似，定义新状态 $\xi_k=(I-hA/2)x_k-hBu_k/2$。由梯形公式得 $\xi_{k+1}=(I+hA/2)x_k+hBu_k/2$。从新状态的定义解出 $x_k$，代入该更新式和 $y_k=Cx_k+Du_k$，就得到上面四个矩阵。这样更新状态无需提前知道 $u_{k+1}$。保留 $C$ 和 $D$，得到的就是另一个滤波器：对 $h=0.1$ s 的电机，它的频率响应最多偏离 $8.3\times10^{-3}$，而用 $C_d$ 和 $D_d$ 时在相同网格上的偏差小于 $10^{-13}$（代码示例第 2 项）。对输入确实被保持的被控对象用零阶保持，对控制器用双线性变换。

::: example 用 Tustin 变换离散化 PI 控制器
PI 控制器 $C(s)=k_p+k_i/s$ 就是状态空间系统 $\dot x=e$，$u=k_ix+k_pe$：$A=0$，$B=1$，$C=k_i$，$D=k_p$。于是 $I-\tfrac h2A=1$，所以 $A_d=1$，$B_d=h$，$C_d=k_i$，$D_d=k_p+k_ih/2$。写成代码，令 $I_k=k_i\xi_k$：先算 $u_k=I_k+(k_p+\tfrac12k_ih)e_k$，再算 $I_{k+1}=I_k+k_ihe_k$，所以积分项是一个梯形和，其中当前误差的权重为二分之一。对自动扩缩器的 PI，$k_p=0.0626$，$k_i=0.02$，在 $h=1$ s 时 $D_d=0.0726$：代码中的比例增益比连续的 $k_p$ 大 16%。它的传递函数 $k_ih/(z-1)+k_p+k_ih/2$ 恰好是代入 $s=\tfrac2h\tfrac{z-1}{z+1}$ 后的 $C(s)$。
```check
kp_, ki_, hs_, z_ = symbols('k_p k_i h_s z_', positive=True)
Hd_ = ki_*hs_/(z_ - 1) + kp_ + ki_*hs_/2
same(simplify(Hd_ - (kp_ + ki_/(2/hs_*(z_ - 1)/(z_ + 1)))), 0)
kp0_ = 2*Rational(7, 10)*sqrt(10*Rational(2, 100))/10
rounds(kp0_, "0.0626")
rounds(kp0_ + Rational(2, 100)*1/2, "0.0726")
rounds(Rational(1, 100)/kp0_*100, "16")
```
:::

**两个序列模型，两种离散化。**机器学习中的状态空间序列模型在序列上运行一个连续系统 $\dot x=Ax+Bu$，$y=Cx$，把每个词元看作一个采样 $u_k=u(k\Delta)$，步长 $\Delta$ 是学习得到的。S4 说它沿用先前的工作，“使用双线性方法”，它的式 (3) 是 $\bar A=(I-\tfrac\Delta2A)^{-1}(I+\tfrac\Delta2A)$、$\bar B=(I-\tfrac\Delta2A)^{-1}\Delta B$ 和 $\bar C=C$，递推式为 $x_k=\bar Ax_{k-1}+\bar Bu_k$，$y_k=Cx_k$（Gu 等，2022，第 2.3 节）。这些正是 Tustin 变换的 $A_d$ 和 $B_d$，但 $C$ 保持不变。Mamba 说“可以使用多种规则，例如零阶保持”，把这条规则写成它的式 (4)，$\bar A=\exp(\Delta A)$，$\bar B=(\Delta A)^{-1}(\exp(\Delta A)-I)\cdot\Delta B$（Gu 和 Dao，2023，第 2 节），并在它的定理 1（第 3.5.1 节）中，以及通过 $\bar A=\exp(\Delta A)$ 解读 $A$ 时（第 3.5.2 节）使用这条规则：这就是零阶保持的 $A_d$ 和 $B_d$，只是按 $A$ 可逆的情形写出。它的实值 $A$ 是对角矩阵，初始化为 $A_n=-(n+1)$（第 3.6 节），所以每个模态都是一个标量稳定极点。正如本节所示，两种变换在任何步长下都把这样的模态留在单位圆内；欧拉方法的 $1+\Delta A_n$ 则一旦 $\Delta>2/(n+1)$ 就会离开单位圆。

::: example 两个序列模型，两种离散化
Mamba 的定理 1（第 3.5.1 节）取一个模态，$A=-1$，$B=1$，步长 $\Delta=\operatorname{softplus}(z)=\ln(1+e^z)$ 由输入算出。零阶保持给出 $\bar A=e^{-\Delta}=1/(1+e^z)=1-\sigma(z)$ 和 $\bar B=(e^{-\Delta}-1)/(-1)=\sigma(z)$，其中 $\sigma$ 是 logistic 函数，所以递推式为 $x_k=(1-g_k)x_{k-1}+g_ku_k$，其中 $g_k=\sigma(z)$：正如该定理所说，这就是循环神经网络的门控。按 S4 的约定，单个模态 $a$ 给出滤波器 $z\,c\bar b/(z-\bar a)$，因为它的输入在输出读取的同一步进入。对 $cb/(s-a)$ 作双线性变换，精确结果为 $\tfrac{z+1}2\,c\bar b/(z-\bar a)$，所以两者相差因子 $2z/(z+1)$：在 $z=1$，即零频率处两者相等；在单位圆上，当 $0<\omega\Delta<\pi$ 时，这个因子的增益为 $1/\cos(\omega\Delta/2)$，相位超前 $\omega\Delta/2$，即超前半步。代码示例对一个四状态的 S4 矩阵也得到了这个因子（第 3 项）。
```check
zz_ = symbols('zz_', real=True)
De_ = log(1 + exp(zz_))
sig_ = 1/(1 + exp(-zz_))
same(simplify(exp(-De_) - (1 - sig_)), 0)
same(simplify((exp(-De_) - 1)/(-1) - sig_), 0)
a1_ = symbols('a1_', negative=True)
c1_, b1_, D1_, w1_ = symbols('c1_ b1_ D1_ w1_', positive=True)
zq_ = symbols('zq_')
abar_ = (1 + D1_*a1_/2)/(1 - D1_*a1_/2)
bbar_ = D1_*b1_/(1 - D1_*a1_/2)
exact_ = c1_*b1_/(2/D1_*(zq_ - 1)/(zq_ + 1) - a1_)
same(simplify(exact_ - (zq_ + 1)/2*c1_*bbar_/(zq_ - abar_)), 0)
same(simplify(zq_*c1_*bbar_/(zq_ - abar_)/exact_ - 2*zq_/(zq_ + 1)), 0)
th_ = symbols('th_', positive=True)
same(simplify((2*exp(I*th_)/(exp(I*th_) + 1)*cos(th_/2)/exp(I*th_/2)).rewrite(exp)), 1)
Dl_, nn_ = symbols('Dl_ nn_', positive=True)
same(solve(Eq(1 - Dl_*(nn_ + 1), -1), Dl_), [2/(nn_ + 1)])
```
:::

## 选择采样周期 {#period}

采样会丢掉信息。若幅值和初相相同，角频率相差采样角频率 $2\pi/h$ 整数倍的两个正弦信号给出相同的采样值，因为 $e^{j(\omega+2\pi/h)kh}=e^{j\omega kh}$。只有低于**奈奎斯特频率**（Nyquist frequency）$\pi/h$ 的频率才能区分开，高于它的分量在采样中表现为一个较慢的分量，即**混叠**分量（alias）。采样之后，没有哪个控制器能消除混叠分量：它会对一个并不存在的缓慢变化作出反应。补救办法是在采样之前去掉快速分量：在硬件中用模拟滤波器；对于软件指标，则在整个周期上取平均，而不是只读一个瞬时值。一个周期上的平均在频率 $\omega$ 处的增益为 $|\sin(\omega h/2)/(\omega h/2)|$：在 $2\pi/h$ 的非零整数倍处为零，而在这些频率之间只是衰减。

::: example 每 20 s 一次的突发负载，每 15 s 读一次
一个批处理作业每 20 s 给服务加一次负载，频率为 1/20 Hz；控制器每 15 s 读一次负载，采样频率为 1/15 Hz，奈奎斯特频率为 1/30 Hz。突发负载的基频高于奈奎斯特频率，混叠到 $|1/20-1/15|=1/60$ Hz：采样值描出一条周期为 60 s 的波，控制器会去追它。如果改为在每个 15 s 周期上取平均，这个基波分量保留其幅值的 $|\sin(3\pi/4)/(3\pi/4)|=2\sqrt2/(3\pi)=0.300$：变弱了，但仍然存在。
```check
same(Abs(Rational(1, 20) - Rational(1, 15)), Rational(1, 60))
holds(Rational(1, 20) > Rational(1, 30))
same([cos(2*pi*15*k/20) for k in range(12)], [cos(2*pi*15*k/60) for k in range(12)])
same(sin(3*pi/4)/(3*pi/4), 2*sqrt(2)/(3*pi))
rounds(2*sqrt(2)/(3*pi), "0.300")
```
:::

采样还会带来延迟。保持器把每个值保持整整一个周期，所以它的输出平均晚半个周期。它相对于所保持采样值的频率响应，把这一点说得很精确：
$$
\frac{1-e^{-j\omega h}}{j\omega h}=e^{-j\omega h/2}\,\frac{\sin(\omega h/2)}{\omega h/2},
$$
因此当 $\omega h$ 很小时，保持器相当于引入了 $h/2$ 的时滞（time delay），增益略小于 1。模块 6 表明，时滞 $\tau$ 使相位减少 $\omega\tau$ 弧度，而不影响增益，所以在增益穿越频率（gain crossover）处，保持器大约使相位裕度（phase margin）减少 $\omega_{gc}h/2$。这是一个近似：它把采样回路当作连续回路，忽略了采样器产生的混叠。代码示例（第 5 项）在模块 6 的回路 $L=2/(s+1)^3$ 上度量这个近似，该回路在 $\omega_{gc}=0.7664$ rad/s 处的相位裕度为 67.60°；方法是在单位圆上计算采样回路自身的相位裕度：

| $h$（s） | 采样回路 | 时滞 $h/2$ |
|---|---|---|
| 0.1 | 65.42° | 65.40° |
| 0.5 | 57.14° | 56.62° |
| 1 | 48.06° | 45.64° |
| 2 | 36.97° | 23.69° |

在 $\omega_{gc}h$ 达到 0.52（这里是 $h=0.68$ s）之前，估计值与精确值相差不超过一度，此后越来越悲观。保持器还降低了增益：$h=1$ s 时，原连续时间穿越频率处的增益乘以 $\sin(\omega h/2)/(\omega h/2)=0.9757$，$h=2$ s 时乘以 0.9049，这使穿越频率下移到相位较好的地方；时滞模型没有考虑这一点。

::: widget name=margins
频域图和稳定性读数采用连续时间回路。阶跃响应面板仿真的是每 0.01 s 采样一次的控制器。在频域图中，可用“时滞 τ”滑块估计采样周期 $h$ 的影响，因为保持器的作用大致相当于 $h/2$ 的时滞。保持三个惯性环节（“三个一阶滞后 1/(s + 1)³”）和 $K=2$：相位裕度 67.60°，增益裕度 4。把时滞 $\tau$ 设为 0.5 s，相当于每秒采样一次。相位裕度降到 45.64°，而 $\omega_{gc}$ 保持在 0.7664 rad/s，因为时滞只改变相位；增益裕度降到 1.772；精确的采样回路则保留 48.06°。接着增大 $\tau$，直到读数显示“不稳定”，这发生在 1.50 到 1.55 s 之间；把它加倍，就得到这种方法预测的采样周期。然后切换到积分器加一阶滞后（“积分器加一阶滞后 1/(s(s + 1))”），取 $K=2$，找出它的时滞上限：这个回路能容忍更慢的采样率，还是只能容忍更快的？
:::

这个近似还能预测回路何时失稳：当时滞 $h/2$ 耗尽全部裕度时，对这个回路是 $h=2\times\text{相位裕度}/\omega_{gc}=2\times1.539=3.08$ s。精确的答案来自采样回路本身。在被保持的被控对象上取 $u_k=r_k-y_k$，得 $x_{k+1}=(A_d-B_dC)x_k+B_dr_k$，只要 $A_d-B_dC$ 的每个特征值都在单位圆内，它就是稳定的。它的谱半径在 $h=3.81$ s 时首次达到 1，这时一个极点经由 $z=-1$ 离开单位圆：输出每个采样改变一次符号，这是奈奎斯特频率上的振荡。估计值短了 19%。估计也可能错向另一边。比例控制下的积分器，即带零阶保持的 $k/s$，其估计模型是 $ke^{-sh/2}/s$，它允许 $kh<\pi$（模块 6）；但采样回路是 $e_{k+1}=(1-kh)e_k$，它在 $kh=2$ 时失稳，同样经由 $z=-1$，所以这里的估计宽松了 57%。两个回路都在奈奎斯特频率处失稳，在那里保持器已经不太像时滞了。如果控制器也被离散化，回路的偏差可能更大，因为控制器的离散化也会改变它的增益。

::: example 使自动扩缩器失稳的采样周期
让模块 4 的 PI 自动扩缩器每 $h$ 秒运行一次。副本数为 $n_k=n_0+k_pe_k+I_k$，其中 $e_k=q_k-20$，积分先更新，$I_k=I_{k-1}+k_ihe_k$；副本数保持一个周期，在此期间队列以 $\lambda-\mu n_k$ 的速率增长。取 $n_0=\lambda/\mu$，并假设队列始终非空。以相对于目标的偏差表示，取状态 $(e_k,I_{k-1})$，
$$
\begin{aligned}
e_{k+1}&=\bigl(1-\mu h(k_p+k_ih)\bigr)e_k-\mu hI_{k-1},\\
I_k&=k_ihe_k+I_{k-1},
\end{aligned}
$$
特征多项式为 $z^2+a_1z+a_0$，其中 $a_1=-(2-\mu k_ph-\mu k_ih^2)$，$a_0=1-\mu k_ph$。这个首一实系数二次多项式的两个根都在单位圆内，当且仅当 $|a_0|<1$、$1+a_1+a_0>0$ 且 $1-a_1+a_0>0$。这里 $1+a_1+a_0=\mu k_ih^2$ 总是正的；$|a_0|<1$ 要求 $h<2/(\mu k_p)=3.19$ s；而 $1-a_1+a_0=4-2\mu k_ph-\mu k_ih^2>0$ 要求
$$
h<\frac{\sqrt{\mu^2k_p^2+4\mu k_i}-\mu k_p}{\mu k_i}=2.33\ \text{s},
$$
随着采样周期增大，这个条件最先失效。所以回路在 $h=2.33$ s 时经由 $z=-1$ 失稳，副本数每个周期上下交替。在 $h=1$ s 时，特征值的模为 $\sqrt{1-\mu k_p}=0.6115$；取 $k_p=0$，即模块 1 的纯积分回路，$a_0=1$，特征值恰好落在单位圆上。若采用 Kubernetes 的 15 s 采样周期，谱半径为 52.6。根据连续回路在 $\omega_{gc}=0.6899$ rad/s 处 65.16° 的相位裕度，时滞估计给出 $2\times1.648=3.30$ s，长了 42%：先更新积分，相当于给代码施加的比例增益加上 $k_ih$，在 $h=2.33$ s 时就是在 $k_p=0.0626$ 之上再加 0.047，而时滞模型没有考虑这一变化。练习 7.2 改为在输出之后更新积分。
```check
mu_, ki0_, h7_, zc_ = 10, Rational(2, 100), symbols('h7_', positive=True), symbols('zc_')
kp0_ = 2*Rational(7, 10)*sqrt(mu_*ki0_)/mu_
M7_ = Matrix([[1 - mu_*h7_*(kp0_ + ki0_*h7_), -mu_*h7_], [ki0_*h7_, 1]])
cp7_ = expand(M7_.charpoly(zc_).as_expr())
a1_7, a0_7 = cp7_.coeff(zc_, 1), cp7_.coeff(zc_, 0)
same(a1_7, -(2 - mu_*kp0_*h7_ - mu_*ki0_*h7_**2))
same(a0_7, 1 - mu_*kp0_*h7_)
same(expand(1 + a1_7 + a0_7), mu_*ki0_*h7_**2)
same(expand(1 - a1_7 + a0_7), 4 - 2*mu_*kp0_*h7_ - mu_*ki0_*h7_**2)
hstar_ = (sqrt(mu_**2*kp0_**2 + 4*mu_*ki0_) - mu_*kp0_)/(mu_*ki0_)
same(simplify((4 - 2*mu_*kp0_*h7_ - mu_*ki0_*h7_**2).subs(h7_, hstar_)), 0)
rounds(hstar_, "2.33")
rounds(2/(mu_*kp0_), "3.19")
holds(hstar_ < 2/(mu_*kp0_))
same(cp7_.subs(h7_, hstar_).subs(zc_, -1).simplify(), 0)
rounds(sqrt(1 - mu_*kp0_), "0.6115")
same(Matrix([[1 - mu_*h7_*ki0_*h7_, -mu_*h7_], [ki0_*h7_, 1]]).det(), 1)
wg2_ = (mu_**2*kp0_**2 + sqrt(mu_**4*kp0_**4 + 4*mu_**2*ki0_**2))/2
rounds(sqrt(wg2_), "0.6899")
pm7_ = atan(kp0_*sqrt(wg2_)/ki0_)
rounds(pm7_*180/pi, "65.16")
rounds(pm7_/sqrt(wg2_), "1.648")
rounds(2*pm7_/sqrt(wg2_), "3.30")
rounds((2*pm7_/sqrt(wg2_) - hstar_)/hstar_*100, "42")
rounds(ki0_*hstar_, "0.047")
wg3_ = sqrt(2**Rational(2, 3) - 1)
pm3_ = pi - 3*atan(wg3_)
same(Abs(2/(I*wg3_ + 1)**3), 1)
rounds(wg3_, "0.7664")
rounds(pm3_*180/pi, "67.60")
rounds(pm3_/wg3_, "1.539")
rounds(2*pm3_/wg3_, "3.08")
import mpmath as mp7_
def zm1_(hv):   # det(I + Ad - Bd C) for 2/(s + 1)^3 sampled every hv: zero when a pole sits at z = -1
    E_ = mp7_.expm(mp7_.matrix([[0, 1, 0, 0], [0, 0, 1, 0], [-1, -3, -3, 1], [0, 0, 0, 0]])*hv)
    return mp7_.det(mp7_.eye(3) + E_[0:3, 0:3] - E_[0:3, 3]*mp7_.matrix([[2, 0, 0]]))
h3_ = mp7_.findroot(zm1_, 3.8)
rounds(h3_, "3.81")
rounds((h3_ - 2*pm3_/wg3_)/h3_*100, "19")
kk7_, hh7_ = symbols('kk7_ hh7_', positive=True)
same(exp(Matrix([[0, 1], [0, 0]])*hh7_)[0, 1], hh7_)
same(solve(Eq(1 - kk7_*hh7_, -1), kk7_), [2/hh7_])
same(solve(Eq(pi/2 - kk7_*hh7_/2, 0), kk7_), [pi/hh7_])
rounds((pi/2 - 1)*100, "57")
rounds(Float("0.6750")*wg3_, "0.52")
rounds(Float("0.6750"), "0.68")
holds(Rational(150, 100) < pm3_/wg3_)
holds(pm3_/wg3_ < Rational(155, 100))
rounds((pm3_ - wg3_*Rational(1, 2))*180/pi, "45.64")
rounds(sin(wg3_/2)/(wg3_/2), "0.9757")
rounds(sin(wg3_)/wg3_, "0.9049")
```
:::

于是，选择 $h$ 就是一个预算问题。先决定允许保持器损失多少相位裕度，把这个值换算成弧度，再除以 $\omega_{gc}/2$，即可估算出最大采样周期，然后像上面那样精确地检验采样回路。10°（0.1745 rad）的预算允许 $h\le2\times0.1745/\omega_{gc}$：对穿越频率为 0.6899 rad/s 的 PI 自动扩缩器，就是 0.51 s。反过来看，一个必须每 15 s 运行一次的控制器（如 Kubernetes 的控制器），在同样的预算下，穿越频率最多只能是 0.0233 rad/s，这个回路比模块 4 的慢 30 倍。测量值中快于 $\pi/h$ 的成分，都必须在采样之前滤掉。
```check
rounds(10*pi/180, "0.1745")
rounds(2*(10*pi/180)/sqrt(wg2_), "0.51")
rounds(2*(10*pi/180)/15, "0.0233")
rounds(sqrt(wg2_)/(2*(10*pi/180)/15), "30")
```

## 把 Kubernetes 的自动扩缩器看作采样控制器 {#hpa}

Kubernetes 的水平 Pod 自动扩缩器（HPA）根据一个指标设定工作负载的副本数，这个指标通常是 CPU 利用率，与一个目标值作比较。在自动扩缩器没有设置 `behavior` 字段时，它在 `pkg/controller/podautoscaler` 中的源代码给出如下规则：

- 每个同步周期（默认 15 s，见 `config/v1alpha1/defaults.go`），它计算指标与目标值之比 $r$；除非 $r$ 与 1 的差在容差（默认 0.1）以内，否则它给出推荐值 $\lceil r\times\text{就绪副本数}\rceil$（`replica_calculator.go`）。
- 一次扩容最多到 $\max(2\times\text{当前副本数},4)$ 个副本（`horizontal.go` 中的 `calculateScaleUpLimit`）。
- 一次缩容最多只能降到过去 5 分钟内最大的推荐值（`stabilizeRecommendation`，窗口长度取自同一组默认值）。

把它看作控制器，这是一个 $h=15$ s 的采样器加一个保持器：副本数保持不变，直到下一次同步。更新 $n^+=\lceil n\,r\rceil$ 是乘性的。先忽略容差、窗口和速率限制。如果指标是最新的，且服务未达到容量上限，它的利用率就是 $\lambda/(\mu n)$，所以无论 $n$ 原来是多少，都有 $n^+=\lceil\lambda/(\mu\cdot\text{目标值})\rceil$：这条规则一次同步就跳到正确的规模。在忽略取整的线性化模型中，在有限个采样内到达目标的控制器称为**无差拍**（deadbeat）控制器（其离散极点位于 $z=0$），正因为如此，15 s 的周期不会像 2.33 s 使上面的 PI 控制器失稳那样使这条规则失稳。容差、窗口和速率限制给回路引入了三种非线性效应。容差是一个**死区**（dead zone）：在死区内控制器什么也不做，所以指标中的噪声不会让它来回抖动，代价是平衡点不再只有一个，而是一整段。稳定窗口（stabilisation window）是缩容上的**滑动最大值**（running maximum）：副本数只能降到过去 300 s 内最大的推荐值，所以缩容要等到较高的推荐值都过期，然后一下子降到剩下的推荐值中最大的那个。它推迟了减少，却不限制减少的幅度。扩容上限才是真正的**速率限制**（rate limit）：每次同步最多翻一倍，或者增至 4 个副本。

::: example 这条规则接受的副本数
当请求速率为每秒 90 个时，每个副本 $\mu=10$，目标值为 0.7，$n$ 个副本的利用率为 $9/n$，所以 $r=9/(0.7n)$。当 $0.9\le r\le1.1$，即 $9/0.77\le n\le9/0.63$，也就是 $11.69\le n\le14.29$ 时，规则不改变 $n$：12、13 和 14 个副本都是平衡点。当请求速率为每秒 60 个时，这个区间是 $7.79\le n\le9.52$：8 或 9 个。负载在 9 个副本时从 60 阶跃到 90，利用率读数为 $90/90=1.0$，一次同步给出推荐值 $\lceil9\times1.0/0.7\rceil=13$，落在新的区间内。
```check
same(Rational(90, 10*10), Rational(9, 10))
nlo_, nhi_ = Rational(9, 1)/(Rational(7, 10)*Rational(11, 10)), Rational(9, 1)/(Rational(7, 10)*Rational(9, 10))
same(Rational(7, 10)*Rational(11, 10), Rational(77, 100))
same(Rational(7, 10)*Rational(9, 10), Rational(63, 100))
rounds(nlo_, "11.69")
rounds(nhi_, "14.29")
same([n_ for n_ in range(1, 30) if nlo_ <= n_ <= nhi_], [12, 13, 14])
rounds(6/(Rational(7, 10)*Rational(11, 10)), "7.79")
rounds(6/(Rational(7, 10)*Rational(9, 10)), "9.52")
same([n_ for n_ in range(1, 30) if 6/(Rational(77, 100)) <= n_ <= 6/(Rational(63, 100))], [8, 9])
same(ceiling(9*1/Rational(7, 10)), 13)
```
:::

滞后会破坏无差拍性质。假设 HPA 读到的指标滞后一个同步周期，即第 $k$ 次同步时它反映的是第 $k-1$ 次同步的副本数：忽略向上取整，$n_{k+1}=n_k\,\lambda/(\mu\,n_{k-1}\cdot\text{目标值})$。取对数 $x=\ln n$，它就是线性的：$x_{k+1}=x_k-x_{k-1}+\ln\bigl(\lambda/(\mu\cdot\text{目标值})\bigr)$，特征多项式为 $z^2-z+1$。

::: example 滞后一个同步周期的指标
$z^2-z+1$ 的根是 $(1\pm j\sqrt3)/2=e^{\pm j\pi/3}$，位于单位圆上。在忽略取整、饱和、速率限制、容差带和窗口的理想比值模型中，从非平衡状态出发时，副本数永远振荡下去，既不增长也不衰减，周期为 $2\pi/(\pi/3)=6$ 次同步，即 90 s。当请求速率为每秒 90 个时，$\lambda/(\mu\cdot\text{目标值})=12.857$，从 9 和 13 个副本出发，递推 $n_{k+1}=12.857\,n_k/n_{k-1}$ 给出 18.57、18.37、12.72、8.90，然后又精确地回到 9 和 13。
```check
zr_ = symbols('zr_')
same_set(solve(zr_**2 - zr_ + 1, zr_), [(1 + I*sqrt(3))/2, (1 - I*sqrt(3))/2])
same(exp(I*pi/3), (1 + I*sqrt(3))/2)
same(Abs((1 + I*sqrt(3))/2), 1)
same(2*pi/(pi/3), 6)
same(6*15, 90)
c7_ = Rational(90, 7)
rounds(c7_, "12.857")
seq_ = [Rational(9), Rational(13)]
for _ in range(6):
    seq_.append(c7_*seq_[-1]/seq_[-2])
rounds(seq_[2], "18.57")
rounds(seq_[3], "18.37")
rounds(seq_[4], "12.72")
rounds(seq_[5], "8.90")
same(seq_[6:8], [9, 13])
```
:::

测试平台显示了容差带和窗口对这样的回路有什么作用。下面的运行是本系列的自动扩缩器例子：到达率为 60 个请求/秒，从 $t=600$ s 起变为 90 个请求/秒，带 5% 的噪声，每个副本以 $\mu=10$ 服务，运行 30 分钟，采用利用率目标值为 0.7 的 Kubernetes 规则。指标是测试平台的利用率，即到达负载与容量之比，测试平台把它的上限设为 1，以模拟所有副本都忙碌时就会饱和的 CPU 读数（Kubernetes 本身并不设上限）；新副本立即就绪。分别在指标为最新、滞后一个同步周期（15 s）和滞后两个同步周期（30 s）的情况下运行，每种情况都在有无容差和窗口的条件下各运行一次。测试平台省略了真实规则中的一项保护措施。某些 Pod 缺少指标时，`replica_calculator.go` 会重新计算 CPU 利用率比值。对这里的 70% 目标，扩容时将缺失指标的 Pod 用量算作零，缩容时则按它们的全部 CPU 请求量计算。扩容时还会把判为未就绪的 Pod 的用量算作零。如果重算后的比值落入容差带，或者使扩缩容方向反转，Kubernetes 就保持当前副本数。这样有可能避免根据过时的读数再次扩容。

::: compute 离散化、采样与 Kubernetes 的规则
第一个代码块是项目的 `loops.py` 中本课用到的部分，原样保留了名称：`as_ss`、`c2d_zoh` 和 `c2d_tustin`，被控对象 `cruise`、`thermal` 和 `dc_motor`，以及 `tf_eval`、`freqresp` 和 `margins`。本课新增的有：`dtf_eval`，在一点处求离散传递函数的值；`sampled_pm`，在单位圆上读出的采样回路相位裕度；`spectral_radius`；以及 `pi_queue_matrix`，即 PI 自动扩缩器的采样回路。它打印：(1) 对汽车、CPU 和电机，零阶保持的分块指数与 `control.c2d` 的对照，极点与 $e^{sh}$ 的对照，以及静态增益；(2) 对 PI 控制器和电机，双线性变换与 `control.c2d(method="tustin")` 的对照，以及保留 $C$ 和 $D$ 的代价；(3) 按 S4 和 Mamba 各自的公式所做的离散化，与 `c2d_tustin` 和 `c2d_zoh` 的对照；(4) 混叠的突发负载；(5) 采样后的三惯性环节回路的相位裕度与 $h/2$ 时滞估计的对照、两者开始相差一度的位置，以及回路失稳的采样周期；(6) PI 自动扩缩器的同样内容。第二个代码块复制了测试平台 `traffic`、`Service`、`simulate_service` 和 `HPA`，新增 `oscillation_period`，并打印：(7) Kubernetes 的规则在负载阶跃下的表现，以及分别去掉容差带、去掉窗口和两者都去掉时的表现。这些代码块不打印计时，运行约需 2 秒。
```python
import math
from dataclasses import dataclass

import numpy as np
import scipy.linalg as sla
import scipy.optimize as sopt
import scipy.signal as sig

import control as ct

# ---- from loops.py: state space, discretisation, plants, frequency response and margins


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


def c2d_tustin(A, B, C, D, h):
    """Bilinear (Tustin) discretisation, s = (2/h)(z - 1)/(z + 1), as scipy.signal.cont2discrete does it:
    returns Ad, Bd, Cd, Dd with the same transfer function as the continuous system under that map."""
    A, B, C, D = as_ss(A, B, C, D)
    n = A.shape[0]
    M = np.eye(n) - A * h / 2
    Ad = np.linalg.solve(M, np.eye(n) + A * h / 2)
    Bd = np.linalg.solve(M, B * h)
    Cd = np.linalg.solve(M.T, C.T).T
    Dd = D + C @ Bd / 2
    return Ad, Bd, Cd, Dd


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


def tf_eval(num, den, s):
    """G(s) = num(s)/den(s) at a complex point or array of points."""
    return np.polyval(num, s) / np.polyval(den, s)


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


# ---- new in this lesson


def dtf_eval(Ad, Bd, Cd, Dd, z):
    """H(z) = Cd (zI - Ad)^-1 Bd + Dd of a single-input, single-output discrete system at a point z."""
    n = Ad.shape[0]
    return (Cd @ np.linalg.solve(z * np.eye(n) - Ad, Bd) + Dd).item()


def sampled_pm(Ad, Bd, Cd, h):
    """Phase margin (degrees) and gain crossover of a sampled loop L(z) = Cd (zI - Ad)^-1 Bd, read on the unit
    circle z = exp(jwh) below the Nyquist frequency pi/h, with the phase unwrapped from low frequency."""
    D0 = np.zeros((1, 1))
    w = np.linspace(1e-4, math.pi / h, 4001)[:-1]
    Lw = np.array([dtf_eval(Ad, Bd, Cd, D0, np.exp(1j * x * h)) for x in w])
    ph = np.unwrap(np.angle(Lw))
    k = int(np.nonzero((np.abs(Lw[:-1]) > 1) & (np.abs(Lw[1:]) <= 1))[0][0])
    wgc = sopt.brentq(lambda x: abs(dtf_eval(Ad, Bd, Cd, D0, np.exp(1j * x * h))) - 1, w[k], w[k + 1], xtol=1e-14)
    p = np.angle(dtf_eval(Ad, Bd, Cd, D0, np.exp(1j * wgc * h)))
    p += 2 * np.pi * np.round((ph[k] - p) / (2 * np.pi))
    return 180 + math.degrees(p), wgc


def spectral_radius(M):
    """Largest eigenvalue modulus: a discrete loop x[k+1] = M x[k] is stable when it is below 1."""
    return max(abs(np.linalg.eigvals(M)))


def pi_queue_matrix(h, mu=10.0, kp=2 * 0.7 * math.sqrt(0.2) / 10, ki=0.02):
    """The autoscaler's PI loop sampled every h seconds, in deviations from the target: the queue integrates
    -mu n over each period with n held; n_k = kp e_k + I_k with the integral updated first,
    I_k = I_(k-1) + ki h e_k. State (e_k, I_(k-1))."""
    return np.array([[1 - mu * h * (kp + ki * h), -mu * h], [ki * h, 1.0]])


np.set_printoptions(precision=4, suppress=True)
mu, ki = 10.0, 0.02
kp = 2 * 0.7 * math.sqrt(mu * ki) / mu                 # Module 4: damping ratio 0.7, kp = 0.0626

print("1. Zero-order hold: one matrix exponential, against control.c2d")
for name, (A, B, C), h in (("car", cruise(), 1.0), ("CPU", thermal(), 1.0), ("DC motor", dc_motor(), 0.1)):
    Ad, Bd = c2d_zoh(A, B, h)
    ref = ct.c2d(ct.ss(A, B, C, 0), h, method="zoh")
    diff = max(abs(Ad - ref.A).max(), abs(Bd - ref.B).max())
    s = np.sort(np.linalg.eigvals(A).real)
    print(f"   {name:8s} h = {h:3}: difference {diff:.1e}; poles {np.sort(np.linalg.eigvals(Ad).real).round(4).tolist()}, "
          f"exp(sh) {np.exp(s * h).round(4).tolist()}; H(1) {dtf_eval(Ad, Bd, C, np.zeros((1, 1)), 1.0):.6f}, "
          f"P(0) {(-C @ np.linalg.solve(A, B)).item():.6f}")
    if name == "car":
        print(f"      Ad {Ad.item():.6f}, Bd {Bd.item():.4e}")

print("2. Tustin against control.c2d(method='tustin')")
h = 1.0
Ad, Bd, Cd, Dd = c2d_tustin(0.0, 1.0, ki, kp, h)
ref = ct.c2d(ct.ss(0.0, 1.0, ki, kp), h, method="tustin")
print(f"   PI, kp {kp:.4f}, ki {ki}, h = {h}: Ad {Ad.item():.4f}, Bd {Bd.item():.4f}, Cd {Cd.item():.4f}, "
      f"Dd {Dd.item():.4f}; control.c2d: Cd {ref.C.item():.4f}, Dd {ref.D.item():.4f}")
A, B, C = dc_motor()
h = 0.1
Ad, Bd, Cd, Dd = c2d_tustin(A, B, C, 0.0, h)
ref = ct.c2d(ct.ss(A, B, C, 0), h, method="tustin")
diff = max(abs(M1 - M2).max() for M1, M2 in ((Ad, ref.A), (Bd, ref.B), (Cd, ref.C), (Dd, ref.D)))
print(f"   DC motor, h = {h}: difference {diff:.1e}; Cd {Cd.round(4).tolist()} (C was {C.tolist()}), Dd {Dd.item():.5f}")
G = lambda s: (C @ np.linalg.solve(s * np.eye(2) - A, B)).item()
zs = np.exp(1j * np.linspace(0.01, 0.99 * math.pi, 50))
miss = lambda Cx, Dx: max(abs(dtf_eval(Ad, Bd, Cx, Dx, z) - G(2 / h * (z - 1) / (z + 1))) for z in zs)
assert miss(Cd, Dd) < 1e-13
print("      largest |H(z) - G(s)| on the sampled arc, s = (2/h)(z - 1)/(z + 1): < 1e-13; "
      f"keeping C and D: {miss(C, 0 * Dd):.1e}")
s_pole = np.sort(np.linalg.eigvals(A).real)
print(f"      poles {np.sort(np.linalg.eigvals(Ad).real).round(4).tolist()} = (1 + sh/2)/(1 - sh/2) "
      f"{((1 + s_pole * h / 2) / (1 - s_pole * h / 2)).round(4).tolist()}; the hold gives {np.exp(s_pole * h).round(4).tolist()}")

print("3. Two sequence models")
N, delta = 4, 0.1
n_, k_ = np.meshgrid(np.arange(N), np.arange(N), indexing="ij")
A_s4 = -np.where(n_ > k_, np.sqrt((2 * n_ + 1) * (2 * k_ + 1)), np.where(n_ == k_, n_ + 1, 0.0))   # S4, equation (2)
B_1, C_1 = np.ones((N, 1)), np.ones((1, N))
Ab = np.linalg.solve(np.eye(N) - delta / 2 * A_s4, np.eye(N) + delta / 2 * A_s4)                 # S4, equation (3)
Bb = np.linalg.solve(np.eye(N) - delta / 2 * A_s4, delta * B_1)
Ad, Bd, Cd, Dd = c2d_tustin(A_s4, B_1, C_1, 0.0, delta)
print(f"   S4 (HiPPO A, N = {N}, step {delta}): |A_bar - Ad| {abs(Ab - Ad).max():.1e}, |B_bar - Bd| {abs(Bb - Bd).max():.1e}; "
      f"c2d_tustin also moves C by up to {abs(Cd - C_1).max():.4f} and sets D to {Dd.item():.4f}")
zs = np.exp(1j * np.linspace(0.1, 3.0, 30))
ratio = np.array([z * dtf_eval(Ab, Bb, C_1, np.zeros((1, 1)), z) / dtf_eval(Ad, Bd, Cd, Dd, z) for z in zs])
assert abs(ratio - 2 * zs / (zs + 1)).max() < 1e-11
print("      S4 filter divided by the exact bilinear filter: maximum error against 2z/(z + 1) < 1e-11 on the grid")
A_mb = np.diag(-(np.arange(N) + 1.0))                                                # Mamba's real A: A_n = -(n + 1)
for delta in (0.1, 1.0):
    Ab = sla.expm(delta * A_mb)                                                       # Mamba, equation (4)
    Bb = np.linalg.solve(delta * A_mb, (Ab - np.eye(N)) @ (delta * B_1))
    Ad, Bd = c2d_zoh(A_mb, B_1, delta)
    a = np.diag(A_mb)
    print(f"   Mamba (A_n = -(n + 1), step {delta}): |A_bar - Ad| {abs(Ab - Ad).max():.1e}, |B_bar - Bd| {abs(Bb - Bd).max():.1e}")
    print(f"      poles: hold {np.diag(Ab).round(4).tolist()}, Tustin {((1 + delta * a / 2) / (1 - delta * a / 2)).round(4).tolist()}, "
          f"Euler {(1 + delta * a).round(4).tolist()}")

print("4. Aliasing: a load that bursts every 20 s, read every 15 s")
k = np.arange(40)
t = np.linspace(0, 15, 150001)
kept = abs(np.trapezoid(np.exp(2j * np.pi * t / 20), t)) / 15
print(f"   samples of the 20 s wave minus samples of a 60 s wave: largest {abs(np.cos(2 * np.pi * 15 * k / 20) - np.cos(2 * np.pi * 15 * k / 60)).max():.1e}; "
      f"averaged over each period it keeps {kept:.3f} of its amplitude")

print("5. The hold as a delay of h/2: L = 2/(s + 1)^3 with a zero-order hold, unity feedback")
num, den = [2.0], [1.0, 3.0, 3.0, 1.0]
Ac, Bc, Cc, _ = sig.tf2ss(num, den)
m0 = margins(num, den)
print(f"   continuous: PM {m0['pm']:.2f} deg at w_gc {m0['wgc']:.4f} (control.margin: {ct.margin(ct.tf(num, den))[1]:.2f})")
print("     h    sampled PM   w_gc    delay h/2   hold gain at w_gc")
for h in (0.1, 0.5, 1.0, 2.0):
    Ad, Bd = c2d_zoh(Ac, Bc, h)
    pm, wgc = sampled_pm(Ad, Bd, Cc, h)
    print(f"   {h:4.1f}     {pm:6.2f}    {wgc:.4f}    {margins(num, den, delay=h / 2)['pm']:6.2f}       "
          f"{np.sinc(m0['wgc'] * h / 2 / np.pi):.4f}")
gap = lambda h: sampled_pm(*c2d_zoh(Ac, Bc, h), Cc, h)[0] - margins(num, den, delay=h / 2)["pm"] - 1.0
h1 = sopt.brentq(gap, 0.5, 1.0, xtol=1e-6)
print(f"   the delay estimate is 1 degree low from h = {h1:.4f} s, where w_gc h = {m0['wgc'] * h1:.3f}")
md = margins(num, den, delay=0.5)
print(f"   control.margin of the sampled loop at h = 1: PM {ct.margin(ct.c2d(ct.ss(Ac, Bc, Cc, 0), 1.0))[1]:.2f}; "
      f"with a 0.5 s delay instead: GM {md['gm']:.3f}, w_gc {md['wgc']:.4f}")
closed = lambda h: c2d_zoh(Ac, Bc, h)[0] - c2d_zoh(Ac, Bc, h)[1] @ Cc
h3 = sopt.brentq(lambda h: spectral_radius(closed(h)) - 1, 3.5, 4.0, xtol=1e-12)
z3 = ct.poles(ct.feedback(ct.c2d(ct.ss(Ac, Bc, Cc, 0), h3), 1))
tau3 = math.radians(m0["pm"]) / m0["wgc"]
print(f"   unstable from h = {h3:.3f} s: poles {np.sort(z3.real).round(3).tolist()} (control.feedback of control.c2d); "
      f"delay estimate 2 x {tau3:.3f} = {2 * tau3:.3f} s")

print("6. The PI autoscaler sampled every h seconds: mu = 10, ki = 0.02, kp = 0.0626, integral updated first")
print(f"   h = 1: eigenvalue modulus {spectral_radius(pi_queue_matrix(1.0)):.4f}; integral alone (kp = 0): "
      f"{abs(np.linalg.eigvals(pi_queue_matrix(1.0, kp=0.0))).round(4).tolist()}")
h_pi = sopt.brentq(lambda h: spectral_radius(pi_queue_matrix(h)) - 1, 1.0, 3.0, xtol=1e-12)
mpi = margins([mu * kp, mu * ki], [1.0, 0.0, 0.0])
print(f"   unstable from h = {h_pi:.3f} s: poles {np.sort(np.linalg.eigvals(pi_queue_matrix(h_pi)).real).round(3).tolist()}; "
      f"at the HPA's 15 s the spectral radius is {spectral_radius(pi_queue_matrix(15.0)):.1f}")
print(f"   continuous loop: PM {mpi['pm']:.2f} deg at w_gc {mpi['wgc']:.4f}; delay estimate "
      f"2 x {math.radians(mpi['pm']) / mpi['wgc']:.3f} = {2 * math.radians(mpi['pm']) / mpi['wgc']:.3f} s")
```
```output
1. Zero-order hold: one matrix exponential, against control.c2d
   car      h = 1.0: difference 0.0e+00; poles [0.9512], exp(sh) [0.9512]; H(1) 0.016667, P(0) 0.016667
      Ad 0.951229, Bd 8.1284e-04
   CPU      h = 1.0: difference 0.0e+00; poles [0.9355], exp(sh) [0.9355]; H(1) 0.300000, P(0) 0.300000
   DC motor h = 0.1: difference 0.0e+00; poles [0.368, 0.8185], exp(sh) [0.368, 0.8185]; H(1) 0.099900, P(0) 0.099900
2. Tustin against control.c2d(method='tustin')
   PI, kp 0.0626, ki 0.02, h = 1.0: Ad 1.0000, Bd 1.0000, Cd 0.0200, Dd 0.0726; control.c2d: Cd 0.0200, Dd 0.0726
   DC motor, h = 0.1: difference 0.0e+00; Cd [[0.6666, 0.0303]] (C was [[1.0, 0.0]]), Dd 0.00303
      largest |H(z) - G(s)| on the sampled arc, s = (2/h)(z - 1)/(z + 1): < 1e-13; keeping C and D: 8.3e-03
      poles [0.3334, 0.818] = (1 + sh/2)/(1 - sh/2) [0.3334, 0.818]; the hold gives [0.368, 0.8185]
3. Two sequence models
   S4 (HiPPO A, N = 4, step 0.1): |A_bar - Ad| 0.0e+00, |B_bar - Bd| 0.0e+00; c2d_tustin also moves C by up to 0.3798 and sets D to 0.1418
      S4 filter divided by the exact bilinear filter: maximum error against 2z/(z + 1) < 1e-11 on the grid
   Mamba (A_n = -(n + 1), step 0.1): |A_bar - Ad| 1.1e-16, |B_bar - Bd| 4.2e-17
      poles: hold [0.9048, 0.8187, 0.7408, 0.6703], Tustin [0.9048, 0.8182, 0.7391, 0.6667], Euler [0.9, 0.8, 0.7, 0.6]
   Mamba (A_n = -(n + 1), step 1.0): |A_bar - Ad| 9.5e-15, |B_bar - Bd| 2.4e-15
      poles: hold [0.3679, 0.1353, 0.0498, 0.0183], Tustin [0.3333, 0.0, -0.2, -0.3333], Euler [0.0, -1.0, -2.0, -3.0]
4. Aliasing: a load that bursts every 20 s, read every 15 s
   samples of the 20 s wave minus samples of a 60 s wave: largest 4.5e-14; averaged over each period it keeps 0.300 of its amplitude
5. The hold as a delay of h/2: L = 2/(s + 1)^3 with a zero-order hold, unity feedback
   continuous: PM 67.60 deg at w_gc 0.7664 (control.margin: 67.60)
     h    sampled PM   w_gc    delay h/2   hold gain at w_gc
    0.1      65.42    0.7663     65.40       0.9998
    0.5      57.14    0.7621     56.62       0.9939
    1.0      48.06    0.7488     45.64       0.9757
    2.0      36.97    0.6940     23.69       0.9049
   the delay estimate is 1 degree low from h = 0.6750 s, where w_gc h = 0.517
   control.margin of the sampled loop at h = 1: PM 48.06; with a 0.5 s delay instead: GM 1.772, w_gc 0.7664
   unstable from h = 3.807 s: poles [-1.0, -0.387, -0.011] (control.feedback of control.c2d); delay estimate 2 x 1.539 = 3.079 s
6. The PI autoscaler sampled every h seconds: mu = 10, ki = 0.02, kp = 0.0626, integral updated first
   h = 1: eigenvalue modulus 0.6115; integral alone (kp = 0): [1.0, 1.0]
   unstable from h = 2.328 s: poles [-1.0, 0.458]; at the HPA's 15 s the spectral radius is 52.6
   continuous loop: PM 65.16 deg at w_gc 0.6899; delay estimate 2 x 1.648 = 3.296 s
```
```python
import math
from dataclasses import dataclass
import numpy as np

# ---- from loops.py: the autoscaling testbed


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


class HPA:
    """Kubernetes' Horizontal Pod Autoscaler rule (pkg/controller/podautoscaler, no behaviour block set):
    every sync period, the recommendation is ceil(ready * metric / target), or the current count if
    metric/target is within the tolerance band of 1; the result is the largest recommendation of the
    stabilisation window (stabilizeRecommendation), capped at max(2 * current, 4) replicas
    (calculateScaleUpLimit), so scale-ups are immediate and scale-downs wait. Defaults from the controller's
    configuration: sync period 15 s, tolerance 0.1, window 5 minutes."""

    def __init__(self, target=0.7, tolerance=0.1, sync=15, window=300):
        self.target, self.tolerance, self.sync, self.window = target, tolerance, sync, window
        self.t, self.recs, self.current = 0, [], None

    def __call__(self, obs):
        if self.current is None:
            self.current = obs["desired"]
        if self.t % self.sync == 0:
            ratio = obs["utilisation"] / self.target
            rec = self.current if abs(ratio - 1) <= self.tolerance else math.ceil(obs["ready"] * ratio)
            # stabilizeRecommendation: keep the raw recommendation, take the largest of the window
            # (one expires only when it is strictly older than the window: Before(cutoff))...
            self.recs = [(t, r) for t, r in self.recs if t >= self.t - self.window] + [(self.t, rec)]
            stabilised = max(r for _, r in self.recs)
            # ...then convertDesiredReplicasWithRules caps a scale-up at max(2 * current, 4)
            self.current = min(stabilised, max(2 * self.current, 4))
        self.t += 1
        return self.current

# ---- new in this lesson


def oscillation_period(x, shortest=20, longest=300):
    """The lag (in samples) of the highest peak of x's autocorrelation between shortest and longest."""
    x = np.asarray(x, dtype=float) - np.mean(x)
    ac = np.correlate(x, x, "full")[len(x) - 1:]
    return shortest + int(np.argmax(ac[shortest:longest]))


lam = traffic("step", 1800, seed=0)        # 60 requests/s, then 90 from t = 600 s, 5% noise
print("7. Kubernetes' rule on the testbed: 60 -> 90 requests/s at t = 600 s, 30 minutes, mu = 10, target 0.7")
print("   metric delay  tolerance  window   changes  peak queue  replicas      mean")
for delay, tol, window in ((0, 0.1, 300), (15, 0.1, 300), (15, 0.1, 0), (15, 0.0, 300), (15, 0.0, 0),
                          (30, 0.1, 300), (30, 0.1, 0), (30, 0.0, 300), (30, 0.0, 0)):
    out = simulate_service(Service(mu=10.0, metric_delay=delay), lam, HPA(tolerance=tol, window=window))
    changes = int(np.sum(np.diff(out["desired"]) != 0))
    print(f"   {delay:6d} s      {tol:5.1f}   {window:6d} s   {changes:5d}   {out['queue'].max():8.1f}     "
          f"{out['ready'].min():2.0f} to {out['ready'].max():2.0f}    {out['ready'].mean():5.2f}")
    if tol == 0.1 and window == 300 and delay < 30:
        moves = np.nonzero(np.diff(out["desired"]) != 0)[0] + 1
        print("      replicas at t = 0:", int(out["desired"][0]), " then", [(int(k), int(out["desired"][k])) for k in moves])
    if delay == 15 and window == 0:
        print(f"      period of the oscillation over the first 600 s: {oscillation_period(out['ready'][:600])} s")
```
```output
7. Kubernetes' rule on the testbed: 60 -> 90 requests/s at t = 600 s, 30 minutes, mu = 10, target 0.7
   metric delay  tolerance  window   changes  peak queue  replicas      mean
        0 s        0.1      300 s       2        0.4      6 to 15    12.23
      replicas at t = 0: 9  then [(600, 13), (1290, 15)]
       15 s        0.1      300 s       5        0.4      6 to 17    13.71
      replicas at t = 0: 9  then [(15, 13), (345, 10), (615, 13), (630, 17), (960, 14)]
       15 s        0.1        0 s      71      282.6      6 to 20    11.95
      period of the oscillation over the first 600 s: 90 s
       15 s        0.0      300 s       9        0.4      6 to 17    13.98
       15 s        0.0        0 s     102      296.8      6 to 22    12.18
      period of the oscillation over the first 600 s: 90 s
       30 s        0.1      300 s      10        0.4      6 to 21    15.58
       30 s        0.1        0 s     115     4059.4      1 to 50    14.72
       30 s        0.0      300 s      13        0.4      6 to 21    15.85
       30 s        0.0        0 s     118     4059.4      1 to 50    14.72
```
:::

指标为最新时，规则的表现正如无差拍分析所预测：一开始就是 9 个副本，在阶跃到来的那次同步（$t=600$ s）变为 13 个，几乎没有排队。随后在 $t=1{,}290$ s，噪声把比值推过 1.1，副本数升到 15，再也没有回来。在 15 个副本时，比值平均为 $90/(150\times0.7)=0.857$，但由于 5% 的噪声，有些同步落在容差带内，每一次都在窗口中再记下一个 15。死区加上窗口，在噪声下会像棘轮一样只升不降。指标滞后一个同步周期时，测试平台的规则会根据同一个过时的读数动作两次：$t=15$ s 时升到 13 个副本，630 s 时升到 17 个，每次超调都保持 300 s，所以平均运行 13.71 个副本，而指标为最新时是 12.23 个。去掉窗口，回路就像线性分析预测的那样以 90 s 的周期振荡，30 分钟内改变副本数 71 次，队列最长达到 283 个请求。再去掉容差带，副本数改变 102 次。保留窗口而去掉容差带，副本数改变 9 次，队列峰值为 0.4 个请求。使这个回路稳定的是窗口；死区只是阻止了小的变动。指标滞后两个同步周期时，两个特性都没有的回路会撞上副本数的上下限 1 和 50，积压起 4,059 个请求的队列，而完整的规则仍然稳住了，副本数改变 10 次，平均 15.58 个；练习 7.3 解释其原因。
```check
rounds(Rational(90, 150)/Rational(7, 10), "0.857")
holds(Rational(90, 150)/Rational(7, 10) < Rational(9, 10))
```

## 本站相关内容 {#elsewhere}

[微积分，模块 13](../calculus/module_13_ZH.html#linear) 求解了一阶线性方程，它在一个周期内的解就是零阶保持离散化；[其中关于欧拉方法的一节](../calculus/module_13_ZH.html#euler)所走的那一步，对积分器来说在零阶保持下是精确的。[线性代数，模块 9](../linear-algebra/module_09_ZH.html#diagonalisation) 把矩阵对角化，这把 $e^{Ah}$ 变成对角线上的 $e^{\lambda h}$。[AI 与大语言模型的数学基础，模块 17](../ai-maths/module_17_ZH.html#products) 说明了为什么谱半径决定线性递推是增长还是衰减，这正是本课的离散稳定性判据；[该系列的模块 16](../ai-maths/module_16_ZH.html#fourier) 介绍离散傅里叶变换，混叠就存在于这个频率视角中。[AI 系统，模块 3](../ai-systems/module_03_ZH.html#queues) 讨论自动扩缩器所控制的队列。在本系列中，模块 3 介绍了拉普拉斯变换，它的离散对应物就是 $z$ 变换；模块 4 设计了 PI 自动扩缩器；模块 6 度量了时滞造成的相位损失；[模块 8](module_08_ZH.html#cartpole) 以 Gymnasium 的采样周期 0.02 s 运行控制器；模块 11 把副本数限制作为约束纳入模型预测控制；模块 12 在同一个测试平台上把 HPA 与经过设计的控制器作比较。

本课假定每次采样都准时进行。[嵌入式与实时系统，模块 1](../embedded-systems/module_01_ZH.html#requirement) 把这个假定写成一条需求，[该课程的模块 5](../embedded-systems/module_05_ZH.html#bound) 则算出采样最多会晚多久。

## 练习 {#exercises}

:::: exercise CPU，每秒一个采样 {#ex-7-1} ★
在 $h=1$ s 的零阶保持下离散化 `thermal()`，即 $C_{th}\dot T=P-T/R$，其中 $R=0.3$ K/W，$C_{th}=50$ J/K。(a) 求 $A_d$、$B_d$ 和静态增益。(b) 欧拉方法给出 $A_E=1-h/15$ 和 $B_E=h/C_{th}$。加以比较，并求欧拉方法的极点离开单位圆时的采样周期。在这个周期下，零阶保持的极点在哪里？
::: solution
(a) 这里 $a=-1/15$，$b=1/50$，所以 $A_d=e^{-1/15}=0.935507$，$B_d=\tfrac ba(e^{ah}-1)=0.3(1-e^{-1/15})=0.019348$ K/W，即输入功率每增加 1 W 并保持一个周期，周期末的温度就相应提高 0.019348 K。静态增益为 $B_d/(1-A_d)=0.3$ K/W，即 $R$，零阶保持理应如此。

(b) 欧拉方法给出 $A_E=0.933333$ 和 $B_E=0.02$，在 $h=1$ s 时很接近，这时 $h$ 是时间常数的十五分之一。它的极点 $1-h/15$ 在 $h=30$ s 时恰好等于 $-1$。超过这个周期，即使 CPU 的连续模型稳定，欧拉法的数值解也会发散。零阶保持的极点是 $e^{-h/15}$，对每个 $h$ 都在 0 和 1 之间：$h=30$ s 时为 $e^{-2}=0.1353$。
```check
Ad_cpu = exp(-Rational(1, 15))
Bd_cpu = Rational(1, 50)/(-Rational(1, 15))*(exp(-Rational(1, 15)) - 1)
rounds(Ad_cpu, "0.935507")
same(Bd_cpu, Rational(3, 10)*(1 - exp(-Rational(1, 15))))
rounds(Bd_cpu, "0.019348")
same(simplify(Bd_cpu/(1 - Ad_cpu)), Rational(3, 10))
rounds(1 - Rational(1, 15), "0.933333")
same(Rational(1, 50), Rational(2, 100))
hE_ = symbols('hE_', positive=True)
same(solve(Eq(1 - hE_/15, -1), hE_), [30])
rounds(exp(-Rational(30, 15)), "0.1353")
```
:::
::::

:::: exercise 在输出之后更新积分 {#ex-7-2} ★★
按 `loops.PID` 的步骤顺序运行 PI 自动扩缩器：先 $n_k=n_0+k_pe_k+I_k$，再 $I_{k+1}=I_k+k_ihe_k$，其中 $\mu=10$，$k_i=0.02$，$k_p=0.0626$。(a) 写出采样回路的矩阵及其特征多项式。(b) 它在多长的采样周期下失稳？怎样失稳？(c) 按这种顺序，模块 1 的纯积分回路（$k_p=0$）会怎样？
::: solution
(a) 取状态 $(e_k,I_k)$：$e_{k+1}=(1-\mu hk_p)e_k-\mu hI_k$，$I_{k+1}=k_ihe_k+I_k$，所以特征多项式为 $z^2-(2-\mu k_ph)z+(1-\mu k_ph+\mu k_ih^2)$。

(b) $1+a_1+a_0=\mu k_ih^2>0$。$1-a_1+a_0=4-2\mu k_ph+\mu k_ih^2$ 没有实根，因为 $4\mu^2k_p^2-16\mu k_i=-1.63<0$，所以它总是正的，没有极点会到达 $z=-1$。剩下的条件是 $|a_0|<1$。$a_0>-1$ 总是成立，因为 $\mu k_ih^2-\mu k_ph+2$ 也没有实根（$\mu^2k_p^2-8\mu k_i=-1.21$）；而 $a_0<1$ 在 $\mu k_ih^2<\mu k_ph$，即 $h<k_p/k_i=2\zeta/\omega_n=3.13$ s 时成立。在临界周期处，一对复极点位于单位圆上。再增大采样周期，振幅就会增长，振荡周期也不同于正负交替时的两个采样周期。仅改变更新顺序，就使上限比原来的 2.33 s 提高了 34%。

(c) 取 $k_p=0$，$a_0=1+\mu k_ih^2>1$：对每个 $h$，极点都在单位圆外，$h=1$ s 时模为 $\sqrt{1.2}=1.095$。先更新积分时永远振荡的纯积分回路，现在在任何采样周期下都发散。
```check
h72_, z72_ = symbols('h72_', positive=True), symbols('z72_')
mu_, ki0_ = 10, Rational(2, 100)
kp0_ = 2*Rational(7, 10)*sqrt(mu_*ki0_)/mu_
M72_ = Matrix([[1 - mu_*h72_*kp0_, -mu_*h72_], [ki0_*h72_, 1]])
cp72_ = expand(M72_.charpoly(z72_).as_expr())
same(cp72_, expand(z72_**2 - (2 - mu_*kp0_*h72_)*z72_ + 1 - mu_*kp0_*h72_ + mu_*ki0_*h72_**2))
rounds(4*mu_**2*kp0_**2 - 16*mu_*ki0_, "-1.63")
rounds(mu_**2*kp0_**2 - 8*mu_*ki0_, "-1.21")
same(solve(Eq(mu_*ki0_*h72_**2, mu_*kp0_*h72_), h72_), [kp0_/ki0_])
rounds(kp0_/ki0_, "3.13")
same(simplify(kp0_/ki0_ - 2*Rational(7, 10)/sqrt(mu_*ki0_)), 0)
roots72_ = [r for r in solve(cp72_.subs(h72_, kp0_/ki0_), z72_)]
same([simplify(Abs(r)) for r in roots72_], [1, 1])
holds(all(im(r) != 0 for r in roots72_))
hs2_ = (sqrt(mu_**2*kp0_**2 + 4*mu_*ki0_) - mu_*kp0_)/(mu_*ki0_)
rounds((kp0_/ki0_ - hs2_)/hs2_*100, "34")
rounds(sqrt(1 + mu_*ki0_), "1.095")
```
:::
::::

:::: exercise 滞后两个同步周期的指标 {#ex-7-3} ★★★
在理想比值模型中，如果 HPA 的指标滞后两个同步周期，副本数的对数满足 $x_{k+1}=x_k-x_{k-2}+c$。(a) 求特征多项式及其根。回路稳定吗？(b) 振荡增长得多快？周期是多少？(c) 代码示例运行了这种情况。在这次仿真中，控制住振荡的是容差带还是窗口？为什么？
::: solution
(a) 代入 $x_k-c=z^k$ 得 $z^3=z^2-1$，即 $z^3-z^2+1=0$，根为 $-0.7549$ 和 $0.8774\pm0.7449j$。这对复根的模为 1.1510，在单位圆外：不稳定。

(b) $\ln n$ 的振荡每次同步增长 15.1%；这对复根的辐角分别约为 ±0.7039 rad，给出周期 $2\pi/0.7039=8.93$ 次同步，即 134 s。

(c) 本次仿真中窗口控制住了振荡。容差带只在比值偏离 1 不超过 10% 时才抑制动作，较大的偏差仍会引起调整。窗口在每个推荐值产生后的 300 s 内阻止副本数降到该值以下，这超过振荡的两个周期，从而去掉了振荡赖以增长的下摆。在代码示例中，两个特性都没有的回路把副本数推到测试平台的上下限 1 和 50，积压起 4,059 个请求的队列；只有容差带也好不了多少，副本数改变 115 次，队列同样长。只有窗口时，副本数改变 13 次，队列峰值为 0.4 个请求；完整的规则改变 10 次，队列峰值相同，代价是平均 15.58 个副本，而原本 9 个、之后 13 个就够了。
```check
zt_ = symbols('zt_')
rr_ = Poly(zt_**3 - zt_**2 + 1, zt_).nroots(n=30)
real_ = [r for r in rr_ if abs(im(r)) < 1e-20]
cplx_ = [r for r in rr_ if im(r) > 0]
rounds(re(real_[0]), "-0.7549")
rounds(re(cplx_[0]), "0.8774")
rounds(im(cplx_[0]), "0.7449")
rounds(Abs(cplx_[0]), "1.1510")
rounds((Abs(cplx_[0]) - 1)*100, "15.1")
rounds(arg(cplx_[0]), "0.7039")
rounds(2*pi/arg(cplx_[0]), "8.93")
rounds(2*pi/arg(cplx_[0])*15, "134")
holds(300 > 2*2*pi/arg(cplx_[0])*15)
```
:::
::::

## 自测 {#quiz}

```quiz
? 位于 $s=-2$ 的稳定连续极点经零阶保持以 $h=0.1$ s 采样。离散极点在哪里？
- [ ] 在 0.8，即欧拉方法走一步的结果
- [x] 在 $e^{-0.2}\approx0.819$，位于单位圆内
- [ ] 在 $-0.2$，因为 $z=sh$
> 在零阶保持下，每个状态特征值都映射到 $z=e^{sh}$，左半平面映射到单位圆盘内。

? 为什么双线性变换除了改变 $A$ 和 $B$，还要改变 $C$ 和 $D$？
- [x] 为了使离散传递函数等于把 $s$ 换成 $\tfrac2h\tfrac{z-1}{z+1}$ 后的连续传递函数
- [ ] 因为它的离散状态等于连续状态在采样时刻的值
- [ ] 为了使离散控制器成为因果的
> 变换后的状态混合了梯形法的状态和当前输入。保留 $C$ 和 $D$ 会得到另一个滤波器，对 $h=0.1$ s 的电机偏差达 $8.3\times10^{-3}$。

? 滞后一个同步周期的指标使 HPA 的比值规则以 90 s 的周期振荡。在测试平台上，规则的哪个特性阻止了这种振荡？
- [ ] ±0.1 的容差带
- [x] 缩容时 300 s 的稳定窗口
- [ ] $\max(2\times\text{当前副本数},4)$ 的扩容上限
> 没有窗口时，规则在 30 分钟内改变副本数 71 次，再去掉容差带则为 102 次；有窗口时为 5 次，去掉容差带后为 9 次。
```
