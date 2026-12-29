---
title: Project — a test suite with a budget
lead: Choose a small set of tests covering all listed requirements. Report what a witness proves and when a cheaper suite is impossible.
part: 3
minutes: 80
needs: Polynomial reductions, set operations and Python combinations
goals:
  - Formulate a coverage decision problem
  - Prove NP-completeness by translating vertex covers
  - Compare a greedy solution with certified lower and upper bounds
---

## Distinguish coverage from correctness {#contract}

A team has a finite set $U$ of requirements and measured coverage sets $S_1,\ldots,S_m\subseteq U$ for candidate tests. Assume the sets are listed explicitly, the budget $k$ is a nonnegative integer and each test costs one unit. Coverage is fixed. The **Set Cover** decision asks if some set of at most $k$ indices has union $U$. Covering a requirement means the listed test exercised it. The model makes no claim that the requirement is correct or the software free of errors.

A certificate lists distinct valid indices, at most $\min(k,m)$ of them. Compute their union and compare it with the explicit universe. Both the certificate length and verification time are polynomial even when the binary budget is huge.

## Turn edges into requirements {#reduction}

Given a Vertex Cover instance, make one requirement per edge and one test per vertex. The test covers exactly the edges incident to that vertex. Keep the budget unchanged. Every vertex cover gives tests covering all edges, and every selected family covering all requirements names vertices touching every edge. In a simple graph the lists contain exactly two memberships per edge. Map malformed inputs to a fixed no instance, such as one requirement covered by two tests with budget zero. The transformation is polynomial, proving NP-hardness even in this restricted case. With the verifier we have NP-completeness of the general decision problem.

## When the largest first gain is misleading {#audit}

Label six requirements 1 through 6. Test A covers 1, 2, 3 and 4. B covers 1, 2 and 5. C covers 3, 4 and 6. Greedily taking the most uncovered requirements picks A first. Requirements 5 and 6 then force B and C separately. Choosing B and C from the start already covers all six.

::: compute Check candidate identifiers as well as the union
```python
from itertools import combinations
def verify(u,sets,k,ids):
    if not isinstance(ids, (list, tuple)):
        return False
    if len(ids)>k or any(type(i) is not int for i in ids):
        return False
    if len(set(ids))!=len(ids):
        return False
    if any(i<0 or i>=len(sets) for i in ids):
        return False
    return set().union(*(sets[i] for i in ids)) == u
def greedy(u,sets):
    left,ids = u.copy(),[]
    while left:
        gain,i = max(((len(s & left),i) for i,s in enumerate(sets)),
                     default=(0,None))
        if gain == 0:
            return None
        ids.append(i)
        left -= sets[i]
    return ids
def optimum(u,sets):
    for k in range(len(sets)+1):
        for ids in combinations(range(len(sets)),k):
            if verify(u,sets,k,ids):
                return ids
u = set(range(1,7))
tests = [{1,2,3,4},{1,2,5},{3,4,6}]
plan = greedy(u,tests)
exact = optimum(u,tests)
print(plan,exact)
print(verify(u,tests,2,plan),verify(u,tests,2,exact))
assert not verify(u,tests,3,[1,2,2])
assert not verify(u,tests,2,[1.0,2])
assert not verify(u,tests,2,[-2,-1])
assert verify(set(),[],0,[])
assert optimum(set(),[]) == ()
assert optimum(u,tests[:2]) is None
assert not verify(u,tests[:2],2,greedy(u,tests[:2]))
```
```output
[0, 2, 1] (1, 2)
False True
```
:::

Indices start at zero. The verifier expects a list or tuple of indices. If a search returns `None`, verification fails. For an empty universe, an empty list or tuple is a valid certificate. Equal gains favour larger indices because Python compares tuples lexicographically. The exhaustive search stops at the first feasible size. At most $2^m$ subsets are considered, so reserve this comparison for small cases.

## Certify the gap {#report}

A feasible suite gives an upper bound on minimum size. For a lower bound find requirements that no single test can cover in pairs. Each of them requires its own selected test. Here 5 and 6 give a lower bound of two. Since B and C achieve two, they are provably optimal. A greedy failure at budget two alone would give the wrong verdict.

Submit three instances, including one with a requirement that no candidate covers, one where greedy is optimal and one where it is suboptimal. For each feasible instance, report the chosen indices, a verification result and a lower-bound witness. For the infeasible one, identify a requirement absent from the union of all candidates. Test empty inputs, duplicate test sets, duplicate indices and a budget larger than the candidate count. Explain why measuring an exponential search on ten candidates gives no general polynomial guarantee.

## Exercises {#exercises}

:::: exercise Enumeration {#ex-7-1} ★
With three candidates, how many subsets has the search examined by the end of size two if none succeeds?
::: solution
There is one empty subset, three singletons and three pairs. The sum is seven.
```check
same(1+3+3,7)
```
:::
::::

:::: exercise A missing requirement {#ex-7-2} ★★
Remove C from the example. Can a larger budget restore feasibility?
::: solution nocheck
No. Only C covers 6. Even the union of all remaining sets omits it, so no subfamily suffices.
:::
::::

:::: exercise A lower bound that is not tight {#ex-7-3} ★★★
Give an instance where the best pairwise-incompatible requirement bound is one but the optimum is two.
::: solution nocheck
Take $U=\{1,2,3\}$ and all three two-element subsets as tests. Every pair co-occurs, so the witness can contain only one requirement. One test misses a requirement and any two cover all three.
:::
::::

## Check yourself {#quiz}

```quiz
? Which direction proves the required hardness?
- [ ] Set Cover to Vertex Cover
- [ ] Set Cover to itself
- [x] Vertex Cover to Set Cover
> A solver for the target could then decide the known hard source.

? What does a verified suite of size four establish?
- [x] An upper bound of four
- [ ] A lower bound of four
- [ ] Optimality
> A smaller feasible suite may exist.

? When can the greedy loop safely declare the instance impossible regardless of budget?
- [ ] After its first tie
- [x] When requirements remain and no test adds coverage
- [ ] Whenever it exceeds the budget
> In that case even the full family misses a requirement.
```
