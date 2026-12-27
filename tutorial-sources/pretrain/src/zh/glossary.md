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
