---
title: 从 NumPy 到 PyTorch
part: 1
minutes: 90
needs: [基础模型与预训练，模块 4](../llm/module_04_ZH.html) 和 [5](../llm/module_05_ZH.html)；Python
lead: 将小型 NumPy 解码器移植到 PyTorch，核对损失、梯度和训练曲线，进而决定哪些权重要衰减，学习怎样复现实验。
goals:
  - 分别在初始化时和训练 1,000 步后，将两种 PyTorch 实现与 NumPy 实现对照，核对留出集上每个词元 2.479 比特的损失
  - 用参数组和写成步数函数的学习率调度设置 AdamW；本系列的 124M 模型对其 123,587,328 个参数中的 84,934,656 个做权重衰减，占 68.7%
  - 在固定条件下检验能否精确续训，并为不同精度、机器和线程数之间的比较选取容差
---

换了框架，怎样判断模型是否也跟着变了？[《基础模型与预训练》第 5 模块](../llm/module_05_ZH.html#training) 提供了一个参照。它的 NumPy 解码器有两个块，反向传播由手工实现。把权重复制到 PyTorch，给两个模型喂入同一个批次，就能逐一核对梯度。再让两个模型按完全相同的顺序读入相同的批次，看看它们的学习进度是否一致。

我们用 PyTorch 2.16 做两次实验，先逐个翻译运算，再配置本课程一直要用的 `GPT` 类。内存足够时，CPU 也能运行有 1.24 亿个参数的模型。PyTorch 的好处在于，同一个模型还可以使用 GPU 内核、自动微分和分布式训练。这一模块给大模型数参数，用小模型做训练。

## 张量、模块与自动求导 {#tensors}

**张量**有形状、**数据类型**和**设备**。矩阵乘法（`@`）、广播和归约的用法与 NumPy 相近，指定维度时把 `axis=` 换成 `dim=`。对受支持的 NumPy 数组 `a`，`torch.from_numpy(a)` 与它共享 CPU 存储，并保留其数据类型。数组可写时，从任意一边修改数据，另一边也能看到。`torch.tensor(a)` 则会复制数据。试着用 `[1.0]` 构造向量。NumPy 通常选用 float64，PyTorch 默认选用 float32，新建的 `nn.Linear` 通常也采用 float32。在没有启用自动类型转换时，给这个层传入 float64 向量会触发类型错误。这次对照实验把线性层的输入和权重都显式设为 float64。

设备可以是 `"cpu"`、用于 NVIDIA GPU 的 `"cuda"`，也可以是 `"meta"`。后者只记录形状和数据类型等信息，无须为数值分配存储空间。`model.to(device)` 原地移动已注册的参数和缓冲区。张量的 [`.to(device)`](https://docs.pytorch.org/docs/stable/generated/torch.Tensor.to.html) 在无须转换时可能返回原张量，所以要接住返回值。把批次和模型放在同一设备上。

GPU 的大部分工作会异步入队。用 `loss.item()` 读取 GPU 上的标量会等到数值就绪，[计时](../ai-systems/module_06_ZH.html#timers)时要考虑这一点。支持 TF32 的 NVIDIA GPU 可以用它计算 float32 矩阵乘积，输入会舍入到十位小数位（二进制）。解释数值差异之前，先检查 [CUDA 精度设置](https://docs.pytorch.org/docs/stable/notes/cuda.html)。

```python norun
device = "cuda" if torch.cuda.is_available() else "cpu"
torch.manual_seed(0)
model = GPT(GPTConfig()).to(device)       # moves the parameters and buffers; returns the same module
x, y = x.to(device), y.to(device)         # use the result even when no copy is needed
loss = F.cross_entropy(model(x).flatten(0, 1), y.flatten())
loss.backward()
print(loss.item())                        # waits for the GPU, then copies one number to the CPU
```

把 `nn.Parameter` 或另一个 `nn.Module` 赋给模块属性，就完成了注册。沿着 `blocks.0.attn.wq.weight` 这个名字能找到第一个块的查询矩阵。`named_parameters()` 默认只列一次共享参数，**状态字典**却可能同时包含绑定权重的两个名字。字典中有参数和持久化的**缓冲区**，不含用 `persistent=False` 注册的派生表，例如这里的 RoPE 表。`state_dict()` 返回的浅拷贝仍引用正在使用的存储。要留住某一刻的状态，应立即保存或做深拷贝。加载这个模型时，`strict=False` 允许键缺失或多出，但同名张量的形状不匹配仍会报错。

有三个约定与模块 5 的代码不同。`nn.Linear(n_in, n_out)` 把它的矩阵存为 $n_{\rm out}\times n_{\rm in}$，计算 $y=xW^\top+b$，而模块 5 存的是 $n_{\rm in}\times n_{\rm out}$，计算 $xW$，所以移植的矩阵要转置。对 $32\times64$ 的矩阵，忘了转置时 `load_state_dict` 能从形状上发现，但对 $32\times32$ 查询矩阵这样的方阵就发现不了：它照样加载，然后算出别的东西。`nn.Embedding(V, d)` 存的是 $V\times d$，与模块 5 的 $E$ 一样，不需要转置。最后，两个模块共享的矩阵，例如绑定的嵌入（tied embedding），是同一个参数：`named_parameters()` 只列出它一次，用的是它第一次得到的名字。

::: example 模块 5 的权重放在哪里
模块 5 的解码器有 $V=33$ 个词，宽度 $d=32$，上下文 $T=16$，MLP 宽度为 64，共两个块。一个块包含四个 $32\times32$ 的注意力矩阵、$32\times64$ 的 $W_1$ 及其 64 个偏置、$64\times32$ 的 $W_2$ 及其 32 个偏置，共 8,288 个数。加上嵌入 $E$（$33\times32$）、位置向量 $P$（$16\times32$）、输出矩阵 $U$（$32\times33$）及其 33 个偏置，模型共有 19,233 个参数，分布在 20 个数组中。把项目的 `GPT` 配置成这个解码器后，它的 state dict 的 20 个张量中也是同样的 19,233 个数：$E$ 原样成为 `tok_emb.weight`，第一个块的 $W_1$ 成为形状为 $64\times32$ 的 `blocks.0.mlp.w1.weight`，即它的转置。在 float64 下这些权重占 153,864 字节，AdamW 在它们之外还保存两个矩，各 19,233 个数，共 38,466 个数。
```check
V5_, d5_, T5_, f5_ = 33, 32, 16, 64
blk5_ = 4*d5_*d5_ + d5_*f5_ + f5_ + f5_*d5_ + d5_
same(blk5_, 8288)
same(V5_*d5_ + T5_*d5_ + d5_*V5_ + V5_ + 2*blk5_, 19233)
same(4 + 2*8, 20)
same(19233*8, 153864)
same(2*19233, 38466)
```
:::

启用梯度跟踪时，只要有一个输入需要梯度，**自动微分**就会记录相应的可微运算。`loss.backward()` 反向应用链式法则（[人工智能第 2 模块](../ai/module_02_ZH.html#s4)），把梯度累加到各可训练参数的 `.grad` 字段中。保存的中间结果通常随后就会释放。下一个微批次要重新做前向传播。要在多个微批次间累加梯度，每个优化步只用 `opt.zero_grad()` 清空一次梯度。

评估时，用 `model.eval()` 让 dropout 等层进入评估模式，用 `torch.no_grad()` 关闭反向模式下的计算图记录。这两个开关彼此独立。记录日志时，`.item()` 可把单元素张量的值取为 Python 数值。`.detach()` 会切断与计算图的联系，但仍共享存储。

::: example backward() 保存了什么
对一个由 32 个序列组成、每个序列 16 个词元（token）的 batch，即 512 个位置，模块 5 的每个块为反向传播缓存九个数组：它的输入、$q$、$k$、$v$、注意力输出和注意力之后的残差流（各 $512\times32=16{,}384$ 个数），注意力权重（$32\times16\times16=8{,}192$），以及 MLP 的激活前值 $z$ 和 ReLU 输出 $r$（各 $512\times64=32{,}768$）：共 172,032 个数。加上最后一个块的输出和对数概率（$512\times33=16{,}896$），反向传播要读取 377,344 个数，在 float64 下为 3,018,752 字节。如动手计算所统计，自动求导保存了 2,502,920 字节。每个块中它保存的张量与此相同，只是没有 $z$，共 139,264 个数，因为 ReLU 的导数只需要知道输出在哪里为正，而输出本身就表明了这一点。此外它还保存因果掩码，即两个块共享的 256 个单字节元素；词元 id 和目标，即 512 个各占 8 字节的整数；以及损失保存的一个 8 字节标量。
```check
bt_ = 32*16
same(bt_*32, 16384)
same(32*16*16, 8192)
same(bt_*64, 32768)
blkc_ = 6*bt_*32 + 32*16*16 + 2*bt_*64
same(blkc_, 172032)
same(bt_*33, 16896)
same(2*blkc_ + bt_*32 + bt_*33, 377344)
same(377344*8, 3018752)
blka_ = blkc_ - bt_*64
same(blka_, 139264)
same(8*(2*blka_ + bt_*32 + bt_*33) + 16*16 + 2*bt_*8 + 8, 2502920)
```
:::

## AdamW、参数组与学习率调度 {#optimiser}

在 `torch.optim.AdamW` 中，`grad is None` 的参数会被跳过。只要参数有梯度张量，即使其中某些行全为零，PyTorch 也会施加解耦权重衰减，更新两个矩并校正初始偏差，按下式更新参数。
$$
\theta\leftarrow\theta(1-\eta\lambda)-\frac{\eta\,\hat m}{\sqrt{\hat v}+\epsilon}.
$$
展开就得到[第 5 模块的更新式](../llm/module_05_ZH.html#adamw) $\theta\leftarrow\theta-\eta(\hat m/(\sqrt{\hat v}+\epsilon)+\lambda\theta)$。请显式设置选项。这里用 $\beta_2=0.95$ 和 $\lambda=0.1$，PyTorch 的默认值为 `betas=(0.9, 0.999)` 和 `weight_decay=0.01`。当 $\eta=3\times10^{-3}$ 时，单是衰减就会在每一步减去当前权重的 $3\times10^{-4}$。每个 float32 权重占 4 字节，两个 float32 矩再占 8 字节。优化器还会为每个更新过的参数张量保存步数。

优化器接受一个**参数组**（parameter group）列表，每个参数组是一个字典，包含一些参数以及为它们覆盖默认值的选项。预训练使用两个组，一个带权重衰减，一个不带，而不同的代码库在不同的地方划这条线：

| 代码 | 衰减 | 不衰减 |
|---|---|---|
| 模块 5、nanoGPT | 每个矩阵，包括嵌入 | 偏置、归一化增益 |
| minGPT、本系列 | 线性层的矩阵 | 偏置、增益、嵌入 |
| OLMo 2 7B | 线性层的矩阵、归一化增益 | 嵌入 |

这项选择对大嵌入表尤其重要。[OLMo 2 第 3.4.2 节](https://arxiv.org/html/2501.00656v2) 报告，对嵌入施加衰减时，尖峰得分为 0.16，关闭后为 0.092。作者观察到嵌入向量逐渐缩短。归一化层要除以从输入估计出的尺度，输入越小，梯度就可能放得越大，直到用于稳定计算的小常数开始起明显作用。这是一次对照实验给出的证据。

未绑定的输入嵌入表还能说明另一个效应。只有稀有词元出现在输入中，查表操作才会给它带来新的梯度。即使两次出现之间没有新梯度，使用稠密梯度的 AdamW 仍可能通过衰减和已有动量改变这一行（练习 1.3）。权重绑定后，输出端的 softmax 还会给未出现的词元所在的行贡献梯度。这里的优化器只把共享权重计入一次，放进不衰减组。

::: example 124M 模型的参数组
本系列的 124M 模型有 12 个块，每个块有四个 $768\times768$ 的注意力矩阵和三个 $768\times2{,}048$ 的 SwiGLU（门控线性单元）矩阵：共 84 个矩阵，包含 84,934,656 个参数，核心代码对它们做衰减。它不衰减绑定的嵌入（$50{,}304\times768=38{,}633{,}472$），也不衰减 25 个长度为 768 的均方根归一化（RMSNorm）增益（每个块两个，再加最后一个，共 19,200 个）：共 26 个张量、38,652,672 个参数。所以模型的 68.7% 被衰减。按 nanoGPT 的规则，嵌入也会被衰减，即 123,568,128 个参数，占 99.98%。动手计算在 meta 设备（meta device）上构建这个模型，统计出同样的结果。
```check
same(12*(4*768*768 + 3*768*2048), 84934656)
same(12*(4 + 3), 84)
same(50304*768, 38633472)
same((2*12 + 1)*768, 19200)
same(1 + 25, 26)
same(38633472 + 19200, 38652672)
same(84934656 + 38652672, 123587328)
rounds(Rational(84934656, 123587328)*100, "68.7")
same(84934656 + 38633472, 123568128)
rounds(Rational(123568128, 123587328)*100, "99.98")
```
:::

学习率既可以变化，也可以在一段时间内保持不变。核心代码把[《基础模型与预训练》第 11 模块的调度](../llm/module_11_ZH.html#schedules)写成优化步数的函数，每步开始时设置各组的 `lr`。续训要保存已完成的步数和调度配置，包括计划结束的步数。改动终点，下一步的学习率就可能改变。

下面的例子让 `LambdaLR` 与从 1 开始的步号对齐。每次更新时，在 `opt.step()` 之后调用一次 `scheduler.step()`。在首次更新前调用会跳过一个学习率，按微批次调用则会使调度推进过快。检查点应包括调度器状态。加载时还要重建相同的学习率函数，因为状态字典会省略普通函数和 lambda 表达式。

```python norun
for step in range(start, tc.steps):     # the core: the rate is a function of the step
    for group in opt.param_groups:
        group["lr"] = learning_rate(step, tc)
    ...                                 # forward, backward, clipping
    opt.step()

sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: wsd(s, tc.steps, tc.warmup, tc.decay_frac))
for step in range(tc.steps):            # PyTorch's scheduler object: the same rates
    ...
    opt.step()
    sched.step()                        # after opt.step(), once per optimiser step
```

::: example 五个学习率
核心代码的默认训练 `TrainConfig()` 有 300 步，峰值学习率为 $3\times10^{-3}$，预热 30 步，在最后 20% 即 60 步上衰减。像日志那样从 1 开始计步，预热中的第 $s$ 步以峰值的 $s/30$ 运行：第 1 步为 $10^{-4}$，第 30 步达到峰值。衰减从第 240 步之后开始：此后第 $s$ 步以峰值的 $(301-s)/60$ 运行，所以第 241 步仍是峰值，第 242 步为 $2.95\times10^{-3}$，第 270 步为 $1.55\times10^{-3}$，第 300 步为 $5\times10^{-5}$。学习率永远不会到零；最后一步之后的那一步才会。
```check
pk_ = Rational(3, 1000)
same(pk_*Rational(1, 30), Rational(1, 10000))
same(300 - round(Rational(2, 10)*300), 240)
same(Rational(301 - 241, 60), 1)
same(pk_*Rational(301 - 242, 60), Rational(295, 100000))
same(pk_*Rational(301 - 270, 60), Rational(155, 100000))
same(pk_*Rational(301 - 300, 60), Rational(5, 100000))
same(Rational(301 - 301, 60), 0)
```
:::

## 随机种子、线程与比较什么 {#determinism}

续训实验要求在固定环境下反复运行得到完全相同的数值。这是一项相当严格的复现要求。下面看需要控制的三个因素。

第一是随机数。`torch.manual_seed(s)` 为 PyTorch 在 CPU 和每块 GPU 上的随机数生成器设置随机种子（seed）；Python 的 `random` 和 NumPy 各有自己的生成器。核心代码紧挨在构建模型之前为 PyTorch 设置随机种子，因为初始权重就是生成器接下来抽出的数：事先多抽一次就会让每个权重都偏移，动手计算展示了这一点。数据顺序和采样使用各自的生成器，即数据加载器（loader）中的 `numpy.random.Generator` 和 `generate` 中的 `torch.Generator`，它们的状态可以随检查点一起保存（模块 2）。在多进程的训练中，每个 rank（进程编号）都必须构建同样的模型：DDP 在包装模型时会广播 rank 0 的权重，但 FSDP2 不会（模块 5 和 6）。

第二，浮点加法的结果取决于[求和顺序](../ai-systems/module_02_ZH.html#ai)。改变 CPU 线程数可能改变各部分和相加的先后顺序。例子中使用 `torch.set_num_threads(1)`。即使固定种子且只用一个 CPU 线程，也无法保证任意运算都具有确定性。有些 GPU 内核并发更新数据，执行顺序可能随运行而变。对适用的运算，`torch.use_deterministic_algorithms(True)` 会选取确定性实现，找不到时则报错。

第三是机器。PyTorch 的文档只承诺这么多：即使随机种子相同，也不保证不同版本、不同平台之间，或者 CPU 与 GPU 之间的结果相同。即使是单线程的 CPU 代码，也会根据处理器的指令集选择 kernel，而不同的 kernel 相加的顺序不同。

::: example float32 中的两种求和
在 float32 中，$2^{24}=16{,}777{,}216$ 附近相邻的数相差 2，所以 $2^{24}+1$ 正好落在两个数的中间，舍入到偶数的那个，也就是 $2^{24}$ 本身。从左到右相加，$2^{24}+1+1$ 得到 16,777,216；按 $2^{24}+(1+1)$ 相加，就像一个先把自己那份加起来的线程那样，得到 16,777,218。float64 有同样的缺陷，只是出现在 $2^{53}$，远 $2^{29}=536{,}870{,}912$ 倍。
```check
import struct
def f32_(x0_):
    return struct.unpack("f", struct.pack("f", x0_))[0]
big_ = float(2**24)
holds(big_ == 16777216)
holds(f32_(big_ + 2) - big_ == 2)
holds(f32_(big_ + 1) == big_)
holds(f32_(f32_(big_ + 1) + 1) == 16777216)
holds(f32_(big_ + f32_(1 + 1)) == 16777218)
same(2**53 // 2**24, 536870912)
same(2**29, 536870912)
holds(float(2**53) + 1 + 1 == float(2**53))
holds(float(2**53) + (1 + 1) == float(2**53) + 2)
```
:::

要根据问题选检验方法。受控续训时，单独核对数据类型，再用 `torch.equal` 检验数值是否完全相等。不同类型的相同数值也能通过这个检验，NaN 则不相等。验证移植时，先用相同输入在 float64 下对照损失和梯度，再核对训练过程中的几个节点。跨精度或归约顺序比较时，给损失设定容差并检查曲线。经过多次更新，单个 float32 权重的差异可能越来越大。

::: example 一个末位单位
初始损失为 3.524 纳特，介于 2 和 4 之间。这个区间内相邻浮点数的间距，即一个**末位单位**（ULP），在 float64 下为 $2^{-51}\approx4.4\times10^{-16}$，在 float32 下为 $2^{-22}\approx2.4\times10^{-7}$。两个 float64 末位单位的差异为 $8.9\times10^{-16}$，舍入可以解释这一量级的差异。即使一个损失值完全吻合，也可能掩盖梯度错误。这次 float64 检验若相差 $10^{-6}$，就值得排查，而在 float32 下这只相当于约四个末位单位。
```check
holds(2 <= 3.523916932661 < 4)
rounds(Float(2)**-51*10**16, "4.4")
rounds(Float(2)**-22*10**7, "2.4")
rounds(2*Float(2)**-51*10**16, "8.9")
rounds(Float(10)**-6/Float(2)**-22, "4")
```
:::

::: compute 用 PyTorch 实现模块 5
按发表时的原样运行模块 5 的 NumPy 解码器及其 1,000 步训练。在 float64 下把解码器移植到 PyTorch 两次，先逐行移植，再用配置成模块 5 解码器的项目 `GPT`，并把每个版本与 NumPy 比较：先比较初始化时一个 batch 上的损失和每个梯度，再比较在同样的 batch 上做完模块 5 的 1,000 步 AdamW 之后的留出（held-out）损失和权重。然后用 float32 再训练一次项目的模型，并用核心代码自己的参数组再训练一次。在此过程中，统计自动求导保存了什么，测试随机种子，在 meta 设备上统计本系列的 124M 模型及其参数组，并对照 `LambdaLR` 核对核心代码的学习率调度。这里的代码原样复制了 `core.py` 中的模型（从 `GPTConfig` 到 `GPT`）、`TrainConfig`、学习率调度 `wsd` 和 `cosine`、`learning_rate` 和 `make_optimizer`；后面的课程会复制核心代码的更多部分，并说明改了什么。

首先是模块 5 的原样代码，去掉了梯度检验、单块模型、单复数一致测试和采样：

```python
import math
import random

import numpy as np

# Foundation Models, Module 5, unchanged: the synthetic language, the decoder and its hand-written backward pass
NOUNS = [("cat", "cats"), ("dog", "dogs"), ("bird", "birds"), ("fox", "foxes"),
         ("hen", "hens"), ("bee", "bees"), ("frog", "frogs"), ("mouse", "mice")]
ADJECTIVES = ["small", "red", "big", "quiet"]
VERBS = [("sees", "see"), ("chases", "chase"), ("likes", "like"), ("follows", "follow")]
DETERMINERS = (("the", "a"), ("the", "some"))         # singular, plural
P_ADJ, P_NEAR = 1 / 3, 1 / 4                          # another adjective; a "near" phrase


def noun_phrase(rng, out):
    plural = rng.random() < 0.5
    out.append(rng.choice(DETERMINERS[plural]))
    while rng.random() < P_ADJ:
        out.append(rng.choice(ADJECTIVES))
    out.append(rng.choice(NOUNS)[plural])
    return plural


def sentence(rng):
    out = []
    plural = noun_phrase(rng, out)                    # the subject
    if rng.random() < P_NEAR:
        out.append("near")
        noun_phrase(rng, out)
    out.append(rng.choice(VERBS)[plural])             # agrees with the subject
    noun_phrase(rng, out)                             # the object
    return out + ["."]


rng = random.Random(0)
train = [w for _ in range(20000) for w in sentence(rng)]
test = [w for _ in range(2000) for w in sentence(rng)]
words = sorted(set(train))
index = {w: i for i, w in enumerate(words)}
train_ids, test_ids = np.array([index[w] for w in train]), np.array([index[w] for w in test])
V, T, d, f = len(words), 16, 32, 64                   # vocabulary, context, width, MLP width


def init(layers, seed=0):
    gen = np.random.default_rng(seed)
    p = dict(E=gen.normal(0, 0.1, (V, d)), P=gen.normal(0, 0.1, (T, d)),
             U=gen.normal(0, 1 / math.sqrt(d), (d, V)), c=np.zeros(V))
    for l in range(layers):
        for name, (rows, cols) in dict(Wq=(d, d), Wk=(d, d), Wv=(d, d), Wo=(d, d), W1=(d, f), W2=(f, d)).items():
            p[f"{l}{name}"] = gen.normal(0, 1 / math.sqrt(rows), (rows, cols))
        p[f"{l}b1"], p[f"{l}b2"] = np.zeros(f), np.zeros(d)
    return p


def block(p, l, x):
    """One block: causal attention, then an MLP, each added to the residual stream."""
    n = x.shape[1]
    q, k, v = x @ p[f"{l}Wq"], x @ p[f"{l}Wk"], x @ p[f"{l}Wv"]
    s = np.where(np.triu(np.ones((n, n), dtype=bool), 1), -np.inf, q @ k.transpose(0, 2, 1) / math.sqrt(d))
    a = np.exp(s - s.max(-1, keepdims=True))
    a /= a.sum(-1, keepdims=True)
    o = a @ v
    x1 = x + o @ p[f"{l}Wo"]
    z = x1 @ p[f"{l}W1"] + p[f"{l}b1"]
    r = np.maximum(z, 0)
    return x1 + r @ p[f"{l}W2"] + p[f"{l}b2"], (x, q, k, v, a, o, x1, z, r)


def block_backward(p, l, cache, dout, g):
    """Gradients of one block's weights, given the gradient at its output; returns the gradient at its input."""
    x, q, k, v, a, o, x1, z, r = cache
    g[f"{l}W2"], g[f"{l}b2"] = np.einsum("btf,btd->fd", r, dout), dout.sum((0, 1))
    dz = (dout @ p[f"{l}W2"].T) * (z > 0)
    g[f"{l}W1"], g[f"{l}b1"] = np.einsum("btd,btf->df", x1, dz), dz.sum((0, 1))
    dx1 = dout + dz @ p[f"{l}W1"].T
    g[f"{l}Wo"] = np.einsum("btd,bte->de", o, dx1)
    do = dx1 @ p[f"{l}Wo"].T
    da, dv = do @ v.transpose(0, 2, 1), a.transpose(0, 2, 1) @ do
    ds = a * (da - (da * a).sum(-1, keepdims=True)) / math.sqrt(d)   # back through the softmax
    dq, dk = ds @ k, ds.transpose(0, 2, 1) @ q
    for name, grad in (("Wq", dq), ("Wk", dk), ("Wv", dv)):
        g[f"{l}{name}"] = np.einsum("btd,bte->de", x, grad)
    return dx1 + dq @ p[f"{l}Wq"].T + dk @ p[f"{l}Wk"].T + dv @ p[f"{l}Wv"].T


def forward(p, X):
    x = p["E"][X] + p["P"][:X.shape[1]]
    caches = []
    for l in range(sum(name.endswith("Wq") for name in p)):
        x, cache = block(p, l, x)
        caches.append(cache)
    logits = x @ p["U"] + p["c"]
    logp = logits - logits.max(-1, keepdims=True)
    return logp - np.log(np.exp(logp).sum(-1, keepdims=True)), (X, x, caches)


def loss_and_grads(p, X, Y):
    logp, (X, x, caches) = forward(p, X)
    loss = -np.take_along_axis(logp, Y[..., None], -1).mean()
    dl = np.exp(logp)                                 # softmax minus one-hot, averaged
    np.put_along_axis(dl, Y[..., None], np.take_along_axis(dl, Y[..., None], -1) - 1, -1)
    dl /= Y.size
    g = {"U": np.einsum("btd,btv->dv", x, dl), "c": dl.sum((0, 1))}
    dx = dl @ p["U"].T
    for l in reversed(range(len(caches))):
        dx = block_backward(p, l, caches[l], dx, g)
    g["P"], g["E"] = dx.sum(0), np.zeros_like(p["E"])
    np.add.at(g["E"], X, dx)
    return loss, g


def batch(ids, size, rs):
    starts = rs.integers(0, len(ids) - T, size)  # high is exclusive, include the last complete target
    return np.stack([ids[s:s + T] for s in starts]), np.stack([ids[s + 1:s + T + 1] for s in starts])


n_held = (len(test_ids) - 1) // T
HX, HY = test_ids[:n_held * T].reshape(n_held, T), test_ids[1:n_held * T + 1].reshape(n_held, T)


def held_out_bits(p):                                 # positions with at least 8 tokens of context
    logp, _ = forward(p, HX)
    return -np.take_along_axis(logp, HY[..., None], -1)[:, 8:].mean() / math.log(2)


def train_model(layers, steps=1000, lr=3e-3, beta1=0.9, beta2=0.95, decay=0.1):
    p, rs = init(layers), np.random.default_rng(1)
    m = {name: np.zeros_like(w) for name, w in p.items()}
    v = {name: np.zeros_like(w) for name, w in p.items()}
    curve = [held_out_bits(p)]
    for step in range(1, steps + 1):
        _, g = loss_and_grads(p, *batch(train_ids, 32, rs))
        for name in p:                                # AdamW, with decay on the matrices only
            m[name] = beta1 * m[name] + (1 - beta1) * g[name]
            v[name] = beta2 * v[name] + (1 - beta2) * g[name] ** 2
            direction = (m[name] / (1 - beta1 ** step)) / (np.sqrt(v[name] / (1 - beta2 ** step)) + 1e-8)
            p[name] -= lr * (direction + (decay * p[name] if p[name].ndim == 2 else 0))
        if step in (100, 300, steps):
            curve.append(held_out_bits(p))
    return p, curve


p0 = init(2)                                          # Module 5's larger model: two blocks
X, Y = batch(train_ids, 32, np.random.default_rng(1))
np_loss, np_grads = loss_and_grads(p0, X, Y)
logp, (_, x_last, caches) = forward(p0, X)
kept = sum(a.nbytes for cache in caches for a in cache) + x_last.nbytes + logp.nbytes
print(f"Module 5's decoder: {len(p0)} arrays, {sum(w.size for w in p0.values()):,} parameters, {p0['E'].dtype}")
print(f"loss on a batch of 32 sequences of 16 tokens: {np_loss:.12f} nats; its backward pass reads {kept:,} bytes of caches")
p_np, curve_np = train_model(2)                       # Module 5's run: 1,000 steps of AdamW
print("held-out bits per token after 0, 100, 300 and 1000 steps:", "  ".join(f"{c:.3f}" for c in curve_np))
```
```output
Module 5's decoder: 20 arrays, 19,233 parameters, float64
loss on a batch of 32 sequences of 16 tokens: 3.523916932661 nats; its backward pass reads 3,018,752 bytes of caches
held-out bits per token after 0, 100, 300 and 1000 steps: 5.070  2.790  2.536  2.479
```

逐行移植版本：同样的数组作为 `nn.Parameter` 放进一个 `ParameterDict`，前向传播用张量运算写成，完全没有反向传播。一个保存张量的钩子（saved-tensor hook）记录自动求导保存了什么：

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

torch.set_num_threads(1)   # float results can depend on the thread count; one thread reproduces anywhere


class ToyDecoder(nn.Module):
    """Module 5's decoder with tensors: the same parameter names and shapes (inputs times weights)."""

    def __init__(self, p, dtype=torch.float64):
        super().__init__()
        self.p = nn.ParameterDict({name: nn.Parameter(torch.tensor(w, dtype=dtype)) for name, w in p.items()})
        self.layers = sum(name.endswith("Wq") for name in p)

    def forward(self, X):
        p, n = self.p, X.shape[1]
        x = p["E"][X] + p["P"][:n]
        future = torch.triu(torch.ones(n, n, dtype=torch.bool), 1)   # True where the key comes after the query
        for l in range(self.layers):
            q, k, v = x @ p[f"{l}Wq"], x @ p[f"{l}Wk"], x @ p[f"{l}Wv"]
            s = (q @ k.transpose(1, 2) / math.sqrt(d)).masked_fill(future, float("-inf"))
            x = x + torch.softmax(s, dim=-1) @ v @ p[f"{l}Wo"]
            x = x + torch.relu(x @ p[f"{l}W1"] + p[f"{l}b1"]) @ p[f"{l}W2"] + p[f"{l}b2"]
        return x @ p["U"] + p["c"]   # logits


def lm_loss_of(model, X, Y):
    """Mean next-token cross-entropy, in nats, of a batch of NumPy token ids."""
    logits = model(torch.from_numpy(X))
    return F.cross_entropy(logits.flatten(0, 1), torch.from_numpy(Y).flatten())


toy = ToyDecoder(p0)
saved = []   # every tensor the forward pass keeps for the backward pass
with torch.autograd.graph.saved_tensors_hooks(lambda t: saved.append(t.detach()) or t.detach(), lambda t: t):
    loss = lm_loss_of(toy, X, Y)   # the forward pass records the graph of operations ...
loss.backward()                    # ... and backward() walks it in reverse, filling each parameter's .grad
weights, kept = {q.untyped_storage().data_ptr() for q in toy.parameters()}, {}
for t in saved:                    # leave out the weights themselves, and tensors kept twice
    if t.untyped_storage().data_ptr() not in weights:
        kept[t.untyped_storage().data_ptr()] = t.untyped_storage().nbytes()
dg = max(np.abs(toy.p[name].grad.numpy() - g).max() for name, g in np_grads.items())
print(f"PyTorch, float64: loss {loss.item():.12f} nats, {abs(loss.item() - np_loss) / math.ulp(np_loss):.0f} "
      f"units in the last place from NumPy's")
print(f"largest gradient difference {dg:.0e}, of gradients up to {max(np.abs(g).max() for g in np_grads.values()):.3f}")
print(f"autograd kept {len(kept)} non-parameter storages, {sum(kept.values()):,} bytes, for the backward pass")
```
```output
PyTorch, float64: loss 3.523916932661 nats, 0 units in the last place from NumPy's
largest gradient difference 1e-16, of gradients up to 0.123
autograd kept 22 non-parameter storages, 2,502,920 bytes, for the backward pass
```

项目的模型，从 `core.py` 复制而来，配置成模块 5 的解码器，并通过 state dict 加载模块 5 的权重：

```python
from dataclasses import dataclass

import torch.utils.checkpoint


@dataclass
class GPTConfig:
    vocab: int = 8192
    context: int = 128
    width: int = 128
    layers: int = 4
    heads: int = 4
    kv_heads: int = 4           # fewer than heads: grouped-query attention
    hidden: int = 0             # MLP width; 0: 4 x width (relu), 8/3 x width rounded up to 32 (swiglu)
    norm: str = "rmsnorm-pre"   # "none", "layernorm-post" or "rmsnorm-pre"
    pos: str = "rope"           # "learned" or "rope"
    mlp: str = "swiglu"         # "relu" or "swiglu"
    tied: bool = True           # the output layer reuses the token embedding matrix
    bias: bool = False          # biases in the MLP, the LayerNorms and the output layer
    rope_base: float = 10000.0
    recompute: bool = False     # activation checkpointing: recompute each block in the backward pass


def make_norm(cfg):
    if cfg.norm == "none":
        return nn.Identity()
    if cfg.norm == "layernorm-post":
        return nn.LayerNorm(cfg.width, bias=cfg.bias)
    return nn.RMSNorm(cfg.width, eps=1e-5)


def rope_tables(cfg):
    """Cosines and sines of the angles t x theta_i, theta_i = base^(-2i/head width), for every position t."""
    head_dim = cfg.width // cfg.heads
    theta = cfg.rope_base ** (-torch.arange(0, head_dim, 2, dtype=torch.float64) / head_dim)
    angles = torch.arange(cfg.context, dtype=torch.float64)[:, None] * theta
    return angles.cos().float(), angles.sin().float()


def rotate(x, cos, sin):
    """RoPE: turn each pair (x[2i], x[2i+1]) of a head's vector at position t through the angle t x theta_i."""
    c, s = cos[:x.size(-2)], sin[:x.size(-2)]
    x1, x2 = x[..., 0::2], x[..., 1::2]
    return torch.stack((x1 * c - x2 * s, x1 * s + x2 * c), dim=-1).flatten(-2)


class Attention(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        assert cfg.width % cfg.heads == 0 and cfg.heads % cfg.kv_heads == 0
        self.head_dim, self.rope = cfg.width // cfg.heads, cfg.pos == "rope"
        self.wq = nn.Linear(cfg.width, cfg.heads * self.head_dim, bias=False)
        self.wk = nn.Linear(cfg.width, cfg.kv_heads * self.head_dim, bias=False)
        self.wv = nn.Linear(cfg.width, cfg.kv_heads * self.head_dim, bias=False)
        self.wo = nn.Linear(cfg.heads * self.head_dim, cfg.width, bias=False)

    def forward(self, x, cos, sin):
        B, T, _ = x.shape
        # (B, heads, T, head_dim); -1 lets tensor parallelism give each rank a share of the heads
        q = self.wq(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        k = self.wk(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        v = self.wv(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        if self.rope:
            q, k = rotate(q, cos, sin), rotate(k, cos, sin)   # queries and keys turn; values do not
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True, enable_gqa=k.size(1) < q.size(1))
        return self.wo(y.transpose(1, 2).reshape(B, T, -1))


class MLP(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        hidden = cfg.hidden or (4 * cfg.width if cfg.mlp == "relu" else 32 * math.ceil(8 * cfg.width / 3 / 32))
        self.w1 = nn.Linear(cfg.width, hidden, bias=cfg.bias)
        self.w2 = nn.Linear(hidden, cfg.width, bias=cfg.bias)
        self.w3 = nn.Linear(cfg.width, hidden, bias=cfg.bias) if cfg.mlp == "swiglu" else None

    def forward(self, x):
        if self.w3 is None:
            return self.w2(F.relu(self.w1(x)))
        return self.w2(F.silu(self.w1(x)) * self.w3(x))   # SwiGLU: a gated MLP


class Block(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        self.attn, self.mlp = Attention(cfg), MLP(cfg)
        self.norm1, self.norm2 = make_norm(cfg), make_norm(cfg)
        self.post = cfg.norm == "layernorm-post"

    def forward(self, x, cos, sin):
        if self.post:   # the original Transformer: normalise after each residual addition
            x = self.norm1(x + self.attn(x, cos, sin))
            return self.norm2(x + self.mlp(x))
        x = x + self.attn(self.norm1(x), cos, sin)   # pre-norm; with norm "none" the norms are identities
        return x + self.mlp(self.norm2(x))


class GPT(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        assert cfg.norm in ("none", "layernorm-post", "rmsnorm-pre") and cfg.pos in ("learned", "rope")
        assert cfg.mlp in ("relu", "swiglu")
        self.cfg = cfg
        self.tok_emb = nn.Embedding(cfg.vocab, cfg.width)
        self.pos_emb = nn.Embedding(cfg.context, cfg.width) if cfg.pos == "learned" else None
        self.blocks = nn.ModuleList(Block(cfg) for _ in range(cfg.layers))
        self.norm = make_norm(cfg) if cfg.norm == "rmsnorm-pre" else nn.Identity()   # final norm
        self.head = nn.Linear(cfg.width, cfg.vocab, bias=cfg.bias)
        if cfg.tied:
            self.head.weight = self.tok_emb.weight
        cos, sin = rope_tables(cfg)
        self.register_buffer("cos", cos, persistent=False)
        self.register_buffer("sin", sin, persistent=False)
        self.init_weights()

    def init_weights(self):
        """Normal(0, 0.02) matrices and embeddings; the two projections per block that write into the
        residual stream get 0.02 / sqrt(2L), so the stream's variance does not grow with depth (GPT-2).
        Biases start at 0 and norm gains at 1. Seed torch before building a model."""
        for name, p in self.named_parameters():
            if name.endswith("bias"):
                nn.init.zeros_(p)
            elif p.dim() == 1:
                nn.init.ones_(p)
            elif name.endswith(("attn.wo.weight", "mlp.w2.weight")):
                nn.init.normal_(p, 0.0, 0.02 / math.sqrt(2 * self.cfg.layers))
            else:
                nn.init.normal_(p, 0.0, 0.02)

    def num_params(self):
        return sum(p.numel() for p in self.parameters())   # a tied matrix is counted once

    def flops_per_token(self):
        """Training FLOPs per token: 6 per weight that multiplies (every matrix, the output layer included,
        but not the embedding lookups), plus 12 x L x width x T for the attention scores and the weighted
        sum of values (Kaplan et al., 2020; PaLM's MFU), counting the full T x T scores."""
        matmul = sum(p.numel() for n, p in self.named_parameters() if p.dim() == 2 and "emb" not in n)
        if self.cfg.tied:
            matmul += self.tok_emb.weight.numel()   # the shared matrix is also the output layer
        return 6 * matmul + 12 * self.cfg.layers * self.cfg.width * self.cfg.context

    def forward(self, idx):
        x = self.tok_emb(idx)
        if self.pos_emb is not None:
            x = x + self.pos_emb(torch.arange(idx.size(1), device=idx.device))
        for block in self.blocks:
            if self.cfg.recompute and self.training:   # keep only the block's input; recompute the rest
                x = torch.utils.checkpoint.checkpoint(block, x, self.cos, self.sin, use_reentrant=False)
            else:
                x = block(x, self.cos, self.sin)
        return self.head(self.norm(x))   # logits


@dataclass
class TrainConfig:
    steps: int = 300
    batch_size: int = 16        # sequences per micro-batch, over all ranks together
    accum: int = 1              # micro-batches per optimiser step
    lr: float = 3e-3
    schedule: str = "wsd"       # "wsd", "cosine" or "constant"
    warmup: int = 30
    decay_frac: float = 0.2     # WSD: the share of the steps spent decaying
    min_lr_ratio: float = 0.0   # the final learning rate as a share of lr
    weight_decay: float = 0.1
    beta1: float = 0.9
    beta2: float = 0.95
    clip: float = 1.0           # 0: no clipping (the gradient norm is still measured)
    z_loss: float = 0.0
    bf16: bool = False          # bfloat16 autocast for the forward pass


def wsd(step, total, warmup, decay_frac=0.2, min_ratio=0.0):
    """Warmup-stable-decay: rise linearly over warmup steps, hold, then fall linearly towards min_ratio
    over the last decay_frac of the steps. Returns the multiplier of the peak learning rate."""
    if step < warmup:
        return (step + 1) / warmup
    decay_start = total - round(decay_frac * total)
    if step < decay_start:
        return 1.0
    return min_ratio + (1 - min_ratio) * (total - step) / (total - decay_start)


def cosine(step, total, warmup, min_ratio=0.0):
    """Linear warmup, then half a cosine from 1 down to min_ratio at the last step."""
    if step < warmup:
        return (step + 1) / warmup
    progress = (step - warmup) / max(1, total - 1 - warmup)
    return min_ratio + (1 - min_ratio) * 0.5 * (1 + math.cos(math.pi * progress))


def learning_rate(step, tc):
    if tc.schedule == "wsd":
        return tc.lr * wsd(step, tc.steps, tc.warmup, tc.decay_frac, tc.min_lr_ratio)
    if tc.schedule == "cosine":
        return tc.lr * cosine(step, tc.steps, tc.warmup, tc.min_lr_ratio)
    return tc.lr


def make_optimizer(model, tc):
    """AdamW with weight decay on the matrices of the linear layers only. Gains and biases are not
    decayed (decay would pull a gain towards 0, not 1), nor are embedding tables: AdamW decays every row
    at every step, while a row learns only when its token appears, so decay would erode rare tokens.
    With tied embeddings the shared matrix counts as an embedding."""
    decay, no_decay = [], []
    for name, p in model.named_parameters():
        (decay if p.dim() == 2 and "emb" not in name else no_decay).append(p)
    groups = [{"params": decay, "weight_decay": tc.weight_decay}, {"params": no_decay, "weight_decay": 0.0}]
    return torch.optim.AdamW(groups, lr=tc.lr, betas=(tc.beta1, tc.beta2), eps=1e-8)


# core.GPT configured as Module 5's decoder: no norm, learned positions, a ReLU MLP of width 64, one head,
# its own output matrix, and biases in the MLP and the output layer
cfg5 = GPTConfig(vocab=V, context=T, width=d, layers=2, heads=1, kv_heads=1, hidden=f,
                 norm="none", pos="learned", mlp="relu", tied=False, bias=True)
LAYOUT = {"E": "tok_emb.weight", "P": "pos_emb.weight", "U": "head.weight", "c": "head.bias"}
for l in range(2):   # where each of Module 5's arrays goes in the module
    LAYOUT.update({f"{l}Wq": f"blocks.{l}.attn.wq.weight", f"{l}Wk": f"blocks.{l}.attn.wk.weight",
                   f"{l}Wv": f"blocks.{l}.attn.wv.weight", f"{l}Wo": f"blocks.{l}.attn.wo.weight",
                   f"{l}W1": f"blocks.{l}.mlp.w1.weight", f"{l}b1": f"blocks.{l}.mlp.w1.bias",
                   f"{l}W2": f"blocks.{l}.mlp.w2.weight", f"{l}b2": f"blocks.{l}.mlp.w2.bias"})
FLIP = {name for name in LAYOUT if name == "U" or "W" in name}   # nn.Linear stores (out, in): transpose


def to_state_dict(p, dtype=torch.float64):
    """Module 5's NumPy arrays as a state dict for core.GPT."""
    return {LAYOUT[name]: torch.tensor(w.T if name in FLIP else w, dtype=dtype) for name, w in p.items()}


def to_module5(tensors):
    """core.GPT's tensors by name (weights or gradients) as Module 5's NumPy arrays."""
    return {name: (tensors[t].T if name in FLIP else tensors[t]).detach().double().numpy() for name, t in LAYOUT.items()}


torch.manual_seed(0)   # seed before building: the initial weights are the generator's next draws
gpt = GPT(cfg5).double()
print(f"core.GPT as Module 5's decoder: {len(gpt.state_dict())} tensors in its state dict, {gpt.num_params():,} parameters")
print("  " + ", ".join(f"{name} {tuple(w.shape)}" for name, w in list(gpt.state_dict().items())[:7]))
gpt.load_state_dict(to_state_dict(p0))   # strict: every name and every shape must match
loss = lm_loss_of(gpt, X, Y)
loss.backward()
grads = to_module5({name: q.grad for name, q in gpt.named_parameters()})
print(f"loss {loss.item():.12f} nats, {abs(loss.item() - np_loss) / math.ulp(np_loss):.0f} unit in the last place from "
      f"NumPy's; largest gradient difference {max(np.abs(grads[k] - np_grads[k]).max() for k in grads):.0e}")

torch.manual_seed(0)
again = GPT(cfg5)
torch.manual_seed(0)
torch.rand(1)          # one draw more before building
shifted = GPT(cfg5)
torch.manual_seed(0)
print("seed 0 again: the same weights", all(torch.equal(a, b) for a, b in zip(GPT(cfg5).parameters(), again.parameters())),
      "| one draw earlier: the same weights", all(torch.equal(a, b) for a, b in zip(shifted.parameters(), again.parameters())))

with torch.device("meta"):   # shapes and dtypes only: no memory is allocated and nothing is computed
    big = GPT(GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12, hidden=2048))
decay, no_decay = make_optimizer(big, TrainConfig()).param_groups
n_decay = sum(q.numel() for q in decay["params"])
print(f"the series' 124M model: {big.num_params():,} parameters; weight decay on {len(decay['params'])} matrices, "
      f"{n_decay:,} ({n_decay / big.num_params():.1%}); none on {len(no_decay['params'])} tensors, "
      f"{big.num_params() - n_decay:,}")
```
```output
core.GPT as Module 5's decoder: 20 tensors in its state dict, 19,233 parameters
  tok_emb.weight (33, 32), pos_emb.weight (16, 32), blocks.0.attn.wq.weight (32, 32), blocks.0.attn.wk.weight (32, 32), blocks.0.attn.wv.weight (32, 32), blocks.0.attn.wo.weight (32, 32), blocks.0.mlp.w1.weight (64, 32)
loss 3.523916932661 nats, 1 unit in the last place from NumPy's; largest gradient difference 1e-16
seed 0 again: the same weights True | one draw earlier: the same weights False
the series' 124M model: 123,587,328 parameters; weight decay on 84 matrices, 84,934,656 (68.7%); none on 26 tensors, 38,652,672
```

先是学习率调度，然后是训练：为了比较，先用模块 5 的分组（对每个矩阵做衰减），最后用核心代码的分组：

```python
tc = TrainConfig()   # 300 steps: warmup 30, WSD decay over the last 60, peak 3e-3
sched_opt = torch.optim.AdamW([nn.Parameter(torch.zeros(1))], lr=tc.lr)
sched = torch.optim.lr_scheduler.LambdaLR(sched_opt, lambda step: wsd(step, tc.steps, tc.warmup, tc.decay_frac))
agree = True
for step in range(tc.steps):
    agree &= math.isclose(sched_opt.param_groups[0]["lr"], learning_rate(step, tc), rel_tol=1e-12)
    sched_opt.step()   # the optimiser's step first, then the scheduler's
    sched.step()
print("learning rate at steps 1, 30, 242, 270, 300:", "  ".join(f"{learning_rate(s - 1, tc):.2e}" for s in (1, 30, 242, 270, 300)),
      f"| LambdaLR agrees at all {tc.steps} steps: {agree}")


def module5_adamw(model, lr=3e-3):
    """Module 5's groups: weight decay 0.1 on every matrix, embeddings included; none on biases."""
    params = list(model.parameters())
    return torch.optim.AdamW([{"params": [q for q in params if q.dim() == 2], "weight_decay": 0.1},
                              {"params": [q for q in params if q.dim() < 2], "weight_decay": 0.0}],
                             lr=lr, betas=(0.9, 0.95), eps=1e-8)


def held_out_bits_of(model):   # Module 5's held-out positions, with at least 8 tokens of context
    with torch.no_grad():      # no graph: nothing is kept for a backward pass
        logp = F.log_softmax(model(torch.from_numpy(HX)).double(), dim=-1)
    return -logp.gather(-1, torch.from_numpy(HY)[..., None])[:, 8:].mean().item() / math.log(2)


def train_torch(model, opt, steps=1000):
    rs, curve = np.random.default_rng(1), [held_out_bits_of(model)]   # Module 5's batches, in its order
    for step in range(1, steps + 1):
        opt.zero_grad(set_to_none=True)   # .grad accumulates over backward() calls: clear it first
        lm_loss_of(model, *batch(train_ids, 32, rs)).backward()
        opt.step()
        if step in (100, 300, steps):
            curve.append(held_out_bits_of(model))
    return curve


def core_gpt(dtype):
    torch.manual_seed(0)
    model = GPT(cfg5).to(dtype)
    model.load_state_dict(to_state_dict(p0, dtype))
    return model


def weights_of(model):
    if isinstance(model, ToyDecoder):
        return {name: q.detach().numpy() for name, q in model.p.items()}
    return to_module5(dict(model.named_parameters()))


print("held-out bits per token after 0, 100, 300 and 1000 steps")
print(f"  {'NumPy, Module 5':38s}{'  '.join(f'{c:.3f}' for c in curve_np)}")
runs = (("direct port, float64", ToyDecoder(p0), module5_adamw), ("core.GPT, float64", core_gpt(torch.float64), module5_adamw),
        ("core.GPT, float32", core_gpt(torch.float32), module5_adamw),
        ("core.GPT, float32, the core's groups", core_gpt(torch.float32), lambda m: make_optimizer(m, TrainConfig())))
for label, model, optimizer in runs:
    opt = optimizer(model)
    curve = train_torch(model, opt)
    dw = np.concatenate([np.abs(w - p_np[name]).ravel() for name, w in weights_of(model).items()])
    print(f"  {label:38s}{'  '.join(f'{c:.3f}' for c in curve)}   max gap in bits {max(abs(a - b) for a, b in zip(curve, curve_np)):.0e},"
          f" max weight gap {dw.max():.0e} (median {np.median(dw):.0e})")
state = opt.state_dict()["state"]
print(f"AdamW's state: {len(state)} entries, each {sorted(state[0])}: "
      f"{sum(s['exp_avg'].numel() + s['exp_avg_sq'].numel() for s in state.values()):,} moment entries")
```
```output
learning rate at steps 1, 30, 242, 270, 300: 1.00e-04  3.00e-03  2.95e-03  1.55e-03  5.00e-05 | LambdaLR agrees at all 300 steps: True
held-out bits per token after 0, 100, 300 and 1000 steps
  NumPy, Module 5                       5.070  2.790  2.536  2.479
  direct port, float64                  5.070  2.790  2.536  2.479   max gap in bits 1e-14, max weight gap 8e-13 (median 2e-14)
  core.GPT, float64                     5.070  2.790  2.536  2.479   max gap in bits 1e-14, max weight gap 7e-13 (median 2e-14)
  core.GPT, float32                     5.070  2.790  2.535  2.480   max gap in bits 1e-03, max weight gap 4e-01 (median 1e-02)
  core.GPT, float32, the core's groups  5.070  2.789  2.532  2.481   max gap in bits 4e-03, max weight gap 3e-01 (median 1e-02)
AdamW's state: 20 entries, each ['exp_avg', 'exp_avg_sq', 'step']: 38,466 moment entries
```
:::

两种 float64 移植在四个测量点上都与 NumPy 曲线吻合。在本页的参考 CPU（macOS）上，初始损失与 NumPy 的差异分别为零个和一个末位单位。梯度最大绝对值为 0.123，最大梯度差约为 $10^{-16}$。1,000 步之后，权重最大差异小于 $10^{-12}$。这些比较采用相同的架构、输入批次、衰减分组和学习率。只改变其中一项，就能做一次新的对照实验。

保持第 5 模块的分组，换成 float32，最终得到每个词元 2.480 比特，接近 float64 的 2.479。可是权重绝对差的中位数为 $10^{-2}$，最大值约为 0.4。一次更新中的微小变化会改变下一步的梯度。即使只用一个线程，换一台 CPU 也可能看到不同的末几位。

换成核心代码的分组，$E$ 和 $P$ 不再衰减。这次 float32 训练结束时的损失为每个词元 2.481 比特。仅凭词表大小为 33 的一次训练，很难为大得多的词表选定衰减策略。

把求和规模放大，观察并行归约的影响。结果取决于 CPU 和所用的库。

```python norun
x = torch.randn(2**22, generator=torch.Generator().manual_seed(0))   # 4,194,304 numbers
for threads in (1, 2, 4):
    torch.set_num_threads(threads)
    print(threads, x.sum().item(), x.double().sum().item())
# On the machine that checks this series, the float32 sums were -710.39453125, -710.39404296875 and
# -710.394287109375; the float64 sums agreed to 15 significant digits.
torch.set_num_threads(1)
torch.use_deterministic_algorithms(True)   # on a GPU: deterministic kernels, or an error where there is none
```

## 本站相关内容 {#elsewhere}

[基础模型与预训练，模块 5](../llm/module_05_ZH.html#training) 构建并训练了本课移植的解码器，并[写出了 AdamW](../llm/module_05_ZH.html#adamw)；[模块 4](../llm/module_04_ZH.html#forward) 手工运行一个解码器并[统计其参数](../llm/module_04_ZH.html#params)，[模块 11](../llm/module_11_ZH.html#schedules) 比较各种学习率调度。[AI 系列模块 2](../ai/module_02_ZH.html#s4) 解释反向模式自动微分以及 `loss.backward()` 做了什么，[推导 AdamW](../ai/module_02_ZH.html#s8)，并组装出[一个完整的 PyTorch 训练循环](../ai/module_02_ZH.html#s13)；[AI 系列模块 6](../ai/module_06_ZH.html#s12) 用 PyTorch 训练一个微型 GPT，[AI 系列模块 8](../ai/module_08_ZH.html#s6) 为预训练设置 AdamW、学习率调度和 batch。[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html#formats) 讲解浮点格式；[AI 系统，模块 2](../ai-systems/module_02_ZH.html#ai) 说明为什么求和的顺序会改变结果，[它的模块 6](../ai-systems/module_06_ZH.html#timers) 为异步的 GPU 工作计时。在本系列中，模块 2 为模型提供真实数据和精确恢复，模块 3 让它变快，模块 4 把它的开关拨到现代解码器。

## 练习 {#exercises}

:::: exercise 检查点有多大 {#ex-1-1} ★
本系列 124M 模型的 123,587,328 个权重在 float32 和 float64 下各占多少字节？一个能让训练从中恢复的检查点包含 float32 权重和 AdamW 的两个矩：它有多大？为什么只保存权重不行？
::: solution
float32 权重占 $4\times123{,}587{,}328=494{,}349{,}312$ 字节（494 MB）。float64 翻倍，达到 988,698,624 字节（989 MB）。用 float32 保存权重和两个矩，每个参数占 12 字节，共 1,483,047,936 字节（1.48 GB）。小解码器的相应数据量为 $12\times19{,}233=230{,}796$ 字节。供续训用的完整检查点还需要优化器的步数、配置、数据位置和相关随机数生成器的状态。重置矩和步数会改变 [AdamW 更新](../llm/module_05_ZH.html#adamw)。梯度绝对值远大于稳定项时，仅第一步的自适应项就会使权重移动约一个学习率的大小。
```check
same(4*123587328, 494349312)
rounds(Rational(494349312, 10**6), "494")
same(8*123587328, 988698624)
rounds(Rational(988698624, 10**6), "989")
same(12*123587328, 1483047936)
rounds(Rational(1483047936, 10**9), "1.48")
same(12*19233, 230796)
```
:::
::::

:::: exercise 默认模型的参数组 {#ex-1-2} ★★
核心代码的默认模型 `GPTConfig()` 词表大小为 8,192，宽度 128，有 4 个块，MLP 为宽度 352 的 SwiGLU，使用 RMSNorm 和绑定的嵌入。统计它的参数量，以及按核心代码的规则和按 nanoGPT 的规则，权重衰减作用到的参数各占多少。为什么核心代码规则下的占比比 124M 模型的 68.7% 低这么多？
::: solution
一个块有 $4\times128^2=65{,}536$ 个注意力权重，MLP 中有 $3\times128\times352=135{,}168$ 个，共 200,704 个；四个块共 802,816 个。绑定的嵌入有 $8{,}192\times128=1{,}048{,}576$ 个，九个 RMSNorm 增益（每个块两个，再加最后一个）共 1,152 个。模型共有 1,852,544 个参数，与 `core.py` 的测试报告的相同。核心代码衰减块中的 802,816 个矩阵参数，占 43.3%；nanoGPT 的规则还会衰减嵌入，共 1,851,392 个参数，占 99.94%。差别在于嵌入所占的比例：默认模型中为 56.6%，而 124M 模型中为 31.3%。一个词表很大的小模型主要由嵌入构成，所以是否衰减嵌入决定了衰减作用范围的大部分。
```check
same(4*128**2, 65536)
same(3*128*352, 135168)
same(4*(65536 + 135168), 802816)
same(8192*128, 1048576)
same((2*4 + 1)*128, 1152)
same(802816 + 1048576 + 1152, 1852544)
rounds(Rational(802816, 1852544)*100, "43.3")
same(802816 + 1048576, 1851392)
rounds(Rational(1851392, 1852544)*100, "99.94")
rounds(Rational(1048576, 1852544)*100, "56.6")
rounds(Rational(38633472, 123587328)*100, "31.3")
```
:::
::::

:::: exercise 衰减把从未出现的行缩小多少 {#ex-1-3} ★★★
按模块 5 或 nanoGPT 的规则，输入嵌入会被衰减。在一个有独立输出矩阵的模型中（例如模块 5 的模型），取输入嵌入中一个从未出现的词元所对应的行：它的梯度始终为零。证明此时 PyTorch 的 AdamW 在每一步 $t$ 把这一行乘以 $1-\eta_t\lambda$，此外什么也不做，因此一次训练之后它缩小为原来的约 $e^{-\lambda\sum_t\eta_t}$。求核心代码默认学习率调度（300 步，峰值 $3\times10^{-3}$，预热 30 步，在最后 60 步上衰减，$\lambda=0.1$）下的这个因子，以及 124M 计划的 19,073 步在 nanoGPT 的峰值 $6\times10^{-4}$ 下的因子，其中用模块 4 的 715 个预热步，并像核心代码那样在最后 20% 的步数上衰减。罕见词元的那一行会怎样？
::: solution
每一步都有 $g=0$，矩始终为零，所以 Adam 步为 $0/(0+\epsilon)=0$，只有衰减起作用：$\theta\leftarrow\theta(1-\eta_t\lambda)$。训练结束后，这一行被乘以 $\prod_t(1-\eta_t\lambda)$，又因为 $x$ 很小时 $\ln(1-x)\approx-x$，它约等于 $e^{-\lambda\sum_t\eta_t}$。核心代码的默认学习率调度中，乘数在预热阶段之和为 $15.5$（$\sum_{s=1}^{30}s/30$），在稳定阶段为 210，在衰减阶段为 $30.5$（$\sum_{k=1}^{60}k/60$），共 256，所以 $\lambda\sum_t\eta_t=0.1\times3\times10^{-3}\times256=0.0768$，这一行保留其长度的 $e^{-0.0768}\approx0.926$；精确的乘积也是 0.926。对 124M 计划，衰减从第 $19{,}073-3{,}815=15{,}258$ 步之后开始：乘数在预热阶段之和为 358，在稳定阶段为 14,543，在衰减阶段为 1,908，共 16,809，所以 $\lambda\sum_t\eta_t=1.01$，这一行保留其长度的 0.365。若先前累积的矩不为零，这个简单乘积就无法描述完整的更新过程。若与输出头绑定，即使在两次查表之间，这一行也可能收到梯度。
```check
w3_ = [Rational(s0_ + 1, 30) if s0_ < 30 else (1 if s0_ < 240 else Rational(300 - s0_, 60)) for s0_ in range(300)]
same(sum(w3_[:30]), Rational(31, 2))
same(sum(w3_[30:240]), 210)
same(sum(w3_[240:]), Rational(61, 2))
same(sum(w3_), 256)
same(Rational(1, 10)*Rational(3, 1000)*256, Rational(768, 10000))
rounds(exp(-Rational(768, 10000)), "0.926")
prod3_ = Integer(1)
for m0_ in w3_:
    prod3_ *= 1 - Rational(3, 10000)*m0_
rounds(prod3_, "0.926")
same(19073 - round(Rational(2, 10)*19073), 15258)
same(19073 - 15258, 3815)
same(round(Rational(375*10**6, 524288)), 715)
same(sum(Rational(s0_ + 1, 715) for s0_ in range(715)), 358)
same(15258 - 715, 14543)
same(sum(Rational(k0_, 3815) for k0_ in range(1, 3816)), 1908)
tot3_ = 358 + 14543 + 1908
same(tot3_, 16809)
rounds(Rational(1, 10)*Rational(6, 10000)*tot3_, "1.01")
rounds(exp(-Rational(1, 10)*Rational(6, 10000)*tot3_), "0.365")
```
:::
::::

## 自测 {#quiz}

```quiz
? 一个 NumPy 模型的 PyTorch 移植版本，在同样的权重上用 float64 运行，给出的损失为 3.5，与 NumPy 的相差 $4.4\times10^{-16}$。这说明什么？
- [ ] 什么也说明不了：差值应当恰好为零
- [x] 差异为一个末位单位，符合舍入误差的量级
- [ ] 移植版本的某一层有个小 bug
> 在 2 和 4 之间，float64 的间距为 $2^{-51}\approx4.4\times10^{-16}$。还要检查梯度和其他输入，才能对移植有信心。

? 为什么本系列不衰减嵌入表？
- [ ] 嵌入没有梯度
- [x] 衰减会使两次查表之间的嵌入向量趋于缩短。OLMo 2 报告对嵌入施加衰减时尖峰更多。
- [ ] PyTorch 的 AdamW 无法衰减嵌入
> nanoGPT 和基础模型与预训练模块 5 会衰减嵌入；minGPT、OLMo 2 和核心代码不会。

? 同一个模型在同一台机器上用 float32 训练，一次用一个线程，一次用四个线程。什么应当相符？
- [ ] 权重，逐位相同
- [ ] 权重，相差在约 $10^{-6}$ 以内
- [x] 损失，在一定容差内相符；权重可能相差很远
> 沿用第 5 模块分组的 float32 训练，最终损失约为每个词元 2.480 比特，个别权重与 NumPy 的差异却达到约 0.4。
```
