---
title: Database glossary
lead: Read each term against the lending example.
---

## From a fact to a report {#design}

| English | 中文 | Meaning |
| --- | --- | --- |
| Candidate key | 候选键 | Minimal set of identifying columns |
| Foreign key | 外键 | Reference to a key in the same or another table |
| Functional dependency | 函数依赖 | Agreement on the determinant entails agreement on the dependent attributes |
| Projection | 投影 | Choosing columns |
| Outer join | 外连接 | Join that can also preserve unmatched rows |
| NULL | 空值 | Marker for missing information |

## From storage to recovery {#execution}

| English | 中文 | Meaning |
| --- | --- | --- |
| Selectivity | 选择率 | Fraction of input rows passing a condition |
| Index | 索引 | Auxiliary access structure maintained alongside data |
| Skew | 数据倾斜 | Uneven frequencies or workload across keys |
| Serialisability | 可串行化性 | Equivalence to some serial execution under the stated observations |
| Rollback | 回滚 | Undoing the effects of an aborted unit of work |
| Checkpoint | 检查点 | Recorded state and log position used in recovery |
