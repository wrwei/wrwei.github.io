---
title: 术语表
lead: 按课程的六个部分查找 207 个术语的中英文名称和释义。
---

## 什么是基础模型 {#part1}

| English | 中文 | 含义 |
|---|---|---|
| Language model | 语言模型 | 给定前面的词元时，下一个词元的概率分布。 |
| Token | 词元 | 模型读取和预测的单位：一个单词、单词的一部分或一个字节。 |
| Cross-entropy | 交叉熵 | 在数据分布下，负对数概率的期望。可用留出数据上 $-\log p$ 的均值估计。 |
| Perplexity | 困惑度 | 平均损失以每词元比特数计时为 $2^{\mathcal L}$，表示等效的等概率选项数。 |
| Bits per byte | 每字节比特数 | 模型给出的负对数概率（比特）除以原文字节数。比较时应使用相同的文本、无损分词和一致的边界规则。 |
| n-gram model | n 元模型 | 用计数、根据前 $n-1$ 个词元做预测的模型。 |
| Smoothing | 平滑 | 把概率挪给训练中没见过的事件，使任何事件的概率都不为零。 |
| Add-$k$ smoothing | 加 $k$ 平滑 | 给每个计数加上 $k$；$k=1$ 时称为加一平滑或拉普拉斯平滑。 |
| Entropy per token | 每词元熵 | 对独立同分布、边界明确的句子，$H(\text{句子})/\mathbb E[\text{长度}]$ 是熵率，也是长期平均期望损失的下界。 |
| KL divergence | KL 散度 | 数据服从 $p$ 而用 $q$ 预测时多出的损失。 |
| Transfer | 迁移 | 把在一个任务或数据集上学到的东西用于帮助另一个。 |
| Representation | 表示 | 把文本变成任务可用的数字的向量，或一整个网络。 |
| Distributional hypothesis | 分布假说 | 出现在相似语境中的词往往具有相近的含义。 |
| Word vector | 词向量 | 从一个词出现的上下文中学到的短向量；也称为嵌入。 |
| Contextual representation | 上下文相关表示 | 词的每一次出现各自的向量，由它所在的句子算出。 |
| Fine-tuning | 微调 | 在某个任务上更新预训练模型的权重。 |
| Linear probe | 线性探针 | 在冻结模型的特征上训练的小型线性分类器。 |
| Prompting | 提示 | 把任务连同说明（也许还有示例）写进模型的输入，而不改变它的权重。 |
| In-context learning | 上下文学习 | 根据输入中的说明和示例完成任务，不改变权重。 |
| Foundation model | 基础模型 | 在广泛数据上训练（通常采用大规模自监督）、能适配许多任务的模型。 |
| Self-supervision | 自监督 | 标签来自数据本身的训练，例如以下一个词元为标签。 |
| Emergence | 涌现 | 来自训练而非设计的能力，其中一些只在大规模时出现。 |
| Homogenisation | 同质化 | 许多应用建立在少数几个模型之上，因此共享这些模型的长处和缺陷。 |
| Tokenizer | 分词器 | 把文本切成固定词表中的词元的函数。 |
| Byte-pair encoding (BPE) | 字节对编码 | 通过反复合并最常见的相邻符号对来训练的分词器。 |
| Merge | 合并 | 学到的一条规则，把两个相邻符号连成一个新词元。 |
| Byte-level BPE | 字节级 BPE | 基本符号为 256 个字节值的 BPE，因此任何文本都能编码。 |
| Unigram tokenizer | Unigram 分词器 | 在词元概率下选出最可能切分的分词器，通过修剪一个大词表来训练。 |
| Viterbi algorithm | 维特比算法 | 找出最可能切分的动态规划。 |
| Tied embeddings | 嵌入权重共享 | 同一个矩阵既用来嵌入输入词元，又用来给输出词元打分。 |
| Fertility | 每词词元数 | 分词器对某种语言的每个单词使用的词元数。 |

## 模型与训练目标 {#part2}

