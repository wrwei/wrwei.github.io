---
title: Sets, families and constructions
part: 1
minutes: 55
needs: Basic logic and direct proof
lead: Three teams submit lists of rooms they can use. Which rooms can host at least one team? Which could host them all? An empty list of teams makes the distinction especially sharp.
goals:
  - Distinguish membership from inclusion and prove a set equality
  - Build sets using separation, pairing, union and power set
  - Use quantifiers to analyse an indexed family, including an empty one
---

## What determines a set? {#membership}

Let $U=\{1,2,3,4\}$ be the available rooms. The lists $1,2,2$ and $2,1$ both describe the set $\{1,2\}$. A set records membership. Order and repetition disappear. **Extensionality** says that sets having exactly the same elements are equal.

Write $A\subseteq B$ if every $x\in A$ also belongs to $B$. Proving $A=B$ by two inclusions is a direct use of extensionality. Membership $A\in B$ says that $A$ itself is one of the objects in $B$. For $B=\{\varnothing,\{1\}\}$, we have $\{1\}\in B$ but $\{1\}\nsubseteq B$, since $1\notin B$. The empty set is a subset of every set because there is no element that could violate inclusion.

## Which collections exist? {#construction}

We work in classical set theory. We assume the natural numbers $\mathbb N=\{0,1,2,\ldots\}$ and the usual set axioms. Here are four particular permissions we will use. They are assumptions about existence, and each has a different input.

- **Pairing** gives $\{a,b\}$ for sets $a,b$. Taking $a=b$ produces a singleton.
- **Union** gives $\bigcup F$, whose members belong to at least one member of $F$.
- **Power set** gives $\mathcal P(A)$, the set of all subsets of $A$.
- **Separation** selects $\{x\in A:P(x)\}$ from a set $A$ using a formula $P$, possibly with parameters.

Why start separation with $A$? If every condition defined a set without any restriction, let $R$ consist of all sets $x$ with $x\notin x$. Substituting $R$ would give $R\in R$ exactly when $R\notin R$. Instead define $R_A=\{x\in A:x\notin x\}$. If $R_A\in A$ we get the same contradiction. Our conclusion is $R_A\notin A$. This proves that no set contains every set.

::: example Encode an ordered pair
The code $(a,b)=\{\{a\},\{a,b\}\}$ uses only pairing. The intersection of its members is $\{a\}$ and their union is $\{a,b\}$. Thus we recover $a$ first. If the union is a singleton then $b=a$, otherwise $b$ is the only remaining element. This proves that two codes agree precisely when both respective coordinates agree.

If $a\in A$ and $b\in B$, each member of the code is a subset of $A\cup B$. So $(a,b)\in\mathcal P(\mathcal P(A\cup B))$. Separation on this set, keeping just such codes, constructs the Cartesian product $A\times B$.
```check
def code_pair(i,j):
    return frozenset([frozenset([i]),frozenset([i,j])])
same(len({code_pair(i,j) for i in range(3) for j in range(3)}),9)
same(len(code_pair(1,1)),1)
```
:::

## A family is indexed {#families}

Let $A_i\subseteq U$ be the rooms acceptable to team $i$, for $i\in I$. Two teams may submit identical lists. Keep their indices distinct. For $x\in U$ the rules are

$$
\begin{aligned}
x\in\bigcup_{i\in I}A_i &\iff \exists i\in I,\ x\in A_i,\\
x\in\bigcap_{i\in I}A_i &\iff \forall i\in I,\ x\in A_i.
\end{aligned}
$$

For the lists $\{1,2\},\{2,3\},\{2,4\}$ the union is $U$ and the intersection is $\{2\}$. With no teams, no room has a witness for the existential condition. Every room passes the universal test because no team rejects it. Thus the empty union is $\varnothing$ and the empty intersection **relative to $U$** is $U$.

::: theorem Complement of an indexed union
For every family of subsets of $U$, including the empty family,

$$
U\setminus\bigcup_{i\in I}A_i
=\bigcap_{i\in I}(U\setminus A_i).
$$
:::

::: proof
An element $x\in U$ belongs to the left side exactly when there is no $i\in I$ with $x\in A_i$. This means for every $i\in I$ we have $x\notin A_i$, the condition on the right. Both sides lie in $U$, so extensionality finishes the proof.
:::

::: compute Change the team list
Predict what the two tests return on an empty input before running them. Why does the last case differ from the empty family?
```python
rooms = range(1, 5)
for lists in [[{1, 2}, {2, 3}, {2, 4}], [], [set()]]:
    some = [x for x in rooms if any(x in s for s in lists)]
    every = [x for x in rooms if all(x in s for s in lists)]
    print(some, every)
```
```output
[1, 2, 3, 4] [2]
[] [1, 2, 3, 4]
[] []
```
One team reporting no usable room blocks every room. An empty family has no such team.
:::

## Exercises {#exercises}

:::: exercise Subset or member? {#ex-1-1} ★
For $A=\{\varnothing,\{\varnothing\}\}$ list $\mathcal P(A)$ and decide whether $A\in A$ and $A\in\mathcal P(A)$.
::: solution
The four subsets are $\varnothing$, $\{\varnothing\}$, $\{\{\varnothing\}\}$ and $A$. Neither member of $A$ has two elements, so $A\notin A$. Since $A\subseteq A$, we do have $A\in\mathcal P(A)$.
```check
empty=frozenset()
unit=frozenset([empty])
base=frozenset([empty,unit])
same(len({empty,unit,frozenset([unit]),base}),4)
same(int(base in base),0)
```
:::
::::

:::: exercise Ordered pairs in a two-element set {#ex-1-2} ★★
For distinct $a,b$, write out $(a,a)$, $(a,b)$ and $(b,a)$ as sets. Distinguish them by their unions and intersections.
::: solution nocheck
The codes are $\{\{a\}\}$, $\{\{a\},\{a,b\}\}$ and $\{\{b\},\{a,b\}\}$. The first has union $\{a\}$, while the others have union $\{a,b\}$. The latter two have different intersections $\{a\}$ and $\{b\}$.
:::
::::

:::: exercise A common element in every team list {#ex-1-3} ★★★
Prove $B\cup\bigcap_i A_i=\bigcap_i(B\cup A_i)$ for subsets of $U$. Include the empty family.
::: solution nocheck
For $x\in B$ both sides contain $x$. For $x\in U\setminus B$, both sides require $x\in A_i$ for all $i$. The cases exhaust $U$. When there are no indices both sides equal $U$ by the same test.
:::
::::

## Check yourself {#quiz}

```quiz

? Which set has one element?
- [ ] $\varnothing$
- [x] $\{\varnothing\}$
- [ ] $\{\varnothing,\{\varnothing\}\}$
> Braces enclosing the empty set produce a singleton.

? What set contains every ordered pair from $A\times B$ under our encoding?
- [x] $\mathcal P(\mathcal P(A\cup B))$
- [ ] $A\cap B$ for all $A,B$
- [ ] $A\cup B$ for all $A,B$
> Each pair is a set of subsets of the union.

? Which is the intersection of an empty family relative to $U$?
- [ ] $\varnothing$ for every $U$
- [ ] $\{U\}$
- [x] $U$
> Every point in the specified universe meets all zero requirements.
```
