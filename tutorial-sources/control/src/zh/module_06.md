---
title: 稳定裕度与鲁棒性
part: 2
minutes: 95
needs: 模块 3 到 5
lead: 用奈奎斯特判据从回路的频率响应判断稳定性，用增益裕度、相位裕度和灵敏度峰值衡量回路离失稳有多远，理解在相对阶至少为 2 等条件下，为什么某些频段的扰动得到抑制，另一些频段的扰动却会被放大，并算出时滞的代价。对本课的积分回路，时滞本身就限制了增益。
goals:
  - 陈述奈奎斯特判据，通过数曲线包围 −1 的次数来应用它，并用闭环极点加以检验；$10/(s+1)^3$ 绕 −1 两圈，在右半平面有两个闭环极点
  - 手算并用 python-control 计算增益裕度、相位裕度和灵敏度峰值，并正确理解 python-control 的命名；$2/(s+1)^3$ 在 $\sqrt3$ rad/s 处的增益裕度为 4，相位裕度为 67.60°，灵敏度峰值 $M_s=5/3$
  - 说明灵敏度函数 $S$ 和 $T$ 限制了什么，验证 Bode 灵敏度积分，并给带时滞的回路定出界限；对 $ke^{-s\tau}/s$，相位裕度为 $\pi/2-k\tau$，临界增益为 $\pi/(2\tau)$
---

模块 3 根据闭环极点判断稳定性。这需要一个足以算出极点的模型，而且只能回答是或否。设计者需要更多信息。在回路开始振荡之前，被控对象的增益能增大多少，能承受多少额外的滞后，测量值能迟到多久？答案来自回路的频率响应（frequency response）$L(j\omega)$（模块 5），它既可以由模型算出，也可以在运行中的系统上测得。本课推导奈奎斯特判据（Nyquist criterion），它从曲线 $L(j\omega)$ 上读出稳定性；以增益裕度（gain margin）、相位裕度（phase margin）和灵敏度峰值（peak sensitivity）衡量这条曲线离点 −1 有多远；用 Bode 灵敏度积分（Bode's sensitivity integral）说明相对阶至少为 2 的回路无法在所有频率上都削弱输出扰动；并量化时滞（time delay）对回路的影响。监控指标的传输延迟就是计算系统中常见的时滞。两个回路贯穿全课：$L(s)=2/(s+1)^3$，它稳定且留有余地；以及 $10/(s+1)^3$，它不稳定。

## 奈奎斯特判据 {#nyquist}

在模块 3 的回路中，开环传递函数（loop transfer function）为 $L=PC$，采用单位负反馈，闭环极点是 $1+L(s)=0$ 的根。若 $L=n(s)/d(s)$ 已约分至最简，它们就是 $d+n$ 的根：对 $K/(s+1)^3$，是 $(s+1)^3+K$ 的根。奈奎斯特判据不必求出这些根，就能数出其中有多少个位于右半平面。

它建立在**辐角原理**（argument principle）之上。设 $f$ 是两个多项式之比，让 $s$ 沿一条不经过 $f$ 的任何零点或极点的简单闭合曲线顺时针走一圈。这时 $f(s)$ 绕原点顺时针转 $Z-P$ 圈，其中 $Z$ 和 $P$ 分别是 $f$ 在曲线内部的零点数和极点数，均按重数计。忽略不影响辐角变化的非零常数因子后，$f$ 是因子 $s-z_i$ 之积除以因子 $s-p_k$ 之积，而辐角相加。如果 $z_i$ 在曲线内部，$s-z_i$ 的辐角顺时针转一整圈；如果 $z_i$ 在曲线外部，辐角回到起始值，转不满一圈；极点的因子在分母上，所以朝相反方向转。

取 $f=1+L$，曲线取**奈奎斯特围线**（Nyquist contour）：沿虚轴从 $-jR$ 向上到 $jR$，再沿半径为 $R$ 的半圆经右半平面返回；$R$ 足够大时，这就是绕整个右半平面顺时针走一圈。$1+L$ 在围线内部的零点就是右半平面内的闭环极点，而 $1+L$ 的极点就是 $L$ 的极点。在半圆上，严格真（strictly proper）的 $L$ 缩小到 0，所以 $1+L$ 停留在 1 附近，不增加圈数。在虚轴上，$1+L(j\omega)$ 绕原点转动的方式，与 $L(j\omega)$ 绕 −1 转动的方式完全相同。因此，记 $N$ 为 $\omega$ 从 $-\infty$ 变到 $\infty$ 时曲线 $L(j\omega)$ 顺时针包围（encirclement）−1 的次数，逆时针包围计为负，则
$$
Z=N+P .
$$
这就是**奈奎斯特判据**。$Z$ 是右半平面内的闭环极点数，$P$ 是 $L$ 在右半平面的极点数，后者由被控对象和控制器可知。先检查曲线是否经过 −1。若经过，闭环就有虚轴极点。在不经过的前提下，$Z=0$，即 $N=-P$ 时，闭环稳定。对稳定的 $L$，$P=0$，规则很简短：闭环稳定当且仅当**奈奎斯特图**（Nyquist plot），即曲线 $L(j\omega)$，不经过 −1 且绕它的净圈数为零。对负频率，$L(-j\omega)$ 是 $L(j\omega)$ 的共轭复数，所以这一半曲线是另一半关于实轴的镜像；图中通常只画 $\omega>0$ 的部分，演示也是这样。$L$ 在虚轴上的极点，例如积分器的极点，要向右半平面绕一个小弯，使该极点留在围线外。若要判断内部稳定性，还需检查零极点相消是否隐藏了不稳定模态。最后一节的积分回路则改用裕度来判断。

为什么不直接计算极点？已知不稳定极点数和必要的绕行方式后，这个判据直接使用频率响应。它适用于时滞 $e^{-s\tau}$，后者不是多项式之比，会带来无穷多个闭环极点；它也适用于在运行中的系统上测得、完全没有模型的频率响应。而且它显示出曲线离 −1 有多近，这正是裕度所衡量的。

::: example 三个惯性环节：稳定与不稳定
对 $L=K/(s+1)^3$ 且 $K>0$，相位为 $-3\arctan\omega$，由于 $\arctan\sqrt3=60°$，它在 $\omega=\sqrt3$ 处到达 −180°。这时 $1+j\sqrt3=2e^{j\pi/3}$，所以
$$
L(j\sqrt3)=\frac{K}{8e^{j\pi}}=-\frac K8 .
$$
曲线在 $\omega=0$ 时从 $K$ 出发，顺时针旋进原点，对 $\omega>0$ 在 $-K/8$ 处穿过负实轴一次。$K=2$ 时穿越点在 −0.25，−1 位于曲线之外，所以 $N=0$；又因 $P=0$，所以 $Z=0$。确实，由 $(s+1)^3=-2$ 得 $s=-1+2^{1/3}e^{\pm j\pi/3}=-0.370\pm1.091j$ 和 $s=-1-2^{1/3}=-2.260$，全都在左半平面。$K=10$ 时穿越点在 −1.25，越过了 −1。曲线的两半（正频率和负频率）各自带着 $1+L$ 绕原点顺时针转一圈，所以 $N=2$，$Z=2$：右半平面有两个闭环极点。它们是 $-1+10^{1/3}e^{\pm j\pi/3}=0.0772\pm1.8658j$，另外还有 $-3.1544$。边界是 $K=8$，这时曲线经过 −1，两个闭环极点位于虚轴上的 $\pm j\sqrt3$。代码示例用数值方法数出包围次数，与 python-control 的计数对照，并求出极点。
```check
same(3*atan(sqrt(3)), pi)
same(expand((1 + I*sqrt(3))**3), -8)
same(simplify(k/(1 + I*sqrt(3))**3), -k/8)
same(Abs(1 + I*sqrt(3)), 2)
same(arg(1 + I*sqrt(3)), pi/3)
rounds(-Rational(2, 8), "-0.25")
rounds(-Rational(10, 8), "-1.25")
r2_ = -1 + 2**Rational(1, 3)*exp(I*pi/3)
near(N(expand((r2_ + 1)**3) + 2, 30), 0, 1e-25)
rounds(re(r2_), "-0.370")
rounds(im(r2_), "1.091")
rounds(-1 - 2**Rational(1, 3), "-2.260")
same((-1 - 2**Rational(1, 3) + 1)**3, -2)
r10_ = -1 + 10**Rational(1, 3)*exp(I*pi/3)
near(N(expand((r10_ + 1)**3) + 10, 30), 0, 1e-25)
rounds(re(r10_), "0.0772")
rounds(im(r10_), "1.8658")
rounds(-1 - 10**Rational(1, 3), "-3.1544")
holds(re(r10_) > 0)
same(expand((I*sqrt(3) + 1)**3 + 8), 0)
```
:::

