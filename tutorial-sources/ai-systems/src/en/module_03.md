---
title: Queues, pipelines and backpressure
part: 1
minutes: 80
needs: Module 1; Little's law (AI Module 10, "Measuring latency")
lead: Overlap the stages of a job with bounded queues, and keep a GPU fed.
goals:
  - Build a producer–consumer pipeline with a bounded queue, and explain backpressure
  - Find a pipeline's throughput and latency from its stages
  - Size a training input pipeline with Little's law
---

## Producers and consumers {#queues}

A **producer** makes items and a **consumer** uses them: a thread that reads and decodes images, and the training loop that eats batches of them. A **queue** between them lets each work at its own pace. Python has `queue.Queue` for threads and `asyncio.Queue` for tasks; both take a `maxsize`.

An unbounded queue hides a mismatch of speeds until memory runs out. A **bounded** queue makes the mismatch visible: when it is full, `put` blocks, so a producer that runs ahead is made to wait for its consumer. That waiting is **backpressure**: the slow end sets the pace, and the signal travels back along the chain to wherever the work starts. A full queue is not a fault; it is how the producer learns to slow down. A queue that is always empty, on the other hand, means the consumer is starved.

::: example An unbounded queue
A producer makes an item every 10 ms and a consumer takes 15 ms per item. The queue grows by $100-66.7\approx33.3$ items a second, about 2,000 after a minute and 120,000 after an hour, with the latency of the newest item growing as fast. With `maxsize=8`, the producer is held to the consumer's 66.7 items a second and at most 8 items wait.
```check
growth = Rational(1000, 10) - Rational(1000, 15)
rounds(growth, "33.3")
same(60*growth, 2000)
same(3600*growth, 120000)
```
:::

## Pipelines {#pipelines}

A **pipeline** chains stages with a queue between each pair, so that all the stages work at once on different items. In steady state every stage must pass items on at the same rate, so the slowest stage, the **bottleneck**, sets the **throughput**. An item that finds every stage free passes through in the sum of the stage times, the pipeline's **latency** when it is not loaded. Stages of 30, 50 and 20 ms give 20 items a second, set by the 50 ms stage, and a latency of 100 ms.

When items arrive faster than the bottleneck can serve them, bounded queues fill up and stay full. Throughput stays at 20 a second, and every place in a queue in front of the bottleneck holds one more item that must be served first: 50 ms more latency per place, and nothing gained. Large buffers in an overloaded system raise latency without raising throughput. To go faster, speed up the bottleneck, for instance by giving it two workers, which halves its time per item.

::: compute A three-stage pipeline
Each stage serves one item at a time, and there is room for `capacity` items between stages; a finished item stays in its stage until there is room after it. Items arrive every 60 ms, or as fast as the first stage can take them. Report the throughput and the mean latency over the second half of 400 items.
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

With one item every 60 ms the pipeline keeps up, nothing waits, and each item takes the 100 ms of its stages. Fed as fast as possible, the pipeline delivers 20 items a second whatever the room between stages, while each item's latency grows by 50 ms, one service of the bottleneck, for every extra place.

The same pipeline with real threads, for you to run. The first stage makes items as fast as it can pass them on, so it plays the part of the unlimited source.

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

One run on one machine gave 19.9 items a second with a latency of 171 ms for room 1, and 19.9 items a second with 322 ms for room 4, close to the simulation. `time.sleep` releases the GIL, so the threads overlap as real I/O would.

## Feeding the GPU {#feeding}

A training loop is a consumer whose time is expensive: a GPU waiting for data is wasted. **Little's law**, which [AI Module 10](../ai/module_10_EN.html#s12) derives for serving, says that in steady state the number of items in a system equals their arrival rate times the time each spends there, $L=\lambda W$. For an input pipeline, $\lambda$ is the rate at which the GPU takes batches and $W$ the time to load one, so $L$ is the number of batches that must be in preparation at once.

