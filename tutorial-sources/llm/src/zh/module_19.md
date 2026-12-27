---
title: 序列与长上下文
part: 6
minutes: 90
needs: 模块 4 和 12；RoPE 见模块 17
lead: 不浪费计算地把文档变成训练序列，并把模型扩展到比它大部分训练所见长得多的上下文。
goals:
  - 把文档打包成序列，并算出填充、截断和跨文档注意力各自的代价
  - 解释为什么长上下文放在训练的后期，并找出在训练中从未转满一圈的 RoPE 坐标对：宽度为 128、基数为 10,000 的头在 4,096 个词元下，64 对中有 18 对
  - 比较位置插值、更大的 RoPE 基数和 YaRN，并用大海捞针测试、RULER 和按位置的损失检验长上下文模型
---

模块 5 的模型在从一条句子流中切出的 16 个词元（token）的窗口上训练。真实的语料是一批文档，短的只有几行，长的有一本书那么长；真实的训练必须决定那个玩具模型可以不管的问题：文档如何变成训练序列，序列有多长，以及模型如何学会使用比它大部分训练所见长得多的上下文。Llama 3 405B 先在长度为 8,192 的序列上训练了 15.6 万亿个词元，然后在分六个阶段延长到 128K 个词元（131,072 个）的序列上训练了约 8,000 亿个词元。DeepSeek-V3 先在长度为 4K 的序列上训练了 14.8 万亿个词元，然后分两个各 1,000 步的阶段，把序列扩展到 32K 和 128K。本课解释训练为什么要这样安排，以及每种选择的代价。

## 构建序列 {#packing}

一个 batch 是一个 $B$ 行、每行 $T$ 个词元的数组，而文档长短不一。**填充**（padding）让每篇文档独占若干行，把长于 $T$ 的文档分布在几行上，并用填充词元补满它最后一行的剩余部分，这些位置不计入损失。模型仍然要在填充上计算。Krell 等（2021）发现，在长度 512 下，BERT 的 Wikipedia 预训练数据中有 50% 的词元是填充，即使 BERT 的预处理已经把句子打包在一起也是如此，所以跳过填充能让吞吐量翻倍。**打包**（packing）则把几篇文档放进同一行。它最简单的形式是**拼接**（concatenation）：把文档连成一条流，每篇后面跟一个**文本结束词元**（end-of-text token），即 `<|endoftext|>` 这样的哨兵词元，再把这条流切成长度为 $T$ 的行。这样不浪费任何计算，而文本结束词元标出了一篇文档在哪里结束、下一篇从哪里开始。

拼接有两种代价。第一种是**截断**（truncation）：跨在两行边界上的文档被切成两段，第二段在训练时没有第一段作为上下文。长于 $T$ 的文档无论如何都要切开，但拼接还会切开恰好跨在边界上的短文档。**最佳适应打包**（best-fit packing；Ding 等，2024）只切开长于 $T$ 的文档，切成每段至多 $T$ 个词元，然后从最长的一段开始，把每段放进已开的行中仍能容纳它、剩余空间最少的那一行：这就是装箱问题（bin packing）的最佳适应递减（best-fit decreasing）启发式算法。大多数文档都很短，所以小文档会填满空隙。在一个网页语料和一个代码语料上，最佳适应打包所需的行数最多比拼接多 0.01%。用这种方式打包、在 2,048 或 8,192 个词元的行上训练的 70 亿和 130 亿参数模型，表现比用拼接时更好：按相对值计，阅读理解最多提升 4.7%，遵循给定上下文最多提升 16.8%；代码模型的未定义名称错误（一种幻觉）最多减少 58.3%。

第二种代价是**跨文档注意力**（attention across documents）。在打包好的一行中，因果掩码让每个词元关注它之前的所有内容，包括这一行中排在前面的无关文档。一行 $T$ 个词元有 $T(T+1)/2$ 个因果查询-键对：每个查询与它自身以及之前的每个键配对。如果这一行装着长度为 $\ell_1,\dots,\ell_k$ 的文档片段，那么片段内部的对共有 $\sum_j\ell_j(\ell_j+1)/2$ 个，所以连接两篇文档的对所占的比例为
$$
1-\frac{\sum_j\ell_j(\ell_j+1)}{T(T+1)}.
$$
**文档掩码**（document mask）是一种块对角的因果掩码，它去掉这些对：每个词元只看到它所在文档中之前的词元。RoPE 的分数只依赖于偏移，所以使用 RoPE 时，加了掩码的一行所算的，恰好就是每篇文档单独计算的结果，Ding 等就是这样训练的；使用可学习的位置嵌入时，位置还必须在每篇文档处重新开始计数，Krell 等对 BERT 就是这样做的。关于这种掩码的证据并不一致。Llama 3 团队发现，它在标准预训练中影响有限，但在用很长的序列继续预训练时很重要。Zhao 等（2024）用 1,500 亿个词元训练了 13 亿参数的模型：加上掩码后，留出文本上的平均困惑度在 2,048 个词元的行上从 9.17 降到 8.41，在 8,192 个词元的行上从 9.07 降到 8.08，代价是在他们的实现中吞吐量降低了 4%。DeepSeek-V3 像 Ding 等那样打包文档，但不屏蔽文档之间的注意力。

