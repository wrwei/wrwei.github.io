---
title: 两个数能描述一本速写本吗？
part: 2
minutes: 60
needs: 点积、平方与模块 1 的收藏矩阵
lead: 给每位成员和每张卡片各配一个短向量，替代庞大的两两相似度表。训练两边的向量，看看为什么负分也能排第一。
goals:
  - 由低秩分解计算分数
  - 降低未观测交互相对于已收藏行为的权重
  - 核对一次同步更新并解释拟合分数
---

## 学习共同的表示空间 {#factors}

给成员 $u$ 一个向量 $p_u$，给卡片 $i$ 一个向量 $q_i$，两者各有 $d$ 个坐标。用 $\hat r_{ui}=p_u^\top q_i$ 为这对成员和卡片打分。将向量分别按行叠成矩阵 P 和 Q，整张预测矩阵就是 $PQ^\top$。它的每一列都能由 P 的同一组 $d$ 列线性组合而成，所以秩至多为 $d$。**矩阵分解**从交互中学习这两组向量。[Google 的示例讲解](https://developers.google.com/machine-learning/recommendation/collaborative/matrix)也介绍了这种几何表示。

九位成员、六张卡片、每个向量两个坐标，共用 $2(9+6)=30$ 个因子数值来表示 54 个可能的分数。改动一张卡片的向量，许多成员的得分都可能变化。这些坐标是潜在因子。将两边的两个坐标同时对调，所有点积都不变，因此要把第一维叫作“建筑兴趣”，还需要别的证据。

## 为什么还要用空白格训练？ {#loss}

假设拟合项只考虑有收藏记录的格子，而这些格子的目标值都是一。给每位成员和每张卡片都分配 $(1,0)$，收藏记录的拟合误差就为零，所有未收藏卡片却也都得到同一个分数。这样的数据项无法鼓励模型作出区分。当显式评分有高有低时，只在有评分的组合上计算损失则可能有意义。

本实验令 $y=R_{ui}$，置信权重为 $w=1+3y$。所有组合都参与计算，收藏的权重为四，空白的权重为一。权重是建模选择，给未收藏卡片设一个较低的目标，能对分数施加一些约束，并不意味着测到了负面意见。对向量为 p 和 q 的一对成员与卡片，在目标函数中加入以下一项

$$
\ell=\tfrac12 w(y-p^\top q)^2+\tfrac{\lambda}{2}(\lVert p\rVert^2+\lVert q\rVert^2).
$$

长度平方用来惩罚过大的因子。实验**逐对**施加正则化，因此每遍历一次矩阵，每位成员承担六次正则项，每张卡片承担九次。这个小型加权模型借鉴了[隐式反馈矩阵分解](https://yifanhu.net/PUB/cf.pdf)的思路。实验特意遍历全部 54 个格子，若目录很大，这种逐格循环的开销会很高。

## 手算两边的更新 {#update}

令 $g=w(y-p^\top q)$。给 $p_k$ 一个很小的增量，点积相对于它的变化率为 $q_k$，损失相对于它的斜率为 $-gq_k+\lambda p_k$。沿斜率的反方向按步长 $\eta$ 更新，对 q 使用对称的规则。两次计算都要用**更新前**的向量。

$$
p'=p+\eta(gq-\lambda p),\qquad q'=q+\eta(gp-\lambda q).
$$

对一次收藏，设 $p=(1,0.5)$、$q=(0,1)$、$\lambda=0.1$、$\eta=0.1$，原点积为 0.5，$g=2$。更新后两个向量分别为 $(0.99,0.695)$ 和 $(0.2,1.09)$。若两边都从零向量开始，即使遇到收藏记录也无法更新。

## 拟合全部 54 个格子 {#train}

::: compute 固定初始化，训练一百轮
```python
from random import Random

saves = ['A', 'ABE', 'AB', 'AC', 'BC', 'CD', 'CDF', 'CF', 'CF']
cards = 'ABCDEF'
pairs = [(u, i, int(i in row)) for u,row in enumerate(saves) for i in cards]
ridge = 0.1

def dot(p, q):
    return sum(x*y for x,y in zip(p, q))

def step(p, q, y, rate):
    g = (1+3*y) * (y-dot(p,q))
    new_p = [x + rate*(g*z - ridge*x) for x,z in zip(p,q)]
    new_q = [z + rate*(g*x - ridge*z) for x,z in zip(p,q)]
    return new_p, new_q

p, q = step([1,0.5], [0,1], 1, 0.1)
assert [round(x,3) for x in p+q] == [0.99, 0.695, 0.2, 1.09]
rng = Random(4)
def vector():
    return [rng.uniform(-0.2,0.2) for _ in range(2)]

members = [vector() for _ in saves]
items = {i: vector() for i in cards}

def loss():
    total = 0
    for u,i,y in pairs:
        p,q = members[u], items[i]
        total += (1+3*y)*(y-dot(p,q))**2 + ridge*(dot(p,p)+dot(q,q))
    return total/2

start = loss()
for epoch in range(100):
    rate = 0.04/(1+epoch/50)
    for u,i,y in pairs:
        members[u], items[i] = step(members[u], items[i], y, rate)

print(round(start,3), round(loss(),3))
for u in (0,3,6,7,8):
    scores = {i:dot(members[u], items[i]) for i in cards if i not in saves[u]}
    order = sorted(scores, key=lambda i: (-scores[i], i))
    print(u+1, [(i,round(scores[i],3)) for i in order[:2]])
print('7', [(i, round(dot(members[6], items[i]), 3)) for i in cards])
assert loss() < start
assert step([0,0],[0,0],1,0.1) == ([0,0],[0,0])
```
```output
38.085 8.22
1 [('B', 0.61), ('E', 0.369)]
4 [('B', 0.706), ('F', 0.35)]
7 [('B', -0.019), ('A', -0.064)]
8 [('D', 0.654), ('B', 0.056)]
9 [('D', 0.653), ('B', 0.057)]
7 [('A', -0.064), ('B', -0.019), ('C', 1.076), ('D', 0.774), ('E', -0.171), ('F', 0.943)]
```
第一行比较训练前后的目标函数值。最后一行显示过滤前成员 7 对六张卡片的得分。所有正分都属于已经收藏的 C、D、F。剩下三张的得分全为负，其中 B 和 A 的分数最高。点积可以超出零到一的区间。成员 8 和 9 的收藏历史一样，但起始向量不同，训练有限轮后分数仍有细微差异，推荐名单则相同。仅凭训练目标变小，很难判断下周的收藏情况。
:::

## 练习 {#exercises}

:::: exercise 计算参数量 {#ex-3-1} ★
50 位成员、20 张卡片，每个向量三个坐标。忽略偏置，比较因子数值个数和可能的分数个数。
::: solution
向量需要 $3(50+20)=210$ 个数。稠密分数表有 $50\times20=1000$ 个格子。这里比较的是稠密分数，稀疏的行为日志可能比两者都小。
```check
same((3*(50+20),50*20),(210,1000))
```
:::
::::

:::: exercise 把一次收藏改成空白 {#ex-3-2} ★★
把手算例子改为 $y=0$。q 的第一个坐标会变成多少？
::: solution
此时权重为一，$g=-0.5$。q 原先的第一维是零，这一维的正则项没有贡献。得到 $0+0.1(-0.5)(1)=-0.05$。
```check
same(Rational(1,10)*(-Rational(1,2)),-Rational(1,20))
```
:::
::::

:::: exercise 找出原地更新的差异 {#ex-3-3} ★★★
对原来的收藏记录，程序员用更新后的 p 和原先的 g 计算 q 的第一维。哪个数值能暴露问题？
::: solution
这样得到 $0.1\times2\times0.99=0.198$，而同步更新得到 0.2。两个数字看起来都合理，因此应保留这个单样本测试。
```check
same(Rational(1,10)*2*Rational(99,100),Rational(198,1000))
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么避免全零初始化？
- [x] 两边的因子梯度都为零。
- [ ] 它会得到完美排序。
- [ ] 它让参数量翻倍。
> 每边的数据更新项都与另一边的向量成正比。

? 这里的负分说明什么？
- [ ] 成员明确拒绝了卡片。
- [ ] 收藏概率为负。
- [x] 点积小于零。
> 模型给出排序分数，没有概率范围的限制。

? 每遍历一轮，同一张卡片的正则项出现几次？
- [ ] 一次
- [x] 九次
- [ ] 六次
> 这张卡片要和九位成员分别配对。
```
