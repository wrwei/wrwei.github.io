---
title: 项目——工坊能相信清点结果吗？
part: 3
minutes: 90
needs: 模块 3 至 6 的连通分量、框匹配和掩膜交并比
lead: 工坊要求每块拼片各有一条库存记录。先用两张开发图选择检测器，固定设置，再核查三个新托盘。总数正确也可能同时存在漏检和误报。
goals:
  - 按物体级代价选择亮度阈值
  - 比较汇总掩膜交并比和一对一检测结果
  - 把失败追溯到具体像素，提出新的测试方案
---

## 约定清点规则 {#project}

工坊要求清单上的每条建议都能追溯到工作垫上的位置。试验期间，每个建议框都要与独立的摆放记录核对。纠正一次误报耗费一个工作量单位，找回一块漏检的拼片并补录耗费两个。所有拼片都属于同一类。各托盘合计的损失为 $L=FP+2FN$。只有每个测试托盘都没有漏检，工坊才会考虑免去人工核对。这些是本练习设定的虚构要求。

使用[连通分量检测器](module_04_ZH.html#fill)，采用共边邻接，最小面积为两个像素，灰度阈值从 $\{5,6,7\}$ 中选一个。按区域最高灰度值降序排列，若同分就按逐行扫描时首次遇到的像素排序。输出各区域的紧致外接框。这些互不相交的分量已经各自给出一个候选框，不再额外抑制。采用[按得分顺序匹配](module_06_ZH.html#rule)，取 $\alpha=1/2$，同分时按参考框顺序选。选择开发集损失最低的阈值，同分时取较低的灰度阈值。

## 比较两张开发图 {#development}

第一张图是[带反光的工作垫](module_03_ZH.html#scene)。第二张保持摆放方式不变，把亮斑和反光的灰度值重置为 1，再把 C 调暗到 5。两张图都放在开发集。新托盘使用其他摆放方式。每个参考目标都是边长为二的实心正方形，按左上角坐标记录。先写出两张开发图的候选框排序和代价，再查看核查结果。

| 阈值 | 匹配数 | 误报数 | 漏检数 | 损失 | 汇总掩膜交并比 |
| --- | --- | --- | --- | --- | --- |
| 5 | 4 | 1 | 2 | 5 | $24/25$ |
| 6 | 5 | 0 | 1 | 2 | $20/24$ |
| 7 | 4 | 0 | 2 | 4 | $16/24$ |

交并比一列用面积筛选后各图前景交集大小之和除以前景并集大小之和。阈值为 5 时，第一张图多出一个像素，导致 A 和 B 粘连。阈值为 6 时，第二张图漏掉 C。虽然掩膜重叠在阈值 5 时最好，按物体损失却应选 6。评估新托盘前先固定为 6。

## 从原始网格开始核查 {#audit}

::: compute 在开发集上选择，在测试集上评估一次
```python
from fractions import Fraction as F
from collections import deque

layout = [(1,1),(4,1),(6,3)]
dev = [
    ('mat', '111111117 199588111 199188111 111111661 111111661 111111111',
     layout),
    ('dim', '111111111 199188111 199188111 111111551 111111551 111111111',
     layout)
]

def cells(box):
    x,y,r,b = box
    return {(i,j) for i in range(x,r) for j in range(y,b)}

def detect(rows, level):
    active = {(x,y) for y,row in enumerate(rows)
              for x,v in enumerate(row) if int(v) >= level}
    ranked, mask = [], set()
    for y,row in enumerate(rows):
        for x in range(len(row)):
            if (x,y) not in active:
                continue
            active.remove((x,y))
            part, queue = [], deque([(x,y)])
            while queue:
                a,b = queue.popleft()
                part.append((a,b))
                for p in [(a-1,b),(a+1,b),(a,b-1),(a,b+1)]:
                    if p in active:
                        active.remove(p)
                        queue.append(p)
            if len(part) < 2:
                continue
            mask.update(part)
            xs,ys = zip(*part)
            box = (min(xs),min(ys),max(xs)+1,max(ys)+1)
            peak = max(int(rows[j][i]) for i,j in part)
            ranked.append((-peak,y,x,box))
    return [box for _,_,_,box in sorted(ranked)],mask

def audit(case, level, show=False):
    name,picture,starts = case
    boxes,mask = detect(picture.split(),level)
    refs = [cells((x,y,x+2,y+2)) for x,y in starts]
    glass = set().union(*refs)
    unused = list(range(len(refs)))
    for box in boxes:
        if not unused:
            break
        s = cells(box)
        scores = {j:F(len(s & refs[j]),len(s | refs[j])) for j in unused}
        j = max(unused,key=scores.get)
        if scores[j] >= F(1,2):
            unused.remove(j)
    hits = len(refs)-len(unused)
    counts = (hits,len(boxes)-hits,len(unused))
    if show:
        print(name,boxes,counts)
    return counts + (len(mask & glass),len(mask | glass))

def evaluate(cases, level, show=False):
    rows = [audit(case,level,show) for case in cases]
    tp,fp,fn,common,union = map(sum,zip(*rows))
    loss = fp + 2*fn
    print(level, (tp,fp,fn), loss, F(common,union) if union else None)
    return loss

loss,chosen = min((evaluate(dev,t),t) for t in (5,6,7))
assert (loss,chosen) == (2,6)
test = [
    ('edge', '881111111 881199111 111199111 111111111 111111177 111111177',
     [(0,0),(4,1),(7,4)]),
    ('glare','111111188 111111188 996771111 991771111 111111111 111111111',
     [(7,0),(0,2),(3,2)]),
    ('empty','111111111 111771111 111111111 111111111 111111111 111111111',
     [])
]
test_loss = evaluate(test,chosen,True)
assert test_loss == 6
```
```output
5 (4, 1, 2) 5 24/25
6 (5, 0, 1) 2 5/6
7 (4, 0, 2) 4 2/3
edge [(4, 1, 6, 3), (0, 0, 2, 2), (7, 4, 9, 6)] (3, 0, 0)
glare [(0, 2, 5, 4), (7, 0, 9, 2)] (1, 1, 2)
empty [(3, 1, 5, 2)] (0, 1, 0)
6 (4, 2, 2) 6 8/9
```
前三行打印阈值、物体计数、损失和汇总像素交并比。每个测试托盘输出预测框以及按匹配、误报、漏检排列的计数。最后一行汇总三个测试托盘。程序用队列代替模块 4 的栈。每个像素在入队时立即从 `active` 移除，且只探索一次。检测器只接收图像和阈值，评估时才使用参考布局。
:::

## 解释总数为何看起来正确 {#handover}

检测器为六块参考拼片给出六个框，却只有四对匹配。在 `edge` 上，边缘像素处理正确。在 `glare` 上，第 2 行第 2 列的一处反光把两个正方形连在了一起。合并框与每个正方形的交并比均为 $4/10$，导致两块都漏检。在 `empty` 上，相邻的两个 7 通过面积筛选。漏掉两块、多出一个合并框、空垫上再误报一次，数量上的误差正好抵消。

应保留人工核对。尽管所有参考前景像素都被选中，试验仍未达到零漏检要求。提交两张开发图的检测过程、固定的设置、三行测试结果，以及标出三个多余前景像素的示意图。说明改进方案针对的是碎片化、粘连还是虚假区域。检验方案时应另备新布局，涵盖彼此靠近的拼片、暗拼片和有反光的空垫。若已用测试失败案例调整设计，就把这些样例保留为回归测试，再用新托盘评估修订方案。

## 练习 {#exercises}

:::: exercise 重建汇总得分 {#ex-7-1} ★
分别统计各测试托盘掩膜的交集与并集大小，还原汇总交并比。
::: solution
边缘样例为 12 和 12，反光样例为 12 和 13，空托盘为零和二。汇总得分为 $(12+12+0)/(12+13+2)=8/9$。
```check
same(Rational(sum([12,12,0]),sum([12,13,2])),Rational(8,9))
```
:::
::::

:::: exercise 修改面积规则 {#ex-7-2} ★★
查看失败案例后，把最小面积提高到三个像素。在这批测试图上会有什么变化？现在能批准免检吗？
::: solution
两个像素的虚假区域消失，但九个像素的粘连分量仍在。共有四个匹配、一次误报和两次漏检，损失降为 $1+2(2)=5$。仍有漏检，不能批准免检，而且修改后的设置需要独立试验。
```check
same([sum(a>=3 for a in [4,4,4,4,9,2]),sum(a>=3 for a in [9,2])+2*(6-4)],[5,5])
```
:::
::::

:::: exercise 检验拆分方案 {#ex-7-3} ★★★
同事建议在反光图的粘连区域应用[模板检测器](module_05_ZH.html#template)，仍采用代价上限 2。在这块两行高的图像中，算出标准模板沿水平方向的全部四个位置的代价。能找回任意一块真实拼片吗？
::: solution
两行分别为 `99677` 和 `99177`。从左到右的代价为 $4,55,55,4$。左、右两块真实拼片的每个像素与灰度值 8 都相差一，均未通过原门槛。更改门槛属于新的设计选择，应在其他托盘上检验。
```check
same([sum((int(row[i])-8)**2 for row in ['99677','99177'] for i in [x,x+1]) for x in range(4)],[4,55,55,4])
```
:::
::::

## 自测 {#quiz}

```quiz
? 按指定的开发集损失，应选哪个阈值？
- [ ] 5
- [x] 6
- [ ] 7
> 只有一次漏检且没有误报，耗费两个单位，损失最小。

? 空托盘为何对评估很重要？
- [x] 它能检验反光是否会单独生成清单条目。
- [ ] 它能保证精确率为一。
- [ ] 它一定会带来一块漏检的拼片。
> 空托盘没有参考物体，在其中给出的每个预测都是误报。

? 这次核查能支持的最强结论是什么？
- [ ] 任何视觉系统都无法清点这些拼片。
- [ ] 测得的错误率适用于今后的所有工作垫。
- [x] 这些设置在测试托盘上未达到规定的验收要求。
> 这些样例上能直接观察到失败。判断更广泛的表现还需有代表性的新数据。
```