::: example 五篇文档，每行八个词元
Ding 等用五篇文档来说明打包，它们分别有 14、7、5、2 和 3 个词元，每行 $T=8$。填充需要六行：长文档占两行，其余每篇各占一行；48 个槽位装 31 个词元，其中 17 个，即 35.4%，是填充。拼接只需要 $\lceil31/8\rceil=4$ 行，却切开了三篇文档：14 个词元的那篇，没有哪一行装得下它；还有 7 个和 5 个词元的两篇，它们跨在行边界上。最佳适应打包把长文档切成 8 和 6，再依次放置 8、7、6、5、3 和 2 这几段：前四段各开一行，3 放进装着 5 的那一行，这是唯一放得下它的一行，2 放进装着 6 的那一行。得到的行是 (8)、(7)、(6, 2) 和 (5, 3)：四行，一个槽位的填充，只有长文档被切开。如果没有文档掩码，(6, 2) 这一行有 $8\times9/2=36$ 个因果对，其中 $6\times7/2+2\times3/2=24$ 个位于同一篇文档之内，所以它有三分之一的对连接两篇文档。
```check
docs_ = [14, 7, 5, 2, 3]
same(sum(docs_), 31)
same(sum(ceiling(Rational(n_, 8)) for n_ in docs_), 6)
same(6*8 - 31, 17)
rounds(Rational(17, 48), "0.354")
same(ceiling(Rational(31, 8)), 4)
starts_ = [sum(docs_[:j_]) for j_ in range(5)]
same([n_ for s_, n_ in zip(starts_, docs_) if s_//8 != (s_ + n_ - 1)//8], [14, 7, 5])
def best_fit_rows_(items_, T_):
    chunks_ = []
    for n_ in items_:
        chunks_ += [T_]*(n_//T_) + ([n_ % T_] if n_ % T_ else [])
    rows_ = []
    for n_ in sorted(chunks_, reverse=True):
        fits_ = [r_ for r_ in rows_ if T_ - sum(r_) >= n_]
        if fits_:
            min(fits_, key=lambda r_: T_ - sum(r_)).append(n_)
        else:
            rows_.append([n_])
    return rows_
same(best_fit_rows_(docs_, 8), [[8], [7], [6, 2], [5, 3]])
same(4*8 - 31, 1)
same(8*9//2, 36)
same(6*7//2 + 2*3//2, 24)
same(Rational(36 - 24, 36), Rational(1, 3))
```
:::

## 扩展上下文 {#extend}

为什么不从一开始就在长序列上训练？模块 4 统计过注意力自身的计算量：一个能看到 $t$ 个词元的位置，在前向传播中要为打分和加权求和花费约 $4Ldt$ 次浮点运算，在长度为 $T$ 的因果序列上平均为每个词元 $2LTd$ 次，而权重的开销为 $2N\approx24Ld^2$ 次。因此，注意力在前向浮点运算中所占的比例为
$$
\frac{2LTd}{24Ld^2+2LTd}=\frac{T}{12d+T},
$$
它随 $T$ 增长，直到注意力占据主导。Llama 3 的论文把这种增长作为它只在最后才用长序列训练的原因。Xiong 等（2023）计算了这种顺序能省下多少。一个 70 亿参数的模型始终在 32,768 个词元的序列上训练，用了 $3.78\times10^{22}$ 次浮点运算；另一个模型在同样多的词元中，前 80% 用 4,096 个词元的序列训练，其余用 32,768 个词元的序列训练，少用了 40% 的浮点运算，并在三个验证集上达到了相同或略低的困惑度。他们的统计把 $T\times T$ 分数矩阵的每个元素都算在注意力的账上，即上面因果计数的两倍，于是每个词元的成本与 $6d+T$ 成正比；若按上面的计数，即模型宽度为 4,096 时的 $12d+T$，节省将是 28%。激活值也随 $T$ 增长（模块 12）。为了把每个 128K 的序列装进内存，Llama 3 用上下文并行（context parallelism）把它拆分到 16 块 GPU 上：把序列切成 32 段，让 GPU $i$ 处理第 $i$ 段和第 $31-i$ 段，一段靠前、一段靠后；这样能均衡工作量，因为在因果掩码下，靠后的词元要关注更多的键。
```check
rounds(Rational(2270, 3783), "0.60")
d7_ = 4096
same(Rational(8, 10)*Rational(6*d7_ + 4096, 6*d7_ + 32768) + Rational(2, 10), Rational(6, 10))
rounds(1 - Rational(8, 10)*Rational(12*d7_ + 4096, 12*d7_ + 32768) - Rational(2, 10), "0.28")
same(2*16, 32)
```

::: example 8K 和 128K 下的注意力
宽度为 $d=4{,}096$（即 Llama 3 8B 的宽度）的解码器，在 $T=8{,}192$ 时把每个词元前向浮点运算的 $8{,}192/(49{,}152+8{,}192)=1/7\approx14.3\%$ 花在注意力上，在 $T=131{,}072$ 时则为 $131{,}072/(49{,}152+131{,}072)\approx72.7\%$。在较长的长度下，一个词元的成本是原来的 $180{,}224/57{,}344\approx3.14$ 倍。Llama 3 8B 的分组查询注意力和更宽的 MLP 使它的参数量偏离 $12Ld^2$，所以这些比例只是估计。
```check
d8_ = 4096
same(12*d8_, 49152)
same(Rational(8192, 12*d8_ + 8192), Rational(1, 7))
rounds(Rational(8192, 12*d8_ + 8192), "0.143")
rounds(Rational(131072, 12*d8_ + 131072), "0.727")
same(12*d8_ + 131072, 180224)
same(12*d8_ + 8192, 57344)
rounds(Rational(180224, 57344), "3.14")
```
:::

位置带来了第二个问题。模块 17 介绍了旋转位置编码（rotary position embedding，RoPE；Su 等，2021）。在每个注意力层内部，宽度为 $d_h$ 的头的查询和键被分成 $d_h/2$ 个坐标对，第 $i$ 对在位置 $t$ 处旋转角度 $t\theta_i$，其中
$$
\theta_i=b^{-2i/d_h},\qquad i=0,\dots,d_h/2-1,
$$
$b$ 为基数（base），在原始论文中取 10,000。于是，位置 $t$ 处的查询与位置 $s$ 处的键之间的分数只通过角度 $(t-s)\theta_i$ 依赖于位置。第 $i$ 对每 $\lambda_i=2\pi/\theta_i$ 个词元转一圈，这就是它的**波长**（wavelength）：从第 0 对的 $2\pi\approx6.28$ 个词元，到最后一对的 $2\pi b^{1-2/d_h}$ 个词元；对宽度为 128、基数为 10,000 的头，后者为 54,410 个词元。

