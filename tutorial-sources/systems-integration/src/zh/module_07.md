---
title: 项目——推荐彩排版本
part: 3
minutes: 80
needs: 集成顺序、测量界限、观众试验与基线
lead: 开场前制作人需要一个决定。一项测试缺失，另一项结果处在判定边界附近。旧版两项都通过了。准备一份他人能够复核的建议。
goals:
  - 针对指定配置编制证据登记表
  - 分别应用测试与试验的判据
  - 说明哪些新观察能改变决定
---

## 约定范围 {#brief}

只评估两排座位彩排，使用版本 2、脚本 S5、布局 L3，提示相隔五秒。S5 有两条记录，A 对应 Sam，B 对应 Sue，两人的旧首字母都是 SL。制作人要求取得该配置下的以下证据再作推荐。复测时规程保持不变。

| 主张 | 记录 | 本次评审规则 |
| --- | --- | --- |
| R1 | T1 按 A、B 顺序 | 两条正确诗句均需满足 300 毫秒界限 |
| R2 | 依次发送 A、重传 A、新发 A、B，T2 记录每次送达后的画面历史 | 依次恰为 A、A、AA、AAB |
| R3b | A 与 B 的姓名截图 | 依次符合脚本中的不同姓名 |
| U1 | V1 两组各五人的成功人数 | 每组至少四人 |

## 编制小型评审程序 {#run}

以下虚构记录为摘要。T1 两条诗句均正确，每个标记的误差界均为 3 毫秒。V1 按[观众任务判据](module_05_ZH.html#trial)对每次计时回答评分，再列出前排与后排的成功人数。本例用 `None` 代替整项结果来表示缺测。布局 L2 下通过的旧重放记录已排除。运行前先预测第一次报告。

要比较**每次**送达后的累计历史。错误的字幕板可能在重传时多加一行，接着又漏掉新发的 A，得到 A、AA、AA、AAB。只检查最终的 AAB 就会放过这两个错误。每次事件的标识都要与实际效果一起记录。

::: compute 区分不通过、缺测和读数待定
```python
def review(record):
    delays, history, names, groups = record
    results = {}
    for key, data, test in [
        ('R2', history, lambda h: h == ['A', 'A', 'AA', 'AAB']),
        ('R3b', names, lambda pair: pair == ['Sam', 'Sue']),
        ('U1', groups, lambda g: len(g) == 2 and min(g) >= 4)
    ]:
        results[key] = ('missing' if data is None else
                        'pass' if test(data) else 'fail')
    if delays is None or len(delays) != 2:
        results['R1'] = 'missing'
    else:
        worst = max(delays)
        results['R1'] = ('pass' if worst + 6 <= 300 else
                         'fail' if worst - 6 > 300 else 'open')
    issues = sorted((key, v) for key, v in results.items() if v != 'pass')
    return ('hold' if issues else 'recommend'), issues

names = ['Sam', 'Sue']
first = ([288, 296], None, names, [5, 4])
repeat = ([288, 294], ['A', 'A', 'AA', 'AAB'], names, [5, 4])
faults = ([270, 310], ['A', 'A', 'A', 'AB'], names, [5, 3])
for record in [first, repeat, faults]:
    print(review(record))
assert review(first)[0] == 'hold'
assert review(repeat)[0] == 'recommend'
cancel = ([288, 294], ['A', 'AA', 'AA', 'AAB'], names, [5, 4])
assert review(cancel) == ('hold', [('R2', 'fail')])
```
```output
('hold', [('R1', 'open'), ('R2', 'missing')])
('recommend', [])
('hold', [('R1', 'fail'), ('R2', 'fail'), ('U1', 'fail')])
```
第一次暂缓推荐。B 可能用了 302 毫秒，而且没有当前版本的字幕板重放记录。第二次是假设的一轮完整复测，最坏上界为 300 毫秒，两组都通过。第三次故意组合三处失败，检查程序会不会提前返回而漏报。
:::

## 撰写建议 {#deliver}

三轮记录是独立的练习情景。实际评审中，一次有利的复测不能自行消除先前的异常。针对第一种情景，提交范围、含退出条件的集成顺序、把四项主张与原始记录关联的登记表，以及简短的暂缓建议。由计时调查人复查标记误差，字幕板操作员录制重放。说明关闭各问题需要哪些依据。

本例仅提供摘要。逐项列出独立核查需要的原始记录，例如带时间标记的录像或观众作答表。缺少记录时明确标注。若要生成样例数据试用登记表，应标为模拟数据并与所给观测分开。

扩展程序以拒绝配置不符及组内人数越界的记录。为每项防护条件各给一个反例。评审人应能复现结论，并指出尚未测试的情形，包括第三排座位与乱序提示。

## 练习 {#exercises}

:::: exercise 补一条记录 {#ex-7-1} ★
只给第一种情景补上缺失的 T2 观测结果 A、A、AA、AAB，能改变建议吗？
::: solution
R2 通过，但 296 加 6 超过 300，R1 仍待定。继续暂缓。
```check
holds(296-6 <= 300 < 296+6)
```
:::
::::

:::: exercise 检查输入 {#ex-7-2} ★★
若第二轮计数为 [6, 4]，为什么会被放过？给出防护条件。
::: solution nocheck
下限判据会接受 6，但每组只有五人。要求恰有两个计数，评分前检查 `all(type(x) is int and 0 <= x <= 5 for x in groups)`。单独标记无效数据。
:::
::::

:::: exercise 运行结果冲突 {#ex-7-3} ★★★
若第三轮在第二轮之前发生且版本相同，应怎样决定？
::: solution nocheck
暂缓并调查。保留 310 毫秒轨迹、缺少的复诵诗句及未成功的观众任务。比较负载、录制和试验条件，修复缺陷后重做受影响的检查。后来通过本身没有解释这些差异。
:::
::::

## 自测 {#quiz}

```quiz
? 哪份记录能检查新发的 A？
- [ ] 只有姓名
- [x] 新发 A 前后的字幕板历史
- [ ] 观众计数
> 新点按后历史必须从 A 变成 AA。

? 按此误差界，哪个最坏标记时长能通过？
- [ ] 296
- [ ] 295
- [x] 294
> 加六得到上界。

? 建议适用范围是什么？
- [x] 已评审的两排座位彩排
- [ ] 所有房间
- [ ] 所有脚本版本
> 新情境需重新评估证据的适用性。
```
