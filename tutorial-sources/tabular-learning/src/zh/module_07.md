---
title: 项目实战——发布印刷耗时估计器
part: 3
minutes: 90
needs: 拟合变换、树桩和独立验证
lead: 社团准备在新提交的任务旁显示估时。按时间顺序演练，锁定模型选择，并测试实际准备上线的规则。
goals:
  - 在相同记录上比较三套完整学习流程
  - 重新拟合选定流程，逐项核查测试预测
  - 规定试点的适用范围、后备办法与证据要求
---

## 先约定发布规则 {#brief}

提交时估计从开始打印到完成的分钟数。采用模块 6 中 E 缺失文件大小的六条记录，另有稍后的四项验证任务和再后来的四项测试任务。假设设计互不重复，打印机不变。这里的批次与深度练习分开。张数必须为正整数。文件大小以 kB 计，允许缺失。本练习中，社团把一至六张范围以外的任务交给人工估时。

查看测试结果之前，按验证误差平方和给常数均值、张数树桩和缩放后的单近邻排序。平局时依上述次序选择。用十行开发数据重新拟合获胜者及常数基准。仅当测试损失严格优于该基准，且每项测试绝对误差都不超过两分钟时，才进行有限试点。上述示例条件只允许对这台打印机进一步收集证据。

## 分开选择和测试 {#run}

先读到选出获胜者为止，预测哪个模型在新的三张纸任务上表现不佳。每个拟合函数都保留所需状态。近邻平局时选择较早的行。树桩代价使用精确分数，发布边界的比较也不会受到估时取整影响。

::: compute 运行冻结方案的演练
```python
from fractions import Fraction as F
from statistics import median

train = [(1,400,6), (2,100,8), (3,1000,7),
         (4,450,15), (5,None,14), (6,800,16)]
valid = [(2,120,8), (3,400,7), (4,None,14), (5,300,15)]

def avg(rows):
    return F(sum(y for s,b,y in rows),len(rows))

def score(model, rows):
    return sum((model(s,b)-y)**2 for s,b,y in rows)

def fit(kind, rows):
    m = avg(rows)
    best = lambda s,b: m
    if kind == 'mean':
        return best
    sheets = sorted({s for s,b,y in rows})
    if kind == 'stump':
        cost = score(best, rows)
        for a,c in zip(sheets,sheets[1:]):
            t = F(a+c,2)
            l = avg([r for r in rows if r[0] <= t])
            h = avg([r for r in rows if r[0] > t])
            def candidate(s,b,t=t,l=l,h=h):
                return l if s <= t else h
            loss = score(candidate, rows)
            if loss < cost:
                best, cost = candidate, loss
        return best
    assert kind == 'nearest'
    sizes = [b for s,b,y in rows if b is not None]
    if not sizes:
        raise ValueError('no observed file sizes')
    fill = F(median(sizes))
    spans = (max(sheets)-min(sheets), max(sizes)-min(sizes))
    def point(s,b):
        return s, fill if b is None else b
    def predict(s,b):
        def distance(row):
            return sum((F(u-v)/r)**2 for u,v,r in zip(
                point(s,b), point(*row[:2]), spans) if r)
        return min(rows, key=distance)[2]
    return predict

choices = ['mean','stump','nearest']
losses = [score(fit(k,train),valid) for k in choices]
winner = choices[losses.index(min(losses))]
print('validation', list(map(str,losses)), winner)
dev = train + valid
model, base = fit(winner,dev), fit('mean',dev)

test = [(1,140,7), (2,None,8), (4,600,15), (6,910,16)]
errors = []
for s,b,y in test:
    quote = model(s,b)
    errors.append(abs(quote-y))
    print(s, float(quote), y, float(errors[-1]))
loss, reference = score(model,test), score(base,test)
print('test', str(loss), str(reference))
print('trial', loss < reference and max(errors) <= 2)
assert winner == 'stump' and loss == F(54,25)

def estimate(s,b):
    if type(s) is not int or not 1 <= s <= 6:
        return 'manual'
    return model(s,b)

assert estimate(7,None) == 'manual'
assert estimate(4,None) == F(74,5)
```
```output
validation ['50', '2', '66'] stump
1 7.2 7 0.2
2 7.2 8 0.8
4 14.8 15 0.2
6 14.8 16 1.2
test 54/25 66
trial True
```
验证时树桩有两次误差为一分钟。新三张纸任务的最近邻是 D。实际耗时 7 分钟却预测为 15 分钟，单这一项就贡献了近邻模型 66 平方分钟中的 64。重新拟合后，分界仍为 3.5，但小任务均值变为 $36/5$，大任务均值变为 $74/5$。`candidate` 的默认参数在循环继续时保留各次的阈值与两个均值。若省去这些参数，保存的函数可能悄悄改用最后一个候选方案。
:::

## 核查试点建议 {#report}

测试误差平方和为 2.16 平方分钟，基准为 66。最大绝对误差为 1.2 分钟。两项条件都通过。四个样本中没有三张或五张纸的任务，结论仍属初步。记录提交特征、拟合版本、估时和最终耗时。若更换打印机，在获得新证据之前恢复人工估时。

提交注明可用时点的数据字典、三批数据的示意图、拟合规则与逐项误差表。测试预测器的外层检查，覆盖两个端点、刚刚越界和张数缺失的情况。添加一个仅破坏一项条件的假想测试样本。解释为什么看过该样本再修改规则需要新证据。附上试点期间比较文件大小缺失与完整两组任务误差的计划。

## 练习 {#exercises}

:::: exercise 还原小任务估时 {#ex-7-1} ★
最终左叶节点包含哪些耗时？
::: solution
原有 6、8、7，加上验证集的 8 和 7。36 除以五得到 7.2 分钟。
```check
same((6+8+7+8+7)/5,7.2)
```
:::
::::

:::: exercise 再加一项任务 {#ex-7-2} ★★
作为敏感性检查，给冻结测试另加一项耗时 18 分钟的五张纸任务。哪项条件失败？
::: solution
预测 14.8，相差 3.2。损失增至 $2.16+3.2^2=12.4$。基准增至 $66+7^2=115$。相对表现仍通过，但单项误差限值未通过。应另行保存原始报告。
```check
same(216+32**2,1240)
```
:::
::::

:::: exercise 隐藏重复设计 {#ex-7-3} ★★★
两份测试文件原来是训练设计的轻微修订版。试点面向未见设计，怎样修复实验？
::: solution nocheck
评分前依据来源建立设计家族标识。每个时点检查该家族是否已出现。在后续提交中单独评估新家族，另行报告修订版。若先前验证混合了这两类任务，则按新规则重新选择并留出新的测试期。只删最大误差会按结果筛选样本。
:::
::::

## 自测 {#quiz}

```quiz
? 本例何时可把验证行加入拟合？
- [ ] 比较候选方案之前
- [x] 锁定模型选择后
- [ ] 只能在阅读测试结果后
> 最终比较使用独立批次。

? 七张纸的查询应得到什么？
- [x] 人工估时
- [ ] 自动估时 14.8 分钟
- [ ] 测试中的最长耗时
> 使用规则限定了支持的范围。

? 通过条件支持什么行动？
- [ ] 承诺以后每次误差都小
- [ ] 在任意打印机上线
- [x] 开展保留记录的有限试点
> 四次观测仍未覆盖许多工作负载。
```
