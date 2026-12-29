---
title: Glossary
lead: Read a term alongside the object it describes. A binding can belong to syntax, an environment or a typing context.
---

## Syntax and evaluation {#syntax}

| English | 中文 | Meaning |
| --- | --- | --- |
| Abstract syntax | 抽象语法 | Tree structure after grouping has been resolved |
| Abstraction | 抽象 | Function syntax with a parameter and a body |
| Application | 应用 | Expression calling one expression with another |
| Free occurrence | 自由出现 | Use of a name without an enclosing binder for it |
| Capture | 捕获 | A free occurrence becomes bound during insertion |
| Closure | 闭包 | Function body and parameter paired with the saved environment |
| Lexical scope | 词法作用域 | Source nesting determines which binder an occurrence uses |
| Small step | 小步 | One transition between expressions |
| Big step | 大步 | Judgement relating an expression and environment to a result |

## Safety {#safety}

| English | 中文 | Meaning |
| --- | --- | --- |
| Typing context | 类型上下文 | Assumptions about the types of free names |
| Product type | 积类型 | Type of an ordered pair of specified component types |
| Canonical forms | 典范形式 | Possible shapes of a value with a given type |
| Progress | 进展性 | A closed well-typed term is a value or can step |
| Preservation | 保持性 | A step keeps the assigned type under the theorem's hypotheses |
| Stuck term | 卡住的项 | Non-value with no available step |
