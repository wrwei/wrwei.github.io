---
title: 先启动写入，稍后再看
part: 2
minutes: 65
needs: 模块 1 的四个任务和需求 R1
lead: 一次闪存写入用了 250 毫秒。循环如果停下来等它写完，就有两次采样会迟到。把等待从任务中拆出来，用状态机记住每个任务停在哪里。
goals:
  - 跟踪一次阻塞调用怎样拖累与它无关的任务
  - 为存储和报告写出状态表，并包含超时处理
  - 根据循环最长的一轮给出每个任务延迟的上界
---

## 跟踪一次慢写入 {#blocking}

记录器的第一版按顺序完成各项任务。采一次样，把记录写入闪存，等写入结束，再从头开始。每采样十次，它还要发送一份 16 个字符的报告，每个字符等待 2 毫秒。大多数日子里，一次写入用 20 毫秒，时间绰绰有余。第 4 条记录却碰上了一次 250 毫秒的慢写入。

| 从（毫秒） | 到（毫秒） | 处理器在做什么 | 该开始的任务 |
| --- | --- | --- | --- |
| 400 | 403 | 进行第 4 次采样 | 400 时第 4 次采样 |
| 403 | 404 | 启动写入 | |
| 404 | 654 | 等待闪存 | 500 时第 5 次采样，600 时第 6 次采样 |
| 654 | 655 | 为写入收尾 | |
| 655 | 680 | 进行第 5 次采样并写入 | 晚了 155 毫秒 |
| 680 | 705 | 进行第 6 次采样并写入 | 晚了 80 毫秒 |

从 404 到 654，处理器没有做任何有用的事。闪存自己就能工作。**阻塞**调用要等操作完成才返回，于是其他任务也跟着等。**非阻塞**调用启动操作后立即返回，程序必须稍后再问是否已经完成。

