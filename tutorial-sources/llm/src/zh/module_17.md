---
title: 现代解码器
part: 6
minutes: 90
needs: 模块 4、5 和 12
lead: 按照 Llama、Mistral、Gemma 和 OLMo 的构造重建模块 5 的解码器，并弄清每处改动换来了什么。
goals:
  - 解释为什么前置归一化能减轻训练对学习率预热的依赖，以及 RMSNorm、最终归一化、QK-norm 和软上限各有什么作用
  - 说明旋转位置编码（RoPE）如何将相对位置差引入查询与键的点积
  - 在参数量大致相等的条件下确定 SwiGLU MLP 的宽度（模型宽度为 4,096 时为 11,008），并算出 KV cache 的大小：Llama 3 70B 每个词元 327,680 字节，是完整的多头注意力所需存储的八分之一
---

模块 5 的解码器没有归一化，为每个位置学习一个向量，使用 ReLU MLP，并为每个注意力头配备一个键和一个值：这是 2017 年的 Transformer，精简到一页纸就能写完。Llama、Mistral、Gemma、OLMo 和 DeepSeek 保留了它的骨架，即注意力块和 MLP 块依次把结果加到残差流上，而在五处做了改动：在哪里以及如何对残差流做归一化，位置如何引入，MLP 的非线性，注意力保留多少个键和值，以及偏置、绑定的嵌入和初始化之类的细节。每处改动都保留了解码器的基本计算，并换来了模块 10 到 12 所要求的某样东西：训练时不会发散的深度和学习率，同样计算量下稍好一点的质量，或者推理时更便宜的词元（token）。本课逐一介绍这些改动及其各自的证据，然后在模块 5 的模型中做出这些改动，并重新训练它。

## 归一化与深度 {#norm}

原始的 Transformer 在每次残差相加之后对残差流做归一化，即 $x\leftarrow\mathrm{Norm}(x+F(x))$，其中 $F$ 是注意力子层或 MLP 子层：这就是**后置归一化**（post-norm；Vaswani 等，2017）。Llama 则改为对每个子层的输入做归一化，并注明这一做法借鉴自 GPT-3；Gemma 和第一代 OLMo 也是如此。这就是**前置归一化**（pre-norm），
$$
x\leftarrow x+F(\mathrm{Norm}(x)),
$$
此外在最后一个块和输出层之间还有一次归一化，即**最终归一化**（final norm）。

