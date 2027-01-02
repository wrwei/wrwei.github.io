---
title: 队列、流水线与背压
part: 1
minutes: 80
needs: 模块 1；Little 定律（[AI 系列模块 10](../ai/module_10_ZH.html)，“测量时延”）
lead: 用有界队列让各阶段同时处理不同的数据项，并估算为 GPU 供给数据所需的加载能力。
goals:
  - 用有界队列构建一条生产者–消费者流水线，并解释背压
  - 由各个阶段求出流水线的吞吐量和延迟
  - 用 Little 定律确定训练输入流水线的规模
---

## 生产者与消费者 {#queues}

**生产者**（producer）产生数据项，**消费者**（consumer）使用这些数据项。例如，一个线程可以为训练循环准备一批批图像。先进先出的**队列**（queue）允许两者的速度暂时不同。Python 为线程提供 [`queue.Queue`](https://docs.python.org/3/library/queue.html#queue.Queue)，为同一事件循环中的任务提供 [`asyncio.Queue`](https://docs.python.org/3/library/asyncio-queue.html#asyncio.Queue)。正的 `maxsize` 限制在该队列中等待的项数，不包括正在处理的项，也不限制每项的字节数。零或负值表示无界。

生产者若一直比消费者快，无界队列可能耗尽内存。**有界**（bounded）队列满时，若对线程队列按默认方式调用 `q.put(item)`，调用线程就会阻塞。对 asyncio 队列执行 `await q.put(item)` 会挂起当前任务，让事件循环运行其他任务。若改用 `put_nowait`，队列满时这两种队列会分别抛出 `queue.Full` 或 `asyncio.QueueFull` 异常。

让生产者等待空位就形成了**背压**（backpressure）。随着前面各级队列填满，背压可以逐级向上游传递。队列满可能是正常现象，队列空也可能是因为数据一到就被及时用掉了。要判断消费者是否缺数据，应测量它等待输入的时间。

::: example 无界队列
生产者每 10 ms 产生一项，消费者处理每一项需要 15 ms。忽略启动过程和项数取整，队列每秒增长 $100-66.7\approx33.3$ 项，一分钟后约有 2,000 项，一小时后约有 120,000 项。一分钟时新到的一项光是等前面的 2,000 项处理完就要约 30 s。设 `maxsize=8` 并使用阻塞式入队，最多只有 8 项在队列中等待。长期来看，生产者平均每秒只能交出约 66.7 项。等待入队时，生产者手中还可能留着一项已经处理完的数据。
```check
growth = Rational(1000, 10) - Rational(1000, 15)
rounds(growth, "33.3")
same(60*growth, 2000)
same(3600*growth, 120000)
same(60*growth*Rational(15, 1000), 30)
```
:::

## 流水线 {#pipelines}

**流水线**（pipeline）用队列连接各个阶段，让它们可以同时处理不同的项。假设每个阶段只有一个工作者，处理时间固定，交接不费时间，各阶段可以同时工作而不会争用资源。若没有丢失且每项输入对应一项输出，稳态下各阶段传出数据项的平均速率相同。最慢的阶段，即**瓶颈**（bottleneck），限制了这一速率。若各阶段的处理时间 $t_k$ 以毫秒计，最大**吞吐量**（throughput）就是每秒 $1000/\max_k t_k$ 项。各阶段分别用时 30、50 和 20 ms 时，整条流水线每秒最多交付 20 项。若输入更慢，吞吐量就降至到达率。一项如果全程无须等待，其**延迟**（latency）就是各阶段处理时间之和，即 100 ms。

第一阶段始终有数据可处理时，50 ms 阶段**前面**的队列会填满。这里每多一项排在你前面，就要多等 50 ms，吞吐量仍然是每秒 20 项。更大的缓冲区可以吸收短暂的突发流量，但无法提高瓶颈的处理能力。给这个阶段配两个独立的工作者，可使其处理能力提高到每秒 40 项。每项在这里仍需 50 ms。这时 30 ms 的阶段成了新瓶颈，整条流水线每秒最多处理约 33.3 项。
```check
same(1000/Rational(max(30, 50, 20)), 20)
same(30 + 50 + 20, 100)
same(2*Rational(1000, 50), 40)
rounds(1000/Rational(max(30, 25, 20)), "33.3")
```

::: compute 一条三阶段流水线
每个阶段一次处理一项。若还有下一个阶段，处理完的项就留在本阶段，直到能进入下一个队列。前 `capacity` 项无须等候空位。此后，只要第 `i - capacity` 项已经**开始**在下一阶段接受处理，腾出了位置，第 `i` 项就可以入队。这里的容量取正整数。

指定到达间隔时，从预定到达时刻开始计时，延迟包括进入第一阶段前的等待。设 `interval=None` 时，数据源按需供给，从第一阶段开始工作时计时。只统计 400 项中的最后 200 项。它们的离开时刻之间有 199 个间隔，所以用 199 除以这段时间的秒数就得到吞吐量。
```python
def simulate(service, capacity, interval=None, items=400):
    if not isinstance(capacity, int) or capacity < 1:
        raise ValueError("use a positive integer queue capacity")
    if not isinstance(items, int) or items < 3 or not service or min(service) <= 0:
        raise ValueError("need at least three items and positive stage times")
    if interval is not None and interval <= 0:
        raise ValueError("use a positive interval or None")
    n = len(service)
    begin = [[] for _ in range(n)]                    # when service starts
    leave = [[] for _ in range(n)]                    # leave[k][i]: when item i leaves stage k
    arrive = []
    for i in range(items):
        a = 0.0 if interval is None else i * interval
        for k in range(n):
            ready = a if k == 0 else leave[k - 1][i]    # the item reaches stage k
            free = leave[k][i - 1] if i > 0 else 0.0    # stage k has passed on the item before
            start = max(ready, free)
            begin[k].append(start)
            if k == 0:
                arrive.append(a if interval is not None else start)
            done = start + service[k]
            if k < n - 1 and i >= capacity:             # the next queue needs a free place
                done = max(done, begin[k + 1][i - capacity])
            leave[k].append(done)
    half = items // 2
    throughput = 1000 * (items - 1 - half) / (leave[-1][-1] - leave[-1][half])
    latency = sum(leave[-1][i] - arrive[i] for i in range(half, items)) / (items - half)
    return throughput, latency


stages = (30, 50, 20)
t, lat = simulate(stages, capacity=1, interval=60)
assert t == 1000/60 and lat == 100
print(f"one item every 60 ms:        {t:5.1f} items/s, latency {lat:5.0f} ms")
for c in (1, 4, 16):
    t, lat = simulate(stages, capacity=c)
    print(f"as fast as possible, room {c:2d}: {t:5.1f} items/s, latency {lat:5.0f} ms")
    assert t == 20 and lat == 120 + 50*c
```
```output
one item every 60 ms:         16.7 items/s, latency   100 ms
as fast as possible, room  1:  20.0 items/s, latency   170 ms
as fast as possible, room  4:  20.0 items/s, latency   320 ms
as fast as possible, room 16:  20.0 items/s, latency   920 ms
```
:::

每 60 ms 到达一项时，没有任何项需要等待，每一项只需 100 ms。输入充足时，流水线填满后，三种容量下的吞吐量都是每秒 20 项。记各队列的容量为 $c$。只有瓶颈前面的队列在两次交接之间保持满载。当一项进入第一阶段时，瓶颈刚开始处理另一项，后面还有 $c$ 项在排队。新项完成最初的 30 ms 处理时，瓶颈仍然忙碌。算上正在处理的、排队的和新项本身，它要过 $50(c+2)$ ms 才能离开瓶颈，再过 20 ms 离开最后一个阶段。总延迟为 $120+50c$ ms。

接下来用线程运行同一条流水线。第一阶段以能交出数据的最快速度产生数据。后续每一级都只有一个消费者，所以一个结束标记 `DONE` 就能沿整条流水线传递。计时循环不断从无界的输出队列中取走结果。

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
    for t in threads:
        t.join()
    assert len(finished) == items
    half = items // 2
    rate = (items - 1 - half) / (finished[-1] - finished[half])
    print(f"room {capacity:2d}: {rate:5.1f} items/s, latency {1000 * sum(latencies[half:]) / (items - half):5.0f} ms")


for capacity in (1, 4):
    run(capacity)
```

在一台四核机器上用 CPython 3.11 运行一次，空位数为 1 时得到每秒 19.9 项、延迟 171 ms，空位数为 4 时得到每秒 19.9 项、延迟 322 ms，与模拟结果接近。在 CPython 中，[`time.sleep` 会释放 GIL](https://github.com/python/cpython/blob/3.12/Modules/timemodule.c)，等待时间就能重叠。这个实验模拟的是等待。若改成纯 Python 计算，线程仍要共用解释器的 GIL。

改用 asyncio 任务时，把队列换成 `asyncio.Queue(capacity)`，并对队列操作和 `asyncio.sleep` 使用 `await`。请将下面的代码作为独立脚本运行。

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
    assert len(finished) == items
    half = items // 2
    rate = (items - 1 - half) / (finished[-1] - finished[half])
    print(f"room {capacity:2d}: {rate:5.1f} items/s, latency {1000 * sum(latencies[half:]) / (items - half):5.0f} ms")


for capacity in (1, 4):
    asyncio.run(run(capacity))
```

在同一台机器上运行一次，得到每秒 19.6 项，延迟分别为 174 和 326 ms。一个线程上的事件循环就能让这些等待时间重叠。实际计时会随调度而变化。两个脚本都假设每个工作者正常结束。若某个工作者在传出结束标记前失败，下游消费者可能一直等下去。实际的流水线必须传递错误，并让其他工作者退出等待。

## 为 GPU 供给数据 {#feeding}

训练循环按批次取用数据。下一批数据来迟了，GPU 就得等。[AI 系列模块 10](../ai/module_10_ZH.html#s12) 在讲推理服务时用到了 [**Little 定律**](https://doi.org/10.1287/opre.9.3.383)。它把稳定系统的三个长期平均量联系起来。系统中的项数按时间取平均，等于平均到达率乘以每项在系统中的平均停留时间，即 $L=\lambda W$。三个量都要按同一系统边界计算。

我们只统计正在加载的批次。设持续处理速率为 $\lambda$，每批平均加载时间为 $W$。若每个加载器一次只处理一批，那么 $L$ 就是**平均忙碌的加载器数**。若统计时还计入排队的批次，$W$ 也要包括排队时间。

::: example 确定加载器的数量
GPU 每 50 ms 需要一批数据，即每秒 $\lambda=20$ 批。一个加载器读取并增强一批数据需要 200 ms。要达到目标，平均要有 $L=20\times0.2=4$ 个加载器在忙碌。预热后，四个独立的工作者满负荷运转才能刚好跟上，没有应对延误的余量。预取可以缓冲短期波动。如果存储和 CPU 能支持，增加工作者也可能有帮助。调整这两个参数时，应同时测量 GPU 等待时间和内存用量。
```check
lam = 1/Rational(5, 100)
same(lam, 20)
same(lam*Rational(2, 10), 4)
same(4*2, 8)
```
:::

以按索引取样并自动组批的数据集为例。若设置 `num_workers=0`，PyTorch 2.9 的 [`DataLoader`](https://docs.pytorch.org/docs/2.9/data.html#torch.utils.data.DataLoader) 在主进程中加载数据。设置为正数则会启动工作进程，每个进程可以组装一个批次。这样，纯 Python 数据变换可以使用各自独立的解释器和 GIL（模块 1）。

[加载器的实现](https://github.com/pytorch/pytorch/blob/v2.9.0/torch/utils/data/dataloader.py)限制了提前派发的任务数。若有四个工作进程且 `prefetch_factor=2`，预取窗口就是 `num_workers × prefetch_factor`，即八个批次任务。其中有的可能在等工作进程，有的正在加载，有的已经就绪。同时加载的最多只有四批，也不能保证有八批已经就绪。取走结果后，才有空位继续派发任务。限制尚未交付的任务数就形成了背压。

## 本站相关内容 {#elsewhere}

[AI 系列模块 10](../ai/module_10_ZH.html#s12) 把 Little 定律应用于推理服务，并介绍延迟百分位数和负载测试。[计算机科学基础，模块 10](../cs/module_10_ZH.html#s1) 讲解运行各个阶段的线程和进程是如何调度的。

[控制理论，模块 1](../control/module_01_ZH.html#loops) 对增长的队列建模。每秒到达 90 个请求，六个副本每个每秒处理 10 个，队列每秒就多出 30 个请求，一分钟积压 1,800 个。该模块的积分控制器在这个模型中会振荡。[模块 12](../control/module_12_ZH.html#compare) 比较了几种自动扩缩器。指标滞后 10 s，新增副本在发出请求 31 s 后才开始服务。当到达率从每秒 60 个请求跳到 90 个时，模拟中模型预测控制器的队列峰值为 1,252。简化的 Kubernetes 自动扩缩器把目标利用率设为 70%，保留了富余容量，这次运行中的队列峰值为 59。

## 练习 {#exercises}

:::: exercise 需要多少个加载器 {#ex-3-1} ★
训练每 80 ms 需要一批数据，加载一批需要 300 ms。要达到目标速率，平均有多少批正在加载？若每个工作者一次加载一批，至少需要多少个独立的工作者？
::: solution
目标速率为每秒 $\lambda=1/0.08=12.5$ 批。平均有 $L=12.5\times0.3=3.75$ 批正在加载。一个工作者可以只在部分时间忙碌，但要达到这个平均数，至少需要四个工作者。
```check
same(1/Rational(8, 100)*Rational(3, 10), Rational(15, 4))
same(ceiling(Rational(15, 4)), 4)
```
:::
::::

:::: exercise 四个阶段 {#ex-3-2} ★★
四个阶段各有一个工作者，每项分别需要 10、40、25 和 15 ms。求稳态下的最大吞吐量，以及一项通过空流水线的延迟。如果给 40 ms 的阶段增加第二个独立的工作者，会怎样？
::: solution
40 ms 的阶段把吞吐量限制在每秒 25 项，通过空流水线需要 $10+40+25+15=90$ ms。第二阶段的两个工作者合起来每秒可以处理 50 项，于是 25 ms 的阶段成了瓶颈，每秒最多处理 40 项。空载延迟仍为 90 ms，因为第二阶段的每一项仍需由一个工作者用 40 ms 处理。
```check
same(1000/Rational(max(10, 40, 25, 15)), 25)
same(10 + 40 + 25 + 15, 90)
same(2*Rational(1000, 40), 50)
same(1000/Rational(max(10, 20, 25, 15)), 40)
```
:::
::::

:::: exercise 突发式的生产者 {#ex-3-3} ★★★
系统起初为空，每 200 ms 同时到达 10 项。空闲的消费者会立即接手一项，其余的再入队。只统计等待的项。每项处理 15 ms 时，队列容量至少要多大，生产者才永远不会阻塞？如果每项处理 25 ms，情况会怎样？
::: solution
立即交接一项后，仍有 9 项必须等待。消费者在 $10\times15=150$ ms 内处理完这一批，早于 200 ms 时的下一次突发，所以 9 个位置就够了。真实线程调度时，消费者可能在生产者连续放入 10 项后才运行，那就需要 10 个位置。每项 25 ms 时，200 ms 内只能处理完 8 项，却有 10 项到达。没有背压时，队列每次突发后多出 2 项。平均到达率为每秒 50 项，超过了每秒 40 项的处理能力，任何有限容量都无法一直避免阻塞。
```check
def peak_waiting(service, bursts):
    free, starts = 0, []
    for b in range(bursts):
        for i in range(10):
            free = max(200*b, free) + service
            starts.append(free - service)
    return max(sum(1 for s in starts[:10*(b + 1)] if s > 200*b) for b in range(bursts))
same(peak_waiting(15, 20), 9)
same(peak_waiting(25, 20), 9 + 2*19)
holds(Rational(10*1000, 200) > Rational(1000, 25))
```
:::
::::

## 自测 {#quiz}

```quiz
? 每个阶段有一个工作者，处理时间固定为 30、50 和 20 ms。输入充足时，理想的稳态吞吐量是多少？
- [ ] 每秒 10 项
- [x] 每秒 20 项
- [ ] 每秒 33 项
> 最慢的阶段（每项 50 ms）决定了速率。

? 生产者以默认方式调用 `q.put(item)`，速度超过消费者。有界的 `queue.Queue` 满时会怎样？
- [x] 在队列满时阻塞生产者，使生产者放慢到消费者的节奏
- [ ] 使消费者变快
- [ ] 丢弃最旧的项
> 阻塞就会产生背压。使用无界队列时，持续的速度差可能耗尽内存。

? GPU 每 50 ms 取走一个批次，加载一个批次需要 200 ms。稳态下，平均有多少个批次正在加载？
- [ ] 1
- [ ] 2
- [x] 4
> 只计加载所用的时间。由 Little 定律得 $L=\lambda W=20\times0.2=4$。
```
