---
title: Functions, equivalence and size
part: 1
minutes: 60
needs: Sets and Cartesian products
lead: Suppose a scanner reports only the sum of two dice. Which questions can still be answered from its report? A quotient set describes exactly what the scanner preserves.
goals:
  - Distinguish a function, its image and its fibres
  - Build the quotient by an equivalence relation
  - Prove that a map factors through its fibres
---

## What goes into a function? {#maps}

For specified sets $A,B$, a function $f:A\to B$ assigns to each $a\in A$ exactly one $b\in B$. Its graph consists of the pairs $(a,b)$ with $f(a)=b$. Function graphs are particular subsets of $A\times B$, so we may collect them into a set by separation from $\mathcal P(A\times B)$. Write $B^A$ for the set of functions with those specified endpoints.

For $S\subseteq A$, the **image** $f[S]$ contains the values $f(a)$ attained for $a\in S$. For $T\subseteq B$, the **preimage** is $f^{-1}[T]=\{a\in A:f(a)\in T\}$. This notation works even if there is no inverse function. The **fibre** over $b$ is $F_b=f^{-1}[\{b\}]$.

Look at the fibres over **every** $b\in B$, including values the function might miss. For an **injection**, each fibre has at most one point. For a **surjection**, each has at least one. For a **bijection**, each has exactly one. Its inverse sends each $b$ to the unique $a$ with $f(a)=b$. Fixing the codomain matters. The squaring function from $\mathbb R$ onto $[0,\infty)$ stops being onto if its codomain becomes $\mathbb R$.

::: example Two dice
Take $A=\{1,\ldots,6\}^2$ and $f(i,j)=i+j$. With codomain $\{2,\ldots,12\}$ every fibre is nonempty. For a sum $s$ up to seven, use $(1,s-1)$. Above seven, use $(6,s-6)$. The fibre $F_4$ contains $(1,3),(2,2),(3,1)$, so the map is not injective.
```check
pairs=[(i,j) for i in range(1,7) for j in range(1,7)]
same(sorted({i+j for i,j in pairs}),list(range(2,13)))
same([p for p in pairs if sum(p)==4],[(1,3),(2,2),(3,1)])
```
:::

## Compressing to classes {#quotient}

A relation $\sim$ on $A$ is an **equivalence relation** if it is reflexive, symmetric and transitive. The class $[a]=\{x\in A:x\sim a\}$ contains $a$. When $a\sim b$, transitivity gives $[a]\subseteq[b]$ and symmetry gives the reverse argument. If two classes meet at $x$, then $a\sim x\sim b$, so they agree. Thus the distinct classes form a partition into disjoint nonempty parts covering $A$. The **quotient set** $A/{\sim}$ consists of those classes.

Set $a\sim b$ exactly when $f(a)=f(b)$. All three laws follow from equality. The classes are precisely the nonempty fibres. Let $\pi(a)=[a]$.

::: theorem What can be computed from a class?
For any equivalence relation on $A$, a function $h:A\to C$ can be written $h=\bar h\circ\pi$ exactly when equivalent inputs have equal $h$-values. If it exists, $\bar h:A/{\sim}\to C$ is unique.
:::

::: proof
If the factorisation holds, equal classes clearly yield equal values. Conversely define $\bar h([a])=h(a)$. A different representative $b$ of the same class satisfies $a\sim b$, hence $h(b)=h(a)$. This proves that the definition has one value per class. It gives the required composite, and every class is $\pi(a)$ for some $a$, forcing that value for any candidate.
:::

In the dice example, the parity of the sum is computable. The first die's parity is not, since $(1,3)$ and $(2,2)$ produce the same reading. To show that a rule on classes fails, a single conflicting pair suffices.

## Size without counting {#cardinality}

Write $|A|=|B|$ when a bijection exists and $|A|\le |B|$ when there is an injection $A\to B$. For the equivalence induced by $f$, the function $[a]\mapsto f(a)$ is a bijection onto $f[A]$. It is well-defined by the theorem, onto by the meaning of image, and injective because equal outputs define the same class. Even with infinitely many inputs we have proved $|A/{\sim}|=|f[A]|$.

::: compute Test two proposed reports
Group the inputs first. A report is determined by a sum precisely when its set of possible values within that group has size one.
```python
groups = {}
for i in range(1, 7):
    for j in range(1, 7):
        groups.setdefault(i+j, []).append((i, j))
print([len(groups[s]) for s in sorted(groups)])
for report in [lambda i, j: (i+j) % 2, lambda i, j: i % 2]:
    flags = [s for s, pairs in groups.items()
             if len({report(i, j) for i, j in pairs}) > 1]
    print(sorted(flags))
```
```output
[1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1]
[]
[3, 4, 5, 6, 7, 8, 9, 10, 11]
```
Try the report “both dice show the same number”. Which sums allow both a matching and a nonmatching pair?
:::

## Exercises {#exercises}

:::: exercise A preimage calculation {#ex-2-1} ★
For the dice sum find $|f^{-1}[\{3,7\}]|$.
::: solution
Two pairs sum to three. Six sum to seven because each first coordinate has exactly one partner. The fibres are disjoint, so the answer is eight.
```check
same(len([p for p in pairs if sum(p) in [3,7]]),8)
```
:::
::::

:::: exercise Images of intersections {#ex-2-2} ★★
Show $f[S\cap T]\subseteq f[S]\cap f[T]$ and characterise when equality holds for all $S,T\subseteq A$.
::: solution nocheck
A common input gives an output on both sides. For the reverse, an output on the right has witnesses $s\in S,t\in T$. If $f$ is injective then $s=t$, a common input. Conversely if distinct $s,t$ have the same output, their singleton sets have empty intersection but their images coincide. Hence equality for all pairs is equivalent to injectivity.
:::
::::

:::: exercise Recover a partition {#ex-2-3} ★★★
Given a partition $\mathcal B$ of $A$, construct a function with nonempty fibres exactly the blocks in $\mathcal B$. Does the construction choose a representative of each block?
::: solution nocheck
Send $a$ to the unique block containing it. Coverage gives existence and disjointness gives uniqueness. The fibre over a block consists exactly of its members. No representative is selected. The output is the whole block, an element of $\mathcal B$. This distinction will matter in Module 5.
:::
::::

## Check yourself {#quiz}

```quiz

? How many functions have domain $\varnothing$ and codomain $\{0,1\}$?
- [ ] 0
- [x] 1
- [ ] 2
> The only possible graph is empty, and it meets the function condition.

? Which property ensures $h$ defines a function on classes?
- [ ] $h$ is onto
- [ ] $h$ has finite image
- [x] $h$ is constant on each class
> The output must be independent of the representative.

? If a fibre contains exactly three points, which conclusion follows?
- [x] The map fails injectivity
- [ ] The map is onto
- [ ] The domain has three elements
> Any two distinct points in that fibre have equal output.
```
