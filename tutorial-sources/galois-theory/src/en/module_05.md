---
title: Galois groups as permutation groups
part: 2
minutes: 70
needs: Embeddings, normality and permutation groups
lead: Four roots can be permuted in 24 ways, yet a particular splitting field admits only four symmetries. Determine which equations prevent the other twenty permutations.
goals:
  - Compare embeddings with automorphisms
  - Prove faithfulness of the root action and transitivity for an irreducible polynomial
  - Compute the symmetries of a biquadratic extension
---

## From embeddings to a group {#group}

An **$F$-automorphism** of $L$ is a bijective field map $L\to L$ fixing $F$ pointwise. Such maps form a group under composition, denoted $\operatorname{Aut}_F(L)$. Composition preserves operations and fixed elements. The identity is included, and the inverse of a bijective field map preserves operations because applying the original map verifies the required equalities.

A finite extension $L/F$ is **Galois** if it is normal and separable, where separable means every element has separable minimal polynomial. In our characteristic-zero setting separability holds by Module 3. For a finite Galois extension we write $G=\operatorname{Gal}(L/F)$ for this automorphism group.

Module 4 counts $[L:F]$ embeddings into $\mathbb C$ fixing $F$. Normality is exactly what makes all those embeddings automorphisms of $L$. Thus

$$
|\operatorname{Gal}(L/F)|=[L:F].
$$

For comparison the real cubic field $\mathbb Q(\sqrt[3]2)$ has three embeddings fixing $\mathbb Q$, but only one automorphism. The generator must remain real, and the only real root of $t^3-2$ is the original generator. Forgetting normality would give the wrong count.

## Permute the roots {#action}

Let $L$ be the splitting field of a nonconstant polynomial $p\in F[t]$ and $\Omega$ its set of distinct roots. Every automorphism fixing $F$ permutes $\Omega$. Restricting to this set defines a group homomorphism $G\to\operatorname{Sym}(\Omega)$, since evaluating a composite on a root gives the composite of the two permutations. We use $\sigma\tau$ to mean apply $\tau$ first.

::: theorem Faithful action and orbits
Only the identity fixes all roots, so the action is faithful. Two roots lie in the same orbit exactly when they have the same minimal polynomial over $F$. In particular the action is transitive if $p$ is irreducible.
:::

::: proof
An automorphism fixing every root fixes all field expressions in those roots and the base. They generate $L$, proving the first claim. An automorphism sending $a$ to $b$ preserves every polynomial relation over $F$, so $b$ satisfies the minimal polynomial of $a$ and shares that irreducible polynomial.

Conversely, if $a,b$ share the minimal polynomial, Module 4 gives an $F$-embedding of $F(a)$ taking $a$ to $b$. Extend it to $L$. The splitting field is normal, so the extension is an automorphism. If $p$ is irreducible, all roots share its monic normalisation as their minimal polynomial.
:::

## Four sign choices {#signs}

Take $u=\sqrt2$, $v=\sqrt3$ and $L=\mathbb Q(u,v)$. As the splitting field of $(t^2-2)(t^2-3)$, this is Galois of degree four. Every automorphism sends $u$ to $\pm u$ because it preserves $u^2=2$. Similarly it sends $v$ to $\pm v$. These images determine the map on the basis $1,u,v,uv$.

There are at most four sign pairs, and there are exactly four automorphisms by the degree theorem. Hence all pairs occur. Call the sign change of $u$ alone $s$ and that of $v$ alone $t$.

| Map | Image of $u$ | Image of $v$ | Image of $uv$ |
|---|---|---|---|
| $1$ | $u$ | $v$ | $uv$ |
| $s$ | $-u$ | $v$ | $-uv$ |
| $t$ | $u$ | $-v$ | $-uv$ |
| $st$ | $-u$ | $-v$ | $uv$ |

