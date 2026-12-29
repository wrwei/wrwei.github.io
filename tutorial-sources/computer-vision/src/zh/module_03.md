---
title: 哪些像素属于玻璃拼片？
part: 2
minutes: 55
needs: 灰度值、集合与分数
lead: 垫子上的一个亮斑比阴影里的拼片更像玻璃。改变灰度阈值，量一量哪些像素被漏掉，又有哪些被误收。
goals:
  - 定义二值前景掩膜和独立的参考标注
  - 计算像素级精确率、召回率和交并比
  - 指出高前景得分仍未解决的问题
---

## 六行像素的工作垫 {#scene}

垫子上有三块正方形拼片。手工量得的[半开矩形框](module_01_ZH.html#coordinates)分别为 $A=(1,1,3,3)$、$B=(4,1,6,3)$ 和 $C=(6,3,8,5)$。本例中每块拼片都恰好填满自己的框。把这十二个像素标为参考前景 $G$。这些位置来自构造样例时的摆放记录，改变图像处理方法时保持不变。

| 行 / 列 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |
| 1 | 1 | 9 | 9 | 5 | 8 | 8 | 1 | 1 | 1 |
| 2 | 1 | 9 | 9 | 1 | 8 | 8 | 1 | 1 | 1 |
| 3 | 1 | 1 | 1 | 1 | 1 | 1 | 6 | 6 | 1 |
| 4 | 1 | 1 | 1 | 1 | 1 | 1 | 6 | 6 | 1 |
| 5 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |

右上角的 7 是垫子上的亮斑。A、B 之间的 5 来自背景反光。C 处在阴影中，灰度值只有 6。若把全局亮度门槛调得足够高以去掉 7，就会把 C 整块去掉。即使用更精确的传感器测到同样的灰度值，这条判断规则仍会遇到这个问题。

## 逐个像素判断 {#mask}

**语义分割**为每个像素分配一个类别。这里有玻璃和背景两类。设灰度值为 $I(x,y)$，当 $I(x,y)\ge t$ 时，二值掩膜 $M_t(x,y)=1$，否则为零。也用 $M_t$ 表示选中位置组成的集合。它和参考标注要使用同一坐标系。记录阈值时还应写明数值范围、比较方向和等于阈值时的处理规则。

[scikit-image 阈值分割指南](https://scikit-image.org/docs/stable/auto_examples/applications/plot_thresholding_guide.html)比较了全局与局部方法。局部阈值可以随周围亮度而变化。这里用固定门槛，便于追查每一处错误。学习得到的分割模型可以利用邻域特征为各位置打分。将得分转为二值掩膜后，仍能用同样的方法评估。

## 选对要统计的像素 {#overlap}

记 $TP$ 为选中的玻璃像素数，$FP$ 为误选的背景像素数，$FN$ 为漏掉的玻璃像素数。像素级**精确率**衡量选中像素中玻璃所占的比例 $TP/(TP+FP)$。像素级**召回率**衡量玻璃像素中被选中的比例 $TP/(TP+FN)$。分母为零时应报告相应比值无定义。

**交并比**（IoU）也称 [Jaccard 指数](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.jaccard_score.html)。重叠部分只计一次，正确排除的背景不参与计算。并集包含至少在一个掩膜中被选中的所有像素。

$$
\operatorname{IoU}(M_t,G)=\frac{\lvert M_t\cap G\rvert}{\lvert M_t\cup G\rvert}=\frac{TP}{TP+FP+FN}.
$$

::: compute 固定参考标注，逐一尝试阈值
```python
from fractions import Fraction

image = ['111111117','199588111','199188111',
         '111111661','111111661','111111111']
boxes = [(1,1,3,3),(4,1,6,3),(6,3,8,5)]
glass = {(x,y) for left,top,right,bottom in boxes
         for y in range(top,bottom) for x in range(left,right)}
assert len(glass) == 12

def segment(level):
    return {(x,y) for y,row in enumerate(image)
            for x,v in enumerate(row) if int(v) >= level}

def ratio(n,d):
    return Fraction(n,d) if d else None

for level in [5,6,7,8,10]:
    mask = segment(level)
    tp = len(mask & glass)
    fp, fn = len(mask-glass), len(glass-mask)
    print(level, tp, fp, fn, ratio(tp,tp+fp), ratio(tp,tp+fn),
          ratio(tp,len(mask | glass)))
    assert tp+fp+fn == len(mask | glass)
```
```output
5 12 2 0 6/7 1 6/7
6 12 1 0 12/13 1 12/13
7 8 1 4 8/9 2/3 8/13
8 8 0 4 1 2/3 2/3
10 0 0 12 None 0 0
```
每行依次为阈值、三个计数、精确率、召回率和交并比。阈值为 6 时没有遗漏，只误选一个背景像素。调到 7 仍选中了亮斑，却漏掉 C 的全部四个像素。阈值 10 是为了刻意得到空选区。此时精确率无定义，参考前景非空，所以交并比为零。
:::

## 拼片是否分开了？ {#instances}

阈值为 5 时，两处背景误判的后果不同。亮斑孤立在外，反光却让一串亮像素把 A 和 B 连了起来。交并比对这两处错误各计一个像素。清点拼片的人可能更在意两块粘连的问题。在[模块 4](module_04_ZH.html#experiment)中，可以不改动任何被选中的像素，只改变判定同一块拼片时所用的邻接关系。

## 练习 {#exercises}

:::: exercise 包含等号 {#ex-3-1} ★
阈值为 6，若误把判断条件改为严格大于，精确率和召回率分别是多少？
::: solution
等于 6 的四个像素消失。余下八个玻璃像素和一个亮斑，精确率为 $8/9$，召回率为 $8/12=2/3$。
```check
same([Rational(sum(v>6 for v in [9,8,6]*4),sum(v>6 for v in [9,8,6]*4+[5,7])),Rational(8,12)],[Rational(8,9),Rational(2,3)])
```
:::
::::

:::: exercise 空预测 {#ex-3-2} ★★
把全部 54 个像素都判为背景。像素准确率和前景交并比分别是多少？
::: solution
四十二个背景像素判断正确。准确率为 $42/54=7/9$。交集为空，并集大小为 12，交并比为零。
```check
same([Rational(54-12,54),Rational(0,12)],[Rational(7,9),0])
```
:::
::::

:::: exercise 一个阈值能完全正确吗？ {#ex-3-3} ★★★
证明按本课比较规则，没有实数阈值能在此图上得到交并比一。找出取得最大交并比的全部阈值。
::: solution
保留 C 要求 $t\le6$，排除亮斑却要求 $t>7$。在 $5<t\le6$ 上只有亮斑判断错误，交并比为 $12/13$。阈值更低还会选中反光，更高则至少漏掉四个玻璃像素，使交并比至多为 $8/12$。
```check
glass = [9,8,6]*4
background = [1]*40+[5,7]
scores = {level:Rational(sum(v>=level for v in glass),12+sum(v>=level for v in background))
          for level in range(1,11)}
same(max(scores.values()),Rational(12,13))
same([level for level in scores if scores[level]==max(scores.values())],[6])
```
:::
::::

## 自测 {#quiz}

```quiz
? 前景并集包含哪些像素？
- [x] 至少被一个掩膜选中的全部位置
- [ ] 只含正确选中的玻璃
- [ ] 只含正确排除的背景
> 漏掉的参考前景像素仍计入并集。

? 本次扫描阈值时，什么保持不变？
- [ ] 预测面积
- [ ] 假正例数
- [x] 独立给定的参考掩膜
> 整个比较过程中，目标由实际摆放方式决定。

? 仅凭语义掩膜，能否在所有图像中分清两块接触的玻璃拼片？
- [ ] 能，每个前景像素都带有唯一的物体编号。
- [x] 不能，共同的类别可能掩盖内部边界。
- [ ] 能，高召回率会强制产生不同标记。
> 两种摆放方式可以覆盖完全相同的玻璃像素集合。
```
