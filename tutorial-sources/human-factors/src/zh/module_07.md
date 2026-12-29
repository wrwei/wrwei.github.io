---
title: 项目：决定还书机能否开放
part: 3
minutes: 75
needs: 模块 1 至 6 的任务计划、提示检验与试验方法
lead: 试用报告称大多数读者都已完成任务。重建每次交接，分别应用三条验收规则，决定下一步还要测试什么。
goals:
  - 把观察结果追溯到明确规则
  - 独立于完成率检出误导性的成功提示
  - 为需要协助的读者规划复测
---

## 查看结果前约定规则 {#rules}

六人试用分成两组，每组三人，分别使用常规控件和[模块 5](module_05_ZH.html)的替代控件。每人尝试一次。本次试用中，若异常得到处理，且读者清楚图书由谁保管、下一步该做什么，就算结果正确。这样既考察正常完成，也考察异常恢复。

| 规则 | 可观察条件 |
| --- | --- |
| R1 | 显示“已结清”时，相应的借阅记录必须已结清 |
| R2 | 每组至少两人在六十秒内说明正确结果，且未提出求助 |
| R3 | 每次求助均在十秒内有人接手 |

这些是示例性的试用门槛。按本地计划，达标可以进入下一轮试用，不能据此保证所有人都能成功。R1 在显示时与馆藏记录核对，R2 在结束时由观察员判定，R3 用两个时间戳配对计算。即使一条规则失败，也要保留其他规则的记录。

## 核查试用记录 {#records}

每行依次为试验编号、操作路径、实际状态与显示状态、报告用时、理解正确标志和求助到接手的秒数。最后一项为 `None` 表示没有求助。若一直观察到截止时，确认仍无人接手，用 `float('inf')` 表示。

::: compute 保留各项判定背后的证据
```python
rows = [
    (1,'usual','cleared','cleared',38,True,None),
    (2,'usual','pending','cleared',18,False,None),
    (3,'usual','rejected','rejected',45,True,None),
    (4,'audio','cleared','cleared',60,True,None),
    (5,'audio','pending','pending',44,True,12),
    (6,'audio','cleared','cleared',49,True,8)
]

def assess(records):
    assert len({r[0] for r in records}) == len(records) == 6
    independent = {'usual':[], 'audio':[]}
    misleading, late = [], []
    for i,route,actual,shown,t,correct,wait in records:
        if shown == 'cleared' and actual != 'cleared':
            misleading.append(i)
        if correct and t <= 60 and wait is None:
            independent[route].append(i)
        if wait is not None and wait > 10:
            late.append(i)
    assert all(sum(r[1] == k for r in records) == 3 for k in independent)
    passes = not misleading and not late and min(map(len,independent.values())) >= 2
    return misleading, independent, late, passes

print(assess(rows))
assert assess(rows)[3] is False

# Test the rules on hypothetical observations.
control = rows.copy()
control[1] = (2,'usual','pending','pending',18,True,None)
control[4] = (5,'audio','pending','pending',44,True,None)
control[5] = (*control[5][:-1],10)
assert assess(control)[3]
control[5] = (*control[5][:-1],float('inf'))
assert not assess(control)[3]
```
```output
([2], {'usual': [1, 3], 'audio': [4]}, [5], False)
```
第 2 次违反 R1。常规组第 1、3 次使该组满足 R2。语音组只有第 4 次合格。第 5 次违反 R3。第 6 次虽及时获得帮助，仍属协助完成。五人解释正确，三条规则却都没通过。
:::

## 提交有明确边界的决策 {#review}

暂缓开放。重现馆藏响应延迟，确保屏幕保持处理中状态。先观察人们怎样找到语音选项，再判断是否需要培训。根据工作人员的实际位置重放两次求助。提交记录、设计改进建议、新一轮六人试用计划，并说明何种结果会让你修改建议。

## 练习 {#exercises}

:::: exercise 临界时间 {#ex-7-1} ★
若第 4 次用时 61 秒，还合格吗？
::: solution nocheck
不合格。恰好 60 秒符合要求，改成 61 秒后语音组就没有合格记录。
:::
::::

:::: exercise 仅解决排队问题 {#ex-7-2} ★★
将第 5 次求助延迟降至九秒。有何变化？
::: solution nocheck
R3 通过。R1、R2 仍失败，因为第 2 次提示未改，第 5 次仍需帮助。
:::
::::

:::: exercise 证据缺失 {#ex-7-3} ★★★
第 6 次试验中求助日志记录器故障。能把缺失的等待时间写作 `None` 吗？
::: solution nocheck
这样会把证据缺失误当作独立完成。应标记未知，寻找独立观察记录，或按预先约定的规则重测后再决定是否通过。
:::
::::

## 自测 {#quiz}

```quiz
? 哪项观察检验 R1？
- [ ] 平均服务时间
- [x] 显示“已结清”时的实际借阅状态
- [ ] 参与人数
> 应比较同一时刻的状态。

? 有几次独立成功？
- [x] 三次
- [ ] 五次
- [ ] 六次
> 第 1、3、4 次满足全部条件。

? 按本计划，以后试用全部达标可支持什么决定？
- [ ] 假设人人都会使用
- [ ] 取消求助途径
- [x] 进入下一轮试用
> 结论受试用范围限制。
```
