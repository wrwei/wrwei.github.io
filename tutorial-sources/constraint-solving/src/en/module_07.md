---
title: Project — publish the studio’s open day
part: 3
minutes: 85
needs: Propagation, backtracking, global constraints and penalties from Modules 1–6
lead: The gallery and the teaching room share one tutor. Produce a timetable, prove its score and explain how two harmless-looking changes can cancel the entire event.
goals:
  - Translate a booking brief into domains and separate constraint scopes
  - Build a solver and audit every solution with a second representation
  - Explain infeasibility and give a minimal repair for a changed request
---

## Read the final brief {#project}

The open day is a new instance with four numbered periods. The **teaching room** hosts one demonstration each of folding A, binding B, marbling C and stamping D. They each take a whole period and the room holds one class at a time. The **gallery** hosts one exhibition E lasting one period. The folding group must attend A, B and E in that strict order. Its members need no free period between sessions. The stamping tutor also presents the exhibition. C has its own tutor and visitors and may coincide with E. No other conflict applies.

| Event | Available periods | Preferred period | Points if missed |
| --- | --- | --- | --- |
| A | 1, 2, 3 | 1 | 2 |
| B | 1, 2, 3 | 2 | 1 |
| C | 1, 2, 3, 4 | None | 0 |
| D | 1, 2, 3, 4 | 3 | 3 |
| E | 3, 4 | 3 | 1 |

Before reading the solution, prepare a room-by-period timetable and a penalty breakdown. Include every tied optimum. Then test two changes separately and together. In the first, C’s tutor must leave after period 3. In the second, the gallery is available only in period 4. For each version record the number of feasible schedules. If there are none, give an explanation that the organiser can check by hand.

## Keep the scopes separate {#model}

Put $\operatorname{AllDifferent}(A,B,C,D)$ on the teaching room. Add $A<B$, $B<E$ and $D\ne E$. The last rule concerns the shared tutor. Adding E to the room constraint would demand five different periods. Omitting the tutor rule would wrongly permit D to overlap the exhibition. Try to reject the tuple $(1,2,4,3,3)$ for precisely that reason. All tuples in this lesson use the order A, B, C, D, E.

For a tiny instance we can store allowed tuples for each rule separately. A revision keeps rows consistent with the current domains, then projects the surviving rows onto each variable in that rule. Repeat sweeps until no domain changes. Split a nonsingleton domain of minimum size and repeat propagation for each choice. We need counts of **all** feasible schedules, so postpone ranking until enumeration finishes.

## Compare two independent enumerations {#audit}

::: compute Audit the full set before reporting a winner
```python
from itertools import permutations, product

slots = range(1, 5)
before = [(i, j) for i in slots for j in slots if i < j]
tables = [('ABCD', list(permutations(slots))), ('AB', before), ('BE', before),
          ('DE', list(permutations(slots, 2)))]

def solve(dom):
    while True:
        changed = False
        for scope, allowed in tables:
            live = [row for row in allowed
                    if all(v in dom[x] for x, v in zip(scope, row))]
            if not live:
                return
            for i, x in enumerate(scope):
                kept = {row[i] for row in live}
                if kept != dom[x]:
                    dom[x] = kept
                    changed = True
        if not changed:
            break
    free = [x for x in dom if len(dom[x]) > 1]
    if not free:
        yield tuple(next(iter(dom[x])) for x in 'ABCDE')
        return
    x = min(free, key=lambda y: (len(dom[y]), y))
    for v in sorted(dom[x]):
        yield from solve({**dom, x: {v}})

def points(row):
    wishes = [(1, 2), (2, 1), (None, 0), (3, 3), (3, 1)]
    return sum(w for v, (goal, w) in zip(row, wishes) if v != goal)

def review(last_c, first_e):
    domains = dict(A={1,2,3}, B={1,2,3}, C=set(range(1, last_c+1)),
                   D=set(slots), E=set(range(first_e, 5)))
    found = list(solve(domains))
    audit = {}
    for a,b,c,d,e in product(slots, repeat=5):
        if not (a < b < e and c <= last_c and e >= first_e and d != e):
            continue
        if sorted((a,b,c,d)) != list(slots):
            continue
        audit[a,b,c,d,e] = 2*(a != 1) + (b != 2) + 3*(d != 3) + (e != 3)
    assert len(found) == len(audit)
    assert {row: points(row) for row in found} == audit
    if not found:
        return 0, None, []
    best = min(map(points, found))
    return len(found), best, sorted(row for row in found if points(row) == best)

for limits in [(4,3), (3,3), (4,4), (3,4)]:
    print(limits, review(*limits))
```
```output
(4, 3) (4, 1, [(1, 2, 4, 3, 4)])
(3, 3) (1, 3, [(1, 2, 3, 4, 3)])
(4, 4) (3, 1, [(1, 2, 4, 3, 4)])
(3, 4) (0, None, [])
```
Each line starts with C’s last and E’s first available period. The result gives the solution count, best score and all winners. The audit loops over $4^5=1024$ assignments and tests room occupancy by sorting. Strict order with E at most 4 automatically keeps A and B out of period 4. Comparing both the dictionary and the count catches duplicate emissions as well as missing rows and scoring mistakes.
:::