## 裕度与灵敏度函数 {#margins}

对下述两种穿越各有一次且均向下穿越的稳定闭环，**增益裕度** $g_m$ 是闭环失稳之前回路增益能够增大的倍数，**相位裕度** $\varphi_m$ 是回路还能承受的额外相位滞后。两者各在一个穿越频率处读出。在**相位穿越频率**（phase crossover frequency）$\omega_{pc}$ 处，$L$ 的相位为 −180°，且
$$
g_m=1/|L(j\omega_{pc})| .
$$
在**增益穿越频率**（gain crossover frequency）$\omega_{gc}$ 处，增益 $|L|$ 为 1，且
$$
\varphi_m=180°+\arg L(j\omega_{gc}) .
$$
两者都衡量奈奎斯特图离 −1 有多远，一个沿负实轴衡量，另一个沿单位圆衡量。对于相位只下穿 −180° 一次、增益只下穿 1 一次的稳定 $L$，闭环稳定当且仅当 $g_m>1$ 且 $\varphi_m>0$。由第二个读数还能得到第三个：时滞 $\tau$ 在穿越频率处取走 $\omega_{gc}\tau$ 弧度的相位而不改变增益（最后一节），所以**时滞裕度**（delay margin），即该稳定回路首次达到稳定边界的时滞，为 $\varphi_m/\omega_{gc}$，其中 $\varphi_m$ 以弧度计。若有多个穿越频率，须逐一检查，找出最先失稳的时刻。

python-control 用 `gm, pm, wcg, wcp = ct.margin(L)` 计算裕度，它的命名需要留意。它的文档字符串把 `wcg` 描述为“Crossover frequency associated with gain margin (phase crossover frequency), where phase crosses below -180 degrees”（与增益裕度对应的穿越频率，即相位穿越频率，相位在此处下穿 −180 度），而 `wcp` 是与相位裕度对应的穿越频率，增益在此处下穿 1。所以无论名字看上去像什么，`wcg` 都是相位穿越频率，而且增益裕度是倍数，不是分贝。`ct.stability_margins` 返回 `(gm, pm, sm, wpc, wgc, wms)`，名字更清楚，还多了两个数，下面几段会解释。

两个裕度只检查两个方向，奈奎斯特图可能在两者之间从 −1 近旁经过。灵敏度函数衡量所有方向。设扰动 $d$ 加在输出上，噪声 $n$ 加在测量值上，于是 $y=L(r-y-n)+d$。那么
$$
y=Tr+Sd-Tn,
$$
其中 $S=1/(1+L)$ 是**灵敏度函数**（sensitivity function），$T=L/(1+L)$ 是**补灵敏度函数**（complementary sensitivity function），且 $S+T=1$。

- $|S(j\omega)|$ 是反馈使频率为 $\omega$ 的扰动改变的倍数；没有反馈时，扰动会原样通过。它还缩放模型误差：$dT/T=S\,dP/P$，所以在 $|S|=0.1$ 处，被控对象 10% 的误差按一阶近似使闭环响应改变约 1%。设计者希望在扰动和模型误差所在的频段 $|S|$ 很小，通常是低频段。
- $|T(j\omega)|$ 是传感器噪声到达输出的比例，它还限制了模型可以错到什么程度。假设标称回路传递函数严格真有理，闭环内部稳定。如果真实的被控对象是 $P(1+\Delta)$，且 $\Delta$ 稳定、真有理，那么只要在每个频率上都有 $|\Delta(j\omega)T(j\omega)|<1$，回路就保持稳定。这是因为 $1+L(1+\Delta)=(1+L)(1+T\Delta)$。新增反馈回路的开环传递函数 $T\Delta$ 稳定，其奈奎斯特图位于单位圆内，不可能包围或经过 −1。设计者希望在模型不准的频段 $|T|$ 很小，通常是高频段，未建模的惯性环节和时滞就在那里。
- 由于 $S+T=1$，两者不可能在同一频率上都很小。通常的折中是让 $S$ 在低频小，让 $T$ 在高频小。设计控制器，使两者在每个频率上都低于选定的界限，这就是 $H_\infty$ 控制，超出了本系列的范围。

**灵敏度峰值** $M_s=\max_\omega|S(j\omega)|=1/\min_\omega|1+L(j\omega)|$ 是奈奎斯特图到 −1 的最短距离的倒数，它同时约束两个裕度。曲线始终位于以 −1 为圆心、半径为 $1/M_s$ 的圆上或圆外。先考虑增益增大时失稳的界限 $g_m>1$，并假设相位裕度为正、$M_s>1$。在相位穿越频率处，曲线位于 $-1/g_m$，所以 $1-1/g_m\ge1/M_s$；在增益穿越频率处，曲线位于单位圆上，与 −1 相隔角度 $\varphi_m$，距离为 $2\sin(\varphi_m/2)$。因此
$$
g_m\ge\frac{M_s}{M_s-1},\qquad \varphi_m\ge2\arcsin\frac1{2M_s} .
$$
常用的设计目标是 $M_s\le2$，在上述条件下它保证 $g_m\ge2$ 和 $\varphi_m\ge28.96°$。若增益**降低**到临界倍数 $g_m<1$，距离则为 $1/g_m-1$，相应的界为 $g_m\le M_s/(M_s+1)$。python-control 的 `sm` 是 $1/M_s$，`wms` 是它出现的频率。
```check
P_, C_ = symbols('P_ C_', positive=True)
T_ = P_*C_/(1 + P_*C_)
same(simplify(diff(T_, P_)*P_/T_), 1/(1 + P_*C_))
L_ = symbols('L_')
same(simplify(1/(1 + L_) + L_/(1 + L_)), 1)
yy_, rr_, dd_, nn_ = symbols('yy_ rr_ dd_ nn_')
same(solve(Eq(yy_, L_*(rr_ - yy_ - nn_) + dd_), yy_)[0], L_/(1 + L_)*rr_ + dd_/(1 + L_) - L_/(1 + L_)*nn_)
same(Rational(1, 10)*10, 1)
gm_s, Ms_s = symbols('gm_s Ms_s', positive=True)
same(solve(Eq(1 - 1/gm_s, 1/Ms_s), gm_s)[0], Ms_s/(Ms_s - 1))
ph_s = symbols('ph_s', positive=True)
same(simplify(Abs(exp(I*(pi - ph_s)) + 1)**2), 4*sin(ph_s/2)**2)
same(2/(2 - 1), 2)
rounds(2*asin(Rational(1, 4))*180/pi, "28.96")
```

