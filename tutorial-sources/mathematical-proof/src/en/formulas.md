---
title: Proof strategies
lead: Start with the logical form of the goal. Each form suggests an opening move and a test of whether you are done.
---

## When the conclusion is visible {#direct}

| Goal | First move | Check before finishing |
|---|---|---|
| [For every $x$](module_01_EN.html) | Choose an arbitrary allowed $x$. | Did any step depend on $x$ being special? |
| [There exists $y$](module_02_EN.html) | Construct a witness. | Does it belong to the required domain? |
| [$A=B$](module_03_EN.html) | Choose an element on one side. | Have you proved both inclusions? |
| [Exactly one solution](module_06_EN.html) | Construct one, then compare any two. | Did you prove existence and agreement? |

## When a direct attempt stalls {#indirect}

- For $P\Rightarrow Q$, try [the contrapositive](module_04_EN.html). Assume $\neg Q$ and derive $\neg P$.
- For a [contradiction](module_05_EN.html), assume the negation of the target. Name the two incompatible conclusions you derive.
- For integers $n\ge b$, [induction](module_07_EN.html) needs $P(b)$ and the step $P(k)\Rightarrow P(k+1)$ for every $k\ge b$. A stride of two requires a start for each parity.
- In a [construction](module_08_EN.html), prove the invariant at the start and after each step. Exhibit a nonnegative integer that decreases strictly until you finish.
