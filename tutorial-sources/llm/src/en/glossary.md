---
title: Glossary
lead: Find the English and Chinese names for 207 terms, grouped by the six parts of the course.
---

## What a foundation model is {#part1}

| English | 中文 | Meaning |
|---|---|---|
| Language model | 语言模型 | A probability distribution over the next token, given the tokens before it. |
| Token | 词元 | The unit a model reads and predicts: a word, a piece of a word, or a byte. |
| Cross-entropy | 交叉熵 | Expected negative log probability under the data distribution. The held-out mean of $-\log p$ estimates it. |
| Perplexity | 困惑度 | $2^{\mathcal L}$ for mean loss in bits per token. It gives the equivalent number of equally likely choices. |
| Bits per byte | 每字节比特数 | The model's negative log probability in bits divided by the original byte count. Compare identical text with lossless tokenisation and matching boundary rules. |
| n-gram model | n 元模型 | A model that predicts from the previous $n-1$ tokens using counts. |
| Smoothing | 平滑 | Moving probability to events unseen in training, so that none gets zero. |
| Add-$k$ smoothing | 加 $k$ 平滑 | Adding $k$ to every count; add-one, or Laplace, smoothing when $k=1$. |
| Entropy per token | 每词元熵 | For independent, identically distributed sentences with unambiguous boundaries, $H(\text{sentence})/\mathbb E[\text{length}]$ gives the entropy rate and a lower bound on long-run expected loss. |
| KL divergence | KL 散度 | The extra loss from predicting with $q$ when the data follow $p$. |
| Transfer | 迁移 | Using what was learned on one task or data set to help with another. |
| Representation | 表示 | A vector, or a whole network, that turns text into numbers a task can use. |
| Distributional hypothesis | 分布假说 | Words that occur in similar contexts tend to have similar meanings. |
| Word vector | 词向量 | A short vector for a word, learned from the contexts it appears in; also called an embedding. |
| Contextual representation | 上下文相关表示 | A vector for each occurrence of a word, computed from its sentence. |
| Fine-tuning | 微调 | Updating a pretrained model's weights on a task. |
| Linear probe | 线性探针 | A small linear classifier trained on a frozen model's features. |
| Prompting | 提示 | Writing a task, with instructions and perhaps examples, into a model's input instead of changing its weights. |
| In-context learning | 上下文学习 | Doing a task from instructions and examples in the input, with no change to the weights. |
| Foundation model | 基础模型 | A model trained on broad data, generally with self-supervision at scale, that can be adapted to many tasks. |
| Self-supervision | 自监督 | Training whose labels come from the data itself, such as the next token. |
| Emergence | 涌现 | Abilities that arise from training rather than design, some of them only at scale. |
| Homogenisation | 同质化 | Many applications built on a few models, so that they share those models' strengths and flaws. |
| Tokenizer | 分词器 | The function that cuts text into tokens from a fixed vocabulary. |
| Byte-pair encoding (BPE) | 字节对编码 | A tokenizer trained by repeatedly merging the most frequent pair of adjacent symbols. |
| Merge | 合并 | One learned rule that joins two adjacent symbols into a new token. |
| Byte-level BPE | 字节级 BPE | BPE whose base symbols are the 256 byte values, so that any text can be encoded. |
| Unigram tokenizer | Unigram 分词器 | A tokenizer that picks the most probable segmentation under token probabilities, trained by pruning a large vocabulary. |
| Viterbi algorithm | 维特比算法 | The dynamic programme that finds the most probable segmentation. |
| Tied embeddings | 嵌入权重共享 | One matrix used both to embed input tokens and to score output tokens. |
| Fertility | 每词词元数 | The number of tokens a tokenizer uses per word of a language. |

## The model and its objective {#part2}

