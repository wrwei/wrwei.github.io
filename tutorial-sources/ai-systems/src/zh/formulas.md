---
title: 公式表
lead: 每个公式都要连同旁边的条件一起看。
---

## 并发 {#concurrency}

| 量 | 公式 | 条件 |
|---|---|---|
| 阿姆达尔定律 | $S(p)=\dfrac{1}{(1-f)+f/p}$ | $f$ 是可以分给 $p$ 个工作者的那部分时间所占的比例；$S<1/(1-f)$。 |
| 古斯塔夫森定律 | $S_{\rm scaled}(p)=(1-f)+fp$ | 并行部分随 $p$ 增长，而串行部分保持不变。 |
| Karp–Flatt 指标 | $e=\dfrac{1/S-1/p}{1-1/p}$ | 由在 $p$ 个工作者上实测的加速比 $S$ 推算出的串行比例。 |
| 交错 | $\binom{m+n}{m}$；$\dfrac{(km)!}{(m!)^k}$ | 分别有 $m$ 步和 $n$ 步的两个线程；各有 $m$ 步的 $k$ 个线程。 |
| 最坏情况下的 CAS 尝试次数 | $1+2+\cdots+n=\tfrac{n(n+1)}{2}$ | $n$ 个线程都在第一次 CAS 之前读取，并且每次失败之后，都在下一次 CAS 成功之前重新读取。 |
| 流水线吞吐量 | $1/\max_k t_k$ | 各阶段时间为 $t_k$；最慢的阶段是瓶颈。 |
| 无负载时的流水线延迟 | $\sum_k t_k$ | 项到达时每个阶段都空闲。 |
| Little 定律 | $L=\lambda W$ | 稳态：系统中的平均项数、到达率、每一项在系统中停留的平均时间。 |

## GPU 内部 {#gpu}

| 量 | 公式 | 条件 |
|---|---|---|
| 线程束取回的扇区数 | 它的 32 个地址触及的不同 32 字节扇区的个数 | 相邻的 4 字节字为 4 个；步长为 8 个字或更大时为 32 个。 |
| 访问效率 | 用到的字节数 / 取回的字节数 | 合并访问时为 100%；每个通道各在自己的扇区中时为 12.5%。 |
| 占用率 | 驻留的线程束数 / 最大线程束数 | 受每个 SM 的寄存器、共享内存、线程数和线程块数限制。 |
| 寄存器允许的线程数 | $\lfloor65{,}536/(\text{每线程寄存器数}\times\text{线程块大小})\rfloor\times\text{线程块大小}$ | H100 SM，只计完整的线程块；至多 2,048 个。 |
| $n\times n$ 乘积的流量 | 不复用时 $2n^3$ 个数；使用 $b\times b$ 的块时 $2n^3/b$ 个数 | 另加写出 $C$ 的 $n^2$ 个数。 |
| 算术强度 | FLOPs / 搬运的字节数 | 低于约 295 FLOP/字节时，H100 上的内核受内存限制。 |
| 逐元素运算 $y=ax+b$，bf16 | 每 4 字节 2 次 FLOPs $=0.5$ FLOP/字节 | $k$ 个未融合的运算组成的运算链每个元素搬运 $4k$ 字节；融合后为 4 字节。 |
| 标准注意力，一个头 | $4N^2+4Nd$ 个数 | 写出并读回分数矩阵和概率矩阵。 |
| FlashAttention，一个头 | $2Nd(1+N/B_r)$ 个数；如果重复读取命中缓存，约为 $4Nd$ 个 | 每个线程块处理 $B_r$ 行查询。 |
| MFU | $\dfrac{\text{每步模型 FLOPs}/\text{每步时间}}{\text{设备数}\times\text{峰值 FLOP/s}}$ | 模型 FLOPs 常用简便公式 $6ND$ 估算。 |

## 通信与完整的训练步 {#communication}

