---
title: 现代解码器
part: 6
minutes: 90
needs: 模块 4、5 和 12
lead: 按照 Llama、Mistral、Gemma 和 OLMo 的构造重建模块 5 的解码器，并弄清每处改动换来了什么。
goals:
  - 解释为什么前置归一化不经预热就能训练很深的堆叠，而后置归一化离不开预热，以及 RMSNorm、最终归一化、QK-norm 和软上限各自增加了什么
  - 说明使用旋转位置编码（RoPE）时，注意力分数只通过两个位置之间的距离依赖于它们
  - 在参数量相等的条件下确定 SwiGLU MLP 的宽度（模型宽度为 4,096 时为 11,008），并算出 KV cache 的大小：Llama 3 70B 每个词元 327,680 字节，是完整的多头注意力所需存储的八分之一
---

模块 5 的解码器没有归一化，为每个位置学习一个向量，使用 ReLU MLP，并为每个注意力头配备一个键和一个值：这是 2017 年的 Transformer，精简到一页纸就能写完。Llama、Mistral、Gemma、OLMo 和 DeepSeek 保留了它的骨架，即注意力块和 MLP 块依次把结果加到残差流上，而在五处做了改动：在哪里以及如何对残差流做归一化，位置如何引入，MLP 的非线性，注意力保留多少个键和值，以及偏置、绑定的嵌入和初始化之类的细节。每处改动都保留了解码器的基本计算，并换来了模块 10 到 12 所要求的某样东西：训练时不会发散的深度和学习率，同样计算量下稍好一点的质量，或者推理时更便宜的词元（token）。本课逐一介绍这些改动及其各自的证据，然后在模块 5 的模型中做出这些改动，并重新训练它。

## 归一化与深度 {#norm}

原始的 Transformer 在每次残差相加之后对残差流做归一化，即 $x\leftarrow\mathrm{Norm}(x+F(x))$，其中 $F$ 是注意力子层或 MLP 子层：这就是**后置归一化**（post-norm；Vaswani 等，2017）。Llama 则改为对每个子层的输入做归一化，并注明这一做法借鉴自 GPT-3；Gemma 和第一代 OLMo 也是如此。这就是**前置归一化**（pre-norm），
$$
x\leftarrow x+F(\mathrm{Norm}(x)),
$$
此外在最后一个块和输出层之间还有一次归一化，即**最终归一化**（final norm）。

归一化的位置决定了梯度如何到达靠前的块。在前置归一化中，残差流从嵌入一直通到最终归一化，路上除了加法什么也没有，所以顶部的梯度能毫无衰减地到达每一个块。在后置归一化中，它在每个子层都要穿过一次归一化。Xiong 等（2020）推导了初始化时的梯度：在后置归一化中，最后一层权重的梯度在任何深度下都是 $d\sqrt{\ln d}$ 量级，而在前置归一化中，它按 $1/\sqrt L$ 缩小，其中 $L$ 为层数。输出附近的大梯度从第一步起就遇上大的学习率，会让训练偏离轨道，预热（模块 11）能防止这一点。一个用 Adam 训练、不做预热的后置归一化翻译模型，BLEU 分数（取值 0 到 100）只达到 8.45，而预热 4,000 步时约为 34；前置归一化的模型不做预热就达到了后者的水平。后置归一化的 BERT 在 $3\times10^{-4}$ 的学习率下发散，而前置归一化的 BERT 在这个学习率下完全不预热也能训练。

前置归一化让预热成为一种辅助，而不再是前提：Llama、Llama 2 和 OLMo 2 仍然预热 2,000 步。它的代价是没有任何东西对残差流本身做归一化，所以残差流随深度增长。按 Xiong 等的分析，初始化时，$l$ 层之后残差流长度平方的期望介于 $(1+l/2)d$ 和 $(1+3l/2)d$ 之间，而后置归一化在每个子层之后都把它重置为 $d$。最终归一化在输出层之前把它拉回固定的大小；没有它，logits 会随深度增长。

