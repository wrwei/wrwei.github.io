---
title: Project — open the shadow show on time
part: 3
minutes: 85
needs: The hall map, action effects and observation branches from Modules 2, 5 and 6
lead: The curtain rises in thirteen minutes. Give the operator a plan that works with either slide placement, replay every branch and defend the promised time.
goals:
  - Specify a time limit and the information available at each choice
  - Validate a policy with a separate interpreter for primitive actions
  - Prove a worst-case bound and challenge its assumptions
---

## Commission a plan {#project}

At minute zero the cart is at S with a slack spring, an empty tray and an idle projector. The show must be live by the **end of minute 13**, including the two minutes to start. Operations cannot overlap. Take the directed travel times from the [hall map](module_02_EN.html#map). Winding takes two minutes at B. Loading is possible only at A, using the [two drawers, accurate scan and automatic feeder](module_06_EN.html#belief). The only hidden fact is which drawer holds the slide, red or blue. No preview is required.

Before running the code, submit a common prefix, a continuation for each possible report and a table of completion times. Write down an alternative with no scan. Then try to prove that no other policy can promise an earlier finish. A successful replay demonstrates feasibility for the modelled cases. A lower bound must cover every competing policy.

## Keep hidden information out of the plan {#replay}

The interpreter knows the true colour so it can simulate a jam. The plan only sees a signal. Our plan format allows one optional scan as the last step of the prefix. Without it the only branch key the interpreter can select is `none`. A second accurate scan would supply no new information. A preview would consume the only winding with no way back to the bench, so we leave it out. These restrictions retain an optimal policy for this task.

::: compute Replay a proposed policy and three alternatives
```python
travel = {'SG':11, 'SA':4, 'SB':1, 'BA':1, 'BG':10, 'AG':4}
loading = {'red':1, 'blue':2, 'feeder':4}

def replay(plan, colour, deadline=13):
    prefix, branches = plan
    room, signal = 'S', 'none'
    wound = loaded = live = False
    t = 0
    for phase in range(2):
        steps = prefix if phase == 0 else branches.get(signal)
        if steps is None:
            return 'missing branch', t
        for i,a in enumerate(steps):
            if live:
                return 'after start', t
            if a in travel and room == a[0]:
                room = a[1]
                t += travel[a]
            elif a == 'wind' and room == 'B' and not wound:
                wound = True
                t += 2
            elif (a == 'scan' and room == 'A' and not loaded
                  and phase == 0 and i == len(steps)-1):
                signal = colour
                t += 1
            elif a in loading and room == 'A' and not loaded:
                t += loading[a]
                if a != 'feeder' and a != colour:
                    return 'jam', t
                loaded = True
            elif a == 'start' and room == 'G' and wound and loaded:
                live = True
                t += 2
            else:
                return 'blocked '+a, t
    if not live:
        return 'unfinished', t
    return ('on time' if t <= deadline else 'late'), t

outbound = ('SB','wind','BA')
finish = ('AG','start')
answers = {c:(c,)+finish for c in ('red','blue')}
scan = (outbound+('scan',), answers)
feed = (outbound, {'none':('feeder',)+finish})
guess = (outbound, {'none':('red',)+finish})
partial = (scan[0], {'red':answers['red']})
for p in (scan, feed, guess, partial):
    print([replay(p,c) for c in ('red','blue')])
assert replay((('SB','BA','scan'),answers),'blue') == ('blocked start',9)
assert replay(scan,'blue',12) == ('late',13)
```
```output
[('on time', 12), ('on time', 13)]
[('late', 14), ('late', 14)]
[('on time', 11), ('jam', 5)]
[('on time', 12), ('missing branch', 5)]
```
Each line gives red then blue. The first two policies complete the physical task in both worlds, but only the first meets the deadline in both. The last two pass a red-only test. In blue, one jams after opening a drawer, the other runs out of instructions immediately after the scan. The assertions deliberately omit winding and tighten the deadline in separate trials.
:::

## Certify the time and name the limits {#bound}

Every start needs winding and loading. The directed map forces B before A and A before G. The only successful route therefore spends $1+1+4=6$ minutes travelling, plus two winding and two starting. Those ten minutes are unavoidable in each world. At A a fixed drawer choice can jam. The feeder costs four. Paying one for the scan still leaves at least two minutes of loading in the blue world. Thus a guarantee below $10+\min(4,1+2)=13$ is impossible, and the replay attains the bound.

Deliver the policy, a trace with the clock after every operation, the lower-bound argument and one failing test. State which assumptions the guarantee uses. For instance, a scan that sometimes returns no colour changes the possible observations and requires new branches. Merely running the same two tests again cannot establish the new guarantee.

## Exercises {#exercises}

:::: exercise Trace the slower branch {#ex-7-1} ★
Record the clock after each step of the scan policy in blue. When is the colour first available?
::: solution
Reach B at 1, wind by 3, reach A at 4, obtain blue at 5, load by 7, reach G at 11 and go live at 13. No decision before minute 5 may depend on blue.
```check
same(1+2+1+1+2+4+2,13)
```
:::
::::

:::: exercise A shortcut in a test harness {#ex-7-2} ★★
A colleague deletes the scan and selects `answers[colour]` directly. The two tests finish at minutes 11 and 12. Why is this invalid and how does the interpreter expose it?
::: solution nocheck
The harness leaks the hidden colour. Up to A the observable histories are identical. Pass `(outbound, answers)` to the interpreter. Without scanning, it looks for `none` at minute 4 and finds no branch. Replacing that branch with one fixed drawer fails in the other world.
:::
::::

:::: exercise An unreadable label {#ex-7-3} ★★★
A scan can also report unknown in either world, even on every repeat. What is the best guaranteed finish? Give a failing trace for the original plan and a lower bound for the revision.
::: solution
An unknown report at minute 5 has no continuation. After any number of unknown reports both placements remain possible. A finite guaranteed policy must eventually use the feeder along that history, or use it immediately. The ten compulsory minutes plus four imply a bound of 14. Feeding immediately at A attains it. Scanning once before falling back would take 15 in the worst case.
```check
same(10+4,14)
same(10+1+4,15)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which single observation permits different drawer actions?
- [ ] Arriving at A at minute 4
- [x] Receiving a colour from the accurate scanner
- [ ] Seeing that the tray is empty
> Only the report separates the two possible histories here.

? What does a successful replay in both worlds establish at most?
- [ ] That the policy is cheapest
- [ ] That the scanner cannot misread a real label
- [x] That the policy meets the tested conditions under the given model
> Optimality needs a separate argument. Unmodelled outcomes need further tests.

? Why can the ten compulsory minutes be added to the loading bound?
- [x] The operations are disjoint, sequential and required in both worlds.
- [ ] Each operation individually has a finite duration.
- [ ] The longest loading branch always uses the feeder.
> The route, winding and start costs are paid regardless of which loading branch occurs.
```
