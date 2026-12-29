---
title: What do archways and eaves have in common?
part: 1
minutes: 50
needs: The save matrix from Module 1, square roots and sets
lead: Only one member saved the eaves. That single save puts the card ahead of the popular canal for an archway fan. Decide how much evidence the ranking really has.
goals:
  - Construct item similarities from shared savers
  - Combine evidence from several saved cards
  - Audit a fragile neighbour against a popularity baseline
---

## Compare cards by their audiences {#columns}

**Collaborative filtering** uses patterns across members’ actions. A user-based method would compare members with similar histories. Here we compare cards by their columns in the [save matrix](module_01_EN.html#matrix). The IDs can be opaque. No title, drawing or supplied topic enters the calculation. This is an item-based method, in the tradition of [Sarwar and colleagues](https://grouplens.org/site-content/uploads/Item-Based-WWW-2001.pdf). We adapt the idea to binary saves.

Let $U_i$ be the set of members who saved card $i$. The dot product of two binary columns counts the common savers $m_{ij}=\lvert U_i\cap U_j\rvert$. The squared length of one column is $n_i=\lvert U_i\rvert$. Divide by both lengths to get the cosine similarity $s(i,j)=m_{ij}/\sqrt{n_i n_j}$. If either set is empty the cosine is undefined. We assign zero contribution by convention and mark the missing evidence.

| Pair | Common savers | Counts | Cosine |
| --- | --- | --- | --- |
| A, B | 2, 3 | 4, 3 | $2/\sqrt{12}\approx0.577$ |
| A, E | 2 | 4, 1 | $1/\sqrt{4}=0.5$ |
| A, C | 4 | 4, 6 | $1/\sqrt{24}\approx0.204$ |

C and E both share one saver with A. A much smaller fraction of C’s audience overlaps. Normalisation rewards the concentration of E’s audience, even when that audience is only one person. Similarity is a ranking signal. It has no direct interpretation as the probability of a future save.

## Score a member’s candidates {#combine}

For a nonempty history H, give each eligible card the mean similarity to the saved cards, $s_u(i)=\frac{1}{\lvert H\rvert}\sum_{j\in H}s(i,j)$. Using the sum instead would give the same order within this history. Taking the mean keeps the scale bounded by one when combining with another signal. For a new member fall back to popularity. Break ties by ID.

::: compute Find two neighbours and inspect their evidence
```python
from math import sqrt

saves = ['A', 'ABE', 'AB', 'AC', 'BC', 'CD', 'CDF', 'CF', 'CF']
audience = {i: {u for u,row in enumerate(saves, 1) if i in row} for i in 'ABCDEF'}

def similarity(i, j, minimum):
    left, right = audience[i], audience[j]
    overlap = len(left & right)
    if not left or not right or overlap < minimum:
        return 0.0
    return overlap / sqrt(len(left)*len(right))

def rank(history, minimum=1):
    def score(i):
        if not history:
            return len(audience[i])/len(saves)
        return sum(similarity(i, j, minimum) for j in history)/len(history)
    cards = sorted(set(audience)-set(history), key=lambda i: (-score(i), i))
    return [(i, round(score(i), 3)) for i in cards]

for history in ('A', 'AC', 'CF', ''):
    print(history or '-', rank(history)[:2])
print(rank('A', minimum=2))
assert audience['A'] & audience['E'] == {2}
assert similarity('B', 'A', 1) == similarity('A', 'B', 1)
```
```output
A [('B', 0.577), ('E', 0.5)]
AC [('B', 0.407), ('F', 0.354)]
CF [('D', 0.493), ('B', 0.118)]
- [('C', 0.667), ('A', 0.444)]
[('B', 0.577), ('C', 0.0), ('D', 0.0), ('E', 0.0), ('F', 0.0)]
```
Member 4 has both A and C. B gets support from each, while F gets a large contribution from C alone. Member 8 has C and F. D benefits from having two savers in common with C and one with F. To explain a suggestion, show which of the member’s own cards contributed. Other members’ identities need not be displayed.
:::

## A strong number from a single event {#support}

The last line requires at least two shared savers before using a pair. B still has a positive score for member 1. Four other candidates tie at zero. Alphabetical order now puts C second. A product team should label that slot as a tie or fill it from a declared fallback. A threshold controls how much evidence the scorer demands, but cannot distinguish a genuinely niche topic from an unreliable coincidence.

In a larger catalogue, a member with $h$ different saves contributes to $h(h-1)/2$ unordered co-save counts. Accumulate only observed pairs, then keep a shortlist of neighbours for each card if memory is tight. Such truncation can lose candidates that would have received several small contributions. Test that loss separately from the ranking rule.

## Exercises {#exercises}

:::: exercise From a column to a cosine {#ex-2-1} ★
Compute the similarity of C and F. Who contributes to the numerator?
::: solution
Members 7, 8 and 9 saved both. There are six C savers and three F savers, giving $3/\sqrt{18}\approx0.707$.
```check
same(len({4,5,6,7,8,9}&{7,8,9})/sqrt(6*3),sqrt(2)/2)
```
:::
::::

:::: exercise Reconstruct member 4’s score {#ex-2-2} ★★
Write the two terms contributing to B for history AC. Does F beat B?
::: solution
The mean for B is $(2/\sqrt{12}+1/\sqrt{18})/2\approx0.407$. For F it is $(0+3/\sqrt{18})/2\approx0.354$. B wins even though F has the strongest single link.
```check
holds((2/sqrt(12)+1/sqrt(18))/2 > (3/sqrt(18))/2)
```
:::
::::

:::: exercise One new saver {#ex-2-3} ★★★
Suppose a tenth member saves E alone. Does E’s similarity to A rise? Recompute it and compare with C’s.
::: solution
Overlap remains one and the E count rises to two. The score falls to $1/\sqrt{8}\approx0.354$. This is still greater than $1/\sqrt{24}$ for C. A card can become more popular while becoming a weaker neighbour.
```check
holds(1/sqrt(24)<1/sqrt(8)<1/sqrt(4))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is a column in this comparison?
- [ ] One member’s favourite colours
- [ ] One card’s title tokens
- [x] One card’s save indicators across members
> The shared coordinates are member IDs.

? What explains the A–E association?
- [ ] A known architectural label
- [x] A single shared saver
- [ ] Identical titles
> The algorithm has no access to the text.

? What does zero overlap guarantee?
- [x] No member in the snapshot saved both cards.
- [ ] No one could enjoy both cards.
- [ ] The cards were displayed equally often.
> Zero overlap describes the available history only.
```
