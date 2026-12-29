---
title: 术语表
lead: 查阅课程中使用的术语。
---

## 单设备 {#part1}

| English | 中文 | 含义 |
|---|---|---|
| Tensor | 张量 | PyTorch 的数组：带有形状、dtype 和设备的一组数 |
| dtype | 数据类型 | 元素类型。在默认设置下，Python 浮点数列表在 PyTorch 中转成 float32，在 NumPy 中转成 float64。转换已有数组时可以保留原类型。 |
| Device | 设备 | 张量所在、其运算执行的地方：`cpu`、`cuda` 或 `meta`，后者保留形状和 dtype 但不存数据 |
| Asynchronous execution | 异步执行 | GPU 工作入队后，CPU 可以继续执行。把结果读回主机时，主机可能需要等到结果就绪。 |
| TF32 | TF32 | NVIDIA 自 Ampere 起的 GPU 上用于 float32 矩阵乘积的一种张量核心模式，它把输入舍入到 10 位尾数；矩阵乘积默认不启用 |
| Autograd | 自动求导 | PyTorch 的反向模式自动微分：前向传播记录一张图，`backward()` 遍历这张图，把每个梯度累加进 `.grad` |
| Saved tensors | 保存的张量 | 自动求导为反向传播从前向传播中保留的中间值，就像基础模型与预训练模块 5 手工保存的缓存那样；`torch.autograd.graph.saved_tensors_hooks` 能看到其中每一个（模块 3） |
| `nn.Module` | `nn.Module` | 一个模型或层，其参数、缓冲区和子模块在赋值时即被注册，因此 `parameters()`、`.to()` 和 `state_dict()` 能找到它们 |
| Buffer | 缓冲区 | 模块保存但不训练的张量；除非用 `persistent=False` 注册，否则包含在 state dict 中 |
| State dict | 状态字典 | `state_dict()` 返回的浅拷贝，按名称列出参数和持久化缓冲区。要保留某一刻的状态，应另存副本。 |
| Parameter group | 参数组 | 一组拥有各自优化器选项（如权重衰减）的参数；预训练使用一个带衰减的组和一个不带衰减的组 |
| Optimiser state | 优化器状态 | 优化器在两步之间为每个参数保存的内容：对 AdamW 而言是两个矩和一个步数计数 |
| Reproducible run | 可复现的训练 | 在指定条件下能再次得到指定结果的运行。这里的受控续训检验要求数值完全相等。 |
| Unit in the last place | 末位单位 | 一个浮点数与下一个浮点数之间的间隔；相差几个末位单位是舍入，不是 bug |
| FineWeb-Edu | FineWeb-Edu | Hugging Face 的语料库，由 Common Crawl 中被分类器判定为具有教育价值的英文网页组成，共 1.3 万亿个词元；以 ODC-By v1.0 发布，并受 Common Crawl 使用条款的约束；本系列的样本是其中一个文件的前 2,000 篇文档 |
| Byte-level BPE | 字节级 BPE | 在 UTF-8 文本的 256 个字节值上做的字节对编码，因而任何文本都能编码；GPT-2 的分词器和本项目的分词器都是这种 |
| End-of-text token | 文本结束词元 | 在词元流中写在每篇文档之后的特殊词元，标明一篇文档结束、下一篇开始的位置；在本项目中 id 为 0 |
| `encode_special_tokens` | `encode_special_tokens` | `tokenizers` 库的一个设置，为 true 时把输入中出现的特殊词元文本当作普通文本编码，使文档无法伪造文本结束 id |
| Token file | 词元文件 | 一次分词后以 id 形式存储的语料，这里是 `uint16`，每篇文档之后跟一个文本结束 id，每次训练都读取它 |
| Memory-mapped file | 内存映射文件 | 映射到进程地址空间的文件。操作系统可以按需调页、预读，并在多个进程间共享缓存页。 |
| Shard | 分片 | 大型语料的众多词元文件之一，例如 llm.c 的文件，每个在 1,024 字节的文件头之后存放 1 亿个词元 |
| Split by document | 按文档划分 | 将每篇完整文档分到一个集合。仍须另行排查重复或近似重复的文档。 |
| Stable hash split | 稳定哈希划分 | 当文档 id 的哈希值（这里是 $\text{crc32}(\text{id})/2^{32}$）低于留出比例时留出该文档：在每台机器上划分都相同，与语料的顺序和大小无关 |
| Bits per byte | 每字节比特数 | 以比特计的留出集总损失除以原文字节数。比较时应使用相同文本和无损分词，并统一边界及上下文规则。 |
| Token bytes | 词元字节数 | 每个词元 id 代表的文本字节数，文本结束词元为 0：每字节比特数的分母 |
| Unigram baseline | 一元基线 | 只按训练频率预测词元。若出现了被赋予零概率的词元，对数损失为无穷大。 |
| Loader state | 数据加载器状态 | 数据加载器要从停下的地方精确继续所需的信息，保存在检查点中；对随机窗口而言，就是其随机数生成器的完整状态 |
| Pinned memory | 锁页内存 | 操作系统不能换出的主机内存，从它向 GPU 的拷贝可以异步进行 |
| Throughput | 吞吐量 | 每秒训练的词元数，在预热之后的完整优化器步上测量，取许多步的中位数 |
| Model FLOPs utilisation (MFU) | 模型浮点运算利用率 | 吞吐量乘以模型每词元的浮点运算次数（FLOPs），再除以设备的稠密峰值；不说明所用的浮点运算计数就没有意义 |
| Hardware FLOPs utilisation (HFU) | 硬件浮点运算利用率 | 与 MFU 类似，但计入实际执行的每一次浮点运算，包括重计算，因此激活检查点会使它高于 MFU |
| FlopCounterMode | FlopCounterMode | PyTorch 的上下文管理器（`torch.utils.flop_counter`），根据形状累加实际运行的矩阵乘积和注意力 kernel 的浮点运算次数 |
| Meta device | meta 设备 | PyTorch 的一种设备，其张量有形状和类型但没有数据：用于不做计算就统计大模型的浮点运算次数（模块 3），或者构建模型只为读取其形状（模块 4） |
| Host-device synchronisation | 主机-设备同步 | CPU 等待 GPU 完成其队列中工作的时刻，由 `.item()`、`float()` 或打印 GPU 张量引起 |
| Autocast | 自动混合精度 | `torch.autocast`：以 bf16 运行列出的操作，即矩阵乘积（在 CPU 上还有注意力），而让权重、梯度和优化器状态保持 float32 |
| Fused attention | 融合注意力 | 一种注意力 kernel，如 FlashAttention，它从不存储 $T\times T$ 的概率，并在反向传播中重新计算分数；`scaled_dot_product_attention` 会选择其中一种 |
| `torch.compile` | `torch.compile` | PyTorch 的编译器：TorchDynamo 从 Python 字节码中捕获计算图，AOTAutograd 追踪反向传播，TorchInductor 生成融合 kernel |
| Graph break | 图中断 | TorchDynamo 无法捕获代码、把它交还给 Python 并开始一张新图的位置 |
| Fused AdamW | 融合 AdamW | 将多项更新运算合并的 AdamW 实现（`fused=True`），用来减少内核启动次数和访存量。实际次数取决于后端和分组。 |
| Activation checkpointing | 激活检查点 | 只保存部分张量，例如每个块的输入，在反向传播中重新计算其余张量，以计算换内存 |
| Selective checkpointing | 选择性激活检查点 | 只重计算那些占用内存多而计算少的操作，按操作或按层选择 |
| μP (maximal update parametrisation) | 最大更新参数化 | 一组随宽度变化的初始化标准差、学习率和输出乘数的规则，使得在任何宽度下，每一层的特征每步移动的幅度都大致相同 |
| μTransfer | μTransfer | 在 μP 下于一个窄的代理模型上调好超参数，然后原样用于宽模型 |
| Base width | 基准宽度 | μP 模型与扫描所调优的模型相同时的宽度；在此宽度下每个 μP 因子都为 1 |
| Width multiplier | 宽度倍数 | 隐藏矩阵的扇入除以它在基准宽度下的扇入，记为 $m$ |
| Hidden matrix | 隐藏矩阵 | 两个维度都随宽度增长的权重矩阵，例如块内的每个矩阵；在 Adam 下的 μP 中以 $\eta/m$ 学习 |
| Vector-like parameter | 类向量参数 | 只有一个维度随宽度增长的参数，例如嵌入、输出层、归一化增益和偏置；在 Adam 下的 μP 中保持 $\eta$ |
| Output multiplier | 输出乘数 | μP 模型用来缩放其输出层输入的因子 $d_0/d$ |
| Proxy model | 代理模型 | 运行扫描的窄模型，深度和配方与目标模型相同，宽度较小 |
| Coordinate check | 坐标检查 | 把几种宽度的模型各训练几步，测量它们的激活移动了多远：在正确的 μP 下各宽度持平，在标准参数化下随宽度增长 |
| Warmup–stable–decay (WSD) | 预热-稳定-衰减 | 一种学习率调度：线性上升，保持峰值学习率，只在最后衰减，因此可以从稳定阶段的任何检查点分出一次衰减 |
| Cooldown | 冷却 | WSD 调度的衰减阶段，这里是最后 20% 的步数 |
| Gradient norm | 梯度范数 | 裁剪前整个梯度的范数，每步都记录；几步之内的跃升往往伴随损失尖峰 |
| Update/weight ratio | 更新/权重比 | 一步对权重的改变量的范数除以权重的范数，它随学习率变化 |

