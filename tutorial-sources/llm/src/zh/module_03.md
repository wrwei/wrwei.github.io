---
title: 词元
part: 1
minutes: 85
needs: 模块 1
lead: 手工训练一个分词器，并在词表大小与序列长度之间权衡。
goals:
  - 手工执行字节对编码的合并，并解释字节级 BPE 和字节回退
  - 比较字节对编码与 Unigram 分词器
  - 算出词表大小如何在嵌入参数与序列长度之间取舍
---

## 字节对编码 {#bpe}

模型从固定的词表（vocabulary）中读取词元（token），而**分词器**（tokenizer）负责把文本切成词元。用整词做词表并不好：词表里没有的词就无法读取，而由罕见词、人名和拼写错误构成的长尾永无尽头。用单个字符则会让序列变长，还要让模型自己拼出每个词。子词（subword）分词器介于两者之间：常见词成为单个词元，罕见词则拆成若干片段拼写出来。

**字节对编码**（byte-pair encoding，BPE）由 Sennrich 等（2016）从数据压缩移用到单词切分上，它从训练语料中学习这些片段。把每个词拆成字符，后面加一个词尾标记，这里写作“_”。然后重复以下步骤：

1. 统计语料中每一对相邻符号的出现次数，按所在单词的出现次数加权。
2. 把最常见的一对**合并**（merge）成一个新符号，凡是出现的地方都合并。如果两对一样常见，取在文本中先出现的那一对。不同的库处理并列的方式不同；AI 系列模块 7 按码位顺序处理，所以在次数相同时，它的合并可能与这里不同。

每次合并都给词表增加一个词元，并且每替换一处，语料就减少一个符号。替换的处数等于这一对出现的次数，除非这一对与自身重叠：在“aaa”中，a + a 这一对出现两次，但两处中只有一处能合并。词表由基本字符加上各次合并得到的词元组成，训练到选定的大小就停止。要对新文本分词，就把学到的合并按学习的先后顺序依次用在它上面。

::: example 手算五次合并
语料是“low low low low low lower new new new newer”：10 个词，7 个基本符号（l、o、w、e、r、n、_），总共 44 个符号，也就是 44 个词元。最常见的一对是 w + _，在“low”和“new”中共出现 8 次；合并它之后剩下 36 个符号。接着，l + o（6 次）合并后剩 30 个，lo + w_（5 次）剩 25 个，n + e（4 次）剩 21 个，ne + w_（3 次）剩 18 个。现在“low”和“new”都是单个词元，而较少见的“lower”和“newer”各有五个词元：lo、w、e、r、_ 和 ne、w、e、r、_。训练中从未见过的词也用同样的合并来切分：“lowest”变成 lo、w、e、s、t、_。但 s 和 t 不在七个基本符号之中，所以这个分词器没有对应它们的词元，只能把它们标记为未知：下面介绍的字节级 BPE 消除了这个问题。
```check
corpus = "low low low low low lower new new new newer".split()
seqs = [tuple(word_) + ("_",) for word_ in corpus]
def join_(sy, pair):
    out, i = [], 0
    while i < len(sy):
        if i + 1 < len(sy) and (sy[i], sy[i + 1]) == pair:
            out.append(sy[i] + sy[i + 1])
            i += 2
        else:
            out.append(sy[i])
            i += 1
    return tuple(out)
found, sizes = [], [sum(map(len, seqs))]
for _ in range(5):
    pairs = {}
    for sy in seqs:
        for pair in zip(sy, sy[1:]):
            pairs[pair] = pairs.get(pair, 0) + 1
    top = max(pairs.values())
    best = [pr for pr in pairs if pairs[pr] == top]
    same(len(best), 1)
    found.append((best[0][0] + best[0][1], top))
    seqs = [join_(sy, best[0]) for sy in seqs]
    sizes.append(sum(map(len, seqs)))
same(len(set("".join(corpus) + "_")), 7)
same(found, [("w_", 8), ("lo", 6), ("low_", 5), ("ne", 4), ("new_", 3)])
same(sizes, [44, 36, 30, 25, 21, 18])
same(seqs[5], ("lo", "w", "e", "r", "_"))
same(seqs[9], ("ne", "w", "e", "r", "_"))
sy = tuple("lowest") + ("_",)
for pair in [("w", "_"), ("l", "o"), ("lo", "w_"), ("n", "e"), ("ne", "w_")]:
    sy = join_(sy, pair)
same(sy, ("lo", "w", "e", "s", "t", "_"))
base_ = set("".join(corpus)) | {"_"}
holds("s" not in base_ and "t" not in base_)
```
:::

