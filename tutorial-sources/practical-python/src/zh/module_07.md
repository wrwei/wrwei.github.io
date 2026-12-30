---
title: 综合项目 · 保留上一次的有效报告
part: 3
minutes: 75
needs: 模块 1 至 6，尤其是惰性验证和命令行测试
lead: 新日志的前两条观测记录都有效，第三条却有格式错误。志愿者打开昨天的报告，发现文件已经空了。找出清空报告的那一行，改变新结果对读者可见的时机，再测试修改是否奏效。
goals:
  - 解释为什么读到文件末尾才发现的错误也可能毁掉原有报告
  - 先写临时文件，并指出哪一步才会替换原文件
  - 在新目录中通过输入、输出和退出状态验收交付的程序
---

## 明确哪些内容必须保留 {#contract}

天文社手里有一份昨晚的有效报告。新日志最后一项写成了 `2O`，志愿者误把数字零写成了大写字母 O。前两条记录都有效。如果程序读了三条记录，却只汇总前两条，得到的 55 分钟看起来完全可信，错误可能一直没人发现。我们的规定是拒绝整份输入，让志愿者改正后重新提交。

这里假设项目目录在本地，只有一个写入者。输入文件只读。成功时，指定的输出文件必须包含完整的 UTF-8 编码的 JSON 文档，末尾有一个换行符。输入有错时，已有报告的每个字节都应保持不变。如果原来没有报告，就不应创建报告。程序将诊断信息写到标准错误流，以状态码 2 退出。

| 输入 | 原先的状态 | 要求的结果 |
| --- | --- | --- |
| 三条有效记录 | 有旧报告 | 生成完整的新报告，状态码为 0 |
| 只有表头 | 有旧报告 | 观测次数和总分钟数均为零，观测站列表为空，状态码为 0 |
| 最后一个字段格式错误 | 有旧报告 | 旧报告不变，状态码为 2 |
| 输入文件不存在 | 无报告 | 仍无报告，状态码为 2 |

## 找出第一个不可逆的步骤 {#truncate}

很容易写出这样一段程序。先用 `"w"` 模式打开 `trial.json`，再调用 `summarise(observations(source))`，最后写入结果。昨天的数据最早可能在哪一步消失？

用这种模式打开已有的普通文件时，文件会立即被清空。调用 `observations(source)` 只是创建生成器。直到 `summarise` 索取第三条观测记录时，错误才会出现。上下文管理器会在退出时关闭文件，却无法恢复原来的字节。命令行解释器也可能让你犯同样的错误。用 `>` 把标准输出重定向到已有报告时，文件可能在 Python 启动之前就被清空。

先算出完整的文档。打开 `skylog/__main__.py`，从 `summarise` 一直读到 `json.dumps` 和 `encode`。执行到这里时，最后一条记录也已经通过验证。还有一个问题。程序可能只把新文档的一部分写入磁盘就遇到了错误。写入期间也应保持目标文件不变。

## 给草稿另取一个名字 {#stage}

在目标文件的父目录中创建一个临时目录。这样草稿和目标通常位于同一个文件系统中。将字节写入草稿，关闭文件，再用 `Path.replace` 替换目标文件。正常离开临时目录的上下文，或因异常而退出时，上下文管理器都会清理留下的文件。

::: compute 中断第一次写入，再完成第二次
```python
from pathlib import Path
from tempfile import TemporaryDirectory


def save_report(path: Path, data: bytes) -> None:
    with TemporaryDirectory(dir=path.parent) as folder:
        staged = Path(folder) / "report.json"
        staged.write_bytes(data)
        staged.replace(path)


with TemporaryDirectory() as work:
    target = Path(work) / "night.json"
    original = b'{"minutes": 40}\n'
    target.write_bytes(original)

    try:
        with TemporaryDirectory(dir=target.parent) as folder:
            staged = Path(folder) / "report.json"
            staged.write_bytes(b'{"minutes": ')
            raise OSError("simulated interruption")
    except OSError as error:
        print(error)
    print(target.read_bytes() == original)
    print([item.name for item in target.parent.iterdir()])

    save_report(target, b'{"minutes": 75}\n')
    print(target.read_text(encoding="utf-8").strip())
```
```output
simulated interruption
True
['night.json']
{"minutes": 75}
```
:::

这里用简短的文档单独考察文件操作。第一次尝试只写了一部分就失败了。旧内容保持不变，目录里只剩下 `night.json`。第二次尝试调用了与完整命令相同的保存函数。替换完成后，再打开这个文件名，读到的就是新文档。

在支持原子替换的本地文件系统中，读者打开目标文件时，要么看到旧文件，要么看到替换后的文件。先前已经打开的文件句柄仍可能指向旧文件。仅靠这种方法无法保证断电后的数据持久性，无法协调多个写入者，也无法保证新文件沿用原文件的权限。如果在替换**之后**才出错，即使调用者没有收到成功消息，磁盘上也可能已有完整的新报告。

