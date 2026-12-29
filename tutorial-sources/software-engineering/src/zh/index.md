---
title: 软件工程
lead: 围绕一个预约服务，从有争议的需求走到经过测试的发布演练。判断团队每次变更都需要哪些证据。
---

## 一个房间，两份时间冲突的申请 {#start}

一个社团想在上一条预约结束时立刻使用房间。另一个社团在响应丢失后重试。哪些结果可以接受？团队怎样知道改动有没有破坏约定？你将编写验收条件、划分模块边界、测试不同实现、迁移旧记录并检查发布证据。

预备知识为 [Python 函数](../cs/module_03_ZH.html)和 [SQL 基础](../cs/module_12_ZH.html)。[Git 与 GitHub](../git/index_ZH.html)介绍协作操作，[面向对象设计](../ood/index_ZH.html)讲解类与职责。本课程跟踪一次变更如何跨越接口、记录和发布过程。

<!-- modules -->

## 整理评审材料 {#practice}

使用支持 SQLite 的 Python 3.10 或更高版本运行[七个 Python 实验](software-engineering-code.zip)，保持断言开启。所有示例都用标准库在本地运行。为每项需求记录一个边界示例、一种可复现的故障，以及可以改变判断的证据。最后的练习使用临时数据库。

请把[决策规则](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)放在手边。接着学习[数据库](../databases/index_ZH.html)和[分布式系统](../distributed-systems/index_ZH.html)，深入了解事务边界与重试。
