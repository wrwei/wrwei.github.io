---
title: 两个答案，一张台子
part: 2
minutes: 60
needs: "模块 1 中的坐标系，正弦、余弦与 `atan2`，[相关变化率](../calculus/module_07_ZH.html#related-rates)"
lead: 喷嘴要悬在半米外的花盆上方。有两组不同的关节角都能把它送到那里，其中一组却会让肘穿过台面。
goals:
  - 算出两节手臂把手伸到了哪里，以及哪些角度能到达给定的点
  - 检查整条手臂和整个动作，而不只是两个端点
  - 认出手稍微一动，关节就得飞快转动的那些位置
---

## 从关节角到喷嘴 {#forward}

小车停在台子旁边。手臂先转向花盆，然后只在一个竖直平面内上下运动。上臂长 0.4 米，前臂长 0.3 米，喷嘴在前臂的末端。

在肩上放一个坐标系。第一个数表示一点向外伸出多远，第二个数表示它有多高。设 $\alpha$ 为上臂与水平线的夹角，向上为正；设 $\beta$ 为肘的弯折角，从手臂伸直算起，向上弯为正。从肩到喷嘴，先转 $\alpha$，走 0.4 米，再转 $\beta$，走 0.3 米。这就是两个串起来的位姿，与[模块 1](module_01_ZH.html#compose) 一样。喷嘴位于

$$
\bigl(0.4\cos\alpha+0.3\cos(\alpha+\beta),\;\;0.4\sin\alpha+0.3\sin(\alpha+\beta)\bigr).
$$

这种由关节到手的计算叫做**正运动学**。它总是恰好有一个答案。

::: example 抬起三十度，再折回六十度
当 $\alpha=30°$、$\beta=-60°$ 时，前臂指向水平线以下 30°。喷嘴位于 $(0.4\cos30°+0.3\cos30°,\;0.4\sin30°-0.3\sin30°)\approx(0.606,\,0.05)$。
```check
hand_ = lambda a_, b_: (0.4*cos(a_)+0.3*cos(a_+b_), 0.4*sin(a_)+0.3*sin(a_+b_))
rounds(hand_(pi/6,-pi/3)[0],'0.606'); rounds(hand_(pi/6,-pi/3)[1],'0.05')
```
:::

## 从花盆到关节角 {#inverse}

温室里的问题正好相反。台面比肩低 0.25 米。台上的花盆高 10 厘米，所以盆沿的高度是 −0.15。喷嘴应在盆沿上方 5 厘米处工作，也就是高度 −0.10。有一盆花在 0.5 米外。哪些角度能把喷嘴送到 (0.5, −0.1)？

肩、肘和喷嘴构成一个三角形，三边为 0.4、0.3 和肩到目标的距离 $r$。余弦定理给出弯折角。由于 $\beta$ 从手臂伸直算起，它写成

$$
r^2=0.4^2+0.3^2+2\cdot0.4\cdot0.3\cos\beta\quad\Longrightarrow\quad\cos\beta=\frac{r^2-0.25}{0.24}.
$$

对我们这盆花，$r^2=0.26$，所以 $\cos\beta\approx0.042$，$\beta\approx\pm87.6°$。一个余弦值对应两个角，一个让肘在肩与目标的连线下方，一个让肘在上方。对每一个角，再转动肩，直到喷嘴指向正确的方向。求这些角度叫做**逆运动学**。

```check
rounds((Rational(26,100)-Rational(1,4))/Rational(24,100),'0.042')
rounds(acos((Rational(26,100)-Rational(1,4))/Rational(24,100))*180/pi,'87.6')
```

如果余弦算出来大于 1，说明目标在 $0.4+0.3=0.7$ 米以外。小于 −1，则说明它比 $0.4-0.3=0.1$ 米还近。这两种情形都没有答案，程序必须如实说明。

::: compute 四个目标的全部答案
```python
from math import acos, atan2, cos, sin, degrees

UPPER, FORE = 0.4, 0.3                         # metres

def angles(out, up):
    """Every pair (shoulder, elbow) that puts the nozzle at this point."""
    c = (out**2 + up**2 - UPPER**2 - FORE**2)/(2*UPPER*FORE)
    if abs(c) > 1:
        return []
    answers = []
    for bend in (acos(c), -acos(c)):
        aim = atan2(FORE*sin(bend), UPPER + FORE*cos(bend))
        answers.append((atan2(up, out) - aim, bend))
    return answers

for target in ((0.5, -0.1), (0.6, -0.1), (0.75, -0.1), (0.05, 0.05)):
    print(target, "" if angles(*target) else "out of reach")
    for shoulder, bend in angles(*target):
        height = UPPER*sin(shoulder)
        print(f"   shoulder {degrees(shoulder):6.1f}°  bend {degrees(bend):6.1f}°"
              f"  elbow at height {height:5.2f} m")
```
```output
(0.5, -0.1)
   shoulder  -47.3°  bend   87.6°  elbow at height -0.29 m
   shoulder   24.7°  bend  -87.6°  elbow at height  0.17 m
(0.6, -0.1)
   shoulder  -34.7°  bend   60.0°  elbow at height -0.23 m
   shoulder   15.8°  bend  -60.0°  elbow at height  0.11 m
(0.75, -0.1) out of reach
(0.05, 0.05) out of reach
```
:::

对喷嘴来说，两个答案都对。但台面的高度是 −0.25。对 0.5 米处的花盆，第一个答案让肘落在 −0.29，陷进木板四厘米。对 0.6 米处的花盆，同类的答案却勉强可行。所以程序必须检查手臂的每一部分，而不只是手。面对台面上的一排花盆，肘应该在上方。

## 两端都好，中途出错 {#between}

三盆花排成一排，离肩 0.6、0.4 和 0.2 米。喷嘴浇完了第一盆，要去最后一盆。肘在上方时，这两个位置都安全。最简单的指令是让两个关节匀速转动，同时到达。途中喷嘴会怎样走？

::: compute 让两个关节匀速转动
```python
from math import acos, atan2, cos, sin

UPPER, FORE = 0.4, 0.3

def elbow_up(out, up):
    bend = -acos((out**2 + up**2 - UPPER**2 - FORE**2)/(2*UPPER*FORE))
    return atan2(up, out) - atan2(FORE*sin(bend), UPPER + FORE*cos(bend)), bend

def nozzle(shoulder, bend):
    return (UPPER*cos(shoulder) + FORE*cos(shoulder + bend),
            UPPER*sin(shoulder) + FORE*sin(shoulder + bend))

def lowest(parts):
    """Go from 0.6 m to 0.2 m through evenly spaced points at the same height."""
    stops = [elbow_up(0.6 - 0.4*i/parts, -0.1) for i in range(parts + 1)]
    way = []
    for (a, b), (c, d) in zip(stops, stops[1:]):
        for i in range(101):
            way.append(nozzle(a + (c - a)*i/100, b + (d - b)*i/100))
    return min(way, key=lambda p: p[1])

for parts in (1, 2, 4, 8):
    out, up = lowest(parts)
    print(f"{parts} part{'s' if parts > 1 else ' '}  lowest {up:.3f} m, at {out:.2f} m out")
```
```output
1 part   lowest -0.171 m, at 0.40 m out
2 parts  lowest -0.122 m, at 0.30 m out
4 parts  lowest -0.107 m, at 0.25 m out
8 parts  lowest -0.102 m, at 0.22 m out
```
:::

一次到位时，喷嘴会下沉到 −0.171 米，正好在中间那盆花的位置，而盆沿的高度是 −0.15。两个端点都安全，这个动作却不安全。

两个关节在自己的两个数值中走的是直线，对喷嘴来说却是一条曲线。在途中加几个点，就能把曲线拉直。分成四段时，喷嘴始终高于 −0.11。段数每加倍一次，下沉量都会减小到原来的三分之一以下。

## 关节快不起来的地方 {#singular}

有一盆花几乎在手臂够得着的最远处。喷嘴要以每秒 10 厘米的速度匀速向肩收回。肘要转多快？

再次使用余弦定理，这回让时间流动起来。左边的 $r^2$ 以 $2r\dot r$ 的速率变化。右边只有 $\cos\beta$ 在变，速率为 $-\sin\beta\,\dot\beta$。所以

$$
2r\,\dot r=-0.24\,\sin\beta\;\dot\beta,\qquad \dot\beta=-\frac{r\,\dot r}{0.12\,\sin\beta}.
$$

手臂接近完全伸直时，$\beta$ 几乎为零，我们就在除以一个接近零的数。

| 离完全伸直还差 | 弯折角 | 肘的转速 |
| --- | --- | --- |
| 10 厘米 | 62.7° | 32°/秒 |
| 5 厘米 | 44.0° | 45°/秒 |
| 1 厘米 | 19.6° | 98°/秒 |
| 1 毫米 | 6.2° | 310°/秒 |

```check
def turn_(g_):
    r_ = Rational(7,10)-g_; b_ = acos((r_**2-Rational(1,4))/Rational(24,100))
    return b_*180/pi, r_*Rational(1,10)/(Rational(12,100)*sin(b_))*180/pi
for g_, bend_, speed_ in ((Rational(1,10),'62.7','32'),(Rational(1,20),'44.0','45'),(Rational(1,100),'19.6','98'),(Rational(1,1000),'6.2','310')):
    rounds(turn_(g_)[0],bend_); rounds(turn_(g_)[1],speed_)
```

完全伸直时，转多快都不够。这时无论转动哪个关节，喷嘴都只会横着移动，绝不会笔直收回。这样的姿势称为**奇异**的。两个关节产生的运动变成了同一种运动，手臂失去了一个方向。用[行列式](../linear-algebra/module_06_ZH.html#determinant)的语言来说，从关节速度到喷嘴速度的映射，行列式是 $0.12\sin\beta$，两节连杆成一直线时它等于零。

远在到达这个位置之前，电机就已经到了极限，喷嘴便偏离了路径。对策是离它远一点。让小车停得离花盆更近，手臂就用不着完全伸直。

::: widget name=arm-reach
高度保持在 −0.10 米，把花盆从 0.65 米处往里移。从多远开始，位于下方的肘会碰到台面？再选择让肘在上方，把花盆往外移到接近极限的地方。留意肘需要的转速。
:::

## 练习 {#exercises}

:::: exercise 先向上，再向外 {#ex-3-1} ★
上臂竖直向上，前臂水平向外。$\alpha$ 和 $\beta$ 各是多少，喷嘴在哪里？再求出到达同一点的另一组角度。
::: solution
$\alpha=90°$，$\beta=-90°$。喷嘴在 (0.3, 0.4)。另一个答案的弯折角为 $+90°$。目标的方向是 $\operatorname{atan2}(0.4,0.3)\approx53.1°$，从上臂看喷嘴的方向是 $\operatorname{atan2}(0.3,0.4)\approx36.9°$，所以 $\alpha\approx16.3°$。
```check
same((cos(pi/2)*4+3*cos(0),4*sin(pi/2)+3*sin(0)),(3,4))
rounds(atan2(4,3)*180/pi,'53.1'); rounds(atan2(3,4)*180/pi,'36.9'); rounds((atan2(4,3)-atan2(3,4))*180/pi,'16.3')
```
:::
::::

:::: exercise 有几个答案？ {#ex-3-2} ★
到达点 (0.3, 0.4)、(0, 0.7) 和 (0, 0.05) 的角度各有几组？如果关节能转过不止一整圈，喷嘴在同一点时，第三种手臂姿势从何而来？
::: solution
第一个点离肩 0.5 米，所以有两组。第二个点正好在完全伸直处，两个答案重合，所以有一组。第三个点只有 5 厘米远，够不着，因为前臂比上臂短 10 厘米。如果关节能转过 360° 以上，再加一整圈又会得到同一点。究竟允许哪一种，通常由电缆决定。
```check
same(sqrt(Rational(9,100)+Rational(16,100)),Rational(1,2))
same((Rational(49,100)-Rational(1,4))/Rational(24,100),1)
holds((0.05**2-0.25)/0.24 < -1)
```
:::
::::

:::: exercise 每个关节差一度 {#ex-3-3} ★★
每个关节最多可能差 1°。在 (0.5, −0.1) 处的花盆上方，喷嘴最多会偏多远？哪个关节影响更大？
::: solution
肩的误差会让整条手臂一起转动，而喷嘴离肩 $\sqrt{0.26}\approx0.51$ 米。一度让它移动 $0.51\cdot\pi/180\approx0.0089$ 米。肘只带动前臂，移动 $0.3\cdot\pi/180\approx0.0052$ 米。两者合计，误差最多约 1.4 厘米。肩的影响更大，因为挂在它上面的手臂更长。
```check
rounds(sqrt(0.26),'0.51'); rounds(sqrt(0.26)*pi/180,'0.0089'); rounds(0.3*pi/180,'0.0052'); rounds(100*(sqrt(0.26)+0.3)*pi/180,'1.4')
```
:::
::::

:::: exercise 有极限的电机 {#ex-3-4} ★★
肘的电机每秒最多转 90°。无论从哪盆花开始，喷嘴都要以每秒 10 厘米的速度收回。花盆离完全伸直处最近可以有多近？
::: solution
需要 $r\cdot0.1/(0.12\sin\beta)\le\pi/2$。在极限附近 $r\approx0.69$，所以 $\sin\beta\ge0.69\cdot0.1/(0.12\cdot1.571)\approx0.366$，即 $\beta\ge21.5°$。代入余弦定理，得到 $r=\sqrt{0.25+0.24\cos21.5°}\approx0.688$。花盆最远可以在 68.8 厘米处，离完全伸直差 1.2 厘米。此外还要为误差留出余量。
```check
rounds(0.69*0.1/(0.12*pi/2),'0.366'); rounds(asin(0.69*0.1/(0.12*pi/2))*180/pi,'21.5')
rounds(sqrt(0.25+0.24*cos(21.5*pi/180)),'0.688')
holds(turn_(Rational(119,10000))[1]>90 and turn_(Rational(120,10000))[1]<90)
```
:::
::::

:::: exercise 分几段才够？ {#ex-3-5} ★★
从第一盆到最后一盆的途中，喷嘴必须始终高出盆沿至少 3 厘米。这个动作要等分成几段？改一改脚本来找答案。先把喷嘴抬高，是否也有用？
::: solution
盆沿的高度是 −0.15，所以喷嘴不能低于 −0.12。分两段得到 −0.122，差了 2 毫米。三段就够了，最低为 −0.111。先抬高也可以。把整个动作抬高 8 厘米，即使下沉 7 厘米，仍然高于 −0.10。这样做要花时间，动作的形状也会改变，所以脚本应当把新路径再检查一遍。
```check
import math
def up_(o_, h_):
    b_ = -math.acos((o_**2+h_**2-0.25)/0.24)
    return math.atan2(h_,o_)-math.atan2(0.3*math.sin(b_),0.4+0.3*math.cos(b_)), b_
def low_(n_, h_=-0.1):
    s_ = [up_(0.6-0.4*i_/n_,h_) for i_ in range(n_+1)]
    return min(0.4*math.sin(a_+(c_-a_)*i_/100)+0.3*math.sin(a_+(c_-a_)*i_/100+b_+(d_-b_)*i_/100)
               for (a_,b_),(c_,d_) in zip(s_,s_[1:]) for i_ in range(101))
rounds(low_(2),'-0.122'); rounds(low_(3),'-0.111'); holds(low_(1,-0.02)>-0.10)
```
:::
::::

## 自测 {#quiz}

```quiz
? 手臂可以让肘在上方，也可以让肘在下方到达同一点。由什么来决定选哪一种？
- [ ] 弯折角较小的那个总是对的。
- [x] 看手臂其余部分是否有空间，以及前后的动作。
- [ ] 看 `acos` 返回值的正负号。
> 两者把喷嘴送到同一个地方，其他方面却都不同。

? 手臂的两个姿势都不会碰到东西。它们之间的动作呢？
- [ ] 同样不会碰到东西。
- [ ] 只要两个关节匀速转动，就不会碰到东西。
- [x] 必须单独检查。
> 关节角走的是直线，喷嘴和肘走的却是曲线。

? 手臂几乎完全伸直，喷嘴要笔直往回收。会怎样？
- [x] 肘必须转得非常快。
- [ ] 肩必须转得非常快，肘不动。
- [ ] 没什么特别，因为距离很短。
> 接近完全伸直时，肘转动一点，几乎不改变手到肩的距离。

? 目标离肩 0.72 米。函数应该返回什么？
- [ ] 到达 0.70 米处的角度
- [x] 没有答案，让调用它的程序去移动小车
- [ ] 角度 0° 和 0°
> 换成附近的一点，水就会一声不响地浇错地方。
```
