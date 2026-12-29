---
title: 用 BM25 控制重复词的影响
part: 2
minutes: 45
needs: 模块 3 与有理函数
lead: 第三次提到雨，贡献能比第一次小吗？给每个词项的贡献设定上界，看看长度如何影响结果。
goals:
  - 根据计数计算 BM25 分数
  - 解释固定长度下的饱和效应
  - 判断打分规则无法区分哪些文档
---

## 先固定长度 {#saturation}

查询中每个不同的词项只计一次。文档长度为 $L$，平均长度 $\bar L$ 为正，设 $K=k_1(1-b+bL/\bar L)$，其中 $k_1>0$ 且 $0\le b\le1$。将每个查询词的权重乘以 $g(f,L)=(k_1+1)f/(f+K)$，其中 $f$ 是它在文档中的出现次数。未出现的词贡献为零。最后把各项相加。

长度等于平均值时，$K=k_1$。取 $k_1=1.2$，出现一次的倍数是一，两次为 $4.4/3.2=1.375$，三次为 $6.6/4.2\approx1.571$。长度为正时，函数值始终小于 2.2。固定长度时，最多只能把文档中已有的词全部替换掉。追加词语还会改变长度。

## 长文档中词项重复很稀奇吗？ {#length}

令 $b=0$ 就忽略长度。令 $b=1$，把分子分母同除以 $L$，就能看出对于固定馆藏，倍数现在取决于比率 $f/L$。试试词频占比相同的两条假想描述。

::: widget name=ir-rank
参考平均长度固定为四。从十二个词中出现三次、完全按长度调整开始。预测降低权重时哪根条形会变长。
:::

## 给馆藏打分 {#scores}

采用 [Lucene 的 BM25 逆文档频率公式](https://lucene.apache.org/core/9_12_3/core/org/apache/lucene/search/similarities/BM25Similarity.html) $w_t=\ln(1+(N-\mathrm{df}_t+0.5)/(\mathrm{df}_t+0.5))$。这里使用精确词数，分子保留因子 $k_1+1$。在这个约定下比较排序。检索引擎的分数可能使用不同的常数因子或近似的长度编码。

::: compute 同分时按编号排序
```python
from collections import Counter
from math import log1p

docs = dict(A="owl calls after rain", B="rain rain rain on roof",
            C="owl call in rain", D="barn owl field guide",
            E="rain owl recorder test", F="tawny hoot in drizzle")
freq = {i: Counter(s.split()) for i, s in docs.items()}
N = len(freq)
avg = sum(row.total() for row in freq.values())/N
query = ("rain", "owl")
df = {t: sum(t in row for row in freq.values()) for t in query}
idf = {t: log1p((N-df[t]+0.5)/(df[t]+0.5)) for t in query}

def score(row, k=1.2, b=0.75):
    K = k*(1-b+b*row.total()/avg)
    return sum(idf[t]*(k+1)*row[t]/(row[t]+K) for t in query)

rank = sorted(freq, key=lambda i: (-score(freq[i]), i))
print([(i, round(score(freq[i]), 4)) for i in rank])
assert rank == list("ACEBDF")
```
```output
[('A', 0.8984), ('C', 0.8984), ('E', 0.8984), ('B', 0.6658), ('D', 0.4492), ('F', 0.0)]
```
现在 $\bar L=25/6$。B 的 $K=1.38$，唯一命中的词贡献 $\ln(7/4.5)\times6.6/4.38$。A、C 和 E 长度都是四，两个词都各出现一次，因此同分。对制作人来说，E 依然不合用。词项检索器只保留正分结果，依次得到 A、C、E、B 和 D。
:::

## 练习 {#exercises}

:::: exercise 计算短文档的调整因子 {#ex-4-1} ★
A 的 $K$ 是多少？
::: solution
$1.2(0.25+0.75\times24/25)=1.164$。
```check
same(Rational(6,5)*(Rational(1,4)+Rational(3,4)*Rational(24,25)),Rational(1164,1000))
```
:::
::::

:::: exercise 求实验中的平分点 {#ex-4-2} ★★
Y 的 $f=2$ 且 $L=12$ 时，取哪个 $b$ 能与 X 同分？
::: solution
令 $g=1$ 得 $f=1-b+3b$。解 $2=1+2b$ 得 $b=0.5$，即滑块取五。
```check
same(solve(Eq(1+2*Symbol("b"),2),Symbol("b")),[Rational(1,2)])
```
:::
::::

:::: exercise 调参能区分 A 与 E 吗？ {#ex-4-3} ★★★
全局调整两个参数。A 的得分能严格高于 E 吗？
::: solution
不能。它们每一项贡献的输入都相同。可以加入标注设备测试的字段等证据，并检查其可靠性。
```check
same([(len(d.split()),d.count("rain"),d.count("owl")) for d in ("owl calls after rain","rain owl recorder test")],[(4,1,1)]*2)
```
:::
::::

## 自测 {#quiz}

```quiz
? 平均长度下出现一次，倍数是多少？
- [ ] 0
- [x] 1
- [ ] 2.2
> 分子与分母相同。

? 哪种设置忽略长度？
- [x] $b=0$
- [ ] $b=1$
- [ ] $b=0.75$
> 长度比乘以零。

? 哪一项需要通过其他途径进入候选列表？
- [ ] B
- [ ] E
- [x] F
> 它的两个查询词计数都是零。
```