| English | 中文 | 含义 |
|---|---|---|
| Decoder-only transformer | 仅解码器 Transformer | 由使用因果注意力的块堆叠而成，在每个位置预测下一个词元。 |
| Embedding | 嵌入 | 把每个词元变成向量的矩阵；也指这个向量本身。 |
| Block | 块 | 注意力后接一个 MLP，两者都把各自的输出加到残差流上。 |
| Residual stream | 残差流 | 每个位置上不断累加的向量，每个块都从中读取并向其累加。 |
| Causal mask | 因果掩码 | 给后面的位置打 $-\infty$ 分，使每个位置只关注自身和之前的位置。 |
| MLP | 多层感知机 | 每个块中的两层网络，对每个位置单独作用。 |
| Logits | 未归一化分数 | 模型给词表中每个词元打的分数；它们的 softmax 就是模型的分布。 |
| Output layer | 输出层 | 把每个位置的最终向量变成词表上 logits 的矩阵。 |
| FLOP | 浮点运算 | 一次浮点运算，如一次加法或一次乘法；一次乘加算作两次。 |
| Context | 上下文 | 模型在预测之前读入的词元；其长度 $T$ 是模型一次最多能读入的词元数。 |
| Targets | 目标 | 模型在训练中需要预测的值。在下一词元预测中，每个目标比输入向后错开一个位置。 |
| AdamW | AdamW | 把权重衰减直接施加在权重上、与移动平均分开处理的 Adam。 |
| Temperature | 温度 | softmax 之前 logits 的除数：取值低使分布更尖锐，取值高使分布更平坦。 |
| Greedy decoding | 贪心解码 | 总是选择 logit 最大的词元。 |
| Causal language modelling | 因果语言建模 | 根据前面的词元预测每个词元。 |
| Masked language modelling | 掩码语言建模 | 根据两侧的上下文预测随机选出的词元。 |
| Encoder | 编码器 | 注意力双向的 Transformer，为每个词元给出一个向量。 |
| Encoder–decoder | 编码器-解码器 | 由编码器读取输入，解码器一边关注编码器一边写出输出。 |
| Span corruption | 片段破坏 | 丢掉若干词元片段，每个片段换成一个哨兵词元，并训练模型把这些片段写出来。 |
| Sentinel | 哨兵词元 | 标记片段被丢掉之处的特殊词元。 |
| Prefix LM | 前缀语言模型 | 在前缀上双向注意、在前缀之后只回看前文的模型，损失只计算前缀之后的部分。 |
| Denoiser | 去噪器 | 在 UL2 中，混合在一起的多种破坏任务中的一种。 |
| Replaced-token detection | 替换词元检测 | 在 ELECTRA 中，预测输入词元是否与原词元相同。若采样结果恰好等于原词元，就标为原词元。 |
| Fill-in-the-middle (FIM) | 中间填充 | 训练解码器写出缺失的中间段：把中间段移到后缀之后，放在哨兵词元之后，再照常从左到右训练。 |
| FIM rate | FIM 比例 | 为中间填充而重新排列的训练文档所占的比例。 |
| PSM and SPM | PSM 和 SPM 顺序 | 中间填充样本的前缀-后缀-中间顺序和后缀-前缀-中间顺序。 |
| FIM-for-free | FIM-for-free | 在 Bavarian 等人的实验中，用重排后的文档训练通常对从左到右的预测表现影响很小。结果取决于数据和重排比例。 |
| Multi-token prediction | 多词元预测 | 训练额外的输出头或模块，在每个位置预测下一个词元之后的词元。 |
| Self-speculative decoding | 自投机解码 | 一种投机解码：由模型自己的额外输出头起草词元，再由它的下一词元头检验。 |

## 数据 {#part3}

