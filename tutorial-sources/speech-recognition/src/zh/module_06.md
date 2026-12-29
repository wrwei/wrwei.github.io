---
title: 在转写未知时解码
part: 3
minutes: 55
needs: 模块 5 与 Python 字典
lead: 最佳路径说蓝色，最佳转写却说红色、蓝色。先构造精确解码器，再观察限制空间后它会忘记什么。
goals:
  - 找出扩展前缀所需的充分信息
  - 比较穷举解码与有限宽度的束搜索
  - 解释为什么保留下来的得分可能偏小
---

## 先快速猜一次 {#greedy}

工作室的识别器现在能发射两种颜色和空白符。每行对应同一段话中的一步，概率以十分之一为单位。**贪心解码器**取每行最可能的符号，再折叠所得路径。给定输入后，各步选择相互独立，路径权重是各步概率的乘积，因此这样会使路径概率最大。

| 时间步 | R | B | 空白符 |
| --- | --- | --- | --- |
| 1 | 4 | 1 | 5 |
| 2 | 4 | 1 | 5 |
| 3 | 1 | 6 | 3 |

贪心路径是 `__B`，概率为 $0.5\cdot0.5\cdot0.6=0.15$。要使转写概率最大，还得考虑其他路径。仅 `RRB`、`R_B` 和 `_RB` 三条路径，就给 `RB` 带来 $0.096+0.120+0.120=0.336$ 的概率质量。宣布胜者之前也得把 B 的其他路径算进去。

## 记住最后一个原始符号 {#state}

两步之后，路径 `RR` 和 `R_` 都读作 R。给第一条追加 R，输出仍是一个词。给第二条追加 R，就得到两个词。如果把两者的权重永久合并，就会丢失下一步需要的区别。

把**折叠后的前缀**和**最后一个原始符号**组成一个键。扩展时，只有新符号既非空白符又不同于上一个原始符号，才给前缀追加一个词。键相同的路径遇到同一个新符号时更新方式一致，因此可以把权重相加。

## 只保留少数竞争前缀 {#beam}

束宽为 $K$ 时，暂时按文本汇总权重，选出前 $K$ 个不同文本，再保留这些文本的**全部**结尾状态。同分按字符串顺序选。有限的束宽可能丢掉最终本会胜出的前缀。可以对照 [CTC 前缀搜索](https://distill.pub/2017/ctc/)。

::: compute 用全部 27 条路径核查完整解码器
```python
from collections import Counter
from itertools import groupby, product
from math import prod

rows = [dict(R=4,B=1,_=5), dict(R=4,B=1,_=5), dict(R=1,B=6,_=3)]

def decode(width=None):
    states = Counter({("", "_"):1})
    for row in rows:
        out = Counter()
        for (text,last), mass in states.items():
            for token, weight in row.items():
                add = token if token != "_" and token != last else ""
                out[text+add,token] += mass*weight
        totals = Counter()
        for (text,last), mass in out.items():
            totals[text] += mass
        keep = sorted(totals, key=lambda s: (-totals[s],s))[:width]
        states = {k:v for k,v in out.items() if k[0] in keep}
    return {s:totals[s] for s in keep}

exact = Counter()
for path in product(*rows):
    text = "".join(k for k,_ in groupby(path) if k != "_")
    exact[text] += prod(r[s] for r,s in zip(rows,path))
assert decode() == exact and sum(exact.values()) == 1000
for width in [1,2,None]:
    print(width, decode(width))
```
```output
1 {'B': 150}
2 {'RB': 336, 'R': 229}
None {'RB': 372, 'R': 229, 'B': 219, '': 75, 'BB': 30, 'BR': 27, 'BRB': 24, 'RR': 20, 'RBR': 4}
```
权重以千分之一为单位。按这个单位，`B` 的精确转写权重为 219，`RB` 为 372。这里束宽为一时只留住贪心路径。束宽为二时选对了胜者，却在第二步丢掉前缀 `RB`，因此漏掉了 `RBB` 和 `RB_`，共损失 $24+12=36$ 个单位，恰好解释了全部差额。
:::

## 得分能说明什么？ {#read}

保留的权重都只对原路径的某个子集求和，所以在重新归一化之前，它们是相应模型概率的下界。把保留的两个得分重新归一化为和等于一，回答的问题就变了。即使是精确模型概率，也要先用真实结果核查，才能据此决定哪些行免于复核。对配色图案的偏好也可能改变排名。应单独列出这种额外得分，让复核人能区分语音证据和图案假设。

## 练习 {#exercises}

:::: exercise 重建一个前缀 {#ex-6-1} ★
前两步结束后，单个 R 的概率是多少？
::: solution
路径 `RR`、`R_` 和 `_R` 分别有 16、20 和 20 个百分之一。总和为 $56/100$。
```check
same(4*4+4*5+5*4,56)
```
:::
::::

:::: exercise 核对路径数 {#ex-6-2} ★★
多少条完整路径会折叠成 `RB`？
::: solution
五条。多出的一步可以重复任一个标签，也可以在两个标签之前、中间或之后插入空白符。
```check
same(len({"RRB","RBB","_RB","R_B","RB_"}),5)
```
:::
::::

:::: exercise 追踪一个小概率 {#ex-6-3} ★★★
为什么 `RR` 有 20 个千分之一的概率质量？
::: solution
它唯一的路径 `R_R` 在整数计算中的乘积是 $4\cdot5\cdot1=20$。束宽为二时的最终列表中没有它。
```check
same(4*5*1,20)
```
:::
::::

## 自测 {#quiz}

```quiz
? 两个前缀文本相同时，必须保留什么？
- [x] 按最后一个原始符号区分的权重
- [ ] 只保留较大路径权重
- [ ] 只保留长度
> 下一个符号可能以不同方式扩展它们。

? 本例合并之前共有多少条路径？
- [ ] 9
- [ ] 6
- [x] 27
> 三步中每步选三个符号之一。

? 本例束宽为二时胜者正确，说明什么？
- [ ] 所有概率都精确。
- [x] 本次输入的决策与精确结果一致。
- [ ] 束宽为二永远够用。
> 连胜出转写的权重也有差异。
```
