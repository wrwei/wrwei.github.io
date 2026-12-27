---
title: 术语表
lead: 查阅课程中使用的术语。
---

## 编程模型 {#part1}

| 术语 | 含义 |
|---|---|
| 程序（program） | Triton kernel 的一个运行实例；在 NVIDIA GPU 上，是一个流式多处理器上的一个线程块，有 `num_warps` 个线程束（默认 4 个） |
| 网格（grid） | 一次启动的全部程序，沿至多三个轴编号；以元组给出，或者作为启动参数（`meta`）的函数给出，使它跟随块大小 |
| 块（Triton 中的 block） | 程序在其上计算的张量，保存在寄存器中；形状在编译时固定，每个轴的长度都是 2 的幂，至多 $2^{20}$ 个元素 |
| 偏移（offsets） | 程序处理的索引，在一维 kernel 中为 `pid * BLOCK + tl.arange(0, BLOCK)`；加到指针上，就得到一个地址块 |
| 掩码（mask） | 传给 `tl.load` 和 `tl.store` 的布尔值块；值为假的通道既不加载也不存储，被屏蔽的加载返回 `other=`，不给时值未定义 |
| 通道（lane） | 块中的一个元素位置 |
| `tl.constexpr` | 编译时就固定的 kernel 参数，例如块大小；每个取值都编译出一个单独的 kernel |
| Triton 解释器 | 在导入 triton 之前设置 `TRITON_INTERPRET=1` 时，kernel 在 CPU 上用 NumPy 运行，一次一个程序；它不检查边界，在 Triton 3.9.0 中会算错 bf16 算术 |
| 特化（specialisation） | 启动时，Triton 把对齐到 16 字节的指针和可被 16 整除的整数标记出来，把等于 1 的整数变成常量，并为每种模式编译一个 kernel 版本 |
| `compile_for` | 本系列的辅助函数，在一个新的 Python 进程中为指定的 GPU（`sm_80`、`sm_90`、`sm_100`、`gfx942`）编译 kernel，并带上启动器的对齐提示；`compiled_facts` 从结果中读取指令、寄存器、溢出和共享内存 |
| 向量加载（vector load） | 一次加载几个相邻元素的单条指令，例如 NVIDIA GPU 上的 `ld.global.v4.b32`（16 字节）或 AMD GPU 上的 `global_load_dwordx4` |
| 算术强度（arithmetic intensity） | 每从内存读取或向内存写入一个字节所做的浮点运算次数；低于脊点时，kernel 受限于内存带宽，H100 的脊点为 295 FLOP/字节（989 TFLOP/s 除以 3.35 TB/s） |
| 屋顶线时间（roofline time） | kernel 可能用的最短时间：以满显存带宽搬运其字节的时间，与以满算术速率完成其浮点运算的时间，两者取较长者 |
| 融合（fusion） | 在一个 kernel 中运行一串运算，使中间值留在寄存器中，而不经过内存 |
| 归约（reduction） | 把一个块的值合并成一个值的运算，例如 `tl.max` 或 `tl.sum`；Triton 把两者都写在带组合函数的 `tl.reduce` 之上 |
| 每个程序一行 | 为矩阵每一行分配一个程序的网格，程序把这一行（或者一次一个块）保存在寄存器中 |
| 数值稳定的 softmax | 减去行最大值之后计算的 softmax，使每个指数至多为 0，和至少为 1 |
| `other=` | `tl.load` 给被屏蔽通道的值；不给时值未定义。在归约之前，它必须是归约所忽略的值：最大值用 −inf，求和用 0 |
| 安全 softmax（safe softmax） | 对一行做三遍（最大值、求和、写出）的稳定 softmax：每个元素访问内存 4 次（Milakov 和 Gimelshein，2018） |
| 在线 softmax（online softmax） | 维护运行最大值和指数的运行和的单遍算法，最大值增大时把和乘以 $e^{m-m'}$ 重新缩放；加上写出，每个元素访问内存 3 次 |
| eager 分解（eager decomposition） | 把一个运算写成一串 PyTorch 算子，每个算子把完整的结果写到内存，供下一个算子读取 |
| 1/rms（`rstd`） | RMSNorm 的 $r=(\overline{x^2}+\epsilon)^{-1/2}$，每行一个 float32 数，为反向传播保留；LayerNorm 保留均值和 $(\sigma^2+\epsilon)^{-1/2}$ |
| warp 洗牌（warp shuffle） | `shfl.sync`：一条 PTX 指令，线程束的各通道借助它不经共享内存交换寄存器值 |
| 蝶形归约（butterfly reduction） | 用偏移为 16、8、4、2、1 的 `shfl.sync.bfly` 完成的线程束归约，通道 $i$ 与通道 $i$ XOR 偏移配对；最后每个通道都得到结果 |
| 跨线程束归约（cross-warp reduction） | 每个线程束把结果写到共享内存，经过一个 `bar.sync` 屏障，再用更多次洗牌合并各线程束的值 |
| `ex2.approx.f32` | PTX 的近似 $2^x$；Triton 把 float32 的 `tl.exp` 编译成先乘以 $\log_2e$、再执行这条指令，它在多功能单元上运行（`MUFU.EX2`） |
| `redux.sync` | 单条指令完成的线程束归约；Triton 从 `sm_80` 起把它用于 32 位整数归约，在 `sm_100` 上还用它代替洗牌来求 float32 的最大值或最小值 |
| Triton IR（TTIR） | 编译的第一个阶段：kernel 的主体表示为作用于整个块的 MLIR 操作，此时还没有线程。 |
| Triton GPU IR（TTGIR） | 确定线程束数并给每个张量一个布局的阶段；软件流水线和张量核心的选择都在这里进行。 |
| 布局（layout） | 从张量的元素到保存它们的线程，以及寄存器或共享内存地址的映射。 |
| 分块布局（blocked layout） | 由每个线程的元素数、每个线程束的线程数和每个程序的线程束数（`sizePerThread`、`threadsPerWarp`、`warpsPerCTA`）给出、并在更大的张量上重复的布局；Triton 为加载和存储选择它。 |
| MMA 布局（MMA layout） | 张量核心结果的布局（`#ttg.nvidia_mma`）；版本 2 对应 Ampere 的 `mma.sync`，版本 3 对应 Hopper 的 `wgmma`。 |
| 共享内存布局（shared layout） | 共享内存中一个分块的布局，例如 `swizzled_shared`，它用异或置换若干组元素，以避免存储体冲突（bank conflict）。 |
| PTX | NVIDIA 的虚拟指令集，由 LLVM 的 NVPTX 后端打印，由 `ptxas` 汇编。 |
| SASS，cubin | GPU 的机器码，以及保存它的二进制文件；`cuobjdump -sass` 或 `nvdisasm` 可以打印它。 |
| ptxas | NVIDIA 从 PTX 到 SASS 的汇编器，负责分配寄存器；Triton 3.9.0 对 sm_80 附带 CUDA 12.9 的 ptxas，从 sm_90 起附带 CUDA 13.4 的 `ptxas-blackwell`。 |
| 谓词执行（predication） | 让一条指令以一个谓词寄存器为条件（PTX 中的 `@%p1`），掩码正是这样不经分支就关掉通道的。 |
| 恒定性（constancy） | 在 Triton 的轴分析中，张量中已知相等的相邻元素有多少个；掩码的恒定性限制了它所守护的加载的宽度。 |
| 溢出（spill） | ptxas 从寄存器移到线程在本地内存中的栈上的值，`cuobjdump -res-usage` 把它计为 `STACK`，通过 `STL` 和 `LDL` 访问。 |
| 占用率（occupancy） | SM 上驻留的线程束占它最多能容纳的线程束的比例，A100 或 H100 上最多为 64；由 NVIDIA 的 `cuda_occupancy.h` 中寄存器、共享内存、线程束和线程块四种限制里最紧的一个决定，其中寄存器以 256 个为单位分配给线程束，所以每个线程 33 个寄存器与 40 个代价相同。 |
| 波前（wavefront） | AMD 对线程束的叫法；在 MI300（gfx942）上为 64 个线程。 |
| 分块（tile） | 矩阵乘法的一个程序所计算的输出 $C$ 中 BM × BN 的块，或者它在每一步加载的 $A$ 的 BM × BK 块和 $B$ 的 BK × BN 块 |
| K 循环（K loop） | 矩阵乘法程序沿公共维度的循环，每步加载 $A$ 的一个分块和 $B$ 的一个分块，并把它们的乘积加到累加器中 |
| 累加器（accumulator） | 矩阵乘法程序在整个 K 循环中保存在片上的运行和分块；无论输入是什么类型都是 fp32，只在存储时舍入到输出类型一次 |
| `tl.dot` | Triton 的块矩阵乘积；`tl.dot(a, b, acc)` 返回 $ab+\text{acc}$，编译成张量核心指令 |
| `mma.sync` | A100 的线程束级张量核心指令（这里对 fp16 为 m16n8k16），由 `ldmatrix` 从共享内存填充的寄存器供数，而 `cp.async` 事先把分块复制到共享内存 |
| `wgmma` | H100 的异步张量核心指令，由四个线程束组成的线程束组（warpgroup）发出，从共享内存读取操作数（这里为 m64n128k16） |
| `tcgen05.mma` 和张量内存 | B200 的张量核心指令，把累加器保存在张量内存中，每个 SM 256 KB，用 `tcgen05.alloc` 分配，用 `tcgen05.ld` 读回 |
| 软件流水线（`num_stages`） | 在 K 循环中提前 $S-1$ 步取每个分块，使加载与算术重叠；每个在途的级都要占用一块共享内存缓冲区 |
| 分组程序顺序（`GROUP_M`） | 映射程序编号，使相继的程序先沿 `GROUP_M` 行分块向下走，再向右移动，从而让同时运行的程序在 L2 中共享更多分块 |
| TF32 | 一种格式，有 fp32 的 8 位指数和 10 位尾数；NVIDIA 张量核心上的 fp32 `tl.dot` 默认使用它，会截断输入 |
| `input_precision` | `tl.dot` 对 fp32 输入的选项：`"tf32"`（NVIDIA 上的默认值）、`"tf32x3"`（三次 TF32 乘积）、`"ieee"`（不用张量核心）、`"bf16x3"`、`"bf16x6"`；解释器忽略它 |
| 张量描述符和张量内存加速器（TMA） | 对全局内存中一个矩阵的描述（基址、形状、步长、块形状），在 Hopper 和 Blackwell 上，它的加载和存储变成整个分块的 TMA 复制，越过边缘的部分填零；各行必须按 16 字节对齐，而对只在运行时才知道的步长，编译出的代码不检查这一点 |
| `triton.autotune` | 一个装饰器：对每个新的键（参数值和张量的 dtype），它用 `do_bench` 运行每个配置，保留最快的并缓存起来；`prune_configs_by` 先削减配置列表 |
| Split-K | 一种矩阵乘法，其中几个程序共享一个输出分块，各自负责 $K$ 的一段，并用原子操作把各自的部分分块加到 $C$ 中 |

## 训练用的 kernel {#part2}

| 术语 | 含义 |
|---|---|
| `torch.autograd.Function` | 一个带有静态方法 `forward` 和 `backward` 的类，告诉自动求导怎样对它看不到内部的运算（例如 Triton kernel）求导；通过 `.apply` 调用 |
| 向量-雅可比积（vector–Jacobian product） | 传入的梯度乘以运算的输出对输入的雅可比矩阵，计算时不构造雅可比矩阵；反向传播返回的就是它 |
| `ctx.save_for_backward` | 把前向传播的张量保留给反向传播；自动求导会检查它们没有被原地修改，保存张量钩子（saved-tensor hooks）也能看到它们。凡不是张量的东西，都作为属性放在 `ctx` 上 |
| `ctx.needs_input_grad` | 一个布尔值元组，`forward` 的每个输入一个，说明反向传播必须计算哪些梯度；冻结的权重的梯度可以跳过 |
| 保存的张量（saved tensors） | 前向传播为反向传播保留的东西：写到内存，保存到反向传播，再读回 |
| 重计算（recomputation） | 在反向传播中重新计算一个值而不是保存它，当算术比字节便宜时值得这样做：例如 SwiGLU 反向传播中的 $\sigma(a)$，以及 FlashAttention 的反向传播由保存的 log-sum-exp 重建的 $P$ 的各个分块（模块 8） |
| gradcheck | `torch.autograd.gradcheck`：在 float64 下，把由反向传播逐行得到的雅可比矩阵与逐列得到的中心差分逐个条目比较（差分本身的误差为 $O(h^2)$，但在 float32 下会被舍入误差淹没）；`fast_mode=True` 只比较一个随机投影 |
| 可重入的反向传播（reentrant backward） | 对同样的输入运行两次给出完全相同结果的反向传播；除非给出 `nondet_tol`，gradcheck 都要求如此 |
| 原子加（atomic add） | `tl.atomic_add`：对内存的一次读-改-写，其他程序的更新无法插入其中；不会丢失任何一次加法，但在 GPU 上它们的顺序每次运行都会变 |
| 两阶段归约（two-stage reduction） | 每个程序写出一行部分和；第二遍按代码固定的顺序把它们相加，所以在同一块 GPU 上每次运行都给出相同的位 |
| 争用（contention） | 许多程序向同一个地址累加，它们的原子加法必须一个接一个地进行 |
| 逐位可复现（bitwise reproducible） | 在同样的硬件和软件上每次运行都给出相同的位；用原子操作求和的 GPU kernel 做不到 |
| logits | 输出层为每个词元给出的 $V$ 个分数，对隐状态 $x$ 为 $xW^{\top}$；一个含 $N$ 个词元的 batch 有 $N\times V$ 个值 |
| log-sum-exp | $\ell=\log\sum_je^{x_j}$，softmax 归一化项 $Z$ 的对数；一个词元的交叉熵是 $\ell-x_y$ |
| z-loss | 每个词元加上的 $\lambda\ell^2$，它把 $\log Z$ 拉向 0；PaLM 用的是 $\lambda=10^{-4}$ |
| 忽略索引（ignore index） | 一个目标值，按 PyTorch 的惯例为 −100，具有这个目标的词元不贡献损失、得到零梯度；均值对其余词元取 |
| 原地梯度（in-place gradient） | 在前向传播中把损失的梯度写在 logits 上，使反向传播什么也不分配；只有在没有别的东西需要 logits 时才安全 |
| 持有的字节（held bytes） | 某一时刻存活的张量所占的内存；在峰值时它包括临时张量，这与保存的张量不同，后者只是自动求导为反向传播保留的东西。本课的 `Held` 是一个 `TorchDispatchMode`，跟踪算子返回的每个存储直到它被释放，并维护运行总量及其峰值 |
| 融合线性交叉熵（fused linear cross-entropy） | 在各个词元块上一起计算输出层和损失，每个词元块的 logits 立即变成 $dx$ 和 $dW$ 的一份，所以只存在一个词元块的 logits |
| 词元块（chunk） | 融合线性交叉熵一起处理的 $c$ 个连续词元 |
| 解释器中的引用环（reference cycle） | Triton 3.9.0 的解释器把一次启动的参数存储保留在一个引用环中，Python 只在其循环垃圾回收器运行时才释放它 |
| `target_nll` | Liger 的逐词元损失，由不含目标项的和写成 $\operatorname{softplus}(\log d_{\neq y}+m-x_y)$，在 $p_y$ 舍入为 1 时仍然精确 |
| FlashAttention | 精确的注意力：让键和值的块借助在线 softmax 流过一个查询块，所以 $T\times T$ 的分数和概率从不写到内存（Dao 等，2022；Dao，2023） |
| 输出累加器（output accumulator） | 每个查询的 $\tilde o=\sum_j e^{s_j-m}v_j$，保存在寄存器中，运行最大值增大时乘以 $e^{m-m'}$，最后一个块之后除以 $\ell$ |
| 重新缩放因子（rescale factor） | $e^{m_{\rm old}-m_{\rm new}}\le1$，当一个块提高某行的最大值时施加于 $\ell$ 和 $\tilde o$；在第一个块上为 0，那里 $m_{\rm old}=-\infty$ |
| 推迟归一化（deferred normalisation） | FlashAttention-2 在循环之后只除以 $\ell$ 一次，而 FlashAttention-1 在每个块之后都要除：在 $T_c$ 个键块上，除法次数少 $T_c$ 倍 |
| 保存的 log-sum-exp | $L=m+\ln\ell$，每个查询一个 fp32 数，前向传播存储它，使反向传播能把每个概率分块重建为 $e^{S-L}$ |
| 查询块（query block） | 一个程序处理的一个头的 BM 个查询；前向网格为 $(\lceil T/\text{BM}\rceil, BH)$ |
| 因果块跳过（causal block skipping） | 让程序对键块的循环在包含其最后一个查询的块处结束，使对角线以上的分块从不计算 |
| 对角块（diagonal block） | 与程序的查询重叠的键块；只有这种块需要逐个分数地施加因果掩码 |
| Split-Q | FlashAttention-2 把一个程序的查询行分给它的各个线程束，使没有哪个线程束需要另一个线程束的部分结果；Triton 编译出的布局也是这样做的（4 个线程束时 `warpsPerCTA = [4, 1]`） |
| kernel 中的分组查询注意力 | $g=H/H_{kv}$ 个查询头读取同一个键值头，通过索引找到它；不复制 $K$ 和 $V$ |
| 作为 constexpr 的头宽度 | $D$ 在编译时固定，是 2 的幂，在 Triton 3.9.0 中，16 位 `tl.dot` 要求它至少为 16（fp32 为 8）；累加器是寄存器中一个 BM × D 的块 |
| 必需流量（compulsory traffic） | kernel 无法避免的字节：对注意力的前向传播，即 $Q$、$K$ 和 $V$ 各读一次、$O$ 写一次，以及 log-sum-exp |
| 请求的流量（requested traffic） | kernel 向全局内存请求的字节，包括重复读取；其中有多少到达 HBM 取决于 L2 缓存 |
| 以 2 为底的 softmax（base-2 softmax） | 分数与 $1/\sqrt{d_h}$ 一起乘以 $\log_2e$，使每个指数都是一条 `ex2.approx`；最大值和总和随后也以 2 为底保存 |
| $D$（delta） | $D_i=\mathrm{rowsum}(dO\circ O)_i$，softmax 的梯度要减去的项；由一个小的预处理 kernel 计算，所以构成 $dS$ 不需要再遍历一次键 |
| dK/dV kernel | 一个键值头的每个键块一个程序的反向 kernel，它遍历每个查询块，并把 $dK_j$ 和 $dV_j$ 保存在寄存器中直到最后（FlashAttention-2 的算法 2） |
| 计算 $dQ$ 的第二遍 | 每个查询块一个程序，重新计算 $S$、$P$ 和 $dP$，并把 $dQ_i$ 保存在寄存器中：是确定的，代价是每个分块对 7 个矩阵乘积而不是 5 个；用它，或者用有序的累加，例如 FlexAttention 预先计算的写入顺序（`compute_dq_write_order`），梯度就能逐位重复 |
| $dQ$ 的原子累加 | 每个 dK/dV 程序用原子加法把它的贡献加进内存中的 $dQ$，FlashAttention-2 和 -3 就是这样做的；不增加乘积，但加法的顺序，因而最后几位，每次运行都会变 |
| GQA 梯度求和 | 共享的键值头的 $dK$ 和 $dV$ 把它的 `group` 个查询头的贡献加起来；在一个 dK/dV 程序内循环完成时不需要原子操作，但程序数少 `group` 倍 |
| 文档掩码（document mask） | 用于打包进一行的多个文档的块对角因果掩码：一个词元只关注它自己文档中更早的词元 |
| 跨度（spans） | 对每个词元，给出其文档第一个词元的位置和最后一个词元之后的位置；当文档是连续的词元段时，它们给出掩码以及程序必须访问的块的范围 |
| 文档和窗口的块跳过 | 在模块 7 的因果跳过之外，让程序的循环从查询的跨度和窗口所允许的第一个块开始、到最后一个块结束，使空的分块从不加载；只有一个可见对的分块仍要整个计算 |
| BlockMask | PyTorch FlexAttention 的记录，说明掩码的各个分块（默认 128 × 128）是空的、部分的（内部有掩码）还是满的（不带掩码计算） |
| 滑动窗口注意力（sliding-window attention） | 每个查询只看到截至它自己的最后 $W$ 个键；代价按 $TW$ 而不是 $T^2$ 增长，循环两端都有界 |
| 融合 RoPE（fused RoPE） | 在注意力 kernel 加载 $q$ 和 $k$ 时就按它们位置的角度旋转它们，并在存储之前把 $dq$ 和 $dk$ 转回去，而不是单独遍历内存 |
| 溢出位置（spill placement） | 编译出的代码中溢出指令（`STL`、`LDL`）所在的位置：在循环之前或之后代价很小，在最内层循环中则每一遍都要付出 |

## 生产中的 kernel {#part3}

| 术语 | 含义 |
|---|---|
| 流（stream） | GPU 的工作队列；一次启动把一个 kernel 加入其中，并在 kernel 运行之前就返回 |
| CUDA 事件（CUDA event） | 记录在流中的一个记号，GPU 到达它时给它打上 GPU 的时间戳；`start.elapsed_time(end)` 给出两个事件之间的毫秒数，不涉及主机时钟 |
| `triton.testing.do_bench` | Triton 的计时器：一次不计时的调用（编译在这次调用中完成），一个由五次清空过的运行得出的估计，以毫秒确定次数的预热运行和计时运行，每次计时运行之前清空 L2；默认返回均值，也可以返回分位数 |
| L2 清空（L2 flush） | 在计时运行之前把一个比 L2 大的缓冲区（`do_bench` 中为 256 MiB）清零，使 kernel 的张量像在模型内部那样来自 HBM |
| 热与冷（hot and cold） | 热的基准测试在仍留在 L2 中的张量上重复运行 kernel；冷的基准测试先把它们逐出；B200 上解码步的一个 NVFP4 矩阵乘积，热时需要 7.09 µs，从 HBM 流式读取时需要 12.64 µs（Li 等，2026） |
| `do_bench_cudagraph` | 为捕获在一个 CUDA 图中、重放十次的调用计时，所以不对任何启动计时；它不清空 L2 |
| 受限于启动的计时（launch-bound timing） | 每次调用一对事件的计时，由于 kernel 比启动还短，它测到的是主机的启动；在 B200 上，对需要 4 到 37 µs 的乘积，`do_bench`（Triton 3.7.1，代码与 3.9.0 相同）读出约 84 µs（Li 等，2026） |
| 达到的带宽（achieved bandwidth），达到的 FLOP/s | kernel 的必需字节数或浮点运算次数，除以它测得的时间 |
| Proton | Triton 的性能分析器（`triton.profiler`）：按命名的作用域给出 kernel 时间，根据附上的指标给出达到的带宽和 FLOP/s，给出 `util`，并做带停顿原因的程序计数器采样；命令行工具为 `proton` 和 `proton-viewer` |
| 停顿原因（stall reason） | 被采样的线程束无法发出指令的原因（`stalled_long_scoreboard`、`stalled_barrier` 等），由 Proton 的 `pcsampling` 模式或 Nsight Compute 按源代码行统计 |
| Nsight Compute（`ncu`） | NVIDIA 的 kernel 性能分析器：为选定的启动收集硬件计数器，给出相对于峰值的吞吐量、缓存命中率、实际达到的占用率，以及按源代码行列出的停顿原因 |
| 锁定时钟（clock locking） | 固定 SM 时钟和显存时钟（`nvidia-smi --lock-gpu-clocks`，`triton.testing` 中的 `set_gpu_clock`），以得到可复现的计时；峰值 FLOP/s 随时钟成比例变化 |
| 自动调优器的缓存 | 在内存中：进程存续期间每个键（键参数和张量的数据类型）所选的配置；在磁盘上，用 `cache_results=True` 或 `TRITON_CACHE_AUTOTUNING=1` 时，计时结果保存在 `TRITON_CACHE_DIR` 中 |
| 图中断（graph break） | Dynamo 停止记录、用普通 Python 运行一段代码、再开始一张新图的地方；两侧的运算无法融合，`fullgraph=True` 会失败 |
| 守卫（guard） | 关于输入的一个条件，例如张量的大小或数据类型，Dynamo 在重用一张编译好的图之前检查它；守卫不通过就意味着一次重新编译 |
| fake 张量（FakeTensor） | 带有形状、数据类型、步长和设备但不带数据的张量；Dynamo、AOTAutograd 和 Inductor 都用它们来追踪，所以 kernel 启动无法在它们上面运行 |
| 自定义算子（custom op） | 用 `torch.library.custom_op` 以“namespace::name”注册的函数；`torch.compile` 把它记录为一个不透明的节点，它在任何设备上都能运行 |
| schema | 算子的签名，由类型提示推断，例如 `(Tensor x, Tensor weight, float eps) -> (Tensor, Tensor)`；`Tensor(a!)` 标出算子会写入的参数 |
| `mutates_args` | 算子会写入的参数；它必须准确，而修改自己输入的算子不能注册自动求导公式 |
| fake 实现（fake implementation） | 用 `register_fake` 注册的函数：由输入的大小、数据类型、步长和设备给出输出的这些属性，不带数据，大小可以是符号化的 |
| `register_autograd` | 给自定义算子一个反向函数，以及一个 `setup_context`，后者从输入和输出中保存反向传播需要的东西；两者都必须是可追踪的 |
| `torch.library.opcheck` | 从四个方面测试一个算子的注册：它的 schema，它的自动求导注册，它的 fake 实现与真实输出的对照，以及 eager 模式与使用动态形状编译的对照 |
| `triton_op` 和 `wrap_triton` | 一种自定义算子，`torch.compile` 会追踪它的函数体（PyTorch 运算，以及包在 `wrap_triton` 中的 Triton 启动），使 Inductor 能看到并编译其中的 kernel；它只在 GPU 上编译 |
| 布局约束（layout constraint） | Inductor 必须为算子的输入提供的步长：对自定义算子，默认与 eager 模式完全相同；带 `torch.Tag.needs_contiguous_strides` 时为连续的；对 Triton kernel，为 eager 模式的步长顺序 |
| 重新编译（recompilation） | 因为一次调用没有通过守卫而再次编译一个函数，例如遇到新的大小时；至多 `recompile_limit` 次，在 PyTorch 2.16 中为 8 |
| SymInt | 符号化的大小，在为多种大小编译的图中代表一个维度所取的每个值；fake 实现以这种形式收到大小 |
| 持久化归约（persistent reduction） | 把一整行放在一个块中的 Inductor kernel，用于沿最后一个轴、至多 1,024 个元素的归约；名字以 `triton_per_` 开头 |
| E4M3 和 E5M2 | 两种 FP8 格式：3 个尾数位、最大值 448（PyTorch 的 `torch.float8_e4m3fn`，Triton 的 `fp8e4nv`），或者 2 个尾数位、最大值 57,344（`torch.float8_e5m2`，`fp8e5`）；Micikevicius 等（2022）建议权重和激活用 E4M3，梯度用 E5M2 |
| 量化缩放因子（quantisation scale） | 低精度张量要乘以它才代表其值的那个数 $s$：张量存储为 $\mathrm{fp8}(x/s)$，通常把 $s$ 设成使最大值落在格式的最大值上 |
| 按张量、按行和按块缩放（per-tensor, per-row and blockwise scaling） | 整个张量一个缩放因子，每行（或每列）一个，或者每块一个，例如 DeepSeek-V3 对激活用 1 × 128 分块、对权重用 128 × 128 块；只有沿 $K$ 不变的缩放因子才能在 K 循环之后乘到矩阵乘法的累加器上 |
| 次正规数（subnormal） | 低于格式最小正规值（E4M3 中为 $2^{-6}$）的数，有效位更少；被缩放因子推到那里的值会损失精度，低于最小次正规数的一半时变为零 |
| 巨量激活（massive activation） | 少数几个比其余激活大几千倍的激活之一（在 LLaMA2-7B 的一个隐状态中为 2,622，而绝对值的中位数为 0.2，Sun 等，2024）；它决定与它共用的任何缩放因子 |
| MX 格式（microscaling，微缩放） | MXFP8、MXFP6 和 MXFP4：由 32 个元素组成的块，元素为 FP8、FP6 或 FP4，共用一个 E8M0 缩放因子（Rouhani 等，2023）；Blackwell 的张量核心在硬件中施加这些缩放因子 |
| E8M0 | 只有指数的 8 位缩放因子格式：字节 $s$ 表示 $2^{s-127}$（`torch.float8_e8m0fnu`） |
| `tl.dot_scaled` | Triton 对 MX 操作数的乘积，格式有 `"e2m1"`、`"e4m3"`、`"e5m2"`、`"bf16"`、`"fp16"`（3.9.0 中没有 FP6），缩放因子为形状 $[M,K/32]$ 和 $[N,K/32]$ 的 `uint8` 张量；在 B200 上为带 `.block_scale.block32` 的 `tcgen05.mma`，在 H100 上向上转换为 bf16 |
| `max_num_imprecise_acc` | `tl.dot` 的一个上限，只对 `sm_90` 上的 FP8 起作用：张量核心沿 $K$ 累加多远之后，就把部分和加到 fp32 寄存器中；Triton 3.9.0 在那里的默认值是 $2^{30}$，即从不 |
| K 主序（K-major） | 以 $K$ 方向连续的方式存储；FP8 `wgmma` 只接受共享内存中 K 主序的操作数，所以 $K\times N$ 的操作数让 H100 的构建付出 kernel 内的转置，而 $N\times K$（`nn.Linear` 保存权重的方式）则不会 |
| `cvt.rn.satfinite` | H100 的构建把 fp32 转换为 FP8 所用的 PTX 转换指令：就近舍入，并饱和到有限值；解释器的转换这两点都做得不对 |
| `tl.math.div_rn` | 按 IEEE 就近舍入的除法（`div.rn.f32`）；Triton 对 fp32 的 `/` 则编译成 `div.full.f32`，所以在 GPU 上做逐位测试需要 `div_rn` |
| `min_dot_size` | NVIDIA 后端对编译后的 `tl.dot` 要求的最小 $K$：FP8 为 32，16 位类型为 16，fp32 为 8，fp64 为 4；解释器接受 1 |
| 反向算子（backward operator） | 注册为第二个自定义算子、并从交给 `register_autograd` 的公式中调用的反向 kernel，使 AOTAutograd 能用 fake 张量追踪反向传播 |
| 自动混合精度规则（autocast rule） | `torch.library.register_autocast(op, device, dtype)`：在自动混合精度区域内，算子的浮点输入在它运行之前转换为 `dtype`，就像自动混合精度对其列表上的运算所做的那样 |
| `use_triton` 开关 | 综合项目在 `GPTConfig` 中的字段，它用本系列的 kernel 替换 RMSNorm、SwiGLU 的激活、注意力和损失，同时保留每个参数的名字，所以检查点能加载进任一版本 |
| 融合墙（fusion wall） | 自定义算子在编译后的图中设下的边界：Inductor 把它当作外部 kernel 运行，不跨越它融合任何东西，所以相邻的加法和转换变成了各自单独的 kernel |
| 混合顺序归约（mix-order reduction） | Inductor 把对同一个张量沿不同维度的归约融合进一个 kernel，例如归一化在反向传播中按行和按列的求和；在 PyTorch 2.16 中默认开启 |
| eager、编译后和 Triton 版本 | 统计综合项目一步的三种方式：按分派运行的 PyTorch 算子；最佳情况下 Inductor 的融合 kernel；以及作为自定义算子的本系列 kernel，由 Inductor 融合它们之间的东西 |
| 布局复制（layout copy） | kernel 只接受或只返回连续张量时所迫使的复制；对 124M 模型，库中的注意力每层需要三次：$V$ 的、$dO$ 的，以及把 $dV$ 复制回 $V$ 的布局；PyTorch 的融合注意力读取带步长的输入、并按每个输入的布局返回其梯度，从而避免了这些复制 |
| 回退路径（fallback path） | 始终只差一个标志（`USE_TRITON=0`）的 PyTorch 实现，加载同样的检查点，所以一次运行可以不用这些 kernel 而恢复 |
