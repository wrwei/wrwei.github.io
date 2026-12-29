---
title: 迭代器、生成器与最后一条记录
part: 2
minutes: 60
needs: 解析单条观测记录，用上下文管理器读取 CSV 文件
lead: 前两条观测记录都通过了检查，最后一条却有误。这时应该停止生成报告。跟着读取一条记录的请求，看看 Skylog 到底要到什么时候才能确认整个文件合格。
goals:
  - 判断生成器何时运行、暂停和结束
  - 在迭代过程中捕获错误，并在预览后及时关闭文件
  - 检测重复编号，解释这项检查需要占用多少内存
---

## 谁在请求下一条记录？ {#pull}

社团想先预览 `examples/night.csv` 中的第一条观测记录，再处理整晚的数据。按文件顺序，三条记录的编号依次是 `b`、`a` 和 `c`。如果预览时用掉了第一条记录，随后又把同一个读取器交给汇总函数，报告就会悄悄少算 25 分钟。得到的 50 分钟看上去仍然合情合理。

**可迭代对象**可以通过 `iter` 提供一个迭代器。**迭代器**记录着当前读到的位置。每次调用 `next`，就请求一项并向前推进。到达末尾后再请求，就会引发 `StopIteration`。`for` 循环先取得一次迭代器，然后反复向它请求下一项，直到迭代器发出结束信号。其他异常通常会继续向调用方传播。

每次遍历列表都可以取得一个从头开始的新迭代器。对于迭代器 `it`，则有 `iter(it) is it`。给它另取一个名字，两个名字指向的仍是同一个读取位置。两个调用方轮流取值，消耗的是同一串数据。

::: example 先预览再汇总
设 `it = iter(["b", "a", "c"])`。预览调用 `next(it)`，得到 `"b"`。汇总时调用 `list(it)`，得到 `["a", "c"]`。再次调用 `list(it)`，结果为 `[]`。要保留全部三项，可以另开一个读取器做汇总，也可以把预览过的那项一起交给汇总函数。两次打开文件的做法假定期间文件内容没有变化。
```check
preview_cursor = iter(["b", "a", "c"])
holds(next(preview_cursor) == "b")
holds(list(preview_cursor) == ["a", "c"])
holds(list(preview_cursor) == [])
```
:::

::: widget name=stream-preview
先预览两条记录。能否让每条数据记录只读一次，又让报告包含全部 75 分钟？算一算，在开始汇总前需要保留几条记录。
:::

## 用 yield 暂停函数 {#yield}

普通函数的函数体中出现 `yield`，它就成了**生成器函数**。调用它会创建一个生成器迭代器。Python 立即计算调用时传入的实参，但直到第一次请求取值才开始执行函数体。执行到 `yield label` 时，调用方收到这个值，函数则保留局部变量和循环进度。下一次请求会让函数从这条语句之后继续执行。函数体执行完毕，迭代也就结束了。

