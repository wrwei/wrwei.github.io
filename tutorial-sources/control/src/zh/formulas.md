---
title: 公式表
lead: 每个公式都要连同旁边的条件一起看。
---

## 反馈与模型 {#part1}

| 量 | 公式 | 条件 |
|---|---|---|
| 回路增益 | $L=PC$ | 在稳态下，$P$ 和 $C$ 分别是被控对象和控制器的稳态增益；模块 3 把它们变成传递函数。 |
| 扰动下的稳态误差 | $y-r=\dfrac{P\,d}{1+L}$ | 带前馈 $r/P$ 的比例反馈；$d$ 从被控对象的输入端进入；开环时误差为 $P\,d$。 |
| 模型有误时的误差 | $\dfrac{y-r}{r}=\dfrac{\varepsilon}{1+L_1}$ | 前馈假定被控对象的增益为 $P$，实际为 $P(1+\varepsilon)$；$L_1$ 是真实被控对象的回路增益。 |
| 灵敏度函数与补灵敏度函数 | $S=\dfrac1{1+L}$，$T=\dfrac L{1+L}$，$S+T=1$；$\dfrac{dT}{T}=S\,\dfrac{dP}{P}$ | 扰动的影响乘以 $S$，传感器的误差乘以 $T$。 |
| 一阶被控对象走一个周期 | $x_{k+1}=a\,x_k+K(1-a)\,u_k$，$a=e^{-h/\tau}$ | $\tau\dot x=-x+Ku$，$u$ 保持 $h$ 不变（零阶保持）；精确。 |
| 采样的比例回路 | $e_{k+1}=(a-b_hk_p)\,e_k-b_hd_k$；稳定当且仅当 $k_p<(1+a)/b_h$ | $b_h=K(1-a)$；对汽车，$h=1$ s 时 $k_p<2{,}400.5$ N/(m/s)。 |
| 状态空间模型的精确一步 | $x_{k+1}=A_dx_k+B_du_k$，$A_d=e^{Ah}$，$B_d=\int_0^he^{As}\,ds\,B$ | $\dot x=Ax+Bu$，$u$ 在每个周期 $h$ 内保持不变。 |
| 欧拉步及其限制 | $x_{k+1}=(I+hA)\,x_k+hBu_k$；稳定当且仅当 $\lvert1+h\lambda_i\rvert<1$ | 实特征值 $\lambda_i<0$：对每个 $i$ 都有 $h<2/\lvert\lambda_i\rvert$；对 $\tau\dot x=-x+Ku$，$h<2\tau$。 |
| 线性化 | $\delta\dot x\approx A\,\delta x+B\,\delta u$，$A=\partial f/\partial x$，$B=\partial f/\partial u$ | $\dot x=f(x,u)$ 在平衡点 $(x_0,u_0)$ 处的雅可比矩阵；对偏差精确到一阶。 |
| 一阶阶跃响应 | $x(t)=K(1-e^{-t/\tau})$；上升时间 $\tau\ln9$，2% 调节时间 $\tau\ln50$ | $\tau\dot x=-x+Ku$，从静止开始的单位阶跃；$t=\tau$ 时达到 63.2%。 |
| 二阶超调量与峰值时间 | $M_p=e^{-\pi\zeta/\sqrt{1-\zeta^2}}$，$t_p=\pi/\omega_d$，$\omega_d=\omega_n\sqrt{1-\zeta^2}$ | $\ddot y+2\zeta\omega_n\dot y+\omega_n^2y=\omega_n^2u$，$0<\zeta<1$，从静止开始的单位阶跃。 |
| 二阶调节时间 | $t_s\approx4/(\zeta\omega_n)$；$t_s\le\ln\big(50/\sqrt{1-\zeta^2}\big)/(\zeta\omega_n)$ | 2% 带，$0<\zeta<1$；前者是估计，后者是上界。 |
| 拉普拉斯变换 | $F(s)=\int_0^\infty f(t)e^{-st}\,dt$；$\mathcal L\{e^{at}\}=\dfrac1{s-a}$；$\mathcal L\{f'\}=sF(s)-f(0)$ | 对指数函数要求 $\operatorname{Re}s>\operatorname{Re}a$；时滞 $\tau$ 使变换乘以 $e^{-s\tau}$。 |
| 由状态空间求传递函数 | $G(s)=C(sI-A)^{-1}B+D$；分子为 $\det(sI-A+BC)-\det(sI-A)$ | 初始状态为零；分子公式适用于 $D=0$ 的单输入单输出系统；除非有因子相消，极点就是 $A$ 的特征值。 |
| 一对复极点 | $s=-\zeta\omega_n\pm j\,\omega_n\sqrt{1-\zeta^2}$；超调量 $e^{-\pi\lvert\operatorname{Re}s\rvert/\operatorname{Im}s}$ | $\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$，没有零点，$0<\zeta<1$；$\lvert s\rvert=\omega_n$，峰值出现在 $\pi/\operatorname{Im}s$。 |
| 终值定理 | $\lim_{t\to\infty}y(t)=\lim_{s\to0}sY(s)$；单位阶跃之后为 $G(0)$ | 仅当 $sY(s)$ 的每个极点都有负实部时成立。 |
| 反馈回路 | $\dfrac{Y}{R}=\dfrac{G}{1+GH}$；闭环极点：$d(s)+n(s)$ 的根 | 负反馈；后者适用于 $L=n/d$ 的单位反馈。 |
| 三次多项式的劳斯条件 | $a_0,a_1,a_2,a_3>0$ 且 $a_1a_2>a_0a_3$ | $a_0s^3+a_1s^2+a_2s+a_3$；一般地，劳斯表第一列自上而下的符号变化次数等于右半平面根的个数。 |
| PID 控制器 | $C(s)=k_p+\dfrac{k_i}{s}+k_ds=K\Big(1+\dfrac1{T_is}+T_ds\Big)$ | $k_p=K$，$k_i=K/T_i$，$k_d=KT_d$；实践中微分项要滤波：$k_ds/(T_fs+1)$。 |
| 稳态误差 | 单位阶跃：0 型为 $1/(1+L(0))$，1 型及以上为 0；单位斜坡：1 型为 $1/\lim_{s\to0}sL(s)$ | 回路稳定；型别是 $L$ 在 $s=0$ 处的极点个数。 |
| 一阶被控对象上的 PI | $k_p=2\zeta\omega_nm-b$，$k_i=\omega_n^2m$ | $P=1/(ms+b)$；闭环还有一个位于 $-k_i/k_p$ 的零点，它会增加超调。 |
| 队列上的 PI | $\omega_n=\sqrt{\mu k_i}$，$k_p=2\zeta\omega_n/\mu$ | $q'=\lambda-\mu n$，控制器作用于 $q-q^*$；$\mu=10$、$k_i=0.02$、$\zeta=0.7$ 给出 $k_p=0.0626$。 |
| Ziegler 和 Nichols 的规则 | P：$K=0.5K_u$；PI：$0.45K_u$，$T_i=T_u/1.2$；PID：$0.6K_u$，$T_u/2$，$T_d=T_u/8$ | $K_u$ 和 $T_u$：比例回路持续等幅振荡时的增益和周期；标准形式。 |
| SIMC PI | $K=\dfrac{\tau_1}{k(\tau_c+\theta)}$，$T_i=\min\big(\tau_1,4(\tau_c+\theta)\big)$ | 模型为 $ke^{-\theta s}/(\tau_1s+1)$，多余的惯性环节按半规则并入；紧密控制取 $\tau_c=\theta$；对 $k'e^{-\theta s}/s$，$K=1/\big(k'(\tau_c+\theta)\big)$，$T_i=4(\tau_c+\theta)$。 |