::: example 两个主线回路的裕度与灵敏度
对 $L=2/(s+1)^3$，在 $\omega_{pc}=\sqrt3=1.732$ rad/s 处 $g_m=8/2=4$（12.04 dB）。增益 $2/(1+\omega^2)^{3/2}$ 在 $\omega_{gc}=\sqrt{2^{2/3}-1}=0.7664$ rad/s 处为 1，那里的相位是 −112.40°，所以 $\varphi_m=67.60°$，时滞裕度为 $1.1798/0.7664=1.539$ s。`ct.margin` 返回 $(4.0, 67.60, 1.732, 0.7664)$。对 $K=10$，$g_m=0.8$，在 1.908 rad/s 处 $\varphi_m=-7.03°$：不稳定，与奈奎斯特图的结论一致。回到 $K=2$，在零频率处 $S=1/3$，$T=2/3$：恒定扰动被削减到三分之一，而参考值的单位阶跃最终停在 2/3，因为回路没有积分器（模块 4）。记 $x=\omega^2$，
$$
|1+L|^2=\frac{x^3+3x^2-9x+9}{(1+x)^3},
$$
它在 $x=3/2$ 处最小，值为 0.36。所以曲线在 $\omega=1.2247$ rad/s 处离 −1 最近，距离为 0.6，$M_s=5/3=1.667$；`ct.stability_margins` 报告 `sm` 为 0.6000，`wms` 为 1.2247。这些界限保证 $g_m\ge2.5$ 和 $\varphi_m\ge34.92°$，而实际的裕度 4 和 67.60° 更好。最大的 $|T|$ 恰好为 1，出现在 1 rad/s 处，那里 $\operatorname{Re}L=-1/2$。把增益加倍到 $K=4$，增益裕度减半为 2，相位裕度降到 27.14°（练习 6.1），$M_s$ 升到 3。
```check
same(Rational(8, 2), 4)
rounds(20*log(4, 10), "12.04")
rounds(sqrt(3), "1.732")
wgc_ = sqrt(2**Rational(2, 3) - 1)
rounds(wgc_, "0.7664")
same(2/(1 + wgc_**2)**Rational(3, 2), 1)
rounds(-3*atan(wgc_)*180/pi, "-112.40")
pm_ = 180 - 3*atan(wgc_)*180/pi
rounds(pm_, "67.60")
rounds(pm_*pi/180, "1.1798")
rounds((pm_*pi/180)/wgc_, "1.539")
same(Rational(8, 10), Rational(4, 5))
w10_ = sqrt(10**Rational(2, 3) - 1)
rounds(w10_, "1.908")
rounds(180 - 3*atan(w10_)*180/pi, "-7.03")
same(1/(1 + 2), Rational(1, 3))
same(2/(1 + 2), Rational(2, 3))
xx_ = symbols('xx_', positive=True)
Lx_ = 2/(1 + I*sqrt(xx_))**3
num6_ = expand((3 - 3*xx_)**2 + xx_*(3 - xx_)**2)
same(num6_, xx_**3 + 3*xx_**2 - 9*xx_ + 9)
same(simplify(expand(Abs(1 + Lx_)**2 - num6_/(1 + xx_)**3)), 0)
f6_ = num6_/(1 + xx_)**3
same(solve(diff(f6_, xx_), xx_), [Rational(3, 2)])
same(f6_.subs(xx_, Rational(3, 2)), Rational(36, 100))
same(sqrt(Rational(36, 100)), Rational(3, 5))
rounds(sqrt(Rational(3, 2)), "1.2247")
same(1/Rational(3, 5), Rational(5, 3))
rounds(Rational(5, 3), "1.667")
same(Rational(5, 3)/(Rational(5, 3) - 1), Rational(5, 2))
rounds(2*asin(Rational(3, 10))*180/pi, "34.92")
T6_ = 4/num6_
same(solve(diff(num6_, xx_), xx_), [1])
same(T6_.subs(xx_, 1), 1)
same(re(2/(1 + I)**3), -Rational(1, 2))
```
:::

回路能让 $|S|$ 在每个频率上都很小吗？对相对阶至少为 2 的有理回路，不能。**Bode 灵敏度积分**（Bode，1945）指出，如果 $L$ 在右半平面没有极点，极点数至少比零点数多两个（**相对阶**（relative degree）至少为 2），并且闭环稳定，那么
$$
\int_0^\infty\ln|S(j\omega)|\,d\omega=0 .
$$
如果 $L$ 在右半平面有极点 $p_k$，这个积分等于 $\pi\sum_k\operatorname{Re}p_k$，还要更大。在反馈能抑制扰动的频段内，$|S|<1$，$\ln|S|<0$，所以只要反馈在某个频段抑制扰动，就必定在另一些频段放大扰动。在 $\ln|S|$ 曲线下，正面积之和至少等于负面积之和的绝对值。开环没有不稳定极点时二者相等。这就是**水床效应**（waterbed effect）：在低频把灵敏度压下去，它就会在别处鼓起来。这里的频率轴是线性的，所以原则上鼓起的部分可以薄薄地摊在很宽的频带上；但在带宽以上，回路增益很小，$|S|$ 被钉在 1 附近，所以实践中鼓起的部分表现为穿越频率附近的一个峰。如果极点恰好只比零点多一个，右边改为 $\pi\sum_{\operatorname{Re}p_k>0}\operatorname{Re}p_k-\frac\pi2\lim_{s\to\infty}sL(s)$，对 $L=k/(s+1)$（$k>0$） 就是 $-\pi k/2$：这样的回路可以在每个频率上都保持 $|S|<1$。真实的回路在高频处还有来自传感器、执行器和滤波器的惯性环节，相对阶也随之升高。
```check
k_ = symbols('k_', positive=True)
same(limit(s*k_/(s + 1), s, oo), k_)
```

::: example 实测水床效应
取 $K/(s+1)^3$，$K=1$、2 和 4。在零频率处 $|S|=1/(1+K)$：1/2、1/3 和 1/5。$|1+L|=1$ 处 $|S|=1$，即 $|L|^2+2\operatorname{Re}L=0$ 处，对这些回路发生在 $\omega^2=(2+K)/6$：分别是 0.7071、0.8165 和 1 rad/s。低于这个频率时反馈抑制扰动，$\ln|S|$ 下的面积为 −0.3035、−0.5737 和 −1.0455。高于这个频率时的正面积与低于这个频率时的负面积恰好抵消。代码检验数值积分所得的残差绝对值是否小于 $10^{-10}$。与此同时，峰值 $M_s$ 从 $9/7=1.286$ 经 $5/3=1.667$ 升到 3。低频处更好的抑制，是用更高、离穿越频率更近的峰换来的。
```check
xx_ = symbols('xx_', positive=True)
Kk_ = symbols('Kk_', positive=True)
Lk_ = Kk_/(1 + I*sqrt(xx_))**3
same(simplify(expand(re(Lk_)*(1 + xx_)**3)), Kk_*(1 - 3*xx_))
same(simplify(Abs(Lk_)**2*(1 + xx_)**3), Kk_**2)
same(solve(Kk_**2 + 2*Kk_*(1 - 3*xx_), xx_), [(2 + Kk_)/6])
for K_, wtxt_ in [(1, "0.7071"), (2, "0.8165"), (4, "1")]:
    rounds(sqrt(Rational(2 + K_, 6)), wtxt_)
same([1/(1 + K_) for K_ in (1, 2, 4)], [Rational(1, 2), Rational(1, 3), Rational(1, 5)])
for K_, Ms_txt, Ms_exact in [(1, "1.286", Rational(9, 7)), (2, "1.667", Rational(5, 3)), (4, "3", 3)]:
    fK_ = ((1 + K_ - 3*xx_)**2 + xx_*(3 - xx_)**2)/(1 + xx_)**3
    crit_ = solve(diff(fK_, xx_), xx_)
    same(len(crit_), 1)
    same(1/sqrt(fK_.subs(xx_, crit_[0])), Ms_exact)
    rounds(Ms_exact, Ms_txt)
import mpmath as mp_
mp_.mp.dps = 30
for K_, below_txt in [(1, "-0.3035"), (2, "-0.5737"), (4, "-1.0455")]:
    lnS_ = lambda om, K_=K_: -mp_.log(abs(1 + K_/(1 + 1j*om)**3))
    w1_ = mp_.sqrt(mp_.mpf(2 + K_)/6)
    below_ = mp_.quad(lnS_, [0, w1_])
    above_ = mp_.quad(lnS_, [w1_, 2*w1_, 10, mp_.inf])
    rounds(below_, below_txt)
    rounds(above_, below_txt.replace("-", ""))
    holds(abs(below_ + above_) < 1e-20)
mp_.mp.dps = 15
```
:::

