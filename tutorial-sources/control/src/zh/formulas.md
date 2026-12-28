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

## 分析与设计 {#part2}

| 量 | 公式 | 条件 |
|---|---|---|
| 频率响应 | $G(j\omega)=C(j\omega I-A)^{-1}B+D$；$\sin\omega t\mapsto\lvert G(j\omega)\rvert\sin(\omega t+\arg G(j\omega))$ | 稳定、线性、时不变；指暂态 $e^{At}(x(0)-X)$ 消失之后的稳态响应。 |
| 相位折算为时间滞后 | 滞后 $=-\arg G(j\omega)/\omega$ 秒 | $\arg G$ 以弧度计；对 CPU 封装，在 $2\pi/60$ rad/s 处，$57.52°$ 相当于 9.59 s。 |
| 伯德图上的实极点 | 低于 $p$ 时为 0 dB，高于它时每十倍频程 $-20$ dB；$\omega=p$ 处为 $-3.01$ dB 和 $-45°$ | $1/(1+s/p)$，$p>0$；$p/10$ 处相位为 $-5.71°$，$10p$ 处为 $-84.29°$；零点是它的镜像。 |
| 二阶系统的峰值与带宽 | $\omega_r=\omega_n\sqrt{1-2\zeta^2}$，$M_r=\dfrac1{2\zeta\sqrt{1-\zeta^2}}$；$\omega_{bw}=\omega_n\sqrt{1-2\zeta^2+\sqrt{(1-2\zeta^2)^2+1}}$ | $\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$；只有 $\zeta<1/\sqrt2$ 时才有峰值。 |
| 一阶系统的带宽与上升时间 | $\omega_{bw}=1/\tau$，$t_r\,\omega_{bw}=\ln9=2.197$ | $1/(\tau s+1)$，上升时间从 10% 到 90%；带宽是增益降到零频率处数值的 $1/\sqrt2$ 时的频率。 |
| 卷积与频率响应 | $y=g*u$，$G(j\omega)=\int_0^\infty g(t)e^{-j\omega t}\,dt$，$Y=GU$ | $g(t)=Ce^{At}B$，即 $D=0$ 的稳定系统的冲激响应。 |
| 奈奎斯特判据 | $Z=N+P$；稳定当且仅当 $N=-P$ | $N$：$\omega$ 从 $-\infty$ 到 $\infty$ 时 $L(j\omega)$ 顺时针包围 −1 的次数；$P$：$L$ 在右半平面的极点数；$Z$：右半平面内的闭环极点数。$L$ 严格真，虚轴上的极点（如果有）都要绕开。 |
| 增益裕度与相位裕度 | $g_m=1/\lvert L(j\omega_{pc})\rvert$，$\varphi_m=180°+\arg L(j\omega_{gc})$；时滞裕度 $\varphi_m/\omega_{gc}$ | $\arg L(j\omega_{pc})=-180°$，$\lvert L(j\omega_{gc})\rvert=1$；计算时滞裕度时 $\varphi_m$ 以弧度计。对 $2/(s+1)^3$：4、67.60°、1.539 s。 |
| 灵敏度函数 | $y=Tr+Sd-Tn$，$S=\dfrac1{1+L}$，$T=\dfrac L{1+L}$，$S+T=1$ | $d$ 加在输出上，$n$ 加在测量值上；对 $P(1+\Delta)$ 中每个满足 $\lvert\Delta\rvert<1/\lvert T\rvert$ 的稳定 $\Delta$，回路都稳定。 |
| 由灵敏度峰值得到的裕度 | $g_m\ge\dfrac{M_s}{M_s-1}$，$\varphi_m\ge2\arcsin\dfrac1{2M_s}$ | $M_s=\max_\omega\lvert S(j\omega)\rvert=1/\min_\omega\lvert1+L(j\omega)\rvert$。 |
| Bode 灵敏度积分 | $\int_0^\infty\ln\lvert S(j\omega)\rvert\,d\omega=\pi\sum_k\operatorname{Re}p_k$ | 闭环稳定，相对阶至少为 2，$p_k$ 是 $L$ 在右半平面的极点（没有时右边为 0）；相对阶为 1 时，再加上 $-\frac\pi2\lim_{s\to\infty}sL(s)$。 |
| 带时滞的积分器 | $\varphi_m=\pi/2-k\tau$，$g_m=\pi/(2k\tau)$，最大稳定 $k=\pi/(2\tau)$ | $L=ke^{-s\tau}/s$，$\omega_{gc}=k$，$\omega_{pc}=\pi/(2\tau)$；周期为 $h$ 的保持大约增加 $h/2$ 的时滞，而这个估计在这里偏乐观：采样后的 $k/s$ 在 $kh=2$ 而不是 $\pi$ 时失稳。 |
| 零阶保持离散化 | $\exp\!\left(\begin{bmatrix}A&B\\0&0\end{bmatrix}h\right)=\begin{bmatrix}A_d&B_d\\0&I\end{bmatrix}$，所以 $A_d=e^{Ah}$，$B_d=\int_0^he^{A\sigma}d\sigma\,B$ | 输入在每个周期 $h$ 内保持不变；对任何 $h$，在采样时刻都精确；$C$ 和 $D$ 不变；$A$ 奇异时也适用。 |
| 离散传递函数与极点 | $H(z)=C(zI-A_d)^{-1}B_d+D$；极点 $z=e^{\lambda h}$ | $\lambda$ 是 $A$ 的特征值，适用于保持离散化；每个极点都满足 $\lvert z\rvert<1$ 时稳定；$H(1)=P(0)$。 |
| 双线性（Tustin）变换 | $s=\dfrac2h\dfrac{z-1}{z+1}$；$A_d=(I-\tfrac h2A)^{-1}(I+\tfrac h2A)$，$B_d=(I-\tfrac h2A)^{-1}Bh$，$C_d=C(I-\tfrac h2A)^{-1}$，$D_d=D+\tfrac12CB_d$ | 对每个 $h$ 都把左半平面映射到单位圆盘内；离散频率 $\omega$ 对应连续频率 $\tfrac2h\tan(\omega h/2)$。 |
| 把保持看作时滞 | $\dfrac{1-e^{-j\omega h}}{j\omega h}=e^{-j\omega h/2}\dfrac{\sin(\omega h/2)}{\omega h/2}$；相位代价约为 $\omega_{gc}h/2$ | $\omega h$ 远小于 $\pi$ 时的近似；对 $2/(s+1)^3$，直到 $\omega_{gc}h=0.52$，它与采样回路裕度的差距都在 1° 以内。在稳定边界附近，它可能偏向任何一边：采样后的 $k/s$ 在 $kh=2$ 而不是 $\pi$ 时失稳。 |
| 混叠 | $e^{j(\omega+2\pi/h)kh}=e^{j\omega kh}$；奈奎斯特频率 $\pi/h$ | 高于 $\pi/h$ 的分量在采样值中表现为一个更慢的分量；一个周期上的平均值的增益为 $\lvert\sin(\omega h/2)/(\omega h/2)\rvert$。 |
| 根在单位圆内的二次多项式 | $z^2+a_1z+a_0$：两个根都在圆内当且仅当 $\lvert a_0\rvert<1$ 且 $1\pm a_1+a_0>0$ | 先更新积分的 PI 自动扩缩容器由此得到 $h<2.33$ s。 |
| 可控性 | $W_c=\begin{bmatrix}B&AB&\cdots&A^{n-1}B\end{bmatrix}$；可控当且仅当 $\operatorname{rank}W_c=n$ | $n$ 个状态；一个方向有多难操纵，要用 格拉姆矩阵（下一行）衡量，而不是用 $W_c$ 的奇异值，后者随单位而变。 |
| 可控性格拉姆矩阵 | $AW+WA^{\mathsf T}=-BB^{\mathsf T}$；从静止到 $x$ 的最小输入能量为 $x^{\mathsf T}W^{-1}x$ | $A$ 稳定；$W=\int_0^\infty e^{At}BB^{\mathsf T}e^{A^{\mathsf T}t}dt$。 |
| 可观测性 | $W_o=\begin{bmatrix}C\\CA\\\vdots\\CA^{n-1}\end{bmatrix}$；可观测当且仅当 $\operatorname{rank}W_o=n$ | $W_o(A,C)=W_c(A^{\mathsf T},C^{\mathsf T})^{\mathsf T}$（对偶性）。 |
| Ackermann 公式 | $K=\begin{bmatrix}0&\cdots&0&1\end{bmatrix}W_c^{-1}\varphi(A)$ | 单输入，可控；$\varphi$ 是期望的特征多项式，它的根成为 $A-BK$ 的特征值；允许重根。 |
| 观测器 | $\dot{\hat x}=A\hat x+Bu+L(y-C\hat x)$，误差 $\dot e=(A-LC)e$；$L^{\mathsf T}$ 等于 $(A^{\mathsf T},C^{\mathsf T})$ 的 Ackermann 增益 | 可观测；误差与 $u$ 和 $x$ 无关；对偶公式要求单输出。 |
| 分离原理 | $\begin{bmatrix}A-BK&BK\\0&A-LC\end{bmatrix}$ 的特征值就是 $A-BK$ 和 $A-LC$ 的特征值 | 坐标为 $(x,e)$，$u=-K\hat x$；在离散时间中用 $A_d$、$B_d$ 同样成立；它保证的是极点，不是鲁棒性。 |
| 线性化的 Gymnasium 步进 | $A_E=I+\tau A$，$B_E=\tau B$ | 欧拉步 $x+\tau f(x,u)$（$\tau=0.02$ s）的精确线性化；保持离散化会给出 $e^{A\tau}$，两者最多相差 0.0032。 |
