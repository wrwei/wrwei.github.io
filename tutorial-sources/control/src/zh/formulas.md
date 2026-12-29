---
title: 公式表
lead: 每个公式都要连同旁边的条件一起看。
---

## 反馈与模型 {#part1}

| 量 | 公式 | 条件 |
|---|---|---|
| 回路增益 | $L=PC$ | 在稳态下，$P$ 和 $C$ 分别是被控对象和控制器的稳态增益；模块 3 把它们变成传递函数。 |
| 扰动下的稳态输出偏差 | $y-r=\dfrac{P\,d}{1+L}$ | 带前馈 $r/P$ 的比例反馈；$d$ 从被控对象的输入端进入；开环时输出偏差为 $P\,d$。 |
| 模型有误时的相对输出偏差 | $\dfrac{y-r}{r}=\dfrac{\varepsilon}{1+L_1}$ | 前馈假定被控对象的增益为 $P$，实际为 $P(1+\varepsilon)$；$L_1$ 是真实被控对象的回路增益。 |
| 灵敏度函数与补灵敏度函数 | $S=\dfrac1{1+L}$，$T=\dfrac L{1+L}$，$S+T=1$；$\dfrac{dT}{T}=S\,\dfrac{dP}{P}$ | 扰动的影响乘以 $S$，加性传感器噪声乘以 $-T$。 |
| 一阶被控对象的单步更新 | $x_{k+1}=a\,x_k+K(1-a)\,u_k$，$a=e^{-h/\tau}$ | $\tau\dot x=-x+Ku$，$u$ 在长度为 $h$ 的周期内保持不变（零阶保持）；精确。 |
| 采样的比例回路 | $e_{k+1}=(a-b_hk_p)\,e_k-b_hd_k$；稳定当且仅当 $k_p<(1+a)/b_h$ | $b_h=K(1-a)$，$0<a<1$，$K>0$，$k_p\ge0$；对汽车，$h=1$ s 时 $k_p<2{,}400.5$ N/(m/s)。 |
| 状态空间模型的精确一步 | $x_{k+1}=A_dx_k+B_du_k$，$A_d=e^{Ah}$，$B_d=\int_0^he^{As}\,ds\,B$ | $\dot x=Ax+Bu$，$u$ 在每个周期 $h$ 内保持不变。 |
| 欧拉步及其限制 | $x_{k+1}=(I+hA)\,x_k+hBu_k$；稳定当且仅当 $\lvert1+h\lambda_i\rvert<1$ | 实特征值 $\lambda_i<0$：对每个 $i$ 都有 $h<2/\lvert\lambda_i\rvert$；对 $\tau\dot x=-x+Ku$，$h<2\tau$。 |
| 线性化 | $\delta\dot x\approx A\,\delta x+B\,\delta u$，$A=\partial f/\partial x$，$B=\partial f/\partial u$ | $\dot x=f(x,u)$ 在平衡点 $(x_0,u_0)$ 处的雅可比矩阵；对偏差精确到一阶。 |
| 一阶阶跃响应 | $x(t)=K(1-e^{-t/\tau})$；上升时间 $\tau\ln9$，2% 调节时间 $\tau\ln50$ | $\tau\dot x=-x+Ku$，从静止开始的单位阶跃；$t=\tau$ 时达到 63.2%。 |
| 二阶超调量与峰值时间 | $M_p=e^{-\pi\zeta/\sqrt{1-\zeta^2}}$，$t_p=\pi/\omega_d$，$\omega_d=\omega_n\sqrt{1-\zeta^2}$ | $\ddot y+2\zeta\omega_n\dot y+\omega_n^2y=\omega_n^2u$，$0<\zeta<1$，从静止开始的单位阶跃。 |
| 二阶调节时间 | $t_s\approx4/(\zeta\omega_n)$；$t_s\le\ln\big(50/\sqrt{1-\zeta^2}\big)/(\zeta\omega_n)$ | 2% 带，$0<\zeta<1$；前者是估计，后者是上界。 |
| 拉普拉斯变换 | $F(s)=\int_0^\infty f(t)e^{-st}\,dt$；$\mathcal L\{e^{at}\}=\dfrac1{s-a}$；$\mathcal L\{f'\}=sF(s)-f(0)$ | 对指数函数要求 $\operatorname{Re}s>\operatorname{Re}a$；时滞 $\tau$ 使变换乘以 $e^{-s\tau}$。 |
| 由状态空间求传递函数 | $G(s)=C(sI-A)^{-1}B+D$；分子为 $\det(sI-A+BC)-\det(sI-A)$ | 初始状态为零；分子公式适用于 $D=0$ 的单输入单输出系统；除非有因子相消，极点就是 $A$ 的特征值。 |
| 一对复极点 | $s=-\zeta\omega_n\pm j\,\omega_n\sqrt{1-\zeta^2}$；超调量 $e^{-\pi\lvert\operatorname{Re}s\rvert/\operatorname{Im}s}$ | $\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$，没有零点，$0<\zeta<1$，计算时取 $\operatorname{Im}s>0$ 的极点；$\lvert s\rvert=\omega_n$，峰值出现在 $\pi/\operatorname{Im}s$。 |
| 终值定理 | $\lim_{t\to\infty}y(t)=\lim_{s\to0}sY(s)$；单位阶跃之后为 $G(0)$ | 对严格真有理函数 $Y$，当且仅当 $sY(s)$ 的每个极点都有负实部时成立。 |
| 反馈回路 | $\dfrac{Y}{R}=\dfrac{G}{1+GH}$；闭环极点：$d(s)+n(s)$ 的根 | 负反馈；后者适用于最简分式 $L=n/d$ 的单位反馈。 |
| 三次多项式的劳斯条件 | $a_0,a_1,a_2,a_3>0$ 且 $a_1a_2>a_0a_3$ | 对 $a_0s^3+a_1s^2+a_2s+a_3$，先将首项系数化为 $a_0>0$。若第一列无零项，劳斯表第一列自上而下的符号变化次数等于右半平面根的个数。 |
| PID 控制器 | $C(s)=k_p+\dfrac{k_i}{s}+k_ds=K\Big(1+\dfrac1{T_is}+T_ds\Big)$ | $k_p=K$，$k_i=K/T_i$，$k_d=KT_d$；实践中微分项要滤波：$k_ds/(T_fs+1)$。 |
| 稳态误差 | 单位阶跃：0 型为 $1/(1+L(0))$，1 型及以上为 0；单位斜坡：1 型为 $1/\lim_{s\to0}sL(s)$ | 回路稳定；型别是 $L$ 在 $s=0$ 处的极点个数。 |
| 一阶被控对象上的 PI | $k_p=2\zeta\omega_nm-b$，$k_i=\omega_n^2m$ | $P=1/(ms+b)$；若 $k_p>0$，分子在 $-k_i/k_p$ 有零点，可能增大超调。 |
| 队列上的 PI | $\omega_n=\sqrt{\mu k_i}$，$k_p=2\zeta\omega_n/\mu$ | $q'=\lambda-\mu n$，控制器作用于 $q-q^*$；$\mu=10$、$k_i=0.02$、$\zeta=0.7$ 给出 $k_p=0.0626$。 |
| Ziegler 和 Nichols 的规则 | P：$K=0.5K_u$；PI：$0.45K_u$，$T_i=T_u/1.2$；PID：$0.6K_u$，$T_u/2$，$T_d=T_u/8$ | $K_u$ 和 $T_u$：比例回路持续等幅振荡时的增益和周期；标准形式。 |
| SIMC PI | $K=\dfrac{\tau_1}{k(\tau_c+\theta)}$，$T_i=\min\big(\tau_1,4(\tau_c+\theta)\big)$ | 模型为 $ke^{-\theta s}/(\tau_1s+1)$，多余的惯性环节按半规则并入；紧密控制取 $\tau_c=\theta$；对 $k'e^{-\theta s}/s$，$K=1/\big(k'(\tau_c+\theta)\big)$，$T_i=4(\tau_c+\theta)$。 |

