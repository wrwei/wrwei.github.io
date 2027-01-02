---
title: 这是两张台子中的哪一张？
part: 3
minutes: 80
needs: "[一份报告的贝叶斯公式](../probabilistic-reasoning/module_01_ZH.html#update)、模块 2 中的里程计"
lead: 小车在通道里醒来，看到一张带编号的标签。有两张台子都贴着这个编号。看一次分不出是哪一张，往前开四米就分得出了。
goals:
  - 预测小车可能在哪里，再用传感器校正这个预测
  - 用几百个猜测来跟踪完整的位姿
  - 发现很有把握的估计其实是错的，并重新找回位置
---

## 同时相信几个地方 {#belief}

电池没电了，有人换了一块。小车知道通道的地图，却完全不知道自己在哪里。它的相机看到一张标签。社团曾把同一页打印了两次，所以这个编号既挂在 3 米处，也挂在 7 米处。

先不要选。把 10 米长的通道分成 20 个格子，每格半米，给每一格一个概率。起初每格都是 5%。它们合在一起，就是小车的**信念**。

相机并不完美。在有标签的格子里，10 次中有 9 次会报告看到标签。在没有标签的格子里，10 次中也有 1 次会报告看到标签，也许是把一包种子错看成了标签。得到报告之后，把每一格乘以在那里得到这份报告的概率，再除以总和。这就是[贝叶斯公式](../probabilistic-reasoning/module_01_ZH.html#update)，同时用在 20 个地方。如果报告“没有标签”，两个因子就互换：有标签的格子乘以 0.1，其余的乘以 0.9。

::: example 看一次
有两格乘以 0.9，十八格乘以 0.1。5% 处处相同，可以约去。有标签的两格各变为 $0.9/(2\cdot0.9+18\cdot0.1)=25\%$，其余每格变为 2.8%。一半的信念落在贴着这种标签的两格上，而且在两者之间平分。
```check
same(Rational(9,10)/(2*Rational(9,10)+18*Rational(1,10)),Rational(1,4))
rounds(100*Rational(1,10)/Rational(36,10),'2.8')
```
:::

再好的相机，也不可能让两者中的任何一个超过 50%，因为标签完全相同。要区分它们，得靠别的东西。

## 先预测，再校正 {#cycle}

小车向东行驶 1 米，再看一次。行驶时，信念应该怎样变化？每一格把自己的概率传给前方 1 米处的那一格。车轮可能稍有打滑，所以让 80% 到达那里，左右相邻的两格各得 10%。这一步是**预测**，它让信念变得分散。下一次查看是**校正**，又让信念变得集中。

小车看五次，每次相隔一米。它先看到标签，然后三次什么也没看到，最后又看到标签。最后它在哪里？另一个地方又怎么样了？

::: compute 看五次，走四米
```python
CELLS = 20                                      # half a metre each
TAGS = {6, 14}                                  # at 3.0 m and 7.0 m

def normalise(belief):
    total = sum(belief)
    return [p/total for p in belief]

def predict(belief, cells):
    moved = [0]*CELLS
    for i, p in enumerate(belief):
        for step, chance in ((cells - 1, 0.1), (cells, 0.8), (cells + 1, 0.1)):
            if i + step < CELLS:                # it would have noticed the wall
                moved[i + step] += p*chance
    return normalise(moved)

def correct(belief, tag_seen):
    report = [0.9 if i in TAGS else 0.1 for i in range(CELLS)]
    return normalise([p*(r if tag_seen else 1 - r) for p, r in zip(belief, report)])

belief = [1/CELLS]*CELLS
for look, tag_seen in enumerate([True, False, False, False, True]):
    if look:
        belief = predict(belief, 2)
    belief = correct(belief, tag_seen)
    best = sorted(range(CELLS), key=lambda i: -belief[i])[:3]
    places = "   ".join(f"{i/2:3.1f} m {belief[i]:4.0%}" for i in best)
    print(f"look {look + 1}, {'tag' if tag_seen else 'no tag':6}  {places}")
```
```output
look 1, tag     3.0 m  25%   7.0 m  25%   0.0 m   3%
look 2, no tag  4.0 m  23%   8.0 m  23%   3.5 m   6%
look 3, no tag  5.0 m  22%   9.0 m  22%   5.5 m   8%
look 4, no tag  6.0 m  30%   6.5 m  14%   5.5 m  13%
look 5, tag     7.0 m  80%   7.5 m   5%   6.5 m   5%
```
:::

前三次查看时，两个地方并肩前进。然后前面的那个撞上了墙。如果小车是从 7 米处出发的，现在应该在 11 米处，可是通道到 10 米就结束了。真撞上墙，小车会察觉，所以脚本舍弃了那个地方。剩下的是 7 米处，概率为 80%。标签始终没能区分两张台子，区分它们的是各次查看之间的运动。

预测与校正的循环叫做**贝叶斯滤波器**。[概率推理模块 6](../probabilistic-reasoning/module_06_ZH.html#recursion) 把它用在只有两种状态的闸门上，[卡尔曼滤波器](../control/module_10_ZH.html#bayes)则是信念呈钟形时的版本。钟形只有一个峰，所以无法同时记住两张台子。

::: widget name=aisle-belief
逐步查看，留意两个峰。再让两张标签的编号不同。这时错误的报告会显示其中任意一个编号，各占 5%。第一次查看之后，小车有多大把握？换回相同的编号，走到最后一步，比较完全不打滑与打滑最多的情形。（你应该会发现，第一次查看之后是 49% 而不是 25%，最后则是 92.5% 与 70.8%。）
:::

## 五百个猜测 {#particles}

在温室的地面上，位姿有三个数。10 米 × 6 米的区域，按 10 厘米和 5° 划分，就有 $100\cdot60\cdot72=432{,}000$ 个格子，而且几乎每个格子的概率都接近零。

```check
same(100*60*72,432000)
```

所以，只保留值得考虑的地方。取 500 个完整的位姿，每个都是一个猜测，称为**粒子**。它们经历同样的循环。

1. **预测。** 按车轮报告的运动移动每个猜测，并给每个猜测各加一点随机的车轮误差。
2. **加权。** 看每个猜测与传感器的测量结果吻合得多好。每个测得的距离都给这个猜测一个 0 到 1 之间的因子。完全吻合得 1，相差 5 厘米得 0.61，相差 10 厘米得 0.14，相差 15 厘米只有 0.01。把各个因子相乘，积就是权重。这等于假设[各个误差彼此无关](../probabilistic-reasoning/module_02_ZH.html#factor)。
3. **抽取。** 按权重的比例，从旧的猜测中抽出 500 个新的。如果三个猜测的权重是 0.6、0.3 和 0.1，那么抽十次，大约会得到第一个的六份、第二个的三份和第三个的一份。好的猜测会被抽中好几次，差的就消失了。

这些因子来自钟形曲线 $e^{-m^2/(2\cdot0.05^2)}$，其中相差的距离是 $m$ 米，因为下面脚本中传感器的典型误差为 5 厘米。

```check
for m_, f_ in ((0.05,'0.61'),(0.10,'0.14'),(0.15,'0.01')): rounds(exp(-m_**2/(2*0.05**2)),f_)
```

这就是[**粒子滤波器**](https://doi.org/10.1049/ip-f-2.1993.0015)，它在 [1999 年被用到机器人上](https://doi.org/10.1109/ROBOT.1999.772544)，名为蒙特卡洛定位。Nav2 [使用它的一个版本](https://github.com/ros-navigation/navigation2/tree/main/nav2_amcl)，在地图上找出机器人的位置。

再走一次模块 2 的正方形，逆时针行驶，并从起点开始计量 $x$ 和 $y$。这回轮距没有误差，右轮偏大 1%，所以只靠车轮，走完一圈会偏一米多。现在每个角的外侧各立着一根柱子。小车还多了一个传感器，每走一步就测一次它到每根柱子的距离，而且小车知道哪根是哪根。走到每条边的末端时，它会偏多少？

::: compute 再走一次正方形，这回有四根柱子
```python
import random
from math import cos, sin, pi, dist, exp

def compose(a, b):                              # from Module 1
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading), heading + turn)

def arc(left, right):                           # from Module 2
    distance, turn = (left + right)/2, (right - left)/0.4
    if abs(turn) < 1e-12:
        return distance, 0, 0
    radius = distance/turn
    return radius*sin(turn), radius*(1 - cos(turn)), turn

POSTS = [(-1, -1), (5, -1), (5, 5), (-1, 5)]
ERROR = 0.05                                    # metres, for each measured distance
LAP = ([(0.5, 0.5)]*8 + [(-pi/20, pi/20)]*2)*4  # the 4 m square, as wheel distances

def drive(laps, carried_at=None, rescue=0):
    truth = wheels_only = (0, 0, 0)
    guesses = [truth]*500
    for step, (left, right) in enumerate(LAP*laps, 1):
        truth = compose(truth, arc(left, 1.01*right))
        wheels_only = compose(wheels_only, arc(left, right))
        if step == carried_at:
            truth = (truth[0], truth[1] - 2, truth[2])
        # Predict. Every guess moves with random wheel errors of its own.
        guesses = [compose(g, arc(random.gauss(left, 0.02*abs(left)),
                                  random.gauss(right, 0.02*abs(right)))) for g in guesses]
        # Weigh. How well does each guess explain the four distances?
        seen = [random.gauss(dist(truth[:2], post), ERROR) for post in POSTS]
        fits = [-sum((dist(g[:2], post) - d)**2 for post, d in zip(POSTS, seen))
                /(2*ERROR**2) for g in guesses]
        best = max(fits)
        weights = [exp(fit - best) for fit in fits]     # the best guess gets the weight 1
        average = exp(best)*sum(weights)/len(weights)   # the mean of the weights before that
        # Draw 500 new guesses. Heavy ones come up often, light ones hardly ever.
        guesses = random.choices(guesses, weights, k=len(guesses))
        middle = [sum(g[i] for g in guesses)/len(guesses) for i in (0, 1)]
        # Hand one row of results to the loop that called drive, then go on from here.
        yield step, dist(truth[:2], wheels_only[:2]), dist(truth[:2], middle), average
        if average < 1e-6:                      # nothing fits, so try new places
            for i in range(rescue):
                guesses[i] = (random.uniform(-1, 5), random.uniform(-1, 5), random.uniform(-pi, pi))

random.seed(1)
print("       wheels only   with guesses")
for step, wheels, guessed, _ in drive(1):
    if step % 10 == 0:
        print(f"side {step//10} {wheels:9.2f} m {guessed:11.2f} m")
```
```output
       wheels only   with guesses
side 1      0.20 m        0.02 m
side 2      0.64 m        0.02 m
side 3      1.02 m        0.02 m
side 4      1.16 m        0.01 m
```
只靠车轮，走完一圈后偏了 1.16 米。每步测四个距离，误差始终只有几厘米，尽管没有人告诉程序有一个车轮偏大。（脚本让每个猜测都与最好的那个相比。否则，一旦没有哪个猜测吻合，计算机就会把所有权重都舍入为零。）

现在，到了第 20 步，小车在第三个角附近，有人把它抬起来，放到偏南 2 米的地方。车轮毫无察觉。这些猜测还能重新找到它吗？

```python
for rescue in (0, 250):
    random.seed(1)
    print(f"{rescue} new guesses after an alarm")
    for step, _, error, average in drive(2, carried_at=20, rescue=rescue):
        if step in (19, 20, 21, 22, 30, 80):
            print(f"  step {step}  error {error:.2f} m  average weight {average:.0e}")
```
```output
0 new guesses after an alarm
  step 19  error 0.01 m  average weight 1e-01
  step 20  error 1.98 m  average weight 0e+00
  step 21  error 1.94 m  average weight 0e+00
  step 22  error 1.87 m  average weight 0e+00
  step 30  error 0.93 m  average weight 3e-163
  step 80  error 1.07 m  average weight 2e-168
250 new guesses after an alarm
  step 19  error 0.01 m  average weight 1e-01
  step 20  error 1.98 m  average weight 0e+00
  step 21  error 0.09 m  average weight 2e-05
  step 22  error 0.64 m  average weight 1e-71
  step 30  error 0.01 m  average weight 1e-01
  step 80  error 0.02 m  average weight 2e-01
```
:::

## 很有把握，却是错的 {#kidnapped}

第一次运行时，整整一圈之后小车仍然迷失。500 个猜测都紧紧挤在原来的位置周围，没有一个靠近新的位置。从它们当中抽取，只能把它们重复一遍。它们始终靠得很近，离中心从不超过 7 厘米，所以程序看上去很有把握。实际上却偏了将近两米。后来误差时大时小，因为小车和这些猜测走的是两个不同的正方形。

平均权重泄露了真相。在 20 次普通运行中，它从未低于 $10^{-5}$。在小车被搬走后的那一步，它小得被计算机舍入为零。小车相信的一切，都解释不了它看到的东西。第二次运行就用它来报警。当平均权重低于 $10^{-6}$ 时，就把一半的猜测换成柱子之间的随机位姿。一步之后，误差只有 9 厘米。可是最吻合的那个猜测朝向不对，再走一步，误差又回到 64 厘米。警报再次响起，又补进新的猜测。到第 30 步，已经有一个既在正确的位置，又有正确的朝向。

并不是每次都这么快。换用其他随机数运行 20 次，小车通常需要 14 步，最慢的一次用了 55 步。不补充新猜测时，20 次中有 19 次到最后仍然迷失。

```check
import random, math
wide_ = []
def filt_(seed_, laps_=2, carried_=None, rescue_=0, n_=500):
    random.seed(seed_); g_=random.gauss; posts_=[(-1,-1),(5,-1),(5,5),(-1,5)]
    def on_(p_, l_, r_):
        d_, t_ = (l_+r_)/2, (r_-l_)/0.4
        a_, b_ = (d_,0) if abs(t_)<1e-12 else (d_/t_*math.sin(t_), d_/t_*(1-math.cos(t_)))
        c_, s_ = math.cos(p_[2]), math.sin(p_[2])
        return p_[0]+a_*c_-b_*s_, p_[1]+a_*s_+b_*c_, p_[2]+t_
    true_, all_, out_ = (0,0,0), [(0,0,0)]*n_, []; wide_.clear()
    for k_, (l_, r_) in enumerate(([(0.5,0.5)]*8+[(-math.pi/20,math.pi/20)]*2)*4*laps_, 1):
        true_ = on_(true_, l_, 1.01*r_)
        if k_==carried_: true_ = (true_[0], true_[1]-2, true_[2])
        all_ = [on_(p_, g_(l_,0.02*abs(l_)), g_(r_,0.02*abs(r_))) for p_ in all_]
        z_ = [g_(math.dist(true_[:2],q_),0.05) for q_ in posts_]
        f_ = [-sum((math.dist(p_[:2],q_)-d_)**2 for q_, d_ in zip(posts_,z_))/0.005 for p_ in all_]
        w_ = [math.exp(v_-max(f_)) for v_ in f_]; m_ = math.exp(max(f_))*sum(w_)/n_
        all_ = random.choices(all_, w_, k=n_)
        mid_ = sum(p_[0] for p_ in all_)/n_, sum(p_[1] for p_ in all_)/n_
        out_.append((math.dist(true_[:2],mid_), m_))
        wide_.append(max(math.dist(p_[:2],mid_) for p_ in all_))
        if m_<1e-6:
            for i_ in range(rescue_): all_[i_] = (random.uniform(-1,5),random.uniform(-1,5),random.uniform(-math.pi,math.pi))
    return out_
holds(min(m_ for s_ in range(1,21) for _, m_ in filt_(s_)) > 1e-5)
same(sum(filt_(s_,2,20)[-1][0]>0.25 for s_ in range(1,21)), 19)
back_ = []
for s_ in range(1,21):
    e_ = [v_ for v_, _ in filt_(s_,2,20,250)]
    back_.append(next(k_-20 for k_ in range(20,81) if max(e_[k_-1:])<0.25))
same((sorted(back_)[9]+sorted(back_)[10])/2, 14); same(max(back_), 55)
filt_(1,2,20); holds(0.06<max(wide_[19:])<0.07)
```

机器人被人搬到别处，这种情形叫做**机器人绑架问题**。一种[经过充分检验的办法](https://doi.org/10.1016/S0004-3702(01)00069-8)是让一部分猜测来自传感器的读数，而不管机器人此前相信什么。共同的思路是：在机器人以为自己不会在的地方，也保留一些猜测。

在这段时间里，小车不应该浇水。所以，对每个估计都要问一个问题：它能解释传感器此刻的读数吗？

## 练习 {#exercises}

:::: exercise 更好的相机 {#ex-5-1} ★
新相机在有标签的地方，100 次中有 99 次报告看到标签；在没有标签的地方，100 次中有 1 次报告。第一次查看之后，小车有多大把握？相机再好，极限在哪里？
::: solution
两格各有 $0.99/(2\cdot0.99+18\cdot0.01)\approx45.8\%$。极限是 50%。两个看上去一样的地方平分信念，只有两者之间真正不同的东西才能把它们分开。
```check
rounds(100*Rational(99,100)/(2*Rational(99,100)+18*Rational(1,100)),'45.8')
```
:::
::::

:::: exercise 一次开很远 {#ex-5-2} ★★
小车看到一张标签，然后在既不打滑也不查看的情况下恰好行驶 4 米，又看到一张标签。求它现在在 7 米处的概率。使用本课的相机。
::: solution
第一次查看之后，3 米和 7 米处的格子各有 25%，其余每格 1/36。行驶八格之后，只有从 4 米到 9.5 米的十二格可能有小车。7 米处那格有 1/4，其余十一格各有 1/36。第二次查看把前者乘以 0.9，把后者乘以 0.1。所以概率为 $\frac{0.9/4}{0.9/4+1.1/36}=\frac{81}{92}\approx88\%$。它比脚本中的高，因为这里车轮不打滑。
```check
p_ = Rational(9,10)/4/(Rational(9,10)/4+Rational(11,10)/36)
same(p_,Rational(81,92)); rounds(100*p_,'88')
```
:::
::::

:::: exercise 两处的平均值 {#ex-5-3} ★★
一半猜测在 3 米处，另一半在 7 米处。脚本会报告怎样的估计？换作是你，会报告什么？
::: solution
平均值是 5 米，那里连一个猜测也没有。应该报告最大的一组及其所占比例，或者说明有两组。这样，规划程序就能选一条可以把它们区分开的路，手臂则保持收起。只有当信念只有一个峰时，平均值才是好的概括。
```check
same((3+7)/Integer(2),5)
```
:::
::::

:::: exercise 两根柱子在同一侧 {#ex-5-4} ★★
只剩下 (−1, −1) 和 (5, −1) 处的柱子。小车在 (2, 1)。找出另一个到两根柱子距离相同的地方。怎样才能告诉程序哪一个是对的？
::: solution
两个距离都是 $\sqrt{3^2+2^2}\approx3.61$ 米。以两根柱子的连线为轴的镜像点，距离也一样，就是点 (2, −3)。粒子可能会分成两组。不在同一直线上的第三根柱子能把它们分开；如果镜像点处是一堵墙，地图也能做到。转个弯也行：小车向左转时，它的镜像必须向右转，而车轮报告的只有其中一种。[两个传感器和一个声源](../multivariable-analysis/module_08_ZH.html#model)也会遇到同样的镜像。
```check
same((sqrt(9+4),sqrt(9+4)),(sqrt((2+1)**2+(-3+1)**2),sqrt((2-5)**2+(-3+1)**2)))
rounds(sqrt(13),'3.61')
```
:::
::::

:::: exercise 需要多少个猜测？ {#ex-5-5} ★★★
分别用 20 个和 500 个猜测走两圈，各用十个不同的随机种子，记下每次运行的最大误差。再在第 20 步把小车抬走，报警后更换一半猜测，试 20 个随机种子。解释为什么在第一种情形中 20 个猜测几乎够用，在第二种情形中却不够。
::: solution
把 500 换成一个参数。不受干扰时，20 个猜测的最大误差在 6 到 11 厘米之间，500 个猜测的在 5 到 8 厘米之间。所有猜测都聚在小车周围的一小团里，几个就足以覆盖它。报警之后，它们要覆盖整个地面。地面面积为 36 平方米，而一个猜测只有落在约 15 厘米以内才有用。那是一个 0.07 平方米的圆，所以大约每 500 个随机位置中只有一个足够近，朝向还必须合适。用 20 个猜测时，20 次运行中有 14 次到最后仍然迷失；用 500 个时，一次也没有。
```check
rounds(pi*0.15**2,'0.07'); rounds(36/(pi*0.15**2),'509')
worst_ = {n_: [max(e_ for e_, _ in filt_(s_,n_=n_)) for s_ in range(1,11)] for n_ in (20,500)}
holds(0.06<min(worst_[20])<max(worst_[20])<0.11 and 0.05<min(worst_[500])<max(worst_[500])<0.08)
same([sum(filt_(s_,2,20,n_//2,n_)[-1][0]>0.25 for s_ in range(1,21)) for n_ in (20,500)],[14,0])
```
:::
::::

## 自测 {#quiz}

```quiz
? 只行驶而不查看，信念会怎样？
- [ ] 保持不变。
- [x] 随之移动，并且变得分散。
- [ ] 变得更集中。
> 每行驶一米，车轮都会带来新的不确定性。只有测量才能减少它。

? 两张台子的标签相同。靠什么区分它们？
- [ ] 一台出错更少的相机
- [ ] 在原地再看一次
- [x] 两次查看之间的运动，加上地图
> 在同一个地方看同样的东西，对两者毫无区别。从别处看就不同了。

? 500 个猜测彼此相距都在 5 厘米以内。这说明什么？
- [ ] 估计的误差大约在 5 厘米以内。
- [x] 这些猜测意见一致。对不对，要看它们与测量结果吻合得多好。
- [ ] 需要更多猜测。
> 一团猜测可以很集中，却在错误的地方。要留意平均权重。

? 滤波器为什么要给每个猜测各加一份随机的车轮误差？
- [x] 让其中一些猜测跟得上真实的运动，因为程序并不确切知道它
- [ ] 为了算得更快
- [ ] 为了修正偏大的车轮
> 不这样做，同一个猜测的所有副本会一直待在一起，谁也跟不上车轮的误差。
```
