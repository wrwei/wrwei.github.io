---
title: 公式表
lead: 每个公式都要连同旁边的条件一起看。
---

## 单设备 {#part1}

| 量 | 公式 | 条件 |
|---|---|---|
| PyTorch 中的一步 AdamW | $\theta\leftarrow\theta(1-\eta\lambda)-\eta\,\hat m/(\sqrt{\hat v}+\epsilon)$ | $\eta$ 为该步的学习率，$\lambda$ 为参数组的 `weight_decay`，$\hat m$ 和 $\hat v$ 为偏差修正后的矩；与基础模型与预训练模块 5 的更新相同 |
| 线性层 | $y=xW^\top+b$ | `nn.Linear` 把 $W$ 存为 $n_{\rm out}\times n_{\rm in}$，所以移植 NumPy 中按 $xW$ 使用的矩阵时要转置 |
| 第 $s$ 步的 WSD 乘数 | $s<w$ 时为 $(s+1)/w$；到 $s_d$ 之前为 1；之后为 $(S-s)/(S-s_d)$ | 步数从 0 开始计，共 $S$ 步，预热 $w$ 步，从 $s_d=S-\mathrm{round}(fS)$ 起在最后占比 $f$ 的步数上衰减；即核心代码中 `min_ratio` 为 0 的 `wsd` |
| 梯度始终为零的权重的收缩 | $\prod_t(1-\eta_t\lambda)\approx e^{-\lambda\sum_t\eta_t}$ | PyTorch 的 AdamW；例如不绑定的输入嵌入中从未出现的词元所对应的行 |
| 末位单位（ulp） | float64 中为 $2^{e-52}$，float32 中为 $2^{e-23}$ | 适用于 $2^e\le\lvert x\rvert<2^{e+1}$ |
| 可恢复的检查点 | 每个参数 12 字节 | float32 权重和 AdamW 的两个矩，各 4 字节 |
| 每字节比特数 | $\sum_t\ell_t/(\ln2\sum_tb_t)$ | $\ell_t$ 为目标 $t$ 上的奈特数；$b_t$ 为其词元代表的字节数，文本结束词元为 0；可比较分词器不同的模型 |
| 由每字节比特数得每词元奈特数 | $\text{每字节比特数}\times\ln2\times\text{每词元字节数}$ | 同一段文本，用同一个分词器评分 |
| 均匀基线 | 每词元 $\ln V$ 奈特，每字节 $\log_2V\times\text{词元数}/\text{字节数}$ 比特 | 每个 id 等可能；约等于模型初始化时的损失 |
| 词元文件大小 | 用 `uint16` 为 $2D$ 字节，用 `uint32` 为 $4D$ 字节 | $D$ 个词元，含文本结束词元；$V\le65{,}536$ 时用 `uint16` |
| 从未成为目标的词元占比 | $(1-T/(n-T))^k\approx e^{-kT/n}$ | 在 $n$ 个词元上有放回地抽取 $k$ 个随机窗口，每个含 $T$ 个目标；抽满一轮的量（$kT=n$）后为 $1/e\approx37\%$ |
| 按哈希留出的文档 | 若 $\text{crc32}(\text{id})/2^{32}<s$ 则留出；约 $sN$ 篇，标准差 $\sqrt{Ns(1-s)}$ | $N$ 篇文档，留出比例 $s$；无论语料的顺序和大小如何，划分都相同 |
| 模型浮点运算利用率（MFU） | $\text{MFU}=\text{每秒词元数}\times f/\text{峰值}$ | 报告数值时注明所用的 $f$；峰值为矩阵运算精度下的稠密峰值（H100 的 bf16 为 989 TFLOP/s）；取预热后许多完整优化器步的中位数 |
| 每词元浮点运算次数（FLOPs） | $f=6N_{\rm mm}+12LdT$ | PaLM 的计法，即 `GPT.flops_per_token()`：参与乘法的权重（计入绑定的输出层，不计嵌入查找）加上完整的 $T\times T$ 注意力，不含重计算；融合注意力 kernel 还要多执行 $2LdT$ |
| 硬件浮点运算利用率（HFU） | $\text{HFU}=\text{MFU}\times f_{\rm hw}/f$ | $f_{\rm hw}$ 为每词元实际执行的浮点运算次数；对每个块做激活检查点会增加 $2(2d^2+2d\,d_{kv}+2d\,d_{\rm ff})L+4LdT$（PyTorch 的非重入式检查点会跳过最后一个乘积） |
| 全局 batch | $B=b\,m\,W$ | 以序列计：每个微批量 $b$ 条，每步 $m$ 个微批量，$W$ 个数据并行 rank；把每个微批量的平均损失除以 $m$，只有在各微批量的词元数相等时才精确 |
| 每层每词元保存的字节数 | $36d+8d_{kv}+16d_{\rm ff}+4h+8$ | 项目的块，eager 模式下 float32，使用融合注意力；用 float32 权重和 bf16 自动混合精度时为 $32d+4d_{kv}+8d_{\rm ff}+4h+8$；融合的 bf16 实现保存 $12d+4d_{kv}+6d_{\rm ff}$ |
| 每个参数的 AdamW 内存流量 | 未融合 80 字节，融合 28 字节 | float32，带衰减的参数（无衰减时未融合为 72 字节）；for 循环实现和 `foreach` 实现搬运的字节数相同 |
| μP 宽度倍数 | $m=n_{\rm in}/n_{\rm in,0}$ | 对每个隐藏矩阵：其扇入除以基准宽度 $d_0$ 下的扇入（`mup` 的 `width_mult()`） |
| Adam 下的 μP，隐藏矩阵 | 学习率 $\eta/m$，初始化标准差 $\sigma/\sqrt m$，AdamW 衰减 $\lambda m$ | 嵌入（绑定的输出层）、增益和偏置保持 $\eta$ 和 $\sigma$；衰减变大是因为 PyTorch 的 AdamW 把它乘以学习率 |
| μP 输出乘数 | logits $\times\,d_0/d$ | 输出层绑定与否均适用；以固定的头宽度增加头数时，注意力保持 $1/\sqrt{d_h}$ |
| 更新/权重比 | $r=\lVert\theta_{t+1}-\theta_t\rVert/\lVert\theta_t\rVert$ | 针对所有矩阵，包括嵌入；随学习率变化 |
| 每词元的 KV cache | $2Lh_{kv}d_h\times2$ 字节 | 键和值为 bf16；对 $h_{kv}=12$ 的 124M 模型为 36,864 字节 |
