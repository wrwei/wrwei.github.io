---
title: 哪一方先升级？
part: 3
minutes: 55
needs: 模块 2 的标识与集合基础
lead: 票务平台准备发布新版消息。剧院今晚就能升级在线读票器，备用服务台的团队却要到周五才能升级。找出保留两条路径的发布顺序。
goals:
  - 用发送方与接收方之间的关系描述兼容性
  - 检验中间状态与回退
  - 定义旧版本退出所需的证据
---

## 说明仍在流通的版本 {#matrix}

起初平台签发版本 1。有效旧票可在切换到版本 2 后继续流通。每台读票器可能只支持版本 1、支持两个版本或只支持版本 2。只有通过[模块 2](module_02_ZH.html)的用例证明含义和结果均一致，才算支持该版本。

平时在线读票器能在服务台停用时独立工作。这里采用较强的发布条件，要求任一条路径都能单独承担任务。设 $V$ 为仍可能出示的版本集合，$G$ 为入口能理解的版本，$D$ 为服务台能理解的版本。要求 $V\subseteq G\cap D$。

## 检查每次转换 {#sequence}

::: compute 尝试前三项变更的全部顺序
```python
from itertools import permutations

def trace(order):
    valid, gate, desk = {1}, {1}, {1}
    for step in order:
        if step == 'G': gate.add(2)
        if step == 'D': desk.add(2)
        if step == 'X': valid.add(2)
        if not valid <= (gate & desk):
            return "blocked at " + step
    return "ready"

for order in permutations('GDX'):
    print(''.join(order), trace(order))
```
```output
GDX ready
GXD blocked at X
DGX ready
DXG blocked at X
XGD blocked at X
XDG blocked at X
```
首次签发版本 2 的操作 X 必须晚于两台读票器升级。按此模型，两台读票器的先后不限。最早可行日期取决于较慢的一方。协调方可以请平台提前安装软件，但关闭新版签发功能。安装和启用是两项不同变更。
:::

## 版本回退 {#back}

发生缺陷后停止签发版本 2 并不会收回已售票。两台读票器应继续支持这些票，或安排经测试的换票流程并通知持票人。删除版本 1 支持前，签发方须确认最后有效日、所有延期情况和离线副本的处理方法。入口日志没有新记录无法证明旧票已过期。

## 练习 {#exercises}

:::: exercise 两种顺序 {#ex-6-1} ★
六种顺序中有几种通过所有中间检查？
::: solution
两种，GDX 和 DGX。二者都将 X 放在最后。
```check
same(2*1,2)
```
:::
::::

:::: exercise 失去服务台支持 {#ex-6-2} ★★
即使在线入口测试全部通过，GXD 违反了什么？
::: solution nocheck
X 后，版本 2 的持票人可能在入口故障时来到，而服务台仍只接受版本 1。
:::
::::

:::: exercise 改变条件 {#ex-6-3} ★★★
若每张票交给任一支持它的读票器即可，而且两台都保证在线，哪个更弱的关系能表达这项承诺？
::: solution nocheck
$V\subseteq G\cup D$。它允许两台读票器分工，不能保证任何一台单独停用后仍可运行。
:::
::::

## 自测 {#quiz}

```quiz
? 流通版本集合应包括什么？
- [x] 有效持票人可能出示的所有版本
- [ ] 只包括最新安装的软件
- [ ] 只包括昨天出现的版本
> 已签发的票可以跨版本继续有效。

? 本例周五前可以做什么？
- [ ] 删除全部旧支持
- [ ] 立即签发版本 2
- [x] 升级在线读票器并保留旧版本支持
> 准备工作可以早于启用。

? 哪项证据支持旧版退出？
- [ ] 平静的一天
- [x] 包含延期情况且经核对的到期记录
- [ ] 只测版本 2 且通过
> 旧版退出需要核清未完结的承诺。
```
