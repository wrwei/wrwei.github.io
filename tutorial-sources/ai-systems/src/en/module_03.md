---
title: Queues, pipelines and backpressure
part: 1
minutes: 80
needs: Module 1; Little's law ([AI Module 10](../ai/module_10_EN.html), "Measuring latency")
lead: Overlap work on different items with bounded queues, and size the input pipeline that feeds a GPU.
goals:
  - Build a producer–consumer pipeline with a bounded queue, and explain backpressure
  - Find a pipeline's throughput and latency from its stages
  - Size a training input pipeline with Little's law
---

## Producers and consumers {#queues}

A **producer** makes items and a **consumer** uses them. One thread might prepare batches of images for a training loop. A first-in, first-out **queue** lets their speeds differ for a while. Python provides [`queue.Queue`](https://docs.python.org/3/library/queue.html#queue.Queue) for threads and [`asyncio.Queue`](https://docs.python.org/3/library/asyncio-queue.html#asyncio.Queue) for tasks on one event loop. A positive `maxsize` bounds the number of items waiting in that queue. It excludes items in service and says nothing about their size in bytes. Zero or a negative value means unbounded.

If a producer stays faster than its consumer, an unbounded queue can exhaust memory. When a **bounded** queue is full, the default `q.put(item)` on a thread queue blocks the calling thread. On an asyncio queue, `await q.put(item)` suspends the task and lets the loop run other tasks. Calling `put_nowait` on a full queue instead raises `queue.Full` or `asyncio.QueueFull` respectively.

Making a producer wait for space is **backpressure**. It can propagate upstream as earlier queues fill. A full queue can be normal, and an empty one can mean that each item is used just in time. Measure how long the consumer waits for input to tell if it is starved.

::: example An unbounded queue
A producer makes an item every 10 ms and a consumer takes 15 ms per item. Ignoring start-up and rounding to whole items, the queue grows by $100-66.7\approx33.3$ items a second, about 2,000 after a minute and 120,000 after an hour. At the one-minute mark a new item waits about 30 s just for the 2,000 ahead of it. With `maxsize=8` and blocking puts, at most 8 items wait in the queue. In the long run the producer can pass on only about 66.7 items a second. It can also hold a finished item while waiting to put it.
```check
growth = Rational(1000, 10) - Rational(1000, 15)
rounds(growth, "33.3")
same(60*growth, 2000)
same(3600*growth, 120000)
same(60*growth*Rational(15, 1000), 30)
```
:::

## Pipelines {#pipelines}

A **pipeline** connects stages by queues so they can work on different items at once. Suppose each stage has one worker, service times are fixed, handoffs take no time and stages can overlap without contention. In steady state, with no losses and one output per input, all stages pass on items at the same average rate. The slowest stage, the **bottleneck**, limits that rate. With service times $t_k$ in milliseconds, the maximum **throughput** is $1000/\max_k t_k$ items a second. Stages of 30, 50 and 20 ms can therefore deliver 20 items a second. With slower input the rate falls to the arrival rate. An item that never waits has **latency** equal to the sum of the service times, 100 ms.

With unlimited input, the queue **before** the 50 ms stage fills. An extra item ahead of you there costs 50 ms, while the rate stays at 20 items a second. A larger buffer can absorb short bursts, but it cannot raise the bottleneck's capacity. Giving that stage two independent workers would raise its capacity to 40 items a second. Each item still takes 50 ms there. The 30 ms stage would now limit the pipeline to about 33.3 items a second.
```check
same(1000/Rational(max(30, 50, 20)), 20)
same(30 + 50 + 20, 100)
same(2*Rational(1000, 50), 40)
rounds(1000/Rational(max(30, 25, 20)), "33.3")
```

::: compute A three-stage pipeline
Each stage serves one item at a time. If there is a next stage, a finished item stays at its current stage until it can enter the next queue. The first `capacity` items need no extra wait for space. For later items, item `i` can enter once item `i - capacity` has **started** the next stage and freed a place. Use a positive integer capacity.

With a fixed arrival interval, latency starts at the scheduled arrival and includes any wait outside the first stage. With `interval=None`, the source makes items on demand and the clock starts when the first stage starts work. Measure the last 200 of 400 items. Their departures span 199 gaps, so divide 199 by the elapsed time in seconds to get throughput.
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

With one arrival every 60 ms, nothing waits and each item takes 100 ms. With unlimited input, all three capacities give 20 items a second after the pipeline fills. Let $c$ be each queue’s capacity. Only the queue before the bottleneck stays full between handoffs. When an item starts the first stage, the bottleneck is starting another item with $c$ more queued. The new item finishes its first 30 ms while the bottleneck is still busy. Counting the item in service, those queued and the new item itself, it takes $50(c+2)$ ms to leave the bottleneck and a further 20 ms to exit. Total latency is $120+50c$ ms.

Run the same pipeline with threads. The first stage makes items as fast as it can pass them on. Each downstream stage has a single consumer, so one end marker `DONE` can travel along the entire pipeline. The unbounded output queue is drained by the timing loop.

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

One run on a four-core machine with CPython 3.11 gave 19.9 items a second with a latency of 171 ms for room 1, and 19.9 items a second with 322 ms for room 4, close to the simulation. In CPython [`time.sleep` releases the GIL](https://github.com/python/cpython/blob/3.12/Modules/timemodule.c), so the waits can overlap. This experiment models waiting. CPU work in pure Python would still share the interpreter's GIL.

For asyncio tasks, replace the queues with `asyncio.Queue(capacity)` and use `await` on queue operations and on `asyncio.sleep`. Run the following as a standalone script.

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

One run on the same machine gave 19.6 items a second with latencies of 174 and 326 ms. One event loop can overlap these waits on a single thread. Actual timings vary with scheduling. Both scripts assume every worker finishes normally. If a worker fails before forwarding the marker, a downstream consumer can wait forever. A real pipeline must propagate errors and unblock its other workers.

## Feeding the GPU {#feeding}

A training loop consumes batches. If the next batch arrives late, the GPU waits. [**Little's law**](https://doi.org/10.1287/opre.9.3.383), used for serving in [AI Module 10](../ai/module_10_EN.html#s12), relates three long-run averages in a stable system. The time-average number of items present equals the arrival rate times the mean time spent there, $L=\lambda W$. Use the same boundary for all three quantities.

Count only batches actively being loaded. For a sustained rate $\lambda$ and a mean service time $W$ per batch, $L$ is the **average number of busy loaders** if each serves one batch at a time. If you also count batches waiting in a queue, include their waiting time in $W$.

::: example Sizing the loaders
A GPU needs a batch every 50 ms, or $\lambda=20$ batches a second. A loader spends 200 ms per batch reading and augmenting data. The target therefore requires $L=20\times0.2=4$ busy loaders on average. Four independent workers at full capacity could just keep up after a warm-up, with no margin for delays. Prefetching can absorb short variations. Extra workers may help if the storage and CPUs can support them. Measure GPU waiting time and memory use as you vary both settings.
```check
lam = 1/Rational(5, 100)
same(lam, 20)
same(lam*Rational(2, 10), 4)
same(4*2, 8)
```
:::

For a map-style dataset with automatic batching, PyTorch 2.9's [`DataLoader`](https://docs.pytorch.org/docs/2.9/data.html#torch.utils.data.DataLoader) loads in the main process when `num_workers=0`. A positive count starts worker processes, each of which can assemble a batch. This lets pure-Python transformations use separate interpreters and GILs (Module 1).

The [loader implementation](https://github.com/pytorch/pytorch/blob/v2.9.0/torch/utils/data/dataloader.py) limits the number of tasks it requests in advance. With four workers and `prefetch_factor=2`, the window is `num_workers × prefetch_factor` or eight batch tasks. Some may be waiting for a worker, some loading and some ready. Only four can be loading at once, and there is no guarantee that eight batches are ready. Consuming results makes room for further requests. This limit on outstanding work provides backpressure.

## Elsewhere on this site {#elsewhere}

[AI Module 10](../ai/module_10_EN.html#s12) applies Little's law to serving, with latency percentiles and load tests. [Computer Science Fundamentals, Module 10](../cs/module_10_EN.html#s1) covers scheduling the threads and processes that run each stage.

[Control Theory, Module 1](../control/module_01_EN.html#loops) models a growing queue. With 90 requests arriving each second and six replicas each serving 10, the backlog increases by 30 a second, or 1,800 in a minute. The module's integral controller oscillates in that model. [Module 12](../control/module_12_EN.html#compare) compares autoscalers using metrics delayed by 10 s and new replicas that first serve 31 s after being requested. For a step from 60 to 90 requests a second, the simulated model predictive controller's queue peaked at 1,252. The simplified Kubernetes autoscaler with a 70% utilisation target kept spare capacity and peaked at 59 on that run.

## Exercises {#exercises}

:::: exercise How many loaders {#ex-3-1} ★
A training step needs one batch every 80 ms. Loading a batch takes 300 ms. At the target rate, how many batches are actively loading on average? What is the minimum number of independent workers, each loading one batch at a time?
::: solution
The rate is $\lambda=1/0.08=12.5$ batches a second. The mean number in service is $L=12.5\times0.3=3.75$. A worker can be busy for only part of the time, but we need at least four workers to supply that average.
```check
same(1/Rational(8, 100)*Rational(3, 10), Rational(15, 4))
same(ceiling(Rational(15, 4)), 4)
```
:::
::::

:::: exercise Four stages {#ex-3-2} ★★
Four stages with one worker each take 10, 40, 25 and 15 ms per item. Find the maximum steady throughput and the latency through an empty pipeline. What changes if the 40 ms stage gets a second independent worker?
::: solution
The 40 ms stage limits throughput to 25 items a second. Traversing the empty pipeline takes $10+40+25+15=90$ ms. Two workers at the second stage could handle 50 items a second, so the 25 ms stage becomes the bottleneck at 40 items a second. The unloaded latency stays 90 ms because one worker still spends 40 ms on each item at the second stage.
```check
same(1000/Rational(max(10, 40, 25, 15)), 25)
same(10 + 40 + 25 + 15, 90)
same(2*Rational(1000, 40), 50)
same(1000/Rational(max(10, 20, 25, 15)), 40)
```
:::
::::

:::: exercise A bursty producer {#ex-3-3} ★★★
A burst of 10 items arrives every 200 ms, starting with an empty system. An idle consumer takes one immediately, before the rest enter the queue. Count only waiting items. If service takes 15 ms per item, what is the smallest queue capacity that never blocks the producer? What changes at 25 ms per item?
::: solution
With immediate handoff, 9 items must wait. The consumer clears the burst in $10\times15=150$ ms, before the next one at 200 ms. So 9 places suffice. In a threaded program the consumer might run only after all 10 puts, in which case all 10 need space. At 25 ms per item, only 8 finish in 200 ms while 10 arrive. Without backpressure the queue grows by 2 per burst. No finite capacity suffices indefinitely because the average arrival rate of 50 a second exceeds the service rate of 40 a second.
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

## Check yourself {#quiz}

```quiz
? With one worker per stage, fixed times of 30, 50 and 20 ms, and ample input, what is the ideal steady throughput?
- [ ] 10 items a second
- [x] 20 items a second
- [ ] 33 items a second
> The slowest stage, 50 ms per item, sets the rate.

? A producer uses `q.put(item)` with default settings and outpaces the consumer. What does a bounded `queue.Queue` do when full?
- [x] It blocks the producer when full, so the producer slows to the consumer's pace
- [ ] It makes the consumer faster
- [ ] It drops the oldest items
> Blocking applies backpressure. With an unbounded queue, a sustained mismatch can exhaust memory.

? A GPU consumes one batch every 50 ms. A batch takes 200 ms to load. In steady state, how many batches are actively loading on average?
- [ ] 1
- [ ] 2
- [x] 4
> Count only time spent loading. Little's law gives $L=\lambda W=20\times0.2=4$.
```
