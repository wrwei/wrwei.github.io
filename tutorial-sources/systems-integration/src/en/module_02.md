---
title: In what order should parts meet?
part: 1
minutes: 50
needs: The club’s three elements and evidence plan
lead: An imitation board accepts every cue. At the first rehearsal the real board shows the wrong poem for cue 01. How could the team discover this earlier?
goals:
  - Distinguish build dependencies from signal flow
  - Compare two integration orders against a risk
  - Set conditions for replacing a test double
---

## A number or a name? {#interface}

The desk sends the string `"01"`. The relay converts it to a number, then back to `"1"` for lookup. The script has both keys for different poems. All messages parse. The audience sees the wrong poem. Write the interface agreement at both ends. A cue ID is an opaque string whose spelling survives relay, lookup and acknowledgement. Unknown keys produce a visible refusal at the desk and leave the board unchanged.

## Which uncertainty is expensive? {#order}

A **driver** supplies inputs in place of a caller. A **stub** stands in for a called element. A driver can exercise the real relay and board together before the desk arrives. A stub board lets the volunteer try the real desk early but cannot reveal that the board rejects a key. List the behaviours each substitute omits.

One team first freezes a small script S. It then adds one real element per day, with substitutes already available. D denotes desk, R relay, B board. Signal flow D to R to B imposes no further assembly order here. Compare when both ends of each real interface can first exchange data.

::: compute Enumerate the six possible sequences
```python
from itertools import permutations

def ready(order, pair):
    return max(order.index(item) + 1 for item in pair)

for items in permutations('DRB'):
    order = ''.join(items)
    print(order, ready(order, 'DR'), ready(order, 'RB'))

assert ready('RBD', 'RB') == 2
```
```output
DRB 2 3
DBR 3 3
RDB 2 3
RBD 3 2
BDR 3 3
BRD 3 2
```
Day 1 follows the script freeze. RBD exposes the relay–board boundary on day 2. DRB exposes it on day 3 but allows earlier investigation of lost taps. Readiness is the earliest opportunity to test. A useful input and an observer still have to be present.
:::

## Define a handover {#gate}

For RBD, pin the script and versions before day 2. Drive both spellings and an unknown key. Save raw messages on each side, board frames and acknowledgements. Check the relay’s lookup against the original script even when the board displays exactly what it receives. A relay that collapses the keys can send a perfectly formed message for the wrong poem. Stop on a mismatch and compare with the last working pair if one exists. After the pair passes, replace the driver with D on day 3 and repeat. The new run checks the desk’s encoding and refusal display, which the driver bypassed.

## Exercises {#exercises}

:::: exercise Two endpoints {#ex-2-1} ★
When can BRD check DR?
::: solution nocheck
D is last and R second. Both are present on day 3, so the earlier RB run gives no DR result.
:::
::::

:::: exercise Weighted delay {#ex-2-2} ★★
Each day before RB is ready costs four points and each day before DR one point. Compare DRB and RBD.
::: solution
DRB costs $4(3-1)+(2-1)=9$. RBD costs $4(2-1)+(3-1)=6$. The second wins on these weights. Equal weights would tie.
```check
same(4*(3-1)+(2-1),9)
same(4*(2-1)+(3-1),6)
```
:::
::::

:::: exercise A circular dependency {#ex-2-3} ★★★
D waits for a greeting from R. R waits for a first cue. Why might both pass isolated tests? How would you reproduce the problem?
::: solution nocheck
A stub greets immediately and a driver sends immediately. Both hide a joint wait. Start the real pair together with an empty queue, log silence against an agreed start deadline and assign responsibility for the first message.
:::
::::

## Check yourself {#quiz}

```quiz
? Which substitute calls the relay?
- [ ] Board stub
- [x] Desk driver
- [ ] Captured frame
> The driver supplies requests.

? Which sequence permits RB on day 2?
- [x] BRD
- [ ] DRB
- [ ] BDR
> Both endpoints must be present.

? What reveals loss of a leading zero?
- [ ] Counting messages
- [ ] Checking syntax only
- [x] Comparing key spellings across the relay
> Both forms can be valid keys.
```
