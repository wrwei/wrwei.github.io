---
title: 项目：发布排练室预约服务
part: 3
minutes: 85
needs: 模块 1–6 与基础 SQL
lead: 明天就要排练，社团还没有收到确认，服务刚刚重启。构建可复现的测试，说明重试能否保持原来的决定。
goals:
  - 用已存记录和可执行测试逐项验证需求
  - 在提交前注入故障，在提交后丢弃响应
  - 给出明确说明局限性的发布建议
---

## 围绕待测情景设计 {#scope}

为单间排练室、单日、单个客户端标识空间构建原型。请求标识必须是能以 UTF-8 编码的非空字符串，时段边界必须是能用 SQLite 有符号 64 位整数表示的整数。其他输入形式在进入存储模块前拒绝。首次请求的整数边界若不满足 $0\le s<e\le48$，则记录 `invalid` 响应。已出现的标识优先按 R4 判定是重放还是冲突。在测试数据库的整个生命期内都保留回执。

对新标识，若接受请求则同时写入预约和回执，若返回 `busy` 或 `invalid` 则只写入回执。重放结果或返回 `conflict` 时，两张表都不变。在查找之前显式开启写事务，以免遵守协议的写入方都看到房间空闲并先后插入。另一个写入方可能需要等待或收到存储错误。应把存储错误与真正表示房间被占用的 `busy` 区分开。

## 在提交点两侧注入故障 {#test}

::: example 预测每次重新连接后能查到什么 nocheck
插入预约 A 后、写入回执前制造故障。回滚应删除预约。重试 A，提交两条记录，再丢弃响应。重新打开文件后再次重试 A。应返回原来的成功结果且不重复预约。另一条重叠请求 B 应得到 `busy`。
:::

::: compute 在临时目录中进行发布演练
```python
import sqlite3
from pathlib import Path
from tempfile import TemporaryDirectory
from contextlib import closing

def open_room(path):
    if hasattr(sqlite3, "LEGACY_TRANSACTION_CONTROL"):
        return sqlite3.connect(path, autocommit=True)
    return sqlite3.connect(path, isolation_level=None)

def reserve(db, key, s, e, fail=False):
    if type(key) is not str or not key or any(
        type(v) is not int or not -(2**63) <= v < 2**63 for v in (s,e)
    ):
        raise ValueError("bad request shape")
    key.encode("utf-8")
    db.execute("BEGIN IMMEDIATE")
    try:
        row = db.execute(
            "SELECT s,e,status FROM receipt WHERE id=?", (key,)
        ).fetchone()
        if row is not None:
            result = row[2] if row[:2] == (s,e) else "conflict"
        else:
            if not 0 <= s < e <= 48:
                result = "invalid"
            elif db.execute(
                "SELECT 1 FROM booking WHERE s < ? AND e > ? LIMIT 1",
                (e, s)
            ).fetchone():
                result = "busy"
            else:
                result = "accepted"
                db.execute("INSERT INTO booking VALUES(?,?,?)", (key,s,e))
                if fail:
                    raise RuntimeError("interrupted")
            db.execute("INSERT INTO receipt VALUES(?,?,?,?)",
                       (key,s,e,result))
        db.execute("COMMIT")
        return result
    except BaseException:
        if db.in_transaction:
            db.execute("ROLLBACK")
        raise

def report(db, expected):
    rows = db.execute("SELECT * FROM booking ORDER BY s").fetchall()
    records = db.execute("SELECT * FROM receipt ORDER BY id").fetchall()
    assert all(type(s) is int and type(e) is int and 0 <= s < e <= 48
               for _, s, e in rows)
    assert all(x[2] <= y[1] for x,y in zip(rows,rows[1:]))
    assert set(rows) == {(k,s,e) for k,s,e,r in records if r == "accepted"}
    print(rows, len(records))
    assert records == expected

with TemporaryDirectory() as tmp:
    path = Path(tmp) / "room.db"
    with closing(open_room(path)) as db:
        db.execute("CREATE TABLE booking(id TEXT PRIMARY KEY,s INT,e INT)")
        db.execute("CREATE TABLE receipt(id TEXT PRIMARY KEY,s INT,e INT,status TEXT)")
        try:
            reserve(db, "A", 10, 14, fail=True)
        except RuntimeError as error:
            assert not db.in_transaction
            print(error)
        else:
            raise AssertionError("fault was not reached")
    with closing(open_room(path)) as db:
        report(db, [])
        reserve(db, "A", 10, 14)
    with closing(open_room(path)) as db:
        report(db, [("A", 10, 14, "accepted")])
        for key,s,e,want in [
            ("A",10,14,"accepted"), ("A",14,16,"conflict"),
            ("B",11,12,"busy"), ("C",14,16,"accepted"),
            ("D",15,15,"invalid"), ("B",11,12,"busy")
        ]:
            got = reserve(db, key, s, e)
            print(key, got)
            assert got == want
        report(db, [("A", 10, 14, "accepted"), ("B", 11, 12, "busy"),
                    ("C", 14, 16, "accepted"), ("D", 15, 15, "invalid")])
```
```output
interrupted
[] 0
[('A', 10, 14)] 1
A accepted
A conflict
B busy
C accepted
D invalid
B busy
[('A', 10, 14), ('C', 14, 16)] 4
```
这里由显式 SQL 语句控制事务。对已存区间 $[a,b)$，SQL 条件读作 $a<e$ 且 $b>s$。这就是模块 3 中证明等价的重叠规则。报告按起点排序。如果每个终点都不大于下一个起点，它也不大于此后任何起点，因此只检查相邻行即可。`report` 中的集合比较双向检查了成功回执与预约的对应关系。最后的断言还核对了四张回执的原始参数和处理结果。
:::

