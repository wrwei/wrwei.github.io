---
title: Common distributed systems mistakes
lead: Challenge a protocol by delaying one message at a time.
---

## Evidence about the past {#knowing}

**A timeout means no sale.** Delay only the acknowledgement after a commit. The client times out while the ticket is already issued. Reuse the [request ID](module_01_EN.html#identity).

**A higher clock proves dependence.** Let a disconnected process do three local operations. Its scalar time can exceed another process’s without receiving anything.

**A quorum always means the latest value.** Delay all but one copy of a new write. One read can see it and the next miss it. Check the [read protocol](module_03_EN.html#partial) as well as set intersection.

## Decisions and resources {#promises}

**A yes vote means commit.** A different resource may still refuse. A prepared participant must preserve its ability to follow either decision.

**Convergence prevents overselling.** Replay [two sales of one place](module_07_EN.html#failure). Both replicas can agree that two tickets were sold even though capacity was one. Allocate rights before disconnection or coordinate before promising the place.
