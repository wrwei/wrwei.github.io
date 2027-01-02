---
title: 一次预训练，多次适配
part: 1
minutes: 80
needs: 模块 1；了解奇异值分解会有帮助（[线性代数，模块 11](../linear-algebra/module_11_ZH.html)）
lead: 追溯造就基础模型的思想，从词向量一直到 GPT-3，看看它的前景与风险。
goals:
  - 解释如何从预训练模型迁移，以及特征、微调和提示三者的区别
  - 把 word2vec、ELMo、ULMFiT、GPT、BERT、T5 和 GPT-3 放在同一条思想脉络上
  - 描述“基础模型”这个术语，以及它的主张和风险
---

## 可迁移的表示 {#transfer}

一项任务可能只有少量标注样本，未标注的文本却很丰富。模型可以先从这些文本中学习规律，再把所学用于这项任务。这就是**迁移**（transfer）。**表示**（representation）是提供给下游任务的数值描述，例如网络根据一句话算出的向量。

一种早期方法为每个词分配一个向量。它们基于**分布假说**（distributional hypothesis）：出现在相似上下文中的词，往往在语义或语法功能上有关联。统计每个词出现在其他每个词附近的次数，把这张表压缩，每个词就得到一个短向量，即它的**词向量**（word vector）或**嵌入**（embedding）。潜在语义分析（latent semantic analysis）用奇异值分解压缩词项与文档构成的矩阵；[word2vec](https://arxiv.org/abs/1301.3781)（Mikolov 等，2013）训练一个浅层网络，由一个词预测它的邻居，或者由邻居预测这个词，从而学到向量；[GloVe](https://aclanthology.org/D14-1162/)（Pennington 等，2014）则通过拟合非零共现次数的对数来学习。两个词向量都非零时，可以用它们的**余弦相似度**（cosine similarity）$u\cdot v/(\|u\|\,\|v\|)$ 来比较，方向相同的向量余弦相似度为 1。这样的向量能做类比，这一点广为人知：“king”的向量减去“man”再加上“woman”，可能落在“queen”附近。

::: example 手算类比
在一个玩具嵌入中，man 是 $(0.2,0.1,0.9)$，woman 是 $(0.2,0.8,0.9)$，king 是 $(0.9,0.1,0.8)$，queen 是 $(0.8,0.9,0.9)$。于是 king − man + woman 是 $(0.9,0.8,0.8)$。它与 queen 的余弦相似度是 0.994，与 king 是 0.876，与 woman 是 0.873，所以 queen 是最近的词，正如这个类比所期望的。
```check
man, woman = Matrix([Rational(2, 10), Rational(1, 10), Rational(9, 10)]), Matrix([Rational(2, 10), Rational(8, 10), Rational(9, 10)])
king, queen = Matrix([Rational(9, 10), Rational(1, 10), Rational(8, 10)]), Matrix([Rational(8, 10), Rational(9, 10), Rational(9, 10)])
target = king - man + woman
same(target, Matrix([Rational(9, 10), Rational(8, 10), Rational(8, 10)]))
def cos_(p_, q_):
    return p_.dot(q_)/sqrt(p_.dot(p_)*q_.dot(q_))
rounds(cos_(target, queen), "0.994")
rounds(cos_(target, king), "0.876")
rounds(cos_(target, woman), "0.873")
rounds(cos_(target, man), "0.731")
holds(max(cos_(target, w_) for w_ in (man, woman, king)) < cos_(target, queen))
```
:::

静态嵌入为“bank”分配一个向量，无论它出现在“a bank account”（银行账户）还是“a river bank”（河岸）里。**上下文相关**（contextual）的表示则根据上下文为词的每次出现分别计算向量。[ELMo](https://aclanthology.org/N18-1202/)（Peters 等，2018）从一个双向循环语言模型中取得这些向量：这种网络沿两个方向各自逐词读入文本，并维护一个概括已读内容的状态向量，即它的隐状态（hidden state）。ELMo 把这些隐状态作为特征加到已有的任务模型中。另一种方法是迁移网络本身。[ULMFiT](https://aclanthology.org/P18-1031/)（Howard 和 Ruder，2018）先预训练（pretrain）一个循环语言模型，再在每个任务上对整个模型进行**微调**（fine-tuning）。GPT（Radford 等，2018）用一个 1.17 亿参数的 Transformer 解码器（decoder）做了同样的事，解码器根据前面的词元（token）预测每个词元（模块 4）；[BERT](https://aclanthology.org/N19-1423/)（Devlin 等，2019）则用 Transformer 编码器（encoder），它一次看到整个句子，训练目标之一是预测被遮盖的词元（模块 6）。经过微调的 BERT 模型在当时的大多数语言理解基准（benchmark）上名列榜首。

这里介绍预训练模型的三种常见用法。可以冻结它的**特征**（features），以这些特征为输入训练一个线性分类器，即**线性探针**（linear probe）。可以对它进行**微调**，为任务更新部分或全部权重。或者，如果它是语言模型，还可以对它进行**提示**（prompting）：把任务写进它的输入，完全不改动权重。

::: example 十个任务，三种方式
一个 1.1 亿参数、宽度为 768 的模型要适配十个分类任务，每个任务三个类别。若每个任务保存一份全量微调后的副本，光是主干网络就有 $1.1\times10^9$ 个参数，还没算分类头。线性探针为每个任务在一个共享模型上增加 $768\times3+3=2{,}307$ 个参数，总共 23,070 个。用提示指定任务无需新增训练参数，但任务说明和可能提供的示例会占用输入空间。
```check
same(10*110*10**6, 11*10**8)
same(768*3 + 3, 2307)
same(10*(768*3 + 3), 23070)
```
:::

## 一个模型，所有任务 {#one-model}

一种常见的微调方法是为每项任务设置单独的输出层（output layer）。[T5](https://arxiv.org/abs/1910.10683)（Raffel 等，2020）去掉了任务专用的部分：每个任务都变成文本到文本，任务名称写在输入里，例如“translate English to German: …”或“summarize: …”，答案则由同一个编码器-解码器（encoder–decoder）模型以文本形式生成，这个模型最大有 110 亿参数。GPT-2（Radford 等，2019）表明，大语言模型只凭输入中的一段描述，就能零样本（zero-shot）完成某些任务；[GPT-3](https://arxiv.org/abs/2005.14165)（Brown 等，2020）走得更远。GPT-3 是一个在 3,000 亿个词元上训练的 1,750 亿参数解码器，完全不经微调就能完成许多任务。它在输入中看到一段描述和几个示例，然后沿着这个模式接着写下去。这就是**上下文学习**（in-context learning）：没有示例时是零样本，有一些示例时是少样本（few-shot），两者都不做任何梯度更新。

变化的是规模。在这一系列模型中，少样本表现总体上随规模增大而改善。有些任务只有较大的模型才能取得明显高于随机猜测的分数。模块 10 会再讨论这类能力如何取决于衡量它们的方式。成本也变了：按每个参数每个词元约 6 次浮点运算（FLOPs）的规则（模块 4），GPT-3 的训练大约需要 $3.15\times10^{23}$ 次 FLOPs。

::: example GPT-3 的成本
$6ND=6\times175\times10^9\times300\times10^9=3.15\times10^{23}$ 次 FLOPs，与[原论文表 D.1](https://arxiv.org/pdf/2005.14165#page=46) 用更精确的参数量估出的 $3.14\times10^{23}$ 很接近。两年前的 GPT 有 1.17 亿参数：GPT-3 大约是它的 1,500 倍。
```check
same(6*175*10**9*300*10**9, Rational(315, 100)*10**23)
rounds(Rational(175*10**9, 117*10**6), "1496")
```
:::

## “基础模型”一词的含义 {#term}

2021 年，斯坦福大学的一个研究组给这类模型起了名字。[Bommasani 等](https://arxiv.org/abs/2108.07258)把**基础模型**（foundation model）定义为：在广泛的数据上训练（通常采用大规模的自监督），并能适配多种下游任务的模型。“自监督”（self-supervision）指标签来自数据本身，就像下一个词元那样。“基础”（foundation）一词强调，这样的模型本身并不完整：其他系统建立在它之上。

报告特别指出了两个性质。**涌现**（emergence）：模型的能力不是设计进去的，而是从训练中产生的，其中一些只在大规模时才出现，这使它们难以预测，也难以审计。**同质化**（homogenisation）：如今少数几个模型成了非常多应用的基础。采用同一基座模型（base model）的系统可能共享它的长处，也可能继承它的缺陷，例如数据中的偏见、知识上的空白或安全漏洞。报告还讨论了集中化问题：只有少数机构负担得起训练这类模型的费用。这个术语曾引起争论，有些人更喜欢平实一些的名字，但它最终沿用了下来。

::: compute 从计数得到词向量
统计合成语言中每个词出现在其他每个词两个词元以内的次数。词 $w$ 与邻居 $c$ 的点互信息（pointwise mutual information）是 $\log\frac{p(w,c)}{p(w)\,p(c)}$：两者相遇得比偶然情况下更频繁时为正，更少时为负。只保留它的正值，即正点互信息（PPMI），再保留它们的奇异值分解中的四个维度，看看哪些词最后靠在了一起。
```python
import random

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
text = [w for _ in range(20000) for w in sentence(rng)]
words = sorted(set(text))
index = {w: i for i, w in enumerate(words)}
counts = np.zeros((len(words), len(words)))
for i, w in enumerate(text):                          # neighbours up to two tokens away
    for j in range(max(0, i - 2), min(len(text), i + 3)):
        if j != i:
            counts[index[w], index[text[j]]] += 1
joint = counts / counts.sum()
independent = np.outer(joint.sum(1), joint.sum(0))   # p(w) p(c): how often the pair would meet by chance
with np.errstate(divide="ignore"):                    # log 0 = -inf for pairs that never meet
    pmi = np.log(joint / independent)                 # pointwise mutual information
ppmi = np.maximum(pmi, 0)                             # keep only pairs that meet more often than chance
U, S, Vt = np.linalg.svd(ppmi)
print("largest singular values:", " ".join(f"{s:.2f}" for s in S[:8]))
vectors = U[:, :4] * S[:4]                            # four dimensions per word
unit = vectors / np.linalg.norm(vectors, axis=1, keepdims=True)
cosine = unit @ unit.T


def nearest(w, n=3):
    order = np.argsort(-cosine[index[w]])
    return [words[o] for o in order if words[o] != w][:n]


for w in ("cat", "cats", "sees", "see", "red", "near"):
    print(f"{w:>5}: {', '.join(nearest(w))}")
classes = {"singular noun": [s for s, _ in NOUNS], "plural noun": [p for _, p in NOUNS],
           "singular verb": [s for s, _ in VERBS], "plural verb": [p for _, p in VERBS], "adjective": ADJECTIVES}
label = {w: c for c, ws in classes.items() for w in ws}
same_class = sum(label.get(nearest(w, 1)[0]) == c for w, c in label.items())
print(f"{same_class} of {len(label)} nouns, verbs and adjectives have a nearest neighbour of the same class")
for a, b in (("cat", "dog"), ("cat", "cats"), ("sees", "see")):
    print(f"cosine({a}, {b}) = {cosine[index[a], index[b]]:.3f}")
```
```output
largest singular values: 6.80 5.49 5.02 4.48 1.89 1.83 1.01 0.24
  cat: frog, bird, hen
 cats: mice, frogs, birds
 sees: follows, chases, likes
  see: follow, chase, like
  red: small, big, quiet
 near: ., the, follow
28 of 28 nouns, verbs and adjectives have a nearest neighbour of the same class
cosine(cat, dog) = 1.000
cosine(cat, cats) = 0.152
cosine(sees, see) = 0.045
```
:::

这些向量只从计数中学来，没有用任何标签，却把词分成了文法所用的类别。名词与动词分开，单数形式与复数形式分开，因为“a”和“some”以及动词的主谓一致把它们的上下文区分开了。四个奇异值远高于其余的，所以四个维度容纳了大部分结构。这些向量几乎无法区分“cat”和“dog”。文法对它们的用法完全相同，所以它们的上下文只因抽样噪声而不同，它们的向量也是如此，余弦相似度四舍五入到三位小数为 1.000。如果用文法精确的共现概率，它们的向量将完全相同。这是数据的性质，只看这些相同向量的分类器也会继承这一局限（练习 2.3）。

## 本站相关内容 {#elsewhere}

[线性代数，模块 11](../linear-algebra/module_11_ZH.html#svd) 讲解用来压缩计数的奇异值分解。[AI 系列模块 6](../ai/module_06_ZH.html#s7) 比较 BERT 这样的编码器、GPT 这样的解码器和 T5 这样的编码器-解码器，[AI 系列模块 7](../ai/module_07_ZH.html#s6) 讲解上下文学习和提示。[AI 系列模块 9](../ai/module_09_ZH.html) 通过后训练来适配预训练模型。

## 练习 {#exercises}

:::: exercise 余弦相似度 {#ex-2-1} ★
求 $u=(1,2,2)$ 与 $v=(2,1,2)$ 的余弦相似度。
::: solution
$u\cdot v=2+2+4=8$，$\|u\|=\|v\|=3$，所以余弦相似度为 $8/9\approx0.889$。
```check
uu, vv = Matrix([1, 2, 2]), Matrix([2, 1, 2])
same(uu.dot(vv), 8)
same(sqrt(uu.dot(uu)), 3)
same(sqrt(vv.dot(vv)), 3)
rounds(Rational(8, 9), "0.889")
```
:::
::::

:::: exercise 探针的代价 {#ex-2-2} ★★
一个冻结的 70 亿参数模型宽度为 4,096。为一个 10 类任务训练的线性探针要增加多少参数，占模型的多大比例？在这些探针加起来达到模型的 1% 之前，可以有多少个这样的任务共享这个模型？
::: solution
$4{,}096\times10+10=40{,}970$ 个参数，约为模型的 $5.9\times10^{-6}$，即 0.00059%。模型的 1% 是 $7\times10^7$ 个参数，够 1,708 个探针用：$7\times10^7/40{,}970\approx1{,}708.6$，所以第 1,709 个探针会使总量超过 1%。
```check
same(4096*10 + 10, 40970)
rounds(Rational(40970, 7*10**9)*100, "0.00059")
rounds(Rational(7*10**7, 40970), "1708.6")
same(floor(Rational(7*10**7, 40970)), 1708)
holds(1709*40970 > 7*10**7)
```
:::
::::

:::: exercise 继承来的缺陷 {#ex-2-3} ★★★
只保留主语中的名词为“cat”（标为 A）或“dog”（标为 B）的合成句子，两类数量相等。假设词向量按“动手计算”中的方法构建，但用的是文法精确的共现概率，而不是 20,000 个抽样句子，因此“cat”和“dog”得到相同的向量。把这些向量用作冻结特征，任何基于主语向量的探针最高能达到多少准确率？解释为什么基座模型中的缺陷会出现在由它适配出的每个模型中，以及要消除这个缺陷需要什么。
::: solution
在这套语法中，“cat”和“dog”的用法完全相同。它们在精确共现概率矩阵中对应的两行相同，所以词向量也相同。只看这个向量的确定性探针对两个主语会给出同一个答案。两类样本一样多，准确率就是 50%。即使随机选择答案，预测为 A 的概率对两类也相同，期望准确率仍是 50%。任何完全依赖这个冻结向量的系统都会继承这个盲点。这正是同质化的一种风险。要区分两者，可以直接利用原词的身份信息，也可以用带标签的样本分别微调两个词的嵌入。计算示例中，从样本估计出的两个向量略有不同，带偏置的探针可以将它们分开。这种差别来自抽样噪声，无法说明猫和狗在现实中有什么区别。
```check
same(Rational(1, 2)*1 + Rational(1, 2)*0, Rational(1, 2))
```
:::
::::

## 自测 {#quiz}

```quiz
? 在冻结模型上做线性探针，训练的是什么？
- [ ] 模型的每一个权重，针对一个任务
- [x] 只训练以模型特征为输入的线性分类器
- [ ] 什么也不训练：任务写在输入里
> 模型的权重保持不变；只学习探针的少量参数。

? 下面哪项体现了 GPT-3 的少样本提示用法？
- [x] 可以在输入中指定任务，只给几个示例，不改变权重
- [ ] Transformer 可以在每个任务上微调
- [ ] 词可以用向量表示
> 示例直接写入提示中。模型根据这些示例调整回答，无须梯度更新。

? 对基础模型而言，同质化指什么？
- [ ] 每个模型都在相同的数据上训练
- [x] 许多应用依赖少数几个基座模型，可能继承它们的长处和缺陷
- [ ] 所有任务都被转换成分类
> 基座模型的缺陷可能传到以它为基础的各个系统。
```
