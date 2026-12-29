---
title: Decision rules and release measures
lead: Read the requirement, its assumptions and an observation that could reveal a violation.
---

## Booking requirements {#room}

| Rule | Condition | Witness |
| --- | --- | --- |
| R1 | Integer slots $0\le s<e\le48$ | Reject $[4,4)$ |
| R2 | Reject if $\max(s,a)<\min(e,b)$ for any existing $[a,b)$ | Accept $[4,5)$ beside $[1,4)$ |
| R3 | Add one booking on a fresh acceptance, none on refusal | Check a snapshot after the call |
| R4 | For a known ID replay equal parameters and reject changed parameters | Retry after losing a committed reply |

The interval length is $e-s$. With $m$ slots there are $m(m+1)/2$ valid intervals. If a legacy record stores the last included slot $l$, use $e=l+1$. Check [the migration](module_04_EN.html#restart) twice to test $f(f(r))=f(r)$.

## Release rehearsal {#budget}

For $N>0$ attempts and $B$ bad attempts, the good fraction is $1-B/N$. With a 99.5% threshold require $200B\le N$. Remaining budget is $\lfloor N/200\rfloor-B$ for this fixed denominator. A negative number indicates a breach. For disjoint windows, sum the event counts before dividing.

The [release exercise](module_06_EN.html#compare) uses known outcomes and a 200 ms deadline. A production measure requires a documented population, time window and treatment of missing data.
