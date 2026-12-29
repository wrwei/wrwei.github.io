---
title: How far context-free grammars reach
lead: A grammar can synchronise two blocks. Try to force a third block to have the same length and see where the construction breaks.
part: 3
minutes: 65
needs: Parse trees, regular closure and the pigeonhole principle
goals:
  - Prepare a grammar for binary parsing
  - Extract a repeatable pair of substrings from a tall tree
  - Prove nonclosure under intersection
---

## Binary branching {#normal}

For nonempty words use **Chomsky normal form**. Rules have shape $A\to BC$ or $A\to a$, with uppercase nonterminals and a single terminal $a$. To preserve the empty word when needed, permit a fresh start to emit it and never place that start on a right side.

First add a fresh start pointing to the old one. Mark as nullable every variable producing the empty word directly, then repeatedly mark any variable whose right side in some rule consists entirely of marked variables. The finite process finds every nullable variable by induction on the height of an empty derivation. Add all nonempty right sides obtained by independently dropping nullable occurrences. Remove all empty productions. Add an empty production for the fresh start exactly when it was marked nullable. Each omission compresses an empty subtree which can be restored.

Treat each unit rule $A\to B$ as a directed edge. For each A, find all variables C reachable by unit chains $A\Rightarrow B\Rightarrow\cdots\Rightarrow C$, marking each reached variable once to handle cycles. Copy their non-unit productions to A before discarding unit rules. In right sides of length at least two replace each terminal by a helper emitting it. Split $A\to BCD$ into $A\to BX$ and $X\to CD$ with fresh X, repeating for longer strings. Contracting the helper nodes recovers the original structure.

## Two pieces repeat together {#repeat}

Take $r\ge1$ nonterminals and set $p=2^r$. A tree with at most $r$ nonterminal levels has at most $2^{r-1}$ terminal leaves. An accepted word of length at least $p$ therefore has a longest root-to-leaf path containing at least $r+1$ nonterminals. Among the last $r+1$ on that path some variable repeats. Its upper occurrence spans at most $p$ letters because that path is longest.

Write the yield $uvxyz$. The upper occurrence produces $vxy$ and the lower produces $x$. Repeating or deleting the derivation between them gives $uv^ixy^iz$ for every $i\ge0$. We have $|vxy|\le p$ and $|vy|>0$, since at least one binary branch contributes a nonempty sibling. Either $v$ or $y$ alone may be empty.

## Three equal blocks {#blocks}

For $L=\{a^nb^nc^n:n\ge0\}$ choose $a^pb^pc^p$. No window of length at most $p$ reaches both an a and a c. Hence deleting $v$ and $y$ reduces at least one count while leaving at least one other count intact. Every legal split fails at $i=0$. Thus $L$ is not context-free.

::: compute Check the window claim on a small instance
```python
p = 4
w = 'a'*p + 'b'*p + 'c'*p
windows = [w[i:i+k] for k in range(1,p+1) for i in range(len(w)-k+1)]
print(len(windows), sorted(set(s for s in windows if len(s)==p)))
assert all(len(set(s)) <= 2 for s in windows)
print(w[p-1:2*p+1])
```
```output
42 ['aaaa', 'aaab', 'aabb', 'abbb', 'bbbb', 'bbbc', 'bbcc', 'bccc', 'cccc']
abbbbc
```
:::

The last slice is the shortest window reaching all three letters. Its length is $p+2$. This geometric observation holds for every positive $p$.

## Two easy tests with a hard intersection {#intersection}

Both $\{a^nb^nc^m\}$ and $\{a^mb^nc^n\}$, with nonnegative exponents, are context-free. Generate the matching pair recursively and a free block independently. Their intersection is exactly $L$. Hence context-free languages are not closed under intersection. They are closed under union by a fresh start choosing either disjoint grammar, so De Morgan’s law also rules out closure under complement.

## Exercises {#exercises}

:::: exercise Count the windows {#ex-6-1} ★
Why does the experiment see 42 windows?
::: solution
There are $13-k$ positions for length $k$, giving $12+11+10+9=42$. Repeated contents at different positions are counted separately.
```check
same(sum(13-k for k in range(1,5)),42)
```
:::
::::

:::: exercise A witness grammar {#ex-6-2} ★★
Give rules for the first language in the intersection.
::: solution nocheck
Use $S\to TC$, $T\to aTb$ or $\varepsilon$, and $C\to cC$ or $\varepsilon$. Each use of the recursive T rule adds one a and one b before the c block.
:::
::::

:::: exercise A false objection {#ex-6-3} ★★★
Why cannot the same deletion argument exclude $a^nb^n$?
::: solution nocheck
For $p\ge2$, a split of $a^pb^p$ may put the last a into $v$ and the first b into $y$, with $x$ empty. The two counts then change together for every exponent and the order survives.
:::
::::

## Check yourself {#quiz}

```quiz
? Which is a permitted nonempty normal-form rule?
- [x] $A\to BC$
- [ ] $A\to aB$
- [ ] $A\to B$
> The binary rule has two nonterminal children.

? What must be nonempty?
- [ ] $v$
- [ ] $y$
- [x] $vy$
> A sibling contributes at least one letter.

? What does the intersection example prove?
- [ ] Every intersection fails.
- [x] Some intersection leaves the class.
- [ ] Union fails too.
> One pair suffices to disprove closure.
```
