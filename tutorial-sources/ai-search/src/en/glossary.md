---
title: Search and planning glossary
lead: Use the bilingual terms to describe a search trace or annotate a plan.
---

## Searching the hall {#search}

| English | 中文 | Meaning |
| --- | --- | --- |
| State | 状态 | Information sufficient to determine the task’s future possibilities |
| Search node | 搜索节点 | A state reached through a particular path with its own cost |
| Frontier | 搜索边界 | Generated entries waiting to be processed |
| Expansion | 展开 | Generating successors of a selected node |
| Reopening | 重新开放 | Returning an expanded state to the frontier on finding a cheaper path |
| Heuristic | 启发式函数 | Estimate of the cost still needed to reach a goal |
| Admissibility | 可采纳性 | Never overestimating the optimum remaining cost |
| Consistency | 一致性 | Following an edge cannot reduce the estimate by more than the edge cost |
| Relaxation | 松弛 | Easier task preserving all real solutions at no greater cost |

## Planning the show {#plans}

| English | 中文 | Meaning |
| --- | --- | --- |
| Precondition | 前提条件 | Fact required before applying an action |
| Effect | 效果 | Specified change to the facts on execution |
| Invariant | 不变式 | Condition true initially and preserved by every applicable action |
| Regression | 目标回归 | Reasoning from required results to required predecessor facts |
| Belief state | 信念状态 | Here, the worlds still compatible with the observations |
| Observation | 观测 | Information an agent actually receives, such as a colour report |
| Contingent plan | 条件计划 | Actions with branches indexed by possible observations |
| Strong plan | 强计划 | Plan guaranteed to reach a goal in finitely many steps under every permitted outcome |
| Plan validation | 计划检验 | Checking executability and goal satisfaction against the original rules |
