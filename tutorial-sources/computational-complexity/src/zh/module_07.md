---
title: 项目：有预算限制的测试套件
lead: 选出少量测试覆盖全部列出的需求。报告证据能证明什么，以及什么时候可以排除更小的套件。
part: 3
minutes: 80
needs: 多项式时间归约、集合运算与 Python 组合枚举
goals:
  - 描述覆盖判定问题
  - 通过转换顶点覆盖证明 NP 完全性
  - 将贪心方案与有证据的上下界比较
---

## 区分覆盖与正确性 {#contract}

团队有有限需求集合 $U$，并测得各候选测试覆盖的集合 $S_1,\ldots,S_m\subseteq U$。假设覆盖集合固定且显式列出，预算 $k$ 为非负整数，每项测试代价均为一。**集合覆盖**判定问题问是否存在至多 $k$ 个下标，使其对应集合的并为 $U$。覆盖某条需求只意味着相应测试涉及了这条需求。模型没有保证需求本身正确或软件没有错误。

证书列出互异的合法下标，至多 $\min(k,m)$ 个。计算相应并集，再与显式给出的全集比较。即使二进制预算很大，证书的长度与验证时间也都是多项式级。

## 把图的边变成需求 {#reduction}

给定顶点覆盖实例，为每条边建立一项需求，为每个顶点建立一项测试。每项测试恰好覆盖与对应顶点关联的所有边。预算不变。每个顶点覆盖都给出覆盖全部边的测试，反过来只要一组测试覆盖全部需求，每条边就至少有一个端点属于相应的顶点集。在简单图中，每条边恰好出现在两份清单中。格式错误的输入则映射到一个固定的否定实例，例如只有一条需求、两个测试均能覆盖该需求但预算为零的实例。转换只需多项式时间，说明即使这种受限情形也具有 NP 困难性。结合验证器，一般判定问题是 NP 完全的。

## 先选覆盖最多的测试为何可能失算 {#audit}

将六项需求编号为 1 至 6。测试 A 覆盖 1、2、3、4，B 覆盖 1、2、5，C 覆盖 3、4、6。按新增覆盖最多的准则会先选 A。之后需求 5 和 6 分别迫使选入 B 和 C。若一开始就选 B 和 C，两者已经覆盖全部六项。

::: compute 既检查候选编号，也检查并集
```python
from itertools import combinations
def verify(u,sets,k,ids):
    if not isinstance(ids, (list, tuple)):
        return False
    if len(ids)>k or any(type(i) is not int for i in ids):
        return False
    if len(set(ids))!=len(ids):
        return False
    if any(i<0 or i>=len(sets) for i in ids):
        return False
    return set().union(*(sets[i] for i in ids)) == u
def greedy(u,sets):
    left,ids = u.copy(),[]
    while left:
        gain,i = max(((len(s & left),i) for i,s in enumerate(sets)),
                     default=(0,None))
        if gain == 0:
            return None
        ids.append(i)
        left -= sets[i]
    return ids
def optimum(u,sets):
    for k in range(len(sets)+1):
        for ids in combinations(range(len(sets)),k):
            if verify(u,sets,k,ids):
                return ids
u = set(range(1,7))
tests = [{1,2,3,4},{1,2,5},{3,4,6}]
plan = greedy(u,tests)
exact = optimum(u,tests)
print(plan,exact)
print(verify(u,tests,2,plan),verify(u,tests,2,exact))
assert not verify(u,tests,3,[1,2,2])
assert not verify(u,tests,2,[1.0,2])
assert not verify(u,tests,2,[-2,-1])
assert verify(set(),[],0,[])
assert optimum(set(),[]) == ()
assert optimum(u,tests[:2]) is None
assert not verify(u,tests[:2],2,greedy(u,tests[:2]))
```
```output
[0, 2, 1] (1, 2)
False True
```
:::

下标从零开始。验证器接收由下标组成的列表或元组。搜索返回 `None` 时，验证不通过。若全集为空，空列表或空元组就是有效证书。收益相同时优先选择较大下标，因为 Python 按字典序比较元组。穷举搜索在首次发现可行规模时停止，至多考虑 $2^m$ 个子集，所以只对小实例使用这种对照。

## 用证据说明差距 {#report}

可行套件给出最小规模的上界。为求下界，找出一组需求，其中任意两项都不能被同一测试同时覆盖。每项都需要单独选一项测试。这里 5 和 6 给出下界二。B 和 C 恰好达到二，因此可证明最优。若仅根据预算二时贪心失败就作判定，答案会出错。

提交三个实例，分别展示三种情形，即有一项需求没有任何候选测试能覆盖、贪心方案最优、贪心方案可行但并非最优。对可行实例，分别报告所选下标、验证结果和下界证据。对不可行实例，明确指出一项不在所有候选覆盖集合并集中的需求。测试空输入、内容重复的测试、重复下标和超过候选数的预算。解释为什么在十个候选上测量指数级搜索，不能提供一般的多项式时间保证。

## 练习 {#exercises}

:::: exercise 枚举 {#ex-7-1} ★
若有三个候选测试且大小至多为二的方案均失败，到检查完所有二元素子集为止，共检查了多少个子集？
::: solution
有一个空集、三个单元素集和三个二元素集，共七个。
```check
same(1+3+3,7)
```
:::
::::

:::: exercise 遗漏的需求 {#ex-7-2} ★★
从例子中删除 C。加大预算还能恢复可行性吗？
::: solution nocheck
不能。只有 C 覆盖 6。所有剩余集合的并都缺少它，任何子族都不够。
:::
::::

:::: exercise 不紧的下界 {#ex-7-3} ★★★
给出一个例子，使两两不相容需求给出的最好下界为一，但最优值为二。
::: solution nocheck
取 $U=\{1,2,3\}$，以三个二元素子集为测试。任意一对都能共同出现，故证据只能含一条需求。一个测试会漏掉一项，任意两个测试却覆盖全部三项。
:::
::::

## 自测 {#quiz}

```quiz
? 哪个方向能证明所需的困难性？
- [ ] 集合覆盖到顶点覆盖
- [ ] 集合覆盖到自身
- [x] 顶点覆盖到集合覆盖
> 目标问题的求解器于是能判定已知困难的源问题。

? 通过验证的四项测试套件能证明什么？
- [x] 上界为四
- [ ] 下界为四
- [ ] 最优性
> 仍可能存在更小的可行套件。

? 贪心循环何时可断定无论预算多少都不可行？
- [ ] 第一次平局后
- [x] 尚有未覆盖需求且没有测试能增加覆盖时
- [ ] 一旦超出预算
> 此时全部测试合在一起也会漏掉需求。
```
