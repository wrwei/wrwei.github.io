---
title: 程序设计语言理论
lead: 建立函数调用的精确模型。跟踪改写中的名字，把求值规则写成 Python 程序，再为带类型的语言证明安全性。
---

## 从一笔令人困惑的计算开始 {#start}

两台计算器对 `9 - 3 - 1` 给出不同答案。寻找差异的起点会引出三个问题。文本对应哪棵树？下一步执行哪个操作？执行前能排除哪些行为？最后为一门支持函数的语言设计有序对和投影时，你会再次遇到这些问题。

你需要了解[递归函数与树](../cs/module_07_ZH.html)和[归纳法](../mathematical-proof/index_ZH.html)。示例给出一门小型语言的定义。可以用 Python 检验定义，但 Python 自己的求值规则可能有所不同。

<!-- modules -->

## 同时记录轨迹与推导 {#practice}

下载[七个 Python 实验](programming-languages-code.zip)。使用 Python 3.10 或更高版本并启用断言。实验只需标准库。每学一个构造子，都先画一棵树、预测一个结果，再运行脚本。然后构造一个应该失败的例子。

做笔记时可随时查阅[规则速查表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。接着学习[编译原理](../compilers/index_ZH.html)，了解实现怎样保持语法树的含义。
