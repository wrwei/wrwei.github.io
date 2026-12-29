---
title: 预训练目标
part: 2
minutes: 95
needs: 模块 5
lead: 比较从原始文本中构造训练信号的方法，了解每种方法适合哪些任务。
goals:
  - 描述因果语言建模、掩码语言建模、片段破坏、前缀语言模型、替换词元检测、中间填充和多词元预测
  - 统计每种训练目标下直接计入损失的位置数
  - 解释哪些目标适合编码器、解码器和编码器-解码器
---

## 掩码语言建模 {#mlm}

自监督预训练的目标来自文本本身。在模块 4 和 5 所用的**因果语言建模**（causal language modelling）中，解码器（decoder）根据可见的前缀预测下一个词元（token）。改变模型能看到的文本和需要预测的内容，就能构造出其他有用的训练任务。

[BERT](https://aclanthology.org/N19-1423/)（Devlin 等，2019）用双向编码器（encoder）进行**掩码语言建模**（masked language modelling）。先从可选词元中抽取约 15%，再将其中 80% 替换为 `[MASK]`，10% 替换为随机词元，10% 有意保持不变。模型要预测所有选中位置上的原词元。随机替换时也可能恰好抽到原词元。这样做可以减少模型对掩码标记的依赖，因为在下游任务中通常看不到这个标记。BERT 还学习判断第二段文字是第一段的真实下文，还是随机抽取的片段。[RoBERTa](https://arxiv.org/abs/1907.11692)（Liu 等，2019）去掉了这项任务，采用动态掩码、更大的批次和更多的训练数据，在基准测试中取得了更好的成绩。这里有多项设置同时改变。

同时看到左右两侧的上下文有助于消除歧义。只有被选中的位置直接计入掩码预测损失，其他位置仍能通过注意力收到梯度。因果模型则在每个有下一词元目标的位置上训练。

::: example BERT 的百分之十五
考虑 1,000 个可选词元。平均有 150 个被选中。其中 120 个换成 `[MASK]`，15 个随机替换，15 个有意保留，分别占全部词元的 12%、1.5% 和 1.5%。选中的 150 个位置都计入损失。给定起始标记后，因果模型可以预测全部 1,000 个词元。
```check
same(Rational(15, 100)*1000, 150)
same(Rational(8, 10)*150, 120)
same(Rational(1, 10)*150, 15)
same(Rational(120, 1000), Rational(12, 100))
same(Rational(1, 10)*Rational(15, 100), Rational(15, 1000))
```
:::

## 片段与前缀 {#spans}

[T5](https://arxiv.org/pdf/1910.10683#page=13)（Raffel 等，2020）比较了多种训练目标（objective），最后采用**片段破坏**（span corruption）。它移除约 15% 的词元，移除的是平均长度为 3 的连续片段。每个片段都用一个不同的**哨兵词元**（sentinel）替换，这里用 `<0>`、`<1>` 等记号表示。编码器读入受损的文本。按论文中的示意，解码器依次输出各个哨兵词元及对应的缺失片段，最后再输出一个哨兵词元。与复原整段原文相比，这样缩短了解码器的目标序列。

**前缀语言模型**（prefix LM）在前缀内部使用双向注意力。续写部分能看到整个前缀及已经写出的内容，只有续写部分计入损失。[UL2](https://arxiv.org/abs/2205.05131)（Tay 等，2022）混合使用多种去噪任务，包括普通的片段破坏、按顺序预测后文，以及采用更长片段或更高遮盖率的极端破坏。开头的模式词元标明任务类别。

::: example 破坏两个片段
破坏“the small cat near some dogs sees a bird .”中的“small cat”和“a bird”。输入变成`the <0> near some dogs sees <1> .`，从 10 个词元减为 8 个；目标是`<0> small cat <1> a bird <2>`，共 7 个词元。损失覆盖这 7 个目标词元。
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

[ELECTRA](https://arxiv.org/abs/2003.10555)（Clark 等，2020）把掩码反过来用。一个小型掩码语言模型，即生成器（generator），用看似合理的词元填充被掩码的位置。随后一个较大的模型，即判别器（discriminator），读取结果，把每个词元标为原始的或被替换的。若生成器恰好抽到原词元，该位置仍标为“原始”。用于下游任务的是判别器。**替换词元检测**（replaced-token detection）在每个位置都给出损失，这一点和因果建模一样，只不过每个位置上是一个是非题，而不是在整个词表中做选择。作者报告说，在一块 GPU 上训练四天的 ELECTRA-Small，在 GLUE 理解基准上胜过了最初的 GPT，而后者所用的计算量约为它的 30 倍。

为什么生成系统常用因果解码器？训练和生成都能直接使用同一个下一词元分布，任务说明和示例也可以直接写在提示中（模块 2）。编码器在检索和分类等任务上仍有用。[Raffel 等](https://arxiv.org/abs/1910.10683) 发现，编码器-解码器在去噪预训练后进行微调，表现出色。[Wang 等](https://arxiv.org/abs/2204.05832) 的对比实验则发现，若在预训练后直接用零样本提示，因果解码器表现最好。哪种模型更合适，取决于具体使用方式。

::: compute 五种目标，一段文本
为合成语言（synthetic language）中的一个句子构造输入与目标序列。符号 `·` 表示不计入损失的位置。示例只构造标签。真正运行前缀语言模型时，还需要注意力掩码，让前缀内部彼此可见，同时隐藏后文。替换词元检测则用随机词代替 ELECTRA 生成器给出的词。随后将文本分为每块 64 个词元，按每个原始词元统计输入长度和计入损失的位置数。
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

每块 64 个词元。在片段破坏示例中，移除的词元数取整后为 10，分成 3 个片段。因此编码器输入有 $64-10+3=57$ 个词元，解码器目标有 $10+3+1=14$ 个。表中这一行的输入列只计编码器一侧，其他行只有一条输入序列。前缀长度从 1 到 63 均匀抽取，所以目标占比的期望为一半。表中的 0.486 是样本平均值。这些计数不能直接用来比较计算量或信息量。因果模型每次从整个词表中预测一个词元，ELECTRA 判别器每次只做二分类。
```check
same(64 - 10 + 3, 57)
same(10 + 3 + 1, 14)
rounds(Rational(57, 64), "0.891")
rounds(Rational(14, 64), "0.219")
same(sum(Rational(64 - k, 64) for k in range(1, 64))/63, Rational(1, 2))
```

## 填充中间与预测更远的词元 {#fim}

因果解码器总是在输入之后生成新词元。而编程助手常常要在文件的中间写代码，光标之后和之前都有代码：一条 import 语句、一段文档字符串、一个写了一半的函数的其余部分。**中间填充**（fill-in-the-middle，FIM；[Bavarian 等，2022](https://arxiv.org/abs/2207.14255)）教会解码器做这件事，既不改变它的架构，也不改变它的训练目标，只改变它的数据。以一定的概率，即 **FIM 比例**（FIM rate），把一篇文档在两个随机的字符位置切开，分成前缀、中间和后缀三段。中间段移到最后，每段放在一个新的哨兵词元之后：`<PRE>` 前缀 `<SUF>` 后缀 `<MID>` 中间 `<EOT>`，这就是 **PSM** 顺序。然后模型照常从左到右训练，三段都计算损失。到达中间段时，它已经读过两侧，所以它学会写出把两侧连接起来的中间段，并在中间段与后缀衔接之处输出 `<EOT>`。要填补一处空缺，就用 `<PRE>` 前缀 `<SUF>` 后缀 `<MID>` 作为提示词，然后一直采样到 `<EOT>`。**SPM** 顺序，即 `<PRE>` `<SUF>` 后缀 `<MID>` 前缀 中间 `<EOT>`，把后缀放在最前面，使前缀直接接续到中间段。注意力只回看前文，所以为放在最前面的后缀算出的键和值不依赖于前缀，用户延长前缀时，助手可以保留它们。在论文的填充测试中，SPM 的得分也略高。

Bavarian 等训练了八种规模的模型，从 5,000 万到 69 亿个参数，分别在 1,000 亿个词元的代码和自然语言上训练，有的使用比例为 50% 的 FIM（两种顺序各占一半），有的不用。在这些实验中，使用 FIM 的模型学会了填充，同时其从左到右的损失和基准得分与对照模型相近，作者称这一性质为 **FIM-for-free**（几乎不牺牲续写表现就能学会填充）。他们的解释是，每一段仍然是从左到右预测的，所以模型学习的词元与以前一样多。在一项消融实验中，FIM 比例直到 90% 都没有损害从左到右的损失，只在 100% 时才受影响，而填充能力随比例提高而不断改善。他们建议使用 50% 到 90% 的比例，并在字符而不是词元处切分，这样模型也能学会在一个词元的中间开始和停止，而光标正可能落在那里。事后再学这项技能就要付出代价了：在他们的 16 种设置中，只有最激进的那一种，才让用 FIM 微调的从左到右模型赶上了在预训练中就使用 FIM 的模型；这种设置以 90% 的 FIM 比例和预训练学习率，再训练 500 亿个词元，相当于其预训练的一半。[DeepSeek-V3](https://arxiv.org/pdf/2412.19437#page=22)（DeepSeek-AI，2024）按 PSM 顺序对 10% 的文档使用了 FIM。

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

**多词元预测**（multi-token prediction；[Gloeckle 等，2024](https://arxiv.org/abs/2404.19737)）对每个位置要求更多。一个共享的主干连接 $n$ 个输出头，每个头是一个 Transformer 层，它们都使用同一个输出矩阵。第 $i$ 个头给出第 $t+i$ 个词元上的分布 $p_i$，损失把这 $n$ 个交叉熵相加，目标超出序列末尾的项不计：
$$
\mathcal L_n=-\sum_t\sum_{i=1}^n\log p_i(x_{t+i}\mid x_{\le t}).
$$
为保持参数量不变，作者每增加一个预测头，就从主干中取出一层用于这个头。对最小的代码模型，预测四个词元的效果比预测一个更差。根据[表 S7](https://arxiv.org/pdf/2404.19737#page=16)，当模型有 130 亿个参数时，HumanEval 上的 pass@1 从 14.1% 升至 15.8%，MBPP 上则从 26.0% 升至 30.5%。两者的相对增幅分别约为 12% 和 17%。在多项选择语言基准测试中，预测四个词元的表现略差，但在摘要任务上有所改善。
```check
rounds(100*Rational(158-141, 141), "12")
rounds(100*Rational(305-260, 260), "17")
```

训练结束后，可以去掉额外的预测头，也可以将它们用于贪心**自投机解码**（self-speculative decoding）。这些头提出后续几个词元的候选。下一次前向传播时，用下一词元预测头逐一核对，保留第一个不一致位置之前的所有候选。一个含 70 亿个参数、使用四个预测头的模型在生成代码时，速度达到原来的 3.0 倍，平均每 3 个候选接受 2.5 个。生成文本时，速度达到原来的 2.7 倍。

[DeepSeek-V3](https://arxiv.org/pdf/2412.19437#page=23) 额外预测一个词元，预测时可以利用紧邻目标之前的词元。它的多词元预测模块是一个 Transformer 块，与主模型共享嵌入和输出层；它把主模型在位置 $t$ 的表示与第 $t+1$ 个词元的嵌入结合起来，预测第 $t+2$ 个词元。该模块的交叉熵加权后加到主损失上，权重在前 10 万亿个训练词元中为 $\lambda=0.3$，在最后 4.8 万亿个中为 0.1。在 [DeepSeek 对两种规模模型的消融实验](https://arxiv.org/pdf/2412.19437#page=26)中，这个模块改善了大多数基准，较大模型的 HumanEval 从 44.5% 提高到 53.7%，而推理时不增加任何成本，因为推理时可以把它丢掉。如果保留它，它可以为投机解码提出第二个候选词元。[DeepSeek 报告](https://arxiv.org/pdf/2412.19437#page=35)，这类候选中有 85% 到 90% 被接受，解码吞吐量达到原来的 1.8 倍。

## 本站相关内容 {#elsewhere}

[AI 系列模块 6](../ai/module_06_ZH.html#s7) 比较了这些目标所训练的三种模型结构：编码器、解码器和编码器-解码器。[AI 系列模块 7](../ai/module_07_ZH.html#s1) 跟随用因果语言建模训练的解码器，一直讲到真实规模。[AI 系列模块 10](../ai/module_10_ZH.html#s9) 讲解投机解码，多词元预测的输出头可以驱动它。

## 练习 {#exercises}

:::: exercise 长序列中的掩码 {#ex-6-1} ★
按这里简化的 BERT 方案，512 个可选词元各以 15% 的概率被选中。被选中的词元数期望是多少？其中分到 `[MASK]`、随机替换和保持不变三个分支的词元数期望各是多少？
::: solution
平均有 $0.15\times512=76.8$ 个词元被选中。其中 $0.8\times76.8=61.44$ 个进入 `[MASK]` 分支，随机替换和有意保留这两个分支各有 7.68 个。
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
输入是`some <0> chase a <1> .`，共 6 个词元；目标是`<0> big dogs <1> small cat <2>`，共 7 个词元。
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

:::: exercise 用掩码模型生成文本 {#ex-6-3} ★★★
为什么普通的从左到右生成更符合因果训练目标？与 BERT 的掩码训练有何区别？若独立填入两个被遮盖的位置，可能出现什么问题？
::: solution
因果模型学习的是 $p(x_t\mid x_{<t})$。生成时先采样 $x_1$，再在给定 $x_1$ 的条件下采样 $x_2$，依此类推。这与训练时的预测任务一致。掩码模型通常根据左右两侧的上下文预测被选中的词元。也可以在前缀末尾加一个 `[MASK]`，采样填入的词元，再重复这一过程。这样同样能通过链式法则定义序列分布，但反复只遮盖末尾位置与 BERT 通常的训练方式不同。

考虑合成语言中的“the `[MASK]` `[MASK]` a bird .”。缺失的名词与动词必须保持单复数一致。单看任一位置，单数与复数的概率相等。即使边际分布预测完全正确，独立采样仍有一半的概率使两者不一致。先填一个位置再重新预测另一个位置，后一次预测就能利用前一次的结果。
```check
same(Rational(1, 2)*Rational(1, 2) + Rational(1, 2)*Rational(1, 2), Rational(1, 2))
```
:::
::::

## 自测 {#quiz}

```quiz
? 按简化的 BERT 方案，平均有多大比例的可选词元分到 `[MASK]` 分支？
- [ ] 15%
- [x] 12%
- [ ] 1.5%
> 选中的 15% 中有 80% 进入掩码分支。随机替换和有意保留这两个分支各占全部可选词元的 1.5%。

? 为什么 ELECTRA 的判别器比 BERT 从更多的位置学习？
- [ ] 它读入的序列更长
- [x] 它把每个词元标为原始或被替换，所以每个位置都产生损失
- [ ] 它使用更大的词表
> BERT 的掩码词元预测损失只在选中的位置上计算，这些位置约占可选位置的 15%。

? 给定起始标记，哪种目标让模型只根据前文依次预测每一个词元？
- [x] 因果语言建模
- [ ] 掩码语言建模
- [ ] 替换词元检测
> 按链式法则，它的条件概率相乘就得到任意序列的概率，所以依次从中采样就能生成文本。
```