在 $T$ 个词元的序列上训练的模型，见到的偏移从 0 到 $T-1$。波长短于 $T$ 的坐标对在训练中已经转满一圈，见过所有角度。波长更长的坐标对只见过从 0 到 $(T-1)\theta_i$ 的一段弧，更长的偏移则会让它转到模型从未见过的角度。Chen 等（2023）展示了这样的后果。在 2,048 个词元上训练的 LLaMA 7B，在 4,096 个词元及更长的长度上困惑度超过 1,000，他们称之为与未经训练的模型相当。直接在更长的序列上训练，见效很慢：在 8,192 个词元上训练 10,000 步之后，模型能找回藏在无关文本中的密钥（passkey）的最远距离，只从 2,048 个词元增加到 2,560 个。

::: example 哪些坐标对转不满一圈
宽度为 $d_h=128$ 的头有 64 个坐标对。基数为 10,000 时，第 $i$ 对的波长为 $2\pi\times10{,}000^{i/64}$；当 $10{,}000^{i/64}>4{,}096/2\pi\approx651.9$，即 $i>64\log651.9/\log10{,}000\approx45.03$ 时，它长于 $T=4{,}096$。第 45 对每 4,080 个词元转一圈，第 46 对每 4,712 个词元转一圈，所以第 46 到 63 对，即 64 对中的 18 对，在训练中从未转满一圈。最慢的第 63 对至多转到 $4{,}095\,\theta_{63}\approx0.473$ 弧度，约 27°。如果在 131,072 个词元上运行，它会转过 15.1 弧度，即 2.4 圈，而它经过的角度大多是新的。
```check
rounds(4096/(2*pi), "651.9")
rounds(64*log(4096/(2*pi))/log(10000), "45.03")
rounds(2*pi*10000**Rational(45, 64), "4080")
rounds(2*pi*10000**Rational(46, 64), "4712")
rounds(2*pi*10000**Rational(63, 64), "54410")
holds(2*pi*10000**Rational(45, 64) < 4096)
holds(2*pi*10000**Rational(46, 64) > 4096)
same(63 - 46 + 1, 18)
th63_ = 10000**Rational(-63, 64)
rounds(4095*th63_, "0.473")
rounds(4095*th63_*180/pi, "27")
rounds(131071*th63_, "15.1")
rounds(131071*th63_/(2*pi), "2.4")
```
:::

有三种补救方法改变长序列产生的角度，每种之后都要在新的长度上训练。

- **位置插值**（position interpolation；Chen 等，2023）为了在长度 $T'$ 上运行，把每个位置除以扩展因子 $\kappa=T'/T$（论文中把它记作 $s$，而本课用这个字母表示键的位置）。最大偏移 $T'-1$ 变为 $(T'-1)/\kappa$，小于 $T$，所以角度保持在训练覆盖过的范围之内。代价是分辨率：相邻词元现在只相隔 $1/\kappa$，所以每个坐标对，包括最快的那一对，每个词元转过的角度都小了 $\kappa$ 倍。Chen 等用 1,000 步训练把 LLaMA 模型从 2,048 个词元扩展到最多 32,768 个。扩展到 8,192 时，LLaMA 7B 在书籍（PG-19）上的困惑度在任何训练之前为 16.10，训练 200 步后为 7.12，已经低于原模型在 2,048 下的 7.20；而且训练 200 步后，它能在窗口中的任何位置找到密钥。在原来的窗口之内，扩展后的模型略有损失：扩展到 8,192 的模型在标准基准上最多下降 2%。Peng 等（2023）报告说，此前用插值做的微调只能达到约 $\kappa=8$，再往上模型的输出就开始退化。
- **更大的基数**让各坐标对减慢的程度各不相同。把 $b$ 提高到 $b'$，会让 $\theta_i$ 乘以 $(b/b')^{2i/d_h}$：第 0 对保持 $\theta_0=1$，而最慢的一对减慢将近 $b'/b$ 倍。Xiong 等把基数从 10,000 提高到 500,000，并在 4,000 亿个词元上继续预训练 Llama 2，7B 和 13B 模型用 32,768 个词元的序列，34B 和 70B 模型用 16,384 个词元的序列。在他们的比较中，这种方法比位置插值效果更好，而基数的具体取值影响不大。练习 19.3 展示这一改变对角度有什么影响。Llama 3 从预训练一开始就使用 500,000 的基数，理由是 Xiong 等发现它在 32,768 个词元以内有效。
- **YaRN**（Peng 等，2023）按各坐标对在训练长度内转过的圈数 $r_i=T/\lambda_i$ 给它们分类。$r_i<1$ 的坐标对像位置插值那样按 $\kappa$ 插值；$r_i>32$ 的坐标对已经多次见过所有角度，保持不变；介于两者之间的坐标对采用一种随 $r_i$ 线性变化的混合。作者是针对 Llama 模型选定这两个阈值的。YaRN 还把注意力 logits 除以温度 $\tau$，作者在 LLaMA 模型上把它拟合为 $\sqrt{1/\tau}=0.1\ln\kappa+1$。用这种方法，先取 $\kappa=16$ 在书籍的 64K 词元片段上微调 400 步，再取 $\kappa=32$ 微调 200 步，Llama 2 7B 在长篇数学文档上的困惑度一直下降到 131,072 个词元，即其训练长度的两倍，最终达到 2.37。

