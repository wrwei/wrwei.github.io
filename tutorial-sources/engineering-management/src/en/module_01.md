---
title: Plan the handover before the work
part: 1
minutes: 45
needs: Basic Python dictionaries and sets
lead: A field team needs a portable scanner that can record equipment labels offline and synchronise at the depot. What exactly must the project hand over?
goals:
  - Set a scope boundary with named interfaces
  - Decompose deliverables into accountable work packages
  - Link completion to observable evidence
---

## Define the promise {#scope}

The depot manager accepts one pilot unit, a bench test record, a supervised route trial and a recovery guide. Existing label printing and the depot database stay with operations. The project owns the export adaptor up to the agreed import interface. Operations must provide a sample import and a test account before work starts. Record these as external dependencies and check them at the planning review.

A work breakdown structure organises the deliverables. A schedule later orders the work. Split the unit into an interface agreement, firmware and enclosure. Assign the export adaptor to the firmware package and the check against the depot importer to the bench package. Split evidence into bench and fit reports plus the route trial. Keep a handover package for the guide and receipt. A small task such as ordering a gasket sits inside the enclosure package. Count its effort there once.

| ID | Package | Accountable role | Evidence of completion |
| --- | --- | --- | --- |
| A | Interface | Lead | Agreed record example |
| B | Firmware | Developer | Versioned offline build with export adaptor |
| C | Enclosure | Designer | Identified prototype |
| D | Bench | Test lead | Import comparison report |
| E | Fit | Technician | Fit report for prototype |
| F | Route | Field lead | Reconciled scan list |
| G | Handover | Depot manager | Guide and receipt |

## Audit evidence coverage {#coverage}

The draft ledger below assigns the report twice and forgets the receipt. This audit checks one primary owner per evidence item. Several people may still contribute.

::: compute Reconcile a draft breakdown
```python
from collections import Counter

required = set('schema build shell bench fit scans guide receipt'.split())
draft = {'A':['schema'], 'B':['build'], 'C':['shell'], 'D':['bench'],
         'E':['fit'], 'F':['scans', 'bench'], 'G':['guide']}

def audit(ledger):
    counts = Counter(x for items in ledger.values() for x in items)
    return sorted(required-counts.keys()), sorted(x for x in counts if counts[x]>1)

print(audit(draft))
draft['F'].remove('bench')
draft['G'].append('receipt')
print(audit(draft))
```
```output
(['receipt'], ['bench'])
([], [])
```
A clean list proves coverage of the declared items only. To close F, the field lead must reconcile the identifiers and order of all trial scans with the depot import, resolving unexplained omissions. An empty file with the right name cannot close the package.
:::

## Control the boundary {#outside}

A request to distribute ten units changes quantity, training and evidence needs. Log it separately with a requester and decision date. Do not bury it inside one pilot task. Use [Requirements Engineering](../requirements-engineering/index.html) to refine the measurable behaviour before estimating that extension.

## Exercises {#exercises}

:::: exercise Find the orphan {#ex-1-1} ★
What was missing from the draft?
::: solution nocheck
The receipt. A guide can exist before anyone accepts the unit, so the two need distinct evidence.
:::
::::

:::: exercise Check effort {#ex-1-2} ★★
C has 18 hours including a four-hour gasket order. B has 24 hours. A report adds all three numbers. Correct the total.
::: solution
The order is a child of C. Count B and C once each for 42 hours. The draft overstates effort by four hours.
```check
same(18+24,42)
```
:::
::::

:::: exercise Make a completion rule auditable {#ex-1-3} ★★★
Specify how D should close if a duplicate import is possible after reconnecting. Who supplies the comparison input?
::: solution nocheck
Operations provides an agreed sample and account. The test lead records the build and initial database state, interrupts a transfer, retries and compares imported IDs and counts with the sample. Resolve any duplicate or record a formal disposition before claiming completion.
:::
::::

## Check yourself {#quiz}

```quiz
? What is outside the pilot scope?
- [ ] The export adaptor
- [x] Replacing the depot database
- [ ] The recovery guide
> Operations retains the database.

? Which artefact groups deliverables?
- [x] Work breakdown structure
- [ ] A single completion date
- [ ] A clock reading
> Grouping precedes sequencing here.

? What does the audit establish?
- [ ] The scanner works.
- [ ] All risks are closed.
- [x] Declared evidence has no missing or duplicate assignment after repair.
> Content still requires review.
```
