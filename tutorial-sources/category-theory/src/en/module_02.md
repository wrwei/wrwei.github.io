---
title: Isomorphisms, cancellation and special objects
part: 1
minutes: 60
needs: Module 1, injective and surjective functions
lead: A migration renames identifiers. Which tests detect a lost distinction, a missing record or a reversible change? Express the tests using composition alone.
goals:
  - Prove that a two-sided inverse is unique
  - Characterise monomorphisms and epimorphisms in sets
  - Use a uniqueness argument for initial and terminal objects
---

## Undoing a change {#inverse}

Replace identifiers $1,2,3$ with $\mathrm{A},\mathrm{B},\mathrm{C}$. If each old identifier goes to a distinct new one and every new one is used, you can reverse the lookup. Here is what reversibility means in a category where the objects may have no elements at all.

::: definition Isomorphism
An arrow $f:A\to B$ is an **isomorphism** if there is $g:B\to A$ with $g\circ f=1_A$ and $f\circ g=1_B$. Write $g=f^{-1}$ and $A\cong B$. The first equation makes $g$ a left inverse, the second a right inverse.
:::

Suppose $g$ is a left inverse and $h$ is a right inverse. Associativity gives

$$
g=g\circ1_B=g\circ(f\circ h)=(g\circ f)\circ h=1_A\circ h=h.
$$

Thus a two-sided inverse is unique. In $\mathbf{Set}$ the isomorphisms are exactly the bijections. An inverse forces injectivity by applying it to equal outputs, and gives a preimage for every element of the target. Conversely, each element of the target of a bijection has a unique preimage, defining the required inverse.

## What if the inverse is unavailable? {#cancel}

An arrow $f:A\to B$ is **monic** (a monomorphism) if we can cancel $f$ on the left of any two parallel arrows into $A$.

$$
u,v:X\to A,\qquad f\circ u=f\circ v\ \Longrightarrow\ u=v.
$$

It is **epic** (an epimorphism) if arrows out of $B$ can be tested after $f$.

$$
u,v:B\to Y,\qquad u\circ f=v\circ f\ \Longrightarrow\ u=v.
$$

The quantifiers range over all choices of $X$ or $Y$ and all parallel test arrows of the displayed types. A left inverse suffices for the first test. Compose both sides on the left with it. A right inverse suffices for the second by the dual calculation. Every isomorphism therefore passes both tests.

::: theorem Cancellation in sets
In $\mathbf{Set}$ an arrow is monic exactly when injective and epic exactly when surjective.
:::

::: proof
Suppose $f$ is injective and $f\circ u=f\circ v$. For every $x$, $f(u(x))=f(v(x))$ gives $u(x)=v(x)$. Conversely if $f(a)=f(b)$ for distinct $a,b$, two maps from a singleton choosing $a$ and $b$ witness failure of monicity.

Suppose $f$ is surjective and $u\circ f=v\circ f$. For any $b\in B$, take $a$ with $f(a)=b$. Then $u(b)=v(b)$. Conversely if $b$ is missing from the image, compare the constant zero function on $B$ and the function equal to one only at $b$, both into $\{0,1\}$. They disagree at $b$ but agree after $f$.
:::

The proof reduces all possible tests in sets to probes from one point and into two points. Try to repeat it in the order category $0<1$. Between any fixed pair there is at most one arrow. Thus every arrow is monic and epic, yet the arrow $0\to1$ has no reverse arrow. The two tests together need not imply an isomorphism in an arbitrary category.

::: compute All binary tests at once
Represent a map from a set of consecutive indices as the tuple of its outputs, each an index into a three-element target. Count the number of distinct composites with the eight binary-valued functions on the target.
```python
from itertools import product

tests = list(product((0, 1), repeat=3))
for f in [(0, 1), (1, 1), (0, 1, 2, 2), ()]:
    outputs = {tuple(t[i] for i in f) for t in tests}
    print(f, len(outputs), len(outputs) == len(tests))
```
```output
(0, 1) 4 False
(1, 1) 2 False
(0, 1, 2, 2) 8 True
() 1 False
```
The tuple $(0,1,2,2)$ uses all targets. No two distinct binary tests become equal after it, even though the last two inputs give the same output. More generally, if the image has $m$ elements there are $2^m$ different composites, since every binary function on the image extends by zero elsewhere.
:::

## Initial and terminal objects {#terminal}

An object $T$ is **terminal** if every object $X$ has exactly one arrow $X\to T$. An object $I$ is **initial** if every $X$ receives exactly one arrow $I\to X$. Reversing the arrows exchanges the definitions. In sets any singleton is terminal and the empty set is initial. There is exactly one function with empty source and prescribed target, the empty assignment. In an order category a terminal object is a greatest element and an initial object a least one.

::: proof Two terminal objects are uniquely isomorphic
Let $T,U$ be terminal. There is a unique arrow $f:T\to U$ and a unique arrow $g:U\to T$. Both $g\circ f$ and $1_T$ are arrows $T\to T$. Terminality forces them to agree. Similarly $f\circ g=1_U$. The unique arrow $f$ is therefore an isomorphism. Reversing this proof gives the initial case.
:::

In [Module 4](module_04_EN.html#product) we will use the same proof pattern with an extra condition on the arrows. Keep track of which arrows the uniqueness clause actually covers.

## Exercises {#exercises}

:::: exercise The empty source {#ex-2-1} ★
Is the function $\varnothing\to\{0\}$ monic? Does it admit a left inverse?
::: solution nocheck
It is injective vacuously, hence monic. There is no function from the nonempty singleton to the empty set, so no left inverse exists.
:::
::::

:::: exercise Compose two isomorphisms {#ex-2-2} ★★
Let $f:A\to B$ and $g:B\to C$ be isomorphisms. Give an inverse for $g\circ f$ and check both equations.
::: solution nocheck
Use $f^{-1}\circ g^{-1}$. On the left the middle factors $g^{-1}\circ g$ give $1_B$ and then $f^{-1}\circ f=1_A$. On the right the middle factors $f\circ f^{-1}$ give $1_B$ and then $g\circ g^{-1}=1_C$.
:::
::::

:::: exercise A terminal object in a monoid {#ex-2-3} ★★★
When is the only object of a one-object category terminal? When is it initial?
::: solution nocheck
Both tests count arrows from the unique object to itself. Exactly one such arrow is required. Since the identity is present, both properties are equivalent to the monoid having only its identity.
:::
::::

## Check yourself {#quiz}

```quiz
? Which equation makes $g$ a left inverse to $f:A\to B$?
- [ ] $f\circ g=1_B$
- [ ] $g\circ f=f$
- [x] $g\circ f=1_A$
> The composite starts and finishes at $A$.

? What is an epimorphism in $\mathbf{Set}$?
- [ ] An injection
- [x] A surjection
- [ ] Only a bijection
> A missing output permits two different binary tests to agree after composition.

? How many arrows are there from a terminal object to itself?
- [x] Exactly one
- [ ] At least two
- [ ] None
> The defining condition also applies with the terminal object as source.
```
