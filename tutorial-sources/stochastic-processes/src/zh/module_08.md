---
title: 排队系统的容量规划
part: 4
minutes: 110
needs: 模块 3–5、几何级数与条件分布
lead: 在两项要求下选择服务速度和缓冲区容量。减少被拒绝的请求数，可能让获准进入的请求等待更久。
goals:
  - 构造有限生灭模型并说明到达者看到的分布
  - 计算阻塞、吞吐率及获准进入的数据包的延迟分布
  - 论证一个方案在一段到达率范围内的表现并检查假设
---

## 分母不同的两个决策指标 {#brief}

一台设备按到达顺序逐个处理数据包。它最多容纳 $K\ge1$ 个包，**包括正在服务的那个**。发现系统已满的包会被丢弃。预计到达速率为每分钟 4 至 4.2 个包。可选两个服务档位，忙碌时平均每分钟完成六个或七个包。

在这个范围内的**每一个固定速率**下，设计都必须满足两项长期要求。在全部尝试到达的包中，最多丢弃 1%。在获准进入的包中，从到达到完成超过一分钟的最多占 10%。若可行，优先选择较低速度，再选最小总容量。一个获准进入但耗时过长的包计入第二个分母，而一个被拒绝的包不计入。

假设尝试到达形成速率为 $\lambda>0$ 的齐次泊松流。服务时间是速率为 $\mu>0$ 的独立指数变量，也独立于到达。没有重试、优先级、中断或故障。这就是 **M/M/1/K 排队系统**。两个 M 代表到达间隔和服务时间都无记忆。系统非空时，唯一的服务器工作。所有数字均为模拟设定。

## 对占用量建模并处理受阻到达 {#occupancy}

占用量 $X_t$ 是定义在 $0,\ldots,K$ 上的连续时间生灭链。当 $i<K$ 时，出生使状态以速率 $\lambda$ 增加一。当 $i>0$ 时，死亡使状态以速率 $\mu$ 减少一。受阻到达不改变状态，因此生成元中状态 $K$ 所在行的非对角元**不**包含受阻到达的速率。状态 $K$ 的对角元为 $-\mu$。应另设计数器记录被拒绝的包。

这条有限链不可约。相邻状态之间的平衡给出 $\pi_i\lambda=\pi_{i+1}\mu$。记 $\rho=\lambda/\mu$，将所得的几何权重归一化。

$$
\pi_i=\frac{\rho^i}{\sum_{j=0}^K\rho^j}=\begin{cases}(1-\rho)\rho^i/(1-\rho^{K+1})&\rho\ne1,\\1/(K+1)&\rho=1.\end{cases}
$$

即使到达比服务更快，有限容量也容许平稳分布。过量部分通过丢包消化。若容量无限，同样的权重仅在 $\rho<1$ 时可以归一化。任何平稳分布都必须在 $i$ 和 $i+1$ 之间的切口满足相同的流量比。当 $\rho<1$ 时，无限缓冲区的平均占用量为 $\rho/(1-\rho)$，可由几何级数求导得到。

## 到达的数据包看到的是时间平均吗？ {#arrivals}

系统处于满状态的时间比例为 $\pi_K$。要将它认作到达受阻的比例，还需要一步论证。若到达规则刻意避开忙碌时段，两种比例就可能不同。

