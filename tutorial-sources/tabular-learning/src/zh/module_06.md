---
title: 明天的文件能改变今天的邻居吗？
part: 3
minutes: 65
needs: 极差缩放、最近邻与中位数
lead: 一次导出丢失了一个文件大小。明天又来了一份大文件。拟合完整变换，找出一种不使用未来标签也会发生的信息泄漏。
goals:
  - 区分拟合得到的状态与变换过程
  - 一致处理缺失的数值特征
  - 在每次验证划分内重建完整预测器
---

## 只从拟合数据学习变换 {#fit}

假设六条记录的这个副本中，任务 E 的文件大小丢失。保留其五张纸和 14 分钟的耗时。用训练集中观测到的文件大小 100、400、450、800 和 1000 拟合简单填补器。训练与后续查询中的缺失大小均用中位数 450 填补。然后用填补后的训练行计算两个极差。此处中位数在观测范围内，填补不会改变端点。

把填补、缩放和学习器串起来称为**流水线**。为近邻模型保存填充值、极差和训练行。未报告文件大小的查询也使用同一填充值。缺失可能意味着提交工具不同。采用统一规则前，要单独比较这些任务的误差。

## 未来记录改变了量尺 {#leak}

每次只估计一项任务，并约定模型冻结一周。第一份查询为三张纸、400 kB。稍后有一份四张纸、10,000 kB 的文件。仅为诊断，故意让未来文件影响预处理，同时保持每个训练目标不变。

::: compute 对同一查询比较两种拟合
```python
from statistics import median
from fractions import Fraction as F

jobs = [(1,400,6), (2,100,8), (3,1000,7),
        (4,450,15), (5,None,14), (6,800,16)]

def fit_transform_parameters(features):
    observed = [b for s,b in features if b is not None]
    if not observed:
        raise ValueError('no observed file sizes')
    sheets = [s for s,b in features]
    return (median(observed), max(sheets)-min(sheets),
            max(observed)-min(observed))

def fit(rows):
    rows = tuple(rows)
    params = fit_transform_parameters([(s,b) for s,b,y in rows])
    return rows, params

def nearest(state, query):
    rows, (fill, width, size) = state
    def transform(s,b):
        return (s, fill if b is None else b)
    def dist(row):
        return sum((F(x-y)/r)**2 for x,y,r in zip(
            transform(*row[:2]), transform(*query), (width,size)) if r)
    return min(enumerate(rows), key=lambda entry: (dist(entry[1]), entry[0]))

clean = fit(jobs)
features = [(s,b) for s,b,y in jobs]
leaked = (clean[0], fit_transform_parameters(features + [(4,10000)]))
for state in (clean, leaked):
    pos, row = nearest(state, (3,400))
    print(state[1], 'job', 'ABCDEF'[pos], 'prediction', row[2])
assert nearest(clean, (5,None))[0] == 4
assert nearest(fit(jobs[:3]), (3,400))[1] == jobs[1]
```
```output
(450, 5, 900) job D prediction 15
(625.0, 5, 9900) job C prediction 7
```
每个拟合状态都保存可选的邻居及预处理参数。故意引入的泄漏只改变预处理参数。未泄漏时选中 D。文件大小极差从 900 增至 9,900 后，C 的距离平方降至 $(600/9900)^2$，低于 D 仅张数一项的 $1/25$。后来那项任务本身从未成为邻居，C 却因此获胜。中位数也发生了改变，但 C 与 D 都无需填补。评分变好还是变差不能说明过程是否合法。
:::

## 让比较可以复现 {#folds}

滚动演练的第一轮用第一周训练、第二周验证。第二轮用截至第二周的数据训练，在第三周验证。第三轮将第三周纳入训练，预测第四周。每个起点都要重算中位数和两个极差，并更新存储的邻居。最后一条断言只用 A、B、C 拟合，最近邻为 B。D 不能参与这次搜索。在相同的验证任务上比较不同邻居数。选定后用全部开发数据重新拟合。最终测试周不参加任何拟合。若任务间有关联，可继续学习[机器学习模型评估](../model-evaluation/index_ZH.html)中的划分设计。

## 练习 {#exercises}

:::: exercise 文件大小缺失 {#ex-6-1} ★
解释五张纸且大小缺失的查询所对应的断言。
::: solution
查询与 E 都变成 $(5,450)$，距离为零。E 是第五行，从零开始编号时位置为四。
```check
same((5-5)**2+(450-450)**2,0)
```
:::
::::

:::: exercise 量化泄漏 {#ex-6-2} ★★
大文件参与拟合后，新填充值是多少？如果训练文件大小全部缺失呢？
::: solution
六个观测值中间两个为 450 与 800，填充值变为 625。若无观测值，实验程序停止。也可预先约定该折改用只看张数的规则。
```check
same((450+800)/2,625)
```
:::
::::

:::: exercise 新模板 {#ex-6-3} ★★★
社团新增模板名。说明在这个距离中把三个名称编码成 1、2、3 的问题，并设计未见名称的处理办法。
::: solution nocheck
该编码毫无依据地让两个名称的距离变成相邻名称的两倍。用训练名称建立词表，未见名称映射到预留类别，每类用一个二元列表示。对这一组独热编码列，包括预留列在内，各列的尺度都固定为一。预留列的训练极差为零，若套用数值特征的缩放规则就会被丢弃。保留所有列后，任意两个不同类别恰有两个坐标不同，加权前对距离平方的贡献均为二。用验证任务选择这组特征的权重。编码会合并未知名称，因此要监测其出现情况。
:::
::::

## 自测 {#quiz}

```quiz
? 哪些量属于拟合状态？
- [x] 训练集的中位数与极差
- [ ] 下周最大的文件
- [ ] 测试结果
> 后续任务到来前冻结的预测器就应可用。

? 为什么 C 变近了？
- [ ] 耗时改变
- [x] 文件大小的分母增大
- [ ] 张数改变
> 分母越大，缩放后的差值越小。

? 训练窗口扩大时应做什么？
- [ ] 用最终测试周缩放
- [ ] 复用所有未来极差
- [x] 用扩大的训练窗口重新拟合预处理
> 模型此时可以使用新增的历史任务。
```
