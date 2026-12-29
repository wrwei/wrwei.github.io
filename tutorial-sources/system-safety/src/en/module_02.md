---
title: Follow one failure through the club
part: 1
minutes: 50
needs: The mosaic loss register and Boolean conditions
lead: A missing receipt and a false receipt both look like scrapbook problems. One delays the next player and the other can erase a pattern.
goals:
  - Describe failure modes relative to a function
  - Trace local effects through interfaces to possible losses
  - Test a proposed control and its blind spot
---

## Begin with the intended function {#bottom}

A **failure modes and effects analysis** (FMEA) starts with each function and asks how deviation can propagate. Identify the operating phase, the mode of failure, possible causes, local effect, next-level effect and eventual consequence. Add detection, proposed action and a way to check that action. See [NASA’s explanation of the levels of effect](https://swehb.nasa.gov/pages/viewpage.action?pageId=72024564).

During handover a recorder should return a receipt bearing the exact revision after saving every tile. The original panel enables Clear on any receipt. Consider one deviation at a time and assume the facilitator will clear when invited. Analyse the whole path, including effects that depend on timing.

| Mode and possible cause | Local effect | Effect on panel and player |
| --- | --- | --- |
| Omission after a lost reply | Copy exists, no receipt arrives | Blocked until deadline, possible L2 |
| Late old reply after another edit | Old revision arrives | False permission, H1 and possible L1 |
| Early reply before the last tile | Current revision appears complete | H1 if copy unfinished, possible L1 |

## Can a revision check catch every row? {#inject}

Use three checks in succession. The first trusts any receipt, the second matches revision 8, the third additionally compares a freshly read copy with the board. The example represents that comparison by a Boolean. A real comparison within the puzzle model would check every cell and the revision.

::: compute Inject individual modes into a handover
```python
cases = [('ok', 8, True), ('missing', None, True),
         ('old', 7, False), ('early', 8, False)]

def policies(receipt, matches):
    current = receipt == 8
    return receipt is not None, current, current and matches

for mode, receipt, matches in cases:
    grants = policies(receipt, matches)
    print(mode, *grants)
    assert not grants[-1] or matches
```
```output
ok True True True
missing False False False
old True False False
early True True False
```
Matching the revision catches the delayed reply but accepts the early one. Reading the copy catches both under an accurate comparison. Neither change recovers a missing receipt. Propose a new request for the saved revision and test whether it completes before the turn deadline.
:::

## Inspect the detector {#blind}

Suppose the recorder omits the last tile. If the detector takes its expected pattern from the same incomplete preview, it can report a match even after reading back every saved cell correctly. Compare the stored cells with an independent snapshot of the current board. Check again after a deliberately conflicting preview. A single-mode worksheet can overlook combined faults and correct actions taken in the wrong order.

## Exercises {#exercises}

:::: exercise Name the mode {#ex-2-1} ★
A receipt claims success before the final tile is copied. Is “lost pattern” the mode?
::: solution nocheck
The mode is early acknowledgement. The incomplete copy is the local condition. A lost pattern is a possible end effect if the board is cleared.
:::
::::

:::: exercise A duplicate {#ex-2-2} ★★
Receipt 7 is delivered twice after revision 8 is created without a copy. Compare the first two policies.
::: solution nocheck
Trusting any receipt can enable Clear on the first delivery. A current-revision check rejects both. The second copy adds no new evidence about revision 8.
:::
::::

:::: exercise A detector test {#ex-2-3} ★★★
Design a challenge that distinguishes checking the count of tiles from checking the complete pattern.
::: solution nocheck
Save the same number of tiles but swap two different colours. The count passes. A position-by-position comparison finds both changes. Record the expected board independently of the saved image.
:::
::::

## Check yourself {#quiz}

```quiz
? Where does FMEA start?
- [ ] The price of a turn
- [x] A function and its possible deviations
- [ ] A final probability only
> Effects are traced upwards from a mode.

? Which case fools revision matching?
- [ ] Old
- [ ] Missing
- [x] Early
> A correct revision number does not establish completeness.

? Which remains unresolved by the third policy?
- [x] A missing receipt
- [ ] An old receipt with a different number
- [ ] An incomplete copy read accurately
> The policy still requires a receipt.
```