## Publish the timetable and proof {#deliver}

| Room | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Teaching room | A | B | D | C |
| Gallery | Free | Free | Free | E |

Only E misses its preference, costing one point. A zero-point schedule would require both D and E in period 3, impossible for their shared tutor. This proves optimality independently of the enumeration. At cost one, D must still take 3, forcing E to 4. All other preferences must then hold. The remaining room cell is C’s, proving uniqueness.

At the exhibition time the teaching room always contains one class. A and B are already over. D’s tutor is in the gallery. Hence **C and E must coincide**. The two changes together make this impossible. Restoring either C’s period 4 or the gallery’s period 3 suffices, as the two middle trials demonstrate. Report both repairs with their scores. The organiser can decide which single availability restriction to revisit.

## Exercises {#exercises}

:::: exercise Check a near miss {#ex-7-1} ★
Why should the audit reject $(1,2,4,3,3)$ even though the preferences are all met?
::: solution
The teaching room order is valid and the group attends in sequence. But D and E both require the stamping tutor in period 3, breaking $D\ne E$. A zero score cannot repair that collision.
```check
same([(i<j<e, len({i,j,k,h})==4, h!=e) for i,j,k,h,e in [(1,2,4,3,3)]],[(True,True,False)])
```
:::
::::

:::: exercise Count without a program {#ex-7-2} ★★
Derive the original number of solutions from the exhibition period alone.
::: solution
When E is 3, A and B must be 1 and 2 in that order. When E is 4, choose two of the three earlier periods and put the smaller first. In both cases C takes E’s time and D the leftover time. This gives $1+3=4$.
```check
same(sum(i<j<e for e in (3,4) for i in (1,2,3) for j in (1,2,3)),4)
```
:::
::::

:::: exercise Reprice the exhibition {#ex-7-3} ★★★
In the original brief raise E’s penalty from 1 to 3. What is the best score now and which schedules attain it?
::: solution
At least one of D and E must miss period 3, costing at least three points. A and B must get their preferred times to attain that bound. The schedules $(1,2,4,3,4)$ and $(1,2,3,4,3)$ both do so. Every other row adds a penalty for B.
```check
same(sorted((2*(i!=1)+(j!=2)+3*(d!=3)+3*(e!=3),(i,j,e,d,e)) for i in (1,2) for j in (2,3) for e in (3,4) for d in range(1,5) if i<j<e and len({i,j,e,d})==4)[:3],[(3,(1,2,3,4,3)),(3,(1,2,4,3,4)),(7,(1,3,4,2,4))])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why leave E outside the room constraint?
- [ ] It takes no time.
- [x] It uses the gallery.
- [ ] It has no tutor.
> The gallery is separate, while the tutor still needs a conflict rule.

? What proves that one point is optimal?
- [x] A one-point witness and a conflict ruling out zero
- [ ] The order in which the solver branches
- [ ] One successful run with no comparison
> The witness and lower bound agree.

? Why do the two changes fail together?
- [ ] The exhibition needs the teaching room.
- [ ] All missed preferences become forbidden.
- [x] C must run during E but loses that period.
> The other three teaching-room classes are excluded from E’s period.
```