## 时滞 {#delay}

$\tau$ 秒的**时滞**把输入原样传下去，只是晚了：$y(t)=u(t-\tau)$，传递函数为 $e^{-s\tau}$。在 $s=j\omega$ 处，
$$
|e^{-j\omega\tau}|=1,\qquad \arg e^{-j\omega\tau}=-\omega\tau ,
$$
以弧度计。时滞不改变增益，而按与频率成正比的量取走相位：回路越快，付出的相位越多。它不是多项式之比，所以模块 3 的劳斯-赫尔维茨判据处理不了它，但奈奎斯特判据和裕度可以。`loops.margins` 精确地处理时滞。使用 python-control 时，可将含时滞的频率响应数据传给 `margin(mag, phase, omega)`，其中相位以度为单位。如果要把有理传递函数传给 `margin(sys)`，则可像本例一样用 `ct.pade(tau, n)` 近似时滞。分子和分母都是 $n$ 次多项式，其比值的泰勒级数与 $e^{-s\tau}$ 的前 $2n+1$ 项一致，在低频下近似精度高。

许多被控对象是积分型的：队列对到达与服务之差积分，水箱中的水量是净流入率的积分加上初始水量，小车的位置是速度的积分加上初始位置。在带时滞的比例控制下，回路为 $L(s)=ke^{-s\tau}/s$。它的增益 $k/\omega$ 在 $\omega_{gc}=k$ 处为 1，相位为 $-\pi/2-\omega\tau$。所以
$$
\begin{aligned}
\varphi_m&=\pi/2-k\tau,\\
\omega_{pc}&=\pi/(2\tau),\quad g_m=\pi/(2k\tau).
\end{aligned}
$$
对 $\tau>0$，闭环稳定的充要条件是 $0<k\tau<\pi/2$。增益达到**临界增益**（critical gain）$\pi/(2\tau)$ 时，$s=\pm jk$ 满足 $s+ke^{-s\tau}=0$，所以不能取这个端点。事实上，满足 $\operatorname{Re}s\ge0$ 的根必有 $|s|\le k$。若 $0<k\tau<\pi/2$，就有 $\cos(\tau\operatorname{Im}s)>0$，与 $\operatorname{Re}s=-k e^{-\tau\operatorname{Re}s}\cos(\tau\operatorname{Im}s)$ 矛盾。随 $k$ 增大，根每次穿越虚轴都向右走，因为此时 $ds/dk=s/[k(1+s\tau)]$ 的实部为正。在有限增益区间内，$|s|\le k$ 也排除了右半平面内的根逃向无穷远的可能。由于穿越频率就是 $k$，时滞也给回路的速度设了上限。45° 的相位裕度要求 $k\tau=\pi/4$，即穿越频率为 $0.785/\tau$；60° 要求 $0.524/\tau$：回路的校正速度不可能超过大约每个时滞一弧度。
```check
tau_, om_ = symbols('tau_ om_', positive=True)
same(Abs(exp(-I*om_*tau_)), 1)
kk_ = symbols('kk_', positive=True)
Ld_ = kk_*exp(-I*om_*tau_)/(I*om_)
same(simplify(Abs(Ld_)), kk_/om_)
same(simplify(Ld_.subs(om_, pi/(2*tau_))), -2*kk_*tau_/pi)
same(simplify(Ld_.subs(om_, kk_)/exp(-I*(pi/2 + kk_*tau_))), 1)
same(solve(Eq(pi/2 - kk_*tau_, pi/4), kk_)[0]*tau_, pi/4)
rounds(pi/4, "0.785")
same(solve(Eq(pi/2 - kk_*tau_, pi/3), kk_)[0]*tau_, pi/6)
rounds(pi/6, "0.524")
rounds(pi/20, "0.157")
```

::: example 一秒的时滞
取 $\tau=1$ s、$k=1$，$\varphi_m=90°-57.30°=32.70°$，$g_m=\pi/2\approx1.571$。稳定性边界为 $k=\pi/2$。$k=1.5$ 时裕度为 4.06°，$k=1.6$ 时为 −1.67°。精确的闭环极点证实了这一点。它们是 $s+ke^{-s\tau}=0$ 的根，有无穷多个。两边乘以 $\tau e^{s\tau}$ 得 $(s\tau)e^{s\tau}=-k\tau$，用 Lambert $W$ 函数可以解出：在分支 $n\in\mathbb Z$ 上，$s=W_n(-k\tau)/\tau$。在代码示例尝试的分支中，主分支给出最右边一对共轭根中的一个。这对根在 $k=1.5$ 时为 $-0.0328\pm1.5496j$，$k=1.6$ 时为 $0.0131\pm1.5791j$，分别恰好位于稳定半平面之内和之外。仿真将时滞放在测量通道中，得到相同的特征方程。在 100 到 120 s 之间，$k=1.5$ 时阶跃响应的最大绝对误差约为 0.0401，$k=1.6$ 时增长到超过 5。同样一秒的时滞，在 $2/(s+1)^3$ 的穿越频率处取走 0.7664 弧度，即 43.91°，给它留下 23.69° 的相位裕度。
```check
rounds(180/pi, "57.30")
rounds(90 - 180/pi, "32.70")
rounds(pi/2, "1.571")
rounds(90 - Rational(3, 2)*180/pi, "4.06")
rounds(90 - Rational(8, 5)*180/pi, "-1.67")
W15_ = LambertW(-Rational(3, 2)).evalf(30)
W16_ = LambertW(-Rational(8, 5)).evalf(30)
near(W15_*exp(W15_), -Rational(3, 2), 1e-25)
rounds(re(W15_), "-0.0328")
rounds(im(W15_), "1.5496")
rounds(re(W16_), "0.0131")
rounds(im(W16_), "1.5791")
near(W16_ + Rational(8, 5)*exp(-W16_), 0, 1e-25)
wgc_ = sqrt(2**Rational(2, 3) - 1)
rounds(wgc_*180/pi, "43.91")
rounds(wgc_*180/pi, "43.9")
rounds(180 - 3*atan(wgc_)*180/pi - wgc_*180/pi, "23.69")
```
:::

::: widget name=margins
从默认设置开始：三个惯性环节（“三个一阶滞后 1/(s + 1)³”），$K=2$，$\tau=0$。奈奎斯特图在 −0.25 处穿过负实轴，读数显示：$\omega_{pc}=1.732$ rad/s 处增益裕度为 4（12.04 dB），$\omega_{gc}=0.7664$ rad/s 处相位裕度为 67.60°，$M_s=1.667$，$1/M_s=0.6$，回路稳定。把 $K$ 增大到超过 8：穿越点越过 −1，增益裕度降到 1 以下，读数变为“不稳定”。回到 $K=2$，增大时滞（“时滞 τ”）。$\omega_{gc}$ 保持在 0.7664 rad/s，因为时滞不改变增益，但每秒时滞使相位裕度下降 43.9°，回路在 1.50 到 1.55 s 之间失稳，与 1.539 s 的时滞裕度的预测一致。观察奈奎斯特图如何随时滞增大而朝 −1 卷过去。然后选择积分器（“积分器 1/s”），取 $K=2$：它应当在多大的时滞下失稳？
:::

