---
title: Context-free grammars and ambiguity
lead: A printer can emit balanced brackets by expanding a single placeholder. Can its output reveal the structure of its derivation?
part: 2
minutes: 55
needs: Recursive definitions, induction and finite words
goals:
  - Distinguish a derivation from a parse tree
  - Prove soundness and completeness of a grammar
  - Use the first return to prove unique parsing
---

## Replacing one placeholder {#grammar}

A **context-free grammar** has disjoint finite sets of terminals and nonterminals, a start nonterminal and finitely many productions $A\to\alpha$. The single nonterminal $A$ may be replaced anywhere by the string $\alpha$ of terminals and nonterminals, possibly empty. The language consists of terminal words derivable in finitely many steps from the start.

Use the start symbol $S$ and rules $S\to (S)S$ or $S\to\varepsilon$. One leftmost derivation is $S\Rightarrow(S)S\Rightarrow()S\Rightarrow()(S)S\Rightarrow()()S\Rightarrow()()$. A **parse tree** records which rule expanded each nonterminal node. Expanding the rightmost $S$ before the inner $S$ changes the order of steps but may produce the same tree.

## The first return determines the root {#first}

Let depth be opening count minus closing count. A word is balanced when no prefix has negative depth and the final depth is zero. Every generated word is balanced by induction on its tree. The empty production gives depth zero. Wrapping a balanced word in parentheses raises its inner prefix depths by one and returns to zero. Appending a second balanced word preserves both conditions.

Conversely, a nonempty balanced word must begin with an opening bracket. At the first subsequent return to zero its matching closing bracket splits the word uniquely into $(u)v$. Both $u$ and $v$ are shorter balanced words, so induction on length gives derivations for both and hence for the whole word. Since the split is forced at every recursive call, the tree is unique.

::: widget name=bracket-depth
Compare `()()`, `(())` and `())(`. Which two return to zero at step 2? Advance to step 3. Which of them can no longer be balanced?
:::

## Counting possible shapes {#ambiguity}

A grammar is **ambiguous** if one word has two different parse trees. In $E\to E-E$ or $E\to d$, let each $d$ stand for 5. The word `d-d-d` has two trees with values $(5-5)-5=-5$ and $5-(5-5)=5$. A parser needs a rule for choosing the intended structure.

::: compute Try every root operator once
```python
from functools import lru_cache
@lru_cache(None)
def values(n):
    if n == 1:
        return (5,)
    return tuple(a-b for k in range(1,n)
                 for a in values(k) for b in values(n-k))
for n in range(1,6):
    print(n, len(values(n)), sorted(set(values(n))))
assert sorted(values(3)) == [-5,5]
```
```output
1 1 [5]
2 1 [0]
3 2 [-5, 5]
4 5 [-10, 0, 10]
5 14 [-15, -5, 5, 15]
```
:::

For $n\ge2$ operands, the root separates $k$ operands from $n-k$. Pairing every left tree with every right tree counts all trees exactly once. Several shapes may give the same value. Converting to a set before counting would count distinct values and lose the multiplicity of the trees.

## Exercises {#exercises}

:::: exercise Split a word {#ex-4-1} ★
Find $u,v$ in `(())()`.
::: solution nocheck
Depth returns to zero after four symbols. Both the inner word and the tail are `()`.
:::
::::

:::: exercise Count trees {#ex-4-2} ★★
How many trees have four operands?
::: solution
Splits after 1, 2 and 3 operands give $1\cdot2+1\cdot1+2\cdot1=5$ trees.
```check
same(sum(a*b for a,b in [(1,2),(1,1),(2,1)]),5)
```
:::
::::

:::: exercise Force left association {#ex-4-3} ★★★
Change the subtraction grammar to force left association and justify uniqueness.
::: solution nocheck
Use $E\to E-d$ or $E\to d$. A nontrivial derivation has its root subtraction at the last minus because its right operand is a single terminal. The shorter prefix has a unique tree by induction.
:::
::::

## Check yourself {#quiz}

```quiz
? What witnesses ambiguity?
- [ ] Two terminal words
- [ ] Two nonterminals
- [x] Two trees for one word
> Different orders for expanding independent nodes may describe one tree.

? Can a context-free rule emit the empty word?
- [x] Yes
- [ ] Only in a DFA
- [ ] Never
> An empty right side removes one nonterminal.

? What does final depth zero alone guarantee?
- [ ] A unique parse
- [x] Equal bracket counts
- [ ] Every prefix has nonnegative depth
> `)(` has equal counts and a negative first prefix.
```
