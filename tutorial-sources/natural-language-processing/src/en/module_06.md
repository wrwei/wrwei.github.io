---
title: Which mistakes disappear in an average?
part: 3
minutes: 60
needs: Raw offsets and BIO decoding from Modules 1, 4 and 5
lead: The desk correctly highlights three names across six messages. Only two messages have every highlight right. Reconcile those counts, then decide whether to revisit segmentation or tagging.
goals:
  - Score exact mention boundaries across multiple messages
  - Compare pooled scores with scores for each language
  - Separate representational limits from prediction errors
---

## Make the unit of credit explicit {#unit}

A clerk supplies reference highlights for six development cases. The predictions below are a fictional trace from a trial system. We score names alone in this lesson. The project will also check intent. Keep the message ID with each highlight. Repeating the same name in a different message creates another opportunity to get it wrong.

| ID | Raw message | Reference | Predicted |
| --- | --- | --- | --- |
| E1 | Tea Garden hours? | Tea Garden | Tea Garden |
| E2 | Where is Pine Hall? | Pine Hall | Pine |
| E3 | Map to Open Lawn | Open Lawn | — |
| Z1 | 茶园在哪 | 茶园 | 茶园 |
| Z2 | 松厅几点开门 | 松厅 | 松厅, 开门 |
| Z3 | 茶园门口在哪 | 茶园 | 茶园门 |

For exact mention scoring, two records match only when the message ID, start, end and type all agree. We use a single type, place. The [CoNLL 2003 evaluation](https://aclanthology.org/W03-0419/) also requires exact entity matches. Our raw character offsets make it possible to compare systems that tokenise differently. A token-by-token comparison would first need a shared alignment.

## Account for each unmatched span {#ledger}

Let $P$ be the set of predicted mention records and $G$ the reference set. Their intersection gives the true positives $TP$. Predictions outside the reference set give $FP$ and missed references give $FN$. In E2 the system highlights a real part of the name but stops too soon. This adds **one extra prediction and one missed reference**. In Z2 the correct name earns one hit even though there is also an extra highlight.

Precision divides hits by the number predicted. Recall divides hits by the number in the reference. Their harmonic mean can be written $F_1=2TP/(2TP+FP+FN)$. Separately, a message is exactly right only when its two span sets are equal. This stricter rule rejects Z2.

::: compute Compare counts for English, Chinese and the whole set
```python
from fractions import Fraction as F

cases = {
    "E1": ("Tea Garden hours?", (0, 10), [(0, 10)]),
    "E2": ("Where is Pine Hall?", (9, 18), [(9, 13)]),
    "E3": ("Map to Open Lawn", (7, 16), []),
    "Z1": ("茶园在哪", (0, 2), [(0, 2)]),
    "Z2": ("松厅几点开门", (0, 2), [(0, 2), (4, 6)]),
    "Z3": ("茶园门口在哪", (0, 2), [(0, 3)]),
}

def audit(ids):
    gold, found = set(), set()
    exact = 0
    for key in ids:
        text, ref, guess = cases[key]
        assert len(guess) == len(set(guess))
        assert all(0 <= a < b <= len(text) for a, b in [ref, *guess])
        gold.add((key, *ref))
        found.update((key, a, b) for a, b in guess)
        exact += set(guess) == {ref}
    hit = len(gold & found)
    counts = hit, len(found-gold), len(gold-found)
    f1 = F(2*hit, len(gold)+len(found))
    print(counts, f1, F(exact, len(ids)))
    return f1

en = audit(["E1", "E2", "E3"])
zh = audit(["Z1", "Z2", "Z3"])
pooled = audit(list(cases))
print((en+zh)/2)
assert pooled == F(1, 2)
```
```output
(1, 1, 2) 2/5 1/3
(2, 2, 1) 4/7 1/3
(3, 3, 3) 1/2 1/3
17/35
```
The first three lines give counts in the order hits, extra predictions and misses, followed by F1 and the share of exactly correct messages. Pooling the counts gives a **micro** F1 of $1/2$. Giving the two language scores equal weight gives a **macro** F1 of $17/35$. Here each group has three messages, yet their numbers of predictions differ. With no predictions and no references, report the undefined mention score separately.
:::

## Find the first point at which success was impossible {#isolate}

Check the token boundaries before reading the tag scores. Suppose the trace for Z3 contains `茶园门` as its first token. The reference end is unreachable. Rerun just that message with the [alternative segmentation](module_02_EN.html#prefix) and the same tagger, recomputing its features. If it now recovers the correct name, keep this example as a test for the interaction. If it still fails, there is more to diagnose.

For E2 the tokens `Pine` and `Hall` are separate. The desired name can be represented and a one-word prediction is legal. Inspect the score for continuing at the second word. Compare E2 with another two-word name in the same sentence frame. Six handpicked cases are useful for isolating mechanisms but cannot establish a difference in quality between the two languages in general.

## Exercises {#exercises}

:::: exercise Read one language slice {#ex-6-1} ★
What are precision and recall for the three Chinese messages?
::: solution
Two of four proposed mentions are exact. Two of three reference mentions are found. Precision is $1/2$ and recall is $2/3$.
```check
same([Rational(2,4),Rational(2,3)],[Rational(1,2),Rational(2,3)])
```
:::
::::

:::: exercise Repair only the Pine Hall boundary {#ex-6-2} ★★
If E2 now has the exact name and no other prediction changes, what are the pooled counts and F1?
::: solution
Replace one extra prediction and one miss by a single hit. The counts become $(4,2,2)$, giving $8/12=2/3$. Exactly three of the six messages now pass.
```check
same(Rational(2*(3+1),2*(3+1)+(3-1)+(3-1)),Rational(2,3))
```
:::
::::

:::: exercise Drop the message IDs by mistake {#ex-6-3} ★★★
For the original table a colleague stores two sets of distinct surface strings and compares them. Which F1 does this produce and why does it mislead?
::: solution
There are five reference strings because `茶园` occurs twice. There are six predicted strings and three shared strings. The resulting $6/11$ hides the missed occurrence in Z3 because Z1 already supplied the same name.
```check
same(Rational(2*len({"Tea Garden","松厅","茶园"}),5+6),Rational(6,11))
```
:::
::::

## Check yourself {#quiz}

```quiz
? How much exact mention credit does a proper prefix of the reference name receive?
- [x] Zero
- [ ] Half a hit
- [ ] A full hit
> The predicted endpoint differs from the reference.

? Why does Z2 fail the whole-message test?
- [ ] It misses the registered place.
- [ ] The language has no spaces.
- [x] It includes a second, spurious mention.
> The correct mention alone cannot make the two sets equal.

? Which quantity is averaged directly for macro F1 here?
- [ ] All token probabilities
- [x] The two per-language F1 values
- [ ] The two language sample sizes
> The macro convention gives each language one vote.
```
