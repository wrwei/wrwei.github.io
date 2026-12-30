## 学习线性代数前先熟悉数组记法 {#start}

同一个有三个坐标的向量，可以存成一维数组、一行或一列。把其中两种表示相加，有时会得到三个数，有时却会得到九个数。学完本节，你应该能预测会得到哪种结果，并判断它是否回答了原来的问题。

建议在模块 09 的第一个数值实验前留出约三十分钟。这部分准备可以选做，不计入模块的预计用时。如有需要，请先在 [Python 入门](python_primer_ZH.html) 中复习列表、循环、函数调用和脚本运行。模块 09 会讲点积和长度的几何意义。已经熟悉 NumPy 的读者可以直接做[课末自测](#summary)。

## 使用经过测试的数值计算环境 {#setup}

模块 01–08 只用标准库。数值实验在 Windows 上用 CPU 测试过，环境是 CPython 3.11.8 和 NumPy 1.26.4。以下命令使用 Python 3.11。若已安装 Python 3.12，可把解释器命令里的 `3.11` 换成 `3.12`。[NumPy 1.26.4 支持 Python 3.9–3.12](https://github.com/numpy/numpy/releases/tag/v1.26.4)。如果你平时使用的 Python 版本更高，请为本实验单独选用 3.11 或 3.12。

**如果单独下载实验脚本**，请新建一个文件夹，把 [orientation.py](labs/numpy_primer/orientation.py) 和 [requirements.txt](labs/requirements.txt) 都存进去。本节的脚本与 Python 入门课中的脚本同名，内容不同。如果浏览器直接显示了文件内容，可用“链接另存为”下载。请核对两个文件的名称，在这个文件夹中打开终端。

选择适合自己系统的命令。它们会在本地创建[虚拟环境](https://docs.python.org/3.11/library/venv.html)，在里面安装指定版本的 NumPy，再用同一个解释器运行脚本。这样无须另外激活环境。

**Windows PowerShell**

```powershell
py -3.11 -m venv .venv-math
.\.venv-math\Scripts\python.exe -m pip install -r requirements.txt
.\.venv-math\Scripts\python.exe orientation.py
```

如果没有 `py` 启动器，而 `python --version` 显示的是 Python 3.11 或 3.12，第一条命令可以改成 `python -m venv .venv-math`。

**macOS 或 Linux**

```bash
python3.11 -m venv .venv-math
.venv-math/bin/python -m pip install -r requirements.txt
.venv-math/bin/python orientation.py
```

**如果已有完整仓库**，请在仓库根目录运行同样的三条命令，但要把 `requirements.txt` 换成 `tutorial-sources/math/requirements.txt`，把 `orientation.py` 换成 `tutorial-sources/math/labs/numpy_primer/orientation.py`。根目录里的依赖文件是构建网站用的。

脚本输出的第一行应为 `NumPy: 1.26.4`。如果出现 `ModuleNotFoundError` 并提示找不到 NumPy，请确认安装已经完成，终端或编辑器用的也是 `.venv-math` 里的解释器。以后若把其他脚本也下载到同一文件夹，只需替换最后一条命令中的文件名再运行。

## 数组、数值与形状 {#arrays}

`import numpy as np` 给 NumPy 起了个简短的别名 `np`。令 `v = np.array([1, 2, 3], dtype=float)`。实验脚本中把这个数组叫作 `vector`。参数 `dtype=float` 指定用浮点数存储。对于两个 Python 列表，`+` 表示拼接。对于两个 NumPy 数值数组，`+` 会按下文介绍的形状规则配对，再把对应的元素相加。

| 表达式 | 值或含义 |
|---|---|
| `v.shape` | `(3,)`，由各轴长度组成的元组 |
| `v.ndim` | `1` 个轴 |
| `v.size` | 总共 `3` 个元素 |
| `v[None, :]` | 在开头插入一个轴，得到形状为 `(1, 3)` 的一行 |
| `v[:, None]` | 在末尾插入一个轴，得到形状为 `(3, 1)` 的一列 |
| `v.T` | 颠倒各轴的顺序。一维数组的形状仍为 `(3,)` |

`(3,)` 中的逗号表示这是只有一个元素的元组。轴数 `ndim`、向量空间的维数和矩阵的秩是不同的概念。形状为 `(100, 3)` 的表有两个轴、一百行，每行有三个坐标。

::: worked title="哪个轴会消失？"
实验中的 `table` 有两行，分别为 `[1, 2, 3]` 和 `[4, 5, 6]`。第 0 轴对应行，第 1 轴对应列。下标从零开始，冒号表示取该轴的全部元素。因此 `table[1, :]` 取第二行，`table[:, 0]` 取第一列。用单个整数指定某个轴上的位置后，结果中就不再有这个轴，所以两者的形状分别为 `(3,)` 和 `(2,)`。

**归约**把多个值合并起来。这里 `table.sum(axis=1)` 把每行中各列的元素相加，得到每行的和 `[6, 15]`。用 `table.sum(axis=0)` 求和时，行对应的轴消失，每列得到一个和，结果为 `[5, 7, 9]`。两组结果各自相加都得到 21，因为两种算法都把每个元素算了一次。
:::

## 运算符、广播与常见错误 {#operations}

`v * v` 逐元素相乘，得到 `[1, 4, 9]`。对于两个等长的一维实数数组，`@` 会把对应元素的乘积加起来。这里的点积 `v @ v` 为 $1+4+9=14$。在 `2 * v` 中，标量乘以数组中的每一个元素。[模块 10](module_10_ZH.html#s2) 会介绍矩阵乘法。

**广播**从最后一个轴开始，向前逐一对齐各轴。每对轴的长度必须相等，或者其中至少有一个长度为一。前面缺少的轴按长度一处理。把形状分别为 `(3, 1)` 和 `(3,)` 的数组相加时，第二个数组按 `(1, 3)` 对齐。列中的每个元素都要与一维数组中的每个元素相加，因此结果的形状是 `(3, 3)`。

::: worked title="一次加法为什么配出了九对数？"
计算 `v[:, None] + v` 时，第一行把一分别加到三个元素上。结果的三行依次为 `[2, 3, 4]`、`[3, 4, 5]` 和 `[4, 5, 6]`。若希望每个坐标只得到一个和，应写成 `v[:, None] + v[:, None]`。两列的形状都是 `(3, 1)`，结果也只有一列，元素为 `2, 4, 6`。两种写法都能运行。应当选哪一种，取决于原问题要求哪些元素配对。
:::

::: check
两个数组形状不同，[`np.allclose`](https://numpy.org/doc/1.26/reference/generated/numpy.allclose.html) 也可能判断它们的数值一致吗？
:::
::: answer
可能。`np.allclose(np.ones((3, 1)), np.ones(3))` 返回 `True`。广播后比较的是九对数，每个数都是一。应先核对形状是否符合预期，再根据数值大小选择合适的容差来比较数值。[模块 29](module_29_ZH.html#s1) 会深入讨论浮点误差。
:::

## 运行入门实验 {#lab1}

先预测两个列表相加、两个数组相加，以及一列与一维数组相加的结果，再与实际运行输出对照。脚本还会核对按位置配对相加后的形状和点积的值。最后一次加法故意用了形状不相容的数组，脚本会捕获由此引发的 `ValueError`，并说明出错原因。

{{LAB:lab1}}

## 课末自测与参考资料 {#summary}

::: exercise #e1 level=1 kind=conceptual minutes=2
为什么 `(3,)`、`(1, 3)` 和 `(3, 1)` 这三种形状对应的元素个数相同？怎样把实验中的一维数组 `vector` 变成一列？
:::
::: solution
三种形状的各轴长度相乘都等于三。一维数组只有一个轴，所以用 `vector.T` 颠倒轴的顺序不会改变形状。写成 `vector[:, None]` 就能添上一个长度为一的轴。
:::

::: exercise #e2 level=2 kind=calculation minutes=2
一张表有四行两列，每列有一个调整量。给这张表加上形状为 `(2,)` 的一维数组会怎样？如果换成形状为 `(4,)` 的数组呢？
:::
::: solution
两个调整量正好与两列对齐，每一行都使用这两个调整量。结果的形状是 `(4, 2)`。换成四个调整量时，仍然先与最后一个轴对齐。四和二不相等，也都不为一，所以第二次加法会引发 `ValueError`。
:::

::: exercise #e3 level=3 kind=coding minutes=3
在实验脚本的副本末尾加上 `offsets = np.array([10.0, 20.0])`。给 `table` 第一行的每个元素加十，第二行的每个元素加二十。为什么原脚本不能直接加这个一维数组？运行前，先在每行各选一个元素预测结果。
:::
::: solution
表的形状是 `(2, 3)`。广播时，一维数组里的两个元素无法与三列对齐。把它变成形状为 `(2, 1)` 的一列，每行就能用上自己的调整量。在脚本末尾再加上 `print((table + offsets[:, None]).tolist())`。结果的两行分别为 `[11.0, 12.0, 13.0]` 和 `[24.0, 25.0, 26.0]`。
:::

还可参阅 [NumPy 初学者指南](https://numpy.org/doc/1.26/user/absolute_beginners.html)和[广播规则](https://numpy.org/doc/1.26/user/basics.broadcasting.html)。能解释各轴的含义和元素的配对方式后，就可以继续学习[模块 09 的向量](module_09_ZH.html)，也可以返回[课程总览](index_ZH.html)。

学过模块 10 的矩阵乘法后，可以选做 [NumPy 序列实验](numpy_batches_ZH.html)。找一找，哪一步除法明明没有报错，却让概率之和超过了 1？
