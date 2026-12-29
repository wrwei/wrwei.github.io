---
title: Rings, units and zero divisors
part: 3
minutes: 65
needs: Additive groups and modular arithmetic from Module 2
lead: Solve two equations on the same clock. Multiplication by one number can permute all the readings while multiplication by another loses information.
goals:
  - Recognise the two operations of a commutative ring
  - Distinguish units, zero divisors, integral domains and fields
  - Prove that every finite integral domain is a field
---

## Put multiplication on the clock {#rings}

Modulo $12$, solve $5x=7$. Multiplying both sides by $5$ gives $25x=35$. Since $25$ leaves remainder one, $x=11$ is the unique solution. Now try $4x=8$. Both $x=2$ and $x=5$ work. What changed?

::: definition Commutative ring with identity
Throughout these lessons a **ring** $R$ has addition and multiplication. Addition makes an abelian group with identity $0$. Multiplication is associative and commutative with identity $1$, and it distributes over addition, so $a(b+c)=ab+ac$. We explicitly require $1\ne0$ for a domain or a field.
:::

The integers, rational numbers and real numbers all meet these conditions. So does $\Z/n\Z$ for each positive $n$. For instance, replacing $a$ by $a+kn$ changes the product $ab$ by $knb$, a multiple of $n$. Hence multiplication makes sense on residue classes. The ring laws come from those of the integers by taking remainders. More general ring conventions allow noncommutative multiplication, as in square matrices.

The identity $a\cdot0=0$ follows from distributivity. Since $0+0=0$, we have $a0=a0+a0$. Add the additive inverse of $a0$ to both sides. The same idea gives $a(-b)=-(ab)$ by expanding $a(b+(-b))$.

## When can you divide? {#units}

A **unit** is an element $u$ with a multiplicative inverse in the ring. A **zero divisor** is a nonzero $a$ for which $ab=0$ for some nonzero $b$. A unit cannot be a zero divisor, since multiplying $ub=0$ by $u^{-1}$ forces $b=0$. The units form a group under multiplication. The product $uv$ has inverse $v^{-1}u^{-1}$ and the inverse of a unit is a unit.

::: example Division loses solutions
In $\Z/12\Z$, $4\cdot3=0$. For the equation $4x=8$, lift the congruence to an integer divisibility statement. We need $12$ to divide $4(x-2)$, equivalently $3$ to divide $x-2$. The solutions modulo $12$ are therefore $2,5,8,11$. Cancelling four while keeping modulus twelve would have retained only $2$.
```check
same([i for i in range(12) if 4*i%12==8],[2,5,8,11])
same([i for i in range(12) if 5*i%12==7],[11])
same(4*3%12,0)
```
:::

A nonzero element can also be neither a unit nor a zero divisor. In $\Z$, the equation $2x=1$ has no integer solution, but $2x=0$ forces $x=0$. Here multiplication by two is injective and misses every odd integer.

## Why finiteness changes the answer {#domains}

An **integral domain** is a commutative ring with $1\ne0$ and no zero divisors. A **field** is a commutative ring with $1\ne0$ in which every nonzero element is a unit. Every field is a domain by the inverse argument above. The integers form a domain, while the rationals form a field.

::: theorem Finite domains
Every finite integral domain is a field.
:::

::: proof
Fix $a\ne0$ and consider multiplication by $a$. If $ax=ay$ then $a(x-y)=0$. Since there are no zero divisors, $x=y$. This map is injective. On a finite set of $n$ elements, $n$ distinct outputs must exhaust the set. The output $1$ therefore occurs, giving an inverse of $a$.
:::

For prime $p$, $\Z/p\Z$ is a field, also written $\mathbb F_p$. If $p$ divides $ab$, it divides $a$ or $b$ by prime factorisation. Hence this finite ring is a domain. For a composite $n=uv$ with $1<u,v<n$, the nonzero classes of $u,v$ multiply to zero, so the ring fails the domain test.

