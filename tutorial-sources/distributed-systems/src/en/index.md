---
title: Distributed Systems
lead: A booking reply disappears. Can the client retry safely? Start with this question, then study logical clocks, quorums and consensus before designing a ticket desk that works offline.
---

## What can each participant see? {#prepare}

Start with the treatment of requests in [Computer Networks](../computer-networks/index.html), [database transactions](../databases/module_06_EN.html) and [concurrent histories](../concurrency/module_04_EN.html). For each example draw separate columns for the client, server and persistent storage. Hide everything except the client’s column. Which conclusions can the client still justify?

<!-- modules -->

## A laboratory on one computer {#run}

Extract the [Python simulations](distributed-systems-code.zip). Run `python module_01.py` with Python 3.10 or later. They need no network access. Each script isolates one protocol rule and its assumptions. Try deleting a message or repeating a snapshot before checking the trace against your prediction.

Use the [reference sheet](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html) to review the final design.
