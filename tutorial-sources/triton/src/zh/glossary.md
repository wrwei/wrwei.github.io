---
title: 术语表
lead: 查阅课程中使用的术语。
---

## 编程模型 {#part1}

| English | 中文 | 含义 |
|---|---|---|
| Program | 程序 | Triton kernel 的一个运行实例。在这里的 NVIDIA 示例中，每个程序作为一个线程块在一个流式多处理器上运行，包含 `num_warps` 个线程束（默认 4 个）。 |
| Grid | 网格 | 一次启动的全部程序，沿一到三个轴编号。网格大小可以用元组指定，也可以根据启动参数（`meta`）计算。 |
| Block (Triton) | 块（Triton） | 一个程序处理的张量。这里的块在编译时确定形状，各轴长度都是 2 的幂，总计不超过 $2^{20}$ 个元素。编译器决定如何存放这些值。 |
| Offsets | 偏移 | 相对于基址指针、以元素为单位的索引。向量示例中，将 `pid * BLOCK + tl.arange(0, BLOCK)` 加到指针上就得到一个地址块。 |
| Mask | 掩码 | 用于 `tl.load` 或 `tl.store` 的布尔条件。条件为假的位置跳过该次访存。加载时该位置的返回值由 `other=` 指定，省略时值未定义。 |
| Lane | 通道 | 在 Triton 块中指一个元素的位置，在线程束中指一个硬件线程的位置。一个线程可以处理块中的多个元素。 |
| `tl.constexpr` | `tl.constexpr` | 编译时确定的值，例如块大小。改变带有此标记的 kernel 参数，就会选用不同的特化版本。 |
| Triton interpreter | Triton 解释器 | 导入 Triton 前设置 `TRITON_INTERPRET=1`，即可在 CPU 上用 NumPy 逐个运行程序。解释器不做通用的边界检查，也不模拟 GPU 调度。在 Triton 3.9.0 中，直接对 bf16 做加法可能会把原始位模式当成整数相加。 |
| Specialisation | 特化 | 根据参数特征编译不同版本。这里启动器可以标记按 16 字节对齐的指针和能被 16 整除的整数，并把整数 1 特化为常量。 |
| `compile_for` | `compile_for` | 本系列的离线编译辅助函数，目标可以是 `sm_80`、`sm_90`、`sm_100` 或 `gfx942`。它假设指针按 16 字节对齐。`compiled_facts` 读取静态指令数、寄存器数、栈或暂存空间大小以及共享内存用量。 |
| Vector load | 向量加载 | 用一条指令加载多个相邻元素。例如 NVIDIA 的 `ld.global.v4.b32` 和 AMD 的 `global_load_dwordx4` 都为每个活跃线程加载 16 字节。 |
| Arithmetic intensity | 算术强度 | 在指定存储层级上，每传输一个字节所做的浮点运算次数。低于屋顶线脊点时，模型预测吞吐量受带宽限制。H100 SXM 的带宽按 3.35 TB/s 计，普通 fp32（67 TFLOP/s）的屋顶线脊点约为 20 FLOP/字节，张量核心上稠密 bf16 矩阵乘法（989 TFLOP/s）的脊点约为 295 FLOP/字节。 |
| Roofline time | 屋顶线时间 | 理想条件下的耗时估算。用传输字节数除以带宽，用浮点运算次数除以相应的峰值算力，两者取较大值。流量和带宽必须对应同一存储层级。 |
| Fusion | 融合 | 把多步运算合并为一个 kernel，让中间结果有机会留在片上，省去写入全局内存再读回的过程。 |
| Reduction | 归约 | 沿指定轴或对整个块合并数值。Triton 用 `tl.reduce` 和相应的组合函数实现 `tl.max` 和 `tl.sum`。 |
| Row per program | 每个程序一行 | 把矩阵的每一行分配给一个程序，整行一起处理，或分成小块依次处理。 |
| Numerically stable softmax | 数值稳定的 softmax | 对于由有限 logits 组成的非空行，先减去行最大值，再取指数。指数函数的自变量都不大于 0，至少一项的值等于 1，因此分母至少为 1。 |
| `other=` | `other=` | `tl.load` 中被屏蔽位置的填充值。选取时要考虑后续变换，确保填充项不影响结果。softmax 用 −inf，它不改变最大值，取指数后又变为 0。 |
| Safe softmax | 安全 softmax | Milakov 和 Gimelshein（2018）所述的三遍稳定 softmax。先求最大值，再对平移后的指数值求和，最后归一化。按流式访问计算，每个元素读 3 次、写 1 次。 |
| Online softmax | 在线 softmax | 在同一遍中求出最大值和归一化分母。当最大值从 $m$ 增至 $m'$，先把已有的和乘以 $e^{m-m'}$，再加上新项。按流式访问计算，生成完整输出时每个元素读 2 次、写 1 次。 |
| Eager decomposition | eager 分解 | 用多个独立的 PyTorch eager 算子实现一次运算。对每个实际生成的中间张量，流量模型会计入写出以及后续算子读回的开销。 |
| 1/rms (`rstd`) | 1/rms | RMSNorm 为反向传播保存加上正则项后的均方根倒数 $r=(\overline{x^2}+\epsilon)^{-1/2}$，每行一个 float32 值。LayerNorm 保存均值和 $(\sigma^2+\epsilon)^{-1/2}$。 |
| Warp shuffle | warp 洗牌 | PTX 的 `shfl.sync` 指令让同一线程束中参与操作的通道直接交换寄存器值，无须经过共享内存。 |
| Butterfly reduction | 蝶形归约 | 在完整线程束的示例中，`shfl.sync.bfly` 依次使用偏移量 16、8、4、2、1。每一步，通道 $i$ 将编号 $i$ 与偏移量按位异或，得到伙伴通道的编号，再合并两者的值。最终所有通道都得到归约结果。 |
| Cross-warp reduction | 跨线程束归约 | 把不同线程束的部分结果合并起来。在 H100 的 softmax 示例中，各线程束将结果写入共享内存，经过 `bar.sync` 屏障后再用洗牌指令完成归约。 |
| `ex2.approx.f32` | `ex2.approx.f32` | PTX 中近似计算 $2^x$ 的指令。这里 Triton 将 float32 的 `tl.exp` 转换成先乘以 $\log_2 e$ 再执行这条指令，机器码中对应的是 `MUFU.EX2`。 |
| `redux.sync` | `redux.sync` | 一条 PTX 指令即可完成的线程束归约。从 `sm_80` 起，Triton 3.9.0 可将它用于支持的 32 位整数归约。在 `sm_100` 上，softmax 示例还用它对 float32 求最大值。 |
| Triton IR (TTIR) | Triton IR | 这里编译时生成的第一种中间表示。它用针对整个块的 MLIR 操作描述 kernel，此时还没有将元素分配给线程。 |
| Triton GPU IR (TTGIR) | Triton GPU IR | 面向 GPU 的中间表示，为张量分配布局并记录线程束数。编译器可以在这个阶段选择张量核心操作、安排软件流水线。 |
| Layout | 布局 | 张量元素与持有它们的线程、线程内寄存器位置之间的映射，或元素在共享内存中的位置安排。 |
| Blocked layout | 分块布局 | 由每个线程的元素数、每个线程束的线程数、每个线程块的线程束数和轴顺序（`sizePerThread`、`threadsPerWarp`、`warpsPerCTA`、`order`）描述的分布模式。张量较大时，重复这一模式来覆盖整个张量。 |
| MMA layout | MMA 布局 | 张量核心计算结果的布局。示例中 `#ttg.nvidia_mma` 的版本 2 对应 Ampere 的 `mma.sync`，版本 3 对应 Hopper 的 `wgmma`。 |
| Shared layout | 共享内存布局 | 分块在共享内存中的存放方式。例如 `swizzled_shared` 利用异或重新排列元素组，减少存储体冲突。 |
| PTX | PTX | NVIDIA 的虚拟指令集。LLVM 的 NVPTX 后端生成 PTX，再由 `ptxas` 汇编成机器码。 |
| SASS, cubin | SASS，cubin | SASS 是 NVIDIA GPU 的机器码，cubin 是存放机器码的二进制文件。可以用 `cuobjdump -sass` 或 `nvdisasm` 查看指令。 |
| ptxas | ptxas | NVIDIA 的 PTX 汇编器，同时负责分配寄存器。在这里测试的 Triton 3.9.0 wheel 包中，sm_80 使用 CUDA 12.9 的汇编器，sm_90 和 sm_100 使用 CUDA 13.4 的 `ptxas-blackwell`。 |
| Predication | 谓词执行 | 用谓词寄存器控制一条指令是否执行。向量加法的 PTX 用 `@%p1` 等谓词阻止被屏蔽的访问，无须分支。 |
| Constancy | 恒定性 | Triton 的轴分析能够保证的、从对齐位置开始连续取相同值的元素个数。掩码的恒定性限制了它所控制的加载的向量宽度。 |
| Spill | 溢出 | 寄存器不足时，编译器可能把值暂存到本地内存。`cuobjdump -res-usage` 报告的 `STACK` 是栈帧大小。要判断溢出情况，还需查看 SASS 中本地内存的存储（`STL`）和加载（`LDL`）指令。 |
| Occupancy | 占用率 | 每个 SM 驻留的线程束数除以硬件上限（A100 和 H100 上均为 64）。基于 `cuda_occupancy.h` 的模型根据寄存器、共享内存、线程束和线程块四项限制估算占用率上限。寄存器以每线程束 256 个为单位分配，所以每线程用 33 个或 40 个占用的空间相同。 |
| Wavefront | 波前 | AMD 架构中对应于线程束的概念。MI300X（gfx942）上的一个波前包含 64 个线程。 |
| Tile | 分块 | 矩阵中的一个矩形区域。在基本矩阵乘法中，一个程序用 $A$ 的 BM × BK 分块和 $B$ 的 BK × BN 分块计算 $C$ 的一个 BM × BN 分块。 |
| K loop | K 循环 | 矩阵乘法中沿公共维度进行的循环。每一步加载 $A$ 和 $B$ 各一个分块，将二者的乘积加到累加器中。 |
| Accumulator | 累加器 | 一个输出分块的各项累加结果。这里的示例用 fp32 累加，到最后存储时才转成输出类型。寄存器压力过大时，部分值可能溢出到本地内存。 |
| `tl.dot` | `tl.dot` | Triton 的分块矩阵乘法。`tl.dot(a, b, acc)` 计算 $ab+\text{acc}$。编译器是否使用张量核心取决于目标硬件、形状、类型和精度设置。 |
| `mma.sync` | `mma.sync` | 一个线程束协作执行的矩阵乘加指令。在 A100 的 fp16 示例中，`cp.async` 先把分块复制到共享内存，`ldmatrix` 再将 m16n8k16 的操作数加载到寄存器。 |
| `wgmma` | `wgmma` | Hopper 上由线程束组执行的异步矩阵乘加。在 H100 示例中，四个线程束组成一组，协作执行 m64n128k16，操作数来自共享内存。 |
| `tcgen05.mma` and tensor memory | `tcgen05.mma` 和张量内存 | 在 B200 示例中，矩阵乘积在张量内存中累加。一个线程块可寻址的张量内存为 256 KiB。kernel 用 `tcgen05.alloc` 分配空间，用 `tcgen05.ld` 读回结果。 |
| Software pipelining (`num_stages`) | 软件流水线 | 让后续迭代的加载与当前计算重叠执行。在使用对齐指针的示例中，流水线取 $S$ 级时，A100 版在共享内存中缓冲 $S-1$ 对分块，H100 版缓冲 $S$ 对。 |
| Grouped ordering (`GROUP_M`) | 分组程序顺序 | 按程序编号递增的顺序分配输出分块，先沿列向下走过至多 `GROUP_M` 行，再移到右边一列。这样可能提高 L2 复用率。哪些程序同时执行由硬件决定。 |
| TF32 | TF32 | 一种张量核心输入格式，保留 fp32 的 8 位指数和 10 位显式小数。在 A100 和 H100 的示例中，`tl.dot` 对 fp32 输入默认使用 TF32，可能直接截断而不舍入。 |
| `input_precision` | `input_precision` | `tl.dot` 处理 fp32 输入时的精度选项。这里的 NVIDIA 后端支持 `"tf32"`、`"tf32x3"`（三次乘积）、`"ieee"`、`"bf16x3"` 和 `"bf16x6"`。解释器忽略这个选项。 |
| Tensor descriptor and TMA | 张量描述符和张量内存加速器 | 描述符记录基址、形状、步长和分块形状。在这里的 Hopper 和 Blackwell 编译结果中，张量内存加速器整块复制数据，读取时对越界部分补零，写入时忽略越界部分。启动器应确保基址和行跨度按 16 字节对齐，列步长为一个元素。 |
| `triton.autotune` | `triton.autotune` | 按指定参数和张量类型缓存配置的装饰器。未命中缓存时，可先用 `prune_configs_by` 缩小候选范围，再用 `do_bench` 比较配置。对会被修改的输出，试跑之间要重置，正常调用时也要做好初始化。 |
| Split-K | Split-K | 多个程序各自负责 $K$ 的一部分，计算同一个输出分块的部分结果。示例用原子加把结果累加到初始化为零的 fp32 矩阵 $C$ 中。更新顺序可能影响舍入结果。 |

