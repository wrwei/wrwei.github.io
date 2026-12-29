---
title: 项目：重开借用服务台
part: 3
minutes: 80
needs: 事件模式、外连接与事务边界
lead: 办理借用时，第一次写入成功，第二次写入前却出了故障。重新打开数据库文件，查出每台相机目前由谁借用，连从未借出的相机也要列出。
goals:
  - 用约束表达未归还借用的不变式
  - 在两次写入间注入故障并验证回滚
  - 区分重开测试与崩溃恢复论证
---

## 确定可观察的结果 {#contract}

为两台设备实现借用服务。每次借用有唯一编号、设备、借用人和开始日期，归还后保留历史。每台设备至多有一行缺少归还日，允许当天归还。服务端检查借用编号是否为 SQLite 的 64 位有符号整数范围内的正整数。这里假设服务台按时间顺序处理事件，且不修改历史日期。为什么要在插入前检查编号？若给 `INTEGER PRIMARY KEY` 传入 NULL，SQLite 可以自行分配行号。检查任意补录的历史区间是否重叠需要更强的规则。

这次把可选的归还日直接放在借用记录上。在设备编号上建立**部分唯一索引**，只覆盖 `back IS NULL` 的行。同一相机若有两笔未归还的借用，同一个键就会在索引里出现两次。归还使这一行退出索引覆盖范围，表中仍保留该行。我们还要求通过本服务成功办理的每笔借用都有一条回执记录。

## 审计失败的交接 {#replay}

预测程序每次打印报表时，17 号机在谁手里。Ada 借走了这台相机，还没归还，Ben 就来借。等 Ada 归还后，服务台又没能为 Ben 开出回执，于是他再试一次。18 号机一直放在柜子里。

::: compute 在第一次写入后打断操作
```python
import sqlite3
from pathlib import Path
from tempfile import TemporaryDirectory

def connect(path):
    db = sqlite3.connect(path, isolation_level=None)
    db.execute('PRAGMA foreign_keys = ON')
    return db

def issue(db, number, who, day, fail=False):
    if type(number) is not int or not 1 <= number < 2**63:
        raise ValueError('invalid loan number')
    try:
        with db:
            db.execute('BEGIN')
            db.execute('INSERT INTO loan VALUES(?,17,?,?,NULL)',
                       (number, who, day))
            if fail:
                raise RuntimeError('receipt unavailable')
            db.execute('INSERT INTO receipt VALUES(?)', (number,))
    except (RuntimeError, sqlite3.IntegrityError):
        return False
    return True

def report(db):
    return db.execute('''SELECT u.id,l.who FROM unit u
        LEFT JOIN loan l ON l.item=u.id AND l.back IS NULL
        ORDER BY u.id''').fetchall()

with TemporaryDirectory() as tmp:
    path = Path(tmp) / 'desk.db'
    db = connect(path)
    db.executescript('''
    CREATE TABLE unit(id INTEGER PRIMARY KEY);
    INSERT INTO unit VALUES (17),(18);
    CREATE TABLE loan(id INTEGER PRIMARY KEY,
        item INTEGER NOT NULL REFERENCES unit(id),
        who TEXT NOT NULL, start INTEGER NOT NULL, back INTEGER,
        CHECK(typeof(start) = 'integer' AND start >= 1),
        CHECK(back IS NULL OR (typeof(back) = 'integer' AND back >= start)));
    CREATE UNIQUE INDEX active ON loan(item) WHERE back IS NULL;
    CREATE TABLE receipt(id INTEGER PRIMARY KEY REFERENCES loan(id));
    ''')
    issued = issue(db, 81, 'Ada', 1)
    assert issued
    issued = issue(db, 82, 'Ben', 2)
    assert not issued
    print(report(db))
    db.execute('UPDATE loan SET back=3 WHERE id=81 AND back IS NULL')
    issued = issue(db, 82, 'Ben', 4, True)
    assert not issued
    print(report(db))
    issued = issue(db, 82, 'Ben', 4)
    assert issued
    db.close()
    db = connect(path)
    print(report(db))
    assert db.execute('SELECT COUNT(*) FROM loan').fetchone() == (2,)
    assert db.execute('SELECT COUNT(*) FROM receipt').fetchone() == (2,)
    db.close()
```
```output
[(17, 'Ada'), (18, None)]
[(17, None), (18, None)]
[(17, 'Ben'), (18, None)]
```
违反完整性约束或模拟生成回执失败时，函数返回 `False`。其他异常会继续向调用者抛出，若有尚未结束的事务，则先回滚。第一次拒绝保护了 Ada 的借用。第二次撤销了一次已经执行成功的插入。未提交行被移除后，编号 82 可以重用。最后的连接保留了两台设备。外键只能保证有回执就有借用，反向保证依赖这个事务，还要求没有其他写入者绕过它。
:::

