---
title: 迁就老师的时间偏好要付出多少代价？
part: 3
minutes: 55
needs: 模块 5 的全异约束、求和与最小值
lead: 两位老师都想在唯一教室上第一节课，另一位希望避开最后一节。给取舍标上分值，找出所有最优课表。
goals:
  - 把偏好写成作用于少数变量的罚分
  - 推导部分赋值的乐观下界
  - 剪枝时保留所有并列最优解
---

## 先约定怎样权衡 {#penalties}

把 C 的可用时间延长到第四时段。A 和 B 仍只能选 1、2，D 四个时段都可以选。保留一间教室的全异约束，不要求先后顺序。按[预留时段的推断](module_05_ZH.html#reserve)，C 和 D 只能选 3、4。把缩小后的值域和教室约束都当作硬性要求。下面每条软规则会增加罚分，总分越低越好。分值是为这场虚构活动设定的。

| 偏好 | 罚分 | 作用域 |
| --- | --- | --- |
| 折页希望在时段 1 | 未满足加 2 | A |
| 装订希望在时段 1 | 未满足加 4 | B |
| 压印希望在时段 3 | 未满足加 1 | D |
| 一名访客要听 A、C 两场 | 中间每空一个时段加 1 | A, C |

用 $[P]$ 表示条件 P 成立时取 1，否则取 0。缩小值域后，C 总比 A 晚。总代价为 $F=2[A\ne1]+4[B\ne1]+[D\ne3]+C-A-1$。在 $(1,2,3,4)$ 中，装订错过第一时段，压印错过第三时段，访客还要等过第二时段。总罚分是 $4+1+1=6$。只要满足硬性要求，课表就可行，与评分高低无关。

## 这个分支最少可能罚几分？ {#bound}

对每一项代价，在它涉及的变量的当前值域上单独取最小值，再相加得到下界 L。任何合法补全方案的每一项都不会小于对应的最小值。各项取到最小时所需的选择可能互相冲突。例如在根节点，A 和 B 单独看都可以不罚分，但只有一门课能在第一时段上。下界即使很松，仍然有效。

目前找到的可行完整课表中的最低代价是最优值的**上界** U。分支定界法在 $L>U$ 时剪去该分支。若只需一个最优解，已有可行方案后还可以剪去 $L=U$ 的分支。这里要找全并列解，因此相等时仍须继续。

## 先照顾违约罚分更高的请求 {#search}

::: compute 用全部教室使用顺序核对剪枝搜索
```python
from itertools import permutations

domains = [(1, 2), (1, 2), (3, 4), (3, 4)]

def lower(rows):
    a, b, c, d = rows
    return (2 * (1 not in a) + 4 * (1 not in b) + (3 not in d)
            + min(j - i - 1 for i in a for j in c))

def optimise():
    best, winners, cuts = float('inf'), [], []
    def visit(prefix):
        nonlocal best, winners
        rows = [(prefix[i],) if i < len(prefix)
                else tuple(v for v in row if v not in prefix)
                for i, row in enumerate(domains)]
        if not all(rows):
            return
        bound = lower(rows)
        if bound > best:
            cuts.append((prefix, bound))
            return
        if len(prefix) == 4:
            if bound < best:
                best, winners = bound, []
            winners.append(prefix)
            return
        for v in reversed(rows[len(prefix)]):
            visit(prefix + (v,))
    visit(())
    return best, sorted(winners), cuts

best, winners, cuts = optimise()
print(best, winners)
print(cuts)
audit = [(2*(a != 1) + 4*(b != 1) + (d != 3) + c-a-1, (a,b,c,d))
         for a,b,c,d in permutations(range(1, 5)) if a <= 2 and b <= 2]
assert best == min(cost for cost, row in audit)
assert winners == sorted(row for cost, row in audit if cost == best)
```
```output
3 [(2, 1, 3, 4), (2, 1, 4, 3)]
[((1,), 5)]
```
按降序先试 $A=2$，这样 B 就能取 1。课表 $(2,1,4,3)$ 和 $(2,1,3,4)$ 都罚 3 分。前者让访客等一个时段，后者让压印老师多付一分。若 $A=1$，前向检查会把 B 限定为 2，访客也至少要等一个时段，下界为 $4+1=5$。这两个补全方案都可以跳过。到达叶节点时每个值域都只有一个值，所以下界等于实际代价。
:::

## 看看每一分由谁承担 {#review}

两个并列方案影响的人不同。除了总分，还应列出每一项罚分，方便组织者审视取舍。如果一位老师确实无法留到第四时段，就把该值从值域中删掉。若只加一笔有限的罚分，求解器可能选择承受这笔代价。一般模型可参考 [Poole 和 Mackworth 对分解式优化的介绍](https://artint.info/3e/html/ArtInt3e.Ch4.S8.html)。

## 练习 {#exercises}

:::: exercise 给另一种顺序计分 {#ex-6-1} ★
课表 $(1,2,4,3)$ 的罚分是多少？
::: solution
装订错过第一时段，罚四分。压印得到第三时段，访客要等第二和第三两个时段。合计 $4+2=6$。
```check
same(2*(1!=1)+4*(2!=1)+(3!=3)+4-1-1,6)
```
:::
::::

:::: exercise 加强下界 {#ex-6-2} ★★
在根节点把两项第一时段请求合并，计算最小值时要求两门课错开。其他项仍独立计算，下界变成多少？
::: solution
A 与 B 恰有一个错过第一时段。选择较轻的罚分需要两分，另外两项各自可以为零。新下界为 2，比最优值少一分。
```check
same(min(2*(i!=1)+4*(j!=1) for i in (1,2) for j in (1,2) if i!=j),2)
```
:::
::::

:::: exercise 改变访客等待时间的权重 {#ex-6-3} ★★★
访客每空一个时段的罚分翻倍。原来的两个最优解哪个还保留？之前落选的方案有可能胜出吗？
::: solution
课表 $(2,1,3,4)$ 无须等待，仍为 3 分。另一个上升到 4 分。其他方案原来就至少 6 分，代价只可能不变或上升。因此最优解唯一。
```check
same(sorted((2*(i!=1)+4*(j!=1)+(h!=3)+2*(k-i-1),(i,j,k,h)) for i,j in [(1,2),(2,1)] for k,h in [(3,4),(4,3)])[:2],[(3,(2,1,3,4)),(4,(2,1,4,3))])
```
:::
::::

## 自测 {#quiz}

```quiz
? 这个最小化问题的上界来自哪里？
- [x] 一张完整可行的课表
- [ ] 对访客耐心的猜测
- [ ] 尚未填完的低分方案
> 真正的最小值不会高于任何可行方案的代价。

? 各罚分项单独取最小值为什么可能低估？
- [ ] 所有最小值都为负。
- [ ] 它们总会重复计入某一项。
- [x] 各自最便宜的选择可能冲突。
> A 和 B 不能同时如愿。

? 当前最好代价为 3，要找全所有最优解，哪个分支可以剪掉？
- [ ] 下界为 3
- [x] 下界为 4
- [ ] 下界为 2
> 只有下界为 4 时，才能排除改进或打平的可能。
```
