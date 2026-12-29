---
title: Diagonal arguments and the halting problem
part: 2
minutes: 65
needs: Recognisability, machine descriptions and proof by contradiction
lead: A predictor promises to decide whether any machine will stop. Give it a precise contract and construct a machine that contradicts it.
goals:
  - Use a diagonal construction to exhibit a language with no recogniser
  - Prove undecidability of the halting problem with a valid machine input
  - Determine which side of halting is recognisable
---

## A table that cannot contain every answer {#diagonal}

List all binary words by length and then lexicographically, starting with $w_0=\varepsilon$. Use the same list for row labels and column labels. Row $i$ treats $w_i$ as a machine description. If it is invalid, substitute a fixed machine that immediately rejects. Column $j$ is the ordinary input $w_j$. Define

$$
a_{ij}=\begin{cases}1&\text{if machine }i\text{ accepts }w_j,\\0&\text{otherwise.}\end{cases}
$$

Both rejection and running forever give the entry 0. The table is a mathematical definition. We have yet to establish whether its entries can be computed. Form the language $D=\{w_i:a_{ii}=0\}$.

::: theorem The opposite diagonal has no recogniser
No Turing machine recognises $D$.
:::

::: proof
If some machine recognised $D$, a valid description of it would occur in a row $k$. On input $w_k$ the machine would have to accept exactly when $w_k\in D$, that is, exactly when $a_{kk}=0$. Its acceptance is the statement $a_{kk}=1$. Neither possible value works.
:::

Compare [Cantor’s diagonal construction](../set-theory-logic/module_03_EN.html). Here we use the actual descriptions as inputs, so the complementary language is recognisable. Check the syntax, reject invalid descriptions and simulate the described machine on its own description. Accept if the simulation accepts.

::: compute Flip a finite diagonal
The following rows are terminating predicates on four words. Locate the exact column witnessing each difference.
```python
words = ['', '0', '1', '00']
tests = [lambda w: True, lambda w: w.endswith('0'),
         lambda w: len(w) % 2 == 0, lambda w: w == '1']
rows = [[int(test(w)) for w in words] for test in tests]
new = [1 - row[i] for i, row in enumerate(rows)]
for i, row in enumerate(rows):
    print(row, 'differs at', repr(words[i]))
    assert row[i] != new[i]
print('new', new)
```
```output
[1, 1, 1, 1] differs at ''
[0, 1, 0, 1] differs at '0'
[1, 0, 0, 1] differs at '1'
[0, 0, 1, 0] differs at '00'
new [0, 0, 1, 1]
```
A fifth predicate can implement the new four entries by a lookup. The infinite proof works because every candidate recogniser already has a row and its own column.
:::

## Halting is a different question {#halting}

Let $H=\{\langle M,w\rangle:M\text{ halts on }w\}$. Both accepting and rejecting halts count. Invalid encodings lie outside $H$. The universal simulator recognises $H$ by accepting as soon as the simulated machine halts, whichever outcome it reports.

Suppose a total decider $P$ for $H$ exists. Define a machine $K$ with one input $x$.

1. Reject an invalid description. Otherwise use [the pairing rule](module_05_EN.html#encoding) to construct $\langle x,x\rangle$.
2. Run $P$ on that pair. If it answers yes, move right forever. If it answers no, halt and accept.

Because $P$ was assumed to be a machine, these finitely specified instructions give a machine, with some valid description $k=\langle K\rangle$. It does not have to manufacture its own description. We supply $k$ as an ordinary input from outside.

| Prediction for $\langle k,k\rangle$ | Behaviour of $K$ on $k$ |
| --- | --- |
| Halts | Runs forever |
| Runs forever | Halts |

Both predictions are false and $P$ must return one of them. Thus $H$ is undecidable. Its complement cannot be recognisable, since [the two-recogniser theorem](module_04_EN.html#complement) would then give a decider.

The quantifiers matter. The proof rules out one terminating procedure correct on every pair. It leaves room for proofs about specific machines, restricted models and finite horizons. You already proved termination for a particular tape machine in [Module 3](module_03_EN.html#proof).

## Exercises {#exercises}

:::: exercise Finite data {#ex-6-1} ★
How many different Boolean rows are possible on four inputs? Must all of them differ from the new row?
::: solution
There are $2^4=16$ rows. The new row differs from the four chosen rows, and is itself one of the sixteen.
```check
same(2**4,16)
```
:::
::::

:::: exercise Predicting acceptance {#ex-6-2} ★★
Can a decider for $A=\{\langle M,w\rangle:M\text{ accepts }w\}$ exist?
::: solution nocheck
No. Given a description $x$, accept immediately if invalid, otherwise run the proposed decider on $\langle x,x\rangle$ and flip the result. This would decide $D$, which has no recogniser.
:::
::::

:::: exercise A stopping guarantee {#ex-6-3} ★★★
Suppose a computable function $b(n)$ bounds the steps of every halting run whose encoded pair has length $n$. Derive a contradiction.
::: solution nocheck
Reject malformed inputs. On a valid pair compute $b(n)$ and simulate for that many steps. A halt gives yes. By the proposed guarantee failure to halt by then gives no. This would decide $H$.
:::
::::

## Check yourself {#quiz}

```quiz
? What does zero in the diagonal table mean?
- [ ] The machine must reject this input.
- [ ] The machine must run forever.
- [x] The machine never accepts this input.
> Rejection and divergence both give zero.

? How does K get its description in the contradictory run?
- [ ] It has to predict its own future.
- [x] It is supplied as input.
- [ ] Every machine starts with its description on a second tape.
> The assumed guarantee includes that particular ordinary input.

? Which language has a recogniser?
- [x] $H$
- [ ] $\overline H$
- [ ] $D$
> Simulate until either kind of halt occurs.
```
