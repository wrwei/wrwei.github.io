---
title: 项目实战——主持验收评审
part: 3
minutes: 85
needs: 需要、测试设计、基线和追溯链接
lead: 试点达到了计时目标，管理员却整个早晨都在处理停滞的领取。判断证据支持什么决定，并处理最后提出的变更请求。
goals:
  - 协商一项衡量遗漏需要的结果指标
  - 按相互独立的义务评估指定版本的批次
  - 区分拒绝、证据不足和限定范围内的验收通过
---

## 制定试点验收条件 {#board}

教师补充了 N4。学生通常应能自行完成领取，无需找服务台。小组观察管理员处理三次转人工后，为本次试验采用 R4。同一批 20 份预约中，至少 17 份要在刷卡登记后 60 秒内首次确认交付，且在整个预约期间不曾进入复核。本次试验约定凡是向服务台求助就进入复核，因此用未进入复核来判断是否属于自主领取。出资方批准由 2,000 毫秒限值的 R1 和 R2、R3、R4 构成基线 B1。提议中的 B2 只把 R1 降到 1,800 毫秒。

评审组要求证据完整且未观察到任何违反义务的情况。证据缺失就不能批准。即使其他证据不完整，也要记录已知违规。通过只授权本次按脚本执行的试点。扩大部署还要请手机无法使用的学生走一遍流程，并检查教师的课堂能否按时开始。

## 汇总试验记录 {#audit}

每份预约保留一份签认摘要。二十次刷卡均已登记。为 R1 保留 5,000 毫秒的屏幕录像。为 R2 至 R4 继续记录交付和复核事件，直至预约结束。这里对构建 A 和 B 重新试验，与之前的计时练习分开。字段依次为有效指引用时（毫秒）、首次确认交付用时（毫秒）、是否进入复核、不同确认交付的次数、复核期间自动指令数。假定原始日志已经与录像核对。完整观察后仍未出现的响应或交付记为 `None`。缺少摘要则表示证据不完整。评分前若发现摘要内部不一致，应暂不采用并调查。示例会检查五个字段、显示观察时段，以及交付次数与有无首次交付时间戳是否一致。若有复核期间发出的指令，也必须有进入复核的记录。

::: compute 比较两个构建版本与拟议的更严格限值
```python
def consistent(row):
    if not isinstance(row, (list, tuple)) or len(row) != 5:
        return False
    msg, first, manual, count, auto = row
    def natural(x):
        return type(x) is int and x >= 0
    return (type(manual) is bool and natural(count) and natural(auto)
            and (msg is None or (natural(msg) and msg <= 5000))
            and (first is None or natural(first))
            and (first is None) == (count == 0)
            and (manual or auto == 0))

def review(rows, limit):
    expected = set(range(1, 21))
    present = {k for k in expected & rows.keys() if consistent(rows[k])}
    timed, direct, faults = 0, 0, []
    for key in sorted(present):
        msg, first, manual, count, auto = rows[key]
        timed += msg is not None and 0 <= msg <= limit
        direct += (not manual and first is not None
                   and 0 <= first <= 60000 and count >= 1)
        if count > 1:
            faults.append(('R2', key))
        if auto:
            faults.append(('R3', key))
    missing = len(expected - present)
    if timed + missing < 19:
        faults.append(('R1', timed))
    if direct + missing < 17:
        faults.append(('R4', direct))
    complete = not missing and rows.keys() == expected
    status = 'reject' if faults else 'pass' if complete else 'hold'
    return status, timed, direct, faults, complete

a = {k: (1500, 40000, False, 1, 0) for k in range(1, 17)}
for k, ms in zip(range(17, 21), [1600, 1700, 1950, 2200]):
    a[k] = (ms, 70000, True, 1, 0)
b = a.copy()
b[17] = (1600, 60000, False, 1, 0)
print(review(a, 2000))
print(review(b, 2000))
print(review(b, 1800))
invalid = {**b, 17: (1600, 60000, False, 0, 0)}
assert review(invalid, 2000)[0] == 'hold'
assert not consistent(b[17][:-1])
assert not consistent((5001, 60000, False, 1, 0))
del b[20]
print(review(b, 2000))
b[18] = (1700, 70000, True, 2, 1)
print(review(b, 2000))
```
```output
('reject', 19, 16, [('R4', 16)], True)
('pass', 19, 17, [], True)
('reject', 18, 17, [('R1', 18)], True)
('hold', 19, 17, [], False)
('reject', 19, 17, [('R2', 18), ('R3', 18)], False)
```
状态后依次是及时数、直接完成数、发现的问题和完整性。首个版本通过 R1，却未满足 R4。构建 B 恰好在第 60 秒多完成一笔直接领取。它通过 B1，但按 B2 只有十八次及时。移除预约 20 后，已观察到的成功数仍达到 B1 两个门槛，但无法检查该预约的 R2、R3。最后注入的故障仍足以支持拒绝。

第一条断言检查另一个问题。预约 17 给出了交付时间，交付次数却为零。暂不采用这份自相矛盾的摘要后，已知直接完成十六次，另有一次未知。仍可能达到十七次，因此暂缓判定。保留争议记录以供调查。
:::

## 提交可由另一评审组复现的决定 {#deliver}

提交利益相关方确认记录、一条正常轨迹和一条恢复轨迹、四条需求文本，以及带构建版本与基线编号的需要、测试和结果追溯表。加入缺记录与重复交付的反例。扩展加载程序，在形成字典前检测重复预约摘要。说明谁能批准 B2，何时必须重新测试。区分变更提议与偏离已批准基线的缺陷。

合理建议是只按 B1 的脚本试点接受构建 B 的完整运行结果，并记录与 B2 的差距。改变定时器前，先问提前转人工是否会增加服务台负担，影响 R4。把管理员的答复记入影响评审。

## 练习 {#exercises}

:::: exercise 找出决定性记录 {#ex-7-1} ★
两个完整版本间，哪一份预约改变了 R4 的结果？它为何符合条件？
::: solution
预约 17 从 70 秒后的人工监督交付变为 60 秒时的自主交付。边界值也算成功，因此计数从十六增至十七。
```check
same(16+int(60000<=60000),17)
```
:::
::::

:::: exercise 缺失一次成功 {#ex-7-2} ★★
在完整构建 B 的新副本中删除预约 1，按 B2 评估。恢复它能挽救 R1 吗？
::: solution
剩十七次及时。即使缺失项及时，也只能达到十八次，仍低于十九次。根据 R1 拒绝，同时记录证据不完整。
```check
same(18-1+1,18)
```
:::
::::

:::: exercise 重复的源记录 {#ex-7-3} ★★★
预约 17 有两行，对是否复核说法不一。字典只留最后一行。提出录入规则，说明这可能怎样改变决定。
::: solution nocheck
汇总前按预约收集记录，标记重复编号，对照签认事件日志核实。在此之前把 17 标为未决。选自主领取的行会得到十七次成功，选人工监督的行只有十六次。不能让行序决定验收。
:::
::::

## 自测 {#quiz}

```quiz
? 哪份提案收紧了计时要求？
- [x] B2
- [ ] B1
- [ ] 都没有
> B2 将限值降低了 200 毫秒。

? 完整的构建 B 按 B1 应怎样处理？
- [ ] 因 R4 拒绝
- [ ] 要求二十次都及时
- [x] 接受脚本试点
> 两个门槛都达到，且未观察到禁止事件。

? 拒绝之后为何仍保留完整性标记？
- [ ] 隐藏缺陷
- [x] 区分已知故障和未检查的义务
- [ ] 改写 R1
> 已有失败与证据缺口可以同时存在。
```
