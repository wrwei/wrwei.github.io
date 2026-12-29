---
title: Proving equality in two directions
part: 1
minutes: 50
needs: Modules 1 and 2, basic set notation
lead: Prove a set identity by tracing one element and discover why a function can change an intersection.
goals:
  - Turn a set inclusion into an implication
  - Use two inclusions to establish equality
  - Identify where a reverse argument needs injectivity
---

## The element test {#membership}

Two lists can differ in order, yet describe exactly the same set of invitees. To compare guest lists $A$ and $B$, ask two questions. Can anyone on $A$ be missing from $B$? Can anyone on $B$ be missing from $A$? The answer must be no twice.

::: definition Inclusion and equality
$A\subseteq B$ means that for every $x$, membership $x\in A$ implies $x\in B$. Equality $A=B$ means $A\subseteq B$ **and** $B\subseteq A$. The empty set passes every inclusion test as the left side because there is no offending element.
:::

::: example Distributing an intersection nocheck
Claim $A\cap(B\cup C)=(A\cap B)\cup(A\cap C)$. Pick $x$ on the left. It lies in $A$ and in at least one of $B,C$. If it lies in $B$, it belongs to $A\cap B$. If it lies in $C$, it belongs to $A\cap C$. Either way it lies on the right.

Conversely, an element of either intersection on the right lies in $A$. It also lies in $B$ or $C$, hence in their union. This proves the reverse inclusion, even if it lies in both.
:::

## A claim with only one easy direction {#images}

For a function $f:X\to Y$ and $A,B\subseteq X$, the image of $A$ is $f(A)=\{f(x):x\in A\}$. Does $f(A\cap B)=f(A)\cap f(B)$?

If $y\in f(A\cap B)$, one $x$ belongs to both sets and gives $f(x)=y$. The same $x$ witnesses $y\in f(A)$ and $y\in f(B)$. This proves $\subseteq$.

Starting on the right produces two witnesses $a\in A$ and $b\in B$ with $f(a)=f(b)=y$. A common output does not force a common input. For $f(x)=x^2$, the singletons $\{-1\}$ and $\{1\}$ are disjoint but both give $\{1\}$.

::: proof Repair with an assumption
Suppose $f$ is **injective**, meaning equal outputs force equal inputs. Now $a=b$, so this common input belongs to $A\cap B$. Its image is $y$, establishing $\supseteq$. This is the precise step that required injectivity.
:::

::: compute Keep the outputs and change the inputs
The operator & takes the intersection of two Python sets. Predict the extra outputs that appear when you take the images first.
```python
def image(A):
    return {x*x for x in A}

A, B = {-2, -1, 0}, {0, 1, 2}
print(sorted(image(A & B)))
print(sorted((image(A) & image(B)) - image(A & B)))
```
```output
[0]
[1, 4]
```
The extra outputs come from inputs that differ between the two sets. Try using the identity function instead. Exercise 3 explains why no pair of sets could produce an extra output then.
:::

## Exercises {#exercises}

:::: exercise An empty list {#ex-3-1} ★
If $A\subseteq B$, prove $A\cap B=A$, including when $A$ is empty.
::: solution nocheck
Every element in the intersection belongs to $A$. Conversely every element of $A$ also belongs to $B$ by assumption, so belongs to the intersection. Neither implication requires an element to exist.
:::
::::

:::: exercise Images of unions {#ex-3-2} ★★
Prove $f(A\cup B)=f(A)\cup f(B)$ without assuming injectivity.
::: solution nocheck
A witness in the union belongs to at least one set and places its output on the right. Conversely either image supplies an input in the corresponding set, hence in the union. Only one witness is needed each way.
:::
::::

:::: exercise Characterise injectivity {#ex-3-3} ★★★
Show that $f$ preserves intersections of every pair of subsets exactly when it is injective.
::: solution nocheck
The lesson shows that every injective map preserves intersections. Conversely, suppose the map preserves intersections and let $f(a)=f(b)$. The images of the singletons share that output, so preservation forces the image of their intersection to be nonempty. Hence the singletons meet and $a=b$.
:::
::::

## Check yourself {#quiz}

```quiz
? What suffices to prove $A=B$?
- [ ] One inclusion
- [x] Both inclusions
- [ ] A common element
> One inclusion alone allows a proper subset.

? Which describes all the possibilities if $x\in B\cup C$?
- [x] In either or both
- [ ] In exactly one
- [ ] Only in both
> Mathematical “or” is inclusive here.

? Which property gives $a=b$ directly from $f(a)=f(b)$?
- [ ] Surjectivity
- [ ] Continuity
- [x] Injectivity
> Injectivity rules out two different inputs sharing an output.
```
