---
title: 把生成报告的程序做成 Python 命令
part: 3
minutes: 55
needs: 模块 1–4、路径和函数返回值
lead: 人可以略过报告上方的进度提示，读取 JSON 的程序却可能因此拒绝整份报告。怎样让这两类使用者都能预知命令的行为？
goals:
  - 找到 Python 包的入口，追踪一次相对导入
  - 说明命令行参数如何传给函数，程序又如何返回退出状态
  - 把一份 UTF-8 编码的 JSON 文档写到指定位置
---

## 先运行哪个文件？ {#package}

[下载 Skylog 项目](skylog.zip)并解压。在包含 `skylog`、`examples` 和 `tests` 三个目录的项目根目录打开终端。使用 Python 3.10 或更高版本运行 `python -m skylog examples/night.csv`。若本机启动 Python 的命令不同，请相应替换。结果应当包含三次观测，共 75 分钟。

这里的**模块**是一个 Python 源文件。可以用**包**把若干模块组织在同一个名称下。本项目采用常规包。用这种方式[运行模块](https://docs.python.org/3.10/using/cmdline.html#cmdoption-m)时，Python 通常先搜索当前目录。请在可信的项目目录中执行命令。若目录里有一个 `json.py` 文件，Python 可能会优先导入它，从而遮蔽标准库的同名模块。

| 包内文件 | 职责 |
| --- | --- |
| `__init__.py` | 初始化包。本例中只有一段说明文字。 |
| `model.py` | 定义 `Observation`、`LogError` 和 `parse_row`。 |
| `reader.py` | 用 `observations` 打开 CSV 文件，逐条产出通过校验的记录。 |
| `report.py` | 用 `summarise` 逐条处理记录，返回报告字典。 |
| `__main__.py` | 串联参数解析、文件读取、报告生成和输出。 |

执行上述命令时，Python 先初始化包，再把包内的 `__main__.py` 作为主模块运行。`from .reader import observations` 中的点表示当前包，所以函数来自 `skylog.reader`。若直接运行 `python skylog/__main__.py`，相对导入就会缺少必要的包上下文。如果 Python 找不到包，先检查工作目录，再考虑是否需要改动导入语句。

对比一下在 Python 交互环境中执行 `from skylog.report import summarise` 的效果。导入报告模块后，就可以调用该函数，整个命令并不会随之启动。因此，测试时可以直接给函数传入观测记录。把参数解析和打印留在负责命令行交互的模块中，专门做计算的模块就能独立使用。入口模块用 `if __name__ == "__main__":` 判断是否启动命令。如果按完整名称 `skylog.__main__` 导入这个模块，Python 会加载其中的定义，但上述条件为假。

## 跟踪参数的去向 {#arguments}

看这条命令 `python -m skylog examples/night.csv --output "club report.json"`。程序可以替换同名的输出文件，练习时请使用尚未占用的文件名。命令行解释器把引号括起来的文件名当作一个参数。程序接收到输入路径、选项名和输出路径，用于分组的引号已经去掉。

我们用 [`argparse` 模块](https://docs.python.org/3.10/library/argparse.html)为这个命令行界面（CLI）构建参数解析器。这里的解析器要求提供表示输入路径的位置参数。调用 `parser.parse_args(argv)` 得到一个对象，解析出的值保存在它的属性中。如果指定了 `--output` 选项，就要为它提供一个值。`type=Path` 只把参数转换成路径对象，不会打开或校验文件。相对路径从工作目录算起。省略这个选项时，`args.output` 的值为 `None`。项目中的 `main(argv=None)` 默认让解析器从命令行取参数。也可以直接传入列表，这样不用启动新进程就能试验两种输出方式。

::: example 请求在哪一步停下来？ nocheck
试运行 `python -m skylog --output`。选项后面缺少值，解析器会报告用法错误，以状态码 2 退出，读取器还没开始工作。再在刚解压的项目中运行 `python -m skylog examples/missing.csv`。这次参数解析成功，直到读取器开始工作、尝试打开不存在的文件时才失败。两种原因会得到相同的退出状态，所以修改 CSV 之前应先看诊断信息。
:::

下面的实验直接使用[模块 4](module_04_ZH.html) 得到的字典。把结果交给其他程序时，可以将它序列化成 JSON 文本。字典变成以字符串为键的对象，列表变成数组。数组中各项的顺序有意义。

::: compute 打开文件前预测输出位置
```python
import argparse
import json
from pathlib import Path

def arguments(argv):
    parser = argparse.ArgumentParser(prog="skylog")
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path)
    return parser.parse_args(argv)

def encode(report):
    text = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    return text.encode("utf-8")

report = {
    "observations": 3, "minutes": 75,
    "stations": [
        {"station": "Ridge, West", "observations": 1, "minutes": 30},
        {"station": "西湖", "observations": 2, "minutes": 45},
    ],
}
data = encode(report)
assert data.endswith(b"\n") and "西湖".encode("utf-8") in data
assert json.loads(data.decode("utf-8")) == report

for extra in ([], ["--output", "club report.json"]):
    args = arguments(["night.csv", *extra])
    destination = args.output.name if args.output is not None else "stdout"
    print(args.input.name, "->", destination)
    print("total minutes", json.loads(data)["minutes"])
print("西湖", len("西湖"), len("西湖".encode("utf-8")))
```
```output
night.csv -> stdout
total minutes 75
night.csv -> club report.json
total minutes 75
西湖 2 6
```
`encode` 函数把字典转换为调用方将收到的字节串。`*extra` 把列表展开，加入零个或两个参数。把完整的文件名作为列表中的一个元素，就能保留其中的空格。实验只打印预测结果，没有打开任何文件。真正的命令只把报告送到指定位置。

最后一行显示两个 Unicode 码点编码后占六个 UTF-8 字节。[`json.dumps`](https://docs.python.org/3.10/library/json.html#json.dumps) 返回文本。设置 `ensure_ascii=False` 可在 JSON 文本中保留这两个汉字。对文本编码才会得到字节。末尾的换行符让终端接下来显示的内容另起一行。解码并解析后，可以还原原来的字典。即使把汉字写成转义序列，这项往返检查也能通过，所以还要单独检查原始字节。
:::

## 同时看三个结果 {#streams}

调用方可以分别查看进程的退出状态、标准输出（`stdout`）和标准错误（`stderr`）。即使终端把两个流显示在一起，调用方也能区分它们。对于生成报告的请求，Skylog 的约定如下。

| 结果 | 退出状态 | 标准输出 | 标准错误 |
| --- | --- | --- | --- |
| 报告发送到终端或管道 | 0 | 一份以换行符结尾的 JSON 文档 | 空 |
| 用 `--output` 将报告保存到文件 | 0 | 空 | 空 |
| 参数有误、输入无效或发生预期的文件错误 | 2 | 空 | 诊断信息 |

请求帮助的命令 `python -m skylog --help` 另有约定。它显示用法说明后就成功退出，不读取观测日志。

入口程序先执行完 `summarise(observations(args.input))`，然后才写入结果。`examples/bad.csv` 最后一条记录的时长是 `2O`，末尾是字母 O。前两次观测合计 55 分钟，但不能据此给整个文件生成报告。汇总函数迭代到最后一条记录时会触发错误。命令在执行这段操作时捕获 `LogError`、`UnicodeError` 和 `OSError`，并把说明写入 `sys.stderr`。命令行参数的语法错误由解析器自己处理。

成功且未指定输出文件时，`sys.stdout.buffer.write(data)` 把编码后的字节写入命令的二进制标准输出流。最后的 `raise SystemExit(main())` 把函数返回的整数变成进程退出状态。如果只调用函数却忽略返回值，文件明明被拒绝了，调用方却可能以为命令成功了。[模块 6](module_06_ZH.html)将从另一个 Python 进程中检查这些结果。

::: widget name=command
选择文件和输出选项。图中分行显示的是一条命令。假设项目刚解压，目标目录可写。选择有错的文件，先让输出选项缺少参数值，再补上参数值。状态码没变，诊断信息为什么会变？
:::

## 练习 {#exercises}

:::: exercise 数一数参数 {#ex-5-1} ★
输入文件叫 `night one.csv`，输出文件叫 `night one.json`。应给 `arguments` 传入什么列表？
::: solution nocheck
传入 `["night one.csv", "--output", "night one.json"]`。每个文件名占用一个元素。解析器运行时，解释器和模块名已经处理完了。
:::
::::

:::: exercise 退出状态显示成功，调用方却失败了 {#ex-5-2} ★★
同事在标准输出中先打印一条进度提示，再打印 JSON。命令返回 0。这会给调用方带来什么问题？提示应当放在哪里？
::: solution nocheck
把整个流当作一份文档解析时，调用方会在第一个左花括号之前读到不属于 JSON 的文字。正常运行时应省略进度提示。将来若增加详细输出模式，可以约定该模式下把诊断信息写到标准错误，报告所在的流保持不变。
:::
::::

:::: exercise 迟来的异常 {#ex-5-3} ★★★
有人改写了程序，只在执行 `items = observations(path)` 时捕获错误，在异常处理范围之外才调用 `summarise(items)`。处理错误样例时会发生什么？如何修复？
::: solution nocheck
调用生成器函数得到一个迭代器。直到汇总函数索取记录时，程序才开始读取文件，因此最后一行触发的异常会落在处理范围之外。应把消费迭代器的过程也放入受保护的代码块中，全部读取成功后再输出报告。在命令入口只捕获预期的错误，以便及时发现意料之外的程序缺陷。
:::
::::

## 自测题 {#quiz}

```quiz
? 在项目根目录运行哪条命令能够保留包上下文？
- [ ] `python skylog/__main__.py`
- [x] `python -m skylog examples/night.csv`
- [ ] `python skylog/report.py`
> 按模块名启动时，解释器会定位这个包，并在能够解析相对导入的上下文中运行入口模块。

? 解析器完成路径转换后，可以确定什么？
- [x] 参数已转换为路径对象。
- [ ] 文件含有正确的 CSV 表头。
- [ ] 该路径可写。
> 构造路径对象不会打开文件或检查文件内容。

? 指定了输出文件，命令成功结束，两个流都是空的。调用方接下来应检查什么？
- [ ] 标准错误的第一行
- [ ] 标准输出里的另一份 JSON
- [x] 指定的文件
> 这个选项将唯一的一份文档送到指定文件中。
```