真实的训练分阶段扩展，模块 20 会从头到尾跟随这样的训练。Llama 3 405B 用约 8,000 亿个词元，分六个阶段从 8K 扩展到 128K 个词元；只有当它的短上下文评估完全恢复，并且在当前长度以内完美地完成大海捞针检索（见下文）时，才进入下一阶段；之后它在 128K 上完成了预训练。DeepSeek-V3 以 $\kappa=40$ 和 1 圈、32 圈这两个阈值应用 YaRN，在预训练的最终学习率下分两个阶段各训练 1,000 步：先是每步 1,920 个 32K 词元的序列，然后是每步 480 个 128K 词元的序列，每个阶段约 630 亿个词元，两者合计不到其 14.8 万亿个预训练词元的 1%。
```check
same(1000*1920*32768, 1000*480*131072)
rounds(Rational(1000*1920*32768, 10**9), "63")
holds(Rational(2*1000*1920*32768, 148*10**11) < Rational(1, 100))
same(2*65536, 131072)
```

::: compute 打包文档，以及 RoPE 的波长
抽取 100,000 篇文档，用三种方式填满 2,048 和 8,192 个词元的行：填充、拼接和最佳适应打包。长度服从对数正态分布：长度的对数服从正态分布，标准差 $\sigma=1.5$，长度的中位数为 400 个词元，每篇文档另加一个文本结束词元。这是一个假设，而不是对任何语料的测量。对数正态分布是一种简单的分布：取值为正，跨越多个数量级，并且有一条长长的右尾，即许多短文档和少数长如书籍的文档；这组参数让约 2% 的文档长于 8,192 个词元。统计填充、被切开的文档以及连接两篇文档的查询-键对，然后在 131,072 个词元的行中统计这些对，分别针对抽样所得的文档，以及把长于 32K 个词元的文档重复十次之后的文档。最后，列出宽度为 128 的头在基数 10,000 和 500,000 下 64 个坐标对的波长，统计在 4K、8K 和 128K 个词元内转不到一圈或转超过 32 圈的坐标对，并看看位置插值对最慢一对的最大角度和最快一对的步长有什么影响。这段代码不训练任何模型：在合成语言中，当前句子（约八个词元）之外的任何内容都无助于预测下一个词，所以它没有长上下文可学。
```python
import bisect
import math

import numpy as np

# (a) Documents: log-normal lengths with a median of 400 tokens and sigma 1.5, plus an end-of-text token each
rng = np.random.default_rng(0)
N_DOCS = 100_000
lengths = np.maximum(1, np.round(rng.lognormal(math.log(400), 1.5, N_DOCS))).astype(int) + 1
total = int(lengths.sum())
print(f"{N_DOCS:,} documents, {total:,} tokens: median {np.median(lengths):.0f}, mean {lengths.mean():.0f},"
      f" longest {lengths.max():,}")
for limit in (2048, 8192, 32768, 131072):
    over = lengths > limit
    print(f"  longer than {limit:7,}: {over.mean():6.2%} of the documents, {lengths[over].sum() / total:6.2%} of the tokens")


def pieces(docs, T):
    """Concatenate the documents and cut rows of T tokens: the row and the length of every piece of a document."""
    ends = np.cumsum(docs)
    cuts = np.concatenate(([0], np.union1d(ends, np.arange(T, ends[-1], T))))
    return cuts[:-1] // T, np.diff(cuts)


def full_rows(docs, T):
    """The row and the length of every piece of a document in the full rows."""
    rows, n = pieces(docs, T)
    keep = rows < docs.sum() // T
    return rows[keep], n[keep]


def across_share(docs, T):
    """The share of the causal query-key pairs in full rows that join two different documents."""
    rows, n = full_rows(docs, T)
    return 1 - np.bincount(rows, weights=n * (n + 1) / 2).mean() / (T * (T + 1) / 2)


def far_share(docs, T, far):
    """The share of the pairs at least `far` tokens apart in full rows that lie within one document."""
    rows, n = full_rows(docs, T)
    pairs = np.where(n > far, (n - far) * (n - far + 1) / 2, 0)
    return np.bincount(rows, weights=pairs).mean() / ((T - far) * (T - far + 1) / 2)


def best_fit(docs, T):
    """Best-fit decreasing (Ding and others, 2024): cut only documents longer than T, then put each piece,
    longest first, into the open row with the least room that still holds it. Returns the number of rows."""
    rows = int((docs // T).sum())                     # each full chunk of a long document fills a row
    rooms, count = [], {}                             # the distinct free rooms of open rows, sorted; rows per room
    for n in sorted((docs[docs % T > 0] % T).tolist(), reverse=True):
        j = bisect.bisect_left(rooms, n)
        if j == len(rooms):                           # no open row has room: open a new one
            rows, room = rows + 1, T
        else:
            room = rooms[j]
            count[room] -= 1
            if count[room] == 0:
                del rooms[j], count[room]
        room -= n
        if room > 0:
            if room not in count:
                bisect.insort(rooms, room)
            count[room] = count.get(room, 0) + 1
    return rows


print("      T  padding waste  cut by concatenation  longer than T  best fit: extra rows, waste  pairs across documents")
for T in (2048, 8192):
    padded = int(np.ceil(lengths / T).sum())          # one document per row; a long one over several rows
    starts = np.cumsum(lengths) - lengths
    cut = int((starts // T != (starts + lengths - 1) // T).sum())
    rows, concatenated = best_fit(lengths, T), math.ceil(total / T)
    print(f"{T:7,} {1 - total / (padded * T):13.1%} {cut:21,} {(lengths > T).sum():14,}"
          f" {rows - concatenated:20d}, {1 - total / (rows * T):.3%} {across_share(lengths, T):23.1%}")
print("pieces of documents per concatenated row: "
      + ", ".join(f"{pieces(lengths, T)[1].size / math.ceil(total / T):.1f} at {T:,}" for T in (2048, 8192)))

# Rows of 131,072: share of tokens in documents over 32K, pairs across documents, far pairs within one document
print("rows of 131,072                    over 32K  across  8,192+ apart, same document")
upsampled = rng.permutation(np.concatenate([lengths] + [lengths[lengths > 32768]] * 9))
for label, docs in (("as drawn", lengths), ("documents over 32K repeated x10", upsampled)):
    print(f"{label:33s} {docs[docs > 32768].sum() / docs.sum():8.1%} {across_share(docs, 131072):7.1%}"
          f" {far_share(docs, 131072, 8192):17.1%}")

# (b) RoPE: the wavelength 2 pi / theta_i of each pair of a head of width 128, theta_i = base^(-2i/128)
d_head = 128
i = np.arange(d_head // 2)
print("base     shortest    longest  turning less than once at 4K, 8K, 128K  more than 32 times")
for base in (10_000, 500_000):
    wavelength = 2 * np.pi * base ** (2 * i / d_head)
    fewer = ", ".join(str((wavelength > T).sum()) for T in (4096, 8192, 131072))
    more = ", ".join(str((T / wavelength > 32).sum()) for T in (4096, 8192, 131072))
    print(f"{base:7,} {wavelength[0]:10.2f} {wavelength[-1]:10,.0f} {fewer:>31s} {more:>27s}")

theta = 10_000.0 ** (-2 * i / d_head)                 # base 10,000, trained on 4,096 tokens
print("interpolation   length  largest offset  slowest pair's largest angle  fastest pair's step")
for kappa, length in ((1, 4096), (1, 131072), (4, 16384), (16, 65536), (32, 131072)):
    offset = (length - 1) / kappa                     # position interpolation divides every position by kappa
    print(f"{'none' if kappa == 1 else kappa:>13} {length:8,} {offset:15.2f} {offset * theta[-1]:22.3f} radians"
          f" {math.degrees(theta[0] / kappa):12.2f} degrees")
```
```output
100,000 documents, 123,727,867 tokens: median 399, mean 1237, longest 483,789
  longer than   2,048: 13.69% of the documents, 65.87% of the tokens
  longer than   8,192:  2.19% of the documents, 30.78% of the tokens
  longer than  32,768:  0.17% of the documents,  8.05% of the tokens
  longer than 131,072:  0.01% of the documents,  1.17% of the tokens
      T  padding waste  cut by concatenation  longer than T  best fit: extra rows, waste  pairs across documents
  2,048         54.9%                34,219         13,693                    1, 0.002%                   29.0%
  8,192         85.5%                12,607          2,187                    0, 0.003%                   55.3%
pieces of documents per concatenated row: 2.7 at 2,048, 7.6 at 8,192
rows of 131,072                    over 32K  across  8,192+ apart, same document
as drawn                              8.0%   92.4%              3.7%
documents over 32K repeated x10      46.7%   77.1%             17.9%
base     shortest    longest  turning less than once at 4K, 8K, 128K  more than 32 times
 10,000       6.28     54,410                       18, 14, 0                  21, 26, 46
500,000       6.28  2,559,196                      32, 29, 15                  15, 19, 32
interpolation   length  largest offset  slowest pair's largest angle  fastest pair's step
         none    4,096         4095.00                  0.473 radians        57.30 degrees
         none  131,072       131071.00                 15.136 radians        57.30 degrees
            4   16,384         4095.75                  0.473 radians        14.32 degrees
           16   65,536         4095.94                  0.473 radians         3.58 degrees
           32  131,072         4095.97                  0.473 radians         1.79 degrees
```
:::