计算系统里到处是时滞，因为它们的测量值总是迟到。Kubernetes 的水平 Pod 自动扩缩器（Horizontal Pod Autoscaler）默认每 15 s 协调一次（见 Kubernetes 的 `pkg/controller/podautoscaler` 中 `config/v1alpha1/defaults.go` 里的 `HorizontalPodAutoscalerSyncPeriod`），它设定的副本数一直保持到下一次同步。将每个采样值保持 $h$ 秒也会引入相位滞后：保持器的频率响应是
$$
\frac{1-e^{-j\omega h}}{j\omega h}=e^{-j\omega h/2}\,\frac{\sin(\omega h/2)}{\omega h/2},
$$
即恰好 $h/2$ 的时滞乘以一个实因子，当 $\omega h$ 很小时这个因子接近 1，在 $\omega h=0.4$ 处为 0.9933（模块 7 推导保持器）。因此在低频下，单是 15 s 的同步周期就相当于引入了 7.5 s 的时滞，而读取时就已经过时的指标还要再加上它的“年龄”。考虑一个队列，每个副本的服务速率为 $\mu=10$ 个请求/秒，$\dot q=\lambda-\mu n$，由比例自动扩缩器 $n=n_0+k_p(q-q^*)$ 控制。它的回路是 $\mu k_pe^{-s\tau}/s$，即带时滞的积分器，所以取 $\tau=7.5$ s 时，估计表明它在 $\mu k_p<\pi/15$ 时稳定，即每个排队请求 $k_p<0.0209$ 个副本，而 45° 的裕度需要 $k_p\approx0.0105$，即穿越频率 0.105 rad/s。采样回路本身更严格。取 $n_0=\lambda/\mu$ 和 $k_p>0$，若队列始终非空，则在一次同步期间，队列误差的变化量是它自身的 $-\mu k_ph$ 倍，$e_{k+1}=(1-\mu k_ph)e_k$，当且仅当 $0<\mu k_ph<2$ 时才稳定：$k_p<0.0133$，而不是 0.0209；取 45° 裕度所对应的未舍入增益 $k_p=\pi/300\approx0.0105$ 时，误差每次同步都改变符号，绝对值变为原来的约 0.571 倍。$h/2$ 的时滞是低频估计，而这个回路恰恰在估计最弱的奈奎斯特频率（Nyquist frequency）处失稳（模块 7）。模块 4 的 PI 控制器是按队列被即时测量来设计的。它的回路 $\mu(k_ps+k_i)/s^2$ 在 0.690 rad/s 处有 65.16° 的相位裕度（练习 5.2），而 $1.137/0.690=1.648$ s 的时滞就会把它全部耗尽，所以在 15 s 的同步周期下，时滞是这个值的四倍多，回路将不稳定。模块 7 精确地分析采样回路，模块 12 为迟到的指标设计自动扩缩器。
```check
hh_ = symbols('hh_', positive=True)
same(simplify(((1 - exp(-I*om_*hh_))/(I*om_*hh_) - exp(-I*om_*hh_/2)*sin(om_*hh_/2)/(om_*hh_/2)).rewrite(exp)), 0)
same(pi/(2*Rational(15, 2)), pi/15)
rounds(pi/15/10, "0.0209")
rounds(pi/(4*Rational(15, 2))/10, "0.0105")
rounds(pi/(4*Rational(15, 2)), "0.105")
rounds(2/(10*15), "0.0133")
rounds(1 - 10*(pi/(4*Rational(15, 2))/10)*15, "-0.571")
mu_, ki_, zeta_ = 10, Rational(2, 100), Rational(7, 10)
kp_ = 2*zeta_*sqrt(mu_*ki_)/mu_
wgc_pi = sqrt(((mu_*kp_)**2 + sqrt((mu_*kp_)**4 + 4*(mu_*ki_)**2))/2)
pm_pi = atan(wgc_pi/(ki_/kp_))
rounds(pm_pi*180/pi, "65.16")
rounds(pm_pi, "1.137")
rounds(wgc_pi, "0.690")
rounds(pm_pi/wgc_pi, "1.648")
holds(Rational(15, 2)/(pm_pi/wgc_pi) > 4)
x4_ = Rational(2, 5)
rounds(sin(x4_/2)/(x4_/2), "0.9933")
```

