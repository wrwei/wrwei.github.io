---
title: 模型预测控制
part: 3
minutes: 90
needs: 模块 7 和 9；计算机科学与人工智能的数学基础，模块 20 会有帮助
lead: 用模型规划一小段输入序列，只施加第一个输入，重新测量并规划，确保控制输入满足硬约束，并弄清楚它在什么情况下恰好就是线性二次型调节器。
goals:
  - 把一个时域内的代价写成关于输入的二次规划，用 SciPy 在输入界限下求解，并用 KKT 条件和投影梯度手工验证答案
  - 在执行器饱和时比较 MPC 与限幅 LQR；双积分器距目标 2 m、加速度限制为 1 m/s² 时，MPC 超调 0.037 m，限幅 LQR 超调 0.367 m
  - 证明以里卡蒂方程的解作为终端权重时，无约束 MPC 在每个时域长度下都恰好给出 dlqr 的增益；终端权重改用 Q 时，增益随时域增长趋近 LQR，20 步时相差在 7.1 × 10⁻⁴ 以内
---

到目前为止，每个控制器都是一个公式：PID、增益矩阵、滤波器。真实的执行器都有限制：电机的电压会饱和，汽车发动机的力有上限，集群有副本预算。若设计时忽略限制，事后限幅可能使被控对象得到的输入偏离模型的预测（[模块 4](module_04_ZH.html) 遇到过它的症状，即积分饱和）。**模型预测控制**（model predictive control，MPC）把限制放进设计之中。在每个采样时刻，它用模型规划接下来的 $N$ 个输入，即在遵守所有限制的前提下使整个时域上的代价最小的那组输入，执行第一个，测量被控对象实际到了哪里，然后重新规划。在本课采用的线性动力学、二次型代价和输入上下界下，这是一个二次规划（quadratic programme），在本课的规模下，SciPy 几毫秒就能解出。本课写出这个二次规划，用两种方法求解并验证答案，在双积分器（double integrator）上比较 MPC 与限幅 LQR，并找出 MPC 恰好就是[模块 9](module_09_ZH.html) 的 LQR 的条件。

## 规划，执行第一个输入，再规划 {#receding}

Recht 关于强化学习的综述用一段话描述了这个思想：“在 RHC 中，智能体根据从现在到不久之后的一段模拟制定计划。然后智能体执行计划中的一步，再根据采取这个动作之后观察到的情况，回到短时模拟中规划下一个动作”（Recht，2018，第 6.2 节；RHC 即**滚动时域控制**（receding horizon control），是 MPC 的另一个名字）。时域是滚动的：它总是延伸到当前时刻之后的 $N$ 步。正是反复的测量使 MPC 成为反馈。用错误的模型做出的计划，或在扰动发生之前做出的计划，执行一步之后就被丢弃，下一个计划从被控对象真正所在的位置出发。

例子是轨道上的一辆小车，输入是它的加速度，$\ddot y=u$，所以状态是位置和速度。输入在 $h=0.1$ s 内保持不变（[模块 7](module_07_ZH.html)）时，离散模型为 $x_{k+1}=Ax_k+Bu_k$，其中
$$
A=\begin{bmatrix}1&0.1\\0&1\end{bmatrix},\quad B=\begin{bmatrix}0.005\\0.1\end{bmatrix},
$$
其中 $0.005=h^2/2$ 是单位加速度在一个周期内使初始静止的小车移动的距离。从当前状态 $x_0$ 出发，计划 $U=(u_0,\dots,u_{N-1})$ 的代价为
$$
J=\sum_{k=1}^{N}x_k^\top Qx_k+\sum_{k=0}^{N-1}u_k^\top Ru_k ,
$$
其中 $Q=\operatorname{diag}(1,0.1)$，$R=0.01$：这就是模块 9 的有限时域代价，只是去掉了常数首项 $x_0^\top Qx_0$；末状态可以使用单独的权重 $Q_f$ 代替 $Q$，相应的**终端代价**（terminal cost）为 $x_N^\top Q_f x_N$。加速度限制为 $|u|\le1$ m/s²，预测时域（horizon）为 $N=20$ 步，即 2 s。

模型根据 $x_0$ 和计划预测时域内的每个状态：$x_k=A^kx_0+\sum_{j<k}A^{k-1-j}Bu_j$。把它们堆叠起来，$X=(x_1,\dots,x_N)$ 在 $x_0$ 固定时是 $U$ 的仿射函数：
$$
X=S_xx_0+S_uU,
$$
其中 $S_x$ 由 $A,A^2,\dots,A^N$ 堆叠而成，$S_u$  中对应于状态 $x_k$（块行从 1 编号）和输入 $u_j$（块列从 0 编号）的块在 $j<k$ 时为 $A^{k-1-j}B$，否则为零。记 $\bar Q$ 和 $\bar R$ 为由权重组成的分块对角矩阵，则 $J=X^\top\bar QX+U^\top\bar RU$，代入 $X$，就得到只关于输入的二次函数：
$$
J(U)=U^\top HU+2x_0^\top F^\top U+c,
$$
$$
H=S_u^\top\bar QS_u+\bar R,\qquad F=S_u^\top\bar QS_x,
$$
其中 $c$ 与 $U$ 无关。因为 $\bar R$ 正定、$\bar Q$ 半正定，所以 $H$ 正定，$J$ 只有一个极小点。这就是**压缩**（condensed）形式：状态已被消去，未知量只剩下 $Nm$ 个输入（每步 $m$ 个输入）。

没有限制时，令梯度 $2(HU+Fx_0)$ 为零，得 $U^*=-H^{-1}Fx_0$。整个计划是 $x_0$ 的线性函数，它的第一个输入也是：$u_0=-K_Nx_0$，其中 $K_N$ 是 $H^{-1}F$ 的前 $m$ 行。无约束 MPC 是一个固定的线性状态反馈，它的增益可以离线一次算好。代码示例对 1 到 50 的时域长度求出 $K_N$。