文档的分布很不均衡：长于 8,192 个词元的 2.19% 的文档占了 30.78% 的词元。填充在 2,048 个词元时浪费 54.9% 的计算，在 8,192 个词元时浪费 85.5%，因为大多数行只装着一篇短文档。拼接不浪费任何计算，但在 2,048 时，它切开了 100,000 篇文档中的 34,219 篇，而长于一行的只有 13,693 篇；在 8,192 时，它切开了 12,607 篇，其中 2,187 篇是必须切开的。最佳适应打包只切开这些，在 2,048 时比拼接多用一行，在 8,192 时一行也不多用，分别浪费 0.002% 和 0.003% 的槽位，与 Ding 等在大规模上的发现一致。没有文档掩码时，在 2,048 个词元的拼接行中，29.0% 的查询-键对连接两篇文档；在 8,192 个词元的行中为 55.3%，这样的一行平均装着 7.6 篇文档的片段。行越长，文档掩码去掉的注意力对就越多，这与 Llama 3 的发现相符：掩码在很长的序列上最重要。

在 131,072 个词元的行中，92.4% 的对连接两篇文档。加上掩码后，这样的行教不了多少长距离的东西：在相距至少 8,192 个词元的对中，只有 3.7% 位于同一篇文档之内，因为长文档很少：长于 32K 个词元的文档只占 8.0% 的词元。把这些文档重复十次，它们的份额就升到 46.7%，同一篇文档之内的远距离对也升到 17.9%。重复哪些文档，是下一节的主题。

基数为 10,000 时，64 个坐标对中有 18 对在 4,096 个词元内从未转满一圈，在 8,192 个词元内有 14 对：上下文变长时，正是这些坐标对会遇到新的角度，它们也正是 YaRN 完全插值的那些对。在 128K 时，每一对都至少转一圈。基数为 500,000 时，最长的波长为 2,559,196 个词元：有 29 对在 8,192 个词元内从未转满一圈（8,192 是 Llama 3 大部分预训练所用的长度），有 15 对甚至在 128K 内也转不满一圈。因此，从一开始就用大基数，上下文变长时遇到新角度的坐标对反而更多，而不是更少；它并不能让模型免去在长长度上的训练，Llama 3 仍然为此花了约 8,000 亿个词元。YaRN 保持不变的坐标对，即转超过 32 圈的那些，在 4K、基数 10,000 时有 21 对，基数 500,000 时有 15 对。无论长度多少，位置插值都把最慢一对的最大角度保持在 0.473 弧度，而不用插值时，在 131,072 个词元上运行会让这一对转到 15.136 弧度。但最快一对的步长从每个词元 57.30° 降到 $\kappa=4$ 时的 14.32° 和 $\kappa=32$ 时的 1.79°，所以在 $\kappa=32$ 时，相邻词元之间的角度差只有训练时的三十二分之一。

