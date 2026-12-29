---
title: 术语表
lead: 查阅课程中使用的术语。
---

## 并发 {#concurrency}

| English | 中文 | 含义 |
|---|---|---|
| Process | 进程 | 程序的一次运行实例，拥有自己的虚拟地址空间。进程之间可以显式共享内存。 |
| Thread | 线程 | 在进程内被调度的一串指令，与进程共享内存。 |
| Global interpreter lock (GIL) | 全局解释器锁（GIL） | 在启用 GIL 的 CPython 解释器中，线程执行 Python 字节码需要持有这把锁。原生扩展可以在计算期间释放它。 |
| Free-threaded build | 自由线程构建 | 可在关闭 GIL 的情况下运行的 [CPython 构建版本](https://docs.python.org/3/howto/free-threading-python.html)。不兼容的扩展可能使 GIL 重新启用。 |
| asyncio | asyncio | Python 的异步 I/O 库。同一事件循环中的任务通过挂起进行协作。对已经就绪的结果执行 `await` 未必会交出控制权。 |
| Event loop | 事件循环 | 运行就绪的回调，并在等待结束时恢复挂起的任务。阻塞事件循环会拖慢其他任务。 |
| Speed-up | 加速比 | 单个工作者的耗时除以 $p$ 个工作者完成同一工作量的耗时。 |
| Amdahl's law | 阿姆达尔定律 | 固定规模问题的加速比，它受不能分摊的部分限制。 |
| Gustafson's law | 古斯塔夫森定律 | 在用时预算固定、并行部分的工作量随工作者数量增长时计算的扩展加速比。 |
| Karp–Flatt metric | Karp–Flatt 指标 | 把实测加速比代入固定工作量的加速公式反推得到的等效串行比例。 |
| Interleaving | 交错 | 在本模型中保持每个参与线程内部顺序的一种步骤排列。 |
| Race condition | 竞态条件 | 程序正确性依赖于时序或执行次序，某些时序可能使结果出错。 |
| Data race | 数据竞争 | 在 C++ 中，可能并发的冲突访问之间没有先行发生关系，且至少有一次是非原子访问。数据竞争导致未定义行为。 |
| Lost update | 丢失的更新 | 被另一个读取了旧值的线程覆盖掉的更新。 |
| Atomic operation | 原子操作 | 对作用范围内的其他参与者而言不可分割的操作。多个原子操作之间仍可能交错。 |
| Compare-and-swap (CAS) | 比较并交换（CAS） | 有条件的原子更新。强 CAS 在值匹配时成功，弱 CAS 即使匹配也可能出现伪失败。 |
| Fetch-and-add | 取并加 | 以原子方式为指定位置的值加上一个数，并返回旧值。 |
| Lock-free | 无锁 | 保证系统整体取得进展。如果线程持续推进待完成的操作，必有某个操作完成。个别线程仍可能长期得不到完成机会。 |
| Wait-free | 无等待 | 不论其他线程进展如何，每个操作都能在自身执行有限步后完成。 |
| Store buffer | 存储缓冲区 | 暂存处理器核心待完成写入的硬件。只要符合内存顺序规则，后续指令就能继续执行。 |
| Memory model | 内存模型 | 规定并发执行中读取操作允许观察到哪些值的一组规则。 |
| Happens-before | 先行发生 | 在 C++ 中，由线程内的先后次序和线程间同步建立的传递关系。单独一次宽松原子访问无法发布其他无关写入。 |
| Hogwild! | Hogwild! | 一种异步随机梯度方法，工作者无需锁住整个向量就能更新共享参数。相关分析依赖冲突稀少等假设。 |
| Producer and consumer | 生产者与消费者 | 产生数据项的线程或任务，以及使用这些数据项的线程或任务。 |
| Bounded queue | 有界队列 | 有容量上限的队列。队列满时，阻塞式 `put` 等待空位，其他接口也可能拒绝入队。 |
| Backpressure | 背压 | 下游容量受限，迫使上游阶段减速或暂停提交工作。 |
| Pipeline | 流水线 | 可以同时处理不同数据项的一系列阶段。 |
| Bottleneck | 瓶颈 | 容量限制了可持续吞吐量的阶段或资源。 |
| Throughput | 吞吐量 | 单位时间内完成的项数。 |
| Latency | 延迟 | 一项从进入到离开所用的时间。 |
| Little's law | Little 定律 | 长期平均值稳定时，系统内的平均项数等于实际进入速率乘以同一系统内的平均停留时间。 |

## GPU 内部 {#gpu}

| English | 中文 | 含义 |
|---|---|---|
| Kernel | 核函数 | 在 GPU 网格上启动的函数。硬件可以分多批调度线程块。 |
| Grid and block | 网格与线程块 | CUDA 网格由线程块组成，普通线程块的所有线程在同一个 SM 上执行。 |
| Streaming multiprocessor (SM) | 流式多处理器（SM） | GPU 的处理器之一，有自己的算术单元、寄存器和共享内存。 |
| Warp | 线程束 | 由 32 个 CUDA 线程组成的组。线程束的一条指令可以只在部分活跃通道上执行。 |
| Lane | 通道 | 线程束中 32 个线程位置之一。 |
| SIMT | SIMT | 单指令多线程。硬件向活跃通道发出一条指令，各线程保有各自的状态。 |
| Register | 寄存器 | 分配给线程的高速片上存储。寄存器溢出可能导致额外访存。 |
| Shared memory | 共享内存 | 由一个线程块的线程共享、由内核管理的快速片上内存。 |
| Global memory | 全局内存 | 设备范围内的内存地址空间，通常由 HBM 等 GPU 动态存储器提供后备存储。部分请求可由缓存满足。 |
| Tensor core | 张量核心 | 针对特定形状和数据类型加速矩阵乘加运算的硬件单元。 |
| Sector | 扇区 | 本课 CUDA 模型统计合并访存请求时使用的 32 字节单位。到达 HBM 的流量还取决于缓存行为。 |
| Coalesced access | 合并访问 | 把各通道的访存请求合并到尽可能少的存储事务中。 |
| Branch divergence | 分支发散 | 同一线程束中的线程走不同路径，执行某些指令时部分通道被屏蔽。 |
| Occupancy | 占用率 | 驻留线程束数与 SM 最大线程束数之比。还需另看这些线程束能否发射指令。 |
| Arithmetic intensity | 算术强度 | 在指定存储层次上，每传输一个字节所完成的浮点运算次数。 |
| Roofline ridge point | 屋顶线拐点 | 计算峰值上界与带宽上界的交点。对应的算术强度等于峰值浮点吞吐量除以每秒传输字节数。 |
| Tiling | 分块 | 将数组划为小块处理，让多个运算复用快速存储中的数据。 |
| Kernel fusion | 核函数融合 | 在一个核函数中合并多个运算，减少中间结果写回。寄存器需求可能增加。 |
| Warm-up | 预热 | 在测量稳态耗时前先运行若干次，消化编译等一次性开销。 |
| Synchronisation (timing) | 同步（计时） | 等待相关工作完成。使用主机计时器时需要明确计时区间的起点和终点。 |
| Interquartile range | 四分位距 | 第 75 百分位数减去第 25 百分位数。 |
| Bootstrap | 自助法 | 以观测单位为整体反复进行有放回抽样，估计抽样变异。配对计时要保留配对关系。 |
| Model FLOPs utilisation (MFU) | 模型 FLOPs 利用率（MFU） | 模型每秒完成的有效浮点运算次数除以选定精度下所有设备的峰值浮点吞吐量之和。 |
| Hardware FLOPs utilisation | 硬件 FLOPs 利用率 | 每秒实际执行的浮点运算次数（含重算）除以相应精度下的总峰值速率。 |
| Profile | 性能剖析 | 一次运行中内核、启动、数据拷贝和通信的时间线。 |

## 通信与完整的训练步 {#communication}

| English | 中文 | 含义 |
|---|---|---|
| Collective | 集合通信 | 针对一组参与者定义的操作。各方必须遵循一致的调用次序并使用相容的参数。 |
| Rank | 进程编号 | 参与者在通信组中的整数编号。实验中通常每台设备对应一个进程。 |
| Broadcast | 广播 | 把一个进程的数据复制到所有进程。 |
| Reduce | 归约（reduce） | 用求和等运算合并各进程的贡献，并将结果交给指定进程。 |
| All-reduce | 全归约 | 每个进程都得到归约结果。用求和方式计算等权平均时，还要除以进程数。 |
| All-gather | 全收集 | 按进程编号收集各个分片，使每个进程都得到完整缓冲区。 |
| Reduce-scatter | 归约散发 | 在各进程间做归约，再把结果的不同分片分给各进程。 |
| All-to-all | 全交换 | 每个参与者为组内各目的进程分别提供一份数据，也包括自己。 |
| Latency ($\alpha$) | 延迟（$\alpha$） | 启动一条消息的固定代价。 |
| Bandwidth ($\beta$) | 带宽（$\beta$） | 链路搬运字节的速率。 |
| Crossover size | 交叉消息大小 | 两种代价模型预测耗时相同的正消息大小。这样的交点未必存在。 |
| Ring all-reduce | 环形 all-reduce | 本课中指 $p$ 个进程间分 $2(p-1)$ 轮进行的相邻交换，包括归约散发和全收集两个阶段。 |
| Tree all-reduce | 树形 all-reduce | 先把进程两两求和，再把每两对求和，直到汇集到一个进程，然后再广播回去的 all-reduce。 |
| Hierarchical all-reduce | 分层 all-reduce | 分阶段完成的 all-reduce：在服务器内部通过快速链路进行，在服务器之间通过网络进行。 |
| NCCL | NCCL | NVIDIA 的 [GPU 集合通信库](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html)。算法和协议可能随硬件和消息大小而变化。 |
| NVLink | NVLink | NVIDIA 的一种互连技术，供支持该技术的设备进行高带宽通信。 |
| InfiniBand | InfiniBand | GPU 集群中用于服务器之间的一种网络。 |
| Overlap | 重叠 | 部分通信与计算同时进行。资源竞争和依赖关系可能限制节省的时间。 |
| Exposed communication | 暴露的通信 | 计入重叠后仍落在关键路径上的通信时间。 |
| Critical path | 关键路径 | 调度中耗时最长的依赖链之一。缩短其中一条后，可能仍有其他同样长的链。 |
| Micro-batch | 微批量（micro-batch） | 一个副本的批次中，在一次前向和反向传播中处理的那一部分。 |
| Gradient accumulation | 梯度累积 | 在更新前合并多个微批量的梯度。若大小不同且目标是逐词元平均，应按实际词元数加权。 |
| Data parallelism (DP) | 数据并行 | 各副本处理不同数据，合并梯度用于同一次更新。 |
| ZeRO-1 | ZeRO-1 | 把优化器状态分片到各个副本上的数据并行。 |
| Tensor parallelism (TP) | 张量并行 | 将一层内部的运算切分到多台设备上，并交换部分结果。 |
| ZeRO-2 | ZeRO-2 | 在数据并行副本之间同时切分梯度和优化器状态。通信频次取决于调度。 |
| Pipeline parallelism (PP) | 流水线并行 | 把连续的层分配给各个阶段，让不同阶段同时处理不同的微批量。 |
| Sequence parallelism | 序列并行 | 沿序列分割张量并行留在组内每个 GPU 上的激活，例如归一化层的输入。 |
| Activation checkpointing | 激活检查点 | 保存部分激活，在反向传播时重新计算其余激活。代价取决于需要重做的运算。 |
| Pipeline bubble | 流水线气泡 | 流水线填充和排空时的空闲时间。 |
| One-forward-one-backward schedule | 一前一后调度 | 预热后交替执行前向和反向计算。在均衡且非交错的 $p$ 阶段调度中，第一阶段同时保留的激活最多来自 $p$ 个微批量。 |
| Layout | 布局 | 把一次训练的 GPU 划分为数据并行、张量并行和流水线并行组的方式，写作 DP × TP × PP。 |
