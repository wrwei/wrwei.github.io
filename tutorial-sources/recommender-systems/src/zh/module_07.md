---
title: 综合项目：为周五首页选择推荐方案
part: 3
minutes: 85
needs: 模块 2 至 6 的物品近邻、冷启动、时间切分评估与曝光
lead: 两套推荐方案各命中八条后续收藏。一套覆盖全部卡片，另一套更适合老成员。请选出值得试验的方案，并说明历史回放无法证明什么。
goals:
  - 从冻结快照出发，为每位成员生成合格名单
  - 分成员组核查召回率，并衡量目录曝光
  - 按预先声明的规则选择试验方案，提出可以检验的后续假设
---

## 先约定比较方法 {#project}

周五开始时，社团已有原来六张卡和[新发布的温室卡 G](module_04_ZH.html#tags)。七张卡对所有成员开放。成员 1 至 9 沿用[原始收藏历史](module_01_ZH.html#matrix)。三位新人都没有收藏。成员 10 选了叶片，成员 11 跳过选题，成员 12 选了拱形。选题都在推荐之前完成。本周没有卡片下架。每位成员在周五开始时恰好收到两张不同的合格卡片。

固定三种策略。每种策略都给**全部**合格卡片打分，分数保留到小数点后十位，再按编号打破平局。混合权重是回放前就定好的提案。[因子模型](module_03_ZH.html#train)只覆盖原来的六张卡。若另行提交因子模型方案，需要先说明如何处理新人和 G，再按相同条件比较。

| 策略 | 老成员 | 新成员 |
| --- | --- | --- |
| 热门 | 九位老成员中收藏该卡的人数占比 | 使用相同的分数 |
| 近邻 | 物品余弦相似度的平均值 | 热门 |
| 混合 | 近邻占 20%，内容占 80% | 选了主题就按内容，否则按热门 |

把[宏平均 Recall@2](module_05_ZH.html#targets)作为主指标。新方案要获得试验资格，总体必须超过热门基线，并且在老成员和新人两组中都至少追平基线。合格方案中选总体宏平均召回率最高的。若没有方案合格或第一名并列，保留热门基线。这条规则用于筛选试验方案。仅凭寥寥几个例子无法证明改进可靠。

## 打开后续结果记录 {#window}

先只凭上面的说明，给成员 1、4、10 分别写下三种策略的推荐名单。再看以下模拟的七天留出数据。每个格子列出成员在窗口内通过社团网站任一路径新收藏的所有不同卡片。这些结果来自旧界面，没有保留当时的展示概率。程序将两个推荐位的编号连写。

| 成员 | 此前收藏 | 自选主题 | 新收藏 |
| --- | --- | --- | --- |
| 1 | A | – | G |
| 2 | ABE | – | F |
| 3 | AB | – | C |
| 4 | AC | – | BF |
| 5 | BC | – | F |
| 6 | CD | – | F |
| 7 | CDF | – | B |
| 8 | CF | – | D |
| 9 | CF | – | G |
| 10 | – | 叶片 | FG |
| 11 | – | – | A |
| 12 | – | 拱形 | – |

除了主指标，还要报告汇总召回率。统计十二份名单合起来展示了多少张不同的卡，以及多少份名单包含 G。将不同卡片数除以七，得到**目录覆盖率**。成员 12 的召回率无定义，但仍计入覆盖率。查看总数前，先检查名单长度、重复项和旧收藏过滤。

## 读取结果前先生成全部推荐名单 {#audit}

::: compute 在相同请求上核查三种固定策略
```python
from fractions import Fraction
from math import sqrt

saves = ['A', 'ABE', 'AB', 'AC', 'BC', 'CD', 'CDF', 'CF', 'CF']
tags = {'A': {'stone','arch'}, 'B': {'stone','clock'},
        'C': {'water','bridge'}, 'D': {'water','bird'},
        'E': {'roof','shade'}, 'F': {'leaf','shade'}, 'G': {'arch','leaf'}}
audience = {i: {u for u,row in enumerate(saves) if i in row} for i in tags}
profiles = [(row,set()) for row in saves] + [('',{'leaf'}), ('',set()), ('',{'arch'})]

def sim(i, j):
    den = len(audience[i])*len(audience[j])
    return len(audience[i] & audience[j])/sqrt(den) if den else 0

def recommend(profile, method):
    history, topic = profile
    interests = topic.union(*(tags[i] for i in history))
    def score(i):
        pop = len(audience[i])/len(saves)
        if method == 'popular' or not interests:
            return pop
        content = len(interests & tags[i])/len(interests | tags[i])
        if not history:
            return content if method == 'blend' else pop
        collab = sum(sim(i,j) for j in history)/len(history)
        return collab if method == 'neighbours' else 0.2*collab + 0.8*content
    candidates = set(tags) - set(history)
    return ''.join(sorted(candidates, key=lambda i: (-round(score(i),10), i))[:2])

methods = ['popular', 'neighbours', 'blend']
lists = {m: [recommend(p,m) for p in profiles] for m in methods}
assert not audience['G']
assert lists['blend'][0] == 'BG' and lists['blend'][9] == 'FG'

future = ['G','F','C','BF','F','F','B','D','G','FG','A','']

def audit(rows):
    assert len(rows) == len(future) == len(profiles)
    hits = total = 0
    rates = {'returning': [], 'new': []}
    for (history,topic), row, target in zip(profiles, rows, future):
        available = set(tags) - set(history)
        assert len(set(row)) == len(row) == 2 and set(row) <= available
        assert set(target) <= available and len(target) == len(set(target))
        if target:
            h = len(set(row) & set(target))
            hits += h
            total += len(target)
            rates['returning' if history else 'new'].append(Fraction(h, len(target)))
    old, new = rates.values()
    def mean(values):
        return sum(values)/len(values) if values else None
    return (mean(old+new), Fraction(hits,total) if total else None, mean(old), mean(new),
            len(set(''.join(rows))), sum('G' in row for row in rows))

for method, rows in lists.items():
    print(method, *rows)
    print(*audit(rows))
assert audit(lists['neighbours'])[:2] == (Fraction(7,11), Fraction(8,13))
assert audit(lists['blend'])[:2] == (Fraction(13,22), Fraction(8,13))
```
```output
popular CB CF CF BF AF AB AB AB AB CA CA CA
6/11 7/13 5/9 1/2 4 0
neighbours BE CD EC BF AF FB BA DB DB CA CA CA
7/11 8/13 2/3 1/2 6 0
blend BG FG GE BD AD FB EG DE DE FG CA AG
13/22 8/13 1/2 1 7 6
```
每种方法的第一行按成员顺序列出推荐名单。第二行依次给出宏平均召回率、汇总召回率、老成员召回率、新人召回率、不同卡片数和含 G 的名单数。只有十一人有目标，他们的十三条新收藏构成汇总指标的分母。新人中只有两人能计算召回率。
:::

## 写出试验建议 {#decision}

**让近邻方案与热门基线进行对照试验。** 总体宏平均召回率从 $6/11$ 提升到 $7/11$。老成员组从 $5/9$ 提升到 $2/3$，新人组同为 $1/2$。近邻方案的目录覆盖率为 $6/7$，从未展示 G。批准试验之前，应让社团了解这个盲点。

混合方案的汇总召回率为 $8/13$，与近邻方案打平。它展示了全部七张卡，六份名单包含 G。但老成员宏平均召回率降到 $1/2$，低于基线。从近邻切换到混合，有七人的命中次数发生了变化。成员 1 和 2 分别多命中 G 和 F，成员 3、5 和 7 分别少命中 C、F 和 B。这五人各有一个目标，合计少命中一次，召回率之和也少一分。成员 4 少命中 F，成员 10 多命中 F 和 G。两人各有两个目标，合计多命中一次，召回率之和却只增加半分。命中次数恰好抵消，宏平均召回率仍下降了 $0.5/11=1/22$。

若要做前瞻性检验，可以将参与成员随机分配到两个完整首页之一，保持分组不变。事先定义结果为七天内是否至少新收藏一张推荐卡，每位被分配的成员都要计入，包括一直没有收藏的人。记录分配概率、可用卡片、展示顺序、投放失败和后续结果。按原有历史分组报告结果及不确定性，监测新卡的曝光。这个新指标直接衡量推荐被采纳的情况。旧数据回放和[单位置试验](module_06_ZH.html#decision)都无法估计两个完整首页之间的效果差异。

## 练习 {#exercises}

:::: exercise 解释一行结果 {#ex-7-1} ★
对成员 4，把热门和混合方案与目标对照。哪里造成了损失？
::: solution
热门方案展示 BF，全部命中。混合方案展示 BD。两者都保留 B，但 D 挤掉 F，召回率从一降到 $1/2$。F 符合候选条件，损失发生在排序阶段。
```check
same([Rational(len(set(s)&set('BF')),2) for s in ('BF','BD')],[1,Rational(1,2)])
```
:::
::::

:::: exercise 核查新卡片 {#ex-7-2} ★★
收到含 G 的混合推荐名单的成员中，后来收藏 G 的占多少？这些名单覆盖了实际收藏 G 的成员中的多少人？
::: solution
混合方案给成员 1、2、3、7、10、12 展示 G。记录中收藏 G 的是 1、9、10。交集有两人，比例分别为 $2/6$ 和 $2/3$。这些重合只描述回放。成员 9 在拟议名单中没看到 G，却能在旧界面找到它。
```check
same([Rational(len({1,2,3,7,10,12}&{1,9,10}),d) for d in (6,3)],[Rational(1,3),Rational(2,3)])
```
:::
::::

:::: exercise 提出第四种策略 {#ex-7-3} ★★★
看完结果后，有人提出老成员用近邻、新人用混合。计算这条策略在现有数据上的宏平均和汇总召回率。仅凭这批证据能用它替代按原规则选出的方案吗？
::: solution
保留九位老成员的名单，让成员 10 同时收到 F 和 G。成员 11 的命中情况不变。宏平均的分子增加一，达到八，总命中数增加二，达到十。得到 $8/11$ 和 $10/13$。该提案是看过这批结果后选出来的。应先固定方案，再用后续新窗口比较，本次回放保留原决定。
```check
same((Rational(7+1,11),Rational(8+2,13)),(Rational(8,11),Rational(10,13)))
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪个新方案符合预先声明的试验条件？
- [ ] 混合
- [x] 近邻
- [ ] 两种新方案都符合
> 混合方案在老成员组低于热门基线。

? 为什么曝光核查要算上成员 12？
- [x] 该成员仍然会看到推荐名单。
- [ ] 该成员提供了两个收藏目标。
- [ ] 该成员的召回率必为零。
> 即使没有收藏，也要按展示内容统计曝光。

? 哪种做法会使这次回放失效？
- [ ] 检查每份名单有无重复
- [ ] 记录 G 的覆盖情况
- [x] 打分前用留出的收藏更新卡片的收藏者集合
> 未来的结果会混入决策输入。
```
