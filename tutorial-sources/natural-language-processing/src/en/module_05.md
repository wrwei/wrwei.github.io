---
title: Find the best legal name sequence
part: 2
minutes: 65
needs: BIO tags from Module 4 and the prefix argument from Module 2
lead: A tagger gives the word “Garden” a high continuation score even though the preceding word prefers to stay outside. Should we change the tag on Garden or reconsider the earlier choice?
goals:
  - Separate local evidence from a transition constraint
  - Compute the best prefix for each possible final tag
  - Verify Viterbi decoding against exhaustive enumeration
---

## When local winners disagree {#scores}

The message `Tea Garden hours` has three tokens. Suppose a model gives each token the following scores. These are invented numbers for testing a decoder. A larger number favours that tag. They need not sum to one. Subtract a cost $c=1$ for every new name, once per `B`. Other legal transitions cost nothing. Disallow every path that breaks [strict BIO](module_04_EN.html#valid).

| Token | B | I | O |
| --- | --- | --- | --- |
| Tea | 2 | 0 | 3 |
| Garden | 2 | 5 | 1 |
| hours | 0 | 0 | 3 |

Take the highest adjusted score at each position independently. The result `OIO` is illegal. A quick repair changes the middle continuation to a start, giving `OBO` with score $3+(2-1)+3=7$. Changing the first tag instead gives `BIO` with score $(2-1)+5+3=9$. Both repairs are legal. The second recovers the whole name.

## What information must a prefix keep? {#state}

Keeping only the highest-scoring prefix at the first word would throw away the start we need. Instead, keep a best prefix **for each last tag**. Two prefixes at the same position ending in the same tag have identical legal next moves. Every shared suffix adds the same score to each. We can therefore drop the weaker prefix without losing the highest attainable score.

Write $e_t(y)$ for the local score of tag $y$ at position $t$ after subtracting the start cost where appropriate. Let $A(y)$ contain the legal predecessors of $y$. The Viterbi update is $V_t(y)=e_t(y)+\max_{z\in A(y)}V_{t-1}(z)$. Initialise an imaginary outside state with score zero and leave other starting states unreachable. Here a tie goes to the alphabetically first full tag string, using B before I before O.

After Tea the best start scores one and outside scores three. Garden can continue only the start, reaching $1+5=6$. A new start there reaches $3+1=4$. Ending outside also reaches four. On the final word, leaving the name adds three to six. This gives the nine-point path found above. See [constrained decoding for entity taggers](https://aclanthology.org/2020.findings-emnlp.166/) for how transition restrictions can be combined with learned scores.

## Inspect the competing paths {#trace}

::: widget name=garden-tags
Each cell shows the best cumulative score ending at its tag. Raise the cost of a new name to three and then four. Watch the last outside cell and the ticks that lead to it. Reset, then lower the continuation score for Garden.
:::

## Check every short sequence {#verify}

::: compute Compare a prefix table with all twenty-seven strings
```python
from itertools import product

tags = "BIO"
rows = [dict(B=2, I=0, O=3), dict(B=2, I=5, O=1), dict(B=0, I=0, O=3)]

def choose(options):
    return min(options, key=lambda pair: (-pair[0], pair[1]))

def decode(cost):
    best = {"O": (0, "")}
    for row in rows:
        current = {}
        for tag in tags:
            candidates = []
            for prev, (score, path) in best.items():
                if tag == "I" and prev == "O":
                    continue
                gain = row[tag] - cost*(tag == "B")
                candidates.append((score+gain, path+tag))
            if candidates:
                current[tag] = choose(candidates)
        best = current
    return choose(best.values())

legal = ["".join(p) for p in product(tags, repeat=len(rows))
         if p[0] != "I" and "OI" not in "".join(p)]
print(len(legal))
for cost in range(6):
    brute = choose((sum(row[tag] for row, tag in zip(rows, path))
                    - cost*path.count("B"), path) for path in legal)
    assert decode(cost) == brute
    print(cost, *brute)
```
```output
13
0 10 BIO
1 9 BIO
2 8 BIO
3 7 BIO
4 7 OOO
5 7 OOO
```
For three positions it is easy to enumerate $3^3$ strings. With $T$ positions and $K$ tags, the recurrence examines at most $TK^2$ predecessor transitions. The lab copies whole strings to make ties easy to inspect. A larger decoder can store one predecessor per cell and trace backwards from the last winner. Preserving the full-string tie rule then requires tracking prefix order as well.
:::

## Exercises {#exercises}

:::: exercise Check the invalid winner {#ex-5-1} ★
With the initial cost, what is the sum of the independent local maxima? Why does the decoder return less?
::: solution
The sum is $3+5+3=11$. The first two choices require an outside-to-continuation transition. The best legal path sacrifices two points at Tea.
```check
same(max(1,0,3)+max(1,5,1)+max(-1,0,3),11)
```
:::
::::

:::: exercise Price a new name {#ex-5-2} ★★
At which cost do `BIO` and `OOO` tie? Which wins that tie?
::: solution
Compare $10-c$ with seven. They tie at $c=3$. The first letter B comes before O, so the path containing the name wins. The exhaustive check shows that no third path beats them.
```check
same([2+5+3-3,3+1+3],[7,7])
```
:::
::::

:::: exercise Count legal strings without listing them {#ex-5-3} ★★★
For two positions, two legal prefixes end outside and three end inside a name, counting starts as inside. How many legal strings have three positions?
::: solution
Either outside prefix admits two next tags. Each prefix ending in a name admits three. Thus $2(2)+3(3)=13$. This is also the first line of the lab output.
```check
same(sum(p[0]!="I" and "OI" not in p for p in (a+b+c for a in "BIO" for b in "BIO" for c in "BIO")),13)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why keep several prefixes at the same position?
- [ ] Each prefix is a new training example.
- [ ] All prefixes have the same score.
- [x] Different last tags allow different continuations.
> Only a prefix inside a name may take the continuation tag.

? Which cell is unreachable at the first word?
- [ ] O
- [x] I
- [ ] B
> There is no preceding name to continue.

? What does agreement with exhaustive enumeration establish on these inputs?
- [x] The decoder finds the best legal string for these scores and tie rules.
- [ ] The scores always identify the true place.
- [ ] The predicted score is a probability.
> A legal optimum can still disagree with the reference annotation.
```
