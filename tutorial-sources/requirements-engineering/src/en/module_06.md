---
title: Which evidence expires after a change?
part: 3
minutes: 55
needs: Timed batches and test oracles from Modules 4 and 5
lead: The lecturer asks for directions in 1,800 ms. A green result still points to the old two-second limit. Trace what needs review before approving a change.
goals:
  - Build typed links from source needs to evidence
  - Identify gaps in both directions
  - Propagate change impact without declaring every result false
---

## Give each link a meaning {#baseline}

A **baseline** records the approved versions of requirements, definitions, test procedures and relevant configurations. Traceability lets us move from a need to its evidence and from a test back to the decision that justifies it. Preserve the reason for each link. A requirement refines a need, a test checks a requirement and a result records one execution of a procedure against a named build.

| Need | Requirement | Test | Result |
| --- | --- | --- | --- |
| N1 | R1 | T1 timed messages | E1 on build A |
| N2 | R2 | T2 repeated presentation | E2 on build A |
| N3 | R3 | T3 late permit | Pending |

Three of three requirements have planned tests. Only two have execution records, and a recorded failure would count as an execution too. An unlinked test T4 may reveal a lost requirement or an obsolete procedure. Ask its author before discarding it.

## Follow the affected links {#impact}

Draw arrows in the direction that a change might propagate. Besides the refinement and verification chain include design dependency D1, the timeout setting derived from R1. In the original design, reserving 200 ms for display leaves 1,800 ms of the 2,000 ms budget for the decision. Keeping that display allowance under the proposed 1,800 ms limit moves D1 to 1,600 ms. T3 depends on this setting even though T3 checks R3. Keep dependency links separate from coverage links to avoid counting T3 as a second direct check of R1.

::: compute Check the trace table and traverse dependencies
```python
checks = {'R1': {'T1'}, 'R2': {'T2'}, 'R3': {'T3'}}
tests = {'T1', 'T2', 'T3', 'T4'}
records = {'T1': {'E1'}, 'T2': {'E2'}}
linked = set().union(*checks.values())
print('orphan', sorted(tests - linked))
print('no run', sorted(r for r, ts in checks.items()
                       if not any(records.get(t) for t in ts)))

edges = {**checks, **records, 'D1': {'T3'}}
edges['R1'] = edges['R1'] | {'D1'}

def affected(start):
    pending, seen = [start], set()
    while pending:
        node = pending.pop()
        if node not in seen:
            seen.add(node)
            pending.extend(edges.get(node, ()))
    return sorted(seen)

print(affected('R1'))
assert 'T3' in affected('R1') and 'T2' not in affected('R1')
```
```output
orphan ['T4']
no run ['R3']
['D1', 'E1', 'R1', 'T1', 'T3']
```
The search includes the changed node itself. A visited set prevents loops if dependencies form a cycle. T3 enters the review through D1. R3's wording may remain unchanged. Missing links can hide impact, so have the clerk walk the revised timeout story as a second check.
:::

## Preserve the old verdict {#decide}

Keep E1 attached to its original baseline. If it contains complete raw times and the tested configuration is unchanged, recompute a new verdict with a new identifier. If lowering D1 changes actual behaviour, repeat the affected tests on the new build. Record the change owner, affected links, reason, approval and effective date. [SysML requirements modelling](../sysml/SysMLv2_Module5_Requirements_EN.html) offers a way to represent such relationships.

## Exercises {#exercises}

:::: exercise Count two kinds of coverage {#ex-6-1} ★
What fractions of requirements have a planned test and an execution record respectively?
::: solution
All three have a planned test, giving 3/3. R3 has no execution evidence, leaving 2/3. Neither ratio counts successful outcomes specifically.
```check
same(len({'T1','T2','T3'} & {'T1','T2'}),2)
```
:::
::::

:::: exercise A stale verdict {#ex-6-2} ★★
E1 records eighteen times at 1,600 ms, one at 1,950 ms and one at 2,200 ms. Recalculate under the proposed limit for an unchanged build.
::: solution
The old batch had nineteen timely results. At 1,800 ms only eighteen remain, so the new criterion fails. Preserve both decisions with their limits.
```check
same(sum(t<=1800 for t in [1600]*18+[1950,2200]),18)
```
:::
::::

:::: exercise A common observation clock {#ex-6-3} ★★★
All three tests rely on one clock calibration C. How should the graph change, and what follows if C is withdrawn?
::: solution nocheck
Link C to T1, T2 and T3 as dependencies. A search from C reaches both existing records and the pending test. Review each test's sensitivity to clock error. Order-only checks might be justified independently, while an absolute latency result needs a valid time reference.
:::
::::

## Check yourself {#quiz}

```quiz
? What does a planned test link establish?
- [ ] Verified compliance
- [x] Intended coverage
- [ ] A passing execution
> A plan may never have run.

? Why is T3 affected by R1?
- [ ] It verifies R1 directly
- [ ] Its ID follows T2
- [x] It depends on the derived timeout
> D1 links the timing change to recovery testing.

? Which record should be kept after a new verdict?
- [x] The old result with its baseline
- [ ] Only the latest colour
- [ ] No test configuration
> Historical evidence explains earlier decisions.
```
