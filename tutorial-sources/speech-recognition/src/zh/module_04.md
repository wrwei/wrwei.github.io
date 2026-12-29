---
title: 哪条隐藏路径能解释这些帧？
part: 2
minutes: 55
needs: 模块 3、条件概率与乘法
lead: 第一帧最可能的状态是红色，概率最高的整条路径却从蓝色开始。解释为什么两个答案都可以成立。
goals:
  - 指定一个两状态隐马尔可夫模型
  - 比较路径权重之和与最大权重
  - 区分状态序列与转写文本
---

## 给每种选择分配概率 {#model}

另做一个三帧实验。不可见状态 $S_t$ 表示第 $t$ 帧正在念哪种颜色。假想检测器给出低频带观测 L 或高频带观测 H。这里观测是 `LHH`。概率均直接指定，并未用语音训练这个检测器。

| 状态 | 初始 | 下帧 R | 下帧 B | 发射 L | 发射 H |
| --- | --- | --- | --- | --- | --- |
| R | 1/2 | 4/5 | 1/5 | 3/4 | 1/4 |
| B | 1/2 | 1/5 | 4/5 | 1/4 | 3/4 |

初始列之和为一。每行两个转移概率之和为一，两个发射概率之和也为一。假设下一状态只通过当前状态依赖过去。给定状态序列后，各次观测相互独立，每次只用自己的状态。这些就是本例[隐马尔可夫模型](https://web.stanford.edu/~jurafsky/slp3/A.pdf)的假设。帧数固定，无须结束转移。

## 统一分母 {#weight}

完整路径与观测的联合概率等于初始概率乘以两个转移概率和三个发射概率。公分母为 $2\cdot5^2\cdot4^3=3200$。`RBB` 的分子为 $3\cdot1\cdot3\cdot4\cdot3=108$，`BBB` 的分子为 $1\cdot4\cdot3\cdot4\cdot3=144$。从 B 开始时观测到 L 的概率较低，但停留在 B 的概率是从 R 切换过来的四倍。

## 一张图上的两种计算 {#recurrence}

对每种可能的终止状态，保留以它结尾的前缀的联合权重总和。将每个前驱的权重乘以转移与新发射的权重，再将各项**相加**，这就是前向算法。把求和换成**求最大值**，记录胜出的前驱，就得到维特比解码。两者都可行，因为从同一状态接上相同后缀时，各条前缀都乘以同一非负因子。

::: compute 枚举八条路径核查两种递推
```python
from itertools import product
from math import prod

states = "RB"
obs = "LHH"

def emit(s, x):
    return 3 if (s, x) in [("R","L"), ("B","H")] else 1

def step(a, b):
    return 4 if a == b else 1

def weights(combine):
    row = {s: emit(s, obs[0]) for s in states}
    for x in obs[1:]:
        row = {s: emit(s,x)*combine(row[p]*step(p,s) for p in states)
               for s in states}
    return row

def joint(path):
    return (prod(emit(s,x) for s,x in zip(path,obs))
            * prod(step(a,b) for a,b in zip(path,path[1:])))

paths = {"".join(p): joint(p) for p in product(states, repeat=len(obs))}
total = sum(paths.values())
best = max(paths, key=paths.get)
red = sum(v for p,v in paths.items() if p[0] == "R")
print(weights(sum), weights(max))
print(best, paths[best], red, total)
assert sum(weights(sum).values()) == total
assert max(weights(max).values()) == paths[best]
```
```output
{'R': 73, 'B': 291} {'R': 48, 'B': 144}
BBB 144 201 364
```
实验只保留两个最优权重，靠枚举还原路径。证据概率是 $364/3200$。以证据为条件，`BBB` 的概率是 $144/364$。但以 R 开头的路径合计占 $201/364$，超过一半。判断单帧与判断整条路径是不同任务。
:::

## 一个词在哪里结束？ {#boundary}

路径 `BBB` 可能覆盖一个长词，也可能覆盖连续几个相同的词。这个模型没有办法标出区别。下一步引入能分隔重复词的符号，并给出把相同转写的路径合并求和的规则。序列变长时整数分子也会变大。实际实现可以采用对数概率，求和时用数值稳定的 log-sum-exp 运算（先做指数和再取对数）。

## 练习 {#exercises}

:::: exercise 更新一次 {#ex-4-1} ★
看到 `LH` 后，前向权重是多少？
::: solution
R 为 $(3\cdot4+1)\cdot1=13$，B 为 $(3+1\cdot4)\cdot3=21$。此时公分母是 $2\cdot5\cdot4^2=160$。
```check
same(((3*4+1)*1,(3+4)*3,2*5*4**2),(13,21,160))
```
:::
::::

:::: exercise 求末帧状态的后验概率 {#ex-4-2} ★★
给定全部三次观测，最后是 B 的概率是多少？
::: solution
B 列为 $(13+21\cdot4)\cdot3=291$。除以证据的分子，得到 $291/364$。
```check
same(Rational((13+21*4)*3,73+291),Rational(291,364))
```
:::
::::

:::: exercise 去掉状态持续倾向 {#ex-4-3} ★★★
把所有转移概率都设为一半。现在谁胜出？
::: solution
所有路径的先验概率相等。每帧都选更可能发射该观测的状态，得到 `RBB`，联合概率为 $(1/2)^3(3/4)^3=27/512$。
```check
same(Rational(1,2)**3*Rational(3,4)**3,Rational(27,512))
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪种运算保留证据的总概率质量？
- [ ] 只留最大的前缀
- [x] 将竞争前缀相加
- [ ] 忽略转移
> 各条路径是互斥的可能情况。

? 数值 144 表示什么？
- [x] 省略分母的联合权重
- [ ] 后验概率
- [ ] 帧数
> 除以 3200 才是联合概率。

? 即使知道状态路径，仍缺什么信息？
- [ ] 第一个状态是否为红色
- [ ] 路径有多少帧
- [x] 连续相同词之间的边界
> 重复念词时状态可以一直不变。
```