::: widget name=save-report
比较三种保存报告的办法。这里假设三种程序都会捕获输入和写入错误，失败时以状态码 2 退出。先试试最后一条记录有误，再试试只写了一部分就出错。哪些办法在**两种情形下**都能保住昨天的报告？把初始条件改成原来没有文件，再试一次。图中列出每一步之后的文件状态，假设所示内容已经写入文件，清理操作也能成功。
:::

先验证全部输入，可以防止错误记录导致报告被清空。只有先写草稿的办法还能在写入中途出错时保护目标文件。最后一步的适用条件见[文件替换操作](https://docs.python.org/3.10/library/os.html#os.replace)和[路径接口](https://docs.python.org/3.10/library/pathlib.html#pathlib.Path.replace)。

## 运行交付的命令 {#acceptance}

将[完整的 Skylog 项目](skylog.zip)解压到新目录，在含有 `skylog`、`tests` 和 `examples` 的目录下打开终端。请使用 Python 3.10 或更高版本。以下命令用 `python` 表示该解释器。如果 `trial.json` 已存在，请换一个没用过的试验文件名。逐行执行以下命令。

```text
python -m skylog examples/night.csv
python -m unittest discover -s tests
python -m skylog examples/night.csv --output trial.json
python -m skylog examples/bad.csv --output trial.json
```

1. 将第一次输出与 `examples/expected.json` 比较。另行计算总数。观测站 `Ridge, West` 有一条记录，时长为 30 分钟。`西湖` 有两条，时长分别为 25 分钟和 20 分钟。共观测三次，合计 75 分钟。
2. 检查测试是否通过。找出那个先在旧报告中写入一段易于辨认的字节序列的测试。如果只比较解析后的 JSON，就可能漏掉换行符的变化。再打开 `tests/test_save.py`。测试会暂时把 `Path.write_bytes` 替换成一个写入四个字节就抛出异常的函数，这样就能直接检验项目中的保存函数在写入失败时的行为。
3. 第三条命令保存报告，屏幕上不会打印报告内容。打开 `trial.json`，保留一份内容以便比较。
4. 第四条命令应当失败，给出 `skylog: line 4: minutes must use digits 0 to 9`。退出状态码为 2。最后一个字段以字母结尾。重新打开报告，检查它与前一次的结果是否逐字节相同。

如果报告变了，请检查 `main` 中各个调用的顺序。如果看到了 Python 的异常回溯，请检查命令行入口漏掉了哪种异常。如果 Python 找不到包，先检查当前工作目录，再考虑是否需要修改导入语句。

**选做拓展。** 旧报告保住了。打开它的人会不会把它误当成新报告？[在浏览器中试验整个流程](../web-programming/handoff_ZH.html#setup)。

## 练习 {#exercises}

:::: exercise 文件为空还是缺少记录？ {#ex-7-1} ★
只有表头的日志会替换昨天的报告，零字节文件却会让昨天的报告保留下来。为什么要区分两者？
::: solution nocheck
表头说明文件采用了预期的数据结构，而数据记录可以为零条。空文件连表头也没有，因此程序将其视为无效输入。也可以规定至少要有一条记录，但那样就需要修改验收表和相关测试。
:::
::::

:::: exercise 识别误导性的成功 {#ex-7-2} ★★
同伴用有错误的输入做测试。原有报告中的总数恰好等于前两条记录的合计。测试只检查最后的总数是否为 55 分钟。举出两种程序出错却仍能通过测试的情况。
::: solution nocheck
程序可能只保存了前两条记录的汇总，也可能悄悄接受输入却什么都没做。先写入一段易于区分的字节，运行后逐字节对比，同时检查退出状态和两个输出流。还要增加一个成功替换报告的用例，以免从不写入文件的程序通过测试。
:::
::::

:::: exercise 重新运行能说明什么？ {#ex-7-3} ★★★
替换已经完成，但志愿者还没看到退出状态就关闭了终端。假设输入不变，也没有其他人写入该文件。重新运行命令能确认什么？还有什么无法得知？
::: solution nocheck
重新运行成功后，在相同的格式规则下可以得到内容相同的报告，再与预期文档比较。仅凭这个结果无法得知第一次尝试是否完成、文件名指向的文件被替换了几次，或是否有人读过旧版本。要审计每次尝试，需要另外保留记录。
:::
::::

## 自测 {#quiz}

```quiz
? 哪一步可能在读取第一条观测记录之前就清空旧内容？
- [ ] 创建生成器
- [x] 用 `"w"` 模式打开目标文件
- [ ] 对观测站名称排序
> 打开文件时就可能将它清空。

? 为什么把临时目录建在报告所在的目录中？
- [x] 让草稿和目标位于同一个文件系统中
- [ ] 让程序自动对观测记录排序
- [ ] 保证断电后报告仍然存在
> 跨文件系统的替换可能失败。持久性需要另行考虑。

? 写入在替换之前失败了。下列哪项断言最能说明旧报告得到了保留？
- [ ] 文件路径仍然存在
- [ ] 文件长度不变
- [x] 文件内容与事先保存的内容逐字节相同
> 两份内容不同的文档可能具有相同的长度。
```
