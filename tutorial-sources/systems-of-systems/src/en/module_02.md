---
title: Two valid tickets, one disputed entry
part: 1
minutes: 55
needs: The ticket exchange in Module 1 and basic time arithmetic
lead: At 19:30 the exchange still accepts a ticket. The theatre treats 19:30 as the first excluded instant. Both systems parsed the message successfully. Locate the disagreement.
goals:
  - Distinguish structure from meaning and agreed action
  - Preserve identity and time when crossing a boundary
  - Design boundary cases that test both operators
---

## Can both sides read the fields? {#schema}

A booking carries an issuer, a local reference, a performance and two times. The exchange treats a reference as text scoped to the issuer. The theatre imports it as a number. Both accept `007`. Trouble arrives when issuer A also sells `7` or issuer B sells `007`. A local key has escaped its namespace.

Use the pair of issuer and exact reference for an issuer that promises never to reuse a reference. If references restart per performance, include performance too. Agree who publishes that rule, how an update supersedes an earlier record and what a missing issuer means. A valid message shape settles none of these decisions.

## One instant, two clocks {#instant}

Set admission to the half-open interval $[a,b)$ of actual instants. Include the opening instant and exclude the closing instant. Require an explicit numeric offset from UTC on each timestamp. This example uses whole seconds on a single date. A recurring local-time event also needs rules for seasonal clock changes.

::: compute Test the two boundaries using different clock offsets
```python
from datetime import datetime, timezone

def instant(s):
    t = datetime.fromisoformat(s)
    if t.utcoffset() is None:
        raise ValueError("missing offset")
    return t.astimezone(timezone.utc)

a = instant("2026-06-10T19:00:00+02:00")
b = instant("2026-06-10T19:30:00+02:00")
for clock in ("16:59:59","17:00:00","17:29:59","17:30:00"):
    t = instant("2026-06-10T"+clock+"+00:00")
    print(clock, a <= t < b)
keys = [('A','007'),('A','7'),('B','007')]
print(len(set(keys)), len({int(k) for _,k in keys}))
```
```output
16:59:59 False
17:00:00 True
17:29:59 True
17:30:00 False
3 1
```
An inclusive end at either site changes exactly the last verdict in this test. Dropping both the issuer and leading zeros collapses three references into one. Keep both tests even if the current sample contains a single issuer.
:::

## What happens after a rejection? {#joint}

Give both organisations the same four timestamped cases and expected outcomes. Compare the decisions at the gate with the exchange log. If an offset is absent, refer the ticket for review under a named desk procedure. Rehearse the handoff, including what the visitor hears and who may override a result. This tests the work that follows a message.

## Exercises {#exercises}

:::: exercise Last valid second {#ex-2-1} ★
Which whole second in UTC is the last acceptable one?
::: solution
17:29:59. At 17:30:00 the interval has ended.
```check
same(30*60-1,1799)
```
:::
::::

:::: exercise Keep the issuer only {#ex-2-2} ★★
How many distinct keys survive if references become numbers but issuers are kept?
::: solution nocheck
Two. A’s two identifiers coincide. B’s remains distinct.
:::
::::

:::: exercise When day changes {#ex-2-3} ★★★
An event starts at 00:10 with an offset of two hours ahead of UTC. How can a date-only join fail?
::: solution nocheck
It is 22:10 on the previous UTC date. Match a performance identifier and compare instants, keeping the local display date separately.
:::
::::

## Check yourself {#quiz}

```quiz
? What does successful parsing establish?
- [ ] Admission is guaranteed.
- [ ] The reference is globally unique.
- [x] The parser accepted the representation.
> Meaning needs additional agreement.

? Why preserve leading zeros?
- [ ] All identifiers are quantities.
- [x] The issuer distinguishes the text forms.
- [ ] They change the clock offset.
> The issuer defines identity.

? What is the agreed response to an absent offset?
- [x] Refer to the desk for review
- [ ] Assume the gate clock’s zone
- [ ] Admit automatically
> The contract includes the exception path.
```
