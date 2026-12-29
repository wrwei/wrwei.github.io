---
title: 术语表
lead: 结合所描述的对象理解术语。绑定可以出现在语法、环境或类型上下文中。
---

## 语法与求值 {#syntax}

| English | 中文 | 含义 |
| --- | --- | --- |
| Abstract syntax | 抽象语法 | 确定分组后得到的树结构 |
| Abstraction | 抽象 | 含参数和函数体的函数语法 |
| Application | 应用 | 把一个表达式作为实参传给另一个表达式 |
| Free occurrence | 自由出现 | 没有被外围绑定结构绑定的名字出现 |
| Capture | 捕获 | 插入项时某个自由出现变成绑定出现 |
| Closure | 闭包 | 函数体、参数和保存的环境组成的整体 |
| Lexical scope | 词法作用域 | 由源程序的嵌套关系决定名字由谁绑定 |
| Small step | 小步 | 表达式之间的一次迁移 |
| Big step | 大步 | 把表达式和环境与结果联系起来的判断 |

## 安全性 {#safety}

| English | 中文 | 含义 |
| --- | --- | --- |
| Typing context | 类型上下文 | 关于自由名字类型的假设 |
| Product type | 积类型 | 指定两项分量类型的有序对类型 |
| Canonical forms | 典范形式 | 具有指定类型的值可能具有的形式 |
| Progress | 进展性 | 类型正确的闭项是值或能迈步 |
| Preservation | 保持性 | 在定理假设下迈步保持原类型 |
| Stuck term | 卡住的项 | 不是值且不能迈步的项 |