这些模型用**均方根归一化**（RMSNorm；Zhang 和 Sennrich，2019）做归一化。层归一化（layer normalisation）减去向量的均值，除以它的标准差，再施加可学习的增益和偏置。RMSNorm 去掉了均值和偏置：
$$
\mathrm{RMSNorm}(x)=g\odot\frac{x}{\sqrt{\tfrac1d\sum_jx_j^2+\epsilon}},
$$
其中 $g$ 是由 $d$ 个数组成的可学习增益，$\odot$ 表示逐元素相乘，很小的 $\epsilon$ 用来防止除以零。当均值为零时，除了层归一化的偏置之外，两者完全一致。在一个用于翻译的 Transformer 中，RMSNorm 与层归一化的 BLEU 分数持平，速度快约 7%；而不用任何归一化时，同一个模型根本训练不起来。Llama、Gemma 和 OLMo 2 都使用 RMSNorm。

初始化也必须与之相配。每个块向残差流写入两次，$2L$ 次方差为 $v$ 的独立写入加起来，方差为 $2Lv$，所以有些方案在越深的块中，把向残差流写入的矩阵初始化得越小：OLMo 2024 年 4 月的模型在第 $\ell$ 个块中，以标准差 $1/\sqrt{2d\ell}$ 抽取注意力的输出矩阵和 MLP 的最后一个矩阵。OLMo 2 放弃了这种做法，对每个参数都使用 0.02 的标准差，因为他们发现这样激活值和梯度在不同深度上能更好地保持大小；DeepSeek-V3 通篇使用 0.006；而 PaLM 以标准差 1 抽取嵌入，因为不会对嵌入做归一化。目前还没有公认的方案。

模块 12 中的不稳定性带来了更多的归一化。OLMo 2 采用了模块 12 中的 QK-norm，即对查询和键施加 RMSNorm，使注意力 logits 只能通过归一化的增益增大，还采用了模块 12 中的 z-loss。它还把归一化挪到了子层的输出上，即 $x\leftarrow x+\mathrm{Norm}(F(x))$，这仍然让残差流自身的路径上没有归一化；Gemma 2 则对每个子层的输入和输出都做归一化。Gemma 2 还给 logits 加**软上限**（soft-capping），把 logit $z$ 替换为 $c\tanh(z/c)$：$|z|$ 较小时它接近 $z$，而且永远不会超过 $c$；注意力分数取 $c=50$，输出 logits 取 $c=30$。每一种手段都约束了一个在模块 12 中失控过的量。

::: example RMSNorm 与不断增长的残差流
取 $x=(1,3,-1,5)$。它的均值为 2，均方为 $(1+9+1+25)/4=9$，所以增益为 1 的 RMSNorm 把它除以 3，得到 $(0.333,1,-0.333,1.667)$。层归一化先减去均值，得到 $(-1,1,-3,3)$，其标准差为 $\sqrt5\approx2.236$，结果为 $(-0.447,0.447,-1.342,1.342)$：这正是中心化之后的向量的 RMSNorm。两者都不理会尺度。$10x$ 给出同样的输出，所以位于任何一种归一化之后的子层只能看到残差流的方向。现在把长度平方为 $d$ 的残差流送入一个 32 层的前置归一化堆叠，这是 Llama 2 7B 的深度。按 Xiong 等的界，初始化时，最后一层之后它的长度平方的期望介于 $17d$ 和 $49d$ 之间：残差流的长度变为原来的 4.1 到 7 倍，最终归一化会把这个倍数除掉。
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

注意力本身不理会顺序：把键和值一起重新排列，每个查询的输出都保持不变。模块 5 给每个词元的嵌入加上一个为其位置学习的向量，这些向量组成一张 $T\times d$ 个数的表。这张表要花费参数，GPT-2 small 的 1,024 个位置要 786,432 个（模块 4），而且它没有为位置 $T+1$ 准备任何东西。原始的 Transformer 则改为加上固定的**正弦**（sinusoidal）向量：在位置 $t$，$d$ 个维度中的第 $i$ 个坐标对存放 $\sin(t\omega_i)$ 和 $\cos(t\omega_i)$，其中 $\omega_i=10{,}000^{-2i/d}$，所以波长（wavelength）从 $2\pi$ 个位置一直到将近 $10{,}000\times2\pi$ 个位置。可学习的位置向量效果同样好，BLEU 分数为 25.7，而正弦向量为 25.8；但 Vaswani 等希望正弦向量能外推到比训练中见过的任何序列都长的序列上。它们几乎做不到：Press 等（2021）发现，这样的模型无法外推到超出其训练长度几十个词元以外。

