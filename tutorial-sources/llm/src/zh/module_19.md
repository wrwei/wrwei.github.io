---
title: 序列与长上下文
part: 6
minutes: 90
needs: 模块 4 和 12；RoPE 见模块 17
lead: 把文档打包成训练序列，计算旋转位置编码中各坐标对转过的角度，再检验模型能利用多长的上下文。
goals:
  - 把文档打包成序列，并算出填充、截断和跨文档注意力各自的代价
  - 解释为什么长上下文放在训练的后期，并找出在训练中从未转满一圈的 RoPE 坐标对：宽度为 128、基数为 10,000 的头在 4,096 个词元下，64 对中有 18 对
  - 比较位置插值、更大的 RoPE 基数和 YaRN，并用大海捞针测试、RULER 和按位置的损失检验长上下文模型
---

模块 5 把一个连续的句子流切成每段 16 个词元的窗口。如果一篇文档横跨两个窗口，会发生什么？如果读到一本书的末句还得用到首句，又该怎么办？据 [Llama 3 技术报告](https://arxiv.org/html/2407.21783v3)，405B 模型从 4K 词元起步，常规预训练大部分时间用 8K，之后又分六个阶段扩展到 128K（131,072 个词元）。[DeepSeek-V3](https://arxiv.org/html/2412.19437v1) 用 14.8 万亿个词元完成预训练后，从 4K 扩到 32K，再到 128K。哪些词元能彼此看见？模型如何表示位置？怎样判断模型实际用到了哪些信息？

## 构建序列 {#packing}

一个批次有 $B$ 行，每行 $T$ 个词元。文档长度包括**文本结束词元**（如 `<|endoftext|>`）。采用**填充**时，每篇文档单独占用所需的行数，末行不足的部分用填充词元补齐。计算损失时要排除这些目标，但稠密计算内核仍可能处理所有位置。[Krell 等人](https://arxiv.org/abs/2107.02027) 发现，在用维基百科构建的一个 BERT 预训练数据集中，行长为 512 时有一半的位置用于填充。

**打包**把多篇文档放进同一行。最简单的办法是**拼接**，把文档依次连起来，每隔 $T$ 个词元切一刀。只有末行可能不足一整行，可以补齐、留到下一批，也可以明确丢弃这段尾部。结束标记能提示文档边界，但不会挡住前面的文本。

即使保留所有词元，切开文档也会截断上下文。第二段从新的一行开始，无法利用第一段。为减少这种**截断**，可以使用**降序最佳适应打包**。先把长于 $T$ 的文档切成若干整行，余下不足一行的部分和短文档一起按长度从大到小排列。对每一段，在能放下它的已有行中选剩余空间最小的一行，只有都放不下时才另开一行。[Ding 等人](https://arxiv.org/abs/2404.10830) 研究了这种打包策略。它能保全短文档，但属于启发式算法，可能留下空位。

第二种代价是**跨文档注意力**（attention across documents）。在打包好的一行中，因果掩码让每个词元关注它之前的所有内容，包括这一行中排在前面的无关文档。一行 $T$ 个词元有 $T(T+1)/2$ 个因果查询-键对：每个查询与它自身以及之前的每个键配对。如果这一行装着长度为 $\ell_1,\dots,\ell_k$ 的文档片段，那么片段内部的对共有 $\sum_j\ell_j(\ell_j+1)/2$ 个，所以连接两篇文档的对所占的比例为
$$
1-\frac{\sum_j\ell_j(\ell_j+1)}{T(T+1)}.
$$
**文档掩码**只保留每个片段自己的因果三角区。每个词元能看到自身和同一片段中更早的词元。若 RoPE 频率固定，给一段中所有位置加上同一偏移量不会改变相对旋转。若用可学习的绝对位置，要在每个片段内重新编号，才能复现单独前向计算的结果。

还得检查训练目标。对 `A EOT B EOT` 这一行，通常的错位损失仍要求第一个 `EOT` 预测 `B`。要复现各篇文档独立计算的下一词元损失，应排除这个跨文档的预测。如果每篇文档都有起始标记，则保留从该标记预测首词的目标。Llama 3 团队发现，在长上下文训练中，文档掩码尤其有用。

::: example 五篇文档，每行八个词元
五篇文档连同结束标记在内，长度依次为 14、7、5、2、3，取 $T=8$。逐篇填充要用六行，48 个位置中有 17 个空位（35.4%）。拼接只需 $\lceil31/8\rceil=4$ 行，余一个空位，但会切开长度为 14、7 和 5 的文档。降序最佳适应算法依次处理 8、7、6、5、3、2。前四段各开一行，3 放到 5 旁边，2 放到 6 旁边。得到 (8)、(7)、(6, 2) 和 (5, 3)，同样余一个空位，只切开了长度为 14 的文档。在 (6, 2) 这一行，属于同一篇文档的配对有 $6\times7/2+2\times3/2=24$ 个，全部因果配对有 $8\times9/2=36$ 个。文档掩码会屏蔽其余三分之一。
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

为什么把长序列留到后期？按模块 4 的模型，对能看到 $t$ 个键的位置，前向计算注意力分数与加权和约需 $4Ldt$ 次浮点运算。令 $t$ 从 1 取到 $T$ 再求平均，得到每个词元 $2Ld(T+1)$ 次。$T$ 较大时可近似为 $2LTd$，投影等权重运算则按 $2N\approx24Ld^2$ 估算。于是分数与加权和占的比例约为
$$
\frac{2LTd}{24Ld^2+2LTd}=\frac{T}{12d+T},
$$
这个比例随 $T$ 增大。[Xiong 等人](https://arxiv.org/abs/2309.16039) 比较了两种 7B 模型训练方案。一种全程用 32,768 的序列长度，另一种在前 80% 的词元上用 4,096，余下用 32,768。论文报告困惑度相近，计算量节省 40%。按完整注意力方阵计费时，开销正比于 $6d+T$，可复算出 40%。只计因果三角区时，开销正比于 $12d+T$，取 $d=4{,}096$ 时节省 28%。实际耗时取决于计算内核。激活占用的显存也随序列变长而增加。Llama 3 将一条 128K 序列均分成 32 段，让第 $i$ 块 GPU 处理第 $i$ 段和第 $31-i$ 段，把靠前和靠后的片段配对，均衡 16 块 GPU 的因果注意力计算量。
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
原始基数为 $b=10{,}000$。给定查询和键的内容，位置对分数的影响取决于 $(t-s)\theta_i$。若把偏移量视为连续变量，转满一圈所需的距离称为**波长** $\lambda_i=2\pi/\theta_i$。它的范围从 $2\pi$ 到 $2\pi b^{1-2/d_h}$。取 $d_h=128$ 时，约为 6.28 到 54,410 个词元间距。实际偏移量是整数，波长为 6.28 并不意味着每隔六个词元就会回到原来的角度。

长度为 $T$ 的一行允许的偏移量是 $0,\ldots,T-1$。当且仅当 $(T-1)\theta_i\ge 2\pi$ 时，展开后的角度跨度才达到一整圈。即便如此，这一对坐标最多也只采到 $T$ 个不同的相位。以第 0 对和八个词元为例，角度从 0 到 7 弧度，超过一圈，采样点却只有 0、1、…、7。转满一圈或角度很小都不能保证可靠外推。[Chen 等人](https://arxiv.org/abs/2306.15595) 发现，即使用长度 8,192 直接微调 10,000 步，LLaMA 7B 的口令检索范围也只从 2,048 扩大到 2,560。

::: example 哪些坐标对转不满一圈
取 $d_h=128$，基数为 10,000，64 个波长为 $2\pi\times10{,}000^{i/64}$。在 4,096 个词元内转不满一圈的条件是 $10{,}000^{i/64}>4{,}095/(2\pi)\approx651.7$，即 $i>64\log(4{,}095/(2\pi))/\log10{,}000\approx45.03$。第 45 和 46 对的波长约为 4,080 和 4,712。因此第 46 至 63 对共 18 对转不满一圈。第 63 对只转了 $4{,}095\,\theta_{63}\approx0.473$ 弧度（27°）。若长度增至 131,072，它会转过 15.1 弧度，约 2.4 圈。
```check
rounds(4095/(2*pi), "651.7")
rounds(64*log(4095/(2*pi))/log(10000), "45.03")
rounds(2*pi*10000**Rational(45, 64), "4080")
rounds(2*pi*10000**Rational(46, 64), "4712")
rounds(2*pi*10000**Rational(63, 64), "54410")
holds(2*pi*10000**Rational(45, 64) < 4095)
holds(2*pi*10000**Rational(46, 64) > 4095)
same(63 - 46 + 1, 18)
th63_ = 10000**Rational(-63, 64)
rounds(4095*th63_, "0.473")
rounds(4095*th63_*180/pi, "27")
rounds(131071*th63_, "15.1")
rounds(131071*th63_/(2*pi), "2.4")
```
:::

有三种补救方法改变长序列产生的角度，每种之后都要在新的长度上训练。

- **位置插值**把每个位置除以 $\kappa=T'/T$。新的最大偏移量是 $(T'-1)/\kappa=T-1/\kappa$。从 4,096 扩展到 32,768 时，结果为 4,095.875，比原来的 4,095 稍大。若要精确对齐端点，可以改乘 $(T-1)/(T'-1)$。两种做法都会缩小相邻位置的差异。Chen 等人用 1,000 步把 LLaMA 扩展到 32,768 个词元。在扩展到 8,192 的 7B 模型上，PG-19 困惑度从微调前的 16.10 降到 200 步后的 7.12。
- **更大的基数**让各坐标对减慢的程度各不相同。把 $b$ 提高到 $b'$，会让 $\theta_i$ 乘以 $(b/b')^{2i/d_h}$：第 0 对保持 $\theta_0=1$，而最慢的一对减慢将近 $b'/b$ 倍。Xiong 等把基数从 10,000 提高到 500,000，并在 4,000 亿个词元上继续预训练 Llama 2，7B 和 13B 模型用 32,768 个词元的序列，34B 和 70B 模型用 16,384 个词元的序列。在他们的比较中，这种方法比位置插值效果更好，而基数的具体取值影响不大。练习 19.3 展示这一改变对角度有什么影响。Llama 3 从预训练一开始就使用 500,000 的基数，理由是 Xiong 等发现它在 32,768 个词元以内有效。
- **[YaRN](https://arxiv.org/abs/2309.00071)** 用 $r_i=T/\lambda_i$ 衡量尺度。这个约定与实际跨度 $(T-1)/\lambda_i$ 略有差异。论文对 Llama 采用的规则是，$r_i\le1$ 时把频率除以 $\kappa$，$r_i\ge32$ 时保留原频率，两者之间按 $r_i$ 线性混合这两个频率。作者还把注意力的原始分数除以温度 $\tau$，拟合得到 $\sqrt{1/\tau}=0.1\ln\kappa+1$。在 64K 长的序列上用 $\kappa=16$ 训练 400 步，再用 $\kappa=32$ 训练 200 步后，其 7B 模型在 128K 数学文本评测中达到 2.37 的困惑度。

## 动手改变窗口长度 {#rope-window}

::: widget name=rope-window
把目标长度设为 32K。改变基数，比较第 0、34、35 和 63 对，再试试两种插值方法。哪一种能保留原来的端点？图中只计算单个坐标对的旋转圈数，无法据此推断模型的检索准确率。
:::

真实的训练分阶段扩展，模块 20 会从头到尾跟随这样的训练。Llama 3 405B 用约 8,000 亿个词元，分六个阶段从 8K 扩展到 128K 个词元；只有当它的短上下文评估完全恢复，并且在当前长度以内完美地完成大海捞针检索（见下文）时，才进入下一阶段；之后它在 128K 上完成了预训练。DeepSeek-V3 以 $\kappa=40$ 和 1 圈、32 圈这两个阈值应用 YaRN，在预训练的最终学习率下分两个阶段各训练 1,000 步：先是每步 1,920 个 32K 词元的序列，然后是每步 480 个 128K 词元的序列，每个阶段约 630 亿个词元，两者合计不到其 14.8 万亿个预训练词元的 1%。
```check
same(1000*1920*32768, 1000*480*131072)
rounds(Rational(1000*1920*32768, 10**9), "63")
holds(Rational(2*1000*1920*32768, 148*10**11) < Rational(1, 100))
same(2*65536, 131072)
same(Rational(32767, 8), Rational(4095875, 1000))
same(32767*Rational(4095,32767), 4095)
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
    fewer = ", ".join(str((wavelength > T - 1).sum()) for T in (4096, 8192, 131072))
    more = ", ".join(str(((T - 1) / wavelength > 32).sum()) for T in (4096, 8192, 131072))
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

长度超过 8,192 的文档仅占 2.19%，却含有 30.78% 的词元。行长为 2,048 和 8,192 时，填充分别占用 54.9% 和 85.5% 的位置。拼接分别切开 34,219 和 12,607 篇文档。最佳适应打包只切开超过行长的 13,693 和 2,187 篇，空位占比分别为 0.002% 和 0.003%。只统计拼接后填满的行，跨文档的因果配对分别占 29.0% 和 55.3%。掩码屏蔽的比例未必等于省下的计算量，稠密内核仍可能算出被屏蔽的项。

在 131,072 个词元的行中，92.4% 的对连接两篇文档。加上掩码后，这样的行教不了多少长距离的东西：在相距至少 8,192 个词元的对中，只有 3.7% 位于同一篇文档之内，因为长文档很少：长于 32K 个词元的文档只占 8.0% 的词元。把这些文档重复十次，它们的份额就升到 46.7%，同一篇文档之内的远距离对也升到 17.9%。重复哪些文档，是下一节的主题。

基数为 10,000 时，4K 内有 18 对转不满一圈，8K 内有 14 对，128K 内每一对都至少转满一圈。改用基数 500,000，最长波长约为 2,559,196。此时 8K 内有 29 对转不满一圈，128K 内仍有 15 对。做位置插值后，第 63 对的跨度保留三位小数都是 0.473 弧度，而第 0 对的步长在 $\kappa=32$ 时从 57.30° 降至 1.79°。角度列看起来相等是舍入的结果。

## 长上下文的数据与评估 {#long-eval}

把许多短文档用掩码隔开，即使拼成很长的行，也很少能学到同一篇文档内的远距离依赖。[Fu 等人](https://arxiv.org/abs/2402.10171) 扩展 Llama 2 时采用了**按来源对长文档上采样**的方法。保持模块 9 中每个来源的词元占比，在各来源内部提高长文档的权重。如果对所有来源统一上采样，长文档较多的来源也会获得更高的权重。下例将算出偏移量。在作者的长文本检索实验中，训练 1 亿、5 亿和 50 亿个词元后的平均准确率分别为 37.8%、81.1% 和 88.0%。这些是多种长度和埋藏深度下的平均值，无法保证在某个特定深度也有同样的表现。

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

- **按位置统计损失**。对多篇文档在每个位置上的损失取平均。下降趋势也可能来自预测内容的变化。用完整历史和截短历史预测*同一批*目标词元，再比较损失。如果完整历史下的损失更低，就有证据表明额外上下文平均而言有帮助。大量容易预测的词元仍可能掩盖少数检索失败。
- **大海捞针测试**（needle in a haystack；Kamradt，2023）。把一条简短的事实，即“针”，藏在一大段无关文本（例如 Paul Graham 的文章）中选定的深度处，最后要求模型说出它；在不同的长度和深度上重复，并画出成功与否的网格。深度很重要：Liu 等（2023）发现，对于长输入开头或结尾的信息，模型往往比对中间的信息用得更好。Chen 等使用的密钥检索也是同一类测试。Llama 3 把大海捞针检索用作每个阶段的标准，并报告在每个深度和长度上都找到了每一根针。
- **[RULER](https://arxiv.org/html/2404.06654v3)** 用 13 项合成任务测试检索、变量跟踪、聚合与问答。作者把 4K 到 128K 各长度的任务平均分与 Llama 2 7B 在 4K 的 85.6 分比较。把超过这一门槛的最长受测长度作为此基准上的**有效上下文长度**。17 个标称窗口至少为 32K 的模型中，只有 10 个在 32K 过线。Yi-34B 在 128K 以内几乎总能找到简单的针，但在全部任务上的平均分从 32K 的 87.5 降到 64K 的 83.2。它的标称窗口有 200K，而这里测出的有效长度只有 32K。

评判一个长上下文阶段，这三种测量都要看，还要看它不能破坏的短上下文评估，Llama 3 的标准正是这样要求的。
```check
at_32k_ = [95.9, 93.2, 94.8, 94.1, 92.0, 89.9, 87.4, 85.4, 90.9, 87.5, 86.8, 75.4, 69.1, 63.1, 63.0, 59.3, 56.6]
same(len(at_32k_), 17)
same(sum(score_ > 85.6 for score_ in at_32k_), 10)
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
七篇文档分别有 900、700、500、400、300、200 和 100 个词元（含文本结束词元），每行容纳 $T=1{,}024$ 个词元。填充占多大比例的位置？按这个顺序拼接，它们填满几行，哪些文档被切开？最佳适应打包用几行，切开几篇文档？如果没有文档掩码，第一个拼接行中有多大比例的因果对连接两篇文档？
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
一个头宽为 $d_h=128$ 的模型以基数 10,000 在 4,096 个词元上训练。为了让它在 32,768 个词元上运行，把它的基数提高到 500,000 并继续预训练，就像 Xiong 等对 Llama 2 所做的那样。现在第 $i$ 对每个词元转过 $\theta'_i=500{,}000^{-i/64}$ 弧度，而不是 $\theta_i=10{,}000^{-i/64}$。对哪些坐标对来说，在 32,768 个词元上的最大展开角度超过了它在训练中达到的最大角度？有没有哪一对会遇到它在训练中从未见过的角度？把第 0 对和第 1 对每个词元的步长，与按 $\kappa=8$ 做位置插值时的步长作比较。
::: solution
在训练中，第 $i$ 对至多达到 $4{,}095\,\theta_i$；现在它达到 $32{,}767\,\theta'_i$。新的最大角度更大的条件是
$$
\frac{32{,}767}{4{,}095}>\Big(\frac{500{,}000}{10{,}000}\Big)^{i/64}=50^{i/64},
$$
即 $i<64\ln(32{,}767/4{,}095)/\ln50\approx34.02$，也就是第 0 至 34 对。第 35 至 63 对都没有超出原来展开后的角度范围。第 63 对最多转过 0.080 弧度，原来是 0.473 弧度。即便如此，它仍会遇到新相位。偏移量为 1 时，新角度严格介于零与原来第一个正角度之间，且训练中这一对从未转满一圈。转过整圈也会留下空隙。第 0 对在偏移量 4,096 时的角度对 $2\pi$ 取模后，不可能与之前任何整数偏移量对应的角度相同，因为正整数不可能是 $2\pi$ 的整数倍。

第 0 对每个词元仍转过 57.3°，第 1 对从 49.6° 减至 46.7°。若按 8 倍插值，步长分别为 7.2° 和 6.2°。增大基数为转得最快的坐标对保留了更多局部角度分辨率。新长度下的检索能力仍须实测。
```check
holds(Rational(32767, 4095) > 50**Rational(34, 64))
holds(Rational(32767, 4095) < 50**Rational(35, 64))
rounds(64*log(Rational(32767, 4095))/log(50), "34.02")
holds(2*pi*10000**Rational(45, 64) < 4095)
holds(500000**Rational(-63, 64) < 10000**Rational(-63, 64))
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
- [x] 每个词元只能关注自身和本行同一文档内更早的词元
- [ ] 它去掉行中的填充
> 在模拟的 8,192 个词元的行中，55.3% 的因果查询-键对连接两篇不同的文档。

? 一个 RoPE 注意力头宽度为 128，基数为 10,000。哪些坐标对在一行 4,096 个词元内转不满一圈？
- [ ] 全部坐标对
- [ ] 最快的坐标对，它们的波长最短
- [x] 第 46 至 63 对，它们的波长超过 4,095 个词元间距
> 最大偏移量为 4,095。即使转满一圈，采到的相位也只有有限个。

? 一个模型在 128K 个词元以内的每个深度上都能完美地找到针。这说明了什么？
- [ ] 它对整个上下文的利用和对前 4K 个词元一样好
- [x] 它能找到一条与众不同的事实；在同样的长度上，更难的任务可能早得多就失败
- [ ] 它在 RULER 上的有效上下文长度是 128K
> Yi-34B 在 128K 个词元以内几乎每次都能找到最基本的那根针，但它在 RULER 上的有效长度只有 32K。
```
