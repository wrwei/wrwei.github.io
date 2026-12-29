---
title: 游客想看地图还是开放时间？
part: 2
minutes: 55
needs: 计数、条件概率与 Python 循环
lead: “Where is Open Lawn?” 看起来很容易回答。分类器却数出一条问路的线索和一条询问开放时间的线索。从八条训练消息还原这次平局。
goals:
  - 为两种语言定义线索词表
  - 根据计数估计多项式朴素贝叶斯分类器的参数
  - 从特征丢掉的上下文中找出平局原因
---

## 分类器能看到什么？ {#features}

把整条问题分成 `LOC` 或 `HRS`。我们有意只给分类器六种线索。英文先折叠大小写，再提取由 ASCII 字母 a 到 z 组成的连续字串，只保留表中的四个词。中文则在任意位置匹配两个固定字串之一。这个小程序适用于本例，但会漏掉许多常见问法。它处理用于比较的副本，输出计数，无须提供高亮所需的[原文偏移量](module_01_ZH.html#span)。

实验中的八条消息由工作人员标注，每条恰好贡献一次线索。若同一线索重复出现，就要重复计数。这样得到的计数丢掉了词序和词表外的全部内容，分类器看不出哪些词属于地名。

| 意图 | where | map | 在哪 | hours | open | 几点 |
| --- | --- | --- | --- | --- | --- | --- |
| LOC | 1 | 1 | 2 | 0 | 0 | 0 |
| HRS | 0 | 0 | 0 | 1 | 1 | 2 |

## 平滑词次，用消息数估计先验 {#fit}

[多项式朴素贝叶斯](https://scikit-learn.org/stable/modules/naive_bayes.html#multinomial-naive-bayes)在给定类别和线索总数后，把留下的线索视为从该类别的同一分布中独立抽取的结果。这里不为各类分别建立长度模型。先验 $\pi_c$ 是类别 $c$ 在训练**消息数**中的占比，这里各为 $1/2$。对每个线索 $t$，令 $n_{ct}$ 为它在该类中的出现次数，$N_c$ 为该类所有线索的**总词次**。

问路类中 `open` 的计数为零。如果直接使用相对频率，任何含这个词的问题在问路类下的似然都会变为零。对大小为 $V$ 的固定词表做**加一平滑**，估计线索概率 $\theta_{ct}=(n_{ct}+1)/(N_c+V)$。两类的分母都是十。问路类的六个分子分别是 2、2、3、1、1、1，恰好加起来为十。

## 比较类别得分 {#predict}

给定观察到的线索序列，从 $\pi_c$ 开始，每出现一次线索就乘一次对应的 $\theta_{ct}$。若改用词袋计数，同一个词袋的多项式系数在比较类别时会抵消。只有 `在哪` 时，两个得分是 0.15 和 0.05。第一个分数除以总和，在模型下得到 $3/4$。这个预测所用的数据很少，尚未检验其校准情况。

::: compute 训练线索模型并检查三个决定
```python
from collections import Counter
from fractions import Fraction as F
import re

train = {
    "LOC": ["Where is Tea Garden?", "Map to Pine Hall", "茶园在哪", "松厅在哪"],
    "HRS": ["Tea Garden hours?", "Is Pine Hall open?", "茶园几点开门", "松厅几点关门"],
}
vocab = {"where", "map", "在哪", "hours", "open", "几点"}

def cues(text):
    return [t for t in re.findall("[a-z]+|在哪|几点", text.casefold())
            if t in vocab]

counts = {c: Counter(t for s in rows for t in cues(s))
          for c, rows in train.items()}
n = sum(len(rows) for rows in train.values())

def score(c, features):
    value = F(len(train[c]), n)
    row = counts[c]
    for t in features:
        value *= F(row[t]+1, row.total()+len(vocab))
    return value

for text in ["茶园门口在哪", "Where is Open Lawn?", "Tea Garden?"]:
    features = cues(text)
    a, b = (score(c, features) for c in ("LOC", "HRS"))
    choice = "review" if a == b else ("LOC" if a > b else "HRS")
    print(features, a, b, choice)
assert score("LOC", ["where", "open"]) == F(1, 100)
```
```output
['在哪'] 3/20 1/20 LOC
['where', 'open'] 1/100 1/100 review
[] 1/2 1/2 review
```
最后两个决定都要求人工复核，原因却不同。一个找到了方向相反的线索，另一个没有找到已知线索，因而退回两个相等的先验。开发时保留线索列表就能区分这两种情况。长消息可用对数得分，避免连乘许多很小的浮点概率。这个短实验用精确分数计算。
:::

## 给改进方案设计测试 {#context}

登记地名 `Open Lawn` 中含有一条开放时间线索。对比 `Where is Pine Hall?` 和 `Where is Open Lawn?`，只换地名，所需操作不变。向意图分类器隐藏地名可能有用。再试 `Is Open Lawn open?`，如果删除所有 `open`，就连真正的提问线索也丢了。我们需要精确的地名跨度。

## 练习 {#exercises}

:::: exercise 核对一个平滑后的单元格 {#ex-3-1} ★
在两个类别下，`几点` 的估计概率分别是多少？
::: solution
计数分别为零和二。各加一再除以十，问路类得到 $1/10$，开放时间类得到 $3/10$。
```check
same([Rational(n+1,4+6) for n in (0,2)],[Rational(1,10),Rational(3,10)])
```
:::
::::

:::: exercise 重复线索 {#ex-3-2} ★★
程序找到两次 `where`，没有其他线索。模型给问路类的后验概率是多少？
::: solution
每次出现贡献的似然比都是二。先验赔率一比一，更新为四比一，对应概率 $4/5$。意外重复可能使模型过于自信。
```check
same(Rational(2**2,2**2+1**2),Rational(4,5))
```
:::
::::

:::: exercise 删去一条训练记录 {#ex-3-3} ★★★
删去 `松厅在哪`，保持词表固定并重新拟合。输入只有一个 `在哪` 时，哪类胜出？后验概率是多少？
::: solution
两个得分变为 $(3/7)(2/9)$ 和 $(4/7)(1/10)$，比值为 $5/3$，所以问路类以 $5/8$ 的后验概率胜出。类别先验和线索分布都变了。
```check
same((Rational(3,7)*2/9)/(Rational(3,7)*2/9+Rational(4,7)/10),Rational(5,8))
```
:::
::::

## 自测 {#quiz}

```quiz
? 平滑一个类别时，分母包含什么？
- [x] 该类线索总词次加上词表大小
- [ ] 当前问题的字符数
- [ ] 只用该类出现过的不同线索数
> 每种可能的线索都多得到一次计数。

? 这种表示丢掉了哪种信息？
- [ ] 每种已识别线索的次数
- [ ] 是否找到过线索
- [x] 线索的顺序
> 同样的因子无论按什么顺序相乘，得分都一样。

? 为什么问草坪位置的英文问题会打平？
- [ ] 没有识别出任何线索。
- [x] 地名带有另一类的线索。
- [ ] 所有文档计数都为零。
> 两项似然比抵消，而先验又相等。
```