有操作系统时，阻塞调用不一定会耽误别人，因为[另一个线程可以趁这段时间运行](../operating-systems/module_01_ZH.html#states)。这里只有一个循环，没有调度器，别的任务都轮不上。

慢写入确实存在。Linux 的存储卡驱动对 SD 卡的一次写入[最多等待三秒](https://github.com/torvalds/linux/blob/v6.12/drivers/mmc/core/core.c#L692)。代码注释引用了一份规范的建议：即使卡声称最长 250 毫秒，也应把等待上限设得比 500 毫秒长。注释还说，对某些卡来说 300 毫秒已被证明不够。

## 给每个任务一个状态 {#states}

任务既然不能等待，就必须记住自己进行到哪里。写出它的各个**状态**、在每个状态下查看什么，以及接下来做什么。这就是**状态机**，表中的每一行是一个**步骤**。下面是存储任务的状态机。

| 状态 | 看到 | 动作 | 下一状态 |
| --- | --- | --- | --- |
| 空闲 | 没有记录等待 | 无 | 空闲 |
| 空闲 | 有记录等待 | 把它交给闪存 | 写入中 |
| 写入中 | 已忙碌不超过 3,000 毫秒 | 无 | 写入中 |
| 写入中 | 闪存已完成 | 检查结果 | 空闲 |
| 写入中 | 已忙碌超过 3,000 毫秒 | 把这条记录计入丢弃数，并复位闪存 | 空闲 |

每个步骤最多用 1 毫秒。最后一行是**超时**处理，时限取自 Linux 驱动的三秒。没有它，闪存一旦损坏，任务就会永远停在“写入中”，而且没有人会知道。测量这 3,000 毫秒要[取余数求出经过的时间](module_03_ZH.html#wrap)，因为这个时钟会回绕。

主循环现在一圈接一圈地运行，从不停顿。转一圈称为**一轮**，每轮中每个任务都可以走一步。状态必须保留到下一轮，所以要存放在步骤结束后依然存在的变量中。Python 生成器也以同样的方式[记住自己的位置](../practical-python/module_03_ZH.html#yield)。如果想证明状态机永远到不了坏状态，参见[形式化方法模块 13](../formal-methods/module_13_ZH.html#machines)。

下面的脚本让两种循环处理同样的十二次采样。为了简短，它省去了 `stop`、结果检查和超时处理。如果慢写入用 120 毫秒，阻塞的循环里哪些采样会违反 R1？

::: compute 同一个夜晚，阻塞的循环与分步的循环
```python
def blocking(slow):
    now, starts = 0, []
    for k in range(12):
        now = max(now, 100 * k)                  # wait for the release
        starts.append(now)
        now += 3                                 # take the sample
        now += 1 + (slow if k == 4 else 20) + 1  # start the write, wait, finish
        if k == 9:
            now += 16 * 2                        # send 16 characters one by one
    return starts

def stepping(slow):
    now = due = 0
    starts, waiting, written = [], 0, 0
    store, flash_ready = "idle", 0
    unsent, line_ready = 0, 0
    while len(starts) < 12:
        begin = now
        if now >= due:                             # sampling step
            starts.append(now)
            due, waiting = due + 100, waiting + 1
            if len(starts) == 10:
                unsent = 16                        # a report is due
            now += 3
        if store == "idle" and waiting:            # storing step
            now += 1
            store, flash_ready = "writing", now + (slow if written == 4 else 20)
            waiting, written = waiting - 1, written + 1
        elif store == "writing" and now >= flash_ready:
            now += 1
            store = "idle"
        if unsent and now >= line_ready:           # reporting step
            unsent, line_ready = unsent - 1, now + 2
            now += 1
        now = max(now, begin + 1)                  # nothing to do for 1 ms
    return starts

def delays(starts):
    return [start - 100 * k for k, start in enumerate(starts)]

for slow in (20, 120, 250):
    for loop in (blocking, stepping):
        late = delays(loop(slow))
        broken = [k for k, d in enumerate(late) if d > 20]
        print(slow, loop.__name__, "latest", max(late), "breaks R1 at", broken)

worst = max(max(delays(stepping(slow))) for slow in range(20, 401))
print("stepping, every slow write from 20 to 400 ms: latest", worst)
```
```output
20 blocking latest 0 breaks R1 at []
20 stepping latest 0 breaks R1 at []
120 blocking latest 25 breaks R1 at [5]
120 stepping latest 0 breaks R1 at []
250 blocking latest 155 breaks R1 at [5, 6]
250 stepping latest 0 breaks R1 at []
stepping, every slow write from 20 to 400 ms: latest 0
```
写入时长正常时，两种循环表现相同，所以在顺利的日子里测试无法区分它们。只要有一次慢写入，阻塞的循环就会违反 R1。在试过的所有写入时长下，分步的循环都准时开始每次采样。它要做的工作一样多，只是不再空等。
:::

::: widget name=write-stall
先把慢写入设为 20 毫秒，再逐步加长，直到阻塞的循环开始违反 R1。再换成分步的循环，试试最长的写入。记录总得有地方放。最多的时候有多少条在等待？
:::

## 一轮最多要多久？ {#bound}

轨迹说明的是某一夜发生了什么。我们想要的是对任何一夜都成立的保证。设各任务的一步最多用 $c_1,\ldots,c_n$，总和为 $P$，也就是最长的一轮。假设循环刚经过任务 $i$，这个任务就变为就绪（有事可做）。在循环回来之前，其他每个任务最多走一步。所以任务 $i$ 最多等 $P-c_i$ 就会开始，并在 $P$ 之内走完这一步。

| 任务 | 最长的一步 |
| --- | --- |
| `stop` | 2 毫秒 |
| `sample` | 3 毫秒 |
| `store` | 1 毫秒 |
| `report` | 1 毫秒 |
| 整整一轮 | 7 毫秒 |

采样最晚在释放后 $7-3=4$ 毫秒开始，远早于 R1 允许的 20 毫秒。[模块 3](module_03_ZH.html#choose) 的处理程序在触点首次闭合时就设置限位标志，所以电机最多 7 毫秒后断电，也在 R2 的 10 毫秒之内。如果改为每轮查看一次触点，就不够快了。万一那次查看落在抖动的最后一个间隙里，电机可能要将近 $3.4+7=10.4$ 毫秒才断电。

这个论证需要四个条件：每一步都有已知的上限，没事可做时看一眼几乎不花时间，每个任务每轮最多走一步，并且没有别的东西占用处理器。中断处理程序也要占用处理器，所以要把一轮中可能发生的所有中断的时间都加进去。

```check
same((2+3+1+1,7-3),(7,4))
holds(4 <= 20 and 7 <= 10)
same(Rational(34,10)+7,Rational(104,10))
```

这样的循环常称为**超级循环**。各任务主动让出处理器，所以只要有一步太长，对所有任务的保证就都落空。假如有人给报告加上了 30 毫秒的计算，你可以像最后一道练习那样，手工把它切成小步，也可以让调度器中途把处理器从任务手中收回，那是下一课的主题。

## 练习 {#exercises}

:::: exercise 再加一个任务 {#ex-4-1} ★
社团加装了一块显示屏，每步要用 6 毫秒。这时，一轮的上界还能保证 R1 和 R2 中的哪些？
::: solution
一轮增加到 13 毫秒。采样最多晚 $13-3=10$ 毫秒开始，R1 仍然成立。电机在 13 毫秒内断电，而 R2 只允许 10 毫秒，所以这个上界不再能保证 R2。把显示的一步拆成两步，一轮就回到 10 毫秒，但没有给中断处理程序留下任何余地。
```check
same((7+6,7+6-3,7+3),(13,10,10))
```
:::
::::

:::: exercise 能蒙混过关的最长写入 {#ex-4-2} ★★
慢写入多长时，阻塞的循环仍能满足 R1？用你的答案设计一项能区分两种循环的测试。
::: solution
第 4 次采样在 403 结束。写入从 404 开始，持续 $w$ 毫秒。处理器在 $405+w$ 为它收尾完毕。第 5 次采样应在 500 开始，最晚可以到 520。所以 $w\le115$ 时循环满足 R1。测试必须使用更长的写入，例如 120 毫秒，并检查第 5 次采样的开始时刻是否不晚于 520。写入不超过 115 毫秒时，阻塞的循环就能通过。
```check
same(max(w_ for w_ in range(20,300) if 405+w_ <= 520),115)
```
:::
::::

:::: exercise 报告任务的状态表 {#ex-4-3} ★★
写出报告任务的状态表。有十个新样本时它开始工作，要发送 16 个字符，线路传送每个字符需要 2 毫秒。
::: solution nocheck
两个状态就够了，再加一个待发送字符的计数。

| 状态 | 看到 | 动作 | 下一状态 |
| --- | --- | --- | --- |
| 空闲 | 新样本不足十个 | 无 | 空闲 |
| 空闲 | 有十个新样本 | 生成文本，计数设为 16 | 发送中 |
| 发送中 | 线路忙 | 无 | 发送中 |
| 发送中 | 线路空闲，计数大于 0 | 交出一个字符，计数减一 | 发送中 |
| 发送中 | 线路空闲，计数为 0 | 无 | 空闲 |

如果线路可能出故障，就给“发送中”加上超时处理。还要检查生成文本能否在一步之内完成。
:::
::::

:::: exercise 让超时派上用场 {#ex-4-4} ★★
把存储任务状态表的最后一行（超时）加进脚本里的 `stepping`。让第 4 条记录的写入永远不结束，时长设为 `float("inf")`，并运行 40 次采样。循环把几条记录计为丢弃？最糟的时刻有多少条在等待？没有新加的这一行会怎样？针对 R1 的测试能发现问题吗？
::: solution
记住每次写入从何时开始。如果正在写入，而且用时已超过 3,000 毫秒，就花 1 毫秒把丢弃数加一，并回到空闲状态。3,400 毫秒刚过，循环就丢弃第 4 条记录。这时第 5 至 34 条记录已经到达，所以有 30 条在等待，此后队列逐渐变短。没有这一行，任务就一直停在“写入中”，第 39 次采样之后有 35 条记录在等待，却没有人知道。两个版本都准时开始每次采样，所以针对 R1 的测试什么也发现不了。
```check
def run_(limit_):
    now_=due_=began_=ready_=faults_=most_=waiting_=written_=late_=0
    taken_=0; busy_=False
    while taken_<40:
        begin_=now_
        if now_>=due_:
            late_=max(late_,now_-due_); due_+=100; waiting_+=1; taken_+=1; now_+=3
        if not busy_ and waiting_:
            now_+=1; busy_=True; began_=now_; ready_=10**9 if written_==4 else now_+20; waiting_-=1; written_+=1
        elif busy_ and now_>=ready_:
            now_+=1; busy_=False
        elif busy_ and now_-began_>limit_:
            now_+=1; busy_=False; faults_+=1
        most_=max(most_,waiting_); now_=max(now_,begin_+1)
    return faults_,most_,late_
same(run_(3000),(1,30,0))
same(run_(10**8),(0,35,0))
```
:::
::::

:::: exercise 切分一段长计算 {#ex-4-5} ★★★
报告现在需要 30 毫秒的计算。把它切成每段最多 $d$ 毫秒，每轮一段，代替原来 1 毫秒的报告步骤。求最大的整数 $d$，使一轮的上界仍能保证 R2。计算从开始到结束最多要多久？
::: solution
一轮为 $2+3+1+d=6+d$ 毫秒，不得超过 10。所以 $d\le4$。30 毫秒需要 $\lceil30/4\rceil=8$ 段，也就是最多 8 轮，每轮 10 毫秒，共 80 毫秒。同样的工作要更久才能完成，但其他任务的保证都还在。中断处理程序也需要时间，所以取 $d=3$ 更稳妥。
```check
same(max(d_ for d_ in range(1,31) if 6+d_ <= 10),4)
same((-(-30//4),8*10),(8,80))
```
:::
::::

## 自测 {#quiz}

```quiz
? 在阻塞的循环中，处理器从 404 到 654 毫秒在做什么？
- [ ] 把记录写入闪存。
- [x] 在闪存工作时等待。
- [ ] 进行第 5、6 次采样。
> 写入由设备完成，程序只是询问它是否已经结束。

? 存储任务为什么需要超时处理？
- [ ] 让写入更快
- [ ] 保持记录的顺序
- [x] 写入始终不结束时，能离开“写入中”状态
> 没有它，任务会永远等下去，而且什么也不报告。

? 一轮最多 7 毫秒。`store` 在它的一步开始前最多要等多久？
- [x] 6 毫秒
- [ ] 7 毫秒
- [ ] 1 毫秒
> 其他三步要用 $2+3+1$ 毫秒。

? 分步的循环省下了什么？
- [ ] 各任务占用的处理器时间
- [x] 空等的时间
- [ ] 闪存所需的时间
> 各任务和设备需要的时间与从前一样。
```
