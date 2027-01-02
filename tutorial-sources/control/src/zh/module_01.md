---
title: 为什么需要反馈
part: 1
minutes: 90
needs: Python 和 NumPy；导数与一阶微分方程（[微积分，模块 13](../calculus/module_13_ZH.html)）
lead: 用几行 NumPy 代码仿真闭环系统，考察反馈如何减弱扰动与模型误差的影响、稳定原本不稳定的系统，以及这样做的代价。
goals:
  - 把回路画成方框图，标出其中的信号，分清开环和闭环
  - 推导反馈在稳态下缩放扰动影响的因子 1/(1 + L)；对于 2% 坡道上的定速巡航，回路增益为 10 时，车速下降量从 3.92 m/s 减小到 0.356 m/s
  - 用 NumPy 仿真采样回路，找出反馈在哪里失效；每秒采样一次时，同样的定速巡航在增益超过约 2,400.5 N/(m/s) 时发散，而本例中对队列长度误差做积分的自动扩缩器永远稳定不下来
---

定速巡航（cruise control）把汽车保持在 25 m/s。没有人告诉它路面的坡度、风力或后备箱里的载重；它测量车速，车速下降时就加大推力。自动扩缩器（autoscaler）对队列做同样的事，处理器对自己的温度也是如此。这就是**反馈**（feedback）：依据测量到的结果行动，而不只是依据计划。本课说明反馈带来什么、代价是什么。它把回路画成方框图（block diagram），推导出稳态下扰动对输出影响的缩放因子 $1/(1+L)$，并在定速巡航和 CPU 的热模型上加以检验。接着，只用两个增益就能让强化学习环境 CartPole 的摆杆保持直立。最后，我们把回路写成代码，像软件运行时那样在离散时间中采样，并找出反馈出错的两种方式：增益过大，以及一个永远稳定不下来的自动扩缩器，本系列把后者留作第一个谜题。

## 开环与闭环 {#loops}

你想操控的系统称为**被控对象**（plant）。对定速巡航来说，它就是汽车：输入 $u$ 是发动机的力，单位为牛顿，输出 $y$ 是车速，单位为 m/s。对处理器的热回路，输入是它消耗的功率，输出是它的温度；对自动扩缩器，输入是副本数，输出是请求队列的长度。**扰动**（disturbance）$d$ 是作用在被控对象上、而你无法选择的其他一切：路面的坡度、房间的温度、请求的到达。你想要的输出是**参考值**（reference）$r$，也叫设定值（setpoint）。

