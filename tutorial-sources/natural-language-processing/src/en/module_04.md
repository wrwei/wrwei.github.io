---
title: Turn place names into a sequence of labels
part: 2
minutes: 60
needs: Token offsets from Modules 1–2 and Python tuples
lead: “Tea Garden” is one name written with two words. Two nearby names could take the same number of words. Encode the difference so that the original highlights can be reconstructed.
goals:
  - Encode nonoverlapping place spans with a strict BIO convention
  - Detect an illegal continuation or an unavailable boundary
  - Verify a round trip from annotations to labels and back
---

## One tag per token {#scheme}

Use a flat list of distinct, nonempty place mentions. Do not allow overlapping or nested annotations in this exercise. Every mention is a contiguous substring whose start and end coincide with the outer edges of its first and last tokens. Keep the original offsets even when spaces are omitted from the token list.

Use **BIO** in its strict IOB2 form. Mark the first token of every name `B`, each later token of the same name `I` and every outside token `O`. These are the begin, inside and outside labels. We have one entity type, place. With several types, labels such as `B-PLACE` and `I-PLACE` would also carry the type. Compare the [CoNLL 2002 tagging conventions](https://aclanthology.org/W02-2024/).

| Source | Tokens in order | Tags | Place spans |
| --- | --- | --- | --- |
| Where is Tea Garden? | Where / is / Tea / Garden / ? | O O B I O | $[9,19)$ |
| 茶园门口在哪 | 茶园 / 门口 / 在哪 | B O O | $[0,2)$ |
| 松厅和茶园在哪 | 松厅 / 和 / 茶园 / 在哪 | B O B O | $[0,2),[3,5)$ |

## Which strings of tags are legal? {#valid}

An `I` requires a preceding `B` or `I` of the same type. It cannot begin a sentence or follow `O`. A new `B` is always legal, even after another `B`. On two tokens `BI` encodes one two-token mention while `BB` encodes two separate mentions. If we marked only membership in a name, these two cases would collapse.

To decode a sequence, begin a span at each start tag and extend it through the last continuation. Recover its surface form by slicing the source once, from the first start to the final end. Joining the words without a separator would turn `Tea Garden` into `TeaGarden`. Inserting a space everywhere would break many Chinese names.

## Reject errors before training {#roundtrip}

::: compute Test both directions and two failures
```python
def encode(tokens, spans):
    starts = {a: i for i, (a, b) in enumerate(tokens)}
    ends = {b: i for i, (a, b) in enumerate(tokens)}
    tags = ["O"]*len(tokens)
    for a, b in spans:
        if a not in starts or b not in ends or a >= b:
            raise ValueError("unaligned")
        lo, hi = starts[a], ends[b]
        if any(t != "O" for t in tags[lo:hi+1]):
            raise ValueError("overlap")
        tags[lo:hi+1] = ["B"] + ["I"]*(hi-lo)
    return "".join(tags)

def decode(tokens, tags):
    if len(tokens) != len(tags):
        raise ValueError("length")
    spans = []
    prev = "O"
    for (a, b), tag in zip(tokens, tags):
        if tag == "B":
            spans.append((a, b))
        elif tag == "I" and prev in ("B", "I"):
            spans[-1] = (spans[-1][0], b)
        elif tag != "O":
            raise ValueError("invalid tag")
        prev = tag
    return spans

cases = [
    ("Where is Tea Garden?", [(0,5),(6,8),(9,12),(13,19),(19,20)], [(9,19)]),
    ("茶园门口在哪", [(0,2),(2,4),(4,6)], [(0,2)]),
    ("松厅和茶园在哪", [(0,2),(2,3),(3,5),(5,7)], [(0,2),(3,5)]),
]
for text, tokens, gold in cases:
    tags = encode(tokens, gold)
    found = decode(tokens, tags)
    assert found == gold
    print(tags, [text[a:b] for a, b in found])

for operation, args in [(encode, ([(0,3),(3,4),(4,6)], [(0,2)])),
                        (decode, ([(0,2),(2,4)], "OI"))]:
    try:
        operation(*args)
    except ValueError as error:
        print(error)
    else:
        raise AssertionError("Bad input accepted")
```
```output
OOBIO ['Tea Garden']
BOO ['茶园']
BOBO ['松厅', '茶园']
unaligned
invalid tag
```
The lab assumes ordered, nonoverlapping, nonempty tokens in the raw text and sorted reference spans. The first failure reuses the longest match from [Module 2](module_02_EN.html#paths). No label sequence can recover the required end at 2. The second failure has a good tokenisation but an illegal tag sequence. Repair these at different stages.
:::

## Resolve a disagreement {#agreement}

Suppose one annotator marks only `Tea Garden` and another includes the following word `entrance`. Both can produce legal tags. Review the registration rule and settle the boundary before treating either as the reference. If the task also needs a larger destination phrase containing the name, store a separate annotation layer. A single flat BIO sequence cannot express both overlapping spans at once.

## Exercises {#exercises}

:::: exercise Count the tags {#ex-4-1} ★
How many start, continuation and outside tags does the English question in the table require?
::: solution
One name starts at the third token and continues through the fourth. The other three tokens are outside, including the question mark. The counts are $(1,1,3)$.
```check
same(["OOBIO".count(t) for t in "BIO"],[1,1,3])
```
:::
::::

:::: exercise Decode a pair of neighbouring labels {#ex-4-2} ★★
Suppose a sign lists `茶园松厅` as two tokens of two characters each, with tags `BB`. What raw spans are recovered?
::: solution
The second start closes the first name and opens another. Return $[0,2)$ and $[2,4)$. The two spans touch but do not overlap.
```check
holds(["茶园松厅"[a:b] for a,b in [(0,2),(2,4)]]==["茶园","松厅"])
```
:::
::::

:::: exercise Count all two-token strings {#ex-4-3} ★★★
Out of nine possible strings of two tags for one entity type, how many satisfy strict BIO?
::: solution
After an initial `O` only `O` and `B` are possible. After an initial `B` all three are allowed. No other first tag is legal. This gives $2+3=5$.
```check
same(sum(a!="I" and (b!="I" or a=="B") for a in "BIO" for b in "BIO"),5)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which string cannot start a valid one-type annotation?
- [ ] BB
- [x] OI
- [ ] BI
> A continuation cannot follow an outside token.

? How do we recover internal spaces exactly?
- [x] Slice the original text using the two outer offsets.
- [ ] Insert one space between all tokens.
- [ ] Discard whitespace everywhere.
> The source preserves both spaces and their absence.

? What does a successful round trip establish?
- [ ] The annotator chose the correct name.
- [ ] The trained model will predict the same tags.
- [x] The given offsets can be represented and reconstructed.
> A consistent encoding can still represent a mistaken annotation.
```
