---
title: Constraint satisfaction glossary
lead: Use the studio examples to tell apart a retained value, a feasible schedule and an optimal schedule.
---

## From a class to a constraint {#model}

| English | 中文 | Meaning |
| --- | --- | --- |
| Variable | 变量 | A decision such as the period for folding |
| Domain | 值域 | Values currently available for one variable |
| Scope | 作用域 | The variables a rule refers to |
| Relation | 关系 | Allowed tuples in an agreed column order |
| Arity | 元数 | Number of variables in the scope |
| Partial assignment | 部分赋值 | Values fixed for a subset of variables |
| Solution | 解 | Total assignment satisfying all hard constraints |
| Constraint graph | 约束图 | For binary rules, variables joined when they share a constraint |

## What survives a check? {#filter}

| English | 中文 | Meaning |
| --- | --- | --- |
| Support | 支持 | An allowed tuple containing the proposed value and respecting the current domains |
| Arc consistency | 弧一致性 | On a binary arc every value at the tail has a support at the head |
| Propagation | 约束传播 | Passing domain changes on to affected constraints |
| Fixed point | 不动点 | Domains on which further applications of the selected checks make no change |
| Global constraint | 全局约束 | A rule over a group of variables with shared structure, such as AllDifferent |
| Generalised arc consistency | 广义弧一致性 | Each surviving value has a joint support in each constraint mentioning its variable |
| Hall set | Hall 集 | Within AllDifferent, a variable subset whose domain union has the same size as the subset |
| Matching | 匹配 | Edges with no shared endpoint, pairing classes with distinct periods here |

## Search and preference terms {#choose}

| English | 中文 | Meaning |
| --- | --- | --- |
| Forward checking | 前向检查 | Filtering unassigned neighbours after a decision |
| Backtracking | 回溯 | Returning to an earlier decision point to explore a different choice |
| Minimum remaining values | 最少剩余值 | Choose a variable with the fewest current options |
| Least constraining value | 最少限制值 | Try a value estimated to remove the fewest other choices |
| Hard constraint | 硬约束 | A requirement every solution must satisfy |
| Soft constraint | 软约束 | A preference represented here by a penalty function |
| Incumbent | 当前最优可行解 | Best feasible assignment found so far |
| Branch and bound | 分支定界法 | Explore alternatives and use bounds to eliminate subtrees that cannot contribute a required answer |
