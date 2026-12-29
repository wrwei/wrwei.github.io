---
title: Which word boundaries let us mark the name?
part: 1
minutes: 55
needs: Half-open intervals from Module 1 and Python dictionaries
lead: A short message asks where the entrance to the Tea Garden is. A dictionary recognises a long expression at once. Taking it would make the required highlight impossible.
goals:
  - Relate tokenisation to a written annotation policy
  - Find a minimum-cost segmentation with dynamic programming
  - Distinguish a missing boundary from a later tagging error
---

## Which words belong to the name? {#policy}

The garden wants to highlight registered names. A visitor writes `茶园门口在哪`, roughly “Where is the Tea Garden entrance?” Here `茶园` is the registered name and `门口` is a generic description. The annotation occupies $[0,2)$. In the English question we would also exclude `entrance`. Publishing these decisions gives a second annotator a rule to follow.

A **token** here is one contiguous piece to which the system can assign a label. With tokens `Tea` and `Garden`, a name can cover both. A system that labels whole tokens cannot stop midway through one. Splitting on spaces gives only one token for the Chinese question. We need a better rule. The [Chinese word segmentation bakeoff](https://aclanthology.org/I05-3017/) illustrates why comparisons must specify the segmentation standard.

## Make the choices visible {#paths}

A general dictionary includes the compound `茶园门` as well as the name on the sign. For this exercise assign the following costs by hand. Lower is better. A single code point is always available as a fallback at cost four. Every path must consume the entire string without a gap or overlap. These costs illustrate a decoding method and have no probability interpretation.

| Token | Interval | Cost |
| --- | --- | --- |
| 茶园 | $[0,2)$ | 2 |
| 茶园门 | $[0,3)$ | 1 |
| 门口 | $[2,4)$ | 1 |
| 在哪 | $[4,6)$ | 1 |

**Longest match** takes `茶园门` first. That leaves a single `口` and then `在哪`, costing $1+4+1=6$. The name boundary at 2 is gone. Starting with `茶园` lets the next choice take both characters of `门口`. This path costs $2+1+1=4$. To prove it is best we must also account for the fallback paths.

## Reuse the best prefix {#prefix}

Draw one node at each boundary from 0 through 6. A candidate token forms a directed edge from its start $i$ to its end $j$. Let $D[j]$ be the minimum cost to reach $j$. Start with $D[0]=0$. For every token ending at $j$ consider $D[i]+c(i,j)$, where $c$ is its cost. Take the minimum and store the winning predecessor. Break ties by choosing the smaller predecessor index.

This works because every nonempty path has a final edge. For a fixed final edge, replacing the preceding path by a cheaper one cannot affect what the edge costs. If a token cost depended on the preceding word, we would have to remember more than the boundary index.

::: compute Recover token strings and source offsets
```python
text = "茶园门口在哪"
cost = {"茶园": 2, "茶园门": 1, "门口": 1, "在哪": 1}
width = max(map(len, cost))
best, prev = [0], [None]
for j in range(1, len(text)+1):
    options = [(best[j-1]+4, j-1)]
    for i in range(max(0, j-width), j):
        token = text[i:j]
        if token in cost:
            options.append((best[i]+cost[token], i))
    value, start = min(options)
    best.append(value)
    prev.append(start)

tokens = []
j = len(text)
while j:
    i = prev[j]
    tokens.append((text[i:j], i, j))
    j = i
tokens.reverse()
print(best)
print(tokens)
assert "".join(t for t, i, j in tokens) == text
assert best[-1] == 4 and tokens[0][1:] == (0, 2)
```
```output
[0, 4, 2, 1, 3, 7, 4]
[('茶园', 0, 2), ('门口', 2, 4), ('在哪', 4, 6)]
```
At position four compare `best[2]` plus one with `best[3]` plus four. The locally dearer prefix wins. At six, trace backwards through 4, 2 and 0. A prefix cost can fall as the prefix grows because a new, cheaper token may cross the old endpoint.
:::

## Check two different properties {#boundaries}

For this sentence take the internal boundaries 2 and 4 as the reference. Longest match proposes 3 and 4, so just one of its two cuts agrees. In a second test check that both ends of the intended place are available. Even a character-by-character split passes this second test, though it introduces extra cuts. Later we will measure whether a tagger actually selects the name. For a different objective compare [subword tokenisation](../llm/module_03_EN.html).

## Exercises {#exercises}

:::: exercise Check a prefix {#ex-2-1} ★
What is $D[4]$ and which boundary precedes 4 on its best path?
::: solution
The two possibilities for the last edge give $2+1=3$ and $1+4=5$. The best cost is three, via position 2.
```check
same(min((2+1,2),(1+4,3)),(3,2))
```
:::
::::

:::: exercise Change the dictionary price {#ex-2-2} ★★
Raise the cost of `茶园` from 2 to 4. Which split wins under the stated tie rule?
::: solution
At boundary 4 the two options both cost five. The smaller predecessor is 2, so we keep the name intact. The total cost becomes six.
```check
same(min((4+1,2),(1+4,3)),(5,2))
```
:::
::::

:::: exercise Judge character splitting {#ex-2-3} ★★★
Give each of the six code points its own token. What share of the proposed internal boundaries is correct, and what share of the reference boundaries is found?
::: solution
There are five proposed cuts and two reference cuts. Both reference cuts are present, so precision is $2/5$ and recall is $2/2$. The place can still be marked using the first two tokens.
```check
same([len(set(range(1,6))&{2,4}),len(set(range(1,6))),len({2,4})],[2,5,2])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which single step on the longest-match path costs four points?
- [ ] A required space between words
- [ ] The final two-character question word
- [x] The isolated character after its first choice
> No longer dictionary entry starts at the fourth character.

? What is enough to recover the path after scoring?
- [ ] The last cost alone
- [x] A winning predecessor for each boundary and the source text
- [ ] An unordered set of token types
> Trace from the end back to zero, then reverse.

? Which split makes the required name impossible to tag with whole tokens?
- [x] 茶园门 / 口 / 在哪
- [ ] 茶园 / 门口 / 在哪
- [ ] 茶 / 园 / 门口 / 在哪
> The first token in the offending split extends beyond the end of the registered name.
```
