---
title: From a verifier to clauses
lead: A fixed machine checks a short certificate in polynomial time. How can a polynomial number of local Boolean constraints describe the entire check?
part: 2
minutes: 70
needs: Boolean gates, Turing machine configurations and polynomial reductions
goals:
  - Lay out a bounded computation in rows
  - Encode gates by clauses using fresh variables
  - Prove completeness without presuming a fast solver
---

## Which part is unknown? {#fixed}

To prove 3-SAT NP-hard, fix **any** language in NP and a deterministic polynomial-time verifier for it. Given input $x$ of length $n$, we construct a circuit whose only unknown inputs encode a certificate. If binary certificates have length at most $p(n)$, reserve $p(n)$ bits and a binary length field long enough to describe every length from zero to $p(n)$. Reject invalid lengths and run the verifier on the selected prefix. Thus the number of input wires is fixed even when valid certificate lengths vary.

Choose a fixed single-tape machine with a two-way infinite tape for this check. A fixed number of tapes can be represented by tracks and head markers. Scanning all occupied tracks to read and update marked cells costs at most linear work per simulated step in the length visited so far, keeping the total polynomial. Choose a polynomial $T(n)$ covering the check and initial encoding length. A halted machine repeats its final configuration.

## From time to a circuit {#rows}

Store one row per time from 0 through $T$. Reserve the initial tape segment plus $T+1$ blank cells on either side. Each cell stores its symbol and, only at the head, the current control state. The alphabet and states are fixed, so a constant number of bits suffices per cell. The initial row consists of constants determined by $x$ and the unknown bits for the certificate and its length.

One step can write only under the head and move it at most one cell. Consequently a cell’s next contents are a fixed function of itself and its two neighbours. Implement each output bit by a constant-size Boolean circuit, for instance by a disjunction over the local patterns making that bit true. Invalid neighbourhoods can receive arbitrary outputs because induction from the valid initial row excludes them. The extra boundary cells stay blank.

Test whether some last-row cell carries the accepting state by a tree of two-input OR gates combining the local tests. The $O(T)$ rows of $O(T)$ cells require $O(T^2)$ gates. Iterating over rows, columns and fixed gate templates writes the circuit in polynomial time, including the cost of gate numbers. Its output is 1 exactly on accepted certificates.

## Local equations in at most three literals per clause {#clauses}

Use two-input AND gates and unary NOT gates, expressing OR by De Morgan’s law. Give each gate output a fresh Boolean variable. For $z=a\land b$ use

$$
(\neg z\lor a)\land(\neg z\lor b)\land(z\lor\neg a\lor\neg b).
$$

The first two clauses enforce both inputs when z is true. The third forces z when both inputs hold. For $z=\neg a$ use $(z\lor a)\land(\neg z\lor\neg a)$. Fix constant wires by singleton clauses and demand the output with another singleton clause.

::: compute Check each local truth table
```python
from itertools import product
def accepts(bits, clauses):
    return all(any(bits[abs(i)-1] == (i>0) for i in clause)
               for clause in clauses)
both = [[-3,1],[-3,2],[3,-1,-2]]
negate = [[2,1],[-2,-1]]
for a,b,z in product([False,True],repeat=3):
    ok = accepts((a,b,z),both)
    assert ok == (z == (a and b))
    if ok:
        print(int(a), int(b), int(z))
for a,z in product([False,True],repeat=2):
    assert accepts((a,z),negate) == (z != a)
```
```output
0 0 0
0 1 0
1 0 0
1 1 1
```
:::

## Close the two implications {#result}

An accepted certificate extends to satisfying values for every wire by evaluating gates in order. Any satisfying assignment must follow those same gate equations and make the final output true, hence supplies an accepted certificate. The formula has only constantly many clauses per gate and each has at most three literals. This proves NP-hardness. A truth assignment is polynomially checkable, so 3-SAT is NP-complete. Together with the previous lesson the same holds for Independent Set. A polynomial-time solver for either would put every NP language in P. Whether such a solver exists remains unresolved by this construction.

## Exercises {#exercises}

:::: exercise A missing direction {#ex-4-1} ★
Drop the third AND clause. Which wrong output becomes possible?
::: solution nocheck
With both inputs true, $z=0$ satisfies the first two clauses. The implication from true inputs to true output is lost.
:::
::::

:::: exercise Count constraints {#ex-4-2} ★★
For 12 AND and 7 NOT gates, with no constants and one demanded output, how many clauses are emitted?
::: solution
Three per AND, two per NOT and one for the output give $36+14+1=51$.
```check
same(12*3+7*2+1,51)
```
:::
::::

:::: exercise Why local checks suffice {#ex-4-3} ★★★
Could a satisfying assignment encode an impossible configuration with two heads?
::: solution nocheck
The initial encoding permits one head. If the current row is legal, every next cell is forced by the gate equations and equals the true successor cell. A legal machine step preserves one head. Induction excludes a first invalid row.
:::
::::

## Check yourself {#quiz}

```quiz
? For fixed $x$, which part of the circuit input is free to vary?
- [ ] Machine transition rules
- [x] The certificate and its length field
- [ ] Time bound
> The machine and bound are fixed by the construction.

? Which property bounds the neighbourhood size?
- [ ] All inputs are short.
- [ ] The machine accepts.
- [x] Head motion is local.
> Only the cell and its immediate neighbours can affect one update.

? What does the final singleton clause enforce?
- [x] Acceptance
- [ ] Uniqueness of the certificate
- [ ] Rejection
> Without it the equations could also describe a rejecting computation.
```
