---
title: 从这里看，花盆在哪里？
part: 1
minutes: 50
needs: "[两点间的距离](../precalculus/module_04_ZH.html#distance)、[正弦与余弦](../precalculus/module_05_ZH.html#unit)、Python 函数"
lead: 小车上的相机看到一盆花，在前方两米、偏左半米处。如果直接把这两个数加到小车的位置上，你就找错了地方：花盆离那里将近三米。
goals:
  - 说明一个位置或朝向属于哪个坐标系
  - 让一个位置沿着一串坐标系传递，正向和反向都会
  - 对朝向求差和求平均，不因相差一整圈而出错
---

## 位置离不开坐标系 {#frames}

温室社团想在夜里给花盆浇水，于是造了一辆小车。花盆摆在台子上，也就是一张张放植物的长桌。小车左右各有一个驱动轮，另有一个能自由转向的小脚轮，让车身保持水平。相机负责找花盆，手臂把喷嘴举到花盆上方。

小车停在地图上的 (3, 1)。它的程序根据一张照片算出，有一盆花在小车前方 2 米、偏左 0.5 米处。这盆花在地图上的什么位置？先写下你的答案，再往下读。

直接相加得到 (5, 1.5)。如果“前方”就是东方，这没有错。可是这辆小车朝北。

**坐标系**由一个原点和两条互相垂直的轴组成。只有知道两个数属于哪个坐标系，它们才能说明一样东西在哪里。本课程从两个坐标系讲起。

| 坐标系 | 原点 | 第一个数 | 第二个数 |
| --- | --- | --- | --- |
| 地图 | 西南角的水龙头 | 向东多少米，$x$ | 向北多少米，$y$ |
| 小车 | 两个驱动轮的正中间 | 向前多少米，$a$ | 向左多少米，$b$ |

