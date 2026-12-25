---
title: 预训练目标
part: 2
minutes: 95
needs: 模块 5
lead: 比较把原始文本变成训练信号的几种方式，并看看解码器为什么胜出。
goals:
  - 描述因果语言建模、掩码语言建模、片段破坏、前缀语言模型、替换词元检测、中间填充和多词元预测
  - 计算每种目标能从每个序列的多大部分中学习
  - 解释哪些目标适合编码器、解码器和编码器-解码器
---

## 掩码语言建模 {#mlm}

预训练需要一种任务，它的答案可以从文本中免费得到。预测下一个词元（token）就是这样的任务；模块 4 和 5 用的就是它。这就是**因果语言建模**（causal language modelling），它适合注意力只回看前文的解码器（decoder）。它不是唯一的选择，而且有好几年它都不是最受青睐的那个。

BERT（Devlin 等，2019）在编码器（encoder）上使用**掩码语言建模**（masked language modelling），编码器的注意力是双向的。它随机选出 15% 的词元。其中 80% 替换成特殊的 [MASK] 词元，10% 替换成随机词元，10% 保持不变；模型必须在每个被选中的位置上预测原来的词元。让一部分被选中的词元保持不变或换成随机词元很重要，因为模型日后微调（fine-tuning）时，[MASK] 从不出现。由于它看到的任何词元（而不只是 [MASK]）都可能是要它预测的，它必须为每个词元都保持良好的表示（representation）。BERT 还要预测两个句子是否前后相接。RoBERTa（Liu 等，2019）去掉了这个任务，每次看到一个序列时都重新抽取掩码，并且训练得更久、batch 更大、文本量是原来的十倍，效果明显更好。

能看到两侧，使每次预测更容易、表示更丰富，这就是编码器在理解类任务上表现如此出色的原因。代价是只有被选中的 15% 的位置产生损失。因果模型则从每个位置学习。

::: example BERT 的百分之十五
在 1,000 个词元中，BERT 大约选出 150 个。其中约 120 个变成 [MASK]，15 个变成随机词元，15 个保持不变：分别占全部词元的 12%、1.5% 和 1.5%。损失来自这 150 个被选中的位置，而同一段文本上的因果语言模型有 1,000 个。
```check
same(Rational(15, 100)*1000, 150)
same(Rational(8, 10)*150, 120)
same(Rational(1, 10)*150, 15)
same(Rational(120, 1000), Rational(12, 100))
same(Rational(1, 10)*Rational(15, 100), Rational(15, 1000))
```
:::

## 片段与前缀 {#spans}

T5（Raffel 等，2020）在同一个编码器-解码器（encoder–decoder）模型中比较了许多训练目标（objective），最后选定了**片段破坏**（span corruption）。它以平均长度为 3 的连续片段为单位丢掉约 15% 的词元，并把每个片段替换成一个**哨兵词元**（sentinel），即 <0> 或 <1> 这样的特殊词元。编码器读入被破坏的文本，解码器写出缺失的片段，每个片段跟在各自的哨兵词元之后，最后再以一个哨兵词元结尾。目标序列很短，所以训练开销更小；而且解码器学会的是生成文本，而不只是填单个空。

**前缀语言模型**（prefix LM）介于编码器和解码器之间：注意力在前缀上是双向的，在前缀之后只回看前文；损失覆盖前缀之后的部分。UL2（Tay 等，2022）在这类任务的混合上训练一个模型，这些任务称为去噪器（denoiser）。其中包括普通的片段破坏、前缀语言建模，以及使用长片段或高破坏率的极端破坏，序列开头的一个词元告诉模型它面对的是哪种任务。

::: example 破坏两个片段
破坏“the small cat near some dogs sees a bird .”中的“small cat”和“a bird”。输入变成“the <0> near some dogs sees <1> .”，从 10 个词元减为 8 个；目标是“<0> small cat <1> a bird <2>”，共 7 个词元。损失覆盖这 7 个目标词元。
```check
sentence_ = "the small cat near some dogs sees a bird .".split()
inp = sentence_[:1] + ["<0>"] + sentence_[3:7] + ["<1>"] + sentence_[9:]
tgt = ["<0>"] + sentence_[1:3] + ["<1>"] + sentence_[7:9] + ["<2>"]
holds(" ".join(inp) == "the <0> near some dogs sees <1> .")
holds(" ".join(tgt) == "<0> small cat <1> a bird <2>")
same((len(sentence_), len(inp), len(tgt)), (10, 8, 7))
```
:::

## 替换词元检测 {#electra}

