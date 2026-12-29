---
title: Who gets the two sketch cards?
part: 1
minutes: 40
needs: Sets, fractions and Python dictionaries
lead: A neighbourhood sketch club offers two drawing ideas each Friday. The log shows three saves of the archway for one member and no save of the ducks. What should the club infer from that blank?
goals:
  - Define the user, item and time of a recommendation
  - Build a sparse interaction matrix without inventing dislikes
  - Implement a popularity baseline with eligibility checks
---

## Start with the Friday decision {#brief}

The fictional Willow Bank Sketch Club posts free cards, each describing one drawing prompt. A member can browse the whole collection, save cards to a personal sketchbook and return to favourites. On Friday the home page has room for two suggestions. There is no typed query. The club wants each member to discover **different, previously unsaved** prompts they might save in the following week. Saving a card and completing a drawing are different outcomes. We have records only for the former.

Use one ID per member and one per card. The first catalogue has A (archway), B (bell tower), C (canal), D (ducks), E (eaves) and F (ferns). For a request at time $t$, let $I_t$ be the cards already released and available, and let $H_u(t)$ contain all distinct cards saved by member $u$ **before** $t$. Eligible cards are $C_u(t)=I_t\setminus H_u(t)$. Filter before taking the first two or a previous favourite might waste a slot. If fewer than two survive, leave the unused space empty.

## What was actually observed? {#matrix}

Here are nine members’ histories in the first snapshot. A 1 records **at least one save**. A dash means no save was recorded. A member may never have seen the card, may have disliked it or may have sketched it without saving. The log alone cannot distinguish these cases.

| Member | A | B | C | D | E | F |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | – | – | – | – | – |
| 2 | 1 | 1 | – | – | 1 | – |
| 3 | 1 | 1 | – | – | – | – |
| 4 | 1 | – | 1 | – | – | – |
| 5 | – | 1 | 1 | – | – | – |
| 6 | – | – | 1 | 1 | – | – |
| 7 | – | – | 1 | 1 | – | 1 |
| 8 | – | – | 1 | – | – | 1 |
| 9 | – | – | 1 | – | – | 1 |

An explicit rating would ask for an opinion. A save is **implicit feedback**, an action used as a clue to preference. For counting we encode each dash as zero in a binary interaction matrix $R$. The zero describes the recorded action. A model deciding how strongly to trust that zero must make an additional assumption. [Hu, Koren and Volinsky](https://yifanhu.net/PUB/cf.pdf) explain why the evidence in implicit feedback varies in strength.

## Count people once per card {#baseline}

A popularity baseline ranks by distinct savers $n_i=\sum_u R_{ui}$, breaking ties by card ID in alphabetical order. Store just the saved IDs in each row instead of materialising every cell. This sparse representation needs one membership entry per observed pair. Keep the full card list separately so a new card with no saves can still appear.

::: compute Separate events, saved pairs and candidates
```python
from collections import Counter

cards = 'ABCDEF'
events = ['AAA', 'ABE', 'AB', 'AC', 'BC', 'CD', 'CDF', 'CF', 'CF']
histories = [set(row) for row in events]
counts = Counter(i for row in histories for i in row)

def popular(history, k=2):
    eligible = set(cards) - history
    return ''.join(sorted(eligible, key=lambda i: (-counts[i], i))[:k])

print(sum(map(len, events)), sum(counts.values()))
print([(i, counts[i]) for i in cards])
print([popular(row) for row in histories[:3]])
assert popular(set()) == 'CA'
assert popular(set('ABCDE')) == 'F'
assert popular(set(cards)) == ''
```
```output
21 19
[('A', 4), ('B', 3), ('C', 6), ('D', 2), ('E', 1), ('F', 3)]
['CB', 'CF', 'CF']
```
There are 21 save events and 19 distinct pairs out of 54 possible cells. Repeated A events change no other member’s ranking. Member 1 gets C then B. A would have been second on the unfiltered list. Member 2 already has B as well, so F moves into the second slot.
:::

## Whose tastes are represented? {#limits}

This baseline uses the same score for everyone. Members who saved very different cards can still receive identical lists. If the old home page always put C first, C also had more chances to be saved. Retain the baseline for comparison and start recording which cards were displayed and where. In [Module 2](module_02_EN.html#columns) the same matrix will give different scores for different histories.

## Exercises {#exercises}

:::: exercise Count the blanks {#ex-1-1} ★
How many cells have no recorded save? Can we call this the number of disliked cards?
::: solution
There are $9\times6-19=35$ blanks. They count member–card pairs, and no exposure or opinion is guaranteed for any one of them.
```check
same(9*6-sum(map(len,['A','ABE','AB','AC','BC','CD','CDF','CF','CF'])),35)
```
:::
::::

:::: exercise Catch the tie {#ex-1-2} ★★
Which two cards go to member 4? Explain the tie.
::: solution
Exclude A and C. B and F each have three savers, ahead of D with two and E with one. B wins the alphabetical tie.
```check
holds(sorted('BDEF',key=lambda i:(-dict(B=3,D=2,E=1,F=3)[i],i))[:2]==['B','F'])
```
:::
::::

:::: exercise Move the filter {#ex-1-3} ★★★
For member 4, what happens if the system takes the two most popular cards and only then removes old saves?
::: solution
C and A occupy both positions, then both vanish. Filtering first recovers two slots. Taking a longer shortlist helps only if enough eligible cards actually reach it.
```check
same((len(set('CA')-set('AC')),len([i for i in 'CABFDE' if i not in 'AC'][:2])),(0,2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does a dash guarantee here?
- [ ] The card was seen.
- [x] No save was recorded for this pair.
- [ ] The prompt was disliked.
> The log covers saves only.

? Which change increases the popularity of A by one?
- [x] Member 5 saves A for the first time.
- [ ] Member 1 saves A again.
- [ ] A appears at the top of the page.
> Only a new member–card pair increases this count.

? Who gets the unfiltered ranking at this snapshot?
- [ ] Member 1
- [ ] Member 4
- [x] A new member with no saves
> An empty history excludes no candidates.
```
