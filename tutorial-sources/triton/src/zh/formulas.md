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

## 训练用的 kernel {#part2}

| 量 | 公式 | 条件 |
|---|---|---|
| RMSNorm 反向传播，输入 | $dx=r\,(g-\hat x\,\overline{g\odot\hat x})$，$g=dy\odot w$，$\hat x=x\,r$ | 每行 $C$ 个数，横线表示对行取平均；$r=(\overline{x^2}+\epsilon)^{-1/2}$ 由前向传播保存；$x\cdot dx=\epsilon r^2\sum_jg_j\hat x_j$ |
| RMSNorm 反向传播，增益 | $dw=\sum_{\text{行}}dy\odot\hat x$ | 跨程序的求和：用原子操作，或者用部分和加第二遍 |
| SwiGLU 反向传播 | $db=d_{\rm out}\odot\mathrm{silu}(a)$，$da=d_{\rm out}\odot b\odot\sigma(a)\big(1+a(1-\sigma(a))\big)$ | 逐元素；$\sigma(a)$ 重计算，所以只保存 $a$ 和 $b$ |
| 中心差分 | $\big(f(x+h)-f(x-h)\big)/2h$；当 $\lvert a-n\rvert\le10^{-5}+10^{-3}\lvert n\rvert$ 时通过 | gradcheck 的默认值，$h=10^{-6}$；输入为 float64，因为在 float32 下单是步长就可能偏差 11.9% |
| 求和的舍入误差 | $\lvert\hat s-s\rvert\le\gamma_{n-1}\sum_i\lvert p_i\rvert$，$\gamma_m=mu/(1-mu)$ | $n$ 项按任意顺序相加；float32 下 $u=2^{-24}$；两种顺序至多相差它的两倍，132 项时为 $1.56\times10^{-5}$ |
| 每个地址上的原子加法次数 | 行数 ÷ 每个程序的行数 | 每行一个程序时：每一行的加法都落在每个地址上；每个 H100 SM 一个程序时：65,536 行为 132 次 |
| eager 损失的内存，每个词元 | 前向传播之后 $10V$ 字节，峰值 $22V$ | 预训练实战的 `lm_loss`，带 z-loss，bf16 logits：logits $2V$，fp32 副本 $4V$，对数概率 $4V$，然后是 log-sum-exp 反向传播的三个 fp32 临时张量 $12V$；不用 z-loss 时为 $6V$ 和 $14V$ |
| 交叉熵与 z-loss 的梯度 | $\partial L/\partial x_{tj}=\bigl(p_{tj}(1+2\lambda\ell_t)-[j=y_t]\bigr)/n$ | $\ell_t$ 为该行的 log-sum-exp，$p_{tj}=e^{x_{tj}-\ell_t}$，$n$ 为未被忽略的词元数；一行之和为 $2\lambda\ell_t/n$ |
| 融合交叉熵的流量 | $3NV\times\text{元素大小}+16N$ 字节 | logits 读两遍，梯度在其上写一遍；对 bf16 下 124M 模型的 65,536 个词元为 19.78 GB，在 H100 上为 5.90 ms |
| Liger 的词元块 | $c=\min\bigl(2^{\lceil\log_2\lceil N/\lceil V/H\rceil\rceil\rceil},N\bigr)$ | 一个词元块的 $c\times V$ 个 logits 约与 $N\times H$ 的隐状态一样大；对 124M 模型的微批量为 1,024，对 8,192 个词元的 Llama 3 8B 为 256 |
| 融合线性交叉熵的内存 | $cV$ 个 logits，外加从前向传播起就存在的 $dx$（$NH$）和 $dW$（$VH$） | 精确测得为 $cV+NH+VH+cH$ 个值外加每个词元 8 字节；对 124M 模型的微批量为 0.358 GB，而 eager 为 72.5 GB |
| 重计算 logits | 每个词元 $+2HV$ 次浮点运算，输出层多三分之一 | 只在梯度无法在前向传播中确定时（`reduction="none"`）；占 124M 模型一步的 9.0%，Llama 3 8B 的 2.3% |
| 在线注意力，一个键块 $B$ | $m'=\max(m,\max_B s)$，$\ell'=\ell\,e^{m-m'}+\sum_B e^{s-m'}$，$\tilde o'=\tilde o\,e^{m-m'}+\sum_B e^{s-m'}v$ | 从 $m=-\infty$、$\ell=0$、$\tilde o=0$ 开始；最后一个块之后 $o=\tilde o/\ell$，$L=m+\ln\ell$。这个因子是乘上去的：FlashAttention-2 的算法 1 第 10 行误印成了它的倒数 |
| 因果程序访问的键块数 | 对查询块 $m$ 为 $\lceil\min((m+1)\,\text{BM},T)/\text{BN}\rceil$ | 循环在其最后一个查询所在的块处停止；BN 整除 BM 且 BM 整除 $T$ 时，访问的分块共含 $T(T+\text{BM})/2$ 个分数 |
| 每个头的注意力前向浮点运算次数 | 朴素 $4T^2D$；kernel，因果，$2DT(T+\text{BM})$；允许的查询-键对 $2DT(T+1)$ | 每个查询-键对两个乘积，各 $2D$ 次浮点运算；FlashAttention-2 和 -3 报告 $4T^2D$，在因果掩码下减半 |
| 每个头的注意力前向字节数 | 朴素 $(4TD+4T^2)\,e$；融合至少 $4TDe+4T$；每个分块的 $K$ 和 $V$ 都从内存读取时，约多 $T^2De/\text{BM}$ | 每个元素 $e$ 字节，每个查询一个 4 字节的 log-sum-exp，因果掩码；最后一项就是 FlashAttention-1 的 $\Theta(N^2d^2M^{-1})$，其中 BM 为 $M/d$ 量级 |
| 算术强度，因果，bf16 | 每个张量读一次时约为 $T/4$；每个分块都读取 $K$ 和 $V$ 时约为 BM FLOP/字节 | H100 的脊点为 295：$d_h=64$ 时从 $T=1{,}190$ 起受限于计算，而且前提是 L2 吸收了重复读取 |
| 分组查询注意力的索引 | 查询头 $h$ 的键值头为 $h$ // $g$，$g=H/H_{kv}$；它的行从元素 $(bH_{kv}+h$ // $g)\,TD$ 开始 | 与 `enable_gqa=True` 的 `scaled_dot_product_attention` 映射相同，后者用 `repeat_interleave` 重复键值头 |
| 注意力的梯度 | $dV=P^\top dO$，$dP=dO\,V^\top$，$dS=P\circ(dP-D)$，$dQ=\tau\,dS\,K$，$dK=\tau\,dS^\top Q$ | 一个头；$S=\tau QK^\top$，$\tau=1/\sqrt{d_h}$；$P$ 由保存的 log-sum-exp $L$ 逐个分块重建为 $e^{S-L}$ |
| softmax 项 | $D_i=\sum_j P_{ij}\,dP_{ij}=dO_i\cdot o_i$ | 每个查询一个 $d_h$ 个数的点积，在主循环之前计算（FlashAttention-1，附录 B）；$dS$ 的各行之和为零 |
| 反向浮点运算次数 | 每个分块对 5 个乘积，是前向的 $2.5\times$；用第二遍计算 $dQ$ 时为 7 个，$3.5\times$ | 每个乘积在每个允许的查询-键对上为 $2d_h$ 次浮点运算；FlashAttention-2 在其基准测试中按 2.5 计 |
| 反向必需字节数，三个 kernel | 每个序列 $(7H+6H_{kv})\,TDe+20HT$ | 预处理、dK/dV 和 dQ 三个 kernel 各读其输入一次；$L$ 和 $D$ 为 fp32；前向传播搬运 $(2H+2H_{kv})\,TDe+4HT$ |
| 块跳过 kernel 访问的键块数 | 查询块 $m$：$\lceil hi/B_N\rceil-\lfloor lo/B_N\rfloor$，其中 $lo=\max(\min_i\mathrm{start}_i,\,mB_M-W+1)$，$hi=\min(\max_i\mathrm{end}_i,\,(m+1)B_M)$ | 因果；min 和 max 取遍该块的查询，文档为连续的词元段；没有文档时去掉 min 和 max 项，没有窗口 $W$ 时去掉第二项；有窗口且块为方形时，每个查询块至多访问 $W/B_N+1$ 个键块 |
| $dQ$ 每个条目的原子加法次数 | （每个头的分块对数）$\times B_M/T$；因果且 $B_M=B_N=B$ 时：$(T/B+1)/2$ | 每个能看到这一行的键块做一次 fp32 加法，其顺序在 GPU 上每次运行都会变 |

## 生产中的 kernel {#part3}

| 量 | 公式 | 条件 |
|---|---|---|
| `do_bench` 的运行次数 | 预热 $n_\text{w}=\max(1,\lfloor25/\hat t\rfloor)$ 次，计时 $n_\text{r}=\max(1,\lfloor100/\hat t\rfloor)$ 次，$\hat t$ 以 ms 计 | Triton 3.9.0 的默认值（`warmup=25`、`rep=100`，以 ms 计）；$\hat t$ = 清空 + 一次运行，由五次清空过的运行估计 |
| `do_bench` 的 L2 清空 | $268{,}435{,}456\ \text{字节}/\beta$ | 每次计时运行之前把 256 MiB 的缓冲区清零，位于计时事件之外：A100 上 131.7 µs，H100 上 80.1 µs，B200 上 34.9 µs |
| 一次 `do_bench` 调用的 GPU 时间（自动调优每个配置、每个键的代价） | $t+5\hat t+n_\text{w}t+n_\text{r}\hat t$ | kernel 时间为 $t$；在 H100 上约 0.10 到 0.14 s（180 µs 时为 0.119 s），另加每个配置一次编译 |
| 屋顶线比例 | $f=\max(Q/\beta,\ W/\pi)/t$ | $Q$ 为必需字节数（算法需要的每一遍都把每个张量读或写一次），$W$ 为浮点运算次数，$\beta$ 为带宽，$\pi$ 为峰值，$t$ 为测得的时间；即 Proton 的 `util`；流式复制最好也就约 0.9，最好的注意力和矩阵乘法为 0.75 到 0.9 |
| 能放进 L2 | fp32 加法：$12n\le L_2$；fp16 $N\times N$ 矩阵乘法：$6N^2\le L_2$ | $L_2$ 在 A100、H100 和 B200 上分别为 40、50 和 126.5 MiB（A100 的“40 MB”按 MiB 理解）：在 H100 上 $n\le4{,}369{,}066$，$N\le2{,}956$；在 B200 上，数据量达到 $L_2$ 的一半到全部之间时，就开始失去它在 L2 中的位置（Li 等，2026） |
| `do_bench` 的分位数 | 排序后的时间 $a$，点 $p=q(n-1)$：$(1-(p-\lfloor p\rfloor))\,a_{\lfloor p\rfloor}+(p-\lfloor p\rfloor)\,a_{\lceil p\rceil}$ | `triton.testing._quantile`，即 NumPy 默认的线性方法；含一个离群值的八次计时：中位数 0.1045，均值 0.123125 |
| 连续副本的字节数 | $2RCe$ | $R\times C$ 张量的每个元素读一次、写一次，每个 $e$ 字节；与 RMSNorm 前向传播搬运的一样多，所以 bf16 下 $65{,}536\times768$ 时为 0.403 GB 而不是 0.202 GB |
| 在一个 kernel 中做残差加法和归一化 | $(4RC+C)e$ | 读 $h$、$a$ 和增益，写出和与 $y$；这是 Inductor 为用 PyTorch 写成的这一步生成的融合代码至少需要的 |
| 先做加法，再做算子后面的归一化 | $(5RC+C)e+4R$ | 归一化把和读回来，并写出 1/rms，多出 $RCe+4R$：对 float32 下 124M 模型的微批量，每对 0.202 GB，24 对共 4.84 GB |
| 一个维度取 $n$ 种大小时编译的图数 | $\min(n,8)$；$\min(n,2)$；1 | `dynamic=False`；默认值 `None`；`dynamic=True`。PyTorch 2.16 的 `recompile_limit` 为 8；超过之后，调用以 eager 模式运行，在 `fullgraph=True` 下则抛出 `FailOnRecompileLimitHit` |
| FP8 缩放因子和量化后的值 | $s=\max_i\lvert x_i\rvert/F$，$\hat x_i=s\cdot\mathrm{fp8}(x_i/s)$ | E4M3 时 $F=448$，E5M2 时为 57,344；最大值取遍一个张量、一行、一个 1 × 128 分块或一个 128 × 128 块 |
| E4M3 在哪里损失精度 | 低于 $2^{-6}s=\max\lvert x\rvert/28{,}672$：次正规数；低于 $2^{-10}s=\max\lvert x\rvert/458{,}752$：零 | 在正规数范围内，无论缩放因子是多少，舍入都让值移动至多其自身的 $2^{-4}$；在像 LLaMA2-7B 那样的激活上每个张量一个缩放因子：22.8% 为次正规数，1.54% 为零 |
| 沿 $K$ 带缩放因子的乘积 | $c_{ij}=\sum_g a_{ig}\,b_{gj}\sum_{k\in g}q_{ik}\,q_{kj}$ | $g$ 为沿 $K$ 每 128 个元素组成的组（$A$ 的 1 × 128 分块，$B$ 的 128 × 128 块）；取 BK = 128 时，每一步的部分乘积先缩放，再加上去。沿 $K$ 不变的缩放因子在循环之后乘到累加器上一次 |
| 一个块的 MX 缩放因子（Rouhani 等，2023，算法 1） | $X=2^{\lfloor\log_2\max_i\lvert V_i\rvert\rfloor-e}$，存储为 E8M0 字节 $\lfloor\log_2\max_i\lvert V_i\rvert\rfloor-e+127$ | 每块 32 个元素；E4M3 时 $e=8$；缩放后大于 448 的元素被钳制；MXFP8、MXFP6 和 MXFP4 每个元素分别为 8.25、6.25 和 4.25 位 |
| 屋顶线上的 FP8 矩阵乘法 | $2MNK$ 次浮点运算，速率为 1,979 TFLOP/s（H100）或 4,500（B200）；脊点 $1{,}979/3.35=591$ FLOP/字节 | 稠密；FP8 输入和 bf16 输出搬运 $MK+KN+2MN$ 字节；在 H100 上，4,096³ 乘积需要 69.4 µs，bf16 下为 139.0 µs |
| 一步的峰值内存，124M 模型 | $18P+N\,L\,(16d+4d_{kv}+6d_{\rm ff}+4h+8)+\text{损失}$ | $P=123{,}587{,}328$ 个参数（权重、梯度、Adam 的矩、自动混合精度的 bf16 副本）；预训练实战对编译后各块的统计：$b=64$ 时，用 eager、编译后和融合的损失分别为 96.5、38.8 和 24.4 GB |
| 带残差加法和转换的 RMSNorm，每词元字节数 | eager CUDA $28d+12$；编译后 $(12d+4)+((2k+14)d+4)$；自定义算子 $(24d+4)+((2k+30)d+4)$ | fp32 残差流，bf16 乘积，有 $k$ 个乘积读取归一化的输出；eager 的加法和转换单独统计；接过加法并以 bf16 写出的算子在 $k\ge2$ 时需要 $(12d+4)+((2k+18)d+4)$ |
| 一个训练步的屋顶线 | $\sum_{\text{部分}}\max(\text{字节数}/3.35\,\text{TB/s},\ \text{浮点运算次数}/989\,\text{TFLOP/s})$ | 一块 H100，没有重叠：这是一个下限。对 124M 模型的微批量，eager 为 219.74 ms，编译后为 85.61 ms，把本系列的 kernel 作为自定义算子时为 98.29 ms |
| AdamW 对一个条目的第一次更新 | $\Delta w=-\eta\,g/(\lvert g\rvert+\epsilon)$ | 偏差修正后的矩 $\hat m=g$，$\hat v=g^2$；只要 $\lvert g\rvert\gg\epsilon$ 就是 $\pm\eta$，所以被舍入改变的极小梯度会让权重移动 $\eta$ 的一部分 |
