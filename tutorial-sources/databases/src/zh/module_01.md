---
title: 借的是哪台相机？
part: 1
minutes: 45
needs: 计算机科学基础模块 12 中的表与简单查询
lead: 两台相机型号相同，事后工作人员又更正了一位借用人的姓名。服务台能否在不改写历史的前提下查出每次借走的是哪台相机？
goals:
  - 准确描述一行记录代表的事实
  - 区分候选键、引用关系与业务规则
  - 检验数据库模式能拒绝哪些无效借用记录
---

## 先确定每行代表什么 {#facts}

器材服务台有两台型号为 M5 的相机。Ada 周一借走 17 号机，周二归还。Ben 周五又借了同一台。只记 M5 和 Ada，既无法确定该归还哪一台，也不知道是哪天借出的。选择列之前，先把“一行记录的是……”这句话补全。

| 关系 | 每行记录的事实 | 示例 |
| --- | --- | --- |
| Unit | 一件实物及其当前型号 | (17, M5) |
| Loan | 一次借出事件，含借用人和日期 | (81, 17, Ada, 1) |
| Return | 一次借用至多对应一次归还 | (81, 2) |

日期用同一日历上的整数天数表示。**模式**规定行的结构及其约束，**实例**是某个时刻的数据。数学模型中的关系是元组的集合。若没有相应约束，SQL 表允许出现重复行。这里行的顺序没有意义。

## 更正数据后，怎样认出原记录？ {#identity}

**候选键**是在每个合法实例中都能唯一标识一行的最小列集。这里的最小是指去掉其中任何一列就失去保证。选一个候选键作为**主键**。即使工作人员更正了 Ada 的姓名，借用编号仍是 81。如果同一台相机一天内借出两次，连（设备编号，日期）也会重复。要把今天恰好没有重复的列作为键，还得有长期有效的规则。

**外键**要求指定的引用在被引用表中有对应的键。再规定设备编号非空，就能保证每次借用都指向一件已有的设备。同一设备可以有任意多条历史借用记录。归还表以借用编号同时作为主键和外键，因此已有的一次借用可以对应零条或一条归还记录。

## 让数据库拒绝一行记录 {#constraints}

::: compute 尝试一次合法插入和五次非法插入
```python
import sqlite3

db = sqlite3.connect(':memory:')
db.execute('PRAGMA foreign_keys = ON')
db.executescript('''
CREATE TABLE unit(id INTEGER PRIMARY KEY, model TEXT NOT NULL);
CREATE TABLE loan(id INTEGER PRIMARY KEY,
    item INTEGER NOT NULL REFERENCES unit(id),
    who TEXT NOT NULL, day INTEGER NOT NULL,
    CHECK(typeof(day) = 'integer' AND day >= 1));
INSERT INTO unit VALUES(17, 'M5');
''')
for row in [(81,17,'Ada',1), (81,17,'Ben',5),
            (82,18,'Ben',5), (83,17,'Ben',0),
            (84,17,'Ben',1.5), (85,17,'Ben','bad')]:
    try:
        db.execute('INSERT INTO loan VALUES(?,?,?,?)', row)
        print(row[0], 'accepted')
    except sqlite3.IntegrityError:
        print(row[0], 'rejected')
assert db.execute('SELECT COUNT(*) FROM loan').fetchone() == (1,)
```
```output
81 accepted
81 rejected
82 rejected
83 rejected
84 rejected
85 rejected
```
第二次插入的主键重复，第三次引用了不存在的相机，最后三次的日期都不合法。在普通的 SQLite 表中，即使把列声明为 `INTEGER`，某些值仍会以实数或文本的形式存储。`typeof(day)` 检查实际存储的类型，`day >= 1` 则排除零和负数。实验通过占位符绑定数据，并在这个连接上显式启用了外键检查。
:::

::: pitfall
不录入 Ada 的归还记录，试着插入 (82,17,'Ben',5)。上面的检查全部通过。“每件设备至多有一笔未归还的借用”涉及多行，还要检查是否缺少归还记录。[项目](module_07_ZH.html)会实现这条规则。
:::

## 练习 {#exercises}

:::: exercise 一机两次借用 {#ex-1-1} ★
用编号 81 和 82 写出故事中的两行 Loan。几行 Unit 描述 17 号机？
::: solution nocheck
(81,17,Ada,1) 和 (82,17,Ben,5) 都引用同一行设备记录。发生新事件并没有增加实物。
:::
::::

:::: exercise 过大的键 {#ex-1-2} ★★
若借用编号唯一，（借用编号，设备编号）是候选键吗？
::: solution nocheck
它能标识一行，却不满足最小性。去掉设备编号还有唯一的借用编号。能标识一行的列集称为超键。
:::
::::

:::: exercise 不可能的历史 {#ex-1-3} ★★★
为借用 81 增加一条第 0 天的归还记录。仅靠借用编号上的主键和外键能阻止它吗？还要检查哪里？
::: solution nocheck
被引用的借用存在，编号在归还表中尚未用过。应在同一事务中比较归还日与对应借出日。还要约束日后修改借出日的操作，否则原本合法的历史也可能失效。
:::
::::

## 自测 {#quiz}

```quiz
? 更正姓名后，什么仍能标识同一次借用？
- [ ] 型号
- [x] 借用编号
- [ ] 借用人姓名
> 一次借用保留原事件编号。

? 什么能阻止引用不存在的 18 号机？
- [x] 生效的外键约束
- [ ] 正的日期编号
- [ ] 仅靠唯一的借用编号
> 引用必须能匹配到一件设备。

? Ada 借走 17 号机后，哪一行仍可能通过检查？
- [ ] (81,17,Ben,5)
- [ ] (82,18,Ben,5)
- [x] (82,17,Ben,5)
> 当前模式允许同一设备再次借出。
```
