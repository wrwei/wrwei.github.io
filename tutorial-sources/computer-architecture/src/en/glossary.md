---
title: Glossary
lead: Locate each term in a circuit, program or timing model.
---

## Bits and state {#state}

| English | 中文 | Meaning |
| --- | --- | --- |
| Carry | 进位 | Extra bit of the unsigned sum |
| Two’s complement | 补码 | Signed representation with a negative leading weight |
| Register | 寄存器 | Clocked storage for a word of state |
| ISA | 指令集体系结构 | Software-visible machine operations and state |
| Opcode | 操作码 | Instruction field selecting the operation |
| Program counter | 程序计数器 | Address of the next instruction in the sequential model |

## Performance {#performance}

| English | 中文 | Meaning |
| --- | --- | --- |
| Latency | 延迟 | Time from one request to its completion |
| Throughput | 吞吐率 | Amount completed per unit time |
| CPI | 每条指令的平均周期数 | Total cycles divided by the number of retired instructions |
| Forwarding | 旁路转发 | Supplying a result directly to a consumer before register writeback |
| Cache line | 缓存行 | Storage for a memory block and associated information |
| Direct mapping | 直接映射 | Each memory block has exactly one possible cache line |
| Associativity | 相联度 | Number of ways per set |
| SIMD | 单指令多数据 | One instruction operating across multiple lanes |
| Arithmetic intensity | 算术强度 | Useful operations divided by bytes moved across a specified boundary |
