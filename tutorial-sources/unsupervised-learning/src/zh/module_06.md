---
title: 没有标签，怎样检验分组？
part: 3
minutes: 50
needs: 均值、集合与两两距离
lead: 修订分组方案后，一条行程被分进了另一组。怎样在不依赖簇编号的情况下量化影响？
goals:
  - 计算边缘行程的轮廓系数
  - 按记录对比较两种划分
  - 设计稳定性检验并单独测试实用性
---

## 从一条行程的角度看 {#silhouette}

对非单点簇中的一条行程，用 $a$ 表示它到同簇**其他**成员的平均距离。分别计算它到其余各簇成员的平均距离，取最小值为 $b$。轮廓系数 $s=(b-a)/\max(a,b)$ 介于 $-1$ 和 1 之间。负值表示它平均而言更接近另一簇。本例使用普通欧氏距离，单点簇或两个距离均为零时约定 $s=0$。要求至少有两个簇，且簇数小于记录数。

将 1、2、3 公里和 9、10、11 公里分别归为两组三元组。对 3 而言，$a=(2+1)/2=1.5$，$b=(6+7+8)/3=7$，轮廓系数为 $11/14$。若保持读数不变，只把 3 移到右组，两个平均距离会互换，得分也会变号。

::: compute 固定评价用的距离
```python
from statistics import mean
from itertools import combinations

xs = [1, 2, 3, 9, 10, 11]

def silhouette(labels, i):
    def distances(group):
        return [abs(xs[i]-x) for j, x in enumerate(xs) if j != i and labels[j] == group]
    own = distances(labels[i])
    if not own:
        return 0
    a = mean(own)
    b = min(mean(distances(g)) for g in set(labels) - {labels[i]})
    return (b-a)/max(a,b) if max(a,b) else 0

def pairs(labels):
    return {(i,j) for i,j in combinations(range(len(xs)), 2) if labels[i] == labels[j]}

left, right = 'aaabbb', 'aabbbb'
for labels in (left, right):
    scores = [silhouette(labels, i) for i in range(len(xs))]
    print(labels, round(scores[2], 3), round(mean(scores), 3))
p, q = pairs(left), pairs(right)
print(len(p & q), len(p | q))
assert p == pairs('bbbaaa') and len(p | q) == 9
```
```output
aaabbb 0.786 0.831
aabbbb -0.786 0.463
4 9
```
第一种划分平均得分为 0.831，第二种为 0.463。此分数偏好在所选度量下分离良好的簇。细长弯曲的簇两端可能相距很远，即使维修员在意路线连续性，紧凑的细分方案也可能获得更高分。
:::

## 比较同簇关系 {#pairs}

记录同簇中不同骑行编号组成的无序对。若点对集合 $P,Q$ 的并集非空，杰卡德相似度为 $\lvert P\cap Q\rvert/\lvert P\cup Q\rvert$。这里同簇对从 6 对变为 7 对，有 4 对保留，因此相似度为 $4/(6+7-4)=4/9$。给每个簇改名不会影响结果。如果两集合都为空，应说明没有同簇点对可供比较。

## 三项独立检验 {#protocol}

先固定记录与尺度，只改变初值。然后每次去掉一天采集的数据，重新估计变换并聚类，只比较两次都出现的编号。最后固定一个候选方案，评估测试名额能覆盖多少未来行程。报告实际比较的记录数和排除的噪声。若稳定的分组完全由两版固件造成，团队了解的可能主要是采集过程，而非骑行特点。

## 练习 {#exercises}

:::: exercise 簇内的一条行程 {#ex-6-1} ★
按第一种划分计算 2 的轮廓系数。
::: solution
同簇另两点都相距 1。到另一簇的平均距离为 8，得分为 $7/8=0.875$。
```check
same((8-1)/8,0.875)
```
:::
::::

:::: exercise 数出受影响的点对 {#ex-6-2} ★★
列出移动 3 后失去和新增的同簇点对。所有可能点对中有多大比例发生变化？
::: solution
失去与 1、2 的两对，新增与 9、10、11 的三对。共 15 对中有 5 对变化，占 $1/3$。此处的分母还包括两次都分开的点对。
```check
same(Rational(5,15),Rational(1,3))
```
:::
::::

:::: exercise 核查选择性评分 {#ex-6-3} ★★★
一个设置丢弃噪声后在十条记录中的六条上得到 0.90，另一个在全部十条上得到 0.80。怎样公平呈现两者的取舍？
::: solution nocheck
列出 60% 和 100% 的覆盖率以及被略去的四个编号。在共有的六条记录上采用同一距离，若限制到这六条后的两种划分都满足条件，就重新计算均值进行比较。另行统计两方案没有覆盖的未来行程。子集上较高的得分无法决定排除四条记录的代价。
:::
::::

## 自测 {#quiz}

```quiz
? 在三簇问题中，$b$ 是什么？
- [ ] 到其他簇最近点的距离
- [ ] 到总均值的距离
- [x] 到另两簇平均距离中的较小值
> 先对每个候选簇求平均距离，再取最小值。

? 重新运行后所有 A、B 标签互换。非空点对集合的相似度为多少？
- [ ] 零
- [x] 一
- [ ] 二分之一
> 所有同簇关系都保留了。

? 哪项测试直接衡量实际用途？
- [x] 固定复现清单覆盖的未来行程数
- [ ] 优化迭代次数
- [ ] 图表配色的对比度
> 覆盖率可以与事先约定的测试容差关联。
```
