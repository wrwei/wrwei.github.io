---
title: 相继式与可逆规则
part: 2
minutes: 65
needs: 经典真值表与有限列表
lead: 从“蕴含在什么情况下为假”出发，把它拆开。沿着这个问题可以得到经典命题逻辑的一整套逆向规则。
goals:
  - 解释相继式的两侧，包括空侧
  - 从反例条件推导六条逻辑规则
  - 检验各条规则的可靠性和可逆性
---

## 先想反例 {#meaning}

现在换一种演算。公式由原子、恒假的常元 $\bot$ 和联结词 $\land,\lor,\to$ 构成。$\neg A$ 是 $A\to\bot$ 的简写。**相继式** $\Gamma\Rightarrow\Delta$ 有两组有限的公式。允许重复，不计次序。逗号增加一次出现。两组公式之间的箭头是分隔符，$\to$ 则是公式内部的联结词。

若布尔赋值使左边公式全真、右边公式全假，就称它**反驳**了相继式。若没有这样的赋值，就说相继式**有效**。等价地说，每当左边公式都真时，右边至少有一个公式为真。用 $F(S)$ 表示反驳相继式 $S$ 的所有赋值。作比较时始终使用同一个原子集合上的赋值。

| 相继式 | 何时有效？ |
| --- | --- |
| $\Rightarrow A$ | $A$ 是重言式 |
| $\Gamma\Rightarrow$ | 左边公式不可能全真 |
| $\Rightarrow$ | 永不有效，每个赋值都反驳它 |
| $A,\Gamma\Rightarrow\Delta,A$ | 总是有效，因为 $A$ 不能同时为真和假 |

最后一行称为**初始相继式**。左边出现 $\bot$ 的相继式也是初始相继式。两者均无须前提。右边的 $\bot$ 不给反驳增加任何条件，逆向搜索时可以删去。

## 六种逆向步骤 {#rules}

左列给出目标，其余两列给出所需前提，横线表示没有第二个前提。每个前提都保留全部背景公式。每条规则只替换所选的那一次出现。正向使用规则就可以从前提推导出结论。

| 目标 | 第一前提 | 第二前提 |
| --- | --- | --- |
| $\Gamma,A\land B\Rightarrow\Delta$ | $\Gamma,A,B\Rightarrow\Delta$ | — |
| $\Gamma\Rightarrow\Delta,A\land B$ | $\Gamma\Rightarrow\Delta,A$ | $\Gamma\Rightarrow\Delta,B$ |
| $\Gamma,A\lor B\Rightarrow\Delta$ | $\Gamma,A\Rightarrow\Delta$ | $\Gamma,B\Rightarrow\Delta$ |
| $\Gamma\Rightarrow\Delta,A\lor B$ | $\Gamma\Rightarrow\Delta,A,B$ | — |
| $\Gamma,A\to B\Rightarrow\Delta$ | $\Gamma\Rightarrow\Delta,A$ | $\Gamma,B\Rightarrow\Delta$ |
| $\Gamma\Rightarrow\Delta,A\to B$ | $\Gamma,A\Rightarrow\Delta,B$ | — |

::: theorem 从反驳看可逆性
对表中每一行，设目标为 $S$，前提为 $S_i$，则有 $F(S)=\bigcup_i F(S_i)$。所以目标有效当且仅当**全部**前提都有效。
:::

::: proof
固定一个满足背景要求的赋值，即 $\Gamma$ 全真、$\Delta$ 全假。左合取必须真，需要两部分都真。右合取必须假，需要至少一部分假。左析取至少有一部分真。右析取必须两部分都假。

对左蕴含，要求 $A\to B$ 真。或者 $A$ 假，于是第一个前提把 $A$ 放到右边。或者 $B$ 真，于是第二个前提把 $B$ 放到左边。两种情况可以重叠。右侧的蕴含式为假，当且仅当同一个赋值使 $A$ 真且 $B$ 假。这正是表中各前提所表达的条件。不满足背景要求的赋值不在任何一个反驳集合中。最后，并集为空当且仅当各集合都为空。
:::

## 一个证明与一次失败的尝试 {#example}

对 $P,P\to Q\Rightarrow Q$ 使用左蕴含规则。两个前提是 $P\Rightarrow Q,P$ 与 $P,Q\Rightarrow Q$，都是初始相继式，因此得到证明。删去假设 $P$ 后，相应前提变为 $\Rightarrow Q,P$ 和 $Q\Rightarrow Q$。令两个原子都为假就反驳了第一个前提，从而反驳删减后的目标。

::: compute 有交叠的并集
对 $P\to Q\Rightarrow R$ 检查左蕴含规则。每个三元组依次记录 $P,Q,R$ 的真值。把两个前提的反驳集合大小相加时，哪个赋值被计算了两次？
```python
from itertools import product

values = list(product([0, 1], repeat=3))
goal = {(p,q,r) for p,q,r in values if (not p or q) and not r}
first = {(p,q,r) for p,q,r in values if not r and not p}
second = {(p,q,r) for p,q,r in values if q and not r}
assert goal == first | second
print(sorted(goal))
print('overlap', sorted(first & second))
```
```output
[(0, 0, 0), (0, 1, 0), (1, 1, 0)]
overlap [(0, 1, 0)]
```
:::

::: widget name=refutations
图中省略了背景公式。试着改变所选联结词及其所在的一侧。能否用下面的前提解释第一行的每个叉号？每一列中 0 表示假，1 表示真。
:::

## 练习 {#exercises}

:::: exercise 集合大小 {#ex-3-1} ★
实验中各前提分别被多少个赋值反驳？目标呢？
::: solution
每个前提固定两位，第三位有两种选择。交集只有 $(0,1,0)$，故并集大小为 $2+2-1=3$。
```check
same(2+2-1,3)
```
:::
::::

:::: exercise 右边的析取 {#ex-3-2} ★★
用表和否定的定义推导 $\Rightarrow P\lor\neg P$。
::: solution nocheck
逆向用析取规则，先得到 $\Rightarrow P,P\to\bot$。其前提 $P\Rightarrow P,\bot$ 是初始相继式。反转这些步骤就得到证明。
:::
::::

:::: exercise 诱人的捷径 {#ex-3-3} ★★★
若右合取规则只有一个前提有效，能保证结论有效吗？
::: solution nocheck
不能。$P\Rightarrow P\land Q$ 的一个前提 $P\Rightarrow P$ 有效，但当 $P$ 真且 $Q$ 假时目标失败。这也反驳第二个前提 $P\Rightarrow Q$。
:::
::::

## 自测 {#quiz}

```quiz
? 哪个是初始相继式？
- [ ] $\Rightarrow P,Q$
- [x] $P,Q\Rightarrow P$
- [ ] $P\Rightarrow Q$
> 同一公式出现在两侧。

? 赋值如何反驳相继式？
- [x] 左边全真且右边全假。
- [ ] 所有公式都真。
- [ ] 两侧各有一个公式假。
> 一个真的结论就足以排除反驳。

? 在 $\land$ 和 $\lor$ 中，哪个联结词出现在左侧时会产生两个前提？
- [ ] $\land$
- [ ] 两者都不会。
- [x] $\lor$
> 析取为真允许任一部分为真。
```
