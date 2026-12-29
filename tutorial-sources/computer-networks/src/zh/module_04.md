---
title: 最短路由与不一致的拓扑信息
part: 2
minutes: 55
needs: 模块 2、带权图和 Python 字典
lead: 每台路由器都正确算出了最短路径，分组却可能在两台路由器之间循环。比较两台路由器各自使用的网络拓扑图。
goals:
  - 区分路由计算与转发
  - 由最短距离表推导下一跳
  - 证明各路由器使用同一张边权为正的拓扑图时不会出现转发环路
---

## 路由器需要什么信息 {#map}

在链路状态模型中，路由器交换与自己相连的链路描述，各自构造图并计算路由，这是控制平面的任务。转发根据已安装的下一跳处理每个分组。变化可能在不同时刻到达各路由器。假设模块 2 已经选出一个前缀，目的地 D 是通往该前缀的出口。

无向链路的正代价分别为 AB 1、BD 2、AC 2、CD 2。从 D 出发可以一次计算所有结点到 D 的距离。最初只有 D 的暂定距离有限，为零。每次在暂定距离有限、尚未确定的结点中，选出距离最小的结点，确定它的最短距离。对每个邻居，比较其当前标号和经该结点到达它的代价，保留较小值。这就是 Dijkstra 算法。

## 最小标号为何可以确定 {#settle}

每个有限标号代表一条实际路径。假设选中的标号高估了最短路径长度。从 D 沿那条更短的路径走到第一个未确定结点。根据归纳假设，它的已确定前驱早已给出了精确的前缀代价。由于余下代价非负，这就给出了比选中标号还小的未确定标号，矛盾。起点就是归纳基础。

::: compute 一条链路消失后重新计算
```python
edges = [('A', 'B', 1), ('B', 'D', 2),
         ('A', 'C', 2), ('C', 'D', 2)]

def routes(links):
    adj = {'D': {}}
    for u, v, cost in links:
        if cost <= 0:
            raise ValueError('This model requires positive link costs')
        adj.setdefault(u, {})
        adj.setdefault(v, {})
        adj[u][v] = adj[v][u] = min(cost, adj[u].get(v, cost))
    dist, via = {'D': 0}, {}
    fixed = set()
    while set(dist) - fixed:
        _, u = min((dist[v], v) for v in set(dist)-fixed)
        fixed.add(u)
        for v, cost in adj[u].items():
            candidate = dist[u] + cost
            if v not in dist or candidate < dist[v]:
                dist[v], via[v] = candidate, u
    for u, v in via.items():
        assert dist[u] == adj[u][v] + dist[v] and dist[u] > dist[v]
    return [(u, dist[u], via.get(u)) for u in sorted(dist)]

print(routes(edges))
print(routes([e for e in edges if e[:2] != ('B', 'D')]))
```
```output
[('A', 3, 'B'), ('B', 2, 'D'), ('C', 2, 'D'), ('D', 0, None)]
[('A', 4, 'C'), ('B', 5, 'A'), ('C', 2, 'D'), ('D', 0, None)]
```
对同一对结点之间的多条链路，模型保留最低代价。若暂定距离相等，就选择字母顺序靠前的结点。只有距离严格减小时才改变路由。不连通的结点永远没有有限标号，因此不会列出。
:::

## 比较版本 {#loop}

::: example 暂时的环路 nocheck
起初 A 选择 B，代价为 3。BD 消失后，A 应当选择 C，代价为 4，而 B 必须通过 A 到达 D，代价为 5。若 B 先切换，A 的旧表项发往 B，B 的新表项又发回 A。AB 两个方向都通。分组可能一直循环到表项收敛或跳数预算耗尽。
:::

若使用同一张拓扑图，每条最短路径上的下一跳 $u\to v$ 都满足 $d(u)=c(u,v)+d(v)$。正代价导致距离严格下降，因此不可能成环。更新中没有同一个距离函数能同时解释这两个选择。计算最终最短路径与一致地安装路径是两个不同的任务。

## 练习 {#exercises}

:::: exercise 改变代价 {#ex-4-1} ★
若 BD 的代价从 2 变为 4，A 的距离是多少？
::: solution
经 B 代价为 5，经 C 为 4，后者胜出。在这个图中，绕正代价的圈无法改进这两条简单路径。
```check
same(min(1+4,2+2),4)
```
:::
::::

:::: exercise 测试另一种安装顺序 {#ex-4-2} ★★
BD 失效后先更新 A 再更新 B。A 和 B 还能形成同样的环路吗？
::: solution nocheck
A 立即发往 C。B 在更新前可能仍尝试失效的链路，所以交付可能失败。两结点环路要求 A 仍然选择 B。
:::
::::

:::: exercise 代价能否为零 {#ex-4-3} ★★★
现在放宽代码中链路代价必须为正的假设。增加 U、V 两点，之间代价为零，各自到 D 的代价均为 1。在所有最短下一跳中任意选择能否成环？
::: solution nocheck
两者距离都为 1。由于 $1=0+1$，它们可能互选。严格下降失效。一致的最短路径树或优先选择跳数最少的次级规则可以避免这种等价路径选择造成的环路。
:::
::::

## 自测 {#quiz}

```quiz
? 哪种操作使用已安装的下一跳？
- [x] 转发
- [ ] 构图
- [ ] 测量链路代价
> 控制平面已经算出表项。

? 下一次确定哪个暂定结点？
- [ ] 邻居最多的
- [x] 有限标号最小的
- [ ] 代价最大的
> 所有剩余路径代价均非负。

? 为什么可能出现 AB 环路？
- [ ] 存在负边
- [ ] AB 链路失效
- [x] 拓扑图的版本不同
> 这两个表项不存在共同的严格递减距离。
```
