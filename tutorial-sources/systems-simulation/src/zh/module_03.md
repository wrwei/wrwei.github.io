---
title: 小房间的事件日历
part: 2
minutes: 60
needs: 到达记录以及工作量与人数的区别
lead: 一人正好在另一人离开时赶到。房间只有三个位置。哪一个事件先占用或释放名额？
goals:
  - 安排到达与离开事件
  - 指定同时事件的优先次序
  - 计算在场人数与拒收次数
---

## 描述状态 {#state}

一名检查员按先来先服务的顺序工作。房间内有三个学生名额，**包括**正在接受检查的一人。检查员不占学生名额。遇到满员的学生离开，本次运行不再返回。状态包括正在处理的任务、有序等候队列和未来事件日历。事件之间人数不变。

离开时先释放位置。同一时刻先处理离开，再按学号顺序处理到达。第 5 分钟，2 号与 3 号在场。4 号占用最后一个位置，5 号被拒。第 9 分钟，3 号先离开，6 号才到达。

## 跳到下一个事件 {#calendar}

::: compute 仅在开始服务时安排结束事件
```python
from collections import deque
from heapq import heapify, heappop, heappush

arrivals = [0, 1, 2, 5, 5, 9]
calendar = [(t, 1, j) for j,t in enumerate(arrivals, 1)]
heapify(calendar)
line = deque()
current = None
missed = []
while calendar:
    time, kind, job = heappop(calendar)
    if kind == 0:
        assert job == current
        current = None
    elif len(line) + (current is not None) < 3:
        line.append(job)
    else:
        missed.append(job)
    if current is None and line:
        current = line.popleft()
        heappush(calendar, (time + 3, 0, current))
    print(time, 'out' if kind == 0 else 'in', job, current, list(line))
print('missed', missed)
```
```output
0 in 1 1 []
1 in 2 1 [2]
2 in 3 1 [2, 3]
3 out 1 2 [3]
5 in 4 2 [3, 4]
5 in 5 2 [3, 4]
6 out 2 3 [4]
9 out 3 4 []
9 in 6 4 [6]
12 out 4 6 []
15 out 6 None []
missed [5]
```
堆每次返回最小元组，依次比较时间、事件类型与学号。类型 0 在同时刻优先。输出的到达标签表示一次尝试，需同时检查正在服务的编号与等候队列，判断学生是否进入。最后一次离开后，检查员空闲，队列也为空。
:::

::: widget name=return-room
把房间容量设为二。若每次检查五分钟，谁会占用第 5 分钟腾出的空位？把检查时长增加到六分钟，观察现在有几人未获接待就离开。
:::

## 累计各人数水平的持续时间 {#area}

将每个事件处理后的人数乘以到下一事件的时长。同时事件之间的时长为零。完整运行所得的人分钟应等于所有获接待学生的逗留时间之和，因为每人恰在自己逗留的区间中贡献一人。下一课将用此等式验证实现。

## 练习 {#exercises}

:::: exercise 读取日志 {#ex-3-1} ★
有三个位置时，谁在第 6 分钟开始接受检查？
::: solution nocheck
2 号离开，等候最久的 3 号开始检查，4 号继续排队。
:::
::::

:::: exercise 计算人分钟 {#ex-3-2} ★★
区间 $[0,3)$ 内累计占用多少人分钟？
::: solution
三个一分钟区间分别有 1、2、3 人，合计六人分钟。
```check
same(1+2+3,6)
```
:::
::::

:::: exercise 改变优先次序 {#ex-3-3} ★★★
容量减到二。按原规则谁会被拒？若第 9 分钟先到达后离开呢？
::: solution nocheck
3 号到达时 1、2 号都在场。第 5 分钟，4 号进来与 2 号占满房间，5 号被拒。4 号在第 9 分钟结束，释放位置给 6 号。即使调换优先级，第 9 分钟前也已有一个空位。两种规则都只拒收 3、5 号。要看出差别，可设容量为一，到达时刻为 0 和 3。
:::
::::

## 自测 {#quiz}

```quiz
? 谁占用位置？
- [ ] 仅排队者
- [ ] 仅接受检查者
- [x] 两种人都占用
> 容量按在场学生总人数计算。

? 何时安排离开事件？
- [x] 开始检查时
- [ ] 每次尝试到达时
- [ ] 运行结束时
> 被拒任务不会进入服务。

? 人数对时间积分的单位是什么？
- [ ] 人每分钟
- [x] 人分钟
- [ ] 台相机
> 人数与经过的时间相乘。
```
