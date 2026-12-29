---
title: Glossary
lead: Match each compiler term with the decision it helps you make.
---

## Read the source {#source}

| English | 中文 | Meaning |
| --- | --- | --- |
| Token | 词法单元 | A classified fragment of input with an original spelling |
| Span | 源代码区间 | Start and exclusive end of the source fragment |
| Lookahead | 向前看 | Inspecting upcoming tokens before choosing a production |
| Precedence | 优先级 | Which operator binds more tightly |
| Associativity | 结合性 | How a sequence at equal precedence groups |
| Recursive descent | 递归下降 | Parsing by procedures that consume grammatical constructs |
| Symbol table | 符号表 | Map connecting a visible name to its declaration |
| Shadowing | 遮蔽 | An inner declaration temporarily hides a same-named outer one |

## Choose instructions {#target}

| English | 中文 | Meaning |
| --- | --- | --- |
| Intermediate representation | 中间表示 | Language exchanged between compiler passes |
| Basic block | 基本块 | Single-entry sequence of instructions with control leaving only at the end |
| Dominance | 支配关系 | A dominates B if every path from the entry to B passes through A |
| Phi instruction | φ 指令 | Selects a value by the incoming control-flow edge |
| Liveness | 活跃性 | Possible use of the current value before it is replaced |
| Spilling | 寄存器溢出处理 | Saving a live value to memory to free a register |
| Backpatching | 回填 | Filling in a reserved jump after its target becomes known |
