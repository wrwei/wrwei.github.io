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

## 多设备 {#part2}

| 量 | 公式 | 条件 |
|---|---|---|
| 环形 all-reduce 中每个 rank 发送的字节数 | $2(W-1)n/W$ | $W$ 个 rank 上各有 $n$ 字节的缓冲区；4 个 rank 时为 1.5 个缓冲区，8 个时为 1.75 个，趋近于 2 |
| 环形 reduce-scatter 或 all-gather 中每个 rank 发送的字节数 | $(W-1)n/W$ | 求和或收集的整个缓冲区为 $n$ 字节；一次 all-reduce 就是两者各一次 |
| 广播的字节数 | 根进程发出 $n$ | 无论缓冲区怎样中继；nccl-tests 的总线带宽系数为 1 |
| DDP 每步的梯度通信量 | 每块 GPU $2(W-1)/W\times gN$ 字节，不用 `no_sync` 时为其 $m$ 倍 | $N$ 个参数，每个梯度 $g$ 字节：自动混合精度下为 4，用 `bf16_compress_hook` 时为 2；8 块 GPU 上的 124M 模型为 865 MB |
| batch 增大到 $\kappa$ 倍时的学习率 | SGD：$\kappa\eta$（线性缩放规则）；Adam：$\sqrt\kappa\,\eta$，$\beta\to1-\kappa(1-\beta)$，$\epsilon\to\epsilon/\sqrt\kappa$ | Goyal 等（2017）；Malladi 等（2022）；作为扫描的起点，适用于临界 batch 大小以下 |
| 每个 rank 的模型状态，ZeRO 的计法 | $16N$；$(4+12/W)N$；$(2+14/W)N$；$16N/W$ | $W$ 个 rank 上的 DDP、ZeRO-1、ZeRO-2、ZeRO-3（FSDP）；bf16 权重和梯度，外加 fp32 主权重和两个 fp32 矩（2 + 2 + 12 字节） |
| 每个 rank 的模型状态，PyTorch 的计法 | $16N$；$(8+8/W)N$；$(4+12/W)N$；$16N/W$ | 同样的几个阶段，但 fp32 权重是唯一长期保存的副本，如在自动混合精度和 FSDP2 下（4 + 4 + 8 字节）；激活值另计，不分片 |
| 经过集合通信的元素数 | DDP 每步 $2N$；ZeRO-1 和 2 为 $2N$；ZeRO-3 每个微批量 $3N$ | 环形算法让每个 rank 发送每一趟的 $(W-1)/W$；FSDP 的收集在每个微批量都要重复 |
| FSDP 中每个 rank 发送的字节数 | $S_{\rm FSDP}=\tfrac{W-1}{W}(2p+g)N$ | 每个微批量，每个组收集两次；每个收集的权重 $p$ 字节，每个归约的梯度 $g$ 字节；$p=2$、$g=4$ 时等于 fp32 DDP 的一步，即 $2\tfrac{W-1}{W}\,4N$ |
| 根模块保持收集状态的 FSDP | $(3-\rho)N$ 个元素，为 DDP 的 $(3-\rho)/2$ | $\rho$ 为根模块在参数中所占的比例，根模块每个微批量收集一次（FSDP2 的默认设置） |
| 可恢复的分片检查点 | $12N$ 字节，每个 rank 写出 $12N/W$ | fp32 权重和 Adam 的两个矩；以两个名字列出的绑定矩阵会被写两次 |
| 张量并行中每块 GPU 的通信量 | 每个块每个微批量 $8\,b\,T\,d\,(t-1)/t$ 个值 | 在 $t$ 块 GPU 上做四次环形 all-reduce（前向两次，反向两次）；用序列并行时字节数相同 |
| 流水线的发送量 | 每个微批量在每个阶段边界上每个方向 $b\,T\,d$ 个值 | 在张量并行下使用 scatter/gather 时每块 GPU 为 $b\,T\,d/t$；每块 GPU 有 $v$ 个交错的层分块时，跨越边界的次数为 $v$ 倍 |
| 流水线气泡 | 占一步的 $(p-1)/(m+p-1)$；交错时为 $(p-1)/(vm+p-1)$ | GPipe 和 1F1B，$p$ 个相等的阶段，$m$ 个微批量；是忙碌时间的 $(p-1)/m$；与反向传播的时长无关 |
| 阶段 $i$ 持有的微批量数 | 1F1B 下为 $\min(p-i,\,m)$；GPipe 下为 $m$ | 阶段从 $i=0$ 开始计数 |
| 上下文并行中每块 GPU 的通信量 | 每层每个微批量 $2\,\tfrac{c-1}{c}\times2\,b\,T\,d_{kv}$ 个值 | 在 $c$ 块 GPU 上，前向对键和值做 all-gather，反向对它们的梯度做 reduce-scatter；$d_{kv}$ 按每个张量并行 rank 计；用环形方式字节数相同 |
| 环形注意力能隐藏其传输的条件 | 每块至少 $(F/B)(d_{kv}/d)$ 个词元 | GPU 为 $F$ FLOP/s，链路为 $B$ 字节/s；Liu 等（2023），按分组查询注意力做了换算 |
| 工作进程的 rank | $\text{RANK}=g\,n_{\rm local}+\text{LOCAL\_RANK}$ | 各节点相同；$g$ 为节点在会合中的 rank，$n_{\rm local}$ 为每个节点的工作进程数；rank 在两次重启之间可能改变 |
| all-reduce 的总线带宽 | $\text{busbw}=\text{algbw}\cdot2(n-1)/n$ | nccl-tests 的定义，在 $n$ 个 rank 上 algbw = 大小/时间；应接近硬件瓶颈的带宽 |
| 作业的平均故障间隔时间 | $M_N\approx M_8\cdot8/N$ | Kokolis 等（2025）：与 GPU 数成反比下降，从 32 块起最为一致；8 GPU 的作业为 47.7 天，1,024 块 GPU 的实测为 7.9 小时 |
| 同步保存检查点的暂停 | $\delta=12N/\text{写入带宽}$ | fp32 权重和 Adam 的两个矩；按假定的 2 GB/s，1B 模型为 6.43 s；异步保存只为拷贝到主机内存而暂停 |
| 每个检查点间隔的精确时间 | $E=Me^{R/M}\bigl(e^{(\tau+\delta)/M}-1\bigr)$ | 故障随机发生，保存和重启期间也会发生；损失的比例为 $1-\tau/E$；一阶近似即基础模型与预训练模块 20 的 $\delta/\tau+\tau/(2M)+R/M$ |
