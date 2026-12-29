---
title: 读取 CSV 文件，定位出错的记录
part: 1
minutes: 65
needs: 模块 1，以及能正常运行的 Python 3.10 或更高版本解释器
lead: 一个站点的名称中有逗号，另一个站点的名称占了两行。既要正确读出它们，又要在出错时给修复文件的人提供有用的行号。
goals:
  - 根据路径打开 UTF-8 文本，说明文件何时关闭
  - 预测 CSV 读取器返回的字段和已读取的物理行数
  - 区分表头、CSV 语法、字段和文件读写错误
---

## 先看有几个字段，再算分钟数 {#records}

[模块 1](module_01_ZH.html)假设每条观测记录都已经是字符串列表。社团发来的 `examples/night.csv` 采用 CSV（逗号分隔值）格式。第一条记录叫作表头，给出各列的名称。

```text
id,station,minutes
b,西湖,25
a,"Ridge, West",30
c,西湖,20
```

仔细看文件的第三个物理行。这里有三个逗号，却只有**三个字段**。调用 `split(",")` 会得到四段文本，还会把引号留在里面。按照这里使用的 CSV 规则，第一个逗号之后是站点字段，引号里的逗号属于站点名称，最后一个逗号之后是时长。读取器返回 `["a", "Ridge, West", "30"]`。

