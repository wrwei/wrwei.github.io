---
title: 语音识别
lead: 拼贴画作者口述一排颜色。跟着纸上的计算，看看解码器怎样漏掉两个重复词中的一个。从采样时刻、对齐一直追查到选行复核的决策。
---

## 没有录音也能学到什么？ {#start}

每一阶段都有专门设计的小型模拟输入。无须麦克风、网络连接或训练好的模型，就能核对每个数值。目标是理解识别器可能怎样漏词。实验没有用真实语音训练识别器。两版采用相同的英文颜色词，方便核对词数。

先掌握 [Python 列表](../cs/module_03_ZH.html#s3)与[基础概率](../math/module_21_ZH.html#start)。模块 2 的变换可复习[傅里叶分析](../fourier-analysis/index_ZH.html)，模块 4 的隐藏状态可参考[概率推理](../probabilistic-reasoning/index_ZH.html)。[循环网络一课](../ai/module_04_ZH.html)介绍了一种学习时序特征的方法。

<!-- modules -->

## 复现一次识别错误 {#practice}

解压[七个 Python 实验](speech-recognition-code.zip)，用 Python 3.10 或更高版本运行 `python module_01.py`，保留断言。可查阅[公式表](formulas_ZH.html)、[双语术语表](glossary_ZH.html)与[常见错误](mistakes_ZH.html)。先试试[对齐网格](module_03_ZH.html#trace)和[空白符概率实验](module_05_ZH.html#mass)，再为[工作室项目](module_07_ZH.html#project)中的决策给出理由。

## 换一种方法清点 {#connect}

凭照片能确定说话人是不是漏念了一个词吗？在[计算机视觉实验](../computer-vision/module_04_ZH.html#experiment)里，即使选中的像素不变，改变一条规则也会改变计数。照片有助于核对原定图样。检查转写仍需依据实际说出的词。可在[人工智能学习路线](../artificial-intelligence/study-path/zh/#applications)中比较这两项任务。
