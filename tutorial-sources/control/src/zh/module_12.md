---
title: "综合项目：设计自动扩缩器"
part: 3
minutes: 95
needs: 模块 4、6、10 和 11；[线性代数，模块 8](../linear-algebra/module_08_ZH.html)
lead: 从日志中辨识服务的模型，按相位裕度设计 PI 控制器，用卡尔曼滤波器估计到达率，用模型预测控制处理副本数约束，并在相同的流量上把每种设计与 Kubernetes 自动扩缩规则的简化模型作比较。
goals:
  - 用最小二乘从阶跃试验中辨识服务的处理速率和纯时滞，即每个副本每秒 10.00 个请求、从申请副本到开始服务需要 31 s，并计算回路的总时滞
  - 根据模块 6 关于时滞的结果，按 45° 相位裕度设计 PI 控制器，用三种方法检验，再加上经卡尔曼滤波的前馈，以及在冷启动期间进行预测的 MPC
  - 在阶跃、尖峰和模拟昼夜波动三种流量下，从队列长度、副本小时数和扩缩容频次三方面把这些设计与测试平台中的水平 Pod 自动扩缩器作比较，并说明各自在哪里胜出
---

模块 1 留下了一个谜题：对队列误差积分的自动扩缩器（autoscaler）会永远振荡。模块 4 用 PI 控制器解决了它，但那个服务的新副本（replica）立即就绪，控制器也能即时获得指标。实际服务往往做不到这两点。新副本必须先被调度、拉取镜像、启动并通过就绪检查，控制器据以决策的指标也有延迟。本综合项目为这样一个服务设计自动扩缩器，即本系列的测试平台（testbed）：冷启动（cold start）30 s，指标滞后 10 s。设计按本系列教过的方式进行：从数据中辨识模型，按给定的裕度设计，估计测量所隐藏的量，在限制之下规划，并检验每一个数。然后，它在用同一随机种子生成的流量上运行三种设计和 Kubernetes 的水平 Pod 自动扩缩器（Horizontal Pod Autoscaler，HPA）的简化模型，报告每种设计的长处和短处。最后，回路被写成一个 SysML v2 模型，供用模型保存设计的读者参考。

## 辨识服务 {#identify}

测试平台是 `loops.Service`：每个就绪副本每秒处理 $\mu=10$ 个请求，冷启动 30 s，指标滞后 10 s，副本数在 1 到 30 之间；`traffic` 按随机种子生成带 5% 噪声的到达流量。设计者不能从代码中读出这些数。真实的团队手里有的是日志：每秒一条，记录到达数、队列长度和所请求的副本数。模型必须从日志中得出。

