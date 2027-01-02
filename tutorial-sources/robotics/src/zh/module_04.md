---
title: 不能横着走，怎样回到线上
part: 2
minutes: 75
needs: "模块 1 中的逆位姿、模块 2 中的圆弧"
lead: 小车偏离了它的路线半米，却不能横着挪回去。看得太近，它会左右摇摆。看得太远，它会在下一个弯角抄近路，撞上台子。
goals:
  - 说明有两个驱动轮的小车做不出哪些运动
  - 朝前方的一点转向，并推导出通往那里的圆弧
  - 根据速度、延迟和弯角处的空间选择前视距离
---

## 小车做不到的事 {#sideways}

路线沿着通道延伸，通道就是台子之间的过道。本课从路线的起点开始计量 $x$ 和 $y$。小车在路线左边半米处，方向已经对了。换成起重机，只要把它往右一移就行。小车却做不到。它的车轮能前后滚动，却抗拒横向滑动。

每一刻，小车只有两个数可选：速度，以及转弯有多急。它的位姿却有三个数。任何位姿它仍然都能到达，只是不能随便走哪条路。想想在路边停车的情形。这种限制了运动方式、却仍能到达所有位姿的约束，叫做**非完整约束**。要求横着走一步的计划，是开不出来的。

## 瞄准前方的一点 {#pursuit}

司机总是看着前方，朝看到的地方转向。**纯追踪**也是这样做的。

1. 在路线上找出离小车最近的点。
2. 从那里沿路线再往前走一段**前视距离** $\ell$，得到的点就是目标。
3. 沿着从这里通往目标的圆弧行驶。
4. 过一小会儿，全部重新来一遍。

小车从来不会走完其中任何一段圆弧。每一段走几厘米就被换掉了。

