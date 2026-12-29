---
title: 术语表
lead: 从 CSV 字段到保存好的报告，按观测记录的处理步骤查阅相关 Python 术语。
---

## 读取与验证记录 {#records}

先看[单条观测记录](module_01_ZH.html#parse)，再看[跨行的 CSV 记录](module_02_ZH.html#lines)。

| English | 中文 | 含义 |
| --- | --- | --- |
| CSV record | CSV 记录 | 由若干字段组成的一个逻辑行。`a,"Ridge, West",30` 中引号内的逗号属于站名。 |
| Physical line | 物理行 | 源文件中的一行。带引号的字段可以跨行，因此 `rows.line_num` 可能大于已读记录数。 |
| Unpacking | 解包 | 按位置把元素赋给各个名称。`identifier, station, raw = fields` 要求恰好有三个值。 |
| Type annotation | 类型标注 | 说明期望的类型，例如 `minutes: int`。Python 不会在赋值时自动检查这项标注。 |
| Data class | 数据类 | 用具名字段组织数据的类。这里 `@dataclass(frozen=True)` 生成初始化和相等性比较方法，并阻止常规的字段重新赋值。 |
| Validation | 验证 | 检查输入是否符合规则。`"001"` 和 `"+1"` 都能转换成整数 1，但 Skylog 只接受前一种写法。 |
| Exception | 异常 | 打断正常执行流程的信号。引发 `LogError` 后，若有匹配的异常处理代码，控制权就会转交给它。 |
| Context manager | 上下文管理器 | 管理 `with` 代码块进入和退出过程的对象。这样使用文件时，即使因异常退出，文件也会关闭。 |
| UTF-8 | UTF-8 编码 | 一种把 Unicode 文本编码成字节的方式。`"西湖"` 中的两个汉字共占六个字节。 |

## 迭代与分组 {#iteration}

跟踪[谁在索取下一项](module_03_ZH.html#pull)，再看[哪些累计值会改变](module_04_ZH.html#counter)。

| English | 中文 | 含义 |
| --- | --- | --- |
| Iterable | 可迭代对象 | 能提供迭代器的对象。对列表每调用一次 `iter`，就得到一个可以从头遍历的新迭代器。 |
| Iterator | 迭代器 | 记住当前位置的对象。调用 `next` 可取出下一项。两个名称若指向同一个迭代器，就共用这个位置。 |
| Exhaustion | 迭代器耗尽 | 迭代器已到末尾，此后每次调用 `next(it)` 都会引发 `StopIteration`。 |
| Generator function | 生成器函数 | 用 `yield` 逐项产出值的函数。调用它会创建一个迭代器，索取第一项时才开始执行函数体。 |
| Generator expression | 生成器表达式 | 按需逐项产生值的表达式，例如 `(x.minutes for x in items)`，无需先把所有值放进列表。 |
| Comprehension | 推导式 | 用循环和可选的筛选条件构造列表、集合或字典的简洁写法。`[x.minutes for x in items]` 构造一个列表。 |
| Grouping key | 分组键 | 决定哪些记录一起汇总的值。Skylog 按观测站分组，编号不同的记录也可以计入同一站的总数。 |
| Counter | 计数器 | 用于计数的字典子类。键不存在时，`counts[name]` 得到零，而 `counts.get(name)` 得到 `None`。 |
| Loop invariant | 循环不变式 | 进入循环前和每次迭代后都成立的命题。每个站的累计值恰好涵盖目前已经处理的该站记录。 |
| Strict zip | 严格配对 | `zip(a, b, strict=True)` 按位置配对，在迭代时发现长度不同就引发 `ValueError`。它无法发现标签被对调。 |

## 运行命令 {#command}

从[包的入口](module_05_ZH.html#package)出发，查看[调用方能观察到的三个结果](module_05_ZH.html#streams)。

| English | 中文 | 含义 |
| --- | --- | --- |
| Module | 模块 | 可以导入并拥有独立命名空间的 Python 代码单元。Skylog 中的 `report.py` 定义了模块 `skylog.report`。 |
| Package | 包 | 可以包含子模块的模块。Skylog 用含有 `__init__.py` 的目录组成一个常规包。 |
| Relative import | 相对导入 | 以所在包为起点查找模块的导入方式。在 Skylog 中，`from .reader import observations` 从 `skylog.reader` 导入这个名称。 |
| Entry point | 入口 | 命令开始执行主要逻辑的位置。`python -m skylog` 会在包初始化后运行 `skylog/__main__.py`。 |
| JSON serialisation | JSON 序列化 | 用 `json.dumps` 把报告数据转换为 JSON 文本。再对文本编码，就能得到待写入的字节。 |
| Standard output | 标准输出 | 传送正常结果的流，简称 `stdout`。除非用 `--output` 指定文件，Skylog 会把报告写到这里。 |
| Standard error | 标准错误 | 单独传送诊断信息的流，简称 `stderr`。调用方能读到错误说明，又不会让说明混入 JSON。 |
| Exit status | 退出状态码 | 进程结束时返回给调用方的整数。Skylog 用 0 表示成功，用 2 表示输入被拒绝。 |

## 测试与保存报告 {#delivery}

对照[测试检查的内容](module_06_ZH.html#oracle)和[写入失败后仍能保留的内容](module_07_ZH.html#stage)。

| English | 中文 | 含义 |
| --- | --- | --- |
| Acceptance test | 验收测试 | 检查程序的行为是否符合约定的测试。Skylog 的一项测试把输入记录倒序排列，预期报告仍然相同。 |
| Test fixture | 测试夹具 | 为测试准备的初始条件，例如新建的目录和一份内容已知的报告文件。 |
| Assertion | 断言 | 测试中需要检查的命题。两个值不相等时，`self.assertEqual(actual, expected)` 会使测试失败。 |
| Child process | 子进程 | 由另一个进程启动的进程。测试用 `subprocess.run` 启动 Skylog，收集退出状态和两个输出流的内容。 |
| Truncation | 截断 | 缩短文件长度。用 `"w"` 模式打开已有的普通文件会立即将其清空，即使还没写入任何内容。 |
| Staging file | 暂存文件 | 用来写入新报告的临时文件。Skylog 先关闭这个文件，再用它替换原报告。 |
| Atomic replacement | 原子替换 | 一次完成的文件替换。在支持这种操作的文件系统上，读者打开报告路径时看到的是旧文件或完整的新文件。 |
| Durability | 持久性 | 已保存的数据在断电等故障后仍然保留的性质。单靠原子替换无法保证持久性。 |
