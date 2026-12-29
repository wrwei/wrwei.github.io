---
title: 术语表
lead: 区分描述、运行以及它们定义的语言。
---

## 字与机器 {#finite}

| English | 中文 | 含义 |
| --- | --- | --- |
| Alphabet | 字母表 | 有限非空的符号集合 |
| Empty word | 空字 | 唯一长度为零的字 |
| Language | 语言 | 字的集合 |
| Silent closure | 空迁移闭包 | 只经过空迁移能到达的所有状态，允许零步 |
| Regular language | 正则语言 | 有限自动机接受的语言 |
| Distinguishing suffix | 区分后缀 | 从两个状态出发读完后，使两者接受判定不同的后缀 |

## 文法与分析 {#syntax}

| English | 中文 | 含义 |
| --- | --- | --- |
| Production | 产生式 | 替换非终结符的规则 |
| Sentential form | 句型 | 由开始符号推导的文法符号串 |
| Ambiguity | 二义性 | 某个字在给定文法中有多棵分析树 |
| Pushdown automaton | 下推自动机 | 带栈的有限控制器 |
| Nullable | 可空 | 能推导出空字 |
| Span | 区间 | 两个边界之间的子串 |
