---
title: 术语表
lead: 把每个编译术语与它帮助解决的问题联系起来。
---

## 读取源程序 {#source}

| English | 中文 | 含义 |
| --- | --- | --- |
| Token | 词法单元 | 带类别与原始拼写的输入片段 |
| Span | 源代码区间 | 源代码片段的起止偏移量，含起点、不含终点 |
| Lookahead | 向前看 | 选择产生式前预先查看后续词法单元 |
| Precedence | 优先级 | 决定哪个运算符结合得更紧 |
| Associativity | 结合性 | 决定同优先级运算如何分组 |
| Recursive descent | 递归下降 | 用过程逐层读入各个语法构造的分析方法 |
| Symbol table | 符号表 | 把可见名字关联到其声明的映射 |
| Shadowing | 遮蔽 | 内层声明暂时隐藏同名外层声明 |

## 选择指令 {#target}

| English | 中文 | 含义 |
| --- | --- | --- |
| Intermediate representation | 中间表示 | 编译器各趟之间交换信息所用的语言 |
| Basic block | 基本块 | 只能从首条指令进入、从末尾离开的顺序指令序列 |
| Dominance | 支配关系 | 若从入口到 B 的每条路径都经过 A，则 A 支配 B |
| Phi instruction | φ 指令 | 按控制流的传入边选择值 |
| Liveness | 活跃性 | 当前值被替换前仍可能被使用 |
| Spilling | 寄存器溢出处理 | 将活跃值暂存到内存以释放寄存器 |
| Backpatching | 回填 | 确定跳转目标后，将其填入预留的指令位置 |
