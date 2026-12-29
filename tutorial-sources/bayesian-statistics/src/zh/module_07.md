---
title: 后验模拟与诊断
part: 3
minutes: 120
needs: 模块 6、有限马尔可夫链、协方差和大数定律
lead: 选一个可以精确求和的后验来检验抽样算法。构造具有正确平稳分布的马尔可夫链，并计算依赖性如何改变后验平均值的误差。
goals:
  - 用独立抽样和条件平均估计后验期望
  - 证明梅特罗波利斯–黑斯廷斯转移的细致平衡条件
  - 区分后验离散程度、模拟误差和初始化效应
---

## 计算后验时什么是随机的？ {#independent}

固定[模块 6](module_06_ZH.html#marginal)中的训练记录，以 $\pi_h$ 表示 24 个超参数组合上的后验质量。对任意固定函数 $f$，这些质量精确确定数值 $q=\sum_h\pi_h f(h)$。例如取 $f(h)=\mu$ 就给出新批次第一件产品的预测缺陷概率。运行模拟会给这个数值的计算额外引入一种不确定性。

独立抽取后验样本 $H_1,\ldots,H_N$，用 $\bar f_N=N^{-1}\sum_{i=1}^N f(H_i)$ 估计 $q$。给定数据后，这个估计无偏，方差为 $\sigma_f^2/N$，其中 $\sigma_f^2=\operatorname{Var}_\pi(f(H))$。其平方根是**蒙特卡洛标准误**。即使实际后验分布仍很宽，加长运行也能减小这一误差。

有限分布可以直接抽样。排列状态并形成累积质量，在 $(0,1)$ 上均匀抽取 $U$，返回累积质量首次达到 $U$ 的状态。分给状态 $h$ 的区间长度为 $\pi_h$。若要模拟批次概率的完整后验样本，再给定这个状态和数据，从各自的条件贝塔后验抽取各批概率。

::: example 不模拟缺陷也能估计概率
估计新产品缺陷概率时，可以先模拟批次概率再模拟二元结果 $X$。也可直接记录 $E[X\mid H]=\mu$。每次独立抽取的模拟方差满足

$$
\operatorname{Var}(X)=\operatorname{Var}(\mu)+E[\mu(1-\mu)].
$$

此处第二项为正。对条件均值取平均，消除了给定超参数后模拟结果产生的波动。对在 $\mu=0.05,0.15$ 上等权的示例后验，条件均值的方差为 $0.0025$，模拟二元结果方差为 $0.09$。这与[拉奥–布莱克韦尔改进](../statistical-inference/module_04_ZH.html#improve)背后的正交性相同。
```check
same(((Rational(1,20)-Rational(1,10))**2+(Rational(3,20)-Rational(1,10))**2)/2,Rational(25,10000))
same(Rational(1,10)*Rational(9,10),Rational(9,100))
```
:::

## 具有正确平稳分布的局部移动 {#mh}

更大的模型中，也许只能在若干状态计算正的未归一化后验权重 $w(h)$。马尔可夫链可以使用权重之比。先在有限状态下推导算法，便于逐一核对转移。记 $Q(h,j)$ 为从 $h$ 提议状态 $j$ 的概率。若提议了一个不同状态且 $Q(h,j)>0$，使用接受概率

$$
A(h,j)=\min\left(1,\frac{w(j)Q(j,h)}{w(h)Q(h,j)}\right).
$$

若拒绝则留在当前状态，且要**记录重复状态**。提议停留也使状态不变。因此当 $j\ne h$ 且提议概率为正时，$P(h,j)=Q(h,j)A(h,j)$。不可能提议的转移概率为零，对角元使每行和为一。

::: theorem 梅特罗波利斯–黑斯廷斯核的细致平衡
若 $Z=\sum_h w(h)$ 且 $\pi_h=w(h)/Z$，则转移矩阵满足

$$
\pi_hP(h,j)=\frac{\min(w(h)Q(h,j),w(j)Q(j,h))}{Z}=\pi_jP(j,h)\qquad(h\ne j).
$$
:::

将接受规则乘开就得到公式，也包括无法被接受的单向提议。按起点对细致平衡式求和可得 $\pi P=\pi$。算法中未知归一化常数会消去。仅有不变性不足以保证从任意初值收敛，还需要链能够到达目标状态空间并避免周期循环。

在矩形网格上，以 $1/4$ 的概率选择四个坐标方向之一。走出矩形就原地停留。非对角提议概率对称。每个相邻移动的接受概率都为正，故所有点由可能的转移连通。边界自环使不可约链非周期。[有限链定理](../stochastic-processes/module_03_ZH.html#periods)给出到唯一平稳分布的几何收敛。若去掉越界方向，只在可行邻居间选择，边界处就需要提议概率修正。

## 正确计算相关抽样的误差 {#errors}

下一个计算假设链从平稳分布启动。令 $g=f-q$ 和 $\gamma_k=E_\pi[g(H_0)g(H_k)]$。可由 $\gamma_k=\sum_h\pi_h g(h)(P^kg)(h)$ 计算自协方差。展开平均值的方差，在每一种时间顺序下，正滞后 $k$ 各有 $N-k$ 对。因此

$$
\operatorname{Var}_\pi(\bar f_N)=\frac1N\left[\gamma_0+2\sum_{k=1}^{N-1}\left(1-\frac kN\right)\gamma_k\right].
$$

若 $\gamma_0>0$，用 $\gamma_0$ 去除方括号内的量，得到相对于独立抽样的有限运行方差比 $\tau_N$。若比值为正，$N/\tau_N$ 就是针对这个特定平均值的**有效样本量**。同一条链上的另一个函数可能产生很不同的比值。负相关甚至可能减小方差。

此处有限状态几何收敛和 $g$ 有界使自协方差绝对可和。事实上，$(P^kg)(h)$ 对所有初值一致地以几何速度趋向平稳均值零。方括号内的量保持有界，故平稳平均值均方收敛。由于每个初始状态的平稳质量都为正，从该状态出发的条件均方误差，至多是平稳均方误差除以该质量。这就证明对每个初值都收敛，尽管短运行仍可能有严重偏差。

## 以精确结果为基准比较两种抽样算法 {#benchmark}

::: compute 四个初始点与精确平稳标准误
脚本将转移矩阵的构造与接受或拒绝的模拟分开。通过该矩阵传播中心化函数，计算忽略浮点误差时平稳条件下精确的有限运行方差。四条模拟路径从不同角点启动并舍弃一段初始样本，因此这个方差供它们参考。
```python
from bisect import bisect_left
from itertools import accumulate, product
from math import exp, fsum, lgamma, sqrt
from random import Random

data = [0, 1, 0, 2, 0, 8, 1, 4]
means, strengths = [0.025,0.05,0.1,0.15,0.2,0.3], [3,10,30,100]
grid = list(product(range(len(means)), range(len(strengths))))
directions = [(0,1),(0,-1),(1,0),(-1,0)]

def lb(a,b):
    return lgamma(a)+lgamma(b)-lgamma(a+b)

def logweight(i,j):
    a = means[i]*strengths[j]
    b = (1-means[i])*strengths[j]
    return fsum(lb(a+k,b+20-k)-lb(a,b) for k in data)

L = {h: logweight(*h) for h in grid}
offset = max(L.values())
w = {h: exp(L[h]-offset) for h in grid}
z = fsum(w.values())
pi = {h:w[h]/z for h in grid}
f = {h:means[h[0]] for h in grid}
q = fsum(pi[h]*f[h] for h in grid)
P = {}
for h in grid:
    row = {}
    for di,dj in directions:
        v = (h[0]+di, h[1]+dj)
        if v in pi:
            row[v] = min(1, pi[v]/pi[h])/4
    row[h] = 1-fsum(row.values())
    P[h] = row
for h in grid:
    for v in P[h]:
        assert abs(pi[h]*P[h][v]-pi[v]*P[v][h]) < 1e-14

N = 4000
g = {h:f[h]-q for h in grid}
g0 = fsum(pi[h]*g[h]**2 for h in grid)
u, bracket = g, g0
for k in range(1,N):
    u = {h:fsum(p*u[v] for v,p in P[h].items()) for h in grid}
    cov = fsum(pi[h]*g[h]*u[h] for h in grid)
    bracket += 2*(1-k/N)*cov
print(f"exact {q:.6f} iid-SE {sqrt(g0/N):.6f}")
print(f"chain-SE {sqrt(bracket/N):.6f} ESS {N*g0/bracket:.1f}")

rng = Random(17)
cdf = list(accumulate(pi[h] for h in grid))
cdf[-1] = 1.0
direct = fsum(f[grid[bisect_left(cdf,rng.random())]] for _ in range(N))
print(f"direct {direct/N:.6f}")
for seed,h in enumerate([(0,0),(0,3),(5,0),(5,3)],1):
    rng = Random(seed)
    draws = []
    for t in range(N+300):
        di,dj = directions[int(4*rng.random())]
        v = (h[0]+di,h[1]+dj)
        if v in L and rng.random() < exp(min(0,L[v]-L[h])):
            h = v
        if t >= 300:
            draws.append(f[h])
    print(seed, f"{fsum(draws)/N:.6f}")
```
```output
exact 0.116046 iid-SE 0.000729
chain-SE 0.002630 ESS 307.5
direct 0.116706
1 0.113112
2 0.115869
3 0.116500
4 0.116619
```
评价模拟结果应使用相应抽样方法的蒙特卡洛误差尺度。将估计值与精确答案的差距同标准误的两倍比较。几次运行的一致性为当前计算提供参考，无法为一般算法提供保证。若模型可以这样低成本直接枚举，最终数值结果就应使用枚举。
:::

## 无法枚举时如何诊断？ {#diagnostics}

从分散且合理的初始点用独立种子运行多条链。查看实际决策所用量的轨迹，比较早期和后期的部分。留意在某一区域长时间停留的现象，检查独立运行是否到达其他区域。经常无法移动可能表示提议步长过大，或提议机制无法到达支集的另一部分。很高的接受率也可能来自强依赖的小步移动。

对较长且近似平稳、混合充分的运行，可将保留序列划分成许多连续区段，每段长度远超可见依赖尺度。当各段近乎独立时，段平均值的样本标准差除以段数平方根，可估计蒙特卡洛误差。改变区段长度并延长运行。若诊断或决策明显改变，报告前应深入检查。任何固定舍弃步数或单个诊断都无法为所有目标保证收敛。

## 练习 {#exercises}

:::: exercise 两状态接受规则 {#ex-7-1} ★
目标质量为 $4/5,1/5$。从任一状态以 $1/2$ 的概率提议另一状态，否则停留。求转移矩阵并验证细致平衡。
::: solution
到较小质量状态的移动接受概率为 $1/4$，反向移动总被接受。两行分别为 $(7/8,1/8)$ 和 $(1/2,1/2)$。两个方向上的流量均为 $1/10$。
```check
P_=Matrix([[Rational(7,8),Rational(1,8)],[Rational(1,2),Rational(1,2)]])
pi_=Matrix([[Rational(4,5),Rational(1,5)]])
same(pi_*P_,pi_)
same(pi_[0]*P_[0,1],Rational(1,10))
```
:::
::::

:::: exercise 丢掉拒绝结果的代价 {#ex-7-2} ★★
对这条两状态链，只记录实际状态改变。长期记录中第二个状态的比例是多少？
::: solution nocheck
每次改变都到达另一状态，记录的改变序列交替出现，故比例趋于 $1/2$。目标质量本为 $1/5$。被删掉的停留时间包含平稳权重信息。
:::
::::

:::: exercise 精确的长程方差比 {#ex-7-3} ★★★
对同一平稳链的第二状态指示量，证明滞后 $k$ 的相关系数为 $(3/8)^k$，并求平均值方差与独立抽样方差之比的极限。
::: solution
中心化指示量向量为 $g=(-1/5,4/5)^\top$。矩阵乘法给出 $Pg=(3/8)g$，故 $\gamma_k=(3/8)^k\gamma_0$。由几何级数，方差比的极限为 $1+2(3/8)/(1-3/8)=11/5$。
```check
g_=Matrix([-Rational(1,5),Rational(4,5)])
same(P_*g_,Rational(3,8)*g_)
same(1+2*Rational(3,8)/(1-Rational(3,8)),Rational(11,5))
```
:::
::::

## 自测 {#quiz}

```quiz
? 对后验方差有限且为正的量独立抽样时，增加蒙特卡洛运行长度直接减小什么？
- [ ] 参数的后验方差
- [ ] 模型与现实的差距
- [x] 样本平均值的模拟方差
> 增加抽样次数可以更精确地估计对给定后验分布的积分。

? 拒绝提议后应记录什么？
- [x] 再次记录当前状态
- [ ] 只记录下一次接受的状态
- [ ] 独立先验抽取值
> 重复状态给出正确的停留时间。

? 什么时候可以约去接受比中的提议因子？
- [ ] 后验离散时总可以
- [x] 正向和反向提议概率相同且为正时
- [ ] 所有移动都被接受时
> 不对称提议需要反向与正向概率之比。
```
