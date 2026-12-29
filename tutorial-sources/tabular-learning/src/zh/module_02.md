---
title: 哪项旧任务最像新任务？
part: 1
minutes: 50
needs: 六项印刷任务、分数与差的平方
lead: 一份三张纸的文件大小与以前的一张纸任务完全相同。换一把量尺，看看谁成了最近邻。
goals:
  - 从训练行拟合尺度
  - 用可复现的平局规则排列邻居
  - 说明邻域大小与平均、外推的关系
---

## 选择距离的计算方式 {#distance}

新任务有三张纸，文件为 400 kB。使用[六项训练任务](module_01_ZH.html#row)。**近邻**回归器存储这些样本。查询时找出最近的 $k$ 个，返回耗时均值。搜索不使用未知的结果。若做分类，可以让同一批邻居投票。

用原始数值计算欧氏距离的平方，A 得 $2^2+0^2=4$，D 得 $1^2+50^2=2501$。若改用十进制兆字节，D 得 $1+0.05^2$，两者顺序颠倒了。仅仅换个单位就改变结果，值得重新考虑两项特征的相对权重。

## 拟合两把量尺 {#scale}

每项差值除以该特征在训练集中的极差。这里分别是五张纸和 900 kB。若先减各特征的最小值再缩放，这一步在求差时会抵消。两个坐标上跨越整个观测范围的权重相同。这是一种建模选择。一个极大的文件可能把极差拉得很大，使一般差异几乎失去作用。

::: compute 用精确分数重现邻居的贡献
```python
from fractions import Fraction

jobs = [('A',1,400,6), ('B',2,100,8), ('C',3,1000,7),
        ('D',4,450,15), ('E',5,200,14), ('F',6,800,16)]

def ranges(rows):
    return [max(col)-min(col) for col in list(zip(*rows))[1:3]]

def predict(rows, query, k, scale):
    assert 1 <= k <= len(rows)
    ranked = []
    for name, s, b, y in rows:
        d2 = sum(((Fraction(a)-Fraction(x))/Fraction(r))**2
                 for a,x,r in zip((s,b),query,scale) if r)
        ranked.append((d2, name, y))
    near = sorted(ranked)[:k]
    return ''.join(j[1] for j in near), Fraction(sum(j[2] for j in near), k)

spans = ranges(jobs)
for scale in ([1,1], spans):
    for k in (1,3,6):
        names, result = predict(jobs, (3,400), k, scale)
        print(scale, k, names, str(result))
assert predict(jobs, (3,400), 3, spans)[1] == Fraction(29,3)

mb = [(name,s,Fraction(b,1000),y) for name,s,b,y in jobs]
query_mb = (3, Fraction(400,1000))
assert predict(mb, query_mb, 6, ranges(mb)) == predict(jobs, (3,400), 6, spans)
```
```output
[1, 1] 1 A 6
[1, 1] 3 ADE 35/3
[1, 1] 6 ADEBFC 11
[5, 900] 1 D 15
[5, 900] 3 DBA 29/3
[5, 900] 6 DBAECF 11
```
按距离平方排序可以省去开方。等距时按任务编号的字母顺序选取。本实现忽略常数特征。缩放后 D 以 $1/25+1/324$ 排第一，A 为 $4/25$。随后两个邻居依次是 B、A。只有 D 是长任务，多数票判为短任务。最后一条断言将训练集和查询的文件大小都换成十进制兆字节，核对缩放后的完整排名。用 `Fraction(b,1000)` 保留精确比值，并按新单位重算极差。
:::

## 平滑的代价 {#limits}

只有一个邻居时，修正一个耗时可能使预测值变化同样的幅度。固定三个邻居时，影响只有三分之一。但较大的邻域也可能跨过大小任务之间真实存在的跃变。取六个邻居时，任何查询都返回总体样本均值。应另用样本选择 $k$。即便输入一百张，邻居的简单平均值也无法超过已存储的最大耗时。给出估时前应标记这类查询。

## 练习 {#exercises}

:::: exercise 比较 B 与 A {#ex-2-1} ★
说明缩放后 B 为何略胜 A。
::: solution
B 为 $1/25+1/9=34/225$，A 为 $36/225$，距离平方相差 $2/225$。
```check
same(36-(9+25),2)
```
:::
::::

:::: exercise 修正标签 {#ex-2-2} ★★
D 实际耗时 12 分钟。重算缩放后取一个与三个邻居的估计。
::: solution
只有目标改变，D 仍排第一。取一个返回 12，取三个返回 $26/3$，分别下降三分钟和一分钟。
```check
same(12+8+6,26)
```
:::
::::

:::: exercise 文件换单位 {#ex-2-3} ★★★
证明对所有文件大小 $b$ 统一用 $ab+h$ 替换且 $a>0$ 时，缩放后的排名不变。若仅转换查询会怎样？
::: solution nocheck
平移量在差值和极差中都抵消，两者都乘以同一因子 $a$，比值不变。常数特征仍为常数。仅转换查询会混用单位，抵消关系不再成立。保存极差时应注明单位。
:::
::::

## 自测 {#quiz}

```quiz
? 哪两列决定距离？
- [ ] 耗时和编号
- [ ] 耗时和文件大小
- [x] 张数和文件大小
> 不能用未知耗时寻找邻居。

? 取全部六个邻居会得到什么？
- [x] 训练均值
- [ ] 最大耗时
- [ ] 最近样本的标签
> 每行权重相同。

? 本例如何处理极差为零的训练列？
- [ ] 除以零
- [x] 计算距离时忽略
- [ ] 用查询设定极差
> 拟合记录在该坐标上没有变化。
```
