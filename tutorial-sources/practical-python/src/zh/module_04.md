---
title: 单遍汇总，按站名排序
part: 2
minutes: 60
needs: 模块 3 中通过校验的观测记录和只能遍历一遍的迭代器
lead: 三条记录来自两个观测站。一份看似合理的报告算对了总时长，却把两个站的分钟数对调了。怎样让汇总结果不受输入次序的影响？除了核对总数，还要逐站检查。
goals:
  - 根据所需的结果选择列表推导式、字典推导式或生成器表达式
  - 只遍历一次输入，同时累计观测次数和分钟数
  - 测试排序、缺失的键以及严格配对所能发现的问题
---

## 统计的是什么？ {#group}

社团想知道每个观测站的两个数字。这个站一共观测了几次？这些观测总共用了多长时间？在 `examples/night.csv` 中，有两条编号不同的记录都来自 `西湖`，两次观测都要计入。`Ridge, West` 里的逗号是站名的一部分。CSV 读取器已经处理了引号。

| 编号 | 观测站 | 分钟数 | 该站累计次数 | 该站累计分钟数 |
|---|---|---:|---:|---:|
| b | 西湖 | 25 | 1 | 25 |
| a | Ridge, West | 30 | 1 | 30 |
| c | 西湖 | 20 | 2 | 45 |

选择站名作为**分组键**。编号区分的是单条记录。如果用编号分组，就会得到三行结果。按站名分组则得到两行。项目中的解析函数会去掉首尾空白，保留其余拼写，包括字母的大小写。如果在这里另用一套规则改写站名，某些组就会在不知不觉中被合并或拆开。

::: example 手工核对报告
按报告中的顺序，`Ridge, West` 观测了 1 次，用时 30 分钟；`西湖` 观测了 2 次，共用时 45 分钟。各自求和得到 3 次观测、75 分钟。如果有人把两站的总时长对调，两项合计仍能通过检查。因此，至少还要核对一项与具体站名对应的数值。
```check
same(1+2, 3)
same(25+20, 45)
same(30+45, 75)
```
:::

## 要保留多少数据？ {#comprehensions}

**推导式**描述了怎样从一个可迭代对象得到结果。阅读时可以先找循环，再看有没有筛选条件，最后看每次用什么表达式产生结果。

- `[item.minutes for item in night if item.station == "西湖"]` 构造一个含有 25 和 20 的列表。需要按下标取值或多次查看各项时，可以选列表。
- `sum(item.minutes for item in night if item.station == "西湖")` 逐个交出数值供求和使用。生成器表达式省去了中间列表。创建表达式时会先求出最左侧循环所用的可迭代对象，各项则按需处理。
- `{item.station: item.minutes for item in night}` 只为每个键保留一个值。同一个键再次出现时，新值会覆盖旧值。本例中，`西湖` 对应的值最终是 20。

