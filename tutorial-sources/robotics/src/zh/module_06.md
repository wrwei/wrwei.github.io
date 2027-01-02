---
title: 小车过得去吗？
part: 3
minutes: 75
needs: "[A* 与它的估计](../ai-search/module_03_ZH.html#estimate)、模块 4 中的转向限制"
lead: 规划程序得意地找到一条六米长的路线，从两张台子之间的缺口穿过。缺口宽 50 厘米，小车掉头却需要 60 厘米。
goals:
  - 把“物体在障碍物之间移动”变成“一个点在改过的地图上移动”
  - 说明网格会漏掉什么，并据此选择格子的大小
  - 发现地图有误时重新规划
---

## 缩小小车，扩大台子 {#grow}

温室西端的地面长 8 米，宽 6 米。一排台子横在中间，从 $x=3.5$ 到 $x=4.5$，留下三个缺口。

| 缺口 | 从 $y$ | 到 $y$ | 宽度 |
| --- | --- | --- | --- |
| 1 | 1.0 米 | 1.5 米 | 0.5 米 |
| 2 | 2.6 米 | 3.3 米 | 0.7 米 |
| 3 | 4.5 米 | 5.5 米 | 1.0 米 |

小车停在 (1, 1.25)，要去 (7, 1.25)。缺口 1 就在正前方。先把小车当作半径为 0.3 米的圆盘。这是它收起手臂后原地掉头所需要的空间。它真正的轮廓[稍后](#shape)再说。

每走一步都去问圆盘有没有碰到台子，很不方便。改为问它的圆心。圆心离每张台子和每面墙都不少于 0.3 米，圆盘就放得下。所以，把小车缩成一个点，把每张台子都向外扩大 0.3 米。扩大后的台子留出的空地，这个点都可以去。

点的每一个位置，都代表小车的一个位置。所有这些位置的集合叫做**位形空间**，[Lozano-Pérez](https://doi.org/10.1109/TC.1983.1676196) 让这个想法成了路径规划的通用语言。圆盘从各个方向看都一样，所以这里两个数就够了。

::: example 圆盘面对的三个缺口
台子扩大后，会从缺口的两侧各占去 0.3 米。缺口 1 就什么也没剩下。缺口 2 给圆心留下 $0.7-0.6=0.1$ 米，从 $y=2.9$ 到 $y=3.0$。缺口 3 留下 0.4 米。
```check
same([Rational(7,10)-Rational(6,10),1-Rational(6,10)],[Rational(1,10),Rational(4,10)])
same([Rational(26,10)+Rational(3,10),Rational(33,10)-Rational(3,10)],[Rational(29,10),3])
holds(0.5-0.6<0)
```
:::

## 在台子扩大后的地图上搜索 {#grid}

现在问题变成了寻找最短路径。把地面划分成正方形格子，[A*](../ai-search/module_03_ZH.html#estimate) 就能找出从格子到格子的最短路径。格子的中心不在台子里面，又保持了足够的距离，这个格子就是空闲的。从每个空闲的格子，小车可以走到周围的八个格子。到目标的直线距离用作估计。

脚本中，`waiting` 存放接下来可以去的格子，`heappop` 取出“已走长度加估计”最小的那一个。已走长度记在 `cost` 里，处理完的格子记在 `done` 里，`before` 记住每个格子是从哪个格子走来的。

脚本规划三次。第一次把小车当作一个点，第二次当作圆盘，第三次仍是圆盘，但格子的边长减半。每次规划会走哪个缺口？格子的大小有没有影响？

::: compute 同一辆小车，三种规划
```python
from heapq import heappop, heappush
from math import dist, hypot

GAPS = [(1.0, 1.5), (2.6, 3.3), (4.5, 5.5)]     # in a row of benches from x = 3.5 to 4.5
GOAL = (7, 1.25)

def room(x, y, gaps):
    """The distance from a point to the nearest bench or wall."""
    # Benches fill what the gaps leave: 0 to 1.0, 1.5 to 2.6, 3.3 to 4.5 and 5.5 to 6.
    ends = [0] + [end for gap in gaps for end in gap] + [6]
    beside = max(3.5 - x, 0, x - 4.5)
    return min([x, 8 - x, y, 6 - y] + [hypot(beside, max(low - y, 0, y - high))
                                       for low, high in zip(ends[::2], ends[1::2])])

def plan(start, radius, cell, gaps=GAPS):
    """A* from cell to neighbouring cell. Return the length, the centres and the cells visited."""
    def centre(c):
        return (c[0] + 0.5)*cell, (c[1] + 0.5)*cell
    first, last = [(int(x/cell), int(y/cell)) for x, y in (start, GOAL)]
    cost, before, waiting, done = {first: 0}, {}, [(0, first)], set()
    while waiting:
        here = heappop(waiting)[1]
        if here in done:
            continue
        done.add(here)
        if here == last:
            way = [here]
            while way[-1] != first:
                way.append(before[way[-1]])
            return cost[last], [centre(c) for c in reversed(way)], len(done)
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                new = here[0] + i, here[1] + j
                length = cost[here] + cell*hypot(i, j)
                if length < cost.get(new, 99) and room(*centre(new), gaps) >= max(radius, 0.001):
                    cost[new], before[new] = length, here
                    heappush(waiting, (length + dist(centre(new), centre(last)), new))
    return None, [], len(done)

def gap_used(way):
    return next(n for n, (low, high) in enumerate(GAPS, 1)
                for x, y in way if 3.5 < x < 4.5 and low < y < high)

print("radius   cells      length   gap   visited")
for radius, cell in ((0, 0.25), (0.3, 0.25), (0.3, 0.125)):
    length, way, visited = plan((1, 1.25), radius, cell)
    print(f"{radius:4} m {cell*100:6} cm {length:7.2f} m {gap_used(way):5} {visited:9}")
```
```output
radius   cells      length   gap   visited
   0 m   25.0 cm    6.00 m     1        25
 0.3 m   25.0 cm   10.22 m     3       276
 0.3 m   12.5 cm    7.35 m     2       566
```
最后一列是搜索从队列中取出的格子数。

傍晚，有人把一辆手推车留在了缺口 3。地图对此一无所知。小车沿着第二条规划路线行驶，在离缺口中央 1.2 米时发现了手推车。它在自己的地图上封闭这个缺口，再从当前位置重新规划。

```python
length, way, _ = plan((1, 1.25), 0.3, 0.25)
seen = next(i for i, p in enumerate(way) if dist(p, (4, 5)) <= 1.2)
driven = sum(dist(a, b) for a, b in zip(way[:seen], way[1:seen + 1]))
print(f"driven {driven:.2f} m, now at {way[seen]}")
for cell in (0.25, 0.125):
    rest, _, _ = plan(way[seen], 0.3, cell, GAPS[:2])
    answer = f"{rest:.2f} m more, {driven + rest:.2f} m in all" if rest else "no path"
    print(f"{cell*100:4} cm cells: {answer}")
```
```output
driven 3.83 m, now at (3.125, 4.375)
25.0 cm cells: no path
12.5 cm cells: 5.90 m more, 9.73 m in all
```
:::

## 网格看不见的东西 {#resolution}

点径直穿过了缺口 1，圆盘却放不进去。圆盘绕了四米多的路，从缺口 3 通过。用更小的格子，它找到了缺口 2，省下将近 3 米。缺口 2 从一开始就够宽，为什么第一个网格没有发现它？

圆心在那里有 10 厘米的空间，从 2.9 到 3.0。粗网格各行的中心在 2.875 和 3.125，都不在这个范围内。格子边长减半之后，有一行在 2.9375。要保证能看见这样一条空闲带，格子的边长就不能超过台子扩大之后缺口剩下的宽度。这样必有一行中心落在里面。

小格子是有代价的。边长减半，格子的数量就变成四倍。所以规划程序可以先试粗网格，如果找不到路线，或者路线看上去太长，再换细网格。它报告“没有路线”时，意思是**在这个网格上**没有路线。那天傍晚，粗网格放弃了，而缺口 2 其实是通的。

网格也会往另一个方向出错。它检查的是格子的中心，而小车还要在两个中心之间行驶。粗网格上，沿对角线相邻的两个中心相距 35 厘米。两者离台角可能都恰好是 0.3 米，它们正中间的那个点却更近。

::: example 两个合格的格子之间，蹭了一下
对角线一步的一半是 0.177 米。台角、一个格子中心和正中间的点构成直角三角形，所以这个点离台角 $\sqrt{0.3^2-0.177^2}\approx0.242$ 米。小车蹭进台子将近 6 厘米，而它经过的每个格子都是空闲的。改为把台子向外扩大 $\sqrt{0.3^2+0.177^2}\approx0.348$ 米，两个空闲格子之间的任何一点，离台子都不会小于 0.3 米。
```check
half_ = Rational(1,4)*sqrt(2)/2
rounds(half_,'0.177'); rounds(sqrt(Rational(9,100)-half_**2),'0.242'); rounds(100*(Rational(3,10)-sqrt(Rational(9,100)-half_**2)),'5.8')
rounds(sqrt(Rational(9,100)+half_**2),'0.348')
```
:::

::: widget name=grown-benches
从半径为零开始，逐步增大。格子边长为 25 厘米时，每个缺口各在半径多大时封闭？边长为 12.5 厘米时呢？找出一个半径，使粗网格看不到路线，细网格却能看到。（缺口 1、2 和 3 在粗网格上分别于 0.15、0.30 和 0.40 米封闭，在细网格上分别于 0.20、0.35 和 0.45 米封闭。所以最后一问的答案是 0.40 米。）
:::

## 小车不是圆盘 {#shape}

从上方看，真正的小车是长 0.38 米、宽 0.46 米的矩形。每个角离中心都是 0.298 米，所以无论小车朝向哪边，半径 0.3 米的圆盘都能盖住它。这样的圆盘是安全的。可是它也排除了缺口 1，而小车其实能笔直地开过去，两侧各剩 2 厘米。

它需要多少空间，取决于它的朝向。假设它与缺口方向成 $\alpha$ 角。那么在横跨缺口的方向上，0.46 米的车宽占去 $0.46\cos\alpha$，0.38 米的车长再占去 $0.38\sin\alpha$。合起来就是

$$
0.38\sin\alpha+0.46\cos\alpha .
$$

6° 时是 0.497 米，7° 时是 0.503 米。所以在缺口 1 中，小车向两侧最多只能偏大约 6.5°。朝向于是也属于位形，位形就有了三个数。若以 5° 为一档，地图就变成 72 张叠在一起的地图。不能横移的小车，还必须在进入之前就对准，因为在缺口里已经没有空间再纠正了。

```check
rounds(sqrt(Rational(19,100)**2+Rational(23,100)**2),'0.298')
wide_ = lambda a_: 0.38*sin(a_*pi/180)+0.46*cos(a_*pi/180)
rounds(wide_(6),'0.497'); rounds(wide_(7),'0.503'); holds(wide_(6.45)<0.5); holds(wide_(6.5)>0.5)
same(360/Integer(5),72)
```

只为一个缺口，这样做的工作量很大。能用圆盘规划时，就用圆盘。把狭窄的缺口当作特殊情形，单独设计接近的方式，单独检查。

## 地图错了的时候 {#replan}

没有人把手推车的事告诉地图。小车行驶了 3.83 米才发现它，然后折回缺口 2，一共走了 9.73 米。如果一开始就知道，7.35 米就够了。规划是对地图下的结论。地图是否仍然正确，一路上都得由传感器来回答。

由此得出程序的三条规则。

- 把传感器看到的东西标在地图上，再从当前位姿重新规划。
- 找不到路线时，就停下来，并说明情况。不要继续执行旧的规划。
- 过一段时间就忘掉旧的标记。手推车明天就不在了，缺口不该永远封闭。

上面这些路线离障碍物的距离，都只是刚好达到允许的下限。里程计偏了 5 厘米，小车就可能蹭到台子。下一课会把所有这些误差加在一起，再问我们能承诺什么。

## 练习 {#exercises}

:::: exercise 哪些缺口是通的？ {#ex-6-1} ★
先不考虑网格。半径为 0.2、0.35 和 0.45 米的圆盘，各能通过三个缺口中的哪些？其中哪个答案你觉得靠不住？
::: solution
圆盘需要半径的两倍。半径 0.2 米时需要 0.4 米，三个都能通过。0.35 米时恰好需要 0.7 米，能通过缺口 3，也能毫无余量地通过缺口 2。0.45 米时只有缺口 3 是通的。分毫不差的通过在实际中毫无用处，因为无论小车还是台子，都不会精确到毫米地待在地图所说的位置上。
```check
same([[g_ for g_, w_ in ((1,Rational(5,10)),(2,Rational(7,10)),(3,1)) if 2*r_<=w_] for r_ in (Rational(2,10),Rational(35,100),Rational(45,100))],[[1,2,3],[2,3],[3]])
```
:::
::::

:::: exercise 格子要多小 {#ex-6-2} ★★
一辆较小的小车，半径为 0.2 米。多大的格子一定能让它找到穿过缺口 1 的路？在脚本中试试 12.5 厘米和 10 厘米的格子。用 10 厘米时，地面上的格子数是用 25 厘米时的几倍？
::: solution
圆心有 $0.5-0.4=0.1$ 米的空间，从 1.2 到 1.3。边长不超过 10 厘米的格子，一定有一行落在那里。边长为 12.5 厘米时，各行在 1.1875 和 1.3125，正好错过，所以脚本走缺口 2，需要 7.24 米。边长为 10 厘米时，它找到 6 米的直路。这时地面上的格子数是原来的 $(25/10)^2=6.25$ 倍。
```check
same(Rational(25,10)**2,Rational(25,4))
holds(not any(1.2<=(k_+0.5)*0.125<=1.3 for k_ in range(48))); holds(any(1.2<=(k_+0.5)*0.1<=1.3 for k_ in range(60)))
import heapq, math
def plan_(r_, c_, gaps_=((1.0,1.5),(2.6,3.3),(4.5,5.5)), start_=(1,1.25)):
    ends_ = [0]+[e_ for g_ in gaps_ for e_ in g_]+[6]
    at_ = lambda n_: ((n_[0]+0.5)*c_,(n_[1]+0.5)*c_)
    def free_(n_):
        x_, y_ = at_(n_)
        return min([x_,8-x_,y_,6-y_]+[math.hypot(max(3.5-x_,0,x_-4.5),max(a_-y_,0,y_-b_)) for a_, b_ in zip(ends_[::2],ends_[1::2])])>=r_
    s_, t_ = (int(start_[0]/c_),int(start_[1]/c_)), (int(7/c_),int(1.25/c_))
    best_, q_ = {s_:0}, [(0,s_)]                 # Dijkstra, as an independent check of A*
    while q_:
        d_, n_ = heapq.heappop(q_)
        if n_==t_: return d_
        if d_>best_[n_]: continue
        for i_ in (-1,0,1):
            for j_ in (-1,0,1):
                m_ = (n_[0]+i_,n_[1]+j_); e_ = d_+c_*math.hypot(i_,j_)
                if e_<best_.get(m_,99)-1e-12 and free_(m_): best_[m_]=e_; heapq.heappush(q_,(e_,m_))
rounds(plan_(0.2,0.125),'7.24'); rounds(plan_(0.2,0.1),'6.00')
rounds(plan_(0,0.25),'6.00'); rounds(plan_(0.3,0.25),'10.22'); rounds(plan_(0.3,0.125),'7.35')
two_ = ((1.0,1.5),(2.6,3.3))
holds(plan_(0.3,0.25,two_,(3.125,4.375)) is None); rounds(plan_(0.3,0.125,two_,(3.125,4.375)),'5.90')
```
:::
::::

:::: exercise 为误差留出空间 {#ex-6-3} ★★
小车以真正的轮廓通过缺口时，朝向误差最多 5°，横向误差向两侧各最多 5 厘米。缺口必须有多宽？我们地图上的哪些缺口合格？
::: solution
偏 5° 时，小车占用 $0.38\sin5°+0.46\cos5°\approx0.491$ 米。两侧各加 5 厘米，就是 0.591 米。缺口 1 太窄。缺口 2 和缺口 3 合格，缺口 2 还剩 11 厘米余量。这些误差来自里程计和定位，所以小车能用哪些缺口，取决于模块 2 和模块 5。
```check
rounds(wide_(5),'0.491'); rounds(wide_(5)+0.1,'0.591'); rounds(100*(0.7-wide_(5)-0.1),'11')
```
:::
::::

:::: exercise 为什么加大余量就安全 {#ex-6-4} ★★★
两个相邻格子的中心 $A$ 和 $B$ 相距 $s$。两者离障碍物上的点 $P$ 都不少于 $R=\sqrt{r^2+s^2/4}$。证明从 $A$ 到 $B$ 的线段上，每一点离 $P$ 都不少于 $r$。
::: solution
设 $Q$ 是线段上离 $P$ 最近的点。如果 $Q$ 是某个端点，它的距离至少是 $R$，比 $r$ 大。否则 $PQ$ 与线段垂直。两个端点中有一个离 $Q$ 不超过 $s/2$，不妨把它叫做 $A$。由勾股定理，$|PQ|^2=|PA|^2-|QA|^2\ge R^2-s^2/4=r^2$。线段上其他各点离 $P$ 更远。取 $s=0.25\sqrt2$、$r=0.3$，就得到本课中的 0.348 米。
```check
step_ = 0.25*math.sqrt(2); R_ = math.sqrt(0.3**2+step_**2/4)
near_ = lambda x_, y_: math.hypot(x_-min(max(x_,0),step_), y_)          # A = (0, 0), B = (step_, 0)
spots_ = [(i_/200,j_/200) for i_ in range(-100,200) for j_ in range(101)]
least_ = min(near_(*p_) for p_ in spots_ if min(math.hypot(*p_),math.hypot(p_[0]-step_,p_[1]))>=R_)
holds(0.3<=least_<0.306); rounds(R_,'0.348'); holds(abs(math.hypot(step_/2,0.3)-R_)<1e-12)
```
:::
::::

:::: exercise 离边缘远一点 {#ex-6-5} ★★
修改规划程序：走进空间不足 0.5 米的格子时，代价是步长的两倍。用半径 0.3 米和 12.5 厘米的格子运行它。小车还会选缺口 2 吗？惩罚要多强，它才会改走缺口 3？
::: solution
当 `room(*centre(new), gaps) < 0.5` 时，把 `cell*hypot(i, j)` 乘以 2。惩罚只会提高代价，所以估计仍然不会超过真实代价，A* 依然正确。小车仍然选择缺口 2。脚本现在输出 9.10，这是代价。路线本身仍然长 7.35 米，其中 1.75 米是狭窄的，要加倍计算。经过缺口 3 的路要长 3.3 米，而且也有 1.5 米的狭窄格子，因为在 1 米宽的缺口中，即使正中间也不会有超过 0.5 米的空间。设倍数为 $f$，当 $1.75(f-1)>3.3+1.5(f-1)$ 时绕路才划算，所以倍数必须大于 14。在空旷的地面上，这种惩罚几乎没有代价，却能让小车离台子远一点。
```check
def soft_(f_):
    gaps_, c_ = ((1.0,1.5),(2.6,3.3),(4.5,5.5)), 0.125
    ends_ = [0]+[e_ for g_ in gaps_ for e_ in g_]+[6]
    at_ = lambda n_: ((n_[0]+0.5)*c_,(n_[1]+0.5)*c_)
    def room_(n_):
        x_, y_ = at_(n_)
        return min([x_,8-x_,y_,6-y_]+[math.hypot(max(3.5-x_,0,x_-4.5),max(a_-y_,0,y_-b_)) for a_, b_ in zip(ends_[::2],ends_[1::2])])
    s_, t_ = (8,10), (56,10)
    best_, back_, q_ = {s_:0}, {}, [(0,s_)]
    while q_:
        d_, n_ = heapq.heappop(q_)
        if n_==t_: break
        if d_>best_[n_]: continue
        for i_ in (-1,0,1):
            for j_ in (-1,0,1):
                m_ = (n_[0]+i_,n_[1]+j_); w_ = room_(m_)
                if w_>=0.3:
                    e_ = d_+c_*math.hypot(i_,j_)*(f_ if w_<0.5 else 1)
                    if e_<best_.get(m_,99)-1e-12: best_[m_]=e_; back_[m_]=n_; heapq.heappush(q_,(e_,m_))
    while n_!=s_:
        x_, y_ = at_(n_)
        if 3.5<x_<4.5: return y_, best_[t_]
        n_ = back_[n_]
holds(2.6<soft_(2)[0]<3.3); holds(2.6<soft_(14)[0]<3.3); holds(4.5<soft_(15)[0]<5.5)
rounds(soft_(2)[1],'9.10'); rounds(soft_(1)[1],'7.35'); rounds(soft_(2)[1]-soft_(1)[1],'1.75'); rounds(soft_(16)[1]-soft_(15)[1],'1.50'); rounds(soft_(15)[1]-14*1.5-soft_(1)[1],'3.3')
```
:::
::::

## 自测 {#quiz}

```quiz
? 小车是半径为 0.3 米的圆盘。它的圆心可以去哪里？
- [ ] 台子以外的任何地方
- [x] 离台子和墙都不少于 0.3 米的任何地方
- [ ] 只能走每个缺口的正中间
> 把台子向外扩大一个半径，圆盘就变成了一个点。

? 规划程序在 25 厘米的网格上报告“没有路线”。你能得出什么结论？
- [ ] 目标到不了。
- [ ] 小车太宽，哪个缺口都过不去。
- [x] 在这个网格上没有路线。更细的网格也许能找到。
> 比格子窄的空闲带，可能正好落在两行中心之间。

? 一条路线经过的格子全都是空闲的。途中小车还会碰到台子吗？
- [x] 会，在两个中心之间，除非事先把台子再扩大一点。
- [ ] 不会，因为每一步的两端都是安全的。
- [ ] 只有网格太细时才会。
> 对角线一步的中点，可能比两端都更靠近台角。

? 包住小车的圆盘需要 0.6 米。有个缺口宽 0.5 米。由此可知什么？
- [ ] 小车过不去。
- [x] 圆盘在这里过于谨慎。小车能否通过，取决于它的朝向。
- [ ] 无论朝向如何，小车都能通过。
> 圆盘是小车安全而简单的替身。它可能会排除实际存在的路线。
```
