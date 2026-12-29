---
title: 哪些组合会放行？
part: 2
minutes: 55
needs: 集合、逻辑与和或，以及拼图交接过程
lead: 两项检查共同控制清空按钮，同一份预览仍能同时误导两者。建立故障树，找出不可再缩减的充分组合。
goals:
  - 结合运行情境定义顶事件
  - 把门结构转成布尔逻辑
  - 枚举割集并求最小割集
---

## 从不希望发生的结果开始 {#top}

**故障树**从顶事件出发，逆向寻找足以导致它的原因组合。固定一次交接请求，假设当前副本不完整。顶事件 T 是该次请求被错误放行，也就是给定情境中的 H1。后续点按及损失是另一个问题。分析这棵静态树时保持棋盘不变。可参阅[故障树手册](https://s3vi.ndc.nasa.gov/ssri-kb/static/resources/Fault%20Tree%20Handbook_NASA.pdf)。

新版面板同时要求版本检查和方格比较。旧模式可能跳过第一项检查。共享预览也可能同时误导两项检查。建立四个基本事件，每个字母在所有位置都代表同一事件。A、B 表示各局部检查**若在不使用共享预览时执行**会给出的结果。例如，提前发出的回执可能带有当前编号，即使还漏存一块，单查编号也会放行。即便旧模式在本次请求中跳过了这项检查，这个条件仍可成立。因此 A 与 D 可以同时发生。

| 事件 | 固定请求下的含义 |
| --- | --- |
| A | 局部版本检查若执行，会放行不完整的保存结果 |
| B | 局部方格比较若执行，会误报匹配 |
| C | 共享预览会让两项检查都放行 |
| D | 旧模式跳过版本检查 |

## 展开逻辑门 {#gates}

或门只需任一输入成立，与门需要所有输入成立。版本放行为 $A\lor C\lor D$，方格放行为 $B\lor C$。面板要求两者同时成立。将与运算对或运算作分配，利用 $C\land C=C$，再吸收所有同时包含 C 与其他事件的项。

$$T=(A\lor C\lor D)\land(B\lor C)=C\lor(A\land B)\lor(B\land D).$$

**割集**是足以导致 T 的基本事件集合。最小割集没有仍然充分的真子集。即使别处有更小的割集 C，组合 AB 仍是最小割集。这一化简不需要概率假设。

## 用穷举核对 {#enumerate}

::: compute 按大小递增检查全部十六个子集
```python
from itertools import combinations

def top(events):
    return bool(events & set('ACD')) and bool(events & set('BC'))

minimal = []
for size in range(5):
    for members in combinations('ABCD', size):
        events = set(members)
        if top(events) and not any(cut <= events for cut in minimal):
            minimal.append(events)
            print(''.join(members))

assert minimal == [set('C'), set('AB'), set('BD')]
```
```output
C
AB
BD
```
这棵树具有单调性，增加基本事件不会使 T 从真变假。因此，仅激活所列事件就令 T 为真的一行能确定一个充分集。先搜较小集合，就能丢弃已记录割集的所有超集。若规则包含否定事件，则需另行分析。
:::

## 练习 {#exercises}

:::: exercise 单个事件 {#ex-3-1} ★
仅激活 D，哪项检查阻止了 T？
::: solution nocheck
虽跳过版本检查，但 B 和 C 均不成立。方格比较仍拒绝。
:::
::::

:::: exercise 多余事件 {#ex-3-2} ★★
ABC 是最小割集吗？给出两种缩减。
::: solution
它充分，但去掉 A 和 B 后只剩 C，仍充分。也可去掉 C 得 AB。两种缩减都仍导致 T。
```check
same((a | c | k) & (b | c), c | (a & b) | (k & b))
```
:::
::::

:::: exercise 去掉旧路径 {#ex-3-3} ★★★
固定 D 为假，再假设重新设计后完全不使用共享预览，使 C 也不可能发生。逐步推导最小割集，并给出仍有的局限。
::: solution nocheck
移除 D 后最小割集为 C 与 AB，再排除 C 后只剩 AB。结论依赖这些路径确实被消除。该树没有覆盖批准后再次编辑的情形。
:::
::::

## 自测 {#quiz}

```quiz
? 顶事件是什么？
- [ ] 实际错过回合
- [x] 固定请求被错误放行
- [ ] 任何编辑
> 此请求的完整副本已假定不存在。

? 哪个集合是最小割集？
- [ ] AC
- [ ] ABD
- [x] BD
> 移除 B 或 D 中任一个都会使该组合不再充分。

? 模型中有几个不同的共享预览事件？
- [x] 一个
- [ ] 两个
- [ ] 四个
> 两处 C 表示同一事件。
```
