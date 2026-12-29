---
title: 先让哪门课挑时间？
part: 2
minutes: 55
needs: 模块 3 的前向检查与回溯
lead: 另一间教室新增了压印演示。让最忙的老师先挑时间听起来很合理。再试两种找出首份可行课表的方法，比较各自的开销。
goals:
  - 按剩余值域大小和度数选择变量
  - 按立即删掉的候选值数量排序
  - 分别统计搜索和排序的开销
---

## 只画真正的冲突 {#graph}

保留[周六共用一间教室的演示](module_03_ZH.html#trial) A、B 和 C。压印演示 D 在旁边的教室举行，与 C 共用一位老师。D 可以与 A 或 B 同时进行。每场仍占一个时段。必须错开的两个字母之间连一条边，得到 AB、AC、BC 和 CD 四条边。这张**约束图**还告诉我们每次决定后需要对哪些值域做前向检查。

| 课程 | 初始值域 | 根节点处未赋值的邻居 |
| --- | --- | --- |
| A | $\{1,2\}$ | B, C |
| B | $\{1,2\}$ | A, C |
| C | $\{1,2,3\}$ | A, B, D |
| D | $\{1,2,3\}$ | C |

## 先选变量，再选值 {#order}

**最少剩余值**启发式（MRV）先选当前选项最少的未赋值变量，让容易失败的决定尽早暴露问题。若有并列，先选未赋值邻居最多的，再按字母顺序选。最初 A 与 B 并列，选 A。令 $A=1$ 后，B 只剩一个选项，C 剩两个，D 剩三个。每到一个节点都重新排序。

**最少限制值**启发式（LCV）给所选变量的候选值排序。这里统计前向检查会立即从邻居处删掉多少个值。若先选 C，选时段 1 会从 A、B、D 各删一个，选时段 2 也一样。选时段 3 只从 D 删一个，因此先试 3。同分时取较小的时段编号。这一评分忽略了邻居之间的冲突。

## 比较何时找到第一个解 {#compare}

固定约束、前向检查和停止条件，每次只改变一种排序策略。每试一个值计一次**尝试**，包括立即失败的情况。每为一个候选值计算 LCV 分数计一次**评分**。两类操作不同，应分开报告。

::: compute 在同一组值域上比较四种策略
```python
initial = {'C': {1, 2, 3}, 'A': {1, 2}, 'B': {1, 2}, 'D': {1, 2, 3}}
near = {'A': 'BC', 'B': 'AC', 'C': 'ABD', 'D': 'C'}

def first(mrv, lcv):
    attempts = scores = 0

    def visit(dom):
        nonlocal attempts, scores
        if not dom:
            return {}
        def priority(x):
            degree = sum(y in dom for y in near[x])
            return len(dom[x]), -degree, x

        x = min(dom, key=priority) if mrv else next(iter(dom))
        values = sorted(dom[x])
        if lcv:
            scores += len(values)
            values.sort(key=lambda v: sum(v in dom[y] for y in near[x] if y in dom))
        for v in values:
            attempts += 1
            child = {y: options - {v} if y in near[x] else options
                     for y, options in dom.items() if y != x}
            if all(child.values()):
                result = visit(child)
                if result is not None:
                    return {x: v, **result}
        return None

    answer = visit(initial)
    assert all(answer[x] in initial[x] for x in initial)
    assert all(answer[x] != answer[y] for x in near for y in near[x])
    return attempts, scores, tuple(answer[x] for x in 'ABCD')

for mrv in (False, True):
    for lcv in (False, True):
        print(mrv, lcv, first(mrv, lcv))
```
```output
False False (8, 0, (1, 2, 3, 1))
False True (4, 8, (1, 2, 3, 1))
True False (4, 0, (1, 2, 3, 1))
True True (4, 6, (1, 2, 3, 1))
```
固定顺序为 C、A、B、D。C 的头两个选择各消耗一次 C 尝试和一次失败的 A 尝试。给值排序可以省掉这四次尝试。MRV 则从 A 开始，不用给值评分就只需四次尝试。已经使用 MRV 时，再评分也不能进一步减少本例的尝试次数。代码从不原地修改集合，因此各策略可以安全地共享未变的集合。
:::

## 保留其他分支 {#limits}

排序改变最先访问的叶节点。只因评分不佳就丢弃一个值，可能漏掉解。如果任务变成列出**全部**解，在变量顺序和过滤规则固定时，单纯调整值的先后仍要遍历相同的分支，只是次序不同。这时需要另外说明评分开销有什么收益。两种启发式的背景可参考[伯克利 CS 188 的排序讲义](https://inst.eecs.berkeley.edu/~cs188/textbook/csp/ordering.html)。

## 练习 {#exercises}

:::: exercise 重新计算分数 {#ex-4-1} ★
把 D 限制为 $\{1,2\}$。在根节点，C 选时段 1、2、3 的 LCV 分数分别是多少？
::: solution
三个邻居都有 1 和 2，谁都没有 3。分数依次为 3、3、0，C 仍优先选 3。
```check
same([sum(v in row for row in [(1,2)]*3) for v in (1,2,3)],[3,3,0])
```
:::
::::

:::: exercise 打破新的平局 {#ex-4-2} ★★
让 A 和 B 也都能选三个时段。按这里的平局规则，MRV 会先选哪个变量？
::: solution
现在每个值域的大小都是三。C 的度为三，高于度为二的 A、B 和度为一的 D。因此选 C。
```check
same([len(row) for row in ('BC','AC','ABD','C')],[2,2,3,1])
```
:::
::::

:::: exercise 列出所有课表 {#ex-4-3} ★★★
按原来的四个值域，预测有多少个不同的解。能用某个 LCV 分数证明这个数吗？
::: solution
A 和 B 要分用 1、2，顺序有两种。C 只能选 3，D 可选 1 或 2。共有 $2\times1\times2=4$ 种。仅凭立即删值的数量无法得出联合补全的数量。
```check
same(sum(i!=j and k not in (i,j,h) for i in (1,2) for j in (1,2) for k in (1,2,3) for h in (1,2,3)),4)
```
:::
::::

## 自测 {#quiz}

```quiz
? MRV 对什么排序？
- [ ] 按代价排列完整解
- [x] 未赋值变量
- [ ] 只给 C 的备选值排序
> 它比较当前各个值域的大小。

? 若从 C 开始，LCV 会先试哪个时段？
- [x] 3
- [ ] 2
- [ ] 1
> C 选 3 时，只有 D 会少一个选项。

? 尝试次数更少足以证明求解器更快吗？
- [ ] 能，每次决定耗时相同。
- [ ] 能，评分不耗时。
- [x] 不能，排序本身也有开销。
> 完整比较还应考虑过滤、排序等工作。
```