::: example 手算两步
取 $N=2$，$S_x$ 由 $A$ 和 $A^2$ 堆叠而成，且
$$
S_u=\begin{bmatrix}B&0\\AB&B\end{bmatrix},\qquad AB=\begin{bmatrix}0.015\\0.1\end{bmatrix}:
$$
$u_0$ 经过一个周期的漂移后，通过 $AB$ 作用到 $x_2$。取 $\bar Q=\operatorname{diag}(Q,Q)$ 和 $\bar R=\operatorname{diag}(R,R)$，
$$
H=\begin{bmatrix}0.01225&0.001075\\0.001075&0.011025\end{bmatrix},
$$
$F$ 的两行为 $(0.02,\ 0.0235)$ 和 $(0.005,\ 0.011)$。$H^{-1}F$ 的第一行是 $K_2=(1.6066,\ 1.8466)$，所以从距目标 2 m 处静止出发，两步计划以 $u_0=-3.213$ 开始，超出了限制所允许的范围；相同权重下的 LQR 增益为 $K=(7.6130,\ 4.5849)$，强得多。两步的预测时域太短，控制器对位置偏差的反应较弱。
```check
Ad_ = Matrix([[1, Rational(1, 10)], [0, 1]])
Bd_ = Matrix([Rational(1, 200), Rational(1, 10)])
Q_ = diag(1, Rational(1, 10))
R_ = Matrix([[Rational(1, 100)]])
same(Bd_, Matrix([Rational(1, 10)**2/2, Rational(1, 10)]))
same(Ad_*Bd_, Matrix([Rational(15, 1000), Rational(1, 10)]))
Sx2_ = Matrix.vstack(Ad_, Ad_**2)
Su2_ = Matrix([[Bd_[0], 0], [Bd_[1], 0], [(Ad_*Bd_)[0], Bd_[0]], [(Ad_*Bd_)[1], Bd_[1]]])
H2_ = Su2_.T*diag(Q_, Q_)*Su2_ + diag(R_, R_)
F2_ = Su2_.T*diag(Q_, Q_)*Sx2_
same(H2_, Matrix([[Rational(1225, 100000), Rational(1075, 1000000)], [Rational(1075, 1000000), Rational(11025, 1000000)]]))
same(F2_, Matrix([[Rational(2, 100), Rational(235, 10000)], [Rational(5, 1000), Rational(11, 1000)]]))
K2_ = (H2_.inv()*F2_)[0, :]
rounds(K2_[0], "1.6066")
rounds(K2_[1], "1.8466")
rounds(-2*K2_[0], "-3.213")
```
:::

## 约束带来二次规划 {#qp}

