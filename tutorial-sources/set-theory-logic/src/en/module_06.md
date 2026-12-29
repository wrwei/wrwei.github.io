---
title: First-order languages and structures
part: 3
minutes: 70
needs: Sets, functions and quantifiers
lead: The sentence “every point has a successor” changes truth when an infinite chain is cut short. Separate the symbols on the page from the mathematical objects that interpret them.
goals:
  - Parse terms, formulas and variable scopes
  - Evaluate formulas in a structure under an assignment
  - Use capture-free substitution and identify a captured variable
---

## Build expressions before assigning meaning {#syntax}

A first-order **signature** gives constant symbols, function symbols and relation symbols. The **arity** of a function or relation symbol says how many arguments it takes. Use a constant $c$, a unary function $s$ and a binary relation $E$. Treat equality as logical equality. The symbols suggest an origin, a step and an edge, but we have not imposed any laws on them.

- A **term** is a variable, a constant, or a function symbol applied to the required number of terms. Thus $s(s(c))$ and $s(x)$ are terms.
- Atomic **formulas** have the form $t=u$ or a relation applied to terms, as in $E(x,s(x))$.
- From formulas $\phi,\psi$ form $\neg\phi$, $(\phi\land\psi)$, $(\phi\lor\psi)$, $(\phi\to\psi)$, $\forall x\,\phi$ and $\exists x\,\phi$. We use finite expressions and parentheses to fix scope.

A term will denote a domain element. A formula will have a truth value. In this grammar $s(E(x,y))$ is ill-formed because a formula has occupied a term position. First-order quantifiers range over individuals. They do not quantify over arbitrary choices of $E$.

An occurrence of $x$ within the scope of a quantifier binding $x$ is **bound**, with the nearest such quantifier taking priority. Other variable occurrences in terms are **free**. In $(\forall x\, E(x,y))\land E(x,c)$, the first argument of the second $E$ is free. A **sentence** has no free variables.

## Give the symbols an interpretation {#semantics}

A **structure** $\mathcal M$ supplies a nonempty domain $D$. Here $c^{\mathcal M}$ is a member of $D$, $s^{\mathcal M}$ is a total function $D\to D$, and $E^{\mathcal M}$ is a subset of $D\times D$. An assignment $v$ sends variables to members of $D$. We evaluate a term recursively, starting with constants and assigned variables and then applying the interpreted functions. Write $t^{\mathcal M,v}$ for the result.

Write $\mathcal M,v\models\phi$ when the formula is **satisfied**. For an atom evaluate its terms, then test equality or membership in the interpreted relation. The connectives use classical truth tables. In particular $\phi\to\psi$ is false exactly when $\phi$ is true and $\psi$ is false.

Let $v[x:=d]$ agree with $v$ except that $x$ receives $d$. The universal formula $\forall x\,\phi$ holds when the following holds for **every** $d\in D$. The existential formula $\exists x\,\phi$ asks for **some** such $d$.

$$
\mathcal M,v[x:=d]\models\phi.
$$

Only the free variables matter. For terms this follows by building up from their variables. For atoms use the term result. Connectives preserve agreement, and inside a quantifier both assignments are updated to the same $d$ before checking its body. This induction explains why a sentence has truth independent of $v$, written $\mathcal M\models\phi$ when true.

::: example A path and a cycle
Take $D=\{0,1,2\}$, $c^{\mathcal M}=0$ and $s^{\mathcal M}(i)=(i+1)\bmod 3$. Begin with the path relation $\{(0,1),(1,2)\}$. Then $\forall x\,\exists y\,E(x,y)$ fails at $x=2$. Adding $(2,0)$ makes that sentence true and also makes $\forall x\,E(x,s(x))$ true. But $\exists y\,\forall x\,E(x,y)$ is still false. Each point can have its own successor without there being a common successor.
```check
nodes=range(3)
edges={(0,1),(1,2)}
cycle=edges|{(2,0)}
same([u for u in nodes if not any((u,w) in edges for w in nodes)],[2])
same([u for u in nodes if (u,(u+1)%3) in cycle],[0,1,2])
```
:::

