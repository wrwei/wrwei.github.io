---
title: 旧客户端仍在运行时更改数据格式
part: 2
minutes: 55
needs: 模块 1–3 与字典记录
lead: 旧日历保存预约占用的最后一个时段，新服务保存该时段之后的结束边界。设计一种可以暂停、重启与回退的迁移方案，保证每条预约占用的时段都不变。
goals:
  - 区分重构和可观察的行为变化
  - 设计两种格式并存的兼容期
  - 根据行为不变式检查幂等转换
---

## 决定哪些内容必须保持不变 {#preserve}

**重构**改变内部结构，同时保持规定的可观察行为。公开格式的变化会被客户端看到，仅靠内部重构无法保证兼容。旧记录保存 `start` 和包含在预约内的 `last`。当前领域模型使用 `start` 和不含在内的 `end`。转换时保持预约标识和所占时段集合不变。

::: example 先测边界再测中间 nocheck
旧记录 `start=47`、`last=47` 占用一个时段，新的结束边界为 48，已经超出最后一个时段的编号。前一条预约可能在后一条开始时恰好结束，因此 `end` 也未必对应空闲时段。若直接把旧值复制到 `end` 就得到空预约。对任意合法旧记录 $(s,l)$，等式 $\{s,\ldots,l\}=[s,l+1)\cap\mathbb Z$ 说明为何这样转换。
:::

## 扩展、迁移、收缩 {#rollout}

先让存储同时容纳两个字段，部署能读取旧记录、发现字段不一致的新读取逻辑。在为任何记录写入 `end` 之前，先暂停接收新写入，等待正在进行的写入完成，再通过能原子更新两个字段的适配器恢复写入。否则，即使回填还未开始，旧写入方也可能修改新记录中的 `last`，使 `end` 过期。若客户端拒绝未知字段，就只向各客户端发送它理解的格式。

分小批回填并验证不变式。在写回时核对版本，或从读行到更新期间一直锁住该行，以免过期的回填数据覆盖并发修改。所有读取方都改用新字段后，在约定的回退期内仍要同时写入两个字段。确认运行版本与回退版本都不再依赖它后，才能删除。

## 让重复运行也安全 {#restart}

::: compute 回填并验证每个合法的旧区间
```python
def expand(row):
    s, last = row["start"], row["last"]
    if type(s) is not int or type(last) is not int or not 0 <= s <= last < 48:
        raise ValueError("invalid legacy row")
    end = last + 1
    if "end" in row and (type(row["end"]) is not int or row["end"] != end):
        raise ValueError("conflicting fields")
    return {**row, "end": end}

checked = 0
for s in range(48):
    for last in range(s, 48):
        record = {"id": checked, "start": s, "last": last}
        new = expand(record)
        assert expand(new) == new and new["id"] == checked
        assert list(range(s, last+1)) == list(range(new["start"], new["end"]))
        checked += 1
print(checked, new)
try:
    expand({"start": 8, "last": 9, "end": 9})
except ValueError as error:
    print(error)
else:
    raise AssertionError("disagreement hidden")
```
```output
1176 {'id': 1175, 'start': 47, 'last': 47, 'end': 48}
conflicting fields
```
对合法记录，转换 $f$ 满足 $f(f(r))=f(r)$，称为**幂等性**。测试覆盖一天分成 48 个时段时的全部合法区间，另加一条冲突记录。它没有验证实际运行的数据库。这个函数用于兼容期，要求旧字段存在。删除旧字段后也要停用这项回填任务。
:::

便于评审的变更应把新读取逻辑、写入切换、回填和删除字段分开。每次变更都要记录前提、证据和回退方案。恢复旧版可执行文件的命令无法重建已删除的数据。

## 练习 {#exercises}

:::: exercise 换算结束边界 {#ex-4-1} ★
旧预约从 0 开始，`last=2`。求新结束边界和长度。
::: solution
占用的时段为 0、1、2。结束边界和长度都是 3。
```check
same(len(range(0,2+1)),3)
```
:::
::::

:::: exercise 检测重复递增 {#ex-4-2} ★★
另一种实现若发现已有 `end`，就将其加一，否则将 `end` 设为 `last` 加一。假设起初只有 `last=10`，还没有 `end`，说明会怎样出错。
::: solution nocheck
第一次得到 11，第二次得到 12。重试悄悄增加了一个时段。每次运行都应从稳定的源字段得到结果。
:::
::::

:::: exercise 模拟旧写入方 {#ex-4-3} ★★★
一条记录有 `last=12` 和 `end=13`。旧写入方把 `last` 改成 15。为何优先读 `end` 有风险？
::: solution nocheck
旧读取方认为时段 13 到 15 已占用，新读取方却可能把它们提供给其他社团。应把不一致视为冲突，先依据权威变更记录核对，再允许预约这些时段。
:::
::::

## 自测题 {#quiz}

```quiz
? 此次迁移保持什么？
- [ ] 所有字段的拼写
- [ ] 字段数量
- [x] 占用的时段集合
> 同一预约必须占据相同时间。

? 何时可移除旧字段？
- [x] 运行版本与回退版本都不再需要时
- [ ] 转换一行后
- [ ] 部署读取方之前
> 旧代码仍可能需要原表示。

? 这里的幂等性保证什么？
- [ ] 不会有并发编辑
- [x] 重复应用转换不再产生变化
- [ ] 所有记录都合法
> 它描述对已有结果重复应用转换的效果。
```
