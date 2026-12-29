---
title: 项目：跨会场安排日程
lead: 选出报告，并给出能准时到达每个会场的路线。只列出精彩报告，听众可能还在城市的另一头。
part: 3
minutes: 80
needs: Dijkstra 算法与带权区间调度
goals:
  - 找出前缀论证失效之处
  - 构造可行转移的有向无环图
  - 用独立的小规模穷举检验日程
---

## 结束虽早，地点却远 {#inputs}

第零分钟你在 X。双向步行时间分别为 X 到 Y 用 3 分钟，Y 到 Z 用 2 分钟，X 到 Z 用 8 分钟。经 Y 中转能将 X 到 Z 的时间缩短到 5 分钟。可以等待，恰好在开场时到达也能入场。选中的报告须从头听到尾，每场时长均为正。目标是总价值最大，不要求返回起点。

会场 X 的报告 A 在第 6 分钟结束，会场 Z 的报告 B 在第 7 分钟结束。要赶上第 8 分钟在 Z 开始的报告 C，听完 B 没问题，听完 A 却赶不上。按结束时间排序后，与 C 相容的前驱未必构成一个前缀。一个前缀最优方案可能结束在错误的地点。

## 记住最后停在哪里 {#state}

令 $F[j]$ 表示**以报告 $j$ 结束**的可行方案的最大价值。对每场实际报告 $j$，当且仅当 $f_i+d(v_i,v_j)\le s_j$，从 $i$ 向 $j$ 连边，其中 $v_i$ 和 $v_j$ 是对应会场，$d$ 为最短步行时间（不连通时视为无穷大）。加入位于 X、结束时间和价值均为 0 的虚拟起点。沿边前进时结束时间严格增加，故可按结束时间处理报告。

取所有可达前驱的最大值再加 $w_j$。若没有符合条件的前驱，就保持 $j$ 不可达。每个非空方案都有这样的最后一步。反过来，记录的边也保证这次转移时间足够。最后将所有可达终点的价值与空方案的 0 比较。`jobs` 中的元组依次记录开始时间、结束时间、会场和价值。下标 0 是虚拟起点，下标 1 至 4 分别对应 A 到 D，已按结束时间排序。

::: compute 用子集穷举核对整体最优值
```python
from heapq import heappop, heappush
from itertools import combinations
g = {'X': {'Y':3,'Z':8}, 'Y': {'X':3,'Z':2}, 'Z': {'X':8,'Y':2}}
def distances(start):
    todo, out = [(0,start)], {}
    while todo:
        cost,u = heappop(todo)
        if u in out:
            continue
        out[u] = cost
        for v,w in g[u].items():
            if v not in out:
                heappush(todo,(cost+w,v))
    return out
d = {v: distances(v) for v in g}
jobs = [(0,0,'X',0), (1,6,'X',8), (5,7,'Z',5),
        (8,9,'Z',9), (11,13,'Y',6)]
def fits(i,j):
    a,b = jobs[i],jobs[j]
    return a[1] + d[a[2]].get(b[2], float('inf')) <= b[0]
best, prev = {0:0}, {}
for j in range(1,len(jobs)):
    choices = [(best[i],i) for i in best if fits(i,j)]
    if choices:
        score,prev[j] = max(choices)
        best[j] = score + jobs[j][3]
last = max(best,key=best.get)
path = []
while last:
    path.append(last)
    last = prev[last]
print(d['X'],best,path[::-1])
def oracle():
    for count in range(len(jobs)):
        for plan in combinations(range(1,len(jobs)),count):
            pairs = zip((0,)+plan,plan)
            if all(fits(i,j) for i,j in pairs):
                yield sum(jobs[j][3] for j in plan)
assert max(oracle()) == max(best.values())
```
```output
{'X': 0, 'Y': 3, 'Z': 5} {0: 0, 1: 8, 2: 5, 3: 14, 4: 20} [2, 3, 4]
```
:::

## 核对行程 {#witness}

先走 X–Y–Z，第 5 分钟抵达，听 B 和 C。再于第 9 分钟从 Z 出发，第 11 分钟到达 Y，听 D。价值为 $5+9+6=20$。选 A 和 D 只有 14。穷举独立检验了选择步骤，但复用了距离表和转移判定。要另用原地图检验这两项。

## 提交自己的案例 {#deliver}

加入至少一个孤立会场、两个价值相同但安排不同的最优方案和一场必须经其他会场中转才能准时赶到的报告。用 Dijkstra 算法保存的前驱给出每次转移的实际步行路线。独立核对沿途边权之和、时刻和价值。至少用十个小案例对照穷举结果。分别报告最短路径预处理代价与 $n$ 场报告调度阶段的 $O(n^2)$ 代价。说明何时优先采用前一课的前缀方法。

## 练习 {#exercises}

:::: exercise 核对余量 {#ex-7-1} ★
听完 A 再去 C 会迟到多久？
::: solution
最快在 $6+5=11$ 抵达，比开始时间晚三分钟。
```check
same(6+min(8,3+2)-8,3)
```
:::
::::

:::: exercise 关闭一条通道 {#ex-7-2} ★★
双向关闭 Y 与 Z 之间的通道。现在哪些报告构成最优方案？
::: solution nocheck
B 已不可达。可于 8 直达 C，但之后无法赶上 D。A 和 D 仍有 14，超过单独选 C。
:::
::::

:::: exercise 返程限制 {#ex-7-3} ★★★
要求最迟在第 15 分钟回到 X。修改最后的选择，求解原地图。
::: solution nocheck
只考虑满足 $f_i+d(v_i,X)\le15$ 的终点。听完 D 要到第 16 分钟才能回来。听 B 和 C 得 14 分，第 14 分钟返回，是可行方案中的最高分。返程只取决于最后一场，所以此前的递推表无需修改。
:::
::::

## 自测 {#quiz}

```quiz
? 为何按结束时间排序就够了？
- [x] 每次转移都使结束时间增加。
- [ ] 价值递增。
- [ ] 地图无环。
> 行程时间非负且报告时长为正，结束时间一定严格增加。

? 状态 0 表示什么？
- [ ] 不可达报告
- [ ] 任意会场
- [x] 位于 X 的起点
> 它为第一场参加的报告提供前驱。

? 哪种错误可能逃过穷举校验？
- [ ] 递推遗漏了唯一的最优子集，导致最终得分偏低
- [x] 共享的距离算错了
- [ ] 最终分数超过所有枚举结果
> 两种方法都使用了同一份距离数据。
```