**旋转位置编码**（rotary position embedding，RoPE；Su 等，2021）不往嵌入上加任何东西。在每个注意力层中，它在投影之后把每个由 $d_h$ 个数（即一个头的宽度）组成的查询和键分成 $d_h/2$ 个坐标对，并把位置 $t$ 处向量的第 $i$ 对旋转角度 $t\theta_i$，其中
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
其中 $\Delta=t-s$（练习 17.3）。位置只通过两者之差进入分数：把两个位置一起平移，分数纹丝不动。值不旋转，所以位置决定查询看向哪里，但不决定它取回什么。旋转保持长度，所以分数保持原来的尺度，而且 RoPE 没有需要学习的参数。

快的坐标对，即 $i$ 较小的那些，区分相邻的位置；慢的坐标对在几千个词元内也转不了多少，用来区分相距很远的位置。第 $i$ 对每 $2\pi/\theta_i$ 个位置转一圈，这就是它的波长；波长超过训练长度的坐标对，在训练中从未转满一圈。当模型读入的文本比训练时更长时，出问题的正是这些从未见过的角度，这是模块 19 的主题。Meta 把 Llama 3 的基数提高到 500,000，“以更好地支持更长的上下文”；OLMo 2 也把基数从 10,000 提高到同样的值。

**线性偏置注意力**（ALiBi；Press 等，2021）也不加任何向量。它从每个注意力分数中减去一个与距离成正比的惩罚 $m(t-s)$，每个头有固定的斜率 $m$：八个头时为 $1/2,1/4,\dots,1/256$。一个 13 亿参数的模型在 1,024 个词元上训练、在 2,048 个词元上运行，困惑度与在 2,048 个词元上训练的正弦位置编码模型持平，而且训练速度快 11%。PaLM、Llama、Gemma 和 OLMo 使用 RoPE。

::: example 一个坐标对上的 RoPE
取最快的坐标对 $\theta=1$，查询 $q=(1,0)$，键 $k=(1,1)$，它们旋转前的分数为 1。查询在位置 5、键在位置 3 时，公式给出 $\cos2+\sin2\approx0.493$。在位置 9 和 7 时结果相同；键在查询之前三个位置，即位置 6 和 3 时，结果为 $\cos3+\sin3\approx-0.849$。Llama 的头宽为 128，所以它最慢的坐标对 $i=63$ 有 $\theta=10{,}000^{-126/128}\approx1.15\times10^{-4}$，约每 54,410 个位置转一圈；在 Llama 3 的基数 500,000 下，约每 256 万个位置转一圈。在本课的玩具模型中，$d_h=32$，上下文为 16 个词元：在整个上下文中，最慢的坐标对只转过 $15\times10{,}000^{-30/32}\approx0.0027$ 弧度，所以只有较快的坐标对携带位置信息。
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

模块 5 的 MLP 计算 $\mathrm{ReLU}(xW_1)W_2$，带偏置。**门控 MLP**（gated MLP）计算输入的两个投影并把它们逐元素相乘，其中一个先经过非线性函数。**SwiGLU**（门控线性单元；Shazeer，2020）用 $\mathrm{SiLU}(z)=z\,\sigma(z)$ 作门控，其中 $\sigma$ 是 sigmoid 函数：
$$
\mathrm{MLP}(x)=\big(\mathrm{SiLU}(xW_1)\odot xW_3\big)W_2.
$$
这是三个矩阵而不是两个，所以为了保持参数量和计算量不变，隐藏层宽度要缩小三分之一，从 $4d$ 变为 $\tfrac83d$。Shazeer 在 T5 的模型中，以相同的参数量和计算量比较了各种门控。训练 524,288 步之后，留出文本上的对数困惑度（log-perplexity），即每词元的交叉熵，用 ReLU 时为 1.677，用 SwiGLU 时为 1.636，用以 GELU 作门控的 GEGLU 时为 1.633。他表示“无法解释为什么这些架构似乎有效”。PaLM、Llama 和 OLMo 使用 SwiGLU，Gemma 使用 GEGLU。

这个宽度会为了适应硬件而取整。Llama 保留 $4d$ 的三分之二，Meta 的代码再把它向上取整到 256 的倍数：在宽度为 4,096 的 Llama 2 7B 中为 11,008。OLMo 取整到 128 的倍数，得到的也是 11,008。Llama 3 的 MLP 比参数持平所需的更宽：在 80 亿和 700 亿参数时是模型宽度的 3.5 倍，在 4,050 亿参数时是 3.25 倍。