采用速率为 $\lambda+\mu$ 的时钟做[均匀化](module_05_ZH.html#uniformisation)。每次时钟响起，以概率 $\lambda/(\lambda+\mu)$ 选择到达，否则选择一次潜在完成。各次标记独立。由独立分流法则得到所需的两个泊松流。空闲时忽略潜在完成，满载时仍要记录尝试到达。指数无记忆性保证该构造与上述队列等价。

平稳时，时钟响起前的状态服从 $\pi$，且独立于**当次**标记。因此每个到达的数据包在获准进入或被拒绝之前，看到的占用量都服从这一分布。为了论证长期比例，把每个时钟响起前的状态连同新标记作为一个有限链的状态。给定这对值，更新占用量并独立抽取新标记。该链不可约，不变分布为 $\pi$ 与标记分布的乘积。对状态与到达标记的组合使用[时间平均定理](module_03_ZH.html#cycles)，再除以到达标记的比例。这样就在本模型中证明了**泊松到达看到时间平均**，简称 PASTA。

因此阻塞概率为 $B=\pi_K$，获准进入的速率为 $\lambda_{\rm eff}=\lambda(1-B)$。将相邻平衡式相加，得到一个便于独立核对的公式 $\lambda_{\rm eff}=\mu(1-\pi_0)$。这就是将忙碌时的完成速率按全部时间平均后的吞吐率。

## 获准进入的数据包的延迟分布 {#delay}

获准进入的数据包以概率 $w_i=\pi_i/(1-\pi_K)$ 看到已有 $i<K$ 个包。连同自身，它需要等待 $i+1$ 次完成。若已有包正在接受服务，由无记忆性，它的剩余服务时间仍服从指数分布，后来到达的包不能插队。因此给定该状态，系统内停留时间 $W$ 为 $i+1$ 个速率为 $\mu$ 的独立指数等待之和。由[模块 4](module_04_ZH.html#arrivals)，

$$
P(W>d)=\sum_{i=0}^{K-1}w_i e^{-\mu d}\sum_{j=0}^{i}\frac{(\mu d)^j}{j!},\qquad E[W]=\sum_{i=0}^{K-1}w_i\frac{i+1}{\mu}.
$$

这些公式描述平衡时一个典型的获准进入的数据包。尾概率也等于获准进入的包中长期超时比例。例如，把相邻两次看到空系统的到达之间的记录分成周期，计入前者而不计后者。由有限链的返回论证，各周期独立且每周期包数的期望有限。每个获准进入的包都在自己的周期中完成。对包数与超时包数使用强大数定律，即可解释长期频率。

设 $L=\sum_{i=0}^K i\pi_i$ 为平均占用量。由平均延迟公式可在此直接验证**利特尔定律**。

$$
\lambda_{\rm eff}E[W]=\sum_{i=0}^{K-1}(i+1)\frac{\lambda\pi_i}{\mu}=\sum_{i=0}^{K-1}(i+1)\pi_{i+1}=L.
$$

若把进入速率换成尝试到达速率，就会只在部分计算中计入被拒绝的包。单位也能帮助核对。每分钟包数乘以分钟，得到包数。

## 只增大容量能同时解决两个问题吗？ {#decision}

固定速率时，阻塞随 $K$ 增大而减少，因为 $B=1/\sum_{j=0}^K\rho^{-j}$。前方包数的条件权重正比于 $1,\rho,\ldots,\rho^{K-1}$。增大 $K$ 会增加一种等待最长的情况，原有权重之比不变。增加一个正服务时间后，任意正期限处的尾概率都会变大。因此，获准进入的包中超时的比例随容量增加而上升。

固定容量和速度时，两项指标最不利的速率都是 $\lambda=4.2$。由上面的负幂公式可直接看出阻塞增加。为检查超时比例，将 $\rho$ 增大到 $\rho'>\rho$。新的获准进入条件概率相当于给旧概率乘上递增因子 $(\rho'/\rho)^i$，再归一化。若 $g(i)$ 是条件超时概率，$h(i)$ 是新因子，则两者都递增。设 $I,I'$ 是原队列位置的独立副本，则

$$
2\operatorname{Cov}(g(I),h(I))=E[(g(I)-g(I'))(h(I)-h(I'))]\ge0.
$$

所以 $E[g(I)h(I)]/E[h(I)]\ge E[g(I)]$。这就证明，核对端点足以覆盖整个**恒定**速率区间。它没有处理一次运行内的突发流量或依时间表而变的速率。

::: compute 搜索满足丢包目标的最小容量
对每个速度，考察首次满足丢包要求前后的两个容量。各列为服务速率、总容量、阻塞概率、获准进入后超时的概率及以分钟计的平均停留时间。每行都要核对两种吞吐率计算及利特尔定律。
```python
from math import exp, factorial, isclose

def metrics(rate, speed, capacity, deadline=1.0):
    weights = [(rate/speed)**i for i in range(capacity+1)]
    law = [x/sum(weights) for x in weights]
    block = law[-1]
    admit = [x/(1-block) for x in law[:-1]]
    mean = sum(w*(i+1)/speed for i, w in enumerate(admit))
    load = sum(i*p for i, p in enumerate(law))
    throughput = rate*(1-block)
    assert isclose(throughput, speed*(1-law[0]))
    assert isclose(load, throughput*mean)
    z = speed*deadline
    late = sum(w*exp(-z)*sum(z**j/factorial(j) for j in range(i+1))
               for i, w in enumerate(admit))
    return block, late, mean

for speed in (6, 7):
    first = next(k for k in range(1, 41)
                 if metrics(4.2, speed, k)[0] <= 0.01)
    for k in (first-1, first):
        print(speed, k, *(f"{x:.6f}" for x in metrics(4.2, speed, k)))
```
```output
6 9 0.012458 0.131812 0.492480
6 10 0.008645 0.141582 0.507108
7 7 0.011389 0.041318 0.328343
7 8 0.006787 0.047666 0.337619
```
这个搜索范围对题设输入足够。若到达速率高于服务速度，容量趋于无穷时的丢失比例仍可能超过目标。因此通用搜索在找不到合适的值时应报告失败。
:::

::: example 留有余量的建议
速度为六时，容量十才首次把丢包率降到 1% 以下。此时获准进入的包中约有 $14.16\%$ 超时，增大容量只会提高这个比例。因此该速度下没有可行容量。速度为七时，容量七的丢包率约为 $1.14\%$，容量八的丢包率约为 $0.68\%$，超时比例约为 $4.77\%$。应选择**忙碌时每分钟完成七个包、总容量八**，即七个等待位加一个正在服务的位置。
```check
def queue_(speed_,capacity_):
    load_=Rational(21,5*speed_)
    law_=[load_**i_ for i_ in range(capacity_+1)]
    b_=law_[-1]/sum(law_)
    p_=sum(w_*exp(-speed_)*sum(speed_**j_/factorial(j_) for j_ in range(i_+1)) for i_,w_ in enumerate(law_[:-1]))/sum(law_[:-1])
    return b_,p_
for speed_,cap_ in [(6,10),(7,8)]:
    holds(queue_(speed_,cap_-1)[0]>Rational(1,100))
    holds(queue_(speed_,cap_)[0]<Rational(1,100))
rounds(100*queue_(6,10)[1],"14.16")
rounds(100*queue_(7,7)[0],"1.14")
rounds(100*queue_(7,8)[0],"0.68")
rounds(100*queue_(7,8)[1],"4.77")
```
:::

### 比较不同容量的得失 {#tradeoff}

::: widget name=queue-design
在最不利的恒定输入速率下，先判断服务速率为每分钟六个包时，是否存在同时满足两项限制的容量。再把服务速率提高到每分钟七个包，然后把时限缩短为 45 秒。利用单调性检验结论，再判断是否需要搜索显示范围以外的容量。
:::

两项指标的分母不同。核对设计时，还可以按**所有**尝试到达计算失败比例。一次尝试若被拒绝，或获准进入但超时，都算失败。因此失败概率为 $B+(1-B)P(W>d\mid\text{获准进入})$。在推荐设置下，该值约为 $5.41\%$。只给一个合计比例，会掩盖究竟是拒绝还是服务缓慢造成了失败，所以仍需保留原来的两项要求。
```check
rho_=Rational(3,5)
w_=[rho_**i_ for i_ in range(9)]
B_=w_[-1]/sum(w_)
late_=sum(v_*exp(-7)*sum(Integer(7)**j_/factorial(j_) for j_ in range(i_+1)) for i_,v_ in enumerate(w_[:-1]))/sum(w_[:-1])
rounds(100*(B_+(1-B_)*late_),"5.41")
```

## 什么情况会促使你更改模型？ {#validation}

作为课程项目，将期限改成 45 秒，重新计算并报告各速度下首个可接受的容量，或证明不存在可行容量。写出结论时同时注明单位、分母、服务规则与平稳假设。单个包的延迟阈值是关于分布的要求，仅凭平均延迟无法保证它。

应用模型前，收集包括被拒绝尝试在内的到达时刻、获准进入的任务的开始与完成时刻，以及各事件发生前的占用量。检查等长窗口内计数方差与均值之比、相邻窗口间的依赖以及服务时间的变异性。隐藏的批量到达或突发时服务器变慢，都能使三项诊断与模型不符。

若要用独立模拟核对，可从空系统开始，采用完整的忙周期，或按不变分布初始化，忙碌时另抽指数剩余服务时间。对同一批到达记录所有尝试、获准进入和超时完成的数量，在观测窗口结束后继续处理剩余工作。不能把结束时仍在等待的包记为准时。用独立运行或周期总量评估模拟不确定性。忙碌服务器中相继到达的包共享积压的工作量。

::: compute 用独立运行核对建议
第二种实现保留预定完成时刻的列表。若有空位，新包立即在队尾包之后预留一个服务时段。每次运行从一次典型尝试到达的**前一瞬间**开始，按 $\pi$ 抽取占用量并独立抽取剩余的指数工作时间。立即处理第一次到达。每次运行在固定次数的尝试到达后结束，因此即使完成时间超出观察窗口，也能知道每个计入任务的完成时刻。
```python
from collections import deque
from math import log1p, sqrt
from random import Random

rng = Random(4085)
rate, speed, cap = 4.2, 7, 8
weights = [(rate/speed)**i for i in range(cap+1)]

def gap(r):
    return -log1p(-rng.random())/r

def run(n):
    t = 0.0
    finish = deque()
    initial = rng.choices(range(cap+1), weights=weights)[0]
    for _ in range(initial):
        finish.append((finish[-1] if finish else t) + gap(speed))
    lost = late = 0
    for i in range(n):
        if i > 0:
            t += gap(rate)
        while finish and finish[0] <= t:
            finish.popleft()
        if len(finish) == cap:
            lost += 1
        else:
            finish.append((finish[-1] if finish else t) + gap(speed))
            late += finish[-1] - t > 1
    return lost, late, n-lost

traces = [run(1200) for _ in range(200)]

# Independent runs are the sampling units.
m = len(traces)
for col in (0,1):
    pairs = [(row[col], row[0]+row[2] if col == 0 else row[2]) for row in traces]
    denominator = sum(b for a,b in pairs)
    ratio = sum(a for a,b in pairs) / denominator
    ss = sum((a - ratio*b)**2 for a,b in pairs)
    se = sqrt(ss*m/(m-1)) / denominator
    print(f"{ratio:.5f}", f"{se:.5f}")
```
```output
0.00719 0.00032
0.04933 0.00113
```
保持速率和容量固定，比较模拟比例与解析值。改变种子检查抽样波动。若要估计第二个比例的波动，可按整次独立运行重新抽样，并重新计算总量之比。若按单个包重抽，会破坏排队造成的依赖。
:::

### 为什么第一次到达放在零时刻？ {#initialise}

考虑典型到达的前一瞬间。若先生成一个到达间隔，队列可能在这段时间内排空。设 $K=1$，在普通的平稳时刻观察系统，再等**观察之后的第一次到达**。只有原先已忙且下一次到达先于服务完成，它才会遇到忙碌的服务器。因此该次到达的阻塞概率为 $B\lambda/(\lambda+\mu)=B^2$。两种速率为四和六时，所得 $0.16$，而长期阻塞比例是 $0.4$。两种观测规则选取了不同的到达事件。

用矩阵乘法就能核实模拟的初始化。记 $A$ 为未满时增添一个包的操作，$D$ 为非空时移走一个包的操作，均写为随机矩阵。令 $p=\lambda/(\lambda+\mu)$。由每次时钟响起时的不变性得 $\pi=p\pi A+(1-p)\pi D$。从一次到达前到下次到达前，先应用 $A$，再按下一个到达标记前潜在完成事件的次数反复应用 $D$。此观测规则的转移矩阵为

$$
R=A\sum_{j=0}^{\infty}p(1-p)^jD^j
=pA[I-(1-p)D]^{-1}.
$$

由于 $D$ 是随机矩阵且 $1-p<1$，几何级数收敛。将不变性方程改写为 $\pi[I-(1-p)D]=p\pi A$，可得 $\pi R=\pi$。第一次到达立即发生后，再用通常的指数到达间隔，就能让相继观测保持所需的分布。

### 通过独立运行衡量不确定性 {#uncertainty}

第一行输出为阻塞比例及其估计标准误，第二行为接纳后超时比例及其估计标准误。对于独立运行 $r=1,\ldots,m$，记分子计数为 $A_r$，分母计数为 $B_r$。令 $\hat p=\sum A_r/\sum B_r$。目标比值为 $p=E[A_r]/E[B_r]$ 且 $E[B_r]>0$，减去 $p$ 并合并各项得

$$
\hat p-p=\frac{m^{-1}\sum_r(A_r-pB_r)}{\bar B},\qquad
\widehat{\operatorname{SE}}(\hat p)=
\frac{\sqrt{\sum_r(A_r-\hat p B_r)^2/(m-1)}}{\sqrt m\,\bar B}.
$$

左边分子中的各项均值为零。若各次运行同分布且有有限二阶矩，结合独立运行的中心极限定理与 $\bar B$ 的收敛性，就能得到右侧的大样本估计。这里所有计数均不超过 1,200。公式保留了每次运行内部超时数与接纳数的依赖关系，所示不确定性衡量的是既定模型下的模拟波动。

## 练习 {#exercises}

:::: exercise 临界负荷下的有限队列 {#ex-8-1} ★
取每分钟 $\lambda=\mu=5$、$K=4$。求阻塞概率、吞吐率、平均占用量和获准进入的包的平均总延迟。
::: solution
五个状态的概率都是 $1/5$。因此 $B=1/5$，吞吐率为每分钟四个，$L=2$，$E[W]=2/4=1/2$ 分钟。在获准进入时看到零到三个已有包的机会均等，也可算出相同的均值。
```check
same(sum(Rational(i_,5) for i_ in range(5)),2)
same(sum(Rational(i_+1,20) for i_ in range(4)),Rational(1,2))
same(5*(1-Rational(1,5)),4)
```
:::
::::

:::: exercise 撤去所有等待位 {#ex-8-2} ★★
取 $K=1$，到达与服务速率分别为每分钟 $\lambda=4$ 和 $\mu=6$。求阻塞概率及在一分钟期限下获准进入包的超时比例。为什么看似理想的延迟指标可能具有误导性？
::: solution
忙碌概率为 $4/(4+6)=0.4$。获准进入的包立即开始服务，所以尾概率为 $e^{-6}\approx0.00248$。该系统将 40% 的尝试排除在延迟统计之外，才获得了较小的超时比例。
```check
same(Rational(4,4+6),Rational(2,5))
rounds(exp(-6),"0.00248")
```
:::
::::

:::: exercise 核对 45 秒课程项目 {#ex-8-3} ★★★
在最不利的恒定到达速率下，对各速度中首次满足丢包目标的容量，检验新的截止时间。增加槽位能挽救方案吗？
::: solution
取 $d=3/4$ 分钟。阻塞概率不变。速度六、容量十时，获准进入的包中超时的比例约为 $23.78\%$。速度七、容量八时约为 $10.83\%$。两者均超过上限。更小容量不满足丢包要求，更大容量增加超时比例。需要其他服务档位或调整要求。
```check
for speed_,capacity_,target_ in [(6,10,"23.78"),(7,8,"10.83")]:
    w_=[Rational(21,5*speed_)**i_ for i_ in range(capacity_)]
    z_=Rational(3*speed_,4)
    late_=sum(x_*exp(-z_)*sum(z_**j_/factorial(j_) for j_ in range(i_+1)) for i_,x_ in enumerate(w_))/sum(w_)
    rounds(100*late_,target_)
```
:::
::::

## 自测 {#quiz}

```quiz
? 这里容量 $K$ 包括什么？
- [ ] 只有等待位
- [ ] 只有已完成的工作
- [x] 所有等待的包和正在服务的一个包
> 状态统计系统内全部数据包。

? 计算获准进入包的延迟时，利特尔定律使用哪个速率？
- [x] $\lambda(1-\pi_K)$
- [ ] 任何容量都用 $\lambda$
- [ ] 任何容量都用 $\mu$
> 流量和停留时间必须针对同一群体。

? 增加等待位可能产生什么影响？
- [ ] 保证降低获准进入包的超时比例
- [x] 丢包减少但获准进入包的超时比例升高
- [ ] 按定义服务速率会降低
> 新增的获准任务可能加入更长的队列。
```