Composition multiplies signs componentwise, so $st=ts$ and every nonidentity element has order two. This is the Klein four-group $C_2\times C_2$. On the four roots $\pm u,\pm v$ there are two orbits. Replacing $u$ by $v$ would turn a square equal to two into one equal to three.

::: example Change the polynomial while keeping the field
Module 2 gave $w=u+v$ with minimal polynomial $t^4-10t^2+1$. The four automorphisms send $w$ to the four distinct sums $\pm u\pm v$. They are distinct by independence of $u,v$. They are all roots and already lie in $L$. Since $w$ generates $L$, this makes $L$ the splitting field of the quartic too. On these four roots the same group acts transitively.
```check
from itertools import product
roots4=[i*sqrt(2)+j*sqrt(3) for i,j in product([-1,1],repeat=2)]
same(len(set(roots4)),4)
same([expand(r**4-10*r**2+1) for r in roots4],[0,0,0,0])
```
:::

::: compute Which coordinates survive?
Use sign pairs to compute the fixed basis elements. A pair $(a,b)$ acts with signs $1,a,b,ab$ on the four basis elements in order.
```python
from itertools import product

basis = ["1", "u", "v", "uv"]
for a, b in product([1, -1], repeat=2):
    signs = [1, a, b, a*b]
    fixed = [x for x, c in zip(basis, signs) if c == 1]
    print((a, b), fixed)
```
```output
(1, 1) ['1', 'u', 'v', 'uv']
(1, -1) ['1', 'u']
(-1, 1) ['1', 'v']
(-1, -1) ['1', 'uv']
```
Independence implies the fixed elements of the whole field are precisely the rational combinations of the displayed survivors for each map. Module 6 will attach a field to a whole subgroup.
:::

## Exercises {#exercises}

:::: exercise Apply one sign change {#ex-5-1} ★
Find $s(2+3u-4v+uv)$ and $st(2+3u-4v+uv)$.
::: solution
Under $s$ the terms containing $u$ change sign, giving $2-3u-4v-uv$. Under $st$ the product term survives, giving $2-3u+4v+uv$.
```check
def flip(i,j): return [2,3*i,-4*j,i*j]
same(flip(-1,1),[2,-3,-4,-1])
same(flip(-1,-1),[2,-3,4,1])
```
:::
::::

:::: exercise A stabiliser {#ex-5-2} ★★
In the same field, find the automorphisms fixing $uv$. What are the orbit and stabiliser sizes?
::: solution
We need the product of the two signs to equal one. Only the identity and $st$ qualify. The orbit is $\{uv,-uv\}$, so both sizes are two and their product is four.
```check
same([(i,j) for i,j in product([1,-1],repeat=2) if i*j==1],[(1,1),(-1,-1)])
```
:::
::::

:::: exercise Count the cubic symmetries {#ex-5-3} ★★★
Use the splitting field degree from Module 3 to show that the Galois group of $t^3-2$ over $\mathbb Q$ is the full symmetric group $S_3$.
::: solution nocheck
The splitting field is normal and separable of degree six. Its six automorphisms give different permutations of the three roots by faithfulness. Since there are exactly $3!=6$ permutations, the induced homomorphism is onto as well as injective.
:::
::::

## Check yourself {#quiz}

```quiz

? What is the order of the automorphism group of $\mathbb Q(\sqrt[3]2)$ over $\mathbb Q$?
- [x] 1
- [ ] 3
- [ ] 6
> The only real image of the generator is the generator itself.

? Why must an $F$-automorphism of a splitting field be the identity if it fixes every root of the defining polynomial?
- [ ] Every polynomial is linear
- [x] The roots and base generate the whole field
- [ ] Every group element has order two
> Field operations and base coefficients are preserved.

? Which group describes the sign changes above?
- [ ] A cyclic group of order four
- [ ] The full symmetric group on four letters
- [x] $C_2\times C_2$
> The two sign changes commute and each nonidentity element squares to one.
```