## 训练用的 kernel {#part2}

| English | 中文 | 含义 |
|---|---|---|
| `torch.autograd.Function` | `torch.autograd.Function` | 一个带有静态方法 `forward` 和 `backward` 的类，告诉自动求导怎样对它看不到内部的运算（例如 Triton kernel）求导；通过 `.apply` 调用 |
| Vector–Jacobian product | 向量-雅可比积 | 传入的梯度乘以运算的输出对输入的雅可比矩阵，计算时不构造雅可比矩阵；反向传播返回的就是它 |
| `ctx.save_for_backward` | `ctx.save_for_backward` | 为反向传播保存张量，便于自动求导检查版本计数。块大小等元数据可直接存为 `ctx` 的属性。 |
| `ctx.needs_input_grad` | `ctx.needs_input_grad` | 一个布尔值元组，`forward` 的每个输入一个，说明反向传播必须计算哪些梯度；冻结的权重的梯度可以跳过 |
| Saved tensors | 保存的张量 | 为反向传播保留的前向值。所保存的张量可能与输入共享存储空间，把两者都算作新分配会高估开销。 |
| Recomputation | 重计算 | 在反向传播中重新计算一个值而不是保存它，当算术比字节便宜时值得这样做：例如 SwiGLU 反向传播中的 $\sigma(a)$，以及 FlashAttention 的反向传播由保存的 log-sum-exp 重建的 $P$ 的各个分块（模块 8） |
| gradcheck | gradcheck | `torch.autograd.gradcheck` 将解析导数与数值差分作比较。宜用双精度，并避开不可导点。`fast_mode=True` 检查投影结果。 |
| Reentrant backward | 可重入的反向传播 | 在 gradcheck 中，对相同输入重复反向传播，所得梯度之差必须在 `nondet_tol` 容差内。这项检查本身无法断定梯度是否正确。 |
| Atomic add | 原子加 | `tl.atomic_add` 在指定作用域内，对参与线程以不可分割的方式完成同一地址上的读取、加法和写回。并发加法的顺序可能变化。 |
| Two-stage reduction | 两阶段归约 | 各程序将部分和写入各自的存储区。第二遍可按固定顺序求和，避免争用最终输出。 |
| Contention | 争用 | 许多程序向同一个地址累加，它们的原子加法必须一个接一个地进行 |
| Bitwise reproducible | 逐位可复现 | 在相同条件下重复运行，输出的每一位都一致。对同一地址并发执行浮点原子加法可能改变末位。 |
| Logits | logits | 输出层为每个词元给出的 $V$ 个分数，对隐状态 $x$ 为 $xW^{\top}$；一个含 $N$ 个词元的 batch 有 $N\times V$ 个值 |
| Log-sum-exp | log-sum-exp | $\ell=\log\sum_je^{x_j}$，softmax 归一化项 $Z$ 的对数；一个词元的交叉熵是 $\ell-x_y$ |
| z-loss | z-loss | 每个词元加上的 $\lambda\ell^2$，它把 $\log Z$ 拉向 0；PaLM 用的是 $\lambda=10^{-4}$ |
| Ignore index | 忽略索引 | 例如 −100 这样的整数目标值。该行不计入损失和均值的分母，梯度为零。若一个批次中没有有效行，示例会报错。 |
| In-place gradient | 原地梯度 | 在前向传播中用梯度覆盖 logits。复用的前提是独占这块存储且原值已无用。反向传播中缩放梯度仍可能需要临时空间。 |
| Held bytes | 持有的字节 | 示例中的 `Held` 用 `TorchDispatchMode` 跟踪可见且仍存活的存储。峰值包含可见的临时空间。设备实际内存用量还受工作区和分配器缓存影响。 |
| Fused linear cross-entropy | 融合线性交叉熵 | 在各个词元块上一起计算输出层和损失，每个词元块的 logits 立即变成 $dx$ 和 $dW$ 的一份，所以只存在一个词元块的 logits |
| Chunk | 词元块 | 融合线性交叉熵一起处理的 $c$ 个连续词元 |
| Reference cycle (interpreter) | 解释器中的引用环 | Triton 3.9.0 的解释器把一次启动的参数存储保留在一个引用环中，Python 只在其循环垃圾回收器运行时才释放它 |
| `target_nll` | `target_nll` | Liger 在指数和中排除目标项，再计算 $\operatorname{softplus}(\log d_{\neq y}+m-x_y)$。预测置信度很高时，这样可以减小相消误差。 |
| FlashAttention | FlashAttention | 采用在线 softmax 的分块注意力。在精确算术下，使用相同掩码时，其结果与稠密注意力一致，且无需在 HBM 中存放完整的 $T\times T$ 分数矩阵和概率矩阵。 |
| Output accumulator | 输出累加器 | 每个查询的 $\tilde o=\sum_j e^{s_j-m}v_j$，保存在寄存器中，运行最大值增大时乘以 $e^{m-m'}$，最后一个块之后除以 $\ell$ |
| Rescale factor | 重新缩放因子 | 用 $e^{m_{\rm old}-m_{\rm new}}$ 同时缩放 $\ell$ 和 $\tilde o$。遇到首个含有限分数的块时，因子为零。此前应跳过完全被遮蔽的块，避免计算 $-\infty-(-\infty)$。 |
| Deferred normalisation | 推迟归一化 | FlashAttention-2 在循环之后只除以 $\ell$ 一次，而 FlashAttention-1 在每个块之后都要除：在 $T_c$ 个键块上，除法次数少 $T_c$ 倍 |
| Saved log-sum-exp | 保存的 log-sum-exp | $L=m+\ln\ell$，每个查询一个 fp32 数，前向传播存储它，使反向传播能把每个概率分块重建为 $e^{S-L}$ |
| Query block | 查询块 | 一个程序负责同一个头的至多 BM 个查询。批量大小为 $B$，头数为 $H$ 时，示例使用网格 $(\lceil T/\text{BM}\rceil,BH)$。 |
| Causal block skipping | 因果块跳过 | 采用因果掩码时，处理到包含最后一个查询位置的键块即可停止。可以跳过全部位于未来的分块。 |
| Diagonal block | 对角块 | 与程序的查询重叠的键块；只有这种块需要逐个分数地施加因果掩码 |
| Split-Q | Split-Q | FlashAttention-2 把一个程序的查询行分给它的各个线程束，使没有哪个线程束需要另一个线程束的部分结果；Triton 编译出的布局也是这样做的（4 个线程束时 `warpsPerCTA = [4, 1]`） |
| Grouped-query attention in a kernel | kernel 中的分组查询注意力 | $g=H/H_{kv}$ 个查询头读取同一个键值头，通过索引找到它；不复制 $K$ 和 $V$ |
| Head width as a constexpr | 作为 constexpr 的头宽度 | 示例在编译时固定 $D$，要求它是至少为 16 的 2 的幂。对特定操作数类型，硬件和编译器还可能有其他限制。 |
| Compulsory traffic | 必需流量 | kernel 无法避免的字节：对注意力的前向传播，即 $Q$、$K$ 和 $V$ 各读一次、$O$ 写一次，以及 log-sum-exp |
| Requested traffic | 请求的流量 | kernel 向全局内存请求的字节，包括重复读取；其中有多少到达 HBM 取决于 L2 缓存 |
| Base-2 softmax | 以 2 为底的 softmax | 将分数乘以 $\log_2 e$，在 NVIDIA GPU 上就可以用 `ex2.approx` 计算指数。存储 log-sum-exp 和重建概率时须使用一致的底数。 |
| $D$ (delta) | $D$ | $D_i=\mathrm{rowsum}(dO\circ O)_i$，softmax 的梯度要减去的项；由一个小的预处理 kernel 计算，所以构成 $dS$ 不需要再遍历一次键 |
| dK/dV kernel | dK/dV kernel | 一个程序负责一个键值头中的一个键块，对相关查询块和组内所有查询头的贡献进行累加，得到 $dK_j$ 和 $dV_j$。 |
| Second pass for $dQ$ | 计算 $dQ$ 的第二遍 | 每个查询块另由一个程序重算 $S$、$P$ 和 $dP$，在本地累加 $dQ_i$。两个阶段合计每对分块做七次矩阵乘法，避免并发争写。 |
| Atomic accumulation of $dQ$ | $dQ$ 的原子累加 | 各 dK/dV 程序通过原子加法向 $dQ$ 写入自己的贡献。采用五次乘法的算法每对分块可省两次乘法，但累加顺序可能变化。 |
| GQA gradient sum | GQA 梯度求和 | 共享的键值头的 $dK$ 和 $dV$ 把它的 `group` 个查询头的贡献加起来；在一个 dK/dV 程序内循环完成时不需要原子操作，但程序数少 `group` 倍 |
| Document mask | 文档掩码 | 一行可拼接多篇文档。因果文档掩码允许词元关注自身以及同一文档中更早的词元。 |
| Spans | 跨度 | 对每个词元，给出其文档第一个词元的位置和最后一个词元之后的位置；当文档是连续的词元段时，它们给出掩码以及程序必须访问的块的范围 |
| Block skipping for documents and windows | 文档和窗口的块跳过 | 根据允许访问的键区间缩小查询块的循环范围。跨越区间边界的分块仍需逐元素应用掩码。 |
| BlockMask | BlockMask | PyTorch FlexAttention 的记录，说明掩码的各个分块（默认 128 × 128）是空的、部分的（内部有掩码）还是满的（不带掩码计算） |
| Sliding-window attention | 滑动窗口注意力 | 每个查询只看到截至它自己的最后 $W$ 个键；代价按 $TW$ 而不是 $T^2$ 增长，循环两端都有界 |
| Fused RoPE | 融合 RoPE | 在注意力 kernel 加载 $q$ 和 $k$ 时就按它们位置的角度旋转它们，并在存储之前把 $dq$ 和 $dk$ 转回去，而不是单独遍历内存 |
| Spill placement | 溢出位置 | `STL` 和 `LDL` 等本地内存指令可能表示寄存器溢出。检查操作数和指令在循环中的位置，估算重复开销，再在设备上做性能分析。 |

## 生产中的 kernel {#part3}

| English | 中文 | 含义 |
|---|---|---|
| Stream | 流 | GPU 工作的有序队列。主机发起调用后通常异步返回。依赖关系允许时，不同流上的操作可以重叠。 |
| CUDA event | CUDA 事件 | 在同一条流中记录两个计时事件，等待第二个事件完成。`start.elapsed_time(end)` 给出设备时间线上经过的毫秒数，包括命令之间的空隙。 |
| `triton.testing.do_bench` | `triton.testing.do_bench` | Triton 的计时器：一次不计时的调用（编译在这次调用中完成），一个由五次清空过的运行得出的估计，以毫秒确定次数的预热运行和计时运行，每次计时运行之前清空 L2；默认返回均值，也可以返回分位数 |
| L2 flush | L2 清空 | Triton 3.9.0 的 `do_bench` 在计时前将一个 256 MiB 的缓冲区清零，目的是挤出缓存中的数据。实际驱逐情况取决于设备，模型中的复用模式可能不同。 |
| Hot and cold | 热与冷 | 热的基准测试在仍留在 L2 中的张量上重复运行 kernel；冷的基准测试先把它们逐出；B200 上解码步的一个 NVFP4 矩阵乘积，热时需要 7.09 µs，从 HBM 流式读取时需要 12.64 µs（Li 等，2026） |
| `do_bench_cudagraph` | `do_bench_cudagraph` | 对 CUDA 图中成批回放的调用计时，分摊启动开销。各次调用之间不清空 L2。 |
| Launch-bound timing | 受限于启动的计时 | 若主机提交工作的速度太慢，起始事件与短核函数之间的空隙可能导致测得的核函数耗时偏高。 |
| Achieved bandwidth, achieved FLOP/s | 达到的带宽，达到的 FLOP/s | 将模型估算的字节数或 FLOP 数除以耗时。根据必需字节数计算的有效带宽可能与硬件计数器测得的 HBM 带宽不同。 |
| Proton | Proton | Triton 的性能分析器（`triton.profiler`）：按命名的作用域给出 kernel 时间，根据附上的指标给出达到的带宽和 FLOP/s，给出 `util`，并做带停顿原因的程序计数器采样；命令行工具为 `proton` 和 `proton-viewer` |
| Stall reason | 停顿原因 | 被采样的线程束无法发出指令的原因（`stalled_long_scoreboard`、`stalled_barrier` 等），由 Proton 的 `pcsampling` 模式或 Nsight Compute 按源代码行统计 |
| Nsight Compute (`ncu`) | Nsight Compute | NVIDIA 的 kernel 性能分析器：为选定的启动收集硬件计数器，给出相对于峰值的吞吐量、缓存命中率、实际达到的占用率，以及按源代码行列出的停顿原因 |
| Clock locking | 锁定时钟 | 限制时钟频率以减小计时波动。`nvidia-smi --lock-gpu-clocks` 针对 GPU 核心时钟。显存时钟另行控制。 |
| Autotuner caches | 自动调优器的缓存 | 在内存中：进程存续期间每个键（键参数和张量的数据类型）所选的配置；在磁盘上，用 `cache_results=True` 或 `TRITON_CACHE_AUTOTUNING=1` 时，计时结果保存在 `TRITON_CACHE_DIR` 中 |
| Graph break | 图中断 | Dynamo 停止记录、用普通 Python 运行一段代码、再开始一张新图的地方；两侧的运算无法融合，`fullgraph=True` 会失败 |
| Guard | 守卫 | 对缓存图进行的条件检查，例如检查形状或数据类型。若条件不满足，可能有其他图可以匹配，否则系统可能重新编译或退回 eager 执行。 |
| FakeTensor | fake 张量 | 带有形状、数据类型、步长和设备但不带数据的张量；Dynamo、AOTAutograd 和 Inductor 都用它们来追踪，所以 kernel 启动无法在它们上面运行 |
| Custom operator | 自定义算子 | `torch.library.custom_op` 用 `namespace::name` 这样的名称注册算子。本例中 `torch.compile` 将其视为不透明调用。所支持的设备取决于算子的实现。 |
| Schema | schema | 算子的签名，由类型提示推断，例如 `(Tensor x, Tensor weight, float eps) -> (Tensor, Tensor)`；`Tensor(a!)` 标出算子会写入的参数 |
| `mutates_args` | `mutates_args` | 算子会写入的参数；它必须准确，而修改自己输入的算子不能注册自动求导公式 |
| Fake implementation | fake 实现 | 用 `register_fake` 注册的函数：由输入的大小、数据类型、步长和设备给出输出的这些属性，不带数据，大小可以是符号化的 |
| `register_autograd` | `register_autograd` | 给自定义算子一个反向函数，以及一个 `setup_context`，后者从输入和输出中保存反向传播需要的东西；两者都必须是可追踪的 |
| `torch.library.opcheck` | `torch.library.opcheck` | 用示例输入检查算子注册、自动求导集成、模拟输出和动态编译。还要另行对照参考实现或用 `gradcheck` 检验梯度值。 |
| `triton_op` and `wrap_triton` | `triton_op` 和 `wrap_triton` | `triton_op` 向 `torch.compile` 公开算子内部操作。用 `wrap_triton` 让核函数调用可被追踪。执行需要有适用于目标设备的实现。 |
| Layout constraint | 布局约束 | Inductor 必须为算子的输入提供的步长：对自定义算子，默认与 eager 模式完全相同；带 `torch.Tag.needs_contiguous_strides` 时为连续的；对 Triton kernel，为 eager 模式的步长顺序 |
| Recompilation | 重新编译 | 调用与所有缓存版本都不匹配时再编译一张图。本实验使用 PyTorch 2.16，`recompile_limit` 设为 8，第一张图也计入上限。 |
| SymInt | SymInt | 符号整数，例如能处理多种形状的图中的某个张量维度。守卫条件和约束限制它的取值范围。 |
| Persistent reduction | 持久化归约 | 将一次归约所需的工作集保留在一个块中的 Inductor 核函数。所测构建中可通过 `triton_per_` 前缀识别。是否采用这种方式取决于编译器的启发式规则。 |
| E4M3 and E5M2 | E4M3 和 E5M2 | 两种 FP8 格式：3 个尾数位、最大值 448（PyTorch 的 `torch.float8_e4m3fn`，Triton 的 `fp8e4nv`），或者 2 个尾数位、最大值 57,344（`torch.float8_e5m2`，`fp8e5`）；Micikevicius 等（2022）建议权重和激活用 E4M3，梯度用 E5M2 |
| Quantisation scale | 量化缩放因子 | 用正缩放因子 $s$ 将一组数编码为 $\mathrm{fp8}(x/s)$，重建时乘回该因子。示例对全零组取因子 1。 |
| Per-tensor, per-row and blockwise scaling | 按张量、按行和按块缩放 | 整个张量一个缩放因子，每行（或每列）一个，或者每块一个，例如 DeepSeek-V3 对激活用 1 × 128 分块、对权重用 128 × 128 块；只有沿 $K$ 不变的缩放因子才能在 K 循环之后乘到矩阵乘法的累加器上 |
| Subnormal | 次正规数 | 绝对值小于最小正正规数（E4M3 中为 $2^{-6}$）的非零可表示数。采用中点取偶舍入时，最小正次正规数的一半会舍入到零。 |
| Massive activation | 巨量激活 | 少数几个比其余激活大几千倍的激活之一（在 LLaMA2-7B 的一个隐状态中为 2,622，而绝对值的中位数为 0.2，Sun 等，2024）；它决定与它共用的任何缩放因子 |
| MX formats (microscaling) | MX 格式（微缩放） | MXFP8、MXFP6 和 MXFP4：由 32 个元素组成的块，元素为 FP8、FP6 或 FP4，共用一个 E8M0 缩放因子（Rouhani 等，2023）；Blackwell 的张量核心在硬件中施加这些缩放因子 |
| E8M0 | E8M0 | 在 `torch.float8_e8m0fnu` 中，字节 $0\le s\le254$ 表示 $2^{s-127}$。字节 255 表示 NaN。该格式不表示零缩放因子。 |
| `tl.dot_scaled` | `tl.dot_scaled` | Triton 对 MX 操作数的乘积，格式有 `"e2m1"`、`"e4m3"`、`"e5m2"`、`"bf16"`、`"fp16"`（3.9.0 中没有 FP6），缩放因子为形状 $[M,K/32]$ 和 $[N,K/32]$ 的 `uint8` 张量；在 B200 上为带 `.block_scale.block32` 的 `tcgen05.mma`，在 H100 上向上转换为 bf16 |
| `max_num_imprecise_acc` | `max_num_imprecise_acc` | 在 `sm_90` 的 FP8 示例中，这个 `tl.dot` 选项限制张量核心沿 $K$ 累加多长后将部分和提升到 fp32 寄存器。默认值 $2^{30}$ 超过了测试中的尺寸。 |
| K-major | K 主序 | 以 $K$ 方向连续的方式存储；FP8 `wgmma` 只接受共享内存中 K 主序的操作数，所以 $K\times N$ 的操作数让 H100 的构建付出 kernel 内的转置，而 $N\times K$（`nn.Linear` 保存权重的方式）则不会 |
| `cvt.rn.satfinite` | `cvt.rn.satfinite` | H100 的构建把 fp32 转换为 FP8 所用的 PTX 转换指令：就近舍入，并饱和到有限值；解释器的转换这两点都做得不对 |
| `tl.math.div_rn` | `tl.math.div_rn` | 测试的 NVIDIA 构建中，就近舍入除法使用 `div.rn.f32`，普通 fp32 除法使用 `div.full.f32`。统一舍入规则可以消除一种数值差异来源。 |
| `min_dot_size` | `min_dot_size` | NVIDIA 后端对编译后的 `tl.dot` 要求的最小 $K$：FP8 为 32，16 位类型为 16，fp32 为 8，fp64 为 4；解释器接受 1 |
| Backward operator | 反向算子 | 注册为第二个自定义算子、并从交给 `register_autograd` 的公式中调用的反向 kernel，使 AOTAutograd 能用 fake 张量追踪反向传播 |
| Autocast rule | 自动混合精度规则 | `torch.library.register_autocast(op, device, dtype)`：在自动混合精度区域内，算子的浮点输入在它运行之前转换为 `dtype`，就像自动混合精度对其列表上的运算所做的那样 |
| `use_triton` switch | `use_triton` 开关 | 综合项目在 `GPTConfig` 中的字段，它用本系列的 kernel 替换 RMSNorm、SwiGLU 的激活、注意力和损失，同时保留每个参数的名字，所以检查点能加载进任一版本 |
| Fusion wall | 融合墙 | 本例中 Inductor 将自定义算子视为外部调用。编译器可将相邻操作彼此融合，却无法把它们移入该核函数。 |
| Mix-order reduction | 混合顺序归约 | Inductor 把对同一个张量沿不同维度的归约融合进一个 kernel，例如归一化在反向传播中按行和按列的求和；在 PyTorch 2.16 中默认开启 |
| Eager, compiled and Triton versions | eager、编译后和 Triton 版本 | 统计综合项目一步的三种方式：按分派运行的 PyTorch 算子；最佳情况下 Inductor 的融合 kernel；以及作为自定义算子的本系列 kernel，由 Inductor 融合它们之间的东西 |
| Layout copy | 布局复制 | 在不同存储布局之间复制数据。综合项目为其注意力实现每层计入三次复制，涉及 $V$、$dO$，以及将 $dV$ 恢复为原有布局。 |
| Fallback path | 回退路径 | 始终只差一个标志（`USE_TRITON=0`）的 PyTorch 实现，加载同样的检查点，所以一次运行可以不用这些 kernel 而恢复 |
