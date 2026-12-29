---
title: 把一行文本转换为观测记录
part: 1
minutes: 60
needs: 计算机科学基础模块 3，Python 3.10 或更高版本
lead: 一名观测者误把零写成了字母 O。先规定什么样的观测记录才算有效，再让程序把不合格的原因明确告诉调用者。
goals:
  - 解包三个字段并保留原始输入
  - 定义数据类，说明它的类型标注能保证什么
  - 检查时长的写法和取值范围，再返回记录
---

## 日志里究竟写了什么？ {#record}

一个天文社团汇总各站点的夜空观测记录。西湖站上报 25 分钟，另一个名叫“Ridge, West”的站点上报 30 分钟。西湖站最后一条记录的时长看起来是 20 分钟，于是有人写下了总时长 75 分钟。仔细看 `["c", "西湖", "2O"]` 的最后一个字段，第二个字符其实是大写字母 O。程序应该擅自猜测观测者的本意吗？

我们的程序 Skylog 会拒绝这条记录。第一个函数每次处理**一条**记录的各个字段。这里先假设读取器已经把字段分好，即使站点名称里有逗号也能正确分隔。[模块 2](module_02_ZH.html)会编写这个读取器。现在只需用列表就能测试全部单条记录的规则，不用打开文件。

如果对循环或函数还不熟悉，可以先学[计算机科学基础模块 3](../cs/module_03_ZH.html)。示例只用标准库，请用 Python 3.10 或更高版本运行。

## 按位置解包，按名称使用 {#unpack}

执行 `identifier, station, raw = fields` 时，Python 从左到右依次取出元素，分配给左侧的各个名字。三个名字恰好需要三个元素。若多出第四个字段，可能是有人忘了给含逗号的字段加引号。只取前三项就会掩盖问题。先检查 `len(fields) != 3`，就能在字段过多或过少时给出同样清晰的提示。

数量正确后，把等号右边换成 `(field.strip() for field in fields)`。这是一个生成器表达式。解包时每取一个值，它就提供一个清理过的字符串。`strip()` 去掉两端的空白，保留内部空格。各个名字得到的是清理后的值，原列表里的字符串仍然保持原样。

编号和站点都不能为空。空字符串在条件判断中视为假。若站点字段里只有三个空格，清理后就变成 `""`。即使编号填写完整，`if not identifier or not station` 也会拒绝这条记录。

| 字段 | 输入 | 去掉两端空白后 | 存储值 |
| --- | --- | --- | --- |
| 编号 | `" b "` | `"b"` | `"b"` |
| 站点 | `" 西湖 "` | `"西湖"` | `"西湖"` |
| 分钟数 | `" 0025 "` | `"0025"` | `25` |

编号是标签。若把 `"007"` 转成整数，就无法再与 `"7"` 区分。我们还要保留大小写。时长是数量，需要用来做算术。例如，`"25" + "5"` 得到 `"255"`，而 `25 + 5` 得到 `30`。

## 类型能保证什么？ {#model}

