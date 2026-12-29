---
title: 量词与新参数
part: 3
minutes: 80
needs: 一阶满足关系、变量赋值与代换
lead: 看过输入后选取的见证可能依赖于输入。沿着证明跟踪这种依赖，找出将它误当成统一见证时出错的推理步骤。
goals:
  - 在经典相继式演算中应用四条量词规则
  - 证明需要新参数的规则的可靠性
  - 对一种量词顺序给出证明，用反模型检查另一种顺序
---

## 回到经典相继式 {#scope}

把[第 3 课](module_03_ZH.html#meaning)的经典相继式用于论域非空的一阶逻辑。反驳现在由一个结构和对自由变量的赋值组成，仍要求左真右假。可先复习[一阶语义](../set-theory-logic/module_06_ZH.html#semantics)和[避免捕获的代换](../set-theory-logic/module_06_ZH.html#substitution)。

用 $A(t)$ 表示把 $A(x)$ 中指定变量 $x$ 的自由出现换成项 $t$ 的结果。**新参数** $a$ 在这里是一个没有出现在规则整个结论中的新变量，背景也算在内。构造证明时为各个新参数选用不同名字。在前提中把它看作自由变量。

## 哪一侧可以选择？ {#rules}

每一行给出一条从前提到目标的推理规则。本课还允许显式使用左右弱化和收缩。与[第 5 课](module_05_ZH.html#admissible)的反驳论证相同，两者都保持一阶有效性。

| 目标 | 前提 | 要求 |
| --- | --- | --- |
| $\Gamma,\forall x\,A(x)\Rightarrow\Delta$ | $\Gamma,A(t)\Rightarrow\Delta$ | 任意项 $t$ |
| $\Gamma\Rightarrow\Delta,\exists x\,A(x)$ | $\Gamma\Rightarrow\Delta,A(t)$ | 任意项 $t$ |
| $\Gamma\Rightarrow\Delta,\forall x\,A(x)$ | $\Gamma\Rightarrow\Delta,A(a)$ | 新参数 $a$ |
| $\Gamma,\exists x\,A(x)\Rightarrow\Delta$ | $\Gamma,A(a)\Rightarrow\Delta$ | 新参数 $a$ |

::: theorem 四条规则都保持有效性
如果前提有效，目标也有效。
:::

::: proof
用逆否命题证明。取目标的一个反驳。若 $t$ 中还有未赋值的变量，从非空论域中任选元素给它们赋值。这不改变目标中任何公式的真值。左边为真的全称公式在每个实例上都真，包括 $t$ 的值所给的实例。右边为假的存在公式在每个实例上都假。根据代换引理，这两种情况下同一结构和赋值都反驳所选前提。

右边为假的全称公式有一个论域元素 $d$ 使 $A$ 失败。只把 $a$ 的值改为 $d$，背景保持不变而 $A(a)$ 为假。同理，左边为真的存在公式有一个见证 $d$。把它赋给 $a$ 使 $A(a)$ 为真而不干扰其他条件。这里要求参数 $a$ 不在结论中出现，正是为了保证改变它的取值不会影响其他公式的真假。
:::

若没有新参数限制，就可能从初始相继式 $P(a)\Rightarrow P(a)$ 得到 $P(a)\Rightarrow\forall x\,P(x)$。在二元素论域中，若 $P$ 只在 $a$ 所取的值上为真，结论就失败了。可靠性证明所需的赋值改变恰好会破坏左边的条件。

## 统一见证可以提供逐个见证 {#witness}

逆向证明下式。

$$
\exists y\,\forall x\,R(x,y)
\Rightarrow\forall x\,\exists y\,R(x,y).
$$

1. 对左边的存在量词使用新参数 $a$，得到 $\forall x\,R(x,a)\Rightarrow\forall x\,\exists y\,R(x,y)$。
2. 对右边的全称量词使用新参数 $b$，得到 $\forall x\,R(x,a)\Rightarrow\exists y\,R(b,y)$。
3. 用 $b$ 实例化左边的全称公式，再为右边的存在公式选 $a$。得到初始相继式 $R(b,a)\Rightarrow R(b,a)$。

::: compute 反转箭头
枚举二元素论域上的所有二元关系。要反驳逆命题，需要每行都至少有一个真值为真的项，同时没有任何一列全真。在能容纳两个不同元素的最小论域上就能出现这种关系。
```python
from itertools import product

D = range(2)
different = []
for bits in product([0,1], repeat=4):
    R = {(x,y) for x in D for y in D if bits[2*x+y]}
    individual = all(any((x,y) in R for y in D) for x in D)
    uniform = any(all((x,y) in R for x in D) for y in D)
    assert not uniform or individual
    if individual and not uniform:
        different.append(sorted(R))
print(len(different))
for relation in different:
    print(relation)
```
```output
2
[(0, 1), (1, 0)]
[(0, 0), (1, 1)]
```
:::

## 为什么不能直接沿用有限命题搜索？ {#limits}

若语言中有常元 $c$ 和一元函数 $f$，一个左全称公式就可以用 $c,f(c),f(f(c)),\ldots$ 实例化。即使目标有效，也可能需要多次使用同一个全称公式。逆向收缩允许复制，会增大权重。第 4 课的有限分支与严格递减论证不再适用于允许任意选择代入项、任意重复实例化的情形。仅凭这一观察不能证明不可判定性。

## 练习 {#exercises}

:::: exercise 计算反模型数目 {#ex-7-1} ★
不作枚举，证明实验中的计数。
::: solution
两行的支持集非空且不交，因为交集会给出共同的列。在二元集合中它们只能是两个不同的单元素集。第一行可任选其中一个，共两种。
```check
from itertools import product
same(sum(bool(a or b) and bool(c or d) and not (a and c or b and d) for a,b,c,d in product([0,1],repeat=4)),2)
```
:::
::::

:::: exercise 遗漏的限制 {#ex-7-2} ★★
为何不能从初始前提 $P(a)\Rightarrow P(a)$ 推出 $\exists x\,P(x)\Rightarrow P(a)$？
::: solution nocheck
所谓新参数在结论右边已有出现。令二元素论域中只有另一个元素满足 $P$。存在公式为真而 $P(a)$ 为假。
:::
::::

:::: exercise 同一规律用两次 {#ex-7-3} ★★★
推导 $P(c),\forall x\,(P(x)\to P(f(x)))\Rightarrow P(f(f(c)))$。
::: solution nocheck
逆向使用收缩，分别用 $c$ 和 $f(c)$ 实例化两份全称公式。记 $A=P(c),B=P(f(c)),C=P(f(f(c)))$。在 $A,A\to B,B\to C\Rightarrow C$ 中拆开左边的 $B\to C$。左边含有 $C$ 的分支是初始相继式。另一分支为 $A,A\to B\Rightarrow C,B$，再拆开 $A\to B$ 分别得到两边共有 $A$ 和共有 $B$ 的初始相继式。
:::
::::

## 自测 {#quiz}

```quiz
? 哪里需要新参数？
- [x] 在右边引入全称量词。
- [ ] 在右边引入存在量词。
- [ ] 在左边实例化全称量词。
> 为假的全称公式可能在任意一个论域元素处出现反例。

? 为什么左边的全称公式可以用项来实例化？
- [ ] 每个项都是新参数。
- [ ] 每个元素必须有常元名字。
- [x] 全称公式为真意味着在项的取值处为真。
> 论证只用到所选项的值。

? 二元素论域上的恒等关系说明什么？
- [ ] 量词总可以交换。
- [x] 逐个见证不一定给出统一见证。
- [ ] 存在命题永远不会真。
> 每行都含自己的对角项，却没有共同的列。
```
