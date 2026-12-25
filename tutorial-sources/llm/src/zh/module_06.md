---
title: 预训练目标
part: 2
minutes: 85
needs: 模块 5
lead: 比较把原始文本变成训练信号的几种方式，并看看解码器为什么胜出。
goals:
  - 描述因果语言建模、掩码语言建模、片段破坏、前缀语言模型和替换词元检测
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

## 本站相关内容 {#elsewhere}

[AI 系列模块 6](../ai/module_06_ZH.html#s7) 比较了这些目标所训练的三种模型结构：编码器、解码器和编码器-解码器。[AI 系列模块 7](../ai/module_07_ZH.html#s1) 跟随用因果语言建模训练的解码器，一直讲到真实规模。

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
