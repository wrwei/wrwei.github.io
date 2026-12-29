---
title: A lost mosaic and a hazardous state
part: 1
minutes: 45
needs: Boolean logic and simple event sequences
lead: A tabletop mosaic survives an incorrect permission to clear it. What should the club record when nothing was lost?
goals:
  - Separate a loss, a hazard and a cause
  - State a constraint at the system boundary
  - Detect exposure even when nobody acts
---

## Choose what matters {#boundary}

In a fictional puzzle club, a player arranges coloured tiles on a virtual board. Each edit creates a new revision. A scrapbook can hold a complete copy of the current pattern. The next player wants a blank board. A facilitator may press Clear only when a panel offers that action. Clearing removes the board contents immediately. The player values the latest pattern, even if an earlier one survives. An intentional edit replaces the player’s design. The loss of interest here is unintended removal of the latest revision at handover.

The club treats loss of a pattern and loss of a turn as the only consequences in this classroom model. Its boundary includes players, facilitator, board, scrapbook and panel. No real equipment or physical hazards are modelled.

## Name the links {#chain}

| ID | Description | Role |
| --- | --- | --- |
| L1 | The last copy of the current pattern disappears | Loss the club wishes to prevent |
| H1 | Panel offers Clear while the current pattern has no complete scrapbook copy | Hazardous state that can lead to L1 |
| S1 | Offer Clear only with a complete current copy | Constraint excluding H1 |
| C1 | A delayed receipt refers to a previous revision | Possible cause of H1 if accepted |

A **hazard** is a system state or condition that can lead to loss in a relevant context. L1 can follow H1 when the facilitator presses Clear before any correction. A receipt can be late without H1 if the panel checks its revision. Follow the chain in both directions before proposing controls.

## Inspect snapshots just before action {#trace}

::: compute Find a hazardous opportunity without a loss
```python
def classify(revision, complete, enabled, pressed):
    assert not pressed or enabled
    hazard = enabled and revision not in complete
    return hazard, hazard and pressed

turns = [(3, {2}, True, False), (3, {2}, True, True),
         (3, {2, 3}, True, True), (3, set(), False, False)]
for turn in turns:
    print(*classify(*turn))
assert sum(classify(*x)[0] for x in turns) == 2
```
```output
True False
True True
False False
False False
```
Each row is a separate turn with no changes between the snapshot and possible press. The first violates S1 although the facilitator abstains. The second ends in L1. The third clears the board but preserves the pattern. The fourth blocks the action.
:::

## A competing loss {#compete}

Permanently hiding Clear would satisfy S1 in this model. It would also prevent the next player starting. Record L2 as a lost turn and H2 as a panel that stays blocked despite a complete current copy and a pending handover until the turn deadline. Add a second constraint S2. For a pending handover with a complete, unchanged copy of a stable board, the panel must offer Clear before the deadline. This gives the facilitator an opportunity to act. It cannot guarantee that the facilitator acts in time.

## Exercises {#exercises}

:::: exercise An old copy {#ex-1-1} ★
Revision 8 is on the board. Only revision 7 is saved and Clear is enabled. Name the hazard and the loss if nobody acts.
::: solution nocheck
H1 is present because revision 8 lacks a copy. No L1 occurs while nobody clears or otherwise changes the board.
:::
::::

:::: exercise A backwards implication {#ex-1-2} ★★
Does S1 require Clear to be enabled whenever a copy exists?
::: solution nocheck
No. S1 states that permission implies a copy. The converse would require a separate rule, with timing and handover conditions to address H2.
:::
::::

:::: exercise An omitted path {#ex-1-3} ★★★
A new shortcut can clear a board while the panel is blocked. Show why S1 no longer covers L1 and revise the constraint.
::: solution nocheck
Start with no current copy and a blocked panel, then invoke the shortcut. S1 holds for the panel but L1 occurs. Require every clearing path to check for a complete current copy at the moment of removal and inventory all such paths.
:::
::::

## Check yourself {#quiz}

```quiz
? Which item describes an actual loss?
- [ ] H1
- [ ] C1
- [x] L1
> The pattern has disappeared in L1.

? What establishes H1?
- [x] Permission without a current copy
- [ ] A delayed receipt alone
- [ ] A saved current copy
> The dangerous combination includes permission.

? Why track L2?
- [ ] It changes the colour of a tile
- [x] Blocking every handover sacrifices turns
- [ ] It makes H1 impossible
> A control can create a different loss.
```
