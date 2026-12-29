---
title: Small cases and reproducible enumeration
part: 1
minutes: 80
needs: Module 1, sequences, finite products and breadth-first search
lead: A table with a missing entry might reveal an impossibility or a bug in the generator. Establish what the experiment covered before interpreting the empty cells.
goals:
  - Prove that Prüfer codes cover all labelled trees exactly once
  - Check the measurements independently of the generator
  - Report what an exhaustive finite search can certify
---

## What would a complete search involve? {#sample}

For $n=6$ the complete graph has 15 possible edges. Testing every subset of size five and retaining connected graphs costs $\binom{15}{5}=3003$ connectivity checks. By [the edge-count theorem](../mathematical-proof/module_08_EN.html#finish) the retained graphs are precisely the trees. We will use a second way to generate them, then compare the methods on small inputs.

Fix the labels $0,\ldots,n-1$. A shape with many symmetries may have fewer distinct labellings than an asymmetric shape. Our question is whether a pair of statistics occurs at least once. Repeatedly seeing isomorphic drawings does no harm, provided every shape has at least one labelling. Estimating how frequently a shape occurs under a different sampling rule would require a new analysis.

## Turn a tree into a word {#code}

Until two vertices remain, remove the least-labelled current leaf and write down the label of its neighbour. This is the **Prüfer code**. The word has length $n-2$. Every vertex appears once for each incident edge removed while that vertex is the neighbour. Exactly one of its incident edges is left when the vertex is removed as a leaf or when the last two vertices remain. Thus label $i$ occurs $\deg(i)-1$ times.

::: example Keep the labels on the drawing nocheck
For the edges $01,12,13,34,35$, first remove 0 and record 1. Next remove 2 and record 1. Now 1 is a leaf and its label is below 4 and 5, so remove 1 and record 3. Remove 4 and record 3. Leave the edge $35$. The code is $(1,1,3,3)$. Here $ij$ denotes the edge with single-digit endpoints $i,j$.
:::

## Recover every tree {#inverse}

Start with a word of length $n-2$ over the vertex labels. While the word is nonempty, choose the smallest remaining label absent from it. Join it to the first letter, remove that chosen label from the available vertices and discard the first letter. When the word is empty, join the two remaining labels. For $n=2$ this is the only step.

::: theorem Prüfer correspondence
For $n\ge2$ the two procedures are inverse bijections between labelled trees and words of length $n-2$ over the label set.
:::

::: proof
With $m$ labels remaining the word has length $m-2$, and every letter is still an available label. At least two labels are absent. Whenever $m>2$, the chosen label differs from the first letter. Reconstruct the output backwards from the last edge. Each earlier step adds a new vertex by one edge to an existing vertex, so we obtain a tree.

In the remaining tree at any stage, each available label has one edge from its own removal or the final pair, plus one for each occurrence in the remaining word. Thus the absent available labels are exactly the current leaves. Encoding a decoded tree therefore makes precisely the same choices and returns the original word. Conversely the degree count in the encoding argument applies to every remaining tree. Decoding an encoded tree selects the same leaves and neighbours, recovering all its edges.
:::

This gives $n^{n-2}$ labelled trees. For another account with labels starting at 1, see [MIT 18.212, Lecture 19](https://math.mit.edu/~apost/courses/18.212_2021/lectures/18212_lecture19.pdf). Changing the labels in order preserves which leaf is least.

::: compute Enumerate the possible measurements
Recompute the leaf count from the edges and compare it with the number of absent labels. Measure diameter by [two searches](../graph-theory/module_02_EN.html#search). Keep the set of distinct pairs, with the leaf count first. We stop at seven vertices to keep the enumeration small.
```python
from itertools import product

def decode(n, word):
    degree = [1]*n
    for x in word:
        degree[x] += 1
    edges = []
    for x in word:
        leaf = degree.index(1)
        edges.append((leaf,x))
        degree[leaf] = 0
        degree[x] -= 1
    edges.append(tuple(i for i,d in enumerate(degree) if d == 1))
    return edges

def measure(n, edges):
    adj = [[] for _ in range(n)]
    for x,y in edges:
        adj[x].append(y)
        adj[y].append(x)
    def farthest(s):
        dist = {s: 0}
        queue = [s]
        for u in queue:
            for v in adj[u]:
                if v not in dist:
                    dist[v] = dist[u]+1
                    queue.append(v)
        assert len(dist) == n
        return queue[-1], dist[queue[-1]]
    a, _ = farthest(0)
    _, diameter = farthest(a)
    return sum(len(neighbours) == 1 for neighbours in adj), diameter

for n in range(3,8):
    pairs = set()
    count = 0
    for word in product(range(n), repeat=n-2):
        f, d = measure(n, decode(n,word))
        assert f == n-len(set(word))
        pairs.add((f,d))
        count += 1
    assert count == n**(n-2)
    print(n, count, sorted(pairs))
```
```output
3 3 [(2, 2)]
4 16 [(2, 3), (3, 2)]
5 125 [(2, 4), (3, 3), (4, 2)]
6 1296 [(2, 5), (3, 4), (4, 3), (5, 2)]
7 16807 [(2, 6), (3, 4), (3, 5), (4, 4), (5, 3), (6, 2)]
```
:::

For $n=7$, separate the results by diameter. Diameter three forces five leaves. Diameter four allows three or four leaves. Which pairs disappear when we increase $n$ while keeping both measurements fixed? Write your conjecture before reading the next lesson.

## Exercises {#exercises}

:::: exercise Two enumerations {#ex-2-1} ★
For $n=5$ compare how many edge sets the first method tries with how many words the second method uses.
::: solution
The complete graph has ten edges, giving $\binom{10}{4}=210$ candidates. The word method uses $5^3=125$ words, one per tree. This counts candidates, without estimating time spent per candidate.
```check
from math import comb
same(comb(10,4),210)
same(5**3,125)
```
:::
::::

:::: exercise A diagnostic input {#ex-2-2} ★★
What tree should the word $(2,2,2)$ produce on five vertices? What failure would the leaf assertion catch?
::: solution
It gives the star centred at 2. Its other four labels are leaves. An output with a different number of leaves violates the assertion. A star at the wrong centre would still pass the numerical leaf check, so also inspect the edges.
```check
same(5-len(set([2,2,2])),4)
```
:::
::::

:::: exercise An independent control {#ex-2-3} ★★★
Design a second check for $n=5$ that does not reuse the word decoder or the two-search diameter procedure to construct the reference answers.
::: solution nocheck
Enumerate all four-edge subsets on five labels. Start at each vertex in turn and repeatedly add all neighbours of the reached set. Reject a graph if a starting vertex fails to reach everyone. The maximum number of rounds required is the diameter. Compare the full set of sorted edge lists and their measurements with the decoded lists. Comparing only totals could miss one duplicate paired with one omission.
:::
::::

## Check yourself {#quiz}

```quiz
? How often does a vertex of degree four appear in the code?
- [ ] Four times.
- [ ] Once.
- [x] Three times.
> Exactly one incident edge does not produce an occurrence of its label.

? Why must at least one remaining label be absent from the remaining word whenever three or more vertices remain?
- [ ] Every letter in a word must be different.
- [x] The remaining word has two fewer positions than there are remaining vertices.
- [ ] Only two labels were available initially.
> Even with no repeated letters at least two labels are missing.

? What does absence from the exhaustive seven-vertex table establish, assuming correct implementation?
- [x] No seven-vertex tree has that pair.
- [ ] No larger tree has that pair.
- [ ] The pair contradicts the degree sum formula alone.
> Completeness is established for the fixed order searched.
```
