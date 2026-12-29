---
title: Project — a proof checker with counterexamples
part: 3
minutes: 100
needs: Modules 3–5, Boolean truth tables, recursion and Python tuples
lead: A colleague claims a propositional rule is valid. Ask for a proof you can replay or an assignment you can evaluate, then deliberately remove part of the evidence.
goals:
  - Specify certificates for successful and failed claims
  - Implement and justify a small proof checker
  - Test the checker with damaged proofs and an independent truth table
---

## Two claims about a switch {#brief}

A device has passed a test in at least one of two modes. Let $P$ and $Q$ denote passing in the first and second modes respectively. Two implications state that passing the test in either mode suffices to establish readiness $R$. A reviewer asks whether one implication alone would do. Formalise the two sequents as

$$
\begin{aligned}
P\lor Q,\ P\to R,\ Q\to R&\Rightarrow R,\\
P\lor Q,\ P\to R&\Rightarrow R.
\end{aligned}
$$

Here $P,Q$ mean that a test passed in the indicated mode. More than one mode can pass. The first claim is a form of proof by cases. The second fails if only $Q$ holds and $R$ is false. We want the same tool to justify both answers.

## What must a checker trust? {#contract}

Take a well-formed propositional sequent as given. Use the formula representation of [Module 4](module_04_EN.html#diagnosis). For a successful proof the certificate is a finite tree. Each node stores its rule name followed by an ordered tuple of child trees. To keep certificates small, use the same fixed choice of principal occurrence at every step. Recompute the subgoals from the **requested goal**. No node gets to choose which subgoal it claims to prove.

A failed claim has a different certificate. Give the set of true atom names. Evaluate the original formulas by Boolean recursion, treating all other atoms as false. Accept this evidence only if every original premise holds and every original conclusion fails. This check needs no record of the search.

::: theorem Why replay works
Assume the rule table implements $G$ exactly and the certificate is a finite tree. If replay accepts a proof certificate, the requested sequent is valid.
:::

::: proof
We prove the stronger claim that every accepted certificate yields a derivation in $G$ of its requested sequent. Induct on the certificate. A leaf can pass only by the initial rule. The checker rejects an open leaf even though it too has zero children. At an internal node the rule and the exact number of children must match the recomputed step. The induction hypothesis gives derivations of all required premises in the required order, so the recorded rule gives a derivation of the requested sequent. Soundness of $G$ gives validity.
:::

The claim concerns certificates in this format. A different, mathematically valid order of rule applications may fail replay. The completeness proof in Module 4 shows that our fixed strategy suffices to generate a certificate for every valid sequent.

## Build and challenge the checker {#project}

::: compute Remove the last branch
The script includes the rule table so that it can run on its own. The generator returns a proof tree or a set. The replay function calls the rule table but never calls the generator. A separate truth evaluator checks counterexamples and tests all formulas with up to two binary connectives over $P,Q,\bot$.
```python
from itertools import product

def split(goal):
    left, right = goal
    if '#' in left or set(left) & set(right):
        return 'closed', []
    for side, formulas in enumerate(goal):
        for i, f in enumerate(formulas):
            if isinstance(f, str) and f != '#':
                continue
            rest = formulas[:i] + formulas[i+1:]
            L, R = (rest, right) if side == 0 else (left, rest)

            def child(ls=(), rs=()):
                return L + ls, R + rs

            if f == '#':
                return 'bot-R', [child()]
            op, a, b = f
            tag = op + ('L' if side == 0 else 'R')
            if op == '&':
                parts = [child((a,b))] if side == 0 else [
                    child(rs=(a,)), child(rs=(b,))]
            elif op == '|':
                parts = [child((a,)), child((b,))] if side == 0 else [
                    child(rs=(a,b))]
            else:
                assert op == '>'
                parts = [child(rs=(a,)), child((b,))] if side == 0 else [
                    child((a,), (b,))]
            return tag, parts
    return 'open', []

def generate(goal):
    tag, subgoals = split(goal)
    if tag == 'open':
        return set(goal[0])
    children = []
    for sub in subgoals:
        cert = generate(sub)
        if isinstance(cert, set):
            return cert
        children.append(cert)
    return tag, tuple(children)

def replay(goal, tree):
    if not isinstance(tree, tuple) or len(tree) != 2:
        return False
    tag, subgoals = split(goal)
    name, parts = tree
    if tag == 'open' or tag != name or not isinstance(parts, tuple):
        return False
    return len(parts) == len(subgoals) and all(
        replay(sub, part) for sub, part in zip(subgoals, parts))

def holds(f, model):
    if isinstance(f, str):
        return f != '#' and f in model
    op, a, b = f
    x, y = holds(a,model), holds(b,model)
    return {'&': x and y, '|': x or y, '>': not x or y}[op]

def refutes(goal, model):
    L, R = goal
    return all(holds(a,model) for a in L) and not any(holds(b,model) for b in R)

premises = (('|','P','Q'), ('>','P','R'), ('>','Q','R'))
one, two = (premises, ('R',)), (premises[:-1], ('R',))
proof, model = generate(one), generate(two)
damaged = proof[0], proof[1][:-1]
print('proof', replay(one, proof), 'damaged', replay(one, damaged))
print('counterexample', sorted(model), refutes(two, model))
assert not replay(((),('P',)), ('closed', ()))

levels = [['P','Q','#']]
models = [set(), {'P'}, {'Q'}, {'P','Q'}]
for n in [1, 2]:
    levels.append([(op,a,b) for j in range(n)
                   for op,a,b in product('&|>', levels[j], levels[n-1-j])])
for level in levels:
    for f in level:
        goal = (), (f,)
        certificate = generate(goal)
        failed = any(refutes(goal,m) for m in models)
        assert isinstance(certificate,set) == failed
        if failed:
            assert refutes(goal,certificate)
        else:
            assert replay(goal,certificate)
print('tested', sum(map(len,levels)))
```
```output
proof True damaged False
counterexample ['Q'] True
tested 516
```
:::

The first proof starts with a branching rule. Removing the last branch must fail even if every remaining subtree is correct. In particular, checking only pairs produced by ```zip``` would silently skip a missing branch without the length test. The second answer can be verified simply by substituting the reported truth values into the original sequent.

## What to submit {#report}

Give a hand derivation of the first claim and a truth assignment refuting the second. Include a trace of one rejected certificate. Add tests that replace a rule name, add an extra child and falsely identify an open leaf as a closed one. Finally write down which functions are shared between generation and checking. Explain how a faulty rule table could fool both, and what the independent Boolean tests establish for their finite test domain.

## Exercises {#exercises}

:::: exercise Count the formulas {#ex-8-1} ★
How many formulas with exactly two binary connectives occur in the test? What total is printed?
::: solution
There are two ordered tree shapes, three choices for each of two connectives and three choices for each of three leaves. This gives $2\cdot3^2\cdot3^3=486$. Including three leaves and $3^3=27$ one-connective formulas gives $516$.
```check
same(2*3**2*3**3,486)
same(486+27+3,516)
```
:::
::::

:::: exercise The missing branch {#ex-8-2} ★★
Give an invalid sequent for which checking only the first child of a branching rule could falsely succeed.
::: solution nocheck
$P\Rightarrow P\land Q$ branches into $P\Rightarrow P$ and $P\Rightarrow Q$. The first child closes, so deleting the second could fool a checker that accepts incomplete lists of children. Assign $P$ true and $Q$ false to verify the failure.
:::
::::

:::: exercise Shared mistakes {#ex-8-3} ★★★
Suppose the rule table treats a right-hand conjunction as if it were a right-hand disjunction. Give a formula in the tested family that exposes the error.
::: solution nocheck
Take $P\to(P\land Q)$. The faulty step turns $P\Rightarrow P\land Q$ into $P\Rightarrow P,Q$, which closes. The shared checker could accept the proof. The truth table at $P$ true and $Q$ false contradicts the reported result.
:::
::::

## Check yourself {#quiz}

```quiz
? What does the checker recompute from the goal?
- [ ] A list of all possible proof trees.
- [x] The rule and the required subgoals.
- [ ] Only the number of atom names.
> It must verify the exact obligations attached to each child.

? Why is an open leaf rejected?
- [x] There is no initial rule justifying it.
- [ ] It contains too many connectives.
- [ ] Every leaf must have at least one child.
> Absence of children alone does not establish an initial sequent.

? What does successful testing of this finite family establish?
- [ ] The implementation works on every possible input.
- [ ] The rule table is independent of replay.
- [x] The computed results agree with Boolean evaluation on that family.
> An unrestricted correctness claim needs an argument covering arbitrary formulas.
```
