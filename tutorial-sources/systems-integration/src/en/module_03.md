---
title: A test that can fail for the right reason
part: 2
minutes: 50
needs: Interfaces, ordered lists and equality
lead: The board must ignore a retransmission. Later the poet repeats the same verse on purpose. What tells those two events apart?
goals:
  - Partition inputs by expected behaviour
  - Define an oracle independent of the implementation
  - Use a deliberate defect to challenge a test suite
---

## State is part of the input {#state}

For this rehearsal the desk numbers taps from 1. A delivery carries a tap number and a script key. Retransmission preserves both. A fresh tap receives the next number, even for the same key. Assume ordered deliveries, a valid script and a clean board at the start. The observable history records each line added, including identical lines. A photograph of only the last line would miss a duplicate.

| Class | Start | Deliver | Expected change |
| --- | --- | --- | --- |
| First | Empty | (1, A) | Add A once |
| Retry | Last (1, A) | (1, A) | None |
| Reprise | Last (1, A) | (2, A) | Add A again |
| Advance | Last (1, A) | (2, B) | Add B |

## Predict before running {#oracle}

A **test oracle** determines what counts as correct. Write expected histories from the table without using the board’s filtering rule. Use keys as short names for distinct displayed lines. Challenge the suite with two faulty versions, one comparing keys and one appending everything.

::: compute Which test detects which change?
```python
def render(events, mode):
    history, last = [], None
    for number, key in events:
        token = key if mode == 'key' else number
        if mode == 'all' or token != last:
            history.append(key)
        last = token
    return ''.join(history)

a = (1, 'A')
cases = {'retry': ([a, a], 'A'),
         'repeat': ([a, (2, 'A')], 'AA'),
         'next': ([a, (2, 'B')], 'AB')}

for mode in ['key', 'all', 'number']:
    failed = [name for name, (seq, expected) in cases.items()
              if render(seq, mode) != expected]
    print(mode, failed)
    assert bool(failed) == (mode != 'number')
```
```output
key ['repeat']
all ['retry']
number []
```
Retry alone accepts the key-based defect. Advance alone accepts both defects. The pair retry and repeat distinguishes all three implementations here. Keep advance too. It probes line selection when content changes, a different concern.
:::

## Look outside the partition {#limits}

Try a delayed copy of tap 1 after tap 2. The number filter adds another line because it remembers only its immediate predecessor. Save the counterexample. Before classifying it as a violation, find out whether the transport promises ordering and whether R2 should extend to earlier cues.

## Exercises {#exercises}

:::: exercise Predict a history {#ex-3-1} ★
Deliver (1, A), (1, A), (2, A), (3, B). What does the number filter show?
::: solution nocheck
Only the second delivery repeats its immediate predecessor’s number. The history is AAB.
:::
::::

:::: exercise A weak observer {#ex-3-2} ★★
A log records only the final visible key. Which two faulty versions could pass the three cases under that observation?
::: solution nocheck
Both. In each case every version ends with the last supplied key. Count additions or retain the full history to reveal missing and extra lines.
:::
::::

:::: exercise A new session {#ex-3-3} ★★★
A revised filter drops every number it has seen. Construct a failure across two rehearsals and repair the contract.
::: solution nocheck
Tap 1 of the first show makes tap 1 of the next disappear if memory persists. Include a unique show ID in the token and reject late deliveries from closed shows. Test that first tap alongside a delayed old message.
:::
::::

## Check yourself {#quiz}

```quiz
? What distinguishes an intentional reprise?
- [x] A fresh tap number
- [ ] A new key is mandatory
- [ ] Longer text
> Repeated content can be legitimate.

? Which version fails retry?
- [ ] Key
- [ ] Number
- [x] All
> It appends both copies.

? What weakens an oracle?
- [ ] An explicit initial state
- [x] Calling the same filter to predict the answer
- [ ] A hand-derived trace
> A shared defect can cancel the comparison.
```
