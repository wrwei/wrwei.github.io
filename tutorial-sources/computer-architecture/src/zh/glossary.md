---
title: 术语表
lead: 把每个术语放回电路、程序或计时模型中理解。
---

## 位与状态 {#state}

| English | 中文 | 含义 |
| --- | --- | --- |
| Carry | 进位 | 无符号和多出来的高位 |
| Two’s complement | 补码 | 最高位权值为负的有符号表示法 |
| Register | 寄存器 | 按时钟保存一个状态字的部件 |
| ISA | 指令集体系结构 | 软件可见的机器操作和状态 |
| Opcode | 操作码 | 指定操作的指令字段 |
| Program counter | 程序计数器 | 顺序模型中下一条指令的地址 |

## 性能 {#performance}

| English | 中文 | 含义 |
| --- | --- | --- |
| Latency | 延迟 | 单次请求从发出到完成的时间 |
| Throughput | 吞吐率 | 单位时间内完成的工作量 |
| CPI | 每条指令的平均周期数 | 总周期数除以已提交的指令数 |
| Forwarding | 旁路转发 | 寄存器写回前直接把结果送给使用者 |
| Cache line | 缓存行 | 容纳一个内存块和相关信息的位置 |
| Direct mapping | 直接映射 | 每个内存块只能映射到一条指定的缓存行 |
| Associativity | 相联度 | 每组的路数 |
| SIMD | 单指令多数据 | 一条指令并行操作多个通道 |
| Arithmetic intensity | 算术强度 | 有效运算数除以跨指定边界的字节数 |
