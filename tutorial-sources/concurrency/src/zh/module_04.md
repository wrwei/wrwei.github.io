---
title: 这段调用历史符合队列语义吗？
part: 2
minutes: 55
needs: 先进先出队列、递归与排列
lead: 后调用的操作先返回。寻找一种既合法又尊重实时先后关系的顺序解释，判断这段历史是否正确。
goals:
  - 区分时间重叠与有先后约束的调用
  - 找出受锁保护的队列的线性化点
  - 用枚举检验短的完整历史
---

## 先规定顺序对象 {#contract}

使用初始为空的先进先出队列。`put(v)` 追加一个整数并返回成功。`poll()` 取出并返回首值，若队列为空则保持原状并返回 `None`。与[阻塞取出](module_03_ZH.html#shutdown)不同，轮询可以报告仍开放的队列为空。记录每次调用、响应及结果。这里所有调用均已完成，事件编号给出精确次序。

若能把操作排列成合法的顺序历史，保持每个返回值，并且只要 A 返回早于 B 开始就把 A 排在 B 前面，这段历史就**可线性化**。直观上，每次调用都在发起与响应之间的某一时刻生效。时间上重叠的调用之间没有这种实时先后约束，但返回值仍可能限制顺序。

## 后来的调用赶到前面 {#orders}

A 在事件 1 至 6 之间放入 4。B 在 2 至 3 之间放入 9。C 在 4 至 5 之间轮询。B 必须排在 C 之前，A 与二者都重叠。若 C 返回 4，顺序 ABC 合法。若返回 9，BCA 合法。返回空则不可能，因为 B 已经结束，且没有其他取出操作。

::: compute 列出各个返回值的所有解释
```python
from itertools import permutations

interval = {'A':(1,6), 'B':(2,3), 'C':(4,5)}
values = {'A':4, 'B':9}

def explains(order, answer):
    for i, first in enumerate(order):
        for later in order[i+1:]:
            if interval[later][1] < interval[first][0]:
                return False
    queue = []
    for call in order:
        if call in values:
            queue.append(values[call])
        elif (queue.pop(0) if queue else None) != answer:
            return False
    return True

for reply in [4, 9, None]:
    print(reply, [''.join(p) for p in permutations('ABC')
                  if explains(p, reply)])
```
```output
4 ['ABC']
9 ['BAC', 'BCA']
None []
```
内层检查排除这样的次序：排在后面的调用在前面的调用开始前就已返回。重放另行检验顺序规约。仅三次调用就有六种排列。对更长的轨迹，若必需的前驱尚未出现或结果不可能，就应及早剪枝。
:::

## 从一段历史到实现 {#point}

在单锁实现中，选择保护区内的追加、取出或判空时刻作为**线性化点**。互斥锁为这些点排序。归纳可知，每个点后的受保护列表都与顺序队列执行相同次数操作后的结果一致。每个点都在自己的调用区间内，因此顺序尊重所有不重叠约束。证明要求所有访问都遵守该规则。能否取得进展还要另行分析。

## 练习 {#exercises}

:::: exercise 实时先后边 {#ex-4-1} ★
若 C 在 B 返回前开始，并在 B 开始后结束，哪条边会消失？
::: solution nocheck
B 先于 C 这条边。两次调用会重叠，但具体返回值仍可能要求 B 先生效。
:::
::::

:::: exercise 数出见证 {#ex-4-2} ★★
多少种合法次序让 C 得到 9？逐一解释。
::: solution
BAC 和 BCA 都先放入 9。BAC 中 4 排在后面，BCA 中 4 在取出后才加入。
```check
same(len([p for p in ['ABC','BAC','BCA'] if p[0]=='B']),2)
```
:::
::::

:::: exercise 一次检查，两次取出 {#ex-4-3} ★★★
队列中只有 4，两次轮询重叠且都返回 4，没有其他操作。两种次序有可能成立吗？
::: solution nocheck
不可能。无论谁先执行都取走唯一的 4，第二次必须返回空。若观察和取出没有一起受保护，就可能出现这种错误。
:::
::::

## 自测 {#quiz}

```quiz
? 见证必须保持什么？
- [ ] 重叠调用的完成次序
- [x] 结果与不重叠调用的次序
- [ ] 相等的耗时
> 生效时刻可以早于延迟的响应。

? 空轮询可以在哪里生效？
- [x] 受保护地观察到空时
- [ ] 调用之前
- [ ] 调用之后
> 该观察位于调用区间内。

? 有限重放成功说明什么？
- [ ] 今后所有历史都正确。
- [ ] 线程不可能饥饿。
- [x] 这段历史存在解释。
> 其他调度仍需证明或另行分析。
```
