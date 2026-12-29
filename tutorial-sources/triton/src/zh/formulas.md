---
title: 公式表
lead: 每个公式都要连同旁边的条件一起看。
---

## 编程模型 {#part1}

| 量 | 公式 | 条件 |
|---|---|---|
| 一维启动中的程序数 | $\lceil n/\text{BLOCK}\rceil$，`triton.cdiv(n, BLOCK)` | 每个程序一个含 BLOCK 个元素的块；$n=98{,}432$、BLOCK 为 1,024 时为 97 |
| 被掩码关掉的通道数 | $\lceil n/\text{BLOCK}\rceil\,\text{BLOCK}-n$ | 全在最后一个程序中；$n=98{,}432$、BLOCK 为 1,024 时为 896 |
| 逐元素 kernel 的字节数 | $(n_i+n_o)\,n\,e$ | 有 $n_i$ 个输入张量和 $n_o$ 个输出张量，每个张量的 $n$ 个元素各读或写一次，每个元素占 $e$ 字节。fp32 加法共搬运 $12n$ 字节。 |
| SwiGLU 激活的流量 | 融合后 $3n$，`F.silu(a) * b` 为 $5n$，`a * torch.sigmoid(a) * b` 为 $8n$ | 按 $n$ 个输出元素统计搬运的元素数。eager 路径逐个运算统计读写。数据类型相同时，乘以每个元素的字节数即可得到字节流量。 |
| 受限于内存带宽的 kernel 的屋顶线时间 | $t\ge Q/\beta$ | 指定接口的流量为 $Q$ 字节，峰值带宽为 $\beta$。H100 SXM 模型的 HBM 带宽取 3.35 TB/s，稠密 bf16 的转折点约为每字节 295 FLOP。 |
| 舍入误差 | fp16 下 $\lvert\mathrm{fl}(v)-v\rvert\le2^{-11}\lvert v\rvert$，fp32 下 $2^{-24}\lvert v\rvert$ | 在有限正规数范围内舍入到最近值。fp16 下 $2^{-11}\approx4.88\times10^{-4}$。 |
| 稳定的 softmax | $y_j=e^{x_j-m}/\sum_k e^{x_k-m}$，$m=\max_k x_k$ | 输入行非空且分数均有限时，每个指数项至多为 1。求和时仍需足够的精度。 |
| 在线 softmax，一个块 $B$ | $m'=\max(m,\max_B x)$，$d'=d\,e^{m-m'}+\sum_B e^{x-m'}$ | 初值为 $m=-\infty$、$d=0$。跳过没有有效项的块。最终 $d=\sum_j e^{x_j-m}$，求和只计有限的有效项。 |
| 合并两个部分数对 | $m=\max(m_1,m_2)$，$d=d_1e^{m_1-m}+d_2e^{m_2-m}$ | 块非空且各值有限时，该合并操作在精确算术下满足结合律和交换律。存在舍入误差时，合并顺序可能影响 $m+\ln d$。 |
| softmax 的流量，$R\times C$ | eager 为 $8RC+4R$，循环版为 $3RC$，单块融合版为 $2RC$ 个元素 | eager 模型统计五个算子的读写。循环版读取两遍输入，单块融合版只读一遍。 |
| RMSNorm 前向传播的流量 | eager $7RC+6R+C$；融合 $2RC+C$ 个元素外加每行 4 字节 | 以 PyTorch 2.16 CPU 示例中的六个 eager 操作为准。算子分派和融合取决于后端、数据类型与形状。 |
| 每次归约的洗牌级数 | $\log_2 32+\log_2 w$ | 按示例中的洗牌归约树计算，采用完整的 NVIDIA 线程束，$w$ 是 2 的幂。$w>1$ 时每个线程束交换一个 fp32 部分结果。使用原生归约指令时，计数可能改变。 |
| 每个线程的元素数 | BLOCK/(32 · `num_warps`) | 按 NVIDIA 一维块内所有线程取平均值。对有 64 条通道的 MI300 波前，用 64 替换 32。实际布局可能复制数据。 |
| 加载或存储的向量宽度 | min(每个线程一段中的元素数, 16 字节 / 元素大小, 对齐, 掩码的恒定性) | 这是这些 NVIDIA 示例中以元素为单位的上界。编译器须能证明地址满足对齐条件，掩码在向量内保持不变，尾部也不例外。 |
| 分配给一个线程束的寄存器 | $256\lceil r/8\rceil$ | 每个线程 $r$ 个寄存器；NVIDIA 的 `cuda_occupancy.h`，计算能力 7 到 12 |
| 寄存器允许的每个 SM 程序数 | $\lfloor 4\lfloor 64/\lceil r/8\rceil\rfloor/w\rfloor$ | 这里 $r>0$。四个分区各有 16,384 个寄存器。还要检查单个线程块的上限，检查时将 $w$ 向上取整到 4 的倍数。 |
| 共享内存允许的每个 SM 程序数 | $\lfloor S_{\rm SM}/(128\lceil(s+1{,}024)/128\rceil)\rfloor$ | 假设共享内存划分取最大值，并在需要时显式申请更高的上限。A100 和 H100 每个 SM 分别有 164 和 228 KiB，分别允许 $s\le166{,}912$ 和 $s\le232{,}448$ 字节。 |
| 理论占用率 | $P\,w/64$，$P=\min(P_{\rm reg},P_{\rm smem},\lfloor64/w\rfloor,32)$ | A100 和 H100 每个 SM 最多容纳 64 个线程束、32 个线程块。假设启动配置有效，每个程序对应一个线程块。 |
| 分块矩阵乘法的程序数 | $\lceil M/\text{BM}\rceil\lceil N/\text{BN}\rceil$，每个沿 $K$ 走 $\lceil K/\text{BK}\rceil$ 步 | 每个程序负责 $C$ 的一个 BM × BN 分块；含填充的分块也做完整的工作（4,100³ 的乘积用 128 × 128 × 64 的分块：7.1% 是填充） |
| 完整分块的算术强度 | $2\,\text{BM}\,\text{BN}/((\text{BM}+\text{BN})\,e)$ FLOP/字节 | 只计输入加载，每个元素 $e$ 字节，BK 在比值中约去。fp16 下 128 × 128 的分块为每字节 64 FLOP，低于 H100 的脊点 295。缓存命中可以提高按 HBM 流量计算的算术强度。 |
| 没有 L2 复用时的分块加载量 | $\lceil M/\text{BM}\rceil\lceil N/\text{BN}\rceil\lceil K/\text{BK}\rceil\,(\text{BM}+\text{BN})\,\text{BK}\,e$ 字节 | 只计完整分块的输入读取。若有不完整块，公式给出补齐后的估计。命中缓存可省去一次 HBM 读取。 |
| 覆盖 $C$ 的 $r$ 行、$c$ 列分块的程序所需的不同分块数 | $(r+c)\lceil K/\text{BK}\rceil$ | 每一步，排成一行的 $P$ 个程序需要 $1+P$ 个分块，排成正方形的 $P$ 个程序则需要 $2\sqrt P$ 个。九个程序运行九步，两种排法分别需要 90 和 54 个分块。 |
| 指针版矩阵乘法的共享内存 | sm_80 上为 $(S-1)(\text{BM}\,\text{BK}+\text{BK}\,\text{BN})\,e$；sm_90 上为 $S(\text{BM}\,\text{BK}+\text{BK}\,\text{BN})\,e$（sm_100 也是，另加 16 字节） | Triton 3.9.0，`num_stages` $S\ge2$，带启动提示；每个程序的上限为 166,912 字节（A100）和 232,448 字节（H100、B200） |
| 每个线程平均分担的累加器元素数 | 每个线程 $\text{BM}\,\text{BN}/(32\,w)$ 个 | 一个完整的 fp32 分块由 $w$ 个线程束分担。平均达到 256 个元素时，单是累加器就超过 sm_80 和 sm_90 示例中每个线程 255 个寄存器的上限。sm_100 的编译结果使用张量内存。 |

