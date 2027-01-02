---
title: Python 实践编程
lead: 把处理社团观测日志的程序做成别人也能用的命令行工具。读取 CSV 文件，定位有误的记录，按观测站汇总时长，再测试今天的输入出错时，昨天的报告会怎样。
---

## 这 75 分钟能算进去吗？ {#start}

天文社发来三条观测记录。西湖站观测了 25 分钟，名为“Ridge, West”的站点观测了 30 分钟，西湖站最后一条记录的时长写成了 `2O`。观测员预计总共是 75 分钟。怎样才能既不猜测原意，也不发布残缺的汇总结果，还能告诉志愿者该改哪里？

你将在七个实验中分别实现 **Skylog** 的各个部分。完整程序能读取更正后的文件，生成一份 JSON 报告。最后一个实验会模拟写入中断，检验此时读者打开的是哪一版报告。

你需要掌握[计算机科学基础模块 3](../cs/module_03_ZH.html)中的循环、列表、字典和函数。还不熟悉如何运行脚本，可以先看 [Python 入门指南](../math/python_primer_ZH.html#setup)。请使用 Python 3.10 或更高版本，保持断言开启。课程和项目都只用标准库。

<!-- modules -->

## 两种练习方式 {#practice}

1. **每次试一个想法。** 解压[七个独立脚本](practical-python-code.zip)。在包含 `module_01.py` 的文件夹里打开终端，运行 `python -X utf8 module_01.py`。如有需要，请把 `python` 换成本机的 Python 3 命令。每次运行前先预测输出。还可以在浏览器中试试[一条记录占两行](module_02_ZH.html#lines)或[预览怎样改变汇总结果](module_03_ZH.html#pull)。
2. **测试完整程序。** 将[附带样例和测试的 Skylog 项目](skylog.zip)解压到新文件夹。在 `skylog-project` 目录中运行 `python -m skylog examples/night.csv`。对照 `examples/expected.json` 检查输出，再按[验收步骤](module_07_ZH.html#acceptance)试一试含有错误的文件。第一份下载中的脚本可以脱离这个包独立运行。

学习时可以查阅 [Python 速查表](formulas_ZH.html)、[双语术语表](glossary_ZH.html)和[排错指南](mistakes_ZH.html)。预计学习时间为 7 小时 15 分钟，含 21 道附解答的练习和 21 道自测题。

## 接下来学什么？ {#next}

**选做实验 · 40 分钟。** [在浏览器里比较三份日志](../web-programming/handoff_ZH.html)，让两份不同的输入产生相同的报告，再检查命令失败后保留下来的是哪份报告。实验提供了可直接使用的查看器。

带着 Skylog 报告继续学习 [Web 编程基础](../web-programming/index_ZH.html)。先制作表格，再加上筛选功能，然后[在浏览器里打开 JSON 报告](../web-programming/module_06_ZH.html#trial)。试着导入一份有错的文件，确认页面仍显示上一份有效报告。

想处理数值数据，可以从列表学到 [NumPy 数组](../math/numpy_primer_ZH.html)。学过矩阵乘法后，试着[跟踪四次预测](../math/numpy_batches_ZH.html)，检查两个切片是否共享存储空间。

应该由哪个对象负责检查观测记录是否合规？可以接着学[面向对象设计](../ood/index_ZH.html)。怎样在动手写代码之前约定程序的行为？试试[软件工程](../software-engineering/index_ZH.html)，那里还介绍怎样[找出弄坏程序的那次改动](../software-engineering/module_08_ZH.html#bisect)。想跟踪数据到达文件系统之后的去向，可以学习[操作系统](../operating-systems/index_ZH.html)。[计算机科学学习路线](../computer-science/study-path/zh/)介绍了这些课程之间的联系。