字符级 BPE 遇到从没见过的字符时仍会失败，例如带重音符号的字母，或者训练数据中缺少的某种文字。GPT-2 使用的**字节级 BPE**（byte-level BPE）从 256 个可能的字节值出发，而不是从字符出发。任何文本都是一串 UTF-8 字节，所以任何文本都能编码，没有什么是未知的：罕见字符只不过要多花几个词元。Llama 2 的 SentencePiece 分词器走了一条中间路线，称为**字节回退**（byte fallback）：它的基本符号是字符，只有词表之外的字符才拆成 UTF-8 字节来拼写。GPT-2 的词表由 256 个字节、50,000 次合并和一个文本结束词元组成，共 50,257 个。字节级分词器通常把空格保留在每个词的前面来标记词边界，例如“ the”，而不使用词尾标记；它们还会先把文本拆成单词和标点，使合并永远不会跨越它们。

## Unigram 分词 {#unigram}

BPE 自下而上地构建词表，一次一个合并。**Unigram** 分词器（Kudo，2018）的做法正好相反。它给词表中的每个词元一个概率，并用一个词的某种切分（segmentation）中各词元概率的乘积给这个切分打分，就好像这些词元是独立抽取的一样。训练从一大组候选片段开始，拟合它们的概率，然后反复删除那些一旦去掉、对语料似然损害最小的片段，直到词表达到选定的大小。SentencePiece 库在原始文本上实现了这两种方法，并把空格当作普通符号；T5 使用的就是它的 Unigram 分词器。

一个词有许多种切分，但不必把它们全部列出来就能找到最好的那一种。设 $\mathrm{best}(i)$ 是前 $i$ 个字符的最佳切分的概率，且 $\mathrm{best}(0)=1$。那么
$$
\mathrm{best}(i)=\max_{j<i}\ \mathrm{best}(j)\,p(x_{j:i}),
$$
其中 $x_{j:i}$ 是由第 $j+1$ 到第 $i$ 个字符组成的片段，最大值取遍词表中的片段。记下每次胜出的是哪个 $j$，就能从末尾倒推出切分。这个动态规划就是**维特比算法**（Viterbi algorithm）。

::: example 切分“lowest”的最佳方式
词表给出的概率是：low 0.04，lo 0.03，est 0.02，west 0.005，es 0.01，st 0.01，e、s 和 t 各 0.02，l、o 和 w 各 0.01。填表可得，“l”的 $\mathrm{best}$ 是 0.01，“lo”是 0.03（这个片段胜过 l + o），“low”是 0.04。对整个词，low + est 给出 $0.04\times0.02=8\times10^{-4}$，高于 lo + west 的 $0.03\times0.005=1.5\times10^{-4}$，也高于任何拆成更小片段的切分。
```check
P_ = {"low": Rational(4, 100), "lo": Rational(3, 100), "est": Rational(2, 100), "west": Rational(5, 1000),
      "es": Rational(1, 100), "st": Rational(1, 100), "e": Rational(2, 100), "s": Rational(2, 100),
      "t": Rational(2, 100), "l": Rational(1, 100), "o": Rational(1, 100), "w": Rational(1, 100)}
word_ = "lowest"
best_ = [Integer(1)] + [Integer(0)]*len(word_)
for i in range(1, len(word_) + 1):
    for j in range(i):
        piece = word_[j:i]
        if piece in P_ and best_[j]*P_[piece] > best_[i]:
            best_[i] = best_[j]*P_[piece]
same(best_[1:4], [Rational(1, 100), Rational(3, 100), Rational(4, 100)])
same(best_[6], Rational(8, 10000))
same(P_["lo"]*P_["west"], Rational(15, 100000))
```
:::

## 词表该多大 {#vocab}

对于由 $V$ 个词元组成的词表和宽度 $d$，模型用一个含 $V\times d$ 个数的嵌入矩阵（embedding matrix）把每个词元变成向量。它的输出层（output layer）用另一个 $V\times d$ 矩阵给每个词元打分，除非两者**绑定**（tied），共用一个矩阵。因此，更大的词表要花费参数。它也减少了一段文本所需的词元数，而每个词元都要花费算力：对于 $N$ 个参数的模型，每个词元的训练约需 $6N$ 次 FLOPs（模块 4）；而注意力（attention），也就是每个词元回头查看它前面各词元的那一步（模块 4），其代价与序列长度的平方成正比。

