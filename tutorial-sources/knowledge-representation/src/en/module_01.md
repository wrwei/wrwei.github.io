---
title: Two prints called Dawn
part: 1
minutes: 40
needs: Python tuples, sets and loops
lead: A curator asks who made Dawn. The museum has two prints with that title. One credits two studios. Can your catalogue preserve all three attributions?
goals:
  - Choose identifiers and define predicate arguments
  - Distinguish a recorded fact from a query with a variable
  - Preserve the sources of a fact when removing duplicates
---

## What gets an identifier? {#objects}

At the fictional River Gate Print Museum a volunteer starts a dictionary keyed by title. After entering the second Dawn they can no longer retrieve the first. Before choosing a data structure, decide what the curator wants to ask. A guide entry describes one physical print. Give each print a stable identifier and treat the title as a property that several prints can share.

| Print ID | Title | Credited studios | Source slips |
| --- | --- | --- | --- |
| `a` | Dawn | `reed` and `lark` | 1 and 2 for Reed, 3 for Lark |
| `b` | Dawn | `heron` | 4 |
| `c` | Ferry | `kite` | 5 |

In this course different IDs within one type denote different objects. We also keep the list of objects fixed within a snapshot, a copy of the records at a particular time. These are explicit modelling choices. When two archives use different IDs for the same print, reconcile their identities before combining the records. An unknown credit can still connect two known objects.

## Claims the catalogue can express {#atoms}

A **predicate** names a property or relation with an ordered list of arguments. Define `made(x,s)` to mean that studio `s` is credited on print `x`. This says nothing about the printer's address or the present owner. The predicate has **arity** two because it has two argument places. A property such as `photo(x)`, meaning the museum has a photograph of the print, has arity one.

Filling both places with names gives a **ground atom** such as `made(a,reed)`. Asserting it adds a fact to the knowledge base. Asking whether it is recorded leaves the facts untouched. Asking `made(a,s)` with `s` a variable requests the substitutions that match. Here the answers are `reed` and `lark`. Compare this with `made(x,reed)`, where the answer is a print.

## Count claims and slips separately {#sources}

::: compute Look up one print and retract one slip
```python
from collections import defaultdict

title = {'a': 'Dawn', 'b': 'Dawn', 'c': 'Ferry'}
slips = [(1,'a','reed'), (2,'a','reed'), (3,'a','lark'),
         (4,'b','heron'), (5,'c','kite')]

def catalogue(records):
    sources = defaultdict(set)
    for number, x, s in records:
        sources[x,s].add(number)
    return dict(sources)

def credits(facts, item):
    return sorted(s for x,s in facts if x == item)

facts = catalogue(slips)
print(len(slips), len(facts))
for item in sorted(title):
    if title[item] == 'Dawn':
        print(item, credits(facts, item))

after = catalogue(slips[1:])
print(sorted(after['a','reed']))
assert set(facts) == set(after)
assert credits(catalogue(slips[2:]), 'a') == ['lark']
```
```output
5 4
a ['lark', 'reed']
b ['heron']
[2]
```
A dictionary key is one ordered pair. Its value is a set of supporting slip numbers. Five slips give four facts. Removing slip 1 changes the evidence for Reed but leaves the fact in place. Removing both Reed slips changes the answers. The code rebuilds from the surviving records so an empty set of sources never masquerades as a fact.
:::

## A precise negative answer {#boundary}

Is `made(c,reed)` in this snapshot? No. Can the catalogue establish that Reed had no credit on Ferry? That depends on whether the record of credits is complete. Unless a lesson says otherwise, allow unrecorded credits. In [Module 2](module_02_EN.html#worlds) we will describe two possible worlds that agree on every recorded fact and disagree on a query.

## Exercises {#exercises}

:::: exercise Ask in the other direction {#ex-1-1} ★
How many distinct prints and how many slips answer `made(x,reed)`?
::: solution
Only `a` matches. Both slips 1 and 2 support it, so the counts are one and two.
```check
slips = [(1,'a','reed'), (2,'a','reed'), (3,'a','lark'), (4,'b','heron'), (5,'c','kite')]
reed = [(i,x) for i,x,s in slips if s == 'reed']
same([len({x for i,x in reed}),len(reed)],[1,2])
```
:::
::::

:::: exercise Withdraw without overdeleting {#ex-1-2} ★★
Remove slips 1 and 3. Which credits remain for `a` and how many distinct facts remain overall?
::: solution
Slip 2 still supports `reed`. The Lark credit loses its last source. With the two unchanged facts for the other prints, three facts remain.
```check
same([len({1,2}-{1,3}),len({3}-{1,3}),sum(bool(g-{1,3}) for g in [{1,2},{3},{4},{5}])],[1,0,3])
```
:::
::::

:::: exercise Design a collision test {#ex-1-3} ★★★
A report keeps only pairs of title and studio. Exhibit two different attributions that would give exactly the same report for the two copies of Dawn.
::: solution
Move the Lark credit from `a` to `b`, keeping Reed and Heron where they are. The three title and studio pairs survive unchanged, yet a visitor looking at `a` would get a different answer. Keep the print ID through the lookup.
```check
holds((lambda old,new: old!=new and {s for _,s in old}=={s for _,s in new})({('a',1),('a',2),('b',3)},{('a',1),('b',2),('b',3)}))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which choice uniquely identifies a print here?
- [ ] The title
- [x] The print ID
- [ ] The number of credited studios
> Two prints share a title and two have one credited studio each.

? What is the arity of `made`?
- [x] 2
- [ ] 4
- [ ] 5
> Count argument positions, even when the number of facts changes.

? What does an empty lookup establish immediately?
- [ ] The print has no studio credit.
- [ ] The curator has checked every slip in existence.
- [x] No stored fact matches.
> A stronger conclusion needs evidence of completeness or a separate negative statement.
```
