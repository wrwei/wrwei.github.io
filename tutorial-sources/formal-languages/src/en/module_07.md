---
title: Project — a parser that explains its answer
lead: Build a parser that returns one tree for a valid word and exposes its intermediate results for a rejected one.
part: 3
minutes: 80
needs: Chomsky normal form, dictionaries and induction on length
goals:
  - Define a table of nonterminals for every span
  - Prove the recurrence in both directions
  - Recover a derivation from saved child spans
---

## What fits between two positions? {#chart}

Use $S\to AB$ or $AX$, $X\to SB$, $A\to a$ and $B\to b$. Here the start S may occur on the right because the grammar has no empty production and we need only the two nonempty rule shapes. S generates the base pair ab or wraps a smaller S in one more pair. Thus the language is $\{a^nb^n:n\ge1\}$.

For a word $w$ of length $n$, record in $T[i,j]$ all nonterminals deriving the slice $w[i:j]$ with $0\le i<j\le n$. Use terminal rules for length one. In every longer span, try each split $i<k<j$ and each production $P\to QR$. Add P whenever $Q\in T[i,k]$ and $R\in T[k,j]$. This is the Cocke–Younger–Kasami (CYK) method.

## Fill the short spans first {#example}

On `aabb` the middle `ab` gives $S\in T[1,3]$. With B deriving the last letter this gives $X\in T[1,4]$. Pair X with A at the front to get $S\in T[0,4]$. Store the first successful split and rule for each entry.

::: compute Rebuild a parenthesised tree
```python
terminal = [('A','a'), ('B','b')]
rules = [('S','A','B'), ('S','A','X'), ('X','S','B')]
def parse(w):
    t = {}
    n = len(w)
    for i,ch in enumerate(w):
        t[i,i+1] = {p:ch for p,a in terminal if ch == a}
    for length in range(2,n+1):
        for i in range(n-length+1):
            j = i+length
            t[i,j] = {}
            for k in range(i+1,j):
                for p,q,r in rules:
                    if q in t[i,k] and r in t[k,j]:
                        t[i,j].setdefault(p, (k,q,r))
    def tree(i,j,p):
        if j == i+1:
            return p + '(' + t[i,j][p] + ')'
        k,q,r = t[i,j][p]
        return p+'('+tree(i,k,q)+','+tree(k,j,r)+')'
    return t, tree(0,n,'S') if 'S' in t.get((0,n),{}) else None
for w in ['aabb','abab','']:
    t, result = parse(w)
    print(repr(w), result)
    print([span for span in t if 'S' in t[span]])
```
```output
'aabb' S(A(a),X(S(A(a),B(b)),B(b)))
[(1, 3), (0, 4)]
'abab' None
[(0, 2), (2, 4)]
'' None
[]
```
:::

For `abab` there are two successful S entries at length two, but no rule combines S with S. The splits after positions 1 and 3 also fail because neither `bab` nor `aba` is derivable. Empty input gives no positive span. A grammar with an allowed empty start rule needs a separate test for that case.

## Why a missing entry matters {#proof}

Induct on span length. For one letter we insert exactly the nonterminals with a matching terminal rule. For longer spans each inserted parent combines two real shorter derivations, so all recorded entries are sound. Conversely any tree for a longer span has a binary root and two children of strictly positive smaller lengths. Its split is tested and both child entries exist by induction. Thus all possible parents appear. A missing root then certifies rejection provided all splits and rules were considered.

For a fixed grammar and constant-time membership tests the table has quadratic space and the scan takes cubic time. Each split corresponds to one strictly increasing triple of boundaries. Saving only one witness per parent avoids expanding exponentially many trees. Recursive printing is intended for small examples.

## Verify the parser independently {#report}

Extend the experiment to count parse trees for $S\to SS$ or $a$. Give each matching terminal count one. At each binary choice multiply child counts and sum over rules and splits. Check your counts by enumerating all binary tree shapes through six letters. Submit a parse tree for an accepted word, a chart for a rejected word containing the letter b, and a separate tree checker verifying productions and the terminal yield. Explain why a cubic number of additions and multiplications need not mean cubic running time when the counts are large integers.

## Exercises {#exercises}

:::: exercise Count the splits {#ex-7-1} ★
How many triples $i<k<j$ for four letters?
::: solution
There are five boundaries. Choosing any three fixes their order, giving $\binom{5}{3}=10$.
```check
same(len([(i,k,j) for i in range(5) for k in range(i+1,5) for j in range(k+1,5)]),10)
```
:::
::::

:::: exercise One shortened input {#ex-7-2} ★★
What appears in the full span for `abb`?
::: solution nocheck
X derives SB and hence abb. S would need equal counts, and neither terminal rule can cover three letters. Thus only X appears.
:::
::::

:::: exercise The first ambiguous word {#ex-7-3} ★★★
For the report grammar, find the shortest ambiguous word and its two root splits.
::: solution nocheck
One a is a leaf and two give only one split. Three letters `aaa` admit both $a(aa)$ and $(aa)a$ with splits at 1 and 2.
:::
::::

## Check yourself {#quiz}

```quiz
? Why process short spans first?
- [ ] To sort terminal symbols
- [x] Both child answers are ready.
- [ ] To discard all ambiguity
> Every binary split has shorter children.

? What witnesses membership for nonempty input?
- [x] Start symbol in the full span
- [ ] An S in any one shorter span
- [ ] A terminal in each span
> The start must generate the entire word.

? Does one stored tree imply unambiguity?
- [ ] Always
- [ ] Only for long words
- [x] No
> The first stored witness can conceal other successful splits.
```