ELECTRA（Clark 等，2020）把掩码反过来用。一个小型掩码语言模型，即生成器（generator），用看似合理的词元填充被掩码的位置。随后一个较大的模型，即判别器（discriminator），读取结果，把每个词元标为原始的或被替换的。最终保留的是判别器。**替换词元检测**（replaced-token detection）在每个位置都给出损失，这一点和因果建模一样，只不过每个位置上是一个是非题，而不是在整个词表中做选择。作者报告说，在一块 GPU 上训练四天的 ELECTRA-Small，在 GLUE 理解基准上胜过了最初的 GPT，而后者所用的计算量约为它的 30 倍。

那么，为什么胜出的是用因果语言建模训练的解码器？它们从每个位置学习，得到的答案也是信息最丰富的那一种。训练它们的同一个目标也让它们能够生成，所以一个模型就能完成任何写成文本的任务；从 GPT-3 开始，许多任务只需要一个提示词（模块 2）。这个目标很简单，没有需要调节的掩码方案，而且能够扩展规模。用掩码训练的编码器在需要廉价地把文本变成向量或标签的场合仍然有用，比如搜索和分类。不过，这场胜利并非全面：在对照比较中，用去噪训练的编码器-解码器在预训练后再微调的任务上表现最好（Raffel 等，2020），而在预训练后直接用提示词时，因果解码器表现最好（Wang 等，2022）。最终起决定作用的是通用性和简单性。

::: compute 五种目标，一段文本
为合成语言（synthetic language）中的一个句子构造每种目标的训练对。然后在每块 64 个词元的文本上，按每个文本词元平均，统计有多少个位置带有损失，以及输入有多长。
```python
import random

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


WORDS = sorted({w for pair in NOUNS + VERBS for w in pair} | set(ADJECTIVES) | {"the", "a", "some", "near", "."})


def causal_lm(tokens, rng):
    """Predict every token from the ones before it; <s> starts the sequence."""
    return ["<s>"] + tokens[:-1], tokens


def masked_lm(tokens, rng, rate=0.15):
    """BERT: select 15%; of those, 80% become [MASK], 10% a random word, 10% stay. Predict the selected."""
    inputs, targets = [], []
    for w in tokens:
        if rng.random() < rate:
            u = rng.random()
            inputs.append("[MASK]" if u < 0.8 else rng.choice(WORDS) if u < 0.9 else w)
            targets.append(w)
        else:
            inputs.append(w)
            targets.append("·")                       # no loss at this position
    return inputs, targets


def span_corruption(tokens, rng, rate=0.15, mean_span=3):
    """T5: drop about 15% of the tokens in spans of mean length 3, each replaced by a sentinel."""
    n = len(tokens)
    noise = max(1, round(rate * n))
    spans = max(1, round(noise / mean_span))

    def split(total, parts):                          # a random split of total into parts positive pieces
        cuts = sorted(rng.sample(range(1, total), parts - 1))
        return [b - a for a, b in zip([0] + cuts, cuts + [total])]

    inputs, targets, i = [], [], 0
    for k, (keep, drop) in enumerate(zip(split(n - noise, spans), split(noise, spans))):
        inputs += tokens[i:i + keep] + [f"<{k}>"]
        targets += [f"<{k}>"] + tokens[i + keep:i + keep + drop]
        i += keep + drop
    return inputs, targets + [f"<{spans}>"]


def prefix_lm(tokens, rng):
    """Attention both ways over <s> and the prefix, only backwards after it; predict the rest from left to right."""
    cut = rng.randrange(1, len(tokens))
    return ["<s>"] + tokens[:-1], ["·"] * cut + tokens[cut:]


def replaced_token(tokens, rng, rate=0.15):
    """ELECTRA, with random words standing in for its small generator: label every position."""
    inputs = [rng.choice(WORDS) if rng.random() < rate else w for w in tokens]
    return inputs, ["replaced" if a != b else "original" for a, b in zip(inputs, tokens)]


OBJECTIVES = {"causal LM": causal_lm, "masked LM": masked_lm, "span corruption": span_corruption,
              "prefix LM": prefix_lm, "replaced token": replaced_token}
example = sentence(random.Random(7))
print("sentence:", " ".join(example))
for name, objective in OBJECTIVES.items():
    inputs, targets = objective(example, random.Random(4))
    print(f"{name}\n  input : {' '.join(inputs)}\n  target: {' '.join(targets)}")

rng = random.Random(0)
stream = [w for _ in range(4000) for w in sentence(rng)]
chunks = [stream[i:i + 64] for i in range(0, len(stream) - 63, 64)]
n = 64 * len(chunks)
print(f"over {len(chunks)} chunks of 64 tokens, per token of text:")
print("objective        loss positions  input tokens")
for name, objective in OBJECTIVES.items():
    r, losses, length = random.Random(1), 0, 0
    for chunk in chunks:
        inputs, targets = objective(chunk, r)
        losses += sum(t != "·" for t in targets)
        length += len(inputs)
    print(f"{name:16s} {losses / n:15.3f} {length / n:13.3f}")
```
```output
sentence: the cats near a fox see some small cats .
causal LM
  input : <s> the cats near a fox see some small cats
  target: the cats near a fox see some small cats .
masked LM
  input : the [MASK] near [MASK] fox see some small cats .
  target: · cats · a · · · · · ·
span corruption
  input : the cats near a fox see some small <0>
  target: <0> cats . <1>
prefix LM
  input : <s> the cats near a fox see some small cats
  target: · · · · fox see some small cats .
replaced token
  input : the near near a fox see some small cats .
  target: original replaced original original original original original original original original
over 489 chunks of 64 tokens, per token of text:
objective        loss positions  input tokens
causal LM                  1.000         1.000
masked LM                  0.151         1.000
span corruption            0.219         0.891
prefix LM                  0.486         1.000
replaced token             1.000         1.000
```
:::

