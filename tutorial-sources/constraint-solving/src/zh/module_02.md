---
title: 一个时段何时会失去最后一个支持？
part: 1
minutes: 50
needs: 模块 1 的值域与关系、Python 集合
lead: 装订课之后要办展览。新加的安排排除了浮墨染课的一个时段，尽管浮墨染老师根本不去参展。跟踪这个变化是怎样传过去的。
goals:
  - 从两个方向检验二元约束的支持
  - 传播删值的影响，直至达到不动点
  - 构造局部一致却无解的问题
---

## 逐个寻找支持 {#support}

沿用[周五的规则](module_01_ZH.html#relations)。折页组要在 B 课之后用一个完整时段展示作品，记为 E。A、B、E 的初始值域都是 $\{1,2,3\}$，C 的是 $\{1,2\}$。三条关系为 $A<B$、$B<E$ 和 $A\ne C$。E 与 C 之间没有直接约束。

对有向弧 $X\to Y$，逐一检查每个 $x\in D_X$ 是否有**支持**，也就是能否找到某个 $y\in D_Y$ 使 $(x,y)\in R_{XY}$。每个值都有支持时，这条弧具有一致性。修订弧时，从**弧尾**变量的值域删去没有支持的值。反转弧也要对调关系的两列。对 $B\to A$，输入 $(b,a)$ 时仍然检验 $a<b$。

任何完整解都在每个相邻变量处提供了支持。假设到目前为止所有解都还在，删除一个没有支持的值就不会误删任何解。逐步推下去，整轮计算都能保留所有解。

## 回头检查已经看过的弧 {#queue}

先修订 $A\to B$。删去第三时段，第二时段还有 B 的第三时段作支持。接着修订 $B\to E$，恰好删去了这个支持。把 $A\to B$ 放回待处理队列，就可以删去第二时段。A 被限定为 1 后，C 又失去了 1。这些变化全部来自两两关系，无须试排。

::: compute 记录值域的每次变化
```python
from collections import deque
from operator import lt, gt, ne

domains = {x: {1, 2, 3} for x in 'ABE'}
domains['C'] = {1, 2}
rules = {'AB': lt, 'BE': lt, 'BA': gt, 'EB': gt, 'AC': ne, 'CA': ne}
queue = deque(rules)
while queue:
    arc = queue.popleft()
    x, y = arc
    kept = {i for i in domains[x] if any(rules[arc](i, j) for j in domains[y])}
    if kept == domains[x]:
        continue
    domains[x] = kept
    print(arc, x, sorted(kept))
    if not kept:
        break
    for other in rules:
        if other[1] == x and other not in queue:
            queue.append(other)

assert domains == {'A': {1}, 'B': {2}, 'C': {2}, 'E': {3}}
```
```output
AB A [1, 2]
BE B [1, 2]
BA B [2]
EB E [3]
AB A [1]
CA C [2]
```
开始时，每个约束的两个方向都入队。X 发生变化时，把所有指向 X 且尚未在队列里的弧重新入队。本例连刚处理过的弧的反向弧也放回去，会多检查一次。每次变化至少删去一个值，只有发生变化才追加工作。值域有限，算法必然终止。若出现空值域，就能判定无解。否则队列清空时所有弧都满足一致性，再做修订也不会变化，这就是不动点。
:::

## 没有解的不动点 {#triangle}

另做一次试排。三场演示要在同一间教室错开举行。每场都可选 $\{1,2\}$，三对之间各加一个不等约束。每个 1 都有邻居的 2 作支持，反之亦然。一个值也删不掉。然而把任一场排在 1，另外两场都得排在 2，彼此冲突。从 2 开始也一样。分别找到的支持合起来可能无法共存。

可以对照 [Poole 和 Mackworth 的一致性算法](https://artint.info/3e/html/ArtInt3e.Ch4.S3.html)。他们用一个变量和一条约束来标识一次检查。后面遇到一条规则涉及四门课的情况时，这种更通用的写法就派上用场了。

## 练习 {#exercises}

:::: exercise 反向检查先后关系 {#ex-2-1} ★
若 $D_A=\{2\}$ 且 $D_B=\{1,2,3\}$，修订 $B\to A$ 后 B 能保留什么？
::: solution
给 B 的每个备选值找更小的 A，只有 3 能排在 2 之后。若误找更大的 A，就会错误保留 1。
```check
same({j for j in (1,2,3) if any(i<j for i in (2,))},{3})
```
:::
::::

:::: exercise 展厅提前关闭 {#ex-2-2} ★★
把 E 限制在前两个时段。沿链的两侧分别检查，B 各剩哪些有支持的值？
::: solution
与 A 的关系让 B 保留 $\{2,3\}$，与 E 的关系只让它保留 $\{1\}$。交集为空，其他课怎么安排都无济于事。
```check
same({j for j in (1,2,3) if any(i<j for i in (1,2,3)) and any(j<k for k in (1,2))},set())
```
:::
::::

:::: exercise 拆掉三角形的一条边 {#ex-2-3} ★★★
两时段试排中，取消第二场和第三场之间的约束。出现多少个解？值域有变化吗？
::: solution
第一场任选一个时段，另两场都必须选另一个。解为 $(1,2,2)$ 和 $(2,1,1)$。解的数量变了，各值域里的值依然全部保留。
```check
same([(i,j,k) for i in (1,2) for j in (1,2) for k in (1,2) if i!=j and i!=k],[(1,2,2),(2,1,1)])
```
:::
::::

## 自测 {#quiz}

```quiz
? 修订 $A\to B$ 会改变哪个值域？
- [ ] B
- [ ] E
- [x] A
> 要给 A 的取值寻找支持。

? 为什么可能要重访一条旧弧？
- [ ] 队列会产生新时段。
- [x] 最后一个支持可能消失。
- [ ] 先后约束每使用一次就反向。
> 相邻变量的值域可能因其他约束而缩小。

? 在根节点，哪种现象能证明无解？
- [x] 某个值域为空
- [ ] 某个值域有两个选项
- [ ] 约束图中有环
> 完整赋值需要给每个变量选一个值。
```
