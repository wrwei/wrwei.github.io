---
title: Irreducibility and coordinate rings
part: 1
minutes: 105
needs: Vanishing ideals, polynomial division and integral domains
lead: On two crossing axes, two nonzero functions can multiply to zero. On the cusp $y^2=x^3$ this cannot happen. Use the difference to recognise when a geometric set is a single irreducible piece.
goals:
  - Construct the coordinate ring as a ring of functions
  - Prove the domain criterion and apply it to a cusp
  - Derive finite decomposition into irreducible components
---

## Which polynomials give the same function? {#ring}

Let $X\subseteq\mathbb A^n$ be an affine algebraic set. Polynomials $f,g$ restrict to the same function on $X$ exactly when $f-g\in I(X)$. Thus its **coordinate ring** is

$$
\mathbb C[X]=\mathbb C[x_1,\ldots,x_n]/I(X).
$$

A residue class is a polynomial function on $X$. In particular, if $X=V(J)$, we quotient by $\sqrt J$ by the [Nullstellensatz](module_02_EN.html#strong). For the point $V(x^2)$ on the line this gives $\mathbb C[x]/(x)=\mathbb C$. In the larger quotient by $(x^2)$ the class of $x$ is nonzero but squares to zero. Such a nonzero nilpotent cannot be a complex-valued function under pointwise operations.

For the parabola $X=V(y-x^2)$, substitution $x=t,y=t^2$ maps $\mathbb C[x,y]$ onto $\mathbb C[t]$. Division by the polynomial $y-x^2$, monic in $y$, gives a remainder $r(x)$. It vanishes after substitution precisely when $r=0$. Every point has the indicated form and a polynomial in $t$ vanishing everywhere is zero. Hence $I(X)=(y-x^2)$ and $\mathbb C[X]\cong\mathbb C[t]$.

## One piece or several? {#criterion}

A nonempty closed set $X$ is **irreducible** if it cannot be written as the union of two proper closed subsets. We call such an affine algebraic set an **affine variety**. Taking complements in $X$ shows equivalently that every two nonempty open subsets meet. Hence each nonempty open subset is dense in $X$, since otherwise the complement of its closure would be a disjoint nonempty open set.

::: theorem Domain criterion
A nonempty affine algebraic set $X$ is irreducible if and only if $\mathbb C[X]$ is an integral domain, equivalently $I(X)$ is a prime ideal.
:::
::: proof
If $fg$ vanishes on $X$, then $X$ is the union of its intersections with $V(f)$ and $V(g)$. Irreducibility forces one of these intersections to be all of $X$. One factor is therefore zero in the coordinate ring.

Conversely suppose $X=Y\cup Z$ with both subsets proper and closed in $X$. Pick a point in $X$ outside $Y$. Some defining equation $f$ of $Y$ fails there. Similarly pick $g$ vanishing on $Z$ but nonzero somewhere in $X$. Both functions are nonzero on $X$ as ring elements, yet $fg$ vanishes everywhere on $X$. This contradicts the domain property.
:::

For the axes $V(xy)$, evaluating at $(1,0)$ and $(0,1)$ shows both coordinate functions survive, although their product vanishes. The parabola, with coordinate ring $\mathbb C[t]$, is irreducible.

More generally $I(\mathbb A^n)=(0)$. Indeed view a polynomial vanishing everywhere as a polynomial in the last variable. For every fixed choice of the earlier variables, every coefficient must vanish by the one-variable root bound. Induction on $n$ now makes each coefficient the zero polynomial. Thus $\mathbb A^n$ is irreducible because its polynomial ring is a domain.

## The cusp as a subring {#cusp}

Consider $C=V(y^2-x^3)$ and the substitution $x=t^2,y=t^3$. Every such pair lies on $C$. Conversely for $x\ne0$ set $t=y/x$. Then $t^2=x$ and $t^3=y$. If $x=0$ then $y=0$ and take $t=0$.

Division by the monic polynomial $y^2-x^3$ in $y$ gives a remainder $A(x)+yB(x)$. On substitution this becomes

$$
A(t^2)+t^3 B(t^2).
$$

The first summand uses even powers and the second uses odd powers. If this polynomial is identically zero then $A=B=0$. Thus $I(C)=(y^2-x^3)$, and substitution identifies $\mathbb C[C]$ with $\mathbb C[t^2,t^3]\subseteq\mathbb C[t]$. A subring of a domain containing one is a domain, so the cusp is irreducible. Notice that $t$ is absent from this subring. Every nonconstant monomial in the two generators has degree at least two.

## Why only finitely many pieces occur {#components}

A ring is **Noetherian** when every ideal is finitely generated. Equivalently every ascending chain of ideals stabilises. In one direction the union of a chain has finitely many generators, all lying at one stage. In the other, an ideal lacking a finite generating set would allow us to choose successive elements outside the ideal generated so far, giving an infinite strictly ascending chain.

::: theorem Hilbert basis theorem
If $A$ is a commutative Noetherian ring with one, then $A[z]$ is Noetherian.
:::
::: proof
For an ideal $J\subseteq A[z]$, let $L_d$ be the set of coefficients of $z^d$ in members of $J$ of degree at most $d$, including the zero polynomial. Addition and scalar multiplication show $L_d$ is an ideal of $A$. Multiplication by $z$ gives $L_d\subseteq L_{d+1}$. Choose $D$ after which this chain is constant.

For each $0\le d\le D$ take a finite generating set for $L_d$ and select witness polynomials of degree at most $d$ in $J$ with those coefficients. These finitely many witnesses generate $J$. Indeed, given a nonzero member of degree $e$, use $d=\min(e,D)$. Its leading coefficient belongs to $L_d=L_e$. A suitable linear combination over $A$ of the degree-$d$ witnesses, multiplied by $z^{e-d}$, cancels that leading term. Repeat at lower degree until zero remains.
:::

Fields are Noetherian, so induction gives the result for every $R_n$. A descending chain of closed subsets yields an ascending chain of their vanishing ideals. It stabilises, and so do the sets because $V(I(X))=X$ for closed $X$.

If a closed set had no finite decomposition into irreducible closed subsets, take a minimal such set under inclusion, possible by the descending chain property. The empty set has the empty decomposition. The chosen set must be reducible, so it is a union of two strictly smaller closed sets. Both admit finite decompositions, contradicting the choice.

Delete any pieces contained in others. The remaining pieces are the **irreducible components**. Indeed every irreducible closed subset of $X$ lies in some piece, by applying irreducibility repeatedly to its intersections with the finite list. The retained pieces are therefore exactly the maximal irreducible closed subsets, making the list intrinsic.

::: compute Reduce monomials on the cusp
Replacing $y^2$ by $x^3$ leaves at most one power of $y$. Compare each resulting monomial with its degree in the parameter $t$.
```python
def reduce_cusp(a, b):
    q, r = divmod(b, 2)
    return a + 3*q, r

degrees = {}
for i in range(6):
    for j in range(6):
        k = 2*i + 3*j
        pair = reduce_cusp(i, j)
        assert degrees.setdefault(k, pair) == pair
print([(k, degrees.get(k)) for k in range(9)])
```
```output
[(0, (0, 0)), (1, None), (2, (1, 0)), (3, (0, 1)), (4, (2, 0)), (5, (1, 1)), (6, (3, 0)), (7, (2, 1)), (8, (4, 0))]
```
The missing degree is exactly the term that would be needed to recover the parameter by a polynomial function.
:::

## Exercises {#exercises}

:::: exercise Reduce a function {#ex-3-1} ★
Reduce $y^5-xy^2+1$ in the cusp coordinate ring. Check the answer on the parametrisation.
::: solution
Use $y^4=x^6$ and $xy^2=x^4$. The result is $x^6y-x^4+1$. Both expressions evaluate to $t^{15}-t^8+1$.
```check
same((y**5-x*y**2+1).subs({x:t**2,y:t**3}),t**15-t**8+1)
same((x**6*y-x**4+1).subs({x:t**2,y:t**3}),t**15-t**8+1)
```
:::
::::

:::: exercise The axes again {#ex-3-2} ★★
Show directly that $I(V(xy))=(xy)$ by looking at the monomials of a polynomial.
::: solution nocheck
If $f(x,0)=0$ for all $x$, every monomial surviving in $f$ must contain $y$, since a one-variable polynomial with infinitely many roots is zero. Similarly $f(0,y)=0$ forces every monomial to contain $x$. Thus $xy$ divides $f$. Every multiple of $xy$ vanishes on the axes, giving equality.
:::
::::

:::: exercise Identify the components {#ex-3-3} ★★★
Find the components of $V(y(y-x^2))$. What happens if the origin is added to the list of pieces?
::: solution nocheck
The union consists of the horizontal axis and the parabola. Each has coordinate ring isomorphic to $\mathbb C[t]$ and hence is irreducible. The points $(1,0)$ and $(1,1)$ show neither contains the other. The origin is itself irreducible, but lies in both pieces. It is redundant and is not a component.
:::
::::

## Check yourself {#quiz}

```quiz

? Which ring represents polynomial functions on $V(x^3)$ in the affine line?
- [ ] $\mathbb C[x]/(x^3)$
- [x] $\mathbb C[x]/(x)$
- [ ] $\mathbb C[x]$
> The only point is zero, so evaluation discards every multiple of $x$.

? For a nonempty affine algebraic set, which condition is equivalent to every nonempty open subset being dense?
- [ ] Every open set is finite
- [ ] Every point is open
- [x] Any two nonempty open sets meet
> A dense subset meets every nonempty open set. Conversely, the complement of a proper closure would give a disjoint nonempty open set.

? Why does the chain $L_d$ in the basis theorem ascend?
- [x] Multiplication by $z$ shifts a coefficient one place
- [ ] Every polynomial is monic
- [ ] All ideals are principal
> The witness stays in the ideal and its new degree is at most $d+1$.
```
