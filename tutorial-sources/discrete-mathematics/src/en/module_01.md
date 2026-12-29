---
title: What are we counting?
part: 1
minutes: 45
needs: Factorials, fractions and finite sets
lead: Count an ordered team, an unordered team and a team with a captain. Prove a binomial identity by counting teams with a captain in two ways.
goals:
  - Decide when to add and when to multiply
  - Explain a factorial denominator by counting repeated descriptions
  - Prove an identity without expanding the factorials
---

## A badge for each role {#roles}

A society has five members. It needs a chair, a secretary and a treasurer, all different people. There are five choices for the chair, four remaining choices for secretary and three for treasurer. Every complete sequence of choices assigns the badges in exactly one way. Hence there are $5\cdot4\cdot3=60$ assignments.

::: keyidea
**Multiply** when making successive choices with a known number of options at each stage, the same for every partial choice at that stage. **Add** the sizes of disjoint cases. If some candidates decline certain roles, split into cases before multiplying.
:::

Now replace the badges with three identical tickets to a conference. For the group $\{A,B,C\}$ the lists $ABC,ACB,BAC,BCA,CAB,CBA$ describe the same outcome. Every three-member group appears six times. Dividing 60 by 6 gives 10 groups.

## Subsets and strings {#bijection}

::: definition Binomial coefficient
For $0\le k\le n$, the number of $k$-element subsets of an $n$-element set is

$$
\binom nk=\frac{n(n-1)\cdots(n-k+1)}{k!}
=\frac{n!}{k!(n-k)!}.
$$

We take $0!=1$. There is one empty subset and one way to order its elements.
:::

Number the people from 1 through $n$. Write a 1 for a person selected and a 0 for a person left out. For instance $\{1,3,4\}$ becomes 10110 when $n=5$. The locations of the ones recover the original subset. This reversible pairing is a **bijection**, so the number of strings of length $n$ with $k$ ones is also $\binom nk$.

The binary strings of length $n$ together number $2^n$. Splitting them by the number of ones proves $\sum_{k=0}^n\binom nk=2^n$. The cases are disjoint because a string has only one number of ones.

## Count a marked subset twice {#captain}

For $1\le k\le n$ choose a team of $k$ people and mark one as captain. You can choose the team first and mark one of its members. Alternatively, choose the captain first and fill the remaining places from everyone else.

$$
k\binom nk=n\binom{n-1}{k-1}.
$$

Both sides count the same pairs $(S,c)$ with $c\in S$. Naming the pair is the decisive step in a **double-counting** proof.

::: compute How many descriptions per outcome?
Keep the first member as captain and forget the order of the other two. Predict the number of teams with a captain and the number of descriptions for each.
```python
from collections import Counter
from itertools import permutations

orders = list(permutations("ABCDE", 3))
teams = {frozenset(order) for order in orders}
marked = Counter((frozenset(order), order[0]) for order in orders)
print(len(orders), len(teams), len(marked))
print(sorted(set(marked.values())))
```
```output
60 10 30
[2]
```
The three counts 60, 10 and 30 answer three different questions. Each marked team occurs twice because its two ordinary members can exchange places.
:::

## Exercises {#exercises}

:::: exercise A code with repeated digits {#ex-1-1} ★
How many strings of four decimal digits start with 0 and end in an odd digit?
::: solution
The first choice is fixed. Each middle digit has ten choices and the last has five. There are $1\cdot10^2\cdot5=500$.
```check
same(1*10**2*5,500)
```
:::
::::

:::: exercise Complementary committees {#ex-1-2} ★★
Give a bijection proving $\binom nk=\binom n{n-k}$.
::: solution nocheck
Map each committee to the set of people it leaves out. Taking the complement twice recovers the original set, so the map is reversible.
:::
::::

:::: exercise One distinguished member {#ex-1-3} ★★★
Prove Pascal's rule $\binom nk=\binom{n-1}k+\binom{n-1}{k-1}$ for $0<k<n$.
::: solution nocheck
Split teams by whether person 1 is absent or present. In the first case choose all $k$ members from the other $n-1$. In the second choose $k-1$ companions. The cases do not overlap and cover all teams.
:::
::::

## Check yourself {#quiz}

```quiz
? What does $\binom 52$ count?
- [ ] A president and a deputy
- [x] Unordered pairs from five people
- [ ] Two independent rolls of a five-sided die
> The two selected people have equal status.

? When does dividing by 6 remove overcounting?
- [x] Each outcome occurs exactly six times
- [ ] At least one outcome occurs six times
- [ ] There are six possible outcomes
> A common multiplicity lets division recover the number of outcomes.

? In the captain argument why is the second choice from $n-1$ people?
- [ ] One person cannot join any team
- [ ] Order matters among the remaining people
- [x] The captain is already on the team
> A team is a set so the captain cannot be included twice.
```