## 分析与设计 {#part2}

| 量 | 公式 | 条件 |
|---|---|---|
| 频率响应 | $G(j\omega)=C(j\omega I-A)^{-1}B+D$；$\sin\omega t\mapsto\lvert G(j\omega)\rvert\sin(\omega t+\arg G(j\omega))$ | 稳定、线性、时不变；指暂态消失之后的稳态响应。 |
| 相位折算为时间滞后 | 滞后 $=-\arg G(j\omega)/\omega$ 秒 | $\arg G$ 以弧度计；对 CPU 封装，在 $2\pi/60$ rad/s 处，$57.52°$ 相当于 9.59 s。 |
| 伯德图上的实极点 | 角频率低于 $p$ 时，幅频渐近线为 0 dB，高于 $p$ 时斜率为每十倍频程 $-20$ dB；$\omega=p$ 处为 $-3.01$ dB 和 $-45°$ | $1/(1+s/p)$，$p>0$；$p/10$ 处相位为 $-5.71°$，$10p$ 处为 $-84.29°$；零点是它的镜像。 |
| 二阶系统的峰值与带宽 | $\omega_r=\omega_n\sqrt{1-2\zeta^2}$，$M_r=\dfrac1{2\zeta\sqrt{1-\zeta^2}}$；$\omega_{bw}=\omega_n\sqrt{1-2\zeta^2+\sqrt{(1-2\zeta^2)^2+1}}$ | $\omega_n^2/(s^2+2\zeta\omega_ns+\omega_n^2)$；$\omega_n>0$，$\zeta>0$，只有 $\zeta<1/\sqrt2$ 时才有峰值。 |
| 一阶系统的带宽与上升时间 | $\omega_{bw}=1/\tau$，$t_r\,\omega_{bw}=\ln9=2.197$ | $1/(\tau s+1)$，上升时间从 10% 到 90%；带宽是增益降到零频率处数值的 $1/\sqrt2$ 时的频率。 |
| 卷积与频率响应 | $y=g*u$，$G(j\omega)=\int_0^\infty g(t)e^{-j\omega t}\,dt$，$Y=GU$ | $g(t)=Ce^{At}B$，即 $D=0$ 的稳定系统的冲激响应。 |
| 奈奎斯特判据 | $Z=N+P$；稳定当且仅当 $N=-P$ | $N$：$\omega$ 从 $-\infty$ 到 $\infty$ 时 $L(j\omega)$ 顺时针包围 −1 的次数；$P$：$L$ 在右半平面的极点数；$Z$：右半平面内的闭环极点数。$L$ 严格真，虚轴上的极点（如果有）都要向右绕开，并且曲线不能经过 −1。 |
| 增益裕度与相位裕度 | $g_m=1/\lvert L(j\omega_{pc})\rvert$，$\varphi_m=180°+\arg L(j\omega_{gc})$；时滞裕度 $\varphi_m/\omega_{gc}$ | $\arg L(j\omega_{pc})=-180°$，$\lvert L(j\omega_{gc})\rvert=1$；计算时滞裕度时 $\varphi_m$ 以弧度计。假定闭环稳定且只有一个增益穿越频率。对 $2/(s+1)^3$：4、67.60°、1.539 s。 |
| 灵敏度函数 | $y=Tr+Sd-Tn$，$S=\dfrac1{1+L}$，$T=\dfrac L{1+L}$，$S+T=1$ | $d$ 加在输出上，$n$ 加在测量值上。若标称闭环内部稳定且 $L$ 严格真有理，对于稳定、真有理且满足 $\sup_\omega\lvert T\Delta\rvert<1$ 的 $\Delta$，改用 $P(1+\Delta)$ 仍稳定。 |
| 由灵敏度峰值得到的裕度 | $g_m\ge\dfrac{M_s}{M_s-1}$，$\varphi_m\ge2\arcsin\dfrac1{2M_s}$ | $M_s=\max_\omega\lvert S(j\omega)\rvert=1/\min_\omega\lvert1+L(j\omega)\rvert$。假设 $M_s>1$，增益增大时的界限 $g_m>1$，且 $\varphi_m>0$。 |
| Bode 灵敏度积分 | $\int_0^\infty\ln\lvert S(j\omega)\rvert\,d\omega=\pi\sum_k\operatorname{Re}p_k$ | 闭环稳定，相对阶至少为 2，$p_k$ 是 $L$ 在右半平面的极点（没有时右边为 0）；相对阶为 1 时，再加上 $-\frac\pi2\lim_{s\to\infty}sL(s)$。 |
| 带时滞的积分器 | $\varphi_m=\pi/2-k\tau$，$g_m=\pi/(2k\tau)$，稳定条件 $0<k<\pi/(2\tau)$ | $L=ke^{-s\tau}/s$，$\omega_{gc}=k$，$\omega_{pc}=\pi/(2\tau)$；周期为 $h$ 的保持大约增加 $h/2$ 的时滞，而这个估计在这里偏乐观：采样后的 $k/s$ 在 $kh=2$ 而不是 $\pi$ 时失稳。 |
| 零阶保持离散化 | $\exp\!\left(\begin{bmatrix}A&B\\0&0\end{bmatrix}h\right)=\begin{bmatrix}A_d&B_d\\0&I\end{bmatrix}$，所以 $A_d=e^{Ah}$，$B_d=\int_0^he^{A\sigma}d\sigma\,B$ | 输入在每个周期 $h$ 内保持不变；对任何 $h$，在采样时刻都精确；$C$ 和 $D$ 不变；$A$ 奇异时也适用。 |
| 离散传递函数与极点 | $H(z)=C(zI-A_d)^{-1}B_d+D$；状态特征值 $z=e^{\lambda h}$ | 零阶保持下，$\lambda$ 是 $A$ 的特征值。传递函数可能有零极点相消。若 $A$ 稳定，则 $\lvert z\rvert<1$ 且 $H(1)=P(0)$。 |
| 双线性（Tustin）变换 | $s=\dfrac2h\dfrac{z-1}{z+1}$；$A_d=(I-\tfrac h2A)^{-1}(I+\tfrac h2A)$，$B_d=(I-\tfrac h2A)^{-1}Bh$，$C_d=C(I-\tfrac h2A)^{-1}$，$D_d=D+\tfrac12CB_d$ | 对每个 $h$ 都把左半平面映射到单位圆盘内；离散频率 $\omega$ 对应连续频率 $\tfrac2h\tan(\omega h/2)$。 |
| 把保持看作时滞 | $\dfrac{1-e^{-j\omega h}}{j\omega h}=e^{-j\omega h/2}\dfrac{\sin(\omega h/2)}{\omega h/2}$；相位代价约为 $\omega_{gc}h/2$ | $\omega h$ 远小于 $\pi$ 时的近似；对 $2/(s+1)^3$，直到 $\omega_{gc}h=0.52$，它与采样回路裕度的差距都在 1° 以内。在稳定边界附近，它可能偏向任何一边：采样后的 $k/s$ 在 $kh=2$ 而不是 $\pi$ 时失稳。 |
| 混叠 | $e^{j(\omega+2\pi/h)kh}=e^{j\omega kh}$；奈奎斯特频率 $\pi/h$ | 高于 $\pi/h$ 的分量在采样值中表现为一个更慢的分量；一个周期上的平均值的增益为 $\lvert\sin(\omega h/2)/(\omega h/2)\rvert$。 |
| 根在单位圆内的二次多项式 | $z^2+a_1z+a_0$：两个根都在圆内当且仅当 $\lvert a_0\rvert<1$ 且 $1\pm a_1+a_0>0$ | 先更新积分的 PI 自动扩缩器由此得到 $h<2.33$ s。 |
| 可控性 | $W_c=\begin{bmatrix}B&AB&\cdots&A^{n-1}B\end{bmatrix}$；可控当且仅当 $\operatorname{rank}W_c=n$ | $n$ 个状态；一个方向有多难操纵，要用格拉姆矩阵（下一行）衡量，而不是用 $W_c$ 的奇异值，后者随单位而变。 |
| 可控性格拉姆矩阵 | $AW+WA^{\mathsf T}=-BB^{\mathsf T}$；从静止到 $x$ 的最小输入能量的极限为 $x^{\mathsf T}W^{-1}x$ | $A$ 稳定，系统可控，时域趋于无穷；$W=\int_0^\infty e^{At}BB^{\mathsf T}e^{A^{\mathsf T}t}dt$。 |
| 可观测性 | $W_o=\begin{bmatrix}C\\CA\\\vdots\\CA^{n-1}\end{bmatrix}$；可观测当且仅当 $\operatorname{rank}W_o=n$ | $W_o(A,C)=W_c(A^{\mathsf T},C^{\mathsf T})^{\mathsf T}$（对偶性）。 |
| Ackermann 公式 | $K=\begin{bmatrix}0&\cdots&0&1\end{bmatrix}W_c^{-1}\varphi(A)$ | 单输入，可控；$\varphi$ 是期望的特征多项式，它的根成为 $A-BK$ 的特征值；允许重根。 |
| 观测器 | $\dot{\hat x}=A\hat x+Bu+L(y-C\hat x)$，误差 $\dot e=(A-LC)e$；$L^{\mathsf T}$ 等于 $(A^{\mathsf T},C^{\mathsf T})$ 的 Ackermann 增益 | 可观测，$y=Cx$。误差动力学与 $u$ 和 $x$ 无关；对偶公式要求单输出。 |
| 分离原理 | $\begin{bmatrix}A-BK&BK\\0&A-LC\end{bmatrix}$ 的特征值由 $A-BK$ 与 $A-LC$ 的特征值合并而成（计入重数） | 坐标为 $(x,e)$，$u=-K\hat x$；在离散时间中用 $A_d$、$B_d$ 同样成立；它保证的是极点，不是鲁棒性。 |
| 线性化的 Gymnasium 步进 | $A_E=I+\tau A$，$B_E=\tau B$ | 欧拉步 $x+\tau f(x,u)$（$\tau=0.02$ s）的精确线性化；保持离散化会给出 $e^{A\tau}$，两者最多相差 0.0032。 |

