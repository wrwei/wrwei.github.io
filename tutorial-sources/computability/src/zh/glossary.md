---
title: 术语表
lead: 借助例子区分机器的运行行为与它接受的输入集合。
---

## 字与记忆 {#words}

| English | 中文 | 含义 |
| --- | --- | --- |
| Alphabet | 字母表 | 有限非空的符号集合 |
| Empty word | 空字 | 唯一的零长度序列 |
| Language | 语言 | 有限字的集合 |
| Regular language | 正则语言 | 有限自动机接受的语言 |
| Distinguishing suffix | 区分后缀 | 接在两个前缀之后，能使所得的两个字恰有一个属于该语言的后缀 |
| Configuration | 格局 | 计算在某一时刻的完整描述，包括存储内容和读写头的位置 |
| Invariant | 不变量 | 初始成立且由指定步骤保持的断言 |

## 关于机器的问题 {#problems}

| English | 中文 | 含义 |
| --- | --- | --- |
| Recogniser | 识别器 | 恰好接受成员，对其他输入可以永远运行 |
| Decider | 判定器 | 总会停机的识别器 |
| Dovetailing | 交错模拟 | 让每个仍活跃的计算持续有机会推进的安排 |
| Universal machine | 通用机 | 解释任意合法机器编码和相应输入的机器 |
| Mapping reduction | 映射归约 | 保持肯定和否定答案的全定义可计算翻译 |
| Extensional property | 外延性质 | 换成识别同一语言的另一台机器仍保持不变的性质 |
| Certificate | 证据 | 可供核查某项结论的有限数据 |
