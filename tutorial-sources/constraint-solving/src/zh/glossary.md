---
title: 约束满足术语表
lead: 结合工作室的例子，区分保留下来的值、可行课表和最优课表。
---

## 从课程到约束 {#model}

| English | 中文 | 含义 |
| --- | --- | --- |
| Variable | 变量 | 待定的量，如折页课的时段 |
| Domain | 值域 | 一个变量当前可选的值 |
| Scope | 作用域 | 一条规则涉及的变量 |
| Relation | 关系 | 按约定列顺序排列的允许元组的集合 |
| Arity | 元数 | 作用域中的变量个数 |
| Partial assignment | 部分赋值 | 给一部分变量确定取值 |
| Solution | 解 | 满足所有硬约束的完整赋值 |
| Constraint graph | 约束图 | 在二元问题中，变量作顶点，受同一约束的变量之间连边 |

## 什么能通过检查？ {#filter}

| English | 中文 | 含义 |
| --- | --- | --- |
| Support | 支持 | 包含指定值且符合当前各值域的允许元组 |
| Arc consistency | 弧一致性 | 二元约束弧尾的每个值都在弧头有支持 |
| Propagation | 约束传播 | 把值域变化传递给受影响的约束 |
| Fixed point | 不动点 | 继续应用选定的检查也不会再改变的值域状态 |
| Global constraint | 全局约束 | 利用一组变量的共同结构表达的约束，如全异约束 |
| Generalised arc consistency | 广义弧一致性 | 每个保留值都能在涉及该变量的每条约束中分别找到联合支持 |
| Hall set | Hall 集 | 全异约束中值域并集大小恰好等于变量个数的变量子集 |
| Matching | 匹配 | 没有公共端点的一组边，本例中把课程配到互不相同的时段 |

## 搜索与偏好 {#choose}

| English | 中文 | 含义 |
| --- | --- | --- |
| Forward checking | 前向检查 | 做出决定后过滤未赋值邻居的值域 |
| Backtracking | 回溯 | 回到先前的决策点，探索其他选择 |
| Minimum remaining values | 最少剩余值 | 先选当前可选值最少的变量 |
| Least constraining value | 最少限制值 | 先试预计会删去最少其他选项的值 |
| Hard constraint | 硬约束 | 每个解都必须满足的要求 |
| Soft constraint | 软约束 | 在本课中用罚分函数表示的偏好 |
| Incumbent | 当前最优可行解 | 迄今找到的最好可行赋值 |
| Branch and bound | 分支定界法 | 探索不同选择，用界排除不能提供所需答案的子树 |