## 多设备 {#part2}

| English | 中文 | 含义 |
|---|---|---|
| Process group | 进程组 | 一起运行集合通信的进程；`dist.init_process_group` 加入默认进程组，设备网格为更大的并行布局划分它 |
| Rank and world size | 进程编号与进程总数 | 进程在其组中的序号，从 0 到 $W-1$，以及进程数 $W$ |
| Local rank | 本地进程编号 | 进程在其所在服务器的各进程中的序号，由它选定所用的 GPU；`torchrun` 把它设在 `LOCAL_RANK` 中 |
| Backend | 后端 | 为进程组搬运数据的库：NVIDIA GPU 用 NCCL，CPU 张量用 gloo |
| Collective | 集合通信 | 同组参与进程按相容顺序、使用匹配参数调用的操作。各进程可以先后到达。 |
| All-reduce | 全归约 | 跨进程归约，每个进程都获得相同的归约结果。这里采用求和。 |
| Reduce-scatter | 归约分散 | 对各 rank 的张量求和，并给每个 rank 留下和的 $W$ 分之一的集合通信 |
| All-gather | 全收集 | 把每个 rank 的那一份拼接起来，留在每个 rank 上的集合通信 |
| Bus bandwidth | 总线带宽 | nccl-tests 给出的归一化带宽。将算法带宽乘以相应因子，全归约用 $2(W-1)/W$，归约分散和全收集用 $(W-1)/W$，广播用 1。各物理链路的流量可能不同。 |
| DDP | DDP | `DistributedDataParallel`：构造时广播 rank 0 的参数和缓冲区，然后在反向传播期间对每个桶做一次 all-reduce，以此对梯度求平均 |
| Gradient bucket | 梯度桶 | 一起通信的一组梯度。DDP 让各进程按一致的顺序调度已就绪的桶，以便通信和计算重叠。 |
| Communication hook | 通信钩子 | 用 `register_comm_hook` 注册的函数，替代 DDP 对每个桶的 all-reduce，例如 `bf16_compress_hook` |
| `no_sync` | `no_sync` | 让 DDP 延后同步的上下文管理器。累加梯度时，把每个微批次的前向和反向传播都放在 `no_sync` 内，最后一个微批次放在外面。 |
| `torchrun` | `torchrun` | PyTorch 的启动器：在每台服务器上为每块 GPU 启动一个进程，设置 `RANK`、`LOCAL_RANK`、`WORLD_SIZE`、`MASTER_ADDR` 和 `MASTER_PORT`；`--max-restarts` 大于默认值 0 时，任何进程失败都会让它重启整个组 |
| ZeRO | 零冗余优化器 | Zero Redundancy Optimizer（Rajbhandari 等，2020）：把训练状态分片到各个 rank 上、而不是给每个 rank 复制一份的数据并行 |
| ZeRO-1, ZeRO-2, ZeRO-3 | ZeRO-1、ZeRO-2、ZeRO-3 | ZeRO 逐级累加的阶段：对优化器状态分片，再把梯度也分片，再连权重也分片；第三个阶段搬运的元素是数据并行的 1.5 倍 |
| FSDP | 全分片数据并行 | Fully sharded data parallelism：PyTorch 的 ZeRO-3，在每个组的前向和反向传播之前收集它的权重，并对它的梯度做 reduce-scatter |
| FSDP2 | FSDP2 | PyTorch 的第二个 FSDP，`torch.distributed.fsdp.fully_shard`，它把每个参数作为 DTensor 沿第一维分片，并保持参数名不变 |
| DTensor | DTensor | PyTorch 的分布式张量：它记录自己的全局形状，以及在 rank 网格每一维上的一种放置方式（`Shard(dim)`、`Replicate()` 或 `Partial()`），并持有本 rank 的那一份；`to_local()` 给出这一份，`full_tensor()` 收集整个张量 |
| Root (FSDP) | 根模块 | 最外层的分片模块，这里持有绑定的嵌入和最终归一化；FSDP2 默认让它的权重从前向传播到反向传播一直保持收集状态 |
| `reshard_after_forward` | `reshard_after_forward` | 一个组在前向传播之后是否释放收集来的权重，并为反向传播再收集一次；设为假时的行为类似 ZeRO-2，用内存换少一次收集 |
| Prefetching (FSDP) | 预取 | 在当前组计算的同时，在单独的流上启动下一个组的 all-gather；在反向传播中，预取的是前向传播中排在前面的那个组 |
| `MixedPrecisionPolicy` | `MixedPrecisionPolicy` | FSDP2 的精度设置：`param_dtype` 用于收集的权重和计算，`reduce_dtype` 用于梯度归约（自 PyTorch 2.15 起，fp32 参数默认用 fp32） |
| `ZeroRedundancyOptimizer` | `ZeroRedundancyOptimizer` | PyTorch 为 DDP 提供的 ZeRO-1：把整个参数分配给各个 rank，每个 rank 更新自己的参数，再把它们广播出去 |
| HSDP | HSDP | 混合分片（hybrid sharding）：在二维网格上，每组 rank（一个节点）内部做 FSDP，组与组之间复制 |
| Distributed checkpoint (DCP) | 分布式检查点 | `torch.distributed.checkpoint`：每个 rank 写出自己的分片，rank 0 写出一个记录全局形状和偏移量的元数据文件，因此任何分片方式都能加载它 |
| Resharding | 重新分片 | 把检查点加载到不同数目的 rank 或不同的分片方式中，每个 rank 只读取其新分片所覆盖的切片 |
| Asynchronous checkpoint | 异步检查点 | 先把状态拷贝（暂存）到主机内存，再在训练继续进行的同时由后台线程或进程写出的保存方式（`dcp.async_save`） |
| Tensor parallelism | 张量并行 | 把每一层的矩阵拆分到一组 GPU 上，使每块 GPU 计算每一层的一部分；每个块每个微批量四次 all-reduce |
| Column- and row-parallel layers | 列并行层与行并行层 | 按输出特征拆分、不需要通信的线性层，以及按输入特征拆分、其部分和要做 all-reduce 的线性层；Megatron-LM 在 MLP 和注意力中把两者配对使用 |
| Sequence parallelism | 序列并行 | 同时沿序列拆分归一化和残差区域的张量并行，它把每次 all-reduce 变成字节数相同的一次 reduce-scatter 和一次 all-gather，并把这些激活值除以 $t$ |
| Device mesh | 设备网格 | 带有具名维度的 rank 数组，例如 (dp, pp, cp, tp)；在 `init_device_mesh` 中，最后一维由编号相邻的 rank 组成 |
| Loss parallelism | 损失并行 | 在按词表拆分的 logits 上计算交叉熵，每个词元交换三个数，而不是收集 $V$ 个 logits（PyTorch 中的 `loss_parallel()`） |
| Pipeline parallelism | 流水线并行 | 把层的堆叠拆分成位于不同 GPU 上的阶段，各阶段为每个微批量点对点地向前传递激活值、向后传回梯度 |
| Pipeline bubble | 流水线气泡 | 流水线的一步中，各阶段等待流水线填充和排空的时间所占的比例：$p$ 个阶段、$m$ 个微批量时为 $(p-1)/(m+p-1)$ |
| GPipe | GPipe | 先运行全部前向传播、再运行全部反向传播的流水线调度，因此每个阶段要持有全部 $m$ 个微批量的激活值 |
| 1F1B | 1F1B | 流水线填满后交替进行一次前向传播和一次反向传播的调度（PipeDream-Flush）：气泡与 GPipe 相同，但最多只持有 $p$ 个微批量 |
| Interleaved 1F1B | 交错 1F1B | 每个进程轮流处理 $v$ 个层块。当进程数 $p>1$ 时，均衡的调度可以缩短气泡时间，阶段边界则从 $p-1$ 个增加到 $pv-1$ 个。 |
| Context parallelism | 上下文并行 | 把每个序列拆分到多块 GPU 上；除注意力外，每一层只处理自己的词元，注意力则收集其他 GPU 的键和值 |
| Ring attention | 环形注意力 | 一种上下文并行：在环形排列的 GPU 之间传递键和值的块，同时在当前块上计算，再用在线 softmax 合并结果 |
| Layout (4D parallelism) | 并行布局 | 张量、上下文、流水线和数据并行的并行度，从最内层起依次排列，其乘积为 GPU 数：Llama 3 405B 在 16,384 块 GPU 上采用 $8\times1\times16\times128$ |
| Rendezvous | 会合 | 一个作业的各个 `torchrun` 代理在第一次集合通信之前交换地址、商定 rank 的会合点；c10d 后端的会合点是位于 `--rdzv-endpoint` 的一个键值存储 |
| Elastic agent | 弹性代理 | `torchrun` 在每个节点上的管理进程：它启动并监视各个工作进程，任何一个失败时就把它们全部停止并重启，最多 `--max-restarts` 次 |
| Elastic job | 弹性作业 | 节点数可以在最小值和最大值之间变化的作业（`--nnodes=min:max`）；丢失一个节点会留下一个更小、world size 也随之改变的组 |
| Collective timeout | 集合通信超时 | PyTorch 判定一次集合通信失败之前允许它等待的时间，在 `init_process_group` 中设置：默认 NCCL 为 10 分钟，其他后端为 30 分钟 |
| Watchdog | 看门狗 | NCCL 后端的线程，每秒检查一次尚未完成的集合通信，默认在超时或出错后、待飞行记录器转储完毕时中止进程 |
| Flight recorder | 飞行记录器 | PyTorch 为每个进程保存最近若干次集合通信（默认 2,000 次）的环形缓冲区，带有序号、状态和时间，失败时转储，由 `torchfrtrace` 合并 |
| Hang | 挂起 | 作业停止推进却不报错，直到超时触发；要检查的是那个从未到达其他 rank 正在等待的集合通信的 rank |
| Straggler | 掉队节点 | 能工作但很慢的 rank；在同步作业中，它决定每个 rank 的步时间，表现为在每次集合通信中最后到达 |
| Atomic checkpoint | 原子检查点 | 通过一次可见操作发布的检查点。例如在同一文件系统内将已写完的临时目录改名。断电后能否持久保存是另一个问题。 |
| Requeue | 重新排队 | 节点故障后，Slurm 以同一个作业 ID 从脚本开头重启整个批处理作业（`--requeue`；次数记在 `SLURM_RESTART_COUNT` 中） |
| JobSet | JobSet | 一个 Kubernetes API，把一组 Job 作为一个整体运行，具有稳定的主机名，以及会把它们全部重建的失败策略 |
| Container image | 容器镜像 | 冻结的软件栈，例如 NGC 的 PyTorch 镜像，它固定了 PyTorch、它的 CUDA 库和 NCCL；主机只提供 GPU 驱动 |
| Rail | 轨道 | 一种网络设计：每个节点的第 $i$ 块网卡都连到同一台交换机，即第 $i$ 条轨道；NCCL 尽量让节点之间的通信走序号相同的网卡 |

