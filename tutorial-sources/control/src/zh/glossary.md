---
title: 术语表
lead: 查阅各课中使用的术语。
---

## 反馈与模型 {#part1}

| 术语 | 含义 |
|---|---|
| 反馈（feedback） | 根据对输出的测量来行动，而不只是根据计划和模型。 |
| 被控对象（plant） | 被控制的系统，输入为 $u$，输出为 $y$。 |
| 参考值（reference） | 想要的输出 $r$；也叫设定值（setpoint）。 |
| 误差（error） | 参考值减去测得的输出，$e=r-y$。 |
| 扰动（disturbance） | 作用在被控对象上、不由控制器选择的输入 $d$：坡道、闷热的房间、一阵突发的请求。 |
| 开环（open loop） | 只根据参考值和模型计算控制量，不测量输出。 |
| 闭环（closed loop） | 测量输出并根据误差行动的控制。 |
| 方框图（block diagram） | 回路的图示：方框表示系统，箭头表示信号，圆圈把信号相加并标出正负号。 |
| 前馈（feedforward） | 根据参考值或测得的扰动，借助模型直接算出的控制量，例如 $r/P$。 |
| 回路增益（loop gain） | $L=PC$，一个变化沿回路走一圈时所乘的因子。 |
| 灵敏度函数（sensitivity） | $S=1/(1+L)$，输出端扰动所乘的因子，也把被控对象的微小相对变化映射为 $T$ 的相对变化。 |
| 补灵敏度函数（complementary sensitivity） | $T=L/(1+L)$，无额外前馈时闭环从参考值到输出的增益。加性传感器噪声通过 $-T$ 传到输出。 |
| 采样周期（sampling period） | 数字控制器测量和动作的时间间隔 $h$。 |
| 零阶保持（zero-order hold） | 在两次采样之间保持输入不变，数字控制器就是这样做的。 |
| 状态（state） | 这样一组数：有了它们，再加上从现在起的输入，系统的未来就确定了。 |
| 状态空间形式（state-space form） | $\dot x=Ax+Bu$，$y=Cx+Du$：把线性模型写成关于状态向量的一阶方程组。 |
| 差分方程（difference equation） | 规则 $x_{k+1}=g(x_k,u_k)$，每次把模型推进一个采样周期。 |
| 时间常数（time constant） | $\tau\dot x=-x+Ku$ 中的 $\tau$：完成变化量 63.2% 所需的时间。 |
| 稳态增益（steady-state gain） | 恒定输入每变化一个单位、稳定下来之后输出的变化量：$K$，或 $-CA^{-1}B+D$。 |
| 积分器（integrator） | 输出是输入累加的系统，例如非空队列 $\dot q=\lambda-\mu n$；除非输入为零，否则它没有稳态。 |
| 模态（mode） | 沿 $A$ 的特征向量 $v$ 的自由响应 $e^{\lambda t}v$；特征值 $\lambda$ 的实部为负时它衰减。 |
| 刚性（stiff） | 用来形容各模态速度相差悬殊的模型，这时欧拉方法所需的步长远短于它所跟踪的响应。 |
| 工作点（operating point） | 模型在其附近线性化的一组状态和输入 $(x_0,u_0)$；若 $f(x_0,u_0)=0$，它就是平衡点。 |
| 线性化（linearisation） | 在工作点附近，用保留至一阶的泰勒展开近似非线性模型。 |
| 固有角频率（natural frequency） | $\ddot y+2\zeta\omega_n\dot y+\omega_n^2y=\omega_n^2u$ 中的 $\omega_n$；它决定二阶响应的时间尺度。 |
| 阻尼比（damping ratio） | 同一方程中的 $\zeta$；对无零点的标准二阶系统，阶跃超调量只由它决定，$\zeta\ge1$ 表示不振荡。 |
| 超调量（overshoot） | 阶跃响应的峰值超出终值多少，表示为终值的分数或百分比。 |
| 上升时间与调节时间（rise time, settling time） | 从终值的 10% 到 90% 所用的时间，以及响应进入终值上下 2% 的误差带并从此不再离开所需的时间。 |
| 复数（complex number） | $z=a+jb$，$j^2=-1$：实部为 $a$，虚部为 $b$。控制领域写 $j$，数学中写 $i$。 |
| 模与辐角（modulus, argument） | $\lvert z\rvert=\sqrt{a^2+b^2}$，以及从正实轴量起的角度 $\angle z$，于是 $z=\lvert z\rvert e^{j\angle z}$。 |
| 欧拉公式（Euler's formula） | $e^{j\theta}=\cos\theta+j\sin\theta$。 |
| s 平面（s-plane） | 拉普拉斯变量 $s$ 的复平面，极点画在这里：左半平面的模态衰减，右半平面的模态增长。 |
| 拉普拉斯变换（Laplace transform） | $F(s)=\int_0^\infty f(t)e^{-st}\,dt$，它把从静止开始的线性微分方程变成代数运算。 |
| 传递函数（transfer function） | 所有初始条件为零时，输出的变换除以输入的变换：$G(s)=Y(s)/U(s)$。 |
| 极点（pole） | 最简传递函数分母的根。单极点 $p$ 对应指数模态 $e^{pt}$，重极点还会产生带时间多项式因子的项，如 $te^{pt}$。 |
| 零点（zero） | 最简传递函数分子的根；它改变各模态的权重，而不改变模态本身。 |
| 稳定（stable） | 所有极点都在开左半平面：每个模态都衰减，有界输入产生有界输出。 |
| 临界稳定（marginally stable） | 右半平面没有极点，虚轴上有极点且每个都是单极点，于是它们的模态既不增长也不衰减；虚轴上的重极点使系统不稳定。 |
| 直流增益（DC gain） | $G(0)$，稳定系统在单位恒定输入下的稳态输出；即模块 2 的稳态增益。 |
| 终值定理（final-value theorem） | $\lim_{t\to\infty}y(t)=\lim_{s\to0}sY(s)$，对严格真有理函数 $Y(s)$，当且仅当 $sY(s)$ 的每个极点都有负实部时成立。 |
| 闭环极点（closed-loop poles） | 在单位负反馈下，若 $L=n/d$ 已约为最简形式，闭环极点就是 $d+n$ 的根。判断内部稳定性时还要检查是否有隐藏的不稳定模态。 |
| 劳斯表（Routh array） | 由多项式的系数构造的表；当第一列中没有零时，这一列的符号变化次数等于右半平面根的个数。 |
| PID 控制器（PID controller） | 输出为 $k_pe+k_i\int e\,dt+k_d\,de/dt$ 的控制器，微分常常对 $-y$ 而不是对 $e$ 求取。 |
| 比例、积分和微分作用（proportional, integral and derivative action） | 三个项：分别作用于当前误差、过去误差的累积值，以及误差的变化率。 |
| 标准形式（standard form） | $K\big(1+1/(T_is)+T_ds\big)$，其中 $T_i$ 为积分时间，$T_d$ 为微分时间，整定规则使用这种形式。 |
| 系统型别（system type） | 开环传递函数 $L$ 中积分器的个数，即 $s=0$ 处的极点数。 |
| 稳态误差（steady-state error） | 回路进入稳态后剩下的误差，用终值定理由 $E=S\,R$ 读出。 |
| 增量形式（incremental form） | 把 PI 控制器写成每个采样的变化量，$n_k=n_{k-1}+k_p(e_k-e_{k-1})+k_ihe_k$，就像自动扩缩器调整副本数那样。 |
| 积分饱和（integral windup） | 执行器饱和期间积分不断增长，可能引起超调。 |
| 设定值加权（setpoint weighting） | 比例项作用于 $\beta r-y$ 而不是 $r-y$；取 $\beta=0$ 可以去掉 PI 控制器给 $T$ 加上的零点，从而去掉参考值阶跃时额外的超调，而不改变对扰动的响应。 |
| 钳位（clamping） | 一种抗积分饱和方法：当输出朝误差推动的方向饱和时冻结积分；也叫条件积分。 |
| 微分冲击（derivative kick） | 参考值阶跃时，误差的微分在输出中造成的尖峰。 |
| 微分滤波器（derivative filter） | 加在微分上的一阶低通滤波器 $k_ds/(T_fs+1)$，它把微分在高频处的增益限制在 $k_d/T_f$。 |
| 临界增益与临界周期（ultimate gain and period） | $K_u$ 和 $T_u$：使回路持续等幅振荡的比例增益，以及这种振荡的周期。 |
| 四分之一幅值衰减（quarter-amplitude decay） | Ziegler 和 Nichols 的目标：响应的每个峰值是一个周期前那个峰值的四分之一。 |
| SIMC 规则（SIMC rules） | Skogestad（2003）的整定规则，基于带时滞的一阶模型，只有一个调节旋钮，即闭环时间常数 $\tau_c$。 |
| 半规则（half rule） | Skogestad 的模型降阶方法：第二大时间常数的一半并入 $\tau_1$，另一半并入时滞，更小的时间常数全部并入时滞。 |

