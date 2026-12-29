---
title: Could the club have known that on Friday?
part: 3
minutes: 55
needs: Histories, candidates and ranked lists from Modules 1–4
lead: A later save looks like a perfect test case until someone checks the release date. Rebuild the catalogue at the decision time and decide which misses the ranker could have fixed.
goals:
  - Split every member’s history at a common time
  - Compute per-member and pooled recall with explicit denominators
  - Separate candidate loss from ranking loss
---

## Freeze the whole system at one time {#clock}

Use a **separate rehearsal** with four members m, n, o and p. Days are numbered and day 10 starts at the Friday decision. Release A, B and C on day 0, D on day 8 and E on day 12. Only A through D can be suggested on day 10. Freeze the histories, popularity counts, similarities, tag revisions and fitted vectors using information available at that decision. Collect later saves in the seven-day interval $[10,17)$.

Holding out each member’s last save independently can let another member’s **future** behaviour enter training. A global clock prevents that particular leakage when all features respect it. See the [study of timeline leakage in recommendation](https://arxiv.org/abs/2010.11060). For model selection, first rehearse with an earlier cutoff and an outcome window ending by the final cutoff. Lock choices before opening the final window.

## Which later saves count? {#targets}

Define $R_u$ as the **distinct** cards saved in the window that belonged to the eligible catalogue $C_u(10)$ at request time. Remove repeated saves of old favourites and cards released too late. Keep separate counts for those exclusions. Do not intersect the target with the model’s shortlist. That would erase the very failures we need to detect.

| Member | Earlier saves | Later saves in window | Target | Shortlist | Shown |
| --- | --- | --- | --- | --- | --- |
| m | A | D, B, E | B, D | B, C | B, C |
| n | B | D | D | A, C, D | D, A |
| o | C | A | A | A, B, D | A, B |
| p | A | A | – | B, C, D | C, D |

Let $L_u$ be the first two suggestions and $h_u=\lvert L_u\cap R_u\rvert$. A member with a nonempty target gets Recall@2 of $h_u/\lvert R_u\rvert$. **Macro recall** averages these fractions, weighting members equally. **Pooled recall** divides total hits by total target cards across members. A member with more targets receives more weight in the latter. With a zero denominator, recall is undefined. Report how many members were omitted and still audit their lists.

## How much could reranking recover? {#ceiling}

Even a perfect ordering of a shortlist $S_u$ can hit at most $\min(2,\lvert S_u\cap R_u\rvert)$ targets in two slots. Compare this ceiling with actual hits and with $\min(2,\lvert R_u\rvert)$, the ceiling if every eligible card could compete.

::: compute Rebuild targets and check each stage
```python
from fractions import Fraction

release = dict(A=0, B=0, C=0, D=8, E=12)
events = [(1,'m','A'), (2,'n','B'), (5,'o','C'), (8,'p','A'),
          (10,'m','D'), (11,'m','B'), (12,'m','E'), (13,'o','A'),
          (14,'n','D'), (16,'p','A'), (17,'p','B')]
lists = {'m': ('BC','BC'), 'n': ('ACD','DA'),
         'o': ('ABD','AB'), 'p': ('BCD','CD')}
available = {i for i in release if release[i] <= 10}
rates = []
hits = total = late = repeated = 0
for u,(pool,shown) in lists.items():
    past = {i for day,x,i in events if x == u and day < 10}
    later = {i for day,x,i in events if x == u and 10 <= day < 17}
    eligible = available - past
    late += len(later - available)
    repeated += len(later & past)
    target = later & eligible
    assert len(set(shown)) == len(shown) == 2
    assert set(shown) <= set(pool) <= eligible
    h = len(set(shown) & target)
    ceiling = min(2, len(set(pool) & target))
    print(u, sorted(target), h, ceiling)
    if target:
        rates.append(Fraction(h, len(target)))
        hits += h
        total += len(target)

print('macro, pooled', sum(rates)/len(rates), Fraction(hits,total))
print('omitted, late, old', len(lists)-len(rates), late, repeated)
assert rates == [Fraction(1,2), 1, 1]
```
```output
m ['B', 'D'] 1 1
n ['D'] 1 1
o ['A'] 1 1
p [] 0 0
macro, pooled 5/6 3/4
omitted, late, old 1 1 1
```
Member m loses D before ranking. The other two scored members both hit their only target. The macro result is $(1/2+1+1)/3=5/6$ and the pooled result is $3/4$. All three members have at least one hit, so an any-hit measure alone hides the missing D. Member p’s new B save falls exactly at the excluded right endpoint.
:::

## Keep the comparison honest {#scope}

Rank against the same eligible catalogue for every model, including the same release and history rules. A shortcut that compares the target only with a sample of other cards changes the task. [Rendle’s analysis of sampled metrics](https://arxiv.org/abs/1912.02263) shows that comparisons between models can even reverse. A historical replay also reflects what the previous system exposed. Matching a logged save cannot tell us whether showing a different card would have changed the outcome.

## Exercises {#exercises}

:::: exercise Change the denominator {#ex-5-1} ★
What value results if p is incorrectly treated as having zero recall in the macro average?
::: solution
The numerator stays $5/2$ and the denominator becomes four, yielding $5/8$. This silently changes the definition and penalises the list without a measurable target for p.
```check
same((Rational(1,2)+1+1)/4,Rational(5,8))
```
:::
::::

:::: exercise Separate two failures {#ex-5-2} ★★
Add D to m’s shortlist and keep the displayed order unchanged. How do the ceiling and the achieved recall for m change?
::: solution
The hit ceiling rises from one to two. The achieved recall stays at $1/2$. The missing D is now a ranking failure that moving D ahead of C can fix.
```check
same([min(2,len(set('BD')&set(row))) for row in ('BC','BCD','BC')],[1,2,1])
```
:::
::::

:::: exercise One slot too few {#ex-5-3} ★★★
Suppose o also saves B and D in the window. With the full eligible catalogue, what are the best possible macro and pooled recalls for the same three scored members?
::: solution
For m, n and o the maxima are two, one and two hits. Macro recall is $(1+1+2/3)/3=8/9$, while pooled recall is $5/6$. Even a perfect ranking cannot fit three targets into two slots.
```check
same((sum(Rational(min(2,k),k) for k in (2,1,3))/3,Rational(sum(min(2,k) for k in (2,1,3)),6)),(Rational(8,9),Rational(5,6)))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why exclude E from m’s target?
- [ ] E received no saves.
- [ ] The model gave E a low score.
- [x] E was unreleased at the request time.
> Availability follows the release log.

? Which change leaks future information?
- [ ] Using a day 8 release in the day 10 catalogue
- [x] Including day 14 saves in the day 10 popularity counts
- [ ] Filtering old saves recorded before day 10
> A shared model can leak another member’s future actions.

? Which denominator gives members equal influence?
- [x] Average each member’s recall over members with nonempty targets.
- [ ] Divide all hits by the total target count.
- [ ] Count only members with a hit.
> A member with two targets and one with one target each contribute a single fraction.
```
