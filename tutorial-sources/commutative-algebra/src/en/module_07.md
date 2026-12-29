---
title: Integral dependence and finite extensions
part: 3
minutes: 100
needs: Ring extensions, finite modules, determinants and local rings
lead: Adjoin an element that satisfies a monic equation. Its arbitrarily high powers now fit in a finite span. Prove the converse and use it to show why prime ideals have points above them in finite extensions.
goals:
  - Relate monic equations to module finiteness
  - Establish closure under addition, multiplication and towers
  - Prove existence of primes above a given prime in a finite extension
---

## How many powers are needed? {#finite}

Let $A\subseteq B$ be rings sharing the same identity. A **finite extension** means $B$ is finitely generated as an $A$-module. An element $b\in B$ is **integral over $A$** if

$$
b^d+a_{d-1}b^{d-1}+\cdots+a_0=0,\qquad a_i\in A,\quad d\ge1,
$$

so the equation is monic. An extension is integral if each element of $B$ is integral over $A$. Write $A[b]$ for all polynomial expressions in $b$ with coefficients in $A$.

::: theorem Finite module criterion
The following are equivalent for $b\in B$.

1. $b$ is integral over $A$.
2. $A[b]$ is a finite $A$-module.
3. Some intermediate ring $A\subseteq C\subseteq B$ contains $b$ and is a finite $A$-module.
:::
::: proof
A monic equation expresses $b^d$ in terms of lower powers. Multiplying by $b$ repeatedly and reducing shows $1,b,\ldots,b^{d-1}$ generate $A[b]$ as an $A$-module. Taking $C=A[b]$ gives the third condition.