::: compute 奈奎斯特判据、裕度、水床效应与时滞
代码块从本系列的库 `loops.py` 复制而来：`tf_eval`、`poles`、`freqresp`、`margins` 和 `sensitivity_peak`。本课新增的有：`encirclements`，数出 $1+L(j\omega)$ 绕原点的圈数；`sensitivity_integral`，用 SciPy 的 `quad` 积分 $\ln|S|$，在 $|S|=1$ 处分段；以及 `delay_loop_error`，仿真一个经由时滞反馈的积分器。代码块打印：(1) 用 NumPy 和 python-control 的 `nyquist_response` 数出的包围次数，与闭环极点对照；(2) 由 `loops.margins`、`ct.margin` 和 `ct.stability_margins` 求出的裕度，以及 $M_s$ 和它所保证的裕度；(3) 三个增益下以及一个相对阶为 1 的回路的 Bode 灵敏度积分；(4) 带一秒时滞的积分器：分别由公式、`loops.margins` 以及 python-control 中的 Padé 近似（Padé approximation）求出的相位裕度，由 Lambert $W$ 求出的最右闭环极点，以及仿真的误差；(5) 模块 4 的 PI 自动扩缩器的裕度、保持器的相位，以及同步周期为 15 s 的比例自动扩缩器的增益上限，分别由时滞估计和采样回路求出。运行约需 2 秒。
```python
import math

import numpy as np
import scipy.integrate as sint
import scipy.optimize as sopt
import scipy.special as sspec

# ---- from loops.py, the series' library ----------------------------------------------------------------

def tf_eval(num, den, s):
    """G(s) = num(s)/den(s) at a complex point or array of points."""
    return np.polyval(num, s) / np.polyval(den, s)


def poles(den):
    """Roots of the denominator, sorted by real part then imaginary part."""
    r = np.roots(den)
    return r[np.lexsort((r.imag, r.real))]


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


def sensitivity_peak(num, den, delay=0.0, wmin=1e-4, wmax=1e4, points=40001):
    """Ms = max over w of |S(jw)| = 1/min |1 + L(jw)|, the inverse of the shortest distance from the Nyquist
    curve to -1, and the frequency where it occurs (grid maximum)."""
    w = np.logspace(np.log10(wmin), np.log10(wmax), points)
    S = 1 / np.abs(1 + freqresp(num, den, w, delay))
    k = int(np.argmax(S))
    return S[k], w[k]


# ---- new in this lesson ----------------------------------------------------------------------------------

def encirclements(num, den, wmax=1e6, points=400001):
    """Net clockwise encirclements of -1 by L(jw) as w runs from -wmax to wmax (L strictly proper, with no
    poles on the imaginary axis): minus the total change in the angle of 1 + L(jw), divided by 2 pi."""
    half = np.logspace(-6, np.log10(wmax), points // 2)
    w = np.concatenate([-half[::-1], [0.0], half])
    angle = np.unwrap(np.angle(1 + freqresp(num, den, w)))
    return -(angle[-1] - angle[0]) / (2 * np.pi)


def sensitivity_integral(num, den):
    """Bode's integral of ln|S(jw)| over w from 0 to infinity, split at the frequency where |S| = 1
    (the lowest crossing): returns (that frequency, the area below it, the area above it, their sum)."""
    lnS = lambda x: -math.log(abs(1 + freqresp(num, den, x)))
    w = np.logspace(-4, 4, 4001)
    k = int(np.argmax(np.abs(1 + freqresp(num, den, w)) < 1))
    w1 = sopt.brentq(lambda x: abs(1 + freqresp(num, den, x)) - 1, w[k - 1], w[k], xtol=1e-14)
    below = sint.quad(lnS, 0, w1, limit=200)[0]
    above = sint.quad(lnS, w1, np.inf, limit=200)[0]
    return w1, below, above, below + above


def delay_loop_error(k, tau, t_end, h=0.001):
    """Simulate y' = k (1 - y(t - tau)) from rest, the unit-step response of the loop k e^(-s tau)/s with
    unity feedback, by Euler steps of h with the delay as a buffer of tau/h samples; return the largest
    |1 - y| over the last 20 s."""
    d, n = int(round(tau / h)), int(round(t_end / h))
    y = np.zeros(n + 1)
    for i in range(n):
        y[i + 1] = y[i] + h * k * (1 - (y[i - d] if i >= d else 0.0))
    return np.max(np.abs(1 - y[-int(round(20 / h)):]))


import control as ct   # python-control 0.10.2, to compare

lags = [1.0, 3.0, 3.0, 1.0]                            # (s + 1)^3

print("1. The Nyquist criterion: encirclements of -1 against closed-loop poles in the right half-plane")
cases = [("2/(s+1)^3", [2.0], lags), ("8.5/(s+1)^3", [8.5], lags), ("10/(s+1)^3", [10.0], lags),
         ("2/(s-1)", [2.0], [1.0, -1.0]), ("0.5/(s-1)", [0.5], [1.0, -1.0])]
print("   loop            P   N (NumPy)  N (python-control)  Z = N + P  closed-loop poles in the RHP")
for label, num, den in cases:
    P = int(np.sum(poles(den).real > 0))
    N = encirclements(num, den)
    count = ct.nyquist_response(ct.tf(num, den)).count
    cl = poles(np.polyadd(den, num))
    cl_ct = ct.feedback(ct.tf(num, den)).poles()
    assert np.allclose(np.sort_complex(cl), np.sort_complex(cl_ct))
    print(f"   {label:13s}  {P:2d}  {round(N, 4) + 0.0:8.4f}  {count:10d}           {round(N) + P:4d}       "
          f"{int(np.sum(cl.real > 0))}: " + ", ".join(f"{p.real:.4f}{p.imag:+.4f}j" for p in cl if p.real > 0))
print("   closed-loop poles of 10/(s+1)^3:", ", ".join(f"{p.real:.4f}{p.imag:+.4f}j" for p in poles(np.polyadd(lags, [10.0]))))

print("2. Margins and sensitivity: loops.margins against python-control")
for K in (2.0, 4.0, 10.0):
    m = margins([K], lags)
    gm, pm, wcg, wcp = ct.margin(ct.tf([K], lags))
    gm2, pm2, sm, wpc, wgc, wms = ct.stability_margins(ct.tf([K], lags))
    print(f"   K = {K:4.1f}  mine:   gm {m['gm']:.4f} ({20 * math.log10(m['gm']):6.2f} dB) at wpc {m['wpc']:.4f}, "
          f"pm {m['pm']:7.2f}° at wgc {m['wgc']:.4f}")
    print(f"             margin: gm {gm:.4f}, pm {pm:7.2f}°, wcg {wcg:.4f} (phase crossover), wcp {wcp:.4f} (gain crossover)")
    if K < 8:
        Ms, wMs = sensitivity_peak([K], lags)
        print(f"             Ms {Ms:.4f} at {wMs:.4f} rad/s; stability_margins: sm {sm:.4f} at wms {wms:.4f}, 1/sm {1 / sm:.4f}; "
              f"guaranteed gm >= {Ms / (Ms - 1):.2f}, pm >= {math.degrees(2 * math.asin(1 / (2 * Ms))):.2f}°")
w = np.logspace(-4, 4, 40001)
L2 = freqresp([2.0], lags, w)
T2 = np.abs(L2 / (1 + L2))
print(f"   2/(s+1)^3: S(0) = {abs(1 / (1 + L2[0])):.4f}, T(0) = {T2[0]:.4f}, largest |T| {T2.max():.4f} at {w[T2.argmax()]:.4f} rad/s")
print(f"   2/(s-1): python-control's margin {tuple(round(float(v), 4) for v in ct.margin(ct.tf([2.0], [1.0, -1.0])))}; "
      f"|S(jw)| between {np.min(1 / np.abs(1 + freqresp([2.0], [1.0, -1.0], w))):.6f} and "
      f"{np.max(1 / np.abs(1 + freqresp([2.0], [1.0, -1.0], w))):.6f}")

print("3. Bode's sensitivity integral: the area of ln|S| below 1 equals the area above")
for K in (1.0, 2.0, 4.0):
    w1, below, above, total = sensitivity_integral([K], lags)
    assert abs(total) < 1e-10
    print(f"   K = {K:3.1f}: |S| = 1 at {w1:.4f} rad/s; |S(0)| = {1 / (1 + K):.4f}; area below {below:.4f}, above {above:+.4f}, "
          f"|sum| < 1e-10; Ms {sensitivity_peak([K], lags)[0]:.4f}")
total1 = sint.quad(lambda x: -math.log(abs(1 + freqresp([2.0], [1.0, 1.0], x))), 0, np.inf, limit=400)[0]
print(f"   relative degree 1, 2/(s+1): integral {total1:.4f} (-pi k/2 = {-math.pi:.4f})")

print("4. Time delay: L = k e^(-s tau)/s with tau = 1 s")
tau = 1.0
print("   k     pm = 90 - k tau (deg)  loops.margins     pade(6) + margin  rightmost pole (Lambert W)   max |1 - y|, 100-120 s")
for k in (0.5, 1.0, 1.5, 1.6):
    m = margins([k], [1.0, 0.0], delay=tau)
    num_p, den_p = ct.pade(tau, 6)
    Lp = ct.tf([k], [1.0, 0.0]) * ct.tf(num_p, den_p)
    pm_pade = ct.margin(Lp)[1]
    branches = [sspec.lambertw(-k * tau, b) / tau for b in range(-3, 4)]
    right = branches[3]                                # the principal branch, b = 0
    assert all(right.real >= z.real - 1e-12 for z in branches)
    err = delay_loop_error(k, tau, 120.0)
    print(f"   {k:3.1f}   {90 - math.degrees(k * tau):8.2f}               {m['pm']:7.2f}° gm {m['gm']:.4f}   "
          f"{pm_pade:7.2f}°          {right.real:+.4f}{right.imag:+.4f}j            {err:.3f}")
print(f"   largest stable gain pi/(2 tau) = {math.pi / (2 * tau):.4f}")
m3 = margins([2.0], lags)
tau_max = math.radians(m3["pm"]) / m3["wgc"]
print(f"   2/(s+1)^3: delay margin {tau_max:.4f} s; with a delay of 1.50 s pm {margins([2.0], lags, delay=1.5)['pm']:.2f}°, "
      f"with 1.55 s {margins([2.0], lags, delay=1.55)['pm']:.2f}°")
print(f"   2/(s+1)^3 with 1 s of delay: pm {margins([2.0], lags, delay=1.0)['pm']:.2f}°, largest stable K "
      f"{2.0 * margins([2.0], lags, delay=1.0)['gm']:.4f}")

print("5. Late metrics: a queue (mu = 10 per replica) under an autoscaler")
mu, ki, zeta = 10.0, 0.02, 0.7
kp = 2 * zeta * math.sqrt(mu * ki) / mu
m = margins([mu * kp, mu * ki], [1.0, 0.0, 0.0])
print(f"   Module 4's PI (kp = {kp:.4f}, ki = {ki}): pm {m['pm']:.2f}° at wgc {m['wgc']:.4f} rad/s; "
      f"a delay of {math.radians(m['pm']) / m['wgc']:.3f} s removes it all")
h = 15.0
x = 0.4
hold = (1 - np.exp(-1j * x)) / (1j * x)
print(f"   a sample-and-hold of h = {h:.0f} s at w h = {x}: phase {math.degrees(np.angle(hold)):.2f}° = -w h/2 "
      f"({-math.degrees(x / 2):.2f}°), gain {abs(hold):.4f}")
tau = h / 2
print(f"   proportional autoscaler n = kp (q - q*), loop {mu:.0f} kp e^(-s tau)/s with tau = {tau} s: stable for "
      f"kp < pi/(2 tau mu) = {math.pi / (2 * tau * mu):.4f}; for a 45° margin kp = {math.pi / (4 * tau * mu):.4f}, "
      f"crossover {math.pi / (4 * tau):.4f} rad/s")
print(f"   the sampled loop e[k+1] = (1 - mu kp h) e[k]: stable for kp < 2/(mu h) = {2 / (mu * h):.4f}; "
      f"at kp = {math.pi / (4 * tau * mu):.4f} its pole is {1 - mu * h * math.pi / (4 * tau * mu):.3f}")
```
```output
1. The Nyquist criterion: encirclements of -1 against closed-loop poles in the right half-plane
   loop            P   N (NumPy)  N (python-control)  Z = N + P  closed-loop poles in the RHP
   2/(s+1)^3       0    0.0000           0              0       0:
   8.5/(s+1)^3     0    2.0000           2              2       2: 0.0204-1.7674j, 0.0204+1.7674j
   10/(s+1)^3      0    2.0000           2              2       2: 0.0772-1.8658j, 0.0772+1.8658j
   2/(s-1)         1   -1.0000          -1              0       0:
   0.5/(s-1)       1    0.0000           0              1       1: 0.5000+0.0000j
   closed-loop poles of 10/(s+1)^3: -3.1544+0.0000j, 0.0772-1.8658j, 0.0772+1.8658j
2. Margins and sensitivity: loops.margins against python-control
   K =  2.0  mine:   gm 4.0000 ( 12.04 dB) at wpc 1.7321, pm   67.60° at wgc 0.7664
             margin: gm 4.0000, pm   67.60°, wcg 1.7321 (phase crossover), wcp 0.7664 (gain crossover)
             Ms 1.6667 at 1.2246 rad/s; stability_margins: sm 0.6000 at wms 1.2247, 1/sm 1.6667; guaranteed gm >= 2.50, pm >= 34.92°
   K =  4.0  mine:   gm 2.0000 (  6.02 dB) at wpc 1.7321, pm   27.14° at wgc 1.2328
             margin: gm 2.0000, pm   27.14°, wcg 1.7321 (phase crossover), wcp 1.2328 (gain crossover)
             Ms 3.0000 at 1.4145 rad/s; stability_margins: sm 0.3333 at wms 1.4142, 1/sm 3.0000; guaranteed gm >= 1.50, pm >= 19.19°
   K = 10.0  mine:   gm 0.8000 ( -1.94 dB) at wpc 1.7321, pm   -7.03° at wgc 1.9083
             margin: gm 0.8000, pm   -7.03°, wcg 1.7321 (phase crossover), wcp 1.9083 (gain crossover)
   2/(s+1)^3: S(0) = 0.3333, T(0) = 0.6667, largest |T| 1.0000 at 1.0000 rad/s
   2/(s-1): python-control's margin (0.5, 60.0, 0.0, 1.7321); |S(jw)| between 1.000000 and 1.000000
3. Bode's sensitivity integral: the area of ln|S| below 1 equals the area above
   K = 1.0: |S| = 1 at 0.7071 rad/s; |S(0)| = 0.5000; area below -0.3035, above +0.3035, |sum| < 1e-10; Ms 1.2857
   K = 2.0: |S| = 1 at 0.8165 rad/s; |S(0)| = 0.3333; area below -0.5737, above +0.5737, |sum| < 1e-10; Ms 1.6667
   K = 4.0: |S| = 1 at 1.0000 rad/s; |S(0)| = 0.2000; area below -1.0455, above +1.0455, |sum| < 1e-10; Ms 3.0000
   relative degree 1, 2/(s+1): integral -3.1416 (-pi k/2 = -3.1416)
4. Time delay: L = k e^(-s tau)/s with tau = 1 s
   k     pm = 90 - k tau (deg)  loops.margins     pade(6) + margin  rightmost pole (Lambert W)   max |1 - y|, 100-120 s
   0.5      61.35                 61.35° gm 3.1416     61.35°          -0.7940+0.7701j            0.000
   1.0      32.70                 32.70° gm 1.5708     32.70°          -0.3181+1.3372j            0.000
   1.5       4.06                  4.06° gm 1.0472      4.06°          -0.0328+1.5496j            0.040
   1.6      -1.67                 -1.67° gm 0.9817     -1.67°          +0.0131+1.5791j            5.365
   largest stable gain pi/(2 tau) = 1.5708
   2/(s+1)^3: delay margin 1.5394 s; with a delay of 1.50 s pm 1.73°, with 1.55 s -0.47°
   2/(s+1)^3 with 1 s of delay: pm 23.69°, largest stable K 2.4952
5. Late metrics: a queue (mu = 10 per replica) under an autoscaler
   Module 4's PI (kp = 0.0626, ki = 0.02): pm 65.16° at wgc 0.6899 rad/s; a delay of 1.648 s removes it all
   a sample-and-hold of h = 15 s at w h = 0.4: phase -11.46° = -w h/2 (-11.46°), gain 0.9933
   proportional autoscaler n = kp (q - q*), loop 10 kp e^(-s tau)/s with tau = 7.5 s: stable for kp < pi/(2 tau mu) = 0.0209; for a 45° margin kp = 0.0105, crossover 0.1047 rad/s
   the sampled loop e[k+1] = (1 - mu kp h) e[k]: stable for kp < 2/(mu h) = 0.0133; at kp = 0.0105 its pole is -0.571
```
:::

