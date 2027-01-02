---
title: 状态反馈与观测器
part: 2
minutes: 90
needs: 模块 2、3 和 7；[线性代数，模块 9](../linear-algebra/module_09_ZH.html)
lead: 系统可控时，全状态反馈可以任意配置闭环极点。系统可观测时，观测器可以根据部分测量值估计完整状态。用两个矩阵的秩检验这两个条件，用 Ackermann 公式配置极点，用观测器估计状态，并平衡 Gymnasium 的小车倒立摆（CartPole），找出线性设计失效的角度。
goals:
  - 根据 `ctrb` 和 `obsv` 的秩判断可控性和可观测性，并解释秩亏有哪些后果，例如为什么共用功率指令时无法任意设定两个相同 CPU 的温差
  - 用 Ackermann 公式配置极点，并用它检验 `place`；构造误差按所选速率衰减的观测器，并依据分离原理把它与控制器分开设计
  - 只用小车位置和摆杆角度的测量值平衡小车倒立摆，在 Gymnasium 的非线性动力学上检验设计，并用数值方法估计观测器从零开始时它能恢复的最大初始角度：力不受限时为 41.75°，用 Gymnasium 的 10 N 时为 27.83°
---

到目前为止，大部分控制器只反馈一个测量输出：车速、队列或温度。对大多数被控对象，我们只能直接测到一部分状态。电机有转速和电流；小车上的摆杆有角度和角速度，小车有位置和速度。如果控制器知道整个状态 $x$，最简单的控制律就是一个矩阵，$u=-Kx$，闭环 $\dot x=(A-BK)x$ 的特征值就是 $A-BK$ 的特征值，而 $K$ 能移动它们。本课探讨它何时能把这些特征值移到任意位置，即可控性（controllability），以及怎样为指定的极点选择 $K$，即 Ackermann 公式（Ackermann's formula）和 python-control 的 `place`。当状态无法测量时，本课探讨怎样根据能测量的量估计它，即可观测性（observability）和观测器（observer）。依据分离原理（separation principle），控制器和观测器可以独立设计。最后一节把两者结合起来，用 Gymnasium 的 CartPole 动力学平衡小车倒立摆（CartPole），只用小车位置和摆杆角度的测量值，并找出线性设计在哪里不再奏效。

## 可控性与可观测性 {#rank}

如果输入能在有限时间内把状态从任意起点带到任意终点，系统就是**可控**的。这里假定输入不受限制。卡尔曼判据用一个矩阵就能判断这一点。时刻 $t$ 的状态为 $x(t)=e^{At}x_0+\int_0^te^{A(t-\tau)}Bu(\tau)\,d\tau$；由凯莱-哈密顿定理（Cayley–Hamilton theorem），从 $A^n$ 起 $A$ 的每个幂，从而 $e^{A(t-\tau)}$，都是 $I,A,\dots,A^{n-1}$ 的线性组合。所以无论输入如何变化，它引起的状态增量（上式中的积分项）都落在**可控性矩阵**（controllability matrix）各列张成的空间中：
$$
W_c=\begin{bmatrix}B&AB&\cdots&A^{n-1}B\end{bmatrix},
$$
当且仅当 $W_c$ 的秩为 $n$ 时，系统可控。如果秩更低，从零状态出发就有些状态无法到达。不可控部分的演化与输入 $u$ 无关，状态反馈也无法移动相应的极点。

如果能根据有限时间内的输出及已知的输入推算出初始状态，系统就是**可观测**的。先减去已知输入引起的零状态响应，包括可能存在的直通项 $Du$。用 $x$ 表示初始状态，则剩余输出及其各阶导数在零时刻的值为 $y=Cx$，$\dot y=CAx$，…，所以当且仅当**可观测性矩阵**（observability matrix）
$$
W_o=\begin{bmatrix}C\\CA\\\vdots\\CA^{n-1}\end{bmatrix}
$$
的秩为 $n$ 时，状态才被唯一确定。两个判据互为转置，$W_o(A,C)=W_c(A^{\mathsf T},C^{\mathsf T})^{\mathsf T}$，`loops.obsv` 就是这样计算的；这种**对偶性**（duality）将把观测器的设计变成控制器的设计。秩给出的是“是”或“否”的回答，`numpy.linalg.matrix_rank` 数出 $W_c$ 或 $W_o$ 中大于某个容差的奇异值个数，以此给出秩。一个方向有多难操控，则是程度问题。很小的奇异值是一个警告，但它的大小随时间和状态的单位而变。当 $W_c$ 满秩时，**可控性格拉姆矩阵**（controllability Gramian）$W_T=\int_0^T e^{At}BB^{\mathsf T}e^{A^{\mathsf T}t}\,dt$ 对每个 $T>0$ 都可逆。事实上，$v^{\mathsf T}W_Tv=\int_0^T\|v^{\mathsf T}e^{At}B\|^2\,dt$。若该值为零，由连续性可知被积函数恒为零。在零点对 $v^{\mathsf T}e^{At}B$ 逐阶求导，得到对所有 $k$ 都有 $v^{\mathsf T}A^kB=0$，满秩条件迫使 $v=0$。直接代入可知，输入 $u_*(t)=B^{\mathsf T}e^{A^{\mathsf T}(T-t)}W_T^{-1}x$ 使系统从零状态出发，在时刻 $T$ 到达 $x$。其他到达 $x$ 的输入与它之差 $v$ 满足 $\int_0^T e^{A(T-t)}Bv(t)\,dt=0$。所以 $\int_0^T u_*^{\mathsf T}v\,dt=0$，加上 $v$ 只会增加能量。最小能量为 $x^{\mathsf T}W_T^{-1}x$。若 $A$ 稳定，当 $T\to\infty$ 时该值趋于 $x^{\mathsf T}W^{-1}x$，其中 $W=\lim_{T\to\infty}W_T$。SciPy 的 `solve_continuous_lyapunov` 由 $AW+WA^{\mathsf T}=-BB^{\mathsf T}$ 求出 $W$。

::: example 电机的可控性与两种传感器下的可观测性
对直流电机，$A=\begin{bmatrix}-10&1\\-0.02&-2\end{bmatrix}$，$B=\begin{bmatrix}0\\2\end{bmatrix}$，所以 $W_c=\begin{bmatrix}0&2\\2&-4\end{bmatrix}$，行列式为 $-4$：秩为 2，可控。电压驱动电流，电流驱动转速。测量转速时，$C=\begin{bmatrix}1&0\end{bmatrix}$ 给出 $W_o=\begin{bmatrix}1&0\\-10&1\end{bmatrix}$，行列式为 1：可观测，因为电流体现在转速的导数中，$J\dot\omega=Ki-b\omega$。改为测量电流，则 $W_o=\begin{bmatrix}0&1\\-0.02&-2\end{bmatrix}$，行列式为 0.02：也可观测，但很微弱，因为转速只通过反电动势项进入电流的方程，系数为 $-K/L=-0.02$。
```check
A_mot = Matrix([[-10, 1], [-Rational(2, 100), -2]])
B_mot = Matrix([0, 2])
C_mot = Matrix([[1, 0]])
Wc_mot = Matrix.hstack(B_mot, A_mot*B_mot)
same(Wc_mot, Matrix([[0, 2], [2, -4]]))
same(Wc_mot.det(), -4)
Wo_mot = Matrix.vstack(C_mot, C_mot*A_mot)
same(Wo_mot, Matrix([[1, 0], [-10, 1]]))
same(Wo_mot.det(), 1)
Ci_mot = Matrix([[0, 1]])
Wi_mot = Matrix.vstack(Ci_mot, Ci_mot*A_mot)
same(Wi_mot, Matrix([[0, 1], [-Rational(2, 100), -2]]))
same(Wi_mot.det(), Rational(2, 100))
same(Rational(1, 100)/Rational(5, 10), Rational(2, 100))
```
:::