| English | 中文 | 含义 |
|---|---|---|
| Common Crawl | Common Crawl | 公开的网页抓取，以快照形式发布，每个快照有数十亿个网页。 |
| Extraction | 正文抽取 | 从网页的 HTML 中找出它的正文。 |
| Language identification | 语言识别 | 为文档给出各语言的得分，通常使用基于字符 n 元组的分类器。 |
| Heuristic filter | 启发式过滤 | 基于文档廉价统计量的规则，例如文档的长度或符号所占的比例。 |
| Reference text | 参考文本 | 分类器过滤器应当多保留的那类文本的样本，即分类器的正例。 |
| Quality classifier | 质量分类器 | 按文档与参考文本的相似程度，或按更大模型给出的质量评分，为文档打分的模型。 |
| Precision | 精确率 | 被删除的文档中本应删除的比例。 |
| Recall | 召回率 | 本应删除的文档中实际被删除的比例。 |
| Exact duplicate | 精确重复 | 规范化之后与另一篇文档完全相同的文档。 |
| Near duplicate | 近似重复 | 大部分文本与另一篇文档相同的文档。 |
| Shingle | 连续词片段 | 文档中连续 $n$ 个词组成的片段。 |
| Jaccard similarity | Jaccard 相似度 | 两个集合的交集大小除以并集大小，要求并集非空。 |
| MinHash | MinHash | 根据最小哈希值相等的频率来估计 Jaccard 相似度。 |
| Signature | 签名 | 在 MinHash 中，每个哈希函数为每篇文档给出一个最小值，$k$ 个函数共给出 $k$ 个值。 |
| Locality-sensitive hashing (LSH) | 局部敏感哈希 | 逐带把签名放进桶中，使被比较的主要是相似的文档。 |
| Band | 带 | 由 $r$ 个签名值组成的一组；两篇文档只要在至少一个带中 $r$ 个值全部相同，就成为候选。 |
| Threshold (LSH) | 阈值 | 每带 $r$ 行、共 $b$ 个带时，可用 $(1/b)^{1/r}$ 粗略估计候选对开始增多的位置。仅当 $b,r\ge2$ 时理想曲线呈 S 形。 |
| Candidate pair | 候选对 | 在某个带中共享一个桶、随后要被比较的两篇文档。 |
| Contamination | 数据污染 | 测试题出现在训练数据中。 |
| Decontamination | 去污染 | 删除与评估集共享长 n 元组的训练文本。 |
| Canary string | 金丝雀字符串 | 放在基准文件中的一个独一无二的随机字符串，使处理流程能把这些文件过滤掉，也使在这些文件上的训练能被发现。 |
| Mixture weights | 混合权重 | 每个来源所提供的训练词元的份额。 |
| Upsampling | 上采样 | 用一个来源训练的次数多于仅凭其规模应得的次数。 |
| Temperature sampling | 温度采样 | 对温度 $\tau$，以与 $q_i^{1/\tau}$ 成正比的概率采样各个来源。 |
| Epoch | 轮 | 完整地过一遍一个来源。 |
| Synthetic data | 合成数据 | 由模型生成的训练文本。 |
| Proxy model | 代理模型 | 为做出某个决定（例如混合权重）而训练的小模型，这个决定随后用于大模型。 |
| Model collapse | 模型崩溃 | 每一代模型都用上一代的输出代替真实数据来训练时，分布尾部的丢失。 |
| Word salad | 词语沙拉 | 随机排列的真实单词：有文章的形式，却没有内容的文本。 |
| Datasheet | 数据表 | 记录一个数据集为什么创建、包含什么、如何收集和处理、可以怎样使用的文档。 |
| Data card | 数据卡 | 数据集的结构化摘要，思路与数据表相同。 |
| Manifest | 清单 | 列出语料每个组成部分及其来源、日期、许可、过滤器和词元数的列表。 |

## 规模 {#part4}

