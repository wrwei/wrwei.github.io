---
title: Noetherian rings and modules
part: 2
minutes: 90
needs: Modules, exact sequences, polynomial degree and ideals
lead: An ideal of polynomials can be presented by infinitely many equations. Prove that a finite list suffices over a Noetherian coefficient ring and identify where the proof uses each finiteness assumption.
goals:
  - Prove the ascending chain criterion
  - Transfer the Noetherian property through an exact sequence
  - Prove Hilbert’s basis theorem by cancelling leading terms
---

## When growing chains stop {#chains}

An $R$-module is **finitely generated** if some finite list spans it over $R$. It is **Noetherian** if every submodule is finitely generated, including the module itself. A ring is Noetherian when it has this property as a module over itself. Its submodules are precisely its ideals.

For example, every ideal of $\mathbb Z$ is principal by division with remainder using its least positive member, with the zero ideal handled separately. But $R=k[x_1,x_2,\ldots]$ in countably many variables is a cyclic $R$-module with a submodule $(x_1,x_2,\ldots)$ that is not finitely generated. A proposed finite list in this ideal involves only finitely many variables. Set all of those variables to zero. The list vanishes since its members have no constant term, yet a fresh variable survives.

::: theorem Ascending chain criterion
A module $M$ is Noetherian if and only if every ascending chain $N_1\subseteq N_2\subseteq\cdots$ of submodules eventually becomes constant.
:::
::: proof
For a Noetherian module the union of the chain is a submodule, hence has finitely many generators. One stage contains all of them because the chain is increasing, so that stage already equals the union. Conversely, if a submodule is not finitely generated, start with the zero submodule and repeatedly adjoin one element outside the span so far. This produces a strictly increasing chain. For this recursive selection we may fix a well-order of the submodule using choice.
:::

A Noetherian module can have a strictly descending infinite chain. For instance $2^n\mathbb Z$ gets strictly smaller as $n$ increases.

## Combine two finite lists {#short}

In a short exact sequence $0\to L\to M\xrightarrow{p}N\to0$, identify $L$ with its image in $M$. Then $M$ is Noetherian exactly when $L$ and $N$ are both Noetherian.

In one direction a submodule of $L$ is a submodule of $M$. A submodule of $N$ is the image of its preimage in $M$, so projecting generators suffices. Conversely, for $U\subseteq M$ a submodule choose finite generators of $U\cap L$ and lift finite generators of $p(U)$ to elements of $U$. Any $u\in U$ can be adjusted by a combination of these lifts to make its image zero. What remains lies in $U\cap L$. The two lists generate $U$.

It follows by induction that $R^d$ is Noetherian for each finite $d$ if $R$ is Noetherian. Any finitely generated module over such a ring is a quotient of some $R^d$ and inherits the property. In particular the relations among finitely many chosen generators form a finitely generated submodule of $R^d$.

## The high degrees and the low degrees {#hilbert}

::: theorem Hilbert’s basis theorem
If $R$ is Noetherian then $R[X]$ is Noetherian.
:::
::: proof
Let $J\subseteq R[X]$ be a nonzero ideal. Let $A$ be the set of leading coefficients of its nonzero polynomials together with zero. It is an ideal in $R$. To add leading coefficients, multiply one polynomial by a power of $X$ to match degrees and add. If the sum of coefficients vanishes we already included zero. Scalar multiplication works for the same reason, even when multiplying by a zero divisor.

Choose nonzero generators $a_1,\ldots,a_r$ of $A$ with corresponding polynomials $f_i\in J$ of degrees $d_i$, and set $d=\max d_i$. If $g\in J$ has degree $n\ge d$, express its leading coefficient as $\sum b_i a_i$. Then

$$
g-\sum_i b_i X^{n-d_i}f_i
$$

is zero or has smaller degree. Repeat until the remainder has degree less than $d$ or vanishes. All these remainders lie in $J$.