## 分析与设计 {#part2}

| 术语 | 含义 |
|---|---|
| 频率响应（frequency response） | $G(j\omega)$，传递函数在虚轴上的值：稳定系统施加给频率为 $\omega$ 的正弦信号的增益和相位。 |
| （频率响应的）增益（gain） | $\lvert G(j\omega)\rvert$，正弦信号的幅值所乘的因子。 |
| （频率响应的）相位（phase） | $\arg G(j\omega)$，正弦信号被平移的角度；为负表示滞后。 |
| 伯德图（Bode plot） | 以分贝表示的增益和以度表示的相位，横轴都是对数刻度的频率。 |
| 分贝（decibel） | 增益的 $20\log_{10}$：10 倍是 20 dB，2 倍是 6.02 dB，$1/\sqrt2$ 是 $-3.01$ dB。 |
| 转折频率（corner frequency） | 实极点或实零点 $1+s/p$ 的频率 $p$，它的两条渐近线在此相交。 |
| 渐近线（asymptotes） | 构成伯德草图的直线：对单个一阶因子，幅频渐近线在转折频率以下是水平的，以上的斜率对极点为每十倍频程 −20 dB，对零点为每十倍频程 +20 dB。 |
| 谐振峰值（resonant peak） | 阻尼小的系统的最大增益，高于它在零频率处的值：对 $\zeta=0.3$、$\omega_n=2$ rad/s，在 1.811 rad/s 处为 1.747。 |
| 带宽（bandwidth） | 系统增益降到零频率处数值的 $1/\sqrt2$（低 3.01 dB）时的频率；python-control 的 `bandwidth` 用的是恰好 3 dB。 |
| 冲激响应（impulse response） | 当 $D=0$ 时，$g(t)=Ce^{At}B$，从静止开始、在 $t=0$ 受到单位冲激后的输出。 |
| 卷积（convolution） | $(g*u)(t)=\int_0^tg(t-\sigma)u(\sigma)\,d\sigma$，线性时不变系统从静止开始的输出。 |
| 系统的特征函数（eigenfunction of a system） | 经过系统后只被乘以一个数的输入。在正弦稳态下，$e^{j\omega t}$ 被乘以 $G(j\omega)$。 |
| 辐角原理（argument principle） | $s$ 沿避开有理函数 $f$ 的零点和极点的简单闭合曲线顺时针走一圈时，$f(s)$ 绕原点顺时针转的圈数等于 $f$ 在曲线内部的零点数减去极点数，计重数。 |
| 奈奎斯特围线（Nyquist contour） | 沿虚轴向上，再沿一个大半圆经右半平面返回：一条包围右半平面的顺时针曲线。 |
| 奈奎斯特图（Nyquist plot） | 复平面上的曲线 $L(j\omega)$；通常只画 $\omega>0$ 的部分，负频率部分是它的镜像。 |
| 奈奎斯特判据（Nyquist criterion） | $Z=N+P$：右半平面内的闭环极点数，等于顺时针包围 −1 的次数加上开环在右半平面的极点数。 |
| 增益裕度（gain margin） | 达到稳定边界的增益倍数，可能小于 1，即相位为 −180° 处的 $1/\lvert L\rvert$。 |
| 相位裕度（phase margin） | 回路还能承受的额外相位滞后，即 $\lvert L\rvert=1$ 处的 $180°+\arg L$。 |
| 相位穿越频率（phase crossover frequency） | $\omega_{pc}$，即 $\arg L=-180°$ 处；python-control 的 `margin` 把它称为 `wcg`。 |
| 增益穿越频率（gain crossover frequency） | $\omega_{gc}$，即 $\lvert L\rvert=1$ 处；python-control 的 `margin` 把它称为 `wcp`。 |
| 时滞裕度（delay margin） | 稳定回路首次失稳时的时滞。若只有一个增益穿越频率，则为$\varphi_m/\omega_{gc}$，其中 $\varphi_m$ 以弧度计。 |
| 灵敏度函数（sensitivity function） | $S=1/(1+L)$，反馈使输出端扰动和被控对象相对误差改变的倍数。 |
| 补灵敏度函数（complementary sensitivity function） | $T=L/(1+L)$，参考值到输出的增益。传感器噪声到输出的增益为 $-T$。鲁棒性的一个充分条件见模块 6。 |
| 灵敏度峰值（peak sensitivity） | $M_s=\max_\omega\lvert S(j\omega)\rvert$，奈奎斯特图到 −1 的最短距离的倒数；python-control 的 `sm` 是 $1/M_s$。 |
| 相对阶（relative degree） | 传递函数的极点数减去零点数。 |
| 水床效应（waterbed effect） | 有理回路在闭环稳定且相对阶至少为 2 时，在一个频带上把 $\lvert S\rvert$ 压到 1 以下，就会在另一个频带上把它抬到 1 以上。 |
| 时滞（time delay） | $e^{-s\tau}$：不改变增益，相位为 $-\omega\tau$ 弧度。 |
| Padé 近似（Padé approximation） | 一个多项式之比，它与 $e^{-s\tau}$ 的泰勒级数在前 $2n+1$ 项上一致（`ct.pade(tau, n)`）；是一种近似，在低频处很准。 |
| $z$ 变换（$z$-transform） | 序列的 $X(z)=\sum_{k\ge0}x_kz^{-k}$；序列向前移一步，变换就乘以 $z$，再减去一个与初始值有关的项。 |
| 离散传递函数（discrete transfer function） | $H(z)=C(zI-A_d)^{-1}B_d+D$，从静止开始时输出的 $z$ 变换除以输入的 $z$ 变换。 |
| 单位圆（unit circle） | $\lvert z\rvert=1$，虚轴在 $z=e^{sh}$ 下的像；位于圆内的离散极点给出衰减的模态。 |
| 谱半径（spectral radius） | 矩阵特征值模的最大值；当它小于 1 时，回路 $x_{k+1}=Mx_k$ 稳定。 |
| 双线性（Tustin）变换（bilinear (Tustin) map） | 代换 $s=\tfrac2h\tfrac{z-1}{z+1}$，即梯形积分；它让稳定的设计保持稳定，并且除了 $A$ 和 $B$ 之外还改变 $C$ 和 $D$。 |
| 预畸变（prewarping） | 调整连续时间设计，使双线性变换弯曲的频率轴恰好把选定的一个频率对准。 |
| 奈奎斯特频率（Nyquist frequency） | $\pi/h$，采样频率 $2\pi/h$ 的一半；当信号的所有频率都严格低于它时，采样可避免混叠。 |
| 混叠分量（alias） | 高于奈奎斯特频率、在采样值中表现为较慢分量的分量，就像每 15 s 读一次的 20 s 突发看起来是 60 s 的波。 |
| 无差拍（deadbeat） | 在有限个采样内到达目标：所有离散极点都在 $z=0$。在负载恒定、指标实时且与副本数成反比、副本数可连续调节、没有限幅和容差带时，理想比值规则具有这一性质。 |
| 死区（dead zone） | 一个误差范围，在其中控制器什么也不做；即 Kubernetes 对指标与目标之比设置的 ±0.1 容差。 |
| 速率限制（rate limit） | 对控制器输出变化快慢的限制。本教程的仿真平台在每次扩容时将副本数的上限设为 $\max(2\times\text{当前副本数},4)$。 |
| 稳定窗口（stabilisation window） | Kubernetes 的缩容规则：副本数只能降到过去 300 s 内最大的推荐值；这个滑动最大值推迟了减少，但不限制减少的幅度。 |
| 状态反馈（state feedback） | 使用整个状态的控制律 $u=-Kx$；闭环为 $\dot x=(A-BK)x$。 |
| 可控（controllable） | 输入能在有限时间内把状态从任意一点带到任意另一点；$\operatorname{rank}W_c=n$。 |
| 可控性矩阵（controllability matrix） | $W_c=\begin{bmatrix}B&AB&\cdots&A^{n-1}B\end{bmatrix}$，它的列张成从零状态出发的可达子空间。 |
| 可控性格拉姆矩阵（controllability Gramian） | 稳定系统的 $W=\int_0^\infty e^{At}BB^{\mathsf T}e^{A^{\mathsf T}t}dt$。若系统可控，从静止到达 $x$ 所需的最小输入能量随时域的增长趋于 $x^{\mathsf T}W^{-1}x$。 |
| 可观测（observable） | 根据有限时间内的输出和已知的输入，可以推算出初始状态；$\operatorname{rank}W_o=n$。 |
| 可观测性矩阵（observability matrix） | $W_o$，由行 $C,CA,\dots,CA^{n-1}$ 堆叠而成，它把状态映射为零输入下的输出及其各阶导数。 |
| 对偶性（duality） | $(A,C)$ 的可观测性就是 $(A^{\mathsf T},C^{\mathsf T})$ 的可控性，所以观测器增益可以像状态反馈增益那样设计。 |
| 极点配置（pole placement） | 选择 $K$，使 $A-BK$ 具有你指定的特征值；当且仅当系统可控时，对每种选择都能做到。 |
| Ackermann 公式（Ackermann's formula） | $K=\begin{bmatrix}0&\cdots&0&1\end{bmatrix}W_c^{-1}\varphi(A)$，单输入时唯一的极点配置增益。 |
| `place` | python-control 的极点配置，即 SciPy 采用 Tits 和 Yang（1996）方法的 `place_poles`；能处理多输入，拒绝重复次数超过 $\operatorname{rank}B$ 的极点。 |
| 观测器（observer） | 模型的一个副本，由输入驱动并由 $L(y-C\hat x)$ 校正，它的状态 $\hat x$ 估计被控对象的状态。 |
| 估计误差（estimation error） | $e=x-\hat x$；对观测器，无论输入如何，它都满足 $\dot e=(A-LC)e$。 |
| 分离原理（separation principle） | 取 $u=-K\hat x$ 时，闭环极点由 $A-BK$ 的极点和 $A-LC$ 的极点共同组成，所以两个增益可以分开设计。 |

