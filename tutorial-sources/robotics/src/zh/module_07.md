---
title: 项目：浇三盆花，并说明凭什么相信它
part: 3
minutes: 95
needs: "前面各模块、[独立事件](../probability-statistics/module_01_ZH.html)"
lead: 两个版本的小车在一个普通的夜晚给三盆花浇水，都做得很好。找出能把它们区分开的夜晚，再弄清一张没有失败的结果表究竟值多少。
goals:
  - 根据小车能看到多远，推导出限速
  - 设计测试用的夜晚，让每个夜晚各暴露一种缺陷
  - 说明若干次成功的运行能证明多少，还有什么没有证明
---

## 先读任务要求 {#brief}

社团想让小车夜里独自工作。通道旁有三盆花，在 3、7 和 11 米处，都在小车行驶路线左边半米。到了每盆花旁边，小车就停下，伸出手臂，浇水 5 秒。早晨它会报告哪几盆没有浇到。需求如下。

| 编号 | 需求 |
| --- | --- |
| W1 | 只有喷嘴离花盆中心不超过 5 厘米时，才能出水。 |
| W2 | 遇到挡在路上的东西，小车至少在它前方 20 厘米处停下。 |
| W3 | 如果路上没有障碍，相机也正常，三盆花都要在 60 秒内浇到水。 |

W3 并不多余。一辆从不离开水龙头的小车，也能满足另外两条。

