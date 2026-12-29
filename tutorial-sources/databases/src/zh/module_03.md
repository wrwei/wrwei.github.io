---
title: 逐台统计相机的借用次数
part: 2
minutes: 55
needs: 模块 1 和 2 中的键与连接
lead: 服务台要给每台相机列出一行，从未借出的也要写上零。逐行追踪连接结果，看看两份看似合理的报表为何不同。
goals:
  - 预测连接中各行的重复次数
  - 按日期筛选时保留未匹配的行
  - 在汇总和不存在性判断中处理缺失值
---

## 追踪重复行 {#bags}

选择保留满足条件的行，投影保留指定列。关系代数中的投影会去重。SQL 通常保留重复项，除非用 `DISTINCT` 等方式要求去重。统计事件时，这个区别很重要。例如，若 Ada 两次借走 17 号机，`SELECT who FROM loan WHERE item = 17` 会返回两次她的姓名。

按编号相等做内连接，每一对匹配行产生一行。某个连接值在左边有 $a$ 行，在右边有 $b$ 行，每个左行都能匹配 $b$ 个右行，合计 $ab$ 行。左外连接还会为没有匹配的每个左行生成一行，右侧各列为空。该键共得到 $a\max(1,b)$ 行。这里假定连接键非空。

## 从 ON 到 WHERE，谁消失了？ {#filter}

这里改用一组新的借用记录，涉及 17、18、19 三台设备。17 号在第 5、6 天借出，18 号在第 1 天借出，19 号从未借出。现在统计第 5 天起的借用次数。把日期条件放在 `ON` 中，用它决定一笔借用能否参与匹配。这样 18 和 19 才都会得到占位行。

::: compute 比较行数与事件数
```python
import sqlite3

db = sqlite3.connect(':memory:')
db.executescript('''
CREATE TABLE unit(id INTEGER PRIMARY KEY);
CREATE TABLE loan(id INTEGER PRIMARY KEY, item INTEGER, day INTEGER);
INSERT INTO unit VALUES (17),(18),(19);
INSERT INTO loan VALUES (81,17,5),(82,17,6),(83,18,1);
''')
for clause in ['AND l.day >= ?', 'WHERE l.day >= ?']:
    query = '''SELECT u.id, COUNT(*), COUNT(l.id)
               FROM unit u LEFT JOIN loan l ON u.id = l.item
            ''' + clause + ' GROUP BY u.id ORDER BY u.id'
    print(db.execute(query, (5,)).fetchall())
```
```output
[(17, 2, 2), (18, 1, 0), (19, 1, 0)]
[(17, 2, 2)]
```
`GROUP BY` 按设备分组。`COUNT(*)` 把占位行也算进去。真实借用编号非空，所以跳过 NULL 的 `COUNT(l.id)` 恰好统计真实借用。改用 `WHERE` 时，18 先匹配到借用，随后这一行被过滤。19 的空值与日期比较得到未知。过滤只保留真，因此两台设备都消失了。
:::

## 是否存在符合条件的记录？ {#absence}

若只关心从第 5 天起没有新借出记录的设备，可用关联条件 `WHERE NOT EXISTS (SELECT 1 FROM loan l WHERE l.item=u.id AND l.day>=5)`。对每台设备，子查询必须找不到任何匹配行。选出的常量无关紧要。若导入的数据含 NULL，`19 NOT IN (17,NULL)` 会因与 NULL 比较而得到未知。对于非空设备编号，检查是否存在匹配行可以避开这个陷阱。

## 练习 {#exercises}

:::: exercise 预测中间结果的大小 {#ex-3-1} ★
第一条查询有几行进入分组？算出几次借用？
::: solution
两条匹配行和两条占位行共四行。非空借用编号对应两次事件。
```check
same(sum(max(1,b) for b in [2,0,0]),4)
```
:::
::::

:::: exercise 一种补救办法 {#ex-3-2} ★★
保留 WHERE 的日期判断，再加 `OR l.id IS NULL`。哪台设备仍然消失？
::: solution nocheck
18 已经匹配到一个真实编号，根本没有占位行。新加的条件只能救回 19。
:::
::::

:::: exercise 两份独立历史 {#ex-3-3} ★★★
17 号机有两次符合条件的借用和三次维修。按设备编号连接这两份历史后，`COUNT(l.id)` 为 17 号机算出的结果是多少？怎样才能分别正确统计借用和维修次数？
::: solution nocheck
每笔借用与三次维修各匹配一次，按借用编号计数得到六。先分别按设备汇总，再连接，每个小计只出现一次。只有当缺失表示零时才将缺失小计补为零。
:::
::::

## 自测 {#quiz}

```quiz
? 同一键左边三行、右边四行，匹配几对？
- [x] 12
- [ ] 7
- [ ] 4
> 所有组合都匹配。

? WHERE 保留什么？
- [ ] 真和未知
- [ ] 所有键非空的行
- [x] 仅保留真
> 未知无法通过筛选。

? 左连接后哪项统计真实事件？
- [ ] `COUNT(*)`
- [x] `COUNT(l.id)`
- [ ] `COUNT(u.id)`
> 两个编号列中，只有借用编号在占位行上为空。
```
