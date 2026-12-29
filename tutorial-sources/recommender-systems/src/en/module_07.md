---
title: Project — choose the Friday sketch feed
part: 3
minutes: 85
needs: Item neighbours, cold starts, temporal evaluation and exposure from Modules 2–6
lead: Two recommenders recover eight future saves each. One reaches every card in the collection, while the other does better for returning members. Decide which version deserves a trial and explain what the replay cannot establish.
goals:
  - Produce eligible lists for every member from a frozen snapshot
  - Audit recall by member group and measure catalogue exposure
  - Choose a trial under a declared rule and propose a falsifiable follow-up
---

## Agree on the comparison first {#project}

At Friday opening the club has the six original cards and the [new greenhouse G](module_04_EN.html#tags). All seven are available to everyone. Members 1–9 have the [original histories](module_01_EN.html#matrix). Three newcomers have no saves. Member 10 chose leaf, member 11 skipped the question and member 12 chose arch. The choices were recorded before recommendations. No card expires during the week. Each member receives exactly two distinct eligible cards at opening.

Freeze three policies. Each scores **every** eligible card. Break ties by ID after rounding scores to ten decimal places. The blend weight is a fixed proposal chosen before this replay. The [factor model](module_03_EN.html#train) covers only the six old cards. A separate proposal would need to say how it handles new members and G before we could test it on equal terms.

| Policy | Returning member | New member |
| --- | --- | --- |
| Popular | Share of the nine members who saved the card | Same score |
| Neighbours | Mean item cosine | Popularity |
| Blend | 20% neighbours and 80% content | Content if a topic was chosen, otherwise popularity |

Use [macro Recall@2](module_05_EN.html#targets) as the primary measure. To qualify for a trial, a challenger must improve on Popular overall and match or beat it separately for returning members and newcomers. Among qualifying challengers take the highest overall macro recall. Keep Popular if none qualifies or there is a tie for first. This rule screens proposals for a trial. It cannot establish a reliable improvement from a handful of examples.

## Open the outcome envelope {#window}

First write down the three lists for members 1, 4 and 10 using only the brief above. Now examine the synthetic seven-day holdout. Each entry lists all distinct new saves in that window, from any route through the club’s site. These outcomes came from a previous interface whose display probabilities are unavailable. The two positions in a list are printed without a separator.

| Member | Earlier saves | Chosen topic | New saves |
| --- | --- | --- | --- |
| 1 | A | – | G |
| 2 | ABE | – | F |
| 3 | AB | – | C |
| 4 | AC | – | BF |
| 5 | BC | – | F |
| 6 | CD | – | F |
| 7 | CDF | – | B |
| 8 | CF | – | D |
| 9 | CF | – | G |
| 10 | – | leaf | FG |
| 11 | – | – | A |
| 12 | – | arch | – |

Report pooled recall as well as the primary measure. Count how many distinct cards appear across all twelve lists, and how many lists include G. For **catalogue coverage** divide the distinct count by seven. Member 12 contributes to coverage even though their recall is undefined. Check list lengths, duplicates and history exclusions before looking at the totals.

## Build all lists before reading outcomes {#audit}

::: compute Audit three frozen policies on identical requests
```python
from fractions import Fraction
from math import sqrt

saves = ['A', 'ABE', 'AB', 'AC', 'BC', 'CD', 'CDF', 'CF', 'CF']
tags = {'A': {'stone','arch'}, 'B': {'stone','clock'},
        'C': {'water','bridge'}, 'D': {'water','bird'},
        'E': {'roof','shade'}, 'F': {'leaf','shade'}, 'G': {'arch','leaf'}}
audience = {i: {u for u,row in enumerate(saves) if i in row} for i in tags}
profiles = [(row,set()) for row in saves] + [('',{'leaf'}), ('',set()), ('',{'arch'})]

def sim(i, j):
    den = len(audience[i])*len(audience[j])
    return len(audience[i] & audience[j])/sqrt(den) if den else 0

def recommend(profile, method):
    history, topic = profile
    interests = topic.union(*(tags[i] for i in history))
    def score(i):
        pop = len(audience[i])/len(saves)
        if method == 'popular' or not interests:
            return pop
        content = len(interests & tags[i])/len(interests | tags[i])
        if not history:
            return content if method == 'blend' else pop
        collab = sum(sim(i,j) for j in history)/len(history)
        return collab if method == 'neighbours' else 0.2*collab + 0.8*content
    candidates = set(tags) - set(history)
    return ''.join(sorted(candidates, key=lambda i: (-round(score(i),10), i))[:2])

methods = ['popular', 'neighbours', 'blend']
lists = {m: [recommend(p,m) for p in profiles] for m in methods}
assert not audience['G']
assert lists['blend'][0] == 'BG' and lists['blend'][9] == 'FG'

future = ['G','F','C','BF','F','F','B','D','G','FG','A','']

def audit(rows):
    assert len(rows) == len(future) == len(profiles)
    hits = total = 0
    rates = {'returning': [], 'new': []}
    for (history,topic), row, target in zip(profiles, rows, future):
        available = set(tags) - set(history)
        assert len(set(row)) == len(row) == 2 and set(row) <= available
        assert set(target) <= available and len(target) == len(set(target))
        if target:
            h = len(set(row) & set(target))
            hits += h
            total += len(target)
            rates['returning' if history else 'new'].append(Fraction(h, len(target)))
    old, new = rates.values()
    def mean(values):
        return sum(values)/len(values) if values else None
    return (mean(old+new), Fraction(hits,total) if total else None, mean(old), mean(new),
            len(set(''.join(rows))), sum('G' in row for row in rows))

for method, rows in lists.items():
    print(method, *rows)
    print(*audit(rows))
assert audit(lists['neighbours'])[:2] == (Fraction(7,11), Fraction(8,13))
assert audit(lists['blend'])[:2] == (Fraction(13,22), Fraction(8,13))
```
```output
popular CB CF CF BF AF AB AB AB AB CA CA CA
6/11 7/13 5/9 1/2 4 0
neighbours BE CD EC BF AF FB BA DB DB CA CA CA
7/11 8/13 2/3 1/2 6 0
blend BG FG GE BD AD FB EG DE DE FG CA AG
13/22 8/13 1/2 1 7 6
```
For each method, the first line lists the suggestions in member order. The second gives macro recall, pooled recall, returning-member recall, newcomer recall, distinct cards and lists containing G. Only eleven members have a target. Their thirteen new saves give the pooled denominator. Within the newcomer group only two members have a defined recall.
:::

## Write the trial recommendation {#decision}

**Test Neighbours against Popular.** Its overall macro recall is $7/11$ against $6/11$. It improves the returning-member result from $5/9$ to $2/3$ and ties the newcomer result at $1/2$. Its catalogue coverage is $6/7$. It never displays G. The club should know about that blind spot before approving a trial.

Blend ties Neighbours on pooled recall at $8/13$. It shows all seven cards and includes G in six lists. But its returning-member macro recall falls to $1/2$, below the baseline. Trace the seven members whose hit counts change from Neighbours to Blend. Members 1 and 2 gain G and F respectively, while members 3, 5 and 7 lose C, F and B respectively. Across those five single-target members the net change is one fewer hit and a loss of one in the sum of recalls. Member 4 loses F and member 10 gains F and G. Both have two targets, so their net gain of one hit adds only half a point to that sum. The hit counts balance, but the macro average falls by $0.5/11=1/22$.

For a prospective check, randomly assign participating members to one of the two complete feeds, keeping their assignment fixed. Predefine the outcome as at least one newly saved suggested card within seven days, counted per assigned member even if they never save. Log assignment probabilities, available cards, displayed order, delivery failures and outcomes. Report results by prior history, with uncertainty, and monitor exposure to newly released cards. This new outcome directly measures suggestion uptake. The old replay and the [one-position trial](module_06_EN.html#decision) cannot estimate the difference between the two full feeds.

## Exercises {#exercises}

:::: exercise Explain one row {#ex-7-1} ★
For member 4, compare Popular and Blend against the target. Which change causes the loss?
::: solution
Popular shows BF and hits both. Blend shows BD. Both keep B, but D displaces F and recall falls from one to $1/2$. F was eligible, so the loss occurred in scoring.
```check
same([Rational(len(set(s)&set('BF')),2) for s in ('BF','BD')],[1,Rational(1,2)])
```
:::
::::

:::: exercise Audit the new release {#ex-7-2} ★★
Among Blend lists containing G, what fraction of those members later saved G? What fraction of all G savers did these lists reach?
::: solution
Blend shows G to members 1, 2, 3, 7, 10 and 12. The recorded G savers are 1, 9 and 10. Two intersect, giving $2/6$ and $2/3$. These overlaps describe a replay. Member 9 found G through the earlier interface despite missing it in the proposed list.
```check
same([Rational(len({1,2,3,7,10,12}&{1,9,10}),d) for d in (6,3)],[Rational(1,3),Rational(2,3)])
```
:::
::::

:::: exercise Propose a fourth policy {#ex-7-3} ★★★
After seeing the results, someone proposes Neighbours for returning members and Blend for newcomers. Compute its apparent macro and pooled recall. Can it replace the declared winner on this evidence?
::: solution
Keep the nine returning rows and give member 10 both F and G. Member 11’s hit is unchanged. The macro sum rises by one, to eight, and the total hits rise by two, to ten. This gives $8/11$ and $10/13$. The proposal was selected using these outcomes. Freeze it for a fresh comparison on a later window and retain the original decision for this replay.
```check
same((Rational(7+1,11),Rational(8+2,13)),(Rational(8,11),Rational(10,13)))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which policy meets the declared challenger rule?
- [ ] Blend
- [x] Neighbours
- [ ] Both challengers
> Blend falls below Popular for returning members.

? Why include member 12 in the exposure audit?
- [x] A list would still be displayed to that member.
- [ ] They supplied two target saves.
- [ ] Their recall must be zero.
> Exposure depends on what is shown even if nothing is saved.

? What would invalidate this replay?
- [ ] Checking every list for duplicates
- [ ] Recording the coverage of G
- [x] Updating card audiences with the held-out saves before scoring
> Future outcomes would enter the decision inputs.
```
