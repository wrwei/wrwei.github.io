---
title: 项目实战——评审六台终端的设计
part: 3
minutes: 85
needs: 功能分配、接收规则、预算与降级路径
lead: 六名学生同时刷卡。即便接收方忽略重复回复，它仍会占用链路时间。为有见证的试验选定设计，并说明其局限。
goals:
  - 结合物理分配、时序与消息语义
  - 在相同突发和故障情形下比较候选链路
  - 撰写包含剩余风险与验证步骤的决策记录
---

## 约定试点范围 {#brief}

每台终端沿用 K 方案，六台共用登记服务的发送链路。假定六份预约回复同时备妥，链路初始空闲。每帧含开销共 1,000 字节。分别测试普通突发和首份回复后紧跟一份完全相同副本的突发。本练习中，登记协议也携带尝试标识，接收端抑制重复消息的影响。副本仍会占用容量。

| 试点条件 | 通过规则 |
| --- | --- |
| 正常突发，有或没有副本 | 六份均在 B 的 1,050 毫秒分配内，并正常放行 |
| 第六台终端只收到过期柜位回复 | 第六台转人工，始终不放行，其余五台正常 |
| 每条显示指引 | 不晚于 2,000 毫秒完整显示 |

B 在链路外耗时 750 毫秒。C 在观测有效时耗时 700 毫秒。遇到过期回复时，第六台终端将其丢弃，在超时前也收不到匹配的 C 结果。P 为 120 毫秒，D 为 180 毫秒，M 为 300 毫秒。两项检查在 P 完成时同时开始。独立定时器在 1,600 毫秒提交转人工决定。过期情形也要满足 B 的分配。假定其他输入都允许领取，且通信硬件能承受给定负载。

## 分开记录服务表现与分配是否满足 {#replay}

运行程序前先预测速率为 160 千比特每秒时，六帧和七帧下最后一台终端的预约延迟。千比特按十进制计，160 千比特每秒就是每毫秒 160 比特。比较三种情形，分别是普通突发、带副本的突发，以及既有副本又有过期柜位回复的突发。假设价格随速率提高，选择所列速率中满足三种情形的最低者。程序记录每次突发中每台终端首份可用预约回复。

::: compute 用三种速率回放相同突发
```python
from fractions import Fraction

def burst(rate, duplicate=False, stale=False):
    order = [1, 2, 3, 4, 5, 6]
    if duplicate:
        order.insert(1, 1)
    first = {}
    for position, kiosk in enumerate(order, 1):
        end = Fraction(position*8000, rate)
        first.setdefault(kiosk, end)
    rows = []
    for kiosk, link in sorted(first.items()):
        booking = 750 + link
        bay = float('inf') if stale and kiosk == 6 else 700
        decision = 120 + max(booking, bay) + 180
        normal = decision < 1600
        visible = (decision if normal else 1600) + 300
        rows.append((kiosk, booking, normal, visible))
    expected = {6} if stale else set()
    referrals = {k for k, b, normal, v in rows if not normal}
    within = all(b <= 1050 for _, b, _, _ in rows)
    prompt = all(v <= 2000 for _, _, _, v in rows)
    service = prompt and referrals == expected
    return (float(rows[-1][1]), sorted(referrals),
            float(rows[-1][3]), within, service, within and service)

for rate in [80, 160, 200]:
    for copy, stale in [(False, False), (True, False), (True, True)]:
        print(rate, copy, stale, burst(rate, copy, stale))
assert burst(200, True, True) == (1030, [6], 1900, True, True, True)
assert burst(160, True, False)[-3:] == (False, True, False)
assert burst(80, False, False)[-3:] == (False, False, False)
```
```output
80 False False (1350.0, [6], 1900.0, False, False, False)
80 True False (1450.0, [5, 6], 1900.0, False, False, False)
80 True True (1450.0, [5, 6], 1900.0, False, False, False)
160 False False (1050.0, [], 1650.0, True, True, True)
160 True False (1100.0, [], 1700.0, False, True, False)
160 True True (1100.0, [6], 1900.0, False, True, False)
200 False False (990.0, [], 1590.0, True, True, True)
200 True False (1030.0, [], 1630.0, True, True, True)
200 True True (1030.0, [6], 1900.0, True, True, True)
```
每行开头是速率、有无副本和有无过期回复。随后元组给出第六台的 B 耗时、转人工终端编号和第六台的显示完成时间。最后三项依次判定 B 是否满足分配、服务是否达标（路径正确且按时显示），以及两项是否同时通过。柜位检查耗时为无穷大表示在超时前无法提供有效结果。160 千比特每秒时，第七帧把 B 推至 1,100 毫秒。六台仍可正常放行，但违反分配。200 千比特每秒时，七帧耗时 280 毫秒，B 还剩 20 毫秒裕量。过期情形有意等待超时。还要用独立指令日志确认转人工后没有自动放行。
:::

