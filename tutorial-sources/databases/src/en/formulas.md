---
title: Database reference sheet
lead: Check the meaning of a row before estimating the cost of reading it.
---

## Data integrity {#design}

**Closure.** Start the attribute closure $X^+$ with $X$. Add $V$ whenever $U\to V$ and every attribute in $U$ is already present. Stop at a fixed point. If the result contains all attributes, test minimality by trying to drop each member of $X$ separately.

**Lossless binary split.** For a relation with columns $A\cup B$ and only functional dependencies, check whether $(A\cap B)^+$ contains all of column set $A$ or all of $B$. Shared values then fix at least one side of each matching pair.

## Queries and cost {#rows}

| Quantity | Expression | Assumption |
| --- | --- | --- |
| Inner join rows | $\sum_i a_i b_i$ | Non-null equality keys with left and right counts $a_i,b_i$ |
| Left join rows | $\sum_i a_i\max(1,b_i)$ | Non-null equality keys. One placeholder per left row when $b_i=0$ |
| Block join reads | $P+\lceil P/B\rceil Q$ | $P$ outer and $Q$ inner pages, $B$ outer pages per block, no reuse between scans |