在单个句子上，这些目标看起来差不多，但统计数字并不相同。因果模型和 ELECTRA 的判别器在每个位置都有损失。BERT 的掩码只在 15% 的位置上有损失。前缀语言模型大约在一半的位置上有损失，具体取决于前缀在哪里结束。T5 的片段破坏把输入缩短到文本长度的 89%，而它的目标（被丢掉的词元加上各自的哨兵词元）长度是文本的 22%。不过，各个损失位置上的问题并不是同一类。因果模型在每个位置上都要在整个词表中做选择，而 ELECTRA 的判别器只需回答是或否。

## 填充中间与预测更远的词元 {#fim}

因果模型只能续写文本。而编程助手常常要在文件的中间写代码，光标之后和之前都有代码：一条 import 语句、一段文档字符串、一个写了一半的函数的其余部分。**中间填充**（fill-in-the-middle，FIM；Bavarian 等，2022）教会解码器做这件事，既不改变它的架构，也不改变它的训练目标，只改变它的数据。以一定的概率，即 **FIM 比例**（FIM rate），把一篇文档在两个随机的字符位置切开，分成前缀、中间和后缀三段。中间段移到最后，每段放在一个新的哨兵词元之后：`<PRE>` 前缀 `<SUF>` 后缀 `<MID>` 中间 `<EOT>`，这就是 **PSM** 顺序。然后模型照常从左到右训练，三段都计算损失。到达中间段时，它已经读过两侧，所以它学会写出把两侧连接起来的中间段，并在中间段与后缀衔接之处输出 `<EOT>`。要填补一处空缺，就用 `<PRE>` 前缀 `<SUF>` 后缀 `<MID>` 作为提示词，然后一直采样到 `<EOT>`。**SPM** 顺序，即 `<PRE>` `<SUF>` 后缀 `<MID>` 前缀 中间 `<EOT>`，把后缀放在最前面，使前缀直接接续到中间段。注意力只回看前文，所以为放在最前面的后缀算出的键和值不依赖于前缀，用户延长前缀时，助手可以保留它们。SPM 的填充效果也略好一些。

Bavarian 等训练了八种规模的模型，从 5,000 万到 69 亿个参数，分别在 1,000 亿个词元的代码和自然语言上训练，有的使用比例为 50% 的 FIM（两种顺序各占一半），有的不用。使用 FIM 的模型学会了填充，同时在从左到右的损失和基准得分上与其他模型持平，作者称这一性质为 **FIM-for-free**（FIM 不花代价）。他们的解释是，每一段仍然是从左到右预测的，所以模型学习的词元与以前一样多。在一项消融实验中，FIM 比例直到 90% 都没有损害从左到右的损失，只在 100% 时才受影响，而填充能力随比例提高而不断改善。他们建议使用 50% 到 90% 的比例，并在字符而不是词元处切分，这样模型也能学会在一个词元的中间开始和停止，而光标正可能落在那里。事后再学这项技能就要付出代价了：在他们的 16 种设置中，只有最激进的那一种，才让用 FIM 微调的从左到右模型赶上了在预训练中就使用 FIM 的模型；这种设置以 90% 的 FIM 比例和预训练学习率，再训练 500 亿个词元，相当于其预训练的一半。DeepSeek-V3（DeepSeek-AI，2024）按 PSM 顺序对 10% 的文档使用了 FIM。

