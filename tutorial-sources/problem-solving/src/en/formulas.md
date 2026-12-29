---
title: A guide to choosing a method
lead: Use the shape of the question to suggest a first move, then check what is still missing from the argument.
---

## Can we reach the target? {#reach}

- **A distinctive last move.** [Work backwards](module_01_EN.html#last). Check that the predecessor is legal and the reverse procedure terminates. A successful trail proves existence. If every predecessor is forced and the start has no predecessor, that trail is unique.
- **A repeated operation.** Try parity on a small set of positions. In [the lamp problem](module_02_EN.html#border), the target must satisfy $A_{ij}=A_{i1}\oplus A_{11}\oplus A_{1j}$. Matching its first row and column then forces the interior.
- **A distant destination.** Look for a weight $W$ with $W_{\rm after}\le W_{\rm before}$. [A jump over a counter](module_05_EN.html#weight) suggests $q+q^2=1$. For impossibility, prove the initial weight is strictly below the required one.

## Must something exist or stop? {#exist}

- For [descent](module_03_EN.html#descent), find a nonnegative integer measure which drops strictly. If progress stalls, try grouping moves or rescaling with justification.
- For [extremal arguments](module_04_EN.html#shortest), establish attainment and show how an unwanted feature yields a strictly better legal object.
- For [averaging](module_06_EN.html#average), evaluate a sum over all candidates by changing the order of counting. For integer scores $s_i$, $\max_i s_i\ge\lceil(\sum_i s_i)/n\rceil$ when $n\ge1$.

## Can we guarantee success? {#strategy}

- For [a finite shrinking game](module_07_EN.html#proof) in which the player without a move loses, propose a set of losing states. No move should stay inside it. Every outside state must have a move into it.
- For [a search with three outcomes per test](module_08_EN.html#bound), $k$ tests distinguish at most $3^k$ situations. Count again within each branch, then exhibit tests that really achieve the desired bound.
