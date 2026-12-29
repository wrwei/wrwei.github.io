---
title: 多项式时间归约与蕴含方向
lead: 把一组子句转换成一张图，让选择相容顶点与满足全部子句等价。
part: 2
minutes: 60
needs: 布尔公式、图与多项式时间验证
goals:
  - 写出多对一归约的双向条件
  - 在满足赋值与独立集之间双向转换
  - 分析复合构造的长度和耗时
---

## 哪个求解器能帮上忙？ {#arrow}

若存在全定义的多项式时间函数 $f$，使 $x\in A\iff f(x)\in B$，就写作 $A\le_p B$。先转换输入再原样使用 B 的判定结果，就能用 B 的判定器解决 A。若转换耗时 $p(N)$，在顺序模型中至多写出 $p(N)$ 个符号。若 B 的求解器有非递减多项式上界 $q$，总代价至多为 $p(N)+q(p(N))$，仍然是多项式。

若 NP 中每个语言都能这样归约到 B，就称 B 是 **NP 困难**的。若 B 还属于 NP，就称它是 **NP 完全**的。要把困难性从 A 传到 B，应将 A 归约到 B。B 属于 NP 仍须另证。

## 每次出现都建一个顶点 {#clauses}

文字是布尔变量或其否定。子句是若干文字的析取。这里的 **3-SAT** 问题要求判定由若干子句合取而成的公式能否被满足，每个子句含一至三个文字。无向图的**独立集**不含任何相邻顶点对。图上的判定问题问是否存在大小至少为 $k$ 的独立集。

对 $m$ 个子句，为每次文字出现各建一个顶点，同一子句内两两连边，不同子句之间为互补文字连边。令 $k=m$。有满足赋值就能从每个子句选一个真文字，它们不可能互补，所以得到独立集。反过来，同一子句内的顶点两两相邻，所以独立集从每个子句至多选一个顶点。大小至少为 $m$ 的独立集便必然从每个子句恰选一个顶点。令选中的文字都为真。由于互补文字的顶点相邻，二者不会同时入选，因此赋值不会冲突。其余变量任意赋值。

::: compute 分别穷举赋值与独立集，比较两个判定结果
```python
from itertools import combinations, product
def translate(clauses):
    v = [(i,x) for i,c in enumerate(clauses) for x in c]
    e = {(a,b) for a,b in combinations(range(len(v)),2)
         if v[a][0] == v[b][0] or v[a][1] == -v[b][1]}
    return v,e
def satisfiable(clauses):
    variables = sorted({abs(x) for c in clauses for x in c})
    for values in product([False, True], repeat=len(variables)):
        bits = dict(zip(variables, values))
        if all(any(bits[abs(x)] == (x > 0) for x in c) for c in clauses):
            return True
    return False
for clauses in [[[1,2],[-1,2],[-2,1]], [[1],[-1]]]:
    v,e = translate(clauses)
    choice = next((s for s in combinations(range(len(v)),len(clauses))
                   if not e.intersection(combinations(s,2))), None)
    print(v, len(e), choice)
    assert satisfiable(clauses) == (choice is not None)
```
```output
[(0, 1), (0, 2), (1, -1), (1, 2), (2, -2), (2, 1)] 7 (0, 3, 5)
[(0, 1), (1, -1)] 1 None
```
:::

正整数编码变量，负整数编码对应的否定。第一个公式中依次选第一、第二、第二个文字，得到 $x_1,x_2,x_1$。令这两个变量都为真即可满足三个子句。顶点用列表下标标识，即使同一文字在同一子句中出现多次，各次出现也对应不同的顶点。第二个公式的两个单文字子句都只能选唯一的顶点，而这两个顶点冲突。

## 计算输出规模 {#finish}

顶点至多有 $3m$ 个。即使计入变量名的位数，检查所有顶点对也只需多项式时间。格式错误的源输入可以映射到阈值为 1 的空图。验证独立集时检查列表长度、顶点身份、互异性以及选中顶点间没有边。因此该图问题属于 NP。下一课将补上完全性所需的另一项前提，即 3-SAT 的困难性。

## 练习 {#exercises}

:::: exercise 顶点对数量 {#ex-3-1} ★
四个子句各含三个文字时，可能检查多少个无序顶点对？
::: solution
共有 12 个顶点，各有 11 个其他顶点，每对算了两次，因此是 66。
```check
same(12*11//2,66)
```
:::
::::

:::: exercise 漏掉一种边 {#ex-3-2} ★★
若省略所有跨子句的边，会发生什么？
::: solution nocheck
不可满足公式 $(x)\land(\neg x)$ 映射为两个孤立顶点和阈值 2。图的答案是肯定的，因此反向蕴含失败。
:::
::::

:::: exercise 顶点覆盖 {#ex-3-3} ★★★
顶点覆盖是一个顶点集合，每条边至少有一个端点属于该集合。对 $0\le k\le n$，把独立集问题归约为是否存在不超过给定大小的顶点覆盖。
::: solution nocheck
图保持不变，大小上限为 $n-k$。一个顶点集不含任何边的两个端点，当且仅当每条边至少有一个端点在集合外。取补集就得到两个方向，同时不等号反向。若下限超过 $n$ 或源串格式有误，就输出固定的否定实例，例如一张只有一条边的图，覆盖预算为零。
:::
::::

## 自测 {#quiz}

```quiz
? 若 $A\le_p B$ 且 B 属于 P，能推出什么？
- [ ] B 为空。
- [ ] A 有限。
- [x] A 属于 P。
> 先转换，再运行 B 的求解器。

? 为何给同一子句内的顶点连边？
- [ ] 禁止所有文字
- [x] 至多允许选择一个
- [ ] 合并变量
> 相邻顶点不能同属于独立集。

? 已有 NP 困难性后，NP 完全性还需要什么？
- [x] 属于 NP
- [ ] 贪心算法
- [ ] 唯一证据
> 仅凭困难性无法得到简短的验证证书。
```
