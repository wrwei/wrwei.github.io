## 检查解释器并运行文件 {#setup}

准备文本编辑器、终端与 Python 3.11 或更新版本。终端运行命令，`.py` 文件包含 Python 代码。不要把 `python orientation.py` 等终端命令粘贴到 `>>>` 提示符；若已进入 Python，可输入 `exit()` 回到终端。

从下方实验下载 `orientation.py`，在保存文件的目录打开终端。在 **Windows PowerShell** 中运行以下命令。

```powershell
py --version
py orientation.py
```

如果安装后可以使用 `python` 命令却找不到 `py`，请改用 `python --version` 与 `python orientation.py`。**macOS/Linux** 常用：

```bash
python3 --version
python3 orientation.py
```

PowerShell 的 `Get-Location`、macOS/Linux 的 `pwd` 显示当前文件夹。打不开脚本时先检查名称与位置；Windows 还要确认编辑器没有保存为 `orientation.py.txt`。

若未安装 Python，使用操作系统对应的官方 [下载与安装信息](https://www.python.org/downloads/)。这里列出的最低版本与实验的测试环境相符，无需替换现有能正常运行的解释器。本入门脚本及模块 01–08 仅使用标准库。从模块 09 起，请先按 [NumPy 入门](numpy_primer_ZH.html#setup) 安装数值计算依赖。

## 理解赋值、表达式与比较 {#notation}

`x = 3` 把名称关联到值，`x + 1` 计算表达式，`x == 3` 比较并返回布尔值，`x < 0` 检查次序关系。Python 乘方写 `x ** 2`；`x ^ 2` 表示整数的按位异或，不是乘方。

`[0,1,2]` 等列表保存有序值，`values[0]` 读第一项。数学例子中的下标可能从一开始，Python 列表的下标从零开始。使用前要看清约定。

`if` 选择分支，`for` 依次取值，对每个值执行一次缩进的代码块。本实验用 `enumerate(values)` 在每轮循环中同时取得下标和对应的值。`range(4)` 给出 `0,1,2,3`；`range(1,5)` 给出 `1,2,3,4`。终点被排除。官方 [控制流教程](https://docs.python.org/3/tutorial/controlflow.html#the-range-function) 提供更多例子。

缩进属于 Python 结构，统一用四个空格。在下方的脚本中，循环内的打印语句执行三次，紧随循环的两条打印语句各执行一次。即使算术表达式正确，缩进错误也可能改变计算。

## 函数、返回值与导入 {#functions}

`def square(x):` 定义函数，缩进的 `return x * x` 把结果交给调用者。`square(-3)` 是参数为负三的调用，结果为九。打印一个值只是让它显示出来，调用者未必能得到这个值。若函数执行到末尾而没有遇到 `return`，就会返回 `None`。

`import math` 导入标准数学模块。`math.log(x)` 默认自然对数，实输入必须为正。翻译公式时，数学定义域仍由你负责检查。

`assert` 检查条件，条件为假时抛出异常。实验用它检查简单示例的结果是否符合预期。这样的检查不能证明一般结论。由于 Python 在优化模式下可禁用断言，验证输入时不能只靠断言。本系列实验用显式条件判断来检查输入是否符合约定。

## 运行入门脚本 {#lab1}

先预测循环输出的三行内容、有限和的值以及 `3**2` 与 `3^2` 的运算结果，再下载并运行脚本。下方是实际运行该文件时记录的输出。

{{LAB:lab1}}

把列表改为 `[-2,0,3]`，先预测再运行。故意加入错误的断言 `assert square(3) == 6`，再次运行，根据异常回溯信息定位出错的代码行，并说明断言为什么不成立。最后删去或修正该断言。

## 读懂报错信息并选择下一步 {#errors}

异常回溯信息会指出源代码中的出错行和异常类型。先读最后一行了解出错的直接原因，再检查对应的表达式。`NameError` 常表示名称未定义或拼错；`SyntaxError` 表示不能解析；`ZeroDivisionError` 表示除零。能正常运行的程序也可能用错数学公式，因此执行成功还不够。

示例故意触发了除零异常。由于程序捕获并处理了这个异常，脚本能执行完毕。`try` 代码块尝试执行计算，`except` 处理指定的异常。不要通过捕获所有异常来掩盖定义域错误。应当先判断是要拒绝该输入，还是要修改公式。

能运行下载文件、解释循环范围与返回值，并找出故意设置的错误，就已准备好。继续 [模块 01](module_01_ZH.html)，或从 [计算机科学基础](../cs/index_ZH.html) 系统学习编程基础。官方 [Python 教程](https://docs.python.org/3/tutorial/) 可供查询，无需在这一小时内全部读完。