一个词元的代价并非在每种语言中都相同。主要用英语训练的分词器学到的是英语片段，所以其他语言的每个单词会被切成更多的词元：它们的 **fertility**（每个单词的词元数）更高。于是对同样的文本，这些语言要付出更多：算力更多，上下文窗口（context window，即模型一次读取的词元数）中能放下的内容更少，在按词元计费的地方价格也更高。

::: example 从 32,000 个词元到 128,000 个词元
Llama 2 使用 32,000 个词元的词表，Llama 3 使用约 128,000 个，它们的 70 亿和 80 亿参数模型宽度都是 4,096。更大的词表给嵌入增加 $96{,}000\times4{,}096=393{,}216{,}000$ 个参数，约 3.93 亿，输出层还要再增加同样多，因为这两个模型没有把输出层与嵌入绑定。作为回报，Meta 的 Llama 3 论文报告，在英语文本上 Llama 3 每个词元平均 3.94 个字符，而 Llama 2 是 3.17 个：词元数少 19.5%。按每个字符计，这使模型其余部分的计算量减少 19.5%，注意力中随长度平方增长的那部分减少 $1-(3.17/3.94)^2\approx35\%$。
```check
same((128000 - 32000)*4096, 393216000)
same(2*(128000 - 32000)*4096, 786432000)
same(1 - Rational(317, 394), Rational(77, 394))
rounds(1 - Rational(317, 394), "0.195")
rounds(1 - Rational(317, 394)**2, "0.35")
```
:::

::: widget name=bpe
逐步执行这个十词语料的合并，并与上面的例题对照。然后输入你自己的文本，观察哪些符号对最先合并，以及词元数如何下降。这个演示以字符而不是字节为单位，并在空格处切分单词，所以输入中文时要在词与词之间加空格。不加空格的一段文字是一个单词，其中的符号对大多只出现一次，于是它们会从左到右依次合并。下划线专门用来标记单词的结尾。
:::

