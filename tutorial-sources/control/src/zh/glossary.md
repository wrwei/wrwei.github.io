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
