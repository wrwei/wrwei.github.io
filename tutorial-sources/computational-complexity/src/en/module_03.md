---
title: Polynomial reductions and the direction of implication
lead: Turn a collection of clauses into a graph so that choosing compatible vertices is equivalent to satisfying the clauses.
part: 2
minutes: 60
needs: Boolean formulas, graphs and polynomial-time verification
goals:
  - State a many-one reduction with both directions
  - Translate a satisfying assignment into an independent set and back
  - Bound the length and time of a composed construction
---

## Which solver would help? {#arrow}

Write $A\le_p B$ when a total polynomial-time function $f$ satisfies $x\in A\iff f(x)\in B$. A decider for B could solve A by translating first and then using the answer unchanged. If translation takes time $p(N)$, it can write at most $p(N)$ symbols in a sequential model. A B solver with nondecreasing polynomial bound $q$ thus gives cost at most $p(N)+q(p(N))$, again a polynomial.

A language B is **NP-hard** if every language in NP reduces to it this way. It is **NP-complete** if it is also in NP. To transfer hardness from A to B, reduce A to B. Membership of B in NP needs its own justification.

## One vertex for each occurrence {#clauses}

A literal is a Boolean variable or its negation. A clause is a disjunction of literals. Here **3-SAT** asks whether a conjunction of clauses, each with one to three literals, has an assignment making every clause true. An **independent set** in an undirected graph contains no adjacent pair. The graph decision problem asks whether one of size at least $k$ exists.

For $m$ clauses make one vertex per literal occurrence, join every pair within a clause and join complementary literals across clauses. Set $k=m$. A satisfying assignment lets us select a true literal per clause. No two can be complementary, so this gives an independent set. Conversely, the edges within clauses limit any independent set to at most one vertex per clause. An independent set of size at least $m$ therefore picks exactly one per clause. Set the selected literals to true. This is consistent because complementary choices are adjacent and cannot both be selected. Give all remaining variables arbitrary values.

::: compute Compare satisfiability and independent set by exhaustive search
```python
from itertools import combinations, product
def translate(clauses):
    v = [(i,x) for i,c in enumerate(clauses) for x in c]
    e = {(a,b) for a,b in combinations(range(len(v)),2)
         if v[a][0] == v[b][0] or v[a][1] == -v[b][1]}
    return v,e
def satisfiable(clauses):
    variables = sorted({abs(x) for c in clauses for x in c})
    for values in product([False, True], repeat=len(variables)):
        bits = dict(zip(variables, values))
        if all(any(bits[abs(x)] == (x > 0) for x in c) for c in clauses):
            return True
    return False
for clauses in [[[1,2],[-1,2],[-2,1]], [[1],[-1]]]:
    v,e = translate(clauses)
    choice = next((s for s in combinations(range(len(v)),len(clauses))
                   if not e.intersection(combinations(s,2))), None)
    print(v, len(e), choice)
    assert satisfiable(clauses) == (choice is not None)
```
```output
[(0, 1), (0, 2), (1, -1), (1, 2), (2, -2), (2, 1)] 7 (0, 3, 5)
[(0, 1), (1, -1)] 1 None
```
:::

Positive integers encode variables and negative integers their negations. In the first formula selecting the first literal, then the second and then the second gives $x_1,x_2,x_1$. Setting both variables true satisfies all three clauses. Vertices are identified by list position, so even identical literals in the same clause remain distinct. In the second formula both singleton clauses are forced and their vertices conflict.

## Count the output {#finish}

There are at most $3m$ vertices. Testing all pairs takes polynomial time, even accounting for the bits in the variable names. Malformed source inputs can be mapped to an empty graph with threshold 1. To verify an independent set, check the list length, vertex identities, distinctness and absence of edges within it. Thus the graph problem is in NP. The next lesson supplies the remaining premise for completeness, the hardness of 3-SAT.

## Exercises {#exercises}

:::: exercise Number of pairs {#ex-3-1} ★
For four clauses of three literals, how many unordered pairs might we test?
::: solution
There are 12 vertices. Each has 11 other vertices and each pair is counted twice, giving 66.
```check
same(12*11//2,66)
```
:::
::::

:::: exercise Leave out one edge type {#ex-3-2} ★★
What fails if we omit all cross-clause edges?
::: solution nocheck
The unsatisfiable formula $(x)\land(\neg x)$ maps to two isolated vertices with threshold 2. The graph answer is yes, so the reverse implication fails.
:::
::::

:::: exercise Vertex covers {#ex-3-3} ★★★
A vertex cover is a set of vertices containing at least one endpoint of each edge. Reduce independent set to existence of a cover of size at most a given bound for $0\le k\le n$.
::: solution nocheck
Use the same graph with bound $n-k$. A set contains no complete edge exactly when every edge has at least one endpoint outside it. Taking complements gives both directions and swaps the inequalities. To handle a threshold above $n$ or a malformed source string, output a fixed no instance, such as a single edge with cover budget zero.
:::
::::

## Check yourself {#quiz}

```quiz
? If $A\le_p B$ and B is in P, what follows?
- [ ] B is empty.
- [ ] A is finite.
- [x] A is in P.
> Translate, then run the solver for B.

? Why join vertices in a clause?
- [ ] To forbid every literal
- [x] To permit at most one choice
- [ ] To merge variables
> Adjacent vertices cannot coexist in an independent set.

? What else does NP-completeness require after NP-hardness?
- [x] Membership in NP
- [ ] A greedy algorithm
- [ ] A unique witness
> Hardness alone supplies no short verifier certificate.
```