## 训练用的 kernel {#part2}

| 量 | 公式 | 条件 |
|---|---|---|
| RMSNorm 反向传播，输入 | $dx=r\,(g-\hat x\,\overline{g\odot\hat x})$，$g=dy\odot w$，$\hat x=x\,r$ | 每行 $C$ 个数，横线表示对行取平均；$r=(\overline{x^2}+\epsilon)^{-1/2}$ 由前向传播保存；$x\cdot dx=\epsilon r^2\sum_jg_j\hat x_j$ |
| RMSNorm 反向传播，增益 | $dw=\sum_{i=1}^R dy_i\odot\hat x_i$ | 对 $R$ 行求和，可用原子加法，也可分两阶段先求部分和再归约。 |
| SwiGLU 反向传播 | $db=d_{\rm out}\odot\mathrm{silu}(a)$，$da=d_{\rm out}\odot b\odot\sigma(a)\big(1+a(1-\sigma(a))\big)$ | 逐元素；$\sigma(a)$ 重计算，所以只保存 $a$ 和 $b$ |
| 中心差分 | $n=\dfrac{f(x+h)-f(x-h)}{2h}$，$\lvert a-n\rvert\le10^{-5}+10^{-3}\lvert n\rvert$ | [`gradcheck`](https://docs.pytorch.org/docs/2.16/generated/torch.autograd.gradcheck.gradcheck.html) 默认取 $h=10^{-6}$，逐项比较实数解析导数 $a$ 和数值导数。建议用 float64。在 3 附近用 fp32 表示差分区间的端点时，区间宽度的相对误差保守上界为 11.9%。 |
| 求和的舍入误差 | $\lvert\hat s-s\rvert\le\gamma_{n-1}\sum_i\lvert p_i\rvert$，$\gamma_m=mu/(1-mu)$ | 舍入到最近值，不发生上溢或下溢，且 $(n-1)u<1$。两种顺序的结果相差至多 $2\gamma_{n-1}\sum_i\lvert p_i\rvert$。对 132 个 fp32 项，$u=2^{-24}$，$2\gamma_{131}\approx1.56\times10^{-5}$。 |
| 增益梯度每个元素的原子加法次数 | $\lceil R/r\rceil$ | 将 $R$ 行按每组 $r$ 行划分，最后一组可以不足。每个程序处理一组，向每个地址加一次部分和。取 $R=65{,}536$、$r=\lceil R/132\rceil=497$，每个地址要加 132 次。网格大小并不指定程序在哪个 SM 上运行。 |
| eager 损失每个词元的显存占用 | 前向结束后约 $10V$ 字节，峰值约 $22V$ 字节 | 带 z-loss 的 `lm_loss` 只计主要项。bf16 logits 占 $2V$，fp32 副本占 $4V$，对数概率占 $4V$，log-sum-exp 反向传播的三个 fp32 临时张量再占 $12V$。不用 z-loss 时，两个估计值分别为 $6V$ 和 $14V$。 |
| 交叉熵与 z-loss 的梯度 | $\partial L/\partial x_{tj}=\bigl(p_{tj}(1+2\lambda\ell_t)-[j=y_t]\bigr)/n$ | 两项均对 $n>0$ 个有效目标取平均。对有效行，$\ell_t$ 为 log-sum-exp，$p_{tj}=e^{x_{tj}-\ell_t}$。被忽略行的梯度为零。有标签被忽略时，这与原版 `lm_loss` 的 z-loss 约定不同。 |
| 融合交叉熵的流量 | $3NVe+16N$ 字节 | 按 $N$ 个有效行、每行 $V$ 个 logit、每个 $e$ 字节估算。读两遍、写一遍，另计每行一个 int64 目标和两个 fp32 统计量，忽略单独读取目标 logit 的开销。bf16 下取 $N=65{,}536$、$V=50{,}304$，流量为 19.78 GB，按 H100 峰值带宽估算需 5.90 ms。 |
| Liger 的词元块 | $c=\min\bigl(2^{\lceil\log_2\lceil N/\lceil V/H\rceil\rceil\rceil},N\bigr)$ | 一个词元块的 $c\times V$ 个 logits 约与 $N\times H$ 的隐状态一样大；对 124M 模型的微批量为 1,024，对 8,192 个词元的 Llama 3 8B 为 256 |
| 融合线性交叉熵的缓冲区 | $2cV+2NH+4VH$ 字节 | 一个 bf16 词元块的 logits、bf16 的 $dx$ 和原地累加的 fp32 的 $dW$，在 124M 模型的微批量中共占 0.358 GB。另一个 fp32 的 CPU 实验在输入之外测得 $cV+NH+VH+cH$ 个 fp32 值，外加 $8N$ 字节。 |
| 重计算 logits | 每个词元 $+2HV$ 次浮点运算，输出层多三分之一 | 若每个词元的权重到反向传播时才确定，可以选择重算。额外矩阵运算量约占 124M 模型训练 FLOP 估计值的 9.0%，或 Llama 3 8B 权重矩阵乘积 FLOP 估计值的 2.3%。 |
| 在线注意力，一个键块 $B$ | $m'=\max(m,\max_B s)$，$\ell'=\ell\,e^{m-m'}+\sum_B e^{s-m'}$，$\tilde o'=\tilde o\,e^{m-m'}+\sum_B e^{s-m'}v$ | 初值为 $m=-\infty$、$\ell=0$、$\tilde o=0$。对该查询跳过完全被遮蔽的块。若 $\ell>0$，则 $o=\tilde o/\ell$、$L=m+\ln\ell$。空行须另行约定处理方式。 |
| 因果程序访问的键块数 | 对查询块 $m$ 为 $\lceil\min((m+1)\,\text{BM},T)/\text{BN}\rceil$ | 循环在其最后一个查询所在的块处停止；BN 整除 BM 且 BM 整除 $T$ 时，访问的分块共含 $T(T+\text{BM})/2$ 个分数 |
| 每个头的注意力前向浮点运算次数 | 朴素 $4T^2D$；kernel，因果，$2DT(T+\text{BM})$；允许的查询-键对 $2DT(T+1)$ | 每对位置做两次乘积，每次 $2D$ FLOP。因果核函数的计数假设 BM 整除 $T$ 且 BN 整除 BM。有效运算量不计被遮蔽的位置对。 |
| 每个头的注意力前向字节数 | 朴素实现 $(4TD+4T^2)e+4T$，融合后若每个张量只搬运一次，则为 $4TDe+4T$ | 每个查询头对应一个键值头。两种方案都按每个元素 $e$ 字节计算，另计每个查询 4 字节的 log-sum-exp。若不能复用缓存，因果注意力读取键和值的流量主项为 $T^2De/\text{BM}$。 |
| 因果注意力的算术强度，bf16 | 每字节 $\dfrac{2D(T+1)}{8D+4}\approx T/4$ FLOP | 只计允许的位置对，每个张量搬运一次。取 $D=64$ 时，H100 模型在 $T=1{,}190$ 处跨过脊点。若每个访问的分块都要重新加载键和值，长上下文下的算术强度约为每字节 $\text{BM}$ FLOP。 |
| 分组查询注意力的索引 | $g=H/H_{kv}$，$h_{kv}=\lfloor h/g\rfloor$，起始偏移为 $(bH_{kv}+h_{kv})TD$ | 样本和查询头下标从 0 开始，$g$ 为正整数，键和值均为形状 $(B,H_{kv},T,D)$ 的连续张量。偏移以元素为单位。该映射与 [`scaled_dot_product_attention` 的参考实现](https://docs.pytorch.org/docs/2.16/generated/torch.nn.functional.scaled_dot_product_attention.html)在 `enable_gqa=True` 时使用的 `repeat_interleave` 一致。 |
| 注意力的梯度 | $dV=P^\top dO$，$dP=dO\,V^\top$，$dS=P\circ(dP-D)$，$dQ=\tau\,dS\,K$，$dK=\tau\,dS^\top Q$ | 对单个头有 $S=\tau QK^\top$、$\tau=1/\sqrt{d_h}$。用保存的逐行 log-sum-exp $L$ 在有效位置重建 $P=e^{S-L}$，被掩码遮蔽的位置置零。行统计量 $D$ 沿列广播。若共享键和值，须在组内对 $dK$ 和 $dV$ 求和。 |
| softmax 项 | $D_i=\sum_j P_{ij}\,dP_{ij}=dO_i\cdot o_i$ | 每个查询一个 $d_h$ 个数的点积，在主循环之前计算（FlashAttention-1，附录 B）；$dS$ 的各行之和为零 |
| 注意力反向传播的矩阵运算量 | 复用中间结果时每对分块做 5 个乘积，运算量为前向的 $2.5\times$。拆分后的两个主 kernel 共做 7 个乘积，为前向的 $3.5\times$。 | 前向和反向按相同的位置对数计算，每个乘积每对位置计 $2d_h$ FLOP。[FlashAttention-2](https://arxiv.org/pdf/2307.08691#page=10) 按五个乘积计数。单独的 $dQ$ kernel 还要重算 $S$ 和 $dP$。实际分块可能包含被遮蔽的位置对。 |
| 注意力反向传播的流量，三个 kernel | 每个序列 $(7H+6H_{kv})\,T d_h e+20HT$ 字节 | 每个 kernel 的各项输入按读取一遍计算。第一个准备行统计量，第二个计算 $dK$ 和 $dV$，第三个计算 $dQ$。统计量 $L$ 和 $D$ 用 fp32。前向估计为 $(2H+2H_{kv})\,T d_h e+4HT$ 字节。 |
| 查询块 $m$ 访问的键块数 | $\lceil u/B_N\rceil-\lfloor l/B_N\rfloor$，其中 $l=\max(\min_i\mathrm{start}_i,\,mB_M-W+1)$，$u=\min(\max_i\mathrm{end}_i,\,(m+1)B_M)$ | 在块内有效查询上取极值。因果窗口含当前词元，宽度 $W\ge1$。文档连续存放，结束下标不计入文档。若分块为正方形，至多访问 $1+\lceil(W-1)/B_N\rceil$ 个键块。 |
| $dQ$ 每个元素的平均原子加法次数 | $P B_M/T$，若仅用因果掩码且分块完整、$B_M=B_N=B$，则为 $(T/B+1)/2$ | $P$ 为每个头访问的分块对数。假定查询块完整，每对分块对块内所有查询行各更新一次。原子加法的顺序可能变化。独立的 $dQ$ kernel 无须原子加法。 |

## 生产中的 kernel {#part3}

| 量 | 公式 | 条件 |
|---|---|---|
| `do_bench` 的运行次数 | 预热 $n_\text{w}=\max(1,\lfloor25/\hat t\rfloor)$ 次，计时 $n_\text{r}=\max(1,\lfloor100/\hat t\rfloor)$ 次，$\hat t$ 以 ms 计 | Triton 3.9.0 的默认值（`warmup=25`、`rep=100`，以 ms 计）；$\hat t$ = 清空 + 一次运行，由五次清空过的运行估计 |
| `do_bench` 冲刷 L2 的估计时间 | $268{,}435{,}456/\beta$ 秒 | 每次计时事件对开始前将 256 MiB 缓冲区清零。按峰值带宽 $\beta$（字节/秒）估算，A100 需 131.7 µs，H100 需 80.1 µs，B200 需 34.9 µs。缓存中仍可能留有部分数据。 |
| 一次 `do_bench` 调用的 GPU 耗时模型 | $t+5\hat t+n_\text{w}t+n_\text{r}\hat t$ | H100 示例中的 kernel 耗时 $t$ 为 5 µs 到 2 ms。每个调优键下每个被测配置约需 0.10 到 0.14 s，180 µs 的例子需 0.119 s。编译缓存未命中时另计编译开销。 |
| 屋顶线比例 | $f=\max(Q/\beta,\ W/\pi)/t$ | 根据字节数 $Q$、运算量 $W$、带宽 $\beta$ 和峰值 $\pi$ 建模，再与实测时间 $t$ 比较。前后应采用相同的精度、存储接口和计数约定。 |
| 能放进 L2 | fp32 加法：$12n\le L_2$；fp16 $N\times N$ 矩阵乘法：$6N^2\le L_2$ | $L_2$ 在 A100、H100 和 B200 上分别为 40、50 和 126.5 MiB（A100 的“40 MB”按 MiB 理解）：在 H100 上 $n\le4{,}369{,}066$，$N\le2{,}956$；在 B200 上，数据量达到 $L_2$ 的一半到全部之间时，就开始失去它在 L2 中的位置（Li 等，2026） |
| `do_bench` 的分位数 | $p=q(n-1)$，$j=\lfloor p\rfloor$，$f=p-j$，结果为 $(1-f)a_j+f\,a_{\lceil p\rceil}$ | 将 $n$ 次耗时从小到大排列为 $a$，下标从 0 开始，$0\le q\le1$。`triton.testing._quantile` 使用线性插值。八次计时的例子中，中位数为 0.1045 ms，均值为 0.123125 ms。 |
| 复制为连续张量的流量 | $2RCe$ | 形状为 $R\times C$ 的张量，每个元素占 $e$ 字节，读写各一次。对 bf16 的 $65{,}536\times768$ 张量，复制使 RMSNorm 前向估计流量从 0.202 GB 增至 0.403 GB。 |
| 融合残差加法与归一化的前向字节数 | $(4RC+C)e$ | 假设各张量数据类型相同。读入 $h$、$a$ 和增益，写出和与 $y$，不重读和，也不保存行统计量。 |
| 先做加法，再调用不透明归一化算子的前向字节数 | $(5RC+C)e+4R$ | 重新读取和，并为每行保存一个 fp32 的均方根倒数。额外流量为 $RCe+4R$ 字节。在 124M 模型的 fp32 示例中，每对多搬运 0.202 GB，24 对共 4.84 GB。 |
| 一个维度取 $n$ 种大小时编译的图数 | $\min(n,8)$；$\min(n,2)$；1 | 模块 10 分别对 `dynamic=False`、`None` 和 `True` 的观测结果。守卫条件和特殊形状可能改变图数。测试采用 PyTorch 2.16 的重编译上限 8。 |
| FP8 缩放因子和重建值 | $s=\max(s_{\min},\max_i\lvert x_i\rvert/F)$，$\hat x_i=s\cdot\mathrm{fp8}(x_i/s)$ | 假设各值有限且不全为零。模块 11 取输入数据类型的最小正规正数作为 $s_{\min}$。全零组改取 $s=1$。最大有限值 $F$ 在 E4M3 中为 448，在 E5M2 中为 57,344。 |
| E4M3 在零附近的舍入 | 设 $u=\lvert x\rvert/s$。若 $u\le2^{-10}$，舍入为零。若 $2^{-10}<u<2^{-6}-2^{-10}$，舍入为非零次正规数。 | 舍入到最近值，正好居中时取偶数。上边界的中点舍入到最小正规数的绝对值 $2^{-6}$。有限正规数范围内，相对误差至多为 $2^{-4}$。按张量缩放的示例中，22.79% 舍入为次正规数或零，其中零占全部元素的 1.54%。 |
| 沿 $K$ 带缩放因子的乘积 | $c_{ij}=\sum_g a_{ig}\,b_{gj}\sum_{k\in g}q_{ik}\,q_{kj}$ | $g$ 为沿 $K$ 每 128 个元素组成的组（$A$ 的 1 × 128 分块，$B$ 的 128 × 128 块）；取 BK = 128 时，每一步的部分乘积先缩放，再加上去。沿 $K$ 不变的缩放因子在循环之后乘到累加器上一次 |
| MX 的分块缩放因子（Rouhani 等，算法 1） | 设 $m=\max_i\lvert V_i\rvert$。当 $m>0$ 时取 $p=\min(127,\max(-127,\lfloor\log_2 m\rfloor-e))$，全零块取 $p=0$。缩放因子为 $X=2^p$。 | 每块有 32 个有限值。[E8M0 字节](https://www.opencompute.org/documents/ocp-microscaling-formats-mx-v1-0-spec-final-pdf#page=14)为 $p+127$，范围为 0 到 254，字节 255 表示 NaN。E4M3 取 $e=8$，缩放后绝对值超过 448 的部分按 448 饱和处理。MXFP8、MXFP6、MXFP4 每个元素分别占 8.25、6.25、4.25 位。 |
| 屋顶线上的 FP8 矩阵乘法 | $2MNK$ 次浮点运算，速率为 1,979 TFLOP/s（H100）或 4,500（B200）；脊点 $1{,}979/3.35=591$ FLOP/字节 | 稠密 FP8 输入、bf16 输出至少需要搬运 $MK+KN+2MN$ 字节。对规模为 $4{,}096^3$ 的乘积，H100 的计算耗时下界在 FP8 下为 69.4 µs，在 bf16 下为 139.0 µs。 |
| 124M 模型训练一步的估计峰值字节数 | $18P+NL(16d+4d_{kv}+6d_{\rm ff}+4h+8)+M_L$ | 每个参数按权重、梯度、矩估计和自动混合精度副本共 18 字节计算。取 $P=123{,}587{,}328$、$b=64$，各层按编译后计算。损失占用的字节数 $M_L$ 分别按 eager、编译后、融合三种方式计入，总量依次为 96.5、38.8、24.4 GB。不计工作区和通信缓冲区。 |
| 带残差加法和转换的 RMSNorm，每词元字节数 | eager CUDA $28d+12$；编译后 $(12d+4)+((2k+14)d+4)$；自定义算子 $(24d+4)+((2k+30)d+4)$ | 按中间层的归一化建模。残差流用 fp32，矩阵乘法用 bf16，有 $k$ 个乘积读取归一化的输出。eager 的加法和转换单独统计。若融合残差加法并写出 bf16，$k\ge2$ 时为 $(12d+4)+((2k+18)d+4)$。 |
| 训练一步的屋顶线估计 | $\hat t=\sum_i\max(Q_i/\beta,W_i/\pi)$ | 在一块 H100 上各部分串行执行，每部分搬运 $Q_i$ 字节、计算 $W_i$ FLOP。取 $\beta=3.35$ TB/s、$\pi=989$ TFLOP/s，忽略通信、启动开销和缓存效应。对 124M 模型的微批量，eager 路径估计为 219.74 ms，理想编译融合为 85.61 ms，自定义算子为 98.29 ms。实测值可能更高或更低。 |
| [AdamW](https://docs.pytorch.org/docs/2.16/generated/torch.optim.AdamW.html) 第一次更新 | $\Delta w=-\eta\lambda w_0-\eta\,g/(\lvert g\rvert+\epsilon)$ | 两个矩的初值均为零。对裁剪后的梯度 $g$，偏差修正后有 $\hat m=g$、$\hat v=g^2$。模块 12 的实验取权重衰减系数 $\lambda=0.1$。初始权重相同时，比较两次更新的差值，衰减项相消。 |