## 完整的训练 {#part3}

| English | 中文 | 含义 |
|---|---|---|
| Run plan | 运行计划 | 一次运行的模型、词元、内存、并行布局、时间、费用、检查点、评估和风险，每一项都由写明的假设推出 |
| Planning assumption | 规划假设 | 计划无法推导出的输入，例如峰值速率、价格或 MFU；写明其来源和日期，运行开始后由测量取代 |
| Tokens first | 词元优先 | 从固定的训练词元数出发，规划出它所需的预算 |
| Budget first | 预算优先 | 从以金额或 GPU 小时计的固定预算出发，规划出它能换来的词元 |
| Reserve | 预留 | 不给主运行使用的那部分预算，这里是 20%，用于冒烟测试、扫描、重启以及比计划慢的运行 |
| Tokens per parameter | 每参数词元数 | 训练词元数 $D$ 与参数量 $N$ 之比 $D/N$。规划练习以 20 为参考值，部署成本和数据约束都会影响选择。 |
| Micro-batch | 微批量 | 一块 GPU 在一次前向和反向传播中处理的 $b$ 个序列 |
| Gradient accumulation | 梯度累积 | 在一次优化器步之前把 $m$ 个微批量的梯度加起来，以达到全局 batch $B=b\,m\,W$ |
| Memory limit | 内存上限 | 计划允许占用的 GPU 内存份额，这里是 80 GB 中的 72 GB，为缓冲区、工作区和碎片留出空间 |
| Critical path | 关键路径 | 一步必须等待的那串操作；位于其上的通信，例如张量并行的 all-reduce，会直接加到步时间上 |
| Evaluation overhead | 评估开销 | 评估成本与单纯训练成本的比值。若比值为 0.1，则原成本增加 10%，评估约占总成本的 9.1%。 |
| Weights-only checkpoint | 只含权重的检查点 | 只有 bf16 权重，每个参数 2 字节，保存下来用于损失曲线、评估和平均；完整的检查点每个参数 12 字节，能恢复运行 |
| Risk register | 风险登记表 | 一张表，列出一次运行中可能出什么问题、问题的迹象、缓解措施，以及由谁盯着 |
| Spot instance | 竞价实例 | 以低于按需价格出售、供应商可以收回的云 GPU，所以在它上面的运行必须经常保存并自动重启 |
| Loss per source | 每个来源的损失 | 对一个数据来源的序列取平均的训练损失或留出损失；只有一个来源的损失在变，就指向它的数据 |
| Mixture | 数据混合 | 每个来源在一个 batch 中的权重；在模块 10 的 `MixtureLoader` 中，就是每个 batch 从每个来源抽取的窗口数，与数据加载器的位置一起保存 |
| Largest attention logit | 最大的注意力 logit | 对所有头和位置取的 $\max q\cdot k/\sqrt{d_h}$；它增大会让 softmax 变成独热的，QK-norm 约束它 |
| Mean log Z | 平均 log Z | 输出 softmax 的对数归一化常数的均值。z 损失惩罚的是各对数归一化常数的平方的均值。异号的值求平均时可以抵消，仍会产生惩罚。 |
| Spike rule | 尖峰规则 | 把记录的统计量变成告警的明确检验，例如梯度范数达到其滚动中位数的若干倍，或者损失远离其滚动平均值 |
| Spike score | 尖峰分数 | OLMo 2 的度量：一个序列中与前 1,000 个值的滚动平均相差至少七个标准差的值所占的百分比 |
| Grace period | 宽限期 | 告警之后，处置策略在回滚之前等待的步数，看数字是否会恢复 |
| Near miss | 险情 | 通过了尖峰规则、但远超寻常的一步，值得对它的 batch 做一次事后分析 |
| Rollback | 回滚 | 从尖峰之前保存的检查点重新开始，通常跳过出问题的 batch |
| Skipping batches | 跳过批次 | 像 PaLM 那样，让数据加载器越过尖峰之前和期间见过的 batch；只有当每个 batch 都是数据加载器位置的函数时才可行 |
| Data guard | 数据守卫 | 数据加载器中的一项检查，它拒绝某些 batch，例如含有一个完全由文本结束词元组成的窗口的 batch；被拒绝的 batch 被跳过并列出 |
| Rerun state machine | 重跑状态机 | Megatron-LM 的实验性机制：对损失为 NaN 或出现尖峰的一步，先在同一块 GPU 上重跑，再从检查点在另一块 GPU 上重跑，以区分瞬时故障、有故障的 GPU 和数据 |
| Batch-size ramp | batch 大小递增 | 像 Llama 3 和 PaLM 那样，以较小的全局 batch 开始一次运行，再分阶段增大 |
| Annealing test | 退火测试 | 在含有候选来源的数据混合上对一个训练了一部分的模型做一次短暂的衰减，以评判这个来源；OLMo 2 把它的版本称为微退火（microanneal） |
| Souping | 模型汤 | OLMo 2 对从同一个检查点出发、数据顺序不同的几次运行的权重取平均的叫法 |
| Checkpoint averaging | 检查点平均 | 发布一次运行的几个检查点权重的平均值，可以根据保存的权重离线计算，也可以在线维护一个移动平均 |
| lm-evaluation-harness | lm-evaluation-harness | EleutherAI 的评估框架（`lm_eval`，这里是 0.4.13 版）：任务是 YAML 文件，按对数似然、滚动对数似然或生成结果打分 |
| Task (harness) | 任务 | 一个 YAML 文件，写明数据集、一篇文档如何变成提示词、它的答案选项，以及要报告的指标 |
| Cloze formulation (CF) | 完形填空格式 | 把每个答案的文本当作问题的续写来打分；小模型或训练早期的模型只有在这种格式下才高于随机水平 |
| Multiple-choice formulation (MCF) | 多项选择格式 | 把选项列在字母之后，按 `Answer:` 之后的字母打分；强模型用这种格式得分更高 |
| Few-shot prompt | 少样本提示词 | 放在问题之前的已解答示例；OLMES 从每个任务的训练集中精选五个，用空行隔开 |
| `acc_norm` | `acc_norm` | harness 按选项每字符的对数似然做出的选择，不计前面的空格；`acc_bytes` 则除以 UTF-8 字节数 |
| Pointwise mutual information (PMI) | 逐点互信息 | 用带问题时答案的对数似然减去参考提示下的对数似然（`acc_mutual_info`）。参考提示的选取会影响结果。 |
| OLMES | OLMES | 在十个多项选择任务上评估基座模型的一套标准：固定的格式，精选的 5 样本提示词，每个任务一种归一化方式，1,000 道题的样本，取 CF 和 MCF 中较好的那个 |
| Dirty example | 疑似受污染样例 | 满足指定重叠判据的测试样例，例如与训练数据共享连续 $N$ 个词。常见短语也可能引发误报。 |
| Estimated performance gain | 估计性能增益 | 完整测试集与干净子集的得分之差。应注明相减顺序。两组题目的难度差异可能干扰估计。 |
| safetensors | safetensors | 一种权重格式：8 字节的文件头长度，一个记录名字、dtype、形状和偏移量的 JSON 文件头，以及原始的张量字节；没有任何可执行的内容，可以一次读取一个张量 |
| Llama layout | Llama 布局 | Hugging Face 为 `LlamaForCausalLM` 规定的 `config.json` 字段和权重名，transformers 和 lm-evaluation-harness 加载的就是这种布局 |
| Model card | 模型卡 | 模型的文档，分为九节，从模型详情和预期用途到定量分析和注意事项；在 Hub 上就是文件夹中的 `README.md` |
| Datasheet | 数据表 | 数据集的文档，由七组问题构成：动机、组成、收集、预处理、用途、分发和维护 |
| Recipe | 配方 | 写下来、让别人能够重复的一次运行：数据步骤、作业脚本、训练脚本、配置，以及它们导入的代码 |
| Data step | 数据步骤 | 在租用 GPU 之前、在 CPU 上一次性完成的工作：下载，按文档划分，分词成词元文件，并检查基准是否受到数据污染 |
| Smoke test | 冒烟测试 | 在真实的调度和硬件上做的一次短运行，这里是 200 步，在第 100 步保存，并提前运行评估和发布；在投入长时间运行之前检查它的日志 |
| Run-day checklist | 运行当天的检查清单 | 最初一百步必须显示的内容：第一个损失接近 $\ln V+\sigma^2/2$，吞吐量和 MFU 接近计划，峰值内存低于上限，一个完整的检查点，以及一次重复日志的恢复 |
| `sample-10BT` | `sample-10BT` | FineWeb-Edu 的随机样本，约 100 亿个 GPT-2 词元，14 个 Parquet 文件，是 build-nanogpt 的运行和本配方所用的数据 |
| Reading one step late | 晚一步读取 | 先将下一步入队，再读取上一步的指标。这样可以减少空闲时间，但依据这些指标作出的决策也会推迟。 |
| `rollback.json` | `rollback.json` | 配方在回滚时写下的记录：要回到的检查点和要跳过的微批量，由下一次尝试施加一次 |
| Reproduction | 复现 | 以在同样的大小和词元数下追平一个已发表模型为目标的运行，这里是 100 亿个词元上的 GPT-2 small，在同样的词元上、按同样的打分规则评判 |
| Baseline checkpoint | 基线检查点 | 用你自己的留出词元和基准规则给已发表的模型本身打分，这是与复现结果并列的公平基线 |
| llm.c's HellaSwag rule | llm.c 的 HellaSwag 规则 | 每个结尾在一个空格之后按每词元的对数概率打分，上下文保持原样；按这一规则 GPT-2 small 得 29.55% |
| Clean score | 干净得分 | 在通过指定污染筛查的样例上算出的得分。筛查可能漏掉改写的内容，也可能排除碰巧共享文本的无关题目。 |
| Speedrun | 速通 | modded-nanogpt 的竞赛：比谁能在八块 H100 上用最短的时间达到 FineWeb 验证损失 3.28，这是 llm.c 的 GPT-2 small 复现用 45 分钟达到的损失 |
