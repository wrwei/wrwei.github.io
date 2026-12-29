---
title: A new member and a card nobody has saved
part: 2
minutes: 50
needs: Item neighbours from Module 2 and set intersections
lead: The club publishes a greenhouse card this morning. A newcomer wants to sketch leaves. The new member has no save history, and the card has no audience. Build a route to the new card.
goals:
  - Distinguish a new user from a new item
  - Build a content score from saved or declared interests
  - Check whether candidate generation permits a cold item to surface
---

## Read the cards themselves {#tags}

A **cold start** occurs when the evidence a model needs is missing for a new member or card. The [neighbour calculation](module_02_EN.html#columns) has no history to average for a new member. A newly released greenhouse G has an empty audience, so its collaborative contribution is zero by our convention. A factor model fitted to the six old cards also lacks a learned vector for G.

The club describes each card with two visible features, available at release. Content-based recommendation can use such features without waiting for co-saves, as in [Google’s introduction to content-based filtering](https://developers.google.com/machine-learning/recommendation/content-based/basics). These tags describe what to draw. They leave out difficulty, colour and style.

| Card | Two tags |
| --- | --- |
| A · Archway | stone, arch |
| B · Bell tower | stone, clock |
| C · Canal | water, bridge |
| D · Ducks | water, bird |
| E · Eaves | roof, shade |
| F · Ferns | leaf, shade |
| G · Greenhouse | arch, leaf |

## Define three routes {#blend}

Let $T_i$ contain card i’s tags. For a returning member, let $P_u$ be the union of tags on previously saved cards. The Jaccard content score is $c_u(i)=\lvert P_u\cap T_i\rvert/\lvert P_u\cup T_i\rvert$. A member who saved A has two interests. For G one tag matches and the union has three, giving $1/3$. Blend content with mean neighbour similarity using $b_u(i)=(1-\alpha)s_u(i)+\alpha c_u(i)$, where $0\le\alpha\le1$. Both inputs lie between zero and one, but their distributions can differ. This is a transparent heuristic.

For a new member who chooses a topic, make that single tag the profile and use the content score alone. A newcomer who chooses leaf gets F and G at $1/2$ each. If they skip the optional question, use each card’s share of the nine members who saved it. Keep the same ID tie-break in all routes. The weight slider applies only to members with a history.

## Locate the change at the second slot {#experiment}

::: widget name=sketch-mix
With history A, move the weight from 50% through 60% to 70%. Then withhold G from the catalogue. Finally release it and compare a newcomer choosing leaf with one skipping the question.
:::

For history A, E scores $(1-\alpha)/2$ and G scores $\alpha/3$. Equality occurs at $\alpha=3/5$. E comes before G on the tie. Above this weight G takes the second slot, with B ahead or tied and first by ID. The experiment rounds to ten decimal places for tie comparisons and displays three. A card withheld at the candidate stage cannot win at any weight.

## Audit the shortlist {#candidates}

::: compute Compare the full catalogue with a neighbour-only shortlist
```python
from math import sqrt

tags = {'A': {'stone','arch'}, 'B': {'stone','clock'},
        'C': {'water','bridge'}, 'D': {'water','bird'},
        'E': {'roof','shade'}, 'F': {'leaf','shade'}, 'G': {'arch','leaf'}}
links = {'B': 2/sqrt(12), 'C': 1/sqrt(24), 'D': 0, 'E': 0.5, 'F': 0, 'G': 0}

def content(profile, i):
    return len(profile & tags[i])/len(profile | tags[i])

def two(pool, score):
    return ''.join(sorted(pool, key=lambda i: (-round(score(i),10), i))[:2])

def blend(alpha):
    return lambda i: (1-alpha)*links[i] + alpha*content(tags['A'], i)

shortlist = [i for i in links if links[i] > 0]
for weight in (0.5, 0.6, 0.7, 0.8):
    print(weight, two(links, blend(weight)), two(shortlist, blend(weight)))
print(two(tags, lambda i: content({'leaf'}, i)))
assert two(links, blend(0.6)) == 'BE'
assert two(links, blend(0.8)) == 'BG'
```
```output
0.5 BE BE
0.6 BE BE
0.7 BG BE
0.8 BG BE
FG
```
The full candidate set lets G replace E. The neighbour-only shortlist never contains G and drops D and F as well. For a large collection a practical compromise is to take the union of a neighbour shortlist and a tag shortlist, deduplicate and filter, then score. Audit whether newly released cards reach that union before tuning the mixing weight.
:::

## Exercises {#exercises}

:::: exercise One topic or two? {#ex-4-1} ★
Compare G’s content scores for a newcomer choosing arch and a returning member who saved only A.
::: solution
The intersection has size one in both cases. The newcomer has a union of size two, for $1/2$. The extra stone tag makes the returning member’s union size three, for $1/3$.
```check
same([Rational(len(p&{'arch','leaf'}),len(p|{'arch','leaf'})) for p in [{'arch'},{'arch','stone'}]],[Rational(1,2),Rational(1,3)])
```
:::
::::

:::: exercise Add a card to the history {#ex-4-2} ★★
For history AC, what is the content score for D? Does B beat D on content alone?
::: solution
The member has four tags. D shares water and introduces bird, so its score is $1/5$. B shares stone and introduces clock, giving the same score. B would come first under the ID rule.
```check
same([Rational(len(s&set('sawb')),len(s|set('sawb'))) for s in [set('wd'),set('sc')]],[Rational(1,5)]*2)
```
:::
::::

:::: exercise Which explanation survives? {#ex-4-3} ★★★
With history A and $\alpha=0.8$, compute G’s score. Can the club say “members who saved A also saved G”?
::: solution
The collaborative term is zero. The score is $0.8/3=4/15$. The arch tag explains the match. No recorded member has yet saved G.
```check
same(Rational(8,10)/3,Rational(4,15))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which route handles a newcomer who skips the topic question?
- [ ] A mean over an empty history
- [x] Popularity
- [ ] A trained personal vector for that new ID
> The club still knows which cards other members saved.

? What must happen before G can be recommended?
- [x] G must reach the candidate set.
- [ ] Every member must save G.
- [ ] G must acquire a new ID every week.
> Scoring only reorders cards it receives.

? What information can a tag-only route miss?
- [ ] The selected tag itself
- [ ] The number of tags attached to the card
- [x] A recurring interest absent from the tag vocabulary
> The profile represents only the distinctions available in the tags.
```
