---
title: Databases
lead: Two clerks promise the same camera to different borrowers. Design a lending system in SQLite and decide which promises the database can keep.
---

## A day at the desk {#start}

Start with [Computer Science Fundamentals 12](../cs/module_12_EN.html). You should be able to read a simple SQL query and run Python. First decide what counts as one fact. Then follow a report from the rows it ought to contain to the pages the machine must read. Finally, check whether the records remain consistent when two clerks work at once or a checkout fails halfway through.

<!-- modules -->

## Run the desk locally {#workshop}

Download the [seven experiments](databases-code.zip). Use Python 3.10 or later with the standard sqlite3 module and assertions enabled. Run `python module_01.py` inside the extracted folder. Tables are created in memory or in a temporary folder. Predict the rows including duplicates and missing values. Change one assumption and try again.

Use the [reference sheet](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html) while preparing the audit. Continue with [Distributed Systems](../distributed-systems/index.html) to see what happens if a reply goes missing. What happens when a borrower is called O’Neil? [Cybersecurity Fundamentals, Module 4](../cybersecurity/module_04_EN.html#quote) has the answer.
