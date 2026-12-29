---
title: Check a proof and challenge an explanation
part: 3
minutes: 55
needs: Models from Module 2 and rule closure from Module 3
lead: The guide correctly includes a special feature in its candidate list. The attached note credits a northern studio that no one can identify. How can a correct answer have a faulty explanation?
goals:
  - Replay a derivation from named evidence and fixed rules
  - Reject circular arguments and mislabelled sources
  - Check a countermodel against the entire knowledge base
---

## Freeze the claim before checking it {#claim}

Look only at print `b`. Work with the six propositions $N,P,E,F_s,I,J$ and the [five rules](module_03_EN.html#rules). We use `F` for $F_s$ in the program. The photo register supplies $P$ and a curator's memo supplies $F_s$. Those are our only input facts. The claim under review is eligibility $E$. The [editorial hold](module_05_EN.html#policy) concerns a separate action.

A **proof certificate** here is a sequence of pairs. Each pair claims a proposition and names either a source or a rule. Check a source against the input ledger. For a rule, compare its head with the claimed proposition and require every premise to appear earlier. Require the final claim to be the requested goal. The checker never treats a newly submitted line as its own premise.

| Claimed line | Reason offered | Check |
| --- | --- | --- |
| $P$ | Photo register | Valid source |
| $N$ | Curator's memo | The memo records only $F_s$ |
| $E$ | Ordinary rule | The premise $N$ has no valid earlier line |

The note fails on line two. A different certificate can prove $E$ in two lines using the memo and the feature rule. Rejecting the submitted proof answers a question about one argument. To refute the claim that $N$ follows, we need a model in which $N$ is false.

## Two independent forms of evidence {#replay}

::: compute Check submitted lines and candidate worlds
```python
sources = {'photo':'P', 'memo':'F'}
rules = {'ordinary':('NP','E'), 'feature':('F','E'), 'index':('E','I'),
         'copy':('I','J'), 'back':('J','I')}
atoms = set('NPFEIJ')

def proof(goal, lines):
    known = set()
    for number,(atom,reason) in enumerate(lines, 1):
        if reason in sources:
            valid = sources[reason] == atom
        elif reason in rules:
            body, head = rules[reason]
            valid = head == atom and set(body) <= known
        else:
            valid = False
        if not valid:
            return f'bad line {number}'
        known.add(atom)
    return 'valid' if lines and lines[-1][0] == goal else 'wrong goal'

def model(true_atoms):
    return (set(sources.values()) <= true_atoms <= atoms
            and all(not set(body) <= true_atoms or head in true_atoms
                    for body,head in rules.values()))

def countermodel(query, true_atoms):
    return query in atoms and model(true_atoms) and query not in true_atoms

bad = [('P','photo'), ('N','memo'), ('E','ordinary')]
good = [('F','memo'), ('E','feature')]
print(proof('E',bad), proof('E',good))
print(proof('J',[('I','back'), ('J','copy')]))
for candidate in ['PFE', 'PFEIJ', 'NPFEIJ']:
    print(candidate, model(set(candidate)), countermodel('N',set(candidate)))
assert proof('I',good) == 'wrong goal'
assert proof('E',[('P','photo'), ('E','ordinary')]) == 'bad line 2'
assert not countermodel('E', set('PFEIJ'))
```
```output
bad line 2 valid
bad line 1
PFE False False
PFEIJ True True
NPFEIJ True False
```
The two True or False columns ask whether the proposed assignment is a model and whether it defeats entailment of $N$. A candidate lists exactly its true atoms. `PFE` omits required index tags. `PFEIJ` repairs that omission and leaves $N$ false. The all-true assignment is also a model and makes $N$ true. Together these witnesses establish that the northern connection is unknown.
:::

## What remains to be checked? {#trust}

An induction on line numbers justifies the proof checker. Each accepted source is given, and each accepted rule has premises justified by earlier lines. Any model of the given knowledge base must therefore make the last line true. Even if the engine that suggested the proof made an error, this argument applies to the certificate that passed. The countermodel checker needs no derivation order. It evaluates every source and rule under a single proposed assignment.

Both checks trust the supplied source statements, the transcription of rules and the scope of the propositions. A memo for a different print could pass if someone had already attached it to the wrong ID. Store the snapshot ID, print ID and source references with the certificate. After a correction, replay the proof against the revised inputs or derive a replacement.

## Exercises {#exercises}

:::: exercise Extend the short proof {#ex-6-1} ★
Append lines to `good` to certify $J$. What is the minimum number of lines in a valid certificate for $J$ with these sources?
::: solution
Append $I$ using the index rule and $J$ using the copy rule. Four lines suffice. The first $J$ needs an earlier $I$. The first of these index tags requires $E$, which needs the memo fact since no line can establish $N$.
```check
choices = [('', 'P'), ('', 'F'), ('NP','E'), ('F','E'), ('E','I'), ('I','J'), ('J','I')]
reachable = {frozenset()}
first = []
for length in range(1,5):
    reachable = {known | {head} for known in reachable for body,head in choices if set(body) <= known}
    first.append(any('J' in known for known in reachable))
same(first, [False, False, False, True])
holds(frozenset('FEIJ') in reachable)
```
:::
::::

:::: exercise Repair a proposed countermodel {#ex-6-2} ★★
A colleague offers `PF` as a countermodel to entailment of $E$. Can it be completed while keeping $E$ false?
::: solution
The feature rule requires $E$ whenever $F_s$ is true. The memo requires $F_s$. No choice of the remaining atoms can keep $E$ false in a model.
```check
holds(not any(f and (not f or e) and not e for f in [0,1] for e in [0,1]))
```
:::
::::

:::: exercise Withdraw the memo {#ex-6-3} ★★★
Retain only the photo source. Give a pair of models showing that eligibility is now unknown. Does the old proof still pass?
::: solution
Make exactly $P$ true in one model. Make exactly $N,P,E,I,J$ true in the other. Both satisfy the remaining source and all rules. They disagree on eligibility. The memo citation on the first line of the old proof no longer resolves.
```check
holds(all('P' in row and all(not set(body)<=set(row) or head in row for body,head in [('NP','E'),('F','E'),('E','I'),('I','J'),('J','I')]) for row in ['P','NPEIJ']) and {'E' in row for row in ['P','NPEIJ']}=={True,False})
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which defect is fatal to a proof line?
- [x] A cited premise appears only later.
- [ ] A shorter valid proof exists.
- [ ] A different rule could derive the same conclusion.
> A line may depend only on already justified claims.

? What is enough to disprove entailment of $N$?
- [ ] A failed proof attempt
- [ ] An assignment violating the memo
- [x] One model making $N$ false
> A model must satisfy the entire knowledge base and need only disagree with the proposed conclusion.

? What still needs an external check after proof replay?
- [ ] Whether each cited rule has the right head
- [x] Whether the memo was attached to the right print
- [ ] Whether the requested goal is on the last line
> The checker trusts the input ledger for this print.
```
