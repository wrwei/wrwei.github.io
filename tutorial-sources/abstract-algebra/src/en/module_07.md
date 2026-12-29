---
title: Ideals and quotient rings
part: 3
minutes: 75
needs: The first isomorphism theorem from Module 4 and rings from Module 6
lead: When do two choices of representative give the same product? Use this question to discover ideals and to simplify whole polynomials by evaluation.
goals:
  - Explain the extra closure property needed for multiplication of classes
  - Construct quotient rings and find kernels of ring homomorphisms
  - Prove that evaluating integer polynomials at two gives a copy of the integers after taking a quotient
---

## What can we set equal to zero? {#ideals}

In a ring $R$, choose a collection $I$ of elements you want to treat as zero. Declare $a$ and $b$ equivalent if $a-b\in I$. If $I$ is an additive subgroup, its cosets give a quotient under addition because the additive group is abelian. To multiply classes we need another property.

::: example An additive subgroup that fails
In the ring of integer pairs with componentwise operations, take the diagonal $D=\{(k,k):k\in\Z\}$. Differences of diagonal pairs are diagonal, so $D$ is an additive subgroup. It identifies $(1,1)$ with $(0,0)$. Multiply both by $(1,0)$. The products are $(1,0)$ and $(0,0)$, whose difference lies outside $D$. Two equivalent representatives have produced different classes.
```check
def pairs(u,v): return tuple(j*k for j,k in zip(u,v))
same(pairs((1,1),(1,0)),(1,0))
same(pairs((0,0),(1,0)),(0,0))
```
:::

::: definition Ideal
An **ideal** $I$ in a commutative ring $R$ is an additive subgroup such that $ri\in I$ whenever $r\in R$ and $i\in I$. An element identified with zero must still count as zero after multiplication by anything in the ring.
:::

The **principal ideal** $(d)=\{rd:r\in R\}$ consists of all multiples of $d$. It contains zero. A difference of two multiples is $(r-s)d$ and multiplying a multiple by $t$ gives $(tr)d$. For instance, $(12)$ in $\Z$ gives exactly the changes of representative allowed on our twelve-mark clock.

## Check both operations {#quotients}

The **quotient ring** $R/I$ consists of the classes $[a]=a+I$. Define $[a]+[b]=[a+b]$ and $[a][b]=[ab]$. To check these rules, try $a+i,b+j$ as new representatives with $i,j\in I$. The sum changes by $i+j\in I$. The product changes by

$$
(a+i)(b+j)-ab=aj+bi+ij.
$$

All three terms on the right lie in $I$, thanks to absorption by any ring element. The rules are well defined, and the ring laws follow by using representatives. Conversely, if class multiplication is well defined and $[i]=[0]$, then $[ri]=[r][0]=[0]$ for every $r$, proving absorption is necessary.

A **ring homomorphism** in this course preserves addition, multiplication and $1$. Its kernel consists of inputs sent to $0$. This is an additive subgroup by Module 4, and $f(ri)=f(r)f(i)=0$ when $f(i)=0$. Hence the kernel is an ideal. The map $[a]\mapsto f(a)$ identifies $R/\ker f$ with the image as rings. Module 4 gives a bijection preserving addition, and the product rule above gives preservation of multiplication. The class of $1$ maps to $1$.

## Evaluate a whole polynomial {#evaluation}

Write $\Z[t]$ for the ring of polynomials in a symbol $t$ with integer coefficients. A polynomial is a finite sum of terms $a_kt^k$ with $k\ge0$. Each coefficient is specified independently. We use ordinary polynomial addition and multiplication. Evaluation $E(p)=p(2)$ preserves both operations and sends $1$ to $1$. Every integer occurs because a constant polynomial evaluates to itself.

::: theorem The kernel of evaluation at two
The kernel is $(t-2)$, and $\Z[t]/(t-2)\cong\Z$.
:::

::: proof
Every multiple of $t-2$ vanishes at $2$. Conversely, for $k\ge1$, multiplying out gives

$$
t^k-2^k=(t-2)\sum_{j=0}^{k-1}t^{k-1-j}2^j.
$$

