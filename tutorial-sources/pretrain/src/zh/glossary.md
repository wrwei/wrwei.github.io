---
title: 术语表
lead: 查阅课程中使用的术语。
---

## 单设备 {#part1}

| 术语 | 含义 |
|---|---|
| 张量（tensor） | PyTorch 的数组：带有形状、dtype 和设备的一组数 |
| dtype（数据类型） | 张量的数值格式：PyTorch 默认为 float32，NumPy 默认为 float64；由 NumPy 数组创建的张量沿用该数组的 dtype |
| 设备（device） | 张量所在、其运算执行的地方：`cpu`、`cuda` 或 `meta`，后者保留形状和 dtype 但不存数据 |
| 异步执行（asynchronous execution） | 在 GPU 上，PyTorch 把每个 kernel 放入队列后立即返回，只在结果必须送回 CPU 时才等待，例如调用 `.item()` 时 |
| TF32 | NVIDIA 自 Ampere 起的 GPU 上用于 float32 矩阵乘积的一种张量核心模式，它把输入舍入到 10 位尾数；矩阵乘积默认不启用 |
| 自动求导（autograd） | PyTorch 的反向模式自动微分：前向传播记录一张图，`backward()` 遍历这张图，把每个梯度累加进 `.grad` |
| 保存的张量（saved tensors） | 自动求导为反向传播从前向传播中保留的中间值，就像基础模型与预训练模块 5 手工保存的缓存那样；`torch.autograd.graph.saved_tensors_hooks` 能看到其中每一个（模块 3） |
| `nn.Module` | 一个模型或层，其参数、缓冲区和子模块在赋值时即被注册，因此 `parameters()`、`.to()` 和 `state_dict()` 能找到它们 |
| 缓冲区（buffer） | 模块保存但不训练的张量；除非用 `persistent=False` 注册，否则包含在 state dict 中 |
| state dict（状态字典） | 从每个参数和持久缓冲区的名字到其张量的映射，用于保存、加载和移植权重 |
| 参数组（parameter group） | 一组拥有各自优化器选项（如权重衰减）的参数；预训练使用一个带衰减的组和一个不带衰减的组 |
| 优化器状态（optimiser state） | 优化器在两步之间为每个参数保存的内容：对 AdamW 而言是两个矩和一个步数计数 |
| 可复现的训练（reproducible run） | 在同一台机器、同样的软件和线程数下，每次都逐位给出相同数值的训练 |
| 末位单位（unit in the last place，ulp） | 一个浮点数与下一个浮点数之间的间隔；相差几个末位单位是舍入，不是 bug |
| FineWeb-Edu | Hugging Face 的语料库，由 Common Crawl 中被分类器判定为具有教育价值的英文网页组成，共 1.3 万亿个词元；以 ODC-By v1.0 发布，并受 Common Crawl 使用条款的约束；本系列的样本是其中一个文件的前 2,000 篇文档 |
| 字节级 BPE（byte-level BPE） | 在 UTF-8 文本的 256 个字节值上做的字节对编码，因而任何文本都能编码；GPT-2 的分词器和本项目的分词器都是这种 |
| 文本结束词元（end-of-text token） | 在词元流中写在每篇文档之后的特殊词元，标明一篇文档结束、下一篇开始的位置；在本项目中 id 为 0 |
| `encode_special_tokens` | `tokenizers` 库的一个设置，为 true 时把输入中出现的特殊词元文本当作普通文本编码，使文档无法伪造文本结束 id |
| 词元文件（token file） | 一次分词后以 id 形式存储的语料，这里是 `uint16`，每篇文档之后跟一个文本结束 id，每次训练都读取它 |
| 内存映射文件（memory-mapped file） | 当作数组读取的文件：操作系统只读入切片触及的页，并把它们保存在页缓存中供所有进程使用 |
| 分片（shard） | 大型语料的众多词元文件之一，例如 llm.c 的文件，每个在 1,024 字节的文件头之后存放 1 亿个词元 |
| 按文档划分（split by document） | 让每篇文档整篇位于某一侧的留出划分，因此任何留出词元所在的文档都不在训练数据中 |
| 稳定哈希划分（stable hash split） | 当文档 id 的哈希值（这里是 $\text{crc32}(\text{id})/2^{32}$）低于留出比例时留出该文档：在每台机器上划分都相同，与语料的顺序和大小无关 |
| 每字节比特数（bits per byte） | 以比特计的留出损失除以它所覆盖的文本字节数；与每词元奈特数不同，它不依赖于分词器 |
| 词元字节数（token bytes） | 每个词元 id 代表的文本字节数，文本结束词元为 0：每字节比特数的分母 |
| 一元基线（unigram baseline） | 用训练划分中的频率预测每个词元所得的损失：模型仅靠学习频率所能达到的水平 |
| 数据加载器状态（loader state） | 数据加载器要从停下的地方精确继续所需的信息，保存在检查点中；对随机窗口而言，就是其随机数生成器的完整状态 |
| 锁页内存（pinned memory） | 操作系统不能换出的主机内存，从它向 GPU 的拷贝可以异步进行 |
| 吞吐量（throughput） | 每秒训练的词元数，在预热之后的完整优化器步上测量，取许多步的中位数 |
| 模型浮点运算利用率（MFU） | 吞吐量乘以模型每词元的浮点运算次数（FLOPs），再除以设备的稠密峰值；不说明所用的浮点运算计数就没有意义 |
| 硬件浮点运算利用率（HFU） | 与 MFU 类似，但计入实际执行的每一次浮点运算，包括重计算，因此激活检查点会使它高于 MFU |
| FlopCounterMode | PyTorch 的上下文管理器（`torch.utils.flop_counter`），根据形状累加实际运行的矩阵乘积和注意力 kernel 的浮点运算次数 |
| meta 设备（meta device） | PyTorch 的一种设备，其张量有形状和类型但没有数据：用于不做计算就统计大模型的浮点运算次数（模块 3），或者构建模型只为读取其形状（模块 4） |
| 主机-设备同步（host-device synchronisation） | CPU 等待 GPU 完成其队列中工作的时刻，由 `.item()`、`float()` 或打印 GPU 张量引起 |
| 自动混合精度（autocast） | `torch.autocast`：以 bf16 运行列出的操作，即矩阵乘积（在 CPU 上还有注意力），而让权重、梯度和优化器状态保持 float32 |
| 融合注意力（fused attention） | 一种注意力 kernel，如 FlashAttention，它从不存储 $T\times T$ 的概率，并在反向传播中重新计算分数；`scaled_dot_product_attention` 会选择其中一种 |
| `torch.compile` | PyTorch 的编译器：TorchDynamo 从 Python 字节码中捕获计算图，AOTAutograd 追踪反向传播，TorchInductor 生成融合 kernel |
| 图中断（graph break） | TorchDynamo 无法捕获代码、把它交还给 Python 并开始一张新图的位置 |
| 融合 AdamW（fused AdamW） | 在一个 kernel 中完成 AdamW 的整个更新（`fused=True`），每个张量只读写一次，而 for 循环版本对每个张量要用八个 kernel |
| 激活检查点（activation checkpointing） | 只保存部分张量，例如每个块的输入，在反向传播中重新计算其余张量，以计算换内存 |
| 选择性激活检查点（selective checkpointing） | 只重计算那些占用内存多而计算少的操作，按操作或按层选择 |
| 最大更新参数化（μP） | 一组随宽度变化的初始化标准差、学习率和输出乘数的规则，使得在任何宽度下，每一层的特征每步移动的幅度都大致相同 |
| μTransfer | 在 μP 下于一个窄的代理模型上调好超参数，然后原样用于宽模型 |
| 基准宽度（base width） | μP 模型与扫描所调优的模型相同时的宽度；在此宽度下每个 μP 因子都为 1 |
| 宽度倍数（width multiplier） | 隐藏矩阵的扇入除以它在基准宽度下的扇入，记为 $m$ |
| 隐藏矩阵（hidden matrix） | 两个维度都随宽度增长的权重矩阵，例如块内的每个矩阵；在 Adam 下的 μP 中以 $\eta/m$ 学习 |
| 类向量参数（vector-like parameter） | 只有一个维度随宽度增长的参数，例如嵌入、输出层、归一化增益和偏置；在 Adam 下的 μP 中保持 $\eta$ |
| 输出乘数（output multiplier） | μP 模型用来缩放其输出层输入的因子 $d_0/d$ |
| 代理模型（proxy model） | 运行扫描的窄模型，深度和配方与目标模型相同，宽度较小 |
| 坐标检查（coordinate check） | 把几种宽度的模型各训练几步，测量它们的激活移动了多远：在正确的 μP 下各宽度持平，在标准参数化下随宽度增长 |
| 预热-稳定-衰减（WSD） | 一种学习率调度：线性上升，保持峰值学习率，只在最后衰减，因此可以从稳定阶段的任何检查点分出一次衰减 |
| 冷却（cooldown） | WSD 调度的衰减阶段，这里是最后 20% 的步数 |
| 梯度范数（gradient norm） | 裁剪前整个梯度的范数，每步都记录；几步之内的跃升往往伴随损失尖峰 |
| 更新/权重比（update/weight ratio） | 一步对权重的改变量的范数除以权重的范数，它随学习率变化 |

