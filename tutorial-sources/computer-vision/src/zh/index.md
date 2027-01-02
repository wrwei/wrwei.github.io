---
title: 计算机视觉
lead: 马赛克工坊拍下深色垫子上剩余的玻璃拼片。把小型灰度网格转换为库存清单，看看为什么六块拼片检测出六个框，却仍会漏掉两块。
---

## 从可以手工核对的托盘开始 {#start}

相机测量光，工坊想知道的是每块拼片的位置、面积和拼片总数。课程从像素坐标入手，构造两种检测器，再对照工作人员的实际需求检验它们的假设。图像、标注和纠错代价均为模拟数据，无需相机、外部数据集或训练好的模型。

需要掌握分数、[集合](../math/module_03_ZH.html#s1)以及 Python 的[循环](../cs/module_03_ZH.html#s2)、[列表和元组](../cs/module_03_ZH.html#s3)。想了解神经网络如何处理图像，可以阅读 [AI 模块 3 的卷积网络](../ai/module_03_ZH.html)。本课会从输入网格、输出几何位置和评估过程追查错误，包括前景完全正确却数错物体的情况。

<!-- modules -->

## 动手核查工作垫 {#lab}

解压[七个 Python 实验](computer-vision-code.zip)，使用 Python 3.10 或更高版本运行 `python module_01.py`，保持断言开启。实验只需标准库。手边准备方格纸，每次运行前先把选中的像素涂出来。试着在[掩膜实验](module_04_ZH.html#experiment)里改变邻接方式，在[匹配实验](module_06_ZH.html#order)里颠倒得分顺序。

在[工坊项目](module_07_ZH.html#project)中，用[速查表](formulas_ZH.html)、[双语术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)核对结果。要学习怎样在新数据上比较预测器，可以继续阅读[机器学习模型评估](../model-evaluation/index_ZH.html)。

## 怎样才算一块？ {#connect}

画两块共边的红色拼片。玻璃掩膜即使完全正确，也可能只得到一个连通区域。还需要什么证据才能分开两块？试着标出接缝，或者利用单块拼片的预期宽度，并说明这种假设何时失效。再对照[连续念两次红色](../speech-recognition/module_05_ZH.html#collapse)的例子，语音解码器同样需要边界证据。[人工智能学习路线](../artificial-intelligence/study-path/zh/#applications)把两个例子放在一起讨论。
