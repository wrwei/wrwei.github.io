---
title: 线性二次型调节器
part: 3
minutes: 90
needs: 模块 6、7 和 8；[强化学习，模块 2](../rl/module_02_ZH.html) 和 [3](../rl/module_03_ZH.html) 会有帮助
lead: 把状态偏差和控制输入的代价写成二次型，用动态规划推导里卡蒂方程，求出最优线性反馈。了解它能保证多大的稳定裕度，并用它评估学习型控制器的表现。
goals:
  - 用动态规划推导里卡蒂递推，并把它当作价值迭代来运行；对 x[k+1] = x[k] + u[k]、权重都为 1 的情形，递推值依次为相邻斐波那契数的比值，逐步趋近黄金比例 1.618
  - 用 loops.py、SciPy 和 python-control 计算 LQR 增益，按 Bryson 法则为 Gymnasium 的 CartPole 选择权重，并证明剩余代价是闭环的李雅普诺夫函数
  - 在从被控对象输入端断开的回路上检验：连续时间单输入全状态反馈 LQR 的相位裕度至少为 60°，输入增益倍数大于 1/2 时闭环保持稳定（CartPole 的相位裕度为 62.96°，临界增益倍数约为 0.2362），并像 Recht 的综述那样，用 LQR 的最优值衡量学习型控制器
---

[模块 8](module_08_ZH.html) 把 CartPole 的闭环极点放在了我们选定的位置，[模块 4](module_04_ZH.html) 按规则整定了 PID；两者都没有说明极点应该放在哪里。**线性二次型调节器**（linear quadratic regulator，LQR）回答的是另一个问题：一个响应的代价是多少？对状态偏离期望位置的程度和为此付出的控制量分别取平方、加权，作为惩罚，再找出使总和最小的输入。最优解是线性状态反馈 $u=-Kx$，其中 $K$ 来自一个里卡蒂方程，而动态规划几行就能推导出这个方程：它就是强化学习中的价值迭代，只是用在每个价值函数都是二次型的问题上。本课推导里卡蒂方程，用四种方法求解，说明权重的作用和这种设计提供的保证，最后讨论 Recht 在强化学习综述中提出的基准问题：由于 LQR 的最优解是精确已知的，它就是衡量任何学习型控制器的标尺。

## 二次型代价与里卡蒂方程 {#riccati}

