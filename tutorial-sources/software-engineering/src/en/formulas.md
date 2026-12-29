---
title: Decision rules and release measures
lead: Identify each requirement, its assumptions and a test that could expose a violation.
---

## Booking requirements {#room}

| Rule | Condition | Witness |
| --- | --- | --- |
| R1 | Integer slots $0\le s<e\le48$ | Reject $[4,4)$ |
| R2 | For a new valid request, return `busy` if any existing $[a,b)$ satisfies $\max(s,a)<\min(e,b)$ | Accept $[4,5)$ beside $[1,4)$ |
| R3 | Add one booking on a fresh acceptance. Leave bookings unchanged on refusal. | Check a snapshot after the call |
| R4 | Within the retry window, look up the ID before deciding again. Replay the original outcome for matching parameters and return `conflict` for different ones. | Retry after a response is lost following commit |

The interval length is $e-s$. With $m$ slots there are $m(m+1)/2$ valid intervals. If a legacy record stores the last included slot $l$, use $e=l+1$. Check [the migration](module_04_EN.html#restart) twice to test $f(f(r))=f(r)$.

## Release rehearsal {#budget}

For $N>0$ attempts and $B$ bad attempts, the good fraction is $1-B/N$. With a 99.5% threshold require $200B\le N$. Remaining budget is $\lfloor N/200\rfloor-B$ for this fixed denominator. A negative number indicates a breach. For disjoint windows, sum the event counts before dividing.

The [release exercise](module_06_EN.html#compare) uses known outcomes and a 200 ms deadline. A production measure requires a documented population, time window and treatment of missing data.