生成一个词元时，每一层的注意力都需要之前每个词元的键和值。每一步都重新计算它们是浪费，所以把它们保存下来：这就是 **KV cache**（key-value cache）。每个词元在其中占
$$
2\,L\,h_{kv}\,d_h\ \text{个数}
$$
其中 $L$ 为层数，每层有 $h_{kv}$ 个宽度为 $d_h$ 的键值头，因子 2 分别计入键和值；在 bf16 下每个数占 2 字节（模块 12）。每一步解码都要读取全部缓存，所以它的大小限制了 batch 和上下文，而且限制生成速度的主要是加载它，而不是算术运算（Shazeer，2019）。在多头注意力中 $h_{kv}=h$。

**多查询注意力**（multi-query attention；Shazeer，2019）保留 $h$ 个查询头，但只给它们一个键头和一个值头共用，缓存因此只有原来的 $h$ 分之一。在他的翻译模型中，按 batch 解码时，多头注意力每个词元耗时 46 微秒，多查询注意力耗时 3.8 微秒，而对数困惑度从 1.424 升到 1.439。**分组查询注意力**（grouped-query attention；Ainslie 等，2023）把查询头分成 $h_{kv}$ 组，每组共用一个键头和一个值头：分成一组就是多查询注意力，分成 $h$ 组就是多头注意力。一个由多头注意力的 T5-XXL 转换而来、再用其预训练量的 5% 继续训练的模型，用八组时在七项任务上平均得 47.1 分，而多头注意力为 47.2，多查询注意力为 46.6；每个样本耗时 0.28 秒，而后两者分别为 1.51 秒和 0.24 秒。Llama 2 在 300 亿参数规模上的比较得出了一致的结论：八个键值头在大多数任务上与多头注意力持平，平均而言胜过多查询注意力；而在另两种模型仍能运行的 batch 大小下，多头注意力的模型已经内存不足。Llama 2 的 34B 和 70B 模型使用分组查询注意力，Llama 3 在每种规模下都有 8 个键值头，Mistral 7B 的 32 个查询头配 8 个键值头，Gemma 2 让每两个查询头共用一个键值头。分组查询注意力缩小了缓存以及键和值的投影，但每个查询头仍要给每个键打分，所以打分的浮点运算次数不变（AI 系列模块 6）。DeepSeek-V2 和 V3 更进一步，采用多头潜在注意力（multi-head latent attention），它为每个词元在每一层缓存一个压缩后的向量：在 DeepSeek-V3 中是 512 个数，外加一个携带 RoPE 的 64 维键。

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
Llama 3 70B 有 $L=80$ 层和 8 个键值头，每个宽 $8{,}192/64=128$。在 bf16 下，每个词元给缓存增加 $2\times80\times8\times128\times2=327{,}680$ 字节。如果它的 64 个查询头各配一个键头和值头，每个词元就要增加 2,621,440 字节，是前者的八倍。一个 8,192 个词元的序列占 2.68 GB（多头注意力时为 21.5 GB），由 32 个这样的序列组成的 batch 占 85.9 GB（多头注意力时为 687 GB）。Llama 3 405B 每个词元存储 516,096 字节，比使用完整多头注意力的 Llama 2 7B 的 524,288 字节还少。DeepSeek-V3 在其 61 层的每一层为每个词元缓存 $512+64=576$ 个数，共 35,136 个；而在 128 个宽 128 的头上使用完整的多头注意力时为 1,998,848 个：前者只有后者的 57 分之一。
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

