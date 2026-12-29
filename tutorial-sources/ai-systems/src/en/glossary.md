---
title: Glossary
lead: Look up the terms used in the lessons.
---

## Concurrency {#concurrency}

| English | 中文 | Meaning |
|---|---|---|
| Process | 进程 | A running instance of a program with its own virtual address space. Processes can explicitly share memory. |
| Thread | 线程 | A sequence of instructions scheduled within a process, sharing the process's memory. |
| Global interpreter lock (GIL) | 全局解释器锁（GIL） | In a GIL-enabled CPython interpreter, a thread needs this lock to execute Python bytecode. Native extensions may release it during computation. |
| Free-threaded build | 自由线程构建 | A [CPython build](https://docs.python.org/3/howto/free-threading-python.html) that can run with the GIL disabled. An incompatible extension can enable the GIL again. |
| asyncio | asyncio | Python's library for asynchronous I/O. Tasks on an event loop cooperate by suspending. An `await` on an already available result need not yield. |
| Event loop | 事件循环 | Runs ready callbacks and resumes suspended tasks when their waits complete. Blocking the loop delays other tasks. |
| Speed-up | 加速比 | Elapsed time on one worker divided by elapsed time for the same work on $p$ workers. |
| Amdahl's law | 阿姆达尔定律 | The speed-up of a fixed problem, limited by the part that cannot be shared. |
| Gustafson's law | 古斯塔夫森定律 | Scaled speed-up when the parallel workload grows with the number of workers under a fixed time budget. |
| Karp–Flatt metric | Karp–Flatt 指标 | The effective serial fraction obtained by fitting the fixed-work speed-up equation to a measurement. |
| Interleaving | 交错 | A sequence of steps that preserves each participating thread's own order in the model. |
| Race condition | 竞态条件 | A timing or ordering dependence that can violate a correctness requirement. |
| Data race | 数据竞争 | In C++, conflicting potentially concurrent accesses with at least one non-atomic access and no happens-before ordering. A data race gives undefined behaviour. |
| Lost update | 丢失的更新 | An update overwritten by another thread that loaded the old value. |
| Atomic operation | 原子操作 | An operation that appears indivisible to other participants within its scope. A sequence of atomic operations may still interleave. |
| Compare-and-swap (CAS) | 比较并交换（CAS） | An atomic conditional update. Strong CAS succeeds on a match. Weak CAS may also fail spuriously. |
| Fetch-and-add | 取并加 | Atomically add to a location and return the old value. |
| Lock-free | 无锁 | System-wide progress. If threads keep taking steps on pending operations, some operation must complete. Individual threads can starve. |
| Wait-free | 无等待 | Every operation finishes in a finite number of its own steps regardless of other threads’ progress. |
| Store buffer | 存储缓冲区 | Hardware that can hold a core's pending writes while later instructions proceed, subject to ordering rules. |
| Memory model | 内存模型 | Rules specifying which values a read may observe in a concurrent execution. |
| Happens-before | 先行发生 | In C++, a transitive ordering built from sequencing within threads and synchronisation across threads. A relaxed atomic access alone does not publish unrelated writes. |
| Hogwild! | Hogwild! | An asynchronous stochastic gradient method where workers can update shared parameters without locking the whole vector. Its analysis relies on assumptions such as sparse conflicts. |
| Producer and consumer | 生产者与消费者 | The thread or task that makes items, and the one that uses them. |
| Bounded queue | 有界队列 | A queue with a capacity limit. When full, a blocking `put` waits for space. Other APIs may reject the item. |
| Backpressure | 背压 | A downstream capacity limit forces upstream stages to slow down or stop submitting work. |
| Pipeline | 流水线 | A sequence of stages that can process different items concurrently. |
| Bottleneck | 瓶颈 | A stage or resource whose capacity limits sustainable throughput. |
| Throughput | 吞吐量 | Items completed per unit of time. |
| Latency | 延迟 | The time one item takes from entering to leaving. |
| Little's law | Little 定律 | With stable long-run averages, mean occupancy equals admitted rate times mean time in the same system. |

## Inside the GPU {#gpu}

| English | 中文 | Meaning |
|---|---|---|
| Kernel | 核函数 | A function launched on a GPU grid. Hardware can schedule its blocks in several waves. |
| Grid and block | 网格与线程块 | A CUDA grid consists of blocks. All threads of an ordinary block execute on one SM. |
| Streaming multiprocessor (SM) | 流式多处理器（SM） | One of a GPU's processors, with its own arithmetic units, registers and shared memory. |
| Warp | 线程束 | A group of 32 CUDA threads. A warp instruction can operate on a subset of active lanes. |
| Lane | 通道 | One of the 32 thread positions of a warp. |
| SIMT | SIMT | Single instruction, multiple threads. Hardware issues an instruction to active lanes, while each thread keeps its own state. |
| Register | 寄存器 | Fast on-chip storage allocated to a thread. Values that spill may need memory accesses. |
| Shared memory | 共享内存 | Fast on-chip memory shared by the threads of a block and managed by the kernel. |
| Global memory | 全局内存 | A device-wide memory address space, typically backed by GPU DRAM such as HBM. Caches can satisfy some requests. |
| Tensor core | 张量核心 | A hardware unit that accelerates matrix multiply-accumulate operations for supported shapes and data types. |
| Sector | 扇区 | The 32-byte unit used to count coalesced requests in this CUDA model. Cache behaviour determines traffic to HBM. |
| Coalesced access | 合并访问 | Combining the lanes' requests into as few memory transactions as possible for that access. |
| Branch divergence | 分支发散 | Threads of a warp follow different paths. Some instructions execute with lanes masked off. |
| Occupancy | 占用率 | Resident warps divided by the SM's maximum warp count. Eligibility to issue an instruction is a separate question. |
| Arithmetic intensity | 算术强度 | Floating-point operations per byte transferred at a specified level of the memory hierarchy. |
| Roofline ridge point | 屋顶线拐点 | Where peak compute throughput and the bandwidth roof meet. Its intensity is peak FLOP/s divided by bytes/s. |
| Tiling | 分块 | Work on small subarrays so data in fast memory can be reused across operations. |
| Kernel fusion | 核函数融合 | Combine operations in one kernel to avoid writing some intermediate results back to memory. Register demand can rise. |
| Warm-up | 预热 | Preliminary runs that absorb one-off costs such as compilation before steady-state timing. |
| Synchronisation (timing) | 同步（计时） | Waiting for the relevant work to complete. A host timer needs well-defined start and end boundaries. |
| Interquartile range | 四分位距 | The 75th percentile minus the 25th percentile. |
| Bootstrap | 自助法 | Repeatedly resample observational units with replacement to estimate sampling variation. Keep matched timings paired. |
| Model FLOPs utilisation (MFU) | 模型 FLOPs 利用率（MFU） | Useful model FLOPs per second divided by aggregate peak FLOP/s at the chosen precision. |
| Hardware FLOPs utilisation | 硬件 FLOPs 利用率 | Executed FLOPs per second, including recomputation, divided by the matching aggregate peak rate. |
| Profile | 性能剖析 | A timeline of the kernels, launches, copies and communication of a run. |

## Communication and the whole step {#communication}

| English | 中文 | Meaning |
|---|---|---|
| Collective | 集合通信 | An operation defined across a group of participants. They must agree on the order and compatible arguments. |
| Rank | 进程编号 | A participant's integer identifier in a communication group. The labs typically associate one process with each device. |
| Broadcast | 广播 | One rank's data copied to all ranks. |
| Reduce | 归约（reduce） | Combine the ranks' contributions with an operation such as sum, delivering the result to one designated rank. |
| All-reduce | 全归约 | A reduction whose result reaches every rank. To average equally weighted contributions with a sum, divide by the rank count. |
| All-gather | 全收集 | Collect rank-ordered pieces into the complete buffer on every rank. |
| Reduce-scatter | 归约散发 | Reduce across ranks and give each rank a distinct shard of the result. |
| All-to-all | 全交换 | Each participant contributes separate pieces for the destinations in its group, including itself. |
| Latency ($\alpha$) | 延迟（$\alpha$） | The fixed cost of starting a message. |
| Bandwidth ($\beta$) | 带宽（$\beta$） | The rate at which a link moves bytes. |
| Crossover size | 交叉消息大小 | A positive message size where two cost models predict the same time. Such a size need not exist. |
| Ring all-reduce | 环形 all-reduce | Here a neighbour exchange in $2(p-1)$ rounds on $p$ ranks, split into reduce-scatter and all-gather. |
| Tree all-reduce | 树形 all-reduce | An all-reduce that sums pairs of ranks, then pairs of pairs, up to one rank, and broadcasts back down. |
| Hierarchical all-reduce | 分层 all-reduce | An all-reduce done in stages, inside servers over fast links and between servers over the network. |
| NCCL | NCCL | NVIDIA's [collective communication library](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html) for GPUs. Algorithms and protocols can vary with hardware and message size. |
| NVLink | NVLink | An NVIDIA interconnect used for high-bandwidth communication between supported devices. |
| InfiniBand | InfiniBand | A network used between servers in GPU clusters. |
| Overlap | 重叠 | Parts of communication and computation run concurrently. Contention and dependencies can limit the time saved. |
| Exposed communication | 暴露的通信 | Communication time that remains on the critical path after accounting for overlap. |
| Critical path | 关键路径 | A longest dependency chain in a schedule. Shortening one may leave another equally long chain. |
| Micro-batch | 微批量（micro-batch） | Part of a replica's batch processed in one forward and backward pass. |
| Gradient accumulation | 梯度累积 | Combine gradients across micro-batches before an update. Weight by the actual counts if sizes differ and the goal is a per-token mean. |
| Data parallelism (DP) | 数据并行 | Replicas process different data and combine gradients for the same update. |
| ZeRO-1 | ZeRO-1 | Data parallelism with the optimiser states sharded across the replicas. |
| Tensor parallelism (TP) | 张量并行 | Split operations within a layer across devices and exchange partial results. |
| ZeRO-2 | ZeRO-2 | Shard gradients as well as optimiser states across data-parallel replicas. The schedule determines how often to communicate. |
| Pipeline parallelism (PP) | 流水线并行 | Assign successive groups of layers to stages that process different micro-batches concurrently. |
| Sequence parallelism | 序列并行 | Splitting along the sequence the activations that tensor parallelism leaves on every GPU of its group, such as the inputs of the norms. |
| Activation checkpointing | 激活检查点 | Save selected activations and regenerate others during backpropagation. The cost depends on which operations are repeated. |
| Pipeline bubble | 流水线气泡 | The idle time while a pipeline fills and drains. |
| One-forward-one-backward schedule | 一前一后调度 | After warm-up, alternate forward and backward work. In the balanced, non-interleaved schedule the first of $p$ stages holds at most $p$ micro-batches of activations at a time. |
| Layout | 布局 | The split of a run's GPUs into data-, tensor- and pipeline-parallel groups, written DP × TP × PP. |