| English | 中文 | Meaning |
|---|---|---|
| Decoder-only transformer | 仅解码器 Transformer | A stack of blocks with causal attention that predicts the next token at every position. |
| Embedding | 嵌入 | The matrix that turns each token into a vector; also the vector itself. |
| Block | 块 | Attention followed by an MLP, each adding its output to the residual stream. |
| Residual stream | 残差流 | The running vector at each position that every block reads and adds to. |
| Causal mask | 因果掩码 | Scores of $-\infty$ for later positions, so that each position attends only to itself and earlier ones. |
| MLP | 多层感知机 | The two-layer network in each block, applied to each position on its own. |
| Logits | 未归一化分数 | The scores a model gives every token of the vocabulary; their softmax is its distribution. |
| Output layer | 输出层 | The matrix that turns each position's final vector into logits over the vocabulary. |
| FLOP | 浮点运算 | One floating-point operation, such as an addition or a multiplication; a multiply-add counts as two. |
| Context | 上下文 | The tokens a model reads before predicting; its length $T$ is the most it reads at once. |
| Targets | 目标 | The values a model is trained to predict. In next-token training, each target is one position ahead of the input. |
| AdamW | AdamW | Adam with weight decay applied directly to the weights, separately from the moving averages. |
| Temperature | 温度 | A divisor of the logits before the softmax: low values sharpen the distribution, high values flatten it. |
| Greedy decoding | 贪心解码 | Always choosing the token with the largest logit. |
| Causal language modelling | 因果语言建模 | Predicting each token from the tokens before it. |
| Masked language modelling | 掩码语言建模 | Predicting randomly selected tokens from context on both sides. |
| Encoder | 编码器 | A transformer whose attention looks both ways, giving a vector for each token. |
| Encoder–decoder | 编码器-解码器 | An encoder that reads the input and a decoder that writes the output while attending to the encoder. |
| Span corruption | 片段破坏 | Dropping spans of tokens, each replaced by a sentinel, and training the model to write the spans out. |
| Sentinel | 哨兵词元 | A special token that marks where a span was dropped. |
| Prefix LM | 前缀语言模型 | A model that attends both ways over a prefix and only backwards after it, with the loss on the part after the prefix. |
| Denoiser | 去噪器 | In UL2, one corruption task in a mixture of them. |
| Replaced-token detection | 替换词元检测 | In ELECTRA, predicting whether the input token matches the original. A replacement sampled equal to the original counts as original. |
| Fill-in-the-middle (FIM) | 中间填充 | Training a decoder to write a missing middle by moving it after the suffix, behind sentinel tokens, and training left to right as usual. |
| FIM rate | FIM 比例 | The share of training documents rearranged for fill-in-the-middle. |
| PSM and SPM | PSM 和 SPM 顺序 | The prefix–suffix–middle and suffix–prefix–middle orders of a fill-in-the-middle example. |
| FIM-for-free | FIM-for-free | In the experiments of Bavarian and colleagues, training on rearranged documents often had little effect on left-to-right performance. The result depends on the data and rate. |
| Multi-token prediction | 多词元预测 | Training extra output heads, or modules, to predict tokens beyond the next one at every position. |
| Self-speculative decoding | 自投机解码 | Speculative decoding in which a model's own extra heads draft the tokens that its next-token head then checks. |

## Data {#part3}

