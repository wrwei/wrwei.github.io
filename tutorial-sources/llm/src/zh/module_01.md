---
title: 预测下一个词元
part: 1
minutes: 80
needs: 概率与对数（[AI 与大语言模型的数学基础，模块 1](../ai-maths/module_01_ZH.html) 到 [3](../ai-maths/module_03_ZH.html)）
lead: 用预测效果衡量语言模型，算出期望损失的理论下限。
goals:
  - 计算交叉熵、困惑度和每字节比特数，并在它们之间换算
  - 通过计数拟合 n 元模型，并解释它们为什么需要平滑
  - 解释为什么信源的熵是模型期望损失的下限
---

## 模型是下一个词元的分布 {#loss}

**语言模型**（language model）在文本的每个位置上，给接下来可能出现的每个词元（token）一个概率：$p(x_t\mid x_{<t})$，其中 $x_{<t}$ 是位置 $t$ 之前的词元。词元是文本的单位，眼下不妨把它看作一个词；模块 3 会说明真实的模型如何把文本切成词元。根据概率的链式法则，这些条件概率相乘，就得到这段长度为 $T$ 的前缀的概率：
$$
p(x_1,\dots,x_T)=\prod_{t=1}^{T}p(x_t\mid x_{<t}).
$$
如果还要评价模型能否在文档末尾停止，就把结束词元也纳入预测目标。评判一个模型，要看它给没见过的文本多大的概率。它在一段 $T$ 个词元的留出文本（held-out text）上的**交叉熵**（cross-entropy）就是平均惊异度（surprise），
$$
\mathcal L=-\frac1T\sum_{t=1}^{T}\log_2p(x_t\mid x_{<t}),
$$
单位是比特/词元。用自然对数时单位是奈特（nat），1 比特等于 $\ln2\approx0.693$ 奈特。训练时最小化训练文本上的损失，再用单独留出的文本评估模型。它的**困惑度**（perplexity）$2^{\mathcal L}$（以奈特计时为 $e^{\mathcal L}$），可以理解为产生相同平均惊异度的等概率选项数。困惑度为 4，表示实际出现的词元带来的平均惊异度与等概率四选一时相同。

::: example 三个词元
某个模型给一段文本的三个词元分别赋予概率 0.5、0.25 和 0.125。它们的惊异度分别是 1、2 和 3 比特，所以交叉熵是每词元 2 比特，困惑度是 $2^2=4$。以奈特计，损失为 $2\ln2\approx1.386$。
```check
bits = [-log(pk, 2) for pk in (Rational(1, 2), Rational(1, 4), Rational(1, 8))]
same(bits, [1, 2, 3])
same(sum(bits)/3, 2)
same(2**(sum(bits)/3), 4)
rounds(2*log(2), "1.386")
```
:::

