---
title: 删失寿命数据的统计推断
part: 3
minutes: 120
needs: 模块 2、5–7，生存概率与独立指数等待时间
lead: 四次失效触发了警报。另有六条记录只说明设备在截止时仍正常运行。从观测规则重建推断，并比较两种停止设计。
goals:
  - 写出同时含密度项和删失时刻点质量的似然
  - 为固定截止时间的实验构造有限样本置信限并解释其含义
  - 证明固定失效数设计的等待时间枢轴量并解释其适用边界
---

## 每台设备究竟记录了什么？ {#observed}

[模块 7](module_07_ZH.html#invert)中的四个寿命被视为完整独立样本。现在考虑另一个模拟实验。同时启动十台设备，假定它们的寿命独立同分布。四台分别在第一、二、三、四小时失效。到第五小时观测结束时，另外六台仍在运行。这个理想化例子将记录的失效时刻视为精确值。若仪器只能报告所属小时段，失效观测就应按区间处理。

设潜在寿命 $T_i$ 相互独立，均服从速率为每小时 $\lambda>0$ 的指数分布。由预先固定的截止时间 $c>0$ 得到**右删失**记录

$$
Y_i=\min(T_i,c),\qquad \Delta_i=\mathbf1\{T_i\le c\}.
$$

存活到结束的设备有 $\Delta_i=0$，告诉我们 $T_i>c$。它的贡献是概率质量 $P_\lambda(T_i>c)=e^{-\lambda c}$。失效设备有 $\Delta_i=1$，在 $0<y_i\le c$ 上的密度为 $\lambda e^{-\lambda y_i}$。共同参考测度在失效线段上取长度，在 $(c,0)$ 处放置单位原子。沿线段积分密度得到 $1-e^{-\lambda c}$，再加上原子就恢复总质量一。

| 观测 | 数量 | 对失效数 $D$ 的贡献 | 对暴露时间 $W$ 的贡献 |
|---|---|---|---|
| 在第 $1,2,3,4$ 小时失效 | $4$ | $4$ | $10$ 小时 |
| 第 $5$ 小时仍在运行 | $6$ | $0$ | $30$ 小时 |

保留标签时，独立性给出相对于乘积测度的精确似然。若只保留排序后的失效时刻，密度会多出一个与 $\lambda$ 无关的组合因子，在似然比中抵消。两种表示都得到

$$
D=\sum_i\Delta_i,\qquad W=\sum_iY_i,\qquad L(\lambda)\propto\lambda^D e^{-\lambda W}.
$$

由因子分解，二元组 $(D,W)$ 充分。两个分量描述实验的不同方面。只数失效台数会丢掉失效设备在观测中经历的时间。

## 六台存活设备怎样改变答案 {#estimate}

::: example 拟合全部记录
在 $D>0$ 时，对数似然导数 $D/\lambda-W$ 在 $\widehat\lambda=D/W$ 处为零。二阶导数 $-D/\lambda^2$ 严格为负。数据给出的速率为每小时 $4/40=0.1$。若把记录到的四次失效当成完整的无删失样本，就会给出每小时 $4/10=0.4$。给定在截止时间前失效，观测线段上的条件密度为 $\lambda e^{-\lambda t}/(1-e^{-\lambda c})$，因此记录到的失效偏向寿命较短的设备。

若 $D=0$，似然在正速率上严格递减。令 $\lambda\downarrow0$ 时逼近上确界。在参数空间 $(0,\infty)$ 内此时没有最大化点。计算时可将零作为延伸估计值，但不能由此断言寿命无穷。
```check
rate_,cc_=symbols('rate_ cc_',positive=True)
ll_=4*log(rate_)-40*rate_
same(diff(ll_,rate_).subs(rate_,Rational(1,10)),0)
same(diff(ll_,rate_,2),-4/rate_**2)
same(integrate(rate_*exp(-rate_*x),(x,0,cc_))+exp(-rate_*cc_),1)
same(Rational(4,10)/Rational(4,40),4)
```
:::

对单台设备，失效概率和平均观测时间满足

$$
q=P_\lambda(\Delta=1)=1-e^{-\lambda c},\qquad E_\lambda[Y]=\int_0^cP_\lambda(T>t)\,dt=\frac q\lambda.
$$

把 $Y$ 写成生存指示函数的积分就得到上式。固定 $c$，零失效样本上取零，随设备数增加，由强大数定律知 $D/W$ 相合。由曲率恒等式，每台设备的期望信息量为 $q/\lambda^2$。固定 $\lambda>0$ 时，支集固定且观测时间和指示量有界，故可以用极大似然估计的极限定理。由于 $D=0$ 的概率趋于零，此时给对数速率的估计量指定任意有限值都不改变其极限分布。$\log\widehat\lambda$ 的渐近标准误为 $1/\sqrt{nq}$。用 $D$ 估计 $nq$ 在渐近意义下合理。仅有四次失效很难保证正态近似准确。

## 使用失效数进行有限样本分析 {#exact}

在固定时间删失即常说的**Ⅰ型删失**下，$D\sim\operatorname{Binomial}(n,q)$。舍弃失效时刻信息后，仍有这个精确的抽样分布。实验规模较小乃至没有设备失效时都很有用。对观测计数 $d$ 和误差预算 $\alpha$，定义等尾置信限如下

$$
P_{q_L}(D\ge d)=\alpha/2\quad(d>0),\qquad P_{q_U}(D\le d)=\alpha/2\quad(d<n).
$$

若 $d=0$ 则取 $q_L=0$，若 $d=n$ 则取 $q_U=1$。由[模块 7](module_07_ZH.html#np)中共用均匀变量的构造，第一个尾概率随 $q$ 增大，第二个递减。在内部，这些非平凡尾概率严格单调。所得**克洛珀–皮尔逊区间**的覆盖概率至少为 $1-\alpha$。

**覆盖率证明。** 对真值 $q$，定义 $H_q(d)=P_q(D\ge d)$。若事件 $q_L(D)>q$ 发生，观测计数必须大到使 $H_q(D)<\alpha/2$。若存在这样的计数，它们构成一个从其中最小计数开始的上尾，该尾的概率低于 $\alpha/2$。$q_U(D)<q$ 对应的下尾同理。用并集界即得覆盖率。离散性通常使结果偏保守。

用递增函数 $\lambda(q)=-\log(1-q)/c$ 变换两端，当 $q$ 从左侧趋于 1 时取极限 $+\infty$。下限为零时，将区间与正速率空间取交来解释。若要单侧检验速率是否超过 $\lambda_0$，可用在 $q_0=1-e^{-\lambda_0c}$ 处计算的二项上尾概率。

::: compute 报告拟合值、计数区间与报警决策
用 `None` 表示仍在运行的设备。二分程序接受任意递增的二项尾概率。上限使用下尾的补集。
```python
from math import comb, expm1, inf, log1p

def tail(n, d, p):
    return sum(comb(n, j)*p**j*(1-p)**(n-j) for j in range(d, n+1))

def inverse(n, d, target):
    lo, hi = 0.0, 1.0
    for _ in range(60):
        mid = (lo+hi)/2
        if tail(n, d, mid) < target:
            lo = mid
        else:
            hi = mid
    return (lo+hi)/2

def count_interval(n, d, c, alpha):
    lo = inverse(n, d, alpha/2) if d else 0.0
    hi = inverse(n, d+1, 1-alpha/2) if d < n else 1.0
    return -log1p(-lo)/c, (-log1p(-hi)/c if hi < 1 else inf)

records = [1, 2, 3, 4] + [None]*6
c, null = 5, 0.1
n = len(records)
d = sum(t is not None for t in records)
w = sum(c if t is None else t for t in records)
lo, hi = count_interval(n, d, c, 0.05)
print(n, d, w, d/w)
print(f"95% count CI = {lo:.5f} {hi:.5f}")
p0 = -expm1(-null*c)
print(f"p = {tail(n, d, p0):.5f}")
for rate in (0.02, 0.1, 0.4):
    p = -expm1(-rate*c)
    coverage = 0.0
    for j in range(n+1):
        a, b = count_interval(n, j, c, 0.05)
        if a <= rate <= b:
            coverage += comb(n, j)*p**j*(1-p)**(n-j)
    print(f"{rate:.2f} {coverage:.5f}")
```
```output
10 4 40 0.1
95% count CI = 0.02592 0.26759
p = 0.60121
0.02 0.98924
0.10 0.98229
0.40 0.99368
```
在百分之五水平下，计数检验没有对速率超过每小时 $0.1$ 发出警报。估计使用所有记录时间，而区间和检验只用计数。报告中应该明确这两种选择。最后几行在三个速率处对所有可能计数求和计算覆盖率。一般保证来自尾概率论证。
:::

## 实验室若在第四次失效时停止呢？ {#stopping}

在**Ⅱ型删失**下，实验前选取 $1\le r\le n$，到第 $r$ 次失效时停止，不更换设备且无其他损失。记 $V_j$ 为上次失效到第 $j$ 次失效的间隔，第一次从零时算起。以 $\mathcal F_{j-1}$ 表示截至上一次失效的历史。当剩余 $k=n-j+1$ 台时，由独立性和指数分布的无记忆性得

$$
P_\lambda(V_j>v\mid\mathcal F_{j-1})=(e^{-\lambda v})^k=e^{-k\lambda v}.
$$

要论证重新开始的合法性，用联合密度对第一次失效的时刻与设备身份作条件化。在时刻 $v$，首先失效的设备贡献 $\lambda e^{-\lambda v}$。对每台剩余寿命为 $u>0$ 的存活设备，原密度分解成 $e^{-\lambda v}\lambda e^{-\lambda u}$。归一化后，各剩余寿命独立且服从速率为 $\lambda$ 的指数分布，与首台失效设备及其时刻独立。每次失效后重复这一论证。

所以加权间隔 $(n-j+1)V_j$ 是相互独立、速率为 $\lambda$ 的指数变量。将它们相加就得到总观测时间，因为每个间隔内的全部存活设备都贡献时间。因此

$$
W=\sum_{j=1}^r(n-j+1)V_j,\qquad \lambda W\sim\operatorname{Gamma}(r,1).
$$

此时可以使用形状为 $r$ 的[精确伽马区间](module_07_ZH.html#invert)。对十台设备相同的前四个失效时刻，在第四小时立即停止得到 $W=10+9+8+7=34$ 小时。其余六台再运行一小时会增加六个小时。Ⅰ型设计下，给定四次失效的暴露时间有上界 $nc$，不可能服从支集无上界且形状参数为正的伽马分布。把固定形状换为观测计数没有依据。

## 在估计值旁写明实验设计 {#report}

对固定截止时间实验，一份有依据的摘要应列出十台独立设备、计划跟踪五小时、四次失效及合计四十个设备小时的暴露时间，并报告共同指数速率估计、基于计数的区间、比较基准与选用的单侧检验。还应说明哪些因素可能使分析失效。

共同温度冲击可能使设备相关。老化可能使失效率随运行时间变化。技术人员若发现预警信号便撤下设备，可能造成信息性删失。这些都会改变观测模型。若寿命独立同分布但不服从指数分布，固定截止时间的二项区间仍可用于估计在该时刻前失效的概率。再将其转化为恒定速率就需要另外的依据。

## 练习 {#exercises}

:::: exercise 完全没有失效 {#ex-8-1} ★
十台设备各自存活五小时。反演这一事件的概率，求单侧 95% 速率上限。
::: solution
概率为 $e^{-50\lambda}$。令其等于 $0.05$ 得到每小时 $-\log(0.05)/50\approx0.05991$。这是单侧界，因此将全部百分之五分配给一端。
```check
upper_=-log(Rational(1,20))/50
same(exp(-50*upper_),Rational(1,20))
rounds(upper_,"0.05991")
```
:::
::::

:::: exercise 取整的失效时刻 {#ex-8-2} ★★
若记录表示在第二与第三小时之间失效，应以什么似然贡献取代第三小时的密度？在 $\lambda=0.1$ 处求值。
::: solution
使用概率 $P_\lambda(2<T\le3)=e^{-2\lambda}-e^{-3\lambda}\approx0.07791$，其中近似值对应指定速率。这是把密度在设备记录的区间上积分。
```check
event_=integrate(rate_*exp(-rate_*x),(x,2,3))
same(event_,exp(-2*rate_)-exp(-3*rate_))
rounds(event_.subs(rate_,Rational(1,10)),"0.07791")
```
:::
::::

:::: exercise 固定失效数停止下的无偏速率估计 {#ex-8-3} ★★★
在 $r>1$ 的Ⅱ型删失下，求常数 $a$ 使 $a/W$ 无偏。仅观察一次失效时为什么同一推导失效？
::: solution
对 $Y=\lambda W$，伽马密度为 $y^{r-1}e^{-y}/(r-1)!$。除以 $y$ 并积分，得 $E[1/Y]=(r-2)!/(r-1)!=1/(r-1)$。因此 $a=r-1$。在 $r=1$ 时，积分在零处发散。四次失效、$W=34$ 时，无偏估计为 $3/34$，而似然估计为 $4/34$。
```check
same(integrate(x**2*exp(-x)/factorial(3),(x,0,oo)),Rational(1,3))
same(sum([10,9,8,7]),34)
```
:::
::::

## 自测 {#quiz}

```quiz
? 固定时刻 $c$ 仍在运行的设备对似然贡献什么？
- [ ] $\lambda e^{-\lambda c}$
- [ ] 一
- [x] $e^{-\lambda c}$
> 记录的事件是存活超过截止时间。

? 为什么计数区间忽略了部分信息？
- [x] 它舍弃了各个失效时刻
- [ ] 它使用存活设备数
- [ ] 它估计截止时间前失效的概率
> 相同计数的两份记录可能有不同的总暴露时间。

? 哪种设计使缩放总暴露时间精确服从形状四的伽马分布？
- [ ] 在固定小时停止，恰巧观察到四次失效
- [x] 独立同分布指数寿命下，计划在第四次失效时停止
- [ ] 到固定小时没有失效就停止
> 四个独立加权指数间隔来自预先指定的失效数停止规则。
```
