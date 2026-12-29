---
title: Work, flux and the Hodge star
part: 1
minutes: 75
needs: Multilinear maps, determinants and vector calculus
lead: A velocity field gives two different measurements along a line in the plane. A boat moving along it and a gate across it sense different components.
goals:
  - Build alternating measurements from determinants
  - Convert a vector field into work and flux forms
  - Calculate the Hodge star and identify its dependence on the metric and orientation
---

## Two readings from one field {#readings}

At a point in a planar velocity field $F=(P,Q)$, take a displacement vector $v=(a,b)$. The tangential measurement is $Pa+Qb$. The rightward flux measurement is $Pb-Qa$, since the clockwise quarter turn $(b,-a)$ has the same length as $v$. For a varying field, integrate these local readings along the path. Reversing $v$ reverses both measurements.

At a point, $dx$ and $dy$ are coordinate functionals, so $dx(v)=a$, $dy(v)=b$. They form a basis of the dual space. A smoothly varying linear functional is a **one-form**. Our two one-forms are
$$
\alpha=P\,dx+Q\,dy,\qquad \beta=P\,dy-Q\,dx .
$$
For a force field $\alpha$ measures infinitesimal work. For velocity, integrating $\alpha$ around a loop measures circulation. Integrating $\beta$ along the boundary with the region on the left measures outward flux. This means counterclockwise on the outer boundary and clockwise around holes. For $F=(3,1)$ and $v=(2,-1)$, the readings are $5$ and $-5$. The sign of the flux says the flow crosses to the left.

## Measuring several directions at once {#wedge}

A **$k$-form** on an open subset of $\R^n$ assigns to each point an alternating $k$-linear scalar measurement of vectors at that point, with smooth coefficients. A zero-form is a smooth function. Alternating means exchanging two arguments changes the sign. Thus repeated vectors give zero. For one-forms $\eta_1,\ldots,\eta_k$ define their **wedge product** by
$$
(\eta_1\wedge\cdots\wedge\eta_k)(v_1,\ldots,v_k)
=\det[\eta_i(v_j)]_{i,j=1}^k .
$$
For example $(dx\wedge dy)(v,w)=v_xw_y-v_yw_x$ measures signed parallelogram area. The determinant builds in the orientation. On dependent vectors every alternating measurement vanishes by multilinearity and repetition.

For increasing index lists $I=(i_1,\ldots,i_k)$, the wedges $dx^I=dx^{i_1}\wedge\cdots\wedge dx^{i_k}$ form a basis. On an increasing tuple of coordinate vectors each such wedge is one on the matching tuple and zero on all others. These evaluations determine the measurement by multilinearity and alternation. The dimension is $\binom nk$, zero for $k>n$.

Multiply basis wedges by concatenating the lists, removing terms with repeats and using a minus sign per swap when sorting. Extend bilinearly. This agrees with the determinant for products of one-forms by expansion. Passing a block of degree $k$ across one of degree $\ell$ makes $k\ell$ swaps, hence the sign $(-1)^{k\ell}$.

## From a direction to a flux {#star}

Fix Euclidean lengths and the standard orientation, with volume form $\mathrm{vol}=dx^1\wedge\cdots\wedge dx^n$. Give $k$-forms the inner product making the increasing coordinate wedges orthonormal. The **Hodge star** maps degree $k$ to degree $n-k$ by the rule
$$
\eta\wedge\star\omega=\langle\eta,\omega\rangle\,\mathrm{vol}
\qquad(\deg\eta=\deg\omega=k).
$$
To construct $\star dx^I$, use the complementary list $I^c$ with the sign that makes $dx^I\wedge\star dx^I=\mathrm{vol}$. Every other basis wedge of the same degree repeats an index with this complement, proving the rule. Each complementary coefficient is forced by its matching test, so the rule is unique. Swapping the two blocks gives $\star\star\omega=(-1)^{k(n-k)}\omega$.

