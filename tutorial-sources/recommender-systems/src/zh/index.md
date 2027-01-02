---
title: 推荐系统
lead: 社区速写社的周五首页有两个推荐位。给收藏了拱门的成员挑选新卡，给刚发布的温室卡留出机会，再检验旧收藏日志能提供多少证据。
---

## 先画第一张表 {#start}

从[集合](../math/module_03_ZH.html#s1)、分数、平方根和 [Python 字典](../cs/module_03_ZH.html#s3)开始。学习模块 3 前，可复习[向量与点积](../linear-algebra/module_01_ZH.html)以及斜率的概念。模块 6 用到简单的条件期望。全部实例都来自虚构社团及模拟行为，无须注册账号或下载数据集。

画九行代表成员，六列代表卡片。每当一位成员收藏新的题材，就在对应格子里作记号。用同一张表可以做热门榜、物品近邻和因子模型。第七张卡没有任何记号，将考验这三种方法。请记下每份名单生成时已经知道哪些信息。

<!-- modules -->

## 复现周五的比较 {#lab}

解压[七个 Python 实验](recommender-systems-code.zip)，使用 Python 3.10 或更高版本运行 `python module_01.py`，保持断言开启。实验只需标准库。可随时查阅[速查表](formulas_ZH.html)、[双语术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。利用[交互式排序实验](module_04_ZH.html#experiment)，预测新卡在什么条件下会进入前两名。

在单独演练时间切分和单位置试验后，[综合项目](module_07_ZH.html#project)回到最初的表格。若有明确的搜索词和独立的相关性判定，可对照[信息检索](../information-retrieval/module_06_ZH.html)课程。要了解另一类结果缺失问题，可阅读[核查未经复核的请求](../model-evaluation/module_06_ZH.html)。

## 追查标签的来源 {#connect}

假设程序根据温室的照片分配标签，却漏掉了拱形结构。对只收藏过拱门卡的成员，[标签重叠得分](module_04_ZH.html#blend)便从三分之一降到零。即使排序程序完全正确，依据也已经错了。可对照[分类与检测的区别](../computer-vision/module_01_ZH.html#task)，或回到[人工智能学习路线](../artificial-intelligence/study-path/zh/#applications)。
