---
title: 编译器把它变成了什么
part: 1
minutes: 90
needs: 本系列模块 1 和 2；[AI 系统，模块 4](../ai-systems/module_04_ZH.html)
lead: 跟随一个 kernel，从 Python 出发，经过 Triton 的各级中间语言，直到 PTX 和机器码；读懂每个阶段做出的决定，并把编译器报告的寄存器和共享内存换算成 A100 和 H100 上的占用率。
goals:
  - 跟随一个 kernel 经过 Triton IR、Triton GPU IR、LLVM IR、PTX 和 cubin；读懂布局，说出哪个线程持有哪个元素，以及一次加载为什么变成了一条 16 字节的指令或四条 4 字节的指令
  - 按 NVIDIA 的 `cuda_occupancy.h` 估算每个 SM 能驻留的程序数，解释 `num_warps` 对寄存器溢出的影响。在 A100 上用 16 个线程束对 50,304 项做单块 softmax，每个线程的栈占 312 字节。光是填充后的一行就足以占满一个 SM 的 65,536 个寄存器
  - 为 A100、H100、B200 和 MI300 编译同一个 kernel，说出哪些东西变了（从汇编器到归约指令，再到线程束的宽度），哪些保持不变
---

模块 1 和 2 在 Triton 的解释器（interpreter）中运行 kernel。我们可以用它测试选定的输入。解释器在 NumPy 数组上运算，即使设置了 `num_warps`，也不会模拟寄存器分配或线程束调度。本课分析编译器如何做出这些选择，以及它们可能怎样影响性能。在去往 NVIDIA GPU 的路上，一个 Triton kernel 要经过五个阶段：Triton IR、Triton GPU IR、LLVM IR、PTX 和 cubin，即 GPU 的机器码。每个阶段都可以打印出来，每个阶段都回答一个问题：哪个线程持有哪个元素，一次加载搬运 4 字节还是 16 字节，一个掩码（mask）有什么代价，一个程序（program）需要多少寄存器（register）和多少共享内存（shared memory），从而一个流式多处理器（SM）同时能容纳多少个程序。这些都不需要 GPU。本系列的 `compile_for` 在一个单独的 Python 进程中为 A100、H100、B200 或 MI300 构建 kernel，显式指定指针对齐和参数取值方面的假设，并返回每个阶段。本页检验的运行把模块 1、2 和 4 的加法、softmax 和矩阵乘法 kernel 编译十一次，读出指令数、寄存器、溢出和共享内存，再据此估算理论占用率。

## 从 Python 到 PTX {#stages}

