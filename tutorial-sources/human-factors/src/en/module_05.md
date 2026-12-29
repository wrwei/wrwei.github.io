---
title: Can the same person complete every step?
part: 2
minutes: 55
needs: Sets, intersections and the task plan
lead: Nine visitors out of ten can reach the tray. Nine can read the screen and nine can use the confirmation control. How many can return a book independently?
goals:
  - Calculate joint task coverage from paired observations
  - Bound coverage when only marginal totals remain
  - Test an alternative interaction route end to end
---

## Three different nines {#intersection}

An **accommodation** question asks whether the design fits a person performing a task in a specified context. Suppose ten participants each attempt all three steps under the same conditions. P1 cannot reach the tray, P2 cannot read the display and P3 cannot activate the control. The other seven can do all three. Each component score is 90%, while whole-task capability in this sample is 70%.

For success sets $R,V,C$ the people who can do all three form $R\cap V\cap C$. Multiplying separate success fractions assumes a probabilistic independence model. A common obstruction can affect several steps for the same person. Keep observations linked using trial codes.

## What can be bypassed? {#alternatives}

A tactile control with spoken feedback offers an alternative to reading and tapping. Both routes still require the tray. Record who can actually use the whole alternative, including how to discover and start it. In this exercise P2 and P3 can do so. P1 can also use the alternative controls.

::: compute Compare unions of complete routes
```python
people = set(range(1,11))
reach = people - {1}
view = people - {2}
tap = people - {3}
audio = {1,2,3}
default = reach & view & tap
either = default | (reach & audio)
print(sorted(default))
print(sorted(people - either))
assert either == reach & ((view & tap) | audio)
```
```output
[4, 5, 6, 7, 8, 9, 10]
[1]
```
Taking the union with the audio set alone would claim success for P1. Draw the common physical step outside the choice of controls. Offer a second deposit position or a staffed handover, then record independence and assisted completion separately.
:::

## What to test in place {#context}

A person who reaches an empty tray may struggle while holding several books. Test the approach, reach, feedback and exit as one sequence with representative loads. Check whether spoken titles can be overheard. Provide a private option and test it too. A ten-person trial can reveal a barrier but cannot establish coverage in a whole community.

## Exercises {#exercises}

:::: exercise Count the improvement {#ex-5-1} ★
How many additional participants can use the kiosk independently with the alternative?
::: solution
P2 and P3, raising the total from seven to nine. That is 20 percentage points in this sample.
```check
same(100*(9-7)/10,20)
```
:::
::::

:::: exercise Lose the trial codes {#ex-5-2} ★★
With only the three counts of nine, give sharp bounds for the original task.
::: solution nocheck
At most three distinct people failed a step, leaving at least seven. At least one failed, leaving at most nine. Distinct failures attain seven. One person failing every step attains nine.
:::
::::

:::: exercise Test the alternative fairly {#ex-5-3} ★★★
An observer enabled speech before every trial. Which part of the conclusion is unsupported?
::: solution nocheck
Independent discovery and activation remain untested. Start from the normal idle state and record whether visitors find and launch the option without hints.
:::
::::

## Check yourself {#quiz}

```quiz
? Which operation combines mandatory steps?
- [ ] Union
- [ ] A sum of percentages
- [x] Intersection
> The same participant must complete them all.

? What remains common to the two routes?
- [ ] Reading the display
- [x] Reaching the tray
- [ ] Tapping the screen
> The new route changes the controls.

? Which figure describes observed independent completion after the change?
- [x] Nine out of ten
- [ ] All ten
- [ ] Seven out of ten
> P1 still cannot reach the tray.
```
