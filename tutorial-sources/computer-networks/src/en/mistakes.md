---
title: Common mistakes
lead: Try a counterexample with two packets, two clocks or two versions of the same table.
---

## Reasoning about a path {#path}

**The first bit has to wait for the last bit before travelling.** On one link the first bit propagates as later bits are sent. A store-and-forward router waits before starting the next transmission.

**Two adjacent prefixes can always merge.** Check alignment and identical actions. Last-byte ranges 64–127 and 128–191 cannot form one /25.

**Shortest routes exclude all transient loops.** Draw the two versions of the diamond graph from Module 4. Next hops computed from different versions of the graph can direct neighbours towards each other.

## Interpreting silence and replies {#response}

**No ACK means no delivery.** Lose the reply after successful receipt. A retry must handle duplicates.

**A bigger window always increases throughput.** Once the bottleneck stays busy, additional traffic can queue and increase observed delay.

**A 304 means the browser used its cache without a request.** A 304 is a response to a conditional request. A local fresh hit can skip the network entirely.