::: example 移动中间段
合成语言的词元就是单词，所以在单词之间切分。把“the small cat near some dogs sees a bird .”切成前缀“the small cat”、中间“near some dogs”和后缀“sees a bird .”。按 PSM 顺序，序列为 `<PRE> the small cat <SUF> sees a bird . <MID> near some dogs <EOT>`，10 个单词共 14 个词元。每个单词仍然只作为目标出现一次，但它的上下文变了。“near”是根据 7 个单词（前缀和整个后缀）预测的，而从左到右时它看到 3 个。“sees”是根据前缀的 3 个单词预测的，而从左到右时它看到 6 个，所以它不再依赖于中间段。在“dogs”之后，目标是 `<EOT>`：中间段已经完整。在这个文法中，能让它仍然是一个句子的中间段只有两种：空段和一个 near 短语；模型必须学会写出与两侧都吻合的中间段。推理时，提示词是直到 `<MID>` 为止的前 10 个词元。按 SPM 顺序，即 `<PRE> <SUF> sees a bird . <MID> the small cat near some dogs <EOT>`，连“the”都能看到后缀的 4 个单词。
```check
fim_ = "the small cat near some dogs sees a bird .".split()
pre_, mid_, suf_ = fim_[:3], fim_[3:6], fim_[6:]
psm_ = ["<PRE>"] + pre_ + ["<SUF>"] + suf_ + ["<MID>"] + mid_ + ["<EOT>"]
holds(" ".join(psm_) == "<PRE> the small cat <SUF> sees a bird . <MID> near some dogs <EOT>")
same((len(fim_), len(psm_)), (10, 14))
holds(sorted(w_ for w_ in psm_ if w_[0] != "<") == sorted(fim_))
def seen_(seq_, word_):                     # the words before word_, sentinels left out
    return [w_ for w_ in seq_[:seq_.index(word_)] if w_[0] != "<"]
same((len(seen_(psm_, "near")), len(seen_(fim_, "near"))), (7, 3))
same((len(seen_(psm_, "sees")), len(seen_(fim_, "sees"))), (3, 6))
holds(psm_[psm_.index("dogs") + 1] == "<EOT>")
same(len(psm_[:psm_.index("<MID>") + 1]), 10)
spm_ = ["<PRE>", "<SUF>"] + suf_ + ["<MID>"] + pre_ + mid_ + ["<EOT>"]
holds(" ".join(spm_) == "<PRE> <SUF> sees a bird . <MID> the small cat near some dogs <EOT>")
same(len(seen_(spm_, "the")), 4)
```
:::

**多词元预测**（multi-token prediction；Gloeckle 等，2024）对每个位置要求更多。一个共享的主干连接 $n$ 个输出头，每个头是一个 Transformer 层，它们都使用同一个输出矩阵。第 $i$ 个头给出第 $t+i$ 个词元上的分布 $p_i$，损失把这 $n$ 个交叉熵相加：
$$
\mathcal L_n=-\sum_t\sum_{i=1}^n\log p_i(x_{t+i}\mid x_{\le t}).
$$
他们比较的是参数量相同的模型，每个额外的头所用的层都从主干中拿走。在代码上，收益随规模增长：对最小的模型，预测四个词元比预测一个词元更差，但在 130 亿个参数时，它首次尝试就解出的 HumanEval 题目比下一词元预测多 12%，MBPP 题目多 17%。在多项选择的语言基准上，它毫无收益，预测四个词元还略差一些，不过它改善了摘要。训练之后，额外的头可以丢掉，也可以用于**自投机解码**（self-speculative decoding）：它们提议接下来的几个词元，下一次前向传播用下一词元头检验这些提议，与之一致的提议保留下来，直到第一个不一致处为止。在一个 70 亿参数的模型上用四个头，代码的生成速度是原来的 3.0 倍，平均每 3 个提议接受 2.5 个；文本的生成速度是原来的 2.7 倍。

DeepSeek-V3 多预测一个词元，并让这个预测看到它前面的那个词元。它的多词元预测模块是一个 Transformer 块，与主模型共享嵌入和输出层；它把主模型在位置 $t$ 的表示与第 $t+1$ 个词元的嵌入结合起来，预测第 $t+2$ 个词元。该模块的交叉熵加权后加到主损失上，权重在前 10 万亿个训练词元中为 $\lambda=0.3$，在最后 4.8 万亿个中为 0.1。在 DeepSeek 两种规模的消融实验中，这个模块改善了大多数基准，较大模型的 HumanEval 从 44.5% 提高到 53.7%，而推理时不增加任何成本，因为推理时可以把它丢掉。如果保留它，它可以为投机解码起草下下个词元：它起草的词元有 85% 到 90% 被接受，每秒生成的词元数是原来的 1.8 倍。

