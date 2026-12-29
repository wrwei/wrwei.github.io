---
title: 集合、集合族与构造
part: 1
minutes: 55
needs: 基本逻辑与直接证明
lead: 三个小组各自提交一份可用教室清单。哪些教室至少有一组能用？哪些教室每组都能用？当小组名单为空时，这两个问题的区别尤其明显。
goals:
  - 区分属于与包含，证明集合相等
  - 通过分离、配对、并集和幂集构造集合
  - 用量词分析带指标的集合族，包括空族
---

## 什么决定一个集合？ {#membership}

设可用的教室组成 $U=\{1,2,3,4\}$。清单 $1,2,2$ 和 $2,1$ 都表示集合 $\{1,2\}$。集合只记录哪些元素属于它，次序与重复次数都被忽略。**外延公理**断言，元素完全相同的集合相等。

若每个 $x\in A$ 也属于 $B$，则写作 $A\subseteq B$。分别证明两个方向的包含关系来证明 $A=B$，就是在应用外延公理。成员关系 $A\in B$ 表示 $A$ 本身是 $B$ 的一个元素。若 $B=\{\varnothing,\{1\}\}$，则 $\{1\}\in B$，但 $\{1\}\nsubseteq B$，因为 $1\notin B$。空集是任何集合的子集，因为找不到违反包含关系的元素。

## 哪些集合可以构造？ {#construction}

我们采用经典集合论，假定存在自然数集 $\mathbb N=\{0,1,2,\ldots\}$ ，并采用通常的集合论公理。以下是后面要用到的四种存在性假设，它们的出发点各不相同。

- **配对**允许我们由集合 $a,b$ 构造集合 $\{a,b\}$。令 $a=b$ 即得单元素集。
- **并集**给出 $\bigcup F$，其元素至少属于 $F$ 中的一个集合。
- **幂集**给出 $\mathcal P(A)$，即 $A$ 的所有子集组成的集合。
- **分离**允许从集合 $A$ 中用一个可带参数的公式 $P$ 筛出 $\{x\in A:P(x)\}$。

分离为何要从 $A$ 开始？假如任意条件都能不加限制地定义集合，令 $R$ 由所有满足 $x\notin x$ 的集合 $x$ 组成。代入 $R$ 就会得出 $R\in R$ 当且仅当 $R\notin R$。现在改用 $R_A=\{x\in A:x\notin x\}$。若 $R_A\in A$，就得到相同的矛盾。因此 $R_A\notin A$。这证明了没有集合能包含一切集合作为元素。

::: example 给有序对编码
编码 $(a,b)=\{\{a\},\{a,b\}\}$ 仅需配对。其元素的交集是 $\{a\}$，并集是 $\{a,b\}$。由交集先恢复 $a$。若并集只有一个元素，则 $b=a$，否则 $b$ 就是剩下的唯一元素。这就证明两个编码相等当且仅当相应的两个坐标都相等。

若 $a\in A$ 且 $b\in B$，编码的每个元素都是 $A\cup B$ 的子集。因此 $(a,b)\in\mathcal P(\mathcal P(A\cup B))$。在这个集合上使用分离，只保留这样的编码，就构造出笛卡尔积 $A\times B$。
```check
def code_pair(i,j):
    return frozenset([frozenset([i]),frozenset([i,j])])
same(len({code_pair(i,j) for i in range(3) for j in range(3)}),9)
same(len(code_pair(1,1)),1)
```
:::

## 用指标组织集合族 {#families}

设 $A_i\subseteq U$ 是小组 $i$ 可用的教室组成的集合，$i\in I$。即使两个小组提交相同的清单，它们的指标仍然不同。对 $x\in U$ 有

$$
\begin{aligned}
x\in\bigcup_{i\in I}A_i &\iff \exists i\in I,\ x\in A_i,\\
x\in\bigcap_{i\in I}A_i &\iff \forall i\in I,\ x\in A_i.
\end{aligned}
$$

