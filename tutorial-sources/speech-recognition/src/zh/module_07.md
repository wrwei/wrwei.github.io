---
title: 项目——保住重复的瓷片
part: 3
minutes: 65
needs: 模块 1、5、6 与模块 3 的最小代价路径
lead: 新识别器把词错误率降了一半。它的两处错误却都缩短了连续同色瓷片的数量。判断多一个复核名额能否让这次更换达到要求。
goals:
  - 实现词级编辑距离
  - 分别核查汇总词错误和整行错误
  - 在复核预算下决策，选行时不使用参考标签
---

## 事先约定试用评分方法 {#project}

拼贴画工作室比较两套已冻结的识别器。听写小组独立听写，不查看预测。这次虚构试用中的说话人与选择模型和复核规则时用的说话人分开。六段录音每段对应一行。每个字母代表**一个完整的词**。映射两个英文颜色词之前，先去掉标点并统一大小写。保留重复词。

试用要求原始词错误率下降，新系统复核后的完全正确行数不得少于旧系统复核前的行数。此外，参考文本中凡有相邻重复词的行，复核后都必须正确。复核名额只有一个。按约定规则，选择解码器前两名得分差距**最小**的行，同分取编号靠前者。差距以千分之一为单位。假设复核能将选中行的整份转写改成正确答案。

| 行 | 参考 | 旧 | 新 | 新系统差距 |
| --- | --- | --- | --- | --- |
| A | `RBRB` | `BBRR` | `RBRB` | 180 |
| B | `BRB` | `BR` | `BRB` | 95 |
| C | `RBR` | `RBRB` | `RBR` | 75 |
| D | `BR` | `BR` | `BR` | 110 |
| E | `RRB` | `RRB` | `RB` | 15 |
| F | `BB` | `BB` | `B` | 230 |

## 对齐词序列以统计错误 {#edits}

参考长度为 $n$，假设文本长度为 $m$，令 $D_{ij}$ 为两者前 $i$ 和前 $j$ 个词之间的最小编辑次数。初值为 $D_{i0}=i$ 和 $D_{0j}=j$。对角移动时，匹配代价为零，替换为一。删除一个参考词或插入一个假设词的代价都是一。可以对照[时间规整](module_03_ZH.html#table)中的移动与局部代价。

逐行独立计算，把各行替换、删除、插入三类操作合计的最少次数相加。用汇总次数除以参考总词数，得到**词错误率**（WER）。[NIST 评分工具包](https://github.com/usnistgov/SCTK)支持更复杂的评分约定。换语言或任务时，要先声明切分方式再计数。字错误率的分母可能不同。

::: compute 先不看答案选行，再评分
```python
from fractions import Fraction

ref = ["RBRB","BRB","RBR","BR","RRB","BB"]
old = ["BBRR","BR","RBRB","BR","RRB","BB"]
new = ["RBRB","BRB","RBR","BR","RB","B"]
gaps = [180,95,75,110,15,230]
review = min(range(len(gaps)), key=gaps.__getitem__)

def edits(a,b):
    row = list(range(len(b)+1))
    for i,x in enumerate(a,1):
        nxt = [i]
        for j,y in enumerate(b,1):
            nxt.append(min(row[j]+1, nxt[-1]+1, row[j-1]+(x!=y)))
        row = nxt
    return row[-1]

def score(pred):
    assert len(pred) == len(ref)
    errors = [edits(a,b) for a,b in zip(ref,pred)]
    repeat_misses = [i for i,a in enumerate(ref)
                     if errors[i] and any(x==y for x,y in zip(a,a[1:]))]
    wer = Fraction(sum(errors), sum(map(len,ref)))
    print(errors, wer, errors.count(0), repeat_misses)
    return wer, errors.count(0), repeat_misses

old_rate, baseline, _ = score(old)
new_rate, _, _ = score(new)
fixed = new.copy()
fixed[review] = ref[review]
_, exact, failed = score(fixed)
assert review == 4 and failed == [5]
print(new_rate < old_rate and exact >= baseline and not failed)
```
```output
[2, 1, 1, 0, 0, 0] 4/17 3 []
[0, 0, 0, 0, 1, 1] 2/17 4 [4, 5]
[0, 0, 0, 0, 0, 1] 1/17 5 [5]
False
```
原始错误率分别为 $4/17$ 与 $2/17$。旧系统有三行完全正确，即使用好自己的一个名额也至多达到四行。新系统复核前四行正确，复核后五行正确。打印列表中的编号从零开始。复核改正了编号 4 的 E，却让编号 5 的 F 仍有错误。按给定条件不应批准试用。
:::

## 解释失败，但不臆测原因 {#diagnosis}

得分差距很大也没能保住 F。先查输出步数。如果只有两步，CTC 根本无法产生 `BB`。若至少有三步，就检查空白符概率、尝试更宽的搜索，再判断是否是编码器的问题。仅凭表格无法断定原因。

提交三行评分、未满足的要求和下一项测试。保留这些样例做回归测试。若修改规则，要换新说话人，覆盖不同语速、连续同色与交替颜色，并核查复核人的实际准确率。配对数据比较可参考[机器学习模型评估](../model-evaluation/index_ZH.html)。

## 练习 {#exercises}

:::: exercise 汇总词数 {#ex-7-1} ★
复核前，新系统六行词错误率的等权均值是多少？
::: solution
只有 E、F 有错误，得 $(1/3+1/2)/6=5/36$。汇总词错误率给长行更大权重，结果为 $2/17$。
```check
same((Rational(1,3)+Rational(1,2))/6,Rational(5,36))
```
:::
::::

:::: exercise 再给一次复核 {#ex-7-2} ★★
按冻结的规则，下一行选谁？能挽救试用吗？
::: solution
C 的差距为 75，排第二小。它本来就正确，F 仍不达标。若因为知道参考答案就改选 F，评估方式便改变了。
```check
same(sorted(range(6),key=[180,95,75,110,15,230].__getitem__)[:2],[4,2])
```
:::
::::

:::: exercise 超过百分之百 {#ex-7-3} ★★★
一个词的参考文本 `B` 得到 `BBB`。词错误率是多少？
::: solution
两次插入，参考词数为一，得到 $2/1=2$，即 200%。这个比率表示每个参考词对应的编辑次数。
```check
same((len("BBB")-len("B"))/len("B"),2)
```
:::
::::

## 自测 {#quiz}

```quiz
? 这里一个字母代表什么？
- [ ] 一个声学帧
- [x] 一个完整的颜色词
- [ ] 英语拼写中的一个字母
> 映射决定评分单位。

? 复核为什么漏掉 F？
- [x] 它的差距最大。
- [ ] 小组丢弃了这一行。
- [ ] 参考中没有重复。
> 差距最小的行得到名额。

? 仅凭表格能得出什么结论？
- [ ] 编码器一定用了两步。
- [ ] 今后每次识别都会失败。
- [x] 给定试用规则在这几行上未通过。
> 结果已知，内部对齐信息缺失。
```