| English | 中文 | 含义 |
|---|---|---|
| Power law | 幂律 | 关系式 $y=cx^{-\alpha}$，在双对数坐标上是一条直线。 |
| Scaling law | 缩放定律 | 用模型规模、数据量和计算量表示损失的拟合公式。 |
| Irreducible loss | 不可约损失 | 缩放定律拟合出的渐近值 $E$。模型能力限制和拟合误差都可能使它与真实熵率不同。 |
| IsoFLOP profile | 等计算量曲线 | 用相同计算量训练的不同规模模型的最终损失。 |
| Compute-optimal | 计算最优 | 在给定计算预算下给出最低损失的模型规模和词元数。 |
| Tokens per parameter | 每参数词元数 | 训练词元数除以参数量；在 Chinchilla 所研究的预算下约为 20。 |
| Over-training | 过度训练 | 对给定规模的模型，使用超过训练计算量最优配比的词元数，常用于让较小的模型达到所需质量。 |
| Emergent ability | 涌现能力 | 在较小的模型中不存在、在较大的模型中存在、无法通过外推预测的能力。 |
| Warmup | 预热 | 在训练最初的若干步内，把学习率从接近零逐渐提高。 |
| Cosine decay | 余弦衰减 | 沿半个余弦周期把学习率从峰值降到下限。 |
| Warmup–stable–decay | 预热-稳定-衰减 | 在训练的大部分时间里保持峰值学习率、只在最后衰减的调度。 |
| Gradient noise scale | 梯度噪声尺度 | 用来估计这样一个批量大小，在独立采样假设下，批梯度的期望平方误差等于总体梯度的平方范数。 |
| Critical batch size | 临界批量 | 训练所需的步数和词元数都是各自最小值两倍时的 batch 大小；远超过它时，更大的 batch 几乎不再减少步数。 |
| Standard parametrisation | 标准参数化 | 权重以方差 $1/\text{扇入}$ 初始化，所有层共用一个学习率。 |
| μP | 最大更新参数化 | 随宽度调整网络及其更新尺度，使学习率等超参数更容易迁移到不同宽度的模型。 |
| μTransfer | μTransfer | 在 μP 下于小模型上调好超参数，再原封不动地用于大模型。 |
| Loss spike | 损失尖峰 | 训练损失突然跳高，之后可能恢复，也可能发散。 |
| Gradient clipping | 梯度裁剪 | 在梯度的范数超过阈值时，把梯度按比例缩小。 |
| z-loss | z-loss | 对 $(\log Z)^2$ 的惩罚，把 softmax 归一化常数 $Z$ 的对数保持在零附近。 |
| QK-norm | QK-norm | 在点积之前对查询和键做归一化，从而约束注意力分数。 |
| bf16 | bf16 | 一种 16 位浮点数，有与 fp32 相同的 8 个指数位，以及 7 个尾数位。 |
| Mixed precision | 混合精度 | 用 16 位计算，同时以 32 位保存权重的主副本和优化器状态。 |
| Activation checkpointing | 激活检查点 | 只保留一部分激活值，其余的在反向传播中重新计算。 |
| ZeRO | ZeRO | 在数据并行的各工作进程间切分优化器状态。后续阶段还会依次切分梯度和参数。 |
| Model FLOPs utilisation | 模型浮点运算利用率 | 模型自身的计算所达到的 GPU 峰值浮点运算速率的比例。 |
| Data, tensor, pipeline and context parallelism | 数据并行、张量并行、流水线并行和上下文并行 | 分别把 batch、每次矩阵乘法、各层或一个长序列拆分到多块 GPU 上。 |
| Adafactor | Adafactor | 把权重矩阵的二阶矩存为行和与列和的优化器，只需 $n+m$ 个数，而不是 $nm$ 个。 |
| Lion | Lion | 通过程序搜索找到的优化器，按插值后动量的符号更新，每个参数只保存一个状态。 |
| Shampoo | Shampoo | 用累加的 $GG^\top$ 和 $G^\top G$ 的逆根，从左右两侧对每个权重矩阵的梯度做预条件的优化器。 |
| SOAP | SOAP | 在 Shampoo 两个矩阵的特征基中运行的 AdamW，每隔几步重新计算一次这个基。 |
| Orthogonalisation | 正交化 | 把矩阵 $U\Sigma V^\top$ 换成 $UV^\top$：奇异向量不变，每个奇异值都设为 1。 |
| Newton–Schulz iteration | 牛顿-舒尔茨迭代 | 一种多项式矩阵迭代，只用矩阵乘法就把矩阵的奇异值推向 1。 |
| Muon | Muon | 用于隐藏权重矩阵的优化器，用几步牛顿-舒尔茨迭代对动量做正交化。 |
| MuonClip | MuonClip | 加上 QK-Clip 的 Muon：当某个注意力头最大的 logit 超过阈值时，QK-Clip 重新缩放这个头的查询和键权重；用于训练 Kimi K2。 |
| Matrix-based optimiser | 基于矩阵的优化器 | 像 Shampoo、SOAP 和 Muon 那样用矩阵去乘梯度，而不是对每个元素单独缩放的优化器。 |