In two dimensions $\star dx=dy$ and $\star dy=-dx$, so $\beta=\star\alpha$. In three dimensions
$$
\star(P\,dx+Q\,dy+R\,dz)
=P\,dy\wedge dz+Q\,dz\wedge dx+R\,dx\wedge dy .
$$
On $v,w$ this gives $F\cdot(v\times w)$ for $F=(P,Q,R)$, the flux across the oriented parallelogram. The cyclic order $dz\wedge dx$ matters.

Reversing the orientation reverses the volume form and therefore the star. Changing the metric can also change the star. For example if squared length is $4\,dx^2+dy^2$, the orthonormal covectors are $2dx,dy$ and the positive volume form is $2dx\wedge dy$. Now $\star dx=dy/2$ and $\star dy=-2dx$. In contrast, rescaling **both** coordinate lengths by the same positive factor $c$ leaves the star on one-forms unchanged here. The orthonormal pair $c\,dx,c\,dy$ gives $\star(c\,dx)=c\,dy$. Determinants defining the wedge need no choice of length.

::: compute Audit the signs in every degree
Represent each basis wedge by a sorted tuple of indices. Count inversions to find the sign of its star. Test all basis wedges in dimension four.
```python
from itertools import combinations

def star(I, n):
    J = tuple(j for j in range(1,n+1) if j not in I)
    inversions = sum(i > j for i in I for j in J)
    return (-1)**inversions, J

n = 4
for k in range(n+1):
    basis = list(combinations(range(1,n+1),k))
    for I in basis:
        a, J = star(I,n)
        b, K = star(J,n)
        assert K == I and a*b == (-1)**(k*(n-k))
    print(k, len(basis), a*b)
print(star((1,3), n))
```
```output
0 1 1
1 4 -1
2 6 1
3 4 -1
4 1 1
(-1, (2, 4))
```
The middle degree is special here. The star acts on two-forms and squares to the identity, allowing a decomposition into its positive and negative eigenspaces.
:::

## Exercises {#exercises}

:::: exercise A measured parallelogram {#ex-1-1} ★
For $F=(1,-2,3)$ find its flux across $v=(1,1,0)$, $w=(0,1,2)$ in that order.
::: solution
The three cyclic minors are $2,-2,1$. Thus the flux is $2+4+3=9$. Reversing the order gives $-9$.
```check
F=Matrix([1,-2,3])
v,w=Matrix([1,1,0]),Matrix([0,1,2])
same(F.dot(v.cross(w)),9)
same(F.dot(w.cross(v)),-9)
```
:::
::::

:::: exercise Two readings determine a field {#ex-1-2} ★★
A constant field $(P,Q)$ gives work $W$ and rightward flux $J$ along a nonzero directed segment $v=(a,b)$. Recover $P$ and $Q$.
::: solution
The measurement matrix has rows $(a,b)$ and $(b,-a)$. Its square is $(a^2+b^2)I$, giving $P=(aW+bJ)/(a^2+b^2)$ and $Q=(bW-aJ)/(a^2+b^2)$.
```check
A=Matrix([[x,y],[y,-x]])
same(A*A,(x**2+y**2)*eye(2))
```
:::
::::

:::: exercise Split a two-form {#ex-1-3} ★★★
For any two-form $\omega$ in oriented Euclidean four-space find components $\omega_+,\omega_-$ with sum $\omega$ and $\star\omega_\pm=\pm\omega_\pm$.
::: solution nocheck
Adding and subtracting $\omega$ and $\star\omega$ gives $\omega_\pm=(\omega\pm\star\omega)/2$. Applying the star and using $\star^2=1$ in this degree verifies both signs. The two equations for sum and difference force uniqueness.
:::
::::

## Check yourself {#quiz}

```quiz
? What does a two-form return on parallel vectors?
- [ ] Their length product
- [x] Zero
- [ ] Their dot product
> An alternating form vanishes on linearly dependent vectors.

? On an oriented Euclidean plane what is $\star dy$ in positively oriented orthonormal coordinates?
- [ ] $dx$
- [ ] $dy$
- [x] $-dx$
> Wedging it after $dy$ must give the positive area form.

? Which construction needs no metric?
- [x] The wedge of two given covectors
- [ ] Unit normalisation
- [ ] The Hodge star
> The wedge uses evaluations and a determinant.
```