输入的限制 $u_{\min}\le u_k\le u_{\max}$ 是 $U$ 上的**盒约束**（box constraint）。在盒内最小化 $J(U)$ 是一个**二次规划**（QP）：凸二次代价加线性约束。因为 $H$ 正定，这个 QP 只有一个解，而[计算机科学与人工智能的数学基础，模块 20](../math/module_20_ZH.html#s3) 的 **KKT 条件**（KKT conditions）可以判断一个候选解是不是它。假设各分量均满足 $u_{\min}<u_{\max}$。记 $g=2(HU+Fx_0)$ 为 $J$ 的梯度。在解处，严格位于界限之内的输入满足 $g_i=0$；处于下界的输入满足 $g_i\ge0$（不允许再降低它，而升高它会增大代价）；处于上界的输入满足 $g_i\le0$。由于 $J$ 是凸的，满足这些条件的任何可行 $U$ 都是极小点。

求解有两种方法。第一种是手工实现的**投影梯度**（projected gradient）法，出自[同一模块](../math/module_20_ZH.html#s6)：先沿负梯度方向走一步，再把每个输入投影到各自的允许区间，
$$
U\leftarrow\operatorname{clip}\big(U-\alpha g\big),
$$
其中 $\alpha=1/(2\lambda_{\max}(H))$。这里 $H$ 正定，梯度步的线性部分的范数为 $1-\lambda_{\min}(H)/\lambda_{\max}(H)<1$。截断不会增大距离，因此迭代收敛到唯一不动点，$H$ 病态时收敛较慢。上述盒约束的 KKT 条件恰好说明该点经梯度步和截断后保持不变。第二种是 `loops.mpc_control` 的做法：SciPy 的 L-BFGS-B，一种拟牛顿法（quasi-Newton method），它只保留最近若干步的步长向量和梯度变化量，近似计算海森矩阵的逆对向量的作用，无需存储完整的海森矩阵；它直接处理界限，在投影梯度各分量的最大绝对值或代价的相对下降量足够小时停止。给定精确梯度，它几毫秒就能解出本课有 20 个输入的 QP。QP 库也能做同样的事，还能处理一般的线性约束；在这样的规模下，SciPy 就够了。

从距目标 2 m 处静止出发，无约束计划以 $u_0=-15.224$ m/s² 开始。在 $|u|\le1$ 下，代码示例找到的计划是：以限值朝目标加速 14 步，经过 $-0.564$ 和 $0.878$ 平缓过渡，以限值制动 3 步，最后以 $0.85$ 结束：先在允许范围内尽全力冲向目标，再尽全力逆着运动方向制动，以免超调。在数值精度范围内满足 KKT 条件：处于 $-1$ 的 14 个输入梯度至少为 0.040，处于 $+1$ 的 3 个输入梯度至多为 $-0.009$，严格位于上下界之间的 3 个输入所对应的梯度分量的绝对值均小于 $10^{-6}$；用 NumPy 实现的投影梯度法得到同一个计划。

在闭环中运行 10 s，MPC 要求的加速度从不超过 1 m/s²，这是由构造保证的。**限幅 LQR**（clipped LQR）$u=\operatorname{clip}(-Kx)$ 也满足这一上限，但没有预先考虑限幅的影响。本例中，当 $-Kx$ 低于下界时，限幅 LQR 以最大加速度向目标推进；当 $-Kx$ 回到允许范围内时，加速度开始减小，直到指令改变符号才开始制动。为便于比较，仿真累计 $k=0,\ldots,99$ 的 $x_k^\top Qx_k+u_k^\top Ru_k$，包括初始状态的代价。从 1 m 处出发，两者几乎没有区别：小车在 MPC 下超调 0.0040 m，在限幅 LQR 下超调 0.0092 m，代价分别为 9.016 和 9.019。从 2 m 处出发，限制起作用的时间更长，MPC 超调 0.037 m，限幅 LQR 超调 0.367 m，是前者的十倍，代价分别为 47.527 和 49.072。无约束 LQR 会要求 15.2 m/s²，代价为 $x_0^\top Px_0=24.090$（无限时域），与十秒累计代价在所示精度下一致。MPC 多出的代价也受有限规划时域影响。

规划时若把副本数视为连续变量，同样的方法也能处理副本预算。当约束仅为非空的输入盒约束时，控制器总能选出可行的输入序列。状态约束，例如队列长度上限，却不一定能满足，因为扰动可能把状态推到任何容许输入都无法把它拉回的地方；这时 QP 根本无解。通常的补救办法是**软约束**（soft constraint）：允许违反状态约束，在目标函数中惩罚超出限值的部分。若其余硬约束可行，放宽后的 QP 就有可行解。

::: example 副本数达到上限仍无法满足需求
取本系列的队列，$h=1$ s，记 $x=q-20$，$u=n-\lambda/\mu$，其中 $u$ 表示实际副本数与恰好匹配到达率所需的副本数之差。只要队列为正，$x_{k+1}=x_k-10u_k$。取 $Q=1$、$R=100$，若令新输入为 $-10u_k$，就得到模块 9 的黄金比例例子：里卡蒂方程的解为 $P=\varphi=1.618$，增益 $K=-1/(10\varphi)=-0.0618$，所以 $n=\lambda/\mu+0.0618\,(q-20)$，闭环极点为 $1/\varphi^2=0.382$。现在让每秒到达 150 个请求，副本数上限为 12。$u$ 的可行区间为 $[1-15,\ 12-15]=[-14,-3]$，不包含 0：没有任何容许输入能让队列保持不变。QP 仍然可解，它的计划在每一步都是 $n=12$（代码示例验证了这一点）；无论控制器怎么做，队列每秒至少增长 30。用满 12 个副本时，队列从初值 20 开始，20 s 后达到 620。硬约束 $q\le100$ 甚至会让第一个计划无解，因为即使满负荷运行，队列在第三步也会达到 $20+3\times30=110$。
```check
ph_ = (1 + sqrt(5))/2
pq_ = symbols('pq_', positive=True)
same(solve(Eq(pq_, 1 + pq_ - 100*pq_**2/(100 + 100*pq_)), pq_), [ph_])
Kq_ = -10*ph_/(100 + 100*ph_)
same(Kq_, -1/(10*ph_))
rounds(ph_, "1.618")
rounds(Kq_, "-0.0618")
rounds(-Kq_, "0.0618")
same(1 + 10*Kq_, 1/ph_**2)
rounds(1/ph_**2, "0.382")
same([1 - 150/10, 12 - 150/10], [-14, -3])
holds(12 - 150/10 < 0)
same(20 + 20*(150 - 12*10), 620)
same(20 + 3*30, 110)
holds(20 + 2*30 <= 100 and 20 + 3*30 > 100)
```
:::

## MPC 何时就是 LQR {#lqr}

没有约束时，MPC 是线性反馈 $u_0=-K_Nx_0$，而 $K_N$ 是什么，由动态规划回答。$N$ 步代价就是模块 9 的有限时域 LQR 问题，所以 $K_N$ 是从 $P_N=Q_f$ 出发反向递推 $N$ 步后得到的第 0 步增益（里卡蒂递推，Riccati recursion）。代码示例验证了这一点：压缩形式的 QP 和递推给出的 $K_N$ 相差不到 $10^{-10}$，这是同一个增益的两种推导。由此得到两个推论。

**终端采用普通状态权重时**（$Q_f=Q$），$K_N$ 随 $N$ 增大趋近 LQR 增益，因为递推收敛到离散代数里卡蒂方程（DARE）的不动点：这就是价值迭代（value iteration）。对双积分器，两个增益向量相应分量之差的最大绝对值在 $N=1$ 时为 7.2，$N=5$ 时为 2.1，$N=10$ 时为 0.16，$N=20$ 时为 $7.1\times10^{-4}$，$N=50$ 时为 $5.4\times10^{-11}$。这里缩短时域也会减慢响应。若完全去掉终端代价，就应取 $Q_f=0$，此时一步目标中只剩对输入的惩罚，所以 $K_1=0$。重新取 $Q_f=Q$ 且 $N=1$ 时，闭环特征值的模为 0.9524，而 LQR 为 0.7613：一步计划看到的未来太少，无法果断地移动小车（练习 11.1）。

**以里卡蒂方程的解作为终端权重时**（$Q_f=P$），对每个 $N$，甚至 $N=1$，都恰好有 $K_N=K$。递推从它自己的不动点 $P_N=P$ 出发，永远不会离开（练习 11.3）：$x^\top Px$ 恰好是时域之后全部的代价，所以截断时域没有任何损失。这是 Recht 关于滚动时域控制的一句话的精确情形：“你对 Q 函数建立的模型越好，模拟所需的时域就越短”（Recht，2018，第 6.2 节）。若无约束计划在当前时域内满足约束，它也是当前时域内有约束问题的最优解。时域向前滚动时需要重新检查。从 2 m 处出发，采用这两种终端权重时，输入最后一次达到限值都在第 26 步（从 0 开始计数）；从第 27 步起，终端权重为 $P$ 的 MPC 精确地施加 $-Kx$，误差在 $10^{-10}$ 以内，而 $Q_f=Q$ 时它与 $-Kx$ 最多相差 $5.8\times10^{-5}$ m/s²。

MPC 也是[强化学习，模块 11](../rl/module_11_ZH.html#mcts) 意义上的用模型做规划。蒙特卡洛树搜索（Monte Carlo tree search）在决策时做规划：每走一步之前，它从当前局面向前搜索，走出找到的最佳一步，再从由此得到的局面重新搜索。MPC 做的是同样的事，只是用已知的线性模型和二次代价，所以它的搜索是一个在几毫秒内求解到给定数值容差的凸 QP，而不是靠采样长出的一棵树。终端代价则起着 [AlphaZero](../rl/module_11_ZH.html#alphazero) 价值网络的作用：价值网络评估搜索停止处的局面，而不是把它们推演到终局。在 LQR 中，这个价值精确已知，就是 $x^\top Px$，所以时域可以缩短到一步。

::: example 黄金比例调节器的时域
对上一个例题中的队列调节器，模块 9 的递推为 $p\leftarrow(1+2p)/(1+p)$，$N$ 步计划的第一个增益为 $K_N=-p/(10(1+p))$，其中 $p$ 是从 $p=Q_f$ 出发扫描 $N-1$ 次后得到的值。取 $Q_f=Q$ 时，$p$ 从 1 开始，依次升到 $3/2$、$8/5$、$21/13$，所以 $K_1=-0.05$，$K_2=-0.06$，$K_3=-0.061538$，$K_4=-0.061765$，逐渐趋近 $K=-1/(10\varphi)=-0.061803$。取 $Q_f=\varphi$ 时，$p$ 从它的不动点出发，$K_1=-\varphi/(10(1+\varphi))=-1/(10\varphi)$ 已经成立：带有正确终端代价的一步计划就是无限时域调节器。
```check
pseq_ = [Integer(1)]
for _ in range(3):
    pseq_.append(simplify((1 + 2*pseq_[-1])/(1 + pseq_[-1])))
same(pseq_, [1, Rational(3, 2), Rational(8, 5), Rational(21, 13)])
KN_ = [-pp/(10*(1 + pp)) for pp in pseq_]
same(-10*pq_/(100 + 100*pq_), -pq_/(10*(1 + pq_)))
same(simplify(1 + pq_ - 100*pq_**2/(100 + 100*pq_) - (1 + 2*pq_)/(1 + pq_)), 0)
same(KN_[0], -Rational(1, 20))
same(KN_[1], -Rational(3, 50))
rounds(KN_[2], "-0.061538")
rounds(KN_[3], "-0.061765")
rounds(-1/(10*ph_), "-0.061803")
same(-ph_/(10*(1 + ph_)), -1/(10*ph_))
same(simplify((1 + 2*ph_)/(1 + ph_) - ph_), 0)
```
:::

::: compute 双积分器上的 MPC，与 LQR 对照检验
第一个代码块从 `loops.py` 复制而来：辅助函数 `as_ss` 和 `c2d_zoh`，模块 9 的最优控制函数 `dlqr` 和 `riccati_recursion`，以及本课的 `mpc_matrices` 和 `mpc_control`。本页新增两个函数：`qp_matrices` 返回 `mpc_control` 构造的 $H$ 和 $F$，以便从中读出增益 $K_N$ 和 KKT 条件；`projected_gradient` 手工求解盒约束 QP。第二个代码块打印：(1) 用 `c2d_zoh` 和 python-control 离散化的双积分器；(2) `loops.dlqr` 和 python-control 的 `dlqr` 给出的 LQR 增益；(3) 时域长度从 1 到 50 的无约束 MPC 增益 $K_N$，与里卡蒂递推对照，以及终端权重为 $P$ 时的结果；(4) 从 $(2,0)$ 出发的第一个有约束计划，分别用 L-BFGS-B 和投影梯度求出，并检验它的 KKT 条件；(5) MPC、限幅 LQR 和 LQR 从距目标 1 m 和 2 m 处出发的闭环表现，以及 MPC 何时变成 LQR；(6) 队列调节器，以及它在副本上限下的计划。
```python
import math

import numpy as np
import scipy.linalg as sla
import scipy.optimize as sopt
import control as ct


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


def mpc_matrices(Ad, Bd, N):
    """Condensed prediction over N steps: stacked states X = Sx x0 + Su U (x_1..x_N, inputs u_0..u_{N-1})."""
    Ad, Bd = np.atleast_2d(Ad), np.atleast_2d(Bd)
    n, m = Bd.shape
    Sx = np.vstack([np.linalg.matrix_power(Ad, k + 1) for k in range(N)])
    Su = np.zeros((N * n, N * m))
    for i in range(N):
        for j in range(i + 1):
            Su[i * n:(i + 1) * n, j * m:(j + 1) * m] = np.linalg.matrix_power(Ad, i - j) @ Bd
    return Sx, Su


def mpc_control(Ad, Bd, Q, R, N, x0, umin=-math.inf, umax=math.inf, Qf=None):
    """Model predictive control with input bounds: minimise sum_{k=1..N} x_k'Q x_k (Qf at k = N) plus
    sum_{k=0..N-1} u_k'R u_k over U, as a box-constrained quadratic programme solved by L-BFGS-B with its
    exact gradient. Returns the first input and the whole optimal sequence."""
    Ad, Bd = np.atleast_2d(Ad), np.atleast_2d(Bd)
    n, m = Bd.shape
    Sx, Su = mpc_matrices(Ad, Bd, N)
    Qbar = sla.block_diag(*([np.atleast_2d(Q)] * (N - 1) + [np.atleast_2d(Q if Qf is None else Qf)]))
    Rbar = sla.block_diag(*([np.atleast_2d(R)] * N))
    H = Su.T @ Qbar @ Su + Rbar
    f = Su.T @ Qbar @ Sx @ np.asarray(x0, dtype=float)

    def cost(U):
        return U @ H @ U + 2 * f @ U, 2 * (H @ U + f)

    U0 = np.clip(-np.linalg.solve(H, f), umin, umax)
    res = sopt.minimize(cost, U0, jac=True, method="L-BFGS-B", bounds=[(umin, umax)] * (N * m),
                        options={"ftol": 1e-15, "gtol": 1e-12, "maxiter": 10000})
    U = res.x.reshape(N, m)
    return U[0], U


def qp_matrices(Ad, Bd, Q, R, N, Qf=None):
    """The quadratic programme of mpc_control: J(U) = U'HU + 2 x0'F'U + const, so f = F x0."""
    Sx, Su = mpc_matrices(Ad, Bd, N)
    Qbar = sla.block_diag(*([np.atleast_2d(Q)] * (N - 1) + [np.atleast_2d(Q if Qf is None else Qf)]))
    Rbar = sla.block_diag(*([np.atleast_2d(R)] * N))
    return Su.T @ Qbar @ Su + Rbar, Su.T @ Qbar @ Sx


def projected_gradient(H, f, lo, hi, iters=20000):
    """Minimise U'HU + 2f'U over lo <= U <= hi: a gradient step of length 1/(2 lambda_max(H)), then clip."""
    step = 1 / np.linalg.eigvalsh(H).max()
    U = np.clip(-np.linalg.solve(H, f), lo, hi)
    for _ in range(iters):
        U = np.clip(U - step * (H @ U + f), lo, hi)
    return U
```
```python
h = 0.1
Ad, Bd = c2d_zoh([[0, 1], [0, 0]], [[0], [1]], h)
sysd = ct.c2d(ct.ss([[0, 1], [0, 0]], [[0], [1]], [[1, 0]], 0), h, method="zoh")
print("1. The double integrator held over h = 0.1 s: Ad =", Ad.round(4).tolist(), " Bd =", Bd.ravel().round(4).tolist())
print("   python-control's c2d agrees:", np.allclose(sysd.A, Ad, atol=1e-12) and np.allclose(sysd.B, Bd, atol=1e-12))

Q, R, N = np.diag([1.0, 0.1]), np.array([[0.01]]), 20
K, P, E = dlqr(Ad, Bd, Q, R)
Kc, Pc, Ec = ct.dlqr(Ad, Bd, Q, R)
print("2. LQR: K =", K.ravel().round(4).tolist(), " P =", P.round(4).tolist(), " |eigenvalues| =", np.abs(E).round(4).tolist())
print("   python-control's dlqr agrees:", np.allclose(K, Kc, atol=1e-12) and np.allclose(P, Pc, atol=1e-10))

print("3. Unconstrained MPC: u0 = -K_N x0, with K_N the first row of H^-1 F")
print("     N   K_N                |K_N - K|   largest |eigenvalue| of Ad - Bd K_N")
same_recursion, same_terminal = True, True
for n_ in (1, 2, 5, 10, 20, 50):
    H, F = qp_matrices(Ad, Bd, Q, R, n_)
    KN = np.linalg.solve(H, F)[:1]
    gains, _ = riccati_recursion(Ad, Bd, Q, R, n_)
    same_recursion &= np.allclose(gains[0], KN, rtol=0, atol=1e-10)
    Hp, Fp = qp_matrices(Ad, Bd, Q, R, n_, Qf=P)
    same_terminal &= np.allclose(np.linalg.solve(Hp, Fp)[:1], K, rtol=0, atol=1e-10)
    print(f"   {n_:3d}   ({KN[0, 0]:.4f}, {KN[0, 1]:.4f})   {abs(KN - K).max():8.1e}   {np.abs(np.linalg.eigvals(Ad - Bd @ KN)).max():.4f}")
print("   the Riccati recursion from P_N = Q gives the same K_N (to 1e-10):", same_recursion)
print("   with the terminal cost Qf = P, K_N = K for every N (to 1e-10):", same_terminal)

x0 = np.array([2.0, 0.0])
H, F = qp_matrices(Ad, Bd, Q, R, N)
f = F @ x0
_, Ub = mpc_control(Ad, Bd, Q, R, N, x0, -1, 1)
Ub = Ub.ravel()
print("4. The first plan from x0 = (2, 0), |u| <= 1, N = 20; unconstrained, u0 would be", round(float(-np.linalg.solve(H, f)[0]), 3))
groups = []
for v in Ub.round(3):
    if groups and groups[-1][0] == v:
        groups[-1][1] += 1
    else:
        groups.append([v, 1])
print("   plan:", ", ".join(f"{v:g}" + (f" (x{k})" if k > 1 else "") for v, k in groups))
print("   projected gradient in NumPy agrees with L-BFGS-B (to 1e-6):", np.allclose(projected_gradient(H, f, -1, 1), Ub, rtol=0, atol=1e-6))
g = 2 * (H @ Ub + f)
lo, hi = Ub <= -1 + 1e-9, Ub >= 1 - 1e-9
free = ~(lo | hi)
print(f"   KKT: {lo.sum()} inputs at -1, gradient >= {g[lo].min():.3f}; {hi.sum()} at +1, gradient <= {g[hi].max():.3f};"
      f" {free.sum()} inside, |gradient| < 1e-6: {bool(abs(g[free]).max() < 1e-6)}")


def closed_loop(policy, x0, steps=100):
    x, cost, us, xs = np.array(x0, dtype=float), 0.0, [], []
    for _ in range(steps):
        u = policy(x)
        cost += x @ Q @ x + R[0, 0] * u * u
        us.append(u)
        x = Ad @ x + Bd[:, 0] * u
        xs.append(x)
    return np.array(xs), np.array(us), cost


print("5. Closed loop for 10 s (100 steps): the cost counts x'Qx + u'Ru at every step")
print("   start       controller     max |u|   overshoot (m)   cost")
for start in ((1.0, 0.0), (2.0, 0.0)):
    for name, policy in (("MPC", lambda x: mpc_control(Ad, Bd, Q, R, N, x, -1, 1)[0][0]),
                         ("clipped LQR", lambda x: float(np.clip(-K @ x, -1, 1)[0])),
                         ("LQR", lambda x: float((-K @ x)[0]))):
        xs, us, cost = closed_loop(policy, start)
        print(f"   {str(start):11s} {name:12s}  {abs(us).max():7.3f}   {max(0.0, -xs[:, 0].min()):10.4f}   {cost:7.3f}")
for Qf, label in ((None, "Q"), (P, "P")):
    x, rows = x0.copy(), []
    for k in range(100):
        u = mpc_control(Ad, Bd, Q, R, N, x, -1, 1, Qf=Qf)[0][0]
        rows.append((abs(u), abs(u - (-K @ x)[0])))
        x = Ad @ x + Bd[:, 0] * u
    last = max(k for k, (a, _) in enumerate(rows) if a > 1 - 1e-9)
    gap = max(d for _, d in rows[last + 1:])
    print(f"   from (2, 0), terminal cost {label}: |u| = 1 up to step {last}, then |u + Kx| <= "
          + (f"{gap:.1e}" if gap > 1e-10 else "1e-10"))

print("6. The queue as a regulator, h = 1 s: x = q - 20, u = n - lambda/mu, x[k+1] = x[k] - 10 u[k]; Q = 1, R = 100")
Kq, Pq, Eq = dlqr([[1.0]], [[-10.0]], [[1.0]], [[100.0]])
print(f"   P = {Pq[0, 0]:.6f}, K = {Kq[0, 0]:.6f}, closed-loop pole {Eq[0].real:.6f}")
lam = 150.0
u0, U = mpc_control([[1.0]], [[-10.0]], [[1.0]], [[100.0]], N, [0.0], 1 - lam / 10, 12 - lam / 10)
n_plan = U.ravel() + lam / 10
print(f"   150 arrivals/s, 1 <= n <= 12, from q = 20: every planned n is 12: {bool(np.allclose(n_plan, 12))};"
      f" queue after {N} s: {20 + N * (lam - 120):.0f}")
```
```output
1. The double integrator held over h = 0.1 s: Ad = [[1.0, 0.1], [0.0, 1.0]]  Bd = [0.005, 0.1]
   python-control's c2d agrees: True
2. LQR: K = [7.613, 4.5849]  P = [[6.0225, 1.0124], [1.0124, 0.6091]]  |eigenvalues| = [0.7613, 0.7613]
   python-control's dlqr agrees: True
3. Unconstrained MPC: u0 = -K_N x0, with K_N the first row of H^-1 F
     N   K_N                |K_N - K|   largest |eigenvalue| of Ad - Bd K_N
     1   (0.4535, 0.9524)    7.2e+00   0.9524
     2   (1.6066, 1.8466)    6.0e+00   0.9074
     5   (5.5457, 3.7536)    2.1e+00   0.8077
    10   (7.4536, 4.5230)    1.6e-01   0.7648
    20   (7.6122, 4.5847)    7.1e-04   0.7613
    50   (7.6130, 4.5849)    5.4e-11   0.7613
   the Riccati recursion from P_N = Q gives the same K_N (to 1e-10): True
   with the terminal cost Qf = P, K_N = K for every N (to 1e-10): True
4. The first plan from x0 = (2, 0), |u| <= 1, N = 20; unconstrained, u0 would be -15.224
   plan: -1 (x14), -0.564, 0.878, 1 (x3), 0.85
   projected gradient in NumPy agrees with L-BFGS-B (to 1e-6): True
   KKT: 14 inputs at -1, gradient >= 0.040; 3 at +1, gradient <= -0.009; 3 inside, |gradient| < 1e-6: True
5. Closed loop for 10 s (100 steps): the cost counts x'Qx + u'Ru at every step
   start       controller     max |u|   overshoot (m)   cost
   (1.0, 0.0)  MPC             1.000       0.0040     9.016
   (1.0, 0.0)  clipped LQR     1.000       0.0092     9.019
   (1.0, 0.0)  LQR             7.613       0.0045     6.023
   (2.0, 0.0)  MPC             1.000       0.0370    47.527
   (2.0, 0.0)  clipped LQR     1.000       0.3665    49.072
   (2.0, 0.0)  LQR            15.226       0.0091    24.090
   from (2, 0), terminal cost Q: |u| = 1 up to step 26, then |u + Kx| <= 5.8e-05
   from (2, 0), terminal cost P: |u| = 1 up to step 26, then |u + Kx| <= 1e-10
6. The queue as a regulator, h = 1 s: x = q - 20, u = n - lambda/mu, x[k+1] = x[k] - 10 u[k]; Q = 1, R = 100
   P = 1.618034, K = -0.061803, closed-loop pole 0.381966
   150 arrivals/s, 1 <= n <= 12, from q = 20: every planned n is 12: True; queue after 20 s: 620
```
:::

离散化和 LQR 增益都与 python-control 一致。表中增益的变化反映了价值迭代的收敛过程。预测时域短时，增益较小，响应较慢，到 20 步，即 2 s 时，增益与 LQR 增益相差在 $7.1\times10^{-4}$ 以内；终端权重为 $P$ 时，每个时域长度下的增益都是 LQR 增益。有约束计划通过了 KKT 检验，并与投影梯度的结果一致。在闭环中，MPC 和限幅 LQR 均满足限制。在约束起作用时间较长的那次仿真中，MPC 相对限幅 LQR 的优势更大。无约束计划全程满足限制时，终端权重为 $P$ 的 MPC 与 LQR 仅相差舍入误差。需求超过允许的副本总容量时，计划会用满所有副本。即使队列必然增长，输入的可行区间仍然非空。

## 本站相关内容 {#elsewhere}

[计算机科学与人工智能的数学基础，模块 20](../math/module_20_ZH.html#s3) 陈述了用来证明计划最优的 KKT 条件，[该模块关于投影梯度的一节](../math/module_20_ZH.html#s6)像 `projected_gradient` 那样求解了一个完整的二次规划。[强化学习，模块 11](../rl/module_11_ZH.html#mcts) 用树搜索在决策时做规划，[它关于 AlphaZero 的一节](../rl/module_11_ZH.html#alphazero)用学到的价值评估搜索树的叶节点，正如 MPC 用 $x^\top Px$ 评估时域的终点；[该系列的模块 3](../rl/module_03_ZH.html#iteration) 运行的价值迭代，其收敛过程正是 $K_N$ 那张表所显示的。[线性代数，模块 10](../linear-algebra/module_10_ZH.html#forms) 解释了为什么正定的 $H$ 使代价成为只有一个底的碗。在本系列中，[模块 4](module_04_ZH.html) 以积分饱和的形式遇到了饱和，[模块 7](module_07_ZH.html) 推导了零阶保持，[模块 9](module_09_ZH.html) 推导了里卡蒂递推和黄金比例调节器，[模块 12](module_12_ZH.html) 让 MPC 掌管一个副本启动需要 30 s 的自动扩缩器。

## 练习 {#exercises}

:::: exercise 只有一步的时域 {#ex-11-1} ★
证明一步 MPC 的增益为 $K_1=(B^\top QB+R)^{-1}B^\top QA$，对双积分器算出它，并判断闭环是否稳定。它最慢的模态衰减到原来的 $e$ 分之一需要多长时间？与 LQR 相比如何？
::: solution
$N=1$ 时，代价为 $x_1^\top Qx_1+u_0^\top Ru_0$，其中 $x_1=Ax_0+Bu_0$。它关于 $u_0$ 的梯度为 $2B^\top Q(Ax_0+Bu_0)+2Ru_0$，在 $u_0=-(B^\top QB+R)^{-1}B^\top QAx_0$ 处为零。这里 $B^\top QB+R=0.005^2+0.1\times0.1^2+0.01=0.011025$，$B^\top QA=(0.005,\ 0.0105)$，所以 $K_1=(200/441,\ 20/21)=(0.4535,\ 0.9524)$，即代码示例表格的第一行。闭环矩阵 $A-BK_1$ 的行列式为 $400/441$，特征值为复数，所以两个特征值的模都是 $\sqrt{400/441}=20/21=0.9524<1$：稳定。包络线衰减到 $e$ 分之一需要 $-h/\ln(20/21)=2.05$ s，而 LQR 只需 $-h/\ln0.7613=0.367$ s，快五倍以上。一步计划只看到下一个状态，在 0.1 s 内，加速度使速度改变 $0.1u$，却只使位置多改变 $0.005u$，所以它主要是给速度加阻尼，让位置慢慢漂回来。
```check
Bt_ = Bd_.T
den1_ = (Bt_*Q_*Bd_ + R_)[0, 0]
same(den1_, Rational(11025, 1000000))
same(Bt_*Q_*Ad_, Matrix([[Rational(5, 1000), Rational(105, 10000)]]))
K1_ = (Bt_*Q_*Ad_)/den1_
same(K1_, Matrix([[Rational(200, 441), Rational(20, 21)]]))
rounds(K1_[0], "0.4535")
rounds(K1_[1], "0.9524")
Acl1_ = Ad_ - Bd_*K1_
same(Acl1_.det(), Rational(400, 441))
ev1_ = list(Acl1_.eigenvals().keys())
holds(all(im(e_) != 0 for e_ in ev1_))
same([simplify(Abs(e_)) for e_ in ev1_], [Rational(20, 21), Rational(20, 21)])
rounds(-Rational(1, 10)/log(Rational(20, 21)), "2.05")
rounds(-Rational(1, 10)/log(Float("0.761295797")), "0.367")
holds(-Rational(1, 10)/log(Rational(20, 21)) > 5*(-Rational(1, 10)/log(Float("0.761295797"))))
```
:::
::::

:::: exercise MPC 何时从第一步起就是 LQR {#ex-11-2} ★★
小车从位置 $p_0$ 处静止出发。在 $|u|\le1$ 下，$|p_0|$ 不超过多少时，终端权重为 $P$ 的 MPC 从第一步起就精确地施加 LQR 的输入？为什么 $Q_f=Q$、$N=20$ 时不是这样？沿从 $(1,0)$ 出发的 LQR 轨迹，输入依次为 $-7.613$、$-3.833$、$-1.350$，此后输入的最大绝对值约为 1.632。
::: solution
$Q_f=P$ 时，无约束计划就是 LQR 轨迹本身，因为在计划的每一步都有 $K_N=K$。如果轨迹上的每个输入都满足 $|u_k|\le1$，这个计划就位于盒内，而所有计划中的极小点若位于盒内，它也是盒内的极小点：约束什么也没改变。LQR 是线性的，所以从 $(p_0,0)$ 出发，每个输入都与 $p_0$ 成比例，绝对值最大的是第一个，$7.613|p_0|$。记 $K=(k_p,k_v)$，计划可行当且仅当 $|k_p p_0|\le1$，即 $|p_0|\le1/|k_p|\approx0.1314$ m；这时 MPC 在第一步及以后的每一步都施加 $-Kx$。$Q_f=Q$ 时，无约束计划的第一个输入是 $-K_{20}x_0$，而 $K_{20}=(7.6122,\ 4.5847)$ 与 $K$ 相差 $7.1\times10^{-4}$，所以即便约束未起作用，初始位置非零时第一个输入通常也会不同。饱和时两者可能相同。
```check
import numpy as np_
import scipy.linalg as sla_
A_np_ = np_.array([[1, 0.1], [0, 1.0]])
B_np_ = np_.array([[0.005], [0.1]])
P_np_ = sla_.solve_discrete_are(A_np_, B_np_, np_.diag([1, 0.1]), np_.array([[0.01]]))
K_np_ = np_.linalg.solve(0.01 + B_np_.T @ P_np_ @ B_np_, B_np_.T @ P_np_ @ A_np_)
xs_ = np_.array([1.0, 0.0])
us_ = []
for _ in range(300):
    us_.append(float((-K_np_ @ xs_)[0]))
    xs_ = (A_np_ - B_np_ @ K_np_) @ xs_
rounds(us_[0], "-7.613")
rounds(us_[1], "-3.833")
rounds(us_[2], "-1.350")
rounds(max(abs(v_) for v_ in us_[3:]), "1.632")
holds(max(abs(v_) for v_ in us_[1:]) < abs(us_[0]))
rounds(1/abs(us_[0]), "0.1314")
rounds(K_np_[0, 0], "7.6130")
rounds(K_np_[0, 1], "4.5849")
```
:::
::::

:::: exercise 为什么终端代价使任何时域都精确 {#ex-11-3} ★★★
用模块 9 的里卡蒂递推 $K_k=(R+B^\top P_{k+1}B)^{-1}B^\top P_{k+1}A$ 和 $P_k=Q+A^\top P_{k+1}(A-BK_k)$ 证明：如果 $Q_f=P$，即 DARE 的解，那么对每个 $N$，$N$ 步问题的第一个增益都是 LQR 增益 $K$。然后解释为什么若无约束计划在当前时域内满足限制，有约束 MPC 在这一步就会施加 $-Kx$。仅凭这个条件能保证下一步仍一致吗？对双积分器验证 DARE 的不动点。
::: solution
从 $P_N=Q_f=P$ 开始递推。第一步给出 $K_{N-1}=(R+B^\top PB)^{-1}B^\top PA$，按定义它就是 LQR 增益 $K$；以及 $P_{N-1}=Q+A^\top P(A-BK)$。模块 9 形式的 DARE 表明，它又等于 $P$。所以 $P_{N-1}=P$，由归纳法，对每个 $k$ 都有 $P_k=P$ 和 $K_k=K$：无论 $N$ 是多少，$N$ 步问题的增益全都是 $K$，第一个增益也不例外。换句话说，$x_N^\top Px_N$ 恰好是时域之后各步的最优代价，所以带这个终端代价的 $N$ 步问题就是无限时域问题。

有约束时，记 $U^\circ$ 为无约束计划，即从当前状态出发的 LQR 轨迹。如果 $U^\circ$ 满足盒约束，它在所有计划中使 $J$ 最小，又位于盒内，所以它也在盒内使 $J$ 最小：MPC 施加它的第一个输入 $-Kx$。下一个时域会增加一个新输入，它的可行性仍需检查。例如，对双积分器取 $N=1$、$|u|\le1$、$K=(k_p,k_v)$ 和 $x_0=(-2k_v/k_p,2)$。此时 LQR 输入为零，但小车在一步内移动了 0.2 m。下一步的 LQR 输入是 $-0.2k_p\approx-1.523$，已经越界。若模型精确且**整个未来**的 LQR 轨迹都满足约束，才可由此推出以后每一步都一致。在 2 m 的仿真中，从第 27 步起误差在 $10^{-10}$ 以内是数值实验的结果。检验确认，对双积分器，$P=Q+A^\top P(A-BK)$ 在 $10^{-12}$ 以内成立，且 $Q_f=P$ 时的一步增益就是 $K$。
```check
Pfix_ = np_.diag([1, 0.1]) + A_np_.T @ P_np_ @ (A_np_ - B_np_ @ K_np_)
k_pos_, k_vel_ = K_np_.ravel()
xc_ = np_.array([-2 * k_vel_ / k_pos_, 2.0])
holds(abs((K_np_ @ xc_).item()) < 1e-12)
rounds((-K_np_ @ A_np_ @ xc_).item(), "-1.523")
holds(float(np_.abs(Pfix_ - P_np_).max()) < 1e-12)
K1P_ = np_.linalg.solve(0.01 + B_np_.T @ P_np_ @ B_np_, B_np_.T @ P_np_ @ A_np_)
holds(float(np_.abs(K1P_ - K_np_).max()) < 1e-12)
rounds(P_np_[0, 0], "6.0225")
rounds(4*P_np_[0, 0], "24.090")
```
:::
::::

## 自测 {#quiz}

```quiz
? 在每个采样时刻，模型预测控制器施加的是什么？
- [ ] 整个最优输入序列，每个采样施加一个，直到用完
- [x] 最优计划的第一个输入，然后重新测量、重新规划
- [ ] 计划中各输入的平均值
> 计划在每个采样时刻都根据测得的状态重新计算；正是这种反复的测量构成了反馈。

? 没有活跃约束、以 DARE 的解 $P$ 作为终端权重时，一步 MPC 的增益是什么？
- [ ] 一个较弱的增益，随时域增长趋近 LQR 增益
- [x] 恰好是 LQR 增益
- [ ] 零，因为一步太短，无法规划
> 从不动点出发的里卡蒂递推停留在那里，所以计划的每个增益都是 $K$。取 $Q_f=Q$ 时，$K_1$ 弱得多：$(0.4535,\ 0.9524)$，而 LQR 增益为 $(7.6130,\ 4.5849)$。

? 对 MPC 来说，为什么副本数上限是比队列长度上限更安全的约束？
- [x] 控制器可以在允许范围内选择副本数，但突增的流量可能使预测时域内的队列硬约束无法满足
- [ ] 队列上限会使代价非凸
- [ ] L-BFGS-B 无法处理多于一个约束
> 在每秒 150 个请求、12 个副本时，无论计划如何，队列在第三步都会超过 100；状态约束通常被软化为惩罚项。
```
