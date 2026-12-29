---
title: 用滑动窗口寻找重复拼片
part: 2
minutes: 60
needs: 模块 1 和模块 3 的半开矩形框与交并比
lead: 工坊现在要找一种标准正方形拼片。拼片边上的反光产生了两个看似合理的位置。给两个位置打分，再判断何时应删除重叠的候选框。
goals:
  - 用固定模板生成响应图
  - 根据坐标区间计算框的重叠程度
  - 追踪贪心非极大值抑制及其同分处理规则
---

## 按外观搜索 {#template}

第二个托盘有四行八列。第一行和最后一行全为 1，中间两行都是 $(1,8,8,7,1,1,8,8)$。标准拼片占据 $2\times2$ 个像素，预期灰度值为 8。左边拼片旁边的反光留下两个 7。[连通分量方法](module_04_ZH.html#fill)若采用阈值 6，会把左边的框扩大到包含两个 7。已知的形状能帮上忙吗？

将一幅小参考图像的左上角放在 $(x,y)$，称这幅参考图为**模板** $T$。设模板宽为 $w$、高为 $h$，把对应像素之差的平方相加。所得代价越小越好，完全匹配时为零。这就是 [OpenCV 模板匹配教程](https://github.com/opencv/opencv/blob/4.x/doc/tutorials/imgproc/histograms/template_matching/template_matching.markdown)中的未归一化平方差方法。

$$
D(x,y)=\sum_{v=0}^{h-1}\sum_{u=0}^{w-1}\big(I(x+u,y+v)-T(u,v)\big)^2.
$$

每次移动一格，不做填充。图像宽为 $W$、高为 $H$，两个方向都不小于模板时，最后一个合法的左上角位置为 $(W-w,H-h)$。响应图有 $H-h+1$ 行、$W-w+1$ 列，本例为三行七列。每个响应描述一整个图像块。为了与 [AI 模块 3](../ai/module_03_ZH.html)中的特征图联系起来，可用 $-D$ 作为分数，使分数越大越好。在这个模型里，分数描述的是与特定模板的相似程度，没有概率含义。

在一个位置上把平方展开，对相应像素求和，得到 $D=\sum I^2+\sum T^2-2\sum IT$。最后一项中的和就是互相关，即对图像块作加权求和。模板的平方和是常数，图像块的平方和却会变。若模板四个值均为 8，全为 9 的图像块得到的互相关反而比精确匹配的值更大，$288>256$，但平方差代价为四，精确匹配的代价为零。单看未经处理的互相关可能会偏向过亮的区域。

## 两个候选框可能指向同一块拼片 {#overlap}

接受 $D\le2$ 的窗口。在 $(1,1)$ 处，四个像素都等于 8。在 $(2,1)$ 处，两个像素等于 8，两个等于 7，得到 $D=2$。两个窗口都通过了。第一个框覆盖第 1、2 列，第二个框覆盖第 2、3 列。共有的一列含两个像素，并集有 $4+4-2=6$ 个像素，因此[框的交并比](https://docs.pytorch.org/vision/stable/generated/torchvision.ops.box_iou.html)为 $2/6=1/3$。

对于任意两个半开矩形框，用较小的右边界减去较大的左边界，若为负就取零。纵向同样计算，两者相乘得到交集面积。尤其要注意两个方向都分离的情况。若不分别把负值截为零，两个负间隔相乘反而会得到正的交集面积。

## 先保留高分框 {#suppress}

**非极大值抑制**（NMS）按分数从高到低处理候选框。若候选框与每个已保留框的交并比都不超过 $\tau$，就保留它，否则丢弃。这里取 $\tau=1/4$，所以偏移的框会被删掉。恰好等于门槛时可以保留。可对照 [Torchvision 的 NMS 定义](https://docs.pytorch.org/vision/stable/generated/torchvision.ops.nms.html)。本例明确规定同分时行号小的优先，再按列号从小到大排。

::: compute 扫描托盘，抑制重复检测
```python
from fractions import Fraction

def proposals(rows, target, limit):
    h,w = len(target), len(target[0])
    found = []
    for y in range(len(rows)-h+1):
        for x in range(len(rows[0])-w+1):
            cost = sum((int(rows[y+v][x+u])-int(target[v][u]))**2
                       for v in range(h) for u in range(w))
            if cost <= limit:
                found.append((cost,(x,y,x+w,y+h)))
    return sorted(found, key=lambda p:(p[0],p[1][1],p[1][0]))

def iou(a,b):
    def area(box):
        x,y,r,d = box
        return (r-x)*(d-y)
    w = max(0,min(a[2],b[2])-max(a[0],b[0]))
    h = max(0,min(a[3],b[3])-max(a[1],b[1]))
    return Fraction(w*h,area(a)+area(b)-w*h)

def suppress(ordered, threshold):
    kept = []
    for cost,box in ordered:
        if all(iou(box,other) <= threshold for other in kept):
            kept.append(box)
    return kept

image = ['11111111','18871188','18871188','11111111']
template = ['88','88']
found = proposals(image,template,2)
print(found)
for cutoff in [Fraction(1,4),Fraction(1,3)]:
    print(cutoff, suppress(found,cutoff))

line = proposals(['8888','8888'],template,2)
print(suppress(line,Fraction(1,4)))
print(suppress([line[1],line[0],line[2]],Fraction(1,4)))
assert iou((0,0,2,2),(3,3,5,5)) == 0
```
```output
[(0, (1, 1, 3, 3)), (0, (6, 1, 8, 3)), (2, (2, 1, 4, 3))]
1/4 [(1, 1, 3, 3), (6, 1, 8, 3)]
1/3 [(1, 1, 3, 3), (6, 1, 8, 3), (2, 1, 4, 3)]
[(0, 0, 2, 2), (2, 0, 4, 2)]
[(1, 0, 3, 2)]
```
右边界上的完美匹配也出现在候选框中，若漏掉最后一个合法起点就会错过它。在原托盘上，把抑制阈值恰好提高到三分之一会保留重复框。最后两行换用两块相接正方形组成的新图。三个候选框的代价全为零，只改变同分处理顺序就会改变保留的框数。
:::

## 模板隐含哪些假设 {#limits}

尺寸较大的拼片、旋转过的图案或照明变化，都可能让正确位置得到很低的分数。即便是[第一张工作垫](module_03_ZH.html#scene)上灰度值为 6 的阴影拼片，代价也有 $4(6-8)^2=16$，无法通过这项检验。准备多个模板能覆盖更多外观，也可能产生更多相互竞争的候选框。应对照独立标注比较最终检测结果，再判断改动有没有帮助。

## 练习 {#exercises}

:::: exercise 数一数窗口 {#ex-5-1} ★
两行三列的模板在六行九列的工作垫图像里有多少个合法位置？给出最靠右下方的窗口的左上角坐标。
::: solution
行方向有五个起点，列方向有七个，共 $5\cdot7=35$ 个位置。最后一个起点为 $(6,4)$。
```check
same([(6-2+1)*(9-3+1),9-3,6-2],[35,6,4])
```
:::
::::

:::: exercise 沿对角线偏移 {#ex-5-2} ★★
两个边长为二的正方形窗口相差一列和一行。计算它们的交并比。若 $\tau=1/4$，保留第一个后，第二个能否留下？
::: solution
重叠一个像素，并集有七个像素，且 $1/7<1/4$。两个框都能通过这次比较。
```check
holds(Rational((2-1)**2,2*2**2-(2-1)**2)<Rational(1,4))
```
:::
::::

:::: exercise 为什么同分顺序很重要？ {#ex-5-3} ★★★
对程序中的最后一张图，把三个框称为左、中、右。取 $\tau=1/4$，分别追踪中框优先和左框优先的情况。
::: solution
中框与任一端框的交并比为 $1/3$，两个端框之间没有重叠。先留中框会抑制两端。先留左框会去掉中框，已被丢弃的框无法再抑制右框。因此两种顺序分别留下一个和两个框。
```check
def keep(order):
    result = []
    for left in order:
        box = {left,left+1}
        previous = [{other,other+1} for other in result]
        if all(4*len(box & s) <= len(box | s) for s in previous):
            result.append(left)
    return result
same([keep([1,0,2]),keep([0,1,2])],[[1],[0,2]])
```
:::
::::

## 自测 {#quiz}

```quiz
? 在平方差代价下，哪种匹配最好？
- [ ] 代价最大
- [ ] 代价等于图像宽度
- [x] 代价为零
> 每个平方项都非负，完全匹配时全为零。

? 本节的抑制步骤比较什么？
- [ ] 候选框与隐藏的参考标注
- [x] 候选框与先前已保留的框
- [ ] 图像行数与列数
> 没有参考标注时也可以进行抑制。

? 本实验为什么规定同分顺序？
- [x] 第一个选择不同，最终集合可能不同。
- [ ] 同分会改变模板尺寸。
- [ ] 同分就表示所有候选框都正确。
> 贪心算法每次都依据已经保留的框作决定。
```