对清单 $\{1,2\},\{2,3\},\{2,4\}$，并集是 $U$，交集是 $\{2\}$。若没有小组，则没有教室能为存在条件找到见证。每间教室都通过全称检验，因为没有小组会拒绝它。于是空族的并集为 $\varnothing$，**相对于 $U$** 的空族交集为 $U$。

::: theorem 集合族并集的补集
对任意由 $U$ 的子集组成的集合族，包括空族，都有

$$
U\setminus\bigcup_{i\in I}A_i
=\bigcap_{i\in I}(U\setminus A_i).
$$
:::

::: proof
元素 $x\in U$ 在左边，当且仅当不存在 $i\in I$ 使 $x\in A_i$，也就是对每个 $i\in I$ 都有 $x\notin A_i$，这正是右边的条件。两边都是 $U$ 的子集，由外延公理可得等式。
:::

::: compute 改变小组名单
运行前先预测两个检验对空输入的结果。为什么最后一种情况与空族不同？
```python
rooms = range(1, 5)
for lists in [[{1, 2}, {2, 3}, {2, 4}], [], [set()]]:
    some = [x for x in rooms if any(x in s for s in lists)]
    every = [x for x in rooms if all(x in s for s in lists)]
    print(some, every)
```
```output
[1, 2, 3, 4] [2]
[] [1, 2, 3, 4]
[] []
```
有一个小组报告没有可用教室，就会排除所有教室。空族中没有这样的小组。
:::

## 练习 {#exercises}

:::: exercise 子集还是元素？ {#ex-1-1} ★
对 $A=\{\varnothing,\{\varnothing\}\}$ 列出 $\mathcal P(A)$，判断 $A\in A$ 与 $A\in\mathcal P(A)$ 是否成立。
::: solution
四个子集是 $\varnothing$、$\{\varnothing\}$、$\{\{\varnothing\}\}$ 和 $A$。$A$ 的两个元素分别含有零个和一个元素，所以 $A\notin A$。因 $A\subseteq A$，有 $A\in\mathcal P(A)$。
```check
empty=frozenset()
unit=frozenset([empty])
base=frozenset([empty,unit])
same(len({empty,unit,frozenset([unit]),base}),4)
same(int(base in base),0)
```
:::
::::

:::: exercise 二元素集中的有序对 {#ex-1-2} ★★
对不同的 $a,b$，把 $(a,a)$、$(a,b)$ 和 $(b,a)$ 写成集合。用并集和交集来区分它们。
::: solution nocheck
编码依次为 $\{\{a\}\}$、$\{\{a\},\{a,b\}\}$ 和 $\{\{b\},\{a,b\}\}$。第一个的并集是 $\{a\}$，后两个的并集都是 $\{a,b\}$。后两个的交集分别为 $\{a\}$ 和 $\{b\}$，彼此不同。
:::
::::

:::: exercise 每组清单中的共同元素 {#ex-1-3} ★★★
对 $U$ 的子集证明 $B\cup\bigcap_i A_i=\bigcap_i(B\cup A_i)$，包括空族。
::: solution nocheck
若 $x\in B$，两边都含 $x$。若 $x\in U\setminus B$，两边的条件都是对每个 $i$ 有 $x\in A_i$。两种情况穷尽 $U$。指标为空时根据相同的检验，两边都等于 $U$。
:::
::::

## 自测 {#quiz}

```quiz

? 哪个集合恰好有一个元素？
- [ ] $\varnothing$
- [x] $\{\varnothing\}$
- [ ] $\{\varnothing,\{\varnothing\}\}$
> 把空集放进一层花括号，得到单元素集。

? 使用本课编码，哪个集合一定包含 $A\times B$ 中的所有有序对？
- [x] $\mathcal P(\mathcal P(A\cup B))$
- [ ] 对任意 $A,B$ 都是 $A\cap B$
- [ ] 对任意 $A,B$ 都是 $A\cup B$
> 每个有序对都是由并集的子集组成的集合。

? 相对于 $U$，空族的交集是什么？
- [ ] 对所有 $U$ 都是 $\varnothing$
- [ ] $\{U\}$
- [x] $U$
> 指定全集内每个元素都满足空族提出的全部要求。
```
