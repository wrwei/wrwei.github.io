---
title: 两个框、两块拼片，为什么还有漏检？
part: 3
minutes: 60
needs: 模块 3 和模块 5 的掩膜评分与框重叠
lead: 检测器给出的框数恰好正确。一个框覆盖两块拼片，另一个恰好框住左边的拼片。明确规定匹配规则，再判断哪些预测可以计为正确。
goals:
  - 区分预测框之间的重叠和预测框与参考框的重叠
  - 按得分顺序追踪一对一匹配
  - 跨图像计算检测精确率和召回率
---

## 计数前先规定评估规则 {#rule}

标注员给出两个参考框 $A=(1,0,4,2)$ 和 $B=(4,0,7,2)$。预测框为 $P=(1,0,7,2)$ 和 $Q=(1,0,4,2)$，它们是完成筛选后的最终预测。所有框的高度和纵向位置相同，因此只用水平方向的长度就能计算交并比。P 恰好覆盖两个参考框的并集，与每个参考框的交并比都是 $3/6=1/2$。Q 与 A 重合。

本课为单类别检测规定如下评估规则。在一张图内，先按得分从高到低处理预测。对每个预测，在尚未使用的参考框中选交并比最大的，同分时按参考框原有顺序选。交并比**达到或超过**匹配阈值 $\alpha$ 才接受这对框。只有匹配成功后才移除该参考框。未配对的预测记作误报，最后剩下的每个参考框记作漏检。换一张图时重新使用该图的完整参考集合。

