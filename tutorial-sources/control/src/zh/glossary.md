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
| 前馈（feedforward） | 输入中由模型根据参考值算出的部分，例如 $r/P$。 |
| 回路增益（loop gain） | $L=PC$，一个变化沿回路走一圈时所乘的因子。 |
| 灵敏度函数（sensitivity） | $S=1/(1+L)$，反馈用来除扰动的影响和被控对象相对误差的因子。 |
| 补灵敏度函数（complementary sensitivity） | $T=L/(1+L)$，闭环从参考值到输出的增益，也是传感器误差到达输出时所乘的因子。 |
| 采样周期（sampling period） | 数字控制器测量和动作的时间间隔 $h$。 |
| 零阶保持（zero-order hold） | 在两次采样之间保持输入不变，数字控制器就是这样做的。 |
| 状态（state） | 这样一组数：有了它们，再加上从现在起的输入，系统的未来就确定了。 |
| 状态空间形式（state-space form） | $\dot x=Ax+Bu$，$y=Cx+Du$：把线性模型写成关于状态向量的一阶方程组。 |
| 差分方程（difference equation） | 规则 $x_{k+1}=g(x_k,u_k)$，每次把模型推进一个采样周期。 |
| 时间常数（time constant） | $\tau\dot x=-x+Ku$ 中的 $\tau$：完成变化量 63.2% 所需的时间。 |
| 稳态增益（steady-state gain） | 恒定输入每变化一个单位、稳定下来之后输出的变化量：$K$，或 $-CA^{-1}B+D$。 |
| 积分器（integrator） | 输出是输入累加的系统，例如队列 $\dot q=\lambda-\mu n$；除非输入为零，否则它没有稳态。 |
| 模态（mode） | 沿 $A$ 的特征向量 $v$ 的自由响应 $e^{\lambda t}v$；实特征值 $\lambda$ 为负时它衰减。 |
| 刚性（stiff） | 用来形容各模态速度相差悬殊的模型，这时欧拉方法所需的步长远短于它所跟踪的响应。 |
| 工作点（operating point） | 模型在其附近线性化的一组状态和输入 $(x_0,u_0)$；若 $f(x_0,u_0)=0$，它就是平衡点。 |
| 线性化（linearisation） | 在工作点附近，用泰勒展开的一阶项代替非线性模型。 |
| 自然频率（natural frequency） | $\ddot y+2\zeta\omega_n\dot y+\omega_n^2y=\omega_n^2u$ 中的 $\omega_n$；它决定二阶响应的时间尺度。 |
| 阻尼比（damping ratio） | 同一方程中的 $\zeta$；超调量只由它决定，$\zeta\ge1$ 表示不振荡。 |
| 超调量（overshoot） | 阶跃响应的峰值超出终值多少，表示为终值的分数或百分比。 |
| 上升时间与调节时间（rise time, settling time） | 从终值的 10% 到 90% 所用的时间，以及响应从此保持在终值 2% 以内的时刻。 |
| 复数（complex number） | $z=a+jb$，$j^2=-1$：实部为 $a$，虚部为 $b$。控制领域写 $j$，数学中写 $i$。 |
| 模与辐角（modulus, argument） | $\lvert z\rvert=\sqrt{a^2+b^2}$，以及从正实轴量起的角度 $\angle z$，于是 $z=\lvert z\rvert e^{j\angle z}$。 |
| 欧拉公式（Euler's formula） | $e^{j\theta}=\cos\theta+j\sin\theta$。 |
| s 平面（s-plane） | 拉普拉斯变量 $s$ 的复平面，极点画在这里：左半平面的模态衰减，右半平面的模态增长。 |
| 拉普拉斯变换（Laplace transform） | $F(s)=\int_0^\infty f(t)e^{-st}\,dt$，它把从静止开始的线性微分方程变成代数运算。 |
| 传递函数（transfer function） | 所有初始条件为零时，输出的变换除以输入的变换：$G(s)=Y(s)/U(s)$。 |
| 极点（pole） | 传递函数分母的根；每个极点为响应贡献一个模态 $e^{pt}$。 |
| 零点（zero） | 传递函数分子的根；它改变各模态的权重，而不改变模态本身。 |
| 稳定（stable） | 所有极点都在开左半平面：每个模态都衰减，有界输入产生有界输出。 |
| 临界稳定（marginally stable） | 右半平面没有极点，虚轴上有极点且每个都是单极点，于是它们的模态既不增长也不衰减；虚轴上的重极点使系统不稳定。 |
| 直流增益（DC gain） | $G(0)$，稳定系统在单位恒定输入下的稳态输出；即模块 2 的稳态增益。 |
| 终值定理（final-value theorem） | $\lim_{t\to\infty}y(t)=\lim_{s\to0}sY(s)$，仅当 $sY(s)$ 的每个极点都有负实部时成立。 |
| 闭环极点（closed-loop poles） | $1+L(s)=0$ 的根；它们决定回路是否稳定。 |
| 劳斯表（Routh array） | 由多项式的系数构造的表；当第一列中没有零时，这一列的符号变化次数等于右半平面根的个数。 |
| PID 控制器（PID controller） | 输出为 $k_pe+k_i\int e\,dt+k_d\,de/dt$ 的控制器，微分常常对 $-y$ 而不是对 $e$ 求取。 |
| 比例、积分和微分作用（proportional, integral and derivative action） | 三个项：分别作用于当前误差、误差累积的过去，以及误差的变化率。 |
| 标准形式（standard form） | $K\big(1+1/(T_is)+T_ds\big)$，其中 $T_i$ 为积分时间，$T_d$ 为微分时间，整定规则使用这种形式。 |
| 系统型别（system type） | 开环传递函数 $L$ 中积分器的个数，即 $s=0$ 处的极点数。 |
| 稳态误差（steady-state error） | 稳定的回路稳定下来之后剩下的误差，用终值定理由 $E=S\,R$ 读出。 |
| 增量形式（incremental form） | 把 PI 控制器写成每个采样的变化量，$n_k=n_{k-1}+k_p(e_k-e_{k-1})+k_ihe_k$，就像自动扩缩容器调整副本数那样。 |
| 积分饱和（integral windup） | 执行器饱和期间积分不断增长，之后必须靠超调来抵消。 |
| 设定值加权（setpoint weighting） | 比例项作用于 $br-y$ 而不是 $r-y$；取 $b=0$ 可以去掉 PI 控制器给 $T$ 加上的零点，从而去掉参考值阶跃时额外的超调，而不改变对扰动的响应。 |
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
| 渐近线（asymptotes） | 构成伯德草图的直线：在转折频率以下是平的，在其以上每个极点或零点贡献每十倍频程 20 dB 的斜率。 |
| 谐振峰值（resonant peak） | 阻尼小的系统的最大增益，高于它在零频率处的值：对 $\zeta=0.3$、$\omega_n=2$ rad/s，在 1.811 rad/s 处为 1.747。 |
| 带宽（bandwidth） | 系统增益降到零频率处数值的 $1/\sqrt2$（低 3.01 dB）时的频率；python-control 的 `bandwidth` 用的是恰好 3 dB。 |
| 冲激响应（impulse response） | $g(t)=Ce^{At}B$，从静止开始、在 $t=0$ 受到单位冲激后的输出。 |
| 卷积（convolution） | $(g*u)(t)=\int_0^tg(t-\sigma)u(\sigma)\,d\sigma$，线性时不变系统从静止开始的输出。 |
| 系统的特征函数（eigenfunction of a system） | 经过系统后只被乘以一个数的输入：$e^{j\omega t}$ 被乘以 $G(j\omega)$。 |
| 辐角原理（argument principle） | $s$ 沿闭合曲线顺时针走一圈时，$f(s)$ 绕原点顺时针转的圈数等于 $f$ 在曲线内部的零点数减去极点数。 |
| 奈奎斯特围线（Nyquist contour） | 沿虚轴向上，再沿一个大半圆经右半平面返回：一条包围右半平面的顺时针曲线。 |
| 奈奎斯特图（Nyquist plot） | 复平面上的曲线 $L(j\omega)$；通常只画 $\omega>0$ 的部分，负频率部分是它的镜像。 |
| 奈奎斯特判据（Nyquist criterion） | $Z=N+P$：右半平面内的闭环极点数，等于顺时针包围 −1 的次数加上开环在右半平面的极点数。 |
| 增益裕度（gain margin） | 闭环失稳之前回路增益能够增大的倍数，即相位为 −180° 处的 $1/\lvert L\rvert$。 |
| 相位裕度（phase margin） | 回路还能承受的额外相位滞后，即 $\lvert L\rvert=1$ 处的 $180°+\arg L$。 |
| 相位穿越频率（phase crossover frequency） | $\omega_{pc}$，即 $\arg L=-180°$ 处；python-control 的 `margin` 把它称为 `wcg`。 |
| 增益穿越频率（gain crossover frequency） | $\omega_{gc}$，即 $\lvert L\rvert=1$ 处；python-control 的 `margin` 把它称为 `wcp`。 |
| 时滞裕度（delay margin） | 回路能承受的最大时滞，$\varphi_m/\omega_{gc}$，其中 $\varphi_m$ 以弧度计。 |
| 灵敏度函数（sensitivity function） | $S=1/(1+L)$，反馈使输出端扰动和被控对象相对误差改变的倍数。 |
| 补灵敏度函数（complementary sensitivity function） | $T=L/(1+L)$，从参考值和从传感器噪声到输出的增益；$1/\lvert T\rvert$ 界定回路所能容忍的相对模型误差。 |
| 灵敏度峰值（peak sensitivity） | $M_s=\max_\omega\lvert S(j\omega)\rvert$，奈奎斯特图到 −1 的最短距离的倒数；python-control 的 `sm` 是 $1/M_s$。 |
| 相对阶（relative degree） | 传递函数的极点数减去零点数。 |
| 水床效应（waterbed effect） | Bode 积分的体现：在一个频带上把 $\lvert S\rvert$ 压到 1 以下，就会在另一个频带上把它抬到 1 以上。 |
| 时滞（time delay） | $e^{-s\tau}$：不改变增益，相位为 $-\omega\tau$ 弧度。 |
| Padé 近似（Padé approximation） | 一个多项式之比，它与 $e^{-s\tau}$ 的泰勒级数在前 $2n+1$ 项上一致（`ct.pade(tau, n)`）；是一种近似，在低频处很准。 |
| $z$ 变换（$z$-transform） | 序列的 $X(z)=\sum_{k\ge0}x_kz^{-k}$；序列向前移一步，变换就乘以 $z$，再减去一个与初始值有关的项。 |
| 离散传递函数（discrete transfer function） | $H(z)=C(zI-A_d)^{-1}B_d+D$，从静止开始时输出的 $z$ 变换除以输入的 $z$ 变换。 |
| 单位圆（unit circle） | $\lvert z\rvert=1$，虚轴在 $z=e^{sh}$ 下的像；位于圆内的离散极点给出衰减的模态。 |
| 谱半径（spectral radius） | 矩阵特征值模的最大值；当它小于 1 时，回路 $x_{k+1}=Mx_k$ 稳定。 |
| 双线性（Tustin）变换（bilinear (Tustin) map） | 代换 $s=\tfrac2h\tfrac{z-1}{z+1}$，即梯形积分；它让稳定的设计保持稳定，并且除了 $A$ 和 $B$ 之外还改变 $C$ 和 $D$。 |
| 预畸变（prewarping） | 调整连续时间设计，使双线性变换弯曲的频率轴恰好把选定的一个频率对准。 |
| 奈奎斯特频率（Nyquist frequency） | $\pi/h$，采样频率 $2\pi/h$ 的一半；只有低于它的频率才能从采样值中区分开。 |
| 混叠分量（alias） | 高于奈奎斯特频率、在采样值中表现为较慢分量的分量，就像每 15 s 读一次的 20 s 突发看起来是 60 s 的波。 |
| 无差拍（deadbeat） | 在有限个采样内到达目标：所有离散极点都在 $z=0$。指标是最新的时候，Kubernetes 的比值规则就是无差拍的。 |
| 死区（dead zone） | 一个误差范围，在其中控制器什么也不做；即 Kubernetes 对指标与目标之比设置的 ±0.1 容差。 |
| 速率限制（rate limit） | 对控制器输出变化快慢的限制；即 Kubernetes 每次同步最多扩容到 $\max(2\times\text{当前副本数},4)$ 个副本的上限。 |
| 稳定窗口（stabilisation window） | Kubernetes 的缩容规则：副本数只能降到过去 300 s 内最大的推荐值；这个滑动最大值推迟了减少，但不限制减少的幅度。 |
| 状态反馈（state feedback） | 使用整个状态的控制律 $u=-Kx$；闭环为 $\dot x=(A-BK)x$。 |
| 可控（controllable） | 输入能在有限时间内把状态从任意一点带到任意另一点；$\operatorname{rank}W_c=n$。 |
| 可控性矩阵（controllability matrix） | $W_c=\begin{bmatrix}B&AB&\cdots&A^{n-1}B\end{bmatrix}$，它的列张成输入所能到达的每个状态。 |
| 可控性格拉姆矩阵（controllability Gramian） | 稳定系统的 $W=\int_0^\infty e^{At}BB^{\mathsf T}e^{A^{\mathsf T}t}dt$；$x^{\mathsf T}W^{-1}x$ 是从静止到达 $x$ 所需的最小输入能量。 |
| 可观测（observable） | 根据有限时间内的输出和已知的输入，可以推算出初始状态；$\operatorname{rank}W_o=n$。 |
| 可观测性矩阵（observability matrix） | $W_o$，由行 $C,CA,\dots,CA^{n-1}$ 堆叠而成，它把状态映射为输出及其各阶导数。 |
| 对偶性（duality） | $(A,C)$ 的可观测性就是 $(A^{\mathsf T},C^{\mathsf T})$ 的可控性，所以观测器增益可以像状态反馈增益那样设计。 |
| 极点配置（pole placement） | 选择 $K$，使 $A-BK$ 具有你指定的特征值；当且仅当系统可控时，对每种选择都能做到。 |
| Ackermann 公式（Ackermann's formula） | $K=\begin{bmatrix}0&\cdots&0&1\end{bmatrix}W_c^{-1}\varphi(A)$，单输入时唯一的极点配置增益。 |
| `place` | python-control 的极点配置，即 SciPy 采用 Tits 和 Yang（1996）方法的 `place_poles`；能处理多输入，拒绝重复次数超过 $\operatorname{rank}B$ 的极点。 |
| 观测器（observer） | 模型的一个副本，由输入驱动并由 $L(y-C\hat x)$ 校正，它的状态 $\hat x$ 估计被控对象的状态。 |
| 估计误差（estimation error） | $e=x-\hat x$；对观测器，无论输入如何，它都满足 $\dot e=(A-LC)e$。 |
| 分离原理（separation principle） | 取 $u=-K\hat x$ 时，闭环极点由 $A-BK$ 的极点和 $A-LC$ 的极点共同组成，所以两个增益可以分开设计。 |