本系列的汽车（项目库中的 `cruise()`）质量为 $m=1{,}200$ kg，在巡航速度附近的线性阻力系数为 $b=60$ N/(m/s)：
$$
m\,\dot v=u-b\,v+d .
$$
匀速时各力平衡，所以车速稳定在 $(u+d)/b$，趋近这个值的**时间常数**（time constant）为 $m/b=20$ s：发生变化后，20 s 内完成变化量的 63%（[微积分，模块 13](../calculus/module_13_ZH.html#linear) 求解了这个方程）。和本系列所有的被控对象一样，这些是示意性的数值。

**开环**（open-loop）控制器只根据参考值和模型计算输入。要在平路上以 25 m/s 巡航，模型给出 $u=b\,r=1{,}500$ N，于是它施加 1,500 N，从不看车速表。**闭环**（closed-loop）控制器测量输出，并根据**误差**（error）$e=r-y$ 行动。家用恒温器是最简单的闭环：温度低于设定值时打开暖气，高于设定值时关掉。处理器读取芯片温度，接近上限时降低时钟频率。Kubernetes 的水平 Pod 自动扩缩器（Horizontal Pod Autoscaler）测量 Pod 的利用率，把副本数设为就绪副本数乘以实测利用率与目标利用率之比，再向上取整（Kubernetes 的 `pkg/controller/podautoscaler` 中 `replica_calculator.go` 里的 `GetResourceReplicas`）；模块 7 和 12 把它当作控制器来解读。

**方框图**用来画回路。每个方框是一个系统，把输入箭头上的信号变成输出箭头上的信号；圆圈把它的各个输入相加，并标出正负号；分支点原样复制一个信号。开环是一条链：

```text norun
                d
                │
r ──►[ C ]──►(+)──►[ P ]──► y
```

基本闭环把输出反馈回来，从参考值中减去它。下文还将添加一条单独的前馈通道。

```text norun
                    d
                    │
r ──►(+)─e─►[ C ]──►(+)──►[ P ]──┬──► y
      ▲ −                        │
      └──────────────────────────┘
```

这里 $C$ 是控制器，$P$ 是被控对象，记号取自本系列所遵循的 Åström 和 Murray（2021）。真实的回路在反馈通路上有一个传感器，它有自己的误差；下一节计算这些误差的代价。

在稳态下，每个方框都是一个数：输入每变化一个单位时输出的变化量。汽车的稳态增益是 $P=1/b=1/60$ (m/s)/N。假设控制器在比例校正之外再加上一个**前馈**（feedforward）项 $r/P$，即模型认为达到参考值所需的输入：$u=r/P+C\,(r-y)$。由 $y=P(u+d)$ 代入得 $y=r+PC\,(r-y)+P\,d$，所以 $(1+PC)(y-r)=P\,d$：
$$
y-r=\frac{P\,d}{1+L},\qquad L=PC .
$$
只有前馈时（上式中 $C=0$），扰动使输出移动 $P\,d$。闭合回路后，这个量被除以 $1+L$，其中 $L$ 是**回路增益**（loop gain）：一个变化沿回路走一圈，经过控制器和被控对象再回来时所乘的因子。这里它是一个数；[模块 3](module_03_ZH.html#laplace) 把 $P$、$C$ 和 $L$ 变成传递函数，传递函数既刻画系统的稳态，也刻画它的动态。

::: example 上坡：开环与闭环
汽车以 1,500 N 的驱动力在 $r=25$ m/s 巡航。对 2% 的坡度采用小角近似，向后的拉力为 $m g\times0.02=1{,}200\times9.8\times0.02=235.2$ N。开环时，车速按汽车 20 s 的时间常数下降 $235.2/60=3.92$ m/s，降到 21.08 m/s。比例控制器 $u=1{,}500+600\,(r-v)$ 的 $C=600$ N/(m/s)，所以 $L=600/60=10$，车速只下降 $3.92/11=0.356$ m/s；控制器的输出稳定在 $1{,}500+600\times0.3564=1{,}713.8$ N。闭环也更快：$m\dot v=1{,}500+600\,(r-v)-60\,v+d$ 的时间常数为 $1{,}200/660=1.82$ s，只有汽车自身时间常数的十一分之一。
```check
mc_, bc_, rc_, kpc_ = 1200, 60, 25, 600
grade_ = mc_*Rational(98, 10)*Rational(2, 100)
rounds(grade_, "235.2")
same(bc_*rc_, 1500)
same(Rational(mc_, bc_), 20)
rounds(100*(1 - exp(-1)), "63")
rounds(grade_/bc_, "3.92")
rounds(rc_ - grade_/bc_, "21.08")
Lc_ = Rational(kpc_, bc_)
same(Lc_, 10)
drop_ = grade_/bc_/(1 + Lc_)
same(drop_, grade_/(bc_ + kpc_))
rounds(drop_, "0.356")
rounds(1500 + kpc_*drop_, "1713.8")
rounds(Rational(mc_, bc_ + kpc_), "1.82")
same(Rational(mc_, bc_)/Rational(mc_, bc_ + kpc_), 11)
```
:::

代码示例的第 1 部分仿真了这两个回路，python-control 算出的稳态增益与之一致：开环时车速下降 3.9200 m/s，闭环时下降 0.3564 m/s。开环控制下，服务队列比汽车巡航更难保持稳态。六个副本每个每秒处理 10 个请求，合计每秒 60 个请求；如果到达率升到每秒 90 个请求，队列每秒增长 30 个请求，一分钟增长 1,800 个，而且永不停止。队列非空时，队列长度的变化量是到达率与服务率之差对时间的累积。只要到达率持续高于服务率，队列就无法达到稳态。
```check
same(6*10, 60)
same(90 - 6*10, 30)
same(30*60, 1800)
```

## 反馈带来什么，代价是什么 {#buys}

**恒定扰动的稳态影响。** 在这个线性模型中，若回路能达到稳态，反馈会把恒定扰动对开环输出的影响除以 $1+L$。持续的逆风或室温持续偏高都属于这类扰动，回路无须识别其来源。$L=10$ 时大约留下扰动影响的十分之一，$L=100$ 时约为百分之一。对短时突发扰动，响应还取决于回路的动态特性。

**模型的小幅相对误差对闭环增益的影响按 $1/(1+L)$ 缩放。**单靠前馈，效果只能和它背后的模型一样好。如果模型认为被控对象的增益是 $P$，而实际是 $P(1+\varepsilon)$，开环的输出就会有 $\varepsilon$ 的相对偏差。有反馈时，与前面同样的代入给出
$$
\frac{y-r}{r}=\frac{\varepsilon}{1+L_1},
$$
其中 $L_1=P(1+\varepsilon)C$ 是真实被控对象的回路增益。一般形式是一个导数。没有前馈时，闭环从 $r$ 到 $y$ 的增益为 $T=L/(1+L)$，求微分得
$$
\frac{dT}{T}=\frac{1}{1+L}\,\frac{dP}{P} .
$$
在一阶近似下，$T$ 的相对变化量等于被控对象的相对变化量除以 $1+L$。这个因子称为**灵敏度函数**（sensitivity）$S=1/(1+L)$，$T$ 则称为**补灵敏度函数**（complementary sensitivity）；两者之和 $S+T=1$。这两个名称和符号都取自 Åström 和 Murray，模块 6 考察它们随频率的变化。

::: example 积灰的散热器
本系列的 CPU（`thermal()`）热阻 $R=0.3$ K/W，热容 50 J/K：$50\,\dot T=P-T/R$，其中 $T$ 是高出环境的温度，$P$ 是功率，时间常数为 15 s。要让芯片保持在高出环境 45 K，模型要求 $45/0.3=150$ W。积灰使 $R$ 增大 20%，达到 0.36 K/W。开环时芯片相对环境的温升达到 $0.36\times150=54$ K，高了 9 K，即 20%。有反馈 $P=150+30\,(45-T)$ W 时，积灰后的回路有 $L_1=0.36\times30=10.8$，所以误差为 $20\%/11.8=1.69\%$，即 0.763 K，控制器稳定在 127.1 W。在设计点上 $L=9$，所以一阶估计 $S\times20\%=2\%$ 略显悲观。
```check
R0_, R1_, kt_ = Rational(3, 10), Rational(36, 100), 30
same(R0_*50, 15)
same(45/R0_, 150)
same(R1_*150, 54)
same(R1_/R0_ - 1, Rational(1, 5))
L1_ = R1_*kt_
rounds(L1_, "10.8")
rounds((R1_/R0_ - 1)/(1 + L1_)*100, "1.69")
rounds(45*(R1_/R0_ - 1)/(1 + L1_), "0.763")
T1_ = 45*(1 + (R1_/R0_ - 1)/(1 + L1_))
rounds(150 + kt_*(45 - T1_), "127.1")
same(R0_*kt_, 9)
same(Rational(1, 1 + 9)*20, 2)
# the formula from the steady state of the loop itself
Tss_ = symbols('T_ss')
same(solve(Eq(Tss_, R1_*(150 + kt_*(45 - Tss_))), Tss_)[0], T1_)
```
:::

**不稳定的被控对象可以变得稳定。**在小车上平衡一根摆杆。Gymnasium 的 CartPole-v1（其 `classic_control` 环境中的 `cartpole.py`）使用 1.0 kg 的小车、0.1 kg 且半长为 0.5 m 的摆杆，重力加速度取 9.8 m/s²。在接近竖直时，取 $\sin\theta\approx\theta$、$\cos\theta\approx1$ 并略去含 $\dot\theta^2$ 的小项，它关于角度 $\theta$ 的方程变为 $\ddot\theta=a_\theta\,\theta+b_\theta\,u$，其中 $u$ 是作用在小车上的力；模块 2 推导这个方程。不加干预时，线性模型中的不稳定分量按 $e^{\sqrt{a_\theta}\,t}$ 增长。偏角变大后，线性近似失效，摆杆最终倒下。把小车推向摆杆倾斜一侧的力能把它扶住。

::: example 让 CartPole 的摆杆保持直立
用 Gymnasium 的参数，$a_\theta=g/\big(l\,(4/3-m/(M+m))\big)=15.78$ s⁻²，$b_\theta=-1/\big((M+m)\,l\,(4/3-m/(M+m))\big)=-1.463$ (rad/s²)/N，其中 $M$ 为小车质量，$m$ 为摆杆质量，$l$ 为半长。不加干预时，角度按 $e^{3.97t}$ 增长，每 $\ln2/3.97=0.175$ s 翻一倍。反馈 $u=30\,\theta+5\,\dot\theta$（单位为牛顿，$\theta$ 以弧度计）给出
$$
\ddot\theta=-28.13\,\theta-7.32\,\dot\theta ,
$$
这里先用未舍入的系数计算，最后再取近似值，得 $a_\theta+30b_\theta\approx-28.13$ 和 $5b_\theta\approx-7.32$。两个系数都是负的：一个弹簧和一个阻尼器把角度拉回 0，就像[微积分，模块 13](../calculus/module_13_ZH.html#second-order) 中的阻尼弹簧。
```check
g_, Mc_, mp_, lp_ = Rational(98, 10), 1, Rational(1, 10), Rational(1, 2)
den_ = lp_*(Rational(4, 3) - mp_/(Mc_ + mp_))
acp_ = g_/den_
bcp_ = -1/((Mc_ + mp_)*den_)
rounds(acp_, "15.78")
rounds(bcp_, "-1.463")
rounds(sqrt(acp_), "3.97")
rounds(log(2)/sqrt(acp_), "0.175")
rounds(acp_ + 30*bcp_, "-28.13")
rounds(5*bcp_, "-7.32")
holds(acp_ + 30*bcp_ < 0)
```
:::

代码示例的第 3 部分用 Gymnasium 自己的 0.02 s 欧拉步，从 0.05 rad 处静止出发运行，这是其随机初始范围的边缘。不施加水平推力时，角度在第 28 步、即 0.56 s 时超过 12°，Gymnasium 在这个角度结束一个回合（episode）。有反馈时，角度先摆过竖直位置 0.0032 rad，然后从 1.12 s 起保持在 0.001 rad 以下，所需的最大力为 1.50 N。有两点需要注意。Gymnasium 的环境只施加 $\pm10$ N，而不是控制器任意选择的力。另外，小车以 0.128 m/s 的速度漂移，所以它会在 933 步、即 18.66 s 后越过离中心 2.4 m 处，Gymnasium 在那里同样结束回合（这比 CartPole-v1 的 500 步回合更长，所以策略可以一边漂移一边拿到全部回报）。只反馈摆杆角度和角速度无法控制小车位置；模块 8 用上全部四个状态。

**反馈的代价。**第一，需要传感器，而回路会相信它。车速表读数偏高 0.5 m/s，会使 $L=10$ 的定速巡航开得慢 $T\times0.5=0.455$ m/s，而从不看车速表的开环则不受影响：传感器的加性偏差乘以 $-T$ 后到达输出，增益越大只会让 $T$ 越接近 1（练习 1.3）。第二，控制量：比例控制器把误差乘以 $C$，得到相应的输入修正量，所以上坡比开环多用了 213.8 N，而有噪声的测量会让执行器也带上噪声。第三，也是最重要的，动态特性。纠正误差的同一个回路也可能振荡或发散：当回路有时滞而增益过高，或控制器引入积分作用时，即使被控对象本身稳定，闭环也可能失稳。下一节把这两种情况都找出来。模块 6 度量回路离这个边缘有多远。
```check
rounds(Rational(10, 11)*Rational(1, 2), "0.455")
rounds(kpc_*drop_, "213.8")
```

::: widget name=pid
这个演示围绕你选择的被控对象闭合回路，用本系列的 PID 控制器每 0.01 s 采样一次，与本课代码对回路的采样方式相同。在默认设置下（一阶被控对象 $5\dot y+y=u$，$K_p=2$，$K_i=1$，$K_d=0$），输出的超调量为 11.54%，调节时间为 11.42 s。把 $K_i$ 设为 0，使控制器成为比例控制器 $u=K_pe$。输出现在停在 2/3，所以以 $r=1$ 为准的调节时间读数显示“到 30 秒仍未稳定在 ±2% 内”，30 s 时的绝对误差读数为 0.333：参考值除以 $1+L$，其中 $L=K_p=2$。在 $K_p=9$ 时读数为 0.100，而 |u| 的峰值从 2.000 升到 9.000：增益是用控制量换来的。勾选“15 秒时加负载扰动”，它从被控对象的输入中减去 0.5。开环时输出会下降 0.5；在 $K_p=9$ 时该误差增大到 0.150，即下降了 $0.5/10$，在 $K_p=2$ 时增大到 0.500，即下降了 $0.5/3$。保留负载扰动，回到 $K_p=2$ 和 $K_i=1$：到 30 s 时误差几乎消失（0.00332），[模块 4](module_04_ZH.html#terms) 解释了原因。最后，取消勾选“15 秒时加负载扰动”，再选择积分器（队列正是积分器），设 $K_p=0$、$K_i=1$：这就是本课末尾的自动扩缩器。输出超调 115.19%，而且永远稳定不下来。更小的 $K_i$ 有帮助吗？
:::

## 离散时间中的回路 {#discrete}

软件以固定的**采样周期**（sampling period）$h$ 运行回路：测量、决策、施加、等待。在两次采样之间，被控对象连续地变化，输入保持在上一次的值；这就是**零阶保持**（zero-order hold）。在一个周期内，$u$ 和 $d$ 不变，汽车的方程有精确解
$$
v_{k+1}=a\,v_k+b_h\,(u_k+d_k),\quad a=e^{-h/20},
$$
其中 $b_h=(1-a)/60$，$v_k$ 是时刻 $kh$ 的车速：每个周期，车速与新稳态值 $(u+d)/60$ 之间的差距缩小到原来的 $a$ 倍。与欧拉方法（[微积分，模块 13](../calculus/module_13_ZH.html#euler)）不同，这不是近似：这正是保持不变的输入对这个被控对象的作用。模块 2 为任意线性被控对象写出同样的一步，项目中的 `LinearPlant` 用矩阵指数走这一步。回路本身只有四行：

```python norun
v = 25.0
for k in range(steps):
    y = v                          # 1. measure
    u = 1500 + 600 * (r - y)       # 2. decide
    v = a * v + b_h * (u + d[k])   # 3. apply u for h seconds
```

减去工作点 $v=r$ 和 $u=1{,}500$，误差 $e_k=r-v_k$ 满足
$$
e_{k+1}=(a-b_h k_p)\,e_k-b_h d_k .
$$
若 $d_k=d$ 为常数，由 $(1-a)/b_h=60$ 可知平衡误差为 $e_*=-d/(60+k_p)$。从递推式中减去平衡方程，就会发现每个周期把**偏差** $e_k-e_*$ 乘以 $a-b_hk_p$。偏差衰减的充要条件是 $\lvert a-b_hk_p\rvert<1$。对 $k_p\ge0$ 而言，这等价于 $k_p<(1+a)/b_h$。恰好达到临界值时，非零偏差在每次采样时改变符号，幅度保持不变。超过它，振荡就会越来越强。

::: example 对定速巡航采样
在 $h=1$ s 时，$a=e^{-1/20}=0.951229$，$b_h=(1-a)/60=8.1284\times10^{-4}$ (m/s)/N，所以回路在 $k_p=(1+a)/b_h=2{,}400.5$ N/(m/s) 以上发散。在 $k_p=600$ 时，误差与其平衡值之差每秒乘以 $+0.4635$；在 2,000 时乘以 $-0.6745$，所以误差在平衡值两侧交替，并在坡道上趋于 $235.2/2{,}060=0.1142$ m/s；在 3,000 时乘以 $-1.4873$，误差无限增大。
```check
ad_ = exp(-Rational(1, 20))
bd_ = (1 - ad_)/60
rounds(ad_, "0.951229")
rounds(bd_, "8.1284e-4")
rounds((1 + ad_)/bd_, "2400.5")
rounds(ad_ - bd_*600, "0.4635")
rounds(ad_ - bd_*2000, "-0.6745")
rounds(ad_ - bd_*3000, "-1.4873")
same(simplify((1 - ad_)/bd_), 60)
# the sampled loop's steady error, -b_h d/(1 - a + b_h kp), is the continuous one, -d/(60 + kp)
same(simplify(bd_*Rational(2352, 10)/(1 - ad_ + bd_*2000)), Rational(2352, 10)/2060)
rounds(Rational(2352, 10)/2060, "0.1142")
rounds(60*(1 + exp(-Rational(1, 200)))/(1 - exp(-Rational(1, 200))), "24000")
```
:::

这个上限随 $h$ 减小而增大：它等于 $60\,(1+a)/(1-a)$，在 $h=0.1$ s 时约为 24,000 N/(m/s)。模块 7 求出给定回路在多长的采样周期下失稳。代码示例仿真了以上全部内容。

::: compute NumPy 中的回路：它带来什么，在哪里失效
第一个代码块是本系列 `loops.py` 中本课用到的部分，原样保留了名称和文档字符串：`as_ss` 和 `c2d_zoh`（线性被控对象在一个周期内的精确一步，模块 7 推导它）、`step_metrics`、`PID`、`LinearPlant`、`run_loop`，被控对象 `cruise` 和 `thermal`，以及 Gymnasium 的 CartPole 动力学 `cartpole_f`。本页新增的是 `gym_step`，即按 Gymnasium 的方式走一个欧拉步，以及 `integral_autoscaler`，即一个流体队列，配上对误差做积分的自动扩缩器。它先把每次新读到的队列读数计入积分，再设定副本数；`PID` 则在算出输出之后才把误差计入积分，在 1 s 的采样周期下，这一行之差会让这个回路的摆动越来越大（[模块 4](module_04_ZH.html#software) 解释其原因）。其余代码块打印：(1) 坡道上的定速巡航，开环与闭环，手写的回路与 `run_loop` 并列，以及 python-control 的稳态增益；(2) 积灰的散热器；(3) 无反馈和有反馈的 CartPole；(4) 每秒采样一次的定速巡航，python-control 的 `c2d` 与 `c2d_zoh` 并列；(5) 演示在其提示所列的各种设置下显示的读数；(6) 自动扩缩器。运行约需 2 秒，大部分时间用于导入 python-control。
```python
import math
from dataclasses import dataclass, field

import numpy as np
import scipy.linalg as sla
import control as ct

# ---- from loops.py: state space and step metrics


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


def step_metrics(t, y, yss=None, settle=0.02):
    """Rise time (10% to 90%), overshoot in percent, peak time and settling time (last exit from a band of
    +/- settle around the final value), with rise crossings interpolated between samples. yss defaults to y[-1].
    For steps from zero, a missed 90% threshold or a final sample outside the band gives nan
    for rise or settling time respectively. Relative step metrics require nonzero yss."""
    t, y = np.asarray(t, dtype=float), np.asarray(y, dtype=float)
    yss = y[-1] if yss is None else yss
    if yss == 0:
        return {"rise": math.nan, "overshoot": math.nan, "peak_time": math.nan, "settling": math.nan, "final": yss}

    def first_crossing(level):
        reached = y >= level if yss > 0 else y <= level
        if not reached.any():
            return math.nan              # never reaches the level: no rise time
        k = int(np.argmax(reached))
        if k == 0:
            return t[0]
        return t[k - 1] + (level - y[k - 1]) * (t[k] - t[k - 1]) / (y[k] - y[k - 1])

    rise = first_crossing(0.9 * yss) - first_crossing(0.1 * yss)
    kpeak = int(np.argmax(y)) if yss > 0 else int(np.argmin(y))
    overshoot = max(0.0, (y[kpeak] - yss) / yss * 100)
    outside = np.nonzero(np.abs(y - yss) > settle * abs(yss))[0]
    ksettle = 0 if len(outside) == 0 else outside[-1] + 1
    settling = t[ksettle] if ksettle < len(t) else math.nan
    return {"rise": rise, "overshoot": overshoot, "peak_time": t[kpeak], "settling": settling, "final": yss}


# ---- from loops.py: the PID controller, the plant and the loop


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


class LinearPlant:
    """A continuous linear plant advanced exactly over one sampling period with the input held (ZOH).
    E is the matrix through which a disturbance d enters (default: same as B)."""

    def __init__(self, A, B, C, h, x0=None, E=None):
        self.A, self.B, self.C, _ = as_ss(A, B, C)
        self.E = self.B if E is None else np.asarray(E, dtype=float).reshape(self.A.shape[0], -1)
        n, m = self.B.shape
        BE = np.hstack([self.B, self.E])
        self.Ad, BEd = c2d_zoh(self.A, BE, h)
        self.Bd, self.Ed = BEd[:, :m], BEd[:, m:]
        self.h = h
        self.x = np.zeros(n) if x0 is None else np.asarray(x0, dtype=float)

    def output(self):
        return float((self.C @ self.x)[0])

    def advance(self, u, d=0.0):
        self.x = self.Ad @ self.x + self.Bd @ np.atleast_1d(u) + self.Ed @ np.atleast_1d(d)
        return self.output()


def run_loop(plant, controller, r, d=None, steps=None):
    """Close the loop: at each sample read y, compute u = controller.update(r[k], y), advance the plant.
    r and d are sequences (or scalars); returns arrays y (before each update) and u."""
    if steps is None:
        steps = len(r)               # r must then be a sequence; pass steps for a constant reference
    r = np.broadcast_to(np.asarray(r, dtype=float), (steps,))
    d = np.zeros(steps) if d is None else np.broadcast_to(np.asarray(d, dtype=float), (steps,))
    ys, us = np.empty(steps), np.empty(steps)
    for k in range(steps):
        ys[k] = plant.output()
        us[k] = controller.update(r[k], ys[k])
        plant.advance(us[k], d[k])
    return ys, us


# ---- from loops.py: plant models


def cruise(m=1200.0, b=60.0):
    """Car speed with drag linearised about cruising speed: m dv/dt = u - b v + d (force u in newtons,
    speed v in m/s). Illustrative values: time constant m/b = 20 s. Returns A, B, C."""
    return np.array([[-b / m]]), np.array([[1 / m]]), np.array([[1.0]])


def thermal(R=0.3, Cth=50.0):
    """A CPU package's temperature above ambient, Cth dT/dt = P - T/R, with power P in watts, thermal
    resistance R in K/W and heat capacity Cth in J/K. Illustrative values: time constant R Cth = 15 s,
    steady rise 0.3 K per watt. Returns A, B, C."""
    return np.array([[-1 / (R * Cth)]]), np.array([[1 / Cth]]), np.array([[1.0]])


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


# ---- new in this lesson


def gym_step(x, u, p=CARTPOLE):
    """One step of Gymnasium's CartPole with its Euler integrator: every state moves on by tau times its
    derivative at the old state. (Gymnasium itself only applies u = +force or -force.)"""
    return x + p["tau"] * cartpole_f(x, u, p=p)


def integral_autoscaler(lam, ki=0.02, mu=10.0, target=20.0, q0=20.0, n0=6.0, h=1.0):
    """The fluid queue q' = lam - mu n (never below 0) under an autoscaler that integrates the queue's
    error, n' = ki (q - target), stepped every h seconds: the queue moves on with the replicas of the
    last step, then the autoscaler reads it. Returns the queue and the replicas after each step."""
    q, n = q0, n0
    Q, N = np.empty(len(lam)), np.empty(len(lam))
    for k, lk in enumerate(lam):
        q = max(0.0, q + h * (lk - mu * n))
        n = n + h * ki * (q - target)
        Q[k], N[k] = q, n
    return Q, N
```
```python
print("1. Cruise control at 25 m/s; a 2% grade (d = -235.2 N) from t = 10 s; h = 0.1 s")
A, B, C = cruise()
h, steps, r, u0, grade = 0.1, 3001, 25.0, 1500.0, -1200 * 9.8 * 0.02
d = np.where(np.arange(steps) * h >= 10, grade, 0.0)
a, b_h = math.exp(-h / 20), (1 - math.exp(-h / 20)) / 60    # the car over one period, by hand
v, by_hand = r, []
for k in range(steps):                                       # the loop, written out
    by_hand.append(v)                                        # 1. measure
    u = u0 + 600.0 * (r - v)                                 # 2. decide
    v = a * v + b_h * (u + d[k])                             # 3. apply u for h seconds
for label, kp in (("open loop, u = 1500 N", 0.0), ("closed loop, kp = 600", 600.0)):
    y, u = run_loop(LinearPlant(A, B, C, h, x0=[r]), PID(kp=kp, h=h, u0=u0), r, d=d, steps=steps)
    print(f"   {label:22s}: speed after 300 s {y[-1]:.4f} m/s, error {r - y[-1]:.4f} m/s, force {u[-1]:7.1f} N")
print(f"   the loop written out differs from run_loop by {np.max(np.abs(np.array(by_hand) - y)):.1e} m/s")
P = ct.ss(A, B, C, 0)
print(f"   python-control: speed per newton of disturbance {ct.dcgain(P):.6f} open loop, "
      f"{ct.dcgain(ct.feedback(P, 600.0)):.6f} closed loop")
print(f"      so the grade costs {-grade * ct.dcgain(P):.4f} and {-grade * ct.dcgain(ct.feedback(P, 600.0)):.4f} m/s; "
      f"T = {ct.dcgain(ct.feedback(600.0 * P, 1)):.6f}")
```
```output
1. Cruise control at 25 m/s; a 2% grade (d = -235.2 N) from t = 10 s; h = 0.1 s
   open loop, u = 1500 N : speed after 300 s 21.0800 m/s, error 3.9200 m/s, force  1500.0 N
   closed loop, kp = 600 : speed after 300 s 24.6436 m/s, error 0.3564 m/s, force  1713.8 N
   the loop written out differs from run_loop by 3.6e-15 m/s
   python-control: speed per newton of disturbance 0.016667 open loop, 0.001515 closed loop
      so the grade costs 3.9200 and 0.3564 m/s; T = 0.909091
```
```python
print("2. CPU 45 K above ambient: power planned for R = 0.3 K/W, actual R = 0.36 K/W")
h, steps, r = 0.1, 3001, 45.0
A, B, C = thermal(R=0.36)
for label, k in (("open loop, P = 150 W", 0.0), ("closed loop, k = 30 W/K", 30.0)):
    y, u = run_loop(LinearPlant(A, B, C, h, x0=[r]), PID(kp=k, h=h, u0=r / 0.3), r, steps=steps)
    print(f"   {label:23s}: rise {y[-1]:.3f} K, error {y[-1] - r:+.3f} K ({100 * (y[-1] / r - 1):+.2f}%), "
          f"power {u[-1]:.1f} W")

print("3. CartPole from rest at 0.05 rad, with Gymnasium's Euler steps of 0.02 s")
limit = 12 * 2 * math.pi / 360          # Gymnasium ends an episode beyond 12 degrees or 2.4 m
for label, policy in (("no force", lambda x: 0.0), ("u = 30 theta + 5 theta'", lambda x: 30 * x[2] + 5 * x[3])):
    x, states, forces = np.array([0.0, 0.0, 0.05, 0.0]), [], []
    while abs(x[2]) <= limit and abs(x[0]) <= 2.4:
        forces.append(policy(x))
        x = gym_step(x, forces[-1])
        states.append(x)
    states, k = np.array(states), len(states)
    if abs(x[2]) > limit:
        print(f"   {label}: the angle passes 12 degrees at step {k} ({k * 0.02:.2f} s)")
    else:
        last_out = np.nonzero(np.abs(states[:, 2]) >= 1e-3)[0][-1] + 1
        print(f"   {label}: the angle stays below 0.001 rad from {(last_out + 1) * 0.02:.2f} s, "
              f"after swinging {-states[:, 2].min():.4f} rad past upright; largest force {np.max(np.abs(forces)):.2f} N")
        print(f"      but the cart drifts at {x[1]:.4f} m/s and passes 2.4 m at step {k} ({k * 0.02:.2f} s)")
```
```output
2. CPU 45 K above ambient: power planned for R = 0.3 K/W, actual R = 0.36 K/W
   open loop, P = 150 W   : rise 54.000 K, error +9.000 K (+20.00%), power 150.0 W
   closed loop, k = 30 W/K: rise 45.763 K, error +0.763 K (+1.69%), power 127.1 W
3. CartPole from rest at 0.05 rad, with Gymnasium's Euler steps of 0.02 s
   no force: the angle passes 12 degrees at step 28 (0.56 s)
   u = 30 theta + 5 theta': the angle stays below 0.001 rad from 1.12 s, after swinging 0.0032 rad past upright; largest force 1.50 N
      but the cart drifts at 0.1277 m/s and passes 2.4 m at step 933 (18.66 s)
```
```python
print("4. The cruise control sampled once a second (h = 1 s): each second multiplies the error by a - b_h kp")
A, B, C = cruise()
(a,), (b_h,) = (M.ravel() for M in c2d_zoh(A, B, 1.0))
Pd = ct.c2d(ct.ss(A, B, C, 0), 1.0)
print(f"   a = {a:.6f}, b_h = {b_h:.4e} m/s per N (python-control's c2d: {Pd.A.item():.6f}, {Pd.B.item():.4e}); "
      f"diverges above kp = {(1 + a) / b_h:.1f}")
d = np.where(np.arange(61) >= 5, -1200 * 9.8 * 0.02, 0.0)
for kp in (600.0, 2000.0, 3000.0):
    y, _ = run_loop(LinearPlant(A, B, C, 1.0, x0=[25.0]), PID(kp=kp, h=1.0, u0=1500.0), 25.0, d=d, steps=61)
    print(f"   kp = {kp:4.0f}: a - b_h kp = {a - b_h * kp:+.4f}; speed error at 20 s {25 - y[20]:+.4f} m/s, "
          f"at 60 s {25 - y[60]:+.4g} m/s")

print("5. The pid widget (h = 0.01 s, 0 to 30 s, r = 1): first-order plant 5y' + y = u, and the integrator y' = u")
t = np.arange(3001) * 0.01
plants = {"first order": ([[-0.2]], [[0.2]], [[1.0]]), "integrator": ([[0.0]], [[1.0]], [[1.0]])}
for name, kp, ki, load in (("first order", 2, 1, False), ("first order", 2, 0, False), ("first order", 9, 0, False),
                           ("first order", 9, 0, True), ("first order", 2, 0, True), ("first order", 2, 1, True),
                           ("integrator", 0, 1, False), ("integrator", 0, 0.25, False)):
    d = np.where(t >= 15, -0.5, 0.0) if load else None
    y, u = run_loop(LinearPlant(*plants[name], h=0.01), PID(kp=kp, ki=ki, h=0.01, tf=0.1), 1.0, d=d, steps=3001)
    m = step_metrics(t, y, yss=1.0)
    settling = f"{m['settling']:5.2f} s" if m["settling"] < 30 else "not settled by 30 s"
    print(f"   {name}, Kp {kp}, Ki {ki}{', load' if load else ''}: overshoot {m['overshoot']:.2f}%, "
          f"settling {settling}, final error {abs(1 - y[-1]):#.3g}, peak |u| {np.max(np.abs(u)):#.4g}")

print("6. The autoscaler: 10 requests/s per replica; arrivals 60, then 90 requests/s from t = 10 s; target queue 20")
lam = np.where(np.arange(1, 601) <= 10, 60.0, 90.0)
Q, N = integral_autoscaler(lam)                   # Q[k], N[k]: at the end of second k + 1
kq, kn = int(np.argmax(Q)), int(np.argmax(N))
empty = np.nonzero(Q[:40] == 0)[0] + 1
print(f"   queue peaks at {Q[kq]:.1f} at t = {kq + 1} s; replicas peak at {N[kn]:.2f} at t = {kn + 1} s; "
      f"queue empty from t = {empty[0]} to {empty[-1]} s")
up = np.nonzero((Q[:-1] < 20) & (Q[1:] >= 20))[0]
for start, stop in ((60, 120), (540, 600)):
    print(f"   from {start} to {stop} s: queue {Q[start:stop].min():.2f} to {Q[start:stop].max():.2f}, "
          f"replicas {N[start:stop].min():.3f} to {N[start:stop].max():.3f}")
print(f"   after the first minute the queue rises through 20 every {np.mean(np.diff(up[up > 60])):.2f} s")
```
```output
4. The cruise control sampled once a second (h = 1 s): each second multiplies the error by a - b_h kp
   a = 0.951229, b_h = 8.1284e-04 m/s per N (python-control's c2d: 0.951229, 8.1284e-04); diverges above kp = 2400.5
   kp =  600: a - b_h kp = +0.4635; speed error at 20 s +0.3564 m/s, at 60 s +0.3564 m/s
   kp = 2000: a - b_h kp = -0.6745; speed error at 20 s +0.1145 m/s, at 60 s +0.1142 m/s
   kp = 3000: a - b_h kp = -1.4873; speed error at 20 s +29.7041 m/s, at 60 s +2.331e+08 m/s
5. The pid widget (h = 0.01 s, 0 to 30 s, r = 1): first-order plant 5y' + y = u, and the integrator y' = u
   first order, Kp 2, Ki 1: overshoot 11.54%, settling 11.42 s, final error 8.64e-05, peak |u| 2.072
   first order, Kp 2, Ki 0: overshoot 0.00%, settling not settled by 30 s, final error 0.333, peak |u| 2.000
   first order, Kp 9, Ki 0: overshoot 0.00%, settling not settled by 30 s, final error 0.100, peak |u| 9.000
   first order, Kp 9, Ki 0, load: overshoot 0.00%, settling not settled by 30 s, final error 0.150, peak |u| 9.000
   first order, Kp 2, Ki 0, load: overshoot 0.00%, settling not settled by 30 s, final error 0.500, peak |u| 2.000
   first order, Kp 2, Ki 1, load: overshoot 11.54%, settling 22.46 s, final error 0.00332, peak |u| 2.072
   integrator, Kp 0, Ki 1: overshoot 115.19%, settling not settled by 30 s, final error 0.178, peak |u| 1.161
   integrator, Kp 0, Ki 0.25: overshoot 102.38%, settling not settled by 30 s, final error 0.789, peak |u| 0.5180
6. The autoscaler: 10 requests/s per replica; arrivals 60, then 90 requests/s from t = 10 s; target queue 20
   queue peaks at 87.2 at t = 13 s; replicas peak at 12.01 at t = 16 s; queue empty from t = 18 to 25 s
   from 60 to 120 s: queue 0.11 to 39.85, replicas 8.111 to 9.890
   from 540 to 600 s: queue 0.04 to 39.94, replicas 8.107 to 9.892
   after the first minute the queue rises through 20 every 13.92 s
```
:::

手写的回路与库中的 `run_loop` 在舍入误差内一致，两者在稳态上也都与 python-control 一致：上坡在开环时使车速下降 3.92 m/s，在闭环时下降 0.3564 m/s，相差 11 倍。积灰散热器的误差在开环时为 20%，在闭环时为 1.69%。反馈扶住了摆杆，却任由小车漂移。每秒采样一次时，定速巡航的表现正如因子 $a-b_hk_p$ 所预言：在 3,000 N/(m/s) 时，速度误差 20 s 后已达 29.7 m/s，一分钟后达到数亿 m/s，这时仿真的回路已经没有任何物理意义。第 5 部分中演示的读数正是其提示中引用的数字。

**一个谜题。**第 6 部分中的自动扩缩器管理一个服务，每个副本每秒处理 $\mu=10$ 个请求。当队列非空时，队列长度的变化率等于到达率减去服务率，$\dot q=\lambda-\mu n$，且不能低于 0；在这个流体模型中，副本数可以是小数。自动扩缩器以队列长度 20 为目标，并对误差做积分，$\dot n=k_i\,(q-20)$，其中队列长度每偏离目标值一个请求，副本数每秒就相应变化 $k_i=0.02$ 个：队列长时它不断增加副本，队列短时不断减少副本，并且每秒读一次队列、设定一次副本数。对误差做积分是消除稳态误差的标准做法，而在每秒 90 个请求时，这个回路只有一个稳态，而且是正确的那个：9 个副本，使服务与到达相等，队列长度为 20，使积分停止。在 $t=10$ s 时，到达率从每秒 60 个请求阶跃到每秒 90 个请求，此时系统刚从 6 个副本的稳态开始响应。队列在 13 s 时达到峰值 87.2；副本数在 16 s 时超调到 12.01，队列从 18 s 到 25 s 为空。第一次摆动被截短了。如果做得到，回路会把队列压到 0 以下；实际上队列一直为空，同时副本数回落到 9 左右，剩下的摆动从空队列开始，所以它的最低点是 0。此后回路一直摆动，队列在 0 到 40 之间，副本数在 8.1 到 9.9 之间，每 13.9 s 向上穿过 20 一次，十分钟后的摆幅与一分钟后一样大。它永远稳定不下来。交互演示中的积分器也会振荡。由于演示先计算输出再更新积分，振幅还会缓慢增大。为什么一个只由队列和积分器组成的回路会永远振荡下去？怎样才能让它稳定下来？[模块 4](module_04_ZH.html#terms) 回答这两个问题。
```check
mu_, ki_ = 10, Rational(2, 100)
same(Rational(90, mu_), 9)
same(mu_*9, 90)
```

## 本站相关内容 {#elsewhere}

[微积分，模块 13](../calculus/module_13_ZH.html#linear) 求解了为汽车和处理器建模的一阶线性方程，[其中的欧拉方法](../calculus/module_13_ZH.html#euler)正是 Gymnasium 的 CartPole 所用的积分方法，[其中的阻尼弹簧](../calculus/module_13_ZH.html#second-order)正是扶住摆杆的闭环。[AI 系统，模块 3](../ai-systems/module_03_ZH.html#queues) 展示了生产者快于消费者时无界队列的增长，这就是开环的自动扩缩器，还展示了背压，即两者之间的反馈回路。[AI 系列模块 10](../ai/module_10_ZH.html#s12) 测量了自动扩缩器要保护的延迟和吞吐量。在本系列中，模块 2 建立后面每一课都要用到的模型，包括线性化的倒立摆；[模块 3](module_03_ZH.html#routh) 把回路增益 $L$ 变成传递函数；[模块 4](module_04_ZH.html#terms) 解答这个谜题；模块 6 度量回路离失稳有多远；模块 7 让采样变得精确；模块 8 同时平衡小车和摆杆。

## 练习 {#exercises}

:::: exercise 热通道 {#ex-1-1} ★
积灰散热器例题中的处理器换上干净的散热器（$R=0.3$ K/W）后，在 25 °C 的房间里由 $P=150+30\,(70-T_{\rm die})$ W 保持在 70 °C 的芯片温度，稳态时芯片温度等于室温加上 $R\,P$。房间升温到 33 °C。(a) 如果功率固定为 150 W，芯片会有多热？(b) 有反馈时呢？(c) 控制器稳定在多大的功率？
::: solution
(a) $33+0.3\times150=78$ °C：8 K 的升温全部传到芯片上。

(b) 室温直接加在输出上，它和其他扰动一样被除以 $1+L$，而回路增益为 $L=0.3\times30=9$，所以芯片温度上升 $8/10=0.8$ K，达到 70.8 °C。直接由稳态求：$T_{\rm die}=33+0.3\,\big(150+30\,(70-T_{\rm die})\big)$ 给出 $10\,T_{\rm die}=708$。

(c) $P=150+30\times(70-70.8)=126$ W：控制器将功率降低 24 W，以抵消室温上升的大部分影响。
```check
Td_ = symbols('T_d')
same(33 + Rational(3, 10)*150, 78)
same(Rational(3, 10)*30, 9)
same(solve(Eq(Td_, 33 + Rational(3, 10)*(150 + 30*(70 - Td_))), Td_)[0], Rational(708, 10))
same(70 + Rational(8, 10), Rational(708, 10))
same(150 + 30*(70 - Rational(708, 10)), 126)
```
:::
::::

:::: exercise 陡坡需要多大的增益 {#ex-1-2} ★★
在 4% 的坡道上，汽车的稳态速度必须与 25 m/s 相差不超过 0.5 m/s。(a) 做到这一点所需的最小比例增益 $k_p$ 是多少？对应的回路增益是多少？(b) 如果每秒采样一次，回路稳定吗？(c) 在这个增益下，哪些采样周期能使回路稳定？
::: solution
(a) 坡道向后拉 $1{,}200\times9.8\times0.04=470.4$ N，车速下降 $470.4/(60+k_p)$，当 $k_p\ge470.4/0.5-60=880.8$ N/(m/s) 时它不超过 0.5，对应的回路增益为 $880.8/60=14.68$。

(b) 在 $h=1$ s 时上限是 2,400.5 N/(m/s)，所以稳定：每秒把误差与其平衡值之差乘以 $0.951229-8.1284\times10^{-4}\times880.8=0.2353$。

(c) 由 $a=e^{-h/20}$ 和 $b_h=(1-a)/60$，上限 $(1+a)/b_h=60\,(1+e^{-h/20})/(1-e^{-h/20})$ 等于 $60\coth(h/40)$。当 $\coth(h/40)=14.68$，即 $h=40\,\operatorname{artanh}(1/14.68)=2.729$ s 时，它降到 880.8。因此 $0<h<40\,\operatorname{artanh}(1/14.68)$ s。上端点处的因子等于 $-1$，所以不能取等号。
```check
dg_ = 1200*Rational(98, 10)*Rational(4, 100)
rounds(dg_, "470.4")
kpmin_ = dg_/Rational(1, 2) - 60
rounds(kpmin_, "880.8")
rounds(kpmin_/60, "14.68")
same(dg_/(60 + kpmin_), Rational(1, 2))
rounds(exp(-Rational(1, 20)) - (1 - exp(-Rational(1, 20)))/60*kpmin_, "0.2353")
hh_ = symbols('hh', positive=True)
same(simplify((60*(1 + exp(-hh_/20))/(1 - exp(-hh_/20))).rewrite(exp) - (60*coth(hh_/40)).rewrite(exp)), 0)
hmax_ = 40*atanh(60/kpmin_)
rounds(hmax_, "2.729")
rounds(60*coth(hmax_/40), "880.8")
```
:::
::::

:::: exercise 反馈相信它的传感器 {#ex-1-3} ★★★
汽车的车速表读数偏高 $\beta=0.5$ m/s。(a) 求开环时以及在 $u=1{,}500+600\,(r-v_{\rm measured})$ 下的稳态速度误差。(b) 证明：对带前馈的比例回路，稳态输出偏差 $y-r$ 为 $S\,P\,d-T\beta$，因此开环扰动的影响乘以 $S$，传感器偏差乘以 $-T$，且 $S+T=1$。(c) 在 2% 的坡道上，偏差可正可负，$L=10$ 时最坏的稳态误差是多少？增益增大时它趋于多少？
::: solution
(a) 在平路上，开环控制不读取车速表，因此偏差不会引起车速误差。闭环时 $v=25+10(25-v-\beta)$，故 $v=25-T\beta$，其中 $T=10/11$。实际车速比目标低约 0.455 m/s。测得的车速为 $25+(1-T)\beta\approx25.045$ m/s，仍略高于设定值。

(b) 由 $y_{\rm measured}=y+\beta$、$u=r/P+C\,(r-y-\beta)$ 和 $y=P(u+d)$：
$$
\begin{aligned}
y&=r+L\,(r-y)-L\beta+P\,d,\\
y-r&=\frac{P\,d}{1+L}-\frac{L}{1+L}\,\beta .
\end{aligned}
$$
第一项是 $S\,P\,d$，第二项是 $-T\beta$，且 $S+T=(1+L)/(1+L)=1$。

(c) 最坏的情况是两者的绝对值相加：$(3.92+0.5L)/(1+L)$，在 $L=10$ 时为 $8.92/11=0.811$ m/s。由于 $3.92>0.5$，它随 $L$ 增大而减小，但只趋于 0.5 m/s，即传感器自身的误差：任何增益都无法让回路好过它的传感器。想做得更好，就要测得更准。
```check
y_, r_, Pg_, Cg_, d_, be_ = symbols('y_ r_ P_g C_g d_ beta_')
sol_ = solve(Eq(y_, Pg_*(r_/Pg_ + Cg_*(r_ - y_ - be_) + d_)), y_)[0]
Lg_ = Pg_*Cg_
same(simplify(sol_ - r_ - (Pg_*d_/(1 + Lg_) - Lg_/(1 + Lg_)*be_)), 0)
same(simplify(1/(1 + Lg_) + Lg_/(1 + Lg_)), 1)
rounds(Rational(10, 11)*Rational(1, 2), "0.455")
rounds((Rational(392, 100) + Rational(1, 2)*10)/11, "0.811")
same(Rational(392, 100) + 5, Rational(892, 100))
Ls_ = symbols('L_s', positive=True)
holds(diff((Rational(392, 100) + Rational(1, 2)*Ls_)/(1 + Ls_), Ls_).subs(Ls_, 10) < 0)
same(limit((Rational(392, 100) + Rational(1, 2)*Ls_)/(1 + Ls_), Ls_, oo), Rational(1, 2))
```
:::
::::

## 自测 {#quiz}

```quiz
? 一个回路在稳态下的增益为 $L=4$。一个在开环时会使输出移动 2.5 K 的扰动，闭环后使输出移动多少？
- [x] 0.5 K
- [ ] 0.625 K
- [ ] 2 K
> 闭合回路把影响除以 $1+L=5$。2 K 是影响乘以 $T=L/(1+L)$ 的结果，这里它是传感器偏差幅值的传递倍数。

? 定速巡航每秒采样一次，$k_p=3{,}000$ N/(m/s)。受到扰动后会怎样？
- [ ] 它比 600 N/(m/s) 时更快地稳定下来，误差也更小
- [x] 它发散，因为每秒都把误差与其平衡值之差乘以约 −1.49
- [ ] 它会稳定下来，但途中有振荡
> $h=1$ s 时的上限是 $(1+a)/b_h=2{,}400.5$ N/(m/s)。连续时间中不存在这个上限；是采样造成了它。

? 在这个连续时间负反馈回路中，让比例增益无限增大，哪种稳态误差仍然存在？
- [ ] 未预先告知控制器的扰动
- [ ] 被控对象增益 20% 的误差
- [x] 它自己的传感器的误差
> 传感器的加性偏差乘以 $-T=-L/(1+L)$ 后到达输出，增益增大时这个因子趋于 $-1$。
```
