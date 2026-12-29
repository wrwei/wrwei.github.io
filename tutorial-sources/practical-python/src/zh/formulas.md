---
title: Python 速查表
lead: 跟踪一个值在程序中的变化。每行列出一项操作、它的结果，以及值得测试的边界情形。
---

## 从字节到字段 {#read}

| 操作 | 结果 | 检查要点 |
| --- | --- | --- |
| `path.open(encoding="utf-8", newline="")` | 供 CSV 读取器使用的文本流 | 用 `with` 语句块管理文件的关闭。 |
| `csv.reader(source, strict=True)` | 逐条返回字符串列表的迭代器 | 引号内的逗号属于字段内容。字段数要另行检查。 |
| `next(rows, None)` | 下一条记录，耗尽时返回 `None` | 空行产生 `[]`。第一条记录必须是表头。 |
| `rows.line_num` | 已经读过的源文件行数 | 在本例中，成功读取后，该值就是本条记录最后一行的行号。 |
| `field.strip()` | 去掉首尾空白的文本 | 保留编号中的零和观测站名内部的空格。 |

检查时长时，先去掉首尾空白，要求 `raw.isascii() and raw.isdecimal()` 成立。令 `digits = raw.lstrip("0") or "0"`。若剩下的数字超过四位，在转换之前就拒绝。然后要求 `1 <= int(digits) <= 1440`。对比[数字写法检查](module_01_ZH.html#digits)和[表头检查](module_02_ZH.html#header)。

## 从记录到汇总结果 {#stream}

| 表达式 | 何时读取 | 保留什么 |
| --- | --- | --- |
| `[r.minutes for r in items]` | 立即遍历 | 列表，每条观测记录对应一个值 |
| `{r.station for r in items}` | 立即遍历 | 去重后的观测站名集合 |
| `(r.minutes for r in items)` | 立即取得迭代器，按需取出元素 | 记录当前位置的生成器 |
| `sum(r.minutes for r in items)` | 立即消费剩余的记录 | 成功时得到一个总数 |

每个表达式都假设从头开始读。若 `items` 是迭代器，第一次遍历到末尾后，再次遍历就没有元素了。试试[预览实验](module_03_ZH.html#pull)。

用 $n$ 表示观测记录数，$k$ 表示观测站数。每读一条记录，就用 `counts[name] += 1` 和 `minutes[name] += item.minutes` 更新两个计数器。成功读完后，各站的观测次数之和为 $n$，各站时长之和等于总分钟数。当 $n>0$ 时，交出最后一条记录的一刻，读取器保留着 $n$ 个互不相同的编号。两个计数器各有 $k$ 项。当 $k>0$ 时，仅对键排序需要 $O(k\log(k+1))$ 次比较。

在样例中，西湖站的累计结果（次数，分钟数）先是 $(1,25)$，随后变成 $(2,45)$。另一站贡献了 $(1,30)$。合起来是 $(3,75)$。即使两个站的统计值互换，这两个总数也可能都对。要[按站名逐项核对](module_04_ZH.html#pairing)。

## 从运行命令到收集证据 {#test}

在解压后的[项目](skylog.zip)目录中用 Python 3.10 或更高版本运行以下命令。请确保试验用的文件名 `trial.json` 尚未被占用。

| 命令 | 检查要点 |
| --- | --- |
| `python -m skylog --help` | 用法和选项，状态码为 0 |
| `python -m skylog examples/night.csv` | 标准输出中有一份 JSON 文档，状态码为 0 |
| `python -m skylog examples/night.csv --output trial.json` | 文件中有新内容，标准输出为空，状态码为 0 |
| `python -m skylog examples/bad.csv --output trial.json` | 标准错误流中有诊断信息，标准输出为空，原文件的字节未变，状态码为 2 |
| `python -m unittest discover -s tests -v` | 实际运行的各项测试的名称和结果 |

依次查看[包的入口](module_05_ZH.html#package)、[比较规则](module_06_ZH.html#oracle)和[文件替换步骤](module_07_ZH.html#stage)。报告重新排版后，比较 JSON 数据时仍可能判为相等。要测试原文件是否保留，就在失败前后分别用 `path.read_bytes()` 读取字节并比较。
