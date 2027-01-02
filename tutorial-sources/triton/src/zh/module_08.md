---
title: FlashAttention：反向传播与变体
part: 2
minutes: 95
needs: 本系列模块 3、5 和 7；[AI 系统，模块 5](../ai-systems/module_05_ZH.html)，以及[基础模型与预训练，模块 17](../llm/module_17_ZH.html) 和 [19](../llm/module_19_ZH.html)，会有帮助
lead: 推导注意力梯度，在不保存 T × T 概率矩阵的情况下计算反向传播。比较原子更新和额外遍历两种方案，再为 kernel 加上文档边界、滑动窗口和旋转位置编码。
goals:
  - 推导 dV、dP、dS、dQ 和 dK，用 D = rowsum(dO ∘ O) 构成 dS，而不必对键再遍历一遍，并说明为什么反向传播重新计算分数而不保存 P：对 124M 模型，P 每个词元每层要占 24,576 字节，而 log-sum-exp 只占 48 字节
  - 比较两种反向传播方案，一种用遍历键块的 dK/dV kernel 和一遍 dQ，另一种在同一个主 kernel 内使用原子加法，并计算各自的代价；在只计有效对且缓存命中分块重复读取的 H100 理想屋顶线模型中，124M 模型一层的注意力反向需要 395 µs，而前向需要 121 µs
  - 给 kernel 加上文档掩码、滑动窗口和 RoPE，把每一项与稠密掩码或先施加 RoPE 的结果对照检验，并在编译后的代码中读出融合的代价：在头宽度为 128 的一组 A100 dK/dV 编译配置中，融合 RoPE 使每线程栈大小从 64 字节增至 1,016 字节，内层循环中也出现了本地内存访问
---

