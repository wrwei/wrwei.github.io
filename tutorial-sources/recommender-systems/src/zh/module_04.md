---
title: 新成员与零收藏的新卡片
part: 2
minutes: 50
needs: 模块 2 的物品近邻与集合交集
lead: 社团今早发布了一张温室卡。一位新成员想画叶片。新人没有收藏历史，新卡也还没有收藏者。怎样让这位成员看到新卡？
goals:
  - 区分新用户和新物品
  - 根据已有收藏或主动选择的兴趣计算内容分
  - 检查候选生成阶段是否给新物品留下机会
---

## 看看卡片本身 {#tags}

新成员或新卡缺少模型所需的历史证据时，就会遇到**冷启动**问题。[近邻算法](module_02_ZH.html#columns)对新成员找不到可以取平均的收藏历史。刚发布的温室卡 G 没有收藏者，按我们的约定协同分为零。在原来六张卡上训练的因子模型也没有学到 G 的向量。

社团为每张卡片标注两个可见特征，发布时即可使用。基于内容的推荐无须等到有人共同收藏，就能利用这些特征，可参阅 [Google 的基于内容的过滤简介](https://developers.google.com/machine-learning/recommendation/content-based/basics)。标签描述画什么，没有描述难度、色彩和风格。

| 卡片 | 两个标签 |
| --- | --- |
| A · 拱门 | 石材、拱形 |
| B · 钟楼 | 石材、时钟 |
| C · 运河 | 水面、桥 |
| D · 野鸭 | 水面、鸟 |
| E · 屋檐 | 屋顶、阴影 |
| F · 蕨叶 | 叶片、阴影 |
| G · 温室 | 拱形、叶片 |

## 规定三种推荐方式 {#blend}

卡片 i 的标签集合记为 $T_i$。对老成员，用 $P_u$ 表示已收藏卡片的标签并集。用 Jaccard 相似度作为内容分 $c_u(i)=\lvert P_u\cap T_i\rvert/\lvert P_u\cup T_i\rvert$。收藏过 A 的成员有两个兴趣标签。与 G 比较时，有一个标签匹配，并集大小为三，得分 $1/3$。用 $b_u(i)=(1-\alpha)s_u(i)+\alpha c_u(i)$ 把内容分和平均近邻分混合，其中 $0\le\alpha\le1$。两项都在零和一之间，分布却可能不同。这是一条便于解释的启发式规则。

若新成员主动选择主题，就用这一个标签作画像，只看内容分。选择叶片的新人会得到 F 和 G，两者各得 $1/2$。若跳过这个可选问题，就用每张卡的收藏人数占九位成员的比例来排序。三种方式都按编号打破平局。权重滑块只对有历史的成员生效。

## 找出第二个位置的转折点 {#experiment}

::: widget name=sketch-mix
选择收藏过 A 的成员，把权重从 50% 经 60% 调至 70%。接着将 G 设为未发布。最后重新发布 G，比较选择叶片和跳过问题的两个新人。
:::

对收藏过 A 的成员，E 得 $(1-\alpha)/2$ 分，G 得 $\alpha/3$ 分。两者在 $\alpha=3/5$ 时相等。平局时 E 排在 G 前面。超过这个权重后，G 占据第二位，B 得分更高或与 G 同分且按编号排第一。实验把分数四舍五入到小数点后十位再比较，显示三位。候选阶段就被排除的卡片，权重再高也进不了名单。

## 核查初选名单 {#candidates}

::: compute 对照完整目录与只靠近邻生成的初选名单
```python
from math import sqrt

tags = {'A': {'stone','arch'}, 'B': {'stone','clock'},
        'C': {'water','bridge'}, 'D': {'water','bird'},
        'E': {'roof','shade'}, 'F': {'leaf','shade'}, 'G': {'arch','leaf'}}
links = {'B': 2/sqrt(12), 'C': 1/sqrt(24), 'D': 0, 'E': 0.5, 'F': 0, 'G': 0}

def content(profile, i):
    return len(profile & tags[i])/len(profile | tags[i])

def two(pool, score):
    return ''.join(sorted(pool, key=lambda i: (-round(score(i),10), i))[:2])

def blend(alpha):
    return lambda i: (1-alpha)*links[i] + alpha*content(tags['A'], i)

shortlist = [i for i in links if links[i] > 0]
for weight in (0.5, 0.6, 0.7, 0.8):
    print(weight, two(links, blend(weight)), two(shortlist, blend(weight)))
print(two(tags, lambda i: content({'leaf'}, i)))
assert two(links, blend(0.6)) == 'BE'
assert two(links, blend(0.8)) == 'BG'
```
```output
0.5 BE BE
0.6 BE BE
0.7 BG BE
0.8 BG BE
FG
```
用完整候选集时，G 能取代 E。只靠近邻生成的初选名单始终没有 G，连 D 和 F 也被排除了。目录很大时，可以把近邻和标签两种初选名单取并集，去重、过滤后再打分。调混合权重之前，先检查新发布的卡片能不能进入这个并集。
:::

## 练习 {#exercises}

:::: exercise 一个主题还是两个？ {#ex-4-1} ★
比较 G 对两个成员的内容分，一位是选择拱形的新人，另一位只收藏过 A。
::: solution
两种情况下交集大小都是一。新人的并集大小为二，得 $1/2$。老成员多了石材标签，并集大小为三，得 $1/3$。
```check
same([Rational(len(p&{'arch','leaf'}),len(p|{'arch','leaf'})) for p in [{'arch'},{'arch','stone'}]],[Rational(1,2),Rational(1,3)])
```
:::
::::

:::: exercise 增加一条收藏 {#ex-4-2} ★★
对历史 AC，D 的内容分是多少？只按内容分，B 能超过 D 吗？
::: solution
成员有四个标签。D 共享水面并引入鸟，得 $1/5$。B 共享石材并引入时钟，分数相同。按编号规则 B 会排在前面。
```check
same([Rational(len(s&set('sawb')),len(s|set('sawb'))) for s in [set('wd'),set('sc')]],[Rational(1,5)]*2)
```
:::
::::

:::: exercise 怎样解释这条推荐？ {#ex-4-3} ★★★
历史为 A、$\alpha=0.8$ 时，计算 G 的得分。社团能说“收藏 A 的人也收藏了 G”吗？
::: solution
协同项为零，得分为 $0.8/3=4/15$。可以用拱形标签解释这次匹配。记录里还没有人收藏过 G。
```check
same(Rational(8,10)/3,Rational(4,15))
```
:::
::::

## 自测 {#quiz}

```quiz
? 跳过主题问题的新人走哪条推荐路径？
- [ ] 对空历史求平均
- [x] 热门推荐
- [ ] 该新编号已训练好的个人向量
> 社团仍然知道其他成员收藏了什么。

? 要推荐 G，首先要满足什么？
- [x] G 必须进入候选集。
- [ ] 所有成员都要收藏 G。
- [ ] G 每周必须换一个编号。
> 打分阶段只能给收到的卡片排序。

? 只看标签可能漏掉什么信息？
- [ ] 成员选择的标签本身
- [ ] 卡片所带的标签数
- [x] 标签词表中没有的长期兴趣
> 画像只能表示现有标签能够区分的内容。
```
