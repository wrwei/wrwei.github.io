---
title: When correct actions come in the wrong order
part: 2
minutes: 55
needs: State transitions and the two mosaic losses
lead: Both checks approved revision 7 correctly. A last edit turned it into revision 8. The facilitator still sees permission to clear.
goals:
  - Draw a control action and its feedback path
  - Identify context, timing and duration of a potentially unsafe action
  - Find a counterexample by interleaving events
---

## What does the controller believe? {#loop}

The panel controls permission, the facilitator acts on the board and players can still edit. The board reports revisions and the scrapbook reports completed saves. The panel’s internal picture of the process can lag behind the state it controls. Sketch arrows for the command and both feedback paths. Label each arrow with its revision and the time it was sent and received.

To analyse an action, ask how omission, provision, timing and duration interact with context. This exercise draws on the [STPA Handbook](https://psas.scripts.mit.edu/home/get_file1.php?name=STPA_Handbook.pdf). A reason to withhold permission in one state may create another loss in a different state.

| Permission behaviour | Relevant context | Hazard |
| --- | --- | --- |
| Omitted | A saved board awaits handover until deadline | H2 |
| Provided | Latest edit has no complete copy | H1 |
| Too early | Last tile still being saved | H1 |
| Persists too long | A new edit follows approval | H1 |

## A static tree misses a race {#interleave}

Start with revision 7 saved. Consider one edit, one request for a check and one press attempt in every possible order. The first policy retains approval until used. The second stores which revision was approved and compares it with the actual board in the same indivisible action as clearing. End the trace on successful clearing.

::: compute Search six orders for a lost revision
```python
from itertools import permutations

def loss(order, guard):
    current, saved, approved = 7, 7, None
    for event in order:
        if event == 'check':
            approved = current if current == saved else None
        elif event == 'edit':
            current += 1
        elif approved is not None and (not guard or approved == current):
            return current != saved
    return False

orders = list(permutations(('check', 'edit', 'press')))
for guard in (False, True):
    bad = [order for order in orders if loss(order, guard)]
    print(guard, bad)
    assert len(bad) == (0 if guard else 1)
```
```output
False [('check', 'edit', 'press')]
True []
```
Check, edit, press loses revision 8 under the first policy. Neither check was faulty when made. The guarded action prevents this loss in the six traces. If a stale invitation remains visible, H1 as a misleading permission still needs attention. Check both the indication and the action it authorises.
:::

## What must stay true? {#assumptions}

The guarded action relies on revisions never being reused within the session and a saved copy remaining intact. An edit between comparison and clearing would invalidate the reasoning. Ask whether the implementation can interleave those steps, and add an explicit edit at that point to challenge the model.

## Exercises {#exercises}

:::: exercise A blocked press {#ex-5-1} ★
Under the first policy, what happens for edit, check, press?
::: solution nocheck
The current revision becomes 8 while the saved one stays 7. The check refuses approval and the press has no effect.
:::
::::

:::: exercise An old message {#ex-5-2} ★★
The panel sees approval for 7 after the board reports 8. Give a feedback rule and one test.
::: solution nocheck
Bind approval to a revision. Ignore approval 7 while the current revision is 8. Deliver these messages in both orders and observe that any earlier permission is withdrawn when 8 arrives.
:::
::::

:::: exercise Reused numbers {#ex-5-3} ★★★
A new session starts at revision 7 again. Give a counterexample to a revision-only guard and a stronger identity.
::: solution nocheck
Retain an old approval 7 and start a different unsaved board numbered 7. Equality passes despite unrelated content. Use a session and revision pair, reset pending permissions and check the actual saved content.
:::
::::

## Check yourself {#quiz}

```quiz
? In the losing trace, what changes after a valid approval?
- [ ] The old receipt’s spelling
- [x] The board revision
- [ ] The definition of L1
> An edit can make accurate feedback stale.

? Which action threatens H2?
- [x] Withholding permission through the deadline despite a saved handover
- [ ] A timely correct permission
- [ ] Rejecting an unsaved revision
> The next player needs a chance to start.

? What does the six-order check cover?
- [ ] Every long trace
- [ ] Every implementation
- [x] The listed single occurrences
> More events create new interleavings.
```