## 长上下文的数据与评估 {#long-eval}

长文档很少，所以长上下文阶段必须专门去找它们：用普通数据打包出的行装的大多是短文档，加了掩码时，它们教不了任何长距离的东西；不加掩码时，它们教的只是跨越无关文本的注意力。Fu 等（2024）研究了把 Llama 2 7B 和 13B 从 4K 扩展到 128K 个词元所用的数据。他们在 SlimPajama（LLaMA 数据的一个开源复现）的 50 亿个词元上继续预训练，7B 模型用 80K 个词元的序列，13B 模型用 64K 个词元的序列，并像 Xiong 等那样提高了 RoPE 基数。他们的方案是**按来源的长度上采样**（per-source length upsampling）：保持每个来源所占的词元份额，即模块 9 中的混合权重，而在每个来源内部对长文档上采样。其他做法都会改变混合。不分来源地对长文档上采样，会使混合偏向拥有长文档的来源，下面的例题说明了这一点。对这些来源本身（例如书籍）上采样，则改变了每个序列前 4K 个词元上的损失：书籍上降低了 0.175，代码上却升高了 0.029，StackExchange 上升高了 0.021；而按来源上采样没有让任何来源的损失升高超过 0.008。数据量的作用比人们预想的要小。对于藏在长达 128K 个词元中任意位置的一根针，训练 1 亿个词元后，有 37.8% 的时候能找回，5 亿个词元后为 81.1%，50 亿个词元后为 88.0%，训练到 100 亿个词元也没有更好。Xiong 等还提醒：从他们的继续预训练中去掉大部分长文档，仍保留了大部分收益，数据的质量比长度更重要。

::: example 两种上采样方式
一个混合包含 90% 的网页文本和 10% 的书籍。长于 32K 个词元的文档占网页词元的 1%、书籍词元的 50%，因而占全部词元的 5.9%。不论来源，把每篇长文档都重复十次，以原来的全部词元为 1，网页文本变为 $0.9\times(0.99+0.1)=0.981$，书籍变为 $0.1\times(0.5+5)=0.55$。书籍于是占训练词元的 $0.55/1.531\approx35.9\%$，长文档占 38.5%。改为在每个来源内部上采样，书籍就保持在 10%：在网页文本内部，长文档现在占 $0.1/1.09\approx9.2\%$ 的词元，在书籍内部占 $5/5.5\approx90.9\%$，总体占 $0.9\times0.1/1.09+0.1\times5/5.5\approx17.3\%$。长文档的份额几乎变为原来的三倍，而混合保持原样。
```check
web_, book_ = Rational(9, 10), Rational(1, 10)
rounds(web_*Rational(1, 100) + book_*Rational(1, 2), "0.059")
mw_, mb_ = web_*(Rational(99, 100) + Rational(10, 100)), book_*(Rational(1, 2) + 5)
same(mw_, Rational(981, 1000))
same(mb_, Rational(55, 100))
same(mw_ + mb_, Rational(1531, 1000))
rounds(mb_/(mw_ + mb_), "0.359")
rounds((web_*Rational(10, 100) + book_*5)/(mw_ + mb_), "0.385")
rounds(Rational(1, 10)/Rational(109, 100), "0.092")
rounds(5/Rational(55, 10), "0.909")
long_ = web_*Rational(1, 10)/Rational(109, 100) + book_*5/Rational(55, 10)
rounds(long_, "0.173")
rounds(long_/Rational(59, 1000), "2.94")
```
:::

有三种测量可以判断模型是否用上了它的长上下文。

- **按位置的损失**（loss by position）。在许多长文档上，对每个位置的损失取平均。用上了上下文的模型，位置越靠后，预测得越好；没用上的模型则会趋于平稳（模块 18 沿着上下文测量损失）。Xiong 等发现，他们的长上下文模型的验证损失随上下文长度 $c$ 按幂律加常数的形式下降，即 $L(c)=(\alpha/c)^\beta+\gamma$，一直到 32,768 个词元。但损失是在许多不需要远处上下文的词元上平均得到的，而且 Fu 等发现，有些数据混合的损失相近，检索能力却相差很大。
- **大海捞针测试**（needle in a haystack；Kamradt，2023）。把一条简短的事实，即“针”，藏在一大段无关文本（例如 Paul Graham 的文章）中选定的深度处，最后要求模型说出它；在不同的长度和深度上重复，并画出成功与否的网格。深度很重要：Liu 等（2023）发现，对于长输入开头或结尾的信息，模型往往比对中间的信息用得更好。Chen 等使用的密钥检索也是同一类测试。Llama 3 把大海捞针检索用作每个阶段的标准，并报告在每个深度和长度上都找到了每一根针。
- **RULER**（Hsieh 等，2024）要求更多：四组共 13 个合成任务，长度从 4K 到 128K。这些任务要在多根针和干扰项中检索，追踪变量赋值链，做聚合（例如找出一长串词中出现最频繁的词），以及在干扰文档中回答问题。模型的**有效上下文长度**（effective context length）是它的平均分超过 Llama 2 7B 在 4K 下得分（85.6%）的最长长度。受测的 17 个模型都声称至少支持 32K，但只有 10 个在 32K 时保持住了这个分数，而且几乎所有模型都在达到其声称的长度之前就跌到了这个分数以下。Yi-34B 在 128K 以内的每个长度上几乎每次都能找到最基本的那根针，但它的有效长度只有 32K，而它声称的是 200K；GPT-4 的有效长度是 64K（声称 128K），Llama 3.1 8B 是 32K（声称 128K）。

