---
title: A catalogue migration that preserves joins
part: 3
minutes: 85
needs: Modules 1–5, especially natural transformations and pullbacks
lead: A museum migration passes every commuting-square check but changes the number of matching inspections. Diagnose the extra pairs and prove when the comparison map is a bijection.
goals:
  - Translate data constraints into a diagram with equations
  - Construct the comparison map between two pullbacks
  - Separate preservation of old matches from reflection of new ones
---

## What has to survive a migration? {#schema}

A museum wants to simplify the catalogue from [Module 1](module_01_EN.html#museum). Two physical cases are now displayed as one unit. Management asks whether every inspection associated with a specimen in the old catalogue still appears in the new one, and whether any **additional** associations appear. We are comparing records for a single day and matching by case alone.

Use four objects and the displayed generating arrows. Impose one equation.

$$
\begin{gathered}
S\xrightarrow{c}C\xrightarrow{r}R,\qquad d:S\to R,\\
I\xrightarrow{b}C,\qquad d=r\circ c.
\end{gathered}
$$

The two catalogues $F,G$ are functors to finite sets. We use subscripts for the data they assign. For instance $S_F=F(S)$, $c_F=F(c)$. The four components of a proposed translation are functions $\eta_X:X_F\to X_G$ for $X=S,C,R,I$. Before inspecting any matches, verify all functions are total on the declared domains and land in the declared targets. Then check the schema equation separately in each catalogue.

| Object | Old records | New records | Translation |
| --- | --- | --- | --- |
| $S$ | $1,2,3$ | $1,2,3$ | Identity |
| $I$ | $u,v,w$ | $u,v,w$ | Identity |
| $C$ | $a,b$ | $K$ | Both to $K$ |
| $R$ | East, West | Hall | Both to Hall |

Case $a$ contains specimens 1 and 3 and has inspections $u,v$. Case $b$ contains specimen 2 and has inspection $w$. They are in East and West respectively. Use the correct direct room assignment in $F$. The new case $K$ in Hall receives all records.

## A commuting square is a precise promise {#comparison}

For a natural transformation the equations for the generators $c,b,r$ are

$$
\begin{aligned}
c_G\eta_S&=\eta_C c_F,\\
b_G\eta_I&=\eta_C b_F,\\
r_G\eta_C&=\eta_R r_F.
\end{aligned}
$$

All hold here. Both sides of the first two equations always give $K$, and both sides of the third give Hall. The equation for $d$ follows by composition because both instances satisfy the schema equation. A bad old direct room lookup could disappear when both rooms merge. This is why checking each instance first matters.

Write $J_F=S_F\times_{C_F}I_F$ for the old matches, and similarly $J_G$ for the new. For any $(s,i)\in J_F$,

$$
c_G(\eta_Ss)=\eta_C(c_Fs)=\eta_C(b_Fi)=b_G(\eta_Ii).
$$

Thus there is a well-defined comparison

$$
\begin{aligned}
\kappa:J_F&\longrightarrow J_G,\\
(s,i)&\longmapsto(\eta_Ss,\eta_Ii).
\end{aligned}
$$

This is precisely the arrow supplied by the pullback property of $J_G$ using the old projections followed by the two translations. Every old pair maps to a valid new pair. So far we have proved neither that distinct pairs stay distinct nor that every new pair has an old explanation.

## Audit the comparison {#audit}

::: compute Find every extra association
Use independent domain sets and check the diagrams before computing the join. Print the new pairs outside the image of $\kappa$. Predict them from the two old case lists first.
```python
S, I = {1, 2, 3}, set('uvw')
C, R = set('ab'), {'East', 'West'}
c = {1:'a', 2:'b', 3:'a'}
b = {'u':'a', 'v':'a', 'w':'b'}
r = {'a':'East', 'b':'West'}
d = {1:'East', 2:'West', 3:'East'}
mS, mI = {x:x for x in S}, {x:x for x in I}
mC, mR = {x:'K' for x in C}, {x:'Hall' for x in R}
c2, b2 = {x:'K' for x in S}, {x:'K' for x in I}
r2, d2 = {'K':'Hall'}, {x:'Hall' for x in S}

def check(X, f, Y):
    assert set(f) == X and set(f.values()) <= Y

def compose(g, f):
    return {x:g[y] for x, y in f.items()}

for X, f, Y in [(S,c,C), (I,b,C), (C,r,R), (S,d,R),
                (S,mS,S), (I,mI,I), (C,mC,{'K'}), (R,mR,{'Hall'}),
                (S,c2,{'K'}), (I,b2,{'K'}),
                ({'K'},r2,{'Hall'}), (S,d2,{'Hall'})]:
    check(X, f, Y)
assert compose(r,c) == d and compose(r2,c2) == d2
for old, new, src, dst in [(c,c2,mS,mC), (b,b2,mI,mC),
                            (r,r2,mC,mR), (d,d2,mS,mR)]:
    assert compose(new,src) == compose(dst,old)

def join(cases, visits):
    return {(s,i) for s in cases for i in visits if cases[s] == visits[i]}

J, K = join(c,b), join(c2,b2)
image = {(mS[s],mI[i]) for s,i in J}
assert image <= K
print(len(J), len(image), len(K))
print(sorted(K-image))
```
```output
5 5 9
[(1, 'w'), (2, 'u'), (2, 'v'), (3, 'w')]
```
The old join has $2\cdot2+1\cdot1=5$ pairs. The new one has $3\cdot3=9$. The added pairs $(1,w),(2,u),(2,v),(3,w)$ are exactly the cross-case associations. The translation is natural and $\kappa$ is injective, but it misses those four new pairs.
:::

::: widget name=catalogue-join
Add a third case $c$ to the old catalogue, initially empty. All translations in this experiment keep the specimen and inspection identifiers fixed and merge rooms into Hall. A combined case gets key $K$. The rows are specimens and the columns are inspections. Try merging $a$ with $c$, then move inspection $w$ from $b$ to $c$ in the old catalogue. Why does that same merger now create extra pairs?
:::

## What extra condition repairs the guarantee? {#criterion}

::: theorem
For a natural translation, if $\eta_S,\eta_I$ are injective then $\kappa$ is injective. If $\eta_S,\eta_I$ are surjective and $\eta_C$ is injective then $\kappa$ is surjective. Consequently bijections on specimens and inspections and an injection on cases suffice for $\kappa$ to be a bijection.
:::

::: proof
Equal translated pairs give equality of their first components and equality of their second components. Injectivity in each component then recovers the original pair.

For the second assertion let $(s',i')\in J_G$. Lift the two entries separately to $s,i$ by surjectivity. Naturality and the match in $G$ give

$$
\eta_C(c_Fs)=c_Gs'=b_Gi'=\eta_C(b_Fi).
$$

Cancel $\eta_C$ by injectivity. Now $c_Fs=b_Fi$, so $(s,i)$ lies in $J_F$ and maps to the required pair.
:::

We can sharpen the test when $\eta_S,\eta_I$ are bijections. The unique lifts of a new pair fail to match exactly if two different old cases $a,b$ have the same translated identifier, with a specimen in $a$ and an inspection in $b$. Thus it suffices and is necessary that **no such ordered pair of cases exists**. Merging two empty cases is harmless to this particular query. It could still change other queries.

## Deliver a migration report {#project}

Keep the room merger but retain distinct physical case identifiers for the join. Explain why the naturality equations still hold when the new case set is $\{a,b\}$ and both map to Hall. Give the two join sizes and prove $\kappa$ is bijective. Finally propose a way to report the display unit without changing the physical case key. One option is a separate function from cases to display units. State which key the inspection question actually uses.

## Exercises {#exercises}

:::: exercise One broken entry {#ex-8-1} ★
Change $d(3)$ to West in the old instance. Does the square for $d$ still commute after both rooms go to Hall? Which check catches the error?
::: solution nocheck
The square still commutes since both paths always produce Hall. The old schema equation fails because $r(c(3))$ is East and $d(3)$ is West. The separate instance check is essential.
:::
::::

:::: exercise Count the extras {#ex-8-2} ★★
Two cases have $p,q$ specimens and $m,n$ inspections respectively. If identifiers within the specimen and inspection lists are unchanged, how many extra pairs result when the cases merge?
::: solution
The difference is $(p+q)(m+n)-pm-qn=pn+qm$. These are the two cross-case directions. For the example the answer is $2\cdot1+1\cdot2=4$.
```check
same((2+1)*(2+1)-2*2-1,4)
```
:::
::::

:::: exercise A query as a functor {#ex-8-3} ★★★
Take all finite catalogue instances on the fixed schema with natural transformations between them. Prove the assignment $F\mapsto J_F$, $\eta\mapsto\kappa_\eta$ is a functor to finite sets.
::: solution nocheck
The comparison proof gives a function on matches for every transformation. An identity acts on each entry by the identity, hence on pairs by the identity. For successive transformations $\eta,\theta$, the pair maps to $(\theta_S(\eta_Ss),\theta_I(\eta_Ii))$ in both constructions. That proves the composition law.
:::
::::

## Check yourself {#quiz}

```quiz
? Which condition defines membership of $J_F$?
- [ ] The room names alone agree
- [x] $c_F(s)=b_F(i)$
- [ ] Both lists have the same size
> The pullback matches cases.

? Which property fails in the merger example?
- [x] Surjectivity of the comparison
- [ ] Naturality of the translation
- [ ] Injectivity of the comparison
> Four pairs in the new catalogue have no old matching pair above them.

? Why can an empty-case merger preserve this query?
- [ ] Every merger is injective
- [ ] A matching query always ignores keys
- [x] There may be no cross-case pair to create
> A new association needs both a specimen and an inspection on different old keys.
```