无论用 NumPy 还是 python-control 数出包围次数，$Z=N+P$ 在每种情形下都等于右半平面内的闭环极点数，包括两个自身带有不稳定极点的回路。只要把 `wcg` 理解为相位穿越频率，`loops.margins` 与 `ct.margin` 和 `ct.stability_margins` 在所示位数上一致，而 `sm` 的倒数就是 $M_s$。输出中的 “largest stable” 指达到稳定边界的临界增益，稳定区间不包括该值。第 3 部分的三惯性环节回路中，$|S|$ 低于 1 和高于 1 的两部分 $\ln|S|$ 面积相互抵消，而相对阶为 1 的回路给出 $-\pi k/2$。对带时滞的积分器，公式、`loops.margins` 和六阶 Padé 近似给出的相位裕度一致；裕度的符号与 Lambert $W$ 把最右极点放在虚轴的哪一侧相符，也与仿真误差是消失还是增长相符。

## 本站相关内容 {#elsewhere}

[AI 系统，模块 3](../ai-systems/module_03_ZH.html#queues) 介绍生产者与消费者之间的队列，也就是本课自动扩缩器的被控对象；[AI 系列模块 10](../ai/module_10_ZH.html#s12) 把 Little 定律用于模型服务。[微积分，模块 15](../calculus/module_15_ZH.html#taylor-series) 建立了泰勒级数，时滞的 Padé 近似匹配的正是它。[机器人学，模块 4](../robotics/module_04_ZH.html#swing) 用本课的时滞裕度决定小车应该看多远。在本系列中，模块 3 建立了闭环并求出它的极点；模块 5 画出伯德图，本课从图上读出穿越频率；模块 7 精确地分析采样回路；模块 9 说明线性二次型调节器（linear quadratic regulator）保证至少 60° 的相位裕度，模块 10 则说明由卡尔曼滤波器（Kalman filter）提供估计的调节器不保证任何裕度（Doyle，1978）；模块 12 在指标迟到的情况下按相位裕度设计自动扩缩器。

## 练习 {#exercises}

:::: exercise 增益加倍 {#ex-6-1} ★
对 $L(s)=4/(s+1)^3$，求增益裕度（用倍数和分贝表示）、相位裕度、灵敏度峰值 $M_s$，以及 $M_s$ 所保证的裕度。
::: solution
相位在 $\sqrt3$ rad/s 处到达 −180°，那里 $L=-4/8=-0.5$，所以 $g_m=2$（6.02 dB）：增益加倍至 8 时恰好到达稳定性边界。$(1+\omega^2)^{3/2}=4$ 处增益为 1，即 $\omega_{gc}=\sqrt{4^{2/3}-1}=1.2328$ rad/s，那里的相位是 $-3\arctan1.2328=-152.86°$，所以 $\varphi_m=27.14°$。记 $x=\omega^2$，$|1+L|^2=\big((5-3x)^2+x(3-x)^2\big)/(1+x)^3$，它在 $x=2$ 处最小，值为 1/9：曲线在 $\sqrt2$ rad/s 处离 −1 最近，距离为 1/3，$M_s=3$。这只保证 $g_m\ge3/2$ 和 $\varphi_m\ge2\arcsin(1/6)=19.19°$。与本课的主线回路相比，增益加倍使增益裕度减半，相位裕度损失 40.46°，$M_s$ 几乎翻倍。
```check
same(-Rational(4, 8), -Rational(1, 2))
same(1/Rational(1, 2), 2)
rounds(20*log(2, 10), "6.02")
w4_ = sqrt(4**Rational(2, 3) - 1)
rounds(w4_, "1.2328")
same(4/(1 + w4_**2)**Rational(3, 2), 1)
rounds(-3*atan(w4_)*180/pi, "-152.86")
rounds(180 - 3*atan(w4_)*180/pi, "27.14")
xx_ = symbols('xx_', positive=True)
f4_ = ((5 - 3*xx_)**2 + xx_*(3 - xx_)**2)/(1 + xx_)**3
same(simplify(Abs(1 + 4/(1 + I*sqrt(xx_))**3)**2 - f4_), 0)
same(solve(diff(f4_, xx_), xx_), [2])
same(f4_.subs(xx_, 2), Rational(1, 9))
same(3/(3 - 1), Rational(3, 2))
rounds(2*asin(Rational(1, 6))*180/pi, "19.19")
rounds((180 - 3*atan(sqrt(2**Rational(2, 3) - 1))*180/pi) - (180 - 3*atan(w4_)*180/pi), "40.46")
```
:::
::::

:::: exercise 不稳定的被控对象 {#ex-6-2} ★★
被控对象 $1/(s-1)$ 本身不稳定，就像倒立摆。用增益 2 闭合回路，使 $L(s)=2/(s-1)$。应用奈奎斯特判据，求出闭环极点和相位裕度，并说明降低增益会发生什么。python-control 的 `margin` 对这个回路返回 `(0.5, 60.0, 0.0, 1.7321)`，它说增益裕度为 0.5 是什么意思？
::: solution
$L$ 在右半平面有一个极点，所以 $P=1$。它的奈奎斯特图是 $L(j\omega)=2/(j\omega-1)$，且 $|1+L(j\omega)|=|1+j\omega|/|j\omega-1|=1$：这是以 −1 为圆心、半径为 1 的圆，在 $\omega=0$ 时从 −2 出发，走向原点。$\omega$ 从 $-\infty$ 变到 $\infty$ 时，它逆时针绕 −1 一圈，所以 $N=-1$，$Z=N+P=0$：闭环稳定，极点位于 $s=-1$，即 $s-1+2$ 的根。增益 $2/\sqrt{1+\omega^2}$ 在 $\omega_{gc}=\sqrt3$ 处为 1，那里的相位是 $-180°+\arctan\sqrt3=-120°$，所以 $\varphi_m=60°$。增益为 $K$ 时，曲线是以 $-K/2$ 为圆心、半径为 $K/2$ 的圆，只有当 $K>1$ 时，−1 才严格位于圆内；低于这个值时 $N=0$，$Z=1$，闭环极点 $1-K$ 位于右半平面。所以增益可以降到原来的 0.5 倍，回路才失稳，python-control 在频率 0 处给出的 0.5 报告的正是这一点。0.5 标志着一个**下限**。当 $K=1$ 时，极点为零。仅靠裕度无法代替奈奎斯特判据的计数。还有一个怪现象：$|S(j\omega)|=1$ 在每个频率上都成立，所以这个回路使被控对象稳定下来，却在任何频率上都不削弱扰动，这正是 Bode 积分在一个不稳定极点、相对阶为 1 时所允许的：$\pi\cdot1-\frac\pi2\cdot2=0$。
```check
om2_ = symbols('om2_', real=True)
L2_ = 2/(I*om2_ - 1)
same(simplify(Abs(1 + L2_)**2), 1)
same(L2_.subs(om2_, 0), -2)
same(limit(L2_, om2_, oo), 0)
same(solve(Eq(s - 1 + 2, 0), s), [-1])
same_set(solve(Eq(2/sqrt(1 + om2_**2), 1), om2_), [-sqrt(3), sqrt(3)])
same(arg(2/(I*sqrt(3) - 1)), -pi + atan(sqrt(3)))
same((-pi + atan(sqrt(3)))*180/pi, -120)
same(180 - 120, 60)
KK_ = symbols('KK_', positive=True)
same(simplify(Abs(KK_/(I*om2_ - 1) + KK_/2)**2), KK_**2/4)
same(solve(Eq(s - 1 + KK_, 0), s), [1 - KK_])
same(Rational(1, 2)*2, 1)
same(pi*1 - pi/2*limit(s*2/(s - 1), s, oo), 0)
```
:::
::::

:::: exercise 三个惯性环节能承受多大的时滞？ {#ex-6-3} ★★★
对 $L(s)=Ke^{-s\tau}/(s+1)^3$：(a) 取 $K=2$，回路的时滞裕度是多少？(b) 取 $K=2$、$\tau=1$ s，还剩多少相位裕度？(c) 取 $\tau=1$ s，临界增益是多少？与没有时滞时的 8 相比如何？
::: solution
(a) 时滞不改变增益穿越频率 0.7664 rad/s，在那里取走 $0.7664\,\tau$ 弧度的相位，所以 67.60°（1.1798 rad）的裕度在 $\tau=1.1798/0.7664=1.539$ s 时耗尽。(b) 1 s 的时滞取走 0.7664 rad，即 43.91°，剩下 23.69°。(c) 现在相位为 $-3\arctan\omega-\omega$，它在 $3\arctan\omega+\omega=\pi$ 处到达 $-\pi$。这里采用数值法解这个方程，得到 $\omega_{pc}=0.9163$ rad/s，低于原来的 $\sqrt3=1.732$，临界增益为 $(1+\omega_{pc}^2)^{3/2}=2.495$，不到 8 的三分之一。在一个自身每个惯性环节都是一秒的回路中，一秒的时滞耗掉了大部分增益裕度；代码示例中取 `delay=1.0` 的 `margins` 给出相同的结果。
```check
wgc_ = sqrt(2**Rational(2, 3) - 1)
pmr_ = pi - 3*atan(wgc_)
rounds(pmr_, "1.1798")
rounds(pmr_/wgc_, "1.539")
rounds(wgc_, "0.7664")
rounds(wgc_*180/pi, "43.91")
rounds((pmr_ - wgc_)*180/pi, "23.69")
wpc_ = nsolve(3*atan(w) + w - pi, w, 0.9)
rounds(wpc_, "0.9163")
Kmax_ = (1 + wpc_**2)**Rational(3, 2)
rounds(Kmax_, "2.495")
holds(Kmax_ < Rational(8, 3))
rounds(sqrt(3), "1.732")
```
:::
::::

## 自测 {#quiz}

```quiz
? 对 $2/(s+1)^3$，`gm, pm, wcg, wcp = ct.margin(L)` 返回 $(4.0, 67.60, 1.732, 0.7664)$。`wcg` 是什么？
- [x] 相位穿越频率：相位为 −180°，在这里读出增益裕度
- [ ] 增益穿越频率：$|L|=1$，在这里读出相位裕度
- [ ] 灵敏度峰值所在的频率
> python-control 按在该处读出的裕度来命名每个穿越频率：`wcg` 对应增益裕度，所以它是相位穿过 −180° 的地方。`ct.stability_margins` 把它称为 `wpc`。

? 积分回路 $ke^{-s\tau}/s$ 根据延迟 10 s 的监控指标进行调节。回路失稳时的临界增益是多少？
- [x] $\pi/20$，约每秒 0.157
- [ ] 每秒 $1/10$
- [ ] 没有上限，因为时滞不改变增益
> 相位裕度为 $\pi/2-k\tau$，它必须保持为正，所以 $0<k<\pi/(2\tau)$。

? 一个相对阶为 3 的稳定回路，闭环也稳定，它把慢扰动减小为原来的 1/5。Bode 灵敏度积分意味着什么？
- [ ] 只要增益足够大，就能在每个频率上保持 $|S|$ 低于 1
- [x] $|S|$ 必然在某个频带上超过 1，$\ln|S|$ 在 0 以上的面积与在 0 以下的面积一样多
- [ ] $|T|$ 在低频也必然很小
> $\int_0^\infty\ln|S(j\omega)|\,d\omega=0$：这就是水床效应。对 $4/(s+1)^3$，$|S(0)|=1/5$，$M_s=3$。
```
