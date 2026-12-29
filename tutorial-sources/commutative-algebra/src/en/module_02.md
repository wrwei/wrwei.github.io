---
title: Modules and exact sequences
part: 1
minutes: 85
needs: Vector spaces, linear maps, ideals and quotients
lead: Every residue modulo four is determined by two bits. Can those bits be added independently? A short exact sequence records what survives a map. Test whether that information can be lifted back linearly.
goals:
  - Use ring elements as scalars and describe a module by generators and relations
  - Prove the quotient description of an image
  - Test whether a short exact sequence splits
---

## Scalars that may lack inverses {#modules}

An **$R$-module** is an abelian group $M$ under addition with a scalar action $R\times M\to M$. For $r,s\in R$ and $u,v\in M$ it satisfies

$$
r(u+v)=ru+rv,\quad (r+s)u=ru+su,\quad (rs)u=r(su),\quad 1u=u.
$$

For a field these are the vector space axioms. Every abelian group is a $\mathbb Z$-module by repeated addition, using negatives for subtraction. Every ideal of $R$ is an $R$-module. A **submodule** is an additive subgroup stable under the scalar action. If $N\subseteq M$ is a submodule, the quotient group $M/N$ becomes a module by $r(u+N)=ru+N$. Changing $u$ by an element of $N$ changes $ru$ by an element of $N$.

A list $m_1,\ldots,m_d$ **generates** $M$ if every element is some $\sum r_i m_i$. A basis additionally requires uniqueness. For an infinite family, only finitely many coefficients may be nonzero in each linear combination. A module with a basis is **free**. In the $\mathbb Z$-module $\mathbb Z/4\mathbb Z$, the class of 1 generates but has the relation $4\cdot\bar1=0$. In fact no nonzero element of this module can be a basis vector, since multiplication by 4 kills it.

For $u\in M$ the **annihilator** is $\operatorname{Ann}(u)=\{r\in R:ru=0\}$. It is an ideal by distributivity and associativity. For an ideal $I$, write $IM$ for the submodule of finite sums of $iu$ with $i\in I,u\in M$. All of $I$ kills the quotient $M/IM$, so scalars there can be taken in $R/I$.

## What information is lost? {#quotient}

An **$R$-linear map** $f:M\to N$ preserves addition and satisfies $f(ru)=rf(u)$. Its kernel and image are submodules since these operations preserve both sets. Sending $u+\ker f$ to $f(u)$ gives

$$
M/\ker f\simeq\operatorname{im}f.
$$

Indeed $f(u)=f(v)$ exactly when $u-v\in\ker f$. This one equivalence gives well-definedness and injectivity. The map is linear by construction and hits the whole image.

For the chosen generators of $M$, send $R^d\to M$ by $(r_i)\mapsto\sum r_i m_i$. The kernel is precisely the module of **relations**. For example, with $R=k[x,y]$, the ideal $(x,y)$ has generators $x,y$. If $ax+by=0$, setting $x=0$ gives $b(0,y)y=0$, so $x$ divides $b$. Write $b=cx$ and cancel $x$ to get $a=-cy$. The relations are exactly $R(-y,x)$.

## The extra requirement for a direct sum {#exact}

A sequence of maps is **exact** at a term if the incoming image equals the outgoing kernel. A **short exact sequence**

$$
0\longrightarrow L\xrightarrow{i}M\xrightarrow{p}N\longrightarrow0
$$

says $i$ is injective, $\ker p=i(L)$ and $p$ is surjective. It **splits** if there exists a linear section $s:N\to M$ with $ps=\operatorname{id}_N$.

In this case the direct sum $L\oplus N$ of pairs with componentwise operations maps isomorphically to $M$ by $(l,n)\mapsto i(l)+s(n)$. For any $m$, necessarily $n=p(m)$. Then $m-s(n)$ is in $\ker p$, so there is a unique $l$ with $i(l)=m-s(n)$. This proves both existence and uniqueness of the decomposition.

Take $M=\mathbb Z/4\mathbb Z$, $L=N=\mathbb Z/2\mathbb Z$. Set $i(\bar a)=\overline{2a}$ and let $p$ reduce modulo two. The even classes are both the image and the kernel, and the ends are exact. A section would send $\bar1$ to an odd class killed by 2. Neither odd class is killed by 2. The carry between the bits prevents this splitting.

::: compute Look for a section
For reduction from residues modulo $n$ to residues modulo $d$ where $d>1$ divides $n$, a linear section is determined by the image of 1. Test the two required conditions.
```python
for n, d in [(4, 2), (6, 2), (6, 3), (8, 4)]:
    candidates = [a for a in range(n)
                  if a % d == 1 and d*a % n == 0]
    print(n, d, candidates)
```
```output
4 2 []
6 2 [3]
6 3 [4]
8 4 []
```
For each candidate $a$ define $s(\bar b)=\overline{ba}$. The second condition ensures that changing $b$ by $d$ does not alter this output.
:::

## Exercises {#exercises}

:::: exercise A cyclic submodule {#ex-2-1} ★
Compute the annihilator of $\bar8$ in the $\mathbb Z$-module $\mathbb Z/12\mathbb Z$ and describe its generated submodule.
::: solution
The condition $12\mid 8a$ means $3\mid a$. Thus the kernel of $a\mapsto\overline{8a}$ is $3\mathbb Z$. Its image consists of the classes of zero, four and eight, isomorphic to $\mathbb Z/3\mathbb Z$.
```check
same([i for i in range(12) if i*8%12==0],[0,3,6,9])
same(sorted({8*i%12 for i in range(12)}),[0,4,8])
```
:::
::::

:::: exercise A relation with different powers {#ex-2-2} ★★
Find all pairs $(a,b)$ in $k[x,y]^2$ satisfying $ax^2+by=0$.
::: solution
Set $y=0$ to see $a(x,0)=0$, hence $a=cy$. Cancel $y$ in the original relation to obtain $b=-cx^2$. Every such pair works, giving the submodule generated by $(y,-x^2)$.
```check
same(expand(c*y*x**2-c*x**2*y),0)
```
:::
::::

:::: exercise A sufficient condition for splitting {#ex-2-3} ★★★
Prove that every short exact sequence above with $N$ free on a finite basis splits.
::: solution nocheck
Lift each basis vector $e_i$ to some $m_i$ with $p(m_i)=e_i$ by surjectivity. Define $s(\sum r_ie_i)=\sum r_im_i$. The uniqueness of basis coordinates makes this a well-defined linear map. Applying $p$ returns the input. Mere generators could have relations that fail for the chosen lifts.
:::
::::

## Check yourself {#quiz}

```quiz

? What does a basis guarantee beyond generation?
- [x] Unique finite linear combinations for each element
- [ ] Inverses for all nonzero scalars
- [ ] A finite underlying set
> A nonzero relation would give two expressions for zero.

? What does exactness at $M$ mean in the displayed sequence?
- [ ] Only the condition $pi=0$, with no further requirement
- [ ] $\ker p=0$
- [x] $\ker p=i(L)$
> The inclusion $i(L)\subseteq\ker p$ alone would only say $pi=0$.

? Why does reduction modulo two from $\mathbb Z/4\mathbb Z$ have no linear section?
- [ ] No odd class maps to 1
- [x] No odd class is killed by 2
- [ ] No element maps to zero
> A linear section would preserve the relation $2\bar1=0$.
```
