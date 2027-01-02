---
title: 百分之一变成五米
part: 1
minutes: 65
needs: "模块 1 中的位姿、[弧长与弧度](../precalculus/module_05_ZH.html#radians)"
lead: 小车数着车轮转过的圈数，以为自己笔直行驶了 20 米，实际上却偏到一侧将近五米。原因只是一个车轮比另一个大百分之一。
goals:
  - 把两个车轮走过的距离换算成位姿的变化
  - 解释为什么很小的朝向误差比距离误差增长得更厉害
  - 让小车正反两个方向各走一个正方形，查出两种隐藏的车轮误差
---

## 数一数每个车轮的圈数 {#ticks}

这一课先把相机放在一边，小车只能看着自己的车轮。每个车轮上都有一个**车轮编码器**，这是一种传感器，车轮每转一圈给出 400 个短促的信号，称为脉冲。车轮直径为 0.10 米，所以一圈走过 $0.10\,\pi\approx0.314$ 米，一个脉冲对应 0.785 毫米。

```check
rounds(0.1*pi,'0.314'); rounds(1000*0.1*pi/400,'0.785')
```

把车轮的运动累加起来，由此推算位姿，叫做**里程计**。（运动也可以由相机来提供，那就是视觉里程计。）这辆小车左右各有一个驱动轮，靠一快一慢来转向。这样的布置叫做**差速驱动**。两个车轮走过的距离，能告诉我们位姿的哪些信息？

## 两段距离，一段圆弧 {#arc}

在一小段时间里，左轮滚过 $l$，右轮滚过 $r$。假设在这段时间里，每个车轮都匀速转动，而且不打滑。两者相等，就是笔直向前。两者不等，两个车轮就都沿着圆心相同的圆行驶。设两轮相距 $w$。设小车向左转过角度 $\varphi$（读作 phi），两轮的中点沿着半径为 $\rho$（读作 rho）的圆行驶。右轮在外侧，比中点远 $w/2$；左轮在内侧，近 $w/2$。所以

$$
r=\Bigl(\rho+\frac w2\Bigr)\varphi,\qquad l=\Bigl(\rho-\frac w2\Bigr)\varphi .
$$

两式相减得到转角，取平均则得到中点走过的距离 $d$。

$$
\varphi=\frac{r-l}{w},\qquad d=\frac{l+r}{2}=\rho\,\varphi .
$$

小车最后到了哪里？在小车运动之前的坐标系里画出这个圆。圆心在左方 $\rho$ 处，所以小车起初在圆心右方 $\rho$ 处。然后它绕圆心转过角度 $\varphi$。现在它在圆心前方 $\rho\sin\varphi$、右方 $\rho\cos\varphi$ 处，也就是说，它向左移动了 $\rho-\rho\cos\varphi$。所以，在原来的坐标系里，它的新位姿是

$$
\bigl(\rho\sin\varphi,\;\;\rho(1-\cos\varphi),\;\;\varphi\bigr).
$$