模块 7 的前向传播除了输入，还保留了两样东西：输出 $O$，以及每个查询一个数，即 log-sum-exp $L$。训练需要更多。给定 $dO$，即损失对输出的梯度，反向传播必须返回对 $Q$、$K$ 和 $V$ 的梯度，而且必须在没有 $T\times T$ 概率的情况下求出它们，前向传播正是小心地从不写出这些概率。训练时，注意力运算的耗时可能主要来自反向传播。按 FlashAttention-2 的计数，它的矩阵运算量是前向传播的两倍半，而且更难做快：[Dao（2023）](https://arxiv.org/pdf/2307.08691#page=2)发现，第一版 FlashAttention 的前向传播能达到 A100 峰值的 30–50%，反向传播只有 25–35%。本课推导梯度，以及让它们能逐块流式计算的恒等式，用或不用原子加法（atomic add）在程序（program）之间分配工作，统计浮点运算次数（FLOPs）和字节数，并读出编译器把它变成了什么。然后加上训练中常见的三个选项：针对打包进一行的多篇文档的掩码、滑动窗口，以及在 kernel 内部施加、而不是在单独一遍内存遍历中施加的 RoPE。本页检验的运行把每个梯度与 PyTorch 的 autograd 比较，涵盖 fp32 和 fp16、因果与非因果、分组查询注意力（grouped-query attention），以及不是块大小倍数的长度；把每种掩码与稠密掩码对照检验；并为 A100 和 H100 编译这些 kernel。

## 重计算而不存储 {#recompute}

取一个头。记 $\tau=1/\sqrt{d_h}$，前向传播计算了
$$
S=\tau QK^\top,\qquad O=PV,
$$
其中 $P=\mathrm{softmax}(S)$ 沿每一行计算，并为每个查询 $i$ 保留了 $L_i=\log\sum_j e^{S_{ij}}$。这一个数就能从分数重建任何概率，$P_{ij}=e^{S_{ij}-L_i}$，既不需要运行最大值，也不需要重新缩放。第一版 FlashAttention 分别保存最大值和指数之和；FlashAttention-2 只保存“逐行的 logsumexp $L$”（Dao，2023，第 3.1.2 节）。有掩码时，把不可见位置的分数视为 $-\infty$，对应概率为零。假设每个查询至少有一个可见且有限的分数，不使用 dropout。

另一种做法是保存 $P$，用 PyTorch 逐步写出的注意力就是这样做的。它每个头有 $T^2$ 个条目，既占内存（随上下文长度的平方增长），又耗字节：前向传播要写出 $P$，反向传播再读回来，两个方向各对一个 $T\times T$ 矩阵遍历一遍。每次重建概率，每个分块都要多做一次 $QK^\top$ 矩阵乘法和相应的指数运算。本课的两个反向主 kernel 各重建一次。第二个例题针对 124M 模型计算两边的代价，这笔交换是一边倒的。

梯度由链式法则逐个乘积地得出，FlashAttention-2 的第 2.2 节就是这样列出它们的。由 $O=PV$ 得
$$
dV=P^\top dO,\qquad dP=dO\,V^\top .
$$
$P$ 的每一行是 $S$ 的一行的 softmax，其导数为 $\partial P_{ij}/\partial S_{ik}=P_{ij}(\delta_{jk}-P_{ik})$，所以
$$
dS_{ij}=P_{ij}\,(dP_{ij}-D_i),
$$
其中
$$
D_i=\textstyle\sum_j P_{ij}\,dP_{ij}.
$$
最后，由 $S=\tau QK^\top$ 得
$$
dQ=\tau\,dS\,K,\qquad dK=\tau\,dS^\top Q .
$$
$dS$ 的每一行之和为零，因为给一行分数加上一个常数不改变它的概率；第一个例题用这个性质做检验。

这里的一切都能逐个分块地进行，只有 $D_i$ 例外。它是对整行的求和，而第一个分块的 $dS$ 就需要它。照写出的样子计算，它需要先得到这一行的每个分块：一遍遍历键把它加起来，第二遍再使用它；或者一次保存整行，而分块的目的正是避免这样做。[第一篇 FlashAttention 论文的附录 B](https://arxiv.org/pdf/2205.14135) 消去了这一遍。由于 $dP_{ij}=dO_i\cdot v_j$，
$$
\begin{aligned}
D_i&=\textstyle\sum_j P_{ij}\,(dO_i\cdot v_j)\\
&=dO_i\cdot\textstyle\sum_j P_{ij}\,v_j=dO_i\cdot o_i ,
\end{aligned}
$$
即两个各含 $d_h$ 个数的向量的点积。与 [Triton 教程 06](https://triton-lang.org/main/getting-started/tutorials/06-fused-attention.html) 的 `_attn_bwd_preprocess` 一样，一个小 kernel 从 $O$ 和 $dO$ 一次算出 $D$，此后的主循环不再读取 $O$。代码中 $D$ 叫作 `delta`，因为 `D` 表示头宽度。[FlashAttention-2 的算法 2](https://arxiv.org/pdf/2307.08691#page=7) 第 4 行把 $D$ 的空间写成 $\mathbb{R}^d$，但逐行求和每个查询只得到一个数，应为 $\mathbb{R}^N$。有限精度下，保存的输出已经舍入，等式两边的计算结果未必逐位相同。

```python norun
@triton.jit
def flash_bwd_preprocess_kernel(o_ptr, do_ptr, delta_ptr, T, D: tl.constexpr, BM: tl.constexpr, ACC: tl.constexpr):
    # D_i = rowsum(dO * O): the term dS = P * (dP - D) needs, as in tutorial 06's _attn_bwd_preprocess.
    offs_m = tl.program_id(0) * BM + tl.arange(0, BM)
    bh = tl.program_id(1).to(tl.int64)
    offs_d = tl.arange(0, D)
    ptrs = bh * T * D + offs_m[:, None] * D + offs_d[None, :]
    o = tl.load(o_ptr + ptrs, mask=offs_m[:, None] < T, other=0.0).to(ACC)
    do = tl.load(do_ptr + ptrs, mask=offs_m[:, None] < T, other=0.0).to(ACC)
    tl.store(delta_ptr + bh * T + offs_m, tl.sum(o * do, axis=1), mask=offs_m < T)
```

::: example 手算一行
一个查询以概率 $p=(0.5,0.3,0.2)$ 关注三个键，它们的值为 $v_1=(1,0)$、$v_2=(0,1)$ 和 $v_3=(1,1)$，所以它的输出是 $o=0.5v_1+0.3v_2+0.2v_3=(0.7,0.5)$。到达输出的梯度是 $dO=(1,3)$，所以 $dP_j=dO\cdot v_j$ 给出 $(1,3,4)$。于是 $D=0.5\cdot1+0.3\cdot3+0.2\cdot4=2.2$，而 $dO\cdot o=0.7+1.5=2.2$：同一个数，来自两个各含两个条目的向量，用不着这一行。这一行的分数梯度是 $dS_j=p_j(dP_j-D)$：$(-0.6,0.24,0.36)$，其和为零。把键分成块 $\{1,2\}$ 和 $\{3\}$，第一个块的 $dS$ 就通过 $D$ 依赖于键 3：没有这个恒等式，程序就必须先看到这一行的最后一个块，才能完成第一个块。
```check
p_ = [Rational(1, 2), Rational(3, 10), Rational(1, 5)]
vs_ = [Matrix([1, 0]), Matrix([0, 1]), Matrix([1, 1])]
o_ = sum((pj_*vj_ for pj_, vj_ in zip(p_, vs_)), zeros(2, 1))
same(o_, Matrix([Rational(7, 10), Rational(1, 2)]))
dO_ = Matrix([1, 3])
dP_ = [dO_.dot(vj_) for vj_ in vs_]
same(dP_, [1, 3, 4])
D_ = sum(pj_*dpj_ for pj_, dpj_ in zip(p_, dP_))
same(D_, Rational(11, 5))
same(dO_.dot(o_), Rational(11, 5))
dS_ = [pj_*(dpj_ - D_) for pj_, dpj_ in zip(p_, dP_)]
same(dS_, [Rational(-3, 5), Rational(6, 25), Rational(9, 25)])
same(sum(dS_), 0)
```
:::

::: example 保存 P 的代价
124M 模型有 $h=12$ 个头，上下文长度 $T=1{,}024$。以 bf16 保存时，$P$ 每个词元每层占 $2hT=24{,}576$ 字节；log-sum-exp 占 $4h=48$ 字节，只有前者的 $T/2=512$ 分之一。按预训练实战的简化规划模型估算，这个模型的一个块为每个词元每层保留 24,576 字节，一个 1,024 个词元的序列经过 12 层共 0.302 GB（[它的模块 9](../pretrain/module_09_ZH.html#memory-layout)）：额外保存 $P$ 会让这一估算值翻倍。在 $T=8{,}192$ 时，同样的头需要 $12\times12\times8{,}192^2\times2$ 字节，每个序列 19.3 GB。搬运的字节更糟。预训练实战为每块 H100 计划的规模是 64 个序列的微批量，对这样一个微批量的一层，$P$ 为 $64\times12\times1{,}024^2\times2$ 字节，恰好 1.5 GiB；在前向传播中写出它、再读回来，以 3.35 TB/s 计需 961.6 µs，是本课整个反向传播在屋顶线（roofline）上所需的 395.3 µs 的 2.4 倍（第二节）。只统计因果掩码允许的对，一次分数重算的矩阵乘法需要 51.6 GFLOP，以 989 TFLOP/s 计理想耗时 52.2 µs，尚未计入 softmax。下文两遍方案要做两次这个乘法。另一个实验在 A100 上测试 GPT-2 medium，序列长度 1,024，16 个宽度为 64 的头，批量为 64。[Dao 等人的图 2](https://arxiv.org/pdf/2205.14135#page=6) 报告，FlashAttention 前向加反向的 HBM 流量为 4.4 GB，耗时 7.3 ms，基线则为 40.3 GB 和 41.7 ms。图中标注的 75.2 与 66.6 GFLOP（多 13%）不能直接与这里整批矩阵运算的计数比较。按本课约定，光是按图中尺寸做一次稠密分数矩阵乘法就需 137.4 GFLOP。
```check
h_, T_ = 12, 1024
same(2*h_*T_, 24576)
same(4*h_, 48)
same(Rational(2*h_*T_, 4*h_), 512)
same(Rational(T_, 2), 512)
rounds(12*1024*24576/Float(10)**9, "0.302")
rounds(12*12*8192**2*2/Float(10)**9, "19.3")
Pb_ = 64*12*1024**2*2
same(Rational(Pb_, 2**30), Rational(3, 2))
bw_ = Rational(335, 100)*10**12
rounds(2*Pb_/bw_*10**6, "961.6")
rounds((2*Pb_/bw_)/(Rational(13*100663296 + 5*3145728, 1)/bw_), "2.4")
rounds(4*64*12*524800*64/2/Float(10)**9, "51.6")
rounds(4*64*12*524800*64/2/(989*Float(10)**12)*10**6, "52.2")
rounds((Rational(752, 10)/Rational(666, 10) - 1)*100, "13")
rounds(Rational(403, 44), "9")
holds(Rational(73, 10) < Rational(417, 10))
rounds(2*64*16*1024**2*64/Float(10)**9, "137.4")
```
:::

## 分配工作 {#split}

FlashAttention-2 的算法 2 交换了内外循环。程序 $j$ 负责一个键块，加载 $K_j$ 和 $V_j$，然后遍历相关的查询块。它用 $Q_i$ 和 $K_j$ 重算分数，借助 $L_i$ 重建概率，在程序内累加 $dV_j$ 和 $dK_j$。`flash_bwd_dkdv_kernel` 处理转置后的分块，即键 × 查询，因此两个梯度都是每个键一行。下面节选内层循环的计算。

```python norun
s_t = tl.dot(k, tl.trans(q)).to(ACC) * qk_scale              # scores transposed: (BN keys, BM queries)
p_t = tl.exp2(s_t - lse[None, :] * 1.4426950408889634)        # P from the saved log-sum-exp, rebuilt
p_t = tl.where(valid, p_t, 0.0)                               # the masks, as in the forward pass
dv += tl.dot(p_t.to(DOT), do).to(ACC)                         # dV = P^T dO
dp_t = tl.dot(v, tl.trans(do)).to(ACC)                        # dP = dO V^T, transposed
ds_t = p_t * (dp_t - delta[None, :])                          # dS = P (dP - D)
dk += tl.dot(ds_t.to(DOT), q).to(ACC)                         # dK = dS^T Q, times the scale at the end
```

$dK_j$ 和 $dV_j$ 属于这个键块，所以没有其他程序会碰它们。问题在于 $dQ_i=\tau\sum_j dS_{ij}K_j$：多个键块都可能对它有贡献，而且来自不同的程序。把这些贡献加起来有两种办法。FlashAttention-2 用原子加法把每个程序的贡献累加到 $dQ$ 中。[FlashAttention-3](https://arxiv.org/pdf/2407.08608#page=18) 为此专门安排一个线程束，并使用信号量。只计矩阵乘法，每个分块对共五个乘积，即 $S$、$dV$、$dP$、$dQ$ 和 $dK$。另一种办法是第二遍：每个查询块一个程序，为它那一行分块重新计算 $S$、$P$ 和 $dP$，并把 $dQ_i$ 保存在寄存器中，就像前向传播保存 $O_i$ 那样。没有两个程序写同一块内存，但 $S$ 和 $dP$ 要算两次：七个乘积而不是五个。预处理后，Triton 的教程 06 在一次主 kernel 启动中完成这些：每个程序先在大小为 32 的查询块上为一个含 128 个键的块累加 $dK$ 和 $dV$，再在大小为 32 的键块上为一个含 128 个查询的块累加 $dQ$（在 v3.9.0 中，它的 `BLOCK_M1` 和 `BLOCK_N1` 为 32 和 128，`BLOCK_M2` 和 `BLOCK_N2` 为 128 和 32，在需要掩码的区域会进一步细分）。PyTorch 2.16 的 FlexAttention 模板也在一次启动中算出全部三个梯度，但每个程序只做一件事：编号排在键块之后的程序计算 $dQ$，其余程序计算 $dK$ 和 $dV$（[`flex_backwards.py.jinja`](https://github.com/pytorch/pytorch/blob/main/torch/_inductor/kernel/flex/templates/flex_backwards.py.jinja)）。本系列的库使用两个 kernel，`flash_bwd_dkdv_kernel` 和 `flash_bwd_dq_kernel`，它们更容易阅读，也更容易逐个编译。教程的反向传播还假定 fp16、长度是 128 的倍数、键值头与查询头一样多；库中的 kernel 能为任意长度加掩码，通过 `DOT` 接受 bf16，并能处理分组查询注意力。

对固定的二进制和启动配置，第二遍遍历能固定累加顺序。对同一地址的原子更新可能按不同顺序到达，使 $dQ$ 的末几位发生变化，原理同模块 5。动手计算把八个稠密部分乘积按两种顺序相加。这里用的是未加掩码的模拟分数梯度，略去最后的缩放。62% 的分量不同，但最大绝对差仅为 $2.4\times10^{-7}$。这些顺序是模拟的。解释器串行执行各个程序，无法告诉我们实际在 GPU 上重复运行是否会产生差异。也可通过规定写入顺序来提高可复现性。PyTorch 2.16 的 [FlexAttention](https://github.com/pytorch/pytorch/blob/main/torch/nn/attention/flex_attention.py) 可通过 `create_block_mask` 中的 `compute_dq_write_order`，为确定性的块稀疏 FLASH 反向传播准备写入顺序元数据。额外遍历使矩阵乘法从五次增至七次，也会改变内存流量。练习 8.2 将额外算术的影响与原子操作的代价分开分析。

分组查询注意力又加了一重求和。每个键值头服务于 `group` 个查询头，所以它的 $dK$ 和 $dV$ 要把所有这些查询头的贡献加起来（Dao，2023）。库中的 dK/dV 程序遍历它所在组的各个查询头，`for g in range(group)`，把它们全都累加在同一组寄存器中，所以这个求和不需要原子操作；FlexAttention 的模板也是这样做的，让 `off_g` 遍历 `GQA_SHARED_HEADS` 个查询头。代价是并行度。dK/dV 的启动少了 `group` 倍的程序，每个程序做 `group` 倍的工作。对 Llama 3 8B 而言，32 个查询头共享 8 个宽 128 的键值头（[基础模型与预训练，模块 17](../llm/module_17_ZH.html#mlp-attention)），一个 1,024 个词元的序列按 128 个键分块，只给出 64 个程序，少于 H100 的 132 个 SM；批量至少要有 3 个序列，程序数才够覆盖所有 SM。每个查询头一个程序、用原子加法加进 $dK$ 和 $dV$，能给出四倍的程序，但累加顺序又无法保证。

每一遍的工作量由它的乘积决定。前向传播每个分块对做两个乘积，库中的反向传播做七个，dK/dV kernel 中四个，dQ kernel 中三个：若查询与键的配对集合相同，矩阵运算的 FLOP 数是前向传播的 3.5 倍。FlashAttention-2 计为五个，并在基准测试中把前向的浮点运算次数乘以 2.5；[预训练实战，模块 3](../pretrain/module_03_ZH.html#measure) 把它与其他常用的计数方法放在一起比较。动手计算统计 kernel 源代码中的 `tl.dot` 调用，并从为 A100 编译的指令中读出同样的 2、4 和 3。字节数按模块 7 统计必需流量的方式计算，即每个 kernel 把自己的输入读一次：这是最好的情况，此时程序重复读取的块由 L2 缓存提供（[AI 系统，模块 5](../ai-systems/module_05_ZH.html#flash)）。预处理读 $O$ 和 $dO$，写 $D$；dK/dV kernel 读 $Q$、$dO$、$K$、$V$、$L$ 和 $D$，写 $dK$ 和 $dV$；dQ kernel 读 $Q$、$dO$、$K$、$V$、$L$ 和 $D$，写 $dQ$。键值头与查询头一样多时，每个头共 13 个 $T\times d_h$ 的张量，而前向传播为 4 个；另外每个查询有五个 fp32 数，前向传播为一个。

::: example 124M 模型的一层
按计划，一个微批量为 64 个 1,024 个词元的序列，12 个宽 64 的头，带因果掩码（causal mask），bf16，计算其上一层的注意力。每个头一个 $T\times d_h$ 的张量合计 $64\times12\times1{,}024\times64\times2$ 字节，即 96 MiB，因果掩码在每个头上保留 $1{,}024\times1{,}025/2=524{,}800$ 对。前向传播做 $4\times64\times12\times524{,}800\times64$ 次浮点运算，即 103.2 G，搬运 $4\times96$ MiB 外加 3 MiB 的 log-sum-exp，共 405.8 MB：254 FLOP/字节，恰好低于 H100 的脊点 295，所以它的屋顶线时间由内存决定，为 121.1 µs，而算术只需 104.3 µs。反向传播做 361.1 GFLOP，是前向的 3.5 倍，搬运 1,324.4 MB，是前向的 3.26 倍：273 FLOP/字节，仍低于脊点，内存需 395.3 µs，算术需 365.1 µs。若固定这个字节数，按整个反向传播合计的屋顶线估算，额外一遍的算术耗时被访存掩盖。只算五个乘积时，理想计算耗时为 260.8 µs。这些浮点运算计的是掩码允许的那些对，因而与块大小无关；模块 7 计的是它的 kernel 实际执行的分块，用 128 × 64 的块时前向为 116.0 GFLOP。两个反向主 kernel 也各自重建 $P$，仅对有效配对就需 $2\times768\times524{,}800$ 次指数运算，即 8.06 亿次，以 H100 特殊函数单元的 3.9 TFLOP/s 计需 206.7 µs（Shah 等，2024）：同样低于字节所需的时间。强度与 $T$ 成正比增长，反向传播在约 1,100 个词元处越过脊点，前向传播在约 1,200 处。12 层的前向和反向理想耗时估算合计为 6.20 ms，是计划中在 40% 模型浮点运算利用率（MFU）下 0.142 s 训练步的 4.4%。使用原子加法、块大小为 128 时，$dQ$ 的每个条目平均接受 4.5 次加法：因果掩码在每个头的 64 个分块对中留下 36 个，每个分块对加到 1,024 行中的 128 行上。

这个比例比较的是两项估算，并非训练步的实测时间占比。实际 kernel 对分块中被屏蔽的元素也做了计算。例如，反向的两个循环都用边长 128 的正方形分块，按所有访问的分块计，矩阵运算为 $7\times2\times768\times36\times128^2\times64$ FLOP。以峰值速率计需 410.4 µs，已经超过前面按带宽估算的 395.3 µs。重复加载、分次启动、预处理和原子操作还要分别分析。
```check
x_ = 64*12*1024*64*2
same(Rational(x_, 2**20), 96)
same(1024*1025//2, 524800)
f_ = 4*64*12*524800*64
rounds(Float(f_)/10**9, "103.2")
row_ = 4*64*12*1024
same(Rational(row_, 2**20), 3)
bf_ = 4*x_ + row_
rounds(Float(bf_)/10**6, "405.8")
rounds(Rational(f_, bf_), "254")
rounds(Rational(989, 335)*100, "295")
bw_ = Rational(335, 100)*10**12
pk_ = 989*Rational(10**12)
rounds(bf_/bw_*10**6, "121.1")
rounds(f_/pk_*10**6, "104.3")
bb_ = 13*x_ + 5*row_
rounds(Float(7*f_/2)/10**9, "361.1")
rounds(Float(bb_)/10**6, "1324.4")
rounds(Rational(bb_, bf_), "3.26")
rounds(Rational(7*f_, 2*bb_), "273")
rounds(bb_/bw_*10**6, "395.3")
rounds(Rational(7*f_, 2)/pk_*10**6, "365.1")
rounds(Rational(5*f_, 2)/pk_*10**6, "260.8")
ridge_ = Rational(989, 335)*100
Tb_ = ridge_*(26*64 + 20)/(7*64) - 1
Tf_ = ridge_*(8*64 + 4)/(2*64) - 1
rounds(Tb_, "1.1e3")
rounds(Tf_, "1.2e3")
st_ = 12*(bf_/bw_ + bb_/bw_)
rounds(st_*1000, "6.20")
rounds(st_/Rational(142, 1000)*100, "4.4")
rounds(Float(2*64*1024*1152*768)/10**9, "116.0")
same(64*12, 768)
same(2*768*524800, 806092800)
rounds(Float(806092800)/10**6, "806")
rounds(806092800/(Rational(39, 10)*10**12)*10**6, "206.7")
holds(Rational(806092800, 1)/(Rational(39, 10)*10**12) < bb_/bw_)
same(8*9//2, 36)
same(Rational(36*128, 1024), Rational(9, 2))
same(1024//128*8, 64)
holds(64 < 132 and 2*64 < 132 and 3*64 >= 132)
rounds(7*2*768*36*128**2*64/pk_*10**6, "410.4")
same(32//8, 4)
```
:::

这些 kernel 怎样编译？动手计算在头宽度 128、bf16 下为 A100 和 H100 构建它们，使用教程 06 反向传播的标称分块大小：dK/dV 为 32 个查询 × 128 个键的块，dQ 为 128 × 32，线程束数为 8（教程用 4）。在 A100 上，乘积变成形状为 `m16n8k16` 的 `mma.sync` 指令，即每个线程束一次 16 × 8 × 16 的乘加，它们的条数给出每个分块对的乘积数：宽度 128 时，对一个 32 × 128 的分块，8 个线程束各自协同执行 128 条这样的指令，就是四个乘积，与源代码一致。这在每个线程束都分得每个乘积的一份时才成立。用 64 个键的块时，条数是 96 而不是 64：编译器把 8 个线程束沿 32 个查询并排摆放（Triton GPU IR 中的 `warpsPerCTA = [1, 8]`），所以若把一个 64 × 32 的分块平均分配，每个线程束只分到 4 列，是一条指令的 8 列的一半，于是输出为 32 列的两个乘积发出的指令是其算术所需的两倍。dK/dV kernel 最吃资源：它在计算四个乘积的同时，以 bf16 保存 $K_j$ 和 $V_j$，以 fp32 保存累加器 $dK_j$ 和 $dV_j$，各为 128 × 128，仅这两个累加器每个线程就要占 $2\times128\times128/256=128$ 个寄存器。在 A100 上，它每个线程用 255 个寄存器，这是 ptxas 给的最大值，每线程报告 64 字节栈空间。在 H100 上，它用 251 个寄存器，报告的栈大小为零：那里它的 20 条 `wgmma` 指令中，16 条通过描述符从共享内存读取两个操作数，另外 4 条读取一个；而 A100 的 `mma.sync` 从寄存器读取每个操作数，这些寄存器由 `ldmatrix` 填充。H100 的版本则用更多的共享内存，115,200 字节，而 A100 为 98,816 字节。在 124M 模型的头宽度 64 下，或者用 64 个键的块时，A100 构建报告的栈大小也为零。

`spilled` 一栏取自 `cuobjdump` 的 `STACK` 字段。栈帧非零可能表示寄存器压力较大，但其大小不能说明访问本地内存的频率，还要看 [SASS 指令](https://docs.nvidia.com/cuda/cuda-binary-utilities/index.html)。实验统计本地内存的存储（`STL`）和加载（`LDL`），并用最短的向后跳转所跨越的代码段估计内层循环。普通 A100 版本两类指令各 16 条，全部在这段代码之外。静态检查不能确定实际执行频率、缓存命中情况或延迟。

::: example 溢出在哪里
每线程 64 字节的栈帧相当于 16 个 4 字节的槽位。256 个线程合计 16 KiB。若每个槽位各读写一次，两个方向的流量各为 16 KiB。取 $T=1{,}024$ 时，对每个查询头，第一个键块可访问 32 个各含 32 个查询的块。所估计的循环体有 477 条静态指令，循环体外的 32 条本地内存指令按条数计不到它的十分之一。融合 RoPE 后，循环体内有 80 条存储和 101 条加载指令，占 1,691 条指令中的 181 条，即 10.7%。这些比例并非耗时占比。普通 A100 版本每线程用 255 个寄存器，每个线程束为 $32\times255=8{,}160$ 个，向上取整到 8,192 个。每个子分区的 16,384 个寄存器能放两个线程束，整个 SM 放八个，即一个程序，理论占用率 12.5%。共享内存 98,816 字节加驱动预留的 1,024 字节为 99,840 字节，在 167,936 字节中也只能放一份。H100 上 251 个寄存器同样取整到每个线程束 8,192 个，但 116,224 字节共享内存可放两份，驻留数量只受寄存器限制。
```check
same(Rational(64, 4), 16)
same(2*128*128//256, 128)
same(Rational(128*8*2*16*8*16, 2*32*128*128), 4)
same(Rational(32, 8), 4)
same(2*(64//16*1*(128//16)) + 2*(64//16*(128//8//8)*(32//16)), 96)
same(Rational(4*2*64*32*128, 8*2*16*8*16), 64)
same(256*64, 16384)
same(Rational(16384, 1024), 16)
holds(Rational(32, 477) < Rational(1, 10))
same(Rational(1024, 32), 32)
same(80 + 101, 181)
rounds(Rational(181, 1691)*100, "10.7")
same(32*255, 8160)
same(ceiling(Rational(8160, 256))*256, 8192)
same(16384 // 8192, 2)
same(4*2, 8)
same(8 // 8, 1)
rounds(Rational(8, 64)*100, "12.5")
same(98816 + 1024, 99840)
same(99840 % 128, 0)
same(164*1024 // 99840, 1)
same(ceiling(Rational(32*251, 256))*256, 8192)
same(115200 + 1024, 116224)
same(116224 % 128, 0)
same(228*1024 // 116224, 2)
```
:::

::: widget name=occupancy
输入 A100 上的 dK/dV kernel：每个线程 255 个寄存器，98,816 字节共享内存，8 个线程束。哪些限制起作用？GPU 的 108 个 SM 上理论上能同时驻留多少个程序？切换到 H100，输入它的版本，251 个寄存器和 115,200 字节：还剩下哪个限制？然后在 A100 上试试用 64 个键的块的 dK/dV kernel，202 个寄存器和 70,144 字节。要再放下第二个 8 个线程束的程序，寄存器需要减少到多少？
:::

## 文档、窗口与位置 {#variants}

训练时把文档打包成每行 $T$ 个词元，而**文档掩码**（document mask）阻止每个词元关注同一行中排在它前面的其他文档：这是一种块对角的因果掩码（[基础模型与预训练，模块 19](../llm/module_19_ZH.html#packing)）。基础库的 kernel 为每个词元读取一个文档编号，并逐对比较编号。本课的 kernel 则接受**区间**（span）：对每个词元，给出它所在文档第一个词元的位置，以及最后一个词元之后一位的位置；`doc_spans` 根据编号构建区间，并拒绝词元不连续的文档。于是查询 $i$ 在 $\mathrm{start}_i\le j<\mathrm{end}_i$ 时能看到键 $j$，若是因果的，还要 $j\le i$。区间给出的不只是掩码。由于文档是连续的，一个块中任何查询能看到的键，都位于这些查询所在的最早一篇文档的开头与最晚一篇文档的结尾之间，所以遍历键块的循环可以从那里开始、到那里结束，完全属于其他文档的键块根本不会被加载。dK/dV kernel 以同样的方式，从它的键的区间出发，确定遍历查询的循环的边界。前向传播：

```python norun
lo = 0
hi = T
if CAUSAL:
    hi = tl.minimum((pid_m + 1) * BM, T)   # key blocks wholly above the diagonal are skipped
if WINDOW > 0:
    lo = tl.maximum(pid_m * BM - WINDOW + 1, 0)   # and those wholly before the first query's window
if HAS_DOC:
    start = tl.load(span_ptr + b * 2 * T + offs_m, mask=offs_m < T, other=T)
    end = tl.load(span_ptr + (b * 2 + 1) * T + offs_m, mask=offs_m < T, other=0)
    lo = tl.maximum(lo, tl.min(start, axis=0))   # and those wholly in other documents
    hi = tl.minimum(hi, tl.max(end, axis=0))
for start_n in range(lo // BN * BN, hi, BN):
    ...  # load this tile, then apply the per-pair mask and update the running state
```

跳过以整个分块为单位，所以只含一个可见对的分块也要整块计算，并在其中施加掩码。PyTorch 的 FlexAttention 以 Python 函数的形式接受掩码，为 GPU 编译时能从中生成 Triton kernel；它在 `BlockMask` 中保留了同样的区分：分块（默认 128 × 128）要么为空，被跳过；要么是“满”的，不加掩码地计算；要么是部分的，加掩码计算。**滑动窗口**（sliding window）是沿对角线的同一思路。初版 [Mistral 7B](https://arxiv.org/pdf/2310.06825#page=2) 在每层使用大小为 4,096 的滑动窗口（[基础模型与预训练，模块 17](../llm/module_17_ZH.html#ex-17-1)）；这里，查询 $i$ 在 $0\le i-j<W$ 时能看到键 $j$，即包括自己在内至多 $W$ 个键（关于窗口在哪里结束，约定各不相同，所以要对照模型自己的参考实现检查）。前向循环把首个可见键的位置向下取整到分块边界。对位置 $j$ 的键，最晚可见它的查询为 $j+W-1$，还要受序列和文档边界限制。dK/dV 仍会计算整个末块。对边长为 $B_N$ 的对齐正方形分块，每个查询块至多访问 $1+\lceil(W-1)/B_N\rceil$ 个键块。当 $W\le T$ 时，可见配对数按 $TW$ 增长，稠密计算则按 $T^2$ 增长。不满的分块仍有开销。

::: example 四篇文档和一个窗口
一行 1,024 个词元中装着 300、200、400 和 124 个词元的四篇文档。在这一行的 524,800 个因果对中，有 $\sum_j\ell_j(\ell_j+1)/2=153{,}200$ 个位于同一篇文档之内，即 29.2%。按 128 分块，仅因果掩码就留下 36 个分块对，而带文档掩码的 kernel 计算其中的 22 个，即 61.1%。第三个查询块，即词元 256 到 383，含有第一篇文档的结尾和第二篇文档的开头，所以它的键从第一篇文档开始的 0 一直到它最后一个查询 383：三个分块。这 22 个恰好就是含有可见对的那些分块，而 FlexAttention 对同一掩码的 `BlockMask` 计出 18 个部分分块和 4 个满分块，同样是 22 个。分块跨在边界上，所以它们省下的比例小于对的节省；用 64 的块，这个比例降到 136 个中的 61 个，即 44.9%。在 32,768 个词元上用 4,096 的窗口、按 128 分块，保留 23.4% 的因果对。前 32 个查询块分别访问 1、2、……、32 个键块，共 528 个，其余 224 个查询块每个访问 33 个，这是 4,096 的窗口所允许的最大值：共 32,896 个分块对中的 7,920 个，即 24.1%。
```check
L_ = [300, 200, 400, 124]
same(sum(L_), 1024)
w_ = sum(n_*(n_ + 1)//2 for n_ in L_)
same(w_, 153200)
rounds(Rational(w_, 524800)*100, "29.2")
same(8*9//2, 36)
rounds(Rational(22, 36)*100, "61.1")
same(18 + 4, 22)
same(16*17//2, 136)
rounds(Rational(61, 136)*100, "44.9")
Wp_ = 4096*4097//2 + (32768 - 4096)*4096
rounds(Rational(Wp_, 32768*32769//2)*100, "23.4")
same(sum(range(1, 33)), 528)
same(32768//128 - 32, 224)
same(4096//128 + 1, 33)
same(1 + ceiling(Rational(4096 - 1, 128)), 33)
same(1 + ceiling(Rational(24 - 1, 32)), 2)
same(528 + 224*33, 7920)
same(256*257//2, 32896)
rounds(Rational(7920, 32896)*100, "24.1")
same(2*128, 256)
same(3*128 - 1, 383)
```
:::

[旋转位置编码（RoPE）](https://arxiv.org/pdf/2104.09864) 旋转每个查询和键中的坐标对，角度取决于位置和坐标对的编号（[基础模型与预训练，模块 17](../llm/module_17_ZH.html#positions)），模型通常把它作为投影与注意力之间的一个单独步骤来施加。一个单独的 kernel 读取 $q$ 和 $k$，写出旋转后的结果，它的反向传播读取 $dq$ 和 $dk$，写出转回去的结果：这是融合的代码不需要的两遍内存遍历。在注意力 kernel 内部，$q$ 和 $k$ 在加载时就被旋转，角度的余弦和正弦从两张小表中读取。本系列的 124M 模型旋转坐标对 $(x_{2i},x_{2i+1})$，与预训练实战的核心代码一样；Triton 把一整块重塑为坐标对再拆开，一次旋转整个块：

```python norun
@triton.jit
def rope(x, cos, sin):
    # RoPE on a block: turn each pair (x[:, 2i], x[:, 2i + 1]) through the angle whose cosine and sine are
    # cos[:, i] and sin[:, i]. With -sin it turns back, which is what a gradient needs.
    x1, x2 = tl.split(tl.reshape(x, (x.shape[0], x.shape[1] // 2, 2)))
    return tl.reshape(tl.join(x1 * cos - x2 * sin, x1 * sin + x2 * cos), x.shape)
```

反向传播还需要多一步。梯度到达的是旋转后的向量 $q'=R_tq$，由于 $R_t$ 是旋转，$dq=R_t^\top dq'$，也就是转过 $-t\theta$ 的同一种旋转。所以 dQ kernel 把 $q$ 旋转一次，把 $k$ 的每个块在加载时旋转，并在存储前把 $dq$ 转回去；dK/dV kernel 把它的 $k$ 旋转一次，在循环内旋转 $q$ 的每个块，最后把 $dk$ 转回去。本页检验的运行通过 PyTorch 的 autograd，把结果与先施加 RoPE 的结果比较，`gradcheck` 则在 float64 下连同文档掩码和窗口一起测试它。省去单独一遍读写也可能加大寄存器压力。头宽度为 128 时，带 RoPE 的 dK/dV kernel 需要 139,776 字节共享内存，而不是 98,816 字节，在 A100 上报告的每线程栈大小为 1,016 字节，内层循环中有 80 次存储和 101 次加载，而 $q$ 的每个块在每一遍中都要重新旋转。融合把更多的值放进了一个寄存器本已用满的 kernel。这只是一个示意实现，而不是调优过的 kernel：调优过的 kernel 会针对它现在做的工作选择分块，而哪个版本更快，只有 GPU 说了算。

::: example 融合 RoPE 节省了什么
对 124M 模型在 64 个序列的微批量上的一层，bf16 下 $q$ 和 $k$ 各 96 MiB。一个单独的 RoPE kernel 读取两者并写出两者，共 384 MiB，以 3.35 TB/s 计需 120.2 µs，它的反向传播还要再来一次。12 层的前向和反向共 24 遍，需 2.88 ms，是注意力自身的 kernel 在屋顶线上所需的 6.20 ms 的 47%。两种实现都要读取这两张表。按每个值只计一次，两张表的存储量为：1,024 个位置 × 32 个角度 × 4 字节，余弦和正弦各一张，共 262,144 字节，只有单独一遍的 1,536 分之一。不同分块可能重复读表并重复旋转 $q$ 和 $k$。不能把按单独遍历流量估算的耗时当作融合后的净节省时间。
```check
x_ = 64*12*1024*64*2
same(Rational(x_, 2**20), 96)
same(Rational(4*x_, 2**20), 384)
bw_ = Rational(335, 100)*10**12
rounds(4*x_/bw_*10**6, "120.2")
rounds(24*4*x_/bw_*1000, "2.88")
att_ = 12*((4*x_ + 4*64*12*1024) + (13*x_ + 5*4*64*12*1024))/bw_
rounds(att_*1000, "6.20")
rounds((24*4*x_/bw_)/att_*100, "47")
same(1024*32*4*2, 262144)
same(Rational(4*x_, 262144), 1536)
```
:::

::: compute 梯度、掩码、计数与编译后的代码
第一个代码块将 `kernels.py` 中与本模块有关的部分改写为独立演示，省略了部分输入检查。其中包括`acc_type`、`dot_type`、`torch_dtype`，模块 7 和本模块的 FlashAttention kernel 及其启动器（launcher），`FlashAttentionFunction`、`attention_mask`、`attention_ref`、`attention_flops`、`attention_bytes`、`flash_block_pairs` 和 `saved_bytes`。它改了三处。文档掩码以区间（`doc_spans`）而不是 id 的形式给出，kernel 跳过区间之外的块；滑动窗口（`WINDOW`）和 kernel 内部的 RoPE（`ROPE` 和辅助函数 `rope`）是新增的，以预训练实战的 `rope_tables` 和 `rotate` 作为参照；`attention_mask` 和 `flash_block_pairs` 也随新选项而改。另外新增的有 `explicit_attention`、`nonempty_tiles` 和 `attention_bwd_bytes`。它打印：(1) 在 fp32 和 fp16 下、因果与非因果、4 个查询头共享 2 个键值头、$T=100$（不是块大小的倍数）时，梯度与经由 `scaled_dot_product_attention` 的 PyTorch autograd 的对照，以及每个版本为反向传播保留的字节数；(2) float64 下快速模式的 `gradcheck`；(3) 各种掩码与稠密掩码的对照，以及计算的分块对数，旁边列出 FlexAttention 的计数；(4) kernel 内部的 RoPE 与先施加 RoPE 的对照。第二个代码块加入 `GPUS` 和 `roofline`，打印 (5) 124M 模型一层的浮点运算次数、字节数和屋顶线时间，以及相加 $dQ$ 的两种顺序。第三个代码块加入编译辅助函数（`TARGETS`、`compile_for`、`count_instructions`、`compiled_facts`），以及来自模块 3 的 `sass`、`SM` 和 `programs_per_sm`，新增 `spills_in_inner_loop`，并打印 (6) 为 A100 和 H100 编译的 kernel。它不打印计时，单独运行约需 20 秒：解释器中约 12 秒，另有七次各需一到两秒的编译，每次并行四个。

**启动这个独立版本前**，请确认 `q` 的形状为 `(B,H,T,D)`，`k,v` 的形状为 `(B,H_kv,T,D)`，各维非空，`H` 能被 `H_kv` 整除，三者使用同一种受支持的浮点类型且位于同一设备。沿用示例中不小于 16 且为 2 的幂的 `BM, BN, D`，确保填充后的偏移量仍在有符号 32 位整数范围内。自动微分封装会按需复制出连续张量。直接调用 kernel 时须保证存储连续，包括保存的输出和对数归一化常数。示例没有逐一检查形状和步幅。

整数张量 `doc` 的形状为 `(B,T)`，每行中同一文档 id 只能连续出现一段。在因果注意力中，正整数 `window` 表示含当前词元的窗口长度，0 表示禁用窗口。余弦表和正弦表应当连续，形状为 `(T,D//2)`，且位于同一设备（使用 CUDA 时须搬移 CPU 上生成的表）。在反向传播结束前不要修改掩码元数据或旋转表。封装把这些选项直接放在上下文中，因而没有保存张量的版本检查，也不对旋转表求梯度。
```python
import os

# Read when triton and NumPy are imported, so they come first. TRITON_INTERPRET=1 runs every kernel on CPU tensors.
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")   # keep 3.9's default (multiply-adds fused), silence its warning
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")       # the interpreter's tl.dot is NumPy's matmul: one thread

import base64
import inspect
import json
import math
import re
import subprocess
import sys
import tempfile
import textwrap
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace

import torch
import torch.nn.functional as F
import triton
import triton.language as tl

INTERPRET = triton.knobs.runtime.interpret   # read only: setting it would also write os.environ


def acc_type(t):
    """The dtype a kernel computes in: float32, or float64 for float64 inputs, so that gradcheck can test it."""
    return tl.float64 if t.dtype == torch.float64 else tl.float32


def dot_type(t):
    """The dtype tl.dot's operands are cast to: the tensor's own, except bfloat16 in the interpreter, where
    Triton 3.9.0 multiplies bf16's raw 16-bit patterns as integers; its fp32 products are exact."""
    if t.dtype == torch.bfloat16 and INTERPRET:
        return tl.float32
    return {torch.float16: tl.float16, torch.bfloat16: tl.bfloat16, torch.float32: tl.float32,
            torch.float64: tl.float64}[t.dtype]


def torch_dtype(tl_dtype):
    return {tl.float32: torch.float32, tl.float64: torch.float64}[tl_dtype]


# --------------------------------------------------------------- Lessons 7 and 8: FlashAttention

@triton.jit
def rope(x, cos, sin):
    # RoPE on a block: turn each pair (x[:, 2i], x[:, 2i + 1]) through the angle whose cosine and sine are
    # cos[:, i] and sin[:, i]. With -sin it turns back, which is what a gradient needs.
    x1, x2 = tl.split(tl.reshape(x, (x.shape[0], x.shape[1] // 2, 2)))
    return tl.reshape(tl.join(x1 * cos - x2 * sin, x1 * sin + x2 * cos), x.shape)


@triton.jit
def flash_fwd_kernel(q_ptr, k_ptr, v_ptr, o_ptr, lse_ptr, span_ptr, cos_ptr, sin_ptr, n_heads, group, T, sm_scale,
                     D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr, CAUSAL: tl.constexpr,
                     HAS_DOC: tl.constexpr, WINDOW: tl.constexpr, ROPE: tl.constexpr, ACC: tl.constexpr,
                     DOT: tl.constexpr):
    # FlashAttention-2's forward pass, after tutorial 06-fused-attention, with masks for any T, grouped-query
    # attention (`group` query heads share a key-value head) and three options: a document mask (span: for each
    # token, its document's first token and one past its last), a sliding window of WINDOW keys, and RoPE applied
    # to q and k as they are loaded (cos, sin: (T, D / 2)). Key blocks no query of the block can see are skipped.
    pid_m = tl.program_id(0)
    bh = tl.program_id(1)
    b = bh // n_heads
    kvh = b * (n_heads // group) + (bh % n_heads) // group
    q_ptr += bh.to(tl.int64) * T * D
    o_ptr += bh.to(tl.int64) * T * D
    k_ptr += kvh.to(tl.int64) * T * D
    v_ptr += kvh.to(tl.int64) * T * D
    offs_m = pid_m * BM + tl.arange(0, BM)
    offs_n = tl.arange(0, BN)
    offs_d = tl.arange(0, D)
    offs_h = tl.arange(0, D // 2)
    q = tl.load(q_ptr + offs_m[:, None] * D + offs_d[None, :], mask=offs_m[:, None] < T, other=0.0)
    if ROPE:
        rows_q = offs_m[:, None] * (D // 2) + offs_h[None, :]
        q = rope(q.to(ACC), tl.load(cos_ptr + rows_q, mask=offs_m[:, None] < T, other=1.0),
                 tl.load(sin_ptr + rows_q, mask=offs_m[:, None] < T, other=0.0))
    q = q.to(DOT)
    m_i = tl.full([BM], -float("inf"), ACC)
    l_i = tl.zeros([BM], ACC)
    acc = tl.zeros([BM, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634   # x log2(e): exp(s) = exp2(s log2 e), and exp2 is one instruction
    lo = 0
    hi = T
    if CAUSAL:
        hi = tl.minimum((pid_m + 1) * BM, T)   # key blocks wholly above the diagonal are skipped
    if WINDOW > 0:
        lo = tl.maximum(pid_m * BM - WINDOW + 1, 0)   # and those wholly before the first query's window
    if HAS_DOC:
        start = tl.load(span_ptr + b * 2 * T + offs_m, mask=offs_m < T, other=T)
        end = tl.load(span_ptr + (b * 2 + 1) * T + offs_m, mask=offs_m < T, other=0)
        lo = tl.maximum(lo, tl.min(start, axis=0))   # and those wholly in other documents
        hi = tl.minimum(hi, tl.max(end, axis=0))
    for start_n in range(lo // BN * BN, hi, BN):
        cols = start_n + offs_n
        k = tl.load(k_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0)
        if ROPE:
            rows = cols[:, None] * (D // 2) + offs_h[None, :]
            k = rope(k.to(ACC), tl.load(cos_ptr + rows, mask=cols[:, None] < T, other=1.0),
                     tl.load(sin_ptr + rows, mask=cols[:, None] < T, other=0.0))
        k = k.to(DOT)
        v = tl.load(v_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0).to(DOT)
        s = tl.dot(q, tl.trans(k)).to(ACC) * qk_scale
        valid = cols[None, :] < T
        if CAUSAL:
            valid = valid & (offs_m[:, None] >= cols[None, :])
        if WINDOW > 0:
            valid = valid & (offs_m[:, None] - cols[None, :] < WINDOW)
        if HAS_DOC:
            valid = valid & (cols[None, :] >= start[:, None]) & (cols[None, :] < end[:, None])
        s = tl.where(valid, s, -float("inf"))
        m_new = tl.maximum(m_i, tl.max(s, axis=1))
        m_use = tl.where(m_new == -float("inf"), 0.0, m_new)   # a row with no valid key yet: avoid -inf - (-inf)
        alpha = tl.exp2(m_i - m_use)                            # rescales what was summed against the old max
        p = tl.exp2(s - m_use[:, None])
        l_i = l_i * alpha + tl.sum(p, axis=1)
        acc = acc * alpha[:, None] + tl.dot(p.to(DOT), v).to(ACC)
        m_i = m_new
    l_i = tl.where(l_i == 0.0, 1.0, l_i)   # a row with no valid key at all (padding past T under a document mask)
    acc = acc / l_i[:, None]
    lse = (m_i + tl.log2(l_i)) * 0.6931471805599453   # natural-log log-sum-exp of the scaled scores, per query
    tl.store(o_ptr + offs_m[:, None] * D + offs_d[None, :], acc.to(o_ptr.dtype.element_ty), mask=offs_m[:, None] < T)
    tl.store(lse_ptr + bh.to(tl.int64) * T + offs_m, lse, mask=offs_m < T)


def doc_spans(doc):
    """(B, 2, T) int32 from document ids (B, T): for each token, its document's first token and one past its last.
    Packing puts each document in one run of tokens; an id that comes back after another is refused."""
    B, T = doc.shape
    pos = torch.arange(T, device=doc.device).expand(B, T)
    first = torch.ones(B, T, dtype=torch.bool, device=doc.device)
    first[:, 1:] = doc[:, 1:] != doc[:, :-1]
    last = torch.ones_like(first)
    last[:, :-1] = first[:, 1:]
    assert all(first[i].sum() == doc[i].unique().numel() for i in range(B)), "each document must be one run of tokens"
    start = torch.where(first, pos, 0).cummax(dim=1).values
    end = torch.where(last, pos + 1, T).flip(1).cummin(dim=1).values.flip(1)
    return torch.stack([start, end], dim=1).to(torch.int32).contiguous()


def _attention_args(q, k, v, sm_scale, doc, window, causal, rope):
    B, H, T, D = q.shape
    if k.ndim != 4 or k.shape[1] < 1 or k.shape != v.shape or k.shape != (B, k.shape[1], T, D) or H % k.shape[1]:
        raise ValueError("K and V must match and their head count must divide the query head count")
    assert D >= 16 and D & (D - 1) == 0, "the head width must be a power of 2, at least 16"
    assert window == 0 or causal, "a sliding window here looks back only: it needs the causal mask"
    sm_scale = 1 / math.sqrt(D) if sm_scale is None else sm_scale
    if q.device != k.device or q.device != v.device or q.dtype != k.dtype or q.dtype != v.dtype:
        raise ValueError("Q, K and V must share a device and dtype")
    if doc is not None and (doc.shape != (B, T) or doc.device != q.device or
                            doc.dtype not in (torch.int32, torch.int64)):
        raise ValueError("expected one integer document id per token on the input device")

    if not isinstance(window, int) or window < 0:
        raise ValueError("window must be a nonnegative integer")
    if rope is not None and (len(rope) != 2 or any(t.shape != (T, D // 2) or t.device != q.device for t in rope)):
        raise ValueError("expected two rotation tables of shape (T, D // 2) on the input device")
    span = None if doc is None else doc_spans(doc)
    cos, sin = (None, None) if rope is None else (t.to(torch_dtype(acc_type(q))).contiguous() for t in rope)
    return B, H, T, D, H // k.shape[1], sm_scale, span, cos, sin


def flash_attention_forward(q, k, v, causal=True, sm_scale=None, doc=None, window=0, rope=None, BM=64, BN=64):
    """Attention output and the log-sum-exp of each query's scores. doc (B, T): a document id per token, each
    document one run of tokens; a query attends only to keys of its own document (and, if causal, not after it).
    window: if positive, a query sees only the `window` keys up to itself. rope: (cos, sin), each (T, D / 2), to
    turn q and k inside the kernel."""
    B, H, T, D, group, sm_scale, span, cos, sin = _attention_args(q, k, v, sm_scale, doc, window, causal, rope)
    q, k, v = q.contiguous(), k.contiguous(), v.contiguous()
    o = torch.empty_like(q)
    lse = q.new_empty(B, H, T, dtype=torch_dtype(acc_type(q)))
    flash_fwd_kernel[(triton.cdiv(T, BM), B * H)](q, k, v, o, lse, span, cos, sin, H, group, T, sm_scale, D=D, BM=BM,
                                                  BN=BN, CAUSAL=causal, HAS_DOC=span is not None, WINDOW=window,
                                                  ROPE=cos is not None, ACC=acc_type(q), DOT=dot_type(q))
    return o, lse


@triton.jit
def flash_bwd_preprocess_kernel(o_ptr, do_ptr, delta_ptr, T, D: tl.constexpr, BM: tl.constexpr, ACC: tl.constexpr):
    # D_i = rowsum(dO * O): the term dS = P * (dP - D) needs, as in tutorial 06's _attn_bwd_preprocess.
    offs_m = tl.program_id(0) * BM + tl.arange(0, BM)
    bh = tl.program_id(1).to(tl.int64)
    offs_d = tl.arange(0, D)
    ptrs = bh * T * D + offs_m[:, None] * D + offs_d[None, :]
    o = tl.load(o_ptr + ptrs, mask=offs_m[:, None] < T, other=0.0).to(ACC)
    do = tl.load(do_ptr + ptrs, mask=offs_m[:, None] < T, other=0.0).to(ACC)
    tl.store(delta_ptr + bh * T + offs_m, tl.sum(o * do, axis=1), mask=offs_m < T)


@triton.jit
def flash_bwd_dkdv_kernel(q_ptr, k_ptr, v_ptr, do_ptr, lse_ptr, delta_ptr, dk_ptr, dv_ptr, span_ptr, cos_ptr, sin_ptr,
                          n_heads, group, T, sm_scale, D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr,
                          CAUSAL: tl.constexpr, HAS_DOC: tl.constexpr, WINDOW: tl.constexpr, ROPE: tl.constexpr,
                          ACC: tl.constexpr, DOT: tl.constexpr):
    # One program per block of BN keys of one key-value head. It recomputes P^T from the saved log-sum-exp
    # block by block over the queries of every head in its group, and accumulates dV = P^T dO and
    # dK = scale * dS^T Q with dS = P * (dP - D), dP = dO V^T. Looping over the group here, not launching a
    # program per query head, keeps grouped-query attention free of atomics.
    pid_n = tl.program_id(0)
    bkv = tl.program_id(1)
    n_kv = n_heads // group
    b = bkv // n_kv
    offs_n = pid_n * BN + tl.arange(0, BN)
    offs_d = tl.arange(0, D)
    offs_h = tl.arange(0, D // 2)
    kv_ptrs = bkv.to(tl.int64) * T * D + offs_n[:, None] * D + offs_d[None, :]
    k = tl.load(k_ptr + kv_ptrs, mask=offs_n[:, None] < T, other=0.0)
    if ROPE:
        rows_k = offs_n[:, None] * (D // 2) + offs_h[None, :]
        cos_k = tl.load(cos_ptr + rows_k, mask=offs_n[:, None] < T, other=1.0)
        sin_k = tl.load(sin_ptr + rows_k, mask=offs_n[:, None] < T, other=0.0)
        k = rope(k.to(ACC), cos_k, sin_k)
    k = k.to(DOT)
    v = tl.load(v_ptr + kv_ptrs, mask=offs_n[:, None] < T, other=0.0).to(DOT)
    dk = tl.zeros([BN, D], ACC)
    dv = tl.zeros([BN, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634
    lo = 0
    hi = T
    if CAUSAL:
        lo = pid_n * BN   # queries before this key block cannot see it
    if WINDOW > 0:
        hi = tl.minimum(pid_n * BN + BN - 1 + WINDOW, T)   # nor can queries past its last key's window
    if HAS_DOC:
        start = tl.load(span_ptr + b * 2 * T + offs_n, mask=offs_n < T, other=T)
        end = tl.load(span_ptr + (b * 2 + 1) * T + offs_n, mask=offs_n < T, other=0)
        lo = tl.maximum(lo, tl.min(start, axis=0))   # nor queries in other documents
        hi = tl.minimum(hi, tl.max(end, axis=0))
    for g in range(group):
        bh = (b * n_heads + (bkv % n_kv) * group + g).to(tl.int64)
        for start_m in range(lo // BM * BM, hi, BM):
            offs_m = start_m + tl.arange(0, BM)
            q_ptrs = bh * T * D + offs_m[:, None] * D + offs_d[None, :]
            q = tl.load(q_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0)
            if ROPE:
                rows = offs_m[:, None] * (D // 2) + offs_h[None, :]
                q = rope(q.to(ACC), tl.load(cos_ptr + rows, mask=offs_m[:, None] < T, other=1.0),
                         tl.load(sin_ptr + rows, mask=offs_m[:, None] < T, other=0.0))
            q = q.to(DOT)
            do = tl.load(do_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0).to(DOT)
            lse = tl.load(lse_ptr + bh * T + offs_m, mask=offs_m < T, other=0.0)
            delta = tl.load(delta_ptr + bh * T + offs_m, mask=offs_m < T, other=0.0)
            s_t = tl.dot(k, tl.trans(q)).to(ACC) * qk_scale              # scores transposed: (BN keys, BM queries)
            p_t = tl.exp2(s_t - lse[None, :] * 1.4426950408889634)
            valid = (offs_n[:, None] < T) & (offs_m[None, :] < T)
            if CAUSAL:
                valid = valid & (offs_m[None, :] >= offs_n[:, None])
            if WINDOW > 0:
                valid = valid & (offs_m[None, :] - offs_n[:, None] < WINDOW)
            if HAS_DOC:
                valid = valid & (offs_m[None, :] >= start[:, None]) & (offs_m[None, :] < end[:, None])
            p_t = tl.where(valid, p_t, 0.0)
            dv += tl.dot(p_t.to(DOT), do).to(ACC)
            dp_t = tl.dot(v, tl.trans(do)).to(ACC)
            ds_t = p_t * (dp_t - delta[None, :])
            dk += tl.dot(ds_t.to(DOT), q).to(ACC)
    if ROPE:
        dk = rope(dk, cos_k, -sin_k)   # the gradient reached the turned key: turn it back
    tl.store(dk_ptr + kv_ptrs, (dk * sm_scale).to(dk_ptr.dtype.element_ty), mask=offs_n[:, None] < T)
    tl.store(dv_ptr + kv_ptrs, dv.to(dv_ptr.dtype.element_ty), mask=offs_n[:, None] < T)


@triton.jit
def flash_bwd_dq_kernel(q_ptr, k_ptr, v_ptr, do_ptr, lse_ptr, delta_ptr, dq_ptr, span_ptr, cos_ptr, sin_ptr,
                        n_heads, group, T, sm_scale, D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr,
                        CAUSAL: tl.constexpr, HAS_DOC: tl.constexpr, WINDOW: tl.constexpr, ROPE: tl.constexpr,
                        ACC: tl.constexpr, DOT: tl.constexpr):
    # One program per block of BM queries of one head: dQ = scale * dS K, over the key blocks the forward pass
    # visited. (Tutorial 06 computes dQ in the same launch as dK and dV; a second kernel is easier to read.)
    pid_m = tl.program_id(0)
    bh = tl.program_id(1)
    b = bh // n_heads
    kvh = (b * (n_heads // group) + (bh % n_heads) // group).to(tl.int64)
    offs_m = pid_m * BM + tl.arange(0, BM)
    offs_n = tl.arange(0, BN)
    offs_d = tl.arange(0, D)
    offs_h = tl.arange(0, D // 2)
    q_ptrs = bh.to(tl.int64) * T * D + offs_m[:, None] * D + offs_d[None, :]
    q = tl.load(q_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0)
    if ROPE:
        rows_q = offs_m[:, None] * (D // 2) + offs_h[None, :]
        cos_q = tl.load(cos_ptr + rows_q, mask=offs_m[:, None] < T, other=1.0)
        sin_q = tl.load(sin_ptr + rows_q, mask=offs_m[:, None] < T, other=0.0)
        q = rope(q.to(ACC), cos_q, sin_q)
    q = q.to(DOT)
    do = tl.load(do_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0).to(DOT)
    lse = tl.load(lse_ptr + bh.to(tl.int64) * T + offs_m, mask=offs_m < T, other=0.0)
    delta = tl.load(delta_ptr + bh.to(tl.int64) * T + offs_m, mask=offs_m < T, other=0.0)
    dq = tl.zeros([BM, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634
    lo = 0
    hi = T
    if CAUSAL:
        hi = tl.minimum((pid_m + 1) * BM, T)
    if WINDOW > 0:
        lo = tl.maximum(pid_m * BM - WINDOW + 1, 0)
    if HAS_DOC:
        start = tl.load(span_ptr + b * 2 * T + offs_m, mask=offs_m < T, other=T)
        end = tl.load(span_ptr + (b * 2 + 1) * T + offs_m, mask=offs_m < T, other=0)
        lo = tl.maximum(lo, tl.min(start, axis=0))
        hi = tl.minimum(hi, tl.max(end, axis=0))
    for start_n in range(lo // BN * BN, hi, BN):
        cols = start_n + offs_n
        kv_ptrs = kvh * T * D + cols[:, None] * D + offs_d[None, :]
        k = tl.load(k_ptr + kv_ptrs, mask=cols[:, None] < T, other=0.0)
        if ROPE:
            rows = cols[:, None] * (D // 2) + offs_h[None, :]
            k = rope(k.to(ACC), tl.load(cos_ptr + rows, mask=cols[:, None] < T, other=1.0),
                     tl.load(sin_ptr + rows, mask=cols[:, None] < T, other=0.0))
        k = k.to(DOT)
        v = tl.load(v_ptr + kv_ptrs, mask=cols[:, None] < T, other=0.0).to(DOT)
        s = tl.dot(q, tl.trans(k)).to(ACC) * qk_scale
        p = tl.exp2(s - lse[:, None] * 1.4426950408889634)
        valid = (offs_m[:, None] < T) & (cols[None, :] < T)
        if CAUSAL:
            valid = valid & (offs_m[:, None] >= cols[None, :])
        if WINDOW > 0:
            valid = valid & (offs_m[:, None] - cols[None, :] < WINDOW)
        if HAS_DOC:
            valid = valid & (cols[None, :] >= start[:, None]) & (cols[None, :] < end[:, None])
        p = tl.where(valid, p, 0.0)
        dp = tl.dot(do, tl.trans(v)).to(ACC)
        ds = p * (dp - delta[:, None])
        dq += tl.dot(ds.to(DOT), k).to(ACC)
    if ROPE:
        dq = rope(dq, cos_q, -sin_q)
    tl.store(dq_ptr + q_ptrs, (dq * sm_scale).to(dq_ptr.dtype.element_ty), mask=offs_m[:, None] < T)


def flash_attention_backward(do, q, k, v, o, lse, causal=True, sm_scale=None, doc=None, window=0, rope=None,
                             BM=64, BN=64):
    B, H, T, D, group, sm_scale, span, cos, sin = _attention_args(q, k, v, sm_scale, doc, window, causal, rope)
    if do.shape != q.shape or o.shape != q.shape or lse.shape != (B, H, T):
        raise ValueError("attention outputs and gradients must match the forward pass")
    if any(x.device != q.device for x in (o, do, lse)):
        raise ValueError("attention outputs and gradients must be on the input device")
    q, k, v, o, lse = (x.contiguous() for x in (q, k, v, o, lse))

    do = do.contiguous()
    flags = dict(D=D, BM=BM, BN=BN, CAUSAL=causal, HAS_DOC=span is not None, WINDOW=window, ROPE=cos is not None,
                 ACC=acc_type(q), DOT=dot_type(q))
    delta = torch.empty_like(lse)
    flash_bwd_preprocess_kernel[(triton.cdiv(T, BM), B * H)](o, do, delta, T, D=D, BM=BM, ACC=acc_type(q))
    dk, dv = torch.empty_like(k), torch.empty_like(v)
    flash_bwd_dkdv_kernel[(triton.cdiv(T, BN), B * H // group)](q, k, v, do, lse, delta, dk, dv, span, cos, sin, H,
                                                                group, T, sm_scale, **flags)
    dq = torch.empty_like(q)
    flash_bwd_dq_kernel[(triton.cdiv(T, BM), B * H)](q, k, v, do, lse, delta, dq, span, cos, sin, H, group, T,
                                                     sm_scale, **flags)
    return dq, dk, dv


class FlashAttentionFunction(torch.autograd.Function):
    @staticmethod
    def forward(ctx, q, k, v, causal=True, sm_scale=None, doc=None, window=0, rope=None, BM=64, BN=64):
        q, k, v = q.contiguous(), k.contiguous(), v.contiguous()
        o, lse = flash_attention_forward(q, k, v, causal, sm_scale, doc, window, rope, BM, BN)
        ctx.save_for_backward(q, k, v, o, lse)   # O(T) per head beyond the inputs: the scores are recomputed
        ctx.args = (causal, sm_scale, doc, window, rope, BM, BN)
        return o

    @staticmethod
    def backward(ctx, do):
        q, k, v, o, lse = ctx.saved_tensors
        return (*flash_attention_backward(do, q, k, v, o, lse, *ctx.args), *[None] * 7)


def flash_attention(q, k, v, causal=True, sm_scale=None, doc=None, window=0, rope=None, BM=64, BN=64):
    return FlashAttentionFunction.apply(q, k, v, causal, sm_scale, doc, window, rope, BM, BN)


def attention_mask(T, causal=True, doc=None, window=0, device=None):
    """The dense boolean mask (True: may attend) that flash attention applies block by block: (T, T) or (B, T, T)."""
    mask = torch.ones(T, T, dtype=torch.bool, device=device)
    if causal:
        mask = mask.tril()
    if window:
        mask = mask & ~torch.ones_like(mask).tril(-window)   # key j is visible from query i only if i - j < window
    if doc is not None:
        mask = mask & (doc[:, :, None] == doc[:, None, :])
    return mask


def attention_ref(q, k, v, causal=True, sm_scale=None, doc=None, window=0):
    """PyTorch's scaled_dot_product_attention with the same mask, in float32 (float64 for float64 inputs)."""
    dt = torch.float64 if q.dtype == torch.float64 else torch.float32
    mask = attention_mask(q.shape[2], causal, doc, window, q.device)
    if doc is not None:
        mask = mask[:, None]   # (B, 1, T, T): the same for every head
    out = F.scaled_dot_product_attention(q.to(dt), k.to(dt), v.to(dt), attn_mask=mask, scale=sm_scale,
                                         enable_gqa=k.shape[1] < q.shape[1])
    return out.to(q.dtype)


def rope_tables(T, D, base=10000.0):
    """Cosines and sines of the angles t x theta_i, theta_i = base^(-2i/D), for every position t, as Pretraining in
    Practice's core computes them for its model."""
    theta = base ** (-torch.arange(0, D, 2, dtype=torch.float64) / D)
    angles = torch.arange(T, dtype=torch.float64)[:, None] * theta
    return angles.cos().float(), angles.sin().float()


def rotate(x, cos, sin):
    """RoPE: turn each pair (x[2i], x[2i+1]) of a head's vector at position t through the angle t x theta_i."""
    c, s = cos[:x.size(-2)], sin[:x.size(-2)]
    x1, x2 = x[..., 0::2], x[..., 1::2]
    return torch.stack((x1 * c - x2 * s, x1 * s + x2 * c), dim=-1).flatten(-2)


def explicit_attention(q, k, v, causal=True):
    """Materialize both scores and P. Backward saves P and, in the causal case, the Boolean mask."""
    s = q @ k.transpose(-1, -2) / math.sqrt(q.shape[-1])
    if causal:
        s = s.masked_fill(~attention_mask(q.shape[2], True, device=q.device), -float("inf"))
    return torch.softmax(s, dim=-1) @ v


def saved_bytes(fn, *args):
    """Run fn(*args) and count the bytes of the tensors autograd saves for the backward pass, each storage once,
    leaving out the storages of the arguments themselves (the caller holds those anyway). Returns (bytes, out)."""
    own = {a.untyped_storage().data_ptr() for a in args if isinstance(a, torch.Tensor)}
    seen = {}

    def pack(t):
        s = t.untyped_storage()
        if s.data_ptr() not in own:
            seen[s.data_ptr()] = s.nbytes()
        return t

    with torch.autograd.graph.saved_tensors_hooks(pack, lambda t: t):
        out = fn(*args)
    return sum(seen.values()), out


def flash_block_pairs(T, BM, BN, causal=True, window=0, span=None):
    """(query block, key block) pairs the forward kernel computes, by the same bounds as its loop; span (2, T) is
    one row of doc_spans. T x T over BM x BN tiles if nothing is masked."""
    pairs = 0
    for m in range(triton.cdiv(T, BM)):
        lo, hi = 0, T
        if causal:
            hi = min((m + 1) * BM, T)
        if window:
            lo = max(m * BM - window + 1, 0)
        if span is not None:
            rows = slice(m * BM, min((m + 1) * BM, T))
            lo, hi = max(lo, int(span[0, rows].min())), min(hi, int(span[1, rows].max()))
        pairs += len(range(lo // BN * BN, hi, BN))
    return pairs


def nonempty_tiles(mask, BM, BN):
    """BM x BN tiles of a dense (T, T) mask that hold at least one visible pair: the fewest a kernel can compute."""
    T = mask.shape[-1]
    return sum(bool(mask[i:i + BM, j:j + BN].any()) for i in range(0, T, BM) for j in range(0, T, BN))


def attention_flops(B, H, T, D, causal=True):
    """FLOPs of the two products QK^T and PV over the pairs the mask allows (T(T+1)/2 per head if causal)."""
    pairs = T * (T + 1) // 2 if causal else T * T
    return 4 * B * H * pairs * D


def attention_bytes(B, H, H_kv, T, D, elem, naive=False):
    """Forward traffic: read Q, K, V and write O once, and one fp32 log-sum-exp per query. A naive kernel also
    writes the T x T scores, reads them for the softmax, writes the probabilities and reads them again for PV."""
    n = (2 * B * H + 2 * B * H_kv) * T * D * elem + 4 * B * H * T
    return n + (4 * B * H * T * T * elem if naive else 0)


def attention_bwd_bytes(B, H, H_kv, T, D, elem):
    """Backward traffic of the three kernels, each reading its inputs once (the L2 cache serving every re-read):
    the preprocess reads O and dO and writes D; dK/dV reads Q, dO, K, V, L and D and writes dK and dV; dQ reads
    Q, dO, K, V, L and D and writes dQ. L and D are fp32, one per query."""
    x, kv, row = B * H * T * D * elem, B * H_kv * T * D * elem, 4 * B * H * T
    return (2 * x + row) + (2 * x + 2 * kv + 2 * row + 2 * kv) + (2 * x + 2 * kv + 2 * row + x)




# ---------------------------------------------------------------------------------------------- the run

def grads(fn, dout, *inputs):
    """fn's output and its gradients with respect to each input, for the output gradient dout."""
    inputs = [t.detach().clone().requires_grad_() for t in inputs]
    out = fn(*inputs)
    out.backward(dout)
    return out.detach(), [t.grad for t in inputs]


def worst(got, ref):
    """The largest error of several tensors against their references, relative to the largest reference value."""
    scale = max(r.abs().max().item() for r in ref)
    errors = [(g.double() - r.double()).abs().max() for g, r in zip(got, ref, strict=True)]
    if not all(torch.isfinite(e) for e in errors):
        return float("inf")
    return max(errors).item() / (scale or 1.0)


torch.manual_seed(0)
B, H, H_kv, T, D = 1, 4, 2, 100, 32
print(f"1. Gradients against PyTorch autograd through scaled_dot_product_attention: B {B}, {H} query heads sharing "
      f"{H_kv} key-value heads, T {T}, D {D}, blocks of 32")
for dt, tol, tol_name in ((torch.float32, 1e-5, "1e-5"), (torch.float16, 2 ** -9, "2^-9")):
    for causal in (False, True):
        q, k, v = torch.randn(B, H, T, D).to(dt), torch.randn(B, H_kv, T, D).to(dt), torch.randn(B, H_kv, T, D).to(dt)
        dout = torch.randn(B, H, T, D).to(dt)
        _, got = grads(lambda q, k, v: flash_attention(q, k, v, causal, BM=32, BN=32), dout, q, k, v)
        _, ref = grads(lambda q, k, v: attention_ref(q, k, v, causal), dout.float(), q.float(), k.float(), v.float())
        e = worst(got, ref)
        print(f"   {str(dt)[6:]}, {'causal' if causal else 'not causal':10s} dq, dk and dv within {e:.1e} of the largest "
              f"gradient; within {tol_name}: {e <= tol}")
q, k, v = (torch.randn(B, H, T, D, requires_grad=True) for _ in range(3))
saved = {"explicit attention": saved_bytes(explicit_attention, q, k, v)[0],
         "this kernel": saved_bytes(lambda q, k, v: flash_attention(q, k, v, True, BM=32, BN=32), q, k, v)[0],
         "PyTorch's kernel on this CPU": saved_bytes(lambda q, k, v: F.scaled_dot_product_attention(
             q, k, v, is_causal=True), q, k, v)[0]}
print(f"   saved for the backward pass beyond q, k and v (fp32, {H} heads, causal), in bytes; P alone is "
      f"{B * H * T * T * 4:,}, o and the log-sum-exp {B * H * T * (D + 1) * 4:,}")
for label, n in saved.items():
    print(f"     {label:29s} {n:7,}")

print("2. gradcheck in float64, fast mode (one random direction): 2 query heads sharing 1 key-value head, T 24, "
      "blocks of 16")
q, k, v = (torch.randn(1, 2, 24, 16, dtype=torch.float64) for _ in range(3))
k, v = k[:, :1], v[:, :1]
for label, options in (("causal", {}),
                       ("causal, two documents, a window of 8 and RoPE",
                        dict(doc=torch.tensor([[0] * 10 + [1] * 14]), window=8, rope=rope_tables(24, 16)))):
    ok = torch.autograd.gradcheck(lambda q, k, v: flash_attention(q, k, v, True, BM=16, BN=16, **options),
                                  tuple(t.clone().requires_grad_() for t in (q, k, v)), fast_mode=True)
    print(f"   {label}: {ok}")

B = 2
doc = torch.stack([torch.repeat_interleave(torch.arange(3), torch.tensor([30, 45, 25])),
                   torch.repeat_interleave(torch.arange(2), torch.tensor([60, 40]))])
print(f"3. Masks against a dense mask: B {B}, {H}/{H_kv} heads, T {T}, D {D}, blocks of 32, fp32; documents of 30, "
      "45 and 25 tokens in one row and 60 and 40 in the other")
for label, causal, d, window in (("causal, documents", True, doc, 0), ("not causal, documents", False, doc, 0),
                                 ("causal, window 24", True, None, 24), ("causal, documents, window 24", True, doc, 24)):
    q, k, v = torch.randn(B, H, T, D), torch.randn(B, H_kv, T, D), torch.randn(B, H_kv, T, D)
    dout = torch.randn(B, H, T, D)
    o, got = grads(lambda q, k, v: flash_attention(q, k, v, causal, doc=d, window=window, BM=32, BN=32), dout, q, k, v)
    r, ref = grads(lambda q, k, v: attention_ref(q, k, v, causal, doc=d, window=window), dout, q, k, v)
    eo, eg = worst([o], [r]), worst(got, ref)
    pairs = sum(flash_block_pairs(T, 32, 32, causal, window, None if d is None else doc_spans(d)[i]) for i in range(B))
    print(f"   {label:28s} output {eo:.1e}, gradients {eg:.1e}; within 1e-5: {max(eo, eg) <= 1e-5}; tile pairs per "
          f"head pair of rows {pairs} of {B * flash_block_pairs(T, 32, 32, causal)}")
T1, lengths = 1024, [300, 200, 400, 124]
doc1 = torch.repeat_interleave(torch.arange(4), torch.tensor(lengths))[None]
mask1, span1 = attention_mask(T1, True, doc1)[0], doc_spans(doc1)[0]
print(f"   one row of T {T1:,} holding documents of {', '.join(map(str, lengths))} tokens, causal:")
for bs in (128, 64):
    print(f"     blocks of {bs:3d}: {flash_block_pairs(T1, bs, bs):3d} tile pairs without the document mask; with it the "
          f"kernel computes {flash_block_pairs(T1, bs, bs, True, 0, span1)}, and {nonempty_tiles(mask1, bs, bs)} "
          "tiles hold a visible pair")
from torch.nn.attention.flex_attention import create_block_mask

block_mask = create_block_mask(lambda b, h, q_idx, kv_idx: (q_idx >= kv_idx) & (doc1[0, q_idx] == doc1[0, kv_idx]),
                               None, None, T1, T1, device="cpu")
print(f"     PyTorch's FlexAttention, BlockMask of {block_mask.BLOCK_SIZE[0]} x {block_mask.BLOCK_SIZE[1]}: "
      f"{block_mask.kv_num_blocks.sum().item()} partial and {block_mask.full_kv_num_blocks.sum().item()} full tiles")
within, causal_pairs = sum(n * (n + 1) // 2 for n in lengths), T1 * (T1 + 1) // 2
print(f"     query-key pairs inside documents: {within:,} of {causal_pairs:,}, {within / causal_pairs:.1%}")
T2, W = 32768, 4096
window_pairs = W * (W + 1) // 2 + (T2 - W) * W
print(f"   T {T2:,}, a window of {W:,}, blocks of 128: {flash_block_pairs(T2, 128, 128, True, W):,} of "
      f"{flash_block_pairs(T2, 128, 128):,} tile pairs; {window_pairs / (T2 * (T2 + 1) // 2):.1%} of the causal pairs")

B = 1
cos, sin = rope_tables(T, D)
q, k, v = torch.randn(B, H, T, D), torch.randn(B, H_kv, T, D), torch.randn(B, H_kv, T, D)
dout = torch.randn(B, H, T, D)
o, got = grads(lambda q, k, v: flash_attention(q, k, v, True, rope=(cos, sin), BM=32, BN=32), dout, q, k, v)
r, ref = grads(lambda q, k, v: attention_ref(rotate(q, cos, sin), rotate(k, cos, sin), v, True), dout, q, k, v)
eo, eg = worst([o], [r]), worst(got, ref)
print(f"4. RoPE inside the kernel against RoPE applied first: B {B}, {H}/{H_kv} heads, T {T}, D {D}, causal, fp32")
print(f"   output {eo:.1e}, dq, dk and dv {eg:.1e} of the largest value; within 1e-5: {max(eo, eg) <= 1e-5}")
```
```output
1. Gradients against PyTorch autograd through scaled_dot_product_attention: B 1, 4 query heads sharing 2 key-value heads, T 100, D 32, blocks of 32
   float32, not causal dq, dk and dv within 1.2e-06 of the largest gradient; within 1e-5: True
   float32, causal     dq, dk and dv within 4.0e-07 of the largest gradient; within 1e-5: True
   float16, not causal dq, dk and dv within 4.2e-04 of the largest gradient; within 2^-9: True
   float16, causal     dq, dk and dv within 6.2e-04 of the largest gradient; within 2^-9: True
   saved for the backward pass beyond q, k and v (fp32, 4 heads, causal), in bytes; P alone is 160,000, o and the log-sum-exp 52,800
     explicit attention            170,000
     this kernel                    52,800
     PyTorch's kernel on this CPU   52,800
2. gradcheck in float64, fast mode (one random direction): 2 query heads sharing 1 key-value head, T 24, blocks of 16
   causal: True
   causal, two documents, a window of 8 and RoPE: True
3. Masks against a dense mask: B 2, 4/2 heads, T 100, D 32, blocks of 32, fp32; documents of 30, 45 and 25 tokens in one row and 60 and 40 in the other
   causal, documents            output 2.4e-07, gradients 3.5e-07; within 1e-5: True; tile pairs per head pair of rows 16 of 20
   not causal, documents        output 5.2e-07, gradients 6.7e-07; within 1e-5: True; tile pairs per head pair of rows 24 of 32
   causal, window 24            output 1.8e-07, gradients 2.8e-07; within 1e-5: True; tile pairs per head pair of rows 14 of 20
   causal, documents, window 24 output 1.6e-07, gradients 3.0e-07; within 1e-5: True; tile pairs per head pair of rows 14 of 20
   one row of T 1,024 holding documents of 300, 200, 400, 124 tokens, causal:
     blocks of 128:  36 tile pairs without the document mask; with it the kernel computes 22, and 22 tiles hold a visible pair
     blocks of  64: 136 tile pairs without the document mask; with it the kernel computes 61, and 61 tiles hold a visible pair
     PyTorch's FlexAttention, BlockMask of 128 x 128: 18 partial and 4 full tiles
     query-key pairs inside documents: 153,200 of 524,800, 29.2%
   T 32,768, a window of 4,096, blocks of 128: 7,920 of 32,896 tile pairs; 23.4% of the causal pairs
4. RoPE inside the kernel against RoPE applied first: B 1, 4/2 heads, T 100, D 32, causal, fp32
   output 1.5e-07, dq, dk and dv 3.5e-07 of the largest value; within 1e-5: True
```
```python
GPUS = {   # H100 SXM: HBM3 bandwidth (bytes/s) and dense bf16 tensor-core FLOP/s, as in Pretraining in Practice
    "H100": {"bandwidth": 3.35e12, "flops": 989e12},
}


def roofline(nbytes, flops=0, gpu="H100"):
    """The least time a kernel can take: its bytes at full memory bandwidth or its FLOPs at the full tensor-core
    rate, whichever is longer. Elementwise FLOPs run on the ordinary cores, but such kernels are memory-bound."""
    g = GPUS[gpu]
    memory, compute = nbytes / g["bandwidth"], flops / g["flops"]
    return {"seconds": max(memory, compute), "memory_s": memory, "compute_s": compute,
            "bound": "memory" if memory >= compute else "compute", "intensity": flops / nbytes}


B, H, T, D = 64, 12, 1024, 64   # the 124M model: one micro-batch of Pretraining in Practice's plan, one layer
print(f"5. One attention layer of the 124M model on an H100's roofline: {B} sequences of {T:,} tokens, {H} heads of "
      f"{D}, causal, bf16")
products = {k.fn.__name__: inspect.getsource(k.fn).count("tl.dot(")
            for k in (flash_fwd_kernel, flash_bwd_dkdv_kernel, flash_bwd_dq_kernel)}
print("   matrix products per tile pair, counted in the source:",
      ", ".join(f"{name} {n}" for name, n in products.items()))
fwd = attention_flops(B, H, T, D)
per_product = fwd // 2
passes = {"forward": (fwd, attention_bytes(B, H, H, T, D, 2)),
          "backward": (7 * per_product, attention_bwd_bytes(B, H, H, T, D, 2))}
print("               GFLOP  x fwd        MB  FLOP/byte  compute us  memory us  roofline")
times = {}
for label, (flops, nbytes) in passes.items():
    r = roofline(nbytes, flops)
    times[label] = r["seconds"]
    print(f"   {label:9s} {flops / 1e9:7.1f} {flops / fwd:6.1f} {nbytes / 1e6:9,.1f} {r['intensity']:10.0f} "
          f"{r['compute_s'] * 1e6:11.1f} {r['memory_s'] * 1e6:10.1f}  {r['bound']}-bound")
print(f"   FlashAttention-2's count for the backward pass, 5 products: {5 * per_product / 1e9:.1f} GFLOP, "
      f"{5 * per_product / fwd} x the forward, {5 * per_product / GPUS['H100']['flops'] * 1e6:.1f} us of compute")
step = 12 * (times["forward"] + times["backward"])
print(f"   12 layers, forward and backward: {step * 1e3:.2f} ms, {step / 0.142:.1%} of the plan's 0.142 s step; the "
      f"H100's ridge is {GPUS['H100']['flops'] / GPUS['H100']['bandwidth']:.0f} FLOP per byte")
print(f"   P kept for the backward pass in bf16: {B * H * T * T * 2 / 2**30:.1f} GiB per layer; the log-sum-exp: "
      f"{4 * B * H * T / 2**20:.0f} MiB")
pairs = flash_block_pairs(T, 128, 128)
print(f"   dQ by atomics, blocks of 128: {pairs} tile pairs per head, so each dQ entry receives "
      f"{pairs * 128 / T} fp32 additions on average")

torch.manual_seed(1)
ds, k = torch.randn(T, T) / 100, torch.randn(T, D)   # one head's dS and K, fp32
parts = [ds[:, j:j + 128] @ k[j:j + 128] for j in range(0, T, 128)]   # the 8 key blocks' contributions to dQ
dq_in_order, dq_shuffled = torch.zeros(T, D), torch.zeros(T, D)
for j in range(len(parts)):
    dq_in_order += parts[j]
for j in torch.randperm(len(parts), generator=torch.Generator().manual_seed(2)).tolist():
    dq_shuffled += parts[j]
differ = (dq_in_order != dq_shuffled).sum().item()
print(f"   the 8 contributions to one head's dQ added in two orders, fp32: {differ:,} of {T * D:,} entries differ "
      f"({differ / (T * D):.0%}), by up to {(dq_in_order - dq_shuffled).abs().max().item():.1e}")
rope_pass = 4 * B * H * T * D * 2   # a separate RoPE kernel reads q and k and writes them turned; its backward, the same
print(f"   RoPE as a separate kernel: {rope_pass / 2**20:.0f} MiB per pass, {roofline(rope_pass)['seconds'] * 1e6:.1f} us; "
      f"forward and backward over 12 layers {24 * roofline(rope_pass)['seconds'] * 1e3:.2f} ms")
```
```output
5. One attention layer of the 124M model on an H100's roofline: 64 sequences of 1,024 tokens, 12 heads of 64, causal, bf16
   matrix products per tile pair, counted in the source: flash_fwd_kernel 2, flash_bwd_dkdv_kernel 4, flash_bwd_dq_kernel 3
               GFLOP  x fwd        MB  FLOP/byte  compute us  memory us  roofline
   forward     103.2    1.0     405.8        254       104.3      121.1  memory-bound
   backward    361.1    3.5   1,324.4        273       365.1      395.3  memory-bound
   FlashAttention-2's count for the backward pass, 5 products: 257.9 GFLOP, 2.5 x the forward, 260.8 us of compute
   12 layers, forward and backward: 6.20 ms, 4.4% of the plan's 0.142 s step; the H100's ridge is 295 FLOP per byte
   P kept for the backward pass in bf16: 1.5 GiB per layer; the log-sum-exp: 3 MiB
   dQ by atomics, blocks of 128: 36 tile pairs per head, so each dQ entry receives 4.5 fp32 additions on average
   the 8 contributions to one head's dQ added in two orders, fp32: 40,413 of 65,536 entries differ (62%), by up to 2.4e-07
   RoPE as a separate kernel: 384 MiB per pass, 120.2 us; forward and backward over 12 layers 2.88 ms
```
```python
# ------------------------------------------------------------------------- compiling for a GPU we do not have

TARGETS = {   # name: (backend, architecture, threads per warp)
    "sm_80": ("cuda", 80, 32),        # A100
    "sm_90": ("cuda", 90, 32),        # H100
    "sm_100": ("cuda", 100, 32),      # B200
    "gfx942": ("hip", "gfx942", 64),  # MI300X
}

_COMPILE = r"""
import base64, importlib.util, json, sys
import triton, triton.language as tl
from triton.compiler import ASTSource
from triton.backends.compiler import GPUTarget
job = json.load(sys.stdin)
spec = importlib.util.spec_from_file_location("kernel_source", job["path"])
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
constexprs = {k: tl.dtype(v["dtype"]) if isinstance(v, dict) else v for k, v in job["constexprs"].items()}
attrs = {(i,): [["tt.divisibility", 16]] for i in job["divisible"]}
src = ASTSource(fn=getattr(module, job["name"]), signature=job["signature"], constexprs=constexprs, attrs=attrs)
kernel = triton.compile(src, target=GPUTarget(*job["target"]), options=job["options"])
asm = {k: v if isinstance(v, str) else base64.b64encode(v).decode() for k, v in kernel.asm.items()}
meta = {k: v for k, v in kernel.metadata._asdict().items() if isinstance(v, (bool, int, float, str))}
json.dump({"asm": asm, "metadata": meta}, sys.stdout)
"""


def compile_for(kernel, target, signature, constexprs=None, num_warps=4, num_stages=3, aligned=(), helpers=()):
    """Compile a @triton.jit kernel for a GPU this machine does not have. target is a key of TARGETS; signature
    maps each runtime argument to its type ("*fp16" for a pointer to fp16, "i32", "fp32"); constexprs gives the
    tl.constexpr arguments and any other argument to fix at compile time; helpers are the @triton.jit functions
    the kernel calls. Triton's launcher fixes an integer argument equal to 1 (a unit stride, say) at compile time
    and marks one that is a multiple of 16, which lets it vectorise: pass the first in constexprs and name the
    second in `aligned` to get the code a GPU would run. Pointers are taken to be 16-byte aligned, as PyTorch's
    tensors are. Returns .asm (each stage's text; the binary as bytes) and .metadata (shared memory, warps, ...).

    The compiler runs in a fresh Python process without TRITON_INTERPRET: Triton builds its own library functions
    (tl.sum, tl.max, tl.zeros) for the interpreter or for the compiler when it is imported, not both. That process
    compiles from scratch, ignoring Triton's on-disk cache (which would hide a failure), and leaves source line
    numbers out of the PTX, so the text does not depend on where the file is."""
    constexprs = dict(constexprs or {})
    params = inspect.signature(kernel.fn).parameters
    sig = {name: "constexpr" if p.annotation is tl.constexpr or name in constexprs else signature[name]
           for name, p in params.items()}
    divisible = [i for i, name in enumerate(params) if sig[name].startswith("*") or name in aligned]
    source = "\n\n\n".join(textwrap.dedent(inspect.getsource(k.fn)) for k in (*helpers, kernel))
    with tempfile.TemporaryDirectory() as work:
        path = os.path.join(work, "kernel_source.py")
        with open(path, "w") as f:
            f.write("import triton\nimport triton.language as tl\n\n\n" + source)
        job = {"path": path, "name": kernel.fn.__name__, "signature": sig, "divisible": divisible,
               "constexprs": {k: {"dtype": v.name} if isinstance(v, tl.dtype) else v for k, v in constexprs.items()},
               "target": TARGETS[target], "options": {"num_warps": num_warps, "num_stages": num_stages}}
        env = {k: v for k, v in os.environ.items() if k != "TRITON_INTERPRET"}
        env.update(TRITON_ALWAYS_COMPILE="1", TRITON_DISABLE_LINE_INFO="1")
        flags = ["-s"] if sys.flags.no_user_site else []
        run = subprocess.run([sys.executable, *flags, "-c", _COMPILE], input=json.dumps(job), env=env, cwd=work,
                             capture_output=True, text=True)
    if run.returncode != 0:
        raise RuntimeError(f"compiling {kernel.fn.__name__} for {target} failed:\n{run.stderr[-3000:]}")
    out = json.loads(run.stdout)
    asm = {k: base64.b64decode(v) if k in ("cubin", "hsaco") else v for k, v in out["asm"].items()}
    return SimpleNamespace(target=target, asm=asm, metadata=SimpleNamespace(**out["metadata"]))


def count_instructions(code, mnemonic):
    """Instructions in PTX or AMDGCN text whose opcode starts with `mnemonic` ("ld.global.v4" counts
    ld.global.v4.b32; "mma.sync" counts every mma.sync.aligned... form). A predicate (@%p1) is skipped."""
    n = 0
    for line in code.splitlines():
        words = line.split()
        if words and words[0].startswith("@"):
            words = words[1:]
        n += bool(words) and words[0].rstrip(";").startswith(mnemonic)
    return n


def compiled_facts(compiled, count=("ld.global.v4", "mma.sync", "wgmma.mma_async", "cp.async", "ldmatrix")):
    """Facts about compiled code that do not need a GPU to read: the stages, instruction counts, the shared
    memory Triton allocates per program (metadata.shared), and registers and stack or scratch bytes per thread,
    from cuobjdump -res-usage on the cubin (NVIDIA) or the assembler's notes in the AMDGCN text (AMD)."""
    m = compiled.metadata
    facts = {"target": compiled.target, "stages": list(compiled.asm), "num_warps": m.num_warps,
             "num_stages": m.num_stages, "shared": m.shared}
    code = compiled.asm.get("ptx") or compiled.asm["amdgcn"]
    facts["count"] = {mnemonic: count_instructions(code, mnemonic) for mnemonic in count}
    if "cubin" in compiled.asm:
        tool = os.path.join(os.path.dirname(triton.__file__), "backends", "nvidia", "bin", "cuobjdump")
        with tempfile.NamedTemporaryFile(suffix=".cubin") as f:
            f.write(compiled.asm["cubin"])
            f.flush()
            usage = subprocess.run([tool, "-res-usage", f.name], capture_output=True, text=True, check=True).stdout
        facts["registers"] = int(re.search(r"REG:(\d+)", usage).group(1))
        facts["spill_bytes"] = int(re.search(r"STACK:(\d+)", usage).group(1))   # stack frame size, a spill indicator
    else:
        facts["registers"] = int(re.search(r"; NumVgprs: (\d+)", code).group(1))
        facts["spill_bytes"] = int(re.search(r"; ScratchSize: (\d+)", code).group(1))
        facts["occupancy"] = int(re.search(r"; Occupancy: (\d+)", code).group(1))   # waves per SIMD
    return facts



NVIDIA_BIN = os.path.join(os.path.dirname(triton.__file__), "backends", "nvidia", "bin")   # ptxas, cuobjdump, nvdisasm


def sass(compiled):
    """The cubin's machine code (SASS), disassembled by the cuobjdump that ships with Triton."""
    with tempfile.NamedTemporaryFile(suffix=".cubin") as f:
        f.write(compiled.asm["cubin"])
        f.flush()
        run = subprocess.run([os.path.join(NVIDIA_BIN, "cuobjdump"), "-sass", f.name], capture_output=True, text=True,
                             check=True)   # for sm_80 it also warns, on stderr, about the disassembler's format
    return run.stdout


def spills_in_inner_loop(code):
    """Local-memory stores (STL) and loads (LDL) of a SASS listing: in all, and inside the innermost loop, the
    shortest stretch of code that a backward branch (BRA to an earlier address) jumps back over."""
    listing = [(int(a, 16), op) for a, op in re.findall(r"^\s*/\*([0-9a-f]+)\*/\s+(?:@!?U?P[T0-9]+\s+)?([A-Z0-9_]+)",
                                                        code, flags=re.M)]
    jumps = [(int(t, 16), int(a, 16)) for a, t in re.findall(r"/\*([0-9a-f]+)\*/\s+(?:@!?U?P[T0-9]+\s+)?BRA[^;]*?"
                                                              r"(0x[0-9a-f]+)", code) if int(t, 16) < int(a, 16)]
    start, end = min(jumps, key=lambda j: j[1] - j[0])
    loop = [op for a, op in listing if start <= a <= end]
    ops = [op for a, op in listing]
    return {"STL": ops.count("STL"), "LDL": ops.count("LDL"), "loop": len(loop), "loop STL": loop.count("STL"),
            "loop LDL": loop.count("LDL")}


SM = {   # per streaming multiprocessor: 32-bit registers, resident warps and blocks, shared memory (all, and per block)
    "A100": {"registers": 65536, "warps": 64, "blocks": 32, "shared": 164 * 1024, "shared_per_block": 166912},
    "H100": {"registers": 65536, "warps": 64, "blocks": 32, "shared": 228 * 1024, "shared_per_block": 232448},
}


def programs_per_sm(gpu, registers, shared, num_warps):
    """Programs (thread blocks) of a compiled kernel resident on one SM, and the limits that bind, by the rules of
    cudaOccMaxActiveBlocksPerMultiprocessor in NVIDIA's cuda_occupancy.h (shipped with Triton): registers go to whole
    warps in units of 256, from 4 sub-partitions that each hold a quarter of the SM's registers; each program's shared
    memory gets 1,024 bytes more, reserved by the driver, and is rounded up to a multiple of 128 bytes."""
    g = SM[gpu]
    per_warp = -(-registers * 32 // 256) * 256
    fits = registers <= 255 and per_warp * -(-num_warps // 4) * 4 <= g["registers"]
    limits = {"registers": g["registers"] // 4 // per_warp * 4 // num_warps if fits else 0,
              "shared memory": g["shared"] // (-(-(shared + 1024) // 128) * 128) if shared <= g["shared_per_block"] else 0,
              "warps": g["warps"] // num_warps,
              "blocks": g["blocks"]}
    n = min(limits.values())
    return n, [name for name, value in limits.items() if value == n]


# Seven compiles, four at a time (each runs in its own process): bf16 data, fp32 arithmetic, 8 warps, 3 stages.
bf16 = lambda *names: {name: "*bf16" for name in names}
rows = dict(lse_ptr="*fp32", delta_ptr="*fp32", n_heads="i32", group="i32", T="i32", sm_scale="fp32")
sigs = {flash_fwd_kernel: dict(bf16("q_ptr", "k_ptr", "v_ptr", "o_ptr"), **rows),
        flash_bwd_dkdv_kernel: dict(bf16("q_ptr", "k_ptr", "v_ptr", "do_ptr", "dk_ptr", "dv_ptr"), **rows),
        flash_bwd_dq_kernel: dict(bf16("q_ptr", "k_ptr", "v_ptr", "do_ptr", "dq_ptr"), **rows)}
plain = {"span_ptr": None, "cos_ptr": None, "sin_ptr": None, "CAUSAL": True, "HAS_DOC": False, "WINDOW": 0,
         "ROPE": False, "ACC": tl.float32, "DOT": tl.bfloat16}
with_rope = {k: v for k, v in plain.items() if k not in ("cos_ptr", "sin_ptr")} | {"ROPE": True}
jobs = {   # (label, target): kernel and compile-time arguments
    ("forward 128 x 64", "sm_80"): (flash_fwd_kernel, plain | dict(D=128, BM=128, BN=64)),
    ("dK/dV 32 x 128", "sm_80"): (flash_bwd_dkdv_kernel, plain | dict(D=128, BM=32, BN=128)),
    ("dK/dV 32 x 128", "sm_90"): (flash_bwd_dkdv_kernel, plain | dict(D=128, BM=32, BN=128)),
    ("dQ 128 x 32", "sm_80"): (flash_bwd_dq_kernel, plain | dict(D=128, BM=128, BN=32)),
    ("dK/dV, D 64", "sm_80"): (flash_bwd_dkdv_kernel, plain | dict(D=64, BM=32, BN=128)),
    ("dK/dV, BN 64", "sm_80"): (flash_bwd_dkdv_kernel, plain | dict(D=128, BM=32, BN=64)),
    ("dK/dV with RoPE", "sm_80"): (flash_bwd_dkdv_kernel, with_rope | dict(D=128, BM=32, BN=128)),
}
with ThreadPoolExecutor(4) as pool:
    futures = {job: pool.submit(compile_for, kernel, job[1], sigs[kernel] | dict(cos_ptr="*fp32", sin_ptr="*fp32"),
                                consts, num_warps=8, num_stages=3, aligned=("T",), helpers=(rope,))
               for job, (kernel, consts) in jobs.items()}
    built = {job: future.result() for job, future in futures.items()}

print("6. The kernels compiled for the A100 (sm_80) and the H100 (sm_90): bf16, D 128 unless stated, 8 warps, 3 stages")
print("   kernel, BM x BN     target  registers  stack B  shared bytes  tensor-core instructions  STL  LDL  in loop")
facts = {}
for (label, target), c in built.items():
    f = facts[label, target] = compiled_facts(c)
    s = spills_in_inner_loop(sass(c))
    mma = f"{f['count']['mma.sync']} mma.sync" if target == "sm_80" else f"{f['count']['wgmma.mma_async']} wgmma"
    print(f"   {label:19s} {target:6s} {f['registers']:10d} {f['spill_bytes']:8,d} {f['shared']:13,d}  {mma:24s} "
          f"{s['STL']:4d} {s['LDL']:4d}  {s['loop STL']}+{s['loop LDL']} of {s['loop']:,}")
print("   products per tile pair from the A100's code, mma.sync per thread x 8 warps x 2 x 16 x 8 x 16 FLOPs / (2 BM BN D):")
for label in ("forward 128 x 64", "dK/dV 32 x 128", "dQ 128 x 32"):
    consts, ptx = jobs[label, "sm_80"][1], built[label, "sm_80"].asm["ptx"]
    shapes = sorted(set(re.findall(r"mma\.sync\.aligned\.(m\d+n\d+k\d+)", ptx)))
    products = facts[label, "sm_80"]["count"]["mma.sync"] * 8 * 2 * 16 * 8 * 16 / (2 * consts["BM"] * consts["BN"] * 128)
    print(f"     {label:17s} {products:.0f} (shapes: {', '.join(shapes)})")
layouts = {label: re.search(r"nvidia_mma<\{.*?warpsPerCTA = (\[\d+, \d+\])", built[label, "sm_80"].asm["ttgir"]).group(1)
           for label in ("dK/dV 32 x 128", "dK/dV, BN 64")}
print("   dK/dV, how the 8 warps share each product's output (warpsPerCTA in the Triton GPU IR): "
      + ", ".join(f"{label} {layout}" for label, layout in layouts.items()))
ptx = built["dK/dV 32 x 128", "sm_90"].asm["ptx"]
operands = re.findall(r"wgmma\.mma_async\.\S+\s+\{[^}]*\},\s*(\{|%rd)", ptx)
print(f"   H100 dK/dV: {operands.count('%rd')} of {len(operands)} wgmma read both operands from shared memory through "
      f"descriptors, {operands.count('{')} read one from registers")
for gpu, target in (("A100", "sm_80"), ("H100", "sm_90")):
    f = facts["dK/dV 32 x 128", target]
    n, limits = programs_per_sm(gpu, f["registers"], f["shared"], 8)
    print(f"   dK/dV on the {gpu}: {n} program per SM, {n * 8} of 64 warps, limited by {' and '.join(limits)}")
```
```output
6. The kernels compiled for the A100 (sm_80) and the H100 (sm_90): bf16, D 128 unless stated, 8 warps, 3 stages
   kernel, BM x BN     target  registers  stack B  shared bytes  tensor-core instructions  STL  LDL  in loop
   forward 128 x 64    sm_80         209        0        98,304  128 mma.sync                0    0  0+0 of 780
   dK/dV 32 x 128      sm_80         255       64        98,816  128 mma.sync               16   16  0+0 of 477
   dK/dV 32 x 128      sm_90         251        0       115,200  20 wgmma                    0    0  0+0 of 366
   dQ 128 x 32         sm_80         200        0        98,304  96 mma.sync                 0    0  0+0 of 422
   dK/dV, D 64         sm_80         213        0        49,664  64 mma.sync                 0    0  0+0 of 336
   dK/dV, BN 64        sm_80         202        0        70,144  96 mma.sync                 0    0  0+0 of 431
   dK/dV with RoPE     sm_80         255    1,016       139,776  128 mma.sync              275  275  80+101 of 1,691
   products per tile pair from the A100's code, mma.sync per thread x 8 warps x 2 x 16 x 8 x 16 FLOPs / (2 BM BN D):
     forward 128 x 64  2 (shapes: m16n8k16)
     dK/dV 32 x 128    4 (shapes: m16n8k16)
     dQ 128 x 32       3 (shapes: m16n8k16)
   dK/dV, how the 8 warps share each product's output (warpsPerCTA in the Triton GPU IR): dK/dV 32 x 128 [8, 1], dK/dV, BN 64 [1, 8]
   H100 dK/dV: 16 of 20 wgmma read both operands from shared memory through descriptors, 4 read one from registers
   dK/dV on the A100: 1 program per SM, 8 of 64 warps, limited by registers and shared memory
   dK/dV on the H100: 1 program per SM, 8 of 64 warps, limited by registers
```
:::

这里用三个梯度张量中的最大绝对误差除以三个参照梯度的绝对值最大值。解释器下，fp32 的比值约为 $10^{-6}$，fp16 则小于 $2^{-9}$。这些观测值不能作为逐元素的误差界。归约顺序、指数运算和舍入都会影响结果，包括保存输出时、计算 $dV$ 前对 $P$ 以及计算 $dQ$ 和 $dK$ 前对 $dS$ 的舍入。GPU 上点积的精度还可能不同。各类头数相等时，本课 kernel 和这台 CPU 上的 SDPA 都额外保存 52,800 字节（输出 51,200，对数归一化常数 1,600）。显式注意力保存 170,000 字节（$P$ 占 160,000，布尔掩码占 10,000），分数矩阵只是临时量。快速模式的 `gradcheck` 检查投影，其中一例同时使用了掩码选项和 RoPE。示例的分块计数与稠密计数和 FlexAttention 一致。编译后每个分块对的乘积数与源码中的 2、4、3 相符。扫描 A100 指令时，只有融合 RoPE 的 dK/dV 版本在循环内发现了本地内存访问。

下面的可选脚本按 124M 模型的维度，对一批 8 个序列的前向和反向传播计时。请使用支持 bf16 的 CUDA GPU，在新进程中先设置 `TRITON_INTERPRET=0` 再导入 Triton，只复制第一个代码块运行部分之前的导入语句和定义。PyTorch 在运行时选择 SDPA 后端。脚本复用计算图，清空输入梯度，按统一的 2.5 倍口径报告反向吞吐量，尽管本实现的反向乘积数为前向的 3.5 倍。这里的分块尚未调优，也没有实际运行计时脚本。测量和调优见模块 9。

```python norun
# Run with TRITON_INTERPRET=0 after the imports and definitions of the first block, before its run section.
import torch
import triton

torch.manual_seed(0)
B, H, T, D = 8, 12, 1024, 64           # the 124M model's attention for 8 sequences
q, k, v = (torch.randn(B, H, T, D, device="cuda", dtype=torch.bfloat16, requires_grad=True) for _ in range(3))
do = torch.randn_like(q)
fwd = attention_flops(B, H, T, D)
for label, fn in (("this lesson's kernels", lambda: flash_attention(q, k, v, True, BM=64, BN=64)),
                  ("PyTorch SDPA", lambda: torch.nn.functional.scaled_dot_product_attention(
            q, k, v, is_causal=True))):
    o = fn()
    ms_f = triton.testing.do_bench(fn, return_mode="median")
    ms_b = triton.testing.do_bench(lambda: o.backward(do, retain_graph=True), grad_to_none=(q, k, v),
                                   return_mode="median")
    print(f"{label:23s} forward {ms_f * 1e3:6.1f} us, {fwd / ms_f / 1e9:5.1f} TFLOP/s; backward {ms_b * 1e3:6.1f} us, "
          f"{2.5 * fwd / ms_b / 1e9:5.1f} TFLOP/s by FlashAttention-2's count")
```

## 本站相关内容 {#elsewhere}

[AI 系统，模块 5](../ai-systems/module_05_ZH.html#flash) 计算 FlashAttention 在内存流量上节省了什么，[它的模块 4](../ai-systems/module_04_ZH.html#occupancy) 计算占用率。[预训练实战，模块 3](../pretrain/module_03_ZH.html#measure) 在 MFU 中计入注意力的浮点运算次数，包括 FlashAttention-2 为反向传播所取的 2.5 倍，并[把融合注意力放进训练步](../pretrain/module_03_ZH.html#kernels)；[它的模块 9](../pretrain/module_09_ZH.html#memory-layout) 计算 124M 模型的一个块为反向传播保留了什么。[基础模型与预训练，模块 19](../llm/module_19_ZH.html#packing) 把多篇文档打包到同一行，并权衡支持文档掩码的证据；[它的模块 17](../llm/module_17_ZH.html#positions) 介绍 RoPE 和[分组查询注意力](../llm/module_17_ZH.html#mlp-attention)，[练习 17.1](../llm/module_17_ZH.html#ex-17-1) 计算 Mistral 窗口的规模。[AI 与大语言模型的数学基础，模块 15](../ai-maths/module_15_ZH.html#rope) 证明 RoPE 的偏移性质，[AI 系列模块 6](../ai/module_06_ZH.html#s10) 推导在线 softmax。在本系列中，模块 3 读取寄存器、溢出和占用率；模块 5 解释为什么浮点原子操作可能使 GPU 在不同次运行中产生不同结果；模块 7 编写前向传播；模块 9 在 GPU 上为这些 kernel 计时；模块 10 把它们注册到 PyTorch；模块 12 把它们放进 124M 模型。

## 练习 {#exercises}

:::: exercise 反向传播保留什么 {#ex-8-1} ★
Llama 3 8B 有 32 层，每层有 32 个宽 128 的查询头和 8 个键值头。对 bf16 下一个 8,192 个词元的序列：(a) $P$ 每层占多少字节？所有层共占多少？(b) 除了 $q$、$k$ 和 $v$，`FlashAttentionFunction` 每层还保留什么？(c) 预处理 kernel 每层读写什么？它在 H100 上的屋顶线时间是多少？(d) 保存 $L$ 而不是 $P$，使每个查询每个头的内存缩小为几分之一？
::: solution
(a) $32\times8{,}192^2\times2=4{,}294{,}967{,}296$ 字节，每层 4 GiB，32 层共 128 GiB，一个序列就超过了 H100 的 80 GB。分组查询注意力帮不上忙：$P$ 每个查询头一个矩阵。

(b) 输出 $o$，$32\times8{,}192\times128\times2$ 字节，即 64 MiB；以及 log-sum-exp，$4\times32\times8{,}192$ 字节，即 1 MiB。

(c) 它读 $O$ 和 $dO$，128 MiB，写 $D$，1 MiB：共 135,266,304 字节，以 3.35 TB/s 计需 40.4 µs。

(d) $P$ 的一行占 $8{,}192\times2=16{,}384$ 字节，$L$ 占 4 字节：相差 4,096 倍，即 $T/2$。
```check
P1_ = 32*8192**2*2
same(P1_, 4294967296)
same(Rational(P1_, 2**30), 4)
same(32*4, 128)
holds(128*2**30 > 80*10**9)
same(Rational(32*8192*128*2, 2**20), 64)
same(Rational(4*32*8192, 2**20), 1)
pre_ = 2*32*8192*128*2 + 4*32*8192
same(pre_, 135266304)
same(Rational(2*32*8192*128*2, 2**20), 128)
rounds(pre_/(Rational(335, 100)*10**12)*10**6, "40.4")
same(8192*2, 16384)
same(Rational(16384, 4), 4096)
same(Rational(8192, 2), 4096)
```
:::
::::

:::: exercise 原子加法还是第二遍？ {#ex-8-2} ★★
FlashAttention-2 的基准测试使用每个 batch 16,384 个词元、隐藏维度 2,048、头宽度 128 的设置。取 $T=8{,}192$，即 2 个序列、每个 16 个头，带因果掩码，bf16，在 H100 的屋顶线上，字节数按第二节的方式计算。(a) 前向传播的浮点运算次数、字节数和屋顶线时间各是多少？是什么限制了它？(b) 对七个乘积和五个乘积的反向传播回答同样的问题。为单独考察计算量的影响，统一采用七个乘积版本的字节数。(c) 第二遍的代价是多少？与 1,024 个词元的 124M 模型相比如何？(d) 使用原子加法、块大小为 128 时，$dQ$ 的每个条目平均接受多少次加法？使用原子加法会让你放弃什么？
::: solution
(a) 因果掩码在每个头上保留 $8{,}192\times8{,}193/2=33{,}558{,}528$ 对，所以前向传播做 $4\times2\times16\times33{,}558{,}528\times128=549{,}822{,}922{,}752$ 次浮点运算，以 989 TFLOP/s 计需 555.9 µs。每个头一个 $T\times d_h$ 的张量合计 67,108,864 字节，这一遍搬运四个这样的张量，外加 1,048,576 字节的 log-sum-exp，共 269,484,032 字节，需 80.4 µs。强度为 2,040 FLOP/字节，约为脊点的 7 倍，它受限于计算。

(b) 七个乘积：1,924.4 GFLOP，1,945.8 µs。五个乘积：1,374.6 GFLOP，1,389.8 µs。两者都假设搬运 $13\times67{,}108{,}864+5\times1{,}048{,}576=877{,}658{,}112$ 字节，需 262.0 µs，所以都受限于计算。

(c) 先相减再舍入，得到 555.9 µs。按有效词元对估算，反向时间增加 40%。对于 1,024 个词元的 124M 模型，内存传输需 395.3 µs，而七个乘积的计算需 365.1 µs，在这个模型中额外的乘积因而没有增加时间。两种预测都忽略了分块内被掩盖位置的运算以及流量变化。

(d) 64 个键块在因果掩码下给每个头留下 $64\times65/2=2{,}080$ 个分块对，每个分块对加到 $dQ$ 的 128 行上，所以每个条目平均接受 $2{,}080\times128/8{,}192=32.5$ 次加法，顺序可能随运行而变，导致梯度的低位不同。确定性的运行要保留第二遍，或者按固定顺序累加，FlexAttention 的写入顺序安排的正是这一点。实际的五乘积版本少一次遍历，却增加了原子操作的流量。每次更新按一次 fp32 读和一次写计算，仅这些更新的逻辑流量就有 $2\times16\times8192\times128\times32.5\times8\approx8.72$ GB。实际代价还取决于缓存复用、争用、初始化和最终的类型转换。
```check
pr_ = 8192*8193//2
same(pr_, 33558528)
ff_ = 4*2*16*pr_*128
same(ff_, 549822922752)
pk_ = 989*Rational(10**12)
rounds(ff_/pk_*10**6, "555.9")
xx_ = 2*16*8192*128*2
same(xx_, 67108864)
rr_ = 4*2*16*8192
same(rr_, 1048576)
fb_ = 4*xx_ + rr_
same(fb_, 269484032)
bw_ = Rational(335, 100)*10**12
rounds(fb_/bw_*10**6, "80.4")
rounds(Rational(ff_, fb_), "2040")
rounds(Rational(ff_, fb_)/(Rational(989, 335)*100), "7")
rounds(Float(7*ff_/2)/10**9, "1924.4")
rounds(Rational(7*ff_, 2)/pk_*10**6, "1945.8")
rounds(Float(5*ff_/2)/10**9, "1374.6")
rounds(Rational(5*ff_, 2)/pk_*10**6, "1389.8")
bb_ = 13*xx_ + 5*rr_
same(bb_, 877658112)
rounds(bb_/bw_*10**6, "262.0")
rounds(Rational(2*ff_, 2)/pk_*10**6, "555.9")
rounds(Rational(2, 5)*100, "40")
same(64*65//2, 2080)
same(Rational(2080*128, 8192), Rational(65, 2))
rounds(Rational(2*16*8192*128*65*8, 2*10**9), "8.72")
```
:::
::::

:::: exercise 打包一个长行 {#ex-8-3} ★★★
一行 $T=8{,}192$ 个词元中装着 4,096、2,048、1,024、512 和 512 个词元的五篇文档，使用因果文档掩码，块大小为 128。(a) 这一行的因果对中，位于同一篇文档之内的占多大比例？(b) kernel 计算多少个分块对？只有因果掩码时为 2,080 个。(c) 移动边界：文档改为 4,000、2,100、1,092、500 和 500 个词元。再回答 (a) 和 (b)。(d) 为什么移动后的文档含的对更少，却要花更多分块？块大小为 64 时，两行各需多少分块对？因果分块对共有 8,256 个。
::: solution
(a) $8{,}192\times8{,}193/2=33{,}558{,}528$ 对中的 $\sum_j\ell_j(\ell_j+1)/2=11{,}276{,}288$ 对，即 33.6%。

(b) 每篇文档都在块边界上开始和结束，所以每篇都自成一个由分块组成的因果三角形，$n=32$、16、8、4 和 4 个块时各有 $n(n+1)/2$ 个分块对：共 $528+136+36+10+10=720$ 个分块对，占 2,080 的 34.6%，几乎恰好等于对的比例。

(c) 有效词元对的数量降到 11,055,328，即 32.9%，但 kernel 计算 757 个分块对，即 36.4%。各篇文档分别涉及 32、17、10、5、4 个块。四处未对齐的边界各使两个相邻的三角形共用一个对角分块，故有 $528+153+55+15+10-4=757$。

(d) 跨在边界上的查询块必须从它最早那篇文档的开头开始取键，所以它要计算两篇文档的分块，其中大部分只是部分可见，而每一条移动过的边界都会产生这样的块。这里用更小的块能缩小分块对占比与词元对占比之间的差距：块大小为 64 时，对齐的那一行需要 8,256 个分块对中的 2,816 个，即 34.1%，移动过的那一行需要 2,859 个，即 34.6%。
```check
def tiles_(lengths_, T_, bs_):
    span_ = []
    s_ = 0
    for n_ in lengths_:
        span_ += [(s_, s_ + n_)]*n_
        s_ += n_
    total_ = 0
    for m_ in range(T_//bs_):
        rows_ = span_[m_*bs_:(m_ + 1)*bs_]
        lo_ = min(a_ for a_, b_ in rows_)
        hi_ = min((m_ + 1)*bs_, max(b_ for a_, b_ in rows_))
        total_ += len(range(lo_//bs_*bs_, hi_, bs_))
    return total_
A_ = [4096, 2048, 1024, 512, 512]
B_ = [4000, 2100, 1092, 500, 500]
same(sum(A_), 8192)
same(sum(B_), 8192)
pairs_ = lambda L_: sum(n_*(n_ + 1)//2 for n_ in L_)
same(pairs_(A_), 11276288)
same(8192*8193//2, 33558528)
rounds(Rational(pairs_(A_), 33558528)*100, "33.6")
same(64*65//2, 2080)
same([n_//128 for n_ in A_], [32, 16, 8, 4, 4])
same([n_*(n_ + 1)//2 for n_ in (32, 16, 8, 4, 4)], [528, 136, 36, 10, 10])
same(tiles_(A_, 8192, 128), 720)
rounds(Rational(720, 2080)*100, "34.6")
same(pairs_(B_), 11055328)
rounds(Rational(pairs_(B_), 33558528)*100, "32.9")
same(tiles_(B_, 8192, 128), 757)
rounds(Rational(757, 2080)*100, "36.4")
same(128*129//2, 8256)
same(tiles_(A_, 8192, 64), 2816)
rounds(Rational(2816, 8256)*100, "34.1")
same(tiles_(B_, 8192, 64), 2859)
rounds(Rational(2859, 8256)*100, "34.6")
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么在反向传播中，dK/dV kernel 无需先扫描这个查询对应的所有键，就能为第一个键块算出 $dS$？
- [ ] 因为 $dS$ 不依赖于其他键
- [x] 因为 $D_i=dO_i\cdot o_i$ 事先已经由 $O$ 和 $dO$ 算出，所以整行的和已经知道了
- [ ] 因为前向传播保存了 $P$
> $D_i=\sum_jP_{ij}dP_{ij}$ 是对整行的求和，而这个恒等式把它变成两个各含 $d_h$ 个数的向量的点积。

? 在同一块 GPU 上把同一个训练步运行两次，$Q$ 的梯度在最后几位上不同，$K$ 和 $V$ 的梯度却一致。哪种设计能解释这一点？
- [x] 由 dK/dV kernel 的各个程序用原子加法累加 $dQ$
- [ ] 为 $dQ$ 在各个查询块上做第二遍
- [ ] dK/dV kernel 遍历它所在组的各个查询头
> 对同一地址的并发原子更新可能以不同顺序到达。第二遍把 $dQ_i$ 交给一个程序，按固定顺序求和。

? 头宽度为 128 时，针对 A100 编译的 dK/dV kernel 每线程有 64 字节栈帧。什么迹象表明这里访问本地内存的代价可能较小？
- [ ] 在 A100 上，溢出的值留在寄存器中
- [x] 扫描发现 16 条本地存储指令和 16 条本地加载指令都在识别出的内层循环之外
- [ ] 这个 kernel 以满占用率运行
> 指令在循环内外的位置影响执行次数。融合 RoPE 后，在扫描识别的循环范围内，1,691 条指令中有 181 条访问本地内存。静态计数不能确定实际运行代价。
```
