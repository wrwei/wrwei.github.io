---
title: 周五当时能知道这件事吗？
part: 3
minutes: 55
needs: 模块 1 至 4 的历史、候选集与排序名单
lead: 一条后续收藏看似很适合做测试，直到有人核对了发布日期。还原决策当时的目录，判断漏掉的收藏中哪些本来能靠排序改进。
goals:
  - 在共同时间点切分所有成员的历史
  - 明确分母，计算成员平均召回率与汇总召回率
  - 区分候选生成和排序造成的损失
---

## 在同一时点冻结整个系统 {#clock}

先用 m、n、o、p 四位成员**单独演练**。按天编号，第 10 天开始时作出周五的决定。A、B、C 在第 0 天发布，D 在第 8 天发布，E 到第 12 天才发布。第 10 天只能推荐 A 至 D。用决策当时可获得的信息冻结历史、热度、相似度、标签版本和已训练向量。取七天区间 $[10,17)$ 内的后续收藏作评估。

若单独留出每位成员的最后一次收藏，其他成员在**未来**的行为仍可能混入训练。所有特征都遵守同一条时间线，才能避免这类泄漏。可参阅[推荐系统中的时间泄漏研究](https://arxiv.org/abs/2010.11060)。要选择模型，先用更早的切分点演练，确保其结果窗口在最终切分点之前或恰好在该时点结束。查看最终窗口前就固定各项选择。

## 哪些后续收藏算目标？ {#targets}

把窗口内收藏过、且在请求时属于合格目录 $C_u(10)$ 的**不同**卡片记为 $R_u$。排除旧收藏的重复事件和发布太晚的卡片，分别统计这些排除项。不能把目标再与模型的初选名单取交集，否则正好会抹掉需要发现的失败。

| 成员 | 此前收藏 | 窗口内收藏 | 目标 | 初选 | 展示 |
| --- | --- | --- | --- | --- | --- |
| m | A | D, B, E | B, D | B, C | B, C |
| n | B | D | D | A, C, D | D, A |
| o | C | A | A | A, B, D | A, B |
| p | A | A | – | B, C, D | C, D |

设 $L_u$ 为前两张推荐卡，$h_u=\lvert L_u\cap R_u\rvert$。目标非空时，成员的 Recall@2 为 $h_u/\lvert R_u\rvert$。**宏平均召回率**直接平均这些比例，每人权重相同。**汇总召回率**把所有人的命中总数除以目标卡片总数。后一种算法中，目标较多的成员权重更大。分母为零时，召回率无定义。报告省略的人数，仍然检查他们的推荐名单。

## 重新排序最多能挽回多少？ {#ceiling}

即使把初选名单 $S_u$ 排得完美，两个位置也至多命中 $\min(2,\lvert S_u\cap R_u\rvert)$ 张目标卡。把这个上限与实际命中数作比较，再与全部合格卡片都参与时的上限 $\min(2,\lvert R_u\rvert)$ 作比较。

::: compute 重建目标，逐阶段核查
```python
from fractions import Fraction

release = dict(A=0, B=0, C=0, D=8, E=12)
events = [(1,'m','A'), (2,'n','B'), (5,'o','C'), (8,'p','A'),
          (10,'m','D'), (11,'m','B'), (12,'m','E'), (13,'o','A'),
          (14,'n','D'), (16,'p','A'), (17,'p','B')]
lists = {'m': ('BC','BC'), 'n': ('ACD','DA'),
         'o': ('ABD','AB'), 'p': ('BCD','CD')}
available = {i for i in release if release[i] <= 10}
rates = []
hits = total = late = repeated = 0
for u,(pool,shown) in lists.items():
    past = {i for day,x,i in events if x == u and day < 10}
    later = {i for day,x,i in events if x == u and 10 <= day < 17}
    eligible = available - past
    late += len(later - available)
    repeated += len(later & past)
    target = later & eligible
    assert len(set(shown)) == len(shown) == 2
    assert set(shown) <= set(pool) <= eligible
    h = len(set(shown) & target)
    ceiling = min(2, len(set(pool) & target))
    print(u, sorted(target), h, ceiling)
    if target:
        rates.append(Fraction(h, len(target)))
        hits += h
        total += len(target)

print('macro, pooled', sum(rates)/len(rates), Fraction(hits,total))
print('omitted, late, old', len(lists)-len(rates), late, repeated)
assert rates == [Fraction(1,2), 1, 1]
```
```output
m ['B', 'D'] 1 1
n ['D'] 1 1
o ['A'] 1 1
p [] 0 0
macro, pooled 5/6 3/4
omitted, late, old 1 1 1
```
成员 m 的初选名单在排序前就漏掉了 D。另两位参与计分的成员都命中了唯一目标。宏平均结果为 $(1/2+1+1)/3=5/6$，汇总结果为 $3/4$。三人都至少命中一张，若只看有没有命中，就发现不了漏掉的 D。成员 p 新收藏的 B 恰在不计入的右端点。
:::

## 保证比较口径一致 {#scope}

比较模型时应使用相同的合格目录，包括相同的发布和历史过滤规则。只抽取部分其他卡片与目标竞争，会改变任务。[Rendle 对抽样指标的分析](https://arxiv.org/abs/1912.02263)表明模型间的优劣甚至可能反转。历史回放还受旧系统曝光方式影响。命中一条已有的收藏，无法告诉我们换一张卡展示会怎样改变结果。

## 练习 {#exercises}

:::: exercise 改变分母 {#ex-5-1} ★
若误把 p 的召回率记作零并纳入宏平均，会得到多少？
::: solution
分子仍是 $5/2$，分母变成四，得到 $5/8$。这样悄悄改了定义，在 p 没有可测目标时也给名单扣了分。
```check
same((Rational(1,2)+1+1)/4,Rational(5,8))
```
:::
::::

:::: exercise 拆开两种损失 {#ex-5-2} ★★
给 m 的初选名单加入 D，展示顺序不变。m 的上限和实际召回率怎样变化？
::: solution
命中上限从一升至二。实际召回率仍是 $1/2$。现在漏掉 D 属于排序失败，把 D 提到 C 前面就能修复。
```check
same([min(2,len(set('BD')&set(row))) for row in ('BC','BCD','BC')],[1,2,1])
```
:::
::::

:::: exercise 少了一个位置 {#ex-5-3} ★★★
假设 o 在窗口里还收藏了 B 和 D。让全部合格卡片参与竞争，原来三位计分成员能达到的最高宏平均和汇总召回率分别是多少？
::: solution
m、n、o 的最高命中数分别为二、一、二。宏平均召回率为 $(1+1+2/3)/3=8/9$，汇总召回率为 $5/6$。即使排序完美，两个位置也放不下三个目标。
```check
same((sum(Rational(min(2,k),k) for k in (2,1,3))/3,Rational(sum(min(2,k) for k in (2,1,3)),6)),(Rational(8,9),Rational(5,6)))
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么从 m 的目标里排除 E？
- [ ] E 没人收藏。
- [ ] 模型给 E 的分数低。
- [x] 请求时 E 尚未发布。
> 是否可用取决于发布记录。

? 哪种做法泄漏了未来信息？
- [ ] 第 10 天的目录包含第 8 天发布的卡
- [x] 把第 14 天的收藏计入第 10 天的热度
- [ ] 过滤第 10 天之前的旧收藏
> 共享模型可能泄漏其他成员未来的行为。

? 哪种算法能让各位计分成员的权重相同？
- [x] 对目标非空的成员逐人算召回率，再取平均。
- [ ] 所有命中数除以全部目标数。
- [ ] 只统计命中过的成员。
> 有两个目标和只有一个目标的成员都各自贡献一个比例。
```
