---
title: 规划一次运行
part: 3
minutes: 90
needs: [基础模型与预训练，模块 10](../llm/module_10_ZH.html)、[12](../llm/module_12_ZH.html) 和 [20](../llm/module_20_ZH.html)；了解本系列模块 4 的内容会有帮助
lead: 把预算变成一次预训练运行的计划：从模型及其词元，到内存、并行布局、时间、费用、检查点、评估和风险，并以一个 124M 模型和一个 1B 模型为例逐项演算。
goals:
  - 估算一笔预算能训练多少词元，判断何时值得用更多词元训练较小的模型。按本课的假设，八块 H100 一周内可用约 2,000 亿个词元训练一个 10 亿参数的模型
  - 规划每块 GPU 的内存，选择并行布局，并说明为什么张量并行留在节点内部
  - 为一次运行安排吞吐量、GPU 小时、费用、检查点和评估，并维护一份风险登记表
---

无论背后的计划对不对，一次预训练运行都会花掉它的预算；而做计划很便宜：它只是算术。公式来自基础模型与预训练：[基础模型与预训练，模块 10](../llm/module_10_ZH.html#chinchilla) 的计算最优（compute-optimal）分配，[模块 12](../llm/module_12_ZH.html#memory) 的内存和账单，[模块 20](../llm/module_20_ZH.html#operations) 的检查点间隔。假设则是 GPU 的峰值速率、它的内存、它的价格，以及运行能持续达到的峰值比例。一份计划写明每一项假设，由这些假设推出每一个数字，并指明运行开始后由哪一项测量来取代每一项假设。本课写出两份计划：一份针对综合项目（capstone）的 1.24 亿参数模型（模块 12），用 100 亿个词元（token）训练，以便与已发表的 GPT-2 small 复现结果相对照；另一份针对一个 10 亿参数的模型，训练量是一个 8 块 GPU 的节点一周所能训练的量。两者都只需一个节点。动手计算是一个用纯 Python 写的计划计算器，它完整地打印出这两份计划。

## 从预算到词元 {#budget}

预算分三步变成词元。钱数除以每 GPU 小时的价格，得到 GPU 小时数 $H$。GPU 小时数经由 GPU 的峰值速率 $P$ 和运行所能持续达到的峰值比例，即模型浮点运算利用率（MFU），变成 FLOPs（[基础模型与预训练，模块 12](../llm/module_12_ZH.html#bill)）。FLOPs 再经由一个词元的花费 $f$ 变成词元：
$$
D=\frac{3600\,H\,P\,\text{MFU}}{f}.
$$
计算 $f$ 时采用项目 `core.py` 中 `flops_per_token()` 的口径。训练时每个参与乘法的权重计 6 FLOPs，计入共享权重的输出投影，略去嵌入查表。再加上计算注意力分数和对值加权求和的 $12LdT$。这是 [PaLM 计算 MFU](https://arxiv.org/abs/2204.02311) 时采用的稠密注意力口径，即使因果注意力内核跳过了上三角，也按整个方阵计算。nanoGPT 的 `estimate_mfu` 使用了类似的口径。简式 $6N$ 忽略了注意力项。计入这一项后，124M 模型在 $T=1{,}024$ 时比只算权重多 15.3%，1B 模型在 $T=2{,}048$ 时多 17.2%。预估 MFU 与计算每词元成本时要用同一种口径。

其余的假设关乎硬件和价格：

| GPU | 稠密 bf16 峰值 | 内存 | 假定价格 |
|---|---|---|---|
| A100 80GB | 312 TFLOP/s | 80 GB | 每 GPU 小时 USD 1.75 |
| H100 80GB | 989 TFLOP/s | 80 GB | 每 GPU 小时 USD 2.50 |

表中采用的是 80 GB SXM 型号的 Tensor Core 稠密 bf16 标称峰值。稀疏矩阵运算的峰值和其他型号的峰值可能不同。这里的 GB 指 $10^9$ 字节。A100 的价格取自 [llm.c 的 GPT-2 small 脚本](https://github.com/karpathy/llm.c/blob/master/scripts/run_gpt2_124M.sh)，八块 GPU 每小时 14 美元。H100 的价格是与 AI 系列模块 8 共用的示例假设，日期为 2026 年 12 月。确定预算前，应换成目标硬件的实际报价并注明日期。

先实测 MFU。llm.c 脚本预计，用八块 A100 训练 GPT-2 small 每步约需 300 ms，对应约 60% 的 MFU（练习 9.1）。由 [TinyLlama 报告的 GPU 小时数](https://arxiv.org/abs/2401.02385)可推算，其 11 亿参数的解码器在 A100 上的 MFU 为 56.5%。这两个数字都不能直接套用到 H100 上。即使同一个内核也会有差异。[FlashAttention-2](https://arxiv.org/abs/2307.08691) 的前向传播在 A100 上最高达到峰值的 73%，而 [FlashAttention-3 论文](https://arxiv.org/abs/2407.08608)报告，FlashAttention-2 在 H100 上达到 35%。单个内核的利用率与端到端训练的 MFU 衡量的工作范围不同。两份计划都假设 MFU 为 40%，并给出从 30% 到 60% 的成本。用模块 3 的方法测量前一百步时，要把编译和预热开销与稳定吞吐量分开。

::: example TinyLlama 的利用率
TinyLlama 有 $L=22$ 个宽度为 $d=2{,}048$ 的块，32 个宽度为 64 的头和 $h_{kv}=4$ 个键值头，所以键和值的宽度为 $d_{kv}=256$；SwiGLU 宽度为 $d_{\rm ff}=5{,}632$；词表为 32,000，输入矩阵和输出矩阵分开；$T=2{,}048$。一个块有 $2d^2+2d\,d_{kv}+3d\,d_{\rm ff}=44{,}040{,}192$ 个参与乘法的权重。加上每个块的两个归一化、两个 32,000 × 2,048 的矩阵和最终归一化，模型共有 1,100,048,384 个参数，即论文所说的 11 亿。一个词元花费 $6\times(22\times44{,}040{,}192+65{,}536{,}000)+12\times22\times2{,}048\times2{,}048=7{,}313{,}817{,}600$ FLOPs。论文报告每 3,000 亿个词元用 3,456 GPU 小时：即每块 GPU 每秒 24,113 个词元，与论文引用的 24,000 相符，合 $1.76\times10^{14}$ FLOP/s，是 A100 的 312 TFLOP/s 的 56.5%。
```check
blkT_ = 2*2048**2 + 2*2048*256 + 3*2048*5632
same(2048//32*4, 256)
same(blkT_, 44040192)
same(32000*2048, 65536000)
same(22*(blkT_ + 2*2048) + 2*32000*2048 + 2048, 1100048384)
fT_ = 6*(22*blkT_ + 32000*2048) + 12*22*2048*2048
same(fT_, 7313817600)
rateT_ = Rational(300*10**9, 3456*3600)
rounds(rateT_, "24113")
rounds(rateT_*fT_/10**14, "1.76")
rounds(rateT_*fT_/(312*10**12)*100, "56.5")
```
:::

知道了一个词元的花费，参数与词元之间的分配就按基础模型与预训练的做法来定。按 Chinchilla 的约定 $C\approx6ND$，规划时可以用每个参数约 20 个词元来近似计算最优的分配方案（[基础模型与预训练，模块 10](../llm/module_10_ZH.html#chinchilla)）。由于 $6N\times20N=120N^2$，$C$ FLOPs 的预算大约能换来
$$
N_{\rm opt}=\sqrt{C/120}
$$
个参数。若推理占全周期成本的大头，用更多词元训练较小的模型可能更划算。相对于计算最优的词元预算，这称为**过度训练**（over-trained）。有 KV 缓存时，每生成一个词元，稠密权重的矩阵乘法约需 $2N$ FLOPs，此外还有对上下文计算注意力的开销（[基础模型与预训练，模块 10](../llm/module_10_ZH.html#beyond)）。计划可以从任何一端出发。**词元优先**：综合项目的模型取 GPT-2 small 的大小，用 100 亿个词元训练，以便它的损失和基准分数能与已发表的复现结果相对照，计划则说明这要花多少钱。**预算优先**：1B 计划有一个 8 块 GPU 的节点可用一周，计划说明这能换来多少词元。

预留 20% 的预算，用于冒烟测试、小宽度下的学习率扫描（模块 4）、重启以及吞吐量不足时的额外开销。选择全局批次大小时，可以参考 [Brown 等（2020）](https://arxiv.org/abs/2005.14165)的设置。1.25 亿参数的模型每步用 50 万个词元，13 亿参数的模型用 100 万个。两份计划分别采用 $2^{19}=524{,}288$ 和 $2^{20}=1{,}048{,}576$ 个词元。用模块 4 的扫描结果和[基础模型与预训练，模块 11](../llm/module_11_ZH.html#batch) 的临界批次大小来核对。

要统计过滤和划分后实际可用的词元数。原版 [FineWeb-Edu](https://arxiv.org/abs/2406.17557) 约有 1.3 万亿个词元，原则上两份计划任选其一都无须重复数据。在 [Muennighoff 等的实验](https://arxiv.org/abs/2305.16264)中，小数据集上**总共训练约四轮以内**，效果接近在相同计算预算下使用新数据。换成自己的语料时还要重新验证。

::: example 124M 计划的模型与词元
综合项目的模型是模块 4 的现代解码器，取 GPT-2 small 的形状：$L=12$，$d=768$，$h=h_{kv}=12$，所以 $d_{kv}=d$，SwiGLU 宽度 $d_{\rm ff}=\tfrac83d=2{,}048$，$T=1{,}024$，GPT-2 的 50,257 个词元的词表像 nanoGPT 那样填充到 50,304，即 64 的倍数。一个块有 $2d^2+2d\,d_{kv}+3d\,d_{\rm ff}=7{,}077{,}888$ 个参与乘法的权重和两个归一化增益。加上绑定的嵌入 $50{,}304\times768=38{,}633{,}472$ 和最终归一化，$N=123{,}587{,}328$。一个词元在权重上花费 $6\times(12\times7{,}077{,}888+38{,}633{,}472)=741{,}408{,}768$ FLOPs，在注意力上花费 $12\times12\times768\times1{,}024=113{,}246{,}208$，多出 15.3%：$f=854{,}654{,}976$。100 亿个词元按每步 524,288 个计，是 19,073 步，即 9,999,745,024 个词元：每个参数 81 个，是 Chinchilla 比例的四倍。按 Chinchilla 的约定，这是 $6ND=7.42\times10^{18}$ FLOPs，足以用 50 亿个词元训练一个计算最优的模型，其参数量为 $\sqrt{7.42\times10^{18}/120}\approx2.49\times10^8$。选择这个方案是为了便于比较。llm.c 的模型规模相近，预算同样约为 100 亿个词元，具体步数则有差异（练习 9.1）。
```check
d1_, kv1_, ff1_, L1_, V1_, T1_ = 768, 768, 2048, 12, 50304, 1024
same(Rational(8, 3)*d1_, ff1_)
same(V1_ % 64, 0)
holds(V1_ > 50257)
blk1_ = 2*d1_**2 + 2*d1_*kv1_ + 3*d1_*ff1_
same(blk1_, 7077888)
same(V1_*d1_, 38633472)
N1_ = L1_*(blk1_ + 2*d1_) + V1_*d1_ + d1_
same(N1_, 123587328)
same(6*(L1_*blk1_ + V1_*d1_), 741408768)
same(12*L1_*d1_*T1_, 113246208)
rounds(Rational(113246208, 741408768)*100, "15.3")
f1_ = 6*(L1_*blk1_ + V1_*d1_) + 12*L1_*d1_*T1_
same(f1_, 854654976)
same(floor(Rational(10**10, 524288)), 19073)
D1_ = 19073*524288
same(D1_, 9999745024)
rounds(Rational(D1_, N1_), "81")
rounds(Rational(D1_, N1_)/20, "4.0")
rounds(Float(6*N1_*D1_)/10**18, "7.42")
rounds(sqrt(Rational(6*N1_*D1_, 120))/10**6, "249")
rounds(20*sqrt(Rational(6*N1_*D1_, 120))/10**9, "5.0")
same(2**19, 524288)
same(2**20, 1048576)
```
:::

::: example 一个节点一周能为 1B 模型换来什么
1B 模型采用 TinyLlama 的块（$L=22$，$d=2{,}048$，$h=32$，$h_{kv}=4$，$d_{\rm ff}=5{,}632$），配上 GPT-2 填充后的词表、绑定的嵌入和 $T=2{,}048$：$N=1{,}071{,}998{,}976$，$f=7{,}538{,}737{,}152$，注意力在权重项之上再加 17.2%。一个节点一周是 $8\times24\times7=1{,}344$ GPU 小时，按假定价格为 USD 3,360，主运行最多可用其中的 80%，即 1,075.2 GPU 小时。在 40% 的 MFU 下，一块 H100 每秒训练 $0.4\times989\times10^{12}/f\approx52{,}476$ 个词元。于是 191,000 步、每步 1,048,576 个词元，共 2,000 亿个词元，需要 132.5 小时的训练；加上第三节规划的评估和检查点暂停，运行共用 1,071.1 GPU 小时，而 192,000 步就会超过主训练的预算。计算器以 1,000 步为单位搜索。这是每个参数 187 个词元。同样的 $6ND=1.29\times10^{21}$ 足以用 655 亿个词元训练一个 32.8 亿参数的计算最优模型。[基础模型与预训练，模块 10](../llm/module_10_ZH.html#chinchilla) 中重新拟合的定律描述的是 Chinchilla 的数据，所以只有它给出的比较才有意义：它预测 1B 计划为每个词元 2.319 奈特，3.28B 模型为 2.284。1B 模型的预测损失高 0.035 奈特。若只按参数量估算，它每生成一个词元所需的计算量约为较大模型的三分之一（练习 9.2 为更大的那个模型做计划）。它的 2,000 亿个词元占 FineWeb-Edu 的 15%。
```check
d2_, L2_, T2_ = 2048, 22, 2048
blk2_ = 2*d2_**2 + 2*d2_*256 + 3*d2_*5632
N2_ = L2_*(blk2_ + 2*d2_) + 50304*d2_ + d2_
same(N2_, 1071998976)
w2_ = 6*(L2_*blk2_ + 50304*d2_)
att2_ = 12*L2_*d2_*T2_
f2_ = w2_ + att2_
same(f2_, 7538737152)
rounds(Rational(att2_, w2_)*100, "17.2")
same(8*24*7, 1344)
same(1344*Rational(5, 2), 3360)
same(Rational(8, 10)*1344, Rational(10752, 10))
rate2_ = Rational(4, 10)*989*10**12/f2_
rounds(rate2_, "52476")
def gpu_hours2_(steps0_, mfu0_=Rational(4, 10)):
    r0_ = 8*mfu0_*989*10**12/f2_                        # tokens per second on the node
    train0_ = steps0_*2**20/r0_
    evals0_ = (steps0_//1000*2048*2048 + steps0_//5000*10**8)/(3*r0_)
    pauses0_ = (steps0_//1000*12*N2_ + steps0_//5000*2*N2_)/(2*10**9)
    return (train0_ + evals0_ + pauses0_)*8/3600
holds(gpu_hours2_(191000) <= Rational(10752, 10))
holds(gpu_hours2_(192000) > Rational(10752, 10))
rounds(gpu_hours2_(191000), "1071.1")
D2_ = 191000*2**20
same(D2_, 200278016000)
rounds(D2_/(8*rate2_)/3600, "132.5")
rounds(Rational(D2_, N2_), "187")
C2_ = 6*N2_*D2_
rounds(Float(C2_)/10**21, "1.29")
No2_ = sqrt(Rational(C2_, 120))
rounds(No2_/10**9, "3.28")
rounds(20*No2_/10**9, "65.5")
def law_(n0_, d0_):
    return Float("1.8172") + Float("482.01")/n0_**Float("0.3478") + Float("2085.43")/d0_**Float("0.3658")
rounds(law_(N2_, D2_), "2.319")
rounds(law_(No2_, 20*No2_), "2.284")
rounds(law_(N2_, D2_) - law_(No2_, 20*No2_), "0.035")
rounds(No2_/N2_, "3.1")
rounds(Rational(D2_, 13*10**11)*100, "15")
```
:::

## 内存与并行布局 {#memory-layout}

内存决定布局。每块 GPU 存放训练状态，即混合精度 AdamW 下每个参数 16 字节（[基础模型与预训练，模块 12](../llm/module_12_ZH.html#memory)），其中被布局分片到 $W$ 块 GPU 上的部分由各块 GPU 均分。模块 6 用两种方式凑成这 16 字节：零冗余优化器（ZeRO）的 bf16 权重和梯度，外加一份 fp32 主副本；以及 PyTorch 的 fp32 权重和梯度，自动混合精度（autocast）和 FSDP2 都保留这种形式。计划在 PyTorch 上运行，采用它的统计方法；两种统计只在部分分片的阶段上有差别。

| 布局 | 另外分片的部分 | ZeRO 的 2 + 2 + 12 | PyTorch 的 4 + 4 + 8 |
|---|---|---|---|
| DDP | 无 | $16$ | $16$ |
| ZeRO-1 | 优化器状态 | $4+12/W$ | $8+8/W$ |
| ZeRO-2 | 梯度 | $2+14/W$ | $4+12/W$ |
| FSDP | 权重 | $16/W$ | $16/W$ |

此外还有反向传播需要的张量。对本项目的块，在使用融合注意力、不用 dropout 时，[AI 系列模块 8](../ai/module_08_ZH.html#s8) 统计出 bf16 下每词元每层 $a=12d+4d_{kv}+6d_{\rm ff}$ 字节：两个归一化的输入，查询、键、值投影的输入和 MLP 的输入，查询、键和值，注意力的输出，以及三个 SwiGLU 张量。logits 每词元再加 $4V$ 字节，为计算损失而以 fp32 存放。于是一个含 $b$ 个序列的微批量（micro-batch）在每块 GPU 上需要
$$
M_{\rm GPU}=sN+bT\bigl(La+4V\bigr)
$$
字节，其中 $s$ 是该布局每个参数占用的字节数。计划允许使用一块 80 GB GPU 中的 72 GB，与 [AI 系统，模块 8](../ai-systems/module_08_ZH.html#memory) 相同：余下的 8 GB 暂留给通信缓冲区、临时工作区和显存碎片。这是容量估算，实际峰值还要测量。

激活值的统计是一个估计，它描述的是一类实现：每个保存的张量以 bf16 只保留一份，就像使用 bf16 参数的编译代码或融合代码那样。bf16 由 FSDP2 的混合精度策略提供：PyTorch 关于 `MixedPrecisionPolicy` 的文档指出，与自动混合精度不同，FSDP 在收集参数时就转换它们的类型，所以为反向传播保存的是低精度的激活值。eager 模式的代码保留得更多。模块 3 统计了本项目的块在自动混合精度、fp32 权重下（即其单设备训练器的运行方式）保存的内容：每词元每层 $32d+4d_{kv}+8d_{\rm ff}+4h+8$ 字节，对 124M 的块是估计值的 1.79 倍，因为残差流和归一化的输入保持 fp32，而每个投影都保留自己那份输入的 bf16 副本。模块 6 统计了使用 bf16 参数（即 FSDP2 给出的形式）的 1B 块：eager 代码下每词元 99,464 字节，即 $26d+4d_{kv}+8d_{\rm ff}+4h+8$，是估计值的 1.67 倍。用 `torch.compile` 编译后，同一个块保留 $14d+4d_{kv}+6d_{\rm ff}+4h+8$，比估计值高 7%（注意力的输出保留两次，外加注意力的对数归一化项和归一化的 RMS 倒数）；在自动混合精度、fp32 权重下保留 $16d+4d_{kv}+6d_{\rm ff}+4h+8$，高 14%。这些统计来自 CPU 上的 PyTorch 2.16。下面的代码演示使用 bf16 参数的情形。GPU 内核和编译器版本不同，保存的张量也可能不同。计划假设代码经过编译，除了预留显存外，还单独检验各块的激活值多占 20% 空间时能否放下。开始长时间训练前，在最初几步读取 `torch.cuda.max_memory_allocated()`。如果内存不够，用更小的微批量配合更多的累积只损失一些速度，而逐块使用激活检查点（activation checkpointing）可以保留块的输入，重新计算块内激活，代价是多约三分之一的计算量（[基础模型与预训练，模块 12](../llm/module_12_ZH.html#memory)）。每块 GPU 上 $b$ 个序列的微批量、每步累积的 $m$ 个微批量和 $W$ 块数据并行的 GPU 组成全局 batch，即 $B=b\,m\,W$ 个序列（模块 3）。

```python norun
# What one block keeps for the backward pass, with bf16 parameters as FSDP2 gives them, eager and compiled.
# saved_bytes is Module 3's (each saved tensor counted once, parameters left out); Block, GPTConfig and
# rope_tables are the core's. On a GPU, use device="cuda" and compare torch.cuda.max_memory_allocated().
cfg = GPTConfig(vocab=50304, context=256, width=2048, layers=22, heads=32, kv_heads=4, hidden=5632)
block = Block(cfg).to(torch.bfloat16)
cos, sin = (t.bfloat16() for t in rope_tables(cfg))   # as FSDP2's default input cast leaves them
x = torch.randn(1, cfg.context, cfg.width, dtype=torch.bfloat16, requires_grad=True)
for name, fn in (("eager", block), ("compiled", torch.compile(block))):
    fn(x, cos, sin).sum().backward()               # the first call compiles; count the second
    print(name, saved_bytes(lambda: fn(x, cos, sin), block) / cfg.context, "bytes per token")
# on a CPU with PyTorch 2.16, less the RoPE tables' 128 bytes: eager 99,464 = 26d + 4d_kv + 8d_ff + 4h + 8,
# compiled 63,624 = 14d + 4d_kv + 6d_ff + 4h + 8, against the estimate's 59,392
```

然后是布局：按 [AI 系列模块 8](../ai/module_08_ZH.html#s10) 给出的顺序，选放得下的最便宜的那种。

- **数据并行**（data parallelism，模块 5）适合每块 GPU 都放得下训练状态和足够大的微批量的情况。每步同步一次梯度，通常分桶传输，以便与反向传播重叠。
- **FSDP**（模块 6）可以腾出显存。若每次都重新分片并在每个微批量上同步，两次权重收集和一次梯度 reduce-scatter 传输的元素数是一次梯度 all-reduce 的 1.5 倍。比较每步通信量时还要计入梯度累积，并区分各次传输的数据类型。
- **张量并行**（tensor parallelism，见模块 7）：当某一层的权重或激活值必须拆分时使用。它在每个块的前向传播中对激活值做两次 all-reduce，在反向传播中再做两次，下一个操作要等每一次完成，所以它的通信位于关键路径（critical path）上。这就是它留在节点内部、走 NVLink 的原因：NVLink 给每块 H100 每个方向约 450 GB/s，而节点之间的网络每块 GPU 约 50 GB/s（[AI 系统，模块 7](../ai-systems/module_07_ZH.html#links)）。[Narayanan 等（2021）](https://arxiv.org/abs/2104.04473)给出的规则是：张量并行的规模最多到一台服务器中的 GPU 数，再往上就在服务器之间用流水线并行。他们还指出，高度的张量并行会产生小的矩阵乘法，而小矩阵乘法对 GPU 的利用较差。
- **流水线并行**（pipeline parallelism，见模块 7）：当层的堆叠必须拆分时使用，通常跨节点，并且要有足够多的微批量，使流水线气泡保持很小；对 $p$ 个阶段，气泡是忙碌时间的 $(p-1)/m$。
- **上下文并行**（context parallelism，见模块 7）：在长上下文下，当一个序列的激活值放不进一块 GPU 时使用。

::: example 一个节点上的内存
对 124M 模型，$a=12\times768+4\times768+6\times2{,}048=24{,}576$ 字节，即 $32d$。一个 1,024 个词元的序列在 12 层中共保存 0.302 GB，它的 logits 占 $1{,}024\times50{,}304\times4$ 字节，即 0.206 GB：占该序列 0.508 GB 的 41%，相当于十二层中八层的量，因为词表是宽度的 65.5 倍。在数据并行下，状态为 $16\times123{,}587{,}328$ 字节，即 1.98 GB；要在 8 块 GPU 上组成 512 的 batch，每块 GPU 需要 $b=64$ 个序列，总量达到 34.5 GB；最多能放下 137 个。按模块 3 对 eager 模式自动混合精度代码的统计，能放 93 个；再加上模块 4 的 z-loss（它的 log-sum-exp 也保留 fp32 的 logits，每词元再多 $4V$ 字节），能放 73 个。这些统计的是反向传播保留的内容。反向传播的峰值出现在它刚开始时，此时 eager 计算的损失还持有 bf16 的 logits 和 log-sum-exp 梯度的三个 fp32 临时张量，每词元合计 $22V$ 字节，于是块为 eager 时只放得下 41 个序列，块经过编译时为 47 个。损失与模型一起编译时（模块 12 的脚本就是这样编译的），它约占 $4.5V$，无论块是否编译，计划都成立。它是不做累积的数据并行，$m=1$。对 1B 模型，$a=12\times2{,}048+4\times256+6\times5{,}632=59{,}392$ 字节，所以一个 2,048 个词元的序列保存 2.676 GB，它的 logits 占 0.412 GB。每块 GPU $b=16$ 个序列、$B=16\times4\times8=512$ 时，数据并行需要 $17.15+49.4=66.6$ GB。这在上限之内，但如果激活值比估计高 20%，就是 75.1 GB，超出上限。按 PyTorch 的 `ZeroRedundancyOptimizer` 的存放方式，ZeRO-1 需要 59.1 GB（按 ZeRO 的统计为 55.3），FSDP 需要 51.6，加上 20% 为 60.1。这些总量对编译后的代码成立：按上面统计的 $14d+4d_{kv}+6d_{\rm ff}+4h+8$ 字节，FSDP 需要 54.6 GB。使用 bf16 参数的 eager 代码需要 80.4 GB，所以不编译的运行取 $b=8$、$m=8$，需要 41.3 GB，模块 6 的脚本就是这样做的。计划选择 FSDP，是为了它的余量，也为了估计所假定的 bf16 激活值；TinyLlama 正是用 FSDP 训练同样的块。按这套估算，ZeRO-1 也放得下。PyTorch 的 [`ZeroRedundancyOptimizer`](https://docs.pytorch.org/docs/main/distributed/optim.html) 配合 DDP 使用时，除梯度同步外还要同步更新后的权重，比较实现时应计入这部分通信。
```check
a1_ = 12*768 + 4*768 + 6*2048
same(a1_, 24576)
same(a1_, 32*768)
act1_ = a1_*1024*12
log1_ = 1024*50304*4
rounds(Rational(act1_, 10**9), "0.302")
rounds(Rational(log1_, 10**9), "0.206")
rounds(Rational(act1_ + log1_, 10**9), "0.508")
rounds(Rational(log1_, act1_ + log1_)*100, "41")
rounds(Rational(log1_, a1_*1024), "8.2")
rounds(Rational(50304, 768), "65.5")
st1_ = 16*N1_
rounds(Rational(st1_, 10**9), "1.98")
same(Rational(512, 8), 64)
rounds(Rational(st1_ + 64*(act1_ + log1_), 10**9), "34.5")
same(floor((72*10**9 - st1_)/Rational(act1_ + log1_)), 137)
a2_ = 12*2048 + 4*256 + 6*5632
same(a2_, 59392)
act2_ = a2_*2048*22
log2_ = 2048*50304*4
rounds(Rational(act2_, 10**9), "2.676")
rounds(Rational(log2_, 10**9), "0.412")
same(16*4*8, 512)
rounds(Rational(16*N2_, 10**9), "17.15")
rounds(Rational(16*(act2_ + log2_), 10**9), "49.4")
rounds(Rational(16*N2_ + 16*(act2_ + log2_), 10**9), "66.6")
rounds((16*N2_ + 16*(Rational(12, 10)*act2_ + log2_))/10**9, "75.1")
rounds(((4 + Rational(12, 8))*N2_ + 16*(act2_ + log2_))/10**9, "55.3")
rounds(((8 + Rational(8, 8))*N2_ + 16*(act2_ + log2_))/10**9, "59.1")
same(32*768 + 4*768 + 8*2048 + 4*12 + 8, 44088)
same(floor((72*10**9 - 18*N1_)/Rational(1024*(12*44088 + 4*50304))), 93)
same(floor((72*10**9 - 18*N1_)/Rational(1024*(12*44088 + 8*50304))), 73)
same(floor((72*10**9 - 18*N1_)/Rational(1024*(12*44088 + 22*50304))), 41)
same(floor((72*10**9 - 18*N1_)/Rational(1024*(12*27704 + 22*50304))), 47)
holds((72*10**9 - 18*N1_)/(1024*(12*44088 + Rational(9, 2)*50304)) > 64)
eag2_ = 26*2048 + 4*256 + 8*5632 + 4*32 + 8
same(eag2_, 99464)
rounds(Rational(eag2_, a2_), "1.67")
cmp2_ = 14*2048 + 4*256 + 6*5632 + 4*32 + 8
same(cmp2_, 63624)
rounds((Rational(cmp2_, a2_) - 1)*100, "7")
amc2_ = 16*2048 + 4*256 + 6*5632 + 4*32 + 8
rounds((Rational(amc2_, a2_) - 1)*100, "14")
rounds(Rational(2*N2_ + 16*2048*(22*cmp2_ + 4*50304), 10**9), "54.6")
rounds(Rational(2*N2_ + 16*2048*(22*eag2_ + 4*50304), 10**9), "80.4")
rounds(Rational(2*N2_ + 8*2048*(22*eag2_ + 4*50304), 10**9), "41.3")
same(8*8*8, 512)
rounds(Rational(2*N2_ + 16*(act2_ + log2_), 10**9), "51.6")
rounds((2*N2_ + 16*(Rational(12, 10)*act2_ + log2_))/10**9, "60.1")
```
:::

::: example 张量并行会让 1B 模型付出什么
1B 模型有 32 个查询头，却只有 4 个键值头。按模块 7 的方法把完整的头均分到各块 GPU 上，最多可以做 4 路张量并行。为单独估算 all-reduce 的开销，先假设采用 8 路张量并行。这需要额外处理，例如把每个键值头复制到两块 GPU 上。这里忽略这部分额外开销，并假设通信与计算不重叠。每个块要对一个含 $b\times T\times d$ 个值的张量做四次 all-reduce。对 $b=16$ 个序列，这是 $16\times2{,}048\times2{,}048\times2$ 字节，即 134 MB。环形 all-reduce 让每块 GPU 发送张量的 $2\times\tfrac78$，所以一个微批量的 88 次 all-reduce 让每块 GPU 发送 20.7 GB。在 450 GB/s 的 NVLink 上需要 45.9 ms，在 50 GB/s 的网络上需要 413 ms，而在 40% 的 MFU 下，这个微批量在 8 块 GPU 上的计算只需 78.1 ms。在节点内部，通信耗时相当于纯计算时间的 59%。跨节点时，每个微批量的总耗时是纯计算时间的 6.3 倍。

要保留完整的头且避免复制，可以采用 2 路数据并行，每个副本用 4 块 GPU 做张量并行，每个副本的微批量仍含 $b=16$ 个序列。此时每块 GPU 发送 $88\times2\times\tfrac34\times134{,}217{,}728$ 字节，即 17.7 GB。在相同的 MFU 下，每个微批量的纯计算时间为 156.1 ms。all-reduce 在 NVLink 上耗时 39.4 ms，相当于纯计算时间的 25.2%，跨网络则耗时 354 ms。这里只统计张量并行的通信量。

若 8 块 GPU 全部用于普通数据并行，在自动混合精度下每步同步一次 fp32 梯度，每块 GPU 发送 $2\times\tfrac78\times4N$ 字节，即 7.50 GB。在 NVLink 上传输这些数据需要 16.7 ms，而一步需要 2.50 s，且通信可以与反向传播重叠。若每次都重新分片全部参数，FSDP 在每个微批量中收集两次 bf16 权重，对梯度做一次 reduce-scatter。本计划的原始参数为 fp32，采用默认梯度策略。[PyTorch 2.16 的 FSDP2](https://docs.pytorch.org/devlogs/distributed/2026-12-14-weight-and-gradient-dtypes-fsdp2-pp/) 在这次归约中默认使用 fp32，除非设置 `reduce_dtype=torch.bfloat16`。每步包含 4 个微批量，每块 GPU 共发送 30.0 GB，在 NVLink 上耗时 66.7 ms。计入预取带来的通信与计算重叠之前，这相当于一步耗时的 2.7%。FSDP2 默认让根模块（这里是绑定的嵌入和最终归一化）在两次传播之间保持收集后的状态，这使通信量变为 29.3 GB（模块 6，练习 6.3）。若每次都重新分片全部参数，不编译的运行有 8 个各含 8 个序列的微批量，通信量从 30.0 GB 加倍至 60.0 GB，耗时占一步的 5.3%。采用 FSDP 时，1B 模型的状态在每块 GPU 上仅占 2.14 GB，因此本计划可以省去张量并行带来的额外通信。
```check
ar_ = 16*2048*2048*2
rounds(Rational(ar_, 10**6), "134")
same(4*22, 88)
tp_ = 88*2*Rational(7, 8)*ar_
rounds(tp_/10**9, "20.7")
rounds(tp_/Rational(450*10**9)*1000, "45.9")
rounds(tp_/Rational(50*10**9)*1000, "413")
comp_ = 16*2048*f2_/(8*Rational(4, 10)*989*10**12)
rounds(comp_*1000, "78.1")
rounds(tp_/Rational(450*10**9)/comp_*100, "59")
rounds((tp_/Rational(50*10**9) + comp_)/comp_, "6.3")
same(ar_, 134217728)
holds(32 % 4 == 0 and 4 % 4 == 0 and 5632 % 4 == 0)
tp4_ = 88*2*Rational(3, 4)*ar_
comp4_ = 16*2048*f2_/(4*Rational(4, 10)*989*10**12)
rounds(tp4_/10**9, "17.7")
rounds(comp4_*1000, "156.1")
rounds(tp4_/Rational(450*10**9)*1000, "39.4")
rounds(tp4_/Rational(450*10**9)/comp4_*100, "25.2")
rounds(tp4_/Rational(50*10**9)*1000, "354")
ddp_ = 2*Rational(7, 8)*4*N2_
rounds(ddp_/10**9, "7.50")
rounds(ddp_/Rational(450*10**9)*1000, "16.7")
step2_ = 2**20*f2_/(8*Rational(4, 10)*989*10**12)
rounds(step2_, "2.50")
fsdp_ = 4*(2*Rational(7, 8)*2*N2_ + Rational(7, 8)*4*N2_)
rounds(fsdp_/10**9, "30.0")
rounds(fsdp_/Rational(450*10**9)*1000, "66.7")
rounds(fsdp_/Rational(450*10**9)/step2_*100, "2.7")
rounds((fsdp_ - 4*Rational(7, 8)*2*(50304*2048 + 2048))/10**9, "29.3")
rounds(2*fsdp_/10**9, "60.0")
rounds(2*fsdp_/Rational(450*10**9)/step2_*100, "5.3")
rounds(Rational(2*N2_, 10**9), "2.14")
cp_ = a2_*131072*22
rounds(Rational(cp_, 10**9), "171")
holds(cp_ > 2*80*10**9)
rounds(Rational(cp_, 8*10**9), "21.4")
```
:::

两个模型都不需要流水线并行，因为即使在数据并行下，全部状态也能放进一块 GPU；在这样的长度下也不需要上下文并行。上下文为 131,072 个词元时情况就不同了：1B 模型的一个序列要保存 $59{,}392\times131{,}072\times22$ 字节，即 171 GB，超过两块 GPU 的容量，而在整个节点上做上下文并行，每块 GPU 分到其中的 21.4 GB。

## 时间、费用、检查点与风险 {#schedule}

布局确定之后，计划的其余部分就是一张时间表。在假定的 MFU 下，一块 GPU 每秒训练 $\text{MFU}\times P/f$ 个词元，一步需要 $BTf/(WP\,\text{MFU})$ 秒，训练时间是步数乘以它，GPU 小时数是训练的小时数乘以 $W$。接下来是评估和检查点。

分别为频繁的留出损失测量和较低频率的基准评估安排预算（模块 11）。平滑的总体损失可能掩盖某项任务上的退步（[基础模型与预训练，模块 20](../llm/module_20_ZH.html#operations)）。假设前向传播每词元的浮点运算量是训练的三分之一，MFU 与训练相同。每 $n$ 步评估 $E$ 个词元，一个周期中评估计算量与训练计算量之比为
$$
\frac{E}{3\,nBT}
$$
124M 计划每 250 步给 1,024 个留出序列打分，每 1,000 步给 HellaSwag 的 10,042 道验证题打分，每道题展开为四行，每行是题目加上一个结尾，每行按 256 个词元计。[llm.c 的 HellaSwag 脚本](https://github.com/karpathy/llm.c/blob/master/dev/data/hellaswag.py)给出了一个历史参考值，OpenAI 的 GPT-2 small 为 29.55%，按长度归一化，以补全的形式打分，llm.c 每 250 步给自己的运行打分时也是这样做的。1B 计划每 1,000 步给 2,048 个留出序列打分，每 5,000 步运行一套最多 1 亿个词元的基准（模块 11）。两份计划中，评估的花费都不到训练的 1%。

估算完整检查点时，fp32 主权重和 Adam 的两个矩合计每参数 12 字节。还要保存步数、学习率调度、数据位置、随机状态等恢复所需的信息（[基础模型与预训练，模块 20](../llm/module_20_ZH.html#operations)）。只保存 bf16 权重的快照每参数占 2 字节。按假设的 2 GB/s 写入速度，1B 计划的 12.86 GB fp32 数组需要 $\delta=6.43$ 秒。

Young 的一阶近似间隔 $\sqrt{2\delta M}$ 取决于平均故障间隔 $M$。[Kokolis 等（2025）](https://kokolis2.web.engr.illinois.edu/pubs/Reliability_HPCA2025.pdf#page=7)在 Meta 的一个研究集群中测得，8 块 GPU 的作业为 47.7 天，1,024 块 GPU 的作业为 7.9 小时。代入 47.7 天，1B 计划得到 2.02 小时，124M 计划得到 41 分钟。计算器假设故障率恒定，用 $1-e^{-t/M}$ 估计时长为 $t$ 的运行中至少发生一次故障的概率。

持续不退的损失尖峰可能要求回滚到较早的检查点（[基础模型与预训练，模块 12](../llm/module_12_ZH.html#spikes)）。两份计划都每 1,000 步保存一次完整状态，保留最近三个，另存 bf16 权重快照供评估和平均（模块 10）。1B 计划将保存间隔从 2.02 小时缩短至 41.6 分钟后，完整保存和重复计算的估计开销从 0.18% 升至 0.29%。若最新检查点可用，损失的训练进度就不超过约 42 分钟。异步保存可以隐藏部分写入时间（模块 6）。计算器按整个写入过程计时，只统计按计划定期执行的保存和评估，最终发布和重启由预留预算承担。竞价实例（spot instance）的 $M$ 可能只有几小时（练习 9.3）。

::: compute 两份计划
计划计算器。它不需要 PyTorch：它保留本项目 `GPTConfig` 中决定一次运行花费的字段，并用公式统计参数和每词元 FLOPs，与 `core.py` 中的 `GPT.num_params()` 和 `GPT.flops_per_token()` 在构建好的模型上的统计方式相同；对这两种形状，两者的结果一致。其余部分属于本课：顶部的假设，按 PyTorch 的统计方法得出的每种布局下每块 GPU 的内存以及放得下的最大微批量，预算能换来的步数，时间和费用，预算所能承受的 MFU，评估所占的比例，以及检查点的大小、Young 间隔和存储量。`plan_run` 接受步数（词元优先），或者以 GPU 小时或美元计的预算（预算优先）。在顶部填入你自己的假设，再运行一次。
```python
import math
from dataclasses import dataclass


@dataclass
class GPU:
    name: str
    peak: float      # dense bf16 FLOP/s
    memory: float    # bytes
    price: float     # USD per GPU-hour


# Assumptions, December 2026. The prices are assumptions, not quotes: put in your own.
A100 = GPU("A100 80GB", 312e12, 80e9, 1.75)    # price: llm.c's quote of May 2024, USD 14 an hour for eight
H100 = GPU("H100 80GB", 989e12, 80e9, 2.50)    # price: assumed, as in AI Module 8
USABLE = 0.9          # share of a GPU's memory a plan may fill; buffers and fragmentation take the rest
MFU = 0.40            # until the first steps of the run measure it (Module 3)
RESERVE = 0.2         # share of a budget kept back from the main run
WRITE = 2e9           # bytes per second to checkpoint storage
MTTF = 47.7 * 86400   # seconds between failures of an 8-GPU job (Kokolis and others, 2025)


@dataclass
class GPTConfig:      # the fields of core.py's GPTConfig that set a run's cost (RMSNorm, RoPE, SwiGLU, tied)
    vocab: int = 8192
    context: int = 128
    width: int = 128
    layers: int = 4
    heads: int = 4
    kv_heads: int = 4
    hidden: int = 0   # MLP width; 0: 8/3 x width rounded up to 32, as in core.py

    def mlp(self):
        return self.hidden or 32 * math.ceil(8 * self.width / 3 / 32)

    def kv_width(self):
        return self.width // self.heads * self.kv_heads


def block_matrices(cfg):
    """Weights that multiply in one block: queries, keys, values, output and the three SwiGLU matrices."""
    d = cfg.width
    return 2 * d * d + 2 * d * cfg.kv_width() + 3 * d * cfg.mlp()


def num_params(cfg):
    """As GPT.num_params() counts a built model: the blocks with two norm gains each, the tied embedding
    and the final norm."""
    return cfg.layers * (block_matrices(cfg) + 2 * cfg.width) + cfg.vocab * cfg.width + cfg.width


def flops_per_token(cfg):
    """As GPT.flops_per_token(): 6 per multiplying weight, the tied output layer included, plus 12 L d T for
    the attention scores and the weighted values (PaLM's convention for MFU)."""
    weights = cfg.layers * block_matrices(cfg) + cfg.vocab * cfg.width
    return 6 * weights + 12 * cfg.layers * cfg.width * cfg.context


def saved_bytes(cfg):
    """Bytes per token kept for the backward pass: the series' estimate, 12d + 4 d_kv + 6 d_ff per layer, each
    tensor once in bf16 as compiled code with bf16 parameters keeps them (AI Module 8; eager code keeps more,
    Module 3); and the logits, 4 bytes each in fp32 for the loss."""
    return cfg.layers * (12 * cfg.width + 4 * cfg.kv_width() + 6 * cfg.mlp()), 4 * cfg.vocab


STATE = {   # bytes per parameter held by each of W GPUs, in PyTorch's count: fp32 weights and gradients (Module 6)
    "DDP": lambda W: 16,
    "ZeRO-1": lambda W: 8 + 8 / W,     # ZeroRedundancyOptimizer: the moments sharded (ZeRO's count: 4 + 12/W)
    "ZeRO-2": lambda W: 4 + 12 / W,    # and the gradients (ZeRO's count: 2 + 14/W)
    "FSDP": lambda W: 16 / W,
}


def memory(cfg, layout, W, b):
    """Bytes per GPU: the training state, plus the activations and logits of a micro-batch of b sequences."""
    return STATE[layout](W) * num_params(cfg) + b * cfg.context * sum(saved_bytes(cfg))


def largest_micro(cfg, gpu, layout, W):
    room = USABLE * gpu.memory - STATE[layout](W) * num_params(cfg)
    return max(0, math.floor(room / (cfg.context * sum(saved_bytes(cfg)))))


def seconds(cfg, gpu, W, steps, batch, evals, saves, mfu=MFU):
    """Training, evaluation and checkpoint pauses, in seconds. An evaluated token costs a third of a
    trained one (a forward pass); saves are (every, bytes) written synchronously."""
    rate = W * mfu * gpu.peak / flops_per_token(cfg)       # tokens per second over the job
    train = steps * batch / rate
    evaluate = sum(steps // every * tokens for every, tokens in evals) / (3 * rate)
    pauses = sum(steps // every * size for every, size in saves) / WRITE
    return train, evaluate, pauses


def plan_run(name, cfg, gpu, W, layout, b, B, steps=None, budget_hours=None, budget_dollars=None,
             evals=(), full_every=1000, weights_every=1000, keep_full=3):
    """Print a plan for micro-batches of b sequences per GPU and a global batch of B sequences. Give steps
    (tokens first) or a budget in GPU-hours or dollars (budget first): then the run gets the most whole
    thousands of steps that fit in the budget less the reserve."""
    N, f, batch = num_params(cfg), flops_per_token(cfg), B * cfg.context   # batch: tokens per step
    m = B // (b * W)                                       # micro-batches per step (gradient accumulation)
    assert b * m * W == B, "B = b m W: the micro-batch, the micro-batches per step and the GPUs make the global batch"
    full, weights = 12 * N, 2 * N                          # fp32 weights and two moments; bf16 weights
    saves = ((full_every, full), (weights_every, weights))
    if budget_dollars is not None:
        budget_hours = budget_dollars / gpu.price
    if steps is None:
        steps = 0
        while sum(seconds(cfg, gpu, W, steps + 1000, batch, evals, saves)) * W / 3600 <= (1 - RESERVE) * budget_hours:
            steps += 1000
    train, evaluate, pauses = seconds(cfg, gpu, W, steps, batch, evals, saves)
    total = train + evaluate + pauses
    hours = total * W / 3600
    budget_hours = budget_hours or hours / (1 - RESERVE)
    D = steps * batch
    n_opt = math.sqrt(6 * N * D / 120)                     # 20 tokens per parameter at the same 6ND
    act, logits = saved_bytes(cfg)
    step = batch * f / (W * MFU * gpu.peak)                # seconds per step at the assumed MFU
    print(f"=== {name} on {W} x {gpu.name} ===")
    print(f"model       {N:,} parameters, {f:,} FLOPs per token: L {cfg.layers}, d {cfg.width}, h {cfg.heads}, "
          f"h_kv {cfg.kv_heads}, d_ff {cfg.mlp()}, V {cfg.vocab:,}, T {cfg.context:,}")
    print(f"tokens      {D:,} = {steps:,} steps of {batch:,}: {D / N:.0f} per parameter; the same 6ND "
          f"= {6 * N * D:.3g} would train {n_opt / 1e9:.3f}B parameters on {20 * n_opt / 1e9:.1f}B tokens")
    print(f"memory      per sequence: activations {act * cfg.context / 1e9:.3f} GB, logits {logits * cfg.context / 1e9:.3f} GB; "
          f"per GPU at b = {b}, limit {USABLE * gpu.memory / 1e9:.0f} GB:")
    for lay in STATE:
        print(f"            {lay:6s}  state {STATE[lay](W) * N / 1e9:6.2f} GB, total {memory(cfg, lay, W, b) / 1e9:5.1f} GB,"
              f" largest micro-batch {largest_micro(cfg, gpu, lay, W):3d}" + ("   <- the plan" if lay == layout else ""))
    print(f"batch       B = {B} sequences = b {b} x m {m} x W {W} ({layout})")
    print(f"speed       {MFU:.0%} MFU: {MFU * gpu.peak / f:,.0f} tokens/s per GPU, {step:.3f} s per step")
    print(f"time        training {train / 3600:.2f} h + evaluation {evaluate / 3600:.2f} h + checkpoint pauses "
          f"{pauses / 3600:.3f} h = {total / 3600:.2f} h")
    print(f"cost        {hours:,.1f} GPU-hours = USD {hours * gpu.price:,.0f} at USD {gpu.price:.2f}; budget {budget_hours:,.0f} "
          f"GPU-hours = USD {budget_hours * gpu.price:,.0f}, reserve {1 - hours / budget_hours:.1%}")
    def dollars(mfu):
        return sum(seconds(cfg, gpu, W, steps, batch, evals, saves, mfu)) * W / 3600 * gpu.price
    floor = MFU * (train + evaluate) / (budget_hours * 3600 / W - pauses)   # the MFU that spends the budget
    print("            by MFU: " + ", ".join(f"{m:.0%} USD {dollars(m):,.0f}" for m in (0.3, 0.4, 0.5, 0.6))
          + f"; the budget holds down to {floor:.1%}")
    for every, tokens in evals:
        print(f"evaluation  {tokens:,} tokens every {every:,} steps, {steps // every} times: "
              f"{tokens / (3 * every * batch):.3%} of the training compute")
    young = math.sqrt(2 * full / WRITE * MTTF)
    print(f"checkpoint  full {full / 1e9:.2f} GB in {full / WRITE:.2f} s, bf16 weights {weights / 1e9:.3f} GB; "
          f"Young's interval {young / 3600:.2f} h = {young / step:,.0f} steps; "
          f"P(failure in the run) {1 - math.exp(-total / MTTF):.2%}")
    print(f"            full every {full_every:,} steps ({full_every * step / 60:.1f} min), keep {keep_full}; "
          f"weights every {weights_every:,}, keep all: {(keep_full * full + steps // weights_every * weights) / 1e9:.1f} GB")


# Tokens first: the capstone's model, GPT-2 small's shape, on 10 billion tokens.
small = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)
plan_run("124M", small, H100, 8, "DDP", b=64, B=512, steps=19073,
         evals=((250, 1024 * 1024), (1000, 4 * 10042 * 256)))
print()
# Budget first: a 1B model (TinyLlama's blocks) on one node for a week.
one_b = GPTConfig(vocab=50304, context=2048, width=2048, layers=22, heads=32, kv_heads=4, hidden=5632)
plan_run("1B", one_b, H100, 8, "FSDP", b=16, B=512, budget_hours=8 * 24 * 7,
         evals=((1000, 2048 * 2048), (5000, 10**8)), weights_every=5000)
```
```output
=== 124M on 8 x H100 80GB ===
model       123,587,328 parameters, 854,654,976 FLOPs per token: L 12, d 768, h 12, h_kv 12, d_ff 2048, V 50,304, T 1,024
tokens      9,999,745,024 = 19,073 steps of 524,288: 81 per parameter; the same 6ND = 7.42e+18 would train 0.249B parameters on 5.0B tokens
memory      per sequence: activations 0.302 GB, logits 0.206 GB; per GPU at b = 64, limit 72 GB:
            DDP     state   1.98 GB, total  34.5 GB, largest micro-batch 137   <- the plan
            ZeRO-1  state   1.11 GB, total  33.6 GB, largest micro-batch 139
            ZeRO-2  state   0.68 GB, total  33.2 GB, largest micro-batch 140
            FSDP    state   0.25 GB, total  32.8 GB, largest micro-batch 141
batch       B = 512 sequences = b 64 x m 1 x W 8 (DDP)
speed       40% MFU: 462,877 tokens/s per GPU, 0.142 s per step
time        training 0.75 h + evaluation 0.01 h + checkpoint pauses 0.005 h = 0.76 h
cost        6.1 GPU-hours = USD 15 at USD 2.50; budget 8 GPU-hours = USD 19, reserve 20.0%
            by MFU: 30% USD 20, 40% USD 15, 50% USD 12, 60% USD 10; the budget holds down to 32.0%
evaluation  1,048,576 tokens every 250 steps, 76 times: 0.267% of the training compute
evaluation  10,283,008 tokens every 1,000 steps, 19 times: 0.654% of the training compute
checkpoint  full 1.48 GB in 0.74 s, bf16 weights 0.247 GB; Young's interval 0.69 h = 17,461 steps; P(failure in the run) 0.07%
            full every 1,000 steps (2.4 min), keep 3; weights every 1,000, keep all: 9.1 GB

=== 1B on 8 x H100 80GB ===
model       1,071,998,976 parameters, 7,538,737,152 FLOPs per token: L 22, d 2048, h 32, h_kv 4, d_ff 5632, V 50,304, T 2,048
tokens      200,278,016,000 = 191,000 steps of 1,048,576: 187 per parameter; the same 6ND = 1.29e+21 would train 3.276B parameters on 65.5B tokens
memory      per sequence: activations 2.676 GB, logits 0.412 GB; per GPU at b = 16, limit 72 GB:
            DDP     state  17.15 GB, total  66.6 GB, largest micro-batch  17
            ZeRO-1  state   9.65 GB, total  59.1 GB, largest micro-batch  20
            ZeRO-2  state   5.90 GB, total  55.3 GB, largest micro-batch  21
            FSDP    state   2.14 GB, total  51.6 GB, largest micro-batch  22   <- the plan
batch       B = 512 sequences = b 16 x m 4 x W 8 (FSDP)
speed       40% MFU: 52,476 tokens/s per GPU, 2.498 s per step
time        training 132.52 h + evaluation 1.01 h + checkpoint pauses 0.353 h = 133.89 h
cost        1,071.1 GPU-hours = USD 2,678 at USD 2.50; budget 1,344 GPU-hours = USD 3,360, reserve 20.3%
            by MFU: 30% USD 3,568, 40% USD 2,678, 50% USD 2,144, 60% USD 1,788; the budget holds down to 31.9%
evaluation  4,194,304 tokens every 1,000 steps, 191 times: 0.133% of the training compute
evaluation  100,000,000 tokens every 5,000 steps, 38 times: 0.636% of the training compute
checkpoint  full 12.86 GB in 6.43 s, bf16 weights 2.144 GB; Young's interval 2.02 h = 2,915 steps; P(failure in the run) 11.04%
            full every 1,000 steps (41.6 min), keep 3; weights every 5,000, keep all: 120.1 GB
```
:::

两份计划花钱的方式和承担的风险各不相同。124M 运行很短：46 分钟、6.1 GPU 小时、USD 15，连同预留的预算为 USD 19。内存不构成约束，故障也几乎无关紧要，运行期间发生一次故障的概率只有 0.07%；它的主要风险是 MFU，而运行的最初几分钟就能测出它。1B 运行需要 5.6 天，花掉 USD 3,360 中的 USD 2,678。这里预算是硬约束：在 30% 的 MFU 下，同样的 191,000 步要花 USD 3,568，超出预算，而预留只能兜住低至 31.9% 的 MFU。所以前一百步决定计划是维持不变，还是削减步数。运行期间发生故障的概率为 11%，这就是为什么它的检查点必须能精确恢复（模块 2），它的重启必须自动进行（模块 8）。

::: example 重新计算两份时间表
124M 模型在每块 H100 上每秒训练 $0.4\times989\times10^{12}/854{,}654{,}976\approx462{,}877$ 个词元，所以它的 19,073 步需要 0.75 小时，加上评估和暂停为 46 分钟：6.1 GPU 小时，USD 15，连同预留为 USD 19。它的两项评估分别花费训练的 $2^{20}/(3\times250\times524{,}288)=0.267\%$ 和 $4\times10{,}042\times256/(3\times1{,}000\times524{,}288)=0.654\%$。它的完整检查点为 1.48 GB，写入需要 0.74 s，所以 Young 间隔为 $\sqrt{2\times0.74\times47.7\times86{,}400}$ s，即 41 分钟；以分钟计时，运行期间发生故障的概率为 $1-e^{-45.7/68{,}688}$，即 0.07%。三个完整检查点和 19 个 bf16 检查点共占 9.1 GB。1B 模型的一步需要 2.498 s；训练需要 132.52 小时，评估 1.01 小时（0.133% 和 0.636%），暂停 0.353 小时：共 133.89 小时，即 5.6 天，1,071.1 GPU 小时，USD 2,678，剩下预算的 20.3%。在 30% 的 MFU 下，它要花 USD 3,568；恰好花完全部预算的 MFU 是 31.9%。Young 间隔为 2.02 小时，即 2,915 步。在 133.89 小时内发生故障的概率为 11%。三个完整检查点和 38 个只含权重的检查点共占 120.1 GB。
```check
M_ = Rational(477, 10)*86400
def schedule_(f0_, steps0_, batch0_, evals0_, saves0_, mfu0_=Rational(4, 10)):
    r0_ = 8*mfu0_*989*10**12/f0_
    train0_ = steps0_*batch0_/r0_
    eval0_ = sum(steps0_//e0_*t0_ for e0_, t0_ in evals0_)/(3*r0_)
    pause0_ = sum(steps0_//e0_*b0_ for e0_, b0_ in saves0_)/(2*10**9)
    return train0_, eval0_, pause0_
rounds(Rational(4, 10)*989*10**12/f1_, "462877")
tr1_, ev1_, pa1_ = schedule_(f1_, 19073, 524288, ((250, 2**20), (1000, 4*10042*256)), ((1000, 14*N1_),))
tot1_ = tr1_ + ev1_ + pa1_
rounds(tr1_/3600, "0.75")
rounds(tot1_/60, "46")
rounds(tot1_/60, "45.7")
rounds(tot1_*8/3600, "6.1")
rounds(tot1_*8/3600*Rational(5, 2), "15")
rounds(tot1_*8/3600*Rational(5, 2)/Rational(8, 10), "19")
rounds(Rational(2**20, 3*250*524288)*100, "0.267")
rounds(Rational(4*10042*256, 3*1000*524288)*100, "0.654")
rounds(Rational(12*N1_, 10**9), "1.48")
rounds(Rational(12*N1_, 2*10**9), "0.74")
rounds(sqrt(2*Rational(12*N1_, 2*10**9)*M_)/60, "41")
rounds(M_/60, "68688")
rounds((1 - exp(-tot1_/M_))*100, "0.07")
same(19073//1000, 19)
rounds(Rational(3*12*N1_ + 19*2*N1_, 10**9), "9.1")
rounds(step2_, "2.498")
tr2_, ev2_, pa2_ = schedule_(f2_, 191000, 2**20, ((1000, 2048*2048), (5000, 10**8)), ((1000, 12*N2_), (5000, 2*N2_)))
tot2_ = tr2_ + ev2_ + pa2_
rounds(tr2_/3600, "132.52")
rounds(ev2_/3600, "1.01")
rounds(pa2_/3600, "0.353")
rounds(tot2_/3600, "133.89")
rounds(tot2_/86400, "5.6")
rounds(tot2_*8/3600, "1071.1")
rounds(tot2_*8/3600*Rational(5, 2), "2678")
rounds((1 - tot2_*8/3600/1344)*100, "20.3")
rounds(Rational(2048*2048, 3*1000*2**20)*100, "0.133")
rounds(Rational(10**8, 3*5000*2**20)*100, "0.636")
holds(Rational(2**20, 3*250*524288) + Rational(4*10042*256, 3*1000*524288) < Rational(1, 100))
holds(Rational(2048*2048, 3*1000*2**20) + Rational(10**8, 3*5000*2**20) < Rational(1, 100))
rounds(sum(schedule_(f2_, 191000, 2**20, ((1000, 2048*2048), (5000, 10**8)), ((1000, 12*N2_), (5000, 2*N2_)), Rational(3, 10)))*8/3600*Rational(5, 2), "3568")
holds(sum(schedule_(f2_, 191000, 2**20, ((1000, 2048*2048), (5000, 10**8)), ((1000, 12*N2_), (5000, 2*N2_)), Rational(3, 10)))*8/3600*Rational(5, 2) > 3360)
rounds(Rational(4, 10)*(tr2_ + ev2_)/(1344*3600/8 - pa2_)*100, "31.9")
rounds(Rational(12*N2_, 10**9), "12.86")
delta2_ = Rational(12*N2_, 2*10**9)
rounds(delta2_, "6.43")
young2_ = sqrt(2*delta2_*M_)
rounds(young2_/3600, "2.02")
rounds(young2_/step2_, "2915")
rounds((1 - exp(-tot2_/M_))*100, "11")
same(191000//5000, 38)
rounds(Rational(3*12*N2_ + 38*2*N2_, 10**9), "120.1")
tau2_ = 1000*step2_
rounds(tau2_/60, "41.6")
rounds(tau2_/60, "42")
rounds(sqrt(2*delta2_/M_)*100, "0.18")
rounds((delta2_/tau2_ + tau2_/(2*M_))*100, "0.29")
```
:::

计划以一份**风险登记表**（risk register）收尾：可能出什么问题，问题正在发生的迹象，如何应对，以及由谁盯着。两份计划共用下面这几行。

| 风险 | 迹象 | 缓解措施 | 负责人 |
|---|---|---|---|
| MFU 低于计划 | 前 100 步低于 32% | 做性能剖析（模块 3）；削减步数 | 运行负责人 |
| 内存不足 | 最初几步的峰值超过 72 GB | $b$ 减半，$m$ 加倍；编译；激活检查点 | 运行负责人 |
| 损失尖峰 | 损失和梯度范数跳升，且不回落 | 回滚，跳过这些 batch（模块 10） | 运行负责人 |
| 节点或 GPU 故障 | NCCL 超时，日志中出现 GPU 错误 | 从最近的检查点自动重启（模块 8） | 基础设施 |
| 数据重复或用尽 | 数据加载器超出计划的轮数 | 启动前清点词元数 | 数据 |
| 基准受到污染 | 某项分数跳升，而损失无法解释 | 去污染检查（模块 11） | 评估 |
| 存储已满 | 剩余空间不足三个检查点 | 只保留最近三个的策略，告警 | 基础设施 |

前两行就是计划要先启动一次短运行、再启动长运行的原因。随后计划就变成运行的配置；对 1B 模型，用本项目的类写出来是：

```python norun
# The 1B plan in the project's configuration classes, with Module 4's muP, launched on one node with
#   torchrun --standalone --nproc_per_node=8 <training script>
model = GPTConfig(vocab=50304, context=2048, width=2048, layers=22, heads=32, kv_heads=4, hidden=5632,
                  mup_base_width=512)                    # 1,071,998,976 parameters; rates tuned at width 512
proxy = replace(model, width=512, heads=8, kv_heads=1, hidden=1408)   # the sweep's model (Exercise 4.1): 8 heads of 64, 1 KV head
train = TrainConfig(steps=191_000,     # 200 billion tokens
                    batch_size=128,    # b x W: 16 sequences per GPU x 8 GPUs in each micro-batch
                    accum=4,           # m = 4: B = 512 sequences, 1,048,576 tokens per step
                    lr=PEAK_LR,        # the proxy sweep's best; muP gives each hidden matrix PEAK_LR / 4
                    schedule="wsd", warmup=2000, decay_frac=0.2,
                    bf16=False)        # FSDP2's bf16 parameters compute in bf16; autocast would add nothing
# layout: fully_shard on every block and on the model, bf16 parameters (Module 6's fsdp_1b.py), torch.compile
# uncompiled, as fsdp_1b.py runs: batch_size=64, accum=8 (b = 8, m = 8), since eager code keeps 1.67 times the estimate
# the step on GPUs: Module 3's fast_step, with Module 4's group["lr"] = learning_rate(step, tc) * group["lr_mult"]
# held-out loss and a full checkpoint (keep 3) every 1,000 steps; benchmarks and bf16 weights every 5,000
```

## 本站相关内容 {#elsewhere}

[基础模型与预训练，模块 10](../llm/module_10_ZH.html#chinchilla) 推导计算最优的分配，并[计算过度训练的代价](../llm/module_10_ZH.html#beyond)；[模块 12](../llm/module_12_ZH.html#memory) 统计每个参数的 16 字节，并算出[账单](../llm/module_12_ZH.html#bill)；[模块 20](../llm/module_20_ZH.html#operations) 根据 Llama 3 的故障设定检查点间隔。[AI 系列模块 8](../ai/module_08_ZH.html#s1) 从预算出发规划一个 95 亿参数的案例研究，[统计它的内存](../ai/module_08_ZH.html#s8)，[对它分片](../ai/module_08_ZH.html#s9)，[选择它的并行布局](../ai/module_08_ZH.html#s10)，并构建[一个预算与内存计算器](../ai/module_08_ZH.html#lab4)；它的[小规模运行](../ai/module_08_ZH.html#s13)是 124M 计划在单块 GPU 上的近亲。[AI 系统，模块 8](../ai-systems/module_08_ZH.html#layouts) 预测一个 130 亿参数模型五种布局的步时间，[它的模块 7](../ai-systems/module_07_ZH.html#links) 给出各种链路的带宽。在本系列中，模块 3 测量 MFU，模块 5 到 7 构建这些布局，模块 8 启动并重启作业，模块 10 到 12 运行、评估并发布这些计划所描述的内容。

## 练习 {#exercises}

:::: exercise 在 A100 上的 124M 计划 {#ex-9-1} ★
按 llm.c 引用的整个节点每小时 USD 14 和 40% 的 MFU，在八块 A100 80GB GPU 上规划 124M 运行：每块 GPU 每秒的词元数、训练的小时数和费用。llm.c 的脚本预计它的 GPT-2 small 每步约 300 ms，按同样的统计方法，这个模型每词元的 FLOPs 与本系列的 124M 模型相同，都是 854,654,976（模块 3）。这意味着多少 MFU？按这个速度，19,073 步需要多长时间、花多少钱？
::: solution
在 312 TFLOP/s 的 40% 下，一块 GPU 每秒训练 $0.4\times312\times10^{12}/854{,}654{,}976\approx146{,}024$ 个词元，整个节点为 1,168,191 个。9,999,745,024 个词元需要 8,560 s，即 2.38 小时：19.0 GPU 小时，按每 GPU 小时 USD 1.75 计为 USD 33.3。llm.c 每步 524,288 个词元用 300 ms，即每块 GPU 每秒 218,453 个词元，而 $218{,}453\times854{,}654{,}976\approx1.87\times10^{14}$ FLOP/s，是 A100 峰值的 59.8%，与模块 3 的数字相同。按这个速度，19,073 步需要 95.4 分钟，花费 USD 22.3，接近脚本为它的 18,865 步预计的 USD 20。H100 计划的训练需要 45 分钟、USD 15：H100 的峰值是 A100 的 3.17 倍，超过两者假定价格之比 1.43，所以在相同的 MFU 下，H100 是这次运行更便宜的 GPU。
```check
same(Rational(14, 8), Rational(7, 4))
rA_ = Rational(4, 10)*312*10**12/f1_
rounds(rA_, "146024")
rounds(8*rA_, "1168191")
tA_ = Rational(9999745024)/(8*rA_)
rounds(tA_, "8560")
rounds(tA_/3600, "2.38")
rounds(tA_*8/3600, "19.0")
rounds(tA_/3600*14, "33.3")
rL_ = Rational(524288, 8)/Rational(3, 10)
rounds(rL_, "218453")
rounds(rL_*f1_/10**14, "1.87")
rounds(rL_*f1_/(312*10**12)*100, "59.8")
rounds(rL_*f1_/(312*10**12)*100, "60")
rounds(19073*Rational(3, 10)/60, "95.4")
rounds(19073*Rational(3, 10)/3600*14, "22.3")
rounds(18865*Rational(3, 10)/60, "94.3")
rounds(tr1_/60, "45")
rounds(tr1_*8/3600*Rational(5, 2), "15")
rounds(Rational(989, 312), "3.17")
rounds(Rational(5, 2)/Rational(7, 4), "1.43")
```
:::
::::

:::: exercise 计算最优的替代方案 {#ex-9-2} ★★
一个节点一周的计算量所对应的计算最优模型有 32.8 亿个参数。取一个与之相近的形状：$L=32$，$d=3{,}072$，$h=24$，$h_{kv}=8$，$d_{\rm ff}=8{,}192$，词表和上下文与 1B 计划相同，得到 3,375,959,040 个参数，每词元 22,670,475,264 FLOPs。在同一个节点上，它的状态在数据并行、ZeRO-1（与两份计划一样按 PyTorch 的统计方法）和 FSDP 下每块 GPU 各占多少内存？在 72 GB 之内，每种布局允许的最大微批量是多少？为 $B=512$ 选择布局、$b$ 和 $m$。1B 计划的训练计算量 $1.51\times10^{21}$ FLOPs 能为这个模型换来多少词元？
::: solution
状态在数据并行下每块 GPU 占 54.0 GB，在 ZeRO-1 下占 $9\times3.376=30.4$ GB，在 FSDP 下占 6.75 GB。键和值的宽度为 $3{,}072/24\times8=1{,}024$，所以 $a=12\times3{,}072+4\times1{,}024+6\times8{,}192=90{,}112$ 字节，一个序列保存 $90{,}112\times2{,}048\times32$ 字节，即 5.906 GB，再加 0.412 GB 的 logits：共 6.318 GB。最大的微批量分别为 2、6 和 10。FSDP 取 $b=8$ 需要 57.3 GB，激活值比估计高 20% 时为 66.7。ZeRO-1 只能取 $b=4$，因为 $b\,m=512/8=64$，需要 55.7 GB，微批量的个数是 1B 计划的四倍。所以选 FSDP，$b=8$，$m=512/(8\times8)=8$。若每次都重新分片全部参数并保持相同精度，每步的 FSDP 通信量与 $mN$ 成正比。微批量个数翻倍使每个参数的通信量翻倍。再计入参数量的增长，每步总通信量约为 1B 计划的 $2\times3.376/1.072\approx6.3$ 倍。1B 计划的 $7{,}538{,}737{,}152\times200{,}278{,}016{,}000\approx1.51\times10^{21}$ FLOPs 能为这个模型换来 666 亿个词元，即 63,514 步、每步 1,048,576 个词元，平均每个参数 19.7 个词元，接近每个参数 20 个词元的经验值。在相同的训练 FLOPs 预算下，这个模型也能放进该节点。若只统计与参数量成正比的计算，每生成一个词元所需的计算量约为 1B 模型的 3.1 倍。实际成本还取决于上下文长度和硬件利用率。
```check
NB_, fB_ = 3375959040, 22670475264
kvB_ = 3072//24*8
same(kvB_, 1024)
blkB_ = 2*3072**2 + 2*3072*kvB_ + 3*3072*8192
same(32*(blkB_ + 2*3072) + 50304*3072 + 3072, NB_)
same(6*(32*blkB_ + 50304*3072) + 12*32*3072*2048, fB_)
rounds(Rational(16*NB_, 10**9), "54.0")
rounds(9*Rational(NB_, 10**9), "30.4")
rounds(Rational(2*NB_, 10**9), "6.75")
aB_ = 12*3072 + 4*kvB_ + 6*8192
same(aB_, 90112)
actB_ = aB_*2048*32
rounds(Rational(actB_, 10**9), "5.906")
seqB_ = actB_ + log2_
rounds(Rational(seqB_, 10**9), "6.318")
same([floor((72*10**9 - s0_*NB_)/Rational(seqB_)) for s0_ in (16, 9, 2)], [2, 6, 10])
rounds(Rational(2*NB_ + 8*seqB_, 10**9), "57.3")
rounds((2*NB_ + 8*(Rational(12, 10)*actB_ + log2_))/10**9, "66.7")
rounds((9*NB_ + 4*seqB_)/10**9, "55.7")
same(Rational(512, 8*4), 16)
same(Rational(512, 8*8), 8)
rounds(Float(f2_*D2_)/10**21, "1.51")
DB_ = f2_*D2_/Rational(fB_)
rounds(DB_/10**9, "66.6")
rounds(DB_/2**20, "63514")
rounds(DB_/NB_, "19.7")
rounds(Rational(NB_, N2_), "3.1")
rounds(Rational(8*NB_, 4*N2_), "6.3")
```
:::
::::

:::: exercise 竞价还是按需？ {#ex-9-3} ★★★
竞价实例更便宜，但供应商可以把它们收回。在一个竞价节点上运行 1B 计划，价格是按需（on-demand）价格的 $\rho$ 倍，平均每 $M$ 秒被抢占一次；每次抢占除了丢失的工作，还要花 $R$ 秒重启，而每次保存完整检查点让运行暂停 $\delta$。采用 Young 的一阶近似。假设抢占时刻在训练间隔内均匀分布，保存和计费的重启过程不会被打断，有效训练时间占比为正。比较时忽略按需节点的时间损失。(a) 证明按 Young 间隔保存时，损失的时间占总耗时的比例为 $\sqrt{2\delta/M}+R/M$，因此一小时有效训练的花费是按需一小时的 $\rho/(1-\sqrt{2\delta/M}-R/M)$。(b) 取 $\rho=\tfrac12$，$R=600$ s，$\delta=6.43$ s，求 $M$ 低于多少时竞价实例反而更贵。(c) 在 $M=6$ 小时时，Young 间隔是多少，损失的比例是多少，与按需相比训练的花费如何？
::: solution
(a) 每单位时间内，每隔 $\tau$ 保存一次的代价为 $\delta/\tau$，而一次故障平均丢失半个间隔，即 $\tau/(2M)$（[基础模型与预训练，模块 20](../llm/module_20_ZH.html#operations)）。两者之和在 $\tau^*=\sqrt{2\delta M}$ 处最小，此时两项都等于 $\sqrt{\delta/(2M)}$，合计代价为 $\sqrt{2\delta/M}$；每次重启在每个 $M$ 中再加上 $R$。如果总耗时中有比例为 $\ell=\sqrt{2\delta/M}+R/M$ 的部分被损失掉，一小时有效训练就需要 $1/(1-\ell)$ 个付费小时，每小时的价格是按需价格的 $\rho$ 倍。(b) 当 $\rho/(1-\ell)>1$，即 $\ell>1-\rho$ 时，竞价实例更贵。令 $u=1/\sqrt M$，边界为 $Ru^2+\sqrt{2\delta}\,u-(1-\rho)=0$，所以
$$
\begin{aligned}
u&=\frac{\sqrt{2\delta+4R(1-\rho)}-\sqrt{2\delta}}{2R}\\
&\approx0.02603,
\end{aligned}
$$
$M=1/u^2\approx1{,}475$ s，即 24.6 分钟。按这一模型，平均抢占间隔长于这个数值时，半价的竞价实例更划算。抢占频繁时，一阶近似的可靠性下降，因而这个阈值只能作为参考。(c) 在 $M=21{,}600$ s 时，$\tau^*=\sqrt{2\times6.43\times21{,}600}\approx527$ s，即 8.8 分钟或 211 步。检查点和丢失的工作占 2.44%，重启占 2.78%：合计 5.22%。一小时训练的花费是按需一小时的 $0.5/0.9478=0.528$，便宜 47%，而运行时间长 5.5%。在 $M=47.7$ 天时，用同一模型估算的按需节点时间损失为 0.19%，不足以改变本例的选择。在平均抢占间隔为 6 小时的例子中，重启的代价超过了保存和丢失工作的代价之和。预算还要考虑竞价实例完全不可用的情况。
```check
d0_, R0_, rho0_ = Rational(643, 100), 600, Rational(1, 2)
tau0_, M0_ = symbols("tau0_ M0_", positive=True)
loss0_ = d0_/tau0_ + tau0_/(2*M0_)
same(solve(diff(loss0_, tau0_), tau0_), [sqrt(2*d0_*M0_)])
same(simplify(loss0_.subs(tau0_, sqrt(2*d0_*M0_)) - sqrt(2*d0_/M0_)), 0)
same(simplify((d0_/tau0_).subs(tau0_, sqrt(2*d0_*M0_)) - sqrt(d0_/(2*M0_))), 0)
u0_ = (sqrt(2*d0_ + 4*R0_*(1 - rho0_)) - sqrt(2*d0_))/(2*R0_)
same(simplify(R0_*u0_**2 + sqrt(2*d0_)*u0_ - (1 - rho0_)), 0)
rounds(u0_, "0.02603")
rounds(1/u0_**2, "1475")
rounds(1/u0_**2/60, "24.6")
Mb_ = 1/u0_**2
same(simplify(sqrt(2*d0_/Mb_) + R0_/Mb_ - (1 - rho0_)), 0)
Ms_ = 6*3600
same(Ms_, 21600)
rounds(sqrt(2*d0_*Ms_), "527")
rounds(sqrt(2*d0_*Ms_)/60, "8.8")
rounds(sqrt(2*d0_*Ms_)/step2_, "211")
ls_ = sqrt(2*d0_/Ms_) + Rational(R0_, Ms_)
rounds(sqrt(2*d0_/Ms_)*100, "2.44")
rounds(Rational(R0_, Ms_)*100, "2.78")
rounds(ls_*100, "5.22")
rounds(1 - ls_, "0.9478")
rounds(rho0_/(1 - ls_), "0.528")
rounds((1 - rho0_/(1 - ls_))*100, "47")
rounds((1/(1 - ls_) - 1)*100, "5.5")
rounds((sqrt(2*d0_/M_) + R0_/M_)*100, "0.19")
```
:::
::::

## 自测 {#quiz}

```quiz
? 数据并行在每块 GPU 66.6 GB 的用量下就能容纳 1B 计划。为什么计划使用 FSDP？
- [x] 它留有余量：如果激活值比估计高 20%，数据并行将需要 75.1 GB，超过 72 GB 的上限
- [ ] FSDP 传输的数据比数据并行少
- [ ] 数据并行无法训练超过 10 亿个参数的模型
> FSDP 需要 51.6 GB，激活值比估计高 20% 时为 60.1 GB。按 NVLink 带宽估算，在不考虑通信与计算重叠的情况下，全部通信耗时占一步的 2.7%。

? 为什么张量并行通常放在同一个节点内？
- [ ] 它无法跨节点运行
- [x] 频繁的激活值 all-reduce 位于关键路径上，节点内的高速互连有助于缩短等待时间
- [ ] 它对优化器状态分片，而优化器状态必须留在本地
> 对 1B 模型采用 4 路张量并行时，一个微批量的 all-reduce 在 NVLink 上需要 39.4 ms，跨网络需要 354 ms，而纯计算需要 156.1 ms。

? 1B 计划为什么把检查点保存间隔设得比 Young 间隔更短？
- [ ] Young 间隔，对一个节点来说它只有几分钟
- [x] 限制因损失尖峰或故障而回滚时损失的训练进度
- [ ] 仅由存储的写入带宽决定
> 故障间隔为 47.7 天时，1B 计划的 Young 间隔为 2.02 小时；每 1,000 步（42 分钟）保存一次，代价是运行的 0.29%，而不是 0.18%。
```