::: compute 训练分词器
在合成语言的单词上训练 BPE，观察每词词元数如何随词表增大而下降。然后在一段简短的英语文本上训练一个字节级 BPE，用它切分同一段文字的英语、德语和中文版本。
```python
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


def merge(symbols, pair):
    """Join every occurrence of an adjacent pair into one symbol, left to right."""
    out, i = [], 0
    while i < len(symbols):
        if i + 1 < len(symbols) and (symbols[i], symbols[i + 1]) == pair:
            out.append(symbols[i] + symbols[i + 1])
            i += 2
        else:
            out.append(symbols[i])
            i += 1
    return tuple(out)


def train_bpe(word_counts, max_merges):
    """Merge the most frequent adjacent pair, again and again; ties go to the pair seen first."""
    words, merges = dict(word_counts), []
    for _ in range(max_merges):
        pairs = Counter()
        for symbols, count in words.items():
            for pair in zip(symbols, symbols[1:]):
                pairs[pair] += count
        if not pairs:                                 # every word is now a single token
            break
        # max keeps the first of equal counts, and the Counter lists pairs in the order first seen
        best = max(pairs, key=pairs.get)
        merges.append(best)
        words = {merge(symbols, best): count for symbols, count in words.items()}
    return merges


def count_tokens(word_counts, merges):
    total = 0
    for symbols, count in word_counts.items():
        for pair in merges:
            symbols = merge(symbols, pair)
        total += count * len(symbols)
    return total


rng = random.Random(0)
text = [w for _ in range(5000) for w in sentence(rng)]
words = Counter(tuple(w) + ("_",) for w in text)       # characters, then an end-of-word marker
base = len({c for symbols in words for c in symbols})
merges = train_bpe(words, 1000)
print(f"synthetic language: {len(text):,} words, {base} base symbols; every word is one token after {len(merges)} merges")
print("first merges:", " ".join(a + b for a, b in merges[:12]))
for k in (0, 20, 40, 60, len(merges)):
    print(f"{k:5d} merges, vocabulary {base + k:3d}: {count_tokens(words, merges[:k]) / len(text):.2f} tokens per word")

TRAIN = ("The town stood on a hill above the sea, and its streets ran down to the water. In the summer the "
         "children played on the beach while their parents worked in the shops and the boats. In the winter "
         "the wind came in from the north, the rain beat on the windows, and the people stayed by their fires. "
         "Every evening the bells of the church rang over the roofs, and the lights of the houses came on one "
         "by one. Those who had lived there all their lives said that the town had not changed in a hundred "
         "years, and they were proud of it. Visitors who came for a week often stayed for the whole summer, "
         "and some of them never went home again.")
PASSAGES = {
    "English": "Every morning the old fisherman walked down to the harbour. He looked at the sea and the sky "
               "before the sun came up. If the wind was calm, he pushed his small boat into the water and rowed "
               "out past the rocks. In the evening he came home with fish for his family and his neighbours.",
    "German": "Jeden Morgen ging der alte Fischer zum Hafen hinunter. Er betrachtete das Meer und den Himmel, "
              "bevor die Sonne aufging. Wenn der Wind ruhig war, schob er sein kleines Boot ins Wasser und "
              "ruderte an den Felsen vorbei hinaus. Am Abend kam er mit Fisch für seine Familie und seine "
              "Nachbarn nach Hause.",
    "Chinese": "每天早上，老渔夫都会走到港口。太阳升起之前，他看看大海和天空。如果风很平静，他就把小船推进水里，"
               "划过礁石，驶向远方。傍晚，他带着鱼回家，分给家人和邻居。",
}


def byte_words(passage):                              # UTF-8 bytes, each word with its leading space;
    return Counter(tuple(bytes([b]) for b in (" " + w).encode("utf-8"))   # real tokenizers also
                   for w in passage.split())                                # split off punctuation


byte_merges = train_bpe(byte_words(TRAIN), 1000)
print(f"byte-level BPE trained on {len(TRAIN.split())} English words: {len(byte_merges)} merges")
print("merges " + "".join(f"{name:>9}" for name in PASSAGES))
for k in (0, 25, 50, 100, len(byte_merges)):
    print(f"{k:6d} " + "".join(f"{count_tokens(byte_words(p), byte_merges[:k]):9d}" for p in PASSAGES.values()))
print(" chars " + "".join(f"{len(p):9d}" for p in PASSAGES.values()))
```
```output
synthetic language: 39,360 words, 23 base symbols; every word is one token after 81 merges
first merges: e_ s_ th the_ ._ es_ bi og so som some_ a_
    0 merges, vocabulary  23: 4.37 tokens per word
   20 merges, vocabulary  43: 2.55 tokens per word
   40 merges, vocabulary  63: 1.85 tokens per word
   60 merges, vocabulary  83: 1.35 tokens per word
   81 merges, vocabulary 104: 1.00 tokens per word
byte-level BPE trained on 126 English words: 225 merges
merges   English   German  Chinese
     0       282      300      229
    25       201      259      229
    50       180      252      229
   100       161      239      229
   225       146      236      229
 chars       281      298       76
```
:::

在合成语言上，最先的合并是最常见的词尾和单词：e_、s_（复数和动词的词尾），然后是“the”和句号。81 次合并之后，每个词都成了单个词元。在此期间，随着词表从 23 个符号增长到 104 个，每词词元数从 4.37 降到 1.00。字节级分词器只从英语中学到了 225 次合并。它们把英语段落从 282 个词元减到 146 个，把与英语共有许多字母对的德语段落从 300 个减到 236 个。中文段落毫无收益。它没有空格，所以是一个长长的单词；它的 76 个字符每个都是三个 UTF-8 字节，加上开头的空格共 229 个词元，没有任何合并触及它们。真实的分词器在多得多的语言上训练，但这种效应依然存在：在分词器训练数据中罕见的语言，每个单词要付出更多。

## 本站相关内容 {#elsewhere}

