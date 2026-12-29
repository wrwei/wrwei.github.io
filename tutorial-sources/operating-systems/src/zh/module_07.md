---
title: 项目：当调度器遇到缺页
part: 3
minutes: 75
needs: 模块 1 至 5 和 Python 队列
lead: 一个作业正在等待页面，另一个作业有工作可做。构造模拟器，分清被重叠隐藏的设备时间、空闲时间与唤醒后的延迟。
goals:
  - 规定同时发生的唤醒和时间片到期事件的次序
  - 根据单个作业与全局时间账目验证调度器
  - 改变缺页延迟，检验调度结论
---

## 定义实验 {#rules}

两个单线程进程在零时刻到达，A 排在 B 前。A 先运行两个 CPU 单位，访问一个缺失的页面，阻塞等待 $d$ 个时间单位的设备服务（$d$ 为正整数），再运行两个 CPU 单位。B 需要五个 CPU 单位且不缺页。使用一个核，按正整数时间片 $q$ 轮转。不计切换或进入缺页处理程序的成本。设备服务可以与 CPU 工作重叠。

使用左闭右开区间 $[t,t+1)$。唤醒时把 A 加入就绪队尾，不抢占正在运行的时间片。在同一边界，先让唤醒的进程入队，再让时间片用完的进程重新入队。若进程阻塞或完成，就不重新入队。没有就绪工作时以点号标记空闲区间。

## 用于核对的手算轨迹 {#hand}

::: example 时间片中途唤醒 nocheck
取 $q=2,d=3$，A 从 0 运行到 2，在 5 唤醒。B 从 2 运行到 4，随后又获得一个时间片。A 要等到 6 才能运行，到 8 完成，最后一个单位由 B 使用。虽然设备工作了三个单位，总耗时只有九。把设备时间重复计入会预测成十二。
:::

## 同时记录两种时间 {#simulate}

::: compute 恢复因缺页阻塞的进程
```python
from collections import deque

def run(q, delay):
    if any(not isinstance(n, int) or n < 1 for n in (q, delay)):
        raise ValueError("Quantum and delay must be positive integers")
    left = {'A': 4, 'B': 5}
    ready = deque('AB')
    wake = None
    finish, trace = {}, []
    while len(finish) < 2:
        job = ready.popleft() if ready else '.'
        for _ in range(q if job != '.' else 1):
            trace.append(job)
            now = len(trace)
            if now == wake:
                ready.append('A')
                wake = None
            if job == '.':
                break
            left[job] -= 1
            if left[job] == 0:
                finish[job] = now
                break
            if job == 'A' and left[job] == 2:
                wake = now + delay
                break
        else:
            ready.append(job)
    assert trace.count('A') == 4 and trace.count('B') == 5
    assert len(trace) == 9 + trace.count('.')
    waiting = (finish['A']-4-delay, finish['B']-5)
    assert min(waiting) >= 0
    return ''.join(trace), waiting

for q in [1, 2, 5]:
    for delay in [3, 8]:
        print(q, delay, *run(q, delay))
assert run(2, 3) == ('AABBBBAAB', (1, 4))
assert run(2, 2)[0] == 'AABBAABBB'
```
```output
1 3 ABABBBABA (2, 3)
1 8 ABABBBB....AA (1, 2)
2 3 AABBBBAAB (1, 4)
2 8 AABBBBB...AA (0, 2)
5 3 AABBBBBAA (2, 2)
5 8 AABBBBB...AA (0, 2)
```
每行依次列出时间片长度、缺页延迟、CPU 轨迹以及 A、B 的就绪等待时间。Python 的 `for … else` 只在完整时间片执行完且未遇到 `break` 时重新入队。最后一条断言检查时刻 4 恰好同时发生的事件。若先让 B 入队再唤醒 A，即使总 CPU 需求相同，轨迹也会不同。
:::

## 解释策略变化 {#report}

提交 $q=1,2,5$ 和 $d=1,\ldots,8$ 的结果表，记录两个完成时刻、平均等待时间与空闲总量。根据轨迹核对 A 的周转时间等于四加阻塞时间再加就绪等待时间。固定缺页延迟，找出总完成时间相同而平均等待时间不同的两种调度，并说明哪一种平均等待时间更短。再取 $q=2,d=2$，把同时发生的两个事件按相反次序处理，给出两条轨迹首次分歧的时刻。两个版本都要保留服务量断言。

## 练习 {#exercises}

:::: exercise 唤醒后等待 {#ex-7-1} ★
求 $q=5,d=3$ 时 A 的就绪等待时间。
::: solution
B 从 2 连续运行到 7。A 在 5 唤醒，因此等待两个单位。也可由完成时刻 9 算出 $9-4-3=2$。
```check
same(9-4-3,2)
```
:::
::::

:::: exercise 较长的缺页延迟 {#ex-7-2} ★★
预测 $q=2,d=8$ 时的空闲区间和总完成时间。
::: solution
A 在 2 阻塞，在 10 唤醒。B 在 7 完成。空闲区间为 $[7,10)$，随后 A 还需要两个单位，总完成时间为 12。
```check
same(9+(10-7),12)
```
:::
::::

:::: exercise 利用率相同，平均值不同 {#ex-7-3} ★★★
对于 $d=3$，比较 $q=2$ 与 $q=5$ 时的平均等待时间。
::: solution
时间片为 2 时等待时间是 1 和 4，为 5 时是 2 和 2。两条轨迹都让 CPU 忙九个单位。后者以延后 A 为代价让 B 提前完成，把平均等待从 2.5 降到 2。
```check
same(((1+4)/2,(2+2)/2),(2.5,2))
```
:::
::::

## 自测 {#quiz}

```quiz
? A 等待页面期间可能发生什么？
- [x] B 可以运行
- [ ] A 使用同一个 CPU 位置
- [ ] CPU 必须空闲
> 设备与 CPU 可以并行工作。

? 若 A 被唤醒时 B 恰好用完时间片且仍可运行，谁先入队？
- [ ] 都不入队
- [x] 唤醒的作业
- [ ] 时间片到期的作业
> 这是本模型规定的次序。

? 所有运行中什么总量保持不变？
- [ ] 总耗时
- [ ] A 的完成时刻
- [x] 九个 CPU 服务单位
> 各进程所需的服务量事先固定。
```
