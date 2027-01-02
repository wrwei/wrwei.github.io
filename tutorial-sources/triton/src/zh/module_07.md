---
title: FlashAttention：前向传播
part: 2
minutes: 95
needs: 本系列模块 2 到 4；[AI 系统，模块 5](../ai-systems/module_05_ZH.html) 会有帮助
lead: 用在线 softmax 让一块块键和值流过一个查询块，只保留一个经过重新缩放的累加器并只做一次除法，跳过因果掩码遮住的部分，按索引共享键值头，并算清楚从不写出分数矩阵能省下什么。
goals:
  - 写出 FlashAttention-2 的前向传播：每个查询块和每个头对应一个程序，在各个键块上做在线 softmax，输出累加器乘以 $e^{m_{\rm old}-m_{\rm new}}$（而不是像论文的算法 1 所印的那样乘以它的倒数），最后只除以 $\ell$ 一次，并为反向传播保存 log-sum-exp $L=m+\ln\ell$
  - 跳过对角线以上的键块，给对角线上的键块加掩码，按索引把分组的查询头映射到各自的键值头，把头宽度固定为 2 的幂的 `tl.constexpr`，并在 fp32 和 fp16 下、在不是块大小倍数的长度上，把这一切与 `scaled_dot_product_attention` 对照测试
  - 估算矩阵运算的 FLOP 数和字节数：在 bf16 下，124M 模型一层的注意力经由朴素 kernel 要搬运 6.85 GB，按 H100 SXM 峰值带宽估算需 2.04 ms；而如果缓存接住了对 K 和 V 的重复读取，融合 kernel 必须搬运的只有 0.406 GB，需 121 µs；然后读出它在 A100 和 H100 上的寄存器、共享内存和占用率
---