用引号括起字段，还能在字段内保留换行。在这样的字段中，连续两个双引号代表一个双引号字符。例如，`x,"Hill ""A""",7` 中的站点名是 `Hill "A"`。若解析前就删掉引号，这些信息就会丢失。先由 [CSV 读取器](https://docs.python.org/3/library/csv.html#csv.reader)判断字段边界，再交给单条记录的解析函数去掉各字段两端的空白。

## 从路径到打开的文件 {#open}

[`Path`](https://docs.python.org/3/library/pathlib.html#pathlib.Path.open) 描述一个位置。表达式 `Path(folder) / "night.csv"` 按当前平台的路径规则连接目录和文件名，并不会创建文件。打开文件时，相对路径以进程的当前工作目录为起点。如果文件明明存在，程序却找不到，可以先检查 `Path.cwd()`。

示例用 `TemporaryDirectory()` 创建临时目录。先把已知文本编码成 UTF-8 字节再写入文件，这样每次测试的初始内容都能精确确定。下次写入会覆盖上一次的**测试文件**。请只在临时目录里这样操作。退出外层 `with` 语句块时，临时目录和里面的文件都会被清理。

在读取函数内，`path.open(encoding="utf-8", newline="")` 以只读方式打开文本文件。编码参数告诉 Python 怎样把字节解码成包括“西湖”在内的文字。换行参数让 CSV 解析器拿到原来的行尾符号，按 CSV 自己的规则处理。引号内的换行就可能属于字段内容。这里的文件对象充当**上下文管理器**。在语句块内，可以用 `as` 后面的名字访问打开的文件。离开内层 `with` 语句块时文件会关闭，因异常而退出时也一样。

## 检查表头后再跳过空行 {#header}

第一次调用 `next(rows, None)` 会请求一条**逻辑记录**。如果连一条都没有，就返回提供的默认值 `None`。把结果直接与 `["id", "station", "minutes"]` 比较。顺序、大小写和空格都很重要。如果带引号的列名解析后仍是同一个字符串，就可以接受。由于比较的是解析后的字段，`id, station,minutes` 会失败，因为第二个列名前面多了一个空格。

| 文件内容 | 第一次读取的结果 | 处理结果 |
| --- | --- | --- |
| 零字节 | `None` | 缺少表头 |
| 表头前有一个空行 | `[]` | 第一条记录不对 |
| 表头后文件立即结束 | 三个预期的列名 | 文件有效，没有观测记录 |
| 表头后是一个空行 | 三个预期的列名 | 跳过空记录 |
| 表头后是 `,,` | 三个预期的列名 | 三个空字符串会进入字段检查 |

条件 `if not fields` 会跳过没有元素的列表。列表 `["", "", ""]` 中的每个字符串虽然都是空的，列表本身却有三个元素。只含空格的一行也会产生一个字段。若把这两种记录也跳过，就会悄悄丢掉格式有误的数据。**被引号括起来的字段内部**如果有空行，这些空行也属于字段内容。

## 跟踪跨行记录 {#lines}

[读取器的行数计数器](https://docs.python.org/3/library/csv.html#csv.csvreader.line_num)统计从输入源读过的行数。读取文本文件时，每成功读出一条记录，`rows.line_num` 就是这条记录最后一个物理行的行号。表头和跳过的空行都算在内。只在每次接受一条观测记录后加一的计数器，无法提供这个位置。

这个诊断版本用列表保存一系列二元组，每个二元组包含行号和原始字段。看 `list[tuple[int, list[str]]]` 这个类型，最外层的列表依次存放记录。元组中的第一个位置放行号，第二个位置放字符串列表。这个辅助函数只检查文件结构，有意把不合格的字段值也显示出来，便于你判断 `parse_row` 会怎样处理。

::: compute 读取三组文件内容，再诊断三次失败
```python
import csv
from pathlib import Path
from tempfile import TemporaryDirectory


class LogError(ValueError):
    """A problem with a log's format or contents."""


def inspect_log(path: Path) -> list[tuple[int, list[str]]]:
    records = []
    with path.open(encoding="utf-8", newline="") as source:
        rows = csv.reader(source, strict=True)
        try:
            if next(rows, None) != ["id", "station", "minutes"]:
                raise LogError("expected the header id,station,minutes")
            for fields in rows:
                if not fields:
                    continue
                records.append((rows.line_num, fields))
        except (csv.Error, LogError) as error:
            raise LogError(f"line {rows.line_num}: {error}") from error
    return records


header = "id,station,minutes\n"
night = header + 'b,西湖,25\na,"Ridge, West",30\nc,西湖,20\n'
extra = header + '\na,"Ridge,\nWest",30\n,,\n'

with TemporaryDirectory() as folder:
    path = Path(folder) / "night.csv"
    for sample in [night, extra, header]:
        path.write_bytes(sample.encode("utf-8"))
        print(inspect_log(path))

    for sample in ["", "id, station,minutes\n", header + 'a,"Hill,25\n']:
        path.write_bytes(sample.encode("utf-8"))
        try:
            inspect_log(path)
        except LogError as error:
            location = str(error).split(":", 1)[0]
            print(location, type(error.__cause__).__name__)
        else:
            raise AssertionError("expected rejection")
```
```output
[(2, ['b', '西湖', '25']), (3, ['a', 'Ridge, West', '30']), (4, ['c', '西湖', '20'])]
[(4, ['a', 'Ridge,\nWest', '30']), (5, ['', '', ''])]
[]
line 0 LogError
line 1 LogError
line 2 Error
```
前三次读取分别展示社团的文件、含跨行名称和空字段的文件，以及只有表头的文件。后三次失败时，程序显示已读行数和原异常的类型。最后一行中的 `Error` 是 `csv.Error` 的简短类名。库给出的错误消息措辞可能会变，脚本只打印这两项稳定的信息。
:::

还原第二次读取的过程。第 1 行是表头，第 2 行为空。第 3 行打开的引号到第 4 行才闭合，因此第一个返回的元组以 `4` 开头。站点名称中显示的 `\n` 代表一个真正的换行符。第 5 行提供三个空字段。若把它们交给单条记录的解析函数，就会在检查编号和站点是否为空时失败。

## 五个物理行能读出几条记录？ {#csv-lines}

下图的初始内容是上面的第二个样例。沿着左侧各行的连线，就能看出读取器把哪些行一起读入。统计 `csv.reader` 给出的记录数时，表头和每个 `[]` 都要算进去。统计二元组数时，只算 `inspect_log` 保留的记录。横线表示函数抛出了异常，没有返回列表。

::: widget name=csv-lines
把空行移到引号里面，哪个计数会变？先做预测，再将表头后的空行数调到零，选择**中间留一个空行**。接着试试**缺少右引号**，最后一个物理行还能单独构成一条记录吗？
:::

移动空行后，文件仍有五个物理行，返回的列表中仍有两个二元组。由于站点名称里现在有两个连续的换行符，读取器给出的记录从四条变成了三条。如果缺少右引号，读取器读入最后一行时还在寻找站点字段的结尾。

## 判断哪一层能解释错误 {#errors}

启用 `strict=True` 后，读取器发现 CSV 语法错误时会抛出 `csv.Error`。示例中有一个左引号，直到文件结束都没有对应的右引号。即使开启严格解析，读取器仍然允许不同记录的列数不同，也不了解站点和时长的业务规则。在解析单条记录的函数运行之前，读取器还会检查 [CSV 字段长度限制](https://docs.python.org/3/library/csv.html#csv.field_size_limit)。即使数值本身合规，前导零太多也可能超过限制。

`examples/bad.csv` 的最后一条记录把时长写成了 `2O`。它符合 CSV 语法，所以诊断函数仍会返回第 4 行的记录。只有 `parse_row` 中的时长检查才能解释这个错误。在完整读取器中，应该在同一个 `try` 语句块中跳过空行之后调用这个函数。

异常处理代码捕获 CSV 错误或 `LogError`，再抛出一个带行号的新异常。写成 `raise ... from error` 后，就可以通过 `__cause__` 找回原异常。这样既能看到位置，也能知道出了什么问题。文件为空时，计数为零，因为还没读到任何一行。文件格式有误时，计数只能告诉你读取器读到了哪里，问题可能早在前面就出现了。

文件不存在时可能抛出 `FileNotFoundError`，它属于 `OSError`。无效的 UTF-8 字节可能导致 `UnicodeDecodeError`，它属于 `UnicodeError`。辅助函数让这两类异常继续传给调用者。路径错误需要查看路径，解码器也可能提前读入后面的字节。贸然给这两类错误附上 CSV 行号，可能误导修复文件的人。

[模块 3](module_03_ZH.html)将逐条处理读到的观测记录，并检查不同记录的编号是否重复。这里的诊断函数把全部结果都保存在内存中，以便关闭文件后继续查看。

## 练习 {#exercises}

:::: exercise 数一数读取器返回的字段 {#ex-2-1} ★
在正确的表头后面，比较一个空行、单独占一行的 `""` 和一行 `,,`。它们分别产生几个字段？循环会跳过哪一种？
::: solution
依次是零个、一个、三个字段。只有第一种得到空列表。第二种得到一个空字符串，字段数不合格。第三种字段数正确，但编号和站点名称为空。
```check
import csv
parsed = list(csv.reader(["\n", '""\n', ",,\n"], strict=True))
holds(parsed == [[], [""], ["", "", ""]])
holds([v for v in parsed if v] == [[""], ["", "", ""]])
```
:::
::::

:::: exercise 定位第二条观测记录 {#ex-2-2} ★★
第 1 行是表头，下一条记录是 `a,Peak,7`，随后是一个空行。最后一条记录以 `b,"East` 开头，在下一行以 `Bank",2O` 结束。报告时长错误时应标明哪一行？这条记录从哪一行开始？
::: solution
第一条观测记录在第 2 行结束。空行算第 3 行。第二条观测记录从第 4 行开始，到第 5 行才结束，因此错误应标明第 5 行。站点名称在引号里跨行完全合法，分钟数字段里的字母 O 却不合法。
```check
import csv
parts = ["id,station,minutes\n", "a,Peak,7\n", "\n", 'b,"East\n', 'Bank",2O\n']
reader = csv.reader(parts, strict=True)
hits = [(reader.line_num, row) for row in reader if row]
holds(hits[-1] == (5, ["b", "East\nBank", "2O"]))
holds(not hits[-1][1][-1].isdecimal())
```
:::
::::

:::: exercise 调整处理顺序 {#ex-2-3} ★★★
一位同伴把每个物理行两端的空白去掉再交给读取器，又在检查表头前先跳过所有空记录。举出两种会因此改变结果的输入，并给出正确的处理顺序。
::: solution
文件以空行开头时，先跳过空行会让本应不合格的表头通过检查。带引号的字段跨行时，去掉两端空白会删掉换行，还可能把两个单词连起来。应把文件直接交给读取器，精确检查第一条记录，再跳过后续的空列表，最后清理剩余记录中的各个字段。
```check
import csv
lines = ["\n", "id,station,minutes\n", 'x,"North\n', 'Hill",8\n']
actual = list(csv.reader(lines, strict=True))
changed = [row for row in csv.reader([v.strip() for v in lines], strict=True) if row]
holds(actual[0] == [] and changed[0] == ["id", "station", "minutes"])
holds(actual[-1][1] == "North\nHill" and changed[-1][1] == "NorthHill")
```
:::
::::

## 自测 {#quiz}

```quiz
? 打开文本文件时为什么设置 `newline=""`？
- [ ] 为了跳过每一个空行
- [ ] 为了强制每个物理行只放一条记录
- [x] 为了让 CSV 读取器处理行尾符号
> 被引号括起的字段内部也可能有换行。

? 哪一种输入能通过表头检查，又不产生任何观测记录？
- [x] 只包含正确表头的文件
- [ ] 零字节文件
- [ ] 表头前有一个空行的文件
> 第一条记录必须是表头，之后可以没有数据记录。

? 某条记录有四个普通字段，引号使用正确。哪一步会拒绝它？
- [ ] UTF-8 解码
- [x] 单条记录解析函数中的字段数检查
- [ ] 仅靠严格的 CSV 语法检查
> CSV 语法允许字段数变化。观测记录的格式要求恰好有三个字段。
```
