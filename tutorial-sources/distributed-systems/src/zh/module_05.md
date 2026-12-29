---
title: 两项预订必须一起生效
part: 2
minutes: 55
needs: 本地事务与持久承诺
lead: 会议预订同时需要房间与投影仪，分别由不同服务管理。一方已就绪，另一方沉默。谁能安全地决定中止？
goals:
  - 区分原子提交与共识
  - 追踪两阶段提交的持久状态
  - 构造参与者不得不等待的故障
---

## 谁的同意不可缺少？ {#contract}

两个独立的资源管理器分别管理房间与投影仪。客户端要求同一事务编号得到一个持久结果，两项预订要么都提交，要么都中止。提交必须获得每位参与者同意。若无故障且全体同意，就希望提交。这种**原子提交**问题对成功的要求比[模块 4](module_04_ZH.html#slot)选择任意提议值更严格。

## 投票带来持久义务 {#phases}

在**两阶段提交**中，协调者确定参与者集合并要求各方准备。无法预留资源的一方投反对票，可以在本地中止。投赞成票前，必须先持久记录足够的信息，保证崩溃后仍能执行任一结果，并阻止资源被冲突使用。赞成票使参与者进入已准备状态，失去单独中止的自由。

只有全体参与者都投了赞成票，协调者才能决定提交。若在作出决定前收到反对票或等待超时，协调者可以决定中止。协调者在公布决定前必须将唯一的决定写入稳定存储。各参与者将执行结果持久化，释放不再需要的资源，然后发回确认。同一事务的重复消息不能产生额外效果。这里假设只有一个协调者，且它能从稳定存储中恢复。若还要求读者同时看见各处的更新，就需要额外的隔离规则。

## 并排比较两次执行 {#block}

::: compute 让房间服务暂时收不到协调者的决定
```python
from itertools import product

def history(projector_yes, informed):
    room = 'prepared'
    log = 'commit' if projector_yes else 'abort'
    projector = log
    if informed:
        room = log
    return room, projector, log

possible = {}
for vote, delivered in product([False,True], repeat=2):
    room, projector, decision = history(vote, delivered)
    possible.setdefault(room, set()).add(decision)
    print(room, projector, decision)
assert possible['prepared'] == {'abort','commit'}
```
```output
prepared abort abort
abort abort abort
prepared commit commit
commit commit commit
```
两种情形中房间服务都投了赞成票，之后再没收到消息。一种情形中投影仪已提交，另一种中它拒绝了。若房间服务联系不上知道更多信息的节点，单独作出任何一种决定都会在某种情形下破坏一致性。此时必须等待。这种**阻塞**是协议为此付出的进展代价。通信恢复后可查询已记录的结果。
:::

## 练习 {#exercises}

:::: exercise 谁能反对？ {#ex-5-1} ★
投票前投影仪未通过本地可用性检查。它能怎么办？
::: solution nocheck
投反对票并中止本地操作。没有它的赞成票，协调者无法提交。
:::
::::

:::: exercise 决定之后重启 {#ex-5-2} ★★
协调者记录了提交并通知房间，随后重启，尚未通知投影仪。应该发什么？
::: solution nocheck
向完成情况不明的参与者重发同一编号的提交决定。崩溃不抹掉已有决定，重发不得再分配一个房间。
:::
::::

:::: exercise 多数表决哪里不对？ {#ex-5-3} ★★★
增加餐饮服务。房间和餐饮赞成，投影仪反对。能否由多数决定成功？
::: solution nocheck
不能。多个副本可以共同保存同一日志项的决定，但独立服务控制不同资源。复制协调者也无法让缺失的投影仪变得可用。
:::
::::

## 自测 {#quiz}

```quiz
? 参与者何时不再能自行中止？
- [ ] 仅在收到提交后
- [ ] 每次超时时
- [x] 持久作出赞成承诺后
> 协调者可能已依据该票作出决定。

? 宣布提交前必须做什么？
- [ ] 未决定就释放全部预留。
- [x] 持久记录决定。
- [ ] 遗忘事务编号。
> 恢复后必须重现相同结果。

? 已准备状态下等待有什么代价？
- [x] 其他用户可能无法取得资源。
- [ ] 需要第二个决定。
- [ ] 投票自动撤销。
> 参与者必须保留提交的能力。
```
