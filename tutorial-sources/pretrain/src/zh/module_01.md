---
title: 从 NumPy 到 PyTorch
part: 1
minutes: 90
needs: 基础模型与预训练，模块 4 和 5；Python
lead: 用 PyTorch 的张量、自动求导和模块重建基础模型与预训练中的玩具解码器，证明它是同一个模型，并设置好本系列后续内容所依赖的优化器、学习率调度和随机种子。
goals:
  - 把一个 NumPy 模型移植到张量、自动求导和 `nn.Module`，并对照原版检查移植结果：初始化时损失相同，相差不超过 float64 的两个末位单位；训练后达到模块 5 的 2.479 比特
  - 用参数组和写成步数函数的学习率调度设置 AdamW；本系列的 124M 模型对其 123,587,328 个参数中的 84,934,656 个做权重衰减，占 68.7%
  - 让一次训练在同一台机器上逐位重复，并知道在不同机器、线程数和精度之间该比较什么：比较损失，而不是 float32 权重
---

基础模型与预训练用 NumPy 训练它的解码器，每个梯度都手工写出（[基础模型与预训练，模块 5](../llm/module_05_ZH.html#training)）。要看清训练在做什么，这是正确的方式；要真正运行训练，这是错误的方式：每加一种新的层就要写一个新的反向传播，NumPy 只在 CPU 上运行，而一个 1.24 亿参数的模型需要 GPU。做预训练的团队都使用框架，本系列使用 PyTorch 2.16 版。本课把模块 5 的两块解码器移植到 PyTorch 两次，先逐行移植，再写成本系列其余部分所训练的那个类，即项目的 `GPT`，并对照 NumPy 原版检查每个移植版本：同样的权重必须给出同样的损失和同样的梯度，训练也必须达到模块 5 的 2.479 比特。在这个过程中，本课还设置好以后每一课都沿用的东西：带参数组的 AdamW，写成步数函数的学习率调度，以及让一次训练精确重复的随机种子和单线程。从这里开始，每一课只改变一件事，数据、速度、模型或设备数量，并与一个已知正确的参照对比。

## 张量、模块与自动求导 {#tensors}

**张量**（tensor）是 PyTorch 的数组：带有形状、**dtype**（数据类型）和**设备**（device）的一组数。大多数 NumPy 代码可以原样搬过来：`@`、广播、索引和归约的行为都一样，只是 NumPy 写 `axis=` 的地方要写 `dim=`。`torch.from_numpy(a)` 不做拷贝地包装一个 NumPy 数组，两者共享内存；而 `torch.tensor(a)` 会拷贝。两者的默认值不同。NumPy 用 float64 计算；PyTorch 创建的浮点张量以及其层的参数都是 float32（`torch.get_default_dtype()`），但由 NumPy 数组创建的张量沿用该数组的 dtype。两者混用会明确报错：给 float32 的 `nn.Linear` 输入 float64 数据，会抛出“mat1 and mat2 must have the same dtype”。训练用 float32 进行，等模块 3 让它变快之后，矩阵乘积改用 bf16。移植则在 float64 下检查，此时舍入误差太小，掩盖不了 bug。

设备说明数据存放在哪里、对它们的运算在哪里执行：`"cpu"`；`"cuda"`，即 NVIDIA GPU；或者 `"meta"`，它只保留形状和 dtype 而不存数据，因此任何规模的模型都能在不占内存的情况下构建并计数；OLMo 2 的训练配置就先在这里构建模型（`init_device: meta`）。`model.to(device)` 就地移动模块的参数和缓冲区（buffer），并返回该模块；张量的 `.to(device)` 则返回一个副本。一个运算的所有操作数都必须在同一个设备上。在 GPU 上有两点不同。其一，GPU 上的运算是**异步**的（asynchronous）：PyTorch 把每个 kernel 放入队列后立即返回，只在结果必须送回 CPU 时才等待，例如调用 `loss.item()` 时（[AI 系统，模块 6](../ai-systems/module_06_ZH.html#timers) 讲解如何为这样的代码计时）。其二，在 NVIDIA 自 Ampere 起的 GPU 上，float32 矩阵乘积可以在 **TF32** 张量核心上运行，它把输入舍入到 10 位尾数。PyTorch 默认对矩阵乘积关闭这一模式；`torch.backends.cuda.matmul.fp32_precision = "tf32"` 可以打开它（这是 PyTorch 文档现在推荐的 API；nanoGPT 中较旧的 `torch.backends.cuda.matmul.allow_tf32 = True` 效果相同）。

```python norun
device = "cuda" if torch.cuda.is_available() else "cpu"
torch.manual_seed(0)
model = GPT(GPTConfig()).to(device)       # moves the parameters and buffers; returns the same module
x, y = x.to(device), y.to(device)         # a tensor's .to() returns a copy on that device
loss = F.cross_entropy(model(x).flatten(0, 1), y.flatten())   # queued on the GPU; returns at once
loss.backward()
print(loss.item())                        # waits for the GPU, then copies one number to the CPU
```

模型是一个 `nn.Module`。在 `__init__` 中把一个参数（`nn.Parameter`）或另一个模块赋给某个属性，就注册了它，之后无论它位于模块树的哪个位置，`parameters()`、`named_parameters()`、`.to()` 和 `state_dict()` 都能找到它。项目的 `GPT` 从 `core.py` 复制到下面的动手计算中，它就是这样一棵由 `Embedding`、`Linear` 和 `Block` 模块组成的树，其参数按在树中的位置命名：`blocks.0.attn.wq.weight` 是第一个块的查询矩阵。**state dict**（状态字典）把每个名字映射到对应的张量。它包含参数和持久的**缓冲区**，即模块保存但不训练的张量，但不包含用 `persistent=False` 注册的缓冲区，例如核心代码中的 RoPE 表，它们根据配置重新计算。`load_state_dict` 按名字把张量复制进来；除非指定 `strict=False`，否则它会拒绝缺失或多余的名字，而形状不对时总是拒绝。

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

**自动求导**（autograd）取代了模块 5 的反向传播。对需要梯度的张量（每个 `nn.Parameter` 都需要）所做的每个运算，都会在一张图中添加一个节点，并保存其导数将要用到的东西。`loss.backward()` 从损失出发沿这张图回溯到参数，在每个节点上应用链式法则，这就是反向模式自动微分（[AI 系列模块 2](../ai/module_02_ZH.html#s4)），并把每个参数的梯度累加进它的 `.grad`。这正是模块 5 的 `loss_and_grads` 和 `block_backward` 用同类缓存值计算的东西，只是不需要手工推导，也不需要守护它的有限差分检验：实际运行的代码就是被求导的代码。由此要养成三个习惯。梯度会**累加**：第二次 `backward()` 会加到 `.grad` 上而不是替换它，梯度累积（gradient accumulation）正是这样实现的（模块 3），这也是每一步都要以 `opt.zero_grad()` 开始的原因。评估在 `torch.no_grad()` 下运行，它什么都不记录，什么都不保存。从图中取出的值，无论是为了记录日志还是交给 NumPy，都要经过 `.detach()` 或 `.item()`。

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

`torch.optim.AdamW` 就是模块 5 的优化器。在 PyTorch 2.16 的源码中（`torch/optim/adam.py`，`AdamW` 以解耦权重衰减的方式运行它），一步更新先把每个参数乘以 $1-\eta\lambda$，用新梯度更新矩 $m$ 和 $v$，修正它们因从零开始而产生的偏差，再减去 Adam 步：
$$
\theta\leftarrow\theta(1-\eta\lambda)-\frac{\eta\,\hat m}{\sqrt{\hat v}+\epsilon}.
$$
这就是[模块 5 的更新](../llm/module_05_ZH.html#adamw) $\theta\leftarrow\theta-\eta(\hat m/(\sqrt{\hat v}+\epsilon)+\lambda\theta)$ 重新整理后的形式，即 Loshchilov 和 Hutter（2019）的解耦权重衰减。有两个推论很重要。第一，默认值不是预训练用的值：默认是 `betas=(0.9, 0.999)` 和 `weight_decay=0.01`，而预训练通常用 $\beta_2=0.95$ 和 $\lambda=0.1$，所以每一项都要自己设置。第二，衰减要乘以学习率：在 $\eta=3\times10^{-3}$ 时，$\lambda=0.1$ 每步把权重缩小 $3\times10^{-4}$，学习率调度把 $\eta$ 降下来之后缩小得更少。优化器为每个参数保存它的**状态**（state），即两个矩和一个步数计数，`opt.state_dict()` 会把它们返回给检查点：在 float32 下，每个参数除了权重的 4 字节，还要多 8 字节。

优化器接受一个**参数组**（parameter group）列表，每个参数组是一个字典，包含一些参数以及为它们覆盖默认值的选项。预训练使用两个组，一个带权重衰减，一个不带，而不同的代码库在不同的地方划这条线：

| 代码 | 衰减 | 不衰减 |
|---|---|---|
| 模块 5、nanoGPT | 每个矩阵，包括嵌入 | 偏置、归一化增益 |
| minGPT、本系列 | 线性层的矩阵 | 偏置、增益、嵌入 |
| OLMo 2 7B | 线性层的矩阵、归一化增益 | 嵌入 |

大多数代码不衰减增益和偏置：衰减把参数拉向 0，而归一化增益的中性值是 1，况且两者只占参数的极小一部分。OLMo 2 的配置却照样衰减它的归一化增益（`decay_norm_and_bias: true`）。真正需要选择的是嵌入。nanoGPT 的 `configure_optimizers` 衰减所有二维及以上的张量，即“all weight tensors in matmuls + embeddings”，而它的前身 minGPT 不衰减 `nn.Embedding`。OLMo 2（Team OLMo 等，2024）不再衰减嵌入，并说明了原因：衰减让词元嵌入缩得非常小，而层归一化的雅可比矩阵与其输入的范数成反比，在最初几层中，这个输入主要就是嵌入，所以嵌入很小会使那里的梯度很大。他们衰减嵌入的那次训练有更多损失尖峰，尖峰分数为 0.16，不衰减时为 0.092。核心代码的文档字符串针对嵌入输入的那张表补充了第二个理由：AdamW 每一步都衰减每一行，而一行的梯度只在 batch 中含有其词元的那些步才不为零，所以罕见词元的那一行被衰减的次数远多于它学习的次数（练习 1.3）。使用绑定的嵌入时，核心代码把共享矩阵当作嵌入，不衰减它；nanoGPT 则衰减它。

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

学习率每一步都在变。PyTorch 的调度器对象（在 `torch.optim.lr_scheduler` 中）会替你改变它；核心代码则把学习率调度写成步数的普通函数，返回峰值学习率的倍数，即 `wsd`（预热-稳定-衰减）或 `cosine`，也就是[基础模型与预训练，模块 11](../llm/module_11_ZH.html#schedules) 中的那些形状，并像 nanoGPT 那样在每一步开始时据此设置每个组的 `lr`。区别在恢复训练时显现。函数唯一的状态是步数，而检查点本来就保存步数（模块 2）；调度器对象却有自己的状态，还有一个必须弄对的调用顺序。如动手计算所核对的，把 `LambdaLR` 包在同一个函数外面会给出同样的学习率，前提是每个优化器步在 `opt.step()` 之后调用一次 `scheduler.step()`。如果在它之前调用，就会跳过第一个学习率，PyTorch 会发出警告；如果每个微批量（micro-batch）调用一次，它就会比应有的速度快若干倍，倍数等于微批量的个数。它的 `state_dict()` 保存步数计数，但只有当函数是可调用对象、而不是普通函数或 lambda 时，才会保存这个函数。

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

如果一次训练在同一台机器、同样的软件上每次运行都逐位给出相同的数值，它就是**可复现的**（reproducible）。这很值得拥有：一个效果小于两次训练之间噪声的改动，只有对照一个精确的基线才能显现；而精确恢复（exact resume，模块 2）也只能对照一次不中断的训练来检验。有三件事决定可复现性。

第一是随机数。`torch.manual_seed(s)` 为 PyTorch 在 CPU 和每块 GPU 上的随机数生成器设置随机种子（seed）；Python 的 `random` 和 NumPy 各有自己的生成器。核心代码紧挨在构建模型之前为 PyTorch 设置随机种子，因为初始权重就是生成器接下来抽出的数：事先多抽一次就会让每个权重都偏移，动手计算展示了这一点。数据顺序和采样使用各自的生成器，即数据加载器（loader）中的 `numpy.random.Generator` 和 `generate` 中的 `torch.Generator`，它们的状态可以随检查点一起保存（模块 2）。在多进程的训练中，每个 rank（进程编号）都必须构建同样的模型：DDP 在包装模型时会广播 rank 0 的权重，但 FSDP2 不会（模块 5 和 6）。

第二是加法的顺序。浮点加法不满足结合律：同样的数按另一种顺序相加，舍入结果可能不同（[AI 系统，模块 2](../ai-systems/module_02_ZH.html#ai)）。PyTorch 的 CPU kernel 以及它们下面的矩阵库会把大的求和分给多个线程，所以顺序取决于线程数。编写项目的核心代码时，在核对本系列的那台机器上，默认模型训练 30 步后的损失在一个线程下是 7.38393，两个线程下是 7.38499，四个线程下是 7.38494：每一个都可以重复，彼此却都不同，而四个线程的训练速度是一个线程的 2.5 到 3 倍。所以核心代码在导入时调用 `torch.set_num_threads(1)`，它的核对示例都在单线程下运行。在 GPU 上，线程数以千计，有些 kernel 是非确定性的，其中许多是因为它们用原子操作做加法，而原子操作的顺序每次运行都会变；PyTorch 的文档列出的有 FlashAttention 的反向传播、`index_add_` 以及 CUDA 上 `nn.Embedding` 的梯度，等等。`torch.use_deterministic_algorithms(True)` 让 PyTorch 在有确定性 kernel 的地方使用它们（速度更慢），在没有的地方报错。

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

所以本系列用三种方式做比较。在同一台机器上，逐位比较（`torch.equal`）：恢复的训练必须与不中断的训练完全相同。在两种实现之间，用 float64 比较：如果移植版本只相差几个**末位单位**（unit in the last place，ulp），即被比较的数值处浮点数的间距，那它做的就是同一个计算。在不同精度、线程数、机器和进程数之间，用损失比较，并留有容差，绝不用训练后的 float32 权重比较。

::: example 一个末位单位
模块 5 在初始化时的损失为 3.515 奈特，位于 2 和 4 之间，在这个范围内 float64 的数相差 $2^{-51}\approx4.4\times10^{-16}$，float32 的数相差 $2^{-22}\approx2.4\times10^{-7}$。一个移植版本的损失与 NumPy 的相差两个末位单位，即 $8.9\times10^{-16}$，说明它以略有不同的顺序做了同样的算术。在 float64 中相差 $10^{-6}$ 就是 bug，尽管保留三位小数时看不出来；在 float32 中这只是四个末位单位，说明不了什么。
```check
holds(2 <= 3.515286887891 < 4)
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
    starts = rs.integers(0, len(ids) - T - 1, size)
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
loss on a batch of 32 sequences of 16 tokens: 3.515286887891 nats; its backward pass reads 3,018,752 bytes of caches
held-out bits per token after 0, 100, 300 and 1000 steps: 5.070  2.807  2.520  2.479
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
with torch.autograd.graph.saved_tensors_hooks(lambda t: saved.append(t) or t, lambda t: t):
    loss = lm_loss_of(toy, X, Y)   # the forward pass records the graph of operations ...
loss.backward()                    # ... and backward() walks it in reverse, filling each parameter's .grad
weights, kept = {id(q) for q in toy.parameters()}, {}
for t in saved:                    # leave out the weights themselves, and tensors kept twice
    if id(t) not in weights:
        kept[t.untyped_storage().data_ptr()] = t.untyped_storage().nbytes()
dg = max(np.abs(toy.p[name].grad.numpy() - g).max() for name, g in np_grads.items())
print(f"PyTorch, float64: loss {loss.item():.12f} nats, {abs(loss.item() - np_loss) / math.ulp(np_loss):.0f} "
      f"units in the last place from NumPy's")
print(f"largest gradient difference {dg:.0e}, of gradients up to {max(np.abs(g).max() for g in np_grads.values()):.3f}")
print(f"autograd kept {len(kept)} tensors, {sum(kept.values()):,} bytes, for the backward pass")
```
```output
PyTorch, float64: loss 3.515286887891 nats, 2 units in the last place from NumPy's
largest gradient difference 6e-17, of gradients up to 0.121
autograd kept 22 tensors, 2,502,920 bytes, for the backward pass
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
loss 3.515286887891 nats, 1 unit in the last place from NumPy's; largest gradient difference 6e-17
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
    print(f"  {label:38s}{'  '.join(f'{c:.3f}' for c in curve)}   bits within {max(abs(a - b) for a, b in zip(curve, curve_np)):.0e},"
          f" weights within {dw.max():.0e} (median {np.median(dw):.0e})")
state = opt.state_dict()["state"]
print(f"AdamW's state: {len(state)} entries, each {sorted(state[0])}: "
      f"{sum(s['exp_avg'].numel() + s['exp_avg_sq'].numel() for s in state.values()):,} numbers")
```
```output
learning rate at steps 1, 30, 242, 270, 300: 1.00e-04  3.00e-03  2.95e-03  1.55e-03  5.00e-05 | LambdaLR agrees at all 300 steps: True
held-out bits per token after 0, 100, 300 and 1000 steps
  NumPy, Module 5                       5.070  2.807  2.520  2.479
  direct port, float64                  5.070  2.807  2.520  2.479   bits within 2e-14, weights within 3e-12 (median 7e-14)
  core.GPT, float64                     5.070  2.807  2.520  2.479   bits within 2e-14, weights within 3e-12 (median 7e-14)
  core.GPT, float32                     5.070  2.807  2.520  2.479   bits within 7e-04, weights within 4e-01 (median 1e-02)
  core.GPT, float32, the core's groups  5.070  2.807  2.518  2.480   bits within 2e-03, weights within 3e-01 (median 1e-02)
AdamW's state: 20 entries, each ['exp_avg', 'exp_avg_sq', 'step']: 38,466 numbers
```
:::

两个移植版本就是模块 5 的解码器。初始化时，它们的损失与 NumPy 的分别相差两个和一个末位单位，梯度最多相差 $6\times10^{-17}$，而最大的梯度是 0.121。在同样的 batch 上训练 1,000 步后，两次 float64 训练都打印出模块 5 的留出曲线 5.070、2.807、2.520 和 2.479 比特，每一位都相同，差别在 $2\times10^{-14}$ 比特之内，它们的权重最终与 NumPy 的相差不超过 $3\times10^{-12}$。几种实现只在舍入上不同，这种差别经过 1,000 步有所增长，但仍在小数点后第十二位。所以，设置为 `norm="none"`、可学习的位置嵌入、宽度 64 的 ReLU MLP、单头、不绑定的输出层并带偏置的项目 `GPT`，就是基础模型与预训练所训练的那个模型；以后对它的每一处改动，从模块 4 换成现代解码器开始，都以这里为起点来衡量。

float32 训练展示了另一面。它的留出损失最终仍是 2.479 比特，在每个点上都与 NumPy 的相差不到 $7\times10^{-4}$，但它的权重最终与 NumPy 的中位数相差 $10^{-2}$，最多相差 0.4。权重上的微小差别会改变下一个梯度，进而改变下一步的权重；经过 1,000 步，float32 的舍入发展成了另一组预测得同样好的权重。这就是那条规则的数字体现：用损失比较 float32 训练。这一行也最可能在你的机器上有所不同。把 PyTorch 的 kernel 限制为 AVX2，而不是这台机器的 AVX-512（`ATEN_CPU_CAPABILITY=avx2 MKL_ENABLE_INSTRUCTIONS=AVX2`），它在第 300 步的读数为 2.518 比特，最后仍是 2.479；float64 的几行保持了曲线上打印出的每一位，两个移植版本相差的末位单位数则互换为一和二。

用核心代码自己的参数组（不衰减 $E$ 和 $P$）时，float32 训练最终为 2.480 比特，在每个点上与模块 5 的曲线相差不到 $2\times10^{-3}$：不超过 float32 在不同机器之间的波动。在只有 33 个词的语言中，几乎每个含 512 个目标的 batch 都会出现每一个词，所以嵌入的衰减没什么可侵蚀的；不衰减嵌入的理由针对的是大词表，在大词表中大多数词元都很罕见。

线程数是动手计算无法展示的唯一差异来源，因为它打印的结果会随机器而变；模块 5 的矩阵也太小，PyTorch 不会把它们分给多个线程。更大的求和能显示出来。在任何机器上运行下面的代码：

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
float32 下为 $4\times123{,}587{,}328=494{,}349{,}312$ 字节，即 494 MB；float64 下是它的两倍，988,698,624 字节，即 989 MB。float32 的权重加两个矩是每个参数 12 字节，共 1,483,047,936 字节，即 1.48 GB，也就是模块 9 中 124M 计划的完整检查点。只保存权重不行，因为下一次更新要用一个矩的估计除以另一个：矩被清零后重新开始的训练，在第一步会对每个权重走大约一个学习率大小的一步，无论其梯度如何（[基础模型与预训练，模块 5](../llm/module_05_ZH.html#adamw)），因此它并没有延续它声称要恢复的那次训练。对模块 5 的解码器，同样的检查点是 $12\times19{,}233=230{,}796$ 字节。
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
每一步都有 $g=0$，矩始终为零，所以 Adam 步为 $0/(0+\epsilon)=0$，只有衰减起作用：$\theta\leftarrow\theta(1-\eta_t\lambda)$。训练结束后，这一行被乘以 $\prod_t(1-\eta_t\lambda)$，又因为 $x$ 很小时 $\ln(1-x)\approx-x$，它约等于 $e^{-\lambda\sum_t\eta_t}$。核心代码的默认学习率调度中，乘数在预热阶段之和为 $15.5$（$\sum_{s=1}^{30}s/30$），在稳定阶段为 210，在衰减阶段为 $30.5$（$\sum_{k=1}^{60}k/60$），共 256，所以 $\lambda\sum_t\eta_t=0.1\times3\times10^{-3}\times256=0.0768$，这一行保留其长度的 $e^{-0.0768}\approx0.926$；精确的乘积也是 0.926。对 124M 计划，衰减从第 $19{,}073-3{,}815=15{,}258$ 步之后开始：乘数在预热阶段之和为 358，在稳定阶段为 14,543，在衰减阶段为 1,908，共 16,809，所以 $\lambda\sum_t\eta_t=1.01$，这一行保留其长度的 0.365。罕见词元的那一行只在 batch 中含有该词元的那些步学习，在其余所有步中都被衰减；在两次出现之间，它被拉向零，这就是核心代码的规则通过不衰减嵌入而避免的侵蚀。对于根本不出现的词元，这种收缩并无害处。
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
- [x] 两者做的是同样的算术：差值是一个末位单位
- [ ] 移植版本的某一层有个小 bug
> 在 2 和 4 之间，float64 的数相差 $2^{-51}\approx4.4\times10^{-16}$；bug 会表现为大得多的差值。

? 为什么本系列不衰减嵌入表？
- [ ] 嵌入没有梯度
- [x] 衰减每一步都作用于每一行，而输入嵌入的一行只在其词元出现时才学习；OLMo 2 发现被衰减的嵌入会缩小，并带来更多损失尖峰
- [ ] PyTorch 的 AdamW 无法衰减嵌入
> nanoGPT 和基础模型与预训练模块 5 会衰减嵌入；minGPT、OLMo 2 和核心代码不会。

? 同一个模型在同一台机器上用 float32 训练，一次用一个线程，一次用四个线程。什么应当相符？
- [ ] 权重，逐位相同
- [ ] 权重，相差在约 $10^{-6}$ 以内
- [x] 损失，在一定容差内相符；权重可能相差很远
> 在本课中，仅 float32 的舍入就让训练后的权重与 float64 训练的相差多达 0.4，而留出损失的差别保持在 $7\times10^{-4}$ 比特之内。
```
