---
title: 检索应该返回什么？
part: 1
minutes: 35
needs: 分数与 Python 集合
lead: 听众在声音档案库中输入两个词。有一条录音的描述两个词都有，录音里却没有猫头鹰叫声。另一条更合适的录音，描述里两个词都没有。
goals:
  - 区分信息需求、查询和相关性判断
  - 对文档和查询应用同一套文本处理规则
  - 找出一次误检与一次漏检的原因
---

## 先写试听判据 {#need}

电台制作人想找一段**下雨时或雨刚停时能听到猫头鹰叫的录音**，毛毛雨也算。她输入的查询是 `rain owl`。她想播放录音，所以每条结果应指向一段录音。对于两小时的录音带，也可以返回一个时间段。这会改变要评判的单位，也会改变如何界定重复结果。

下面是虚构馆藏的全部六段录音。检索程序只能看到编号与英文描述。最后一列是独立试听小组的判断。凭这些判断可以核查检索规则，评判结果本身不作为检索输入。

| 编号 | 建索引的描述 | 试听判断 |
| --- | --- | --- |
| A | `owl calls after rain` | 相关，阵雨刚停就有叫声，录音里听不到雨声 |
| B | `rain rain rain on roof` | 不相关，只有雨打屋顶声 |
| C | `owl call in rain` | 相关，两种声音都能听到 |
| D | `barn owl field guide` | 不相关，只有解说 |
| E | `rain owl recorder test` | 不相关，是技师念出了这几个词 |
| F | `tawny hoot in drizzle` | 相关，毛毛雨中有灰林鸮叫声 |

## 怎样才算同一个词？ {#tokens}

对于这套受控词汇，先折叠大小写，再取由 a 到 z 字母组成的每个最长连续片段。查询 `Rain, OWL!` 会产生相同的两个词项。暂时将 `call` 与 `calls` 分开。切分、大小写折叠和词形归并都会改变索引保留的区别。[《信息检索导论》](https://www.cambridge.org/highereducation/books/introduction-to-information-retrieval/669D108D20F556C5C30957D63B5AB65C)第 2 章讨论了这些选择。

::: compute 要求命中全部查询词
```python
import re

docs = dict(A="owl calls after rain", B="rain rain rain on roof",
            C="owl call in rain", D="barn owl field guide",
            E="rain owl recorder test", F="tawny hoot in drizzle")

def terms(s):
    return re.findall("[a-z]+", s.casefold())

q = set(terms("Rain, OWL!"))
if not q:
    raise ValueError("Empty query after analysis")
found = {i for i, s in docs.items() if q <= set(terms(s))}
relevant = set("ACF")
print(sorted(found), sorted(found - relevant), sorted(relevant - found))
print(len(found & relevant), len(found), len(relevant))
assert found == set("ACE")
```
```output
['A', 'C', 'E'] ['E'] ['F']
2 3 3
```
第一行依次列出结果、误检和漏检。第二行依次统计命中的相关录音、返回的录音和全部相关录音。**查准率**用第一个数除以第二个数，**查全率**用第一个数除以第三个数，这里都是 $2/3$。集合舍弃了顺序与重复次数。B 重复一个词，在这条规则下没有额外优势。
:::

## 改一处，预测错误 {#diagnose}

改成**任一词**命中即可，就会增加 B 和 D。查准率降到 $2/5$。F 对两个概念都用了不同的词，所以查全率仍是 $2/3$。只给这五条候选录音重新排序，无论如何也无法把 F 排在第一位。模块 5 会再讨论这个限制。

试试查询“雨中鸮鸣”。演示用的分析器会丢弃每个字符。空集是任何集合的子集，所以要在判断包含关系前检出空结果。中文馆藏需要另一种分析器，例如提取相邻且可重叠的双字片段。若想用中文检索英文描述，还得建立两种语言之间的对应关系。

## 练习 {#exercises}

:::: exercise 数词项 {#ex-1-1} ★
B 贡献多少个词次和多少个不同的词？
::: solution
五个词次，三个不同的词。前三个词次在集合中合为一个元素。
```check
same((len("rain rain rain on roof".split()),len(set("rain rain rain on roof".split()))),(5,3))
```
:::
::::

:::: exercise 换一个需求 {#ex-1-2} ★★
制作人现在要找有人念出查询原词的录音。E 应沿用原标签吗？
::: solution
E 对新需求是正例。原判断随原任务保留，按新任务重新评判每段录音。
```check
same("rain owl" in "rain owl recorder test",True)
```
:::
::::

:::: exercise 找回漏检录音 {#ex-1-3} ★★★
要求 `rain` 和 `drizzle` 中至少出现一个，同时 `owl` 和 `hoot` 中至少出现一个。结果有何变化？
::: solution
F 加入 A、C、E。查准率变为 $3/4$，查全率达到一。汽车喇叭声也可能用 hoot 描述，采用这种扩展前还需测试更多查询。
```check
same([i for i,d in zip("ABCDEF",["owl calls after rain","rain rain rain on roof","owl call in rain","barn owl field guide","rain owl recorder test","tawny hoot in drizzle"]) if set(d.split()) & {"rain","drizzle"} and set(d.split()) & {"owl","hoot"}],list("ACEF"))
```
:::
::::

## 自测 {#quiz}

```quiz
? 这里评判什么对象？
- [ ] 一个孤立的词
- [x] 一段录音对某个需求的相关性
- [ ] 分析器的运行时间
> 听众根据任务要求核查整段录音。

? 任意一词命中即可时，仍漏掉哪段相关录音？
- [x] F
- [ ] C
- [ ] A
> 它的描述里两个词都没有。

? 对评判完整且有相关项的集合，高查全率保证什么？
- [ ] 大部分返回项有用。
- [ ] 第一项相关。
- [x] 大部分相关项被返回。
> 分母包含所有相关项。
```