The polynomials of degree below $d$ together with zero form the free $R$-module $R^d$ by their coefficients. Its intersection with $J$ has a finite generating list as an $R$-module by the previous section. Adjoin this list to the $f_i$. The reduction shows that the enlarged list generates $J$ as an ideal. This also covers $d=0$ with no low-degree terms. The zero ideal needs no generators.
:::

Iteration and passage to quotients give the result for any finitely generated algebra over a field. Here **finitely generated as an algebra** means obtained by polynomial expressions in finitely many elements. For instance, $X$ alone generates $k[X]$ as a $k$-algebra, but the powers $1,X,X^2,\ldots$ are linearly independent over $k$.

::: compute Recover a low-degree remainder
In $J=(2X,3X^2+1)\subseteq\mathbb Z[X]$ the difference $(3X^2+1)-X(2X)=X^2+1$ is monic. Reduce both generators modulo this polynomial by cancelling the highest power.
```python
def reduce_poly(coeffs):
    a = list(coeffs)
    while len(a) > 2:
        lead = a.pop()
        a[-2] -= lead
    return tuple(a)

for f in ((0, 2), (1, 0, 3), (1, 0, 1), (0, 0, 0, 0, 2)):
    print(f, reduce_poly(f))
```
```output
(0, 2) (0, 2)
(1, 0, 3) (-2, 0)
(1, 0, 1) (0, 0)
(0, 0, 0, 0, 2) (2, 0)
```
Coefficients are in ascending order. The constant $-2$ belongs to $J$. Thus $J=(2,X^2+1)$ since the original generators can be recovered from these two elements.
:::

## Exercises {#exercises}

:::: exercise A degree bound {#ex-5-1} ★
For the lab ideal $J$, prove $1\notin J$ and determine the number of elements in $\mathbb Z[X]/J$.
::: solution
First reduce coefficients modulo 2 and then divide by $X^2+1$ over the field of two elements. By unique remainders there are exactly four classes, represented by $0,1,X,1+X$. In particular the first two are distinct.
```check
same(len({(i%2,j%2) for i in range(4) for j in range(4)}),4)
same(expand(3*(x**2+1)-2),3*x**2+1)
```
:::
::::

:::: exercise Localising a Noetherian ring {#ex-5-2} ★★
Show that $S^{-1}R$ is Noetherian if $R$ is.
::: solution nocheck
For an ideal $J$ in the localisation, let $I=\{r:r/1\in J\}$. This ideal in $R$ has a finite list of generators. If $a/s\in J$, then $a/1\in J$, so $a\in I$. Thus the images of the generators express $a/1$ and hence also $a/s$ using the scalar $1/s$. They generate $J$.
:::
::::

:::: exercise Why the low terms matter {#ex-5-3} ★★★
Take $J=(2,X)$ in $\mathbb Z[X]$. Its leading coefficient ideal is generated by 1. Why does taking just the polynomial $X$ fail? Identify the missing module in the proof.
::: solution nocheck
Every multiple of $X$ has zero constant coefficient, so it cannot equal 2. With $d=1$ the low-degree intersection consists of constants in $J$. Evaluation at zero shows each such constant is even, and $2\in J$ shows every even constant occurs. The missing $\mathbb Z$-module $2\mathbb Z$ contributes one more generator.
:::
::::

## Check yourself {#quiz}

```quiz

? What must stabilise in a Noetherian module?
- [ ] Every descending chain of submodules
- [x] Every ascending chain of submodules
- [ ] Every infinite sequence of elements
> A finite list generates the union of an ascending chain.

? Why is the bounded-degree part of $J$ finitely generated as an $R$-module?
- [x] It is a submodule of a finite free module over a Noetherian ring
- [ ] The coefficient ring must be finite
- [ ] All polynomials are monic
> There are finitely many coefficient positions below the degree bound.

? What does Hilbert’s basis theorem give for $k[X,Y]$ over a field?
- [ ] Every ideal is principal
- [ ] The ring is a finite-dimensional vector space
- [x] Every ideal has a finite generating list
> Apply the one-variable result twice, starting with the field.
```