All inner terms cancel. Applying the identity term by term shows $p(t)-p(2)$ is a multiple of $t-2$. Thus any polynomial vanishing at two is such a multiple. Apply the ring isomorphism above to the surjective map $E$.
:::

::: example Reduce before multiplying
For $p=t^3-3t+1$ and $q=t^2+2$, we have $p(2)=3$ and $q(2)=6$. Hence $[pq]=[18]$. To check the first reduction directly, $p-3=(t-2)(t^2+2t+1)$.
```check
p7=t**3-3*t+1
q7=t**2+2
same(p7-3,(t-2)*(t**2+2*t+1))
same((p7*q7).subs(t,2),18)
```
:::

::: compute Verify two ways of multiplying
Store coefficients in ascending order of degree. In the product, the term of degree $i+j$ collects each product of coefficients with indices $i,j$. Evaluate by reading the coefficients backwards and repeatedly multiplying by the input before adding the next coefficient.
```python
def multiply(p, q):
    result = [0] * (len(p) + len(q) - 1)
    for i, a in enumerate(p):
        for j, b in enumerate(q):
            result[i + j] += a * b
    return result

def evaluate(p, x):
    value = 0
    for a in reversed(p):
        value = value * x + a
    return value

p, q = [1, -3, 0, 1], [2, 0, 1]
pq = multiply(p, q)
print(pq)
print(evaluate(pq, 2), evaluate(p, 2) * evaluate(q, 2))
```
```output
[2, -6, 1, -1, 0, 1]
18 18
```
Try a different integer evaluation point $c$. Which ideal now measures the information lost?
:::

## Exercises {#exercises}

:::: exercise An ideal containing one {#ex-7-1} ★
Prove that an ideal containing $1$ equals the entire ring. How many classes does its quotient have?
::: solution nocheck
For every $r\in R$, absorption puts $r\cdot1=r$ in the ideal. Every pair of elements therefore differs by an ideal element. There is one class, so in this quotient $[0]=[1]$.
:::
::::

:::: exercise A different evaluation {#ex-7-2} ★★
Find the residue of $t^4+2t-3$ modulo $(t+1)$ and verify the factorisation of the difference.
::: solution
Substitute $-1$ to obtain $1-2-3=-4$. The difference is $t^4+2t+1=(t+1)(t^3-t^2+t+1)$. Thus both polynomials represent the same class.
```check
same((t**4+2*t-3).subs(t,-1),-4)
same(t**4+2*t+1,(t+1)*(t**3-t**2+t+1))
```
:::
::::

:::: exercise Every ideal of the integers {#ex-7-3} ★★★
Prove that every ideal $I$ of $\Z$ has the form $(d)$ for some $d\ge0$. If $I$ is nonzero, take its least positive element.
::: solution nocheck
The zero ideal is $(0)$. Otherwise a nonzero member or its negative is positive, so there is a least positive member $d$ by well-ordering. For $a\in I$, divide to obtain $a=qd+r$ with $0\le r<d$. Since $qd$ lies in $I$, so does $r=a-qd$. Minimality forces $r=0$, proving $I\subseteq(d)$. Absorption gives $(d)\subseteq I$.
:::
::::

## Check yourself {#quiz}

```quiz

? Which condition must an additive subgroup $I$ satisfy to be an ideal?
- [ ] Every member has a multiplicative inverse
- [x] $ri\in I$ for all $i\in I$ and $r\in R$
- [ ] $1\in I$ for every ideal
> Multiplying any representative of zero by a ring element must give another representative of zero.

? In $\Z[t]/(t-2)$, which constant represents $[t^2+1]$?
- [ ] $1$
- [ ] $3$
- [x] $5$
> Here $[t]=[2]$, so $[t^2+1]=[4+1]$.

? What is the kernel of evaluation at two?
- [x] Polynomials divisible by $t-2$
- [ ] Polynomials with zero constant coefficient
- [ ] All even constant polynomials
> The difference $p(t)-p(2)$ is always divisible by $t-2$.
```
