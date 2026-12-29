---
title: Project — should the archive switch?
part: 3
minutes: 55
needs: Modules 1–6
lead: Fusion won the demonstration query. The archive also supports technicians searching for a known recording. Make a release decision that both groups can inspect.
goals:
  - Freeze a comparison before examining the results
  - Check a mean against task and latency requirements
  - Propose a repair and an independent retest
---

## Write the decision rule {#project}

Treat the owl search as development data. Put it aside. A colleague has recorded the top three results of two frozen systems on four other needs. The table is a **synthetic test fixture** for evaluating ranked outputs. These systems search additional catalogue fields. You cannot reconstruct the table from the six short descriptions alone. The panel listened to all six clips for each task before inspecting the rankings.

Before opening the results the archive agreed on three conditions for a pilot. Mean reciprocal rank over these four equally weighted tasks must improve. Every known-item task must still return the target first. At least 95% of a separate batch of twenty timed hybrid requests must finish within 80 milliseconds, including 80. These are local requirements for the exercise.

| Need | Type | Relevant | Lexical | Hybrid |
| --- | --- | --- | --- | --- |
| Recorder test | Known | E | EAB | AEB |
| Spoken field guide | Known | D | DCE | DEC |
| Owl in light drizzle | Discovery | F | BCA | FCA |
| Audible rainfall, including on a roof | Discovery | BCF | EAB | CBE |

## Find the first useful result {#compare}

Assume the producer stops at the first useful clip. If its rank is $r\le3$, award $1/r$. A miss earns zero. On the last task, moving the first hit from third to first gains $2/3$. On the first task, dropping from first to second costs $1/2$. Record both changes before computing mean reciprocal rank at three (MRR@3).

::: compute Evaluate the pilot conditions separately
```python
from fractions import Fraction

tasks = [
    ("known", "E", "EAB", "AEB"),
    ("known", "D", "DCE", "DEC"),
    ("discover", "F", "BCA", "FCA"),
    ("discover", "BCF", "EAB", "CBE"),
]
times = [46, 52, 57, 49, 51, 80, 48, 60, 65, 47,
         72, 59, 53, 68, 61, 57, 63, 94, 79, 60]

def rr(relevant, rank):
    assert len(rank) == len(set(rank)) == 3
    return next((Fraction(1, r) for r, i in enumerate(rank, 1)
                 if i in relevant), Fraction(0))

old = [rr(t[1], t[2]) for t in tasks]
new = [rr(t[1], t[3]) for t in tasks]
print([str(b-a) for a, b in zip(old, new)])
print(sum(old)/len(tasks), sum(new)/len(tasks))
improved = sum(new) > sum(old)
known = all(t[3][0] in t[1] for t in tasks if t[0] == "known")
fast = sum(ms <= 80 for ms in times)
checks = [improved, known, fast*100 >= 95*len(times)]
print(fast, checks, all(checks))
assert checks == [True, False, True]
```
```output
['-1/2', '0', '1', '2/3']
7/12 7/8
19 [True, False, True] False
```
The means are $7/12$ and $7/8$. Nineteen requests finish on time. The hybrid system loses first place on the recorder test. Keep the current service while investigating that failure. Twenty timings describe this run only, and the two discovery tasks share subject matter with development. Treat both limitations seriously when planning a larger evaluation.
:::

## Propose a repair that can fail a test {#repair}

E was second, so the final candidate set contained it. Inspect its ranks in both branches, query processing and the tie rule. Try an explicit “find by catalogue title” mode. A router that silently guesses intent introduces another source of errors. Count wrong routes if you use one.

These four rows are now development cases too. Keep them as regression tests. For the next decision collect unseen tasks across different subjects, record both systems on each, judge pooled results blind and measure the whole request under representative load. See [Evaluating Machine Learning Models](../model-evaluation/index.html) for paired decisions and [AI Agents, Module 8](../agent/module_08_EN.html) for the next question, whether a generated answer uses the retrieved evidence faithfully.

## Exercises {#exercises}

:::: exercise Check the margin {#ex-7-1} ★
How much does mean reciprocal rank improve?
::: solution
$7/8-7/12=7/24$. The positive mean hides a negative change on one row.
```check
same(Rational(7,8)-Rational(7,12),Rational(7,24))
```
:::
::::

:::: exercise Change the latency convention {#ex-7-2} ★★
If the requirement said strictly less than 80 ms, would the hybrid pass the timing condition?
::: solution
No. Only eighteen of twenty requests qualify, or 90%. Record the inequality before measuring.
```check
same(sum(t<80 for t in [46,52,57,49,51,80,48,60,65,47,72,59,53,68,61,57,63,94,79,60]),18)
```
:::
::::

:::: exercise Avoid an oracle {#ex-7-3} ★★★
Select lexical for known items and hybrid for discovery using the panel's task types. What score do you get? What does it establish?
::: solution
Every first result is relevant, giving one. This demonstrates the potential of perfect routing on these rows. A deployed system needs an observable signal or a user choice and a fresh test.
```check
same([o[0] in gold for o,gold in zip(["EAB","DCE","FCA","CBE"],["E","D","F","BCF"])],[True]*4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why does the pilot fail?
- [ ] The mean falls.
- [x] A known item slips to second.
- [ ] Only eighteen requests finish within the stated limit.
> All three conditions are required.

? How much does another hit after the first add to reciprocal rank?
- [x] 0
- [ ] 1
- [ ] It depends on the later rank.
> Only the first useful result counts.

? After changing the system using these failures, what should decide the next release?
- [ ] The four rows alone
- [ ] The best development query
- [x] A new independent evaluation
> The old cases helped select the repair.
```