::: compute 重建模块 5 的模型
在模块 5 的设置下训练模块 5 的双块模型：保持原样、每次只加一处改动，以及三处改动全加。设置为学习率 $3\times10^{-3}$ 的 AdamW，训练 1,000 步，每步 32 个序列，batch 相同。前置归一化在每个子层之前放一个带可学习增益的 RMSNorm，并在输出层之前放一个最终的 RMSNorm。RoPE 用基数 10,000，通过旋转查询和键来取代位置表。SwiGLU 把宽度为 64 的 ReLU MLP 换成宽度为 43、不带偏置的门控 MLP。另外训练有和没有前置归一化的单块模型。然后给归一化施加压力：四个块，以 0.03 的学习率（模块 5 的十倍）训练 300 步，分别不用归一化、用后置归一化、用后置归一化并在全部 300 步上预热，以及用前置归一化。模块 5 的块被拆成两半，使归一化可以包住每个子层，参数的名字记录了架构；其余部分就是模块 5 的代码，只是权重的梯度改用一次矩阵乘法代替 einsum，这样更快。只有一个头时，模型无法共享键和值。在这些训练之前，RMSNorm、RoPE 和 SwiGLU 的手写梯度已经像模块 5 检验它自己的梯度那样，用有限差分检验过。
```python
import math
import os
import random

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")    # before NumPy loads: small matrices run best on one thread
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
    starts = rs.integers(0, len(ids) - T - 1, size)
    return np.stack([ids[s:s + T] for s in starts]), np.stack([ids[s + 1:s + T + 1] for s in starts])


n_held = (len(test_ids) - 1) // T
HX, HY = test_ids[:n_held * T].reshape(n_held, T), test_ids[1:n_held * T + 1].reshape(n_held, T)
verbs = [[index[pair[number]] for pair in VERBS] for number in (0, 1)]


def held_out_bits(p):                                 # positions with at least 8 tokens of context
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
Module 5             19,233 parameters: 5.070  2.807  2.520  2.479; 0.996
+ pre-norm           19,393 parameters: 5.689  2.914  2.810  2.500; 0.944
+ RoPE               18,721 parameters: 5.053  2.616  2.529  2.478; 0.994
+ SwiGLU             19,105 parameters: 5.044  2.733  2.540  2.480; 0.986
all three            18,753 parameters: 5.632  2.584  2.510  2.474; 0.985
one block            10,945 parameters: 5.041  2.854  2.573  2.512; 0.500
one block + pre-norm 11,041 parameters: 5.637  2.917  2.598  2.491; 0.915
four blocks, learning rate 0.03, 300 steps; held-out bits after 0, 100 and 300 steps,
and the highest training loss of the run
Module 5, no norm  5.372  2.687  2.575; highest 12.67 at step 3
post-norm          5.972  4.595  4.589; highest 6.35 at step 168
post-norm, warmup  5.972  2.654  2.819; highest 6.05 at step 1
pre-norm           6.041  2.980  2.607; highest 5.99 at step 1
```
:::

在模块 5 的设置下，这些改动几乎没有影响，也不可能有多大影响：模块 5 的双块模型最终只比熵下限高 0.014 比特。五种双块变体最终彼此相差不到 0.026 比特，从三处改动全加的 2.474 到只加前置归一化的 2.500；除了只加前置归一化的那一种，其余都在 near 短语之后把 0.985 或更多的动词概率放在正确的单复数上。换一个随机种子，这样的损失会变动约百分之一比特（模块 5），而用其他种子训练时，各变体的排序发生了变化，所以这张表并不能给它们排名。有两个规律在这些训练中都成立。RoPE 起初学得更快，100 步后比位置表领先 0.191 比特，大概是因为相对位置内建在它的分数之中，而不必从一张随机的表中学出来。前置归一化则起步落后：训练前为 5.689 比特，而原模型为 5.070；100 步后为 2.914 比特，而原模型为 2.807。

起步慢源于模块 5 的初始权重，它们是为没有归一化的模型选的。它的嵌入很小，标准差为 0.1，而前置归一化的子层读入归一化后的输入，写出的输出要大好几倍，所以起初词元自身的嵌入在残差流中只占一小部分；而且最终归一化交给未经训练的输出层的残差流比模块 5 的大好几倍，这让训练前的损失升高。在进一步的训练中，把向残差流写入的矩阵（注意力的输出矩阵和 MLP 的最后一个矩阵）初始化得小几倍，消除了大部分差距；把每个子层之前的归一化增益调小也有同样的效果；把嵌入初始化得更大则不行。架构的改变可能要求初始化也随之改变。

单块模型上的效果最大。按模块 5 原来的样子，单个块在 near 短语之后把动词概率平均分给两种单复数，即 0.500；加上前置归一化后，它把 0.915 放在正确的那一个上，最终损失低 0.021 比特，为 2.491。模块 5 指出，单个块只是学得慢，并非学不会，而归一化加快了它的学习。在进一步的训练中，换用其他种子时这一点依然成立；单独加 RoPE 或 SwiGLU 时，单块模型仍停留在随机猜测水平；只对注意力的输入做归一化就起了大部分作用。一个可能的原因是注意力加到残差流上的量的大小，下面的例题会算出它。把模块 5 单块模型的注意力输出乘以七（这是它在归一化之后的大小），在试过的每个种子下都能让这个块学会主谓一致；而把它的分数乘以五十，很少能做到；把前置归一化块的分数除以五十，也没能阻止它学会。这个实验并不能证明其中的机制。

