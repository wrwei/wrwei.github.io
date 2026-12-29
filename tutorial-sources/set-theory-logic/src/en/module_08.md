---
title: Compactness and infinite graph colouring
part: 3
minutes: 85
needs: Countable sets, quantifiers and semantic consequence
lead: Every finite patch of a network can be coloured with the same three colours. The assignments from different patches may conflict. Prove that a single global assignment still exists for a countable network.
goals:
  - Prove compactness for propositional variables in a countable list
  - Encode graph colouring with finite formulas and check both directions
  - Find the role of a uniform bound on the palette
---

## The gap between finite and infinite assignments {#finite}

Return to the conflict graphs of Module 5. Now every vertex must receive a colour, with different colours across every edge. Suppose the graph is a one-way infinite path. The first four vertices could be coloured red, blue, red, blue. The first five might instead be coloured blue, red, blue, red, blue. Taking the union of these reports would give each of the first four vertices two colours.

We need a way to make compatible choices. Use **propositional variables** $p_0,p_1,\ldots$ taking values true or false. A formula is built in finitely many steps from them using truth-functional connectives. A **valuation** assigns truth values to all variables. A set $\Gamma$ of formulas is satisfiable if a single valuation makes all its formulas true. It is **finitely satisfiable** if every finite subset has a satisfying valuation, possibly a different one each time.

::: example A choice that gets stuck
Consider $p_0\lor p_1$, $\neg p_0\lor p_2$ and $\neg p_2$. Setting $p_0$ true satisfies the first formula but forces $p_2$ true in the second, contradicting the third. Setting $p_0$ false, $p_1$ true and $p_2$ false works. Preserving what we have checked so far can be too weak.
```check
from itertools import product
sat=[v for v in product([0,1],repeat=3)
     if (v[0] or v[1]) and (not v[0] or v[2]) and not v[2]]
same(sat,[(0,1,0)])
```
:::

## Keep finite satisfiability at every stage {#compactness}

::: theorem Countable propositional compactness
For formulas whose variables belong to a fixed countable list, a set of formulas is satisfiable if and only if it is finitely satisfiable.
:::

::: proof
A valuation for the full set works on every finite subset. Conversely suppose $\Gamma$ is finitely satisfiable. We first show that for any variable $p$, at least one of $\Gamma\cup\{p\}$ and $\Gamma\cup\{\neg p\}$ is finitely satisfiable.

Otherwise there are finite $F,G\subseteq\Gamma$ such that $F\cup\{p\}$ and $G\cup\{\neg p\}$ are both unsatisfiable. Take a valuation satisfying the finite union $F\cup G$. If it makes $p$ true it satisfies the first impossible set, and if false it satisfies the second. This contradiction proves the claim.

Start with $\Gamma_0=\Gamma$. At stage $n$, add $p_n$ if doing so preserves finite satisfiability, and add $\neg p_n$ otherwise. Call the result $\Gamma_{n+1}$. By the claim each stage is finitely satisfiable. The added formula $p_n$ or $\neg p_n$ is called a **literal**. Define $v(p_n)$ to be the value specified by that literal. For a finite variable list, stop after its last member.

Take any $\phi\in\Gamma$. Because $\phi$ has finitely many variables, there is a stage by which all of them have been assigned. The finite set consisting of $\phi$ and just those chosen literals lies in that stage, so it has a satisfying valuation $w$. On every variable of $\phi$, $w$ agrees with $v$. Truth tables then give the same value for $\phi$ under both valuations. Hence $v$ satisfies each $\phi$ in $\Gamma$.
:::

The test “preserves finite satisfiability” can concern infinitely many finite subsets. The proof gives existence without promising a terminating test at each step. It proves compactness for the propositional setting above. Compactness for full first-order logic requires a further theorem.

This also connects to the distinction in Module 7. Every finite proof uses only finitely many premises. Here we have a corresponding **semantic** result for the countable propositional language. If $\Gamma\models\phi$, then $\Gamma\cup\{\neg\phi\}$ is unsatisfiable. By compactness some finite subset is already unsatisfiable. Keep its premises from $\Gamma$ in a finite set $F$ and include $\neg\phi$ even if it was absent. Then $F\cup\{\neg\phi\}$ is unsatisfiable, so $F\models\phi$.

## Colour a countable graph {#colouring}

Let $G=(V,E)$ be a countable undirected graph without loops and fix a positive integer $k$. Suppose **every finite induced subgraph** admits a proper colouring with the same palette $\{1,\ldots,k\}$. An induced subgraph on $W\subseteq V$ keeps all edges with both endpoints in $W$. We will construct a logical specification of proper colouring.

