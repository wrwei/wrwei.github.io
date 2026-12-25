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

网络上的内容一再重复。网页被镜像、转载、套用模板和复制，同一段许可文本或同一条新闻可能出现成千上万次。重复会浪费算力，让数据混合偏向被复制最多的内容，还会让模型记住原文。Lee 等（2022）发现，在去重后的 C4 语料上训练的模型，输出记忆文本的频率降到约十分之一，并且用更少的步数就达到了相同或更好的准确率。Hernandez 等（2022）发现，把 0.1% 的数据重复 100 次，会让一个 8 亿参数的模型退化到只有它一半规模的模型的水平。

**精确重复**（exact duplicate）很好处理：把每篇文档规范化，计算哈希值，每个哈希值只保留一篇文档。**近似重复**（near duplicate）是只在日期、页眉或几处改过的句子上有差别的网页，需要一种衡量重叠程度的指标。把每篇文档切成 **shingle**，即连续 $n$ 个词组成的片段，再用 **Jaccard 相似度**比较两个集合：
$$
J(A,B)=\frac{|A\cap B|}{|A\cup B|},
$$
集合相同时它等于 1，不相交时等于 0。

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

给每个 shingle 一个随机哈希值，在文档的 shingle 集合上取最小值。对于两个集合 $A$ 和 $B$，$A\cup B$ 中哈希值最小的 shingle 等可能地是其中任何一个元素，而两个最小值相等，当且仅当这个 shingle 同时属于两个集合。因此
$$
P\big(\min h(A)=\min h(B)\big)=J(A,B).
$$
用 $k$ 个独立的哈希函数，每篇文档得到一个由 $k$ 个最小值组成的**签名**（signature），两个签名取值相同的位置所占的比例就是它们 Jaccard 相似度的估计，标准差为 $\sqrt{J(1-J)/k}$。

签名仍然需要两两比较。**分带**（banding）把它们变成桶。把 $k=br$ 个最小值分成 $b$ 个带（band），每带 $r$ 行（row），在每个带中把每篇文档放进一个桶，桶的键是这个带的 $r$ 个值。在任意一个带中共享同一个桶的文档成为**候选**（candidate），只有候选才会被比较。相似度为 $s$ 的两篇文档在一整个带上全部相同的概率是 $s^r$，所以它们成为候选的概率是
$$
P(s)=1-\big(1-s^r\big)^b,
$$
当 $r\ge2$ 时，这是一条 S 形曲线（S-curve）。它的**阈值**（threshold）约为 $(1/b)^{1/r}$：在这一点 $s^r=1/b$，所以 $P=1-(1-1/b)^b\approx1-1/e\approx0.63$。曲线最陡的地方略低于阈值，在 $s^r=(r-1)/(rb-1)$ 处。每带行数越多，曲线越向右移、越陡；带数越多，曲线越向左移。每带只有一行时就没有 S 形：曲线在 $s=0$ 处上升得最快。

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
19 个植入的文档对，Jaccard 相似度分别为 0.05、0.10、…、0.95，用 $b\times r$ 个哈希函数计算哈希。改变带数和每带行数，观察 S 形曲线如何移动，看看分带找到了哪些文档对。初始设置也会找到相似度不高于 0.6 的文档对。请找出一组设置，使相似度不低于 0.85 的文档对全部被找到，而相似度不高于 0.6 的一对也不被找到。
:::

