---
title: 少一项任务会有多大影响？
part: 2
minutes: 60
needs: 决策树桩、分数与有放回抽样
lead: 移除唯一的四张纸样本，附近的预测便跳到了分界另一侧。将多棵重新拟合的树取平均，检查它们之间仍存在的分歧。
goals:
  - 区分重抽样本与扰动预测值
  - 合并回归预测与分类投票
  - 识别可用于袋外预测的模型
---

## 从扰动过的表中学习 {#draw}

**装袋法**对不同的自助样本分别拟合预测器，再汇总输出。原有六项任务时，独立有放回地抽六次，每次各原始行等可能。重复出现相当于增加权重。要将特征与目标一起抽取。若各列独立抽样，会拼出虚构的任务。

第一次记录的抽样是 A、B、B、D、E、F。C 缺席，前三项耗时平均为 $22/3$。两张与四张之间的中点变为 3。查询四张仍向右。第二次抽样没有 D，间隙从三张到五张。新中点为 4，相等时向左。

## 拟合后再平均 {#aggregate}

回放三种可能的抽样，按顺序列出以便检查。它们用来说明计算。若要扩大实验，用独立抽取的六个任务编号替换每个字符串并保存抽样记录。若抽出的张数全部相同，要能退回常数预测。

::: compute 每次抽样都重新拟合树桩
```python
from fractions import Fraction as F

jobs = dict(zip('ABCDEF', enumerate([6,8,7,15,14,16], 1)))

def centre(group):
    return F(sum(group), len(group))

def fit(ids):
    rows = [jobs[i] for i in ids]
    xs = sorted({x for x,y in rows})
    ys = [y for x,y in rows]
    m = centre(ys)
    best = sum((y-m)**2 for y in ys)
    model = (None, m, m)
    for a,b in zip(xs,xs[1:]):
        t = F(a+b,2)
        u = centre([y for x,y in rows if x <= t])
        v = centre([y for x,y in rows if x > t])
        cost = sum((y-(u if x <= t else v))**2 for x,y in rows)
        if cost < best:
            best, model = cost, (t,u,v)
    return model

draws = ['ABBDEF', 'AABCEF', 'AABDDF']
votes, omitted = [], []
for ids in draws:
    t,u,v = fit(ids)
    y = u if t is None or 4 <= t else v
    print(ids, str(t), str(y))
    votes.append(y)
    if 'D' not in ids:
        omitted.append(y)
out_of_bag = centre(omitted) if omitted else None
print('bag', str(centre(votes)), 'out of bag', str(out_of_bag))
assert fit('AAAAAA') == (None, 6, 6)
```
```output
ABBDEF 3 15
AABCEF 4 27/4
AABDDF 3 46/3
bag 445/36 out of bag 27/4
```
对于新的四张纸任务，平均预测为 $(15+27/4+46/3)/3=445/36$，约 12.36 分钟。若要检验训练任务 D 自身，只能使用抽样时没选到 D 的模型。这里的**袋外**估计只用了一个模型。包括 A 在内，有些行没有这样的预测。若每次抽样都包含 D，程序也会将 D 的袋外预测标为 `None`。计算误差时应排除没有袋外预测的任务。汇总误差前应报告覆盖情况。
:::

## 平均何时有帮助 {#agreement}

记预测均值为 $m$。把误差平方和恒等式用于各个预测值，相对同一真值 $y$ 的单模型平均损失等于 $(m-y)^2$ 加上各预测值围绕 $m$ 的平均平方偏差。相对单模型平均损失，差异带来收益。共同偏差仍然存在，集成仍可能输给最佳成员。分类时需明确，是合并硬投票还是先平均评分再决策。

## 练习 {#exercises}

:::: exercise 不用 D 预测 D {#ex-5-1} ★
D 的袋外估计绝对误差是多少？
::: solution
只有第二次抽样符合条件。左均值为 $27/4$，D 实际耗时 15，绝对误差为 8.25 分钟。
```check
same(15-27/4,8.25)
```
:::
::::

:::: exercise 某行未被抽中 {#ex-5-2} ★★
随机有放回抽六次，求某项指定任务一次也没出现的概率与不同任务数的期望。
::: solution
每次未选中它的概率为 $5/6$。由独立性得到 $(5/6)^6$。把六个入样概率相加得到 $6(1-(5/6)^6)$，约 3.99。各入样指示变量无需独立。
```check
same(round(6*(1-(5/6)**6),2),3.99)
```
:::
::::

:::: exercise 两种投票 {#ex-5-3} ★★★
三个分类器对同一查询给出长任务评分 0.51、0.51 与 0.03。以 0.5 为界，汇总次序能否颠倒决策？
::: solution
先判类别得到两票正一票负。平均评分为 0.35，会判为负类。第一条规则丢掉了各评分的强弱信息。选择前应在验证集上比较两种规则。
```check
same((51+51+3)/3,35)
```
:::
::::

## 自测 {#quiz}

```quiz
? 每次抽样要保留什么对应关系？
- [ ] 某类别的所有任务
- [x] 一项任务的特征与目标
- [ ] 全部六个任务编号
> 以整行为单位重抽。

? 每次抽样都有 A 会怎样？
- [x] A 没有袋外估计
- [ ] A 的误差为零
- [ ] 所有树相同
> 所有拟合的树都见过 A。

? 每棵树都多估两分钟会怎样？
- [ ] 误差抵消
- [ ] 平均会使误差翻倍
- [x] 均值也多估两分钟
> 平均会保留共同偏移。
```