在 GPU 上调用 `add_kernel[grid](x, y, out, n, BLOCK=1024)` 时，首先要对参数分类，如模块 1 所述：Triton 的启动器（v3.9.0 中的 [`python/src/specialize.cc`](https://github.com/triton-lang/triton/blob/v3.9.0/python/src/specialize.cc)）把按 16 字节对齐的指针和是 16 的倍数的整数标记为可被 16 整除，并把等于 1 的整数变成常量。这些标记是缓存键的一部分，所以分别用 `n = 4096` 和 `n = 1000` 调用同一个 kernel，会编译两次，得到不同的代码；下一节说明原因。编译器随后运行五个阶段，每个阶段都由前一个阶段生成（NVIDIA 后端中的 [`add_stages`](https://github.com/triton-lang/triton/blob/v3.9.0/third_party/nvidia/backend/compiler.py)）：`ttir`、`ttgir`、`llir`、`ptx` 和 `cubin`；对 AMD 的 MI300，最后两个阶段是 `amdgcn` 和 `hsaco`。编译好的 kernel 把每个阶段都保存在它的 `asm` 字典中，`compile_for` 返回的就是这个字典。动手计算的第 2 部分打印模块 1 的加法 kernel 每个阶段的片段，该 kernel 以 fp32 为 H100 编译，BLOCK = 1,024，4 个线程束（warp）；下面的片段就是它的输出，去掉了 MLIR 的位置注释。

**Triton IR**（TTIR）把 kernel 的 Python 函数体表示为对整个块的运算，用 MLIR 写成；MLIR 是 Triton 所基于的编译器框架：

```text
%2 = tt.make_range {end = 1024 : i32, start = 0 : i32} : tensor<1024xi32>
%6 = arith.cmpi slt, %4, %5 : tensor<1024xi32>
%9 = tt.load %8, %6 : tensor<1024x!tt.ptr<f32>>
```

`tl.arange(0, BLOCK)` 变成了 `tt.make_range`，掩码 `offs < n` 变成了对 1,024 个整数的有符号小于比较，加载把掩码作为第二个操作数。这里还没有任何东西说明块怎样分给各个线程。这个阶段的各个 pass（编译遍）都是清理工作：内联、规范化及其他改写、公共子表达式消除和循环展开（`make_ttir`）。其中一个与目标（target）有关：在 Hopper 之前的 GPU 上，它把张量描述符（模块 4）改写成普通指针。

**Triton GPU IR**（TTGIR）确定线程束的数目，并给每个张量一个**布局**（layout）：从张量的元素到持有它们的线程、再到每个线程内寄存器的映射。加载和存储从 Triton 的合并访存 pass 得到一个**分块布局**（blocked layout）：

```text
#blocked = #ttg.blocked<{sizePerThread = [4], threadsPerWarp = [32], warpsPerCTA = [4], order = [0]}>
%9 = tt.load %8, %6 : tensor<1024x!tt.ptr<f32>, #blocked>
```

从里往外读。每个线程持有 4 个连续的元素；一个线程束的 32 个线程持有 32 组连续的 4 个元素；一个程序的 4 个线程束依次排列（Triton 把一个程序的线程块称为 CTA）；`order = [0]` 让第 0 轴（这里唯一的轴）变化最快。这个模式铺一遍覆盖 512 个元素，更大的张量就重复这个模式，所以 铺两遍才能覆盖 1,024 个元素，每个线程持有 8 个元素，每一半中 4 个。合并访存 pass（`CoalesceUtils.cpp`）选了 4：在指针已知的对齐和连续性允许的范围内，取一次 128 位访问所能容纳的连续元素数，但不超过块分给每个线程的元素数 BLOCK/(32 · `num_warps`)。于是相邻的线程访问内存中相邻的 16 字节片段，这正是 [AI 系统，模块 4](../ai-systems/module_04_ZH.html#coalescing) 中的合并访存模式。

矩阵乘积还需要另外两种布局。模块 4 的矩阵乘法以 64 × 64 的 C 分块（tile）、BK = 32、4 个线程束和 3 级流水线为 A100 编译，具有下面这些布局（第 8 部分）：

```text
#mma = #ttg.nvidia_mma<{versionMajor = 2, versionMinor = 0, warpsPerCTA = [2, 2], instrShape = [16, 8]}>
#shared = #ttg.swizzled_shared<{vec = 8, perPhase = 2, maxPhase = 4, order = [1, 0]}>
%53 = ttg.local_alloc : () -> !ttg.memdesc<2x64x32xf16, #shared, #smem, mutable>
```

**MMA 布局**（MMA layout）是张量核心（tensor core）计算结果的布局。版本 2 对应 Turing 和 Ampere 一代，版本 3 对应 Hopper（见 Triton 的属性定义 `TritonGPUAttrDefs.td`）；这里 64 × 64 的 fp32 累加器（accumulator）分给 2 × 2 个线程束，每个线程束 32 × 32，再分成 16 × 8 的小块，这正是 PTX 中 `mma.sync.aligned.m16n8k16` 指令的形状。**共享内存布局**（shared layout）把一个分块放在共享内存而不是寄存器中：`ttg.local_alloc` 为 A 预留两个 64 × 32 的 fp16 分块，另一行为 B 预留两个 32 × 64 的分块；`swizzled_shared` 让一行中每 8 个元素为一组，按与一个相位的异或交换位置，这个相位每 2 行变一次，共取 4 个值；Triton 的定义说明，这是避免共享内存存储体冲突（bank conflict）的方法。数据用 `cp.async` 从全局内存搬到共享内存，用 `ldmatrix` 从共享内存搬进寄存器，排成张量核心期望的布局，再送入 `mma.sync`。模块 4 会构建这个 kernel。这里它说明，kernel 接触的每个值都有一个布局，在寄存器中或在共享内存中，而布局决定了哪个线程持有哪个元素。

**LLVM IR** 把布局变成单个线程的代码。Triton 把每次全局加载写成一行内联 PTX，`@$5 ld.global.v4.b32 { $0, $1, $2, $3 }, [ $4 + 0 ];`：四个 32 位结果、一个地址和一个谓词（即操作数 5，由掩码算出）。共享内存在这个阶段分配，每个程序的总量成为 `metadata.shared`，每次启动都要申请这么多。随后 LLVM 的 NVPTX 后端打印出 **PTX**，即 NVIDIA 的虚拟指令集；NVIDIA 的汇编器 `ptxas` 再把 PTX 变成 **cubin**，即机器码（**SASS**），并在此过程中分配寄存器。Triton 3.9.0 的 wheel 包附带两个汇编器：用于 A100 的 CUDA 12.9 的 `ptxas`，和用于 H100 与 B200 的 CUDA 13.4 的 `ptxas-blackwell`（NVIDIA 后端中的 `get_ptxas`），还附带读取 cubin 的 `cuobjdump` 和 `nvdisasm`。PTX 写明它的目标，H100 是 `.target sm_90a`（从计算能力 90 起，Triton 会加上 `a`），也写明每个程序的大小，`.reqntid 128`：4 个线程束，每个 32 个线程。

::: example 元素 700 由谁持有？
在加法 kernel 的布局中，BLOCK = 1,024、4 个线程束时，程序 0 的哪个线程持有元素 700，它是该线程的第几个值？布局铺一遍覆盖 $4\times32\times4=512$ 个元素，所以元素 700 位于第二遍中，位置是 $700-512=188$。每组 4 个元素依次分给相邻的线程：$188/4=47$，即线程 47，也就是线程束 1 的通道（lane）15。它是所在组的第一个元素，所以从 0 开始数，它是该线程的第 4 号值，排在它在第一遍中持有的 4 个值之后。PTX 做的是同样的计算：`mov.u32 %r28, %tid.x` 读取线程的索引，`shl.b32` 左移 2 位即乘以 4，`and.b32` 与 508 按位与，使它小于 512；一条 `or.b32` 加上程序的起点，即左移 10 位（乘以 1,024）的 `%ctaid.x`，另一条为第二组加上 512（这里 `or` 起到加法的作用，因为各位互不重叠）。对程序 0 的线程 47，结果是 188 和 700。每个线程持有 $1{,}024/128=8$ 个值。
```check
same(4*32*4, 512)
same(700 - 512, 188)
same(188 // 4, 47)
same(divmod(47, 32), (1, 15))
same(1*4 + 188 % 4, 4)
same((47 << 2) & 508, 188)
same(508, 4*127)
same(2**10, 1024)
same(188 | 512, 700)
same(1024 // (32*4), 8)
```
:::

## 读 PTX {#ptx}

模块 1 统计过加法 kernel 的加载次数：`n` 被标记为 16 的倍数时，每个线程 4 次向量加载；没有标记时，16 次单个加载。各个阶段显示了差别出在哪里。下面是 PTX 的核心部分，即第 2 部分打印的内容；`%r27` 保存 `n`，`%r31` 和 `%r32` 是该线程两组 4 个元素各自的第一个索引：

```text
setp.lt.s32 %p1, %r31, %r27;
setp.lt.s32 %p2, %r32, %r27;
@%p1 ld.global.v4.b32 { %r1, %r2, %r3, %r4 }, [ %rd1 + 0 ];
@%p2 ld.global.v4.b32 { %r5, %r6, %r7, %r8 }, [ %rd2 + 0 ];
```

`setp.lt.s32` 把一组的第一个索引与 `n` 比较并设置一个谓词，`@%p1` 让加载只在谓词为真时执行。这就是**谓词执行**（predication）：掩码变成单条指令上的条件，而不是分支。`ld.global.v4.b32` 是一次**向量加载**（vector load），一条指令搬运四个 32 位字，即 16 字节；布局分给该线程的每组 4 个元素各用一条。在 SASS 中，每条都是一条 `LDG.E.128`，即 128 位的加载，受 ptxas 自己算出的谓词控制（`@!P0` 在 P0 为假时执行）。线程要用同一个谓词控制四个元素，这四个元素的掩码值必须一致。Triton 的轴分析跟踪张量中有多少相邻元素相等，即它们的**恒定性**（constancy）；在把加载转换为低层指令（lowering）时，把向量宽度限制在掩码的恒定性之内（`LoadStoreOpToLLVM.cpp`）。`n` 是 16 的倍数时，`offs < n` 在每段从 16 的倍数开始的 16 个相邻元素上都是常量；对 `n` 一无所知时，分析只能保证长度为 1 的段。所以没有标记时（第 3 部分），布局不变，仍是 `sizePerThread = [4]`，但每个向量都拆成单个的 32 位访问：每个线程 16 次加载、8 次存储，受 8 个谓词而不是 2 个控制。布局说明一个线程持有哪些元素；掩码的恒定性说明它一条指令能搬运多少个。

在这些 NVIDIA 示例中，`num_warps` 决定一个程序的大小，即 32 · `num_warps` 个线程（`.reqntid`），从而决定每个线程分到的块的份额，BLOCK/(32 · `num_warps`) 个元素。模块 2 的 softmax 用 8 个线程束处理一行 4,096 个 fp32 值，每个线程分到 16 个：4 次向量加载和 16 次指数运算。模块 2 读过归约（reduction）变成了什么：每个线程先在寄存器中合并自己的值，一个线程束用 5 次蝶形 warp 洗牌（shuffle，`shfl.sync.bfly`）合并它的 32 个部分结果；有不止一个线程束时，每个线程束把结果写入共享内存，各线程束在屏障处等待，再用 $\log_2 w$ 次洗牌合并 $w$ 个结果。所以在 A100 的这个 fp32 softmax 中，`num_warps` 也决定了一次归约的洗牌次数 $5+\log_2 w$，以及它使用的共享内存，每个线程束 4 字节。第 5 部分对三种大小的 softmax 统计所有这些数；下面的例题按规则检验这些计数。

::: example 每个线程的加载、指数运算和洗牌
每个线程持有 BLOCK/(32 · `num_warps`) 个值，一次 16 字节的加载搬运 4 个 fp32 值，在 $w>1$ 个线程束上的归约需要 $5+\log_2 w$ 次洗牌。对 A100 上的 softmax，BLOCK = 4,096、8 个线程束时，每个线程 $4{,}096/256=16$ 个值，4 次加载、16 次指数运算和 $2(5+3)=16$ 次洗牌。BLOCK = 65,536、16 个线程束时，每个线程 128 个值、32 次加载和 $2(5+4)=18$ 次洗牌；32 个线程束时，64 个值、16 次加载和 20 次洗牌。共享内存是每个线程束 4 字节：32、64 和 128 字节。这些就是第 5 部分表格的各行。对没有提示的加法 kernel，向量宽度降为 1，所以每个输入在每个线程上的 8 个值需要 8 次加载，x 和 y 共 16 次，而有提示时是 4 次；8 次存储需要 8 条指令。
```check
same(4096 // (32*8), 16)
same(32*8, 256)
same(16 // 4, 4)
same(2*(5 + log(8, 2)), 16)
same(65536 // (32*16), 128)
same(128 // 4, 32)
same(2*(5 + log(16, 2)), 18)
same(65536 // (32*32), 64)
same(64 // 4, 16)
same(2*(5 + log(32, 2)), 20)
same([4*8, 4*16, 4*32], [32, 64, 128])
same(1024 // (32*4), 8)
same(2*8, 16)
same(Rational(16, 4), 4)
```
:::

cubin 是二进制文件；`cuobjdump -sass`（或 `nvdisasm`）打印它的 SASS，动手计算中的 `sass` 就是这样做的。第 4 部分比较两次编译加法 kernel 得到的 PTX 和 cubin 是否相同。即使两次完全一样，跨环境比较时也更值得看指令数和资源用量。打开行号信息时（这是 Triton 的默认设置），PTX 在一行 `.file` 中用绝对路径写出 kernel 的源文件，并用 `.loc` 行指向其中的位置，所以从另一个文件夹编译同一个 kernel，或从 `compile_for` 新建的临时文件夹编译，得到的文本就不同；`compile_for` 设置了 `TRITON_DISABLE_LINE_INFO=1`，它的 PTX 中没有这样的行。新版本的编译器可能改变 PTX 中的寄存器名或指令顺序，汇编器也可能生成不同的 SASS。连指令数都可能改变，所以要记下工具链版本。

从一块 GPU 换到另一块，什么会变？第 7 部分为全部四种 GPU 编译 BLOCK = 4,096、8 个线程束的 softmax。从 A100 换成 H100，寄存器（32 个）、共享内存（32 字节）和第 7 部分统计的指令都不变；变的是汇编器，从 CUDA 12.9 的 `ptxas` 换成 CUDA 13.4 的 `ptxas-blackwell`，PTX 版本也随之从 8.8 变成 9.4。两个汇编器的选择不同：BLOCK = 65,536、16 个线程束时，H100 的 cubin 报告每线程栈大小为 368 字节，A100 的则为 312 字节。B200（`sm_100`）改变的是代码本身。正如模块 2 所发现的，Triton 3.9.0 只在计算能力 10 上用一条 `redux.sync` 指令在线程束内归约 fp32 最大值（NVIDIA 后端中的 `matchReduxKind`），所以求最大值不需要洗牌：剩下 8 条 `shfl.sync`，全部用于求和，另有 2 条 `redux.sync`。此外，有 23 条指令处理保存在 64 位寄存器中的成对 fp32 值（`mul.f32x2`、`sub.f32x2`、`add.f32x2`）。寄存器和共享内存不变，仍是 32 个寄存器和 32 字节。MI300（`gfx942`）改变的是形状。它的线程束（AMD 称为波前，wavefront）有 64 个线程，模块 1 在加法 kernel 上已经发现了这一点（Triton 的 AMD 后端对 gfx10 以下的架构设为 64），所以布局写成 `threadsPerWarp = [64]`，8 个线程束是 512 个线程，每个线程持有 8 个值：2 条 16 字节的 `buffer_load_dwordx4` 和 8 条 `v_exp_f32`。AMD 编译器报告 22 个向量寄存器（VGPR）和 32 字节共享内存（AMD 称为 LDS），它的各阶段以 `amdgcn` 汇编和 `hsaco` 二进制文件结束。变化最大的是矩阵乘积：模块 4 和 11 跟踪从 A100 上的 `mma.sync` 到 H100 上的 `wgmma`，再到 B200 自己的张量核心指令。

## 寄存器、共享内存与占用率 {#occupancy}

分析这些 kernel，先要读出每个线程的寄存器数、每个程序的共享内存和线程束数。[`cuobjdump -res-usage`](https://docs.nvidia.com/cuda/cuda-binary-utilities/index.html) 打印 `REG` 和 `STACK`。后者是一个线程在本地内存（local memory）中栈帧的字节数。寄存器放不下时，ptxas 可能把值暂存到本地内存，这叫**溢出**（spill）。栈帧还有其他用途，所以辅助函数里的 `spill_bytes` 只是线索。在这里，还要看 SASS 中是否有本地内存的存取指令。每个程序的共享内存用量见 `metadata.shared`，线程束数见 `num_warps`。`compiled_facts` 会读出这些数。

看模块 2 中处理 124M 模型一行 50,304 个 logits 的单块 softmax。填充到 BLOCK = 65,536 后，寄存器压力就很明显了。这种实现要把输入值保留到最大值归约结束，再把指数值保留到求和结束。用 16 个线程束时，`.reqntid 512` 表示有 512 个线程，每个负责 128 个 fp32 值。每个线程恰好分到 128 个寄存器，已经到了整个线程块能放进 SM 的上限。地址和临时变量放在哪儿？为 A100 编译时，每个线程的栈帧占 312 字节。SASS 中有 80 条 `STL` 和 113 条 `LDL` 指令，以 R1 为基址访问本地内存，例如 `STL.64 [R1], R8`。静态指令数不能直接当作访存字节数。用 32 个线程束时，每个线程负责 64 个值，分到 64 个寄存器，栈帧占 136 字节。用 8 个线程束时，光是 256 个值就已超过每个线程能用的 255 个寄存器（`cuda_occupancy.h` 将分配量向上取整到 256 个）。只调 `num_warps` 无法把填充后的一整行和其他状态都放进寄存器。每个线程分到的元素数和它所能分到的 SM 寄存器份额相同，都是 $65{,}536/(32w)$。换成模块 2 的小块循环等方法可以降低压力。寄存器溢出可能拖慢执行。第 1 部分只在解释器中检验运算，解释器既不模拟寄存器，也不模拟溢出的代价。

**占用率**（occupancy）是一个 SM 上驻留的线程束数占它最多能容纳的线程束数的比例。[AI 系统，模块 4](../ai-systems/module_04_ZH.html#occupancy) 只根据寄存器计算它，并提到了两条更细的规则；这里估算普通单线程块程序的理论上限，假设共享内存划分取最大值，且有足够多的独立任务。NVIDIA 自己的规则以头文件 `cuda_occupancy.h` 的形式随 Triton 发布，位于 wheel 包的 `backends/nvidia/include` 文件夹中；动手计算中的 `programs_per_sm` 依照该头文件中计算每个多处理器上活跃线程块数的函数，一个程序就是一个含 $w$ 个线程束的线程块：

- **寄存器**以 256 个为单位分配给整个线程束，这是头文件中的分配粒度；所以线程各用 $r$ 个寄存器的线程束占 $256\lceil r/8\rceil$ 个。一个 SM 的 65,536 个寄存器分布在 4 个子分区中，每个 16,384 个，一个线程束的寄存器全部来自其中一个子分区。需要超过 65,536 个寄存器的程序无法运行。
- **共享内存**：从 Ampere 起，除了程序申请的 $s$ 字节，驱动还为每个线程块预留 1,024 字节（头文件中写道：“Starting Ampere, CUDA driver reserves additional shared memory per block”），两者之和向上取整到 128 字节的倍数。在最大的共享内存划分（carveout）下，一个 SM 的 $S_{\rm SM}$ 在 A100 上为 164 KiB，在 H100 上为 228 KiB（见头文件中的划分表）；一个程序最多可用 166,912 或 232,448 字节（CUTLASS 的容量表：$(164-1)\times1{,}024$ 和 $(228-1)\times1{,}024$）。
- **线程束**。A100 和 H100（H100 为 `sm_90`）每个 SM 最多容纳 64 个线程束，即 2,048 个线程。上述上限和共享内存容量见 NVIDIA 的 [Ampere](https://docs.nvidia.com/cuda/ampere-tuning-guide/index.html) 和 [Hopper](https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html) 调优指南。
- **线程块**：按头文件中的表格，两种 GPU 上每个 SM 都最多 32 个。

这里假设启动配置合法，且寄存器用量为正。寄存器允许的程序数为
$$
P_{\rm reg}=\left\lfloor\frac{4\,\lfloor 64/\lceil r/8\rceil\rfloor}{w}\right\rfloor
$$
其中 64 除以 $\lceil r/8\rceil$ 再向下取整，就是一个子分区能放下的线程束数；共享内存允许的程序数为
$$
P_{\rm smem}=\left\lfloor\frac{S_{\rm SM}}{128\lceil(s+1{,}024)/128\rceil}\right\rfloor .
$$
按模型，一个 SM 最多容纳 $P=\min(P_{\rm reg},P_{\rm smem},\lfloor64/w\rfloor,32)$ 个程序，占用率为 $Pw/64$。第 6 部分把这些规则用于编译好的 kernel。BLOCK = 4,096 的 softmax 在两种 GPU 上理论上都能达到满占用率：8 个程序，64 个线程束，100%。词表 softmax 每个 SM 只容纳一个程序，受寄存器限制：16 个线程束时，两种 GPU 上都是 25%，因为它们每个 SM 的寄存器数和线程束数相同（H100 更大的共享内存对一个只用 64 字节共享内存的 kernel 无关紧要）；32 个线程束时，A100 上是 50%。加法 kernel 用 16 个各含 4 个线程束的程序填满 H100 的一个 SM。

::: example SM 上的词表 softmax
16 个线程束时，一个程序有 $16\times32=512$ 个线程，每个线程 $65{,}536/512=128$ 个寄存器是它还能放进 SM 的上限，ptxas 给的正是这么多。于是一个线程束占 $32\times128=4{,}096$ 个寄存器，已经是 256 的倍数；一个子分区的 16,384 个寄存器能放 4 个这样的线程束，整个 SM 能放 16 个，即一个 16 个线程束的程序：占用率 25%。共享内存为 $64+1{,}024=1{,}088$ 字节，向上取整为 1,152，在 A100 上可以容纳 145 个程序。32 个线程束时，上限是 $65{,}536/1{,}024=64$ 个寄存器；每个线程束 2,048 个寄存器，一个子分区放 8 个，整个 SM 放 32 个，同样是一个程序，50%。8 个线程束时，一个线程的份额将是 $65{,}536/256=256$ 个值。BLOCK = 4,096、8 个线程束的 softmax 需要 32 个寄存器：每个线程束 1,024 个，一个子分区放 16 个，整个 SM 放 64 个，所以是 8 个程序，而线程束上限恰好也允许 $64/8=8$ 个：100%。
```check
same(16*32, 512)
same(65536 // 512, 128)
same(32*128, 4096)
same(4096 % 256, 0)
same(65536 // 4, 16384)
same(16384 // 4096, 4)
same(4*4 // 16, 1)
rounds(Rational(16, 64)*100, "25")
same(ceiling(Rational(64 + 1024, 128))*128, 1152)
same(164*1024 // 1152, 145)
same(65536 // 1024, 64)
same(32*64, 2048)
same(16384 // 2048, 8)
same(8*4 // 32, 1)
rounds(Rational(32, 64)*100, "50")
same(65536 // (32*8), 256)
same(32*32, 1024)
same(16384 // 1024, 16)
same(16*4 // 8, 8)
same(64 // 8, 8)
same(ceiling(Rational(32, 8)), 4)
same(floor(4*floor(Rational(64, ceiling(Rational(128, 8))))/16), 1)
```
:::

::: example 矩阵乘法的五个程序
模块 4 的矩阵乘法使用 64 × 64 的分块和 BK = 32，在共享内存中为 A 和 B 的分块各保留两个缓冲区，正如 `ttg.local_alloc` 那两行所示：$2\,(64\cdot32+32\cdot64)\cdot2=16{,}384$ 字节。它用 4 个线程束，每个线程 96 个寄存器。寄存器：每个线程束 $32\times96=3{,}072$ 个，一个子分区放 5 个，整个 SM 放 20 个，所以是 5 个程序。共享内存：$16{,}384+1{,}024=17{,}408$ 字节，是 128 的倍数，A100 的 167,936 字节能放 9 个。所以是 5 个程序，64 个线程束中占 20 个，占用率 31%，受寄存器限制。由于寄存器按每个线程 8 个为一档分配，89 到 96 个寄存器都同样占每个线程束 3,072 个；要放下第六个程序，最多只能用 80 个。PTX 中的 16 条 `mma.sync` 是沿 K 的一步，全部在循环内：每个线程束负责的 32 × 32 累加器含 $2\times4=8$ 个 16 × 8 的小块，而 BK = 32 是该指令的两步（每步 16）。
```check
same(2*(64*32 + 32*64)*2, 16384)
same(32*96, 3072)
same(16384 // 3072, 5)
same(5*4, 20)
same(20 // 4, 5)
same(16384 + 1024, 17408)
same(17408 % 128, 0)
same(164*1024, 167936)
same(167936 // 17408, 9)
rounds(Rational(20, 64)*100, "31")
same(ceiling(Rational(89*32, 256))*256, 3072)
same(ceiling(Rational(96*32, 256))*256, 3072)
same(4*(16384 // (ceiling(Rational(80*32, 256))*256)) // 4, 6)
same(4*(16384 // (ceiling(Rational(81*32, 256))*256)) // 4, 5)
same((32 // 16)*(32 // 8), 8)
same(8*(32 // 16), 16)
same([(164 - 1)*1024, (228 - 1)*1024], [166912, 232448])
same(228*1024, 233472)
same(64*32, 2048)
```
:::

占用率不等于速度。更多驻留的线程束有助于靠切换线程束来隐藏内存延迟的 kernel，而只把它的行流式读一遍的 softmax 正是这样的 kernel。高效的矩阵乘法 kernel 有时会主动降低占用率，把大的分块保存在寄存器和共享内存中（[AI 系统，模块 4](../ai-systems/module_04_ZH.html#occupancy)）；模块 4 计算更大的分块能换来什么，以及要付出多少寄存器。[Triton 的教程 02](https://triton-lang.org/main/getting-started/tutorials/02-fused-softmax.html) 根据同样的数字，即 `kernel.n_regs` 和 `kernel.metadata.shared`，来确定它的持久化 softmax 的网格（grid）大小，用的是一条更简短的规则，练习 3.3 检验这条规则。

::: widget name=occupancy
小部件打开时设为 A100 上每个线程 178 个寄存器、65,536 字节共享内存和 8 个线程束，接近模块 4 中 128 × 128 × 64 的矩阵乘法分块，后者编译后用 185 个寄存器：哪个限制起作用？输入第 6 部分中 BLOCK = 4,096 的 softmax（32 个寄存器、32 字节、8 个线程束），再多给它一个寄存器，看两个程序就此消失。输入 16 个线程束的词表 softmax（128 个寄存器、64 字节），在 A100 和 H100 之间切换：什么变了？B 部分把一个 kernel 的字节数和浮点运算次数（FLOPs）放到屋顶线模型（roofline）上。
:::

::: compute 三个 kernel 的十一次编译
这段代码从 `kernels.py` 复制了为手边未必有的 GPU 编译的辅助函数（`TARGETS`、`compile_for`、`count_instructions`、`compiled_facts`，以及 `dot_type`），和三个 kernel 及其启动器：模块 1 的 `add_kernel`、模块 2 的 `softmax_kernel` 和模块 4 的 `matmul_kernel`。它新增了 `sass`（用 Triton wheel 包中的 `cuobjdump` 反汇编 cubin）、`count_sass`、`excerpt`（从一个阶段中挑出若干行），以及 `programs_per_sm`（`cuda_occupancy.h` 的占用率规则），A100 和 H100 的限制放在 `SM` 中。它 (1) 在解释器中运行这三个 kernel 并与 PyTorch 对照，加法 kernel 的输出缓冲区在 `n` 之后填满 −1，若哨兵值改变，就能发现越界写入；然后编译十一次，每次并行四个，并打印 (2) 为 H100 编译的加法 kernel 的各阶段，(3) 没有“`n` 是 16 的倍数”这一提示的同一个 kernel，(4) 两次相同编译的比较，(5) A100 上三种大小的 softmax 的指令数、寄存器、溢出和共享内存，(6) A100 和 H100 上每个 SM 的程序数，(7) 四种 GPU 上的 softmax，以及 (8) 矩阵乘法的布局。softmax 参考值直接保留 `torch.softmax(x.double(), dim=-1)` 的 fp64 结果。处理长行时，在某些 CPU 上用 fp32 求和，参考值自身的误差就可能超出容差。我们用整个张量中的最大绝对误差除以参考值绝对值的最大值。这里没有测量 GPU 耗时。
```python
import os

# Read when triton and NumPy are imported, so they come first. TRITON_INTERPRET=1 runs every kernel on CPU tensors.
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")   # keep 3.9's default (multiply-adds fused), silence its warning
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")       # the interpreter's tl.dot is NumPy's matmul: one thread

import base64
import inspect
import json
import re
import subprocess
import sys
import tempfile
import textwrap
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace

import torch
import triton
import triton.language as tl

INTERPRET = triton.knobs.runtime.interpret   # read only: setting it would also write os.environ


def dot_type(t):
    """The dtype tl.dot's operands are cast to: the tensor's own, except bfloat16 in the interpreter, where
    the interpreter stores bf16 as raw bits; widen to fp32 before passing the operands to NumPy."""
    if t.dtype == torch.bfloat16 and INTERPRET:
        return tl.float32
    return {torch.float16: tl.float16, torch.bfloat16: tl.bfloat16, torch.float32: tl.float32,
            torch.float64: tl.float64}[t.dtype]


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
    second in `aligned` to model the same launch. Pointers are assumed 16-byte aligned. Check offset
    views first. Returns .asm (each stage's text; the binary as bytes) and .metadata (shared memory, warps, ...).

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



# ------------------------------------------------- new in this lesson: excerpts, SASS and occupancy

NVIDIA_BIN = os.path.join(os.path.dirname(triton.__file__), "backends", "nvidia", "bin")   # ptxas, cuobjdump, nvdisasm


def sass(compiled):
    """The cubin's machine code (SASS), disassembled by the cuobjdump that ships with Triton."""
    with tempfile.NamedTemporaryFile(suffix=".cubin") as f:
        f.write(compiled.asm["cubin"])
        f.flush()
        run = subprocess.run([os.path.join(NVIDIA_BIN, "cuobjdump"), "-sass", f.name], capture_output=True, text=True,
                             check=True)   # for sm_80 it also warns, on stderr, about the disassembler's format
    return run.stdout


def count_sass(code, opcode):
    """SASS instructions with this opcode, whatever their suffixes (STL counts STL.64) and predicate (@!P0)."""
    return re.findall(r"^\s*/\*[0-9a-f]+\*/\s+(?:@!?U?P[T0-9]+\s+)?([A-Z0-9_]+)", code, flags=re.M).count(opcode)


def excerpt(code, *patterns):
    """The lines of IR or assembly that match any of the patterns, without MLIR's loc(...) notes, SASS's addresses
    and encodings, or runs of spaces."""
    out = []
    for line in code.splitlines():
        if any(re.search(p, line) for p in patterns):
            line = re.sub(r" loc\([^)]*\)|/\*\s*[0-9a-fx]+\s*\*/", "", line)
            out.append(" ".join(line.split()))
    return out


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


# -------------------------------------------------------------- the kernels of Modules 1, 2 and 4

@triton.jit
def add_kernel(x_ptr, y_ptr, out_ptr, n, BLOCK: tl.constexpr):
    # As Triton's tutorial 01-vector-add: program pid handles elements pid * BLOCK ... pid * BLOCK + BLOCK - 1.
    pid = tl.program_id(0)
    offs = pid * BLOCK + tl.arange(0, BLOCK)
    mask = offs < n                      # the last block may run past the end: those lanes neither load nor store
    x = tl.load(x_ptr + offs, mask=mask)
    y = tl.load(y_ptr + offs, mask=mask)
    tl.store(out_ptr + offs, x + y, mask=mask)


def add(x, y, block=1024):
    assert x.shape == y.shape and x.dtype == y.dtype and x.is_contiguous() and y.is_contiguous()
    out = torch.empty_like(x)
    n = x.numel()
    add_kernel[(triton.cdiv(n, block),)](x, y, out, n, BLOCK=block)
    return out


@triton.jit
def softmax_kernel(out_ptr, in_ptr, in_stride, out_stride, n_cols, BLOCK: tl.constexpr):
    # As tutorial 02-fused-softmax, one row per program (the tutorial loops over rows in persistent programs).
    row = tl.program_id(0).to(tl.int64)   # int64: row * in_stride passes 2^31 for 65,536 rows of 50,304
    cols = tl.arange(0, BLOCK)       # BLOCK >= n_cols: the whole row in one block
    mask = cols < n_cols
    x = tl.load(in_ptr + row * in_stride + cols, mask=mask, other=-float("inf")).to(tl.float32)
    x = x - tl.max(x, axis=0)        # masked lanes hold -inf: they change neither the max nor the sum
    num = tl.exp(x)
    y = num / tl.sum(num, axis=0)
    tl.store(out_ptr + row * out_stride + cols, y.to(out_ptr.dtype.element_ty), mask=mask)


def softmax(x):
    rows, n_cols = x.shape
    assert x.stride(1) == 1
    out = torch.empty_like(x)
    softmax_kernel[(rows,)](out, x, x.stride(0), out.stride(0), n_cols, BLOCK=triton.next_power_of_2(n_cols))
    return out


def softmax_ref(x):
    return torch.softmax(x.float(), dim=-1).to(x.dtype)


@triton.jit
def matmul_kernel(a_ptr, b_ptr, c_ptr, M, N, K, stride_am, stride_ak, stride_bk, stride_bn, stride_cm, stride_cn,
                  BM: tl.constexpr, BN: tl.constexpr, BK: tl.constexpr, GROUP_M: tl.constexpr, DOT: tl.constexpr):
    # As tutorial 03-matrix-multiplication (without autotuning). C = A @ B, one BM x BN tile of C per program.
    # Grouped ordering: programs walk down GROUP_M rows of tiles before moving right, so tiles of A and B that
    # neighbouring programs share may still be in L2 when they are needed again.
    pid = tl.program_id(0)
    num_pid_m = tl.cdiv(M, BM)
    num_pid_n = tl.cdiv(N, BN)
    num_pid_in_group = GROUP_M * num_pid_n
    group_id = pid // num_pid_in_group
    first_pid_m = group_id * GROUP_M
    group_size_m = min(num_pid_m - first_pid_m, GROUP_M)   # the last group may be shorter
    pid_m = first_pid_m + ((pid % num_pid_in_group) % group_size_m)
    pid_n = (pid % num_pid_in_group) // group_size_m

    # Rows of A and columns of B past the edge wrap round (% M, % N): their loads stay in bounds and need no
    # mask, and the results they produce are never stored. Only K needs a mask, as zeros add nothing to a dot.
    offs_am = (pid_m * BM + tl.arange(0, BM)) % M
    offs_bn = (pid_n * BN + tl.arange(0, BN)) % N
    offs_k = tl.arange(0, BK)
    a_ptrs = a_ptr + offs_am[:, None] * stride_am + offs_k[None, :] * stride_ak
    b_ptrs = b_ptr + offs_k[:, None] * stride_bk + offs_bn[None, :] * stride_bn
    acc = tl.zeros((BM, BN), dtype=tl.float32)             # accumulate in fp32 whatever the inputs
    for k in range(0, tl.cdiv(K, BK)):
        a = tl.load(a_ptrs, mask=offs_k[None, :] < K - k * BK, other=0.0).to(DOT)
        b = tl.load(b_ptrs, mask=offs_k[:, None] < K - k * BK, other=0.0).to(DOT)
        acc = tl.dot(a, b, acc)                            # tensor cores on a GPU; fp32 inputs use TF32 there
        a_ptrs += BK * stride_ak
        b_ptrs += BK * stride_bk

    offs_cm = pid_m * BM + tl.arange(0, BM)
    offs_cn = pid_n * BN + tl.arange(0, BN)
    c_ptrs = c_ptr + offs_cm[:, None] * stride_cm + offs_cn[None, :] * stride_cn
    tl.store(c_ptrs, acc.to(c_ptr.dtype.element_ty), mask=(offs_cm[:, None] < M) & (offs_cn[None, :] < N))


def matmul(a, b, BM=64, BN=64, BK=32, group_m=8):
    """A @ B in a's dtype, accumulated in fp32. In Triton 3.9.0 tl.dot needs BK of at least 16 for 16-bit
    inputs and 8 for fp32 (min_dot_size); the minimum for BM and BN is 1."""
    (M, K), (K2, N) = a.shape, b.shape
    assert K == K2 and a.dtype == b.dtype
    c = torch.empty(M, N, dtype=a.dtype, device=a.device)
    grid = (triton.cdiv(M, BM) * triton.cdiv(N, BN),)
    matmul_kernel[grid](a, b, c, M, N, K, a.stride(0), a.stride(1), b.stride(0), b.stride(1), c.stride(0), c.stride(1),
                        BM=BM, BN=BN, BK=BK, GROUP_M=group_m, DOT=dot_type(a))
    return c


def matmul_ref(a, b):
    return (a.float() @ b.float()).to(a.dtype)



# ---------------------------------------------------------------------------------------------- the run

torch.manual_seed(0)
print("1. The kernels compiled below, run in the interpreter against PyTorch")
for n in (1000, 4096):
    x, y = torch.randn(n), torch.randn(n)
    out = torch.full((n + 1024,), -1.0)            # room past the end, filled with -1: a write past n would show
    add_kernel[(triton.cdiv(n, 1024),)](x, y, out, n, BLOCK=1024)
    print(f"   add, n = {n:,}: exact {torch.equal(out[:n], x + y)}; nothing written past n {bool((out[n:] == -1).all())}")
for rows, cols in ((37, 300), (3, 50304)):
    x = 4 * torch.randn(rows, cols)
    ref = torch.softmax(x.double(), dim=-1)
    err = ((softmax(x) - ref).abs().max() / ref.abs().max()).item()
    print(f"   softmax, {rows} rows of {cols:,} (BLOCK {triton.next_power_of_2(cols):,}): within 1e-5 of the largest value {err < 1e-5}")
a, b = torch.randn(100, 80).half(), torch.randn(80, 70).half()
ref = matmul_ref(a, b).float()
err = ((matmul(a, b).float() - ref).abs().max() / ref.abs().max()).item()
print(f"   matmul, fp16, 100 x 80 times 80 x 70: within 2^-10 of the largest value {err <= 2 ** -10}")

# Eleven compiles, four at a time (each runs in its own process).
add_sig = {"x_ptr": "*fp32", "y_ptr": "*fp32", "out_ptr": "*fp32", "n": "i32"}
softmax_sig = {"out_ptr": "*fp32", "in_ptr": "*fp32", "in_stride": "i32", "out_stride": "i32", "n_cols": "i32"}
matmul_sig = {"a_ptr": "*fp16", "b_ptr": "*fp16", "c_ptr": "*fp16", "M": "i32", "N": "i32", "K": "i32",
              "stride_am": "i32", "stride_bk": "i32", "stride_cm": "i32"}
jobs = {"add": (add_kernel, "sm_90", add_sig, {"BLOCK": 1024}, 4, ("n",)),
        "add again": (add_kernel, "sm_90", add_sig, {"BLOCK": 1024}, 4, ("n",)),
        "add, n any": (add_kernel, "sm_90", add_sig, {"BLOCK": 1024}, 4, ()),
        "matmul": (matmul_kernel, "sm_80", matmul_sig, {"stride_ak": 1, "stride_bn": 1, "stride_cn": 1, "BM": 64, "BN": 64,
                   "BK": 32, "GROUP_M": 8, "DOT": tl.float16}, 4, ("M", "N", "K", "stride_am", "stride_bk", "stride_cm"))}
for target, block, warps in (("sm_80", 4096, 8), ("sm_80", 65536, 16), ("sm_80", 65536, 32), ("sm_90", 4096, 8),
                             ("sm_90", 65536, 16), ("sm_100", 4096, 8), ("gfx942", 4096, 8)):
    jobs[target, block, warps] = (softmax_kernel, target, softmax_sig, {"BLOCK": block}, warps,
                                  ("in_stride", "out_stride", "n_cols"))
with ThreadPoolExecutor(4) as pool:
    futures = {name: pool.submit(compile_for, kernel, target, sig, consts, num_warps=warps, aligned=aligned)
               for name, (kernel, target, sig, consts, warps, aligned) in jobs.items()}
    built = {name: future.result() for name, future in futures.items()}
facts = {name: compiled_facts(c, count=()) for name, c in built.items()}

print(f"2. The add kernel, fp32, BLOCK 1024, 4 warps, for the H100 (sm_90); {len(built)} compiles in all")
c = built["add"]
print("   stages:", ", ".join(c.asm))
shown = {"TTIR": excerpt(c.asm["ttir"], r"tt\.make_range", r"arith\.cmpi", r"tt\.load")[:3],
         "TTGIR": excerpt(c.asm["ttgir"], r"^#blocked", r"tt\.load")[:2],
         "PTX": excerpt(c.asm["ptx"], r"\.reqntid", r"%ctaid", r"param_3\]", r"%tid", r"shl\.b32", r"and\.b32", r"or\.b32", r"setp",
                        r"ld\.global")[:13]}   # the first 13: up to the loads of x
for stage, found in shown.items():
    for line in found:
        print(f"   {stage:5s} {line}")
llir = [re.search(r"@\$5 ld\.global[^;]*;", line).group() for line in c.asm["llir"].splitlines() if "@$5 ld.global" in line]
print(f"   LLIR  {len(llir)} loads written as inline PTX, the first: {llir[0]}")
code = sass(c)
for line in excerpt(code, r"LDG"):
    print(f"   SASS  {line}")
print(f"   per thread: {count_instructions(c.asm['ptx'], 'ld.global.v4')} ld.global.v4 and "
      f"{count_instructions(c.asm['ptx'], 'st.global.v4')} st.global.v4 in PTX; {count_sass(code, 'LDG')} LDG and "
      f"{count_sass(code, 'STG')} STG in SASS; {facts['add']['registers']} registers, {facts['add']['spill_bytes']} bytes "
      f"of stack, {facts['add']['shared']} bytes of shared memory")
u = built["add, n any"]
print(f"3. With n not known to be a multiple of 16: the same layout {excerpt(u.asm['ttgir'], '^#blocked') == excerpt(c.asm['ttgir'], '^#blocked')}; "
      f"{count_instructions(u.asm['ptx'], 'ld.global.b32')} ld.global.b32, {count_instructions(u.asm['ptx'], 'st.global.b32')} "
      f"st.global.b32 and {count_instructions(u.asm['ptx'], 'setp')} predicates per thread; {facts['add, n any']['registers']} registers")
lines = built["add"].asm["ptx"].splitlines()
print(f"4. Compiled twice: identical PTX {built['add'].asm['ptx'] == built['add again'].asm['ptx']}, identical cubin "
      f"{built['add'].asm['cubin'] == built['add again'].asm['cubin']}; .file or .loc lines in the PTX: "
      f"{sum(line.lstrip().startswith(('.file', '.loc')) for line in lines)}")

print("5. The softmax, fp32, on the A100 (sm_80); counts are per thread")
print("   BLOCK   warps values  v4 loads  ex2  shfl  registers  stack  shared   STL  LDL")
for block, warps in ((4096, 8), (65536, 16), (65536, 32)):
    c, f = built["sm_80", block, warps], facts["sm_80", block, warps]
    code = sass(c)
    print(f"   {block:6,d} {warps:5d} {block // (32 * warps):6d} {count_instructions(c.asm['ptx'], 'ld.global.v4'):9d} "
          f"{count_instructions(c.asm['ptx'], 'ex2.approx'):4d} {count_instructions(c.asm['ptx'], 'shfl.sync'):5d} "
          f"{f['registers']:10d} {f['spill_bytes']:6d} {f['shared']:7d} {count_sass(code, 'STL'):5d} {count_sass(code, 'LDL'):4d}")
print(f"   BLOCK 65,536: {excerpt(built['sm_80', 65536, 16].asm['ptx'], 'reqntid')[0]} at 16 warps, "
      f"{excerpt(built['sm_80', 65536, 32].asm['ptx'], 'reqntid')[0]} at 32; the first spills at 16 warps, in SASS:")
for line in excerpt(sass(built["sm_80", 65536, 16]), r"STL")[:2]:
    print(f"      {line}")
f = facts["sm_90", 65536, 16]
print(f"   the same BLOCK 65,536, 16 warps on the H100: {f['registers']} registers, {f['spill_bytes']} bytes of stack")

print("6. Programs per SM by cuda_occupancy.h's rules; occupancy = resident warps / 64")
for gpu, name, label, warps in (("A100", ("sm_80", 4096, 8), "softmax 4,096, 8 warps", 8),
                                ("A100", ("sm_80", 65536, 16), "softmax 65,536, 16 warps", 16),
                                ("A100", ("sm_80", 65536, 32), "softmax 65,536, 32 warps", 32),
                                ("A100", "matmul", "matmul 64 x 64 x 32, 4 warps", 4),
                                ("H100", "add", "add 1,024, 4 warps", 4),
                                ("H100", ("sm_90", 4096, 8), "softmax 4,096, 8 warps", 8),
                                ("H100", ("sm_90", 65536, 16), "softmax 65,536, 16 warps", 16)):
    f = facts[name]
    n, binding = programs_per_sm(gpu, f["registers"], f["shared"], warps)
    print(f"   {gpu} {label:29s} {f['registers']:3d} registers, {f['shared']:6,d} bytes: {n:2d} program{'s' if n > 1 else ''}, "
          f"{n * warps:2d} warps, {100 * n * warps / 64:5.1f}%, limited by {' and '.join(binding)}")

print("7. The softmax, BLOCK 4,096, 8 warps, on four GPUs")
for tool in ("ptxas", "ptxas-blackwell"):
    version = subprocess.run([os.path.join(NVIDIA_BIN, tool), "--version"], capture_output=True, text=True).stdout
    print(f"   {tool} (for {'sm_80' if tool == 'ptxas' else 'sm_90 and sm_100'}): CUDA {re.search(r'release ([0-9.]+)', version).group(1)}")
for target in ("sm_80", "sm_90", "sm_100"):
    ptx, f = built[target, 4096, 8].asm["ptx"], facts[target, 4096, 8]
    packed = sum(count_instructions(ptx, op + ".f32x2") for op in ("add", "sub", "mul"))
    header = " ".join(excerpt(ptx, r"^\.version", r"^\.target"))
    print(f"   {target:6s} {header}: {f['registers']} registers, "
          f"{f['shared']} bytes shared; shfl.sync {count_instructions(ptx, 'shfl.sync')}, "
          f"redux.sync {count_instructions(ptx, 'redux.sync')}, packed f32x2 arithmetic {packed}")
c, f = built["gfx942", 4096, 8], facts["gfx942", 4096, 8]
print(f"   gfx942 stages {', '.join(c.asm)}; {excerpt(c.asm['ttgir'], '^#blocked')[0]}")
print(f"          {count_instructions(c.asm['amdgcn'], 'buffer_load_dwordx4')} buffer_load_dwordx4, "
      f"{count_instructions(c.asm['amdgcn'], 'v_exp_f32')} v_exp_f32 per thread; {f['registers']} VGPRs, "
      f"{f['spill_bytes']} bytes of scratch, {f['shared']} bytes of shared memory (LDS)")

print("8. Module 4's matmul, fp16, 64 x 64 x 32 tiles, 4 warps, 3 stages, on the A100: its layouts")
c = built["matmul"]
for line in excerpt(c.asm["ttgir"], r"^#(mma|shared) ", r"ttg\.local_alloc"):
    print(f"   {line}")
print(f"   in the PTX: {count_instructions(c.asm['ptx'], 'mma.sync')} mma.sync, "
      f"{count_instructions(c.asm['ptx'], 'ldmatrix')} ldmatrix, {count_instructions(c.asm['ptx'], 'cp.async.cg')} "
      f"cp.async; {facts['matmul']['registers']} registers, {facts['matmul']['shared']:,} bytes of shared memory")
```
```output
1. The kernels compiled below, run in the interpreter against PyTorch
   add, n = 1,000: exact True; nothing written past n True
   add, n = 4,096: exact True; nothing written past n True
   softmax, 37 rows of 300 (BLOCK 512): within 1e-5 of the largest value True
   softmax, 3 rows of 50,304 (BLOCK 65,536): within 1e-5 of the largest value True
   matmul, fp16, 100 x 80 times 80 x 70: within 2^-10 of the largest value True
2. The add kernel, fp32, BLOCK 1024, 4 warps, for the H100 (sm_90); 11 compiles in all
   stages: source, ttir, ttgir, llir, ptx, cubin
   TTIR  %2 = tt.make_range {end = 1024 : i32, start = 0 : i32} : tensor<1024xi32>
   TTIR  %6 = arith.cmpi slt, %4, %5 : tensor<1024xi32>
   TTIR  %9 = tt.load %8, %6 : tensor<1024x!tt.ptr<f32>>
   TTGIR #blocked = #ttg.blocked<{sizePerThread = [4], threadsPerWarp = [32], warpsPerCTA = [4], order = [0]}>
   TTGIR %9 = tt.load %8, %6 : tensor<1024x!tt.ptr<f32>, #blocked>
   PTX   .reqntid 128
   PTX   mov.u32 %r25, %ctaid.x;
   PTX   shl.b32 %r26, %r25, 10;
   PTX   ld.param.b32 %r27, [add_kernel_param_3];
   PTX   mov.u32 %r28, %tid.x;
   PTX   shl.b32 %r29, %r28, 2;
   PTX   and.b32 %r30, %r29, 508;
   PTX   or.b32 %r31, %r30, %r26;
   PTX   or.b32 %r32, %r31, 512;
   PTX   setp.lt.s32 %p1, %r31, %r27;
   PTX   setp.lt.s32 %p2, %r32, %r27;
   PTX   @%p1 ld.global.v4.b32 { %r1, %r2, %r3, %r4 }, [ %rd1 + 0 ];
   PTX   @%p2 ld.global.v4.b32 { %r5, %r6, %r7, %r8 }, [ %rd2 + 0 ];
   LLIR  4 loads written as inline PTX, the first: @$5 ld.global.v4.b32 { $0, $1, $2, $3 }, [ $4 + 0 ];
   SASS  @!P0 LDG.E.128 R16, desc[UR4][R2.64] ;
   SASS  @!P0 LDG.E.128 R12, desc[UR4][R20.64] ;
   SASS  @!P1 LDG.E.128 R4, desc[UR4][R2.64+0x800] ;
   SASS  @!P1 LDG.E.128 R8, desc[UR4][R20.64+0x800] ;
   per thread: 4 ld.global.v4 and 2 st.global.v4 in PTX; 4 LDG and 2 STG in SASS; 26 registers, 0 bytes of stack, 0 bytes of shared memory
3. With n not known to be a multiple of 16: the same layout True; 16 ld.global.b32, 8 st.global.b32 and 8 predicates per thread; 26 registers
4. Compiled twice: identical PTX True, identical cubin True; .file or .loc lines in the PTX: 0
5. The softmax, fp32, on the A100 (sm_80); counts are per thread
   BLOCK   warps values  v4 loads  ex2  shfl  registers  stack  shared   STL  LDL
    4,096     8     16         4   16    16         32      0      32     0    0
   65,536    16    128        32  128    18        128    312      64    80  113
   65,536    32     64        16   64    20         64    136     128    41   54
   BLOCK 65,536: .reqntid 512 at 16 warps, .reqntid 1024 at 32; the first spills at 16 warps, in SASS:
      STL.64 [R1], R8 ;
      STL.64 [R1+0x8], R10 ;
   the same BLOCK 65,536, 16 warps on the H100: 128 registers, 368 bytes of stack
6. Programs per SM by cuda_occupancy.h's rules; occupancy = resident warps / 64
   A100 softmax 4,096, 8 warps         32 registers,     32 bytes:  8 programs, 64 warps, 100.0%, limited by registers and warps
   A100 softmax 65,536, 16 warps      128 registers,     64 bytes:  1 program, 16 warps,  25.0%, limited by registers
   A100 softmax 65,536, 32 warps       64 registers,    128 bytes:  1 program, 32 warps,  50.0%, limited by registers
   A100 matmul 64 x 64 x 32, 4 warps   96 registers, 16,384 bytes:  5 programs, 20 warps,  31.2%, limited by registers
   H100 add 1,024, 4 warps             26 registers,      0 bytes: 16 programs, 64 warps, 100.0%, limited by registers and warps
   H100 softmax 4,096, 8 warps         32 registers,     32 bytes:  8 programs, 64 warps, 100.0%, limited by registers and warps
   H100 softmax 65,536, 16 warps      128 registers,     64 bytes:  1 program, 16 warps,  25.0%, limited by registers
7. The softmax, BLOCK 4,096, 8 warps, on four GPUs
   ptxas (for sm_80): CUDA 12.9
   ptxas-blackwell (for sm_90 and sm_100): CUDA 13.4
   sm_80  .version 8.8 .target sm_80: 32 registers, 32 bytes shared; shfl.sync 16, redux.sync 0, packed f32x2 arithmetic 0
   sm_90  .version 9.4 .target sm_90a: 32 registers, 32 bytes shared; shfl.sync 16, redux.sync 0, packed f32x2 arithmetic 0
   sm_100 .version 9.4 .target sm_100a: 32 registers, 32 bytes shared; shfl.sync 8, redux.sync 2, packed f32x2 arithmetic 23
   gfx942 stages source, ttir, ttgir, llir, amdgcn, hsaco; #blocked = #ttg.blocked<{sizePerThread = [4], threadsPerWarp = [64], warpsPerCTA = [8], order = [0]}>
          2 buffer_load_dwordx4, 8 v_exp_f32 per thread; 22 VGPRs, 0 bytes of scratch, 32 bytes of shared memory (LDS)
8. Module 4's matmul, fp16, 64 x 64 x 32 tiles, 4 warps, 3 stages, on the A100: its layouts
   #mma = #ttg.nvidia_mma<{versionMajor = 2, versionMinor = 0, warpsPerCTA = [2, 2], instrShape = [16, 8]}>
   #shared = #ttg.swizzled_shared<{vec = 8, perPhase = 2, maxPhase = 4, order = [1, 0]}>
   %53 = ttg.local_alloc : () -> !ttg.memdesc<2x64x32xf16, #shared, #smem, mutable>
   %54 = ttg.local_alloc : () -> !ttg.memdesc<2x32x64xf16, #shared1, #smem, mutable>
   in the PTX: 16 mma.sync, 12 ldmatrix, 12 cp.async; 96 registers, 16,384 bytes of shared memory
```
:::

在这些解释器测试中，三个 kernel 的结果都在给定容差内与 PyTorch 一致，加法输出中从下标 `n` 起的哨兵值保持不变。这只检验了给定输入，尚未在 GPU 上运行编译后的代码。离线编译还说明了另一点。启动器对 `n` 的了解决定了加载用四条向量指令还是十六条标量指令。处理 4,096 个元素的 softmax 每个 SM 可以驻留 8 个程序。BLOCK = 65,536 时，测试的 16 和 32 线程束配置都出现了本地内存存取指令，每个 SM 只能驻留一个程序。B200 和 MI300 使用的指令不同，A100 和 H100 在 BLOCK = 4,096 时列出的指令计数则一致。

要查看 GPU 上的编译结果，请新开一个进程，跳过 CPU 代码块开头启用解释器的设置，定义相同的 kernel。实际结果取决于编译器版本和启动参数。`warmup` 只编译不启动，教程 02 就是这样读取寄存器和共享内存的：

```python norun
# On a machine with an NVIDIA GPU, TRITON_INTERPRET unset: the kernel Triton built and loaded for it
x = torch.randn(4096, 50304, device="cuda")
y = torch.empty_like(x)
k = softmax_kernel.warmup(y, x, x.stride(0), y.stride(0), x.shape[1], BLOCK=65536, num_warps=16, grid=(1,))
k._init_handles()                               # load the cubin onto the GPU, as tutorial 02 does
print(k.n_regs, k.n_spills, k.metadata.shared)  # registers; local memory per thread in 4-byte words; shared bytes
print(k.asm["ttgir"][:300])                     # every stage is in k.asm, as in compile_for
```

`n_spills` 是 CUDA 驱动报告的每个线程的本地内存除以 4（Triton 的 NVIDIA 驱动 [`driver.c`](https://github.com/triton-lang/triton/blob/v3.9.0/third_party/nvidia/backend/driver.c) 中的 `loadBinary`）。它衡量的是空间，不能当作溢出次数。使用默认缓存时，从下列命令列出的文件中选一个 cubin，把 `CUBIN` 设为该文件的路径。最后一条命令假设已有本地训练脚本，并强制重新编译。

```bash norun
# Triton's cache keeps every stage of every kernel it compiles; the wheel's NVIDIA tools read the cubins
ls ~/.triton/cache/*/softmax_kernel.*            # .source .ttir .ttgir .llir .ptx .cubin .json
BIN=$(python -c "import os, triton; print(os.path.join(os.path.dirname(triton.__file__), 'backends', 'nvidia', 'bin'))")
"$BIN/cuobjdump" -res-usage "$CUBIN"   # REG, STACK (stack frame bytes per thread), SHARED
"$BIN/cuobjdump" -sass "$CUBIN"        # SASS with encodings
TRITON_ALWAYS_COMPILE=1 TRITON_KERNEL_DUMP=1 TRITON_DUMP_DIR=dump python train.py
```

## 本站相关内容 {#elsewhere}

[AI 系统，模块 4](../ai-systems/module_04_ZH.html#execution) 讲解线程束、寄存器和共享内存，本课读的就是它们的用量；它还讲解分块布局所安排的[合并访存](../ai-systems/module_04_ZH.html#coalescing)，以及[占用率](../ai-systems/module_04_ZH.html#occupancy)，本课用 NVIDIA 更细的规则来计算它；[它的模块 5](../ai-systems/module_05_ZH.html#tiling) 解释矩阵乘积为什么要把分块暂存在共享内存中。[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels) 打开 `torch.compile`，它的 Inductor 写出的 Triton kernel 也经过同样的五个阶段。[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#roofline) 解释小部件 B 部分所画的屋顶线模型。在本系列中，模块 1 写出加法 kernel 并第一次编译它，模块 2 写出 softmax，以及避开词表大小的块的循环版 softmax；模块 4 构建矩阵乘法，并跟踪它的张量核心指令从 A100 到 H100 和 B200 的变化；模块 9 在 GPU 上测量 kernel，在那里占用率和溢出变成了时间；模块 11 为 B200 的新指令编译。

## 练习 {#exercises}

:::: exercise 读布局 {#ex-3-1} ★
假设指针对齐，行长和行跨度都标记为 16 的倍数，以 fp16 输入编译时，模块 2 中 BLOCK = 4,096、8 个线程束的 softmax 用这个布局加载它的行：
```text
#blocked = #ttg.blocked<{sizePerThread = [8], threadsPerWarp = [32], warpsPerCTA = [8], order = [0]}>
```
每个线程持有多少个值，用多少次 16 字节的加载？哪个线程束的哪个通道持有元素 3,000，它是该线程的第几个值？为什么这里是 8，而 fp32 的 softmax 是 4？
::: solution
布局铺一遍覆盖 $8\times32\times8=2{,}048$ 个元素，所以 4,096 长的行要铺两遍，每个线程持有 $4{,}096/256=16$ 个值，分成两组，每组 8 个。8 个 fp16 值是 16 字节，所以每组是一次向量加载：每个线程两次，而 fp32 的 softmax 的 16 个值需要四次。元素 3,000 位于第二遍中，位置是 $3{,}000-2{,}048=952$；$952/8=119$，所以是线程 119，即线程束 3 的通道 23。它是所在组的第一个，所以从 0 开始数，它是第 8 号值。合并访存 pass 给一个线程的连续元素数，等于一次 128 位访问所能容纳的元素数，即 4 个 fp32 或 8 个 fp16；所以元素大小减半，加载次数也减半，而每个线程分到的行的份额仍是 16。
```check
same(8*32*8, 2048)
same(4096 // 2048, 2)
same(4096 // (32*8), 16)
same(8*2, 16)
same(16 // 8, 2)
same(16 // 4, 4)
same(3000 - 2048, 952)
same(952 // 8, 119)
same(divmod(119, 32), (3, 23))
same(8*1 + 952 % 8, 8)
same([128 // 32, 128 // 16], [4, 8])
```
:::
::::

:::: exercise 多一个寄存器 {#ex-3-2} ★★
一个为 A100 编译的 kernel，每个程序 8 个线程束、20,000 字节共享内存。如果 ptxas 给它每个线程 32 个寄存器，一个 SM 能容纳多少个程序，占用率是多少，受什么限制？如果给 33 个呢？再对 H100 回答一遍。
::: solution
用 32 个寄存器时，一个线程束占 $32\times32=1{,}024$ 个；一个子分区能放 16 个这样的线程束，整个 SM 能放 64 个，所以寄存器允许 8 个程序，线程束上限也允许 8 个。共享内存占 $20{,}000+1{,}024=21{,}024$ 字节，向上取整为 21,120，A100 的 167,936 字节能放 7 个。所以是 7 个程序、56 个线程束、87.5%，受共享内存限制。用 33 个寄存器时，一个线程束占 $32\times33=1{,}056$ 个，向上取整为 1,280；一个子分区放 12 个线程束，整个 SM 放 48 个：6 个程序、48 个线程束、75%，受寄存器限制。多一个寄存器，少一个程序。在 H100 上，233,472 字节能放 11 个程序，所以共享内存不再起限制作用：32 个寄存器时 8 个程序、100%，33 个时 6 个、75%，一个寄存器换掉两个程序。每次刚超过 8 的倍数，寄存器分配量都会增加，但只有在各项上限的最小值随之减小时，占用率才会下降。两种 GPU 都可以在小部件里查看。
```check
same(32*32, 1024)
same(16384 // 1024, 16)
same(4*16 // 8, 8)
same(64 // 8, 8)
same(20000 + 1024, 21024)
same(ceiling(Rational(21024, 128))*128, 21120)
same(167936 // 21120, 7)
same(7*8, 56)
rounds(Rational(56, 64)*100, "87.5")
same(32*33, 1056)
same(ceiling(Rational(1056, 256))*256, 1280)
same(16384 // 1280, 12)
same(4*12, 48)
same(48 // 8, 6)
rounds(Rational(48, 64)*100, "75")
same(233472 // 21120, 11)
same(8 - 6, 2)
```
:::
::::

:::: exercise 教程 02 的简便算法 {#ex-3-3} ★★★
Triton 的教程 02（v3.9.0 中的 [`02-fused-softmax.py`](https://github.com/triton-lang/triton/blob/v3.9.0/python/tutorials/02-fused-softmax.py)）启动一个持久化 softmax：最多 NUM_SM × occupancy 个程序，总数也不能超过行数，每个程序循环处理多行。在 NVIDIA GPU 上，它先计算 `occupancy = NUM_REGS // (n_regs * WARP_SIZE * num_warps)`，再取 `min(occupancy, SIZE_SMEM // size_smem)`，其中 `NUM_REGS` 是一个线程块可用的寄存器数 65,536，`SIZE_SMEM` 是每个线程块可以显式申请（opt-in）的共享内存，在 H100 上为 232,448 字节。假设行数足够多，对一块有 132 个 SM 的 H100，比较它算出的每个 SM 的程序数与按 `cuda_occupancy.h` 算出的程序数：(a) 动手计算中 BLOCK = 4,096、8 个线程束、32 个寄存器和 32 字节的 softmax；(b) 一个 4 个线程束、26 个寄存器和 16 字节的程序；(c) 8 个线程束、33 个寄存器和 20,000 字节；(d) 8 个线程束、32 个寄存器和 116,224 字节。两者不同时，简便算法漏掉了哪条规则？放不下的程序会怎样？
::: solution
(a) $65{,}536/(32\cdot32\cdot8)=8$，$232{,}448/32$ 得 7,264，所以每个 SM 8 个；规则给出的也是 8，全部 1,056 个程序有可能同时驻留。

(b) $65{,}536/(26\cdot32\cdot4)$ 向下取整为 19，共享内存允许 14,528 个：每个 SM 19 个，共 2,508 个程序。但 26 个寄存器按 32 个分配（一个线程束占 1,024 个），所以寄存器允许 16 个 4 线程束的程序，线程束上限也允许 $64/4=16$ 个：最多驻留 2,112 个。简便算法漏掉了每个 SM 64 个线程束的上限（19 个 4 线程束的程序共 76 个线程束，会超过它），也漏掉了分配粒度。

(c) $65{,}536/(33\cdot32\cdot8)$ 向下取整为 7，共享内存允许 11 个：取 7。规则给出 6，正如练习 3.2 所得：又是分配粒度。

(d) $65{,}536/(32\cdot32\cdot8)=8$，$232{,}448/116{,}224=2$：取 2。加上驱动预留的 1,024 字节，一个程序占 117,248 字节，H100 的 233,472 字节只放得下一个。简便算法漏掉了这部分预留。

多出的程序需要等空位。(b) 中网格比驻留容量多出 396 个程序（2,508 对 2,112），(c) 中多出 132 个（924 对 792），(d) 中则多出完整一轮的 132 个。一个驻留程序处理完自己负责的行就能腾出位置，各轮之间没有全网格屏障。若最后只剩少量任务，GPU 可能大部分闲置。若希望所有程序能在一轮内驻留，可用 `programs_per_sm` 这样的资源估算方法，再上机验证。（教程的 AMD 分支也考虑了计算单元的线程束数上限。）
```check
same(65536 // (32*32*8), 8)
same(232448 // 32, 7264)
same(8*132, 1056)
same(26*32*4, 3328)
same(65536 // 3328, 19)
same(232448 // 16, 14528)
same(19*132, 2508)
same(ceiling(Rational(26*32, 256))*256, 1024)
same(4*(16384 // 1024) // 4, 16)
same(64 // 4, 16)
same(16*132, 2112)
same(19*4, 76)
holds(76 > 64)
same(65536 // (33*32*8), 7)
same(232448 // 20000, 11)
same(232448 // 116224, 2)
same(116224 + 1024, 117248)
same(117248 % 128, 0)
same(233472 // 117248, 1)
same(2508 - 2112, 396)
same([7*132, 6*132], [924, 792])
same(924 - 792, 132)
```
:::
::::

## 自测 {#quiz}

```quiz
? `n` 被标记为 16 的倍数时，编译出的加法 kernel 每个线程用 4 条 `ld.global.v4.b32` 加载；没有标记时，用 16 条 `ld.global.b32`。为什么？
- [ ] 没有标记时，布局分给每个线程的元素更少
- [x] 一次 16 字节的加载要求同一组 4 个元素的掩码值一致。这里 `n` 的标记足以证明这一点。
- [ ] 没有标记时，指针不再对齐
> 两次编译的布局相同；限制向量宽度的是掩码的恒定性。对这里按组对齐的访问，已知长度是 4 的倍数就够了，启动器实际检验的是能否被 16 整除。

? 对 A100 上 BLOCK = 65,536、16 个线程束的 softmax，`cuobjdump -res-usage` 报告 `REG:128 STACK:312`。发生了什么？
- [ ] kernel 编译失败，退而使用本地内存
- [x] ptxas 把 512 个线程中的每一个都限制在 128 个寄存器（这是一个程序还能放进 SM 的上限），并把其余的值溢出到本地内存
- [ ] kernel 每个线程使用 312 字节共享内存
> $65{,}536/512=128$；一个线程的 128 个值加上它的地址放不下，每个线程的栈帧占 312 字节，SASS 也显示了本地内存的加载和存储。

? 为什么要重点比较指令数和寄存器用量，而不能只比较整个 PTX 文件？
- [ ] 编译出的 PTX 每次运行都会随机变化
- [x] 打开行号信息时，PTX 会写出源文件的路径；而且文本记录了寄存器编号和指令顺序，编译器的另一个版本可能改变它们，却不改变代码的代价
- [ ] 没有 GPU 就无法读取 PTX
> 这里两次编译得到了相同的 PTX 和 cubin；比较计数更容易定位具体的变化。
```