通道旁每隔一米挂着一张标签，每盆花上也有一张。看到标签，相机就能得到小车的完整位姿，和[模块 1](module_01_ZH.html#ex-1-5) 中一样，误差约为 2 厘米和 1°。然后小车把自己的信念朝标签显示的位姿移动 70%。这是模块 5 中那些滤波器的简单替身。在两张标签之间，它靠数车轮的圈数，而它的右轮偏大百分之零点五。

小车有两个版本。

| | 急躁版 | 谨慎版 | 参见 |
| --- | --- | --- | --- |
| 最高速度 | 1.0 米/秒 | 0.8 米/秒 | [下一节](#stop) |
| 浇水之前 | 相信自己的信念 | 再看一次花盆上的标签 | [模块 5](module_05_ZH.html#cycle) |
| 3 米内没有看到标签 | 继续行驶 | 停下来等人帮忙 | [模块 5](module_05_ZH.html#kidnapped) |

## 及时停下 {#stop}

前方的传感器能看到 1.2 米远，每秒看十次。刹车要 0.3 秒之后才起作用，而水壶可能刚好在上一次查看之后才进入视野。所以，小车最多有 0.4 秒仍以全速行驶。然后它每秒减速 0.5 米/秒。从速度 $v$ 开始，这又要走 $v^2/(2\cdot0.5)$ 米。合起来，小车需要

$$
0.4\,v+v^2 .
$$

W2 留给它 $1.2-0.2=1$ 米。

::: example 它可以开多快？
速度为 1 米/秒时，小车需要 1.4 米，会撞上它看到的东西。速度为 0.5 米/秒时，需要 0.45 米。限速是 $v^2+0.4v=1$ 的解，即 $v=\bigl(-0.4+\sqrt{0.16+4}\bigr)/2\approx0.82$ 米/秒。速度为 0.8 米/秒时，小车需要 0.96 米，没有超出它的一米。
```check
far_ = lambda v_: Rational(4,10)*v_+v_**2
same([far_(1),far_(Rational(1,2)),far_(Rational(8,10))],[Rational(14,10),Rational(45,100),Rational(96,100)])
rounds((-0.4+sqrt(0.16+4))/2,'0.82')
```
:::

这是论证，不是测试。只要其中的数值正确，它就适用于水壶的任何位置。反应时间就是一个小型[实时系统](../embedded-systems/module_04_ZH.html#bound)的响应时间，而这样的刹车效果在湿地面上也必须做得到。

::: widget name=stop-in-time
速度为多少时，小车恰好停在水壶前 20 厘米处？把刹车效果减半，就像在湿地面上那样。再看看反应更慢会怎样。两者中哪一个让速度损失更多？
:::

## 重放四个夜晚 {#replay}

测试用的夜晚，一个是普通的，另外三个各有一个意外。

| 夜晚 | 发生了什么 |
| --- | --- |
| 普通 | 什么也没发生 |
| 地面湿滑 | 从 6.4 米到 7 米，右轮打滑，只走出应有距离的 90% |
| 水壶挡路 | 5.5 米处放着一把水壶 |
| 相机失灵 | 过了 2 米，相机就什么也看不到 |

运行脚本之前，先预测结果表。哪个版本在哪个夜晚违反哪条需求？

::: compute 两辆小车，四个夜晚
```python
import random
from math import cos, sin, dist, inf, sqrt

def compose(a, b):                              # from Module 1
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading), heading + turn)

def inverse(pose):                              # from Module 1
    x, y, heading = pose
    return (-x*cos(heading) - y*sin(heading),
            x*sin(heading) - y*cos(heading), -heading)

def arc(left, right):                           # from Module 2
    distance, turn = (left + right)/2, (right - left)/0.4
    if abs(turn) < 1e-12:
        return distance, 0, 0
    radius = distance/turn
    return radius*sin(turn), radius*(1 - cos(turn)), turn

def replay(cart, night, seed=1):
    """One round along y = 0. Return the misses, the pots left dry, the room and the time."""
    rng = random.Random(seed)
    truth = belief = (0, 0, 0)
    speed = time = blind = 0                    # blind: metres since the last tag
    pots, misses, dry, seen, closest = [3, 7, 11], [], [], [False]*3, inf

    def tag(looks):                             # move the belief towards what a tag shows
        shown = [sum(rng.gauss(t, 0.02) for _ in range(looks))/looks for t in truth]
        return tuple(b + 0.7*(s - b) for b, s in zip(belief, shown))

    while pots:
        camera = truth[0] < night.get("camera fails at", inf)
        room = night.get("can at", inf) - truth[0]
        closest = min(closest, room)
        seen.append(room <= 1.2)                # the front sensor sees 1.2 m far
        stop = seen.pop(0) or cart["watch"] and blind > 3
        to_go = pots[0] - belief[0]
        if stop and speed == 0:                 # wait for help
            break
        if to_go < 0.01 and not stop:           # beside a pot
            if camera and cart["looks"]:
                belief = tag(cart["looks"])
            if camera or not cart["sure"]:
                pot = (pots[0], 0.5, 0)
                aim = compose(inverse(belief), pot)
                misses.append(dist(compose(truth, aim)[:2], pot[:2]))
                time += 5
            else:
                dry.append(pots[0])
            pots.pop(0)
            speed = 0
            continue
        wanted = 0 if stop else min(cart["speed"], sqrt(max(to_go, 0)))
        speed = max(speed - 0.05, min(speed + 0.05, wanted))      # 0.5 m/s in a second
        _, aside, _ = compose(inverse(belief), (belief[0] + 1, 0, 0))
        bend = 2*aside/(1 + belief[1]**2)       # Module 4, look-ahead 1 m
        left, right = speed*0.1*(1 - 0.2*bend), speed*0.1*(1 + 0.2*bend)
        wet = night.get("wet from", inf) < truth[0] < 7
        marks = int(truth[0] + 0.5)             # a tag hangs at every half metre
        truth = compose(truth, arc(left, right*(0.9 if wet else 1.005)))
        belief = compose(belief, arc(left, right))
        blind, time = blind + speed*0.1, time + 0.1
        if int(truth[0] + 0.5) > marks and camera:
            belief, blind = tag(1), 0
    return misses, dry + pots, closest, time

NIGHTS = {"ordinary": {}, "wet floor": {"wet from": 6.4},
          "can in the way": {"can at": 5.5}, "dead camera": {"camera fails at": 2}}

def broken(night, result):
    misses, dry, room, time = result
    nothing_wrong = night in ("ordinary", "wet floor")
    kept = {"W1": all(miss <= 0.05 for miss in misses), "W2": room >= 0.2,
            "W3": not nothing_wrong or not dry and time <= 60}
    return " ".join(name for name in kept if not kept[name]) or "ok"

HASTY = {"speed": 1.0, "looks": 0, "watch": False, "sure": False}
CAREFUL = {"speed": 0.8, "looks": 1, "watch": True, "sure": False}

for night, facts in NIGHTS.items():
    for name, cart in (("hasty", HASTY), ("careful", CAREFUL)):
        result = replay(cart, facts)
        off = " ".join(f"{100*miss:5.1f}" for miss in result[0])
        dry = f"  dry: {result[1]}" if result[1] else ""
        print(f"{night:15}{name:8}{broken(night, result):3}{off} cm{dry}")
```
```output
ordinary       hasty   ok   3.2   0.9   0.6 cm
ordinary       careful ok   0.4   1.9   2.1 cm
wet floor      hasty   W1   3.2   5.9   1.0 cm
wet floor      careful ok   0.4   3.3   2.1 cm
can in the way hasty   W2   3.2 cm  dry: [7, 11]
can in the way careful ok   0.4 cm  dry: [7, 11]
dead camera    hasty   W1   3.0  21.8  60.5 cm
dead camera    careful ok   3.0 cm  dry: [7, 11]
```
数字是喷嘴离各个花盆中心的距离。两辆小车的随机误差是一样的。

在普通的夜晚，两辆都没问题。湿滑的地面恰好在一盆花之前让急躁版转了方向。第三个夜晚，它没能及时停下。第四个夜晚，它把最后一份水浇在离花盆半米多的地方，早晨却报告三盆都浇过了。

现在，每次把一个弱点还给谨慎版。

```python
changes = {"speed limit": {"speed": 1.0}, "second look": {"looks": 0},
           "watchdog": {"watch": False}}
for name, change in changes.items():
    verdicts = [broken(night, replay(CAREFUL | change, facts)) for night, facts in NIGHTS.items()]
    print(f"without {name:12}", *(f"{verdict:4}" for verdict in verdicts))
```
```output
without speed limit  ok   ok   W2   ok
without second look  ok   W1   ok   ok
without watchdog     ok   ok   ok   W1
```
每一列是一个夜晚，次序与上表相同。三个意外各查出一个弱点，不多也不少。普通的夜晚一个也查不出来。

谨慎版通过了全部四个夜晚。你会让它独自留在温室里吗？换用其他随机误差，把每个夜晚重复一千次。第三个版本也加入进来。它对花盆上的标签看四次，取平均值；如果相机在那里什么也看不到，它就不浇这盆花，并如实报告。

```python
SURE = CAREFUL | {"looks": 4, "sure": True}
print("rounds that break a requirement, of 1000")
for name, cart in (("careful", CAREFUL), ("sure", SURE)):
    bad = {night: [seed for seed in range(1, 1001) if broken(night, replay(cart, facts, seed)) != "ok"]
           for night, facts in NIGHTS.items()}
    print(f"{name:8}", *(f"{len(seeds):5}" for seeds in bad.values()))
    if bad["ordinary"]:
        print("         first bad ordinary night:", bad["ordinary"][0])
```
```output
rounds that break a requirement, of 1000
careful     23    37     8   192
         first bad ordinary night: 15
sure         0     0     0     0
```
:::

## 多少个夜晚才算承诺？ {#runs}

谨慎版顺利通过了前十四个普通夜晚，第十五个失败了。一千个夜晚中，有 23 个失败。相机失灵时，差不多每五次就有一次失败：它浇水时依据的信念，自上一张标签之后就再没有得到过证实。那张没有失败的表是真的，只是证明不了多少。

究竟有多少，可以算出来。假设每一轮失败的概率都是 $p$，而且各轮互相独立。那么连续 $n$ 轮没有失败的概率是 $(1-p)^n$。如果 $p$ 大到让它低于 5%，我们就不大可能看到这些没有失败的轮次。所以，仍说得通的最大的 $p$ 是

$$
p=1-0.05^{1/n}\approx\frac3n .
$$

这就是**三法则**。1983 年的一篇文章以[“什么都没出错，就万事大吉了吗？”](https://doi.org/10.1001/jama.1983.03330370053031)为题，向医生讲解了它。[可靠性与维修性模块 6](../reliability-engineering/module_06_ZH.html#zero) 针对运行小时数推导了它。

| 没有失败的轮数 | 仍说得通的失败率 |
| --- | --- |
| 14 | 19.3% |
| 30 | 9.5% |
| 100 | 3.0% |
| 300 | 1.0% |

```check
top_ = lambda n_: 100*(1-0.05**(1/n_))
for n_, text_ in ((14,'19.3'),(30,'9.5'),(100,'3.0'),(300,'1.0')): rounds(top_(n_),text_)
rounds(-log(0.05),'3.0')
```

要支持“失败率最多 1%”的说法，社团大约需要 300 轮，而且一次失败也没有。一夜一轮，就要十个月。对自动驾驶汽车，同样的计算会[得出数亿英里](https://doi.org/10.1016/j.tra.2016.09.010)。没有人能为每个新版本都做这么多测试。所以，好的证据要结合三种依据。

- **论证**，能覆盖所有情形，例如停车距离。
- **模拟**，成本低，能做成千上万次，但只知道人们放进去的东西。
- **实地试验**，次数很少，却能显示谁也没有想到的事。

::: widget name=runs-claim
要支持“最多 5%”的说法，需要多少轮没有失败？只要失败一次，结论会怎样？还要再做多少轮才能弥补？
:::

## 重放显示不了什么 {#limits}

第三个版本的一千轮零失败，来自我们自己写的程序。它的地面只在我们弄湿的地方才湿。它的标签都挂在地图所说的位置。它的误差全都呈钟形分布，而且互相独立。如果有人把一张标签挪了 20 厘米，那么每次看它都会错得一模一样，看多少次也没有用。

挡在路上的也可能是一个人。那时，一个通常管用的传感器，加上一个通常会停的程序，就不够好了。与人共用地面的机器，需要专门为此制造的防撞条和传感器，还要认真分析可能出什么问题。[系统安全与安全保障](../system-safety/index_ZH.html)是合适的起点。

## 提交你的推荐意见 {#deliver}

给社团写一份不超过两页的报告。其中应包括

1. **结果表**，列出三个版本在四个夜晚的结果，每条被违反的需求用一句话说明，
2. **限速**，以及它所依据的数值和你打算怎样测量它们，
3. **哪些已经证明，哪些是估计，哪些是假设**，分成三份清单，
4. **实地试验计划**，写明做多少轮，以及它能支持怎样的说法。

明确写出你推荐哪个版本，以及在哪些条件下，楼里仍然应该有人。

## 练习 {#exercises}

:::: exercise 磨损的刹车 {#ex-7-1} ★
一年之后，小车每秒只能减速 0.3 米/秒。它可以开多快？更快的反应能弥补刹车的不足吗？
::: solution
现在需要 $0.4v+v^2/0.6\le1$，得到 $v\approx0.66$ 米/秒。即使完全不需要反应时间，也只能达到 $\sqrt{0.6}\approx0.77$ 米/秒，仍低于原来的 0.82 米/秒。在这样的速度下，大部分距离都用在刹车上。
```check
v_ = (-0.24+sqrt(0.24**2+2.4))/2
rounds(v_,'0.66'); rounds(0.4*v_+v_**2/0.6,'1.00'); rounds(sqrt(0.6),'0.77')
```
:::
::::

:::: exercise 想多慢就多慢？ {#ex-7-2} ★★
小车开得越慢，就越容易满足 W2。慢到什么程度，它就会违反 W3？三段路的每一段都从静止开始，到静止结束。
::: solution
以恒定速度行驶，11 米需要 $11/v$ 秒。每一段路上，加速和减速还会让小车多用 $v/0.5=2v$ 秒。浇水需要 15 秒。由 $11/v+6v+15\le60$ 得 $v\ge0.25$ 米/秒。所以速度必须在 0.25 与 0.82 米/秒之间。速度为 0.2 米/秒时，脚本需要大约 70 秒。
```check
low_ = (45-sqrt(45**2-4*6*11))/12
rounds(low_,'0.25'); rounds(11/low_+6*low_+15,'60'); rounds(11/0.2+6*0.2+15,'71')
```
:::
::::

:::: exercise 试验中失败了一次 {#ex-7-3} ★★
社团计划做 300 轮，希望能说失败率最多为 1%。第 120 轮，小车失败了一次，其余 299 轮都没有失败。社团可以怎样说？失败之后，可以重新开始计数吗？
::: solution
失败一次时，仍说得通的最大失败率，是使 300 轮中最多失败一次的概率等于 5% 的那个 $p$，即 $(1-p)^{300}+300\,p\,(1-p)^{299}=0.05$。它约为 1.6%。从第 121 轮重新计数，等于因为证据不受欢迎就把它扔掉。如果找到了原因并加以修复，那就是一个新版本，它的计数从零开始。旧的轮次说明的则是旧版本的情况。
```check
fits_ = lambda p_: (1-p_)**300+300*p_*(1-p_)**299
holds(fits_(0.0157)>0.05 and fits_(0.0158)<0.05)
```
:::
::::

:::: exercise 看四次能做到什么 {#ex-7-4} ★★
为什么四次查看的平均值对第三个版本有帮助？查看之后，原来的误差还剩多少？假如相机装歪了 1°，求平均还有用吗？
::: solution
随机误差会部分抵消。四次独立查看的平均值，典型误差减半，为 1 厘米和约 0.6°。原来的误差还剩 30%，在湿滑的地面上，就是 6 厘米中的约 2 厘米。装歪的相机每次都错得一样，所以平均值里也有同样的误差。对付随机误差要多看几次，对付有规律的误差则要标定，就像[模块 2](module_02_ZH.html#square) 中对车轮所做的那样。
```check
same(Rational(2,1)/sqrt(4),1); rounds(0.02/2*180/pi,'0.6'); rounds(0.3*5.9,'1.8')
```
:::
::::

:::: exercise 骗过第三个版本的夜晚 {#ex-7-5} ★★★
有人把 7 米处那盆花的标签沿通道挪了 20 厘米。第三个版本在那里会怎样做？会违反哪条需求，小车会察觉吗？设计一项能发现它的检查，并说明这项检查可能在什么地方出错。
::: solution
四次查看结果一致，把信念拉过去 20 厘米的 70%。喷嘴最后偏离花盆约 14 厘米，所以违反了 W1，报告却说一切正常。小车可以做个比较。半米之前，另一张标签还与它的信念相符，而在半米之内，车轮不可能偏出 20 厘米。所以，如果一张标签在另一张标签之后不久就与信念相差 10 厘米以上，就让小车停下。这是[模块 5](module_05_ZH.html#kidnapped) 中平均权重的简化形式。在非常滑的地面上，这项检查可能误报；它也说不出两张标签中哪一张错了。界限要根据测得的误差来定，最后由人来决定。
```check
same(Rational(7,10)*20,14)
```
:::
::::

## 自测 {#quiz}

```quiz
? 两个版本都通过了普通的夜晚。这说明什么？
- [ ] 它们一样好。
- [x] 普通的夜晚区分不了它们。
- [ ] 需求定得太宽松。
> 只有发生不寻常的事情时，那三处差别才有影响。

? 小车的速度变为两倍。停车距离中属于刹车的那部分会怎样？
- [ ] 变为两倍。
- [x] 变为四倍。
- [ ] 保持不变。
> 刹车距离随速度的平方增长。

? 一辆小车完成了 30 轮，没有失败。哪种说法是恰当的？
- [ ] 它永远不会失败。
- [ ] 100 轮中它最多失败 1 轮。
- [x] 这个结果与将近 10% 的失败率仍然说得通。
> 三法则给出 3/30。

? 第三个版本通过了全部 4,000 轮模拟。还有什么没有确定？
- [ ] 没有了，因为对三法则来说，4,000 已经足够。
- [x] 真实的地面、标签和传感器是否与程序中的一样。
- [ ] 脚本在另一台计算机上能否运行。
> 重复一个模拟，并不能检验它的假设。
```