For the return direction choose $A$-module generators $c_1,\ldots,c_n$ of $C$, including 1. Multiplication by $b$ sends these into $C$, so $bc_i=\sum_j u_{ij}c_j$ with $u_{ij}\in A$. As in [Module 6](module_06_EN.html#determinant), multiply the equation $(bI-U)c=0$ by the adjugate over $C$. Then $\det(bI-U)$ kills every $c_i$, in particular 1. Thus the polynomial $\det(TI-U)$ vanishes at $b$, and it is monic of degree $n$ over $A$ by determinant expansion.
:::

## Combine extensions {#tower}

If $C$ is finite over $A$ and $D$ finite over $C$, then $D$ is finite over $A$. Multiply each generator of the first list by each of the second. Expand an element of $D$ over $C$ and then expand each coefficient over $A$ to see the products span. Consequently adjoining finitely many integral elements gives a finite extension. Each successive monic equation still works over the larger coefficient ring.

If $b,c$ are integral over $A$, then $b+c,b-c,bc$ lie in the finite ring extension $A[b,c]$, so are integral by the criterion. The integral elements in $B$ form a subring, the **integral closure** of $A$ in $B$. Moreover if $C$ is integral over $A$ and $d$ integral over $C$, take just the finitely many coefficients of a monic equation for $d$. They generate a finite $A$-algebra. Adjoining $d$ gives another finite extension, proving $d$ integral over $A$.

A domain is **integrally closed** when its integral closure in its own fraction field is itself. For example $k[t]$ is integrally closed. Write a fraction $p/q$ in lowest terms with $q\ne0$. Clearing a monic equation of degree $d$ gives $q\mid p^d$. Since $p$ and $q$ are coprime, $p$ is invertible modulo any nonconstant $q$ by Bézout, making this impossible. Hence $q$ is a unit. The same reasoning works over $\mathbb Z$ and excludes $1/2$, despite the equation $2T-1=0$.

## Primes over a prime {#above}

::: theorem Lying over for finite extensions
Let $A\subseteq B$ be a finite extension. For every prime $P$ of $A$, there exists a prime $Q$ of $B$ with $Q\cap A=P$.
:::
::: proof
Take $S=A\setminus P$. Localising the inclusion gives an injection $A_P\hookrightarrow S^{-1}B$ by exactness. Put $D=S^{-1}B$. It is nonzero because $A_P$ is nonzero, and finite as an $A_P$-module since we can use the original generators divided by one.

Let $\mathfrak m=PA_P$. Nakayama's lemma gives $\mathfrak mD\ne D$. Choose a maximal ideal $H$ of $D$ containing $\mathfrak mD$. Its contraction to $A_P$ is proper and contains the maximal ideal $\mathfrak m$, hence equals $\mathfrak m$. Contract $H$ to $B$ to get a prime $Q$. For $a\in A$, membership in $Q$ is equivalent to $a/1\in\mathfrak m$, which means $a\in P$ by prime correspondence.
:::

Uniqueness is a different issue. For $\mathbb C[t^2]\subseteq\mathbb C[t]$ the evaluations at $1$ and $-1$ have distinct kernels upstairs but agree on every polynomial in $t^2$.

::: compute Recover the powers of a generator
In $\mathbb Z[T]/(T^2-T-1)$ write each power as $a+bT$. Derive the update by multiplying by $T$ and replacing $T^2$ by $T+1$.
```python
a, b = 1, 0
for n in range(9):
    print(n, (a, b))
    a, b = b, a+b
```
```output
0 (1, 0)
1 (0, 1)
2 (1, 1)
3 (1, 2)
4 (2, 3)
5 (3, 5)
6 (5, 8)
7 (8, 13)
8 (13, 21)
```
The coefficients grow while the generating list stays at two elements. The recurrence also gives the multiplication matrix in the basis $1,T$.
:::

## Exercises {#exercises}

:::: exercise A characteristic polynomial {#ex-7-1} ★
Recover the monic relation of $T$ in the lab using the matrix acting on coefficient columns.
::: solution
Multiplication sends $(a,b)$ to $(b,a+b)$, with matrix $U=\begin{pmatrix}0&1\\1&1\end{pmatrix}$. Then $\det(XI-U)=X(X-1)-1=X^2-X-1$, as required.
```check
U=Matrix([[0,1],[1,1]])
same((x*eye(2)-U).det(),x**2-x-1)
same(U*U-U,eye(2))
```
:::
::::

:::: exercise Add two square roots {#ex-7-2} ★★
Give a list of at most four $\mathbb Z$-module generators of $\mathbb Z[\sqrt2,\sqrt3]$ and a monic equation for $\sqrt2+\sqrt3$.
::: solution
Reduce every exponent modulo two, putting integer factors outside. This leaves $1,\sqrt2,\sqrt3,\sqrt6$. For $b=\sqrt2+\sqrt3$, we have $b^2-5=2\sqrt6$, hence $(b^2-5)^2=24$ or $b^4-10b^2+1=0$.
```check
b=sqrt(2)+sqrt(3)
same(expand(b**2-5),2*sqrt(6))
same(expand(b**4-10*b**2+1),0)
```
:::
::::

:::: exercise Algebra generators versus module generators {#ex-7-3} ★★★
Explain why adjoining $1/t$ to $k[t]$ gives a finitely generated algebra which is not finite as a module.
::: solution nocheck
One algebra generator suffices by definition. If the extension were finite as a module, $1/t$ would be integral by the criterion. But $k[t]$ is integrally closed in $k(t)$ and $1/t\notin k[t]$, a contradiction.
:::
::::

## Check yourself {#quiz}

```quiz

? Which equation proves integrality over $\mathbb Z$ for its roots?
- [x] $T^3-2T+5=0$
- [ ] $2T-1=0$
- [ ] $T-1/3=0$
> The equation must be monic with coefficients in the base ring.

? Why does the determinant vanish at $b$ in the criterion?
- [ ] All the generators are independent
- [ ] $b$ is always zero
- [x] The determinant kills a generating list including 1
> An element killing 1 is zero.

? What does lying over guarantee for a finite ring extension $A\subseteq B$?
- [ ] Exactly one prime above every prime
- [x] At least one prime above each prime of $A$
- [ ] Every ideal of $B$ is prime
> The contraction map on prime spectra is surjective.
```