Use a variable $p_{v,i}$ meaning vertex $v$ has colour $i$. A countable list suffices because each vertex contributes just $k$ variables. Add the following three kinds of formulas.

1. For every vertex $v$, require $p_{v,1}\lor\cdots\lor p_{v,k}$.
2. For every $v$ and $1\le i<j\le k$, require $\neg p_{v,i}\lor\neg p_{v,j}$.
3. For every edge $\{u,v\}$ and colour $i$, require $\neg p_{u,i}\lor\neg p_{v,i}$.

A proper colouring makes all formulas true by marking just its chosen colours. Conversely the first two types give exactly one colour per vertex and the third forbids equal colours on an edge. Thus a satisfying valuation gives a proper colouring.

Take any finite collection of formulas. Only finitely many vertices occur. Colour the subgraph induced by those vertices using the hypothesis and extend the truth assignment arbitrarily elsewhere. This satisfies the chosen collection. Compactness gives one valuation for all the formulas and hence one colouring of $G$. The reverse implication follows by restriction. We have proved both directions.

::: compute Find a finite obstruction
Use exhaustive search on the cycle of length five. The colours in this code start at zero. Compare two colours, three colours and the path left after deleting the closing edge.
```python
from itertools import product

def first_colouring(n, edges, k):
    for values in product(range(k), repeat=n):
        if all(values[u] != values[v] for u, v in edges):
            return values
    return None

path = [(i, i+1) for i in range(4)]
cycle = path + [(4, 0)]
print(first_colouring(5, cycle, 2))
print(first_colouring(5, cycle, 3))
print(first_colouring(5, path, 2))
```
```output
None
(0, 1, 0, 1, 2)
(0, 1, 0, 1, 0)
```
The odd cycle already rules out a two-colouring of every graph that contains it. A successful search on one patch cannot certify that all finite patches are colourable. The proof needs the full finite-subgraph hypothesis.
:::

## Exercises {#exercises}

:::: exercise Count the constraints {#ex-8-1} ★
For a five-cycle and three colours, count the variables and the formulas of each kind.
::: solution
There are $5\cdot3=15$ variables and five at-least-one formulas. Each vertex has three unordered colour pairs, giving fifteen exclusion formulas. Each of five edges forbids three shared colours, giving fifteen more. The total is 35 formulas.
```check
from math import comb
same(5*3,15)
same(5+5*comb(3,2)+5*3,35)
```
:::
::::

:::: exercise Why a common palette matters {#ex-8-2} ★★
Find a countable graph whose every finite induced subgraph admits some finite colouring, but which has no colouring by any fixed finite number of colours.
::: solution nocheck
Take the complete graph on $\mathbb N$, with an edge between every two distinct points. Each finite subgraph can use one fresh colour per vertex. Given a proposed $k$, its first $k+1$ vertices form a clique demanding $k+1$ distinct colours. Thus no finite $k$ works for the whole graph.
:::
::::

:::: exercise A finite set of reasons {#ex-8-3} ★★★
For a countable propositional language, show that $\Gamma\models\phi$ implies $F\models\phi$ for some finite $F\subseteq\Gamma$.
::: solution nocheck
The set $\Gamma\cup\{\neg\phi\}$ is unsatisfiable. By the contrapositive of compactness some finite subset $H$ is already unsatisfiable. Take $F=H\cap\Gamma$. Then $F\cup\{\neg\phi\}$ contains $H$ and remains unsatisfiable, so every valuation satisfying $F$ satisfies $\phi$. This also handles the case where $H$ contains only premises.
:::
::::

## Check yourself {#quiz}

```quiz

? Where is finiteness of each formula used?
- [ ] To make the entire theory finite
- [x] To find a stage deciding all its variables
- [ ] To ensure that every variable occurs only once
> A single formula depends on finitely many choices even when the full set is infinite.

? Which constraint rules out two colours on one vertex?
- [ ] The edge constraints alone
- [ ] The at-least-one formula
- [x] The pairwise exclusion formulas at that vertex
> Each pair of true colour variables would falsify one exclusion.

? What follows if a countable graph has no proper three-colouring?
- [x] Some finite induced subgraph already has no such colouring
- [ ] The graph must be finite
- [ ] The graph contains a four-vertex clique
> This is the contrapositive of the project theorem. For a counterexample to the clique claim, add one central vertex adjacent to every vertex of a five-cycle. The centre uses one colour and the odd cycle cannot alternate between the remaining two. Yet a clique contains at most the centre and two adjacent cycle vertices.
```
