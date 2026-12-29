---
title: Objects, arrows and commuting diagrams
part: 1
minutes: 55
needs: Sets, functions and elementary proofs
lead: A museum can look up the room for a specimen directly or go through its display case. When should both routes agree? Use the question to distinguish paths, functions and equations between them.
goals:
  - Check the type of every composition
  - Verify the category axioms in three different settings
  - Distinguish two parallel paths from a required equality
---

## A route through a catalogue {#museum}

A museum assigns each specimen to one display case and each case to one room. Write $S,C,R$ for the sets of specimens, cases and rooms. The assignments are functions

$$
S\xrightarrow{c} C\xrightarrow{r} R.
$$

The function $r\circ c:S\to R$ first looks up the case and then the room. Read the symbols from right to left when applying the composite. A second record assigns each specimen a room directly by $d:S\to R$. The requirement that these lookups agree is

$$
d=r\circ c.
$$

This is an equation between **parallel arrows**, meaning that they have the same source and the same target. A diagram **commutes** when the paths claimed to agree have equal composites. Here one misplaced entry refutes the equation. Having compatible types makes the claim meaningful, but it does not establish the claim.

::: compute Find all disagreements
Represent each total function by a dictionary. Check that its keys cover exactly the declared domain and that every value belongs to the declared target. Why do we check both dictionaries out of $S$ against an independent set of specimen identifiers?
```python
S, C, R = {1, 2, 3}, {'a', 'b'}, {'east', 'west'}
case = {1:'a', 2:'b', 3:'a'}
room = {'a':'east', 'b':'west'}
direct = {1:'east', 2:'west', 3:'west'}

def check(src, f, dst):
    assert set(f) == src and set(f.values()) <= dst

check(S, case, C)
check(C, room, R)
check(S, direct, R)
derived = {s:room[case[s]] for s in S}
print(sorted(s for s in S if derived[s] != direct[s]))
direct[3] = 'east'
print(derived == direct)
```
```output
[3]
True
```
If a specimen were absent from both lookup tables, comparing just those tables would miss the omission. The repaired equation includes a claim about every element of $S$. In [Module 8](module_08_EN.html#schema) we will check a whole catalogue and compare versions of it.
:::

::: widget name=museum-routes
Inspect specimen 1. Why does the whole equation still fail? Find two different edits that make the functions agree on every input. Which edit should you make if you know specimen 3 is physically in case $a$?
:::

## What is the structure behind a lookup? {#category}

::: definition Category
A **category** $\mathcal C$ has objects and arrows, also called **morphisms**. Each arrow $f:A\to B$ has a source $A$ and a target $B$. For each ordered pair of objects $A,B$, we require the arrows from $A$ to $B$ to form a set $\mathcal C(A,B)$, the **hom-set**. It can be empty when $A\ne B$. A category may have a collection of objects too large to be a set. A category is **small** when its objects and arrows form sets.

Every object $A$ has an identity arrow $1_A:A\to A$. Given $f:A\to B$ and $g:B\to C$, their composite $g\circ f:A\to C$ is specified. For every further $h:C\to D$, require

$$
h\circ(g\circ f)=(h\circ g)\circ f,\qquad
1_B\circ f=f=f\circ1_A.
$$
:::

The first law is **associativity**, so a path with several arrows needs no brackets. It says nothing about exchanging the arrows. In the museum $c\circ r$ is not even defined for the displayed types. The identity laws say an empty path at either end changes nothing. Uniqueness follows because two proposed identities $i,j$ on the same object would satisfy $i=i\circ j=j$.

## Three ways to get a category {#examples}

**Sets.** In $\mathbf{Set}$ the objects are sets and arrows are total functions with specified source and target. Both ways to compose three arrows send $a$ to $h(g(f(a)))$. The identity sends $a$ to itself. These pointwise checks prove the laws. The full subcategory $\mathbf{FinSet}$ keeps finite sets and all functions between them. A **full subcategory** keeps every arrow between the retained objects.

**An order.** Take subsets of a fixed set $U$ as objects. Put exactly one arrow $A\to B$ when $A\subseteq B$ and none otherwise. Reflexivity supplies identities and transitivity gives composition. Any two parallel arrows are already equal, so the laws follow. This works for every partially ordered set, or **poset**. Here the arrow records comparability in a particular direction.

**Words.** Use one object $*$ with arrows all finite strings over an alphabet. For words $u,v$ define $v\circ u$ to be $u$ followed by $v$. The empty word is the identity. Either bracketing writes the same three successive strings. There is no rule cancelling repeated letters. A one-object category is a **monoid** of arrows under composition, an associative operation with an identity.

## Free paths and imposed equations {#paths}

Start with a directed graph. Its **free category** has the vertices as objects and all finite directed paths as arrows. The empty path at each vertex is its identity. Joining paths is associative for the same reason as concatenating words. A graph with a directed cycle produces infinitely many paths even if the graph is finite.

In the graph with edges $c,r,d$ the one-edge path $d$ and the two-edge path $r\circ c$ are distinct. To encode the museum rule we identify them. In general, close the proposed equations under equivalence and under composition on either side whenever defined. Such a family of equivalence relations on parallel paths is called a **congruence**. This closure ensures that composing equivalence classes is independent of which representative paths we use.

Finally the **opposite category** $\mathcal C^{\mathrm{op}}$ reverses all arrows. Set $\mathcal C^{\mathrm{op}}(A,B)=\mathcal C(B,A)$ and compose in reversed order. Associativity and the two identity laws in $\mathcal C$ give those in the opposite category. An arrow can be reversed formally here even when it has no inverse in the original category.

## Exercises {#exercises}

:::: exercise Count the arrows {#ex-1-1} ★
Take just the three museum objects and the three generating edges. How many arrows are in their free category? How many remain after imposing $d=r\circ c$?
::: solution
There are three empty paths, three edges and the two-step path, giving seven. Identifying the two paths from $S$ to $R$ leaves six. There are no nonidentity paths entering $S$ or leaving $R$ that would force further identifications.
```check
same(3+3+1,7)
```
:::
::::

:::: exercise An empty hom-set {#ex-1-2} ★★
In the inclusion category of subsets of $\{1,2\}$, compute the hom-sets from $\{1\}$ to $\{2\}$ and from $\varnothing$ to $\{1\}$.
::: solution nocheck
The first is empty because $1\notin\{2\}$. The second has exactly one arrow since the empty set is contained in every set. An empty source object can have a nonempty set of outgoing arrows.
:::
::::

:::: exercise Reverse the equation {#ex-1-3} ★★★
Write the museum equation in the opposite category. Why does the order change?
::: solution nocheck
The reversed path goes $R\to C\to S$, so $d^{\mathrm{op}}=c^{\mathrm{op}}\circ r^{\mathrm{op}}$. We must traverse the last edge of the original route first. No lookup choosing a unique specimen from a room has been constructed.
:::
::::

## Check yourself {#quiz}

```quiz
? What ensures that $g\circ f$ is defined?
- [ ] The sources coincide
- [x] The target of $f$ equals the source of $g$
- [ ] The targets coincide
> The output object of the first step must be the input object of the next.

? What is the identity in a free category?
- [x] The empty path at the object
- [ ] Any loop of positive length
- [ ] The longest path
> Joining an empty path changes no edge sequence.

? Why does any pair of parallel paths in a poset category commute?
- [ ] Every object is equal
- [ ] Every arrow has an inverse
- [x] Each hom-set has at most one element
> Both composites are arrows with the same endpoints, so uniqueness suffices.
```
