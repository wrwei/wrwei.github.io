## 学习线性代数前先熟悉数组记法 {#start}

NumPy 用数组存储数值，可以逐个元素运算，也可以沿某个轴运算。同一个三维向量可以存成一维数组、行向量或列向量。要弄清代码实际做了什么，得先看数组的形状。请在模块 09 的第一个数值实验前完成这节入门课。熟悉 NumPy 的读者可以直接做课末自测。

这节课约需三十分钟，属于数值计算部分的额外准备，不计入各模块的预计用时。列表、循环、函数调用和脚本运行可参阅 [Python 入门](python_primer_ZH.html)。模块 09 会讲点积和长度的几何意义，这里先练习读懂和运行数组代码。

## 使用经过测试的数值计算环境 {#setup}

本课程在 Windows 的 CPU 环境下使用 CPython 3.11.8 和 NumPy 1.26.4 完成测试，依赖项见仓库中的 `tutorial-sources/math/requirements.txt`。模块 01–08 只用标准库。为数值实验单独创建环境，便于复现实验结果。

在 Windows 上，若有完整的仓库副本，请在仓库根目录打开 PowerShell，确认 `python --version` 显示 Python 3.11，再运行以下命令。如果只下载了单个脚本，请按本节末尾的说明操作。

```powershell
python -m venv .venv-math
.\.venv-math\Scripts\python.exe -m pip install -r tutorial-sources/math/requirements.txt
.\.venv-math\Scripts\python.exe -c "import numpy as np; print(np.__version__)"
.\.venv-math\Scripts\python.exe tutorial-sources/math/labs/numpy_primer/orientation.py
```

在 macOS 或 Linux 上，若已安装 Python 3.11，可从仓库根目录运行以下命令。

```bash
python3.11 -m venv .venv-math
.venv-math/bin/python -m pip install -r tutorial-sources/math/requirements.txt
.venv-math/bin/python tutorial-sources/math/labs/numpy_primer/orientation.py
```

以下 PowerShell 命令只面向需要重新构建整个教程的作者。

```powershell
$env:MATH_PYTHON = (Resolve-Path .\.venv-math\Scripts\python.exe).Path
node tutorial-sources/math/build.mjs
```

虚拟环境保存在本地，不属于课程文件。若导入失败，请检查终端或编辑器实际使用的解释器。该环境中可能缺少相应的包，也可能存在版本不兼容的问题。上面固定的版本组合已经过测试，后续版本未必都验证过。即使只阅读已发布的页面，也可以用同一个解释器运行下载的实验脚本。

如果只下载了脚本，请把[数值计算依赖文件](labs/requirements.txt)与 `orientation.py` 放在同一目录下。在该目录中，用选定的 Python 3.11 环境先运行 `python -m pip install -r requirements.txt`，再运行 `python orientation.py`。上面列出的仓库路径适用于完整的仓库副本。单独运行脚本无需构建网站。

## 数组、数值与形状 {#arrays}

`import numpy as np` 给 NumPy 起了个简短的别名 `np`。`v = np.array([1,2,3], dtype=float)` 创建一个形状为 `(3,)` 的数组，它只有一个轴，包含三个元素。`dtype=float` 指定用浮点数存储。对列表来说，`+` 表示拼接；对数组来说，`+` 将形状相容的数组逐元素相加。可见相同的 Python 符号作用于不同类型时，含义可能不同。

| 表达式 | 形状或含义 |
|---|---|
| `v.shape` | 由各轴长度组成的元组 |
| `v.ndim` | 数组的轴数 |
| `v.size` | 元素总数 |
| `v[None, :]` | 增加行轴，本例得到 `(1,3)` |
| `v[:, None]` | 增加列轴，本例得到 `(3,1)` |
| `v.T` | 颠倒各轴的顺序，一维数组 `(3,)` 的形状保持不变 |

`(3,)` 中的逗号表示这是只有一个元素的元组。数组的 `ndim` 与向量空间的维数、矩阵的秩是不同的概念。例如，形状为 `(100,3)` 的表有两个轴、一百行，每行有三个坐标。要分清这三个数字分别在数什么。

数组下标从零开始。`table[1,:]` 取第二行，`table[:,0]` 取第一列，冒号表示取该轴上的全部元素。`table.sum(axis=1)` 沿列轴求和，每行得到一个和。`table.sum(axis=0)` 沿行轴求和，每列得到一个和。运算前，先说明哪些元素属于同一个对象，以及想消去哪一个轴。

## 运算符、广播与常见错误 {#operations}

`v*v` 逐元素相乘，本例得到 `[1,4,9]`。对长度相同的一维数组，`@` 表示点积。因此 `v @ v` 将对应元素的乘积相加，得到 $14$。`2*v` 则把每个元素都乘以 $2$。模块 10 会介绍矩阵以及 `@` 对数组形状的一般要求。选择运算符要看想实现什么数学运算，不能只看代码能否运行。

**广播**从最后一个轴开始对齐数组形状。每对对应轴的长度必须相等，或者其中一个长度为一。前面缺少的轴按长度一处理。因此 `(3,1)+(3,)` 会按 `(3,1)+(1,3)` 对齐，两两相加的结果形状为 `(3,3)`。程序虽能运行，元素却可能配错了对。如果只想把两列的三个对应元素分别相加，应把第二个数组也变成 `(3,1)`。别忘了同时检查两个输入和输出的形状。

::: worked title="代码能运行，结果的形状却不对"
把 `v[:, None]` 生成的列向量（形状为 `(3,1)`）加到一维数组 `v`（形状为 `(3,)`）上，结果的三行分别为 `[2,3,4]`、`[3,4,5]` 和 `[4,5,6]`。如果把 `v[:, None]` 与自身按位置配对相加，应得到形状为 `(3,1)` 的列向量，三个元素为 $2,4,6$。广播后的每个加法都算对了，轴的对齐方式却改变了要解的问题。
:::

浮点运算通常只能近似实数运算。可以用 `np.allclose` 按指定的容差比较数值，但要先核对形状，因为比较操作本身也可能触发广播。用小整数验证精确恒等式，与检查两个数值结果是否近似一致，提供的是不同的证据。[模块 29](module_29_ZH.html#s1) 将深入讨论浮点误差。在此之前，各实验会按需说明所用容差。

## 运行入门实验 {#lab1}

先预测列表拼接、数组相加、沿轴求和的结果及其形状，再预测错误广播会产生什么结果。脚本还会检查修正后的形状和一个简单的点积。下方的输出来自实际运行可供下载的源文件。

{{LAB:lab1}}

## 课末自测与参考资料 {#summary}

解释为什么 `(3,)`、`(1,3)` 和 `(3,1)` 的元素个数相同，形状却不同。说明为什么 `(4,2)+(2,)` 的结果形状为 `(4,2)`，而 `(4,2)+(4,)` 无法广播。后一种情况的末轴长度分别为二和四，两者既不相等，也都不为一。为什么对一维数组做转置得不到列向量？

阅读 [NumPy 初学者指南](https://numpy.org/doc/1.26/user/absolute_beginners.html) 中关于创建数组和轴的部分，再参阅[官方广播规则](https://numpy.org/doc/1.26/user/basics.broadcasting.html)，核对对应轴的长度。本课的例子为原创，脚本已实际运行。弄清形状与运算符的含义后，返回[课程总览](index_ZH.html)继续学习向量。