::: widget name=quantifier-order
Choose the possible successors $y$ separately for each $x$. The right margin asks whether that row has a 1. The bottom asks whether the whole column consists of ones. Starting from the cycle, try to make 1 a common successor by adding just two edges.
:::

## Substitute without changing a scope {#substitution}

Let $\phi[t/x]$ replace free occurrences of $x$ by $t$. First rename bound variables to fresh names as needed so that no variable of $t$ becomes bound. Renaming a binder and just the occurrences it binds to an unused variable preserves truth. The quantifier still tries the same domain values, now under the fresh name.

For $\phi=\exists y\,E(x,y)$, substituting $y$ for $x$ gives $\exists z\,E(y,z)$. Writing $\exists y\,E(y,y)$ by a blind text replacement would ask for a loop. In the cycle every assigned $y$ has a successor but no vertex has a loop.

::: theorem Substitution and evaluation
Set $d=t^{\mathcal M,v}$. Then

$$
\mathcal M,v\models\phi[t/x]
\iff \mathcal M,v[x:=d]\models\phi.
$$
:::

::: proof
For terms the statement about equal values follows by induction. The variable $x$ receives $d$ either way, other variables and constants retain their values, and functions applied to equal argument lists return equal values. This proves the formula equivalence for atoms. Connectives combine the same truth values on both sides.

For a quantifier binding $x$, no substitution enters its body and the quantifier overwrites the assignment to $x$. For a different binder $z$, use a fresh name absent from $t$. Updating $z$ cannot change $d$, and the updates to $x$ and $z$ commute. Apply the induction hypothesis to the body for each candidate value of $z$. The universal and existential tests therefore agree on the two sides.
:::

::: compute Exhaust the two quantifier orders
```python
domain = range(3)
path = {(0, 1), (1, 2)}
for edges in [path, path | {(2, 0)}, path | {(2, 1), (1, 1)}]:
    local = all(any((x, y) in edges for y in domain)
                for x in domain)
    common = any(all((x, y) in edges for x in domain)
                 for y in domain)
    print(local, common)
```
```output
False False
True False
True True
```
The last structure has a common successor, vertex one. Explain why the pair of outputs can never be false followed by true.
:::

## Exercises {#exercises}

:::: exercise Evaluate a nested term {#ex-6-1} ★
In the three-cycle evaluate $s(s(x))$ and $E(s(x),c)$ when $v(x)=1$.
::: solution
The two successive values are two and zero. Hence the term denotes zero. The atom tests $(2,0)$, which is an edge, so it is true.
```check
same((1+2)%3,0)
same(int((2,0) in cycle),1)
```
:::
::::

:::: exercise Locate the free variables {#ex-6-2} ★★
In $E(x,y)\to\forall y\,E(y,s(z))$ identify all free variables, then substitute $y$ for $z$.
::: solution nocheck
The left atom has free $x,y$. The right contributes free $z$ only. Rename the right binder to $w$. The result is $E(x,y)\to\forall w\,E(w,s(y))$. Both remaining occurrences of $y$ are free.
:::
::::

:::: exercise Write uniqueness {#ex-6-3} ★★★
Express “each vertex has exactly one outgoing neighbour” using $E$ and equality. Explain why a sentence asserting existence alone is insufficient.
::: solution nocheck
Use $\forall x\,\exists y\,(E(x,y)\land\forall z\,(E(x,z)\to z=y))$. The first conjunct supplies a neighbour, and the second rules out a different one. Add $(0,2)$ to the cycle. Every vertex retains a neighbour but zero now has two.
:::
::::

## Check yourself {#quiz}

```quiz

? Which is a term?
- [ ] $E(c,x)$
- [ ] $s(x)=c$
- [x] $s(s(c))$
> A relation or equality yields a formula. Applying the function symbol produces a term.

? Which part of an interpretation can affect the truth of a sentence?
- [x] The relation assigned to $E$
- [ ] The value assigned to an unused variable
- [ ] The name of a consistently renamed fresh binder
> A sentence has no free variables, but its symbols are interpreted by the structure.

? If a formula says some vertex points to itself, what does it demand?
- [ ] A cycle of length three
- [x] A loop
- [ ] An incoming edge at every vertex
> The two arguments in $E(y,y)$ denote the very same vertex.
```
