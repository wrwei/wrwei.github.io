---
title: 公式表
lead: 每个公式都要连同旁边的条件一起看。
---

## 什么是基础模型 {#part1}

| 量 | 公式 | 条件 |
|---|---|---|
| 链式法则 | $p(x_1,\dots,x_T)=\prod_tp(x_t\mid x_{<t})$ | 按条件概率计算前 $T$ 个词元的联合概率。若要计入停止生成的概率，还需包括结束词元。 |
| 交叉熵 | $\mathcal L=-\frac1T\sum_t\log_2p(x_t\mid x_{<t})$ | 留出文本中参与计分的词元数 $T>0$。用 $\ln$ 时以奈特计。1 比特 $=\ln2\approx0.693$ 奈特。 |
| 困惑度 | $2^{\mathcal L}$，以奈特计时为 $e^{\mathcal L}$ | 每词元。 |
| 每字节比特数 | $\dfrac{-\log_2p(x_1,\dots,x_T)}{\text{字节数}}=\text{每词元比特数}\times\text{每字节词元数}$ | 比较时使用相同的非空字节串和边界约定。这里给一种编码计分，其他词元序列也可能解码为同一文本。 |
| n 元估计 | $p(w\mid c)=\#(c,w)/\#(c)$ | 上下文 $c$ 含 $n-1$ 个词元。只统计后面还有词元的出现次数。当 $\#(c)>0$ 时，未见过的后续词元概率为零。当 $\#(c)=0$ 时，估计值无定义。 |
| 加 $k$ 平滑 | $p_k(w\mid c)=\dfrac{\#(c,w)+k}{\#(c)+kV}$ | 词表大小为 $V$，伪计数 $k>0$。加一平滑取 $k=1$。若 $\#(c)=0$，每个词的概率均为 $1/V$。 |
| 交叉熵与 KL 散度 | $H(p,q)=H(p)+\mathrm{KL}(p\,\Vert\,q)\ge H(p)$ | 有限词表，同一上下文。当且仅当 $q=p$ 时取等号。若 $p(x)>0$ 且 $q(x)=0$，则损失为无穷大。 |
| 每词元熵 | $H(\text{句子})/\mathbb E[\text{长度}]$ | 句子独立同分布，平均长度和熵均有限。每句以专用结束标记结尾，长度包含该标记。公式给出长期熵率。 |
| 余弦相似度 | $\dfrac{u\cdot v}{\lVert u\rVert\,\lVert v\rVert}$ | 两个向量都必须非零。同向时相似度为 1。 |
| 嵌入参数 | $Vd$，输出层不绑定时为 $2Vd$ | 词表大小 $V$，宽度 $d$。 |
| Unigram 切分 | $\mathrm{best}(i)=\max_{j<i}\mathrm{best}(j)\,p(x_{j:i})$ | 维特比递推从 $\mathrm{best}(0)=1$ 开始。片段 $x_{j:i}$ 覆盖第 $j+1$ 到第 $i$ 个字符。词表外片段的概率记为零。 |

## 模型与训练目标 {#part2}

| 量 | 公式 | 条件 |
|---|---|---|
| 因果注意力 | $\mathrm{softmax}\big(QK^\top/\sqrt d+M\big)V$ | 单个头的键向量宽度为 $d$。若 $j>t$，则 $M_{tj}=-\infty$，否则为 0。逐行计算 softmax。 |
| 一个块的参数量 | $\approx12d^2$，其中注意力占 $4d^2$，MLP 占 $8d^2$ | 查询、键、值和输出均使用全宽投影。MLP 有两个矩阵，隐藏层宽度为 $4d$。不计偏置和增益。 |
| 解码器的参数量 | $\approx12Ld^2+Vd$。输出层权重不绑定时加 $Vd$，使用可学习的位置向量时加 $Td$。 | 采用上述结构的 $L$ 个块，词表大小为 $V$，上下文长度为 $T$。 |
| 训练计算量 | $C\approx6ND$ | 近似把 $N$ 个权重都视为每个词元使用一次的稠密矩阵元素。共 $D$ 个词元，每个词元前向约 $2N$ 次浮点运算，反向约 $4N$ 次。嵌入查表的开销更小。注意力打分和加权求和另计。 |
| 注意力自身的浮点运算 | 可见 $t$ 个词元的位置前向计算量 $\approx4Ldt$，每个词元平均 $\approx2LTd$ | 只计查询与键的点积以及对值的加权求和。跳过掩码遮住的位置对后，$T$ 个因果位置上的平均计算量为 $2Ld(T+1)$。 |
| 下一词元损失的梯度 | $\partial\mathcal L/\partial z=\mathrm{softmax}(z)-\mathrm{onehot}(y)$ | 单个目标 $y$，对应的 logits 为 $z$，损失以奈特计。以比特计时除以 $\ln 2$。若取平均损失，还要除以计分位置数。 |
| AdamW | $\theta\leftarrow\theta-\eta\Big(\dfrac{\hat m}{\sqrt{\hat v}+\epsilon}+\lambda\theta\Big)$，其中 $\hat m=\dfrac{m}{1-\beta_1^t}$，$\hat v=\dfrac{v}{1-\beta_2^t}$ | $m,v$ 是 $g,g^2$ 的移动平均，初值为零，$t\ge1$。模块 5 对偏置取 $\lambda=0$。 |
| 温度 | $p_i\propto e^{z_i/\tau}$ | 当 $\tau>0$ 时，有限的 logit 对应正概率。当 $\tau\to0^+$ 时，概率均分给所有最大值。最大值唯一时，极限为贪心解码。$\tau>1$ 使分布更平坦。 |
| 掩码语言建模 | 选取约 15% 的可选词元。其中 80% 换成 `[MASK]`，10% 随机替换，10% 有意保留原词元。 | BERT 的词元预测损失覆盖所有选中位置。随机替换也可能抽到原词元。 |
| 片段破坏 | 以平均长度为 3 的片段丢掉约 15% 的词元，每个片段换成一个哨兵词元 | 按 T5 论文中的示意，目标序列中每个片段紧跟对应的哨兵词元，末尾再加一个哨兵词元。 |
| 中间填充（PSM） | `<PRE>` 前缀 `<SUF>` 后缀 `<MID>` 中间 `<EOT>` | 在选中的文档中随机选两个字符边界切分，对所有片段从左到右训练。[Bavarian 等](https://arxiv.org/abs/2207.14255)建议 FIM 比例取 50% 至 90%。SPM 排列为 `<PRE>` `<SUF>` 后缀 `<MID>` 前缀 中间 `<EOT>`。 |
| 多词元预测 | $\mathcal L_n=-\sum_t\sum_{i=1}^n\log p_i(x_{t+i}\mid x_{\le t})$ | $n$ 个并行预测头共用主干，跳过超出序列的目标。DeepSeek-V3 另用顺序预测模块，附加损失的权重先取 $\lambda=0.3$，后取 0.1。 |

## 数据 {#part3}

| 量 | 公式 | 条件 |
|---|---|---|
| 过滤器的精确率与召回率 | 精确率 $=\dfrac{\text{删除的垃圾}}{\text{删除的全部}}$，召回率 $=\dfrac{\text{删除的垃圾}}{\text{全部垃圾}}$ | 把垃圾样本视为正类。两个比值各自的分母都须非零。 |
| Jaccard 相似度 | $J(A,B)=\dfrac{\lvert A\cap B\rvert}{\lvert A\cup B\rvert}$ | 各取连续 $n$ 个词组成的片段，去重后得到两个集合。要求 $A\cup B\ne\varnothing$。 |
| MinHash | $P\big(\min h(A)=\min h(B)\big)=J(A,B)$ | 两个集合均非空。对并集作一次均匀随机排列 $h$，两个集合共用这套次序。不同元素的排名不并列。 |
| MinHash 估计 | 在 $k$ 行中，两个集合的最小值相等的行所占的比例，标准差为 $\sqrt{J(1-J)/k}$ | 使用 $k\ge1$ 个独立的理想 MinHash 随机排列。标准差公式中的 $J$ 为真实相似度。 |
| LSH 候选 | $P(s)=1-(1-s^r)^b$ | 相似度为 $s$。独立的行分成 $b$ 个互不重叠的带，每带 $r$ 行，假设分桶无额外碰撞。在常用阈值 $s=b^{-1/r}$ 处，$P=1-(1-1/b)^b$ 随 $b$ 增大趋近于 $1-1/e$。仅当 $b,r\ge2$ 时呈 S 形，在拐点 $s^r=(r-1)/(rb-1)$ 处最陡。 |
| 一道题中的 n 元组数 | $\max(0,L-n+1)$ | 在 $L$ 个词元中统计所有起点，重复出现的片段分别计数，$n\ge1$。 |
| 温度采样 | $p_i=\dfrac{q_i^{1/\tau}}{\sum_jq_j^{1/\tau}}$ | 原占比 $q_i\ge0$ 且总和为 1。对任意 $\tau>0$，零占比仍为零。$\tau=1$ 保持原比例。当 $\tau\to\infty$ 时，在 $q_i>0$ 的来源中均匀采样。 |
| 一个来源的轮数 | $\dfrac{\text{权重}\times\text{训练词元数}}{\text{来源中的词元数}}$ | 来源非空，按固定的词元比例采样，所得为期望轮数。[Muennighoff 等](https://arxiv.org/abs/2305.16264)（2023）对整个数据集做实验，固定计算预算时重复约 4 轮以内，损失变化很小。 |

## 规模 {#part4}

| 量 | 公式 | 条件 |
|---|---|---|
| 幂律 | $y=cx^{-\alpha}$，在双对数坐标上是一条斜率为 $-\alpha$ 的直线 | 当 $x,c>0$ 时，$x$ 每乘以 10，$y$ 就乘以 $10^{-\alpha}$。 |
| 缩放定律 | $L(N,D)=E+\dfrac{A}{N^\alpha}+\dfrac{B}{D^\beta}$ | 参数量和训练词元数 $N,D$ 均为正。针对特定语料和训练方案拟合常数。 |
| 重新拟合的 Chinchilla 定律 | $L=1.8172+\dfrac{482.01}{N^{0.3478}}+\dfrac{2085.43}{D^{0.3658}}$ | [Besiroglu 等（2024）](https://arxiv.org/pdf/2404.10102#page=2)用重建的 Chinchilla 数据重新拟合。$N,D$ 用实际个数，损失以每词元奈特计。 |
| 计算最优分配 | $N_{\text{opt}}=G(C/6)^a$，$D_{\text{opt}}=G^{-1}(C/6)^b$ | 固定 $C=6ND$，取 $A,B,\alpha,\beta>0$。此时 $a=\beta/(\alpha+\beta)$，$b=\alpha/(\alpha+\beta)$，$G=(\alpha A/(\beta B))^{1/(\alpha+\beta)}$。最优点处，模型项是数据项的 $\beta/\alpha$ 倍。 |
| 每参数二十个词元 | $C=6N\cdot20N$，所以 $N=\sqrt{C/120}$ | 来自 Chinchilla 所研究预算的经验法则。 |
| 推理成本 | 每个生成的词元 $\approx2N$ 次浮点运算 | 使用缓存解码一步。将 $N$ 个活跃的稠密权重各计为一次乘加。对缓存的键和值做注意力计算需另计。 |
| 余弦调度 | $\eta(t)=\eta_{\min}+\tfrac12(\eta_{\max}-\eta_{\min})\Bigl(1+\cos\dfrac{\pi(t-W)}{S-W}\Bigr)$ | 预热结束后，$W\le t\le S$，其中 $0\le W<S$。 |
| SGD 的噪声下限 | 多出的损失为 $\tfrac12hV$，其中 $V=\dfrac{\eta\sigma^2}{h(2-\eta h)}$ | 一元二次函数上的稳态期望。曲率 $h>0$，固定步长满足 $0<\eta h<2$。各步的加性梯度噪声相互独立，均值为零，方差为 $\sigma^2$。 |
| 梯度噪声尺度 | $B_{\text{noise}}=\operatorname{tr}(\Sigma)/\lVert G\rVert^2$ | [简化估计](https://arxiv.org/abs/1812.06162)中，平均梯度 $G$ 非零，单个样本梯度的协方差为 $\Sigma$。独立样本取平均后，方差与批量大小成反比。 |
| 步数和词元数与 batch 大小的关系 | $S=S_{\min}(1+B_{\text{noise}}/B)$，$D=D_{\min}(1+B/B_{\text{noise}})$ | 估算时设 $D_{\min}=S_{\min}B_{\text{noise}}$。$B$ 和 $B_{\text{noise}}$ 都以词元数计。当 $B=B_{\text{noise}}>0$ 时，两项开销均为各自极限值的两倍。 |
| Adam 的 μP | 将隐藏层矩阵的学习率和输出矩阵对 logits 的贡献分别乘以 $n_0/n$ | 模块 11 的简化示例中，宽度为 $n$，基准宽度为 $n_0$。输入层和偏置保留基准学习率。 |
| 梯度裁剪 | $g\leftarrow g\min(1,c/\lVert g\rVert)$ | $g\ne0$ 时使用全局范数，阈值 $c>0$。零梯度保持不变。 |
| z-loss | $\lambda(\ln Z)^2$，$Z=\sum_je^{z_j}$ | PaLM 采用 $\lambda=10^{-4}$。所有 logits 加上同一个常数后，交叉熵不变，这项惩罚可能改变。 |
| 混合精度 AdamW 的内存 | 每个参数占 $2+2+4+4+4=16$ 字节 | 示例中权重和梯度用 bf16，主权重和两个矩用 fp32。不计激活值和临时缓冲区。 |
| GPU 小时数 | $\dfrac{6ND}{\text{峰值}\times\text{MFU}\times3600}$ | 估算时，峰值取单块 GPU 每秒的浮点运算次数，MFU 用小数表示。例题假设利用率为 40%。分子和 MFU 的计算量口径需一致。 |
| $n\times m$ 矩阵的优化器状态 | AdamW 为 $2nm$，Lion 和 Muon 为 $nm$，无动量 Adafactor 为 $n+m$，Shampoo 的统计量为 $n^2+m^2$ | 不计缓存的矩阵根。使用 fp32 且 $n=m=4{,}096$ 时，AdamW 占 134 MB，Adafactor 占 32.8 kB。 |
| Adafactor 的二阶矩 | $\hat v_{ij}=r_ic_j/\sum_kr_k$ | $r_i,c_j$ 为梯度平方的行和、列和的移动平均。总和须为正，必要时在分解前加入小的稳定项。 |
| Lion | $\theta\leftarrow\theta-\eta\big(\mathrm{sign}(\beta_1m+(1-\beta_1)g)+\lambda\theta\big)$，然后 $m\leftarrow\beta_2m+(1-\beta_2)g$ | 默认值为 $\beta_1=0.9$、$\beta_2=0.99$。[Lion 的作者](https://arxiv.org/pdf/2302.06675#page=14)建议尝试把学习率降至 AdamW 的 1/10 至 1/3，同时将衰减系数相应提高至 3 至 10 倍。 |
| Shampoo | $W\leftarrow W-\eta\,L^{-1/4}GR^{-1/4}$，其中 $L\leftarrow L+GG^\top$，$R\leftarrow R+G^\top G$ | 对 $n\times m$ 矩阵 $W$，取 $\epsilon>0$，初始化 $L=\epsilon I_n$、$R=\epsilon I_m$。先更新这两个矩阵，再用它们的逆根调整梯度。稠密矩阵的逆根计算量为 $n^3+m^3$ 量级，可以隔几步再更新。 |
| Muon | $M\leftarrow\mu M+G$，$W\leftarrow W-\eta\,\mathrm{NS}(M)$，对 $M=U\Sigma V^\top$ 有 $\mathrm{NS}(M)\approx UV^\top$ | 只用于隐藏层矩阵，采用紧致奇异值分解。$M=0$ 时更新方向取零。否则从 $X=M/\lVert M\rVert_F$ 开始，按 $X\leftarrow aX+b(XX^\top)X+c(XX^\top)^2X$ 迭代五次，取 $(a,b,c)=(3.4445,-4.7750,2.0315)$。对 $n\times m$ 矩阵，[Liu 等](https://arxiv.org/pdf/2502.16982#page=6)将更新乘以 $0.2\sqrt{\max(n,m)}$。 |

## 使用与理解基础模型 {#part5}

| 量 | 公式 | 条件 |
|---|---|---|
| 答案的对数似然 | $\sum_t\log p(a_t\mid\text{提示词},a_{<t})$ | 对答案的各个词元求和。做长度归一化时，除以非零的词元数或字符数。 |
| 准确率的标准误 | $\mathrm{SE}=\sqrt{p(1-p)/n}$，近似 95% 区间为 $\hat p\pm1.96\,\widehat{\mathrm{SE}}$ | 做 $n>0$ 次独立伯努利试验，正确率均为 $p$。用样本正确率 $\hat p$ 估计。样本少或正确率接近 0 或 1 时，优先用 Wilson 区间。 |
| 配对差 | $(a-b)/n$，标准误为 $\sqrt{a+b-(a-b)^2/n}\,/\,n$ | 两个模型回答相同的 $n$ 道相互独立的题。只有第一个模型答对的题有 $a$ 道，只有第二个模型答对的题有 $b$ 道。代入样本比例估计标准误，分歧很少时不可靠。 |
| 所需题数 | $n\approx z^2\sigma^2/h^2$ | 用正态近似估算区间半宽 $h>0$ 所需的题数，临界值为 $z$。独立题集各含 $n$ 题且正确率均为 $p$ 时，$\sigma^2=2p(1-p)$。配对时用正误分歧率减去正确率之差的平方。 |
| LoRA 更新 | $W'=W+\dfrac{\alpha}{r}BA$，需训练 $r(d_{\text{in}}+d_{\text{out}})$ 个参数 | 冻结 $W$，取秩参数 $r>0$，将 $B$ 初始化为零。$A$ 的形状为 $r\times d_{\text{in}}$，$B$ 的形状为 $d_{\text{out}}\times r$。 |
| 蒸馏损失 | $\tau^2\,\mathrm{CE}\big(\mathrm{softmax}(z_t/\tau),\mathrm{softmax}(z_s/\tau)\big)$ | 教师模型固定，$\tau>0$。取自然对数时，损失对学生 logits 的梯度为 $\tau(p_s-p_t)$，其中两个分布均经温度调节。高温下乘以 $\tau^2$ 可大致保持梯度尺度。 |
| CLIP 损失 | 对 $S/\tau$ 取 $\tfrac12\big(\mathrm{CE}_{\text{行}}+\mathrm{CE}_{\text{列}}\big)$ | $S$ 为非零图像与文本嵌入的余弦相似度矩阵，对角线上的样本配对。两个方向的交叉熵分别在批次内取平均，$\tau>0$。 |
| 图像块 | $(H/P)\times(W/P)$ 个词元，每个含 $P^2C$ 个数 | $H\times W$ 图像有 $C$ 个通道。不重叠的 $P\times P$ 图像块恰好铺满图像。按投影前的大小计，不含额外词元。 |
| 混合专家的激活参数 | 每层的共享参数量 $+\,k\times$ 单个专家的参数量 | 每个词元在该层的 $N$ 个等大专家中使用 $k$ 个。 |
| 负载均衡损失 | $\alpha N\sum_if_iP_i$ | [每个词元只选一个专家](https://arxiv.org/abs/2101.03961)。$f_i$ 为送往专家 $i$ 的词元比例，$P_i$ 为路由器给它的平均概率。当 $f=P$ 且 $\alpha>0$ 时，损失至少为 $\alpha$，均匀分配时取等号。若 $f\ne P$，这个下界未必成立。 |
| 状态空间模型 | $h_t=Ah_{t-1}+Bx_t$，$y_t=Ch_t=\sum_{k=0}^tCA^kBx_{t-k}$ | 矩阵固定，$t\ge0$，$h_{-1}=0$。此时递推等价于卷积。矩阵依赖输入时，通常改用扫描或递推。 |
| 叠加的读出 | $\max(0,\,w_j\cdot h+b)$ | 特征向量为单位向量时，干扰系数 $w_j\cdot w_i=\cos\theta$。乘以特征 $i$ 的激活值，即得它在非线性变换前的贡献。 |

## 深入预训练 {#part6}

| 量 | 公式 | 条件 |
|---|---|---|
| 前置归一化的块 | $x\leftarrow x+F(\mathrm{Norm}(x))$，并在输出层之前加最终归一化 | $F$ 为注意力或 MLP。后置归一化采用 $x\leftarrow\mathrm{Norm}(x+F(x))$。 |
| RMSNorm | $g\odot x\big/\sqrt{\tfrac1d\sum_jx_j^2+\epsilon}$ | 可学习增益 $g$ 有 $d$ 个分量，$\epsilon>0$。输入均值为零时，若增益和稳定项相同，结果与无偏置的层归一化一致。 |
| RoPE 角度 | 位置 $t$ 处的第 $i$ 对旋转 $t\theta_i$，其中 $\theta_i=b^{-2i/d_h}$ | 头宽 $d_h$ 为偶数，$i=0,\dots,d_h/2-1$。对查询和键进行旋转。原始基数为 $b=10{,}000$，Llama 3 取 500,000。 |
| 一个坐标对的 RoPE 分数 | $(q\cdot k)\cos(\Delta\theta)+(q_1k_2-q_2k_1)\sin(\Delta\theta)$ | 固定查询和键的内容后，位置 $t,s$ 仅通过有符号偏移量 $\Delta=t-s$ 影响缩放前的点积。 |
| SwiGLU MLP | $\big(\mathrm{SiLU}(xW_1)\odot xW_3\big)W_2$，隐藏层宽度 $\approx\tfrac83d$ | $\mathrm{SiLU}(z)=z\,\sigma(z)$。取整前，三个矩阵的权重数与宽度为 $4d$ 的双矩阵 MLP 相同，均为 $8d^2$。Llama 2 7B 中 $d=4{,}096$，向上取整到 256 的倍数后得到 11,008。 |
| 每个词元的 KV cache | $2\,L\,h_{kv}\,d_h$ 个数，bf16 下每个占 2 字节 | 共 $L$ 层，每层有 $h_{kv}$ 个宽度为 $d_h$ 的键值头。若查询头数为 $h$，则多头注意力取 $h_{kv}=h$，多查询注意力取 $h_{kv}=1$。 |
| 沿上下文的损失 | $L(t)\approx a+b\,t^{-c}$ | 位置 $t\ge1$ 的平均损失。[Kaplan 等](https://arxiv.org/pdf/2001.08361#page=25)对图中最小和最大模型分别拟合出 $4.0+3.2\,t^{-0.47}$ 和 $2.3+5.4\,t^{-0.62}$ 奈特。 |
| 上下文学习分数 | $L(500)-L(50)$ | 分数越负，从第 50 到第 500 个位置的平均损失降幅越大。[Olsson 等](https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html)观察到，许多模型在相变后得分约为 $-0.4$ 奈特。 |
| 单个匹配上的注意力 | $w=\dfrac{e^m}{e^m+n-1}$，所以 $m=\ln\dfrac{w(n-1)}{1-w}$ | 取 $n\ge2$、$0<w<1$。一个键得分为 $m$，其余为零。若目标权重为 0.85，10 个键时需 $m\approx3.93$，100 个键时需 6.33。 |
| 精确的归纳规则 | $p(x)=\dfrac{\#\{j<t:s_j=s_t,\ s_{j+1}=x\}}{\#\{j<t:s_j=s_t\}}$ | 取当前词元 $s_t$ 过去各次出现后所跟词元的经验分布。首次出现时分母为零，规则不作预测。 |
| 填充的浪费 | $1-\sum_jn_j/(RT)$ | 各篇文档分别占用若干行。第 $j$ 篇文档的实际词元数 $n_j$ 不含填充。总容量 $RT>0$。 |
| 跨文档的对 | $1-\dfrac{\sum_j\ell_j(\ell_j+1)}{T(T+1)}$ | 分子统计跨文档的因果查询与键配对数，分母包含各位置与自身的配对。各片段来自不同文档，$\sum_j\ell_j=T$，未使用文档掩码。 |
| 注意力在浮点运算中的占比 | $\dfrac{T}{12d+T}$ | 长序列因果前向传播的近似值，跳过被遮住的位置对。注意力打分与加权求和约需 $2LTd$ 次浮点运算，块内权重约需 $2N\approx24Ld^2$ 次。不计词表投影。 |
| RoPE 波长 | $\lambda_i=2\pi/\theta_i=2\pi b^{2i/d_h}$ | 波长按词元间距连续计量。位置 $0,\dots,T-1$ 共跨越 $(T-1)/\lambda_i$ 圈。若 $\lambda_i>T-1$，则不足一圈。实际偏移量为整数。 |
| 位置插值 | $t\to t/\kappa$，其中 $\kappa=T'/T$ | 扩展到 $T'>T$ 后，最大偏移为 $(T'-1)/\kappa=T-1/\kappa$，略大于 $T-1$。若要精确对齐端点，可改将位置乘以 $(T-1)/(T'-1)$。 |
| YaRN | 当 $r_i\le1$ 时将 $\theta_i$ 除以 $\kappa$。当 $r_i\ge32$ 时保留 $\theta_i$。取 $\sqrt{1/\tau}=0.1\ln\kappa+1$。 | [YaRN](https://arxiv.org/abs/2309.00071) 使用经验指标 $r_i=T/\lambda_i$。在两个阈值之间按 $r_i$ 线性混合两种频率。注意力 logits 除以 $\tau$。 |
| 线性衰减到零 | $\eta(t)=\eta_0\dfrac{S-t}{S-S_0}$ | 取 $0\le S_0<S$，在 $S_0\le t\le S$ 期间，学习率从第 $S_0$ 步的 $\eta_0$ 降至第 $S$ 步的零。 |
| 检查点开销 | $\approx\dfrac{\delta}{\tau}+\dfrac{\tau}{2M}+\dfrac{R}{M}$ | 估算每单位有效训练时间的额外开销，取一阶近似。每次保存暂停 $\delta$，两次保存之间的有效训练时间 $\tau$，平均故障间隔 $M$，重启耗时 $R$。假设 $\delta\ll\tau\ll M$，故障罕见且在区间内均匀发生，保存和重启期间无故障。 |
| Young 间隔 | $\tau^*=\sqrt{2\delta M}$，保存和重算合计开销 $\approx\sqrt{2\delta/M}$ | 重启开销固定时，该间隔使一阶近似开销最小，保存和重算的开销相等。[Daly（2006）](https://doi.org/10.1016/j.future.2004.11.016) 改进了 Young 在 1974 年提出的模型。 |
| 作业的平均故障间隔时间 | $M\propto1/N_{\text{GPU}}$ | 各 GPU 以相同的恒定故障率独立发生故障，任一故障都会中断作业。Kokolis 等根据一个集群的数据，推算 16,384 块 GPU 时平均间隔为 1.8 小时。 |
| 需要保存的训练状态 | 这三组数组每个参数共占 $3\times4=12$ 字节 | 以训练步边界为例。每个参数保存一个 fp32 主权重和 Adam 的两个 fp32 矩，bf16 权重可重新生成。4,050 亿个参数的这三组数组共 4.86 TB，未计元数据、随机数状态、数据位置和额外副本。 |
| $k$ 个检查点平均的方差 | $\dfrac{V}{k^2}\Bigl(k+2\sum_{j=1}^{k-1}(k-j)\rho^j\Bigr)$ | 对同一参数取 $k\ge1$ 个检查点。各自方差为 $V$，相隔 $j$ 个位置的相关系数为 $\rho^j$。相互独立时平均值的方差是 $V/k$，$\rho=1$ 时为 $V$。 |
