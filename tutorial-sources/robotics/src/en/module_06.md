---
title: Will the cart fit?
part: 3
minutes: 75
needs: "[A* and its estimate](../ai-search/module_03_EN.html#estimate), the turning limit from Module 4"
lead: The planner proudly finds a six-metre route through a gap between two benches. The gap is 50 cm wide. To turn round, the cart needs 60.
goals:
  - Turn a moving body among obstacles into a moving point on a changed map
  - Say what a grid can miss, and choose its cells accordingly
  - Plan again when the map turns out to be wrong
---

## Shrink the cart, grow the benches {#grow}

At the west end of the greenhouse the floor is 8 m long and 6 m wide. A row of benches runs across it, from $x=3.5$ to $x=4.5$, and leaves three gaps.

| Gap | From $y$ | To $y$ | Width |
| --- | --- | --- | --- |
| 1 | 1.0 m | 1.5 m | 0.5 m |
| 2 | 2.6 m | 3.3 m | 0.7 m |
| 3 | 4.5 m | 5.5 m | 1.0 m |

The cart stands at (1, 1.25) and has to go to (7, 1.25). Gap 1 lies straight ahead. To begin with, treat the cart as a disc with a radius of 0.3 m. That is the room it needs to turn round on the spot with its arm folded. Its real outline comes [later](#shape).

It is awkward to ask at every step whether a disc touches a bench. Ask about its centre instead. The disc fits if the centre is at least 0.3 m away from every bench and wall. So shrink the cart to a point and grow every bench by 0.3 m. The point may go wherever the grown benches leave room.

Each position of the point means one position of the cart. The set of all of them is the **configuration space**, an idea that [Lozano-Pérez](https://doi.org/10.1109/TC.1983.1676196) made the standard language of planning. A disc looks the same from all sides, so two numbers are enough here.

::: example Three gaps for a disc
Growing takes 0.3 m from each side of a gap. Nothing is left of gap 1. Gap 2 keeps $0.7-0.6=0.1$ m for the centre, from $y=2.9$ to $y=3.0$. Gap 3 keeps 0.4 m.
```check
same([Rational(7,10)-Rational(6,10),1-Rational(6,10)],[Rational(1,10),Rational(4,10)])
same([Rational(26,10)+Rational(3,10),Rational(33,10)-Rational(3,10)],[Rational(29,10),3])
holds(0.5-0.6<0)
```
:::

## Search the grown map {#grid}

Now it is a search for a shortest path. Divide the floor into square cells, and [A*](../ai-search/module_03_EN.html#estimate) can find the shortest path from cell to cell. A cell is free if its centre lies outside the benches and keeps the distance. From each free cell the cart may go to the eight around it. The straight distance to the goal serves as the estimate.

In the script `waiting` holds the cells that may come next, and `heappop` takes the one with the smallest sum of length so far and estimate. The length so far is in `cost`, the finished cells are in `done`, and `before` remembers from which cell each one was reached.

The script plans three times. First it treats the cart as a point, then as a disc, and then once more with cells of half the size. Which gap will each plan take? Does the size of the cells matter?

::: compute Three plans for one cart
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
The last column counts the cells that the search took from its queue.

In the evening somebody leaves a wheelbarrow in gap 3. The map does not know about it. The cart follows its second plan and notices the wheelbarrow when it is 1.2 m away from the middle of the gap. It closes the gap on its map and plans again from where it stands.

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

## What the grid cannot see {#resolution}

The point went straight through gap 1, where the disc does not fit. The disc took a detour of more than 4 m through gap 3. With smaller cells it found gap 2 and saved almost 3 m. Gap 2 was wide enough from the start. Why did the first grid miss it?

The centre has 10 cm of room there, from 2.9 to 3.0. The rows of the coarse grid have their centres at 2.875 and 3.125. Neither lies inside. With cells of half the size there is a row at 2.9375. To be certain of seeing such a strip, make the cells no wider than what is left of the gap after growing. Then a row of centres must fall into it.

Small cells have a price. Halve the side of a cell, and you get four times as many cells. So a planner may try a coarse grid first, and a finer one if that fails or if the way looks too long. And when it reports “no path”, it means no path **on this grid**. In the evening the coarse grid gave up although gap 2 was open.

A grid can also err the other way. It checks the centres of the cells, and the cart drives between them too. Two diagonal neighbours on the coarse grid are 35 cm apart. Both may be exactly 0.3 m from the corner of a bench while the point halfway between them is nearer.

::: example A scrape between two good cells
Half the diagonal step is 0.177 m. The corner, one cell centre and the point halfway form a right-angled triangle, so that point is $\sqrt{0.3^2-0.177^2}\approx0.242$ m from the corner. The cart scrapes the bench by almost 6 cm, and every cell on its way was free. Grow the benches by $\sqrt{0.3^2+0.177^2}\approx0.348$ m instead, and no point between two free cells can come closer than 0.3 m.
```check
half_ = Rational(1,4)*sqrt(2)/2
rounds(half_,'0.177'); rounds(sqrt(Rational(9,100)-half_**2),'0.242'); rounds(100*(Rational(3,10)-sqrt(Rational(9,100)-half_**2)),'5.8')
rounds(sqrt(Rational(9,100)+half_**2),'0.348')
```
:::

::: widget name=grown-benches
Start with a radius of zero and raise it. At which radius does each gap close with cells of 25 cm, and at which with cells of 12.5 cm? Find a radius for which the coarse grid sees no path and the fine one does. (Gaps 1, 2 and 3 close at 0.15, 0.30 and 0.40 m on the coarse grid and at 0.20, 0.35 and 0.45 m on the fine one. So 0.40 m answers the last question.)
:::

## A cart is not a disc {#shape}

Seen from above, the real cart is a rectangle 0.38 m long and 0.46 m wide. Each corner is 0.298 m from the middle, so the disc of 0.3 m covers the cart whichever way it points. That makes the disc safe. But it also rules out gap 1, and the cart could drive straight through that with 2 cm to spare on either side.

How much room it needs depends on its heading. Suppose it stands at an angle $\alpha$ to the direction of the gap. Then its width of 0.46 m takes up $0.46\cos\alpha$ across the gap, and its length of 0.38 m takes up another $0.38\sin\alpha$. Together that is

$$
0.38\sin\alpha+0.46\cos\alpha .
$$

At 6° that makes 0.497 m and at 7° it makes 0.503 m. In gap 1 the cart may therefore point at most about 6.5° to either side. So the heading belongs to the configuration, which now has three numbers. With steps of 5° the map becomes 72 maps on top of each other. And a cart that cannot step sideways has to be lined up before it enters, because in the gap there is no room left to correct.

```check
rounds(sqrt(Rational(19,100)**2+Rational(23,100)**2),'0.298')
wide_ = lambda a_: 0.38*sin(a_*pi/180)+0.46*cos(a_*pi/180)
rounds(wide_(6),'0.497'); rounds(wide_(7),'0.503'); holds(wide_(6.45)<0.5); holds(wide_(6.5)>0.5)
same(360/Integer(5),72)
```

That is a lot of work for one gap. Plan with the disc where you can. Treat a narrow gap as a special case, with its own approach and its own check.

## When the map is wrong {#replan}

Nobody had told the map about the wheelbarrow. The cart drove 3.83 m before it noticed, turned back to gap 2 and covered 9.73 m in all. If it had known at the start, 7.35 m would have been enough. A plan is a statement about the map. The sensors have to say, all the way, whether the map still holds.

Three rules follow for the program.

- Mark what the sensors see, and plan again from the present pose.
- When no path is found, stop and say so. Do not go on with the old plan.
- Forget old marks after a while. The wheelbarrow will be gone tomorrow, and the gap should not stay closed for ever.

The paths above keep as little distance as they are allowed to. If odometry is off by 5 cm, the cart can scrape a bench. The next module adds up all such errors and asks what may be promised.

## Exercises {#exercises}

:::: exercise Which gaps are open? {#ex-6-1} ★
Ignore the grid. Which of the three gaps can a disc pass with a radius of 0.2, 0.35 or 0.45 m? Which of these answers would you not rely on?
::: solution
A disc needs twice its radius. With 0.2 m it needs 0.4 m and passes all three. With 0.35 m it needs exactly 0.7 m and passes gap 2 with nothing to spare, and gap 3. With 0.45 m only gap 3 is open. The exact fit is useless in practice, because neither the cart nor the benches are where the map says to the millimetre.
```check
same([[g_ for g_, w_ in ((1,Rational(5,10)),(2,Rational(7,10)),(3,1)) if 2*r_<=w_] for r_ in (Rational(2,10),Rational(35,100),Rational(45,100))],[[1,2,3],[2,3],[3]])
```
:::
::::

:::: exercise Small enough cells {#ex-6-2} ★★
A smaller cart has a radius of 0.2 m. Which cells are certain to find its way through gap 1? Try cells of 12.5 cm and of 10 cm in the script. How many times more cells does the floor have at 10 cm than at 25?
::: solution
The centre has $0.5-0.4=0.1$ m of room, from 1.2 to 1.3. Cells of at most 10 cm are certain to have a row there. With 12.5 cm the rows are at 1.1875 and 1.3125 and miss it, so the script goes through gap 2 and needs 7.24 m. With 10 cm it finds the straight way of 6 m. The floor then has $(25/10)^2=6.25$ times as many cells.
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

:::: exercise Room for errors {#ex-6-3} ★★
The cart with its real outline drives through a gap with a heading error of up to 5° and a sideways error of up to 5 cm to either side. How wide must the gap be? Which gaps of our map qualify?
::: solution
At 5° the cart takes up $0.38\sin5°+0.46\cos5°\approx0.491$ m. Add 5 cm on each side, which makes 0.591 m. Gap 1 is too narrow. Gaps 2 and 3 qualify, and gap 2 has 11 cm left. The errors come from odometry and from localisation, so Modules 2 and 5 decide which gaps the cart may use.
```check
rounds(wide_(5),'0.491'); rounds(wide_(5)+0.1,'0.591'); rounds(100*(0.7-wide_(5)-0.1),'11')
```
:::
::::

:::: exercise Why the larger margin is safe {#ex-6-4} ★★★
Two neighbouring cell centres $A$ and $B$ are $s$ apart. Both are at least $R=\sqrt{r^2+s^2/4}$ from an obstacle point $P$. Show that every point of the segment from $A$ to $B$ is at least $r$ from $P$.
::: solution
Let $Q$ be the point of the segment that is nearest to $P$. If $Q$ is one of the ends, its distance is at least $R$, which is more than $r$. Otherwise $PQ$ stands at a right angle to the segment. One of the two ends is at most $s/2$ from $Q$, and we may call it $A$. By Pythagoras $|PQ|^2=|PA|^2-|QA|^2\ge R^2-s^2/4=r^2$. All other points of the segment are farther from $P$. With $s=0.25\sqrt2$ and $r=0.3$ this gives the 0.348 m from the lesson.
```check
step_ = 0.25*math.sqrt(2); R_ = math.sqrt(0.3**2+step_**2/4)
near_ = lambda x_, y_: math.hypot(x_-min(max(x_,0),step_), y_)          # A = (0, 0), B = (step_, 0)
spots_ = [(i_/200,j_/200) for i_ in range(-100,200) for j_ in range(101)]
least_ = min(near_(*p_) for p_ in spots_ if min(math.hypot(*p_),math.hypot(p_[0]-step_,p_[1]))>=R_)
holds(0.3<=least_<0.306); rounds(R_,'0.348'); holds(abs(math.hypot(step_/2,0.3)-R_)<1e-12)
```
:::
::::

:::: exercise Keep away from the edges {#ex-6-5} ★★
Change the planner so that a step into a cell with less than 0.5 m of room costs twice its length. Run it with a radius of 0.3 m and cells of 12.5 cm. Does the cart still choose gap 2? How strong must the penalty be before it takes gap 3?
::: solution
Multiply `cell*hypot(i, j)` by 2 when `room(*centre(new), gaps) < 0.5`. The estimate still never exceeds the true cost, because the penalty only raises costs, so A* stays correct. Gap 2 remains the choice. The script now prints 9.10, and that is the cost. The way itself is still 7.35 m long, and 1.75 m of it are tight and count double. The way through gap 3 is 3.3 m longer and has 1.5 m of tight cells itself, because even in the middle of a gap of 1 m there is never more than 0.5 m of room. With a factor $f$ the detour pays when $1.75(f-1)>3.3+1.5(f-1)$, so the factor must be above 14. On the open floor the penalty costs almost nothing, and there it keeps the cart away from the benches.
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

## Check yourself {#quiz}

```quiz
? The cart is a disc with a radius of 0.3 m. Where may its centre go?
- [ ] Anywhere outside the benches
- [x] Anywhere at least 0.3 m away from benches and walls
- [ ] Only along the middle of each gap
> Growing the benches by the radius turns the disc into a point.

? The planner reports “no path” on a grid of 25 cm cells. What do you know?
- [ ] The goal cannot be reached.
- [ ] The cart is too wide for every gap.
- [x] There is no path on this grid. A finer one may find one.
> A free strip that is narrower than a cell can lie between two rows of centres.

? Every cell of a path is free. Can the cart still touch a bench on the way?
- [x] Yes, between two centres, unless the benches were grown a little more.
- [ ] No, because both ends of each step are safe.
- [ ] Only if the grid is too fine.
> The middle of a diagonal step can be nearer to a corner than either end.

? The disc around the cart needs 0.6 m. A gap is 0.5 m wide. What follows?
- [ ] The cart cannot pass.
- [x] The disc is too cautious here. Whether the cart can pass depends on its heading.
- [ ] The cart can pass at any heading.
> The disc is a safe and simple stand-in for the cart. It can rule out a route that exists.
```
