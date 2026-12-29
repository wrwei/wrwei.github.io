---
title: Glossary
lead: Use the examples to distinguish what a machine does from the set of inputs it accepts.
---

## Words and memory {#words}

| English | 中文 | Meaning |
| --- | --- | --- |
| Alphabet | 字母表 | Finite nonempty set of symbols |
| Empty word | 空字 | Unique sequence of length zero |
| Language | 语言 | Set of finite words |
| Regular language | 正则语言 | Language accepted by a finite automaton |
| Distinguishing suffix | 区分后缀 | Common continuation giving different membership answers |
| Configuration | 格局 | Complete instantaneous state of a computation, including memory and head position |
| Invariant | 不变量 | Claim true initially and preserved by the specified steps |

## Problems about machines {#problems}

| English | 中文 | Meaning |
| --- | --- | --- |
| Recogniser | 识别器 | Accepts exactly the members, possibly running forever on other inputs |
| Decider | 判定器 | Recogniser that always halts |
| Dovetailing | 交错模拟 | Schedule giving each active computation continued opportunities to progress |
| Universal machine | 通用机 | Interpreter of arbitrary valid encoded machines and their inputs |
| Mapping reduction | 映射归约 | Total computable translation preserving yes and no answers |
| Extensional property | 外延性质 | Property unchanged by replacing a recogniser with another for the same language |
| Certificate | 证据 | Finite data that allow a claimed result to be verified |