**阶跃试验**（step test）让日志包含足够的信息。从 3,000 个请求的积压（backlog）出发，使队列永不清空，先请求 3 个副本，此后每分钟多请求一个，直到 10 个，平均每秒到达 60 个请求，叠加 5% 的噪声。只要队列为正，第 $k$ 秒处理的请求数就是 $s_k=\lambda_k+q_{k-1}-q_k$，这可以从日志中算出；它应当等于 $\mu$ 乘以就绪副本数，而就绪的副本就是大约 $d$ 秒前请求的副本。所以对每个候选时滞 $d$，用 `loops.fit_arx`（没有过去的输出项，一个输入项，输入时滞为 $d$）按最小二乘拟合
$$
s_k=b\,n_{k-d}
$$
选择残差（residual）的均方根（RMS）最小的时滞。只有一个回归量时，最小二乘就是[线性代数，模块 8](../linear-algebra/module_08_ZH.html#least-squares) 的正规方程，只需一行：$b=\sum n_{k-d}s_k/\sum n_{k-d}^2$。

代码示例在 $d=31$ s 处找到一个明显的极小值，此时 $b=10.000$，残差的均方根为每秒 0.40 个请求，与把记录的队列取整为整数个请求所产生的 0.41 相当（每个 $s_k$ 中有两次取整，若将两次取整误差近似看作在 $[-0.5,0.5]$ 上独立均匀分布的随机变量，各自的方差为 $1/12$）；在 30 s 和 32 s 处，残差分别为 1.30 和 1.32。忽略冷启动时滞的模型（$d=1$）拟合出 $b=9.352$，残差为 4.91：处理速率的估计也出现偏差。31 s 包括冷启动时间和一个采样周期，因为在第 $k$ 秒发出的请求改变不了第 $k$ 秒的队列，那个队列已经计过数了。阶跃试验看不到指标的延迟，因为日志的时间戳是在计数队列的地方打上的；这 10 s 来自指标流水线本身，可以从它的配置中得到，也可以比较控制器收到的数据与日志而得到。试验有意只增加副本：服务会立即移除多余的副本，所以它的时滞是单向的，而包含移除操作的试验会把两种时滞混进同一个估计。同一份日志给出的到达率方差估计值为 7.45（请求/s）²。若各时刻的波动相互独立且服从高斯分布，平均每秒 60 个请求、噪声标准差为均值的 5%，则方差为 9。用 480 个观测值估计方差，标准误约为 $9\sqrt{2/479}\approx0.6$，所以估计值比 9 低约 2.7 个标准误。这里低估方差的影响很小，因为我们保持滤波器两项方差的比值不变，稳态增益也就不变。

::: example 计算回路总时滞
在第 $k$ 秒发出的请求从第 $k+31$ 秒开始提供服务，而控制器看到的每个队列长度都滞后 10 s，所以从一次决策到它所引起的测量，回路中共有 $31+10=41$ 个采样的时滞：$q_k=q_{k-1}+\lambda_k-\mu n_{k-31}$，测量值为 $q_{k-10}$。用 $z$ 表示，控制器为 $C(z)$ 时回路为
$$
L(z)=\frac{\mu\,C(z)\,z^{-41}}{1-z^{-1}} .
$$
在单位圆上，$1/(1-e^{-j\omega})=e^{j\omega/2}/(2j\sin(\omega/2))$：累加和的相位恰好等于超前半个采样的积分器的相位，因为它把当前这一秒完整地计入。因此在 $0<\omega<\pi$ 时，带时滞队列的相位与 $\tau=41-0.5=40.5$ s 时的 $\mu e^{-s\tau}/s$ 相位相同。数字 PI 采用 $C(z)=k_p+k_i/(z-1)$，先输出再更新积分。它的相位与连续 PI 略有不同，但本例中三种算法得到的相位裕度相差不到 0.01°。这些裕度适用于未引入取整、饱和或即时缩容的线性时滞模型。
```check
same(30 + 1 + 10, 41)
rounds(sqrt(Rational(2, 12)), "0.41")
rounds(9*sqrt(Rational(2, 479)), "0.6")
rounds((9 - Rational(745, 100))/(9*sqrt(Rational(2, 479))), "2.7")
holds(Rational(745, 100) < 9)
w_ = symbols('w_', positive=True)
lhs_ = 1/(1 - exp(-I*w_))
rhs_ = exp(I*w_/2)/(2*I*sin(w_/2))
same(simplify((lhs_ - rhs_).rewrite(exp)), 0)
wt_ = Float("0.013344")
same(nsimplify(41 - Rational(1, 2)), Rational(81, 2))
near(arg(lhs_.subs(w_, wt_)), -pi/2 + wt_/2, 1e-12)
holds(Abs(1/(2*sin(wt_/2)) - 1/wt_) < 1e-4/wt_)
```
:::

## 按相位裕度设计 PI 控制器，再加卡尔曼滤波器 {#pi}

[模块 6](module_06_ZH.html) 发现，带时滞 $\tau$ 的积分型被控对象在比例控制下的相位裕度（phase margin）为 $\pi/2-\omega_c\tau$，其中 $\omega_c$ 是穿越频率（crossover frequency）。PI 控制器 $C(s)=k_p\big(1+1/(T_is)\big)$ 引入积分作用。在稳定的线性回路中，它能消除到达率阶跃变化后的队列稳态误差，代价是引入相位滞后 $\arctan\!\big(1/(\omega_cT_i)\big)$：
$$
\begin{aligned}
\text{相位裕度}&=\tfrac\pi2-\omega_c\tau-\arctan\tfrac1{\omega_cT_i},\\
1&=\mu k_p\sqrt{1+1/(\omega_cT_i)^2}\,\big/\,\omega_c .
\end{aligned}
$$
第二行表示在 $\omega_c$ 处 $|L|=1$。把零点的角频率设为穿越角频率的四分之一，即 $T_i=4/\omega_c$，代价为 $\arctan\frac14=14.04°$（练习 12.3 说明为什么 4 是个好选择），并要求 45° 的相位裕度。于是 $\omega_c\tau=90°-45°-14.04°=30.96°$，所以 $\omega_c=0.013344$ rad/s，$k_p=0.0012945$（每个请求的队列误差对应的副本数），$k_i=k_p/T_i=4.3184\times10^{-6}$（副本数／（请求·秒）），$T_i=299.8$ s。

采样回路的计算使用从 $10^{-4}$ 到 $\pi$ rad/s 的显式频率网格。下限避开零频率处的极点，上限为采样周期一秒时的奈奎斯特频率。把区间数加倍可以检验网格分辨率对已找到的穿越点的影响。有限网格仍可能漏掉很窄的特征，因此还要检查闭环极点。

作为对照，精确处理时滞 $e^{-s\tau}$ 的 `loops.margins` 对连续回路求得 45.00°；python-control 的 `stability_margins` 对含 41 个采样时滞的精确采样回路求得 45.00°，在单位圆上手工计算 $L$ 也得到同样结果；增益裕度分别为 2.811 和 2.815。采样回路最慢的闭环极点的模为 0.99519，对应的时间常数为 $-1/\ln0.99519=207$ s。这就是时滞所允许的速度。模块 4 的 PI（$k_p=0.0626$，$k_i=0.02$）是在没有时滞的情况下设计的，在这里会发散。像模块 4 和 7 那样仿真，即在计算输出之前更新积分，它最大的闭环极点的模在没有时滞时为 0.6115，与那里相同；在这个服务的 41 个采样时滞下为 1.085。该 PI 的连续时间模型给出的时滞裕度约为 1.6 s（练习 12.2），而这个服务的等效时滞为 40.5 s。

积分增益如此小，PI 必须积累很大的误差才能补偿持续的负载变化。在理想的连续 PI 回路中，到达率阶跃增加 $\Delta\lambda$ 时，积分项最终必须多提供 $\Delta\lambda/\mu$ 个副本，而每一请求·秒的队列误差只让它增加 $k_i$，所以队列误差的积分必须达到 $\Delta\lambda/(\mu k_i)$：对从每秒 60 个请求到每秒 90 个请求的阶跃，这是 694,694 请求·秒。单用 PI 时，仿真中阶跃后 800 s 的队列误差之和为 740,428 请求·秒。控制器对滞后的测量值积分。由于取整，指令须达到 9.5 才会启动第十个副本。仿真结束时队列中仍有约 189 个请求。不过，到达流量是测得的，它的速率可以直接利用。**前馈**（feedforward）项把 $\hat\lambda/\mu$，即刚好跟上估计到达率所需的副本数，加到 PI 的输出上；这样积分项只需补偿剩余偏差。前馈不经过回路，所以它不改变刚才算出的任何裕度。

直接将原始到达率作为前馈信号会使副本数频繁波动。避开初始瞬态和阶跃时刻，取编号为 100–399 和 500–1,199 的采样点（从 0 开始编号），到达率相对于均值的误差标准差为每秒 3.94 个请求，即 0.39 个副本，足以让取整后的副本数每隔几秒就上下跳动。用原始到达数作前馈时，代码示例在 20 分钟的阶跃流量中数出副本数变化了 504 次。改用卡尔曼滤波器（Kalman filter，[模块 10](module_10_ZH.html)）来估计速率，所用的是最简单的合适模型：速率是随机游走（random walk）$\lambda_{k+1}=\lambda_k+w_k$，通过噪声观测，$y_k=\lambda_k+v_k$，方差分别为 $Q$ 和 $R$。模块 10 为测试平台整定这个滤波器时取 $Q=1$、$R=20.25$，即每秒 90 个请求时的噪声方差。标量滤波器的稳态增益只取决于比值 $Q/R$，所以保持模块 10 的比值、改用阶跃试验测得的 $R=7.45$，得到 $Q=0.368$ 和模块 10 的增益 0.1989。滤波后速率误差的标准差为每秒 1.38 个请求，约为原始误差的三分之一；副本数变化 120 次，而不是 504 次。

::: example 手算 PI 的参数和滤波器的增益
设计：$\omega_c=(\pi/4-\arctan\frac14)/40.5=0.013344$ rad/s；$k_p=\omega_c/(10\sqrt{17/16})=0.0012945$；$k_i=k_p\omega_c/4=4.3184\times10^{-6}$；$T_i=4/\omega_c=299.8$ s；按公式，裕度恰好是 45°。每秒 30 个请求的阶跃要求队列误差的积分达到 $30/(10k_i)=694{,}694$ 请求·秒。滤波器：对标量随机游走，先验方差 $p$ 满足 $p=p-p^2/(p+r)+q_w$，所以 $p^2=q_w(p+r)$，$p=\big(q_w+\sqrt{q_w^2+4q_wr}\big)/2$。取 $r=7.45$、$q_w=7.45/20.25=0.368$，得 $p=1.850$，增益为 $K=p/(p+r)=0.1989$；模块 10 的 $Q=1$ 和 $R=20.25$ 给出 $p=5.028$ 和相同的增益，因为把 $q_w$ 和 $r$ 同时放大，只会放大 $p$，而 $K$ 不变。python-control 的 `dlqe` 返回 $AK$，这里就是 $K$，因为 $A=1$（[模块 10](module_10_ZH.html) 解释了这两种约定）。
```check
wc_ = (pi/4 - atan(Rational(1, 4)))/Rational(81, 2)
rounds(wc_, "0.013344")
kp_ = wc_/(10*sqrt(Rational(17, 16)))
ki_ = kp_*wc_/4
rounds(kp_, "0.0012945")
rounds(ki_, "4.3184e-6")
rounds(4/wc_, "299.8")
rounds(atan(Rational(1, 4))*180/pi, "14.04")
rounds(90 - 45 - atan(Rational(1, 4))*180/pi, "30.96")
same(simplify(pi/2 - wc_*Rational(81, 2) - atan(1/(wc_*4/wc_))), pi/4)
same(simplify(10*kp_*sqrt(1 + 1/(wc_*(4/wc_))**2)/wc_), 1)
rounds(30/(10*ki_), "694694")
rounds(-1/log(Float("0.99519")), "207")
r_ = Rational(745, 100)
qw_ = r_/Rational(2025, 100)
rounds(qw_, "0.368")
p_ = (qw_ + sqrt(qw_**2 + 4*qw_*r_))/2
same(simplify(p_**2 - qw_*(p_ + r_)), 0)
rounds(p_, "1.850")
rounds(p_/(p_ + r_), "0.1989")
p10_ = (1 + sqrt(1 + 4*Rational(2025, 100)))/2
rounds(p10_, "5.028")
same(simplify(p10_/(p10_ + Rational(2025, 100)) - p_/(p_ + r_)), 0)
rounds(Float("3.94")/10, "0.39")
rounds(Float("1.38")/Float("3.94"), "0.35")
```
:::

## MPC，以及同一流量上的 Kubernetes 规则 {#compare}

PI 根据 10 s 前的队列长度作出决策，新申请的副本要在 31 s 后才能开始服务。模型可以做得更好：控制器知道哪些副本已在启动，因为是它请求的，所以它可以**预测**（predict）新副本能提供服务之前 30 s 内的队列，只对此后发生的事作决策。这就是史密斯预估器（Smith predictor）背后的思想（Smith，1957，“Closer control of loops with dead time”），它很适合 MPC。控制器每 5 s 根据滞后的测量值和此后就绪的副本估计当前队列，再用正在启动的副本和滤波后的速率把队列向前预测 30 s（不让它低于零），然后用[模块 11](module_11_ZH.html) 的 `mpc_control` 规划冷启动之后就绪的副本。随后的优化忽略副本数取整和队列长度不能为负的限制。模型只有一个状态 $x=q-20$ 和一个输入 $u=n-\hat\lambda/\mu$，在 5 s 的周期内 $x_{j+1}=x_j-50u_j$。取 $Q=1$、$R=2{,}500=50^2$，它又一次成为模块 9 的黄金比例调节器：$P=\varphi=1.618$，$K=-1/(50\varphi)=-0.012361$，每个周期的极点为 $1/\varphi^2=0.382$。预测时域为 12 个周期，即冷启动之后的 60 s，终端权重为 $P$，界限就是副本数限制 $1-\hat\lambda/\mu\le u\le30-\hat\lambda/\mu$，所以权重 $R$ 惩罚副本数偏离估计供需平衡点的程度，预算则是硬限制。

模型还要考虑执行器的实际行为。下调副本数会立即移除多余的副本，包括尚在启动的副本。上调副本数则要等 31 s 才能增加服务能力。现在请求 30 个副本，下一次决策时改为 10 个，就会在新增副本提供服务之前取消其中的 20 个。因此，控制器取最近七个计划各自第一步所建议的副本数的最大值，再四舍五入到整数。这样每次增加的副本数至少保持 35 s，超过冷启动时间。保持时间必须超过冷启动，所以副本启动更慢的服务需要更长的保持时间。没有这种保持，代码示例中的 MPC 在三种流量上分别改变副本数 163、130 和 197 次，而不是 35、31 和 53 次，平均队列为 373、355 和 331，而不是 55、176 和 157。

每种流量仿真 1,200 s，随机种子为 0。**阶跃**（step）指 400 s 时到达率从每秒 60 个请求增至 90 个，**尖峰**（spike）指 600 s 到 660 s 期间升至每秒 180 个请求，**昼夜波动**（diurnal）幅度为 ±40%，周期为 600 s。测试平台使用模块 7 的 `loops.HPA`，它简化了 Kubernetes 未设置 `behavior` 字段时的规则。每 15 s 推荐 $\lceil n_{\mathrm{ready}}\times\text{利用率}/0.7\rceil$ 个副本，若利用率与目标值之比和 1 相差不超过 0.1，则推荐当前副本数。选取最近 300 s 内最大的推荐值，且结果不得超过 $\max(2\times\text{当前副本数},4)$。这样可以立即扩容，缩容则可能需要等待。每秒步进一次时，利用率为 $\min(1,(\lambda_k+q_{k-1})/(\mu n_{\mathrm{ready},k}))$，既计入新到达的请求，也计入积压。HPA 将滞后 10 s 的读数与当前就绪副本数结合起来。100% 的利用率上限是测试平台的设定。Kubernetes 用资源总用量除以资源请求量之和来计算利用率（`GetResourceUtilizationRatio`）。CPU 限制量大于请求量时，利用率可能超过 100%。这里将二者设为相等。所有仿真都从 6 个就绪副本开始。“变化次数”统计相邻两次取整后的请求副本数不同的次数，不计时刻 0 的初次决策。将每秒取整后的请求副本数（包括启动中的副本）相加，再除以 3,600，就得到副本小时数（replica-hours）。

| 流量与设计 | 队列平均值 / 最大值 | 副本小时数 | 变化次数 |
|---|---|---|---|
| 阶跃：HPA | 0.9 / 59 | 3.87 | 1 |
| 阶跃：PI | 636.8 / 2,349 | 2.73 | 15 |
| 阶跃：PI + 卡尔曼 | 119.8 / 1,377 | 2.79 | 120 |
| 阶跃：MPC | 55.3 / 1,252 | 2.99 | 35 |
| 尖峰：HPA | 250.5 / 4,826 | 4.96 | 4 |
| 尖峰：PI | 504.7 / 6,898 | 2.58 | 18 |
| 尖峰：PI + 卡尔曼 | 296.0 / 5,245 | 2.51 | 75 |
| 尖峰：MPC | 176.4 / 4,925 | 2.67 | 31 |
| 昼夜：HPA | 1.0 / 101 | 3.95 | 9 |
| 昼夜：PI | 349.7 / 1,731 | 2.55 | 8 |
| 昼夜：PI + 卡尔曼 | 155.6 / 706 | 2.19 | 53 |
| 昼夜：MPC | 157.3 / 730 | 2.58 | 53 |

**HPA 做得好的地方。**在阶跃和昼夜波动上，它的队列几乎是空的，因为 70% 的利用率目标保留了富余容量（spare capacity）：时刻 0 请求 9 个副本，符合标称负载下的计算结果 $\lceil60/7\rceil=9$。这些副本就绪后能处理每秒 90 个请求，恰好是阶跃后的新速率。它调整副本数的次数也很少：变化 1、4 和 9 次，而慢速 PI 为 8 到 18 次，带前馈或预测的设计为 31 到 120 次。容差带（tolerance band）是一个比 5% 的噪声更宽的死区（dead zone，[模块 7](module_07_ZH.html)），稳定窗口（stabilisation window）只允许副本数降到最近五分钟内最高的推荐值，因此在这些仿真中减少了来回抖动（flapping）。

**HPA 做得不好的地方。**富余容量，加上尖峰时的稳定窗口，使它的副本小时数比 MPC 多出 29%、86% 和 53%。尖峰时，HPA 的平均队列也比 MPC 长。这里利用率不能超过 100%，所以无论队列多长，若就绪副本数为 $n$，利用率规则一次同步最多建议 $\lceil n/0.7\rceil$ 个副本。**向上取整之前**的倍率上限为 $1/0.7\approx1.43$。用队列长度作指标就能避开这种饱和。测试平台用滞后的利用率比值乘以当前**就绪**副本数，尚在启动的副本不参与下一次扩容计算。它省略了 Kubernetes 对缺失指标和未就绪 Pod 的单独检查（[模块 7](module_07_ZH.html)）。HPA 请求的副本数依次为 615 s 时 13 个副本，660 s 时 19 个，705 s 时 28 个，相隔 45 s（练习 12.1）。第三步的副本就绪时，尖峰已经结束了 76 s。随后，稳定窗口把 28 个副本一直保持到 1,035 s。MPC 看到的是队列的大小，而不是一个有上限的比值，它在 615 s，即突增到达其指标后五秒，就请求了上限 30 个副本，更早地排空了积压（平均队列 176，HPA 为 250），到 715 s 时请求的副本数已降回 6 个。

**任何设计都躲不开的问题。**在 6 个副本的标称工作点，每秒 60 个请求用满了容量。因流量突增而请求的额外副本最早在突增开始 41 s 后才能服务。在阶跃上，队列在这 41 s 内每秒增长约 30 个请求，达到约 $20+30\times41=1{,}250$；MPC 达到了 1,252，在尖峰上则是 4,925，对应的估计为 $20+120\times41=4{,}940$（到达流量有噪声，所以这些是估计，而不是严格的界限）。要减少初期积压，必须提前准备容量。HPA 将利用率目标设为 70% 来预留容量。负载可预测时，也可以根据预测提前启动副本。按照 Little 定律（[AI 系列模块 10](../ai/module_10_ZH.html#s12)），MPC 在阶跃上的平均队列为 55.3 个请求，在每秒 79.9 个请求下，估计平均等待为 0.69 s，HPA 的对应估计为 0.011 s。有限时段的估计忽略了观测窗口结束后的等待。

**这里的设计带来了什么。**辨识找出了 PI 必须尊重的时滞，按裕度设计得到的回路在这个时滞下是稳定的，而模块 4 的回路会发散。对前馈信号作卡尔曼滤波后，阶跃试验中副本数的变化次数从 504 次降到 120 次；没有前馈时，PI 的平均队列是有前馈时的 1.7 到 5.3 倍。MPC 在冷启动期间的预测，使它在阶跃和尖峰上的平均队列在没有富余容量的设计中最低，分别为 55 和 176，而 PI + 卡尔曼为 120 和 296；在昼夜波动上则大致相同，157 对 156。这个平局只属于这个随机种子：在种子 1 到 5 上，MPC 的平均队列在每种流量上都低于 PI + 卡尔曼，在昼夜波动上低 13% 到 26%；HPA 的平均队列在阶跃和昼夜波动上仍然最低，而 HPA 的副本小时数是 MPC 的 1.30 到 1.88 倍。这个模型只有一个状态，且仅对输入设上下界。取随机种子 0 时，全部 720 次决策中，MPC 每个计划的第一步与限幅 LQR（clipped LQR）给出的控制量之差都不超过 $10^{-6}$。比较的是保持和取整之前的值。这里的改进来自预测和保持。在模块 11 有两个状态的小车上，限幅的超调是规划的十倍：优化器能带来什么，取决于模型的状态和约束，而不取决于名字。

::: example 界限说明了什么
对只有 6 个副本、没有预见能力的设计，阶跃时的队列达到约 $20+30\times41=1{,}250$，MPC 的 1,252 与它相差不到 0.2%；在尖峰上，估计为 $20+(180-60)\times41=4{,}940$，实际为 4,925。HPA 在每秒 60 个请求时的 9 个副本，即 ceil(60/7)，能处理每秒 90 个请求。在三种流量上，它的副本小时数分别是 MPC 的 1.29、1.86 和 1.53 倍。根据 Little 定律估算这些有限时段内的平均等待时间：MPC 在阶跃上为 $55.3/79.9=0.69$ s，HPA 为 $0.9/79.9=0.011$ s。
```check
same(20 + 30*41, 1250)
holds(Rational(1252 - 1250, 1250) < Rational(2, 1000))
same(20 + (180 - 60)*41, 4940)
same(ceiling(Rational(60, 7)), 9)
same(9*10, 90)
rounds(Rational(387, 299), "1.29")
rounds(Rational(496, 267), "1.86")
rounds(Rational(395, 258), "1.53")
rounds((Rational(387, 299) - 1)*100, "29")
rounds((Rational(496, 267) - 1)*100, "86")
rounds((Rational(395, 258) - 1)*100, "53")
rounds(Rational(553, 799), "0.69")
rounds(Rational(9, 799), "0.011")
same(705 + 31 - 660, 76)
rounds(1/Float("0.7"), "1.43")
rounds(Float("636.8")/Float("119.8"), "5.3")
rounds(Float("504.7")/Float("296.0"), "1.7")
rounds(Float("349.7")/Float("155.6"), "2.2")
```
:::

::: compute 辨识、设计自动扩缩器，并与 Kubernetes 的规则比较
第一个代码块从 `loops.py` 复制而来：模块 6 的频率响应函数 `tf_eval`、`freqresp` 和 `margins`，模块 4 的 `PID`，模块 9 的 `dlqr`，模块 10 的 `KalmanFilter` 和 `kalman_gain`，模块 11 的 `mpc_matrices` 和 `mpc_control`，以及辨识函数 `fit_arx` 和测试平台 `traffic`、`Service`、`simulate_service` 与 `HPA`。第二个代码块加入本课的代码：`PIScaler`、`MPCScaler` 和一个记录日志的 `HPA`。`PIScaler` 使用 `loops.PID`，它在计算输出之后才更新积分，所以它的控制器为 $k_p+k_i/(z-1)$，裕度也是对它计算的；$k_i$ 约为 $4\times10^{-6}$ 时，改为先更新积分（模块 1、4 和 7 就是这样做的），相位裕度四舍五入到小数点后两位也为 45.00°。更精确地求解单位圆上的穿越频率方程，后更新积分时的裕度约为 45.0034°，先更新时约为 44.9966°。代码块打印：(1) 阶跃试验和拟合出的时滞；(2) PI 设计及用三种方法求出的裕度，以及模块 4 的 PI 在同一回路上的表现；(3) 卡尔曼滤波器的增益与 python-control 的对照，以及它在阶跃流量上的误差；(4) MPC 在冷启动之后的模型；(5) 比较表；(6) 表格背后隐藏的东西：没有滤波器的前馈、没有保持的 MPC、HPA 在尖峰上的逐级扩容，以及 PI 的积分误差；(7) 在种子 1 到 5 上的同一比较。
```python
import math
from dataclasses import dataclass, field

import numpy as np
import scipy.linalg as sla
import scipy.optimize as sopt
import control as ct


def tf_eval(num, den, s):
    """G(s) = num(s)/den(s) at a complex point or array of points."""
    return np.polyval(num, s) / np.polyval(den, s)


@dataclass
class PID:
    """A discrete PID controller as it is implemented in software, with sample time h.

    u = kp e + I + D, where e = r - y. The integral is updated after the output is computed,
    I <- I + ki h e (forward Euler), and is frozen while the output saturates in the direction the error
    pushes it (clamping anti-windup), unless anti_windup is False. The derivative acts on the measurement,
    not the error, so a step in r gives no kick, and is filtered with time constant tf (0: unfiltered):
    D <- (tf D - kd (y - y_prev)) / (tf + h)."""
    kp: float
    ki: float = 0.0
    kd: float = 0.0
    h: float = 1.0
    umin: float = -math.inf
    umax: float = math.inf
    anti_windup: bool = True
    tf: float = 0.0
    u0: float = 0.0           # output when the error is zero and the integral empty (the operating point)
    i: float = field(default=0.0, init=False)
    d: float = field(default=0.0, init=False)
    y_prev: float | None = field(default=None, init=False)

    def reset(self):
        self.i, self.d, self.y_prev = 0.0, 0.0, None

    def update(self, r, y):
        e = r - y
        if self.kd and self.y_prev is not None:
            self.d = (self.tf * self.d - self.kd * (y - self.y_prev)) / (self.tf + self.h)
        self.y_prev = y
        u_free = self.u0 + self.kp * e + self.i + self.d
        u = min(max(u_free, self.umin), self.umax)
        pushing_out = (u_free > self.umax and e > 0) or (u_free < self.umin and e < 0)
        if not (self.anti_windup and pushing_out):
            self.i += self.ki * self.h * e
        return u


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


def dlqr(Ad, Bd, Q, R):
    """Discrete-time LQR: minimise the sum of x'Qx + u'Ru. Returns K, the Riccati solution and the
    closed-loop eigenvalues."""
    Ad, Bd, R = np.atleast_2d(Ad), np.atleast_2d(Bd), np.atleast_2d(R)
    X = sla.solve_discrete_are(Ad, Bd, Q, R)
    K = np.linalg.solve(R + Bd.T @ X @ Bd, Bd.T @ X @ Ad)
    return K, X, np.linalg.eigvals(Ad - Bd @ K)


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


def fit_arx(u, y, na, nb, nk=1):
    """Least-squares fit of y[k] = -a_1 y[k-1] - ... - a_na y[k-na] + b_1 u[k-nk] + ... + b_nb u[k-nk-nb+1].
    Returns a = [1, a_1, ..., a_na] and b = [b_1, ..., b_nb], the discrete transfer function
    z^-nk B(z^-1)/A(z^-1)."""
    u, y = np.asarray(u, dtype=float), np.asarray(y, dtype=float)
    start = max(na, nk + nb - 1)
    rows = [np.concatenate([-y[k - na:k][::-1], u[k - nk - nb + 1:k - nk + 1][::-1]]) for k in range(start, len(y))]
    theta, *_ = np.linalg.lstsq(np.array(rows), y[start:], rcond=None)
    return np.concatenate([[1.0], theta[:na]]), theta[na:]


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


class HPA:
    """Kubernetes' Horizontal Pod Autoscaler rule (pkg/controller/podautoscaler, no behaviour block set):
    every sync period, the recommendation is ceil(ready * metric / target), or the current count if
    metric/target is within the tolerance band of 1; the result is the largest recommendation of the
    stabilisation window (stabilizeRecommendation), capped at max(2 * current, 4) replicas
    (calculateScaleUpLimit), so scale-ups are immediate and scale-downs wait. Defaults from the controller's
    configuration: sync period 15 s, tolerance 0.1, window 5 minutes."""

    def __init__(self, target=0.7, tolerance=0.1, sync=15, window=300):
        self.target, self.tolerance, self.sync, self.window = target, tolerance, sync, window
        self.t, self.recs, self.current = 0, [], None

    def __call__(self, obs):
        if self.current is None:
            self.current = obs["desired"]
        if self.t % self.sync == 0:
            ratio = obs["utilisation"] / self.target
            rec = self.current if abs(ratio - 1) <= self.tolerance else math.ceil(obs["ready"] * ratio)
            # stabilizeRecommendation: keep the raw recommendation, take the largest of the window
            # (one expires only when it is strictly older than the window: Before(cutoff))...
            self.recs = [(t, r) for t, r in self.recs if t >= self.t - self.window] + [(self.t, rec)]
            stabilised = max(r for _, r in self.recs)
            # ...then convertDesiredReplicasWithRules caps a scale-up at max(2 * current, 4)
            self.current = min(stabilised, max(2 * self.current, 4))
        self.t += 1
        return self.current
```
```python
MU, Q_TARGET, STEPS = 10.0, 20.0, 1200
svc = Service(mu=MU, cold_start=30, metric_delay=10, nmin=1, nmax=30)

print("1. Identification: a step test from a backlog of 3,000, one more replica each minute, 3 to 10")
lam_id = traffic("step", 1440, seed=1)[:480]                 # the first third: 60 requests/s, 5% noise
test = simulate_service(svc, lam_id, lambda obs, k=iter(range(480)): 3 + next(k) // 60, n0=3, q0=3000.0)
q_log, n_log = np.round(test["queue"]), np.round(test["desired"])      # logs keep whole numbers
served = lam_id + np.concatenate([[3000.0], q_log[:-1]]) - q_log        # requests served in each second
print(f"   the queue never empties (lowest {q_log.min():,.0f}), so served = mu x ready replicas every second")
print("   delay (s)   b (requests/s per replica)   RMS residual")
fits = {}
for nk in range(1, 46):
    _, b = fit_arx(n_log, served, 0, 1, nk)
    fits[nk] = (b[0], np.sqrt(np.mean((served[nk:] - b[0] * n_log[:-nk]) ** 2)))
best = min(fits, key=lambda nk: fits[nk][1])
for nk in (1, 29, 30, best, 32, 33):
    print(f"   {nk:6d}      {fits[nk][0]:10.3f}                {fits[nk][1]:6.2f}")
u31 = n_log[:-best]
print(f"   best delay {best} s; the normal equation by hand, sum(u y)/sum(u^2) = {u31 @ served[best:] / (u31 @ u31):.3f}")
r_hat = np.var(lam_id)
print(f"   arrival noise variance: {r_hat:.2f} (requests/s)^2")

print("2. PI to a 45 degree phase margin: the loop is mu (kp + ki/(z - 1)) z^-41 / (1 - z^-1), about tau = 40.5 s")
tau, ratio = best + svc.metric_delay - 0.5, 4.0
wc = (math.pi / 4 - math.atan(1 / ratio)) / tau
KP = wc / (MU * math.sqrt(1 + 1 / ratio ** 2))
KI = KP * wc / ratio
print(f"   wc = {wc:.6f} rad/s, kp = {KP:.7f} replicas per request, ki = {KI:.4e} per request-second, Ti = {KP / KI:.1f} s")
m = margins([MU * KP, MU * KI], [1, 0, 0], delay=tau)
print(f"   continuous loop with the delay (loops.margins): phase margin {m['pm']:.2f} deg, gain margin {m['gm']:.3f}")


def sampled_loop(kp, ki, delay=best + svc.metric_delay - 1, integral_first=False):
    """Numerator and denominator, in powers of z, of mu C(z) z^-delay / (z - 1). loops.PID updates the integral
    after the output, C(z) = kp + ki/(z - 1); updated before it, as Lessons 1, 4 and 7 do, C(z) = kp + ki z/(z - 1)."""
    num = MU * np.array([kp + ki, -kp]) if integral_first else MU * np.array([kp, ki - kp])
    return num, np.polymul([1, -2, 1], [1] + [0] * delay)


num, den = sampled_loop(KP, KI)
# Fix a strictly increasing grid. At zero the loop has an integrator pole.
def sampled_margins(num, den, points=5001):
    omega = np.geomspace(1e-4, np.pi, points)  # one-second samples, Nyquist = pi rad/s
    response = ct.frd(ct.tf(num, den, dt=1), omega)
    return ct.stability_margins(response, method="frd")


gm, pm, sm, wpc, wgc, wms = sampled_margins(num, den)
# Check sensitivity to grid resolution for this loop.
np.testing.assert_allclose([gm, pm, wgc], np.array(sampled_margins(num, den, 10001))[[0, 1, 4]],
                           rtol=1e-6, atol=1e-9)
w = np.linspace(1e-4, 0.05, 50001)
z = np.exp(1j * w)
Lw = MU * (KP + KI / (z - 1)) * z ** -40 / (z - 1)
k = np.argmin(np.abs(np.abs(Lw) - 1))
print(f"   sampled loop (python-control): phase margin {pm:.2f} deg at {wgc:.5f} rad/s, gain margin {gm:.3f};"
      f" by hand on the unit circle {180 + np.degrees(np.angle(Lw[k])):.2f} deg")
print(f"   largest closed-loop |pole| of the sampled loop: {np.abs(np.roots(np.polyadd(den, num))).max():.5f}")
pm_first = sampled_margins(*sampled_loop(KP, KI, integral_first=True))[1]
print(f"   the same gains with the integral updated before the output: phase margin {pm_first:.2f} deg")
KP4 = 2 * 0.7 * math.sqrt(MU * 0.02) / MU                       # Module 4: 2 zeta wn / mu, zeta = 0.7
pole4 = [np.abs(np.roots(np.polyadd(d4, n4))).max()
         for n4, d4 in (sampled_loop(KP4, 0.02, delay=0, integral_first=True), sampled_loop(KP4, 0.02, integral_first=True))]
print(f"   Module 4's PI (kp {KP4:.4f}, ki 0.02, integral first): largest |pole| {pole4[0]:.4f} with no delay, {pole4[1]:.3f} with this one")

print("3. A Kalman filter for the arrival rate: a random walk seen through 5% noise")
QW = r_hat / 20.25                     # Module 10's ratio Q/R = 1/20.25, with R measured by the step test
print(f"   Q = {QW:.3f}, R = {r_hat:.2f}")
Kf, Lp, Pp = kalman_gain([[1.0]], [[1.0]], [[QW]], [[r_hat]])
Lc, _, _ = ct.dlqe([[1.0]], [[1.0]], [[1.0]], [[QW]], [[r_hat]])
print(f"   steady filter gain {Kf[0, 0]:.4f}; python-control's dlqe (predictor gain, A = 1) {np.asarray(Lc)[0, 0]:.4f}")
lam_step = traffic("step", STEPS, seed=0)
true_rate = np.where(np.arange(STEPS) < STEPS // 3, 60.0, 90.0)
kf = KalmanFilter([[1.0]], [[1.0]], QW, r_hat, x0=[60.0], P0=[[100.0]])
est = []
for y in lam_step:
    kf.predict()
    est.append(kf.update(y)[0])
calm = np.r_[100:400, 500:STEPS]
print(f"   error of the rate seen by a controller, step traffic away from the step: raw {np.std(lam_step[calm] - true_rate[calm]):.2f},"
      f" filtered {np.std(np.array(est)[calm] - true_rate[calm]):.2f} requests/s")


class PIScaler:
    """n = feedforward + kp e + ki sum(e), e = q - 20, from loops.PID with clamping at the replica limits.
    feedforward: None (a fixed 6 replicas), "raw" (arrivals / mu) or "kalman" (filtered arrivals / mu)."""

    def __init__(self, feedforward=None, n0=6.0):
        self.pid = PID(KP, KI, h=1.0, umin=svc.nmin, umax=svc.nmax, u0=n0)
        self.feedforward = feedforward
        self.kf = KalmanFilter([[1.0]], [[1.0]], QW, r_hat, x0=[60.0], P0=[[100.0]])

    def __call__(self, obs):
        if self.feedforward == "raw":
            self.pid.u0 = obs["arrivals"] / MU
        elif self.feedforward == "kalman":
            self.kf.predict()
            self.pid.u0 = self.kf.update(obs["arrivals"])[0] / MU
        return self.pid.update(obs["queue"], Q_TARGET)        # e = r - y = q - 20


class MPCScaler:
    """Every T seconds: estimate the queue now from the delayed measurement, predict it over the cold start
    (which no new request can change), then plan the replicas ready after it with mpc_control, within the
    replica limits. Each request is held while any plan of the last 7 decisions (35 s) still needs it."""

    def __init__(self, T=5, N=12, R=2500.0, n0=6, hold=7):
        self.T, self.N, self.R = T, N, R
        self.A, self.B = np.array([[1.0]]), np.array([[-T * MU]])   # x = q - 20, u = n - rate/mu
        self.K, self.P, _ = dlqr(self.A, self.B, [[1.0]], [[R]])
        self.kf = KalmanFilter([[1.0]], [[1.0]], QW, r_hat, x0=[60.0], P0=[[100.0]])
        self.pending = [n0] * (svc.cold_start + 1)    # a copy of the service's queue of starting replicas
        self.ready, self.plans, self.request = [], [float(n0)] * hold, n0
        self.t, self.decisions, self.as_clipped_lqr = 0, 0, 0

    def __call__(self, obs):
        self.kf.predict()
        rate = self.kf.update(obs["arrivals"])[0]
        self.ready.append(obs["ready"])
        if self.t % self.T == 0:
            n_bar, q = rate / MU, obs["queue"]
            for r in self.ready[max(1, len(self.ready) - svc.metric_delay):] + self.pending[1:]:
                q = max(0.0, q + rate - MU * r)               # up to now, then over the cold start
            x0, lo, hi = np.array([q - Q_TARGET]), svc.nmin - n_bar, svc.nmax - n_bar
            u, _ = mpc_control(self.A, self.B, [[1.0]], [[self.R]], self.N, x0, lo, hi, Qf=self.P)
            self.decisions += 1
            self.as_clipped_lqr += bool(abs(u[0] - np.clip(-self.K @ x0, lo, hi)[0]) < 1e-6)
            self.plans = self.plans[1:] + [float(u[0]) + n_bar]
            self.request = int(round(min(max(max(self.plans), svc.nmin), svc.nmax)))
        self.pending = self.pending[1:] + [self.request]
        self.pending = [min(p, self.request) for p in self.pending]
        self.t += 1
        return self.request


m_ = MPCScaler()
print(f"4. MPC model after the cold start, per 5 s: x[j+1] = x[j] - 50 u[j]; Q = 1, R = 2,500:"
      f" P = {m_.P[0, 0]:.6f}, K = {m_.K[0, 0]:.6f}, pole {1 + 50 * m_.K[0, 0]:.6f}")


def score(out):
    q, n = out["queue"], np.round(out["desired"])
    return q.mean(), q.max(), n.sum() / 3600, int(np.sum(np.diff(n) != 0))


class LoggedHPA(HPA):
    """Kubernetes' rule, keeping each sync's recommendation (before the stabilisation window)."""

    def __init__(self):
        super().__init__()
        self.log = []

    def __call__(self, obs):
        sync = self.t % self.sync == 0
        n = super().__call__(obs)
        if sync:
            self.log.append((self.t - 1, self.recs[-1][1]))
        return n


print("5. 1,200 s of each traffic, seed 0: queue mean / max (requests), replica-hours, changes of the replica count")
print("   mean arrivals:", ", ".join(f"{kind} {traffic(kind, STEPS, seed=0).mean():.1f}" for kind in ("step", "spike", "diurnal")),
      "requests/s")
designs = {"HPA": LoggedHPA, "PI": PIScaler, "PI + Kalman": lambda: PIScaler("kalman"), "MPC": MPCScaler}
extra = {"PI + raw arrivals": lambda: PIScaler("raw"), "MPC, requests not held": lambda: MPCScaler(hold=1)}
runs = {}
for kind in ("step", "spike", "diurnal"):
    lam = traffic(kind, STEPS, seed=0)
    for name, make in {**designs, **extra}.items():
        ctrl = make()
        runs[kind, name] = (simulate_service(svc, lam, ctrl), ctrl)
    for name in designs:
        qm, qx, rh, ch = score(runs[kind, name][0])
        print(f"   {kind:8s} {name:12s} {qm:7.1f} / {qx:5,.0f}   {rh:5.2f}   {ch:4d}")

print("6. Behind the table")
for name in extra:
    print(f"   {name}: changes", " / ".join(str(score(runs[kind, name][0])[3]) for kind in ("step", "spike", "diurnal")),
          "; mean queue", " / ".join(f"{score(runs[kind, name][0])[0]:.0f}" for kind in ("step", "spike", "diurnal")))
mpcs = [runs[kind, "MPC"][1] for kind in ("step", "spike", "diurnal")]
print(f"   MPC's first move was the clipped LQR move at {sum(c.as_clipped_lqr for c in mpcs)} of {sum(c.decisions for c in mpcs)} decisions;"
      f" its request reached the cap of 30 replicas in {sum(int((runs[kind, 'MPC'][0]['desired'] == 30).sum()) for kind in ('step', 'spike', 'diurnal'))} seconds"
      f" and never exceeded it")
n_hpa = np.round(runs["spike", "HPA"][0]["desired"])
print("   HPA on the spike (600 to 660 s): replicas", ", ".join(f"{int(n_hpa[t])} at {t} s" for t in np.nonzero(np.diff(n_hpa))[0] + 1))
log = runs["spike", "HPA"][1].log
print("   its recommendations from 600 s to 750 s:", ", ".join(f"{r} at {t}" for t, r in log if 600 <= t <= 750))
n_mpc = np.round(runs["spike", "MPC"][0]["desired"])
print("   MPC on the spike (600 to 800 s): replicas", ", ".join(f"{int(n_mpc[t])} at {t} s" for t in np.nonzero(np.diff(n_mpc))[0] + 1 if 600 <= t < 800))
pi_step = runs["step", "PI"][0]
print(f"   PI alone on the step: queue error summed from 400 s to the end {np.sum(pi_step['queue'][400:] - Q_TARGET):,.0f}"
      f" request-seconds; 30 / (mu ki) = {30 / (MU * KI):,.0f}")

print("7. Seeds 1 to 5: is the HPA's queue the lowest, is the MPC's below PI + Kalman's, and the HPA's replica-hours over the MPC's")
for kind in ("step", "spike", "diurnal"):
    rows = []
    for seed in range(1, 6):
        lam = traffic(kind, STEPS, seed=seed)
        s = {name: score(simulate_service(svc, lam, designs[name]())) for name in ("HPA", "PI + Kalman", "MPC")}
        rows.append((s["HPA"][0], s["PI + Kalman"][0], s["MPC"][0], s["HPA"][2] / s["MPC"][2]))
    rows = np.array(rows)
    cut = 100 * (1 - rows[:, 2] / rows[:, 1])
    print(f"   {kind:8s} HPA lowest in {int(np.sum(rows[:, 0] < rows[:, 1:3].min(axis=1)))} of 5; MPC below PI + Kalman in"
          f" {int(np.sum(cut > 0))} of 5, by {cut.min():.0f}% to {cut.max():.0f}%; HPA / MPC replica-hours {rows[:, 3].min():.2f} to {rows[:, 3].max():.2f}")
```
```output
1. Identification: a step test from a backlog of 3,000, one more replica each minute, 3 to 10
   the queue never empties (lowest 2,704), so served = mu x ready replicas every second
   delay (s)   b (requests/s per replica)   RMS residual
        1           9.352                  4.91
       29           9.950                  1.77
       30           9.975                  1.30
       31          10.000                  0.40
       32          10.021                  1.32
       33          10.043                  1.78
   best delay 31 s; the normal equation by hand, sum(u y)/sum(u^2) = 10.000
   arrival noise variance: 7.45 (requests/s)^2
2. PI to a 45 degree phase margin: the loop is mu (kp + ki/(z - 1)) z^-41 / (1 - z^-1), about tau = 40.5 s
   wc = 0.013344 rad/s, kp = 0.0012945 replicas per request, ki = 4.3184e-06 per request-second, Ti = 299.8 s
   continuous loop with the delay (loops.margins): phase margin 45.00 deg, gain margin 2.811
   sampled loop (python-control): phase margin 45.00 deg at 0.01332 rad/s, gain margin 2.815; by hand on the unit circle 45.00 deg
   largest closed-loop |pole| of the sampled loop: 0.99519
   the same gains with the integral updated before the output: phase margin 45.00 deg
   Module 4's PI (kp 0.0626, ki 0.02, integral first): largest |pole| 0.6115 with no delay, 1.085 with this one
3. A Kalman filter for the arrival rate: a random walk seen through 5% noise
   Q = 0.368, R = 7.45
   steady filter gain 0.1989; python-control's dlqe (predictor gain, A = 1) 0.1989
   error of the rate seen by a controller, step traffic away from the step: raw 3.94, filtered 1.38 requests/s
4. MPC model after the cold start, per 5 s: x[j+1] = x[j] - 50 u[j]; Q = 1, R = 2,500: P = 1.618034, K = -0.012361, pole 0.381966
5. 1,200 s of each traffic, seed 0: queue mean / max (requests), replica-hours, changes of the replica count
   mean arrivals: step 79.9, spike 65.9, diurnal 59.9 requests/s
   step     HPA              0.9 /    59    3.87      1
   step     PI             636.8 / 2,349    2.73     15
   step     PI + Kalman    119.8 / 1,377    2.79    120
   step     MPC             55.3 / 1,252    2.99     35
   spike    HPA            250.5 / 4,826    4.96      4
   spike    PI             504.7 / 6,898    2.58     18
   spike    PI + Kalman    296.0 / 5,245    2.51     75
   spike    MPC            176.4 / 4,925    2.67     31
   diurnal  HPA              1.0 /   101    3.95      9
   diurnal  PI             349.7 / 1,731    2.55      8
   diurnal  PI + Kalman    155.6 /   706    2.19     53
   diurnal  MPC            157.3 /   730    2.58     53
6. Behind the table
   PI + raw arrivals: changes 504 / 347 / 432 ; mean queue 236 / 417 / 206
   MPC, requests not held: changes 163 / 130 / 197 ; mean queue 373 / 355 / 331
   MPC's first move was the clipped LQR move at 720 of 720 decisions; its request reached the cap of 30 replicas in 65 seconds and never exceeded it
   HPA on the spike (600 to 660 s): replicas 13 at 615 s, 19 at 660 s, 28 at 705 s, 10 at 1035 s
   its recommendations from 600 s to 750 s: 8 at 600, 13 at 615, 13 at 630, 13 at 645, 19 at 660, 19 at 675, 19 at 690, 28 at 705, 28 at 720, 9 at 735, 8 at 750
   MPC on the spike (600 to 800 s): replicas 19 at 610 s, 30 at 615 s, 28 at 680 s, 18 at 685 s, 15 at 700 s, 9 at 705 s, 7 at 710 s, 6 at 715 s, 7 at 765 s
   PI alone on the step: queue error summed from 400 s to the end 740,428 request-seconds; 30 / (mu ki) = 694,694
7. Seeds 1 to 5: is the HPA's queue the lowest, is the MPC's below PI + Kalman's, and the HPA's replica-hours over the MPC's
   step     HPA lowest in 5 of 5; MPC below PI + Kalman in 5 of 5, by 55% to 62%; HPA / MPC replica-hours 1.30 to 1.43
   spike    HPA lowest in 0 of 5; MPC below PI + Kalman in 5 of 5, by 40% to 45%; HPA / MPC replica-hours 1.83 to 1.88
   diurnal  HPA lowest in 5 of 5; MPC below PI + Kalman in 5 of 5, by 13% to 26%; HPA / MPC replica-hours 1.63 to 1.71
```
:::

阶跃试验求出了服务速率和纯时滞（dead time）；PI 在连续模型、采样回路和单位圆上都满足 45° 的裕度，而模块 4 的 PI 在这里发散；滤波器的增益与 python-control 一致，并把速率的误差降到三分之一。表格就是上面那张，表后的几行说明了为什么滤波器和保持很重要，HPA 如何依次请求 13、19、28 个副本，而 MPC 先请求 19 个，五秒后就请求上限 30 个，以及单用 PI 时需要积累多少队列误差才能适应到达率的阶跃变化。

**用 SysML v2 模型表示的回路。**系统模型可以在仿真之外记录各部件、接口和设计需求。下面用本站 [SysML v2 系列](../sysml/index.html)的文本表示法写出这个回路：服务、指标流水线和带滤波器的自动扩缩器都是部件（part，[该系列的模块 3](../sysml/SysMLv2_Module3_StructureModelling_ZH.html)），它们通过端口（port）传递项（item），辨识和设计得到的数值是属性（attribute），还有两条需求（requirement，[该系列的模块 5](../sysml/SysMLv2_Module5_Requirements_ZH.html)）和一个将给定裕度与需求作比较的分析用例（analysis，[该系列的模块 7](../sysml/SysMLv2_Module7_Analysis_ZH.html)）。这里没有运行 SysML v2 工具，所以模型没有经过机器检查；其中的数值就是代码示例检验过的那些。

```text norun
// The capstone's autoscaling loop. Not machine-checked: no SysML v2 tool runs on this site.
package AutoscalerLoop {
    private import ISQ::*;
    private import SI::*;
    private import ScalarValues::*;

    // ── Items that flow around the loop ──────────────────────
    item def Load         { attribute rate : Real; }          // requests per second
    item def Metrics {
        attribute queueLength : Real;                          // requests waiting
        attribute arrivalRate : Real;                          // requests per second
    }
    item def ScaleCommand { attribute replicas : Integer; }

    port def MetricsPort { out item metrics : Metrics; }
    port def ScalePort   { in item command : ScaleCommand; }

    // ── The plant: a queue served by replicas that start slowly ─
    part def Service {
        attribute serviceRate : Real = 10.0;                   // per ready replica (identified)
        attribute coldStart   : ISQ::TimeValue = 30 [s];       // identified dead time: 31 s
        attribute minReplicas : Integer = 1;
        attribute maxReplicas : Integer = 30;
        in item arrivals : Load;
        port metricsOut : MetricsPort;
        port scaleIn    : ScalePort;
    }

    part def MetricsPipeline {
        attribute delay : ISQ::TimeValue = 10 [s];
        port fromService  : ~MetricsPort;
        port toController : MetricsPort;
    }

    // ── The controller: a Kalman filter for the rate, then PI ──
    part def RateFilter {                                      // random walk seen through noise
        attribute processNoise     : Real = 0.368;            // Module 10's ratio Q/R = 1/20.25
        attribute measurementNoise : Real = 7.45;              // from the step test
        attribute filterGain       : Real = 0.1989;
    }

    part def Autoscaler {
        attribute samplePeriod : ISQ::TimeValue = 1 [s];
        attribute queueTarget  : Real = 20.0;
        attribute kp : Real = 0.0012945;                       // replicas per request
        attribute ki : Real = 4.3184E-6;                       // replicas per request-second
        attribute requestedReplicas : Integer;
        part filter : RateFilter;
        port metricsIn : ~MetricsPort;
        port scaleOut  : ~ScalePort;
    }

    // ── The loop: service, metrics, autoscaler, service ─────
    part def ScalingLoop {
        attribute loopDelay   : ISQ::TimeValue = 40.5 [s];     // 31 + 10 samples, less half a sample
        attribute phaseMargin : Real;                          // degrees, from MarginAnalysis
        part service    : Service;
        part metrics    : MetricsPipeline;
        part autoscaler : Autoscaler;

        flow of Metrics from service.metricsOut.metrics to metrics.fromService.metrics;
        flow of Metrics from metrics.toController.metrics to autoscaler.metricsIn.metrics;
        flow of ScaleCommand from autoscaler.scaleOut.command to service.scaleIn.command;
    }

    // ── Requirements and the analysis that checks them ──────
    requirement def <'REQ-AS-001'> StabilityMarginReq {
        doc /* The loop shall keep a phase margin of at least 45 degrees
             at the identified loop delay. */
        subject loop : ScalingLoop;
        require constraint { loop.phaseMargin >= 45.0 }
    }

    requirement def <'REQ-AS-002'> ReplicaLimitReq {
        doc /* The autoscaler shall never request fewer replicas than the
             minimum or more than the maximum. */
        subject loop : ScalingLoop;
        require constraint {
            loop.autoscaler.requestedReplicas >= loop.service.minReplicas and
            loop.autoscaler.requestedReplicas <= loop.service.maxReplicas
        }
    }

    analysis def MarginAnalysis {
        subject loop : ScalingLoop;
        objective { require constraint { loop.phaseMargin >= 45.0 } }
        return pm : Real = loop.phaseMargin;
    }

    // ── The design as built ─────────────────────────────────
    part capstone : ScalingLoop {
        :>> phaseMargin = 45.0;                                // 45.00: formula, sampled loop, python-control
    }
    analysis marginCheck : MarginAnalysis { subject loop = capstone; }
    assert satisfy requirement : StabilityMarginReq by capstone;
    assert satisfy requirement : ReplicaLimitReq by capstone;
}
```

模型记录了设计所依赖的东西，但它不计算裕度：`phaseMargin` 是从代码示例填进来的，模型中没有任何东西把它与 `loopDelay` 联系起来。如果冷启动或指标流水线变慢，`loopDelay` 和裕度都必须重新计算，之后才能判断是否满足 REQ-AS-001。仅凭舍入后显示的 45.00°，无法确认裕度至少为 45°。MPC 会用它的周期、时域、权重和界限代替 PI 的两个增益，届时副本数限制既是一条需求，也是它的约束。

## 本站相关内容 {#elsewhere}

[线性代数，模块 8](../linear-algebra/module_08_ZH.html#least-squares) 推导了用来辨识服务的最小二乘。[AI 系统，模块 3](../ai-systems/module_03_ZH.html#queues) 讲解队列和背压，即本课的被控对象；[AI 系列模块 10](../ai/module_10_ZH.html#s12) 用 Little 定律和延迟目标评判推理服务系统，正如本课的比较所做的那样。[SysML v2 系列](../sysml/index.html)讲授上面模型所用的表示法。在本系列中，[模块 1](module_01_ZH.html) 提出了自动扩缩器的谜题，[模块 4](module_04_ZH.html) 在没有时滞的情况下解决了它；[模块 6](module_06_ZH.html) 推导了带时滞的积分器的相位裕度；[模块 7](module_07_ZH.html) 把 Kubernetes 的规则解读为带死区的采样控制器；[模块 10](module_10_ZH.html) 构建了卡尔曼滤波器，[模块 11](module_11_ZH.html) 构建了 MPC，并揭示了它与 LQR 的联系。

## 练习 {#exercises}

:::: exercise Kubernetes 的规则遇上尖峰 {#ex-12-1} ★
600 s 时，到达率从每秒 60 个请求增至三倍，达到每秒 180 个请求，持续 60 s；此时 HPA 运行 9 个副本，目标值为 0.7。它看到的利用率滞后 10 s，在 15 s 的整数倍时刻同步；副本在请求后 31 s 开始服务；利用率上限为 100%，测试平台将测得的利用率与目标值之比乘以当前就绪副本数。(a) 利用率读数为 100% 时，每次同步推荐多少副本？上限 $\max(2\times\text{当前副本数},4)$ 是否起过作用？(b) 每一步在什么时候请求，什么时候就绪？(c) 要在尖峰期间把利用率保持在目标值，需要多少副本？HPA 什么时候才有这么多副本？(d) 它最后一次推荐 28 个副本是在 720 s，而一个推荐值只有在存在时间严格超过窗口长度时，才会离开 300 s 的窗口。它第一次缩容是在什么时候？
::: solution
(a) $\lceil9/0.7\rceil=13$，$\lceil13/0.7\rceil=19$，$\lceil19/0.7\rceil=28$。对应的上限分别为 18、26 和 38，从未达到：$1/0.7<2$。(b) 突增在 610 s 首次出现在指标中，所以 615 s 的同步请求 13 个副本，646 s 就绪。630 s 和 645 s 的同步仍然看到 9 个就绪副本，再次请求 13 个。660 s 时已有 13 个就绪副本，650 s 采到的利用率仍是 100%，所以请求 19 个，691 s 就绪。705 s 时读到的是 695 s 的利用率，仍为 100%，所以请求 28 个，736 s 就绪。尖峰结束后，由于仍有积压，直到 720 s 同步时的利用率读数都保持在 100%。每次扩容需 31 s 才能就绪，再过 14 s 才进行下一次同步。因此，即使测量滞后 10 s，同步时读到的仍是副本就绪后的利用率。(c) $\lceil180/7\rceil=26$；HPA 在 736 s 有了 28 个副本，此时尖峰已结束 76 s。(d) 在 1,020 s，720 s 做出的推荐值恰好存在了 300 s，仍留在窗口中；在 1,035 s，它存在的时间严格超过了窗口长度，于是离开窗口，所以 HPA 在 1,035 s 缩容，与代码示例的结果一致（`horizontal.go` 中的 `Before(cutoff)`）。
```check
same([ceiling(Rational(9*10, 7)), ceiling(Rational(13*10, 7)), ceiling(Rational(19*10, 7))], [13, 19, 28])
same([max(2*9, 4), max(2*13, 4), max(2*19, 4)], [18, 26, 38])
holds(Rational(10, 7) < 2)
same(600 + 10, 610)
same([615 + 31, 646 + 10, 660 + 31, 691 + 10, 705 + 31], [646, 656, 691, 701, 736])
same([660 - 615, 705 - 660], [45, 45])
same(ceiling(Rational(180, 7)), 26)
same(736 - 660, 76)
holds(not (720 < 1020 - 300) and (720 < 1035 - 300))
```
:::
::::

:::: exercise 模块 4 的 PI 能承受多大的时滞 {#ex-12-2} ★★
模块 4 中队列的 PI 有 $k_p=2\zeta\omega_n/\mu=0.0626$，其中 $\zeta=0.7$，$\omega_n=\sqrt{\mu k_i}$，$k_i=0.02$，$\mu=10$。用连续时间近似求它的穿越频率和没有时滞时的相位裕度，再求它能承受的最大时滞，并与这个服务的 40.5 s 比较。在 40.5 s 时滞下选取 $\omega_cT_i=4$，按 45° 裕度设计，穿越频率降为原来的几分之一？
::: solution
$T_i=k_p/k_i=3.13$ s。穿越频率满足 $\mu k_p\sqrt{1+1/(\omega T_i)^2}/\omega=1$，解得 $\omega_c=0.690$ rad/s。PI 引入的相位滞后为 $\arctan(1/(\omega_cT_i))=24.84°$，所以没有时滞时的裕度为 $90°-24.84°=65.16°$。时滞 $\tau$ 在穿越频率处取走 $\omega_c\tau$ 弧度，所以只要 $\omega_c\tau<1.137$ rad，即 $\tau<1.648$ s，回路就是稳定的。这个服务有 40.5 s，是它的 25 倍，代码示例求出采样闭环极点的最大模为 1.085，位于单位圆之外。45° 的设计在 0.013344 rad/s 处穿越，只有原穿越频率的 52 分之一：这就是时滞的代价。
```check
wq_ = symbols('wq_', positive=True)
kp4_ = 2*Rational(7, 10)*sqrt(10*Rational(2, 100))/10
rounds(kp4_, "0.0626")
Ti4_ = kp4_/Rational(2, 100)
rounds(Ti4_, "3.13")
wc4_ = nsolve(10*kp4_*sqrt(1 + 1/(wq_*Ti4_)**2)/wq_ - 1, wq_, Float("0.7"))
rounds(wc4_, "0.690")
rounds(atan(1/(wc4_*Ti4_))*180/pi, "24.84")
pm4_ = pi/2 - atan(1/(wc4_*Ti4_))
rounds(pm4_*180/pi, "65.16")
rounds(pm4_, "1.137")
rounds(pm4_/wc4_, "1.648")
rounds(Rational(81, 2)/(pm4_/wc4_), "25")
rounds(wc4_/wc_, "52")
```
:::
::::

:::: exercise 为什么将 PI 的零点频率设为穿越频率的四分之一 {#ex-12-3} ★★★
保持 $\tau=40.5$ s 时 45° 的裕度，但让 PI 的零点移动：记 $x=\omega_cT_i$。把 $k_i$ 表示为 $x$ 的函数，求使它最大的 $x$，并说明为什么大的 $k_i$ 正是自动扩缩器想要的。选择 $x=4$ 损失了多少？
::: solution
裕度条件给出 $\omega_c\tau=\pi/4-\arctan(1/x)$，这要求 $x>1$，所以 $\omega_c(x)=(\pi/4-\arctan(1/x))/\tau$。增益条件给出 $k_p=\omega_c/(\mu\sqrt{1+1/x^2})$，而 $k_i=k_p/T_i=k_p\omega_c/x$，所以
$$
k_i(x)=\frac{\omega_c(x)^2}{\mu\sqrt{1+x^2}} .
$$
$x$ 小时，零点靠近穿越频率，PI 的相位滞后迫使穿越频率降低；$x$ 大时，穿越频率可以更高，但积分项相对比例项变弱。记 $a=\pi/4-\arctan(1/x)$。由于 $a'=1/(1+x^2)$，$\ln k_i$ 的导数为 $(2/a-x)/(1+x^2)$。当 $x>1$ 时，乘积 $xa$ 从零严格递增到无穷，因此导数恰好一次从正变负。解 $xa=2$ 得 $x^*=3.79$，$k_i=4.3267\times10^{-6}$；$x=4$ 时，$k_i=4.3184\times10^{-6}$，是最优值的 99.8%。积分增益之所以重要，是因为到达率阶跃 $\Delta\lambda$ 之后，队列误差的积分必须达到 $\Delta\lambda/(\mu k_i)$：对于到达率增加每秒 30 个请求的阶跃，在最优的 $x$ 下为 693,367 请求·秒，在 $x=4$ 时为 694,694。这条经验法则对这个回路几乎是最优的，而任何 $x$ 都躲不开时滞：单独的 PI 仍然很慢，这就是需要前馈和预测的原因。
```check
xq_ = symbols('xq_', positive=True)
wcx_ = (pi/4 - atan(1/xq_))/Rational(81, 2)
kix_ = wcx_**2/(10*sqrt(1 + xq_**2))
same(simplify(kix_.subs(xq_, 4) - ki_), 0)
xs_ = nsolve(diff(kix_, xq_), xq_, 4)
rounds(xs_, "3.79")
rounds(kix_.subs(xq_, xs_), "4.3267e-6")
rounds(kix_.subs(xq_, 4)/kix_.subs(xq_, xs_)*100, "99.8")
holds(kix_.subs(xq_, 3) < kix_.subs(xq_, xs_) and kix_.subs(xq_, 5) < kix_.subs(xq_, xs_))
rounds(30/(10*kix_.subs(xq_, xs_)), "693367")
rounds(30/(10*ki_), "694694")
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么模块 4 的 PI 控制器在这个服务上会发散？
- [ ] 它的积分项在副本数限制处饱和
- [x] 它在 0.69 rad/s 处穿越，对于 40.5 s 的回路时滞来说太快：它只能容忍 1.6 s
- [ ] 它的比例增益太小，排不空积压
> 时滞在穿越频率处取走 $\omega_c\tau$ 弧度的相位；本课 $\omega_cT_i=4$ 的 45° 设计在 0.0133 rad/s 处穿越。

? 测试平台的 HPA 靠什么减少反复扩缩容？尖峰期间，什么限制了它计算出的原始扩容推荐值？
- [x] 容差带和 300 s 的稳定窗口；利用率上限为 100%，所以每次同步最多建议就绪副本数除以 0.7 再向上取整所得的数量
- [ ] 它 15 s 的同步周期；当前副本数两倍的上限
- [ ] 它 70% 的目标；仅仅是 10 s 的指标延迟
> 尖峰开始前已有 9 个副本。随后 HPA 每隔 45 s 依次请求 13、19 和 28 个副本，并将 28 个副本保持到 1,035 s。20 分钟内，除初次决策外，请求的副本数只改变了 4 次。

? 为什么 MPC 请求的是最近七个计划中任何一个所需的最大副本数？
- [ ] 为了让请求保持在副本数限制之内
- [ ] 因为 L-BFGS-B 需要一个可行的初始点
- [x] 因为较低的请求会立即移除正在启动的副本，所以一个逐渐减量的计划会在副本提供服务之前就把它们取消
> 没有这种保持时，它在阶跃流量上的副本数变化了 163 次，而不是 35 次，平均队列从 55 升到 373。
```
