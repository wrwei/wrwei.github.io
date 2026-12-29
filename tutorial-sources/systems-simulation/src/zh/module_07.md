---
title: 项目实践：安排归还时段
part: 3
minutes: 80
needs: 事件模型、确认证据与配对实验
lead: 器材室可以增派一名检查员、把两名学生的预约一起移到稍晚的时段，或同时采取两项措施。找出能应对检查时长不确定性的方案，并说明如何在现场检验。
goals:
  - 设定班次层面的验收准则
  - 精确枚举有限输入分布
  - 区分仿真结果与现场应用结论
---

## 登记研究方案 {#project}

保持三个位置，比较一名和两名检查员。预约可沿用紧凑安排，也可把第 3 分钟的两次到达都移到第 5 分钟。只要**任一**学生被拒或到达后等待严格超过四分钟，该班次就算失败。器材室要求长检查概率 $p$ 分别为 0.3、0.5、0.7 时，失败概率均不超过 0.10。假定检查时长独立，人人准时赴约。预约开始前的等待未纳入指标。

潜在时长向量只有 $2^6=64$ 种。某个含 $k$ 个长任务的特定向量的概率为 $p^k(1-p)^{6-k}$。即使某项任务后来被拒，也枚举其时长，未使用的抽样值会在求和中消去。这样可以消除给定模型的蒙特卡洛误差。实验用精确分数传入各概率，仅在显示时舍入。

## 审核所有输入路径 {#paths}

::: compute 发现首次违规即停止
```python
from fractions import Fraction
from itertools import product

def fails(crew, slot, durations):
    free = [0]*crew
    ends = []
    for a,d in zip([0,1,2,slot,slot,9], durations):
        if sum(f > a for f in ends) >= 3:
            return True
        i = free.index(min(free))
        start = max(a, free[i])
        if start - a > 4:
            return True
        free[i] = start + d
        ends.append(free[i])
    return False

def probability(crew, slot, p):
    assert isinstance(p, Fraction) and 0 <= p <= 1
    total = loss = 0
    for durations in product([2,4], repeat=6):
        k = durations.count(4)
        mass = p**k * (1-p)**(6-k)
        total += mass
        if fails(crew, slot, durations):
            loss += mass
    assert total == 1
    return loss

for crew,slot in product([1,2],[3,5]):
    values = [probability(crew, slot, Fraction(i, 10)) for i in (3,5,7)]
    passed = max(values) <= Fraction(1, 10)
    print(crew, slot, [round(float(v), 4) for v in values], passed)
```
```output
1 3 [1.0, 1.0, 1.0] False
1 5 [0.7599, 0.9375, 0.9919] False
2 3 [0.51, 0.75, 0.91] False
2 5 [0.0, 0.0, 0.0] True
```
只有增派检查员并推迟两次预约才符合准则。两人检查时，即使 1、2 号都耗时四分钟，也分别在第 4 和第 5 分钟前或当时结束。3 号最晚在第 4 分钟开始。第 5 分钟两名新来者都能进入，较晚的一人最迟第 8 分钟开始。这两人中有一人第 5 分钟就能开始，最迟第 9 分钟结束，给最后到达者腾出一个名额和一名检查员。因此最长等待为三分钟。这样就解释了表中的零，无须依赖舍入后的显示结果。
:::

## 编写证据说明 {#deliver}

提交四行结果表、一次失败的手算过程、一个同时事件的边界测试及决策建议。再做压力测试，假设有 20% 的日子两人都改回第 3 分钟到达，且与时长独立。说明建议是否仍成立。试点时记录新班级的预约及实际到达时刻、检查时长、拒收尝试。先固定预测，再与日志比较。在[方案权衡](../decision-analysis/index_ZH.html)中单独考虑推迟预约造成的不便。

## 练习 {#exercises}

:::: exercise 计算一条路径的权重 {#ex-7-1} ★
取 $p=0.5$，全是长任务的路径概率是多少？
::: solution
由独立性得 $(1/2)^6=1/64$。另外 63 条路径各自也具有相同的概率。
```check
same(Rational(1,2)**6,Rational(1,64))
```
:::
::::

:::: exercise 手算一行 {#ex-7-2} ★★
两人检查、紧凑预约时，怎样才能在第 3 分钟不拒收？
::: solution
前两个任务都必须是短任务，这样才有两个空位。第三个任务随即在第 2 分钟开始，之后的等待也符合规则。失败概率为 $1-(1-p)^2$，中心输入下为 0.75。
```check
near(1-(1-.5)**2,.75,1e-9)
```
:::
::::

:::: exercise 检验建议的承受能力 {#ex-7-3} ★★★
在 $p=0.7$ 下，混入 20% 提前到达的日子还合格吗？这种日子的比例最高可达多少？
::: solution
混合后的失败概率为 $0.2(0.91)+0.8(0)=0.182$。允许的占比至多为 $0.10/0.91$，四舍五入为 11.0%。若直接采用 11.0% 作为运行上限，失败概率为 $0.11(0.91)=0.1001$，略超目标。若以百分数保留一位小数来设上限，应取 10.9%，并核查实际赴约情况。
```check
near(.2*.91,.182,1e-9)
rounds(100*.1/.91,'11.0')
same(109*91 <= 10000 < 110*91,True)
```
:::
::::

## 自测 {#quiz}

```quiz
? 本例为何可在第一次拒收时停止仿真？
- [ ] 拒收不耗时。
- [x] 班次失败指标已经确定。
- [ ] 之后的学生不会被拒。
> 后续事件无法撤销违规。

? 精确枚举消除了什么？
- [x] 抽取时长路径的抽样误差
- [ ] 出席情况的不确定性
- [ ] 所有结构错误
> 给定分布的所有路径均已纳入。

? 哪项现场记录可以检验是否准时赴约？
- [ ] 平均检查时长
- [ ] 工资单
- [x] 配对的预约与实际到达时刻
> 差值能显示提前或迟到。
```
