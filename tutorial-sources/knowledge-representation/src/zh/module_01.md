---
title: 两幅同名的《晨曦》
part: 1
minutes: 40
needs: Python 元组、集合与循环
lead: 策展人想知道《晨曦》出自哪家画室。馆里有两幅作品都叫《晨曦》，其中一幅还由两家画室共同署名。你的目录能保留全部三条署名关系吗？
goals:
  - 选取标识符，定义谓词的参数
  - 区分已记录的事实和带变量的查询
  - 为事实去重时保留证据来源
---

## 给什么分配标识符？ {#objects}

虚构的河门版画馆里，一位志愿者用作品名作为字典的键。录入第二幅《晨曦》后，第一幅就查不到了。选择数据结构之前，先弄清策展人想问什么。导览册中的每一条介绍都对应一件实物。给每件实物一个固定的标识符，作品名则作为不同实物可以共有的属性。

| 藏品编号 | 作品名 | 署名画室 | 资料卡编号 |
| --- | --- | --- | --- |
| `a` | 晨曦 | `reed` 和 `lark` | 1、2 记载芦苇画室，3 记载云雀画室 |
| `b` | 晨曦 | `heron` | 4 |
| `c` | 渡口 | `kite` | 5 |

本课约定同一类型内不同编号代表不同对象。每份快照记录某一时刻的数据，快照内的对象清单固定。这些都属于建模假设。若两个档案库用不同编号指代同一幅版画，应先核对身份再合并记录。即使两个对象都已知，它们之间的署名关系仍有可能未知。

## 目录能表达什么断言？ {#atoms}

**谓词**给属性或关系命名，其参数有固定顺序。约定 `made(x,s)` 表示版画 `x` 上有画室 `s` 的署名。这条关系并未说明印制地点或现任藏家。这个谓词需要两个参数，因此**元数**为二。`photo(x)` 表示馆里有这幅版画的照片，是一元谓词。

把两个位置都填上具体名称，就得到一个**基原子式**，例如 `made(a,reed)`。断言它成立会向知识库添加事实，查询是否已有这条记录则不会改动事实。在 `made(a,s)` 中让 `s` 作变量，就是求哪些代入能匹配，得到 `reed` 和 `lark`。若改问 `made(x,reed)`，答案就变成了版画。

## 分开统计事实和资料卡 {#sources}

::: compute 查找一件藏品并撤回一张资料卡
```python
from collections import defaultdict

title = {'a': 'Dawn', 'b': 'Dawn', 'c': 'Ferry'}
slips = [(1,'a','reed'), (2,'a','reed'), (3,'a','lark'),
         (4,'b','heron'), (5,'c','kite')]

def catalogue(records):
    sources = defaultdict(set)
    for number, x, s in records:
        sources[x,s].add(number)
    return dict(sources)

def credits(facts, item):
    return sorted(s for x,s in facts if x == item)

facts = catalogue(slips)
print(len(slips), len(facts))
for item in sorted(title):
    if title[item] == 'Dawn':
        print(item, credits(facts, item))

after = catalogue(slips[1:])
print(sorted(after['a','reed']))
assert set(facts) == set(after)
assert credits(catalogue(slips[2:]), 'a') == ['lark']
```
```output
5 4
a ['lark', 'reed']
b ['heron']
[2]
```
字典中的一个键是一对有序参数，值是支持这条事实的资料卡编号集合。五张卡对应四条事实。撤回 1 号卡会改变芦苇画室署名的证据，事实仍然保留。撤回两张相关卡才会改变答案。代码用剩余资料卡重建字典，避免把来源集合已空的键误当成事实。
:::

## 怎样准确地回答“没有” {#boundary}

这份快照里有 `made(c,reed)` 吗？没有。那能断定《渡口》上没有芦苇画室的署名吗？这取决于署名记录是否完整。除非另有说明，本课允许存在尚未录入的署名。[模块 2](module_02_ZH.html#worlds)会给出两个可能世界，它们都符合全部记录，却对同一查询给出不同答案。

## 练习 {#exercises}

:::: exercise 反向提问 {#ex-1-1} ★
查询 `made(x,reed)` 时能找到几件不同的藏品、几张资料卡？
::: solution
只有 `a` 匹配，1、2 号卡都支持该事实。藏品数为一，资料卡数为二。
```check
slips = [(1,'a','reed'), (2,'a','reed'), (3,'a','lark'), (4,'b','heron'), (5,'c','kite')]
reed = [(i,x) for i,x,s in slips if s == 'reed']
same([len({x for i,x in reed}),len(reed)],[1,2])
```
:::
::::

:::: exercise 撤回记录时避免误删 {#ex-1-2} ★★
撤回 1、3 号卡后，`a` 还保留哪些署名？总共还剩几条不同的署名事实？
::: solution
2 号卡仍支持 `reed`。云雀画室失去了唯一的证据。再加上另外两件藏品各自不变的事实，共剩三条。
```check
same([len({1,2}-{1,3}),len({3}-{1,3}),sum(bool(g-{1,3}) for g in [{1,2},{3},{4},{5}])],[1,0,3])
```
:::
::::

:::: exercise 设计同名冲突测试 {#ex-1-3} ★★★
报表只保留作品名和画室的配对。给出两种不同的《晨曦》署名分配，使报表完全相同。
::: solution
把云雀画室的署名从 `a` 移到 `b`，其余两家画室的署名不动。三对作品名和画室完全相同，但正在看 `a` 的访客会得到不同答案。查询时应始终保留藏品编号。
```check
holds((lambda old,new: old!=new and {s for _,s in old}=={s for _,s in new})({('a',1),('a',2),('b',3)},{('a',1),('b',2),('b',3)}))
```
:::
::::

## 自测 {#quiz}

```quiz
? 本例中哪一项能唯一标识一件版画？
- [ ] 作品名
- [x] 藏品编号
- [ ] 署名画室数
> 有两件藏品同名，也有两件藏品各有一家署名画室。

? `made` 的元数是多少？
- [x] 2
- [ ] 4
- [ ] 5
> 数的是参数位置，事实数量变化不影响元数。

? 查找结果为空能直接说明什么？
- [ ] 这幅版画没有画室署名。
- [ ] 策展人已核对所有现存资料卡。
- [x] 没有匹配的已存事实。
> 更强的结论需要记录完整的保证或单独的否定断言。
```
