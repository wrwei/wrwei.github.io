---
title: Project — negotiate a festival service agreement
part: 3
minutes: 80
needs: The journey, capacity and recovery models in Modules 1–6
lead: The festival can hire a shared coach and staff a backup desk. Decide what to reserve in advance and what a dispatcher can choose after a disruption is reported.
goals:
  - Write a collective target with a minimum for each community
  - Separate advance commitments from contingent decisions
  - Construct a witness for each scenario and identify an uncovered case
---

## Negotiate with both towns {#offer}

At a later concert 60 people travel from East and 40 from West. The towns ask for at least 90 admissions in all and at least 80% of each town’s group. Thus the separate floors are 48 and 32. Choose the least costly advance reservation that meets all three conditions in every listed scenario.

| Scenario | East seats | West seats | Gate slots |
| --- | --- | --- | --- |
| Normal | 60 | 40 | 100 |
| East disruption | 35 | 40 | 100 |
| West disruption | 60 | 20 | 100 |
| Reader outage | 60 | 40 | 70 |

A coach adds fifteen seats to **one** town for four points. A compatible fallback desk adds twenty gate slots for three points. Reserve each at most once. Timely reports allow coach dispatch to either town. Each passenger using a counted seat reaches the gate before processing starts. The depot and desk each confirm staffing.

## Show how the plan works {#plans}

::: compute Find a dispatch and two admission counts for each case
```python
from itertools import product

cases = [(60,40,100),(35,40,100),(60,20,100),(60,40,70)]
def response(case, coach, desk):
    e,w,g = case
    for route in (['-', 'E', 'W'] if coach else ['-']):
        east = min(60,e+15*(route == 'E'))
        west = min(40,w+15*(route == 'W'))
        for x in range(48,east+1):
            for y in range(32,west+1):
                if 90 <= x+y <= g+20*desk:
                    return route,x,y
    return None

plans = []
for c,d in product((0,1),repeat=2):
    replies = [response(s,c,d) for s in cases]
    print(c,d,replies)
    if all(replies):
        plans.append(4*c+3*d)
assert min(plans) == 7
```
```output
0 0 [('-', 50, 40), None, None, None]
0 1 [('-', 50, 40), None, None, ('-', 50, 40)]
1 0 [('-', 50, 40), ('E', 50, 40), ('W', 55, 35), None]
1 1 [('-', 50, 40), ('E', 50, 40), ('W', 55, 35), ('-', 50, 40)]
```
Reserve both resources for seven points. In the last row, dispatch East when East loses seats and West when West loses seats. The dash means no dispatch. Each pair of numbers gives East and West admissions, in that order. The search stops at the first sufficient allocation. Extra seats need not go unused in operation. Without the desk the outage caps entry at 70. Without the coach either town can fall below its floor. Even with both resources, a fixed coach destination would fail one disruption.
:::

## Obtain the signatures {#evidence}

Submit the reservations, scenario responses, the latest dispatch notice supported by a timed rehearsal and the authority to redirect the coach. Ask the desk to demonstrate both ticket versions. Include a joint exercise with late reports and a review trigger for the next timetable change. State which outcomes the agreement excludes.

## Exercises {#exercises}

:::: exercise Total alone {#ex-7-1} ★
Would 60 East and 30 West pass?
::: solution
The total is 90 but West needs 32. The agreement fails.
```check
same(40*80/100,32)
```
:::
::::

:::: exercise Two simultaneous losses {#ex-7-2} ★★
Test the unlisted case with 35 East seats, 20 West seats and 100 gate slots.
::: solution nocheck
Even with a coach only $35+20+15=70$ people can travel. More gate capacity cannot help.
:::
::::

:::: exercise Lose the information {#ex-7-3} ★★★
Reports now arrive after dispatch. Which part of the argument breaks?
::: solution nocheck
We used a different dispatch for each observed case. Now a single dispatch must cover indistinguishable cases. Sending East leaves West at 20 in its disruption. Sending West leaves East at 35 in its disruption.
:::
::::

## Check yourself {#quiz}

```quiz
? What is fixed before any report?
- [ ] Which disruption occurs
- [x] Resource reservations
- [ ] Which town needs the coach
> Dispatch may depend on a timely report.

? Why test the desk’s message versions?
- [x] Only usable slots count towards the plan.
- [ ] It establishes how many seats the coach can offer.
- [ ] Version numbers determine the town quotas.
> Interoperability underpins the capacity assumption.

? What has the search established?
- [ ] A guarantee under every possible disruption
- [ ] A probability of future success
- [x] Feasibility for every listed case under the assumptions
> The scenario list limits the claim.
```