采用前置归一化时，梯度经过残差加法向后传播，其中一项就是直接传回的梯度。子层还会贡献另一项，两项之和仍可能放大或缩小。采用后置归一化时，连直连路径在每个子层都要经过一次归一化。[Xiong 等（2020）](https://arxiv.org/abs/2002.04745)分析了一个简化的 Transformer 在初始化时的情况。他们给出了最后一个 MLP 输出矩阵的梯度的 Frobenius 范数上界。后置归一化的上界为 $O(d\sqrt{\ln d})$，有 $L$ 层的前置归一化模型则为 $O(d\sqrt{(\ln d)/L})$。这些上界依赖于论文中的假设。

训练初期更新过大可能扰乱训练。在他们的一项翻译实验中，用 Adam 训练后置归一化模型，不预热时 BLEU 得分为 8.45，预热 4,000 步后则约为 34。前置归一化模型不经预热也取得了与预热后的模型相近的结果。

前置归一化模型仍可能从预热中受益（模块 11）。每次相加时都不对残差流本身做归一化，因此它的尺度可能随深度增长。在同一分析中，初始化时经过 $l$ 个前置归一化层后，残差流长度平方的期望介于 $(1+l/2)d$ 和 $(1+3l/2)d$ 之间。理想化的后置归一化每次归一化后都将它重置为 $d$。在前置归一化模型中，最终归一化可以限制这种增长对 logits 的影响。

一种常见选择是**均方根归一化**（RMSNorm，[Zhang 和 Sennrich，2019](https://arxiv.org/abs/1910.07467)）。层归一化（layer normalisation）减去向量的均值，除以它的标准差，再施加可学习的增益和偏置。RMSNorm 去掉了均值和偏置：
$$
\mathrm{RMSNorm}(x)=g\odot\frac{x}{\sqrt{\tfrac1d\sum_jx_j^2+\epsilon}},
$$
其中 $g$ 是由 $d$ 个数组成的可学习增益，$\odot$ 表示逐元素相乘，很小的 $\epsilon$ 用来防止除以零。当均值为零时，除了层归一化的偏置之外，两者完全一致。在一个用于翻译的 Transformer 中，RMSNorm 与层归一化的 BLEU 分数持平，速度快约 7%；而不用任何归一化时，同一个模型根本训练不起来。Llama、Gemma 和 OLMo 2 都使用 RMSNorm。

初始化也必须与之相配。每个块向残差流写入两次，$2L$ 次方差为 $v$ 的独立写入加起来，方差为 $2Lv$，所以有些方案在越深的块中，把向残差流写入的矩阵初始化得越小：OLMo 2024 年 4 月的模型在第 $\ell$ 个块中，以标准差 $1/\sqrt{2d\ell}$ 抽取注意力的输出矩阵和 MLP 的最后一个矩阵。[OLMo 2](https://arxiv.org/abs/2501.00656) 放弃了这种做法，对每个参数都使用 0.02 的标准差，因为他们发现这样激活值和梯度在不同深度上能更好地保持大小；DeepSeek-V3 通篇使用 0.006；而 PaLM 以标准差 1 抽取嵌入，因为不会对嵌入做归一化。目前还没有公认的方案。

OLMo 2 采用了模块 12 中的 z-loss 和 QK-norm。对查询和键施加 RMSNorm 可以限制它们的长度增长，但增益和向量间的夹角仍会影响注意力 logits。它还把归一化移到了子层的输出上，即 $x\leftarrow x+\mathrm{Norm}(F(x))$，保留了直连路径。[Gemma 2](https://arxiv.org/abs/2408.00118) 对每个子层的输入和输出都做归一化，还给 logits 加**软上限**（soft-capping），将 $z$ 替换为 $c\tanh(z/c)$。当 $|z|$ 远小于 $c$ 时，结果接近 $z$，且绝对值始终不超过 $c$。注意力分数取 $c=50$，输出 logits 取 $c=30$。

::: example RMSNorm 与不断增长的残差流
本例取 $\epsilon=0$，增益为 1，偏置为零。取 $x=(1,3,-1,5)$。它的均值为 2，均方为 $(1+9+1+25)/4=9$，所以增益为 1 的 RMSNorm 把它除以 3，得到 $(0.333,1,-0.333,1.667)$。层归一化先减去均值，得到 $(-1,1,-3,3)$，其标准差为 $\sqrt5\approx2.236$，结果为 $(-0.447,0.447,-1.342,1.342)$：这正是中心化之后的向量的 RMSNorm。在这些假设下，同乘一个正数不改变归一化结果。$10x$ 给出同样的输出，所以位于任何一种归一化之后的子层只能看到残差流的方向。现在把长度平方为 $d$ 的残差流送入一个 32 层的前置归一化堆叠，这是 Llama 2 7B 的深度。按 Xiong 等的界，初始化时，最后一层之后它的长度平方的期望介于 $17d$ 和 $49d$ 之间：在这个理想化模型中，长度的均方根约为原来的 4.1 到 7 倍。
```check
x_ = Matrix([1, 3, -1, 5])
ms_ = sum(v_**2 for v_ in x_)/4
same(sum(x_)/4, 2)
same(ms_, 9)
rn_ = x_/sqrt(ms_)
same(rn_, Matrix([Rational(1, 3), 1, Rational(-1, 3), Rational(5, 3)]))
rounds(rn_[0], "0.333")
rounds(rn_[3], "1.667")
cen_ = x_ - 2*ones(4, 1)
same(cen_, Matrix([-1, 1, -3, 3]))
sd_ = sqrt(sum(v_**2 for v_ in cen_)/4)
same(sd_, sqrt(5))
rounds(sd_, "2.236")
rounds(1/sd_, "0.447")
rounds(3/sd_, "1.342")
same(cen_/sqrt(sum(v_**2 for v_ in cen_)/4), cen_/sd_)
same((10*x_)/sqrt(sum((10*v_)**2 for v_ in x_)/4), rn_)
same(1 + Rational(32, 2), 17)
same(1 + Rational(3*32, 2), 49)
rounds(sqrt(17), "4.1")
same(sqrt(49), 7)
```
:::

## 位置 {#positions}

对一个没有位置信息的查询，将它可见的键值对一起重新排列，输出不会改变。因果掩码本身已经限制了哪些键值对可见。模块 5 给每个词元的嵌入加上一个为其位置学习的向量，这些向量组成一张 $T\times d$ 个数的表。这张表要花费参数，GPT-2 small 的 1,024 个位置要 786,432 个（模块 4），而且它没有为位置 $T+1$ 准备任何东西。原始的 Transformer 则改为加上固定的**正弦**（sinusoidal）向量：在位置 $t$，$d$ 个维度中的第 $i$ 个坐标对存放 $\sin(t\omega_i)$ 和 $\cos(t\omega_i)$，其中 $\omega_i=10{,}000^{-2i/d}$，所以波长（wavelength）从 $2\pi$ 个位置一直到将近 $10{,}000\times2\pi$ 个位置。可学习的位置向量效果同样好，BLEU 分数为 25.7，而正弦向量为 25.8；但 Vaswani 等希望正弦向量能外推到比训练中见过的任何序列都长的序列上。它们几乎做不到：Press 等（2021）发现，这样的模型无法外推到超出其训练长度几十个词元以外。

**旋转位置编码**（rotary position embedding，[RoPE](https://arxiv.org/abs/2104.09864)，Su 等，2021）不往嵌入上加任何东西。在每个注意力层中，它在投影之后把每个由 $d_h$ 个数（即一个头的宽度）组成的查询和键分成 $d_h/2$ 个坐标对，并把位置 $t$ 处向量的第 $i$ 对旋转角度 $t\theta_i$，其中
$$
\theta_i=b^{-2i/d_h},\quad i=0,\dots,\tfrac{d_h}{2}-1,
$$
$b$ 为**基数**（base），在原始论文中取 10,000。于是对于一个坐标对，位置 $t$ 处的查询 $q=(q_1,q_2)$ 与位置 $s$ 处的键 $k=(k_1,k_2)$ 的分数为
$$
\begin{aligned}
q'_t\cdot k'_s={}&(q\cdot k)\cos\Delta\theta\\
&+(q_1k_2-q_2k_1)\sin\Delta\theta,
\end{aligned}
$$
其中 $\Delta=t-s$（练习 17.3）。固定旋转前的查询和键，将两个位置平移相同的距离，分数不变。值向量不旋转。在较深的层中，向量本身可能已经携带了前面注意力层传来的位置信息。旋转保持长度，标准 RoPE 无须学习参数。

当 $i$ 较小时，相邻位置之间的角度变化相对较大。转得慢的坐标对在短距离内变化很小。沿连续圆弧计算，第 $i$ 对转一圈要经过 $2\pi/\theta_i$ 个词元间距。长度为 $T$ 的一行只在 0 到 $T-1$ 的整数偏移量处采样。波长超过 $T-1$ 时，角度跨度不足一整圈。通过[模块 19 的旋转实验](module_19_ZH.html#rope-window)，观察基数从 10,000 增大到 Llama 3 使用的 500,000 时会发生什么。

**线性偏置注意力**（ALiBi，[Press 等，2021](https://arxiv.org/abs/2108.12409)）也不加任何向量。它从每个注意力分数中减去一个与距离成正比的惩罚 $m(t-s)$，每个头有固定的斜率 $m$：八个头时为 $1/2,1/4,\dots,1/256$。一个 13 亿参数的模型在 1,024 个词元上训练、在 2,048 个词元上运行，困惑度与在 2,048 个词元上训练的正弦位置编码模型持平，而且训练速度快 11%。PaLM、Llama、Gemma 和 OLMo 使用 RoPE。

::: example 一个坐标对上的 RoPE
取最快的坐标对 $\theta=1$，查询 $q=(1,0)$，键 $k=(1,1)$，它们旋转前的分数为 1。查询在位置 5、键在位置 3 时，公式给出 $\cos2+\sin2\approx0.493$。在位置 9 和 7 时结果相同；键在查询之前三个位置，即位置 6 和 3 时，结果为 $\cos3+\sin3\approx-0.849$。Llama 的头宽为 128，所以它最慢的坐标对 $i=63$ 有 $\theta=10{,}000^{-126/128}\approx1.15\times10^{-4}$，约每 54,410 个位置转一圈；在 Llama 3 的基数 500,000 下，约每 256 万个位置转一圈。在本课的玩具模型中，$d_h=32$，上下文为 16 个词元：在整个上下文中，最慢的坐标对只转过 $15\times10{,}000^{-30/32}\approx0.0027$ 弧度，所以较快坐标对的角度变化明显得多。
```check
def turn_(vec_, ang_):
    return Matrix([[cos(ang_), -sin(ang_)], [sin(ang_), cos(ang_)]])*vec_
q2_, k2_ = Matrix([1, 0]), Matrix([1, 1])
score_ = lambda tq_, sk_: (turn_(q2_, tq_).T*turn_(k2_, sk_))[0]
same(q2_.dot(k2_), 1)
same(simplify(score_(5, 3) - (cos(2) + sin(2))), 0)
same(simplify(score_(9, 7) - score_(5, 3)), 0)
same(simplify(score_(6, 3) - (cos(3) + sin(3))), 0)
rounds(score_(5, 3), "0.493")
rounds(score_(6, 3), "-0.849")
rounds(10000**Rational(-126, 128)*10**4, "1.15")
rounds(2*pi*10000**Rational(126, 128), "54410")
rounds(2*pi*500000**Rational(126, 128)/10**6, "2.56")
rounds(15*10000**Rational(-30, 32), "0.0027")
same(1024*768, 786432)
```
:::

## 门控 MLP 与共享的键 {#mlp-attention}

模块 5 的 MLP 计算 $\mathrm{ReLU}(xW_1)W_2$，带偏置。**门控 MLP**（gated MLP）计算输入的两个投影并把它们逐元素相乘，其中一个先经过非线性函数。**SwiGLU**（[Shazeer，2020](https://arxiv.org/abs/2002.05202)）用 $\mathrm{SiLU}(z)=z\,\sigma(z)$ 作门控，其中 $\sigma$ 是 sigmoid 函数：
$$
\mathrm{MLP}(x)=\big(\mathrm{SiLU}(xW_1)\odot xW_3\big)W_2.
$$
这是三个矩阵而不是两个，所以为了保持参数量和计算量不变，隐藏层宽度要缩小三分之一，从 $4d$ 变为 $\tfrac83d$。Shazeer 在 T5 的模型中，以相同的参数量和计算量比较了各种门控。训练 524,288 步之后，留出文本上的对数困惑度（log-perplexity），即每词元的交叉熵，用 ReLU 时为 1.677，用 SwiGLU 时为 1.636，用以 GELU 作门控的 GEGLU 时为 1.633。他表示“无法解释为什么这些架构似乎有效”。PaLM、Llama 和 OLMo 使用 SwiGLU，Gemma 使用 GEGLU。

这个宽度会为了适应硬件而取整。Llama 保留 $4d$ 的三分之二，Meta 的代码再把它向上取整到 256 的倍数：在宽度为 4,096 的 Llama 2 7B 中为 11,008。OLMo 取整到 128 的倍数，得到的也是 11,008。Llama 3 的 MLP 比参数持平所需的更宽：在 80 亿和 700 亿参数时是模型宽度的 3.5 倍，在 4,050 亿参数时是 3.25 倍。

在采用全局因果注意力的解码器中，每层都需要之前所有词元的键和值。每一步都重新计算它们是浪费，所以把它们保存下来：这就是 **KV cache**（key-value cache）。每个词元在其中占
$$
2\,L\,h_{kv}\,d_h\ \text{个元素}
$$
其中 $L$ 为层数，每层有 $h_{kv}$ 个宽度为 $d_h$ 的键值头，因子 2 分别计入键和值；在 bf16 下每个数占 2 字节（模块 12）。每一步解码都要读取全部缓存，所以它的大小限制了 batch 和上下文，读取缓存也可能成为生成速度的瓶颈（Shazeer，2019）。在多头注意力中 $h_{kv}=h$。

**多查询注意力**（multi-query attention，[Shazeer，2019](https://arxiv.org/abs/1911.02150)）保留 $h$ 个查询头，让它们共用一个键头和一个值头。缓存因此缩小到原来的 $h$ 分之一。在序列长度为 128 的一项翻译测试中，按每个输出词元摊算，解码器开销从 46 个 TPUv2 微秒降到了 3.8 个。

**分组查询注意力**（grouped-query attention，[Ainslie 等，2023](https://arxiv.org/abs/2305.13245)）把查询头分成 $h_{kv}$ 组，每组共用一个键头和一个值头。分成一组就是多查询注意力，分成 $h$ 组就是多头注意力。在作者的 T5-XXL 对比实验中，八组的模型在七项任务上平均得 47.1 分，多头注意力为 47.2，多查询注意力为 46.6。在该实验设置下，每个样本分别耗时 0.28、1.51 和 0.24 秒。

表中各个规模的 [Llama 3](https://arxiv.org/abs/2407.21783) 都有 8 个键值头。Mistral 7B 的 32 个查询头配 8 个键值头，Gemma 2 则让每两个查询头共用一个键值头。虽然缓存和投影矩阵缩小了，但头宽不变时，每个查询头仍需对本组的每个可见位置打分，所以打分所需的浮点运算次数不变（AI 模块 6）。[DeepSeek-V3](https://arxiv.org/abs/2412.19437) 采用多头潜在注意力（multi-head latent attention），每层为每个词元缓存一个由 512 个数组成的压缩向量，外加一个携带 RoPE 的 64 维键。

| 模型 | 块数 × 宽度 | 头数（键值头） | MLP |
|---|---|---|---|
| Llama 2 7B | 32 × 4,096 | 32 (32) | 11,008 |
| OLMo 2 7B | 32 × 4,096 | 32 (32) | 11,008 |
| Mistral 7B | 32 × 4,096 | 32 (8) | 14,336 |
| Llama 3 8B | 32 × 4,096 | 32 (8) | 14,336 |
| Llama 3 70B | 80 × 8,192 | 64 (8) | 28,672 |
| Llama 3 405B | 126 × 16,384 | 128 (8) | 53,248 |

还有两个细节让这幅图景完整。绑定的嵌入（tied embeddings，模块 3）用同一个矩阵既嵌入输入词元，又给输出词元打分；Press 和 Wolf（2017）发现，绑定还降低了他们所测试的语言模型的困惑度。原始的 Transformer、PaLM、Gemma 和 10 亿参数的 OLMo 都绑定嵌入；70 亿参数的 OLMo 则不绑定。此外，偏置被去掉了：PaLM 去掉了矩阵和归一化中的所有偏置，发现这“提高了大模型训练的稳定性”；OLMo 援引 Llama 和 PaLM，也这样做。

::: example 按现代方式统计参数
宽度为 4,096 时，宽度为其四倍的 ReLU MLP 有 $2\times4{,}096\times16{,}384=134{,}217{,}728$ 个权重。16,384 的三分之二是 10,922.67，向上取整到 256 的倍数是 $43\times256=11{,}008$；三个 $4{,}096\times11{,}008$ 的矩阵有 135,266,304 个权重，多 0.78%。Llama 3 的 MLP 宽度分别是残差流宽度的 $14{,}336/4{,}096=3.5$、$28{,}672/8{,}192=3.5$ 和 $53{,}248/16{,}384=3.25$ 倍。下面的动手计算对模块 5 的 MLP 应用同样的规则：它宽 64，是残差流宽度 32 的两倍；64 的三分之二是 42.67，所以它的 SwiGLU 宽 43，有 $3\times32\times43=4{,}128$ 个权重，而 ReLU MLP 有 4,096 个权重和 96 个偏置。词表越大，绑定越重要。Gemma 2 最小的模型宽度为 2,304，词表有 256,128 个词元，所以它绑定的嵌入有 $256{,}128\times2{,}304=590{,}118{,}912$ 个参数，不绑定的输出层还要再加同样多。
```check
same(2*4096*16384, 134217728)
rounds(Rational(2, 3)*16384, "10922.67")
same(256*ceiling(Rational(2, 3)*16384/256), 11008)
same(43*256, 11008)
same(128*ceiling(Rational(8*4096, 3)/128), 11008)
same(3*4096*11008, 135266304)
rounds(Rational(135266304, 134217728) - 1, "0.0078")
same(Rational(14336, 4096), Rational(7, 2))
same(Rational(28672, 8192), Rational(7, 2))
same(Rational(53248, 16384), Rational(13, 4))
rounds(Rational(2, 3)*64, "42.67")
same(ceiling(Rational(2, 3)*64), 43)
same(3*32*43, 4128)
same(2*32*64, 4096)
same(64 + 32, 96)
same(256128*2304, 590118912)
```
:::

::: example Llama 3 70B 的缓存
Llama 3 70B 有 $L=80$ 层和 8 个键值头，每个宽 $8{,}192/64=128$。在 bf16 下，每个词元给缓存增加 $2\times80\times8\times128\times2=327{,}680$ 字节。如果它的 64 个查询头各配一个键头和值头，每个词元就要增加 2,621,440 字节，是前者的八倍。一个 8,192 个词元的序列占 2.68 GB（多头注意力时为 21.5 GB），由 32 个这样的序列组成的 batch 占 85.9 GB（多头注意力时为 687 GB）。Llama 3 405B 每个词元存储 516,096 字节，比使用完整多头注意力的 Llama 2 7B 的 524,288 字节还少。DeepSeek-V3 在其 61 层的每一层为每个词元缓存 $512+64=576$ 个数，共 35,136 个；假设改用完整的多头注意力，键和值各有 128 个头，每个头宽 128，则需要 1,998,848 个数，前者约为后者的 57 分之一。最后这组数字以元素个数计。
```check
same(Rational(8192, 64), 128)
same(Rational(4096, 32), 128)
same(Rational(16384, 128), 128)
kv70_ = 2*80*8*128*2
same(kv70_, 327680)
same(2*80*64*128*2, 2621440)
same(Rational(2621440, kv70_), 8)
rounds(kv70_*8192/Rational(10**9), "2.68")
rounds(2621440*8192/Rational(10**9), "21.5")
rounds(32*kv70_*8192/Rational(10**9), "85.9")
rounds(32*2621440*8192/Rational(10**9), "687")
same(2*126*8*128*2, 516096)
same(2*32*32*128*2, 524288)
holds(516096 < 524288)
same(512 + 64, 576)
same(576*61, 35136)
same(2*128*128*61, 1998848)
rounds(Rational(1998848, 35136), "57")
```
:::

## 重建模块 5 的模型 {#rebuilt}

辅助函数 `outer` 与模块 5 的 `einsum` 一样，[对所有序列和位置求和](../math/numpy_batches_ZH.html#einsum)。以输出矩阵为例，把 `x` 和 `dl` 都改排成矩阵，每行对应一条序列中的一个位置，两个矩阵的行序一致。将第一个矩阵转置后乘以第二个矩阵，乘积中的每个元素就对应梯度中的一个元素。哪种写法运行得更快，取决于数组形状和所用的数值库。

脚本只在环境变量 `OPENBLAS_NUM_THREADS` 尚未设置时将其设为一。对这里的小矩阵，可以先从单线程试起。最快的线程数因机器而异，NumPy 也可能使用其他计算库。

::: compute 重建模块 5 的模型
先训练模块 5 原来的双块模型，再分别训练只改一处的三个版本，以及三项改动全部采用的版本。使用学习率为 $3\times10^{-3}$ 的 AdamW，训练 1,000 步。每批 32 条序列，所用批次与模块 5 相同。前置归一化在每个子层之前加上带可学习增益的 RMSNorm，在输出层之前再加一次。RoPE 的基数为 10,000，通过旋转查询和键来取代位置表。SwiGLU 将宽度为 64 的 ReLU MLP 换成宽度为 43、不带偏置的门控 MLP。这里只有一个查询头，不涉及多个头之间的键值共享。

单块模型也要比较使用和不使用前置归一化的情形。然后试试四块模型，训练 300 步，峰值学习率设为 0.03，是模块 5 的十倍。比较四种设置，分别是不做归一化、后置归一化、后置归一化并在全部 300 步中线性预热，以及前置归一化。代码把注意力和 MLP 分开实现，便于在每次残差更新之前或之后应用归一化。与模块 5 一样，训练前已用有限差分核对 RMSNorm、RoPE 和 SwiGLU 的手写梯度。
```python
import math
import os
import random

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")    # try one thread for small matrices before NumPy loads
import numpy as np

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
ENTROPY = 2.4648                                      # bits per token, from Module 1
GATED = 43                                            # SwiGLU width: 3 x 32 x 43 weights, against 2 x 32 x 64
ANGLES = np.arange(T)[:, None] * 10000.0 ** (-np.arange(0, d, 2) / d)   # RoPE: position t times theta_i
COS, SIN = np.cos(ANGLES), np.sin(ANGLES)


def init(layers, norm=None, rope=False, swiglu=False, seed=0):
    """Module 5's weights. norm is None, "pre" or "post"; the parameters' names record the architecture."""
    gen = np.random.default_rng(seed)
    p = dict(E=gen.normal(0, 0.1, (V, d)), P=gen.normal(0, 0.1, (T, d)),
             U=gen.normal(0, 1 / math.sqrt(d), (d, V)), c=np.zeros(V))
    if rope:
        del p["P"]                                    # no position table: positions enter as rotations
    width = GATED if swiglu else f
    for l in range(layers):
        shapes = dict(Wq=(d, d), Wk=(d, d), Wv=(d, d), Wo=(d, d), W1=(d, width), W2=(width, d))
        if swiglu:
            shapes["W3"] = (d, width)
        for name, (rows, cols) in shapes.items():
            p[f"{l}{name}"] = gen.normal(0, 1 / math.sqrt(rows), (rows, cols))
        if not swiglu:
            p[f"{l}b1"], p[f"{l}b2"] = np.zeros(f), np.zeros(d)
        if norm:
            p[f"{l}g1"], p[f"{l}g2"] = np.ones(d), np.ones(d)   # RMSNorm gains, one per sublayer
    if norm == "pre":
        p["g"] = np.ones(d)                           # the final norm, before the output layer
    return p


def outer(a, b):
    """A weight's gradient: inputs times output gradients, summed over batch and positions (einsum in Module 5)."""
    return a.reshape(-1, a.shape[-1]).T @ b.reshape(-1, b.shape[-1])


def rms(x, gain):
    """RMSNorm: each position's vector divided by its root mean square, times a learned gain."""
    r = np.sqrt((x ** 2).mean(-1, keepdims=True) + 1e-5)
    return gain * x / r, (x / r, r, gain)


def rms_backward(cache, dy):
    unit, r, gain = cache
    u = dy * gain
    return (u - unit * (u * unit).mean(-1, keepdims=True)) / r, (dy * unit).sum((0, 1))


def rotate(x, sign=1):
    """RoPE: turn the pair (x[2i], x[2i+1]) at position t through the angle t theta_i; sign -1 turns it back."""
    n = x.shape[1]
    c, s = COS[:n], sign * SIN[:n]
    out = np.empty_like(x)
    out[..., 0::2] = x[..., 0::2] * c - x[..., 1::2] * s
    out[..., 1::2] = x[..., 0::2] * s + x[..., 1::2] * c
    return out


def attention(p, l, h):
    n = h.shape[1]
    q, k, v = h @ p[f"{l}Wq"], h @ p[f"{l}Wk"], h @ p[f"{l}Wv"]
    if "P" not in p:
        q, k = rotate(q), rotate(k)                   # queries and keys turn; values do not
    s = np.where(np.triu(np.ones((n, n), dtype=bool), 1), -np.inf, q @ k.transpose(0, 2, 1) / math.sqrt(d))
    a = np.exp(s - s.max(-1, keepdims=True))
    a /= a.sum(-1, keepdims=True)
    o = a @ v
    return o @ p[f"{l}Wo"], (h, q, k, v, a, o)


def attention_backward(p, l, cache, dout, g):
    h, q, k, v, a, o = cache
    g[f"{l}Wo"] = outer(o, dout)
    do = dout @ p[f"{l}Wo"].T
    da, dv = do @ v.transpose(0, 2, 1), a.transpose(0, 2, 1) @ do
    ds = a * (da - (da * a).sum(-1, keepdims=True)) / math.sqrt(d)   # back through the softmax
    dq, dk = ds @ k, ds.transpose(0, 2, 1) @ q
    if "P" not in p:
        dq, dk = rotate(dq, -1), rotate(dk, -1)      # a rotation's transpose turns back
    for name, grad in (("Wq", dq), ("Wk", dk), ("Wv", dv)):
        g[f"{l}{name}"] = outer(h, grad)
    return dq @ p[f"{l}Wq"].T + dk @ p[f"{l}Wk"].T + dv @ p[f"{l}Wv"].T


def mlp(p, l, h):
    if f"{l}W3" in p:                                 # SwiGLU: (silu(h W1) * h W3) W2, without biases
        z, u = h @ p[f"{l}W1"], h @ p[f"{l}W3"]
        gate = 1 / (1 + np.exp(-z))
        r = z * gate * u
        return r @ p[f"{l}W2"], (h, z, u, gate, r)
    z = h @ p[f"{l}W1"] + p[f"{l}b1"]                 # Module 5's ReLU MLP
    r = np.maximum(z, 0)
    return r @ p[f"{l}W2"] + p[f"{l}b2"], (h, z, None, None, r)


def mlp_backward(p, l, cache, dout, g):
    h, z, u, gate, r = cache
    g[f"{l}W2"] = outer(r, dout)
    dr = dout @ p[f"{l}W2"].T
    if u is None:
        g[f"{l}b2"] = dout.sum((0, 1))
        dz = dr * (z > 0)
        g[f"{l}b1"] = dz.sum((0, 1))
        dh = dz @ p[f"{l}W1"].T
    else:
        du = dr * z * gate
        dz = dr * u * gate * (1 + z * (1 - gate))     # silu'(z) = sigmoid(z) (1 + z (1 - sigmoid(z)))
        g[f"{l}W3"] = outer(h, du)
        dh = dz @ p[f"{l}W1"].T + du @ p[f"{l}W3"].T
    g[f"{l}W1"] = outer(h, dz)
    return dh


def block(p, l, x):
    """Module 5: x + F(x). Pre-norm: x + F(norm(x)). Post-norm: norm(x + F(x)). F is attention, then the MLP."""
    norm, caches = None if f"{l}g1" not in p else "pre" if "g" in p else "post", []
    for i, sublayer in ((1, attention), (2, mlp)):
        h, before = rms(x, p[f"{l}g{i}"]) if norm == "pre" else (x, None)
        y, cache = sublayer(p, l, h)
        x, after = rms(x + y, p[f"{l}g{i}"]) if norm == "post" else (x + y, None)
        caches.append((before, cache, after))
    return x, caches


def block_backward(p, l, caches, dout, g):
    """Gradients of one block's weights, given the gradient at its output; returns the gradient at its input."""
    for i, backward in ((2, mlp_backward), (1, attention_backward)):
        before, cache, after = caches[i - 1]
        if after:
            dout, g[f"{l}g{i}"] = rms_backward(after, dout)
        dh = backward(p, l, cache, dout, g)
        if before:
            dh, g[f"{l}g{i}"] = rms_backward(before, dh)
        dout = dout + dh
    return dout


def forward(p, X):
    x = p["E"][X] + (p["P"][:X.shape[1]] if "P" in p else 0)
    caches = []
    for l in range(sum(name.endswith("Wq") for name in p)):
        x, cache = block(p, l, x)
        caches.append(cache)
    x, final = rms(x, p["g"]) if "g" in p else (x, None)
    logits = x @ p["U"] + p["c"]
    logp = logits - logits.max(-1, keepdims=True)
    return logp - np.log(np.exp(logp).sum(-1, keepdims=True)), (X, x, caches, final)


def loss_and_grads(p, X, Y):
    logp, (X, x, caches, final) = forward(p, X)
    loss = -np.take_along_axis(logp, Y[..., None], -1).mean()
    dl = np.exp(logp)                                 # softmax minus one-hot, averaged
    np.put_along_axis(dl, Y[..., None], np.take_along_axis(dl, Y[..., None], -1) - 1, -1)
    dl /= Y.size
    g = {"U": outer(x, dl), "c": dl.sum((0, 1))}
    dx = dl @ p["U"].T
    if final:
        dx, g["g"] = rms_backward(final, dx)
    for l in reversed(range(len(caches))):
        dx = block_backward(p, l, caches[l], dx, g)
    if "P" in p:
        g["P"] = dx.sum(0)
    g["E"] = np.zeros_like(p["E"])
    np.add.at(g["E"], X, dx)
    return loss, g


def batch(ids, size, rs):
    starts = rs.integers(0, len(ids) - T, size)
    return np.stack([ids[s:s + T] for s in starts]), np.stack([ids[s + 1:s + T + 1] for s in starts])


n_held = (len(test_ids) - 1) // T
HX, HY = test_ids[:n_held * T].reshape(n_held, T), test_ids[1:n_held * T + 1].reshape(n_held, T)
verbs = [[index[pair[number]] for pair in VERBS] for number in (0, 1)]


def held_out_bits(p):                                 # positions with 9 to 16 tokens of context
    logp, _ = forward(p, HX)
    return -np.take_along_axis(logp, HY[..., None], -1)[:, 8:].mean() / math.log(2)


def agreement(p):
    """Average share of the verb probability on the right number, without and with a near phrase."""
    logp, _ = forward(p, HX)
    share = {False: [], True: []}
    for b in range(n_held):
        for t in range(8, T):
            stops = np.flatnonzero(HX[b, :t + 1] == index["."])
            if stops.size == 0 or not any(HY[b, t] in group for group in verbs):
                continue
            probs = np.exp(logp[b, t])
            right = probs[verbs[int(HY[b, t] in verbs[1])]].sum() / probs[verbs[0] + verbs[1]].sum()
            share[index["near"] in HX[b, stops[-1]:t + 1]].append(right)
    return np.mean(share[False]), np.mean(share[True])


def train_model(layers, steps=1000, lr=3e-3, warmup=0, beta1=0.9, beta2=0.95, decay=0.1, **arch):
    """Module 5's run, with an optional linear warmup; also returns the training loss of every step, in bits."""
    p, rs = init(layers, **arch), np.random.default_rng(1)
    m = {name: np.zeros_like(w) for name, w in p.items()}
    v = {name: np.zeros_like(w) for name, w in p.items()}
    curve, losses = [held_out_bits(p)], []
    for step in range(1, steps + 1):
        loss, g = loss_and_grads(p, *batch(train_ids, 32, rs))
        losses.append(loss / math.log(2))
        rate = lr * min(1.0, step / warmup) if warmup else lr
        for name in p:                                # AdamW, with decay on the matrices only
            m[name] = beta1 * m[name] + (1 - beta1) * g[name]
            v[name] = beta2 * v[name] + (1 - beta2) * g[name] ** 2
            direction = (m[name] / (1 - beta1 ** step)) / (np.sqrt(v[name] / (1 - beta2 ** step)) + 1e-8)
            p[name] -= rate * (direction + (decay * p[name] if p[name].ndim == 2 else 0))
        if step in (100, 300, steps):
            curve.append(held_out_bits(p))
    return p, curve, losses


print(f"Module 5's settings; held-out bits per token after 0, 100, 300 and 1000 steps (floor {ENTROPY}),")
print("and the share of the verb probability on the right number after a near phrase")
for label, layers, arch in (("Module 5", 2, {}), ("+ pre-norm", 2, dict(norm="pre")),
                            ("+ RoPE", 2, dict(rope=True)), ("+ SwiGLU", 2, dict(swiglu=True)),
                            ("all three", 2, dict(norm="pre", rope=True, swiglu=True)),
                            ("one block", 1, {}), ("one block + pre-norm", 1, dict(norm="pre"))):
    p, curve, _ = train_model(layers, **arch)
    size = sum(w.size for w in p.values())
    print(f"{label:20s} {size:6,d} parameters: " + "  ".join(f"{c:.3f}" for c in curve) + f"; {agreement(p)[1]:.3f}")

print("four blocks, learning rate 0.03, 300 steps; held-out bits after 0, 100 and 300 steps,")
print("and the highest training loss of the run")
for label, arch, warmup in (("Module 5, no norm", {}, 0), ("post-norm", dict(norm="post"), 0),
                            ("post-norm, warmup", dict(norm="post"), 300), ("pre-norm", dict(norm="pre"), 0)):
    p, curve, losses = train_model(4, steps=300, lr=0.03, warmup=warmup, **arch)
    worst = int(np.argmax(losses))
    print(f"{label:18s} " + "  ".join(f"{c:.3f}" for c in curve) + f"; highest {losses[worst]:.2f} at step {worst + 1}")
```
```output
Module 5's settings; held-out bits per token after 0, 100, 300 and 1000 steps (floor 2.4648),
and the share of the verb probability on the right number after a near phrase
Module 5             19,233 parameters: 5.070  2.790  2.536  2.479; 0.996
+ pre-norm           19,393 parameters: 5.689  2.909  2.657  2.491; 0.991
+ RoPE               18,721 parameters: 5.053  2.609  2.531  2.481; 0.993
+ SwiGLU             19,105 parameters: 5.044  2.790  2.562  2.484; 0.995
all three            18,753 parameters: 5.632  2.590  2.500  2.476; 0.987
one block            10,945 parameters: 5.041  2.850  2.576  2.500; 0.700
one block + pre-norm 11,041 parameters: 5.637  2.910  2.595  2.493; 0.845
four blocks, learning rate 0.03, 300 steps; held-out bits after 0, 100 and 300 steps,
and the highest training loss of the run
Module 5, no norm  5.372  2.720  2.559; highest 19.32 at step 3
post-norm          5.972  4.592  4.181; highest 6.06 at step 1
post-norm, warmup  5.972  2.644  2.841; highest 6.06 at step 1
pre-norm           6.041  2.956  2.707; highest 5.92 at step 1
```
:::

原来的双块模型最终比理论下限高约 0.014 比特。五种双块模型的最终损失相差不超过 0.015 比特，最低的是三项改动都采用的模型（2.476），最高的是只采用前置归一化的模型（2.491）。在 near 短语之后，计算单复数正确的动词所占的概率与全部动词概率之比。五种模型各自的平均比值在 0.987 到 0.996 之间。各条曲线在训练初期差别更大。训练 100 步后，单独采用 RoPE 比使用原来的位置表低 0.181 比特。单独采用前置归一化的模型起步时损失为 5.689，高于原来的 5.070，训练 100 步后仍然较高，分别为 2.909 和 2.790。一次运行不足以给这些架构排名。

前置归一化的模型起步较慢，可能是因为模块 5 的初始化方案是为不做归一化的模型选的。嵌入的标准差只有 0.1。前置归一化的子层读入的是归一化后的输入，写回的量与嵌入相比可能很大。最终归一化也改变了尚未训练的输出层看到的尺度。要检验这个解释，可以固定批次，尝试减小注意力输出矩阵和 MLP 最后一个矩阵的初始化尺度。

单块模型的对比更容易看出主谓一致方面的变化。加入前置归一化后，在 near 短语之后，单复数正确的动词在动词总概率中的平均占比从 0.700 升至 0.845。损失从 2.500 降到 2.493 比特。这个指标衡量的是概率份额，分类准确率未必会有同样幅度的提高。下面的例子估算归一化如何改变注意力分数和值的初始尺度。

将学习率调到模块 5 的十倍后，不做归一化的四块模型在第 3 步的训练损失冲到 19.32 比特，但到第 300 步，留出损失降到了 2.559 比特。后置归一化不加预热时，第 100 步的留出损失为 4.592 比特，接近模块 1 的一元基线 4.586，第 300 步降至 4.181。若在全部 300 步中预热，第 100 步就降到了 2.644，随后随着学习率升高回升到 2.841。前置归一化不加预热时，训练损失始终没有超过第一步的 5.92 比特，最终留出损失为 2.707 比特。避免损失尖峰与取得最低的最终损失是两个不同的目标。这里只用了一个随机种子，不同机器上的细微数值差异也可能在训练中累积。

在这次运行中，含 19,233 个参数的基线模型与熵率只相差约 0.014 比特。四块模型的实验说明了归一化如何影响小模型的训练稳定性。要评估归一化、RoPE 或 SwiGLU 对数十亿参数模型的作用，可以查阅上文引用的大规模研究。

::: example 注意力的输出起初有多大
模块 5 的词元嵌入和位置嵌入相互独立，标准差均为 0.1，因此残差流各元素的初始方差为 $0.1^2+0.1^2=0.02$，标准差约为 0.14。值向量的每个元素由 $d$ 个乘积相加而成，每个乘积是残差流的一个元素乘以一个方差为 $1/d$ 的独立权重，所以平均而言方差保持不变。增益为 1 的 RMSNorm 把输入的均方根提高到约 1，值向量各元素的标准差也约为 1，是原来的七倍左右。随后注意力对值做加权平均，所用的权重也会改变。

粗略估算分数时，假设查询与键的各个坐标独立、均值为零且方差相等。分数是 $d$ 个乘积之和除以 $\sqrt d$，所以标准差约为上述方差，不归一化时为 0.02，归一化后约为 1，相差五十倍。这些估算描述的是初始尺度。要确定哪项变化有助于学会主谓一致，还需把两者分开做实验。
```check
sig2_ = Rational(1, 10)**2 + Rational(1, 10)**2
same(sig2_, Rational(2, 100))
rounds(sqrt(sig2_), "0.14")
rounds(1/sqrt(sig2_), "7")
same(1/sig2_, 50)
rounds(Rational(2479, 1000) - Rational(24648, 10000), "0.014")
two_block_ = [2479, 2491, 2481, 2484, 2476]
same(Rational(max(two_block_) - min(two_block_), 1000), Rational(15, 1000))
same(Rational(2790 - 2609, 1000), Rational(181, 1000))
same(Rational(2500 - 2493, 1000), Rational(7, 1000))
same(Rational(845 - 700, 1000), Rational(145, 1000))
same(Rational(4592 - 4586, 1000), Rational(6, 1000))
same(Rational(3, 100)/Rational(3, 1000), 10)
shares_ = [996, 991, 993, 995, 987]
same(min(shares_), 987)
same(max(shares_), 996)
```
:::

## 本站相关内容 {#elsewhere}

[模块 4](module_04_ZH.html#forward) 运行本课所重建的朴素解码器，[模块 12](module_12_ZH.html#spikes) 介绍 QK-norm 和 z-loss，[模块 15](module_15_ZH.html#moe) 用混合专家取代 MLP，DeepSeek-V3 除前三个块外都是这样做的；[模块 19](module_19_ZH.html#extend) 把 RoPE 扩展到长上下文。[AI 系列模块 6](../ai/module_06_ZH.html#s5) 推导前置归一化为什么能训练，并确定 SwiGLU 的宽度，[它关于位置的一节](../ai/module_06_ZH.html#s6)介绍正弦位置编码、RoPE、ALiBi 和上下文扩展，并有[一个实验](../ai/module_06_ZH.html#lab2)用数值检验 RoPE；[另一节](../ai/module_06_ZH.html#s9)组装现代的块，包括分组查询注意力和 KV cache。[AI 与大语言模型的数学基础，模块 15](../ai-maths/module_15_ZH.html#rope) 证明 RoPE 的偏移性质，并提供坐标对旋转的交互视图。[AI 系列模块 10](../ai/module_10_ZH.html#s3) 跟随 KV cache 进入推理服务，[AI 系统，模块 8](../ai-systems/module_08_ZH.html#memory) 统计带 RMSNorm 和 SwiGLU 的块为反向传播保存的激活值。[预训练实战，模块 4](../pretrain/module_04_ZH.html#model) 用本课解码器的各个部分、按 GPT-2 small 的形状搭建该系列的 124M 模型，并说明每个部分花费或节省了什么；[该系列的模块 11](../pretrain/module_11_ZH.html#release) 把权重导出为 Hugging Face 的 Llama 格式，由于那里的代码把一个头前后两半中的坐标配成一对，而本课把相邻的坐标配成一对，导出时要重新排列每个头的查询行和键行。[用 Triton 编写 GPU kernel，模块 2](../triton/module_02_ZH.html#norms) 把 RMSNorm 写成 GPU kernel，[该系列的模块 5](../triton/module_05_ZH.html#derive) 推导 RMSNorm 和 SwiGLU 的反向传播，RMSNorm 每行只为反向传播保留 4 字节，而宽度为 768 时 eager 算子要保留 3,076 字节；[它的模块 7](../triton/module_07_ZH.html#online) 和[模块 8](../triton/module_08_ZH.html#variants) 编写带分组查询注意力的 FlashAttention 前向和反向传播，并在 kernel 内部用 RoPE 旋转查询和键，像本课一样把相邻的坐标配成一对。

## 练习 {#exercises}

:::: exercise 带窗口的缓存 {#ex-17-1} ★
Mistral 7B 有 32 层和 8 个宽 128 的键值头，每一层只关注最近的 4,096 个位置，所以它的缓存可以是一个只保留 4,096 个词元的滚动缓冲区（rolling buffer）。在 bf16 下，一个 32,768 个词元的序列在以下三种情况下各需要多少缓存：完整缓存；有 32 个键值头的多头注意力下的完整缓存；滚动缓冲区？把第一种和最后一种，与 Mistral 论文针对 32k 个词元报告的缩减（8 倍）作比较。
::: solution
每个词元增加 $2\times32\times8\times128\times2=131{,}072$ 字节，所以 32,768 个词元占 4,294,967,296 字节，即 4.29 GB。有 32 个键值头时，缓存会是原来的四倍，为 17.2 GB。滚动缓冲区保留 4,096 个词元，占 0.537 GB，只有完整缓存的八分之一（$32{,}768/4{,}096=8$）：正是论文报告的缩减。窗口在任何长度下都给缓存设了上限；分组查询注意力则在每个长度下都把它除以 4。
```check
kvm_ = 2*32*8*128*2
same(kvm_, 131072)
same(kvm_*32768, 4294967296)
rounds(kvm_*32768/Rational(10**9), "4.29")
same(Rational(32, 8), 4)
rounds(4*kvm_*32768/Rational(10**9), "17.2")
rounds(kvm_*4096/Rational(10**9), "0.537")
same(Rational(32768, 4096), 8)
```
:::
::::

:::: exercise 参数持平的 SwiGLU {#ex-17-2} ★★
一个宽度为 5,120 的模型（与 130 亿参数的 Llama 一样）用 SwiGLU 取代宽度为其四倍的 ReLU MLP。求保持参数量不变的隐藏层宽度，然后像 Meta 的代码那样取整，即把 $8d/3$ 截断为整数，再向上取整到 256 的倍数；再像 OLMo 那样，向上取整到 128 的倍数。Llama 的取整方式让每个块增加多少个参数？为什么要取整？
::: solution
$8\times5{,}120/3=13{,}653.33$。截断为 13,653 再向上取整到 256 的倍数，得到 $54\times256=13{,}824$；向上取整到 128 的倍数，得到 $107\times128=13{,}696$。Llama 的宽度对应 $3\times5{,}120\times13{,}824=212{,}336{,}640$ 个参数，而 ReLU MLP 有 $2\times5{,}120\times20{,}480=209{,}715{,}200$ 个：每个块多 2,621,440 个，即 1.25%。取整换来的是速度：当矩阵的维度是硬件处理单位的倍数时，矩阵乘法运行得最快，这就是 OLMo 说它取整是“为了提高吞吐量”的原因。
```check
rounds(Rational(8*5120, 3), "13653.33")
same(floor(Rational(8*5120, 3)), 13653)
same(256*ceiling(Rational(13653, 256)), 13824)
same(54*256, 13824)
same(128*ceiling(Rational(8*5120, 3)/128), 13696)
same(107*128, 13696)
same(3*5120*13824, 212336640)
same(4*5120, 20480)
same(2*5120*20480, 209715200)
same(212336640 - 209715200, 2621440)
rounds(Rational(212336640, 209715200) - 1, "0.0125")
```
:::
::::

:::: exercise 为什么 RoPE 只看到偏移 {#ex-17-3} ★★★
位置 $t$ 处的查询 $q=(q_1,q_2)$ 和位置 $s$ 处的键 $k=(k_1,k_2)$ 分别由旋转矩阵 $R(\varphi)$ 旋转角度 $t\theta$ 和 $s\theta$，该矩阵的两行为 $(\cos\varphi,-\sin\varphi)$ 和 $(\sin\varphi,\cos\varphi)$。证明它们的点积为 $(q\cdot k)\cos\Delta\theta+(q_1k_2-q_2k_1)\sin\Delta\theta$，其中 $\Delta=t-s$，因而两个位置平移同样的量时它不变。如果只旋转查询，会出什么问题？
::: solution
旋转矩阵的转置就是反向旋转，$R(\varphi)^\top=R(-\varphi)$，而且连续旋转时角度相加，所以 $R(t\theta)^\top R(s\theta)=R((s-t)\theta)=R(-\Delta\theta)$。因此分数为 $(R(t\theta)q)^\top R(s\theta)k=q^\top R(-\Delta\theta)k$。记 $\varphi=-\Delta\theta$，
$$
\begin{aligned}
&q^\top R(\varphi)k\\
&=q_1(k_1\cos\varphi-k_2\sin\varphi)\\
&\quad+q_2(k_1\sin\varphi+k_2\cos\varphi),
\end{aligned}
$$
整理后为 $(q\cdot k)\cos\varphi-(q_1k_2-q_2k_1)\sin\varphi$，再代入 $\cos\varphi=\cos\Delta\theta$、$\sin\varphi=-\sin\Delta\theta$ 即得结论。两个位置平移同样的量时，$\Delta$ 不变，分数也就不变。每个旋转后的向量还保持原来的长度，所以分数保持原来的尺度。如果只旋转查询，分数为 $q^\top R(-t\theta)k$，它依赖于查询自身的位置 $t$，而不依赖于到键的距离：绝对位置又回来了，这一性质随之丧失。
```check
q1_, q2s_, k1_, k2s_, t_, s_, th_, sh_ = symbols("q1_ q2s_ k1_ k2s_ t_ s_ th_ sh_", real=True)
def R_(ang_):
    return Matrix([[cos(ang_), -sin(ang_)], [sin(ang_), cos(ang_)]])
qv3_, kv3_ = Matrix([q1_, q2s_]), Matrix([k1_, k2s_])
sc_ = ((R_(t_*th_)*qv3_).T*(R_(s_*th_)*kv3_))[0]
claim_ = (q1_*k1_ + q2s_*k2s_)*cos((t_ - s_)*th_) + (q1_*k2s_ - q2s_*k1_)*sin((t_ - s_)*th_)
same(simplify(expand_trig(sc_ - claim_)), 0)
same(simplify(expand_trig(sc_.subs({t_: t_ + sh_, s_: s_ + sh_}) - sc_)), 0)
same(simplify(R_(t_*th_).T*R_(s_*th_) - R_((s_ - t_)*th_)), zeros(2, 2))
same(simplify((R_(t_*th_)*qv3_).dot(R_(t_*th_)*qv3_) - qv3_.dot(qv3_)), 0)
only_ = ((R_(t_*th_)*qv3_).T*kv3_)[0]
same(simplify(expand_trig(only_ - ((q1_*k1_ + q2s_*k2s_)*cos(t_*th_) + (q1_*k2s_ - q2s_*k1_)*sin(t_*th_)))), 0)
```
:::
::::

## 自测 {#quiz}

```quiz
? 前置归一化的块在哪里做归一化？模型在最后一个块之后又加了什么？
- [ ] 在每次残差相加之后；最后一个块之后什么也不加
- [x] 对每个子层的输入做归一化；在输出层之前加一个最终归一化
- [ ] 只对嵌入做归一化，在第一个块之前
> 残差加法的直连路径上没有归一化。最终归一化在计算 logits 前控制残差流的尺度。

? 使用 RoPE 时，位置 $t$ 处的查询与位置 $s$ 处的键之间的分数依赖于什么？
- [ ] 分别依赖于 $t$ 和 $s$
- [x] 查询、键和 $t-s$
- [ ] 只依赖于 $t-s$，与查询和键无关
> 两个向量各按自己的位置旋转之后，每个坐标对中剩下的只是一个转过两角之差的旋转。

? Llama 3 70B 有 64 个查询头和 8 个键值头。与完整的多头注意力相比，这使什么缩小到八分之一？
- [ ] 注意力分数的浮点运算次数
- [ ] 查询头的个数
- [x] KV cache 以及键和值的投影
> 每个查询头仍要用本组共享的键给每个可见位置打分。
```
