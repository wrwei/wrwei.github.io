---
title: Pullbacks, pushouts and limits
part: 2
minutes: 75
needs: Modules 3–4, equivalence relations and quotient sets
lead: Which pairs of records describe the same case? When two lists share some entries, which identifiers should be merged? Build both constructions and prove the universal properties.
goals:
  - Construct the pullback of two functions as a subset of a product
  - Construct a pushout by a quotient of a disjoint union
  - Relate these examples to cones, limits and colimits
---

## Match an inspection to a specimen {#pullback}

For a fixed day the museum has a set $S$ of specimens and a set $I$ of inspections. Two functions $c:S\to C$ and $b:I\to C$ supply case identifiers. If case 12 contains two specimens and has three inspection records that day, how many specimen–inspection pairs match on case 12? There are six. Restrict the product to matching pairs.

$$
S\times_C I=\{(s,i)\in S\times I:c(s)=b(i)\}.
$$

This is an equality join retaining both record identifiers. A matching case alone makes no claim that a particular specimen was individually inspected. If the day can vary, the key should include the day too.

::: definition Pullback
For $f:A\to C$ and $g:B\to C$, a **pullback** is a pair $p:P\to A$, $q:P\to B$ with $fp=gq$ that satisfies the following condition. Whenever $u:X\to A$ and $v:X\to B$ satisfy $fu=gv$, there is a unique $h:X\to P$ with $ph=u$ and $qh=v$. We omit composition symbols in these equations.
:::

::: proof Matching pairs give the pullback in sets
Let $P$ consist of the pairs $(a,b)$ with $f(a)=g(b)$ and restrict the product projections to $P$. Their composites agree by the defining condition. For compatible $u,v$ set $h(x)=(u(x),v(x))$. The equality $fu=gv$ is precisely what guarantees $h(x)\in P$. Both projections are correct and any alternative has the same two coordinates, hence is equal to $h$.
:::

When $C$ is terminal, every two maps to it with the same source agree. Thus the compatibility condition disappears, leaving precisely the product property. At the other extreme, if $g$ is the inclusion of a subset $B\subseteq C$, an $a$ determines at most one matching $b$. The first projection then identifies the pullback with the inverse image $f^{-1}[B]$.

## Glue two lists along a shared source {#pushout}

Reverse the arrows. Two registries use identifiers in $A$ and $B$. Each record in a common historical list $D$ points to a record in each registry by maps $s:D\to A$, $t:D\to B$. These links specify which identifiers to treat as the same in a combined list.

::: definition Pushout
A **pushout** of $s,t$ has arrows $i:A\to Q$, $j:B\to Q$ with $is=jt$. For each $u:A\to X$ and $v:B\to X$ satisfying $us=vt$, there is a unique $h:Q\to X$ with $hi=u$ and $hj=v$.
:::

::: proof A construction in sets
Start from the disjoint union $A\sqcup B$. Take the least equivalence relation identifying $(0,s(d))$ with $(1,t(d))$ for each $d\in D$. It exists as the intersection of all equivalence relations containing these pairs. Equivalently, draw an undirected edge for each identified pair. Two entries are equivalent when connected by a finite path, including length zero. This is an equivalence relation and any equivalence relation containing the edges must contain the pairs joined by paths.

Let $Q$ be the set of equivalence classes. Define $i(a)=[(0,a)]$ and $j(b)=[(1,b)]$. By construction $is=jt$. A compatible pair $u,v$ defines a function on the disjoint union by cases. It is constant across every edge by $us=vt$, hence constant on every class. Its value on a representative defines $h$ independently of that representative. This gives both equations and determines $h$ uniquely because every class has a representative.
:::

