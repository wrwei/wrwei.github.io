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