## 最优控制、估计与约束 {#part3}

| 术语 | 含义 |
|---|---|
| 线性二次型调节器（linear quadratic regulator，LQR） | 对线性被控对象，使状态和输入的二次代价最小的状态反馈 $u=-Kx$；$K$ 来自里卡蒂方程。 |
| 剩余代价（cost-to-go） | 从给定状态出发，剩余各步的最小代价；对 LQR 是二次型 $x^\top P_kx$。 |
| 里卡蒂递推（Riccati recursion） | 动态规划为 LQR 给出的向后更新 $P_k=Q+A^\top P_{k+1}(A-BK_k)$：价值为二次型的价值迭代。 |
| 离散代数里卡蒂方程（DARE） | 里卡蒂递推的不动点，它的解给出无限时域离散 LQR 的增益。 |
| 连续代数里卡蒂方程（CARE） | $A^\top P+PA-PBR^{-1}B^\top P+Q=0$，它的解给出连续 LQR 增益 $K=R^{-1}B^\top P$。 |
| 可镇定（stabilisable） | $A$ 的每个不衰减的模态都能被输入改变；要有能镇定系统的 LQR 增益，这是必需的。 |
| 可检测（detectable） | $A$ 的每个不衰减的模态都会在输出中显现，对 LQR 来说是在代价 $x^\top Qx$ 中显现；这是里卡蒂递推收敛的常用假设。 |
| Bryson 法则（Bryson's rule） | 一条经验规则：按每个变量可容忍的最大值缩放它的权重，$Q_{ii}=1/x_{i,\max}^2$，$R_{jj}=1/u_{j,\max}^2$。 |
| 李雅普诺夫函数（Lyapunov function） | 状态的一个函数，在平衡点为零，在其他地方为正，并且沿轨迹从不增大；当 $P$ 正定时，LQR 的剩余代价具有这些性质。 |
| 在被控对象输入端断开的回路（loop broken at the plant input） | 从控制信号进入被控对象的地方看到的回路，对状态反馈为 $L(s)=K(sI-A)^{-1}B$；LQR 的裕度保证就是在这里陈述的。 |
| 回差等式（return difference equality） | 连续时间单输入 LQR 的 $\lvert1+L(j\omega)\rvert^2=1+\lVert Q^{1/2}(j\omega I-A)^{-1}B\rVert^2/R$（Kalman，1964），它使奈奎斯特曲线不进入以 $-1$ 为圆心的单位圆盘。 |
| 名义控制（nominal control） | 用数据拟合模型（对 LQR 用最小二乘），再把拟合出的模型当作真实模型来设计；也称确定性等价。 |
| 纯随机搜索（pure random search） | 一种无导数方法：沿随机方向扰动策略的参数，再按测得的代价差迈步（Recht，2018，第 3.3.3 节）。 |
| 先验与后验（prior and posterior） | 测量之前和之后对状态的信念；对卡尔曼滤波器，是均值为 $\hat x^-$、$\hat x^+$，协方差为 $P^-$、$P^+$ 的高斯分布。 |
| 卡尔曼滤波器（Kalman filter） | 交替进行模型预测和逐次测量校正的估计器，对带高斯噪声的线性模型是最优的。 |
| 新息（innovation） | $y-C\hat x^-$，实测值与预测测量值之差；它的协方差为 $S=CP^-C^\top+R$。 |
| 滤波增益（filter gain） | $K=P^-C^\top S^{-1}$，把新息映射为状态校正量的矩阵：$\hat x^+=\hat x^-+K(y-C\hat x^-)$。 |
| 预测增益（predictor gain） | $L=AK$，把滤波器写成关于预测值的单一递推时的增益；python-control 的 `dlqe` 返回的就是它。 |
| Joseph 形式（Joseph form） | 把后验协方差写成 $(I-KC)P^-(I-KC)^\top+KRK^\top$；对最优增益它等于 $(I-KC)P^-$，并能减小舍入误差破坏对称性和半正定性的风险。 |
| 卡尔曼–LQR 对偶性（Kalman–LQR duality） | 滤波器的里卡蒂方程就是调节器的里卡蒂方程，只是以 $A^\top$ 代替 $A$、以 $C^\top$ 代替 $B$，并且在时间上向前而不是向后运行。 |
| 随机游走（random walk） | 每一步都按独立噪声变化的状态，$x_{k+1}=x_k+w_k$：漂移量的模型，例如到达率。 |
| 指数平滑（exponential smoothing） | 权重固定的 $\hat x\leftarrow\hat x+K(y-\hat x)$；随机游走的稳态卡尔曼滤波器。 |
| Kalman–Bucy 滤波器（Kalman–Bucy filter） | 连续时间的卡尔曼滤波器，增益为 $L=PC^\top R^{-1}$，$P$ 来自连续里卡蒂方程。 |
| 线性二次型高斯控制（linear quadratic Gaussian control，LQG） | 把 LQR 的增益作用于卡尔曼滤波器的估计值，$u=-K\hat x$。 |
| 确定性等价（certainty equivalence） | 对无约束线性被控对象、与控制无关的高斯噪声和二次代价，最好的输出反馈控制器就是把全状态最优增益作用于最好的估计值。 |
| 模型预测控制（model predictive control，MPC） | 在每个采样时刻，规划在约束下使代价最小的接下来 $N$ 个输入，执行第一个，再从测得的状态重新规划。 |
| 滚动时域（receding horizon） | 计划的时域总是延伸到当前时刻之后的 $N$ 步；MPC 的另一个名字是滚动时域控制。 |
| 预测时域（prediction horizon） | 计划覆盖的步数 $N$；对双积分器，为 20 个 0.1 s 的步。 |
| 压缩形式（condensed form） | 消去了预测状态、只剩输入作为未知量的 MPC 问题。 |
| 二次规划（quadratic programme，QP） | 在线性约束下最小化一个二次函数。这里的例子使用凸代价。 |
| 盒约束（box constraint） | 对每个变量分别设定的下界和上界，例如 $\lvert u\rvert\le1$ 或 $1\le n\le30$ 个副本。 |
| 活跃约束（active constraint） | 在解处以等式成立的约束，例如处于限值的输入。 |
| KKT 条件（KKT conditions） | 约束问题的最优性条件；对上下界不同的盒约束，梯度分量在内部为零，在下界处非负，在上界处非正。 |
| 终端代价（terminal cost） | 对最后一个预测状态计入的代价 $x_N^\top Q_f x_N$，用来近似时域之后的代价；对无约束 LQR，取 $Q_f=P$ 就得到精确的剩余代价。 |
| 限幅 LQR（clipped LQR） | $u=\operatorname{clip}(-Kx)$：事后对输出限幅的 LQR，没有为限制做规划。 |
| 软约束（soft constraint） | 允许违反但在目标函数中惩罚违反量的约束。其余硬约束可行时，软约束不会导致 QP 无解。 |
| 投影梯度（projected gradient） | 先沿负梯度方向走一步，再投影回可行集；对盒约束，就是把每个变量截断到界限之内。 |
| L-BFGS-B | SciPy 中带界限的有限内存拟牛顿法；`loops.mpc_control` 配合精确梯度使用它。 |
| 阶跃试验（step test） | 阶跃式改变一个输入、根据响应辨识模型的实验；这里是在持续的积压下每分钟增加一个副本。 |
| 纯时滞（dead time） | 输入与它的第一个效果之间的纯延迟；对测试平台，是从请求副本到它处理第一个请求之间的 31 s。 |
| 冷启动（cold start） | 新副本变为就绪所需的时间：调度、拉取镜像、启动和就绪检查；在综合项目中为 30 s。 |
| 指标延迟（metric delay） | 控制器所依据的测量值已经过去了多久；在综合项目中为 10 s。 |
| 回路时滞（loop delay） | 回路一周的全部时滞，这里是 41 个采样，在连续时间中相当于 $\tau=40.5$ s。 |
| 扰动前馈（disturbance feedforward） | 根据测得的扰动计算的控制项，这里是滤波后到达率对应的 $\hat\lambda/\mu$ 个副本；它不改变回路的裕度。 |
| 来回抖动（flapping） | 副本数随测量噪声来回变化；以原始到达数作前馈时，20 分钟内变化 504 次。 |
| 余量（headroom） | 在负载之外保留的容量，就像 HPA 的 70% 利用率目标所保留的那样；对付比回路时滞更快的突增，这是唯一的防御。 |
| 史密斯预估器（Smith predictor） | 用模型预测被控对象纯时滞期间输出的控制器，使它依据预测的输出而不是滞后的输出行动。 |
| 容差带（tolerance band） | Kubernetes 的死区：指标与目标值相差在 10% 以内时不作改变。 |
| 副本小时数（replica-hours） | 所有副本（无论已就绪还是正在启动）的累计存续时间，以小时计：自动扩缩策略的成本。 |
