---
title: 从另一个进程测试命令
part: 3
minutes: 60
needs: 模块 5、Skylog 命令及其输出约定
lead: 计算函数通过了所有测试，命令却可能把错误消息混进报告。启动一个子进程，检查调用方实际收到了什么。
goals:
  - 运行项目的验收测试，找出每次测试的准备工作
  - 检查命令成功和拒绝输入时的退出状态及两个输出流
  - 保持预期结果不变，改动程序，验证测试能否发现特定错误
---

## 测试真正的命令 {#discovery}

[下载 Skylog](skylog.zip) 并解压。在包含 `skylog` 和 `tests` 的目录中打开终端，运行 `python -m unittest discover -s tests -v`。[测试发现命令](https://docs.python.org/3.10/library/unittest.html#test-discovery)从指定目录开始查找。它导入 `tests/test_cli.py` 和 `tests/test_save.py`，查找名称以 `test` 开头的测试方法。这里的测试方法定义在 `unittest.TestCase` 的子类中。详细列表会显示实际运行的方法。若报告运行了零个测试，请先检查目录和文件名，再判断测试结果是否可信。

在命令行测试里打开 `test_stdout_and_row_order`。它先按一种顺序写入三条观测记录，把输入路径传给 `python -m skylog`，然后检查结果。接着将记录顺序反过来，再测一次。直接调用 `summarise` 有助于单独排查计算错误。运行整个命令还能检验包的启动、参数解析、文件处理和输出。这类**验收测试**检查的是调用方可以观察到的行为。

**测试夹具**（fixture）为测试提供所需的初始条件。在命令行测试中，`setUp` 为每个测试方法新建一个[临时目录](https://docs.python.org/3.10/library/tempfile.html#tempfile.TemporaryDirectory)。`self.addCleanup(folder.cleanup)` 登记一个稍后执行的清理函数，即使断言失败也会执行。若在函数名后再加一对括号，就会立即执行清理。同一个方法中用 `subTest` 划分的子测试共用一套夹具，因此每次改变顺序时都要重写输入文件。

::: example 退出状态正常，报告却无法读取 nocheck
假设子进程返回 0，却在 JSON 前面打印了 `Ready`。退出状态符合要求，标准错误流为空，字节也能成功解码。可是 JSON 解析器一开始就读到了意料之外的字母 R，因而拒绝这份响应。即使字典里的汇总数字正确，这次失败也能提示我们检查输出环节。
:::

## 怎样判断结果符合预期？ {#oracle}

参照[模块 4](module_04_ZH.html) 的例子，独立手算预期结果。`Ridge, West` 观测站有一条 30 分钟的记录，逗号属于引号括起来的站名。`西湖` 观测站的两次观测分别持续 25 和 20 分钟。两站的总时长分别为 30 和 45 分钟，合计三次观测、75 分钟。按码点顺序排列站名。即使把输入顺序颠倒，这些预期结果也不会改变。

| 观察对象 | 检查方法 | 能发现的缺陷 |
| --- | --- | --- |
| 退出状态 | 比较 `returncode` 与约定的整数 | 拒绝文件后仍返回成功状态 |
| 字节 | 要求文档以换行符结尾，并含有站名原文的 UTF-8 字节 | 违反输出约定，把站名写成转义序列 |
| 数据 | 用 UTF-8 解码，解析 JSON，再与手工构造的完整对象比较 | 总时长正确，但观测站顺序错误或漏掉了某个观测站 |
| 诊断信息 | 另一个流也要检查 | 报告混入多余文字，或者出错后没有给出说明 |

比较解析后的字典，允许缩进和对象中键的顺序不同。字典里嵌套的列表仍然按顺序比较，因而可以检查观测站顺序。对那些解析后就看不出差别的要求，还要单独检查字节。如果用待测的汇总函数生成预期字典，同一个错误就可能在比较的两边各出现一次。

::: widget name=report-tests
所有版本都返回 0，标准错误流都为空。选择从上往下执行几项检查。第二项要解析文档才能读出总时长。第三项比较字段和有序的观测站列表。第四项检查站名原文和末尾的换行符（LF）。找出一个只有第四项才能发现的错误。
:::

## 诊断消息写错了流，测试能发现吗？ {#process}

这个独立实验在临时目录中创建一条更小的命令 `probe`。它读取一个站名并返回 JSON，若站名为空则拒绝输入。做实验无需下载项目。先预测一下，如果把诊断消息改写到标准输出，但退出状态仍为 2，哪个测试会失败？

::: compute 只改变诊断消息的去向
```python
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

source = r'''
import json
from pathlib import Path
import sys

station = Path(sys.argv[1]).read_text(encoding="utf-8").strip()
if not station:
    print("empty station", file=sys.stderr)
    raise SystemExit(2)
text = json.dumps({"station": station}, ensure_ascii=False) + "\n"
sys.stdout.buffer.write(text.encode("utf-8"))
'''

class CommandTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        (self.root / "probe.py").write_text(self.program, encoding="utf-8")

    def invoke(self, label):
        path = self.root / "station name.txt"
        path.write_text(label, encoding="utf-8")
        return subprocess.run(
            [sys.executable, "-E", "-S", "-B", "-m", "probe", path],
            cwd=self.root, capture_output=True, timeout=10,
        )

    def test_station(self):
        result = self.invoke(" 西湖 \n")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stderr, b"")
        self.assertTrue(result.stdout.endswith(b"\n"))
        self.assertIn("西湖".encode("utf-8"), result.stdout)
        self.assertEqual(json.loads(result.stdout.decode("utf-8")), {"station": "西湖"})

    def test_blank(self):
        result = self.invoke("  \n")
        self.assertEqual(result.returncode, 2, result.stderr)
        self.assertEqual(result.stdout, b"")
        self.assertTrue(result.stderr.strip())

broken = source.replace("file=sys.stderr", "file=sys.stdout")
for label, program in [("original", source), ("changed", broken)]:
    CommandTests.program = program
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(CommandTests)
    result = unittest.TestResult()
    suite.run(result)
    print(label, result.testsRun, len(result.failures), len(result.errors))
    assert result.testsRun == 2 and not result.errors
    assert len(result.failures) == (0 if label == "original" else 1)
```
```output
original 2 0 0
changed 2 1 0
```
每行依次给出版本、运行的测试数、断言失败数和意外错误数。原版通过两个测试。改动后，空白输入测试原本预期收到零字节，却读到了诊断消息。只检查退出状态就会漏掉这个改动。外层实验预期恰好出现这一次失败。下载的项目不会受到影响。
:::

加载器把两个测试方法组成一套测试。每次运行都把结果记在 `unittest.TestResult` 中。`assertEqual` 断言不成立会记为一次失败。若抛出了未捕获的异常，例如 JSON 解码失败，则记为一次错误。在 `self.assertEqual(result.returncode, 0, result.stderr)` 中，第三个参数是断言失败时要显示的消息。还需另写一条断言，才能检查诊断流是否为空。流的内容是字节串，所以要与 `b""` 比较。若与空字符串 `""` 比较，即使流中没有任何内容，断言也会失败。

传给 [`subprocess.run`](https://docs.python.org/3.10/library/subprocess.html#subprocess.run) 的列表以 `sys.executable` 开头，指定使用当前解释器。含有空格的路径仍是一个参数。把 `cwd` 设为临时目录，子进程就能找到刚写好的小模块。这里的 `-E` 表示忽略 Python 专用的环境变量，`-S` 跳过自动导入 `site` 模块的步骤，`-B` 禁止写入字节码缓存。项目中的测试使用项目目录作为工作目录，输入文件则放在另一个临时目录中。

设置 `capture_output=True` 后，父进程分别收集两个流的内容，默认得到字节串。默认的 `check=False` 让我们能够检查有意返回的非零退出状态。超时则会引发 `TimeoutExpired` 异常，无法得到正常的运行结果。这是需要排查的测试错误。进程一直没有结束，不能据此认定它正确拒绝了输入。

[模块 7](module_07_ZH.html)还要检查另一个可观察的结果。假设已有一份正确的报告，输入文件的最后一条记录却有误，那么命令失败后要再次读取报告，核对其中的字节。

## 练习 {#exercises}

:::: exercise 子测试共用什么？ {#ex-6-1} ★
一个测试方法用 `subTest` 检查三种无效时长。它的 `setUp` 会执行几次？每个子测试需要做什么？
::: solution nocheck
这个方法的准备工作只执行一次。每个子测试都要写入自己的输入，并恢复所需的其他初始条件。如果拆成多个测试方法，每个方法就会有各自的夹具。
:::
::::

:::: exercise 对象相同，字节不同 {#ex-6-2} ★★
一个版本改了 JSON 文档的缩进，另一个版本把站名转义，使整份文档只含 ASCII 字符。比较解析后的字典能发现哪种变化？哪种变化违反了项目约定？
::: solution nocheck
两种改动都可以让解析得到的字典保持不变。缩进可以调整。把站名转义则违反了在 UTF-8 文档中保留非 ASCII 字符原文的约定。应另行检查这些字符编码后的字节。
:::
::::

:::: exercise 测试通过了，原因却不对 {#ex-6-3} ★★★
本来要测试重复编号，路径却误指向一个不存在的文件。测试看到了退出状态 2、空的标准输出和一条诊断消息。怎样加强测试，又不限定报错的具体措辞？
::: solution nocheck
先在同一路径写入两条编号不同的有效记录，确认命令能成功处理。然后只把第二个编号改成与第一个相同。再次运行命令前，先核对输入文件的字节。此时才要求程序拒绝文件，并检查两个流是否符合约定。对照这两次运行，就能区分编号冲突和文件从一开始就无法读取这两种情况。
:::
::::

## 自测题 {#quiz}

```quiz
? 直接测试汇总函数时，哪一项没有得到检查？
- [ ] 返回的字典
- [ ] 每个观测站的总时长
- [x] 进程退出状态
> 直接调用函数不会执行命令退出时的那段程序。

? 预期命令拒绝输入时，应怎样检查？
- [ ] 合并两个输出流。
- [x] 分别捕获两个流，并检查非零退出状态。
- [ ] 只要标准输出为空就算通过。
> 约定要求返回特定的退出状态，标准输出为空，同时给出诊断信息。

? 为什么要运行刻意改动过的命令？
- [x] 检查测试能否发现这一个具体错误。
- [ ] 证明原来的命令完全没有缺陷。
- [ ] 得到更好的预期答案。
> 测试失败说明它能察觉这项改动。其他缺陷仍有可能漏过去。
```
