---
title: Adjunctions and free constructions
part: 3
minutes: 85
needs: Modules 1–6, monoids and functions between sets
lead: How can a function defined only on letters determine a map on every word? Use the answer to study adjunctions, then recognise the same principle in three operations on subsets.
goals:
  - Check naturality in both variables of a hom-set bijection
  - Prove the universal property of the free monoid
  - Compute the two adjoints of inverse image on subsets
---

## Processing time per letter {#words}

An archive labels boxes with finite words in an alphabet $X$. Each letter carries a nonnegative integer processing time. The empty word takes zero time, and concatenating two labels adds their times. Once the times for single letters are fixed, there is no freedom left. Processing $aba$ takes twice the time for $a$ plus the time for $b$.

Replace addition by the operation of any **monoid** $M$, with identity $e_M$. A **monoid homomorphism** preserves the operation and identity. Write $\mathbf{Mon}$ for monoids with these maps. Their identity functions and composites still preserve both, giving a category. The **forgetful functor** $U:\mathbf{Mon}\to\mathbf{Set}$ takes each monoid to its underlying set and each homomorphism to its underlying function.

Let $L(X)$ be the monoid of finite words in $X$, with concatenation and the empty word. Given $f:X\to Y$, apply it to each letter to define $L(f):L(X)\to L(Y)$. It preserves concatenation and the empty word, and acts on individual letters compatibly with identities and composition. Thus $L$ is a functor.

::: theorem Free monoid
Every function $a:X\to U(M)$ extends uniquely to a homomorphism $\widehat a:L(X)\to M$ taking a one-letter word $[x]$ to $a(x)$.
:::

::: proof
Define $\widehat a$ on the empty word to be $e_M$ and put

$$
\widehat a([x_1,\ldots,x_n])=a(x_1)\cdots a(x_n).
$$

Associativity permits grouping a product at the join between two words, so the formula preserves concatenation. The identity law covers either word being empty. Conversely, a homomorphism must preserve the empty word and evaluate a concatenation of single letters as this ordered product. Hence the extension is unique. Commutativity was never needed.
:::

## The two variables of an adjunction {#adjunction}

::: definition Adjunction
Let $L:\mathcal C\to\mathcal D$ and $U:\mathcal D\to\mathcal C$ be functors. We say **$L$ is left adjoint to $U$**, written $L\dashv U$, if there are bijections natural in both $X$ and $M$

$$
\Phi_{X,M}:\mathcal D(LX,M)\longrightarrow\mathcal C(X,UM).
$$

Explicitly, for $s:X'\to X$, $t:M\to M'$ and $k:LX\to M$, the required equation is

$$
\Phi_{X',M'}(t\circ k\circ Ls)=Ut\circ\Phi_{X,M}(k)\circ s.
$$
:::

For the free monoid take $\Phi(k)(x)=k([x])$. The free monoid theorem gives its inverse $a\mapsto\widehat a$. To check naturality evaluate the left side at $x'\in X'$. The resulting word is $[s(x')]$ before applying $k$, so the value is $t(k([s(x')]))$. This is exactly the value from the right side. The bijection respects both a change of alphabet and further processing of the result.

### Two special maps {#unit}

The **unit** $\eta_X=\Phi_{X,LX}(1_{LX}):X\to ULX$ inserts a generator. The **counit** $\epsilon_M=\Phi^{-1}_{UM,M}(1_{UM}):LUM\to M$ evaluates a word of elements of $M$ by multiplication. The descriptions of insertion and evaluation here refer to the free monoid example. The definitions via identities work for any adjunction.

By naturality, $\Phi(k)=Uk\circ\eta_X$ and $\Phi^{-1}(a)=\epsilon_M\circ La$. For the first identity, postcompose $1_{LX}$ with $k$. To get the second, precompose the counit by $La$ and apply $\Phi$. Evaluating these formulas at $k=\epsilon_M$ and $a=\eta_X$ respectively gives the **triangle identities**

$$
U\epsilon_M\circ\eta_{UM}=1_{UM},\qquad
\epsilon_{LX}\circ L\eta_X=1_{LX}.
$$

In the first, multiply the one-letter word containing an element. In the second, wrap each letter as a singleton word and then concatenate. The original input is recovered in both cases. In contrast, $\eta_X$ itself misses the empty word and hence is not an isomorphism. An adjunction need not make its two functors inverses.

## Existential and universal images {#subsets}