| English | 中文 | Meaning |
|---|---|---|
| Common Crawl | Common Crawl | A public crawl of the web, released as snapshots of billions of pages. |
| Extraction | 正文抽取 | Finding the main text of a web page in its HTML. |
| Language identification | 语言识别 | Scoring a document per language, usually with a classifier over character n-grams. |
| Heuristic filter | 启发式过滤 | A rule on cheap statistics of a document, such as its length or its share of symbols. |
| Reference text | 参考文本 | A sample of the text a classifier filter should keep more of: its positives. |
| Quality classifier | 质量分类器 | A model that scores documents by how much they resemble reference text, or by a larger model's ratings of quality. |
| Precision | 精确率 | The share of removed documents that should have been removed. |
| Recall | 召回率 | The share of documents that should have been removed that were. |
| Exact duplicate | 精确重复 | A document identical to another after normalisation. |
| Near duplicate | 近似重复 | A document that shares most of its text with another. |
| Shingle | 连续词片段 | A run of $n$ consecutive words in a document. |
| Jaccard similarity | Jaccard 相似度 | Intersection size divided by union size for two sets with nonempty union. |
| MinHash | MinHash | Estimating Jaccard similarity from how often minimum hash values agree. |
| Signature | 签名 | In MinHash, one minimum per hash function for each document, giving $k$ values for $k$ functions. |
| Locality-sensitive hashing (LSH) | 局部敏感哈希 | Putting signatures into buckets band by band, so that mostly similar documents are compared. |
| Band | 带 | A group of $r$ signature values; two documents become candidates if all $r$ agree in at least one band. |
| Threshold (LSH) | 阈值 | A guide to where candidates become common is $(1/b)^{1/r}$ for $b$ bands of $r$ rows. The ideal curve is S-shaped only for $b,r\ge2$. |
| Candidate pair | 候选对 | Two documents that share a bucket in some band, and are then compared. |
| Contamination | 数据污染 | Test items present in the training data. |
| Decontamination | 去污染 | Removing training text that shares long n-grams with an evaluation set. |
| Canary string | 金丝雀字符串 | A unique random string placed in a benchmark's files so that pipelines can filter them out and training on them can be detected. |
| Mixture weights | 混合权重 | The share of training tokens that each source supplies. |
| Upsampling | 上采样 | Training on a source more often than its size alone would give. |
| Temperature sampling | 温度采样 | Sampling sources with probabilities proportional to $q_i^{1/\tau}$, for a temperature $\tau$. |
| Epoch | 轮 | One full pass over a source. |
| Synthetic data | 合成数据 | Training text generated by a model. |
| Proxy model | 代理模型 | A small model trained to make a decision, such as mixture weights, that is then used for a large one. |
| Model collapse | 模型崩溃 | The loss of a distribution's tails when each generation of models trains on the output of the previous one in place of real data. |
| Word salad | 词语沙拉 | Real words in random order: text with the form of prose but no content. |
| Datasheet | 数据表 | A record of why a data set was made, what it contains, how it was collected and processed, and how it may be used. |
| Data card | 数据卡 | A structured summary of a data set, in the spirit of a datasheet. |
| Manifest | 清单 | A list of every component of a corpus with its source, date, licence, filters and token count. |

## Scale {#part4}

| English | 中文 | Meaning |
|---|---|---|
| Power law | 幂律 | A relation $y=cx^{-\alpha}$, a straight line on log–log axes. |
| Scaling law | 缩放定律 | A fitted formula for the loss in terms of model size, data and compute. |
| Irreducible loss | 不可约损失 | The asymptote $E$ in a fitted scaling law. It can differ from the true entropy rate through model limitations or fitting error. |
| IsoFLOP profile | 等计算量曲线 | The final losses of models of different sizes trained with the same compute. |
| Compute-optimal | 计算最优 | The model size and token count that give the lowest loss for a compute budget. |
| Tokens per parameter | 每参数词元数 | Training tokens divided by parameters; about 20 at Chinchilla's budgets. |
| Over-training | 过度训练 | Using more tokens for a model of a given size than the training-compute optimum calls for, often to reach a quality target with a smaller model. |
| Emergent ability | 涌现能力 | An ability absent in smaller models and present in larger ones, not predicted by extrapolation. |
| Warmup | 预热 | Raising the learning rate from near zero over the first steps of a run. |
| Cosine decay | 余弦衰减 | Lowering the learning rate along half a cosine from its peak to a floor. |
| Warmup–stable–decay | 预热-稳定-衰减 | A schedule that holds the peak learning rate for most of a run and decays only at the end. |
| Gradient noise scale | 梯度噪声尺度 | A proxy for the batch size at which the expected squared error of a batch gradient matches the squared norm of the population gradient, under independent sampling. |
| Critical batch size | 临界批量 | The batch at which a run needs twice the fewest steps and twice the fewest tokens; well beyond it, larger batches barely reduce the steps. |
| Standard parametrisation | 标准参数化 | Weights initialised with variance $1/\text{fan-in}$ and one learning rate for all layers. |
| μP | 最大更新参数化 | A way of scaling a network and its updates with width to make hyperparameters such as the learning rate more transferable. |
| μTransfer | μTransfer | Tuning hyperparameters on a small model in μP and using them unchanged on a large one. |
| Loss spike | 损失尖峰 | A sudden jump in the training loss, which may recover or diverge. |
| Gradient clipping | 梯度裁剪 | Rescaling the gradient when its norm exceeds a threshold. |
| z-loss | z-loss | A penalty on $(\log Z)^2$ that holds the logarithm of the softmax normaliser $Z$ near zero. |
| QK-norm | QK-norm | Normalising queries and keys before their dot product, which bounds attention scores. |
| bf16 | bf16 | A 16-bit float with fp32's 8 exponent bits and 7 fraction bits. |
| Mixed precision | 混合精度 | Computing in 16 bits while keeping a 32-bit master copy of the weights and the optimiser state. |
| Activation checkpointing | 激活检查点 | Keeping only some activations and recomputing the rest in the backward pass. |
| ZeRO | ZeRO | Partitioning optimiser state among data-parallel workers. Later stages also partition gradients and then parameters. |
| Model FLOPs utilisation | 模型浮点运算利用率 | The share of a GPU's peak FLOP rate that the model's own computation achieves. |
| Data, tensor, pipeline and context parallelism | 数据并行、张量并行、流水线并行和上下文并行 | Splitting the batch, each matrix multiplication, the layers, or a long sequence across GPUs. |
| Adafactor | Adafactor | An optimiser that stores a weight matrix's second moment as row and column sums, $n+m$ numbers instead of $nm$. |
| Lion | Lion | An optimiser, found by program search, that steps by the sign of an interpolated momentum and keeps one state per parameter. |
| Shampoo | Shampoo | An optimiser that preconditions each weight matrix's gradient from the left and the right with inverse roots of accumulated $GG^\top$ and $G^\top G$. |
| SOAP | SOAP | AdamW run in the eigenbasis of Shampoo's two matrices, with the basis recomputed every few steps. |
| Orthogonalisation | 正交化 | Replacing a matrix $U\Sigma V^\top$ by $UV^\top$: the same singular vectors, with every singular value set to 1. |
| Newton–Schulz iteration | 牛顿-舒尔茨迭代 | A polynomial matrix iteration that pushes a matrix's singular values towards 1 using only matrix products. |
| Muon | Muon | An optimiser for hidden weight matrices that orthogonalises the momentum with a few Newton–Schulz steps. |
| MuonClip | MuonClip | Muon with QK-Clip, which rescales an attention head's query and key weights when its largest logit exceeds a threshold; used to train Kimi K2. |
| Matrix-based optimiser | 基于矩阵的优化器 | An optimiser that multiplies the gradient by matrices, as Shampoo, SOAP and Muon do, instead of scaling each entry separately. |

