---
title: Regular expressions in both directions
lead: Write a rule for binary words containing an even number of ones. Recover it from a transition diagram without guessing.
part: 1
minutes: 55
needs: Nondeterministic automata and paths in a graph
goals:
  - Interpret union, concatenation and star
  - Construct a machine with silent edges
  - Eliminate an internal state while preserving paths
---

## Build languages from words {#operations}

In the mathematical syntax, $\varnothing$ denotes no words, $\varepsilon$ denotes the language $\{\varepsilon\}$ and $a$ denotes the language $\{a\}$ containing just the one-letter word $a$. For expressions $R,S$, the alternative $R+S$ takes the union, $RS$ joins one word of each in order, and $R^*$ concatenates any finite sequence of words from $R$, allowing different words at each repetition and zero repetitions. Star binds most tightly, then concatenation, then union. We require a match of the entire word.

Start with $0^*(1\,0^*1\,0^*)^*$. Each repetition of the parenthesised block contributes exactly two ones. Conversely, pair consecutive ones from the left in a word with even parity. Read all initial zeros first, then read each pair with its intervening and following zeros. This decomposition proves both directions.

## Compile an expression {#fragments}

Build a fragment with a fresh entry and exit. For an atom use one labelled edge, or no edge for $\varnothing$. For union, fork silently from a new entry to either fragment and join their exits silently to a new exit. For concatenation, join the first exit to the second entry silently. For star, add a bypass for zero copies and a silent return from the old exit to its entry, with silent links in and out of the fragment.

Use disjoint copies of the fragments. Each path from entry to exit in a star fragment splits into a finite sequence of complete traversals of the inner fragment. Conversely, any such sequence can be joined by the silent links. This is the induction step showing that every such expression denotes a regular language.

::: compute Compare a whole-word match with a parity test
```python
from itertools import product
from re import fullmatch
pattern = '0*(10*10*)*'
for w in ['', '001', '10100', '111']:
    print(repr(w), bool(fullmatch(pattern, w)))
for length in range(10):
    for chars in product('01', repeat=length):
        w = ''.join(chars)
        assert bool(fullmatch(pattern, w)) == (w.count('1') % 2 == 0)
```
```output
'' True
'001' False
'10100' True
'111' False
```
:::

Python also offers features beyond this mathematical syntax. The test uses only literals, grouping, concatenation and star. Python’s `+` means one or more repetitions. Our mathematical $+$ means choice.

## Read a machine as an expression {#eliminate}

Add a new start with a silent link to the old start and a new exit reached silently from old accepting states. Combine parallel edges with union and use $\varnothing$ for missing edges. When removing state $k$, update each label between remaining states using the old labels.

$$
R'_{ij}=R_{ij}+R_{ik}(R_{kk})^*R_{kj}.
$$

A segment either avoids $k$ or enters it, loops there zero or more times and leaves. Splitting at remaining states proves that the new labels capture exactly the permitted segments. After all internal states disappear, read the start-to-exit label. This proves the converse.

For parity, E and O track even and odd counts. Both loop on 0 and switch on 1. E starts and accepts. Eliminating O changes E’s loop to $0+1\,0^*1$. Eliminating E gives $(0+1\,0^*1)^*$, another spelling of the opening language.

## Exercises {#exercises}

:::: exercise Empty factors {#ex-2-1} ★
Which words belong to $\varnothing^*$?
::: solution nocheck
Only $\varepsilon$. Zero factors always work, and a first factor cannot be chosen.
:::
::::

:::: exercise Testing budget {#ex-2-2} ★★
How many words does the assertion check?
::: solution
There are $2^j$ choices at length $j$. Summing from $j=0$ to $9$ gives 1023 words. A longer counterexample would still escape this test alone.
```check
same(sum(2**j for j in range(10)),1023)
```
:::
::::

:::: exercise A missing loop {#ex-2-3} ★★★
Suppose $R_{ik}=a,R_{kj}=b,R_{ij}=c$ and $k$ has no loop. What survives elimination?
::: solution nocheck
The new label is $c+ab$. The missing loop contributes $\varnothing^*=\{\varepsilon\}$ at the language level, so the two-edge path still counts.
:::
::::

## Check yourself {#quiz}

```quiz
? Which word has even parity?
- [ ] 100
- [x] 1001
- [ ] 1110
> The middle choice contains two ones.

? Which operation provides a silent bypass?
- [x] Star
- [ ] A single literal
- [ ] Concatenation alone
> The bypass realises zero copies.

? What joins parallel alternatives?
- [ ] Concatenation
- [ ] Intersection
- [x] Union
> Either path suffices.
```
