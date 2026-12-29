---
title: 拱门和屋檐有什么共同点？
part: 1
minutes: 50
needs: 模块 1 的收藏矩阵、平方根与集合
lead: 只有一人收藏了屋檐。仅凭这一次收藏，屋檐就能在喜欢拱门的成员那里超过热门的运河。看看这个排名到底有多少依据。
goals:
  - 根据共同收藏者计算物品相似度
  - 合并多张已收藏卡片提供的证据
  - 对照热门基线检验依据薄弱的近邻
---

## 按收藏者比较卡片 {#columns}

**协同过滤**利用不同成员之间的行为规律。基于用户的方法会比较历史相似的成员。这里我们按[收藏矩阵](module_01_ZH.html#matrix)中的列来比较卡片。只要编号可以区分物品即可，计算时不看标题、画作或人工指定的主题。这是基于物品的方法，沿用 [Sarwar 等人的思路](https://grouplens.org/site-content/uploads/Item-Based-WWW-2001.pdf)，并将其用于二元收藏记录。

设 $U_i$ 为收藏卡片 $i$ 的成员集合。两个二元列向量的点积等于共同收藏人数 $m_{ij}=\lvert U_i\cap U_j\rvert$。一个列向量的长度平方为 $n_i=\lvert U_i\rvert$。除以两个向量的长度之积，得到余弦相似度 $s(i,j)=m_{ij}/\sqrt{n_i n_j}$。任一集合为空时余弦无定义。我们约定此时贡献为零，并标明缺乏证据。

| 卡片对 | 共同收藏者 | 各自收藏人数 | 余弦相似度 |
| --- | --- | --- | --- |
| A, B | 2, 3 | 4, 3 | $2/\sqrt{12}\approx0.577$ |
| A, E | 2 | 4, 1 | $1/\sqrt{4}=0.5$ |
| A, C | 4 | 4, 6 | $1/\sqrt{24}\approx0.204$ |

C 和 E 各与 A 共享一名收藏者，但在 C 的收藏者中，重合的比例小得多。归一化会突出 E 的收藏者有多集中，即使总共就一人。相似度可以用于排序，不能直接当成未来的收藏概率。

## 给一位成员的候选卡打分 {#combine}

对非空历史 H，取候选卡与各张已收藏卡片之间相似度的平均值，记为 $s_u(i)=\frac{1}{\lvert H\rvert}\sum_{j\in H}s(i,j)$。对同一份历史，改用求和也会得到相同次序。取平均值能把分数上限保持在一，方便与其他信号混合。新成员没有历史，就回退到热门排序。同分时按编号排序。

::: compute 找出两个近邻，检查各自的依据
```python
from math import sqrt

saves = ['A', 'ABE', 'AB', 'AC', 'BC', 'CD', 'CDF', 'CF', 'CF']
audience = {i: {u for u,row in enumerate(saves, 1) if i in row} for i in 'ABCDEF'}

def similarity(i, j, minimum):
    left, right = audience[i], audience[j]
    overlap = len(left & right)
    if not left or not right or overlap < minimum:
        return 0.0
    return overlap / sqrt(len(left)*len(right))

def rank(history, minimum=1):
    def score(i):
        if not history:
            return len(audience[i])/len(saves)
        return sum(similarity(i, j, minimum) for j in history)/len(history)
    cards = sorted(set(audience)-set(history), key=lambda i: (-score(i), i))
    return [(i, round(score(i), 3)) for i in cards]

for history in ('A', 'AC', 'CF', ''):
    print(history or '-', rank(history)[:2])
print(rank('A', minimum=2))
assert audience['A'] & audience['E'] == {2}
assert similarity('B', 'A', 1) == similarity('A', 'B', 1)
```
```output
A [('B', 0.577), ('E', 0.5)]
AC [('B', 0.407), ('F', 0.354)]
CF [('D', 0.493), ('B', 0.118)]
- [('C', 0.667), ('A', 0.444)]
[('B', 0.577), ('C', 0.0), ('D', 0.0), ('E', 0.0), ('F', 0.0)]
```
成员 4 收藏了 A 和 C。B 从两者都得到支持，F 则仅从 C 得到一笔较大的贡献。成员 8 收藏了 C 和 F，D 与 C 共享两名收藏者，又与 F 共享一名，因而得分较高。解释推荐时，可以指出成员自己收藏的哪些卡片有贡献，无须展示其他成员的身份。
:::

## 一次收藏也会产生高分 {#support}

最后一行要求一对卡片至少有两名共同收藏者才能计分。对成员 1，B 仍有正分，另外四个候选都得零分。按字母顺序，C 递补到第二位。实际使用时应标明这个位置来自并列，或用事先声明的回退规则补位。设置门槛能控制对证据量的要求，却无法区分真正的小众兴趣和偶然的重合。

在更大的目录里，收藏过 $h$ 张不同卡片的成员会为 $h(h-1)/2$ 对无序卡片贡献计数。可以只累积实际出现过的配对，再在内存有限时为每张卡保留少量近邻。这样的截断可能漏掉原本能从多处获得小额贡献的候选项。应把这种损失和排序规则的影响分开评估。

## 练习 {#exercises}

:::: exercise 从一列算到余弦 {#ex-2-1} ★
计算 C 和 F 的相似度。分子由哪些成员贡献？
::: solution
成员 7、8、9 都收藏了这两张卡。C 有六人收藏，F 有三人收藏，得到 $3/\sqrt{18}\approx0.707$。
```check
same(len({4,5,6,7,8,9}&{7,8,9})/sqrt(6*3),sqrt(2)/2)
```
:::
::::

:::: exercise 还原成员 4 的得分 {#ex-2-2} ★★
对历史 AC，写出 B 得分中的两项。F 能超过 B 吗？
::: solution
B 的平均分为 $(2/\sqrt{12}+1/\sqrt{18})/2\approx0.407$。F 的平均分为 $(0+3/\sqrt{18})/2\approx0.354$。虽然最强的单条联系属于 F，最终仍是 B 胜出。
```check
holds((2/sqrt(12)+1/sqrt(18))/2 > (3/sqrt(18))/2)
```
:::
::::

:::: exercise 新增一位收藏者 {#ex-2-3} ★★★
假设第十位成员只收藏了 E。E 与 A 的相似度会上升吗？重新计算，并与 C 比较。
::: solution
重合人数仍为一，E 的收藏人数增至二。相似度降到 $1/\sqrt{8}\approx0.354$，仍高于 C 的 $1/\sqrt{24}$。卡片更热门了，近邻关系却可能变弱。
```check
holds(1/sqrt(24)<1/sqrt(8)<1/sqrt(4))
```
:::
::::

## 自测 {#quiz}

```quiz
? 本例中一列代表什么？
- [ ] 某位成员偏爱的颜色
- [ ] 一张卡标题中的词
- [x] 一张卡在所有成员中的收藏标记
> 共同的坐标是成员编号。

? A 与 E 的联系来自哪里？
- [ ] 已有的建筑标签
- [x] 一名共同收藏者
- [ ] 完全相同的标题
> 算法看不到文字内容。

? 零重合能保证什么？
- [x] 这份快照中无人同时收藏两张卡。
- [ ] 没有人会同时喜欢两张卡。
- [ ] 两张卡的展示次数相同。
> 零重合只描述现有历史。
```
