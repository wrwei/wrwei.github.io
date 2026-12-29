---
title: 柜位没有反应时怎么办？
part: 1
minutes: 50
needs: 模块 1 的 N1 至 N3
lead: 学生没有看到结果，于是再次尝试。编写需求前，先推演正常领取、超时和有人监督的恢复。
goals:
  - 用使用者的语言描述运行概念
  - 规定进入条件、角色和后置条件
  - 检查禁止的转移与未解决的情况
---

## 和当事人一起走一遍流程 {#scenario}

**运行概念**描述人们期望在具体环境中如何使用服务。起点是一份有效预约、一套已分配设备和有人值守的求助台。学生出示校园卡，服务登记请求并提示学生领取或去服务台。管理员能独立核实实物去向。预约以确认交付结束，或在核清套件后明确取消本次尝试。下表跟踪服务记录。实物可能在确认消息到达前就已转手，所以超时后管理员可能发现学生已拿到套件。

| 当前状态 | 事件及参与者 | 下一状态 |
| --- | --- | --- |
| 空闲 | 学生出示卡片 | 等待 |
| 等待 | 服务允许领取 | 可领取 |
| 等待 | 服务超时并转人工 | 复核 |
| 可领取 | 保管员确认学生已持有 | 已借出 |
| 复核 | 管理员确认套件仍在柜中锁好 | 已取消 |
| 复核 | 管理员确认学生已拿到套件 | 已借出 |

## 拒绝预期外的事件 {#replay}

**事件轨迹**是针对一份预约按顺序记录的事件。超时后若人工复核尚未完成，迟到的许可不得让预约退出复核。第二次出示卡片不得启动独立放行。把这些事件建模为被拒绝的事件，保持当前状态，并在日志中留下记录。

::: compute 回放四种早晨的经历
```python
steps = {
    ('idle', 'card'): 'waiting',
    ('waiting', 'permit'): 'ready',
    ('waiting', 'timeout'): 'review',
    ('ready', 'taken'): 'issued',
    ('review', 'secured'): 'cancelled',
    ('review', 'confirmed'): 'issued'
}

def walk(events):
    state, refused = 'idle', []
    for event in events.split():
        if (state, event) in steps:
            state = steps[state, event]
        else:
            refused.append(event)
    return state, refused

for story in ['card permit taken', 'card timeout permit secured',
              'card card timeout confirmed', 'card permit']:
    print(story, walk(story))
assert walk('card timeout permit')[0] == 'review'
```
```output
card permit taken ('issued', [])
card timeout permit secured ('cancelled', ['permit'])
card card timeout confirmed ('issued', ['card'])
card permit ('ready', [])
```
第二种情形阻止迟到的许可推翻转人工决定。最后一种没有被禁止的事件，却缺少最终的实物归属决定。允许的前缀也可能不完整。应追问，学生走开后，由谁检查已允许领取的柜位。
:::

## 与管理员核对缺口 {#walk}

状态表假定有人能判明实物归属。如果柜位看似空了，学生却否认领取，复核的两个出口都缺乏证据。应让预约保持复核状态，记录差异并交保管员处理。在增加自动到期功能前，要商定上报时间与责任人。后续课程只评估这项服务中界定好的一部分。

## 练习 {#exercises}

:::: exercise 刷卡两次 {#ex-2-1} ★
预测 `card card permit taken` 的结果。确认了几次交付？
::: solution nocheck
第一次刷卡进入等待，第二次被拒绝。许可和持有确认随后使状态进入已借出，只交付一次。
:::
::::

:::: exercise 无法执行的取消 {#ex-2-2} ★★
`card permit secured` 能结束本次尝试吗？缺少什么条件？
::: solution nocheck
停留在可领取状态，拒绝最后一个事件。目前确认套件锁好的证据只能结束复核。可增加从可领取到复核的授权转移，以便在监督下核实。
:::
::::

:::: exercise 事件同时发生 {#ex-2-3} ★★★
超时与许可的时间戳相同。说明为什么表格需要优先规则，并提出一条有可观察结果的规则。
::: solution nocheck
先处理许可会进入可领取并拒绝超时。先处理超时会进入复核并拒绝许可。可约定同一时刻超时优先，只记录一次转人工，另记迟到许可。请管理员确认该取舍。
:::
::::

## 自测 {#quiz}

```quiz
? 初始条件是什么？
- [ ] 柜门已开
- [ ] 预约已过期
- [x] 有效预约且已分配套件
> 情景从刷卡前开始。

? 等待期间发生超时后进入什么状态？
- [ ] 已借出
- [x] 复核
- [ ] 空闲
> 实物去向还有待查明。

? 哪条轨迹结束时尚未解决？
- [x] 刷卡、许可
- [ ] 刷卡、超时、确认锁好
- [ ] 刷卡、许可、取走
> 仅获得许可时预约仍处于可领取状态。
```