::: compute 为一个小语料去重
用合成语言写 300 篇文档，每篇五到八个句子。复制其中一些文档，并以 0、0.1、0.25 或 0.5 的概率改写每个句子，植入 40 个近似重复。然后基于 5 词 shingle，用 20 个带、每带 5 行的 MinHash 找出 Jaccard 相似度至少为 0.5 的文档对，并与由全部 57,630 对算出的精确答案比较。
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
copies = [q for q in candidates if jaccard[q] == 1]       # identical documents have identical signatures
error = np.mean([abs(estimate[q] - jaccard[q]) for q in candidates if jaccard[q] < 1])
print(f"{len(copies)} candidates are identical copies; on the other {len(candidates) - len(copies)}, MinHash's mean error is {error:.3f}")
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
19 candidates are identical copies; on the other 8, MinHash's mean error is 0.044
similarity     pairs  found  S-curve predicts
identical       19     19         1.00
0.5 to 1.0       7      6         0.85
0.3 to 0.5       4      2         0.40
0.1 to 0.3       8      0         0.02
```
:::

分带把 57,630 次可能的比较减少到 27 个候选对，并找到了相似度至少为 0.5 的 26 对中的 25 对。其中 19 对是完全相同的副本：10 对是作为精确副本植入的，另外 9 对是碰巧没有任何句子被改写的副本。完全相同的文档签名也完全相同，所以它们总会碰撞，精确哈希本来也能抓到它们。在相似度 0.5 以上的 7 对真正的近似重复中，分带找到了 6 对；它还放进了相似度在 0.3 到 0.5 之间的 4 对中的 2 对，这 2 对在核对相似度之后就会被剔除。两个计数都接近 S 形曲线预测的比例 0.85 和 0.40，但每个区间只有四到八对，它们只能说明这次运行与曲线相符。在 8 个不是副本的候选对上，签名估计 Jaccard 相似度的平均误差为 0.044，与标准差 $\sqrt{0.6\times0.4/100}\approx0.05$ 让人预期的大致相当。相似度高于 0.1 的每一对都是植入的副本：随机的两篇文档几乎没有共同的 5 词 shingle。真实的处理流程会先对每个 shingle 的文本做哈希，所以喂给 MinHash 的数看起来是随机的。这里的代码按顺序给 shingle 编号，而对连续整数做线性哈希会产生可以测量的偏差，不过在 100 个哈希函数下，这个偏差小于抽样误差。
```check
same(19 - 10, 9)
same(26 - 19, 7)
same(25 - 19, 6)
rounds(sqrt(Rational(6, 10)*Rational(4, 10)/100), "0.05")
```

## 数据污染 {#contamination}

一旦测试题进入训练数据，基准（benchmark）就什么也测不出来了，因为模型可以回忆答案，而不必把答案推算出来。测试集会泄漏到网上：被发帖、引用、讨论和复制。**去污染**（decontamination）会删除与任何将要报告的评估集共享长 n 元组（n-gram）的训练文本。GPT-3 使用 13 元组重叠，这个长度足以让匹配很少出于偶然。这种检查会漏掉被改写或翻译过的测试题，所以即使去污染后的得分也可能虚高；而在没有做过去污染的公开基准上的得分，最好看作一个上限。有些基准嵌入了**金丝雀字符串**（canary string），即一个独一无二的随机字符串，让处理流程能丢弃包含它的任何文档；能复现这个金丝雀字符串的模型，几乎可以肯定在该基准的文件上训练过。

如果在训练之后才发现数据污染（contamination），就把测试集拆开。分别给与训练数据重叠的题目和干净的题目打分，两个得分都报告。干净题目的得分是更好的估计，但两者之差只能粗略衡量虚高的程度：泄漏到网上的题目不一定和其余题目一样难，而且许多标记是误报。GPT-3 的检查把某些阅读理解数据集的 90% 以上都标记了出来，因为出现在网上的是这些数据集的文章，而不是它们的问题。

::: example 一个受污染的得分
一道 40 个词元（token）的测试题有 $40-13+1=28$ 个 13 元组，只要其中任何一个出现在训练数据中，这道题就会被标记。1,000 道题中有 300 道被标记。模型在这些题上得分 82%，在其余 700 道干净的题上得分 70%，所以它报告的 73.6% 比它在干净题目上的得分高 3.6 个百分点。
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
> 共享的 13 元组很少出于偶然；改写或翻译过的副本则能逃过这项检查。
```