| 量 | 公式 | 条件 |
|---|---|---|
| 一条消息 | $\alpha+n/\beta$ | 延迟 $\alpha$，带宽 $\beta$，$n$ 字节。 |
| 环形 all-reduce | $2(p-1)\,\alpha+\dfrac{2(p-1)}{p}\,\dfrac{n}{\beta}$ | $p$ 个进程；$2(p-1)$ 步，每步 $n/p$ 字节。 |
| 树形 all-reduce，简单形式 | $2\log_2p\,\big(\alpha+n/\beta\big)$ | $p$ 为 2 的幂；$2\log_2p$ 步中每一步都发送整条消息；流水线化的树更快。 |
| 交点 | $n^*=\dfrac{\big(2(p-1)-2\log_2p\big)\,\alpha\beta}{2\log_2p-2(p-1)/p}$ | 小于 $n^*$ 时树更快。 |
| 分层 all-reduce | $\dfrac{2(g-1)}{g}\,\dfrac{n}{\beta_{\rm in}}+\dfrac{2(s-1)}{s}\,\dfrac{n/g}{\beta_{\rm out}}$ | $s$ 台服务器，每台 $g$ 个 GPU：在服务器内部做 reduce-scatter，在服务器之间对 $1/g$ 的数据做 all-reduce，再在内部做 all-gather；只计带宽项。 |
| Reduce-scatter 或 all-gather | 用环时为 $\dfrac{p-1}{p}\,\dfrac{n}{\beta}$；分阶段时为 $\dfrac{g-1}{g}\,\dfrac{n}{\beta_{\rm in}}+\dfrac{s-1}{s}\,\dfrac{n/g}{\beta_{\rm out}}$ | 带宽项是 all-reduce 的一半；只计带宽项。 |
| 一步的计算时间 | $\dfrac{6NT}{G\,P_{\rm peak}\,e}$ | $T$ 个词元，$G$ 个峰值为 $P_{\rm peak}$ 的 GPU，实际达到的比例为 $e$；简便公式 $6ND$。 |
| 每个 GPU 的模型状态 | $\big(4+12/\text{DP}\big)\,\dfrac{N}{\text{TP}\cdot\text{PP}}$ 字节 | bf16 的权重和梯度；优化器状态分片到各个副本上（ZeRO-1）。梯度用 fp32 保存时，再加 $2N/(\text{TP}\cdot\text{PP})$。 |
| 每个 GPU 的模型状态，ZeRO-2 | $\big(2+14/\text{DP}\big)\,\dfrac{N}{\text{TP}\cdot\text{PP}}$ 字节 | 梯度也分片；累积梯度时，每个微批量都要对自己的梯度做 reduce-scatter。 |
| 每层每个词元的激活 | $8d+\dfrac{4d+4h_{kv}+6d_{\rm ff}}{\text{TP}}$ 字节 | bf16，FlashAttention，RMSNorm 和 SwiGLU MLP，不用 dropout，不用序列并行；TP 1 时为 $12d+4h_{kv}+6d_{\rm ff}$。在一前一后调度中，流水线的第一个阶段保存的激活，相当于一个微批量经过全部 $L$ 层。 |
| 激活检查点 | 每层每个词元 $2d$ 字节，外加一层的激活 | 多一次前向传播：计算 $\times\tfrac43$；使用 TP 时，每层的 all-reduce 由四次变为六次。 |
| 数据并行 all-reduce | 每个 GPU $2N/(\text{TP}\cdot\text{PP})$ 字节，用环，或跨服务器分阶段进行 | 优化器状态分片时，先做 reduce-scatter，再对更新后的权重做 all-gather。只有 reduce-scatter 能被隐藏，而且累积梯度时，只能在最后一个微批量的反向传播期间隐藏，这段时间约为该微批量计算的 $\tfrac23$。 |
| 张量并行 all-reduce | 每步 $4\times(L/\text{PP})\times m$ 次，每次为微批量词元数 × 宽度 × 2 字节 | 在基本实现中位于关键路径上；每个副本 $m$ 个微批量。 |
| 流水线气泡 | 忙碌时间的 $(p-1)/m$；调度的 $(p-1)/(m+p-1)$ | $p$ 个阶段，$m$ 个微批量；忙碌时间包括张量并行 all-reduce。 |
