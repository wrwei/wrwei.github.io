---
title: Common mistakes
lead: Diagnose the errors that most often make concurrent or parallel code slow or wrong.
---

## Concurrency in practice {#part1}

- **Add threads to speed up pure-Python computation.** The GIL lets one thread run Python bytecode at a time: four threads counted primes in 1.43 s against 1.41 s for one. Use processes. See [Module 1](module_01_EN.html#models).
- **Read Amdahl's limit as a target.** With 99% of the work parallel, 64 cores give a speed-up of 39, not 64, and the limit of 100 is never reached. See [Module 1](module_01_EN.html#limits).
- **Assume `x = x + 1` is one step.** It is a load, an add and a store; in 18 of the 20 interleavings of two increments, an update is lost. See [Module 2](module_02_EN.html#interleavings).
- **Expect bit-identical sums from atomic additions.** Their order changes from run to run: 100 orders of the same 1,000 numbers gave 20 different sums. See [Module 2](module_02_EN.html#ai).
- **Enlarge a queue to make a pipeline faster.** The bottleneck sets the throughput; each extra place before it only adds latency, 50 ms in the example. See [Module 3](module_03_EN.html#pipelines).
- **Put an unbounded queue between a fast producer and a slow consumer.** It grows by 33 items a second in the example until memory runs out; bound it, and let backpressure slow the producer. See [Module 3](module_03_EN.html#queues).