::: example 同一功率指令下的两个 CPU
两个相同的 CPU 封装，各自满足 $C_{th}\dot T=P-T/R$，$R=0.3$ K/W，$C_{th}=50$ J/K，由同一个功率指令驱动，两者共用一个功率上限。于是 $A=-\tfrac1{15}I$，$B=\tfrac1{50}\begin{bmatrix}1\\1\end{bmatrix}$，且 $AB=-\tfrac1{15}B$，所以 $W_c$ 的秩为 1。无论指令如何，温差 $d=T_1-T_2$ 都满足 $\dot d=-d/15$：你可以设定平均温度，却永远设定不了温差。给第二个封装换一个更差的散热器，$R=0.4$ K/W，时间常数为 20 s，则 $W_c=\begin{bmatrix}1/50&-1/750\\1/50&-1/1000\end{bmatrix}$ 的行列式为 $1/150{,}000$：秩为 2，可控。它的奇异值 0.02833 和 0.00024 相差 120 倍，但这个倍数取决于单位：时间以分钟计时为 27 倍。格拉姆矩阵的元素为 $b^2/(-a_i-a_j)$，即 $W=\begin{bmatrix}3/1000&3/875\\3/875&1/250\end{bmatrix}$，它给出了定论：以开尔文为单位，到达 $x=(1,-1)$ 所需的最小能量的极限是到达 $(1,1)$ 时的 97 倍。这里的温度和功率都是相对于工作点的偏移量，因此功率调节量可正可负。最优输入的能量范数相差 $\sqrt{97}$ 倍。共用一个功率指令无法让两个温度**保持**在相反的偏移上，因为稳态输入会使两个温度同向变化。
```check
A2_ = -Rational(1, 15)*eye(2)
B2_ = Rational(1, 50)*Matrix([1, 1])
same(A2_*B2_, -Rational(1, 15)*B2_)
same(Matrix.hstack(B2_, A2_*B2_).rank(), 1)
same(Rational(3, 10)*50, 15)
same(Rational(4, 10)*50, 20)
A2b_ = diag(-Rational(1, 15), -Rational(1, 20))
W2b_ = Matrix.hstack(B2_, A2b_*B2_)
same(W2b_, Matrix([[Rational(1, 50), -Rational(1, 750)], [Rational(1, 50), -Rational(1, 1000)]]))
same(W2b_.det(), Rational(1, 150000))
sv_ = sorted([sqrt(e) for e in (W2b_.T*W2b_).eigenvals().keys()], key=lambda e: -float(e))
rounds(sv_[0], "0.02833")
rounds(sv_[1], "0.00024")
rounds(sv_[0]/sv_[1], "120")
W2m_ = Matrix.hstack(60*B2_, 60*A2b_*60*B2_)   # time in minutes: A and B scale by 60
svm_ = sorted([sqrt(e) for e in (W2m_.T*W2m_).eigenvals().keys()], key=lambda e: -float(e))
rounds(svm_[0]/svm_[1], "27")
Wg_ = Matrix(2, 2, lambda i, j: Rational(1, 50)**2/(-A2b_[i, i] - A2b_[j, j]))
same(Wg_, Matrix([[Rational(3, 1000), Rational(3, 875)], [Rational(3, 875), Rational(1, 250)]]))
same(A2b_*Wg_ + Wg_*A2b_.T, -B2_*B2_.T)
en_ = lambda v: (v.T*Wg_.inv()*v)[0]
same(en_(Matrix([1, -1]))/en_(Matrix([1, 1])), 97)
rounds(sqrt(97), "10")
```
:::

## 极点配置与观测器 {#placement}

对于单输入的可控系统，恰好有一个 $K$ 使 $A-BK$ 具有选定的一组特征值 $p_1,\dots,p_n$（这组特征值在复共轭下封闭）。把想要的特征多项式记为 $\varphi(s)=(s-p_1)\cdots(s-p_n)$。**Ackermann 公式**给出增益：
$$
K=\begin{bmatrix}0&\cdots&0&1\end{bmatrix}W_c^{-1}\,\varphi(A).
$$
对 $n=2$，理由几行就能说清。$A_K=A-BK$ 的特征多项式为 $\varphi(s)=s^2+a_1s+a_0$，所以由凯莱-哈密顿定理，$\varphi(A_K)=0$。展开 $A_K^2=A^2-ABK-BKA_K$ 得
$$
\varphi(A)=W_c\begin{bmatrix}KA_K+a_1K\\K\end{bmatrix},
$$
所以 $W_c^{-1}\varphi(A)$ 的最后一行就是 $K$。$n$ 更大时只是多了些项，并没有新的思路。这个公式要对 $W_c$ 求逆，而当 $n$ 很大或被控对象接近不可控时，矩阵可能病态。python-control 的 `place` 封装了 SciPy 的 `place_poles`，采用 Tits 和 Yang（1996）的方法；这种方法适用于多输入的情形（这时许多增益都能配置出同样的极点），并尽量选择使闭环特征向量矩阵条件数较小的增益。对单输入，它返回的就是 Ackermann 公式的 $K$。它的文档字符串说明了一个限制：它不会在同一位置配置超过 $\operatorname{rank}B$ 次的极点，所以单输入下的重极点需要用 Ackermann 公式（代码示例演示了相应的报错，而练习 8.3 需要一个二重极点）。

把极点放在哪里，就是设计本身。稳定极点的实部决定相应模态的指数衰减速率。要加快恢复，往往需要提高增益、增大输入，也会放大更多噪声。极点偏离被控对象原有极点越远，通常代价就越大。模块 9 通过权衡这些代价来选择 $K$，而不是直接指定极点。

::: example 自动扩缩器的 PI 控制器就是状态反馈
给队列误差 $e=q-20$ 添加第二个状态，即它的积分 $w$，$\dot w=e$。在工作点附近，$\dot e=-\mu\tilde n$，其中 $\tilde n$ 是副本数的变化量。于是 $x=(e,w)$，$A=\begin{bmatrix}0&0\\1&0\end{bmatrix}$，$B=\begin{bmatrix}-\mu\\0\end{bmatrix}$，$W_c=\begin{bmatrix}-\mu&0\\0&-\mu\end{bmatrix}$，秩为 2。要求 $\varphi(s)=s^2+2\zeta\omega_ns+\omega_n^2$。由于 $A^2=0$，$\varphi(A)=2\zeta\omega_nA+\omega_n^2I$，Ackermann 公式给出 $K=-\tfrac1\mu\begin{bmatrix}2\zeta\omega_n&\omega_n^2\end{bmatrix}$。控制律 $\tilde n=-Kx=\tfrac{2\zeta\omega_n}\mu e+\tfrac{\omega_n^2}\mu w$ 是一个 PI 控制器，取 $\mu=10$、$\zeta=0.7$、$\omega_n=\sqrt{0.2}=0.447$ rad/s 时，$k_p=2\zeta\omega_n/\mu=0.0626$，$k_i=\omega_n^2/\mu=0.02$：正是模块 4 的控制器。积分作用就是对用误差积分扩展后的被控对象施加的状态反馈。
```check
mu_s, ze_, wn_ = symbols('mu_s ze_ wn_', positive=True)
Aq_ = Matrix([[0, 0], [1, 0]])
Bq_ = Matrix([-mu_s, 0])
Wq_ = Matrix.hstack(Bq_, Aq_*Bq_)
same(Wq_, Matrix([[-mu_s, 0], [0, -mu_s]]))
same(Aq_**2, zeros(2, 2))
phiA_ = Aq_**2 + 2*ze_*wn_*Aq_ + wn_**2*eye(2)
Kq_ = Matrix([[0, 1]])*Wq_.inv()*phiA_
same(Kq_, -Matrix([[2*ze_*wn_, wn_**2]])/mu_s)
ss_ = symbols('ss_')
same(expand((ss_*eye(2) - (Aq_ - Bq_*Kq_)).det()), expand(ss_**2 + 2*ze_*wn_*ss_ + wn_**2))
vals_ = {mu_s: 10, ze_: Rational(7, 10), wn_: sqrt(Rational(2, 10))}
rounds((2*ze_*wn_/mu_s).subs(vals_), "0.0626")
same((wn_**2/mu_s).subs(vals_), Rational(2, 100))
rounds(sqrt(Rational(2, 10)), "0.447")
```
:::

