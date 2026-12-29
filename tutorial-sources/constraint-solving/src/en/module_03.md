---
title: How do we undo a failed booking?
part: 2
minutes: 50
needs: The two-period triangle from Module 2 and Python functions
lead: A room opens for one extra period. The tutor with the most flexibility gets the first choice and picks badly twice. Find both valid timetables without losing any options on the way back.
goals:
  - Partition completions by one choice
  - Use forward checking to detect a blocked neighbour
  - Restore domains between sibling branches
---

## Reset the rules for Saturday {#trial}

On Saturday A, B and C are independent one-period demonstrations for visitors. The binding tutor brings pre-folded pages. There is **no precedence rule**. All three need the same demonstration room, so each pair must have different times. Only the marbling tutor can stay late. Take $D_A=D_B=\{1,2\}$ and $D_C=\{1,2,3\}$. The [two-period triangle](module_02_EN.html#triangle) now has a third choice at one corner.

Choose C first. Each complete solution belongs to exactly one branch, according to its value of C. In the first branch try $C=1$. **Forward checking** removes values that conflict with this decision from every unassigned neighbour. A and B are both left with 2. Neither domain is empty yet. The next decision $A=2$ removes B’s only remaining value. We must undo the decisions that led here.

| Decision | Unassigned A | Unassigned B | Consequence |
| --- | --- | --- | --- |
| $C=1$ | $\{2\}$ | $\{2\}$ | A blocks B next |
| $C=2$ | $\{1\}$ | $\{1\}$ | Same failure in reverse |
| $C=3$ | $\{1,2\}$ | $\{1,2\}$ | Either order fits |

## A separate set of choices for each child {#restore}

**Backtracking** explores one decision to completion or failure, then returns to the parent and tries another. This implementation records assigned values in a new dictionary. The other dictionary holds only domains that are still open. Subtracting a singleton creates fresh sets for the child. Returning from the call restores the caller’s view automatically.

::: compute Log empty domains and enumerate every completion
```python
from itertools import product

start = {'C': {1, 2, 3}, 'A': {1, 2}, 'B': {1, 2}}

def search(open_domains, given):
    if not open_domains:
        yield tuple(given[x] for x in 'ABC')
        return
    x = next(iter(open_domains))
    for value in sorted(open_domains[x]):
        child = {y: values - {value}
                 for y, values in open_domains.items() if y != x}
        fixed = {**given, x: value}
        if all(child.values()):
            yield from search(child, fixed)
        else:
            print('blocked', fixed)

actual = list(search(start, {}))
expected = [row for row in product(*(sorted(start[x]) for x in 'ABC'))
            if len(set(row)) == 3]
print(actual)
assert sorted(actual) == expected
assert start['B'] == {1, 2}
```
```output
blocked {'C': 1, 'A': 2}
blocked {'C': 2, 'A': 1}
[(1, 2, 3), (2, 1, 3)]
```
The dictionary insertion order gives C, A, B. Output tuples always use A, B, C so different decision orders can be compared. The expression `all(child.values())` is true for an empty dictionary. That lets a successful final decision reach the base case. Here every remaining variable is a neighbour. On a sparse graph only filter the actual neighbours.
:::

## Why nothing goes missing {#proof}

On entry, each unassigned domain contains exactly the periods compatible with all earlier decisions. Removing the new booking preserves this property because the only constraints are pairwise inequalities. A leaf therefore satisfies every pair. Conversely, follow any true solution down the tree. Its next value is still present and choosing it cannot empty another domain, since that domain still contains the solution’s value. The recursion visits that leaf once. Depth is at most the number of variables.

Forward checking stops after the new assignment’s direct effects. Maintaining arc consistency after a decision would also revisit the A–B edge in the first branch and reject it before choosing A. That saves a decision, at the price of additional checks.

How much work can this save? With $n$ variables and at most $d$ choices each, an unpruned tree can have $d^n$ leaves. An empty domain after two decisions lets us skip a subtree with up to $d^{n-2}$ leaves. The saving depends on when the conflict appears. With no constraints and exactly $d$ values per variable, listing every solution still requires emitting all $d^n$ rows.

## Exercises {#exercises}

:::: exercise Count attempts {#ex-3-1} ★
How many times does the loop try a value over the full run, including failed decisions?
::: solution
There are three C trials. A gets one trial under C at 1, one under C at 2, and two under C at 3. B is reached twice with a single option each time. The total is nine.
```check
same(3+sum(len({1,2}-{i}) for i in (1,2,3))+sum(len({1,2}-{i,j}) for i in (1,2,3) for j in {1,2}-{i}),9)
```
:::
::::

:::: exercise Test a shallow copy {#ex-3-2} ★★
A colleague copies the outer dictionary and calls `discard(1)` on the copied B set. Which solution has become inaccessible through that shared set?
::: solution
The parent loses 1 from B too. The later branch with $C=3$ needs that value in $(2,1,3)$. Use fresh sets or record every deletion and undo it on return.
```check
same([row for row in [(1,2,3),(2,1,3)] if row[1] not in ({1,2}-{1})],[(2,1,3)])
```
:::
::::

:::: exercise Reopen the second room {#ex-3-3} ★★★
A and B may now overlap. Both must still avoid C. How many answers should a corrected search find?
::: solution
At $C=1$ both choose 2. At $C=2$ both choose 1. At $C=3$ they independently choose from two periods, giving four further rows. Remove the A–B edge to recover all six.
```check
same(sum(i!=k and j!=k for i in (1,2) for j in (1,2) for k in (1,2,3)),6)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why reject a child with an empty domain?
- [x] A required class has no legal period left.
- [ ] The room is open too long.
- [ ] Another branch was already tried.
> Every complete solution must schedule every class.

? When does forward checking first reject the branch starting with C at 1?
- [ ] Before assigning C
- [ ] Immediately after assigning C
- [x] After trying A at 2
> A and B both retain 2 until the second decision.

? Why branch on a single variable at each node?
- [ ] It forces a unique solution.
- [x] Its possible values partition the completions.
- [ ] It avoids all failed decisions.
> Every completion uses exactly one of those values.
```
