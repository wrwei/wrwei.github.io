---
title: 树长到多大应该停止？
part: 2
minutes: 60
needs: 树桩收益、递归与元组
lead: 更大的树能复现所有观测耗时。第二批任务揭示哪些细节值得学习。
goals:
  - 用递归划分构造树
  - 区分深度上限和叶节点最小样本数
  - 在独立批次上识别过拟合
---

## 在局部重复提问 {#repeat}

第一次在 3.5 处划分后，小任务耗时为 6、8、7。共同预测 7 时误差平方和为两平方分钟。若在第一项后切分，预测为 6 和 7.5，只剩 0.5 平方分钟。在第二项后切分仍为二。选择第一种切法，再考虑对子节点划分。这种**贪心**搜索只看当前节点的即时改善，可能错过后续更好的提问序列。

从根开始按边数计算深度。深度为零只能给一种预测，深度为一至多有两个叶节点。若叶节点至少要有两个样本，即便还可增加深度，三个任务也无法再分。若没有合规划分能严格降低代价，也停止生长。

## 预测第二批任务 {#compare}

用按张数排序的原始任务拟合。另取一个验证批次，每种张数各有一个新文件，耗时为 7、7、7、15、15、15。特意选择简单数值，以便单独观察追随组内波动的代价。这里只使用张数。

::: compute 生长、沿树预测并比较四种上限
```python
from statistics import mean

def loss(rows):
    m = mean(y for x,y in rows)
    return sum((y-m)**2 for x,y in rows)

def grow(rows, depth, minimum=1):
    best, cut = loss(rows), None
    if depth:
        for i in range(minimum, len(rows)-minimum+1):
            if rows[i-1][0] == rows[i][0]:
                continue
            cost = loss(rows[:i]) + loss(rows[i:])
            if cost < best:
                best, cut = cost, i
    if cut is None:
        return mean(y for x,y in rows)
    t = (rows[cut-1][0] + rows[cut][0])/2
    return (t, grow(rows[:cut], depth-1, minimum),
            grow(rows[cut:], depth-1, minimum))

def predict(node, x):
    while isinstance(node, tuple):
        t, left, right = node
        node = left if x <= t else right
    return node

train = list(enumerate([6,8,7,15,14,16], 1))
valid = list(enumerate([7,7,7,15,15,15], 1))
for d in range(4):
    tree = grow(train, d)
    print(d, tree)
    print([sum((predict(tree,x)-y)**2 for x,y in batch)
           for batch in (train, valid)])
assert grow(train, 3, 2) == grow(train, 1)
```
```output
0 11
[100, 96]
1 (3.5, 7, 15)
[4, 0]
2 (3.5, (1.5, 6, 7.5), (5.5, 14.5, 16))
[1.0, 3.0]
3 (3.5, (1.5, 6, (2.5, 8, 7)), (5.5, (4.5, 15, 14), 16))
[0, 4]
```
元组依次存储阈值、左子节点和右子节点。叶节点是数值。每行两个代价依次为训练与验证误差平方和。深度三记住了全部六个训练值。深度一在验证集上获胜。两个批次大小相同，比较总和与比较均值的排序一致。
:::

## 什么会改变选择？ {#interpret}

本例训练损失继续下降而验证损失上升，是**过拟合**的证据。若重复运行恰好复现第一批耗时，最深的候选树就会胜出。要记录第二批的采集方式。它一旦用于选择，就无法再独立测试选出的深度。应另留一批后续任务。

## 练习 {#exercises}

:::: exercise 跟踪分支 {#ex-4-1} ★
深度为二时预测两张纸的耗时。
::: solution
在 3.5 处向左，在 1.5 处向右。余下耗时为 8 和 7，返回 7.5。
```check
same((8+7)/2,7.5)
```
:::
::::

:::: exercise 重建验证损失 {#ex-4-2} ★★
为什么深度二的验证误差平方和为三平方分钟？
::: solution
预测为 6、7.5、7.5、14.5、14.5、16。两个误差的绝对值为一，四个为二分之一。
```check
same(2+4*0.5**2,3)
```
:::
::::

:::: exercise 贪心搜索的盲点 {#ex-4-3} ★★★
两个二元设计特征的四种组合各出现一次。两特征不同时耗时 12，相同时为 8。说明要求严格改善为何使双特征树过早停止。
::: solution
根节点预测 10。无论先问哪一个特征，每个子节点都有一个 8 和一个 12，总误差平方和仍为 16。再问另一个特征便能分开每对样本，使损失为零。这里允许零收益的划分会有帮助，但也增加了拟合噪声的机会。
```check
same(4*(12-10)**2,16)
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪项设置强制输出常数？
- [ ] 叶节点最少一个样本
- [x] 深度零
- [ ] 六个不同输入
> 第一个问题也需要通往子节点的边。

? 为何跳过张数相同的相邻位置？
- [ ] 它们表示相同任务
- [ ] 它们会使递归失效
- [x] 阈值无法分开它们
> 训练分组在预测时必须可以复现。

? 本例依据什么选择深度？
- [x] 验证批次的误差
- [ ] 仅看最低训练误差
- [ ] 打印数字的位数
> 应将后续测试与该选择分开。
```