令 $y=Cx$，若有已知直通项 $Du$，先从测量值中扣除它。**观测器**估计状态的方法是：运行一个由同一输入驱动的模型副本，并根据副本预测的输出与测量输出之差修正它：
$$
\dot{\hat x}=A\hat x+Bu+L(y-C\hat x).
$$
用 $\dot x=Ax+Bu$ 减去这个式子：无论输入如何、状态怎样变化，估计误差 $e=x-\hat x$ 都满足 $\dot e=(A-LC)e$。选择 $L$，使 $A-LC$ 具有快速、稳定的极点，误差就会按这些极点的速率消失。由对偶性，$A-LC$ 的特征值就是 $A^{\mathsf T}-C^{\mathsf T}L^{\mathsf T}$ 的特征值，这是 $(A^{\mathsf T},C^{\mathsf T})$ 的状态反馈问题，所以在只有一个测量输出时，$L^{\mathsf T}$ 就是这一对矩阵的 Ackermann 增益；当且仅当系统可观测时，对任意选定的极点都存在 $L$。观测器通常要比控制器快几倍，因为控制器作用于估计值。能快到什么程度受测量噪声限制，因为 $L$ 会放大噪声；模块 10 的卡尔曼滤波器（Kalman filter）根据噪声本身选择 $L$。

::: example 估计电机电流的观测器
测量电机的转速，估计它的电流，观测器极点取 $-20$ 和 $-40$。设 $L=(l_1,l_2)$，$A-LC=\begin{bmatrix}-10-l_1&1\\-0.02-l_2&-2\end{bmatrix}$ 的特征多项式为 $s^2+(12+l_1)s+2(10+l_1)+0.02+l_2$。与 $(s+20)(s+40)=s^2+60s+800$ 比较系数，得 $l_1=48$，$l_2=683.98$。让观测器从转速正确、电流错 1 A 开始，$e(0)=(0,1)$。误差是 $e^{-20t}$ 和 $e^{-40t}$ 的混合，所以较快的部分消失后，它每四分之一秒缩小为原来的 $e^{-20\times0.25}=0.006738$；在 $t=0.25$ 到 0.5 s 之间，它缩小为原来的 0.006759，与预测的衰减因子相差约 0.3%。
```check
l1_, l2_, so_ = symbols('l1_ l2_ so_')
Lv_ = Matrix([l1_, l2_])
cpo_ = expand((so_*eye(2) - (A_mot - Lv_*C_mot)).det())
same(cpo_, expand(so_**2 + (12 + l1_)*so_ + 2*(10 + l1_) + Rational(2, 100) + l2_))
sol_ = solve([Eq(12 + l1_, 60), Eq(2*(10 + l1_) + Rational(2, 100) + l2_, 800)], [l1_, l2_])
same(sol_[l1_], 48)
same(sol_[l2_], Rational(68398, 100))
same(expand((so_ + 20)*(so_ + 40)), so_**2 + 60*so_ + 800)
Mo_ = A_mot - Matrix([48, Rational(68398, 100)])*C_mot
same(Mo_, Matrix([[-58, 1], [-684, -2]]))
e_at = lambda tt: (Mo_*tt).exp()*Matrix([0, 1])
ratio_ = sqrt(sum(v**2 for v in e_at(Rational(1, 2))))/sqrt(sum(v**2 for v in e_at(Rational(1, 4))))
rounds(ratio_, "0.006759")
rounds(exp(-5), "0.006738")
rounds((ratio_/exp(-5) - 1)*100, "0.3")
```
:::

当控制器使用估计值 $u=-K\hat x$ 时，被控对象满足 $\dot x=Ax-BK\hat x=(A-BK)x+BKe$，误差仍满足 $\dot e=(A-LC)e$。在坐标 $(x,e)$ 下，闭环矩阵是分块三角的，
$$
\begin{bmatrix}\dot x\\\dot e\end{bmatrix}=\begin{bmatrix}A-BK&BK\\0&A-LC\end{bmatrix}\begin{bmatrix}x\\e\end{bmatrix},
$$
所以它的全部特征值由 $A-BK$ 和 $A-LC$ 各自的特征值合并而成，重数也一并计入。这就是**分离原理**：设计 $K$ 时当作状态可以测量，设计 $L$ 时当作没有施加控制，两者组合起来，恰好具有两者各自的极点。它保证的是极点，而不是鲁棒性。模型误差会把两个设计重新耦合起来；模块 10 会讲到 Doyle 1978 年的结果：即使两半各自都是最优的，这种组合的裕度也可能任意小。

::: example 带观测器的电机
对电机，$K=\begin{bmatrix}24.99&-1\end{bmatrix}$ 把控制器的极点放在 $-5\pm5j$（练习 8.1 手工求出它），上面的观测器极点为 $-20$ 和 $-40$。以 $(x,\hat x)$ 为状态的闭环，$\dot x=Ax-BK\hat x$，$\dot{\hat x}=LCx+(A-BK-LC)\hat x$，特征多项式为 $(s^2+10s+50)(s+20)(s+40)$：极点为 $-5\pm5j$、$-20$ 和 $-40$，代码示例的数值计算也得到同样的结果。
```check
K_mot = Matrix([[Rational(2499, 100), -1]])
L_mot = Matrix([48, Rational(68398, 100)])
Acl_mot = Matrix.vstack(Matrix.hstack(A_mot, -B_mot*K_mot), Matrix.hstack(L_mot*C_mot, A_mot - B_mot*K_mot - L_mot*C_mot))
sc_ = symbols('sc_')
same(expand(Acl_mot.charpoly(sc_).as_expr()), expand((sc_**2 + 10*sc_ + 50)*(sc_ + 20)*(sc_ + 40)))
same_set(solve(sc_**2 + 10*sc_ + 50, sc_), [-5 + 5*I, -5 - 5*I])
```
:::

## 平衡小车倒立摆 {#cartpole}

Gymnasium 的 CartPole-v1（`gymnasium/envs/classic_control` 中的 `cartpole.py`）是一根铰接在小车上的摆杆，小车沿轨道移动：重力加速度 9.8 m/s²，小车 1.0 kg，摆杆 0.1 kg、半长 0.5 m，作用在小车上的力为 10 N。状态是小车的位置和速度以及摆杆的角度和角速度，$(x,\dot x,\theta,\dot\theta)$。环境以 $\tau=0.02$ s 的欧拉步推进状态，在摆杆倾斜超过 12° 或小车离开 $\pm2.4$ m 范围时结束一个回合（episode），并在每个回合开始时从 $\pm0.05$ 内均匀抽取全部四个变量。强化学习智能体只选择 10 N 推力的方向。这里的力是连续的，正如电机驱动的小车所能提供的那样，并在文中说明之处截断到 10 N。`loops.cartpole_f` 照搬的方程为
$$
\begin{aligned}
\ddot\theta&=\frac{g\sin\theta-T\cos\theta}{l\bigl(\tfrac43-\tfrac{m\cos^2\theta}{M+m}\bigr)},\\
\ddot x&=T-\frac{ml\,\ddot\theta\cos\theta}{M+m},
\end{aligned}
$$
其中 $T=(F+ml\dot\theta^2\sin\theta)/(M+m)$，小车质量为 $M$，摆杆质量为 $m$，半长为 $l$，力为 $F$。在竖直静止状态附近，$\sin\theta\approx\theta$，$\cos\theta\approx1$，$\dot\theta^2\approx0$，由此得到 `cartpole_linear` 的线性模型，线性化方法与模块 2 对摆所做的相同。

