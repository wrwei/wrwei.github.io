---
title: 重复与数据污染
part: 3
minutes: 85
needs: 模块 7
lead: 用 MinHash 大规模地查找近似重复，并把测试集挡在训练数据之外。
goals:
  - 用 MinHash 签名估计 Jaccard 相似度
  - 通过带数和每带行数调节局部敏感哈希，并预测它会找到哪些文档对
  - 用 n 元组重叠检测测试集污染，并解读受污染的得分
---

## 精确重复与近似重复 {#duplicates}

镜像站点、新闻转载和通用模板会让同一段文字反复出现。大量重复会挤占训练预算，也可能增加模型逐字记忆文本的机会。[Lee 等（2022，表 12）](https://arxiv.org/pdf/2107.06499#page=21) 在 C4 实验中发现，语料去重后，模型生成的词元中属于记忆片段的比例降至原来的约十分之一。[Hernandez 等（2022）](https://arxiv.org/abs/2205.10487) 发现了一种影响很大的重复模式。取相当于训练词元预算 0.1% 的数据，反复使用 100 次，就占去了预算的 10%。在他们的实验中，8 亿参数模型的表现因此降至约一半规模的模型的水平。

判断**精确重复**（exact duplicate）时，先确定规范化规则。按哈希值把可能相同的文档分组，再在组内核对规范化后的文本，每种文本只留一份。**近似重复**（near duplicate）是只在日期、页眉或几处改过的句子上有差别的网页，需要一种衡量重叠程度的指标。把每篇文档切成 **shingle**，即连续 $n$ 个词组成的片段，再用 **Jaccard 相似度**比较两个集合：
$$
J(A,B)=\frac{|A\cap B|}{|A\cup B|},
$$
只要并集非空，集合相同时相似度为 1，不相交时为 0。两个空集的比值没有定义。长度不足一个 shingle 的文档应单独处理，例如直接比较全文。

::: example 两个句子的 shingle
“the small cat sees a red bird”和“the small cat sees a big bird”各有五个 3 词 shingle。它们共有其中三个，即“the small cat”“small cat sees”和“cat sees a”，而不同的 shingle 总共有七个，所以 $J=3/7\approx0.429$。七个词中只改了一个，五个 shingle 中就有两个不再共有。
```check
def shingles_(text, n_=3):
    ws = text.split()
    return {tuple(ws[i:i + n_]) for i in range(len(ws) - n_ + 1)}
A_, B_ = shingles_("the small cat sees a red bird"), shingles_("the small cat sees a big bird")
same((len(A_), len(B_), len(A_ & B_), len(A_ | B_)), (5, 5, 3, 7))
rounds(Rational(len(A_ & B_), len(A_ | B_)), "0.429")
```
:::

## MinHash 与局部敏感哈希 {#minhash}

两两比较 $N$ 篇文档需要 $N(N-1)/2$ 次比较，对数十亿个网页来说不可能做到。**MinHash** 让每次比较都很便宜，**局部敏感哈希**（locality-sensitive hashing，LSH）则免去了其中的大部分比较。

计算 MinHash 的一行时，将所有 shingle 均匀随机排列，为每个 shingle 分配互不相同的名次。两个非空集合 $A$ 和 $B$ 使用同一排列。$A\cup B$ 中每个元素排在并集首位的概率相同。两个集合的最小名次相同，当且仅当并集中排在首位的元素同时属于两个集合。因此
$$
P\big(\min h(A)=\min h(B)\big)=J(A,B).
$$
用 $k$ 个独立的哈希函数，每篇文档得到一个由 $k$ 个最小值组成的**签名**（signature），两个签名取值相同的位置所占的比例就是它们 Jaccard 相似度的估计，标准差为 $\sqrt{J(1-J)/k}$。

签名仍然需要两两比较。**分带**（banding）把它们变成桶。把 $k=br$ 个最小值分成 $b$ 个带（band），每带 $r$ 行（row），在每个带中把每篇文档放进一个桶，桶的键是这个带的 $r$ 个值。在任意一个带中共享同一个桶的文档成为**候选**（candidate），只有候选才会被比较。相似度为 $s$ 的两篇文档在一整个带上全部相同的概率是 $s^r$，所以它们成为候选的概率是
$$
P(s)=1-\big(1-s^r\big)^b,
$$
这里假设各行相互独立。当 $b\ge2$ 且 $r\ge2$ 时，曲线呈 S 形。常用的**阈值** $(1/b)^{1/r}$ 对应平均一个带匹配，因为此时 $s^r=1/b$。成为候选的概率为 $P=1-(1-1/b)^b$，当 $b$ 很大时趋近 $1-1/e\approx0.63$。曲线最陡处略低于阈值，满足 $s^r=(r-1)/(rb-1)$。固定另一项设置时，增加每带行数使曲线右移，增加带数使曲线左移。只有一个带时 $P(s)=s^r$，每带只有一行时 $P(s)=1-(1-s)^b$。这两种情况都不是 S 形，两项都取一时就是一条直线。

::: example 20 个带，每带 5 行
取 $b=20$、$r=5$，共 100 个哈希函数，相似度为 0.8 的文档对成为候选的概率是 $1-(1-0.8^5)^{20}\approx0.9996$，相似度为 0.5 的是 0.470，相似度为 0.3 的是 0.0475。阈值是 $(1/20)^{1/5}\approx0.549$，文档对在这里成为候选的概率是 0.642；曲线最陡处略低一些，在 $(4/99)^{1/5}\approx0.526$。
```check
P_ = lambda s_, b_=20, r_=5: 1 - (1 - s_**r_)**b_
rounds(P_(Rational(8, 10)), "0.9996")
rounds(P_(Rational(1, 2)), "0.470")
rounds(P_(Rational(3, 10)), "0.0475")
rounds(Rational(1, 20)**Rational(1, 5), "0.549")
rounds(P_(Rational(1, 20)**Rational(1, 5)), "0.642")
rounds(1 - exp(-1), "0.63")
s_ = symbols("s_", positive=True)
rounds(nsolve(diff(P_(s_), s_, 2), s_, (Rational(1, 2), Rational(55, 100)), solver="bisect"), "0.526")
rounds(Rational(4, 99)**Rational(1, 5), "0.526")
```
:::

::: widget name=minhash
预设的 19 个文档对的 Jaccard 相似度依次为 0.05、0.10、…、0.95。曲线表示理想条件下成为候选的概率，实心点表示用固定种子生成的 $b\times r$ 个哈希函数实际找到了该文档对。试着保持 20 个带，把每带行数从 5 增加到 10。在这次实验中，调整后能找到相似度不低于 0.85 的全部文档对，且不会选中相似度不高于 0.6 的任何一对。换一个种子为什么可能得到不同结果？
:::

::: compute 为一个小语料去重
用合成语言写 300 篇文档，每篇五到八个句子。复制其中一些文档，并以 0、0.1、0.25 或 0.5 的概率改写每个句子，构造 40 个变体。然后基于连续 5 个词元组成的 shingle（计入句号，允许跨句），用 20 个带、每带 5 行的 MinHash 找出 Jaccard 相似度至少为 0.5 的文档对，并与由全部 57,630 对算出的精确答案比较。
```python
import itertools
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
docs = [[sentence(rng) for _ in range(rng.randint(5, 8))] for _ in range(300)]
for i in range(40):                                   # plant near-duplicates: copy, then rewrite some sentences
    rate = (0.0, 0.1, 0.25, 0.5)[i % 4]
    docs.append([s if rng.random() >= rate else sentence(rng) for s in docs[i]])
shingle_id = {}


def shingles(doc, n=5):                               # the document's 5-word shingles, as integers
    words = [w for s in doc for w in s]
    return {shingle_id.setdefault(tuple(words[i:i + n]), len(shingle_id)) for i in range(len(words) - n + 1)}


sets = [shingles(d) for d in docs]
jaccard = {(i, j): len(sets[i] & sets[j]) / len(sets[i] | sets[j]) for i, j in itertools.combinations(range(len(docs)), 2)}
truth = {pair for pair, s in jaccard.items() if s >= 0.5}

BANDS, ROWS, PRIME = 20, 5, 2 ** 31 - 1
gen = np.random.default_rng(0)
a, c = gen.integers(1, PRIME, BANDS * ROWS), gen.integers(0, PRIME, BANDS * ROWS)
signatures = np.array([((a[:, None] * np.array(sorted(s))[None, :] + c[:, None]) % PRIME).min(1) for s in sets])
candidates = set()
for band in range(BANDS):                             # documents that agree on every row of a band
    buckets = {}
    for i, sig in enumerate(signatures[:, band * ROWS:(band + 1) * ROWS]):
        buckets.setdefault(tuple(sig), []).append(i)
    for group in buckets.values():
        candidates.update(itertools.combinations(group, 2))

print(f"{len(docs)} documents, {len(jaccard):,} pairs; MinHash with {BANDS} bands of {ROWS} rows")
print(f"pairs with Jaccard >= 0.5: {len(truth)}; candidates from LSH: {len(candidates)}")
print(f"found {len(truth & candidates)}, missed {len(truth - candidates)}, candidates below 0.5: {len(candidates - truth)}")
estimate = {pair: np.mean(signatures[pair[0]] == signatures[pair[1]]) for pair in candidates}
copies = [q for q in candidates if docs[q[0]] == docs[q[1]]]  # verify the documents themselves
assert all(docs[i] == docs[j] for (i, j), s in jaccard.items() if s == 1)
error = np.mean([abs(estimate[q] - jaccard[q]) for q in candidates if jaccard[q] < 1])
print(f"{len(copies)} candidates are identical copies; on the other {len(candidates) - len(copies)}, MinHash's mean absolute error is {error:.3f}")
print("similarity     pairs  found  S-curve predicts")
for low, high in ((1, 2), (0.5, 1), (0.3, 0.5), (0.1, 0.3)):
    group = [q for q, s in jaccard.items() if low <= s < high]
    predicted = np.mean([1 - (1 - jaccard[q] ** ROWS) ** BANDS for q in group])
    label = "identical " if low == 1 else f"{low:.1f} to {high:.1f}"
    print(f"{label}  {len(group):6d} {sum(q in candidates for q in group):6d} {predicted:12.2f}")
```
```output
340 documents, 57,630 pairs; MinHash with 20 bands of 5 rows
pairs with Jaccard >= 0.5: 26; candidates from LSH: 27
found 25, missed 1, candidates below 0.5: 2
19 candidates are identical copies; on the other 8, MinHash's mean absolute error is 0.044
similarity     pairs  found  S-curve predicts
identical       19     19         1.00
0.5 to 1.0       7      6         0.85
0.3 to 0.5       4      2         0.40
0.1 to 0.3       8      0         0.02
```
:::

穷举 57,630 对文档得到对照结果。分带只提出 27 个候选对，找到了相似度不低于 0.5 的 26 对中的 25 对。逐个核对词元序列，确认其中有 19 对完全相同，含 9 对碰巧没有改写的副本。仅凭 shingle 集合相同，不能断定原文相同。剩下 7 对达到标准的近似重复中，分带找到了 6 对。相似度不低于 0.3 且低于 0.5 的 4 对中也有 2 对入选，经精确计算 Jaccard 相似度后被剔除。两组的实际入选比例接近理论预测的 0.85 和 0.40，但样本很少。

平均绝对误差 0.044 仅针对 8 个并非完全相同的候选对。筛选时用的也是这些签名，碰巧相同位置较多的文档对更容易入选。理想标准差 $\sqrt{0.6\times0.4/100}\approx0.05$ 针对的是筛选前相似度为 0.6 的**固定文档对**，两者是不同的统计量。此外，代码给 shingle 连续编号，再对编号做模素数的随机仿射置换，并没有从所有可能的排列中均匀抽样。要检验近似效果，可独立于签名选取文档对，再用不同种子重复实验。
```check
same(19 - 10, 9)
same(26 - 19, 7)
same(25 - 19, 6)
rounds(sqrt(Rational(6, 10)*Rational(4, 10)/100), "0.05")
```

## 数据污染 {#contamination}

若训练数据含有测试题或解答，高分可能部分来自记忆。**去污染**（decontamination）是在训练前查找并去除这类重叠内容。[GPT-3 论文第 4 节和附录 C](https://arxiv.org/abs/2005.14165) 还介绍了训练后的重叠审计，通常检查连续 13 个词的片段，对短样例另作调整。常见套话或相同的阅读材料也会触发标记，即使答案并未泄漏。改写或翻译过的副本则可能漏检。在基准文件中加入独特的**金丝雀字符串**（canary string）有助于查找副本，但该字符串也可能单独流传。

报告总分、被标记和未被标记两组的得分及题数。未标记组也可能有漏检，两组的难度还可能不同。分差无法单独衡量泄漏造成的影响，两组分数也都不能保证是未见题目上表现的上界或下界。

::: example 一个受污染的得分
一道 40 个词的测试题有 $40-13+1=28$ 个 13 元组，只要其中任何一个出现在训练数据中，这道题就会被标记。1,000 道题中有 300 道被标记。模型在这些题上得分 82%，在其余 700 道未标记的题上得分 70%，所以它报告的 73.6% 比它在未标记题目上的得分高 3.6 个百分点。
```check
same(40 - 13 + 1, 28)
overall = (Rational(82, 100)*300 + Rational(70, 100)*700)/1000
same(overall, Rational(736, 1000))
rounds((overall - Rational(70, 100))*100, "3.6")
```
:::

## 本站相关内容 {#elsewhere}

[AI 系列模块 8](../ai/module_08_ZH.html#s3) 更深入地推导了 MinHash 和 LSH 分带，介绍了用后缀数组做精确去重的方法和大规模下的开销，并列出了已发表的处理流程所做的选择。[AI 系列模块 7](../ai/module_07_ZH.html#s12) 说明如何解读一个可能受到污染的结论。

## 练习 {#exercises}

:::: exercise 两个 shingle 集合 {#ex-8-1} ★
一篇文档的 shingle 是 {a, b, c, d, e}，另一篇的是 {c, d, e, f}。它们的 Jaccard 相似度是多少？在 100 个 MinHash 值中，你预计两个签名有多大比例相同？
::: solution
它们共有 $\{c,d,e\}$ 这 3 个 shingle，总共有 6 个，所以 $J=3/6=0.5$；100 个值中应有约 50 个相同，上下浮动约 $100\times\sqrt{0.5\times0.5/100}=5$。
```check
S1, S2 = set("abcde"), set("cdef")
same(Rational(len(S1 & S2), len(S1 | S2)), Rational(1, 2))
same(100*sqrt(Rational(1, 2)*Rational(1, 2)/100), 5)
```
:::
::::

:::: exercise 为阈值选带数 {#ex-8-2} ★★
每带 5 行时，需要多少个带，才能让阈值 $(1/b)^{1/r}$ 落在相似度 0.7 附近？用这么多个带时，相似度恰为 0.7 的文档对成为候选的概率是多少？
::: solution
令 $(1/b)^{1/5}=0.7$，得 $b=(1/0.7)^5\approx5.95$，所以取 6 个带，阈值为 $(1/6)^{1/5}\approx0.699$。相似度为 0.7 的文档对成为候选的概率是 $1-(1-0.7^5)^6\approx0.668$：约为三分之二，而不是二分之一。在阈值处 $s^r=1/b$，所以 $P=1-(1-1/b)^b$，$b=6$ 时为 0.665，并随着 $b$ 增大而降向 $1-1/e\approx0.632$。曲线最陡处略低一些，在 $s^5=4/29$ 处，约为 0.673。
```check
rounds((1/Rational(7, 10))**5, "5.95")
rounds(Rational(1, 6)**Rational(1, 5), "0.699")
rounds(1 - (1 - Rational(7, 10)**5)**6, "0.668")
rounds(1 - (1 - Rational(1, 6))**6, "0.665")
rounds(1 - exp(-1), "0.632")
s_ = symbols("s_", positive=True)
rounds(nsolve(diff(1 - (1 - s_**5)**6, s_, 2), s_, (Rational(65, 100), Rational(69, 100)), solver="bisect"), "0.673")
rounds(Rational(4, 29)**Rational(1, 5), "0.673")
```
:::
::::

:::: exercise 最小值为何相等 {#ex-8-3} ★★★
证明：若哈希函数给 $A\cup B$ 的元素赋予互不相同的值，且这些值的大小顺序是均匀随机的，则 $P\big(\min h(A)=\min h(B)\big)=J(A,B)$。
::: solution
设 $x$ 是 $A\cup B$ 中哈希值最小的元素。由于哈希值的顺序是均匀随机的，$x$ 等可能地是 $|A\cup B|$ 个元素中的任何一个。若 $x\in A\cap B$，它在两个集合中都是哈希值最小的元素，所以两个最小值相等。若 $x$ 只属于其中一个集合，比如 $A$，则 $\min h(A)=h(x)$，而 $\min h(B)$ 是另一个元素的哈希值；由于各个值互不相同，它更大。所以两个最小值相等当且仅当 $x\in A\cap B$，其概率为 $|A\cap B|/|A\cup B|=J(A,B)$。
```check
import itertools
A3, B3 = {0, 1, 2}, {1, 2, 3, 4}
agree3 = 0
for order3 in itertools.permutations(sorted(A3 | B3)):
    rank3 = {x3: i3 for i3, x3 in enumerate(order3)}
    agree3 += min(A3, key=rank3.get) == min(B3, key=rank3.get)
same(Rational(agree3, factorial(5)), Rational(len(A3 & B3), len(A3 | B3)))
```
:::
::::

## 自测 {#quiz}

```quiz
? 两篇文档的 Jaccard 相似度为 0.5。在 20 个带、每带 5 行的设置下，它们成为候选的可能性有多大？
- [ ] 0.5
- [x] 约 0.47
- [ ] 约 0.9996
> $1-(1-0.5^5)^{20}\approx0.470$。

? 分带如何避免比较每一对文档？
- [x] 只比较在某个带中共享桶的文档
- [ ] 它只比较每个签名的第一个带
- [ ] 它随机抽取一部分文档对
> 文档落入以每个带的值为键的桶；大多数文档对从不共享任何一个桶。

? 测试题与训练数据之间存在 13 元组重叠，说明什么？
- [ ] 这道题太简单
- [x] 这道题的文本可能在训练中出现过，所以它的得分可能虚高
- [ ] 分词器把这道题切分得很糟
> 应核对重叠片段是否包含题目或答案。常见套话可能造成误报，改写过的文本则可能漏检。
```
