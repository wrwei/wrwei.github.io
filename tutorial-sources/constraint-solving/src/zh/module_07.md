---
title: 综合项目：排出工作室开放日课表
part: 3
minutes: 85
needs: 模块 1 至 6 的传播、回溯、全局约束与罚分
lead: 展厅和教学室共用一位老师。排出课表，证明它的得分最优，再解释为什么两个单看都能接受的变动合起来会让活动办不成。
goals:
  - 把预约要求写成值域和作用域各异的约束
  - 构建求解器，用另一种表示逐一核对所有解
  - 解释无解的原因，并给变更后的要求找出最小修复方案
---

## 读清最终要求 {#project}

开放日是一次新的排课任务，共四个时段。**教学室**要安排折页 A、装订 B、浮墨染 C 和压印 D 各一场。每场占满一个时段，教学室一次只能上一门课。**展厅**举办一场展览 E，也占一个时段。折页组必须按 A、B、E 的严格顺序参加，中间无须预留空档。压印老师还负责讲解展览。C 有独立的老师和访客，可以与 E 同时进行。没有其他冲突。

| 活动 | 可用时段 | 首选时段 | 未满足的罚分 |
| --- | --- | --- | --- |
| A | 1, 2, 3 | 1 | 2 |
| B | 1, 2, 3 | 2 | 1 |
| C | 1、2、3、4 | 无 | 0 |
| D | 1, 2, 3, 4 | 3 | 3 |
| E | 3, 4 | 3 | 1 |

先别看解答，按场地和时段排一张表，并逐项列出罚分。保留所有并列最优方案。然后分别测试两项变动，再同时测试两项。第一项是 C 的老师第三时段后必须离开。第二项是展厅只能在第四时段开放。对每种情况都记录可行课表总数。若无解，请给出组织者可以手工核实的理由。

## 分清不同约束的作用域 {#model}

对教学室施加 $\operatorname{AllDifferent}(A,B,C,D)$，再加入 $A<B$、$B<E$ 和 $D\ne E$。最后一条管共用的老师。若把 E 也放进教室的全异约束，就需要五个不同的时段。若遗漏老师的规则，又会误让 D 与展览重叠。试试能否准确地因为老师冲突而拒绝 $(1,2,4,3,3)$。本课所有元组都按 A、B、C、D、E 排列。

实例很小，可以给每条规则单独存一张允许元组表。修订时先找出与当前各值域相容的行，再把这些行投影到该规则涉及的每个变量上。反复扫描，直到值域不再变化。挑出大小最小且不止一个值的值域，对每个候选值分别分支，再次传播。这里要统计**全部**可行课表，因此枚举结束后再排序。

## 对照两种独立的枚举 {#audit}

::: compute 先核对完整解集，再报告胜者
```python
from itertools import permutations, product

slots = range(1, 5)
before = [(i, j) for i in slots for j in slots if i < j]
tables = [('ABCD', list(permutations(slots))), ('AB', before), ('BE', before),
          ('DE', list(permutations(slots, 2)))]

def solve(dom):
    while True:
        changed = False
        for scope, allowed in tables:
            live = [row for row in allowed
                    if all(v in dom[x] for x, v in zip(scope, row))]
            if not live:
                return
            for i, x in enumerate(scope):
                kept = {row[i] for row in live}
                if kept != dom[x]:
                    dom[x] = kept
                    changed = True
        if not changed:
            break
    free = [x for x in dom if len(dom[x]) > 1]
    if not free:
        yield tuple(next(iter(dom[x])) for x in 'ABCDE')
        return
    x = min(free, key=lambda y: (len(dom[y]), y))
    for v in sorted(dom[x]):
        yield from solve({**dom, x: {v}})

def points(row):
    wishes = [(1, 2), (2, 1), (None, 0), (3, 3), (3, 1)]
    return sum(w for v, (goal, w) in zip(row, wishes) if v != goal)

def review(last_c, first_e):
    domains = dict(A={1,2,3}, B={1,2,3}, C=set(range(1, last_c+1)),
                   D=set(slots), E=set(range(first_e, 5)))
    found = list(solve(domains))
    audit = {}
    for a,b,c,d,e in product(slots, repeat=5):
        if not (a < b < e and c <= last_c and e >= first_e and d != e):
            continue
        if sorted((a,b,c,d)) != list(slots):
            continue
        audit[a,b,c,d,e] = 2*(a != 1) + (b != 2) + 3*(d != 3) + (e != 3)
    assert len(found) == len(audit)
    assert {row: points(row) for row in found} == audit
    if not found:
        return 0, None, []
    best = min(map(points, found))
    return len(found), best, sorted(row for row in found if points(row) == best)

for limits in [(4,3), (3,3), (4,4), (3,4)]:
    print(limits, review(*limits))
```
```output
(4, 3) (4, 1, [(1, 2, 4, 3, 4)])
(3, 3) (1, 3, [(1, 2, 3, 4, 3)])
(4, 4) (3, 1, [(1, 2, 4, 3, 4)])
(3, 4) (0, None, [])
```
每行开头分别是 C 最晚可选时段和 E 最早可选时段。随后是解的数量、最优罚分和所有最优方案。核对程序遍历 $4^5=1024$ 种赋值，通过排序检查教室占用情况。严格顺序加上 E 最晚只能取 4，自动排除了 A 和 B 取 4 的情况。同时对照字典和总数，就能发现重复输出、漏解和计分错误。
:::

