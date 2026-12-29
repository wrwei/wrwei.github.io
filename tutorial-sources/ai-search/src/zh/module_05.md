---
title: 用前提条件与效果规划
part: 3
minutes: 60
needs: 集合与模块 4 的准备任务
lead: 操作员在离开拱门前加了一次预演。预演成功，到舞台却无法开演。找出破坏计划的早期动作。
goals:
  - 用明确的前提条件与效果表示动作
  - 搜索由事实集合隐式定义的图
  - 从未满足的目标反向推理
---

## 列出可能变化的事实 {#facts}

使用有限个布尔事实。状态 $s$ 恰好包含所有为真的事实。例如初始集合包含 `atS`、`slack`、`empty` 和 `idle`。应恰有一个位置为真。`wound` 与 `slack` 也应恰有一个为真。这些是动作描述必须保持的**不变式**。单靠集合这种数据结构并不能排除同时有两个位置。

每个动作用前提条件 $P$、添加集 $A$、删除集 $D$ 和代价表示，其中 $A\cap D=\varnothing$。只有 $P\subseteq s$ 时才能执行。效果未涉及的事实保持不变。后继状态为

$$
s'=(s\setminus D)\cup A.
$$

在 A 增加耗时一分钟的预演。预演要求已装片且发条已上紧，会耗尽发条能量，但保留幻灯片。唯一的上弦台在已经经过的 B。能够预演和预演后仍能开演是两件事。

## 根据规则生成后继 {#forward}

::: compute 先规划开演，再增加预演要求
```python
from heapq import heappush, heappop
from itertools import count
from math import inf

actions = {}
def add(name, needs, makes, loses, cost):
    pre = set(needs.split()) | {'idle'}
    plus, minus = set(makes.split()), set(loses.split())
    assert not plus & minus
    actions[name] = (pre, plus, minus, cost)

for move,cost in [('SG',11), ('SA',4), ('SB',1),
                  ('BA',1), ('BG',10), ('AG',4)]:
    add(move, 'at'+move[0], 'at'+move[1], 'at'+move[0], cost)
add('wind', 'atB slack', 'wound', 'slack', 2)
add('load', 'atA empty', 'loaded', 'empty', 1)
add('preview', 'atA loaded wound', 'previewed slack', 'wound', 1)
add('start', 'atG loaded wound', 'live', 'idle', 2)

def plan(goal, ignore_deletes=False):
    initial = frozenset('atS idle slack empty'.split())
    serial = count()
    heap = [(0, next(serial), initial, [])]
    best = {initial:0}
    while heap:
        g, _, state, prefix = heappop(heap)
        if g != best[state]:
            continue
        if goal <= state:
            return g, prefix
        for name,(pre,plus,minus,cost) in actions.items():
            if not pre <= state:
                continue
            child = (state if ignore_deletes else state-minus) | plus
            if g+cost < best.get(child, inf):
                best[child] = g+cost
                heappush(heap, (g+cost, next(serial), child, prefix+[name]))
    return None

print(plan({'live'}))
both = {'live', 'previewed'}
print(plan(both))
print(plan(both, ignore_deletes=True))
```
```output
(11, ['SB', 'wind', 'BA', 'load', 'AG', 'start'])
None
(12, ['SB', 'BA', 'load', 'wind', 'preview', 'AG', 'start'])
```
序号用来打破同代价平局。普通目标的方案达到了[十一分钟的下界](module_04_ZH.html#partition)。真实规则下，联合目标无法实现。忽略删除效果得到一个松弛问题，其中旧位置与发条能量都会保留。把最后的方案当作候选，在纸上按原规则重放。哪一项前提最先失效？
:::

在这个模型中，忽略删除效果会保留每个真实解。从同一组事实出发。每一步松弛状态都包含所有真实事实，所以要求某些事实为真的动作前提仍然满足。两边添加同一组事实，只有真实动作删除事实。由归纳可知包含关系一直成立。若某个动作要求一个事实不成立，保留多余事实就可能阻止这个动作，以上论证便会失效。

## 沿动作反推目标条件 {#regress}

要让一组目标事实 $Q$ 在动作后立即成立，若 $D\cap Q\ne\varnothing$，则排除这个动作。否则前一状态必须满足 $P\cup(Q\setminus A)$。前提条件使动作可以执行，动作未提供的每个目标事实都须事先成立。这一步反推称为**目标回归**。

从 `live` 经 `start` 和 `AG` 依次反推。在 A 需要 `idle`、`atA`、`loaded` 和 `wound`。若在出发前预演，最后一项将被删除，而 A 没有能恢复它的动作。反向规划器无须生成所有早先行程就能排除这段后缀。

## 练习 {#exercises}

:::: exercise 更新状态 {#ex-5-1} ★
在 A 时为真的事实为 `atA idle loaded wound`。预演后哪些事实为真？
::: solution nocheck
删除 `wound`，添加 `previewed` 与 `slack`，保留 `atA idle loaded`。放映机仍装着片，但发条已松。
:::
::::

:::: exercise 找出冲突动作 {#ex-5-2} ★★
重放输出的松弛方案。最先在哪里受阻？把上弦移到离开 B 之前再试。
::: solution nocheck
输出的方案在 A 尝试 `wind`，因为松弛移动保留了 `atB`。把这一步提前后，真实预演又会删除 `wound`。仍可移至 G，但 `start` 受阻。修复第一个冲突便暴露出第二个。
:::
::::

:::: exercise 给拱门增配设备 {#ex-5-3} ★★★
在 A 增加一台耗时三分钟的上弦设备，发条效果与 B 相同。找出同时实现两个目标的最便宜方案并说明依据。
::: solution
经 B 行驶共六分钟。在 B 上弦，在 A 装片、预演并再次上弦，最后到 G 启动。总计 $6+2+1+1+3+2=15$。任何解至少行驶六分钟，且上弦两次。首次至少两分钟，预演后唯一可达的上弦设备需要三分钟。其余三项操作也不可少。
```check
same(6+2+1+1+3+2,15)
```
:::
::::

## 自测 {#quiz}

```quiz
? 移动时为何删除旧位置？
- [ ] 降低动作代价
- [x] 维持唯一当前位置
- [ ] 阻止日后再来
> 否则已离开房间中的动作可能仍能执行。

? 直接执行松弛问题的解有何风险？
- [x] 它可能使用真实动作已删除的事实。
- [ ] 它一定比合法方案贵。
- [ ] 它的目标一定包含更多事实。
> 忽略删除效果会产生不可能的组合。

? 若动作不删除任何所需事实，哪项给出了完整的回归目标？
- [ ] 仅动作的添加集
- [ ] 动作删除的全部事实
- [x] 前提条件及需前一状态提供的目标事实
> 动作必须能执行，其效果与保留的事实共同满足目标。
```
