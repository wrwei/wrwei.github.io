---
title: Project — recommend a rehearsal build
part: 3
minutes: 80
needs: Integration order, measurement bounds, visitor trials and baselines
lead: The producer asks for a decision before doors open. One test is missing and another is borderline. The previous build passed both. Prepare a recommendation someone else can reproduce.
goals:
  - Assemble a configuration-specific evidence register
  - Apply different criteria to tests and trials
  - Specify the next observation that could change a decision
---

## Agree the scope {#brief}

Evaluate build 2 with script S5, layout L3 and five-second cue spacing for a two-row rehearsal only. S5 contains two records, A for Sam and B for Sue. Both have the old initials SL. The producer requires the following evidence on this exact configuration before recommending it. Keep the procedure fixed across reruns.

| Claim | Record | Rule for this review |
| --- | --- | --- |
| R1 | T1 in order A, B | Both correct lines must pass the 300 ms bound |
| R2 | Board history after A, retry A, fresh A, B | Exactly AAB |
| R3b | Captured names at A and B | Match the distinct script names in order |
| U1 | V1 successes in two groups of five | At least four per group |

## Build a small decision aid {#run}

The fictional records below are summaries. For T1, both lines were correct and the common per-mark error bound is 3 ms. V1 contains counts after independent scoring. Entries are complete unless marked missing. An old passing replay with layout L2 has been excluded. Predict the first report before running the program.

::: compute Separate failures, missing tests and uncertain readings
```python
def review(record):
    delays, history, names, groups = record
    results = {}
    for key, data, test in [
        ('R2', history, lambda h: h == 'AAB'),
        ('R3b', names, lambda pair: pair == ['Sam', 'Sue']),
        ('U1', groups, lambda g: len(g) == 2 and min(g) >= 4)
    ]:
        results[key] = ('missing' if data is None else
                        'pass' if test(data) else 'fail')
    if delays is None or len(delays) != 2:
        results['R1'] = 'missing'
    else:
        worst = max(delays)
        results['R1'] = ('pass' if worst + 6 <= 300 else
                         'fail' if worst - 6 > 300 else 'open')
    issues = sorted((key, v) for key, v in results.items() if v != 'pass')
    return ('hold' if issues else 'recommend'), issues

names = ['Sam', 'Sue']
first = ([288, 296], None, names, [5, 4])
repeat = ([288, 294], 'AAB', names, [5, 4])
for record in [first, repeat, ([270, 310], 'AB', names, [5, 3])]:
    print(review(record))
assert review(first)[0] == 'hold'
assert review(repeat)[0] == 'recommend'
```
```output
('hold', [('R1', 'open'), ('R2', 'missing')])
('recommend', [])
('hold', [('R1', 'fail'), ('R2', 'fail'), ('U1', 'fail')])
```
The first report holds the decision. B could have taken 302 ms and no current board replay is available. The second is a hypothetical complete rerun. Its worst upper bound is 300 ms and both groups pass. The third deliberately combines three failures to check that none is hidden by an early return.
:::

## Write the recommendation {#deliver}

Treat the three runs as separate practice scenarios. In an actual review a favourable rerun cannot by itself dispose of a prior anomaly. For the first scenario submit the scope, assembly order with exit conditions, a four-row register linking each claim to raw records, and a short hold recommendation. Assign the timing investigator to review mark uncertainty and the board operator to capture replay. State what would justify closing each issue.

Extend the program to reject a wrong configuration and out-of-range group counts. Include one failing example for each guard. A reviewer should be able to reproduce your verdict and identify what remains untested, including a third row and reordered cues.

## Exercises {#exercises}

:::: exercise One missing record {#ex-7-1} ★
Fill only the first replay with AAB. Can the recommendation change?
::: solution
R2 passes, but R1 remains open because 296 plus 6 exceeds 300. The decision stays on hold.
```check
holds(296-6 <= 300 < 296+6)
```
:::
::::

:::: exercise Check the input {#ex-7-2} ★★
Why would the second run with counts [6, 4] slip through? Specify a guard.
::: solution nocheck
The lower threshold accepts six even though each group has five members. Require exactly two counts and apply `all(type(x) is int and 0 <= x <= 5 for x in groups)` before scoring. Flag invalid data separately.
:::
::::

:::: exercise A conflicting run {#ex-7-3} ★★★
Suppose the third run preceded the second on the same build. Write a defensible decision.
::: solution nocheck
Hold pending investigation. Preserve the 310 ms trace, missing repeated line and unsuccessful visitor tasks. Compare load, capture and trial conditions, correct any defect and repeat affected checks. A later pass alone explains none of the discrepancies.
:::
::::

## Check yourself {#quiz}

```quiz
? Which record addresses the fresh A?
- [ ] Names alone
- [x] AAB history
- [ ] Visitor counts
> A second A is required despite repeated content.

? Which worst mark passes with this bound?
- [ ] 296
- [ ] 295
- [x] 294
> Add six for the upper endpoint.

? What is the scope of a recommendation?
- [x] The reviewed two-row rehearsal
- [ ] Every room
- [ ] Every script revision
> New contexts require a fresh relevance assessment.
```