取一个采样被控对象 $x_{k+1}=Ax_k+Bu_k$，以及 $N$ 步的代价
$$
J=\sum_{k=0}^{N-1}\big(x_k^\top Qx_k+u_k^\top Ru_k\big)+x_N^\top Q_fx_N .
$$
$Q$ 和 $Q_f$ 对称且半正定（对每个 $x$ 都有 $x^\top Qx\ge0$），$R$ 对称正定（对每个 $u\ne0$ 都有 $u^\top Ru>0$）：它们就是[线性代数，模块 10](../linear-algebra/module_10_ZH.html#forms) 中的二次型。$Q$ 决定各项状态偏差的权重；$R$ 给输入定价。对于对角权重矩阵，$R$ 的某个对角元大，控制器就会节省对应的输入；$Q$ 的某个对角元大，控制器就会优先减小对应的状态偏差。

动态规划（dynamic programming）从后往前求解这个问题。令**剩余代价**（cost-to-go）$V_k(x)$ 为第 $k$ 步处于状态 $x$ 时剩余各步的最小代价。在最后一步，$V_N(x)=x^\top Q_fx$；往前一步，最好的输入要在这一步的代价与它所通往状态的剩余代价之间取得平衡：
$$
\begin{aligned}
V_k(x)=\min_u\big[&x^\top Qx+u^\top Ru\\
&+V_{k+1}(Ax+Bu)\big].
\end{aligned}
$$
设 $V_{k+1}(x)=x^\top P_{k+1}x$，这在 $k+1=N$ 时成立，此时 $P_N=Q_f$。于是方括号中是 $u$ 的二次函数，它的海森矩阵 $2(R+B^\top P_{k+1}B)$ 正定，令它的梯度 $2Ru+2B^\top P_{k+1}(Ax+Bu)$ 为零，得到
$$
\begin{aligned}
u&=-K_kx,\\
K_k&=(R+B^\top P_{k+1}B)^{-1}B^\top P_{k+1}A .
\end{aligned}
$$
代回去，最小值又是一个二次型 $V_k(x)=x^\top P_kx$，其中
$$
P_k=Q+A^\top P_{k+1}(A-BK_k),
$$
这就是**里卡蒂递推**（Riccati recursion）。推导时并未预先限定控制器必须是线性的：最好的输入之所以是线性状态反馈，是因为代价是二次的，被控对象是线性的。

递推的每一步都是价值迭代（value iteration，见[强化学习，模块 3](../rl/module_03_ZH.html#iteration)）的一次扫描（sweep），只是用在状态和动作都连续的问题上：用代价代替奖励，用最小值代替最大值，不打折扣，状态转移完全确定，而价值函数由一个矩阵就能精确表示，因为输入的是二次型，输出的也是二次型。$P_k$ 是还剩 $N-k$ 步时表示最优剩余代价的矩阵。在下文给出的条件下，随着时域延长，$P_k$ 收敛到不动点 $P$，即**离散代数里卡蒂方程**（discrete algebraic Riccati equation，DARE）的解：
$$
\begin{aligned}
P={}&Q+A^\top PA\\
&-A^\top PB(R+B^\top PB)^{-1}B^\top PA,
\end{aligned}
$$
增益也变为常数 $K$：这就是无限时域 LQR。强化学习用因子为 $\gamma<1$ 的压缩映射证明了价值迭代的收敛（[模块 3](../rl/module_03_ZH.html#contraction)）；这里没有折扣，让递推收敛的是另外两个条件：被控对象可以镇定，即 $(A,B)$ **可镇定**（stabilisable），以及 $A$ 的每个不衰减模态（包括 $\lvert\lambda\rvert=1$ 的模态）都会在状态代价中体现出来，即 $(A,Q^{1/2})$ **可检测**（detectable）。这时，不动点就是唯一一个其增益使 $A-BK$ 的每个特征值都位于单位圆内的半正定 $P$。SciPy 的 `solve_discrete_are` 并不使用上述价值迭代：按照它的文档，它用 QZ 分解求出一个矩阵束的稳定不变子空间，而 `loops.dlqr` 调用的就是它。

在连续时间中，对 $\dot x=Ax+Bu$ 和代价 $\int_0^\infty(x^\top Qx+u^\top Ru)\,dt$，把同样的论证用于一小段时间 $dt$：剩余代价等于这段时间的代价 $(x^\top Qx+u^\top Ru)\,dt$，加上从 $x+\dot x\,dt$ 出发的剩余代价。取 $V(x)=x^\top Px$，利用 $V(x+\dot x\,dt)\approx V(x)+2x^\top P\dot x\,dt$，消去 $V(x)$ 再除以 $dt$，剩下
$$
0=\min_u\big[x^\top Qx+u^\top Ru+2x^\top P\dot x\big].
$$
关于 $u$ 的梯度 $2Ru+2B^\top Px$ 在 $u=-Kx$ 处为零，其中 $K=R^{-1}B^\top P$；把它代回去，$P$ 满足**连续代数里卡蒂方程**（continuous algebraic Riccati equation，CARE）
$$
A^\top P+PA-PBR^{-1}B^\top P+Q=0 .
$$
连续时间问题也假设可镇定和可检测，此时检查的是 $\operatorname{Re}\lambda\ge0$ 的模态。选用 CARE 的镇定解。python-control 的 `lqr` 和 `dlqr` 返回 $K$、$P$ 和闭环特征值；没有可选的 Slycot 库时（这里没有安装），两者都调用 SciPy 的求解器，与 `loops.lqr` 和 `loops.dlqr` 一样。把 $Q$ 和 $R$ 同时乘以 $\rho>0$，$K$ 和闭环极点保持不变，因为使 $J$ 最小的输入也使 $\rho J$ 最小。$P$ 和最优代价则都乘以 $\rho$。

::: example 价值迭代通向黄金比例
取标量积分器 $x_{k+1}=x_k+u_k$，$Q=R=Q_f=1$。于是 $K=p/(1+p)$，一次扫描是 $p\leftarrow1+p-p^2/(1+p)=(1+2p)/(1+p)$。从 $p=1$ 开始，各次扫描依次给出 $3/2$、$8/5$、$21/13$、$55/34$、$144/89$：斐波那契数之比 $F_{2k+2}/F_{2k+1}$。不动点满足 $p(1+p)=1+2p$，即 $p^2-p-1=0$，所以 $p=\varphi=(1+\sqrt5)/2=1.618$，即黄金比例。增益为 $K=\varphi/(1+\varphi)=1/\varphi=0.618$，因为 $1+\varphi=\varphi^2$；闭环为 $x_{k+1}=(1-1/\varphi)x_k=x_k/\varphi^2=0.382\,x_k$。接近不动点时，每次扫描把 $p$ 的误差缩小为原来的约 $1/\varphi^4=0.146$，即这个极点的平方：五次扫描后 $p=1.617978$，比 $\varphi$ 低 $5.6\times10^{-5}$，最后一次扫描把误差缩小为原来的 0.146。
```check
p_ = [Integer(1)]
for _ in range(5):
    p_.append((1 + 2*p_[-1])/(1 + p_[-1]))
same(p_, [1, Rational(3, 2), Rational(8, 5), Rational(21, 13), Rational(55, 34), Rational(144, 89)])
same(p_, [fibonacci(2*j_ + 2)/fibonacci(2*j_ + 1) for j_ in range(6)])
same(1 + p_[2] - p_[2]**2/(1 + p_[2]), p_[3])
phi_ = (1 + sqrt(5))/2
same(phi_*(1 + phi_), 1 + 2*phi_)
same(phi_**2 - phi_ - 1, 0)
rounds(phi_, "1.618")
same(1 + phi_, phi_**2)
same(phi_/(1 + phi_), 1/phi_)
rounds(1/phi_, "0.618")
same(1 - 1/phi_, 1/phi_**2)
rounds(1/phi_**2, "0.382")
rounds(phi_**-4, "0.146")
rounds(p_[5], "1.617978")
rounds(phi_ - p_[5], "5.6e-5")
rounds((phi_ - p_[5])/(phi_ - p_[4]), "0.146")
```
:::

::: example 手算双积分器
受力推动的质量块 $\ddot y=u$ 有 $A=\begin{bmatrix}0&1\\0&0\end{bmatrix}$ 和 $B=\begin{bmatrix}0\\1\end{bmatrix}$。取 $Q=I$、$R=1$，记 $P=\begin{bmatrix}p_1&p_2\\p_2&p_3\end{bmatrix}$；CARE 的三个不同元素给出 $1-p_2^2=0$、$p_1-p_2p_3=0$ 和 $2p_2+1-p_3^2=0$。它们有两个实数解，$p_2=1$，$p_1=p_3=\pm\sqrt3$，只有取正号的那个使 $P$ 正定：$p_1=p_3=\sqrt3$。所以 $K=B^\top P=(1,\sqrt3)=(1,1.732)$，闭环的特征多项式为 $s^2+\sqrt3\,s+1$：固有角频率为 1 rad/s，阻尼比为 $\sqrt3/2=0.866$。这里由权重决定阻尼，无须预先指定极点。
```check
p1_, p2_, p3_ = symbols('p1_ p2_ p3_', real=True)
A9_ = Matrix([[0, 1], [0, 0]])
B9_ = Matrix([0, 1])
Pg_ = Matrix([[p1_, p2_], [p2_, p3_]])
care_ = A9_.T*Pg_ + Pg_*A9_ - Pg_*B9_*B9_.T*Pg_ + eye(2)
sols_ = solve([care_[0, 0], care_[0, 1], care_[1, 1]], [p1_, p2_, p3_], dict=True)
same(len(sols_), 2)
pd_ = [sl for sl in sols_ if Matrix([[sl[p1_], sl[p2_]], [sl[p2_], sl[p3_]]]).is_positive_definite]
same(len(pd_), 1)
same([pd_[0][p1_], pd_[0][p2_], pd_[0][p3_]], [sqrt(3), 1, sqrt(3)])
P9_ = Matrix([[sqrt(3), 1], [1, sqrt(3)]])
same(A9_.T*P9_ + P9_*A9_ - P9_*B9_*B9_.T*P9_ + eye(2), zeros(2, 2))
K9_ = B9_.T*P9_
same(K9_, Matrix([[1, sqrt(3)]]))
rounds(sqrt(3), "1.732")
s9_ = symbols('s9_')
same((s9_*eye(2) - (A9_ - B9_*K9_)).det(), s9_**2 + sqrt(3)*s9_ + 1)
rounds(sqrt(3)/2, "0.866")
```
:::

## 权重、稳定性与裕度 {#guarantees}

权重就是设计。一条称为 **Bryson 法则**（Bryson's rule）的经验规则是很好的初步猜测：把每个变量除以你能容忍的最大值，$Q_{ii}=1/x_{i,\max}^2$，$R_{jj}=1/u_{j,\max}^2$，使代价中的每一项在对应变量达到限值时等于 1；然后观察响应再作调整。它是起点，不是定理。Gymnasium 的 CartPole 给出了自己的限值：小车离开 $\pm2.4$ m 或摆杆倾斜超过 12° 时回合失败，力为 10 N。把速度排除在代价之外（权重为零表示“我不在乎”），Bryson 法则给出
$$
\begin{aligned}
Q&=\operatorname{diag}\!\big(\tfrac1{2.4^2},0,\tfrac1{0.2094^2},0\big),\\
R&=1/10^2 .
\end{aligned}
$$
代码示例求得 $K=(-4.167,-7.396,-75.115,-14.874)$，SciPy 与 python-control 的结果相差不超过 $10^{-11}$，闭环特征值为 $-6.613\pm5.291j$ 和 $-0.663\pm0.628j$。把 $R$ 乘以 $\rho$，可以调节控制力度与响应速度之间的权衡。从偏离竖直 $0.1$ rad 的摆杆出发，$\rho=0.1$ 需要 19.18 N 的峰值力，超过 Gymnasium 允许的范围，并在 0.71 s 内使角度进入 0.01 rad 以内；$\rho=1$ 需要 7.51 N 和 1.22 s；$\rho=10$ 需要 3.83 N 和 1.85 s，小车的位移则从 0.156 m 增至 0.262 m。

剩余代价证明了稳定性。这里采用的**李雅普诺夫函数**（Lyapunov function）是状态的函数，它除了在平衡点处为零之外处处为正，并且沿系统的轨迹从不增大。若该函数是正定二次型，则函数值趋于零就意味着状态趋于平衡点。对 LQR 回路，取 $V(x)=x^\top Px$。利用 $K=R^{-1}B^\top P$，CARE 可以整理成
$$
\begin{aligned}
(A-BK)^\top P&+P(A-BK)\\
&=-(Q+K^\top RK),
\end{aligned}
$$
所以沿闭环有 $\dot V=-(x^\top Qx+u^\top Ru)$：$V$ 恰好以代价累积的速率减小，积分得 $\int_0^\infty(x^\top Qx+u^\top Ru)\,dt=x_0^\top Px_0$。在离散时间中，$V(x_k)-V(x_{k+1})=x_k^\top Qx_k+u_k^\top Ru_k$。当状态的每个运动最终都会在 $x^\top Qx$ 中体现出来时，$P$ 正定；CartPole 满足这一点：由位置和角度随时间的变化就能推算出速度和角速度。速度的权重为零时，减小的速率在某些状态处为零，但除了静止之外，没有轨迹能停留在这些状态上，所以 $V$ 仍然减小到零。代码示例检验了所有这些：$P$ 的最小特征值为 0.0164，上式残差矩阵的各元素绝对值都小于 $10^{-10}$，从倾斜的摆杆出发，$V(x_0)=0.063146$，而用梯形法估计的 10 s 内的代价为 0.063147。估计值略大是数值积分误差所致。这 10 s 的精确代价为 $V(x_0)-V(x(10))$，其中 $V(x(10))\approx4.3\times10^{-8}$。

最著名的保证是鲁棒性。在被控对象的输入端断开回路：剪断把 $u$ 送入小车的那根线，跟随从那里注入的信号经过被控对象，再经过增益回来。这个回路是 $L(s)=K\Phi(s)B$，其中 $\Phi(s)=(sI-A)^{-1}$；$u=-Kx$ 中的负号就是回路的负反馈。对单输入的连续时间 LQR，把 CARE 写成 $(-sI-A^\top)P+P(sI-A)=Q-PBR^{-1}B^\top P$，左乘 $B^\top\Phi(-s)^\top$，右乘 $\Phi(s)B$，利用 $B^\top P=RK$，两边加上 $R$，再令 $s=j\omega$。得到的就是 Kalman 的论文“When is a linear control system optimal?”（Kalman，1964）中的**回差等式**（return difference equality）：
$$
\begin{aligned}
|1+L(j\omega)|^2&=1+\tfrac1R\big\lVert Q^{1/2}\Phi(j\omega)B\big\rVert^2\\
&\ge1 .
\end{aligned}
$$
$L$ 的奈奎斯特图（[模块 6](module_06_ZH.html)）不会进入以 $-1$ 为圆心、半径为 1 的开圆盘，由几何关系就得到两个裕度。在 $|L|=1$ 处，点 $L(j\omega)$ 位于以 0 为圆心的单位圆上，又在以 $-1$ 为圆心的圆盘之外；两个圆在 $\pm120°$ 的角度处相交，所以那里的相位离 $-180°$ 至少 60°：**至少 60° 的相位裕度**（phase margin）。而且这个开圆盘包含实轴上从 $-2$ 到 0 的开区间。把回路乘以增益 $k>0$，临界点就移到 $-1/k$，对每个 $k>1/2$，它都位于这个开区间内。曲线从不穿过这个开区间，所以它包围 $-1/k$ 的次数与包围 $-1$ 的次数完全相同，回路保持稳定：**增益裕度所保证的倍数范围为 (1/2, ∞)**（gain margin）。只要整个状态都被测量并反馈，对任何 $Q\ge0$ 和 $R>0$，以及 LQR 回路稳定（如上所述，可镇定且可检测）的任何被控对象，两者都成立。

对 CartPole，代码示例求得在 $10^{-3}$ 到 $10^4$ rad/s 范围内回差的最小值为 1.000000，出现在高频处；对每个大于 0.2362 的输入增益，回路都保持稳定，python-control 把它报告为 0.2362 的增益裕度，因为开环不稳定，使回路失稳的是减小增益；相位裕度为 14.714 rad/s 处的 62.96°，这一点通过把输入乘以 $e^{-j\varphi}$、找出某个特征值越过虚轴之前最大的 $\varphi$ 得到了确认。两者都在保证范围之内，相位裕度接近它的界限。有三件事是这个保证不涵盖的。它需要完整的状态：回路中有观测器或卡尔曼滤波器时，保证就消失了（[模块 10](module_10_ZH.html#lqg)）。它是连续时间的结果：按零阶保持和 Gymnasium 的 0.02 s 采样周期设计的离散时间 LQR，其 $|1+L|$ 的最小值约为 0.8646，输入增益超过 7.39 时就失稳。而且相位裕度不是时滞裕度（delay margin）：时滞 $\tau$ 要花掉 $\omega\tau$ 的相位，这个回路在 14.71 rad/s 处穿越，所以它的 62.96° 只能换来 74.7 ms 的时滞（练习 9.3）。

::: example Bryson 权重及其所要求的力
CartPole 的限值给出 $Q_{11}=1/2.4^2=0.1736$、$Q_{33}=1/0.2094^2=22.80$（12° 即 0.2094 rad）和 $R=0.01$。无论系统的其余部分如何，增益第一个元素的大小都恰好是 $\sqrt{Q_{11}/R}=10/2.4=4.167$，因为 $A$ 的第一列为零（练习 9.2）。倾斜 0.1 rad 的摆杆起初要求 $75.115\times0.1=7.51$ N，这正是 $\rho=1$ 设计的峰值力，在 Gymnasium 的 10 N 以内：按这条法则选取的控制量符合预期的量级。保持这个倾斜每秒要花费 $Q_{33}\times0.1^2=0.228$；整个纠正过程花费 $V(x_0)=0.0631$，相当于倾斜 0.28 s 的代价。
```check
q11_ = 1/Rational(24, 10)**2
q33_ = 1/(12*pi/180)**2
r11_ = Rational(1, 100)
rounds(q11_, "0.1736")
rounds(12*pi/180, "0.2094")
rounds(q33_, "22.80")
same(sqrt(q11_/r11_), Rational(25, 6))
same(Rational(10, 1)/Rational(24, 10), Rational(25, 6))
rounds(sqrt(q11_/r11_), "4.167")
rounds(Rational(75115, 1000)*Rational(1, 10), "7.51")
holds(Rational(751, 100) < 10)
rounds(q33_*Rational(1, 100), "0.228")
rounds(Rational(63146, 10**6), "0.0631")
rounds(Rational(63146, 10**6)/(q33_*Rational(1, 100)), "0.28")
```
:::

::: example 黄金比例的李雅普诺夫函数
在标量例子中，$V(x)=\varphi x^2$，输入为 $u=-x/\varphi$，下一个状态为 $x/\varphi^2$。$V$ 在一步中的下降量为 $\varphi x^2(1-\varphi^{-4})$，这一步的代价为 $x^2+x^2/\varphi^2=x^2(1+\varphi^{-2})$；两者相等，因为 $\varphi-\varphi^{-3}=1+\varphi^{-2}$。从 $x_0=1$ 开始把代价累加起来，得到几何级数 $(1+\varphi^{-2})\sum_k\varphi^{-4k}=(1+\varphi^{-2})/(1-\varphi^{-4})=\varphi=V(1)$：剩余代价就是总代价，它每一步减少的正是这一步所占的份额。
```check
phi_ = (1 + sqrt(5))/2
same(phi_*(1 - phi_**-4), 1 + phi_**-2)
same(phi_ - phi_**-3, 1 + phi_**-2)
same((1 + phi_**-2)/(1 - phi_**-4), phi_)
x_ = symbols('x_')
V_ = lambda z_: phi_*z_**2
same(V_(x_) - V_(x_/phi_**2), x_**2 + (x_/phi_)**2)
```
:::

::: example 为什么圆盘给出 60° 和 1/2
以 0 和 $-1$ 为圆心的两个单位圆相交于 $-\tfrac12\pm j\tfrac{\sqrt3}2$，与正实轴成 $\pm120°$ 的角，所以 $L$ 上满足 $|L|=1$ 且位于圆盘外的点，相位离 $-180°$ 至少 $180°-120°=60°$。在负实轴上，$a>0$ 时，只有当 $|1-a|\ge1$，即 $a\ge2$ 时，$L=-a$ 才位于圆盘外。对上面的双积分器，$L(s)=(\sqrt3\,s+1)/s^2$，$\Phi(j\omega)B=\big(1/(j\omega)^2,\,1/(j\omega)\big)$，等式两边都等于 $1+(1+\omega^2)/\omega^4$。对 CartPole，$62.96°\ge60°$，$0.2362\le\tfrac12$，而在 14.714 rad/s 处耗尽相位裕度的时滞，是把 $62.96°$ 换算成弧度（1.0989）再除以 14.714：74.7 ms。
```check
z_ = Rational(-1, 2) + I*sqrt(3)/2
same(Abs(z_), 1)
same(Abs(z_ + 1), 1)
same(arg(z_), 2*pi/3)
same(180 - 120, 60)
a_ = symbols('a_', positive=True)
same(solveset(Abs(1 - a_) < 1, a_, Interval.open(0, oo)), Interval.open(0, 2))
w_ = symbols('w_', positive=True)
L9_ = (sqrt(3)*I*w_ + 1)/(I*w_)**2
lhs_ = expand(simplify((1 + L9_)*(1 + conjugate(L9_))))
rhs_ = 1 + Abs(1/(I*w_)**2)**2 + Abs(1/(I*w_))**2
same(lhs_, 1 + (1 + w_**2)/w_**4)
same(rhs_, 1 + (1 + w_**2)/w_**4)
holds(Rational(6296, 100) >= 60 and Rational(2362, 10000) <= Rational(1, 2))
rounds(Rational(6296, 100)*pi/180, "1.0989")
rounds(Rational(6296, 100)*pi/180/Rational(14714, 1000)*1000, "74.7")
```
:::

## LQR：学习型控制器的基准 {#benchmark}

Recht 的综述“A Tour of Reinforcement Learning: The View from Continuous Control”（Recht，2018，arXiv 1806.09460）把强化学习看作动力学未知的最优控制，并以 LQR 作为它的测试用例。第 4 节论证 LQR 是最简单的非平凡最优控制问题，即线性动力学加上凸的二次型代价，并指出，如果一个复杂的方法在简单问题上失败，就表明这个方法有缺陷；当 $A$ 和 $B$ 已知时，答案就是 DARE（他的方程 4.2，其中用 $M$ 表示我们的 $P$），他的第 4 节还指出，动态规划能推导出它，正如上文所做的那样。所以学习方法得到的控制器可以精确评分：用它的代价 $J$ 对比最优值 $J^*$。

第 5.1 节在一个采样双积分器 $x_{t+1}=\begin{bmatrix}1&1\\0&1\end{bmatrix}x_t+\begin{bmatrix}0\\1\end{bmatrix}u_t$ 上做了这种比较：从 $x_0=(-1,0)$ 出发，$Q=\operatorname{diag}(1,0)$，过程噪声的协方差为 $10^{-4}I$，每个训练回合 10 步。用白噪声驱动一个 10 个样本的回合，再用最小二乘（[线性代数，模块 8](../linear-algebra/module_08_ZH.html#least-squares)）拟合 $A$ 和 $B$，用 Recht 的话说，得到的估计“精确到 3 位数字”；对拟合出的模型求解 DARE（即**名义控制**（nominal control），也称确定性等价（certainty equivalence）），得到了几乎最优的控制器；而策略梯度（policy gradient）需要多几千倍的样本。代码示例取 $R=1$ 重复了这个实验，因为综述只说它的 $R$ 是“某个标量”。训练回合含噪声。评估时，从 $(-1,0)$ 出发，利用离散李雅普诺夫方程，在无噪声的真实模型上计算每个增益的无限时域代价。这里若持续加入过程噪声，未折扣的期望总代价将发散。系统辨识从零状态开始，随机搜索从 $(-1,0)$ 开始训练。评估问题的最优解为 $K^*=(0.4805,1.2496)$，$J^*=2.6005$。由一个回合得到的最小二乘模型，每个元素的误差至多为 0.0034，它的控制器的代价与 $J^*$ 的相对差距在 $1.7\times10^{-5}$ 以内。纯随机搜索（pure random search），即 Recht 第 3.3.3 节的两点法，沿随机方向扰动增益，并沿测得的代价差迈步；800 个样本后差距在 $7.9\times10^{-2}$ 以内，8,000 个样本后在 $9.7\times10^{-4}$ 以内，16,000 个样本后在 $4.5\times10^{-4}$ 以内：用了 1,600 倍的数据，与最优值的相对差距仍约为名义方法的 26 倍。它还会停止改进：方向差分对平滑后的有限时域训练目标的梯度给出带噪声的估计，所以在固定步长下，增益一直在 $K^*$ 周围游荡，而不是稳定下来，它的最后一个值 $(0.4961,1.2829)$ 已经越过了头。基准让这一点显而易见；没有 $J^*$，你只能看到一条趋于平坦的学习曲线。而且这一次运行是幸运的。从种子 0 到 9 出发，同样 0.02 的步长在 10 次中有 6 次让第一次更新就得到一个使回路失稳的增益：远离最优值时代价差很大，一步就跳出了能镇定回路的增益范围。0.005 的步长从全部十个种子出发都保持稳定，但 16,000 个样本之后离 $J^*$ 仍有 $1.2\times10^{-3}$ 到 $4.5\times10^{-3}$。要选出安全的步长，就需要知道代价随增益变化得多快，而这正是模型本来就能告诉你的。

CartPole 从另一个角度说明了同一点。Gymnasium 的 CartPole-v1 默认每步奖励 1。它在 `gymnasium/envs/__init__.py` 中的注册信息将回合长度上限设为 500 步，奖励阈值设为 475。在 Gymnasium 的非线性欧拉动力学上检验按线性模型和零阶保持设计的离散 LQR 增益。只取控制信号的符号，当 $-Kx>0$ 时以 10 N 向右推，否则向左推。在代码示例中，从 Gymnasium 的随机初始状态出发，这个策略在 100 个回合中都坚持满 500 步，即最大回报；而一直向右推只能坚持 8 到 11 步。一个达到 500 的学习型策略，只是追平了一个由模型用两行代码算出、完全不需要经验的控制器。这正是基准的用途：它告诉你，与物理规律所允许的相比，学习型控制器的代价是多少，以及数据换来了什么。

::: example 计算样本用量
随机搜索每次迭代在 4 个方向上各花两个 10 步的回合，共 80 个样本，所以 200 次迭代用掉 16,000 个样本，是名义方法所用 10 个样本的 1,600 倍。两个相对差距 $4.5\times10^{-4}$ 和 $1.7\times10^{-5}$ 相差 26 倍。由于 $x_0=(-1,0)$，最优代价就是 DARE 的解的第一个元素；迭代里卡蒂递推得到 $K^*=(0.4805,1.2496)$ 和 $J^*=2.6005$。CartPole 的回报 500 比阈值 475 高出 25。
```check
same(2*10*4, 80)
same(200*80, 16000)
same(16000/10, 1600)
rounds(Rational(45, 10**5)/Rational(17, 10**6), "26")
A2_ = Matrix([[1, 1], [0, 1]])
B2_ = Matrix([0, 1])
Q2_ = diag(1, 0)
P2_ = Q2_.evalf(30)
for _ in range(200):
    K2_ = (Matrix([[1]]) + B2_.T*P2_*B2_).inv()*B2_.T*P2_*A2_
    P2_ = Q2_ + A2_.T*P2_*(A2_ - B2_*K2_)
rounds(K2_[0], "0.4805")
rounds(K2_[1], "1.2496")
x02_ = Matrix([-1, 0])
rounds((x02_.T*P2_*x02_)[0], "2.6005")
same(500 - 475, 25)
```
:::

::: compute 用四种方法求 LQR、它的裕度，以及用它衡量学习型控制器
第一个代码块从 `loops.py` 复制而来：状态空间辅助函数 `as_ss` 和 `c2d_zoh`，CartPole 模型（`CARTPOLE`、`cartpole_f`、`cartpole_linear`），频率响应函数（`tf_eval`、`freqresp`、`margins`），以及最优控制函数 `lqr`、`dlqr` 和 `riccati_recursion`。`margins` 是库中适用于有不稳定极点的回路的版本：这种回路展开后的相位可能与真实相位相差一整圈（CartPole 的从 $0°$ 而不是 $-360°$ 开始），所以它寻找穿过 $-180°$ 任意奇数倍的位置，并把相位裕度折算到 $[-180°,180°)$ 区间；对前面各课的稳定回路，它给出的答案与以往相同。第二个代码块在标量例子和 CartPole 上运行价值迭代，并在离散时间和连续时间中与 SciPy 和 python-control 比较。第三个代码块改变权重并检验李雅普诺夫函数；第四个代码块用三种方法测量被控对象输入端的裕度；第五个代码块运行 Gymnasium 的 CartPole 和 Recht 的双积分器，随机搜索从十个种子出发、用两种步长重复进行。
```python
import math

import numpy as np
import scipy.linalg as sla
import scipy.optimize as sopt
import scipy.signal as sig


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

def lqr(A, B, Q, R):
    """Continuous-time LQR: minimise the integral of x'Qx + u'Ru. Returns K (u = -Kx), the Riccati
    solution X and the closed-loop eigenvalues."""
    A, B = np.atleast_2d(A), np.atleast_2d(B)
    R = np.atleast_2d(R)
    X = sla.solve_continuous_are(A, B, Q, R)
    K = np.linalg.solve(R, B.T @ X)
    return K, X, np.linalg.eigvals(A - B @ K)


def dlqr(Ad, Bd, Q, R):
    """Discrete-time LQR: minimise the sum of x'Qx + u'Ru. Returns K, the Riccati solution and the
    closed-loop eigenvalues."""
    Ad, Bd, R = np.atleast_2d(Ad), np.atleast_2d(Bd), np.atleast_2d(R)
    X = sla.solve_discrete_are(Ad, Bd, Q, R)
    K = np.linalg.solve(R + Bd.T @ X @ Bd, Bd.T @ X @ Ad)
    return K, X, np.linalg.eigvals(Ad - Bd @ K)


def riccati_recursion(Ad, Bd, Q, R, N, Qf=None):
    """Finite-horizon discrete LQR by dynamic programming, backwards from P_N = Qf:
    K_k = (R + B'P B)^-1 B'P A, P <- Q + A'P(A - B K_k). Returns gains K_0..K_{N-1} and P_0 (the cost-to-go
    matrix: the optimal cost from x is x'P_0 x). Run long enough, it converges to dlqr: value iteration."""
    Ad, Bd, R = np.atleast_2d(Ad), np.atleast_2d(Bd), np.atleast_2d(R)
    P = np.array(Q if Qf is None else Qf, dtype=float)
    gains = []
    for _ in range(N):
        K = np.linalg.solve(R + Bd.T @ P @ Bd, Bd.T @ P @ Ad)
        P = Q + Ad.T @ P @ (Ad - Bd @ K)
        gains.append(K)
    return gains[::-1], P
```
```python
import control as ct

# 1. Value iteration on x[k+1] = x[k] + u[k] with q = r = 1, from the terminal weight 1
for N in range(6):
    _, P = riccati_recursion([[1.0]], [[1.0]], np.eye(1), np.eye(1), N)
    print(f"N = {N}: p = {P[0, 0]:.6f}", end="   " if N % 3 < 2 else "\n")
print(f"golden ratio {(1 + math.sqrt(5)) / 2:.6f}")

# 2. The CartPole, with Bryson's weights (Gymnasium's limits: 2.4 m, 12 degrees, 10 N)
A, B = cartpole_linear()
Q = np.diag([1 / 2.4 ** 2, 0, 1 / math.radians(12) ** 2, 0])
R = np.array([[1 / 10 ** 2]])
h = CARTPOLE["tau"]
Ad, Bd = c2d_zoh(A, B, h)
Kd, Pd, Ed = dlqr(Ad, Bd, Q, R)                       # SciPy's DARE solver
P = Q.copy()                                          # value iteration until a sweep changes nothing
for sweeps in range(1, 100000):
    gains, P_next = riccati_recursion(Ad, Bd, Q, R, 1, Qf=P)
    if np.abs(P_next - P).max() < 1e-12 * np.abs(P).max():
        break
    P = P_next
Kdc, Pdc, _ = ct.dlqr(Ad, Bd, Q, R)
print("discrete, h = 0.02 s: K =", np.round(Kd, 3), " max |eigenvalue| =", round(np.abs(Ed).max(), 4))
assert np.abs(Kdc - Kd).max() < 1e-11
print(f"  value iteration: {sweeps} sweeps, differs from SciPy by {np.abs(gains[0] - Kd).max():.1e};"
      " python-control differs from SciPy by < 1e-11")
K, Pc, Ec = lqr(A, B, Q, R)                           # SciPy's CARE solver
Kc, Pcc, _ = ct.lqr(A, B, Q, R)
residual = A.T @ Pc + Pc @ A - Pc @ B @ np.linalg.solve(R, B.T @ Pc) + Q
print("continuous: K =", np.round(K, 3))
print("  eigenvalues", np.round(np.sort_complex(Ec), 3))
assert np.abs(residual).max() < 1e-10 and np.abs(Kc - K).max() < 1e-11
print("  max absolute CARE residual < 1e-10; gain difference from python-control < 1e-11")
for hs in (0.02, 0.002, 0.0002):                    # the sampled design tends to the continuous one
    Kh = dlqr(*c2d_zoh(A, B, hs), Q, R)[0]
    print(f"  discrete with h = {hs}: largest relative difference from K {np.abs(Kh - K).max() / np.abs(K).max():.1e}")
```
```output
N = 0: p = 1.000000   N = 1: p = 1.500000   N = 2: p = 1.600000
N = 3: p = 1.615385   N = 4: p = 1.617647   N = 5: p = 1.617978
golden ratio 1.618034
discrete, h = 0.02 s: K = [[ -3.603  -6.433 -67.06  -13.545]]  max |eigenvalue| = 0.9868
  value iteration: 891 sweeps, differs from SciPy by 1.2e-09; python-control differs from SciPy by < 1e-11
continuous: K = [[ -4.167  -7.396 -75.115 -14.874]]
  eigenvalues [-6.613-5.291j -6.613+5.291j -0.663-0.628j -0.663+0.628j]
  max absolute CARE residual < 1e-10; gain difference from python-control < 1e-11
  discrete with h = 0.02: largest relative difference from K 1.1e-01
  discrete with h = 0.002: largest relative difference from K 1.1e-02
  discrete with h = 0.0002: largest relative difference from K 1.1e-03
```
```python
# 3. The weights: Bryson's R scaled by rho, from a pole 0.1 rad off vertical (linear model, 10 s)
x0 = np.array([0.0, 0.0, 0.1, 0.0])
dt, T = 0.001, 10.0
t = np.arange(int(round(T / dt)) + 1) * dt
print(" rho   |u| peak   |x| peak   |theta| < 0.01 from   slowest pole")
for rho in (0.1, 1.0, 10.0):
    Kr, Pr, Er = lqr(A, B, Q, rho * R)
    Phi = sla.expm((A - B @ Kr) * dt)
    xs = np.empty((len(t), 4))
    xs[0] = x0
    for k in range(1, len(t)):
        xs[k] = Phi @ xs[k - 1]
    us = -xs @ Kr.T
    outside = np.nonzero(np.abs(xs[:, 2]) >= 0.01)[0]
    print(f"{rho:5}   {np.abs(us).max():6.2f} N   {np.abs(xs[:, 0]).max():6.3f} m   "
          f"{t[outside[-1] + 1]:8.2f} s           {Er.real.max():7.3f}")
    if rho == 1.0:
        traj, u1, P1 = xs, us, Pr

# 4. The cost-to-go x'Px as a Lyapunov function of the closed loop (rho = 1)
V = np.einsum("ki,ij,kj->k", traj, P1, traj)
stage = np.einsum("ki,ij,kj->k", traj, Q, traj) + (u1 ** 2)[:, 0] * R[0, 0]
Acl = A - B @ K
lyap = Acl.T @ P1 + P1 @ Acl + Q + K.T @ R @ K
assert np.abs(lyap).max() < 1e-10
print(f"P > 0: smallest eigenvalue {np.linalg.eigvalsh(P1).min():.4f}; max absolute Lyapunov residual < 1e-10")
print(f"V(x0) = {V[0]:.6f}; cost over 10 s by the trapezoid rule {np.trapezoid(stage, t):.6f}; V(x(10)) = {V[-1]:.1e}")
print("V never increases along the trajectory:", bool(np.all(np.diff(V) <= 1e-12)))
```
```output
 rho   |u| peak   |x| peak   |theta| < 0.01 from   slowest pole
  0.1    19.18 N    0.107 m       0.71 s            -0.671
  1.0     7.51 N    0.156 m       1.22 s            -0.663
 10.0     3.83 N    0.262 m       1.85 s            -0.599
P > 0: smallest eigenvalue 0.0164; max absolute Lyapunov residual < 1e-10
V(x0) = 0.063146; cost over 10 s by the trapezoid rule 0.063147; V(x(10)) = 4.3e-08
V never increases along the trajectory: True
```
```python
# 5. Margins at the plant input: L(s) = K (sI - A)^-1 B, the loop broken where u enters the cart
num, den = sig.ss2tf(A, B, K, np.zeros((1, 1)))
mine = margins(num[0], den)
gm, pm, sm, wpc, wgc, wms = ct.stability_margins(ct.ss(A, B, K, 0))
print(f"loops.margins:  gain margin {mine['gm']:.4f} at {mine['wpc']:.3f} rad/s,"
      f" phase margin {mine['pm']:.2f} deg at {mine['wgc']:.3f} rad/s")
print(f"python-control: gain margin {gm:.4f} at {wpc:.3f} rad/s, phase margin {pm:.2f} deg at {wgc:.3f} rad/s")
w = np.logspace(-3, 4, 70001)
ret = np.abs(1 + np.array([(K @ np.linalg.solve(1j * wk * np.eye(4) - A, B))[0, 0] for wk in w]))
print(f"smallest |1 + L(jw)| for w from 1e-3 to 1e4 rad/s: {ret.min():.6f}")


def worst_real_part(gain):            # the plant input multiplied by a gain, possibly complex
    return np.linalg.eigvals(A - gain * (B @ K)).real.max()


k_low = sopt.brentq(worst_real_part, 0.01, 0.99)
print(f"stable for input gains above {k_low:.4f}; at a gain of 1e6 the worst real part is {worst_real_part(1e6):.3f}")
phi = sopt.brentq(lambda p: worst_real_part(np.exp(-1j * p)), 0.1, 1.5)
print(f"largest phase lag at the input before instability: {math.degrees(phi):.2f} deg")
for rho in (0.1, 1.0, 10.0):
    Kr = lqr(A, B, Q, rho * R)[0]
    mr = margins(*[c.ravel() for c in sig.ss2tf(A, B, Kr, np.zeros((1, 1)))])
    print(f"  rho = {rho:4}: phase margin {mr['pm']:.2f} deg at {mr['wgc']:.2f} rad/s,"
          f" so a delay of {np.radians(mr['pm']) / mr['wgc'] * 1000:.1f} ms destabilises")
zs = np.exp(1j * np.linspace(1e-4, np.pi, 20001))          # the sampled design, h = 0.02 s, on the unit circle
ret_d = np.abs(1 + np.array([(Kd @ np.linalg.solve(z * np.eye(4) - Ad, Bd))[0, 0] for z in zs]))
k_high = sopt.brentq(lambda g: np.abs(np.linalg.eigvals(Ad - g * Bd @ Kd)).max() - 1, 1.01, 100)
print(f"sampled LQR: smallest |1 + L| {ret_d.min():.4f} (bound {math.sqrt(R[0, 0] / (R + Bd.T @ Pd @ Bd)[0, 0]):.4f});"
      f" unstable for input gains above {k_high:.2f}")
```
```output
loops.margins:  gain margin 0.2362 at 2.700 rad/s, phase margin 62.96 deg at 14.714 rad/s
python-control: gain margin 0.2362 at 2.700 rad/s, phase margin 62.96 deg at 14.714 rad/s
smallest |1 + L(jw)| for w from 1e-3 to 1e4 rad/s: 1.000000
stable for input gains above 0.2362; at a gain of 1e6 the worst real part is -0.534
largest phase lag at the input before instability: 62.96 deg
  rho =  0.1: phase margin 64.21 deg at 24.47 rad/s, so a delay of 45.8 ms destabilises
  rho =  1.0: phase margin 62.96 deg at 14.71 rad/s, so a delay of 74.7 ms destabilises
  rho = 10.0: phase margin 61.25 deg at 9.88 rad/s, so a delay of 108.2 ms destabilises
sampled LQR: smallest |1 + L| 0.8646 (bound 0.8646); unstable for input gains above 7.39
```
```python
# 6. Gymnasium's CartPole-v1: Euler steps of 0.02 s, forces of +-10 N only, failure at 2.4 m or 12 degrees
def gym_step(s, force):
    _, xacc, _, thacc = cartpole_f(s, force)
    return s + h * np.array([s[1], xacc, s[3], thacc])


def episode_length(policy, s, limit=500):
    for k in range(limit):
        s = gym_step(s, policy(s))
        if abs(s[0]) > 2.4 or abs(s[2]) > math.radians(12):
            return k + 1
    return limit


rng = np.random.default_rng(0)
starts = rng.uniform(-0.05, 0.05, size=(100, 4))       # Gymnasium's reset distribution
for name, policy in [("push the way -K x says", lambda s: 10.0 if (Kd @ s)[0] < 0 else -10.0),
                     ("always push right", lambda s: 10.0)]:
    lengths = [episode_length(policy, s) for s in starts]
    print(f"{name}: episode lengths {min(lengths)} to {max(lengths)}, mean {np.mean(lengths):.1f}")

# 7. Recht's double integrator (Section 5.1): learned controllers against the LQR optimum
A2, B2 = np.array([[1.0, 1.0], [0.0, 1.0]]), np.array([[0.0], [1.0]])
Q2, R2, x02, noise = np.diag([1.0, 0.0]), np.eye(1), np.array([-1.0, 0.0]), 1e-2   # noise covariance 1e-4 I
K2, P2, _ = dlqr(A2, B2, Q2, R2)
J_opt = x02 @ P2 @ x02


def cost_of(Kg):                       # infinite-horizon cost from x0 of u = -Kg x, from a Lyapunov equation
    Acl2 = A2 - B2 @ Kg
    if np.abs(np.linalg.eigvals(Acl2)).max() >= 1:
        return math.inf
    return x02 @ sla.solve_discrete_lyapunov(Acl2.T, Q2 + Kg.T @ R2 @ Kg) @ x02


print("optimal gain", np.round(K2, 4), f" optimal cost J* = {J_opt:.4f}")
rng = np.random.default_rng(1)                         # nominal control: one episode of 10 samples
X, U, Xn = [], [], []
x = np.zeros(2)
for _ in range(10):
    u = rng.standard_normal(1)
    x_next = A2 @ x + B2 @ u + noise * rng.standard_normal(2)
    X.append(x), U.append(u), Xn.append(x_next)
    x = x_next
theta, *_ = np.linalg.lstsq(np.hstack([X, U]), np.array(Xn), rcond=None)
A_hat, B_hat = theta[:2].T, theta[2:].T
K_hat = dlqr(A_hat, B_hat, Q2, R2)[0]
print(f"least squares from 10 samples: largest error in A, B {np.abs(np.hstack([A_hat - A2, B_hat - B2])).max():.4f};"
      f" (J - J*)/J* = {(cost_of(K_hat) - J_opt) / J_opt:.1e}")


def rollout(Kg, rng, L=10):            # cost of one episode of length L from x0, with noise
    x, c = x02.copy(), 0.0
    for _ in range(L):
        u = -Kg @ x
        c += x @ Q2 @ x + u @ R2 @ u
        x = A2 @ x + B2 @ u + noise * rng.standard_normal(2)
    return c


def random_search(seed, step, iterations, sigma=0.05, m=4):
    """Random search (Section 3.3.3) from K = (0.1, 0.5) with m two-point estimates per iteration, 80 samples:
    yields each iteration and the gain after it."""
    rng, Kg = np.random.default_rng(seed), np.array([[0.1, 0.5]])
    for iteration in range(1, iterations + 1):
        g = np.zeros((1, 2))
        for _ in range(m):
            d = rng.standard_normal((1, 2))
            g += (rollout(Kg + sigma * d, rng) - rollout(Kg - sigma * d, rng)) / (2 * sigma) * d
        Kg = Kg - step * g / m
        yield iteration, Kg


def gap(Kg):
    return (cost_of(Kg) - J_opt) / J_opt


print(f"random search from K = (0.1, 0.5), (J - J*)/J* = {gap(np.array([[0.1, 0.5]])):.3f}:")
for iteration, Kg in random_search(2, 0.02, 200):
    if iteration in (10, 50, 100, 200):
        print(f"  {80 * iteration:6,} samples: K = ({Kg[0, 0]:.4f}, {Kg[0, 1]:.4f}), (J - J*)/J* = {gap(Kg):.1e}")
first = [next(random_search(seed, 0.02, 1))[1] for seed in range(10)]
print(f"  the same step from seeds 0 to 9: the first update leaves an unstable gain {sum(cost_of(Kg) == math.inf for Kg in first)} times")
gaps = np.array([[gap(Kg) for _, Kg in random_search(seed, 0.005, 200)] for seed in range(10)])
print(f"  a step of 0.005 from seeds 0 to 9: stable at every iteration: {bool(np.isfinite(gaps).all())};"
      f" (J - J*)/J* after 16,000 samples {gaps[:, -1].min():.1e} to {gaps[:, -1].max():.1e}")
```
```output
push the way -K x says: episode lengths 500 to 500, mean 500.0
always push right: episode lengths 8 to 11, mean 9.5
optimal gain [[0.4805 1.2496]]  optimal cost J* = 2.6005
least squares from 10 samples: largest error in A, B 0.0034; (J - J*)/J* = 1.7e-05
random search from K = (0.1, 0.5), (J - J*)/J* = 0.557:
     800 samples: K = (0.3151, 0.7856), (J - J*)/J* = 7.9e-02
   4,000 samples: K = (0.4546, 1.1419), (J - J*)/J* = 3.8e-03
   8,000 samples: K = (0.4809, 1.2124), (J - J*)/J* = 9.7e-04
  16,000 samples: K = (0.4961, 1.2829), (J - J*)/J* = 4.5e-04
  the same step from seeds 0 to 9: the first update leaves an unstable gain 6 times
  a step of 0.005 from seeds 0 to 9: stable at every iteration: True; (J - J*)/J* after 16,000 samples 1.2e-03 to 4.5e-03
```
:::

价值迭代能到达 SciPy 的答案，只是很慢：采样 CartPole 最慢的闭环特征值的模为 0.9868，每次扫描的误差大约缩小为原来的这个模的平方，所以 891 次扫描后，增益与 QZ 解相差 $1.2\times10^{-9}$，而 python-control 与 QZ 解的差距在 $10^{-11}$ 以内。两种连续时间增益计算都使用相同的 SciPy 求解器，差距也在 $10^{-11}$ 以内。采用 Gymnasium 的 0.02 s 采样周期时，采样设计与连续设计相差 11%，步长每缩小为十分之一，这个差距也缩小为十分之一。裕度用三种方法求得的结果一致（对频率响应用 `loops.margins`、python-control，以及扰动输入后的特征值），而表格说明了为什么只看相位裕度不够：更便宜的输入（$\rho=0.1$）使相位裕度保持在 60° 以上，但在 24.47 rad/s 处穿越，所以 45.8 ms 的时滞就足以使它失稳。

## 本站相关内容 {#elsewhere}

[强化学习，模块 2](../rl/module_02_ZH.html#mdp) 建立决策问题，[它的模块 3](../rl/module_03_ZH.html#iteration) 在网格上运行价值迭代；里卡蒂递推就是价值为二次型时的同一种扫描，而[它的模块 9](../rl/module_09_ZH.html#theorem) 推导了 Recht 拿来与 LQR 比较的策略梯度。[线性代数，模块 10](../linear-algebra/module_10_ZH.html#forms) 讲解 $Q$、$R$ 和 $P$ 对应的二次型，其中权重也可以是半正定的；[它的模块 8](../linear-algebra/module_08_ZH.html#least-squares) 讲解最小二乘，名义控制就用它拟合模型。在本系列中，模块 6 介绍这里检验的裕度，模块 8 手工配置极点，[模块 10](module_10_ZH.html#gain) 用转置后的同一个里卡蒂方程构造卡尔曼滤波器，模块 11 说明没有约束的模型预测控制随预测时域增长而变成 LQR。

## 练习 {#exercises}

:::: exercise 定速巡航的标量调节器 {#ex-9-1} ★
定速巡航的模型是 $\dot v=av+bu$，其中 $a=-1/20$ 每秒，$b=1/1{,}200$（车速单位为 m/s，力的单位为 N）。(a) 设 $Q,R>0$，对 $p>0$ 求解标量 CARE $2ap-p^2b^2/R+Q=0$，并给出 $K$ 和闭环极点。(b) 按 Bryson 法则，取 1 m/s 的车速误差和 600 N 的力，计算 $K$ 和闭环时间常数。(c) 如果被控对象不稳定，即 $a>0$，会有什么变化？
::: solution
(a) 正根为 $p=\dfrac{R}{b^2}\Big(a+\sqrt{a^2+b^2Q/R}\Big)$，所以 $K=bp/R=\big(a+\sqrt{a^2+b^2Q/R}\big)/b$，闭环极点为 $a-bK=-\sqrt{a^2+b^2Q/R}$。

(b) $Q=1$ 和 $R=1/600^2$ 给出 $b^2Q/R=(600/1{,}200)^2=0.25$，所以极点为 $-\sqrt{0.0025+0.25}=-0.5025$，时间常数为 1.990 s，而被控对象的是 20 s；$K=(-0.05+0.5025)\times1{,}200=543.0$ N/(m/s)：1 m/s 的误差要求 543 N，接近法则允许的 600 N。

(c) 公式里没有任何变化：无论 $a$ 的符号如何，极点都是 $-\sqrt{a^2+b^2Q/R}$，所以无论被控对象如何，回路都稳定。当 $Q/R\to0$（输入非常昂贵）时，极点趋于 $-|a|$：稳定的被控对象被放任不管，而位于 $a>0$ 的不稳定极点被镜像到 $-a$，这是代价最小的镇定反馈。
```check
a1_, b1_ = Rational(-1, 20), Rational(1, 1200)
q1e_, r1e_ = 1, Rational(1, 600**2)
p1e_ = (r1e_/b1_**2)*(a1_ + sqrt(a1_**2 + b1_**2*q1e_/r1e_))
same(2*a1_*p1e_ - p1e_**2*b1_**2/r1e_ + q1e_, 0)
same(b1_**2*q1e_/r1e_, Rational(1, 4))
K1e_ = b1_*p1e_/r1e_
same(a1_ - b1_*K1e_, -sqrt(a1_**2 + b1_**2*q1e_/r1e_))
rounds(sqrt(a1_**2 + b1_**2*q1e_/r1e_), "0.5025")
rounds(1/sqrt(a1_**2 + b1_**2*q1e_/r1e_), "1.990")
rounds(K1e_, "543.0")
a0_, e0_ = symbols('a0_ e0_', positive=True)
same(limit(-sqrt(a0_**2 + b1_**2*e0_), e0_, 0), -a0_)
same(limit(-sqrt((-a0_)**2 + b1_**2*e0_), e0_, 0), -a0_)
```
:::
::::

:::: exercise 位置增益只由权重决定 {#ex-9-2} ★★
设 $A$ 的第一列为零（第一个状态，例如小车的位置，是其他状态的积分，并且没有什么依赖于它），并且只有一个输入。(a) 用 CARE 的 $(1,1)$ 元素证明 $|K_1|=\sqrt{Q_{11}/R}$。(b) 在 $Q=I$、$R=1$ 的双积分器上，以及在采用 Bryson 权重的 CartPole 上检验它。(c) 当 $R$ 变化时，这对小车对位置误差的响应意味着什么？
::: solution
(a) $(A^\top P)_{11}=\sum_iA_{i1}P_{i1}=0$，由对称性 $(PA)_{11}=(A^\top P)_{11}$，所以 CARE 的 $(1,1)$ 元素为 $Q_{11}-(PB)_1^2/R=0$。由于 $K=B^\top P/R$，$K_1=(PB)_1/R$，所以 $RK_1^2=Q_{11}$，$|K_1|=\sqrt{Q_{11}/R}$。

(b) 双积分器：$\sqrt{1/1}=1$，正是手算得到的 $K_1$。CartPole：$\sqrt{(1/2.4^2)/0.01}=10/2.4=4.167$，正是算出的 $K_1=-4.167$ 的大小。

(c) 无论摆杆的动力学如何，小车位置回路的刚度只由权重之比决定：把 $R$ 减半，刚度就乘以 $\sqrt2$。$K$ 的其他元素围绕它作调整。
```check
Pc_ = Matrix(4, 4, lambda i, j: Symbol(f'p{min(i, j)}{max(i, j)}_'))
Ac_ = Matrix(4, 4, lambda i, j: 0 if j == 0 else Symbol(f'a{i}{j}_'))
Bc_ = Matrix(4, 1, lambda i, j: Symbol(f'b{i}_'))
rc_ = Symbol('rc_', positive=True)
same((Ac_.T*Pc_ + Pc_*Ac_)[0, 0], 0)
k1c_ = (Bc_.T*Pc_)[0]/rc_
same((Pc_*Bc_*Bc_.T*Pc_)[0, 0]/rc_, rc_*k1c_**2)
same(sqrt(Rational(1, 1)/1), 1)
rounds(sqrt((1/Rational(24, 10)**2)/Rational(1, 100)), "4.167")
same(sqrt(Rational(1, 2))**-1, sqrt(2))
```
:::
::::

:::: exercise 相位裕度不是时滞裕度 {#ex-9-3} ★★★
采用 Bryson 权重的 CartPole 设计在 14.714 rad/s 的增益穿越频率处有 62.96° 的相位裕度，这是它唯一的增益穿越频率。(a) 时滞 $\tau$ 使回路乘以 $e^{-j\omega\tau}$。多大的时滞使回路失稳？(b) 一个根据晚了一个 Gymnasium 步长的观测值行动的控制器（$\tau=0.02$ s），在穿越频率处损失多少相位，还剩多少相位裕度？(c) 代码示例求得 $\rho=0.1$ 时在 24.47 rad/s 处的相位裕度为 64.21°，$\rho=10$ 时在 9.88 rad/s 处为 61.25°。哪个设计能容忍更多的时滞？为什么 LQR 的保证不能回答这个问题？
::: solution
(a) 时滞不改变 $|L|$，而使穿越频率处的相位降低 $\omega_{gc}\tau$，所以当 $\omega_{gc}\tau$ 等于相位裕度时，回路在那里到达 $-180°$：$\tau=1.0989/14.714=74.7$ ms。由于只有一个增益穿越频率，这就是时滞裕度。

(b) $14.714\times0.02=0.294$ rad，即 16.86°，剩下 $62.96°-16.86°=46.10°$：这个仅加入纯时滞的连续时间模型仍然稳定。

(c) 输入昂贵的设计：9.88 rad/s 处的 $61.25°$ 允许 108.2 ms 的时滞，而 $\rho=0.1$ 只允许 45.8 ms。保证约束的是相位裕度，对每个 $\rho$ 都至少为 60°，但不约束穿越频率。回差等式 $|1+L|^2=1+\lVert Q^{1/2}\Phi B\rVert^2/R$ 的右侧在加权响应非零的频率处随 $R$ 减小而增大。计算表明，本例中 $R$ 较小的设计穿越频率较高，较短的时滞就能耗尽相近的相位裕度。真实的回路都有时滞（采样、计算、迟到的指标），所以设计应当对照它们来检验，而不能只对照 60°。
```check
pm_, wgc_ = Rational(6296, 100), Rational(14714, 1000)
rounds(pm_*pi/180, "1.0989")
rounds(pm_*pi/180/wgc_*1000, "74.7")
rounds(wgc_*Rational(2, 100), "0.294")
rounds(wgc_*Rational(2, 100)*180/pi, "16.86")
rounds(pm_ - wgc_*Rational(2, 100)*180/pi, "46.10")
rounds(Rational(6125, 100)*pi/180/Rational(988, 100)*1000, "108.2")
rounds(Rational(6421, 100)*pi/180/Rational(2447, 100)*1000, "45.8")
holds(Rational(6421, 100) > 60 and Rational(6125, 100) > 60)
```
:::
::::

## 自测 {#quiz}

```quiz
? 里卡蒂递推的一次扫描计算什么？
- [ ] 当前增益下的闭环特征值
- [x] 剩余时域增加一步后的最优代价矩阵，以及新增这一步的最优增益
- [ ] 沿梯度方向更新一次增益
> $P_k=Q+A^\top P_{k+1}(A-BK_k)$ 就是价值迭代：$N-k$ 步的最优代价是一个二次型，所以一个矩阵就能表示它。

? 单输入、反馈完整状态的连续时间 LQR 在被控对象输入端保证什么？
- [x] $|1+L(j\omega)|\ge1$，因而相位裕度至少为 60°，且对任意输入增益倍数 $m>1/2$ 都保持稳定
- [ ] 无论被控对象和权重如何，时滞裕度都至少为 60 ms
- [ ] 回路中有卡尔曼滤波器时，裕度不变
> 回差等式给出以 $-1$ 为圆心的圆盘；时滞裕度取决于穿越频率，而估计器会使保证失效（[模块 10](module_10_ZH.html#lqg)）。

? 在依据 Recht 的综述进行的双积分器比较中，哪种方法用最少的样本最接近最优值？
- [ ] 在增益上随机搜索
- [ ] 策略梯度
- [x] 用最小二乘拟合 $A$ 和 $B$，再对拟合出的模型求解里卡蒂方程
> 在代码示例中，一个 10 个样本的回合给出的模型误差至多为 0.0034，代价与 $J^*$ 的相对差距在 $1.7\times10^{-5}$ 以内；随机搜索即使在步长没有使回路失稳的种子上，用掉 16,000 个样本后，相对差距仍约为前者的 26 倍。
```
