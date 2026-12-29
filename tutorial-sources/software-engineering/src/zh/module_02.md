---
title: 由谁负责维护不变式
part: 1
minutes: 55
needs: 模块 1 与简单 Python 类
lead: 网页与自助终端都看到房间空闲。把最终决定和写入封装在两个客户端都必须使用的同一个操作中。
goals:
  - 分离预约策略、存储与展示
  - 找出必须具备原子性的操作
  - 编写同时检查响应和状态的契约测试
---

## 规则放在哪里？ {#responsibilities}

**模块边界**把一起变化的决策放在一起，隐藏调用者不必处理的细节。日历适配器把本地日期和时间转换为时段编号。预约策略决定返回 `invalid`、`busy` 还是 `accepted`。存储模块管理已保存的区间。适配器可以改变显示格式而不改策略。更换存储引擎也应保持相同的可观察结果。

先写出单间排练室的**不变式**。每个已存区间都满足 R1，任意两个已存区间都不重叠。空预约列表满足两条约束。从合法状态出发，拒绝请求不会破坏不变式。接受时，只要新区间合法，且与插入时仍存在的每个区间都不相交，就保持不变式。最后这个条件指出了设计可能失效的位置。

## 写代码前先跟踪一次交错执行 {#race}

::: example 两次都检查成功 nocheck
客户端 A 对空列表检查 $[4,7)$。B 也对同一空列表检查 $[5,6)$。A 插入，随后 B 按过期的判断插入。双方都按规定先检查再插入，最终状态却违反 R2。即使单次读写都可靠，仍可能发生这种交错执行。
:::

公开具有**原子性**约定的 `reserve(s,e)`。从外部看，并发请求都应像是在调用到返回之间的某一时刻生效。空闲查询仍可用于展示，但写入时必须重新确认是否空闲。

## 替换存储实现 {#contract}

::: compute 对空房间应用一组契约测试
```python
from threading import Lock

def decide(rows, s, e):
    if type(s) is not int or type(e) is not int or not 0 <= s < e <= 48:
        return "invalid"
    if any(max(s, a) < min(e, b) for a, b in rows):
        return "busy"
    return "accepted"

class Room:
    def __init__(self):
        self._rows = []
        self._lock = Lock()

    def reserve(self, s, e):
        with self._lock:
            status = decide(self._rows, s, e)
            if status == "accepted":
                self._rows.append((s, e))
            return status

    def snapshot(self):
        with self._lock:
            return tuple(sorted(self._rows))

def contract(room):
    assert room.snapshot() == ()
    for pair, want in [((10,14),"accepted"), ((14,16),"accepted"),
                       ((11,12),"busy"), ((3,3),"invalid")]:
        before = room.snapshot()
        got = room.reserve(*pair)
        after = room.snapshot()
        expected = before + (pair,) if want == "accepted" else before
        assert got == want and after == tuple(sorted(expected))
        print(got, after)

contract(Room())
```
```output
accepted ((10, 14),)
accepted ((10, 14), (14, 16))
busy ((10, 14), (14, 16))
invalid ((10, 14), (14, 16))
```
快照是一个不可变的元组，每个元素都是一个整数对。调用者无法借此追加未经检查的预约。排序也是读取约定的一部分。测试在每次调用后检查状态，从而验证 R3。数据库实现也可以在全新数据库上运行同一契约测试。
:::

这把锁使同一进程中共享**同一对象**且遵守接口的线程串行访问。每次读取快照也使用这把锁。两个独立进程各用各的锁时没有这项保证。顺序契约测试无法证明线程安全，去掉锁后仍会通过。并发测试与审查受保护区域各有用途。

## 练习 {#exercises}

:::: exercise 隔离展示变化 {#ex-2-1} ★
终端要显示中文，网页要显示英文。哪一部分应把 `busy` 转换成相应的提示语？
::: solution nocheck
展示适配器知道读者的语言。策略与契约测试应保留稳定的状态码。
:::
::::

:::: exercise 找出不安全的边界 {#ex-2-2} ★★
开发者分别给 `decide` 和 `append` 加锁。两个重叠请求还能同时成功吗？
::: solution nocheck
可以。两次检查都可能在任何一次追加之前分别获得并释放锁。应从检查开始一直持有同一把锁，直到完成判断及可能的插入。
:::
::::

:::: exercise 检查两种串行次序 {#ex-2-3} ★★★
在空房间上执行例子中的重叠请求 A 和 B。按客户端顺序 $(A,B)$，允许哪些响应组合？什么额外观察能约束次序？
::: solution nocheck
若两次调用在时间上重叠，`(accepted, busy)` 和 `(busy, accepted)` 都有可能。若 A 在 B 开始之前已返回，就只有第一种次序符合实际时间。还要验证快照只包含获准预约的区间。
:::
::::

## 自测题 {#quiz}

```quiz
? 初始时什么成立？
- [x] 空列表对已存预约满足 R1 与 R2。
- [ ] 所有请求都合法。
- [ ] 下次写入一定成功。
> 没有不合法或相互重叠的已存区间。

? 哪些步骤必须在持有同一把锁期间一起完成？
- [ ] 排版网页
- [x] 最终检查与插入的整体
- [ ] 把标签翻译成中文
> 过期的检查无法保证写入合法。

? 逐个执行这组测试调用，无法暴露哪种故障？
- [ ] 错误响应码
- [ ] 拒绝后列表发生变化
- [x] 两个客户端都在对方插入前通过检查
> 它的调用在时间上从不重叠。
```
