---
title: What exactly should the garden desk highlight?
part: 1
minutes: 45
needs: Python strings, slices and lists
lead: A visitor asks about the café in Chinese, using a French name and a leaf emoji. The clerk sees the right answer on one screen and a misplaced highlight on another. Track down the first offset that changed.
goals:
  - Separate a message label from a span in the message
  - Convert code point offsets to UTF-8 byte offsets
  - Compare normalised text while preserving the original annotation
---

## Define two outputs before reading the text {#request}

A fictional botanic garden receives English and Chinese questions. A clerk can bring up a map or an opening-hours card. A language system should suggest one of these actions and underline the place the visitor actually mentioned. The clerk can then check both predictions. The distinction matters if the card is right but the highlighted name belongs to a different garden.

Use `LOC` for a request for directions and `HRS` for a question about opening times. This is **intent classification**. Also identify each named place, a small **named entity recognition** task. In `Where is Tea Garden?` the intent is `LOC` and the name is `Tea Garden`. In `茶园几点开门？` the intent is `HRS` and the name is `茶园`. Assigning both names a common catalogue identifier would be a further task called entity linking.

## Keep a pointer to the source {#span}

A **span** is a half-open interval $[i,j)$ in an identified source string. Count from zero. Include position $i$ and stop before $j$, so its length in the chosen unit is $j-i$. Store the source identifier, start, end and label separately from the text, as in the [brat annotation format](https://brat.nlplab.org/standoff.html). Include spaces inside a name and exclude surrounding punctuation.

Our offsets count Unicode code points, the units indexed by Python `str`. A UTF-8 reader might need bytes. For any code point boundary $i$, encode the prefix `text[:i]` and count its bytes. A third unit, the grapheme cluster, approximates what a reader sees as a single character. A base letter and a combining accent can form one cluster. See [Unicode text segmentation](https://www.unicode.org/reports/tr29/).

## Two spellings that look the same {#compare}

Take the message `🌿 Café 在哪？`. In our raw input the final letter of the name is written as an e followed by a combining acute accent (`U+0065 U+0301`). The leaf is one code point but four UTF-8 bytes. The table uses this original input throughout.

| Part | Code points | UTF-8 bytes |
| --- | --- | --- |
| Leaf and space | $[0,2)$ | $[0,5)$ |
| Café | $[2,7)$ | $[5,11)$ |
| Space | $[7,8)$ | $[11,12)$ |
| 在哪 | $[8,10)$ | $[12,18)$ |
| ？ | $[10,11)$ | $[18,21)$ |

::: compute Check the highlight through two interfaces
```python
from unicodedata import normalize

text = "🌿 Cafe\u0301 在哪？"
encoded = text.encode("utf-8")
for i, j in [(2, 7), (8, 10)]:
    left = len(text[:i].encode("utf-8"))
    right = len(text[:j].encode("utf-8"))
    assert encoded[left:right].decode("utf-8") == text[i:j]
    print(i, j, left, right, normalize("NFC", text[i:j]))

clean = normalize("NFC", text)
print(len(text), len(encoded), len(clean), len(clean.encode("utf-8")))
print(text.index("在"), clean.index("在"))
assert text[2:7] != "Café"
assert normalize("NFC", text[2:7]) == "Café"
```
```output
2 7 5 11 Café
8 10 12 18 在哪
11 21 10 20
8 7
```
The first two lines show both offset pairs and a display form. Normalisation form C (NFC) composes the e and the accent here. In the new string the old name slice now includes a trailing space, and the start of the Chinese question moves from 8 to 7. Copying the old offsets onto that string would drop the first Chinese character from the selection. [Unicode normalisation forms](https://www.unicode.org/reports/tr15/) explain which sequences are canonically equivalent.
:::

## A test for every annotation {#invariant}

Keep the raw source and attach a normalised comparison key to each recorded span. Check that slicing the original gives back the recorded surface text. If a model works on an edited copy, retain an explicit alignment to the original. A single shift cannot fix both ends of every span after a change in the middle. Never recover offsets by searching for just the first occurrence of a repeated name.

## Exercises {#exercises}

:::: exercise Locate the English name {#ex-1-1} ★
Which code point interval selects `Tea Garden` in `Where is Tea Garden?`?
::: solution
The prefix takes nine positions and the name takes ten including the space. Use $[9,19)$. The question mark is at position 19.
```check
holds("Where is Tea Garden?"[9:19]=="Tea Garden")
```
:::
::::

:::: exercise Store a Chinese place in bytes {#ex-1-2} ★★
In `茶园几点开门？`, convert the place interval $[0,2)$ to UTF-8 bytes.
::: solution
Each of these two characters uses three bytes. Take $[0,6)$ and decode the slice as a check.
```check
holds("茶园几点开门？".encode("utf-8")[:6].decode("utf-8")=="茶园")
```
:::
::::

:::: exercise Two references to one place {#ex-1-3} ★★★
In `茶园到松厅再回茶园`, how many distinct names and how many mentions are there? Give the two intervals for `茶园`.
::: solution
Two names occur in three mentions. The first and last mentions occupy $[0,2)$ and $[7,9)$. A set of name strings would discard this distinction.
```check
same([i for i in range(9) if "茶园到松厅再回茶园".startswith("茶园",i)],[0,7])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which output tells the clerk whether to show a map?
- [ ] The byte length
- [x] The intent label
- [ ] The end offset
> The requested action is a property of the whole question.

? In the raw café message, what is the first byte offset of the name?
- [x] 5
- [ ] 2
- [ ] 4
> The four-byte leaf is followed by a one-byte space.

? What is preserved when we normalise the decomposed café name to NFC?
- [ ] Its byte length
- [ ] The number of code points
- [x] Its canonical equivalence class
> Composition changes both lengths in this example.
```
