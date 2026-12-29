---
title: Can a visitor tell what happened?
part: 2
minutes: 55
needs: Task sequences and simple functions
lead: The screen says “Done” as soon as a book passes the scanner. There are still two ways for the return to fail. Design feedback for each stage.
goals:
  - Separate a slip from a mistaken plan
  - Identify states requiring different actions
  - Test a display for ambiguous cues
---

## What was the visitor trying to do? {#actions}

A reader intends to return a book and taps the neighbouring renewal control. That is a **slip**, an execution error despite an appropriate goal. Another reader chooses renewal deliberately, believing it closes the loan. That is a **mistake** in the plan. Both logs can say “renewal selected”. Observe the sequence and ask about expectations before choosing a remedy.

Increasing separation can help with a slip. Showing “Renew keeps this loan open” before commitment tests a different hypothesis. If renewal can be reversed, show how and for how long. A generic confirmation can repeat the very ambiguity that caused the error.

## When is a cue sufficient? {#states}

Assume the visitor must decide from the display alone. The scanner can recognise a book before the tray rejects it. After the tray accepts it, the catalogue may still be waiting. Only a matching acknowledgement clears the loan.

| State | Physical custody | Required action |
| --- | --- | --- |
| Rejected | Visitor | Keep the book |
| Pending | Library | Keep the tracking reference |
| Cleared | Library | Finish |

If states $u,v$ have the same cue but require different actions, no deterministic rule based on that cue can be correct in both. Conversely, if every cue maps to a single required action, a rule exists on the displayed cues. That logical test says nothing about readability.

## Group states by what the reader sees {#test}

::: compute Find ambiguous cues before recruiting participants
```python
from itertools import combinations

actions = {'rejected':'carry', 'pending':'track', 'cleared':'finish'}
def conflicts(cues):
    if set(cues) != set(actions):
        raise ValueError('incomplete display map')
    return [(a,b) for a,b in combinations(actions,2)
            if cues[a] == cues[b] and actions[a] != actions[b]]

old = dict.fromkeys(actions, 'done')
new = dict(rejected='take book', pending='save code', cleared='returned')
print(conflicts(old))
print(conflicts(new))
assert len(conflicts(dict(new, pending='returned'))) == 1
```
```output
[('rejected', 'pending'), ('rejected', 'cleared'), ('pending', 'cleared')]
[]
```
The revised messages separate all three decisions. In a trial, introduce a delay after the book drops. Ask the visitor to describe its location and account status without prompting them with the labels. Observe whether they can retrieve the tracking reference later.
:::

## Exercises {#exercises}

:::: exercise Count the conflicts {#ex-4-1} ★
Four states require four different actions. If they all look alike, how many unordered pairs conflict?
::: solution
Each state pairs with three others. Divide by two to get six pairs.
```check
same(4*3//2,6)
```
:::
::::

:::: exercise When can messages be shared? {#ex-4-2} ★★
Two rejection reasons both require keeping the book. Must the reasons have different cues?
::: solution nocheck
For that decision they can share a cue. If one requires a staffed desk and the other allows a retry, the later decision needs the distinction.
:::
::::

:::: exercise An unexpected mode {#ex-4-3} ★★★
The same key renews in one mode and returns in another. Design a test for mode confusion.
::: solution nocheck
Interrupt after a mode change. On resumption, ask what the key would do before allowing a press. Compare a persistent action label with a brief banner under matched interruptions and log predicted and actual effects.
:::
::::

## Check yourself {#quiz}

```quiz
? Which observation distinguishes a slip from a mistaken plan?
- [ ] The key colour alone
- [x] The action the reader intended
- [ ] The device number alone
> Identical taps can serve different intentions.

? What does an empty conflict list demonstrate?
- [x] The cues distinguish required decisions in the model.
- [ ] Every reader understands the text.
- [ ] The catalogue never fails.
> The mapping has been checked under explicit assumptions.

? What should a pending message preserve here?
- [ ] A claim that the loan has cleared
- [ ] An invitation to scan the deposited book again
- [x] A way to track the accepted book
> The library already has the book.
```
