---
title: Common mistakes
lead: When a calculation and a measurement disagree, check the workload, the clock and the hardware assumptions in that order.
---

## Concurrency in practice {#part1}

- **Choose a worker count before identifying the work.** In a GIL-enabled CPython interpreter, threads can overlap waits. A loop running Python bytecode may benefit from separate processes if the saved work outweighs start-up and data transfer. Check which parts of a native library release the GIL. [Compare the same workload](module_01_EN.html#models).
- **Use the serial limit as a prediction.** Suppose 99% of the time on one worker can be divided perfectly. With 64 workers the ideal fixed-work speed-up is $1/(0.01+0.99/64)\approx39.3$. The limit of 100 assumes arbitrarily many workers. [Identify the right time fraction](module_01_EN.html#limits).
- **Turn a schedule count into a probability.** In the load–add–store model, 18 of 20 legal schedules lose an increment. A 90% loss probability would require an assumption about the distribution of schedules. [Try both loads first](module_02_EN.html#interleavings).
- **Expect atomic additions to reproduce every bit.** Even if each operation succeeds, floating-point rounding depends on addition order. The simulation produced 20 distinct sums across 100 orders of the same 1,000 values. [Check the reduction order](module_02_EN.html#ai).
- **Use Little's law on a growing backlog.** When 100 items arrive each second and the consumer can handle about 66.7, roughly 2,000 items build up in a minute. A steady-state mean waiting time for that unbounded queue is unavailable. [Check the admitted rate](module_03_EN.html#queues).
- **Add queue slots to speed up a saturated stage.** A stage taking 50 ms per item has capacity 20 items/s. An extra item waiting ahead of yours adds 50 ms there. Empty slots alone add no delay. [Vary the buffer capacity](module_03_EN.html#pipelines).

## Inside the GPU {#part2}

- **Count only the requested words.** With stride eight, 32 lanes loading distinct four-byte words touch 32 sectors. The useful share is $128/(32\times32)=12.5\%$. To estimate HBM traffic, also account for caching. [Try a misaligned start](module_04_EN.html#coalescing).
- **Optimise occupancy alone.** More resident warps may help hide latency. Reducing register use can also force spills or reduce reuse. [Check which resource limits residency](module_04_EN.html#occupancy), then measure elapsed time.
- **Turn a traffic ratio into a speed-up.** Three bf16 passes over the same array move 12 bytes per element in the example. A fused pass moves four. A threefold time reduction would additionally require both kernels to sustain the same bandwidth with negligible other costs. [Count the reads and writes](module_05_EN.html#fusion).
- **Stop the clock as soon as the host call returns.** The host can return after 0.02 ms while device work takes 5 ms. Choose the relevant stream and wait for completion at the measurement boundary. [Check the timer](module_06_EN.html#timers).
- **Mix up the statistics.** In the timing lab, the ratio of means is 1.301, the ratio of medians is 1.263 and the median of paired ratios is 1.255. State which quantity you report and preserve the pairs when resampling. [Inspect the warm-up and outlier](module_06_EN.html#variation).

## Communication and the whole step {#part3}

- **Pick a collective by bandwidth alone.** At 64 ranks and 5 μs per round, the ring spends 630 μs on start-up and the simple tree spends 60 μs. At three ranks each pays four start-ups. [Move the crossover](module_07_EN.html#alpha-beta).
- **Use a bidirectional peak for a one-way transfer.** A link advertised at 900 GB/s summed across equal directions provides at most 450 GB/s each way. A hierarchy also needs enough independent links for concurrent transfers. [Map the ranks to servers](module_07_EN.html#links).
- **Assume all simultaneous work is hidden.** In the basic tensor-parallel layout the next operation depends on the reduction. Eight-way tensor parallelism adds 3.34 s to 8.61 s of compute in this model. [Trace the dependencies](module_08_EN.html#communication).
- **Hide a reduction behind all accumulated micro-batches.** Here the accumulated gradients are ready bucket by bucket only in the last backward pass. Cap potential overlap by that window and account for the weight all-gather after the update. [Check the schedule](module_08_EN.html#communication).
- **Rank layouts before checking memory.** At the defaults, pure data parallelism predicts 59.2% MFU but needs 83.9 GB against a 72 GB budget. Even a layout within that budget needs a check of omitted buffers and peak allocations. [Compare feasible candidates](module_08_EN.html#layouts).