压力测试显示了归一化的用途。在十倍于模块 5 的学习率下，没有归一化的模型的训练损失在第 3 步跳到 12.67 比特，远高于它训练前的 5.372 比特，随后才恢复。不预热的后置归一化模型始终没能超越词频：100 步后停在 4.595 比特，300 步后为 4.589 比特，与一元模型的 4.586 比特（模块 1）相差不到 0.003。在全部 300 步上预热时，它学了起来，在第 100 步达到 2.654 比特；在这次训练中，随着学习率上升，它退回到 2.819，不过用其他大多数种子时它会持续改善。前置归一化完全不预热，损失也从未超过第一步的值：这就是 Xiong 等的发现的缩影。它并没有更快：最终为 2.607 比特，落后于没有归一化的模型的 2.575；用其他种子时落后得更多，最多达半个比特。宽度为 32 的四个块没有归一化也能存活，而 Zhang 和 Sennrich 的翻译 Transformer 没有归一化时根本训练不起来。

这个玩具模型只能说明到这里。它只有 19,233 个参数，离熵下限只有 0.014 比特，能显示归一化对稳定性的作用，却不能显示归一化、RoPE 或 SwiGLU 对一个数十亿参数的模型价值几何。那方面的证据是上文引用的大规模研究。

::: example 注意力的输出起初有多大
在模块 5 的模型中，词元的嵌入和它所在位置的向量，各元素的标准差都是 0.1，所以残差流起初各元素的方差为 $0.1^2+0.1^2=0.02$，标准差约为 0.14。值的每个元素是 $d$ 个乘积之和，每个乘积是残差流的一个元素乘以一个方差为 $1/d$ 的权重，所以它的方差大致相同。注意力对值取平均，它的输出矩阵保持它们的尺度，所以第一个块的注意力加到残差流上的量，各元素不比嵌入的大，在对许多位置取平均时还更小。在 RMSNorm 之后，残差流各元素的均方根为 1，所以值的标准差为 1，约大七倍，而旁边的嵌入仍是 0.14。分数增长得更多：一个分数是查询和键的元素的 $d$ 个乘积之和再除以 $\sqrt d$，所以它的标准差约等于残差流的方差，在模块 5 中为 0.02，在归一化之后约为 1，大了五十倍。上面进一步的训练指向的是七倍这个因子，而不是五十倍。
```check
sig2_ = Rational(1, 10)**2 + Rational(1, 10)**2
same(sig2_, Rational(2, 100))
rounds(sqrt(sig2_), "0.14")
rounds(1/sqrt(sig2_), "7")
same(1/sig2_, 50)
rounds(Rational(2479, 1000) - Rational(24648, 10000), "0.014")
same(Rational(2512 - 2491, 1000), Rational(21, 1000))
same(Rational(2500 - 2474, 1000), Rational(26, 1000))
same(Rational(2807 - 2616, 1000), Rational(191, 1000))
same(Rational(4589 - 4586, 1000), Rational(3, 1000))
same(Rational(3, 100)/Rational(3, 1000), 10)
holds(min(Rational(996, 1000), Rational(994, 1000), Rational(986, 1000), Rational(985, 1000)) >= Rational(985, 1000))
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
> 残差流自身的路径上没有归一化，它随深度增长；最终归一化在计算 logits 之前把它拉回固定的大小。

? 使用 RoPE 时，位置 $t$ 处的查询与位置 $s$ 处的键之间的分数依赖于什么？
- [ ] 分别依赖于 $t$ 和 $s$
- [x] 查询、键和 $t-s$
- [ ] 只依赖于 $t-s$，与查询和键无关
> 两个向量各按自己的位置旋转之后，每个坐标对中剩下的只是一个转过两角之差的旋转。

? Llama 3 70B 有 64 个查询头和 8 个键值头。与完整的多头注意力相比，这使什么缩小到八分之一？
- [ ] 注意力分数的浮点运算次数
- [ ] 查询头的个数
- [x] KV cache 以及键和值的投影
> 每个查询头仍要给每个键打分；共享的只是存储下来的键和值，以及产生它们的矩阵。
```