## 多设备 {#part2}

| 术语 | 含义 |
|---|---|
| 进程组（process group） | 一起运行集合通信的进程；`dist.init_process_group` 加入默认进程组，设备网格为更大的并行布局划分它 |
| rank（进程编号）与 world size（进程总数） | 进程在其组中的序号，从 0 到 $W-1$，以及进程数 $W$ |
| 本地 rank（local rank） | 进程在其所在服务器的各进程中的序号，由它选定所用的 GPU；`torchrun` 把它设在 `LOCAL_RANK` 中 |
| 后端（backend） | 为进程组搬运数据的库：NVIDIA GPU 用 NCCL，CPU 张量用 gloo |
| 集合通信（collective） | 一个组的所有 rank 一起调用、各带一个形状约定好的张量的操作，例如 all-reduce；某个 rank 跳过它，其他 rank 就会一直等到超时 |
| 全归约（all-reduce） | 在每个 rank 上留下所有 rank 的张量之和的集合通信；环形算法让每个 rank 发送张量的 $2(W-1)/W$ |
| reduce-scatter | 对各 rank 的张量求和，并给每个 rank 留下和的 $W$ 分之一的集合通信 |
| all-gather | 把每个 rank 的那一份拼接起来，留在每个 rank 上的集合通信 |
| 总线带宽（bus bandwidth） | nccl-tests 按每条链路计的速率：测得的大小除以时间，all-reduce 再乘以 $2(W-1)/W$，reduce-scatter 和 all-gather 乘以 $(W-1)/W$，广播乘以 1；无论 $W$ 为多少，都可以与硬件的速率相比较 |
| DDP | `DistributedDataParallel`：构造时广播 rank 0 的参数和缓冲区，然后在反向传播期间对每个桶做一次 all-reduce，以此对梯度求平均 |
| 梯度桶（gradient bucket） | DDP 在梯度算完时把它们拷贝进去的扁平缓冲区，默认 25 MiB，第一个为 1 MiB；最后一个梯度一到，就对它做 all-reduce |
| 通信钩子（communication hook） | 用 `register_comm_hook` 注册的函数，替代 DDP 对每个桶的 all-reduce，例如 `bf16_compress_hook` |
| `no_sync` | DDP 的上下文管理器，它跳过 all-reduce，使几个微批量的梯度在本地累积，最后只做一次 all-reduce；前向传播必须在它之内 |
| `torchrun` | PyTorch 的启动器：在每台服务器上为每块 GPU 启动一个进程，设置 `RANK`、`LOCAL_RANK`、`WORLD_SIZE`、`MASTER_ADDR` 和 `MASTER_PORT`；`--max-restarts` 大于默认值 0 时，任何进程失败都会让它重启整个组 |
| 零冗余优化器（ZeRO） | Zero Redundancy Optimizer（Rajbhandari 等，2020）：把训练状态分片到各个 rank 上、而不是给每个 rank 复制一份的数据并行 |
| ZeRO-1、ZeRO-2、ZeRO-3 | ZeRO 逐级累加的阶段：对优化器状态分片，再把梯度也分片，再连权重也分片；第三个阶段搬运的元素是数据并行的 1.5 倍 |
| 全分片数据并行（FSDP） | Fully sharded data parallelism：PyTorch 的 ZeRO-3，在每个组的前向和反向传播之前收集它的权重，并对它的梯度做 reduce-scatter |
| FSDP2 | PyTorch 的第二个 FSDP，`torch.distributed.fsdp.fully_shard`，它把每个参数作为 DTensor 沿第一维分片，并保持参数名不变 |
| DTensor | PyTorch 的分布式张量：它记录自己的全局形状，以及在 rank 网格每一维上的一种放置方式（`Shard(dim)`、`Replicate()` 或 `Partial()`），并持有本 rank 的那一份；`to_local()` 给出这一份，`full_tensor()` 收集整个张量 |
| 根模块（root，FSDP） | 最外层的分片模块，这里持有绑定的嵌入和最终归一化；FSDP2 默认让它的权重从前向传播到反向传播一直保持收集状态 |
| `reshard_after_forward` | 一个组在前向传播之后是否释放收集来的权重，并为反向传播再收集一次；设为假时的行为类似 ZeRO-2，用内存换少一次收集 |
| 预取（prefetching，FSDP） | 在当前组计算的同时，在单独的流上启动下一个组的 all-gather；在反向传播中，预取的是前向传播中排在前面的那个组 |
| `MixedPrecisionPolicy` | FSDP2 的精度设置：`param_dtype` 用于收集的权重和计算，`reduce_dtype` 用于梯度归约（自 PyTorch 2.15 起，fp32 参数默认用 fp32） |
| `ZeroRedundancyOptimizer` | PyTorch 为 DDP 提供的 ZeRO-1：把整个参数分配给各个 rank，每个 rank 更新自己的参数，再把它们广播出去 |
| HSDP | 混合分片（hybrid sharding）：在二维网格上，每组 rank（一个节点）内部做 FSDP，组与组之间复制 |
| 分布式检查点（DCP） | `torch.distributed.checkpoint`：每个 rank 写出自己的分片，rank 0 写出一个记录全局形状和偏移量的元数据文件，因此任何分片方式都能加载它 |
| 重新分片（resharding） | 把检查点加载到不同数目的 rank 或不同的分片方式中，每个 rank 只读取其新分片所覆盖的切片 |
| 异步检查点（asynchronous checkpoint） | 先把状态拷贝（暂存）到主机内存，再在训练继续进行的同时由后台线程或进程写出的保存方式（`dcp.async_save`） |
| 张量并行（tensor parallelism） | 把每一层的矩阵拆分到一组 GPU 上，使每块 GPU 计算每一层的一部分；每个块每个微批量四次 all-reduce |
| 列并行层与行并行层（column- and row-parallel layers） | 按输出特征拆分、不需要通信的线性层，以及按输入特征拆分、其部分和要做 all-reduce 的线性层；Megatron-LM 在 MLP 和注意力中把两者配对使用 |
| 序列并行（sequence parallelism） | 同时沿序列拆分归一化和残差区域的张量并行，它把每次 all-reduce 变成字节数相同的一次 reduce-scatter 和一次 all-gather，并把这些激活值除以 $t$ |
| 设备网格（device mesh） | 带有具名维度的 rank 数组，例如 (dp, pp, cp, tp)；在 `init_device_mesh` 中，最后一维由编号相邻的 rank 组成 |
| 损失并行（loss parallelism） | 在按词表拆分的 logits 上计算交叉熵，每个词元交换三个数，而不是收集 $V$ 个 logits（PyTorch 中的 `loss_parallel()`） |
| 流水线并行（pipeline parallelism） | 把层的堆叠拆分成位于不同 GPU 上的阶段，各阶段为每个微批量点对点地向前传递激活值、向后传回梯度 |
| 流水线气泡（pipeline bubble） | 流水线的一步中，各阶段等待流水线填充和排空的时间所占的比例：$p$ 个阶段、$m$ 个微批量时为 $(p-1)/(m+p-1)$ |
| GPipe | 先运行全部前向传播、再运行全部反向传播的流水线调度，因此每个阶段要持有全部 $m$ 个微批量的激活值 |
| 1F1B | 流水线填满后交替进行一次前向传播和一次反向传播的调度（PipeDream-Flush）：气泡与 GPipe 相同，但最多只持有 $p$ 个微批量 |
| 交错 1F1B（interleaved 1F1B） | 每块 GPU 持有 $v$ 个层分块的 1F1B，它把气泡时间除以 $v$，代价是 $v$ 倍的点对点通信量 |
| 上下文并行（context parallelism） | 把每个序列拆分到多块 GPU 上；除注意力外，每一层只处理自己的词元，注意力则收集其他 GPU 的键和值 |
| 环形注意力（ring attention） | 一种上下文并行：在环形排列的 GPU 之间传递键和值的块，同时在当前块上计算，再用在线 softmax 合并结果 |
| 并行布局（layout，4D 并行） | 张量、上下文、流水线和数据并行的并行度，从最内层起依次排列，其乘积为 GPU 数：Llama 3 405B 在 16,384 块 GPU 上采用 $8\times1\times16\times128$ |
| 会合（rendezvous） | 一个作业的各个 `torchrun` 代理在第一次集合通信之前交换地址、商定 rank 的会合点；c10d 后端的会合点是位于 `--rdzv-endpoint` 的一个键值存储 |
| 弹性代理（elastic agent） | `torchrun` 在每个节点上的管理进程：它启动并监视各个工作进程，任何一个失败时就把它们全部停止并重启，最多 `--max-restarts` 次 |
| 弹性作业（elastic job） | 节点数可以在最小值和最大值之间变化的作业（`--nnodes=min:max`）；丢失一个节点会留下一个更小、world size 也随之改变的组 |
| 集合通信超时（collective timeout） | PyTorch 判定一次集合通信失败之前允许它等待的时间，在 `init_process_group` 中设置：默认 NCCL 为 10 分钟，其他后端为 30 分钟 |
| 看门狗（watchdog） | NCCL 后端的线程，每秒检查一次尚未完成的集合通信，默认在超时或出错后、待飞行记录器转储完毕时中止进程 |
| 飞行记录器（flight recorder） | PyTorch 为每个进程保存最近若干次集合通信（默认 2,000 次）的环形缓冲区，带有序号、状态和时间，失败时转储，由 `torchfrtrace` 合并 |
| 挂起（hang） | 作业停止推进却不报错，直到超时触发；要检查的是那个从未到达其他 rank 正在等待的集合通信的 rank |
| 掉队节点（straggler） | 能工作但很慢的 rank；在同步作业中，它决定每个 rank 的步时间，表现为在每次集合通信中最后到达 |
| 原子检查点（atomic checkpoint） | 以临时名字写出、完成后再重命名的检查点，这样崩溃永远不会留下一个被截断的文件让重启去加载 |
| 重新排队（requeue） | 节点故障后，Slurm 以同一个作业 ID 从脚本开头重启整个批处理作业（`--requeue`；次数记在 `SLURM_RESTART_COUNT` 中） |
| JobSet | 一个 Kubernetes API，把一组 Job 作为一个整体运行，具有稳定的主机名，以及会把它们全部重建的失败策略 |
| 容器镜像（container image） | 冻结的软件栈，例如 NGC 的 PyTorch 镜像，它固定了 PyTorch、它的 CUDA 库和 NCCL；主机只提供 GPU 驱动 |
| 轨道（rail） | 一种网络设计：每个节点的第 $i$ 块网卡都连到同一台交换机，即第 $i$ 条轨道；NCCL 尽量让节点之间的通信走序号相同的网卡 |

