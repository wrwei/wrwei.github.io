---
title: 建立保留位置的索引
part: 1
minutes: 40
needs: 模块 1 与有序列表
lead: 技师想找 rain owl 两词紧挨着出现的地方。扫描全部描述可以回答一次。现在建一个能供下次查询复用的索引。
goals:
  - 把文档到词项的映射反过来
  - 证明何时可以放心移动指针
  - 用位置偏移区分有序出现与一般共现
---

## 从词项反查文档 {#postings}

为每个词项建立一份按文档编号排序的列表。每个条目称为倒排记录，还记录该词项在文档中从零开始编号的位置。即使某个词项在文档中出现三次，该文档在对应列表中也只占一条记录。词典和这些列表组成**倒排索引**。

| 词项 | 带位置的倒排记录 |
| --- | --- |
| `rain` | `A[3] B[0,1,2] C[3] E[0]` |
| `owl` | `A[0] C[0] D[1] E[1]` |

## 手算交集 {#merge}

从两个列表的 A 开始。输出 A 并同时移动两个指针。这时 B 对着 C。第二个列表的剩余编号都不小于 C，所以 B 不可能匹配。移动第一个指针。C 匹配后，E 对着 D。移动第二个指针到 E，输出最后一次匹配。

每次比较至少移动一个指针。长度为 $m,n$ 的列表合并所需比较次数的上界为 $O(m+n)$。这个界只涵盖文档求交。检查位置还要额外花费时间，取决于共同文档中的出现次数。

## 检查下一个位置 {#offsets}

要匹配 `rain owl`，应找到一个 rain 的位置 $p$，使同一文档的 $p+1$ 处是 owl。A 和 C 都是 owl 在前，只有 E 符合相邻要求。可对照[斯坦福位置索引讲义（PDF）](https://web.stanford.edu/class/cs276/19handouts/lecture2-intro-boolean-1per.pdf)。

::: compute 建一次索引，查询两个短语
```python
docs = dict(A="owl calls after rain", B="rain rain rain on roof",
            C="owl call in rain", D="barn owl field guide",
            E="rain owl recorder test", F="tawny hoot in drizzle")
index = {}
for doc in sorted(docs):
    for pos, term in enumerate(docs[doc].split()):
        index.setdefault(term, {}).setdefault(doc, []).append(pos)

def common(a, b):
    i = j = 0
    while i < len(a) and j < len(b):
        if a[i] == b[j]:
            yield a[i]
            i += 1
            j += 1
        elif a[i] < b[j]:
            i += 1
        else:
            j += 1

def phrase(x, y):
    left, right = index.get(x, {}), index.get(y, {})
    for d in common(list(left), list(right)):
        ends = set(right[d])
        if any(p+1 in ends for p in left[d]):
            yield d

print(list(phrase("rain", "owl")))
print(list(phrase("rain", "rain")))
assert list(phrase("rain", "rain")) == ["B"]
assert not list(phrase("missing", "owl"))
```
```output
['E']
['B']
```
文本已规范化。按编号顺序插入，字典的键就保持了合并所需的顺序。第二个查询在 B 中有两个匹配起点，生成器却只产出一篇文档。若编制逐次列出词语用例的索引，则应返回两个偏移量。
:::

## 练习 {#exercises}

:::: exercise 数比较次数 {#ex-2-1} ★
第一次合并检查了多少对当前编号？
::: solution
依次为 `AA BC CC ED EE`，共五对。
```check
same(len("AA BC CC ED EE".split()),5)
```
:::
::::

:::: exercise 删掉一个常用词 {#ex-2-2} ★★
给 C 编号前删掉 `in`，会多出哪个双词短语？
::: solution
`call rain` 变得相邻。保留原始偏移量可以保留间隔。如果用户还要能检索被删的词，也要给它建索引。
```check
same("call rain" in "owl call in rain".replace("in ",""),True)
```
:::
::::

:::: exercise 延长短语 {#ex-2-3} ★★★
三词短语的两对相邻词都在同一篇文档中出现，够吗？
::: solution
不够。`a b x b c` 有两对相邻词，却没有 `a b c`。须基于同一起点检查位置 $p,p+1,p+2$。
```check
same([p in "a b x b c" for p in ["a b","b c","a b c"]],[True,True,False])
```
:::
::::

## 自测 {#quiz}

```quiz
? rain 有几条倒排记录？
- [ ] 6
- [ ] 3
- [x] 4
> 数包含该词项的文档。

? 凭什么可以丢弃较小的未匹配编号？
- [ ] 描述一样长。
- [x] 两个列表使用相同的升序。
- [ ] 词项很少见。
> 另一指针不会再回到更小的编号。

? 短语 rain rain 在 B 中从哪里开始？
- [x] 0 和 1
- [ ] 仅 0
- [ ] 仅 2
> 两次出现有重叠。
```
