---
title: Glossary
lead: Look up the terms used in the lessons.
---

## Concurrency {#concurrency}

| Term | Meaning |
|---|---|
| Process | A running program with its own memory. |
| Thread | A sequence of instructions scheduled within a process, sharing the process's memory. |
| Global interpreter lock (GIL) | The lock a CPython thread must hold to run Python bytecode, so that one thread runs Python code at a time. |
| Free-threaded build | An optional CPython build without the GIL, experimental in Python 3.13 and supported since 3.14. |
| asyncio | Python's library for running many tasks in one thread; each task can give up control only at an `await`. |
| Event loop | The loop that resumes whichever asyncio task is ready to continue. |
| Speed-up | The time on one worker divided by the time on $p$ workers. |
| Amdahl's law | The speed-up of a fixed problem, limited by the part that cannot be shared. |
| Gustafson's law | The scaled speed-up when the problem grows with the number of workers. |
| Interleaving | One order in which the steps of several threads can run. |
| Race condition | A result that depends on the interleaving. |
| Lost update | An update overwritten by another thread that loaded the old value. |
| Atomic operation | An operation that no other thread can observe half done. |
| Compare-and-swap (CAS) | An atomic instruction that writes a new value only if the location still holds the expected one. |
| Fetch-and-add | An atomic instruction that adds to a location and returns its old value. |
| Lock-free | Guaranteeing that some thread always completes its operation, whatever the others do, so that a paused thread cannot stop the others. |
| Store buffer | A queue in which a core holds its stores while later loads go ahead. |
| Memory model | The rules for when one thread's writes become visible to another. |
| Happens-before | The ordering, created by locks, atomics and thread start and join, that guarantees visibility. |
| Hogwild! | Lock-free asynchronous gradient descent whose threads read and update shared parameters without locks, tolerating stale and conflicting updates. |
| Producer and consumer | The thread or task that makes items, and the one that uses them. |
| Bounded queue | A queue with a maximum size, whose `put` blocks when full. |
| Backpressure | The slowing of a producer by a full queue, travelling back along a pipeline. |
| Pipeline | Stages joined by queues, all working at once on different items. |
| Bottleneck | The slowest stage, which sets a pipeline's throughput. |
| Throughput | Items completed per unit of time. |
| Latency | The time one item takes from entering to leaving. |
| Little's law | In steady state, the average number of items in a system equals their arrival rate times the average time each spends there. |

## Inside the GPU {#gpu}

| Term | Meaning |
|---|---|
| Kernel | A function that a GPU runs on many threads at once. |
| Grid and block | All the threads of a kernel launch, and the groups of them that each run on one SM. |
| Streaming multiprocessor (SM) | One of a GPU's processors, with its own arithmetic units, registers and shared memory. |
| Warp | 32 threads that issue the same instruction together. |
| Lane | One of the 32 thread positions of a warp. |
| SIMT | Single instruction, multiple threads: the warp's way of running. |
| Register | The fastest storage, private to one thread. |
| Shared memory | Fast on-chip memory shared by the threads of a block and managed by the kernel. |
| Global memory | The GPU's large main memory (HBM), visible to all threads. |
| Tensor core | A unit that multiplies small matrices in one instruction. |
| Sector | The 32-byte unit in which global memory is read. |
| Coalesced access | A warp's loads that fall in as few sectors as possible. |
| Branch divergence | Threads of one warp taking different paths, which the warp runs in turn, with the other path's threads idle. |
| Occupancy | Resident warps as a fraction of the most an SM can hold. |
| Arithmetic intensity | FLOPs per byte moved to or from memory. |
| Tiling | Splitting operands into tiles kept in fast memory, so that each number fetched is reused. |
| Kernel fusion | Running several operations as one kernel, so that intermediates stay in fast memory. |
| Warm-up | Runs made before timing, to pay one-off costs such as compilation and first-touch of memory. |
| Synchronisation (timing) | Waiting for queued GPU work to finish before reading the clock. |
| Interquartile range | The spread from the 25th to the 75th percentile. |
| Bootstrap | Estimating an interval by resampling the data with replacement. |
| Model FLOPs utilisation (MFU) | The model's FLOPs per second as a fraction of the hardware's peak. |
| Hardware FLOPs utilisation | All FLOPs actually run, including recomputation, as a fraction of the peak. |
| Profile | A timeline of the kernels, launches, copies and communication of a run. |

## Communication and the whole step {#communication}

| Term | Meaning |
|---|---|
| Collective | A standard pattern of communication among many ranks. |
| Rank | One process, usually one GPU, taking part in a collective. |
| Broadcast | One rank's data copied to all ranks. |
| Reduce | The ranks' data summed onto one rank. |
| All-reduce | The ranks' data summed, with the sum on every rank. |
| All-gather | Every rank ending with every rank's piece. |
| Reduce-scatter | The ranks' data summed, with each rank keeping one piece of the sum. |
| All-to-all | Every rank sending a different piece to every other rank. |
| Latency ($\alpha$) | The fixed cost of starting a message. |
| Bandwidth ($\beta$) | The rate at which a link moves bytes. |
| Ring all-reduce | An all-reduce in $2(p-1)$ steps in which each rank sends pieces to its neighbour. |
| Tree all-reduce | An all-reduce that sums pairs of ranks, then pairs of pairs, up to one rank, and broadcasts back down. |
| Hierarchical all-reduce | An all-reduce done in stages, inside servers over fast links and between servers over the network. |
| NCCL | NVIDIA's library of collectives for GPUs, which chooses an algorithm, such as a ring or a tree, for each call. |
| NVLink | NVIDIA's fast link between the GPUs of a server. |
| InfiniBand | A network used between servers in GPU clusters. |
| Overlap | Communication running at the same time as computation, so that it adds no time. |
| Exposed communication | The part of the communication that overlap does not hide, which adds to the step. |
| Critical path | The chain of steps that sets the total time; work on it cannot be hidden. |
| Micro-batch | The slice of a replica's batch processed in one forward and backward pass; gradients are summed over several before the update. |
| Gradient accumulation | Summing the gradients of several micro-batches before one update. |
| ZeRO-1 | Data parallelism with the optimiser states sharded across the replicas. |
| ZeRO-2 | ZeRO-1 with the gradients sharded as well, so that each micro-batch reduce-scatters its gradients. |
| Sequence parallelism | Splitting along the sequence the activations that tensor parallelism leaves on every GPU of its group, such as the inputs of the norms. |
| Activation checkpointing | Storing only each layer's input and recomputing the layer during the backward pass: less memory for a third more compute. |
| Pipeline bubble | The idle time while a pipeline fills and drains. |
| One-forward-one-backward schedule | A pipeline schedule in which each stage, once the pipeline is full, alternates one micro-batch's forward pass with an earlier one's backward pass, so that the first stage holds at most $p$ micro-batches. |
| Layout | The split of a run's GPUs into data-, tensor- and pipeline-parallel groups, written DP × TP × PP. |