## 论证所选设计 {#decision}

在该流量范围内，推荐将 200 千比特每秒的方案送入有见证的试验。模型假定可立即使用空闲链路且无竞争流量。用同步采集核查前一帧、实际线上帧长和独立定时器调度。继续评审断电时的印刷指引。本试验结果尚不能证明学生确实领到可用套件。

## 提交评审材料 {#deliver}

提交功能依赖图、物理负责方与跨界交互方向、标明版本的回复契约，以及九次运行的裕量表。再加一条 200 千比特每秒下的轨迹，设七帧突发备妥时，前面还有两个各 1,000 字节的完整帧等待发送。标出首先违反的预算，并提出接口或调度改动。列出[系统集成](../systems-integration/index_ZH.html)时需要的观察，以区分定时器错误、排队和无法识别的回复。

## 练习 {#exercises}

:::: exercise 正常的最后一台终端 {#ex-7-1} ★
200 千比特每秒、有一份副本且无过期回复时，求最后一台的决策与可见响应时间。
::: solution
B 耗时 1,030 毫秒，比 C 更慢。决策在 1,330 毫秒完成。再加 300 得 1,630 毫秒，距离可见时限还有 370 毫秒。
```check
same(2000-(120+max(1030,700)+180+300),370)
```
:::
::::

:::: exercise 隐藏的一帧 {#ex-7-2} ★★
速率为 200 千比特每秒，七帧备妥时，前面还有一帧 1,000 字节的数据等待发送。首先违反哪项主张？
::: solution
八帧需 320 毫秒。B 达到 1,070 毫秒，超过分配 20 毫秒。决策在 1,370 毫秒，仍早于截止时刻，显示在 1,670 毫秒完成。及时显示会掩盖分配超限。
```check
same(750+8*8000/200-1050,20)
```
:::
::::

:::: exercise 两帧竞争流量 {#ex-7-3} ★★★
允许七帧前排着两个各 1,000 字节的完整帧。保持链路预算 300 毫秒。求足够的最低速率，并给出维持 200 千比特每秒的替代方案。
::: solution
九帧共 72,000 比特。除以 300 毫秒得 240 千比特每秒，恰无裕量。若保持 200 千比特每秒，可预留无竞争帧的发送窗口，窗口开始时也不能有残余帧。要验证预留窗口不会在突发前引入未计入预算的等待。
```check
same(9*8000/300,240)
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么要模拟被忽略的副本？
- [ ] 发第二份许可
- [x] 它仍占用链路时间
- [ ] 它改变柜位传感器
> 重复抑制发生在传输之后。

? 160 千比特每秒、七帧且柜位正常时，什么不满足要求？
- [x] B 的分配
- [ ] 可见响应限值
- [ ] 所有正常放行
> 分支可能在外部时限失守前就突破分配。

? 在模型之外，哪项观察能检验过期情形？
- [ ] 链路价格
- [ ] 标签数量
- [x] 转人工后的指令
> 及时消息无法排除后续错误放行。
```
