---
title: What counts as a successful return?
part: 1
minutes: 45
needs: Basic fractions and Python lists
lead: A library return kiosk accepts every scan in a trial. Only half of the visitors complete the whole task. Trace the task past the last button press.
goals:
  - Describe a task from the visitor’s point of view
  - Distinguish the intended task from the observed activity
  - Choose a denominator that includes abandoned attempts
---

## Where does the task end? {#end}

A reader wants to return two books and catch a bus. The machine designer counts two recognised barcodes. The librarian wants two matching loan records cleared. The reader needs to know which books the library has taken responsibility for. These outcomes can come apart. A scanner can recognise a book while the tray is full.

**Human factors engineering** studies how people interact with the rest of a system and uses the findings to design the work, equipment and environment together. Include the route to the desk, the reader’s other commitments, the tray, the catalogue and the staff who handle exceptions. A different boundary produces a different account of failure.

## Decompose a goal into observable steps {#plan}

A **hierarchical task analysis** separates a goal into subgoals and a plan describing when each is needed. For a single book, the plan below branches on what the reader can observe. For a stack, repeat the loop once per book and reconcile the receipt with the stack.

| Goal | Evidence at the kiosk | Next step |
| --- | --- | --- |
| Identify book | Correct title shown | Check tray status |
| Handle rejection | Tray unavailable or wrong title | Keep the book and ask staff |
| Hand over | Tray acknowledges this book | Wait for account update |
| Confirm | Matching record cleared and visible | Finish or start next book |
| Resolve uncertainty | No confirmation after handover | Keep reference and contact staff |

A plan is a prediction. Observe the **activity** people actually perform. A visitor might photograph a pending screen and leave. Record that action separately from any guess about motive. Ask what they believed had happened before deciding whether clearer wording would help.

## Follow six attempts {#measure}

For this exercise count one attempt when a visitor starts a single-book task. Success requires a scan, physical handover, an account update and correct understanding at departure. In a trial, check the last item by asking the visitor to describe the outcome. Each row below follows one visitor through those four steps. A one means the condition was met. A zero means it was not met, including a step the visitor never reached. All data in this course are constructed examples.

::: compute Compare the scanner and the whole task
```python
trials = [
    (1,1,1,1), (1,1,1,0), (1,1,0,0),
    (1,0,0,0), (1,1,1,1), (1,1,1,1)
]
counts = [sum(all(row[:i]) for row in trials) for i in range(1,5)]
print(counts)
print('whole task', counts[-1], 'of', len(trials))
assert all(a >= b for a,b in zip(counts,counts[1:]))
```
```output
[6, 5, 4, 3]
whole task 3 of 6
```
Each number in the output list counts attempts that have passed every step so far. The second row records a completed return that the reader could not confirm. The third is a pending transaction. A screen change might help both readers understand their state but cannot complete the third transaction by itself.
:::

## Exercises {#exercises}

:::: exercise Choose a unit {#ex-1-1} ★
How many of the attempts with physical handover had an account update?
::: solution
Four of five. This conditional proportion omits the visitor who could not deposit the book.
```check
same(4/5,0.8)
```
:::
::::

:::: exercise Report a workaround {#ex-1-2} ★★
A visitor scans twice and receives one confirmation. How many attempts and scans belong in the report?
::: solution nocheck
One task attempt and two scans under our rule. Keep both event types so that a retry cannot inflate the apparent number of visitors.
:::
::::

:::: exercise Test a revised definition {#ex-1-3} ★★★
A team proposes counting only the account update. Find a row on which its verdict differs from ours and name a consequence.
::: solution nocheck
Row two passes their rule and fails ours. The reader may queue at the desk for reassurance despite a correct account. Count such visits separately to test this explanation.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the denominator for whole-task success?
- [ ] Five deposits
- [x] All six starts
- [ ] Four account updates
> The definition includes interrupted attempts.

? Which is an observation?
- [x] The visitor photographed the display.
- [ ] The visitor distrusts automation.
- [ ] The text is too technical for everyone.
> A motive needs separate evidence.

? What does the plan add to a list of actions?
- [ ] A measured success rate
- [ ] A guarantee of user behaviour
- [x] Conditions for repeating or branching
> The plan explains when to perform each step.
```
