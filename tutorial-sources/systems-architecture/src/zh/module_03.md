---
title: 两个团队能实现同一份接口约定吗？
part: 2
minutes: 55
needs: 模块 2 的终端分配方案
lead: 一条迟到的状态回复说“就绪”，柜位正确，却对应昨天的尝试。编写一份收发双方都能独立测试的约定。
goals:
  - 规定语法、语义、时序与失效行为
  - 拒绝过期回复与冲突的重复消息
  - 区分收到状态与获得放行权限
---

## 明确双方的义务 {#contract}

**接口契约**记录双方对彼此的假设，以及在这些假设成立时各自的承诺。K 方案中，终端向控制器 L 发送尝试编号和候选柜位。L 在收到请求后采样传感器并回复 K。另一个预约服务仍须给出一致结果。仅有电缆规格无法告诉 K 该回复描述的是不是本次尝试。

| 解码回复中的字段 | 版本 1 的规则 | 故障处理 |
| --- | --- | --- |
| 版本 | 整数 1 | 拒绝未知版本 |
| 尝试 | 正整数，在旧回复仍可能到达期间保持唯一 | 拒绝无效编号，忽略其他有效尝试 |
| 柜位 | 正整数，与请求柜位相同 | 拒绝不匹配 |
| 状态 | 本次尝试采样所得的 READY 或 BUSY | 拒绝其他标记 |

在传输边界，双方约定消息帧和字段顺序。这里仅测试按表中顺序解码的元组。K 用自己的时钟从登记时起测量经过的整数毫秒。等待期间只接收严格早于 1,600 毫秒的状态。完全相同的重复消息不产生额外影响。同一尝试、同一柜位在决策前收到两种不同的有效状态，则强制转入复核。任何状态都不能重新打开已关闭的尝试。这些是本候选架构的设计选择。

## 保护汇合点 {#receiver}

采用尝试 42 和柜位 7。实验中让预约检查一直处于未完成状态。输入为按经过时间非递减排列的解码元组序列。若出现负时间或非整数毫秒，该测试记录无效。超时与到达同时发生时，超时优先。运行时还必须用独立定时器处理一直没有回复的情况。

::: compute 逐条查看接收端的状态
```python
def receive(state, elapsed, reply):
    if type(elapsed) is not int or elapsed < 0:
        raise ValueError('invalid elapsed time')
    if state in ('review', 'closed'):
        return state, 'ignore'
    if elapsed >= 1600:
        return 'review', 'timeout'
    if len(reply) != 4 or any(type(x) is not int for x in reply[:3]):
        return state, 'reject'
    version, attempt, bay, status = reply
    if version != 1 or attempt <= 0 or bay <= 0:
        return state, 'reject'
    if status not in ('READY', 'BUSY'):
        return state, 'reject'
    if attempt != 42:
        return state, 'ignore'
    if bay != 7:
        return state, 'reject'
    if state == 'waiting':
        return status, 'store'
    if state == status:
        return state, 'duplicate'
    return 'review', 'conflict'

valid = (1, 42, 7, 'READY')
state = 'waiting'
for ms, data in [(200, (1,41,7,'READY')), (300, (2,42,7,'READY')),
                 (400, valid), (500, valid), (600, (1,42,7,'BUSY')),
                 (700, valid)]:
    state, action = receive(state, ms, data)
    print(ms, state, action)
print(receive('waiting', 1600, valid))
assert receive('waiting', 1599, valid)[0] == 'READY'
assert receive('waiting', 300, (1,0,7,'READY')) == ('waiting', 'reject')
assert receive('READY', 1600, valid) == ('review', 'timeout')
```
```output
200 waiting ignore
300 waiting reject
400 READY store
500 READY duplicate
600 review conflict
700 review ignore
('review', 'timeout')
```
这里 READY 只表示已经存下肯定的柜位观测。即使在 1,599 毫秒接收回复，也没有足够时间完成耗时较长的决策。要区分接收消息与完成服务。后续矛盾观测会使待汇合的结果失效，最后一份有效回复也无法撤销复核。
:::

## 约定如何演进 {#change}

记录接口双方负责人、约定版本与成对的测试向量。若 L 增加 UNKNOWN 状态，在 K 能解码新版本且双方商定不确定状态如何影响领取之前，应保留版本 1 的行为。针对每种受支持的组合回放新旧帧。若无计划地先改发送方，可能悄然增加转人工次数。

## 练习 {#exercises}

:::: exercise 柜位错误 {#ex-3-1} ★
等待到 300 毫秒时收到 `(1,42,8,'READY')` 会怎样？
::: solution nocheck
尝试编号匹配，但 8 号柜位与请求的 7 号不同。拒绝消息并继续等待。定时器继续运行。
:::
::::

:::: exercise 到期时重复的状态 {#ex-3-2} ★★
900 毫秒时存下 READY，决策前同一消息在恰好 1,600 毫秒到达。哪个分支优先？
::: solution
等待中的决策超时进入复核。超时条件先于重复检查，因此接收重复消息不会延长尝试。
```check
same(1600-900,700)
```
:::
::::

:::: exercise 重启后复用编号 {#ex-3-3} ★★★
重启使计数器回到 42。构造一条能通过所有字段检查的过期回复，并提出修复办法。
::: solution nocheck
旧尝试 42 对 7 号柜位的版本 1 READY 回复迟到，恰能匹配同一柜位的新请求。可采用持久化且不重复的尝试序号，或把持久化重启世代号与计数器配对。请求与回复都携带完整标识，双方解码器都要修改。
:::
::::

## 自测 {#quiz}

```quiz
? 谁测量经过时间？
- [ ] 教师
- [ ] 发送方的日历时钟
- [x] K 使用本地时钟
> 两个测量端点都在 K。

? 待决策时回复互相矛盾会怎样？
- [ ] 第二次放行
- [x] 复核
- [ ] 自动接受
> 冲突使观测失效。

? 存下 READY 后还需要什么？
- [x] 匹配的预约批准及按时完成的决策
- [ ] 同一回复的第二份副本
- [ ] 任意旧许可
> 单有柜位观测无权放行。
```