## 完整的训练 {#part3}

| 术语 | 含义 |
|---|---|
| 运行计划（run plan） | 一次运行的模型、词元、内存、并行布局、时间、费用、检查点、评估和风险，每一项都由写明的假设推出 |
| 规划假设（planning assumption） | 计划无法推导出的输入，例如峰值速率、价格或 MFU；写明其来源和日期，运行开始后由测量取代 |
| 词元优先（tokens first） | 从固定的训练词元数出发，规划出它所需的预算 |
| 预算优先（budget first） | 从以金额或 GPU 小时计的固定预算出发，规划出它能换来的词元 |
| 预留（reserve） | 不给主运行使用的那部分预算，这里是 20%，用于冒烟测试、扫描、重启以及比计划慢的运行 |
| 每参数词元数（tokens per parameter） | $D/N$；约 20 是计算最优的，更多则是为了更便宜的推理而过度训练 |
| 微批量（micro-batch） | 一块 GPU 在一次前向和反向传播中处理的 $b$ 个序列 |
| 梯度累积（gradient accumulation） | 在一次优化器步之前把 $m$ 个微批量的梯度加起来，以达到全局 batch $B=b\,m\,W$ |
| 内存上限（memory limit） | 计划允许占用的 GPU 内存份额，这里是 80 GB 中的 72 GB，为缓冲区、工作区和碎片留出空间 |
| 关键路径（critical path） | 一步必须等待的那串操作；位于其上的通信，例如张量并行的 all-reduce，会直接加到步时间上 |
| 评估占比（evaluation share） | 运行期间的评估所花费的训练计算量比例 |
| 只含权重的检查点（weights-only checkpoint） | 只有 bf16 权重，每个参数 2 字节，保存下来用于损失曲线、评估和平均；完整的检查点每个参数 12 字节，能恢复运行 |
| 风险登记表（risk register） | 一张表，列出一次运行中可能出什么问题、问题的迹象、缓解措施，以及由谁盯着 |
| 竞价实例（spot instance） | 以低于按需价格出售、供应商可以收回的云 GPU，所以在它上面的运行必须经常保存并自动重启 |
| 每个来源的损失（loss per source） | 对一个数据来源的序列取平均的训练损失或留出损失；只有一个来源的损失在变，就指向它的数据 |
| 数据混合（mixture） | 每个来源在一个 batch 中的权重；在模块 10 的 `MixtureLoader` 中，就是每个 batch 从每个来源抽取的窗口数，与数据加载器的位置一起保存 |
| 最大的注意力 logit（largest attention logit） | 对所有头和位置取的 $\max q\cdot k/\sqrt{d_h}$；它增大会让 softmax 变成独热的，QK-norm 约束它 |
| 平均 log Z（mean log Z） | 输出 softmax 的对数归一化项的平均值，z-loss 把它拉向 0；一个全零的分片教会模型输出同一个词元时，它上升了 |
| 尖峰规则（spike rule） | 把记录的统计量变成告警的明确检验，例如梯度范数达到其滚动中位数的若干倍，或者损失远离其滚动平均值 |
| 尖峰分数（spike score） | OLMo 2 的度量：一个序列中与前 1,000 个值的滚动平均相差至少七个标准差的值所占的百分比 |
| 宽限期（grace period） | 告警之后，处置策略在回滚之前等待的步数，看数字是否会恢复 |
| 险情（near miss） | 通过了尖峰规则、但远超寻常的一步，值得对它的 batch 做一次事后分析 |
| 回滚（rollback） | 从尖峰之前保存的检查点重新开始，通常跳过出问题的 batch |
| 跳过 batch（skipping batches） | 像 PaLM 那样，让数据加载器越过尖峰之前和期间见过的 batch；只有当每个 batch 都是数据加载器位置的函数时才可行 |
| 数据守卫（data guard） | 数据加载器中的一项检查，它拒绝某些 batch，例如含有一个完全由文本结束词元组成的窗口的 batch；被拒绝的 batch 被跳过并列出 |
| 重跑状态机（rerun state machine） | Megatron-LM 的实验性机制：对损失为 NaN 或出现尖峰的一步，先在同一块 GPU 上重跑，再从检查点在另一块 GPU 上重跑，以区分瞬时故障、有故障的 GPU 和数据 |
| batch 大小递增（batch-size ramp） | 像 Llama 3 和 PaLM 那样，以较小的全局 batch 开始一次运行，再分阶段增大 |
| 退火测试（annealing test） | 在含有候选来源的数据混合上对一个训练了一部分的模型做一次短暂的衰减，以评判这个来源；OLMo 2 把它的版本称为微退火（microanneal） |
| 模型汤（souping） | OLMo 2 对从同一个检查点出发、数据顺序不同的几次运行的权重取平均的叫法 |
| 检查点平均（checkpoint averaging） | 发布一次运行的几个检查点权重的平均值，可以根据保存的权重离线计算，也可以在线维护一个移动平均 |
| lm-evaluation-harness | EleutherAI 的评估框架（`lm_eval`，这里是 0.4.13 版）：任务是 YAML 文件，按对数似然、滚动对数似然或生成结果打分 |
| 任务（task，harness） | 一个 YAML 文件，写明数据集、一篇文档如何变成提示词、它的答案选项，以及要报告的指标 |
| 完形填空格式（cloze formulation，CF） | 把每个答案的文本当作问题的续写来打分；小模型或训练早期的模型只有在这种格式下才高于随机水平 |
| 多项选择格式（multiple-choice formulation，MCF） | 把选项列在字母之后，按 `Answer:` 之后的字母打分；强模型用这种格式得分更高 |
| 少样本提示词（few-shot prompt） | 放在问题之前的已解答示例；OLMES 从每个任务的训练集中精选五个，用空行隔开 |
| `acc_norm` | harness 按选项每字符的对数似然做出的选择，不计前面的空格；`acc_bytes` 则除以 UTF-8 字节数 |
| 逐点互信息（pointwise mutual information，PMI） | 选项在问题之后的对数似然减去它在没有问题时的对数似然，使在任何上下文中都很可能出现的答案占不到便宜（`acc_mutual_info`） |
| OLMES | 在十个多项选择任务上评估基座模型的一套标准：固定的格式，精选的 5 样本提示词，每个任务一种归一化方式，1,000 道题的样本，取 CF 和 MCF 中较好的那个 |
| 脏示例（dirty example） | 有一个 n 元组也出现在训练数据中的测试示例（GPT-3：任意 $N$ 元组，$N$ 为以词计的示例长度的第 5 百分位数，取 8 到 13） |
| 估计性能增益（estimated performance gain） | 模型在测试集干净部分上的得分与在整个集合上的得分之差，是 Llama 3 衡量数据污染价值多少的指标 |
| safetensors | 一种权重格式：8 字节的文件头长度，一个记录名字、dtype、形状和偏移量的 JSON 文件头，以及原始的张量字节；没有任何可执行的内容，可以一次读取一个张量 |
| Llama 布局（Llama layout） | Hugging Face 为 `LlamaForCausalLM` 规定的 `config.json` 字段和权重名，transformers 和 lm-evaluation-harness 加载的就是这种布局 |
| 模型卡（model card） | 模型的文档，分为九节，从模型详情和预期用途到定量分析和注意事项；在 Hub 上就是文件夹中的 `README.md` |
| 数据表（datasheet） | 数据集的文档，由七组问题构成：动机、组成、收集、预处理、用途、分发和维护 |
| 配方（recipe） | 写下来、让别人能够重复的一次运行：数据步骤、作业脚本、训练脚本、配置，以及它们导入的代码 |
| 数据步骤（data step） | 在租用 GPU 之前、在 CPU 上一次性完成的工作：下载，按文档划分，分词成词元文件，并检查基准是否受到数据污染 |
| 冒烟测试（smoke test） | 在真实的调度和硬件上做的一次短运行，这里是 200 步，在第 100 步保存，并提前运行评估和发布；在投入长时间运行之前检查它的日志 |
| 运行当天的检查清单（run-day checklist） | 最初一百步必须显示的内容：第一个损失接近 $\ln V+\sigma^2/2$，吞吐量和 MFU 接近计划，峰值内存低于上限，一个完整的检查点，以及一次重复日志的恢复 |
| `sample-10BT` | FineWeb-Edu 的随机样本，约 100 亿个 GPT-2 词元，14 个 Parquet 文件，是 build-nanogpt 的运行和本配方所用的数据 |
| 晚一步读取（reading one step late） | 在下一步排入队列之后才读取某一步的损失和梯度范数，使主机的等待永远不会让 GPU 闲着；规则于是晚一步行动 |
| `rollback.json` | 配方在回滚时写下的记录：要回到的检查点和要跳过的微批量，由下一次尝试施加一次 |
| 复现（reproduction） | 以在同样的大小和词元数下追平一个已发表模型为目标的运行，这里是 100 亿个词元上的 GPT-2 small，在同样的词元上、按同样的打分规则评判 |
| 基线检查点（baseline checkpoint） | 用你自己的留出词元和基准规则给已发表的模型本身打分，这是与复现结果并列的公平基线 |
| llm.c 的 HellaSwag 规则 | 每个结尾在一个空格之后按每词元的对数概率打分，上下文保持原样；按这一规则 GPT-2 small 得 29.55% |
| 干净得分（clean score） | 在与训练数据没有共同 n 元组的题目上的基准得分，与在全部题目上的得分并列报告 |
| 速通（speedrun） | modded-nanogpt 的竞赛：比谁能在八块 H100 上用最短的时间达到 FineWeb 验证损失 3.28，这是 llm.c 的 GPT-2 small 复现用 45 分钟达到的损失 |