## Using and understanding foundation models {#part5}

| English | 中文 | Meaning |
|---|---|---|
| Benchmark | 基准 | A set of questions with known answers, used to compare models. |
| Few-shot prompt | 少样本提示词 | A prompt that shows some solved examples before the question; a zero-shot prompt shows none. |
| Length normalisation | 长度归一化 | Dividing an answer's log-likelihood by its number of tokens or characters. |
| Standard error | 标准误 | The standard deviation of an estimate, such as an accuracy, across samples of questions. |
| Paired comparison | 配对比较 | Comparing models on the same examples. For accuracy the score difference depends on discordant answers. Pairing lowers variance when the correctness indicators are positively correlated. |
| Wilson interval | Wilson 区间 | A confidence interval for a proportion: every value whose own normal interval contains the observed proportion. It stays sensible near 0 and 1. |
| Full fine-tuning | 全量微调 | Updating every weight of a pretrained model on a task. |
| LoRA | LoRA | Learning a weight update as the product of two thin matrices, with the pretrained weights frozen. |
| QLoRA | QLoRA | LoRA on a model whose frozen weights are stored in 4 bits. |
| Distillation | 蒸馏 | Training a student model to match a teacher's softened distribution. |
| Soft targets | 软目标 | A teacher's probabilities at a temperature, used as a student's targets. |
| Forgetting | 遗忘 | The loss of earlier abilities when a model trains on new data. |
| Replay | 回放 | Mixing a share of the original data into continued training, to limit forgetting. |
| Vision transformer | 视觉 Transformer | A transformer that reads an image as a sequence of patches. |
| CLIP | CLIP | Image and text encoders trained together to match images with their captions. |
| Vision–language model | 视觉-语言模型 | A language model that reads an image encoder's outputs, through a connector, as tokens. |
| Mixture of experts | 混合专家 | A layer of several MLPs, the experts, of which a router chooses a few for each token. |
| Active parameters | 激活参数 | The parameters used for one token; in a mixture of experts, fewer than the total. |
| Load-balancing loss | 负载均衡损失 | An auxiliary loss that pushes a router to spread tokens evenly over its experts. |
| State-space model | 状态空间模型 | A model that updates a hidden state as inputs arrive. A linear recurrence with fixed matrices and zero initial state gives a convolution. |
| Logit lens | Logit 透镜 | Applying the final readout to an intermediate residual stream, with the appropriate final normalisation. |
| Probe | 探针 | A small classifier trained to read a property from a model's activations. |
| Activation patching | 激活修补 | Copying an activation from one run into another to test whether it carries some information. |
| Superposition | 叠加 | Storing more features than dimensions, as non-orthogonal directions, which works when features are sparse. |
| Sparse autoencoder | 稀疏自编码器 | A model that rewrites activations as many mostly-zero numbers, each a candidate feature. |
| Memorisation | 记忆 | A model's ability to reproduce passages of its training data word for word. |
| Model card | 模型卡 | A document released with a model stating its uses, training, evaluations, limits and ethical considerations. |

