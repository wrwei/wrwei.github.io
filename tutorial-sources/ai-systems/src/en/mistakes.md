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

## Inside the GPU {#part2}

- **Let neighbouring threads read far-apart addresses.** With a stride of 8 words or more, every lane of a warp fetches its own sector: 12.5% of the bytes fetched are used. See [Module 4](module_04_EN.html#coalescing).
- **Chase occupancy for its own sake.** It helps kernels that hide memory latency; a good matrix product runs at low occupancy and wins by reuse. See [Module 4](module_04_EN.html#occupancy).
- **Run a chain of elementwise operations as separate kernels.** Each one reads and writes all its data; three unfused operations move three times the bytes of one fused kernel. See [Module 5](module_05_EN.html#fusion).
- **Time GPU work without synchronising.** The timer measures the launch, not the kernel: 0.02 ms instead of 5 ms in the example. See [Module 6](module_06_EN.html#timers).
- **Report the mean of a few timings, or the first one.** One interrupted call pulled the speed-up from the means up to 1.30, against 1.26 from the medians, and the first calls alone gave 1.20. Use paired runs and the median. See [Module 6](module_06_EN.html#variation).

## Communication and the whole step {#part3}

- **Use a ring all-reduce for many tiny messages.** Its latency grows with the number of ranks: on 64 GPUs it pays 630 μs in latencies alone, against 60 μs for a tree. See [Module 7](module_07_EN.html#alpha-beta).
- **Funnel a collective through one network card per server.** A single ring through 32 GPUs in 4 servers sends between servers through only 4 of their 32 network cards: 77.5 ms for 2 GB in the model, against 15.3 ms for a hierarchical all-reduce. See [Module 7](module_07_EN.html#links).
- **Count tensor-parallel communication as if it overlapped.** In a basic implementation it sits on the critical path; in the example it added 3.34 s to 8.61 s of compute. See [Module 8](module_08_EN.html#communication).
- **Count the gradient all-reduce as hidden when gradients accumulate.** Only the last micro-batch's backward pass can hide it, and with sharded optimiser states only its reduce-scatter half, since the all-gather follows the update. With 16 micro-batches the window is 0.417 s of 10 s of compute in Exercise 8.1. See [Module 8](module_08_EN.html#communication).
- **Pick a layout by its predicted step time without checking memory.** Pure data parallelism had the highest predicted MFU, 59.2%, but with only its optimiser states sharded it needs 83.9 GB, against a budget of 72 GB. See [Module 8](module_08_EN.html#memory).
