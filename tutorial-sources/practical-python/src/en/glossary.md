---
title: Glossary
lead: Follow an observation from a CSV field to a saved report and look up the Python terms used at each step.
---

## Reading and validating records {#records}

Try [one observation](module_01_EN.html#parse) first, then [a CSV record that spans lines](module_02_EN.html#lines).

| English | 中文 | Meaning |
| --- | --- | --- |
| CSV record | CSV 记录 | One logical row of fields. In `a,"Ridge, West",30` the quoted comma belongs to the station name. |
| Physical line | 物理行 | One line of the source file. A quoted field can span several lines, so `rows.line_num` can exceed the number of records read. |
| Unpacking | 解包 | Assigning items by position. `identifier, station, raw = fields` requires exactly three values. |
| Type annotation | 类型标注 | A description of an expected type, such as `minutes: int`. Python does not enforce it on assignment. |
| Data class | 数据类 | A class for named fields. Here `@dataclass(frozen=True)` generates initialisation and equality methods and blocks ordinary field reassignment. |
| Validation | 验证 | Checking a value against the input rules. Skylog accepts `"001"` as one minute but rejects `"+1"` even though both convert to 1. |
| Exception | 异常 | A signal that interrupts normal execution. Raising `LogError` transfers control to a matching handler if one is available. |
| Context manager | 上下文管理器 | An object that manages entry to and exit from a `with` block. An open file used this way closes on exit, even after an exception. |
| UTF-8 | UTF-8 编码 | A way to encode Unicode text as bytes. The two characters in `"西湖"` take six bytes. |

## Iteration and grouping {#iteration}

Trace [who asks for the next item](module_03_EN.html#pull) and [which totals change](module_04_EN.html#counter).

| English | 中文 | Meaning |
| --- | --- | --- |
| Iterable | 可迭代对象 | An object that can supply an iterator. Each call to `iter` on a list starts a new traversal. |
| Iterator | 迭代器 | An object that remembers its position. Calling `next` takes one item. Two names for the same iterator share that position. |
| Exhaustion | 迭代器耗尽 | The iterator has reached its end. Further calls to `next(it)` keep raising `StopIteration`. |
| Generator function | 生成器函数 | A function that uses `yield` to produce values. Calling it creates an iterator. Asking for the first item starts the body. |
| Generator expression | 生成器表达式 | An expression such as `(x.minutes for x in items)` that produces values on demand without building a list of them. |
| Comprehension | 推导式 | A compact way to build a list, set or dictionary by looping and optionally filtering. `[x.minutes for x in items]` builds a list. |
| Grouping key | 分组键 | The value that decides which records contribute to the same total. Skylog groups by station, so several IDs can contribute to one total. |
| Counter | 计数器 | A dictionary subclass for counting. For a missing key, `counts[name]` gives zero while `counts.get(name)` gives `None`. |
| Loop invariant | 循环不变式 | A claim true before the loop and after each iteration. Each station’s running total covers exactly its records processed so far. |
| Strict zip | 严格配对 | `zip(a, b, strict=True)` pairs items by position and raises `ValueError` on encountering unequal lengths. It cannot detect swapped labels. |

## Running the command {#command}

Follow [the package entry point](module_05_EN.html#package) through to [the caller’s three results](module_05_EN.html#streams).

| English | 中文 | Meaning |
| --- | --- | --- |
| Module | 模块 | An importable unit of Python code with its own names. In Skylog, `report.py` defines the module `skylog.report`. |
| Package | 包 | A module that can contain submodules. Skylog uses a directory with `__init__.py` to form a regular package. |
| Relative import | 相对导入 | An import resolved from the enclosing package. Inside Skylog, `from .reader import observations` loads the name from `skylog.reader`. |
| Entry point | 入口 | Where the command starts its work. After package initialisation, `python -m skylog` runs `skylog/__main__.py`. |
| JSON serialisation | JSON 序列化 | Converting report data to JSON text with `json.dumps`. Encoding that text produces the bytes to write. |
| Standard output | 标准输出 | The normal result stream, `stdout`. Skylog sends the report here unless `--output` selects a file. |
| Standard error | 标准错误 | A separate stream, `stderr`, for diagnostics. It lets the caller read an explanation without mixing it into the JSON. |
| Exit status | 退出状态码 | An integer the process returns to its caller. Skylog uses 0 for success and 2 for a rejected input. |

## Testing and saving a report {#delivery}

Compare [what the tests inspect](module_06_EN.html#oracle) with [what survives a failed write](module_07_EN.html#stage).

| English | 中文 | Meaning |
| --- | --- | --- |
| Acceptance test | 验收测试 | A check that the program meets an agreed requirement. One Skylog test reverses the input rows and still expects the same report. |
| Test fixture | 测试夹具 | The starting conditions prepared for a test, such as a fresh directory and a file containing a known report. |
| Assertion | 断言 | A claim checked during a test. If the values differ, `self.assertEqual(actual, expected)` makes the test fail. |
| Child process | 子进程 | A process launched by another process. The tests start Skylog with `subprocess.run` and collect its status and both output streams. |
| Truncation | 截断 | Shortening a file. Opening an existing regular file in mode `"w"` clears it immediately, even before the first write. |
| Staging file | 暂存文件 | A temporary file that holds the new report while it is being written. Skylog closes it before replacing the previous report. |
| Atomic replacement | 原子替换 | A single switch from one file to another. On a filesystem that supports it, opening the report path gives the old file or the complete new one. |
| Durability | 持久性 | The ability of saved data to survive a failure such as power loss. Atomic replacement alone cannot guarantee it. |
