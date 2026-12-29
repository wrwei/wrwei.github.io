---
title: 项目实践：让皮影戏准时开演
part: 3
minutes: 85
needs: 模块 2、5、6 的场地图、动作效果与观测分支
lead: 距开幕还有十三分钟。给操作员一份适用于两种幻灯片位置的计划，重放所有分支，论证为何能保证按时开演。
goals:
  - 明确时间限制及每次选择时可用的信息
  - 用独立的基本动作解释器检验策略
  - 证明最坏情况的界限并检验所用假设
---

## 接受规划任务 {#project}

零时刻，小车在 S，发条松弛，片盘为空，放映机尚未启动。从出发到开演最多有**十三分钟**，恰好用完也算准时，启动的两分钟也要计入。各操作不能重叠。采用[场地图](module_02_ZH.html#map)中的有向行驶时间。在 B 上弦需两分钟。只能在 A 利用[两个抽屉、准确的扫描仪和自动送片器](module_06_ZH.html#belief)装片。唯一未知的是幻灯片所在抽屉的颜色，或红或蓝。不要求预演。

运行代码前，先交出一段公共动作前缀、每种可能报告对应的后续动作和完成时间表。另写一套无须扫描的方案。接着尝试证明没有其他策略能保证更早完成。重放成功能说明方案在建模的情形下可行。下界则须覆盖所有竞争策略。

## 别让计划偷看隐藏信息 {#replay}

解释器知道真实颜色，因而能模拟片盘卡住的情形。计划只能看到报告。本例的计划格式允许在公共前缀末尾扫描一次，也可以不扫描。不扫描时，解释器只能选择键为 `none` 的分支。再次准确扫描无法提供新信息。预演会耗尽唯一一次上弦的能量，之后又无法返回上弦台，所以也省去预演。这些限制保留了本任务的一种最优策略。

::: compute 重放候选策略和三种替代方案
```python
travel = {'SG':11, 'SA':4, 'SB':1, 'BA':1, 'BG':10, 'AG':4}
loading = {'red':1, 'blue':2, 'feeder':4}

def replay(plan, colour, deadline=13):
    prefix, branches = plan
    room, signal = 'S', 'none'
    wound = loaded = live = False
    t = 0
    for phase in range(2):
        steps = prefix if phase == 0 else branches.get(signal)
        if steps is None:
            return 'missing branch', t
        for i,a in enumerate(steps):
            if live:
                return 'after start', t
            if a in travel and room == a[0]:
                room = a[1]
                t += travel[a]
            elif a == 'wind' and room == 'B' and not wound:
                wound = True
                t += 2
            elif (a == 'scan' and room == 'A' and not loaded
                  and phase == 0 and i == len(steps)-1):
                signal = colour
                t += 1
            elif a in loading and room == 'A' and not loaded:
                t += loading[a]
                if a != 'feeder' and a != colour:
                    return 'jam', t
                loaded = True
            elif a == 'start' and room == 'G' and wound and loaded:
                live = True
                t += 2
            else:
                return 'blocked '+a, t
    if not live:
        return 'unfinished', t
    return ('on time' if t <= deadline else 'late'), t

outbound = ('SB','wind','BA')
finish = ('AG','start')
answers = {c:(c,)+finish for c in ('red','blue')}
scan = (outbound+('scan',), answers)
feed = (outbound, {'none':('feeder',)+finish})
guess = (outbound, {'none':('red',)+finish})
partial = (scan[0], {'red':answers['red']})
for p in (scan, feed, guess, partial):
    print([replay(p,c) for c in ('red','blue')])
assert replay((('SB','BA','scan'),answers),'blue') == ('blocked start',9)
assert replay(scan,'blue',12) == ('late',13)
```
```output
[('on time', 12), ('on time', 13)]
[('late', 14), ('late', 14)]
[('on time', 11), ('jam', 5)]
[('on time', 12), ('missing branch', 5)]
```
每行依次列出红、蓝两种情形。前两种策略在两个世界都能完成实际动作，但只有第一种在两个世界都准时。后两种都能通过仅测红色情形的测试。遇到蓝色时，一种在开抽屉后卡住，另一种在扫描后立即没有后续指令。两个断言分别检验故意漏掉上弦和缩短时限的情形。
:::

## 证明时间界限并说明适用条件 {#bound}

每次启动都必须先上弦和装片。有向图决定了必须先到 B 再到 A，之后才能去 G。因此唯一能成功的路线行驶耗时 $1+1+4=6$ 分钟，另需两分钟上弦和两分钟启动。这十分钟在每个世界都不可少。在 A 固定开一个抽屉可能卡住。自动送片耗时四分钟。花一分钟扫描后，在蓝色情形下装片仍至少需两分钟。所以保证完成所需的时间至少为 $10+\min(4,1+2)=13$ 分钟，重放恰好达到了这个下界。

提交策略、逐步标明每次操作结束时刻的轨迹、下界证明和一个失败测试。列出保证成立所依赖的假设。例如，扫描有时不能报告颜色就改变了可能的观测，需要补充分支。只把原来两个测试再跑一遍，无法证明新条件下的保证。

## 练习 {#exercises}

:::: exercise 追踪较慢的分支 {#ex-7-1} ★
记录蓝色情形下扫描策略每一步结束的时刻。何时首次知道颜色？
::: solution
时刻 1 到 B，3 上完弦，4 到 A，5 获知蓝色，7 装好片，11 到 G，13 开演。时刻 5 之前的任何决定都不能依赖蓝色。
```check
same(1+2+1+1+2+4+2,13)
```
:::
::::

:::: exercise 测试程序中的捷径 {#ex-7-2} ★★
同事删除扫描，直接选取 `answers[colour]`，两个测试分别在第 11、12 分钟结束时完成。这为何无效？解释器如何揭示问题？
::: solution nocheck
测试程序泄露了隐藏颜色。到达 A 为止，两种情形下可观察的历史完全相同。把 `(outbound, answers)` 交给解释器。由于未经扫描，它在时刻 4 查找 `none`，却找不到对应分支。若将该分支改为固定开某个抽屉，又会在另一个世界失败。
:::
::::

:::: exercise 看不清的标签 {#ex-7-3} ★★★
现在任一世界都可能扫描出未知，甚至每次重试都如此。最早能保证何时完成？给出原计划的一条失败轨迹和修订方案的下界。
::: solution
时刻 5 收到未知报告时没有后续指令。任意多次未知报告后，两种位置仍都可能。能保证有限步完成的策略沿该历史最终必须自动送片，或一开始就自动送片。十分钟必需操作加四分钟得下界 14。到 A 就自动送片可以达到。若先扫描一次再回退到自动送片，最坏要 15 分钟。
```check
same(10+4,14)
same(10+1+4,15)
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪一项观测允许选择不同的开抽屉动作？
- [ ] 在时刻 4 到达 A
- [x] 准确扫描仪报告了颜色
- [ ] 看到片盘为空
> 这里只有扫描报告能区分两种可能的历史。

? 两个世界都重放成功，最多能说明什么？
- [ ] 策略代价最低
- [ ] 真实标签一定不会被误读
- [x] 策略在给定模型下满足所检验的条件
> 最优性需要另行论证，未建模的结果还要补充测试。

? 为什么可以把十分钟必需操作加到装片下界上？
- [x] 这些操作互不重叠、依次执行且两个世界都必需。
- [ ] 每个操作单独看都有有限时长。
- [ ] 耗时最长的装片分支一定使用自动送片。
> 无论执行哪条装片分支，都必须支付行驶、上弦与启动的时间代价。
```