注意力对每个头计算 $\mathrm{softmax}(QK^\top/\sqrt{d_h})\,V$。写成三个 PyTorch 运算时，它把 $T\times T$ 的分数矩阵写到内存，再读回来做 softmax，写出概率，然后为了与 $V$ 相乘再读一遍。在 124M 模型的上下文长度 $T=1{,}024$ 和头宽度（head width）64 下，这些矩阵中的每一个所含的数都是 $Q$ 的 $T/d_h=16$ 倍，而且随 $T^2$ 增长。模块 2 的在线 softmax（online softmax）已经能分块流式处理一行，同时维护运行最大值和运行和。[FlashAttention](https://arxiv.org/pdf/2205.14135)（Dao 等，2022）还维护一个运行量，即以同样方式重新缩放的输出累加器，使一块分数在片上用完即弃，这些矩阵也就从不被写出。本课实现 [FlashAttention-2](https://arxiv.org/pdf/2307.08691#page=6)（Dao，2023）的前向递推，依照 Triton v3.9.0 的教程 [`06-fused-attention.py`](https://triton-lang.org/main/getting-started/tutorials/06-fused-attention.html)，所采用的思路源自论文中致谢的早期 Triton 实现。kernel 让每个程序（program）负责一个查询块，跳过因果掩码（causal mask）遮住的块，让成组的查询头（query head）按索引共享键值头（key-value head），并为每个查询保存模块 8 的反向传播所需的那一个数。本页检验的运行在 fp32 和 fp16 下把它与 PyTorch 对照测试，针对 124M 模型和一个长上下文，把它的浮点运算次数（FLOPs）和字节数与朴素 kernel 的作比较，并读出编译器为 A100 和 H100 把它变成了什么。

## 一个查询块对所有键块 {#online}

取一个头，$Q$、$K$ 和 $V$ 都是 $T\times D$，其中 $D=d_h$ 是头宽度。查询 $i$ 给键 $j$ 打的分数是 $s_{ij}=q_i\cdot k_j/\sqrt D$，它的输出是各个值按 softmax 加权之和：
$$
o_i=\sum_j\frac{e^{s_{ij}}}{\sum_k e^{s_{ik}}}\,v_j .
$$
模块 2 用运行最大值 $m$ 和运行和（论文称之为 $\ell$），在对一行各块的一遍中算出了分母。分子是同样一些指数之和，只是每个指数乘以一个向量 $v_j$，所以它可以同时进行：维护 $\tilde o=\sum_j e^{s_j-m}v_j$，每个查询一个含 $D$ 个数的向量，按同一个运行最大值计算。当一个键块 $B$ 把最大值从 $m$ 提高到 $m'$ 时，$\ell$ 和 $\tilde o$ 中已有的每一项都带着 $e^{-m}$，而现在需要的是 $e^{-m'}$，乘以 $e^{m-m'}$ 就把两者都修正了：
$$
\begin{aligned}
m'&=\max\big(m,\ \max_{j\in B}s_j\big),\\
\ell'&=\ell\,e^{m-m'}+\textstyle\sum_{j\in B}e^{s_j-m'},\\
\tilde o'&=\tilde o\,e^{m-m'}+\textstyle\sum_{j\in B}e^{s_j-m'}v_j .
\end{aligned}
$$
在精确算术下，处理完最后一个块后有 $o=\tilde o/\ell$，而 $L=m+\ln\ell$ 就是这个查询各分数的 log-sum-exp。因子 $e^{m-m'}$ 至多为 1，在首个有有限分数的块上（此时 $m=-\infty$）为 0。

一个程序同时对 BM 个查询这样计算。它加载这些查询在 $Q$ 中的行，即一个 BM × D 的分块（tile），并在程序内部维护 BM 个最大值、BM 个和以及一个 BM × D 的累加器（accumulator）。对每个含 BN 个键的块，它加载 $K$ 的一个 BN × D 分块和 $V$ 的一个同样大小的分块，用 `tl.dot` 算出 BM × BN 个分数，接着算出各行的最大值、指数 $\tilde P=e^{S-m'}$ 及其行和，再用第二个 `tl.dot` 算出新的累加器 $\tilde O\,e^{m-m'}+\tilde PV$。下文离线编译的 bf16 GPU 版本对两个乘积都使用张量核心（模块 4）。其他工作包括逐行归约和逐元素更新。每次只需保留一个分数块，不必在全局内存中写出单独的 $T\times T$ 矩阵。

FlashAttention-1 让输出保持归一化。每个块之后，它的算法 1 计算（第 12 行）
$$
\begin{aligned}
O\leftarrow\mathrm{diag}(\ell^{\rm new})^{-1}\big(&\mathrm{diag}(\ell\odot e^{m-m^{\rm new}})O\\
&+\mathrm{diag}(e^{\tilde m-m^{\rm new}})\tilde PV\big)
\end{aligned}
$$
并把结果写到 HBM。这里 $\tilde m$ 是块内的行最大值，$\tilde P$ 也以这个局部最大值为基准（Dao 等，2022）。为减少矩阵乘法之外的计算，FlashAttention-2 做了两处改动。第一，保留尚未归一化的输出，处理完最后一个块才除以 $\ell$。遍历 $T_c$ 个键块时，BM × D 个输出各只需做一次除法，原本各需 $T_c$ 次。第二，给反向传播保存的行统计量只需 $L=m+\log\ell$，而 FlashAttention-1 保存 $m$ 和 $\ell$。A100 上，张量核心做稠密 fp16/bf16 矩阵乘法的峰值吞吐量为 312 TFLOP/s，普通 fp32 算术的峰值为 19.5 TFLOP/s（Dao，2023）。16 倍是两种峰值速率之比，不是单条指令的延迟之比。在 $T=200$、$D=64$、块大小为 64 的一个头上，动手计算用 float64 实现了每种规则：FlashAttention-1 做 51,200 次除法，FlashAttention-2 做 12,800 次，二者与直接计算的 softmax 都相差不到 $10^{-15}$。

FlashAttention-2 的算法 1 把累加器的更新（第 10 行）印成
$$
\begin{aligned}
O_i^{(j)}=\ &\mathrm{diag}\big(e^{m_i^{(j-1)}-m_i^{(j)}}\big)^{-1}O_i^{(j-1)}\\
&+\tilde P_i^{(j)}V_j .
\end{aligned}
$$
这一版中的求逆与递推关系不一致。照字面理解，它把旧的累加器乘以 $e^{m_{\rm new}-m_{\rm old}}\ge1$，每当最大值升高就把累加器放大一次，而第 9 行更新 $\ell$ 时乘的是 $e^{m_{\rm old}-m_{\rm new}}$。论文在算法上方自己给出的两块推导印的也是同样的逆，但结尾是 $e^{S^{(1)}-m}V^{(1)}+e^{S^{(2)}-m}V^{(2)}$，只有因子是乘上去的，这个结果才成立。Triton 的教程用的是乘法（`alpha = tl.math.exp2(m_i - m_ij)`，然后 `acc = acc * alpha[:, None]`），本课的 kernel 和下面的小部件也是如此。第一个块的缩放因子为零，倒数没有定义。实验显式把这一步中旧累加器的贡献置零，以后的块才按印出的公式取倒数。在上面那个头上，凡是最大值在第一个块之后升高的行，算法都会出错，200 行中有 136 行，最大误差是最大输出的 8.2 倍。log-sum-exp 无论如何都是对的，因为 $m$ 和 $\ell$ 遵循第 9 行，所以只测试 $L$ 的测试发现不了这个错误。

保存下来的 $L$ 让反向传播在内存上很便宜。模块 8 按 $P=e^{S-L}$ 从分数重建每个概率分块，即 FlashAttention-2 的算法 2 第 11 行：每个查询 4 字节，而不是一行 $T$ 个概率。kernel 自始至终以 2 为底计算。模块 2 发现，在 NVIDIA GPU 上，Triton 把 fp32 的 `tl.exp` 编译成先乘以 $\log_2e$、再执行 `ex2.approx`；这里，kernel 把 $\log_2e$ 并入它本来就要乘到每个分数上的缩放因子 `qk_scale`，并调用 `tl.exp2`，省掉了这次乘法。此时 $m$ 以 2 为底表示，$\ell$ 仍是平移后指数项的普通和，最后它存储 $(m+\log_2\ell)\ln2$，即缩放后分数的自然对数 log-sum-exp，测试把它与 `torch.logsumexp` 比较。教程存储的是 $m+\log_2\ell$ 本身。完整的 kernel 如下，除了开头的注释，与项目的 `kernels.py` 中的一致：

```python norun
@triton.jit
def flash_fwd_kernel(q_ptr, k_ptr, v_ptr, o_ptr, lse_ptr, doc_ptr, n_heads, group, T, sm_scale,
                     D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr, CAUSAL: tl.constexpr,
                     HAS_DOC: tl.constexpr, ACC: tl.constexpr, DOT: tl.constexpr):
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
    q = tl.load(q_ptr + offs_m[:, None] * D + offs_d[None, :], mask=offs_m[:, None] < T, other=0.0).to(DOT)
    if HAS_DOC:
        doc_q = tl.load(doc_ptr + b * T + offs_m, mask=offs_m < T, other=-1)
    m_i = tl.full([BM], -float("inf"), ACC)
    l_i = tl.zeros([BM], ACC)
    acc = tl.zeros([BM, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634   # x log2(e): exp(s) = exp2(s log2 e), and exp2 is one instruction
    if CAUSAL:
        hi = tl.minimum((pid_m + 1) * BM, T)   # key blocks wholly above the diagonal are skipped
    else:
        hi = T
    for start_n in range(0, hi, BN):
        cols = start_n + offs_n
        k = tl.load(k_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0).to(DOT)
        v = tl.load(v_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0).to(DOT)
        s = tl.dot(q, tl.trans(k)).to(ACC) * qk_scale
        valid = cols[None, :] < T
        if CAUSAL:
            valid = valid & (offs_m[:, None] >= cols[None, :])
        if HAS_DOC:
            doc_k = tl.load(doc_ptr + b * T + cols, mask=cols < T, other=-2)
            valid = valid & (doc_q[:, None] == doc_k[None, :])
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
```

被屏蔽的分数变成 −inf，它不会超过任何有限分数，它的指数为 0。有一种情况需要防范：有效键尚未出现的行，最大值为 −inf，而 $e^{-\infty-(-\infty)}$ 是 NaN，所以 kernel 在这种情况下改为减去 0（`m_use`）。只有因果掩码时这不会发生，因为键 0 对每个查询都有效；但在打包序列的文档掩码（document mask）下就可能发生（`HAS_DOC`，本课中始终关闭：模块 8 讲解它，[基础模型与预训练，模块 19](../llm/module_19_ZH.html#packing) 说明打包的行为什么需要它）。教程则是给被屏蔽的分数加上 −1.0e6，并让 $\ell$ 从 1 开始，第一个块的因子 0 会把这个 1 抹掉；这种做法要求第一个键块就有有效键，而且分数差不能大到让有限的惩罚值无法抑制被屏蔽项。`ACC` 是算术运算所用的类型，这里是 fp32；`DOT` 是 `tl.dot` 的操作数所取的类型，即输入自身的类型，只是在解释器（interpreter）中 bf16 变成 fp32，因为解释器的 bf16 算术是错的（模块 11）。`p.to(DOT)` 在第二个乘积之前把 $\tilde P$ 舍入到输入的类型，以便在这些混合精度配置中与值分块的类型一致。

::: example 两个键块
给模块 2 的那行分数 $(1,3,2,5)$ 配上值 $(1,-1,2,0)$，每个键一个数，并按大小为 2 的块流式处理。第一个块之后，$m=3$，$\ell=e^{-2}+1=1.1353$，$\tilde o=e^{-2}\cdot1+1\cdot(-1)=-0.8647$。第二个块把最大值提高到 5，所以 $\tilde o$ 乘以 $e^{3-5}=0.1353$，得到 $-0.1170$，这个块再加上 $e^{-3}\cdot2+e^{0}\cdot0=0.0996$：$\tilde o=-0.0174$。由 $\ell=1.2034$ 得 $o=\tilde o/\ell=-0.0145$，正是直接计算的四个值的 softmax 加权和，而 $L=5+\ln1.2034=5.1852$。如果像第 10 行印的那样改为除以这个因子，$\tilde o$ 就变成 $-0.8647/0.1353+0.0996$，$o=-5.226$。FlashAttention-1 的规则在每个块之后都做除法：第一个块之后为 $-0.8647/1.1353=-0.7616$，然后是 $(1.1353\times0.1353\times(-0.7616)+0.0996)/1.2034=-0.0145$，输出相同，但用了两次除法而不是一次。
```check
l1_ = exp(-2) + 1
o1_ = exp(-2)*1 + 1*(-1)
rounds(l1_, "1.1353")
rounds(o1_, "-0.8647")
a_ = exp(3 - 5)
rounds(a_, "0.1353")
rounds(a_*o1_, "-0.1170")
add_ = exp(2 - 5)*2 + exp(0)*0
rounds(add_, "0.0996")
o2_ = a_*o1_ + add_
rounds(o2_, "-0.0174")
l2_ = a_*l1_ + exp(2 - 5) + exp(0)
rounds(l2_, "1.2034")
rounds(o2_/l2_, "-0.0145")
direct_ = sum(exp(s0_ - 5)*v0_ for s0_, v0_ in ((1, 1), (3, -1), (2, 2), (5, 0)))/sum(exp(s0_ - 5) for s0_ in (1, 3, 2, 5))
same(simplify(o2_/l2_ - direct_), 0)
rounds(5 + log(l2_), "5.1852")
same(simplify(5 + log(l2_) - log(exp(1) + exp(3) + exp(2) + exp(5))), 0)
rounds((o1_/a_ + add_)/l2_, "-5.226")
rounds(o1_/l1_, "-0.7616")
same(simplify((l1_*a_*(o1_/l1_) + add_)/l2_ - o2_/l2_), 0)
```
:::

::: widget name=flash
这个小部件对一个查询块运行 FlashAttention-2 的循环，共 $N=16$ 个词元，头宽度 $d=4$，输入由一个随机种子生成。用默认设置（种子 7，块大小 4，查询块 3，即查询 9 到 12，无掩码），按四次“走一步”。键块 1 确定每一行的最大值。在第 2 步，有两行的最大值升高：在加上这个块之前，查询 11 的 $\ell$ 和 $\tilde o$ 乘以 0.8825，查询 12 的乘以 0.1969。查询 11 的最大值在第 3 步和第 4 步再次升高，原有累加量的缩放因子分别为 0.6873 和 0.2231；而查询 9 和 10 在第一个块中就找到了各自最大的分数 4.25 和 3.375，从不被重新缩放。最后一步之后，$o=\tilde o/\ell$ 在舍入误差之内与直接计算的 softmax 一致。打开因果掩码：哪个键块被跳过，对角线上那个块的哪些分数变灰？再试试大小为 2 和 8 的块：步数和重新缩放怎样变化？
:::

## 程序、掩码与共享的头 {#grid}

网格（grid）是 `(triton.cdiv(T, BM), B * H)`：程序 `(pid_m, bh)` 负责头 `bh` 的查询 `pid_m * BM` 到 `pid_m * BM + BM - 1`，头的编号跨整个 batch 计数。FlashAttention-1 只在 batch 和头上并行，每个头一个线程块。当批量和头数都很小时，并行度就会受限。一个 1,024 个词元、12 个头的序列只给它 12 个线程块，而 H100 有 132 个 SM。FlashAttention-2 加上了序列维度：不同查询块可以独立计算，所以同一个序列在 BM = 128 时给这个 kernel 96 个程序，而 124M 模型的一个微批量（64 个序列）给出 6,144 个。

查询的循环放在外层，是因为一个查询块拥有它计算的一切：它的最大值、和与累加器在整个循环中都是局部状态，只写出最终输出和 log-sum-exp，没有哪个程序需要另一个程序的结果。一个头的每个程序都要读它访问的每个键块，所以 $K$ 和 $V$ 被读了很多遍；第三节计算这样做的代价。FlashAttention-1 的顺序正好相反。它的外层循环遍历各个键块，对每个键块，它从 HBM 读取 $Q$ 的每个块，连同该块的输出行、$\ell$ 和 $m$，更新它们，再写回去（算法 1 第 8、12 和 13 行）。Dao（2023）把这一交换以及沿序列的并行归功于 Phil Tillet 的 Triton 实现，即教程 06。将查询分给不同线程束后，它们可以使用相同的键和值分块，无须跨线程束合并每行的部分输出。这不排除使用共享内存或同步。下文为 A100 编译的 kernel 采用的张量核心布局为 `warpsPerCTA = [4, 1]`，所以用 4 个线程束时，每个线程束持有 128 个查询行中的 32 行（动手计算，第 7 部分）。

因果掩码遮住每个查询之后的所有键。跳过完全位于对角线上方的键块，长序列就能少算约一半的分块。Dao（2023）报告，速度约为非因果注意力的 1.7–1.8 倍。使用正方形分块时，每个查询块只有对角线上的分块需要因果掩码。kernel 的循环在 `hi = min((pid_m + 1) * BM, T)` 处停止，即它最后一个查询的末尾，所以程序 $m$ 访问 $\lceil\min((m+1)\text{BM},T)/\text{BN}\rceil$ 个键块。它在访问的每个块中都施加掩码，这很简单，而且对允许的 BM 和 BN 都正确。教程 06 则把循环分成两个阶段：先是对角线以下的块，不加掩码；然后是对角线本身，加上掩码。这在大多数块上省掉了比较和 `tl.where`，但正如练习 7.2 所示，要求两个阶段的分界处与键块边界对齐。对因果注意力，教程会剔除 BM 小于 BN 的配置。

长度不是块大小的倍数时，需要两个掩码。超出 $T$ 的查询行加载零，算出的行从不被存储，在存储时被关掉。超出 $T$ 的键行也加载零，而 `cols < T` 在取最大值之前把它们的分数置为 −inf。解释器不检查边界（模块 1），所以动手计算用投毒的缓冲区测试两个掩码：$Q$、$K$ 和 $V$ 后面跟着 NaN，$O$ 和 log-sum-exp 后面跟着金丝雀值（canary）。它的比较使用 $T=77$ 和 200、大小 16 到 64 的块，这会使最后一个键块部分为空；还使用 $T=1{,}024$ 和编译后 kernel 的块大小。

头宽度是一个 `tl.constexpr`，而且是 2 的幂。`tl.arange(0, D)` 只接受 2 的幂，而累加器是一个 BM × D 的块，由于它保存在寄存器中，它的形状在编译 kernel 时就必须已知。第一个乘积的内维是 $D$，而 Triton 3.9.0 的 NVIDIA 后端要求 `tl.dot` 的内维对 16 位操作数至少为 16，对 fp32 至少为 8（其 `compiler.py` 中的 [`min_dot_size`](https://github.com/triton-lang/triton/blob/main/third_party/nvidia/backend/compiler.py)）；在 fp16 下以 $D=8$ 编译时，kernel 失败并报错“Input shapes should have M >= 1, N >= 1 and K >= 16”。解释器不做这类检查（`interpreter.py` 中它的 [`min_dot_size`](https://github.com/triton-lang/triton/blob/main/python/triton/runtime/interpreter.py) 是 (1, 1, 1)）：它在小部件的输入上以 $D=4$ 运行同一个 kernel，得到小部件的答案，这样的测试在这里能通过，在 GPU 上却无法编译。教程 06 接受 16、32、64、128 和 256 的头宽度，这里的启动器（launcher）则断言头宽度是至少为 16 的 2 的幂。像 96 这样的宽度，就得在最后一个轴上加掩码，填充到 128，但缩放仍用原始头宽度。宽的头则会碰到共享内存（shared memory）的上限：在 $D=256$、BM = BN = 64、3 级流水线时，为 A100 编译的 kernel 申请 172,032 字节，超过了那里一个程序可用的 166,912 字节，所以它能编译却不能运行（Triton 在加载它时抛出 `OutOfResources`）；改用 32 个键的块，申请量降到 102,400 字节；而第一种配置在 H100 上的构建申请 229,376 字节，刚好放进它的 232,448 字节。第二次点积的内维是 BN，也须检查。块大小要取 2 的幂，各输入应在同一设备上、类型一致且非空。启动器在索引前调用 `.contiguous()`。基址偏移使用 64 位整数，但头内并非所有索引都会加宽。补齐后的行数乘以 D 要落在有符号 32 位整数范围内。

在**分组查询注意力**（grouped-query attention；[基础模型与预训练，模块 17](../llm/module_17_ZH.html#mlp-attention)）中，$H$ 个查询头共享 $H_{kv}$ 个键值头，每个键值头对应 $g=H/H_{kv}$ 个查询头。FlashAttention-2 通过索引选取共享的头（Dao，2023）。在 kernel 中，`bh // n_heads` 是序列 $b$，`bh % n_heads` 是查询头 $h$；它的键值头是 $\lfloor h/g\rfloor$，其各行从 $K$ 和 $V$ 的第 $(bH_{kv}+\lfloor h/g\rfloor)\,TD$ 个元素开始。这正是 PyTorch 自己的定义：`scaled_dot_product_attention` 文档中的参考代码处理 `enable_gqa=True` 的方式，是用 `repeat_interleave` 把每个键头和值头重复 $g$ 次，这样查询头 $h$ 得到的就是键头 $\lfloor h/g\rfloor$ 的副本。测试用 8 个查询头和 2 个键值头与它对照。为每个查询头各复制一份 $K$ 和 $V$，会把它们的字节数乘以 $g$；索引避免了复制，而一组中的 $g$ 个查询头读取相同的分块，L2 缓存可以让它们共享这些分块。

::: example T = 1,024 时的因果网格
BM = 128、BN = 64 时，长度为 1,024 的每个头有 8 个程序。程序 $m$ 在查询 $128(m+1)-1$ 的末尾停止，所以它访问 $2(m+1)$ 个键块：2、4、……、16，共 72 个，而非因果 kernel 计算 $8\times16=128$ 个分块，前者占 56.25%。最后一个程序的分块访问次数是第一个的八倍。访问的分块含 $72\times128\times64=589{,}824$ 个分数，即 $T(T+\text{BM})/2$，掩码允许其中的 $T(T+1)/2=524{,}800$ 个：89.0%，其余是对角线上那些分块中被屏蔽的条目。在 $T=32{,}768$ 时，kernel 访问 131,072 个分块中的 65,792 个，即 50.2%，正如 FlashAttention-2 所说的“约一半”。一个 12 个头的序列给 FlashAttention-1 的网格 12 个程序，给这个 kernel 96 个；64 个序列的微批量给出 $64\times12\times8=6{,}144$ 个。
```check
same(sum(2*(m_ + 1) for m_ in range(8)), 72)
same(Rational(1024, 128), 8)
same(8*16, 128)
rounds(Rational(72, 128)*100, "56.25")
same(Rational(16, 2), 8)
same(72*128*64, 589824)
same(Rational(1024*(1024 + 128), 2), 589824)
same(Rational(1024*1025, 2), 524800)
rounds(Rational(524800, 589824)*100, "89.0")
same(sum(2*(m_ + 1) for m_ in range(256)), 65792)
same(256*512, 131072)
rounds(Rational(65792, 131072)*100, "50.2")
same(12*Rational(1024, 128), 96)
same(64*12*8, 6144)
same(Rational(128, 4), 32)
```
:::

## 浮点运算、字节与编译后的 kernel {#cost}

只统计矩阵乘法，每次乘加算两次浮点运算。每一对查询和键在 $QK^\top$ 中花费 $2D$ 次浮点运算，在 $\tilde PV$ 中再花费 $2D$ 次。朴素 kernel 计算全部 $T^2$ 对，无论是否被屏蔽：每个头 $4T^2D$ 次浮点运算。这个 kernel 计算整个分块，所以在因果掩码下，若 BN 整除 BM、BM 整除 $T$，它执行 $4D\cdot T(T+\text{BM})/2=2DT(T+\text{BM})$ 次；掩码允许的那些对需要 $2DT(T+1)$ 次。FlashAttention-2 和 -3 报告速度时，按每个头 $4T^2D$ 计数，在因果掩码下减半。

朴素 kernel 的字节数就是 [AI 系统，模块 5](../ai-systems/module_05_ZH.html#flash) 中的那些：它读 $Q$、$K$ 和 $V$，写 $S$，为 softmax 读 $S$，写 $P$ 及 log-sum-exp，为乘积读 $P$，再写 $O$，每个头 $4TD+4T^2$ 个低精度元素，每个查询另有 4 字节的统计量。这里假设每个查询头独享一组键值，两种模型都计入统计量。融合 kernel 至少要把 $Q$、$K$ 和 $V$ 各读一次、把 $O$ 写一次，外加每个查询 4 字节的 log-sum-exp：元素为 $e$ 字节时，每个头 $4TDe+4T$ 字节。它向全局内存请求的更多，因为一个头的每个程序都要读它访问的每个键块。没有缓存帮忙时，这就是 $Q$ 和 $O$ 各一次，加上每个访问的分块对应的 $K$ 和 $V$ 各一个 BN × D 分块，在因果掩码下的主导项为：
$$
\frac{T^2}{2\,\text{BM}\,\text{BN}}\cdot2\,\text{BN}\,D\,e=\frac{T^2De}{\text{BM}} .
$$
对照 [FlashAttention-1 定理 2](https://arxiv.org/pdf/2205.14135#page=6)。设序列长度为 $N$、头宽度为 $d$，片上容量按元素个数计，满足 $d\le M\le Nd$。论文模型中，标准注意力访问 HBM 的次数为 $\Theta(Nd+N^2)$，分块算法为 $\Theta(N^2d^2M^{-1})$。在那里，遍历键的外层循环重复读取 $Q$ 和 $O$；在这里，遍历查询的外层循环重复读取 $K$ 和 $V$；若要得到相同的增长阶，假设决定遍数的那种块约含 $M/d$ 行（FlashAttention-1 取 $B_c=\lceil M/(4d)\rceil$ 个键），$N^2d$ 除以 $M/d$ 就是 $N^2d^2/M$。这些重复读取是否到达 HBM，取决于 L2。一个头的 $K$ 和 $V$ 占 $2TDe$ 字节，在 bf16 下 $T=1{,}024$、$d_h=64$ 时为 256 KiB，$T=32{,}768$ 时为 8 MiB，而 H100 有 50 MiB 的 L2（Shah 等，2024），所以几个头的程序可以在那里共享它们；AI 系统，模块 5 论证了这一点。

两种计数给出两种算术强度（arithmetic intensity）。每个张量只计一次时，在 bf16 下 kernel 每个头约做 $2DT^2$ 次浮点运算、搬运 $8TD$ 字节：约 $T/4$ FLOP/字节，与头宽度无关，在上下文长度接近 1,200 时越过 H100 的脊点 295（练习 7.3）。计入每个分块的 $K$ 和 $V$ 时，它为 $2T^2D/\text{BM}$ 字节做 $2DT^2$ 次浮点运算：约 BM FLOP/字节，用本课的块大小为 128，无论上下文多长都低于脊点。在没有缓存复用时，这个屋顶线模型预测上述分块配置会受内存带宽限制。

::: example 124M 模型的一层
124M 模型有 12 个宽 64 的头，上下文长度为 1,024 个词元（[预训练实战，模块 4](../pretrain/module_04_ZH.html#model)），训练时每个微批量有 $b=64$ 个序列（[它的模块 3](../pretrain/module_03_ZH.html#memory)）：每层 768 对序列与头的组合。在 bf16 下，带因果掩码，BM = 128，BN = 64：

| 一层的前向传播 | 字节 | 内存时间 |
|---|---|---|
| 朴素：写出并读取 $S$ 和 $P$ | 6.85 GB | 2,044 µs |
| kernel，每个分块都读 $K$ 和 $V$ | 1.11 GB | 331 µs |
| kernel，每个张量一次 | 0.406 GB | 121.1 µs |

在理想化的 H100 SXM 屋顶线模型中，朴素 kernel 的 206.2 GFLOP 以 989 TFLOP/s 计需 208.5 µs；这个 kernel 的 116.0 GFLOP（其中掩码允许的为 103.2）需 117.3 µs。所以朴素 kernel 受限于内存带宽，内存时间是算术时间的十倍；而融合 kernel 在每个张量只计一次时为 286 FLOP/字节，恰好低于脊点（如果像模块 8 那样只计掩码允许的那些对，则为 254）：它的字节、它的矩阵乘积和它的 4.6 亿次指数运算（以 H100 特殊函数单元的 3.9 TFLOP/s 计需 118 µs；Shah 等，2024）各需约 120 µs。在 $T=32{,}768$、2 个序列时，词元同样是 65,536 个，朴素 kernel 搬运 206.6 GB，需 61.7 ms，单是分数就占一块 80 GB H100 上的 48 GiB。同时保存分数和概率需要 96 GiB，因此朴素版本的耗时只是推算。融合 kernel 的 3.31 TFLOP 需 3.35 ms，而它的 0.406 GB 只需 121 µs：受限于计算，强度为 8,160 FLOP/字节。但如果每个分块的 $K$ 和 $V$ 都从内存取，就需要 26.1 GB、7.78 ms，而它的 131 亿次指数运算需 3.37 ms，与张量核心所需的时间一样长。
```check
B_, H_, T_, D_ = 64, 12, 1024, 64
hd_ = B_*H_
same(hd_, 768)
bw_ = Rational(335, 100)*10**12
fl_ = 989*10**12
sfu_ = Rational(39, 10)*10**12
pairs_ = sum(2*(m_ + 1) for m_ in range(8))
comp_ = 4*hd_*T_*D_*2 + 4*hd_*T_
naiveb_ = comp_ + 4*hd_*T_**2*2
req_ = hd_*(2*T_*D_*2 + 4*T_ + 2*64*D_*2*pairs_)
same(comp_, 405798912)
same(naiveb_, 6848249856)
same(req_, 1110441984)
rounds(Float(naiveb_)/10**9, "6.85")
rounds(Float(req_)/10**9, "1.11")
rounds(Float(comp_)/10**9, "0.406")
rounds(naiveb_/bw_*10**6, "2044")
rounds(req_/bw_*10**6, "331")
rounds(comp_/bw_*10**6, "121.1")
naivef_ = 4*hd_*T_**2*D_
tile_ = 4*128*64*D_*hd_*pairs_
allowed_ = 4*hd_*(T_*(T_ + 1)//2)*D_
rounds(Float(naivef_)/10**9, "206.2")
rounds(naivef_/fl_*10**6, "208.5")
rounds(Float(tile_)/10**9, "116.0")
same(tile_, 2*D_*T_*(T_ + 128)*hd_)
rounds(Float(allowed_)/10**9, "103.2")
rounds(tile_/fl_*10**6, "117.3")
rounds((naiveb_/bw_)/(naivef_/fl_), "10")
rounds(Rational(tile_, comp_), "286")
rounds(Rational(allowed_, comp_), "254")
exps_ = 128*65*hd_*pairs_
rounds(Float(exps_)/10**6, "460")
rounds(exps_/sfu_*10**6, "118")
T2_, h2_ = 32768, 24
same(2*T2_, 64*T_)
pairs2_ = sum(2*(m_ + 1) for m_ in range(256))
naive2_ = 4*h2_*T2_*D_*2 + 4*h2_*T2_ + 4*h2_*T2_**2*2
rounds(Float(naive2_)/10**9, "206.6")
rounds(naive2_/bw_*1000, "61.7")
same(h2_*T2_**2*2, 48*2**30)
tile2_ = 4*128*64*D_*h2_*pairs2_
rounds(Float(tile2_)/10**12, "3.31")
rounds(tile2_/fl_*1000, "3.35")
comp2_ = 4*h2_*T2_*D_*2 + 4*h2_*T2_
same(comp2_, comp_)
rounds(Rational(tile2_, comp2_), "8160")
req2_ = h2_*(2*T2_*D_*2 + 4*T2_ + 2*64*D_*2*pairs2_)
rounds(Float(req2_)/10**9, "26.1")
rounds(req2_/bw_*1000, "7.78")
exps2_ = 128*65*h2_*pairs2_
rounds(Float(exps2_)/10**9, "13.1")
rounds(exps2_/sfu_*1000, "3.37")
same(2*T_*D_*2, 256*1024)
same(2*T2_*D_*2, 8*2**20)
holds(Rational(989, 335)*100 > 286)
same(Rational(T_, D_), 16)
rounds(naiveb_/bw_*1000, "2.04")
rounds(comp_/bw_*10**6, "121")
same(4*D_, 256)
```
:::

[FlashAttention-3](https://arxiv.org/pdf/2407.08608#page=5) 估计 H100 SXM5 每秒可计算约 3.9 万亿次特殊函数，而稠密半精度矩阵运算的峰值为每秒 989 万亿次浮点运算。取 $d_h=64$ 时，每个分数对应 $4D=256$ 次矩阵浮点运算，因此仅每个分数一次的指数运算，理想耗时就与矩阵乘法相近。实验还为每个分块中的每个查询多计了一次缩放所需的指数运算。这是算法层面的计数，下文可以看到多个通道可能重复计算同一个因子。FlashAttention-3 让一个线程束组的 softmax 与另一个线程束组的矩阵运算重叠，因此不能简单地把两项估算耗时相加。

编译器构建了什么？动手计算为 A100（`sm_80`）和 H100（`sm_90`）编译这个 kernel：bf16 输入，fp32 累加，因果掩码，BM = 128，BN = 64，Triton 默认的 3 级流水线，头宽度 64 和 128，4 个和 8 个线程束。八个构建中的四个：

| 构建 | 每线程寄存器数、栈字节数 | 共享内存 | 每个键块的乘积指令 |
|---|---|---|---|
| A100，$D=64$，4 个线程束 | 255，0 | 49,152 B | 128 条 `mma.sync` |
| A100，$D=128$，8 个线程束 | 209，0 | 98,304 B | 128 条 `mma.sync` |
| H100，$D=64$，4 个线程束 | 228，0 | 65,536 B | 16 条 `wgmma` |
| H100，$D=128$，8 个线程束 | 184，0 | 131,072 B | 12 条 `wgmma` |

指令数是一个键块的量，因为循环体在 PTX 中只出现一次。在 A100 上，每个线程束在 16 × 8 × 16 的小块上运行 `mma.sync`：$D=64$、4 个线程束时，一个线程束负责的 $S$ 的 32 行，对 64 个键、内维 64，需要 $2\times8\times4=64$ 条指令，它负责的 $\tilde PV$ 的 32 行再需要 64 条。在 H100 上，由 4 个线程束组成的线程束组每次对 64 行运行 `wgmma`，深度 16：$D=64$、4 个线程束时，$S$ 需要 $2\times4$ 条 64 × 64 × 16 的指令，$\tilde PV$ 需要同样多；$D=128$、8 个线程束时，每个线程束组的 64 行，$S$ 需要 8 条 64 × 64 × 16 的指令，$\tilde PV$ 需要 4 条 64 × 128 × 16 的指令。共享内存保存 $Q$ 的块和 $K$、$V$ 的缓冲分块，正如 Triton GPU IR 中的 `local_alloc` 所示：在 A100 上 $D=64$ 时，$Q$ 为 $128\times64$，$K$ 和 $V$ 各有两个 $64\times64$ 的缓冲区，共 $16{,}384+2\times16{,}384=49{,}152$ 字节；在 H100 上 $D=128$ 时，各有三个缓冲区，$32{,}768+2\times3\times16{,}384=131{,}072$。这就是模块 4 中 A100 上缓冲区比 `num_stages` 少一个的规律。A100 上 $D=64$、4 个线程束的构建用 255 个寄存器，这是一个线程所能拥有的最大值，仅累加器就占其中 64 个（$128\times64$ 个 fp32 值分给 128 个线程）。$D=128$ 时，4 个线程束下累加器每个线程需要 128 个寄存器，此时报告的栈帧大小为 A100 每线程 240 字节、H100 每线程 112 字节，提示寄存器压力较大。实验把 `cuobjdump` 的 `STACK` 标为 `spilled`，它只是间接指标，不能衡量寄存器溢出的读写流量。改用 8 个线程束后，每个线程分担的累加器减半，该字段也降回零。

按模块 3 的规则估算理论占用率（occupancy）。每个构建在每个 SM 上能容纳一到两个程序，受寄存器、共享内存或两者共同限制：大多数构建占 SM 最多能容纳的 64 个线程束中的 8 个，即 12.5%；H100 上 $D=64$、8 个线程束的构建占 16 个线程束，即 25%；而 $D=128$、4 个线程束下栈大小非零的构建只占 4 个，即 6.25%。注意力与矩阵乘积一样，是有意以低占用率运行的：寄存器和共享内存中的大分块，正是让加载的每个字节服务于许多次浮点运算的原因。每个构建还发出 `ex2.approx`，4 个线程束时每个线程每个键块 68 条：64 条用于它负责的那份 $\tilde P$，4 条用于 $e^{m-m'}$，持有一行中一部分的 4 个线程各自都要算一遍。

::: example SM 上的两个构建
在 A100 上 $D=128$、8 个线程束时，209 个寄存器向上取整为 216，所以一个线程束占 $32\times216=6{,}912$ 个寄存器。一个子分区的 16,384 个寄存器能放 2 个这样的线程束，整个 SM 放 8 个：一个 8 个线程束的程序。它的 98,304 字节共享内存，加上驱动预留的 1,024 字节，在 A100 的 167,936 字节中只能放一份。一个程序，64 个线程束中占 8 个：12.5%，受两者共同限制。4 个线程束时，这个构建用 255 个寄存器，向上取整为 256，允许 2 个 4 个线程束的程序，但它的共享内存仍然只允许一个，所以它运行 4 个线程束，6.25%，而且还报告使用了栈空间。在 H100 上 $D=64$、8 个线程束时，124 个寄存器向上取整为 128，每个线程束 4,096 个寄存器，一个子分区放 4 个，整个 SM 放 16 个，即两个程序；共享内存每个程序 $65{,}536+1{,}024=66{,}560$ 字节，H100 的 233,472 字节能放 3 个。两个程序，16 个线程束：25%。
```check
same(ceiling(Rational(209, 8))*8, 216)
same(32*216, 6912)
same(16384//6912, 2)
same(4*2, 8)
same(98304 + 1024, 99328)
same(164*1024, 167936)
same(167936//99328, 1)
rounds(Rational(8, 64)*100, "12.5")
same(ceiling(Rational(255, 8))*8, 256)
same((16384//(32*256))*4//4, 2)
rounds(Rational(4, 64)*100, "6.25")
same(ceiling(Rational(124, 8))*8, 128)
same(32*128, 4096)
same(16384//4096, 4)
same(4*4, 16)
same(16//8, 2)
same(65536 + 1024, 66560)
same(228*1024, 233472)
same(233472//66560, 3)
rounds(Rational(16, 64)*100, "25")
same(128*64*2 + 2*(2*64*64*2), 49152)
same(128*64*2, 16384)
same(2*64*64*2, 16384)
same(128*128*2, 32768)
same(32768 + 2*3*16384, 131072)
same(3*64*128*2, 3*16384)
same(128*64//128, 64)
same(128*128//128, 128)
same(128*128//256, 64)
same(2*8*4, 64)
same(128*64//128 + 4, 68)
```
:::

实际吞吐量需要测量。[Dao（2023）](https://arxiv.org/pdf/2307.08691#page=10) 报告，FlashAttention-2 在 A100 80 GB SXM4 上最高达到 230 TFLOP/s，前向速度约为所测 Triton 版本的 1.3–1.5 倍。测试每批 16k 个词元，序列长度从 512 到 16k，隐藏维度 2,048，头宽度为 64 或 128。[Shah 等（2024）](https://arxiv.org/pdf/2407.08608#page=9) 报告，使用异步 `wgmma`、TMA 和线程束特化的 fp16 FlashAttention-3 在 H100 80 GB SXM5 上最高达到 740 TFLOP/s。这些结果来自论文作者的实现。本页未运行下方可选的基准测试。请在支持 CUDA 的新进程中，在导入 Triton 前设置 `TRITON_INTERPRET=0`，只加载第一个动手计算代码块的定义。这里启动器默认采用 4 个线程束、3 级流水线，并可能把 `group` 特化为 1。本课的函数比 PyTorch 公开接口多返回了逐行统计量。计时方法见模块 9。

```python norun
# Run with TRITON_INTERPRET=0 on a machine with a GPU, after the definitions of the compute block's first part.
import torch
import torch.nn.functional as F
import triton

torch.manual_seed(0)
B, H, T, D = 64, 12, 1024, 64                        # one layer of the 124M model's attention, as in the example
q, k, v = (torch.randn(B, H, T, D, device="cuda", dtype=torch.bfloat16) for _ in range(3))
flops = 4 * B * H * T * T * D // 2                   # FlashAttention-2's count under a causal mask
best = roofline(attention_bytes(B, H, H, T, D, 2), 4 * 128 * 64 * D * B * H * flash_block_pairs(T, 128, 64))
for label, fn in (("Triton kernel, BM 128, BN 64", lambda: flash_attention_forward(q, k, v, True, BM=128, BN=64)),
                  ("scaled_dot_product_attention", lambda: F.scaled_dot_product_attention(q, k, v, is_causal=True))):
    ms = triton.testing.do_bench(fn)
    print(f"{label:30s} {ms * 1e3:7.1f} us, {flops / (ms * 1e-3) / 1e12:4.0f} TFLOP/s by that count; "
          f"roofline {best['seconds'] * 1e6:.0f} us")
```

::: compute FlashAttention 前向传播：测试、计数和编译
第一个代码块是本项目 `kernels.py` 中本课需要的部分：为指定 GPU 编译并读取结果的辅助函数（连同 `acc_type`、`dot_type` 和 `torch_dtype`）、屋顶线模型，以及库中第 7–8 课那一节的前向传播：`flash_fwd_kernel` 及其启动器 `flash_attention_forward`，PyTorch 参照实现 `attention_ref` 和 `attention_lse_ref`，以及计数函数 `attention_flops`、`flash_block_pairs` 和 `attention_bytes`。kernel 保留了它的文档掩码 `HAS_DOC`，留给模块 8；这里它是关闭的。来自模块 3 的有 `SM` 和 `programs_per_sm`，即 `cuda_occupancy.h` 的占用率规则；来自模块 1 的有误差度量 `worst`。本课这份副本中新增的有：`tail_buffer`，即用于整个张量的模块 1 的投毒填充（poisoned padding）；`online_attention`，用 float64 实现的三种更新规则；`mulberry32` 和 `widget_inputs`，即小部件的输入；以及两个计数函数 `flash_tile_flops` 和 `flash_bytes_requested`。库本身没有改动。第一个代码块打印：(1) 在 fp32 和 fp16 下、因果与非因果、带分组查询注意力、长度为 77、200 和 1,024 时，kernel 与 PyTorch 的 `scaled_dot_product_attention` 的对照，以及 log-sum-exp 与 float64 的对照；(2) 用投毒的缓冲区检验掩码。第二个代码块打印：(3) 三种更新规则；(4) 小部件的默认设置，并以 $D=4$ 运行 kernel 本身。第三个代码块打印：(5) 因果块跳过（causal block skipping）的计数；(6) H100 屋顶线上的浮点运算次数和字节数；(7) 为 A100 和 H100 编译八次的 kernel 及其占用率，外加 $D=256$ 时的三次编译。它不打印计时，单独运行约需 17 秒：解释器中约 7 秒，编译约 6 秒，编译每次并行四个。
```python
import os

# Read when triton and NumPy are imported, so they come first: TRITON_INTERPRET=1 runs every kernel in Triton's
# interpreter on CPU tensors, one program at a time (Module 1); set it to 0 to run the same kernels on a GPU.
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
    Triton 3.9.0 multiplies bf16's raw 16-bit patterns as integers (NOTES.md); its fp32 products are exact."""
    if t.dtype == torch.bfloat16 and INTERPRET:
        return tl.float32
    return {torch.float16: tl.float16, torch.bfloat16: tl.bfloat16, torch.float32: tl.float32,
            torch.float64: tl.float64}[t.dtype]


def torch_dtype(tl_dtype):
    return {tl.float32: torch.float32, tl.float64: torch.float64}[tl_dtype]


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
    """Compile a @triton.jit kernel for a GPU this machine does not have, in a fresh Python process without the
    interpreter (Module 1). signature maps each runtime argument to its type ("*fp16", "i32", "fp32"); pass
    integers the launcher would fix (unit strides) in constexprs and name multiples of 16 in `aligned`, as a
    GPU launch would. Returns .asm (each stage's text; the binary as bytes) and .metadata."""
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
    """Instructions in PTX or AMDGCN text whose opcode starts with `mnemonic`. A predicate (@%p1) is skipped."""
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


# -------------------------------------------------------------------------------- speed by arithmetic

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


SM = {   # Module 3: per streaming multiprocessor, 32-bit registers, resident warps and blocks, shared memory (all, per block)
    "A100": {"registers": 65536, "warps": 64, "blocks": 32, "shared": 164 * 1024, "shared_per_block": 166912},
    "H100": {"registers": 65536, "warps": 64, "blocks": 32, "shared": 228 * 1024, "shared_per_block": 232448},
}


def programs_per_sm(gpu, registers, shared, num_warps):
    """Module 3: programs (thread blocks) of a compiled kernel resident on one SM, and the limits that bind, by the
    rules of cudaOccMaxActiveBlocksPerMultiprocessor in NVIDIA's cuda_occupancy.h (shipped with Triton): registers go
    to whole warps in units of 256, from 4 sub-partitions that each hold a quarter of the SM's registers; each
    program's shared memory gets 1,024 bytes more, reserved by the driver, and is rounded up to 128 bytes."""
    g = SM[gpu]
    per_warp = -(-registers * 32 // 256) * 256
    fits = registers <= 255 and per_warp * -(-num_warps // 4) * 4 <= g["registers"]
    limits = {"registers": g["registers"] // 4 // per_warp * 4 // num_warps if fits else 0,
              "shared memory": g["shared"] // (-(-(shared + 1024) // 128) * 128) if shared <= g["shared_per_block"] else 0,
              "warps": g["warps"] // num_warps,
              "blocks": g["blocks"]}
    n = min(limits.values())
    return n, [name for name, value in limits.items() if value == n]


# --------------------------------------------------------------- Lessons 7 and 8: FlashAttention

@triton.jit
def flash_fwd_kernel(q_ptr, k_ptr, v_ptr, o_ptr, lse_ptr, doc_ptr, n_heads, group, T, sm_scale,
                     D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr, CAUSAL: tl.constexpr,
                     HAS_DOC: tl.constexpr, ACC: tl.constexpr, DOT: tl.constexpr):
    # FlashAttention-2's forward pass, after tutorial 06-fused-attention, with masks for any T, grouped-query
    # attention (`group` query heads share a key-value head) and an optional document mask for packed sequences.
    # Tensors are contiguous: q, o (B, H, T, D); k, v (B, H / group, T, D); lse (B, H, T); doc (B, T).
    # One program per block of BM queries of one head: it streams over blocks of BN keys, keeping a running max
    # m_i, a running sum l_i and an output accumulator scaled to m_i, and never holds the T x T scores.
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
    q = tl.load(q_ptr + offs_m[:, None] * D + offs_d[None, :], mask=offs_m[:, None] < T, other=0.0).to(DOT)
    if HAS_DOC:
        doc_q = tl.load(doc_ptr + b * T + offs_m, mask=offs_m < T, other=-1)
    m_i = tl.full([BM], -float("inf"), ACC)
    l_i = tl.zeros([BM], ACC)
    acc = tl.zeros([BM, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634   # x log2(e): exp(s) = exp2(s log2 e), and exp2 is one instruction
    if CAUSAL:
        hi = tl.minimum((pid_m + 1) * BM, T)   # key blocks wholly above the diagonal are skipped
    else:
        hi = T
    for start_n in range(0, hi, BN):
        cols = start_n + offs_n
        k = tl.load(k_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0).to(DOT)
        v = tl.load(v_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0).to(DOT)
        s = tl.dot(q, tl.trans(k)).to(ACC) * qk_scale
        valid = cols[None, :] < T
        if CAUSAL:
            valid = valid & (offs_m[:, None] >= cols[None, :])
        if HAS_DOC:
            doc_k = tl.load(doc_ptr + b * T + cols, mask=cols < T, other=-2)
            valid = valid & (doc_q[:, None] == doc_k[None, :])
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


def _attention_args(q, k, v, sm_scale, doc):
    B, H, T, D = q.shape
    if k.ndim != 4 or k.shape[1] < 1 or k.shape != v.shape or k.shape != (B, k.shape[1], T, D) or H % k.shape[1]:
        raise ValueError("K and V must match and their head count must divide the query head count")
    assert D >= 16 and D & (D - 1) == 0, "the head width must be a power of 2, at least 16"
    sm_scale = 1 / math.sqrt(D) if sm_scale is None else sm_scale
    if q.device != k.device or q.device != v.device or q.dtype != k.dtype or q.dtype != v.dtype:
        raise ValueError("Q, K and V must share a device and dtype")
    if doc is not None and (doc.shape != (B, T) or doc.device != q.device or
                            doc.dtype not in (torch.int32, torch.int64)):
        raise ValueError("expected one integer document id per token on the input device")

    doc = None if doc is None else doc.contiguous()
    return B, H, T, D, H // k.shape[1], sm_scale, doc


def flash_attention_forward(q, k, v, causal=True, sm_scale=None, doc=None, BM=64, BN=64):
    """Attention output and the log-sum-exp of each query's scores. doc (B, T): a document id per token; a query
    attends only to keys of its own document (and, if causal, not after it)."""
    B, H, T, D, group, sm_scale, doc = _attention_args(q, k, v, sm_scale, doc)
    q, k, v = q.contiguous(), k.contiguous(), v.contiguous()
    o = torch.empty_like(q)
    lse = q.new_empty(B, H, T, dtype=torch_dtype(acc_type(q)))
    flash_fwd_kernel[(triton.cdiv(T, BM), B * H)](q, k, v, o, lse, doc, H, group, T, sm_scale, D=D, BM=BM, BN=BN,
                                                  CAUSAL=causal, HAS_DOC=doc is not None, ACC=acc_type(q),
                                                  DOT=dot_type(q))
    return o, lse


def attention_mask(T, causal=True, doc=None, device=None):
    """The dense boolean mask (True: may attend) that flash attention applies block by block: (T, T) or (B, T, T)."""
    mask = torch.ones(T, T, dtype=torch.bool, device=device)
    if causal:
        mask = mask.tril()
    if doc is not None:
        mask = mask & (doc[:, :, None] == doc[:, None, :])
    return mask


def attention_ref(q, k, v, causal=True, sm_scale=None, doc=None):
    """PyTorch's scaled_dot_product_attention with the same mask, in float32 (float64 for float64 inputs)."""
    dt = torch.float64 if q.dtype == torch.float64 else torch.float32
    mask = attention_mask(q.shape[2], causal, doc, q.device)
    if doc is not None:
        mask = mask[:, None]   # (B, 1, T, T): the same for every head
    out = F.scaled_dot_product_attention(q.to(dt), k.to(dt), v.to(dt), attn_mask=mask, scale=sm_scale,
                                         enable_gqa=k.shape[1] < q.shape[1])
    return out.to(q.dtype)


def attention_lse_ref(q, k, causal=True, sm_scale=None, doc=None):
    """The log-sum-exp of each query's masked, scaled scores, which the forward kernel saves."""
    D = q.shape[-1]
    group = q.shape[1] // k.shape[1]
    k = k.double().repeat_interleave(group, dim=1)
    s = q.double() @ k.transpose(-1, -2) * (1 / math.sqrt(D) if sm_scale is None else sm_scale)
    mask = attention_mask(q.shape[2], causal, doc, q.device)
    s = s.masked_fill(~(mask[:, None] if doc is not None else mask), -float("inf"))
    return torch.logsumexp(s, dim=-1)


def attention_flops(B, H, T, D, causal=True):
    """FLOPs of the two products QK^T and PV over the pairs the mask allows (T(T+1)/2 per head if causal)."""
    pairs = T * (T + 1) // 2 if causal else T * T
    return 4 * B * H * pairs * D


def flash_block_pairs(T, BM, BN, causal=True):
    """(query block, key block) pairs the forward kernel computes; T x T over BM x BN tiles if not causal."""
    blocks_m = triton.cdiv(T, BM)
    if not causal:
        return blocks_m * triton.cdiv(T, BN)
    return sum(triton.cdiv(min((m + 1) * BM, T), BN) for m in range(blocks_m))


def attention_bytes(B, H, H_kv, T, D, elem, naive=False):
    """Forward traffic: read Q, K, V and write O once, and one fp32 log-sum-exp per query. A naive kernel also
    writes the T x T scores, reads them for the softmax, writes the probabilities and reads them again for PV."""
    n = (2 * B * H + 2 * B * H_kv) * T * D * elem + 4 * B * H * T
    return n + (4 * B * H * T * T * elem if naive else 0)


# ------------------------------------------------------------------------------- new in this lesson

def worst(out, ref):
    """Module 1: the largest error of out against a float64 reference, relative to the reference's largest value."""
    diff, scale = (out.double() - ref.double()).abs().max(), ref.double().abs().max()
    return (diff / scale if scale else diff).item() if torch.isfinite(diff) else float("inf")


def tail_buffer(t, extra, fill):
    """t's values at the start of a flat buffer followed by `extra` elements of `fill`, and a view of the first
    part with t's shape: the interpreter checks no bounds, so a read or write past the end lands in the tail."""
    buf = torch.full((t.numel() + extra,), fill, dtype=t.dtype)
    buf[:t.numel()] = t.flatten()
    return buf[:t.numel()].view(t.shape), buf


print("1. The kernel against PyTorch's scaled_dot_product_attention; errors against float64 on the same inputs")
g = torch.Generator().manual_seed(0)
print("   dtype  causal  B  H/H_kv    T   D  BM/BN   error   PyTorch's  per-element bound  lse error")
cases = [(dt, causal, shape) for dt in (torch.float32, torch.float16) for causal in (False, True)
         for shape in ((1, 8, 2, 200, 64, 64, 64), (2, 4, 4, 77, 32, 32, 16))]
cases.append((torch.float16, True, (1, 4, 2, 1024, 64, 128, 64)))   # the block sizes of the compiled kernel below
for dt, causal, (B, H, H_kv, T, D, BM, BN) in cases:
    q = torch.randn(B, H, T, D, generator=g).to(dt)
    k, v = (torch.randn(B, H_kv, T, D, generator=g).to(dt) for _ in range(2))
    o, lse = flash_attention_forward(q, k, v, causal, BM=BM, BN=BN)
    exact = attention_ref(q.double(), k.double(), v.double(), causal)   # float64 from the same rounded inputs
    theirs = F.scaled_dot_product_attention(q, k, v, is_causal=causal, enable_gqa=H_kv < H)   # PyTorch in dt
    if dt == torch.float32:
        bound = (o.double() - exact).abs().max().item() <= 1e-5 * exact.abs().max().item()
    else:   # P~ rounded to fp16 before P~ V (2^-11 of each entry, 2^-25 below fp16's normal range), o rounded once
        vmax = v.double().abs().amax(dim=(2, 3)).repeat_interleave(H // H_kv, dim=1)[..., None, None]
        tol = 2 ** -11 * (vmax + exact.abs()) + T * 2 ** -25 * vmax + 1e-6
        bound = bool(((o.double() - exact).abs() <= tol).all())
    lse_err = (lse.double() - attention_lse_ref(q, k, causal)).abs().max().item()
    print(f"   {str(dt)[6:]:7s} {str(causal):6s} {B:2d} {H:2d}/{H_kv:<2d} {T:5d} {D:3d} {BM:3d}/{BN:<3d} "
          f"{worst(o, exact):8.1e} {worst(theirs, exact):9.1e}  {str(bound):17s}  {lse_err:.1e}")

print("2. Masks: q, k, v followed by NaN, o and lse followed by canaries (-7); B 1, H 2, H_kv 1, T 200, D 64, fp32")
q = torch.randn(1, 2, 200, 64, generator=g)
k, v = (torch.randn(1, 1, 200, 64, generator=g) for _ in range(2))
for causal in (False, True):
    (qv, _), (kv, _), (vv, _) = (tail_buffer(t, 64 * 64, float("nan")) for t in (q, k, v))
    o, obuf = tail_buffer(torch.zeros_like(q), 64 * 64, -7.0)
    lse, lbuf = tail_buffer(torch.zeros(1, 2, 200), 64, -7.0)
    flash_fwd_kernel[(triton.cdiv(200, 64), 2)](qv, kv, vv, o, lse, None, 2, 2, 200, 1 / 8, D=64, BM=64, BN=64,
                                                 CAUSAL=causal, HAS_DOC=False, ACC=tl.float32, DOT=tl.float32)
    exact = attention_ref(q.double(), k.double(), v.double(), causal)
    print(f"   causal {str(causal):5s}: error {worst(o, exact):.1e}, NaN in o: {bool(o.isnan().any())}; canaries "
          f"untouched: {bool((obuf[o.numel():] == -7).all() and (lbuf[lse.numel():] == -7).all())}")
```
```output
1. The kernel against PyTorch's scaled_dot_product_attention; errors against float64 on the same inputs
   dtype  causal  B  H/H_kv    T   D  BM/BN   error   PyTorch's  per-element bound  lse error
   float32 False   1  8/2    200  64  64/64   7.8e-07   7.1e-07  True               7.5e-07
   float32 False   2  4/4     77  32  32/16   2.5e-07   4.8e-07  True               5.8e-07
   float32 True    1  8/2    200  64  64/64   2.3e-07   2.3e-07  True               7.0e-07
   float32 True    2  4/4     77  32  32/16   1.2e-07   2.4e-07  True               5.1e-07
   float16 False   1  8/2    200  64  64/64   2.8e-04   2.8e-04  True               7.4e-07
   float16 False   2  4/4     77  32  32/16   3.3e-04   3.3e-04  True               6.6e-07
   float16 True    1  8/2    200  64  64/64   3.0e-04   3.0e-04  True               7.5e-07
   float16 True    2  4/4     77  32  32/16   3.3e-04   3.3e-04  True               5.5e-07
   float16 True    1  4/2   1024  64 128/64   3.1e-04   3.1e-04  True               8.2e-07
2. Masks: q, k, v followed by NaN, o and lse followed by canaries (-7); B 1, H 2, H_kv 1, T 200, D 64, fp32
   causal False: error 3.0e-07, NaN in o: False; canaries untouched: True
   causal True : error 2.0e-07, NaN in o: False; canaries untouched: True
```
```python
def online_attention(s, v, block, rule):
    """New here: attention over key blocks in float64, as one program computes it, for a score matrix s (queries x
    keys, -inf where masked) and values v. rule "FA-2" keeps an unscaled accumulator and divides by l once at the
    end; "FA-1" keeps the output normalised, dividing at every block as FlashAttention-1's Algorithm 1 does;
    "printed" is FlashAttention-2's Algorithm 1 as printed, line 10 multiplying by diag(exp(m_old - m_new))^-1.
    Returns the output, the log-sum-exp m + log l, and the number of divisions."""
    n_q = s.shape[0]
    m = torch.full((n_q,), -math.inf, dtype=torch.float64)
    l = torch.zeros(n_q, dtype=torch.float64)
    acc = torch.zeros(n_q, v.shape[1], dtype=torch.float64)
    divisions = 0
    for j in range(0, s.shape[1], block):
        sj, vj = s[:, j:j + block], v[j:j + block]
        m_new = torch.maximum(m, sj.amax(dim=1))
        alpha = torch.exp(m - m_new)                       # exp(m_old - m_new) <= 1; 0 on the first block
        p = torch.exp(sj - m_new[:, None])
        l_new = alpha * l + p.sum(dim=1)
        if rule == "FA-2":
            acc = alpha[:, None] * acc + p @ vj
        elif rule == "printed":
            acc = torch.where(alpha[:, None] > 0, acc / alpha[:, None], 0.0) + p @ vj   # diag(alpha)^-1, as printed
        else:   # FA-1: O = diag(l_new)^-1 (diag(l) alpha O + P V), normalised after every block
            acc = (l[:, None] * alpha[:, None] * acc + p @ vj) / l_new[:, None]
            divisions += acc.numel()
        m, l = m_new, l_new
    if rule != "FA-1":
        acc = acc / l[:, None]
        divisions += acc.numel()
    return acc, m + torch.log(l), divisions


print("3. One query block, three update rules, in float64 against a direct softmax")
s1 = torch.tensor([[1.0, 3.0, 2.0, 5.0]], dtype=torch.float64)    # Module 2's row, with one value per key
v1 = torch.tensor([[1.0], [-1.0], [2.0], [0.0]], dtype=torch.float64)
m, l, acc = s1[:, :2].amax(), torch.exp(s1[:, :2] - 3).sum(), (torch.exp(s1[:, :2] - 3) @ v1[:2]).item()
print(f"   scores (1, 3 | 2, 5), values (1, -1 | 2, 0), blocks of 2: after block 1, m 3, l {l:.4f}, o~ {acc:.4f}")
alpha = math.exp(3 - 5)
l2 = alpha * l + torch.exp(s1[:, 2:] - 5).sum()
acc2 = alpha * acc + (torch.exp(s1[:, 2:] - 5) @ v1[2:]).item()
print(f"   block 2 raises m to 5: o~ = {alpha:.4f} x {acc:.4f} + {(torch.exp(s1[:, 2:] - 5) @ v1[2:]).item():.4f} "
      f"= {acc2:.4f}, l = {l2:.4f}, o = {acc2 / l2:.4f}")
direct = (torch.softmax(s1, dim=1) @ v1).item()
for rule in ("FA-2", "FA-1", "printed"):
    o, lse, _ = online_attention(s1, v1, 2, rule)
    print(f"   {rule:8s} o {o.item():8.4f}, L {lse.item():.4f}")
print(f"   direct   o {direct:8.4f}, L {torch.logsumexp(s1, dim=1).item():.4f}")
g = torch.Generator().manual_seed(1)
qh, kh, vh = (torch.randn(200, 64, generator=g, dtype=torch.float64) for _ in range(3))
s = qh @ kh.T / 8
direct = torch.softmax(s, dim=1) @ vh
rose = (s[:, 64:].amax(dim=1) > s[:, :64].amax(dim=1)).sum().item()
print(f"   one head, T 200, D 64, blocks of 64 (4 key blocks); {rose} of 200 rows find a larger score after block 1")
for rule in ("FA-2", "FA-1", "printed"):
    o, lse, divisions = online_attention(s, vh, 64, rule)
    wrong = ((o - direct).abs().amax(dim=1) > 1e-9).sum().item()
    print(f"   {rule:8s} largest error {worst(o, direct):.1e}, rows off by more than 1e-9: {wrong:3d}, log-sum-exp "
          f"error {(lse - torch.logsumexp(s, dim=1)).abs().max().item():.1e}, {divisions:,} divisions")


def mulberry32(seed):
    """The flash widget's random numbers (mulberry32, as in widgets.js), in 32-bit unsigned arithmetic."""
    a = seed & 0xFFFFFFFF

    def draw():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((a ^ (a >> 15)) * (1 | a)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return draw


def widget_inputs(seed, N=16, d=4):
    """The widget's Q, K and V: N x d each, filled in that order row by row, entries (floor(9u) - 4) / 2."""
    draw = mulberry32(seed)
    return [torch.tensor([[(math.floor(draw() * 9) - 4) / 2 for _ in range(d)] for _ in range(N)],
                         dtype=torch.float64) for _ in range(3)]


print("4. The flash widget's defaults: seed 7, N 16, d 4, blocks of 4, query block 3 (queries 9-12), column 1")
Qw, Kw, Vw = widget_inputs(7)
for causal in (False, True):
    s = Qw[8:12] @ Kw.T / 2
    if causal:
        s = s.masked_fill(torch.arange(16)[None, :] > torch.arange(8, 12)[:, None], -math.inf)
    m = torch.full((4,), -math.inf, dtype=torch.float64)
    l, acc = torch.zeros(4, dtype=torch.float64), torch.zeros(4, 4, dtype=torch.float64)
    steps = 3 if causal else 4                               # causal: key block 4 lies wholly after queries 9-12
    for t in range(steps):
        sj = s[:, 4 * t:4 * t + 4]
        m_new = torch.maximum(m, sj.amax(dim=1))
        alpha = torch.exp(m - m_new)
        p = torch.exp(sj - m_new[:, None])
        l, acc, m = alpha * l + p.sum(dim=1), alpha[:, None] * acc + p @ Vw[4 * t:4 * t + 4], m_new
        if not causal:
            rose = [f"q{9 + i} x {alpha[i].item():.4g}" for i in range(4) if t > 0 and alpha[i] < 1]
            print(f"   step {t + 1}: m {[round(x, 3) for x in m.tolist()]}, rescaled: {', '.join(rose) or 'none'}")
    o = acc / l[:, None]
    direct = torch.softmax(s, dim=1) @ Vw
    print(f"   causal {str(causal):5s}: {steps} steps; o, column 1: {[round(x, 6) for x in o[:, 0].tolist()]}")
    print(f"      L: {[round(x, 4) for x in (m + torch.log(l)).tolist()]}; largest difference from the direct "
          f"softmax {(o - direct).abs().max().item():.0e}")
    ow, lw = torch.empty(1, 1, 16, 4), torch.empty(1, 1, 16)   # the kernel itself, at d = 4 and blocks of 4
    flash_fwd_kernel[(4, 1)](Qw.float()[None, None], Kw.float()[None, None], Vw.float()[None, None], ow, lw, None,
                             1, 1, 16, 0.5, D=4, BM=4, BN=4, CAUSAL=causal, HAS_DOC=False, ACC=tl.float32,
                             DOT=tl.float32)
    print(f"      the kernel at D 4, BM = BN = 4 in the interpreter: o within "
          f"{(ow[0, 0, 8:12].double() - o).abs().max().item():.0e}, L within "
          f"{(lw[0, 0, 8:12].double() - m - torch.log(l)).abs().max().item():.0e}")
```
```output
3. One query block, three update rules, in float64 against a direct softmax
   scores (1, 3 | 2, 5), values (1, -1 | 2, 0), blocks of 2: after block 1, m 3, l 1.1353, o~ -0.8647
   block 2 raises m to 5: o~ = 0.1353 x -0.8647 + 0.0996 = -0.0174, l = 1.2034, o = -0.0145
   FA-2     o  -0.0145, L 5.1852
   FA-1     o  -0.0145, L 5.1852
   printed  o  -5.2263, L 5.1852
   direct   o  -0.0145, L 5.1852
   one head, T 200, D 64, blocks of 64 (4 key blocks); 136 of 200 rows find a larger score after block 1
   FA-2     largest error 8.5e-16, rows off by more than 1e-9:   0, log-sum-exp error 8.9e-16, 12,800 divisions
   FA-1     largest error 8.5e-16, rows off by more than 1e-9:   0, log-sum-exp error 8.9e-16, 51,200 divisions
   printed  largest error 8.2e+00, rows off by more than 1e-9: 136, log-sum-exp error 8.9e-16, 12,800 divisions
4. The flash widget's defaults: seed 7, N 16, d 4, blocks of 4, query block 3 (queries 9-12), column 1
   step 1: m [4.25, 3.375, 1.125, 0.875], rescaled: none
   step 2: m [4.25, 3.375, 1.25, 2.5], rescaled: q11 x 0.8825, q12 x 0.1969
   step 3: m [4.25, 3.375, 1.625, 2.5], rescaled: q11 x 0.6873
   step 4: m [4.25, 3.375, 3.125, 2.5], rescaled: q11 x 0.2231
   causal False: 4 steps; o, column 1: [-0.366168, -1.419789, -0.644427, -0.257016]
      L: [5.6489, 3.8244, 3.6785, 3.9177]; largest difference from the direct softmax 7e-16
      the kernel at D 4, BM = BN = 4 in the interpreter: o within 3e-07, L within 5e-07
   causal True : 3 steps; o, column 1: [-1.41229, -1.471854, -0.912946, -0.404008]
      L: [4.7669, 3.7802, 2.7566, 3.5017]; largest difference from the direct softmax 7e-16
      the kernel at D 4, BM = BN = 4 in the interpreter: o within 1e-07, L within 3e-07
```
```python
def flash_tile_flops(B, H, T, D, BM, BN, causal=True):
    """New here: FLOPs the forward kernel's tensor cores execute, masked entries of the visited tiles included:
    two products of 2 BM BN D FLOPs each per (query block, key block) pair."""
    return 4 * BM * BN * D * B * H * flash_block_pairs(T, BM, BN, causal)


def flash_bytes_requested(B, H, T, D, elem, BM, BN, causal=True):
    """New here: the bytes the forward kernel asks of global memory when no cache helps: Q read and O written once,
    a log-sum-exp per query, and a BN x D tile of K and of V for every pair it visits (T a multiple of BN)."""
    return B * H * (2 * T * D * elem + 4 * T + 2 * BN * D * elem * flash_block_pairs(T, BM, BN, causal))


print("5. Causal block skipping: programs per head x key blocks visited (one key block per loop iteration)")
print("        T   BM   BN  programs  blocks visited  of   scores computed  of which allowed")
for T, BM, BN in ((200, 64, 64), (1024, 128, 64), (1024, 64, 64), (2048, 128, 64), (32768, 128, 64)):
    pairs, full = flash_block_pairs(T, BM, BN), flash_block_pairs(T, BM, BN, causal=False)
    print(f"   {T:6,d} {BM:4d} {BN:4d} {triton.cdiv(T, BM):9,d} {pairs:15,d} {full:6,d} {pairs * BM * BN:17,d} "
          f"{T * (T + 1) // 2 / (pairs * BM * BN):17.1%}")

print("6. One layer's attention forward in bf16, causal, BM 128, BN 64, on an H100's roofline (3.35 TB/s, 989 TFLOP/s)")
for label, (B, H, T, D) in (("the 124M model, b 64, T 1,024", (64, 12, 1024, 64)),
                            ("a long context, b 2, T 32,768", (2, 12, 32768, 64))):
    naive_flops, tile_flops = 4 * B * H * T * T * D, flash_tile_flops(B, H, T, D, 128, 64)
    allowed, fa2 = attention_flops(B, H, T, D), 4 * T * T * D * H * B // 2
    print(f"   {label}: {B * H} heads, {triton.cdiv(T, 128) * B * H:,} programs")
    print(f"      FLOPs: naive {naive_flops / 1e9:,.1f} G (all T x T scores), kernel {tile_flops / 1e9:,.1f} G, "
          f"allowed pairs {allowed / 1e9:,.1f} G, FA-2's count {fa2 / 1e9:,.1f} G")
    rows = (("naive: S and P written and read", attention_bytes(B, H, H, T, D, 2, naive=True), naive_flops),
            ("kernel, K and V for every tile", flash_bytes_requested(B, H, T, D, 2, 128, 64), tile_flops),
            ("kernel, each tensor once", attention_bytes(B, H, H, T, D, 2), tile_flops))
    for name, nbytes, flops in rows:
        r = roofline(nbytes, flops)
        print(f"      {name:32s} {nbytes / 1e9:8.3f} GB {r['memory_s'] * 1e6:9.1f} us memory "
              f"{r['compute_s'] * 1e6:8.1f} us compute, {r['intensity']:6.0f} FLOP/byte, {r['bound']}-bound")
    exps = 128 * (64 + 1) * B * H * flash_block_pairs(T, 128, 64)   # per tile: one per score, one per row's alpha
    print(f"      exponentials: {exps / 1e6:,.1f} million, {exps / 3.9e12 * 1e6:,.1f} us at 3.9 TFLOP/s; "
          f"the scores alone: {B * H * T * T * 2 / 2 ** 30:.2f} GiB in bf16")

print("7. Compiled: flash_fwd_kernel, bf16 in, fp32 arithmetic, causal, BM 128, BN 64, 3 stages, T a multiple of 16")
fa_sig = {"q_ptr": "*bf16", "k_ptr": "*bf16", "v_ptr": "*bf16", "o_ptr": "*bf16", "lse_ptr": "*fp32",
          "n_heads": "i32", "group": "i32", "T": "i32", "sm_scale": "fp32"}
jobs = [(target, D, warps) for target in ("sm_80", "sm_90") for D, warps in ((64, 4), (64, 8), (128, 4), (128, 8))]


def build(job):
    target, D, warps = job
    consts = {"doc_ptr": None, "D": D, "BM": 128, "BN": 64, "CAUSAL": True, "HAS_DOC": False, "ACC": tl.float32,
              "DOT": tl.bfloat16}
    return compile_for(flash_fwd_kernel, target, fa_sig, consts, num_warps=warps, num_stages=3, aligned=("T",))


def build_fp16_d8(_):   # D 8: tl.dot's K = D is below the 16 Triton 3.9.0's NVIDIA backend asks of 16-bit operands
    sig = dict(fa_sig, q_ptr="*fp16", k_ptr="*fp16", v_ptr="*fp16", o_ptr="*fp16")
    consts = {"doc_ptr": None, "D": 8, "BM": 128, "BN": 64, "CAUSAL": True, "HAS_DOC": False, "ACC": tl.float32,
              "DOT": tl.float16}
    try:
        compile_for(flash_fwd_kernel, "sm_90", sig, consts, aligned=("T",))
    except RuntimeError as error:
        return str(error).strip().splitlines()[-1]


def build_d256(job):   # D 256: the shared memory of K and V tiles against the A100's limit per program
    target, BN = job
    consts = {"doc_ptr": None, "D": 256, "BM": 64, "BN": BN, "CAUSAL": True, "HAS_DOC": False, "ACC": tl.float32,
              "DOT": tl.bfloat16}
    return compiled_facts(compile_for(flash_fwd_kernel, target, fa_sig, consts, num_stages=3, aligned=("T",)))


with ThreadPoolExecutor(4) as pool:            # each compile runs in its own process, four at a time
    d8 = pool.submit(build_fp16_d8, None)
    d256 = {job: pool.submit(build_d256, job) for job in (("sm_80", 64), ("sm_80", 32), ("sm_90", 64))}
    built = dict(zip(jobs, pool.map(build, jobs)))
print("   target  D  warps  regs  stack B  shared  mma.sync  wgmma  ex2   programs/SM  occupancy  limited by")
for (target, D, warps), c in built.items():
    f = compiled_facts(c, ("mma.sync", "wgmma.mma_async", "ex2.approx"))
    n, limits = programs_per_sm("A100" if target == "sm_80" else "H100", f["registers"], f["shared"], warps)
    cnt = f["count"]
    print(f"   {target:6s} {D:4d} {warps:5d} {f['registers']:5d} {f['spill_bytes']:8d} {f['shared']:7,d} "
          f"{cnt['mma.sync']:8d} {cnt['wgmma.mma_async']:6d} {cnt['ex2.approx']:4d} {n:12d} {n * warps / 64:10.1%}  "
          f"{', '.join(limits)}")
for key in (("sm_80", 64, 4), ("sm_90", 128, 8)):
    ttgir = built[key].asm["ttgir"]
    mma = re.findall(r"nvidia_mma<\{versionMajor = (\d), versionMinor = 0, warpsPerCTA = (\[[\d, ]+\])", ttgir)
    allocs = re.findall(r"ttg\.local_alloc.*-> !ttg\.memdesc<([\dx]+)xbf16", ttgir)
    shapes = re.findall(r"(?:mma\.sync|wgmma\.mma_async)\.(?:sync\.)?aligned\.(m\d+n\d+k\d+)", built[key].asm["ptx"])
    print(f"   {key[0]} D {key[1]}, {key[2]} warps: MMA v{mma[0][0]} with warpsPerCTA {mma[0][1]}; shared-memory "
          f"buffers {', '.join(allocs)} of bf16")
    print(f"      tensor-core instructions per thread: "
          f"{', '.join(f'{shapes.count(x)} x {x}' for x in sorted(set(shapes), key=shapes.index))}")
print(f"   D 8, fp16, sm_90: {d8.result()}")
for (target, BN), job in d256.items():
    gpu = "A100" if target == "sm_80" else "H100"
    shared, limit = job.result()["shared"], SM[gpu]["shared_per_block"]
    print(f"   D 256, BM 64, BN {BN}, 4 warps, {target}: {shared:,} B of shared memory, the {gpu} allows "
          f"{limit:,} per program: {'fits' if shared <= limit else 'too much'}")
```
```output
5. Causal block skipping: programs per head x key blocks visited (one key block per loop iteration)
        T   BM   BN  programs  blocks visited  of   scores computed  of which allowed
      200   64   64         4              10     16            40,960             49.1%
    1,024  128   64         8              72    128           589,824             89.0%
    1,024   64   64        16             136    256           557,056             94.2%
    2,048  128   64        16             272    512         2,228,224             94.2%
   32,768  128   64       256          65,792 131,072       538,968,064             99.6%
6. One layer's attention forward in bf16, causal, BM 128, BN 64, on an H100's roofline (3.35 TB/s, 989 TFLOP/s)
   the 124M model, b 64, T 1,024: 768 heads, 6,144 programs
      FLOPs: naive 206.2 G (all T x T scores), kernel 116.0 G, allowed pairs 103.2 G, FA-2's count 103.1 G
      naive: S and P written and read     6.848 GB    2044.3 us memory    208.5 us compute,     30 FLOP/byte, memory-bound
      kernel, K and V for every tile      1.110 GB     331.5 us memory    117.3 us compute,    104 FLOP/byte, memory-bound
      kernel, each tensor once            0.406 GB     121.1 us memory    117.3 us compute,    286 FLOP/byte, memory-bound
      exponentials: 460.1 million, 118.0 us at 3.9 TFLOP/s; the scores alone: 1.50 GiB in bf16
   a long context, b 2, T 32,768: 24 heads, 6,144 programs
      FLOPs: naive 6,597.1 G (all T x T scores), kernel 3,311.4 G, allowed pairs 3,298.6 G, FA-2's count 3,298.5 G
      naive: S and P written and read   206.564 GB   61661.0 us memory   6670.4 us compute,     32 FLOP/byte, memory-bound
      kernel, K and V for every tile     26.075 GB    7783.6 us memory   3348.3 us compute,    127 FLOP/byte, memory-bound
      kernel, each tensor once            0.406 GB     121.1 us memory   3348.3 us compute,   8160 FLOP/byte, compute-bound
      exponentials: 13,137.3 million, 3,368.6 us at 3.9 TFLOP/s; the scores alone: 48.00 GiB in bf16
7. Compiled: flash_fwd_kernel, bf16 in, fp32 arithmetic, causal, BM 128, BN 64, 3 stages, T a multiple of 16
   target  D  warps  regs  stack B  shared  mma.sync  wgmma  ex2   programs/SM  occupancy  limited by
   sm_80    64     4   255        0  49,152      128      0   68            2      12.5%  registers
   sm_80    64     8   146        0  49,152       64      0   34            1      12.5%  registers
   sm_80   128     4   255      240  98,304      256      0   68            1       6.2%  shared memory
   sm_80   128     8   209        0  98,304      128      0   34            1      12.5%  registers, shared memory
   sm_90    64     4   228        0  65,536        0     16   68            2      12.5%  registers
   sm_90    64     8   124        0  65,536        0      8   34            2      25.0%  registers
   sm_90   128     4   255      112 131,072        0     24   68            1       6.2%  shared memory
   sm_90   128     8   184        0 131,072        0     12   34            1      12.5%  registers, shared memory
   sm_80 D 64, 4 warps: MMA v2 with warpsPerCTA [4, 1]; shared-memory buffers 128x64, 2x64x64, 2x64x64 of bf16
      tensor-core instructions per thread: 128 x m16n8k16
   sm_90 D 128, 8 warps: MMA v3 with warpsPerCTA [8, 1]; shared-memory buffers 128x128, 3x64x128, 3x64x128 of bf16
      tensor-core instructions per thread: 8 x m64n64k16, 4 x m64n128k16
   D 8, fp16, sm_90: Input shapes should have M >= 1, N >= 1 and K >= 16
   D 256, BM 64, BN 64, 4 warps, sm_80: 172,032 B of shared memory, the A100 allows 166,912 per program: too much
   D 256, BM 64, BN 32, 4 warps, sm_80: 102,400 B of shared memory, the A100 allows 166,912 per program: fits
   D 256, BM 64, BN 64, 4 warps, sm_90: 229,376 B of shared memory, the H100 allows 232,448 per program: fits
```
:::

这些解释器实验中，fp32 输出的最大绝对误差除以参考输出的最大绝对值后低于 $10^{-6}$。fp16 误差在显示的位数上与 PyTorch 一致。fp32 用的是统一的全局尺度，而 fp16 的 `per-element bound` 一列按两次舍入估算容差，逐元素检查。假设其余运算精确，舍入 $\tilde P$ 中的正规数对单个输出分量引入的误差至多为 $2^{-11}\sum_jp_j\lvert v_j\rvert\le2^{-11}\max\lvert v\rvert$。对次正规数，再留出 $T\,2^{-25}\max\lvert v\rvert$ 的余量，因为每项的绝对误差至多为次正规数间距的一半，后续缩放不会放大它，最后除以的和也至少为 1。对正规数，最终写回还会引入约 $2^{-11}\lvert o_i\rvert$ 的误差。代码中的少量额外余量是测试时的选择，不是覆盖所有 fp32 运算的严格证明。

NVIDIA GPU 上的 [`tl.dot`](https://triton-lang.org/main/python-api/generated/triton.language.dot.html) 对 fp32 输入可能默认使用 TF32。若要检验 IEEE fp32 乘法，应在两次点积中都设置 `input_precision="ieee"`，并让参照计算使用相同精度。解释器中 log-sum-exp 的绝对误差低于 $10^{-6}$，金丝雀值未变。投毒测试能发现部分错误，却不能排除所有越界读取。在四个键块的例子中，推迟归一化将除法次数降至四分之一，实数算术下结果不变。取 $T=1{,}024$ 时，融合 kernel 接近理想带宽脊点；取 $T=32{,}768$ 时，估算结果很大程度上取决于 $K$、$V$ 的复用。取 $d_h=64$ 时，指数与矩阵运算的估计耗时相当。取 $D=128$ 和 4 个线程束时，两个构建都报告使用了栈空间。

## 本站相关内容 {#elsewhere}

[AI 系统，模块 5](../ai-systems/module_05_ZH.html#flash) 从内存流量的层面计算 FlashAttention 节省了什么，以及L2 缓存如何减少分块带来的重复读取；它还通过共享内存[对矩阵乘积分块](../ai-systems/module_05_ZH.html#tiling)，[它的模块 4](../ai-systems/module_04_ZH.html#occupancy) 计算占用率。[AI 系列模块 6](../ai/module_06_ZH.html#s10) 证明在线 softmax 能精确地计算注意力，[它的实验 3](../ai/module_06_ZH.html#lab3) 实现分块注意力。[基础模型与预训练，模块 17](../llm/module_17_ZH.html#mlp-attention) 解释分组查询注意力以及它在缓存上节省了什么，[它的模块 19](../llm/module_19_ZH.html#packing) 把多个文档打包到同一行，并屏蔽文档之间的注意力。[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels) 在训练步中打开 PyTorch 的融合注意力，并在模型浮点运算利用率（MFU）中计入注意力的浮点运算次数，[它的模块 4](../pretrain/module_04_ZH.html#model) 配置了例题所计算的那个 124M 模型。[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#roofline) 解释屋顶线模型和脊点。在本系列中，模块 2 推导了在线 softmax，模块 3 推导了占用率规则，模块 4 讲解了这个 kernel 所继承的张量核心指令、流水线缓冲区和 TF32；模块 6 用同样的运行 log-sum-exp 计算交叉熵；模块 8 从保存的 $L$ 出发编写反向传播，并加上文档掩码和滑动窗口（sliding window）；模块 9 在 GPU 上测量这样的 kernel；模块 11 解释解释器的 bf16 缺陷。

## 练习 {#exercises}

:::: exercise 哪个键值头？ {#ex-7-1} ★
Mistral 7B 有 32 个查询头和 8 个宽 128 的键值头（[基础模型与预训练，模块 17](../llm/module_17_ZH.html#mlp-attention)）。在一个由 $B=2$ 个序列组成、每个序列 $T=4{,}096$ 个词元的 batch 上，以 BM = 128、BN = 64 运行不加掩码的前向 kernel。索引从 0 开始。(a) 它启动多少个程序？(b) 程序 `(pid_m, bh) = (5, 45)` 服务于哪个序列、哪个查询头和哪个键值头，负责哪些查询，它的键行从 $K$ 的第几个元素开始？还有哪些程序读取同样的行？(c) 在 bf16 下，这一层至少要读取多少字节的 $K$ 和 $V$？如果像 `scaled_dot_product_attention` 在 `enable_gqa=True` 时文档给出的等价代码那样，为每个查询头各复制一份，代价是多少？
::: solution
(a) $\lceil4{,}096/128\rceil=32$ 个查询块乘以 $BH=64$ 个头：2,048 个程序。

(b) $b=\lfloor45/32\rfloor=1$，即第二个序列，$h=45-32=13$。每个键值头对应 $g=32/8=4$ 个查询头，所以它读取这个序列的键值头 13 // 4 = 3，即展平后的键值头中编号为 $bH_{kv}+3=11$ 的那个。它负责查询 $5\times128=640$ 到 767，它的键行从第 $11\times4{,}096\times128=5{,}767{,}168$ 个元素开始。同一序列的查询头 12 到 15（`bh` 44 到 47）各有 32 个程序，它们都读取同样的行：包括当前程序共 128 个，即另有 127 个。若加上因果掩码，不同查询块会访问长度不同的前缀。

(c) $K$ 和 $V$ 含 $2\times2\times8\times4{,}096\times128$ 个元素，即 33,554,432 字节，32 MiB，这是完全复用时的最低输入流量。为每个查询头各复制一份，要写出 $4\times32=128$ MiB 的副本，注意力随后读取这些副本，而不是那 32 MiB：为制作副本读 32 MiB，写 128 MiB，再读 128 MiB，共 288 MiB 的流量，取代了 32 MiB；而且副本存在期间要多占 128 MiB 内存。
```check
same(ceiling(Rational(4096, 128))*2*32, 2048)
same(45//32, 1)
same(45 - 32, 13)
same(Rational(32, 8), 4)
same(13//4, 3)
same(1*8 + 3, 11)
same(5*128, 640)
same(5*128 + 127, 767)
same(11*4096*128, 5767168)
same([1*32 + h0_ for h0_ in (12, 13, 14, 15)], [44, 45, 46, 47])
same(all(h0_//4 == 3 for h0_ in (12, 13, 14, 15)), True)
same(4*32, 128)
kv_ = 2*2*8*4096*128*2
same(kv_, 33554432)
same(Rational(kv_, 2**20), 32)
same(32 + 128 + 128, 288)
```
:::
::::

:::: exercise 因果掩码下的块形状 {#ex-7-2} ★★
取 $T=2{,}048$ 的一个头，带因果掩码。(a) BM = 128、BN = 64 时，运行多少个程序？它们访问多少个键块，全部分块共有多少个？在它们计算的分数中，掩码允许的占多大比例？(b) 对 BM = 64、BN = 128 再回答一遍。(c) 教程 06（v3.9.0 的 `06-fused-attention.py`）把每个程序的循环分成两个阶段：先是键 `0` 到 `start_m * BLOCK_M`，不加掩码；然后是键 `start_m * BLOCK_M` 到 `(start_m + 1) * BLOCK_M`，加掩码；每个阶段都以 `BLOCK_N` 为步长。在掩码为因果掩码时，它的 `prune_invalid_configs` 剔除所有 `BLOCK_M < BLOCK_N` 的配置。没有这条规则会出什么错？为什么本课的 kernel 不需要它？(d) 在 (a) 的大小下，本课的 kernel 为此付出了什么？
::: solution
(a) 16 个程序；程序 $m$ 访问 $2(m+1)$ 个键块，共 272 个，占全部 $16\times32=512$ 个分块的 53.1%。它们计算 $272\times128\times64=2{,}228{,}224$ 个分数，即 $T(T+\text{BM})/2$，其中掩码允许 $T(T+1)/2=2{,}098{,}176$ 个：94.2%。

(b) 32 个程序；程序 $m$ 访问 $\lceil(m+1)/2\rceil$ 个含 128 个键的块，同样是 $32\times16=512$ 个中的 272 个，同样是 $272\times64\times128=2{,}228{,}224$ 个分数。两种分块方式在这里覆盖分数矩阵的同一区域，所以比例仍是 94.2%。

(c) 取 BLOCK_M = 64、BLOCK_N = 128 和程序 1，即查询 64 到 127。它的第一阶段以 128 为步长从键 0 走到键 64，所以只运行一次，不加掩码地加载键 0 到 127：查询 64 到 126 看到了在它们之后的键。第二阶段从键 64 开始，在掩码下加载键 64 到 191，把键 64 到 127 又加了一遍。两个错误都来自一个跨在两阶段边界上的键块，而当 BLOCK_M 是 BLOCK_N 的倍数时，这不可能发生。本课的 kernel 只有一个循环，并在访问的每个块中重新构建因果掩码，因此无须这条对齐限制。

(d) 对每个访问的块的每个分数都做一次比较和一次 `tl.where`：全部 272 个块都要做，而教程只对每个程序对角线阶段中的 2 个含 64 个键的块加掩码，共 32 个块。这就是每个头 $240\times128\times64=1{,}966{,}080$ 次教程不做的逻辑比较和选择，不是实测指令数。
```check
same(Rational(2048, 128), 16)
same(sum(2*(m_ + 1) for m_ in range(16)), 272)
same(16*32, 512)
rounds(Rational(272, 512)*100, "53.1")
same(272*128*64, 2228224)
same(Rational(2048*(2048 + 128), 2), 2228224)
same(Rational(2048*2049, 2), 2098176)
rounds(Rational(2098176, 2228224)*100, "94.2")
same(Rational(2048, 64), 32)
same(sum(ceiling(Rational(m_ + 1, 2)) for m_ in range(32)), 272)
same(32*16, 512)
same(272*64*128, 2228224)
same(16*2, 32)
same(272 - 32, 240)
same(240*128*64, 1966080)
```
:::
::::

:::: exercise 注意力什么时候受限于计算？ {#ex-7-3} ★★★
用 H100 的脊点 $989/3.35\approx295.2$ FLOP/字节，数据类型为 bf16。(a) $Q$、$K$、$V$ 和 $O$ 各计一次，每个查询计 4 字节的 log-sum-exp，浮点运算按因果掩码允许的对计，每个头 $2DT(T+1)$。求 $d_h=64$ 时作为 $T$ 的函数的算术强度、宽头时它的极限，以及受限于计算的最短因果上下文。去掉掩码会有什么变化？(b) 对每个键值头有 $g=4$ 个查询头、$d_h=128$ 的分组查询注意力作答。(c) 现在计入每个访问的分块的 $K$ 和 $V$，就像 L2 中什么也留不住时那样。证明强度趋于约 BM FLOP/字节，并证明在 $d_h=64$、BN = 64 时，若查询块大小取 2 的幂，完整累加器和分数块同时驻留寄存器，就达不到脊点。(d) 说明这种计数怎样变成 FlashAttention-1 的 $\Theta(N^2d^2M^{-1})$。
::: solution
(a) 每个头 $8TD+4T$ 字节、$2DT(T+1)$ 次浮点运算，强度为 $2D(T+1)/(8D+4)$：$D=64$ 时为 $128(T+1)/516$，随着 $D$ 增大趋于 $(T+1)/4$。当 $T+1\ge1{,}190.1$ 时它达到 295.2，所以受限于计算的最短因果上下文是 $T=1{,}190$；124M 模型的 1,024 达不到，正如动手计算的 286 FLOP/字节所示（那里计的是访问的整个分块）。去掉掩码，浮点运算次数近乎翻倍为 $4DT^2$，强度为 $256T/516$，$T\ge596$ 就够了。

(b) 一个查询头分摊的字节数是 $Q$ 和 $O$ 的 $2TDe$，加上 $K$ 和 $V$ 的 $2TDe/g$：$e=2$、$g=4$ 时为 $5TD$ 字节，再加 $4T$。取 $D=128$，强度为 $2D(T+1)/(5D+4)=256(T+1)/644$，在 $T=742$ 时达到脊点。共享键值头使注意力在更短的上下文就受限于计算。头宽度趋于无穷时，极限为 $2(T+1)/5$。不用掩码时，强度为 $512T/644$，在 $T=372$ 时达到脊点。

(c) 访问的分块约有 $T^2/(2\,\text{BM}\,\text{BN})$ 个，每个带来 $2\,\text{BN}\,D\,e$ 字节的 $K$ 和 $V$：在 bf16 下共 $T^2De/\text{BM}=2T^2D/\text{BM}$ 字节，对应 $2DT^2$ 次浮点运算，强度为 BM。在 $T=32{,}768$ 时，动手计算对 BM = 128 算得 127。要达到 295.2，BM 至少需要 296，取 2 的幂就是 512。但一个程序把它的累加器（$\text{BM}\times D$）和一块分数（$\text{BM}\times\text{BN}$）保存在 fp32 寄存器中：BM = 512 时这就是 $512\times(64+64)=65{,}536$ 个值，是一个 SM 的全部寄存器，还没算上 $Q$、$\tilde P$、统计量和地址。这排除了上述寄存器布局。对 BM = 128，此模型需要大量缓存复用才会越过脊点。这个推导不排除其他布局或其他瓶颈。

(d) 一个查询块、它的累加器和它处理的分块必须放在片上，即放进 $M$ 中，所以 BM 至多是 $M/d$ 的量级；FlashAttention-1 出于同样的原因，把外层循环遍历的键块大小定为 $B_c=\lceil M/(4d)\rceil$。BM 为 $M/d$ 量级时，请求的字节数 $T^2de/\text{BM}$ 就是 $T^2d^2/M$ 的量级：这就是 FlashAttention-1 的定理 2，只是 $Q$ 与 $K$、$V$ 的角色互换了。它的命题 3 证明，不存在一个精确算法，能同时对从 $d$ 到 $Nd$ 的所有 $M$ 渐近地改进该阶。
```check
ridge_ = Rational(989*100, 335)
rounds(ridge_, "295.2")
D_ = 64
same(Rational(2*D_, 8*D_ + 4), Rational(128, 516))
same(limit(2*symbols('d0_')/(8*symbols('d0_') + 4), symbols('d0_'), oo), Rational(1, 4))
rounds(ridge_*516/128, "1190.1")
holds(128*Rational(1190 + 1, 516) >= ridge_)
holds(128*Rational(1189 + 1, 516) < ridge_)
holds(256*Rational(596, 516) >= ridge_)
holds(256*Rational(595, 516) < ridge_)
same(2*128*2 + Rational(2*128*2, 4), 5*128)
same(Rational(2*128, 5*128 + 4), Rational(256, 644))
holds(256*Rational(742 + 1, 644) >= ridge_)
holds(256*Rational(741 + 1, 644) < ridge_)
holds(512*Rational(372, 644) >= ridge_)
holds(512*Rational(371, 644) < ridge_)
same(512*(64 + 64), 65536)
holds(296 > ridge_)
holds(256 < ridge_)
```
:::
::::

## 自测 {#quiz}

```quiz
? 一个键块把某个查询的运行最大值从 $m$ 提高到 $m'$。在加上这个块之前，kernel 把它的累加器 $\tilde o$ 乘以什么？
- [x] $e^{m-m'}$，至多为 1，也就是同样用来重新缩放 $\ell$ 的因子
- [ ] $e^{m'-m}$，如 FlashAttention-2 算法 1 第 10 行所印
- [ ] $1/\ell'$，使输出保持归一化
> 已经求和的项带着 $e^{-m}$，而需要的是 $e^{-m'}$。除以 $\ell$ 只在最后一个块之后做一次。

? 除了输出，前向 kernel 还为反向传播保存什么？
- [ ] 它算出的每个分块的概率
- [ ] 每个查询的运行最大值和运行和
- [x] 每个查询一个 fp32 的 log-sum-exp，即 $L=m+\ln\ell$
> 反向传播按 $e^{S-L}$ 重新计算每个概率分块：每个查询 4 字节，而不是 $T$ 个概率。

? FlashAttention-2 为什么把遍历查询的循环放在外层、遍历键的循环放在内层？
- [ ] 这样 $K$ 和 $V$ 的每个分块只读一次
- [x] 每个程序拥有自己负责的输出行及其统计量，所以程序之间从不通信，而且一个长序列能给出许多程序
- [ ] 它比另一种顺序需要的浮点运算更少
> $K$ 和 $V$ 的每个分块都要被访问它的每个查询块读取一次，这些重复读取可以由 L2 缓存接住。
```
