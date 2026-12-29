---
title: Glossary
lead: Use the distinction between a resource and a reference to it.
---

## Execution and waiting {#execution}

| English | 中文 | Meaning |
| --- | --- | --- |
| Process | 进程 | Execution environment with an address space and resource references |
| Thread | 线程 | Stream of execution with saved register state |
| System call | 系统调用 | Controlled request for a kernel service |
| Context switch | 上下文切换 | Saving one execution context and restoring another |
| Ready | 就绪 | Eligible to run when scheduled |
| Blocked | 阻塞 | Unable to run until an event occurs |
| Mutex | 互斥锁 | Lock granting one holder exclusive access |
| Condition variable | 条件变量 | Wait mechanism paired with a lock and a predicate over shared state |

## Memory and files {#resources}

| English | 中文 | Meaning |
| --- | --- | --- |
| Page fault | 缺页异常 | Here, an exception raised when a valid page is absent from memory |
| Page frame | 页框 | Physical storage for one page |
| TLB | 快表 | Cache of address translations and access information |
| Working set | 工作集 | Distinct pages referenced in a chosen recent window |
| File descriptor | 文件描述符 | Integer selecting an entry in a process-local table |
| Open file description | 打开文件描述 | Object holding a file offset that multiple descriptors may share |
| Inode | 索引结点 | Record of a file’s metadata and block locations |
| Redo log | 重做日志 | Durable description of changes sufficient to finish a committed update |
