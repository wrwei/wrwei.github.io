---
title: 公式表
lead: 每个公式都要连同旁边的条件一起看。
---

## 编程模型 {#part1}

| 量 | 公式 | 条件 |
|---|---|---|
| 一维启动中的程序数 | $\lceil n/\text{BLOCK}\rceil$，`triton.cdiv(n, BLOCK)` | 每个程序一个含 BLOCK 个元素的块；$n=98{,}432$、BLOCK 为 1,024 时为 97 |
| 被掩码关掉的通道数 | $\lceil n/\text{BLOCK}\rceil\,\text{BLOCK}-n$ | 全在最后一个程序中；$n=98{,}432$、BLOCK 为 1,024 时为 896 |
| 逐元素 kernel 的字节数 | $(\text{输入数}+\text{输出数})\times n\times\text{元素大小}$ | 每个张量读或写一次；加法在 fp32 下搬运 $12n$ 字节 |
| SwiGLU 激活的字节数 | 融合 $3n$；`F.silu(a) * b` $5n$；`a * torch.sigmoid(a) * b` $8n$ 个元素 | eager 模式的 PyTorch 每个运算运行一个 kernel，每个都经过内存 |
| 受限于内存带宽的 kernel 的屋顶线时间 | $t\ge\text{字节数}/\text{带宽}$ | 一个下界；H100 上为 3.35 TB/s，其脊点为 295 FLOP/字节 |
| 舍入误差 | fp16 下 $\lvert\mathrm{fl}(v)-v\rvert\le2^{-11}\lvert v\rvert$，fp32 下 $2^{-24}\lvert v\rvert$ | 舍入到最近，规格化数；$2^{-11}\approx4.88\times10^{-4}$ |
| 稳定的 softmax | $y_j=e^{x_j-m}/\sum_k e^{x_k-m}$，$m=\max_k x_k$ | 值与不减 $m$ 时相同；没有指数超过 0，所以不会溢出 |
| 在线 softmax，一个块 $B$ | $m'=\max(m,\max_B x)$，$d'=d\,e^{m-m'}+\sum_B e^{x-m'}$ | 从 $m=-\infty$、$d=0$ 开始；最后一个块之后 $d=\sum_j e^{x_j-m}$ |
| 合并两个部分数对 | $m=\max(m_1,m_2)$，$d=d_1e^{m_1-m}+d_2e^{m_2-m}$ | 满足结合律和交换律；log-sum-exp $=m+\ln d$ |
| softmax 的流量，$R\times C$ | eager $8RC+4R$，循环版 $3RC$，融合 $2RC$ 个元素 | eager：五个算子，每个操作数都往返内存 |
| RMSNorm 前向传播的流量 | eager $7RC+6R+C$；融合 $2RC+C$ 个元素外加每行 4 字节 | eager：六个算子，这是 `F.rms_norm` 在 PyTorch 2.16 的 CPU 版本上、Hugging Face 的 `LlamaRMSNorm` 在任何设备上的运行方式；在 GPU 上，`F.rms_norm` 是一个融合 kernel |
| 每次归约的洗牌次数 | $\log_2 32+\log_2 w$ | NVIDIA，$w$ 个线程束，整行在一个块中；$w>1$ 时每个线程束 4 字节共享内存 |
| 每个线程的元素数 | BLOCK/(32 · `num_warps`) | 一维块分摊到一个程序的各个线程上（MI300 上每个线程束为 64） |
| 加载或存储的向量宽度 | min(每个线程一段中的元素数, 16 字节 / 元素大小, 对齐, 掩码的恒定性) | Triton 的合并访存 pass 和加载的降级；只有当 `n` 是 16 的倍数时，掩码 `offs < n` 的恒定性才是 16 |
| 分配给一个线程束的寄存器 | $256\lceil r/8\rceil$ | 每个线程 $r$ 个寄存器；NVIDIA 的 `cuda_occupancy.h`，计算能力 7 到 12 |
| 寄存器允许的每个 SM 程序数 | $\lfloor 4\lfloor 64/\lceil r/8\rceil\rfloor/w\rfloor$ | 65,536 个寄存器分在 4 个子分区中；若 $256\lceil r/8\rceil\,w>65{,}536$ 则为零 |
| 共享内存允许的每个 SM 程序数 | $\lfloor S_{\rm SM}/(128\lceil(s+1{,}024)/128\rceil)\rfloor$ | 从 Ampere 起；$S_{\rm SM}$ 在 A100 上为 164 KB，在 H100 上为 228 KB；$s\le$ 166,912 或 232,448 字节 |
| 占用率 | $P\,w/64$，$P=\min(P_{\rm reg},P_{\rm smem},\lfloor64/w\rfloor,32)$ | A100 和 H100：每个 SM 64 个线程束、32 个线程块 |
| 分块矩阵乘法的程序数 | $\lceil M/\text{BM}\rceil\lceil N/\text{BN}\rceil$，每个沿 $K$ 走 $\lceil K/\text{BK}\rceil$ 步 | 每个程序负责 $C$ 的一个 BM × BN 分块；含填充的分块也做完整的工作（4,100³ 的乘积用 128 × 128 × 64 的分块：7.1% 是填充） |
| 一个分块的算术强度 | $2\,\text{BM}\,\text{BN}/((\text{BM}+\text{BN})\,e)$ FLOP/字节 | 从全局内存加载，每个元素 $e$ 字节；BK 消去；fp16 下 128 × 128 为 64，低于 H100 的 295 |
| 没有 L2 复用时的分块加载量 | $\lceil M/\text{BM}\rceil\lceil N/\text{BN}\rceil\lceil K/\text{BK}\rceil\,(\text{BM}+\text{BN})\,\text{BK}\,e$ 字节 | 每个程序从 HBM 读取自己的分块；乘积的浮点运算次数除以这个量，就是分块的算术强度 |
| 覆盖 $C$ 的 $r$ 行、$c$ 列分块的程序所需的不同分块数 | $(r+c)\lceil K/\text{BK}\rceil$ | $P$ 个程序排成一行：每步 $(1+P)$ 个；排成正方形：$2\sqrt P$ 个（教程 03：90 对 54） |
| 指针版矩阵乘法的共享内存 | sm_80 上为 $(S-1)(\text{BM}\,\text{BK}+\text{BK}\,\text{BN})\,e$；sm_90 上为 $S(\text{BM}\,\text{BK}+\text{BK}\,\text{BN})\,e$（sm_100 也是，另加 16 字节） | Triton 3.9.0，`num_stages` $S\ge2$，带启动提示；每个程序的上限为 166,912 字节（A100）和 232,448 字节（H100、B200） |
| 累加器的寄存器 | 每个线程 $\text{BM}\,\text{BN}/(32\,w)$ 个 | fp32 累加器，$w$ 个线程束；达到 256 个或更多时，sm_80 和 sm_90 的构建会溢出；sm_100 把它放在张量内存中 |
