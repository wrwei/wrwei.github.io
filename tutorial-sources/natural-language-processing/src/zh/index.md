---
title: 自然语言处理
lead: 一座植物园要用中英文回答游客提问。程序能不能标出正确的地名，再判断游客想看地图还是想问开放时间？试试一块名字里暗藏误导线索的草坪。
---

## 从两方面读懂一个问题 {#start}

读 `Where is Open Lawn?`，写下所需操作并给地名画线。再试 `Is Open Lawn open?` 和 `露天草坪几点开放？`。同一地点有不同写法，同一个词也能承担不同作用。你将训练一个小型分类器，为标签序列解码，再测试完整的建议系统。地名、分数和消息均为虚构。

需要掌握 [Python 字符串](../practical-python/module_01_ZH.html#record)、集合和[循环](../cs/module_03_ZH.html#s2)，以及分数和[条件概率](../math/module_21_ZH.html#s3)基础。模块 3 可参考[概率更新](../probabilistic-reasoning/module_01_ZH.html#update)。两个版本都保留了原始消息，便于逐项核对偏移量，运行相同的实验。例子会随文解释关键词。

<!-- modules -->

## 动手处理植物园的提问 {#run}

解压[七个 Python 实验](natural-language-processing-code.zip)，在 UTF-8 终端中用 Python 3.10 或更高版本运行 `python module_01.py`，保持断言开启。脚本只用标准库。在[标签实验](module_05_ZH.html#trace)中，试着保持最后一个词元的原始分数不变，让最优路径发生变化。再给[服务台试用](module_07_ZH.html#brief)写下决定。可以利用[速查表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)核对推理。

## 继续探索文本的其他用途 {#next}

若想在理解问题后检索相关文档，可学习[信息检索](../information-retrieval/index_ZH.html)。语言模型如何构建词表，可对照[基础模型与预训练模块 3](../llm/module_03_ZH.html)。即使改由学习得到的编码器提供标签分数，跨度和评测仍要仔细核对。

若游客口头提问，试着追踪[语音解码器](../speech-recognition/module_06_ZH.html#state)漏掉地名末尾一个词后的结果。分别用人工听写稿和自动识别文本测试标注器，区分输入中已有的错误和标注器引入的错误。相关任务见[人工智能学习路线](../artificial-intelligence/study-path/zh/#applications)。
