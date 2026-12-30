---
title_html: 从<em>机器学习</em>到<em>大语言模型</em>
lead: 从带噪声的数据中拟合一条直线，跟踪梯度如何穿过神经网络，再看语言模型如何从预训练走到生成第一个词元。
tags: AI · 深度学习 · 大语言模型 | 10 个模块 · 100–150 小时 | EN / 中文
---

## 怎样使用本系列 {#how}

先读[什么是学习问题](module_01_ZH.html#s1)。在[第一个实验](module_01_ZH.html#lab1)里，你将用三种方法拟合同一组 200 个观测值。运行代码前，先预测哪些方法应该给出相近的结果。然后调整学习率，看看哪种方法会失效。

[选择学习路线](#path) · [配置 Python 环境](#setup) · [下载全部 55 个实验（ZIP）](ai-labs.zip) · [复习记号](#notation)

每个模块分五次学习，计划活动共约十小时。算上自行推导、重做实验和复习，建议每个模块预留 10–15 小时。在学习计划中勾选已完成的部分，同一浏览器中的中英文页面会共享进度。

- 跟着例题逐步计算，动手试一试每个模块的两个交互演示。
- 在 CPU 上运行五到六个实验。改变一个假设，解释输出为什么会变。
- 完成 15 道练习，核对详细解答，再做 12 道自测题。
- 在导读的帮助下阅读两到三篇研究论文。

## 课程模块 {#modules}

<!-- modules -->

## 学习路线 {#path}

初次学习建议按 01–10 的顺序进行。若想选学部分内容，可以根据下面列出的预备知识决定先复习哪些章节。

::: figure id=fig-00-1
箭头表示前面学过的知识会在哪里再次用到。从 07 到 10 的虚线表示可以先预习[预填充与解码](module_10_ZH.html#s1)。要跟上完整的推理服务案例，请先学完 08 和 09。
:::

### 建议的学习安排

- **完整课程，100–150 小时。** 每周学一个模块，用十周完成。也可以每周学两个模块，用五周完成。
- **基础路线，50–75 小时。** 模块 01–05 涵盖模型拟合、反向传播、卷积、循环神经网络和其他网络结构。
- **语言模型路线，60–90 小时，另留复习时间。** 如果你已经掌握了[损失函数](module_01_ZH.html#s5)和[模型评估](module_01_ZH.html#s10)，可以先学 02，再学 06–10。进入 06 前复习[序列到序列模型](module_04_ZH.html#s10)和[注意力](module_04_ZH.html#s11)。进入 08 前复习[混合专家模型](module_05_ZH.html#s12)。

## 阅读时做两项检查 {#rules}

**复算一个数字。** 遇到成本估算时，先找出单位和统计范围。在[屋顶线模型的例子](module_10_ZH.html#s2)中，即使运算次数保持不变，改变数据搬运量也可能改变预测的性能瓶颈。

**找出失效的情形。** 做[数据泄漏实验](module_01_ZH.html#lab4)时，想一想模型在作出预测的那一刻究竟能获得哪些信息。仅凭测试集上的高分无法回答这个问题。

## 适合谁 {#audience}

你需要能用 Python 编写函数，处理 NumPy 数组，并会用链式法则、矩阵乘法和数学期望。无需学过机器学习。可以先复习[线性代数](../linear-algebra/index_ZH.html)、[梯度](../ai-maths/module_05_ZH.html)、[概率](../ai-maths/module_01_ZH.html)或[交叉熵](../ai-maths/module_03_ZH.html)。

想练习数组运算，可以先复习 [NumPy 数组的形状与广播](../math/numpy_primer_ZH.html#arrays)。在模块 01 中原地修改一列数据之前，先判断[哪些切片共享存储空间](../math/numpy_batches_ZH.html#views)，什么时候需要复制数组。

## 环境准备 {#setup}

解压[实验代码](ai-labs.zip)，在 `ai-labs` 目录中打开终端。以下命令以 Python 3.12 为例。在 macOS 或 Linux 上，按下面的方式创建并激活虚拟环境。

```bash
python3.12 -m venv .venv
source .venv/bin/activate
```

在 Windows 上，请改在**命令提示符**中运行下面两条命令。

```text
py -3.12 -m venv .venv
.venv\Scripts\activate.bat
```

无论使用哪种系统，接下来都先安装模块 01 的依赖，运行第一个实验。每次显示图窗后，关闭图窗即可继续。

```bash
python -m pip install numpy scipy scikit-learn matplotlib
python module_01/lab1.py
```

每个脚本按顺序运行一个实验的主要代码块。每次用新的 Python 进程运行一个实验。可选扩展与习题的代码在网页中另列。主要实验都能在 CPU 上运行。用时、生成的文本和部分数值结果可能因软件版本和硬件而异。

学习模块 02–06 时，加装 PyTorch。模块 06 用到的 `nn.RMSNorm` 是 [PyTorch 2.4](https://github.com/pytorch/pytorch/releases/tag/v2.4.0) 引入的。

```bash
python -m pip install "torch>=2.4,<3"
```

学习模块 07–10 时，加装模型、分词器和数据处理库。模块 07 实验 4 会用到 Transformers 的[聊天模板](https://huggingface.co/docs/transformers/en/chat_templating)。[模块 06](module_06_ZH.html#lab4)中的一项可选核对也会用到 Transformers。

```bash
python -m pip install "transformers>=5,<6" tokenizers huggingface_hub pandas pyarrow
```

压缩包仅提供代码。部分后续实验首次运行时会下载模型权重、分词器或数据集。例如，[模块 07 实验 4](module_07_ZH.html#lab4)使用约 988 MB 的权重，[模块 08 实验 1](module_08_ZH.html#lab1)下载约 10 MB 的数据。请为缓存文件和运行时内存预留空间。

## 记号 {#notation}

向量用粗体小写字母 $\mathbf{x}$ 表示，矩阵用粗体大写字母 $\mathbf{W}$ 表示，标量用斜体字母 $y$ 表示。数据集 $\mathcal{D}=\{(\mathbf{x}_i,y_i)\}_{i=1}^{N}$ 含有 $N$ 个样本。损失 $\mathcal{L}(\theta)$ 取决于参数 $\theta$，其梯度为 $\nabla_\theta\mathcal{L}$。

未注明底数时，采用自然对数。形状为 $(B,T,d)$ 的张量，其三个维度依次表示批量大小、序列长度和宽度。每个模块都附有双语术语表。

## 相关系列 {#related}

- 在[人工智能学习路线](../artificial-intelligence/study-path/zh/#learn)中找一个想继续研究的问题。
- 复习[语言模型的数学基础](../ai-maths/index_ZH.html)，或练习[单机预训练](../pretrain/index_ZH.html)。
- [比较训练布局](../ai-systems/module_08_ZH.html#layouts)，或基于语言模型[构建智能体](../agent/index_ZH.html)。

## 系列延伸阅读 {#further}

- Goodfellow、Bengio 和 Courville，*Deep Learning*，MIT Press，2016。模块 01–05 的背景知识。
- Bishop，*Pattern Recognition and Machine Learning*，Springer，2006。从概率角度理解模块 01。
- Jurafsky 和 Martin，*Speech and Language Processing*，第三版草稿。序列、注意力与语言模型。
- Zhang、Lipton、Li 和 Smola，*Dive into Deep Learning*（《动手学深度学习》）。逐步讲解的代码实现。