::: example 线性化的小车倒立摆
由 $M+m=1.1$ 和 $l\bigl(\tfrac43-\tfrac m{M+m}\bigr)=\tfrac12\bigl(\tfrac43-\tfrac1{11}\bigr)=\tfrac{41}{66}$，摆杆的方程为 $\ddot\theta=15.7756\,\theta-1.4634\,F$，系数来自 $9.8\times66/41$ 和 $-1/(1.1\times41/66)=-60/41$；小车的方程为 $\ddot x=-0.7171\,\theta+0.9756\,F$。$A$ 的特征值为 0、0 和 $\pm\sqrt{15.7756}=\pm3.9719$：在这个线性模型中，若不加干预，摆角的不稳定模态每 0.2518 s 增大为原来的 $e$ 倍。$W_c$ 的秩为 4，所以这一个力能控制全部四个状态。只测量角度时，$W_o$ 的秩为 2，因为 $x$ 和 $\dot x$ 都不出现在摆杆的方程中：位置或速度不同的小车，其摆杆的倾斜完全一样，所以角度分辨不出它们。只测量位置时秩为 4，两者都测量时也是。
```check
mt_, den_ = Rational(11, 10), Rational(1, 2)*(Rational(4, 3) - Rational(1, 10)/Rational(11, 10))
same(den_, Rational(41, 66))
ath_ = Rational(98, 10)/den_
bth_ = -1/(mt_*den_)
same(bth_, -Rational(60, 41))
ax_ = -Rational(1, 10)*Rational(1, 2)*ath_/mt_
bx_ = 1/mt_ - Rational(1, 10)*Rational(1, 2)*bth_/mt_
rounds(ath_, "15.7756")
rounds(bth_, "-1.4634")
rounds(ax_, "-0.7171")
same(bx_, Rational(40, 41))
rounds(bx_, "0.9756")
Acp_ = Matrix([[0, 1, 0, 0], [0, 0, ax_, 0], [0, 0, 0, 1], [0, 0, ath_, 0]])
Bcp_ = Matrix([0, bx_, 0, bth_])
same_set(list(Acp_.eigenvals().keys()), [0, sqrt(ath_), -sqrt(ath_)])
rounds(sqrt(ath_), "3.9719")
rounds(1/sqrt(ath_), "0.2518")
Wo_of = lambda Cm: Matrix.vstack(*[Cm*Acp_**i for i in range(4)])
same(Wo_of(Matrix([[0, 0, 1, 0]])).rank(), 2)
same(Wo_of(Matrix([[1, 0, 0, 0]])).rank(), 4)
same(Wo_of(Matrix([[1, 0, 0, 0], [0, 0, 1, 0]])).rank(), 4)
same(Matrix.hstack(*[Acp_**i*Bcp_ for i in range(4)]).rank(), 4)
```
:::

设计要求控制器极点位于 $-2$、$-3$、$-4$ 和 $-5$，最慢的极点时间常数为半秒；观测器极点快五倍，位于 $-10$、$-15$、$-20$ 和 $-25$。Ackermann 公式和 `place` 求出的连续增益一致（代码示例第 4 项），$K=(-8.3673,\,-10.7381,\,-64.8749,\,-16.7254)$，所以力为 $u=-Kx=8.37x+10.74\dot x+64.87\theta+16.73\dot\theta$。角度项把小车推到正在倒下的摆杆下方。位置项的符号可能出人意料。当摆杆竖直、小车静止在原点右侧时，控制器会把小车推向更右边。但它必须如此。小车只有先让摆杆朝原点倾斜，才能回到原点，而要让摆杆这样倾斜，小车就得先往远处走。从 0.5 m 处、摆杆竖直出发，小车先向外走到 0.5358 m，把摆杆倾斜到 $-0.0678$ rad，然后才回到原点。

代码按 Gymnasium 的节拍运行，每 $\tau=0.02$ s 一次。按模块 7 的做法，会用零阶保持离散化；但 Gymnasium 的 CartPole 本身就是离散系统，$x_{k+1}=x_k+\tau f(x_k,u_k)$，它的精确线性化是 $A_E=I+\tau A$ 和 $B_E=\tau B$：它这一步的雅可比矩阵与它们相差不超过 $8\times10^{-14}$，而零阶保持的 $e^{A\tau}$ 与 $A_E$ 相差可达 0.0032。所以采样设计把 $(A_E,B_E)$ 的极点配置在 $e^{p_i\tau}$：控制器的用 Ackermann 公式，观测器的用 `place`，因为有两个测量值时，观测器增益不再唯一。观测器是离散的，$\hat x_{k+1}=A_E\hat x_k+B_Eu_k+L(y_k-C\hat x_k)$，其中 $u_k=-K\hat x_k$；由离散时间中的分离原理，闭环的特征值就是选定的那八个。

::: example 线性化的 Gymnasium 步进
不稳定模态 $s=3.9719$ 在 Gymnasium 的步进中变为 $1+3.9719\times0.02=1.0794$，而零阶保持会给出 $e^{0.0794}=1.0827$。最慢的闭环极点 $s=-2$ 变为每步 $e^{-0.04}=0.9608$，最慢的观测器极点 $s=-10$ 变为 $e^{-0.2}=0.8187$：较快的模态消失后，估计误差按指数规律衰减，衰减率为 10 s⁻¹。
```check
rounds(1 + sqrt(ath_)*Rational(2, 100), "1.0794")
rounds(exp(sqrt(ath_)*Rational(2, 100)), "1.0827")
rounds(sqrt(ath_)*Rational(2, 100), "0.0794")
rounds(exp(-Rational(4, 100)), "0.9608")
rounds(exp(-Rational(2, 10)), "0.8187")
same(-Rational(2, 10)/Rational(2, 100), -10)
```
:::

接下来是关键的检验：在 Gymnasium 的非线性动力学上运行这个设计。从 0.01 rad 的小角度出发、观测器从零开始时，在第一秒内，观测器误差与线性模型的预测相差不超过 2%；在 0.5 到 1 s 之间，测得的衰减率为 10.2 s⁻¹，与最慢的观测器极点对应的 10 s⁻¹ 很接近。它最大的分量先增大，在 0.1 s 时达到 0.0496，因为观测器必须从角度的几个采样中推断角速度。从 0.1 rad（5.7°）出发，摆杆在 1.46 s 后与竖直方向相差不到 1°，小车的最大位移为 0.166 m；但在观测器仍有误差时，控制器短暂地要求 13.13 N，超过了 Gymnasium 的 10 N。基于零阶保持模型而不是 Gymnasium 自身步进构造的观测器和控制器，在 0.5 s 时的估计误差是前者的 4.3 倍，在 1 s 时是 179 倍，因为模型误差只会随状态以 2 s⁻¹ 的速率衰减，达不到观测器的 10 s⁻¹。建模时必须考虑实际系统的更新方式。