## 什么证据足以支持发布？ {#evidence}

| 主张 | 演练所得证据 | 剩余风险 |
| --- | --- | --- |
| R1 和 R2 | D 不合法，B 重叠，C 在边界相接 | 客户端可能把实际时间换算成错误的时段编号 |
| R3 | 回滚后状态为空，最终有两个已接受区间 | 直接写数据库可能绕过服务 |
| R4 | 重新打开数据库后的重试和参数变更后的冲突 | 多个客户端标识空间需要不同的键 |

这些证据支持受控演示。练习模拟了异常和结果丢失，没有切断电源、施加负载、测量耗时或运行并发客户端。扩大范围前应运行双写入方测试、检查客户端的时间转换、在已提交记录的副本上演练恢复，并设定模块 6 中的监控阈值。提交脚本、测试结果和发布建议，并说明哪些条件尚未满足。

## 练习 {#exercises}

:::: exercise 统计回执 {#ex-7-1} ★
最后哪些请求标识有已存结果？为什么没有为冲突另存一行？
::: solution nocheck
A 和 C 为 `accepted`，B 为 `busy`，D 为 `invalid`。改变 A 的参数不能覆盖或重复 A 的原回执。
:::
::::

:::: exercise 反推 SQL 条件 {#ex-7-2} ★★
若把第一个比较改为 `s <= ?`，已有 $[10,14)$ 时，什么新请求会出错？
::: solution nocheck
试 $[8,10)$。已存起点 10 会错误地通过与新终点 10 的比较。另一项比较也成立，于是相邻预约被拒绝。
:::
::::

:::: exercise 设计并发测试 {#ex-7-3} ★★★
两个调用者使用不同的请求标识，同时向尚无预约的房间提交相同的合法预约。设计一项测试，考虑数据库暂时被占用的情况。
::: solution nocheck
分别建立到同一数据库文件的两个连接，用同步屏障让双方同时发起请求。若遇到暂时锁冲突，沿用原标识在限定次数内重试。若两次都完成，要求一次 `accepted`、一次 `busy`、一条预约和两张回执。重试耗尽应记为可用性失败，不能视为安全性测试通过。交换启动顺序重复测试。
:::
::::

## 自测题 {#quiz}

```quiz
? 哪项操作模拟响应丢失？
- [ ] 删除表
- [x] 丢弃已提交事务返回的值
- [ ] 回滚未完成事务
> 已提交的事实仍然存在。

? 注入提交前异常后应看到什么？
- [x] 没有 A 的预约或回执
- [ ] 只有预约没有回执
- [ ] 只有成功回执
> 回滚消除未提交的写入。

? 哪一条结论有证据支持？
- [ ] 所有断电都安全。
- [ ] 所有请求都达到时限要求。
- [x] 已演练的操作序列得到了预期结果。
> 这里只观察了列出的操作序列。
```
