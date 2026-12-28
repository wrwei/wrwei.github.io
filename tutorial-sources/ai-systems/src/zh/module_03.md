---
title: 队列、流水线与背压
part: 1
minutes: 80
needs: 模块 1；Little 定律（AI 系列模块 10，“测量时延”）
lead: 用有界队列让一项工作的各个阶段重叠起来，并让 GPU 不断得到数据。
goals:
  - 用有界队列构建一条生产者–消费者流水线，并解释背压
  - 由各个阶段求出流水线的吞吐量和延迟
  - 用 Little 定律确定训练输入流水线的规模
---

## 生产者与消费者 {#queues}

**生产者**（producer）产生数据项，**消费者**（consumer）使用这些数据项：一个读取并解码图像的线程，和一个按批次消耗这些图像的训练循环。两者之间的**队列**（queue）让它们各自按自己的节奏工作。Python 为线程提供了 `queue.Queue`，为任务提供了 `asyncio.Queue`；两者都接受 `maxsize` 参数。

无界队列会掩盖速度的不匹配，直到内存耗尽。**有界**（bounded）队列让这种不匹配显现出来：队列满时，`put` 会阻塞，于是跑在前面的生产者被迫等待它的消费者。这种等待就是**背压**（backpressure）：慢的一端决定节奏，这个信号沿着链条往回传，一直传到工作开始的地方。队列满了并不是故障；生产者正是通过它知道要放慢速度。反过来，一个总是空着的队列说明消费者处于饥饿状态。

::: example 无界队列
生产者每 10 ms 产生一项，消费者处理每一项需要 15 ms。队列每秒增长 $100-66.7\approx33.3$ 项，一分钟后约有 2,000 项，一小时后约有 120,000 项；最新的一项要为排在它前面的每一项等待 15 ms，一分钟后就要等待 30 s。设 `maxsize=8` 后，生产者被限制在消费者每秒 66.7 项的速度，最多只有 8 项在等待。
```check
growth = Rational(1000, 10) - Rational(1000, 15)
rounds(growth, "33.3")
same(60*growth, 2000)
same(3600*growth, 120000)
same(60*growth*Rational(15, 1000), 30)
```
:::

## 流水线 {#pipelines}

**流水线**（pipeline）把若干阶段串联起来，每两个相邻阶段之间有一个队列，这样所有阶段可以同时处理不同的项。在稳态下，每个阶段传出项的速率必须相同，所以最慢的阶段，即**瓶颈**（bottleneck），决定了**吞吐量**（throughput）。一项如果到达时每个阶段都空闲，那么它通过流水线所用的时间就是各阶段时间之和，这就是流水线在无负载时的**延迟**（latency）。阶段时间为 30、50 和 20 ms 时，吞吐量为每秒 20 项，由 50 ms 的阶段决定，延迟为 100 ms。

当项到达的速度快于瓶颈的处理速度时，有界队列会被填满，并一直保持满的状态。吞吐量仍然是每秒 20 项，而瓶颈前面队列中的每个位置，都多容纳了一个必须先处理的项：每个位置增加 50 ms 的延迟，却毫无收益。在过载的系统中，大缓冲区只会提高延迟，不会提高吞吐量。要想更快，就要加快瓶颈，例如给它两个工作者，这会使它传出相邻两项的间隔减半。

