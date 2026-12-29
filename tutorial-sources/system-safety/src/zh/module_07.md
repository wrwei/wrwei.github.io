---
title: 项目——质疑拼图交接方案
part: 3
minutes: 85
needs: 最小割集、不安全交互与保障主张
lead: 下次拼图活动有三种候选面板。一种会丢失图案，一种会提供误导性操作，另一种在每次编辑时撤销许可。找出最短的见证轨迹。
goals:
  - 探索有界的动作序列集
  - 区分错误提示与实际损失
  - 提交范围明确的保障论证及未决问题
---

## 与社团约定模型 {#scope}

从未保存的版本 0 和未放行的面板开始。编辑产生下一版本，保存为当前版本建立完整记录，检查仅在保存版本匹配时允许清空。点按尝试清空，移除后轨迹结束。动作不可分割。模型保留最近一次保存，假定一个场次内版本唯一，并排除副本损坏。对完整社团系统仍需为这些假设提供证据。 记录的一个保存编号代表最近一次完整保存，更新编号不会删除归档副本。轨迹止于移除，因此无法检验后续清理是否会删除副本。

| 策略 | 编辑之后 | 点按之时 |
| --- | --- | --- |
| latch | 保留许可 | 信任许可 |
| recheck | 保留许可 | 还需比较保存版本 |
| revoke | 撤销许可 | 还需比较保存版本 |

程序用 E、S、C、P 分别表示编辑、保存、检查和点按。对 H1 记录首次误导性许可，对 L1 记录无副本时的实际移除。对 L2 检查一项范围有限的进展主张。在本模型中，稳定棋盘保存后，立即检查再点按必须完成交接。这样能检验按该次序操作能否成功交接。若动作可无限延迟，就无法据此证明符合 [S2](module_01_ZH.html#compete) 的时限要求。

## 先搜索短轨迹 {#explore}

::: compute 枚举最多五个动作的所有序列
```python
from itertools import product

def replay(word, policy):
    current, saved, offered = 0, None, False
    hazard = False
    for action in word:
        if action == 'E':
            current += 1
            if policy == 'revoke':
                offered = False
        elif action == 'S':
            saved = current
        elif action == 'C':
            offered = current == saved
        elif action == 'P' and offered:
            if policy == 'latch' or current == saved:
                return hazard, current != saved, True
        hazard |= offered and current != saved
    return hazard, False, False

def shortest(policy):
    found = [None, None]
    for length in range(6):
        for steps in product('ESCP', repeat=length):
            word = ''.join(steps)
            h1, l1, _ = replay(word, policy)
            for i, seen in enumerate([h1, l1]):
                if seen and found[i] is None:
                    found[i] = word
    return found

for policy in ('latch', 'recheck', 'revoke'):
    print(policy, shortest(policy))
    assert replay('SCP', policy) == (False, False, True)
    for prefix in product('ESCP', repeat=2):
        word = ''.join(prefix)
        if not replay(word, policy)[2]:
            assert replay(word + 'SCP', policy)[1:] == (False, True)
assert shortest('latch') == ['SCE', 'SCEP']
assert shortest('recheck') == ['SCE', None]
assert shortest('revoke') == [None, None]
```
```output
latch ['SCE', 'SCEP']
recheck ['SCE', None]
revoke [None, None]
```
SCE 依次保存、检查、编辑。前两种策略仍显示许可。末尾加 P 后，第一种丢失图案，第二种拒绝点按。第三种在五步以内没有出现这两类见证。断言还在每个尚未终止轨迹的两步前缀之后，检验稳定的 SCP 交接。最后两个标志应分别表示没有损失、完成移除。这只检查了规定结尾下的进展。搜索还包括没有点按的历程，因而不能据此认定所有历程都能完成交接。
:::

## 谨慎超越搜索界限 {#argue}

对 revoke 考虑不变式“存在许可蕴含当前版本已保存”。初始无许可，编辑会撤销许可，保存使后件为真，检查根据相等性设置许可，被拒绝的点按不改变状态。成功点按核对相等后结束轨迹。由这些情形可把论证扩展到本模型的所有有限轨迹。论证依赖模型对保存的定义，以及编辑和撤销许可不可分割的假设。

## 提交含质疑的评审 {#deliver}

提交三组见证与 SCEP 逐步状态表，推荐一种策略供社团继续试验。附上两种损失的危险登记表、一条保存不完整的失效模式记录、早先面板的最小割集，并注明模型排除了哪些路径。说明为何代码本身无法排除共享预览割集 C。程序中的字母 C 表示检查动作，与故障树事件不同。

为每项未决主张指定负责人和挑战性测试。加入部分保存动作，使其记录正确版本号却漏掉一个方块。另设真实完整性标志，指出哪一步推理失效。提出改动后仍要保留成功交接测试。

## 练习 {#exercises}

:::: exercise 重放前缀 {#ex-7-1} ★
recheck 在 SCE 之后状态如何？
::: solution nocheck
当前版本为 1，保存版本为 0，许可为真。H1 已出现，但还没有点按移除内容。
:::
::::

:::: exercise 为何最短？ {#ex-7-2} ★★
从初始状态出发，为什么 latch 不可能在三步内丢失图案？
::: solution nocheck
先要保存和检查才能出现许可，再编辑一次才会使许可过期。只有第四步才能在过期时点按。
:::
::::

:::: exercise 前提破坏 {#ex-7-3} ★★★
用 F 表示带正确编号的不完整保存。若仍仅比较版本，给出 revoke 丢失图案的轨迹并修补论证。
::: solution nocheck
FCP 使编号相等，却没有完整记录。检查与点按均接受。移除时若同时核对实际存储内容与标识，就能阻止这条通往 L1 的路径。若还要排除 H1，提供许可时就要完整比对，后续若有部分保存使原证据失效，还须撤销许可。应保证所比较的记录在移除时以及约定的保留期内均完好。
:::
::::

## 自测 {#quiz}

```quiz
? 哪种策略在 SCEP 中显示旧许可但阻止损失？
- [ ] latch
- [x] recheck
- [ ] revoke
> 第二种策略在点按时仍比较版本。

? 哪项主张需要计时证据？
- [ ] SCE 的长度
- [ ] 一次相等性检查
- [x] 期限前完成交接
> 仅有动作顺序无法知道耗时。

? 什么能将结果扩展到更长的模型轨迹？
- [x] 每个动作都保持的不变式
- [ ] 五项通过的测试
- [ ] 一份额外日志副本
> 初始情形与转移情形支持归纳。
```