## Pretraining in depth {#part6}

| English | 中文 | Meaning |
|---|---|---|
| Post-norm | 后置归一化 | Normalising the stream after each residual addition, $x\leftarrow\mathrm{Norm}(x+F(x))$, as the original transformer did; without a warmup it trains badly or diverges. |
| Pre-norm | 前置归一化 | Normalising each sublayer's input, $x\leftarrow x+F(\mathrm{Norm}(x))$, which leaves the stream's own path free of normalisation. |
| Final norm | 最终归一化 | The normalisation between a pre-norm model's last block and its output layer, which undoes the stream's growth with depth. |
| RMSNorm | 均方根归一化 | Normalisation that divides a vector by its root mean square and multiplies it by a learned gain, without subtracting the mean. |
| Logit soft-capping | logit 软上限 | Replacing a logit $z$ by $c\tanh(z/c)$, which keeps it between $-c$ and $c$; Gemma 2 caps attention scores at 50 and output logits at 30. |
| Sinusoidal positions | 正弦位置编码 | Fixed vectors of sines and cosines at geometrically spaced frequencies, added to the embeddings by the original transformer. |
| Rotary position embedding (RoPE) | 旋转位置编码 | Rotating query and key coordinate pairs according to position. For fixed input vectors the positional contribution to a score depends only on their signed offset. |
| RoPE base | RoPE 基数 | The constant $b$ in RoPE's frequencies $b^{-2i/d_h}$; a larger base slows the slowest pairs. |
| ALiBi | 线性偏置注意力 | Positions entered as a penalty on attention scores proportional to the distance, with a fixed slope for each head. |
| Gated MLP | 门控 MLP | An MLP that multiplies two projections of its input entry by entry, one of them after a nonlinearity. |
| SwiGLU | SwiGLU | A gated MLP whose gate is $\mathrm{SiLU}(z)=z\,\sigma(z)$, about $\tfrac83d$ wide to match a ReLU MLP four times wider. |
| KV cache | 键值缓存 | The keys and values of earlier tokens, kept in every layer so that generating a token need not recompute them. |
| Multi-query attention | 多查询注意力 | Attention in which all query heads share one key head and one value head. |
| Grouped-query attention | 分组查询注意力 | Attention in which each group of query heads shares one key and value head, between multi-head and multi-query attention. |
| In-context learning score | 上下文学习分数 | The mean loss on the 500th token of a context minus that on the 50th, a measure of how much a model gains from its context (Olsson and others, 2022). |
| Induction head | 归纳头 | An attention head that, at a token A, attends to the token that followed an earlier A and copies it, completing [A][B] … [A] with [B]. |
| Previous-token head | 前一词元头 | An attention head that attends to the position just before its own and copies that token into the residual stream. |
| K-composition | K 组合 | A later attention head's keys reading what an earlier head wrote into the residual stream, as an induction head reads a previous-token head. |
| Phase change | 相变 | The narrow window early in training in which induction heads form, the in-context learning score falls to about $-0.4$ nats and the loss curve shows a bump (Olsson and others, 2022). |
| Smeared keys | 混合键 | Keys mixed with the previous position's key by a learned weight, which lets a single attention layer express an induction head. |
| Copyable target | 可复制的目标 | In a sequence with a repeated stretch, a token that copying what followed the earlier occurrence of the current token predicts. |
| Extractable | 可提取的 | Of a string in the training data: reproduced by greedy decoding when the model is prompted with the tokens that precede it there. |
| Relevant documents | 相关文档 | For a factual question, the pretraining documents in which its main entity and its answer appear together (Kandpal and others, 2023). |
| Knowledge extraction | 知识提取 | Using a stored fact to answer a question worded differently from the text the fact was learned from. |
| Knowledge augmentation | 知识增强 | Rewriting the pretraining text about an entity in varied wordings and orders, which lets questions retrieve its facts (Allen-Zhu and Li, 2023). |
| Padding | 填充 | Filling unused slots with dummy tokens excluded as targets. Dense kernels may still process them. |
| Packing | 打包 | Putting several documents in one training row. |
| Concatenation | 拼接 | Packing by joining documents, each followed by an end-of-text token, into one stream cut into rows of $T$. |
| End-of-text token | 文本结束词元 | A sentinel, such as `<\|endoftext\|>`, after every document to mark where it ends. |
| Truncation | 截断 | Cutting a document across two rows, so that its second piece trains without the first as context. |
| Best-fit packing | 最佳适应打包 | Cutting only documents longer than $T$, then placing the pieces, longest first, in the open row with the least room that holds each (Ding and others, 2024). |
| Document mask | 文档掩码 | Block-diagonal causal attention within each piece, including the current token. For independent training also mask targets that cross document boundaries. |
| Attention across documents | 跨文档注意力 | Attention between unrelated documents in a packed row, which the causal mask alone allows. |
| Wavelength | 波长 | For RoPE pair $i$, one continuous turn spans $2\pi/\theta_i$ token spacings. Integer positions sample only discrete phases. |
| Position interpolation | 位置插值 | Dividing positions by $\kappa=T'/T$. The largest offset becomes $T-1/\kappa$, slightly above $T-1$ when extending the window. |
| YaRN | YaRN | A RoPE extension that blends rescaled and original frequencies according to $T/\lambda_i$ and adjusts the attention temperature. |
| Per-source length upsampling | 按来源对长文档上采样 | Upsampling long documents within each source while keeping each source's share of the mixture (Fu and others, 2024). |
| Needle in a haystack | 大海捞针测试 | A test that hides a fact at a chosen depth in long filler text and asks for it at the end (Kamradt, 2023). |
| Effective context length | 有效上下文长度 | In RULER, the longest length at which a model's average score beats Llama 2 7B's at 4K, 85.6% (Hsieh and others, 2024). |
| Main phase | 主阶段 | The longest stage of a run, on the broad mixture at a high learning rate that is held or decays slowly. |
| Annealing | 退火 | Lowering the learning rate late in training, sometimes while increasing the share of selected sources. |
| Mid-training | 中期训练 | OLMo 2's name for a short stage after the main phase, on a focused mixture while the learning rate decays to zero. |
| Long-context stage | 长上下文阶段 | A late stage of pretraining on longer sequences, which extends the context window. |
| Checkpoint averaging | 检查点平均 | Averaging weights from several steps of one run. The gain depends on how correlated the checkpoints are and how much the weights drift. |
| Souping | 模型权重平均 | Averaging the weights of several runs that start from the same checkpoint, such as mid-training runs with different data orders. |
| Decision accuracy | 决策准确率 | The share of pairs of corpora that small experiments put in the same order as the large target models (Magnusson and others, 2025). |
| Microannealing | 微退火 | A short learning-rate decay on a candidate mixture starting from a trained checkpoint, used by OLMo 2 to assess data. |
| Silent data corruption | 静默数据损坏 | Hardware computing wrong values without raising an error. |
| Effective training time | 有效训练时间 | The share of elapsed time spent on useful training, after saves, lost work and restarts. |
| Mean time between failures | 平均故障间隔时间 | Mean running time between job failures. It scales inversely with GPU count in a model of independent equal-rate failures where any one stops the job. |
| Young's interval | Young 间隔 | The first-order interval $\sqrt{2\delta M}$ balancing save pauses of duration $\delta$ against replay for rare failures spaced by $M$ on average. |
| Spike score | 尖峰分数 | In OLMo 2, the percentage of values at least seven standard deviations away from a rolling mean over 1,000 values. |
| Rollback | 回滚 | Restarting from a checkpoint before a problem, such as a loss spike, often skipping the batches around it. |