::: compute 秩、极点配置、观测器与平衡的小车倒立摆
第一个代码块是项目的 `loops.py` 中本课用到的部分，原样保留了名称：`as_ss` 和 `c2d_zoh`，被控对象 `thermal` 和 `dc_motor`，`ctrb`、`obsv`、`acker` 和 `place`，以及小车倒立摆的 `CARTPOLE`、`cartpole_f`、`cartpole_linear` 和 `jacobian`。它打印：(1) 电机和两个 CPU 的秩，与 `control.ctrb` 和 `control.obsv` 的对照，以及两个 CPU 的格拉姆矩阵；(2) 用 Ackermann 公式、`control.acker` 和 `place` 求出的自动扩缩器 PI 控制器；(3) 电机的控制器和观测器、观测器误差的衰减速率以及分离原理。第二个代码块新增 `gym_step`，即 Gymnasium 环境的一步；`balance`，即在它上面运行的基于观测器的控制器；`balanced`；以及 `largest_angle`，它以 1° 为步长扫描初始角度，检查扫描中每个更大的角度也都失败，然后二分，观测器或者从零开始，或者被告知初始状态。它打印：(4) 线性化的小车倒立摆、各个秩、用三种途径求出的连续增益以及采样设计；(5) 在 Gymnasium 动力学上的运行结果；(6) 力不受限和用 Gymnasium 的 10 N 时的最大初始角度。这些代码块不打印计时，运行约需 2 秒。
```python
import math

import numpy as np
import scipy.linalg as sla
import scipy.signal as sig

import control as ct

# ---- from loops.py: discretisation, plants, controllability, observers and pole placement, the cart-pole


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


def ctrb(A, B):
    """Controllability matrix [B, AB, ..., A^(n-1) B]."""
    A, B = np.atleast_2d(A), np.asarray(B, dtype=float).reshape(np.atleast_2d(A).shape[0], -1)
    blocks, M = [], B
    for _ in range(A.shape[0]):
        blocks.append(M)
        M = A @ M
    return np.hstack(blocks)


def obsv(A, C):
    """Observability matrix [C; CA; ...; C A^(n-1)]."""
    return ctrb(np.asarray(A).T, np.asarray(C, dtype=float).reshape(-1, np.atleast_2d(A).shape[0]).T).T


def acker(A, B, desired):
    """Ackermann's formula for a single-input system: K = [0 ... 0 1] Wc^-1 phi(A), where phi is the
    polynomial with the desired closed-loop poles, so that A - B K has exactly those eigenvalues."""
    A = np.atleast_2d(np.asarray(A, dtype=float))
    n = A.shape[0]
    coeffs = np.real(np.poly(desired))
    phi = sum(c * np.linalg.matrix_power(A, n - i) for i, c in enumerate(coeffs))
    e_last = np.zeros((1, n))
    e_last[0, -1] = 1
    return e_last @ np.linalg.solve(ctrb(A, B), phi)


def place(A, B, desired):
    """Pole placement by SciPy's robust method (scipy.signal.place_poles), as python-control's place does."""
    return sig.place_poles(np.asarray(A, dtype=float), np.asarray(B, dtype=float), desired).gain_matrix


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


def jacobian(f, x0, u0, eps=1e-6):
    """Numerical linearisation of dx/dt = f(x, u) about (x0, u0) by central differences: A, B."""
    x0 = np.asarray(x0, dtype=float)
    n = len(x0)
    A = np.empty((n, n))
    for i in range(n):
        dx = np.zeros(n)
        dx[i] = eps
        A[:, i] = (f(x0 + dx, u0) - f(x0 - dx, u0)) / (2 * eps)
    B = ((f(x0, u0 + eps) - f(x0, u0 - eps)) / (2 * eps)).reshape(n, 1)
    return A, B


np.set_printoptions(precision=4, suppress=True)
rank = np.linalg.matrix_rank
sv = lambda M: np.linalg.svd(M, compute_uv=False)

print("1. Controllability and observability, against control.ctrb and control.obsv")
A, B, C = dc_motor()
Wc, Wo, Wi = ctrb(A, B), obsv(A, C), obsv(A, [[0.0, 1.0]])
agree = np.allclose(Wc, ct.ctrb(A, B)) and np.allclose(Wo, ct.obsv(A, C))
print(f"   DC motor: Wc {Wc.tolist()}, rank {rank(Wc)}; from the speed Wo {Wo.tolist()}, rank {rank(Wo)}; "
      f"from the current rank {rank(Wi)}, det {np.linalg.det(Wi):.2f}; python-control agrees: {agree}")
a1, b1 = thermal()[0].item(), thermal()[1].item()
for label, R2 in (("identical", 0.3), ("the second at R = 0.4 K/W", 0.4)):
    A2 = np.diag([a1, thermal(R=R2)[0].item()])
    B2 = np.array([[b1], [thermal(R=R2)[1].item()]])
    W2 = ctrb(A2, B2)
    s2 = sv(W2)
    print(f"   two CPUs, one power command, {label}: rank {rank(W2)}, singular values {s2.round(5).tolist()}"
          + (f", ratio {s2[0] / s2[1]:.0f}" if rank(W2) == 2 else ""))
    if rank(W2) == 2:
        G2 = sla.solve_continuous_lyapunov(A2, -B2 @ B2.T)          # controllability Gramian
        energy = lambda v: v @ np.linalg.solve(G2, v)                 # least input energy to reach v
        print(f"      Gramian {G2.round(6).tolist()}; energy to reach (1, -1) K over energy to reach (1, 1) K: "
              f"{energy(np.array([1.0, -1.0])) / energy(np.array([1.0, 1.0])):.2f}")

print("2. The PI autoscaler as state feedback: state (queue error, its integral), input replicas")
mu, zeta, wn = 10.0, 0.7, math.sqrt(10.0 * 0.02)
Aq, Bq = np.array([[0.0, 0.0], [1.0, 0.0]]), np.array([[-mu], [0.0]])
poles_q = np.roots([1, 2 * zeta * wn, wn ** 2])
Kq = acker(Aq, Bq, poles_q)
print(f"   rank {rank(ctrb(Aq, Bq))}; acker K {Kq.round(4).tolist()}, control.acker {np.round(ct.acker(Aq, Bq, poles_q), 4).tolist()}, "
      f"place {place(Aq, Bq, poles_q).round(4).tolist()}: n = {-Kq[0, 0]:.4f} e + {-Kq[0, 1]:.4f} * integral")

print("3. The motor: pole placement, an observer from the speed, and the separation principle")
Km = acker(A, B, [-5 + 5j, -5 - 5j])
Lm = acker(A.T, C.T, [-20.0, -40.0]).T                       # duality: an observer gain is a gain for (A', C')
print(f"   K {Km.round(4).tolist()} (control.place {np.round(ct.place(A, B, [-5 + 5j, -5 - 5j]), 4).tolist()}); "
      f"L {Lm.ravel().round(4).tolist()} (control.place {np.round(ct.place(A.T, C.T, [-20.0, -40.0]).T.ravel(), 4).tolist()})")
try:
    place(A, B, [-5.0, -5.0])
except ValueError as err:
    print(f"   a double pole at -5: place raises ValueError ({err}); acker gives {acker(A, B, [-5.0, -5.0]).round(4).tolist()}")
e0 = np.array([0.0, 1.0])                                    # speed known, current wrong by 1 A
err = lambda t: np.linalg.norm(sla.expm((A - Lm @ C) * t) @ e0)
print(f"   observer error |e(t)|: t = 0.1 {err(0.1):.4f}, 0.25 {err(0.25):.6f}, 0.5 {err(0.5):.4e}; "
      f"|e(0.5)|/|e(0.25)| = {err(0.5) / err(0.25):.6f}, exp(-20 x 0.25) = {math.exp(-5):.6f}")
Acl = np.block([[A, -B @ Km], [Lm @ C, A - B @ Km - Lm @ C]])  # state (x, x_hat), u = -K x_hat
print(f"   closed loop with the observer: eigenvalues {np.round(np.sort_complex(np.linalg.eigvals(Acl)), 4).tolist()}")
```
```output
1. Controllability and observability, against control.ctrb and control.obsv
   DC motor: Wc [[0.0, 2.0], [2.0, -4.0]], rank 2; from the speed Wo [[1.0, 0.0], [-10.0, 1.0]], rank 2; from the current rank 2, det 0.02; python-control agrees: True
   two CPUs, one power command, identical: rank 1, singular values [0.02835, 0.0]
   two CPUs, one power command, the second at R = 0.4 K/W: rank 2, singular values [0.02833, 0.00024], ratio 120
      Gramian [[0.003, 0.003429], [0.003429, 0.004]]; energy to reach (1, -1) K over energy to reach (1, 1) K: 97.00
2. The PI autoscaler as state feedback: state (queue error, its integral), input replicas
   rank 2; acker K [[-0.0626, -0.02]], control.acker [-0.0626, -0.02], place [[-0.0626, -0.02]]: n = 0.0626 e + 0.0200 * integral
3. The motor: pole placement, an observer from the speed, and the separation principle
   K [[24.99, -1.0]] (control.place [[24.99, -1.0]]); L [48.0, 683.98] (control.place [48.0, 683.98])
   a double pole at -5: place raises ValueError (at least one of the requested pole is repeated more than rank(B) times); acker gives [[12.49, -1.0]]
   observer error |e(t)|: t = 0.1 0.2407, 0.25 0.012766, 0.5 8.6288e-05; |e(0.5)|/|e(0.25)| = 0.006759, exp(-20 x 0.25) = 0.006738
   closed loop with the observer: eigenvalues [(-40+0j), (-20+0j), (-5-5j), (-5+5j)]
```
```python
# ---- new in this lesson: the cart-pole balanced by an observer-based controller, on Gymnasium's dynamics

H = CARTPOLE["tau"]                                          # Gymnasium's step, 0.02 s, is the sample period
C_CP = np.array([[1.0, 0.0, 0.0, 0.0], [0.0, 0.0, 1.0, 0.0]])   # measured: cart position and pole angle


def gym_step(x, u):
    """One step of Gymnasium's CartPole with force u: explicit Euler over tau, as its 'euler' integrator does."""
    return x + H * cartpole_f(x, u)


def balance(K, L, Ad, Bd, x0, steps=500, umax=math.inf, xh0=None):
    """Run u_k = -K x_hat_k, clipped to +/- umax, on Gymnasium's dynamics, with the observer
    x_hat_(k+1) = Ad x_hat_k + Bd u_k + L (y_k - C x_hat_k) started at xh0 (default zero). Returns the
    states, the estimates and the forces, or stops early if the pole passes the horizontal."""
    x = np.asarray(x0, dtype=float)
    xh = np.zeros(4) if xh0 is None else np.asarray(xh0, dtype=float)
    xs, xhs, us = [], [], []
    for _ in range(steps):
        u = float(np.clip(-(K @ xh).item(), -umax, umax))
        xs.append(x), xhs.append(xh), us.append(u)
        x, xh = gym_step(x, u), Ad @ xh + Bd[:, 0] * u + L @ (C_CP @ x - C_CP @ xh)
        if abs(x[2]) > math.pi / 2:
            break
    return np.array(xs + [x]), np.array(xhs + [xh]), np.array(us)


def balanced(K, L, Ad, Bd, theta0, umax=math.inf, told=False):
    """True if, from rest at angle theta0, the pole is upright (within 0.001 rad) and the cart home (within
    0.01 m) after 10 s, without the pole ever passing the horizontal. The observer starts at zero, or at the
    true state if told."""
    x0 = [0.0, 0.0, theta0, 0.0]
    xs, _, us = balance(K, L, Ad, Bd, x0, umax=umax, xh0=x0 if told else None)
    return len(us) == 500 and abs(xs[-1, 2]) < 1e-3 and abs(xs[-1, 0]) < 1e-2


def largest_angle(K, L, Ad, Bd, umax=math.inf, told=False):
    """The largest initial angle (degrees) from which the loop balances: a scan in steps of 1 degree finds
    the first failure, a check that no larger angle on the scan succeeds, then bisection to 0.001 degree."""
    grid = np.arange(1, 90)
    ok = [balanced(K, L, Ad, Bd, math.radians(g), umax, told) for g in grid]
    first = int(np.argmin(ok))
    assert not any(ok[first:]), "the region of success is not an interval on the scan"
    lo, hi = float(grid[first - 1]), float(grid[first])
    while hi - lo > 1e-3:
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if balanced(K, L, Ad, Bd, math.radians(mid), umax, told) else (lo, mid)
    return lo


print("4. The cart-pole, linearised about upright rest")
Acp, Bcp = cartpole_linear()
Aj, Bj = jacobian(lambda x, u: cartpole_f(x, u), np.zeros(4), 0.0)
print(f"   A rows 2 and 4: {Acp[1].round(4).tolist()}, {Acp[3].round(4).tolist()}; B {Bcp.ravel().round(4).tolist()}; "
      f"largest difference from the numerical Jacobian {max(abs(Acp - Aj).max(), abs(Bcp - Bj).max()):.1e}")
print(f"   eigenvalues {np.sort(np.linalg.eigvals(Acp).real).round(4).tolist()}; rank of Wc {rank(ctrb(Acp, Bcp))}; "
      f"rank of Wo measuring x {rank(obsv(Acp, C_CP[:1]))}, theta {rank(obsv(Acp, C_CP[1:]))}, both {rank(obsv(Acp, C_CP))}")
p_ctrl, p_obs = np.array([-2.0, -3.0, -4.0, -5.0]), np.array([-10.0, -15.0, -20.0, -25.0])
Kc = acker(Acp, Bcp, p_ctrl)
print(f"   continuous K (acker) {Kc.round(4).tolist()}")
print(f"      place {place(Acp, Bcp, p_ctrl).round(4).tolist()}, control.place {np.round(ct.place(Acp, Bcp, p_ctrl), 4).tolist()}")
Ae, Be = np.eye(4) + H * Acp, H * Bcp                         # Gymnasium's step, linearised
Ag, Bg = jacobian(gym_step, np.zeros(4), 0.0)
Az, Bz = c2d_zoh(Acp, Bcp, H)
print(f"   Gymnasium's step linearised: I + hA and hB, against the Jacobian of gym_step {max(abs(Ae - Ag).max(), abs(Be - Bg).max()):.0e}; "
      f"against the hold's model {abs(Az - Ae).max():.4f}")
Kd = acker(Ae, Be, np.exp(p_ctrl * H))
Ld = place(Ae.T, C_CP.T, np.exp(p_obs * H)).T
Acl = np.block([[Ae, -Be @ Kd], [Ld @ C_CP, Ae - Be @ Kd - Ld @ C_CP]])
eig_cl = np.sort(np.linalg.eigvals(Acl).real)
want = np.sort(np.exp(np.concatenate([p_ctrl, p_obs]) * H))
print(f"   sampled design, poles at exp(p h): K {Kd.round(4).tolist()}")
print(f"      closed loop with the observer: largest distance of its eigenvalues from exp(p h) {abs(eig_cl - want).max():.0e}")

print("5. On Gymnasium's dynamics, cart at rest, observer starting at zero")
th0 = 0.01
xs, xhs, us = balance(Kd, Ld, Ae, Be, [0.0, 0.0, th0, 0.0])
e_lin = [np.array([0.0, 0.0, th0, 0.0])]
for _ in range(50):
    e_lin.append((Ae - Ld @ C_CP) @ e_lin[-1])
print(f"   observer error from {th0} rad, largest component:   t     run        linear model")
for k in (0, 5, 10, 25, 50):
    print(f"                                                   {k * H:4.2f}   {abs(xs[k] - xhs[k]).max():.3e}   {abs(e_lin[k]).max():.3e}")
print(f"   decay between 0.5 and 1 s: {math.log(abs(e_lin[50]).max() / abs(e_lin[25]).max()) / 0.5:.1f} per second")
xs, xhs, us = balance(Kd, Ld, Ae, Be, [0.0, 0.0, 0.1, 0.0])
t = np.arange(len(xs)) * H
inside = np.nonzero(np.abs(xs[:, 2]) > math.radians(1))[0]
print(f"   from 0.1 rad (5.7 degrees): peak force {abs(us).max():.2f} N at t = {t[np.argmax(abs(us))]:.2f} s; "
      f"cart out to {xs[:, 0].max():.3f} m; within 1 degree from t = {t[inside[-1] + 1]:.2f} s")
print(f"      after 10 s: cart {abs(xs[-1, 0]):.0e} m, angle {abs(xs[-1, 2]):.0e} rad; "
      f"observer error at 0.5 s {abs(xs[25] - xhs[25]).max():.3e} (linear model {10 * abs(e_lin[25]).max():.3e})")
xs2, _, _ = balance(Kd, Ld, Ae, Be, [0.5, 0.0, 0.0, 0.0], xh0=[0.5, 0.0, 0.0, 0.0])
print(f"   from the cart at 0.5 m, pole upright, observer told: the cart first moves out to {xs2[:, 0].max():.4f} m at "
      f"t = {np.argmax(xs2[:, 0]) * H:.2f} s, tilting the pole to {xs2[:, 2].min():.4f} rad, then comes home")
Kz, Lz = acker(Az, Bz, np.exp(p_ctrl * H)), place(Az.T, C_CP.T, np.exp(p_obs * H)).T
xs3, xhs3, _ = balance(Kz, Lz, Az, Bz, [0.0, 0.0, th0, 0.0])
print(f"   designed on the hold's model instead: observer error from {th0} rad {abs(xs3[25] - xhs3[25]).max():.3e} at 0.5 s, "
      f"{abs(xs3[50] - xhs3[50]).max():.3e} at 1 s")

print("6. The largest initial angle the design balances on Gymnasium's dynamics")
for umax in (math.inf, CARTPOLE["force"]):
    deg = largest_angle(Kd, Ld, Ae, Be, umax)
    xs, _, us = balance(Kd, Ld, Ae, Be, [0.0, 0.0, math.radians(deg), 0.0], umax=umax)
    print(f"   force limit {umax:4} N: {deg:.2f} degrees; there the force peaks at {abs(us).max():.1f} N "
          f"and the cart travels {abs(xs[:, 0]).max():.2f} m; with the observer told the initial state "
          f"{largest_angle(Kd, Ld, Ae, Be, umax, told=True):.2f} degrees")
```
```output
4. The cart-pole, linearised about upright rest
   A rows 2 and 4: [0.0, 0.0, -0.7171, 0.0], [0.0, 0.0, 15.7756, 0.0]; B [0.0, 0.9756, 0.0, -1.4634]; largest difference from the numerical Jacobian 3.8e-12
   eigenvalues [-3.9719, 0.0, 0.0, 3.9719]; rank of Wc 4; rank of Wo measuring x 4, theta 2, both 4
   continuous K (acker) [[-8.3673, -10.7381, -64.8749, -16.7254]]
      place [[-8.3673, -10.7381, -64.8749, -16.7254]], control.place [[-8.3673, -10.7381, -64.8749, -16.7254]]
   Gymnasium's step linearised: I + hA and hB, against the Jacobian of gym_step 8e-14; against the hold's model 0.0032
   sampled design, poles at exp(p h): K [[-7.2808, -9.6383, -60.6743, -15.6332]]
      closed loop with the observer: largest distance of its eigenvalues from exp(p h) 8e-11
5. On Gymnasium's dynamics, cart at rest, observer starting at zero
   observer error from 0.01 rad, largest component:   t     run        linear model
                                                   0.00   1.000e-02   1.000e-02
                                                   0.10   4.960e-02   4.960e-02
                                                   0.20   2.058e-02   2.058e-02
                                                   0.50   8.794e-04   8.768e-04
                                                   1.00   5.323e-06   5.411e-06
   decay between 0.5 and 1 s: -10.2 per second
   from 0.1 rad (5.7 degrees): peak force 13.13 N at t = 0.04 s; cart out to 0.166 m; within 1 degree from t = 1.46 s
      after 10 s: cart 5e-09 m, angle 3e-09 rad; observer error at 0.5 s 1.136e-02 (linear model 8.768e-03)
   from the cart at 0.5 m, pole upright, observer told: the cart first moves out to 0.5358 m at t = 0.30 s, tilting the pole to -0.0678 rad, then comes home
   designed on the hold's model instead: observer error from 0.01 rad 3.823e-03 at 0.5 s, 9.539e-04 at 1 s
6. The largest initial angle the design balances on Gymnasium's dynamics
   force limit  inf N: 41.75 degrees; there the force peaks at 95.7 N and the cart travels 1.80 m; with the observer told the initial state 47.22 degrees
   force limit 10.0 N: 27.83 degrees; there the force peaks at 10.0 N and the cart travels 1.70 m; with the observer told the initial state 30.05 degrees
```
:::