::: compute 一条三阶段流水线
每个阶段一次处理一项，相邻阶段之间有 `capacity` 个空位；处理完的项会留在它的阶段中，直到后面有空位为止。项每 60 ms 到达一个，或者以第一个阶段所能接收的最快速度到达。对 400 项中的后一半报告吞吐量和平均延迟。
```python
def simulate(service, capacity, interval=None, items=400):
    n = len(service)
    leave = [[] for _ in range(n)]                    # leave[k][i]: when item i leaves stage k
    arrive = []
    for i in range(items):
        a = 0.0 if interval is None else i * interval
        for k in range(n):
            ready = a if k == 0 else leave[k - 1][i]    # the item reaches stage k
            free = leave[k][i - 1] if i > 0 else 0.0    # stage k has passed on the item before
            start = max(ready, free)
            if k == 0:
                arrive.append(a if interval is not None else start)
            done = start + service[k]
            if k < n - 1 and i - capacity - 1 >= 0:     # room once item i - capacity - 1 has moved on
                done = max(done, leave[k + 1][i - capacity - 1])
            leave[k].append(done)
    half = items // 2
    throughput = 1000 * (items - 1 - half) / (leave[-1][-1] - leave[-1][half])
    latency = sum(leave[-1][i] - arrive[i] for i in range(half, items)) / (items - half)
    return throughput, latency


stages = (30, 50, 20)
t, lat = simulate(stages, capacity=1, interval=60)
print(f"one item every 60 ms:        {t:5.1f} items/s, latency {lat:5.0f} ms")
for c in (1, 4, 16):
    t, lat = simulate(stages, capacity=c)
    print(f"as fast as possible, room {c:2d}: {t:5.1f} items/s, latency {lat:5.0f} ms")
```
```output
one item every 60 ms:         16.7 items/s, latency   100 ms
as fast as possible, room  1:  20.0 items/s, latency   170 ms
as fast as possible, room  4:  20.0 items/s, latency   320 ms
as fast as possible, room 16:  20.0 items/s, latency   920 ms
```
:::

每 60 ms 到达一项时，流水线跟得上，没有任何项需要等待，每一项只花各阶段的 100 ms。以最快的速度供给时，无论阶段之间有多少空位，流水线每秒都交付 20 项。只有瓶颈前面的队列会被填满。一个进入第一个阶段的项，会遇到瓶颈刚开始处理一项、后面还有 $c$ 项在排队，所以它在 $50(c+2)$ ms 后离开瓶颈，再过 20 ms 离开最后一个阶段：共 $120+50c$ ms，瓶颈前面的每个位置贡献 50 ms。

下面是用真实线程实现的同一条流水线，供你自己运行。第一个阶段以它能传出的最快速度产生项，所以它扮演了不受限制的数据源的角色。

```python norun
import queue
import threading
import time

FIRST, LATER = 0.030, (0.050, 0.020)        # seconds of work per item at each stage
DONE = object()


def source(outbox, items):                  # the first stage makes items as fast as it can pass them on
    for _ in range(items):
        entered = time.perf_counter()
        time.sleep(FIRST)                    # stands in for reading and decoding
        outbox.put(entered)                  # blocks while the next queue is full
    outbox.put(DONE)


def stage(seconds, inbox, outbox):
    while (item := inbox.get()) is not DONE:
        time.sleep(seconds)                  # stands in for augmenting, copying
        outbox.put(item)
    outbox.put(DONE)


def run(capacity, items=80):
    q1, q2, out = queue.Queue(capacity), queue.Queue(capacity), queue.Queue()
    threads = [threading.Thread(target=source, args=(q1, items)),
               threading.Thread(target=stage, args=(LATER[0], q1, q2)),
               threading.Thread(target=stage, args=(LATER[1], q2, out))]
    for t in threads:
        t.start()
    finished, latencies = [], []
    while (entered := out.get()) is not DONE:
        finished.append(time.perf_counter())
        latencies.append(finished[-1] - entered)
    half = items // 2
    rate = (items - 1 - half) / (finished[-1] - finished[half])
    print(f"room {capacity:2d}: {rate:5.1f} items/s, latency {1000 * sum(latencies[half:]) / (items - half):5.0f} ms")


for capacity in (1, 4):
    run(capacity)
```

在一台机器上（四核，CPython 3.11）运行一次，空位数为 1 时得到每秒 19.9 项、延迟 171 ms，空位数为 4 时得到每秒 19.9 项、延迟 322 ms，与模拟结果接近。`time.sleep` 会释放 GIL，所以这些线程会像真实的 I/O 那样相互重叠。

下面是用 asyncio 任务实现的同一条流水线：用 `asyncio.Queue(capacity)` 和 `await asyncio.sleep` 代替 `queue.Queue` 和 `time.sleep`。

