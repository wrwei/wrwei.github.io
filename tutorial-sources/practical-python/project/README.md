# Skylog · 天文观测日志

This project accompanies Practical Python. It requires Python 3.10 or later and uses
only the standard library. Work in the directory containing this file. Replace
`python` with your Python 3 command if needed. The examples are fictional.

本项目配合“Python 实践编程”课程使用，需 Python 3.10 或更高版本，仅使用标准库。
请在本文件所在的目录中运行下面的命令。如有必要，请将 `python` 换成你的 Python 3
命令。所有示例数据均为虚构。

## First run · 首次运行

```sh
python -m skylog examples/night.csv
python -m unittest discover -s tests
```

Compare the output of the first command with `examples/expected.json`.
The second command runs the command tests and simulates a failed write in temporary directories.
Check `skylog/model.py` for the row rules, `reader.py` for the stream,
`report.py` for the sums and `__main__.py` for the command and file operations.

请将第一条命令的输出与 `examples/expected.json` 对照。第二条命令在临时目录中测试命令行工具，还会模拟一次写入失败。
单条记录的规则见 `skylog/model.py`，逐条读取见 `reader.py`，汇总见 `report.py`，
命令行和文件操作见 `__main__.py`。

## Compare two corrections · 比较两种修正

Compare `examples/shifted.csv` and `examples/moved.csv` with `examples/night.csv`.
All three logs contain 75 minutes. In the first correction, ten minutes move
between observations at 西湖. In the second, five minutes move from 西湖 to
Ridge, West. Predict which correction will be visible in the report before
running the command for each file.

把 `examples/shifted.csv` 和 `examples/moved.csv` 分别与 `examples/night.csv`
比较。三份日志各有 75 分钟。第一种修正在西湖站的两次观测之间调配了 10 分钟。
第二种修正把西湖站的 5 分钟转给了 Ridge, West。先预测哪种修正会反映在汇总报告中，
再分别运行命令验证。

## Try a late error · 模拟最后一条记录出错

Use a fresh output filename for this exercise. A successful run replaces the specified
file. The second command below should report an error on line 4 and exit with status 2.
Compare the file after both attempts. It should contain the first report.

练习时请选用未被占用的新文件名。命令成功时会替换指定文件。下面的第二条命令应提示第 4 行
有错，并以状态码 2 退出。请比较两次运行后的文件，内容都应该是第一次生成的报告。

```sh
python -m skylog examples/night.csv --output trial.json
python -m skylog examples/bad.csv --output trial.json
```

## File rules · 文件规则

- UTF-8 CSV with the header `id,station,minutes` on the first line. Blank lines after the
  header are skipped. Quote a station containing a comma or newline. Each record has three fields.
  Keep fields within the Python CSV reader’s size limit.
- Outer whitespace is stripped from data fields. IDs and stations must be nonempty.
  IDs must be unique in this file after stripping. Names and IDs are case-sensitive.
- Minutes consist of ASCII digits representing a number from 1 through 1440. Leading
  zeroes are allowed. The total counts observation minutes, even when sessions overlap.
- Report stations in Python string order. Validate the whole file before writing any
  output. Use a local working folder and one writer. A failed replacement can be retried.
  The tool keeps no audit trail and makes no promises about recovery after a power loss.

- 文件采用 UTF-8 编码的 CSV 格式。首行为 `id,station,minutes`，表头之后跳过空行。
  含逗号或换行符的观测站名称须用双引号括起。每条记录有三个字段，字段长度不得超过 Python CSV 读取器的限制。
- 去掉数据字段首尾的空白后，标识符和站名均不能为空，标识符在同一文件中不得重复。
  站名与标识符都区分大小写。
- 时长只允许 ASCII 数字，表示 1 至 1440 分钟，可有前导零。汇总时将各次观测时长相加，
  同一时段的不同观测也分别计入。
- 按 Python 字符串顺序排列观测站。验证全部输入后才写出报告。请使用本地目录，同一时间
  只允许一个写入者。替换失败后可重试。本工具不保留审计日志，也不保证断电后能恢复数据。

See `LICENSE` for the code licence. 代码许可协议见 `LICENSE`。
