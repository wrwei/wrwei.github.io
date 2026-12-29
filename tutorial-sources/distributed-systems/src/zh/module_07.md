---
title: 项目：断网时卖出最后一张票
part: 3
minutes: 80
needs: 模块 1 的请求标识与模块 6 的计数器
lead: 两个售票处服务同一场馆。网络分区时两边都要继续工作，但总出票数不能超过容量。明确各处可以拒绝哪些请求。
goals:
  - 构造能收敛却超卖的历史
  - 用互不相交的本地额度证明上界
  - 测试重复送达、重启和需求不均
---

## 会收敛的错误 {#failure}

容量为一。A、B 最后交换的计数都是零，随后失联。双方看到的总数都小于一，于是各卖一张。重连后，[只增计数器](module_06_ZH.html#components)合并为 $(1,1)$。双方对两次销售完全一致，但已经向两人承诺入场，无法抹去这个事实。事后合并不能限制先前的决定。

## 把容量分成本地额度 {#rights}

场馆有 $K$ 个不对号入座的名额，每个订单只买一张票。取满足 $0\le q\le K$ 的整数 $q$，分配互不重叠的额度。A 使用前 $q$ 个票号，B 使用剩下的 $K-q$ 个。各处按序使用自己的票号。每个逻辑订单固定归属一个售票处，重试也不换地方。在同一个本地事务内持久记录订单标识与票号。每处将检查与分配串行化。本版不允许取消、转让额度或回退已确认的销售。

令 $a,b$ 表示各处成功的不同订单数，初始都为零。A 的新销售要求 $a<q$，随后 $a$ 加一。重放已有销售记录的订单不会改变计数。若第一次请求从未送达，重试仍可能使该订单首次成交。B 遵守类似规则。所以任何分区期间都有 $a+b\le q+(K-q)=K$。证明不依赖消息传递速度。代价是另一处尚有余票时本地也可能拒售。

::: widget name=ticket-rights
交互实验有十个名额。先让 A 处需求高于其额度。调整初始分配能否满足所有人？再找出任何分配方式都无法满足的需求。
:::

## 重放一个繁忙的下午 {#replay}

::: compute 用回执表表示本地持久状态
```python
from itertools import permutations

def sell(records, key, numbers):
    if key in records:
        return records, records[key]
    if len(records) == len(numbers):
        return records, None
    ticket = numbers[len(records)]
    return {**records, key:ticket}, ticket

def replay(split, requests):
    if type(split) is not int or not 0 <= split <= 5:
        raise ValueError('invalid split')
    pools = [range(1,split+1), range(split+1,6)]
    desks, answers = [{}, {}], []
    for i,key in requests:
        desks[i], reply = sell(desks[i], key, pools[i])
        answers.append(reply)
        desks[i] = desks[i].copy()  # restart from committed records
    issued = [v for desk in desks for v in desk.values()]
    assert len(issued) == len(set(issued)) <= 5
    return answers, len(issued)

events = [(0,'p'), (1,'q'), (0,'r'), (0,'p'), (0,'s')]
print(replay(2,events))
for q in range(6):
    for seq in permutations(events):
        answers, count = replay(q,seq)
        copies = [reply for event,reply in zip(seq,answers)
                  if event == (0,'p')]
        assert copies[0] == copies[1]
        assert count == min(3,q) + min(1,5-q)
print('all schedules passed')
```
```output
([1, 3, 2, 1, None], 3)
all schedules passed
```
Python 示例有五个名额。A 发出 1、2 号票。即使已经售罄，重试 p 仍返回 1，因为先查回执再检查容量。B 发出 3 号票。最后的请求 s 失败，尽管 B 还有两张。两次出现的 p 表示同一笔订单，因此不同的请求次序有 $5!/2!=60$ 种。对每种额度分配，`permutations` 都会把每种次序测两遍。重新载入记录的副本模拟了重启后保留已提交记录的情形，但无法检验存储引擎在崩溃时的行为。
:::

## 提交论证与测试 {#submit}

让两个售票处交换已出票号的快照。通过取并集合并，测试重复送达、乱序到达和最后一份快照丢失。报告测试程序掌握的全局事实与各处的本地估计。分配票号时仍只依靠自己持有的额度。解释为何把超时请求自动改发另一处会破坏每个订单只发一张票的承诺，即使容量限制仍成立。

## 练习 {#exercises}

:::: exercise 选择额度 {#ex-7-1} ★
示例中哪些分配能满足所有不同订单？
::: solution
A 至少需要三张，B 至少一张。总共五张，$q=3$ 或 $q=4$ 均可。
```check
same(min(3,3)+min(1,2),4)
```
:::
::::

:::: exercise 跨分区重试 {#ex-7-2} ★★
A 的响应丢失后把 p 发到 B。假设 B 也接受该请求，哪条不变式仍成立？
::: solution nocheck
票池仍不相交，总数仍有上界。B 看不到 A 的记录，两处都可能向 p 发票。应把订单路由到原归属处，或协调这个决定。
:::
::::

:::: exercise 转让一张余票 {#ex-7-3} ★★★
为什么先给 A 复制一张余票、稍后再从 B 删除不安全？设计更安全的交接。
::: solution nocheck
重叠期间双方都能出售。先让 B 持久放弃该额度，再把有唯一标识的授权发给 A。A 要持久记录且至多接受一次，即使用完该额度也要记住。若授权丢失，票暂时不可用。重发同一授权可以恢复可用性。
:::
::::

## 自测 {#quiz}

```quiz
? 一个座位的失败案例中，收敛保证什么？
- [ ] 最多售出一张
- [x] 双方对超卖事实一致
- [ ] 自动退款
> 合并保留了两次增加。

? 什么阻止两处发出相同票号？
- [x] 互不相交的票池
- [ ] 相同的时钟
- [ ] 统计消息
> 每个号码只归一方。

? A 售罄时可能发生什么？
- [ ] A 自动使用 B 的额度。
- [ ] 场馆一定已满。
- [x] A 拒售但 B 还有余票。
> 分配额度牺牲了灵活性，换来本地可证明的安全性。
```
