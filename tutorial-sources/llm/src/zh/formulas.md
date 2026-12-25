---
title: 公式表
lead: 每个公式都要连同旁边的条件一起看。
---

## 什么是基础模型 {#part1}

| 量 | 公式 | 条件 |
|---|---|---|
| 链式法则 | $p(x_1,\dots,x_T)=\prod_tp(x_t\mid x_{<t})$ | 任何序列模型。 |
| 交叉熵 | $\mathcal L=-\frac1T\sum_t\log_2p(x_t\mid x_{<t})$ | $T$ 个词元的留出文本；单位为比特，用 $\ln$ 时为奈特；1 比特 $=\ln2\approx0.693$ 奈特。 |
| 困惑度 | $2^{\mathcal L}$，以奈特计时为 $e^{\mathcal L}$ | 每词元。 |
| 每字节比特数 | $\dfrac{-\log_2p(\text{文本})}{\text{字节数}}=\text{每词元比特数}\times\text{每字节词元数}$ | 用于比较分词器不同的模型。 |
| n 元估计 | $p(w\mid c)=\#(c,w)/\#(c)$ | 上下文 $c$ 由 $n-1$ 个词元组成；训练中未见过的词对为零。 |
| 加 $k$ 平滑 | $p_k(w\mid c)=\dfrac{\#(c,w)+k}{\#(c)+kV}$ | 词表中有 $V$ 个词；$k=1$ 即加一平滑。 |
| 交叉熵与 KL 散度 | $H(p,q)=H(p)+\mathrm{KL}(p\,\|\,q)\ge H(p)$ | 仅当 $q=p$ 时取等号。 |
| 每词元熵 | $H(\text{句子})/\mathbb E[\text{长度}]$ | 句子相互独立，每句以一个不在别处出现的结束词元结尾。 |
| 余弦相似度 | $\dfrac{u\cdot v}{\|u\|\,\|v\|}$ | 方向相同的向量为 1。 |
| 嵌入参数 | $Vd$，输出层不绑定时为 $2Vd$ | 词表大小 $V$，宽度 $d$。 |
| Unigram 切分 | $\mathrm{best}(i)=\max_{j<i}\mathrm{best}(j)\,p(x_{j:i})$ | $\mathrm{best}(0)=1$；$x_{j:i}$ 是由第 $j+1$ 到第 $i$ 个字符组成的片段；即在词内各位置上运行的维特比算法。 |

## 模型与训练目标 {#part2}

| 量 | 公式 | 条件 |
|---|---|---|
| 因果注意力 | $\mathrm{softmax}\big(QK^\top/\sqrt d+M\big)V$ | $j>t$ 时 $M_{tj}=-\infty$，否则为 0；单个宽度为 $d$ 的头。 |
| 一个块的参数量 | $\approx12d^2$：注意力中 $4d^2$，MLP 中 $8d^2$ | 不计偏置和增益；MLP 宽度为 $d$ 的四倍。 |
| 解码器的参数量 | $\approx12Ld^2+Vd$；输出层未绑定时再加 $Vd$，位置向量为学习所得时再加 $Td$ | $L$ 个宽度为 $d$ 的块，词表大小为 $V$，上下文长度为 $T$。 |
| 训练计算量 | $C\approx6ND$ | $N$ 个参数，$D$ 个词元：每个词元前向 $2N$ 次浮点运算，反向 $4N$ 次。 |
| 注意力自身的浮点运算 | 在能看到 $t$ 个词元的位置上，前向 $\approx4Ldt$；在因果序列上平均，每个词元 $\approx2LTd$ | 上下文长度为 $T$；未计入 $6ND$。 |
| 下一词元损失的梯度 | $\partial\mathcal L/\partial z=\mathrm{softmax}(z)-\mathrm{onehot}(y)$ | 单个位置上的 logits $z$ 和目标 $y$，取平均之前。 |
| AdamW | $\theta\leftarrow\theta-\eta\Big(\dfrac{\hat m}{\sqrt{\hat v}+\epsilon}+\lambda\theta\Big)$，其中 $\hat m=\dfrac{m}{1-\beta_1^t}$，$\hat v=\dfrac{v}{1-\beta_2^t}$ | $m$、$v$ 为 $g$ 和 $g^2$ 的移动平均；只对权重矩阵施加衰减。 |
| 温度 | $p_i\propto e^{z_i/\tau}$ | $\tau\to0$ 时变为贪心解码；$\tau>1$ 使分布变平。 |
| 掩码语言建模 | 选出 15%：其中 80% 换成 [MASK]，10% 换成随机词元，10% 保持不变 | 只在被选中的位置计算损失。 |
| 片段破坏 | 以平均长度为 3 的片段丢掉约 15% 的词元，每个片段换成一个哨兵词元 | 目标：每个哨兵词元后接它的片段，最后再加一个哨兵词元。 |
| 中间填充（PSM） | `<PRE>` 前缀 `<SUF>` 后缀 `<MID>` 中间 `<EOT>` | 一部分文档（所占比例即 FIM 比例，建议 50% 到 90%）在两个随机字符处切开；从左到右训练，每一段都计算损失。SPM 顺序：`<PRE>` `<SUF>` 后缀 `<MID>` 前缀 中间 `<EOT>`。 |
| 多词元预测 | $\mathcal L_n=-\sum_t\sum_{i=1}^n\log p_i(x_{t+i}\mid x_{\le t})$ | 共享主干上的 $n$ 个输出头，第 $i$ 个头预测第 $t+i$ 个词元；DeepSeek-V3 加上一个按顺序预测的模块的交叉熵，权重为 $\lambda=0.3$，后期为 0.1。 |

## 数据 {#part3}

| 量 | 公式 | 条件 |
|---|---|---|
| 过滤器的精确率与召回率 | 精确率 $=\dfrac{\text{删除的垃圾}}{\text{删除的全部}}$，召回率 $=\dfrac{\text{删除的垃圾}}{\text{全部垃圾}}$ | 把过滤器看作垃圾检测器。 |
| Jaccard 相似度 | $J(A,B)=\dfrac{\lvert A\cap B\rvert}{\lvert A\cup B\rvert}$ | shingle 的集合，shingle 即连续 $n$ 个词组成的片段。 |
| MinHash | $P\big(\min h(A)=\min h(B)\big)=J(A,B)$ | 哈希函数把 $A\cup B$ 排成均匀随机的顺序。 |
| MinHash 估计 | $k$ 个最小值中相等的比例，标准差为 $\sqrt{J(1-J)/k}$ | $k$ 个独立的哈希函数。 |
| LSH 候选 | $P(s)=1-(1-s^r)^b$ | $b$ 个带，每带 $r$ 行；阈值约为 $(1/b)^{1/r}$，此处 $P\approx1-1/e$；在 $s^r=(r-1)/(rb-1)$ 处最陡；只有 $r\ge2$ 时才呈 S 形。 |
| 一道题中的 n 元组数 | $L-n+1$ | 一道 $L$ 个词元的题目。 |
| 温度采样 | $p_i=\dfrac{q_i^{1/\tau}}{\sum_jq_j^{1/\tau}}$ | $q_i$ 为在文本中所占的份额；$\tau=1$ 为自然份额，$\tau\to\infty$ 为均匀分布。 |
| 一个来源的轮数 | $\dfrac{\text{权重}\times\text{训练词元数}}{\text{来源中的词元数}}$ | 大约 4 轮以内代价很小（Muennighoff 等，2023，针对整个数据集；用于单个来源时是经验法则）。 |

## 规模 {#part4}

| 量 | 公式 | 条件 |
|---|---|---|
| 幂律 | $y=cx^{-\alpha}$，在双对数坐标上是一条斜率为 $-\alpha$ 的直线 | $x$ 每乘以 10，$y$ 就乘以 $10^{-\alpha}$。 |
| 缩放定律 | $L(N,D)=E+\dfrac{A}{N^\alpha}+\dfrac{B}{D^\beta}$ | $N$ 个参数，$D$ 个训练词元；常数针对一个语料和一套训练方案拟合。 |
| 重新拟合的 Chinchilla 定律 | $L=1.8172+\dfrac{482.01}{N^{0.3478}}+\dfrac{2085.43}{D^{0.3658}}$ | 在 Chinchilla 的数据上，单位为每词元奈特（Besiroglu 等，2024）。 |
| 计算最优分配 | $N_{\text{opt}}=G(C/6)^a$，$D_{\text{opt}}=G^{-1}(C/6)^b$ | $a=\beta/(\alpha+\beta)$，$b=\alpha/(\alpha+\beta)$，$G=(\alpha A/(\beta B))^{1/(\alpha+\beta)}$；在最优点，模型项是数据项的 $\beta/\alpha$ 倍。 |
| 每参数二十个词元 | $C=6N\cdot20N$，所以 $N=\sqrt{C/120}$ | 来自 Chinchilla 所研究预算的经验法则。 |
| 推理成本 | 每个生成的词元 $\approx2N$ 次浮点运算 | 只计前向传播。 |
| 余弦调度 | $\eta(t)=\eta_{\min}+\tfrac12(\eta_{\max}-\eta_{\min})\Bigl(1+\cos\dfrac{\pi(t-W)}{S-W}\Bigr)$ | 在 $W$ 个预热步之后，训练共 $S$ 步。 |
| SGD 的噪声下限 | 多出的损失为 $\tfrac12hV$，其中 $V=\dfrac{\eta\sigma^2}{h(2-\eta h)}$ | 曲率为 $h$ 的二次函数，梯度噪声的方差为 $\sigma^2$。 |
| 梯度噪声尺度 | $B_{\text{noise}}=\operatorname{tr}(\Sigma)/\lvert G\rvert^2$ | $\Sigma$ 为单个样本梯度的协方差，$G$ 为真实梯度。 |
| 步数和词元数与 batch 大小的关系 | $S=S_{\min}(1+B_{\text{noise}}/B)$，$D=D_{\min}(1+B/B_{\text{noise}})$ | $D_{\min}=S_{\min}B_{\text{noise}}$，batch 大小 $B$ 以词元计；在 $B=B_{\text{noise}}$ 处，两者都是各自最小值的两倍。 |
| Adam 的 μP | 隐藏矩阵的学习率和输出层 $\times\,n_0/n$ | 宽度为 $n$，基准宽度为 $n_0$；输入层和偏置不变。 |
| 梯度裁剪 | $g\leftarrow g\min(1,c/\lVert g\rVert)$ | 在所有参数上计算的全局范数。 |
| z-loss | $\lambda(\log Z)^2$，$Z=\sum_je^{z_j}$ | PaLM 使用 $\lambda=10^{-4}$；把每个 logit 都平移同一个量，交叉熵不变。 |
| 混合精度 AdamW 的内存 | 每个参数 16 字节：$2+2+4+4+4$ | bf16 权重和梯度，fp32 主权重和两个矩；激活值另计。 |
| GPU 小时数 | $\dfrac{6ND}{\text{峰值}\times\text{MFU}\times3600}$ | 大型训练的模型浮点运算利用率约为 40%。 |
| $n\times m$ 矩阵的优化器状态 | AdamW $2nm$；Lion 和 Muon $nm$；不带动量的 Adafactor $n+m$；Shampoo 的统计量 $n^2+m^2$ | 每个矩阵保存的数的个数，fp32 下每个占 4 字节：$n=m=4{,}096$ 时，AdamW 为 134 MB，Adafactor 为 32.8 kB。 |
| Adafactor 的二阶矩 | $\hat v_{ij}=r_ic_j/\sum_kr_k$ | $r_i$、$c_j$ 为梯度平方的行和与列和的移动平均。 |
| Lion | $\theta\leftarrow\theta-\eta\big(\mathrm{sign}(\beta_1m+(1-\beta_1)g)+\lambda\theta\big)$，然后 $m\leftarrow\beta_2m+(1-\beta_2)g$ | 默认 $\beta_1=0.9$，$\beta_2=0.99$；学习率比 AdamW 的小 3 到 10 倍，权重衰减大 3 到 10 倍。 |
| Shampoo | $W\leftarrow W-\eta\,L^{-1/4}GR^{-1/4}$，其中 $L\leftarrow L+GG^\top$，$R\leftarrow R+G^\top G$ | 梯度为 $G$ 的 $n\times m$ 矩阵 $W$；逆根约需 $n^3+m^3$ 次运算，所以每隔几步才重新计算。 |
| Muon | $M\leftarrow\mu M+G$，$W\leftarrow W-\eta\,\mathrm{NS}(M)$，对 $M=U\Sigma V^\top$ 有 $\mathrm{NS}(M)\approx UV^\top$ | 只用于隐藏矩阵；从 $X=M/\lVert M\rVert_F$ 开始做五步牛顿-舒尔茨迭代 $X\leftarrow aX+b(XX^\top)X+c(XX^\top)^2X$，$(a,b,c)=(3.4445,-4.7750,2.0315)$；对 $n\times m$ 矩阵，Liu 等把更新乘以 $0.2\sqrt{\max(n,m)}$。 |

## 使用与理解基础模型 {#part5}

| 量 | 公式 | 条件 |
|---|---|---|
| 答案的对数似然 | $\sum_t\log p(a_t\mid\text{提示词},a_{<t})$ | 对答案的各个词元求和；除以它的词元数或字符数，即为长度归一化。 |
| 准确率的标准误 | $\sqrt{p(1-p)/n}$；95% 区间为 $\pm1.96\,\mathrm{SE}$ | $n$ 道相互独立的题目；在 0 或 1 附近改用 Wilson 区间。 |
| 配对差 | $(a-b)/n$，标准误为 $\sqrt{a+b-(a-b)^2/n}\,/\,n$ | $a$、$b$ 分别为只有第一个模型、只有第二个模型答对的题数。 |
| 所需题数 | $n\approx z^2\sigma^2/h^2$ | 半宽为 $h$；在不同的题目集上 $\sigma^2=2p(1-p)$，配对时约等于分歧率。 |
| LoRA 更新 | $W'=W+\dfrac{\alpha}{r}BA$，需训练 $r(d_{\text{in}}+d_{\text{out}})$ 个参数 | $A$ 为 $r\times d_{\text{in}}$，$B$ 为 $d_{\text{out}}\times r$，且从零开始。 |
| 蒸馏损失 | $\tau^2\,\mathrm{CE}\big(\mathrm{softmax}(z_t/\tau),\mathrm{softmax}(z_s/\tau)\big)$ | 对学生模型 logits 的梯度为 $\tau(p_s-p_t)$；$\tau^2$ 使梯度的大小及其与硬目标损失的平衡，在温度较高时大致不随 $\tau$ 变化。 |
| CLIP 损失 | 对 $S/\tau$ 取 $\tfrac12\big(\mathrm{CE}_{\text{行}}+\mathrm{CE}_{\text{列}}\big)$ | $S$ 为一个 batch 中图像与描述的余弦相似度，真实的配对位于对角线上。 |
| 图像块 | $(H/P)\times(W/P)$ 个词元，每个含 $P^2C$ 个数 | $H\times W$ 的图像，有 $C$ 个通道，图像块大小为 $P\times P$。 |
| 混合专家的激活参数 | 每层：共享参数 $+\,k\times$ 一个专家的参数 | $N$ 个专家，每个词元取得分最高的 $k$ 个。 |
| 负载均衡损失 | $\alpha N\sum_if_iP_i$ | $f_i$ 为送往专家 $i$ 的词元比例，$P_i$ 为路由器给它的平均概率；$f=P$ 时 $\ge\alpha$，均匀分配时取等号。 |
| 状态空间模型 | $h_t=Ah_{t-1}+Bx_t$，$y_t=Ch_t=\sum_{k\ge0}CA^kBx_{t-k}$ | 生成时用递推，训练时用卷积；$A$、$B$ 依赖于输入时需要扫描。 |
| 叠加的读出 | $\max(0,\,w_j\cdot h+b)$ | 存储的特征之间的干扰为 $w_j\cdot w_i=\cos\theta$。 |

## 深入预训练 {#part6}

| 量 | 公式 | 条件 |
|---|---|---|
| 前置归一化的块 | $x\leftarrow x+F(\mathrm{Norm}(x))$，并在输出层之前加最终归一化 | $F$ 为注意力或 MLP；后置归一化为 $x\leftarrow\mathrm{Norm}(x+F(x))$。 |
| RMSNorm | $g\odot x\big/\sqrt{\tfrac1d\sum_jx_j^2+\epsilon}$ | 可学习增益 $g$ 由 $d$ 个数组成；当 $x$ 的均值为零时，等于去掉偏置的层归一化。 |
| RoPE 角度 | 位置 $t$ 处的第 $i$ 对旋转 $t\theta_i$，其中 $\theta_i=b^{-2i/d_h}$ | 对宽度为 $d_h$ 的头，$i=0,\dots,d_h/2-1$；基数原为 $b=10{,}000$，Llama 3 中为 500,000；只旋转查询和键。 |
| 一个坐标对的 RoPE 分数 | $(q\cdot k)\cos\Delta\theta+(q_1k_2-q_2k_1)\sin\Delta\theta$ | 查询在位置 $t$，键在位置 $s$，$\Delta=t-s$：只有距离进入分数。 |
| SwiGLU MLP | $\big(\mathrm{SiLU}(xW_1)\odot xW_3\big)W_2$，隐藏层宽度 $\approx\tfrac83d$ | $\mathrm{SiLU}(z)=z\,\sigma(z)$；与宽度为 $4d$ 的双矩阵 MLP 的 $8d^2$ 个权重持平；Llama 向上取整到 256 的倍数，$d=4{,}096$ 时为 11,008。 |
| 每个词元的 KV cache | $2\,L\,h_{kv}\,d_h$ 个数，bf16 下每个占 2 字节 | $L$ 层，每层 $h_{kv}$ 个宽度为 $d_h$ 的键值头；多头注意力中 $h_{kv}=h$，多查询注意力中为 1。 |
| 沿上下文的损失 | $L(t)\approx a+b\,t^{-c}$ | 一个模型在上下文第 $t$ 个词元上的平均损失；Kaplan 等（2020）的拟合从他们所画最小模型的 $4.0+3.2\,t^{-0.47}$ 奈特，到最大模型的 $2.3+5.4\,t^{-0.62}$。 |
| 上下文学习分数 | $L(500)-L(50)$ | 上下文第 500 个和第 50 个词元上的平均损失（Olsson 等，2022）；分数越负，模型从上下文中获益越多；相变之后约为 $-0.4$ 奈特。 |
| 单个匹配上的注意力 | $w=\dfrac{e^m}{e^m+n-1}$，所以 $m=\ln\dfrac{w(n-1)}{1-w}$ | 匹配的键得分 $m$，其余 $n-1$ 个键得分 0；要得到 0.85 的权重，在 10 个键中需要 $m\approx3.93$，在 100 个键中需要 6.33。 |
| 精确的归纳规则 | $p(x)=\dfrac{\#\{j<t:s_j=s_t,\ s_{j+1}=x\}}{\#\{j<t:s_j=s_t\}}$ | 把概率分给当前词元 $s_t$ 较早各次出现之后跟随的词元；在第一次出现时不作预测。 |
| 填充的浪费 | $1-\sum_jn_j/(RT)$ | 每篇文档独占若干行；$n_j$ 个词元的各篇文档共占 $R$ 行，每行 $T$ 个词元。 |
| 跨文档的对 | $1-\dfrac{\sum_j\ell_j(\ell_j+1)}{T(T+1)}$ | 一行中因果查询-键对所占的比例；长度为 $\ell_j$ 的文档片段填满一行 $T$ 个词元；没有文档掩码。 |
| 注意力在浮点运算中的占比 | $\dfrac{T}{12d+T}$ | 前向传播，每个词元：注意力为模块 4 的 $2LTd$，权重为 $2N\approx24Ld^2$。 |
| RoPE 波长 | $\lambda_i=2\pi/\theta_i=2\pi b^{2i/d_h}$ | 宽度为 $d_h$ 的头的第 $i=0,\dots,d_h/2-1$ 对，基数为 $b$；$\lambda_i>T$ 的坐标对在 $T$ 个词元上训练时从未转满一圈。 |
| 位置插值 | $t\to t/\kappa$，其中 $\kappa=T'/T$ | 在 $T'$ 个词元上运行：最大偏移变为 $(T'-1)/\kappa<T$，每个坐标对每个词元转过的角度小了 $\kappa$ 倍。 |
| YaRN | 对 $T/\lambda_i<1$ 的坐标对插值，保持 $T/\lambda_i>32$ 的不变；$\sqrt{1/\tau}=0.1\ln\kappa+1$ | 阈值针对 Llama 模型，两者之间线性混合；注意力 logits 除以 $\tau$；扩展因子为 $\kappa$。 |
| 线性衰减到零 | $\eta(t)=\eta_0\dfrac{S-t}{S-S_0}$ | 适用于 $S_0<t\le S$：$S$ 步中的最后 $S-S_0$ 步，从第 $S_0$ 步的学习率 $\eta_0$ 开始，与 Llama 3 和 OLMo 2 的退火相同。 |
| 检查点开销 | $\dfrac{\delta}{\tau}+\dfrac{\tau}{2M}$，重启另加 $\dfrac{R}{M}$ | 单位时间内；保存时间 $\delta$，间隔 $\tau$，平均故障间隔时间 $M$，重启时间 $R$；一次故障平均丢掉半个间隔。 |
| Young 间隔 | $\tau^*=\sqrt{2\delta M}$；此时保存和丢失的工作合计代价为 $\sqrt{2\delta/M}$ | Young（1974）；Daly（2006）给出了更精确的间隔，在 $\delta\ll M$ 时与此接近。 |
| 作业的平均故障间隔时间 | $M\propto1/N_{\text{GPU}}$ | 每块 GPU 以固定速率独立发生故障；Kokolis 等根据一个集群的故障率，推算 16,384 块 GPU 时为 1.8 小时。 |
| 需要保存的训练状态 | 每个参数 12 字节 | fp32 主权重和 Adam 的两个矩，加上步数、数据位置和随机数状态；4,050 亿个参数为 4.86 TB。 |
| $k$ 个检查点平均的方差 | $\dfrac{V}{k^2}\Bigl(k+2\sum_{j=1}^{k-1}(k-j)\rho^j\Bigr)$ | 每个检查点的方差为 $V$，相隔 $j$ 个位置的值相关系数为 $\rho^j$；不相关时为 $V/k$，$\rho=1$ 时为 $V$。 |
