---
title: 页面置换与工作集
part: 2
minutes: 55
needs: 模块 4 的页号与驻留概念
lead: 给进程多一个页框，缺页次数反而可能增加吗？先复现一条出人意料的轨迹，再证明另一策略的保证。
goals:
  - 模拟先进先出与最近最少使用置换
  - 根据逐出次序解释为何页框增加后缺页次数反而上升
  - 利用集合包含关系证明容量保证
---

## 决定逐出谁 {#policy}

按需分页的进程开始时有 $k>0$ 个空页框。访问驻留页时命中。访问合法但未驻留的页时发生缺页，系统把该页装入空闲页框。若没有空闲页框，就先逐出一个驻留页。每次缺页计一次，假设页面只读、无预取、访问序列固定。此模型省略缺页处理时间以及写回修改页的成本。

**先进先出**（FIFO）逐出驻留时间最长的页，命中不改变到达次序。**最近最少使用**（LRU）逐出驻留页中最久没有被访问的页，命中会把它移到最新位置。为每次访存维护精确次序代价高，系统可以定期采样访问位来近似。

## 跟踪最老的页 {#anomaly}

::: example 多一个页框改变了队列 nocheck
按 FIFO 读取 1、2、3、4、1、2。三个页框时每次缺页，最终从旧到新为 4、1、2。四个页框时最后两次命中，次序仍为 1、2、3、4。随后请求 5，小内存逐出 4，大内存却逐出 1。下一次读 1 只有小内存命中。
:::

::: compute 比较两种容量和两种策略
```python
pages = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]

def faults(k, policy):
    if not isinstance(k, int) or k < 1 or policy not in ("FIFO", "LRU"):
        raise ValueError("Use a positive frame count and FIFO or LRU")
    queue = []
    trace = ''
    for page in pages:
        if page in queue:
            trace += 'H'
            if policy == 'FIFO':
                continue
            queue.remove(page)
        else:
            trace += 'F'
            if len(queue) == k:
                queue.pop(0)
        queue.append(page)
        assert len(set(queue)) == len(queue) <= k
    return trace, trace.count('F')

for policy in ['FIFO', 'LRU']:
    for k in [3, 4]:
        print(policy, k, faults(k, policy))
assert faults(3, 'FIFO')[1] < faults(4, 'FIFO')[1]
assert all(faults(k, 'LRU')[1] >= faults(k+1, 'LRU')[1] for k in range(1, 5))
```
```output
FIFO 3 ('FFFFFFFHHFFH', 9)
FIFO 4 ('FFFFHHFFFFFF', 10)
LRU 3 ('FFFFFFFHHFFF', 10)
LRU 4 ('FFFFHHFHHFFF', 8)
```
较小的 FIFO 队列一直保留 5 到最后一次访问。四个页框时，1 到 4 的连续缺页在下次重用 5 之前将它逐出。缺页从 9 次增加到 10 次，这就是 **Belady 异常**。
:::

::: widget name=fault-trace
停在第 7 次访问。FIFO 从三个页框增加到四个时发生什么变化？比较同一前缀下的 LRU，再运行到结束。
:::

## 对所有轨迹的证明 {#inclusion}

为便于证明，将图中的次序反过来。把至今见过的不同页面按最后访问时间从新到旧排列。任意前缀之后，$k$ 个页框的 LRU 保留前 $k$ 项，不足则全保留。初始均为空。一次访问把该页移到最前面，只有内存已满且未命中时才挤出原来的最后一页。这恰好等于先更新列表再截取前缀。

因此较小 LRU 驻留集总包含在较大的驻留集内。少页框时命中，多页框时也命中。这个**包含性**结论针对固定轨迹。**工作集**是最近一个时间窗口或访问窗口内访问过的不同页面的集合。若工作集大小经常超过容量，页面在重用前便被逐出，系统就可能把大部分时间花在处理缺页上，这种现象称为抖动。

## 练习 {#exercises}

:::: exercise 短窗口 {#ex-5-1} ★
最后五次访问的工作集是什么？
::: solution
访问依次为 1、2、3、4、5。尽管之前每页都用过，这个窗口仍包含五个不同的页。
```check
same(len(set([1,2,3,4,5])),5)
```
:::
::::

:::: exercise 再加一个页框 {#ex-5-2} ★★
五个页框下两种策略各缺页多少次？
::: solution nocheck
五个不同页面各缺页一次，不需要逐出，两种策略均为五次。
:::
::::

:::: exercise 比容量多一页的循环 {#ex-5-3} ★★★
按顺序循环访问 1 到 $k+1$ 页共十轮。求 $k$ 和 $k+1$ 个页框时的 LRU 缺页数。
::: solution nocheck
容量为 $k$ 时，每次重用之前都经过 $k$ 个不同的其他页，所需页已被挤出。全部 $10(k+1)$ 次访问都缺页。多一个页框便能在第一轮后保留整个循环，只缺页 $k+1$ 次。
:::
::::

## 自测 {#quiz}

```quiz
? 有多个驻留页时，若访问命中队首页面，哪种策略会改变队列次序？
- [ ] FIFO
- [ ] 都不改变
- [x] LRU
> 最近使用次序会考虑最新访问。

? 对固定轨迹，包含性意味着什么？
- [ ] 运行时间必然减半
- [x] 增加页框不会增加缺页数
- [ ] 所有缺页都消失
> 原有命中仍然命中。

? 哪项改动超出本模型？
- [x] 为逐出脏页额外计费
- [ ] 改变容量
- [ ] 从 FIFO 换成 LRU
> 这里的页面只读。
```
