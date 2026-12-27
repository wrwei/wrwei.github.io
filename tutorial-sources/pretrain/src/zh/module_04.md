---
title: 训练现代解码器
part: 1
minutes: 90
needs: 本系列模块 1 到 3；基础模型与预训练，模块 11 和 17
lead: 把本项目的模型作为现代解码器来训练：学习率由 μP 从窄模型上的扫描迁移而来，采用预热-稳定-衰减调度、梯度裁剪和 z-loss，并读懂那些说明一次运行是否健康的数字。
goals:
  - 用基础模型与预训练中的现代块配置本系列的 124M 解码器，并说明每个部件的代价或节省
  - 用面向 Adam 的 μP 让学习率跨宽度迁移：在宽度 256 上扫描之后，124M 模型的隐藏矩阵以约三分之一的学习率学习，初始标准差约为原来的 $1/\sqrt3$，logits 乘以 1/3
  - 为一次运行设定学习率调度、梯度裁剪和日志，用坐标检查验证 μP 的实现，并说明玩具规模的扫描能说明什么、不能说明什么
---

本项目的 `GPT` 类把现代解码器的每个部件都做成一个选项，其默认值就是[基础模型与预训练，模块 17](../llm/module_17_ZH.html#rebuilt) 的解码器：每个子层之前的均方根归一化（RMSNorm）、旋转位置编码（RoPE）、SwiGLU MLP、按配置要求数目的键值头、绑定的嵌入（tied embeddings）以及缩放的初始化。架构还不等于一次训练运行。团队还要加上一个在完整宽度下信得过的学习率、一个学习率调度、防范损失尖峰的措施，以及需要盯着的那些数字。本课把第一项加进本项目的代码：**最大更新参数化**（maximal update parametrisation，μP），它改变模型的初始化方式、logits 的缩放方式以及每个矩阵的学习速度，使在窄模型上扫描得到的学习率对宽模型同样成立。其余部分核心代码已经具备，即预热-稳定-衰减（WSD）调度、梯度裁剪、z-loss 和记录的统计量；本课设定它们并解读它们。动手计算用 μP 作者推荐的检验来检查 μP 代码，在两种宽度、两种参数化下扫描学习率，并用完整的配方（recipe）训练扫描所用的模型，给出它的日志和生成样本。旁边还写出了本系列 124M 模型的配置。

## 模型 {#model}

基础模型与预训练，模块 17 把解码器拆开，为每处改动给出了证据；本系列把它的结论当作配置来用。本系列的 124M 模型是用现代部件搭成的 GPT-2 small 的形状：$L=12$ 个宽度为 $d=768$ 的块，$h=12$ 个宽度为 64 的头，$h_{kv}=12$ 个键值头，SwiGLU 宽度 $d_{\rm ff}=\tfrac83d=2{,}048$，GPT-2 的词表填充到 $V=50{,}304$，上下文 $T=1{,}024$：按模块 9 的统计方法，共 123,587,328 个参数。

| 部件 | 在 `GPTConfig` 中 | 基础模型与预训练，模块 17 |
|---|---|---|
| 每个子层之前的 RMSNorm，最终归一化 | `norm="rmsnorm-pre"` | [归一化与深度](../llm/module_17_ZH.html#norm) |
| 旋转位置编码，基数 10,000 | `pos="rope"` | [位置](../llm/module_17_ZH.html#positions) |
| SwiGLU MLP，宽度 $\tfrac83d$ | `mlp="swiglu"` | [门控 MLP 与共享的键](../llm/module_17_ZH.html#mlp-attention) |
| 分组查询注意力 | `kv_heads` | [门控 MLP 与共享的键](../llm/module_17_ZH.html#mlp-attention) |
| 绑定的嵌入，无偏置 | `tied=True`、`bias=False` | [门控 MLP 与共享的键](../llm/module_17_ZH.html#mlp-attention) |
| 缩放的初始化 | `GPT.init_weights` | [归一化与深度](../llm/module_17_ZH.html#norm) |

每个部件都为运行换来一样需要的东西。前置归一化（pre-norm）让残差流从嵌入一直到最终归一化都不经过归一化，所以梯度能到达每个块，很深的堆叠无需后置归一化（post-norm）所要求的长时间预热就能训练。RoPE 按位置旋转查询和键，使分数取决于两个词元（token）之间的偏移，无需学习位置表。SwiGLU 的三个 $d\times\tfrac83d$ 矩阵与宽度为 $4d$ 的 ReLU MLP 权重一样多；在 $d=768$ 时，宽度恰好是 2,048，是硬件运算所用尺寸的倍数。键值头少于查询头，会缩小生成时每一步都要读取的缓存。绑定让同一个矩阵既嵌入词元又给词元打分。去掉偏置沿用了 PaLM 和 Llama 的做法。初始化是 nanoGPT 从 GPT-2 沿用来的：每个矩阵和嵌入都以 0.02 的标准差抽取，每个块中写入残差流的两个投影，即注意力的 $w_o$ 和 MLP 的 $w_2$，则用 $0.02/\sqrt{2L}$，这样 $2L$ 次写入残差流加起来，方差不会随深度增长。基础模型与预训练，模块 17 指出，这方面没有公认的配方：OLMo 2 通篇使用 0.02。无论采用哪种配方，下文的 μP 都会随宽度改变它。

::: example 124M 模型的参数在哪里
一个块有 $4d^2=2{,}359{,}296$ 个注意力权重（查询、键、值和输出，取 $h_{kv}=h$），SwiGLU MLP 中有 $3d\,d_{\rm ff}=4{,}718{,}592$ 个，是前者的两倍，另有两个各含 768 个数的归一化增益：共 7,079,424 个。12 个块有 84,953,088 个参数，占 123,587,328 的 68.7%，绑定的嵌入有 38,633,472 个，占 31.3%；如果不绑定，输出层还要再加同样多。矩阵的初始标准差为 0.02，24 个写入残差流的投影为 $0.02/\sqrt{24}\approx0.00408$。如果用 4 个键值头而不是 12 个，每个块的 $w_k$ 和 $w_v$ 会从 768 × 768 缩小到 256 × 768，节省 9,437,184 个参数，即 7.6%，KV cache 在 bf16 下每个词元只需 $2Lh_{kv}d_h\times2=12{,}288$ 字节，而不是 36,864：对 1,024 个词元的序列，是 12.6 MB 而不是 37.7 MB。这在为许多长序列提供推理服务时才重要，训练这么小的模型时并不重要，所以本系列保持 $h_{kv}=h$，这也让它能与 GPT-2 small 相比较。模块 9 的 1B 计划采用 TinyLlama 的配置：32 个查询头配 4 个键值头。
```check
d4_, ff4_, L4_, V4_ = 768, 2048, 12, 50304
same(Rational(8, 3)*d4_, ff4_)
same(ff4_ % 32, 0)
same(d4_//12, 64)
same(4*d4_**2, 2359296)
same(3*d4_*ff4_, 4718592)
same(3*d4_*ff4_, 2*4*d4_**2)
blk4_ = 4*d4_**2 + 3*d4_*ff4_ + 2*d4_
same(blk4_, 7079424)
same(L4_*blk4_, 84953088)
N4_ = L4_*blk4_ + V4_*d4_ + d4_
same(N4_, 123587328)
rounds(Rational(L4_*blk4_, N4_)*100, "68.7")
same(V4_*d4_, 38633472)
rounds(Rational(V4_*d4_, N4_)*100, "31.3")
same(2*L4_, 24)
rounds(Rational(2, 100)/sqrt(24), "0.00408")
same(L4_*2*d4_*(768 - 256), 9437184)
rounds(Rational(9437184, N4_)*100, "7.6")
same(2*12*4*64*2, 12288)
same(2*12*12*64*2, 36864)
rounds(Rational(12288*1024, 10**6), "12.6")
rounds(Rational(36864*1024, 10**6), "37.7")
```
:::

## 一个能迁移的学习率 {#mup}

学习率是一次运行最敏感的设置（[基础模型与预训练，模块 11](../llm/module_11_ZH.html#schedules)），而在完整宽度下，每次尝试都是一次完整的运行。模块 9 的计划留出一部分预算，用于在小宽度下做扫描；正是 μP 让窄模型上扫描的结果在完整宽度下成立。[基础模型与预训练，模块 11](../llm/module_11_ZH.html#mup) 解释了没有 μP 时为什么不成立。Adam 把权重矩阵的每个元素移动大约学习率 $\eta$ 那么多，而隐藏矩阵的更新与矩阵的输入方向一致，所以对扇入（fan-in）为 $n$ 的矩阵，它使每个输出改变约 $\eta n$：在相同学习率下，更宽的模型每一步对特征的改变更大。GPT-3 选定的学习率从宽度 768 时的 $6\times10^{-4}$ 降到 12,288 时的 $0.6\times10^{-4}$（Brown 等，2020），模块 11 的动手计算在一个小型 MLP 上展示了同样的漂移，以及 μP 如何消除它。

Yang 等（2022）给出了面向 Adam 的 μP 的几种等价形式。允许输入嵌入和输出嵌入绑定的那一种，即他们的表 8，正是 Microsoft 的 `mup` 库所实现的。选定一个**基准宽度**（base width）$d_0$，即扫描时所用的宽度。块内的每个矩阵都是**隐藏矩阵**（hidden matrix）：它的两个维度都随宽度增长。它的**宽度倍数**（width multiplier）$m$（仅在本课中如此：本系列其他地方的 $m$ 表示微批量的个数）是它的扇入除以它在基准宽度下的扇入，`mup` 用 `p.infshape.width_mult()` 计算它。设 $\eta$ 和 $\sigma$ 是扫描在 $d_0$ 下调好的学习率和标准差，
$$
\begin{aligned}
m&=n_{\rm in}/n_{\rm in,0},\\
\eta_{\rm hidden}&=\eta/m,\quad\sigma_{\rm hidden}=\sigma/\sqrt m,
\end{aligned}
$$
而只有一个维度增长的参数，即嵌入（它同时也是输出层）、归一化增益以及偏置（如果有的话），保持 $\eta$ 和 $\sigma$。输出层则把它的输入乘以 $d_0/d$：一个 logit 是 $d$ 个乘积之和，而输出矩阵的更新像隐藏矩阵的更新一样与其输入方向一致，所以这个乘数使 logit 每一步的变化在任何宽度下都相同。在 $d=d_0$ 时，每个因子都是 1，模型就是扫描调好的那个模型。

| 参数 | 初始标准差 | Adam 的学习率 | 前向传播中 |
|---|---|---|---|
| 隐藏矩阵 | $\sigma/\sqrt m$ | $\eta/m$ | 不变 |
| 嵌入，同时也是输出层 | $\sigma$ | $\eta$ | logits × $d_0/d$ |
| 归一化增益、偏置 | 1 和 0 | $\eta$ | 不变 |

在 `mup` 中，它们分别是 `mup.init.normal_`、`MuAdamW` 和 `MuSharedReadout`。论文的附录还给出另外三项设置。AdamW 中的权重衰减不应随宽度改变，而 PyTorch 的 AdamW 会把衰减乘以参数组的学习率（PyTorch 2.16 中为 `param.mul_(1 - lr * weight_decay)`）；所以学习率除以 $m$ 的隐藏参数组，其衰减要乘以 $m$，这样每一步的衰减 $\eta\lambda$ 保持不变。`MuAdamW` 正是这样做的，除非告诉它优化器已把衰减与学习率解耦。梯度裁剪只要阈值固定就是兼容的，Adam 的 $\beta_1$、$\beta_2$ 和可忽略的 $\epsilon$ 也保持不变。注意力需要留意：Yang 等为 Transformer 设计的 μP 把注意力分数除以头宽度 $d_h$，而不是 $\sqrt{d_h}$（他们的定义 4.1；`mup` 的 README 写作 $8/d_h$，在 $d_h=64$ 时等于 $1/\sqrt{d_h}$），这只在头宽度增长时才有影响。本项目通过增加固定宽度的头来加宽模型，论文发现这样也能迁移：124M 模型在基准宽度 256 下有 4 个宽度为 64 的头，核心代码中的 $1/\sqrt{64}$ 依然正确。

什么能迁移、什么不能，是方法的一部分。优化设置、初始标准差和乘数能迁移；权重衰减之类的正则化不能，因为它既取决于模型大小，也取决于数据量（他们的表 1）。跨宽度的迁移有理论支持；跨深度、batch 大小、序列长度和训练时长的迁移，是 Yang 等在实验中发现的，其中跨深度的迁移只对前置归一化的 Transformer 成立。对语言模型，他们发现设置能够迁移，“只要满足某个最小宽度（如 256）、深度（如 4）、batch 大小（如 32）、序列长度（如 128）和训练步数（如 5000）”。对 GPT-3 6.7B，他们扫描了一个宽度为 256 的代理模型（proxy model），约 4,000 万参数，小 168 倍，在六项设置上做随机搜索：学习率、一个初始化尺度、注意力温度和输出温度、一个嵌入乘数和一个相对位置乘数。调参花费了预训练的 7%，迁移后的模型胜过了已发表的 6.7B 模型。

本课的代码做了四处改动，在动手计算中都标有“Module 4”。`GPTConfig` 新增 `mup_base_width`（默认值 0 表示不用 μP）。`base_shapes` 在 PyTorch 的 meta 设备（meta device）上按基准宽度构建同一个模型，meta 设备只保存形状，不占内存，也不抽取随机数，这与 `mup` 的 `set_base_shapes` 从基准宽度的模型读取形状的方式相同；`GPT` 存储每个隐藏矩阵的 $m$ 和输出乘数，`init_weights` 把标准差除以 $\sqrt m$，`forward` 把最终归一化的输出乘以 $d_0/d$。`make_optimizer` 按 $m$ 对隐藏矩阵分组，学习率乘数 `lr_mult` 取 $1/m$，衰减取 $\lambda m$。最后，`train_step` 把每个参数组的学习率设为调度给出的学习率乘以该组的 `lr_mult`。这一处改动最容易漏掉：核心代码的 `train_step` 在每一步给每个参数组同样的学习率，这会悄无声息地让每个隐藏矩阵回到 $\eta$，使其更新像在标准参数化（standard parametrisation）下那样随宽度增长；`mup` 的 README 正是针对手写的学习率调度器警告过这一点。不设 `mup_base_width` 时，每个乘数都是 1，模型和优化器就是核心代码中的那些。

μP 的实现要像手写的梯度那样加以检验。在 Yang 等的**坐标检查**（coordinate check）中，几种宽度的模型各训练几步，然后测量它们的激活值移动了多远。在标准参数化（SP）下，这个变化随宽度增长；在 μP 下，它保持平稳。logits 在初始化时是个例外：在 μP 下，更宽的模型中 logits 起始时更小，按 $1/\sqrt d$ 缩小；头宽度增长时，注意力分数也是如此。`mup` 的 README 称之为暂时现象；Yang 等让输出层和查询矩阵从零开始来消除它，而绑定的嵌入使输出层无法这样做。动手计算在扫描之前先做这项检查。

::: example 从宽度 256 到 768
124M 模型的扫描在宽度 256 下进行：同样的 12 个块，4 个宽度为 64 的头，SwiGLU 宽度为 $32\lceil8\times256/3/32\rceil=704$，22,518,016 个参数，每词元 172,818,432 FLOPs，完整模型的 854,654,976 是它的 4.95 倍。迁移到宽度 768 时，查询、键、值、注意力的输出以及 MLP 的 $w_1$ 和 $w_3$ 的扇入是基准宽度下的三倍，$m=3$，而 $w_2$ 的 $m=2{,}048/704=32/11\approx2.91$。这些矩阵的初始标准差为 $0.02/\sqrt3\approx0.0115$，写入残差流的投影为 $0.02/\sqrt{24}/\sqrt m$，$w_o$ 为 0.00236，$w_2$ 为 0.00239。它们以 $\eta/3$ 学习，$w_2$ 以 $11\eta/32\approx0.344\eta$ 学习，AdamW 衰减分别为 0.3 和 0.291，使学习率乘以衰减保持为 $0.1\eta$。logits 乘以 $256/768=1/3$。嵌入、增益、裁剪阈值和 Adam 的两个 β 保持扫描时的值。扫描 5 个学习率，每个运行 5,000 步、每步 524,288 个词元，共用 131 亿个词元训练代理模型，计 $2.27\times10^{18}$ FLOPs，是 124M 运行 $8.55\times10^{18}$ 的 26.5%。这么便宜的模型其实也可以直接在完整宽度下扫描，计算量相当于 1.31 次运行。μP 在更大的模型上才显出价值：对 1B 计划，宽度 512 的代理模型每词元的花费是模型的 1/9.5（练习 4.1），同样的扫描在每步 1,048,576 个词元时只花运行的 1.4%。
```check
p_ = 32*ceiling(Rational(8*256, 3)/32)
same(p_, 704)
blkp_ = 4*256**2 + 3*256*p_
same(12*(blkp_ + 2*256) + 50304*256 + 256, 22518016)
fp_ = 6*(12*blkp_ + 50304*256) + 12*12*256*1024
same(fp_, 172818432)
f4_ = 6*(L4_*(4*d4_**2 + 3*d4_*ff4_) + V4_*d4_) + 12*L4_*d4_*1024
same(f4_, 854654976)
rounds(Rational(f4_, fp_), "4.95")
same(Rational(768, 256), 3)
same(Rational(2048, 704), Rational(32, 11))
rounds(Rational(32, 11), "2.91")
rounds(Rational(2, 100)/sqrt(3), "0.0115")
rounds(Rational(2, 100)/sqrt(24)/sqrt(3), "0.00236")
rounds(Rational(2, 100)/sqrt(24)/sqrt(Rational(32, 11)), "0.00239")
rounds(Rational(11, 32), "0.344")
rounds(Rational(1, 10)*Rational(32, 11), "0.291")
same(Rational(1, 3)*Rational(3, 10), Rational(1, 10))
same(Rational(11, 32)*Rational(1, 10)*Rational(32, 11), Rational(1, 10))
same(Rational(256, 768), Rational(1, 3))
tok_s_ = 5*5000*524288
rounds(Float(tok_s_)/10**9, "13.1")
rounds(Float(tok_s_*fp_)/10**18, "2.27")
C4_ = 19073*524288*f4_
rounds(Float(C4_)/10**18, "8.55")
rounds(Rational(tok_s_*fp_, C4_)*100, "26.5")
rounds(Rational(5*5000, 19073), "1.31")
fpb_ = 6*(22*(2*512**2 + 2*512*64 + 3*512*1408) + 50304*512) + 12*22*512*2048
rounds(Rational(7538737152, fpb_), "9.5")
rounds(Rational(5*5000*2**20*fpb_, 191000*2**20*7538737152)*100, "1.4")
```
:::

## 运行与需要盯着的数字 {#run}

核心代码的学习率调度是**预热-稳定-衰减**（WSD）调度，即 `core.py` 中的 `wsd`，它给出 $S$ 步中第 $t$ 步的峰值学习率乘数：
$$
s(t)=\begin{cases}(t+1)/t_{\rm w}, & t<t_{\rm w},\\ 1, & t<t_{\rm d},\\ (S-t)/(S-t_{\rm d}), & t\ge t_{\rm d},\end{cases}
$$
衰减从 $t_{\rm d}=S-\mathrm{round}(0.2S)$ 开始，线性降到零。[基础模型与预训练，模块 11](../llm/module_11_ZH.html#schedules) 解释了为什么预热能保护最初的几步，为什么衰减能降低最终损失（梯度噪声让权重在极小值上方抖动，抖动幅度随学习率增大），以及为什么 WSD 可以从稳定阶段的任何一个检查点分出一次衰减，使一次运行就能给出几种长度的模型。Hägele 等（2024）在包括 1.24 亿参数模型在内的多种模型上发现：恒定学习率之后在最后 20% 的步数上线性衰减，效果与调好的余弦调度相当；衰减长度超过约 20% 之后收益甚微；而形状为 $1-\sqrt{u}$ 的衰减（$u$ 为衰减已完成的比例）胜过线性衰减（练习 4.2）。预热方面，124M 运行采用 GPT-3 的做法：最初的 3.75 亿个词元（Brown 等，2020）。

有两道防线防止某一步造成破坏（[基础模型与预训练，模块 12](../llm/module_12_ZH.html#spikes)）。核心代码的 `clip_gradients` 在梯度范数超过阈值时缩放整个梯度，阈值像 GPT-3 和 PaLM 一样取 1.0，并返回裁剪之前测得的范数，这才是应该记录的数字。z-loss 给每个词元加上 $\lambda(\log Z)^2$，其中 $Z$ 是 softmax 的归一化因子，这把 $\log Z$ 拉向 0；PaLM 使用 $\lambda=10^{-4}$，“以促使 softmax 归一化因子 log(Z) 接近 0，我们发现这能提高训练的稳定性”（Chowdhery 等，2022）。核心代码的 `lm_loss` 另外单独返回交叉熵供记录，所以记录的损失仍可与不用 z-loss 的运行相比较。

每一步都产出三个数字，核心代码会记录它们。**训练损失**是一个 batch 的交叉熵，每一步都有噪声；留出（held-out）损失每隔几百步在固定的窗口上计算一次，它才是评判一次运行的依据。裁剪之前的**梯度范数**决定了裁剪起作用的频率；缓慢的漂移很常见，在长时间的运行中，范数在接近结束时上升得最快，Defazio（2025）把这归因于权重衰减、归一化层和学习率调度之间的相互作用；而几步之内的跳变则与损失尖峰相伴。**更新/权重比**（update/weight ratio）
$$
r=\frac{\|\theta_{t+1}-\theta_t\|}{\|\theta_t\|},
$$
对所有矩阵（包括嵌入）计算，它衡量一步改写了多大比例的权重。Adam 的步长由学习率决定，而不是由梯度决定，所以 $r$ 跟随学习率调度：它在预热时上升，在稳定阶段缓慢下降，在衰减阶段随学习率下降。如果这个比值在稳定阶段攀升，就说明步长相对于权重在增大，原因是权重在缩小，或者 Adam 的步长在变长，这两种情况都值得弄清楚。

::: example 124M 运行的学习率调度
GPT-3 用于预热的 3.75 亿个词元，相当于 715 步、每步 524,288 个词元。在运行的 19,073 步中，`wsd` 把峰值保持到第 $19{,}073-\mathrm{round}(0.2\times19{,}073)=15{,}258$ 步，然后在最后 3,815 步中衰减，到最后一步降为 $\eta/3{,}815$。一个 10,000 步的模型可以从同一次运行中分出来：把第 8,000 步的检查点衰减 2,000 步，花费是单独运行一次的五分之一。以 1.0 为阈值的裁剪把范数为 1.6 的梯度乘以 0.625，而范数为 0.84 的梯度保持不变。在动手计算的运行中，平均 $\log Z$ 最终为 7.89，此时 PaLM 的 z-loss 每个词元约增加 $10^{-4}\times7.89^2\approx0.0062$ 奈特，是留出损失 4.567 奈特的 0.14%，它对 $\log Z$ 的拉力，即梯度，为 $2\times10^{-4}\times7.89\approx0.0016$。
```check
rounds(Rational(375*10**6, 524288), "715")
same(round(Rational(2, 10)*19073), 3815)
same(19073 - 3815, 15258)
same(Rational(19073 - 19072, 19073 - 15258), Rational(1, 3815))
same(Rational(2000, 10000), Rational(1, 5))
same(1/Rational(16, 10), Rational(625, 1000))
holds(Rational(84, 100) < 1)
rounds(Rational(1, 10**4)*Rational(789, 100)**2, "0.0062")
rounds(Rational(1, 10**4)*Rational(789, 100)**2/Rational(4567, 1000)*100, "0.14")
rounds(2*Rational(1, 10**4)*Rational(789, 100), "0.0016")
rounds(Rational(9999745024)/(8*Rational(4, 10)*989*10**12/854654976)/60, "45")
same(8*64, 512)
same(19073*524288, 9999745024)
```
:::

在 GPU 上，这次运行用的是同样的代码，配上本系列的 124M 配置。模块 9 已为它做了计划：在一个八块 H100 的节点上运行 19,073 步，每步 512 个序列，每块 GPU 64 个序列，不做累积，假定 MFU 为 40%，训练约需 45 分钟。模块 9 写出了 1B 运行的配置，但把学习率留空为 `PEAK_LR`，由本课这样的扫描来提供；124M 运行的配置同样把它留空。在 GPU 上，它需要一个在 GPU 上做自动混合精度（autocast）的训练步，因为 `train_step` 的 `torch.autocast("cpu")` 会让 CUDA 张量保持 float32，而且这个训练步要保留本课对学习率的改动：也就是模块 3 的 `fast_step`，并像现在的 `train_step` 那样设置学习率。

```python norun
# The series' 124M model in this lesson's classes, on one node of eight GPUs (Module 9's plan):
#   torchrun --standalone --nproc_per_node=8 <training script>
model = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12,   # d_ff = 2,048
                  mup_base_width=256)                    # 123,587,328 parameters; rates tuned at width 256
proxy = replace(model, width=256, heads=4, kv_heads=4)   # the sweep's model: 4 heads of 64, d_ff 704, 22,518,016 parameters
run = TrainConfig(steps=19_073,                          # 9,999,745,024 tokens
                  batch_size=512, accum=1,               # sequences per step over all ranks: 64 per GPU x 8
                  lr=PEAK_LR,                            # the sweep's best at width 256; muP gives each hidden matrix PEAK_LR / m
                  schedule="wsd", warmup=715, decay_frac=0.2,   # GPT-3's 375 million tokens of warmup
                  weight_decay=0.1, beta1=0.9, beta2=0.95,      # GPT-3's AdamW settings
                  clip=1.0, z_loss=1e-4, bf16=True)             # GPT-3's and PaLM's guards; bf16 autocast (Module 3)
sweep = replace(run, steps=5_000)                        # one proxy run per rate, 2^-10 to 2^-6, at the same batch
# log loss, gradient norm and update/weight ratio every 10 steps; held-out loss every 250 (Module 9)
# before the sweep: a coordinate check of the proxy and the model, as in the compute block
# the step on GPUs: Module 3's fast_step, with group["lr"] = learning_rate(step, tc) * group.get("lr_mult", 1.0)
```

::: compute 两种宽度下的扫描，以及一次运行
本项目在模块 3 结束时的数据、模型和训练代码，带有 `fused` 选项和 `Recompute` 包装器，并在标有“Module 4”的四处加入了 μP；多进程用的辅助函数没有收入。不设 `mup_base_width` 时，它的计算与核心代码相同；训练日志把损失打印到小数点后 2 位，以便在其他 CPU 上也能复现。数据使用 1,024 的词表，而不是本项目的 8,192：在这些宽度下，8,192 个词元的输出层会占去大部分权重和大部分时间，而用 1,024 时，宽度 128 的模型的块占其权重的 75%，就像 124M 模型的块占其权重的 69% 一样。这些模型有 2 个块，头宽度为 16。首先是坐标检查，在宽度 32 到 256 下，分别用 SP 和基准宽度为 32 的 μP：以 $2^{-10}$ 的学习率做 5 步 Adam，不裁剪，在 8 个留出窗口上测量残差流（最后一个块的输出）和 logits 的 RMS 变化。然后是扫描：在 $2^{-12}$ 到 $2^{-6}$ 的学习率下各训练 40 步，每步 8 × 64 个词元，测量留出的每字节比特数（bits per byte），对象是宽度 32 的模型，以及两种参数化下宽度 128 的模型。最后是宽度 32 的模型，即扫描所调的那个模型，以 $2^{-8}$ 训练 640 步，每步 16 × 64 个词元，采用 WSD、阈值为 1 的裁剪和 $10^{-4}$ 的 z-loss，每 64 步记录一次日志；在衰减开始的第 512 步，它的检查点被载入一个新构建的模型，后者不做衰减，跑完最后 128 步。
```python
import atexit
import contextlib
import gzip
import io
import json
import math
import os
import shutil
import tempfile
import time
import zlib
from dataclasses import dataclass, replace

import numpy as np
import torch
import torch.distributed as dist
import torch.nn as nn
import torch.nn.functional as F
import torch.utils.checkpoint

torch.set_num_threads(1)   # float results can depend on the thread count; one thread reproduces anywhere

# ---------------------------------------------------------------------------------------------- data

EOT = "<|endoftext|>"   # the end-of-text token, appended to every document


def read_documents(path="fineweb-edu-sample.jsonl.gz"):
    """The documents of a JSON-lines file, each a dict with id, url, score and text."""
    with gzip.open(path, "rt", encoding="utf-8") as f:
        return [json.loads(line) for line in f]


def split_documents(docs, val_share=0.05):
    """Split by whole documents, by a hash of each id: stable whatever the order or size of the corpus."""
    is_val = [zlib.crc32(d["id"].encode()) / 2**32 < val_share for d in docs]
    return [d for d, v in zip(docs, is_val) if not v], [d for d, v in zip(docs, is_val) if v]


def train_tokenizer(texts, vocab_size=8192):
    """A byte-level BPE tokenizer (GPT-2's pre-tokenizer and byte alphabet) with an end-of-text token.
    Needs tokenizers 0.23: version 1.0 has no trainer."""
    from tokenizers import Tokenizer, decoders, models, pre_tokenizers, trainers
    tok = Tokenizer(models.BPE())
    tok.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
    tok.decoder = decoders.ByteLevel()
    trainer = trainers.BpeTrainer(vocab_size=vocab_size, special_tokens=[EOT], show_progress=False,
                                  initial_alphabet=pre_tokenizers.ByteLevel.alphabet())
    tok.train_from_iterator(texts, trainer)
    return tok


def token_bytes(tok):
    """How many bytes of text each token stands for (0 for end-of-text), to turn nats into bits per byte.
    The byte-level alphabet spells every byte with one character, so a token's length is its bytes."""
    n = np.zeros(tok.get_vocab_size(), dtype=np.int64)
    for token, i in tok.get_vocab().items():
        n[i] = len(token)
    n[tok.token_to_id(EOT)] = 0
    return n


def encode_to_file(tok, texts, path):
    """Encode documents, each followed by end-of-text, into a uint16 file; return it memory-mapped.
    "<|endoftext|>" inside a document is encoded as text, so only the appended id marks a document's end."""
    assert tok.get_vocab_size() <= 2**16, "uint16 holds token ids below 65,536"
    eot = tok.token_to_id(EOT)
    tok.encode_special_tokens = True    # despite its name: special tokens' text is encoded as ordinary text
    pieces = [np.array(e.ids + [eot], dtype=np.uint16) for e in tok.encode_batch(texts)]
    tok.encode_special_tokens = False
    out = np.memmap(path, dtype=np.uint16, mode="w+", shape=(sum(len(p) for p in pieces),))
    start = 0
    for p in pieces:
        out[start:start + len(p)] = p
        start += len(p)
    out.flush()
    return np.memmap(path, dtype=np.uint16, mode="r")


@dataclass
class Data:
    tokenizer: object
    train: np.ndarray        # uint16 token ids, memory-mapped
    val: np.ndarray
    token_bytes: np.ndarray  # bytes per token id
    val_bytes: int           # UTF-8 bytes of the validation documents


def prepare_data(path="fineweb-edu-sample.jsonl.gz", vocab_size=8192, val_share=0.05, out_dir=None):
    """Split the corpus by document, train the tokenizer on the training split, write both splits. The files
    go to a fresh temporary folder, removed at exit, unless out_dir is given: runs side by side never share."""
    train_docs, val_docs = split_documents(read_documents(path), val_share)
    tok = train_tokenizer([d["text"] for d in train_docs], vocab_size)
    if out_dir is None:
        out_dir = tempfile.mkdtemp(prefix="pretrain-")
        atexit.register(shutil.rmtree, out_dir, ignore_errors=True)
    train = encode_to_file(tok, [d["text"] for d in train_docs], os.path.join(out_dir, "train.bin"))
    val = encode_to_file(tok, [d["text"] for d in val_docs], os.path.join(out_dir, "val.bin"))
    val_bytes = sum(len(d["text"].encode("utf-8")) for d in val_docs)
    return Data(tok, train, val, token_bytes(tok), val_bytes)


class Loader:
    """Random windows of context + 1 tokens (they may cross document boundaries), drawn by the loader's own
    generator. Every rank draws the starts of the whole global batch and keeps its own slice, so ranks need
    no coordination and together see exactly the batch one process would. The generator's state is the
    loader's position: restored, a resumed run sees exactly the batches it would have."""

    def __init__(self, tokens, batch_size, context, seed=0, rank=0, world_size=1):
        assert batch_size % world_size == 0, "the global batch must split evenly over the ranks"
        self.tokens, self.batch_size, self.context = tokens, batch_size, context
        self.rank, self.world_size = rank, world_size
        self.rng = np.random.default_rng(seed)

    def next_batch(self):
        starts = self.rng.integers(0, len(self.tokens) - self.context, self.batch_size)
        local = self.batch_size // self.world_size
        starts = starts[self.rank * local:(self.rank + 1) * local]
        windows = np.stack([self.tokens[s:s + self.context + 1] for s in starts]).astype(np.int64)
        windows = torch.from_numpy(windows)
        return windows[:, :-1], windows[:, 1:]   # inputs, and targets shifted by one

    def state_dict(self):
        return {"rng": self.rng.bit_generator.state}

    def load_state_dict(self, state):
        self.rng.bit_generator.state = state["rng"]


# --------------------------------------------------------------------------------------------- model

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
    mup_base_width: int = 0     # Module 4. muP: the width the learning rate was tuned at; 0: standard (no muP)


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


def base_shapes(cfg):
    """Module 4. The parameter shapes of the same model at the muP base width, as mup's base model gives
    them: the heads scale with the width at a fixed head width, so attention's 1/sqrt(head width) needs no
    change. Built on the meta device, which stores nothing and draws no random numbers."""
    b, head_dim = cfg.mup_base_width, cfg.width // cfg.heads
    assert b % head_dim == 0 and (b // head_dim) * cfg.kv_heads % cfg.heads == 0, "base heads must be whole"
    base = replace(cfg, width=b, heads=b // head_dim, kv_heads=b // head_dim * cfg.kv_heads // cfg.heads,
                   hidden=cfg.hidden * b // cfg.width, mup_base_width=0)
    with torch.device("meta"):
        return {name: p.shape for name, p in GPT(base).named_parameters()}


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
        # Module 4. muP: each hidden matrix's width multiplier m (its fan-in over its fan-in at the base
        # width) and the output multiplier base/width; all 1 without muP, which leaves the model as it was
        base = base_shapes(cfg) if cfg.mup_base_width else {}
        self.width_mult = {name: p.shape[1] / base[name][1] if base else 1.0
                           for name, p in self.named_parameters() if name.startswith("blocks.") and p.dim() == 2}
        self.out_mult = cfg.mup_base_width / cfg.width if cfg.mup_base_width else 1.0
        self.init_weights()

    def init_weights(self):
        """Normal(0, 0.02) matrices and embeddings; the two projections per block that write into the
        residual stream get 0.02 / sqrt(2L), so the stream's variance does not grow with depth (GPT-2).
        Biases start at 0 and norm gains at 1. Under muP a hidden matrix's spread is divided by sqrt(m),
        so its variance goes as 1/fan-in, as mup.init.normal_ does. Seed torch before building a model."""
        for name, p in self.named_parameters():
            if name.endswith("bias"):
                nn.init.zeros_(p)
            elif p.dim() == 1:
                nn.init.ones_(p)
            elif name.endswith(("attn.wo.weight", "mlp.w2.weight")):
                nn.init.normal_(p, 0.0, 0.02 / math.sqrt(2 * self.cfg.layers) / math.sqrt(self.width_mult[name]))
            else:
                nn.init.normal_(p, 0.0, 0.02 / math.sqrt(self.width_mult.get(name, 1.0)))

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
        x = self.norm(x)
        if self.out_mult != 1.0:   # Module 4. muP: the logits shrink as base/width (mup's MuSharedReadout)
            x = x * self.out_mult
        return self.head(x)   # logits


def lm_loss(logits, targets, z_loss=0.0):
    """Mean next-token cross-entropy in nats, computed in float32, plus z_loss x mean(log Z^2) (PaLM),
    which keeps the softmax's log-normaliser near 0. Returns (loss to minimise, cross-entropy)."""
    logits = logits.float()
    ce = F.cross_entropy(logits.flatten(0, 1), targets.flatten())
    if not z_loss:
        return ce, ce
    return ce + z_loss * torch.logsumexp(logits, dim=-1).pow(2).mean(), ce


class Recompute(nn.Module):
    """New in Module 3: activation checkpointing for any part of a model. The wrapped module keeps only
    its inputs for the backward pass and runs again inside it."""

    def __init__(self, inner):
        super().__init__()
        self.inner = inner

    def forward(self, *args):
        return torch.utils.checkpoint.checkpoint(self.inner, *args, use_reentrant=False)


@torch.no_grad()
def generate(model, idx, n_new, temperature=1.0, top_k=None, seed=0):
    """Append n_new tokens to idx (batch, length), each drawn from the model's distribution at the last
    position, with the logits divided by the temperature and, if top_k is set, only the top_k likeliest."""
    gen = torch.Generator().manual_seed(seed)
    was_training = model.training
    model.eval()
    for _ in range(n_new):
        logits = model(idx[:, -model.cfg.context:])[:, -1].float() / temperature
        if top_k:
            logits = logits.masked_fill(logits < torch.topk(logits, top_k).values[:, -1:], float("-inf"))
        idx = torch.cat([idx, torch.multinomial(torch.softmax(logits, dim=-1), 1, generator=gen)], dim=1)
    model.train(was_training)
    return idx


# ------------------------------------------------------------------------------------------ training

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
    fused: bool = False         # new in Module 3: AdamW's whole update in one fused kernel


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
    With tied embeddings the shared matrix counts as an embedding. Module 4: under muP a hidden matrix
    with width multiplier m learns at lr / m and is decayed at weight_decay x m, which keeps PyTorch's
    decay per step, lr x weight_decay, as it was (mup's MuAdamW). Each group's lr_mult is the factor
    train_step applies to the schedule's learning rate."""
    groups = {"no_decay": {"params": [], "weight_decay": 0.0, "lr_mult": 1.0}}
    for name, p in model.named_parameters():
        if p.dim() == 2 and "emb" not in name:
            m = model.width_mult.get(name, 1.0)
            group = groups.setdefault(m, {"params": [], "weight_decay": tc.weight_decay * m, "lr_mult": 1 / m})
        else:
            group = groups["no_decay"]
        group["params"].append(p)
    return torch.optim.AdamW(list(groups.values()), lr=tc.lr, betas=(tc.beta1, tc.beta2), eps=1e-8,
                             fused=tc.fused or None)   # None: PyTorch's default, the for-loop on a CPU


def global_value(x):
    """A Python float from a tensor, a DTensor (gathered from its shards) or a number."""
    if hasattr(x, "full_tensor"):
        x = x.full_tensor()
    return float(x)


def clip_gradients(params, max_norm):
    """Scale all gradients down together if their global norm exceeds max_norm (0: never); return the norm
    before clipping. Unlike nn.utils.clip_grad_norm_, works with a mix of DTensors and plain tensors."""
    grads = [p.grad for p in params if p.grad is not None]
    norm = math.sqrt(sum(global_value(g.pow(2).sum()) for g in grads))
    if 0 < max_norm < norm:
        for g in grads:
            g.mul_(max_norm / (norm + 1e-6))
    return norm


def train_step(model, opt, loader, tc, step, measure=True):
    """One optimiser step: set the learning rate, accumulate gradients over tc.accum micro-batches, clip,
    update. Returns the step's statistics: mean cross-entropy, gradient norm before clipping, and the
    update-to-weight ratio of the matrices (|change| / |weights|), if measure is true."""
    lr = learning_rate(step, tc)
    for group in opt.param_groups:
        group["lr"] = lr * group.get("lr_mult", 1.0)   # Module 4: relative to each group, or muP is undone
    loss = 0.0
    for i in range(tc.accum):
        x, y = loader.next_batch()
        last = i == tc.accum - 1
        # DDP all-reduces gradients in every backward pass; skip it but for the last micro-batch
        sync = contextlib.nullcontext() if last or not hasattr(model, "no_sync") else model.no_sync()
        with sync:
            with torch.autocast("cpu", dtype=torch.bfloat16, enabled=tc.bf16):
                logits = model(x)
            total, ce = lm_loss(logits, y, tc.z_loss)
            (total / tc.accum).backward()
        loss += ce.item() / tc.accum
    if dist.is_initialized():   # report the loss over all ranks' data
        t = torch.tensor(loss, dtype=torch.float64)
        dist.all_reduce(t)
        loss = t.item() / dist.get_world_size()
    grad_norm = clip_gradients(model.parameters(), tc.clip)
    matrices = [p for p in model.parameters() if p.dim() == 2]
    before = [p.detach().clone() for p in matrices] if measure else []
    opt.step()
    opt.zero_grad(set_to_none=True)
    stats = {"step": step + 1, "lr": lr, "loss": loss, "grad_norm": grad_norm}
    if measure:
        change = sum(global_value((p.detach() - b).pow(2).sum()) for p, b in zip(matrices, before))
        weight = sum(global_value(b.pow(2).sum()) for b in before)
        stats["update_ratio"] = math.sqrt(change / weight)
    return stats


def train(model, opt, loader, tc, start=0, stop=None, log_every=50, print_log=False):
    """Steps start to stop (default tc.steps) of a run. Returns one statistics dict per step, with the
    seconds since start; the update ratio is measured on logging steps only. Printed lines hold only
    reproducible numbers; timings vary from run to run and machine to machine."""
    history, t0 = [], time.perf_counter()
    for step in range(start, tc.steps if stop is None else stop):
        logging = (step + 1) % log_every == 0
        stats = train_step(model, opt, loader, tc, step, measure=logging)
        stats["seconds"] = time.perf_counter() - t0
        history.append(stats)
        if logging and print_log:   # Module 4: the training loss to 2 decimals, which reproduces on other CPUs
            print(f"step {stats['step']:4d}  loss {stats['loss']:.2f}  grad norm {stats['grad_norm']:.2f}  "
                  f"update/weight {stats['update_ratio']:.1e}  lr {stats['lr']:.1e}")
    return history


@torch.no_grad()
def evaluate(model, tokens, token_bytes, context, batch_size=16, max_windows=64):
    """Held-out loss over consecutive windows from the start of a split, the same every time: mean nats
    per token, and bits per byte (total bits over the bytes of text the targets stand for), which
    does not depend on the tokenizer. max_windows=None scores the whole split."""
    n = (len(tokens) - 1) // context
    n = n if max_windows is None else min(n, max_windows)
    was_training = model.training
    model.eval()
    nats, nbytes = 0.0, 0
    for first in range(0, n, batch_size):
        rows = range(first, min(n, first + batch_size))
        w = np.stack([tokens[r * context:r * context + context + 1] for r in rows]).astype(np.int64)
        x, y = torch.from_numpy(w[:, :-1]), torch.from_numpy(w[:, 1:])
        logits = model(x).float()
        nats += F.cross_entropy(logits.flatten(0, 1), y.flatten(), reduction="sum").item()
        nbytes += int(token_bytes[w[:, 1:]].sum())
    model.train(was_training)
    return {"loss": nats / (n * context), "bpb": nats / math.log(2) / nbytes, "tokens": n * context, "bytes": nbytes}


def save_checkpoint(path, model, opt, loader, step):
    """Everything a resumed run needs to continue exactly: weights, optimiser moments, the step (which
    fixes the learning rate), the loader's position and torch's random state."""
    torch.save({"model": model.state_dict(), "optimizer": opt.state_dict(), "loader": loader.state_dict(),
                "step": step, "torch_rng": torch.get_rng_state()}, path)


def load_checkpoint(path, model, opt, loader):
    """Restore a checkpoint into a freshly built model, optimiser and loader; return the step to resume at."""
    ck = torch.load(path, weights_only=True)
    model.load_state_dict(ck["model"])
    opt.load_state_dict(ck["optimizer"])
    loader.load_state_dict(ck["loader"])
    torch.set_rng_state(ck["torch_rng"])
    return ck["step"]


# ------------------------------------------------------------------------------- this lesson's runs

data = prepare_data(vocab_size=1024)   # a small vocabulary, so that the blocks hold most of the weights
V, T, BASE = 1024, 64, 32


def toy(width, mup):
    """Two blocks with heads 16 wide; under muP the base width is 32, where muP and standard agree."""
    return GPTConfig(vocab=V, context=T, width=width, layers=2, heads=width // 16, kv_heads=width // 16,
                     mup_base_width=BASE if mup else 0)


# 1. Coordinate check: how far 5 Adam steps at lr 2^-10 move the residual stream and the logits
probe = Loader(data.val, 8, T, seed=7).next_batch()[0]
widths, after5 = (32, 64, 128, 256), {}
print(f"coordinate check: RMS change after 5 steps at lr 2^-10, widths {widths}")
for mup in (False, True):
    moved = {"stream": [], "logits": []}
    for width in widths:
        torch.manual_seed(0)
        model = GPT(toy(width, mup))
        seen = {}
        model.norm.register_forward_hook(lambda module, args, out: seen.update(stream=args[0]))
        with torch.no_grad():
            z0, s0 = model(probe), seen["stream"]   # the stream: the last block's output, before the final norm
        tc = TrainConfig(steps=5, batch_size=4, lr=2.0**-10, schedule="constant", clip=0.0)
        train(model, make_optimizer(model, tc), Loader(data.train, 4, T, seed=1), tc, log_every=1000)
        with torch.no_grad():
            z1, s1 = model(probe), seen["stream"]
        after5[mup, width] = z1
        moved["stream"].append((s1 - s0).pow(2).mean().sqrt().item())
        moved["logits"].append((z1 - z0).pow(2).mean().sqrt().item())
    for key, values in moved.items():
        print(f"  {'muP' if mup else 'SP '} {key:6s} " + "  ".join(f"{v:.1e}" for v in values))
print("  at the base width muP is the standard model, bit for bit:", torch.equal(after5[False, 32], after5[True, 32]))

# 2. Learning-rate sweep, 40 steps of 8 x 64 tokens: width 32, and width 128 standard and muP
counts = np.bincount(data.train, minlength=V) + 0.5   # for reference: a model of token frequencies alone
unigram = -np.log(counts / counts.sum())[data.val[1:]].sum() / math.log(2) / data.token_bytes[data.val[1:]].sum()
exps = (-12, -10, -8, -6)
print(f"held-out bits per byte after 40 steps at learning rates 2^{exps} (token frequencies alone: {unigram:.3f})")
for width, mup in ((32, False), (128, False), (128, True)):
    row = []
    for e in exps:
        torch.manual_seed(0)
        model = GPT(toy(width, mup))
        tc = TrainConfig(steps=40, batch_size=8, lr=2.0**e, warmup=4)
        train(model, make_optimizer(model, tc), Loader(data.train, 8, T, seed=1), tc, log_every=1000)
        row.append(evaluate(model, data.val, data.token_bytes, T, max_windows=128)["bpb"])
    turn = min(e for e, b in zip(exps, row) if b < min(row) + 0.05)   # the smallest rate near the row's best
    print(f"  width {width:3d} {'muP' if mup else 'SP '}: " + "  ".join(f"{b:.3f}" for b in row)
          + f"   within 0.05 of its best from 2^{turn}")

# 3. The width-32 model at 2^-8 for 640 steps: warmup-stable-decay, clipping at 1, z-loss 1e-4, and a branch
cfg = toy(32, False)
tc = TrainConfig(steps=640, batch_size=16, lr=2.0**-8, warmup=64, decay_frac=0.2, clip=1.0, z_loss=1e-4)
torch.manual_seed(0)
model = GPT(cfg)
opt, loader = make_optimizer(model, tc), Loader(data.train, 16, T, seed=1)
log_z = lambda m: torch.logsumexp(m(probe).float(), dim=-1).mean().item()   # the softmax's log-normaliser
start, start_z = evaluate(model, data.val, data.token_bytes, T, max_windows=128), log_z(model)
print(f"width 32: {model.num_params():,} parameters; 640 steps of 16 x {T} tokens, decay from step 512")
history = train(model, opt, loader, tc, stop=512, log_every=64, print_log=True)
branch = io.BytesIO()
save_checkpoint(branch, model, opt, loader, 512)   # the end of the stable phase: a decay can branch from here
stable = evaluate(model, data.val, data.token_bytes, T, max_windows=128)
history += train(model, opt, loader, tc, start=512, log_every=64, print_log=True)
decayed = evaluate(model, data.val, data.token_bytes, T, max_windows=128)
torch.manual_seed(1)   # other initial weights and another loader seed: the checkpoint must replace them
flat = GPT(cfg)
flat_opt, flat_loader = make_optimizer(flat, tc), Loader(data.train, 16, T, seed=2)
branch.seek(0)
step = load_checkpoint(branch, flat, flat_opt, flat_loader)
train(flat, flat_opt, flat_loader, replace(tc, schedule="constant"), start=step)   # the same steps, no decay
held = evaluate(flat, data.val, data.token_bytes, T, max_windows=128)
clipped = sum(h["grad_norm"] > tc.clip for h in history)
print(f"steps clipped: {clipped} of {len(history)}; mean log Z on 8 held-out windows: {start_z:.2f} -> {log_z(model):.2f}")
for label, r in (("before training", start), ("step 512, end of the stable phase", stable),
                 ("step 640, after the decay", decayed), ("step 640 without the decay", held)):
    print(f"held-out, {label:34s} {r['loss']:.3f} nats/token, {r['bpb']:.3f} bits/byte")
for i, text in enumerate(["The water cycle", "In 1905,", "Students should"]):
    ids = torch.tensor([data.tokenizer.encode(text).ids])
    print(repr(data.tokenizer.decode(generate(model, ids, 40, temperature=0.8, top_k=50, seed=i)[0].tolist())))
```
```output
coordinate check: RMS change after 5 steps at lr 2^-10, widths (32, 64, 128, 256)
  SP  stream 3.4e-03  7.2e-03  3.9e-02  2.0e-01
  SP  logits 2.4e-02  6.6e-02  2.9e-01  6.7e-01
  muP stream 3.4e-03  3.1e-03  3.0e-03  3.1e-03
  muP logits 2.4e-02  1.9e-02  1.5e-02  1.4e-02
  at the base width muP is the standard model, bit for bit: True
held-out bits per byte after 40 steps at learning rates 2^(-12, -10, -8, -6) (token frequencies alone: 3.509)
  width  32 SP : 3.909  3.695  3.463  3.465   within 0.05 of its best from 2^-8
  width 128 SP : 3.651  3.459  3.479  3.500   within 0.05 of its best from 2^-10
  width 128 muP: 3.894  3.678  3.462  3.469   within 0.05 of its best from 2^-8
width 32: 59,552 parameters; 640 steps of 16 x 64 tokens, decay from step 512
step   64  loss 6.07  grad norm 0.21  update/weight 2.2e-02  lr 3.9e-03
step  128  loss 5.72  grad norm 0.41  update/weight 1.6e-02  lr 3.9e-03
step  192  loss 5.21  grad norm 0.55  update/weight 9.5e-03  lr 3.9e-03
step  256  loss 5.12  grad norm 0.57  update/weight 7.7e-03  lr 3.9e-03
step  320  loss 4.94  grad norm 0.70  update/weight 6.7e-03  lr 3.9e-03
step  384  loss 4.74  grad norm 0.75  update/weight 6.2e-03  lr 3.9e-03
step  448  loss 4.86  grad norm 0.83  update/weight 6.3e-03  lr 3.9e-03
step  512  loss 4.59  grad norm 0.76  update/weight 5.5e-03  lr 3.9e-03
step  576  loss 4.57  grad norm 0.84  update/weight 2.9e-03  lr 2.0e-03
step  640  loss 4.45  grad norm 0.80  update/weight 5.1e-05  lr 3.1e-05
steps clipped: 3 of 640; mean log Z on 8 held-out windows: 6.94 -> 7.89
held-out, before training                    6.936 nats/token, 3.933 bits/byte
held-out, step 512, end of the stable phase  4.672 nats/token, 2.649 bits/byte
held-out, step 640, after the decay          4.567 nats/token, 2.590 bits/byte
held-out, step 640 without the decay         4.628 nats/token, 2.624 bits/byte
'The water cycle tases at the stressures and the cults the pafereggs or government, and the sarred a himently confer'
'In 1905, Curfining for Anber 13./1322566)\nEUSS, Courtin,\nBoky 30'
'Students should working on a proton mams that tources.\nTlhile service dilles\n“Dal, such a brusting, and'
```
:::

坐标检查的结果与理论一致。在 SP 下，宽度 256 时残差流移动的距离是宽度 32 时的 59 倍，而宽度只是 8 倍；logits 则是 28 倍。在 μP 下，残差流在每种宽度下都移动 $3.0\times10^{-3}$ 到 $3.4\times10^{-3}$。μP 下 logits 的变化从 $2.4\times10^{-2}$ 降到 $1.4\times10^{-2}$：其中一部分经过随机的初始输出权重，在 μP 下其贡献随宽度缩小，这就是上文所说的暂时现象。在宽度 32 时，两种参数化是同一个模型，逐位一致，这是理所应当的。

扫描展示了这个玩具实验能说明什么，以及它在哪里止步。在 μP 下，宽度 128 的曲线与宽度 32 的曲线重合，在每个学习率下都相差不到每字节 0.017 比特。在 SP 下，宽模型的学习表现就像它的学习率高了四倍或更多：在 $2^{-12}$ 时它已达到 3.651，超过了窄模型在 $2^{-10}$ 时的结果；它从 $2^{-10}$ 起就与自己的最佳值相差不到每字节 0.05 比特，而另外两个要到 $2^{-8}$。在最高的学习率下，它是三者中最差的，落后窄模型 0.035，这是基础模型与预训练，模块 11 在更宽的 SP 模型中看到的高学习率下性能下滑的最初迹象。所以在 SP 下，曲线按宽度比移动，而在 μP 下保持不动。用另外三个随机种子（分别用于权重和 batch）做的运行，保持了这些排序和三个转折点；变化的只是每个宽模型在最高学习率下与窄模型的差距，变动了零点零几，以及哪个学习率给出最低的损失，$2^{-8}$ 还是 $2^{-6}$，因为曲线在那里很平。这个玩具实验无法展示的是一个尖锐的最优点。在 $2^{-8}$ 和 $2^{-6}$ 下训练 40 步后，宽度 32 的模型与 μP 下宽度 128 的模型彼此相差不到每字节 0.007 比特，而 SP 下宽度 128 的模型最好为 3.459：全都处在一个平台上，仅略低于只凭词元频率得到的 3.509。这些模型学到了哪些词元常见，别的几乎什么也没学到。要找到最优点，需要足够长、能离开平台的运行，每个学习率都要几百步：在本机上，三条曲线要一个核心跑十分钟以上。这个玩具实验也没有达到 Yang 等提出的可靠迁移所需的最小规模（宽度 256、深度 4、batch 32、序列长度 128、5,000 步），也没有表明在迁移来的学习率下宽模型优于窄模型。这些是 GPU 上代理模型扫描的任务。

这次运行的日志读起来像一次健康的运行。训练损失从第 64 步的 6.07 降到第 512 步的 4.59，最后为 4.45；留出损失从训练前的每字节 3.933 比特降到稳定阶段结束时的 2.649，衰减之后为 2.590。模型仍在学习，衰减也依然有回报：以峰值学习率跑同样的 128 步只达到 2.624，所以衰减带来了每字节 0.034 比特的收益，换用其他随机种子的运行收益也差不多，基础模型与预训练，模块 11 把这一收益归因于梯度噪声。对这个模型来说，这次运行算是长的，每个参数 11 个词元；124M 运行将达到 81 个。更新/权重比的表现与学习率调度一致：预热之后为 $2.2\times10^{-2}$，到稳定阶段结束时缓慢降到 $5.5\times10^{-3}$，最后一步为 $5.1\times10^{-5}$，低了 108 倍，而学习率降低了 128 倍。梯度范数从 0.21 缓慢升到 0.84，在 640 步中有 3 步超过阈值，由裁剪做了缩放。z-loss 没有把 $\log Z$ 保持在零附近：它从 6.94（约为 $\ln1{,}024$，因为未经训练的模型的 logits 接近零）升到 7.89。它的拉力很弱，而它所防范的情况，即 logits 漂移到 16 位数值失去分辨率的范围，属于用 bf16 进行的长时间运行。这些样本就是 59,552 个参数和 655,360 个词元所能换来的：常见的词、看似合理的片段和标点，但毫无意义。

::: example 解读运行的数字
在 SP 下，残差流的变化从 $3.4\times10^{-3}$ 增长到 $2.0\times10^{-1}$，为原来的 59 倍，logits 的变化从 $2.4\times10^{-2}$ 增长到 $6.7\times10^{-1}$，为原来的 28 倍。在 μP 下，宽度 128 的曲线与宽度 32 的曲线分别相差 $-0.015$、$-0.017$、$-0.001$ 和 $+0.004$（每字节比特数）。在这次运行中，衰减阶段第 576 步的学习率为 $2^{-8}\times65/128\approx2.0\times10^{-3}$，第 640 步为 $2^{-8}/128\approx3.1\times10^{-5}$，与日志一致。这次运行用 $640\times16\times64=655{,}360$ 个词元训练，每个参数 11.0 个；宽度 128 的模型参数是它的 8.95 倍，要达到同样的比例，步数也需要同样多倍。
```check
rounds(Rational(20, 100)/Rational(34, 10000), "59")
rounds(Rational(67, 100)/Rational(24, 1000), "28")
same([Rational(3894 - 3909, 1000), Rational(3678 - 3695, 1000), Rational(3462 - 3463, 1000), Rational(3469 - 3465, 1000)], [Rational(-15, 1000), Rational(-17, 1000), Rational(-1, 1000), Rational(4, 1000)])
same(Rational(3500 - 3465, 1000), Rational(35, 1000))
holds(Rational(3651, 1000) < Rational(3695, 1000))
same(max(3463, 3465, 3462, 3469) - min(3463, 3465, 3462, 3469), 7)
holds(Rational(3459, 1000) < Rational(3509, 1000))
rounds(Rational(2*(4*128**2 + 3*128*352 + 2*128), 533120)*100, "75")
same(32*ceiling(Rational(8*128, 3)/32), 352)
rounds(Rational(84953088, 123587328)*100, "69")
rounds(Rational(9999745024, 123587328), "81")
same(Rational(2624 - 2590, 1000), Rational(34, 1000))
rounds(Rational(1, 2**8)*Rational(65, 128)*1000, "2.0")
rounds(Rational(1, 2**8)/128*10**5, "3.1")
rounds(Rational(55, 10**4)/Rational(51, 10**6), "108")
same(640*16*64, 655360)
rounds(Rational(655360, 59552), "11.0")
rounds(Rational(533120, 59552), "8.95")
rounds(log(1024), "6.93")
```
:::

## 本站相关内容 {#elsewhere}

[基础模型与预训练，模块 17](../llm/module_17_ZH.html#rebuilt) 用现代部件重建玩具解码器，并训练每个变体；[模块 11](../llm/module_11_ZH.html#mup) 推导 μP 对隐藏矩阵的规则，并在两种参数化下扫描一个 MLP，[它关于学习率调度的一节](../llm/module_11_ZH.html#schedules)解释预热、衰减和 WSD；[模块 12](../llm/module_12_ZH.html#spikes) 人为制造损失尖峰，并检验梯度裁剪和 z-loss。[AI 系列模块 8](../ai/module_08_ZH.html#s5) 在一个案例研究中用 μP 迁移学习率，为一个真实的计划设定[优化器配方](../ai/module_08_ZH.html#s6)和[稳定性措施](../ai/module_08_ZH.html#s7)，[它的实验 2](../ai/module_08_ZH.html#lab2) 在 TinyStories 上预训练一个小型 GPT。[AI 系列模块 6](../ai/module_06_ZH.html#s9) 逐个部件地组装现代解码器块，[AI 与大语言模型的数学基础，模块 6](../ai-maths/module_06_ZH.html#adam) 推导 Adam。在本系列中，模块 3 让训练步变快，模块 9 规划了这次运行，其学习率由本课的扫描提供，模块 10 在一次真实的运行中盯着这些数字，并引导它渡过一次损失尖峰，模块 12 运行 124M 配置。

## 练习 {#exercises}

:::: exercise 1B 计划的代理模型 {#ex-4-1} ★
模块 9 的 1B 模型有 $L=22$，$d=2{,}048$，32 个宽度为 64 的头和 4 个键值头，$d_{\rm ff}=5{,}632$，$V=50{,}304$，$T=2{,}048$。为什么它的 μP 扫描不能在宽度 256、头宽度 64 下进行？在宽度 512、8 个头、1 个键值头、$d_{\rm ff}=1{,}408$ 时，隐藏矩阵的宽度倍数、初始标准差（0.02，写入残差流的投影为 $0.02/\sqrt{2L}$）、学习率和 AdamW 衰减各是多少？logits 的乘数是多少？模型每词元的 FLOPs 为 7,538,737,152，代理模型的一个词元比它便宜多少？
::: solution
在宽度 256 下，代理模型只有 4 个宽度为 64 的头，若保持模型中每个键值头对应 8 个查询头的比例，就只剩半个键值头。宽度 512 有 8 个头和 1 个键值头，即多查询注意力。这时每个隐藏矩阵的扇入都是基准宽度下的四倍：查询、键、值、$w_1$ 和 $w_3$ 为 $2{,}048/512=4$，注意力的输出为 $(32\times64)/(8\times64)=4$，$w_2$ 为 $5{,}632/1{,}408=4$；所以处处 $m=4$。标准差为 $0.02/\sqrt4=0.01$ 和 $0.02/\sqrt{44}/2\approx0.00151$；隐藏矩阵以 $\eta/4$ 学习，衰减为 0.4，使学习率乘以衰减保持为 $0.1\eta$；logits 乘以 $512/2{,}048=1/4$。代理模型的一个块有 $2\times512^2+2\times512\times64+3\times512\times1{,}408=2{,}752{,}512$ 个参与乘法的权重，所以一个词元花费 $6\times(22\times2{,}752{,}512+50{,}304\times512)+12\times22\times512\times2{,}048=794{,}689{,}536$ FLOPs，模型的花费是它的 9.5 倍。
```check
same(Rational(256, 64), 4)
same(Rational(32, 4), 8)
same(Rational(4, 8), Rational(1, 2))
same(Rational(512, 64), 8)
same(Rational(8, 8), 1)
same([Rational(2048, 512), Rational(32*64, 8*64), Rational(5632, 1408)], [4, 4, 4])
same(Rational(2, 100)/sqrt(4), Rational(1, 100))
rounds(Rational(2, 100)/sqrt(44)/2, "0.00151")
same(Rational(1, 4)*Rational(4, 10), Rational(1, 10))
same(Rational(512, 2048), Rational(1, 4))
blkq_ = 2*512**2 + 2*512*64 + 3*512*1408
same(blkq_, 2752512)
fq_ = 6*(22*blkq_ + 50304*512) + 12*22*512*2048
same(fq_, 794689536)
rounds(Rational(7538737152, fq_), "9.5")
```
:::
::::

:::: exercise 另一种冷却方式 {#ex-4-2} ★★
Hägele 等的衰减把线性乘数 $1-u$（$u$ 为衰减已完成的比例）换成 $1-\sqrt u$。对 124M 运行 3,815 步的衰减，衰减进行到一半时两个乘数各是多少？各需要多少步才能把学习率减半？两者在衰减阶段的平均值各是多少？用这种形状写出核心代码的 `wsd`。
::: solution
衰减进行到一半时 $u=\tfrac12$：线性乘数为 0.5，而 $1-\sqrt{0.5}\approx0.293$。线性乘数在衰减进行一半、即 1,907.5 步之后把学习率减半，所以约为 1,908 步；$1-\sqrt u=\tfrac12$ 需要 $u=\tfrac14$，约 954 步。在衰减阶段，两者的平均值分别为 $\int_0^1(1-u)\,du=\tfrac12$ 和 $\int_0^1(1-\sqrt u)\,du=1-\tfrac23=\tfrac13$：新形状在衰减阶段用掉的峰值学习率少三分之一，并且一开始降得更快。在代码中，只有 `wsd` 的最后一行要改：
```python norun
def wsd_sqrt(step, total, warmup, decay_frac=0.2):
    """Warmup-stable-decay with the decay shaped as 1 - sqrt(share of the decay done) (Hägele and others)."""
    if step < warmup:
        return (step + 1) / warmup
    decay_start = total - round(decay_frac * total)
    if step < decay_start:
        return 1.0
    return 1 - math.sqrt((step - decay_start) / (total - decay_start))
```
```check
u_ = symbols("u_", positive=True)
same(1 - Rational(1, 2), Rational(1, 2))
rounds(1 - sqrt(Rational(1, 2)), "0.293")
same(Rational(3815, 2), Rational(38150, 20))
rounds(Rational(3815, 2), "1907.5")
same(solve(Eq(1 - sqrt(u_), Rational(1, 2)), u_), [Rational(1, 4)])
rounds(Rational(3815, 4), "954")
same(integrate(1 - u_, (u_, 0, 1)), Rational(1, 2))
same(integrate(1 - sqrt(u_), (u_, 0, 1)), Rational(1, 3))
same(1 - Rational(1, 3)/Rational(1, 2), Rational(1, 3))
```
:::
::::

:::: exercise 为什么嵌入保持原来的学习率 {#ex-4-3} ★★★
在 μP 下，隐藏矩阵的学习率按 $1/m$ 下降，而绑定的嵌入保持 $\eta$。(a) Adam 在一步中把嵌入某一行的每个元素移动约 $\eta$。证明这一行相对于其初始标准差的变化与宽度无关，并在动手计算的峰值学习率下求出它的值。(b) 同一个矩阵还给词元打分：logit $z_j=e_j\cdot\hat x\times d_0/d$，其中 $\hat x$ 是最终归一化的输出，其元素大小约为 1。如果 $e_j$ 的更新各元素大小为 $\eta$、符号与 $\hat x$ 相同，证明在任何宽度下 logit 都改变约 $\eta d_0$，而没有乘数时改变 $\eta d$。(c) PyTorch 的 AdamW 每一步把每个权重乘以 $1-\eta_g\lambda_g$。证明 $\eta_g=\eta/m$、$\lambda_g=\lambda m$ 的隐藏参数组与基准宽度下的模型衰减方式相同，并求出：如果 $\lambda$ 保持 0.1 不变，124M 模型的隐藏矩阵每一步会保留多大比例的衰减。
::: solution
(a) 这一行起始时各元素的标准差为 $\sigma$，与宽度无关，每个元素移动约 $\eta$，所以相对变化约为 $\eta/\sigma$，无论 $d$ 是多少：不需要宽度因子。在这次运行的峰值学习率下，每个元素一步移动 $\eta=2^{-8}$，相对于 $\sigma=0.02$ 约为 0.195，即初始标准差的五分之一，batch 中出现的每个词元都是如此。(b) 更新使 logit 改变 $\Delta e_j\cdot\hat x\times d_0/d\approx\eta\sum_{i=1}^d|\hat x_i|\times d_0/d\approx\eta d\times d_0/d=\eta d_0$：$d$ 个项同向相加，而乘数抵消了项的个数。没有乘数时，变化为 $\eta d$，宽度 768 时是 256 时的三倍，这正是 μP 所消除的漂移。(c) $1-(\eta/m)(\lambda m)=1-\eta\lambda$，与基准宽度下模型的因子相同。如果 $\lambda$ 保持 0.1，因子为 $1-\eta\lambda/m$：124M 模型的隐藏矩阵在 $m=3$（$w_2$ 为 2.91）时，每一步只保留三分之一（$w_2$ 为 11/32）的衰减，这种正则化随模型变宽而减弱，而 Yang 等要求 AdamW 的衰减与宽度无关的规则，禁止的正是这种情况。
```check
eta3_, lam3_, m3_ = symbols("eta3_ lam3_ m3_", positive=True)
same(simplify(1 - (eta3_/m3_)*(lam3_*m3_) - (1 - eta3_*lam3_)), 0)
same(simplify(1 - (eta3_/m3_)*lam3_ - (1 - eta3_*lam3_/m3_)), 0)
rounds(Rational(1, 2**8)/Rational(2, 100), "0.195")
d3_, d03_ = symbols("d3_ d03_", positive=True)
same(simplify(eta3_*d3_*d03_/d3_), eta3_*d03_)
same(Rational(768, 256), 3)
same(1/Rational(32, 11), Rational(11, 32))
```
:::
::::

## 自测 {#quiz}

```quiz
? 在 μP 下，为什么 `train_step` 必须把每个参数组的学习率设为调度给出的学习率乘以该组的乘数？
- [ ] 为了让嵌入学得比隐藏矩阵慢
- [x] 否则每个参数组都会得到完整的学习率，隐藏矩阵的学习速度是应有的 $m$ 倍，其更新会像在标准参数化下那样随宽度增长
- [ ] 因为 PyTorch 的 AdamW 会忽略除第一个参数组之外所有参数组的学习率
> 核心代码的 `train_step` 给每个参数组赋同一个学习率，这会悄无声息地抵消 μP；`mup` 的 README 针对手写的学习率调度器警告过这一点。

? 在坐标检查中，什么表明 μP 实现正确？
- [ ] 更宽的模型在几步之后达到更低的损失
- [x] 激活值在几步之内移动的距离在每种宽度下大致相同
- [ ] 梯度范数与宽度成正比地增长
> 在动手计算中，μP 下宽度 32 到 256 的残差流移动了 $3.0\times10^{-3}$ 到 $3.4\times10^{-3}$，而在 SP 下，宽度 256 时移动的距离是宽度 32 时的 59 倍。

? 预热-稳定-衰减的运行能做到什么，而余弦调度做不到？
- [ ] 不经预热就进行训练
- [x] 从稳定阶段的任何检查点分出一次衰减，用一次运行得到几种长度的模型
- [ ] 达到比任何余弦调度都低的损失
> 余弦调度的形状由运行的长度决定；在 WSD 中，稳定阶段与长度无关，正如动手计算在第 512 步的分支所展示的。
```