```python norun
import asyncio
import time

FIRST, LATER = 0.030, (0.050, 0.020)        # seconds of work per item at each stage
DONE = object()


async def source(outbox, items):            # the first stage makes items as fast as it can pass them on
    for _ in range(items):
        entered = time.perf_counter()
        await asyncio.sleep(FIRST)           # stands in for reading and decoding
        await outbox.put(entered)            # waits while the next queue is full
    await outbox.put(DONE)


async def stage(seconds, inbox, outbox):
    while (item := await inbox.get()) is not DONE:
        await asyncio.sleep(seconds)         # stands in for augmenting, copying
        await outbox.put(item)
    await outbox.put(DONE)


async def run(capacity, items=80):
    q1, q2, out = asyncio.Queue(capacity), asyncio.Queue(capacity), asyncio.Queue()
    tasks = [asyncio.create_task(source(q1, items)),
             asyncio.create_task(stage(LATER[0], q1, q2)),
             asyncio.create_task(stage(LATER[1], q2, out))]
    finished, latencies = [], []
    while (entered := await out.get()) is not DONE:
        finished.append(time.perf_counter())
        latencies.append(finished[-1] - entered)
    await asyncio.gather(*tasks)
    half = items // 2
    rate = (items - 1 - half) / (finished[-1] - finished[half])
    print(f"room {capacity:2d}: {rate:5.1f} items/s, latency {1000 * sum(latencies[half:]) / (items - half):5.0f} ms")


for capacity in (1, 4):
    asyncio.run(run(capacity))
```

在同一台机器上运行一次，得到每秒 19.6 项，延迟分别为 174 和 326 ms：一个线程加一个事件循环就能完成同样的工作，因为所有的工作都是等待。

## 为 GPU 供给数据 {#feeding}