地图坐标系固定不动，小车坐标系则随小车一起移动。把它们联系起来需要三个数。两个是小车的位置 $(x,y)$。第三个是它的**朝向** $\theta$，也就是从正东到“正前方”的角度，逆时针为正。三个数合在一起，就是小车的**位姿**。我们这辆小车的位姿是 (3, 1, 90°)。ROS 是一套广泛使用的机器人软件，它[采用同样的方向约定](https://github.com/ros-infrastructure/rep/blob/master/rep-0103.rst)。

## 先转，再移 {#compose}

在地图上，小车前方一米对应箭头 $(\cos\theta,\sin\theta)$，左方一米则是把它转过四分之一圈，即 $(-\sin\theta,\cos\theta)$，道理见[微积分预备知识模块 6](../precalculus/module_06_ZH.html#addition)。从小车出发，沿第一个箭头走 $a$，再沿第二个箭头走 $b$，就到了地图上的

$$
\bigl(x+a\cos\theta-b\sin\theta,\;\;y+a\sin\theta+b\cos\theta\bigr).
$$

::: example 花盆在地图上的位置
朝向为 90° 时，两个箭头是 $(0,1)$ 和 $(-1,0)$。沿第一个走两米，再沿第二个走半米，就到了 $(3-0.5,\;1+2)=(2.5,3)$。直接相加得到的 $(5,1.5)$ 离那里有 2.92 米。
```check
def put_(a_, b_):
    return (a_[0]+b_[0]*cos(a_[2])-b_[1]*sin(a_[2]), a_[1]+b_[0]*sin(a_[2])+b_[1]*cos(a_[2]), a_[2]+b_[2])
half_ = Rational(1,2)
same(put_((3,1,pi/2),(2,half_,0))[:2],(Rational(5,2),3))
rounds(sqrt((5-Rational(5,2))**2+(Rational(3,2)-3)**2),'2.92')
```
:::

相机并不在小车的原点上。它还要靠前 0.3 米，并且向右转了 30°，对着台子。所以相机有自己的坐标系，它在小车坐标系中的位姿是 (0.3, 0, −30°)。要把花盆从相机坐标系换到地图上，就把这条规则用两次。途中朝向依次相加。

取好名称，次序就不会乱。`map_cart` 读作“小车在地图坐标系中的位姿”。相邻的名称一致时，两个位姿才能串起来，例如 `map_cart` 和 `cart_camera`。外侧的两个名称说明得到的是什么，这里就是 `map_camera`。

现在相机又报告了另一盆花，在相机前方 1.5 米、偏左 0.4 米处。下面的脚本用三种方式放置这盆花。后两种各有一个错误。哪一种离正确的位置更远？花盆没有正面，它的第三个数是 0，只是因为 `compose` 需要三个数，所以不必理会为它打印出来的朝向。

::: compute 同一盆花，放置三次
```python
from math import cos, sin, radians, degrees

def compose(a, b):
    """Pose b is given in frame a. Return it in the frame that a is given in."""
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading),
            heading + turn)

def show(name, pose):
    x, y, heading = pose
    print(f"{name:19} ({x:5.2f}, {y:5.2f})  heading {degrees(heading):4.0f}")

map_cart = (3, 1, radians(90))
cart_camera = (0.3, 0, radians(-30))
camera_pot = (1.5, 0.4, 0)

map_camera = compose(map_cart, cart_camera)
show("camera on the map", map_camera)
show("pot on the map", compose(map_camera, camera_pot))
show("mounting forgotten", compose(map_cart, camera_pot))
show("order swapped", compose(compose(cart_camera, map_cart), camera_pot))
```
```output
camera on the map   ( 3.00,  1.30)  heading   60
pot on the map      ( 3.40,  2.80)  heading   60
mounting forgotten  ( 2.60,  2.50)  heading   90
order swapped       ( 3.80,  0.87)  heading   60
```
Python 的 `cos` 和 `sin` 要用弧度，所以脚本在输入和输出时都要换算角度。
:::

忘了相机的安装位置，花盆偏了 0.86 米；弄反次序，则偏了将近 2 米。输出里没有任何警告。三个位置都在温室里面。

```check
right_ = put_(put_((3,1,pi/2),(Rational(3,10),0,-pi/6)),(Rational(3,2),Rational(2,5),0))
forgot_ = put_((3,1,pi/2),(Rational(3,2),Rational(2,5),0))
swapped_ = put_(put_((Rational(3,10),0,-pi/6),(3,1,pi/2)),(Rational(3,2),Rational(2,5),0))
gap_ = lambda p_, q_: sqrt((p_[0]-q_[0])**2+(p_[1]-q_[1])**2)
rounds(gap_(right_,forgot_),'0.86')
rounds(gap_(right_,swapped_),'1.97')
```

先转再移，是一种[仿射映射](../linear-algebra/module_03_ZH.html#affine)，软件常把一个位姿存成一个矩阵。在三维空间里，朝向变成了旋转，不能再简单相加。一般规则见[矩阵李群模块 8](../lie-groups/module_08_ZH.html#group)。

::: widget name=two-frames
这里的小车停在 (3, 3)。让它转一整圈。朝向是多少时，直接相加能得到正确的位置？什么时候错得最厉害，差多远？再移动花盆，看看你的答案是否仍然成立。（你应该会得到 0° 和 180°，后一种情形下，误差是到花盆距离的两倍。）
:::

## 反过来问同一个问题 {#inverse}

水箱空了，小车得回到 (0, 0) 处的水龙头，也就是地图的原点。从小车上看，水龙头在哪里？

这时要在小车坐标系中给出地图。这个位姿是 `map_cart` 的**逆**。去的时候先转，再移。回来的时候，先撤销最后一步。先移回去，也就是减去小车的位置，原点就变成了箭头 $(-x,-y)$。再转回来，也就是用上面的规则把这个箭头转过 $-\theta$。由于 $\cos(-\theta)=\cos\theta$，$\sin(-\theta)=-\sin\theta$，所以得到

$$
\bigl(-x\cos\theta-y\sin\theta,\;\;x\sin\theta-y\cos\theta,\;\;-\theta\bigr).
$$

前两个数说明水龙头在哪里。第三个数说明从小车上看，地图转了多少。求逆还会让两个名称互换：`inverse(map_cart)` 就是 `cart_map`。

::: example 从小车上看水龙头
对位姿 (3, 1, 90°)，结果是 (−1, 3, −90°)。水龙头在小车后方一米、左方三米处。设想自己站在小车的位置上核对一下。你面朝北。水龙头在西边 3 米，也就是你的左边；又在南边 1 米，也就是你的身后。东方在你的右边，−90° 说的就是这件事。
```check
def back_(p_):
    return (-p_[0]*cos(p_[2])-p_[1]*sin(p_[2]), p_[0]*sin(p_[2])-p_[1]*cos(p_[2]), -p_[2])
same(back_((3,1,pi/2)),(-1,3,-pi/2))
same(put_((3,1,pi/2),back_((3,1,pi/2))),(0,0,0))
```
:::

逆位姿还能告诉手臂该伸向哪里。相机看到的数属于相机坐标系，小车一动，它们就过时了。花盆在地图上的位置却不会变。所以要把花盆记在地图上，需要时再换算到小车坐标系中。结果准不准，取决于小车自己的位姿准不准，看到花盆时的和换算时的都算在内。模块 2 会说明，开了很远之后，这个位姿还有多可靠。

::: compute 记在地图上，从小车上去够
```python
from math import cos, sin, radians

def compose(a, b):                            # as above
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading), heading + turn)

def inverse(pose):
    x, y, heading = pose
    return (-x*cos(heading) - y*sin(heading),
            x*sin(heading) - y*cos(heading), -heading)

map_cart = (3, 1, radians(90))
map_pot = compose(map_cart, (2, 0.5, 0))
print("pot on the map     %.2f %.2f" % map_pot[:2])
print("tap from the cart  %.2f %.2f" % inverse(map_cart)[:2])

map_cart = (2, 2.6, radians(0))               # the cart has driven on and faces east
print("pot from the cart  %.2f %.2f" % compose(inverse(map_cart), map_pot)[:2])
```
```output
pot on the map     2.50 3.00
tap from the cart  -1.00 3.00
pot from the cart  0.50 0.40
```
现在花盆在小车前方半米、左方 0.4 米处，模块 3 的手臂够得着。
:::

## 转一整圈等于没转 {#wrap}

小车朝向 350°，应该转到 10°。相减得到 −340°，几乎要向右转一整圈。其实向左转 20° 就够了。朝向过了 360 又从头开始，就像[会回绕的时钟](../embedded-systems/module_03_ZH.html#wrap)，解决办法也一样。给 −340 加上 180，得到 −160，再取除以 360 的余数。在 Python 中，`-160 % 360` 等于 200。最后减去刚才加的 180，就是 20。结果总是落在 −180 到 180 之间。

求平均也有同样的麻烦。三次看墙上的同一个标志，得到 358°、2° 和 6°。它们的平均值是 122°，可谁也没有看到过这个方向。应该对箭头求平均：把正弦和余弦分别加起来，再用 `atan2` 求出总和的方向。它会同时考虑两者的正负号，因为[一个坐标对应两个方向](../precalculus/module_05_ZH.html#angles)。

::: compute 对朝向求差和求平均
```python
from math import atan2, cos, sin, radians, degrees

def turn_to(target, heading):
    """The shortest turn in degrees, positive to the left."""
    return (target - heading + 180) % 360 - 180

def mean_heading(angles):
    north = sum(sin(radians(a)) for a in angles)
    east = sum(cos(radians(a)) for a in angles)
    return degrees(atan2(north, east))

print(10 - 350, turn_to(10, 350))
looks = [358, 2, 6]
print(sum(looks) / 3, round(mean_heading(looks), 1))
```
```output
-340 20
122.0 2.0
```
:::

两个相反的朝向没有平均值。它们的箭头互相抵消，`atan2` 却照样会返回某个数。如果箭头之和比箭头的个数短得多，说明几次观察互不一致，怎样求平均都无济于事。

## 练习 {#exercises}

:::: exercise 面朝西 {#ex-1-1} ★
小车停在 (2, 4)，朝西。一盆花在它前方 1 米、右方 1 米处。花盆在地图上的什么位置？先画草图求解，再用公式。
::: solution
朝西时，前方是 $(-1,0)$，左方是 $(0,-1)$，所以右方是北。花盆在 $(1,5)$。代入公式时取 $\theta=180°$、$a=1$、$b=-1$，得到 $(2-1,\;4+1)$。
```check
same(put_((2,4,pi),(1,-1,0))[:2],(1,5))
```
:::
::::

:::: exercise 去水龙头的路 {#ex-1-2} ★
小车停在 (4, 2)，朝向为 45°。水龙头在它前方还是后方多远，左边还是右边多远？验证距离与地图上的一致。
::: solution
由逆位姿，前方为 $-4\cos45°-2\sin45°=-6/\sqrt2\approx-4.24$，左方为 $4\sin45°-2\cos45°=2/\sqrt2\approx1.41$。水龙头在后方 4.24 米、左方 1.41 米处。两种算法得到的距离都是 $\sqrt{20}\approx4.47$ 米。转动和平移都不会改变距离。
```check
same(back_((4,2,pi/4))[:2],(-6/sqrt(2),2/sqrt(2)))
rounds(6/sqrt(2),'4.24'); rounds(2/sqrt(2),'1.41'); rounds(sqrt(20),'4.47')
same((6/sqrt(2))**2+(2/sqrt(2))**2,20)
```
:::
::::

:::: exercise 两度的疏忽 {#ex-1-3} ★★
相机的实际安装方向比程序以为的偏左 2°。它看到 3 米外的一盆花，位置会差多少？喷嘴最多只能偏 5 厘米。在多远的范围内还能用这台相机？
::: solution
花盆的真实位置和程序以为的位置离相机都是 3 米，两个方向相差 2°。把这个细长的三角形对半切开，每一半都有一个直角、一个 1° 的角和一条 3 米的长边。所以两个位置的距离是 $2\cdot3\cdot\sin1°\approx0.105$ 米。一般地，这个距离是 $2r\sin1°$，所以 $r=0.05/(2\sin1°)\approx1.43$ 米时达到 5 厘米。角度上的误差会随距离增大。下一课里，这一点还会很要紧。
```check
rounds(6*sin(pi/180),'0.105'); rounds(Rational(5,100)/(2*sin(pi/180)),'1.43')
```
:::
::::

:::: exercise 重复一次运动 {#ex-1-4} ★★
小车原来在 (1, 1)，朝东。现在它在 (3, 2)，朝北。在第一个位姿的坐标系中描述这次运动。如果再做一次同样的运动，小车会到哪里？
::: solution
把第一个位姿的逆与第二个位姿串起来。第一个朝向是 0，所以得到 $(3-1,\;2-1,\;90°)=(2,1,90°)$。小车向前 2 米，向左 1 米，并向左转了四分之一圈。从 (3, 2, 90°) 出发，同样的运动到达 $(3-1,\;2+2,\;180°)=(2,4,180°)$。下一课就用这种方式描述车轮的每一次运动。
```check
move_ = put_(back_((1,1,0)),(3,2,pi/2))
same(move_,(2,1,pi/2)); same(put_((3,2,pi/2),move_),(2,4,pi))
```
:::
::::

:::: exercise 墙上的标签 {#ex-1-5} ★★★
一张印刷的标签挂在 (4, 3)，面朝西，所以它在地图上的位姿是 (4, 3, 180°)。在小车坐标系中，标签的位姿是 (2, 0.5, 180°)。把它们记作 `map_tag` 和 `cart_tag`。把小车在地图上的位姿写成一串相邻名称一致的位姿，并算出结果。
::: solution
要求的是 `map_cart`，已有的是 `map_tag`。它的旁边必须是 `tag_cart`，也就是 `cart_tag` 的逆。所以 `map_cart = compose(map_tag, inverse(cart_tag))`。(2, 0.5, 180°) 的逆是 (2, 0.5, −180°)。从标签的位姿出发，“向前”2 米是向西，“向左”0.5 米是向南，于是得到 (2, 2.5)，朝向为 0。所以小车停在 (2, 2.5)，朝东。这时标签果然在它前方 2 米、左方 0.5 米处。只要标签的位置已知，看它一次就能确定全部三个数。[AprilTag](https://doi.org/10.1109/ICRA.2011.5979561) 这样的系统让这类标签容易被找到，也容易互相区分。
```check
same(back_((2,half_,pi)),(2,half_,-pi))
same(put_((4,3,pi),back_((2,half_,pi))),(2,Rational(5,2),0))
same(put_((2,Rational(5,2),0),(2,half_,pi)),(4,3,pi))
```
:::
::::

## 自测 {#quiz}

```quiz
? 小车停在 (5, 2)，朝西。一盆花在它左方 1 米处。花盆在地图上的什么位置？
- [ ] (4, 2)
- [x] (5, 1)
- [ ] (5, 3)
> 朝西时，左方是南。

? 你有 `map_cart` 和 `cart_camera`。哪个调用给出相机在地图上的位姿？
- [x] `compose(map_cart, cart_camera)`
- [ ] `compose(cart_camera, map_cart)`
- [ ] `compose(inverse(map_cart), cart_camera)`
> 相邻的名称必须一致，外侧的名称说明得到的是什么。

? 相机的实际朝向比程序以为的偏左 1°。哪些花盆的位置错得最多？
- [ ] 最近的
- [x] 最远的
- [ ] 都错同样的距离
> 同样的角度，越远对应的距离越长。

? 两次看同一个标志，得到 355° 和 15°。程序应报告怎样的平均值？
- [ ] 185°
- [ ] 170°
- [x] 5°
> 两个箭头跨过正东，相差 20°，正中间就是 5°。
```