从静止出发、观测器从零开始，每隔一度扫描再做二分搜索，估计出恢复极限为 41.75°（力不受限）和 27.83°（力限于 10 N）。成功要求摆杆始终在水平线以上，且 10 s 后偏离直立不到 0.001 rad、小车距原点不到 0.01 m。有限次测试可能漏掉很窄的成功或失败区间。Gymnasium 的回合从 0.05 rad（2.9°）以内开始，到 12° 结束，都远在这两个上限之内。如果把初始状态告诉观测器，它从正确的值开始，上限升到 47.22° 和 30.05°，所以初始估计误差使可恢复的最大角度减小了几度。其余的限制来自线性模型。在 41.75° 时，模块 2 的方程中，分子里的力项多出因子 $\cos\theta=0.746$，重力项 $\sin\theta$ 比 $\theta$ 小 8.6%。分母也有变化，直立时的分母除以倾斜时的分母得 $(4/3-1/11)/(4/3-\cos^2\theta/11)\approx0.969$。所以每牛顿产生的角加速度只有线性预测的 $0.723$ 倍。观测器运行的也是同一个线性模型，所以它的估计同样有误，而且恰恰是在控制器最依赖它的时候。接近上限时，力达到 95.7 N，小车摆动 1.80 m，所以真实的轨道和电机会更早地终止这次尝试。模块 9 在同一个线性模型上用优化来设计增益，而不是指定极点。
```check
rounds(cos(Rational(4175, 100)*pi/180), "0.746")
ctilt_ = cos(Rational(4175, 100)*pi/180)
inertia_ratio_ = (Rational(4,3)-Rational(1,11))/(Rational(4,3)-ctilt_**2/11)
rounds(inertia_ratio_, "0.969")
rounds(ctilt_*inertia_ratio_, "0.723")
rounds((1 - sin(Rational(4175, 100)*pi/180)/(Rational(4175, 100)*pi/180))*100, "8.6")
rounds(Rational(5, 100)*180/pi, "2.9")
rounds(Rational(1, 10)*180/pi, "5.7")
rounds(Float("3.823e-3")/Float("8.794e-4"), "4.3")
rounds(Float("9.539e-4")/Float("5.323e-6"), "179")
```