## 使用与理解基础模型 {#part5}

| English | 中文 | 含义 |
|---|---|---|
| Benchmark | 基准 | 一组答案已知的题目，用来比较模型。 |
| Few-shot prompt | 少样本提示词 | 在题目之前先给出几个已解答示例的提示词；零样本提示词则一个示例也不给。 |
| Length normalisation | 长度归一化 | 把答案的对数似然除以它的词元数或字符数。 |
| Standard error | 标准误 | 一个估计值（例如准确率）在不同题目样本之间的标准差。 |
| Paired comparison | 配对比较 | 用同一批样例比较模型。准确率之差取决于只有一个模型答对的题目。两个模型的答对指标正相关时，配对能降低方差。 |
| Wilson interval | Wilson 区间 | 比例的一种置信区间：由所有这样的值组成，其自身的正态区间包含观测到的比例。它在 0 和 1 附近仍然合理。 |
| Full fine-tuning | 全量微调 | 在某个任务上更新预训练模型的每一个权重。 |
| LoRA | LoRA | 冻结预训练权重，把权重更新学成两个细长矩阵的乘积。 |
| QLoRA | QLoRA | 在冻结权重以 4 位存储的模型上做 LoRA。 |
| Distillation | 蒸馏 | 训练学生模型去匹配教师模型软化后的分布。 |
| Soft targets | 软目标 | 教师模型在某个温度下的概率，用作学生模型的目标。 |
| Forgetting | 遗忘 | 模型在新数据上训练时丧失原有的能力。 |
| Replay | 回放 | 在继续训练时混入一部分原始数据，以限制遗忘。 |
| Vision transformer | 视觉 Transformer | 把图像当作图像块序列来读取的 Transformer。 |
| CLIP | CLIP | 联合训练的图像编码器和文本编码器，用来把图像与其描述匹配起来。 |
| Vision–language model | 视觉-语言模型 | 通过连接器把图像编码器的输出当作词元读入的语言模型。 |
| Mixture of experts | 混合专家 | 由若干个 MLP（即专家）组成的层，路由器为每个词元从中选出几个。 |
| Active parameters | 激活参数 | 处理一个词元时用到的参数；在混合专家中少于参数总数。 |
| Load-balancing loss | 负载均衡损失 | 促使路由器把词元均匀分配给各个专家的辅助损失。 |
| State-space model | 状态空间模型 | 随输入逐步更新隐状态的模型。矩阵固定且初始状态为零时，线性递推可写成卷积。 |
| Logit lens | Logit 透镜 | 对中间层的残差流做相应的最终归一化，再用模型的输出层读出词元分数。 |
| Probe | 探针 | 为从模型的激活中读出某个属性而训练的小型分类器。 |
| Activation patching | 激活修补 | 把一次运行中的某个激活复制到另一次运行中，以检验它是否携带某种信息。 |
| Superposition | 叠加 | 以彼此不正交的方向存储比维数更多的特征；在特征稀疏时行之有效。 |
| Sparse autoencoder | 稀疏自编码器 | 把激活改写成许多大多为零的数的模型，其中每个数都是一个候选特征。 |
| Memorisation | 记忆 | 模型逐字复现训练数据中某些段落的能力。 |
| Model card | 模型卡 | 随模型发布的文档，说明模型的用途、训练、评估、局限和伦理方面的考虑。 |

## 深入预训练 {#part6}

