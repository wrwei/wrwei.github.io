## 检查解释器并运行文件 {#setup}

本节需要文本编辑器、终端和 Python 3.11 或更高版本。在终端里输入命令，由 Python 解释器读取并执行 `.py` 文件中的代码。如果看到 Python 的 `>>>` 提示符，先输入 `exit()` 回到终端，再输入 `python orientation.py` 这样的命令。

如果尚未安装 Python，可参阅官方的[下载与安装说明](https://www.python.org/downloads/)。本节和模块 01–08 只用标准库。如果还要为模块 09 做准备，请先看 [NumPy 环境配置指南](numpy_primer_ZH.html#setup)。数值实验用的是特定版本的 Python 和 NumPy。

为本节单独建一个文件夹，把 [orientation.py](labs/primer/orientation.py) 存进去。如果浏览器直接显示了代码，可用[实验](#lab1)中的下载链接。NumPy 入门课有个同名脚本，内容不同。请在刚才的文件夹里打开终端。下面的第一条命令检查解释器版本，第二条命令运行文件。

**Windows PowerShell**

```powershell
py --version
py orientation.py
```

如果安装后只有 `python` 命令，找不到 `py`，请用 `python --version` 和 `python orientation.py`。

**macOS 或 Linux**

```bash
python3 --version
python3 orientation.py
```

如果能查到版本，Python 却打不开文件，请检查当前目录和里面的文件。在 PowerShell 中使用 `Get-Location` 和 `Get-ChildItem`，在 macOS 或 Linux 中使用 `pwd` 和 `ls`。核对文件名，留意是否多了扩展名，例如 `orientation.py.txt`。脚本输出的最后一行应该以 `Caught` 开头。[本节末尾](#errors)会解释这一行的含义。

## 理解赋值、表达式与比较 {#notation}

`x = 3` 把名称 `x` 绑定到整数三。计算 `x + 1` 得到四，`x` 的值仍是三。要更新它，可以写 `x = x + 1`。Python 先用原来的值计算等号右边的表达式，再把结果赋给左边的名称。此时 `x == 3` 和 `x < 0` 的结果都是布尔值 `False`。`if` 语句在条件为真时执行下方缩进的代码块。

乘方写作 `x ** 2`。对整数而言，`x ^ 2` 执行[按位异或](https://docs.python.org/3.11/reference/expressions.html#binary-bitwise-operations)。例如，三和二的二进制表示分别是 `11` 和 `10`。只有最后一位不同，所以 `3^2` 得到一。用 `3**2` 求平方才得到九。

::: check
预测 `-3**2` 和 `(-3)**2` 的结果。哪一个是在求负数的平方？
:::
::: answer
`-3**2` 先算乘方，等于 `-(3**2)`，结果是负九。`(-3)**2` 用括号把负三作为底数，结果是九。
:::

列表按顺序保存元素。执行 `values = [0, 1, 2]` 后，用 `values[0]` 读取第一项。`for` 循环每取出一项，就执行一次缩进的循环体。实验中的 `enumerate(values)` 同时给出从零开始的下标和对应的值。这个列表中，下标和值恰好相等。试着改动第一项，看看哪一个会变。

[range 函数](https://docs.python.org/3/tutorial/controlflow.html#the-range-function) 给出的序列不含终止值。遍历 `range(4)` 得到 `0, 1, 2, 3`，遍历 `range(1, 5)` 得到 `1, 2, 3, 4`。函数 `sum` 把收到的各项加起来。

每级缩进用四个空格。下方脚本中，循环内的 `print` 执行三次。紧随其后的两个 `print` 在循环结束后各执行一次。若把这两行一起缩进四个空格，放进循环体，它们就会在每轮循环中执行。

## 函数、返回值与导入 {#functions}

`def square(x):` 是函数定义的开头。下面缩进的 `return x * x` 把结果交给调用者。调用 `square(-3)` 时，函数内的局部变量 `x` 取值为负三，函数返回九。打印一个值可以让它显示在屏幕上。如果函数执行到末尾都没有遇到 `return`，调用者得到的是 `None`。

::: worked title="跟踪一行输出的生成过程"
在 `f"square={square(value)}"` 中，开头的 `f` 告诉 Python 先计算花括号内的表达式，再把结果填入文本。当 `value` 为二时，函数返回四，这部分文字就成了 `square=4`。最外层的 `print` 会显示拼好的整行文字。
:::

后面的脚本用 `import math` 导入标准库的数学模块。`math.log(x)` 默认计算自然对数。要在实数范围内取对数，调用函数前应检查输入是否为正。

[断言](https://docs.python.org/3.11/reference/simple_stmts.html#the-assert-statement)可以检验一次具体预测，例如 `assert square(-3) == 9`。正常运行时，条件为假就会引发 `AssertionError`。用 `-O` 运行 CPython 会跳过断言，做本节练习时请关闭这项优化。要拒绝无效输入，应显式检查条件。几个例子通过了，也不能证明公式对所有输入都成立。

## 运行入门脚本 {#lab1}

先预测循环会打印哪三行，再预测求和结果以及三和二做两种运算的结果。把预测与实际运行输出对照。做练习时请修改脚本的副本，每次运行前先保存。

{{LAB:lab1}}

::: exercise #e1 level=1 kind=calculation minutes=3
把列表改成 `values = [-2, 0, 3]`。预测每一行的下标、值和平方。`sum(range(4))` 的结果会变吗？
:::
::: solution
三个三元组依次是 `(0, -2, 4)`、`(1, 0, 0)` 和 `(2, 3, 9)`。下标表示位置，求平方用的是该位置上的值。求和的结果仍是六，因为参与求和的数来自 `range(4)`，与列表无关。
:::

::: exercise #e2 level=2 kind=coding minutes=4
用 `sum` 和 `range` 计算 $1+2+3+4$。为什么 `sum(range(1, 4))` 与原脚本中的和相等？在副本中加一条断言检验你的算法。
:::
::: solution
第一次尝试漏了四。在 `1, 2, 3` 前面加一个零不会改变总和，所以才会与原脚本的结果相同。写成 `assert sum(range(1, 5)) == 10` 就会把四算进去。断言通过时不会打印任何内容。
:::

## 读懂报错信息并选择下一步 {#errors}

当本脚本中出现未处理的异常时，先在[异常回溯信息](https://docs.python.org/3.11/tutorial/errors.html)末尾附近找到异常类型，再往上看文件名、行号和表达式。`NameError` 常表示名称未定义或拼错了。`SyntaxError` 表示代码的语法有问题。别忘了检查上一行，尤其要看看是不是少了一个右括号。

脚本在 `try` 代码块里故意计算 `1 / 0`。对应的 `except ZeroDivisionError as error:` 捕获这个异常。这里的 `type(error).__name__` 给出异常类型名，`error` 在格式化时给出异常消息。脚本把两者打印出来，随后正常结束。遇到真实的计算问题，要判断应该拒绝输入还是修正公式。即使捕获了除零异常，这个商仍然没有定义。

::: exercise #e3 level=3 kind=coding minutes=5
在文件末尾另起一行，不缩进，写上 `assert square(3) == 6`。运行副本。哪个异常使程序停止？根据回溯信息找出这一行，修正断言。接着，只把函数里的 `return x * x` 改成 `print(x * x)`。为什么这次前面的一条断言就会失败？
:::
::: solution
追加的断言引发 `AssertionError`，因为三的平方是九。应改成 `assert square(3) == 9`。第二次修改后，函数在输入负三时虽然打印了九，返回值却是 `None`，因此 `assert square(-3) == 9` 先失败。恢复 `return x * x` 后再运行一次。
:::

如果你能运行文件、预测循环输出，并解释为什么一个异常被捕获而另一个让程序停止，就可以继续学习[模块 01](module_01_ZH.html)。需要查阅时可参考官方 [Python 教程](https://docs.python.org/3/tutorial/)。

想做一个编程项目，可以先到[计算机科学基础](../cs/index_ZH.html)的[模块 3](../cs/module_03_ZH.html)复习列表、字典和函数。接着学习 [Python 实践编程](../practical-python/index_ZH.html)，把 CSV 格式的观测记录整理成一份报告，并测试生成报告的命令。
