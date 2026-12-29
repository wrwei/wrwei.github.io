---
title: 核查实验与修正猜想
part: 1
minutes: 75
needs: 第 1 至 2 课中的普吕弗对应与测量方法
lead: 独立复现小规模情形，再从取整开始产生影响的第一个奇直径入手，尝试推翻一个看似合理的公式。
goals:
  - 比较两个小规模枚举的完整输出
  - 找出猜测的上界不可达的第一个反例
  - 修正猜想并准确限定实验性证据的作用
---

## 让错误显现出来 {#control}

设生成器把同一棵树输出两次，同时漏掉另一棵树。总数仍然可能等于 $n^{n-2}$。如果两棵树的叶子数和直径都相同，数对表也不会显现这个错误。

为了作更强的比较，给每棵带标号树一个统一表示。每对端点内部排序，再将边表排序。以这个元组为键，数对 $(f,d)$ 为值。这样消除了无关的边方向和列举顺序，又保留了标号。两次独立计算的键和每个键对应的值都应相同。

::: compute 分组前逐棵比较
第一种计算重复第 2 课的解码器和距离算法。第二种尝试每个大小合适的边子集，并用矩阵递推计算所有距离。第 $k$ 阶段额外允许顶点 $k$ 作内部顶点。最短路要么不把该顶点用作内部顶点，要么在此分为两段，两段的内部顶点此前都已允许。由此可归纳证明更新规则。最终出现无穷距离说明不连通。
```python
from itertools import product

def decode(n, word):
    degree = [1]*n
    for x in word:
        degree[x] += 1
    edges = []
    for x in word:
        leaf = degree.index(1)
        edges.append((leaf,x))
        degree[leaf] = 0
        degree[x] -= 1
    edges.append(tuple(i for i,d in enumerate(degree) if d == 1))
    return edges

def measure(n, edges):
    adj = [[] for _ in range(n)]
    for x,y in edges:
        adj[x].append(y)
        adj[y].append(x)
    def farthest(s):
        dist = {s: 0}
        queue = [s]
        for u in queue:
            for v in adj[u]:
                if v not in dist:
                    dist[v] = dist[u]+1
                    queue.append(v)
        assert len(dist) == n
        return queue[-1], dist[queue[-1]]
    a, _ = farthest(0)
    _, diameter = farthest(a)
    return sum(len(neighbours) == 1 for neighbours in adj), diameter

from itertools import combinations
from math import inf

def key(edges):
    return tuple(sorted(tuple(sorted(e)) for e in edges))

def matrix_measure(n, edges):
    D = [[0 if i == j else inf for j in range(n)] for i in range(n)]
    for a,b in edges:
        D[a][b] = D[b][a] = 1
    leaves = sum(row.count(1) == 1 for row in D)
    for k in range(n):
        for i in range(n):
            for j in range(n):
                D[i][j] = min(D[i][j], D[i][k] + D[k][j])
    diameter = max(map(max,D))
    return None if diameter == inf else (leaves,diameter)

for n in range(3,7):
    first, second = {}, {}
    for word in product(range(n), repeat=n-2):
        E = decode(n,word)
        assert key(E) not in first
        first[key(E)] = measure(n,E)
    for E in combinations(combinations(range(n),2), n-1):
        stats = matrix_measure(n,E)
        if stats is not None:
            second[key(E)] = stats
    assert first == second
    print(n, len(first), len(set(first.values())))
```
```output
3 3 1
4 16 2
5 125 3
6 1296 4
```
这些检查证实两种方法在指定有限范围内结果相同。它们都沿用了标号与按边数计算距离的约定。即使有两种不同的实现，对题意的共同误解也可能漏过检查。
:::

## 一个看似合理却不够精确的界 {#guess}

假设树由从同一个中心伸出的 $f$ 条等长臂构成，每条长 $h$。则 $d=2h$ 且 $n-1=fh$。由此猜测顶点数的最大值为

$$
U(f,d)=1+\left\lfloor\frac{fd}{2}\right\rfloor.
$$

这个猜想除了给出上界，还断言上界**可以达到**。先看 $d=3$。当 $f=2$ 时猜测是四个顶点，三条边的路可达到。当 $f=3$ 时猜测是五个顶点，臂长 $2,1,1$ 可以实现。当 $f=4$ 时猜测增至七个顶点。[七顶点表](module_02_ZH.html#inverse)中却没有 $(4,3)$。

::: example 将缺失的情形转化为证明 nocheck
取长度为三的最长路径 $a,b,c,e$。外部分支只能接在 $b$ 或 $c$ 上，因为接到端点会得到更长的路径。分支高度至多为一，否则末端到另一端点至少有四步。因此除了 $b,c$ 之外所有顶点都是叶子，得到 $n=f+2$。四个叶子时只可能有六个顶点。在一条边的两端各接两个叶子即可达到六个顶点。
:::

## 保留仍有依据的部分 {#revision}

这个反例否定了最大值等于猜测值的说法，却没有否定 $U$ 是上界。观察三边路径中间的两个顶点，它们给出一条只计算一次的中心边，每个叶子至多再贡献一条边。对 $d=5$，试问一条中心边加上长度至多为二的路径能否给出相似计数。

写成 $d=2h+s$，其中 $s\in\{0,1\}$。修正后的猜想为 $n_{\max}=1+s+fh$。分别写下两个任务。证明一般的树不能超过它，并构造达到猜测最大值的树。进一步还要判断上下界之间每个整数是否都能出现。

## 练习 {#exercises}

:::: exercise 比较了多少棵树？ {#ex-3-1} ★
四次运行共比较多少棵不同的树？
::: solution
总数为 $3+16+125+1296=1440$。只计算成功的情形没有计入还要检验的不连通候选。
```check
same(sum(n**(n-2) for n in range(3,7)),1440)
```
:::
::::

:::: exercise 被忽略的区别 {#ex-3-2} ★★
若把所有端点标号放入一个列表排序后用作键，会有什么问题？
::: solution
这样保留了度数，却丢失了哪些顶点相邻。路径 $0,1,2,3$ 和 $0,2,1,3$ 给出相同的列表，边集却不同。
```check
same(sorted([0,1,1,2,2,3]),sorted([0,2,2,1,1,3]))
```
:::
::::

:::: exercise 一整族分歧 {#ex-3-3} ★★★
对奇数 $d$，$U$ 比修正后的猜想大多少？当 $f\ge2$ 取什么值时两者相等？
::: solution
代入 $d=2h+1$，得 $U=1+fh+\lfloor f/2\rfloor$。减去 $2+fh$ 得 $\lfloor f/2\rfloor-1$，恰在叶子数为二或三时为零。若只测试这两种叶子数，差异就不会暴露。
```check
same([f for f in range(2,100) if f//2==1],[2,3])
```
:::
::::

## 自测 {#quiz}

```quiz
? 排序后的边表键保留了什么？
- [ ] 边生成的顺序。
- [x] 全部带标号的邻接关系。
- [ ] 只有度序列。
> 排序去掉了任意的顺序，但保留每对端点。

? 四个叶子且直径为三时，哪一说法失败？
- [x] 七个顶点可以达到。
- [ ] 六个顶点可以达到。
- [ ] 七是顶点数的一个上界。
> 每棵这样的树都恰有六个顶点。

? 构造出达到所猜最大值的例子之后还缺哪一步？
- [ ] 反复给同一例子重新标号。
- [ ] 改变直径的定义。
- [x] 排除一切更大的值。
> 只给可行例子只能给出最大值的下界。
```