训练循环是一个时间很宝贵的消费者：等待数据的 GPU 就是被浪费的 GPU。[AI 系列模块 10](../ai/module_10_ZH.html#s12) 针对推理服务陈述了**Little 定律**：在稳态下，系统中项的平均数量等于它们的到达率乘以每一项在系统中停留的平均时间，即 $L=\lambda W$。对于输入流水线，$\lambda$ 是 GPU 取走批次的速率，$W$ 是加载一个批次的时间，所以 $L$ 就是必须同时处于准备中的批次数。

::: example 确定加载器的数量
GPU 每 50 ms 取走一个批次，即每秒 $\lambda=20$ 个批次，而一个数据加载器读取并增强一个批次需要 200 ms。于是必须有 $L=20\times0.2=4$ 个批次同时在途：至少需要四个加载工作者，再加上少量预取，以吸收加载较慢的批次。少于这个数，GPU 就会空闲；多于这个数，批次会排起队来，只是白白占用内存。
```check
lam = 1/Rational(5, 100)
same(lam, 20)
same(lam*Rational(2, 10), 4)
```
:::

PyTorch 的 `DataLoader` 遵循这种设计：`num_workers` 个进程并行加载批次，每个进程加载完整的批次；训练循环最多保持 `num_workers × prefetch_factor` 个已请求的批次，每取走一个就请求一个新的：这是不用有界队列的背压。之所以用进程而不是线程，是因为解码和数据增强常常是用 Python 写的，GIL 会把它们串行化（模块 1）。

## 本站相关内容 {#elsewhere}

[AI 系列模块 10](../ai/module_10_ZH.html#s12) 陈述了 Little 定律，并结合延迟百分位数和负载测试，把它应用于推理服务。[计算机科学基础，模块 10](../cs/module_10_ZH.html#s1) 讲解运行各个阶段的线程和进程是如何调度的。[控制理论，模块 1](../control/module_01_ZH.html#loops) 把队列看作到达减去服务的积分：六个副本每个每秒处理 10 个请求，面对每秒 90 个请求的到达，每秒落后 30 个，一分钟积压 1,800 个；按队列误差成比例地调整副本增长速度的自动扩缩容器则永远振荡，不会稳定下来。[该系列的模块 12](../control/module_12_ZH.html#compare) 为一个副本启动需要 30 s、指标滞后 10 s 的服务设计自动扩缩容器：到达率从每秒 60 个跳到 90 个后，要过 41 s 才能被看到并得到服务，所以没有余量的设计会让队列涨到约 1,250 个，而以 70% 利用率为目标的 Kubernetes 规则让队列最多只有 59 个。

## 练习 {#exercises}

:::: exercise 需要多少个加载器 {#ex-3-1} ★
一个训练步需要 80 ms，加载一个批次需要 300 ms。必须有多少个批次同时在途？
::: solution
每秒 $\lambda=1/0.08=12.5$ 个批次，所以 $L=12.5\times0.3=3.75$：需要四个加载器，因为无法启动零点几个工作者。
```check
same(1/Rational(8, 100)*Rational(3, 10), Rational(15, 4))
same(ceiling(Rational(15, 4)), 4)
```
:::
::::

:::: exercise 四个阶段 {#ex-3-2} ★★
各阶段分别需要 10、40、25 和 15 ms。求吞吐量，以及一项通过空流水线的延迟。如果给 40 ms 的阶段增加第二个工作者，会怎样？
::: solution
40 ms 的阶段把吞吐量限制在每秒 25 项，通过空流水线需要 $10+40+25+15=90$ ms。有两个工作者时，第二个阶段平均每 20 ms 传出一项，所以 25 ms 的阶段成为瓶颈：每秒 40 项。一项的延迟仍然是 90 ms，因为每一项仍然只由一个工作者处理。
```check
same(1000/Rational(max(10, 40, 25, 15)), 25)
same(10 + 40 + 25 + 15, 90)
same(1000/Rational(max(10, 20, 25, 15)), 40)
```
:::
::::

:::: exercise 突发式的生产者 {#ex-3-3} ★★★
生产者每 200 ms 一次性向队列放入 10 项，消费者处理每一项需要 15 ms。队列的上界至少要多大，生产者才永远不会阻塞？如果消费者处理每一项需要 25 ms，情况会有什么变化？假设一旦有项到达，消费者就立即取走它。
::: solution
在一次突发开始时，消费者立即取走一项，所以有 9 项必须等待：上界至少为 9。随后消费者在 $10\times15=150$ ms 内处理完这一批，早于 200 ms 时的下一次突发，所以这个模式不断重复，9 就够了。每项 25 ms 时，消费者在 200 ms 内只能处理 8 项，而到达的有 10 项，所以每次突发后队列增长 2 项，任何上界都不够大：每秒 50 项的平均到达率超过了消费者每秒 40 项的处理速度，必须由背压让生产者慢下来。
```check
def longest_wait(service, bursts):
    free, starts = 0, []
    for b in range(bursts):
        for i in range(10):
            free = max(200*b, free) + service
            starts.append(free - service)
    return max(sum(1 for s in starts[:10*(b + 1)] if s > 200*b) for b in range(bursts))
same(longest_wait(15, 20), 9)
same(longest_wait(25, 20), 9 + 2*19)
holds(Rational(10*1000, 200) > Rational(1000, 25))
```
:::
::::

## 自测 {#quiz}

```quiz
? 一条流水线有 30、50 和 20 ms 三个阶段。它的吞吐量是多少？
- [ ] 每秒 10 项
- [x] 每秒 20 项
- [ ] 每秒 33 项
> 最慢的阶段（每项 50 ms）决定了速率。

? 生产者比它的消费者快。有界的 `queue.Queue` 会做什么无界队列不会做的事？
- [x] 在队列满时阻塞生产者，使生产者放慢到消费者的节奏
- [ ] 使消费者变快
- [ ] 丢弃最旧的项
> 这种阻塞就是背压；无界队列会一直增长，直到内存耗尽。

? GPU 每 50 ms 取走一个批次，加载一个批次需要 200 ms。必须有多少个批次同时在途？
- [ ] 1
- [ ] 2
- [x] 4
> Little 定律：$L=\lambda W=20\times0.2=4$。
```
