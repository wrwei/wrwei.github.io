---
title: 为什么排第一的是屋顶？
part: 2
minutes: 45
needs: 模块 1–2、对数与向量长度
lead: 把每条描述化为一个点。第一次排序，雨打屋顶的录音胜出。找出哪些选择给了它这个优势。
goals:
  - 区分词频与文档频率
  - 计算 TF–IDF 并将向量归一化
  - 分析出人意料的余弦得分
---

## 出现一次能告诉我们多少？ {#weights}

索引中每个词项占一个坐标。`rain` 在 B 中的词频是三。整个馆藏中它出现六次，分布在**四**篇文档中。文档频率用最后这个数。若一个词项处处可见，得知某篇文档含有它，对缩小检索范围帮助很小。

对已入索引的词项 $t$，取逆文档频率 $i_t=\ln(N/\mathrm{df}_t)$，其中 $N=6$。乘以原始计数，得到 TF–IDF 坐标 $v_{d,t}=f_{d,t}i_t$。查询也用同一规则。查询向量中两个词项的权重均为 $a=\ln(6/4)$，而 B 中仅 `roof` 一词的权重就有 $c=\ln 6$。换用其他加权约定可能改变排序。

## 除以两个长度 {#angle}

[向量空间方法（斯坦福讲义，PDF）](https://web.stanford.edu/class/cs276/19handouts/lecture6-tfidf-1per.pdf)比较方向。非零向量用 $\cos(q,d)=(q\cdot d)/(\lVert q\rVert_2\lVert d\rVert_2)$。分子只有共有词项贡献，分母包含**所有**加权坐标。点积可复习[线性代数](../linear-algebra/index_ZH.html)。

B 的点积为 $3a^2$，另外两个词项各自只在一篇文档里出现，因此得分为 $3a^2/(\sqrt{2}a\sqrt{9a^2+2c^2})$。A 的点积为 $2a^2$，额外的两个词项同样稀有。两次计算都没有要求同时出现两个查询词。

::: compute 为六段录音排序
```python
from collections import Counter
from math import log, sqrt

docs = dict(A="owl calls after rain", B="rain rain rain on roof",
            C="owl call in rain", D="barn owl field guide",
            E="rain owl recorder test", F="tawny hoot in drizzle")
df = Counter(t for s in docs.values() for t in set(s.split()))
idf = {t: log(len(docs)/n) for t, n in df.items()}

def vector(s):
    return {t: n*idf[t] for t, n in Counter(s.split()).items() if t in idf}

def norm(v):
    return sqrt(sum(x*x for x in v.values()))

def cosine(u, v):
    scale = norm(u)*norm(v)
    if not scale:
        return None
    return sum(x*v.get(t, 0) for t, x in u.items())/scale

q = vector("rain owl")
if not norm(q):
    raise ValueError("Query has zero weight. Please reformulate.")
scores = {}
for i, s in docs.items():
    value = cosine(q, vector(s))
    if value is not None:
        scores[i] = value
for i in sorted(scores, key=lambda i: (-scores[i], i)):
    print(i, round(scores[i], 4))
assert cosine(q, vector("thunder")) is None
```
```output
B 0.306
C 0.2632
A 0.2207
E 0.2207
D 0.0916
F 0.0
```
C 超过了 A。它多出的词 `in` 在 F 中也出现，对向量长度的贡献小于 A 中的 `after`。B 靠重复一个词取胜。F 有明确的方向且与查询正交。只含未知词的查询如 `thunder` 则产生零向量。这时我们不返回分数，并会请用户换个说法。
:::

## 检验重复的影响 {#scale}

固定索引权重，把整条描述写两遍。点积翻倍，文档范数也翻倍，得分不变。**只**重复一个查询词会改变比例，可能使文档方向靠近查询。下一模块将限制单个词的贡献。

## 练习 {#exercises}

:::: exercise 每篇文档只数一次 {#ex-3-1} ★
误用馆藏总词次计算 `rain` 的逆文档频率，会得到多少？
::: solution
$\ln(6/6)=0$。尽管 D 和 F 没有该词，它还是会被忽略。
```check
same(log(Rational(6,6)),0)
```
:::
::::

:::: exercise 还原 C 的长度 {#ex-3-2} ★★
它的范数平方是多少？
::: solution
$2a^2+c^2+(\ln 3)^2$。单数形式的叫声一词出现一次，介词出现在两篇文档中。
```check
same(sum(log(Rational(6,n))**2 for n in [4,1,2,4]),2*log(Rational(3,2))**2+log(6)**2+log(3)**2)
```
:::
::::

:::: exercise 限制坐标 {#ex-3-3} ★★★
归一化前丢弃所有非查询坐标。这时 A 与 B 如何比较？
::: solution
A 与查询同向，得一分。B 只有第一个坐标非零，得 $1/\sqrt{2}$。改变计算长度时使用的维度，第一名就变了。
```check
same([(x+y)/(sqrt(2)*sqrt(x*x+y*y)) for x,y in [(1,1),(3,0)]],[1,1/sqrt(2)])
```
:::
::::

## 自测 {#quiz}

```quiz
? owl 的逆文档频率用哪个文档计数？
- [x] 4
- [ ] 1
- [ ] 6
> A、C、D 和 E 含有该词。

? 什么可能增大文档范数而不改变与本查询的点积？
- [ ] 改变词序
- [ ] 去掉零坐标
- [x] 查询之外多一个正坐标
> 新坐标对长度平方的贡献等于它的平方。

? 查询向量为零时，余弦是多少？
- [ ] 0
- [x] 无定义
- [ ] 1
> 分母为零。
```