::: example Sizing the loaders
A GPU takes a batch every 50 ms, $\lambda=20$ batches a second, and a loader takes 200 ms to read and augment one. Then $L=20\times0.2=4$ batches must be in flight: at least four loader workers, plus a little prefetching to absorb batches that load slowly. With fewer, the GPU idles; with more, batches queue up and only memory is spent.
```check
lam = 1/Rational(5, 100)
same(lam, 20)
same(lam*Rational(2, 10), 4)
```
:::

PyTorch's `DataLoader` follows this design: `num_workers` processes load batches in parallel, each keeping `prefetch_factor` batches ready, and the training loop takes them from a bounded queue. Processes rather than threads are used because decoding and augmentation are often written in Python, which the GIL would serialise (Lesson 1).

## Elsewhere on this site {#elsewhere}

[AI Module 10](../ai/module_10_EN.html#s12) derives Little's law and applies it to serving, with latency percentiles and load tests. [Computer Science Fundamentals, Module 10](../cs/module_10_EN.html#s1) covers the scheduling of the threads and processes that run each stage.

## Exercises {#exercises}

:::: exercise How many loaders {#ex-3-1} ★
A training step takes 80 ms, and loading one batch takes 300 ms. How many batches must be in flight?
::: solution
$\lambda=1/0.08=12.5$ batches a second, so $L=12.5\times0.3=3.75$: four loaders, since a fraction of a worker cannot be started.
```check
same(1/Rational(8, 100)*Rational(3, 10), Rational(15, 4))
same(ceiling(Rational(15, 4)), 4)
```
:::
::::

:::: exercise Four stages {#ex-3-2} ★★
Stages take 10, 40, 25 and 15 ms. Find the throughput and the latency through an empty pipeline. What happens if the 40 ms stage gets a second worker?
::: solution
The 40 ms stage limits the throughput to 25 items a second, and the empty pipeline takes $10+40+25+15=90$ ms. With two workers the second stage passes on an item every 20 ms on average, so the 25 ms stage becomes the bottleneck: 40 items a second. The latency of one item stays 90 ms, because each item is still processed by one worker.
```check
same(1000/Rational(max(10, 40, 25, 15)), 25)
same(10 + 40 + 25 + 15, 90)
same(1000/Rational(max(10, 20, 25, 15)), 40)
```
:::
::::

:::: exercise A bursty producer {#ex-3-3} ★★★
A producer puts 10 items in a queue at once every 200 ms, and a consumer takes 15 ms per item. What is the smallest queue bound with which the producer never blocks? What changes if the consumer takes 25 ms per item?
::: solution
At the start of a burst the consumer takes one item at once, so 9 must wait: the bound must be at least 9. The consumer then clears the burst in $10\times15=150$ ms, before the next one at 200 ms, so the pattern repeats and 9 is enough. At 25 ms per item the consumer handles only 8 items in 200 ms while 10 arrive, so the queue grows by 2 items every burst and no bound is large enough: the average arrival rate of 50 a second exceeds the consumer's 40 a second, and backpressure must slow the producer down.
```check
same(10*15 <= 200, True)
same(200//25, 8)
holds(Rational(10*1000, 200) > Rational(1000, 25))
```
:::
::::

## Check yourself {#quiz}

```quiz
? A pipeline has stages of 30, 50 and 20 ms. What is its throughput?
- [ ] 10 items a second
- [x] 20 items a second
- [ ] 33 items a second
> The slowest stage, 50 ms per item, sets the rate.

? A producer is faster than its consumer. What does a bounded queue do that an unbounded one does not?
- [x] It blocks the producer when full, so the producer slows to the consumer's pace
- [ ] It makes the consumer faster
- [ ] It drops the oldest items
> That blocking is backpressure; an unbounded queue grows until memory runs out.

? A GPU takes a batch every 50 ms, and a batch takes 200 ms to load. How many batches must be in flight?
- [ ] 1
- [ ] 2
- [x] 4
> Little's law: $L=\lambda W=20\times0.2=4$.
```