每词元得分取决于文本怎样切分。要比较不同的分词器（tokenizer），先取同一串原始字节，分别做无损编码。每个模型为自己的分词器选出的词元序列给出总编码代价 $-\log_2 p(x_1,\dots,x_T)$ 比特。除以原始字节数，就得到**每字节比特数**（bits per byte），也就是每词元比特数乘以每字节词元数。这样便有了共同的比较单位。如果多个词元序列可以解码为同一段文本，计算文本本身的概率时要[把这些序列的概率相加](https://aclanthology.org/2021.emnlp-main.161/)。这里仅对各分词器选出的序列打分。

::: example 两个分词器，同一段文本
两个模型读同一段 1,200 字节的文本。模型 A 把它切成 300 个词元，得分为每词元 3.6 比特；模型 B 把它切成 400 个词元，得分为 2.8。按每词元困惑度看，B 看起来好得多：B 是 $2^{2.8}\approx6.96$，A 是 $2^{3.6}\approx12.1$。但 A 每字节花 $300\times3.6/1200=0.9$ 比特，B 花 $400\times2.8/1200\approx0.933$ 比特：A 每字节所用的比特更少。
```check
rounds(2**Rational(28, 10), "6.96")
rounds(2**Rational(36, 10), "12.1")
same(Rational(300*36, 10)/1200, Rational(9, 10))
rounds(Rational(400*28, 10)/1200, "0.933")
```
:::

## 计数：n 元模型 {#ngrams}

估计概率的一种简单方法是计数。**n 元模型**（n-gram model）假设下一个词元只取决于它前面的 $n-1$ 个词元，并这样估计：
$$
p(w\mid c)=\frac{\#(c,w)}{\#(c)},
$$
其中 $c$ 是由 $n-1$ 个词元组成的上下文（context），$\#(c,w)$ 是训练文本中 $c$ 后面紧跟着 $w$ 的次数，$\#(c)$ 只统计该上下文后面还有词元的次数。上下文计数为正时，这就是极大似然估计（AI 与大语言模型的数学基础，模块 2）。**一元**（unigram）模型不看上下文，**二元**（bigram）模型往回看一个词元，**三元**（trigram）模型往回看两个。

若训练时见过某个上下文，却没见过某个词元紧随其后，模型就给这个后续词元零概率。留出文本中只要出现一次这样的组合，交叉熵就是无穷大。若上下文从未出现，计数公式给出 $0/0$。上下文越长，这些问题越常见。**平滑**（smoothing）为没见过的事件预留概率。**加 $k$ 平滑**（additive smoothing）对每种上下文下的每个候选词元都加上一个正的伪计数 $k$：
$$
p_k(w\mid c)=\frac{\#(c,w)+k}{\#(c)+kV},
$$
其中 $V$ 是词表（vocabulary）中的词数。$k=1$ 时称为加一平滑或拉普拉斯平滑。这种方法很粗糙：它给不可能出现的后续词和仅仅是没见过的后续词同样的份额，而且 $k$ 太大会把每个分布都压平。若上下文从未出现，该公式给出均匀分布。更精细的方法如 Kneser–Ney 平滑还会利用较短的上下文。

::: example 统计词对
训练文本是“the cat sees the dog . the dog sees the cat .”，有 5 个不同的词。“the”作为上下文出现 4 次，后面两次是“cat”，两次是“dog”，所以 $p(\text{cat}\mid\text{the})$ 的二元估计是 $2/4=0.5$。“the sees”从未出现，所以含有它的留出文本概率为零。用加一平滑，$p(\text{sees}\mid\text{the})=(0+1)/(4+5)=1/9\approx0.111$，$p(\text{cat}\mid\text{the})=(2+1)/9=1/3$。
```check
words_ = "the cat sees the dog . the dog sees the cat .".split()
after_the = [w2 for w1, w2 in zip(words_, words_[1:]) if w1 == "the"]
same(len(set(words_)), 5)
same(len(after_the), 4)
same(Rational(after_the.count("cat"), len(after_the)), Rational(1, 2))
same(after_the.count("sees"), 0)
same(Rational(0 + 1, 4 + 5), Rational(1, 9))
rounds(Rational(1, 9), "0.111")
same(Rational(2 + 1, 4 + 5), Rational(1, 3))
```
:::

## 熵下限 {#floor}

模型最好能好到什么程度？先固定预测时的上下文。假设文本来自一个信源，它真实的下一词元分布是 $p$，而模型用自己的分布 $q$ 来预测。模型的期望损失是
$$
\begin{aligned}H(p,q)&=-\sum_xp(x)\log_2q(x)\\&=H(p)+\mathrm{KL}(p\,\|\,q),\end{aligned}
$$
即信源的**熵**（entropy）加上从 $p$ 到 $q$ 的 **KL 散度**（KL divergence，见 AI 与大语言模型的数学基础，模块 3）。散度非负，仅当 $q=p$ 时为零。对上下文取平均后，这个下界仍然成立。固定信源和上下文分布后，只有散度会变。训练的目标是减小它，但某一步更新也可能使它增大。真实文本的熵未知，因此本系列使用一种能精确计算熵率的合成语言（synthetic language）。

这种语言的每个句子都有一个主语（subject）、一个动词和一个宾语（object），并以句号结尾：

> the small cat near some dogs sees a bird .

名词短语（noun phrase）以相等的概率选择单数或复数。然后它从两个等可能的限定词中选一个：单数用“the”或“a”，复数用“the”或“some”。接下来是形容词：以 1/3 的概率加上一个形容词，此后每加一个，又以同样的概率再加一个，每个形容词都从“small”“red”“big”和“quiet”中均匀选取。最后是八个名词之一，均匀选取，并取相应的单复数形式。四分之一的主语后面带一个短语：“near”加一个名词短语。动词从四个中均匀选取，在单复数上与主语一致，无论主语在多远之前。每个句子都独立于其他句子生成。

每个句子都恰好来自一串选择，所以它的熵就是沿途所做各次选择的总熵的期望。句子相互独立，每句都以一个不在别处出现的句号结尾，所以每词元的熵等于一个句子的熵除以句子的期望长度。

::: example 这种语言的熵
一个名词短语要选择数（1 比特）、限定词（1 比特）和名词（3 比特，八选一）。它的形容词每次都要做一个是或否的选择，平均做 $1/(1-\tfrac13)=1.5$ 次，每次的熵为 $H(\tfrac13)\approx0.918$ 比特。合计 1.377 比特，再加上期望的 0.5 个形容词每个 2 比特：总共 7.377 比特，分布在 2.5 个词元上。一个句子有两个名词短语、是否带“near”短语的选择（$H(\tfrac14)\approx0.811$ 比特）外加四分之一个名词短语，还有一个动词（2 比特）；句号不花任何比特，因为它总是跟在宾语后面。合计 19.41 比特，分布在 $2.5+2.5+\tfrac14\times3.5+2=7.875$ 个词元上，其中最后的 2 是动词和句号：每词元 2.465 比特，即 1.708 奈特。
```check
def h2_(pk):
    return -pk*log(pk, 2) - (1 - pk)*log(1 - pk, 2)
q_adj, q_near = Rational(1, 3), Rational(1, 4)
rounds(h2_(q_adj), "0.918")
same(1/(1 - q_adj), Rational(3, 2))
rounds(h2_(q_adj)/(1 - q_adj), "1.377")
phrase = 1 + 1 + 3 + h2_(q_adj)/(1 - q_adj) + q_adj/(1 - q_adj)*2
rounds(phrase, "7.377")
same(2 + q_adj/(1 - q_adj), Rational(5, 2))
rounds(h2_(q_near), "0.811")
sentence_bits = 2*phrase + h2_(q_near) + q_near*phrase + 2
rounds(sentence_bits, "19.41")
length_ = Rational(5, 2) + Rational(5, 2) + q_near*(1 + Rational(5, 2)) + 2
same(length_, Rational(63, 8))
rounds(sentence_bits/length_, "2.465")
rounds(sentence_bits/length_*log(2), "1.708")
```
:::

::: compute 计数模型与熵下限
生成 20,000 个训练句子和 2,000 个留出句子。先用文法（grammar）自身的概率给留出文本打分，再用加 $k$ 平滑拟合 1 到 4 阶的 n 元模型，把它们在留出文本上的损失与熵率相比较。每一阶模型都从上下文足够长的位置开始打分。挑选平滑参数后得到的最低损失是验证集得分。若要做最终测试，应先选定参数，再生成一批新句子。
```python
import math
import random
from collections import Counter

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


def h2(p):                                            # entropy of a yes-or-no choice, in bits
    return -p * math.log2(p) - (1 - p) * math.log2(1 - p)


phrase_bits = 1 + 1 + h2(P_ADJ) / (1 - P_ADJ) + P_ADJ / (1 - P_ADJ) * 2 + 3
phrase_tokens = 2 + P_ADJ / (1 - P_ADJ)
sentence_bits = 2 * phrase_bits + h2(P_NEAR) + P_NEAR * phrase_bits + 2
sentence_tokens = 2 * phrase_tokens + P_NEAR * (1 + phrase_tokens) + 2
entropy = sentence_bits / sentence_tokens
print(f"entropy: {sentence_bits:.3f} bits in {sentence_tokens:.3f} tokens a sentence, {entropy:.4f} bits per token")

rng = random.Random(0)
train = [w for _ in range(20000) for w in sentence(rng)]
held_out = [sentence(rng) for _ in range(2000)]
test = [w for s in held_out for w in s]
vocab = len(set(train))
print(f"{len(train):,} training tokens, {len(test):,} held-out tokens, {vocab} word types")


def grammar_bits(s):
    """-log2 of the grammar's own probability of sentence s, choice by choice."""
    near = "near" in s
    phrases = 3 if near else 2
    adjectives = sum(w in ADJECTIVES for w in s)
    bits = phrases * (1 + 1 + 3)                      # each phrase: number, determiner, noun
    bits += phrases * math.log2(3 / 2)                # each phrase stops adding adjectives (2/3)
    bits += adjectives * (math.log2(3) + 2)           # each adjective: go on (1/3), then one of four
    bits += 2 if near else math.log2(4 / 3)           # a "near" phrase (1/4) or not (3/4)
    return bits + 2                                   # the verb, one of four


print(f"the grammar itself on the held-out text: {sum(map(grammar_bits, held_out)) / len(test):.4f} bits per token")


def held_out_bits(order, k):
    """Bits per held-out token under an add-k n-gram model, and the share of n-grams unseen in training."""
    grams = Counter(tuple(train[i - order + 1:i + 1]) for i in range(order - 1, len(train)))
    contexts = Counter(tuple(train[i - order + 1:i]) for i in range(order - 1, len(train)))
    bits, unseen, n = 0.0, 0, 0
    for i in range(order - 1, len(test)):
        gram = tuple(test[i - order + 1:i + 1])
        unseen += grams[gram] == 0
        bits -= math.log2((grams[gram] + k) / (contexts[gram[:-1]] + k * vocab))
        n += 1
    return bits / n, unseen / n


print("order  unseen    k=1  k=0.1 k=0.01   best - entropy")
for order in (1, 2, 3, 4):
    results = [held_out_bits(order, k) for k in (1, 0.1, 0.01)]
    best = min(loss for loss, _ in results)
    print(f"{order:5d} {results[0][1]:7.2%} " + " ".join(f"{loss:6.3f}" for loss, _ in results) + f"   {best - entropy:6.3f}")
```
```output
entropy: 19.411 bits in 7.875 tokens a sentence, 2.4648 bits per token
157,170 training tokens, 15,707 held-out tokens, 33 word types
the grammar itself on the held-out text: 2.4640 bits per token
order  unseen    k=1  k=0.1 k=0.01   best - entropy
    1   0.00%  4.586  4.586  4.586    2.121
    2   0.00%  2.884  2.878  2.877    0.412
    3   0.03%  2.918  2.861  2.856    0.391
    4   1.78%  3.001  2.757  2.768    0.293
```
:::

文法本身在留出文本上得到每词元 2.464 比特，与精确的熵只差抽样误差。一元模型比下限高 2.1 比特。二元模型补上了这段差距的大部分，因为前一个词决定了它的词类，从而在很大程度上决定了后面能接什么。三元模型改进很小，4 元模型多一些，代价是稀疏：留出文本中有 1.78% 的 4 元组在训练中从未出现。加一平滑把太多概率分给了没见过的事件，以至于它的 4 元模型反而不如二元模型。即使是最好的模型，也仍比下限高 0.29 比特，原因有两个。一是计数稀疏：157,170 个训练词元太少，不足以把每个 4 元组都估计好，更多的文本可以缩小这部分差距。二是它看不到上下文之外的东西。在“near some dogs”之后，动词的数取决于至少四个词元之前的主语。在带形容词的名词短语（例如“the small cat”）之后，4 元模型已经看不到这个短语之前是什么，所以分不清接下来是“near”、动词还是句号。Transformer 能往回看那么远；模块 5 会在这种语言上训练一个。

## 本站相关内容 {#elsewhere}

[AI 与大语言模型的数学基础，模块 3](../ai-maths/module_03_ZH.html#cross-entropy) 推导熵、交叉熵和 KL 散度。[模块 4](../ai-maths/module_04_ZH.html#loss) 由它们得出下一词元损失和困惑度，[模块 2](../ai-maths/module_02_ZH.html#held-out) 讲解留出评估。[AI 系列模块 7](../ai/module_07_ZH.html#s1) 用每字节比特数衡量真实的语言模型。

## 练习 {#exercises}

:::: exercise 每字节比特数 {#ex-1-1} ★
某个模型在一段文本上得分为每词元 3 比特，这段文本的词元平均每个含 4 个字节。它的损失是每字节多少比特？它的每词元困惑度和每字节困惑度各是多少？
::: solution
每字节 $3/4=0.75$ 比特。每词元困惑度是 $2^3=8$，每字节困惑度是 $2^{0.75}\approx1.68$。
```check
same(Rational(3, 4), Rational(75, 100))
same(2**3, 8)
rounds(2**Rational(3, 4), "1.68")
```
:::
::::

:::: exercise 不可能的词对 {#ex-1-2} ★★
在一段合成语言的训练文本中，“a”作为上下文出现了 1,200 次：其中 100 次后面是“big”，一次也没有接“cats”。词表有 33 个词。给出 $p(\text{big}\mid\text{a})$ 和 $p(\text{cats}\mid\text{a})$ 的加一估计。只有形容词和单数名词能跟在“a”后面，共 12 个词。加一平滑给永远不可能跟在它后面的词分配了多少概率？
::: solution
$p(\text{big}\mid\text{a})=101/1233\approx0.0819$，略低于计数给出的 $1/12\approx0.0833$，后者也正是文法自身的概率（以 1/3 的概率出现一个形容词，再四选一）；$p(\text{cats}\mid\text{a})=1/1233\approx0.00081$。$33-12=21$ 个不可能的词各得到 $1/1233$，所以“a”之后有 $21/1233\approx1.7\%$ 的概率浪费在这种语言从不产生的后续上。
```check
rounds(Rational(100 + 1, 1200 + 33), "0.0819")
same(Rational(100, 1200), Rational(1, 12))
rounds(Rational(1, 12), "0.0833")
same(Rational(1, 3)*Rational(1, 4), Rational(1, 12))
rounds(Rational(0 + 1, 1200 + 33), "0.00081")
same(33 - (4 + 8), 21)
rounds(Rational(21, 1233), "0.017")
```
:::
::::

:::: exercise 熵加散度 {#ex-1-3} ★★★
证明 $H(p,q)=H(p)+\mathrm{KL}(p\,\|\,q)$，并由此得出：没有模型的期望损失能低于源的熵。对 $p=(\tfrac12,\tfrac14,\tfrac14)$ 和 $q=(\tfrac14,\tfrac12,\tfrac14)$ 验证这个恒等式。
::: solution
若某个词元满足 $p(x)>0$ 且 $q(x)=0$，则交叉熵与散度均为无穷大。否则只需对 $p$ 的支撑集求和，得 $H(p,q)=-\sum_xp(x)\log q(x)=-\sum_xp(x)\log p(x)+\sum_xp(x)\log\frac{p(x)}{q(x)}=H(p)+\mathrm{KL}(p\,\|\,q)$。由吉布斯不等式，散度永不为负：把 $-\ln r\ge1-r$ 用于 $r=q(x)/p(x)$，以奈特计得到 $\mathrm{KL}(p\,\|\,q)\ge\sum_{x:p(x)>0}p(x)\bigl(1-q(x)/p(x)\bigr)=1-\sum_{x:p(x)>0}q(x)\ge0$，以比特计只差一个因子 $1/\ln2$（AI 与大语言模型的数学基础，模块 3）。所以 $H(p,q)\ge H(p)$，仅当 $q=p$ 时取等号。这里 $H(p)=1.5$ 比特，$H(p,q)=0.5\times2+0.25\times1+0.25\times2=1.75$ 比特，$\mathrm{KL}=0.5\times1+0.25\times(-1)+0=0.25$ 比特。
```check
p_ = [Rational(1, 2), Rational(1, 4), Rational(1, 4)]
q_ = [Rational(1, 4), Rational(1, 2), Rational(1, 4)]
Hp = -sum(pk*log(pk, 2) for pk in p_)
Hpq = -sum(pk*log(qk, 2) for pk, qk in zip(p_, q_))
KL = sum(pk*log(pk/qk, 2) for pk, qk in zip(p_, q_))
same(simplify(Hp), Rational(3, 2))
same(simplify(Hpq), Rational(7, 4))
same(simplify(KL), Rational(1, 4))
same(simplify(Hpq - Hp - KL), 0)
```
:::
::::

## 自测 {#quiz}

```quiz
? 某个模型在一段文本上的每词元困惑度是 8。它的损失是多少？
- [x] 每词元 3 比特
- [ ] 每词元 8 比特
- [ ] 每词元 0.125 比特
> 困惑度是 $2^{\mathcal L}$，而 $2^3=8$。

? 为什么要用每字节比特数来比较分词器不同的模型？
- [ ] 字节比词元小，所以数值更精确
- [x] 字节数只取决于文本，而词元数取决于分词器
- [ ] 对某些分词器无法计算困惑度
> 将各模型给出的总编码比特数分别除以相同的原始字节数，就有了共同的比较单位。

? 为什么任何模型的期望损失都不可能低于源的熵？
- [ ] 模型的参数太少
- [ ] 平滑总会增加损失
- [x] 交叉熵等于熵加上 KL 散度，而 KL 散度永不为负
> $H(p,q)=H(p)+\mathrm{KL}(p\,\|\,q)\ge H(p)$。
```