## 本站相关内容 {#elsewhere}

[线性代数，模块 9](../linear-algebra/module_09_ZH.html#eigenpairs) 介绍了极点配置所移动的特征值，[其中关于对角化的一节](../linear-algebra/module_09_ZH.html#diagonalisation)介绍了坐标变换，分离原理的分块三角形式这类论证就以它为基础。[微积分，模块 13](../calculus/module_13_ZH.html#euler) 介绍了欧拉步，Gymnasium 正是用它推进小车倒立摆。[强化学习，模块 2](../rl/module_02_ZH.html#mdp) 用马尔可夫性质定义状态：状态携带了未来所依赖的一切；观测器则根据本身不具备这种性质的测量值重建这样的状态。在本系列中，模块 2 在竖直位置附近对摆做了线性化；模块 4 设计了 PI 自动扩缩器，本课第二节重新推导了它；[模块 7](module_07_ZH.html#zoh) 用零阶保持离散化被控对象，并说明了极点为什么变为 $e^{sh}$；模块 9 通过最小化代价来选择增益；模块 10 根据噪声选择观测器增益，即卡尔曼滤波器。

## 练习 {#exercises}

:::: exercise 手工求电机的增益，并加入设定值 {#ex-8-1} ★
(a) 通过比较 $\det(sI-A+BK)$ 的系数，求使闭环极点位于 $-5\pm5j$ 的电机增益 $K$。(b) 取 $u=-Kx+k_rr$，选择 $k_r$，使转速稳定在 $r$。(c) 当 $r=1$ rad/s 时，稳态电流和电压是多少？它们与电机自身的方程一致吗？
::: solution
(a) $A-BK=\begin{bmatrix}-10&1\\-0.02-2k_1&-2-2k_2\end{bmatrix}$，所以 $\det(sI-A+BK)=s^2+(12+2k_2)s+20+20k_2+0.02+2k_1$。与 $s^2+10s+50$ 比较系数，得 $k_2=-1$，$k_1=24.99$。

(b) 这时 $A-BK=\begin{bmatrix}-10&1\\-50&0\end{bmatrix}$，从 $r$ 到转速的静态增益为 $-C(A-BK)^{-1}Bk_r=0.04\,k_r$，所以 $k_r=25$。

(c) 稳态时 $\omega=1$，记电机常数为 $k_m=0.01$，由 $J\dot\omega=k_m i-b\omega=0$ 得 $i=b\omega/k_m=10$ A。控制律给出 $u=-24.99\times1+1\times10+25=10.01$ V，而电机的电气方程在稳态时要求 $Ri+k_m\omega=10+0.01=10.01$ V：两者一致。
```check
k1_, k2_, s81_ = symbols('k1_ k2_ s81_')
Kk_ = Matrix([[k1_, k2_]])
cp81_ = expand((s81_*eye(2) - (A_mot - B_mot*Kk_)).det())
same(cp81_, expand(s81_**2 + (12 + 2*k2_)*s81_ + 20 + 20*k2_ + Rational(2, 100) + 2*k1_))
same(solve([Eq(12 + 2*k2_, 10), Eq(20 + 20*k2_ + Rational(2, 100) + 2*k1_, 50)], [k1_, k2_]), {k1_: Rational(2499, 100), k2_: -1})
Acl81_ = A_mot - B_mot*K_mot
same(Acl81_, Matrix([[-10, 1], [-50, 0]]))
dc81_ = (-C_mot*Acl81_.inv()*B_mot)[0]
same(dc81_, Rational(4, 100))
same(1/dc81_, 25)
same(Rational(1, 10)*1/Rational(1, 100), 10)
same(-Rational(2499, 100)*1 + 1*10 + 25, Rational(1001, 100))
same(1*10 + Rational(1, 100)*1, Rational(1001, 100))
```
:::
::::

:::: exercise 用一个传感器观测小车 {#ex-8-2} ★★
(a) 证明只测量摆杆角度时，有两个状态不可观测。是哪两个？为什么？(b) 只测量小车位置，用 $(A^{\mathsf T},C^{\mathsf T})$ 的 Ackermann 公式求出把 $A-LC$ 的极点放在 $-10$、$-15$、$-20$ 和 $-25$ 的观测器增益。(c) 这个增益的大小说明使用这个观测器会怎样？
::: solution
(a) 取 $C=\begin{bmatrix}0&0&1&0\end{bmatrix}$，$W_o$ 的各行为 $(0,0,1,0)$、$(0,0,0,1)$、$(0,0,15.7756,0)$ 和 $(0,0,0,15.7756)$：秩为 2。小车的位置和速度从不进入摆杆的方程，这个方程只涉及角度和力，所以位置不同或速度不同的两辆小车会产生同样的角度记录。观测器永远无法修正它对小车位置的估计。

(b) 把 Ackermann 公式转置，得 $L=\varphi(A)W_o^{-1}e_4$，其中 $e_4$ 为第 4 个标准基向量。取目标多项式

$$
\varphi(s)=(s+10)(s+15)(s+20)(s+25).
$$

代入后得到以下增益，数值经四舍五入。

$$
L\approx\begin{bmatrix}70\\1{,}790.8\\-28{,}385\\-143{,}989\end{bmatrix}.
$$

(c) 角度只能从小车的加速度推断，而角度对加速度的影响只通过系数 $-0.7171$，与测得的位置隔着两次求导。所以增益很大：1 mm 的位置误差会使角速度估计的变化率改变 144 rad/s²，测量噪声也被放大同样多。可观测不等于观测得好。像代码示例中的设计那样同时测量角度，工作就容易得多。
```check
Ct_ = Matrix([[0, 0, 1, 0]])
same(Wo_of(Ct_), Matrix([[0, 0, 1, 0], [0, 0, 0, 1], [0, 0, ath_, 0], [0, 0, 0, ath_]]))
same(Wo_of(Ct_).rank(), 2)
Cx_ = Matrix([[1, 0, 0, 0]])
s82_ = symbols('s82_')
phi82_ = Poly(expand((s82_ + 10)*(s82_ + 15)*(s82_ + 20)*(s82_ + 25)), s82_).all_coeffs()
phiA82_ = zeros(4, 4)
for i82_, c82_ in enumerate(phi82_):
    phiA82_ += c82_*Acp_**(4 - i82_)
L82_ = phiA82_*Wo_of(Cx_).inv()*Matrix([0, 0, 0, 1])
same_set(list((Acp_ - L82_*Cx_).eigenvals().keys()), [-10, -15, -20, -25])
same(L82_[0], 70)
rounds(L82_[1], "1790.8")
rounds(L82_[2], "-28385")
rounds(L82_[3], "-143989")
rounds(-L82_[3]/1000, "144")
```
:::
::::

:::: exercise 采样电机的无差拍控制 {#ex-8-3} ★★★
用零阶保持以 $h=0.1$ s 对电机采样（模块 7），把两个离散极点都放在 $z=0$。(a) 用 Ackermann 公式求 $K$，并证明从任何初始状态出发，状态都在两步内到达零。(b) 为什么 `place` 做不到？(c) 从 $\omega=1$、$i=0$ 出发，它施加什么电压？这说明无差拍控制有什么特点？
::: solution
(a) 取 $\varphi(z)=z^2$，$K=\begin{bmatrix}0&1\end{bmatrix}W_c^{-1}A_d^2=\begin{bmatrix}18.99&5.83\end{bmatrix}$，其中 $W_c=\begin{bmatrix}B_d&A_dB_d\end{bmatrix}$。闭环矩阵 $A_d-B_dK$ 的特征多项式为 $z^2$，所以由凯莱-哈密顿定理，$(A_d-B_dK)^2=0$，对每个 $x_0$ 都有 $x_2=(A_d-B_dK)^2x_0=0$。在映射 $z=e^{sh}$ 下，有限的连续极点无法映到原点。固定 $h>0$，当 $\operatorname{Re}s\to-\infty$ 时，$z$ 才趋于零。模块 7 中理想化的比例更新规则也是无差拍的。

(b) 单输入下 0 处的二重极点，等于要求 `place` 在同一位置放两次极点，超过了 $\operatorname{rank}B=1$ 次，它会以 `ValueError` 拒绝，代码示例对 $-5$ 处的二重极点展示了这一点。Ackermann 公式接受任何多项式。

(c) $u_0=-18.99$ V，$u_1=15.55$ V，此后状态为零，输入也为零。要在 0.2 s 内让电机停下，需要先后施加幅值约为 19 V、方向相反的电压，而让它保持在 1 rad/s 只需要 10.01 V（练习 8.1）。无差拍设计用输入换取速度，电压限幅或测量噪声都会破坏它；更长的采样周期能降低电压，但会延长调节时间。
```check
Mb83_ = Matrix([[-10, 1, 0], [-Rational(2, 100), -2, 2], [0, 0, 0]])
E83_ = (Mb83_*Rational(1, 10)).exp().evalf(40)
Ad83_, Bd83_ = E83_[:2, :2], E83_[:2, 2]
Wc83_ = Matrix.hstack(Bd83_, Ad83_*Bd83_)
K83_ = Matrix([[0, 1]])*Wc83_.inv()*Ad83_**2
rounds(K83_[0], "18.99")
rounds(K83_[1], "5.83")
Acl83_ = Ad83_ - Bd83_*K83_
holds(max(abs(v) for v in Acl83_**2) < 1e-25)
x0_83 = Matrix([1, 0])
u0_83 = -(K83_*x0_83)[0]
x1_83 = Ad83_*x0_83 + Bd83_*u0_83
u1_83 = -(K83_*x1_83)[0]
rounds(u0_83, "-18.99")
rounds(u1_83, "15.55")
holds(max(abs(v) for v in Ad83_*x1_83 + Bd83_*u1_83) < 1e-25)
```
:::
::::

## 自测 {#quiz}

```quiz
? 两个相同的 CPU 封装共用一个功率指令。秩为 1 的可控性矩阵说明了什么？
- [ ] 平均温度无法控制
- [x] 无论指令如何，温差都自行演变
- [ ] 反馈两个温度就能使系统可控
> $AB$ 是 $B$ 的倍数，所以输入只能到达方向 $(1,1)$。温差以它自己 15 s 的时间常数衰减，任何反馈都改变不了这一点。

? 控制器使用观测器的估计值，$u=-K\hat x$。闭环极点是什么？
- [x] $A-BK$ 和 $A-LC$ 两组特征值合在一起（计入重数）
- [ ] $A-BK-LC$ 的特征值
- [ ] 观测器收敛后，只有 $A-BK$ 的特征值
> 在坐标 $(x,e)$ 下，闭环是分块三角的。对电机：$K$ 给出 $-5\pm5j$，$L$ 给出 $-20$ 和 $-40$。

? 只测量摆杆角度时，为什么没有观测器能估计小车的位置？
- [ ] 角度传感器噪声太大
- [ ] 系统不可控
- [x] 小车的位置和速度从不进入摆杆的方程，所以可观测性矩阵的秩为 2
> 位置不同或速度不同的小车，其摆杆的倾斜完全一样；改为测量位置时，秩为 4。
```
