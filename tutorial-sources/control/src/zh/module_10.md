---
title: 卡尔曼滤波器
part: 3
minutes: 90
needs: 模块 8 和 9；计算机科学与人工智能的数学基础，模块 21 到 25 会有帮助
lead: 把模型的预测和带噪声的测量值按各自的不确定性加权，以此估计无法测量的状态；然后把估计值放进反馈回路，看看这样做的代价。
goals:
  - 用贝叶斯法则推导高斯模型下的卡尔曼校正公式，并用 loops.KalmanFilter 运行预测和校正
  - 用两种约定计算稳态增益；对本系列的跟踪例子，滤波增益为 (0.1822, 0.1809)，而 python-control 的 dlqe 返回用 A 左乘滤波增益的结果 (0.2003, 0.1809)
  - 根据噪声协方差对均方根误差的影响来整定它们，把滤波器与 LQR 结合，解释为什么 LQG 没有统一的正稳定裕度下界，并对自动扩缩器带噪声的到达率进行滤波
---

[模块 9](module_09_ZH.html#riccati) 的调节器需要完整的状态，而[模块 8](module_08_ZH.html) 的观测器用手工配置的极点从输出中估计状态。真实的传感器有噪声，真实的模型会漂移，合适的观测器增益取决于两者各有多少：模型差时依靠测量值，传感器差时依靠模型。**卡尔曼滤波器**（Kalman filter；Kalman，1960，“A new approach to linear filtering and prediction problems”）就是在高斯噪声下最优地做出这种权衡的观测器。每次采样时，它先根据模型预测状态，再用新的测量值按贝叶斯法则（Bayes' rule）校正这个预测；在下文给出的条件下，它的增益最终收敛到一个常数，这个常数来自把矩阵转置后的模块 9 的里卡蒂方程。本课推导这个滤波器，用三种方法、按两种约定计算它的增益，说明噪声协方差设错时会发生什么，把它和 LQR 放进同一个回路，并用它让自动扩缩器平稳下来。

## 用测量值更新高斯分布 {#bayes}

从一个数开始。测量之前，对 $x$ 的信念是均值为 $m$、方差为 $P>0$ 的高斯分布，即**先验**（prior）；测量值为 $y=x+v$，噪声 $v$ 是独立于 $x$ 的零均值高斯噪声，方差为 $R>0$。由贝叶斯法则（[计算机科学与人工智能的数学基础，模块 21](../math/module_21_ZH.html#s4)），**后验**（posterior）密度正比于 $e^{-(x-m)^2/(2P)}\,e^{-(y-x)^2/(2R)}$，对 $x$ 配方可知它仍是高斯分布，并且
$$
\begin{aligned}
\tfrac1{P^+}&=\tfrac1P+\tfrac1R,\\
m^+&=m+K(y-m),\quad K=\tfrac{P}{P+R}.
\end{aligned}
$$
精度（precision）相加，所以后验比任何一个来源都窄，均值朝测量值移动比例 $K$：先验一无所知时（$P\to\infty$）一直移到测量值，传感器毫无用处时（$R\to\infty$）完全不动。$P^+=PR/(P+R)=(1-K)P$。

对先验均值为 $\hat x^-$、协方差为 $P^-$ 的高斯状态向量，以及噪声独立于状态、服从零均值高斯分布且协方差矩阵 $R$ 正定的测量值 $y=Cx+v$，状态和测量值服从联合高斯分布：$y$ 的均值为 $C\hat x^-$，协方差为 $S=CP^-C^\top+R$，$x$ 与 $y$ 之间的协方差为 $P^-C^\top$。以高斯分布的一部分为条件求其余部分的分布（[计算机科学与人工智能的数学基础，模块 23](../math/module_23_ZH.html#s6) 讨论协方差矩阵），就得到**校正**（correction）：
$$
\begin{aligned}
\hat x^+&=\hat x^-+K(y-C\hat x^-),\\
K&=P^-C^\top S^{-1},\\
P^+&=(I-KC)P^-.
\end{aligned}
$$
$y-C\hat x^-$ 是**新息**（innovation），即实测值与预测测量值之差，$S$ 是它的协方差；**滤波增益**（filter gain）$K$ 决定相信它多少。设初始状态为高斯向量，过程噪声与测量噪声均为零均值高斯噪声，各时刻和各来源的噪声相互独立，并与初始状态独立。模型 $x_{k+1}=Ax_k+Bu_k+w_k$（过程噪声（process noise）$w$ 的协方差为 $Q$）给出**预测**（prediction）：
$$
\begin{aligned}
\hat x^-_{k+1}&=A\hat x^+_k+Bu_k,\\
P^-_{k+1}&=AP^+_kA^\top+Q .
\end{aligned}
$$
高斯分布经过线性映射仍是高斯分布，所以循环闭合了：预测，校正，再预测。对高斯噪声，滤波器更新后的均值和协方差恰好就是给定迄今所有测量值时状态的后验均值和后验协方差（[计算机科学与人工智能的数学基础，模块 25](../math/module_25_ZH.html#s5) 针对 beta 先验，用新数据更新后验）；输入固定且均值、协方差及不相关条件相同时，即使不服从高斯分布，它仍是测量值的仿射估计中均方误差最小的。有两点值得注意。协方差递推不依赖具体的测量值，所以在第一个测量值到达之前就能算出增益。初始条件固定时，$Q$ 和 $R$ 是调节参数：它们说明对模型和传感器信任到什么程度。

`loops.KalmanFilter` 保存 $\hat x$ 和 $P$；`predict(u)` 形成先验，`update(y)` 形成后验。它用 **Joseph 形式**（Joseph form）写出 $P^+$：$(I-KC)P^-(I-KC)^\top+KRK^\top$，对这个 $K$，它等于 $(I-KC)P^-$，并能减小舍入误差破坏对称性和半正定性的风险。本系列的跟踪例子描述一个以大致恒定的速度运动的物体的位置和速度，每 $h=0.1$ s 采样一次：$A=\begin{bmatrix}1&0.1\\0&1\end{bmatrix}$，只测量位置，$C=\begin{bmatrix}1&0\end{bmatrix}$，$R=0.25$，过程噪声的协方差为 $Q=\operatorname{diag}(10^{-4},10^{-2})$，速度分量的噪声方差较大。

::: example 到达率的一次读数
一个自动扩缩器预测每秒 60 个请求，方差为 16（标准差为 4），而从一个计数器读到 70，计数器噪声的方差为 9（标准差为每秒 3 个请求，即 60 的 5%）。增益为 $K=16/(16+9)=0.64$，所以估计值移到 $60+0.64\times10=66.4$，方差为 $16\times9/25=5.76$，标准差为 2.4：比预测的标准差 4 和计数器的标准差 3 都小。用精度表示，$1/16+1/9=25/144$，而 $144/25=5.76$。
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

::: example 跟踪滤波器的第一步
从 $\hat x=(0,0)$ 和 $P=I$ 出发，预测给出 $P^-=AA^\top+Q=\begin{bmatrix}1.0101&0.1\\0.1&1.01\end{bmatrix}$，所以 $S=1.0101+0.25=1.2601$，$K=(1.0101,\,0.1)/1.2601=(0.8016,\,0.0794)$。先验的不确定性很大，而传感器的方差只有 0.25，这意味着第一次校正时，位置测量值的权重约为 80%。第二个元素更重要：对位置的测量会改变对速度的估计，尽管速度从未被测量，这是因为预测使两者相关了（非对角线上的 0.1）。滤波器正是这样才得以了解速度。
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

## 稳态增益及其整定 {#gain}

把校正代入预测，先验协方差就服从它自己的递推：
$$
\begin{aligned}
P^-_{k+1}={}&AP^-_kA^\top+Q\\
&-AP^-_kC^\top S_k^{-1}CP^-_kA^\top,
\end{aligned}
$$
这就是模块 9 的里卡蒂递推，只是用 $A^\top$ 代替 $A$，用 $C^\top$ 代替 $B$：滤波器是调节器的**对偶**（dual），调节器在时间上向后运行，而滤波器向前运行。当 $(A,C)$ 可检测、并且$(A,Q^{1/2})$ 可镇定（包括单位圆上的模态）时，它收敛到一个 DARE 的解，`loops.kalman_gain` 通过对转置后的矩阵调用 SciPy 的 `solve_discrete_are` 得到这个解。对跟踪例子，稳态滤波增益为 $K=(0.1822,0.1809)$：迭代的递推、`kalman_gain` 和 python-control 的结果在 $10^{-14}$ 以内一致。

同一个滤波器有两种写法，各个库返回哪个增益也不一致。**滤波形式**（filter form）保存后验：$\hat x^+=\hat x^-+K(y-C\hat x^-)$，然后预测。**预测形式**（predictor form）只保存预测，写成一个递推：
$$
\hat x^-_{k+1}=A\hat x^-_k+Bu_k+L(y_k-C\hat x^-_k),
$$
这就是模块 8 的观测器，其中**预测增益**（predictor gain）为 $L=AK$。python-control 的 `dlqe(A, G, C, QN, RN)` 返回 $L$（它的文档写明了这种形式）、先验协方差和 $A-LC$ 的特征值。对跟踪例子，$L=(0.1822+0.1\times0.1809,\ 0.1809)=(0.2003,0.1809)$：把 `dlqe` 的增益直接放进滤波形式，就会把位置校正量放大约 10%。估计器的特征值为 $0.8998\pm0.0898j$，因此齐次误差模态每步约衰减至原来的 0.904 倍。过程噪声和测量噪声会不断激发这些模态。

增益收敛得很快。从 $P=I$ 开始，第一次更新后它是 $(0.8016,0.0794)$，从第 29 次更新起与稳态相差不到 1%，第 300 次更新后为 $(0.1822,0.1809)$，这时滤波器自己给出的位置后验标准差为 0.2134。在代码示例带固定种子的运行中，第 50 到 299 步（与代码和演示一样从 0 数起）上估计值的位置均方根误差（RMS error）为 0.2436，而原始测量值的为 0.5305。

滤波器使用的是我们设定的 $Q$ 和 $R$，整定这两个矩阵是主要工作。把 $Q$、$R$ **和初始协方差**乘以同一正因子。由递推式可见，每个 $P$ 都乘以该因子，而对相同的数据和初始均值，$K$ 和估计值保持不变。若初始协方差固定，暂态通常会变化。只要里卡蒂递推收敛到相应的稳定化解，稳态增益仍然不变。$Q$ 太小或 $R$ 太大，会使滤波器信任它的模型：增益小，估计值滞后于真实的变化。$Q$ 太大或 $R$ 太小，会使它追着测量值跑：增益大，噪声会漏过去。报告的不确定性也会有偏差。在本例中，偏差方向取决于哪个协方差设得不准：$Q$ 太小时，报告值小于真实误差；$Q$ 太大时，报告值略大；而错误的 $R$ 还会缩放报告的方差，所以 $R$ 太大会夸大误差，太小会低估误差（见下面的例题）。将假定的 $Q$ 乘以 $q$，仿真 20,000 步。下表给出剔除前 50 步后的位置均方根误差。代码示例还用李雅普诺夫方程计算了稳态均方根误差。

| $q$ | 仿真测得的均方根误差 | 滤波器自己的 $\sigma$ |
|---|---|---|
| 0.01 | 0.6323 | 0.1238 |
| 1 | 0.2116 | 0.2134 |
| 100 | 0.3132 | 0.3489 |

协方差设定正确时，均方根误差最小，与滤波器报告的标准差接近。若将过程噪声协方差设为真实值的百分之一，实际误差约为报告值的五倍。失调滤波器的真实误差可以算出来，而不必仿真：后验误差服从 $e^+_{k+1}=(I-KC)(Ae^+_k+w_k)-Kv_{k+1}$，所以它的稳态协方差满足一个离散李雅普诺夫方程。实践中，$R$ 来自传感器，方法是测量一个静止不动的东西；$Q$ 才是真正需要选择的，检验标准是一致性（consistency）：实际误差，或者新息，应当和滤波器所说的一样大。

::: widget name=kalman
这个演示运行跟踪例子：从静止开始，以 0.1 s 为步长走 300 步，位置的测量噪声方差为 0.25，`loops.KalmanFilter` 假定真实 $Q$ 的 $q$ 倍和真实 $R$ 的 $r$ 倍，从 $\hat x=(0,0)$ 和 $P=I$ 出发。使用默认设置（$q=r=1$）时，观察增益面板：位置增益从 0.80 开始，约 3 s 内稳定下来，读数最终为 (0.1822, 0.1809)，位置的后验标准差为 0.2134。比较两个均方根误差读数：测量值的误差在 0.5 附近，估计值的误差远低于它。把 $q$ 拖到 0.01：增益降到 (0.0613, 0.0194)，误差带收窄到 $\sigma=0.1238$，而估计值滞后于真实值，实测均方根误差与后验标准差之比升到远大于 1（长期来看是 5.0）。把 $q$ 拖到 100：增益升到 (0.4871, 1.4324)，估计值开始跟着测量噪声走。然后设 $q=r=10$。与默认设置相比，为什么估计值几乎不变，而误差带却变宽为 $\sqrt{10}$ 倍？最后按几次“新数据”：哪些读数会变，哪些永远不变？
:::

::: example 两种约定下的增益
从 $P=I$ 开始迭代先验递推，到达一个不动点，它的位置方差为 $0.0557$。于是滤波增益的第一个元素为 $0.0557/(0.0557+0.25)=0.1822$，$K=(0.1822,0.1809)$。预测增益为 $AK$：速度元素不变，位置元素增加 $0.1\times0.1809$，得到 $(0.2003,0.1809)$。位置的后验方差为 $(1-0.1822)\times0.0557=0.1822\times0.25=0.0456$，标准差为 0.2134，正是滤波器报告的误差带。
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

::: example 失调的滤波器实际上做了什么
取 $q=0.01$，稳态增益为 $(0.0613,0.0194)$。用真实的 $Q$ 和 $R$ 求解后验误差的李雅普诺夫方程，得到真实的位置均方根误差为 0.6191，而滤波器自己的后验给出 0.1238：比值为 5.0。取 $q=100$，增益为 $(0.4871,1.4324)$，真实误差为 0.3138，报告的误差为 0.3489，比值为 0.90。取 $q=1$，两者一致，都是 0.2134。代码示例中 20,000 步的仿真结果与这些值相差约 2% 以内。把 $R$ 按相反的因子设错，得到的增益相同，因为只有比值要紧，但报告的方差变为 $r$ 倍：取 $r=100$，滤波器报告 $10\times0.1238=1.238$，是它真实误差 0.6191 的两倍；取 $r=0.01$，它报告 0.0349，是真实误差 0.3138 的九分之一。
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

## LQG 与自动扩缩器的负载 {#lqg}

把估计值送给调节器，$u=-K\hat x$，其中 $K$ 来自 LQR，$\hat x$ 来自卡尔曼滤波器，这就是**线性二次型高斯控制**（linear quadratic Gaussian，LQG）。有两个事实使它可行。一是**分离原理**（separation principle）：增益固定时，闭环特征值由 $A-BK$ 与估计误差系统的特征值合并而成（计入重数），与模块 8 的观测器一样，所以两者可以分开设计。二是**确定性等价**（certainty equivalence）：对这里的无约束线性高斯模型，若噪声不依赖控制且代价为有限时域上的二次型期望，只能看到测量值的最好控制器，恰好就是把对应的时变 LQR 增益作用于卡尔曼估计值。在连续时间中，稳态滤波器（Kalman–Bucy 滤波器）的增益为 $L=PC^\top R^{-1}$，其中 $P$ 来自一个 CARE，给 `lqr` 输入 $A^\top$ 和 $C^\top$ 就能算出它。

这种组合并不自动继承 LQR 的鲁棒性保证。Doyle（1978）在“Guaranteed margins for LQG regulators”（*IEEE Transactions on Automatic Control* 23(4)，756–757）中证明，LQG 调节器根本没有保证的稳定裕度：[模块 9](module_09_ZH.html#guarantees) 的 60° 和大于 1/2 的增益倍数范围属于使用真实状态的回路，而回路中的估计器可以把它们缩小到几乎为零。他自己的例子是一个两状态被控对象，它说明了这一点：
$$
\begin{aligned}
\dot x&=\begin{bmatrix}1&1\\0&1\end{bmatrix}x+\begin{bmatrix}0\\1\end{bmatrix}u+\begin{bmatrix}1\\1\end{bmatrix}w,\\
y&=x_1+v,
\end{aligned}
$$
瞬时代价为 $q(x_1+x_2)^2+u^2$，目标是最小化长期单位时间的期望代价，过程噪声沿 $(1,1)$ 方向、强度为 $q$，测量噪声的强度为 1。CARE 给出 $K=f\,(1,1)$，其中 $f=2+\sqrt{4+q}$；由对偶性，滤波器的 CARE 给出 $L=f\,(1,1)^\top$。把被控对象的输入乘以 $m$，就像执行器比模型更强或更弱时那样。闭环特征多项式的常数项为 $1+f^2(1-m)$，所以对每个 $m>1+1/f^2$，回路都不稳定。在 $q=60$ 时，$f=10$：LQG 回路只在 $m$ 介于 0.9297 和 1.01 之间时稳定，所以执行器比模型强 1% 以上就会使它失稳，而同样的 $K$ 在使用真实状态时能容忍任何大于 $2/f=0.2$ 的 $m$。在 $q=1000$ 时，范围是 0.9730 到 1.0009。教训不是避免 LQG，而是检验实际运行的那个回路（包括估计器）的裕度，像模块 9 那样在被控对象输入端断开回路。

回到自动扩缩器。测试平台每秒读一次到达率，噪声为 5%，在每秒 60 个请求时标准差为每秒 3 个请求，在 90 时为 4.5。一条按 80% 利用率配置副本的规则 $n=\lceil\lambda/(0.8\mu)\rceil$（每个副本每秒处理 $\mu=10$ 个请求），在读取原始到达率时会来回抖动：在从每秒 60 个请求到 90 个请求的阶跃上，它在 600 s 内改变副本数 287 次，几乎每两秒一次，每次改变都意味着启动或停止一个或多个 Pod。带噪声的到达流量同时驱动服务和滤波器。滤波器把相对于平均值的波动视为测量噪声，将平均到达率建模为**随机游走**（random walk）：$x_{k+1}=x_k+w_k$，$Q=1$（到达率每秒可能漂移约每秒 1 个请求），$y_k=x_k+v_k$，$R=20.25$（$4.5^2$）。这个标量滤波器的增益有闭式解：
$$
\begin{aligned}
P^-&=\tfrac12\big(Q+\sqrt{Q^2+4QR}\big),\\
K&=P^-/(P^-+R),
\end{aligned}
$$
这里 $K=0.1989$，稳态下滤波器就是指数平滑（exponential smoothing）$\hat x\leftarrow\hat x+0.1989\,(y-\hat x)$，时间常数为 4.51 s。在代码示例三次带固定种子的运行中，滤波器把**平均**到达率估计的均方根误差从每秒 3.93–3.96 个请求降到 1.20–1.30 个。为了避开初始瞬态和阶跃瞬态，代码只在采样点 50–199 和 300–599 上计算误差。按完整仿真时段统计，副本数的改变次数从 260–287 次降到 35–43 次。代价是滞后：阶跃之后，估计值要 7 到 9 s 才达到新到达率的 95%，即 85.5。最大队列长度并没有系统性地变差（7.0、27.3 和 13.8，原始规则为 7.0、18.2 和 22.3）。Kubernetes 的自动扩缩器用另一种方式抑制抖动：±0.1 的容差带，以及缩容前五分钟的窗口，模块 7 把它们看作死区和滑动最大值；滤波器是从估计角度给出的答案，模块 12 在同样的流量上比较这些方法。

::: example 推导 LQG 的裕度
对上面的被控对象，取 $f=d$（代价和噪声的权重相同），$P=\begin{bmatrix}2f&f\\f&f\end{bmatrix}$ 恰好在 $f^2-4f-q=0$ 时满足 CARE，由此得 $K=B^\top P=f\,(1,1)$ 和 $f=2+\sqrt{4+q}$；$q=60$ 给出 $f=10$。取 $K=f(1,1)$、$L=d(1,1)^\top$，并把输入乘以 $m$，SymPy 求得特征多项式
$$
\begin{aligned}
&s^4+(d+f-4)s^3\\
&+(df-2d-2f+6)s^2\\
&+(2dfm-2df+d+f-4)s\\
&+1+df(1-m).
\end{aligned}
$$
首一实系数赫尔维茨多项式需要正的常数项，所以在 $f=d=10$ 时 $m<1+1/(df)=1.01$；其余的赫尔维茨条件把下限定在 $(97-8\sqrt{85})/25=0.9297$。使用真实状态时，回路为 $A-mBK$，特征多项式为 $s^2+(mf-2)s+1$，对每个 $m>2/f$ 都稳定。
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

::: example 到达率滤波器的数值
取 $Q=1$、$R=20.25$，$\sqrt{Q^2+4QR}=\sqrt{82}=9.055$，所以 $P^-=5.028$，$K=5.028/25.278=0.1989$。每秒乘以 $1-K=0.8011$ 的平滑，时间常数为 $-1/\ln0.8011=4.51$ s。对不变的到达率，估计值的误差方差为 $K^2R/(1-(1-K)^2)=KR/(2-K)$，所以噪声的标准差乘以 $\sqrt{K/(2-K)}=0.3323$：在每秒 60 个请求时从 3 降到 1.0，在 90 时从 4.5 降到 1.5。没有噪声时，在新到达率下第 $k$ 次读数之后的误差为 $30(1-K)^k$，一旦 $k\ge9$，它就降到 4.5 以下。这些读数中的第一次就在阶跃发生的那一秒，而代码示例从这一秒开始计数，所以会显示 8 s；噪声使三次运行变为 7 到 9 s。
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

::: compute 跟踪滤波器、它的整定、LQG 的裕度和自动扩缩器的负载
第一个代码块从 `loops.py` 复制而来：滤波器 `KalmanFilter` 和 `kalman_gain`，调节器 `lqr`，以及自动扩缩容测试平台的 `traffic`、`Service` 和 `simulate_service`；都无需修改。第二个代码块运行跟踪例子：手算第一步，用 `loops.KalmanFilter` 在固定随机种子下运行 300 步（与演示的设置相同，只是用 NumPy 的随机数代替演示的随机数），并用三种方法求稳态：迭代、SciPy，以及 python-control 的 `dlqe`。第三个代码块在 20,000 步上整定滤波器，并由李雅普诺夫方程精确算出每个失调滤波器的真实误差。第四个代码块针对三种权重构造两状态被控对象的 LQG 回路，检验分离原理，并搜索它能承受的输入增益范围。第五个代码块在测试平台中对到达率滤波，并分别根据原始到达率和滤波后的到达率确定服务的副本数。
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

300 步后滤波器的增益与稳态在四位数字上一致，它报告的后验标准差 0.2134 正是演示显示的值。在这次较短的运行中，估计值的均方根误差是滤波器报告的后验标准差的 1.14 倍：250 个相关的误差只是一个小样本，20,000 步的运行给出正确整定的滤波器误差为 0.2116，而报告的后验标准差为 0.2134。把 $Q$ 和 $R$ 同时乘以 10，初始协方差 $P=I$ 保持不变，因此初始瞬态中的估计值有所不同。从第 50 步起，位置估计的最大差异约为 $5\times10^{-4}$；报告的标准差增大为 $\sqrt{10}$ 倍，变为 0.6749。根据分离原理，闭环特征多项式等于调节器特征多项式与估计器特征多项式之积。在各个 LQG 例子中，按最大范数计算的系数向量相对误差小于 $10^{-11}$。输入增益的范围从 $q=5$ 时的 0.9150 到 1.0400 缩小到 $q=1000$ 时的 0.9730 到 1.0009，而单独的状态反馈保持 $2/f$ 的下限（0.4000、0.2000、0.0594），扫描到 1,000 时仍然稳定。

## 本站相关内容 {#elsewhere}

[计算机科学与人工智能的数学基础，模块 21](../math/module_21_ZH.html#s4) 陈述贝叶斯法则，[它的模块 23](../math/module_23_ZH.html#s6) 讲解协方差矩阵和高斯结构，[它的模块 25](../math/module_25_ZH.html#s5) 用新数据更新 beta–Bernoulli 后验，这正是滤波器对高斯分布所做的贝叶斯步骤。[AI 系统，模块 3](../ai-systems/module_03_ZH.html#queues) 讲解队列，自动扩缩器估计的就是它们的负载；[AI 系列模块 10](../ai/module_10_ZH.html#s12) 用 Little 定律把到达率、延迟和队列长度联系起来。在本系列中，[模块 9](module_09_ZH.html#riccati) 求解滤波器所共用的里卡蒂方程，并[推导了 LQG 所失去的裕度](module_09_ZH.html#guarantees)；模块 8 手工配置观测器极点，模块 11 的模型预测控制需要状态估计，模块 12 对综合项目的负载进行滤波。

## 练习 {#exercises}

:::: exercise 两个温度计 {#ex-10-1} ★
两个传感器在同一时刻读取 CPU 封装的温度：标准差为 2 °C 的那个读到 71.0 °C，标准差为 1 °C 的那个读到 74.0 °C。假设误差相互独立、无偏且服从高斯分布，温度先验取平坦先验。(a) 通过把精度相加来合并它们。(b) 把第一个读数当作先验、第二个当作测量值，做一次卡尔曼校正。(c) 按相反的顺序再做一次。
::: solution
(a) 精度 $1/4$ 和 1 相加得 $5/4$，所以方差为 $0.8$，标准差为 0.894 °C，均值为 $(71/4+74)/(5/4)=73.4$ °C。

(b) $K=4/(4+1)=0.8$，所以得 $71+0.8\times3=73.4$ °C，方差为 $(1-0.8)\times4=0.8$。

(c) $K=1/(1+4)=0.2$，所以得 $74+0.2\times(71-74)=73.4$ °C，方差为 $0.8\times1=0.8$。顺序无关紧要，结果更接近较好的传感器，而且比任何一个都更确定。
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

:::: exercise 随机游走滤波器 {#ex-10-2} ★★
对 $x_{k+1}=x_k+w_k$、$y_k=x_k+v_k$，方差分别为 $Q$ 和 $R$：(a) 推导稳态先验方差 $P^-=\tfrac12\big(Q+\sqrt{Q^2+4QR}\big)$，并证明增益只取决于 $Q/R$；(b) 证明当 $Q\ll R$ 时 $K\approx\sqrt{Q/R}$，并对到达率（$Q=1$，$R=20.25$）作比较；(c) 什么样的 $Q$ 给出 2 s 而不是 4.51 s 的时间常数？它在噪声上的代价是什么？
::: solution
(a) 稳态时 $P^-=P^++Q$，$P^+=P^-R/(P^-+R)$，所以 $P^-(P^-+R)=P^-R+Q(P^-+R)$，即 $(P^-)^2-QP^--QR=0$，它的正根就是这个公式。除以 $R$，$P^-/R=\tfrac12\big(Q/R+\sqrt{(Q/R)^2+4Q/R}\big)$ 和 $K=(P^-/R)/(P^-/R+1)$ 都只取决于 $Q/R$。

(b) 当 $Q\ll R$ 时，$P^-\approx\sqrt{QR}$，远小于 $R$，所以 $K\approx\sqrt{QR}/R=\sqrt{Q/R}$。对到达率，$\sqrt{1/20.25}=0.2222$，而精确值为 0.1989：当 $Q/R$ 大到 0.05 时，这个近似很粗糙。

(c) 2 s 的时间常数需要 $1-K=e^{-1/2}$，即 $K=0.3935$。由 (a)，$P^-=KR/(1-K)$，$Q=(P^-)^2/(P^-+R)=K^2R/(1-K)$，对 $R=20.25$ 它等于 $5.17$。噪声因子变为 $\sqrt{K/(2-K)}=0.4949$，而不是 0.3323：响应阶跃的时间常数缩短了一半多，输出噪声的标准差则从输入噪声标准差的约三分之一升至约一半。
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

:::: exercise LQG 的稳定裕度可以任意小 {#ex-10-3} ★★★
在两状态 LQG 例子中，调节器的权重 $q$ 和噪声强度 $\sigma$ 可以不同，于是 $K=f\,(1,1)$，$f=2+\sqrt{4+q}$，$L=d\,(1,1)^\top$，$d=2+\sqrt{4+\sigma}$。(a) 证明对每个输入增益 $m>1+1/(df)$，回路都不稳定。(b) 保持调节器为 $q=60$（$f=10$），让滤波器保守一些，取 $\sigma=0$（$d=4$）。现在上限是多少？(c) 更大的 $q$ 会拓宽使用真实状态的 LQR 所能容忍的输入增益范围。为什么它会使 LQG 回路的范围变窄？
::: solution
(a) 特征多项式的常数项为 $1+df(1-m)$，而常数项为负的首一实多项式有一个正实根（多项式在 $s=0$ 处为负，在 $s$ 很大时为正）。所以 $m>1+1/(df)$ 时不稳定，并且随着 $q$ 和 $\sigma$ 增大，$df$ 无界地增大，1 以上的裕度消失。这正是 Doyle 的观点：不能保证任何正的裕度。

(b) 取 $f=10$、$d=4$，$1+1/40=1.025$：裕度为 2.5% 而不是 1%。要验证直到该上限之前回路都稳定，将多项式写成 $s^4+10s^3+18s^2+as+b$。当 $1\le m<1.025$ 时，有 $10\le a=80m-70<12$ 和 $0<b=41-40m\le1$。劳斯判据中的 $180>a$ 与 $180a>a^2+100b$ 都成立。达到上限时 $b=0$，出现位于原点的极点。

(c) 使用真实状态时，更大的 $q$ 给出更大的 $f$，回路 $s^2+(mf-2)s+1$ 在 $m>2/f$ 时稳定，这个范围变宽了。在 LQG 回路中，控制器作用于一个估计值，而估计值的动态特性中也含有 $f$ 和 $d$；更大的增益会放大模型中的输入与真实输入之间的任何失配，即常数项中的 $df(1-m)$，所以它放大的恰恰是裕度本来要吸收的模型误差。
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

## 自测 {#quiz}

```quiz
? 对跟踪例子，`kalman_gain` 给出的滤波增益是 (0.1822, 0.1809)，而 python-control 的 `dlqe` 返回 (0.2003, 0.1809)。为什么？
- [ ] python-control 假定了不同的测量噪声
- [x] `dlqe` 返回预测增益 $L=AK$，用于直接更新预测的那种形式
- [ ] 其中一个还没有收敛
> $L=AK$ 在位置元素上加了 $0.1\times0.1809$。在 $\hat x^+=\hat x^-+K(y-C\hat x^-)$ 中用 $K$，在 $\hat x^-_{k+1}=A\hat x^-_k+Bu_k+L(y_k-C\hat x^-_k)$ 中用 $L$。

? 把滤波器假定的 $Q$、$R$ 和初始协方差都乘以 10，数据和初始均值保持不变。什么会改变？
- [ ] 增益升高，估计值的噪声变大
- [ ] 什么都不变
- [x] 每一步的增益和估计值不变，报告的方差增大为十倍
> 公共因子在每一步的增益公式中都约掉了。若只缩放 $Q$ 和 $R$，最初几步的增益可能会改变。

? Doyle（1978）证明了 LQG 调节器的什么性质？
- [ ] 只要滤波器整定得好，它们就保持 LQR 的 60° 相位裕度
- [x] 它们没有保证的裕度：一个设计良好的 LQG 回路可能因被控对象增益任意小的变化而失稳
- [ ] 只要被控对象不稳定，它们就不稳定
> 估计器使保证失效；在两状态例子中，当 $q=\sigma=60$ 时，执行器强 1% 以上就会使回路失稳，所以要检验将要运行的那个回路的裕度。
```