在普通遍历中，`yield from` 依次交出另一个可迭代对象的各项。下面社团提交两批数据，第二批末尾的编号与之前的重复。请先预测，输出 `created` 之前，第一批数据是否已经经过检查？详见 [Python 语言参考中的 yield 表达式](https://docs.python.org/3.10/reference/expressions.html#yield-expressions)。

::: compute 跟踪两批数据共用一次查重的过程
```python
def audited(labels):
    seen = set()
    for label in labels:
        print("checking", label)
        if label in seen:
            raise ValueError(f"duplicate {label}")
        seen.add(label)
        yield label

def batches():
    yield from ["b", "a"]
    yield from ["c", "b"]

stream = audited(batches())
print("created", iter(stream) is stream)
print("first", next(stream))
try:
    for label in stream:
        print("accepted", label)
except ValueError as error:
    print("rejected", error)
print("remaining", list(stream))
```
```output
created True
checking b
first b
checking a
accepted a
checking c
accepted c
checking b
rejected duplicate b
remaining []
```

预览时，打印语句要先算出实参的值，才能输出整行。这就解释了为什么 `checking b` 出现在 `first b` 之前。后面的循环从第二个编号接着读。最后一个 `b` 还没来得及交给调用方，就触发了异常。异常传出生成器后，再来取值就会发现这个生成器已经耗尽。
:::

函数的组合次序很重要。把两批数据合起来调用一次 `audited`，两批数据就共用一个集合。如果两批分别调用，便会漏掉这次重复。项目要求每个输入文件内部的编号唯一。如果改成一次导入多个文件，要先决定编号是在各文件内唯一，还是在整个导入范围内唯一，再决定在哪里创建集合。

## 暂停时文件可以保持打开 {#lifetime}

在 `skylog/reader.py` 中，`with` 代码块包住了循环和交出记录的语句。生成器在块内暂停时，文件仍然打开，CSV 读取器下次才能从正确的位置继续。如果在文件上下文中直接返回一个 CSV 读取器，调用方还没开始读，作为数据源的文件就已经关闭了。

| 事件 | 调用方知道了什么 | 本例中的文件状态 |
|---|---|---|
| 创建生成器 | 实参已经求值 | 尚未打开 |
| 收到一项 | 表头和已交出的这部分记录通过了检查 | 暂停期间仍打开 |
| 在最后一项之后再次请求 | 正常耗尽，确认整个输入通过检查 | 已关闭 |
| 校验异常传出 | 之前的记录可能已被调用方使用 | 离开代码块时关闭 |
| 提前退出循环，仍保留生成器引用 | 未读部分还没有经过检查 | 可能仍打开 |

`break` 退出的是调用方的循环，不能保证关掉暂停中的生成器。做预览时，[contextlib.closing](https://docs.python.org/3.10/library/contextlib.html#contextlib.closing) 会在退出上下文时调用对象的 `close()` 方法。这样生成器就能退出文件上下文，不必继续请求记录。这种写法要求对象提供关闭方法，本例中的生成器满足这个条件。

## 在实际读取时捕获错误 {#validation}

下面的独立脚本把项目里的 `parse_row` 和 `observations` 合在了一起。第一份输入与示例中的整晚记录相同。第二份与 `examples/bad.csv` 相同，其中 `2O` 的最后一位是大写字母。第三份额外添加了一条记录，编号去掉首尾空白后是 `b`。先读代码末尾的调用部分。假如文件一直不存在，哪一步才会报错？

::: compute 预览一条记录，再分别处理三个版本的文件
```python
import csv
from collections.abc import Iterator
from contextlib import closing
from dataclasses import dataclass
from pathlib import Path
from tempfile import TemporaryDirectory


class LogError(ValueError):
    """A problem with a log's format or contents."""


@dataclass(frozen=True)
class Observation:
    identifier: str
    station: str
    minutes: int


def parse_row(fields: list[str]) -> Observation:
    if len(fields) != 3:
        raise LogError("expected three fields")
    identifier, station, raw = (field.strip() for field in fields)
    if not identifier or not station:
        raise LogError("id and station must be non-empty")
    if not (raw.isascii() and raw.isdecimal()):
        raise LogError("minutes must use digits 0 to 9")

    # Bound the size of the conversion, including on Python versions with no digit limit.
    digits = raw.lstrip("0") or "0"
    if len(digits) > 4 or not 1 <= int(digits) <= 1440:
        raise LogError("minutes must be between 1 and 1440")
    return Observation(identifier, station, int(digits))


def observations(path: Path) -> Iterator[Observation]:
    with path.open(encoding="utf-8", newline="") as source:
        rows = csv.reader(source, strict=True)
        try:
            if next(rows, None) != ["id", "station", "minutes"]:
                raise LogError("expected the header id,station,minutes")
            seen = set()
            for fields in rows:
                if not fields:  # A blank line. A record such as ,, has three empty fields.
                    continue
                item = parse_row(fields)
                if item.identifier in seen:
                    raise LogError(f"duplicate id {item.identifier!r}")
                seen.add(item.identifier)
                yield item
        except (csv.Error, LogError) as error:
            raise LogError(f"line {rows.line_num}: {error}") from error


night = "id,station,minutes\nb,西湖,25\na,\"Ridge, West\",30\nc,西湖,20\n"
bad = "id,station,minutes\nb,西湖,25\na,\"Ridge, West\",30\nc,西湖,2O\n"
duplicate = night + " b ,Hill,4\n"

with TemporaryDirectory() as folder:
    path = Path(folder) / "night.csv"
    pending = observations(path)
    assert not path.exists()
    path.write_bytes(night.encode("utf-8"))
    with closing(pending) as preview:
        print("preview", next(preview).identifier)
    print("after close", next(pending, None))

    for text in [night, bad, duplicate]:
        path.write_bytes(text.encode("utf-8"))
        accepted = []
        try:
            for item in observations(path):
                accepted.append(item.identifier)
        except LogError as error:
            print(accepted, "failed", error)
        else:
            print(accepted, "complete")
```
```output
preview b
after close None
['b', 'a', 'c'] complete
['b', 'a'] failed line 4: minutes must use digits 0 to 9
['b', 'a', 'c'] failed line 5: duplicate id 'b'
```

创建 `pending` 时，文件还不存在，调用却能成功。第一次调用 `next` 才会打开文件。假如这时文件仍不存在，这次请求就会引发 `FileNotFoundError`。预览取出一项后退出，关闭这个读取器。接下来每次完整处理都新建一个生成器。

诊断用的列表 `accepted` 记录哪些值已经交给调用方，让我们能看清出错的时机。处理第二份输入时，循环已经收到了前两项，随后第 4 行才报错。处理第三份输入时，原文件中的三项已经全部交出，随后才在第 5 行发现重复。当 `try` 代码块正常执行完毕时，Python 会执行相应的 `else` 代码块。这里的循环不会提前退出，所以正常完成意味着文件已经读完。
:::

要把消费数据的过程放进异常处理范围。只围住创建生成器的那次调用，会漏掉推迟到取值时才发生的错误。读取器把 CSV 格式错误和校验错误包装成 `LogError`，并附上 `rows.line_num`，即 CSV 读取器已经读过的物理行数。带引号的记录可能跨越多行。项目让文件访问错误和解码错误分别向外传播。文本解码器可能预读后面的数据，所以编码错误有时会在请求出错行之前就出现。

## 内存中还留着什么？ {#space}

每次即将交出一条有效记录时，`seen` 包含从开头到当前记录的全部编号。最初集合为空。遇到重复编号就会在交出记录前引发异常。遇到新编号则先把它加入集合，再暂停。这两种处理保证了每次成功交出记录时，集合都符合上述描述。比较采用去掉首尾空白后的编号，并区分大小写。

如果接受了 $n$ 条编号各异的记录，在交出最后一条记录后暂停时，集合中有 $n$ 项。若编号长度有界，集合占用的空间为 $O(n)$。若长度不定，还要计入保留下来的字符数。另外还要考虑当前记录、输入缓冲区和调用方保存的数据。实验中用于诊断的列表也会随记录数增长。单遍汇总可以省去这个列表，读取器仍要记住已经出现的编号。只检查最近几条记录会改变文件的验收规则。

模块 4 将让调用方边读边累计。在正常耗尽之前，先把这些累计值保存在函数内部。只要后面还有一条出错，社团就不应该收到一份不完整的报告。

## 练习 {#exercises}

:::: exercise 两个名字，一个位置 {#ex-3-1} ★
先执行 `it = iter(["b", "a", "c"])` 和 `alias = it`。依次计算 `next(alias)`、`list(it)` 和 `next(alias, None)` 的结果。
::: solution
第一次调用返回 `"b"`。第二次收集到 `["a", "c"]`，并耗尽两个名字共用的迭代器。最后一次返回给定的默认值 `None`。默认值只处理迭代器耗尽的情况。
```check
cursor = iter(["b", "a", "c"])
alias = cursor
holds(next(alias) == "b" and list(cursor) == ["a", "c"] and next(alias, None) is None)
```
:::
::::

:::: exercise 定位后面才出现的重复编号 {#ex-3-2} ★★
第 1 行是表头。编号为 `r` 的有效记录占第 2 行和第 3 行，因为带引号的观测站名中含有换行符。第 4 行为空行，第 5 行是 ` r ,Hill,7`。读取器交出了几条记录？应该报告什么错误？
::: solution
只有第一条记录交给了调用方。空行也计入物理行数，但不会产生观测记录。去掉第二个编号首尾的空白后，重复就暴露了。错误消息为 `line 5: duplicate id 'r'`。
```check
import csv
records = csv.reader(["id,station,minutes\n", 'r,"North\n', 'Hill",3\n', "\n", " r ,Hill,7\n"], strict=True)
next(records)
pairs = [(records.line_num, row[0].strip()) for row in records if row]
holds(pairs == [(3, "r"), (5, "r")])
```
:::
::::

:::: exercise 一次预览，只读一遍 {#ex-3-3} ★★★
文件不能重新打开。有记录时要先预览第一条，汇总时这条也要算且只算一次。如何处理表头后没有记录、用户取消预览和最后一条记录有误这三种情况？
::: solution
在会自动关闭生成器的上下文中，先执行 `first = next(stream, None)`。有效观测记录不可能是 `None`，因此可以用这个特殊值识别空数据，此时汇总一个空的可迭代对象即可。否则先显示第一条。用户取消时退出上下文，不发布报告。若继续，就把 `itertools.chain((first,), stream)` 传给汇总函数。这会把保留的第一条放在未读部分之前。原生成器仍记得第一个编号。只有汇总函数成功返回后才发布报告。
```check
import itertools
for original in [[], ["b"], ["b", "a", "c"]]:
    stream = iter(original)
    first = next(stream, None)
    complete = () if first is None else itertools.chain((first,), stream)
    holds(list(complete) == original)
```
:::
::::

## 自测题 {#quiz}

```quiz
? 本例的读取器何时尝试打开文件？
- [ ] 定义生成器函数时
- [x] 请求第一项时
- [ ] 第一项到达调用方之后
> 打开文件的操作写在生成器函数体内，位于第一次交出记录之前。

? 预览收到一条记录后关闭了生成器。此时能确认什么？
- [x] 表头和第一条交出的记录通过了校验
- [ ] 剩余编号全都唯一
- [ ] 文件里恰好只有一条记录
> 关闭生成器可以释放资源，但不会检查其余记录。

? 一个文件里有一百万个不同的编号，却只有两个观测站。哪种数据结构需要为每条记录保留一项？
- [ ] 表头的三个字段名
- [ ] 两个观测站的累计值
- [x] 读取器保存编号的集合
> 要发现文件中任意位置的重复编号，读取器就必须记住最早出现的那些编号。
```