这种约定便于手工核对一组固定设置下的结果。基准测试还可能规定其他细节。例如，[COCO 评估代码](https://github.com/cocodataset/cocoapi/blob/master/PythonAPI/pycocotools/cocoeval.py)处理多个重叠阈值、面积范围和检测数上限。不同评估规程给出的分数可能不同。

## 谁先占用 A？ {#order}

::: widget name=box-matching
横轴标注像素边界。所有框都覆盖第 0、1 行。保持最低交并比为 0.50，先让 Q 的分数更高，再把 P 的宽度减小一个像素。即使参考框已经用过，表中仍列出与它的交并比。
:::

最初 P 优先。两项交并比相同时，P 占用排在前面的左框 A。Q 与仅剩的 B 没有重叠。若让 Q 优先，Q 占用 A，P 与 B 的交并比恰好达到阈值，也能匹配。把 P 缩到五列宽时，它只覆盖 B 中的两列，二者并集跨六列，且 $2/6<1/2$，于是第二个匹配消失。这个例子还说明，贪心规程得到的匹配数可能小于最优配对能达到的数量。

## 让每个框都有去向 {#metrics}

设 $T$ 为接受的配对数，$D$ 为检测框数，$G$ 为参考物体数，则 $FP=D-T$，$FN=G-T$。按通常的[精确率与召回率定义](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_recall_fscore_support.html)，在分母为正时，二者分别为 $T/D$ 和 $T/G$。这里以物体为单位计数，正确排除的背景像素不计入这两个分母。

::: compute 用框所覆盖的像素匹配有序检测结果
```python
from fractions import Fraction as F

def cells(box):
    x,y,r,b = box
    return {(i,j) for i in range(x,r) for j in range(y,b)}

def overlap(a,b):
    s,t = cells(a),cells(b)
    return F(len(s & t),len(s | t))

def match(ordered, truth, cutoff=F(1,2)):
    unused = list(range(len(truth)))
    pairs = []
    for index,box in enumerate(ordered):
        if not unused:
            break
        j = max(unused,key=lambda k:overlap(box,truth[k]))
        if overlap(box,truth[j]) >= cutoff:
            pairs.append((index,j))
            unused.remove(j)
    hits = len(pairs)
    return pairs,(hits,len(ordered)-hits,len(unused))

def metrics(counts):
    tp,fp,fn = counts
    return F(tp,tp+fp) if tp+fp else None, F(tp,tp+fn) if tp+fn else None

A,B = (1,0,4,2),(4,0,7,2)
P,Q = (1,0,7,2),A
for ranked in ([P,Q], [Q,P], [Q,P,Q]):
    pairs,counts = match(ranked,[A,B])
    print(pairs, counts, *metrics(counts))

empty = match([Q],[])[1]
combined = tuple(a+b for a,b in zip(counts,empty))
print(empty, combined, *metrics(combined))
assert match([P,Q],[A,B],F(3,4))[1] == (1,1,1)
assert metrics((0,0,0)) == (None,None)
```
```output
[(0, 0)] (1, 1, 1) 1/2 1/2
[(0, 0), (1, 1)] (2, 0, 0) 1 1
[(0, 0), (1, 1)] (2, 1, 0) 2/3 1
(0, 1, 0) (2, 2, 0) 1/2 1
```
配对下标从零开始。三个计数依次是匹配数、误报数和漏检数。第三个预测重复了 Q，虽然完全贴合 A，却无法再获得一次匹配。最后一行将这张有三个预测的图与一个产生一次误报的空托盘合并统计。汇总精确率为 $2/4$，召回率为 $2/2$。对于小型整数坐标框，枚举像素提供了独立核对区间公式的简便方法。
:::

## 分清三种门槛 {#thresholds}

| 参数 | 比较的量 | 作用 |
| --- | --- | --- |
| 外观门槛 | 窗口代价与上限 | 决定哪些候选框进入检测列表 |
| 抑制阈值 $\tau$ | 一个预测框与先前保留的预测框 | 在检测时移除竞争框 |
| 匹配阈值 $\alpha$ | 最终预测框与尚未使用的参考框 | 在评估时决定是否记作匹配 |

在[模块 5](module_05_ZH.html#suppress)中，检测器无需任何标注就可以抑制候选框。匹配则需要参考框。先约定评估规则，再选择检测器参数。若多张照片记录了同一次摆放，划分数据时应把它们放在同一组，避免与测试图几乎相同的照片影响参数选择。

## 练习 {#exercises}

:::: exercise 跟着较高分走 {#ex-6-1} ★
用原来的 P 和 Q，P 优先，取 $\alpha=3/4$。P 会占用左边的参考框吗？
::: solution
P 与两个参考框的交并比都只有 $1/2$，所以一个也不占用。接着 Q 匹配 A。结果是一个匹配、一次误报和一次漏检。
```check
same([int(bool(v>=Rational(3,4))) for v in [Rational(3,6),Rational(3,3)]],[0,1])
```
:::
::::

:::: exercise 合并两张图 {#ex-6-2} ★★
第一张图有一个完美检测和一个参考框。第二张图的九个预测中有一个匹配，参考框有三个。求汇总精确率和召回率。
::: solution
合计有两个匹配、十个预测、四个参考框。精确率为 $2/10$，召回率为 $2/4$。若对两张图的精确率等权平均，会得到 $5/9$，因为第一张图的每个检测在这种平均中权重更大。
```check
same([Rational(2,1+9),Rational(2,1+3),(1+Rational(1,9))/2],[Rational(1,5),Rational(1,2),Rational(5,9)])
```
:::
::::

:::: exercise 匹配粘连分量 {#ex-6-3} ★★★
在[原工作垫](module_04_ZH.html#fill)上用阈值 5、最小面积 2、共边邻接，得到合并的 A、B 框 $(1,1,6,3)$ 和准确的 C 框。取 $\alpha=1/2$ 进行匹配。为什么只看数量误差会漏掉部分问题？
::: solution
合并框覆盖十个像素，其中每块原拼片占四个。两项交并比都为 $4/10$，所以只有 C 匹配。两个预测框对三个参考框，数量上看只差一个。实际漏掉了两块拼片，同时产生一个无法匹配的框。
```check
merged = {(x,y) for y in [1,2] for x in range(1,6)}
parts = [{(x,y) for x in [a,a+1] for y in [1,2]} for a in (1,4)]
same([Rational(len(merged & p),len(merged | p)) for p in parts],[Rational(2,5)]*2)
hits = 1 + int(any(2*len(merged & p) >= len(merged | p) for p in parts))
same([hits,2-hits,3-hits],[1,1,2])
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪条规则能防止两个预测从同一参考框获得两次匹配？
- [x] 把已匹配的参考框从未使用集合中移除。
- [ ] 只要亮度够高就都计入。
- [ ] 减少背景像素的数量。
> 每个参考框至多贡献一个匹配。

? 空托盘产生两个预测，会怎样影响汇总计数？
- [ ] 增加两次漏检。
- [ ] 增加两个匹配。
- [x] 增加两次误报。
> 两个预测都没有参考框可配对。

? 保持提交的框列表不变时，哪个阈值能改变匹配标准？
- [ ] 生成掩膜时的灰度阈值
- [x] 仅在评估时使用的匹配阈值
- [ ] 筛选候选框时使用的抑制阈值
> 评估程序可以读取同一批预测，同时要求更紧密的重叠。
```
