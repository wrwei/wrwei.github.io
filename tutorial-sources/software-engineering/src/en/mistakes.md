---
title: Common mistakes
lead: Use the smallest example that exposes the difference between an intended policy and the current implementation.
---

## Policy and state {#design}

**Counting both endpoints.** The request $[47,48)$ uses one slot. Treating 48 as an occupied slot would extend the day. Revisit [R1](module_01_EN.html#decision).

**Trusting an earlier availability result.** A second caller may book the room before the write. Check again inside [the atomic operation](module_02_EN.html#race).

**Reusing the production comparison as the expected answer.** Changing one inequality can break both copies. Compare with [explicit occupied slots](module_03_EN.html#enumerate).

## Migration and release {#delivery}

**Adding one to an already exclusive end.** Each repeat migration would extend the booking by a slot. Always derive `end` from `last` and flag any disagreement.

**Issuing a new ID after a timeout.** A new ID describes a fresh attempt. To recover an uncertain decision, retry with the [saved ID and parameters](module_05_EN.html#receipt).

**Counting only received replies.** A service that drops difficult requests could appear excellent. Start the denominator from requests issued and include timeouts as defined in [the release rehearsal](module_06_EN.html#indicator).

## Living with the code {#later}

**Searching before the fault fails every time.** Halving with a case that fails now and then [can end at an innocent change](module_08_EN.html#flaky).

**Repairing while refactoring.** The price of 1,772 kinds of bookings would have changed [without anybody deciding it](module_09_EN.html#decide).

**Reviewing only the case in the author’s test.** All three faults in `cancel` show up [in cases that nobody tried](module_10_EN.html#read).

**Taking equal lists for complete ones.** Two reviewers find [the same easy faults](module_10_EN.html#estimate).

**Installing from a range on the new server.** The range allows versions [that nobody has tested](module_11_EN.html#lock).

**“Be more careful next time.”** Nobody can check in a month [whether that has been done](module_12_EN.html#actions).
