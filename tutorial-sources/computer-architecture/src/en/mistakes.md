---
title: Common mistakes
lead: Use a short trace to test your performance argument.
---

## Confusing representation with behaviour {#meaning}

**A carry implies signed overflow.** Add 255 and 1 as bytes. The carry is set but −1 plus 1 fits. Decode both operands before interpreting the result.

**A four-byte program executes just four instructions.** In the countdown, each taken branch revisits two addresses. Count visits including the final test.

**A forwarded load is ready immediately.** Draw its memory stage beside the consumer’s execute stage. A value arriving at the end of a cycle is late for an input needed at the start.

## Comparing unlike quantities {#units}

**Twice the clock means half the time.** Recompute cycles for any fixed-time memory waits and check the dynamic instruction mix.

**A small working set always fits.** Alternate byte addresses 1 and 17 in a direct-mapped cache with four lines of four bytes each. Two different blocks contend for one slot.

**Peak bandwidth predicts exact time.** It gives a lower bound on transfer time. A dependency chain may prevent the processor from issuing enough requests to reach that rate.
