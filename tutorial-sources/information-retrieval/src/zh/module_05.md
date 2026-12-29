---
title: 按语义检索并融合列表
part: 2
minutes: 45
needs: 模块 3–4 与排序
lead: F 有想要的声音，却不含任何查询词。给它第二条进入结果的途径，再算出哪段录音让出了位置。
goals:
  - 在共享向量空间中生成候选项
  - 利用排名的倒数融合排序
  - 判断错误发生在候选选择之前还是之后
---

## 换一种表示 {#space}

假设编目组理解每条描述的含义后给它赋了两个数，分别代表对猫头鹰叫声和阴雨天气的支持程度。这些输入是为研究排序而虚构的。学习得到的文本编码器可能提供数百个难以逐个解释的坐标。无论采用哪种方法，查询与文档的向量必须可以相互比较。

取 $q=(1,1)$ 和下表的向量。F 的余弦为 $7/(5\sqrt{2})\approx0.990$，A 为 $5/\sqrt{26}\approx0.981$。即使坐标小得多，只要方向与查询一致也可能胜出。E 没有可用向量，这一路跳过它，词项检索仍能找到它。

| 录音 | A | B | C | D | E | F |
| --- | --- | --- | --- | --- | --- | --- |
| 向量 | (3,2) | (0,3) | (2,2) | (1,0) | (0,0) | (4,3) |

## 用同一把尺子比较名次 {#fusion}

余弦与 BM25 得分的尺度不同。用[倒数排名融合](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion)合并**名次**。每路保留前三项。若文档出现在某个列表的第 $r$ 位，就给总分加上 $1/(k+r)$，名次从一开始。缺席的列表贡献零。为方便手算，取 $k=2$。

::: compute 重建两路候选窗口及其并集
```python
from fractions import Fraction
from math import hypot

vectors = dict(A=(3,2), B=(0,3), C=(2,2), D=(1,0), E=(0,0), F=(4,3))
cos = {i: (x+y)/(hypot(x,y)*hypot(1,1))
       for i, (x,y) in vectors.items() if x or y}
dense = sorted(cos, key=lambda i: (-cos[i], i))
lexical = list("ACEBD")

def combine(lists, depth, k=2):
    scores = {}
    for ranking in lists:
        assert len(set(ranking)) == len(ranking)
        for r, i in enumerate(ranking[:depth], 1):
            scores[i] = scores.get(i, 0) + Fraction(1, k+r)
    return sorted(scores, key=lambda i: (-scores[i], i)), scores

order, scores = combine([lexical, dense], 3)
print(lexical[:3], dense[:3])
print([(i, str(scores[i])) for i in order])
assert order == list("CAFE")
```
```output
['A', 'C', 'E'] ['C', 'F', 'A']
[('C', '7/12'), ('A', '8/15'), ('F', '1/4'), ('E', '1/5')]
```
C 得 $1/4+1/3=7/12$。A 得 $1/3+1/5=8/15$。F 只在一路排第二，仍胜过只在另一路排第三的 E。这些分数表示不同列表间的一致程度和名次，本身并不表示相关概率。
:::

## 区分候选错误和排序错误 {#window}

把深度降到一。并集只剩 A 和 C，再完美的重排器也会漏掉 F。深度为三时，调整融合参数前先检查并集。若 F 已进入却排得太靠后，第二阶段有机会修正。若更快的近似向量搜索漏掉 F，先抽样与精确余弦检索比较。近邻结果的一致程度衡量近似误差，试听判断衡量实用性。

## 练习 {#exercises}

:::: exercise 缩放一个向量 {#ex-5-1} ★
把 F 换成 $(8,6)$，它会超过 C 吗？
::: solution
不会。分子与范数都翻倍，C 仍与查询同向。
```check
same(14/(10*sqrt(2)),7/(5*sqrt(2)))
```
:::
::::

:::: exercise 改变深度 {#ex-5-2} ★★
深度为二时，A 失去多少分，最后排第几？
::: solution
它失去向量列表的 $1/5$。剩下的 $1/3$ 仍高于 F 的 $1/4$，低于 C 的 $7/12$。它仍排第二。
```check
same(Rational(8,15)-Rational(1,5),Rational(1,3))
```
:::
::::

:::: exercise 调整常数 {#ex-5-3} ★★★
深度为三时，有没有正的 $k$ 能让 F 排在 A 前面？
::: solution
没有。仅 A 的第一名贡献就超过 F 的唯一贡献，A 还有另一项正贡献。
```check
same((1/(Symbol("k",positive=True)+1)-1/(Symbol("k",positive=True)+2)).simplify().is_positive,True)
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么向量检索有可能找到 F？
- [ ] 它的描述最长。
- [ ] 它的原词计数最高。
- [x] 它的方向接近查询。
> 两种表示捕捉到的证据不同。

? 在某一路缺席，该路贡献多少？
- [ ] 1
- [x] 0
- [ ] $1/k$
> 只有实际出现的名次才有贡献。

? 哪个指标能检查重排器是否见到了相关项？
- [x] 候选并集的查全率
- [ ] 最大余弦
- [ ] 平均向量长度
> 统计重排前可用的相关项。
```