Fix a map $f:X\to Y$ and order the power sets of $X,Y$ by inclusion. A functor between them is a monotone map. Each hom-set has either zero or one element, so an adjunction now means an equivalence of inequalities. Naturality is automatic once the two existence conditions agree.

Take $f^*(T)=f^{-1}[T]$. For $S\subseteq X$ define two subsets of $Y$.

$$
\begin{aligned}
\exists_f S&=\{y:\text{some }x\in f^{-1}[\{y\}]\text{ lies in }S\},
\\
\forall_f S&=\{y:f^{-1}[\{y\}]\subseteq S\}.
\end{aligned}
$$

All three operations are monotone by inspection. A direct image is precisely $\exists_f S$. To check its inclusion in $T$ is to ask whether every element of $S$ maps into $T$. To check $f^*(T)\subseteq S$ is to ask whether the entire fibre of every $y\in T$ lies inside $S$. Therefore

$$
\begin{aligned}
\exists_f S\subseteq T&\iff S\subseteq f^*(T),\\
f^*(T)\subseteq S&\iff T\subseteq\forall_f S.
\end{aligned}
$$

We have proved $\exists_f\dashv f^*\dashv\forall_f$. An empty fibre always passes the universal test and always fails the existential test. For an inspection register, “all items passed” includes empty cases unless you require a witness too.

::: compute Every pair of subsets
Four specimens occupy two of three cases. Let $S$ contain the specimens that passed. Identify the empty case in the output. Check both adjunctions for every $S,T$.
```python
from itertools import combinations

def subsets(X):
    return [set(s) for k in range(len(X)+1)
            for s in combinations(X, k)]

X, Y = range(4), range(3)
f = [0, 0, 1, 1]
pre = lambda T: {x for x in X if f[x] in T}
checks = 0
for S in subsets(X):
    some = {f[x] for x in S}
    every = {y for y in Y if pre({y}) <= S}
    if S == {0, 2, 3}:
        print(sorted(some), sorted(every))
    for T in subsets(Y):
        assert (some <= T) == (S <= pre(T))
        assert (pre(T) <= S) == (T <= every)
        checks += 2
print(checks)
```
```output
[0, 1] [1, 2]
256
```
The exhaustive check establishes both equivalences for this map. The argument using fibres explains why the two rules work for any map.
:::

## Exercises {#exercises}

:::: exercise Words to numbers {#ex-7-1} ★
Let $a$ cost 2 and $b$ cost 5 in the additive monoid of nonnegative integers. What are the values on the empty word, $aba$ and $baa$? Does equality of the last two values imply equal words?
::: solution
The identity is 0 and the other two values are both 9. The words differ. The target forgets order because addition commutes, while the free monoid distinguishes the two sequences.
```check
same(2+5+2,9)
```
:::
::::

:::: exercise One empty case {#ex-7-2} ★★
For the example in the experiment, take $S=\varnothing$. Compute both images. Which cases are nonempty and have all specimens passing?
::: solution nocheck
The existential image is empty. Only case 2 has empty fibre, so the universal image is $\{2\}$. The intersection is empty. In general that intersection expresses both requirements together.
:::
::::

:::: exercise Preservation of unions {#ex-7-3} ★★★
Let monotone $L,U$ between power sets satisfy $L(S)\subseteq T$ if and only if $S\subseteq U(T)$. Prove $L(S_1\cup S_2)=L(S_1)\cup L(S_2)$.
::: solution nocheck
For every $T$ the left side is contained in $T$ exactly when both $S_i\subseteq U(T)$, equivalently when both $L(S_i)\subseteq T$, exactly the condition for the right side to be contained in $T$. Taking $T$ to be each side in turn gives both inclusions.
:::
::::

## Check yourself {#quiz}

```quiz
? What must a homomorphism from a free monoid send the empty word to?
- [x] The target identity
- [ ] An arbitrary generator
- [ ] An element chosen separately for each word
> The empty word is the identity under concatenation.

? Which bijection, natural in both variables, expresses $L\dashv U$?
- [ ] $\mathcal D(M,LX)\cong\mathcal C(X,UM)$
- [ ] $\mathcal D(LX,M)\cong\mathcal C(UM,X)$
- [x] $\mathcal D(LX,M)\cong\mathcal C(X,UM)$
> The left adjoint acts on the source on the left side. The right adjoint acts on the target on the right side.

? Suppose $y$ has empty fibre. For which $S$ does $y$ belong to $\forall_f S$?
- [ ] Only $S=X$
- [x] Every $S$
- [ ] No $S$
> The empty set is a subset of every $S$.
```