## 公布课表和证明 {#deliver}

| 场地 | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| 教学室 | A | B | D | C |
| 展厅 | 空闲 | 空闲 | 空闲 | E |

只有 E 未能如愿，罚一分。零分课表要求 D 和 E 同在第三时段，共用的老师无法兼顾。无须依赖枚举就能证明这个方案最优。若只罚一分，D 仍须取 3，迫使 E 取 4。其余偏好必须全部满足。教学室剩余的一格只能给 C，因此最优解唯一。

展览举行时，教学室必有一门课。A 和 B 已结束，D 的老师正在展厅，所以 **C 与 E 必须同时进行**。两个变动合起来让这一点无法实现。恢复 C 的第四时段，或恢复展厅的第三时段，任选其一就能解决问题，中间两次试验正好验证了这一点。把两种修复方案及罚分都报给组织者，由其决定协商哪一项时间限制。

## 练习 {#exercises}

:::: exercise 检查一份差点过关的课表 {#ex-7-1} ★
为什么 $(1,2,4,3,3)$ 虽然满足所有偏好，仍应被核对程序拒绝？
::: solution
教学室安排合法，学员也能按顺序参加。可是 D 和 E 在第三时段都需要压印老师，违反 $D\ne E$。零罚分无法消除这个冲突。
```check
same([(i<j<e, len({i,j,k,h})==4, h!=e) for i,j,k,h,e in [(1,2,4,3,3)]],[(True,True,False)])
```
:::
::::

:::: exercise 不用程序数解 {#ex-7-2} ★★
仅按展览时段分类，推导原问题的解数。
::: solution
E 取 3 时，A 和 B 只能依次取 1、2。E 取 4 时，从前面三个时段任选两个，较早的给 A。无论哪种，C 与 E 同时，D 用剩下的时段。共有 $1+3=4$ 个解。
```check
same(sum(i<j<e for e in (3,4) for i in (1,2,3) for j in (1,2,3)),4)
```
:::
::::

:::: exercise 调整展览罚分 {#ex-7-3} ★★★
在原始要求中把 E 的罚分从 1 提到 3。新的最优分数是多少？哪些课表能达到？
::: solution
D 和 E 至少有一个错过第三时段，至少罚三分。要达到这个下界，A 和 B 都必须如愿。课表 $(1,2,4,3,4)$ 和 $(1,2,3,4,3)$ 都能做到。其他方案都还要为 B 加罚。
```check
same(sorted((2*(i!=1)+(j!=2)+3*(d!=3)+3*(e!=3),(i,j,e,d,e)) for i in (1,2) for j in (2,3) for e in (3,4) for d in range(1,5) if i<j<e and len({i,j,e,d})==4)[:3],[(3,(1,2,3,4,3)),(3,(1,2,4,3,4)),(7,(1,3,4,2,4))])
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么不把 E 纳入教学室的全异约束？
- [ ] 它不占时间。
- [x] 它使用展厅。
- [ ] 它不需要老师。
> 场地独立，但老师仍需要一条防冲突规则。

? 怎样证明一分最优？
- [x] 有一分方案，而且冲突排除了零分
- [ ] 求解器的分支顺序
- [ ] 一次成功运行，未做比较
> 可行方案的代价恰好达到下界。

? 为什么同时实施两项变动会无解？
- [ ] 展览需要教学室。
- [ ] 所有未满足的偏好都会被禁止。
- [x] C 必须与 E 同时进行，却失去了该时段。
> 教学室的另外三门课都无法排在展览时段。
```
