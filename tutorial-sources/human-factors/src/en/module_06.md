---
title: Did the redesign help?
part: 3
minutes: 60
needs: Paired observations, medians and simple experiments
lead: A new screen looks faster. The team timed only successful returns and always tested the new layout second. Design a comparison that can reveal both problems.
goals:
  - Separate effectiveness from time on successful tasks
  - Preserve pairing and balance presentation order
  - Limit a conclusion to the conditions tested
---

## Give each person both designs {#design}

Let A be the old interface and B the redesign. Define success in advance as completing the correct return and reporting its status unaided within 60 seconds. Time starts at the first instruction and stops at the status report. Keep failures in the success denominator. Mark their completion times as missing. A timeout is evidence that completion was not observed by the deadline.

Using each person as their own comparison reduces variation due to previous experience. It also introduces learning and fatigue. Randomly assign half to AB and half to BA, using comparable books and the same prompts. This **counterbalancing** lets us inspect order effects. It cannot remove every carry-over effect.

## Compare like with like {#pairs}

Each row lists order, time on A and time on B, even for someone who saw B first. A negative difference $B-A$ favours B for time. A completed pair contributes one difference.

::: compute Separate changes of outcome from changes of time
```python
from statistics import median

rows = [('AB',40,28), ('AB',39,31), ('AB',None,42),
        ('BA',30,33), ('BA',33,34), ('BA',29,None)]
for col in (1,2):
    values = [row[col] for row in rows if row[col] is not None]
    print(col, len(values), 'of', len(rows), median(values))
paired = [(o,b-a) for o,a,b in rows if None not in (a,b)]
print(paired)
print(median(d for _,d in paired))
```
```output
1 5 of 6 33
2 5 of 6 33
[('AB', -12), ('AB', -8), ('BA', 3), ('BA', 1)]
-3.5
```
Each layout succeeds five times. One person improves from failure to success and another loses a success. The medians of successful times are 33 and 33, yet the median of the four differences is $(-8+1)/2=-3.5$ seconds. Taking a difference of medians and taking the median of paired differences answer different questions.
:::

## Look at the order labels {#interpret}

In both complete AB pairs B wins. In both complete BA pairs A wins. A second-attempt advantage could explain the signs. The four people who succeeded twice are a selected subset. Their times cannot tell us how fast the two people who changed outcome would be on a successful return with both designs. Inspect the failed trials, recruit across relevant experience levels and repeat with fresh tasks. For a large learning effect, compare independent groups on their first attempt. Seek consent and use synthetic accounts.

## Exercises {#exercises}

:::: exercise Recover the differences {#ex-6-1} ★
List the four paired differences in sorted order.
::: solution
They are $-12,-8,1,3$. Neither failure gives a measured difference.
```check
same((-8+1)/2,-3.5)
```
:::
::::

:::: exercise Replace missing data? {#ex-6-2} ★★
Could the team set both missing times to 60 seconds?
::: solution nocheck
It could define a separate score that charges each failure 60 units. Report that rule explicitly. Neither participant has been observed completing at 60 seconds.
:::
::::

:::: exercise Distinguish two explanations {#ex-6-3} ★★★
Propose a change that separates layout familiarity from memory of a particular book.
::: solution nocheck
Cross layout order with whether the second book is repeated or new, balancing book difficulty. Compare order effects within each condition and keep a first-use group as a reference.
:::
::::

## Check yourself {#quiz}

```quiz
? How many people contribute paired times?
- [x] Four
- [ ] Five
- [ ] Six
> Both times must be observed.

? Which trials count towards effectiveness?
- [ ] Only fast completions
- [ ] Only complete pairs
- [x] All starts under the trial definition
> Failure is a task outcome.

? What pattern deserves investigation?
- [ ] B always wins.
- [x] The second layout tried always wins in the complete pairs.
- [ ] Every trial succeeds.
> The order labels reveal a possible learning effect.
```