| English | 中文 | 含义 |
|---|---|---|
| Post-norm | 后置归一化 | 在每次残差相加之后对残差流做归一化，即 $x\leftarrow\mathrm{Norm}(x+F(x))$，原始的 Transformer 就是这样做的；不预热时训练效果差，甚至发散。 |
| Pre-norm | 前置归一化 | 对每个子层的输入做归一化，即 $x\leftarrow x+F(\mathrm{Norm}(x))$，让残差流自身的路径上没有归一化。 |
| Final norm | 最终归一化 | 前置归一化模型的最后一个块与输出层之间的归一化，它抵消残差流随深度的增长。 |
| RMSNorm | 均方根归一化 | 把向量除以它的均方根、再乘以可学习增益的归一化，不减去均值。 |
| Logit soft-capping | logit 软上限 | 把 logit $z$ 替换为 $c\tanh(z/c)$，使它保持在 $-c$ 和 $c$ 之间；Gemma 2 把注意力分数的上限设为 50，输出 logits 的上限设为 30。 |
| Sinusoidal positions | 正弦位置编码 | 由频率按几何级数分布的正弦和余弦组成的固定向量，原始的 Transformer 把它们加到嵌入上。 |
| Rotary position embedding (RoPE) | 旋转位置编码 | 按位置旋转查询和键的坐标对。给定输入向量时，位置对分数的影响仅取决于带符号的相对偏移。 |
| RoPE base | RoPE 基数 | RoPE 频率 $b^{-2i/d_h}$ 中的常数 $b$；基数越大，最慢的坐标对转得越慢。 |
| ALiBi | 线性偏置注意力 | 通过在注意力分数上施加与距离成正比的惩罚来引入位置，每个头有固定的斜率。 |
| Gated MLP | 门控 MLP | 把输入的两个投影逐元素相乘的 MLP，其中一个先经过非线性函数。 |
| SwiGLU | SwiGLU | 以 $\mathrm{SiLU}(z)=z\,\sigma(z)$ 为门控的门控 MLP，宽约 $\tfrac83d$，与宽度为其四倍的 ReLU MLP 参数持平。 |
| KV cache | 键值缓存 | 在每一层中保存的之前各词元的键和值，使生成一个词元时不必重新计算它们。 |
| Multi-query attention | 多查询注意力 | 所有查询头共用一个键头和一个值头的注意力。 |
| Grouped-query attention | 分组查询注意力 | 每组查询头共用一个键头和一个值头的注意力，介于多头注意力和多查询注意力之间。 |
| In-context learning score | 上下文学习分数 | 上下文第 500 个词元上的平均损失减去第 50 个词元上的平均损失，衡量模型从上下文中获益多少（Olsson 等，2022）。 |
| Induction head | 归纳头 | 一种注意力头：在词元 A 处，它关注较早一个 A 之后的词元并复制它，把 [A][B] … [A] 补全为 [B]。 |
| Previous-token head | 前一词元头 | 一种注意力头：关注紧挨在自身位置之前的位置，并把那个词元复制到残差流中。 |
| K-composition | K 组合 | 后一个注意力头的键读取前一个头写入残差流的内容，就像归纳头读取前一词元头那样。 |
| Phase change | 相变 | 训练早期的一个狭窄窗口，其间归纳头形成，上下文学习分数降到约 $-0.4$ 奈特，损失曲线出现一个凸起（Olsson 等，2022）。 |
| Smeared keys | 混合键 | 按一个学到的权重与前一个位置的键相混合的键，它让单个注意力层就能表达归纳头。 |
| Copyable target | 可复制的目标 | 在含有一段重复的序列中，能通过复制当前词元较早那次出现之后的内容来预测的词元。 |
| Extractable | 可提取的 | 指训练数据中的某个字符串：用它在那里前面的词元提示模型时，贪心解码能复现它。 |
| Relevant documents | 相关文档 | 对一个事实性问题而言，其主要实体与答案同时出现的预训练文档（Kandpal 等，2023）。 |
| Knowledge extraction | 知识提取 | 用存储的事实回答一个问题，而这个问题的措辞不同于学到这条事实时的文本。 |
| Knowledge augmentation | 知识增强 | 把预训练文本中关于某个实体的内容改写成多样的措辞和顺序，使问题能够检索到它的事实（Allen-Zhu 和 Li，2023）。 |
| Padding | 填充 | 用填充词元补齐空位，计算损失时排除这些目标。稠密内核仍可能处理它们。 |
| Packing | 打包 | 把几篇文档放进同一个训练行。 |
| Concatenation | 拼接 | 一种打包方式：把文档连成一条流，每篇后面跟一个文本结束词元，再切成长度为 $T$ 的行。 |
| End-of-text token | 文本结束词元 | 放在每篇文档之后、标出其结束位置的哨兵词元，例如 `<\|endoftext\|>`。 |
| Truncation | 截断 | 把一篇文档切开分到两行，使它的第二段在训练时没有第一段作为上下文。 |
| Best-fit packing | 最佳适应打包 | 只切开长于 $T$ 的文档，再从最长的一段开始，把每段放进仍能容纳它、剩余空间最少的已开行中（Ding 等，2024）。 |
| Document mask | 文档掩码 | 每个片段内部采用包含当前位置的因果注意力，形成分块对角掩码。要独立训练各文档，还要屏蔽跨文档的预测目标。 |
| Attention across documents | 跨文档注意力 | 打包行中无关文档之间的注意力，只用因果掩码时是允许的。 |
| Wavelength | 波长 | 对 RoPE 第 $i$ 对坐标，连续转满一圈需 $2\pi/\theta_i$ 个词元间距。整数位置只能采到离散相位。 |
| Position interpolation | 位置插值 | 将位置除以 $\kappa=T'/T$。最大偏移量变为 $T-1/\kappa$，扩展窗口时略大于 $T-1$。 |
| YaRN | YaRN | 一种扩展 RoPE 的方法，按 $T/\lambda_i$ 混合缩放后的频率与原频率，并调整注意力温度。 |
| Per-source length upsampling | 按来源对长文档上采样 | 在每个来源内部对长文档上采样，同时保持每个来源在混合中的份额（Fu 等，2024）。 |
| Needle in a haystack | 大海捞针测试 | 把一条事实藏在长段无关文本中选定的深度处，并在最后要求模型说出它的测试（Kamradt，2023）。 |
| Effective context length | 有效上下文长度 | 在 RULER 中，模型平均分超过 Llama 2 7B 在 4K 下得分（85.6%）的最长长度（Hsieh 等，2024）。 |
| Main phase | 主阶段 | 一次训练中最长的阶段，在广泛的混合数据上以较高的学习率训练，学习率保持不变或缓慢衰减。 |
| Annealing | 退火 | 训练后期降低学习率，有时同时提高特定来源的采样比例。 |
| Mid-training | 中期训练 | OLMo 2 对主阶段之后一个短暂阶段的称呼：在一个有针对性的混合上训练，同时把学习率衰减到零。 |
| Long-context stage | 长上下文阶段 | 预训练后期在更长序列上训练的阶段，用来扩展上下文窗口。 |
| Checkpoint averaging | 检查点平均 | 把同一次训练中多个步骤的权重取平均。效果取决于检查点之间的相关性和权重漂移程度。 |
| Souping | 模型权重平均 | 对从同一个检查点出发的几次训练的权重取平均，例如数据顺序不同的几次中期训练。 |
| Decision accuracy | 决策准确率 | 小规模实验给出的语料对顺序与大型目标模型一致的比例（Magnusson 等，2025）。 |
| Microannealing | 微退火 | 从已训练的检查点出发，用候选混合数据做短期学习率衰减。OLMo 2 用它评估数据。 |
| Silent data corruption | 静默数据损坏 | 硬件算出错误的值却不报错。 |
| Effective training time | 有效训练时间 | 扣除保存、丢失的工作和重启之后，用于有效训练的时间占总耗时的比例。 |
| Mean time between failures | 平均故障间隔时间 | 作业两次故障之间的平均运行时间。若各 GPU 以相同的速率独立发生故障且任一故障都会中断作业，则该时间与 GPU 数量成反比。 |
| Young's interval | Young 间隔 | 平衡保存暂停和故障后重算开销的一阶近似间隔 $\sqrt{2\delta M}$。每次暂停 $\delta$，故障较少且平均间隔为 $M$。 |
| Spike score | 尖峰分数 | 在 OLMo 2 中，与 1,000 个值的滚动均值相差至少七个标准差的观测值所占的百分比。 |
| Rollback | 回滚 | 从问题（例如损失尖峰）出现之前的检查点重新开始，常常跳过问题前后的 batch。 |