评判一个长上下文阶段，这三种测量都要看，还要看它不能破坏的短上下文评估，Llama 3 的标准正是这样要求的。
```check
effective_ = [256, 64, 64, 32, 32, 64, 32, 16, 32, 32, 32, 16, 2, 8, 4, 2, 2]   # RULER's 17 effective lengths, in K
same(len(effective_), 17)
same(sum(1 for e_ in effective_ if e_ >= 32), 10)
```

## 本站相关内容 {#elsewhere}

[模块 4](module_04_ZH.html#compute) 统计注意力自身的浮点运算，[模块 12](module_12_ZH.html#memory) 统计一个训练步的内存，[它关于账单的一节](module_12_ZH.html#bill)介绍各种并行方式，其中包括上下文并行；[模块 9](module_09_ZH.html#mixtures) 设定按来源上采样所保持的混合权重。[AI 与大语言模型的数学基础，模块 15](../ai-maths/module_15_ZH.html#rope) 证明 RoPE 的偏移性质，并让你转动它的坐标对、设置插值因子。[AI 系列模块 6](../ai/module_06_ZH.html#s6) 推导正弦位置编码、RoPE 和线性偏置注意力（ALiBi），以及 NTK 感知的基数和 YaRN，[它关于 FlashAttention 的一节](../ai/module_06_ZH.html#s10)逐块计算注意力。[AI 系列模块 7](../ai/module_07_ZH.html#s9) 讨论用户所面对的上下文窗口，[AI 系列模块 8](../ai/module_08_ZH.html#s4) 打包 TinyStories，并[在中期训练中扩展上下文](../ai/module_08_ZH.html#s14)。[AI 系列模块 10](../ai/module_10_ZH.html#s3) 估算长上下文在推理时填满的 KV cache 有多大。[AI 系统，模块 5](../ai-systems/module_05_ZH.html#flash) 统计 FlashAttention 节省的内存访问量，[模块 8](../ai-systems/module_08_ZH.html#memory) 统计一个训练步为每个词元存储的激活值。[预训练实战，模块 2](../pretrain/module_02_ZH.html#tokens) 把一个真实语料存成一条内存映射的词元流，每个文档之后接一个文本结束 id，并像拼接那样抽取跨越文档边界的训练窗口；[该系列的模块 7](../pretrain/module_07_ZH.html#pipeline) 用上下文并行把长序列拆到多块 GPU 上，用 Llama 3 首尾搭配的分块平衡因果掩码带来的工作量，并统计 Llama 3 405B 的 131,072 词元阶段发送多少数据。[用 Triton 编写 GPU kernel，模块 8](../triton/module_08_ZH.html#variants) 把本课的文档掩码和滑动窗口加进 FlashAttention 的 kernel，跳过两者遮住的键块，并把每种掩码与稠密掩码对照检查；对含四个文档的一行，它只计算单靠因果掩码会留下的 36 个分块中的 22 个。

## 练习 {#exercises}

:::: exercise 更宽模型中的注意力 {#ex-19-1} ★
Llama 3 405B 的宽度为 $d=16{,}384$。按模块 4 的公式，在 $T=8{,}192$ 和 $T=131{,}072$ 时，它每个词元的前向浮点运算中有多大比例用于注意力的打分和加权求和？在较长的长度下，一个词元的成本是原来的多少倍？与例题中宽度为 4,096 的解码器作比较。
::: solution
这里 $12d=196{,}608$。在 8,192 时，注意力占 $8{,}192/204{,}800=4\%$；在 131,072 时占 $131{,}072/327{,}680=40\%$；一个词元的成本是原来的 $327{,}680/204{,}800=1.6$ 倍。宽度为 4,096 的解码器分别花费 14.3% 和 72.7%，它的词元成本是原来的 3.14 倍。每个词元在权重上的开销为 $24Ld^2$，在注意力上为 $2LTd$，所以注意力与权重之比 $T/12d$ 随模型变宽而下降：宽模型受长上下文的影响更小。
```check
d405_ = 16384
same(12*d405_, 196608)
same(12*d405_ + 8192, 204800)
same(12*d405_ + 131072, 327680)
same(Rational(8192, 12*d405_ + 8192), Rational(4, 100))
same(Rational(131072, 12*d405_ + 131072), Rational(40, 100))
same(Rational(12*d405_ + 131072, 12*d405_ + 8192), Rational(16, 10))
```
:::
::::

:::: exercise 打包七篇文档 {#ex-19-2} ★★
七篇文档分别有 900、700、500、400、300、200 和 100 个词元（含文本结束词元），每行容纳 $T=1{,}024$ 个词元。填充浪费多大比例的计算？按这个顺序拼接，它们填满几行，哪些文档被切开？最佳适应打包用几行，切开几篇文档？如果没有文档掩码，第一个拼接行中有多大比例的因果对连接两篇文档？
::: solution
填充让每篇文档占一行：7,168 个槽位装 3,100 个词元，所以有 4,068 个槽位，即 56.8%，是填充。拼接时，各文档分别从 0、900、1,600、2,100、2,500、2,800 和 3,000 处开始，填满 $\lceil3{,}100/1{,}024\rceil=4$ 行，行边界 1,024、2,048 和 3,072 分别落在 700、500 和 100 个词元的文档之内：三篇文档被切开，尽管没有一篇长于一行。最佳适应把 900、700 和 500 放进三个新行，分别剩下 124、324 和 524 个槽位；400 放进第三行，剩下 124；300 放进第二行，剩下 24；200 哪里都放不下，开第四行；100 放进剩下 124 个槽位的两行中的第一行。共四行，与拼接一样多，而且没有切开任何文档。第一个拼接行装着第一篇文档的 900 个词元和第二篇的 124 个，所以它的对中有 $(900\times901+124\times125)/(1{,}024\times1{,}025)\approx0.787$ 位于同一篇文档之内，21.3% 连接两篇文档。
```check
docs7_ = [900, 700, 500, 400, 300, 200, 100]
same(sum(docs7_), 3100)
same(7*1024, 7168)
same(7*1024 - 3100, 4068)
rounds(Rational(4068, 7168), "0.568")
starts7_ = [sum(docs7_[:j_]) for j_ in range(7)]
same(starts7_, [0, 900, 1600, 2100, 2500, 2800, 3000])
same(ceiling(Rational(3100, 1024)), 4)
same([n_ for s_, n_ in zip(starts7_, docs7_) if s_//1024 != (s_ + n_ - 1)//1024], [700, 500, 100])
same(best_fit_rows_(docs7_, 1024), [[900, 100], [700, 300], [500, 400], [200]])
same([1024 - 900, 1024 - 700, 1024 - 500], [124, 324, 524])
same([524 - 400, 324 - 300], [124, 24])
rounds(Rational(900*901 + 124*125, 1024*1025), "0.787")
rounds(1 - Rational(900*901 + 124*125, 1024*1025), "0.213")
```
:::
::::

:::: exercise 用更大的基数代替插值 {#ex-19-3} ★★★
一个头宽为 $d_h=128$ 的模型以基数 10,000 在 4,096 个词元上训练。为了让它在 32,768 个词元上运行，把它的基数提高到 500,000 并继续预训练，就像 Xiong 等对 Llama 2 所做的那样。现在第 $i$ 对每个词元转过 $\theta'_i=500{,}000^{-i/64}$ 弧度，而不是 $\theta_i=10{,}000^{-i/64}$。对哪些坐标对来说，在 32,768 个词元上的最大角度超过了它在训练中达到的最大角度？有没有哪一对会遇到它在训练中从未见过的角度？把第 0 对和第 1 对每个词元的步长，与按 $\kappa=8$ 做位置插值时的步长作比较。
::: solution
在训练中，第 $i$ 对至多达到 $4{,}095\,\theta_i$；现在它达到 $32{,}767\,\theta'_i$。新的最大角度更大的条件是
$$
\frac{32{,}767}{4{,}095}>\Big(\frac{500{,}000}{10{,}000}\Big)^{i/64}=50^{i/64},
$$
即 $i<64\ln(32{,}767/4{,}095)/\ln50\approx34.02$：第 0 到 34 对。它们都不会遇到新的角度。例题表明，只有第 46 到 63 对的波长长于 4,096 个词元，所以第 0 到 34 对在训练中已经转满一圈，见过所有角度。第 35 到 63 对保持在它们训练中达到的最大角度以下：最慢的一对在 32,768 个词元上达到 0.080 弧度，而在训练中是 0.473 弧度。第 0 对在任何基数下都有 $\theta_0=1$，每个词元仍转 57.3°，第 1 对只从 49.6° 减慢到 46.7°。按 8 倍做位置插值，会让每一对都减慢为原来的八分之一，第 0 对降到 7.2°，第 1 对降到 6.2°。更大的基数对慢的坐标对插值很强，对快的几乎不插值，Peng 等称之为把插值压力分散到各个维度上。模型遇到的每个角度都是熟悉的，但其中大多数现在代表的偏移与训练时不同，所以模型仍然必须在新的长度上训练。
```check
holds(Rational(32767, 4095) > 50**Rational(34, 64))
holds(Rational(32767, 4095) < 50**Rational(35, 64))
rounds(64*log(Rational(32767, 4095))/log(50), "34.02")
holds(2*pi*10000**Rational(45, 64) < 4096)
rounds(32767*500000**Rational(-63, 64), "0.080")
rounds(4095*10000**Rational(-63, 64), "0.473")
rounds(180/pi, "57.3")
rounds(10000**Rational(-1, 64)*180/pi, "49.6")
rounds(500000**Rational(-1, 64)*180/pi, "46.7")
rounds(180/pi/8, "7.2")
rounds(10000**Rational(-1, 64)*180/pi/8, "6.2")
```
:::
::::

## 自测 {#quiz}

```quiz
? 通过拼接短文档来填满 8,192 个词元的行。文档掩码改变了什么？
- [ ] 它去掉文本结束词元
- [x] 每个词元只关注它所在文档中之前的词元，而不关注这一行中排在它前面的无关文档
- [ ] 它去掉行中的填充
> 在模拟的 8,192 个词元的行中，55.3% 的因果查询-键对连接两篇不同的文档。

? 一个在 4,096 个词元上训练的 RoPE 模型，不加任何改动地在 16,384 个词元上运行。它的哪些坐标对会遇到训练中从未见过的角度？
- [ ] 全部坐标对
- [ ] 最快的坐标对，它们的波长最短
- [x] 波长超过 4,096 个词元的坐标对，它们在训练中从未转满一圈
> 较快的坐标对在训练中已经转满一圈，见过所有角度；对宽度为 128、基数为 10,000 的头，最慢的 18 对没有。

? 一个模型在 128K 个词元以内的每个深度上都能完美地找到针。这说明了什么？
- [ ] 它对整个上下文的利用和对前 4K 个词元一样好
- [x] 它能找到一条与众不同的事实；在同样的长度上，更难的任务可能早得多就失败
- [ ] 它在 RULER 上的有效上下文长度是 128K
> Yi-34B 在 128K 个词元以内几乎每次都能找到最基本的那根针，但它在 RULER 上的有效长度只有 32K。
```