::: widget name=clock-product
Each column represents an input $x$. The dot is at the output $ax$ modulo twelve. Count the dots in the highlighted row to solve $ax=b$. Keep $a=4$ and move the target from $8$ to $9$, then switch to $a=5$. What changes when $a=0$?
:::

For a general modulus $n>1$, put $d=\gcd(a,n)$. The [return-time calculation](module_02_EN.html#order) shows that $ax$ runs through $n/d$ values. They are all multiples of $d$, so they exhaust the $n/d$ such residues. If $x_0$ is one solution, the other solutions satisfy $n\mid a(x-x_0)$, equivalently $(n/d)\mid(x-x_0)$. Thus there are $d$ solutions when $d\mid b$ and none otherwise. This also explains why each reachable row in the diagram has the same number of dots.

::: compute Inspect the multiplication maps
For each nonzero multiplier, measure how many values are reached. Separately record which multipliers can reach one.
```python
for n in (7, 12):
    units = []
    sizes = []
    for a in range(1, n):
        image = {(a*x) % n for x in range(n)}
        sizes.append(len(image))
        if 1 in image:
            units.append(a)
    print(n, units)
    print(sizes)
```
```output
7 [1, 2, 3, 4, 5, 6]
[7, 7, 7, 7, 7, 7]
12 [1, 5, 7, 11]
[12, 6, 4, 3, 12, 2, 12, 3, 4, 6, 12]
```
For modulus twelve the fourth map reaches three readings. Its nonempty fibres have size four, as our equation predicted. You can also view this map as an additive homomorphism and apply Module 4.
:::

## Exercises {#exercises}

:::: exercise Find the inverse {#ex-6-1} ★
In $\Z/10\Z$, find the inverse of $3$ and solve $3x=4$.
::: solution
Since $3\cdot7=21$ leaves remainder one, the inverse is $7$. Multiplying the equation by $7$ gives $x=28=8$ modulo ten. Checking gives $3\cdot8=24$, which has remainder four.
```check
same(3*7%10,1)
same([i for i in range(10) if i*3%10==4],[8])
```
:::
::::

:::: exercise An empty fibre {#ex-6-2} ★★
Explain why $6x=4$ has no solution in $\Z/15\Z$. Which outputs can occur?
::: solution
Both $6x$ and any integer multiple of $15$ are multiples of three. Thus reducing $6x$ can never give four. The inputs $0,1,2,3,4$ give $0,6,12,3,9$, accounting for every multiple of three modulo fifteen.
```check
same_set({6*i%15 for i in range(15)},{0,3,6,9,12})
```
:::
::::

:::: exercise Detect a product structure {#ex-6-3} ★★★
Use componentwise addition and multiplication on pairs of rational numbers. Identify the identity for multiplication, characterise all units and exhibit two nonzero elements with product zero.
::: solution
The identity is $(1,1)$. To solve $(a,b)(c,d)=(1,1)$ we need both $ac=1$ and $bd=1$. Thus $a,b$ must both be nonzero and the inverse is $(1/a,1/b)$. The two nonzero elements $(1,0)$ and $(0,1)$ multiply to $(0,0)$. This construction gives zero divisors in the product of any two fields.
```check
def cmul(u,v): return tuple(a*b for a,b in zip(u,v))
same(cmul((1,0),(0,1)),(0,0))
same(cmul((2,3),(Rational(1,2),Rational(1,3))),(1,1))
```
:::
::::

## Check yourself {#quiz}

```quiz

? Which statement about $2$ in $\Z$ is true?
- [ ] It is a unit
- [ ] It is a zero divisor
- [x] It is neither
> Multiplication by two is injective but cannot give one in the integers.

? What role does finiteness play in the proof for domains?
- [x] An injective self-map must be onto
- [ ] It gives associativity
- [ ] It forces multiplication to commute
> Distinct images fill all available positions in a finite set.

? Which residue ring is a field?
- [ ] $\Z/9\Z$
- [x] $\Z/11\Z$
- [ ] $\Z/15\Z$
> Eleven is prime. In the other rings $3\cdot3$ or $3\cdot5$ vanishes.
```
