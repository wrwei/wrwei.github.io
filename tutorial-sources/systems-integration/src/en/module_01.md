---
title: Which promise did the board keep?
part: 1
minutes: 45
needs: Basic requirements and Python dictionaries
lead: A caption appears in 240 milliseconds. Two poets have the same initials. Has the audience learnt who spoke?
goals:
  - Separate product verification from validation in use
  - Choose an observation for each claim
  - Trace a planned check back to its purpose
---

## Begin with a seat in the audience {#purpose}

A poetry club projects the current line and the speaker’s initials. A volunteer taps a cue on a desk. A relay looks up the line, then a board paints it. The boundary includes these three elements and the club’s script file. The audience and the spoken performance sit outside it. A test beginning at the tap cannot measure whether the volunteer followed the poet on time.

**Verification** asks whether this product satisfies specified requirements. **Validation** asks whether it meets stakeholder needs in its intended use. These questions can share a rehearsal. Record a frame and a listener’s answer separately. A photograph of the correct initials can support the first judgement even when the listener guesses the wrong name. See [NASA’s account of product realisation](https://www.nasa.gov/reference/5-0-product-realization/) for the distinction.

## Decide what would count {#plan}

For tonight’s rehearsal use a loaded script, one cue at a time and five seconds between taps. Give each requirement a stable identifier. Reserve U1 for a need. Before seeing results, write down the method and the record to keep.

| ID | Criterion | Planned evidence |
| --- | --- | --- |
| R1 | Correct line fully visible within 300 ms of tap, inclusive | T1 timed recording |
| R2 | A repeated delivery of the current cue adds no line | T2 replay and count |
| R3 | Visible initials match the script | I3 inspect captured frames against script |
| U1 | A first-time visitor can identify the speaker before the next tap | V1 observed task with unfamiliar pairs |

A **traceability matrix** connects claims to methods, procedures and ultimately results. A demonstration can show the volunteer how to advance a line. A timing test adds a calibrated observation. Analysis might combine proven delay bounds. Choose the method for what it can distinguish.

## Audit the plan {#gaps}

::: compute Find missing and unexplained links
```python
claims = {'R1', 'R2', 'R3', 'U1'}
plan = {'T1': {'R1'}, 'T2': {'R2'}, 'I3': {'R3'}, 'I4': {'R4'}}

def audit():
    linked = set().union(*plan.values())
    return sorted(claims - linked), sorted(linked - claims)

print(audit())
plan['V1'] = {'U1'}
del plan['I4']
print(audit())
assert audit() == ([], [])
```
```output
(['U1'], ['R4'])
([], [])
```
The first draft omits visitors and cites a retired colour requirement R4. Check the change history before dropping I4. The second draft links all claims but contains no results. Add run ID, build, inputs, observations and reviewer verdict as evidence arrives.
:::

## Exercises {#exercises}

:::: exercise A clock starts late {#ex-1-1} ★
A tap occurs 600 ms after the voice starts. The correct caption appears 240 ms after the tap. Judge R1 and find the delay from speech.
::: solution
R1 passes on this cue. The audience waits $600+240=840$ ms. That interval includes the volunteer and needs its own criterion.
```check
same(600+240,840)
```
:::
::::

:::: exercise Two claims per run {#ex-1-2} ★★
Can T1 also support R3? Specify the extra record.
::: solution nocheck
Yes, if the frame includes legible initials. Retain the cue ID and independent script revision so a reviewer can compare the visible label with the expected one. A duration alone cannot serve.
:::
::::

:::: exercise A misleading pass {#ex-1-3} ★★★
Give a counterexample to the claim that R1–R3 imply U1. Propose a change and name affected evidence.
::: solution nocheck
Sam Lee and Sue Lin both appear as SL. Even timely, correct, unique captions can be ambiguous. Trial unique stage names, revise R3 and its inspection, and repeat timing and visitor trials because more text may wrap.
:::
::::

## Check yourself {#quiz}

```quiz
? Which evidence most directly addresses U1?
- [ ] A trace link
- [x] A visitor’s timed identification
- [ ] An initials lookup
> The task outcome includes the audience.

? A duplicate arrives. Which check applies?
- [ ] T1
- [ ] V1
- [x] T2
> Count extra lines after replay.

? What does the second audit establish?
- [x] Every claim has a planned link
- [ ] The build passed
- [ ] Visitors saw the board
> No test has run in this audit.
```