[AI 系列模块 7](../ai/module_07_ZH.html#s2) 在一个更大的例子上逐步运行字节对编码，[它的下一节](../ai/module_07_ZH.html#s3)讲解实践中的分词器。本系列的[模块 4](module_04_ZH.html#params) 在整个模型中统计嵌入层和输出层的参数。

## 练习 {#exercises}

:::: exercise 三次合并 {#ex-3-1} ★
某个分词器依次学到了这些合并：先是 e + r，然后是 l + o，然后是 lo + w。对“lower”和“slower”分词，每个词后面都带词尾标记。
::: solution
“lower_”先变成 l o w er _，再变成 lo w er _，最后变成 low er _：3 个词元，即 low、er 和 _。“slower_”先变成 s l o w er _，再变成 s lo w er _，最后变成 s low er _：4 个词元。
```check
sy = tuple("lower") + ("_",)
for pair in [("e", "r"), ("l", "o"), ("lo", "w")]:
    sy = join_(sy, pair)
same(sy, ("low", "er", "_"))
sy = tuple("slower") + ("_",)
for pair in [("e", "r"), ("l", "o"), ("lo", "w")]:
    sy = join_(sy, pair)
same(sy, ("s", "low", "er", "_"))
```
:::
::::

:::: exercise 嵌入表 {#ex-3-2} ★★
GPT-2 small 的词表有 50,257 个词元，宽度为 768，约有 1.24 亿个参数，输入矩阵与输出矩阵绑定。它的嵌入有多少个参数，占模型的多大比例？如果两个矩阵不绑定，它们共有多少个参数？
::: solution
$50{,}257\times768=38{,}597{,}376$ 个参数，约 3,860 万，占模型的 31%。不绑定时，两个矩阵共有 $77{,}194{,}752$ 个参数。
```check
same(50257*768, 38597376)
rounds(Rational(38597376, 124*10**6), "0.31")
same(2*50257*768, 77194752)
```
:::
::::

:::: exercise 贪心与维特比 {#ex-3-3} ★★★
一个 Unigram 词表给出的概率是：newe 0.001，new 0.03，ne 0.02，west 0.01，est 0.02，st 0.01，n、e、w、s 和 t 各 0.01。贪心分词器取词表中能作为单词开头的最长片段，然后对剩下的部分重复这一步。它怎样切分“newest”？维特比算法又怎样切分？维特比切分的概率是贪心切分的多少倍？
::: solution
贪心法先取 newe，这是能作为单词开头的最长片段，再取 st：概率为 $0.001\times0.01=10^{-5}$。维特比算法比较每一种切分，找到 new + est，概率为 $0.03\times0.02=6\times10^{-4}$，高于 ne + west 的 $2\times10^{-4}$。它的概率是贪心切分的 60 倍：先取最长的片段，可能迫使后面切得很差。
```check
P2 = {"newe": Rational(1, 1000), "new": Rational(3, 100), "ne": Rational(2, 100), "west": Rational(1, 100),
      "est": Rational(2, 100), "st": Rational(1, 100), "n": Rational(1, 100), "e": Rational(1, 100),
      "w": Rational(1, 100), "s": Rational(1, 100), "t": Rational(1, 100)}
word2 = "newest"
best2 = [Integer(1)] + [Integer(0)]*len(word2)
back = [0]*(len(word2) + 1)
for i in range(1, len(word2) + 1):
    for j in range(i):
        piece = word2[j:i]
        if piece in P2 and best2[j]*P2[piece] > best2[i]:
            best2[i], back[i] = best2[j]*P2[piece], j
pieces, i = [], len(word2)
while i > 0:
    pieces.insert(0, word2[back[i]:i])
    i = back[i]
same(pieces, ["new", "est"])
same(best2[6], Rational(6, 10000))
same(P2["ne"]*P2["west"], Rational(2, 10000))
same(P2["newe"]*P2["st"], Rational(1, 100000))
same(best2[6]/(P2["newe"]*P2["st"]), 60)
```
:::
::::

## 自测 {#quiz}

```quiz
? 字节级 BPE 遇到训练中从未见过的字符时会怎么做？
- [ ] 用表示未知词元的符号替换它
- [x] 把它编码成对应的 UTF-8 字节，这些字节总在词表中
- [ ] 把它从文本中删掉
> 基本词表就是 256 个字节值，所以任何文本都能编码。

? 在宽度 4,096 下，把词表从 32,000 个词元扩大到 64,000 个，会给绑定的嵌入增加多少参数？
- [ ] 约 400 万
- [x] 约 1.31 亿
- [ ] 约 2.62 亿
> $32{,}000\times4{,}096=131{,}072{,}000$；不绑定的输出层还会再增加同样多。

? 为什么同样的文本在某些语言中代价更高？
- [ ] 这些语言的字符更难预测
- [x] 分词器把它们的单词切成更多词元，所以每个单词要在算力、上下文和价格上付出更多
- [ ] 这些语言的模型更小
> 每词词元数（fertility）取决于分词器的训练数据对这种语言的覆盖程度。
```
