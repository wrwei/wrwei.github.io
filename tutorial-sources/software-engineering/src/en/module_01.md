---
title: Turn a request into acceptance criteria
part: 1
minutes: 50
needs: Basic Python functions, lists and comparisons
lead: Two clubs want the same rehearsal room. One booking ends at boundary 14 and the next would start there. Make the rule precise enough for both clubs to predict the answer.
goals:
  - Elicit boundary decisions from a stakeholder request
  - Derive an overlap predicate and a decision table
  - Connect a requirement to an observable acceptance test
---

## What does a booking reserve? {#ask}

A club organiser asks, “Please stop double bookings.” A caretaker needs time to reset chairs. An organiser wants the next group to start immediately. A user who sees a rejection wants to know whether the request was malformed or another group has priority. Each answer changes what code and tests must do. Ask for examples on which the proposed policies disagree.

Adopt these decisions for our project. We have one room and one planning day divided into 48 half-hour slots numbered 0 through 47. Use integers for boundaries from 0 through 48. A request $(s,e)$ reserves $[s,e)$, covering slots $s$ through $e-1$. The end is exclusive. No reset time is required and accepted requests keep priority. The model works in slot numbers, leaving calendar conversion outside this service.

## Which response wins? {#decision}

**R1** requires $0\le s<e\le48$ and exact integer inputs. **R2** forbids overlap with any accepted booking. **R3** requires that an acceptance adds one booking and that a refusal changes none. For a new interval $[s,e)$ and an existing interval $[a,b)$, the earliest possible shared slot is $\max(s,a)$. It must precede both ends. For valid intervals, overlap therefore occurs precisely when

$$

\max(s,a)<\min(e,b).

$$

| Valid request? | Overlap? | Response | Bookings added |
| --- | --- | --- | --- |
| No | Irrelevant | `invalid` | 0 |
| Yes | Yes | `busy` | 0 |
| Yes | No | `accepted` | 1 |

## Make disagreement cheap to find {#acceptance}

::: compute Check a table of independent requests
```python
def decide(bookings, s, e):
    if type(s) is not int or type(e) is not int or not 0 <= s < e <= 48:
        return "invalid"
    if any(max(s, a) < min(e, b) for a, b in bookings):
        return "busy"
    return "accepted"

for request, expected in [
    ((14, 16), "accepted"), ((13, 15), "busy"), ((14, 14), "invalid"),
    ((-1, 20), "invalid"), ((True, 5), "invalid"), ((47, 48), "accepted")
]:
    actual = decide([(10, 14)], *request)
    print(request, actual)
    assert actual == expected
```
```output
(14, 16) accepted
(13, 15) busy
(14, 14) invalid
(-1, 20) invalid
(True, 5) invalid
(47, 48) accepted
```
For $(14,16)$ against $(10,14)$ both intersection bounds equal 14, leaving no common slot. For $(-1,20)$ the numbers would suggest overlap, but R1 takes priority. In Python a boolean is an instance of `int`, so this contract deliberately checks the exact type.
:::

An **acceptance criterion** states observable behaviour under a given starting condition. For R3 start from $[(10,14)]$, submit $(14,16)$ once and list bookings again. Expect `accepted` and exactly the two intervals. The script tests the decision only. A program that prints the right word but never saves anything would still pass. Keep this missing check visible for Module 2.

## Exercises {#exercises}

:::: exercise The last possible slot {#ex-1-1} ★
What is the latest valid one-slot request? Can it be accepted beside $[43,47)$?
::: solution nocheck
It is $[47,48)$. The intervals meet at 47 and share no slot, so acceptance is required.
:::
::::

:::: exercise Find the hidden overlap {#ex-1-2} ★★
A developer checks only whether the new start lies inside an existing booking. Find a failing request with $[10,14)$ already accepted.
::: solution
Try $[8,16)$. The start is earlier, yet the intersection is all four slots from 10 through 13. The response must be `busy`.
```check
same(min(16,14)-max(8,10),4)
```
:::
::::

:::: exercise Negotiate a reset gap {#ex-1-3} ★★★
The caretaker now requests one empty slot between bookings. State the revised compatibility rule and two tests that distinguish a one-slot gap from both zero and two.
::: solution nocheck
Require $e+1\le a$ or $b+1\le s$ for each existing interval $[a,b)$. After $[10,14)$ reject $[14,15)$ but accept $[15,16)$. The first rejects a zero-gap policy and the second rejects a two-gap policy. The remaining course uses the original policy.
:::
::::

## Check yourself {#quiz}

```quiz
? How many slots does $[10,14)$ use?
- [ ] Five
- [ ] Three
- [x] Four
> Subtract the start from the exclusive end.

? What wins when a request is invalid and appears to overlap?
- [x] `invalid`
- [ ] `busy`
- [ ] `accepted`
> The decision table checks validity first.

? What additional observation tests R3?
- [ ] The source file name
- [x] The bookings after the request
- [ ] The number of loops
> R3 specifies the change in state.
```
