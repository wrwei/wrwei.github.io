---
title: Computer Networks
lead: Trace a packet from one link to another and a reply back to its sender. Predict queueing, routing changes, retransmissions and the cost of reloading a page.
---

## Where to start {#start}

Start after [Computer Science Fundamentals, Module 11](../cs/module_11_EN.html). You will use binary numbers, rates, lists and dictionaries. The [graph introduction](../cs/module_07_EN.html) is useful before computing shortest routes.

Start by finding where a packet waits and how a router chooses its next hop. Follow forwarding decisions across a changing network, then decide what an acknowledgement can establish. The final project puts several caches and a persistent connection on one timeline.

<!-- modules -->

## Run the experiments {#resources}

Download the [seven Python scripts](computer-networks-code.zip) and extract them. Run `python module_01.py` with Python 3.10 or later. All examples use the standard library.

The experiments run entirely offline. Each models one specific rule. Predict the effect of losing one message or delaying one event, then edit the trace and test your prediction. Continue with [Distributed Systems](../distributed-systems/index.html) for reasoning about multiple communicating processes. Any computer on the path can read or write a packet, so [Cybersecurity Fundamentals, Module 3](../cybersecurity/module_03_EN.html#claim) asks who sent a message.

See the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html).
