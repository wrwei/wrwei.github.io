---
title: 正确的动作以错误的顺序发生
part: 2
minutes: 55
needs: 状态转移与拼图的两种损失
lead: 两项检查都正确批准了版本 7。最后一次编辑将图案改成版本 8，主持人却仍看得到清空许可。
goals:
  - 描绘控制动作与反馈路径
  - 识别可能不安全的控制动作的情境、时序与持续时间
  - 通过交错事件寻找反例
---

## 控制器认为发生了什么？ {#loop}

面板控制许可，主持人操作棋盘，玩家仍能编辑。棋盘报告版本，图册报告保存完成情况。面板内部对过程的认识可能落后于被控状态。画出命令与两条反馈路径，在每条箭头上标出版本、发送时刻与接收时刻。

分析一个动作时，考察未提供、提供、时序和持续时间如何与情境相互作用。练习参考了 [STPA 手册](https://psas.scripts.mit.edu/home/get_file1.php?name=STPA_Handbook.pdf)。在一种状态下应拒绝许可，在另一种状态下拒绝却可能造成其他损失。

| 许可行为 | 相关情境 | 危险状态 |
| --- | --- | --- |
| 未提供 | 棋盘已保存，交接等待至期限 | H2 |
| 提供 | 最近编辑尚无完整副本 | H1 |
| 过早 | 最后一块仍在保存 | H1 |
| 持续过久 | 批准后又有新编辑 | H1 |

## 静态树遗漏了时序竞争 {#interleave}

从已保存的版本 7 开始。枚举一次编辑、一次检查请求、一次点按尝试的所有排列。第一种策略把批准一直保留到使用时。第二种保存获批版本，在清空时与实际棋盘版本比较，并把比较和清空合成一个不可分割的动作。成功清空后轨迹结束。

::: compute 在六种顺序中寻找版本丢失
```python
from itertools import permutations

def loss(order, guard):
    current, saved, approved = 7, 7, None
    for event in order:
        if event == 'check':
            approved = current if current == saved else None
        elif event == 'edit':
            current += 1
        elif approved is not None and (not guard or approved == current):
            return current != saved
    return False

orders = list(permutations(('check', 'edit', 'press')))
for guard in (False, True):
    bad = [order for order in orders if loss(order, guard)]
    print(guard, bad)
    assert len(bad) == (0 if guard else 1)
```
```output
False [('check', 'edit', 'press')]
True []
```
第一种策略下，先检查、再编辑、后点按会丢失版本 8。两项检查在执行时都没有出错。带条件的动作阻止了六条轨迹中的这类损失。若旧提示仍然可见，还要处理 H1 中的误导性许可。既要检查提示，也要检查它所授权的动作。
:::

## 哪些条件必须保持？ {#assumptions}

带条件的动作依赖场次内版本号不复用、已保存副本保持完好。若比较与清空之间可插入编辑，推理就会失效。检查实现中这两步之间能否交错其他动作，并在该位置明确插入编辑来挑战模型。

## 练习 {#exercises}

:::: exercise 被阻止的点按 {#ex-5-1} ★
第一种策略下，先编辑、再检查、后点按会怎样？
::: solution nocheck
当前版本变为 8，已保存的仍为 7。检查拒绝批准，点按无效果。
:::
::::

:::: exercise 旧消息 {#ex-5-2} ★★
面板在棋盘报告 8 后才收到 7 的批准。给出反馈规则与测试。
::: solution nocheck
批准绑定版本。当前为 8 时忽略版本 7 的批准。按两种顺序送达消息，检查 8 到来时先前许可均被撤回。
:::
::::

:::: exercise 编号复用 {#ex-5-3} ★★★
新场次再次从版本 7 开始。给出仅核对版本的反例及更强的标识。
::: solution nocheck
保留旧批准 7，再开始一个同样编号为 7 但未保存的新棋盘。编号相等，内容却无关。使用场次与版本组成的标识，重置未用许可并检查实际保存内容。
:::
::::

## 自测 {#quiz}

```quiz
? 在造成损失的轨迹中，有效批准后什么发生了变化？
- [ ] 旧回执的写法
- [x] 棋盘版本
- [ ] L1 的定义
> 编辑会让准确反馈过时。

? 哪种动作可能导致 H2？
- [x] 已保存并等待交接，仍拒绝许可直至期限
- [ ] 及时正确地许可
- [ ] 拒绝未保存版本
> 下一位玩家需要开始回合的机会。

? 六种顺序的检查覆盖什么？
- [ ] 所有长轨迹
- [ ] 所有实现
- [x] 所列事件各一次
> 更多事件会产生新的交错顺序。
```