转四分之一圈时，正弦为 1，余弦为 0，小车停在前方 $\rho$、左方 $\rho$ 处，正该如此。如果 $\varphi=0$，就没有圆，新位姿就是 $(d,0,0)$。用[模块 1](module_01_ZH.html#compose) 的 `compose` 把它接到原来的位姿上。

::: example 转过一个弯角
两轮相距 0.4 米。以 $\rho=0.5$ 米向左转四分之一圈时，左轮滚过 $0.3\cdot\pi/2\approx0.471$ 米，右轮滚过 $0.7\cdot\pi/2\approx1.100$ 米。再反过来算。由这两段距离得到 $\varphi=(1.100-0.471)/0.4\approx1.571$，正是 $\pi/2$。小车最后在起点前方 0.5 米、左方 0.5 米处，转过了 90°。
```check
l_, r_ = Rational(3,10)*pi/2, Rational(7,10)*pi/2
rounds(l_,'0.471'); rounds(r_,'1.100')
same((r_-l_)/Rational(4,10),pi/2); same((l_+r_)/2,Rational(1,2)*pi/2)
```
:::

许多程序省掉了圆弧。它们把运动切成小步，每一步都当作直线。这一步该朝哪个方向走？可以取这一步开始时的朝向，也可以取转弯中途的朝向。看结果之前先猜一猜，选得更好能有多大帮助。

::: compute 用直线小步走过弯角
```python
from math import cos, sin, pi, hypot

WIDTH = 0.4                                     # metres between the wheels

def arc(left, right):
    """The movement of the cart, seen from where it started."""
    distance, turn = (left + right)/2, (right - left)/WIDTH
    if abs(turn) < 1e-12:
        return distance, 0, 0
    radius = distance/turn
    return radius*sin(turn), radius*(1 - cos(turn)), turn

left, right = 0.3*pi/2, 0.7*pi/2                # the corner from the example
end = arc(left, right)
print("steps   first heading   middle heading")
for steps in (1, 2, 4, 8):
    distance, turn = (left + right)/2/steps, (right - left)/WIDTH/steps
    misses = []
    for lead in (0, turn/2):
        x = y = heading = 0
        for _ in range(steps):
            x += distance*cos(heading + lead)
            y += distance*sin(heading + lead)
            heading += turn
        misses.append(hypot(x - end[0], y - end[1]))
    print(f"{steps:5} {misses[0]:13.3f} m {misses[1]:14.3f} m")
```
```output
steps   first heading   middle heading
    1         0.576 m          0.078 m
    2         0.280 m          0.019 m
    4         0.139 m          0.005 m
    8         0.069 m          0.001 m
```
两列数说明，每种算法的终点离真正的终点有多远。
:::

用开始时的朝向，步数加倍，误差减半。用中途的朝向，误差则变为四分之一。真正的小车每秒会多次更新位姿，每一步只有几毫米。每步 5 毫米时，即使用开始时的朝向，走过这个弯角的误差也不到 4 毫米。所以，下一节中的误差不是计算带来的，而是车轮带来的。

```check
def off_(n_):
    import math
    d_, t_, x_, y_, h_ = math.pi/4/n_, math.pi/2/n_, 0, 0, 0
    for _ in range(n_): x_, y_, h_ = x_+d_*math.cos(h_), y_+d_*math.sin(h_), h_+t_
    return math.hypot(x_-0.5,y_-0.5)
holds(0.003<off_(157)<0.004); rounds(pi/4/157,'0.005')
```

## 小小的转角，大大的误差 {#drift}

现在假设右轮比程序以为的大 1%。两个编码器数到的脉冲数相同，所以程序看到的是一条直线。实际上右轮多滚了 1%，小车便向左弯去。

行驶 20 米之后，朝向偏了 $0.01\cdot20/0.4=0.5$ 弧度。它从零开始均匀增大，所以一路上平均为 0.25。朝向偏 0.25 弧度时，小车每行驶一米，大约会横移 0.25 米。20 米下来就是 5 米。一般地，行驶距离 $L$ 之后，朝向偏了 $\varphi=0.01\,L/w$，横向误差 $s$ 大约是它的一半再乘以 $L$。

$$
s\approx\frac{0.01\,L^2}{2w}.
$$

距离加倍，它就变成四倍。如果两个车轮都偏大 1%，小车仍会笔直行驶，只是停下的位置靠前了 1%，20 米之后也就是 20 厘米。

随机误差没有这么规律。沙粒和轻微的打滑会让每个车轮走过的距离时多时少。每行驶 10 厘米，脚本就给每个车轮加上这样一个误差，典型大小为 1 毫米。（用统计学的话说，标准差为 1 毫米，所以约有三分之二的误差比它小。）从 5 米到 20 米，这两种误差各怎样增长？

::: compute 同样的距离，两种误差
```python
import random
from math import cos, sin, degrees, sqrt

WIDTH = 0.4

def compose(a, b):                              # from Module 1
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading), heading + turn)

def arc(left, right):                           # as above
    distance, turn = (left + right)/2, (right - left)/WIDTH
    if abs(turn) < 1e-12:
        return distance, 0, 0
    radius = distance/turn
    return radius*sin(turn), radius*(1 - cos(turn)), turn

def drive(metres, larger=0.0, noise=0.0):
    pose = (0, 0, 0)
    for _ in range(round(metres*10)):           # steps of 10 cm
        left = 0.1 + random.gauss(0, noise)
        right = 0.1*(1 + larger) + random.gauss(0, noise)
        pose = compose(pose, arc(left, right))
    return pose

random.seed(1)
print("        right wheel 1% larger   random errors")
for metres in (5, 10, 20):
    _, aside, heading = drive(metres, larger=0.01)
    runs = [drive(metres, noise=0.001)[1] for _ in range(400)]
    spread = sqrt(sum(a*a for a in runs)/len(runs))
    print(f"{metres:4} m {aside:8.2f} m {degrees(heading):6.1f}° {spread:17.2f} m")
```
```output
        right wheel 1% larger   random errors
   5 m     0.31 m    7.2°              0.07 m
  10 m     1.25 m   14.3°              0.21 m
  20 m     4.92 m   28.6°              0.61 m
```
最后一列是 400 次运行中典型的横向误差。脚本把 400 个误差平方，求平均，再开方，这样向左和向右就不会互相抵消。
:::

有规律的误差最后达到 4.92 米，接近公式给出的 5 米。随机误差较小，距离加倍时大约变为三倍。随机的朝向误差会部分抵消，所以距离加倍之后，朝向误差只变为约 1.4 倍。横向误差大致是朝向误差乘以距离，所以变为约 $1.4\cdot2=2.8$ 倍。

两种情形下，真实位置与小车以为的位置之间的距离都会无限增大。这样慢慢偏离真实位置，叫做**漂移**。因此，机器人软件使用两个坐标系。一个是地图。[另一个](https://github.com/ros-infrastructure/rep/blob/master/rep-0105.rst)只属于里程计，在那里误差可以一直增大。在接下来的一米内，里程计平滑而准确。作为地图上的位置，它会慢慢失去用处。

```check
v_ = lambda L_: (1-cos(Rational(1,100)*L_/Rational(4,10)))*(Rational(201,200)*L_)/(Rational(1,100)*L_/Rational(4,10))
rounds(v_(20),'4.92'); rounds(v_(5),'0.31'); rounds(v_(10),'1.25')
same(Rational(1,100)*400/Rational(8,10),5)
rounds(sqrt(2),'1.4'); rounds(2**1.5,'2.8')
```

车轮打滑时，数圈数也会失灵。打滑率是车轮滚过的路程中没有让车身前进的那一部分所占的比例。在火星的沙质斜坡上，勇气号和机遇号火星车的相机测到了[高达 125% 的打滑率](https://doi.org/10.1002/rob.20184)。超过 100% 时，车轮向前转，车身却在向后滑。用相机观察地面，起初只是任务的附加项目，后来成了安全系统的一部分。

## 正反两个方向各走一个正方形 {#square}

有规律的误差也叫**系统误差**，可以测出来并加以修正，这就是**标定**。要检查车轮，走一条直线就够了。原地转向还取决于两轮的间距 $w$，简称轮距。如果轮距比程序以为的短 3%，每转四分之一圈都会多转大约 3%。

所以社团用一次行驶同时检验直行和转向。小车走一个边长 4 米的正方形，在每个角上原地转向。然后有人量一量它停在离起点多远的地方。假设右轮比程序以为的大 0.5%，轮距短 3%。卷尺会量出多少？

::: compute 四条边，四个角，两个方向
```python
from math import cos, sin, pi, hypot

def compose(a, b):
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading), heading + turn)

def arc(left, right, width):
    distance, turn = (left + right)/2, (right - left)/width
    if abs(turn) < 1e-12:
        return distance, 0, 0
    radius = distance/turn
    return radius*sin(turn), radius*(1 - cos(turn)), turn

def square(larger, axle, way):
    """larger and axle are errors that the program does not know of."""
    pose, width = (0, 0, 0), 0.4*(1 + axle)
    corner = way*0.4*pi/4                       # what the program orders per wheel
    for _ in range(4):
        pose = compose(pose, arc(4, 4*(1 + larger), width))
        pose = compose(pose, arc(-corner, corner*(1 + larger), width))
    return hypot(pose[0], pose[1])

print("right wheel   axle   clockwise   anticlockwise")
for larger, axle in ((0.005, 0), (0, -0.03), (0.005, -0.03)):
    gaps = [square(larger, axle, way) for way in (-1, 1)]
    print(f"{larger:+11.1%} {axle:+6.0%} {gaps[0]:9.2f} m {gaps[1]:13.2f} m")
```
```output
right wheel   axle   clockwise   anticlockwise
      +0.5%    +0%      0.53 m          0.59 m
      +0.0%    -3%      0.54 m          0.54 m
      +0.5%    -3%      0.01 m          1.12 m
```
:::

两种误差同时存在时，顺时针正方形的缺口只有大约一厘米。如果只走这一个方向，你会以为小车没有问题，而下一次任务中它可能偏出一米多。单独一种误差都很容易看出来。顺时针走时，它们互相抵消：在每条边上，小车向左弯约 3°；在每个角上，它又向右多转约 3°。逆时针走时，两者都偏向左边，于是叠加起来。

```check
rounds(0.005*4/(0.4*0.97)*180/pi,'3.0'); rounds(90*(1/0.97-1)*(1+0.0025),'2.8')
```

正因如此，[Borenstein 和 Feng](https://doi.org/10.1109/70.544770) 用两个方向的正方形来标定。只要记下小车停在哪里，而不只是离起点多远，两个结果就足以把两种误差分开。表中前两行的距离几乎相同，但顺时针行驶时，这两辆小车停在起点的两侧。在他们的实验中，修正之后，误差中有规律的部分减小到原来的十分之一，甚至更小。随机的部分依然存在。要消除它，小车必须把目光从车轮上抬起来，这是[模块 5](module_05_ZH.html) 的内容。

::: widget name=drive-square
把右轮设为 +0.5%，顺时针行驶。轮距误差为多少时，正方形会闭合？再换个方向。有没有哪一对误差，两个方向都查不出来？（你应该会发现，−3% 让顺时针正方形的缺口只有 1 厘米，反方向却差 1.12 米。只有 0% 和 0% 能让两个方向都闭合。）
:::

## 练习 {#exercises}

:::: exercise 从脉冲到位姿 {#ex-2-1} ★
两个车轮都匀速转动。左编码器数到 500 个脉冲，右编码器数到 600 个。小车的中点移动了多远，转过了多少度？从起点看，小车现在在哪里？
::: solution
一个脉冲是 $0.1\pi/400$ 米。两轮分别滚过 0.393 米和 0.471 米，所以 $d\approx0.432$ 米。转角为 $100\cdot\frac{0.1\pi}{400}/0.4=\pi/16$，即向左 11.25°。由 $\rho=d/\varphi=2.2$ 米，小车在前方 $2.2\sin11.25°\approx0.429$ 米、左方 $2.2\,(1-\cos11.25°)\approx0.042$ 米处。
```check
tick_ = pi/4000
rounds(500*tick_,'0.393'); rounds(600*tick_,'0.471'); rounds(550*tick_,'0.432')
same(100*tick_/Rational(4,10),pi/16); same(550*tick_/(pi/16),Rational(11,5))
rounds(2.2*sin(pi/16),'0.429'); rounds(2.2*(1-cos(pi/16)),'0.042')
```
:::
::::

:::: exercise 原地转身 {#ex-2-2} ★
要让小车原地向左转 180°，每个车轮要转多少个脉冲？为什么这里车轮的直径和间距都重要？
::: solution
原地转向时，两轮走过的距离相反，$r=-l$。由 $\pi=(r-l)/0.4$ 得 $r=0.2\pi\approx0.628$ 米，也就是右轮向前 800 个脉冲，左轮向后 800 个。间距决定每个车轮要滚多远，直径决定这段距离是多少个脉冲。任何一个不准，转向就不准。
```check
same((Rational(2,10)*pi)/tick_,800); rounds(0.2*pi,'0.628')
```
:::
::::

:::: exercise 从一条直线读出误差 {#ex-2-3} ★★
直行 5 米之后，小车停在直线左侧 20 厘米处。估计哪个车轮偏大，大多少。如果没有人修正，行驶 15 米后它会偏出多远？
::: solution
它向左弯，说明右轮滚得更远，是偏大的那一个。由 $0.20=e\cdot5^2/(2\cdot0.4)$ 得 $e=0.0064$，即 0.64%。距离为三倍时，横向误差是九倍，大约 1.8 米。两个结果都依据小角度公式，并且假定小车出发时方向摆得分毫不差。到 15 米时，朝向偏了 14°，这个公式仍然够用。
```check
same(Rational(2,10)*Rational(8,10)/25,Rational(64,10000)); same(9*Rational(2,10),Rational(9,5))
rounds(0.0064*15/0.4*180/pi,'13.8')
rounds((1-cos(0.24))/0.24*15*1.0032,'1.80')
```
:::
::::

:::: exercise 把钱花在刀刃上 {#ex-2-4} ★★
你可以从两种传感器中买一种。第一种测量行驶的距离，误差为 0.1%，对朝向没有帮助。第二种给出朝向，误差不超过 0.5°，对距离没有帮助。目前左轮偏大 0.5%，右轮偏大 1.5%。行驶 20 米，哪种传感器帮助更大？
::: solution
距离传感器消除了沿线方向约 20 厘米的误差，却留下将近 5 米的横向偏差。朝向传感器把朝向误差限制在 0.5° 以内，所以横向误差最多为 $20\sin0.5°\approx0.17$ 米，沿线的 20 厘米依然存在。这里朝向传感器好得多。因此，许多小车都装有测量转动的陀螺仪。它的读数也会漂移，所以它的误差并不会永远有限。
```check
rounds(20*sin(pi/360),'0.17')
```
:::
::::

:::: exercise 藏起来的一对误差 {#ex-2-5} ★★★
用一个角和一条边来解释，为什么顺时针正方形能掩盖车轮误差。哪种轮距误差会掩盖*偏小* 0.5% 的右轮？用实验验证你的答案。
::: solution
走顺时针正方形时，相邻两条边之间小车要转 −90°。轮距偏短的比例为 $g$ 时，每个角大约多转 $90°\cdot g$。右轮偏大的比例为 $e$ 时，每条边向左弯 $4e/0.4=10e$ 弧度，即 $573°\cdot e$。当 $90g\approx573e$，即 $g\approx6.4e$ 时，两者抵消。$e=0.5\%$ 时，$g\approx3.2\%$。如果右轮偏小 0.5%，各边就向右弯，各个角必须转得不足，所以轮距要偏长约 3%。这种抵消并不精确，因为弯曲的边毕竟不是直边，但足以骗过卷尺。
```check
rounds(1800/pi,'573'); rounds(1800/pi/90,'6.4'); rounds(1800/pi/90*0.5,'3.2')
def sq_(e_,g_,way_):
    import math
    x_=y_=h_=0.0; W_=0.4*(1+g_); c_=way_*0.4*math.pi/4
    for _ in range(4):
        for l_,r_ in ((4,4*(1+e_)),(-c_,c_*(1+e_))):
            d_,t_=(l_+r_)/2,(r_-l_)/W_
            a_,b_=(d_,0) if abs(t_)<1e-12 else (d_/t_*math.sin(t_),d_/t_*(1-math.cos(t_)))
            x_,y_,h_=x_+a_*math.cos(h_)-b_*math.sin(h_),y_+a_*math.sin(h_)+b_*math.cos(h_),h_+t_
    return math.hypot(x_,y_)
holds(sq_(-0.005,0.03,-1)<0.02); holds(sq_(-0.005,0.03,1)>1.1)
```
:::
::::

## 自测 {#quiz}

```quiz
? 两个车轮都滚过 0.5 米。里程计报告什么？
- [x] 笔直向前 0.5 米
- [ ] 原地转向
- [ ] 什么也不报告，因为差为零
> 转角取决于两者之差，距离取决于两者的平均值。

? 右轮比程序以为的稍大一点。行驶距离变为三倍，在偏差还小的时候，横向误差变为几倍？
- [ ] 3
- [ ] 6
- [x] 9
> 朝向误差随距离增长，横向误差随距离的平方增长。

? 顺时针正方形完全闭合。你能得出什么结论？
- [ ] 车轮和轮距都没有误差。
- [x] 即使有误差，在这个方向上也互相抵消了。另一个方向也要走。
- [ ] 随机误差为零。
> 偏大的车轮和偏短的轮距，在一个方向上可以互相掩盖。

? 里程计做得再好，也消除不了什么？
- [ ] 两轮大小不同引起的误差
- [ ] 轮距不准引起的误差
- [x] 随机误差的缓慢增长
> 标定能消除有规律的误差。随机误差要靠观察小车以外的东西来消除。
```
