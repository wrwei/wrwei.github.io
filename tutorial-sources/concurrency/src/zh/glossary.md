---
title: 并发术语表
lead: 辨清每项保证回答的问题。
---

## 共享状态 {#sharing}

| English | 中文 | 含义 |
| --- | --- | --- |
| Atomic step | 原子步骤 | 模型中不可分割的状态迁移 |
| Interleaving | 交错执行 | 遵守规定次序的步骤合并 |
| Mutex | 互斥锁 | 同一时刻至多由一个线程持有的锁 |
| Condition variable | 条件变量 | 等待时释放互斥锁，在重新检查共享状态前再次获取锁的机制 |
| Deadlock | 死锁 | 一组线程各自在等待某个动作，而能执行该动作的线程也被阻塞在这一组中 |
| Starvation | 饥饿 | 某个参与者一直得不到进展机会 |

## 正确性与代价 {#reasoning}

| English | 中文 | 含义 |
| --- | --- | --- |
| Linearisation point | 线性化点 | 调用期间代表操作生效的时刻 |
| Compare-and-swap | 比较并交换 | 以旧值匹配为条件的原子更新 |
| Lock-free | 无锁 | 即使个别参与者停滞，系统整体仍能进展 |
| Barrier | 屏障 | 要求组内全体到达才能继续的位置 |
| Span | 跨度 | 最长依赖操作链的长度 |
| Exclusive scan | 排他扫描 | 不含当前元素的前缀计算 |
