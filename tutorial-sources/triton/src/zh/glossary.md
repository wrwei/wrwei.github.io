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