如果只关心一个已知的站，筛选后求和很方便。要是每个站都这样算，就得反复读数据。如果 `night` 是生成器，第一次完整遍历就会耗尽它。如果有一个包含 $n$ 条记录的列表和 $k$ 个站，反复扫描需要 $O(nk)$ 次比较。可以给每个站留一个条目，每读到一条记录就更新相应的条目。详见 [Python 语言参考中的推导式语法](https://docs.python.org/3.10/reference/expressions.html#displays-for-lists-sets-and-dictionaries)。

## 在同一个循环里累计两个量 {#counter}

对普通字典 `d`，如果用方括号查找不存在的键，就会引发 `KeyError`。方法 `d.get(name, 0)` 可以提供默认值，且不会把缺失的键插入字典。要保存累计结果，还得把新值写回去。对于名为 `totals` 的字典，可以写成 `totals[name] = totals.get(name, 0) + amount`。

[Counter](https://docs.python.org/3.10/library/collections.html#collections.Counter) 是专门用于计数的字典子类。遇到新站名时，`counts[name]` 读到的是零。执行 `counts[name] += 1` 就会把加一后的结果存回去。第二个计数器用 `minutes[name] += item.minutes` 累计分钟数。如果改用 `counts.get(name)` 读取不存在的键，得到的仍是字典的默认值 `None`。返回零是方括号查找的行为。

无论读完开头的多少条记录，两个计数器的键都相同。对每个键，第一个计数器存放已读部分中该站的观测次数，第二个存放这些观测的总分钟数。这就是**循环不变式**。开始时两个计数器都为空，符合描述。每多读一条记录，两个计数器中都只更新同一个站的条目，因此描述仍然成立。正常耗尽输入后，分别对两个计数器的值求和，就得到整晚的两项合计。

## 明确决定输出顺序 {#order}

字典保留[插入顺序](https://docs.python.org/3.10/library/stdtypes.html#mapping-types-dict)。如果各站第一次出现的次序改变，遍历键时的顺序也可能改变。Skylog 采用 `sorted(counts)`，得到一个按站名升序排列的新列表。Python 按 Unicode 码点逐个比较字符串。本例中 `R` 排在 `西` 之前。这个约定不受输入次序影响，也不保证与当地词典的排序方式一致。

`skylog/report.py` 中的列表推导式按排好序的站名逐一创建新字典。次数和分钟数都用同一个站名查找。计算合计时，两次调用 `values()` 分别取出两个计数器的值求和，不需要让两边的元素按位置一一对应。

::: compute 用全部六种次序测试项目中的汇总函数
```python
from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass
from itertools import permutations


@dataclass(frozen=True)
class Observation:
    identifier: str
    station: str
    minutes: int


def summarise(items: Iterable[Observation]) -> dict:
    counts = Counter()
    minutes = Counter()
    for item in items:
        counts[item.station] += 1
        minutes[item.station] += item.minutes

    return {
        "observations": sum(counts.values()),
        "minutes": sum(minutes.values()),
        "stations": [
            {"station": name, "observations": counts[name], "minutes": minutes[name]}
            for name in sorted(counts)
        ],
    }


night = [
    Observation("b", "西湖", 25),
    Observation("a", "Ridge, West", 30),
    Observation("c", "西湖", 20),
]
expected = {
  "observations": 3,
  "minutes": 75,
  "stations": [
    {
      "station": "Ridge, West",
      "observations": 1,
      "minutes": 30
    },
    {
      "station": "西湖",
      "observations": 2,
      "minutes": 45
    }
  ]
}

checked = 0
for order in permutations(night):
    stream = iter(order)
    result = summarise(stream)
    assert result == expected
    assert next(stream, None) is None
    checked += 1

print("orders", checked)
print("totals", result["observations"], result["minutes"])
for row in result["stations"]:
    print(row["station"], row["observations"], row["minutes"])
print("empty", summarise(iter(())))
```
```output
orders 6
totals 3 75
Ridge, West 1 30
西湖 2 45
empty {'observations': 0, 'minutes': 0, 'stations': []}
```

测试从三条已经解析好的观测记录开始，按照 `examples/expected.json` 单独写出预期报告。共有 $3! = 6$ 种次序，每种都使用一个新迭代器。传入只能读一遍的迭代器，第二次扫描就取不到原始数据了。其中两种次序先遇到英文站名，另外四种先遇到中文站名。字典相等比较逐键检查各字段，列表相等比较还会检查各站所在行的顺序。

只有表头而没有观测记录时，两个计数器都为空。两项总数都是零，列表推导式生成空列表。缺少表头的情况则在更早的读取阶段就被拒绝。
:::

若键长有界，按字典操作的通常性能估算，累计更新的预期时间为 $O(n)$，随后排序站名在最坏情况下需要 $O(k \log k)$ 次比较。两个计数器、排好序的键和返回的各站记录共占 $O(k)$ 个条目的空间。模块 3 的读取器还保留着编号，只计算汇总函数的内存会漏掉这一部分。

## 将站名与相应的总数配对 {#pairing}

设想连续做两件看似合理的事。先把键排成想要的显示顺序，再把这些键与字典中按原来顺序取出的值配对。两边的长度相等。两个站的总时长会发生什么变化？

::: widget name=station-order
按 `b → a → c` 的顺序逐条读入记录。左侧按首次出现的顺序列出各站，沿箭头看每个站的累计分钟数传给了报告中的哪一行。读到第几条时，`zip` 首次把分钟数配给了另一个站？保留全部三条记录，把 `a` 的分钟数调到 45。为什么现在数值都对了，站名却仍然配错了？再试试 `a → b → c`，比较箭头的走向。
:::

::: compute 比较覆盖旧值与配错站名这两种错误
```python
rows = [("西湖", 25), ("Ridge, West", 30), ("西湖", 20)]
last = {station: amount for station, amount in rows}
print("last", last["西湖"])
totals = {}
for station, amount in rows:
    totals[station] = totals.get(station, 0) + amount
print("sum", totals["西湖"])

names = sorted(totals)
wrong = dict(zip(names, totals.values(), strict=True))
print("mispaired", wrong)
print("matched", {name: totals[name] for name in names})

pairs = zip(names, [30], strict=True)
print("first pair", next(pairs))
try:
    next(pairs)
except ValueError:
    print("length mismatch")
```
```output
last 20
sum 45
mispaired {'Ridge, West': 45, '西湖': 30}
matched {'Ridge, West': 30, '西湖': 45}
first pair ('Ridge, West', 30)
length mismatch
```

第一个字典推导式因为覆盖旧值而丢掉了 25 分钟。改用累加就能修复。第二个错误保留了全部 75 分钟，却给只观测了 30 分钟的站记了 45 分钟。站名的顺序变了，值却仍按插入顺序排列。可以根据站名查值，或者取出 `totals.items()` 中完整的键值对一起排序。

默认情况下，`zip` 遇到最短的输入结束就停止。从 Python 3.10 开始，`zip(..., strict=True)` 可以在迭代时报告长度不一致。最后一个例子成功交出了第一对，接下来才发现第二个值缺失。即使两边等长，也无法保证相同位置的数据来自同一个站。参见[内置函数参考](https://docs.python.org/3.10/library/functions.html#zip)。
:::

现在的报告只含普通字典、列表、字符串和整数。模块 5 将把读取器与汇总函数连接起来，把结果转换为 JSON。如果遍历时发生解析异常，汇总函数就不会返回报告。

## 练习 {#exercises}

:::: exercise 增加一条观测记录 {#ex-4-1} ★
在有效文件末尾添加 `d,"Ridge, West",15`。写出两个站各自的次数、分钟数以及两项总数。分钟数相等会改变站名顺序吗？
::: solution
两个站现在各有两条记录。第一个站共 $30+15=45$ 分钟，另一个站共 $25+20=45$ 分钟。合计四次观测、90 分钟。排序依据是站名，所以分钟数相等并无影响。
```check
same(30+15,25+20)
same(30+15+25+20,90)
same(2+2,4)
```
:::
::::

:::: exercise 一个迭代器，遍历两次 {#ex-4-2} ★★
设 `it` 依次交出原来的三条观测记录，只能遍历一次。有人先计算 `sum(1 for item in it)`，再计算 `sum(item.minutes for item in it)`。预测两个结果，并给出不必存下全部记录的改法。
::: solution
结果为 3 和 0。计数耗尽了迭代器，第二次面对的是空输入，求和结果为零。应在同一个循环内更新记录数和分钟数。如果报告要分站列出结果，就为每个站分别累计。
```check
times = iter([25, 30, 20])
same(sum(1 for value in times), 3)
same(sum(times), 0)
```
:::
::::

:::: exercise 设计能查出错误的测试 {#ex-4-3} ★★★
某个有缺陷的报告程序把排好序的站名与未排序的值配对。给出能暴露错误的最小输入。为什么只检查倒序输入或只检查总数都可能漏掉这个错误？
::: solution
先给 `Z` 站记 2 分钟，再给 `A` 站记 7 分钟。排序后的站名分别配上 2 和 7，排在首位的站本应得到 7 分钟，却得到了 2 分钟。反转输入后，插入顺序恰好与显示顺序相同，两种输入的总数也都是 9。应在两种顺序下分别按站名核对明确的预期值。只有一个站时不可能暴露对调问题。
```check
mapping = {"Z": 2, "A": 7}
mispaired = dict(zip(sorted(mapping), mapping.values(), strict=True))
holds(mispaired["A"] == 2 and mapping["A"] == 7)
same(sum(mispaired.values()),sum(mapping.values()))
```
:::
::::

## 自测题 {#quiz}

```quiz
? 对于重复出现的键，哪种操作能得到正确的总时长？
- [ ] 在站名下保存最新一条记录的分钟数
- [ ] 统计不同站名的数量
- [x] 在该站已累计的时长上加上这次的分钟数
> 同一个站可以有多次观测，每次的时长都要计入。

? 完整遍历时，严格配对能检测出什么？
- [x] 长度不相等
- [ ] 某一列的次序被打乱
- [ ] 站名拼写错误
> 它检查两边是否同时结束，无法推断各个元素的含义。

? 为什么要用明确的逐站预期值检查全部六种次序？
- [ ] 说明读取器可以接受所有可能的 CSV 文件
- [x] 在这个例子中同时检测结果是否依赖输入次序，以及具体数值是否正确
- [ ] 证明以后所有的报告都正确
> 排列改变了各站出现的先后顺序。单独给出的预期报告还能查出每次都以相同方式出错的结果。
```