## 本站相关内容 {#elsewhere}

[AI 系列模块 6](../ai/module_06_ZH.html#s7) 比较了这些目标所训练的三种模型结构：编码器、解码器和编码器-解码器。[AI 系列模块 7](../ai/module_07_ZH.html#s1) 跟随用因果语言建模训练的解码器，一直讲到真实规模。[AI 系列模块 10](../ai/module_10_ZH.html#s9) 讲解投机解码，多词元预测的输出头可以驱动它。

## 练习 {#exercises}

:::: exercise 长序列中的掩码 {#ex-6-1} ★
BERT 读入长度为 512 个词元的序列。平均而言，一个序列中有多少个词元被选中？其中分别有多少个变成 [MASK]、随机词元和保持不变的词元？
::: solution
平均有 $0.15\times512=76.8$ 个词元被选中：其中 $0.8\times76.8=61.44$ 个变成 [MASK]，变成随机词元和保持不变的各有 7.68 个。
```check
same(Rational(15, 100)*512, Rational(768, 10))
same(Rational(8, 10)*Rational(768, 10), Rational(6144, 100))
same(Rational(1, 10)*Rational(768, 10), Rational(768, 100))
```
:::
::::

:::: exercise 手工做片段破坏 {#ex-6-2} ★★
破坏“some big dogs chase a small cat .”中的片段“big dogs”和“small cat”。写出输入和目标，并数一数它们各有多少个词元。
::: solution
输入是“some <0> chase a <1> .”，共 6 个词元；目标是“<0> big dogs <1> small cat <2>”，共 7 个词元。
```check
words6 = "some big dogs chase a small cat .".split()
inp6 = words6[:1] + ["<0>"] + words6[3:5] + ["<1>"] + words6[7:]
tgt6 = ["<0>"] + words6[1:3] + ["<1>"] + words6[5:7] + ["<2>"]
holds(" ".join(inp6) == "some <0> chase a <1> .")
holds(" ".join(tgt6) == "<0> big dogs <1> small cat <2>")
same((len(inp6), len(tgt6)), (6, 7))
```
:::
::::

:::: exercise 为什么 BERT 不能直接写出文本 {#ex-6-3} ★★★
解释为什么像 BERT 这样的掩码语言模型不加改动就不能从左到右生成文本，而因果语言模型可以。
::: solution
因果模型被训练为在每个位置给出 $p(x_t\mid x_{<t})$，按链式法则，这些条件概率相乘就是整个序列的概率。生成时，先采样 $x_1$，再在给定 $x_1$ 的条件下采样 $x_2$，依此类推：每一步都恰好是模型训练时所做的事。掩码模型被训练为根据两侧的上下文预测被掩码的词元，而且只有约 15% 的位置被掩码。生成时没有右侧的上下文，而它的表示是用双向注意力构建的，会依赖尚不存在的词元。它对多个被掩码位置的预测也是分别做出的，因此不一定能拼合成一个联合分布。在合成语言中，“the [MASK] [MASK] a bird .”只能填入单复数相同的一个名词和一个动词；如果分别抽取，每个位置上单数和复数的可能性相等，那么两者有一半的时候不一致。要用它来生成，就必须做些改动：要么用因果掩码重新训练，要么分多轮一次填一个掩码，这样更慢，也没有链式法则的保证。
```check
same(Rational(1, 2)*Rational(1, 2) + Rational(1, 2)*Rational(1, 2), Rational(1, 2))
```
:::
::::

## 自测 {#quiz}

```quiz
? 按照 BERT 的方案，全部词元中有多大比例被替换为 [MASK]？
- [ ] 15%
- [x] 12%
- [ ] 1.5%
> 被选中的 15% 中的 80%；另有 1.5% 变成随机词元，1.5% 保持不变。

? 为什么 ELECTRA 的判别器比 BERT 从更多的位置学习？
- [ ] 它读入的序列更长
- [x] 它把每个词元标为原始或被替换，所以每个位置都产生损失
- [ ] 它使用更大的词表
> BERT 的损失只来自被选中做掩码的那 15% 的位置。

? 哪种目标既在每个位置产生损失，又能让模型生成文本？
- [x] 因果语言建模
- [ ] 掩码语言建模
- [ ] 替换词元检测
> 按链式法则，它的条件概率相乘就得到任意序列的概率，所以依次从中采样就能生成文本。
```
