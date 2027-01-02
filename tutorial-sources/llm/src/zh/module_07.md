---
title: 预训练数据从哪里来
part: 3
minutes: 80
needs: 模块 1；了解逻辑回归会有帮助（[AI 系列模块 1](../ai/module_01_ZH.html)）
lead: 沿着网页文本从抓取到训练集的路径走一遍，看看每个过滤器改变了什么。
goals:
  - 描述正文抽取、语言识别和启发式过滤
  - 解释基于分类器的质量过滤器（例如 FineWeb-Edu 和 DCLM 的过滤器），以及它们实际选出的是什么
  - 测量过滤如何改变剩余文本的分布
---

## 从抓取到文本 {#crawl}

不少公开预训练语料取材于 [Common Crawl](https://commoncrawl.org/get-started) 抓取的网页。一次抓取可能覆盖数十亿个页面。WARC 文件保存包括 HTML 在内的原始响应，WET 文件则保存已抽取的纯文本。从 HTML 入手，团队就能自行选择正文抽取方法。下面是一种可行的处理流程。

1. **正文抽取**（extraction）。网页上的内容大多不是文章：导航栏、cookie 提示条、页脚。专门构建的抽取器从 HTML 中找出正文；FineWeb 的作者发现，在原始 HTML 上运行这样的抽取器，效果胜过 Common Crawl 自己的文本抽取。
2. **语言识别**（language identification）。用 fastText 等分类器为每个网页的候选语言打分。筛选英文网页时，可以要求英语得分最高且超过阈值。短文本和多语混排的网页值得单独检查。
3. **启发式规则**（heuristic rules）。用计算代价很低的统计量删掉看起来不像文章的网页：太短、符号太多、含字母的词太少、重复的行太多。AI 系列模块 8 列出了 Gopher 规则，并用它们检验了三个网页。
4. **去重**（deduplication），即模块 8 的主题。
5. **基于模型的过滤器**，用分类器给剩下的文本打分，保留得分较高的网页。

每个筛选环节都可能误删有用的文本。若把过滤器看作垃圾检测器，它有**精确率**（precision），即它删掉的文本中垃圾所占的比例；还有**召回率**（recall），即全部垃圾中被它删掉的比例。最终产物比抓取数据小得多。FineWeb 由 96 个 Common Crawl 快照构建而成，2024 年发布时约有 15 万亿个英文词元（token），后续版本又加入了更新的快照；按教育性内容对它过滤后，得到 FineWeb-Edu，约 1.3 万亿个词元。

::: example 多少才够
FineWeb-Edu 保留了 FineWeb 词元的 $1.3/15\approx8.7\%$。一个 70 亿参数的模型如果按计算最优的方式训练，即每个参数约 20 个词元（模块 10），需要 1,400 亿个词元，FineWeb-Edu 约为这个量的 9.3 倍。相比之下，[Llama 3 技术报告](https://arxiv.org/abs/2407.21783) 中的 80 亿参数模型使用了超过 15 万亿个训练词元。仅按 15 万亿计算，就已是这一版 FineWeb-Edu 的约 11.5 倍。分词器不同，这里只能比较大致规模。要达到这样的训练量，单靠这一子集就得反复使用数据，或另行补充来源。
```check
rounds(Rational(13, 150), "0.087")
same(20*7*10**9, 140*10**9)
rounds(Rational(13, 10)*10**12/(140*10**9), "9.3")
rounds(15/Rational(13, 10), "11.5")
```
:::

## 规则与分类器 {#filters}

规则判断的是形式。它们能抓住菜单、堆砌关键词的垃圾页面和数字表格，但由真实单词随机拼成的句子也可能通过这些检查。为了判断内容，处理流程会训练一个分类器，要么让它区分**参考文本**（reference text，即构建者想要更多的那类文本的样本）和随机网页，要么让它复现一个大模型对随机网页的评分，然后保留得分高的文本。

- [GPT-3（Brown 等，2020）](https://arxiv.org/abs/2005.14165)使用了一个逻辑回归分类器，以 WebText、Wikipedia 和书籍为正例，以原始的 Common Crawl 为负例。它随机地保留网页，保留的概率随得分升高而增大。
- 据 [FineWeb-Edu 论文第 4 节（Penedo 等，2024）](https://arxiv.org/pdf/2406.17557#page=8)，团队用 Llama-3-70B-Instruct 给 46 万个网页的教育价值打分，分值为 0 到 5。团队冻结嵌入模型，用其中 41 万个网页的向量和评分训练线性回归器，留出 5 万个网页做验证。最后对整个语料库打分，保留评分**四舍五入后**至少为 3 的网页。
- [DCLM（Li 等，2024）](https://arxiv.org/pdf/2406.11794#page=9) 用 OpenHermes 2.5 和 r/ExplainLikeImFive 的内容作正例，用网页样本作负例，训练了一个 fastText 分类器。DCLM-Baseline 保留得分最高的 10% 文档。

分类器在学习目标特征的同时，也可能学到文体和主题。FineWeb-Edu 论文的训练对比显示，模型在 MMLU 和 ARC 上的得分有所提升。仅凭这些分数，无法区分有多少提升来自相关知识，又有多少来自接触了更多类似考试的文本。

::: example 降低筛选阈值
以取整后至少 3 分为门槛时，FineWeb-Edu 保留约 1.3 万亿个词元。[门槛降至 2 分的版本](https://huggingface.co/datasets/HuggingFaceFW/fineweb-edu-score-2) 保留约 5.4 万亿个词元，是前者的 4.2 倍。门槛降低后，平均评分下降，具体任务上的表现则需要另行评估。
```check
rounds(Rational(54, 10)/Rational(13, 10), "4.2")
```
:::

## 过滤对数据做了什么 {#shift}

只要不同群体的文档保留率不同，过滤就会改变它们在语料中的占比。群体可以按主题、文体、方言或语言划分。[Dodge 等（2021）](https://arxiv.org/abs/2104.08758) 审计 C4 语料时发现，禁用词表对被识别为非裔美国人英语或西班牙裔社群英语的文档删除率较高，提及 LGBTQ+ 身份的文本也受到影响。数据中的这类缺口可能传递到下游模型（模块 2）。

::: example 三分之一变成十五分之一
在一份抓取数据中，方言 B 占优质文档的三分之一，所有文档长度相近。一个过滤器保留了方言 A 优质文档的 70%，却只保留了方言 B 优质文档的 10%。过滤之后，B 只占优质文本的 $\tfrac13\times0.1\big/\big(\tfrac23\times0.7+\tfrac13\times0.1\big)\approx6.7\%$，约十五分之一，尽管它的文档并不更差。
```check
share_b = Rational(1, 3)*Rational(1, 10)/(Rational(2, 3)*Rational(7, 10) + Rational(1, 3)*Rational(1, 10))
same(share_b, Rational(1, 15))
rounds(share_b, "0.067")
```
:::

::: compute 一份玩具抓取数据，过滤两次
构建一份含 2,000 个网页的抓取数据。其中有用合成语言的两种方言 A 和 B 写成的文章，两者只有三个词不同（用“wee”“hush”“nigh”代替“small”“quiet”“near”）。另外还有菜单、垃圾广告，以及由随机排列的真实单词组成的词语沙拉（word salad）。分别用 Gopher 式的规则和一个逻辑回归分类器过滤它；这个分类器基于单词和词对的计数训练，用来区分 500 个参考网页（全部是方言 A）和 500 个随机抽取的抓取网页。统计每个过滤器保留了什么。
```python
import random
from collections import Counter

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


DIALECT_B = {"small": "wee", "quiet": "hush", "near": "nigh"}
MENU = ["home", "|", "about", "|", "contact", "|", "login", "|", "share", "|", "cookies"]
WORDS = sorted({w for pair in NOUNS + VERBS for w in pair} | set(ADJECTIVES) | {"the", "a", "some", "near", "."})


def document(rng, kind):
    """One page of the toy crawl, as lines of text."""
    if kind in ("A", "B"):                            # prose: three to eight sentences
        lines = [" ".join(sentence(rng)) for _ in range(rng.randint(3, 8))]
        if kind == "B":
            lines = [" ".join(DIALECT_B.get(w, w) for w in line.split()) for line in lines]
    elif kind == "menu":
        lines = [" ".join(MENU[:rng.randint(5, 11)]) for _ in range(rng.randint(3, 8))]
    elif kind == "spam":
        lines = ["buy cheap pills now !!!"] * rng.randint(3, 10)
    else:                                             # word salad: real words in random order
        lines = [" ".join(rng.choice(WORDS) for _ in range(rng.randint(5, 12))) for _ in range(rng.randint(3, 8))]
    return "\n".join(lines)


def passes_rules(doc):
    """Cheap statistics in the spirit of the Gopher rules."""
    words, lines = doc.split(), doc.split("\n")
    with_letters = sum(any(ch.isalpha() for ch in w) for w in words) / len(words)
    duplicated = 1 - len(set(lines)) / len(lines)
    return len(words) >= 20 and with_letters >= 0.8 and duplicated <= 0.3


def features(doc):                                    # words and word pairs, with the word count
    w = doc.split()
    return Counter(w + [a + " " + b for a, b in zip(w, w[1:])]), len(w)


rng = random.Random(0)
kinds = ["A"] * 800 + ["B"] * 400 + ["menu"] * 300 + ["spam"] * 200 + ["salad"] * 300
rng.shuffle(kinds)
crawl = [(kind, document(rng, kind)) for kind in kinds]
reference = [document(rng, "A") for _ in range(500)]  # the positives: curated pages, all in dialect A
negatives = [doc for _, doc in rng.sample(crawl, 500)]  # the negatives: random pages of the crawl
grams = sorted({g for doc in reference + [d for _, d in crawl] for g in features(doc)[0]})
column = {g: i for i, g in enumerate(grams)}


def vector(doc):
    counts, n = features(doc)
    x = np.zeros(len(grams))
    for g, c in counts.items():
        x[column[g]] = c / n
    return x


X, y = np.array([vector(d) for d in reference + negatives]), np.array([1.0] * 500 + [0.0] * 500)
weights, bias = np.zeros(len(grams)), 0.0
for _ in range(300):                                  # logistic regression by gradient descent
    p = 1 / (1 + np.exp(-(X @ weights + bias)))
    weights -= 5.0 * (X.T @ (p - y) / len(y) + 1e-3 * weights)
    bias -= 5.0 * (p - y).mean()
scores = np.array([vector(d) @ weights + bias for _, d in crawl])


def report(name, keep):
    kept = Counter(kind for (kind, _), k in zip(crawl, keep) if k)
    print(f"{name:21s}{sum(keep):5d} " + "".join(f"{kept[k]:6d}" for k in ("A", "B", "menu", "spam", "salad"))
          + f"{kept['B'] / (kept['A'] + kept['B']):9.1%}")


print("filter                kept      A     B  menu  spam salad  B's share of the prose")
report("none", [True] * len(crawl))
report("rules", [passes_rules(d) for _, d in crawl])
for share in (0.5, 0.3):
    cut = np.sort(scores)[::-1][int(share * len(crawl)) - 1]
    report(f"classifier, top {share:.0%}", scores >= cut)
```
```output
filter                kept      A     B  menu  spam salad  B's share of the prose
none                  2000    800   400   300   200   300    33.3%
rules                 1469    778   395     0     0   296    33.7%
classifier, top 50%   1000    800   200     0     0     0    20.0%
classifier, top 30%    600    583    17     0     0     0     2.8%
```
:::

规则删掉了全部菜单和垃圾广告，还误删了 27 个较短的正文页面，却放过了 300 个词序混乱页面中的 296 个。这些规则只看长度、含字母的词所占比例和重复行，不检查行内词序。分类器还考虑相邻词，例如正例中从未出现“cat the”。这次实验中，分类器在两个阈值下都删掉了全部三类垃圾。保留得分最高的一半时，800 个 A 类网页全部留下，B 类只留下 200 个，在正文中的占比从三分之一降到五分之一。只保留前 30% 时，B 类仅剩 17 个，占保留正文的 2.8%。两种方言遵循相同的语法，但方言 B 特有的词只在训练负例中出现。

500 个负例取自待筛选的这批网页，所以实验衡量的是筛选后的数据构成。要检验泛化能力，可用独立的训练网页建立特征词表并训练分类器，在新抓取的数据上评估，打分时忽略词表之外的特征。
```check
same((800 - 778) + (400 - 395), 27)
same(Rational(200, 800 + 200), Rational(1, 5))
rounds(Rational(17, 583 + 17), "0.028")
```

## 本站相关内容 {#elsewhere}

[AI 系列模块 8](../ai/module_08_ZH.html#s2) 逐个阶段地剖析一条真实的处理流程，包括 Gopher 规则、它们的阈值和每条规则会误删什么，以及大规模的基于模型的过滤。[AI 系列模块 1](../ai/module_01_ZH.html) 介绍逻辑回归。

## 练习 {#exercises}

:::: exercise 一条规则的精确率和召回率 {#ex-7-1} ★
一份抓取样本的 5,000 个网页中有 1,000 个垃圾网页。一条规则删掉了 900 个网页，其中 810 个是垃圾。作为垃圾检测器，这条规则的精确率和召回率各是多少？它损失了多少个好网页？
::: solution
精确率是 $810/900=0.9$，即被删网页中垃圾所占的比例；召回率是 $810/1{,}000=0.81$，即垃圾中被它删掉的比例。它损失了 $900-810=90$ 个好网页，占 4,000 个好网页的 2.25%。
```check
same(Rational(810, 900), Rational(9, 10))
same(Rational(810, 1000), Rational(81, 100))
same(900 - 810, 90)
same(Rational(90, 4000), Rational(225, 10000))
```
:::
::::

:::: exercise 为保留率定阈值 {#ex-7-2} ★★
一个分类器在一份抓取数据上的 logit 得分服从均值为 −1、标准差为 2 的正态分布。哪个 logit 阈值能保留得分最高的 10% 网页？它对应的概率是多少？
::: solution
标准正态分布最高的 10% 位于 $z=1.2816$ 以上，所以阈值是 $-1+2\times1.2816\approx1.563$，对应的概率是 $1/(1+e^{-1.563})\approx0.827$。这个 sigmoid 得分未必等于页面优质的概率，需先用标注样本检验校准情况。
```check
z10 = sqrt(2)*erfinv(Rational(8, 10))
rounds(z10, "1.2816")
rounds(-1 + 2*z10, "1.563")
rounds(1/(1 + exp(-(-1 + 2*z10))), "0.827")
```
:::
::::

:::: exercise 过滤器与方言 {#ex-7-3} ★★★
一份抓取数据中方言 A 占 80%，方言 B 占 20%，两者的网页同样好。一个质量分类器（quality classifier）用方言 A 的参考文本训练，它对 A 的网页的得分服从标准正态分布，对 B 的网页的得分服从均值为 −0.5、标准差为 1 的正态分布。保留整个抓取数据中得分最高的 10% 时，每种方言各有多大比例留下？保留的网页中有多大比例是方言 B？
::: solution
阈值 $t$ 满足 $0.8\,Q(t)+0.2\,Q(t+0.5)=0.1$，其中 $Q$ 是标准正态分布的上尾概率；解得 $t\approx1.206$。于是 A 的网页留下 11.4%，B 的留下 4.4%，B 占保留网页的 $0.2\times0.044/0.1\approx8.8\%$，低于原来的 20%。分类器只是从未把方言 B 当作优质文本的样例见过，由此造成半个标准差的得分偏移，就让这种方言的占比减少了一半以上。
```check
t_ = symbols("t_", real=True)
Q_ = lambda z_: (1 - erf(z_/sqrt(2)))/2
cut = nsolve(Rational(8, 10)*Q_(t_) + Rational(2, 10)*Q_(t_ + Rational(1, 2)) - Rational(1, 10), t_, 1.2)
rounds(cut, "1.206")
rounds(Q_(cut), "0.114")
rounds(Q_(cut + Rational(1, 2)), "0.044")
rounds(Rational(2, 10)*Q_(cut + Rational(1, 2))/Rational(1, 10), "0.088")
```
:::
::::

## 自测 {#quiz}

```quiz
? 在玩具抓取数据中，启发式规则放过了哪类垃圾？
- [ ] 菜单
- [ ] 重复的垃圾广告
- [x] 词语沙拉：随机排列的真实单词
> 单词顺序混乱的文本也能通过这三条规则。若加入检查词序的规则，也能剔除其中一部分。

? 分类器为什么删掉了那么多方言 B 的网页？
- [ ] B 的网页更短
- [x] 它的正例全部是方言 A，所以 B 的词看起来更像负例
- [ ] B 含有更多符号
> 分类器选出的，是一切看起来像其正例的文本。

? 过滤器保留得分最高的 10% 网页。还有什么可能随之改变？
- [ ] 没有别的：只有质量改变
- [x] 若各类文本保留率不同，主题、文体或方言的构成就会变化
- [ ] 只有网页的长度
> 比较各组在过滤前后的占比。仅凭与得分的相关性，无法确定某个阈值下的保留率。
```