函数签名 `parse_row(fields: list[str]) -> Observation` 告诉读者，参数应当是字符串列表，调用成功后返回一条观测记录。[类型标注](https://docs.python.org/3/library/typing.html)为人和工具提供信息。调用函数时，Python 不会自动逐一检查列表元素。这里约定输入来自 CSV 读取器，各字段都是字符串。

[数据类](https://docs.python.org/3/library/dataclasses.html)装饰器 `@dataclass(frozen=True)` 根据标注过的字段生成初始化方法、便于阅读的对象表示，以及同类实例之间逐字段比较是否相等的方法。冻结设置能阻止常规的字段重新赋值。这里三个字段的值本身也都不可变。一般来说，若字段里存的是列表，冻结记录并不会连列表一起冻结。

调用者仍然能直接构造 `Observation("x", "Hill", 0)`。最后一个参数确实是整数，却违反了时长规则。让外部文本都经过 `parse_row`，就能在构造记录之前执行规则检查。

## 先检查写法，再转换 {#digits}

我们只接受 `0` 到 `9` 的十进制数字，允许前导零。Python 可以把 `"+1"`、`"1_0"` 和 `"２"` 转成整数，但这三种写法都不符合日志格式。[字符串判断方法](https://docs.python.org/3/library/stdtypes.html#str.isdecimal)在这里各有用处。

| 文本 | `isascii()` | `isdecimal()` | 判定 |
| --- | --- | --- | --- |
| `""` | `True` | `False` | 缺少数字 |
| `"２"` | `False` | `True` | 全角数字 |
| `"2O"` | `True` | `False` | 含字母 |
| `"000"` | `True` | `True` | 数值越界 |
| `"01440"` | `True` | `True` | 接受，计 1440 分钟 |

接下来检查数值。**每次观测**最多持续一天，即 24 × 60 = 1440 分钟。表达式 `raw.lstrip("0") or "0"` 去掉前导零，若整串都是零就保留一个零。处理后仍超过四位的数至少是 10000，肯定越界。范围检查中的 `or` 会短路求值，因此过长的有效数字串根本不会传给 `int`。恰好四位时还要比较数值，因为 1441 也只有四位。这样能限制整数转换的规模，但程序仍需读入并检查原始文本。

::: widget name=duration
先让三种策略分别处理一个全角数字，再试试正号、下划线和大于 1440 的数值。前两种策略去掉多余的前导零后检查位数，第三种直接尝试转换。三种策略在转换成功后都会检查取值范围。
:::

## 让调用者知道拒绝的原因 {#parse}

`LogError` 是我们自己定义的一种 `ValueError`。`raise` 会中断当前调用。在 `try` 语句块中，调用成功就继续执行后面的语句。若记录被拒绝，控制权就转交给匹配的 `except LogError` 异常处理代码。测试循环分别捕获每次失败，方便观察所有样例。为整个文件生成报告时，还需要另行决定如何处理错误。

::: compute 跟踪解析成功和失败的两条路径
```python
"""Validation for a single observation."""
from dataclasses import dataclass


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


fields = [" b ", " 西湖 ", " 0025 "]
item = parse_row(fields)
print(item)
print(item.minutes + 5, fields)

for sample in [
    ["a", "Ridge, West", "30"],
    ["c", "西湖", "2O"],
    ["d", "Hill"],
    [" ", "Hill", "0"],
    ["e", "Hill", "２"],
    ["f", "Hill", "0000"],
    ["g", "Hill", "01440"],
    ["h", "Hill", "1441"],
]:
    try:
        print(parse_row(sample))
    except LogError as error:
        print("rejected:", error)

assert item == Observation("b", "西湖", 25)
assert fields == [" b ", " 西湖 ", " 0025 "]
assert parse_row(["i", "Hill", "0" * 5000 + "1"]).minutes == 1
```
```output
Observation(identifier='b', station='西湖', minutes=25)
30 [' b ', ' 西湖 ', ' 0025 ']
Observation(identifier='a', station='Ridge, West', minutes=30)
rejected: minutes must use digits 0 to 9
rejected: expected three fields
rejected: id and station must be non-empty
rejected: minutes must use digits 0 to 9
rejected: minutes must be between 1 and 1440
Observation(identifier='g', station='Hill', minutes=1440)
rejected: minutes must be between 1 and 1440
```
第一行显示数据类自动生成的对象表示。用 `item.minutes` 就能按名称读取字段，后续计算不必再记住列号。第二行既能让我们核对算术结果，也显示了原始输入仍然完好。末尾的断言比较完整记录、检查原列表，并测试前导零特别多的输入。运行示例时请启用断言。由于 Python 可以关闭断言，解析器用显式异常来执行输入规则。
:::

编号为空、时长为零的样例先在**编号和站名**检查处失败。这是有意安排的，调用者会收到这条记录的一个具体错误原因。要判断两条记录是否使用了相同的编号，就必须知道其他记录的信息了。

## 练习 {#exercises}

:::: exercise 跟踪一个标签的变化 {#ex-1-1} ★
预测 `[" 007 ", " North Hill ", "0009"]` 最终存储的三个值。两个单词之间还剩几个空格？
::: solution
结果是 `Observation("007", "North Hill", 9)`。标签保留前导零，两个单词之间的一个空格也保留下来，时长则转成整数。
```check
labels = [" 007 ", " North Hill ", "0009"]
ident, place, duration = (v.strip() for v in labels)
holds((ident, place, int(duration)) == ("007", "North Hill", 9))
```
:::
::::

:::: exercise 找出两种检查的漏洞 {#ex-1-2} ★★
一名开发者在转换和检查范围之前只检查 `isdecimal()`。另一名只检查能否转换成功以及数值是否在范围内。找一种能骗过两人的输入，再找一种只能骗过第二人的输入。
::: solution
全角数字 `"２"` 是十进制数字，可以转换为 2，两人都会接受。带符号的 `"+1"` 能转换为 1，却通不过十进制数字检查，只有第二人会接受。两个数值都在范围内，所以检查范围弥补不了写法检查的遗漏。
```check
holds("２".isdecimal() and not "２".isascii() and int("２") == 2)
holds(not "+1".isdecimal() and int("+1") == 1)
```
:::
::::

:::: exercise 守住上下界 {#ex-1-3} ★★★
有人想简化检查，超过四个字符一律拒绝，凡是由一到四位 ASCII 数字组成的字符串都接受。找出一种误拒绝，再分别从合法范围的两侧各找出一种误接收。
::: solution
`"01440"` 有五个字符，表示的却是允许的最大值。`"0"` 低于下限，`"1441"` 高于上限，简化版却都接受。应先检查写法，去掉多余的前导零，再检查上下界。
```check
short = lambda v: len(v) <= 4 and v.isascii() and v.isdecimal()
holds(not short("01440") and int("01440") == 1440)
holds(short("0") and short("1441") and int("0") < 1 <= 1440 < int("1441"))
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么调用者原列表中的空格还在？
- [ ] 冻结结果时也冻结了输入列表。
- [x] 解析器把清理后的字符串赋给局部变量。
- [ ] 解包先去掉空格，返回时再把空格补回去。
> 没有任何一步把新字符串写回输入列表的某个位置。

? 某站点上报的时长是 1441 分钟。哪一步会拒绝它？
- [ ] 整数类型标注
- [ ] 四位数的长度限制
- [x] 上界比较
> 写法和长度都合格，但一天只有 1440 分钟。

? 为什么要在解包之前检查字段数？
- [x] 字段数不符时，可以向调用者报告具体错误
- [ ] 让 Python 自动去掉各字段两端的空白
- [ ] 区分由数字组成的编号与时长
> 赋值语句恰好需要三个值。先检查，解析器就能抛出自己定义的异常。
```
