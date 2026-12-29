---
title: 衡量听众能找到什么
part: 3
minutes: 45
needs: 模块 5 与加权平均
lead: 制作人只能试听三段录音，研究者愿意听完整个列表。对同样的两个系统，分别回答这两位用户关心的问题。
goals:
  - 计算指定截断位置的查准率与查全率
  - 在平均精度中计入未检出的相关项
  - 用共同的理想顺序比较分级增益
---

## 从第一条开始听 {#cutoff}

小组已评判全部六段录音。A、C、F 满足需求。词项系统返回 `ACEBD`，融合系统返回 `CAFE`。每个编号最多出现一次。取前三位，词项系统有两个结果有用。前三位查准率为 $2/3$，查全率为 $2/3$。融合系统两者都是一。这里两个分母碰巧相同。

截到第二位，两套系统的查准率都是一，查全率都是 $2/3$。本教程计算前三位查准率时，即使列表不够长也除以三，空位不得分。计算查全率与平均精度时，将没有相关项的查询单独报告。

## 奖励靠前的命中，也记住漏检 {#ap}

每遇到一个相关结果，记下截至该位置的查准率。求和后除以馆藏中相关文档的总数。这就是单个查询的**平均精度**（AP），可参考[斯坦福检索评估讲义（PDF）](https://web.stanford.edu/class/cs276/19handouts/lecture8-evaluation-1per.pdf)。漏检项贡献零。词项系统的 AP 为 $(1+1+0)/3$，融合系统为 $(1+1+1)/3$。

## 奖励更清晰的声音 {#gain}

小组再给出等级。C 最清晰，评为 3 级，A 为 2 级，F 为 1 级，其余为 0 级。等级 $g$ 的增益取 $2^g-1$，在第 $r$ 位将它除以 $\log_2(r+1)$。前三位之和是折损累计增益（DCG）。再除以同一评判集上的最大可能值，得到归一化折损累计增益。应写清增益约定，因为也有人采用线性增益。

::: compute 核查四个指标
```python
from math import log2

grade = dict(A=2, B=0, C=3, D=0, E=0, F=1)
ideal = sorted(grade, key=grade.get, reverse=True)

def dcg(order, k):
    return sum((2**grade[i]-1)/log2(r+1)
               for r, i in enumerate(order[:k], 1))

def audit(order, k=3):
    assert k > 0 and len(order) == len(set(order))
    total = sum(g > 0 for g in grade.values())
    hits = sum(grade[i] > 0 for i in order[:k])
    if total == 0:
        return 0, None, None, None
    seen = 0
    s = 0
    for r, i in enumerate(order, 1):
        if grade[i] > 0:
            seen += 1
            s += seen/r
    return hits/k, hits/total, s/total, dcg(order, k)/dcg(ideal, k)

for order in ["ACEBD", "CAFE", "ACFE"]:
    print(order, [round(v, 4) for v in audit(order)])
assert audit("CAFE") == (1, 1, 1, 1)
```
```output
ACEBD [0.6667, 0.6667, 0.6667, 0.7896]
CAFE [1.0, 1.0, 1.0, 1.0]
ACFE [1.0, 1.0, 1.0, 0.8428]
```
最后两行中相关项都占据前三位。交换 A 与 C 不改变 AP，却让最大增益乘上了更小的折损系数，归一化得分因此下降。
:::

## 如果小组只听过旧结果呢？ {#pool}

若工作人员只评判词项列表，F 就没有评判记录。把它当作不相关会掩盖融合的好处。汇集两套系统的靠前结果，去重后打乱，隐藏来源再评判。报告评判覆盖率，并在汇集范围以外抽样，再判断查全率估计是否可信。

## 练习 {#exercises}

:::: exercise 计算靠后命中的得分 {#ex-6-1} ★
`EAC` 的 AP 是多少？
::: solution
命中在第二、三位。AP 为 $(1/2+2/3)/3=7/18$。F 仍然漏检。
```check
same((Rational(1,2)+Rational(2,3))/3,Rational(7,18))
```
:::
::::

:::: exercise 核查理想值 {#ex-6-2} ★★
前三位归一化折损累计增益的分母是多少？
::: solution
按 C、A、F 排列得到 $7+3/\log_2 3+1/2$。即使系统没有检出 F，也用这个分母。
```check
same(sum((2**g-1)/log(r+1,2) for r,g in enumerate([3,2,1],1)),7+3/log(3,2)+Rational(1,2))
```
:::
::::

:::: exercise 比较两个查询 {#ex-6-3} ★★★
另一个查询有两个相关项，两套系统都将它们排在前两位。各自的平均精度均值是多少？
::: solution
每个查询权重相等。词项系统得 $(2/3+1)/2=5/6$，融合系统得一。还要分别记录两个查询的变化。
```check
same((Rational(2,3)+1)/2,Rational(5,6))
```
:::
::::

## 自测 {#quiz}

```quiz
? 前两位查全率用什么分母？
- [x] 3
- [ ] 2
- [ ] 6
> 共有三段相关录音。

? A 和 C 占据前两位且其余位置不变，哪个指标能区分谁在前？
- [ ] 平均精度
- [ ] 前三位查全率
- [x] 前三位归一化折损累计增益
> 两者等级不同。

? 如何记录未评判的录音？
- [ ] 一定不相关
- [x] 未知
- [ ] 一定相关
> 证据缺失，相关性尚无定论。
```