## 哪些数据留了下来？ {#recovery}

实验触发异常，退出 `with db` 代码块时回滚，然后正常关闭。要分析突然断电，另考虑一个简化的**预写日志**模型。已提交的更新可能尚未进入数据页。把改动过的数据页写入磁盘之前，必须先持久化相应的日志记录。这个模型还假设只有已提交的数据才会写入磁盘上的数据页，确认提交前相应日志已持久化，且每条重做记录都给出新值。重启后从已知检查点出发，按日志顺序重放已提交的更新。若日志依次写着“81 已还”、提交、“82 借出”，此后没有提交，就只恢复归还。按重放顺序用目标值覆盖，可以安全地重新执行整个重放过程。允许未提交页落盘的系统还得能撤销或隐藏这些改动。

## 提交审计记录 {#deliver}

让 `issue` 接受设备编号。增加归还操作，检查受影响的行数。提交数据库模式和查找缺失回执的查询，并列表对比以下四种情形的预期和实际结果。四种情形分别是重复借出、登记早于借出日的归还日期、重复归还和生成回执失败。指出哪些断言依赖服务端的逻辑。

## 练习 {#exercises}

:::: exercise 为什么有两行？ {#ex-7-1} ★
重开后，为什么历史里有两笔借用，报表却只有一个名字？
::: solution nocheck
81 保留在表中，归还日为 3。只有 82 满足连接条件。18 号机得到一条姓名为空的占位行。
:::
::::

:::: exercise 再次归还 {#ex-7-2} ★★
借用 n 尚未归还。写出在第 d 天归还的条件更新语句。用相同的合法输入执行两次会怎样？
::: solution nocheck
将 (d,n) 绑定给 `UPDATE loan SET back=? WHERE id=? AND back IS NULL`。首次更新移除在借索引项，第二次影响零行。应将这种情况与 CHECK 拒绝早于借出日的日期区分开来。
:::
::::

:::: exercise 找出审计缺口 {#ex-7-3} ★★★
其他写入者插入合法借用却没开回执。怎样查出它？先前的计数检查能定位到这一行吗？
::: solution nocheck
用 `SELECT id FROM loan l WHERE NOT EXISTS (SELECT 1 FROM receipt r WHERE r.id=l.id)`。在给定键与外键生效时，计数不一致能提示缺口，但要用查询才能列出缺失的编号。
:::
::::

## 自测 {#quiz}

```quiz
? 哪些行进入唯一索引？
- [ ] 所有历史借用
- [x] 没有归还日的借用
- [ ] 仅已归还的借用
> 索引谓词选出在借子集。

? 回执在提交前失败，哪笔借用会保留？
- [x] 只保留已登记归还的借用 81
- [ ] Ben 的在借记录
- [ ] 两笔在借记录
> 回滚撤销本事务的插入。

? 重开测试直接说明什么？
- [ ] 所有磁盘故障都能恢复。
- [ ] 引擎使用了简化日志算法。
- [x] 这里的已提交行在正常关闭后仍保留。
> 实验中没有真正断电。
```
