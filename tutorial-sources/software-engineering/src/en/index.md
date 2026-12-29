---
title: Software Engineering
lead: Follow a booking service from a disputed requirement to a release rehearsal. Decide what evidence the team needs before each change.
---

## Can one club start as soon as another finishes? {#start}

A club wants a room at the instant another booking ends. A second club retries after losing a reply. Which results are acceptable, and how would a team know if a change broke the agreement? You will write acceptance criteria, define module boundaries, test competing implementations, migrate old records and examine the evidence for a release.

You will need [Python functions](../cs/module_03_EN.html) and basic [SQL](../cs/module_12_EN.html). [Git and GitHub](../git/index.html) covers the mechanics of collaboration. [Object-Oriented Design](../ood/index.html) covers classes and responsibilities. Here we follow a change across interfaces, records and releases.

<!-- modules -->

## Make a review packet {#practice}

Run the [seven Python experiments](software-engineering-code.zip) with Python 3.10 or later, SQLite support and assertions enabled. All examples run locally using the standard library. For each requirement record a boundary example, a failure you can reproduce and the evidence that would change your decision. The final exercise uses a temporary database.

Keep the [decision rules](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html) nearby. Continue with [Databases](../databases/index.html) and [Distributed Systems](../distributed-systems/index.html) for deeper treatment of transaction boundaries and retries.
