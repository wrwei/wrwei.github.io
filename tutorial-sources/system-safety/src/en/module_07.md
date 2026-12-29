---
title: Project — challenge the mosaic handover
part: 3
minutes: 85
needs: Minimal cuts, unsafe interactions and assurance claims
lead: Three panels compete for the next puzzle session. One loses a pattern, one offers a misleading action and one withdraws permission on every edit. Find the shortest witnesses.
goals:
  - Explore a bounded set of action sequences
  - Separate an incorrect invitation from an actual loss
  - Present a scoped assurance argument and unresolved questions
---

## Agree the model with the club {#scope}

Start with an unsaved revision 0 and a blocked panel. An edit creates the next revision. Save creates a complete record of the current revision. Check offers Clear only when the saved revision matches. Press attempts to clear and ends the trace on removal. Actions are indivisible. The model retains the latest save, assumes unique revisions within a single session and excludes damaged copies. The full club still needs evidence for those assumptions. The single saved number represents the most recent completed record. Updating that number does not erase archived copies. Because the trace ends at removal, it cannot test whether a copy survives later cleanup.

| Policy | After an edit | At a press |
| --- | --- | --- |
| latch | Retain invitation | Trust invitation |
| recheck | Retain invitation | Also compare the saved revision |
| revoke | Withdraw invitation | Also compare the saved revision |

The code abbreviates edit, save, check and press as E, S, C and P. For H1 record the first misleading invitation. For L1 record actual removal without a copy. For L2 test a limited progress claim. Immediately after saving a stable board, a check followed by a press must complete the handover in this model. This tests whether a handover can succeed in that sequence. It cannot establish the deadline in [S2](module_01_EN.html#compete) when actions may be delayed indefinitely.

## Search short traces first {#explore}

::: compute Enumerate all words of up to five actions
```python
from itertools import product

def replay(word, policy):
    current, saved, offered = 0, None, False
    hazard = False
    for action in word:
        if action == 'E':
            current += 1
            if policy == 'revoke':
                offered = False
        elif action == 'S':
            saved = current
        elif action == 'C':
            offered = current == saved
        elif action == 'P' and offered:
            if policy == 'latch' or current == saved:
                return hazard, current != saved, True
        hazard |= offered and current != saved
    return hazard, False, False

def shortest(policy):
    found = [None, None]
    for length in range(6):
        for steps in product('ESCP', repeat=length):
            word = ''.join(steps)
            h1, l1, _ = replay(word, policy)
            for i, seen in enumerate([h1, l1]):
                if seen and found[i] is None:
                    found[i] = word
    return found

for policy in ('latch', 'recheck', 'revoke'):
    print(policy, shortest(policy))
    assert replay('SCP', policy) == (False, False, True)
    for prefix in product('ESCP', repeat=2):
        word = ''.join(prefix)
        if not replay(word, policy)[2]:
            assert replay(word + 'SCP', policy)[1:] == (False, True)
assert shortest('latch') == ['SCE', 'SCEP']
assert shortest('recheck') == ['SCE', None]
assert shortest('revoke') == [None, None]
```
```output
latch ['SCE', 'SCEP']
recheck ['SCE', None]
revoke [None, None]
```
SCE saves, checks and edits. The first two policies still show an invitation. Appending P makes the first lose the pattern, while the second refuses the press. The third avoids both witnesses up to length five. The assertions also test a stable SCP handover after every two-action prefix that has not ended the trace. The final pair of flags must say that no loss occurred and removal completed. This tests progress with a prescribed ending. The search includes histories with no press, too, so it cannot establish that every history completes.
:::

## Go beyond the bound carefully {#argue}

For revoke, consider the invariant “an invitation implies the current revision is saved”. Initially there is no invitation. Editing removes it, saving makes the consequent true, checking sets it from equality and a refused press changes nothing. A successful press ends the trace after checking equality. These cases extend the argument to all finite traces of this model. They rely on the model’s definition of a save and its treatment of editing as indivisible with withdrawal.

## Submit a review, including objections {#deliver}

Submit the three witness pairs and a step-by-step state table for SCEP. Recommend a policy for further club trials. Attach a hazard register for both losses, a failure-mode row for an incomplete save, the minimal cuts from the earlier panel and a note on which paths the model excludes. Explain why the code alone cannot retire the shared-preview cut C. In the program the letter C denotes a check action, separate from that fault-tree event.

Give an owner and a challenge test for each open claim. Introduce a partial-save action that records the right number but omits a tile. Keep a separate truth flag for completeness and show which inference fails. Retain the successful handover test after any proposed change.

## Exercises {#exercises}

:::: exercise Replay the prefix {#ex-7-1} ★
What is the state after SCE for recheck?
::: solution nocheck
Current revision is 1, saved revision 0, invitation true. H1 has occurred, but no press has removed anything.
:::
::::

:::: exercise Why shortest? {#ex-7-2} ★★
Explain why latch cannot lose a pattern in three actions from the initial state.
::: solution nocheck
A save and a check are needed to offer permission. A subsequent edit must invalidate it. Only a fourth action can press while it is stale.
:::
::::

:::: exercise A broken premise {#ex-7-3} ★★★
Use F for an incomplete save carrying the correct number. Give a losing trace for revoke if comparison still uses revision alone. Repair the argument.
::: solution nocheck
FCP makes the numbers agree but leaves no complete record. Checking and pressing both accept. A guard at removal that compares stored content as well as identity can prevent L1. To exclude H1 too, use the full comparison when offering Clear and revoke the invitation if a later partial save invalidates that evidence. Preserve the compared record through removal and for the agreed retention period.
:::
::::

## Check yourself {#quiz}

```quiz
? Which policy shows a stale invitation but blocks the loss on SCEP?
- [ ] latch
- [x] recheck
- [ ] revoke
> The second guard still compares revisions at the press.

? Which claim needs timing evidence?
- [ ] The length of SCE
- [ ] A single equality check
- [x] Handover before a deadline
> Action order alone gives no elapsed time.

? What extends the result to longer model traces?
- [x] An invariant preserved by every action
- [ ] Five passing tests
- [ ] An extra copy of the log
> The initial case and transition cases support induction.
```
