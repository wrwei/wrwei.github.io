---
title: A catalogue of integer right triangles
part: 3
minutes: 75
needs: Modules 3 and 5, Pythagoras and elementary algebra
lead: Find every right triangle with positive integer sides and perimeter at most 60. Prove that your list is complete before comparing it with a direct search.
goals:
  - Reduce a triangle to a primitive triple
  - Derive the parametrisation and prove its converse
  - Use a perimeter bound to make a complete finite list
---

## A rope with twelve equal sections {#primitive}

A loop of rope marked into twelve equal lengths can form a right triangle with sides $3,4,5$. Doubling each side gives another triangle with perimeter 24. With 30 sections we can instead make $5,12,13$. Are all possibilities just a few shapes at different scales?

A **Pythagorean triple** consists of positive integers $a,b,c$ with $a^2+b^2=c^2$. It is **primitive** if $\gcd(a,b,c)=1$. Divide any triple by the greatest common divisor of its entries to get a primitive one. In a primitive triple any two sides are coprime. Indeed, a prime dividing two sides divides the square of the third by the equation, hence divides the third by Euclid's lemma. This contradicts primitivity.

The legs cannot both be even. Nor can they both be odd, since every square is 0 or 1 modulo 4 and the sum of two odd squares is 2 modulo 4. Name the odd leg $a$ and the even leg $b$. The hypotenuse $c$ is then odd.

## Split a square into two coprime factors {#parameters}

Rearrange the equation. Because $a,c$ are odd, both factors on the right are integers.

$$
\left(\frac b2\right)^2=\frac{c+a}{2}\cdot\frac{c-a}{2}.
$$

Call the two factors $u,v$. Both are positive since $c>a$. Any common divisor divides their sum $c$ and their difference $a$, so $\gcd(u,v)=1$. By [the square product exercise](module_03_EN.html#ex-3-3), they must be squares $u=m^2,v=n^2$ with $m>n>0$. Taking their sum and difference gives

$$
a=m^2-n^2,\qquad b=2mn,\qquad c=m^2+n^2.
$$

The parameters $m,n$ are coprime because their squares are coprime. They have opposite parity because $c$ is odd. We can recover them uniquely as the positive square roots of $u,v$.

## Check the reverse direction {#converse}

::: theorem Classification
For any coprime positive integers $m>n$ of opposite parity, the three displayed expressions give a primitive triple. Up to swapping the legs, every integer right triangle is a positive integer multiple of exactly one such triple.
:::

::: proof
Expand $(m^2-n^2)^2+(2mn)^2=(m^2+n^2)^2$. The legs are positive. The hypotenuse is odd, so 2 cannot divide all three sides. An odd common prime divisor would divide $c+a=2m^2$ and $c-a=2n^2$, hence would divide both $m,n$, a contradiction. Thus the triple is primitive. The previous derivation recovers its unique parameters after division by the original triple's gcd, which also fixes the scale.
:::

## Project for a perimeter of at most 60 {#project}

A primitive perimeter is $2m(m+n)$. The bound $2m(m+1)\le60$ implies $m\le5$ since $m=6$ already gives 84. Enumerate $1\le n<m$ and filter by the theorem and perimeter. A student proposes the list $(2,1),(3,2),(4,1),(5,1)$. Find one invalid pair and one missing pair.

::: example The parity trap nocheck
The pair $(5,1)$ gives $(24,10,26)$, twice $(12,5,13)$. The pair $(4,3)$ also fits the bound, with perimeter 56. The complete primitive table is therefore

| $(m,n)$ | $(a,b,c)$ | Perimeter | Scales allowed |
|---|---|---|---|
| $(2,1)$ | $(3,4,5)$ | 12 | $1,2,3,4,5$ |
| $(3,2)$ | $(5,12,13)$ | 30 | $1,2$ |
| $(4,1)$ | $(15,8,17)$ | 40 | $1$ |
| $(4,3)$ | $(7,24,25)$ | 56 | $1$ |
:::

::: compute Two independent lists
The first search follows the proof. The second chooses both legs directly and checks whether the remaining square root is integral. Sorting the legs gives the same convention for both lists. The program prints the total number of triples and the number of primitive triples, then lists the triangles whose perimeter equals the limit.
```python
from math import gcd, isqrt

limit = 60
by_formula = []
for m in range(2, isqrt(limit // 2) + 1):
    for n in range(1, m):
        if gcd(m, n) != 1 or (m - n) % 2 == 0:
            continue
        a, b = sorted((m*m - n*n, 2*m*n))
        c = m*m + n*n
        for k in range(1, limit // (a+b+c) + 1):
            by_formula.append((k*a, k*b, k*c))

direct = []
for a in range(1, limit):
    for b in range(a, limit-a):
        c = isqrt(a*a + b*b)
        if c*c == a*a + b*b and a+b+c <= limit:
            direct.append((a, b, c))
assert sorted(by_formula) == direct
print(len(direct), sum(gcd(*t) == 1 for t in direct))
print([t for t in direct if sum(t) == limit])
```
```output
9 4
[(10, 24, 26), (15, 20, 25)]
```
Explain why there are nine triples and only four shapes. Then change the limit to 120 and justify the new upper bound on $m$ before running the program. Submit your parameter table, your completeness argument and the two counts.
:::

::: widget name=triangles
Compare $(5,1)$ at scale 1 with $(3,2)$ at scale 2. Why are the legs exchanged? Then try $(6,2)$. Dividing the parameters by their greatest common divisor $h$ removes a factor $h^2$ from every side. If the reduced parameters are both odd, explain why there is **exactly** one further factor of 2 in the common divisor. Look at the leg $2mn$ after reducing the parameters. The drawing resizes each triangle to fit.
:::

## Exercises {#exercises}

:::: exercise Recover the pair {#ex-8-1} ★
Find the parameters of $(7,24,25)$.
::: solution
The factors are $(25+7)/2=16$ and $(25-7)/2=9$. Take positive square roots to get $(4,3)$.
```check
same(4**2-3**2,7)
same(2*4*3,24)
```
:::
::::

:::: exercise Two triangles from one rope {#ex-8-2} ★★
Which right triangles with positive integer sides have perimeter exactly 60? Prove there are no more.
::: solution
Only 12 and 30 among the primitive perimeters divide 60. The scale factors 5 and 2 give $(15,20,25)$ and $(10,24,26)$. Every such triangle must reduce to a row of the table.
```check
same([p for p in [12,30,40,56] if 60%p==0],[12,30])
```
:::
::::

:::: exercise A hidden multiple of four {#ex-8-3} ★★★
Prove that some leg of every integer right triangle is divisible by 4.
::: solution nocheck
Reduce to a primitive triple. The even leg is $2mn$ where one parameter is even, so $4\mid2mn$. Scaling by a positive integer preserves divisibility by 4.
:::
::::

## Check yourself {#quiz}

```quiz
? Which pair gives a primitive triple?
- [ ] $(5,3)$
- [x] $(5,2)$
- [ ] $(6,3)$
> Only $(5,2)$ is coprime and has opposite parity.

? Why can two odd legs be ruled out?
- [x] A square cannot be 2 modulo 4
- [ ] Two odd numbers cannot be coprime
- [ ] All hypotenuses are odd
> Odd squares are 1 modulo 4.

? What prevents the enumeration from missing a larger parameter?
- [ ] The order chosen for the legs
- [ ] Agreement on the first few examples
- [x] The bound $2m(m+1)\le60$
> The primitive perimeter is at least $2m(m+1)$ and scaling cannot reduce it.
```