这是哪一段圆弧呢？用[模块 1](module_01_ZH.html#inverse) 的逆位姿，求出目标在小车坐标系中的位置。它在前方 $a$、左方 $b$ 处。一段起初笔直向前的圆弧，圆心在 $(0,\rho)$，也就是左方，$\rho$ 为负时则在右方。如果目标到这个圆心的距离是 $|\rho|$，它就在圆弧上。

$$
a^2+(b-\rho)^2=\rho^2\quad\Longrightarrow\quad a^2+b^2=2\rho\,b .
$$

**曲率** $\kappa=1/\rho$（读作 kappa）说明小车转得有多急。它是每行驶一米转过的弧度。

$$
\kappa=\frac{2b}{a^2+b^2}.
$$

::: example 第一段圆弧
小车在 (0, 0.5)，朝向与路线一致，路线就是直线 $y=0$。取 $\ell=1$ 米，目标是 (1, 0)。在小车坐标系中，它在前方 1 米、右方 0.5 米处，所以 $b=-0.5$，$\kappa=-1/1.25=-0.8$。小车沿半径为 1.25 米的圆向右转。速度为 0.5 米/秒时，每秒转 0.4 弧度。两轮相距 0.4 米，所以左轮所走的圆，半径是 1.45 米而不是 1.25，速度是 $0.5\cdot1.45/1.25=0.58$ 米/秒。右轮所走的圆，半径是 1.05 米，速度是 0.42 米/秒。
```check
same(2*Rational(-1,2)/(1+Rational(1,4)),Rational(-8,10))
same(Rational(1,2)*Rational(145,125),Rational(58,100)); same(Rational(1,2)*Rational(105,125),Rational(42,100))
same(Rational(1,2)*(1+Rational(8,10)*Rational(2,10)),Rational(58,100))
```
:::

纯追踪已有三十多年的历史，至今仍在使用。ROS 的导航软件 Nav2 就[包含它的一个版本](https://github.com/ros-navigation/navigation2/tree/main/nav2_regulated_pure_pursuit_controller)。

## 看得近，就会摇摆 {#swing}

这辆小车每秒调整十次方向。从拍下画面到车轮换成新的速度，需要 0.3 秒。以 0.5 米/秒行驶，这时它已经走了 15 厘米。它总是根据一个自己已经不在的位置来行动。

下面的脚本从路线左边半米处出发，试六种前视距离。哪几种能让小车平稳地回到线上？哪一种最快？

::: compute 六种前视距离，同一个延迟
```python
from math import cos, sin

def compose(a, b):                              # from Module 1
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading), heading + turn)

def inverse(pose):                              # from Module 1
    x, y, heading = pose
    return (-x*cos(heading) - y*sin(heading),
            x*sin(heading) - y*cos(heading), -heading)

def arc(distance, curvature):                   # Module 2, with the curvature given
    if abs(curvature) < 1e-12:
        return distance, 0, 0
    turn = distance*curvature
    return sin(turn)/curvature, (1 - cos(turn))/curvature, turn

def steer(pose, target):
    ahead, left, _ = compose(inverse(pose), (*target, 0))     # the target with a 0 added
    return 2*left/(ahead**2 + left**2)

def follow(look, speed=0.5, delay=3):
    """Drive 12 m along y = 0. An order takes effect `delay` steps of 0.1 s later."""
    pose, orders, offsets = (0, 0.5, 0), [0]*delay, []
    for _ in range(round(12/(speed*0.1))):
        orders.append(steer(pose, (pose[0] + look, 0)))
        pose = compose(pose, arc(speed*0.1, orders.pop(0)))
        offsets.append(pose[1])
    return offsets

print("look-ahead  within 3 cm after  swing in the last 2 m")
for look in (0.2, 0.3, 0.4, 0.6, 1.0, 2.0):
    offsets = follow(look)
    last = max(i for i, y in enumerate(offsets) if abs(y) > 0.03)
    calm = f"{(last + 1)*0.05:.2f} m" if last < 200 else "never"
    print(f"{look:8} m {calm:>17} {max(abs(y) for y in offsets[-40:]):19.3f} m")
```
```output
look-ahead  within 3 cm after  swing in the last 2 m
     0.2 m             never               0.169 m
     0.3 m             never               0.105 m
     0.4 m            1.75 m               0.000 m
     0.6 m            1.25 m               0.000 m
     1.0 m            1.95 m               0.000 m
     2.0 m            3.90 m               0.001 m
```
:::

前视距离为 0.3 米或更短时，小车永远稳定不下来。0.4 米时可以，0.6 米时回来得最快，再往后，看得越远就越慢。界限在 0.3 米与 0.4 米之间，我们可以把它算出来。

下面一段用到少许微积分和[控制理论](../control/module_02_ZH.html#responses)，可以直接跳到“延迟改变了这一点”，只需要知道它的结论：没有延迟时，小车总能平稳地回来。它会冲过路线一次，冲过去的距离约为偏移量的 4%，所需的路程与 $\ell$ 成正比。

理由如下。小车在路线左边一小段距离 $e$ 处，朝向再向左偏一个小角度 $\psi$（读作 psi）。从小车笔直向前走 $\ell$，就到了路线左边大约 $e+\ell\psi$ 处。目标在路线上，所以它大约在小车前方 $\ell$、右方 $e+\ell\psi$ 处。把 $a=\ell$ 和 $b=-(e+\ell\psi)$ 代入 $\kappa$ 的公式，略去极小的 $b^2$，就得到 $\kappa\approx-2(e+\ell\psi)/\ell^2$。再用 $e'$ 表示每行驶一米 $e$ 的变化量。朝向决定小车横移得多快，所以 $e'=\psi$。曲率是每米转过的角度，所以 $\psi'=\kappa$。合在一起就是

$$
e''+\frac{2}{\ell}\,e'+\frac{2}{\ell^2}\,e=0 ,
$$

这是一个有阻尼的振荡，无论速度和前视距离是多少，阻尼比都是 $1/\sqrt2\approx0.71$。

```check
rounds(100*exp(-pi),'4.3'); same(solve([2*symbols('z_')*symbols('o_')-2,symbols('o_')**2-2],[symbols('z_'),symbols('o_')],dict=True)[1][symbols('z_')],1/sqrt(2))
```

**延迟改变了这一点。** 小车依据的是 $D$ 米之前的信息。这里 $D=0.5\cdot(0.3+0.05)=0.175$ 米，因为每条指令还会持续生效十分之一秒，平均下来，延迟又多出这段时间的一半。摇摆逐渐消失的条件是

$$
D<0.52\,\ell\quad\Longleftrightarrow\quad\ell>1.92\,D .
$$

对我们的小车，界限是 0.336 米，正好在第二行与第三行之间。

::: example 0.52 是怎么来的
这个计算需要[控制理论模块 6](../control/module_06_ZH.html#delay) 的相位裕度，可以跳过。回路的传递函数是 $2(s+1/\ell)/(\ell s^2)$，其中 $s$ 以每米计。令 $u=\omega\ell$。增益为 1 时 $2\sqrt{u^2+1}=u^2$，所以 $u^2=2+2\sqrt2$，$u\approx2.20$。此处的相位裕度为 $\arctan u\approx65.5°$，即 1.144 弧度。$D$ 米的延迟会用掉其中的 $\omega D=uD/\ell$。当 $D=1.144\,\ell/2.197\approx0.52\,\ell$ 时，裕度正好用完。
```check
u_ = sqrt(2+2*sqrt(2))
same(2*sqrt(u_**2+1),u_**2)
rounds(u_,'2.20'); rounds(atan(u_)*180/pi,'65.5'); rounds(atan(u_),'1.144')
rounds(atan(u_)/u_,'0.52'); rounds(u_/atan(u_),'1.92'); rounds(Rational(175,1000)*u_/atan(u_),'0.336')
def sway_(look_, speed_=0.5, delay_=3, n_=600):
    import math
    e_, h_, line_, out_ = 1e-4, 0.0, [0.0]*delay_, []
    for _ in range(n_):
        line_.append(-2*(e_+look_*h_)/look_**2); k_ = line_.pop(0); d_ = speed_*0.1
        e_, h_ = e_+d_*h_+k_*d_*d_/2, h_+k_*d_; out_.append(abs(e_))
    return max(out_[200:300]), max(out_[500:600])
holds(sway_(0.33)[1]>sway_(0.33)[0]); holds(sway_(0.34)[1]<sway_(0.34)[0])
holds(sway_(0.66,1.0)[1]>sway_(0.66,1.0)[0]); holds(sway_(0.68,1.0)[1]<sway_(0.68,1.0)[0])
```
:::

不要在界限附近工作。在那里，小车仍要摇摆许多米，延迟只要再长一点，就会越过界限。经验法则是，至少要看到 $D$ 的三倍远。$D$ 随速度增大，前视距离也必须跟着增大。Nav2 可以让前视距离随速度按比例变化，使转向在一定的速度范围内保持稳定。

## 看得远，就会抄近路 {#corner}

把路线想象成一张纸的下边缘和右边缘。它先向东 4 米，然后转向北。台子就放在这张纸上，台角在 (3.5, 0.5)，离两条边各半米。把小车当作半径为 0.3 米的圆盘，这是它原地掉头所需的空间。看得很远的小车，早早就看到目标拐过弯去，于是还在台子旁边就开始转弯。它最多可以看多远？

::: compute 绕过台角
```python
from math import cos, sin, dist, hypot

def compose(a, b):
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading), heading + turn)

def inverse(pose):
    x, y, heading = pose
    return (-x*cos(heading) - y*sin(heading),
            x*sin(heading) - y*cos(heading), -heading)

def arc(distance, curvature):
    if abs(curvature) < 1e-12:
        return distance, 0, 0
    turn = distance*curvature
    return sin(turn)/curvature, (1 - cos(turn))/curvature, turn

def steer(pose, target):
    ahead, left, _ = compose(inverse(pose), (*target, 0))
    return 2*left/(ahead**2 + left**2)

def point(s):
    """The point s metres along the path."""
    return (s, 0) if s < 4 else (4, s - 4)

def nearest_to_bench(look, speed, delay=3):
    pose, orders, s, room = (0, 0, 0), [0]*delay, 0, 99
    while s < 7:
        s = min((s + 0.01*i for i in range(150)),     # the nearest point, looking 1.5 m on
                key=lambda q: dist(point(q), pose[:2]))
        orders.append(steer(pose, point(s + look)))
        pose = compose(pose, arc(speed*0.1, orders.pop(0)))
        room = min(room, hypot(max(pose[0] - 3.5, 0), max(0.5 - pose[1], 0)))
    return room

print("look-ahead   at 0.5 m/s   at 1 m/s")
for look in (0.4, 0.8, 1.2, 1.6, 2.0):
    rooms = [nearest_to_bench(look, speed) for speed in (0.5, 1.0)]
    print(f"{look:8} m", *(f"{r:7.2f} {'ok ' if r >= 0.3 else 'hit'}" for r in rooms))
```
```output
look-ahead   at 0.5 m/s   at 1 m/s
     0.4 m    0.43 ok     0.11 hit
     0.8 m    0.50 ok     0.36 ok
     1.2 m    0.40 ok     0.48 ok
     1.6 m    0.28 hit    0.36 ok
     2.0 m    0.15 hit    0.23 hit
```
每个数都是小车中心到台子的最小距离，单位为米。
:::

前视距离为 2 米时，小车抄了近路。速度为 1 米/秒、前视距离为 0.4 米时，它撞上台子的原因正好相反：它在摇摆。

表中前视距离的间隔很大。把步长改为 5 厘米，再加上 2 米/秒，重新运行脚本，然后把结果与经验法则比较。

| 速度 | $D$ 的三倍 | 不碰到台子的最远前视距离 |
| --- | --- | --- |
| 0.5 米/秒 | 0.53 米 | 1.50 米 |
| 1 米/秒 | 1.05 米 | 1.75 米 |
| 2 米/秒 | 2.10 米 | 2.35 米 |

小车越快，选择的余地越小。想在直道上跑得快，就得在弯角之前减速。

```check
def room_(look_, speed_):
    import math
    x_, y_, h_, s_, line_, best_ = 0.0, 0.0, 0.0, 0.0, [0.0]*3, 99.0
    at_ = lambda q_: (q_,0.0) if q_<4 else (4.0,q_-4)
    while s_<7:
        s_ = min((s_+0.01*i_ for i_ in range(150)), key=lambda q_: math.dist(at_(q_),(x_,y_)))
        gx_, gy_ = at_(s_+look_); dx_, dy_ = gx_-x_, gy_-y_
        line_.append(2*(dy_*math.cos(h_)-dx_*math.sin(h_))/(dx_**2+dy_**2)); k_ = line_.pop(0); d_ = 0.1*speed_
        a_, b_ = (d_,0.0) if abs(k_)<1e-12 else (math.sin(k_*d_)/k_,(1-math.cos(k_*d_))/k_)
        x_, y_, h_ = x_+a_*math.cos(h_)-b_*math.sin(h_), y_+a_*math.sin(h_)+b_*math.cos(h_), h_+k_*d_
        best_ = min(best_,math.hypot(max(x_-3.5,0),max(0.5-y_,0)))
    return best_
for speed_, top_ in ((0.5,1.5),(1.0,1.75),(2.0,2.35)):
    holds(room_(top_,speed_)>=0.3); holds(room_(top_+0.05,speed_)<0.3)
same([round(3*v_*0.35,3) for v_ in (0.5,1.0,2.0)],[0.525,1.05,2.1])
```

::: widget name=look-ahead
这里的小车从路线旁边半米处出发，所以界限与表中的略有不同。从 0.5 米/秒开始，缩短前视距离，直到小车稳定不下来。再增大前视距离，直到小车碰到台子。找出一个在 1 米/秒时可行的距离。如果延迟增加到 0.5 秒，你的选择会怎样？（速度为 1 米/秒时，你应该会得到 0.8 到 1.7 米，延迟变长后则是 1.4 到 2.1 米。）
:::

## 练习 {#exercises}

:::: exercise 一段通往目标的圆弧 {#ex-4-1} ★
目标在前方 1 米、左方 1 米处。求曲率，并描述这段圆弧。如果小车中点的速度为 0.5 米/秒，每个车轮的速度是多少？
::: solution
$\kappa=2\cdot1/(1+1)=1$（每米），所以半径为 1 米，圆弧是四分之一个圆。小车到达时面朝左方。两个车轮所走的圆，半径分别是 0.8 米和 1.2 米，所以左轮的速度是 0.4 米/秒，右轮是 0.6 米/秒。
```check
same(Rational(2*1,1+1),1); same((Rational(1,2)*Rational(8,10),Rational(1,2)*Rational(12,10)),(Rational(4,10),Rational(6,10)))
```
:::
::::

:::: exercise 更快的小车 {#ex-4-2} ★
小车要以 1 米/秒行驶，延迟仍为 0.3 秒，每秒仍有十条指令。前视距离的界限是多少，你会选多少？换一台新相机，延迟减半，会有什么变化？
::: solution
$D=1\cdot(0.3+0.05)=0.35$ 米。界限是 $1.92\cdot0.35\approx0.67$ 米，$D$ 的三倍是 1.05 米。延迟为 0.15 秒时，$D$ 是 0.20 米。界限降到 0.38 米，按经验法则取 0.6 米。延迟更短，就能转更急的弯，或者跑得更快。
```check
rounds(1.9213*0.35,'0.67'); rounds(3*0.35,'1.05'); rounds(1.9213*0.2,'0.38'); rounds(3*0.2,'0.60')
```
:::
::::

:::: exercise 限制转弯的那个车轮 {#ex-4-3} ★★
任何车轮的速度都不能超过 1 米/秒。在 $\kappa=1$（每米）的弯道上，小车中点最快能有多快？如果是中点不动的原地转向呢？
::: solution
外侧车轮的速度是 $v(1+\kappa w/2)=1.2v$，所以 $v\le1/1.2\approx0.83$ 米/秒。原地转向时，两轮方向相反，都在半径 0.2 米的圆上以最多 1 米/秒行驶。这样每秒最多转 $1/0.2=5$ 弧度，将近一圈。所以速度和曲率必须一起选定，否则有一个车轮会跟不上，小车就偏离了圆弧。
```check
rounds(1/1.2,'0.83'); same(1/Rational(2,10),5); rounds(5/(2*pi),'0.80')
```
:::
::::

:::: exercise 向右半米 {#ex-4-4} ★★
小车要停到现在位置右边 0.5 米处，方向不变。先沿圆弧向右转 45°，再沿圆弧向左转 45°，两段半径都是 $\rho$。求 $\rho$。小车前方需要多大空间？
::: solution
根据[模块 2](module_02_ZH.html#arc)，每段圆弧让小车横移 $\rho(1-\cos45°)$，前进 $\rho\sin45°$。把第一段旋转半圈，就得到第二段，所以它前进同样的距离，也向右移动同样的距离。由 $2\rho(1-\cos45°)=0.5$ 得 $\rho\approx0.854$ 米。小车前方需要 $2\rho\sin45°\approx1.21$ 米。只靠圆弧，看似简单的横移一步，就要占用一米多的通道。这辆小车也可以原地转 90°，行驶 0.5 米，再转回来。那样前方就不需要留出空间，只要有地方转身。
```check
rho_ = Rational(1,2)/(2*(1-cos(pi/4)))
rounds(rho_,'0.854'); rounds(2*rho_*sin(pi/4),'1.21')
```
:::
::::

:::: exercise 目标在身后 {#ex-4-5} ★★★
有人把小车转了个方向，目标正好在它身后 1 米处。公式给出的曲率是多少，小车会怎样走？如果目标在身后 1 米、左方 1 厘米处，又会怎样？改进这个方法。
::: solution
当 $a=-1$、$b=0$ 时，曲率为 0。小车会笔直向前，离目标越来越远。当 $b=0.01$ 时，曲率约为每米 0.02，对应半径 50 米的圆。这个圆确实通往目标，但要绕将近一整圈，即 314 米。公式对圆弧的计算是对的，作为计划却毫无用处。所以先看 $a$ 的正负号。如果目标不在前方，就原地转向，直到它在前方，然后才沿圆弧行驶。如果小车看得见身后，沿圆弧倒着开也是个好办法。
```check
k_ = 2*Rational(1,100)/(1+Rational(1,10000)); rounds(k_,'0.02'); rounds(1/k_,'50'); rounds(2*pi/k_,'314')
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么小车不能直接纠正横向偏移？
- [ ] 它的电机太弱。
- [x] 它的车轮沿着朝向滚动，不能横着走。
- [ ] 它不知道偏移了多少。
> 它必须先转向，行驶一段，再转回来。

? 速度加倍，延迟不变。前视距离应该怎样变化？
- [ ] 应该减半。
- [ ] 可以保持不变。
- [x] 也应该加倍。
> 小车依据旧信息多走了一倍的路，界限也按比例增大。

? 速度为 0.5 米/秒，延迟从 0.3 秒增加到 0.5 秒，每秒仍有十条指令。前视距离的界限变成多少？
- [ ] 仍是 0.34 米，因为速度没有变
- [x] 约 0.53 米
- [ ] 约 0.19 米
> 现在 $D=0.5\cdot0.55=0.275$ 米，它的 1.92 倍约为 0.53 米。

? 小车在直道上行驶平稳，过弯时却离弯道内侧的台子太近。可能是什么原因？
- [x] 它看得太远，提早转弯了。
- [ ] 相对于延迟，它的前视距离太短。
- [ ] 曲率公式只适用于直线。
> 前视距离长，就会抄近路；前视距离短，就会摇摆。
```