## 最优控制、估计与约束 {#part3}

| 量 | 公式 | 条件 |
|---|---|---|
| 里卡蒂递推 | $K_k=(R+B^\top P_{k+1}B)^{-1}B^\top P_{k+1}A$；$P_k=Q+A^\top P_{k+1}(A-BK_k)$ | $x_{k+1}=Ax_k+Bu_k$，代价为 $\sum(x^\top Qx+u^\top Ru)+x_N^\top Q_fx_N$，从 $P_N=Q_f$ 开始，$Q,Q_f\succeq0$，$R\succ0$；每一步都是价值迭代的一次扫描，且 $V_k(x)=x^\top P_kx$。 |
| 离散 LQR（DARE） | $P=Q+A^\top PA-A^\top PB(R+B^\top PB)^{-1}B^\top PA$；$K=(R+B^\top PB)^{-1}B^\top PA$ | $Q\ge0$，$R>0$，$(A,B)$ 可镇定且 $(A,Q^{1/2})$ 可检测；$u=-Kx$ 把 $A-BK$ 的每个特征值都放到单位圆之内。 |
| 连续 LQR（CARE） | $A^\top P+PA-PBR^{-1}B^\top P+Q=0$；$K=R^{-1}B^\top P$ | 条件相同，代价为 $\int_0^\infty(x^\top Qx+u^\top Ru)\,dt$；把 $Q$ 和 $R$ 同时缩放，$K$ 不变。 |
| 作为李雅普诺夫函数的剩余代价 | $\dot V=-(x^\top Qx+u^\top Ru)$，其中 $V=x^\top Px$；$\int_0^\infty(x^\top Qx+u^\top Ru)\,dt=x_0^\top Px_0$ | 正定李雅普诺夫函数要求 $P\succ0$。闭环 $u=-Kx$，$P$ 取 CARE 的解；在离散时间中，$V(x_k)-V(x_{k+1})=x_k^\top Qx_k+u_k^\top Ru_k$。 |
| 回差等式与 LQR 的裕度 | $\lvert1+L(j\omega)\rvert^2=1+\tfrac1R\lVert Q^{1/2}(j\omega I-A)^{-1}B\rVert^2\ge1$；相位裕度 $\ge60°$，输入增益在 $(1/2,\infty)$ 内都稳定 | 连续时间 LQR，单输入，反馈完整状态，$L=K(sI-A)^{-1}B$ 在被控对象输入端断开；不适用于采样 LQR 或 LQG，也不是时滞裕度。 |
| Bryson 法则 | $Q_{ii}=1/x_{i,\max}^2$，$R_{jj}=1/u_{j,\max}^2$ | 选择初始权重的经验规则，再观察响应加以调整。 |
| 标量高斯分布的更新 | $K=\dfrac{P}{P+R}$，$m^+=m+K(y-m)$，$\dfrac1{P^+}=\dfrac1P+\dfrac1R$ | $x\sim N(m,P)$ 与 $v\sim N(0,R)$ 独立，$P,R>0$，$y=x+v$。 |
| 卡尔曼校正 | $K=P^-C^\top(CP^-C^\top+R)^{-1}$；$\hat x^+=\hat x^-+K(y-C\hat x^-)$；$P^+=(I-KC)P^-$ | $y=Cx+v$，测量噪声为独立零均值高斯噪声，协方差为 $R\succ0$；`loops.KalmanFilter` 用 Joseph 形式写出 $P^+$，即 $(I-KC)P^-(I-KC)^\top+KRK^\top$。 |
| 卡尔曼预测 | $\hat x^-_{k+1}=A\hat x^+_k+Bu_k$；$P^-_{k+1}=AP^+_kA^\top+Q$ | $x_{k+1}=Ax_k+Bu_k+w_k$，过程噪声独立，均值为零，协方差为 $Q$；稳态的 $P^-$ 是以 $A^\top$ 代替 $A$、以 $C^\top$ 代替 $B$ 的 DARE 的解。 |
| 预测增益 | $L=AK$；$\hat x^-_{k+1}=A\hat x^-_k+Bu_k+L(y_k-C\hat x^-_k)$ | 同一个滤波器写成单一递推的形式；python-control 的 `dlqe` 返回的是 $L$，不是 $K$。 |
| 稳态下的随机游走滤波器 | $P^-=\tfrac12\big(Q+\sqrt{Q^2+4QR}\big)$，$K=P^-/(P^-+R)$；真实状态恒定时，测量噪声的标准差乘以 $\sqrt{K/(2-K)}$ | $x_{k+1}=x_k+w_k$，$y_k=x_k+v_k$；这个滤波器就是权重为 $K$ 的指数平滑，而 $K$ 只取决于 $Q/R$。 |
| 双状态例子中 LQG 的增益裕度 | 对每个输入增益 $m>1+1/(df)$ 都不稳定 | $\dot x=\begin{bmatrix}1&1\\0&1\end{bmatrix}x+\begin{bmatrix}0\\1\end{bmatrix}u$，$y=x_1$，$K=f(1,1)$，$L=d(1,1)^\top$，$f=2+\sqrt{4+q}$，$d=2+\sqrt{4+\sigma}$。 |
| 压缩形式的预测 | $X=S_xx_0+S_uU$；$S_u$ 的第 $(k,j)$ 块在 $j<k$ 时为 $A^{k-1-j}B$ | $X=(x_1,\dots,x_N)$，$U=(u_0,\dots,u_{N-1})$，$x_{k+1}=Ax_k+Bu_k$。 |
| 写成二次规划的 MPC 代价 | $J(U)=U^\top HU+2x_0^\top F^\top U+c$，$H=S_u^\top\bar QS_u+\bar R$，$F=S_u^\top\bar QS_x$ | $\bar Q$、$\bar R$ 为分块对角的权重，$Q_f$ 位于 $\bar Q$ 的最后一块；$R\succ0$ 且 $Q,Q_f\succeq0$ 时 $H$ 正定。 |
| 无约束 MPC 的增益 | $u_0=-K_Nx_0$，$K_N$ = $H^{-1}F$ 的前 $m$ 行 | 没有活跃约束；$K_N$ 等于从 $P_N=Q_f$ 出发运行 $N$ 步的里卡蒂递推的第一个增益。 |
| 输入界限的 KKT 条件 | $g=2(HU+Fx_0)$：内部 $g_i=0$，处于下界时 $g_i\ge0$，处于上界时 $g_i\le0$ | 盒约束上下界互异，且 $H$ 正定；这时这些条件确定唯一的极小点。 |
| 投影梯度步 | $U\leftarrow\operatorname{clip}\big(U-g/(2\lambda_{\max}(H))\big)$ | 盒约束非空且 $H\succ0$。当 $H$ 病态时，收敛可能很慢。 |
| 使 MPC 精确的终端代价 | $Q_f=P$（DARE）$\Rightarrow K_N=K$，对每个 $N$ 成立 | 无约束，或者无约束计划满足约束时。 |
| 由日志得到的已处理请求数 | $s_k=\lambda_k+q_{k-1}-q_k=\mu\,n_{k-d}$ | 队列为正时成立；用最小二乘拟合 $b=\mu$ 和纯时滞 $d$，$b=\sum n_{k-d}s_k/\sum n_{k-d}^2$。 |
| 采样的队列回路 | $L(z)=\mu C(z)z^{-41}/(1-z^{-1})\approx\mu C(s)e^{-40.5s}/s$ | 从申请副本到开始服务需要 31 个采样周期，指标延迟 10 个采样周期；累加和比积分超前半个采样。 |
| 带时滞的 PI：相位裕度 | $\text{相位裕度}=\pi/2-\omega_c\tau-\arctan\big(1/(\omega_cT_i)\big)$ | 积分型被控对象 $\mu e^{-s\tau}/s$，$C=k_p(1+1/(T_is))$；并且 $\mu k_p\sqrt{1+1/(\omega_cT_i)^2}=\omega_c$。 |
| 负载阶跃后的队列误差积分 | $\int e\,dt=\Delta\lambda/(\mu k_i)$ | 仅采用 PI 控制，且到达率阶跃后回路已达稳态。例中 $\mu=10$、$\Delta\lambda=30$、$k_i\approx4.3184\times10^{-6}$，误差积分为 694,694 请求·秒。 |
| 随机游走滤波器的增益 | $p=\tfrac12\big(q_w+\sqrt{q_w^2+4q_wr}\big)$，$K=p/(p+r)$ | 速率 $\lambda_{k+1}=\lambda_k+w_k$ 由带噪声的测量值估计；$K$ 只取决于 $q_w/r$。 |