::: compute A surprising merger
Start with three entries per list. The named pairs come from three historical records. Before running the program predict which entries of the **same** list become equal in the result.
```python
vertices = {'a1','a2','a3','b1','b2','b3'}
pairs = [('a1','b1'), ('a2','b1'), ('a2','b2')]
groups = [{x} for x in sorted(vertices)]
for a, b in pairs:
    joined = [G for G in groups if a in G or b in G]
    groups = [G for G in groups if G not in joined]
    groups.append(set().union(*joined))
print(sorted(sorted(G) for G in groups))
```
```output
[['a1', 'a2', 'b1', 'b2'], ['a3'], ['b3']]
```
A shared neighbour can collapse two identifiers within one registry. This is mathematically forced by the requested equations. If the registry describes two genuinely different specimens, those equations warrant a data review. The quotient cannot decide whether the original links were correct.
:::

## One definition for many diagram shapes {#limits}

Take a small category $J$ and a diagram $D:J\to\mathcal C$. A **cone** with apex $X$ consists of maps $u_j:X\to D(j)$, one per object, satisfying $D(a)u_j=u_k$ for every $a:j\to k$. A **limit** is a cone $(L,p_j)$ through which every cone factors by a unique $h:X\to L$, meaning $p_jh=u_j$ for all $j$.

With two objects and just identities in $J$, this is a product. For the shape $A\to C\leftarrow B$ it is a pullback. The arrow of the cone to $C$ is forced by either composite. With no objects the cone has no legs, and the unique factorisation condition asks for a terminal object. Reversing the construction gives **cocones** and **colimits**, including coproducts, pushouts and initial objects.

For a small diagram in sets, take the subset of the product of its object sets consisting of tuples $(x_j)$ satisfying $D(a)(x_j)=x_k$ for every arrow. Projection gives a cone. For any other cone, $x\mapsto(u_j(x))_j$ gives the required map, with uniqueness forced coordinate by coordinate. This proves existence of all small limits in sets, including diagrams with infinitely many compatibility equations.

## Exercises {#exercises}

:::: exercise How many matches? {#ex-5-1} ★
Cases 1, 2 and 3 contain 2, 1 and 4 specimens. They receive 3, 0 and 2 inspection records respectively. How many pairs are in the pullback?
::: solution
Multiply the two fibre sizes for each case, then sum over disjoint keys. This gives $2\cdot3+1\cdot0+4\cdot2=14$.
```check
same(2*3+1*0+4*2,14)
```
:::
::::

:::: exercise A monic leg {#ex-5-2} ★★
In a pullback as defined above, show $q:P\to B$ is monic whenever $f:A\to C$ is monic.
::: solution nocheck
Given $qx=qy$, compute $fpx=gqx=gqy=fpy$. Cancel $f$ to get $px=py$. The two maps $x,y$ into the pullback now have identical composites with both projections. The uniqueness clause gives $x=y$.
:::
::::

:::: exercise Two parallel arrows {#ex-5-3} ★★★
For the diagram consisting of sets $A,B$ and two arrows $f,g:A\to B$ with identities, show its limit can be taken to be $E=\{a\in A:f(a)=g(a)\}$.
::: solution nocheck
Use the inclusion $e:E\to A$ and $fe=ge:E\to B$ as the legs. A cone has $u:X\to A$ with $fu=gu$ and second leg forced to be $fu$. Each $u(x)$ lies in $E$, so restricting the codomain gives the unique factor. This is the equaliser of $f,g$.
:::
::::

## Check yourself {#quiz}

```quiz
? Which shape has a pullback as its limit?
- [x] $A\to C\leftarrow B$
- [ ] $A\leftarrow C\to B$
- [ ] A single object alone
> The two maps into the common target impose a compatibility equation.

? What identifies two records in the constructed pushout?
- [ ] Only a shared spelling
- [ ] Only the total number of records
- [x] A path of required identifications
> Equivalence closure includes chains of identifications.

? What is a limit of the empty diagram?
- [ ] An initial object in every category
- [x] A terminal object
- [ ] Always the empty set
> Every source must have exactly one map into the limiting object.
```
