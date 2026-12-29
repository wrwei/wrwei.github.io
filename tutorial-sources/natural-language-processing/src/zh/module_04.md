---
title: 把地名写成标签序列
part: 2
minutes: 60
needs: 模块 1 至 2 的词元偏移量与 Python 元组
lead: “Tea Garden” 一个地名要写两个词。两个紧挨着的地名也可能一共只有两个词。给这两种情况设计不同的编码，保证能够还原原文中的高亮片段。
goals:
  - 按严格的 BIO 约定为互不重叠的地名跨度编码
  - 检测非法延续或不可用的边界
  - 验证从标注到标签再回到标注的往返过程
---

## 每个词元一个标签 {#scheme}

本练习记录一组互不重复、非空的地名提及，不允许重叠或嵌套。每次提及都对应一段连续原文，起点与首个词元的起点一致，终点与最后一个词元的终点一致。词元列表可以省略空格，但要保留原始偏移量。

采用严格的 IOB2 形式的 **BIO** 标注。每个地名的首个词元标 `B`，同一地名的后续词元标 `I`，地名以外的词元标 `O`，分别表示开始、内部和外部。这里只有地点一种实体类型。若有多种类型，可以用 `B-PLACE` 和 `I-PLACE` 等标签同时标明类型。可对照 [CoNLL 2002 标注约定](https://aclanthology.org/W02-2024/)。

| 原文 | 依次切出的词元 | 标签 | 地名跨度 |
| --- | --- | --- | --- |
| Where is Tea Garden? | Where / is / Tea / Garden / ? | O O B I O | $[9,19)$ |
| 茶园门口在哪 | 茶园 / 门口 / 在哪 | B O O | $[0,2)$ |
| 松厅和茶园在哪 | 松厅 / 和 / 茶园 / 在哪 | B O B O | $[0,2),[3,5)$ |

## 哪些标签串合法？ {#valid}

`I` 的前一个标签必须是同类型的 `B` 或 `I`。它不能出现在句首，也不能接在 `O` 之后。新的 `B` 总可以出现，即便前一个也是 `B`。对两个词元，`BI` 表示一个跨两个词元的地名，`BB` 则表示两次独立提及。若只记录是否属于地名，就无法区分这两种情况。

解码时，每见开始标签就新建一个跨度，遇到延续标签就把它向后延伸。用首个起点和最后一个终点直接切一次原文，即可还原地名。若不加分隔符就拼接词元，会把 `Tea Garden` 变成 `TeaGarden`。若处处加空格，又会破坏许多中文地名。

## 训练前先排除标注错误 {#roundtrip}

::: compute 双向检验并捕获两种错误
```python
def encode(tokens, spans):
    starts = {a: i for i, (a, b) in enumerate(tokens)}
    ends = {b: i for i, (a, b) in enumerate(tokens)}
    tags = ["O"]*len(tokens)
    for a, b in spans:
        if a not in starts or b not in ends or a >= b:
            raise ValueError("unaligned")
        lo, hi = starts[a], ends[b]
        if any(t != "O" for t in tags[lo:hi+1]):
            raise ValueError("overlap")
        tags[lo:hi+1] = ["B"] + ["I"]*(hi-lo)
    return "".join(tags)

def decode(tokens, tags):
    if len(tokens) != len(tags):
        raise ValueError("length")
    spans = []
    prev = "O"
    for (a, b), tag in zip(tokens, tags):
        if tag == "B":
            spans.append((a, b))
        elif tag == "I" and prev in ("B", "I"):
            spans[-1] = (spans[-1][0], b)
        elif tag != "O":
            raise ValueError("invalid tag")
        prev = tag
    return spans

cases = [
    ("Where is Tea Garden?", [(0,5),(6,8),(9,12),(13,19),(19,20)], [(9,19)]),
    ("茶园门口在哪", [(0,2),(2,4),(4,6)], [(0,2)]),
    ("松厅和茶园在哪", [(0,2),(2,3),(3,5),(5,7)], [(0,2),(3,5)]),
]
for text, tokens, gold in cases:
    tags = encode(tokens, gold)
    found = decode(tokens, tags)
    assert found == gold
    print(tags, [text[a:b] for a, b in found])

for operation, args in [(encode, ([(0,3),(3,4),(4,6)], [(0,2)])),
                        (decode, ([(0,2),(2,4)], "OI"))]:
    try:
        operation(*args)
    except ValueError as error:
        print(error)
    else:
        raise AssertionError("Bad input accepted")
```
```output
OOBIO ['Tea Garden']
BOO ['茶园']
BOBO ['松厅', '茶园']
unaligned
invalid tag
```
实验假设词元在原文中按顺序排列、互不重叠且非空，参考跨度也已经排好序。第一次失败用了[模块 2](module_02_ZH.html#paths)的最长匹配结果，没有任何标签序列能还原位置 2 这个终点。第二次失败的分词没有问题，但标签序列非法。两种错误要在不同阶段修正。
:::

## 处理标注分歧 {#agreement}

假设一位标注员只选 `Tea Garden`，另一位还选了后面的 `entrance`。二人都能给出合法标签。应先按登记名称规则商定边界，再把结果作为参考。如果任务还需要包含地名在内的较长目的地短语，就增加一个独立的标注层。单层 BIO 序列无法同时表达这两个重叠跨度。

## 练习 {#exercises}

:::: exercise 数一数标签 {#ex-4-1} ★
表中的英文问句需要几个开始、延续和外部标签？
::: solution
地名从第三个词元开始，延续到第四个。包括问号在内，其余三个词元都在地名外。计数为 $(1,1,3)$。
```check
same(["OOBIO".count(t) for t in "BIO"],[1,1,3])
```
:::
::::

:::: exercise 解码相邻的开始标签 {#ex-4-2} ★★
假设标牌把 `茶园松厅` 列成两个词元，各占两个字，标签为 `BB`。能还原哪些原文跨度？
::: solution
第二个开始标签结束前一个地名并开启下一个。返回 $[0,2)$ 和 $[2,4)$，两个跨度相接，互不重叠。
```check
holds(["茶园松厅"[a:b] for a,b in [(0,2),(2,4)]]==["茶园","松厅"])
```
:::
::::

:::: exercise 枚举双词元标签串 {#ex-4-3} ★★★
一种实体类型下，两个标签有九种组合。其中几种符合严格的 BIO 约定？
::: solution
首个标签为 `O` 时，下一位只能是 `O` 或 `B`。首个标签为 `B` 时，下一位三种都可以。没有其他合法首标签，所以共 $2+3=5$ 种。
```check
same(sum(a!="I" and (b!="I" or a=="B") for a in "BIO" for b in "BIO"),5)
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪一串不能作为合法的单类型标注开头？
- [ ] BB
- [x] OI
- [ ] BI
> 延续标签不能紧跟在外部标签之后。

? 怎样准确还原名字内部的空格？
- [x] 用最外侧的两个偏移量切取原文。
- [ ] 所有词元之间都插入一个空格。
- [ ] 丢掉全部空白。
> 原文保留了哪些地方有空格、哪些地方没有。

? 成功往返一次能说明什么？
- [ ] 标注员选对了名字。
- [ ] 训练好的模型会预测相同标签。
- [x] 这些偏移量可以被表示并还原。
> 即使编码一致，也可能表示一条有误的标注。
```
